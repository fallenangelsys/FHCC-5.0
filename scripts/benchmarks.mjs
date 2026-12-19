#!/usr/bin/env node
/**
 * FHCC 5.0 – Phase 02: reproduzierbare Leistungsmessung der drei Prototypen.
 *
 * Misst ausschließlich die gebauten Release-Artefakte der Prototypen in
 * prototypes/{electron,tauri,gpui}. Die produktive FHCC-Installation und fremde
 * Prozesse werden nicht gestartet, gestoppt oder verändert.
 *
 * Aufruf:
 *   node scripts/benchmarks.mjs                    # alle drei Prototypen (voll)
 *   node scripts/benchmarks.mjs --only gpui        # ein Prototyp
 *   node scripts/benchmarks.mjs --runs 10          # Startwiederholungen (Standard 10)
 *   node scripts/benchmarks.mjs --reaggregate      # nur vorhandene Rohdaten neu auswerten
 *   node scripts/benchmarks.mjs --gpu-load         # fokussierte GPU-unter-Last-Nachmessung
 *
 * Ergebnis: reports/benchmarks.json, reports/benchmarks.csv
 * Zusatz:   reports/benchmarks-gpu-load.json (nur bei --gpu-load)
 *
 * P02-Nachkorrektur (F01, F02, F03, F06):
 *   - Median, Mittelwert, Minimum, Maximum und P95 werden aus den Rohwerten
 *     (Startläufe, Zeitreihen, gültige Benchmark-Läufe) berechnet; fehlende
 *     Werte bleiben null und tragen einen Status, nie eine künstliche 0.
 *   - GPU-Zustände: not_measured | not_measurable | measurement_failed | available.
 *     Der Lastpfad fordert die GPU-Indikatoren jetzt mit -IncludeGpu an.
 *   - CPU wird zusätzlich zur Auslastung eines logischen Kerns normiert als
 *     Anteil der gesamten CPU-Kapazität ausgewiesen (cpuPercentTotal).
 *   - Alle gültigen Wiederholungen der internen Benchmark-Suite und der
 *     Lastproben werden aggregiert (nicht mehr nur der letzte Lauf).
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import os from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = join(os.tmpdir(), 'fhcc5-official-bench');
const REPORTS = join(ROOT, 'reports');
const PS = 'powershell.exe';

const argv = process.argv.slice(2);
function argValue(name, fallback) {
  const i = argv.indexOf(name);
  if (i >= 0 && i + 1 < argv.length) return argv[i + 1];
  const eq = argv.find((a) => a.startsWith(name + '='));
  return eq ? eq.slice(name.length + 1) : fallback;
}
const ONLY = argValue('--only', '');
const START_RUNS = Number(argValue('--runs', '10'));
const BENCH_RUNS = Number(argValue('--bench-runs', '2'));
const REAGGREGATE = argv.includes('--reaggregate');
const GPU_LOAD_ONLY = argv.includes('--gpu-load');

const sharedPath = join(ROOT, 'prototypes', 'shared', 'data.json');
const sharedHash = createHash('sha256').update(readFileSync(sharedPath)).digest('hex');
const sharedJson = JSON.parse(readFileSync(sharedPath, 'utf8'));

const PROTOCOLS = {
  electron: {
    label: 'Electron',
    exe: join(ROOT, 'prototypes', 'electron', 'dist', 'win-unpacked', 'FHCC5-Electron.exe'),
    cacheDir: join(TMP, 'electron-profile'),
    profileArg: (dir) => [`--user-data-dir=${dir}`],
    coldNote: 'Anwendungsprofil (Chromium-Cache, Local Storage, GPU-Cache) vor jedem Lauf entfernt',
    artifactDirs: {
      installer: join(ROOT, 'prototypes', 'electron', 'dist'),
      unpacked: join(ROOT, 'prototypes', 'electron', 'dist', 'win-unpacked'),
    },
    versions: { framework: 'Electron 45.8.2', runtime: 'Chromium 156 / Node 24.24', builder: 'electron-builder 26.18.0' },
  },
  tauri: {
    label: 'Tauri 2',
    exe: join(ROOT, 'prototypes', 'tauri', 'src-tauri', 'target', 'release', 'fhcc5-tauri.exe'),
    cacheDir: join(process.env.LOCALAPPDATA || join(os.homedir(), 'AppData', 'Local'), 'de.fallenheaven.fhcc5.prototype.tauri'),
    profileArg: () => [],
    coldNote: 'WebView2-Profilordner (EBWebView: Cache, Local Storage) vor jedem Lauf entfernt',
    artifactDirs: {
      installer: join(ROOT, 'prototypes', 'tauri', 'src-tauri', 'target', 'release', 'bundle', 'nsis'),
      unpacked: join(ROOT, 'prototypes', 'tauri', 'src-tauri', 'target', 'release'),
    },
    versions: { framework: 'Tauri 2.13.1 (tauri crate 2.13.1, wry 0.58.2, tao 0.38.0)', runtime: 'WebView2 159.0.4402.55 (System)', builder: '@tauri-apps/cli 2.13.1' },
  },
  gpui: {
    label: 'Rust + GPUI',
    exe: join(ROOT, 'prototypes', 'gpui', 'target', 'release', 'fhcc5-gpui.exe'),
    cacheDir: null,
    profileArg: () => [],
    coldNote: 'Kein anwendungseigener Cache vorhanden; Kaltstart = erster Start nach Wartezeit, Windows-Dateicache nicht geleert',
    artifactDirs: {
      installer: null,
      unpacked: join(ROOT, 'prototypes', 'gpui', 'target', 'release'),
    },
    versions: { framework: 'gpui 0.3.0 + gpui_platform 0.3.0', runtime: 'Rust 1.100.1 (MSVC), DirectX 11', builder: 'cargo 1.100.1, Release-Profil' },
  },
};

const GPU_STATUSES = ['not_measured', 'not_measurable', 'measurement_failed', 'available'];

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function round(n, d = 2) { return n === null || n === undefined || Number.isNaN(n) ? null : Math.round(n * 10 ** d) / 10 ** d; }
function mean(values) {
  const v = values.filter(isNum);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
function median(values) {
  const v = values.filter(isNum).sort((a, b) => a - b);
  if (!v.length) return null;
  return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
}
/** Statistik aus gültigen Werten; fehlende Werte bleiben null (keine 0). */
function stats(values, precision = 2) {
  const all = Array.isArray(values) ? values : [];
  const v = all.filter(isNum).sort((a, b) => a - b);
  const missing = all.length - v.length;
  if (!v.length) return { n: 0, missing, median: null, mean: null, min: null, max: null, p95: null };
  const p95 = v[Math.min(v.length - 1, Math.ceil(v.length * 0.95) - 1)];
  return { n: v.length, missing, median: round(median(v), precision), mean: round(mean(v), precision), min: round(v[0], precision), max: round(v[v.length - 1], precision), p95: round(p95, precision) };
}
function psJson(scriptPath, args, timeout = 120000) {
  const res = spawnSync(PS, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, ...args], { encoding: 'utf8', timeout, maxBuffer: 16 * 1024 * 1024 });
  if (res.error) throw res.error;
  const text = (res.stdout || '').trim();
  const start = text.indexOf('{');
  if (start < 0) throw new Error(`PowerShell ${scriptPath} lieferte kein JSON: ${text.slice(0, 300)} ${(res.stderr || '').slice(0, 300)}`);
  return JSON.parse(text.slice(start));
}
function killTree(pid) {
  if (!pid) return;
  try { spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', timeout: 15000 }); } catch {}
}
function dirSize(dir) {
  if (!dir || !existsSync(dir)) return null;
  let total = 0;
  const stack = [dir];
  while (stack.length) {
    const d = stack.pop();
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) stack.push(p);
      else { try { total += statSync(p).size; } catch {} }
    }
  }
  return total;
}
function largestIn(dir, filter) {
  if (!dir || !existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && filter(e.name))
    .map((e) => ({ name: e.name, bytes: statSync(join(dir, e.name)).size }))
    .sort((a, b) => b.bytes - a.bytes);
}
function clearProc(protoKey) {
  const p = PROTOCOLS[protoKey];
  // Nur den Anwendungscache des jeweiligen Prototyps entfernen (Testdaten).
  if (p.cacheDir && existsSync(p.cacheDir)) {
    for (let i = 0; i < 5; i++) {
      try { rmSync(p.cacheDir, { recursive: true, force: true }); break; } catch { spawnSync(PS, ['-NoProfile', '-Command', 'Start-Sleep -Milliseconds 300']); }
    }
  }
}

/* ------------------------------------------------------------------ */
/* GPU-Status und Ressourcen-Auswertung                                */
/* ------------------------------------------------------------------ */

/** Leitet den GPU-Status aus Rohfeldern ab, wenn kein expliziter Status vorliegt (Alt-Daten). */
function inferGpuStatus(raw) {
  if (!raw || typeof raw !== 'object') return 'not_measured';
  if (GPU_STATUSES.includes(raw.gpuStatus)) return raw.gpuStatus;
  if (isNum(raw.gpuDedicatedMB) || isNum(raw.gpuUtilizationPercent)) return 'available';
  const note = String(raw.gpuNote || '');
  if (/nicht angefordert/i.test(note)) return 'not_measured';
  if (/nicht verf(ue|ü)gbar/i.test(note)) return 'not_measurable';
  return 'measurement_failed';
}

/**
 * Ergänzt eine Ressourcen-Messung (idle/idleNoAnim/table/loadSample) um korrekte
 * Statistiken aus der Roh-Zeitreihe. Die Roh-Zeitreihe `series` bleibt unverändert.
 */
function enrichResourceResult(raw, logicalProcessors) {
  if (!raw || typeof raw !== 'object') return raw;
  const logical = isNum(logicalProcessors) && logicalProcessors > 0 ? logicalProcessors : 1;
  const out = { ...raw };
  out.logicalProcessors = logical;
  const series = Array.isArray(raw.series) ? raw.series : [];
  const valuesOf = (key) => series.map((s) => {
    if (!s || typeof s !== 'object') return null;
    if (key === 'cpuPercentTotal') {
      if (isNum(s.cpuPercentTotal)) return s.cpuPercentTotal;
      return isNum(s.cpuPercentOneCore) ? s.cpuPercentOneCore / logical : null;
    }
    return s[key];
  });
  const mergeBlock = (key, precision, extras = {}) => {
    const base = raw[key] && typeof raw[key] === 'object' ? raw[key] : {};
    const st = stats(valuesOf(key), precision);
    const block = {
      ...base,
      median: st.median,
      mean: st.mean,
      min: st.min,
      max: st.max,
      p95: st.p95,
      n: st.n,
    };
    if (st.n > 0) block.avg = st.mean;
    if (key === 'workingSetMB' && base.last === undefined && series.length) {
      block.last = round(series[series.length - 1].workingSetMB, 2);
    }
    return { ...block, ...extras };
  };
  out.workingSetMB = mergeBlock('workingSetMB', 2);
  out.privateMB = mergeBlock('privateMB', 2);
  out.cpuPercentOneCore = mergeBlock('cpuPercentOneCore', 3);
  out.cpuPercentTotal = mergeBlock('cpuPercentTotal', 3);
  out.gpuStatus = inferGpuStatus(raw);
  if (out.gpuStatus !== 'available') {
    out.gpuDedicatedMB = null;
    out.gpuUtilizationPercent = null;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Aggregation der internen Benchmark-Suite über alle gültigen Läufe   */
/* ------------------------------------------------------------------ */

const INTERACTION_METRICS = ['moduleSwitchMs', 'themeSwitchMs', 'accentSwitchMs', 'searchMs', 'dialogOpenMs', 'toastMs', 'tableRenderMs'];

/**
 * Die interne Suite der Prototypen liefert je Lauf nur Zusammenfassungen
 * (median/p95, teils mean/min/max), keine Roh-Einzelwerte. Deshalb werden alle
 * gültigen Läufe einbezogen und transparent über die Laufwerte aggregiert:
 *   - median/mean: Median bzw. Mittelwert der Lauf-Mediane (Fallback Lauf-Mittelwert)
 *   - min/max: aus Lauf-Minima/-Maxima, falls vorhanden, sonst aus den Lauf-Medianen
 *   - p95: Maximum der Lauf-P95-Werte (konservativ)
 *   - n: Summe der Aktionen über alle gültigen Läufe
 */
function aggregateBenchRuns(benchRuns) {
  const allRuns = Array.isArray(benchRuns) ? benchRuns : [];
  const valid = allRuns.filter((r) => r && r.bench && typeof r.bench === 'object' && !r.error);
  const skipped = allRuns.length - valid.length;
  if (!valid.length) {
    return { runs: 0, skipped, note: 'keine gültigen Benchmark-Läufe vorhanden', moduleSwitchMs: { n: 0, median: null, mean: null, min: null, max: null, p95: null, runs: 0 } };
  }
  const last = valid[valid.length - 1].bench;
  const out = {};
  for (const key of Object.keys(last)) {
    if (!INTERACTION_METRICS.includes(key) && !['animation', 'soak', 'errors', 'keyboard'].includes(key)) out[key] = last[key];
  }
  const aggregate = { runs: valid.length, skipped, aggregation: 'alle gültigen Läufe einbezogen; interne Suite liefert nur Lauf-Zusammenfassungen (keine Roh-Einzelwerte)' };

  for (const metric of INTERACTION_METRICS) {
    const perRun = [];
    for (const r of valid) {
      const m = r.bench[metric];
      if (m && typeof m === 'object' && (isNum(m.median) || isNum(m.mean))) {
        perRun.push({
          median: isNum(m.median) ? m.median : m.mean,
          p95: isNum(m.p95) ? m.p95 : null,
          mean: isNum(m.mean) ? m.mean : null,
          min: isNum(m.min) ? m.min : null,
          max: isNum(m.max) ? m.max : null,
          n: isNum(m.n) ? m.n : null,
        });
      }
    }
    if (!perRun.length) {
      aggregate[metric] = { n: 0, median: null, mean: null, min: null, max: null, p95: null, runs: 0, perRun: [] };
      continue;
    }
    const primary = perRun.map((p) => p.median);
    const mins = perRun.map((p, i) => (isNum(p.min) ? p.min : primary[i]));
    const maxs = perRun.map((p, i) => (isNum(p.max) ? p.max : primary[i]));
    const p95s = perRun.map((p) => p.p95).filter(isNum);
    const hasMinMax = perRun.every((p) => isNum(p.min) && isNum(p.max));
    aggregate[metric] = {
      median: round(median(primary), 3),
      mean: round(mean(primary), 3),
      min: round(Math.min(...mins), 3),
      max: round(Math.max(...maxs), 3),
      p95: p95s.length ? round(Math.max(...p95s), 3) : null,
      n: perRun.reduce((a, p) => a + (isNum(p.n) ? p.n : 0), 0),
      runs: perRun.length,
      minMaxBasis: hasMinMax ? 'runMinMax' : 'runMedians',
      perRun,
    };
  }

  const animRuns = valid.map((r) => r.bench.animation).filter((a) => a && typeof a === 'object' && isNum(a.fpsAvg));
  if (animRuns.length) {
    const fps = animRuns.map((a) => a.fpsAvg);
    const frameP95 = animRuns.map((a) => a.frameMsP95).filter(isNum);
    aggregate.animation = {
      fpsAvg: round(mean(fps), 3),
      fpsMedian: round(median(fps), 3),
      fpsMin: round(Math.min(...fps), 3),
      fpsMax: round(Math.max(...fps), 3),
      frameMsP95: frameP95.length ? round(Math.max(...frameP95), 3) : null,
      frameMsP95Mean: frameP95.length ? round(mean(frameP95), 3) : null,
      frameMsP95PerRun: frameP95,
      samples: animRuns.reduce((a, x) => a + (isNum(x.samples) ? x.samples : 0), 0),
      runs: animRuns.length,
      aggregation: 'fpsAvg = Mittelwert der Lauf-Mittelwerte; frameMsP95 = Maximum der Lauf-P95; samples = Summe der Lauf-Samples',
      perRun: animRuns,
    };
  } else {
    aggregate.animation = { fpsAvg: null, frameMsP95: null, samples: 0, runs: 0 };
  }

  const soakRuns = valid.map((r) => r.bench.soak).filter((s) => s && typeof s === 'object');
  aggregate.soak = {
    moduleSwitches: soakRuns.reduce((a, s) => a + (isNum(s.moduleSwitches) ? s.moduleSwitches : 0), 0),
    themeSwitches: soakRuns.reduce((a, s) => a + (isNum(s.themeSwitches) ? s.themeSwitches : 0), 0),
    dialogs: soakRuns.reduce((a, s) => a + (isNum(s.dialogs) ? s.dialogs : 0), 0),
    errors: soakRuns.reduce((a, s) => a + (isNum(s.errors) ? s.errors : 0), 0),
    runs: soakRuns.length,
    perRun: soakRuns,
  };

  const errs = [];
  for (const r of valid) {
    if (Array.isArray(r.bench.errors)) {
      for (const e of r.bench.errors) {
        const s = typeof e === 'string' ? e : JSON.stringify(e);
        if (!errs.includes(s)) errs.push(s);
      }
    }
  }
  aggregate.errors = errs;
  aggregate.runtimeErrors = errs.length;
  return aggregate;
}

/**
 * Führt die Lastproben (Prozessbaum während der internen Benchmark-Suite) aller
 * gültigen Läufe zusammen und berechnet daraus Median/Mittel/Min/Max/P95.
 */
function aggregateLoadSamples(benchRuns, logicalProcessors) {
  const logical = isNum(logicalProcessors) && logicalProcessors > 0 ? logicalProcessors : 1;
  const runs = Array.isArray(benchRuns) ? benchRuns : [];
  const entries = runs.map((r, i) => ({ run: i + 1, sample: r && r.loadSample ? r.loadSample : null, error: r && r.loadSampleError ? String(r.loadSampleError) : null }));
  const valid = entries.filter((e) => e.sample && Array.isArray(e.sample.series) && e.sample.series.length > 0);
  const errors = entries.filter((e) => e.error).map((e) => ({ run: e.run, error: e.error }));
  if (!valid.length) {
    return {
      label: 'load',
      mergedFromRuns: 0,
      samples: 0,
      logicalProcessors: logical,
      workingSetMB: stats([], 2),
      privateMB: stats([], 2),
      cpuPercentOneCore: stats([], 3),
      cpuPercentTotal: stats([], 3),
      gpuStatus: errors.length ? 'measurement_failed' : 'not_measured',
      gpuDedicatedMB: null,
      gpuUtilizationPercent: null,
      gpuNote: errors.length ? errors.map((e) => `Lauf ${e.run}: ${e.error}`).join('; ') : 'keine gültigen Lastproben vorhanden',
      errors,
      perRun: [],
      series: [],
      loadSampleError: errors.length ? errors.map((e) => `Lauf ${e.run}: ${e.error}`).join('; ') : null,
    };
  }
  const mergedSeries = [];
  for (const e of valid) {
    for (const s of e.sample.series) mergedSeries.push(Object.assign({}, s, { run: e.run }));
  }
  const valuesOf = (key) => mergedSeries.map((s) => {
    if (!s || typeof s !== 'object') return null;
    if (key === 'cpuPercentTotal') {
      if (isNum(s.cpuPercentTotal)) return s.cpuPercentTotal;
      return isNum(s.cpuPercentOneCore) ? s.cpuPercentOneCore / logical : null;
    }
    return s[key];
  });
  const ws = stats(valuesOf('workingSetMB'), 2);
  const priv = stats(valuesOf('privateMB'), 2);
  const cpu = stats(valuesOf('cpuPercentOneCore'), 3);
  const cpuTotal = stats(valuesOf('cpuPercentTotal'), 3);
  const perRun = valid.map((e) => {
    const s = e.sample;
    const enriched = enrichResourceResult(s, logical);
    return {
      run: e.run,
      samples: isNum(s.samples) ? s.samples : s.series.length,
      processCount: isNum(s.processCount) ? s.processCount : null,
      processNames: Array.isArray(s.processNames) ? s.processNames : [],
      workingSetMB: { avg: enriched.workingSetMB.avg ?? null, median: enriched.workingSetMB.median, min: enriched.workingSetMB.min, max: enriched.workingSetMB.max },
      privateMB: { avg: enriched.privateMB.avg ?? null, median: enriched.privateMB.median, min: enriched.privateMB.min, max: enriched.privateMB.max },
      cpuPercentOneCore: { avg: enriched.cpuPercentOneCore.avg ?? null, median: enriched.cpuPercentOneCore.median, max: enriched.cpuPercentOneCore.max },
      cpuPercentTotal: { avg: enriched.cpuPercentTotal.avg ?? null, median: enriched.cpuPercentTotal.median, max: enriched.cpuPercentTotal.max },
      gpuStatus: enriched.gpuStatus,
      gpuDedicatedMB: isNum(s.gpuDedicatedMB) ? s.gpuDedicatedMB : null,
      gpuUtilizationPercent: isNum(s.gpuUtilizationPercent) ? s.gpuUtilizationPercent : null,
      gpuNote: s.gpuNote || '',
    };
  });
  const statuses = perRun.map((r) => r.gpuStatus);
  let gpuStatus;
  if (statuses.includes('available')) gpuStatus = 'available';
  else if (statuses.every((s) => s === 'not_measured')) gpuStatus = 'not_measured';
  else if (statuses.includes('measurement_failed')) gpuStatus = 'measurement_failed';
  else if (statuses.includes('not_measurable')) gpuStatus = 'not_measurable';
  else gpuStatus = 'not_measured';
  const gpuDedicatedStats = stats(perRun.map((r) => r.gpuDedicatedMB), 2);
  const gpuUtilizationStats = stats(perRun.map((r) => r.gpuUtilizationPercent), 2);
  const lastSample = valid[valid.length - 1].sample;
  return {
    label: lastSample.label || 'load',
    mergedFromRuns: valid.length,
    samples: mergedSeries.length,
    elapsedMs: valid.reduce((a, e) => a + (isNum(e.sample.elapsedMs) ? e.sample.elapsedMs : 0), 0),
    processCount: isNum(lastSample.processCount) ? lastSample.processCount : null,
    processNames: Array.isArray(lastSample.processNames) ? lastSample.processNames : [],
    logicalProcessors: logical,
    workingSetMB: { avg: ws.mean, max: ws.max, min: ws.min, last: lastSample.workingSetMB?.last ?? null, median: ws.median, mean: ws.mean, p95: ws.p95, n: ws.n, missing: ws.missing },
    privateMB: { avg: priv.mean, max: priv.max, min: priv.min, median: priv.median, mean: priv.mean, p95: priv.p95, n: priv.n, missing: priv.missing },
    cpuPercentOneCore: { avg: cpu.mean, max: cpu.max, min: cpu.min, median: cpu.median, mean: cpu.mean, p95: cpu.p95, n: cpu.n, missing: cpu.missing },
    cpuPercentTotal: { avg: cpuTotal.mean, max: cpuTotal.max, min: cpuTotal.min, median: cpuTotal.median, mean: cpuTotal.mean, p95: cpuTotal.p95, n: cpuTotal.n, missing: cpuTotal.missing },
    gpuStatus,
    gpuDedicatedMB: gpuStatus === 'available' && gpuDedicatedStats.n ? gpuDedicatedStats.mean : null,
    gpuUtilizationPercent: gpuStatus === 'available' && gpuUtilizationStats.n ? gpuUtilizationStats.mean : null,
    gpuDedicatedStats,
    gpuUtilizationStats,
    gpuNote: gpuStatus === 'available'
      ? 'Mindestens ein Lauf mit GPU-Wert; Werte sind Mittel der Laufwerte, Details in gpuPerRun.'
      : `GPU unter Last nicht als Messwert vorhanden (Status: ${gpuStatus});${statuses.map((s, i) => ` Lauf ${perRun[i].run}: ${s}`).join(',')}`,
    gpuPerRun: perRun.map((r) => ({ run: r.run, gpuStatus: r.gpuStatus, gpuDedicatedMB: r.gpuDedicatedMB, gpuUtilizationPercent: r.gpuUtilizationPercent, gpuNote: r.gpuNote })),
    errors,
    perRun,
    series: mergedSeries,
    loadSampleError: errors.length ? errors.map((e) => `Lauf ${e.run}: ${e.error}`).join('; ') : null,
  };
}

/* ------------------------------------------------------------------ */
/* Messfunktionen                                                      */
/* ------------------------------------------------------------------ */

async function measureStartOnce(protoKey, extraArgs, readyFile, timeoutMs = 30000) {
  const p = PROTOCOLS[protoKey];
  try { rmSync(readyFile, { force: true }); } catch {}
  const args = ['--window-size', '1365x768', '--view', 'dashboard', '--theme', 'dark', '--accent', 'aurora', '--ready-file', readyFile, ...extraArgs, ...p.profileArg(p.cacheDir)];
  const t0 = performance.now();
  const child = spawn(p.exe, args, { stdio: 'ignore', windowsHide: false });
  let marker = null;
  let wallMs = null;
  while (performance.now() - t0 < timeoutMs) {
    if (existsSync(readyFile)) {
      wallMs = performance.now() - t0;
      try { marker = JSON.parse(readFileSync(readyFile, 'utf8')); } catch { marker = null; }
      if (marker) break;
    }
    await sleep(5);
  }
  killTree(child.pid);
  await sleep(250);
  if (!marker) throw new Error(`${protoKey}: ready-file nicht erschienen (${timeoutMs} ms)`);
  return { wallMs: round(wallMs, 1), windowMs: round(marker.windowMs, 1), readyMs: round(marker.readyMs, 1), pid: marker.pid };
}

async function measureStart(protoKey, runs) {
  const dir = join(TMP, protoKey + '-ready');
  mkdirSync(dir, { recursive: true });
  const readyFile = join(dir, 'ready.json');
  const warm = [];
  for (let i = 0; i < runs; i++) {
    warm.push(await measureStartOnce(protoKey, [], readyFile));
    await sleep(350);
  }
  const cold = [];
  for (let i = 0; i < runs; i++) {
    clearProc(protoKey);
    await sleep(3000);
    cold.push(await measureStartOnce(protoKey, [], readyFile));
    await sleep(250);
  }
  return {
    warm: {
      runs: warm.length,
      wallMs: stats(warm.map((r) => r.wallMs)),
      windowMsInternal: stats(warm.map((r) => r.windowMs)),
      readyMsInternal: stats(warm.map((r) => r.readyMs)),
      raw: warm,
    },
    cold: {
      runs: cold.length,
      wallMs: stats(cold.map((r) => r.wallMs)),
      windowMsInternal: stats(cold.map((r) => r.windowMs)),
      readyMsInternal: stats(cold.map((r) => r.readyMs)),
      raw: cold,
    },
    method: 'wallMs = Zeit von spawn() bis zum Erscheinen der ready-file (externe Uhr, 5-ms-Abfrage). windowMs/readyMs = In-App-Uhr ab Prozessstart. Kaltstart siehe coldNote.',
  };
}

async function measureResource(protoKey, { label, view, animations, durationMs = 6000, includeGpu = true, waitMs = 6500 }) {
  const p = PROTOCOLS[protoKey];
  const args = ['--window-size', '1365x768', '--view', view, '--theme', 'dark', '--accent', 'aurora', '--animations', animations, ...p.profileArg(p.cacheDir)];
  const child = spawn(p.exe, args, { stdio: 'ignore', windowsHide: false });
  try {
    await sleep(waitMs);
    if (child.exitCode !== null) throw new Error(`${protoKey}: Prozess vor der Messung beendet (${label})`);
    const m = psJson(join(ROOT, 'scripts', 'measure-process-tree.ps1'), ['-RootPid', String(child.pid), '-DurationMs', String(durationMs), '-IntervalMs', '900', ...(includeGpu ? ['-IncludeGpu'] : [])]);
    return { label, ...m };
  } finally {
    killTree(child.pid);
    await sleep(300);
  }
}

async function runBenchOnce(protoKey, runIndex) {
  const p = PROTOCOLS[protoKey];
  const dir = join(TMP, protoKey + '-bench');
  mkdirSync(dir, { recursive: true });
  const benchFile = join(dir, `bench-${runIndex}.json`);
  try { rmSync(benchFile, { force: true }); } catch {}
  const args = ['--window-size', '1365x768', '--view', 'dashboard', '--theme', 'dark', '--accent', 'aurora', '--animations', 'on', '--bench', benchFile, '--hold', '6000', ...p.profileArg(p.cacheDir)];
  const t0 = performance.now();
  const child = spawn(p.exe, args, { stdio: 'ignore', windowsHide: false });
  let bench = null;
  let sample = null;
  let sampleError = null;
  try {
    await sleep(3500);
    if (child.exitCode === null) {
      try {
        // P02-F02: GPU-Indikatoren werden auch im Lastpfad angefordert.
        sample = psJson(join(ROOT, 'scripts', 'measure-process-tree.ps1'), ['-RootPid', String(child.pid), '-DurationMs', '15000', '-IntervalMs', '1000', '-IncludeGpu']);
      } catch (e) { sampleError = String(e.message || e); }
    }
    while (performance.now() - t0 < 120000) {
      if (existsSync(benchFile)) {
        try { bench = JSON.parse(readFileSync(benchFile, 'utf8')); } catch {}
        if (bench) break;
      }
      if (child.exitCode !== null) break;
      await sleep(100);
    }
  } finally {
    killTree(child.pid);
    await sleep(300);
  }
  if (!bench) throw new Error(`${protoKey}: bench-Ergebnis fehlt (Lauf ${runIndex})`);
  return { wallMs: round(performance.now() - t0, 0), bench, loadSample: sample, loadSampleError: sampleError };
}

function artifactInfo(protoKey) {
  const p = PROTOCOLS[protoKey];
  const exeBytes = existsSync(p.exe) ? statSync(p.exe).size : null;
  const installerDir = p.artifactDirs.installer;
  const installers = installerDir && existsSync(installerDir)
    ? largestIn(installerDir, (n) => n.toLowerCase().endsWith('.exe') && /setup|install/i.test(n)).map((f) => ({ ...f, path: join(installerDir, f.name).replace(ROOT, '.') }))
    : [];
  const unpacked = p.artifactDirs.unpacked;
  // Bei Tauri/GPUI liegt im Release-Ordner viel Build-Beiwerk (Deps, PDBs). Für die
  // "entpackte Anwendung" zählen wir die ausgelieferte EXE; bei Electron den kompletten
  // win-unpacked-Ordner. Keine absoluten Pfade im Bericht (Datenschutz).
  const unpackedBytes = protoKey === 'electron' ? dirSize(unpacked) : exeBytes;
  const runtimeSizes = {};
  if (protoKey === 'electron') {
    for (const f of ['FHCC5-Electron.exe', 'resources/app.asar', 'icudtl.dat', 'ffmpeg.dll', 'v8_context_snapshot.bin']) {
      const fp = join(unpacked, f);
      runtimeSizes[f] = existsSync(fp) ? statSync(fp).size : null;
    }
  } else if (protoKey === 'tauri') {
    runtimeSizes['fhcc5-tauri.exe'] = exeBytes;
    runtimeSizes['WebView2 Runtime (System, nicht gebündelt)'] = null;
  } else {
    runtimeSizes['fhcc5-gpui.exe'] = exeBytes;
  }
  return {
    exe: { path: p.exe.replace(ROOT, '.').replace(/\\/g, '/'), bytes: exeBytes },
    installer: installers[0] ? { ...installers[0], path: installers[0].path.replace(/\\/g, '/') } : null,
    unpackedBytes,
    runtimeSizes,
  };
}

function environmentInfo() {
  const script = `
$cs = Get-CimInstance Win32_ComputerSystem; $cpu = Get-CimInstance Win32_Processor | Select-Object -First 1; $os = Get-CimInstance Win32_OperatingSystem; $gpu = Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion;
$procs = @(Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(FHCC|ollama|DiscordBotClient|FHCC5-Electron|fhcc5-tauri|fhcc5-gpui)' } | Group-Object Name | ForEach-Object { @{ name = $_.Name; count = $_.Count } });
[ordered]@{ computer = $cs.Model; cpu = $cpu.Name; cores = $cpu.NumberOfCores; threads = $cpu.NumberOfLogicalProcessors; ramTotalMB = [math]::Round($cs.TotalPhysicalMemory/1MB); ramFreeMB = [math]::Round($os.FreePhysicalMemory/1024); os = "$($os.Caption) $($os.Version) Build $($os.BuildNumber)"; gpu = @($gpu | ForEach-Object { "$($_.Name) ($($_.DriverVersion))" }); foregroundProcesses = $procs; rustc = (& rustc --version 2>$null); cargo = (& cargo --version 2>$null); node = (& node --version 2>$null) } | ConvertTo-Json -Depth 5 -Compress`;
  try {
    const res = spawnSync(PS, ['-NoProfile', '-Command', script], { encoding: 'utf8', timeout: 30000 });
    const t = res.stdout.trim();
    return JSON.parse(t.slice(t.indexOf('{')));
  } catch (e) {
    return { error: String(e.message || e) };
  }
}

function readBuildTimes() {
  const f = join(REPORTS, 'build-times.json');
  if (!existsSync(f)) return null;
  try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; }
}

/* ------------------------------------------------------------------ */
/* CSV-Erzeugung (gemeinsam für Voll-Lauf und Reaggregation)           */
/* ------------------------------------------------------------------ */

function buildCsv(result) {
  const rows = [];
  function addRow(proto, metric, unit, s, method, note = '') {
    rows.push([proto, metric, unit, s?.median ?? s?.value ?? '', s?.mean ?? '', s?.min ?? '', s?.max ?? '', s?.p95 ?? '', s?.n ?? 1, method, note]);
  }
  function addResourceRows(key, prefix, r, method, extraNote = '') {
    if (!r) return;
    const noteP = r.processCount ? `${r.processCount} Prozesse` : '';
    for (const [metric, unit, label] of [
      ['workingSetMB', 'MB', 'Working Set'],
      ['privateMB', 'MB', 'Private Bytes'],
      ['cpuPercentOneCore', '%', 'CPU (1 logischer Kern = 100 %)'],
    ]) {
      if (r[metric] && isNum(r[metric].median)) addRow(key, `${prefix}.${metric}`, unit, r[metric], `${method} – ${label}`, [noteP, extraNote].filter(Boolean).join('; '));
    }
    if (r.cpuPercentTotal && isNum(r.cpuPercentTotal.median)) {
      addRow(key, `${prefix}.cpuPercentTotal`, '%', r.cpuPercentTotal, `${method} – normiert auf gesamte CPU-Kapazität (CPU eines Kerns / ${r.logicalProcessors || 1} logische Prozessoren)`, [noteP, extraNote].filter(Boolean).join('; '));
    }
    if (isNum(r.gpuDedicatedMB)) addRow(key, `${prefix}.gpuDedicatedMB`, 'MB', { median: r.gpuDedicatedMB, n: 1 }, 'Windows GPU Process Memory (dediziert)', `Status: ${r.gpuStatus || 'available'}; ${r.gpuNote || ''}`);
    if (isNum(r.gpuUtilizationPercent)) addRow(key, `${prefix}.gpuUtilizationPercent`, '%', { median: r.gpuUtilizationPercent, n: 1 }, 'Windows GPU Engine, Summe', `Status: ${r.gpuStatus || 'available'}; ${r.gpuNote || ''}`);
    if (!isNum(r.gpuDedicatedMB) && !isNum(r.gpuUtilizationPercent)) {
      addRow(key, `${prefix}.gpuStatus`, 'status', { median: '', mean: '', min: '', max: '', p95: '', n: r.samples || r.n || 0 }, 'GPU-Status (kein Wert vorhanden)', `${r.gpuStatus || 'not_measured'}; ${r.gpuNote || ''}`);
    }
  }
  for (const [key, r] of Object.entries(result.prototypes || {})) {
    addRow(key, 'start.warm.wallMs', 'ms', r.start.warm.wallMs, 'extern spawn->ready-file', 'n=Wiederholungen');
    addRow(key, 'start.warm.readyMsInternal', 'ms', r.start.warm.readyMsInternal, 'App-Uhr Prozessstart->bedienbar');
    addRow(key, 'start.cold.wallMs', 'ms', r.start.cold.wallMs, 'extern, Cache geleert', r.start.coldNote);
    addRow(key, 'start.cold.readyMsInternal', 'ms', r.start.cold.readyMsInternal, 'App-Uhr, Cache geleert');
    addResourceRows(key, 'resources.idle', r.resources?.idle, 'Prozessbaum, Arbeitsfenster 6 s');
    addResourceRows(key, 'resources.idleNoAnim', r.resources?.idleNoAnim, 'Prozessbaum, Arbeitsfenster 6 s');
    addResourceRows(key, 'resources.table', r.resources?.table, 'Mitgliederansicht 500 Zeilen');
    if (r.resources?.benchLoad) addResourceRows(key, 'resources.benchLoad', r.resources.benchLoad, 'Prozessbaum während interner Benchmark-Last, alle gültigen Läufe zusammengeführt', r.resources.benchLoad.mergedFromRuns ? `${r.resources.benchLoad.mergedFromRuns} Läufe` : '');
    const it = r.interaction || {};
    for (const m of INTERACTION_METRICS) {
      const v = it[m];
      if (v && isNum(v.median)) {
        addRow(key, 'interaction.' + m, 'ms', v, `interne Suite, MEDIAN/mean/min/max/P95 über ${v.runs ?? 1} gültige Läufe (${v.n ?? ''} Aktionen)`, `Aktion bis gerenderter Frame; min/max-Basis: ${v.minMaxBasis || 'k. A.'}; p95 = Maximum der Lauf-P95`);
      }
    }
    if (it.animation && isNum(it.animation.fpsAvg)) addRow(key, 'interaction.animation.fpsAvg', 'fps', { median: it.animation.fpsMedian ?? it.animation.fpsAvg, mean: it.animation.fpsAvg, min: it.animation.fpsMin ?? '', max: it.animation.fpsMax ?? '', p95: '', n: it.animation.samples ?? '' }, '5 s Sternenhimmel, alle gültigen Läufe', `fpsAvg=Mittel über ${it.animation.runs ?? 1} Läufe; samples=Summe ${it.animation.samples ?? ''}`);
    if (it.animation && isNum(it.animation.frameMsP95)) addRow(key, 'interaction.animation.frameMsP95', 'ms', { median: it.animation.frameMsP95, mean: it.animation.frameMsP95Mean ?? '', min: '', max: it.animation.frameMsP95, p95: it.animation.frameMsP95, n: it.animation.samples ?? '' }, '5 s Sternenhimmel, P95 je Lauf', `frameMsP95=Maximum der Lauf-P95 über ${it.animation.runs ?? 1} Läufe`);
    if (it.soak) addRow(key, 'interaction.soak.errors', 'errors', { median: it.soak.errors, n: 1 }, 'Soak über alle gültigen Läufe (Summe)', `${it.soak.moduleSwitches} Modul-, ${it.soak.themeSwitches} Theme-Wechsel, ${it.soak.dialogs} Dialoge`);
    if (r.artifact?.installer) addRow(key, 'artifact.installerBytes', 'bytes', { median: r.artifact.installer.bytes, n: 1 }, 'NSIS-Installer');
    addRow(key, 'artifact.exeBytes', 'bytes', { median: r.artifact.exe.bytes, n: 1 }, 'Hauptprogramm');
    addRow(key, 'artifact.unpackedAppBytes', 'bytes', { median: key === 'electron' ? r.artifact.unpackedBytes : r.artifact.exe.bytes, n: 1 }, key === 'electron' ? 'win-unpacked gesamt' : 'ausgelieferte EXE (ohne System-WebView2)');
  }
  const buildTimes = readBuildTimes();
  if (buildTimes && buildTimes.prototypes) {
    for (const [key, bt] of Object.entries(buildTimes.prototypes)) {
      if (bt.cleanBuildSeconds) addRow(key, 'build.cleanSeconds', 's', { median: bt.cleanBuildSeconds, n: 1 }, bt.method || 'sauberer Release-Build');
    }
  }
  const header = ['prototype', 'metric', 'unit', 'median', 'mean', 'min', 'max', 'p95', 'n', 'method', 'note'];
  return [header.join(','), ...rows.map((row) => row.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))].join('\n') + '\n';
}

function writeReports(result) {
  writeFileSync(join(REPORTS, 'benchmarks.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
  writeFileSync(join(REPORTS, 'benchmarks.csv'), buildCsv(result), 'utf8');
}

function updatedMethodology(existing) {
  const m = existing && typeof existing === 'object' ? { ...existing } : {};
  m.start = '10 Warmstarts und 10 Kaltstarts je Prototyp, 1365x768, Dashboard, Dunkel, Aurora. wallMs extern ab spawn bis ready-file; windowMs/readyMs aus der App. Median/Mittel/Min/Max/P95 korrekt aus den Rohläufen (start.*.raw).';
  m.resources = 'Prozessbaum (Elternprozess + alle Nachfahren, inkl. WebView2-Kindprozesse) über Win32_Process; Working Set und Private Bytes summiert; CPU als Prozent eines logischen Kerns (cpuPercentOneCore) und zusätzlich normiert auf die gesamte CPU-Kapazität (cpuPercentTotal = cpuPercentOneCore / Anzahl logischer Prozessoren, hier 16). GPU über Windows-GPU-Indikatoren (dediziert + Engine-Auslastung, Summe) mit Status: not_measured (nicht angefordert), not_measurable (technisch nicht verfügbar), measurement_failed (Abfrage ohne Wert) oder available (Wert vorhanden). Idle = 6 s Messfenster nach 6,5 s Aufwärmzeit; Median/Mittel/Min/Max/P95 aus den Roh-Serien.';
  m.interaction = 'Interne Benchmark-Suite (--bench) der Prototypen: Module/TTC Hebel, Theme, Akzent, Suche, Dialog, Toast, 500-Zeilen-Tabelle, 5 s Sternenhimmel, Soak 200/100/100. Alle gültigen Läufe werden aggregiert. Die Suite liefert je Lauf nur Zusammenfassungen (keine Roh-Einzelwerte): median/mean = Median/Mittel der Lauf-Mediane, min/max aus Lauf-Minima/-Maxima (falls vorhanden, sonst Lauf-Mediane), p95 = Maximum der Lauf-P95, n = Summe der Aktionen, Details in perRun. 60-Hz-Bildtakt begrenzt rAF-Messungen auf ~2 Frames.';
  m.cpuNormalization = 'cpuPercentTotal = cpuPercentOneCore / logicalProcessors (16 logische Prozessoren, AMD Ryzen 9 PRO 8945HS). Die ursprünglichen Werte je logischem Kern bleiben unverändert dokumentiert.';
  m.gpuUnderLoad = 'Historische Lastwerte (Hauptlauf) wurden mit gpuStatus=not_measured erfasst, weil der Lastpfad die GPU-Indikatoren nicht anforderte. Das Skript fordert sie jetzt mit -IncludeGpu an; eine fokussierte Nachmessung steht – falls durchgeführt – in reports/benchmarks-gpu-load.json und ist nicht Teil der historischen Rohdaten.';
  const lim = [
    'Windows-Dateisystemcache ließ sich ohne Systemeingriff nicht leeren; Kaltstarts sind daher Näherungen (anwendungseigener Cache wird geleert).',
    'GPU-Speicher/Auslastung stammen aus Windows-Indikatoren (ein Sample am Ende des Messfensters) und sind nur so zuverlässig wie die Herstellertreiber; fehlende Werte sind null mit Status, nie 0.',
    'Die Messung lief bei laufender produktiver FHCC-App und weiterer Hintergrunddienste; absolute Werte sind dadurch beeinflusst, die Vergleichsbedingungen sind für alle drei Prototypen gleich.',
    'UI und Backend sind in den Prototypen nicht getrennt: alle drei haben kein separates Backend. Der UI-Anteil ist jeweils die gesamte App.',
    'Die interne Benchmark-Suite liefert keine Roh-Einzelwerte je Aktion; die Aggregation über mehrere Läufe erfolgt daher transparent über Lauf-Zusammenfassungen (siehe methodology.interaction).',
  ];
  m.limitations = lim;
  return m;
}

function p02Metadata(existing, extra = {}) {
  return {
    ...(existing && typeof existing === 'object' ? existing : {}),
    ...extra,
    schema: 2,
    reaggregatedAt: new Date().toISOString(),
    p02Corrections: {
      F01: 'Median/Mittel/Min/Max aus Rohwerten berechnet; fehlende Werte null mit Status; keine Anpassung der Rohdaten.',
      F02: 'GPU-Status not_measured/not_measurable/measurement_failed/available; Lastpfad fordert GPU mit -IncludeGpu an; historische Lastwerte bleiben not_measured.',
      F03: 'cpuPercentTotal = cpuPercentOneCore / logische Prozessoren zusätzlich ausgewiesen; Originalwerte unverändert.',
      F06: 'Alle gültigen Benchmark-Läufe und Lastproben aggregiert statt nur des letzten Laufs; perRun-Details enthalten.',
    },
  };
}

/** Reaggregiert vorhandene Rohdaten in reports/benchmarks.json, ohne Apps zu starten. */
function reaggregateExisting() {
  const file = join(REPORTS, 'benchmarks.json');
  const result = JSON.parse(readFileSync(file, 'utf8'));
  const logical = Number(result.environment?.threads) > 0 ? Number(result.environment.threads) : 16;
  result.methodology = updatedMethodology(result.methodology);
  for (const key of Object.keys(result.prototypes || {})) {
    const p = result.prototypes[key];
    if (!p.resources) p.resources = {};
    for (const name of ['idle', 'idleNoAnim', 'table']) {
      if (p.resources[name]) p.resources[name] = enrichResourceResult(p.resources[name], logical);
    }
    const benchRuns = Array.isArray(p.benchRuns) ? p.benchRuns : [];
    const load = aggregateLoadSamples(benchRuns, logical);
    p.resources.benchLoad = load;
    p.resources.benchLoadError = load.loadSampleError || null;
    p.resources.logicalProcessors = logical;
    p.interaction = aggregateBenchRuns(benchRuns);
    p.aggregation = {
      version: 2,
      logicalProcessors: logical,
      benchRunsIncluded: benchRuns.filter((r) => r && r.bench && !r.error).length,
      benchRunsSkipped: benchRuns.filter((r) => !r || !r.bench || r.error).length,
      note: 'Alle gültigen Wiederholungen einbezogen; interne Suite ohne Roh-Einzelwerte (Lauf-Zusammenfassungen in interaction.*.perRun).',
    };
  }
  const merged = p02Metadata(result, { focusedGpuLoadFollowUp: existsSync(join(REPORTS, 'benchmarks-gpu-load.json')) ? 'reports/benchmarks-gpu-load.json' : null });
  writeReports(merged);
  console.log(`Reaggregiert: ${Object.keys(merged.prototypes).length} Prototypen, logische Prozessoren=${logical}. Geschrieben: reports/benchmarks.json, reports/benchmarks.csv`);
}

/* ------------------------------------------------------------------ */
/* Fokussierte GPU-unter-Last-Nachmessung (P02-F02, optional)          */
/* ------------------------------------------------------------------ */

async function runGpuLoadFocused() {
  mkdirSync(TMP, { recursive: true });
  mkdirSync(REPORTS, { recursive: true });
  const keys = Object.keys(PROTOCOLS).filter((k) => !ONLY || k === ONLY);
  const env = environmentInfo();
  const logical = Number(env.threads) > 0 ? Number(env.threads) : 16;
  const out = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    purpose: 'Fokussierte Nachmessung P02-F02: GPU-Speicher und -Auslastung während der internen Benchmark-Last (nur Lastpfad, kein vollständiger Benchmark-Neulauf).',
    machine: 'MINISFORUM UM890 Pro (EliteMini Series)',
    environment: env,
    note: 'Läuft bei aktivem Produktivbetrieb (Störfaktor). Ein GPU-Sample am Ende des 15-s-Fensters je Lauf. Die historischen Werte in reports/benchmarks.json bleiben unverändert (gpuStatus=not_measured); diese Datei ergänzt den Nachweis getrennt.',
    logicalProcessors: logical,
    method: 'Release-Prototyp mit --bench und --animations on; ab 3,5 s Prozessbaum-Messung über 15 s mit measure-process-tree.ps1 -IncludeGpu (GPU-Indikatoren GPU Process Memory + GPU Engine).',
    prototypes: {},
  };
  let failed = 0;
  for (const key of keys) {
    const p = PROTOCOLS[key];
    if (!existsSync(p.exe)) {
      out.prototypes[key] = { label: p.label, error: `Release-Artefakt fehlt: ${p.exe.replace(ROOT, '.')}`, gpuStatus: 'measurement_failed' };
      failed++;
      continue;
    }
    console.log(`[${key}] GPU-unter-Last-Nachmessung ...`);
    clearProc(key);
    let entry;
    try {
      const b = await runBenchOnce(key, 'gpu-load');
      const sample = b.loadSample ? enrichResourceResult(b.loadSample, logical) : null;
      entry = {
        label: p.label,
        measuredAt: new Date().toISOString(),
        wallMs: b.wallMs,
        gpuStatus: sample ? sample.gpuStatus : 'measurement_failed',
        gpuDedicatedMB: sample ? sample.gpuDedicatedMB : null,
        gpuUtilizationPercent: sample ? sample.gpuUtilizationPercent : null,
        gpuNote: sample ? sample.gpuNote : (b.loadSampleError || 'keine Lastprobe erhalten'),
        loadSample: sample,
        loadSampleError: b.loadSampleError || null,
      };
      if (entry.gpuStatus !== 'available') failed++;
    } catch (e) {
      entry = { label: p.label, measuredAt: new Date().toISOString(), gpuStatus: 'measurement_failed', gpuDedicatedMB: null, gpuUtilizationPercent: null, gpuNote: String(e.message || e), error: String(e.message || e) };
      failed++;
    }
    out.prototypes[key] = entry;
    console.log(`  GPU-Status=${entry.gpuStatus} dediziert=${entry.gpuDedicatedMB} MB Auslastung=${entry.gpuUtilizationPercent} %`);
    clearProc(key);
    await sleep(500);
  }
  writeFileSync(join(REPORTS, 'benchmarks-gpu-load.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`Geschrieben: reports/benchmarks-gpu-load.json (${Object.keys(out.prototypes).length} Prototypen, ohne GPU-Wert: ${failed})`);
}

/* ------------------------------------------------------------------ */
/* Vollständiger Benchmark-Lauf                                        */
/* ------------------------------------------------------------------ */

async function main() {
  if (REAGGREGATE) { reaggregateExisting(); return; }
  if (GPU_LOAD_ONLY) { await runGpuLoadFocused(); return; }
  mkdirSync(TMP, { recursive: true });
  mkdirSync(REPORTS, { recursive: true });
  const keys = Object.keys(PROTOCOLS).filter((k) => !ONLY || k === ONLY);
  const env = environmentInfo();
  const logical = Number(env.threads) > 0 ? Number(env.threads) : 16;
  const result = {
    schema: 2,
    generatedAt: new Date().toISOString(),
    machine: 'MINISFORUM UM890 Pro (EliteMini Series)',
    environment: env,
    note: 'Release-Builds der Prototypen. Die produktive FHCC 4.2.1-test.7, Ollama und weitere Dienste liefen während der Messung weiter (Störfaktor). Keine Systemeinstellung geändert.',
    sharedData: { path: 'prototypes/shared/data.json', sha256: sharedHash, modules: sharedJson.modules.length, members: sharedJson.members.length, boosterRoles: sharedJson.boosterRoles.length },
    methodology: updatedMethodology({}),
    prototypes: {},
  };

  for (const key of keys) {
    const p = PROTOCOLS[key];
    if (!existsSync(p.exe)) throw new Error(`Release-Artefakt fehlt: ${p.exe}`);
    console.log(`\n[${key}] Startmessung (${START_RUNS} warm + ${START_RUNS} kalt) ...`);
    clearProc(key);
    const start = await measureStart(key, START_RUNS);
    console.log(`  warm wall median=${start.warm.wallMs.median} ms p95=${start.warm.wallMs.p95} ms | ready(intern) median=${start.warm.readyMsInternal.median} ms`);
    console.log(`  kalt wall median=${start.cold.wallMs.median} ms p95=${start.cold.wallMs.p95} ms | ready(intern) median=${start.cold.readyMsInternal.median} ms`);

    console.log(`[${key}] Ressourcenmessungen ...`);
    const idle = enrichResourceResult(await measureResource(key, { label: 'idle-dashboard-animation-on', view: 'dashboard', animations: 'on' }), logical);
    const idleNoAnim = enrichResourceResult(await measureResource(key, { label: 'idle-dashboard-animation-off', view: 'dashboard', animations: 'off' }), logical);
    const table = enrichResourceResult(await measureResource(key, { label: 'members-500-table-animation-off', view: 'members', animations: 'off' }), logical);
    console.log(`  idle WS median=${idle.workingSetMB.median} MB, CPU median=${idle.cpuPercentOneCore.median} % (${idle.cpuPercentTotal.median} % gesamt), GPU=${idle.gpuStatus}, processes=${idle.processCount}`);
    console.log(`  table WS median=${table.workingSetMB.median} MB, CPU median=${table.cpuPercentOneCore.median} %, processes=${table.processCount}`);

    console.log(`[${key}] interne Benchmark-Suite (${BENCH_RUNS} Läufe) ...`);
    const benchRuns = [];
    for (let i = 0; i < BENCH_RUNS; i++) {
      const b = await runBenchOnce(key, i + 1);
      benchRuns.push(b);
      console.log(`  Lauf ${i + 1}: module switch median=${b.bench.moduleSwitchMs?.median} ms, fps=${b.bench.animation?.fpsAvg}, soak errors=${b.bench.soak?.errors}, load GPU=${b.loadSample ? inferGpuStatus(b.loadSample) : 'fehlgeschlagen'}`);
    }
    const benchLoad = aggregateLoadSamples(benchRuns, logical);
    const interaction = aggregateBenchRuns(benchRuns);
    console.log(`  aggregiert über ${benchRuns.length} Läufe: module median=${interaction.moduleSwitchMs.median} ms, fps=${interaction.animation.fpsAvg}, soak errors=${interaction.soak.errors}`);

    result.prototypes[key] = {
      label: p.label,
      versions: p.versions,
      artifact: artifactInfo(key),
      start: { ...start, coldNote: p.coldNote },
      resources: { idle, idleNoAnim, table, benchLoad, benchLoadError: benchLoad.loadSampleError || null, logicalProcessors: logical },
      interaction,
      benchRuns,
      processCount: { idle: idle.processCount, idleNoAnim: idleNoAnim.processCount, table: table.processCount, idleProcessNames: idle.processNames },
      aggregation: {
        version: 2,
        logicalProcessors: logical,
        benchRunsIncluded: benchRuns.length,
        benchRunsSkipped: 0,
        note: 'Alle gültigen Wiederholungen einbezogen; interne Suite ohne Roh-Einzelwerte (Lauf-Zusammenfassungen in interaction.*.perRun).',
      },
    };
  }
  const finalResult = p02Metadata(result, { focusedGpuLoadFollowUp: existsSync(join(REPORTS, 'benchmarks-gpu-load.json')) ? 'reports/benchmarks-gpu-load.json' : null });
  writeReports(finalResult);
  console.log(`\nGeschrieben: reports/benchmarks.json, reports/benchmarks.csv (shared data sha256=${sharedHash})`);
}

main().catch((err) => {
  console.error('BENCHMARK FEHLER:', err && err.stack ? err.stack : err);
  process.exit(1);
});
