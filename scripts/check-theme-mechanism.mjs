#!/usr/bin/env node
/**
 * P04-03 – automatisierte Prüfung der Theme-Mechanik der Desktop-Oberfläche.
 *
 * 1. Statische Prüfungen: Design-Master unverändert, App nutzt das Token-Paket,
 *    keine zweite Theme-Ablage (kein localStorage), keine hartcodierten Farben
 *    in apps/desktop/src/styles.css, Schemas vom Token-Paket und Vertrag gedeckt.
 * 2. Browser-Prüfung (Chrome Headless/CDP) der gebauten Oberfläche
 *    (apps/desktop/dist) mit lokaler Prüf-Bridge:
 *    - alle 7 Schemes über das Design-Auswahlfeld, CSS-Spiegelung data-fh-scheme,
 *      364 Scheme-Variablen + --fh-label-scrim im gerenderten Dokument exakt
 *      gegen reports/phase-04/design-tokens.json,
 *    - tatsächliche Panel-Hintergrundfarbe und geladene Schrift DM Sans,
 *    - Bewegungsmechanik (data-motion, aria-pressed, Persistenz im Speicher),
 *    - prefers-reduced-motion (Vorrang, Schalter deaktiviert),
 *    - Einstellungsseite nutzt denselben gespeicherten Stand,
 *    - keine externen Netzwerkanfragen, keine Browserfehler,
 *    - 7 Theme-Screenshots + 1 Einstellungs-Screenshot + Offline- und
 *      Ladeanzeige (je 1440×900).
 *
 * Ausgabe:
 *   reports/phase-04/theme-mechanik-checks.json
 *   reports/screenshots/theme-mechanik/*.png, manifest.json, index.html
 *
 * Aufruf: node scripts/check-theme-mechanism.mjs
 */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer as createNetServer } from 'node:net';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeCssColor } from './lib/design-token-color.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const MASTER_SHA256 = '44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d';
const TOKENS = JSON.parse(readFileSync(join(ROOT, 'reports/phase-04/design-tokens.json'), 'utf8'));
const DIST = join(ROOT, 'apps/desktop/dist');
const OUT_JSON = join(ROOT, 'reports/phase-04/theme-mechanik-checks.json');
const SHOT_DIR_REL = 'reports/screenshots/theme-mechanik';
const SHOT_DIR = join(ROOT, SHOT_DIR_REL);
const SCHEMES = ['Base', 'Cotton-candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise'];
const SLUGS = { Base: 'base', 'Cotton-candy': 'cotton-candy', Forest: 'forest', Galaxy: 'galaxy', Orange: 'orange', Sky: 'sky', Sunrise: 'sunrise' };
const SCREEN = { width: 1440, height: 900 };

const report = {
  schema: 'fhcc5.p04-03.theme-mechanism-checks/v1',
  generatedAt: new Date().toISOString(),
  master: { path: MASTER_REL, expectedSha256: MASTER_SHA256, actualSha256: null, unchanged: false },
  checks: [],
  results: {},
  screenshotDir: SHOT_DIR_REL,
  limitations: [
    'Browser-Prüfung nutzt die gebaute Oberfläche mit einer lokalen Prüf-Bridge anstelle der Rust-Tauri-Brücke.',
    'Die echte Tauri-/WebView2-Anwendung und die Engine-Prozess-Persistenz werden durch Vitest-/Node-Tests geprüft, nicht durch diese Browser-Prüfung.',
    'VIS-02/ACC-07 an späteren App-Positionen und VIS-01..VIS-08 auf Komponenten-/App-Ebene bleiben verpflichtend offen.',
  ],
};

function check(id, area, title, pass, details) {
  report.checks.push({ id, area, title, pass: Boolean(pass), details });
}

// ---------- 1. Statische Prüfungen ----------
const masterHash = createHash('sha256').update(readFileSync(join(ROOT, MASTER_REL))).digest('hex');
report.master.actualSha256 = masterHash;
report.master.unchanged = masterHash === MASTER_SHA256;
check('THEME-STAT-01', 'Statik', 'Design-Master unverändert (SHA-256)', report.master.unchanged, { sha256: masterHash });

const mainTsx = readFileSync(join(ROOT, 'apps/desktop/src/main.tsx'), 'utf8');
const stylesCss = readFileSync(join(ROOT, 'apps/desktop/src/styles.css'), 'utf8');
const themeProvider = readFileSync(join(ROOT, 'apps/desktop/src/state/ThemeProvider.tsx'), 'utf8');
const themeControl = readFileSync(join(ROOT, 'apps/desktop/src/components/ThemeControl.tsx'), 'utf8');
const settingsPage = readFileSync(join(ROOT, 'apps/desktop/src/pages/SettingsPage.tsx'), 'utf8');
const contractSrc = readFileSync(join(ROOT, 'packages/contracts/src/api.ts'), 'utf8');

const tokenImport = mainTsx.includes("import '@fhcc5/design-tokens/tokens.css';");
const tokenKeys = [...TOKENS.schemes.spiceKeys.map((k) => `--spice-${k}`), ...TOKENS.schemes.fhKeys.map((k) => `--fh-${k}`)];
const cssWithoutComments = stylesCss.replace(/\/\*[\s\S]*?\*\//g, '');
const hardcodedHex = [...cssWithoutComments.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
const hardcodedRgb = [...cssWithoutComments.matchAll(/\brgba?\(/g)].map((m) => m[0]);
check('THEME-STAT-02', 'Statik', 'Desktop bindet das Token-Paket ein und nutzt keine hartcodierten Farben', tokenImport && hardcodedHex.length === 0 && hardcodedRgb.length === 0, { tokenImport, hardcodedHex, hardcodedRgb });
check('THEME-STAT-03', 'Statik', 'Token-Paket, Vertrag und App decken exakt 7 Schemes ab', TOKENS.schemes.names.length === 7 && SCHEMES.every((s) => TOKENS.schemes.names.includes(s)) && SCHEMES.every((s) => contractSrc.includes(`'${s}'`)), { tokenSchemes: TOKENS.schemes.names, contractSchemes: SCHEMES });

const srcFiles = [];
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'test' || entry.name.endsWith('.test.ts') || entry.name.endsWith('.test.tsx')) continue;
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(entry.name)) srcFiles.push(p);
  }
})(join(ROOT, 'apps/desktop/src'));
const storageHits = srcFiles.filter((f) => /\blocalStorage\b|\bsessionStorage\b/.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''))).map((f) => f.slice(ROOT.length + 1).replace(/\\/g, '/'));
const singleWritePath = themeProvider.includes('saveValues') && themeControl.includes('useTheme') && settingsPage.includes('useTheme') && !settingsPage.includes('api.saveConfig');
check('THEME-STAT-04', 'Statik', 'Keine parallele Ablage; Einstellungen und Kopfleiste nutzen dieselbe Konfigurationsschicht', storageHits.length === 0 && singleWritePath, { storageHits, singleWritePath });
check('THEME-STAT-05', 'Statik', 'Bewegung wird über data-motion und prefers-reduced-motion gesteuert', themeProvider.includes("root.dataset.motion = effectiveMotion ? 'on' : 'off'") && themeProvider.includes('prefers-reduced-motion: reduce') && stylesCss.includes('html[data-motion="off"]') && stylesCss.includes('prefers-reduced-motion: reduce'), { attr: true, reducedMotion: true });

// ---------- 2. Browser-Prüfung ----------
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const distRoot = resolve(DIST);
const server = createServer((req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    let file = normalize(join(distRoot, pathname));
    if (!file.startsWith(distRoot)) { res.writeHead(403); res.end('forbidden'); return; }
    if (!existsSync(file) || !statSync(file).isFile()) file = join(distRoot, 'index.html');
    res.writeHead(200, { 'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': statSync(file).size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    createReadStream(file).pipe(res);
  } catch { res.writeHead(500); res.end('error'); }
});

if (!existsSync(join(DIST, 'index.html'))) throw new Error('apps/desktop/dist fehlt. Zuerst npm run build -w @fhcc5/desktop ausführen.');
if (!existsSync(SHOT_DIR)) mkdirSync(SHOT_DIR, { recursive: true });

const browserResults = { schemes: [], screenshots: [], motion: {}, reducedMotion: {}, settings: {}, network: {}, consoleErrors: [] };
const browserChecks = {};
let chrome = null;
let ws = null;
let profileDir = null;
try {
  const chromePath = findChrome();
  if (!chromePath) throw new Error('Chrome/Chromium nicht gefunden. CHROME_PATH setzen.');
  report.browser = { chrome: chromePath };
  const debugPort = await freePort();
  profileDir = mkdtempSync(join(tmpdir(), 'fhcc5-theme-'));
  chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profileDir}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
  let version;
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(`http://127.0.0.1:${debugPort}/json/version`); if (r.ok) { version = await r.json(); break; } } catch { /* warten */ }
    await sleep(150);
  }
  if (!version) throw new Error('Chrome DevTools nicht erreichbar.');
  report.browser.browser = version.Browser || '';
  ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let msgId = 1;
  const pending = new Map();
  const requests = [];
  let pageSession = null;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); return; }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') browserResults.consoleErrors.push({ type: 'console.error', text: m.params.args.map((a) => a.value ?? a.description ?? '').join(' ') });
    if (m.method === 'Runtime.exceptionThrown') browserResults.consoleErrors.push({ type: 'exception', text: m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text });
    if (m.method === 'Network.requestWillBeSent' && (!pageSession || m.sessionId === pageSession)) requests.push(m.params.request.url);
  };
  const send = (method, params = {}, sessionId) => { const i = msgId++; ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); return new Promise((res, rej) => pending.set(i, { res, rej })); };
  const target = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  pageSession = sessionId;
  const S = (method, params) => send(method, params, sessionId);
  await S('Page.enable'); await S('Runtime.enable'); await S('DOM.enable'); await S('Network.enable');
  await S('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(join(ROOT, 'scripts/lib/theme-check-bridge.js'), 'utf8') });
  await S('Emulation.setDeviceMetricsOverride', { width: SCREEN.width, height: SCREEN.height, deviceScaleFactor: 1, mobile: false });
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  const ev = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  async function waitFor(expression, label, timeoutMs = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (await ev(expression)) return true;
      await sleep(60);
    }
    throw new Error(`Zeitüberschreitung: ${label}`);
  }
  async function shot(file) {
    const r = await S('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const buf = Buffer.from(r.data, 'base64');
    writeFileSync(join(SHOT_DIR, file), buf);
    return buf;
  }

  const httpPort = await new Promise((res, rej) => { server.once('error', rej); server.listen(0, '127.0.0.1', () => res(server.address().port)); });
  const appUrl = `http://127.0.0.1:${httpPort}/`;
  await S('Page.navigate', { url: appUrl });
  await waitFor("Boolean(document.querySelector('#theme')) && !document.querySelector('#theme').disabled && Boolean(document.querySelector('.app-header')) && Boolean(document.querySelector('h1'))", 'App geladen');
  await ev('document.fonts.ready.then(() => true)');
  await sleep(200);

  const tokenVars = [...tokenKeys, '--fh-label-scrim'];
  const readState = `(() => {
    const root = document.documentElement;
    const cs = getComputedStyle(root);
    const vars = {};
    for (const v of ${JSON.stringify(tokenVars)}) vars[v] = cs.getPropertyValue(v).trim();
    const header = document.querySelector('.app-header');
    const panel = document.querySelector('.panel');
    const select = document.querySelector('#theme');
    const toggle = document.querySelector('#motion-toggle');
    const cssVar = (el, name) => getComputedStyle(el).getPropertyValue(name).trim();
    return {
      scheme: root.dataset.fhScheme,
      motion: root.dataset.motion,
      vars,
      headerBg: header ? getComputedStyle(header).backgroundColor : null,
      headerBgExpectedRaw: header ? cssVar(header, '--fh-panel') : null,
      panelBg: panel ? getComputedStyle(panel).backgroundColor : null,
      panelBgExpectedRaw: panel ? cssVar(panel, '--fh-panel') : null,
      bodyColor: getComputedStyle(document.body).color,
      selectValue: select ? select.value : null,
      selectDisabled: select ? select.disabled : null,
      optionValues: select ? Array.from(select.options).map((o) => o.value) : [],
      optionLabels: select ? Array.from(select.options).map((o) => o.textContent) : [],
      toggleText: toggle ? toggle.textContent.trim() : null,
      togglePressed: toggle ? toggle.getAttribute('aria-pressed') : null,
      toggleDisabled: toggle ? toggle.disabled : null,
      toggleTitle: toggle ? toggle.getAttribute('title') : null,
      heading: document.querySelector('h1') ? document.querySelector('h1').textContent : null,
      fontRegularLoaded: document.fonts.check('400 14px DM'),
      fontBoldLoaded: document.fonts.check('700 14px DM'),
      fontStatus: document.fonts.status,
      bodyFont: getComputedStyle(document.body).fontFamily,
    };
  })()`;

  async function chooseScheme(name) {
    await ev(`(() => { const s = document.getElementById('theme'); const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; setter.call(s, ${JSON.stringify(name)}); s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await waitFor(`document.documentElement.dataset.fhScheme === ${JSON.stringify(name)} && document.getElementById('theme') && !document.getElementById('theme').disabled && document.getElementById('theme').value === ${JSON.stringify(name)}`, `Scheme ${name}`);
  }

  const scrim = TOKENS.contextualTokens.find((c) => c.name === '--fh-label-scrim');
  for (const scheme of SCHEMES) {
    await chooseScheme(scheme);
    const state = await ev(readState);
    const expectedScrim = scrim.overrides.some((o) => o.schemes.includes(scheme)) ? scrim.overrides[0].value : scrim.default.value;
    const varMismatches = [];
    for (const key of TOKENS.schemes.spiceKeys) {
      const name = `--spice-${key}`;
      const exp = normalizeCssColor(TOKENS.schemes.spice[scheme][key]);
      const act = normalizeCssColor(state.vars[name]);
      if (!exp.ok || !act.ok || exp.normalized !== act.normalized) varMismatches.push({ name, expected: TOKENS.schemes.spice[scheme][key], actual: state.vars[name] });
    }
    for (const key of TOKENS.schemes.fhKeys) {
      const name = `--fh-${key}`;
      const exp = normalizeCssColor(TOKENS.schemes.fh[scheme][key]);
      const act = normalizeCssColor(state.vars[name]);
      if (!exp.ok || !act.ok || exp.normalized !== act.normalized) varMismatches.push({ name, expected: TOKENS.schemes.fh[scheme][key], actual: state.vars[name] });
    }
    const scrimExpected = normalizeCssColor(expectedScrim);
    const scrimActual = normalizeCssColor(state.vars['--fh-label-scrim']);
    const scrimOk = scrimExpected.ok && scrimActual.ok && scrimExpected.normalized === scrimActual.normalized;
    const headerExpected = normalizeCssColor(TOKENS.schemes.fh[scheme].panel);
    const headerActual = normalizeCssColor(state.headerBg || '');
    const headerOk = headerExpected.ok && headerActual.ok && headerExpected.normalized === headerActual.normalized;
    const panelExpected = normalizeCssColor(state.panelBgExpectedRaw || '');
    const panelActual = normalizeCssColor(state.panelBg || '');
    const panelBgOk = panelExpected.ok && panelActual.ok && panelExpected.normalized === panelActual.normalized;
    const entry = {
      scheme,
      state,
      variablesChecked: TOKENS.schemes.spiceKeys.length + TOKENS.schemes.fhKeys.length,
      varMismatches,
      scrim: { expected: expectedScrim, actual: state.vars['--fh-label-scrim'], ok: scrimOk },
      headerBg: { actual: state.headerBg, expectedToken: TOKENS.schemes.fh[scheme].panel, ok: headerOk },
      panelBgOk,
      ok: state.scheme === scheme && varMismatches.length === 0 && scrimOk && headerOk && panelBgOk && state.selectValue === scheme && !state.selectDisabled,
    };
    browserResults.schemes.push(entry);
    const file = `${SLUGS[scheme]}.png`;
    const buf = await shot(file);
    browserResults.screenshots.push({ scheme, file: `${SHOT_DIR_REL}/${file}`, width: SCREEN.width, height: SCREEN.height, bytes: buf.length, sha256: createHash('sha256').update(buf).digest('hex') });
  }
  browserChecks.sevenSchemes = browserResults.schemes.length === 7 && browserResults.schemes.every((s) => s.ok);
  browserChecks.sevenSchemeVariables = browserResults.schemes.every((s) => s.variablesChecked === 52 && s.varMismatches.length === 0);
  browserChecks.scrim = browserResults.schemes.every((s) => s.scrim.ok);
  browserChecks.actualPanelColors = browserResults.schemes.every((s) => s.headerBg.ok && s.panelBgOk);
  browserChecks.fontLoaded = browserResults.schemes.every((s) => s.state.fontRegularLoaded && s.state.fontBoldLoaded && s.state.fontStatus === 'loaded' && /\bDM\b/.test(s.state.bodyFont));
  browserChecks.sevenOptions = browserResults.schemes.every((s) => JSON.stringify(s.state.optionValues) === JSON.stringify(SCHEMES) && JSON.stringify(s.state.optionLabels) === JSON.stringify(['Base', 'Cotton Candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise']));
  report.results.browserStatic = browserChecks;

  // Bewegungsmechanik: aus -> an, jeweils bestätigt gespeichert.
  const beforeToggle = await ev('window.__FHCC_THEME_CHECK__.saveCalls.length');
  await ev("document.getElementById('motion-toggle').click()");
  await waitFor("document.documentElement.dataset.motion === 'off' && !document.getElementById('motion-toggle').disabled && document.getElementById('motion-toggle').getAttribute('aria-pressed') === 'false'", 'Animation aus');
  const motionOff = await ev(readState);
  const callsAfterOff = await ev('window.__FHCC_THEME_CHECK__.saveCalls.slice()');
  await ev("document.getElementById('motion-toggle').click()");
  await waitFor("document.documentElement.dataset.motion === 'on' && !document.getElementById('motion-toggle').disabled && document.getElementById('motion-toggle').getAttribute('aria-pressed') === 'true'", 'Animation an');
  const motionOn = await ev(readState);
  const callsAfterOn = await ev('window.__FHCC_THEME_CHECK__.saveCalls.slice()');
  const toggleOffSaved = callsAfterOff.length === beforeToggle + 1 && callsAfterOff.at(-1).motion === false;
  const toggleOnSaved = callsAfterOn.length === beforeToggle + 2 && callsAfterOn.at(-1).motion === true;
  browserResults.motion = {
    beforeSaveCalls: beforeToggle,
    off: { motion: motionOff.motion, text: motionOff.toggleText, pressed: motionOff.togglePressed, saved: callsAfterOff.at(-1) },
    on: { motion: motionOn.motion, text: motionOn.toggleText, pressed: motionOn.togglePressed, saved: callsAfterOn.at(-1) },
    toggleOffSaved,
    toggleOnSaved,
    revisionContinuity: callsAfterOn.every((c, i) => i === 0 ? c.expectedRevision === 0 : c.expectedRevision === callsAfterOn[i - 1].revision),
  };
  browserChecks.motion = motionOff.motion === 'off' && motionOff.toggleText === 'Animation aus' && motionOff.togglePressed === 'false' && motionOn.motion === 'on' && motionOn.toggleText === 'Animation an' && motionOn.togglePressed === 'true' && toggleOffSaved && toggleOnSaved && browserResults.motion.revisionContinuity;

  // prefers-reduced-motion: Systemeinstellung hat Vorrang, Schalter deaktiviert.
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await waitFor("document.documentElement.dataset.motion === 'off' && document.getElementById('motion-toggle').disabled && document.getElementById('motion-toggle').getAttribute('title') === 'Systemeinstellung: reduzierte Bewegung'", 'reduzierte Bewegung');
  const reduced = await ev(readState);
  const savesBeforeClick = await ev('window.__FHCC_THEME_CHECK__.saveCalls.length');
  await ev("document.getElementById('motion-toggle').click()");
  await sleep(150);
  const savesAfterClick = await ev('window.__FHCC_THEME_CHECK__.saveCalls.length');
  const reducedNote = await ev("document.body.textContent.includes('Systemeinstellung: reduzierte Bewegung')");
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await waitFor("document.documentElement.dataset.motion === 'on' && !document.getElementById('motion-toggle').disabled", 'reduzierte Bewegung beendet');
  browserResults.reducedMotion = {
    motion: reduced.motion,
    toggleDisabled: reduced.toggleDisabled,
    toggleTitle: reduced.toggleTitle,
    toggleText: reduced.toggleText,
    pressed: reduced.togglePressed,
    noteVisible: reducedNote,
    savesBeforeClick,
    savesAfterClick,
    noSaveWhileReduced: savesBeforeClick === savesAfterClick,
    restoredMotionOn: (await ev('document.documentElement.dataset.motion')) === 'on',
  };
  browserChecks.reducedMotion = browserResults.reducedMotion.motion === 'off' && reduced.toggleDisabled && reduced.toggleTitle === 'Systemeinstellung: reduzierte Bewegung' && reduced.togglePressed === 'false' && reducedNote && browserResults.reducedMotion.noSaveWhileReduced && browserResults.reducedMotion.restoredMotionOn;

  // Einstellungsseite: derselbe gespeicherte Stand (Scheme Forest), Screenshot.
  await chooseScheme('Forest');
  await ev("Array.from(document.querySelectorAll('a')).find((a) => a.textContent.trim() === 'Einstellungen').click()");
  await waitFor("document.querySelector('h2#saved-state-title') && Array.from(document.querySelectorAll('dd')).some((d) => d.textContent === 'Forest')", 'Einstellungsseite gespiegelt');
  const settingsState = await ev(`(() => {
    const dts = Array.from(document.querySelectorAll('.kv dt')).map((d) => d.textContent);
    const dds = Array.from(document.querySelectorAll('.kv dd')).map((d) => d.textContent);
    const pairs = {};
    dts.forEach((k, i) => { pairs[k] = dds[i]; });
    const select = document.getElementById('theme');
    return { pairs, schemeAttr: document.documentElement.dataset.fhScheme, selectValue: select ? select.value : null, heading: document.querySelector('h1') ? document.querySelector('h1').textContent : null };
  })()`);
  const settingsBuf = await shot('einstellungen-forest.png');
  browserResults.settings = settingsState;
  browserResults.screenshots.push({ scheme: 'Forest (Einstellungsseite)', file: `${SHOT_DIR_REL}/einstellungen-forest.png`, width: SCREEN.width, height: SCREEN.height, bytes: settingsBuf.length, sha256: createHash('sha256').update(settingsBuf).digest('hex') });
  browserChecks.settingsSynced = settingsState.heading === 'Einstellungen der Test-Engine' && settingsState.schemeAttr === 'Forest' && settingsState.selectValue === 'Forest' && settingsState.pairs['Design'] === 'Forest' && settingsState.pairs['Animation'] === 'an';

  // F3-NK-02 / F3-AUD-04: visuelle Sichtprüfung der Offline- und Ladeanzeige.
  await ev("Array.from(document.querySelectorAll('a')).find((a) => a.textContent.trim() === 'Systemzustand').click()");
  await waitFor("Boolean(document.querySelector('h1')) && document.querySelector('h1').textContent === 'Systemzustand'", 'Systemzustand');
  const controlState = `(() => {
    const select = document.getElementById('theme');
    const toggle = document.getElementById('motion-toggle');
    return {
      scheme: document.documentElement.dataset.fhScheme,
      notes: Array.from(document.querySelectorAll('.theme-note')).map((n) => n.textContent.trim()),
      selectDisabled: select ? select.disabled : null,
      selectValue: select ? select.value : null,
      toggleDisabled: toggle ? toggle.disabled : null,
      toggleText: toggle ? toggle.textContent.trim() : null,
    };
  })()`;
  await ev('window.__FHCC_THEME_CHECK__.setOnline(false); true');
  await waitFor("Array.from(document.querySelectorAll('.theme-note')).some((n) => n.textContent.includes('Zuletzt bestätigtes Design – derzeit nicht überprüfbar')) && document.getElementById('theme').disabled && document.getElementById('motion-toggle').disabled", 'Offline-Anzeige', 12000);
  const offlineState = await ev(controlState);
  const offlineBuf = await shot('offline.png');
  browserResults.offline = offlineState;
  browserResults.screenshots.push({ scheme: 'Forest (Offline-Anzeige)', file: `${SHOT_DIR_REL}/offline.png`, width: SCREEN.width, height: SCREEN.height, bytes: offlineBuf.length, sha256: createHash('sha256').update(offlineBuf).digest('hex') });

  await ev('(() => { const c = window.__FHCC_THEME_CHECK__; c.holdConfig = true; c.setOnline(true); c.restartInstance(); return true; })()');
  await waitFor("Array.from(document.querySelectorAll('.theme-note')).some((n) => n.textContent.includes('Konfiguration wird überprüft – Speichern gesperrt')) && document.getElementById('theme').disabled && document.getElementById('motion-toggle').disabled", 'Ladeanzeige', 12000);
  const loadingState = await ev(controlState);
  const loadingBuf = await shot('loading.png');
  browserResults.loading = loadingState;
  browserResults.screenshots.push({ scheme: 'Forest (Ladeanzeige/Neuvalidierung)', file: `${SHOT_DIR_REL}/loading.png`, width: SCREEN.width, height: SCREEN.height, bytes: loadingBuf.length, sha256: createHash('sha256').update(loadingBuf).digest('hex') });
  const offlineOk = offlineState.scheme === 'Forest' && offlineState.selectDisabled && offlineState.toggleDisabled && offlineState.notes.some((n) => n.includes('Zuletzt bestätigtes Design – derzeit nicht überprüfbar') && n.includes('Speichern gesperrt'));
  const loadingOk = loadingState.scheme === 'Forest' && loadingState.selectDisabled && loadingState.toggleDisabled && loadingState.notes.some((n) => n.includes('Konfiguration wird überprüft – Speichern gesperrt'));
  browserResults.offlineLoading = { offline: offlineState, loading: loadingState, offlineOk, loadingOk };
  browserChecks.offlineLoading = offlineOk && loadingOk;

  // Netzwerk: nur lokale App-Ressourcen (kein externer Host).
  const external = requests.filter((u) => !u.startsWith(`http://127.0.0.1:${httpPort}/`) && !u.startsWith('data:') && !u.startsWith('blob:') && u !== 'about:blank');
  browserResults.network = { requestCount: requests.length, hosts: [...new Set(requests.map((u) => { try { return new URL(u).host; } catch { return u; } }))], external };
  browserChecks.noExternalRequests = external.length === 0;
  browserChecks.noBrowserErrors = browserResults.consoleErrors.length === 0;
} catch (err) {
  browserChecks.error = err instanceof Error ? err.message : String(err);
} finally {
  try { if (ws) ws.close(); } catch { /* egal */ }
  try { if (chrome) chrome.kill(); } catch { /* egal */ }
  try { await new Promise((res) => server.close(res)); } catch { /* egal */ }
  try { if (profileDir) rmSync(profileDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* egal */ }
}

report.results.browser = browserResults;
report.results.browserChecks = browserChecks;
check('THEME-BR-01', 'Browser', 'Alle 7 Schemes über Design-Auswahlfeld, CSS-Spiegelung und Token-Werte (364 Variablen + Scrim)', Boolean(browserChecks.sevenSchemes && browserChecks.sevenSchemeVariables && browserChecks.scrim && browserChecks.sevenOptions), { schemes: browserResults.schemes.map((s) => ({ scheme: s.scheme, variablesChecked: s.variablesChecked, mismatches: s.varMismatches.length, scrimOk: s.scrim.ok, ok: s.ok })) });
check('THEME-BR-02', 'Browser', 'Tatsächliche Oberfläche nutzt Theme-Farben und die geladene Schrift DM (DM Sans)', Boolean(browserChecks.actualPanelColors && browserChecks.fontLoaded), { actualPanelColors: browserChecks.actualPanelColors, fontLoaded: browserChecks.fontLoaded });
check('THEME-BR-03', 'Browser', 'Bewegungsschalter speichert an/aus über die zentrale Konfiguration und setzt data-motion', Boolean(browserChecks.motion), browserResults.motion);
check('THEME-BR-04', 'Browser', 'prefers-reduced-motion hat Vorrang; Schalter deaktiviert, keine Speicherung', Boolean(browserChecks.reducedMotion), browserResults.reducedMotion);
check('THEME-BR-05', 'Browser', 'Einstellungsseite zeigt denselben gespeicherten Design-/Animationsstand', Boolean(browserChecks.settingsSynced), browserResults.settings);
check('THEME-BR-06', 'Browser', 'Keine externen Netzwerkanfragen und keine Browserfehler im Prüflauf', Boolean(browserChecks.noExternalRequests && browserChecks.noBrowserErrors), { network: browserResults.network, consoleErrors: browserResults.consoleErrors });
check('THEME-BR-07', 'Browser', 'Screenshots (7 Themes + Einstellungen + Offline + Laden) erzeugt', false, browserResults.screenshots.map((s) => ({ scheme: s.scheme, file: s.file, bytes: s.bytes, sha256: s.sha256 })));
check('THEME-BR-08', 'Browser', 'Offline- und Ladeanzeige sichtbar; Designsteuerung und Speichern gesperrt', Boolean(browserChecks.offlineLoading), browserResults.offlineLoading ?? null);

// Manifest + Galerie für die Prüfeinsicht.
writeFileSync(join(SHOT_DIR, 'manifest.json'), `${JSON.stringify({ schema: 'fhcc5.p04-03.theme-screenshots/v1', generatedAt: report.generatedAt, viewport: SCREEN, note: 'Gebaute Desktop-Oberfläche mit lokaler Prüf-Bridge; keine echten Engine-/Discord-Daten.', shots: browserResults.screenshots }, null, 2)}\n`);
const galleryRows = browserResults.screenshots.map((s) => `    <figure><img src="${s.file.split('/').pop()}" alt="${s.scheme}" width="${s.width}" height="${s.height}"><figcaption>${s.scheme} · ${s.file.split('/').pop()}</figcaption></figure>`).join('\n');
writeFileSync(join(SHOT_DIR, 'index.html'), `<!doctype html>\n<html lang="de"><head><meta charset="utf-8"><title>P04-03 Theme-Mechanik – Screenshots</title><style>body{background:#111;color:#eee;font-family:system-ui,sans-serif;margin:24px}h1{font-size:20px}figure{margin:0 0 28px}img{max-width:100%;height:auto;border:1px solid #444}figcaption{margin-top:6px;color:#bbb}</style></head><body><h1>P04-03 Theme-Mechanik – Screenshots (1440×900)</h1><p>Gebaute Desktop-Oberfläche mit lokaler Prüf-Bridge, keine echten Engine- oder Discord-Daten.</p>\n${galleryRows}\n</body></html>\n`);

// Screenshot-Check nach Erzeugung der Galerie korrigieren.
const shotCheck = report.checks.find((c) => c.id === 'THEME-BR-07');
shotCheck.pass = browserResults.screenshots.length === 10 && browserResults.screenshots.every((s) => existsSync(join(ROOT, s.file)));
shotCheck.title = 'Screenshots (7 Themes + Einstellungen + Offline + Laden) erzeugt';

report.summary = {
  total: report.checks.length,
  passed: report.checks.filter((c) => c.pass).length,
  failed: report.checks.filter((c) => !c.pass).map((c) => c.id),
  ok: report.checks.every((c) => c.pass),
};
writeFileSync(OUT_JSON, `${JSON.stringify(report, null, 2)}\n`);
console.log(`P04-03 Theme-Mechanik: ${report.summary.passed}/${report.summary.total} Prüfungen bestanden`);
for (const c of report.checks) console.log(`  ${c.pass ? 'OK ' : 'FEHLER'} ${c.id} – ${c.title}`);
console.log(`  Screenshots: ${browserResults.screenshots.length} in ${SHOT_DIR_REL}`);
if (!report.summary.ok) process.exitCode = 1;
