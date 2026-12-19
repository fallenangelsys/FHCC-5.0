#!/usr/bin/env node
/**
 * Abgleich der Phase-04-Vorschau-Module mit dem verbindlichen Funktionskatalog.
 * Quellen:
 *  - prototypes/shared/data.json (synthetische Vorschauquelldaten, unverändert)
 *  - packages/contracts/src/modules.ts (zentrale Registry: Titel, Kategorie, Beschreibung)
 *  - docs/FHCC-5.0-FUNKTIONSMATRIX.md (33 Module, Felderzahl, Klasse)
 * Schreibt reports/phase-04/modul-abgleich.json und gibt eine Kurzfassung aus.
 * Ändert keine Dateien außer dem Bericht.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(ROOT, 'prototypes/shared/data.json'), 'utf8'));
const registry = await import(pathToFileURL(join(ROOT, 'packages/contracts/src/modules.ts')).href);
const matrix = readFileSync(join(ROOT, 'docs/FHCC-5.0-FUNKTIONSMATRIX.md'), 'utf8');

const matrixRows = [...matrix.matchAll(/^\|\s*(\d+)\s*\|\s*([A-Za-z]+)\s*\|\s*([^|]+?)\s*\|\s*(\d+)\s*\|\s*([A-F])\s*\|/gm)]
  .map((m) => ({ nr: Number(m[1]), id: m[2], title: m[3], fields: Number(m[4]), classification: m[5] }));
const matrixById = new Map(matrixRows.map((r) => [r.id, r]));
const registryById = new Map(registry.MODULE_REGISTRY.map((m) => [m.id, m]));

const sourceIds = data.modules.map((m) => m.id);
const duplicates = [...new Set(sourceIds.filter((id, i) => sourceIds.indexOf(id) !== i))];
const missing = registry.MODULE_REGISTRY.filter((m) => !sourceIds.includes(m.id)).map((m) => m.id);
const extra = sourceIds.filter((id) => !registryById.has(id));

const rows = registry.MODULE_REGISTRY.map((descriptor) => {
  const source = data.modules.find((m) => m.id === descriptor.id);
  const binding = matrixById.get(descriptor.id);
  return {
    id: descriptor.id,
    nr: binding?.nr ?? null,
    binding: {
      title: descriptor.displayName,
      category: descriptor.category,
      classification: descriptor.classification,
      fields: binding?.fields ?? null,
      description: descriptor.description,
      matrixPurpose: binding ? binding.title : null,
    },
    source: source
      ? { title: source.title, category: source.category, fields: source.fields, description: source.description }
      : null,
    matches: source
      ? {
          title: source.title === descriptor.displayName,
          category: source.category === descriptor.category,
          fields: source.fields === binding?.fields,
          description: source.description === descriptor.description,
        }
      : null,
  };
});

const count = (key) => rows.filter((r) => r.matches && !r.matches[key]).length;
const report = {
  generatedFrom: [
    'prototypes/shared/data.json',
    'packages/contracts/src/modules.ts',
    'docs/FHCC-5.0-FUNKTIONSMATRIX.md',
  ],
  binding: {
    moduleCount: registry.MODULE_COUNT,
    matrixRows: matrixRows.length,
    fieldTotal: matrixRows.reduce((sum, r) => sum + r.fields, 0),
    categories: registry.MODULE_CATEGORIES,
    categoryCounts: registry.MODULE_REGISTRY.reduce((acc, m) => {
      acc[m.category] = (acc[m.category] || 0) + 1;
      return acc;
    }, {}),
  },
  source: {
    moduleCount: data.modules.length,
    fieldTotal: data.modules.reduce((sum, m) => sum + m.fields, 0),
    categories: Array.from(new Set(data.modules.map((m) => m.category))),
    categoryCounts: data.modules.reduce((acc, m) => {
      acc[m.category] = (acc[m.category] || 0) + 1;
      return acc;
    }, {}),
  },
  checks: {
    allBindingModulesPresent: missing.length === 0,
    missing,
    extra,
    duplicateIds: duplicates,
    titleMismatches: count('title'),
    categoryMismatches: count('category'),
    fieldMismatches: count('fields'),
    descriptionMismatches: count('description'),
  },
  rows,
};

const outDir = join(ROOT, 'reports/phase-04');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'modul-abgleich.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log(`[audit] Quellen: ${report.source.moduleCount} Module, Felder ${report.source.fieldTotal}; Bindung: ${report.binding.moduleCount} Module, Felder ${report.binding.fieldTotal}.`);
console.log(`[audit] fehlend: ${missing.length}, überzählig: ${extra.length}, doppelt: ${duplicates.length}`);
console.log(`[audit] Abweichungen in Quelldaten: Titel ${report.checks.titleMismatches}, Kategorie ${report.checks.categoryMismatches}, Felder ${report.checks.fieldMismatches}, Beschreibung ${report.checks.descriptionMismatches}.`);
console.log('[audit] Bericht: reports/phase-04/modul-abgleich.json');
