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
 * Aufruf: node scripts/measure-animation-budget.mjs [--quick]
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
const RUNS = QUICK ? 1 : 3;
const WARMUP_MS = QUICK ? 2000 : 10000;
const WINDOW_MS = QUICK ? 3000 : 60000;
const FPS_MS = QUICK ? 1000 : 5000;
const HIDDEN_RUNS = QUICK ? 0 : 1;
const REDUCED_RUNS = QUICK ? 0 : 1;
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
    animationControl: 'appearance.motion über die Engine-Konfiguration (Animation an/aus); reduzierte Bewegung nicht Teil der nativen Messung',
    window: '1280 × 820 (Test-Harness), sichtbar im Vordergrund; tatsächliche Clientgröße wird je Lauf ausgelesen',
    warmup: '10 s Aufwärmzeit, danach 60 s Messfenster, drei Läufe je Modus, Median',
    processes: 'Prozessbaum des Tauri-Fensters inklusive WebView2-Prozesse; synthetische Test-Engine nicht enthalten (in A/B identisch)',
    measurement: 'scripts/measure-animation-window.ps1: CPU (Prozent eines Kerns), Working Set, Private Bytes und GPU-Zähler je 1-s-Probe; GPU-Indikatoren können systembedingt nicht verfügbar sein und werden dann als null mit Status ausgewiesen.',
    frameRate: 'requestAnimationFrame über 5 s in der WebView2 des Release-Builds, gemessen über die WebView2-Debug-Schnittstelle.',
    uiReaction: 'Theme-Wechsel (Base ↔ Orange) bis zum nächsten gerenderten Frame in WebView2; die frühere Prototypen-Benchmark-Suite (Dialog/Akzent) ist nicht Teil der App und bleibt offen.',
    soak: '1-h-Soak nicht durchgeführt und ausdrücklich offen.',
    reducedMotionNative: 'Windows-Systemeinstellung für reduzierte Bewegung nicht verändert; nativer Reduced-Motion-Lauf offen, App-Schalter „Animationen aus“ gemessen.',
    limitations: [
      'Die synthetische Test-Engine läuft als eigener Node-Prozess und ist nicht Teil des UI-Prozessbaums; sie ist in beiden A/B-Modi identisch.',
      'GPU-Werte stammen aus Windows-GPU-Indikatoren und sind nur so zuverlässig wie der Herstellertreiber; fehlende Werte werden nicht als 0 gewertet.',
      'Die Theme-Reaktionszeit ist ein Ersatz für die Prototypen-Benchmark-Suite und keine vollständige Dialog-/Akzent-Messung.',
      'Windows-DPI-Skalierung, Tray und Screenreader bleiben gesonderte offene Prüfungen (T-01/T-02, ACC-10).',
    ],
  },
  environment: {},
  inputs: {},
  runs: [],
  hiddenRuns: [],
  reducedRuns: [],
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
  const gpuMem = gpuSeries.map((s) => s.dedicatedMB).filter((v) => typeof v === 'number' && Number.isFinite(v));
  const gpuUtil = gpuSeries.map((s) => s.utilizationPercent).filter((v) => typeof v === 'number' && Number.isFinite(v));
  const gpuStatus = raw.gpuStatus === 'available' ? 'available' : (raw.gpuStatus || 'not_measured');
  return {
    samples: series.length,
    gpuSamples: gpuSeries.length,
    workingSetMB: stats(ws),
    privateMB: stats(priv),
    cpuPercentOneCore: stats(cpu),
    gpuDedicatedMB: stats(gpuMem),
    gpuUtilizationPercent: stats(gpuUtil),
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

async function measureResourceWindow(ui, label) {
  log(`${label}: Messfenster ${WINDOW_MS} ms ...`);
  const ps = psScript('scripts/measure-animation-window.ps1', [
    '-RootPid', String(ui.pid), '-DurationMs', String(WINDOW_MS), '-IntervalMs', '1000',
  ], Math.max(150000, WINDOW_MS + 120000));
  if (ps.error) throw new Error(`Messfenster ${label}: ${ps.error}`);
  const summary = summarizeSeries(ps);
  return { raw: ps, summary };
}

async function runScenario({ motion, run, phase = 'visible', hidden = false, reduced = false }) {
  const label = `${phase}-${motion ? 'on' : 'off'}-run${run}`;
  await setMotion(motion);
  const ui = await launchUi(motion);
  let cdp = null;
  try {
    const connected = await connectCdp(ui.debugPort);
    cdp = connected.cdp;
    log(`${label}: CDP-Ziel ${connected.target.url}`);
    const expectedMotion = reduced ? 'off' : (motion ? 'on' : 'off');
    // Der Host kann systemweit reduzierte Bewegung aktiv haben. Für die A/B-Messung
    // wird die Medienpräferenz in der WebView2 auf no-preference emuliert (keine
    // Änderung der Windows-Systemeinstellung); der Aus-Modus wird über die
    // gespeicherte App-Einstellung appearance.motion=false gemessen, der
    // Reduced-Motion-Lauf über prefers-reduced-motion: reduce.
    const hostReducedBefore = await cdp.eval("window.matchMedia('(prefers-reduced-motion: reduce)').matches");
    if (report.environment.hostPrefersReducedMotionReduce === undefined) {
      report.environment.hostPrefersReducedMotionReduce = hostReducedBefore;
    }
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });
    await sleep(1200);
    const probeState = await cdp.eval(STATE_JS);
    log(`${label}: Zustand ${JSON.stringify(probeState)}`);
    await waitFor(async () => {
      const st = await cdp.eval(STATE_JS);
      return st.motion === expectedMotion && st.starCount > 0 && st.reducedMotionMedia === reduced;
    }, 15000, 150, `UI-Zustand ${label}`);
    const initialState = await cdp.eval(STATE_JS);
    const win = windowInfo(ui);
    log(`${label}: bereit (Client ${win.width}x${win.height}, Layout ${initialState.skyClientWidth}x${initialState.skyClientHeight}, Motion ${initialState.motion}, Sterne ${initialState.starCount}, Host-Reduced-Motion ${hostReducedBefore}).`);
    await sleep(WARMUP_MS);
    if (hidden) {
      const min = psScript('scripts/phase03-window.ps1', ['-RootPid', String(ui.pid), '-Action', 'minimize'], 30000);
      await sleep(1800);
      log(`${label}: minimiert (iconic=${min.iconic}); Messfenster läuft.`);
    }
    const stateBefore = await cdp.eval(STATE_JS);
    const measured = await measureResourceWindow(ui, label);
    const stateAfter = await cdp.eval(STATE_JS);
    let fps = null;
    let reaction = null;
    if (!hidden && !reduced && motion) {
      log(`${label}: rAF-Bildrate (${FPS_MS} ms) ...`);
      fps = await cdp.eval(FPS_JS(FPS_MS));
    }
    if (!hidden && !reduced) {
      reaction = await cdp.eval(THEME_REACTION_JS);
      // Nach dem Theme-Wechsel wieder Base setzen (keine Auswirkung auf Motion).
      await cdp.eval(`(() => { const s = document.getElementById('theme'); if (!s) return false; const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; setter.call(s, 'Base'); s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    }
    return {
      label,
      phase,
      motion: motion ? 'on' : 'off',
      run,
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
      stateBefore,
      stateAfter,
      resources: measured.raw,
      summary: measured.summary,
      fps,
      themeReaction: reaction,
      limitations: hidden ? ['Minimierung über die Fensteraktion; WebView2-Sichtbarkeit/Animation wurde über document.hidden/PlayState geprüft.'] : [],
    };
  } finally {
    try { cdp?.close(); } catch { /* egal */ }
    closeUi();
    await sleep(600);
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
      reducedRuns: REDUCED_RUNS,
      executableSha256: report.environment.exe.sha256,
      executableBytes: report.environment.exe.bytes,
      engine: 'apps/engine/dist/main.js (Testmodus, isoliertes Temp-Datenverzeichnis)',
      config: 'appearance.scheme=Base; appearance.motion=true/false über Engine-Konfiguration',
      mode: 'sichtbar im Vordergrund; ein zusätzlicher Lauf minimiert mit Animation an',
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
      report.reducedRuns.push(await runScenario({ motion: true, run, phase: 'reduced', reduced: true }));
    }
    for (let run = 1; run <= HIDDEN_RUNS; run += 1) {
      report.hiddenRuns.push(await runScenario({ motion: true, run, phase: 'hidden', hidden: true }));
    }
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
  const reactionOn = pick(on, (r) => r.themeReaction?.medianMs);
  const reactionOff = pick(off, (r) => r.themeReaction?.medianMs);
  const hiddenCpu = pick(hidden, (r) => r.summary.cpuPercentOneCore?.mean);
  const hiddenGpuUtil = pick(hidden, (r) => r.summary.gpuUtilizationPercent?.mean);
  const reducedCpu = pick(reduced, (r) => r.summary.cpuPercentOneCore?.mean);
  const hiddenStateOk = hidden.length > 0 && hidden.every((r) => r.stateBefore?.hidden === true && r.stateBefore?.skyPaused === 'true' && r.stateBefore?.meteorState === 'paused' && r.stateBefore?.twinklePlayState?.length === 4 && r.stateBefore.twinklePlayState.every((p) => p === 'paused') && r.stateBefore?.meteorsPlaying?.length === 4 && r.stateBefore.meteorsPlaying.every((p) => p === 'paused'));
  const reducedStateOk = reduced.length > 0 && reduced.every((r) => r.stateBefore?.motion === 'off' && r.stateBefore?.skyPaused === 'true' && r.stateBefore?.meteorState === 'off' && r.stateBefore?.meteors === 0 && r.stateBefore?.twinkleAnimationNames?.length === 4 && r.stateBefore.twinkleAnimationNames.every((n) => n === 'none'));
  const gpuAvailable = report.runs.some((r) => r.summary.gpuStatus === 'available');

  const med = (arr) => medianOf(arr);
  const check = (value, limit, op = 'le') => {
    if (value === null || value === undefined) return { value: null, limit, pass: null, note: 'nicht messbar' };
    const pass = op === 'le' ? value <= limit : value >= limit;
    return { value, limit, pass };
  };
  const ramGrowth = med(onRamAvg) !== null && med(offRamAvg) !== null ? round(med(onRamAvg) - med(offRamAvg)) : null;
  const gpuMemGrowth = med(onGpuMemAvg) !== null && med(offGpuMemAvg) !== null ? round(med(onGpuMemAvg) - med(offGpuMemAvg)) : null;
  const reactionDelta = med(reactionOn) !== null && med(reactionOff) !== null ? round(med(reactionOn) - med(reactionOff)) : null;
  const p = {
    'P-01': {
      title: 'CPU-Auslastung (Summe App-Prozesse inkl. WebView2)',
      on: { avgPercentOneCoreMedian: med(onCpuAvg), p95PercentOneCoreMedian: med(onCpuP95), budgetAvg: 2.0, budgetP95: 5.0 },
      off: { avgPercentOneCoreMedian: med(offCpuAvg), budgetAvg: 0.5 },
      checks: [check(med(onCpuAvg), 2.0), check(med(onCpuP95), 5.0), check(med(offCpuAvg), 0.5)],
    },
    'P-02': {
      title: 'Arbeitsspeicher (Working Set)',
      on: { avgMBMedian: med(onRamAvg), maxMBMedian: med(onRamMax), budgetAvgMB: 450, budgetMaxMB: 450, growthVsOffBudgetMB: 20, growthVsOffMB: ramGrowth },
      off: { avgMBMedian: med(offRamAvg), maxMBMedian: med(offRamMax), budgetAvgMB: 450, budgetMaxMB: 450 },
      checks: [check(med(onRamAvg), 450), check(med(offRamAvg), 450), check(ramGrowth, 20)],
      soak60min: { status: 'offen', note: '1-h-Soak nicht durchgeführt; kein Wachstum > 5 MB/h nicht bewertet.' },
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
      title: 'Reaktion der Oberfläche (Theme-Wechsel Base ↔ Orange)',
      onMedianMs: med(reactionOn),
      offMedianMs: med(reactionOff),
      deltaMs: reactionDelta,
      budgetDeltaMs: 10,
      checks: [check(reactionDelta, 10)],
      status: 'teilweise_gemessen',
      note: 'Theme-Wechsel bis zum nächsten gerenderten Frame; die frühere Prototypen-Benchmark-Suite (Dialog, Akzent) ist nicht Teil der App und bleibt offen.',
    },
    'P-07': {
      title: 'Reduzierte Bewegung',
      status: reduced.length && reducedStateOk && check(med(reducedCpu), 0.5).pass !== false ? 'gemessen' : 'teilweise_nachgewiesen',
      hostPrefersReducedMotionReduce: report.environment.hostPrefersReducedMotionReduce ?? null,
      webviewEmulation: 'prefers-reduced-motion: reduce über CDP in der WebView2 (Windows-Systemeinstellung nicht verändert)',
      reducedRuns: reduced.length,
      reducedCpuAvgPercentOneCoreMedian: med(reducedCpu),
      offCpuAvgPercentOneCoreMedian: med(offCpuAvg),
      appMotionOff: 'gemessen (Modus „Animationen aus“); Browser-Nachweis prefers-reduced-motion: reduce in starrynight-checks.json (ANIM-11, ANIM-12)',
      checks: [
        { value: reducedStateOk, limit: true, pass: reduced.length ? reducedStateOk : null, note: reduced.length ? 'Motion aus, 0 Sternschnuppen, vier Twinkle-Ebenen mit animation-name none' : 'nicht durchgeführt (QUICK)' },
        check(med(reducedCpu), 0.5),
      ],
      note: 'Reduced-Motion-Lauf in WebView2 mit emuliertem reduce; die Windows-Systemeinstellung selbst wurde nicht verändert. Der Host-Präferenzwert vor der Emulation ist dokumentiert.',
    },
    'P-08': {
      title: 'Ausgeblendet oder minimiert (60 s)',
      minimizedRuns: hidden.length,
      cpuAvgPercentOneCoreMedian: med(hiddenCpu),
      gpuAvgPercentMedian: med(hiddenGpuUtil),
      checks: [
        { value: hiddenStateOk, limit: true, pass: hidden.length ? hiddenStateOk : null, note: hidden.length ? 'document.hidden=true, Twinkle pausiert, vier Sternschnuppen pausiert' : 'nicht durchgeführt (QUICK)' },
        check(med(hiddenCpu), 0.5),
        check(med(hiddenGpuUtil), 1.0),
      ],
      stateChecks: hidden.map((r) => ({
        run: r.run,
        hiddenDuringWindow: r.stateBefore?.hidden,
        skyPausedDuringWindow: r.stateBefore?.skyPaused,
        meteorStateDuringWindow: r.stateBefore?.meteorState,
        twinklePlayStateDuringWindow: r.stateBefore?.twinklePlayState,
        meteorPlayStatesDuringWindow: r.stateBefore?.meteorsPlaying,
      })),
      note: hidden.length ? 'Minimierung über die Fensteraktion; Pause über document.hidden/PlayState in WebView2 geprüft.' : 'Nicht durchgeführt (QUICK-Betrieb).',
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
      '1-h-Soak (P-02)',
      'native Windows-Systempräferenz prefers-reduced-motion (P-07)',
      'Dialog-/Akzent-Teil der früheren Benchmark-Suite (P-06)',
      ...(gpuAvailable ? [] : ['GPU-Messung: keine GPU-Indikatoren für den Prozessbaum verfügbar']),
    ],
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
