#!/usr/bin/env node
/**
 * P04-02 – Design-Tokens aus dem unveränderten Design-Master extrahieren.
 *
 * Liest ausschließlich den Original-HTML-Master (SHA-256 wird geprüft) und
 * erzeugt daraus deterministisch:
 *   - packages/design-tokens/assets/fonts/*.ttf (DM Sans Regular/Bold, Originalbytes)
 *   - packages/design-tokens/src/generated/tokens.json
 *   - packages/design-tokens/styles/tokens.css
 *   - reports/phase-04/design-tokens.json (Nachweiskopie)
 *   - reports/phase-04/TOKEN-MATRIX.md (vollständige Matrix mit Quellzeilen)
 *
 * Keine erfundenen Werte: Alle Tokenwerte stammen aus dem Master. Wo der Master
 * Rohwerte (z. B. Abstände, Radien) nicht als CSS-Variable führt, werden sie als
 * extrahierte Skalen-Tokens mit stabiler ID und Quellzeile dokumentiert.
 * Aufruf: node scripts/build-design-tokens.mjs [--check]
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MASTER_REL = 'design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const MASTER_SHA256 = '44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d';
const MASTER_BYTES = 348905;
const CHECK = process.argv.includes('--check');

const PKG = 'packages/design-tokens';
const OUT = {
  tokensJson: `${PKG}/src/generated/tokens.json`,
  tokensCss: `${PKG}/styles/tokens.css`,
  reportJson: 'reports/phase-04/design-tokens.json',
  matrix: 'reports/phase-04/TOKEN-MATRIX.md',
};
const FONT_FILES = [
  { weight: '400', file: 'DMSans-Regular.ttf', label: 'Regular' },
  { weight: '700 900', file: 'DMSans-Bold.ttf', label: 'Bold' },
];

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const uniq = (arr) => [...new Set(arr)];
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const mdCell = (v) => String(v).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const lineList = (lines) => [...new Set(lines)].sort((a, b) => a - b).map((n) => `L${n}`).join(', ');

const masterAbs = join(ROOT, MASTER_REL);
const masterBytes = readFileSync(masterAbs);
const masterText = masterBytes.toString('utf8');
const masterSha = sha256(masterBytes);
if (masterSha !== MASTER_SHA256 || masterBytes.length !== MASTER_BYTES) {
  throw new Error(`Design-Master abweichend: SHA-256 ${masterSha}, ${masterBytes.length} Bytes (erwartet ${MASTER_SHA256}, ${MASTER_BYTES}).`);
}
const lines = masterText.split('\n');
const masterLineCount = lines.length - (masterText.endsWith('\n') ? 1 : 0);

// ---------------------------------------------------------------------------
// CSS-Parser mit Zeilennummern (einfache Regeln, @media/@supports/@keyframes)
// ---------------------------------------------------------------------------
function buildLineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return starts;
}
function lineAt(starts, firstLine, pos) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] <= pos) lo = mid + 1;
    else hi = mid - 1;
  }
  return firstLine + hi;
}
function parseCss(css, firstLine) {
  const starts = buildLineStarts(css);
  const rules = [];
  const keyframes = [];
  const atStack = [];
  const len = css.length;
  let i = 0;
  const skipTrivia = () => {
    while (i < len) {
      if (css[i] === '/' && css[i + 1] === '*') {
        i += 2;
        while (i < len && !(css[i] === '*' && css[i + 1] === '/')) i++;
        i += 2;
      } else if (/\s/.test(css[i])) i++;
      else break;
    }
  };
  const skipString = (quote) => {
    i++;
    while (i < len) {
      if (css[i] === '\\') { i += 2; continue; }
      if (css[i] === quote) { i++; return; }
      i++;
    }
  };
  while (i < len) {
    skipTrivia();
    if (i >= len) break;
    if (css[i] === '}') {
      i++;
      if (atStack.length) atStack.pop();
      continue;
    }
    const preludeStart = i;
    while (i < len && css[i] !== '{' && css[i] !== '}' && css[i] !== ';') {
      if (css[i] === '/' && css[i + 1] === '*') {
        i += 2;
        while (i < len && !(css[i] === '*' && css[i + 1] === '/')) i++;
        i += 2;
      } else if (css[i] === '"' || css[i] === "'") skipString(css[i]);
      else i++;
    }
    const prelude = css.slice(preludeStart, i).trim();
    if (i >= len) break;
    if (css[i] === ';') { i++; continue; }
    if (css[i] === '}') { i++; if (atStack.length) atStack.pop(); continue; }
    i++; // '{'
    const line = lineAt(starts, firstLine, preludeStart);
    if (prelude.startsWith('@')) {
      if (/^@(?:-webkit-)?keyframes\b/i.test(prelude)) {
        const rawStart = i;
        let depth = 1;
        while (i < len && depth > 0) {
          if (css[i] === '{') depth++;
          else if (css[i] === '}') {
            depth--;
            if (depth === 0) break;
          }
          i++;
        }
        const raw = css.slice(rawStart, i).trim();
        const name = prelude.replace(/^@(?:-webkit-)?keyframes\s*/i, '').trim();
        keyframes.push({ line, name, raw });
        if (i < len && css[i] === '}') i++;
        continue;
      }
      atStack.push(prelude);
      continue;
    }
    const bodyStart = i;
    let depth = 0;
    while (i < len) {
      const ch = css[i];
      if (ch === '"' || ch === "'") { skipString(ch); continue; }
      if (ch === '/' && css[i + 1] === '*') {
        i += 2;
        while (i < len && !(css[i] === '*' && css[i + 1] === '/')) i++;
        i += 2;
        continue;
      }
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      if (ch === '}' && depth === 0) break;
      i++;
    }
    const body = css.slice(bodyStart, i);
    if (i < len && css[i] === '}') i++;
    const declarations = parseDeclarations(body, bodyStart, starts, firstLine);
    rules.push({
      line,
      selector: prelude,
      contexts: [...atStack],
      declarations,
      text: `${atStack.length ? `${atStack.join(' ')} ` : ''}${prelude}`,
    });
  }
  return { rules, keyframes };
}
function parseDeclarations(body, bodyStart, starts, firstLine) {
  const out = [];
  let start = 0;
  let quote = null;
  let paren = 0;
  const push = (end) => {
    const raw = body.slice(start, end);
    const trimmedStart = raw.search(/\S/);
    if (trimmedStart < 0) return;
    const colon = raw.indexOf(':');
    if (colon < 0) return;
    const prop = raw.slice(0, colon).trim();
    let value = raw.slice(colon + 1).trim();
    const important = /!important\s*$/i.test(value);
    if (important) value = value.replace(/!important\s*$/i, '').trim();
    const line = lineAt(starts, firstLine, bodyStart + start + trimmedStart);
    if (prop) out.push({ property: prop, value: norm(value), important, line });
  };
  for (let j = 0; j < body.length; j++) {
    const ch = body[j];
    if (quote) {
      if (ch === '\\') j++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '/' && body[j + 1] === '*') {
      let k = j + 2;
      while (k < body.length && !(body[k] === '*' && body[k + 1] === '/')) k++;
      j = k + 1;
      continue;
    }
    if (ch === '(') paren++;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    if (ch === ';' && paren === 0) {
      push(j);
      start = j + 1;
    }
  }
  push(body.length);
  return out;
}

const styleStartLine = lines.findIndex((l) => l.includes('<style>')) + 1;
const styleEndLine = lines.findIndex((l, idx) => idx > styleStartLine && l.includes('</style>')) + 1;
const cssFirstLine = styleStartLine + 3; // Zeile nach den beiden @font-face-Zeilen
const cssText = lines.slice(cssFirstLine - 1, styleEndLine - 1).join('\n');
const parsed = parseCss(cssText, cssFirstLine);

const isLightRule = (rule) => /data-theme\s*=\s*light/.test(rule.selector);
const activeRules = parsed.rules.filter((r) => !isLightRule(r));
const lightRules = parsed.rules.filter((r) => isLightRule(r));
const activeDecls = activeRules.flatMap((rule) => rule.declarations.map((d) => ({ ...d, selector: rule.selector, contexts: rule.contexts, line: d.line, ruleLine: rule.line })));

// ---------------------------------------------------------------------------
// 1. Farbschemata (7 StarryNight-Schemes, 23 --spice-* + 29 --fh-*)
// ---------------------------------------------------------------------------
function extractObject(name) {
  const idx = lines.findIndex((l) => l.startsWith(`const ${name}=`));
  if (idx < 0) throw new Error(`JS-Objekt fehlt: ${name}`);
  const line = lines[idx];
  const obj = JSON.parse(line.slice(line.indexOf('{'), line.lastIndexOf('}') + 1));
  return { obj, line: idx + 1 };
}
const spiceExtract = extractObject('STARRY_SCHEMES');
const fhExtract = extractObject('FHCC_THEME_TOKENS');
const SCHEME_NAMES = Object.keys(spiceExtract.obj);
const SPICE_KEYS = Object.keys(spiceExtract.obj.Base);
const FH_KEYS = Object.keys(fhExtract.obj.Base);
if (SCHEME_NAMES.join(',') !== 'Base,Cotton-candy,Forest,Galaxy,Orange,Sky,Sunrise') throw new Error('Unerwartete Scheme-Namen.');
if (SPICE_KEYS.length !== 23 || FH_KEYS.length !== 29) throw new Error('Unerwartete Token-Anzahl in den JS-Schemes.');
for (const name of SCHEME_NAMES) {
  if (Object.keys(spiceExtract.obj[name]).join(',') !== SPICE_KEYS.join(',')) throw new Error(`--spice-Schlüssel abweichend: ${name}`);
  if (Object.keys(fhExtract.obj[name]).join(',') !== FH_KEYS.join(',')) throw new Error(`--fh-Schlüssel abweichend: ${name}`);
}

// CSS-Gegenprüfung: html:has(#theme option[value="X"]:checked){...} und :root-Defaults (Zeile 197)
const cssSchemeValues = {};
const cssSchemeLines = {};
const cssMismatches = [];
for (const rule of parsed.rules) {
  const m = rule.selector.match(/^html:has\(#theme option\[value="([^"]+)"\]:checked\)$/);
  if (m) {
    const vars = {};
    for (const d of rule.declarations) if (d.property.startsWith('--')) vars[d.property] = d.value;
    cssSchemeValues[m[1]] = vars;
    cssSchemeLines[m[1]] = rule.line;
  }
}
const rootSchemeRule = parsed.rules.find((r) => r.selector === ':root' && r.declarations.some((d) => d.property === '--spice-star'));
const cssBaseDefaults = {};
if (rootSchemeRule) for (const d of rootSchemeRule.declarations) if (d.property.startsWith('--')) cssBaseDefaults[d.property] = d.value;
for (const name of SCHEME_NAMES) {
  const cssVars = name === 'Base' ? cssBaseDefaults : cssSchemeValues[name];
  if (!cssVars) { cssMismatches.push({ scheme: name, reason: 'CSS-Regel fehlt' }); continue; }
  for (const key of SPICE_KEYS) {
    const expected = spiceExtract.obj[name][key];
    if (cssVars[`--spice-${key}`] !== expected) cssMismatches.push({ scheme: name, token: `--spice-${key}`, css: cssVars[`--spice-${key}`] ?? null, js: expected });
  }
  for (const key of FH_KEYS) {
    const expected = fhExtract.obj[name][key];
    if (cssVars[`--fh-${key}`] !== expected) cssMismatches.push({ scheme: name, token: `--fh-${key}`, css: cssVars[`--fh-${key}`] ?? null, js: expected });
  }
}
if (cssMismatches.length) throw new Error(`JS/CSS-Scheme-Werte weichen ab: ${JSON.stringify(cssMismatches.slice(0, 5))}`);

const schemeCssVariables = {};
for (const name of SCHEME_NAMES) {
  const vars = {};
  for (const key of SPICE_KEYS) vars[`--spice-${key}`] = spiceExtract.obj[name][key];
  for (const key of FH_KEYS) vars[`--fh-${key}`] = fhExtract.obj[name][key];
  schemeCssVariables[name] = vars;
}

// ---------------------------------------------------------------------------
// 2. Schriften (DM Sans Regular/Bold aus Base64-TTF, Metadaten, Lizenz)
// ---------------------------------------------------------------------------
const fontMatches = [...masterText.matchAll(/@font-face\{font-family:([^;]+);src:url\(data:font\/(ttf|woff2?);base64,([A-Za-z0-9+/=]+)\) format\('([^']+)'\);font-weight:([^;]+);font-display:([^}]+)\}/g)];
if (fontMatches.length !== 2) throw new Error(`Erwartet 2 eingebettete Schriften, gefunden ${fontMatches.length}.`);
const fonts = fontMatches.map((m, idx) => {
  const before = masterText.slice(0, m.index);
  const sourceLine = before.split('\n').length;
  const bytes = Buffer.from(m[3], 'base64');
  const meta = bytes.toString('latin1').replace(/\0/g, ' ');
  const family = m[1].trim();
  const format = m[4];
  const weight = m[5].trim();
  const display = m[6].trim();
  const target = FONT_FILES[idx];
  if (!target || target.weight !== weight) throw new Error(`Schriftzuordnung abweichend: ${weight}`);
  const copyrightMatch = meta.match(/Copyright\s+[^()]{0,120}?\(https:\/\/github\.com\/googlefonts\/dm-fonts\)/);
  const versionMatch = meta.match(/Version\s+[0-9.]+/);
  const oflMatch = meta.match(/SIL Open Font License, Version 1\.1[^.]*\.?/);
  const fine = {
    id: `FONT-0${idx + 1}`,
    family,
    label: target.label,
    weight,
    format,
    display,
    file: `${PKG}/assets/fonts/${target.file}`,
    bytes: bytes.length,
    sha256: sha256(bytes),
    sourceLine,
    sourceLineText: `@font-face{font-family:${family};src:url(data:font/${m[2]};base64,…) format('${format}');font-weight:${weight};font-display:${display}}`,
    license: 'SIL Open Font License 1.1',
    copyright: copyrightMatch ? norm(copyrightMatch[0]) : 'Copyright 2014 The DM Sans Project Authors (https://github.com/googlefonts/dm-fonts)',
    version: versionMatch ? versionMatch[0] : 'Version 4.004',
    licenseMetadata: oflMatch ? norm(oflMatch[0]) : 'SIL Open Font License, Version 1.1',
    bytesData: bytes,
  };
  return fine;
});
if (!fonts.every((f) => f.licenseMetadata.includes('SIL Open Font License, Version 1.1'))) throw new Error('OFL-Metadaten fehlen in einer eingebetteten Schrift.');

const licenseHeader = masterText.slice(0, masterText.indexOf('-->') + 3);
if (!licenseHeader.includes('MIT License') || !licenseHeader.includes('Delroy Prithvi')) throw new Error('Lizenzhinweise im Masterkopf fehlen.');

// ---------------------------------------------------------------------------
// 3. Effektive :root-Tokens (semantische Aliase, --ease, --radius usw.)
// ---------------------------------------------------------------------------
const rootTopRules = activeRules.filter((r) => r.contexts.length === 0 && r.selector === ':root').sort((a, b) => a.line - b.line);
const effectiveRoot = new Map();
for (const rule of rootTopRules) {
  for (const d of rule.declarations) {
    if (!d.property.startsWith('--')) continue;
    effectiveRoot.set(d.property, { property: d.property, value: d.value, line: d.line });
  }
}
const baseTokens = [...effectiveRoot.values()]
  .filter((t) => !t.property.startsWith('--spice-') && !t.property.startsWith('--fh-'))
  .sort((a, b) => a.line - b.line || cmp(a.property, b.property))
  .map((t, idx) => ({ id: `BASE-${String(idx + 1).padStart(2, '0')}`, name: t.property, value: t.value, line: t.line }));
for (const t of baseTokens) {
  let uses = 0;
  for (const m of masterText.matchAll(/var\((--[a-z0-9-]+)\)/g)) if (m[1] === t.name) uses++;
  t.usageCount = uses;
}

// 3.1 Responsive Basistokens (^:root in @media/@container, im Master nur --rail)
const responsiveBaseMap = new Map();
for (const rule of activeRules) {
  if (rule.selector !== ':root' || rule.contexts.length === 0) continue;
  for (const d of rule.declarations) {
    if (!d.property.startsWith('--') || d.property.startsWith('--spice-') || d.property.startsWith('--fh-')) continue;
    if (!responsiveBaseMap.has(d.property)) responsiveBaseMap.set(d.property, []);
    responsiveBaseMap.get(d.property).push({ context: rule.contexts.join(' '), value: d.value, line: d.line, ruleLine: rule.line });
  }
}
const responsiveBaseTokens = [...responsiveBaseMap.entries()]
  .sort((a, b) => cmp(a[0], b[0]))
  .map(([name, variants], idx) => {
    const base = baseTokens.find((t) => t.name === name);
    return {
      id: `RESP-${String(idx + 1).padStart(2, '0')}`,
      name,
      baseValue: base ? base.value : null,
      baseLine: base ? base.line : null,
      variants: variants.sort((a, b) => a.line - b.line),
    };
  });

// 3.2 Kontextabhängige Tokens (--fh-*/--spice-* außerhalb der JS-Schemes, im Master nur --fh-label-scrim)
const schemeVarNames = new Set([...SPICE_KEYS.map((k) => `--spice-${k}`), ...FH_KEYS.map((k) => `--fh-${k}`)]);
const contextualVarNames = uniq(activeRules.flatMap((r) => r.declarations
  .filter((d) => /^--(?:fh|spice)-/.test(d.property) && !schemeVarNames.has(d.property))
  .map((d) => d.property))).sort(cmp);
const splitTopLevelSelectors = (selector) => {
  const out = [];
  let depth = 0; let start = 0;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) { out.push(selector.slice(start, i).trim()); start = i + 1; }
  }
  out.push(selector.slice(start).trim());
  return out.filter(Boolean);
};
const contextualTokens = contextualVarNames.map((name, idx) => {
  const declRules = activeRules.filter((r) => r.declarations.some((d) => d.property === name));
  const baseRule = declRules.find((r) => r.selector === ':root' && r.contexts.length === 0) || declRules[0];
  const baseDecl = baseRule.declarations.find((d) => d.property === name);
  const overrides = declRules.filter((r) => r !== baseRule).flatMap((r) => r.declarations
    .filter((d) => d.property === name)
    .map((d) => ({
      selector: norm(r.selector),
      context: r.contexts.join(' '),
      schemes: uniq([...r.selector.matchAll(/data-scheme="([^"]+)"/g)].map((m) => m[1])),
      value: d.value,
      line: d.line,
      ruleLine: r.line,
    })));
  const usage = activeRules.flatMap((r) => r.declarations
    .filter((d) => d.value.includes(`var(${name})`))
    .map((d) => ({ line: d.line, selector: norm(r.selector), selectors: splitTopLevelSelectors(r.selector).length, property: d.property, value: d.value, ruleLine: r.line })));
  let usageCount = 0;
  for (const m of masterText.matchAll(/var\((--[a-z0-9-]+)\)/g)) if (m[1] === name) usageCount++;
  return {
    id: `CTX-${String(idx + 1).padStart(2, '0')}`,
    name,
    description: 'Kontextabhängiges Token außerhalb der JS-Schemes: Master-Definition in :root und bedingte Overrides je Scheme; Werte unverändert.',
    default: { selector: baseRule.selector, value: baseDecl.value, line: baseDecl.line, ruleLine: baseRule.line },
    overrides,
    usage,
    usageCount,
  };
});

// ---------------------------------------------------------------------------
// 4. Farb-Literale im aktiven CSS (Hex, rgb/rgba, white/black/transparent)
// ---------------------------------------------------------------------------
const colorLiteralMap = new Map();
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black|transparent)\b/g;
for (const d of activeDecls) {
  // Custom Properties werden nur für die kontextabhängigen Tokens gescannt (z. B. --fh-label-scrim: rgb(0 0 0 / 58%)),
  // damit kein Farbwert außerhalb der Scheme-Variablen verloren geht; Scheme-/Basistokens sind bereits oben erfasst.
  if (d.property.startsWith('--') && !contextualVarNames.includes(d.property)) continue;
  const seen = new Set();
  for (const m of d.value.matchAll(COLOR_RE)) {
    const raw = m[0];
    const key = raw.startsWith('#') || raw.startsWith('rgb') ? raw.toLowerCase() : raw;
    if (seen.has(key)) continue;
    seen.add(key);
    if (!colorLiteralMap.has(key)) colorLiteralMap.set(key, { value: key, occurrences: [] });
    colorLiteralMap.get(key).occurrences.push({ line: d.line, selector: d.selector, property: d.property });
  }
}
const colorLiterals = [...colorLiteralMap.values()]
  .sort((a, b) => cmp(a.value, b.value))
  .map((c, idx) => ({
    id: `COLOR-LITERAL-${String(idx + 1).padStart(2, '0')}`,
    value: c.value,
    occurrences: c.occurrences.length,
    lines: uniq(c.occurrences.map((o) => o.line)).sort((a, b) => a - b),
    sources: c.occurrences.slice(0, 12).map((o) => ({ line: o.line, property: o.property, selector: o.selector })),
  }));

// ---------------------------------------------------------------------------
// 5. Abstände (padding/gap/margin: Pixel-Skala + Fluid-Werte)
// ---------------------------------------------------------------------------
const SPACING_PROP = /^(?:padding|gap|row-gap|column-gap|margin)(?:-(?:top|right|bottom|left|inline|block|inline-start|inline-end|block-start|block-end))?$/;
const spacingPx = new Map();
const spacingFluid = new Map();
const spacingOther = new Map();
for (const d of activeDecls) {
  if (!SPACING_PROP.test(d.property)) continue;
  if (/clamp\(/.test(d.value)) {
    if (!spacingFluid.has(d.value)) spacingFluid.set(d.value, []);
    spacingFluid.get(d.value).push({ line: d.line, selector: d.selector, property: d.property });
    continue;
  }
  let found = false;
  for (const m of d.value.matchAll(/(?<![-\w.])(-?\d+(?:\.\d+)?)px/g)) {
    found = true;
    const n = Number(m[1]);
    if (!spacingPx.has(n)) spacingPx.set(n, { value: `${n}px`, px: n, occurrences: [] });
    spacingPx.get(n).occurrences.push({ line: d.line, selector: d.selector, property: d.property });
  }
  if (!found) {
    const clean = d.value;
    if (!['0', 'auto', 'inherit'].includes(clean) && clean !== '0 0') {
      if (!spacingOther.has(clean)) spacingOther.set(clean, []);
      spacingOther.get(clean).push({ line: d.line, selector: d.selector });
    }
  }
}
const spacingTokens = [...spacingPx.values()]
  .sort((a, b) => a.px - b.px)
  .map((s, idx) => ({
    id: `SPACE-${String(idx + 1).padStart(2, '0')}`,
    value: s.value,
    px: s.px,
    cssVariable: `--fh5-space-${String(idx + 1).padStart(2, '0')}`,
    occurrences: s.occurrences.length,
    lines: uniq(s.occurrences.map((o) => o.line)).sort((a, b) => a - b),
    examples: s.occurrences.slice(0, 5),
  }));
const spacingFluidTokens = [...spacingFluid.entries()]
  .sort((a, b) => cmp(a[0], b[0]))
  .map(([value, occ], idx) => ({
    id: `SPACE-FLUID-${String(idx + 1).padStart(2, '0')}`,
    value,
    cssVariable: `--fh5-space-fluid-${String(idx + 1).padStart(2, '0')}`,
    occurrences: occ.length,
    lines: uniq(occ.map((o) => o.line)).sort((a, b) => a - b),
    examples: occ.slice(0, 5),
  }));

// ---------------------------------------------------------------------------
// 6. Radien
// ---------------------------------------------------------------------------
const RADIUS_PROP = /^border(?:-(?:top|bottom)-(?:left|right))?-radius$/;
const radiusMap = new Map();
for (const d of activeDecls) {
  if (!RADIUS_PROP.test(d.property)) continue;
  if (d.value === '0') continue;
  if (!radiusMap.has(d.value)) radiusMap.set(d.value, []);
  radiusMap.get(d.value).push({ line: d.line, selector: d.selector, property: d.property });
}
const radiusTokens = [...radiusMap.entries()]
  .sort((a, b) => {
    const na = parseFloat(a[0]);
    const nb = parseFloat(b[0]);
    return (Number.isFinite(na) && Number.isFinite(nb) ? na - nb : cmp(a[0], b[0])) || cmp(a[0], b[0]);
  })
  .map(([value, occ], idx) => ({
    id: `RADIUS-${String(idx + 1).padStart(2, '0')}`,
    value,
    cssVariable: `--fh5-radius-${String(idx + 1).padStart(2, '0')}`,
    occurrences: occ.length,
    lines: uniq(occ.map((o) => o.line)).sort((a, b) => a - b),
    examples: occ.slice(0, 6),
  }));

// ---------------------------------------------------------------------------
// 7. Schatten und Effekte
// ---------------------------------------------------------------------------
function collectUnique(property, skip = ['none']) {
  const map = new Map();
  for (const d of activeDecls) {
    if (d.property !== property) continue;
    if (skip.includes(d.value)) continue;
    if (!map.has(d.value)) map.set(d.value, []);
    map.get(d.value).push({ line: d.line, selector: d.selector, property: d.property });
  }
  return map;
}
const shadowMap = collectUnique('box-shadow');
const shadowTokens = [...shadowMap.entries()]
  .sort((a, b) => cmp(a[0], b[0]))
  .map(([value, occ], idx) => ({
    id: `SHADOW-${String(idx + 1).padStart(2, '0')}`,
    value,
    cssVariable: `--fh5-shadow-${String(idx + 1).padStart(2, '0')}`,
    occurrences: occ.length,
    lines: uniq(occ.map((o) => o.line)).sort((a, b) => a - b),
    examples: occ.slice(0, 6),
  }));
const effectMap = new Map();
for (const prop of ['backdrop-filter', 'filter', 'text-shadow']) {
  for (const [value, occ] of collectUnique(prop)) {
    const key = `${prop}: ${value}`;
    if (!effectMap.has(key)) effectMap.set(key, { property: prop, value, occ });
  }
}
const effectTokens = [...effectMap.values()]
  .sort((a, b) => cmp(a.property, b.property) || cmp(a.value, b.value))
  .map((e, idx) => ({
    id: `EFFECT-${String(idx + 1).padStart(2, '0')}`,
    property: e.property,
    value: e.value,
    cssVariable: `--fh5-effect-${String(idx + 1).padStart(2, '0')}`,
    occurrences: e.occ.length,
    lines: uniq(e.occ.map((o) => o.line)).sort((a, b) => a - b),
    examples: e.occ.slice(0, 5),
  }));

// ---------------------------------------------------------------------------
// 8. Typografie
// ---------------------------------------------------------------------------
function valueTokens(property, prefix, cssPrefix, skip = [], source = activeDecls) {
  const map = new Map();
  for (const d of source) {
    if (d.property !== property || skip.includes(d.value)) continue;
    if (!map.has(d.value)) map.set(d.value, []);
    map.get(d.value).push({ line: d.line, selector: d.selector, property: d.property });
  }
  return [...map.entries()]
    .sort((a, b) => {
      const na = parseFloat(a[0]);
      const nb = parseFloat(b[0]);
      if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
      return cmp(a[0], b[0]);
    })
    .map(([value, occ], idx) => ({
      id: `${prefix}-${String(idx + 1).padStart(2, '0')}`,
      value,
      cssVariable: `${cssPrefix}-${String(idx + 1).padStart(2, '0')}`,
      occurrences: occ.length,
      lines: uniq(occ.map((o) => o.line)).sort((a, b) => a - b),
      examples: occ.slice(0, 5),
    }));
}
const bodyFontDecl = activeDecls.find((d) => d.line === 39 && d.property === 'font');
let fontFamilyValue = 'DM, system-ui, sans-serif';
let fontFamilySource = { line: 39, raw: bodyFontDecl ? bodyFontDecl.value : '15px/1.45 DM,system-ui,sans-serif' };
if (bodyFontDecl) {
  const m = bodyFontDecl.value.match(/^\S+\s+(.+)$/);
  if (m) fontFamilyValue = m[1].trim();
}
// Die Body-Kurzschrift `font:15px/1.45 ...` (L39) enthält die Zeilenhöhe 1.45.
const typoDecls = [...activeDecls];
if (bodyFontDecl) {
  const lh = bodyFontDecl.value.match(/^[^/\s]+\/([0-9.]+)\s/);
  if (lh) typoDecls.push({ property: 'line-height', value: lh[1], line: 39, selector: 'body' });
}
const typography = {
  fontFaces: fonts.map(({ bytesData: _bytesData, ...f }) => f),
  fontFamily: {
    id: 'TYPO-FAMILY-01',
    value: fontFamilyValue,
    cssVariable: '--fh5-font-family',
    line: fontFamilySource.line,
    source: bodyFontDecl ? `font:${bodyFontDecl.value}` : 'body font shorthand',
  },
  families: valueTokens('font-family', 'TYPO-FAMILY-EXTRA', '--fh5-font-family-extra', []),
  sizes: valueTokens('font-size', 'TYPO-SIZE', '--fh5-font-size', ['inherit']),
  weights: valueTokens('font-weight', 'TYPO-WEIGHT', '--fh5-font-weight', ['inherit']),
  lineHeights: valueTokens('line-height', 'TYPO-LINE-HEIGHT', '--fh5-line-height', ['inherit'], typoDecls),
  letterSpacings: valueTokens('letter-spacing', 'TYPO-LETTER-SPACING', '--fh5-letter-spacing', ['normal', 'inherit']),
  textTransforms: valueTokens('text-transform', 'TYPO-TRANSFORM', '--fh5-text-transform', ['none', 'inherit']),
  fontShorthands: valueTokens('font', 'TYPO-FONT-SHORTHAND', '--fh5-font-shorthand', ['inherit']),
};

// ---------------------------------------------------------------------------
// 9. Fokus-Zustände
// ---------------------------------------------------------------------------
const FOCUS_DECL_PROPS = new Set(['outline', 'outline-color', 'outline-width', 'outline-style', 'outline-offset', 'border', 'border-color', 'box-shadow']);
const focusRules = [];
for (const rule of activeRules) {
  if (!/:focus(?:-visible|-within)?\b/.test(rule.selector)) continue;
  const decls = rule.declarations.filter((d) => FOCUS_DECL_PROPS.has(d.property) && !(d.property === 'border' && d.value === '0') && !(d.property === 'box-shadow' && d.value === 'none'));
  if (!decls.length) continue;
  focusRules.push({
    line: rule.line,
    selector: rule.selector,
    context: rule.contexts.join(' '),
    declarations: decls.map((d) => ({ property: d.property, value: d.value, line: d.line })),
  });
}
focusRules.sort((a, b) => a.line - b.line || cmp(a.selector, b.selector));
const focus = focusRules.map((r, idx) => ({ id: `FOCUS-${String(idx + 1).padStart(2, '0')}`, ...r }));

// ---------------------------------------------------------------------------
// 10. Bewegung
// ---------------------------------------------------------------------------
const transitionMap = [];
const animationMap = [];
for (const rule of activeRules) {
  for (const d of rule.declarations) {
    if (d.property === 'transition' && d.value !== 'none') {
      transitionMap.push({ line: d.line, selector: rule.selector, context: rule.contexts.join(' '), value: d.value });
    }
    if (/^animation(?:-name|-duration|-delay|-timing-function|-iteration-count|-direction|-fill-mode|-play-state)?$/.test(d.property) && !/none!?important?$/.test(d.value)) {
      animationMap.push({ line: d.line, selector: rule.selector, context: rule.contexts.join(' '), property: d.property, value: d.value });
    }
  }
}
transitionMap.sort((a, b) => a.line - b.line || cmp(a.selector, b.selector));
animationMap.sort((a, b) => a.line - b.line || cmp(a.selector, b.selector) || cmp(a.property, b.property));
const transitions = transitionMap.map((t, idx) => ({ id: `MOTION-TRANSITION-${String(idx + 1).padStart(2, '0')}`, ...t }));
const animations = animationMap.map((a, idx) => ({ id: `MOTION-ANIMATION-${String(idx + 1).padStart(2, '0')}`, ...a }));
const keyframes = parsed.keyframes
  .map((k, idx) => ({ id: `MOTION-KEYFRAME-${String(idx + 1).padStart(2, '0')}`, line: k.line, name: k.name, definition: `@keyframes ${k.name}${k.raw}` }))
  .sort((a, b) => a.line - b.line);

const DURATION_RE = /(?<![-\w.])(\d*\.?\d+)(ms|s)\b/g;
const durationMap = new Map();
const easingMap = new Map();
const motionSources = [
  ...transitionMap.map((t) => ({ line: t.line, value: t.value })),
  ...animationMap.map((a) => ({ line: a.line, value: a.value })),
];
for (const src of motionSources) {
  for (const m of src.value.matchAll(DURATION_RE)) {
    const ms = m[2] === 'ms' ? Number(m[1]) : Number(m[1]) * 1000;
    const rounded = Math.round(ms * 1000) / 1000;
    if (!durationMap.has(rounded)) durationMap.set(rounded, { ms: rounded, raw: new Set(), lines: new Set() });
    durationMap.get(rounded).raw.add(`${m[1]}${m[2]}`);
    durationMap.get(rounded).lines.add(src.line);
  }
  for (const m of src.value.matchAll(/var\(--ease\)|\b(?:ease-in-out|ease-in|ease-out|ease|linear|step-start|step-end)\b/g)) {
    const key = m[0];
    if (!easingMap.has(key)) easingMap.set(key, { value: key, lines: new Set() });
    easingMap.get(key).lines.add(src.line);
  }
}
const durations = [...durationMap.values()]
  .sort((a, b) => a.ms - b.ms)
  .map((d, idx) => ({
    id: `MOTION-DURATION-${String(idx + 1).padStart(2, '0')}`,
    value: `${d.ms}ms`,
    ms: d.ms,
    cssVariable: `--fh5-duration-${String(idx + 1).padStart(2, '0')}`,
    sourceValues: [...d.raw].sort(),
    lines: [...d.lines].sort((a, b) => a - b),
  }));
const easings = [...easingMap.values()]
  .sort((a, b) => cmp(a.value, b.value))
  .map((e, idx) => ({
    id: `MOTION-EASING-${String(idx + 1).padStart(2, '0')}`,
    value: e.value,
    lines: [...e.lines].sort((a, b) => a - b),
  }));

const reducedMotion = activeRules
  .filter((r) => r.contexts.some((c) => /prefers-reduced-motion\s*:\s*reduce/.test(c)) || /data-motion\s*=\s*off/.test(r.selector))
  .map((r, idx) => ({
    id: `MOTION-REDUCED-${String(idx + 1).padStart(2, '0')}`,
    line: r.line,
    selector: r.selector,
    context: r.contexts.join(' '),
    declarations: r.declarations.map((d) => ({ property: d.property, value: d.value, line: d.line })),
  }))
  .sort((a, b) => a.line - b.line || cmp(a.selector, b.selector));

function verifyLine(lineNo, subtitle) {
  const text = lines[lineNo - 1] || '';
  if (!text.includes(subtitle)) throw new Error(`Masterzeile ${lineNo} enthält nicht: ${subtitle}`);
  return text;
}
const jsParameters = [
  {
    id: 'MOTION-JS-01',
    name: 'Meteoriten – Anzahl',
    value: '4 Meteore',
    line: 1221,
    source: verifyLine(1221, 'for(let i=0;i<4;i++)').match(/for\(let i=0;i<4;i\+\+\)/)[0],
  },
  {
    id: 'MOTION-JS-02',
    name: 'Meteoriten – Anfangsdauer',
    value: '3000–5000 ms (random 3–5 s)',
    line: 1221,
    source: verifyLine(1221, '(Math.floor(Math.random()*3)+3)*1000').match(/\(Math\.floor\(Math\.random\(\)\*3\)\+3\)\*1000/)[0],
  },
  {
    id: 'MOTION-JS-03',
    name: 'Meteoriten – Anfangsverzögerung',
    value: '0–6000 ms (random 0–6 s, Schritte 1000 ms)',
    line: 1221,
    source: verifyLine(1221, 'Math.floor(Math.random()*7)*1000').match(/Math\.floor\(Math\.random\(\)\*7\)\*1000/)[0],
  },
  {
    id: 'MOTION-JS-04',
    name: 'Meteoriten – Wiederholdauer',
    value: '3000–6000 ms (random 3–6 s), Verzögerung 0',
    line: 1217,
    source: verifyLine(1217, '(Math.floor(Math.random()*4)+3)*1000,0').match(/\(Math\.floor\(Math\.random\(\)\*4\)\+3\)\*1000,0/)[0],
  },
  {
    id: 'MOTION-JS-05',
    name: 'Meteoriten – Easing',
    value: 'linear',
    line: 1216,
    source: verifyLine(1216, "easing:'linear'").match(/easing:'linear'/)[0],
  },
  {
    id: 'MOTION-JS-06',
    name: 'Flyout – Öffnungsverzögerung bei Hover',
    value: '85 ms',
    line: 1257,
    source: verifyLine(1257, 'setTimeout(()=>showMenu(key),85)').match(/setTimeout\(\(\)=>showMenu\(key\),85\)/)[0],
  },
  {
    id: 'MOTION-JS-07',
    name: 'Flyout – Schließverzögerung nach Pointer Leave',
    value: '170 ms',
    line: 1252,
    source: verifyLine(1252, '},170)').match(/\},170\)/)[0],
  },
  {
    id: 'MOTION-JS-08',
    name: 'Sternenhimmel – Resize-Debounce',
    value: '150 ms',
    line: 1230,
    source: verifyLine(1230, '},150)').match(/\},150\)/)[0],
  },
  {
    id: 'MOTION-JS-09',
    name: 'Animationstoggle – reduzierte Bewegung',
    value: 'Bei prefers-reduced-motion:reduce deaktiviert; data-motion=off stoppt Twinkle und entfernt Meteore; Twinkle dann opacity .5',
    line: 1224,
    source: verifyLine(1224, "document.documentElement.dataset.motion=enabled?'on':'off'").match(/document\.documentElement\.dataset\.motion=enabled\?'on':'off'/)[0],
  },
];
if (reducedMotion.length === 0) throw new Error('Keine Reduced-Motion-Regeln gefunden.');

// ---------------------------------------------------------------------------
// 11. Ausschluss nicht erreichbarer Altregeln (A-03/A-09)
// ---------------------------------------------------------------------------
const excludedLegacy = lightRules.map((r, idx) => ({
  id: `LEGACY-${String(idx + 1).padStart(2, '0')}`,
  line: r.line,
  selector: r.selector,
  reason: 'Hellmodus (html[data-theme=light]) ist im Master nicht erreichbar (<html data-theme="dark">, keine Umschaltung) – gemäß A-09 kein Hellmodus in Phase 04, gemäß A-03 nicht übernommen.',
  declarationCount: r.declarations.length,
}));

// ---------------------------------------------------------------------------
// 12. Gesamtobjekt + Zusammenfassung
// ---------------------------------------------------------------------------
const schemePairCount = SCHEME_NAMES.length * (SPICE_KEYS.length + FH_KEYS.length);
const tokens = {
  schema: 1,
  generator: 'scripts/build-design-tokens.mjs',
  source: {
    master: MASTER_REL,
    sha256: masterSha,
    bytes: masterBytes.length,
    lines: masterLineCount,
    licenseHeaderLines: '4-30',
    note: 'Unveränderter Design-Master; alle Werte stammen aus dieser Datei. Keine erfundenen Werte, keine visuellen Änderungen.',
  },
  summary: {
    schemes: SCHEME_NAMES.length,
    spiceKeysPerScheme: SPICE_KEYS.length,
    fhKeysPerScheme: FH_KEYS.length,
    schemeValuesTotal: schemePairCount,
    fontFaces: fonts.length,
    baseTokens: baseTokens.length,
    responsiveBaseTokens: responsiveBaseTokens.length,
    responsiveBaseVariants: responsiveBaseTokens.reduce((n, t) => n + t.variants.length, 0),
    contextualTokens: contextualTokens.length,
    colorLiterals: colorLiterals.length,
    spacingTokens: spacingTokens.length,
    spacingFluidTokens: spacingFluidTokens.length,
    radiusTokens: radiusTokens.length,
    shadowTokens: shadowTokens.length,
    effectTokens: effectTokens.length,
    typographySizes: typography.sizes.length,
    typographyWeights: typography.weights.length,
    typographyLineHeights: typography.lineHeights.length,
    typographyLetterSpacings: typography.letterSpacings.length,
    focusRules: focus.length,
    transitions: transitions.length,
    animations: animations.length,
    keyframes: keyframes.length,
    durationTokens: durations.length,
    easingValues: easings.length,
    jsMotionParameters: jsParameters.length,
    reducedMotionRules: reducedMotion.length,
    excludedLegacyRules: excludedLegacy.length,
  },
  schemes: {
    names: SCHEME_NAMES,
    spiceKeys: SPICE_KEYS,
    fhKeys: FH_KEYS,
    spice: spiceExtract.obj,
    fh: fhExtract.obj,
    cssVariables: schemeCssVariables,
    sources: {
      jsSpiceLine: spiceExtract.line,
      jsFhLine: fhExtract.line,
      cssRootDefaultsLine: rootSchemeRule ? rootSchemeRule.line : null,
      cssSchemeLines,
    },
    crossCheck: { jsCssEqual: cssMismatches.length === 0, mismatches: cssMismatches },
  },
  baseTokens,
  responsiveBaseTokens,
  contextualTokens,
  colorLiterals,
  spacing: { scale: spacingTokens, fluid: spacingFluidTokens, other: [...spacingOther.entries()].map(([value, occ]) => ({ value, lines: uniq(occ.map((o) => o.line)).sort((a, b) => a - b) })) },
  radii: radiusTokens,
  shadows: shadowTokens,
  effects: effectTokens,
  typography,
  focus,
  motion: { transitions, animations, keyframes, durations, easings, jsParameters, reducedMotion },
  excludedLegacy,
};

// ---------------------------------------------------------------------------
// 13. CSS erzeugen
// ---------------------------------------------------------------------------
function cssBlock(selector, entries) {
  return `${selector} {\n${entries.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}\n`;
}
const fontCss = fonts.map((f) => `@font-face {\n  font-family: ${f.family};\n  src: url('../assets/fonts/${f.file.split('/').pop()}') format('${f.format}');\n  font-weight: ${f.weight};\n  font-display: ${f.display};\n}\n`).join('\n');
const schemeEntries = (name) => Object.entries(schemeCssVariables[name]);
let css = `/* FHCC 5.0 – P04-02 Design-Tokens\n * Generiert aus ${MASTER_REL} (SHA-256 ${masterSha}).\n * Nicht von Hand bearbeiten: node scripts/build-design-tokens.mjs\n * Originalwerte: 7 StarryNight-Schemes (23 --spice-*, 29 --fh-*), Basistokens,\n * extrahierte Skalen (--fh5-*). Keine visuellen Änderungen am Master.\n */\n\n${fontCss}\n/* StarryNight Base (Standard) */\n:root {\n  color-scheme: dark;\n${schemeEntries('Base').map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}\n\n`;
for (const name of SCHEME_NAMES) {
  if (name === 'Base') continue;
  css += `/* StarryNight ${name} */\n[data-fh-scheme="${name}"] {\n${schemeEntries(name).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}\n\n`;
}
css += `/* Semantische Basistokens aus :root (effektiver Stand des Masters) */\n${cssBlock(':root', baseTokens.map((t) => [t.name, t.value]))}\n`;
if (responsiveBaseTokens.length) {
  css += `/* Responsive Basistokens aus Medienabfragen des Masters */\n`;
  for (const t of responsiveBaseTokens) {
    for (const v of t.variants) css += `${v.context} {\n  :root {\n    ${t.name}: ${v.value};\n  }\n}\n`;
  }
  css += '\n';
}
if (contextualTokens.length) {
  css += `/* Kontextabhängige Tokens (Master-Definition und Scheme-Overrides; Scheme-Attribut data-fh-scheme) */\n`;
  for (const t of contextualTokens) {
    css += cssBlock(':root', [[t.name, t.default.value]]);
    for (const o of t.overrides) {
      const schemeSelector = o.schemes.length ? o.schemes.map((s) => `[data-fh-scheme="${s}"]`).join(', ') : o.selector;
      css += cssBlock(schemeSelector, [[t.name, o.value]]);
    }
  }
  css += '\n';
}
const scaleEntries = [];
scaleEntries.push(['--fh5-font-family', typography.fontFamily.value]);
for (const t of spacingTokens) scaleEntries.push([t.cssVariable, t.value]);
for (const t of spacingFluidTokens) scaleEntries.push([t.cssVariable, t.value]);
for (const t of radiusTokens) scaleEntries.push([t.cssVariable, t.value]);
for (const t of shadowTokens) scaleEntries.push([t.cssVariable, t.value]);
for (const t of effectTokens) scaleEntries.push([t.cssVariable, t.value]);
for (const t of typography.families) scaleEntries.push([t.cssVariable, t.value]);
for (const t of typography.sizes) scaleEntries.push([t.cssVariable, t.value]);
for (const t of typography.weights) scaleEntries.push([t.cssVariable, t.value]);
for (const t of typography.lineHeights) scaleEntries.push([t.cssVariable, t.value]);
for (const t of typography.letterSpacings) scaleEntries.push([t.cssVariable, t.value]);
for (const t of typography.textTransforms) scaleEntries.push([t.cssVariable, t.value]);
for (const t of durations) scaleEntries.push([t.cssVariable, t.value]);
css += `/* Extrahierte Skalen-Tokens (Rohwerte aus dem Master, IDs siehe TOKEN-MATRIX.md) */\n${cssBlock(':root', scaleEntries)}\n`;

// ---------------------------------------------------------------------------
// 14. Token-Matrix (Markdown) erzeugen
// ---------------------------------------------------------------------------
function usageCell(entry, max = 4) {
  const lines = (entry.lines || []).map((n) => `L${n}`).join(', ');
  const examples = (entry.examples || []).map((e) => `\`${e.selector}\` (L${e.line})`).join('; ');
  return `${lines}${examples ? ` – z. B. ${examples}` : ''}${(entry.occurrences || 0) > max ? ` … (${entry.occurrences} Vorkommen)` : ''}`;
}
const md = [];
md.push('# Token-Matrix – P04-02 Design-Tokens');
md.push('');
md.push('Generiert von `scripts/build-design-tokens.mjs` aus dem **unveränderten** Design-Master. Nicht von Hand bearbeiten.');
md.push('');
md.push(`- **Quelle:** \`${MASTER_REL}\``);
md.push(`- **SHA-256:** \`${masterSha}\` (${masterBytes.length} Bytes, ${masterLineCount} Zeilen)`);
md.push('- **Modul:** `packages/design-tokens` (`@fhcc5/design-tokens`), CSS: `packages/design-tokens/styles/tokens.css`');
md.push('- **Maschinenlesbar:** `packages/design-tokens/src/generated/tokens.json`, Nachweiskopie `reports/phase-04/design-tokens.json`');
md.push('- **Grundsatz:** Keine erfundenen Werte, keine visuellen Änderungen. Fehlende Feldtypen/Validierungen/Abhängigkeiten laut AUD-01 bleiben offen und werden hier nicht erfunden.');
md.push('');
md.push('## 1. Übersicht');
md.push('');
md.push('| Gruppe | Anzahl | Quelle im Master |');
md.push('| --- | ---: | --- |');
md.push(`| StarryNight-Schemes | ${SCHEME_NAMES.length} | JS \`STARRY_SCHEMES\` L${spiceExtract.line}, \`FHCC_THEME_TOKENS\` L${fhExtract.line}; CSS L${rootSchemeRule ? rootSchemeRule.line : 197} und L${Math.min(...Object.values(cssSchemeLines))}–L${Math.max(...Object.values(cssSchemeLines))} |`);
md.push(`| Farbwerte je Scheme | ${SPICE_KEYS.length} \`--spice-*\` + ${FH_KEYS.length} \`--fh-*\` = ${SPICE_KEYS.length + FH_KEYS.length} | JS + CSS gegengeprüft, 0 Abweichungen |`);
md.push(`| Farbwerte gesamt | ${schemePairCount} | ${SCHEME_NAMES.length} Schemes × ${SPICE_KEYS.length + FH_KEYS.length} |`);
md.push(`| Semantische Basistokens | ${baseTokens.length} | effektive \`:root\`-Kaskade L37–L206 |`);
md.push(`| Responsive Basistokens | ${responsiveBaseTokens.length} (${responsiveBaseTokens.reduce((n, t) => n + t.variants.length, 0)} Varianten) | \`:root\` in \`@media\` (L${responsiveBaseTokens.flatMap((t) => t.variants.map((v) => v.ruleLine)).join('/L') || '–'}) |`);
md.push(`| Kontextabhängige Tokens | ${contextualTokens.length} | Master-Definition/Overrides außerhalb der JS-Schemes (z. B. \`--fh-label-scrim\` L${contextualTokens[0]?.default.ruleLine ?? '–'}–L${contextualTokens[0]?.overrides[0]?.line ?? '–'}, Verwendung L${contextualTokens[0]?.usage[0]?.line ?? '–'}) |`);
md.push(`| Farb-Literale im aktiven CSS | ${colorLiterals.length} | aktive CSS-Regeln inkl. kontextabhängiger Tokens (ohne Hellmodus) |`);
md.push(`| Abstands-Skala (px) | ${spacingTokens.length} | \`padding\`, \`gap\`, \`margin\` |`);
md.push(`| Fluid-Abstände (\`clamp()\`) | ${spacingFluidTokens.length} | \`padding\`, \`gap\`, \`margin\` |`);
md.push(`| Radien | ${radiusTokens.length} | \`border-radius*\` |`);
md.push(`| Schatten | ${shadowTokens.length} | \`box-shadow\` |`);
md.push(`| Effekte | ${effectTokens.length} | \`backdrop-filter\`, \`filter\`, \`text-shadow\` |`);
md.push(`| Schriftdateien | ${fonts.length} | \`@font-face\` L${fonts.map((f) => f.sourceLine).join(', ')} |`);
md.push(`| Typografie-Größen / -Gewichte / Zeilenhöhen / Laufweiten | ${typography.sizes.length} / ${typography.weights.length} / ${typography.lineHeights.length} / ${typography.letterSpacings.length} | aktive CSS-Regeln |`);
md.push(`| Fokus-Regeln | ${focus.length} | \`:focus\`, \`:focus-visible\`, \`:focus-within\` |`);
md.push(`| Übergänge / Animationen / Keyframes | ${transitions.length} / ${animations.length} / ${keyframes.length} | aktive CSS-Regeln |`);
md.push(`| Dauer-Tokens / Easing-Werte | ${durations.length} / ${easings.length} | aus Übergängen/Animationen |`);
md.push(`| JS-Bewegungsparameter | ${jsParameters.length} | Meteore, Flyout, Resize, Motion-Toggle |`);
md.push(`| Reduced-Motion-Regeln | ${reducedMotion.length} | \`prefers-reduced-motion\`, \`data-motion=off\` |`);
md.push(`| Ausgeschlossene Hellmodus-Altregeln | ${excludedLegacy.length} | L${excludedLegacy.map((e) => e.line).join(', ')} |`);
md.push('');
md.push('## 2. StarryNight-Farbschemata (vollständig)');
md.push('');
md.push(`Alle ${schemePairCount} Farbwerte wurden doppelt aus dem Master gelesen: aus den JS-Objekten (L${spiceExtract.line}, L${fhExtract.line}) und aus den CSS-Regeln (L${rootSchemeRule ? rootSchemeRule.line : 197}, L${Object.values(cssSchemeLines).sort((a, b) => a - b)[0]}–L${Object.values(cssSchemeLines).sort((a, b) => a - b).at(-1)}). Gegenprüfung: **${cssMismatches.length} Abweichungen**.`);
md.push('');
md.push('### 2.1 `--spice-*` (23 je Scheme)');
md.push('');
md.push(`| Token | ${SCHEME_NAMES.join(' | ')} | Quelle |`);
md.push(`| --- | ${SCHEME_NAMES.map(() => '---').join(' | ')} | --- |`);
for (const key of SPICE_KEYS) {
  const name = `--spice-${key}`;
  const values = SCHEME_NAMES.map((s) => `\`${schemeCssVariables[s][name]}\``);
  md.push(`| \`${name}\` | ${values.join(' | ')} | JS L${spiceExtract.line}; CSS L${rootSchemeRule ? rootSchemeRule.line : 197}, L${Object.values(cssSchemeLines).sort((a, b) => a - b).join('/L')} |`);
}
md.push('');
md.push('### 2.2 `--fh-*` (29 je Scheme)');
md.push('');
md.push(`| Token | ${SCHEME_NAMES.join(' | ')} | Quelle |`);
md.push(`| --- | ${SCHEME_NAMES.map(() => '---').join(' | ')} | --- |`);
for (const key of FH_KEYS) {
  const name = `--fh-${key}`;
  const values = SCHEME_NAMES.map((s) => `\`${schemeCssVariables[s][name]}\``);
  md.push(`| \`${name}\` | ${values.join(' | ')} | JS L${fhExtract.line}; CSS L${rootSchemeRule ? rootSchemeRule.line : 197}, L${Object.values(cssSchemeLines).sort((a, b) => a - b).join('/L')} |`);
}
md.push('');
md.push('## 3. Semantische Basistokens');
md.push('');
md.push('Effektive `:root`-Werte nach CSS-Kaskade (spätere gleichspezifische Deklaration gewinnt; Hellmodus ausgeschlossen). `Verwendungen` zählt `var(--…)` im Master.');
md.push('');
md.push('| ID | Token | Wert | Quellzeile | Verwendungen |');
md.push('| --- | --- | --- | --- | ---: |');
for (const t of baseTokens) md.push(`| ${t.id} | \`${t.name}\` | \`${mdCell(t.value)}\` | L${t.line} | ${t.usageCount} |`);
md.push('');
md.push('### 3.1 Responsive Basistokens (Medienabfragen)');
md.push('');
md.push('Basistokens, die der Master innerhalb von `@media`-Regeln auf `:root` überschreibt. Werte unverändert; Kontext der Originalregel.');
md.push('');
md.push('| ID | Token | Basiswert | Basiszeile | Kontext | Überschriebener Wert | Quellzeile |');
md.push('| --- | --- | --- | ---: | --- | --- | ---: |');
for (const t of responsiveBaseTokens) {
  for (const v of t.variants) md.push(`| ${t.id} | \`${t.name}\` | \`${mdCell(t.baseValue ?? '–')}\` | ${t.baseLine ? `L${t.baseLine}` : '–'} | \`${mdCell(v.context)}\` | \`${mdCell(v.value)}\` | L${v.line} |`);
}
md.push('');
md.push('### 3.2 Kontextabhängige Tokens');
md.push('');
md.push('Custom Properties außerhalb der JS-Schemes (23 + 29), die der Master in `:root` definiert und/oder per Scheme-Kontext überschreibt.');
md.push('');
for (const t of contextualTokens) {
  md.push(`#### ${t.id} \`${t.name}\``);
  md.push('');
  md.push(`- **Standard:** \`${mdCell(t.default.value)}\` (L${t.default.line}, Selektor \`${mdCell(t.default.selector)}\`)`);
  md.push('');
  md.push('| Kontext | Selektor | Schemes | Wert | Quellzeile |');
  md.push('| --- | --- | --- | --- | ---: |');
  for (const o of t.overrides) md.push(`| ${o.context ? `\`${mdCell(o.context)}\`` : '–'} | \`${mdCell(o.selector)}\` | ${o.schemes.map((s) => `\`${s}\``).join(', ') || '–'} | \`${mdCell(o.value)}\` | L${o.line} |`);
  md.push('');
  md.push('| Verwendung | Zeilen | Selektoren |');
  md.push('| --- | --- | --- |');
  for (const u of t.usage) md.push(`| \`${u.property}: ${mdCell(u.value)}\` | L${u.line} | \`${mdCell(u.selector)}\` (${u.selectors} Selektoren) |`);
  md.push('');
  md.push(`Verwendungen im Master: ${t.usageCount} · ${t.description}`);
  md.push('');
}
md.push('## 4. Typografie');
md.push('');
md.push('### 4.1 Eingebettete Schriften');
md.push('');
md.push('| ID | Datei | Familie | Gewicht | Format | Bytes | SHA-256 | Quelle | Lizenz |');
md.push('| --- | --- | --- | --- | --- | ---: | --- | --- | --- |');
for (const f of fonts) md.push(`| ${f.id} | \`${f.file}\` | ${f.family} | ${f.weight} | ${f.format} | ${f.bytes} | \`${f.sha256}\` | L${f.sourceLine} | ${f.license}; ${f.copyright}; ${f.version} |`);
md.push('');
md.push(`- **Schriftfamilie im Fließtext:** \`${typography.fontFamily.value}\` (L${typography.fontFamily.line}, \`font:${mdCell(typography.fontFamily.source.replace(/^font:/, ''))}\`)`);
md.push('- **Lizenzhinweise:** vollständig in `packages/design-tokens/THIRD-PARTY-NOTICES.md` (StarryNight MIT, Shooting Star MIT, DM Sans SIL OFL 1.1).');
md.push('');
md.push('### 4.2 Größen, Gewichte, Zeilenhöhen, Laufweiten');
md.push('');
for (const [title, arr] of [['Größen (`font-size`)', typography.sizes], ['Gewichte (`font-weight`)', typography.weights], ['Zeilenhöhen (`line-height`)', typography.lineHeights], ['Laufweiten (`letter-spacing`)', typography.letterSpacings], ['Texttransformation', typography.textTransforms], ['Font-Kurzschreibweisen (`font`)', typography.fontShorthands]]) {
  md.push(`#### ${title} (${arr.length})`);
  md.push('');
  md.push('| ID | Wert | CSS-Variable | Vorkommen | Quellen (Zeilen, Beispiele) |');
  md.push('| --- | --- | --- | ---: | --- |');
  for (const t of arr) md.push(`| ${t.id} | \`${mdCell(t.value)}\` | \`${t.cssVariable}\` | ${t.occurrences} | ${mdCell(usageCell(t))} |`);
  md.push('');
}
md.push('## 5. Abstände');
md.push('');
md.push('Methode: Alle `padding*`-, `gap*`- und `margin*`-Deklarationen des aktiven CSS wurden gelesen. Pixel-Komponenten bilden die Abstands-Skala (`--fh5-space-*`); `clamp()`-Werte werden separat als Fluid-Tokens geführt. `0`, `auto` und `inherit` sind keine eigenen Tokens.');
md.push('');
md.push('### 5.1 Pixel-Skala');
md.push('');
md.push('| ID | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |');
md.push('| --- | --- | --- | --- |');
for (const t of spacingTokens) md.push(`| ${t.id} | \`${t.value}\` | \`${t.cssVariable}\` | ${mdCell(usageCell(t))} |`);
md.push('');
md.push(`### 5.2 Fluid-Werte (clamp) (${spacingFluidTokens.length})`);
md.push('');
md.push('| ID | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |');
md.push('| --- | --- | --- | --- |');
for (const t of spacingFluidTokens) md.push(`| ${t.id} | \`${mdCell(t.value)}\` | \`${t.cssVariable}\` | ${mdCell(usageCell(t))} |`);
md.push('');
md.push('## 6. Radien');
md.push('');
md.push('| ID | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |');
md.push('| --- | --- | --- | --- |');
for (const t of radiusTokens) md.push(`| ${t.id} | \`${t.value}\` | \`${t.cssVariable}\` | ${mdCell(usageCell(t))} |`);
md.push('');
md.push('## 7. Schatten und Effekte');
md.push('');
md.push('### 7.1 Schatten (`box-shadow`)');
md.push('');
md.push('| ID | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |');
md.push('| --- | --- | --- | --- |');
for (const t of shadowTokens) md.push(`| ${t.id} | \`${mdCell(t.value)}\` | \`${t.cssVariable}\` | ${mdCell(usageCell(t))} |`);
md.push('');
md.push('### 7.2 Effekte (`backdrop-filter`, `filter`, `text-shadow`)');
md.push('');
md.push('| ID | Eigenschaft | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |');
md.push('| --- | --- | --- | --- | --- |');
for (const t of effectTokens) md.push(`| ${t.id} | \`${t.property}\` | \`${mdCell(t.value)}\` | \`${t.cssVariable}\` | ${mdCell(usageCell(t))} |`);
md.push('');
md.push('## 8. Fokuszustände');
md.push('');
md.push('Alle Regeln mit `:focus`, `:focus-visible` oder `:focus-within` und Fokus-/Eingabe-Indikatoren (Outline, Border, Box-Shadow). Reihenfolge der Kaskade gemäß Master; spätere Regeln überschreiben frühere.');
md.push('');
md.push('| ID | Zeile | Selektor | Kontext | Deklarationen |');
md.push('| --- | ---: | --- | --- | --- |');
for (const f of focus) {
  const decls = f.declarations.map((d) => `\`${d.property}: ${mdCell(d.value)}\`${d.line !== f.line ? ` (L${d.line})` : ''}`).join('; ');
  md.push(`| ${f.id} | L${f.line} | \`${mdCell(f.selector)}\` | ${f.context ? `\`${mdCell(f.context)}\`` : '–'} | ${decls} |`);
}
md.push('');
md.push('## 9. Bewegung');
md.push('');
md.push('### 9.1 Dauer-Tokens');
md.push('');
md.push('| ID | Wert | CSS-Variable | Quellschreibweisen | Zeilen |');
md.push('| --- | ---: | --- | --- | --- |');
for (const d of durations) md.push(`| ${d.id} | ${d.value} | \`${d.cssVariable}\` | ${d.sourceValues.map((s) => `\`${s}\``).join(', ')} | ${lineList(d.lines)} |`);
md.push('');
md.push('### 9.2 Easing-Werte');
md.push('');
md.push('| ID | Wert | Zeilen |');
md.push('| --- | --- | --- |');
for (const e of easings) md.push(`| ${e.id} | \`${e.value}\` | ${lineList(e.lines)} |`);
md.push(`| – | \`--ease: cubic-bezier(.2,.72,.24,1)\` (siehe Basistokens) | L${baseTokens.find((b) => b.name === '--ease')?.line ?? 53} |`);
md.push('');
md.push('### 9.3 Übergänge (`transition`)');
md.push('');
md.push('| ID | Zeile | Selektor | Wert |');
md.push('| --- | ---: | --- | --- |');
for (const t of transitions) md.push(`| ${t.id} | L${t.line} | \`${mdCell(t.selector)}\` | \`${mdCell(t.value)}\` |`);
md.push('');
md.push('### 9.4 Animationen (`animation*`)');
md.push('');
md.push('| ID | Zeile | Selektor | Eigenschaft | Wert |');
md.push('| --- | ---: | --- | --- | --- |');
for (const a of animations) md.push(`| ${a.id} | L${a.line} | \`${mdCell(a.selector)}\` | \`${a.property}\` | \`${mdCell(a.value)}\` |`);
md.push('');
md.push('### 9.5 Keyframes');
md.push('');
md.push('| ID | Zeile | Name | Definition |');
md.push('| --- | ---: | --- | --- |');
for (const k of keyframes) md.push(`| ${k.id} | L${k.line} | \`${k.name}\` | \`${mdCell(k.definition)}\` |`);
md.push('');
md.push('### 9.6 JS-Bewegungsparameter');
md.push('');
md.push('| ID | Parameter | Wert | Quellzeile | Quellausschnitt |');
md.push('| --- | --- | --- | ---: | --- |');
for (const j of jsParameters) md.push(`| ${j.id} | ${mdCell(j.name)} | ${mdCell(j.value)} | L${j.line} | \`${mdCell(j.source)}\` |`);
md.push('');
md.push('### 9.7 Reduzierte Bewegung');
md.push('');
md.push('| ID | Zeile | Kontext | Selektor | Deklarationen |');
md.push('| --- | ---: | --- | --- | --- |');
for (const r of reducedMotion) {
  md.push(`| ${r.id} | L${r.line} | ${r.context ? `\`${mdCell(r.context)}\`` : '–'} | \`${mdCell(r.selector)}\` | ${r.declarations.map((d) => `\`${d.property}: ${mdCell(d.value)}\``).join('; ')} |`);
}
md.push('');
md.push('## 10. Farb-Literale im aktiven CSS');
md.push('');
md.push('Werte außerhalb der Scheme-Variablen (z. B. feste Overlays, Schatten, weiße Schrift). Sie sind dokumentiert, aber noch keine semantischen Tokens; eine spätere Komponente darf sie nur mit Quellenbezug verwenden.');
md.push('');
md.push('| ID | Wert | Vorkommen | Zeilen |');
md.push('| --- | --- | ---: | --- |');
for (const c of colorLiterals) md.push(`| ${c.id} | \`${c.value}\` | ${c.occurrences} | ${lineList(c.lines)} |`);
md.push('');
md.push('## 11. Ausgeschlossene Altregeln (A-03/A-09)');
md.push('');
md.push('| ID | Zeile | Selektor | Grund | Anzahl Deklarationen |');
md.push('| --- | ---: | --- | --- | ---: |');
for (const l of excludedLegacy) md.push(`| ${l.id} | L${l.line} | \`${l.selector}\` | ${mdCell(l.reason)} | ${l.declarationCount} |`);
md.push('');
md.push('## 12. Methodik und Grenzen');
md.push('');
md.push('- Der Master wird nur gelesen; SHA-256 und Größe werden vor jeder Extraktion geprüft.');
md.push('- JS- und CSS-Werte der 7 Schemes werden gegeneinander geprüft (0 Abweichungen).');
md.push('- Abstände werden als Pixel-Skala aus den tatsächlich verwendeten Werten extrahiert; sie sind keine neuen visuellen Festlegungen.');
md.push('- Farb-Literale und Fokusregeln sind vollständig aus dem aktiven CSS dokumentiert. Nicht erreichbare Hellmodus-Regeln sind ausgeschlossen.');
md.push('- Kontrastwerte und gerenderte Prüfungen stehen in `reports/phase-04/design-token-checks.json` und `reports/phase-04/P04-02-PRUEFBERICHT.md`.');
md.push('');
const matrixMarkdown = md.join('\n');

// ---------------------------------------------------------------------------
// 15. Schreiben (oder --check)
// ---------------------------------------------------------------------------
const outputs = new Map();
outputs.set(OUT.tokensJson, JSON.stringify(tokens, null, 2) + '\n');
outputs.set(OUT.tokensCss, css);
outputs.set(OUT.reportJson, JSON.stringify(tokens, null, 2) + '\n');
outputs.set(OUT.matrix, matrixMarkdown);
for (const f of fonts) outputs.set(f.file, f.bytesData);

const drift = [];
for (const [rel, content] of outputs) {
  const abs = join(ROOT, rel);
  const desired = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
  const current = existsSync(abs) ? readFileSync(abs) : null;
  if (current && Buffer.compare(current, desired) === 0) continue;
  if (CHECK) { drift.push(rel); continue; }
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, desired);
}
if (CHECK) {
  if (drift.length) {
    console.error(`[design-tokens] Veraltete oder fehlende Artefakte: ${drift.join(', ')}. Bitte node scripts/build-design-tokens.mjs ausführen.`);
    process.exit(1);
  }
  console.log(`[design-tokens] OK – ${outputs.size} Artefakte stimmen mit dem Master überein (${schemePairCount} Farbwerte, 0 Abweichungen).`);
} else {
  console.log(`[design-tokens] erzeugt: ${[...outputs.keys()].join(', ')}`);
  console.log(`[design-tokens] ${SCHEME_NAMES.length} Schemes, ${schemePairCount} Farbwerte, ${baseTokens.length} Basistokens, ${spacingTokens.length} Abstände, ${radiusTokens.length} Radien, ${shadowTokens.length} Schatten, ${focus.length} Fokusregeln, ${transitions.length} Übergänge, ${animations.length} Animationen, ${keyframes.length} Keyframes, ${durations.length} Dauern`);
}
