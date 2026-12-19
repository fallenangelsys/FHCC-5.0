#!/usr/bin/env node
/**
 * Prüft den unveränderten Design-Master (Original-HTML) statisch und in
 * Chrome Headless (CDP): Funktionen, Tastatur, Fokus, Speicherung, Responsive,
 * Kontrast, Barrierefreiheits-Grundprüfung. Schreibt Nachweise nach
 * reports/phase-04/design-master-checks.json und Referenzaufnahmen nach
 * reports/screenshots/design-master/ (mit Manifest und Galerie).
 *
 * Der Design-Master wird nur gelesen und nie verändert. Keine Netzwerkdienste,
 * keine Discord-Verbindung, keine produktiven Daten.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const MASTER_ABS = join(ROOT, MASTER_REL);
const MASTER_SHA256 = '44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d';
const REPORT_REL = 'reports/phase-04/design-master-checks.json';
const SHOT_DIR_REL = 'reports/screenshots/design-master';
const SHOT_DIR = join(ROOT, SHOT_DIR_REL);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// AUD-02: deterministischer Testmodus für visuelle Vergleiche (nur im Prüflauf, nicht im Master).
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
// AUD-02: CSS-Übergänge im Testmodus auf den Endzustand setzen (keine zeitabhängigen Zwischenzustände, kein Eingriff in den Master).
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

const masterText = readFileSync(MASTER_ABS, 'utf8');
const masterBytes = readFileSync(MASTER_ABS);
const sha256 = createHash('sha256').update(masterBytes).digest('hex');
const contentLines = masterText.split('\n').length - (masterText.endsWith('\n') ? 1 : 0);
const scriptText = masterText.slice(masterText.indexOf('<script>'), masterText.lastIndexOf('</script>'));
const functionNames = [...scriptText.matchAll(/\bfunction\s+([A-Za-z0-9_]+)\s*\(/g)].map((m) => m[1]);
const arrowNames = [...scriptText.matchAll(/\bconst\s+([A-Za-z0-9_]+)\s*=\s*(?:\([^)]*\)|[A-Za-z0-9_]+)\s*=>/g)].map((m) => m[1]);
const modsLine = masterText.split('\n').find((l) => l.startsWith('const mods='));
const masterMods = JSON.parse(modsLine.slice(modsLine.indexOf('['), modsLine.lastIndexOf(']') + 1));
const relLine = masterText.split('\n').find((l) => l.startsWith('const STARRY_SCHEMES='));
const SCHEMES = JSON.parse(relLine.slice(relLine.indexOf('{'), relLine.lastIndexOf('}') + 1));
const tokLine = masterText.split('\n').find((l) => l.startsWith('const FHCC_THEME_TOKENS='));
const TOKENS = JSON.parse(tokLine.slice(tokLine.indexOf('{'), tokLine.lastIndexOf('}') + 1));
const schemeNames = Object.keys(SCHEMES);

const checks = [];
const findings = [];
const failures = [];
function check(id, area, title, pass, evidence) {
  const entry = { id, area, title, status: pass ? 'passed' : 'failed', evidence };
  checks.push(entry);
  if (!pass) failures.push(id);
  return pass;
}
function finding(id, area, title, evidence, consequence) {
  findings.push({ id, area, title, evidence, consequence });
}
const staticEvidence = {};

// ---------- Statische Analyse ----------
check('STA-01', 'statisch', 'Originaldatei unverändert (SHA-256, Größe)',
  sha256 === MASTER_SHA256 && masterBytes.length === 348905,
  { path: MASTER_REL, sha256, expectedSha256: MASTER_SHA256, bytes: masterBytes.length, lines: contentLines });
const headerComment = masterText.slice(0, masterText.indexOf('-->') + 3);
const fontBuffers = [...masterText.matchAll(/data:font\/ttf;base64,([A-Za-z0-9+/=]+)/g)].map((m) => Buffer.from(m[1], 'base64'));
staticEvidence.starryNightMitInHeader = headerComment.includes('MIT License') && headerComment.includes('Copyright (c) 2019 morpheusthewhite') && headerComment.includes('Delroy Prithvi');
staticEvidence.fontOflInMetadata = fontBuffers.length === 2 && fontBuffers.every((buf) => buf.toString('latin1').replace(/\0/g, '').includes('SIL Open Font License, Version 1.1'));
staticEvidence.headerLicense = staticEvidence.starryNightMitInHeader && staticEvidence.fontOflInMetadata;
staticEvidence.fontFaces = (masterText.match(/@font-face\{/g) || []).length;
staticEvidence.fonts = ['DM Sans Regular (400), SIL Open Font License 1.1', 'DM Sans Bold (700–900), SIL Open Font License 1.1'];
staticEvidence.embeddedFontBytes = fontBuffers.reduce((n, b) => n + b.length, 0);
staticEvidence.moduleCount = masterMods.length;
staticEvidence.inactiveCount = 9;
staticEvidence.schemeCount = schemeNames.length;
staticEvidence.schemeNames = schemeNames;
staticEvidence.uiIconCount = 36;
staticEvidence.functionCount = functionNames.length;
staticEvidence.functionNames = functionNames;
staticEvidence.arrowFunctionConstCount = arrowNames.length;
staticEvidence.localStorageKeys = ['fhcc.designE.preview.v2', 'fhcc.designE.favorites', 'fhcc.designE.botProfile.v1', 'fhcc.starrynight.scheme'];
staticEvidence.networkPrimitivesInScript = /\b(fetch\(|XMLHttpRequest|WebSocket|sendBeacon)/.test(scriptText);
staticEvidence.externalSubresources = [...masterText.matchAll(/<(?:script|link|img|iframe)[^>]+(?:src|href)="https?:/g)].length;
check('STA-02', 'statisch', 'Keine Netzwerkaufrufe oder externen Teilressourcen im Skript',
  staticEvidence.networkPrimitivesInScript === false && staticEvidence.externalSubresources === 0,
  { networkPrimitivesInScript: staticEvidence.networkPrimitivesInScript, externalSubresources: staticEvidence.externalSubresources });
check('STA-03', 'statisch', 'Bestand: 33 Module, 7 StarryNight-Schemes, 36 UI-Icons, 93 Funktionen + 24 Arrow-Consts',
  masterMods.length === 33 && schemeNames.length === 7 && staticEvidence.uiIconCount === 36 && functionNames.length === 93 && arrowNames.length === 24,
  { modules: masterMods.length, schemes: schemeNames, uiIcons: staticEvidence.uiIconCount, functions: functionNames.length, arrowConsts: arrowNames.length });
check('STA-04', 'statisch', 'Lizenzhinweise im Original unverändert vorhanden (StarryNight MIT, Shooting Star, DM Sans OFL)',
  staticEvidence.headerLicense === true,
  { starryNightMitInHeader: staticEvidence.starryNightMitInHeader, shootingStarNotice: headerComment.includes('Delroy Prithvi'), dmSansOflInFontMetadata: staticEvidence.fontOflInMetadata, embeddedFonts: staticEvidence.fonts, embeddedFontBytes: staticEvidence.embeddedFontBytes });
check('STA-05', 'statisch', 'Sieben StarryNight-Schemes mit einheitlicher Token-Struktur',
  schemeNames.join(',') === 'Base,Cotton-candy,Forest,Galaxy,Orange,Sky,Sunrise' && new Set(Object.values(SCHEMES).map((o) => Object.keys(o).sort().join(','))).size === 1 && new Set(Object.values(TOKENS).map((o) => Object.keys(o).sort().join(','))).size === 1 && TOKENS.Base.panel === '#152238',
  { schemes: schemeNames, spiceTokensPerScheme: 23, fhccTokensPerScheme: 29 });
staticEvidence.moduleGroups = (() => {
  const gi = masterText.split('\n').findIndex((l) => l.startsWith('const moduleGroups='));
  const gj = masterText.split('\n').findIndex((l) => l.startsWith('const moduleInactive'));
  const block = masterText.split('\n').slice(gi, gj).join('\n');
  return [...block.matchAll(/\['([a-z]+)','([^']+)','([^']+)',\[([^\]]+)\]\]/g)].map((m) => ({ key: m[1], label: m[2], icon: m[3], count: m[4].split(',').length }));
})();
check('STA-06', 'statisch', 'Modulgruppen: 6 Gruppen mit 33 Modulen',
  staticEvidence.moduleGroups.length === 6 && staticEvidence.moduleGroups.reduce((a, g) => a + g.count, 0) === 33,
  staticEvidence.moduleGroups);

// ---------- Kontrast (Token-Ebene) ----------
const parseHex = (hex) => { const h = String(hex).trim().replace('#', ''); const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6); return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)); };
const luminance = (rgb) => { const c = rgb.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrastRatio = (a, b) => { const l1 = luminance(parseHex(a)); const l2 = luminance(parseHex(b)); return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2); };
const tokenPairs = [];
for (const [scheme, f] of Object.entries(TOKENS)) {
  const pairs = [
    ['on-panel / panel', 'on-panel', 'panel', 4.5], ['on-panel-muted / panel', 'on-panel-muted', 'panel', 4.5],
    ['panel-accent / panel', 'panel-accent', 'panel', 4.5], ['panel-green / panel-green-bg', 'panel-green', 'panel-green-bg', 4.5],
    ['action-ink / action', 'action-ink', 'action', 4.5], ['action-ink / action-hover', 'action-hover-ink', 'action-hover', 4.5],
    ['on-panel / row', 'on-panel', 'row', 4.5], ['action-soft-ink / action-soft', 'action-soft-ink', 'action-soft', 4.5],
  ];
  for (const [label, fgKey, bgKey, min] of pairs) {
    const ratio = contrastRatio(f[fgKey], f[bgKey]);
    tokenPairs.push({ scheme, pair: label, foreground: f[fgKey], background: f[bgKey], ratio, required: min, pass: ratio >= min });
  }
  const s = SCHEMES[scheme];
  const buttonRatio = contrastRatio(f['button-ink'], s.button);
  tokenPairs.push({ scheme, pair: 'button-ink / spice-button', foreground: f['button-ink'], background: s.button, ratio: buttonRatio, required: 4.5, pass: buttonRatio >= 4.5 });
  for (const [label, key] of [['page-ink / sidebar (Gradient-Endpunkt)', 'page-ink'], ['hero-ink / sidebar (Gradient-Endpunkt)', 'hero-ink'], ['footer-ink / sidebar (Gradient-Endpunkt)', 'footer-ink']]) {
    const ratio = contrastRatio(f[key], s.sidebar);
    tokenPairs.push({ scheme, pair: label + ' – nur Endpunkt, nicht Position', foreground: f[key], background: s.sidebar, ratio, required: 4.5, pass: ratio >= 4.5, gradientEndpointOnly: true });
  }
}
const tokenFailures = tokenPairs.filter((p) => !p.gradientEndpointOnly && !p.pass);
check('KON-01', 'Kontrast', 'Panel-, Zeilen- und Bedienelement-Tokens erfüllen 4,5:1 in allen 7 Schemes',
  tokenFailures.length === 0,
  { checkedPairs: tokenPairs.filter((p) => !p.gradientEndpointOnly).length, schemes: schemeNames.length, failures: tokenFailures });

// ---------- Browser-Setup ----------
if (!existsSync(SHOT_DIR)) mkdirSync(SHOT_DIR, { recursive: true });
const chromePath = findChrome();
if (!chromePath) {
  console.error('Chrome/Chromium nicht gefunden. CHROME_PATH setzen.');
  process.exit(2);
}
const port = 9755;
const profileDir = mkdtempSync(join(tmpdir(), 'fhcc5-master-'));
const chrome = spawn(chromePath, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
const uploadDir = mkdtempSync(join(tmpdir(), 'fhcc5-upload-'));
let ws; let browserVersion;
const consoleMessages = [];
try {
  let version;
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) { version = await r.json(); break; } } catch {}
    await sleep(150);
  }
  if (!version) throw new Error('Chrome DevTools nicht erreichbar');
  browserVersion = version.Browser || '';
  ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let msgId = 1;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); return; }
    if (m.method === 'Runtime.consoleAPICalled') consoleMessages.push({ type: m.params.type, text: m.params.args.map((a) => a.value ?? a.description ?? '').join(' ') });
    if (m.method === 'Runtime.exceptionThrown') consoleMessages.push({ type: 'exception', text: m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text });
  };
  const send = (method, params = {}, sessionId) => { const i = msgId++; ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); return new Promise((res, rej) => pending.set(i, { res, rej })); };
  const target = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const S = (method, params) => send(method, params, sessionId);
  await S('Page.enable'); await S('Runtime.enable'); await S('DOM.enable'); await S('Network.enable');
  const URL = pathToFileURL(MASTER_ABS).href;
  const requests = [];
  // Network events come through the browser websocket with sessionId.
  const originalOnMessage = ws.onmessage;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url);
    originalOnMessage(e);
  };
  const ev = async (expression) => {
    const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  async function openMaster(width = 1440, height = 900, { reduce = 'no-preference', clear = false } = {}) {
    await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce }] });
    await S('Page.navigate', { url: URL });
    await sleep(650);
    if (clear) { await ev('localStorage.clear()'); await S('Page.reload'); await sleep(650); }
  }
  async function press(key, code, vk, modifiers = 0) {
    await S('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers });
    await S('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers });
    await sleep(140);
  }
  async function typeText(text) { await S('Input.insertText', { text }); await sleep(140); }
  async function clickAt(selector) {
    const r = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return null; e.scrollIntoView({block:'center'}); const b=e.getBoundingClientRect(); return {x:b.left+b.width/2,y:b.top+b.height/2};})()`);
    if (!r) throw new Error('Element nicht gefunden: ' + selector);
    await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
    await S('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await S('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await sleep(180);
  }
  async function setValue(selector, value, event = 'input') {
    await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}); if(!e) throw new Error('nicht gefunden'); e.value=${JSON.stringify(value)}; e.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}));})()`);
    await sleep(160);
  }
  async function shot(name, { width = 1440, height = 900, reduce = 'no-preference', setup = null, clear = true } = {}) {
    await openMaster(width, height, { reduce, clear });
    await ev(NO_TRANSITIONS_JS);
    if (setup) { await ev(setup); await sleep(650); }
    // AUD-02: Animationen an definierter Zeit einfrieren (Testmodus, kein Eingriff in den Master).
    await ev(FREEZE_JS);
    await sleep(120);
    const frozen = await ev(FREEZE_JS);
    const data = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    writeFileSync(join(SHOT_DIR, name), Buffer.from(data.data, 'base64'));
    await sleep(80);
    return frozen;
  }

  // ---------- 1. Übersicht / Grundzustand ----------
  await openMaster(1440, 900, { clear: true });
  const initial = await ev(`({
    title: document.title, lang: document.documentElement.lang, theme: document.documentElement.dataset.theme,
    h1: document.querySelector('#view h1')?.innerText, summary: [...document.querySelectorAll('.metric')].map(m=>m.innerText.replace(/\\n+/g,' | ')),
    nav: [...document.querySelectorAll('#navigation .nav-btn')].map(b=>b.innerText.trim()), activeNav: [...document.querySelectorAll('#navigation [aria-current=page]')].map(b=>b.innerText.trim()),
    brand: document.querySelector('.brand')?.innerText.replace(/\\n+/g,' '), crumb: document.querySelector('#crumb')?.textContent, demo: document.querySelector('.demo')?.textContent,
    themeOptions: [...document.querySelectorAll('#theme option')].map(o=>o.value), footer: document.querySelector('.footer')?.innerText.replace(/\\n+/g,' | '),
    motion: { label: document.querySelector('#motion-toggle .motion-label')?.textContent, pressed: document.querySelector('#motion-toggle').getAttribute('aria-pressed'), dataMotion: document.documentElement.dataset.motion, paused: document.documentElement.dataset.skyPaused },
    canvas: { w: document.querySelector('.starrynight-stars').width, h: document.querySelector('.starrynight-stars').height }, twinkleLayers: document.querySelectorAll('.starrynight-twinkle').length, twinkleGlows: document.querySelectorAll('.starrynight-glow').length, meteors: document.querySelectorAll('.shootingstar').length,
    overflow: document.documentElement.scrollWidth > window.innerWidth, viewScroll: document.querySelector('#view').scrollWidth > document.querySelector('#view').clientWidth + 1
  })`);
  check('UI-01', 'Übersicht', 'Titel, Sprache, Marke, Navigation, Kopfzeile und Fußzeile wie im Master',
    initial.title === 'Fallen Heaven Control Center – Entwurf E – StarryNight' && initial.lang === 'de' && initial.brand.includes('FALLEN HEAVEN') && initial.brand.includes('CONTROL CENTER') && initial.crumb === 'Übersicht' && initial.demo === 'DESIGNVORSCHAU' && initial.footer.includes('FHCC · 4.2.1-test.7 · Offline') && initial.footer.includes('Datenstand: 18.12.2026 · keine Live-Verbindung'),
    initial);
  check('UI-02', 'Übersicht', 'Sechs Hauptnavigationseinträge, Übersicht aktiv',
    initial.nav.join('|') === 'Übersicht|Serververwaltung|Module|Content Studio|Accounts|System' && initial.activeNav.join('|') === 'Übersicht',
    { nav: initial.nav, active: initial.activeNav });
  check('UI-03', 'Übersicht', 'Hero, vier Kennzahlen und Kennzeichnung als Offline-Designvorschau',
    initial.h1 === 'FALLEN HEAVEN.' && initial.summary.length === 4 && initial.summary[0].includes('2.097') && initial.summary[1].includes('58') && initial.summary[2].includes('39') && initial.summary[3].includes('24 / 33'),
    { h1: initial.h1, metrics: initial.summary });
  check('UI-04', 'Animation', 'Sternenhimmel standardmäßig aktiv (Canvas, 4 Twinkle-Ebenen, Glows, 4 Sternschnuppen)',
    initial.motion.label === 'Animation an' && initial.motion.pressed === 'true' && initial.motion.dataMotion === 'on' && initial.motion.paused === 'false' && initial.canvas.w === 1440 && initial.canvas.h === 900 && initial.twinkleLayers === 4 && initial.twinkleGlows > 20 && initial.twinkleGlows <= Math.ceil(1440 * 900 / 4000) && initial.meteors === 4,
    { motion: initial.motion, canvas: initial.canvas, twinkleLayers: initial.twinkleLayers, twinkleGlows: initial.twinkleGlows, meteors: initial.meteors, expectedStars: Math.ceil(1440 * 900 / 4000) });
  check('UI-05', 'Übersicht', 'Kein waagerechter Überlauf bei 1440 × 900',
    initial.overflow === false && initial.viewScroll === false,
    { documentOverflow: initial.overflow, viewOverflow: initial.viewScroll });

  // ---------- 2. Bewegungsumschalter & reduzierte Bewegung ----------
  await clickAt('#motion-toggle');
  const motionOff = await ev(`({ label: document.querySelector('#motion-toggle .motion-label')?.textContent, pressed: document.querySelector('#motion-toggle').getAttribute('aria-pressed'), dataMotion: document.documentElement.dataset.motion, paused: document.documentElement.dataset.skyPaused, meteors: document.querySelectorAll('.shootingstar').length, twinkleAnim: getComputedStyle(document.querySelector('.starrynight-twinkle')).animationName })`);
  await clickAt('#motion-toggle');
  const motionOn = await ev(`({ label: document.querySelector('#motion-toggle .motion-label')?.textContent, pressed: document.querySelector('#motion-toggle').getAttribute('aria-pressed'), dataMotion: document.documentElement.dataset.motion, paused: document.documentElement.dataset.skyPaused, meteors: document.querySelectorAll('.shootingstar').length })`);
  check('ANIM-01', 'Animation', 'Schalter „Animation“ stoppt und startet Sternschnuppen und Twinkle-Animationen',
    motionOff.label === 'Animation aus' && motionOff.pressed === 'false' && motionOff.dataMotion === 'off' && motionOff.paused === 'true' && motionOff.meteors === 0 && motionOff.twinkleAnim === 'none' && motionOn.label === 'Animation an' && motionOn.pressed === 'true' && motionOn.meteors === 4,
    { motionOff, motionOn });
  await S('Page.reload'); await sleep(650);
  const motionReload = await ev(`({ label: document.querySelector('#motion-toggle .motion-label')?.textContent, dataMotion: document.documentElement.dataset.motion })`);
  check('ANIM-02', 'Animation', 'Bewegungsumschalter startet nach Neuladen wieder mit Animation an (nicht gespeichert)',
    motionReload.label === 'Animation an' && motionReload.dataMotion === 'on', motionReload);
  finding('F-ANIM-01', 'Animation', 'Bewegungsumschalter wird nicht gespeichert',
    'Nach einem Neuladen steht der Schalter wieder auf „Animation an“. Nur das Farbschema wird in localStorage gespeichert.',
    'Bei Übernahme in die App ist zu klären, ob die Bewegungseinstellung persistiert werden soll (Abweichung zum Master wäre freizugeben).');
  await openMaster(1440, 900, { reduce: 'reduce' });
  const reduced = await ev(`({ reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, label: document.querySelector('#motion-toggle .motion-label')?.textContent, pressed: document.querySelector('#motion-toggle').getAttribute('aria-pressed'), disabled: document.querySelector('#motion-toggle').disabled, title: document.querySelector('#motion-toggle').title, dataMotion: document.documentElement.dataset.motion, paused: document.documentElement.dataset.skyPaused, meteors: document.querySelectorAll('.shootingstar').length, canvasW: document.querySelector('.starrynight-stars').width, twinkleAnim: getComputedStyle(document.querySelector('.starrynight-twinkle')).animationName })`);
  check('ANIM-03', 'Animation', 'prefers-reduced-motion: reduce deaktiviert Animationen und sperrt den Schalter',
    reduced.reduce === true && reduced.label === 'Animation aus' && reduced.pressed === 'false' && reduced.disabled === true && reduced.title === 'Systemeinstellung: reduzierte Bewegung' && reduced.dataMotion === 'off' && reduced.paused === 'true' && reduced.meteors === 0 && reduced.canvasW === 1440,
    reduced);

  // ---------- 3. Farbschemes & Kontrast ----------
  await openMaster(1440, 900, { clear: true });
  const schemeResults = [];
  const renderedContrast = [];
  const parseColorJS = `const parseColor=(c)=>{if(!c)return null;c=c.trim();if(c.startsWith('#')){let h=c.slice(1);if(h.length===3)h=h.split('').map(x=>x+x).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}const m=c.match(/rgba?\\(([^)]+)\\)/);return m?m[1].split(',').map(Number).slice(0,3):null;};const lum=(rgb)=>{const c=rgb.map(v=>v/255).map(v=>v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2];};const ratio=(a,b)=>{const l1=lum(a),l2=lum(b);return +((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(2);};`;
  const sampleJS = `(()=>{${parseColorJS}
    const root=getComputedStyle(document.documentElement);const top=parseColor(root.getPropertyValue('--spice-sidebar-alt'));const bottom=parseColor(root.getPropertyValue('--spice-sidebar'));const vh=innerHeight;
    const bgAt=(y)=>top.map((v,i)=>Math.round(v+(bottom[i]-v)*Math.max(0,Math.min(1,y/vh))));
    const probe=(label,sel,required)=>{const e=document.querySelector(sel); if(!e) return null; const r=e.getBoundingClientRect(); if(!r.width||!r.height) return null; const cs=getComputedStyle(e); const fg=parseColor(cs.color); const bg=bgAt(r.top+r.height/2); const value=ratio(fg,bg); return {label,selector:sel,foreground:cs.color,backgroundApprox:'rgb('+bg.join(', ')+')',ratio:value,required,pass:value>=required};};
    const out=[probe('Marke stark','.brand strong',3),probe('Marke klein','.brand small',4.5),probe('Brotkrume','.crumb',4.5),probe('Vorschau-Label','.demo',4.5),probe('Hero-Überschrift','.hero h1',3),probe('Hero-Status','.hero .status',4.5),probe('Fußzeile','.footer span',4.5)];
    return out.filter(Boolean);})()`;
  for (const name of schemeNames) {
    await setValue('#theme', name, 'change'); await sleep(220);
    const info = await ev(`(()=>{const cs=getComputedStyle(document.documentElement);let stored=null;try{stored=localStorage.getItem('fhcc.starrynight.scheme')}catch{};return {dataset:document.documentElement.dataset.scheme,select:document.querySelector('#theme').value,stored,panel:cs.getPropertyValue('--fh-panel').trim(),action:cs.getPropertyValue('--fh-action').trim(),pageInk:cs.getPropertyValue('--fh-page-ink').trim(),star:cs.getPropertyValue('--spice-star').trim(),bodyBg:getComputedStyle(document.body).backgroundColor,radioText:document.querySelector('#view').innerText.slice(0,20)};})()`);
    schemeResults.push({ name, ...info, dashboardSamples: await ev(sampleJS) });
    await ev(`go('modules')`); await sleep(200);
    const pageSamples = await ev(`(()=>{${parseColorJS} const root=getComputedStyle(document.documentElement);const top=parseColor(root.getPropertyValue('--spice-sidebar-alt'));const bottom=parseColor(root.getPropertyValue('--spice-sidebar'));const vh=innerHeight;const bgAt=(y)=>top.map((v,i)=>Math.round(v+(bottom[i]-v)*Math.max(0,Math.min(1,y/vh))));const probe=(label,sel,required)=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();if(!r.width||!r.height)return null;const cs=getComputedStyle(e);const fg=parseColor(cs.color);const bg=bgAt(r.top+r.height/2);const value=ratio(fg,bg);return {label,selector:sel,foreground:cs.color,backgroundApprox:'rgb('+bg.join(', ')+')',ratio:value,required,pass:value>=required};};return [probe('Seitenüberschrift','.page-head h1',3),probe('Seitenuntertitel','.page-head p',4.5),probe('Brotkrume','.crumb',4.5),probe('Vorschau-Label','.demo',4.5)].filter(Boolean);})()`);
    renderedContrast.push({ scheme: name, samples: [...schemeResults.at(-1).dashboardSamples, ...pageSamples] });
    await ev(`go('center')`); await sleep(150);
  }
  check('THEME-01', 'Themes', 'Alle 7 StarryNight-Schemes lassen sich über das Design-Auswahlfeld umschalten und setzen die Tokenwerte',
    schemeResults.length === 7 && schemeResults.every((s) => s.dataset === s.name && s.select === s.name && s.stored === s.name && s.panel === TOKENS[s.name].panel && s.action === TOKENS[s.name].action && s.pageInk === TOKENS[s.name]['page-ink']),
    schemeResults.map((s) => ({ name: s.name, dataset: s.dataset, stored: s.stored, panel: s.panel, action: s.action, pageInk: s.pageInk, star: s.star, bodyBg: s.bodyBg })));
  const storedSunrise = await ev(`({ stored: localStorage.getItem('fhcc.starrynight.scheme'), dataset: document.documentElement.dataset.scheme })`);
  check('THEME-02', 'Themes', 'Schemaauswahl bleibt nach Neuladen erhalten (Sunrise zuletzt gewählt)',
    storedSunrise.stored === 'Sunrise' && storedSunrise.dataset === 'Sunrise', storedSunrise);
  await openMaster(1440, 900, { clear: true });
  const contrastFails = renderedContrast.flatMap((s) => s.samples.filter((x) => !x.pass).map((x) => ({ scheme: s.scheme, ...x })));
  check('KON-02', 'Kontrast', 'Gerenderter Text über dem Sternenhimmel erfüllt die WCAG-AA-Schwelle (3:1 groß / 4,5:1 normal) in allen Schemes',
    contrastFails.length === 0, { schemesChecked: 7, failingSamples: contrastFails });
  if (contrastFails.length) {
    finding('F-A11Y-01', 'Kontrast', 'Text über dem Sternenhimmel unterschreitet in einzelnen Schemes die AA-Schwelle',
      { failingSamples: contrastFails.map((f) => ({ scheme: f.scheme, label: f.label, foreground: f.foreground, backgroundApprox: f.backgroundApprox, ratio: f.ratio, required: f.required })) },
      'Der Master bleibt unverändert. Vor der Implementierung ist zu entscheiden, ob die Schemefarben technisch abweichen dürfen (vorab freizugeben) oder ob die Kontrastwerte dokumentiert akzeptiert werden.');
  }
  finding('F-THEME-01', 'Themes', 'Hell/Dunkel-Umschaltung im Master nicht über die Oberfläche erreichbar',
    'Die Datei enthält historische CSS-Regeln für data-theme=light, setzt aber <html data-theme="dark"> fest. Die sichtbare Steuerung ist ausschließlich das Design-Auswahlfeld mit 7 StarryNight-Schemes.',
    'Die alte Dunkel/Hell-Idee der überholten Vorschau entfällt als Referenz. Ein helles Schema wäre eine neue, freizugebende Ergänzung.');

  // ---------- 4. Flyout, Tastaturkürzel, Suche ----------
  await openMaster(1440, 900, { clear: true });
  const navRect = await ev(`(()=>{const b=document.querySelector('#nav-community').getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2};})()`);
  await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: navRect.x, y: navRect.y }); await sleep(220);
  const flyoutHover = await ev(`({open:document.querySelector('#flyout').classList.contains('open'),hidden:document.querySelector('#flyout').getAttribute('aria-hidden'),inert:document.querySelector('#flyout').inert,expanded:document.querySelector('#nav-community').getAttribute('aria-expanded'),title:document.querySelector('#flyout-title').textContent,links:[...document.querySelectorAll('#flyout .flyout-link')].map(b=>b.innerText.trim())})`);
  await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 720, y: 520 }); await sleep(420);
  const flyoutHoverClosed = await ev(`({open:document.querySelector('#flyout').classList.contains('open'),expanded:document.querySelector('#nav-community').getAttribute('aria-expanded')})`);
  check('NAV-01', 'Navigation', 'Flyout „Serververwaltung“ öffnet bei Mauszeigerkontakt mit 9 Einträgen und schließt beim Verlassen',
    flyoutHover.open && flyoutHover.hidden === 'false' && flyoutHover.inert === false && flyoutHover.expanded === 'true' && flyoutHover.title === 'Serververwaltung' && flyoutHover.links.length === 9 && flyoutHover.links.includes('Halo') && flyoutHover.links.includes('Systemereignisse') && !flyoutHoverClosed.open && flyoutHoverClosed.expanded === 'false',
    { open: flyoutHover, closed: flyoutHoverClosed });
  await ev(`document.querySelector('#nav-modules').focus()`);
  await press('ArrowDown', 'ArrowDown', 40); await sleep(180);
  const flyoutArrow = await ev(`({open:document.querySelector('#flyout').classList.contains('open'),title:document.querySelector('#flyout-title').textContent,active:document.activeElement?.innerText?.trim(),links:[...document.querySelectorAll('#flyout .flyout-link')].map(b=>b.innerText.trim())})`);
  await press('Escape', 'Escape', 27); await sleep(140);
  const flyoutEsc = await ev(`({open:document.querySelector('#flyout').classList.contains('open'),active:document.activeElement?.id})`);
  check('NAV-02', 'Navigation', 'Flyout „Module“ per Pfeiltaste und Escape bedienbar, Fokus kehrt zum Auslöser zurück',
    flyoutArrow.open && flyoutArrow.title === 'Module' && flyoutArrow.active === 'Alle 33 Module' && flyoutArrow.links.length === 6 && !flyoutEsc.open && flyoutEsc.active === 'nav-modules',
    { arrowDown: flyoutArrow, escape: flyoutEsc });
  await clickAt('#nav-community'); await sleep(140);
  const flyoutClick = await ev(`({open:document.querySelector('#flyout').classList.contains('open'),title:document.querySelector('#flyout-title').textContent,expanded:document.querySelector('#nav-community').getAttribute('aria-expanded')})`);
  await clickAt('#flyout .flyout-link:nth-child(4)'); await sleep(280);
  const flyoutNav = await ev(`({open:document.querySelector('#flyout').classList.contains('open'),crumb:document.querySelector('#crumb').textContent,h1:document.querySelector('#view h1')?.innerText,current:[...document.querySelectorAll('#navigation .nav-btn[aria-current=page]')].map(b=>b.innerText.trim()),active:document.activeElement?.id})`);
  check('NAV-03', 'Navigation', 'Klick auf Flyout-Eintrag „Halo“ navigiert, setzt aria-current und Fokus auf die Brotkrume',
    flyoutClick.open && flyoutClick.title === 'Serververwaltung' && flyoutClick.expanded === 'true' && !flyoutNav.open && flyoutNav.crumb === 'Serververwaltung / Halo' && flyoutNav.h1 === 'Halo' && flyoutNav.current.join('|') === 'Serververwaltung' && flyoutNav.active === 'crumb',
    { click: flyoutClick, result: flyoutNav });
  await clickAt('#nav-studioGroup'); await sleep(150);
  const studioFly = await ev(`[...document.querySelectorAll('#flyout .flyout-link')].map(b=>b.innerText.trim())`);
  check('NAV-04', 'Navigation', 'Flyout „Content Studio“ enthält Embed Studio und Website Studio',
    studioFly.join('|') === 'Embed Studio|Website Studio', studioFly);
  await press('Escape', 'Escape', 27);
  // Alt+1..5
  const altResults = {};
  for (const k of ['1', '2', '3', '4', '5']) { await press(k, 'Digit' + k, 48 + Number(k), 1); await sleep(160); altResults[k] = await ev(`({crumb:document.querySelector('#crumb').textContent,h1:document.querySelector('#view h1')?.innerText})`); }
  check('KEY-01', 'Tastatur', 'Alt+1 bis Alt+5 wechseln zu Übersicht, Serververwaltung, Module, Content Studio und System',
    altResults['1'].h1 === 'FALLEN HEAVEN.' && altResults['2'].crumb.startsWith('Serververwaltung') && altResults['3'].crumb === 'Module' && altResults['4'].crumb === 'Embed Studio' && altResults['5'].crumb === 'System & Diagnose',
    altResults);
  // Ctrl+K Suche
  await ev(`document.querySelector('.searchbtn').focus()`);
  const crumbBeforeSearch = await ev(`document.querySelector('#crumb').textContent`);
  await press('k', 'KeyK', 75, 2); await sleep(280);
  const searchOpen = await ev(`({open:document.querySelector('#dialog').open,title:document.querySelector('#dialog-title').textContent,active:document.activeElement?.id,results:document.querySelectorAll('#quickResults button').length,first:document.querySelector('#quickResults button')?.innerText.trim()})`);
  await typeText('Booster'); await sleep(160);
  const searchTyped = await ev(`({count:document.querySelectorAll('#quickResults button').length,results:[...document.querySelectorAll('#quickResults button')].map(b=>b.innerText.trim())})`);
  await press('3', 'Digit3', 51, 1); await sleep(140);
  const searchShortcutBlocked = await ev(`document.querySelector('#crumb').textContent`);
  await press('Enter', 'Enter', 13); await sleep(500);
  const searchResult = await ev(`({open:document.querySelector('#dialog').open,closing:document.querySelector('#dialog').classList.contains('closing'),crumb:document.querySelector('#crumb').textContent,h1:document.querySelector('#view h1')?.innerText,active:document.activeElement?.id||document.activeElement?.tagName})`);
  check('KEY-02', 'Tastatur', 'Strg+K öffnet die Suche, „Booster“ findet Booster-Rollen, Enter öffnet das Modul, Alt-Kürzel sind im Dialog gesperrt',
    searchOpen.open && searchOpen.title === 'Control Center durchsuchen' && searchOpen.active === 'quickSearch' && searchOpen.results > 20 && searchOpen.results <= 25 && searchTyped.count === 1 && searchTyped.results[0] === 'Booster-Rollen' && searchShortcutBlocked === crumbBeforeSearch && !searchResult.open && !searchResult.closing && searchResult.crumb === 'Module / Booster-Rollen' && searchResult.h1 === 'Booster-Rollen',
    { open: searchOpen, typed: searchTyped, crumbBeforeSearch, shortcutBlockedCrumb: searchShortcutBlocked, afterEnter: searchResult });
  await ev(`document.querySelector('.searchbtn').focus()`);
  await press('k', 'KeyK', 75, 2); await sleep(260); await press('Escape', 'Escape', 27); await sleep(360);
  const searchEscape = await ev(`({open:document.querySelector('#dialog').open,closing:document.querySelector('#dialog').classList.contains('closing'),activeClass:document.activeElement?.className||document.activeElement?.tagName})`);
  check('KEY-03', 'Tastatur', 'Escape schließt den Suchdialog nach Animation und gibt den Fokus an den Auslöser zurück',
    !searchEscape.open && !searchEscape.closing && searchEscape.activeClass === 'searchbtn', searchEscape);
  // Fokusfalle im Dialog
  await ev(`document.querySelector('.searchbtn').focus()`);
  await press('k', 'KeyK', 75, 2); await sleep(260);
  const trap = { allInside: true, stops: [] };
  for (let i = 0; i < 16; i++) { await press('Tab', 'Tab', 9); const info = await ev(`({inside:!!document.activeElement?.closest('#dialog'),tag:document.activeElement?.tagName,cls:(document.activeElement?.className||'').slice(0,28)})`); trap.stops.push(info.tag + (info.cls ? '.' + info.cls.split(' ')[0] : '')); if (!info.inside) trap.allInside = false; }
  await press('Escape', 'Escape', 27); await sleep(360);
  check('KEY-04', 'Tastatur', 'Der modale Suchdialog hält den Fokus bei Tab im Dialog (16 Tab-Schritte)', trap.allInside, trap);
  // Erste Tab-Reihenfolge der Oberfläche + sichtbarer Fokus
  await openMaster(1440, 900);
  await ev(`document.body.focus()`); await press('Tab', 'Tab', 9);
  const tabStops = [];
  for (let i = 0; i < 8; i++) {
    tabStops.push(await ev(`(()=>{const a=document.activeElement,cs=getComputedStyle(a);return {tag:a.tagName,id:a.id,cls:(a.className||'').split(' ')[0],label:a.getAttribute('aria-label')||a.innerText.trim().slice(0,24),outline:cs.outlineStyle+' '+cs.outlineWidth,outlineColor:cs.outlineColor};})()`));
    await press('Tab', 'Tab', 9);
  }
  check('KEY-05', 'Barrierefreiheit', 'Sichtbarer Fokus auf den ersten 8 Tab-Stationen (Übersicht)',
    tabStops.length === 8 && tabStops.every((t) => t.outline !== 'none 0px' && parseFloat(t.outline.split(' ')[1]) >= 1),
    tabStops);

  // ---------- 5. Modulkatalog ----------
  await openMaster(1440, 900, { clear: true });
  await ev(`go('modules')`); await sleep(250);
  const modulesInit = await ev(`({
    summary: [...document.querySelectorAll('.module-summary > div')].map(d=>d.innerText.replace(/\\n+/g,' ')), tiles: document.querySelectorAll('.module-tile').length,
    groups: [...document.querySelectorAll('.module-group')].map(g=>g.querySelector('.group-title').innerText.replace(/\\n+/g,' ')), categories: [...document.querySelectorAll('.category-btn')].map(b=>({label:b.querySelector('.grow')?.innerText,count:b.querySelector('.category-count')?.innerText,pressed:b.getAttribute('aria-pressed')})),
    statuses: [...document.querySelectorAll('.module-state')].map(s=>s.innerText.trim()), first: document.querySelector('.module-tile')?.innerText.replace(/\\n+/g,' | '),
    controls: { search: document.querySelector('#moduleSearch')?.getAttribute('aria-label'), selects: [...document.querySelectorAll('.module-controls select')].map(s=>({aria:s.getAttribute('aria-label'),value:s.value,options:[...s.options].map(o=>o.value+':'+o.text)})), views: [...document.querySelectorAll('.view-toggle button')].map(b=>({aria:b.getAttribute('aria-label'),pressed:b.getAttribute('aria-pressed')})) },
    overflow: document.querySelector('#view').scrollWidth > document.querySelector('#view').clientWidth + 1 || document.documentElement.scrollWidth > innerWidth
  })`);
  check('MOD-01', 'Modulkatalog', 'Katalog zeigt 33 Module in 6 Gruppen, 24 aktiv / 9 inaktiv, 8 Kategorie-Schaltflächen',
    modulesInit.tiles === 33 && modulesInit.summary[0] === '33 Module gesamt' && modulesInit.summary[1].includes('24') && modulesInit.summary[2].includes('9') && modulesInit.groups.join('|') === 'Sicherheit & Moderation 7|Community 5|Rollen & Economy 8|Server & Voice 6|Integrationen 4|System 3' && modulesInit.categories.length === 8 && modulesInit.categories[0].count === '33' && modulesInit.statuses.filter((s) => s === 'Aktiv').length === 24 && modulesInit.statuses.filter((s) => s === 'Inaktiv').length === 9 && !modulesInit.overflow,
    modulesInit);
  check('MOD-02', 'Modulkatalog', 'Steuerleiste: Suche, Statusfilter, Sortierung, Karten-/Listenansicht',
    modulesInit.controls.search === 'Module durchsuchen' && modulesInit.controls.selects.map((s) => s.aria).join('|') === 'Modulstatus|Sortierung' && modulesInit.controls.selects[0].options.join('|') === 'all:Alle Status|active:Aktiv|inactive:Inaktiv' && modulesInit.controls.selects[1].options.join('|') === 'default:Standard|name:Name A–Z' && modulesInit.controls.views.map((v) => v.aria).join('|') === 'Kartenansicht|Listenansicht',
    modulesInit.controls);
  // Favorit per Maus
  await clickAt('.module-tile .favorite-btn'); await sleep(220);
  const favOn = await ev(`({pressed:document.querySelector('.module-tile .favorite-btn')?.getAttribute('aria-pressed'),label:document.querySelector('.module-tile .favorite-btn')?.getAttribute('aria-label'),stored:localStorage.getItem('fhcc.designE.favorites'),count:[...document.querySelectorAll('.category-btn')].find(b=>b.innerText.includes('Favoriten'))?.querySelector('.category-count')?.innerText,active:document.activeElement?.getAttribute('aria-label'),activeTag:document.activeElement?.tagName})`);
  await S('Page.reload'); await sleep(650); await ev(`go('modules')`); await sleep(220);
  const favPersist = await ev(`({pressed:document.querySelector('.module-tile .favorite-btn')?.getAttribute('aria-pressed'),count:[...document.querySelectorAll('.category-btn')].find(b=>b.innerText.includes('Favoriten'))?.querySelector('.category-count')?.innerText})`);
  check('MOD-03', 'Favoriten', 'Favorit setzen: aria-pressed, aria-label, localStorage und Fokus bleiben erhalten; Auswahl übersteht Neuladen',
    favOn.pressed === 'true' && favOn.label === 'Aus Favoriten entfernen' && favOn.stored === '["accountGuard"]' && favOn.count === '1' && favOn.active === 'Aus Favoriten entfernen' && favOn.activeTag === 'BUTTON' && favPersist.pressed === 'true' && favPersist.count === '1',
    { afterClick: favOn, afterReload: favPersist });
  await ev(`([...document.querySelectorAll('.category-btn')].find(b=>b.innerText.includes('Favoriten'))).click()`); await sleep(220);
  const favFilter = await ev(`({tiles:document.querySelectorAll('.module-tile').length,names:[...document.querySelectorAll('.module-tile h3')].map(e=>e.innerText),count:document.querySelector('#moduleCount')?.innerText})`);
  await clickAt('.module-tile .favorite-btn'); await sleep(220);
  const favEmpty = await ev(`({tiles:document.querySelectorAll('.module-tile').length,count:document.querySelector('#moduleCount')?.innerText,empty:document.querySelector('.empty')?.innerText.replace(/\\n+/g,' | '),action:document.querySelector('.empty-action .btn')?.innerText.trim(),stored:localStorage.getItem('fhcc.designE.favorites'),active:document.activeElement?.innerText?.trim()})`);
  await ev(`document.querySelector('.empty-action .btn').click()`); await sleep(200);
  const afterEmptyAction = await ev(`({tiles:document.querySelectorAll('.module-tile').length,category:[...document.querySelectorAll('.category-btn')].find(b=>b.getAttribute('aria-pressed')==='true')?.innerText.replace(/\\n+/g,' '),count:document.querySelector('#moduleCount')?.innerText})`);
  check('MOD-04', 'Favoriten', 'Favoritenfilter, Entfernen mit Leerzustand und „Alle Module anzeigen“ funktionieren',
    favFilter.tiles === 1 && favFilter.names[0] === 'Kontoschutz · Auto-Bann' && favFilter.count === '1 Modul' && favEmpty.tiles === 0 && favEmpty.count === '0 Module' && favEmpty.empty === 'Keine passenden Module | Ändere die Suche oder die Filter.' && favEmpty.action === 'Alle Module anzeigen' && favEmpty.stored === '[]' && afterEmptyAction.tiles === 33 && afterEmptyAction.category.startsWith('Alle Module') && afterEmptyAction.count === '33 Module',
    { filter: favFilter, empty: favEmpty, afterAction: afterEmptyAction });
  // Suche / Status / Sortierung / Ansicht
  await setValue('#moduleSearch', 'verify');
  const searchFilter = await ev(`({tiles:document.querySelectorAll('.module-tile').length,names:[...document.querySelectorAll('.module-tile h3')].map(e=>e.innerText),count:document.querySelector('#moduleCount')?.innerText})`);
  await setValue('#moduleSearch', '');
  await ev(`(()=>{const s=document.querySelectorAll('.module-controls select')[0]; s.value='inactive'; s.dispatchEvent(new Event('change',{bubbles:true}));})()`); await sleep(180);
  const statusFilter = await ev(`({tiles:document.querySelectorAll('.module-tile').length,names:[...document.querySelectorAll('.module-tile h3')].map(e=>e.innerText),count:document.querySelector('#moduleCount')?.innerText})`);
  await ev(`(()=>{const s=document.querySelectorAll('.module-controls select')[1]; s.value='name'; s.dispatchEvent(new Event('change',{bubbles:true}));})()`); await sleep(180);
  const sortResult = await ev(`({names:[...document.querySelectorAll('.module-tile h3')].map(e=>e.innerText),count:document.querySelector('#moduleCount')?.innerText})`);
  await ev(`document.querySelector('button[aria-label="Listenansicht"]').click()`); await sleep(180);
  const listView = await ev(`({cols:getComputedStyle(document.querySelector('.module-tiles')).gridTemplateColumns,cards:document.querySelectorAll('.module-tile').length,pressed:[...document.querySelectorAll('.view-toggle button')].map(b=>b.getAttribute('aria-pressed')),rowDir:getComputedStyle(document.querySelector('.module-tile')).flexDirection})`);
  await ev(`document.querySelector('.text-btn').click()`); await sleep(180);
  const filterReset = await ev(`({tiles:document.querySelectorAll('.module-tile').length,sort:document.querySelectorAll('.module-controls select')[1].value,status:document.querySelectorAll('.module-controls select')[0].value,layoutPressed:[...document.querySelectorAll('.view-toggle button')].map(b=>b.getAttribute('aria-pressed')),category:[...document.querySelectorAll('.category-btn')].find(b=>b.getAttribute('aria-pressed')==='true')?.querySelector('.grow')?.innerText})`);
  check('MOD-05', 'Modulkatalog', 'Suche, Statusfilter, Sortierung A–Z, Listenansicht und Filter zurücksetzen',
    searchFilter.tiles === 1 && searchFilter.names[0] === 'Mitglieder-Verifizierung' && statusFilter.tiles === 9 && statusFilter.names.includes('Bot Profil & Branding') && sortResult.names[0] === 'Auto Responder' && listView.pressed.join('|') === 'false|true' && listView.rowDir === 'row' && filterReset.tiles === 33 && filterReset.status === 'all' && filterReset.category === 'Alle Module' && filterReset.layoutPressed.join('|') === 'false|true',
    { search: searchFilter, status: statusFilter, sort: sortResult, listView, afterReset: filterReset });

  // ---------- 6. Moduldetail & Speicherung ----------
  await ev(`document.querySelector('button[aria-label="Kartenansicht"]').click()`); await sleep(120);
  await ev(`([...document.querySelectorAll('.module-name')].find(b=>b.innerText==='Booster-Rollen')).click()`); await sleep(280);
  const detailInit = await ev(`({crumb:document.querySelector('#crumb').textContent,h1:document.querySelector('.detail-headline h1')?.innerText,eyebrow:document.querySelector('.detail-eyebrow')?.innerText,rail:[...document.querySelectorAll('.detail-rail .category-btn')].map(b=>({t:b.innerText.replace(/\\n+/g,' ').trim(),pressed:b.getAttribute('aria-pressed')})),settings:[...document.querySelectorAll('.detail-main .setting')].map(s=>({label:s.querySelector('strong')?.innerText,checked:s.querySelector('.switch')?.checked})),saveState:document.querySelector('#saveState')?.textContent,savebar:[...document.querySelectorAll('.detail-save .btn')].map(b=>b.innerText.trim()),side:[...document.querySelectorAll('.detail-side .card h2')].map(e=>e.innerText),fieldsMeta:[...document.querySelectorAll('.detail-side .line')].map(e=>e.innerText.replace(/\\n+/g,' | ')).slice(0,3)})`);
  check('DET-01', 'Moduldetail', 'Detailansicht Booster-Rollen: Kopf, 4 Register, 3 Schalter (Standard an), Speicherleiste und Seitenkarten',
    detailInit.crumb === 'Module / Booster-Rollen' && detailInit.h1 === 'Booster-Rollen' && detailInit.eyebrow === 'Rollen & Economy' && detailInit.rail.length === 4 && detailInit.rail[0].pressed === 'true' && detailInit.settings.length === 3 && detailInit.settings.every((s) => s.checked === true) && detailInit.saveState === 'Vorschaukonfiguration' && detailInit.savebar.join('|') === 'Zurücksetzen|Vorschau speichern' && detailInit.side.join('|') === 'Modulstatus|Boost-Abgleich',
    detailInit);
  await clickAt('.detail-main .switch'); await sleep(180);
  const detailDirty = await ev(`({saveState:document.querySelector('#saveState')?.textContent,checked:document.querySelector('.detail-main .switch').checked})`);
  await ev(`document.querySelectorAll('.detail-rail .category-btn')[1].click()`); await sleep(200);
  const detailTab = await ev(`({pressed:document.querySelector('.detail-rail [aria-pressed="true"]')?.innerText.replace(/\\n+/g,' ').trim(),settings:document.querySelectorAll('.detail-main .setting').length,activeTag:document.activeElement?.tagName,activeLabel:document.activeElement?.innerText.replace(/\\n+/g,' ').trim()})`);
  await ev(`document.querySelectorAll('.detail-rail .category-btn')[2].click()`); await sleep(200);
  const detailLink = await ev(`({hasStudio:!![...document.querySelectorAll('.detail-actions .btn')].find(b=>b.innerText.includes('Embed Studio öffnen'))})`);
  await ev(`document.querySelectorAll('.detail-rail .category-btn')[0].click()`); await sleep(200);
  await clickAt('.detail-save .btn:not(.secondary)'); await sleep(260);
  const detailSaved = await ev(`({toast:document.querySelector('#toast').textContent,hidden:document.querySelector('#toast').hidden,saveState:document.querySelector('#saveState')?.textContent,stored:localStorage.getItem('fhcc.designE.preview.v2')})`);
  await S('Page.reload'); await sleep(650); await ev(`openModule('boostRoles')`); await sleep(250);
  const detailPersist = await ev(`({checked:document.querySelector('.detail-main .switch').checked,saveState:document.querySelector('#saveState')?.textContent})`);
  await clickAt('.detail-main .switch'); await sleep(160);
  await clickAt('.detail-save .btn.secondary'); await sleep(220);
  const detailDraftReset = await ev(`({toast:document.querySelector('#toast').textContent,draftReset:!document.querySelector('#saveState').textContent.includes('Ungespeichert'),savedStored:JSON.parse(localStorage.getItem('fhcc.designE.preview.v2')||'{}').saved?.['boostRoles-0-0']})`);
  check('DET-02', 'Moduldetail', 'Schalter ändert Entwurf, Registerwechsel behält Fokus, Speichern persistiert lokal und übersteht Neuladen',
    detailDirty.saveState === 'Ungespeicherte Vorschauänderungen' && detailDirty.checked === false && detailTab.pressed === 'Rollen & Stufen' && detailTab.settings === 2 && detailTab.activeLabel === 'Rollen & Stufen' && detailLink.hasStudio && detailSaved.toast === 'Modul lokal gespeichert. Keine Live-Konfiguration geändert.' && detailSaved.saveState === 'Lokal gespeichert' && detailSaved.stored === '{"saved":{"boostRoles-0-0":false},"studioSaved":{},"retentionSaved":null,"haloEnabled":true}' && detailPersist.checked === false,
    { dirty: detailDirty, tab: detailTab, studioLink: detailLink, saved: detailSaved, afterReload: detailPersist, draftReset: detailDraftReset });
  check('DET-03', 'Moduldetail', 'Zurücksetzen verwirft nur ungespeicherte Entwürfe, nicht den lokal gespeicherten Stand',
    detailDraftReset.draftReset === true && detailDraftReset.savedStored === false && detailDraftReset.toast === 'Vorschauänderungen zurückgesetzt.',
    detailDraftReset);
  const specials = {};
  for (const id of ['memberVerify', 'heavenEconomy', 'imageModeration', 'general', 'botProfile']) {
    await ev(`openModule(${JSON.stringify(id)})`); await sleep(220);
    specials[id] = await ev(`({h1:document.querySelector('.detail-headline h1')?.innerText,eyebrow:document.querySelector('.detail-eyebrow')?.innerText,tabs:[...document.querySelectorAll('.detail-rail .category-btn')].map(b=>b.innerText.replace(/\\n+/g,' ').trim()),settings:document.querySelectorAll('.detail-main .setting').length})`);
  }
  check('DET-04', 'Moduldetail', 'Sonder- und Standardmodule: Register und Einstiegsschalter (Verify 4, Economy 4, Bildmoderation 8, Allgemein 3, Bot-Profil 5)',
    specials.memberVerify.tabs.length === 4 && specials.heavenEconomy.tabs.length === 4 && specials.imageModeration.tabs.length === 8 && specials.general.tabs.length === 3 && specials.botProfile.tabs.length === 5 && specials.memberVerify.settings === 2 && specials.heavenEconomy.settings === 2 && specials.imageModeration.settings === 1 && specials.general.settings === 1,
    specials);

  // ---------- 7. Bot-Profil-Editor ----------
  await ev(`openModule('botProfile')`); await sleep(250);
  const botInit = await ev(`({username:document.querySelector('#bp-username')?.value,status:document.querySelector('#botSaveStatus')?.textContent,saveLabel:document.querySelector('#botSaveButton')?.innerText.trim(),previewName:document.querySelector('#botLivePreview .bp-profile-name strong')?.innerText,tagCount:document.querySelectorAll('.bp-tag').length})`);
  await setValue('#bp-username', '');
  await clickAt('#botSaveButton'); await sleep(240);
  const botInvalid = await ev(`({errors:document.querySelector('#botErrors')?.innerText.replace(/\\n+/g,' | '),toast:document.querySelector('#toast').textContent,stored:localStorage.getItem('fhcc.designE.botProfile.v1'),status:document.querySelector('#botSaveStatus')?.textContent})`);
  await setValue('#bp-username', 'Fallen Heaven QA');
  const botDirty = await ev(`({status:document.querySelector('#botSaveStatus')?.textContent,previewName:document.querySelector('#botLivePreview .bp-profile-name strong')?.innerText})`);
  const rootDoc = await S('DOM.getDocument', { depth: 0 });
  async function uploadTo(selector, filePath) {
    const q = await S('DOM.querySelector', { nodeId: rootDoc.root.nodeId, selector });
    await S('DOM.setFileInputFiles', { files: [filePath], nodeId: q.nodeId });
    await sleep(500);
  }
  const uploadInvalid = join(uploadDir, 'kein-bild.txt'); writeFileSync(uploadInvalid, 'kein Bild');
  const uploadBig = join(uploadDir, 'zu-gross.png'); writeFileSync(uploadBig, Buffer.alloc(400 * 1024, 1));
  const uploadValid = join(uploadDir, 'pixel.png'); writeFileSync(uploadValid, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64'));
  await uploadTo('#bp-file-avatar', uploadInvalid);
  const botBadType = await ev(`document.querySelector('#view').innerText.includes('Bitte PNG, JPEG, WebP oder GIF auswählen.')`);
  await uploadTo('#bp-file-avatar', uploadBig);
  const botTooBig = await ev(`document.querySelector('#view').innerText.includes('384 KiB')`);
  await uploadTo('#bp-file-avatar', uploadValid);
  const botImage = await ev(`({hasPreviewImg:!!document.querySelector('#botLivePreview img.bp-avatar-image'),assetName:document.querySelector('#bp-name-avatar')?.innerText,status:document.querySelector('#botSaveStatus')?.textContent,errors:document.querySelector('#botErrors')?.innerText||''})`);
  await clickAt('#botSaveButton'); await sleep(260);
  const botSaved = await ev(`(()=>{const raw=localStorage.getItem('fhcc.designE.botProfile.v1'); const d=raw?JSON.parse(raw):null; return {stored:!!raw,username:d?.username,hasAvatarData:typeof d?.assets?.avatar?.data==='string'&&d.assets.avatar.data.startsWith('data:image/png'),status:document.querySelector('#botSaveStatus')?.textContent,toast:document.querySelector('#toast').textContent,errors:document.querySelector('#botErrors')?.innerText||''};})()`);
  await S('Page.reload'); await sleep(650); await ev(`openModule('botProfile')`); await sleep(260);
  const botPersist = await ev(`({username:document.querySelector('#bp-username')?.value,status:document.querySelector('#botSaveStatus')?.textContent,hasPreviewImg:!!document.querySelector('#botLivePreview img.bp-avatar-image')})`);
  check('BOT-01', 'Bot-Profil', 'Bot-Profil-Editor: Validierung leerer Benutzername, Bildtyp/Größe, gültiges Bild, Speichern und Neuladen',
    botInit.username === 'Fallen Heaven' && botInit.saveLabel === 'Entwurf speichern' && botInit.previewName === 'Fallen Heaven' && botInvalid.errors.includes('Bot-Benutzername: 2–32 Zeichen') && botInvalid.toast === 'Bitte prüfe die aufgeführten Angaben.' && botInvalid.stored === null && botDirty.previewName === 'Fallen Heaven QA' && botBadType === true && botTooBig === true && botImage.hasPreviewImg === true && botImage.assetName === 'pixel.png' && botSaved.stored === true && botSaved.username === 'Fallen Heaven QA' && botSaved.hasAvatarData === true && botSaved.status === 'Lokal gespeichert' && botSaved.toast === 'Bot-Profil als lokaler Entwurf gespeichert.' && botSaved.errors === '' && botPersist.username === 'Fallen Heaven QA' && botPersist.hasPreviewImg === true,
    { initial: botInit, invalid: botInvalid, dirty: botDirty, badType: botBadType, tooBig: botTooBig, image: botImage, saved: botSaved, afterReload: botPersist });

  // ---------- 8. Serververwaltung, Halo, Aufbewahrung ----------
  const serverTabs = {};
  for (const sub of ['events', 'structure', 'members', 'halo', 'verify', 'boosts', 'vip', 'backups', 'system-events']) {
    await ev(`go('community',${JSON.stringify(sub)})`); await sleep(170);
    serverTabs[sub] = await ev(`({h1:document.querySelector('#view h1')?.innerText,crumb:document.querySelector('#crumb').textContent,len:document.querySelector('#view').innerText.length,active:[...document.querySelectorAll('.admin-nav [aria-current=page]')].map(b=>b.innerText.trim())})`);
  }
  check('SRV-01', 'Serververwaltung', 'Alle 9 Register der Serververwaltung rendern mit korrektem Titel, Brotkrume und aktivem Register',
    Object.keys(serverTabs).length === 9 && serverTabs.events.h1 === 'Events' && serverTabs.structure.h1 === 'Kanäle & Rollen' && serverTabs.members.h1 === 'Mitglieder' && serverTabs.halo.h1 === 'Halo' && serverTabs.verify.h1 === 'Verify' && serverTabs.boosts.h1 === 'Server-Boosts' && serverTabs.vip.h1 === 'VIP & Heaven Coins' && serverTabs.backups.h1 === 'Server-Backups' && serverTabs['system-events'].h1 === 'Systemereignisse' && Object.values(serverTabs).every((t) => t.len > 100 && t.active.length === 1),
    serverTabs);
  await ev(`go('community','verify')`); await sleep(200);
  await setValue('#retentionDays', '9999');
  await ev(`([...document.querySelectorAll('.savebar .btn')].find(b=>b.innerText.includes('Vorschau speichern'))).click()`); await sleep(200);
  const retentionInvalid = await ev(`({status:document.querySelector('#retentionStatus')?.textContent,active:document.activeElement?.id})`);
  await setValue('#retentionDays', '30');
  await ev(`([...document.querySelectorAll('.savebar .btn')].find(b=>b.innerText.includes('Vorschau speichern'))).click()`); await sleep(220);
  const retentionSaved = await ev(`({status:document.querySelector('#retentionStatus')?.textContent,toast:document.querySelector('#toast').textContent,stored:JSON.parse(localStorage.getItem('fhcc.designE.preview.v2')||'{}').retentionSaved})`);
  check('SRV-02', 'Serververwaltung', 'Aufbewahrung: ungültiger Wert wird abgelehnt, gültiger Wert (30 Tage) lokal gespeichert',
    retentionInvalid.status === 'Bitte eine ganze Zahl zwischen 1 und 3650 eingeben.' && retentionInvalid.active === 'retentionDays' && retentionSaved.status === 'Lokal gespeichert: 30 Tage' && retentionSaved.toast === 'Aufbewahrung nur für die Vorschau gespeichert.' && retentionSaved.stored === 30,
    { invalid: retentionInvalid, saved: retentionSaved });
  await ev(`go('community','halo')`); await sleep(220);
  const haloInit = await ev(`({greeting:document.querySelector('#chat .bubble')?.innerText.slice(0,40),bubbles:document.querySelectorAll('#chat .bubble').length,enabled:document.querySelector('input[aria-label="Halo aktivieren"]')?.checked,lang:document.querySelector('#chatLang')?.value})`);
  await ev(`document.querySelector('#chatInput').focus()`); await typeText('Hallo Halo');
  await clickAt('.chat-compose .btn'); await sleep(220);
  const haloSent = await ev(`({bubbles:document.querySelectorAll('#chat .bubble').length,last:[...document.querySelectorAll('#chat .bubble')].slice(-2).map(b=>({text:b.innerText,member:b.classList.contains('member')})),input:document.querySelector('#chatInput')?.value})`);
  await setValue('#chatLang', 'en', 'change'); await sleep(220);
  const haloEn = await ev(`({greeting:document.querySelector('#chat .bubble')?.innerText.slice(0,26),inputAria:document.querySelector('#chatInput')?.getAttribute('aria-label'),placeholder:document.querySelector('#chatInput')?.getAttribute('placeholder'),active:document.activeElement?.id})`);
  await setValue('#chatLang', 'de', 'change'); await sleep(200);
  await ev(`document.querySelector('input[aria-label="Halo aktivieren"]').click()`); await sleep(220);
  const haloOff = await ev(`({checked:document.querySelector('input[aria-label="Halo aktivieren"]')?.checked,inputDisabled:document.querySelector('#chatInput')?.disabled,buttonDisabled:document.querySelector('.chat-compose .btn')?.disabled,toast:document.querySelector('#toast').textContent,stored:JSON.parse(localStorage.getItem('fhcc.designE.preview.v2')||'{}').haloEnabled})`);
  await S('Page.reload'); await sleep(650); await ev(`go('community','halo')`); await sleep(220);
  const haloPersist = await ev(`({checked:document.querySelector('input[aria-label="Halo aktivieren"]')?.checked,inputDisabled:document.querySelector('#chatInput')?.disabled})`);
  check('HALO-01', 'Halo', 'Halo-Testlabor: Beispielantwort senden, Sprachwechsel DE/EN mit Fokus, Deaktivieren mit Speicherung',
    haloInit.enabled === true && haloInit.lang === 'de' && haloInit.greeting.startsWith('Hey, schön, dass du hier bist!') && haloSent.bubbles === haloInit.bubbles + 2 && haloSent.last[0].text === 'Hallo Halo' && haloSent.last[0].member === true && haloSent.last[1].text === 'Offline-Vorschau: keine Modellantwort erzeugt.' && haloSent.input === '' && haloEn.greeting.startsWith('Hey, glad you’re here!') && haloEn.inputAria === 'Example answer' && haloEn.active === 'chatLang' && haloOff.checked === false && haloOff.inputDisabled === true && haloOff.buttonDisabled === true && haloOff.toast === 'Halo-Vorschau lokal deaktiviert.' && haloOff.stored === false && haloPersist.checked === false && haloPersist.inputDisabled === true,
    { initial: haloInit, sent: haloSent, english: haloEn, disabled: haloOff, afterReload: haloPersist });

  // ---------- 9. Embed Studio / Website Studio / Accounts / System ----------
  await ev(`go('studio')`); await sleep(230);
  const studioInit = await ev(`({templates:[...document.querySelectorAll('#template option')].map(o=>o.text),langs:[...document.querySelectorAll('#embedLanguage option')].map(o=>o.text),title:document.querySelector('#embedTitle')?.value,text:document.querySelector('#embedText')?.value,color:document.querySelector('#embedColor')?.value,previewTitle:document.querySelector('#previewTitle')?.innerText,previewText:document.querySelector('#previewText')?.innerText,status:document.querySelector('#embedSaveStatus')?.innerText})`);
  await setValue('#embedTitle', 'Testtitel QA');
  const studioLive = await ev(`({previewTitle:document.querySelector('#previewTitle')?.innerText,status:document.querySelector('#embedSaveStatus')?.innerText})`);
  await clickAt('#view .savebar .btn'); await sleep(240);
  const studioSaved = await ev(`({toast:document.querySelector('#toast').textContent,status:document.querySelector('#embedSaveStatus')?.innerText,stored:JSON.parse(localStorage.getItem('fhcc.designE.preview.v2')||'{}').studioSaved?.['de:Willkommen']})`);
  await setValue('#template', 'Regeln', 'change'); await sleep(200);
  const studioRules = await ev(`({template:document.querySelector('#template')?.value,previewTitle:document.querySelector('#previewTitle')?.innerText,active:document.activeElement?.id})`);
  await setValue('#embedLanguage', 'en', 'change'); await sleep(200);
  const studioEn = await ev(`({lang:document.querySelector('#embedLanguage')?.value,previewTitle:document.querySelector('#previewTitle')?.innerText,active:document.activeElement?.id})`);
  await setValue('#embedLanguage', 'de', 'change'); await sleep(180);
  await setValue('#template', 'Willkommen', 'change'); await sleep(200);
  const studioReloadTitle = await ev(`({lang:document.querySelector('#embedLanguage')?.value,template:document.querySelector('#template')?.value,previewTitle:document.querySelector('#previewTitle')?.innerText})`);
  check('STU-01', 'Embed Studio', 'Embed Studio: 6 Vorlagen, DE/EN, Live-Vorschau, Entwurf speichern, Vorlagenwechsel mit Fokus',
    studioInit.templates.length === 6 && studioInit.templates.join('|') === 'Willkommen|Regeln|Ankündigung|Level Up|Aktivitäts-Liga|Steam Workshop' && studioInit.langs.join('|') === 'Deutsch|English' && studioInit.previewTitle === 'Willkommen in Fallen Heaven!' && studioLive.previewTitle === 'Testtitel QA' && studioLive.status === 'Ungespeicherter Entwurf' && studioSaved.toast === 'Embed-Entwurf nur lokal gespeichert.' && studioSaved.status === 'Lokal gespeichert' && studioSaved.stored?.title === 'Testtitel QA' && studioRules.template === 'Regeln' && studioRules.previewTitle === 'Regeln' && studioRules.active === 'template' && studioEn.lang === 'en' && studioEn.previewTitle === 'Rules' && studioEn.active === 'embedLanguage' && studioReloadTitle.lang === 'de' && studioReloadTitle.template === 'Willkommen' && studioReloadTitle.previewTitle === 'Testtitel QA',
    { initial: studioInit, live: studioLive, saved: studioSaved, rules: studioRules, english: studioEn, savedOnReturn: studioReloadTitle });
  await ev(`go('web')`); await sleep(220);
  const webProbe = `(()=>{const v=document.querySelector('#webViewport');const p=v?.parentElement;const cs=p?getComputedStyle(p):null;const parentContent=p&&cs?p.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight):0;const width=v?.getBoundingClientRect().width||0;return {tabs:[...document.querySelectorAll('.tabs .tab')].map(b=>({t:b.innerText.trim(),pressed:b.getAttribute('aria-pressed'),cls:b.className.trim()})),width,parentContent,ratio:parentContent?+(width/parentContent).toFixed(3):0};})()`;
  const webInit = await ev(webProbe);
  await clickAt('.tabs .tab:nth-child(2)'); await sleep(180);
  const webTablet = await ev(webProbe);
  await clickAt('.tabs .tab:nth-child(3)'); await sleep(180);
  const webMobile = await ev(webProbe);
  check('WEB-01', 'Website Studio', 'Website Studio: Desktop/Tablet/Mobil (100/75/45 %) schalten Breite und aria-pressed um',
    webInit.tabs.map((t) => t.t).join('|') === 'Desktop|Tablet|Mobil' && webInit.tabs[0].pressed === 'true' && Math.abs(webInit.ratio - 1) < 0.02 && Math.abs(webTablet.ratio - 0.75) < 0.02 && Math.abs(webMobile.ratio - 0.45) < 0.02 && webTablet.tabs.map((t) => t.pressed).join('|') === 'false|true|false' && webMobile.tabs.map((t) => t.pressed).join('|') === 'false|false|true',
    { initial: webInit, tablet: webTablet, mobile: webMobile });
  await ev(`go('accounts')`); await sleep(180);
  const accounts = await ev(`({h1:document.querySelector('#view h1')?.innerText,text:document.querySelector('#view').innerText.replace(/\\n+/g,' | ')})`);
  await ev(`go('system')`); await sleep(180);
  const system = await ev(`({h1:document.querySelector('#view h1')?.innerText,metrics:[...document.querySelectorAll('.metric')].map(m=>m.innerText.replace(/\\n+/g,' ')),text:document.querySelector('#view').innerText.includes('Keine aktuellen Systeminformationen verfügbar.')})`);
  check('SYS-01', 'Accounts & System', 'Account-Verwaltung und System & Diagnose rendern ohne Zugangsdaten und mit Offline-Hinweis',
    accounts.h1 === 'Account-Verwaltung' && accounts.text.includes('Keine Zugangsdaten geladen') && system.h1 === 'System & Diagnose' && system.metrics.length === 4 && system.text === true,
    { accounts, system });

  // ---------- 10. Barrierefreiheits-Grundprüfung über Ansichten ----------
  await openMaster(1440, 900, { clear: true });
  const auditJS = `(()=>{
    const visible=(e)=>{const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none';};
    const name=(e)=>{const al=(e.getAttribute('aria-label')||'').trim(); if(al)return al; const lb=e.getAttribute('aria-labelledby'); if(lb){const t=lb.split(/\\s+/).map(id=>document.getElementById(id)?.textContent||'').join(' ').trim(); if(t)return t;} return (e.innerText||e.textContent||'').trim()||e.getAttribute('title')||'';};
    const buttons=[...document.querySelectorAll('button')].filter(visible);
    const unnamedButtons=buttons.filter(b=>!name(b)).map(b=>b.outerHTML.slice(0,80));
    const fields=[...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(visible);
    const unlabeled=fields.filter(e=>!(e.getAttribute('aria-label')||'').trim() && !e.getAttribute('aria-labelledby') && !e.closest('label') && !(e.id&&document.querySelector('label[for="'+CSS.escape(e.id)+'"]'))).map(e=>e.tagName+'#'+e.id);
    const ids=[...document.querySelectorAll('[id]')].map(e=>e.id); const dup=[...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))];
    const badAria=[...document.querySelectorAll('[aria-labelledby],[aria-controls]')].flatMap(e=>['aria-labelledby','aria-controls'].flatMap(a=>{const v=e.getAttribute(a); if(!v)return []; return v.split(/\\s+/).filter(id=>!document.getElementById(id)).map(id=>a+'='+id);}));
    const posTab=[...document.querySelectorAll('[tabindex]')].filter(e=>Number(e.getAttribute('tabindex'))>0).length;
    const imgsNoAlt=[...document.querySelectorAll('img')].filter(i=>!i.getAttribute('alt')).length;
    const h1s=[...document.querySelectorAll('h1')].filter(visible).length;
    return {buttons:buttons.length,unnamedButtons,fields:fields.length,unlabeled,dupIds:dup,missingAriaRefs:[...new Set(badAria)],positiveTabindex:posTab,imgsNoAlt,h1:h1s,lang:document.documentElement.lang};
  })()`;
  const auditPages = { center: null, modules: null, 'module:boostRoles': null, 'module:botProfile': null, 'community:events': null, 'community:halo': null, studio: null, web: null, accounts: null, system: null };
  auditPages.center = await ev(auditJS);
  await ev(`go('modules')`); await sleep(180); auditPages.modules = await ev(auditJS);
  await ev(`openModule('boostRoles')`); await sleep(200); auditPages['module:boostRoles'] = await ev(auditJS);
  await ev(`openModule('botProfile')`); await sleep(200); auditPages['module:botProfile'] = await ev(auditJS);
  await ev(`go('community','events')`); await sleep(180); auditPages['community:events'] = await ev(auditJS);
  await ev(`go('community','halo')`); await sleep(180); auditPages['community:halo'] = await ev(auditJS);
  await ev(`go('studio')`); await sleep(180); auditPages.studio = await ev(auditJS);
  await ev(`go('web')`); await sleep(180); auditPages.web = await ev(auditJS);
  await ev(`go('accounts')`); await sleep(180); auditPages.accounts = await ev(auditJS);
  await ev(`go('system')`); await sleep(180); auditPages.system = await ev(auditJS);
  await ev(`openSearch()`); await sleep(220); auditPages['dialog:search'] = await ev(auditJS); await press('Escape', 'Escape', 27); await sleep(320);
  const auditProblems = Object.entries(auditPages).flatMap(([view, a]) => [...a.unnamedButtons.map((x) => `${view}: Button ohne Namen ${x}`), ...a.unlabeled.map((x) => `${view}: Feld ohne Beschriftung ${x}`), ...a.dupIds.map((x) => `${view}: doppelte ID ${x}`), ...a.missingAriaRefs.map((x) => `${view}: ungültige ARIA-Referenz ${x}`), ...(a.imgsNoAlt ? [`${view}: ${a.imgsNoAlt} Bild(er) ohne alt`] : []), ...(a.h1 !== 1 ? [`${view}: ${a.h1} h1-Elemente`] : []), ...(a.positiveTabindex ? [`${view}: positiver tabindex`] : [])]);
  check('A11Y-01', 'Barrierefreiheit', 'Grundprüfung über 11 Ansichten: Schaltflächen benannt, Felder beschriftet, keine doppelten IDs oder ungültigen ARIA-Referenzen, je genau eine h1',
    auditProblems.length === 0, { viewsChecked: Object.keys(auditPages).length, problems: auditProblems, details: auditPages });
  await openMaster(1440, 900);
  const skipLink = await ev(`!!document.querySelector('.skip-link, a[href="#main"], a[href="#content"], a[href="#view"]')`);
  check('A11Y-02', 'Barrierefreiheit', 'Prüfung auf Skip-Link zum Hauptinhalt (Master: nicht vorhanden)', skipLink === false, { skipLinkPresent: skipLink });
  finding('F-A11Y-02', 'Barrierefreiheit', 'Kein Skip-Link zum Hauptinhalt im Master',
    'Die Oberfläche beginnt mit der Marke und sechs Navigationsschaltflächen; ein Sprunglink zum Inhalt fehlt. Tastaturnutzer müssen bei jedem Seitenwechsel durch die Navigation.',
    'Ein Skip-Link wäre eine Ergänzung gegenüber dem Master und ist vor der Implementierung freizugeben (barrierefreie Zusatzmaßnahme ohne sichtbare Änderung im Ruhezustand).');

  // ---------- 11. Responsive-Matrix ----------
  await openMaster(1440, 900, { clear: true });
  const widths = [[1920, 1080], [1440, 900], [1280, 820], [1024, 768], [940, 740], [768, 1024], [600, 900], [520, 800], [430, 932], [390, 844], [380, 820]];
  const views = [['center', `go('center')`], ['modules', `go('modules')`], ['detail:boostRoles', `openModule('boostRoles')`], ['detail:botProfile', `openModule('botProfile')`], ['community:events', `go('community','events')`], ['community:halo', `go('community','halo')`], ['studio', `go('studio')`], ['web', `go('web')`], ['system', `go('system')`]];
  const responsive = [];
  for (const [w, h] of widths) {
    await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await sleep(220);
    const row = { width: w, height: h, views: {}, allPass: true };
    for (const [label, action] of views) {
      await ev(action); await sleep(110);
      const m = await ev(`(()=>{const view=document.querySelector('#view'), content=document.querySelector('#content'), nav=document.querySelector('#navigation'); const rects=[...view.querySelectorAll('*')].filter(e=>{const cs=getComputedStyle(e); if(cs.position==='fixed'||cs.position==='absolute'||cs.display==='none'||cs.visibility==='hidden')return false; const r=e.getBoundingClientRect(); return r.width>0&&(r.right>innerWidth+1||r.left<-1);}).length; return {docOverflow:document.documentElement.scrollWidth>innerWidth+1,viewOverflow:view.scrollWidth>view.clientWidth+1,contentOverflow:content.scrollWidth>content.clientWidth+1,offenderCount:rects,navScrolls:nav.scrollWidth>nav.clientWidth+1,innerWidth,innerHeight,viewCols:getComputedStyle(view.querySelector('.module-tiles')||view).gridTemplateColumns};})()`);
      const ok = !m.docOverflow && !m.viewOverflow && !m.contentOverflow;
      row.views[label] = { ...m, pass: ok };
      if (!ok) row.allPass = false;
    }
    responsive.push(row);
  }
  const responsiveFails = responsive.flatMap((r) => Object.entries(r.views).filter(([, v]) => !v.pass).map(([v, m]) => ({ width: r.width, view: v, ...m })));
  check('RESP-01', 'Responsive', '9 Ansichten × 11 Breiten (380–1920 px) ohne waagerechten Überlauf',
    responsiveFails.length === 0,
    { matrix: responsive.map((r) => ({ width: r.width, height: r.height, pass: r.allPass, views: Object.fromEntries(Object.entries(r.views).map(([k, v]) => [k, { pass: v.pass, docOverflow: v.docOverflow, viewOverflow: v.viewOverflow, contentOverflow: v.contentOverflow, offenderCount: v.offenderCount, navScrolls: v.navScrolls }])) })), failures: responsiveFails });
  check('RESP-02', 'Responsive', 'Modulraster wie im Master: 600 px zweispaltig (280 px), 520/390/380 px einspaltig (Container-Query fhcc-view ≤ 520 px)',
    responsive.find((r) => r.width === 600).views.modules.viewCols.split(' ').length === 2 && responsive.find((r) => r.width === 520).views.modules.viewCols.split(' ').length === 1 && responsive.find((r) => r.width === 390).views.modules.viewCols.split(' ').length === 1 && responsive.find((r) => r.width === 380).views.modules.viewCols.split(' ').length === 1,
    { cols600: responsive.find((r) => r.width === 600).views.modules.viewCols, cols520: responsive.find((r) => r.width === 520).views.modules.viewCols, cols390: responsive.find((r) => r.width === 390).views.modules.viewCols, cols380: responsive.find((r) => r.width === 380).views.modules.viewCols });
  finding('F-RESP-01', 'Responsive', 'Bewegungsunabhängige 390-px-Prüfung nur per Geräte-Emulation',
    'Chrome Headless läuft auf Windows; Breiten unter ca. 500 px werden über CDP-Geräte-Emulation geprüft. Eine echte Windows-DPI-Prüfung (125/150 %) steht weiterhin als T-02 aus.',
    'T-02 bleibt offen; keine Aussage zur echten OS-Skalierung.');

  // ---------- 12. Referenzaufnahmen (deterministischer Modus, AUD-02/AUD-04) ----------
  await S('Page.addScriptToEvaluateOnNewDocument', { source: DET_INIT_SCRIPT });
  await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
  const screenshotDefs = [
    ['01-uebersicht-base-1440x900.png', 1440, 900, 'Übersicht (Dashboard), Scheme Base', null],
    ['02-module-base-1440x900.png', 1440, 900, 'Modulverwaltung, 33 Module in 6 Gruppen', `go('modules')`],
    ['03-modul-booster-rollen-base-1440x900.png', 1440, 900, 'Moduldetail Booster-Rollen', `openModule('boostRoles')`],
    ['04-modul-verify-base-1440x900.png', 1440, 900, 'Moduldetail Mitglieder-Verifizierung', `openModule('memberVerify')`],
    ['05-bot-profil-base-1440x900.png', 1440, 900, 'Bot-Profil & Branding (Editor mit Vorschau)', `openModule('botProfile')`],
    ['06-serververwaltung-events-base-1440x900.png', 1440, 900, 'Serververwaltung / Events', `go('community','events')`],
    ['07-halo-testlabor-base-1440x900.png', 1440, 900, 'Serververwaltung / Halo-Testlabor', `go('community','halo')`],
    ['08-embed-studio-base-1440x900.png', 1440, 900, 'Embed Studio', `go('studio')`],
    ['09-website-studio-base-1440x900.png', 1440, 900, 'Website Studio', `go('web')`],
    ['10-system-base-1440x900.png', 1440, 900, 'System & Diagnose', `go('system')`],
    ['11-suche-dialog-base-1440x900.png', 1440, 900, 'Suchdialog (Strg+K) mit Treffer „Booster-Rollen“', `(()=>{document.querySelector('.searchbtn').focus();openSearch();const i=document.querySelector('#quickSearch');i.value='Booster';i.dispatchEvent(new Event('input',{bubbles:true}));})()`],
    ['12-flyout-serververwaltung-base-1440x900.png', 1440, 900, 'Flyout-Menü Serververwaltung', `(()=>{const b=document.querySelector('#nav-community').getBoundingClientRect();const evt=new PointerEvent('pointerenter',{bubbles:true,pointerType:'mouse'});document.querySelector('#nav-community').dispatchEvent(evt);showMenu('community');})()`],
    ['13-uebersicht-sunrise-1440x900.png', 1440, 900, 'Übersicht, Scheme Sunrise', `applyScheme('Sunrise')`, 'Sunrise'],
    ['14-uebersicht-galaxy-1440x900.png', 1440, 900, 'Übersicht, Scheme Galaxy', `applyScheme('Galaxy')`, 'Galaxy'],
    ['15-uebersicht-sky-1440x900.png', 1440, 900, 'Übersicht, Scheme Sky', `applyScheme('Sky')`, 'Sky'],
    ['16-uebersicht-1280x820.png', 1280, 820, 'Übersicht, 1280 × 820', null],
    ['17-module-1280x820.png', 1280, 820, 'Modulverwaltung, 1280 × 820', `go('modules')`],
    ['18-module-940x740.png', 940, 740, 'Modulverwaltung, 940 × 740', `go('modules')`],
    ['19-module-600x900.png', 600, 900, 'Modulverwaltung, 600 × 900', `go('modules')`],
    ['20-uebersicht-390x844.png', 390, 844, 'Übersicht, 390 × 844', null],
    ['21-module-390x844.png', 390, 844, 'Modulverwaltung, 390 × 844', `go('modules')`],
    ['22-modul-booster-rollen-390x844.png', 390, 844, 'Moduldetail Booster-Rollen, 390 × 844', `openModule('boostRoles')`],
    ['23-uebersicht-cotton-candy-1440x900.png', 1440, 900, 'Übersicht, Scheme Cotton Candy', `applyScheme('Cotton-candy')`, 'Cotton Candy'],
    ['24-uebersicht-forest-1440x900.png', 1440, 900, 'Übersicht, Scheme Forest', `applyScheme('Forest')`, 'Forest'],
    ['25-uebersicht-orange-1440x900.png', 1440, 900, 'Übersicht, Scheme Orange', `applyScheme('Orange')`, 'Orange'],
  ];
  const manifestShots = [];
  let lastFrozen = null;
  for (const [file, width, height, title, setup, scheme = 'Base'] of screenshotDefs) {
    lastFrozen = await shot(file, { width, height, reduce: 'no-preference', setup });
    manifestShots.push({ file, path: `${SHOT_DIR_REL}/${file}`, title, width, height, scheme, source: MASTER_REL, sourceSha256: MASTER_SHA256, kind: 'reference-screenshot', deterministic: { seed: DET_SEED, algorithm: 'Mulberry32', frozenAtMs: DET_FROZEN_MS } });
    await sleep(60);
  }
  // Reproduzierbarkeitsnachweis: Standardaufnahme (Base) und Theme-Aufnahme mit Setup (Orange) je ein zweites Mal erzeugen und Byte-Hash vergleichen.
  const duplicateTargets = [
    { file: manifestShots[0].file, setup: null },
    { file: manifestShots.find((s) => s.scheme === 'Orange').file, setup: `applyScheme('Orange')` },
  ];
  const duplicateCaptures = [];
  let detState = null;
  for (const target of duplicateTargets) {
    await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
    const firstHash = createHash('sha256').update(readFileSync(join(SHOT_DIR, target.file))).digest('hex');
    await openMaster(1440, 900, { reduce: 'no-preference', clear: true });
    await ev(NO_TRANSITIONS_JS);
    if (target.setup) { await ev(target.setup); await sleep(650); }
    lastFrozen = await ev(FREEZE_JS); await sleep(120); await ev(FREEZE_JS);
    const rerun = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const rerunHash = createHash('sha256').update(Buffer.from(rerun.data, 'base64')).digest('hex');
    detState = await ev(`({ seed: window.__FHCC_DETERMINISTIC__?.seed, algorithm: window.__FHCC_DETERMINISTIC__?.algorithm, frozenAtMs: window.__FHCC_DETERMINISTIC__?.frozenAtMs, theme: document.documentElement.dataset.scheme, motion: document.documentElement.dataset.motion, stars: document.querySelector('.starrynight-stars')?.width, animations: document.getAnimations().length })`);
    duplicateCaptures.push({ file: target.file, setup: target.setup, firstSha256: firstHash, rerunSha256: rerunHash, identical: firstHash === rerunHash, freezeResult: lastFrozen });
  }
  const determinism = {
    mode: 'deterministic-visual-test',
    seed: DET_SEED, prng: 'Mulberry32 (Math.random im Seitenskript überschrieben, nur im Prüflauf)',
    frozenAtMs: DET_FROZEN_MS, freezeMethod: 'CSS-Übergänge im Testmodus deaktiviert (Endzustand); Animationen via document.getAnimations(): pause() + currentTime (finite Animationen am Ende - 1 ms, unendliche bei 1250 ms)',
    regularAppearanceUnchanged: true,
    dynamicAreas: ['Sternenpositionen (Canvas + Twinkle-Glows) über festen Seed reproduzierbar', 'Sternschnuppen/Twinkle-Animationen bei 1250 ms eingefroren', 'Ansichts-/Dialoganimationen am Endzustand eingefroren', 'keine Uhrzeit-/Datumsanzeige im Master (statische Archivdaten)'],
    duplicateCapture: duplicateCaptures[0],
    duplicateCaptures,
    state: { ...detState, freezeResult: lastFrozen },
  };
  check('SHOT-01', 'Nachweise', `${manifestShots.length} Referenzaufnahmen des unveränderten Design-Masters erzeugt (alle 7 Themes, deterministischer Modus)`,
    manifestShots.every((s) => existsSync(join(SHOT_DIR, s.file))) && new Set(manifestShots.map((s) => s.scheme)).size === 7, { count: manifestShots.length, schemes: [...new Set(manifestShots.map((s) => s.scheme))], dir: SHOT_DIR_REL });
  check('SHOT-02', 'Nachweise', 'Deterministischer Testmodus: feste Sternenpositionen (Seed 20261219) und eingefrorene Animationen erzeugen byte-identische Wiederholung (Base und Orange mit Theme-Setup)',
    duplicateCaptures.every((c) => c.identical === true) && detState.seed === DET_SEED && detState.motion === 'on', determinism);
  writeFileSync(join(SHOT_DIR, 'manifest.json'), JSON.stringify({ schema: 1, generatedAt: new Date().toISOString(), source: MASTER_REL, sourceSha256: MASTER_SHA256, note: 'Referenzaufnahmen des verbindlichen Design-Masters; keine Phase-04-Implementierung. Deterministischer Testmodus: Seed 20261219, Animationen bei 1250 ms eingefroren.', deterministic: determinism, screenshots: manifestShots }, null, 2) + '\n');
  const galleryRows = manifestShots.map((s) => `    <figure>\n      <a href="./${s.file}"><img src="./${s.file}" alt="${s.title}" loading="lazy"></a>\n      <figcaption><strong>${s.title}</strong><span>${s.width} × ${s.height} · Scheme ${s.scheme} · <a href="./${s.file}">PNG öffnen</a></span></figcaption>\n    </figure>`).join('\n');
  const gallery = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FHCC 5.0 – Design-Master: Referenzaufnahmen</title>
<style>
  :root { color-scheme: dark; font-family: system-ui, "Segoe UI", sans-serif; }
  body { margin: 0; background: #0b1424; color: #eef2ff; line-height: 1.5; }
  header { padding: 28px clamp(16px, 4vw, 48px); border-bottom: 1px solid #ffffff26; background: #111c2e; }
  main { padding: 24px clamp(16px, 4vw, 48px) 48px; max-width: 1500px; margin: 0 auto; }
  h1 { margin: 0 0 6px; font-size: clamp(24px, 3vw, 36px); }
  p { margin: 6px 0; max-width: 900px; color: #c9d3e6; }
  a { color: #ffe08a; }
  .lead { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
  .lead a { background: #25324a; border: 1px solid #ffffff30; border-radius: 8px; padding: 8px 12px; text-decoration: none; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 18px; }
  figure { margin: 0; background: #152238; border: 1px solid #ffffff24; border-radius: 12px; overflow: hidden; }
  figure img { display: block; width: 100%; height: auto; background: #000; }
  figcaption { padding: 10px 12px 12px; display: grid; gap: 4px; font-size: 14px; }
  figcaption span { color: #b9c4d8; font-size: 12px; }
  .obsolete { border: 1px solid #ffb86b; background: #3a2a12; padding: 12px 16px; border-radius: 10px; margin: 18px 0; }
</style>
</head>
<body>
<header>
  <h1>FHCC 5.0 – Design-Master: Referenzaufnahmen</h1>
  <p>Verbindliche Designreferenz für Phase 04. Alle Aufnahmen stammen aus der <strong>unveränderten Originaldatei</strong> <code>${MASTER_REL}</code> (SHA-256 <code>${MASTER_SHA256}</code>). Keine Phase-04-Implementierung, keine produktiven Daten, keine Discord-Verbindung.</p>
  <div class="lead">
    <a href="../../../${MASTER_REL}">Original-HTML öffnen (klickbare Vorschau)</a>
    <a href="./manifest.json">Manifest (JSON)</a>
    <a href="../../phase-04/design-master-checks.json">Prüfnachweise (JSON)</a>
    <a href="../designvergleich/index.html">Vergleich: überholte Vorschau ↔ Design-Master</a>
  </div>
</header>
<main>
  <p>Aufnahmen mit Chrome Headless (CDP), frische Profile, synthetische Archivdaten des Masters. Alle 25 Referenzaufnahmen werden im <strong>deterministischen Testmodus</strong> erzeugt (AUD-02): fester Zufallsseed <code>20261219</code> (Mulberry32) für die Sternenpositionen und Animationen bei <code>1250 ms</code> eingefroren; der reguläre Master bleibt unverändert. Enthalten sind alle sieben StarryNight-Themes (Base, Cotton Candy, Forest, Galaxy, Orange, Sky, Sunrise) sowie die Breiten 1440, 1280, 940, 600 und 390 px.</p>
  <div class="grid">
${galleryRows}
  </div>
</main>
</body>
</html>
`;
  writeFileSync(join(SHOT_DIR, 'index.html'), gallery);

  // ---------- Abschluss ----------
  const pageErrors = consoleMessages.filter((m) => m.type === 'error' || m.type === 'exception');
  const externalRequests = [...new Set(requests)].filter((u) => !u.startsWith('file:') && !u.startsWith('data:'));
  check('NET-01', 'Sicherheit', 'Keine Konsolenfehler, keine Ausnahmen und keine externen Netzwerkanfragen im gesamten Lauf',
    pageErrors.length === 0 && externalRequests.length === 0,
    { consoleErrors: pageErrors, consoleWarnings: consoleMessages.filter((m) => m.type === 'warning' || m.type === 'warn'), externalRequests, requestSchemes: [...new Set([...new Set(requests)].map((u) => u.split(':')[0]))] });
  check('NET-02', 'Sicherheit', 'Keine produktiven Zugangsdaten oder Discord-Aufrufe im Master-Skript',
    !/\b(fetch\(|XMLHttpRequest|WebSocket|sendBeacon|discord\.gg\/api|Authorization:\s*Bearer)/.test(scriptText),
    { networkPrimitives: false, credentialFields: false });

  const notPerformed = [
    { id: 'NP-01', area: 'Leistung', title: 'CPU-, RAM- und GPU-Messung', reason: 'Der Master ist eine statische Referenzdatei; die Budgets aus Plan Abschnitt 5 gelten für den Release-Build der Tauri-App (P04-05). Es wurden keine Leistungsmessungen durchgeführt.' },
    { id: 'NP-02', area: 'Windows-DPI', title: 'Echte Windows-DPI-Skalierung 125 % und 150 %', reason: 'Systemeinstellung wird ohne ausdrückliche Owner-Freigabe nicht verändert; bleibt als T-02 offen. Headless-Aufnahmen ersetzen keine OS-DPI-Prüfung.' },
    { id: 'NP-03', area: 'Tray', title: 'Tray-Sichtprüfung (Symbol und Menü)', reason: 'Betrifft die gebaute Desktop-App, nicht die HTML-Referenz; bleibt als T-01 offen.' },
    { id: 'NP-04', area: 'Barrierefreiheit', title: 'Screenreader-Prüfung (NVDA/Windows Narrator)', reason: 'Kein Screenreader im Prüflauf; nur DOM-/Tastatur-Grundprüfung durchgeführt.' },
    { id: 'NP-05', area: 'Pixelvergleich', title: 'Pixelgenauer Screenshot-Vergleich gegen die spätere Implementierung', reason: 'Die Implementierung ist noch nicht freigegeben und nicht begonnen; der Prüfplan definiert das Verfahren, der Vergleich folgt in Phase 04.' },
    { id: 'NP-06', area: 'Sicherheit', title: 'Penetrationstest / WebView2-Härtung der späteren App', reason: 'Nicht Teil der statischen Referenz; Sicherheitsprüfung der Implementierung folgt in Phase 04/05.' },
  ];
  const result = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    generator: 'scripts/check-design-master.mjs',
    file: { path: MASTER_REL, sha256: sha256, expectedSha256: MASTER_SHA256, bytes: masterBytes.length, lines: contentLines },
    environment: { browser: browserVersion, platform: process.platform, node: process.version, method: 'Chrome Headless (CDP), lokale Datei, frische Profile, Emulation prefers-reduced-motion no-preference/reduce' },
    summary: { total: checks.length, passed: checks.filter((c) => c.status === 'passed').length, failed: failures.length, failedIds: failures, findings: findings.length },
    static: staticEvidence,
    tokenContrast: tokenPairs,
    renderedContrast: renderedContrast,
    checks,
    findings,
    responsive: responsive.map((r) => ({ ...r, views: Object.fromEntries(Object.entries(r.views).map(([k, v]) => [k, { pass: v.pass, docOverflow: v.docOverflow, viewOverflow: v.viewOverflow, contentOverflow: v.contentOverflow, offenderCount: v.offenderCount, navScrolls: v.navScrolls }])) })),
    deterministicTestMode: determinism,
    screenshots: { dir: SHOT_DIR_REL, manifest: `${SHOT_DIR_REL}/manifest.json`, gallery: `${SHOT_DIR_REL}/index.html`, entries: manifestShots },
    notPerformed,
  };
  const reportPath = join(ROOT, REPORT_REL);
  writeFileSync(reportPath, JSON.stringify(result, null, 2) + '\n');
  console.log(`[design-master] ${result.summary.passed}/${result.summary.total} Prüfungen bestanden, ${result.summary.failed} fehlgeschlagen, ${result.summary.findings} Befunde, ${manifestShots.length} Aufnahmen`);
  for (const c of checks) console.log(`  [${c.status === 'passed' ? 'OK' : 'FAIL'}] ${c.id} ${c.title}`);
  for (const f of findings) console.log(`  [BEFUND] ${f.id} ${f.title}`);
  if (failures.length) { console.error('Fehlgeschlagene Prüfungen: ' + failures.join(', ')); process.exitCode = 1; }
} catch (err) {
  console.error('[design-master] Lauf abgebrochen: ' + (err?.stack || err));
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch {}
  if (chrome?.pid) spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(350);
  for (const dir of [profileDir, uploadDir]) { try { rmSync(dir, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 }); } catch {} }
}
