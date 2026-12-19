#!/usr/bin/env node
/**
 * P04-02 – erzeugt die Token-Vorschau (Vergleichsansicht) aus tokens.json und
 * tokens.css. Die Vorschau ist eine reine Token-Demonstration, keine
 * Komponenten- oder Designabnahme und noch keine App-Ansicht.
 *
 * Ausgabe:
 *   reports/phase-04/token-vorschau/index.html
 *   reports/phase-04/token-vorschau/preview.css
 *
 * Aufruf: node scripts/build-token-preview.mjs [--check]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const tokens = JSON.parse(readFileSync(join(ROOT, 'packages/design-tokens/src/generated/tokens.json'), 'utf8'));
const tokensCss = readFileSync(join(ROOT, 'packages/design-tokens/styles/tokens.css'), 'utf8');
const schemeNames = tokens.schemes.names;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const previewCssBase = tokensCss.replaceAll("url('../assets/fonts/", "url('../../../packages/design-tokens/assets/fonts/");
if (previewCssBase === tokensCss) throw new Error('Font-Pfad in tokens.css nicht gefunden.');

const motionDuration5000 = tokens.motion.durations.find((d) => d.ms === 5000);
const motionDuration150 = tokens.motion.durations.find((d) => d.ms === 150);
const radiusTokens = tokens.radii;
const shadowTokens = tokens.shadows;

const chips = (kind) => {
  const keys = kind === 'spice' ? tokens.schemes.spiceKeys : tokens.schemes.fhKeys;
  return keys
    .map((key) => `<span class="chip" title="--${kind}-${esc(key)}"><i style="background:var(--${kind}-${esc(key)})"></i><code>${esc(key)}</code></span>`)
    .join('');
};
const radiusSamples = ['11px', '22px', '50%']
  .map((value) => {
    const token = radiusTokens.find((t) => t.value === value);
    if (!token) return '';
    return `<span class="radius-demo" style="border-radius:var(${token.cssVariable})">${esc(value)}</span>`;
  })
  .join('');
const shadowSamples = shadowTokens.slice(0, 4).map((token) => `<div class="shadow-demo" style="box-shadow:var(${token.cssVariable})"><code>${token.id}</code><span>${esc(token.value)}</span></div>`).join('');
const typoSizes = tokens.typography.sizes.filter((s) => ['12px', '15px', '20px', '34px'].includes(s.value)).map((s) => `<span style="font-size:var(${s.cssVariable})">${esc(s.value)}</span>`).join(' · ');

const html = `<!doctype html>
<html lang="de" data-fh-scheme="Base">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<title>FHCC 5.0 – P04-02 Token-Vorschau – Base</title>
<link rel="stylesheet" href="preview.css">
</head>
<body>
<div class="sky" aria-hidden="true"></div>
<div class="preview-shell">
  <header class="preview-header">
    <div class="brand"><div><strong>FHCC 5.0</strong><small>DESIGN-TOKENS · P04-02</small></div></div>
    <span class="crumb">Vorschau / Design-Tokens</span>
    <span class="demo">Token-Vorschau · P04-02 · Master ${esc(tokens.source.sha256.slice(0, 8))}</span>
    <label class="theme-control">Scheme
      <select id="theme" aria-label="StarryNight-Scheme wählen">
        ${schemeNames.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}
      </select>
    </label>
  </header>
  <p class="preview-note" role="note">Token-Vorschau (P04-02) – keine Komponenten- oder Designabnahme. Werte unverändert aus dem Design-Master; Einbau in die App erst nach F5.</p>
  <main class="content">
    <div class="focus-sky-row">
      <span>Fokus über dem Himmel (page-ink):</span>
      <span class="focus-demo focus-page" id="focus-page">Fokus Seite</span>
    </div>
    <div class="intro">
      <div class="hero">
        <div>
          <h1>Design-Tokens</h1>
          <p class="status">7 StarryNight-Schemes · DM Sans Regular/Bold · Abstände, Radien, Schatten, Fokus, Bewegung</p>
        </div>
      </div>
      <div class="page-head">
        <div>
          <h1>Token-Übersicht</h1>
          <p>Aktives Scheme: <strong id="current-scheme">Base</strong> · ${tokens.summary.schemeValuesTotal} Farbwerte aus JS und CSS gegengeprüft (0 Abweichungen).</p>
        </div>
      </div>
    </div>

    <div class="grid-main">
      <section class="panel" aria-labelledby="surfaces-title">
        <h2 id="surfaces-title">Oberflächen, Bedienelemente und Kontraste</h2>
        <div class="surface-row">
          <div class="surface" id="surface-panel"><span id="text-on-panel">Panel-Text</span><small id="text-on-panel-muted">Panel gedämpft</small></div>
          <div class="surface" id="surface-row"><span id="text-on-row">Zeilen-Text</span></div>
          <div class="surface" id="surface-raised"><span id="text-on-raised">Erhöhter Text</span></div>
        </div>
        <div class="controls-row">
          <span class="btn btn-primary" id="sample-action"><span id="text-action">Aktion</span></span>
          <span class="btn btn-primary" id="sample-action-hover"><span id="text-action-hover">Aktion Hover</span></span>
          <span class="btn btn-primary" id="sample-action-pressed"><span id="text-action-pressed">Aktion Gedrückt</span></span>
          <span class="btn btn-secondary" id="sample-action-soft"><span id="text-action-soft">Sekundär</span></span>
          <span class="pill" id="sample-pill-green"><span id="text-pill-green">Status OK</span></span>
        </div>
        <div class="focus-row">
          <span class="focus-demo focus-action" id="focus-action">Fokus Aktion</span>
          <button type="button" class="focus-button">Fokussierbare Probe</button>
        </div>
        <p class="panel-hint">Gerenderte Token-Paare für die Kontrastprüfung (A-11, VIS-02-Teilnachweis). Die endgültigen Komponenten entstehen erst ab P04-04/F5.</p>
      </section>

      <section class="panel" aria-labelledby="scheme-title">
        <h2 id="scheme-title">StarryNight-Farbschemata (52 Tokens je Scheme)</h2>
        <h3>Spice (23)</h3>
        <div class="chips" id="spice-chips">${chips('spice')}</div>
        <h3>FHCC v2 (29)</h3>
        <div class="chips" id="fh-chips">${chips('fh')}</div>
        <p class="token-line">Kontext-Token <code>--fh-label-scrim</code>: <span id="label-scrim-value">transparent</span> (Galaxy/Orange/Sky: <code>rgb(0 0 0 / 58%)</code>)</p>
      </section>
    </div>

    <div class="grid-secondary">
      <section class="panel" aria-labelledby="typo-title">
        <h2 id="typo-title">Typografie</h2>
        <p class="font-specimen"><strong>DM Sans</strong> <span>Regular 400</span> <b>Bold 700–900</b></p>
        <p class="font-proof">Fallen Heaven Control Center 5.0 – Schriftprobe 0123456789</p>
        <p class="token-line">Größen: ${typoSizes}</p>
        <p class="token-line">${tokens.typography.sizes.length} Größen · ${tokens.typography.weights.length} Gewichte · ${tokens.typography.lineHeights.length} Zeilenhöhen · ${tokens.typography.letterSpacings.length} Laufweiten</p>
        <p class="token-line">Lizenz: SIL Open Font License 1.1 · siehe THIRD-PARTY-NOTICES.md</p>
      </section>
      <section class="panel" aria-labelledby="shape-title">
        <h2 id="shape-title">Radien und Schatten</h2>
        <div class="radius-row">${radiusSamples}</div>
        <div class="shadows">${shadowSamples}</div>
        <p class="token-line">${radiusTokens.length} Radien · ${shadowTokens.length} Schatten · ${tokens.effects.length} Effekte</p>
      </section>
      <section class="panel" aria-labelledby="motion-title">
        <h2 id="motion-title">Fokus und Bewegung</h2>
        <p class="token-line">Fokus: ${tokens.focus.length} Regeln · Outline 2px/3px · Offset 2px/3px · Farben action-outline / page-ink</p>
        <p class="token-line">Übergänge: ${tokens.motion.transitions.length} · Animationen: ${tokens.motion.animations.length} · Keyframes: ${tokens.motion.keyframes.length}</p>
        <p class="token-line">Dauern: ${tokens.motion.durations.length} Tokens (${motionDuration150 ? motionDuration150.value : '150ms'} bis ${motionDuration5000 ? motionDuration5000.value : '5000ms'}) · Easing: ${tokens.motion.easings.map((e) => e.value).join(', ')}</p>
        <div class="motion-track" aria-hidden="true"><span class="motion-sample"></span></div>
        <p class="token-line">Beispielanimation mit Token-Dauer ${motionDuration5000 ? motionDuration5000.value : '5000ms'}; Übergangsprobe ${motionDuration150 ? motionDuration150.value : '150ms'}; reduzierte Bewegung wird beachtet.</p>
      </section>
    </div>
    <p class="doc-link">Vollständige Matrix mit Quellzeilen: <a href="../TOKEN-MATRIX.md">TOKEN-MATRIX.md</a> · Prüfbericht: <a href="../P04-02-PRUEFBERICHT.md">P04-02-PRUEFBERICHT.md</a> · Vergleich: <a href="../../screenshots/design-tokens/index.html">Token-Screenshots</a></p>
  </main>
  <footer class="preview-footer footer">
    <span>FHCC 5.0 · P04-02 Token-Vorschau · Master unverändert</span>
    <span>Keine produktive Nutzung · keine Discord-Verbindung · keine Designfreigabe</span>
  </footer>
</div>
<script>
(() => {
  const names = ${JSON.stringify(schemeNames)};
  const select = document.getElementById('theme');
  const current = document.getElementById('current-scheme');
  const scrimValue = document.getElementById('label-scrim-value');
  function apply(name) {
    if (!names.includes(name)) name = 'Base';
    document.documentElement.dataset.fhScheme = name;
    if (select) select.value = name;
    if (current) current.textContent = name;
    if (scrimValue) scrimValue.textContent = getComputedStyle(document.documentElement).getPropertyValue('--fh-label-scrim').trim();
    document.title = 'FHCC 5.0 – P04-02 Token-Vorschau – ' + name;
  }
  if (select) select.addEventListener('change', () => apply(select.value));
  const initial = new URLSearchParams(location.search).get('scheme') || 'Base';
  apply(initial);
  window.__FHCC_TOKENS_PREVIEW__ = { scheme: () => document.documentElement.dataset.fhScheme, apply, names };
})();
</script>
</body>
</html>
`;

const previewCss = `${previewCssBase}
/* ---------------------------------------------------------------------------
 * Token-Vorschau P04-02 – reine Demonstrationsansicht, keine Komponentenabnahme.
 * Alle sichtbaren Werte verwenden Tokens aus tokens.css.
 * ------------------------------------------------------------------------- */
* { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body {
  background: var(--spice-main);
  color: var(--fh-page-ink);
  font-family: var(--fh5-font-family);
  font-size: 15px;
  line-height: 1.45;
}
.sky { position: fixed; inset: 0; z-index: -1; background: var(--sky-grad); }
.preview-shell { min-height: 100vh; display: flex; flex-direction: column; }
.preview-header { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; padding: 6px clamp(18px, 3vw, 48px) 4px; }
/* Master L486–L494: Scrim nur unter exponierten Labels in Galaxy/Orange/Sky; im Preview nachgebildet. */
:is([data-fh-scheme="Galaxy"],[data-fh-scheme="Orange"],[data-fh-scheme="Sky"]) :is(.brand, .crumb, .demo, .hero > div, .page-head > div) { background: var(--fh-label-scrim); border-radius: 12px; padding: 8px 10px; }
.brand { display: flex; align-items: center; gap: 12px; }
.brand strong { font-size: 20px; letter-spacing: -.05em; line-height: 1; font-weight: 800; display: block; }
.brand small { font-size: 9px; letter-spacing: .16em; margin-top: 4px; display: block; }
.crumb { font-size: 13px; }
.demo { font-size: 12px; margin-left: auto; }
.theme-control { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 700; }
#theme { appearance: auto; background: var(--fh-action-soft); color: var(--fh-action-soft-ink); border: 1px solid var(--fh-action-outline); border-radius: 11px; padding: 8px 10px; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
#theme:focus-visible { outline: 2px solid var(--fh-page-ink); outline-offset: 3px; }
.preview-note { margin: 0 clamp(18px, 3vw, 48px); padding: 4px 12px; background: var(--fh-panel); color: var(--fh-on-panel); border: 1px solid var(--fh-border); border-radius: 12px; font-size: 12px; }
.content { flex: 1; width: 100%; max-width: 1500px; margin: 0 auto; padding: 6px clamp(18px, 3vw, 48px) 4px; display: flex; flex-direction: column; gap: 6px; }
.intro { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.hero { padding: 0; color: var(--fh-hero-ink); }
.hero h1 { margin: 0; font-size: clamp(35px, 4.2vw, 64px); line-height: 1.04; font-weight: 900; letter-spacing: -.06em; }
.hero .status { color: var(--fh-hero-muted); font-size: 14px; font-weight: 700; margin: 8px 0 0; }
.page-head { padding-top: 0; }
.page-head h1 { margin: 0; font-size: 34px; line-height: 1.12; font-weight: 900; color: var(--fh-page-ink); }
.page-head p { margin: 6px 0 0; color: var(--fh-page-muted); font-size: 13px; }
.grid-main { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, .92fr); gap: 12px; }
.grid-secondary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.panel { background: var(--fh-panel); color: var(--fh-on-panel); border: 1px solid var(--fh-border); border-radius: 22px; padding: 12px 14px; }
.panel h2 { margin: 0 0 9px; font-size: 16px; font-weight: 800; }
.panel h3 { margin: 8px 0 5px; font-size: 11px; text-transform: uppercase; letter-spacing: .12em; font-weight: 700; color: var(--fh-on-panel-muted); }
.surface-row { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 8px; }
.surface { border: 1px solid var(--fh-border); border-radius: 12px; padding: 8px 10px; font-size: 12px; display: flex; flex-direction: column; gap: 2px; }
.surface small { font-size: 11px; }
#surface-panel { background: var(--fh-panel); }
#text-on-panel { color: var(--fh-on-panel); }
#text-on-panel-muted { color: var(--fh-on-panel-muted); }
#surface-row { background: var(--fh-row); }
#text-on-row { color: var(--fh-on-panel); }
#surface-raised { background: var(--fh-raised); }
#text-on-raised { color: var(--fh-on-panel); }
.controls-row { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; align-items: center; }
.btn { display: inline-flex; align-items: center; justify-content: center; border-radius: 12px; padding: 7px 11px; font-size: 12px; font-weight: 700; }
.btn-primary { background: var(--fh-action); color: var(--fh-action-ink); }
#sample-action-hover { background: var(--fh-action-hover); color: var(--fh-action-hover-ink); }
#sample-action-pressed { background: var(--fh-action-pressed); color: var(--fh-action-pressed-ink); }
.btn-secondary { background: var(--fh-action-soft); color: var(--fh-action-soft-ink); border: 1px solid var(--fh-border); }
#text-action { color: var(--fh-action-ink); }
#text-action-hover { color: var(--fh-action-hover-ink); }
#text-action-pressed { color: var(--fh-action-pressed-ink); }
#text-action-soft { color: var(--fh-action-soft-ink); }
.pill { display: inline-flex; align-items: center; border-radius: 999px; padding: 4px 10px; font-size: 12px; font-weight: 700; background: var(--fh-panel-green-bg); }
#text-pill-green { color: var(--fh-panel-green); }
.focus-sky-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; font-size: 12px; color: var(--fh-page-muted); }
.focus-row { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; margin-top: 12px; }
.focus-demo { display: inline-flex; align-items: center; background: var(--fh-action-soft); color: var(--fh-action-soft-ink); border-radius: 11px; padding: 7px 11px; font-size: 12px; font-weight: 700; outline: 2px solid var(--fh-action-outline); outline-offset: 3px; }
.focus-page { background: transparent; color: var(--fh-page-ink); outline-color: var(--fh-page-ink); }
.focus-button { font: inherit; font-size: 12px; font-weight: 700; color: var(--fh-on-panel); background: var(--fh-row); border: 1px solid var(--fh-border); border-radius: 11px; padding: 7px 11px; }
.focus-button:focus-visible { outline: 2px solid var(--fh-action-outline); outline-offset: 3px; }
.panel-hint { margin: 10px 0 0; color: var(--fh-on-panel-muted); font-size: 11px; }
.chips { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px 7px; }
.chip { display: flex; align-items: center; gap: 4px; min-width: 0; font-size: 10px; line-height: 1.25; color: var(--fh-on-panel); }
.chip i { width: 10px; height: 10px; flex: none; border-radius: 3px; border: 1px solid var(--fh-border-hover); }
.chip code { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: Consolas, "Cascadia Mono", monospace; }
.font-specimen { margin: 0; font-size: 18px; display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }
.font-specimen span { font-weight: 400; font-size: 13px; color: var(--fh-on-panel-muted); }
.font-specimen b { font-weight: 700; font-size: 13px; }
.font-proof { margin: 8px 0; font-size: 17px; line-height: 1.3; }
.token-line { margin: 5px 0 0; font-size: 11px; color: var(--fh-on-panel-muted); }
.radius-row { display: flex; gap: 8px; align-items: center; margin-bottom: 9px; }
.radius-demo { display: inline-flex; align-items: center; justify-content: center; width: 58px; height: 38px; background: var(--fh-row); border: 1px solid var(--fh-border); color: var(--fh-on-panel); font-size: 11px; }
.shadows { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.shadow-demo { border-radius: 10px; background: var(--fh-row); padding: 7px 8px; display: flex; flex-direction: column; gap: 2px; font-size: 10px; min-width: 0; }
.shadow-demo code { color: var(--fh-on-panel); font-size: 10px; }
.shadow-demo span { color: var(--fh-on-panel-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.motion-track { margin: 11px 0 5px; height: 12px; border-radius: 999px; background: var(--fh-row); overflow: hidden; }
.motion-sample { display: block; height: 100%; width: 40%; border-radius: 999px; background: var(--spice-star); animation: preview-twinkle ${motionDuration5000 ? `var(${motionDuration5000.cssVariable})` : '5s'} linear infinite; animation-delay: -1.25s; animation-play-state: paused; }
.motion-track:hover .motion-sample { animation-play-state: running; }
@keyframes preview-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
/* AUD-02: deterministischer Testmodus (nur Prüflauf, nicht im regulären Aufruf). */
html[data-deterministic="1"] *, html[data-deterministic="1"] *::before, html[data-deterministic="1"] *::after { transition: none !important; animation: none !important; }
.preview-footer { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 6px clamp(18px, 3vw, 48px); font-size: 12px; color: var(--fh-footer-ink); }
.doc-link { margin: 0; font-size: 11px; color: var(--fh-page-muted); }
.doc-link a { color: var(--fh-page-ink); }
@media (max-width: 1150px) {
  .grid-main, .grid-secondary, .intro { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; }
  .motion-sample { animation: none !important; opacity: .5; }
}
`;

const files = new Map([
  ['reports/phase-04/token-vorschau/index.html', html],
  ['reports/phase-04/token-vorschau/preview.css', previewCss],
]);
const drift = [];
for (const [rel, content] of files) {
  const abs = join(ROOT, rel);
  const desired = Buffer.from(content, 'utf8');
  const current = existsSync(abs) ? readFileSync(abs) : null;
  if (current && Buffer.compare(current, desired) === 0) continue;
  if (CHECK) { drift.push(rel); continue; }
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, desired);
}
if (CHECK) {
  if (drift.length) {
    console.error(`[token-preview] Veraltete oder fehlende Dateien: ${drift.join(', ')}. Bitte node scripts/build-token-preview.mjs ausführen.`);
    process.exit(1);
  }
  console.log('[token-preview] OK – Vorschau stimmt mit den Tokens überein.');
} else {
  console.log(`[token-preview] erzeugt: ${[...files.keys()].join(', ')} (${previewCss.length} B CSS, ${html.length} B HTML)`);
}
