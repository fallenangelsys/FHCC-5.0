import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../scripts/lib/repo-files.mjs';

const sharedBuf = readFileSync(join(ROOT, 'prototypes/shared/data.json'));
const sharedHash = createHash('sha256').update(sharedBuf).digest('hex');
const data = JSON.parse(sharedBuf.toString('utf8'));

test('gemeinsame Testdaten erfüllen den Vergleichsumfang', () => {
  assert.equal(data.meta.synthetic, true);
  assert.equal(data.modules.length, 33);
  assert.equal(new Set(data.modules.map((m) => m.id)).size, 33);
  assert.equal(data.members.length, 72);
  assert.equal(data.boosterRoles.length, 16);
  assert.equal(data.boosterRoles.filter((r) => r.separator).length, 2);
  assert.equal(data.boosterRoles.filter((r) => r.kind === 'tier').length, 8);
  assert.equal(data.boosterRoles.filter((r) => r.kind === 'color').length, 6);
  assert.equal(data.accents.length, 5);
  assert.deepEqual(data.accents.map((a) => a.id), ['aurora', 'ember', 'abyss', 'rose', 'gold']);
  assert.deepEqual(data.themes.map((t) => t.id), ['dark', 'light']);
  assert.equal(data.tableRows, 500);
  assert.equal(data.navigation.length, 5);
  assert.ok(data.modules.every((m) => (m.enabled ? m.status !== 'disabled' : m.status === 'disabled')));
});

test('Electron nutzt byte-identische Daten und aktuelle Prüfsumme', () => {
  const copy = readFileSync(join(ROOT, 'prototypes/electron/app/data.json'));
  assert.equal(createHash('sha256').update(copy).digest('hex'), sharedHash);
  const sha = readFileSync(join(ROOT, 'prototypes/electron/app/data.sha256'), 'utf8').trim().split(/\s+/)[0];
  assert.equal(sha, sharedHash);
});

test('Tauri und GPUI betten die gemeinsamen Daten zur Compile-Zeit ein', () => {
  const tauri = readFileSync(join(ROOT, 'prototypes/tauri/src-tauri/src/main.rs'), 'utf8');
  assert.match(tauri, /include_str!\([^)]*shared\/data\.json["']\)/);
  const gpuiData = readFileSync(join(ROOT, 'prototypes/gpui/src/data.rs'), 'utf8');
  assert.match(gpuiData, /include_str!\([^)]*shared\/data\.json["']\)/);
  assert.ok(gpuiData.includes(sharedHash), 'GPUI-Prüfsumme veraltet');
});

test('verify-prototypes meldet Parität', () => {
  const res = spawnSync(process.execPath, [join(ROOT, 'scripts/verify-prototypes.mjs')], { encoding: 'utf8', timeout: 30000 });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  assert.match(res.stdout, /OK/);
});
