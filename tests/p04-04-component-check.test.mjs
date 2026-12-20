import test from 'node:test';
import assert from 'node:assert/strict';
import { validateContrastCompleteness } from '../scripts/lib/component-check-validation.mjs';
import { parseCssColor } from '../scripts/lib/design-token-color.mjs';

function sampleMeasurement(scheme, context, overrides = {}) {
  return {
    scheme,
    context,
    text: 'Probe',
    ratio: 5.5,
    ratioRaw: 5.5,
    required: 4.5,
    pass: true,
    errors: [],
    ...overrides,
  };
}

const expectedSchemes = ['Base', 'Forest'];
const expectedPerScheme = { showcase: 1, hover: 1 };

test('P04-04 Kontrastprüfung: vollständige Messmenge besteht, leere oder unvollständige niemals', () => {
  const complete = expectedSchemes.flatMap((scheme) => [
    sampleMeasurement(scheme, 'showcase'),
    sampleMeasurement(scheme, 'hover'),
  ]);
  const ok = validateContrastCompleteness({
    raw: complete,
    expectedSchemes,
    expectedPerScheme,
    requiredStates: ['hover'],
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.total, 4);

  const empty = validateContrastCompleteness({
    raw: [],
    expectedSchemes,
    expectedPerScheme,
    requiredStates: ['hover'],
  });
  assert.equal(empty.ok, false);
  assert.ok(empty.errors.some((e) => e.includes('Leere Messmenge')));

  const missingPosition = validateContrastCompleteness({
    raw: [sampleMeasurement('Base', 'showcase')],
    expectedSchemes,
    expectedPerScheme,
    requiredStates: ['hover'],
  });
  assert.equal(missingPosition.ok, false);
  assert.ok(missingPosition.errors.some((e) => e.includes('Forest')));
  assert.ok(missingPosition.errors.some((e) => e.includes('erwartet 1')));

  const missingState = validateContrastCompleteness({
    raw: expectedSchemes.map((scheme) => sampleMeasurement(scheme, 'showcase')),
    expectedSchemes,
    expectedPerScheme,
    requiredStates: ['hover'],
  });
  assert.equal(missingState.ok, false);
  assert.ok(missingState.errors.some((e) => e.includes('hover')));
});

test('P04-04 Kontrastprüfung: nicht endliche oder fehlerhafte Messwerte werden niemals PASS', () => {
  const nonFinite = expectedSchemes.flatMap((scheme) => [
    sampleMeasurement(scheme, 'showcase', { ratio: null, ratioRaw: null }),
    sampleMeasurement(scheme, 'hover'),
  ]);
  const result = validateContrastCompleteness({
    raw: nonFinite,
    expectedSchemes,
    expectedPerScheme,
    requiredStates: ['hover'],
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.includes('nicht endliche')));
  assert.equal(result.failures, 2);

  const hiddenError = expectedSchemes.flatMap((scheme) => [
    sampleMeasurement(scheme, 'showcase', { errors: ['unsupported-background-image'], pass: true }),
    sampleMeasurement(scheme, 'hover'),
  ]);
  const result2 = validateContrastCompleteness({
    raw: hiddenError,
    expectedSchemes,
    expectedPerScheme,
    requiredStates: ['hover'],
  });
  assert.equal(result2.ok, false);
  assert.equal(result2.failures, 2);
  assert.ok(result2.errors.some((e) => e.includes('pass widerspricht Messwert')));
});

test('P04-04 Kontrastprüfung: strenge Farbnormalisierung verarbeitet Prozent-Alpha und lehnt Unbekanntes ab', () => {
  const half = parseCssColor('rgb(0 0 0 / 50%)');
  assert.equal(half.ok, true);
  assert.equal(half.a, 0.5);
  const halfComma = parseCssColor('rgba(255, 255, 255, 0.5)');
  assert.equal(halfComma.ok, true);
  assert.equal(halfComma.a, 0.5);
  assert.equal(parseCssColor('#ffffff').ok, true);
  for (const invalid of ['color(srgb 1 0 0)', 'oklch(0.6 0.1 20)', 'garbage', 'rgb(0 0 0 / abc)', 'rgb(NaN 0 0)']) {
    const parsed = parseCssColor(invalid);
    assert.equal(parsed.ok, false, `muss abgelehnt werden: ${invalid}`);
    assert.equal(typeof parsed.error, 'string');
  }
});
