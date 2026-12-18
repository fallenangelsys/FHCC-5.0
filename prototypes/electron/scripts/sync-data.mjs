#!/usr/bin/env node
/**
 * Kopiert die gemeinsamen synthetischen Vergleichsdaten in den Electron-Prototyp
 * und prüft, dass die Kopie bytegleich mit prototypes/shared/data.json ist.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHARED = resolve(ROOT, '..', 'shared', 'data.json');
const TARGET = resolve(ROOT, 'app', 'data.json');
const HASH_FILE = resolve(ROOT, 'app', 'data.sha256');

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const shared = readFileSync(SHARED);
mkdirSync(dirname(TARGET), { recursive: true });
writeFileSync(TARGET, shared);
const copied = readFileSync(TARGET);
if (sha256(shared) !== sha256(copied)) {
  console.error('Datenkopie weicht von prototypes/shared/data.json ab.');
  process.exit(1);
}
writeFileSync(HASH_FILE, `${sha256(shared)}  data.json\n`, 'utf8');
const data = JSON.parse(shared.toString('utf8'));
console.log(`shared data synced: sha256=${sha256(shared)} modules=${data.modules.length} members=${data.members.length} boosterRoles=${data.boosterRoles.length} synthetic=${data.meta.synthetic}`);
