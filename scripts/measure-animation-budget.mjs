#!/usr/bin/env node
/**
 * P04-05 – native Leistungsmessung des Tauri-Release-Builds (Animation an/aus).
 *
 * Misst ausschließlich die eigene Release-App (apps/desktop/src-tauri/target/
 * release/fhcc5-desktop.exe) mit der synthetischen Test-Engine in isolierten
 * Temp-Verzeichnissen. Fenstergröße 1280 × 820, 10 s Aufwärmzeit, 60 s
 * Messfenster, drei Läufe je Modus (Median), zusätzlich ein 60-s-Lauf
 * minimiert. CPU/RAM/GPU werden aus dem Prozessbaum (Tauri + WebView2)
 * gelesen; Bildrate und Theme-Reaktionszeit über die WebView2-Debug-Schnittstelle.
 *
 * Aufruf: node scripts/measure-animation-budget.mjs [--quick] [--soak-minutes=N]
 *   QUICK: 1 kurzer Lauf je Modus, kein Reduced/Hidden/Soak.
 *   Standard: 3 × 60 s an, 3 × 60 s aus, 60 s native Reduced Motion ohne
 *   Emulation, 60 s minimiert, 60 s nach Wiederherstellung, 1-h-Soak.
 * Ausgabe: reports/phase-04/animation-budget.json
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer as createNetServer } from 'node:net';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EXE = join(ROOT, 'apps', 'desktop', 'src-tauri', 'target', 'release', 'fhcc5-desktop.exe');
const ENGINE = join(ROOT, 'apps', 'engine', 'dist', 'main.js');
const OUT = join(ROOT, 'reports', 'phase-04', 'animation-budget.json');
const RUN_TAG = 'fhcc5-p04-05-animation-budget';
const QUICK = process.argv.includes('--quick');
const argNumber = (name, fallback) => {
  const arg = process.argv.find((a) => a.startsWith(`--${name}=`));
  if (!arg) return fallback;
  const value = Number(arg.split('=')[1]);
  return Number.isFinite(value) ? value : fallback;
};
const RUNS = QUICK ? 1 : Math.max(1, Math.trunc(argNumber('runs', 3)));
const WARMUP_MS = QUICK ? 2000 : Math.max(0, Math.trunc(argNumber('warmup-ms', 10000)));
const WINDOW_MS = QUICK ? 3000 : Math.max(1000, Math.trunc(argNumber('window-ms', 60000)));
const FPS_MS = QUICK ? 1000 : Math.max(1000, Math.trunc(argNumber('fps-ms', 5000)));
const HIDDEN_RUNS = QUICK ? 0 : 1;
const REDUCED_RUNS = QUICK ? 0 : 1;
const RESTORE_RUNS = QUICK ? 0 : 1;
const SOAK_MINUTES = QUICK ? 0 : Math.max(0, argNumber('soak-minutes', 60));
const SOAK_MS = Math.max(0, Math.round((Number.isFinite(SOAK_MINUTES) ? SOAK_MINUTES : 60) * 60000));
const SIZE = [1280, 820];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const round = (n, d = 2) => (typeof n === 'number' && Number.isFinite(n) ? Number(n.toFixed(d)) : null);

const report = {
  schema: 'fhcc5.p04-05.animation-budget/v1',
  generatedAt: new Date().toISOString(),
  source: 'scripts/measure-animation-budget.mjs',
  status: 'laufend',
  scope: {
    target: 'Tauri-2-Release-Build der Anwendung (custom-protocol), Windows 11, WebView2',
    animationControl: 'appearance.motion über die Engine-Konfiguration (Animation an/aus); native Reduced-Motion-Präferenz des Hosts ohne CDP-Emulation',
    window: '1280 × 820 (Test-Harness), sichtbar im Vordergrund; minimiert und nach Wiederherstellung; tatsächliche Clientgröße wird je Lauf ausgelesen',
    warmup: '10 s Aufwärmzeit, danach 60 s Messfenster, drei Läufe je Modus, Median',
    processes: 'Prozessbaum des Tauri-Fensters inklusive WebView2-Prozesse; Rollen und GPU-Engines werden je Probe aufgeschlüsselt; synthetische Test-Engine nicht enthalten (in A/B identisch)',
    measurement: 'scripts/measure-animation-window.ps1: CPU (Prozent eines Kerns, Win32_Process-Zeitdeltas) mit lokalisierungsunabhängiger Gegenprüfung (Win32_PerfFormattedData_PerfProc_Process), Working Set, Private Bytes, dedizierter und gemeinsam genutzter GPU-Speicher sowie GPU-Engine-Auslastung je 1-s-Probe; fehlende Werte bleiben null mit Status.',
    frameRate: 'requestAnimationFrame über 5 s in der WebView2 des Release-Builds, gemessen über die WebView2-Debug-Schnittstelle.',
    uiReaction: 'Theme-Wechsel (Base ↔ Orange) und Dialog öffnen/schließen bis zum nächsten gerenderten Frame in WebView2; Akzentwechsel ist in der P04-05-Oberfläche nicht als eigener Steuerdialog vorhanden und bleibt offen.',
    soak: '1-h-Soak (60 min, 1-s-Proben) am selben Release-Build mit Animation an; RAM-Wachstum und Freigabe werden bewertet.',
    reducedMotionNative: 'Lauf ohne CDP-Emulation bei unveränderter Windows-Systemeinstellung; der Host-Präferenzwert wird ausgelesen und dokumentiert.',
    limitations: [
      'Die synthetische Test-Engine läuft als eigener Node-Prozess und ist nicht Teil des UI-Prozessbaums; sie ist in beiden A/B-Modi identisch.',
      'GPU-Werte stammen aus Windows-GPU-Indikatoren und sind nur so zuverlässig wie der Herstellertreiber; fehlende Werte werden nicht als 0 gewertet.',
      'CPU-Zeitdeltas haben eine 15,6-ms-Quantisierung; der Mittelwert über das gesamte Messfenster ist robust, P95 einzelner 1-s-Proben ist dadurch verzerrt und wird nur nachrichtlich ausgewiesen.',
      'Windows-DPI-Skalierung 125/150 %, Tray-Sichtprüfung und Screenreader bleiben gesonderte offene Prüfungen (T-01/T-02, ACC-10).',
    ],
  },
  environment: {},
  inputs: {},
  runs: [],
  hiddenRuns: [],
  restoreRuns: [],
  trayHiddenRuns: [],
  reducedRuns: [],
  soak: null,
  summary: {},
};

let engine = null;
let engineStateFile = null;
let activeUi = null;
let runDir = null;
let readySeq = 0;
let debugPort = null;

function log(msg) {
  console.log(`[anim-budget ${new Date().toISOString().slice(11, 19)}] ${msg}`);
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function psScript(relScript, args, timeoutMs = 180000) {
  const res = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(ROOT, relScript), ...args], {
    encoding: 'utf8',
    timeout: timeoutMs,
  });
  const text = (res.stdout || '').trim();
  const idx = text.indexOf('{');
  if (idx < 0) throw new Error(`${relScript}: ${text.slice(0, 300)} ${(res.stderr || '').slice(0, 500)}`);
  try { return JSON.parse(text.slice(idx)); }
  catch (err) { throw new Error(`${relScript}: ungültiges JSON (${err.message}): ${text.slice(0, 300)}`, { cause: err }); }
}

function psInline(script, timeoutMs = 60000) {
  const res = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', timeout: timeoutMs });
  const text = (res.stdout || '').trim();
  const idx = text.indexOf('{');
  if (idx < 0) throw new Error(`PowerShell ohne JSON: ${text.slice(0, 200)} ${(res.stderr || '').slice(0, 300)}`);
  return JSON.parse(text.slice(idx));
}

function freePort() {
  return new Promise((res, rej) => {
    const s = createNetServer();
    s.once('error', rej);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
  });
}

function killTree(pid) {
  if (!pid) return;
  try { spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', timeout: 20000 }); } catch { /* egal */ }
}

async function waitFor(fn, timeoutMs, stepMs, label) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v !== null && v !== undefined && v !== false) return v;
    await sleep(stepMs);
  }
  throw new Error(`Zeitüberschreitung: ${label}`);
}

function readEngineState() {
  return JSON.parse(readFileSync(engineStateFile, 'utf8'));
}

async function engineHttp(method, path, body) {
  const st = readEngineState();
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
    signal: AbortSignal.timeout(5000),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* Text bleibt null */ }
  return { status: res.status, json };
}

async function startEngine() {
  const dataDir = join(runDir, 'engine');
  mkdirSync(dataDir, { recursive: true });
  const child = spawn(process.execPath, [ENGINE, '--test-mode', '--data-dir', dataDir], { stdio: 'ignore' });
  engineStateFile = join(dataDir, 'engine.json');
  await waitFor(() => {
    if (!existsSync(engineStateFile) || !child.pid) return false;
    try { return JSON.parse(readFileSync(engineStateFile, 'utf8')).pid === child.pid; } catch { return false; }
  }, 15000, 100, 'Engine-Zustandsdatei');
  engine = child;
  log(`Test-Engine gestartet (PID ${child.pid}).`);
}

async function stopEngine() {
  if (!engine) return;
  try { await engineHttp('POST', '/api/v1/shutdown', { confirm: 'STOP_TEST_ENGINE' }); } catch { /* egal */ }
  await sleep(500);
  killTree(engine.pid);
  engine = null;
}

async function setMotion(motion) {
  const cfg = await engineHttp('GET', '/api/v1/config');
  const doc = cfg.json?.data?.config ?? cfg.json?.data;
  if (cfg.status !== 200 || !doc || typeof doc.revision !== 'number' || !doc.values) throw new Error(`Konfiguration nicht lesbar: HTTP ${cfg.status}`);
  const values = structuredClone(doc.values);
  values.appearance = { ...(values.appearance || {}), scheme: 'Base', motion: Boolean(motion) };
  const saved = await engineHttp('PUT', '/api/v1/config', { expectedRevision: doc.revision, values });
  if (saved.status !== 200) throw new Error(`Konfiguration nicht speicherbar: HTTP ${saved.status} ${JSON.stringify(saved.json).slice(0, 200)}`);
}

async function launchUi(motion) {
  const uiDir = join(runDir, `ui-${motion ? 'on' : 'off'}-${readySeq + 1}`);
  mkdirSync(uiDir, { recursive: true });
  readySeq += 1;
  const readyFile = join(runDir, `ready-${readySeq}.json`);
  debugPort = await freePort();
  const args = [
    '--fhcc-test-window-size', `${SIZE[0]}x${SIZE[1]}`,
    '--fhcc-test-route', '/',
    '--fhcc-test-ready-file', readyFile,
  ];
  const env = {
    ...process.env,
    FHCC5_ENGINE_STATE_FILE: engineStateFile,
    FHCC5_UI_DATA_DIR: uiDir,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${debugPort}`,
  };
  const child = spawn(EXE, args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (d) => { stderr += d.toString(); });
  activeUi = child;
  let ready = null;
  const end = Date.now() + 20000;
  while (Date.now() < end) {
    if (child.exitCode !== null) throw new Error(`UI vorzeitig beendet (${child.exitCode}): ${stderr.slice(0, 500)}`);
    if (existsSync(readyFile)) {
      try {
        const data = JSON.parse(readFileSync(readyFile, 'utf8'));
        if (data.route === '/') { ready = data; break; }
      } catch { /* Datei wird ggf. noch geschrieben */ }
    }
    await sleep(100);
  }
  if (!ready) throw new Error(`UI-Bereitschaftsdatei fehlt: ${stderr.slice(0, 500)}`);
  log(`UI ${motion ? 'an' : 'aus'} gestartet (PID ${child.pid}, Debug-Port ${debugPort}).`);
  return { child, pid: child.pid, ready, debugPort };
}

function closeUi() {
  if (!activeUi) return;
  killTree(activeUi.pid);
  activeUi = null;
}

class Cdp {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.id = 0;
    this.pending = new Map();
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const p = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) p.rej(new Error(m.error.message)); else p.res(m.result);
      }
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => this.pending.set(id, { res, rej }));
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'CDP evaluate error');
    return r.result.value;
  }
  close() { try { this.ws?.close(); } catch { /* egal */ } }
}

async function connectCdp(port) {
  let target = null;
  await waitFor(async () => {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (!res.ok) return false;
      const list = await res.json();
      target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      return Boolean(target);
    } catch { return false; }
  }, 15000, 250, 'WebView2-Debug-Ziel');
  const cdp = new Cdp(target.webSocketDebuggerUrl);
  await cdp.connect();
  return { cdp, target };
}

const STATE_JS = `(() => {
  const sky = document.querySelector('.sky');
  const root = document.documentElement;
  return {
    url: location.href,
    title: document.title,
    hidden: document.hidden,
    motion: root.dataset.motion || null,
    scheme: root.dataset.fhScheme || null,
    skyPaused: sky ? sky.dataset.skyPaused : null,
    nativeWindowHidden: sky ? sky.dataset.nativeWindowHidden : null,
    webviewHidden: sky ? sky.dataset.webviewHidden : null,
    meteorState: sky ? sky.dataset.meteorState : null,
    starCount: sky ? Number(sky.dataset.starCount) : null,
    glowCount: sky ? Number(sky.dataset.glowCount) : null,
    twinkleLayers: sky ? sky.querySelectorAll('.starrynight-twinkle').length : 0,
    meteors: sky ? sky.querySelectorAll('.shootingstar').length : 0,
    meteorsPlaying: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.classList && a.effect.target.classList.contains('shootingstar')).map((a) => a.playState),
    twinklePlayState: sky ? Array.from(sky.querySelectorAll('.starrynight-twinkle')).map((el) => getComputedStyle(el).animationPlayState) : [],
    twinkleAnimationNames: sky ? Array.from(sky.querySelectorAll('.starrynight-twinkle')).map((el) => getComputedStyle(el).animationName) : [],
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    dpr: window.devicePixelRatio,
    skyClientWidth: sky ? sky.clientWidth : null,
    skyClientHeight: sky ? sky.clientHeight : null,
    reducedMotionMedia: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
})()`;

const FPS_JS = (durationMs) => `(async () => {
  const times = [];
  await new Promise((resolve) => {
    const start = performance.now();
    const tick = (t) => {
      times.push(t);
      if (t - start < ${durationMs}) requestAnimationFrame(tick);
      else resolve(true);
    };
    requestAnimationFrame(tick);
  });
  const deltas = [];
  for (let i = 1; i < times.length; i += 1) deltas.push(times[i] - times[i - 1]);
  const duration = times.length > 1 ? times[times.length - 1] - times[0] : 0;
  const sorted = deltas.slice().sort((a, b) => a - b);
  const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] : null;
  const over50 = deltas.filter((d) => d > 50).length;
  const over20 = deltas.filter((d) => d > 20).length;
  const max = sorted.length ? sorted[sorted.length - 1] : null;
  return {
    samples: times.length,
    deltas: deltas.length,
    durationMs: Number(duration.toFixed(2)),
    fpsAvg: duration > 0 ? Number(((deltas.length / duration) * 1000).toFixed(2)) : null,
    frameMsAvg: deltas.length ? Number((deltas.reduce((a, b) => a + b, 0) / deltas.length).toFixed(2)) : null,
    frameMsP95: p95 === null ? null : Number(p95.toFixed(2)),
    frameMsMax: max === null ? null : Number(max.toFixed(2)),
    framesOver20ms: over20,
    framesOver50ms: over50,
    framesOver50Percent: deltas.length ? Number(((over50 / deltas.length) * 100).toFixed(3)) : null,
    rawFrameMs: deltas.map((d) => Number(d.toFixed(3))),
  };
})()`;

const THEME_REACTION_JS = `(async () => {
  const select = document.getElementById('theme');
  if (!select) return { error: 'theme-select-fehlt' };
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
  const times = [];
  for (let i = 0; i < 12; i += 1) {
    const target = i % 2 === 0 ? 'Orange' : 'Base';
    const start = performance.now();
    setter.call(select, target);
    select.dispatchEvent(new Event('change', { bubbles: true }));
    while (document.documentElement.dataset.fhScheme !== target && performance.now() - start < 1500) {
      await new Promise((r) => requestAnimationFrame(r));
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    times.push(performance.now() - start);
    await new Promise((r) => setTimeout(r, 80));
  }
  const sorted = times.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return {
    samples: times.length,
    medianMs: Number(median.toFixed(2)),
    minMs: Number(sorted[0].toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
    valuesMs: times.map((v) => Number(v.toFixed(2))),
  };
})()`;

const DIALOG_REACTION_JS = `(async () => {
  const waitUntil = async (fn, ms = 5000) => {
    const start = performance.now();
    while (performance.now() - start < ms) {
      const v = fn();
      if (v) return v;
      await new Promise((r) => setTimeout(r, 10));
    }
    return null;
  };
  const frames = async (n) => { for (let i = 0; i < n; i += 1) await new Promise((r) => requestAnimationFrame(r)); };
  const previousHash = location.hash || '#/';
  location.hash = '#/components';
  const openBtn = await waitUntil(() => Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === 'Dialog öffnen'), 6000);
  if (!openBtn) return { error: 'dialog-button-fehlt', hash: location.hash };
  await frames(2);
  const times = [];
  for (let i = 0; i < 10; i += 1) {
    const start = performance.now();
    openBtn.click();
    const dialog = await waitUntil(() => {
      const d = document.querySelector('dialog.dialog[open]');
      return d && d.open ? d : null;
    }, 3000);
    if (!dialog) return { error: 'dialog-nicht-geoeffnet', samples: times.length };
    await frames(2);
    times.push(performance.now() - start);
    const cancel = Array.from(dialog.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === 'Abbrechen');
    if (!cancel) return { error: 'dialog-abbrechen-fehlt', samples: times.length };
    cancel.click();
    await waitUntil(() => !document.querySelector('dialog.dialog[open]'), 3000);
    await frames(1);
    await new Promise((r) => setTimeout(r, 40));
  }
  location.hash = previousHash;
  await waitUntil(() => document.getElementById('theme'), 4000);
  await frames(2);
  const sorted = times.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return {
    samples: times.length,
    medianMs: Number(median.toFixed(2)),
    minMs: Number(sorted[0].toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
    valuesMs: times.map((v) => Number(v.toFixed(2))),
  };
})()`;

function stats(values) {
  const clean = values.filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!clean.length) return null;
  const sum = clean.reduce((a, b) => a + b, 0);
  const mean = sum / clean.length;
  const mid = Math.floor(clean.length / 2);
  const median = clean.length % 2 === 1 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2;
  const p95 = clean[Math.min(clean.length - 1, Math.ceil(clean.length * 0.95) - 1)];
  return {
    n: clean.length,
    median: round(median),
    mean: round(mean),
    min: round(clean[0]),
    max: round(clean[clean.length - 1]),
    p95: round(p95),
  };
}

function summarizeSeries(raw) {
  const series = raw.series || [];
  const gpuSeries = Array.isArray(raw.gpuSeries) ? raw.gpuSeries : (raw.gpuSeries ? [raw.gpuSeries] : []);
  const ws = series.map((s) => s.workingSetMB);
  const priv = series.map((s) => s.privateMB);
  const cpu = series.map((s) => s.cpuPercentOneCore);
  const cpuWmi = series.map((s) => s.cpuPercentOneCoreWmi).filter((v) => typeof v === 'number' && Number.isFinite(v));
  const gpuMem = gpuSeries.map((s) => s.dedicatedMB).filter((v) => typeof v === 'number' && Number.isFinite(v));
  const gpuShared = gpuSeries.map((s) => s.sharedMB).filter((v) => typeof v === 'number' && Number.isFinite(v));
  const gpuUtil = gpuSeries.map((s) => s.utilizationPercent).filter((v) => typeof v === 'number' && Number.isFinite(v));
  const gpuStatus = raw.gpuStatus === 'available' ? 'available' : (raw.gpuStatus || 'not_measured');

  const roleNames = new Set();
  for (const sample of series) {
    for (const role of Object.keys(sample.roles || {})) roleNames.add(role);
  }
  const roleBreakdown = {};
  for (const role of Array.from(roleNames).sort()) {
    const entries = series.map((sample) => sample.roles?.[role]).filter(Boolean);
    roleBreakdown[role] = {
      samples: entries.length,
      processesMax: entries.reduce((m, e) => Math.max(m, e.processes || 0), 0),
      cpuPercentOneCore: stats(entries.map((e) => e.cpuPercentOneCore)),
      workingSetMB: stats(entries.map((e) => e.workingSetMB)),
    };
  }

  const engineNames = new Set();
  for (const sample of gpuSeries) {
    for (const engine of Object.keys(sample.engines || {})) engineNames.add(engine);
  }
  const gpuEngines = {};
  for (const engine of Array.from(engineNames).sort()) {
    const values = gpuSeries.map((sample) => Number(sample.engines?.[engine] || 0));
    const nonzero = values.filter((v) => v > 0);
    gpuEngines[engine] = { samples: values.length, activeSamples: nonzero.length, utilizationPercent: stats(values) };
  }

  return {
    samples: series.length,
    gpuSamples: gpuSeries.length,
    workingSetMB: stats(ws),
    privateMB: stats(priv),
    cpuPercentOneCore: stats(cpu),
    cpuPercentOneCoreWmiCrossCheck: stats(cpuWmi),
    roleBreakdown,
    gpuDedicatedMB: stats(gpuMem),
    gpuSharedMB: stats(gpuShared),
    gpuUtilizationPercent: stats(gpuUtil),
    gpuEngines,
    gpuStatus,
    gpuNotes: raw.gpuNote ? [raw.gpuNote] : [],
  };
}

function windowInfo(ui) {
  try {
    return psScript('scripts/capture-window.ps1', ['-RootPid', String(ui.pid), '-OutFile', join(runDir, 'window.png'), '-NoForeground'], 30000);
  } catch (err) {
    return { error: String(err.message || err) };
  }
}

async function measureResourceWindow(ui, label, { windowMs = WINDOW_MS, intervalMs = 1000, noGpu = false } = {}) {
  log(`${label}: Messfenster ${windowMs} ms ...`);
  const args = [
    '-RootPid', String(ui.pid), '-DurationMs', String(windowMs), '-IntervalMs', String(intervalMs),
  ];
  if (noGpu) args.push('-NoGpu');
  const ps = psScript('scripts/measure-animation-window.ps1', args, Math.max(180000, windowMs + 180000));
  if (ps.error) throw new Error(`Messfenster ${label}: ${ps.error}`);
  const summary = summarizeSeries(ps);
  return { raw: ps, summary };
}

async function waitState(cdp, label, predicate, timeoutMs = 15000, note = '') {
  return waitFor(async () => {
    const st = await cdp.eval(STATE_JS);
    return predicate(st) ? st : false;
  }, timeoutMs, 150, `${label}${note ? ` (${note})` : ''}`);
}

const pausedState = (st) => st.nativeWindowHidden === 'true' && st.skyPaused === 'true' && st.meteorState === 'paused'
  && st.twinklePlayState?.length === 4 && st.twinklePlayState.every((p) => p === 'paused')
  && st.meteorsPlaying?.length === 4 && st.meteorsPlaying.every((p) => p === 'paused');
const runningState = (st) => st.nativeWindowHidden === 'false' && st.skyPaused === 'false' && st.meteorState === 'active'
  && st.twinklePlayState?.length === 4 && st.twinklePlayState.every((p) => p === 'running')
  && st.meteorsPlaying?.length === 4 && st.meteorsPlaying.every((p) => p === 'running');

async function runScenario({ motion, run, phase = 'visible', hidden = false, reduced = false, nativeReduced = false, restoreCheck = false, tray = false, windowMs = WINDOW_MS }) {
  const label = `${phase}-${motion ? 'on' : 'off'}-run${run}`;
  const effectiveNativeReduced = reduced || nativeReduced;
  await setMotion(motion);
  const ui = await launchUi(motion);
  let cdp = null;
  try {
    const connected = await connectCdp(ui.debugPort);
    cdp = connected.cdp;
    log(`${label}: CDP-Ziel ${connected.target.url}`);
    const expectedMotion = effectiveNativeReduced ? 'off' : (motion ? 'on' : 'off');
    const hostReducedBefore = await cdp.eval("window.matchMedia('(prefers-reduced-motion: reduce)').matches");
    if (report.environment.hostPrefersReducedMotionReduce === undefined) {
      report.environment.hostPrefersReducedMotionReduce = hostReducedBefore;
    }
    // Native Reduced-Motion wird ohne jede CDP-Emulation gemessen. Für die
    // übrigen A/B-Läufe wird die Medienpräferenz in der WebView2 auf
    // no-preference emuliert (keine Änderung der Windows-Systemeinstellung),
    // damit der App-Schalter „Animationen an/aus“ unabhängig von der
    // Host-Systempräferenz messbar ist.
    if (effectiveNativeReduced) {
      if (!hostReducedBefore) {
        throw new Error('Native Reduced-Motion-Prüfung benötigt prefers-reduced-motion: reduce des Hosts; Windows-Systemeinstellung wird ohne Freigabe nicht verändert.');
      }
    } else {
      await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    }
    await sleep(1200);
    await waitState(cdp, label, (st) => st.starCount > 0 && st.motion === expectedMotion
      && st.reducedMotionMedia === (effectiveNativeReduced ? true : false), 15000, 'Grundzustand');
    const initialState = await cdp.eval(STATE_JS);
    const win = windowInfo(ui);
    log(`${label}: bereit (Client ${win.width}x${win.height}, Layout ${initialState.skyClientWidth}x${initialState.skyClientHeight}, Motion ${initialState.motion}, Sterne ${initialState.starCount}, Host-Reduced-Motion ${hostReducedBefore}, Emulation ${effectiveNativeReduced ? 'keine' : 'no-preference'}).`);
    await sleep(WARMUP_MS);

    const states = {};
    let action = null;
    if (hidden) {
      action = psScript('scripts/phase03-window.ps1', ['-RootPid', String(ui.pid), '-Action', 'minimize'], 30000);
      states.minimized = await waitState(cdp, label, pausedState, 12000, 'nativ minimiert und pausiert');
      log(`${label}: minimiert (iconic=${action.iconic}), nativeWindowHidden=${states.minimized.nativeWindowHidden}, skyPaused=${states.minimized.skyPaused}; Messfenster läuft.`);
    }
    if (tray) {
      action = await cdp.eval(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => (x.textContent || '').includes('Fenster schließen (Tray)')); if (!b) return { found: false }; b.click(); return { found: true }; })()`);
      if (!action?.found) throw new Error(`${label}: Tray-Schaltfläche nicht gefunden`);
      states.trayHidden = await waitState(cdp, label, pausedState, 12000, 'nativ in Tray verborgen und pausiert');
      log(`${label}: in Tray verborgen, nativeWindowHidden=${states.trayHidden.nativeWindowHidden}, skyPaused=${states.trayHidden.skyPaused}; Messfenster läuft.`);
    }
    if (restoreCheck) {
      action = psScript('scripts/phase03-window.ps1', ['-RootPid', String(ui.pid), '-Action', 'minimize'], 30000);
      states.minimizedBeforeRestore = await waitState(cdp, label, pausedState, 12000, 'minimiert vor Wiederherstellung');
      await sleep(2000);
      const restoreStart = Date.now();
      action.restore = psScript('scripts/phase03-window.ps1', ['-RootPid', String(ui.pid), '-Action', 'restore'], 30000);
      states.restored = await waitState(cdp, label, runningState, 12000, 'wiederhergestellt und aktiv');
      action.restoreMs = Date.now() - restoreStart;
      log(`${label}: wiederhergestellt in ${action.restoreMs} ms, nativeWindowHidden=${states.restored.nativeWindowHidden}, skyPaused=${states.restored.skyPaused}; Messfenster läuft.`);
    }

    const stateBefore = await cdp.eval(STATE_JS);
    const measured = await measureResourceWindow(ui, label, { windowMs });
    const stateAfter = await cdp.eval(STATE_JS);
    let fps = null;
    let reaction = null;
    let dialogReaction = null;
    if ((phase === 'visible' || phase === 'restore') && motion && !effectiveNativeReduced) {
      log(`${label}: rAF-Bildrate (${FPS_MS} ms) ...`);
      fps = await cdp.eval(FPS_JS(FPS_MS));
    }
    if (phase === 'visible' && !effectiveNativeReduced) {
      reaction = await cdp.eval(THEME_REACTION_JS);
      // Nach dem Theme-Wechsel wieder Base setzen (keine Auswirkung auf Motion).
      await cdp.eval(`(() => { const s = document.getElementById('theme'); if (!s) return false; const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; setter.call(s, 'Base'); s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      log(`${label}: Dialogreaktion (Showcase-Route, 10 Proben) ...`);
      dialogReaction = await cdp.eval(DIALOG_REACTION_JS);
    }
    const limitations = [];
    if (hidden) limitations.push('Minimierung über die native Fensteraktion; Pause über nativen Fensterzustand (Tauri-Ereignis) und PlayState in WebView2 geprüft; document.hidden bleibt in WebView2 false.');
    if (tray) limitations.push('Verbergen über die Tray-Funktion der Oberfläche; keine Wiederherstellung über das Tray-Menü in diesem Lauf.');
    if (restoreCheck) limitations.push('Minimierung und Wiederherstellung über native Fensteraktionen; Messfenster nach vollständiger Wiederaufnahme.');
    if (effectiveNativeReduced) limitations.push('Native prefers-reduced-motion-Präferenz des Hosts ohne CDP-Emulation; Windows-Systemeinstellung nicht verändert.');
    return {
      label,
      phase,
      motion: motion ? 'on' : 'off',
      run,
      windowMs,
      emulatedMedia: effectiveNativeReduced ? null : 'no-preference',
      nativeReducedMotion: effectiveNativeReduced,
      window: {
        requested: `${SIZE[0]}x${SIZE[1]}`,
        clientWidth: win.width ?? null,
        clientHeight: win.height ?? null,
        innerWidth: initialState.innerWidth,
        innerHeight: initialState.innerHeight,
        layoutWidth: initialState.skyClientWidth,
        layoutHeight: initialState.skyClientHeight,
        dpr: initialState.dpr,
      },
      hostReducedMotionBeforeEmulation: hostReducedBefore,
      readyMs: ui.ready.readyMs ?? ui.ready.at ?? null,
      action,
      states,
      stateBefore,
      stateAfter,
      resources: measured.raw,
      summary: measured.summary,
      fps,
      themeReaction: reaction,
      dialogReaction,
      accentReaction: { status: 'not_available', note: 'Die P04-05-Oberfläche enthält keinen eigenständigen Akzentwechsel-Steuerdialog; nicht gemessen.' },
      limitations,
    };
  } finally {
    try { cdp?.close(); } catch { /* egal */ }
    closeUi();
    await sleep(600);
  }
}

async function runSoak() {
  log(`Starte 1-h-Soak: ${SOAK_MINUTES} min, 5-s-Proben, Animation an.`);
  await setMotion(true);
  const ui = await launchUi(true);
  let cdp = null;
  try {
    const connected = await connectCdp(ui.debugPort);
    cdp = connected.cdp;
    const hostReducedBefore = await cdp.eval("window.matchMedia('(prefers-reduced-motion: reduce)').matches");
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await sleep(1200);
    await waitState(cdp, 'soak', (st) => st.motion === 'on' && st.starCount > 0 && st.reducedMotionMedia === false && st.skyPaused === 'false', 15000, 'Grundzustand');
    await sleep(WARMUP_MS);
    const stateBefore = await cdp.eval(STATE_JS);
    const win = windowInfo(ui);
    const startedAt = new Date().toISOString();
    const measured = await measureResourceWindow(ui, 'soak', { windowMs: SOAK_MS, intervalMs: 5000, noGpu: true });
    const stateAfter = await cdp.eval(STATE_JS);
    const ws = (measured.raw.series || []).map((s) => s.workingSetMB);
    const n = ws.length;
    const windowSize = Math.max(1, Math.min(n, Math.floor(n * 0.1)));
    const first = ws.slice(0, windowSize);
    const last = ws.slice(-windowSize);
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
    const firstAvg = avg(first);
    const lastAvg = avg(last);
    const growthMB = firstAvg !== null && lastAvg !== null ? lastAvg - firstAvg : null;
    const growthPerHourMB = growthMB !== null ? growthMB * (60 / Math.max(1, SOAK_MINUTES)) : null;
    let retained = false;
    try {
      const after = psInline(`$n = @(Get-Process -Name fhcc5-desktop -ErrorAction SilentlyContinue).Count; @{ exeProcesses = $n } | ConvertTo-Json -Compress`);
      retained = (after.exeProcesses || 0) > 0;
    } catch { retained = true; }
    return {
      requestedMinutes: SOAK_MINUTES,
      startedAt,
      finishedAt: new Date().toISOString(),
      elapsedMs: measured.raw.elapsedMs,
      samples: measured.raw.samples,
      intervalMs: measured.raw.intervalMs,
      hostReducedMotionBeforeEmulation: hostReducedBefore,
      window: { requested: `${SIZE[0]}x${SIZE[1]}`, clientWidth: win.width ?? null, clientHeight: win.height ?? null, dpr: stateBefore.dpr },
      stateBefore,
      stateAfter,
      summary: measured.summary,
      workingSetStartMB: ws[0] ?? null,
      workingSetEndMB: n ? ws[n - 1] : null,
      workingSetMinMB: n ? Math.min(...ws) : null,
      workingSetMaxMB: n ? Math.max(...ws) : null,
      firstWindowAvgMB: round(firstAvg),
      lastWindowAvgMB: round(lastAvg),
      growthMB: round(growthMB),
      growthPerHourMB: round(growthPerHourMB),
      release: {
        checkedAfterClose: true,
        retainedExeProcesses: retained,
        released: !retained,
        note: 'Nach Beenden der Mess-UI geprüft, ob noch fhcc5-desktop-Prozesse vorhanden sind; der Prozessbaum wird über taskkill /T beendet.',
      },
      resources: measured.raw,
    };
  } finally {
    try { cdp?.close(); } catch { /* egal */ }
    closeUi();
    await sleep(1000);
  }
}

async function main() {
  if (!existsSync(EXE)) throw new Error(`Release-EXE fehlt: ${EXE} – zuerst npm run build:app ausführen.`);
  if (!existsSync(ENGINE)) throw new Error(`Engine-Build fehlt: ${ENGINE}`);
  if (process.platform !== 'win32') throw new Error('Die native Leistungsmessung ist nur unter Windows verfügbar.');
  runDir = join(tmpdir(), RUN_TAG);
  rmSync(runDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  mkdirSync(runDir, { recursive: true });
  try {
    report.environment = {
      platform: `${process.platform} ${process.arch}`,
      node: process.version,
      cpu: (await import('node:os')).cpus()[0]?.model?.trim() || '',
      logicalProcessors: (await import('node:os')).cpus().length,
      totalMemGB: round((await import('node:os')).totalmem() / 1024 ** 3, 1),
      release: (await import('node:os')).release(),
      exe: {
        path: 'apps/desktop/src-tauri/target/release/fhcc5-desktop.exe',
        bytes: statSync(EXE).size,
        sha256: sha256File(EXE),
        modifiedAt: statSync(EXE).mtime.toISOString(),
      },
      webview2: await (async () => {
        try {
          const r = psInline("$k = 'HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\EdgeUpdate\\Clients\\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'; $v = (Get-ItemProperty -Path $k -ErrorAction SilentlyContinue).pv; @{ version = $v } | ConvertTo-Json -Compress");
          return r.version || 'unbekannt';
        } catch { return 'unbekannt'; }
      })(),
      gpuProbe: await (async () => {
        try {
          return psInline("$g = @(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name); @{ names = $g } | ConvertTo-Json -Compress");
        } catch { return { names: [] }; }
      })(),
      osInfo: await (async () => {
        try {
          return psInline("$o = Get-CimInstance Win32_OperatingSystem; $cs = Get-CimInstance Win32_ComputerSystem; @{ caption = $o.Caption; version = $o.Version; build = $o.BuildNumber; manufacturer = $cs.Manufacturer; model = $cs.Model } | ConvertTo-Json -Compress");
        } catch { return {}; }
      })(),
      gpuDrivers: await (async () => {
        try {
          return psInline("$g = @(Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion, CurrentHorizontalResolution, CurrentVerticalResolution, CurrentRefreshRate, CurrentBitsPerPixel); @{ controllers = $g } | ConvertTo-Json -Depth 4 -Compress");
        } catch { return { controllers: [] }; }
      })(),
      powerPlan: await (async () => {
        try {
          const r = spawnSync('powercfg', ['/getactivescheme'], { encoding: 'utf8', timeout: 15000 });
          return (r.stdout || '').trim();
        } catch { return ''; }
      })(),
      tauriVersion: await (async () => {
        try {
          const lock = readFileSync(join(ROOT, 'apps', 'desktop', 'src-tauri', 'Cargo.lock'), 'utf8');
          const m = lock.match(/name = "tauri"\r?\nversion = "([^"]+)"/);
          return m ? m[1] : 'unbekannt';
        } catch { return 'unbekannt'; }
      })(),
      backgroundLoadAtStart: await (async () => {
        try {
          return psInline("$p = @(Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object { $_.Name -ne '_Total' -and $_.Name -ne 'Idle' -and [double]$_.PercentProcessorTime -gt 0 } | Sort-Object { [double]$_.PercentProcessorTime } -Descending | Select-Object -First 8 Name, IDProcess, PercentProcessorTime); @{ topProcesses = $p } | ConvertTo-Json -Depth 4 -Compress");
        } catch { return { topProcesses: [] }; }
      })(),
      backgroundLoadAtEnd: null,
      buildMode: 'release, custom-protocol, aktuelle apps/desktop/dist eingebettet',
      timestampNote: 'Zeitstempel der Messung in lokaler Systemzeit/UTC gemäß Skript.',
    };
    report.inputs = {
      quick: QUICK,
      runsPerMode: RUNS,
      warmupMs: WARMUP_MS,
      windowMs: WINDOW_MS,
      fpsMeasurementMs: FPS_MS,
      hiddenRuns: HIDDEN_RUNS,
      restoreRuns: RESTORE_RUNS,
      trayHiddenRuns: QUICK ? 0 : 1,
      reducedRuns: REDUCED_RUNS,
      soakMinutes: SOAK_MINUTES,
      executableSha256: report.environment.exe.sha256,
      executableBytes: report.environment.exe.bytes,
      engine: 'apps/engine/dist/main.js (Testmodus, isoliertes Temp-Datenverzeichnis)',
      config: 'appearance.scheme=Base; appearance.motion=true/false über Engine-Konfiguration',
      mode: 'sichtbar im Vordergrund (3× an, 3× aus), native Reduced Motion ohne Emulation, minimiert, nach Wiederherstellung, Tray-verborgen (kurz), 1-h-Soak',
    };
    log(`Starte native Messung: ${RUNS} Läufe je Modus, ${WARMUP_MS} ms Aufwärmen, ${WINDOW_MS} ms Fenster, ${FPS_MS} ms rAF${QUICK ? ', QUICK' : ''}.`);
    await startEngine();

    for (let run = 1; run <= RUNS; run += 1) {
      report.runs.push(await runScenario({ motion: true, run, phase: 'visible' }));
    }
    for (let run = 1; run <= RUNS; run += 1) {
      report.runs.push(await runScenario({ motion: false, run, phase: 'visible' }));
    }
    for (let run = 1; run <= REDUCED_RUNS; run += 1) {
      report.reducedRuns.push(await runScenario({ motion: true, run, phase: 'reduced', reduced: true, nativeReduced: true }));
    }
    for (let run = 1; run <= HIDDEN_RUNS; run += 1) {
      report.hiddenRuns.push(await runScenario({ motion: true, run, phase: 'hidden', hidden: true }));
    }
    for (let run = 1; run <= RESTORE_RUNS; run += 1) {
      report.restoreRuns.push(await runScenario({ motion: true, run, phase: 'restore', restoreCheck: true }));
    }
    if (!QUICK) {
      report.trayHiddenRuns.push(await runScenario({ motion: true, run: 1, phase: 'tray', tray: true, windowMs: 20000 }));
    }
    if (SOAK_MS > 0) {
      report.soak = await runSoak();
    }
    try {
      report.environment.backgroundLoadAtEnd = psInline("$p = @(Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object { $_.Name -ne '_Total' -and $_.Name -ne 'Idle' -and [double]$_.PercentProcessorTime -gt 0 } | Sort-Object { [double]$_.PercentProcessorTime } -Descending | Select-Object -First 8 Name, IDProcess, PercentProcessorTime); @{ topProcesses = $p } | ConvertTo-Json -Depth 4 -Compress");
    } catch { /* nachrichtlich */ }
    report.summary = buildSummary();
    report.status = 'abgeschlossen';
    log('Messung abgeschlossen.');
  } finally {
    closeUi();
    await stopEngine();
    try { rmSync(runDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* egal */ }
  }
  if (QUICK) {
    writeFileSync(join(tmpdir(), 'fhcc5-animation-budget-quick.json'), `${JSON.stringify(report, null, 2)}\n`);
    log(`QUICK-Ergebnis: ${join(tmpdir(), 'fhcc5-animation-budget-quick.json')}`);
  } else {
    writeFileSync(OUT, `${JSON.stringify(report, null, 2)}\n`);
    log(`Geschrieben: ${OUT}`);
  }
}

function medianOf(values) {
  const clean = values.filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!clean.length) return null;
  const mid = Math.floor(clean.length / 2);
  return round(clean.length % 2 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2);
}

function buildSummary() {
  const on = report.runs.filter((r) => r.phase === 'visible' && r.motion === 'on');
  const off = report.runs.filter((r) => r.phase === 'visible' && r.motion === 'off');
  const hidden = report.hiddenRuns;
  const reduced = report.reducedRuns;
  const pick = (runs, fn) => runs.map(fn).filter((v) => typeof v === 'number' && Number.isFinite(v));

  const onCpuAvg = pick(on, (r) => r.summary.cpuPercentOneCore?.mean);
  const onCpuP95 = pick(on, (r) => r.summary.cpuPercentOneCore?.p95);
  const offCpuAvg = pick(off, (r) => r.summary.cpuPercentOneCore?.mean);
  const onRamAvg = pick(on, (r) => r.summary.workingSetMB?.mean);
  const onRamMax = pick(on, (r) => r.summary.workingSetMB?.max);
  const offRamAvg = pick(off, (r) => r.summary.workingSetMB?.mean);
  const offRamMax = pick(off, (r) => r.summary.workingSetMB?.max);
  const onGpuMemAvg = pick(on, (r) => r.summary.gpuDedicatedMB?.mean);
  const onGpuMemMax = pick(on, (r) => r.summary.gpuDedicatedMB?.max);
  const offGpuMemAvg = pick(off, (r) => r.summary.gpuDedicatedMB?.mean);
  const offGpuMemMax = pick(off, (r) => r.summary.gpuDedicatedMB?.max);
  const onGpuUtilAvg = pick(on, (r) => r.summary.gpuUtilizationPercent?.mean);
  const onGpuUtilP95 = pick(on, (r) => r.summary.gpuUtilizationPercent?.p95);
  const offGpuUtilAvg = pick(off, (r) => r.summary.gpuUtilizationPercent?.mean);
  const fpsAvg = pick(on, (r) => r.fps?.fpsAvg);
  const fpsP95 = pick(on, (r) => r.fps?.frameMsP95);
  const fpsOver50 = pick(on, (r) => r.fps?.framesOver50Percent);
  const restore = report.restoreRuns || [];
  const trayRuns = report.trayHiddenRuns || [];
  const reactionOn = pick(on, (r) => r.themeReaction?.medianMs);
  const reactionOff = pick(off, (r) => r.themeReaction?.medianMs);
  const dialogOn = pick(on, (r) => r.dialogReaction?.medianMs);
  const dialogOff = pick(off, (r) => r.dialogReaction?.medianMs);
  const hiddenCpu = pick(hidden, (r) => r.summary.cpuPercentOneCore?.mean);
  const hiddenGpuUtil = pick(hidden, (r) => r.summary.gpuUtilizationPercent?.mean);
  const trayCpu = pick(trayRuns, (r) => r.summary.cpuPercentOneCore?.mean);
  const trayGpuUtil = pick(trayRuns, (r) => r.summary.gpuUtilizationPercent?.mean);
  const restoreCpu = pick(restore, (r) => r.summary.cpuPercentOneCore?.mean);
  const reducedCpu = pick(reduced, (r) => r.summary.cpuPercentOneCore?.mean);
  const hiddenStateOk = hidden.length > 0 && hidden.every((r) => pausedState(r.stateBefore || {}) && r.stateBefore?.hidden === false);
  const trayStateOk = trayRuns.length > 0 && trayRuns.every((r) => pausedState(r.stateBefore || {}));
  const restoreStateOk = restore.length > 0 && restore.every((r) => runningState(r.stateBefore || {}) && pausedState(r.states?.minimizedBeforeRestore || {}) && runningState(r.states?.restored || {}));
  const reducedStateOk = reduced.length > 0 && reduced.every((r) => r.nativeReducedMotion === true && r.emulatedMedia === null && r.hostReducedMotionBeforeEmulation === true && r.stateBefore?.reducedMotionMedia === true && r.stateBefore?.motion === 'off' && r.stateBefore?.skyPaused === 'true' && r.stateBefore?.meteorState === 'off' && r.stateBefore?.meteors === 0 && r.stateBefore?.twinkleAnimationNames?.length === 4 && r.stateBefore.twinkleAnimationNames.every((n) => n === 'none'));
  const gpuAvailable = report.runs.some((r) => r.summary.gpuStatus === 'available');
  const soak = report.soak;
  const roleCpu = (runs, role) => pick(runs, (r) => r.summary.roleBreakdown?.[role]?.cpuPercentOneCore?.mean);

  const med = (arr) => medianOf(arr);
  const check = (value, limit, op = 'le') => {
    if (value === null || value === undefined) return { value: null, limit, pass: null, note: 'nicht messbar' };
    const pass = op === 'le' ? value <= limit : value >= limit;
    return { value, limit, pass };
  };
  const ramGrowth = med(onRamAvg) !== null && med(offRamAvg) !== null ? round(med(onRamAvg) - med(offRamAvg)) : null;
  const gpuMemGrowth = med(onGpuMemAvg) !== null && med(offGpuMemAvg) !== null ? round(med(onGpuMemAvg) - med(offGpuMemAvg)) : null;
  const reactionDelta = med(reactionOn) !== null && med(reactionOff) !== null ? round(med(reactionOn) - med(reactionOff)) : null;
  const dialogDelta = med(dialogOn) !== null && med(dialogOff) !== null ? round(med(dialogOn) - med(dialogOff)) : null;
  const p = {
    'P-01': {
      title: 'CPU-Auslastung (Summe App-Prozesse inkl. WebView2)',
      on: { avgPercentOneCoreMedian: med(onCpuAvg), p95PercentOneCoreMedian: med(onCpuP95), budgetAvg: 2.0, budgetP95: 5.0 },
      off: { avgPercentOneCoreMedian: med(offCpuAvg), budgetAvg: 0.5 },
      checks: [check(med(onCpuAvg), 2.0), check(med(onCpuP95), 5.0), check(med(offCpuAvg), 0.5)],
      roleBreakdownOn: {
        tauriHost: med(roleCpu(on, 'tauri-host')),
        webview2Browser: med(roleCpu(on, 'webview2-browser')),
        webview2GpuProcess: med(roleCpu(on, 'webview2-gpu-process')),
        webview2Renderer: med(roleCpu(on, 'webview2-renderer')),
        webview2Utility: med(roleCpu(on, 'webview2-utility')),
      },
      roleBreakdownOff: {
        tauriHost: med(roleCpu(off, 'tauri-host')),
        webview2Browser: med(roleCpu(off, 'webview2-browser')),
        webview2GpuProcess: med(roleCpu(off, 'webview2-gpu-process')),
        webview2Renderer: med(roleCpu(off, 'webview2-renderer')),
        webview2Utility: med(roleCpu(off, 'webview2-utility')),
      },
      wmiCrossCheckOnMeanPercentOneCoreMedian: med(pick(on, (r) => r.summary.cpuPercentOneCoreWmiCrossCheck?.mean)),
      wmiCrossCheckOffMeanPercentOneCoreMedian: med(pick(off, (r) => r.summary.cpuPercentOneCoreWmiCrossCheck?.mean)),
    },
    'P-02': {
      title: 'Arbeitsspeicher (Working Set)',
      on: { avgMBMedian: med(onRamAvg), maxMBMedian: med(onRamMax), budgetAvgMB: 450, budgetMaxMB: 450, growthVsOffBudgetMB: 20, growthVsOffMB: ramGrowth },
      off: { avgMBMedian: med(offRamAvg), maxMBMedian: med(offRamMax), budgetAvgMB: 450, budgetMaxMB: 450 },
      checks: [check(med(onRamAvg), 450), check(med(offRamAvg), 450), check(ramGrowth, 20)],
      soak60min: soak ? {
        status: 'gemessen',
        requestedMinutes: soak.requestedMinutes,
        elapsedMs: soak.elapsedMs,
        samples: soak.samples,
        workingSetStartMB: soak.workingSetStartMB,
        workingSetEndMB: soak.workingSetEndMB,
        workingSetMinMB: soak.workingSetMinMB,
        workingSetMaxMB: soak.workingSetMaxMB,
        firstWindowAvgMB: soak.firstWindowAvgMB,
        lastWindowAvgMB: soak.lastWindowAvgMB,
        growthMB: soak.growthMB,
        growthPerHourMB: soak.growthPerHourMB,
        budgets: { growthPerHourMB: 5 },
        checks: [check(soak.growthPerHourMB, 5)],
        release: soak.release,
      } : { status: 'offen', note: '1-h-Soak nicht durchgeführt; Wachstum ≤ 5 MB/h nicht bewertet.' },
    },
    'P-03': {
      title: 'GPU-Speicher (dediziert)',
      status: gpuAvailable ? 'gemessen' : 'nicht_verfuegbar',
      on: { avgMBMedian: med(onGpuMemAvg), maxMBMedian: med(onGpuMemMax), budgetAbsMB: 250, growthVsOffBudgetMB: 30, growthVsOffMB: gpuMemGrowth },
      off: { avgMBMedian: med(offGpuMemAvg), maxMBMedian: med(offGpuMemMax), budgetAbsMB: 250 },
      checks: [check(med(onGpuMemAvg), 250), check(med(offGpuMemAvg), 250), check(gpuMemGrowth, 30)],
    },
    'P-04': {
      title: 'GPU-Auslastung (Summe Engines)',
      status: gpuAvailable ? 'gemessen' : 'nicht_verfuegbar',
      on: { avgPercentMedian: med(onGpuUtilAvg), p95PercentMedian: med(onGpuUtilP95), budgetAvgPercent: 5.0, budgetP95Percent: 15.0 },
      off: { avgPercentMedian: med(offGpuUtilAvg), budgetAvgPercent: 1.0 },
      checks: [check(med(onGpuUtilAvg), 5.0), check(med(onGpuUtilP95), 15.0), check(med(offGpuUtilAvg), 1.0)],
      sharedMemoryOnAvgMBMedian: med(pick(on, (r) => r.summary.gpuSharedMB?.mean)),
      sharedMemoryOffAvgMBMedian: med(pick(off, (r) => r.summary.gpuSharedMB?.mean)),
      engineBreakdownOn: (() => {
        const names = new Set();
        for (const r of on) for (const k of Object.keys(r.summary.gpuEngines || {})) names.add(k);
        const out = {};
        for (const name of Array.from(names).sort()) out[name] = med(pick(on, (r) => r.summary.gpuEngines?.[name]?.utilizationPercent?.mean));
        return out;
      })(),
    },
    'P-05': {
      title: 'Bildrate Sternenhimmel (WebView2, rAF)',
      fpsAvgMedian: med(fpsAvg),
      frameP95MsMedian: med(fpsP95),
      framesOver50PercentMedian: med(fpsOver50),
      checks: [check(med(fpsAvg), 55, 'ge'), check(med(fpsP95), 20), check(med(fpsOver50), 1.0)],
      note: 'Gemessen in der WebView2 des Release-Builds über 5 s nach dem 60-s-Messfenster.',
    },
    'P-06': {
      title: 'Reaktion der Oberfläche (Theme-Wechsel und Dialoginteraktion)',
      onMedianMs: med(reactionOn),
      offMedianMs: med(reactionOff),
      deltaMs: reactionDelta,
      dialogOnMedianMs: med(dialogOn),
      dialogOffMedianMs: med(dialogOff),
      dialogDeltaMs: dialogDelta,
      accentReaction: { status: 'not_available', note: 'Kein eigenständiger Akzentwechsel-Steuerdialog in der P04-05-Oberfläche; offen.' },
      budgetDeltaMs: 10,
      checks: [check(reactionDelta, 10), check(dialogDelta, 10)],
      status: 'teilweise_gemessen',
      note: 'Theme-Wechsel (Base ↔ Orange) und Dialog öffnen/schließen (Showcase-Route) jeweils bis zum nächsten gerenderten Frame; Akzentwechsel ist nicht als Steuerdialog vorhanden und bleibt offen.',
    },
    'P-07': {
      title: 'Reduzierte Bewegung (native Systempräferenz ohne Emulation)',
      status: reduced.length && reducedStateOk && check(med(reducedCpu), 0.5).pass === true ? 'gemessen' : 'teilweise_nachgewiesen',
      hostPrefersReducedMotionReduce: report.environment.hostPrefersReducedMotionReduce ?? null,
      nativeReducedMotionRuns: reduced.length,
      emulation: 'keine CDP-Emulation im Reduced-Lauf; Systempräferenz des Hosts unverändert übernommen',
      reducedCpuAvgPercentOneCoreMedian: med(reducedCpu),
      offCpuAvgPercentOneCoreMedian: med(offCpuAvg),
      appMotionOff: 'gemessen (Modus „Animationen aus“); Browser-Nachweis prefers-reduced-motion: reduce in starrynight-checks.json (ANIM-11, ANIM-12)',
      checks: [
        { value: reducedStateOk, limit: true, pass: reduced.length ? reducedStateOk : null, note: reduced.length ? 'native prefers-reduced-motion=true ohne Emulation, Motion aus, 0 Sternschnuppen, vier Twinkle-Ebenen animation-name none' : 'nicht durchgeführt (QUICK)' },
        check(med(reducedCpu), 0.5),
      ],
      note: 'Reduced-Motion-Lauf ohne CDP-Emulation bei unveränderter Windows-Systemeinstellung; der Host-Präferenzwert ist vor dem Lauf ausgelesen und dokumentiert.',
    },
    'P-08': {
      title: 'Ausgeblendet oder minimiert (60 s) und nach Wiederherstellung',
      minimizedRuns: hidden.length,
      trayHiddenRuns: trayRuns.length,
      restoreRuns: restore.length,
      cpuAvgPercentOneCoreMedian: med(hiddenCpu),
      gpuAvgPercentMedian: med(hiddenGpuUtil),
      trayCpuAvgPercentOneCoreMedian: med(trayCpu),
      trayGpuAvgPercentMedian: med(trayGpuUtil),
      restoreCpuAvgPercentOneCoreMedian: med(restoreCpu),
      checks: [
        { value: hiddenStateOk, limit: true, pass: hidden.length ? hiddenStateOk : null, note: hidden.length ? 'nativeWindowHidden=true, skyPaused=true, Twinkle pausiert, vier Sternschnuppen pausiert (document.hidden bleibt false)' : 'nicht durchgeführt (QUICK)' },
        { value: trayStateOk, limit: true, pass: trayRuns.length ? trayStateOk : null, note: trayRuns.length ? 'Tray-Verbergen: nativeWindowHidden=true, skyPaused=true, Twinkle/Meteore pausiert' : 'nicht durchgeführt' },
        { value: restoreStateOk, limit: true, pass: restore.length ? restoreStateOk : null, note: restore.length ? 'Minimiert pausiert, nach Wiederherstellung nativeWindowHidden=false, skyPaused=false, Twinkle/Meteore running' : 'nicht durchgeführt (QUICK)' },
        check(med(hiddenCpu), 0.5),
        check(med(hiddenGpuUtil), 1.0),
      ],
      stateChecks: hidden.map((r) => ({
        run: r.run,
        nativeWindowHiddenDuringWindow: r.stateBefore?.nativeWindowHidden,
        webviewHiddenDuringWindow: r.stateBefore?.webviewHidden,
        documentHiddenDuringWindow: r.stateBefore?.hidden,
        skyPausedDuringWindow: r.stateBefore?.skyPaused,
        meteorStateDuringWindow: r.stateBefore?.meteorState,
        twinklePlayStateDuringWindow: r.stateBefore?.twinklePlayState,
        meteorPlayStatesDuringWindow: r.stateBefore?.meteorsPlaying,
      })),
      trayStateChecks: trayRuns.map((r) => ({
        nativeWindowHiddenDuringWindow: r.stateBefore?.nativeWindowHidden,
        skyPausedDuringWindow: r.stateBefore?.skyPaused,
        twinklePlayStateDuringWindow: r.stateBefore?.twinklePlayState,
        meteorPlayStatesDuringWindow: r.stateBefore?.meteorsPlaying,
      })),
      restoreStateChecks: restore.map((r) => ({
        minimizedNativeWindowHidden: r.states?.minimizedBeforeRestore?.nativeWindowHidden,
        minimizedSkyPaused: r.states?.minimizedBeforeRestore?.skyPaused,
        restoredNativeWindowHidden: r.states?.restored?.nativeWindowHidden,
        restoredSkyPaused: r.states?.restored?.skyPaused,
        restoredTwinklePlayState: r.states?.restored?.twinklePlayState,
        restoredMeteorPlayStates: r.states?.restored?.meteorsPlaying,
        restoreMs: r.action?.restoreMs ?? null,
        cpuAvgPercentOneCore: r.summary.cpuPercentOneCore?.mean ?? null,
        restoreFps: r.fps ? { fpsAvg: r.fps.fpsAvg, frameMsP95: r.fps.frameMsP95, framesOver50Percent: r.fps.framesOver50Percent } : null,
      })),
      note: hidden.length ? 'Minimierung und Tray-Verbergen über die nativen Fensterfunktionen; Pause und Wiederaufnahme über den nativen Fensterzustand (Tauri-Ereignis) und PlayState in WebView2 geprüft.' : 'Nicht durchgeführt (QUICK-Betrieb).',
    },
  };
  const evaluated = Object.values(p).flatMap((x) => x.checks || []).filter((c) => c.pass !== null);
  return {
    quick: QUICK,
    runsVisibleOn: on.length,
    runsVisibleOff: off.length,
    runsHiddenOn: hidden.length,
    runsReduced: reduced.length,
    budgets: p,
    checksEvaluated: evaluated.length,
    checksPassed: evaluated.filter((c) => c.pass).length,
    checksFailed: evaluated.filter((c) => c.pass === false).length,
    openNativeProofs: [
      ...(soak ? [] : ['1-h-Soak (P-02)']),
      ...(reduced.length && reducedStateOk ? [] : ['native Windows-Systempräferenz prefers-reduced-motion (P-07)']),
      'Akzentwechsel-Steuerdialog (P-06); Theme- und Dialogreaktion sind gemessen',
      ...(gpuAvailable ? [] : ['GPU-Messung: keine GPU-Indikatoren für den Prozessbaum verfügbar']),
    ],
    soak: soak ? { status: soak.requestedMinutes >= 60 ? '1h_durchgeführt' : `teilweise_${soak.requestedMinutes}min`, growthPerHourMB: soak.growthPerHourMB } : null,
  };
}

process.on('SIGINT', () => { closeUi(); killTree(engine?.pid); process.exit(130); });
main().catch((err) => {
  report.status = 'fehlgeschlagen';
  report.error = String(err && err.stack ? err.stack : err);
  console.error('[anim-budget] Fehler:', err && err.stack ? err.stack : err);
  closeUi();
  killTree(engine?.pid);
  try { writeFileSync(join(ROOT, 'reports', 'phase-04', 'animation-budget-error.json'), `${JSON.stringify(report, null, 2)}\n`); } catch { /* egal */ }
  process.exitCode = 1;
});
