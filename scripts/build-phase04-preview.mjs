#!/usr/bin/env node
/**
 * Erzeugt die eigenständige, klickbare Phase-04-Vorschau aus
 * design/phase-04-preview/index.template.html und den synthetischen Daten
 * aus prototypes/shared/data.json. Keine Netzwerkzugriffe, keine produktiven Daten.
 *
 * Metadaten des Modulkatalogs (Titel, Kategorie, Beschreibung, Felderzahl) kommen
 * aus dem verbindlichen Funktionskatalog:
 *  - packages/contracts/src/modules.ts (Titel, Kategorie, Beschreibung)
 *  - docs/FHCC-5.0-FUNKTIONSMATRIX.md (Felderzahl je Modul)
 * Status, Icons und enabled bleiben synthetische Vorschauwerte aus data.json.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(ROOT, 'prototypes/shared/data.json'), 'utf8'));
const registry = await import(pathToFileURL(join(ROOT, 'packages/contracts/src/modules.ts')).href);
const matrix = readFileSync(join(ROOT, 'docs/FHCC-5.0-FUNKTIONSMATRIX.md'), 'utf8');

const matrixFields = new Map();
for (const m of matrix.matchAll(/^\|\s*\d+\s*\|\s*([A-Za-z]+)\s*\|\s*[^|]+\|\s*(\d+)\s*\|\s*[A-F]\s*\|/gm)) {
  matrixFields.set(m[1], Number(m[2]));
}

if (data.modules.length !== registry.MODULE_COUNT) {
  throw new Error(`Modulanzahl weicht ab: data.json ${data.modules.length}, Registry ${registry.MODULE_COUNT}.`);
}
const seen = new Set();
const modules = data.modules.map((m) => {
  if (seen.has(m.id)) throw new Error(`Doppelte Modul-ID in data.json: ${m.id}`);
  seen.add(m.id);
  const descriptor = registry.getModuleDescriptor(m.id);
  if (!descriptor) throw new Error(`Modul ${m.id} fehlt in der zentralen Registry.`);
  const fields = matrixFields.get(m.id);
  if (typeof fields !== 'number') throw new Error(`Modul ${m.id} fehlt in der Funktionsmatrix.`);
  return {
    ...m,
    title: descriptor.displayName,
    category: descriptor.category,
    description: descriptor.description,
    fields,
    classification: descriptor.classification,
  };
});
for (const id of registry.MODULE_REGISTRY.map((m) => m.id)) {
  if (!seen.has(id)) throw new Error(`Modul ${id} aus der Registry fehlt in data.json.`);
}

const subset = {
  meta: data.meta,
  themes: data.themes,
  accents: data.accents,
  categories: ['Alle', ...registry.MODULE_CATEGORIES],
  dashboard: { stats: data.dashboard.stats },
  modules,
};
const template = readFileSync(join(ROOT, 'design/phase-04-preview/index.template.html'), 'utf8');
if (!template.includes('__FHCC_PREVIEW_DATA__')) {
  throw new Error('Platzhalter __FHCC_PREVIEW_DATA__ fehlt in der Vorlage.');
}
const out = template.replace('__FHCC_PREVIEW_DATA__', JSON.stringify(subset));
writeFileSync(join(ROOT, 'design/phase-04-preview/index.html'), out, 'utf8');
console.log(`[preview] design/phase-04-preview/index.html erzeugt (${Buffer.byteLength(out)} Bytes, ${subset.modules.length} Module, synthetische Daten; Katalog-Metadaten aus Registry und Funktionsmatrix).`);
