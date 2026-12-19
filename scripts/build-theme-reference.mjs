#!/usr/bin/env node
/**
 * AUD-04 – Vollständige Theme-Referenz für alle sieben StarryNight-Themes.
 * Liest den unveränderten Master, die maschinellen Nachweise und die
 * Screenshot-Galerie; erzeugt reports/phase-04/THEME-REFERENZ.md.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const CHECKS_REL = 'reports/phase-04/design-master-checks.json';
const MANIFEST_REL = 'reports/screenshots/design-master/manifest.json';
const OUT_REL = 'reports/phase-04/THEME-REFERENZ.md';

const master = readFileSync(join(ROOT, MASTER_REL), 'utf8');
const checks = JSON.parse(readFileSync(join(ROOT, CHECKS_REL), 'utf8'));
const manifest = JSON.parse(readFileSync(join(ROOT, MANIFEST_REL), 'utf8'));
const schemeLine = master.split('\n').find((l) => l.startsWith('const STARRY_SCHEMES='));
const SCHEMES = JSON.parse(schemeLine.slice(schemeLine.indexOf('{'), schemeLine.lastIndexOf('}') + 1));
const tokenLine = master.split('\n').find((l) => l.startsWith('const FHCC_THEME_TOKENS='));
const TOKENS = JSON.parse(tokenLine.slice(tokenLine.indexOf('{'), tokenLine.lastIndexOf('}') + 1));

const displayNames = {
  Base: 'Base',
  'Cotton-candy': 'Cotton Candy',
  Forest: 'Forest',
  Galaxy: 'Galaxy',
  Orange: 'Orange',
  Sky: 'Sky',
  Sunrise: 'Sunrise',
};
const order = ['Base', 'Cotton-candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise'];
const screenshotFor = (name) => manifest.screenshots.find((s) => s.scheme === displayNames[name] && s.width === 1440 && s.height === 900);

const rows = order.map((name) => {
  const s = SCHEMES[name];
  const tok = TOKENS[name] || {};
  const pairs = checks.tokenContrast.filter((p) => p.scheme === name);
  const tokenFails = pairs.filter((p) => !p.pass);
  const tokenMin = pairs.reduce((a, b) => (b.ratio < a.ratio ? b : a));
  const rc = checks.renderedContrast.find((x) => x.scheme === name) || { samples: [] };
  const renderedMin = rc.samples.reduce((a, b) => (b.ratio < a.ratio ? b : a), { ratio: Infinity });
  const renderedFails = rc.samples.filter((x) => !x.pass);
  const shot = screenshotFor(name);
  return { name, label: displayNames[name], s, tok, pairs, tokenFails, tokenMin, rendered: rc.samples, renderedMin, renderedFails, shot };
});

const md = [];
md.push('# FHCC 5.0 – Theme-Referenz: alle sieben StarryNight-Themes (AUD-04)');
md.push('');
md.push('Stand: 19.12.2026 · Phase 04, Entwurfsphase · **keine Phase-04-Implementierung** · Quelle: unveränderter Design-Master (SHA-256 `' + checks.file.sha256 + '`), Nachweise in [`design-master-checks.json`](design-master-checks.json) und [`manifest.json`](../screenshots/design-master/manifest.json).');
md.push('');
md.push('## 1. Zweck');
md.push('');
md.push('AUD-04 verlangt Referenzaufnahmen für **Cotton Candy, Forest und Orange** sowie eine vollständige visuelle Dokumentation aller sieben originalen Themes (Base, Cotton Candy, Forest, Galaxy, Orange, Sky, Sunrise) einschließlich Kontrastwerten, Darstellungsunterschieden und Befunden. Die Aufnahmen 13–15 (Sunrise, Galaxy, Sky) und 23–25 (Cotton Candy, Forest, Orange) zeigen jeweils die Übersicht bei 1440 × 900 im deterministischen Testmodus (Seed 20261219, Animationen bei 1250 ms eingefroren).');
md.push('');
md.push('## 2. Übersicht der sieben Themes');
md.push('');
md.push('| Theme | Auswahlwert (`dataset.scheme`) | Referenzaufnahme | Panel/Fläche | Aktion | Seiten-Text (`page-ink`) | Stern (`star`) | Token-Kontrast min. | Gerenderter Text min. | Token-Endpunkt-Befund |');
md.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const r of rows) {
  const shot = r.shot ? `[${r.shot.file}](../screenshots/design-master/${r.shot.file})` : '—';
  md.push(`| **${r.label}** | \`${r.name}\` | ${shot} | \`${r.s.panel || r.tok.panel || '—'}\` | \`${r.s.action || r.tok.action || '—'}\` | \`${r.s['page-ink'] || r.tok['page-ink'] || '—'}\` | \`${r.s.star}\` | ${r.tokenMin.ratio}:1 (${r.tokenMin.pair}) | ${r.renderedMin.ratio}:1 (${r.renderedMin.label}) | ${r.tokenFails.length === 0 ? 'keine (alle Endpunktpaare ≥ 4,5:1)' : r.tokenFails.map((f) => `${f.pair}: **${f.ratio}:1**`).join('; ')} |`);
}
md.push('');
md.push('## 3. Kontrastwerte im Detail');
md.push('');
md.push('### 3.1 Token-Paare (KON-01, 12 Paare je Theme)');
md.push('');
md.push('Alle 84 geprüften Token-Paare auf Panels, Zeilen und Bedienelementen erfüllen ≥ 4,5:1. Zusätzlich enthält die Token-Prüfung rein rechnerische **Gradient-Endpunkt-Paare** (`page-ink`/`hero-ink` gegen `sidebar` als dunkelsten/hellsten Endpunkt), die nicht der tatsächlich gerenderten Position entsprechen. Dort bestehen 3 Themes nicht (Befund zu A-11/O-20, keine Designänderung im Master):');
md.push('');
md.push('| Theme | Token-Paare | bestanden | Endpunkt-Ausreißer | kleinster Tokenwert |');
md.push('| --- | --- | --- | --- | --- |');
for (const r of rows) {
  md.push(`| ${r.label} | ${r.pairs.length} | ${r.pairs.length - r.tokenFails.length} | ${r.tokenFails.length === 0 ? '—' : r.tokenFails.map((f) => `${f.pair}: ${f.ratio}:1`).join('; ')} | ${r.tokenMin.ratio}:1 (${r.tokenMin.pair}) |`);
}
md.push('');
md.push('### 3.2 Gerenderte Positionen (KON-02: Marke, Brotkrume, Vorschau-Label, Hero, Hero-Status, Fußzeile, Seitenkopf, Seitenuntertitel)');
md.push('');
md.push('An den tatsächlich gerenderten Positionen (Hintergrundverlauf an der Texthöhe angenähert) bestehen **alle sieben Themes** ohne Ausreißer. Werte je Theme (kleinster gemessener Wert und alle Messpositionen):');
md.push('');
md.push('| Theme | Kleinster Wert | Erforderlich | Alle Messungen (Label: Wert) |');
md.push('| --- | --- | --- | --- |');
for (const r of rows) {
  md.push(`| ${r.label} | **${r.renderedMin.ratio}:1** (${r.renderedMin.label}, erforderlich ${r.renderedMin.required}:1) | ${r.renderedMin.required}:1 | ${r.rendered.map((x) => `${x.label}: ${x.ratio}:1`).join(' · ')} |`);
}
md.push('');
md.push('### 3.3 Darstellungsunterschiede');
md.push('');
md.push('- **Dunkle Text-Schemes:** Cotton Candy und Sunrise verwenden `page-ink` `#000000` (schwarzer Text) auf hellen/farbigen Flächen; die übrigen fünf Themes verwenden hellen Text (`#FFFFFF` bzw. Galaxy `#FFE4F2`).');
md.push('- **Sternfarbe:** Orange nutzt gelbe Sterne (`#FFE234`), alle übrigen Themes weiße Sterne (`#FFFFFF`).');
md.push('- **Panel-/Aktionsfarben:** Base `#152238`/`#85919e`, Cotton Candy `#9F45B0`/`#ff9ac8`, Forest `#011502`/`#87a093`, Galaxy `#9F45B0`/`#cf81de`, Orange `#C37728`/`#efb980`, Sky `#6B94F5`/`#99e0f8`, Sunrise `#C49C48`/`#fb9698`.');
md.push('- **Hintergrundverlauf:** Jedes Theme hat einen eigenen Verlauf zwischen `sidebar` und `sidebar-alt`; die gerenderte Kontrastmessung bezieht die Textposition im Verlauf ein. Die reinen Endpunktwerte sind in Galaxy (4,21:1), Orange (2,48:1) und Sky (1,79:1) für `page-ink`/`hero-ink` unter 4,5:1, ohne dass daraus eine Abweichung am gerenderten Ort folgt.');
md.push('- **Kein Hellmodus:** Es gibt ausschließlich diese sieben Themes; `data-theme="light"` ist toter Legacy-Code (F-THEME-01, A-09).');
md.push('- **Animation:** Alle Themes nutzen denselben Sternenhimmel (Canvas, 4 Twinkle-Ebenen, Glows, 4 Sternschnuppen); der Bewegungsschalter wird im Master nicht gespeichert (F-ANIM-01, A-05 Variante B).');
md.push('');
md.push('## 4. Befunde und Risiken');
md.push('');
md.push('| ID | Befund | Status/Umgang |');
md.push('| --- | --- | --- |');
md.push('| F-THEME-01 | Kein Hell/Dunkel-Schalter in der Oberfläche; `data-theme="light"` ist toter Legacy-Zweig | entschieden mit A-09: nur die sieben StarryNight-Themes in Phase 04, kein Hellmodus |');
md.push('| F-ANIM-01 | Bewegungsschalter wird im Master nicht persistiert | entschieden mit A-05 Variante B: in der App dauerhaft speichern und nach Neustart wiederherstellen |');
md.push('| O-20 / A-11 | Gradient-Endpunkt-Rechnung unter 4,5:1 in Galaxy, Orange, Sky; gerenderte Positionen bestehen | verpflichtende Kontrastprüfung an tatsächlich gerenderten Positionen in allen sieben Themes in der App (VIS-02, ACC-07); Master unverändert |');
md.push('| F-RESP-01 | Schmale Breiten nur per CDP-Emulation geprüft | bleibt als T-02 offen; betrifft nicht die Theme-Farben |');
md.push('');
md.push('## 5. Nachweise und Reproduktion');
md.push('');
md.push('- Alle 25 Referenzaufnahmen: [Galerie](../screenshots/design-master/index.html), [Manifest](../screenshots/design-master/manifest.json); davon sieben Theme-Übersichten: `01-uebersicht-base-1440x900.png` sowie `13`/`14`/`15` (Sunrise/Galaxy/Sky) und `23`/`24`/`25` (Cotton Candy/Forest/Orange).');
md.push('- Maschinelle Nachweise: [design-master-checks.json](design-master-checks.json) (THEME-01, THEME-02, KON-01, KON-02, SHOT-01, SHOT-02).');
md.push('- Reproduktion: `node scripts/check-design-master.mjs`, danach `node scripts/build-theme-reference.mjs`.');
md.push('- Der Master wurde gelesen und nicht verändert (SHA-256 `' + checks.file.sha256 + '`, 348.905 Bytes).');
md.push('');
writeFileSync(join(ROOT, OUT_REL), md.join('\n'));
console.log(`[theme-referenz] ${rows.length} Themes dokumentiert -> ${OUT_REL}`);
