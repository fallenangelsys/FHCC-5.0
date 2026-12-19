import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/repo-files.mjs';
import { normalizeCssColor, parseCssColor } from '../scripts/lib/design-token-color.mjs';

test('P04-02 Design-Tokens: Artefakte stimmen mit dem unveränderten Master überein', () => {
  const tokens = spawnSync(process.execPath, [join(ROOT, 'scripts/build-design-tokens.mjs'), '--check'], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
  assert.equal(tokens.status, 0, tokens.stderr || tokens.stdout);
  const preview = spawnSync(process.execPath, [join(ROOT, 'scripts/build-token-preview.mjs'), '--check'], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
  assert.equal(preview.status, 0, preview.stderr || preview.stdout);
  for (const rel of [
    'packages/design-tokens/package.json',
    'packages/design-tokens/src/generated/tokens.json',
    'packages/design-tokens/styles/tokens.css',
    'packages/design-tokens/assets/fonts/DMSans-Regular.ttf',
    'packages/design-tokens/assets/fonts/DMSans-Bold.ttf',
    'packages/design-tokens/THIRD-PARTY-NOTICES.md',
    'reports/phase-04/design-tokens.json',
    'reports/phase-04/TOKEN-MATRIX.md',
    'reports/phase-04/token-vorschau/index.html',
    'reports/phase-04/token-vorschau/preview.css',
    'reports/phase-04/design-token-checks.json',
    'reports/screenshots/design-tokens/manifest.json',
    'reports/screenshots/design-tokens/index.html',
  ]) {
    assert.ok(existsSync(join(ROOT, rel)), `Datei fehlt: ${rel}`);
  }
});

test('P04-02 Design-Tokens: Schemawerte, Schriften und Prüfnachweis', () => {
  const tokens = JSON.parse(readFileSync(join(ROOT, 'packages/design-tokens/src/generated/tokens.json'), 'utf8'));
  assert.equal(tokens.schemes.names.length, 7);
  assert.equal(tokens.schemes.spiceKeys.length, 23);
  assert.equal(tokens.schemes.fhKeys.length, 29);
  assert.equal(tokens.schemes.crossCheck.mismatches.length, 0);
  assert.equal(tokens.typography.fontFaces.length, 2);
  assert.equal(tokens.typography.fontFaces[0].bytes, 56344);
  assert.equal(tokens.typography.fontFaces[1].bytes, 56268);
  assert.equal(tokens.contextualTokens[0].name, '--fh-label-scrim');
  assert.deepEqual(tokens.contextualTokens[0].overrides[0].schemes, ['Galaxy', 'Orange', 'Sky']);
  assert.equal(tokens.contextualTokens[0].overrides[0].value, 'rgb(0 0 0 / 58%)');
  assert.equal(tokens.responsiveBaseTokens[0].name, '--rail');
  assert.deepEqual(tokens.responsiveBaseTokens[0].variants.map((v) => v.value), ['278px', '212px']);
  const report = JSON.parse(readFileSync(join(ROOT, 'reports/phase-04/design-token-checks.json'), 'utf8'));
  assert.equal(report.summary.checksPassed, report.summary.checksTotal);
  assert.equal(report.summary.tokenVarMismatches, 0);
  assert.equal(report.summary.labelScrimChecks, 7);
  assert.equal(report.summary.labelScrimMismatches, 0);
  assert.equal(report.summary.labelScrimInvalid, 0);
  assert.equal(report.summary.contrastFailures, 0);
  assert.equal(report.summary.screenshotsByteIdentical, 7);
  const master = readFileSync(join(ROOT, 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html'));
  assert.equal(master.length, 348905);
});

test('P04-02 Design-Tokens (F2-AUD-01): Farbnormalisierung für Scrim-Werte und ungültige Eingaben', () => {
  const n58 = normalizeCssColor('rgb(0 0 0 / 58%)');
  const n10 = normalizeCssColor('rgb(0 0 0 / 10%)');
  const n058 = normalizeCssColor('rgba(0, 0, 0, 0.58)');
  const nAlpha58 = normalizeCssColor('rgba(0,0,0,0.58)');
  assert.deepEqual(n58, { ok: true, normalized: 'rgba(0,0,0,0.58)', error: null });
  assert.deepEqual(n10, { ok: true, normalized: 'rgba(0,0,0,0.1)', error: null });
  assert.deepEqual(n058, { ok: true, normalized: 'rgba(0,0,0,0.58)', error: null });
  assert.equal(n58.normalized, n058.normalized);
  assert.equal(n58.normalized, nAlpha58.normalized);
  assert.notEqual(n58.normalized, n10.normalized);
  assert.equal(n58.normalized.includes('NaN'), false);
  const parsed58 = parseCssColor('rgb(0 0 0 / 58%)');
  assert.equal(parsed58.ok, true);
  assert.equal(parsed58.a, 0.58);
  assert.equal(parseCssColor('rgba(0,0,0,0.58)').a, 0.58);
  assert.equal(parseCssColor('rgb(0 0 0 / 10%)').a, 0.1);
  const invalid = [
    'rgba(0,0,0,NaN)',
    'rgb(0 0 0 / NaN)',
    'rgb(0 0 0 / nan)',
    'rgb(0 0 0 / 120%)',
    'rgb(0 0 0 / -10%)',
    'rgba(0,0,0,1.2)',
    'rgba(0,0,0,58)',
    'rgb(0 0 0 / abc)',
    'rgb(0 0 0 / )',
    'rgb(foo bar baz)',
    'rgb(300 0 0)',
    'rgb(0 0 0',
    'rgb(0, 0, 0 / 58%)',
    '#gggggg',
    '#12',
    '',
    'not-a-color',
    null,
    undefined,
  ];
  for (const value of invalid) {
    const result = normalizeCssColor(value);
    assert.equal(result.ok, false, `muss ungültig sein: ${String(value)}`);
    assert.equal(result.normalized, null, `kein Normalwert: ${String(value)}`);
    assert.equal(typeof result.error, 'string', `Fehlercode: ${String(value)}`);
    assert.equal(parseCssColor(value).ok, false, `parseCssColor ungültig: ${String(value)}`);
  }
  assert.equal(normalizeCssColor('transparent').normalized, 'transparent');
});

test('P04-02 Design-Tokens: keine privaten Pfade, keine Master-Version in Token-Artefakten', () => {
  const files = [
    'packages/design-tokens/README.md',
    'packages/design-tokens/THIRD-PARTY-NOTICES.md',
    'packages/design-tokens/src/index.ts',
    'packages/design-tokens/styles/tokens.css',
    'reports/phase-04/TOKEN-MATRIX.md',
    'reports/phase-04/token-vorschau/index.html',
    'reports/phase-04/token-vorschau/preview.css',
    'scripts/build-design-tokens.mjs',
    'scripts/build-token-preview.mjs',
    'scripts/check-design-tokens.mjs',
  ];
  for (const rel of files) {
    const text = readFileSync(join(ROOT, rel), 'utf8');
    assert.doesNotMatch(text, /0xvoi/i, rel);
    assert.doesNotMatch(text, /C:\\Users\\/i, rel);
    assert.doesNotMatch(text, /4\.2\.1-test\.7/, rel);
  }
});
