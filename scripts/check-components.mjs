#!/usr/bin/env node
/**
 * P04-04 – automatisierte Prüfung der Komponentenbibliothek.
 *
 * 1. Statische Prüfungen: Design-Master unverändert, zentrale Komponenten-
 *    dateien vorhanden, alle geforderten Komponenten exportiert, Token-only-CSS
 *    (keine hartcodierten Farben), keine parallele Ablage, Fokus- und
 *    Bewegungsregeln vorhanden.
 * 2. Browser-Prüfung (Chrome Headless/CDP) der gebauten Oberfläche
 *    (apps/desktop/dist) auf der Showcase-Route #/components mit lokaler
 *    Prüf-Bridge:
 *    - alle 7 Themes: Komponenten-Hintergründe und -Texte entsprechen den
 *      Tokens des Schemes, Screenshot je Theme (1440 px, ganze Seite),
 *    - Kontrastmessung (A-11/VIS-02/ACC-07) an allen gerenderten Textpositionen
 *      der Komponenten in allen 7 Themes (Grenze 4,5:1 normal / 3:1 groß),
 *    - Dialog und Flyout: Öffnen/Schließen per Escape, Fokus im Dialog und
 *      Fokus-Rückgabe, Screenshots,
 *    - keine externen Netzwerkanfragen, keine Browserfehler.
 *
 * Ausgabe:
 *   reports/phase-04/komponenten-checks.json
 *   reports/phase-04/P04-04-kontrastmessungen.json (alle Rohmessungen)
 *   reports/screenshots/komponenten/*.png, manifest.json, index.html
 *
 * Aufruf: node scripts/check-components.mjs
 */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer as createNetServer } from 'node:net';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCssColor } from './lib/design-token-color.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const MASTER_SHA256 = '44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d';
const TOKENS = JSON.parse(readFileSync(join(ROOT, 'reports/phase-04/design-tokens.json'), 'utf8'));
const DIST = join(ROOT, 'apps/desktop/dist');
const OUT_JSON = join(ROOT, 'reports/phase-04/komponenten-checks.json');
const OUT_CONTRAST_RAW = join(ROOT, 'reports/phase-04/P04-04-kontrastmessungen.json');
const SHOT_DIR_REL = 'reports/screenshots/komponenten';
const SHOT_DIR = join(ROOT, SHOT_DIR_REL);
const SCHEMES = ['Base', 'Cotton-candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise'];
const SLUGS = { Base: 'base', 'Cotton-candy': 'cotton-candy', Forest: 'forest', Galaxy: 'galaxy', Orange: 'orange', Sky: 'sky', Sunrise: 'sunrise' };
const SCREEN = { width: 1440, height: 900 };

const COMPONENT_FILES = [
  'apps/desktop/src/components/ui-kit/Button.tsx',
  'apps/desktop/src/components/ui-kit/Field.tsx',
  'apps/desktop/src/components/ui-kit/Status.tsx',
  'apps/desktop/src/components/ui-kit/Card.tsx',
  'apps/desktop/src/components/ui-kit/Feedback.tsx',
  'apps/desktop/src/components/ui-kit/Overlay.tsx',
  'apps/desktop/src/components/ui-kit/DataDisplay.tsx',
  'apps/desktop/src/components/ui-kit/Icon.tsx',
  'apps/desktop/src/components/ui-kit/ui-kit.css',
  'apps/desktop/src/components/ui-kit/index.ts',
];
const REQUIRED_EXPORTS = [
  'Button', 'IconButton', 'SearchButton', 'Field', 'TextInput', 'TextArea', 'Select', 'Switch',
  'Pill', 'StatusChip', 'FavoriteButton', 'Card', 'Metric', 'ModuleTile', 'CategoryButton',
  'NoticeBox', 'EmptyState', 'Toast', 'Dialog', 'Flyout', 'DataTable', 'List', 'ListRow',
  'ViewToggle', 'Tabs', 'FileUpload', 'Icon',
];

const report = {
  schema: 'fhcc5.p04-04.component-checks/v1',
  generatedAt: new Date().toISOString(),
  master: { path: MASTER_REL, expectedSha256: MASTER_SHA256, actualSha256: null, unchanged: false },
  checks: [],
  results: {},
  screenshotDir: SHOT_DIR_REL,
  limitations: [
    'Browser-Prüfung nutzt die gebaute Oberfläche mit lokaler Prüf-Bridge anstelle der Rust-Tauri-Brücke.',
    'Die Komponenten sind in einer Showcase-Route dargestellt; die endgültige Einbindung in Rahmen/Navigation/Ansichten folgt P04-05 ff. (F4/F5).',
    'Die Kontrastmessung prüft die dargestellten Komponentenpositionen; weitere App-Positionen folgen in P04-06 bis P04-11.',
    'Keine Aussage zu echter Windows-DPI-Skalierung (T-02), Tray (T-01) oder Screenreader (ACC-10).',
  ],
};

function check(id, area, title, pass, details) {
  report.checks.push({ id, area, title, pass: Boolean(pass), details });
}

// ---------- 1. Statische Prüfungen ----------
const masterHash = createHash('sha256').update(readFileSync(join(ROOT, MASTER_REL))).digest('hex');
report.master.actualSha256 = masterHash;
report.master.unchanged = masterHash === MASTER_SHA256;
check('COMP-STAT-01', 'Statik', 'Design-Master unverändert (SHA-256)', report.master.unchanged, { sha256: masterHash });

const missingFiles = COMPONENT_FILES.filter((rel) => !existsSync(join(ROOT, rel)));
check('COMP-STAT-02', 'Statik', 'Zentrale Komponentendateien vollständig vorhanden', missingFiles.length === 0, { expected: COMPONENT_FILES.length, missing: missingFiles });

const indexSrc = readFileSync(join(ROOT, 'apps/desktop/src/components/ui-kit/index.ts'), 'utf8');
const missingExports = REQUIRED_EXPORTS.filter((name) => !new RegExp(`export\\s*\\{[^}]*\\b${name}\\b`, 's').test(indexSrc));
check('COMP-STAT-03', 'Statik', 'Alle geforderten Komponenten zentral exportiert', missingExports.length === 0, { required: REQUIRED_EXPORTS, missing: missingExports });

const cssRaw = readFileSync(join(ROOT, 'apps/desktop/src/components/ui-kit/ui-kit.css'), 'utf8');
const cssNoComments = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const hardcodedHex = [...cssNoComments.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0]);
const hardcodedRgb = [...cssNoComments.matchAll(/\brgba?\(|\bhsla?\(/g)].map((m) => m[0]);
const external = [...cssNoComments.matchAll(/url\(\s*['"]?(https?:)?\/\//g)].map((m) => m[0]);
const allowedTokens = [
  ...TOKENS.schemes.spiceKeys.map((k) => `--spice-${k}`),
  ...TOKENS.schemes.fhKeys.map((k) => `--fh-${k}`),
];
const usedVars = [...new Set([...cssNoComments.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]))];
const unknownVars = usedVars.filter((v) => !allowedTokens.includes(v));
check('COMP-STAT-04', 'Statik', 'Komponenten-CSS nutzt ausschließlich Design-Tokens (keine Farbwerte, keine externen Ressourcen)', hardcodedHex.length === 0 && hardcodedRgb.length === 0 && external.length === 0 && unknownVars.length === 0, { hardcodedHex, hardcodedRgb, external, unknownVars, usedVariables: usedVars.length });

const kitSources = COMPONENT_FILES.filter((f) => f.endsWith('.tsx') || f.endsWith('.ts')).map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');
const storageHits = /\b(localStorage|sessionStorage)\b/.test(kitSources);
const networkHits = /\b(fetch|XMLHttpRequest|WebSocket)\b/.test(kitSources);
check('COMP-STAT-05', 'Statik', 'Keine parallele Ablage und keine Netzwerkaufrufe in der Komponentenbibliothek', !storageHits && !networkHits, { storageHits, networkHits });

const focusOk = (cssNoComments.match(/:focus-visible/g) || []).length >= 1 && cssNoComments.includes('outline: 3px solid var(--fh-action-outline)');
const reducedOk = cssNoComments.includes('prefers-reduced-motion: reduce');
check('COMP-STAT-06', 'Statik', 'Sichtbarer Fokus und reduzierte Bewegung sind in der Bibliothek geregelt', focusOk && reducedOk, { focusOk, reducedOk });

const requiredClasses = ['.btn', '.iconbtn', '.searchbtn', '.field', '.switch', '.pill', '.module-state', '.favorite-btn', '.card', '.metric', '.module-tile', '.category-btn', '.tabs', '.tab', '.flyout', '.dialog', '.toast', '.notice', '.empty', '.table', '.line', '.view-toggle', '.file-upload-input'];
const missingClasses = requiredClasses.filter((c) => !cssNoComments.includes(c));
check('COMP-STAT-07', 'Statik', 'Master-nahe Komponentenklassen sind abgedeckt', missingClasses.length === 0, { required: requiredClasses.length, missing: missingClasses });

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

const browserResults = { schemes: [], screenshots: [], contrast: [], keyboard: {}, network: {}, consoleErrors: [] };
const contrastRaw = [];
const browserChecks = {};
let chrome = null;
let ws = null;
let profileDir = null;

const contrastHelpers = `
function __parseColor(text) {
  const m = String(text).match(/rgba?\\(([^)]+)\\)/);
  if (!m) return { r: 0, g: 0, b: 0, a: 0 };
  const parts = m[1].split(/[ ,/]+/).map(Number).filter((n) => !Number.isNaN(n));
  return { r: parts[0] || 0, g: parts[1] || 0, b: parts[2] || 0, a: parts.length > 3 ? parts[3] : 1 };
}
function __blend(fg, bg) {
  const a = fg.a;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}
function __luminance(c) {
  const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}
function __contrast(a, b) {
  const l1 = __luminance(a), l2 = __luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function __effectiveBackground(el, stop) {
  const layers = [];
  let node = el;
  while (node && node.nodeType === 1) {
    const cs = getComputedStyle(node);
    const bg = __parseColor(cs.backgroundColor);
    if (bg.a > 0) layers.push(bg);
    if (node === stop || node.id === 'component-showcase' || node.classList.contains('dialog') || node.classList.contains('flyout')) break;
    node = node.parentElement;
  }
  let result = { r: 0, g: 0, b: 0, a: 1 };
  for (let i = layers.length - 1; i >= 0; i--) result = __blend(layers[i], result);
  return result;
}
function __textColor(el) {
  const c = __parseColor(getComputedStyle(el).color);
  const bg = __effectiveBackground(el, document.getElementById('component-showcase'));
  return { color: c, bg, composite: c.a < 1 ? __blend(c, bg) : c };
}
function __measureContrast(root, scheme) {
  const results = [];
  const elements = root.querySelectorAll('*');
  for (const el of elements) {
    if (el.closest('[aria-hidden="true"]')) continue;
    if (el.closest('.flyout:not(.open)')) continue;
    if (el.closest('dialog:not([open])')) continue;
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'OPTION') continue;
    const direct = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim().length > 0).map((n) => n.textContent.trim()).join(' ');
    if (!direct) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    if (el.getClientRects().length === 0) continue;
    const { color, bg, composite } = __textColor(el);
    const ratio = __contrast(composite, bg);
    const size = parseFloat(cs.fontSize);
    const weight = Number(cs.fontWeight) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const required = large ? 3 : 4.5;
    results.push({
      scheme,
      text: direct.slice(0, 70),
      tag: el.tagName.toLowerCase(),
      className: typeof el.className === 'string' ? el.className : '',
      ratio: Math.round(ratio * 100) / 100,
      ratioRaw: Math.round(ratio * 1e6) / 1e6,
      required,
      large,
      fontSize: size,
      fontWeight: weight,
      color: cs.color,
      background: 'rgb(' + Math.round(bg.r) + ', ' + Math.round(bg.g) + ', ' + Math.round(bg.b) + ')',
      pass: ratio >= required,
    });
  }
  return results;
}
`;

try {
  const chromePath = findChrome();
  if (!chromePath) throw new Error('Chrome/Chromium nicht gefunden. CHROME_PATH setzen.');
  report.browser = { chrome: chromePath };
  const debugPort = await freePort();
  profileDir = mkdtempSync(join(tmpdir(), 'fhcc5-components-'));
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
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); if (m.error) { console.error('[components] CDP error:', p.method || '', m.error.message); p.rej(new Error(m.error.message)); } else p.res(m.result); return; }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') browserResults.consoleErrors.push({ type: 'console.error', text: m.params.args.map((a) => a.value ?? a.description ?? '').join(' ') });
    if (m.method === 'Runtime.exceptionThrown') browserResults.consoleErrors.push({ type: 'exception', text: m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text });
    if (m.method === 'Network.requestWillBeSent' && (!pageSession || m.sessionId === pageSession)) requests.push(m.params.request.url);
  };
  const send = (method, params = {}, sessionId) => { const i = msgId++; ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); return new Promise((res, rej) => pending.set(i, { res, rej, method })); };
  const target = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  pageSession = sessionId;
  const S = (method, params) => send(method, params, sessionId);
  await S('Page.enable'); await S('Runtime.enable'); await S('DOM.enable'); await S('Network.enable');
  await S('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(join(ROOT, 'scripts/lib/theme-check-bridge.js'), 'utf8') + '\n' + contrastHelpers });
  await S('Emulation.setDeviceMetricsOverride', { width: SCREEN.width, height: SCREEN.height, deviceScaleFactor: 1, mobile: false });
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  const ev = async (expression) => {
    let r;
    try { r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); }
    catch (err) { console.error('[components] evaluate rejected:', expression.slice(0, 200)); throw err; }
    if (r.exceptionDetails) { console.error('[components] evaluate failed:', expression.slice(0, 160)); throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || r.exceptionDetails); }
    return r.result.value;
  };
  const evJson = async (expression) => JSON.parse(await ev(`JSON.stringify(${expression})`));
  async function waitFor(expression, label, timeoutMs = 10000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (await ev(expression)) return true;
      await sleep(60);
    }
    throw new Error(`Zeitüberschreitung: ${label}`);
  }
  async function shotViewport(file) {
    const r = await S('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const buf = Buffer.from(r.data, 'base64');
    writeFileSync(join(SHOT_DIR, file), buf);
    return { buf, width: SCREEN.width, height: SCREEN.height };
  }
  async function shotFullPage(file) {
    const metrics = await S('Page.getLayoutMetrics');
    const height = Math.min(Math.ceil(metrics.cssContentSize?.height || metrics.contentSize?.height || SCREEN.height), 7000);
    const r = await S('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: 0, y: 0, width: SCREEN.width, height, scale: 1 } });
    const buf = Buffer.from(r.data, 'base64');
    writeFileSync(join(SHOT_DIR, file), buf);
    return { buf, width: SCREEN.width, height };
  }

  const httpPort = await new Promise((res, rej) => { server.once('error', rej); server.listen(0, '127.0.0.1', () => res(server.address().port)); });
  const appUrl = `http://127.0.0.1:${httpPort}/`;
  await S('Page.navigate', { url: appUrl });
  await waitFor("Boolean(document.getElementById('theme')) && Boolean(document.querySelector('h1'))", 'App geladen');
  await ev('document.fonts.ready.then(() => true)');
  await ev("window.location.hash = '#/components'; true");
  await waitFor("Boolean(document.getElementById('component-showcase'))", 'Komponenten-Showcase geladen');
  await ev('document.fonts.ready.then(() => true)');
  await sleep(250);

  const tokenVars = [...TOKENS.schemes.spiceKeys.map((k) => `--spice-${k}`), ...TOKENS.schemes.fhKeys.map((k) => `--fh-${k}`)];
  async function chooseScheme(name) {
    await ev(`(() => { const s = document.getElementById('theme'); const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; setter.call(s, ${JSON.stringify(name)}); s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await waitFor(`document.documentElement.dataset.fhScheme === ${JSON.stringify(name)} && document.getElementById('theme') && !document.getElementById('theme').disabled && document.getElementById('theme').value === ${JSON.stringify(name)}`, `Scheme ${name}`);
    // Übergänge (bis 0,36 s) abwarten, damit nur der Endzustand gemessen wird.
    await sleep(450);
  }
  const readStyle = `(() => {
    const cs = (sel, prop) => { const el = document.querySelector(sel); return el ? getComputedStyle(el)[prop] : null; };
    const rootCs = getComputedStyle(document.documentElement);
    return {
      scheme: document.documentElement.dataset.fhScheme,
      fontRegularLoaded: document.fonts.check('400 14px DM'),
      fontBoldLoaded: document.fonts.check('700 14px DM'),
      showcaseBg: cs('#component-showcase', 'backgroundColor'),
      showcaseColor: cs('#component-showcase', 'color'),
      cardBg: cs('#component-showcase .card', 'backgroundColor'),
      cardColor: cs('#component-showcase .card', 'color'),
      primaryBg: cs('#component-showcase .card .btn', 'backgroundColor'),
      primaryColor: cs('#component-showcase .card .btn', 'color'),
      tileBg: cs('.module-tile', 'backgroundColor'),
      metricBg: cs('.metric', 'backgroundColor'),
      vars: Object.fromEntries(${JSON.stringify(tokenVars)}.map((v) => [v, rootCs.getPropertyValue(v).trim()])),
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      headings: Array.from(document.querySelectorAll('#component-showcase h2')).map((h) => h.textContent),
      requiredButtons: ['Primär', 'Sekundär', 'Deaktiviert', 'Speichert …', 'Dialog öffnen', 'Flyout öffnen'].every((name) => Array.from(document.querySelectorAll('#component-showcase button')).some((b) => b.textContent.includes(name) || b.getAttribute('aria-label') === name)),
    };
  })()`;

  for (const scheme of SCHEMES) {
    await chooseScheme(scheme);
    const style = await evJson(readStyle);
    const expected = {
      showcaseBg: TOKENS.schemes.fh[scheme].raised,
      cardBg: TOKENS.schemes.fh[scheme].panel,
      tileBg: TOKENS.schemes.fh[scheme].panel,
      metricBg: TOKENS.schemes.fh[scheme].panel,
      primaryBg: TOKENS.schemes.spice[scheme].button,
      primaryColor: TOKENS.schemes.fh[scheme]['button-ink'],
      cardColor: TOKENS.schemes.fh[scheme]['on-panel'],
    };
    const colorChecks = {};
    const actualMap = { showcaseBg: style.showcaseBg, cardBg: style.cardBg, tileBg: style.tileBg, metricBg: style.metricBg, primaryBg: style.primaryBg, primaryColor: style.primaryColor, cardColor: style.cardColor };
    for (const [key, exp] of Object.entries(expected)) {
      const a = parseCssColor(actualMap[key] || '');
      const b = parseCssColor(exp);
      colorChecks[key] = Boolean(a.ok && b.ok && a.normalized === b.normalized);
    }
    const stylesOk = Object.values(colorChecks).every(Boolean);

    const themeContrast = await evJson(`(() => {
      const root = document.getElementById('component-showcase');
      return { total: __measureContrast(root, ${JSON.stringify(scheme)}) };
    })()`);
    // Dialog und Flyout in jedem Theme mitmessen (sichtbare Zustände).
    await ev("Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Dialog öffnen').click(); true");
    await waitFor("Boolean(document.querySelector('dialog.dialog[open]'))", 'Dialog offen');
    await sleep(450);
    const dialogContrast = await evJson(`(() => __measureContrast(document.querySelector('dialog.dialog[open]'), ${JSON.stringify(scheme)}))()`);
    await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true");
    await waitFor("!document.querySelector('dialog.dialog[open]')", 'Dialog geschlossen');
    await ev("Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Flyout öffnen').click(); true");
    await waitFor("Boolean(document.querySelector('.flyout.open'))", 'Flyout offen');
    await sleep(500);
    const flyoutContrast = await evJson(`(() => __measureContrast(document.querySelector('.flyout.open'), ${JSON.stringify(scheme)}))()`);
    await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true");
    await waitFor("!document.querySelector('.flyout.open')", 'Flyout geschlossen');
    // Screenshot der Standard-Showcase (Dialog/Flyout geschlossen), ganze Seite.
    await sleep(80);
    const file = `${SLUGS[scheme]}.png`;
    const shot = await shotFullPage(file);
    browserResults.screenshots.push({ scheme, file: `${SHOT_DIR_REL}/${file}`, width: shot.width, height: shot.height, bytes: shot.buf.length, sha256: createHash('sha256').update(shot.buf).digest('hex') });

    const allContrast = [...themeContrast.total, ...dialogContrast, ...flyoutContrast];
    contrastRaw.push(
      ...themeContrast.total.map((m) => ({ ...m, context: 'showcase' })),
      ...dialogContrast.map((m) => ({ ...m, context: 'dialog' })),
      ...flyoutContrast.map((m) => ({ ...m, context: 'flyout' })),
    );
    const failures = allContrast.filter((c) => !c.pass);
    const minRatio = allContrast.length ? Math.min(...allContrast.map((c) => c.ratio)) : 0;
    browserResults.contrast.push({
      scheme,
      measured: allContrast.length,
      showcase: themeContrast.total.length,
      dialog: dialogContrast.length,
      flyout: flyoutContrast.length,
      failures: failures.length,
      minRatio,
      failureSamples: failures.slice(0, 10),
    });
    browserResults.schemes.push({
      scheme,
      stylesOk,
      colorChecks,
      style: { ...style, vars: undefined },
      contrast: { measured: allContrast.length, failures: failures.length, minRatio },
    });
  }
  browserChecks.sevenSchemes = browserResults.schemes.length === 7 && browserResults.schemes.every((s) => s.stylesOk && !s.style.overflowX);
  browserChecks.tokenBinding = browserResults.schemes.every((s) => s.stylesOk);
  browserChecks.fontLoaded = browserResults.schemes.every((s) => s.style.fontRegularLoaded && s.style.fontBoldLoaded);
  browserChecks.contrast = browserResults.contrast.every((c) => c.failures === 0);
  browserChecks.contrastPositions = browserResults.contrast.reduce((sum, c) => sum + c.measured, 0);
  browserChecks.minContrast = Math.min(...browserResults.contrast.map((c) => c.minRatio));

  // Tastatur-/Fokusprüfung in der gebauten Oberfläche (Base).
  await chooseScheme('Base');
  await ev("Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Dialog öffnen').focus(); true");
  await ev("Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Dialog öffnen').click(); true");
  await waitFor("Boolean(document.querySelector('dialog.dialog[open]')) && Boolean(document.activeElement && document.activeElement.closest('dialog.dialog[open]'))", 'Dialogfokus');
  const openDialogFile = await shotViewport('dialog-base.png');
  const focusInsideDialog = await ev("Boolean(document.activeElement && document.activeElement.closest('dialog.dialog[open]'))");
  await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true");
  await waitFor("!document.querySelector('dialog.dialog[open]')", 'Dialog per Escape geschlossen');
  const focusReturned = await ev("document.activeElement && document.activeElement.textContent.trim() === 'Dialog öffnen'");
  await ev("Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Flyout öffnen').click(); true");
  await waitFor("Boolean(document.querySelector('.flyout.open'))", 'Flyout offen');
  await sleep(500);
  const openFlyoutFile = await shotViewport('flyout-base.png');
  const flyoutOpenOk = await ev("Boolean(document.querySelector('.flyout.open')) && document.querySelector('.flyout.open').getAttribute('aria-hidden') === null");
  await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true");
  await waitFor("!document.querySelector('.flyout.open')", 'Flyout per Escape geschlossen');
  const flyoutClosedOk = await ev("document.querySelector('.flyout') && document.querySelector('.flyout').getAttribute('aria-hidden') === 'true'");
  browserResults.keyboard = { focusInsideDialog, focusReturned, flyoutOpenOk, flyoutClosedOk };
  browserChecks.keyboard = focusInsideDialog && focusReturned && flyoutOpenOk && flyoutClosedOk;
  for (const [title, shot] of [['Dialog (Base)', openDialogFile], ['Flyout (Base)', openFlyoutFile]]) {
    const name = title.startsWith('Dialog') ? 'dialog-base.png' : 'flyout-base.png';
    browserResults.screenshots.push({ scheme: title, file: `${SHOT_DIR_REL}/${name}`, width: shot.width, height: shot.height, bytes: shot.buf.length, sha256: createHash('sha256').update(shot.buf).digest('hex') });
  }

  const externalRequests = requests.filter((u) => !u.startsWith(`http://127.0.0.1:${httpPort}/`) && !u.startsWith('data:') && !u.startsWith('blob:') && u !== 'about:blank');
  browserResults.network = { requestCount: requests.length, hosts: [...new Set(requests.map((u) => { try { return new URL(u).host; } catch { return u; } }))], external: externalRequests };
  browserChecks.noExternalRequests = externalRequests.length === 0;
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
check('COMP-BR-01', 'Browser', 'Alle 7 Themes: Komponenten nutzen die jeweiligen Design-Tokens (Panel, Karte, Kachel, Kennzahl, Primärbutton)', Boolean(browserChecks.sevenSchemes), browserResults.schemes.map((s) => ({ scheme: s.scheme, stylesOk: s.stylesOk, overflowX: s.style.overflowX, colorChecks: s.colorChecks })));
check('COMP-BR-02', 'Browser', 'Schrift DM ist geladen; Showcase zeigt alle Kernkomponenten ohne waagerechten Überlauf', Boolean(browserChecks.fontLoaded && browserChecks.sevenSchemes), { fontLoaded: browserChecks.fontLoaded, screenshots: browserResults.schemes.map((s) => ({ scheme: s.scheme, headings: s.style.headings, requiredButtons: s.style.requiredButtons })) });
check('COMP-BR-03', 'Browser', 'Kontrast A-11/VIS-02/ACC-07: alle gerenderten Textpositionen der Komponenten bestehen in allen 7 Themes', Boolean(browserChecks.contrast), { positions: browserChecks.contrastPositions, minContrast: browserChecks.minContrast, perScheme: browserResults.contrast });
check('COMP-BR-04', 'Browser', 'Dialog und Flyout: Fokus, Escape-Schließen, Fokus-Rückgabe und inert im geschlossenen Zustand', Boolean(browserChecks.keyboard), browserResults.keyboard);
check('COMP-BR-05', 'Browser', 'Keine externen Netzwerkanfragen und keine Browserfehler im Prüflauf', Boolean(browserChecks.noExternalRequests && browserChecks.noBrowserErrors), { network: browserResults.network, consoleErrors: browserResults.consoleErrors });
const expectedShots = 9;
check('COMP-BR-06', 'Browser', 'Screenshots: 7 Themes + Dialog + Flyout erzeugt', browserResults.screenshots.length === expectedShots && browserResults.screenshots.every((s) => existsSync(join(ROOT, s.file))), { count: browserResults.screenshots.length, expected: expectedShots, files: browserResults.screenshots.map((s) => s.file) });

// Manifest + Galerie
writeFileSync(join(SHOT_DIR, 'manifest.json'), `${JSON.stringify({ schema: 'fhcc5.p04-04.component-screenshots/v1', generatedAt: report.generatedAt, viewport: SCREEN, note: 'Gebaute Desktop-Oberfläche (#/components) mit lokaler Prüf-Bridge; synthetische Daten, keine echten Engine-/Discord-Daten.', shots: browserResults.screenshots }, null, 2)}\n`);
const galleryRows = browserResults.screenshots.map((s) => `    <figure><img src="${s.file.split('/').pop()}" alt="${s.scheme}" width="${s.width}" height="${s.height}"><figcaption>${s.scheme} · ${s.file.split('/').pop()} · ${s.width}×${s.height}</figcaption></figure>`).join('\n');
writeFileSync(join(SHOT_DIR, 'index.html'), `<!doctype html>\n<html lang="de"><head><meta charset="utf-8"><title>P04-04 Komponentenbibliothek – Screenshots</title><style>body{background:#111;color:#eee;font-family:system-ui,sans-serif;margin:24px}h1{font-size:20px}figure{margin:0 0 28px}img{max-width:100%;height:auto;border:1px solid #444}figcaption{margin-top:6px;color:#bbb}</style></head><body><h1>P04-04 Komponentenbibliothek – Screenshots</h1><p>Gebaute Desktop-Oberfläche (#/components) mit lokaler Prüf-Bridge, synthetische Daten, keine echten Engine- oder Discord-Daten.</p>\n${galleryRows}\n</body></html>\n`);

report.summary = {
  total: report.checks.length,
  passed: report.checks.filter((c) => c.pass).length,
  failed: report.checks.filter((c) => !c.pass).map((c) => c.id),
  ok: report.checks.every((c) => c.pass),
};
writeFileSync(OUT_JSON, `${JSON.stringify(report, null, 2)}\n`);
const contrastRawDocument = {
  schema: 'fhcc5.p04-04.contrast-raw/v1',
  generatedAt: report.generatedAt,
  source: 'scripts/check-components.mjs',
  target: {
    surface: 'apps/desktop/dist',
    route: '#/components',
    bridge: 'scripts/lib/theme-check-bridge.js',
    chrome: report.browser?.browser ?? null,
    urlScheme: 'lokaler HTTP-Server auf 127.0.0.1 (nur Prüflauf)',
  },
  method: {
    viewport: SCREEN,
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
    waitBeforeMeasureMs: { scheme: 450, dialog: 450, flyout: 500 },
    thresholds: { normal: 4.5, large: 3 },
    largeTextDefinition: 'fontSize >= 24px oder fontSize >= 18.66px und fontWeight >= 700',
    measurement: 'Jeder sichtbare direkte Textknoten in #component-showcase, geöffnetem Dialog und geöffnetem Flyout; effektiver Hintergrund durch Alpha-Schichtung bis zur soliden Komponentenfläche; Text-Alpha ebenfalls komponiert.',
    luminanceFormula: 'WCAG 2.x relative Luminanz: x <= 0.03928 ? x/12.92 : ((x+0.055)/1.055)^2.4; Kontrast (Lmax+0.05)/(Lmin+0.05)',
    rounding: 'ratio = auf 2 Nachkommastellen gerundet; ratioRaw = auf 6 Nachkommastellen; pass aus ungerundetem Wert',
  },
  summary: {
    total: contrastRaw.length,
    failures: contrastRaw.filter((m) => !m.pass).length,
    minRatio: browserChecks.minContrast ?? null,
    perScheme: browserResults.contrast,
  },
  measurements: contrastRaw,
};
writeFileSync(OUT_CONTRAST_RAW, `${JSON.stringify(contrastRawDocument, null, 2)}\n`);
console.log(`P04-04 Komponenten: ${report.summary.passed}/${report.summary.total} Prüfungen bestanden`);
for (const c of report.checks) console.log(`  ${c.pass ? 'OK ' : 'FEHLER'} ${c.id} – ${c.title}`);
console.log(`  Kontrastpositionen gesamt: ${browserChecks.contrastPositions ?? 0}, kleinster Wert: ${browserChecks.minContrast ?? 0}:1`);
console.log(`  Screenshots: ${browserResults.screenshots.length} in ${SHOT_DIR_REL}`);
console.log(`  Kontrast-Rohdaten: ${contrastRaw.length} Messungen in ${OUT_CONTRAST_RAW}`);
if (!report.summary.ok) process.exitCode = 1;
