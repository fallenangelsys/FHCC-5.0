#!/usr/bin/env node
/**
 * Dokumentationsprüfung:
 *  - Pflichtdateien vorhanden und nicht leer
 *  - relative Markdown-Links lösen auf
 *  - keine privaten Pfade / echten Discord-IDs in veröffentlichten Texten
 *  - Pflichtinhalte (33 Module, 12 Milestones, 21 Kriterien, 15 Punkte)
 *  - Messberichte und Screenshot-Manifest konsistent
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { ROOT, listRepoFiles } from './lib/repo-files.mjs';

const errors = [];
const warnings = [];
const fail = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

const ARCH_DOCS = [
  'docs/architecture/FHCC-5.0-ARCHITEKTUR.md',
  'docs/architecture/DESKTOP-CLIENT.md',
  'docs/architecture/FRONTEND.md',
  'docs/architecture/FHCC-ENGINE.md',
  'docs/architecture/IPC-API-CONTRACTS.md',
  'docs/architecture/PROCESS-LIFECYCLE.md',
  'docs/architecture/SECURITY.md',
  'docs/architecture/MODULE-SYSTEM.md',
  'docs/architecture/DATA-LAYER.md',
  'docs/architecture/CREDENTIALS.md',
  'docs/architecture/CONFIGURATION.md',
  'docs/architecture/ERROR-STATUS-MODEL.md',
  'docs/architecture/MIGRATION-PLAN.md',
  'docs/architecture/TEST-STRATEGY.md',
  'docs/architecture/ARCHITEKTUR-ENTSCHEIDUNGEN.md',
];

const REQUIRED = [
  'README.md', 'AGENTS.md', 'CHANGELOG.md', 'SECURITY.md', 'CONTRIBUTING.md', '.gitignore',
  'docs/FHCC-5.0-ENTWICKLUNGSPLAN.md',
  'docs/FHCC-5.0-BESTANDSANALYSE.md',
  'docs/FHCC-5.0-FUNKTIONSMATRIX.md',
  'docs/FHCC-5.0-ARCHITEKTUR-IST.md',
  'docs/FHCC-5.0-TECHNISCHE-SCHULDEN.md',
  'docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md',
  'docs/FHCC-5.0-ARCHITEKTURVORSCHLAG.md',
  'docs/FHCC-5.0-ENTSCHEIDUNGSMATRIX.md',
  'docs/FHCC-5.0-MIGRATIONSRISIKEN.md',
  'docs/FHCC-5.0-TESTSTRATEGIE.md',
  'docs/FHCC-5.0-OFFENE-PUNKTE.md',
  'reports/PHASE-01-02-ABSCHLUSS.md',
  'reports/benchmarks.json',
  'reports/benchmarks.csv',
  'reports/build-times.json',
  'reports/SCREENSHOT-PRUEFPROTOKOLL.md',
  'reports/screenshots/manifest.json',
  'research/PROJECT-PHOENIX.md',
  'research/SOURCES.md',
  'prototypes/README.md',
  'assets/fhcc5-mark.svg',
  '.github/workflows/ci.yml',
  '.github/workflows/prototype-builds.yml',
  '.gitleaks.toml',
  'reports/PHASE-02-NACHKORREKTUR.md',
  'reports/PHASE-03-ABSCHLUSS.md',
  'reports/phase-03/sqlite-compat.json',
  'reports/phase-03/practical-checks.json',
  'reports/phase-03/screenshots.json',
  ...ARCH_DOCS,
];
for (const rel of REQUIRED) {
  const p = join(ROOT, rel);
  if (!existsSync(p)) { fail(`Pflichtdatei fehlt: ${rel}`); continue; }
  const size = statSync(p).size;
  const min = rel.endsWith('.md') ? 400 : 50;
  if (size < min) fail(`Pflichtdatei zu klein (${size} B): ${rel}`);
}

// Keine Projektlizenz in Phase 01–02
for (const name of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING']) {
  if (existsSync(join(ROOT, name))) fail(`Lizenzdatei vorhanden, obwohl der Owner noch keine Lizenz gewählt hat: ${name}`);
}

// Relative Markdown-Links prüfen
const mdFiles = listRepoFiles().filter((f) => f.endsWith('.md') && !f.includes('/node_modules/') && !f.includes('/target/') && !f.includes('/dist/'));
let linkCount = 0;
for (const rel of mdFiles) {
  const text = readFileSync(join(ROOT, rel), 'utf8');
  const re = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const target = m[1];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const clean = target.split('#')[0];
    if (!clean) continue;
    linkCount++;
    const abs = resolve(dirname(join(ROOT, rel)), clean);
    if (!existsSync(abs)) fail(`Toter Link in ${rel}: ${target}`);
  }
}

// Private Informationen in veröffentlichten Texten
const PRIVATE_PATTERNS = [
  [/\b0xvoi\b/i, 'Windows-Benutzername 0xvoi'],
  [/C:\\Users\\/i, 'absoluter Windows-Benutzerpfad'],
  [/\/c\/Users\//i, 'absoluter Git-Bash-Benutzerpfad'],
  [/\b1276125977805721640\b/, 'echte Discord-Server-ID'],
  [/\bMT[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{25,}\b/, 'mögliches Discord-Bot-Token'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}\b/, 'mögliches GitHub-Token'],
];
const textFiles = listRepoFiles().filter((f) => /\.(md|json|csv|yml|yaml|txt|svg)$/.test(f) && !f.includes('/node_modules/') && !f.includes('/target/') && !f.includes('/dist/') && !f.startsWith('prototypes/electron/app/data.json'));
for (const rel of textFiles) {
  let text;
  try { text = readFileSync(join(ROOT, rel), 'utf8'); } catch { continue; }
  for (const [re, label] of PRIVATE_PATTERNS) {
    if (re.test(text)) fail(`Private Information (${label}) in ${rel}`);
  }
}

// Pflichtinhalte
function read(rel) { return readFileSync(join(ROOT, rel), 'utf8'); }
const protocol = read('reports/SCREENSHOT-PRUEFPROTOKOLL.md');
const shotRows = (protocol.match(/^\| `[^`]+\.png` \|/gm) || []).length;
if (shotRows !== 45) fail(`SCREENSHOT-PRUEFPROTOKOLL: ${shotRows} Screenshot-Zeilen, erwartet 45`);
const plan = read('docs/FHCC-5.0-ENTWICKLUNGSPLAN.md');
for (let i = 1; i <= 12; i++) {
  const n = String(i).padStart(2, '0');
  if (!new RegExp(`\\|\\s*${n}\\s*\\|`).test(plan)) fail(`ENTWICKLUNGSPLAN: Milestone ${n} fehlt in der Tabelle`);
}
const matrix = read('docs/FHCC-5.0-ENTSCHEIDUNGSMATRIX.md');
const weightById = new Map();
for (const m of matrix.matchAll(/^\|\s*K(\d{2})\s*\|[^|]*\|\s*(\d+)\s*\|/gm)) {
  const id = 'K' + m[1];
  const w = Number(m[2]);
  if (weightById.has(id) && weightById.get(id) !== w) fail(`ENTSCHEIDUNGSMATRIX: widersprüchliches Gewicht für ${id}`);
  weightById.set(id, w);
}
const critRows = weightById.size;
if (critRows !== 21) fail(`ENTSCHEIDUNGSMATRIX: ${critRows} Kriterien gefunden, erwartet 21`);
const weightSum = [...weightById.values()].reduce((a, b) => a + b, 0);
if (weightSum !== 100) fail(`ENTSCHEIDUNGSMATRIX: Gewichtungssumme ${weightSum}, erwartet 100`);
const report = read('reports/PHASE-01-02-ABSCHLUSS.md');
for (let i = 1; i <= 15; i++) {
  if (!new RegExp(`^##\\s*${i}\\.\\s`, 'm').test(report)) fail(`ABSCHLUSSBERICHT: Abschnitt ${i}. fehlt`);
}
const fm = read('docs/FHCC-5.0-FUNKTIONSMATRIX.md');
if (!/33/.test(fm)) fail('FUNKTIONSMATRIX: Hinweis auf 33 Module fehlt');
for (const cls of ['A', 'B', 'C', 'D', 'E', 'F']) {
  if (!new RegExp(`\\b${cls}\\b`).test(fm)) warn(`FUNKTIONSMATRIX: Klassifizierung ${cls} nicht gefunden`);
}

// Benchmarks
try {
  const b = JSON.parse(read('reports/benchmarks.json'));
  for (const proto of ['electron', 'tauri', 'gpui']) {
    const p = b.prototypes?.[proto];
    if (!p) { fail(`benchmarks.json: Prototyp ${proto} fehlt`); continue; }
    const warm = p.start?.warm?.wallMs;
    const cold = p.start?.cold?.wallMs;
    if (!warm || warm.n < 10) fail(`benchmarks.json: ${proto} warm hat ${warm?.n ?? 0} Läufe (<10)`);
    if (!cold || cold.n < 10) fail(`benchmarks.json: ${proto} cold hat ${cold?.n ?? 0} Läufe (<10)`);
    for (const key of ['median', 'mean', 'min', 'max', 'p95']) {
      if (typeof warm?.[key] !== 'number') fail(`benchmarks.json: ${proto} warm.${key} fehlt`);
      if (typeof cold?.[key] !== 'number') fail(`benchmarks.json: ${proto} cold.${key} fehlt`);
    }
    if (!p.resources?.idle || typeof p.resources.idle.workingSetMB?.avg !== 'number') fail(`benchmarks.json: ${proto} Ressourcen (idle) fehlen`);
    if (!p.resources?.idleNoAnim || typeof p.resources.idleNoAnim.workingSetMB?.avg !== 'number') fail(`benchmarks.json: ${proto} Ressourcen (idleNoAnim) fehlen`);
    if (!p.resources?.table || typeof p.resources.table.workingSetMB?.avg !== 'number') fail(`benchmarks.json: ${proto} Ressourcen (table) fehlen`);
    if (!p.interaction || typeof p.interaction.moduleSwitchMs?.median !== 'number') fail(`benchmarks.json: ${proto} Interaktionswerte fehlen`);
    if (!p.interaction?.animation || typeof p.interaction.animation.fpsAvg !== 'number') fail(`benchmarks.json: ${proto} Animationswerte fehlen`);
    if (!p.interaction?.soak || typeof p.interaction.soak.errors !== 'number') fail(`benchmarks.json: ${proto} Stabilitätswerte (Soak) fehlen`);
    if (typeof p.artifact?.exe?.bytes !== 'number' || p.artifact.exe.bytes <= 0) fail(`benchmarks.json: ${proto} Artefaktgröße fehlt`);
    if (typeof p.processCount?.idle !== 'number' || p.processCount.idle < 1) fail(`benchmarks.json: ${proto} Prozessanzahl fehlt`);
    if (p.artifact?.exe?.path && /Users|[A-Za-z]:\\/.test(p.artifact.exe.path)) fail(`benchmarks.json: ${proto} absoluter Pfad im Bericht`);
  }
  const csv = read('reports/benchmarks.csv');
  for (const proto of ['electron', 'tauri', 'gpui']) {
    if (!csv.includes(proto)) fail(`benchmarks.csv: ${proto} fehlt`);
  }
  for (const metric of ['artifact.exeBytes', 'build.cleanSeconds', 'interaction.moduleSwitchMs']) {
    if (!csv.includes(metric)) fail(`benchmarks.csv: Kennzahl fehlt: ${metric}`);
  }
  const bt = JSON.parse(read('reports/build-times.json'));
  for (const proto of ['electron', 'tauri', 'gpui']) {
    const b = bt.prototypes?.[proto];
    if (!b || typeof b.cleanBuildSeconds !== 'number' || b.cleanBuildSeconds <= 0) fail(`build-times.json: ${proto} Build-Zeit fehlt`);
  }
} catch (e) { fail('benchmarks.json nicht lesbar: ' + e.message); }

// Screenshots
try {
  const m = JSON.parse(read('reports/screenshots/manifest.json'));
  const shots = m.screenshots || [];
  if (shots.length < 45) fail(`Screenshot-Manifest: ${shots.length} Einträge, erwartet mindestens 45`);
  for (const proto of ['electron', 'tauri', 'gpui']) {
    const n = shots.filter((s) => s.prototype === proto).length;
    if (n < 15) fail(`Screenshot-Manifest: ${proto} hat nur ${n} Aufnahmen`);
  }
  for (const s of shots) {
    const rel = s.file || s.path;
    if (!rel || !existsSync(join(ROOT, rel))) fail(`Screenshot fehlt: ${rel}`);
  }
} catch (e) { fail('Screenshot-Manifest nicht lesbar: ' + e.message); }

// Phase 02 – Nachkorrektur
const p02 = read('reports/PHASE-02-NACHKORREKTUR.md');
for (let i = 1; i <= 8; i++) {
  if (!new RegExp('^##\\s*P02-F0' + i + '\\s', 'm').test(p02)) fail(`PHASE-02-NACHKORREKTUR: Abschnitt P02-F0${i} fehlt`);
}
if (!/^##\s*Prüfungen dieser Nachkorrektur\s*$/m.test(p02)) fail('PHASE-02-NACHKORREKTUR: Abschnitt „Prüfungen dieser Nachkorrektur“ fehlt');

// Phase 03 – Architekturdokumente, ADRs, Diagramme
for (const rel of ARCH_DOCS) {
  if (!existsSync(join(ROOT, rel))) continue; // fehlende Pflichtdatei wurde oben bereits gemeldet
  const text = read(rel);
  if (text.length < 1000) fail(`Architekturdokument zu klein (${text.length} Zeichen): ${rel}`);
  if (!/^#\s/.test(text)) fail(`Architekturdokument ohne Überschrift: ${rel}`);
}
const adrDoc = read('docs/architecture/ARCHITEKTUR-ENTSCHEIDUNGEN.md');
const adrCount = (adrDoc.match(/^##\s+ADR-\d{4}\s/gm) || []).length;
if (adrCount < 10) fail(`ARCHITEKTUR-ENTSCHEIDUNGEN: ${adrCount} ADRs gefunden, erwartet mindestens 10`);
const archMain = read('docs/architecture/FHCC-5.0-ARCHITEKTUR.md');
if (!archMain.includes('```mermaid')) fail('FHCC-5.0-ARCHITEKTUR: Mermaid-Diagramm fehlt');
const lifecycle = read('docs/architecture/PROCESS-LIFECYCLE.md');
if (!lifecycle.includes('```mermaid')) fail('PROCESS-LIFECYCLE: Mermaid-Diagramm fehlt');
let mermaidBlocks = 0;
for (const rel of ARCH_DOCS) {
  if (existsSync(join(ROOT, rel))) mermaidBlocks += (read(rel).match(/```mermaid/g) || []).length;
}
if (mermaidBlocks < 2) fail(`Architekturdokumente: nur ${mermaidBlocks} Mermaid-Diagramme gefunden`);

// Phase 03 – Abschlussbericht mit 23 Pflichtpunkten
const p03 = read('reports/PHASE-03-ABSCHLUSS.md');
for (let i = 1; i <= 23; i++) {
  if (!new RegExp('^##\\s*' + i + '\\.\\s', 'm').test(p03)) fail(`PHASE-03-ABSCHLUSS: Abschnitt ${i}. fehlt`);
}
for (const needle of ['github.com/fallenangelsys/FHCC-5.0', 'feature/phase-03-foundation']) {
  if (!p03.includes(needle)) fail(`PHASE-03-ABSCHLUSS: Pflichtangabe fehlt: ${needle}`);
}

// Phase 03 – praktische Nachweise
if (existsSync(join(ROOT, 'reports/phase-03/practical-checks.json'))) {
  try {
    const practical = JSON.parse(read('reports/phase-03/practical-checks.json'));
    if (practical.checks?.completed !== true) fail('practical-checks: Lauf nicht abgeschlossen');
    if (practical.error) fail('practical-checks: Fehler im Lauf vermerkt');
    if (practical.cleanup?.tempDirRemoved !== true) fail('practical-checks: Temp-Verzeichnis nicht entfernt');
    if ((practical.cleanup?.remainingOwnProcesses || []).length !== 0) fail('practical-checks: eigene Restprozesse vorhanden');
    if (practical.cleanup?.productionProcessesUnchanged !== true) fail('practical-checks: Produktivprozesse nicht unverändert');
    if (!Array.isArray(practical.checks?.matrix) || practical.checks.matrix.length < 22) fail('practical-checks: Screenshot-Matrix unvollständig');
    for (const key of ['uiCrash_engineKeepsRunning', 'uiWithoutEngineThenReconnect', 'engineCrash_uiStaysUsable', 'engineRestart_newInstanceReconnect', 'secondUiStart_singleEngine', 'controlledShutdown_uiRemains', 'incompatibleEngineProtocol', 'corruptEngineState', 'simulatedErrorState']) {
      if (!practical.scenarios?.[key]) fail(`practical-checks: Szenario fehlt: ${key}`);
    }
    if (practical.scenarios?.secondUiStart_singleEngine?.ownEngineProcessCount !== 1) fail('practical-checks: Mehrfachstart-Prüfung nicht belegt');
    if (practical.scenarios?.secondUiStart_singleEngine?.uiProcessesRunning !== 2) fail('practical-checks: zweite Oberfläche nicht belegt');
    if (practical.windowChecks?.restore?.matchesPosition !== true || practical.windowChecks?.restore?.matchesSize !== true) fail('practical-checks: Fensterwiederherstellung nicht exakt');
    for (const key of ['visibleIdle', 'minimizedIdle', 'hiddenTrayIdle', 'visibleSoak60s', 'hiddenTraySoak60s', 'engineOnly']) {
      if (typeof practical.measurements?.[key]?.total?.workingSetMB?.median !== 'number') fail(`practical-checks: Messung fehlt: ${key}`);
    }
    const shots = JSON.parse(read('reports/phase-03/screenshots.json')).screenshots || [];
    if (shots.length !== 32) fail(`phase-03/screenshots.json: ${shots.length} Einträge, erwartet 32`);
    for (const s of shots) {
      if (!s.file || !existsSync(join(ROOT, s.file))) fail(`Phase-03-Screenshot fehlt: ${s.file}`);
    }
    const sqlite = JSON.parse(read('reports/phase-03/sqlite-compat.json'));
    if (sqlite.allPassed !== true) fail('sqlite-compat: nicht alle Prüfungen bestanden');
    const sqliteResults = sqlite.results || [];
    if (sqliteResults.length !== 8) fail(`sqlite-compat: ${sqliteResults.length} Prüfungen, erwartet 8`);
    if (sqliteResults.some((r) => r.status !== 'passed')) fail('sqlite-compat: mindestens eine Prüfung nicht bestanden');
    if (sqlite.environment?.electronUsed !== false) fail('sqlite-compat: Electron-Nutzung nicht ausgeschlossen (electronUsed !== false)');
  } catch (e) { fail('Phase-03-Nachweise nicht lesbar: ' + e.message); }
}

// Keine großen Artefakte im Repository (Build-Ausgaben bleiben lokal)
const big = listRepoFiles().filter((f) => {
  if (f.includes('/node_modules/') || f.includes('/target/') || f.includes('/dist/')) return false;
  try { return statSync(join(ROOT, f)).size > 8 * 1024 * 1024; } catch { return false; }
});
for (const f of big) warn(`Große Datei im Repository (${(statSync(join(ROOT, f)).size / 1048576).toFixed(1)} MB): ${f}`);

for (const w of warnings) console.warn(`[docs] Hinweis: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`[docs] FEHLER: ${e}`);
  process.exit(1);
}
console.log(`[docs] OK – ${REQUIRED.length} Pflichtdateien, ${mdFiles.length} Markdown-Dateien, ${linkCount} relative Links, ${critRows} Kriterien (Gewichtung ${weightSum}), ${adrCount} ADRs, ${mermaidBlocks} Mermaid-Diagramme, 23 Abschluss-Abschnitte geprüft.`);
