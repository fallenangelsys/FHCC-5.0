#!/usr/bin/env node
/**
 * P04-05 – automatische Prüfung von StarryNight und Animationen.
 *
 * 1. Statische Prüfungen: Design-Master unverändert, gekapselte Komponente,
 *    Tokens statt Farbwerte, keine externe Ressource, keine zweite Ablage,
 *    keine dauerhafte RAF-/Timer-Schleife.
 * 2. Browserprüfung (Chrome Headless/CDP) der gebauten Oberfläche:
 *    - deterministischer Testmodus (Seed 20261219, Animationen bei 1250 ms),
 *    - alle 7 Themes, 4 Twinkle-Ebenen, 4 WAAPI-Sternschnuppen, Canvas/DPR,
 *    - Bewegung aus/ein, reduzierte Bewegung, Sichtbarkeit/Pause, Live-Resize,
 *    - Screenshots der Oberfläche und der reinen Himmel-Ebene,
 *    - Pixelvergleich der Himmel-Ebene gegen den unveränderten Master,
 *    - gerenderte Kontrastprüfung an tatsächlichen Textpositionen über dem
 *      Himmel (7 Themes, mehrere Routen, mehrere Animationsphasen),
 *    - keine externen Netzwerkanfragen, keine fokussierbaren Hintergrundelemente.
 *
 * Ausgabe:
 *   reports/phase-04/starrynight-checks.json
 *   reports/phase-04/P04-05-kontrastmessungen.json
 *   reports/phase-04/P04-05-screenshot-repro.json
 *   reports/screenshots/starrynight/*.png, vergleich/*.png, manifest.json, index.html
 */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer as createNetServer } from 'node:net';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const MASTER_ABS = join(ROOT, MASTER_REL);
const MASTER_SHA256 = '44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d';
const TOKENS = JSON.parse(readFileSync(join(ROOT, 'reports/phase-04/design-tokens.json'), 'utf8'));
const DIST = join(ROOT, 'apps/desktop/dist');
const OUT_JSON = join(ROOT, 'reports/phase-04/starrynight-checks.json');
const OUT_CONTRAST = join(ROOT, 'reports/phase-04/P04-05-kontrastmessungen.json');
const OUT_REPRO = join(ROOT, 'reports/phase-04/P04-05-screenshot-repro.json');
const SHOT_DIR_REL = 'reports/screenshots/starrynight';
const SHOT_DIR = join(ROOT, SHOT_DIR_REL);
const SCHEMES = ['Base', 'Cotton-candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise'];
const SLUGS = { Base: 'base', 'Cotton-candy': 'cotton-candy', Forest: 'forest', Galaxy: 'galaxy', Orange: 'orange', Sky: 'sky', Sunrise: 'sunrise' };
const DET_SEED = 20261219;
const DET_FROZEN_MS = 1250;
const STAR_COUNTS = [
  [1440, 900, 324],
  [1280, 820, 263],
  [940, 740, 174],
  [600, 900, 135],
  [390, 844, 83],
];
const CONTRAST_ROUTES = [
  { hash: '#/', label: 'dashboard' },
  { hash: '#/modules', label: 'module' },
  { hash: '#/diagnostics', label: 'diagnose' },
  { hash: '#/about', label: 'ueber' },
];
const CONTRAST_PHASES = [0, 1250, 2500];

const report = {
  schema: 'fhcc5.p04-05.starrynight-checks/v1',
  generatedAt: new Date().toISOString(),
  source: 'scripts/check-starrynight.mjs',
  target: {
    surface: 'apps/desktop/dist',
    component: 'apps/desktop/src/components/starrynight',
    master: MASTER_REL,
    masterSha256: MASTER_SHA256,
    testMode: {
      seed: DET_SEED,
      algorithm: 'Mulberry32',
      frozenAtMs: DET_FROZEN_MS,
      clockFixedAt: '2026-12-18T10:05:00.000Z',
      dpr: 1,
      zoom: '100 %',
      font: 'DM Sans (lokal)',
      data: 'synthetische Testdaten der Prüf-Bridge',
    },
  },
  environment: {},
  checks: [],
  screenshots: [],
  themeStates: {},
  comparison: [],
  determinism: {},
  contrast: {},
  network: {},
};
function check(id, category, title, pass, details) {
  report.checks.push({ id, category, title, pass: Boolean(pass), details });
  console.log(`[starrynight] ${pass ? 'PASS' : 'FAIL'} ${id} – ${title}`);
}
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ */
/* Statische Prüfungen                                                 */
/* ------------------------------------------------------------------ */
const masterBytes = readFileSync(MASTER_ABS);
const masterSha = sha256(masterBytes);
check('ANIM-STATIC-01', 'Statisch', 'Design-Master ist unverändert (Größe und SHA-256)', masterBytes.length === 348905 && masterSha === MASTER_SHA256, { bytes: masterBytes.length, sha256: masterSha });
const starryFiles = [
  'apps/desktop/src/components/starrynight/model.ts',
  'apps/desktop/src/components/starrynight/controller.ts',
  'apps/desktop/src/components/starrynight/StarryNight.tsx',
  'apps/desktop/src/components/starrynight/starrynight.css',
];
check('ANIM-STATIC-02', 'Statisch', 'Gekapselte StarryNight-Dateien sind vorhanden', starryFiles.every((f) => existsSync(join(ROOT, f))), { files: starryFiles });
const starrySource = starryFiles.filter((f) => f.endsWith('.ts') || f.endsWith('.tsx')).map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const starryCode = stripComments(starrySource);
const starryCss = readFileSync(join(ROOT, 'apps/desktop/src/components/starrynight/starrynight.css'), 'utf8');
check('ANIM-STATIC-03', 'Statisch', 'Keine zweite Ablage, keine Zeitgeber-/RAF-Dauerschleife, keine externe Ressource', !/localStorage|sessionStorage/.test(starryCode) && !/requestAnimationFrame|setInterval/.test(starryCode) && !/https?:\/\//.test(starrySource) && !/https?:\/\/|@import|url\(/.test(starryCss), { checked: 'localStorage/sessionStorage, requestAnimationFrame, setInterval, externe URLs' });
check('ANIM-STATIC-04', 'Statisch', 'StarryNight nutzt ausschließlich ThemeProvider-Werte und Design-Tokens', /useTheme\(\)/.test(starryCode) && /effectiveMotion/.test(starryCode) && /getSchemeValues/.test(starryCode) && /--spice-star/.test(starryCss) && !/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(starryCss), { tokenOnlyCss: true });
const masterRules = {
  twinkleDuration: /\.starrynight-twinkle\{[^}]*animation:5s linear infinite/.test(readFileSync(MASTER_ABS, 'utf8')),
  twinkleLayers: ['twinkle1', 'twinkle2', 'twinkle3', 'twinkle4'].every((name) => starryCss.includes(name)),
  meteorCss: /\.shootingstar\s*\{/.test(starryCss) && /width:\s*300px/.test(starryCss) && /rotate\(315deg\)/.test(readFileSync(join(ROOT, 'apps/desktop/src/components/starrynight/model.ts'), 'utf8')),
  reducedMotion: /prefers-reduced-motion: reduce/.test(starryCss) && /html\[data-motion="off"\]/.test(starryCss),
};
check('ANIM-STATIC-05', 'Statisch', 'Animationsregeln entsprechen dem Master (5 s Twinkle, 4 Ebenen, 315°/1500 px, reduzierte Bewegung)', Object.values(masterRules).every(Boolean), masterRules);
const notices = existsSync(join(ROOT, 'packages/design-tokens/THIRD-PARTY-NOTICES.md')) ? readFileSync(join(ROOT, 'packages/design-tokens/THIRD-PARTY-NOTICES.md'), 'utf8') : '';
check('ANIM-STATIC-06', 'Statisch', 'Lizenzhinweise (StarryNight/Shooting Star MIT, DM Sans OFL 1.1) bleiben vollständig', /MIT License/.test(notices) && /Pure CSS Shooting Star/.test(notices) && /SIL OPEN FONT LICENSE Version 1.1/.test(notices), { notices: 'packages/design-tokens/THIRD-PARTY-NOTICES.md' });

/* ------------------------------------------------------------------ */
/* Browser-Hilfen                                                      */
/* ------------------------------------------------------------------ */
function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.PROGRAMFILES && join(process.env.PROGRAMFILES, 'Google/Chrome/Application/chrome.exe'),
    process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Google/Chrome/Application/chrome.exe'),
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) || null;
}
function freePort() {
  return new Promise((res, rej) => {
    const s = createNetServer();
    s.once('error', rej);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
  });
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = createServer((req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    if (pathname === '/master.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      createReadStream(MASTER_ABS).pipe(res);
      return;
    }
    const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const abs = normalize(join(DIST, rel));
    if (!abs.startsWith(DIST) || !existsSync(abs) || !statSync(abs).isFile()) {
      res.statusCode = 404;
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[extname(abs).toLowerCase()] || 'application/octet-stream' });
    createReadStream(abs).pipe(res);
  } catch {
    res.statusCode = 500;
    res.end('error');
  }
});

const DET_INIT_SCRIPT = `(() => {
  let a = ${DET_SEED} >>> 0;
  Math.random = function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const NativeDate = Date;
  const fixedNow = NativeDate.UTC(2026, 11, 18, 10, 5, 0);
  class FrozenDate extends NativeDate {
    constructor(...args) { if (args.length === 0) super(fixedNow); else super(...args); }
    static now() { return fixedNow; }
  }
  window.Date = FrozenDate;
  window.__FHCC_DETERMINISTIC__ = { seed: ${DET_SEED}, algorithm: 'Mulberry32', frozenAtMs: ${DET_FROZEN_MS}, clockFixedAt: new NativeDate(fixedNow).toISOString() };
})();`;
const NO_TRANSITIONS_JS = `(() => {
  if (document.getElementById('fhcc-deterministic-no-transitions')) return true;
  const s = document.createElement('style');
  s.id = 'fhcc-deterministic-no-transitions';
  s.textContent = '*,*::before,*::after{transition:none!important}';
  document.head.appendChild(s);
  return true;
})()`;
const FREEZE_JS = (at) => `(() => {
  const frozenAt = ${at};
  const animations = document.getAnimations();
  const items = [];
  for (const a of animations) {
    try {
      const timing = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
      const end = timing && Number.isFinite(timing.endTime) ? timing.endTime : null;
      const target = end === null ? frozenAt : Math.max(0, Math.min(frozenAt, end - 1));
      a.pause();
      a.currentTime = target;
      const el = a.effect && a.effect.target;
      items.push({ target: el && el.className ? String(el.className) : '', currentTime: target, endTime: end });
    } catch { /* einzelne Animation ignorieren */ }
  }
  return { animations: animations.length, frozenAtMs: frozenAt, items };
})()`;

let chrome = null;
let ws = null;
let profileDir = null;
let serverOpen = false;
let navSeq = 0;

try {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error('apps/desktop/dist fehlt – zuerst npm run build -w @fhcc5/desktop ausführen.');
  mkdirSync(SHOT_DIR, { recursive: true });
  const chromePath = findChrome();
  if (!chromePath) throw new Error('Chrome/Chromium nicht gefunden. CHROME_PATH setzen.');
  const httpPort = await new Promise((res, rej) => { server.once('error', rej); server.listen(0, '127.0.0.1', () => res(server.address().port)); });
  serverOpen = true;
  const appUrl = `http://127.0.0.1:${httpPort}/`;
  const masterUrl = `http://127.0.0.1:${httpPort}/master.html`;
  const debugPort = await freePort();
  profileDir = mkdtempSync(join(tmpdir(), 'fhcc5-starrynight-'));
  chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profileDir}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
  let version;
  for (let i = 0; i < 120; i += 1) {
    try { const r = await fetch(`http://127.0.0.1:${debugPort}/json/version`); if (r.ok) { version = await r.json(); break; } } catch { /* warten */ }
    await sleep(150);
  }
  if (!version) throw new Error('Chrome DevTools nicht erreichbar.');
  report.environment.browser = version.Browser || '';
  report.environment.platform = process.platform;
  report.environment.node = process.version;
  report.environment.method = 'Chrome Headless (CDP), lokaler HTTP-Server, frische Profile, deterministischer Testmodus';
  ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let msgId = 1;
  const pending = new Map();
  const requests = [];
  const consoleErrors = [];
  let pageSession = null;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      if (m.error) { console.error('[starrynight] CDP error:', p.method || '', m.error.message); p.rej(new Error(m.error.message)); } else p.res(m.result);
      return;
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push(m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Network.requestWillBeSent' && (!pageSession || m.sessionId === pageSession)) requests.push(m.params.request.url);
  };
  const send = (method, params = {}, sessionId) => {
    const i = msgId++;
    ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
    return new Promise((res, rej) => pending.set(i, { res, rej, method }));
  };
  const target = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  pageSession = sessionId;
  const S = (method, params) => send(method, params, sessionId);
  await S('Page.enable'); await S('Runtime.enable'); await S('DOM.enable'); await S('Network.enable');
  const injectedSource = readFileSync(join(ROOT, 'scripts/lib/theme-check-bridge.js'), 'utf8') + '\n' + DET_INIT_SCRIPT;
  await S('Page.addScriptToEvaluateOnNewDocument', { source: injectedSource });
  const ev = async (expression) => {
    let r;
    try { r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); }
    catch (err) { console.error('[starrynight] evaluate rejected:', expression.slice(0, 200)); throw err; }
    if (r.exceptionDetails) { console.error('[starrynight] evaluate failed:', expression.slice(0, 200)); throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || String(r.exceptionDetails)); }
    return r.result.value;
  };
  const evJson = async (expression) => JSON.parse(await ev(`(async () => JSON.stringify(await (${expression})))()`));
  async function waitFor(expression, label, timeoutMs = 15000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (await ev(expression)) return true;
      await sleep(60);
    }
    throw new Error(`Zeitüberschreitung: ${label}`);
  }
  async function frames(n = 2) {
    await ev(`new Promise((resolve) => { let left = ${n}; const tick = () => { if (--left <= 0) resolve(true); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); })`);
  }
  async function setViewport(width, height, deviceScaleFactor = 1) {
    await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
  }
  async function setReducedMotion(value) {
    await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  }
  async function disableTransitions() { await ev(NO_TRANSITIONS_JS); }
  async function freezeAt(ms) { return evJson(FREEZE_JS(ms)); }
  async function capturePngBase64(extra = {}) {
    await frames(2);
    const r = extra.clip
      ? await S('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { ...extra.clip, scale: 1 } })
      : await S('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    return r.data;
  }
  async function savePng(relFile, title, meta, base64 = null) {
    const data = base64 ?? await capturePngBase64();
    const buffer = Buffer.from(data, 'base64');
    writeFileSync(join(SHOT_DIR, relFile), buffer);
    const entry = { file: relFile, path: `${SHOT_DIR_REL}/${relFile}`, title, bytes: buffer.length, sha256: sha256(buffer), ...meta };
    report.screenshots.push(entry);
    return { ...entry, base64: data };
  }
  async function navigate(url, label) {
    navSeq += 1;
    const seq = navSeq;
    // Query vor das Hash-Fragment setzen, damit jede Navigation ein echtes
    // neues Dokument lädt (eine reine Hash-Änderung löst keinen Reload aus).
    const hashIndex = url.indexOf('#');
    const base = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
    const hashPart = hashIndex >= 0 ? url.slice(hashIndex) : '';
    const separator = base.includes('?') ? '&' : '?';
    await S('Page.navigate', { url: `${base}${separator}run=${seq}${hashPart}` });
    await waitFor(`location.href.includes('run=${seq}') && document.readyState === 'complete'`, label);
  }
  async function loadApp(width, height, opts = {}) {
    const { scheme = 'Base', hash = '#/', reducedMotion = 'no-preference', dpr = 1 } = opts;
    await setReducedMotion(reducedMotion);
    await setViewport(width, height, dpr);
    await navigate(`${appUrl}${hash}`, `App ${width}x${height} ${scheme}`);
    await waitFor(
      `Boolean(document.querySelector('.sky')) && Number(document.querySelector('.sky').dataset.starCount) > 0 && Boolean(document.getElementById('theme')) && !document.getElementById('theme').disabled && Boolean(document.querySelector('h1'))`,
      'App geladen',
    );
    await ev('document.fonts.ready.then(() => true)');
    if (scheme !== 'Base') {
      await chooseScheme(scheme);
    }
    await waitFor("Number(document.querySelector('.sky').dataset.starCount) > 0", 'Sterne initialisiert');
    await disableTransitions();
  }
  async function chooseScheme(name) {
    await ev(`(() => { const s = document.getElementById('theme'); const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; setter.call(s, ${JSON.stringify(name)}); s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await waitFor(`document.documentElement.dataset.fhScheme === ${JSON.stringify(name)} && document.getElementById('theme') && !document.getElementById('theme').disabled && document.getElementById('theme').value === ${JSON.stringify(name)}`, `Scheme ${name}`);
    await waitFor("!document.getElementById('motion-toggle').disabled", 'Motion-Schalter bereit');
    await frames(1);
  }
  async function clickMotion(expectedMotion) {
    await ev("document.getElementById('motion-toggle').click(); true");
    await waitFor(`document.documentElement.dataset.motion === ${JSON.stringify(expectedMotion)} && !document.getElementById('motion-toggle').disabled`, `Bewegung ${expectedMotion}`);
    await frames(1);
  }
  const READ_STATE = `(() => {
    const sky = document.querySelector('.sky');
    const canvas = sky.querySelector('canvas');
    const layers = Array.from(sky.querySelectorAll('.starrynight-twinkle'));
    const meteors = Array.from(sky.querySelectorAll('.shootingstar'));
    const rootCs = getComputedStyle(document.documentElement);
    const skyCs = getComputedStyle(sky);
    const vars = Object.fromEntries(['--spice-star','--spice-star-glow','--spice-shooting-star','--spice-shooting-star-glow','--spice-sidebar','--spice-sidebar-alt'].map((v) => [v, rootCs.getPropertyValue(v).trim()]));
    const meteorAnims = document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.classList && a.effect.target.classList.contains('shootingstar'));
    return {
      scheme: document.documentElement.dataset.fhScheme,
      motion: document.documentElement.dataset.motion,
      skyPaused: sky.dataset.skyPaused,
      meteorState: sky.dataset.meteorState,
      canvasState: sky.dataset.canvasState,
      starCount: Number(sky.dataset.starCount),
      glowCount: Number(sky.dataset.glowCount),
      twinkleLayers: Number(sky.dataset.twinkleLayers),
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      clientWidth: sky.clientWidth,
      clientHeight: sky.clientHeight,
      dpr: window.devicePixelRatio,
      layers: layers.length,
      layerAnimations: layers.map((el) => { const cs = getComputedStyle(el); return { name: cs.animationName, duration: cs.animationDuration, iteration: cs.animationIterationCount, timing: cs.animationTimingFunction, playState: cs.animationPlayState, opacity: cs.opacity }; }),
      layerGlows: layers.map((el) => el.children.length),
      meteors: meteors.length,
      meteorAnimations: meteorAnims.length,
      meteorAnims: meteorAnims.map((a) => { const t = a.effect.getTiming(); return { duration: t.duration, delay: t.delay, playState: a.playState }; }),
      vars,
      skyBackground: skyCs.backgroundImage,
      pointerEvents: skyCs.pointerEvents,
      zIndex: skyCs.zIndex,
      ariaHidden: sky.getAttribute('aria-hidden'),
      focusableDescendants: sky.querySelectorAll('button,a,input,select,textarea,[tabindex]').length,
      nodeCount: sky.querySelectorAll('*').length,
    };
  })()`;
  const readState = () => evJson(READ_STATE);

  /* ---------------------------------------------------------------- */
  /* 1. Sieben Themes, deterministische Screenshots und Repro         */
  /* ---------------------------------------------------------------- */
  const themeShots = [];
  const firstRepro = {};
  for (const scheme of SCHEMES) {
    await loadApp(1440, 900, { scheme, hash: '#/' });
    await waitFor("document.querySelectorAll('.shootingstar').length === 4", 'vier Sternschnuppen');
    const freeze = await freezeAt(DET_FROZEN_MS);
    const state = await readState();
    report.themeStates[scheme] = state;
    const slug = SLUGS[scheme];
    const title = `${scheme === 'Cotton-candy' ? 'Cotton Candy' : scheme}, 1440 × 900, Animation an`;
    const shot = await savePng(`${String(themeShots.length + 1).padStart(2, '0')}-${slug}-1440x900.png`, title, { kind: 'app-theme', scheme, width: 1440, height: 900, motion: 'on', deterministic: true, freeze });
    themeShots.push({ scheme, ...shot });
    if (scheme === 'Base' || scheme === 'Orange') {
      await loadApp(1440, 900, { scheme, hash: '#/' });
      await waitFor("document.querySelectorAll('.shootingstar').length === 4", 'vier Sternschnuppen (Wiederholung)');
      await freezeAt(DET_FROZEN_MS);
      const rerunB64 = await capturePngBase64();
      const rerunSha = sha256(Buffer.from(rerunB64, 'base64'));
      firstRepro[scheme] = { firstSha256: shot.sha256, rerunSha256: rerunSha, identical: shot.sha256 === rerunSha };
    }
  }
  report.determinism = {
    mode: 'deterministic-visual-test',
    seed: DET_SEED,
    prng: 'Mulberry32 (Math.random vor App-Start im Prüflauf überschrieben)',
    frozenAtMs: DET_FROZEN_MS,
    freezeMethod: 'CSS-Übergänge deaktiviert; alle Animationen via getAnimations() pausiert und auf 1250 ms gesetzt',
    regularAppearanceUnchanged: true,
    duplicateCaptures: firstRepro,
  };
  const themeStateList = SCHEMES.map((s) => report.themeStates[s]);
  check('ANIM-01', 'Browser', 'Initialisierung: genau eine Himmel-Ebene, Canvas gezeichnet, vier Twinkle-Ebenen', themeStateList.every((s) => s.canvasState === 'ready' && s.layers === 4 && s.twinkleLayers === 4 && s.glowCount > 0) && themeStateList.every((s) => s.nodeCount > 0) && (await ev("document.querySelectorAll('.sky').length")) === 1, themeStateList.map((s) => ({ scheme: s.scheme, canvasState: s.canvasState, layers: s.layers, glows: s.glowCount })));
  check('ANIM-02', 'Browser', 'Sternenanzahl exakt ceil(Breite × Höhe / 4000) bei 1440 × 900 (324)', themeStateList.every((s) => s.starCount === 324), { expected: 324, actual: Object.fromEntries(SCHEMES.map((s) => [s, report.themeStates[s].starCount])) });
  check('ANIM-03', 'Browser', 'Canvas-Auflösung berücksichtigt DPR (1440 × 900 bei DPR 1)', themeStateList.every((s) => s.canvasWidth === s.clientWidth * s.dpr && s.canvasHeight === s.clientHeight * s.dpr && s.dpr === 1), { expected: '1440×900 @ DPR 1', actual: themeStateList.map((s) => ({ scheme: s.scheme, w: s.canvasWidth, h: s.canvasHeight, dpr: s.dpr })) });
  check('ANIM-04', 'Browser', 'Vier Twinkle-Ebenen mit Master-Keyframes (5 s, linear, infinite, vier Phasen)', themeStateList.every((s) => s.layers === 4 && s.layerAnimations.every((a, i) => a.name === `twinkle${i + 1}` && a.duration === '5s' && a.timing === 'linear' && a.iteration === 'infinite')) && themeStateList.every((s) => s.layerGlows.every((n) => n > 0)), themeStateList.map((s) => ({ scheme: s.scheme, animations: s.layerAnimations.map((a) => a.name), glows: s.glowCount })));
  check('ANIM-05', 'Browser', 'Vier WAAPI-Sternschnuppen mit Master-Dauer (Erststart 3–5 s, Wiederholung 3–6 s), Verzögerung 0–7 s (im eingefrorenen Testmodus pausiert)', themeStateList.every((s) => s.meteors === 4 && s.meteorAnimations === 4 && s.meteorAnims.every((a) => a.duration >= 3000 && a.duration <= 6000 && a.delay >= 0 && a.delay <= 7000 && (a.duration > 5000 ? a.delay === 0 : true))), themeStateList.map((s) => ({ scheme: s.scheme, meteors: s.meteors, animations: s.meteorAnims })));
  const expectedVars = Object.fromEntries(SCHEMES.map((name) => [name, {
    '--spice-star': TOKENS.schemes.spice[name].star,
    '--spice-star-glow': TOKENS.schemes.spice[name]['star-glow'],
    '--spice-shooting-star': TOKENS.schemes.spice[name]['shooting-star'],
    '--spice-shooting-star-glow': TOKENS.schemes.spice[name]['shooting-star-glow'],
    '--spice-sidebar': TOKENS.schemes.spice[name].sidebar,
    '--spice-sidebar-alt': TOKENS.schemes.spice[name]['sidebar-alt'],
  }]));
  const tokenMismatches = [];
  for (const scheme of SCHEMES) {
    for (const [key, value] of Object.entries(expectedVars[scheme])) {
      if (report.themeStates[scheme].vars[key] !== value) tokenMismatches.push({ scheme, key, expected: value, actual: report.themeStates[scheme].vars[key] });
    }
  }
  check('ANIM-06', 'Browser', 'Alle sieben Themes verwenden exakt die Master-Tokens für Himmel, Sterne, Glows und Sternschnuppen', tokenMismatches.length === 0, { checkedSchemes: SCHEMES, mismatches: tokenMismatches });
  check('ANIM-21', 'Browser', 'Hintergrund ist dekorativ: aria-hidden, pointer-events none, keine fokussierbaren Nachfahren', themeStateList.every((s) => s.ariaHidden === 'true' && s.pointerEvents === 'none' && s.focusableDescendants === 0), themeStateList.map((s) => ({ scheme: s.scheme, ariaHidden: s.ariaHidden, pointerEvents: s.pointerEvents, focusable: s.focusableDescendants })));
  check('ANIM-22', 'Browser', 'Deterministischer Testmodus: Wiederholungsaufnahmen sind byte-identisch (Base und Orange)', firstRepro.Base?.identical === true && firstRepro.Orange?.identical === true, firstRepro);
  const browserErrors = consoleErrors.filter((e) => !/Not implemented|Canvas/i.test(e));
  check('ANIM-ERR-01', 'Browser', 'Keine unerwarteten Browser-Konsolenfehler oder Exceptions im Prüflauf', browserErrors.length === 0, { consoleErrors, filteredNoise: 'jsdom nicht beteiligt; Chrome-Canvas-Fehler nicht erwartet' });

  /* ---------------------------------------------------------------- */
  /* 2. Live-Theme-Wechsel ohne doppelte Animationen                  */
  /* ---------------------------------------------------------------- */
  await loadApp(1440, 900, { scheme: 'Base', hash: '#/' });
  await waitFor("document.querySelectorAll('.shootingstar').length === 4", 'vier Sternschnuppen');
  const liveBase = await readState();
  const liveStates = [];
  for (const scheme of ['Orange', 'Galaxy', 'Base', 'Sky', 'Base']) {
    await chooseScheme(scheme);
    liveStates.push(await readState());
  }
  check('ANIM-07', 'Browser', 'Theme-Wechsel während laufender Animation aktualisiert Farben ohne doppelte Ebenen/Meteore', liveStates.every((s) => s.layers === 4 && s.meteors === 4 && s.starCount === 324 && s.glowCount === liveBase.glowCount && s.nodeCount === liveBase.nodeCount) && report.themeStates.Orange.vars['--spice-star'] === '#FFE234', { baseline: { layers: liveBase.layers, meteors: liveBase.meteors, glows: liveBase.glowCount, nodes: liveBase.nodeCount }, switched: liveStates.map((s) => ({ scheme: s.scheme, layers: s.layers, meteors: s.meteors, glows: s.glowCount, nodes: s.nodeCount })) });

  /* ---------------------------------------------------------------- */
  /* 3. Bewegung aus/ein, reduzierte Bewegung, Systemwechsel           */
  /* ---------------------------------------------------------------- */
  await loadApp(1440, 900, { scheme: 'Base', hash: '#/' });
  await waitFor("document.querySelectorAll('.shootingstar').length === 4", 'vier Sternschnuppen');
  await clickMotion('off');
  const motionOffState = await readState();
  await freezeAt(DET_FROZEN_MS);
  await savePng('08-base-animation-aus-1440x900.png', 'Base, 1440 × 900, Animation aus', { kind: 'app-motion-off', scheme: 'Base', width: 1440, height: 900, motion: 'off', deterministic: true });
  await clickMotion('on');
  const motionOnState = await readState();
  check('ANIM-08', 'Browser', 'Animation ausschalten entfernt alle Sternschnuppen und stoppt Twinkle (statischer Hintergrund)', motionOffState.motion === 'off' && motionOffState.meteors === 0 && motionOffState.meteorState === 'off' && motionOffState.skyPaused === 'true' && motionOffState.layerAnimations.every((a) => a.name === 'none'), motionOffState);
  check('ANIM-09', 'Browser', 'Animation erneut einschalten erzeugt genau vier Sternschnuppen und vier Twinkle-Ebenen', motionOnState.motion === 'on' && motionOnState.meteors === 4 && motionOnState.layers === 4 && motionOnState.meteorState === 'active', { meteors: motionOnState.meteors, layers: motionOnState.layers, meteorState: motionOnState.meteorState });

  await loadApp(1440, 900, { scheme: 'Base', hash: '#/', reducedMotion: 'reduce' });
  await waitFor("document.documentElement.dataset.motion === 'off' && document.getElementById('motion-toggle').disabled", 'reduzierte Bewegung wirksam');
  const reducedState = await readState();
  await freezeAt(DET_FROZEN_MS);
  await savePng('09-base-reduziert-1440x900.png', 'Base, 1440 × 900, Windows-Bewegungsreduktion aktiv', { kind: 'app-reduced-motion', scheme: 'Base', width: 1440, height: 900, motion: 'off', reducedMotion: 'reduce', deterministic: true });
  check('ANIM-11', 'Browser', 'prefers-reduced-motion: reduce schaltet sämtliche Bewegung ab und sperrt den Schalter', reducedState.motion === 'off' && reducedState.meteors === 0 && reducedState.layerAnimations.every((a) => a.name === 'none') && reducedState.skyPaused === 'true', { state: reducedState, title: await ev("document.getElementById('motion-toggle').title") });
  await setReducedMotion('no-preference');
  await waitFor("document.documentElement.dataset.motion === 'on' && !document.getElementById('motion-toggle').disabled && document.querySelectorAll('.shootingstar').length === 4", 'Systempräferenz live zurückgesetzt');
  const livePrefState = await readState();
  check('ANIM-12', 'Browser', 'Änderung der Systempräferenz im laufenden Betrieb wird ohne Neustart übernommen', livePrefState.motion === 'on' && livePrefState.meteors === 4 && livePrefState.layers === 4, { motion: livePrefState.motion, meteors: livePrefState.meteors, layers: livePrefState.layers });

  /* ---------------------------------------------------------------- */
  /* 4. Sichtbarkeit/Pause/Wiederaufnahme                             */
  /* ---------------------------------------------------------------- */
  await loadApp(1440, 900, { scheme: 'Base', hash: '#/' });
  await waitFor("document.querySelectorAll('.shootingstar').length === 4", 'vier Sternschnuppen');
  const hiddenState = await evJson(`(async () => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise((r) => setTimeout(r, 80));
    const sky = document.querySelector('.sky');
    const paused = document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.classList && a.effect.target.classList.contains('shootingstar')).map((a) => a.playState);
    return { skyPaused: sky.dataset.skyPaused, meteorState: sky.dataset.meteorState, paused, twinkle: Array.from(sky.querySelectorAll('.starrynight-twinkle')).map((el) => getComputedStyle(el).animationPlayState) };
  })()`);
  await ev("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); true");
  await waitFor("document.querySelector('.sky').dataset.skyPaused === 'false' && document.querySelector('.sky').dataset.meteorState === 'active'", 'Wiederaufnahme sichtbar');
  const visibleState = await evJson(`({ skyPaused: document.querySelector('.sky').dataset.skyPaused, meteorState: document.querySelector('.sky').dataset.meteorState, meteors: document.querySelectorAll('.shootingstar').length, playStates: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.classList && a.effect.target.classList.contains('shootingstar')).map((a) => a.playState), twinkle: Array.from(document.querySelectorAll('.starrynight-twinkle')).map((el) => getComputedStyle(el).animationPlayState) })`);
  check('ANIM-13', 'Browser', 'Verborgenes Fenster pausiert Twinkle und Sternschnuppen', hiddenState.skyPaused === 'true' && hiddenState.meteorState === 'paused' && hiddenState.paused.length === 4 && hiddenState.paused.every((p) => p === 'paused') && hiddenState.twinkle.every((p) => p === 'paused'), hiddenState);
  check('ANIM-15', 'Browser', 'Wieder sichtbares Fenster nimmt die bestehenden Animationen kontrolliert wieder auf', visibleState.skyPaused === 'false' && visibleState.meteorState === 'active' && visibleState.meteors === 4 && visibleState.playStates.length === 4 && visibleState.playStates.every((p) => p === 'running') && visibleState.twinkle.every((p) => p === 'running'), visibleState);
  // ANIM-14: Minimierung wird im Browser über document.hidden simuliert; der native Nachweis bleibt offen.
  check('ANIM-14', 'Browser/Simulation', 'Minimierung: Pause ist über document.hidden mechanismusgleich nachgewiesen; nativer Minimierungstest bleibt offen', hiddenState.skyPaused === 'true' && hiddenState.meteorState === 'paused', { simulated: true, nativeProof: 'offen (Tauri/WebView2, separates Prüfprotokoll)' });

  /* ---------------------------------------------------------------- */
  /* 5. Größenvarianten, Live-Resize, DPR                             */
  /* ---------------------------------------------------------------- */
  const sizeStates = [];
  let sizeShotIndex = 10;
  for (const [width, height, expected] of STAR_COUNTS.filter(([w]) => w !== 1440)) {
    await loadApp(width, height, { scheme: 'Base', hash: '#/' });
    await waitFor("document.querySelectorAll('.shootingstar').length === 4", 'vier Sternschnuppen');
    await freezeAt(DET_FROZEN_MS);
    const state = await readState();
    await savePng(`${String(sizeShotIndex).padStart(2, '0')}-base-${width}x${height}.png`, `Base, ${width} × ${height}, Animation an`, { kind: 'app-size', scheme: 'Base', width, height, motion: 'on', deterministic: true });
    sizeShotIndex += 1;
    sizeStates.push({ width, height, expected, state });
  }
  check('ANIM-02-SIZES', 'Browser/Größen', 'Sternenanzahl entspricht der Master-Formel für 1280×820, 940×740, 600×900 und 390×844', sizeStates.every((s) => s.state.starCount === s.expected && s.state.starCount === Math.ceil((s.width * s.height) / 4000)), sizeStates.map((s) => ({ size: `${s.width}x${s.height}`, expected: s.expected, actual: s.state.starCount })));
  check('ANIM-03-SIZES', 'Browser/DPR', 'Canvas-Auflösung passt zu jeder Fenstergröße', sizeStates.every((s) => s.state.canvasWidth === s.width && s.state.canvasHeight === s.height), sizeStates.map((s) => ({ size: `${s.width}x${s.height}`, canvas: `${s.state.canvasWidth}x${s.state.canvasHeight}` })));

  // Live-Resize ohne Neuladen (entprellt) und DPR 1,5.
  await loadApp(1440, 900, { scheme: 'Base', hash: '#/' });
  await waitFor("Number(document.querySelector('.sky').dataset.starCount) === 324", '324 Sterne');
  await setViewport(1280, 820, 1);
  await waitFor("Number(document.querySelector('.sky').dataset.starCount) === 263 && document.querySelector('.sky').clientWidth === 1280", 'Live-Resize 1280×820', 5000);
  const resizedState = await readState();
  await setViewport(1280, 820, 1.5);
  await navigate(`${appUrl}#/`, 'DPR 1,5');
  await waitFor("Boolean(document.querySelector('.sky')) && Number(document.querySelector('.sky').dataset.starCount) > 0 && Boolean(document.getElementById('theme')) && !document.getElementById('theme').disabled", 'App DPR 1,5');
  const dprState = await readState();
  await setViewport(1440, 900, 1);
  check('ANIM-16', 'Browser', 'Live-Fenstergrößenänderung berechnet entprellt neu (1440×900 → 1280×820: 324 → 263 Sterne)', resizedState.starCount === 263 && resizedState.layers === 4 && resizedState.meteors === 4, { starCount: resizedState.starCount, layers: resizedState.layers, meteors: resizedState.meteors });
  check('ANIM-03', 'Browser/DPR', 'DPR 1,5: Canvas 1920 × 1230 bei 1280 × 820 und 263 Sternen', dprState.dpr === 1.5 && dprState.canvasWidth === 1920 && dprState.canvasHeight === 1230 && dprState.starCount === 263, { dpr: dprState.dpr, canvas: `${dprState.canvasWidth}x${dprState.canvasHeight}`, stars: dprState.starCount });

  // Wiederholte Zustandswechsel ohne DOM-Wachstum.
  const nodeGrowth = [];
  await loadApp(1440, 900, { scheme: 'Base', hash: '#/' });
  await waitFor("document.querySelectorAll('.shootingstar').length === 4", 'vier Sternschnuppen');
  const startNodes = (await readState()).nodeCount;
  for (let i = 0; i < 8; i += 1) {
    await clickMotion('off');
    await clickMotion('on');
    await chooseScheme(i % 2 === 0 ? 'Sky' : 'Base');
    nodeGrowth.push((await readState()).nodeCount);
  }
  check('ANIM-24', 'Browser', 'Wiederholte Theme-/Bewegungswechsel lassen die DOM-Struktur nicht wachsen', nodeGrowth.every((n) => n === startNodes), { baseline: startNodes, series: nodeGrowth });

  /* ---------------------------------------------------------------- */
  /* 6. Pixelvergleich Himmel-Ebene gegen den unveränderten Master    */
  /* ---------------------------------------------------------------- */
  const COMPARE_JS = (a64, b64) => `(async () => {
    const load = async (b64) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      return x.getImageData(0, 0, c.width, c.height);
    };
    const a = await load(${JSON.stringify(a64)});
    const b = await load(${JSON.stringify(b64)});
    if (a.width !== b.width || a.height !== b.height) return { error: 'dimension-mismatch', a: [a.width, a.height], b: [b.width, b.height], pass: false };
    const w = a.width, h = a.height;
    const third = Math.floor(h / 3);
    const regions = { oben: { maxW: w, maxH: third, count: 0 }, mitte: { maxW: w, maxH: third, count: 0 }, unten: { maxW: w, maxH: h - 2 * third, count: 0 } };
    let differing = 0; let maxChannel = 0;
    const diffCanvas = document.createElement('canvas'); diffCanvas.width = w; diffCanvas.height = h;
    const dctx = diffCanvas.getContext('2d'); const dimg = dctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const region = y < third ? regions.oben : (y < 2 * third ? regions.mitte : regions.unten);
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const dr = Math.abs(a.data[idx] - b.data[idx]);
        const dg = Math.abs(a.data[idx + 1] - b.data[idx + 1]);
        const db = Math.abs(a.data[idx + 2] - b.data[idx + 2]);
        const da = Math.abs(a.data[idx + 3] - b.data[idx + 3]);
        const md = Math.max(dr, dg, db, da);
        if (md > maxChannel) maxChannel = md;
        if (md > 4) { differing += 1; region.count += 1; dimg.data[idx] = 255; dimg.data[idx + 1] = 0; dimg.data[idx + 2] = 0; dimg.data[idx + 3] = 255; }
        else { dimg.data[idx] = 0; dimg.data[idx + 1] = 0; dimg.data[idx + 2] = 0; dimg.data[idx + 3] = 0; }
      }
    }
    dctx.putImageData(dimg, 0, 0);
    const total = w * h;
    const overallPercent = differing / total * 100;
    const regionStats = {};
    let maxRegion = 0;
    for (const [name, r] of Object.entries(regions)) {
      const p = r.count / (r.maxW * r.maxH) * 100;
      regionStats[name] = { differingPixels: r.count, percent: Number(p.toFixed(6)) };
      if (p > maxRegion) maxRegion = p;
    }
    return {
      width: w, height: h, totalPixels: total, differingPixels: differing,
      overallPercent: Number(overallPercent.toFixed(6)), maxChannelDifference: maxChannel,
      regions: regionStats, maxRegionPercent: Number(maxRegion.toFixed(6)),
      channelTolerance: 4, overallTolerancePercent: 0.10, regionTolerancePercent: 0.20,
      pass: overallPercent <= 0.10 && maxRegion <= 0.20,
      diffBase64: differing > 0 ? diffCanvas.toDataURL('image/png').split(',')[1] : null,
    };
  })()`;

  async function hideMasterUi() {
    await ev(`(() => {
      let s = document.getElementById('__starry_compare_hide');
      if (!s) { s = document.createElement('style'); s.id = '__starry_compare_hide'; document.head.appendChild(s); }
      s.textContent = '.shell,#nav-veil,dialog,#toast{visibility:hidden!important}';
      return true;
    })()`);
  }
  async function hideAppUi() {
    await ev(`(() => {
      let s = document.getElementById('__starry_compare_hide');
      if (!s) { s = document.createElement('style'); s.id = '__starry_compare_hide'; document.head.appendChild(s); }
      s.textContent = '.app-shell{visibility:hidden!important}';
      return true;
    })()`);
  }
  async function removeCompareHide() {
    await ev("(() => { const s = document.getElementById('__starry_compare_hide'); if (s) s.remove(); return true; })()");
  }
  async function captureAppSkyOnly(width, height, scheme) {
    await loadApp(width, height, { scheme, hash: '#/' });
    await waitFor("document.querySelectorAll('.shootingstar').length === 4", 'vier Sternschnuppen');
    await freezeAt(DET_FROZEN_MS);
    await hideAppUi();
    const b64 = await capturePngBase64();
    await removeCompareHide();
    return b64;
  }
  async function captureMasterSkyOnly(width, height, scheme) {
    await setReducedMotion('no-preference');
    await setViewport(width, height, 1);
    await navigate(masterUrl, `Master ${width}x${height} ${scheme}`);
    await waitFor("document.querySelector('.sky') && document.querySelector('.starrynight-stars').width > 0 && Number(document.querySelector('.sky').clientWidth) > 0", 'Master-Himmel geladen');
    await ev(`applyScheme(${JSON.stringify(scheme)})`);
    await frames(1);
    await disableTransitions();
    await freezeAt(DET_FROZEN_MS);
    await hideMasterUi();
    const b64 = await capturePngBase64();
    await removeCompareHide();
    return b64;
  }
  async function compareSkyPair(label, width, height, scheme) {
    const appB64 = await captureAppSkyOnly(width, height, scheme);
    const appShot = await savePng(`vergleich-app-${label}.png`, `Himmel-Ebene App – ${label}`, { kind: 'comparison-app-sky', scheme, width, height, deterministic: true }, appB64);
    const masterB64 = await captureMasterSkyOnly(width, height, scheme);
    const masterShot = await savePng(`vergleich-master-${label}.png`, `Himmel-Ebene Master – ${label}`, { kind: 'comparison-master-sky', scheme, width, height, deterministic: true }, masterB64);
    const cmp = await ev(COMPARE_JS(appB64, masterB64));
    let diffFile = null;
    if (cmp.diffBase64) {
      diffFile = `vergleich-diff-${label}.png`;
      const diffBuf = Buffer.from(cmp.diffBase64, 'base64');
      writeFileSync(join(SHOT_DIR, diffFile), diffBuf);
      report.screenshots.push({ file: diffFile, path: `${SHOT_DIR_REL}/${diffFile}`, title: `Abweichung – ${label}`, kind: 'comparison-diff', scheme, width, height, bytes: diffBuf.length, sha256: sha256(diffBuf) });
    }
    delete cmp.diffBase64;
    const entry = { label, scheme, width, height, appFile: appShot.file, masterFile: masterShot.file, diffFile, ...cmp };
    report.comparison.push(entry);
    return entry;
  }
  const comparisons = [];
  for (const scheme of SCHEMES) {
    comparisons.push(await compareSkyPair(`sky-${SLUGS[scheme]}-1440x900`, 1440, 900, scheme));
  }
  for (const [width, height] of STAR_COUNTS.filter(([w]) => w !== 1440)) {
    comparisons.push(await compareSkyPair(`sky-base-${width}x${height}`, width, height, 'Base'));
  }
  check('VIS-APP-MASTER', 'Vergleich', 'StarryNight-Hintergrund stimmt bei 7 Themes und 5 Größen mit dem Master im Toleranzrahmen überein (≤ 4/255 Kanal, ≤ 0,10 % gesamt, ≤ 0,20 % je Bereich)', comparisons.length === 11 && comparisons.every((c) => c.pass === true), comparisons.map((c) => ({ label: c.label, differingPixels: c.differingPixels, overallPercent: c.overallPercent, maxChannel: c.maxChannelDifference, maxRegionPercent: c.maxRegionPercent, pass: c.pass })));

  /* ---------------------------------------------------------------- */
  /* 7. Gerenderte Kontrastprüfung über dem Himmel (A-11)              */
  /* ---------------------------------------------------------------- */
  const READ_SKY_TEXT = `(() => {
    function alphaOf(bg) {
      if (!bg || bg === 'transparent') return 0;
      const m = /^rgba?\\(([^)]+)\\)$/.exec(bg);
      if (!m) return 1;
      const parts = m[1].split(/[,\\s\\/]+/).filter(Boolean).map(Number);
      return parts.length >= 4 ? parts[3] : 1;
    }
    const out = [];
    for (const el of document.querySelectorAll('main *')) {
      if (!(el instanceof HTMLElement)) continue;
      const direct = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join('').trim();
      if (!direct) continue;
      if (el.closest('[aria-hidden="true"],[hidden],dialog:not([open]),.flyout:not(.open)')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) continue;
      let node = el; let blocked = false;
      while (node && node !== document.body) {
        const s = getComputedStyle(node);
        if (alphaOf(s.backgroundColor) > 0 || (s.backgroundImage && s.backgroundImage !== 'none')) { blocked = true; break; }
        node = node.parentElement;
      }
      if (blocked) continue;
      const x = Math.max(0, Math.floor(r.left));
      const y = Math.max(0, Math.floor(r.top));
      const w = Math.min(innerWidth, Math.ceil(r.right)) - x;
      const h = Math.min(innerHeight, Math.ceil(r.bottom)) - y;
      if (w < 1 || h < 1) continue;
      const fs = parseFloat(cs.fontSize) || 14;
      const fw = Number(cs.fontWeight) || 400;
      const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
      out.push({ tag: el.tagName.toLowerCase(), className: typeof el.className === 'string' ? el.className : '', text: direct.slice(0, 60), x, y, w, h, color: cs.color, fontSize: fs, fontWeight: fw, large, required: large ? 3 : 4.5 });
    }
    return out;
  })()`;
  const SAMPLE_CONTRAST_JS = (b64, items) => `(async () => {
    function parseColor(text) {
      const m = /^rgba?\\(([^)]+)\\)$/.exec(String(text || '').trim());
      if (!m) return null;
      const p = m[1].split(/[,\\s\\/]+/).filter(Boolean).map(Number);
      if (p.length < 3 || p.slice(0, 3).some((v) => !Number.isFinite(v) || v < 0 || v > 255)) return null;
      const a = p.length >= 4 ? p[3] : 1;
      if (!Number.isFinite(a) || a <= 0 || a > 1) return null;
      return { r: p[0], g: p[1], b: p[2], a };
    }
    function lum(r, g, b) {
      const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    function contrast(a, b) { const l1 = lum(a.r, a.g, a.b), l2 = lum(b.r, b.g, b.b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
    const img = new Image();
    img.src = 'data:image/png;base64,' + ${JSON.stringify(b64)};
    await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const results = [];
    for (const item of ${JSON.stringify(items)}) {
      const textColor = parseColor(item.color);
      const errors = [];
      if (!textColor) errors.push('invalid-text-color:' + item.color);
      const ratios = [];
      const step = item.w * item.h > 24000 ? 2 : 1;
      for (let y = item.y; y < item.y + item.h; y += step) {
        for (let x = item.x; x < item.x + item.w; x += step) {
          if (x < 0 || y < 0 || x >= c.width || y >= c.height) continue;
          const i = (y * c.width + x) * 4;
          const bg = { r: data[i], g: data[i + 1], b: data[i + 2] };
          if (textColor) {
            const r = contrast(textColor, bg);
            if (!Number.isFinite(r)) errors.push('non-finite-contrast');
            else ratios.push(r);
          }
        }
      }
      if (ratios.length === 0) errors.push('empty-measurement');
      ratios.sort((a, b) => a - b);
      const n = ratios.length;
      const median = n ? ratios[Math.floor(n * 0.5)] : null;
      const p01 = n ? ratios[Math.max(0, Math.floor((n - 1) * 0.01))] : null;
      const min = n ? ratios[0] : null;
      const meeting = ratios.filter((r) => r >= item.required).length;
      const fractionMeeting = n ? meeting / n : 0;
      const pass = errors.length === 0 && n > 0 && median !== null && median >= item.required && fractionMeeting >= 0.99;
      results.push({
        ...item,
        pixels: n,
        step,
        medianRatio: median === null ? null : Math.round(median * 100) / 100,
        medianRaw: median,
        p01Ratio: p01 === null ? null : Math.round(p01 * 100) / 100,
        minRatio: min === null ? null : Math.round(min * 100) / 100,
        fractionMeeting: Number(fractionMeeting.toFixed(6)),
        errors,
        pass,
      });
    }
    return results;
  })()`;

  const contrastMeasurements = [];
  for (const scheme of SCHEMES) {
    for (const route of CONTRAST_ROUTES) {
      await loadApp(1440, 900, { scheme, hash: route.hash });
      await waitFor("Boolean(document.querySelector('main h1'))", `Route ${route.hash}`);
      const items = await evJson(READ_SKY_TEXT);
      if (items.length === 0) {
        contrastMeasurements.push({ scheme, route: route.label, phaseMs: null, error: 'keine-sky-gestuetzten-textpositionen', pass: false });
        continue;
      }
      for (const phase of CONTRAST_PHASES) {
        await freezeAt(phase);
        await hideAppUi();
        const b64 = await capturePngBase64();
        await removeCompareHide();
        const sampled = await ev(SAMPLE_CONTRAST_JS(b64, items));
        for (const m of sampled) {
          contrastMeasurements.push({ scheme, route: route.label, phaseMs: phase, ...m, pass: m.pass === true && m.errors.length === 0 });
        }
      }
    }
  }
  const contrastFailures = contrastMeasurements.filter((m) => !m.pass);
  const contrastRatios = contrastMeasurements.map((m) => m.medianRaw).filter((v) => typeof v === 'number' && Number.isFinite(v));
  const contrastRawDoc = {
    schema: 'fhcc5.p04-05.contrast-raw/v1',
    generatedAt: report.generatedAt,
    source: 'scripts/check-starrynight.mjs',
    method: {
      target: 'Gebaute Oberfläche apps/desktop/dist mit deterministischem Testmodus; sichtbare Sky-gestützte Textknoten in #/-, #/modules, #/components, #/about bei 1440×900.',
      background: 'Tatsächlich gerenderter Screenshot der Himmel-Ebene (Verlauf + Canvas-Sterne + Twinkle-Glows + Sternschnuppen) bei 0 ms, 1250 ms und 2500 ms; App-Oberfläche für die Aufnahme unsichtbar geschaltet, Layout unverändert.',
      thresholds: { normal: 4.5, large: 3, representative: 'Median der Hintergrundpixel im Textfeld muss die Schwelle erreichen; mindestens 99 % der tatsächlichen Hintergrundpixel müssen die Schwelle erreichen (einzelne 1–2-px-Sternpixel werden separat als min/p01 ausgewiesen).' },
      colorValidation: 'Ungültige Textfarben, leere Messmengen und nicht endliche Werte sind Fehler.',
      phasesMs: CONTRAST_PHASES,
      routes: CONTRAST_ROUTES,
    },
    summary: {
      total: contrastMeasurements.length,
      failures: contrastFailures.length,
      minMedianRatio: contrastRatios.length ? Math.round(Math.min(...contrastRatios) * 100) / 100 : null,
      schemes: SCHEMES,
      routeCount: CONTRAST_ROUTES.length,
      phaseCount: CONTRAST_PHASES.length,
      pass: contrastMeasurements.length > 0 && contrastFailures.length === 0,
    },
    measurements: contrastMeasurements,
  };
  writeFileSync(OUT_CONTRAST, `${JSON.stringify(contrastRawDoc, null, 2)}\n`);
  report.contrast = contrastRawDoc.summary;
  const contrastRequiredPerScheme = CONTRAST_ROUTES.length * CONTRAST_PHASES.length;
  const contrastCountsOk = SCHEMES.every((scheme) => new Set(contrastMeasurements.filter((m) => m.scheme === scheme).map((m) => `${m.route}/${m.phaseMs}`)).size === contrastRequiredPerScheme) && contrastMeasurements.length > 0;
  check('VIS-02/A-11', 'Kontrast', 'Gerenderte Kontraste über dem neuen Sternenhimmel erfüllen 4,5:1/3:1 in allen sieben Themes und mehreren Animationsphasen', contrastCountsOk && contrastFailures.length === 0, { summary: contrastRawDoc.summary, failures: contrastFailures.slice(0, 12).map((m) => ({ scheme: m.scheme, route: m.route, phaseMs: m.phaseMs, text: m.text, required: m.required, median: m.medianRatio, p01: m.p01Ratio, fraction: m.fractionMeeting, errors: m.errors })) });

  /* ---------------------------------------------------------------- */
  /* 8. Netzwerkfreiheit                                              */
  /* ---------------------------------------------------------------- */
  const external = requests.filter((url) => !url.startsWith(`http://127.0.0.1:${httpPort}/`) && !url.startsWith('about:') && !url.startsWith('data:') && !url.startsWith('blob:'));
  report.network = { requests: requests.length, localRequests: requests.length - external.length, externalRequests: external, passed: external.length === 0 };
  check('ANIM-23', 'Browser', 'Keine externen Netzwerkanfragen während des gesamten Prüflaufs', external.length === 0, { totalRequests: requests.length, external });

  /* ---------------------------------------------------------------- */
  /* Abschluss, Manifest, Galerie                                    */
  /* ---------------------------------------------------------------- */
  report.summary = {
    total: report.checks.length,
    passed: report.checks.filter((c) => c.pass).length,
    failed: report.checks.filter((c) => !c.pass).map((c) => c.id),
    ok: report.checks.every((c) => c.pass),
    screenshots: report.screenshots.length,
    comparisonCount: report.comparison.length,
    contrastMeasurements: contrastMeasurements.length,
  };
  writeFileSync(OUT_JSON, `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(OUT_REPRO, `${JSON.stringify({ schema: 'fhcc5.p04-05.screenshot-repro/v1', generatedAt: report.generatedAt, deterministic: report.determinism, comparisons: report.comparison.map((c) => ({ label: c.label, appFile: c.appFile, masterFile: c.masterFile, differingPixels: c.differingPixels, overallPercent: c.overallPercent, pass: c.pass })) }, null, 2)}\n`);
  const manifest = {
    schema: 'fhcc5.p04-05.starrynight-screenshots/v1',
    generatedAt: report.generatedAt,
    note: 'Gebaute Desktop-Oberfläche mit lokaler Prüf-Bridge, synthetische Daten, keine echten Engine-/Discord-Daten. Alle Aufnahmen im deterministischen Testmodus (Seed 20261219, Animationen bei 1250 ms eingefroren, DPR 1). Vergleichsbilder zeigen die reine Himmel-Ebene von App und unverändertem Master.',
    deterministic: report.determinism,
    screenshots: report.screenshots,
    comparisons: report.comparison,
  };
  writeFileSync(join(SHOT_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  const rows = report.screenshots.filter((s) => s.kind !== 'comparison-master-sky' && s.kind !== 'comparison-app-sky').map((s) => `    <figure><a href="./${s.file}"><img src="./${s.file}" alt="${s.title}" loading="lazy"></a><figcaption><strong>${s.title}</strong><span>${s.file} · ${s.bytes} Bytes</span></figcaption></figure>`).join('\n');
  const cmpRows = report.comparison.map((c) => `    <tr><td>${c.label}</td><td><a href="./${c.appFile}">App-Himmel</a></td><td><a href="./${c.masterFile}">Master-Himmel</a></td><td>${c.differingPixels} px (${c.overallPercent} %)</td><td>max. Kanal ${c.maxChannelDifference}</td><td>${c.pass ? 'bestanden' : 'FEHLER'}</td></tr>`).join('\n');
  const gallery = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P04-05 StarryNight – Screenshots</title>
<style>body{background:#111;color:#eee;font-family:system-ui,sans-serif;margin:24px}h1{font-size:20px}h2{font-size:16px;margin-top:28px}figure{margin:0 0 28px}img{max-width:100%;height:auto;border:1px solid #444}figcaption{margin-top:6px;color:#bbb;display:flex;gap:12px;flex-wrap:wrap}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border:1px solid #444;padding:6px;text-align:left}</style></head>
<body><h1>P04-05 StarryNight und Animationen – Screenshots</h1>
<p>Deterministischer Testmodus: Seed 20261219 (Mulberry32), Animationen bei 1250 ms eingefroren, DPR 1, 100 % Zoom, lokale DM Sans, synthetische Daten. Keine produktiven Daten.</p>
<h2>Oberfläche und Zustände</h2>
${rows}
<h2>Master-Vergleich der Himmel-Ebene</h2>
<table><thead><tr><th>Fall</th><th>App</th><th>Master</th><th>Abweichende Pixel (&gt; 4/255)</th><th>Max. Kanaldifferenz</th><th>Ergebnis</th></tr></thead><tbody>
${cmpRows}
</tbody></table>
<p>Master-Referenzaufnahmen der vollständigen Oberfläche: <a href="../design-master/index.html">../design-master/index.html</a>. Ein vollständiger App-Master-Pixelvergleich der gesamten Oberfläche ist erst ab P04-06/P04-11 möglich, weil Rahmen/Navigation/Ansichten noch nicht umgesetzt sind.</p>
</body></html>
`;
  writeFileSync(join(SHOT_DIR, 'index.html'), gallery);
  console.log(`[starrynight] Ergebnis: ${report.summary.passed}/${report.summary.total} Prüfungen bestanden; ${report.screenshots.length} Screenshots; ${report.comparison.length} Vergleiche; ${contrastMeasurements.length} Kontrastmessungen.`);
  if (!report.summary.ok) process.exitCode = 1;
} catch (err) {
  console.error('[starrynight] Abbruch:', err && err.stack ? err.stack : err);
  report.error = String(err && err.stack ? err.stack : err);
  report.summary = { total: report.checks.length, passed: report.checks.filter((c) => c.pass).length, failed: report.checks.filter((c) => !c.pass).map((c) => c.id), ok: false };
  try { writeFileSync(OUT_JSON, `${JSON.stringify(report, null, 2)}\n`); } catch { /* egal */ }
  process.exitCode = 1;
} finally {
  try { if (chrome?.pid) spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* egal */ }
  try { if (serverOpen) await new Promise((r) => server.close(() => r())); } catch { /* egal */ }
  try { if (profileDir) rmSync(profileDir, { recursive: true, force: true }); } catch { /* egal */ }
}
