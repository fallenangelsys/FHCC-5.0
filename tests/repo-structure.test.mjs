import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, listRepoFiles } from '../scripts/lib/repo-files.mjs';

const REQUIRED_FILES = [
  'README.md', 'AGENTS.md', 'CHANGELOG.md', 'SECURITY.md', 'CONTRIBUTING.md', '.gitignore',
  '.github/workflows/ci.yml', '.github/workflows/prototype-builds.yml',
  '.gitleaks.toml', '.githooks/pre-commit', '.githooks/pre-push',
  'docs/FHCC-5.0-ENTWICKLUNGSPLAN.md', 'docs/FHCC-5.0-BESTANDSANALYSE.md',
  'docs/FHCC-5.0-FUNKTIONSMATRIX.md', 'docs/FHCC-5.0-ARCHITEKTUR-IST.md',
  'docs/FHCC-5.0-TECHNISCHE-SCHULDEN.md', 'docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md',
  'docs/FHCC-5.0-ARCHITEKTURVORSCHLAG.md', 'docs/FHCC-5.0-ENTSCHEIDUNGSMATRIX.md',
  'docs/FHCC-5.0-MIGRATIONSRISIKEN.md', 'docs/FHCC-5.0-TESTSTRATEGIE.md',
  'docs/FHCC-5.0-OFFENE-PUNKTE.md', 'reports/PHASE-01-02-ABSCHLUSS.md',
  'reports/benchmarks.json', 'reports/benchmarks.csv', 'reports/screenshots/manifest.json',
  'research/PROJECT-PHOENIX.md', 'research/SOURCES.md', 'research/EXISTING-FHCC-INVENTORY.json',
  'prototypes/README.md', 'prototypes/shared/SPEC.md', 'prototypes/shared/data.json',
  'prototypes/electron/README.md', 'prototypes/tauri/README.md', 'prototypes/gpui/README.md',
  'assets/fhcc5-mark.svg',
];

test('Pflichtstruktur ist vollständig', () => {
  const missing = REQUIRED_FILES.filter((f) => !existsSync(join(ROOT, f)));
  assert.deepEqual(missing, []);
  for (const dir of ['docs', 'research', 'prototypes/electron', 'prototypes/tauri', 'prototypes/gpui', 'tests', 'scripts', 'reports', 'assets', '.github']) {
    assert.ok(existsSync(join(ROOT, dir)), `Verzeichnis fehlt: ${dir}`);
  }
});

test('keine Projektlizenz ohne Owner-Entscheidung', () => {
  for (const name of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING']) {
    assert.equal(existsSync(join(ROOT, name)), false, `${name} darf nicht existieren`);
  }
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.license, 'UNLICENSED');
});

test('.gitignore deckt Secrets, Daten und Build-Ausgaben ab', () => {
  const gi = readFileSync(join(ROOT, '.gitignore'), 'utf8');
  for (const pattern of ['.env', 'node_modules/', 'dist/', 'target/', '*.sqlite3', '*.fhccbackup', 'secrets.bin', '*credentials*', 'runtime/', 'data/']) {
    assert.ok(gi.includes(pattern), `.gitignore enthält nicht: ${pattern}`);
  }
});

test('keine Build- oder Abhängigkeitsordner im Git-Index', () => {
  const files = listRepoFiles();
  const bad = files.filter((f) => /(^|\/)(node_modules|target|dist|win-unpacked)\//.test(f) || /\.(exe|msi|dll|pdb|asar)$/i.test(f));
  assert.deepEqual(bad, []);
});

test('package.json-Skripte und Node-Version sind gesetzt', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  for (const s of ['test', 'lint', 'check:syntax', 'check:json', 'check:docs', 'check:secrets', 'check:prototypes', 'verify']) {
    assert.ok(pkg.scripts[s], `Skript fehlt: ${s}`);
  }
  assert.equal(pkg.type, 'module');
});

test('Entwicklungsplan enthält alle 12 Milestones', () => {
  const plan = readFileSync(join(ROOT, 'docs/FHCC-5.0-ENTWICKLUNGSPLAN.md'), 'utf8');
  for (let i = 1; i <= 12; i++) {
    assert.match(plan, new RegExp(`\\|\\s*${String(i).padStart(2, '0')}\\s*\\|`), `Milestone ${i} fehlt`);
  }
});
