import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  TOKENS,
  SCHEME_NAMES,
  SPICE_TOKEN_KEYS,
  FHCC_TOKEN_KEYS,
  MASTER_SHA256,
  isSchemeName,
  getSchemeCssVariables,
  getSchemeValues,
  buildSchemeCssBlock,
  getTypographyFontFaceCss,
} from '../src/index.js';

const ROOT = resolve(import.meta.dirname, '../../..');
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const masterPath = join(ROOT, MASTER_REL);
const masterBytes = readFileSync(masterPath);
const masterText = masterBytes.toString('utf8');
const masterLines = masterText.split('\n');
const sha256 = (buf: Buffer) => createHash('sha256').update(buf).digest('hex');
const pkgText = (rel: string) => readFileSync(join(ROOT, 'packages/design-tokens', rel), 'utf8');

function jsObject(name: string): Record<string, Record<string, string>> {
  const line = masterLines.find((l) => l.startsWith(`const ${name}=`));
  if (!line) throw new Error(`Objekt fehlt: ${name}`);
  return JSON.parse(line.slice(line.indexOf('{'), line.lastIndexOf('}') + 1));
}

describe('P04-02 Design-Tokens – Quelle und Schemes', () => {
  it('liest den unveränderten Design-Master (SHA-256, Größe)', () => {
    expect(TOKENS.source.sha256).toBe(MASTER_SHA256);
    expect(sha256(masterBytes)).toBe(MASTER_SHA256);
    expect(masterBytes.length).toBe(348905);
    expect(TOKENS.source.master).toBe(MASTER_REL);
  });

  it('enthält alle sieben StarryNight-Schemes mit 23 --spice-* und 29 --fh-* exakt wie im Master', () => {
    const masterSpice = jsObject('STARRY_SCHEMES');
    const masterFh = jsObject('FHCC_THEME_TOKENS');
    expect(TOKENS.schemes.names).toEqual(['Base', 'Cotton-candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise']);
    expect(SCHEME_NAMES).toEqual(TOKENS.schemes.names);
    expect(SPICE_TOKEN_KEYS).toHaveLength(23);
    expect(FHCC_TOKEN_KEYS).toHaveLength(29);
    expect(TOKENS.schemes.crossCheck.jsCssEqual).toBe(true);
    expect(TOKENS.schemes.crossCheck.mismatches).toEqual([]);
    for (const name of SCHEME_NAMES) {
      expect(TOKENS.schemes.spice[name]).toEqual(masterSpice[name]);
      expect(TOKENS.schemes.fh[name]).toEqual(masterFh[name]);
      const vars = TOKENS.schemes.cssVariables[name];
      expect(Object.keys(vars)).toHaveLength(52);
      for (const key of SPICE_TOKEN_KEYS) expect(vars[`--spice-${key}`]).toBe(masterSpice[name][key]);
      for (const key of FHCC_TOKEN_KEYS) expect(vars[`--fh-${key}`]).toBe(masterFh[name][key]);
    }
  });

  it('prüft die CSS-Scheme-Regeln im Master gegen die extrahierten Werte (0 Toleranz)', () => {
    for (const name of SCHEME_NAMES) {
      const ruleLine = name === 'Base'
        ? masterLines.find((l) => l.startsWith(':root{--spice-star:'))
        : masterLines.find((l) => l.startsWith(`html:has(#theme option[value="${name}"]:checked){`));
      expect(ruleLine, `CSS-Regel für ${name}`).toBeTruthy();
      for (const [key, value] of Object.entries(TOKENS.schemes.cssVariables[name])) {
        expect(ruleLine).toContain(`${key}:${value}`);
      }
    }
  });

  it('enthält transparente CSV-freie Hilfsfunktionen mit korrekten Werten', () => {
    expect(isSchemeName('Orange')).toBe(true);
    expect(isSchemeName('Light')).toBe(false);
    const vars = getSchemeCssVariables('Forest');
    expect(Object.keys(vars)).toHaveLength(52);
    expect(vars['--spice-sidebar']).toBe('#14442B');
    const values = getSchemeValues('Cotton-candy');
    expect(Object.keys(values.spice)).toHaveLength(23);
    expect(Object.keys(values.fh)).toHaveLength(29);
    const block = buildSchemeCssBlock('Sky');
    expect(block).toContain('[data-fh-scheme="Sky"] {');
    expect(block).toContain('--spice-sidebar: #62CFF4;');
    expect(getTypographyFontFaceCss()).toHaveLength(2);
  });
});

describe('P04-02 Design-Tokens – Schriften und Lizenzen', () => {
  it('extrahiert DM Sans Regular und Bold bytegenau aus den Master-Base64-Blöcken', () => {
    const base64 = [...masterText.matchAll(/data:font\/ttf;base64,([A-Za-z0-9+/=]+)/g)].map((m) => Buffer.from(m[1], 'base64'));
    expect(base64).toHaveLength(2);
    const faces = TOKENS.typography.fontFaces;
    expect(faces).toHaveLength(2);
    expect(faces.map((f) => f.weight)).toEqual(['400', '700 900']);
    expect(faces.map((f) => f.family)).toEqual(['DM', 'DM']);
    for (let i = 0; i < faces.length; i++) {
      const abs = join(ROOT, faces[i].file);
      expect(existsSync(abs)).toBe(true);
      const buf = readFileSync(abs);
      expect(buf.length).toBe(faces[i].bytes);
      expect(sha256(buf)).toBe(faces[i].sha256);
      expect(Buffer.compare(buf, base64[i])).toBe(0);
      expect(buf.toString('latin1').replace(/\0/g, '')).toContain('SIL Open Font License, Version 1.1');
      expect(faces[i].license).toBe('SIL Open Font License 1.1');
      expect(faces[i].copyright).toContain('DM Sans Project Authors');
    }
    expect(TOKENS.typography.fontFamily.value).toBe('DM,system-ui,sans-serif');
    expect(TOKENS.typography.fontFamily.line).toBe(39);
  });

  it('führt vollständige Drittpartei-Lizenzhinweise (MIT, Shooting Star, OFL 1.1)', () => {
    const notices = pkgText('THIRD-PARTY-NOTICES.md');
    const header = masterText.slice(0, masterText.indexOf('-->') + 3);
    for (const notice of [
      'StarryNight by b-chen00 and laignelet16',
      'Copyright (c) 2019 morpheusthewhite',
      'Pure CSS Shooting Star Animation Effect Copyright (c) 2021 by Delroy Prithvi',
      'MIT License',
      'SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007',
      'Copyright 2014 The DM Sans Project Authors',
      'TERMINATION',
      'DISCLAIMER',
    ]) {
      expect(notices, notice).toContain(notice);
    }
    expect(header).toContain('StarryNight by b-chen00');
    expect(header).toContain('Delroy Prithvi');
  });
});

describe('P04-02 Design-Tokens – Kategorien, Quellen und Matrix', () => {
  it('extrahiert Farben, Abstände, Radien, Schatten, Typografie, Fokus und Bewegung', () => {
    expect(TOKENS.baseTokens.length).toBeGreaterThan(10);
    expect(TOKENS.baseTokens.find((t) => t.name === '--sky-grad')?.value).toContain('linear-gradient(180deg,var(--spice-sidebar-alt)');
    expect(TOKENS.baseTokens.find((t) => t.name === '--ease')?.value).toBe('cubic-bezier(.2,.72,.24,1)');
    expect(TOKENS.spacing.scale.length).toBeGreaterThan(20);
    expect(TOKENS.spacing.scale.some((s) => s.value === '8px')).toBe(true);
    expect(TOKENS.radii.some((r) => r.value === '22px')).toBe(true);
    expect(TOKENS.radii.some((r) => r.value === '50%')).toBe(true);
    expect(TOKENS.baseTokens.find((t) => t.name === '--shadow')?.value).toBe('0 12px 35px #00000029');
    expect(TOKENS.shadows.some((s) => s.value === 'var(--shadow)')).toBe(true);
    expect(TOKENS.shadows.some((s) => s.value.includes('0 10px 25px #0003'))).toBe(true);
    expect(TOKENS.typography.sizes.some((s) => s.value === '15px')).toBe(true);
    expect(TOKENS.typography.weights.some((s) => s.value === '900')).toBe(true);
    expect(TOKENS.typography.lineHeights.some((s) => s.value === '1.45')).toBe(true);
    expect(TOKENS.focus.some((f) => f.selector.includes(':focus-visible'))).toBe(true);
    expect(TOKENS.motion.transitions.length).toBeGreaterThan(0);
    expect(TOKENS.motion.animations.length).toBeGreaterThan(0);
    expect(TOKENS.motion.keyframes.some((k) => k.name === 'twinkle1')).toBe(true);
    expect(TOKENS.motion.durations.some((d) => d.ms === 5000)).toBe(true);
    expect(TOKENS.motion.jsParameters.length).toBe(9);
    expect(TOKENS.motion.reducedMotion.length).toBeGreaterThan(0);
    expect(TOKENS.colorLiterals.length).toBeGreaterThan(0);
    // Kontextabhängiges Master-Token --fh-label-scrim (L482–L494) und responsive --rail (L37/L46/L47)
    const scrim = TOKENS.contextualTokens.find((t) => t.name === '--fh-label-scrim');
    expect(scrim?.default.value).toBe('transparent');
    expect(scrim?.default.line).toBe(482);
    expect(scrim?.overrides).toHaveLength(1);
    expect(scrim?.overrides[0].schemes).toEqual(['Galaxy', 'Orange', 'Sky']);
    expect(scrim?.overrides[0].value).toBe('rgb(0 0 0 / 58%)');
    expect(scrim?.overrides[0].line).toBe(484);
    expect(scrim?.usage[0].line).toBe(494);
    expect(scrim?.usage[0].value).toBe('var(--fh-label-scrim)');
    expect(scrim?.usage[0].selectors).toBe(8);
    expect(scrim?.usageCount).toBe(1);
    expect(TOKENS.colorLiterals.some((c) => c.value === 'rgb(0 0 0 / 58%)' && c.lines.includes(484))).toBe(true);
    const rail = TOKENS.responsiveBaseTokens.find((t) => t.name === '--rail');
    expect(rail?.baseValue).toBe('250px');
    expect(rail?.variants.map((v) => [v.context, v.value])).toEqual([
      ['@media(min-width:1650px)', '278px'],
      ['@media(max-width:1150px)', '212px'],
    ]);
  });

  it('alle Token-IDs sind eindeutig und alle Quellzeilen liegen im Master', () => {
    const ids = [
      ...TOKENS.baseTokens.map((t) => t.id),
      ...TOKENS.responsiveBaseTokens.map((t) => t.id),
      ...TOKENS.contextualTokens.map((t) => t.id),
      ...TOKENS.colorLiterals.map((t) => t.id),
      ...TOKENS.spacing.scale.map((t) => t.id),
      ...TOKENS.spacing.fluid.map((t) => t.id),
      ...TOKENS.radii.map((t) => t.id),
      ...TOKENS.shadows.map((t) => t.id),
      ...TOKENS.effects.map((t) => t.id),
      ...TOKENS.focus.map((t) => t.id),
      ...TOKENS.motion.transitions.map((t) => t.id),
      ...TOKENS.motion.animations.map((t) => t.id),
      ...TOKENS.motion.keyframes.map((t) => t.id),
      ...TOKENS.motion.durations.map((t) => t.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    const maxLine = TOKENS.source.lines;
    for (const t of TOKENS.motion.keyframes) expect(t.line).toBeGreaterThan(0);
    for (const t of TOKENS.focus) {
      expect(t.line).toBeGreaterThan(0);
      expect(t.line).toBeLessThanOrEqual(maxLine);
      expect(masterLines[t.line - 1]).toContain(':focus');
    }
    for (const t of TOKENS.radii) for (const line of t.lines) expect(masterLines[line - 1]).toContain('border-radius');
    for (const t of TOKENS.spacing.scale) for (const line of t.lines) expect(masterLines[line - 1]).toMatch(/padding|gap|margin/);
    for (const t of TOKENS.focus) for (const d of t.declarations) expect(masterLines[d.line - 1]).toContain(d.property);
  });

  it('Token-CSS enthält alle Scheme-Variablen, keine Hellmodus-Altregeln und keine Master-Version', () => {
    const css = pkgText('styles/tokens.css');
    expect(css).toContain('@font-face');
    expect(css).toContain("url('../assets/fonts/DMSans-Regular.ttf')");
    expect(css).toContain("url('../assets/fonts/DMSans-Bold.ttf')");
    for (const name of SCHEME_NAMES) {
      if (name !== 'Base') expect(css).toContain(`[data-fh-scheme="${name}"] {`);
      for (const [key, value] of Object.entries(TOKENS.schemes.cssVariables[name])) {
        expect(css).toContain(`${key}: ${value};`);
      }
    }
    expect(css).toContain('color-scheme: dark;');
    expect(css).toContain('--fh-label-scrim: transparent;');
    expect(css).toContain('[data-fh-scheme="Galaxy"], [data-fh-scheme="Orange"], [data-fh-scheme="Sky"] {\n  --fh-label-scrim: rgb(0 0 0 / 58%);\n}');
    expect(css).toContain('@media(min-width:1650px) {\n  :root {\n    --rail: 278px;');
    expect(css).toContain('@media(max-width:1150px) {\n  :root {\n    --rail: 212px;');
    expect(css).not.toContain('data-theme=light');
    expect(css).not.toContain('4.2.1-test.7');
    expect(TOKENS.excludedLegacy).toHaveLength(2);
    expect(TOKENS.excludedLegacy.every((e) => e.selector.includes('data-theme=light'))).toBe(true);
  });

  it('TOKEN-MATRIX.md führt alle Schemewerte, Basistokens und Quellzeilen', () => {
    const matrix = readFileSync(join(ROOT, 'reports/phase-04/TOKEN-MATRIX.md'), 'utf8');
    expect(matrix).toContain(MASTER_SHA256);
    for (const heading of ['## 2. StarryNight-Farbschemata', '### 2.1', '### 2.2', '## 3. Semantische Basistokens', '### 3.1 Responsive Basistokens', '### 3.2 Kontextabhängige Tokens', '## 4. Typografie', '## 5. Abstände', '## 6. Radien', '## 7. Schatten und Effekte', '## 8. Fokuszustände', '## 9. Bewegung', '## 10. Farb-Literale', '## 11. Ausgeschlossene Altregeln']) {
      expect(matrix).toContain(`\n${heading}`);
    }
    expect(matrix).toContain('`--fh-label-scrim`');
    expect(matrix).toContain('`rgb(0 0 0 / 58%)`');
    expect(matrix).toContain('`--rail`');
    expect(matrix).toContain('`@media(min-width:1650px)`');
    expect(matrix).toContain('`@media(max-width:1150px)`');
    for (const key of SPICE_TOKEN_KEYS) expect(matrix).toContain(`\`--spice-${key}\``);
    for (const key of FHCC_TOKEN_KEYS) expect(matrix).toContain(`\`--fh-${key}\``);
    for (const name of SCHEME_NAMES) expect(matrix).toContain(name);
    for (const t of TOKENS.baseTokens) expect(matrix).toContain(`\`${t.name}\``);
    for (const k of TOKENS.motion.keyframes) expect(matrix).toContain(`\`${k.name}\``);
    expect(matrix).toContain('## 8. Fokuszustände');
    expect(matrix).toContain('## 11. Ausgeschlossene Altregeln');
  });

  it('Prüfnachweis ist vollständig: 15/15 Prüfungen, 7 Schemes, 0 Kontrastfehler, 7 byteidentische Screenshots', () => {
    const report = JSON.parse(readFileSync(join(ROOT, 'reports/phase-04/design-token-checks.json'), 'utf8'));
    expect(report.summary.checksTotal).toBe(15);
    expect(report.summary.checksPassed).toBe(15);
    expect(report.summary.checksFailed).toEqual([]);
    expect(report.summary.schemesChecked).toBe(7);
    expect(report.summary.tokenValuesCompared).toBe(364);
    expect(report.summary.tokenVarMismatches).toBe(0);
    expect(report.summary.contrastFailures).toBe(0);
    expect(report.summary.screenshots).toBe(7);
    expect(report.summary.screenshotsByteIdentical).toBe(7);
    expect(report.checks.map((c: { id: string }) => c.id)).toEqual([
      'TOK-01', 'TOK-02', 'TOK-03', 'TOK-04', 'TOK-05', 'TOK-06', 'TOK-07', 'TOK-08',
      'VIS-TOKEN-01', 'FONT-BROWSER-01', 'KON-TOK-01', 'KON-TOK-02', 'KON-TOK-03', 'VIS-DET-01', 'NET-TOK-01',
    ]);
    for (const shot of report.screenshots) {
      const abs = join(ROOT, shot.file);
      expect(existsSync(abs)).toBe(true);
      expect(sha256(readFileSync(abs))).toBe(shot.sha256);
      expect(shot.byteIdentical).toBe(true);
      expect(shot.width).toBe(1440);
      expect(shot.height).toBe(900);
    }
    expect(report.summary.labelScrimChecks).toBe(7);
    expect(report.summary.labelScrimMismatches).toBe(0);
    expect(report.summary.labelScrimInvalid).toBe(0);
    expect(report.findings.length).toBeGreaterThan(0);
    expect(report.summary.open.some((s: string) => s.includes('VIS-02'))).toBe(true);
    expect(report.summary.open.some((s: string) => s.includes('ACC-07'))).toBe(true);
    const scrimCheck = report.checks.find((c: { id: string }) => c.id === 'TOK-08');
    expect(scrimCheck?.evidence.master.values).toHaveLength(7);
    expect(scrimCheck?.evidence.master.values.every((v: { matchesTokensJson: boolean; error: null }) => v.matchesTokensJson && v.error === null)).toBe(true);
    expect(scrimCheck?.evidence.master.values.find((v: { scheme: string }) => v.scheme === 'Galaxy')?.normalized).toBe('rgba(0,0,0,0.58)');
    const scrimEvidence = report.checks.find((c: { id: string }) => c.id === 'VIS-TOKEN-01')?.evidence.schemes;
    expect(scrimEvidence.every((s: { labelScrim: { normalizedActual: string | null; normalizedExpected: string | null; valid: boolean } }) => s.labelScrim.valid && s.labelScrim.normalizedActual === s.labelScrim.normalizedExpected)).toBe(true);
    expect(scrimEvidence.every((s: { labelScrim: { normalizedActual: string | null } }) => !String(s.labelScrim.normalizedActual).includes('NaN'))).toBe(true);
  });
});
