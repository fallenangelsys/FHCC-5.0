import { describe, expect, it } from 'vitest';
import {
  ConfigDocumentSchema,
  ConfigUpdateRequestSchema,
  ConfigValuesSchema,
  MODULE_COUNT,
  MODULE_REGISTRY,
  MODULE_CATEGORIES,
  PROTOCOL_VERSION,
  StatusResponseSchema,
  getModuleDescriptor,
  moduleCountByClass,
  TestEventRequestSchema,
  ShutdownRequestSchema,
  ErrorEnvelopeSchema,
  ROUTES,
} from '../src/index.js';

describe('module registry', () => {
  it('contains exactly 33 unique modules with the documented classification', () => {
    expect(MODULE_REGISTRY).toHaveLength(MODULE_COUNT);
    expect(new Set(MODULE_REGISTRY.map((m) => m.id)).size).toBe(33);
    expect(moduleCountByClass()).toEqual({ A: 7, B: 19, C: 1, F: 6 });
  });

  it('defines all required metadata fields for every module', () => {
    for (const m of MODULE_REGISTRY) {
      expect(m.id).toMatch(/^[a-z][A-Za-z0-9]*$/);
      expect(m.displayName.length).toBeGreaterThan(2);
      expect(m.description.length).toBeGreaterThan(10);
      expect(MODULE_CATEGORIES).toContain(m.category);
      expect(m.icon.length).toBeGreaterThan(0);
      expect(m.route).toBe(`/modules/${m.id}`);
      expect(m.configSchema.schemaVersion).toBe(1);
      expect(Array.isArray(m.configSchema.fields)).toBe(true);
      expect(m.permissions).toEqual([`module.${m.id}.view`, `module.${m.id}.configure`]);
      expect(Array.isArray(m.dependencies)).toBe(true);
      expect(m.implementationStatus).toBe('registered_only');
      expect(getModuleDescriptor(m.id)?.id).toBe(m.id);
    }
  });

  it('keeps advancedDiscord out of the functional module registry', () => {
    expect(getModuleDescriptor('advancedDiscord')).toBeUndefined();
    expect(getModuleDescriptor('boostRoles')?.classification).toBe('C');
  });
});

describe('API contracts', () => {
  it('validates config values strictly', () => {
    const valid = {
      general: { language: 'de', minimizeToTray: true, startEngineWithUi: false },
      modules: { enabledIds: ['tickets'] },
      appearance: { scheme: 'Base', motion: true },
    };
    expect(ConfigValuesSchema.safeParse(valid).success).toBe(true);
    expect(ConfigValuesSchema.safeParse({ ...valid, extra: true }).success).toBe(false);
    expect(ConfigValuesSchema.safeParse({ ...valid, general: { ...valid.general, language: 'fr' } }).success).toBe(false);
    expect(ConfigValuesSchema.safeParse({ ...valid, general: { ...valid.general, startEngineWithUi: true } }).success).toBe(false);
    const { appearance: _appearance, ...withoutAppearance } = valid;
    expect(ConfigValuesSchema.safeParse(withoutAppearance).success).toBe(false);
    expect(ConfigValuesSchema.safeParse({ ...valid, appearance: { scheme: 'Light', motion: true } }).success).toBe(false);
    expect(ConfigValuesSchema.safeParse({ ...valid, appearance: { scheme: 'Base', motion: 'yes' } }).success).toBe(false);
    expect(ConfigValuesSchema.safeParse({ ...valid, appearance: { scheme: 'Base', motion: true, extra: 1 } }).success).toBe(false);
    for (const scheme of ['Base', 'Cotton-candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise']) {
      expect(ConfigValuesSchema.safeParse({ ...valid, appearance: { scheme, motion: false } }).success).toBe(true);
    }
    expect(ConfigUpdateRequestSchema.safeParse({ expectedRevision: 0, values: valid }).success).toBe(true);
    expect(ConfigUpdateRequestSchema.safeParse({ expectedRevision: -1, values: valid }).success).toBe(false);
  });

  it('validates versioned config documents', () => {
    const doc = { schemaVersion: 2, revision: 2, updatedAt: '2026-12-18T00:00:00.000Z', values: { general: { language: 'en', minimizeToTray: false, startEngineWithUi: false }, modules: { enabledIds: [] }, appearance: { scheme: 'Sky', motion: false } } };
    expect(ConfigDocumentSchema.safeParse(doc).success).toBe(true);
    expect(ConfigDocumentSchema.safeParse({ ...doc, schemaVersion: 1 }).success).toBe(false);
    expect(ConfigDocumentSchema.safeParse({ ...doc, schemaVersion: 3 }).success).toBe(false);
  });

  it('rejects response envelopes without request ID or with wrong shape', () => {
    const data = {
      testMode: true, environmentLabel: 'TEST', instanceId: 'abc', pid: 1, engineVersion: '0.3.0', protocolVersion: PROTOCOL_VERSION,
      startedAt: '2026-12-18T00:00:00.000Z', uptimeMs: 5, lifecycle: 'running',
      discord: { state: 'disconnected', lastChangedAt: null, detail: null }, simulatedError: null,
    };
    expect(StatusResponseSchema.safeParse({ requestId: 'req-12345678', protocolVersion: 1, data }).success).toBe(true);
    expect(StatusResponseSchema.safeParse({ protocolVersion: 1, data }).success).toBe(false);
    expect(StatusResponseSchema.safeParse({ requestId: 'req-12345678', protocolVersion: 1, data: { ...data, testMode: false } }).success).toBe(false);
    expect(StatusResponseSchema.safeParse({ requestId: 'req-12345678', protocolVersion: 1, data: { ...data, discord: { state: 'active' } } }).success).toBe(false);
  });

  it('validates test event and shutdown inputs', () => {
    expect(TestEventRequestSchema.safeParse({ type: 'discord.connect' }).success).toBe(true);
    expect(TestEventRequestSchema.safeParse({ type: 'delete-all-roles' }).success).toBe(false);
    expect(ShutdownRequestSchema.safeParse({ confirm: 'STOP_TEST_ENGINE' }).success).toBe(true);
    expect(ShutdownRequestSchema.safeParse({ confirm: 'yes' }).success).toBe(false);
    expect(ErrorEnvelopeSchema.safeParse({ requestId: null, error: { code: 'UNAUTHORIZED', message: 'x' } }).success).toBe(true);
    expect(Object.values(ROUTES).every((r) => r.startsWith('/api/v1/'))).toBe(true);
  });
});
