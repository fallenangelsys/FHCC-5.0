/**
 * FHCC 5.0 – P04-02 Design-Tokens aus dem unveränderten Design-Master.
 *
 * Die Werte werden von scripts/build-design-tokens.mjs deterministisch aus dem
 * Master erzeugt. Dieses Modul liest die erzeugte JSON-Datei und stellt eine
 * schmale, typsichere API für spätere Arbeitspakete (ab F5) bereit.
 * Keine visuellen Änderungen, keine erfundenen Werte.
 */
import tokensData from './generated/tokens.json' with { type: 'json' };

export const SCHEME_NAMES = ['Base', 'Cotton-candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise'] as const;
export type SchemeName = (typeof SCHEME_NAMES)[number];

export interface TokenSource {
  master: string;
  sha256: string;
  bytes: number;
  lines: number;
  licenseHeaderLines: string;
  note: string;
}
export interface UsageExample {
  line: number;
  selector: string;
  property?: string;
}
export interface BaseToken {
  id: string;
  name: string;
  value: string;
  line: number;
  usageCount: number;
}
export interface ColorLiteral {
  id: string;
  value: string;
  occurrences: number;
  lines: number[];
  sources: { line: number; property: string; selector: string }[];
}
export interface ScaleToken {
  id: string;
  value: string;
  cssVariable: string;
  occurrences: number;
  lines: number[];
  examples: UsageExample[];
  px?: number;
}
export interface EffectToken {
  id: string;
  property: string;
  value: string;
  cssVariable: string;
  occurrences: number;
  lines: number[];
  examples: UsageExample[];
}
export interface FontFaceToken {
  id: string;
  family: string;
  label: string;
  weight: string;
  format: string;
  display: string;
  file: string;
  bytes: number;
  sha256: string;
  sourceLine: number;
  sourceLineText: string;
  license: string;
  copyright: string;
  version: string;
  licenseMetadata: string;
}
export interface TypographyToken {
  id: string;
  value: string;
  cssVariable: string;
  occurrences: number;
  lines: number[];
  examples: UsageExample[];
}
export interface FocusToken {
  id: string;
  line: number;
  selector: string;
  context: string;
  declarations: { property: string; value: string; line: number }[];
}
export interface TransitionToken {
  id: string;
  line: number;
  selector: string;
  context: string;
  value: string;
}
export interface AnimationToken {
  id: string;
  line: number;
  selector: string;
  context: string;
  property: string;
  value: string;
}
export interface KeyframeToken {
  id: string;
  line: number;
  name: string;
  definition: string;
}
export interface DurationToken {
  id: string;
  value: string;
  ms: number;
  cssVariable: string;
  sourceValues: string[];
  lines: number[];
}
export interface DurationValue {
  id: string;
  value: string;
  lines: number[];
}
export interface JsMotionParameter {
  id: string;
  name: string;
  value: string;
  line: number;
  source: string;
}
export interface ReducedMotionRule {
  id: string;
  line: number;
  selector: string;
  context: string;
  declarations: { property: string; value: string; line: number }[];
}
export interface ResponsiveBaseToken {
  id: string;
  name: string;
  baseValue: string | null;
  baseLine: number | null;
  variants: { context: string; value: string; line: number; ruleLine: number }[];
}
export interface ContextualToken {
  id: string;
  name: string;
  description: string;
  default: { selector: string; value: string; line: number; ruleLine: number };
  overrides: { selector: string; context: string; schemes: SchemeName[]; value: string; line: number; ruleLine: number }[];
  usage: { line: number; selector: string; selectors: number; property: string; value: string; ruleLine: number }[];
  usageCount: number;
}
export interface ExcludedLegacyRule {
  id: string;
  line: number;
  selector: string;
  reason: string;
  declarationCount: number;
}
export interface DesignTokens {
  schema: number;
  generator: string;
  source: TokenSource;
  summary: Record<string, number>;
  schemes: {
    names: SchemeName[];
    spiceKeys: string[];
    fhKeys: string[];
    spice: Record<SchemeName, Record<string, string>>;
    fh: Record<SchemeName, Record<string, string>>;
    cssVariables: Record<SchemeName, Record<string, string>>;
    sources: {
      jsSpiceLine: number;
      jsFhLine: number;
      cssRootDefaultsLine: number | null;
      cssSchemeLines: Partial<Record<SchemeName, number>>;
    };
    crossCheck: { jsCssEqual: boolean; mismatches: unknown[] };
  };
  baseTokens: BaseToken[];
  responsiveBaseTokens: ResponsiveBaseToken[];
  contextualTokens: ContextualToken[];
  colorLiterals: ColorLiteral[];
  spacing: {
    scale: ScaleToken[];
    fluid: ScaleToken[];
    other: { value: string; lines: number[] }[];
  };
  radii: ScaleToken[];
  shadows: ScaleToken[];
  effects: EffectToken[];
  typography: {
    fontFaces: FontFaceToken[];
    fontFamily: { id: string; value: string; cssVariable: string; line: number; source: string };
    families: TypographyToken[];
    sizes: TypographyToken[];
    weights: TypographyToken[];
    lineHeights: TypographyToken[];
    letterSpacings: TypographyToken[];
    textTransforms: TypographyToken[];
    fontShorthands: TypographyToken[];
  };
  focus: FocusToken[];
  motion: {
    transitions: TransitionToken[];
    animations: AnimationToken[];
    keyframes: KeyframeToken[];
    durations: DurationToken[];
    easings: DurationValue[];
    jsParameters: JsMotionParameter[];
    reducedMotion: ReducedMotionRule[];
  };
  excludedLegacy: ExcludedLegacyRule[];
}

export const TOKENS = tokensData as unknown as DesignTokens;
export const MASTER_SHA256 = TOKENS.source.sha256;
export const SPICE_TOKEN_KEYS = TOKENS.schemes.spiceKeys;
export const FHCC_TOKEN_KEYS = TOKENS.schemes.fhKeys;
export const TOKENS_CSS_RELATIVE_PATH = 'styles/tokens.css';

export function isSchemeName(value: string): value is SchemeName {
  return (SCHEME_NAMES as readonly string[]).includes(value);
}

/** Gibt die 52 CSS-Variablen eines StarryNight-Schemes als Kopie zurück. */
export function getSchemeCssVariables(name: SchemeName): Record<string, string> {
  return { ...TOKENS.schemes.cssVariables[name] };
}

/** Gibt die rohen Scheme-Werte (23 --spice-* und 29 --fh-*) zurück. */
export function getSchemeValues(name: SchemeName): { spice: Record<string, string>; fh: Record<string, string> } {
  return {
    spice: { ...TOKENS.schemes.spice[name] },
    fh: { ...TOKENS.schemes.fh[name] },
  };
}

/** Erzeugt einen CSS-Block für ein Scheme (für spätere Theme-Mechanik, ab F5). */
export function buildSchemeCssBlock(name: SchemeName, selector = `[data-fh-scheme="${name}"]`): string {
  const vars = Object.entries(getSchemeCssVariables(name));
  return `${selector} {\n${vars.map(([key, value]) => `  ${key}: ${value};`).join('\n')}\n}`;
}

export function getTypographyFontFaceCss(): string[] {
  return TOKENS.typography.fontFaces.map(
    (font) => `@font-face { font-family: ${font.family}; src: url('../assets/fonts/${font.file.split('/').pop()}') format('${font.format}'); font-weight: ${font.weight}; font-display: ${font.display}; }`,
  );
}

export default TOKENS;
