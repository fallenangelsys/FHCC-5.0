import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'reports/screenshots/komponenten/manifest.json');
const CHECKS = join(ROOT, 'reports/phase-04/komponenten-checks.json');
const CONTRAST = join(ROOT, 'reports/phase-04/P04-04-kontrastmessungen.json');
const OUT = join(ROOT, 'reports/phase-04/P04-04-screenshot-repro.json');

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function snapshot() {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const checks = JSON.parse(readFileSync(CHECKS, 'utf8'));
  const contrast = JSON.parse(readFileSync(CONTRAST, 'utf8'));
  const shots = manifest.shots.map((shot) => {
    const file = join(ROOT, shot.file);
    const buffer = existsSync(file) ? readFileSync(file) : Buffer.alloc(0);
    const actual = sha256(buffer);
    return {
      file: shot.file,
      kind: shot.kind,
      scheme: shot.scheme,
      bytes: buffer.length,
      manifestBytes: shot.bytes,
      manifestSha256: shot.sha256,
      actualSha256: actual,
      manifestMatchesFile: actual === shot.sha256 && buffer.length === shot.bytes,
    };
  });
  return {
    manifestSchema: manifest.schema,
    manifestNote: manifest.note,
    manifestShotCount: manifest.shots.length,
    shots,
    checks: {
      summary: checks.summary,
      ok: checks.summary?.ok === true,
    },
    contrast: {
      schema: contrast.schema,
      total: contrast.summary?.total ?? null,
      failures: contrast.summary?.failures ?? null,
      validationOk: contrast.summary?.validation?.ok ?? null,
    },
  };
}

function runCheck(label) {
  const startedAt = new Date().toISOString();
  const result = spawnSync(process.execPath, [join(ROOT, 'scripts/check-components.mjs')], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 240000,
  });
  const finishedAt = new Date().toISOString();
  if (result.status !== 0) {
    writeFileSync(join(ROOT, `reports/phase-04/P04-04-screenshot-repro-${label}.log`), `${result.stdout || ''}\n${result.stderr || ''}`);
    throw new Error(`Prüflauf ${label} fehlgeschlagen (Exit ${result.status})`);
  }
  return { label, startedAt, finishedAt, exitCode: result.status, snapshot: snapshot() };
}

const first = runCheck('lauf1');
const second = runCheck('lauf2');

const firstByFile = new Map(first.snapshot.shots.map((shot) => [shot.file, shot]));
const secondByFile = new Map(second.snapshot.shots.map((shot) => [shot.file, shot]));
const files = [...new Set([...firstByFile.keys(), ...secondByFile.keys()])].sort();
const comparisons = files.map((file) => {
  const a = firstByFile.get(file) ?? null;
  const b = secondByFile.get(file) ?? null;
  const match = Boolean(a && b && a.actualSha256 === b.actualSha256 && a.bytes === b.bytes && a.manifestSha256 === b.manifestSha256);
  return {
    file,
    bytesRun1: a?.bytes ?? null,
    bytesRun2: b?.bytes ?? null,
    sha256Run1: a?.actualSha256 ?? null,
    sha256Run2: b?.actualSha256 ?? null,
    match,
  };
});
const fileSetMatches = first.snapshot.manifestShotCount === second.snapshot.manifestShotCount
  && firstByFile.size === secondByFile.size
  && files.every((file) => firstByFile.has(file) && secondByFile.has(file));
const manifestConsistent = [first, second].every((run) => run.snapshot.shots.every((shot) => shot.manifestMatchesFile));
const checksStable = JSON.stringify(first.snapshot.checks) === JSON.stringify(second.snapshot.checks) && first.snapshot.checks.ok === true;
const contrastStable = JSON.stringify(first.snapshot.contrast) === JSON.stringify(second.snapshot.contrast)
  && first.snapshot.contrast.validationOk === true
  && first.snapshot.contrast.failures === 0;
const allMatch = fileSetMatches && manifestConsistent && checksStable && contrastStable && comparisons.every((c) => c.match);

const report = {
  schema: 'fhcc5.p04-04.screenshot-repro/v1',
  generatedAt: new Date().toISOString(),
  source: 'scripts/check-component-reproducibility.mjs',
  method: 'Zwei aufeinanderfolgende vollständige Läufe von scripts/check-components.mjs (Chrome Headless/CDP, eingefrorene Übergänge/Animationen, gleicher Viewport/DSF). Verglichen werden Dateibestand, Bytes, SHA-256 je Screenshot, Manifest-Konsistenz sowie Prüf- und Kontrastzusammenfassung.',
  runs: [
    { label: first.label, startedAt: first.startedAt, finishedAt: first.finishedAt, exitCode: first.exitCode, manifestSchema: first.snapshot.manifestSchema, shotCount: first.snapshot.manifestShotCount, checks: first.snapshot.checks, contrast: first.snapshot.contrast },
    { label: second.label, startedAt: second.startedAt, finishedAt: second.finishedAt, exitCode: second.exitCode, manifestSchema: second.snapshot.manifestSchema, shotCount: second.snapshot.manifestShotCount, checks: second.snapshot.checks, contrast: second.snapshot.contrast },
  ],
  fileSetMatches,
  manifestConsistent,
  checksStable,
  contrastStable,
  allMatch,
  screenshots: comparisons,
  mismatches: comparisons.filter((c) => !c.match),
};
writeFileSync(OUT, `${JSON.stringify(report, null, 2)}\n`);
console.log(`Reproduzierbarkeit: ${allMatch ? 'OK' : 'FEHLER'} – ${comparisons.filter((c) => c.match).length}/${comparisons.length} Screenshots identisch`);
console.log(`  Dateibestand gleich: ${fileSetMatches}; Manifest konsistent: ${manifestConsistent}; Prüfungen stabil: ${checksStable}; Kontrast stabil: ${contrastStable}`);
if (!allMatch) process.exitCode = 1;
