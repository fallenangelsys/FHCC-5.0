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
 *    - alle 7 Themes: Tokenbindung, gerenderte Textkontraste in Showcase,
 *      Dialog, Flyout sowie in Hover-, Fokus- und Aktivzuständen,
 *    - strenge Farbnormalisierung nach F2-AUD-01; nicht unterstützte Farben,
 *      Gradients oder fehlende solide Hintergründe sind Prüffehler,
 *    - echte Browserregressionen (Dialog-Modalität/Hintergrundsperre/Fokus,
 *      Flyout-Fokus/Skopierung, Tabs-Aktivierung/ARIA, Tabellenaktionen,
 *      deaktivierte Suche, Bewegung aus),
 *    - deterministische Screenshots (Übergänge/Animationen während der
 *      Aufnahme eingefroren), geschlossene Overlays unsichtbar.
 *
 * Ausgabe:
 *   reports/phase-04/komponenten-checks.json
 *   reports/phase-04/P04-04-kontrastmessungen.json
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
import { validateContrastCompleteness } from './lib/component-check-validation.mjs';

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

// Erwartete Messpositionen je Scheme (Summe je Kontext). Die Prüfung schlägt
// fehl, sobald eine Position, ein Zustand oder ein Theme fehlt.
const EXPECTED_PER_SCHEME = {
  showcase: 162,
  dialog: 5,
  flyout: 13,
  'flyout-hover': 2,
  'flyout-focus': 2,
  hover: 11,
  focus: 11,
  active: 10,
};

const STATE_PROBES = [
  { state: 'hover', label: 'Button primär', selector: '.btn:not(.secondary):not(.text-btn):not(:disabled):not([aria-busy])' },
  { state: 'hover', label: 'Button sekundär', selector: '.btn.secondary:not(:disabled)' },
  { state: 'hover', label: 'Button Text', selector: '.btn.text-btn:not(:disabled)' },
  { state: 'hover', label: 'SearchButton', selector: '.searchbtn:not(:disabled)' },
  { state: 'hover', label: 'CategoryButton', selector: '.category-btn:not(:disabled)' },
  { state: 'hover', label: 'Tab inaktiv', selector: '.tab:not(.active):not(:disabled)' },
  { state: 'hover', label: 'Tab aktiv', selector: '.tab.active:not(:disabled)' },
  { state: 'hover', label: 'Tile öffnen', selector: '.tile-open' },
  { state: 'hover', label: 'ModuleName', selector: '.module-name' },
  { state: 'focus', label: 'Button primär', selector: '.btn:not(.secondary):not(.text-btn):not(:disabled):not([aria-busy])' },
  { state: 'focus', label: 'Button sekundär', selector: '.btn.secondary:not(:disabled)' },
  { state: 'focus', label: 'Button Text', selector: '.btn.text-btn:not(:disabled)' },
  { state: 'focus', label: 'SearchButton', selector: '.searchbtn:not(:disabled)' },
  { state: 'focus', label: 'CategoryButton', selector: '.category-btn:not(:disabled)' },
  { state: 'focus', label: 'Tab inaktiv', selector: '.tab:not(.active):not(:disabled)' },
  { state: 'focus', label: 'Tab aktiv', selector: '.tab.active:not(:disabled)' },
  { state: 'focus', label: 'Tile öffnen', selector: '.tile-open' },
  { state: 'focus', label: 'ModuleName', selector: '.module-name' },
  { state: 'active', label: 'Button primär', selector: '.btn:not(.secondary):not(.text-btn):not(:disabled):not([aria-busy])' },
  { state: 'active', label: 'Button sekundär', selector: '.btn.secondary:not(:disabled)' },
  { state: 'active', label: 'Button Text', selector: '.btn.text-btn:not(:disabled)' },
  { state: 'active', label: 'SearchButton', selector: '.searchbtn:not(:disabled)' },
  { state: 'active', label: 'CategoryButton', selector: '.category-btn:not(:disabled)' },
  { state: 'active', label: 'Tab aktiv', selector: '.tab.active:not(:disabled)' },
  { state: 'active', label: 'Tile öffnen', selector: '.tile-open' },
  { state: 'active', label: 'ModuleName', selector: '.module-name' },
];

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
  schema: 'fhcc5.p04-04.component-checks/v2',
  generatedAt: new Date().toISOString(),
  master: { path: MASTER_REL, expectedSha256: MASTER_SHA256, actualSha256: null, unchanged: false },
  checks: [],
  results: {},
  screenshotDir: SHOT_DIR_REL,
  limitations: [
    'Browser-Prüfung nutzt die gebaute Oberfläche mit lokaler Prüf-Bridge anstelle der Rust-Tauri-Brücke.',
    'Die Komponenten sind in einer Showcase-Route dargestellt; die endgültige Einbindung in Rahmen/Navigation/Ansichten folgt P04-05 ff. (F4/F5).',
    'Die Kontrastmessung prüft die dargestellten Komponentenpositionen inklusive Hover-, Fokus-, Aktiv-, Dialog- und Flyout-Zuständen; weitere App-Positionen folgen in P04-06 bis P04-11.',
    'Hover-, Fokus- und Aktivzustände werden im Browser über erzwungene Pseudozustände (CSS.forcePseudoState) gerendert und gemessen; echte Maus-/Tastaturinteraktionen prüfen zusätzlich die funktionalen Regressionen.',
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
const reducedOk = cssNoComments.includes('prefers-reduced-motion: reduce') && cssNoComments.includes('html[data-motion="off"]');
const searchDisabledOk = /\.searchbtn:disabled\s*\{[^}]*background:\s*var\(--fh-soft\)/s.test(cssNoComments);
check('COMP-STAT-06', 'Statik', 'Sichtbarer Fokus, reduzierte Bewegung und deaktivierte Suche sind in der Bibliothek geregelt', focusOk && reducedOk && searchDisabledOk, { focusOk, reducedOk, searchDisabledOk });

const requiredClasses = ['.btn', '.iconbtn', '.searchbtn', '.field', '.switch', '.pill', '.module-state', '.favorite-btn', '.card', '.metric', '.module-tile', '.category-btn', '.tabs', '.tab', '.flyout', '.dialog', '.toast', '.notice', '.empty', '.table', '.line', '.view-toggle', '.file-upload-input', '.tabpanel'];
const missingClasses = requiredClasses.filter((c) => !cssNoComments.includes(c));
check('COMP-STAT-07', 'Statik', 'Master-nahe Komponentenklassen sind abgedeckt', missingClasses.length === 0, { required: requiredClasses.length, missing: missingClasses });

const scriptSource = readFileSync(fileURLToPath(import.meta.url), 'utf8');
const usesSharedColorParser = scriptSource.includes('parseCssColor.toString()') && !scriptSource.includes(['function', '__parseColor'].join(' '));
check('COMP-STAT-08', 'Statik', 'Browser-Kontrastprüfung verwendet die gemeinsame strenge Farbnormalisierung (F2-AUD-01)', usesSharedColorParser, { usesSharedColorParser });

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

const browserResults = {
  schemes: [],
  screenshots: [],
  contrast: [],
  stateProbes: [],
  keyboard: {},
  regression: {},
  motionOff: {},
  parserSelfTest: {},
  nonText: { switch: [] },
  screenshotsClosedOverlays: [],
  network: {},
  consoleErrors: [],
};
const contrastRaw = [];
const browserChecks = {};
let dialog = {};
let flyout = {};
let tabs = {};
let table = {};
let uploadFocusRing = null;
let searchDisabledDistinct = false;
let finalClosed = null;
let listSemantics = {};
let searchStyles = null;
let allFailures = 0;
let chrome = null;
let ws = null;
let profileDir = null;

const contrastHelpers = `
function __parseStrict(text, errors, role) {
  const parsed = parseCssColor(text);
  if (!parsed.ok) {
    errors.push(role + ':' + parsed.error + ':' + String(text));
    return null;
  }
  return parsed;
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
function __boundaryNode(node) {
  return node && (node.id === 'component-showcase' || node.classList.contains('dialog') || node.classList.contains('flyout'));
}
function __effectiveBackground(el, stop, errors) {
  const chain = [];
  let node = el;
  while (node && node.nodeType === 1) {
    const cs = getComputedStyle(node);
    if (cs.backgroundImage && cs.backgroundImage !== 'none') {
      errors.push('unsupported-background-image:' + node.tagName.toLowerCase() + '.' + String(node.className || '').trim().split(/\\s+/).join('.'));
    }
    const bg = __parseStrict(cs.backgroundColor, errors, 'background');
    const opacity = Number(cs.opacity);
    if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) errors.push('invalid-opacity:' + cs.opacity);
    chain.push({ node, bg, op: Number.isFinite(opacity) ? opacity : 1 });
    if (node === stop || __boundaryNode(node)) break;
    node = node.parentElement;
  }
  const bottom = chain[chain.length - 1];
  if (!bottom || !bottom.bg || bottom.bg.a * bottom.op < 1) errors.push('no-opaque-background');
  let suffix = 1;
  const layers = [];
  for (let i = chain.length - 1; i >= 0; i--) {
    suffix *= chain[i].op;
    if (chain[i].bg && chain[i].bg.a > 0) layers.push({ ...chain[i].bg, a: chain[i].bg.a * suffix });
  }
  let acc = { r: 0, g: 0, b: 0, a: 1 };
  for (const layer of layers) acc = __blend(layer, acc);
  const groupOpacity = chain.reduce((value, item) => value * item.op, 1);
  return { bg: acc, groupOpacity };
}
function __hiddenForText(el, stop) {
  let node = el;
  while (node && node.nodeType === 1) {
    const cs = getComputedStyle(node);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return true;
    if (node === stop || __boundaryNode(node)) break;
    node = node.parentElement;
  }
  return false;
}
function __textColor(el, stop) {
  const errors = [];
  const cs = getComputedStyle(el);
  const color = __parseStrict(cs.color, errors, 'color');
  const { bg, groupOpacity } = __effectiveBackground(el, stop, errors);
  const composite = color ? (color.a * groupOpacity < 1 ? __blend({ ...color, a: color.a * groupOpacity }, bg) : color) : null;
  return { color, bg, composite, errors, groupOpacity };
}
function __measureContrast(root, scheme, context, probe) {
  const results = [];
  const stop = document.getElementById('component-showcase');
  const elements = [root, ...Array.from(root.querySelectorAll('*'))];
  for (const el of elements) {
    if (!el || el.nodeType !== 1) continue;
    if (el !== root && el.closest('[aria-hidden="true"]')) continue;
    if (el.closest('.flyout:not(.open)')) continue;
    if (el.closest('dialog:not([open])')) continue;
    if (el.closest('[hidden]')) continue;
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'OPTION') continue;
    const direct = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim().length > 0).map((n) => n.textContent.trim()).join(' ');
    if (!direct) continue;
    if (__hiddenForText(el, stop)) continue;
    if (el.getClientRects().length === 0) continue;
    const cs = getComputedStyle(el);
    const { color, bg, composite, errors, groupOpacity } = __textColor(el, stop);
    let ratioRaw = null;
    if (composite) {
      const raw = __contrast(composite, bg);
      ratioRaw = Number.isFinite(raw) ? raw : null;
      if (!Number.isFinite(raw)) errors.push('non-finite-ratio');
    }
    const size = parseFloat(cs.fontSize);
    const weight = Number(cs.fontWeight) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const required = large ? 3 : 4.5;
    const ratio = ratioRaw === null ? null : Math.round(ratioRaw * 100) / 100;
    const pass = errors.length === 0 && ratioRaw !== null && ratioRaw >= required;
    results.push({
      scheme,
      context,
      ...(probe ? { probe } : {}),
      text: direct.slice(0, 70),
      tag: el.tagName.toLowerCase(),
      className: typeof el.className === 'string' ? el.className : '',
      ratio,
      ratioRaw: ratioRaw === null ? null : Math.round(ratioRaw * 1e6) / 1e6,
      required,
      large,
      fontSize: size,
      fontWeight: weight,
      color: cs.color,
      background: bg ? 'rgb(' + Math.round(bg.r) + ', ' + Math.round(bg.g) + ', ' + Math.round(bg.b) + ')' : null,
      groupOpacity,
      colorAlpha: color ? color.a : null,
      errors,
      pass,
    });
  }
  return results;
}
function __measureSwitchContrast(selector) {
  const sw = document.querySelector(selector);
  if (!sw) return null;
  const errors = [];
  const cs = getComputedStyle(sw);
  const thumbCs = getComputedStyle(sw, '::after');
  const track = __parseStrict(cs.backgroundColor, errors, 'switch-track');
  const thumb = __parseStrict(thumbCs.backgroundColor, errors, 'switch-thumb');
  if (!track || !thumb) return { ratio: null, ratioRaw: null, pass: false, errors, track: cs.backgroundColor, thumb: thumbCs.backgroundColor };
  let trackColor = { ...track };
  if (trackColor.a < 1) {
    const parent = sw.parentElement;
    const eff = __effectiveBackground(parent, document.getElementById('component-showcase'), errors);
    trackColor = __blend(trackColor, eff.bg);
  }
  let thumbColor = { ...thumb };
  if (thumbColor.a < 1) thumbColor = __blend(thumbColor, trackColor);
  const raw = __contrast(thumbColor, trackColor);
  const finite = Number.isFinite(raw);
  return {
    ratio: finite ? Math.round(raw * 100) / 100 : null,
    ratioRaw: finite ? Math.round(raw * 1e6) / 1e6 : null,
    pass: finite && raw >= 3,
    errors,
    track: cs.backgroundColor,
    thumb: thumbCs.backgroundColor,
  };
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
  await S('Page.enable'); await S('Runtime.enable'); await S('DOM.enable'); await S('Network.enable'); await S('CSS.enable');
  const injectedSource = readFileSync(join(ROOT, 'scripts/lib/theme-check-bridge.js'), 'utf8') + '\n' + parseCssColor.toString() + '\n' + contrastHelpers;
  await S('Page.addScriptToEvaluateOnNewDocument', { source: injectedSource });
  await S('Emulation.setDeviceMetricsOverride', { width: SCREEN.width, height: SCREEN.height, deviceScaleFactor: 1, mobile: false });
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  const ev = async (expression) => {
    let r;
    try { r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); }
    catch (err) { console.error('[components] evaluate rejected:', expression.slice(0, 200)); throw err; }
    if (r.exceptionDetails) { console.error('[components] evaluate failed:', expression.slice(0, 200)); throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || r.exceptionDetails); }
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
  async function setFreeze(enabled) {
    await ev(`(() => {
      const id = '__component-check-freeze';
      let style = document.getElementById(id);
      if (${enabled}) {
        if (!style) { style = document.createElement('style'); style.id = id; style.textContent = '*,*::before,*::after,*::backdrop{transition:none!important;animation:none!important;scroll-behavior:auto!important;}'; document.head.appendChild(style); }
      } else if (style) style.remove();
      return true;
    })()`);
  }
  async function frames(n = 2) {
    await ev(`new Promise((resolve) => { let left = ${n}; const tick = () => { if (--left <= 0) resolve(true); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); })`);
  }
  async function capturePng(file, kind, extra = {}) {
    await frames(2);
    const r = extra.clip
      ? await S('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { ...extra.clip, scale: 1 } })
      : await S('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const buf = Buffer.from(r.data, 'base64');
    writeFileSync(join(SHOT_DIR, file), buf);
    const title = extra.title ?? file;
    browserResults.screenshots.push({
      scheme: title,
      kind,
      file: `${SHOT_DIR_REL}/${file}`,
      width: extra.width ?? SCREEN.width,
      height: extra.height ?? SCREEN.height,
      bytes: buf.length,
      sha256: createHash('sha256').update(buf).digest('hex'),
    });
    return buf;
  }
  async function fullPageClip() {
    await ev('window.scrollTo(0, 0); true');
    await frames(1);
    const metrics = await S('Page.getLayoutMetrics');
    const height = Math.min(Math.ceil(metrics.cssContentSize?.height || metrics.contentSize?.height || SCREEN.height), 7000);
    return { x: 0, y: 0, width: SCREEN.width, height };
  }
  async function cardClip(headingId) {
    return evJson(`(() => {
      const heading = document.getElementById(${JSON.stringify(headingId)});
      const card = heading ? heading.closest('.card') : null;
      if (!card) return null;
      const r = card.getBoundingClientRect();
      const pad = 12;
      return { x: Math.max(0, r.left + window.scrollX - pad), y: Math.max(0, r.top + window.scrollY - pad), width: Math.min(${SCREEN.width}, Math.ceil(r.width + pad * 2)), height: Math.ceil(r.height + pad * 2) };
    })()`);
  }
  async function forcePseudo(selector, classes) {
    const doc = await S('DOM.getDocument', { depth: 1 });
    const found = await S('DOM.querySelector', { nodeId: doc.root.nodeId, selector });
    if (!found.nodeId) return false;
    await S('CSS.forcePseudoState', { nodeId: found.nodeId, forcedPseudoClasses: classes });
    return true;
  }
  async function mouseClickAt(x, y) {
    await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await S('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await S('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await sleep(80);
  }
  async function keyEvent(key, code, vk, options = {}) {
    const text = options.text;
    const modifiers = options.modifiers ?? 0;
    await S('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...(text ? { text } : {}), modifiers });
    await S('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers });
    await sleep(100);
  }
  async function buttonRect(text) {
    return evJson(`(() => {
      const scope = document.getElementById('component-showcase') || document;
      const button = Array.from(scope.querySelectorAll('button')).find((b) => b.textContent.trim() === ${JSON.stringify(text)} || b.getAttribute('aria-label') === ${JSON.stringify(text)});
      if (!button) return null;
      button.scrollIntoView({ block: 'center', inline: 'center' });
      const r = button.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
  }
  async function selectorRect(selector) {
    return evJson(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
  }
  async function selectorRectNoScroll(selector) {
    return evJson(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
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
  await setFreeze(true);

  // Strenge Farbnormalisierung im Browser (F2-AUD-01) selbst prüfen.
  const parserCases = [
    { input: 'rgb(0 0 0 / 50%)', ok: true, a: 0.5 },
    { input: 'rgba(255, 255, 255, 0.5)', ok: true, a: 0.5 },
    { input: '#ffffff', ok: true, a: 1 },
    { input: 'transparent', ok: true, a: 0 },
    { input: 'color(srgb 1 0 0)', ok: false },
    { input: 'oklch(0.6 0.1 20)', ok: false },
    { input: 'garbage', ok: false },
    { input: 'rgb(0 0 0 / abc)', ok: false },
    { input: 'rgb(NaN 0 0)', ok: false },
  ];
  const parsedCases = await evJson(`(${JSON.stringify(parserCases)}).map((item) => { const parsed = parseCssColor(item.input); return { input: item.input, parsed }; })`);
  const parserResults = parserCases.map((item, index) => {
    const parsed = parsedCases[index]?.parsed ?? { ok: false };
    const alphaOk = item.a === undefined || Math.abs((parsed.a ?? -1) - item.a) < 1e-9;
    return { input: item.input, expectedOk: item.ok, expectedAlpha: item.a ?? null, parsed, pass: parsed.ok === item.ok && alphaOk };
  });
  browserResults.parserSelfTest = { pass: parserResults.every((r) => r.pass), cases: parserResults };
  browserChecks.parserSelfTest = browserResults.parserSelfTest.pass;

  const tokenVars = [...TOKENS.schemes.spiceKeys.map((k) => `--spice-${k}`), ...TOKENS.schemes.fhKeys.map((k) => `--fh-${k}`)];
  async function chooseScheme(name) {
    await ev(`(() => { const s = document.getElementById('theme'); const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; setter.call(s, ${JSON.stringify(name)}); s.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await waitFor(`document.documentElement.dataset.fhScheme === ${JSON.stringify(name)} && document.getElementById('theme') && !document.getElementById('theme').disabled && document.getElementById('theme').value === ${JSON.stringify(name)}`, `Scheme ${name}`);
    await frames(1);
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
      dialogBackdrop: (() => {
        const dialog = document.querySelector('dialog.dialog');
        if (!dialog) return null;
        const cs2 = getComputedStyle(dialog, '::backdrop');
        return { backgroundColor: cs2.backgroundColor, backdropFilter: cs2.backdropFilter };
      })(),
    };
  })()`;

  async function closedOverlayState() {
    return evJson(`(() => {
      const flyout = document.querySelector('.flyout');
      const cs = flyout ? getComputedStyle(flyout) : null;
      return {
        dialogOpen: Boolean(document.querySelector('dialog.dialog[open]')),
        flyoutOpen: Boolean(document.querySelector('.flyout.open')),
        flyoutVisibility: cs ? cs.visibility : null,
        flyoutOpacity: cs ? cs.opacity : null,
        flyoutAriaHidden: flyout ? flyout.getAttribute('aria-hidden') : null,
        flyoutInert: flyout ? flyout.hasAttribute('inert') : null,
      };
    })()`);
  }

  async function openDialogForMeasure() {
    await ev("Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Dialog öffnen').click(); true");
    await waitFor("Boolean(document.querySelector('dialog.dialog[open]')) && document.querySelector('dialog.dialog').matches(':modal')", 'Dialog offen (modal)');
    await frames(1);
  }
  async function closeDialogForMeasure() {
    await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true");
    await waitFor("!document.querySelector('dialog.dialog[open]')", 'Dialog geschlossen');
  }
  async function openFlyoutForMeasure() {
    await ev("Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Flyout öffnen' || b.textContent.trim() === 'Flyout schließen').click(); true");
    await waitFor("Boolean(document.querySelector('.flyout.open'))", 'Flyout offen');
    await frames(1);
  }
  async function closeFlyoutForMeasure() {
    await ev("document.querySelector('.flyout-close').click(); true");
    await waitFor("(() => { const f = document.querySelector('.flyout'); return f && !f.classList.contains('open') && getComputedStyle(f).visibility === 'hidden' && getComputedStyle(f).opacity === '0'; })()", 'Flyout geschlossen');
    await frames(1);
  }

  async function measureStateProbes(scheme, state) {
    const measurements = [];
    const summaries = [];
    for (const probe of STATE_PROBES.filter((p) => p.state === state)) {
      const forcedClass = state === 'focus' ? 'focus-visible' : state;
      const matched = await forcePseudo(probe.selector, [forcedClass]);
      if (!matched) {
        summaries.push({ state, label: probe.label, selector: probe.selector, matched: false, measurements: 0 });
        continue;
      }
      const data = await evJson(`(() => {
        const root = document.querySelector(${JSON.stringify(probe.selector)});
        return root ? __measureContrast(root, ${JSON.stringify(scheme)}, ${JSON.stringify(state)}, ${JSON.stringify(probe.label)}) : [];
      })()`);
      await forcePseudo(probe.selector, []);
      measurements.push(...data);
      summaries.push({ state, label: probe.label, selector: probe.selector, matched: true, measurements: data.length });
    }
    return { measurements, summaries };
  }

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

    const showcaseContrast = await evJson(`(() => {
      const root = document.getElementById('component-showcase');
      return __measureContrast(root, ${JSON.stringify(scheme)}, 'showcase');
    })()`);
    contrastRaw.push(...showcaseContrast);

    await openDialogForMeasure();
    const dialogBackdrop = await evJson(`(() => { const d = document.querySelector('dialog.dialog[open]'); const cs = getComputedStyle(d, '::backdrop'); return { backgroundColor: cs.backgroundColor, backdropFilter: cs.backdropFilter }; })()`);
    const dialogContrast = await evJson(`__measureContrast(document.querySelector('dialog.dialog[open]'), ${JSON.stringify(scheme)}, 'dialog')`);
    contrastRaw.push(...dialogContrast);
    await closeDialogForMeasure();

    await openFlyoutForMeasure();
    const flyoutContrast = await evJson(`__measureContrast(document.querySelector('.flyout.open'), ${JSON.stringify(scheme)}, 'flyout')`);
    contrastRaw.push(...flyoutContrast);
    await forcePseudo('.flyout-link', ['hover']);
    const flyoutHover = await evJson(`__measureContrast(document.querySelector('.flyout-link'), ${JSON.stringify(scheme)}, 'flyout-hover')`);
    await forcePseudo('.flyout-link', []);
    contrastRaw.push(...flyoutHover);
    await forcePseudo('.flyout-link', ['focus-visible']);
    const flyoutFocus = await evJson(`__measureContrast(document.querySelector('.flyout-link'), ${JSON.stringify(scheme)}, 'flyout-focus')`);
    await forcePseudo('.flyout-link', []);
    contrastRaw.push(...flyoutFocus);
    await closeFlyoutForMeasure();

    const hover = await measureStateProbes(scheme, 'hover');
    const focus = await measureStateProbes(scheme, 'focus');
    const active = await measureStateProbes(scheme, 'active');
    contrastRaw.push(...hover.measurements, ...focus.measurements, ...active.measurements);
    browserResults.stateProbes.push({ scheme, probes: [...hover.summaries, ...focus.summaries, ...active.summaries] });

    const nonTextChecked = await evJson(`__measureSwitchContrast('.switch:not(:disabled):checked')`);
    const nonTextOff = await evJson(`__measureSwitchContrast('.switch:not(:disabled):not(:checked), .switch:not(:checked)')`);
    browserResults.nonText.switch.push({ scheme, checked: nonTextChecked, off: nonTextOff });

    const closed = await closedOverlayState();
    browserResults.screenshotsClosedOverlays.push({ scheme, ...closed });
    const clip = await fullPageClip();
    const file = `${SLUGS[scheme]}.png`;
    await capturePng(file, 'theme', { title: `${scheme} Showcase`, clip, width: clip.width, height: clip.height });

    const allSchemeContrast = [...showcaseContrast, ...dialogContrast, ...flyoutContrast, ...flyoutHover, ...flyoutFocus, ...hover.measurements, ...focus.measurements, ...active.measurements];
    const failures = allSchemeContrast.filter((c) => !c.pass || c.errors.length > 0);
    const finiteRatios = allSchemeContrast.map((c) => c.ratioRaw).filter((r) => typeof r === 'number' && Number.isFinite(r));
    const minRatio = finiteRatios.length ? Math.min(...finiteRatios) : null;
    browserResults.contrast.push({
      scheme,
      measured: allSchemeContrast.length,
      showcase: showcaseContrast.length,
      dialog: dialogContrast.length,
      flyout: flyoutContrast.length,
      flyoutHover: flyoutHover.length,
      flyoutFocus: flyoutFocus.length,
      hover: hover.measurements.length,
      focus: focus.measurements.length,
      active: active.measurements.length,
      failures: failures.length,
      minRatio,
      failureSamples: failures.slice(0, 10),
      dialogBackdrop,
    });
    browserResults.schemes.push({
      scheme,
      stylesOk,
      colorChecks,
      style: { ...style, vars: undefined },
      contrast: { measured: allSchemeContrast.length, failures: failures.length, minRatio },
    });
  }

  browserChecks.sevenSchemes = browserResults.schemes.length === SCHEMES.length
    && SCHEMES.every((name) => browserResults.schemes.some((s) => s.scheme === name))
    && browserResults.schemes.every((s) => s.stylesOk && !s.style.overflowX);
  browserChecks.tokenBinding = browserResults.schemes.every((s) => s.stylesOk);
  browserChecks.fontLoaded = browserResults.schemes.every((s) => s.style.fontRegularLoaded && s.style.fontBoldLoaded);
  const validation = validateContrastCompleteness({
    raw: contrastRaw,
    expectedSchemes: SCHEMES,
    expectedPerScheme: EXPECTED_PER_SCHEME,
    requiredStates: ['hover', 'focus', 'active'],
  });
  allFailures = contrastRaw.filter((m) => !m.pass || m.errors.length > 0).length;
  const finiteAll = contrastRaw.map((m) => m.ratioRaw).filter((r) => typeof r === 'number' && Number.isFinite(r));
  browserChecks.contrastValidation = validation;
  browserChecks.contrast = validation.ok && allFailures === 0 && finiteAll.length === contrastRaw.length && contrastRaw.length > 0;
  browserChecks.contrastPositions = contrastRaw.length;
  browserChecks.minContrast = finiteAll.length ? Math.min(...finiteAll) : null;
  browserChecks.screenshotsClosed = browserResults.screenshotsClosedOverlays.every((s) => !s.dialogOpen && !s.flyoutOpen && s.flyoutVisibility === 'hidden' && s.flyoutOpacity === '0' && s.flyoutAriaHidden === 'true' && s.flyoutInert === true);
  browserChecks.stateProbesComplete = browserResults.stateProbes.every((scheme) => scheme.probes.every((p) => p.matched && p.measurements > 0));

  // ---------- 3. Zustands-Screenshots (Base) ----------
  await chooseScheme('Base');
  await setFreeze(true);

  async function stateShot(file, title, clip, setup, cleanup) {
    if (setup) await setup();
    const buf = await capturePng(file, 'state', { title, clip, width: clip.width, height: clip.height });
    if (cleanup) await cleanup();
    return buf;
  }

  // Hover: Primär-, Sekundär-, Icon- und Such-Schaltfläche gleichzeitig.
  const hoverSelectors = [
    '.btn:not(.secondary):not(.text-btn):not(:disabled):not([aria-busy])',
    '.btn.secondary:not(:disabled)',
    '.iconbtn:not(:disabled)',
    '.searchbtn:not(:disabled)',
  ];
  const hoverClip = await cardClip('sc-buttons');
  await stateShot(
    'state-hover-base.png',
    'Hover-Zustände Schaltflächen (Base)',
    hoverClip,
    async () => { for (const sel of hoverSelectors) await forcePseudo(sel, ['hover']); },
    async () => { for (const sel of hoverSelectors) await forcePseudo(sel, []); },
  );

  // Fokus auf Datei-Upload.
  const uploadClip = await cardClip('sc-upload-section');
  await stateShot(
    'state-focus-upload-base.png',
    'Tastaturfokus Datei-Upload (Base)',
    uploadClip,
    async () => {
      await ev("document.getElementById('sc-upload-input').focus(); true");
      await frames(1);
      uploadFocusRing = await evJson(`(() => {
        const btn = document.querySelector('.file-upload-label .btn');
        if (!btn) return null;
        const cs = getComputedStyle(btn);
        return { outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor };
      })()`);
    },
    async () => { await ev("document.getElementById('sc-upload-input').blur(); true"); },
  );

  // Deaktiviert / Fehler / Laden / Leer / Toast.
  await stateShot('state-disabled-base.png', 'Deaktivierte Zustände (Base)', await cardClip('sc-buttons'));
  await stateShot('state-error-base.png', 'Fehlerzustände (Base)', await cardClip('sc-notices'));
  await stateShot('state-loading-base.png', 'Ladezustände (Base)', await cardClip('sc-switches'));
  await stateShot('state-empty-base.png', 'Leerzustand Tabelle (Base)', await cardClip('sc-empty-table'));
  await stateShot('state-toast-base.png', 'Toast (Base)', await cardClip('sc-toast'));

  // ---------- 4. Echte Browserregressionen (Base) ----------
  searchStyles = await evJson(`(() => {
    const enabled = document.querySelector('.searchbtn:not(:disabled)');
    const disabled = document.querySelector('.searchbtn:disabled');
    if (!enabled || !disabled) return null;
    const pick = (el) => { const cs = getComputedStyle(el); return { backgroundColor: cs.backgroundColor, color: cs.color, borderColor: cs.borderColor, cursor: cs.cursor, opacity: cs.opacity }; };
    return { enabled: pick(enabled), disabled: pick(disabled) };
  })()`);
  searchDisabledDistinct = Boolean(searchStyles)
    && searchStyles.disabled.cursor === 'not-allowed'
    && searchStyles.disabled.opacity === '1'
    && (searchStyles.disabled.backgroundColor !== searchStyles.enabled.backgroundColor || searchStyles.disabled.color !== searchStyles.enabled.color || searchStyles.disabled.borderColor !== searchStyles.enabled.borderColor);

  // Dialog: echte Modalität, Hintergrundsperre, Fokusfalle, Rerender-Fokus, Escape/Fokus-Rückgabe.
  const dialogButton = await buttonRect('Dialog öffnen');
  const flyoutTriggerRect = await selectorRectNoScroll('.showcase-overlay-stage button[aria-expanded]');
  dialog = {};
  if (dialogButton && flyoutTriggerRect) {
    const triggerFocus = await ev(`(() => { const scope = document.getElementById('component-showcase'); const b = Array.from(scope.querySelectorAll('button')).find((x) => x.textContent.trim() === 'Dialog öffnen'); if (!b) return false; b.focus(); return true; })()`);
    await mouseClickAt(dialogButton.x, dialogButton.y);
    await waitFor("Boolean(document.querySelector('dialog.dialog[open]')) && document.querySelector('dialog.dialog').matches(':modal')", 'Dialog modal geöffnet', 5000);
    await frames(1);
    dialog = await evJson(`(() => {
      const d = document.querySelector('dialog.dialog[open]');
      const cs = getComputedStyle(d, '::backdrop');
      return {
        modal: d.matches(':modal'),
        ariaModal: d.getAttribute('aria-modal'),
        focusInside: Boolean(document.activeElement && document.activeElement.closest('dialog.dialog[open]')),
        activeText: document.activeElement ? document.activeElement.textContent.trim() : '',
        backdropColor: cs.backgroundColor,
        backdropFilter: cs.backdropFilter,
      };
    })()`);
    dialog.triggerFocusedBeforeOpen = triggerFocus;
    // Hintergrundsperre: fokussierbares Hintergrundelement darf im modalen Zustand keinen Fokus erhalten.
    dialog.backgroundNotFocusable = await ev(`(() => {
      const bg = document.getElementById('sc-search');
      if (!bg) return false;
      bg.focus();
      return document.activeElement !== bg;
    })()`);
    // Fokusfalle: Tab vom letzten und Shift+Tab vom ersten Element.
    dialog.tabTrap = await evJson(`(() => {
      const d = document.querySelector('dialog.dialog[open]');
      const buttons = Array.from(d.querySelectorAll('button:not([disabled])'));
      buttons[buttons.length - 1].focus();
      return { before: document.activeElement.textContent.trim() };
    })()`);
    await keyEvent('Tab', 'Tab', 9);
    dialog.tabTrap.afterTab = await ev("Boolean(document.activeElement && document.activeElement.closest('dialog.dialog[open]'))");
    await ev("document.querySelector('dialog.dialog[open] .dialog-close').focus(); true");
    await keyEvent('Tab', 'Tab', 9, { modifiers: 8 });
    dialog.tabTrap.afterShiftTab = await ev("Boolean(document.activeElement && document.activeElement.closest('dialog.dialog[open]'))");
    // Rerender des Elternbaums während offenem Dialog (Fokus bleibt auf dem Feld).
    dialog.rerenderFocus = await evJson(`(() => {
      const field = document.getElementById('sc-dialog-input');
      field.focus();
      const before = document.activeElement === field;
      const favorite = document.querySelector('#component-showcase .favorite-btn:not(:disabled)');
      if (favorite) favorite.click();
      return { before, after: document.activeElement === field, fieldFocused: document.activeElement === field, rerendered: Boolean(favorite) };
    })()`);
    // Escape per echter Taste schließt und gibt Fokus zurück.
    await keyEvent('Escape', 'Escape', 27);
    await waitFor("!document.querySelector('dialog.dialog[open]')", 'Dialog per Escape geschlossen', 5000);
    dialog.escapeClosed = await ev("!document.querySelector('dialog.dialog[open]')");
    dialog.focusReturned = await ev("document.activeElement && document.activeElement.textContent.trim() === 'Dialog öffnen'");
    dialog.focusReturnedText = await ev("document.activeElement ? document.activeElement.textContent.trim() : ''");
    dialog.backdropParsed = parseCssColor(dialog.backdropColor || '');
    // Erneut öffnen und per echtem Mausklick auf die Hintergrundschaltfläche prüfen,
    // dass die Flyout-Schaltfläche nicht ausgelöst wird (Klick trifft Backdrop/Dialog).
    const reopen = await buttonRect('Dialog öffnen');
    if (reopen) {
      await mouseClickAt(reopen.x, reopen.y);
      await waitFor("Boolean(document.querySelector('dialog.dialog[open]')) && document.querySelector('dialog.dialog').matches(':modal')", 'Dialog erneut geöffnet');
      const trigger = await selectorRectNoScroll('.showcase-overlay-stage button[aria-expanded]');
      if (trigger) await mouseClickAt(trigger.x, trigger.y);
      await sleep(120);
      dialog.backgroundBlocked = await ev("!document.querySelector('.flyout.open')");
      if (await ev("Boolean(document.querySelector('dialog.dialog[open]'))")) {
        await keyEvent('Escape', 'Escape', 27);
        await waitFor("!document.querySelector('dialog.dialog[open]')", 'Dialog nach Hintergrundtest geschlossen');
      }
    }
  }
  const dialogBackdropOk = Boolean(dialog.backdropColor)
    && dialog.backdropColor !== 'rgba(0, 0, 0, 0)'
    && dialog.backdropColor !== 'transparent'
    && String(dialog.backdropFilter || '').includes('blur(14px)');
  browserChecks.dialogModal = Boolean(dialog.modal && dialog.ariaModal === 'true' && dialog.backgroundNotFocusable && dialog.backgroundBlocked && dialogBackdropOk);
  browserChecks.dialogFocus = Boolean(dialog.focusInside && dialog.tabTrap?.afterTab && dialog.tabTrap?.afterShiftTab && dialog.rerenderFocus?.after && dialog.escapeClosed && dialog.focusReturned);

  // Screenshot geöffneter Dialog (Base) deterministisch.
  await setFreeze(true);
  {
    const btn = await buttonRect('Dialog öffnen');
    if (btn) {
      await mouseClickAt(btn.x, btn.y);
      await waitFor("Boolean(document.querySelector('dialog.dialog[open]')) && document.querySelector('dialog.dialog').matches(':modal')", 'Dialog für Screenshot offen');
      await frames(2);
      await capturePng('dialog-base.png', 'overlay', { title: 'Dialog (Base)', width: SCREEN.width, height: SCREEN.height });
      await keyEvent('Escape', 'Escape', 27);
      await waitFor("!document.querySelector('dialog.dialog[open]')", 'Dialog nach Screenshot geschlossen');
    }
  }

  // Flyout: Initialfokus, externe Tasten ignoriert, Pfeile/Escape im Kontext, Fokus-Rückgabe.
  flyout = {};
  {
    const flyoutBtn = await buttonRect('Flyout öffnen');
    if (flyoutBtn) {
      await ev(`(() => { const scope = document.getElementById('component-showcase'); const b = Array.from(scope.querySelectorAll('button')).find((x) => x.textContent.trim() === 'Flyout öffnen'); if (!b) return false; b.focus(); return true; })()`);
      await mouseClickAt(flyoutBtn.x, flyoutBtn.y);
      await waitFor("Boolean(document.querySelector('.flyout.open'))", 'Flyout geöffnet', 5000);
      await waitFor("Boolean(document.activeElement && document.activeElement.closest('.flyout.open'))", 'Flyout Initialfokus', 5000);
      await frames(1);
      flyout.initialFocusInside = await ev("Boolean(document.activeElement && document.activeElement.closest('.flyout.open'))");
      flyout.initialFocusText = await ev("document.activeElement ? document.activeElement.textContent.trim().replace(/\\s+/g, ' ') : ''");

      // Externer Kontext: Fokus im Suchfeld; Pfeil/Escape dürfen Flyout nicht steuern/schließen.
      await ev("document.getElementById('sc-search').focus(); true");
      await keyEvent('ArrowDown', 'ArrowDown', 40);
      const afterExternalArrow = await evJson(`(() => ({ activeId: document.activeElement ? document.activeElement.id : '', flyoutOpen: Boolean(document.querySelector('.flyout.open')) }))()`);
      await keyEvent('Escape', 'Escape', 27);
      const afterExternalEscape = await evJson(`(() => ({ activeId: document.activeElement ? document.activeElement.id : '', flyoutOpen: Boolean(document.querySelector('.flyout.open')) }))()`);
      flyout.externalArrowIgnored = afterExternalArrow.activeId === 'sc-search' && afterExternalArrow.flyoutOpen;
      flyout.externalEscapeIgnored = afterExternalEscape.activeId === 'sc-search' && afterExternalEscape.flyoutOpen;

      // Innerhalb: Pfeil runter, Home, Escape -> Fokus zurück zum Auslöser.
      await ev("document.querySelector('.flyout-link').focus(); true");
      await keyEvent('ArrowDown', 'ArrowDown', 40);
      const activeAfterArrow = await evJson("(() => { const a = document.activeElement; return { inside: Boolean(a && a.closest('.flyout.open')), text: a ? a.textContent.trim().replace(/\\s+/g, ' ') : '' }; })()");
      await keyEvent('Home', 'Home', 36);
      const activeAfterHome = await evJson("(() => { const a = document.activeElement; return { inside: Boolean(a && a.closest('.flyout.open')), text: a ? a.textContent.trim().replace(/\\s+/g, ' ') : '' }; })()");
      flyout.arrowMoved = activeAfterArrow.inside && !activeAfterArrow.text.startsWith('Übersicht');
      flyout.homeMoved = activeAfterHome.inside && activeAfterHome.text.startsWith('Übersicht');
      await keyEvent('Escape', 'Escape', 27);
      await waitFor("(() => { const f = document.querySelector('.flyout'); return f && !f.classList.contains('open') && getComputedStyle(f).visibility === 'hidden'; })()", 'Flyout per Escape geschlossen', 5000);
      flyout.escapeClosed = await ev("!document.querySelector('.flyout.open') && document.querySelector('.flyout').getAttribute('aria-hidden') === 'true' && document.querySelector('.flyout').hasAttribute('inert')");
      flyout.focusReturned = await ev("document.activeElement && document.activeElement.textContent.trim() === 'Flyout öffnen'");
      flyout.focusReturnedText = await ev("document.activeElement ? document.activeElement.textContent.trim() : ''");
    }
  }
  browserChecks.flyout = Boolean(flyout.initialFocusInside && flyout.externalArrowIgnored && flyout.externalEscapeIgnored && flyout.arrowMoved && flyout.homeMoved && flyout.escapeClosed && flyout.focusReturned);

  // Screenshot geöffnetes Flyout (Base) deterministisch.
  await setFreeze(true);
  {
    const flyoutBtn = await buttonRect('Flyout öffnen');
    if (flyoutBtn) {
      await mouseClickAt(flyoutBtn.x, flyoutBtn.y);
      await waitFor("Boolean(document.querySelector('.flyout.open')) && Boolean(document.activeElement && document.activeElement.closest('.flyout.open'))", 'Flyout für Screenshot offen');
      await frames(2);
      await capturePng('flyout-base.png', 'overlay', { title: 'Flyout (Base)', width: SCREEN.width, height: SCREEN.height });
      await ev("document.querySelector('.flyout-close').click(); true");
      await waitFor("(() => { const f = document.querySelector('.flyout'); return f && !f.classList.contains('open') && getComputedStyle(f).visibility === 'hidden'; })()", 'Flyout nach Screenshot geschlossen');
    }
  }

  // Tabs: ARIA-Beziehungen, Pfeile aktivieren nicht, Enter/Space aktivieren genau einmal das richtige Register.
  await setFreeze(true);
  const tabCount = async () => {
    const text = await ev("document.querySelector('.tabpanel:not([hidden])')?.textContent || ''");
    const match = text.match(/Aktivierungen:\s*(\d+)/);
    return match ? Number(match[1]) : null;
  };
  tabs = {};
  {
    await ev("document.querySelector('[role=tab][aria-selected=true]').focus(); true");
    await keyEvent('ArrowRight', 'ArrowRight', 39);
    tabs.arrowFocusOnly = await evJson(`(() => {
      const active = document.activeElement;
      const selected = document.querySelector('[role=tab][aria-selected=true]');
      return { activeText: active ? active.textContent.trim() : '', activeRole: active ? active.getAttribute('role') : null, selectedText: selected ? selected.textContent.trim() : '', count: (document.querySelector('.tabpanel:not([hidden])')?.textContent || '').includes('Aktivierungen: 0') };
    })()`);
    await keyEvent('Enter', 'Enter', 13, { text: '\r' });
    await waitFor("(document.querySelector('.tabpanel:not([hidden])')?.textContent || '').includes('Aktivierungen: 1')", 'Tab per Enter aktiviert', 5000);
    const afterEnter = await evJson(`(() => ({
      selected: document.querySelector('[role=tab][aria-selected=true]')?.textContent.trim(),
      panel: document.querySelector('.tabpanel:not([hidden])')?.textContent || '',
    }))()`);
    await ev("document.querySelector('[role=tab][aria-selected=true]').focus(); true");
    await keyEvent('ArrowLeft', 'ArrowLeft', 37);
    await keyEvent(' ', 'Space', 32, { text: ' ' });
    await waitFor("(document.querySelector('.tabpanel:not([hidden])')?.textContent || '').includes('Aktivierungen: 2')", 'Tab per Leertaste aktiviert', 5000);
    const afterSpace = await evJson(`(() => ({
      selected: document.querySelector('[role=tab][aria-selected=true]')?.textContent.trim(),
      panel: document.querySelector('.tabpanel:not([hidden])')?.textContent || '',
      count: Number(((document.querySelector('.tabpanel:not([hidden])')?.textContent || '').match(/Aktivierungen:\\s*(\\d+)/) || [])[1]),
    }))()`);
    const aria = await evJson(`(() => {
      const tabs = Array.from(document.querySelectorAll('[role=tab]'));
      const panels = Array.from(document.querySelectorAll('[role=tabpanel]'));
      const linksOk = tabs.every((tab) => { const id = tab.getAttribute('aria-controls'); const panel = id ? document.getElementById(id) : null; return Boolean(panel && panel.getAttribute('role') === 'tabpanel' && panel.getAttribute('aria-labelledby') === tab.id); });
      const selected = document.querySelector('[role=tab][aria-selected=true]');
      const selectedPanel = selected ? document.getElementById(selected.getAttribute('aria-controls')) : null;
      return {
        tabs: tabs.length,
        panels: panels.length,
        linksOk,
        selectedControlsExistingPanel: Boolean(selectedPanel && !selectedPanel.hidden),
        hiddenInactive: panels.filter((p) => p.hidden).length,
        disabledSkipped: Boolean(document.querySelector('[role=tab][disabled]')),
      };
    })()`);
    tabs.afterEnter = afterEnter;
    tabs.afterSpace = afterSpace;
    tabs.aria = aria;
    tabs.countAfter = await tabCount();
    tabs.exactlyOnce = tabs.arrowFocusOnly.selectedText === 'Übersicht' && tabs.arrowFocusOnly.count && afterEnter.selected === 'Module' && afterEnter.panel.includes('Aktivierungen: 1') && afterSpace.selected === 'Übersicht' && afterSpace.panel.includes('Aktivierungen: 2') && tabs.countAfter === 2;
  }
  browserChecks.tabs = Boolean(tabs.exactlyOnce && tabs.aria?.linksOk && tabs.aria?.selectedControlsExistingPanel && tabs.aria?.tabs === 3 && tabs.aria?.panels === 3 && tabs.aria?.disabledSkipped);

  // DataTable: verschachtelte Aktion löst Zeilenaktion nicht aus; Zeilenaktion tastaturbedienbar.
  table = {};
  {
    const counters = async () => {
      const text = await ev("document.querySelector('[data-table-counters]')?.textContent || ''");
      const m = text.match(/Zeilenaktionen:\s*(\d+).*Details:\s*(\d+)/);
      return m ? { rowClicks: Number(m[1]), nestedClicks: Number(m[2]), text } : null;
    };
    table.before = await counters();
    const nestedRect = await selectorRect('[aria-label="Details zu Booster-Rollen"]');
    if (nestedRect) await mouseClickAt(nestedRect.x, nestedRect.y);
    await sleep(120);
    table.afterNested = await counters();
    const actionRect = await selectorRect('[aria-label="Booster-Rollen öffnen"]');
    if (actionRect) await mouseClickAt(actionRect.x, actionRect.y);
    await sleep(120);
    table.afterRowAction = await counters();
    const cellRect = await selectorRect('.showcase-grid table.table tbody tr td:first-child');
    if (cellRect) await mouseClickAt(cellRect.x, cellRect.y);
    await sleep(120);
    table.afterCell = await counters();
    await ev("const b = document.querySelector('[aria-label=\"Mitgliederverifizierung öffnen\"]'); if (b) b.focus(); true");
    const tableKey = await ev("Boolean(document.activeElement && document.activeElement.getAttribute('aria-label') === 'Mitgliederverifizierung öffnen')");
    await keyEvent('Enter', 'Enter', 13, { text: '\r' });
    await sleep(150);
    table.afterKeyboard = await counters();
    table.actionFocusable = tableKey;
    table.controlsReal = await evJson(`(() => {
      const nested = document.querySelector('[aria-label="Details zu Booster-Rollen"]');
      const action = document.querySelector('[aria-label="Booster-Rollen öffnen"]');
      return { nestedTag: nested?.tagName, actionTag: action?.tagName, actionType: action?.getAttribute('type') };
    })()`);
    table.ok = table.before?.rowClicks === 0 && table.before?.nestedClicks === 0
      && table.afterNested?.rowClicks === 0 && table.afterNested?.nestedClicks === 1
      && table.afterRowAction?.rowClicks === 1 && table.afterRowAction?.nestedClicks === 1
      && table.afterCell?.rowClicks === 2 && table.afterCell?.nestedClicks === 1
      && table.afterKeyboard?.rowClicks === 3 && table.afterKeyboard?.nestedClicks === 1
      && table.controlsReal?.nestedTag === 'BUTTON' && table.controlsReal?.actionTag === 'BUTTON' && table.controlsReal?.actionType === 'button';
  }
  browserChecks.dataTable = Boolean(table.ok);

  // Listen-Semantik im Browser.
  listSemantics = await evJson(`(() => {
    const list = document.querySelector('.list');
    return { tag: list?.tagName, role: list?.getAttribute('role'), items: list ? Array.from(list.children).map((c) => c.tagName) : [] };
  })()`);
  browserChecks.listSemantics = listSemantics.tag === 'UL' && listSemantics.items.length === 3 && listSemantics.items.every((tag) => tag === 'LI');

  // Bewegung aus (REV-14): Übergänge und Hover-/Aktiv-Transformationen wirklich deaktiviert.
  await setFreeze(false);
  await ev("document.getElementById('motion-toggle').click(); true");
  await waitFor("document.documentElement.dataset.motion === 'off'", 'Bewegung aus', 5000);
  await frames(1);
  const motionStyles = await evJson(`(() => {
    const pick = (sel, pseudo) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el, pseudo || undefined);
      return { transitionDuration: cs.transitionDuration, transitionProperty: cs.transitionProperty, animationName: cs.animationName };
    };
    return {
      motion: document.documentElement.dataset.motion,
      btn: pick('.btn:not(:disabled)'),
      iconbtn: pick('.iconbtn:not(:disabled)'),
      searchbtn: pick('.searchbtn:not(:disabled)'),
      tab: pick('.tab:not(:disabled)'),
      category: pick('.category-btn:not(:disabled)'),
      tile: pick('.module-tile'),
      flyout: pick('.flyout'),
      flyoutLink: pick('.flyout-link'),
      switchAfter: pick('.switch', '::after'),
    };
  })()`);
  const durationsZero = (entry) => Boolean(entry) && String(entry.transitionDuration).split(',').every((v) => Number.parseFloat(v) === 0);
  const transitionsOff = ['btn', 'iconbtn', 'searchbtn', 'tab', 'category', 'tile', 'flyout', 'flyoutLink', 'switchAfter'].every((key) => durationsZero(motionStyles[key]));
  await forcePseudo('.module-tile', ['hover']);
  const tileTransform = await ev("getComputedStyle(document.querySelector('.module-tile')).transform");
  await forcePseudo('.module-tile', []);
  await forcePseudo('.btn:not(.secondary):not(.text-btn):not(:disabled)', ['active']);
  const btnActiveTransform = await ev("getComputedStyle(document.querySelector('.btn:not(.secondary):not(.text-btn):not(:disabled)')).transform");
  await forcePseudo('.btn:not(.secondary):not(.text-btn):not(:disabled)', []);
  await forcePseudo('.flyout-link', ['hover']);
  const flyoutLinkTransform = await ev("getComputedStyle(document.querySelector('.flyout-link')).transform");
  await forcePseudo('.flyout-link', []);
  // Dialog, Backdrop und Toast dürfen bei Bewegung aus weder animieren noch transformieren.
  await ev("Array.from(document.querySelectorAll('#component-showcase button')).find((b) => b.textContent.trim() === 'Dialog öffnen').click(); true");
  await waitFor("Boolean(document.querySelector('dialog.dialog[open]')) && document.querySelector('dialog.dialog').matches(':modal')", 'Dialog offen (Bewegung aus)', 5000);
  const dialogMotion = await evJson(`(() => {
    const d = document.querySelector('dialog.dialog[open]');
    const cs = getComputedStyle(d);
    const bd = getComputedStyle(d, '::backdrop');
    return { animationName: cs.animationName, transform: cs.transform, backdropAnimationName: bd.animationName };
  })()`);
  await closeDialogForMeasure();
  if (!(await ev("Boolean(document.querySelector('.toast'))"))) {
    await ev("(() => { const b = Array.from(document.querySelectorAll('#component-showcase button')).find((x) => x.textContent.trim() === 'Toast erneut anzeigen'); if (b) b.click(); return true; })()");
  }
  await waitFor("Boolean(document.querySelector('.toast'))", 'Toast sichtbar (Bewegung aus)', 5000);
  const toastMotion = await evJson(`(() => { const t = document.querySelector('.toast'); const cs = getComputedStyle(t); return { animationName: cs.animationName, transform: cs.transform }; })()`);
  await ev("(() => { const t = document.querySelector('.toast-close'); if (t) t.click(); return true; })()");
  await sleep(60);
  const dialogMotionOff = dialogMotion.animationName === 'none' && dialogMotion.backdropAnimationName === 'none' && dialogMotion.transform === 'none';
  const toastMotionOff = toastMotion.animationName === 'none' && toastMotion.transform === 'none';
  browserResults.motionOff = {
    motion: motionStyles.motion,
    styles: motionStyles,
    transitionsOff,
    transformsOff: tileTransform === 'none' && btnActiveTransform === 'none' && flyoutLinkTransform === 'none',
    tileTransform,
    btnActiveTransform,
    flyoutLinkTransform,
    dialogMotion,
    toastMotion,
  };
  browserChecks.motionOff = motionStyles.motion === 'off' && transitionsOff && browserResults.motionOff.transformsOff && dialogMotionOff && toastMotionOff;
  await ev("document.getElementById('motion-toggle').click(); true");
  await waitFor("document.documentElement.dataset.motion === 'on'", 'Bewegung wieder an', 5000);
  await setFreeze(true);

  // Screenshot-Regressionscheck: geschlossene Overlays unsichtbar.
  finalClosed = await closedOverlayState();
  browserChecks.closedOverlaysHidden = Boolean(!finalClosed.dialogOpen && !finalClosed.flyoutOpen && finalClosed.flyoutVisibility === 'hidden' && finalClosed.flyoutOpacity === '0');
  browserChecks.screenshotsClosed = browserChecks.screenshotsClosed && browserChecks.closedOverlaysHidden;

  // Selektoren / Zustandsproben vollständig?
  browserChecks.stateProbesComplete = Boolean(browserChecks.stateProbesComplete && browserResults.stateProbes.every((s) => s.probes.length === STATE_PROBES.length));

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

// Falls der Browserlauf vor der Registrierung der Zustands-Screenshots abbrach,
// bleibt die Erwartung an die Screenshot-Menge als Fehler sichtbar.
const expectedShots = 16;
const expectedStateShots = ['state-hover-base.png', 'state-focus-upload-base.png', 'state-disabled-base.png', 'state-error-base.png', 'state-loading-base.png', 'state-empty-base.png', 'state-toast-base.png'];
const existingStateShots = expectedStateShots.filter((file) => existsSync(join(SHOT_DIR, file)) && browserResults.screenshots.some((s) => s.file.endsWith(`/${file}`)));

report.results.browser = browserResults;
report.results.browserChecks = browserChecks;
check('COMP-BR-01', 'Browser', 'Alle 7 Themes: Komponenten nutzen die jeweiligen Design-Tokens (Panel, Karte, Kachel, Kennzahl, Primärbutton)', Boolean(browserChecks.sevenSchemes), browserResults.schemes.map((s) => ({ scheme: s.scheme, stylesOk: s.stylesOk, overflowX: s.style.overflowX, colorChecks: s.colorChecks })));
check('COMP-BR-02', 'Browser', 'Schrift DM ist geladen; Showcase zeigt alle Kernkomponenten ohne waagerechten Überlauf', Boolean(browserChecks.fontLoaded && browserChecks.sevenSchemes), { fontLoaded: browserChecks.fontLoaded, screenshots: browserResults.schemes.map((s) => ({ scheme: s.scheme, headings: s.style.headings, requiredButtons: s.style.requiredButtons })) });
check('COMP-BR-03', 'Browser', 'Kontrast A-11/VIS-02/ACC-07: alle gerenderten Textpositionen bestehen in allen 7 Themes (inkl. Hover/Fokus/Aktiv, strenge Farbprüfung, vollständige Messmenge)', Boolean(browserChecks.contrast && browserChecks.stateProbesComplete), {
  positions: browserChecks.contrastPositions,
  minContrast: browserChecks.minContrast,
  expectedPerScheme: EXPECTED_PER_SCHEME,
  validation: browserChecks.contrastValidation,
  perScheme: browserResults.contrast,
  stateProbesComplete: browserChecks.stateProbesComplete,
});
check('COMP-BR-04', 'Browser', 'Dialog (echte Modalität, Backdrop, Hintergrundsperre, Fokusfalle, Rerender-Fokus, Escape/Fokus-Rückgabe) und Flyout (Initialfokus, Kontextbindung, Fokus-Rückgabe)', Boolean(browserChecks.dialogModal && browserChecks.dialogFocus && browserChecks.flyout), { dialog, flyout });
check('COMP-BR-05', 'Browser', 'Keine externen Netzwerkanfragen und keine Browserfehler im Prüflauf', Boolean(browserChecks.noExternalRequests && browserChecks.noBrowserErrors), { network: browserResults.network, consoleErrors: browserResults.consoleErrors });
check('COMP-BR-06', 'Browser', 'Screenshots: 7 Themes + Dialog + Flyout + 7 Zustandsaufnahmen erzeugt', browserResults.screenshots.length === expectedShots && existingStateShots.length === expectedStateShots.length && browserResults.screenshots.every((s) => existsSync(join(ROOT, s.file))), { count: browserResults.screenshots.length, expected: expectedShots, stateShots: existingStateShots, files: browserResults.screenshots.map((s) => s.file) });
check('COMP-BR-07', 'Browser', 'Strenge Farbnormalisierung (F2-AUD-01) im Browser: Prozent-Alpha korrekt, ungültige/unterstützte Formate als Fehler', Boolean(browserChecks.parserSelfTest), browserResults.parserSelfTest);
check('COMP-BR-08', 'Browser', 'Interaktionsregressionen: Tabs genau einmal/richtiges Register, Tabellenaktionen ohne Doppelauslösung, deaktivierte Suche sichtbar unterschieden, native Listensemantik', Boolean(browserChecks.tabs && browserChecks.dataTable && browserChecks.listSemantics && searchDisabledDistinct), { tabs, table, listSemantics, searchStyles, searchDisabledDistinct });
check('COMP-BR-09', 'Browser', 'Bewegung aus (REV-14): Übergänge und Hover-/Aktiv-Transformationen der Komponenten deaktiviert', Boolean(browserChecks.motionOff), browserResults.motionOff);
check('COMP-BR-10', 'Browser', 'Screenshots deterministisch vorbereitet: geschlossene Overlays unsichtbar, keine laufenden Übergänge/Animationen während der Aufnahme', Boolean(browserChecks.screenshotsClosed && browserChecks.closedOverlaysHidden), { closedOverlays: browserResults.screenshotsClosedOverlays, finalClosed });
check('COMP-BR-11', 'Browser', 'Datei-Upload-Fokusrahmen sichtbar (focus-within)', Boolean(uploadFocusRing && uploadFocusRing.outlineStyle !== 'none' && parseFloat(uploadFocusRing.outlineWidth) > 0), uploadFocusRing);

// Manifest + Galerie
writeFileSync(join(SHOT_DIR, 'manifest.json'), `${JSON.stringify({ schema: 'fhcc5.p04-04.component-screenshots/v2', generatedAt: report.generatedAt, viewport: SCREEN, note: 'Gebaute Desktop-Oberfläche (#/components) mit lokaler Prüf-Bridge; synthetische Daten, keine echten Engine-/Discord-Daten. Screenshots bei eingefrorenen Übergängen/Animationen; geschlossene Overlays sind unsichtbar.', shots: browserResults.screenshots }, null, 2)}\n`);
const galleryRows = browserResults.screenshots.map((s) => `    <figure><img src="${s.file.split('/').pop()}" alt="${s.scheme}" width="${s.width}" height="${s.height}"><figcaption>${s.scheme} · ${s.file.split('/').pop()} · ${s.width}×${s.height}</figcaption></figure>`).join('\n');
writeFileSync(join(SHOT_DIR, 'index.html'), `<!doctype html>\n<html lang="de"><head><meta charset="utf-8"><title>P04-04 Komponentenbibliothek – Screenshots</title><style>body{background:#111;color:#eee;font-family:system-ui,sans-serif;margin:24px}h1{font-size:20px}figure{margin:0 0 28px}img{max-width:100%;height:auto;border:1px solid #444}figcaption{margin-top:6px;color:#bbb}</style></head><body><h1>P04-04 Komponentenbibliothek – Screenshots</h1><p>Gebaute Desktop-Oberfläche (#/components) mit lokaler Prüf-Bridge, synthetische Daten, keine echten Engine- oder Discord-Daten. Aufnahmen bei eingefrorenen Übergängen/Animationen.</p>\n${galleryRows}\n</body></html>\n`);

report.summary = {
  total: report.checks.length,
  passed: report.checks.filter((c) => c.pass).length,
  failed: report.checks.filter((c) => !c.pass).map((c) => c.id),
  ok: report.checks.every((c) => c.pass),
};
writeFileSync(OUT_JSON, `${JSON.stringify(report, null, 2)}\n`);
const contrastRawDocument = {
  schema: 'fhcc5.p04-04.contrast-raw/v2',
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
    transitions: 'Während Messung und Screenshot sind Übergänge/Animationen per Prüf-Style deaktiviert; Hover/Fokus/Aktiv werden über CSS.forcePseudoState im Browser gerendert.',
    waitBeforeMeasureMs: { scheme: 0, dialog: 0, flyout: 0 },
    expectedPerScheme: EXPECTED_PER_SCHEME,
    thresholds: { normal: 4.5, large: 3 },
    largeTextDefinition: 'fontSize >= 24px oder fontSize >= 18.66px und fontWeight >= 700',
    colorNormalization: 'Gemeinsame strenge Normalisierung scripts/lib/design-token-color.mjs (F2-AUD-01); ungültige/nicht unterstützte Farben, Gradients oder fehlende solide Hintergründe sind Fehler.',
    measurement: 'Jeder sichtbare direkte Textknoten in #component-showcase, geöffnetem Dialog, geöffnetem Flyout, Flyout-Hover/Fokus sowie in den definierten Hover-/Fokus-/Aktiv-Proben; effektive Hintergrund- und Textkomposition inklusive Alpha und Gruppen-Opacity; nicht unterstützte background-image-Werte werden ausdrücklich als Fehler gesperrt.',
    luminanceFormula: 'WCAG 2.x relative Luminanz: x <= 0.03928 ? x/12.92 : ((x+0.055)/1.055)^2.4; Kontrast (Lmax+0.05)/(Lmin+0.05)',
    rounding: 'ratio = auf 2 Nachkommastellen gerundet; ratioRaw = auf 6 Nachkommastellen; pass aus ungerundetem Wert',
  },
  summary: {
    total: contrastRaw.length,
    failures: allFailures,
    minRatio: browserChecks.minContrast ?? null,
    validation: browserChecks.contrastValidation ?? null,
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
