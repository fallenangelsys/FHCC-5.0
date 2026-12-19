#!/usr/bin/env node
/**
 * Prüft die klickbare Phase-04-Vorschau in Chrome (Headless) über das
 * DevTools-Protokoll. Voraussetzung: die Vorschau wird lokal ausgeliefert
 * (Standard http://127.0.0.1:4173/, änderbar über FHCC_PREVIEW_URL).
 *
 * Geprüft werden:
 *  - P04-F01: Tastaturfokus beim Hinzufügen/Entfernen von Favoriten
 *  - P04-F02: keine Hintergrund-Navigation per Tastenkürzel bei offenem Dialog
 *  - P04-F04: Katalog entspricht dem verbindlichen Funktionskatalog
 * Ergebnis: reports/phase-04/preview-checks.json
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.FHCC_PREVIEW_URL || 'http://127.0.0.1:4173/';
const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const browser = BROWSERS.find((p) => existsSync(p));
if (!browser) {
  console.error('[check] Kein Chrome/Edge gefunden. CHROME_PATH setzen.');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), 'fhcc5-preview-check-'));
const child = spawn(browser, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank',
], { stdio: 'ignore' });

async function getVersion() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return await res.json();
    } catch { /* Browser startet noch */ }
    await sleep(150);
  }
  throw new Error('Browser-DevTools nicht erreichbar.');
}

const version = await getVersion();
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let nextId = 1;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(msg.params.exceptionDetails?.text || 'exception');
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry?.level === 'error') {
    consoleErrors.push(msg.params.entry.text);
  }
};
function send(method, params = {}, sessionId) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

const target = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Log.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 820, deviceScaleFactor: 1, mobile: false }, sessionId);

async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
  if (res.exceptionDetails) throw new Error('JS-Fehler: ' + (res.exceptionDetails.exception?.description || res.exceptionDetails.text));
  return res.result.value;
}
async function waitReady() {
  for (let i = 0; i < 60; i++) {
    try { if (await evaluate('document.readyState === "complete" && !!document.querySelector(".app")')) return; } catch { /* lädt */ }
    await sleep(100);
  }
  throw new Error('Vorschau nicht bereit.');
}
async function openView(url) {
  await send('Page.navigate', { url: BASE + url }, sessionId);
  await waitReady();
  await evaluate('localStorage.clear()');
  await send('Page.reload', {}, sessionId);
  await waitReady();
  await sleep(150);
}
const KEYS = {
  space: { key: ' ', code: 'Space', windowsVirtualKeyCode: 32 },
  enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 },
  escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
  slash: { key: '/', code: 'Slash', windowsVirtualKeyCode: 191 },
  ctrl1: { key: '1', code: 'Digit1', windowsVirtualKeyCode: 49, modifiers: 2 },
  ctrl2: { key: '2', code: 'Digit2', windowsVirtualKeyCode: 50, modifiers: 2 },
  ctrl3: { key: '3', code: 'Digit3', windowsVirtualKeyCode: 51, modifiers: 2 },
  ctrl4: { key: '4', code: 'Digit4', windowsVirtualKeyCode: 52, modifiers: 2 },
};
async function press(name) {
  const k = KEYS[name];
  await send('Input.dispatchKeyEvent', { type: 'keyDown', ...k }, sessionId);
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...k }, sessionId);
  await sleep(120);
}

const checks = [];
function record(id, description, expected, actual, pass) {
  checks.push({ id, description, expected, actual, pass: Boolean(pass) });
  console.log(`[${pass ? 'OK' : 'FEHLER'}] ${id}: erwartet ${JSON.stringify(expected)}, ist ${JSON.stringify(actual)}`);
}

try {
  /* ---------- Katalog gegen verbindlichen Funktionskatalog ---------- */
  await openView('?view=catalog&theme=dark&accent=aurora');
  const catalog = await evaluate(`(() => {
    const first = document.querySelector('#module-grid .module-card');
    return {
      options: [...document.querySelectorAll('#module-category option')].map((o) => o.value),
      cards: document.querySelectorAll('#module-grid .module-card').length,
      firstId: first.dataset.id,
      firstTitle: first.querySelector('h3').textContent,
      firstCategory: first.querySelector('.chip').textContent,
      firstFields: first.querySelector('.mc-foot span').textContent,
      countText: document.querySelector('#result-count').textContent.trim(),
    };
  })()`);
  record('F04-kategorien',
    'Kategorieauswahl entspricht der zentralen Registry',
    ['Alle', 'Support', 'Moderation', 'Community', 'Wirtschaft', 'Automatisierung', 'Verwaltung'],
    catalog.options, JSON.stringify(catalog.options) === JSON.stringify(['Alle', 'Support', 'Moderation', 'Community', 'Wirtschaft', 'Automatisierung', 'Verwaltung']));
  record('F04-anzahl', '33 Module im Katalog', 33, catalog.cards, catalog.cards === 33);
  record('F04-erster-eintrag',
    'Erster Eintrag: Titel, Kategorie und Felderzahl aus dem verbindlichen Katalog',
    { id: 'accountGuard', title: 'Kontoschutz · Auto-Bann', category: 'Moderation', fields: '10 Felder · v1.0.0' },
    { id: catalog.firstId, title: catalog.firstTitle, category: catalog.firstCategory, fields: catalog.firstFields },
    catalog.firstId === 'accountGuard' && catalog.firstTitle === 'Kontoschutz · Auto-Bann' && catalog.firstCategory === 'Moderation' && catalog.firstFields.startsWith('10 Felder'));
  const counts = await evaluate(`(() => {
    const sel = document.querySelector('#module-category');
    const out = {};
    for (const c of ['Support', 'Moderation', 'Community', 'Wirtschaft', 'Automatisierung', 'Verwaltung']) {
      sel.value = c; sel.dispatchEvent(new Event('change', { bubbles: true }));
      out[c] = document.querySelectorAll('#module-grid .module-card').length;
    }
    sel.value = 'Alle'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    return out;
  })()`);
  record('F04-kategorieverteilung',
    'Modulanzahl je Bindungskategorie (Summe 33)',
    { Support: 1, Moderation: 9, Community: 10, Wirtschaft: 2, Automatisierung: 3, Verwaltung: 8 },
    counts, JSON.stringify(counts) === JSON.stringify({ Support: 1, Moderation: 9, Community: 10, Wirtschaft: 2, Automatisierung: 3, Verwaltung: 8 }));

  /* ---------- P04-F01: Fokus bei Favoriten ---------- */
  const firstFav = await evaluate(`(() => {
    const b = document.querySelector('#module-grid [data-fav]');
    b.focus();
    return { id: b.dataset.fav, focused: document.activeElement === b };
  })()`);
  await press('space');
  const afterAdd = await evaluate(`(() => {
    const a = document.activeElement;
    return {
      activeFav: a && a.dataset ? a.dataset.fav || null : null,
      activePressed: a && a.getAttribute ? a.getAttribute('aria-pressed') : null,
      sameElement: a && a.dataset ? a.dataset.fav === ${JSON.stringify(firstFav.id)} : false,
      favCount: document.querySelector('#fav-count').textContent,
      itemPressed: document.querySelector('#module-grid [data-fav="${firstFav.id}"]')?.getAttribute('aria-pressed'),
    };
  })()`);
  record('F01-hinzufuegen',
    'Fokus bleibt auf dem Stern der Karte, nachdem der Favorit hinzugefügt wurde',
    { activeFav: firstFav.id, activePressed: 'true', favCount: '1', itemPressed: 'true' },
    afterAdd,
    afterAdd.activeFav === firstFav.id && afterAdd.activePressed === 'true' && afterAdd.favCount === '1' && afterAdd.itemPressed === 'true' && afterAdd.sameElement);
  await press('space');
  const afterRemove = await evaluate(`(() => {
    const a = document.activeElement;
    return {
      activeFav: a && a.dataset ? a.dataset.fav || null : null,
      activePressed: a && a.getAttribute ? a.getAttribute('aria-pressed') : null,
      favCount: document.querySelector('#fav-count').textContent,
      itemPressed: document.querySelector('#module-grid [data-fav="${firstFav.id}"]')?.getAttribute('aria-pressed'),
    };
  })()`);
  record('F01-entfernen',
    'Fokus bleibt auf dem Stern der Karte, nachdem der Favorit entfernt wurde',
    { activeFav: firstFav.id, activePressed: 'false', favCount: '0', itemPressed: 'false' },
    afterRemove,
    afterRemove.activeFav === firstFav.id && afterRemove.activePressed === 'false' && afterRemove.favCount === '0' && afterRemove.itemPressed === 'false');

  // Favorit im Dialog
  await openView('?view=catalog&theme=dark&accent=aurora');
  await evaluate(`document.querySelector('#module-grid [data-open]').click()`);
  const dialogFav = await evaluate(`(() => {
    const d = document.querySelector('#module-dialog');
    const f = document.querySelector('#modal-fav');
    f.focus();
    return { open: d.open, focused: document.activeElement === f };
  })()`);
  await press('space');
  const dialogFavAfter = await evaluate(`(() => {
    const a = document.activeElement;
    return {
      focusBeforePress: ${JSON.stringify(dialogFav.focused)},
      activeId: a ? a.id : null,
      dialogOpen: document.querySelector('#module-dialog').open,
      pressed: document.querySelector('#modal-fav').getAttribute('aria-pressed'),
      favCount: document.querySelector('#fav-count').textContent,
    };
  })()`);
  record('F01-dialog',
    'Fokus bleibt auf dem Favoriten-Button im Dialog',
    { activeId: 'modal-fav', dialogOpen: true, pressed: 'true', favCount: '1' },
    dialogFavAfter,
    dialogFav.open && dialogFav.focused && dialogFavAfter.activeId === 'modal-fav' && dialogFavAfter.dialogOpen && dialogFavAfter.pressed === 'true' && dialogFavAfter.favCount === '1');

  /* ---------- P04-F02: Tastenkürzel bei offenem Dialog ---------- */
  const dialogShortcut = [];
  for (const key of ['ctrl1', 'ctrl3', 'ctrl4']) {
    await press(key);
    dialogShortcut.push(await evaluate(`(() => {
      const d = document.querySelector('#module-dialog');
      const a = document.activeElement;
      return {
        view: document.querySelector('.view:not([hidden])').dataset.view,
        dialogOpen: d.open,
        focusInDialog: !!(a && d.contains(a)),
      };
    })()`));
  }
  const blocked = dialogShortcut.every((r) => r.view === 'catalog' && r.dialogOpen && r.focusInDialog);
  record('F02-dialog-sperrt-kuerzel',
    'Strg+1/3/4 ändern die Ansicht nicht, solange der Dialog offen ist; Fokus bleibt im Dialog',
    'alle: view=catalog, dialogOpen=true, focusInDialog=true',
    dialogShortcut, blocked);
  await press('slash');
  const slashState = await evaluate(`({ view: document.querySelector('.view:not([hidden])').dataset.view, activeId: document.activeElement ? document.activeElement.id : null, dialogOpen: document.querySelector('#module-dialog').open })`);
  record('F02-dialog-sperrt-suche',
    'Taste „/“ fokussiert bei offenem Dialog nicht die Suche im Hintergrund',
    { view: 'catalog', activeId: 'modal-fav', dialogOpen: true },
    slashState, slashState.view === 'catalog' && slashState.activeId !== 'module-search' && slashState.dialogOpen);
  await press('escape');
  const afterEsc = await evaluate(`({ dialogOpen: document.querySelector('#module-dialog').open })`);
  await press('ctrl1');
  const afterCtrl1 = await evaluate(`({ view: document.querySelector('.view:not([hidden])').dataset.view })`);
  await press('ctrl2');
  const afterCtrl2 = await evaluate(`({ view: document.querySelector('.view:not([hidden])').dataset.view })`);
  record('F02-nach-escape',
    'Nach Esc schließt der Dialog; Strg+1/Strg+2 funktionieren wieder',
    { dialogOpenAfterEsc: false, viewAfterCtrl1: 'overview', viewAfterCtrl2: 'catalog' },
    { dialogOpenAfterEsc: afterEsc.dialogOpen, viewAfterCtrl1: afterCtrl1.view, viewAfterCtrl2: afterCtrl2.view },
    afterEsc.dialogOpen === false && afterCtrl1.view === 'overview' && afterCtrl2.view === 'catalog');

  /* ---------- P04-F01: Fokus bei Filter „Nur Favoriten“ und in der Favoritenansicht ---------- */
  await openView('?view=catalog&theme=dark&accent=aurora');
  await evaluate(`(() => {
    const b = document.querySelector('#module-grid [data-fav]');
    b.focus();
  })()`);
  await press('space');
  await evaluate(`document.querySelector('#only-favs').click()`);
  const onlyFavBefore = await evaluate(`(() => {
    const b = document.querySelector('#module-grid [data-fav]');
    b.focus();
    return { id: b.dataset.fav, cards: document.querySelectorAll('#module-grid .module-card').length };
  })()`);
  await press('space');
  const onlyFavAfter = await evaluate(`({ activeId: document.activeElement ? document.activeElement.id : null, cards: document.querySelectorAll('#module-grid .module-card').length })`);
  record('F01-filter-leer',
    'Fokus fällt bei entfernter Favoritenkarte im Filter „Nur Favoriten“ auf „Filter zurücksetzen“',
    { cardsBefore: 1, activeId: 'reset-filter', cardsAfter: 0 },
    { cardsBefore: onlyFavBefore.cards, ...onlyFavAfter },
    onlyFavBefore.cards === 1 && onlyFavAfter.cards === 0 && onlyFavAfter.activeId === 'reset-filter');

  await openView('?view=catalog&theme=dark&accent=aurora');
  const favIds = await evaluate(`(() => {
    for (let i = 0; i < 2; i++) {
      const next = [...document.querySelectorAll('#module-grid [data-fav]')].find((b) => b.getAttribute('aria-pressed') === 'false');
      if (next) next.click();
    }
    document.querySelector('[data-nav="favorites"]').click();
    const favButtons = [...document.querySelectorAll('#favorites-grid [data-fav]')];
    if (favButtons[0]) favButtons[0].focus();
    return { ids: favButtons.map((b) => b.dataset.fav) };
  })()`);
  await press('space');
  const favAfterFirst = await evaluate(`(() => {
    const a = document.activeElement;
    return { activeFav: a && a.dataset ? a.dataset.fav || null : null, cards: document.querySelectorAll('#favorites-grid .module-card').length };
  })()`);
  record('F01-favoritenansicht',
    'Fokus bleibt nach dem Entfernen auf dem Stern der nächsten Favoritenkarte',
    { remaining: 1, activeFav: favIds.ids[1] },
    { remaining: favAfterFirst.cards, activeFav: favAfterFirst.activeFav },
    favAfterFirst.cards === 1 && favAfterFirst.activeFav === favIds.ids[1]);
  await press('space');
  const favAfterLast = await evaluate(`({ activeId: document.activeElement ? document.activeElement.id : null, cards: document.querySelectorAll('#favorites-grid .module-card').length })`);
  record('F01-favoriten-leer',
    'Fokus fällt bei leerer Favoritenansicht auf „Zum Modulkatalog“',
    { activeId: 'fav-to-catalog', cards: 0 },
    favAfterLast, favAfterLast.cards === 0 && favAfterLast.activeId === 'fav-to-catalog');

  /* ---------- P04-F04: Kategorieauswahl und Filterkombination ---------- */
  await openView('?view=catalog&theme=dark&accent=aurora');
  const searchResult = await evaluate(`(() => {
    const input = document.querySelector('#module-search');
    input.value = 'Booster';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return document.querySelectorAll('#module-grid .module-card').length;
  })()`);
  record('F04-suche', 'Suche „Booster“ findet 1 Modul', 1, searchResult, searchResult === 1);

  const allPassed = checks.every((c) => c.pass) && consoleErrors.length === 0;
  const outDir = join(ROOT, 'reports/phase-04');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'preview-checks.json'), JSON.stringify({
    date: '2026-12-19',
    url: BASE,
    browser: version.Browser,
    userAgent: version['User-Agent'],
    allPassed,
    checks,
    consoleErrors,
  }, null, 2) + '\n', 'utf8');
  console.log(`[check] ${checks.filter((c) => c.pass).length}/${checks.length} Prüfungen bestanden, Konsolenfehler: ${consoleErrors.length}.`);
  process.exitCode = allPassed ? 0 : 1;
} finally {
  try { ws.close(); } catch { /* egal */ }
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    child.kill('SIGKILL');
  }
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Temp bleibt ggf. */ }
}
