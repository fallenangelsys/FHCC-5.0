#!/usr/bin/env node
/**
 * FHCC 5.0 – Phase 03: Praktische Windows-Prüfung des Tauri-Desktop-Fundaments.
 *
 * Startet ausschließlich die eigene Release-Anwendung sowie die synthetische
 * Test-Engine mit isolierten Testdaten-Verzeichnissen unter %TEMP%. Es werden
 * keine produktiven Prozesse, Dienste, Datenbanken oder Zugangsdaten berührt.
 * Der Engine-Bearer-Token wird nur intern für Testanfragen gelesen und niemals
 * ausgegeben oder gespeichert.
 *
 * Aufruf: node scripts/phase03-practical.mjs
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EXE = join(ROOT, 'apps', 'desktop', 'src-tauri', 'target', 'release', 'fhcc5-desktop.exe');
const ENGINE = join(ROOT, 'apps', 'engine', 'dist', 'main.js');
const SHOT_DIR = join(ROOT, 'reports', 'screenshots', 'phase03-desktop');
const REPORT_DIR = join(ROOT, 'reports', 'phase-03');
const RUN = join(os.tmpdir(), 'fhcc5-phase03-practical');
const RUN_TAG = 'fhcc5-phase03-practical';

const result = {
  startedAt: new Date().toISOString(),
  application: 'FHCC 5.0 Technische Vorschau (Phase 03)',
  note: 'Synthetische Test-Engine, isolierte Testverzeichnisse, keine produktiven Daten oder Dienste.',
  environment: {},
  baseline: {},
  checks: {},
  scenarios: {},
  windowChecks: {},
  measurements: {},
  screenshots: [],
  cleanup: {},
  error: null,
};

const shots = [];
const activeUis = new Set();
const activeEngines = new Set();
let readySeq = 0;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round = (n, d = 2) => (typeof n === 'number' && Number.isFinite(n) ? Number(n.toFixed(d)) : null);

function log(msg) {
  console.log(`[phase03 ${new Date().toISOString().slice(11, 19)}] ${msg}`);
}

function psInline(script) {
  const res = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', timeout: 60000 });
  const text = (res.stdout || '').trim();
  const start = text.indexOf('{');
  const startArr = text.indexOf('[');
  const idx = start < 0 ? startArr : startArr < 0 ? start : Math.min(start, startArr);
  if (idx < 0) throw new Error(`PowerShell ohne JSON-Ausgabe: ${text.slice(0, 200)} ${(res.stderr || '').slice(0, 300)}`);
  return JSON.parse(text.slice(idx));
}

function psScript(relScript, args, timeoutMs = 120000) {
  const res = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(ROOT, relScript), ...args], {
    encoding: 'utf8',
    timeout: timeoutMs,
  });
  const text = (res.stdout || '').trim();
  const idx = text.indexOf('{');
  if (idx < 0) throw new Error(`${relScript}: ${text.slice(0, 200)} ${(res.stderr || '').slice(0, 400)}`);
  return JSON.parse(text.slice(idx));
}

function killTree(pid) {
  if (!pid) return;
  try {
    spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', timeout: 20000 });
  } catch {}
}

function processAlive(pid) {
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function systemInfo() {
  return psInline(
    "$os = Get-CimInstance Win32_OperatingSystem; $d = Get-PSDrive C; " +
      "@{ freeMemMB = [math]::Round($os.FreePhysicalMemory / 1024, 1); totalMemMB = [math]::Round($os.TotalVisibleMemorySize / 1024, 1); diskFreeGB = [math]::Round($d.Free / 1GB, 2); diskUsedGB = [math]::Round($d.Used / 1GB, 2) } | ConvertTo-Json -Compress",
  );
}

function prodSnapshot() {
  return psInline(
    "$names = 'FHCC','DiscordBotClient','ollama'; $items = @(); foreach ($n in $names) { $p = @(Get-Process -Name $n -ErrorAction SilentlyContinue | Sort-Object Id); $items += @{ name = $n; count = $p.Count; pids = @($p | ForEach-Object { $_.Id }) } }; $items | ConvertTo-Json -Compress",
  );
}

function ownProcesses() {
  // Nur eigene Prozesse: UI-Prozesse tragen die Bereitschaftsdatei unter
  // %TEMP%/fhcc5-phase03-practical in der Kommandozeile, Engine-Prozesse
  // zusätzlich main.js im Datenverzeichnis des Harness. Fremde Fenster
  // desselben EXE-Namens werden nicht erfasst.
  const script =
    "$all = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { (($_.Name -eq 'fhcc5-desktop.exe') -and $_.CommandLine -and $_.CommandLine.Contains('fhcc5-phase03-practical')) -or (($_.Name -eq 'node.exe') -and $_.CommandLine -and $_.CommandLine.Contains('fhcc5-phase03-practical') -and $_.CommandLine.Contains('main.js')) }); " +
    "$all | ForEach-Object { @{ pid = [int]$_.ProcessId; name = $_.Name; command = $_.CommandLine } } | ConvertTo-Json -Compress";
  const res = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', timeout: 30000 });
  const text = (res.stdout || '').trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [];
  }
}

function cleanupOwnLeftovers() {
  const found = ownProcesses();
  for (const p of found) {
    log(`Räume eigenen Alt-Testprozess auf: ${p.name} PID ${p.pid}`);
    killTree(p.pid);
  }
  return found.map((p) => ({ pid: p.pid, name: p.name }));
}

function winPath(p) {
  return p.split('/').join('\\');
}

async function waitFor(fn, timeoutMs, stepMs = 100, label = 'Bedingung') {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v !== null && v !== undefined && v !== false) return v;
    await sleep(stepMs);
  }
  throw new Error(`Zeitüberschreitung: ${label}`);
}

// ---------- Engine helpers ----------

function readStateFile(stateFile) {
  return JSON.parse(readFileSync(stateFile, 'utf8'));
}

function safeStateSummary(state) {
  return {
    instanceId: state.instanceId,
    pid: state.pid,
    port: state.port,
    protocolVersion: state.protocolVersion,
    schemaVersion: state.schemaVersion,
    testMode: state.testMode,
    startedAt: state.startedAt,
  };
}

async function engineHttp(stateFile, method, path, body) {
  const st = readStateFile(stateFile);
  const headers = {
    authorization: `Bearer ${st.token}`,
    'x-fhcc-request-id': crypto.randomUUID(),
    'x-fhcc-protocol-version': '1',
  };
  if (body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch(`http://127.0.0.1:${st.port}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(4000),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, json };
}

async function startEngine(label, dataDir) {
  mkdirSync(dataDir, { recursive: true });
  const child = spawn(process.execPath, [ENGINE, '--test-mode', '--data-dir', dataDir], { stdio: ['ignore', 'pipe', 'pipe'] });
  let out = '';
  child.stdout.on('data', (d) => { out += d.toString(); });
  child.stderr.on('data', (d) => { out += d.toString(); });
  activeEngines.add(child);
  const stateFile = join(dataDir, 'engine.json');
  const startedAtMs = Date.now();
  await waitFor(() => {
    if (!existsSync(stateFile) || !child.pid) return false;
    try {
      return JSON.parse(readFileSync(stateFile, 'utf8')).pid === child.pid;
    } catch {
      return false;
    }
  }, 12000, 80, `Engine ${label} Zustandsdatei (eigene PID)`);
  await sleep(80);
  const state = readStateFile(stateFile);
  const logFile = join(dataDir, 'logs', 'engine.log');
  return { label, child, pid: state.pid, stateFile, dataDir, logFile, startedAtMs, summary: safeStateSummary(state), output: () => out, stopped: false };
}

function parseLogEntries(logFile) {
  if (!existsSync(logFile)) return [];
  const entries = [];
  for (const line of readFileSync(logFile, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      entries.push(JSON.parse(line));
    } catch {}
  }
  return entries;
}

function firstStatusRequestSince(logFile, sinceMs) {
  for (const entry of parseLogEntries(logFile)) {
    if (entry.message === 'Anfrage verarbeitet' && entry.data?.path === '/api/v1/status') {
      const ts = Date.parse(entry.ts);
      if (Number.isFinite(ts) && ts >= sinceMs) return ts;
    }
  }
  return null;
}

async function waitForStatusRequestSince(logFile, sinceMs, timeoutMs) {
  const ts = await waitFor(() => firstStatusRequestSince(logFile, sinceMs), timeoutMs, 120, `Status-Anfrage ab ${sinceMs}`);
  return ts;
}

async function stopEngineClean(engine) {
  const response = await engineHttp(engine.stateFile, 'POST', '/api/v1/shutdown', { confirm: 'STOP_TEST_ENGINE' });
  const exitCode = await waitFor(
    () => (engine.child.exitCode !== null ? engine.child.exitCode : null),
    6000,
    80,
    'Engine-Beendigung',
  );
  engine.stopped = true;
  activeEngines.delete(engine.child);
  return { httpStatus: response.status, body: response.json, exitCode, stateFileRemoved: !existsSync(engine.stateFile) };
}

async function killEngineHard(engine) {
  killTree(engine.pid);
  await waitFor(() => engine.child.exitCode !== null || !processAlive(engine.pid), 4000, 80, 'Engine-Hard-Kill');
  engine.stopped = true;
  activeEngines.delete(engine.child);
  return { exitCode: engine.child.exitCode, stateFileStillPresent: existsSync(engine.stateFile) };
}

// ---------- UI helpers ----------

async function launchUi(opts) {
  const { engineStateFile, uiDataDir, size = null, scale = null, route = '/', noTestSize = false, label = '' } = opts;
  if (!existsSync(EXE)) throw new Error('Release-EXE fehlt: zuerst npm run build:app ausführen.');
  mkdirSync(uiDataDir, { recursive: true });
  const readyFile = join(RUN, `ready-${++readySeq}.json`);
  rmSync(readyFile, { force: true });
  const args = [];
  if (!noTestSize && size) args.push('--fhcc-test-window-size', `${size[0]}x${size[1]}`);
  if (scale !== null && scale !== undefined) args.push('--fhcc-test-scale', String(scale));
  if (route) args.push('--fhcc-test-route', route);
  args.push('--fhcc-test-ready-file', readyFile);
  const startedAtMs = Date.now();
  const child = spawn(EXE, args, {
    env: { ...process.env, FHCC5_ENGINE_STATE_FILE: engineStateFile, FHCC5_UI_DATA_DIR: uiDataDir },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  activeUis.add(child);
  let stderr = '';
  child.stdout.on('data', () => {});
  child.stderr.on('data', (d) => { stderr += d.toString(); });
  let ready = null;
  const end = Date.now() + 12000;
  while (Date.now() < end) {
    if (child.exitCode !== null) throw new Error(`UI ${label} vorzeitig beendet (${child.exitCode}): ${stderr.slice(0, 400)}`);
    if (existsSync(readyFile)) {
      try {
        const data = JSON.parse(readFileSync(readyFile, 'utf8'));
        if (data.route === route) {
          ready = data;
          break;
        }
      } catch {}
    }
    await sleep(60);
  }
  if (!ready) throw new Error(`UI ${label}: Bereitschaftsdatei für Route ${route} fehlte (stderr: ${stderr.slice(0, 300)})`);
  const readyMs = Date.now() - startedAtMs;
  return { label, child, pid: child.pid, readyMs, ready, readyFile, uiDataDir, stderr: () => stderr, startedAtMs, closed: false };
}

async function waitUiSettled(ms = 1000) {
  await sleep(ms);
}

async function closeUiKill(ui) {
  if (!ui || ui.closed) return;
  if (ui.child.exitCode === null) {
    killTree(ui.pid);
    await sleep(350);
  }
  ui.closed = true;
  activeUis.delete(ui.child);
}

function windowAction(ui, action, extra = []) {
  return psScript('scripts/phase03-window.ps1', ['-RootPid', String(ui.pid), '-Action', action, ...extra]);
}

async function captureShot(ui, name, meta = {}) {
  const out = join(SHOT_DIR, `${name}.png`);
  rmSync(out, { force: true });
  const info = psScript('scripts/capture-window.ps1', ['-RootPid', String(ui.pid), '-OutFile', winPath(out)]);
  const bytes = statSync(out).size;
  const entry = {
    name,
    file: `reports/screenshots/phase03-desktop/${name}.png`,
    bytes,
    clientWidth: info.width,
    clientHeight: info.height,
    ...meta,
  };
  shots.push(entry);
  result.screenshots = shots;
  return entry;
}

async function captureForRoute(engineStateFile, uiDataDir, name, route, size, scale, meta = {}) {
  const ui = await launchUi({ engineStateFile, uiDataDir, route, size, scale, label: name });
  await waitUiSettled(1100);
  const shot = await captureShot(ui, name, { route, windowSize: `${size[0]}x${size[1]}`, zoomScale: scale, ...meta });
  const state = windowAction(ui, 'state');
  await closeUiKill(ui);
  return { shot, readyMs: ui.readyMs, window: { visible: state.visible, client: state.client, rect: state.rect } };
}

// ---------- Measurement aggregation ----------

function stats(values) {
  const clean = values.filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!clean.length) return null;
  const sum = clean.reduce((a, b) => a + b, 0);
  const mean = sum / clean.length;
  const mid = Math.floor(clean.length / 2);
  const median = clean.length % 2 === 1 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2;
  return { n: clean.length, median: round(median), mean: round(mean), min: round(clean[0]), max: round(clean[clean.length - 1]) };
}

function sampleTree(uiPid, enginePid, count, intervalMs) {
  return psScript('scripts/phase03-samples.ps1', [
    '-RootPid', String(uiPid), '-EnginePid', String(enginePid), '-Count', String(count), '-IntervalMs', String(intervalMs),
  ]);
}

function summarizeSamples(sampleSet) {
  const samples = sampleSet.samples || [];
  const logical = sampleSet.logicalProcessors || 16;
  const roles = ['ui', 'webview', 'engine', 'total'];
  const mem = Object.fromEntries(roles.map((r) => [r, { workingSetMB: [], privateMB: [] }]));
  const cpu = Object.fromEntries(roles.map((r) => [r, []]));
  const perSample = [];
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i].processes || [];
    const sums = { ui: { ws: 0, priv: 0 }, webview: { ws: 0, priv: 0 }, engine: { ws: 0, priv: 0 }, total: { ws: 0, priv: 0 } };
    for (const proc of p) {
      const target = proc.role === 'ui' ? sums.ui : proc.role === 'webview' ? sums.webview : proc.role === 'engine' ? sums.engine : null;
      if (target) {
        target.ws += proc.workingSetMB;
        target.priv += proc.privateMB;
      }
      sums.total.ws += proc.workingSetMB;
      sums.total.priv += proc.privateMB;
    }
    for (const r of roles) {
      mem[r].workingSetMB.push(round(sums[r].ws));
      mem[r].privateMB.push(round(sums[r].priv));
    }
    perSample.push({
      ts: samples[i].ts,
      processes: p.length,
      uiMB: round(sums.ui.ws),
      webviewMB: round(sums.webview.ws),
      engineMB: round(sums.engine.ws),
      totalMB: round(sums.total.ws),
      processCounts: {
        ui: p.filter((x) => x.role === 'ui').length,
        webview: p.filter((x) => x.role === 'webview').length,
        engine: p.filter((x) => x.role === 'engine').length,
      },
    });
    if (i > 0) {
      const prev = samples[i - 1];
      const dtSec = (samples[i].ts - prev.ts) / 1000;
      if (dtSec > 0.2) {
        for (const r of roles) {
          const sumNow = p.filter((x) => (r === 'total' ? true : x.role === r)).reduce((a, x) => a + x.cpuSeconds, 0);
          const sumPrev = (prev.processes || []).filter((x) => (r === 'total' ? true : x.role === r)).reduce((a, x) => a + x.cpuSeconds, 0);
          const pctOneCore = (Math.max(0, sumNow - sumPrev) / dtSec) * 100;
          cpu[r].push(pctOneCore);
        }
      }
    }
  }
  const summary = { logicalProcessors: logical, samples: samples.length, intervalMs: sampleSet.intervalMs, perSample };
  for (const r of roles) {
    summary[r] = {
      workingSetMB: stats(mem[r].workingSetMB),
      privateMB: stats(mem[r].privateMB),
      cpuPercentOneCore: stats(cpu[r]),
      cpuPercentTotalNormalized: stats(cpu[r].map((v) => v / logical)),
    };
  }
  return summary;
}

async function measureState(label, ui, enginePid, count, intervalMs, settleMs = 1200) {
  if (settleMs > 0) await sleep(settleMs);
  const raw = sampleTree(ui.pid, enginePid, count, intervalMs);
  const summary = summarizeSamples(raw);
  result.measurements[label] = summary;
  return summary;
}

// ---------- Main flow ----------

async function main() {
  if (!existsSync(EXE)) throw new Error(`Release-EXE fehlt: ${EXE}`);
  if (!existsSync(ENGINE)) throw new Error(`Engine-Build fehlt: ${ENGINE}`);
  mkdirSync(SHOT_DIR, { recursive: true });
  mkdirSync(REPORT_DIR, { recursive: true });

  const leftover = cleanupOwnLeftovers();
  result.cleanup.leftoverProcessesFound = leftover;

  result.environment = {
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    release: os.release(),
    logicalCpus: os.cpus().length,
    cpuModel: (os.cpus()[0]?.model || '').trim(),
    totalMemGB: round(os.totalmem() / 1024 ** 3, 1),
    exeBytes: statSync(EXE).size,
    engineScript: 'apps/engine/dist/main.js',
    testModeOnly: true,
  };
  result.baseline.systemBefore = systemInfo();
  result.baseline.productionProcessesBefore = prodSnapshot();

  if (existsSync(RUN)) rmSync(RUN, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  mkdirSync(RUN, { recursive: true });
  const engineDataA = join(RUN, 'engine-a');
  const uiDataMain = join(RUN, 'ui-main');

  // ---- Phase 1: Engine A + Screenshot-Matrix (3 Größen x 3 Zoomstufen) ----
  log('Starte Test-Engine A und Screenshot-Matrix ...');
  const engineA = await startEngine('A', engineDataA);
  result.checks.engineA = engineA.summary;
  const sizes = [[1920, 1080], [1365, 768], [940, 740]];
  const scales = [['s100', 1.0], ['s125', 1.25], ['s150', 1.5]];
  result.checks.matrix = [];
  let firstStartMs = null;
  for (const [w, h] of sizes) {
    for (const [scaleName, scale] of scales) {
      for (const [view, route] of [['dashboard', '/'], ['modules', '/modules']]) {
        const name = `${w}x${h}-${scaleName}-${view}`;
        const r = await captureForRoute(engineA.stateFile, uiDataMain, name, route, [w, h], scale, { view, scaleName });
        if (firstStartMs === null) firstStartMs = r.readyMs;
        result.checks.matrix.push({ name, route, windowSize: `${w}x${h}`, zoom: scale, readyMs: r.readyMs, client: r.window.client, bytes: r.shot.bytes });
        log(`Matrix ${name} (client ${r.shot.clientWidth}x${r.shot.clientHeight}, ${r.shot.bytes} B, ready ${r.readyMs} ms)`);
      }
    }
  }
  for (const [view, route, name] of [
    ['settings', '/settings', '1365x768-settings'],
    ['diagnostics', '/diagnostics', '1365x768-diagnostics'],
    ['about', '/about', '1365x768-about'],
    ['module-detail', '/modules/boostRoles', '1365x768-module-detail'],
  ]) {
    const r = await captureForRoute(engineA.stateFile, uiDataMain, name, route, [1365, 768], 1.0, { view, scaleName: 's100' });
    result.checks.matrix.push({ name, route, windowSize: '1365x768', zoom: 1.0, readyMs: r.readyMs, client: r.window.client, bytes: r.shot.bytes });
    log(`Ansicht ${name} aufgenommen (${r.shot.bytes} B)`);
  }
  result.checks.firstStartReadyMs = firstStartMs;

  // ---- Phase 2: UI-Crash, Engine läuft weiter (Szenario C) ----
  log('Prüfe UI-Abbruch bei laufender Engine ...');
  const uiCrash = await launchUi({ engineStateFile: engineA.stateFile, uiDataDir: join(RUN, 'ui-crash'), size: [1100, 760], scale: 1.0, route: '/', label: 'ui-crash' });
  await waitUiSettled(700);
  const statusBeforeCrash = await engineHttp(engineA.stateFile, 'GET', '/api/v1/status');
  await closeUiKill(uiCrash);
  await sleep(400);
  const statusAfterUiCrash = await engineHttp(engineA.stateFile, 'GET', '/api/v1/status');
  result.scenarios.uiCrash_engineKeepsRunning = {
    uiClosed: true,
    engineProcessAlive: processAlive(engineA.pid),
    statusBefore: statusBeforeCrash.status,
    statusAfter: statusAfterUiCrash.status,
    sameInstance: statusAfterUiCrash.json?.data?.instanceId === engineA.summary.instanceId,
    engineStillRunning: statusAfterUiCrash.json?.data?.lifecycle === 'running',
  };
  log(`UI-Crash: Engine alive=${result.scenarios.uiCrash_engineKeepsRunning.engineProcessAlive} status=${statusAfterUiCrash.status}`);

  const stopA = await stopEngineClean(engineA);
  result.scenarios.controlledShutdownEngineA = stopA;
  log(`Engine A kontrolliert gestoppt: exit=${stopA.exitCode} stateRemoved=${stopA.stateFileRemoved}`);

  // ---- Phase 3: Oberfläche ohne Engine, Wiederverbindung, Engine-Absturz, Neustart, Zweit-UI ----
  log('Prüfe Oberfläche ohne Engine ...');
  const offlineDir = join(RUN, 'engine-offline');
  const offlineState = join(offlineDir, 'engine.json');
  await captureForRoute(offlineState, join(RUN, 'ui-offline-1'), 'state-engine-stopped-dashboard', '/', [1365, 768], 1.0, { view: 'dashboard', state: 'engine_stopped' });
  await captureForRoute(offlineState, join(RUN, 'ui-offline-2'), 'state-engine-stopped-modules', '/modules', [1365, 768], 1.0, { view: 'modules', state: 'engine_stopped' });

  const uiOffline = await launchUi({ engineStateFile: offlineState, uiDataDir: join(RUN, 'ui-offline-live'), size: [1365, 768], scale: 1.0, route: '/', label: 'ui-offline-live' });
  await waitUiSettled(1200);
  const engineB = await startEngine('B', offlineDir);
  const tokenB = readStateFile(offlineState).token;
  const engineBStartMs = engineB.startedAtMs;
  const firstReqB = await waitForStatusRequestSince(engineB.logFile, engineBStartMs - 50, 18000);
  await sleep(1400);
  const shotReconnect = await captureShot(uiOffline, 'state-reconnected', { view: 'dashboard', state: 'reconnected_after_engine_start' });
  result.scenarios.uiWithoutEngineThenReconnect = {
    uiReadyWithoutEngine: true,
    reconnectRequestObserved: true,
    reconnectMs: firstReqB - engineBStartMs,
    screenshot: shotReconnect.file,
    uiProcessAlive: processAlive(uiOffline.pid),
  };
  log(`Wiederverbindung nach Engine-Start: ${firstReqB - engineBStartMs} ms`);

  // Szenario D: Engine stürzt ab (harter Kill), Oberfläche bleibt nutzbar.
  log('Simuliere Engine-Absturz ...');
  const instanceB = engineB.summary.instanceId;
  const crashB = await killEngineHard(engineB);
  await sleep(3600);
  const shotCrashed = await captureShot(uiOffline, 'state-engine-crashed', { view: 'dashboard', state: 'engine_crashed_stale_state_file' });
  const crashedWindow = windowAction(uiOffline, 'state');
  result.scenarios.engineCrash_uiStaysUsable = {
    engineKilled: true,
    staleStateFileLeftBehind: crashB.stateFileStillPresent,
    uiProcessAlive: processAlive(uiOffline.pid),
    windowVisible: crashedWindow.visible,
    screenshot: shotCrashed.file,
  };
  log(`Engine-Absturz: UI alive=${result.scenarios.engineCrash_uiStaysUsable.uiProcessAlive} stale=${crashB.stateFileStillPresent}`);

  // Szenario F/I: Engine startet neu, neue Verbindungsdaten, UI verbindet sich erneut.
  log('Starte Engine neu und prüfe Wiederverbindung mit neuen Verbindungsdaten ...');
  const engineC = await startEngine('C', offlineDir);
  const tokenC = readStateFile(offlineState).token;
  const engineCStartMs = engineC.startedAtMs;
  const firstReqC = await waitForStatusRequestSince(engineC.logFile, engineCStartMs - 50, 22000);
  await sleep(1400);
  const shotReconnectC = await captureShot(uiOffline, 'state-reconnected-new-instance', { view: 'dashboard', state: 'reconnected_new_engine_instance' });
  const statusC = await engineHttp(offlineState, 'GET', '/api/v1/status');
  result.scenarios.engineRestart_newInstanceReconnect = {
    oldInstanceId: instanceB,
    newInstanceId: engineC.summary.instanceId,
    instanceIdChanged: engineC.summary.instanceId !== instanceB,
    staleStateFileReplaced: existsSync(offlineState),
    reconnectRequestObserved: true,
    reconnectMs: firstReqC - engineCStartMs,
    uiInstanceAfterReconnect: statusC.json?.data?.instanceId,
    matchesNewInstance: statusC.json?.data?.instanceId === engineC.summary.instanceId,
    tokenChanged: tokenB !== tokenC,
    screenshot: shotReconnectC.file,
    uiProcessAlive: processAlive(uiOffline.pid),
  };
  log(`Neustart-Wiederverbindung: ${firstReqC - engineCStartMs} ms, neue Instanz=${result.scenarios.engineRestart_newInstanceReconnect.instanceIdChanged}`);

  // Szenario G: Zweiter UI-Start erzeugt keine zweite Engine.
  log('Starte zweite Oberfläche (Mehrfachstart) ...');
  const uiSecond = await launchUi({ engineStateFile: offlineState, uiDataDir: join(RUN, 'ui-second'), size: [1000, 700], scale: 1.0, route: '/', label: 'ui-second' });
  await waitUiSettled(800);
  const engineCount = ownProcesses().filter((p) => p.name === 'node.exe' && (p.command || '').includes(RUN_TAG) && (p.command || '').includes('main.js')).length;
  const instanceAfterSecond = readStateFile(offlineState).instanceId;
  result.scenarios.secondUiStart_singleEngine = {
    secondUiReady: true,
    ownEngineProcessCount: engineCount,
    instanceUnchanged: instanceAfterSecond === engineC.summary.instanceId,
    uiProcessesRunning: [uiOffline.pid, uiSecond.pid].filter((pid) => processAlive(pid)).length,
  };
  await closeUiKill(uiSecond);
  log(`Mehrfachstart: eigene Engines=${engineCount}, Instanz unverändert=${instanceAfterSecond === engineC.summary.instanceId}`);

  // Szenario H: kontrolliertes Stoppen der Engine bei laufender Oberfläche.
  log('Stoppe Engine C kontrolliert ...');
  const stateCForMutation = readStateFile(offlineState);
  const stopC = await stopEngineClean(engineC);
  await sleep(2600);
  const shotStopped = await captureShot(uiOffline, 'state-engine-stopped-after-ui', { view: 'dashboard', state: 'engine_stopped_ui_running' });
  const offlineWindowAfterStop = windowAction(uiOffline, 'state');
  result.scenarios.controlledShutdown_uiRemains = {
    ...stopC,
    uiProcessAlive: processAlive(uiOffline.pid),
    windowVisible: offlineWindowAfterStop.visible,
    screenshot: shotStopped.file,
  };
  await closeUiKill(uiOffline);
  log(`Kontrolliertes Stoppen C: exit=${stopC.exitCode}, UI alive=${processAlive(uiOffline.pid)}`);

  // Szenario J: inkompatible und beschädigte Verbindungsdaten.
  log('Prüfe inkompatible und beschädigte Verbindungsdaten ...');
  const incompatibleDir = join(RUN, 'engine-incompatible');
  mkdirSync(incompatibleDir, { recursive: true });
  const incompatibleState = join(incompatibleDir, 'engine.json');
  writeFileSync(incompatibleState, JSON.stringify({ ...stateCForMutation, protocolVersion: 99, token: 'synthetic-incompatible-token-0000000000000000' }));
  const uiIncompat = await launchUi({ engineStateFile: incompatibleState, uiDataDir: join(RUN, 'ui-incompat'), size: [1365, 768], scale: 1.0, route: '/', label: 'ui-incompat' });
  await waitUiSettled(1500);
  const shotIncompat = await captureShot(uiIncompat, 'state-incompatible-protocol', { view: 'dashboard', state: 'engine_incompatible_protocol' });
  result.scenarios.incompatibleEngineProtocol = {
    uiReady: true,
    uiProcessAlive: processAlive(uiIncompat.pid),
    screenshot: shotIncompat.file,
    note: 'Der Harness misst hier nur den UI-Zustand. Dass bei inkompatibler Protokollversion kein Netzwerkaufruf erfolgt, belegt der Rust-Test corrupt_and_incompatible_state_files_are_rejected_before_any_network_call.',
  };
  await closeUiKill(uiIncompat);

  const corruptDir = join(RUN, 'engine-corrupt');
  mkdirSync(corruptDir, { recursive: true });
  const corruptState = join(corruptDir, 'engine.json');
  writeFileSync(corruptState, '{kaputt');
  const uiCorrupt = await launchUi({ engineStateFile: corruptState, uiDataDir: join(RUN, 'ui-corrupt'), size: [1365, 768], scale: 1.0, route: '/', label: 'ui-corrupt' });
  await waitUiSettled(1500);
  const shotCorrupt = await captureShot(uiCorrupt, 'state-corrupt-state-file', { view: 'dashboard', state: 'engine_state_corrupt' });
  result.scenarios.corruptEngineState = { uiReady: true, uiProcessAlive: processAlive(uiCorrupt.pid), screenshot: shotCorrupt.file };
  await closeUiKill(uiCorrupt);

  // ---- Phase 4: simulierter Fehlerzustand mit echter Test-Engine ----
  log('Prüfe simulierten Fehlerzustand ...');
  const engineD = await startEngine('D', join(RUN, 'engine-sim'));
  const uiSim = await launchUi({ engineStateFile: engineD.stateFile, uiDataDir: join(RUN, 'ui-sim'), size: [1365, 768], scale: 1.0, route: '/', label: 'ui-sim' });
  await waitUiSettled(1500);
  await engineHttp(engineD.stateFile, 'POST', '/api/v1/test-events', { type: 'discord.connect' });
  await sleep(2500);
  await engineHttp(engineD.stateFile, 'POST', '/api/v1/test-events', { type: 'error.raise' });
  await sleep(2700);
  const shotSim = await captureShot(uiSim, 'state-simulated-error', { view: 'dashboard', state: 'simulated_error_active' });
  result.scenarios.simulatedErrorState = { uiProcessAlive: processAlive(uiSim.pid), screenshot: shotSim.file };
  await closeUiKill(uiSim);
  const stopD = await stopEngineClean(engineD);
  result.scenarios.controlledShutdownEngineD = stopD;

  // ---- Phase 5: Fensteroperationen, Tray-Hintergrund, Fensterzustand ----
  log('Prüfe Fensteroperationen, Schließen in den Tray und Fensterzustand ...');
  const engineE = await startEngine('E', join(RUN, 'engine-res'));
  const uiWinDir = join(RUN, 'ui-window-test');
  const uiWin = await launchUi({ engineStateFile: engineE.stateFile, uiDataDir: uiWinDir, size: [1365, 768], scale: 1.0, route: '/', label: 'ui-window' });
  await waitUiSettled(1200);
  const wInitial = windowAction(uiWin, 'state');
  windowAction(uiWin, 'minimize');
  const wMinState = windowAction(uiWin, 'state');
  const wRestore = windowAction(uiWin, 'restore');
  windowAction(uiWin, 'maximize');
  const wMaxState = windowAction(uiWin, 'state');
  const wRestore2 = windowAction(uiWin, 'restore');
  const wClose = windowAction(uiWin, 'close');
  const closeAlive = processAlive(uiWin.pid);
  const engineAfterClose = await engineHttp(engineE.stateFile, 'GET', '/api/v1/status');
  const tray = (() => {
    try {
      return windowAction(uiWin, 'tray');
    } catch (err) {
      return { ok: false, error: String(err).slice(0, 200) };
    }
  })();
  const wShow = windowAction(uiWin, 'show');
  result.windowChecks = {
    initial: { visible: wInitial.visible, client: wInitial.client, rect: wInitial.rect },
    minimize: { iconicAfter: wMinState.iconic, visibleAfter: wMinState.visible },
    restore: { iconicAfterRestore: wRestore.iconic },
    maximize: { zoomedAfter: wMaxState.zoomed },
    restoreAfterMaximize: { zoomedAfterRestore: wRestore2.zoomed },
    closeToTray: {
      visibleAfterClose: wClose.visible,
      uiProcessAliveAfterClose: closeAlive,
      engineStillRunning: engineAfterClose.json?.data?.lifecycle === 'running',
      enginePidAlive: processAlive(engineE.pid),
    },
    trayDetection: tray.found === true
      ? tray
      : {
          ...tray,
          note: 'UIA-Automatisierung liefert unter Windows 11 keine Taskleisten-Elemente (XAML-Taskleiste); die sichtbare Tray-Prüfung ist offen und für Phase 04 vorgemerkt.',
        },
    showAgain: { visibleAfterShow: wShow.visible },
  };
  log(`Fenster: min iconic=${wMinState.iconic}, max zoomed=${wMaxState.zoomed}, close sichtbar=${wClose.visible}, UI alive=${closeAlive}, Tray gefunden=${tray.found}`);

  // Fensterzustand speichern und wiederherstellen.
  await waitUiSettled(900);
  const stateFileWin = join(uiWinDir, 'window-state.json');
  let savedAfterHide = null;
  if (existsSync(stateFileWin)) savedAfterHide = JSON.parse(readFileSync(stateFileWin, 'utf8'));
  windowAction(uiWin, 'place', ['-X', '120', '-Y', '90', '-W', '1200', '-H', '760']);
  await sleep(900);
  const wClosedForSave = windowAction(uiWin, 'close');
  await sleep(300);
  const savedState = existsSync(stateFileWin) ? JSON.parse(readFileSync(stateFileWin, 'utf8')) : null;
  result.windowChecks.stateFile = {
    path: 'window-state.json (im isolierten UI-Datenverzeichnis)',
    savedAfterHide,
    savedAfterMove: savedState,
    visibleAfterClose: wClosedForSave.visible,
  };
  await closeUiKill(uiWin);

  const uiRestore = await launchUi({
    engineStateFile: engineE.stateFile,
    uiDataDir: uiWinDir,
    route: '/',
    noTestSize: true,
    label: 'ui-restore',
  });
  await waitUiSettled(1400);
  const wRestored = windowAction(uiRestore, 'state');
  const shotRestored = await captureShot(uiRestore, 'state-window-restored', { view: 'dashboard', state: 'restored_window_bounds' });
  const expected = savedState?.bounds || null;
  result.windowChecks.restore = {
    expectedBounds: expected,
    restoredRect: wRestored.rect,
    restoredVisible: wRestored.visible,
    matchesPosition: expected ? Math.abs(expected.x - wRestored.rect.left) <= 8 && Math.abs(expected.y - wRestored.rect.top) <= 8 : null,
    matchesSize: expected ? Math.abs(expected.width - wRestored.rect.width) <= 8 && Math.abs(expected.height - wRestored.rect.height) <= 8 : null,
    screenshot: shotRestored.file,
  };
  await closeUiKill(uiRestore);
  log(`Fensterzustand wiederhergestellt: pos=${result.windowChecks.restore.matchesPosition}, size=${result.windowChecks.restore.matchesSize}`);

  // ---- Phase 6: Ressourcenmessungen und Soak ----
  log('Starte Ressourcenmessungen (sichtbar, minimiert, geschlossen, Soak) ...');
  const resUiDir = join(RUN, 'ui-resources');
  const resUi = await launchUi({ engineStateFile: engineE.stateFile, uiDataDir: resUiDir, size: [1365, 768], scale: 1.0, route: '/', label: 'ui-resources' });
  const uiLaunchMs = resUi.startedAtMs;
  const firstStatusRes = await waitForStatusRequestSince(engineE.logFile, uiLaunchMs - 50, 6000);
  result.measurements.timing = {
    uiStartUntilReadyMs: resUi.readyMs,
    engineConnectFirstStatusMs: firstStatusRes - uiLaunchMs,
    note: 'Startdauer = Prozessstart bis zur Bereitmeldung der Oberfläche; Verbindungsdauer = Prozessstart bis zur ersten Statusanfrage bei der Test-Engine (aus Engine-Protokoll).',
  };
  await sleep(2200);
  await measureState('visibleIdle', resUi, engineE.pid, 5, 1000, 1500);
  log(`Sichtbar im Leerlauf: ${JSON.stringify(result.measurements.visibleIdle?.total?.workingSetMB)} MB gesamt`);

  windowAction(resUi, 'minimize');
  await measureState('minimizedIdle', resUi, engineE.pid, 5, 1000, 2500);
  windowAction(resUi, 'restore');
  await sleep(1200);

  const closeForHidden = windowAction(resUi, 'close');
  result.checks.hiddenWindowVisible = closeForHidden.visible;
  await measureState('hiddenTrayIdle', resUi, engineE.pid, 5, 1000, 3000);
  log(`Tray/geschlossen im Leerlauf: ${JSON.stringify(result.measurements.hiddenTrayIdle?.total?.workingSetMB)} MB gesamt`);

  windowAction(resUi, 'show');
  await sleep(1500);
  await measureState('visibleSoak60s', resUi, engineE.pid, 13, 5000, 500);
  log('Soak sichtbar (60 s) abgeschlossen');

  windowAction(resUi, 'close');
  await sleep(2000);
  await measureState('hiddenTraySoak60s', resUi, engineE.pid, 13, 5000, 500);
  log('Soak geschlossen/Tray (60 s) abgeschlossen');
  const engineDuringHiddenSoak = await engineHttp(engineE.stateFile, 'GET', '/api/v1/status');
  result.checks.engineReachableAfterHiddenSoak = engineDuringHiddenSoak.status === 200;

  windowAction(resUi, 'show');
  await sleep(1000);
  const finalWindow = windowAction(resUi, 'state');
  result.checks.windowVisibleAfterSoak = finalWindow.visible;
  await closeUiKill(resUi);

  // Engine allein (Oberfläche beendet)
  const engineOnlyRaw = sampleTree(resUi.pid, engineE.pid, 4, 1000);
  result.measurements.engineOnly = summarizeSamples(engineOnlyRaw);
  log(`Engine allein: ${JSON.stringify(result.measurements.engineOnly?.engine?.workingSetMB)} MB`);

  const stopE = await stopEngineClean(engineE);
  result.scenarios.controlledShutdownEngineE = stopE;
  log(`Engine E gestoppt: exit=${stopE.exitCode}`);
}

try {
  await main();
  result.checks.completed = true;
} catch (err) {
  result.error = String(err && err.stack ? err.stack : err).split('\n').slice(0, 6).join('\n');
  result.checks.completed = false;
  console.error('[phase03] FEHLER:', result.error);
} finally {
  for (const ui of [...activeUis]) {
    try { killTree(ui.pid); } catch {}
  }
  for (const eng of [...activeEngines]) {
    try { killTree(eng.pid); } catch {}
  }
  await sleep(500);
  for (const eng of [...activeEngines]) {
    try { killTree(eng.pid); } catch {}
  }
  try {
    if (existsSync(RUN)) rmSync(RUN, { recursive: true, force: true, maxRetries: 8, retryDelay: 300 });
  } catch (err) {
    result.cleanup.tempDirRemovalError = String(err).slice(0, 200);
  }
  await sleep(300);
  result.cleanup.tempDirRemoved = !existsSync(RUN);
  result.cleanup.remainingOwnProcesses = ownProcesses().map((p) => ({ pid: p.pid, name: p.name }));
  try {
    result.baseline.systemAfter = systemInfo();
    result.baseline.productionProcessesAfter = prodSnapshot();
    result.cleanup.productionProcessesUnchanged =
      JSON.stringify(result.baseline.productionProcessesBefore) === JSON.stringify(result.baseline.productionProcessesAfter);
  } catch (err) {
    result.cleanup.afterCheckError = String(err).slice(0, 200);
  }
  result.finishedAt = new Date().toISOString();
  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(join(REPORT_DIR, 'practical-checks.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
  writeFileSync(join(REPORT_DIR, 'screenshots.json'), JSON.stringify({ generatedAt: new Date().toISOString(), note: 'Aufnahmen der technischen Phase-03-Testoberfläche (Tauri 2, synthetische Test-Engine); keine produktiven Inhalte.', screenshots: shots }, null, 2) + '\n', 'utf8');
  log(`Fertig. Screenshots: ${shots.length}; Fehler: ${result.error ? 'ja' : 'nein'}; Temp entfernt: ${result.cleanup.tempDirRemoved}`);
}
if (result.error) process.exit(1);
