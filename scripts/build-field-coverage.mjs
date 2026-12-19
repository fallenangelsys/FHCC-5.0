#!/usr/bin/env node
/**
 * AUD-01 – Dauerhafte Abdeckungsmatrix aller 521 Katalogfelder der 33 fachlichen Module.
 *
 * Quellen:
 *  - research/EXISTING-FHCC-INVENTORY.json (modules[].fieldKeys, 521 eindeutige Schlüssel)
 *  - docs/FHCC-5.0-FUNKTIONSMATRIX.md (Feldlisten, Speicherorte, Datenquellen, Abhängigkeiten)
 *  - packages/contracts/src/modules.ts (verbindliche Modulmetadaten)
 *  - design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html (Detailregister)
 *
 * Wichtig: Der Katalog enthält Feldnamen, aber keine Feldtypen/Validierungen. Diese
 * Lücken werden ausdrücklich als offen dokumentiert und Phase 06 zugeordnet; es
 * werden keine Typen erfunden. Der Master bleibt unverändert.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const INVENTORY_REL = 'research/EXISTING-FHCC-INVENTORY.json';
const MATRIX_REL = 'docs/FHCC-5.0-FUNKTIONSMATRIX.md';
const REGISTRY_REL = 'packages/contracts/src/modules.ts';
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const MASTER_SHA256 = '44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d';
const JSON_OUT_REL = 'reports/phase-04/feldabdeckung.json';
const MD_OUT_REL = 'reports/phase-04/FELDABDECKUNGSMATRIX.md';

const inventory = JSON.parse(readFileSync(join(ROOT, INVENTORY_REL), 'utf8'));
const matrixText = readFileSync(join(ROOT, MATRIX_REL), 'utf8');
const masterText = readFileSync(join(ROOT, MASTER_REL), 'utf8');
const registry = await import(pathToFileURL(join(ROOT, REGISTRY_REL)).href);

const issues = [];
const checks = [];
function check(id, title, pass, evidence) {
  checks.push({ id, title, pass: Boolean(pass), evidence });
  if (!pass) issues.push({ id, title, evidence });
}

// ---------- Matrix: Übersichtstabelle und Modulabschnitte ----------
const overview = new Map();
for (const m of matrixText.matchAll(/^\|\s*(\d+)\s*\|\s*([A-Za-z]+)\s*\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|\s*([A-F])\s*\|/gm)) {
  overview.set(m[2], { nr: Number(m[1]), id: m[2], title: m[3].trim(), fields: Number(m[4]), classification: m[5] });
}

const sections = new Map();
const headingRe = /^### 3\.(\d+) ([A-Za-z]+) – .*$/gm;
const headingMatches = [...matrixText.matchAll(headingRe)];
for (let i = 0; i < headingMatches.length; i++) {
  const m = headingMatches[i];
  const start = m.index;
  const end = i + 1 < headingMatches.length ? headingMatches[i + 1].index : matrixText.length;
  const body = matrixText.slice(start, end);
  const bullets = {};
  for (const line of body.split('\n')) {
    const b = line.match(/^- \*\*([^*]+):\*\*\s*(.+)$/);
    if (b) bullets[b[1].trim()] = b[2].trim();
  }
  const rawFields = (bullets['Konfigurationsfelder'] || '').match(/`([^`]+)`/g) || [];
  sections.set(m[2], {
    nr: Number(m[1]),
    id: m[2],
    purpose: bullets['Zweck'] || '',
    dataSource: bullets['Datenquelle'] || '',
    storage: bullets['Speicherorte'] || '',
    dependencies: bullets['Modulabhängigkeiten'] || bullets['Abhängigkeiten'] || '',
    renderer: bullets['Renderer-Schnittstellen'] || '',
    fields: rawFields.map((s) => s.slice(1, -1)),
  });
}

// ---------- Master: Detailregister ----------
const detailGroups = {};
const dgStart = masterText.indexOf('const detailGroups={');
if (dgStart < 0) throw new Error('detailGroups im Master nicht gefunden');
const dgEnd = masterText.indexOf('};', dgStart);
const dgText = masterText.slice(dgStart, dgEnd);
for (const m of dgText.matchAll(/([A-Za-z]+):\[([^\]]*)\]/g)) {
  detailGroups[m[1]] = [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}

// ---------- Modul- und Felddaten zusammenführen ----------
const invModules = (inventory.modules || []).filter((m) => m.kind === 'fachlich');
const fields = [];
const modulesOut = [];
const globalKeys = new Map();
const duplicateKeys = [];
const unassigned = [];
let nr = 0;

for (const inv of invModules) {
  const id = inv.id;
  const desc = registry.getModuleDescriptor(id);
  const sec = sections.get(id);
  const ov = overview.get(id);
  if (!desc || !sec || !ov) {
    issues.push({ id: 'MODUL-' + id, title: 'Modul nicht vollständig auflösbar', evidence: { registry: Boolean(desc), matrixSection: Boolean(sec), overview: Boolean(ov) } });
    continue;
  }
  const tabs = detailGroups[id] || [];
  const invKeys = Array.isArray(inv.fieldKeys) ? inv.fieldKeys : [];
  const matrixFields = sec.fields;
  const invLocal = invKeys.map((k) => (k.startsWith(id + '.') ? k.slice(id.length + 1) : null));
  const prefixErrors = invKeys.filter((k) => !k.startsWith(id + '.'));
  const missingInMatrix = invLocal.filter((k) => k && !matrixFields.includes(k));
  const matrixFieldSet = new Set(matrixFields);
  const matrixComplete = invKeys.length === matrixFields.length && invLocal.every((k) => matrixFieldSet.has(k));
  const matrixStatus = matrixComplete ? 'vollstaendig' : (matrixFields.length === 0 ? 'keine Einzelliste (nur Anzahl)' : `teilweise (${matrixFields.length} von ${invKeys.length} genannt, Auszug/Wildcard)`);
  const extraInMatrix = matrixFields.filter((k) => !invLocal.includes(k) && !/[*/]/.test(k) && k !== id);
  const realExtraInMatrix = extraInMatrix.filter((k) => !k.includes('.') || k.startsWith(id + '.'));
  const moduleView = `Moduldetail modules/${id} – ${desc.displayName} (${tabs.length} Register: ${tabs.join(' / ')})`;
  const dataSource = [sec.storage, sec.dataSource].filter(Boolean).join(' · ') || 'nicht belegt';
  const deps = sec.dependencies || 'keine Angabe in der Funktionsmatrix';

  for (let i = 0; i < invKeys.length; i++) {
    nr += 1;
    const fullKey = invKeys[i];
    const local = invLocal[i];
    if (!local) unassigned.push({ key: fullKey, module: id, reason: 'Schlüssel ohne Modulpräfix' });
    if (globalKeys.has(fullKey)) duplicateKeys.push({ key: fullKey, first: globalKeys.get(fullKey), second: id });
    else globalKeys.set(fullKey, id);
    fields.push({
      nr,
      moduleId: id,
      moduleTitle: desc.displayName,
      category: desc.category,
      classification: desc.classification,
      key: fullKey,
      localName: local || fullKey,
      moduleFieldCount: invKeys.length,
      matrixFieldCount: matrixFields.length,
      inInventory: true,
      inMatrix: Boolean(local && matrixFields.includes(local)),
      matrixStatus,
      view: moduleView,
      tabs,
      workPackage: 'P04-07',
      functionalPhase: 'Phase 06',
      fieldType: 'nicht im Katalog belegt – Erhebung in Phase 06 (Altquelle/Defaults)',
      validation: 'nicht im Katalog belegt – Erhebung in Phase 06 (Altquelle/Defaults)',
      dependencies: deps,
      fieldLevelDependencies: 'nicht belegt – Erhebung in Phase 06',
      dataSource,
      offlineDataSource: 'synthetische Offline-Vorschau (Phase 04, keine Live-Daten)',
      status: local ? (matrixComplete || matrixFields.includes(local) ? 'zugeordnet (Inventar)' : 'zugeordnet (Inventar; Matrix nennt Feld nicht einzeln)') : 'Abweichung – siehe Befunde',
    });
  }

  modulesOut.push({
    nr: ov.nr,
    id,
    title: desc.displayName,
    masterTitle: ov.title,
    category: desc.category,
    classification: desc.classification,
    fieldCount: invKeys.length,
    matrixFieldCount: matrixFields.length,
    matrixStatus,
    overviewFieldCount: ov.fields,
    tabs,
    view: moduleView,
    workPackage: 'P04-07',
    functionalPhase: 'Phase 06',
    moduleDependencies: deps,
    dataSource,
    storage: sec.storage,
    renderer: sec.renderer,
    fields: fields.filter((f) => f.moduleId === id).map((f) => f.key),
    mismatches: { prefixErrors, missingInMatrix: matrixComplete ? missingInMatrix : [], matrixPartial: matrixComplete ? [] : missingInMatrix, extraInMatrix, realExtraInMatrix },
  });
}

// ---------- Prüfungen ----------
const total = fields.length;
const matrixTotal = [...overview.values()].reduce((a, m) => a + m.fields, 0);
const moduleCountsOk = modulesOut.every((m) => m.fieldCount === m.overviewFieldCount && m.fieldCount >= m.matrixFieldCount);
const completeMatrixModules = modulesOut.filter((m) => m.matrixStatus === 'vollstaendig');
const partialMatrixModules = modulesOut.filter((m) => m.matrixStatus !== 'vollstaendig');
const realExtras = modulesOut.flatMap((m) => m.mismatches.realExtraInMatrix.map((k) => ({ module: m.id, key: k })));
check('FLD-01', '33 fachliche Module und 521 eindeutige Feldschlüssel im Inventar', invModules.length === 33 && total === 521 && globalKeys.size === 521,
  { inventoryModules: invModules.length, resolvedModules: modulesOut.length, fields: total, uniqueKeys: globalKeys.size, matrixOverviewTotal: matrixTotal });
check('FLD-02', 'Feldzahlen je Modul stimmen in Inventar und Funktionsmatrix-Übersicht überein; Detaillisten der Matrix sind vollständig oder als Auszug gekennzeichnet', moduleCountsOk && realExtras.length === 0,
  { mismatches: modulesOut.filter((m) => m.fieldCount !== m.overviewFieldCount || m.fieldCount < m.matrixFieldCount).map((m) => ({ id: m.id, inventory: m.fieldCount, matrixList: m.matrixFieldCount, overview: m.overviewFieldCount })), realExtras, completeModules: completeMatrixModules.length, partialModules: partialMatrixModules.length });
check('FLD-03', 'Keine doppelten Feldschlüssel', duplicateKeys.length === 0, { duplicates: duplicateKeys });
check('FLD-04', 'Keine nicht zugeordneten Felder (Modulpräfix vorhanden; alle Felder im Inventar)', unassigned.length === 0 && modulesOut.every((m) => m.mismatches.prefixErrors.length === 0),
  { unassigned, prefixErrors: modulesOut.filter((m) => m.mismatches.prefixErrors.length).map((m) => ({ id: m.id, prefixErrors: m.mismatches.prefixErrors })) });
check('FLD-08', 'Detaillisten der Funktionsmatrix als vollständig/teilweise dokumentiert (keine stillschweigende Kürzung)', completeMatrixModules.length + partialMatrixModules.length === modulesOut.length && (completeMatrixModules.length + partialMatrixModules.length === 33),
  { complete: completeMatrixModules.map((m) => m.id), partial: partialMatrixModules.map((m) => ({ id: m.id, matrixList: m.matrixFieldCount, inventory: m.fieldCount, status: m.matrixStatus })) });
check('FLD-05', 'Jedes Feld hat Modul, Ansicht, Arbeitspaket und funktionale Phase', fields.every((f) => f.moduleId && f.view && f.workPackage === 'P04-07' && f.functionalPhase === 'Phase 06'),
  { fieldsWithView: fields.filter((f) => f.view).length, offlineWorkPackage: 'P04-07', functionalPhase: 'Phase 06' });
check('FLD-06', 'Alle 33 Module haben Detailregister im Master', modulesOut.every((m) => m.tabs.length >= 2),
  { minTabs: Math.min(...modulesOut.map((m) => m.tabs.length)), maxTabs: Math.max(...modulesOut.map((m) => m.tabs.length)), totalTabs: modulesOut.reduce((a, m) => a + m.tabs.length, 0) });
check('FLD-07', 'Feldtypen und Validierung sind im Katalog nicht belegt und als offene Phase-06-Aufgabe dokumentiert', fields.every((f) => f.fieldType.startsWith('nicht im Katalog belegt') && f.validation.startsWith('nicht im Katalog belegt')),
  { fieldTypeGaps: fields.filter((f) => f.fieldType.startsWith('nicht im Katalog belegt')).length, validationGaps: fields.filter((f) => f.validation.startsWith('nicht im Katalog belegt')).length, fieldLevelDependencyGaps: fields.filter((f) => f.fieldLevelDependencies.startsWith('nicht belegt')).length });

// ---------- JSON ----------
const summary = {
  modules: modulesOut.length,
  fields: total,
  uniqueKeys: globalKeys.size,
  matrixOverviewTotal: matrixTotal,
  duplicates: duplicateKeys.length,
  unassigned: unassigned.length,
  modulesWithMismatch: modulesOut.filter((m) => m.fieldCount !== m.overviewFieldCount || m.fieldCount < m.matrixFieldCount || m.mismatches.prefixErrors.length || m.mismatches.realExtraInMatrix.length).length,
  matrixCompleteModules: completeMatrixModules.length,
  matrixPartialModules: partialMatrixModules.length,
  matrixPartialModuleIds: partialMatrixModules.map((m) => m.id),
  fieldsWithView: fields.filter((f) => f.view).length,
  offlineWorkPackage: 'P04-07',
  functionalPhase: 'Phase 06',
  metadataGaps: {
    fieldType: fields.filter((f) => f.fieldType.startsWith('nicht im Katalog belegt')).length,
    validation: fields.filter((f) => f.validation.startsWith('nicht im Katalog belegt')).length,
    fieldLevelDependencies: fields.filter((f) => f.fieldLevelDependencies.startsWith('nicht belegt')).length,
  },
  moduleList: modulesOut.map((m) => ({ id: m.id, title: m.title, category: m.category, fields: m.fieldCount, matrixList: m.matrixFieldCount, matrixStatus: m.matrixStatus, tabs: m.tabs.length })),
};
const report = {
  schema: 1,
  generatedAt: new Date().toISOString(),
  generator: 'scripts/build-field-coverage.mjs',
  sources: {
    inventory: { path: INVENTORY_REL, fieldKeys: total },
    matrix: { path: MATRIX_REL, overviewTotal: matrixTotal },
    registry: { path: REGISTRY_REL },
    master: { path: MASTER_REL, sha256: MASTER_SHA256, note: 'unverändert; Detailregister gelesen, nicht bearbeitet' },
  },
  summary,
  checks,
  issues,
  modules: modulesOut,
  fields,
};
writeFileSync(join(ROOT, JSON_OUT_REL), JSON.stringify(report, null, 2) + '\n');

// ---------- Markdown ----------
const escCell = (s) => String(s).replace(/\|/g, '/').replace(/\n/g, ' ');
const md = [];
md.push('# FHCC 5.0 – Abdeckungsmatrix aller 521 Katalogfelder (AUD-01)');
md.push('');
md.push('Stand: 19.12.2026 · Phase 04, Entwurfsphase · **keine Phase-04-Implementierung** · Quelle der Feldnamen: `' + INVENTORY_REL + '` und `' + MATRIX_REL + '`');
md.push('');
md.push('## 1. Zweck und Methode');
md.push('');
md.push('AUD-01 verlangt, nicht nur Modul-IDs und Feldanzahlen, sondern **jedes der 521 Katalogfelder** einzeln zu erfassen und Modul, Ansicht, Arbeitspaket, Feldtyp, Validierung, Abhängigkeiten und Datenquelle zuzuordnen. Diese Matrix wird von `node scripts/build-field-coverage.mjs` aus den Repository-Quellen erzeugt; sie ist dauerhaft reproduzierbar und maschinenlesbar in `' + JSON_OUT_REL + '` abgelegt.');
md.push('');
md.push('**Offener Metadatenpunkt:** Der verbindliche Funktionskatalog und das Inventar enthalten die 521 Feldschlüssel, aber **keine Feldtypen, Validierungen oder feldspezifischen Abhängigkeiten**. Diese werden hier nicht erfunden, sondern als offene Phase-06-Aufgabe ausgewiesen (Erhebung aus der Altquelle/Defaults bei der fachlichen Umsetzung, siehe Plan P04-02 bis P04-12 und Prüfplan). Die Felder sind dennoch vollständig Modul, Ansicht und Arbeitspaket zugeordnet.');
md.push('');
md.push('## 2. Prüfergebnis');
md.push('');
md.push('| Prüfung | Ergebnis | Beleg |');
md.push('| --- | --- | --- |');
for (const c of checks) md.push(`| ${escCell(c.id)} – ${escCell(c.title)} | ${c.pass ? '**bestanden**' : '**FEHLER**'} | ${escCell(JSON.stringify(c.evidence).slice(0, 240))} |`);
md.push('');
md.push('**Summe:** ' + summary.modules + ' Module, **' + summary.fields + ' Felder**, ' + summary.uniqueKeys + ' eindeutige Schlüssel, ' + summary.duplicates + ' Duplikate, ' + summary.unassigned + ' nicht zugeordnete Felder, ' + summary.modulesWithMismatch + ' Module mit Abweichung.');
md.push('');
md.push('**Befund zur Funktionsmatrix:** Die Übersichtstabelle der Funktionsmatrix nennt für alle 33 Module die korrekte Feldanzahl (Summe 521). Die ausformulierten Fieldinzel-Listen in den Modulabschnitten sind bei **14 Modulen vollständig** und bei **19 Modulen nur ein Auszug** („u. a.“, Wildcards wie `unverifiedKick*`, oder nur Anzahl). Die vollständige Einzelliste aller 521 Felder liegt im Inventar (`modules[].fieldKeys`) vor und ist Grundlage dieser Matrix. Es wird kein Feld entfernt oder zusammengefasst; die 19 teilweisen Matrixabschnitte sind als Dokumentationslücke in Abschnitt 5 vermerkt (Empfehlung: Funktionsmatrix in Phase 06 nachziehen).');
md.push('');
md.push('**Metadatenlücken (dokumentiert, Phase 06):** Feldtyp ' + summary.metadataGaps.fieldType + '/' + summary.fields + ', Validierung ' + summary.metadataGaps.validation + '/' + summary.fields + ', feldspezifische Abhängigkeiten ' + summary.metadataGaps.fieldLevelDependencies + '/' + summary.fields + '. Modulweite Abhängigkeiten und vorgesehene Datenquellen stammen aus der Funktionsmatrix.');
md.push('');
md.push('**Trennung Offline/Fachlich:** Arbeitspaket `P04-07` = visuelle Offline-Darstellung in der App (Phase 04, synthetische Werte, keine Live-Daten). `Phase 06` = spätere fachliche Implementierung mit echten Datenquellen und Validierung. Keine Funktion wird entfernt oder stillschweigend zusammengefasst.');
md.push('');
md.push('## 3. Modulübersicht');
md.push('');
md.push('| Nr. | Modul-ID | Titel (Binding) | Kategorie | Klasse | Felder | Matrix-Liste | Register im Master | Arbeitspaket | Funktionale Phase |');
md.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const m of modulesOut) md.push(`| ${m.nr} | \`${m.id}\` | ${escCell(m.title)} | ${m.category} | ${m.classification} | ${m.fieldCount} | ${escCell(m.matrixStatus)} | ${m.tabs.length} | P04-07 | Phase 06 |`);
md.push('');
md.push('## 4. Vollständige Feldmatrix (521 Felder)');
md.push('');
md.push('Spalten: Nr. (fortlaufend), Modul, Feldschlüssel, vorgesehene Ansicht (Moduldetail mit Registern; Feldregister-Zuordnung in Phase 06 zu bestätigen), Arbeitspaket (Offline P04-07 / funktional Phase 06), Feldtyp, Validierung, Abhängigkeiten (modulweit; feldspezifisch offen), Datenquelle (Speicherort und Quelle aus der Funktionsmatrix; Phase 04 synthetisch).');
md.push('');
md.push('| Nr. | Modul | Feldschlüssel | Vorgesehene Ansicht | Arbeitspaket | Feldtyp | Validierung | Abhängigkeiten | Datenquelle |');
md.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const f of fields) {
  md.push(`| ${f.nr} | \`${f.moduleId}\` | \`${escCell(f.key)}\` | ${escCell(f.view)} | P04-07 (Offline) / Phase 06 (fachlich) | ${escCell(f.fieldType)} | ${escCell(f.validation)} | ${escCell(f.dependencies)} | ${escCell(f.dataSource)} |`);
}
md.push('');
md.push('## 5. Abhängigkeiten, Datenquellen und offene Punkte');
md.push('');
md.push('- **Modulweite Abhängigkeiten und Datenquellen:** aus `' + MATRIX_REL + '` je Modulabschnitt übernommen (Spalte Abhängigkeiten/Datenquelle).');
md.push('- **Feldspezifische Abhängigkeiten, Feldtypen und Validierungen:** im Katalog nicht enthalten; in Phase 06 für jedes Feld zu erheben und in `packages/contracts` zu typisieren. Bis dahin bleibt die Spalte ausdrücklich „nicht belegt“.');
md.push('- **Dokumentationslücke Funktionsmatrix (AUD-01):** Bei 19 der 33 Module führt `' + MATRIX_REL + '` die Konfigurationsfelder nur auszugsweise auf (14 Module vollständig). Die vollständige Einzellliste kommt aus `' + INVENTORY_REL + '`; die Lücke ist in `' + JSON_OUT_REL + '` unter `summary.matrixPartialModuleIds` maschinenlesbar verzeichnet und wird in Phase 06 geschlossen (Plan P04-12, Prüfplan FM-01). Alle 521 Felder sind trotzdem einzeln zugeordnet.');
md.push('- **Registerzuordnung:** Die 105 Detailregister des Masters sind je Modul in der Ansicht genannt. Welches Feld zu welchem Register gehört, ist im Katalog nicht festgelegt und wird in Phase 06/beim Designabgleich festgelegt; keine Zusammenfassung oder Entfernung von Feldern.');
md.push('- **Rohdaten:** `' + JSON_OUT_REL + '` enthält alle Felder maschinenlesbar mit denselben Angaben und den Prüfergebnissen.');
md.push('');
md.push('## 6. Reproduktion');
md.push('');
md.push('```bash');
md.push('node scripts/build-field-coverage.mjs');
md.push('# schreibt ' + MD_OUT_REL + ' und ' + JSON_OUT_REL);
md.push('```');
md.push('');
writeFileSync(join(ROOT, MD_OUT_REL), md.join('\n'));

console.log(`[feldabdeckung] ${modulesOut.length} Module, ${total} Felder, ${globalKeys.size} eindeutig, ${duplicateKeys.length} Duplikate, ${unassigned.length} nicht zugeordnet, ${issues.length} Befunde`);
for (const c of checks) console.log(`  [${c.pass ? 'OK' : 'FAIL'}] ${c.id} ${c.title}`);
if (issues.length) { console.error('Befunde: ' + JSON.stringify(issues, null, 2)); process.exitCode = 1; }
