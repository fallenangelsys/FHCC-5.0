#!/usr/bin/env node
/**
 * Aktiviert die Repository-Hooks (.githooks) lokal.
 * Ändert nur die lokale Git-Konfiguration dieses Repositorys (core.hooksPath).
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
for (const hook of ['pre-commit', 'pre-push']) {
  const p = join(ROOT, '.githooks', hook);
  if (!existsSync(p)) {
    console.error(`Hook fehlt: ${p}`);
    process.exit(1);
  }
  try { chmodSync(p, 0o755); } catch {}
}
const res = spawnSync('git', ['config', '--local', 'core.hooksPath', '.githooks'], { cwd: ROOT, encoding: 'utf8' });
if (res.status !== 0) {
  console.error('git config fehlgeschlagen:', res.stderr);
  process.exit(1);
}
console.log('Hooks aktiviert: core.hooksPath=.githooks (pre-commit, pre-push).');
