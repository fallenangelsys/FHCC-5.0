#!/usr/bin/env node
/**
 * Gleicht die im Design-Master eingebetteten Modulmetadaten (Name, Gruppe,
 * Felderzahl, Kurzbeschreibung) mit dem verbindlichen Funktionskatalog
 * (packages/contracts/src/modules.ts und docs/FHCC-5.0-FUNKTIONSMATRIX.md) ab.
 * Der Design-Master wird nur gelesen. Schreibt
 * reports/phase-04/design-master-module-alignment.json.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const master = readFileSync(join(ROOT, MASTER_REL));
const text = master.toString('utf8');
const lines = text.split('\n');
const modsLine = lines.find((l) => l.startsWith('const mods='));
const masterMods = JSON.parse(modsLine.slice(modsLine.indexOf('['), modsLine.lastIndexOf(']') + 1));
const matrixText = readFileSync(join(ROOT, 'docs/FHCC-5.0-FUNKTIONSMATRIX.md'), 'utf8');
const matrixRows = [...matrixText.matchAll(/^\|\s*(\d+)\s*\|\s*([A-Za-z]+)\s*\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|\s*([A-F])\s*\|/gm)]
  .map((m) => ({ nr: Number(m[1]), id: m[2], title: m[3].trim(), fields: Number(m[4]), cls: m[5] }));
const matrixById = new Map(matrixRows.map((r) => [r.id, r]));
const registry = await import(pathToFileURL(join(ROOT, 'packages/contracts/src/modules.ts')).href);
const regById = new Map(registry.MODULE_REGISTRY.map((m) => [m.id, m]));

const gi = lines.findIndex((l) => l.startsWith('const moduleGroups='));
const gj = lines.findIndex((l) => l.startsWith('const moduleInactive'));
const groupBlock = lines.slice(gi, gj).join('\n');
const groups = [...groupBlock.matchAll(/\['([a-z]+)','([^']+)','([^']+)',\[([^\]]+)\]\]/g)]
  .map((m) => ({ key: m[1], label: m[2], icon: m[3], ids: m[4].split(',').map((s) => s.trim().replace(/'/g, '')) }));
const groupOf = new Map();
for (const g of groups) for (const id of g.ids) groupOf.set(id, g);
const inactiveLine = lines[gj];
const inactive = new Set(inactiveLine.slice(inactiveLine.indexOf('[') + 1, inactiveLine.indexOf(']')).split(',').map((s) => s.trim().replace(/'/g, '')));

const errors = [];
const rows = masterMods.map((m) => {
  const reg = regById.get(m.id);
  const f = matrixById.get(m.id);
  const g = groupOf.get(m.id);
  if (!reg) errors.push(`Modul fehlt in Registry: ${m.id}`);
  if (!f) errors.push(`Modul fehlt in Funktionsmatrix: ${m.id}`);
  if (!g) errors.push(`Modul fehlt in Modulgruppen des Masters: ${m.id}`);
  if (!reg || !f || !g) return null;
  const diffs = [];
  if (m.name !== reg.displayName) diffs.push('title');
  if (g.label !== reg.category) diffs.push('group');
  if (m.fields !== f.fields) diffs.push('fields');
  if ((m.desc || '').trim() !== (reg.description || '').trim()) diffs.push('description');
  return {
    nr: m.n, id: m.id,
    master: { title: m.name, group: g.label, fields: m.fields, description: m.desc, status: inactive.has(m.id) ? 'Inaktiv' : 'Aktiv' },
    binding: { title: reg.displayName, category: reg.category, fields: f.fields, description: reg.description, matrixTitle: f.title, class: f.cls },
    diffs,
  };
}).filter(Boolean);
const extraRegistry = registry.MODULE_REGISTRY.filter((m) => !masterMods.some((x) => x.id === m.id)).map((m) => m.id);
const extraMaster = masterMods.filter((m) => !regById.has(m.id)).map((m) => m.id);
const duplicateId = (arr) => arr.filter((x, i) => arr.indexOf(x) !== i);
const catCounts = {};
for (const r of registry.MODULE_REGISTRY) catCounts[r.category] = (catCounts[r.category] || 0) + 1;
const groupCounts = Object.fromEntries(groups.map((g) => [g.label, g.ids.length]));
const summary = {
  masterModules: masterMods.length, bindingModules: registry.MODULE_REGISTRY.length, matrixRows: matrixRows.length,
  missingInMaster: extraRegistry, extraInMaster: extraMaster, duplicateIdsMaster: duplicateId(masterMods.map((m) => m.id)), duplicateIdsRegistry: duplicateId(registry.MODULE_REGISTRY.map((m) => m.id)),
  titleDiffs: rows.filter((r) => r.diffs.includes('title')).map((r) => r.id),
  groupDiffs: rows.filter((r) => r.diffs.includes('group')).map((r) => r.id),
  fieldDiffs: rows.filter((r) => r.diffs.includes('fields')).map((r) => r.id),
  descriptionDiffs: rows.filter((r) => r.diffs.includes('description')).map((r) => r.id),
  masterFieldTotal: rows.reduce((a, r) => a + r.master.fields, 0), bindingFieldTotal: rows.reduce((a, r) => a + r.binding.fields, 0),
  masterGroupCounts: groupCounts, bindingCategoryCounts: catCounts,
  masterStatusCounts: { Aktiv: rows.filter((r) => r.master.status === 'Aktiv').length, Inaktiv: rows.filter((r) => r.master.status === 'Inaktiv').length },
  sameTitleAndGroupAndFields: rows.filter((r) => !r.diffs.includes('title') && !r.diffs.includes('group') && !r.diffs.includes('fields')).map((r) => r.id),
};
const result = {
  schema: 1, generatedAt: new Date().toISOString(), generator: 'scripts/audit-design-master-modules.mjs',
  sources: {
    master: { path: MASTER_REL, sha256: createHash('sha256').update(master).digest('hex') },
    registry: 'packages/contracts/src/modules.ts',
    matrix: 'docs/FHCC-5.0-FUNKTIONSMATRIX.md',
  },
  summary, errors, rows,
};
writeFileSync(join(ROOT, 'reports/phase-04/design-master-module-alignment.json'), JSON.stringify(result, null, 2) + '\n');
console.log(`[module-alignment] Master ${summary.masterModules} / Registry ${summary.bindingModules} / Matrix ${summary.matrixRows}`);
console.log(`[module-alignment] Titel ${summary.titleDiffs.length}, Gruppen ${summary.groupDiffs.length}, Felder ${summary.fieldDiffs.length} (${summary.masterFieldTotal} statt ${summary.bindingFieldTotal}), Beschreibungen ${summary.descriptionDiffs.length}; Fehler ${errors.length}`);
if (errors.length) { for (const e of errors) console.error('  ' + e); process.exitCode = 1; }
