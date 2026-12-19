import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/repo-files.mjs';
import { scanText, isForbiddenPath, isAllowedBinary } from '../scripts/secret-scan.mjs';

// Testwerte werden zur Laufzeit zusammengesetzt, damit sie nicht selbst wie
// echte Zugangsdaten im Repository stehen.
const fakeBotToken = ['MTk4', 'NjQ2', 'Mzg5', 'MDAx', 'MjM0', 'NTY3'].join('') + '.' + 'GabcDE' + '.' + 'x'.repeat(30);
const fakeJwt = ['eyJ', 'hbGciOiJIUzI1NiJ9'].join('') + '.' + 'eyJzdWIiOiIxMjM0NTY3ODkwIn0' + '.' + 'SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
const fakePem = '-----BEGIN ' + 'PRIVATE KEY-----';
const fakeCred = 'api_' + 'key = "' + 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6' + '"';

test('erkennt Discord-Bot-Token', () => {
  const f = scanText(`const token = "${fakeBotToken}";`, 'beispiel.js');
  assert.ok(f.some((x) => x.rule === 'discord-bot-token'), JSON.stringify(f));
});

test('erkennt JWT, PEM-Schlüssel und generische Zugangsdaten', () => {
  assert.ok(scanText(`Authorization: Bearer ${fakeJwt}`, 'a.txt').some((x) => x.rule === 'jwt'));
  assert.ok(scanText(fakePem, 'a.txt').some((x) => x.rule === 'private-key'));
  assert.ok(scanText(fakeCred, 'a.txt').some((x) => x.rule === 'generic-credential'));
});

test('erkennt .env-Dateien und typische Secret-Dateinamen', () => {
  for (const p of ['.env', 'config/.env.local', 'credentials/secrets.bin', 'guild-configs.json', 'member-verify.json']) {
    assert.equal(scanText('DISCORD_TOKEN=abc', p).length, 0, 'Textregeln prüfen Pfade nicht');
    assert.ok(isForbiddenPath(p), `Pfad muss verboten sein: ${p}`);
  }
});

test('Platzhalter und synthetische Werte werden nicht gemeldet', () => {
  assert.equal(scanText('DISCORD_TOKEN=SYNTHETIC_TOKEN_1234567890', 'docs/beispiel.md').length, 0);
  assert.equal(scanText('api_key = "EXAMPLE_KEY_abcdefghijklmnop"', 'docs/beispiel.md').length, 0);
  assert.equal(scanText('password = "PLACEHOLDER_1234567890"', 'docs/beispiel.md').length, 0);
});

test('verbotene Pfade werden erkannt', () => {
  for (const p of ['.env', 'data/fallen-heaven-index.sqlite3', 'runtime/logs/main.log', 'backup.fhccbackup', 'node_modules/x/index.js', 'prototypes/tauri/src-tauri/target/release/x.exe', 'credentials/token.json', 'private.pem', 'guild-configs.json']) {
    assert.ok(isForbiddenPath(p), `muss verboten sein: ${p}`);
  }
  for (const p of ['docs/FHCC-5.0-BESTANDSANALYSE.md', 'prototypes/shared/data.json', 'scripts/benchmarks.mjs', 'reports/benchmarks.json']) {
    assert.ok(!isForbiddenPath(p), `darf nicht verboten sein: ${p}`);
  }
});

test('nur dokumentierte Binärdateien sind erlaubt', () => {
  assert.ok(isAllowedBinary('reports/screenshots/electron/1365x768-dashboard-dark-aurora.png'));
  assert.ok(isAllowedBinary('prototypes/tauri/src-tauri/icons/icon.ico'));
  assert.ok(isAllowedBinary('prototypes/tauri/scripts/icon-source.png'));
  assert.ok(isAllowedBinary('apps/desktop/src-tauri/icons/icon.ico'));
  assert.ok(isAllowedBinary('apps/desktop/src-tauri/icons/32x32.png'));
  assert.equal(isAllowedBinary('apps/desktop/src-tauri/icons/evil.exe'), false);
  assert.equal(isAllowedBinary('prototypes/electron/dist/FHCC5-Electron.exe'), false);
  assert.equal(isAllowedBinary('irgendwas.exe'), false);
});

test('gemeinsame synthetische Daten sind sauber', () => {
  const data = readFileSync(join(ROOT, 'prototypes/shared/data.json'), 'utf8');
  assert.deepEqual(scanText(data, 'prototypes/shared/data.json'), []);
});
