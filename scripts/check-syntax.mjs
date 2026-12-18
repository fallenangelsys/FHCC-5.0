#!/usr/bin/env node
/**
 * Syntaxprüfung aller JavaScript-Dateien des Repositories (node --check).
 * Rust-Dateien werden in der CI per cargo check/build geprüft.
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, listRepoFiles } from './lib/repo-files.mjs';

const files = listRepoFiles().filter((f) => /\.(js|mjs|cjs)$/.test(f) && !f.includes('/node_modules/') && !f.includes('/dist/') && !f.includes('/target/'));
let errors = 0;
for (const rel of files) {
  const res = spawnSync(process.execPath, ['--check', join(ROOT, rel)], { encoding: 'utf8', timeout: 30000 });
  if (res.status !== 0) {
    errors++;
    console.error(`[syntax] FEHLER ${rel}:\n${(res.stderr || res.stdout || '').trim().split('\n').slice(0, 6).join('\n')}`);
  }
}
if (errors) {
  console.error(`[syntax] ${errors} von ${files.length} Dateien mit Syntaxfehler.`);
  process.exit(1);
}
console.log(`[syntax] OK – ${files.length} JavaScript-Dateien geprüft (node ${process.version}).`);

// Zusätzlich: gemeinsame Datendatei muss zum Generator passen.
const res = spawnSync(process.execPath, [join(ROOT, 'scripts', 'generate-shared-data.mjs'), '--check'], { encoding: 'utf8', timeout: 30000 });
if (res.status !== 0) {
  console.error(`[syntax] Shared-Data-Prüfung fehlgeschlagen: ${(res.stderr || res.stdout || '').trim()}`);
  process.exit(1);
}
console.log(`[syntax] ${(res.stdout || '').trim()}`);
