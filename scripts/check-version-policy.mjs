#!/usr/bin/env node
/**
 * AUD-03 – Dynamische Versionsinformationen: Bestandsprüfung der zentralen Versionsquellen.
 *
 * Die spätere App darf die Master-Versionsnummer "4.2.1-test.7" nicht fest übernehmen.
 * Die tatsächliche Version kommt aus der zentralen Versionsquelle (Cargo/package/tauri)
 * über den bestehenden App-Info-Befehl. Dieses Skript ändert keine Anwendung; es belegt
 * den aktuellen Stand und dient als Guard für die Implementierung (Prüfplan VER-01..VER-05).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_REL = 'reports/phase-04/version-policy-check.json';
const MASTER_VERSION = /4\.2\.1-test\.7/g;

function readJson(rel) { return JSON.parse(readFileSync(join(ROOT, rel), 'utf8')); }
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === 'target') continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|js|jsx|rs|json|html)$/.test(name)) out.push(full);
  }
  return out;
}

const rootPkg = readJson('package.json');
const desktopPkg = readJson('apps/desktop/package.json');
const tauriConf = readJson('apps/desktop/src-tauri/tauri.conf.json');
const cargoText = readFileSync(join(ROOT, 'apps/desktop/src-tauri/Cargo.toml'), 'utf8');
const cargoVersion = (cargoText.match(/^\s*version\s*=\s*"([^"]+)"/m) || [])[1] || null;
const sources = {
  rootPackageJson: rootPkg.version,
  desktopPackageJson: desktopPkg.version,
  tauriConfJson: tauriConf.version,
  cargoToml: cargoVersion,
};
const versions = Object.values(sources);
const consistent = versions.every((v) => typeof v === 'string' && v.length > 0 && v === versions[0]);

const scanFiles = [
  ...walk(join(ROOT, 'apps/desktop/src')),
  ...walk(join(ROOT, 'apps/desktop/src-tauri/src')),
  join(ROOT, 'apps/desktop/src-tauri/tauri.conf.json'),
  join(ROOT, 'apps/desktop/package.json'),
];
const hardcoded = [];
for (const file of scanFiles) {
  if (!existsSync(file)) continue;
  const text = readFileSync(file, 'utf8');
  const hits = text.match(MASTER_VERSION);
  if (hits) hardcoded.push({ file: relative(ROOT, file).replace(/\\/g, '/'), occurrences: hits.length });
}

const libRs = readFileSync(join(ROOT, 'apps/desktop/src-tauri/src/lib.rs'), 'utf8');
const appInfoUsesCargo = /app_version:\s*env!\("CARGO_PKG_VERSION"\)/.test(libRs);
const desktopTs = readFileSync(join(ROOT, 'apps/desktop/src/api/desktop.ts'), 'utf8');
const contractHasAppVersion = /appVersion:\s*z\.string\(\)/.test(desktopTs);
const appTsx = readFileSync(join(ROOT, 'apps/desktop/src/App.tsx'), 'utf8');
const appUsesAppInfo = /appInfo\.data\.appVersion/.test(appTsx);
const appHasUnknownFallback = /Version unbekannt/.test(appTsx);

const checks = [
  { id: 'VER-01', title: 'Zentrale Versionsquellen (package.json, apps/desktop/package.json, tauri.conf.json, Cargo.toml) sind konsistent', pass: consistent, evidence: sources },
  { id: 'VER-02', title: 'Master-Version "4.2.1-test.7" ist nicht in den Anwendungsquellen fest verdrahtet', pass: hardcoded.length === 0, evidence: { scannedFiles: scanFiles.length, hits: hardcoded } },
  { id: 'VER-03', title: 'App-Info liefert die tatsächliche Version aus der zentralen Quelle (CARGO_PKG_VERSION)', pass: appInfoUsesCargo && contractHasAppVersion, evidence: { appInfoUsesCargo, contractHasAppVersion } },
  { id: 'VER-04', title: 'Oberfläche zeigt die App-Version nur aus der App-Info (keine erfundene Version); unbekannter Zustand wird als „Version unbekannt“ ausgewiesen', pass: appUsesAppInfo && appHasUnknownFallback, evidence: { appUsesAppInfo, appHasUnknownFallback } },
];
const openChecks = [
  { id: 'VER-05', status: 'open', title: 'Bestehende Statusanzeige (Fußzeile/System) bleibt in Gestaltung und Position erhalten; nur Werte werden dynamisch', evidence: { note: 'Designvorgabe für P04-06/P04-07/P04-09; im Master ist die Statusanzeige statisch (4.2.1-test.7, Offline, Datenstand). Umsetzung und Abnahme erfolgen in Phase 04 (Prüfplan VER-05); wird hier nicht als bestanden gezählt.' } },
];
const executable = checks.filter((c) => typeof c.pass === 'boolean');
const report = {
  schema: 1,
  generatedAt: new Date().toISOString(),
  generator: 'scripts/check-version-policy.mjs',
  requirement: 'AUD-03',
  masterHardcodedVersion: '4.2.1-test.7',
  summary: { total: executable.length, passed: executable.filter((c) => c.pass).length, failed: executable.filter((c) => !c.pass).map((c) => c.id), open: openChecks.map((c) => c.id), currentVersion: sources.rootPackageJson, hardcodedHits: hardcoded.length },
  checks: [...executable, ...openChecks],
  appSourceNotes: {
    versionSource: 'apps/desktop/src-tauri/src/lib.rs: app_version: env!("CARGO_PKG_VERSION")',
    display: 'apps/desktop/src/App.tsx: versionLabel aus appInfo.data.appVersion, sonst „Version unbekannt“; AboutPage zeigt appVersion/protocolVersion',
    remainingImplementation: 'Verbindungs- und Datenstatus (Offline/Live, Datenstand, Build-Info) müssen in P04-07/P04-09 aus vorhandenen Laufzeitquellen gespeist werden; kein fest codierter Master-Text „4.2.1-test.7 · Offline · Datenstand: 18.12.2026“.',
  },
};
mkdirSync(join(ROOT, 'reports/phase-04'), { recursive: true });
writeFileSync(join(ROOT, OUT_REL), JSON.stringify(report, null, 2) + '\n');
console.log(`[version-policy] ${report.summary.passed}/${report.summary.total} ausführbare Prüfungen bestanden, offen: ${report.summary.open.join(', ')}, Version ${report.summary.currentVersion}, fest verdrahtete Master-Version: ${report.summary.hardcodedHits}`);
for (const c of executable) console.log(`  [${c.pass ? 'OK' : 'FAIL'}] ${c.id} ${c.title}`);
for (const c of openChecks) console.log(`  [OFFEN] ${c.id} ${c.title}`);
if (report.summary.failed.length) process.exitCode = 1;
