import { describe, expect, it } from 'vitest';
import { formatBytes, formatMs, formatPercent, formatUptime, newRequestId, redactSecrets, redactValue, round, truncate } from '../src/index.js';

describe('shared utilities', () => {
  it('never formats missing values as zero', () => {
    expect(formatBytes(null)).toBe('Unbekannt');
    expect(formatBytes(undefined)).toBe('Unbekannt');
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatMs(null)).toBe('Unbekannt');
    expect(formatMs(0)).toBe('0 ms');
    expect(formatPercent(NaN)).toBe('Unbekannt');
    expect(formatUptime(null)).toBe('Unbekannt');
    expect(formatUptime(65_000)).toBe('1 min 5 s');
  });

  it('rounds and truncates predictably', () => {
    expect(round(1.005, 2)).toBe(1.01);
    expect(round(Number.NaN)).toBeNaN();
    expect(truncate('abcdef', 4)).toBe('abc…');
  });

  it('generates request IDs of valid length', () => {
    const id = newRequestId();
    expect(id.length).toBeGreaterThanOrEqual(8);
    expect(id.length).toBeLessThanOrEqual(64);
    expect(id).not.toBe(newRequestId());
  });

  it('redacts bearer tokens and secret fields', () => {
    const text = redactSecrets('Authorization: Bearer syntheticSecretValue123');
    expect(text).not.toContain('syntheticSecretValue123');
    expect(text).toContain('[REDACTED]');
    const value = redactValue({ token: 'synthetic-value', nested: { password: 'hidden', ok: 'visible' } }) as Record<string, unknown>;
    expect(value.token).toBe('[REDACTED]');
    expect((value.nested as Record<string, unknown>).password).toBe('[REDACTED]');
    expect((value.nested as Record<string, unknown>).ok).toBe('visible');
  });
});
