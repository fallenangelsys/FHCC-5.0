#!/usr/bin/env node
/**
 * P04-02 – automatisierte Prüfung der Design-Tokens und der Token-Vorschau.
 *
 * 1. Statische Prüfungen: Master unverändert, Artefakte aktuell, 7 Schemes mit
 *    23 + 29 Werten, Schriften bytegenau, Lizenzhinweise, keine Hellmodus-Regeln,
 *    keine hartcodierte Master-Version.
 * 2. Browser-Prüfungen in Chrome Headless (CDP) über einen lokalen Server:
 *    - 52 CSS-Variablen je Scheme + kontextabhängiges --fh-label-scrim werden
 *      im gerenderten Dokument exakt mit tokens.json verglichen (VIS-01, Token-Ebene, 0 Toleranz).
 *    - DM Sans Regular/Bold werden tatsächlich geladen.
 *    - Kontrast an gerenderten Positionen: Token-Paare (4,5:1) und Text über
 *      dem Sternenhimmel (VIS-02-Teilnachweis; 3:1 groß / 4,5:1 normal) in allen
 *      7 Schemes; zusätzlich Fokusring-Kontrast (3:1).
 *    - 7 Token-Vorschau-Screenshots (1440×900), zweimal aufgenommen und
 *      byteidentisch verglichen; Galerie mit Master-Referenzbildern.
 *    - Keine externen Netzwerkanfragen, keine Browserfehler.
 *
 * Ausgabe:
 *   reports/phase-04/design-token-checks.json
 *   reports/screenshots/design-tokens/*.png, manifest.json, index.html
 *
 * Aufruf: node scripts/check-design-tokens.mjs
 */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer as createNetServer } from 'node:net';
import { spawn, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCssColor, normalizeCssColor } from './lib/design-token-color.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const MASTER_SHA256 = '44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d';
const REPORT_REL = 'reports/phase-04/design-token-checks.json';
const PREVIEW_REL = 'reports/phase-04/token-vorschau/index.html';
const SHOT_DIR_REL = 'reports/screenshots/design-tokens';
const SHOT_DIR = join(ROOT, SHOT_DIR_REL);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
// AUD-02: deterministischer Testmodus (keine Zeit-/Zufallsabhängigkeit im Testlauf).
const DET_SEED = 20261219;
const DET_FROZEN_MS = 1250;
const DET_INIT_SCRIPT = `(() => {
  let a = ${DET_SEED} >>> 0;
  Math.random = function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.__FHCC_DETERMINISTIC__ = { seed: ${DET_SEED}, algorithm: 'Mulberry32', frozenAtMs: ${DET_FROZEN_MS} };
})();`;
const NO_TRANSITIONS_JS = `(() => {
  if (document.getElementById('fhcc-deterministic-no-transitions')) return true;
  const s = document.createElement('style');
  s.id = 'fhcc-deterministic-no-transitions';
  s.textContent = '*,*::before,*::after{transition:none!important}';
  document.head.appendChild(s);
  return true;
})()`;
const FREEZE_JS = `(() => {
  const frozenAt = ${DET_FROZEN_MS};
  const animations = document.getAnimations();
  for (const a of animations) {
    try {
      const timing = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
      const end = timing && Number.isFinite(timing.endTime) ? timing.endTime : null;
      const at = end === null ? frozenAt : Math.max(0, Math.min(frozenAt, end - 1));
      a.pause();
      a.currentTime = at;
    } catch {}
  }
  return { animations: animations.length, frozenAtMs: frozenAt };
})()`;

const tokens = JSON.parse(readFileSync(join(ROOT, 'packages/design-tokens/src/generated/tokens.json'), 'utf8'));
const schemeNames = tokens.schemes.names;
const scrimToken = tokens.contextualTokens.find((t) => t.name === '--fh-label-scrim');
const expectedLabelScrim = Object.fromEntries(schemeNames.map((name) => {
  const override = scrimToken?.overrides.find((o) => o.schemes.includes(name));
  return [name, override ? override.value : scrimToken ? scrimToken.default.value : null];
}));

// Reine Rechnung für die bekannte Grenze (Gradient-Endpunkte, unabhängig von gerenderten Positionen).
const colorParseErrors = [];
function gradientColor(value, where) {
  const parsed = parseCssColor(value);
  if (!parsed.ok) { colorParseErrors.push({ where, value: value ?? null, error: parsed.error }); return null; }
  return parsed;
}
function luminance(c) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}
function contrastRatio(a, b) {
  const la = luminance(a); const lb = luminance(b); const hi = Math.max(la, lb); const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}
const gradientEndpoint = schemeNames.map((name) => {
  const vars = tokens.schemes.cssVariables[name];
  const top = gradientColor(vars['--spice-sidebar-alt'], `${name} --spice-sidebar-alt`);
  const bottom = gradientColor(vars['--spice-sidebar'], `${name} --spice-sidebar`);
  const checks = [];
  for (const key of ['--fh-page-ink', '--fh-hero-ink', '--fh-hero-muted', '--fh-page-muted', '--fh-footer-ink']) {
    const fg = gradientColor(vars[key], `${name} ${key}`);
    if (!fg || !top || !bottom) continue;
    const topRatio = contrastRatio(fg, top);
    const bottomRatio = contrastRatio(fg, bottom);
    checks.push({ token: key, foreground: vars[key], top: vars['--spice-sidebar-alt'], bottom: vars['--spice-sidebar'], ratioTop: Math.round(topRatio * 100) / 100, ratioBottom: Math.round(bottomRatio * 100) / 100, below3AtEndpoint: topRatio < 3 || bottomRatio < 3 });
  }
  return { scheme: name, checks };
});
const gradientEndpointNote = {
  method: 'Reine Hex-Rechnung gegen die Gradient-Endpunkte (oben/unten), OHNE gerenderte Position und OHNE --fh-label-scrim; ergänzt das bekannte VIS-02-Thema. Keine Farbänderung.',
  requiredLargeText: 3,
  checks: gradientEndpoint,
  below3AtEndpoint: gradientEndpoint.flatMap((s) => s.checks.filter((c) => c.below3AtEndpoint).map((c) => ({ scheme: s.scheme, token: c.token, ratioTop: c.ratioTop, ratioBottom: c.ratioBottom }))),
};
const checks = [];
const findings = [];
const failures = [];
function check(id, area, title, pass, evidence) {
  checks.push({ id, area, title, status: pass ? 'passed' : 'failed', evidence });
  if (!pass) failures.push(id);
  return pass;
}
function finding(id, area, title, evidence, consequence) {
  findings.push({ id, area, title, evidence, consequence });
}

// ---------- Statische Prüfungen ----------
const masterBytes = readFileSync(join(ROOT, MASTER_REL));
const masterSha = sha256(masterBytes);
check('TOK-01', 'Quelle', 'Design-Master unverändert (SHA-256, Größe)',
  masterSha === MASTER_SHA256 && masterBytes.length === 348905,
  { path: MASTER_REL, sha256: masterSha, bytes: masterBytes.length });

const buildCheck = spawnSync(process.execPath, [join(ROOT, 'scripts/build-design-tokens.mjs'), '--check'], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
const previewCheck = spawnSync(process.execPath, [join(ROOT, 'scripts/build-token-preview.mjs'), '--check'], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
check('TOK-02', 'Artefakte', 'Token-Artefakte und Vorschau sind aktuell und deterministisch aus dem Master erzeugt',
  buildCheck.status === 0 && previewCheck.status === 0,
  { tokens: (buildCheck.stdout || buildCheck.stderr || '').trim().split('\n').at(-1), preview: (previewCheck.stdout || previewCheck.stderr || '').trim().split('\n').at(-1), buildExit: buildCheck.status, previewExit: previewCheck.status });

const schemeSummary = schemeNames.map((name) => ({
  name,
  spice: Object.keys(tokens.schemes.spice[name] || {}).length,
  fh: Object.keys(tokens.schemes.fh[name] || {}).length,
  cssVars: Object.keys(tokens.schemes.cssVariables[name] || {}).length,
}));
check('TOK-03', 'Schemes', '7 StarryNight-Schemes mit je 23 --spice-* und 29 --fh-* (364 Werte), JS und CSS stimmen überein',
  tokens.schemes.crossCheck.jsCssEqual && tokens.schemes.crossCheck.mismatches.length === 0 && schemeSummary.length === 7 && schemeSummary.every((s) => s.spice === 23 && s.fh === 29 && s.cssVars === 52) && tokens.schemes.spiceKeys.length === 23 && tokens.schemes.fhKeys.length === 29,
  { schemes: schemeSummary, valuesTotal: schemeSummary.reduce((n, s) => n + s.cssVars, 0), jsCssEqual: tokens.schemes.crossCheck.jsCssEqual, mismatches: tokens.schemes.crossCheck.mismatches.length, jsLines: [tokens.schemes.sources.jsSpiceLine, tokens.schemes.sources.jsFhLine], cssLines: tokens.schemes.sources.cssSchemeLines });

const fontEvidence = tokens.typography.fontFaces.map((font) => {
  const abs = join(ROOT, font.file);
  const buf = existsSync(abs) ? readFileSync(abs) : null;
  return { id: font.id, file: font.file, weight: font.weight, bytes: buf?.length ?? null, sha256: buf ? sha256(buf) : null, expectedBytes: font.bytes, expectedSha256: font.sha256, exact: Boolean(buf) && buf.length === font.bytes && sha256(buf) === font.sha256 };
});
const fontMetaOk = tokens.typography.fontFaces.every((f) => f.licenseMetadata.includes('SIL Open Font License, Version 1.1') && f.copyright.includes('DM Sans Project Authors'));
check('TOK-04', 'Schriften', 'DM Sans Regular/Bold bytegenau aus dem Master extrahiert, Metadaten nennen SIL OFL 1.1',
  fontEvidence.length === 2 && fontEvidence.every((f) => f.exact) && fontMetaOk && fontEvidence.map((f) => f.weight).join(',') === '400,700 900',
  { fonts: fontEvidence, metadataOfl: fontMetaOk });

const notices = readFileSync(join(ROOT, 'packages/design-tokens/THIRD-PARTY-NOTICES.md'), 'utf8');
const masterHeader = masterBytes.toString('utf8').slice(0, 3000);
const noticeChecks = {
  starryNightMit: notices.includes('StarryNight by b-chen00 and laignelet16') && notices.includes('Copyright (c) 2019 morpheusthewhite') && notices.includes('MIT License'),
  shootingStar: notices.includes('Delroy Prithvi') && notices.includes('LYyJROR'),
  dmSansCopyright: notices.includes('Copyright 2014 The DM Sans Project Authors') && notices.includes('Version 4.004'),
  ofl21Lines: notices.includes('SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007') && notices.includes('TERMINATION') && notices.includes('DISCLAIMER'),
  masterHeaderPresent: masterHeader.includes('MIT License') && masterHeader.includes('Delroy Prithvi'),
};
check('TOK-05', 'Lizenzen', 'Drittpartei-Lizenzhinweise vollständig (StarryNight/Shooting Star MIT, DM Sans OFL 1.1, Copyright, Volltext)',
  Object.values(noticeChecks).every(Boolean), noticeChecks);

const categoryCounts = {
  baseTokens: tokens.baseTokens.length,
  colorLiterals: tokens.colorLiterals.length,
  spacing: tokens.spacing.scale.length,
  spacingFluid: tokens.spacing.fluid.length,
  radii: tokens.radii.length,
  shadows: tokens.shadows.length,
  effects: tokens.effects.length,
  typographySizes: tokens.typography.sizes.length,
  typographyWeights: tokens.typography.weights.length,
  typographyLineHeights: tokens.typography.lineHeights.length,
  typographyLetterSpacings: tokens.typography.letterSpacings.length,
  focus: tokens.focus.length,
  transitions: tokens.motion.transitions.length,
  animations: tokens.motion.animations.length,
  keyframes: tokens.motion.keyframes.length,
  durations: tokens.motion.durations.length,
  jsParameters: tokens.motion.jsParameters.length,
  reducedMotion: tokens.motion.reducedMotion.length,
};
check('TOK-06', 'Kategorien', 'Alle geforderten Tokengruppen sind extrahiert und dokumentiert (Farben, Abstände, Radien, Schatten, Typografie, Fokus, Bewegung)',
  categoryCounts.baseTokens > 0 && categoryCounts.spacing > 0 && categoryCounts.radii > 0 && categoryCounts.shadows > 0 && categoryCounts.typographySizes > 0 && categoryCounts.typographyWeights > 0 && categoryCounts.focus > 0 && categoryCounts.transitions > 0 && categoryCounts.animations > 0 && categoryCounts.keyframes > 0 && categoryCounts.durations > 0 && categoryCounts.jsParameters > 0 && categoryCounts.reducedMotion > 0,
  categoryCounts);

const tokensCss = readFileSync(join(ROOT, 'packages/design-tokens/styles/tokens.css'), 'utf8');
const previewHtml = readFileSync(join(ROOT, PREVIEW_REL), 'utf8');
const previewCss = readFileSync(join(ROOT, 'reports/phase-04/token-vorschau/preview.css'), 'utf8');
const staticHygiene = {
  tokensCssNoLightTheme: !/data-theme\s*=\s*light/.test(tokensCss),
  previewNoLightTheme: !/data-theme\s*=\s*light/.test(previewHtml + previewCss),
  noHardcodedMasterVersion: !/4\.2\.1-test\.7/.test(tokensCss + previewHtml + previewCss + readFileSync(join(ROOT, 'packages/design-tokens/src/generated/tokens.json'), 'utf8')),
  externalSubresourcesInPreview: (previewHtml.match(/<(?:script|link|img|iframe)[^>]+(?:src|href)="https?:/g) || []).length,
  previewLinksLocalOnly: !/https?:\/\/(?!127\.0\.0\.1)/.test(previewHtml.replace(/<script>[\s\S]*?<\/script>/g, '')),
  excludedLegacyRules: tokens.excludedLegacy.map((e) => ({ id: e.id, line: e.line, selector: e.selector })),
  tokensCssHasFh5FontFamily: tokensCss.includes('--fh5-font-family: DM, system-ui, sans-serif;'),
  tokensCssFontFaces: (tokensCss.match(/@font-face\s*\{/g) || []).length,
};
check('TOK-07', 'Hygiene', 'Keine Hellmodus-Altregeln, keine Master-Version, keine externen Ressourcen in Token-Artefakten/Vorschau',
  staticHygiene.tokensCssNoLightTheme && staticHygiene.previewNoLightTheme && staticHygiene.noHardcodedMasterVersion && staticHygiene.externalSubresourcesInPreview === 0 && staticHygiene.previewLinksLocalOnly && staticHygiene.tokensCssFontFaces === 2,
  staticHygiene);

// F2-AUD-01: Alle 7 Scrim-Werte erneut direkt aus dem Master lesen und normalisieren.
const scrimMaster = (() => {
  const masterLines = masterBytes.toString('utf8').split('\n');
  const defaultIdx = masterLines.findIndex((l) => l.includes('{--fh-label-scrim:'));
  const overrideIdx = masterLines.findIndex((l) => l.trim().startsWith('--fh-label-scrim:'));
  const defaultValue = defaultIdx >= 0 ? (/--fh-label-scrim:([^;}]+)/.exec(masterLines[defaultIdx]) || [])[1] : null;
  const overrideValue = overrideIdx >= 0 ? (/--fh-label-scrim:\s*([^;]+);/.exec(masterLines[overrideIdx]) || [])[1] : null;
  let overrideSelector = null;
  const overrideSchemes = [];
  if (overrideIdx > 0) {
    let j = overrideIdx - 1;
    while (j >= 0 && !masterLines[j].trim()) j--;
    overrideSelector = j >= 0 ? masterLines[j].trim() : null;
    if (overrideSelector) for (const m of overrideSelector.matchAll(/\[data-scheme="([^"]+)"\]/g)) overrideSchemes.push(m[1]);
  }
  const values = schemeNames.map((name) => {
    const isOverride = overrideSchemes.includes(name);
    const raw = isOverride ? overrideValue : defaultValue;
    const norm = normalizeCssColor(raw == null ? null : raw);
    const expected = expectedLabelScrim[name];
    const expectedNorm = normalizeCssColor(expected == null ? null : expected);
    return {
      scheme: name,
      source: isOverride ? 'override' : 'default',
      line: isOverride ? overrideIdx + 1 : defaultIdx + 1,
      masterValue: raw == null ? null : raw.trim(),
      normalized: norm.normalized,
      error: norm.ok ? null : norm.error,
      expectedValue: expected,
      matchesTokensJson: norm.ok && expectedNorm.ok && raw.trim() === expected.trim() && norm.normalized === expectedNorm.normalized,
    };
  });
  return {
    defaultLine: defaultIdx + 1,
    defaultRaw: defaultIdx >= 0 ? masterLines[defaultIdx].trim() : null,
    overrideLine: overrideIdx + 1,
    overrideSelectorLine: overrideIdx > 0 ? overrideIdx : null,
    overrideSelector,
    overrideSchemes,
    values,
  };
})();
const scrimMasterOk = scrimMaster.values.length === 7
  && scrimMaster.values.every((v) => v.matchesTokensJson && v.error === null)
  && scrimMaster.overrideSchemes.join(',') === 'Galaxy,Orange,Sky'
  && scrimMaster.defaultLine === 482 && scrimMaster.overrideLine === 484
  && colorParseErrors.length === 0;
check('TOK-08', 'Scrim', 'Alle 7 Scrim-Werte stimmen mit dem Design-Master überein und normalisieren gültig (58% -> 0,58; NaN/ungültige Werte sind Prüffehler)',
  scrimMasterOk, { master: scrimMaster, gradientColorErrors: colorParseErrors });

// ---------- Browser-Prüfungen ----------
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
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
const ALLOWED_PREFIXES = ['/reports/phase-04/token-vorschau/', '/packages/design-tokens/assets/fonts/'];
const server = createServer((req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') { res.writeHead(302, { Location: '/reports/phase-04/token-vorschau/' }); res.end(); return; }
    if (pathname.endsWith('/')) pathname += 'index.html';
    if (!ALLOWED_PREFIXES.some((p) => pathname.startsWith(p))) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not allowed'); return; }
    const file = normalize(join(ROOT, pathname));
    if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': statSync(file).size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    createReadStream(file).pipe(res);
  } catch {
    res.writeHead(500); res.end('error');
  }
});
const httpPort = await new Promise((res, rej) => { server.once('error', rej); server.listen(0, '127.0.0.1', () => res(server.address().port)); });
const baseUrl = `http://127.0.0.1:${httpPort}`;
const previewUrl = `${baseUrl}/${PREVIEW_REL}`;

if (!existsSync(SHOT_DIR)) mkdirSync(SHOT_DIR, { recursive: true });
const SCREEN_WIDTH = 1440;
const SCREEN_HEIGHT = 900;
const browserEvidence = { chrome: null, viewport: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT }, previewUrl: PREVIEW_REL, deterministicMode: { seed: DET_SEED, algorithm: 'Mulberry32', frozenAtMs: DET_FROZEN_MS, testHarnessMotions: 'transition:none, animation:none über html[data-deterministic="1"]; nur im Prüflauf' } };
const contrastResults = { tokenPairs: [], skyPositions: [], focus: [], failures: [] };
const browserChecks = {};
const screenshots = [];
const schemeSlugs = { Base: 'base', 'Cotton-candy': 'cotton-candy', Forest: 'forest', Galaxy: 'galaxy', Orange: 'orange', Sky: 'sky', Sunrise: 'sunrise' };
const masterRefs = {
  Base: '01-uebersicht-base-1440x900.png',
  'Cotton-candy': '23-uebersicht-cotton-candy-1440x900.png',
  Forest: '24-uebersicht-forest-1440x900.png',
  Galaxy: '14-uebersicht-galaxy-1440x900.png',
  Orange: '25-uebersicht-orange-1440x900.png',
  Sky: '15-uebersicht-sky-1440x900.png',
  Sunrise: '13-uebersicht-sunrise-1440x900.png',
};
let chrome = null;
let ws = null;
let profileDir = null;
try {
  const chromePath = findChrome();
  browserEvidence.chrome = chromePath;
  if (!chromePath) throw new Error('Chrome/Chromium nicht gefunden. CHROME_PATH setzen.');
  const debugPort = await freePort();
  profileDir = mkdtempSync(join(tmpdir(), 'fhcc5-tokens-'));
  chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profileDir}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
  let version;
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(`http://127.0.0.1:${debugPort}/json/version`); if (r.ok) { version = await r.json(); break; } } catch {}
    await sleep(150);
  }
  if (!version) throw new Error('Chrome DevTools nicht erreichbar.');
  browserEvidence.browser = version.Browser || '';
  ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let msgId = 1;
  const pending = new Map();
  const consoleMessages = [];
  const requests = [];
  let pageSession = null;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); return; }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleMessages.push({ type: 'console.error', text: m.params.args.map((a) => a.value ?? a.description ?? '').join(' ') });
    if (m.method === 'Runtime.exceptionThrown') consoleMessages.push({ type: 'exception', text: m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text });
    if (m.method === 'Network.requestWillBeSent' && (!pageSession || m.sessionId === pageSession)) requests.push(m.params.request.url);
  };
  const send = (method, params = {}, sessionId) => { const i = msgId++; ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); return new Promise((res, rej) => pending.set(i, { res, rej })); };
  const target = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  pageSession = sessionId;
  const S = (method, params) => send(method, params, sessionId);
  await S('Page.enable'); await S('Runtime.enable'); await S('DOM.enable'); await S('Network.enable');
  await S('Page.addScriptToEvaluateOnNewDocument', { source: DET_INIT_SCRIPT });
  await S('Emulation.setDeviceMetricsOverride', { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, deviceScaleFactor: 1, mobile: false });
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  const ev = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  async function openPreview(name) {
    await S('Page.navigate', { url: `${previewUrl}?scheme=${encodeURIComponent(name)}` });
    await sleep(550);
    await ev('document.fonts.ready.then(() => true)');
    await sleep(150);
    await ev("document.documentElement.dataset.deterministic='1'");
    await ev(NO_TRANSITIONS_JS);
    await ev(FREEZE_JS);
    await ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
    await sleep(100);
    return ev(FREEZE_JS);
  }
  async function capture() {
    const data = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    return Buffer.from(data.data, 'base64');
  }
  const varCheckScript = `(() => {
    const expected = ${JSON.stringify(tokens.schemes.cssVariables)};
    const expectedScrim = ${JSON.stringify(expectedLabelScrim)};
    const scheme = document.documentElement.dataset.fhScheme;
    const cs = getComputedStyle(document.documentElement);
    const mismatches = [];
    for (const [name, value] of Object.entries(expected[scheme] || {})) {
      const actual = cs.getPropertyValue(name).trim();
      if (actual !== value) mismatches.push({ name, expected: value, actual });
    }
    const parseCssColor = ${parseCssColor.toString()};
    const normalizeCssColor = ${normalizeCssColor.toString()};
    const scrimActualRaw = cs.getPropertyValue('--fh-label-scrim').trim();
    const scrimExpected = expectedScrim[scheme] ?? null;
    const actualNorm = normalizeCssColor(scrimActualRaw);
    const expectedNorm = scrimExpected === null ? { ok: false, normalized: null, error: 'missing-expected' } : normalizeCssColor(scrimExpected);
    const labelScrim = {
      expected: scrimExpected,
      actual: scrimActualRaw,
      normalizedActual: actualNorm.normalized,
      normalizedExpected: expectedNorm.normalized,
      actualError: actualNorm.error,
      expectedError: expectedNorm.error,
      valid: actualNorm.ok && expectedNorm.ok,
      matches: actualNorm.ok && expectedNorm.ok && actualNorm.normalized === expectedNorm.normalized,
    };
    return {
      scheme,
      labelScrim,
      selectValue: document.getElementById('theme')?.value ?? null,
      currentLabel: document.getElementById('current-scheme')?.textContent ?? null,
      checkedVars: Object.keys(expected[scheme] || {}).length,
      mismatches,
      fonts: [...document.fonts].map((f) => ({ family: f.family, weight: f.weight, status: f.status })),
      bodyFontFamily: getComputedStyle(document.body).fontFamily,
      tokenFontFamilyVar: cs.getPropertyValue('--fh5-font-family').trim(),
      fontsReady400: document.fonts.check('400 16px DM'),
      fontsReady700: document.fonts.check('700 16px DM'),
      viewport: { width: innerWidth, height: innerHeight },
    };
  })()`;
  const contrastScript = `(() => {
    const parseCssColor = ${parseCssColor.toString()};
    const parseColor = (text) => {
      const c = parseCssColor(text);
      if (!c.ok) throw new Error('Ungültige Farbe: ' + String(text) + ' (' + c.error + ')');
      return { r: c.r, g: c.g, b: c.b, a: c.a };
    };
    const hex = (text) => parseColor(text);
    const lum = (c) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    };
    const ratio = (a, b) => { const la = lum(a), lb = lum(b); const hi = Math.max(la, lb), lo = Math.min(la, lb); return (hi + 0.05) / (lo + 0.05); };
    const rgbText = (c) => 'rgb(' + Math.round(c.r) + ', ' + Math.round(c.g) + ', ' + Math.round(c.b) + ')';
    const pairs = [
      { id: 'panel-text', label: 'Panel-Text', fg: '#text-on-panel', bg: '#surface-panel', required: 4.5 },
      { id: 'panel-muted', label: 'Panel gedämpft', fg: '#text-on-panel-muted', bg: '#surface-panel', required: 4.5 },
      { id: 'row-text', label: 'Zeilen-Text', fg: '#text-on-row', bg: '#surface-row', required: 4.5 },
      { id: 'raised-text', label: 'Erhöhter Text', fg: '#text-on-raised', bg: '#surface-raised', required: 4.5 },
      { id: 'action-soft', label: 'Sekundärbutton', fg: '#text-action-soft', bg: '#sample-action-soft', required: 4.5 },
      { id: 'action', label: 'Aktionsbutton', fg: '#text-action', bg: '#sample-action', required: 4.5 },
      { id: 'action-hover', label: 'Aktionsbutton Hover', fg: '#text-action-hover', bg: '#sample-action-hover', required: 4.5 },
      { id: 'action-pressed', label: 'Aktionsbutton Gedrückt', fg: '#text-action-pressed', bg: '#sample-action-pressed', required: 4.5 },
      { id: 'pill-green', label: 'Status-Pill', fg: '#text-pill-green', bg: '#sample-pill-green', required: 4.5 },
    ];
    const tokenPairs = pairs.map((p) => {
      const fgEl = document.querySelector(p.fg), bgEl = document.querySelector(p.bg);
      if (!fgEl || !bgEl) return { ...p, pass: false, error: 'Element fehlt' };
      const fg = parseColor(getComputedStyle(fgEl).color), bg = parseColor(getComputedStyle(bgEl).backgroundColor);
      const value = ratio(fg, bg);
      return { id: p.id, label: p.label, selectorFg: p.fg, selectorBg: p.bg, foreground: getComputedStyle(fgEl).color, background: getComputedStyle(bgEl).backgroundColor, ratio: Math.round(value * 100) / 100, required: p.required, pass: value >= p.required };
    });
    const root = getComputedStyle(document.documentElement);
    const top = hex(root.getPropertyValue('--spice-sidebar-alt'));
    const bottom = hex(root.getPropertyValue('--spice-sidebar'));
    const vh = innerHeight;
    const bgAt = (y) => { const t = Math.max(0, Math.min(1, y / vh)); return { r: top.r + (bottom.r - top.r) * t, g: top.g + (bottom.g - top.g) * t, b: top.b + (bottom.b - top.b) * t, a: 1 }; };
    const composite = (over, under) => ({ r: over.r * over.a + under.r * (1 - over.a), g: over.g * over.a + under.g * (1 - over.a), b: over.b * over.a + under.b * (1 - over.a), a: 1 });
    const bgBehind = (el, y) => {
      // Der Himmel selbst liegt als fixierte Fläche hinter dem Inhalt; nur Zwischenflächen
      // innerhalb von <body> (z. B. --fh-label-scrim) werden über den Verlauf komponiert.
      let bg = bgAt(y);
      let node = el;
      while (node && node.nodeType === 1 && node !== document.body && node !== document.documentElement) {
        const bgc = parseColor(getComputedStyle(node).backgroundColor);
        if (bgc && bgc.a > 0) { bg = composite(bgc, bg); if (bgc.a >= 1) break; }
        node = node.parentElement;
      }
      return bg;
    };
    const skyProbes = [
      ['Marke stark', '.brand strong', 3],
      ['Marke klein', '.brand small', 4.5],
      ['Brotkrume', '.crumb', 4.5],
      ['Vorschau-Label', '.demo', 4.5],
      ['Hero-Überschrift', '.hero h1', 3],
      ['Hero-Status', '.hero .status', 4.5],
      ['Seitenüberschrift', '.page-head h1', 3],
      ['Seitenuntertitel', '.page-head p', 4.5],
      ['Fußzeile', '.footer span', 4.5],
    ];
    const skyPositions = skyProbes.map(([label, selector, required]) => {
      const el = document.querySelector(selector);
      if (!el) return { label, selector, pass: false, error: 'Element fehlt' };
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return { label, selector, pass: false, error: 'nicht sichtbar' };
      const cs = getComputedStyle(el);
      const fg = parseColor(cs.color);
      const rawSky = bgAt(r.top + r.height / 2);
      const bg = bgBehind(el, r.top + r.height / 2);
      const value = ratio(fg, bg);
      const inViewport = r.top >= 0 && r.bottom <= vh;
      const scrimCandidate = (() => { let n = el; while (n && n.nodeType === 1 && n !== document.body && n !== document.documentElement) { const c = parseColor(getComputedStyle(n).backgroundColor); if (c && c.a > 0 && c.a < 1) return { color: getComputedStyle(n).backgroundColor, alpha: c.a }; n = n.parentElement; } return null; })();
      return { label, selector, foreground: cs.color, backgroundApprox: rgbText(bg), rawSkyApprox: rgbText(rawSky), scrimOverlay: scrimCandidate && scrimCandidate.alpha < 1 ? scrimCandidate : null, position: { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), viewportHeight: vh }, inViewport, fontSize: cs.fontSize, fontWeight: cs.fontWeight, ratio: Math.round(value * 100) / 100, required, pass: value >= required && inViewport };
    });
    const focusAction = document.querySelector('#focus-action');
    const focusPage = document.querySelector('#focus-page');
    const themeEl = document.querySelector('#theme');
    const panelEl = document.querySelector('#surface-panel');
    const softEl = document.querySelector('#sample-action-soft');
    const focusChecks = [];
    if (focusAction && panelEl && softEl) {
      const oc = parseColor(getComputedStyle(focusAction).outlineColor);
      const panelBg = parseColor(getComputedStyle(panelEl).backgroundColor);
      const softBg = parseColor(getComputedStyle(softEl).backgroundColor);
      const v1 = ratio(oc, panelBg); const v2 = ratio(oc, softBg);
      focusChecks.push({ id: 'focus-action-outline-panel', label: 'Fokus action-outline auf Panel', outlineColor: getComputedStyle(focusAction).outlineColor, background: getComputedStyle(panelEl).backgroundColor, ratio: Math.round(v1 * 100) / 100, required: 3, pass: v1 >= 3 });
      focusChecks.push({ id: 'focus-action-outline-soft', label: 'Fokus action-outline auf action-soft', outlineColor: getComputedStyle(focusAction).outlineColor, background: getComputedStyle(softEl).backgroundColor, ratio: Math.round(v2 * 100) / 100, required: 3, pass: v2 >= 3 });
    }
    if (focusPage) {
      const oc = parseColor(getComputedStyle(focusPage).outlineColor);
      const pr = focusPage.getBoundingClientRect();
      const bg = bgBehind(focusPage, pr.top + pr.height / 2);
      const v = ratio(oc, bg);
      focusChecks.push({ id: 'focus-page-ink-sky', label: 'Fokus page-ink über Himmel (gerenderte Probe)', outlineColor: getComputedStyle(focusPage).outlineColor, backgroundApprox: rgbText(bg), position: { x: Math.round(pr.left + pr.width / 2), y: Math.round(pr.top + pr.height / 2), viewportHeight: vh }, ratio: Math.round(v * 100) / 100, required: 3, pass: v >= 3 });
    }
    return { tokenPairs, skyPositions, focusChecks, gradient: { top: root.getPropertyValue('--spice-sidebar-alt').trim(), bottom: root.getPropertyValue('--spice-sidebar').trim() } };
  })()`;

  const perScheme = [];
  const varMismatches = [];
  for (let idx = 0; idx < schemeNames.length; idx++) {
    const name = schemeNames[idx];
    const slug = schemeSlugs[name];
    const extraAnimations = await openPreview(name);
    const varResult = await ev(varCheckScript);
    varMismatches.push({ scheme: name, checked: varResult.checkedVars, mismatches: varResult.mismatches, labelScrim: varResult.labelScrim });
    const contrast = await ev(contrastScript);
    contrastResults.tokenPairs.push({ scheme: name, pairs: contrast.tokenPairs });
    contrastResults.skyPositions.push({ scheme: name, samples: contrast.skyPositions, gradient: contrast.gradient });
    contrastResults.focus.push({ scheme: name, checks: contrast.focusChecks });
    const first = await capture();
    const fileName = `${String(idx + 1).padStart(2, '0')}-token-vorschau-${slug}-${SCREEN_WIDTH}x${SCREEN_HEIGHT}.png`;
    writeFileSync(join(SHOT_DIR, fileName), first);
    // Zweiter Durchlauf von Grund auf (Determinismus, AUD-02).
    await openPreview(name);
    const second = await capture();
    const identical = Buffer.compare(first, second) === 0;
    screenshots.push({ scheme: name, file: `${SHOT_DIR_REL}/${fileName}`, width: SCREEN_WIDTH, height: SCREEN_HEIGHT, bytes: first.length, sha256: sha256(first), secondRunSha256: sha256(second), byteIdentical: identical, masterReference: `reports/screenshots/design-master/${masterRefs[name]}`, masterReferenceExists: existsSync(join(ROOT, 'reports/screenshots/design-master', masterRefs[name])), animationsFrozen: extraAnimations });
    perScheme.push({ name, varResult, contrast });
  }
  const externalRequests = [...new Set(requests)].filter((u) => !u.startsWith(baseUrl + '/'));
  const localRequests = [...new Set(requests)].filter((u) => u.startsWith(baseUrl + '/')).map((u) => u.slice(baseUrl.length));

  browserChecks.varsExact = varMismatches.every((s) => s.checked === 52 && s.mismatches.length === 0 && s.labelScrim?.valid === true && s.labelScrim?.matches === true);
  browserChecks.labelScrimChecks = varMismatches.length;
  browserChecks.labelScrimInvalid = varMismatches.filter((s) => s.labelScrim?.valid !== true).length;
  browserChecks.varsEvidence = varMismatches;
  browserChecks.fonts = perScheme.map((s) => ({ scheme: s.name, bodyFontFamily: s.varResult.bodyFontFamily, fontsReady400: s.varResult.fontsReady400, fontsReady700: s.varResult.fontsReady700, fonts: s.varResult.fonts }));
  browserChecks.fontsOk = perScheme.every((s) => {
    const loaded = s.varResult.fonts.filter((f) => f.status === 'loaded' && /DM/i.test(f.family));
    return s.varResult.bodyFontFamily.toLowerCase().includes('dm') && loaded.some((f) => f.weight === '400') && loaded.some((f) => f.weight === '700 900');
  });
  browserChecks.themeApplied = perScheme.every((s) => s.varResult.scheme === s.name && s.varResult.selectValue === s.name && s.varResult.currentLabel === s.name);
  browserChecks.themeEvidence = perScheme.map((s) => ({ scheme: s.name, dataset: s.varResult.scheme, select: s.varResult.selectValue, label: s.varResult.currentLabel }));
  browserChecks.viewport = perScheme.map((s) => ({ scheme: s.name, ...s.varResult.viewport }));
  browserChecks.externalRequests = externalRequests;
  browserChecks.localRequests = localRequests;
  browserChecks.consoleMessages = consoleMessages;
  browserChecks.networkOk = externalRequests.length === 0 && localRequests.some((u) => u.includes('/reports/phase-04/token-vorschau/index.html')) && localRequests.some((u) => u.includes('/packages/design-tokens/assets/fonts/'));
  browserChecks.deterministic = screenshots.every((s) => s.byteIdentical);

  const tokenPairFails = contrastResults.tokenPairs.flatMap((s) => s.pairs.filter((p) => !p.pass).map((p) => ({ scheme: s.scheme, ...p })));
  const skyFails = contrastResults.skyPositions.flatMap((s) => s.samples.filter((p) => !p.pass).map((p) => ({ scheme: s.scheme, ...p })));
  const focusFails = contrastResults.focus.flatMap((s) => s.checks.filter((p) => !p.pass).map((p) => ({ scheme: s.scheme, ...p })));
  contrastResults.failures = [...tokenPairFails, ...skyFails, ...focusFails];

  check('VIS-TOKEN-01', 'Token-Gleichheit', '52 CSS-Variablen je Scheme (364 Werte) und kontextabhängiges --fh-label-scrim stimmen im gerenderten Dokument exakt mit tokens.json/Master überein (0 Toleranz)',
    browserChecks.varsExact && browserChecks.themeApplied,
    { comparedValues: 364, labelScrimChecks: browserChecks.labelScrimChecks, schemes: browserChecks.varsEvidence, themeApplied: browserChecks.themeEvidence });
  check('FONT-BROWSER-01', 'Schriften', 'DM Sans Regular (400) und Bold (700–900) werden in der Vorschau tatsächlich geladen',
    browserChecks.fontsOk, browserChecks.fonts);
  check('KON-TOK-01', 'Kontrast', 'Token-Paare (Panel, Zeile, erhöht, Buttons, Pill) erfüllen 4,5:1 in allen 7 Schemes',
    tokenPairFails.length === 0,
    { schemesChecked: schemeNames.length, pairsPerScheme: perScheme[0]?.contrast.tokenPairs.length ?? 0, failures: tokenPairFails, valuesByScheme: contrastResults.tokenPairs });
  check('KON-TOK-02', 'Kontrast', 'Text über dem Sternenhimmel erfüllt an gerenderten Positionen der Token-Vorschau die WCAG-AA-Schwelle (3:1 groß / 4,5:1 normal) in allen 7 Schemes (VIS-02-Teilnachweis)',
    skyFails.length === 0,
    { schemesChecked: schemeNames.length, positionsPerScheme: perScheme[0]?.contrast.skyPositions.length ?? 0, failures: skyFails, method: 'Tatsächliche Position (getBoundingClientRect) und berechnete Textfarbe im Vorschau-Dokument; Hintergrund als tatsächlicher --sky-grad-Verlauf an dieser Position (Methode der Master-Baseline KON-02), in Galaxy/Orange/Sky mit dem gerenderten --fh-label-scrim der exponierten Labels komponiert.', valuesByScheme: contrastResults.skyPositions });
  check('KON-TOK-03', 'Kontrast', 'Fokusring-Kontrast (nicht-textlich) erfüllt 3:1 an gerenderten Positionen in allen 7 Schemes',
    focusFails.length === 0,
    { schemesChecked: schemeNames.length, checksPerScheme: perScheme[0]?.contrast.focusChecks.length ?? 0, failures: focusFails, valuesByScheme: contrastResults.focus });
  check('VIS-DET-01', 'Determinismus', 'Alle 7 Token-Vorschau-Screenshots sind bei erneutem Laden byteidentisch (AUD-02)',
    browserChecks.deterministic && screenshots.length === 7 && screenshots.every((s) => s.masterReferenceExists),
    { screenshots: screenshots.map((s) => ({ scheme: s.scheme, file: s.file, sha256: s.sha256, secondRunSha256: s.secondRunSha256, byteIdentical: s.byteIdentical, masterReferenceExists: s.masterReferenceExists })) });
  check('NET-TOK-01', 'Netzwerk', 'Vorschau lädt nur lokale Dateien (kein externer Aufruf), keine Browserfehler',
    browserChecks.networkOk && consoleMessages.length === 0,
    { externalRequests, localRequests, consoleMessages });

  // Vergleichsgalerie und Manifest
  const galleryRows = screenshots.map((s) => `
    <section class="scheme">
      <h2>${s.scheme}</h2>
      <div class="pair">
        <figure><figcaption>Master-Referenz (1440×900)</figcaption><a href="../design-master/${masterRefs[s.scheme]}"><img src="../design-master/${masterRefs[s.scheme]}" alt="Master ${s.scheme}" loading="lazy"></a></figure>
        <figure><figcaption>Token-Vorschau P04-02 (1440×900) – ${s.sha256.slice(0, 12)}… · byteidentisch: ${s.byteIdentical ? 'ja' : 'nein'}</figcaption><a href="${s.file.split('/').pop()}"><img src="${s.file.split('/').pop()}" alt="Token-Vorschau ${s.scheme}" loading="lazy"></a></figure>
      </div>
    </section>`).join('');
  const galleryHtml = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FHCC 5.0 – P04-02 Token-Vergleichsansichten</title>
<style>body{margin:0;background:#0d0e25;color:#f7f7ff;font-family:system-ui,sans-serif;padding:24px}h1{margin:0 0 6px;font-size:24px}p{color:#b3b7d9;margin:0 0 18px}.scheme{margin:0 0 28px}h2{font-size:18px;margin:0 0 8px}.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px}figure{margin:0;background:#1b1d49;border:1px solid #303363;border-radius:12px;padding:8px}figcaption{font-size:12px;color:#b3b7d9;margin-bottom:6px}img{display:block;width:100%;height:auto;border-radius:6px}a{color:#bbafff}@media(max-width:900px){.pair{grid-template-columns:1fr}}</style></head>
<body><h1>Token-Vergleichsansichten – P04-02</h1>
<p>Links: unveränderte Master-Referenz. Rechts: Token-Vorschau aus extrahierten Tokens (keine Komponenten-/Designabnahme, kein Pixelvergleich der späteren App). Deterministischer Testmodus, Scheme ${schemeNames.join(', ')}. Matrix: <a href="../../phase-04/TOKEN-MATRIX.md">TOKEN-MATRIX.md</a> · Prüfbericht: <a href="../../phase-04/P04-02-PRUEFBERICHT.md">P04-02-PRUEFBERICHT.md</a> · Vorschau: <a href="../../phase-04/token-vorschau/index.html">index.html</a></p>
${galleryRows}
</body></html>`;
  writeFileSync(join(SHOT_DIR, 'index.html'), galleryHtml);
  const manifest = {
    schema: 1,
    generator: 'scripts/check-design-tokens.mjs',
    requirement: 'P04-02 / VIS-02-Teilnachweis / AUD-02',
    master: { path: MASTER_REL, sha256: masterSha, bytes: masterBytes.length },
    deterministicMode: browserEvidence.deterministicMode,
    viewport: browserEvidence.viewport,
    screenshots: screenshots.map((s) => ({
      scheme: s.scheme,
      file: s.file,
      width: s.width,
      height: s.height,
      bytes: s.bytes,
      sha256: s.sha256,
      secondRunSha256: s.secondRunSha256,
      byteIdentical: s.byteIdentical,
      masterReference: s.masterReference,
      masterReferenceExists: s.masterReferenceExists,
    })),
    gallery: `${SHOT_DIR_REL}/index.html`,
    preview: `${PREVIEW_REL}`,
  };
  writeFileSync(join(SHOT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
} catch (err) {
  check('BROWSER-01', 'Browser', 'Chrome-Prüfung der Token-Vorschau startet und läuft fehlerfrei', false, { error: err instanceof Error ? err.message : String(err) });
} finally {
  try { if (ws) ws.close(); } catch {}
  try { if (chrome) chrome.kill(); } catch {}
  try { if (profileDir) rmSync(profileDir, { recursive: true, force: true }); } catch {}
  await new Promise((res) => server.close(() => res()));
}

// ---------- Befunde und offene Punkte ----------
finding('F-TOK-01', 'Abgrenzung', 'Token-Vorschau ist keine Komponenten- oder App-Abnahme',
  'Die Vorschau demonstriert ausschließlich Tokens (Farben, Typografie, Skalen, Fokus, Bewegung). Komponenten, Layout und echte App-Positionen entstehen erst ab P04-04 und werden erst nach F5 eingebaut.',
  'VIS-02 und ACC-07 sind für die Token-Vorschau nur als Teilnachweis belegt; die vollständige VIS-02- und ACC-07-Prüfung an allen echten App-Positionen (inkl. Sternenfeld, Dialoge, Flyouts, Module) bleibt verpflichtend offen.');
finding('F-TOK-02', 'Abgrenzung', 'Farb-Literale außerhalb der Scheme-Tokens sind dokumentiert, aber noch nicht semantisch benannt',
  `${tokens.colorLiterals.length} eindeutige Farb-Literale (z. B. feste Overlays/Schatten) stehen mit Quellzeilen in der Matrix. Sie wurden nicht verändert und nicht in neue Schemefarben umgedeutet.`,
  'Bei P04-04 muss jede Verwendung auf Masterquelle und Token-ID zurückgeführt werden; keine stillschweigende Ersetzung.');
finding('F-TOK-03', 'Grenze', 'Kontrast über dem Himmel hängt vom Gradient-Endpunkt ab (bekanntes VIS-02-Thema)',
  { text: `An tatsächlich gerenderten Positionen der Vorschau bestehen alle Text- und Fokusprüfungen (in Galaxy/Orange/Sky mit --fh-label-scrim unter den exponierten Labels). Die rein rechnerische Prüfung gegen die Gradient-Endpunkte (ohne gerenderte Position und ohne Scrim) ergibt Werte unter 3:1 an Endpunkten: ${gradientEndpointNote.below3AtEndpoint.map((f) => `${f.scheme} ${f.token} ${Math.min(f.ratioTop, f.ratioBottom)}:1`).join(', ')}. Für exponierte Labels mindert der Master das Risiko über --fh-label-scrim; andere Positionen sind in der App gesondert zu prüfen.`,
    below3AtEndpoint: gradientEndpointNote.below3AtEndpoint },
  'Unverändert als VIS-02-Beobachtung dokumentiert; keine eigenmächtige Farbänderung. Bei künftigen Komponenten über dem unteren Himmel ist die Position gesondert zu prüfen.');
finding('F-TOK-04', 'Lizenz', 'Drittteil-Lizenzdatei der Anwendung noch offen (A-07)',
  'Die vollständigen Hinweise (StarryNight/Shooting Star MIT, DM Sans OFL 1.1 inkl. Volltext) liegen in packages/design-tokens/THIRD-PARTY-NOTICES.md; die App-eigene Drittteil-Lizenzdatei entsteht erst mit P04-10.',
  'Vor Auslieferung (P04-10) sind die Hinweise in die Anwendung zu übernehmen.');
finding('F-TOK-05', 'Daten', 'Unbenutzte/altbestandliche Basistokens und Feldmetadaten bleiben transparent',
  'Die Matrix führt effektive :root-Tokens inklusive solcher mit 0 Verwendungen (z. B. --warning) sowie die nicht erreichbaren Hellmodus-Regeln (ausgeschlossen). Fehlende Feldtypen/Validierungen/Abhängigkeiten laut AUD-01 bleiben offen und wurden nicht erfunden.',
  'Keine funktionale Obergrenze aus 521 Feldern; Pflege in Phase 06.');

const passed = checks.filter((c) => c.status === 'passed').length;
const report = {
  schema: 1,
  generator: 'scripts/check-design-tokens.mjs',
  requirement: 'P04-02 – Design-Tokens, A-11-Kontrast (soweit im Arbeitspaket möglich), VIS-01 (Token-Ebene), VIS-02-Teilnachweis, AUD-02',
  source: { master: MASTER_REL, sha256: masterSha, bytes: masterBytes.length, lines: tokens.source.lines },
  browser: browserEvidence,
  summary: {
    checksTotal: checks.length,
    checksPassed: passed,
    checksFailed: checks.filter((c) => c.status === 'failed').map((c) => c.id),
    schemesChecked: schemeNames.length,
    tokenValuesCompared: 364,
    tokenVarMismatches: browserChecks.varsEvidence ? browserChecks.varsEvidence.flatMap((s) => s.mismatches).length : null,
    labelScrimChecks: browserChecks.labelScrimChecks ?? 0,
    labelScrimMismatches: browserChecks.varsEvidence ? browserChecks.varsEvidence.filter((s) => !s.labelScrim?.matches).length : null,
    labelScrimInvalid: browserChecks.labelScrimInvalid ?? null,
    tokenContrastPairsChecked: contrastResults.tokenPairs.reduce((n, s) => n + s.pairs.length, 0),
    skyPositionsChecked: contrastResults.skyPositions.reduce((n, s) => n + s.samples.length, 0),
    focusChecks: contrastResults.focus.reduce((n, s) => n + s.checks.length, 0),
    screenshots: screenshots.length,
    screenshotsByteIdentical: screenshots.filter((s) => s.byteIdentical).length,
    contrastFailures: contrastResults.failures.length,
    findings: findings.length,
    open: ['VIS-02 und ACC-07 (vollständige Kontrastprüfung an App-Positionen, verpflichtend offen ab P04-04/P04-06/P04-11)', 'VIS-01..VIS-08 Komponentenvergleich (ab P04-04/P04-11)', 'F5-Einbau in apps/desktop (erst nach F2)', 'P04-03 nicht begonnen (F2 ausstehend)'],
  },
  checks,
  contrast: {
    tokenPairs: contrastResults.tokenPairs,
    skyPositions: contrastResults.skyPositions,
    focus: contrastResults.focus,
    failures: contrastResults.failures,
    gradientEndpoint: gradientEndpointNote,
  },
  browserChecks,
  screenshots,
  findings,
  notes: [
    'Kontrastwerte der Token-Paare werden aus tatsächlich gerenderten computed styles in der Token-Vorschau berechnet (WCAG-AA 4,5:1).',
    'Text über dem Himmel: Position aus getBoundingClientRect, Farbe aus computed style, Hintergrund aus dem tatsächlichen linearen --sky-grad-Verlauf an dieser Position (Methode der Master-Baseline KON-02), in Galaxy/Orange/Sky mit dem tatsächlich gerenderten --fh-label-scrim der exponierten Labels komponiert; Position muss im 1440×900-Viewport sichtbar sein.',
    'Fokusring-Kontrast ist eine zusätzliche nicht-textliche Prüfung (3:1); Fokusfarben und Positionen stammen aus den extrahierten Fokusregeln.',
    'Die Token-Vorschau enthält kein Sternenfeld (Canvas-Animation ist nicht Teil der Tokens) und ist keine Komponentenfreigabe.',
    'F2-AUD-01: Prozentuale Alpha-Werte werden korrekt normalisiert (rgb(0 0 0 / 58%) -> rgba(0,0,0,0.58)); NaN und ungültige Farbwerte werden ausdrücklich als Prüffehler gewertet (kein stilles Überspringen).',
    'F2-AUD-03: Die vollständige VIS-02- und ACC-07-Prüfung an späteren App-Positionen bleibt verpflichtend offen; keine Farb- oder Designänderung.',
    'Der Master wurde nicht verändert; keine produktiven Daten, keine Discord-Verbindung, keine Systemeinstellungen geändert.',
  ],
};
mkdirSync(join(ROOT, 'reports/phase-04'), { recursive: true });
writeFileSync(join(ROOT, REPORT_REL), JSON.stringify(report, null, 2) + '\n');
console.log(`[design-tokens-check] ${passed}/${checks.length} Prüfungen bestanden, Fehler: ${report.summary.checksFailed.join(', ') || 'keine'}`);
for (const c of checks) console.log(`  [${c.status === 'passed' ? 'OK' : 'FAIL'}] ${c.id} ${c.title}`);
console.log(`  Schemes: ${schemeNames.length}, Variablen verglichen: 364 (Abweichungen: ${report.summary.tokenVarMismatches}), Kontrastpaare: ${report.summary.tokenContrastPairsChecked}, Himmelspositionen: ${report.summary.skyPositionsChecked}, Fokus: ${report.summary.focusChecks}, Screenshots: ${screenshots.length} (byteidentisch: ${report.summary.screenshotsByteIdentical}/${screenshots.length})`);
if (report.summary.checksFailed.length) process.exit(1);
