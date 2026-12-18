#!/usr/bin/env node
/**
 * Kleine gemeinsame Hilfen für Repository-Prüfskripte.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function git(args, opts = {}) {
  return spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', timeout: 60000, maxBuffer: 64 * 1024 * 1024, ...opts });
}

/** Tracked + unversionierte, nicht ignorierte Dateien relativ zum Repo. */
export function listRepoFiles() {
  const tracked = git(['ls-files', '-z']).stdout.split('\0').filter(Boolean);
  const untracked = git(['ls-files', '--others', '--exclude-standard', '-z']).stdout.split('\0').filter(Boolean);
  return Array.from(new Set([...tracked, ...untracked])).sort();
}

export function readRepoFile(relPath) {
  return readFileSync(join(ROOT, relPath), 'utf8');
}

export function existsRepo(relPath) {
  return existsSync(join(ROOT, relPath));
}

export function isFileRepo(relPath) {
  try { return statSync(join(ROOT, relPath)).isFile(); } catch { return false; }
}

export function norm(p) {
  return normalize(String(p)).replace(/\\/g, '/');
}
