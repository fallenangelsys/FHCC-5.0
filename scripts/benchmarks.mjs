#!/usr/bin/env node
/**
 * FHCC 5.0 – Phase 02: reproduzierbare Leistungsmessung der drei Prototypen.
 *
 * Misst ausschließlich die gebauten Release-Artefakte der Prototypen in
 * prototypes/{electron,tauri,gpui}. Die produktive FHCC-Installation und fremde
 * Prozesse werden nicht gestartet, gestoppt oder verändert.
 *
 * Aufruf:
 *   node scripts/benchmarks.mjs                 # alle drei Prototypen
 *   node scripts/benchmarks.mjs --only gpui     # ein Prototyp
 *   node scripts/benchmarks.mjs --runs 10       # Startwiederholungen (Standard 10)
 *
 * Ergebnis: reports/benchmarks.json und reports/benchmarks.csv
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

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function round(n, d = 2) { return n === null || n === undefined || Number.isNaN(n) ? null : Math.round(n * 10 ** d) / 10 ** d; }
function stats(values) {
  const v = values.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return { n: 0, median: null, mean: null, min: null, max: null, p95: null };
  const sum = v.reduce((a, b) => a + b, 0);
  const median = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  const p95 = v[Math.min(v.length - 1, Math.ceil(v.length * 0.95) - 1)];
  return { n: v.length, median: round(median), mean: round(sum / v.length), min: round(v[0]), max: round(v[v.length - 1]), p95: round(p95) };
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
        sample = psJson(join(ROOT, 'scripts', 'measure-process-tree.ps1'), ['-RootPid', String(child.pid), '-DurationMs', '15000', '-IntervalMs', '1000']);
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

async function main() {
  mkdirSync(TMP, { recursive: true });
  mkdirSync(REPORTS, { recursive: true });
  const keys = Object.keys(PROTOCOLS).filter((k) => !ONLY || k === ONLY);
  const result = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    machine: 'MINISFORUM UM890 Pro (EliteMini Series)',
    environment: environmentInfo(),
    note: 'Release-Builds der Prototypen. Die produktive FHCC 4.2.1-test.7, Ollama und weitere Dienste liefen während der Messung weiter (Störfaktor). Keine Systemeinstellung geändert.',
    sharedData: { path: 'prototypes/shared/data.json', sha256: sharedHash, modules: sharedJson.modules.length, members: sharedJson.members.length, boosterRoles: sharedJson.boosterRoles.length },
    methodology: {
      start: '10 Warmstarts und 10 Kaltstarts je Prototyp, 1365x768, Dashboard, Dunkel, Aurora. wallMs extern ab spawn bis ready-file; windowMs/readyMs aus der App.',
      resources: 'Prozessbaum (Elternprozess + alle Nachfahren, inkl. WebView2-Kindprozesse) über Win32_Process; Working Set und Private Bytes summiert; CPU als Prozent eines logischen Kerns; GPU über Windows-GPU-Indikatoren (dediziert + Engine-Auslastung, Summe). Idle = 6 s Messfenster nach 6,5 s Aufwärmzeit.',
      interaction: 'Interne Benchmark-Suite (--bench) der Prototypen: Module/TTC Hebel, Theme, Akzent, Suche, Dialog, Toast, 500-Zeilen-Tabelle, 5 s Sternenhimmel, Soak 200/100/100. Median/P95 aus n Messungen; 60-Hz-Bildtakt begrenzt rAF-Messungen auf ~2 Frames.',
      limitations: [
        'Windows-Dateisystemcache ließ sich ohne Systemeingriff nicht leeren; Kaltstarts sind daher Näherungen (anwendungseigener Cache wird geleert).',
        'GPU-Speicher/Auslastung stammen aus Windows-Indikatoren und sind nur so zuverlässig wie die Herstellertreiber; fehlende Werte sind null.',
        'Die Messung lief bei laufender produktiver FHCC-App und weiterer Hintergrunddienste; absolute Werte sind dadurch beeinflusst, die Vergleichsbedingungen sind für alle drei Prototypen gleich.',
        'UI und Backend sind in den Prototypen nicht getrennt: alle drei haben kein separates Backend. Der UI-Anteil ist jeweils die gesamte App.',
      ],
    },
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
    const idle = await measureResource(key, { label: 'idle-dashboard-animation-on', view: 'dashboard', animations: 'on' });
    const idleNoAnim = await measureResource(key, { label: 'idle-dashboard-animation-off', view: 'dashboard', animations: 'off' });
    const table = await measureResource(key, { label: 'members-500-table-animation-off', view: 'members', animations: 'off' });
    console.log(`  idle WS avg=${idle.workingSetMB.avg} MB, CPU avg=${idle.cpuPercentOneCore.avg} %, processes=${idle.processCount}`);
    console.log(`  table WS avg=${table.workingSetMB.avg} MB, CPU avg=${table.cpuPercentOneCore.avg} %, processes=${table.processCount}`);

    console.log(`[${key}] interne Benchmark-Suite (${BENCH_RUNS} Läufe) ...`);
    const benchRuns = [];
    for (let i = 0; i < BENCH_RUNS; i++) {
      const b = await runBenchOnce(key, i + 1);
      benchRuns.push(b);
      console.log(`  Lauf ${i + 1}: module switch median=${b.bench.moduleSwitchMs?.median} ms, fps=${b.bench.animation?.fpsAvg}, soak errors=${b.bench.soak?.errors}`);
    }
    const bench = benchRuns[benchRuns.length - 1].bench;
    const loadSample = benchRuns[benchRuns.length - 1].loadSample;

    result.prototypes[key] = {
      label: p.label,
      versions: p.versions,
      artifact: artifactInfo(key),
      start: { ...start, coldNote: p.coldNote },
      resources: { idle, idleNoAnim, table, benchLoad: loadSample, benchLoadError: benchRuns[benchRuns.length - 1].loadSampleError },
      interaction: bench,
      benchRuns: benchRuns.map((b) => ({ wallMs: b.wallMs, bench: b.bench, loadSample: b.loadSample })),
      processCount: { idle: idle.processCount, idleNoAnim: idleNoAnim.processCount, table: table.processCount, idleProcessNames: idle.processNames },
    };
  }

  // Vergleichstabelle als CSV
  const csvRows = [];
  function addRow(proto, metric, unit, s, method, note = '') {
    csvRows.push([proto, metric, unit, s?.median ?? s?.value ?? '', s?.mean ?? '', s?.min ?? '', s?.max ?? '', s?.p95 ?? '', s?.n ?? 1, method, note]);
  }
  for (const [key, r] of Object.entries(result.prototypes)) {
    addRow(key, 'start.warm.wallMs', 'ms', r.start.warm.wallMs, 'extern spawn->ready-file', 'n=Wiederholungen');
    addRow(key, 'start.warm.readyMsInternal', 'ms', r.start.warm.readyMsInternal, 'App-Uhr Prozessstart->bedienbar');
    addRow(key, 'start.cold.wallMs', 'ms', r.start.cold.wallMs, 'extern, Cache geleert', r.start.coldNote);
    addRow(key, 'start.cold.readyMsInternal', 'ms', r.start.cold.readyMsInternal, 'App-Uhr, Cache geleert');
    addRow(key, 'resources.idle.workingSetMB', 'MB', { median: r.resources.idle.workingSetMB.avg, mean: r.resources.idle.workingSetMB.avg, min: r.resources.idle.workingSetMB.min, max: r.resources.idle.workingSetMB.max, p95: null, n: r.resources.idle.samples }, 'Prozessbaum, Arbeitsfenster 6 s', r.resources.idle.processCount + ' Prozesse');
    addRow(key, 'resources.idleNoAnim.workingSetMB', 'MB', { median: r.resources.idleNoAnim.workingSetMB.avg, mean: r.resources.idleNoAnim.workingSetMB.avg, min: r.resources.idleNoAnim.workingSetMB.min, max: r.resources.idleNoAnim.workingSetMB.max, n: r.resources.idleNoAnim.samples }, 'Prozessbaum, Arbeitsfenster 6 s');
    addRow(key, 'resources.table.workingSetMB', 'MB', { median: r.resources.table.workingSetMB.avg, mean: r.resources.table.workingSetMB.avg, min: r.resources.table.workingSetMB.min, max: r.resources.table.workingSetMB.max, n: r.resources.table.samples }, 'Mitgliederansicht 500 Zeilen');
    addRow(key, 'resources.idle.cpuPercentOneCore', '%', { median: r.resources.idle.cpuPercentOneCore.avg, mean: r.resources.idle.cpuPercentOneCore.avg, min: r.resources.idle.cpuPercentOneCore.avg, max: r.resources.idle.cpuPercentOneCore.max, n: r.resources.idle.samples }, 'CPU-Zeit/Zeit, 1 Kern = 100 %');
    addRow(key, 'resources.idleNoAnim.cpuPercentOneCore', '%', { median: r.resources.idleNoAnim.cpuPercentOneCore.avg, mean: r.resources.idleNoAnim.cpuPercentOneCore.avg, min: r.resources.idleNoAnim.cpuPercentOneCore.avg, max: r.resources.idleNoAnim.cpuPercentOneCore.max, n: r.resources.idleNoAnim.samples }, 'CPU-Zeit/Zeit, 1 Kern = 100 %');
    addRow(key, 'resources.table.cpuPercentOneCore', '%', { median: r.resources.table.cpuPercentOneCore.avg, mean: r.resources.table.cpuPercentOneCore.avg, min: r.resources.table.cpuPercentOneCore.avg, max: r.resources.table.cpuPercentOneCore.max, n: r.resources.table.samples }, 'CPU-Zeit/Zeit, 1 Kern = 100 %');
    if (r.resources.idle.gpuDedicatedMB !== null && r.resources.idle.gpuDedicatedMB !== undefined) addRow(key, 'resources.idle.gpuDedicatedMB', 'MB', { median: r.resources.idle.gpuDedicatedMB, n: 1 }, 'Windows GPU Process Memory', r.resources.idle.gpuNote || '');
    if (r.resources.idle.gpuUtilizationPercent !== null && r.resources.idle.gpuUtilizationPercent !== undefined) addRow(key, 'resources.idle.gpuUtilizationPercent', '%', { median: r.resources.idle.gpuUtilizationPercent, n: 1 }, 'Windows GPU Engine, Summe');
    const it = r.interaction || {};
    for (const m of ['moduleSwitchMs', 'themeSwitchMs', 'accentSwitchMs', 'searchMs', 'dialogOpenMs', 'toastMs', 'tableRenderMs']) {
      if (it[m]) addRow(key, 'interaction.' + m, 'ms', it[m], 'interne Suite, MEDIAN/mean/min/max/P95 aus n', 'Aktion bis gerenderter Frame');
    }
    if (it.animation) addRow(key, 'interaction.animation.fpsAvg', 'fps', { median: it.animation.fpsAvg, n: it.animation.samples }, '5 s Sternenhimmel');
    if (it.animation) addRow(key, 'interaction.animation.frameMsP95', 'ms', { median: it.animation.frameMsP95, n: it.animation.samples }, '5 s Sternenhimmel');
    if (r.artifact.installer) addRow(key, 'artifact.installerBytes', 'bytes', { median: r.artifact.installer.bytes, n: 1 }, 'NSIS-Installer');
    addRow(key, 'artifact.exeBytes', 'bytes', { median: r.artifact.exe.bytes, n: 1 }, 'Hauptprogramm');
    addRow(key, 'artifact.unpackedAppBytes', 'bytes', { median: key === 'electron' ? r.artifact.unpackedBytes : r.artifact.exe.bytes, n: 1 }, key === 'electron' ? 'win-unpacked gesamt' : 'ausgelieferte EXE (ohne System-WebView2)' );
  }
  const buildTimes = readBuildTimes();
  if (buildTimes && buildTimes.prototypes) {
    for (const [key, bt] of Object.entries(buildTimes.prototypes)) {
      if (bt.cleanBuildSeconds) addRow(key, 'build.cleanSeconds', 's', { median: bt.cleanBuildSeconds, n: 1 }, bt.method || 'sauberer Release-Build');
    }
  }
  const csvHeader = ['prototype', 'metric', 'unit', 'median', 'mean', 'min', 'max', 'p95', 'n', 'method', 'note'];
  const csv = [csvHeader.join(','), ...csvRows.map((row) => row.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))].join('\n') + '\n';
  writeFileSync(join(REPORTS, 'benchmarks.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
  writeFileSync(join(REPORTS, 'benchmarks.csv'), csv, 'utf8');
  console.log(`\nGeschrieben: reports/benchmarks.json, reports/benchmarks.csv (shared data sha256=${sharedHash})`);
}

main().catch((err) => {
  console.error('BENCHMARK FEHLER:', err && err.stack ? err.stack : err);
  process.exit(1);
});
