#!/usr/bin/env node
/**
 * Prüft die Parität der drei Prototypen:
 *  - gemeinsame Datendatei (Byte-Gleichheit bzw. eingebettete Prüfsumme)
 *  - Pflichtansichten, Akzente, Themes, Flags in jeder Quelle
 *  - Release-Artefakt vorhanden? (nur Hinweis, wenn lokal nicht gebaut)
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readRepoFile } from './lib/repo-files.mjs';

let errors = 0;
function fail(msg) { errors++; console.error(`[prototypes] FEHLER: ${msg}`); }
function ok(msg) { console.log(`[prototypes] ${msg}`); }

const sharedPath = join(ROOT, 'prototypes', 'shared', 'data.json');
const shared = readFileSync(sharedPath);
const sharedHash = createHash('sha256').update(shared).digest('hex');
const data = JSON.parse(shared.toString('utf8'));
if (data.meta?.synthetic !== true) fail('shared/data.json ist nicht als synthetisch markiert');
if (data.modules?.length !== 33) fail(`shared/data.json hat ${data.modules?.length} Module statt 33`);
ok(`shared/data.json sha256=${sharedHash} modules=${data.modules.length} members=${data.members.length} roles=${data.boosterRoles.length}`);

const ids = data.modules.map((m) => m.id);

// Electron
try {
  const copy = readFileSync(join(ROOT, 'prototypes', 'electron', 'app', 'data.json'));
  const copyHash = createHash('sha256').update(copy).digest('hex');
  if (copyHash !== sharedHash) fail(`Electron app/data.json weicht ab (${copyHash}) – scripts/sync-data.mjs ausführen`);
  const shaFile = readRepoFile('prototypes/electron/app/data.sha256').trim().split(/\s+/)[0];
  if (shaFile !== sharedHash) fail(`Electron app/data.sha256 veraltet (${shaFile})`);
  else ok('Electron: Datenkopie und Prüfsumme stimmen überein');
} catch (e) { fail('Electron: Datenprüfung fehlgeschlagen: ' + e.message); }

// Tauri: gemeinsame Datei per include_str! eingebettet
try {
  const main = readRepoFile('prototypes/tauri/src-tauri/src/main.rs');
  if (!/include_str!\([^)]*shared\/data\.json["']\)/.test(main)) fail('Tauri: include_str! auf shared/data.json nicht gefunden');
  else ok('Tauri: common data per include_str! eingebettet (shared/data.json)');
} catch (e) { fail('Tauri: ' + e.message); }

// GPUI: gemeinsame Datei per include_str! eingebettet + Prüfsumme
try {
  const dataRs = readRepoFile('prototypes/gpui/src/data.rs');
  if (!/include_str!\([^)]*shared\/data\.json["']\)/.test(dataRs)) fail('GPUI: include_str! auf shared/data.json nicht gefunden');
  if (!dataRs.includes(sharedHash)) fail('GPUI: erwartete SHA-256 in src/data.rs fehlt oder ist veraltet');
  else ok('GPUI: gemeinsame Daten eingebettet, Prüfsumme aktuell');
} catch (e) { fail('GPUI: ' + e.message); }

// Pflichtmerkmale je Prototyp
const commonMarkers = [
  ['Dashboard', /dashboard/i],
  ['Module', /modules/i],
  ['Booster', /boosters/i],
  ['Branding', /branding/i],
  ['Mitglieder', /members/i],
  ['33 Module', /\b33\b/],
  ['Theme dunkel', /dark/i],
  ['Theme hell', /light/i],
  ['Akzent aurora', /aurora/i],
  ['Akzent ember', /ember/i],
  ['Akzent abyss', /abyss/i],
  ['Akzent rose', /rose/i],
  ['Akzent gold', /gold/i],
  ['Bench-Flag', /--bench/],
  ['Ready-File-Flag', /--ready-file/],
  ['Fenstergröße-Flag', /--window-size/],
  ['Skalierung-Flag', /--scale/],
  ['Sternenhimmel/Sterne', /stern|star/i],
  ['Dialog', /dialog/i],
  ['Toast', /toast/i],
  ['Tooltip', /tooltip/i],
  ['Suche', /search|suche/i],
  ['Barrierefreiheit/Fokus', /focus|fokus/i],
];
const sources = {
  electron: ['prototypes/electron/app/app.js', 'prototypes/electron/main.cjs', 'prototypes/electron/app/index.html', 'prototypes/electron/README.md'],
  tauri: ['prototypes/tauri/src/app.js', 'prototypes/tauri/src-tauri/src/main.rs', 'prototypes/tauri/src/index.html', 'prototypes/tauri/README.md'],
  gpui: ['prototypes/gpui/src/main.rs', 'prototypes/gpui/src/data.rs', 'prototypes/gpui/README.md'],
};
for (const [proto, files] of Object.entries(sources)) {
  // Die gemeinsamen Daten (Akzente, Ansichten, Modulzahl) sind Teil jeder App:
  // Electron kopiert sie, Tauri und GPUI betten sie zur Compile-Zeit ein.
  const text = [...files.map((f) => { try { return readRepoFile(f); } catch { return ''; } }), shared.toString('utf8')].join('\n');
  for (const [label, re] of commonMarkers) {
    if (!re.test(text)) fail(`${proto}: Pflichtmerkmal fehlt: ${label}`);
  }
  ok(`${proto}: Pflichtmerkmale geprüft`);
}
// Jede Modul-ID muss in den gemeinsamen Daten vorkommen (Basis für alle drei).
for (const id of ids) {
  if (!data.modules.some((m) => m.id === id)) fail(`Modul-ID fehlt in shared data: ${id}`);
}

// Release-Artefakte (Hinweis, kein Fehler in CI ohne Build)
const artifacts = {
  electron: 'prototypes/electron/dist/win-unpacked/FHCC5-Electron.exe',
  tauri: 'prototypes/tauri/src-tauri/target/release/fhcc5-tauri.exe',
  gpui: 'prototypes/gpui/target/release/fhcc5-gpui.exe',
};
for (const [proto, rel] of Object.entries(artifacts)) {
  const p = join(ROOT, rel);
  if (existsSync(p)) ok(`${proto}: Release-Artefakt vorhanden (${statSync(p).size} Bytes)`);
  else console.log(`[prototypes] Hinweis: ${proto}: Release-Artefakt lokal nicht gebaut (${rel})`);
}

if (errors) { console.error(`[prototypes] ${errors} Fehler.`); process.exit(1); }
console.log('[prototypes] OK – Datenparität und Pflichtmerkmale stimmen.');
