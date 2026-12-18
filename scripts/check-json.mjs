#!/usr/bin/env node
/**
 * JSON-Prüfung: alle JSON-Dateien des Repositories müssen gültig sein.
 * Zusätzlich werden die Pflichtfelder der gemeinsamen Prototypdaten geprüft.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, listRepoFiles } from './lib/repo-files.mjs';

const files = listRepoFiles().filter((f) => f.endsWith('.json') && !f.includes('/node_modules/') && !f.includes('/dist/') && !f.includes('/target/'));
let errors = 0;
for (const rel of files) {
  try {
    JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
  } catch (err) {
    errors++;
    console.error(`[json] FEHLER ${rel}: ${err.message}`);
  }
}
if (errors) process.exit(1);

const data = JSON.parse(readFileSync(join(ROOT, 'prototypes', 'shared', 'data.json'), 'utf8'));
const checks = [
  ['meta.synthetic', data.meta?.synthetic === true],
  ['modules == 33', data.modules?.length === 33],
  ['alle Module eindeutig', new Set(data.modules.map((m) => m.id)).size === 33],
  ['Status konsistent mit enabled', data.modules.every((m) => (m.enabled ? m.status !== 'disabled' : m.status === 'disabled'))],
  ['members >= 72', data.members?.length >= 72],
  ['boosterRoles == 16', data.boosterRoles?.length === 16],
  ['Rolle Trennzeichen == 2', data.boosterRoles.filter((r) => r.separator).length === 2],
  ['accents == 5', data.accents?.length === 5],
  ['themes dark/light', data.themes?.map((t) => t.id).join(',') === 'dark,light'],
  ['navigation == 5', data.navigation?.length === 5],
  ['tableRows == 500', data.tableRows === 500],
  ['keine echte Discord-ID (18-stellig 127...)', !JSON.stringify(data).includes('1276125977805721640')],
];
for (const [name, ok] of checks) {
  if (!ok) { errors++; console.error(`[json] shared data: ${name} fehlgeschlagen`); }
}
if (errors) process.exit(1);
console.log(`[json] OK – ${files.length} JSON-Dateien gültig; gemeinsame Daten konsistent (33 Module, ${data.members.length} Mitglieder, ${data.boosterRoles.length} Rollen).`);
