#!/usr/bin/env node
/**
 * Erzeugt die eigenständige, klickbare Phase-04-Vorschau aus
 * design/phase-04-preview/index.template.html und den synthetischen Daten
 * aus prototypes/shared/data.json. Keine Netzwerkzugriffe, keine produktiven Daten.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(ROOT, 'prototypes/shared/data.json'), 'utf8'));
const subset = {
  meta: data.meta,
  themes: data.themes,
  accents: data.accents,
  categories: data.categories,
  dashboard: { stats: data.dashboard.stats },
  modules: data.modules,
};
const template = readFileSync(join(ROOT, 'design/phase-04-preview/index.template.html'), 'utf8');
if (!template.includes('__FHCC_PREVIEW_DATA__')) {
  throw new Error('Platzhalter __FHCC_PREVIEW_DATA__ fehlt in der Vorlage.');
}
const out = template.replace('__FHCC_PREVIEW_DATA__', JSON.stringify(subset));
writeFileSync(join(ROOT, 'design/phase-04-preview/index.html'), out, 'utf8');
console.log(`[preview] design/phase-04-preview/index.html erzeugt (${Buffer.byteLength(out)} Bytes, ${subset.modules.length} Module, synthetische Daten).`);
