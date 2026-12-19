import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  deriveDiscordState,
  deriveEngineProcessState,
  deriveStatusSnapshot,
  describeStatus,
  isStale,
  makeError,
  normalizeUnknownError,
  userMessageFor,
} from '../src/index.js';
import { RotatingLogger } from '../src/logger.js';
import type { EngineStatusData } from '@fhcc5/contracts';

function status(overrides: Partial<EngineStatusData> = {}): EngineStatusData {
  return {
    testMode: true,
    environmentLabel: 'TEST',
    instanceId: 'instance-1',
    pid: 1234,
    engineVersion: '0.3.0',
    protocolVersion: 1,
    startedAt: '2026-12-18T10:00:00.000Z',
    uptimeMs: 1000,
    lifecycle: 'running',
    discord: { state: 'disconnected', lastChangedAt: null, detail: null },
    simulatedError: null,
    ...overrides,
  };
}

describe('status model', () => {
  it('distinguishes a reachable engine from an active Discord connection', () => {
    const snap = deriveStatusSnapshot({ engine: status(), error: null, receivedAt: '2026-12-18T10:00:05.000Z', nowMs: Date.parse('2026-12-18T10:00:06.000Z') });
    expect(snap.engineProcess).toBe('running');
    expect(snap.discord).toBe('disconnected');
    expect(snap.dataFreshness).toBe('fresh');
    expect(describeStatus(snap).headline).toBe('Engine aktiv – Discord getrennt');
    const connected = deriveStatusSnapshot({ engine: status({ discord: { state: 'connected', lastChangedAt: null, detail: null } }), error: null, receivedAt: '2026-12-18T10:00:05.000Z', nowMs: Date.parse('2026-12-18T10:00:06.000Z') });
    expect(describeStatus(connected).headline).toBe('Engine aktiv – Discord verbunden');
  });

  it('maps unreachable, stopped and incompatible errors without calling them stopped/success', () => {
    expect(deriveEngineProcessState(null, makeError('ENGINE_UNAVAILABLE', 'x'))).toBe('unreachable');
    expect(deriveEngineProcessState(null, makeError('ENGINE_STATE_MISSING', 'x'))).toBe('stopped');
    expect(deriveEngineProcessState(null, makeError('ENGINE_INCOMPATIBLE_PROTOCOL', 'x'))).toBe('incompatible');
    expect(deriveEngineProcessState(null, null)).toBe('unknown');
    expect(deriveDiscordState(null, 'unreachable')).toBe('unknown');
    const snap = deriveStatusSnapshot({ engine: null, error: makeError('ENGINE_TIMEOUT', 'x'), receivedAt: null, nowMs: Date.now() });
    expect(snap.discord).toBe('unknown');
    expect(snap.dataFreshness).toBe('unknown');
    expect(describeStatus(snap).tone).toBe('warn');
  });

  it('marks old data as stale and simulated errors as errors', () => {
    const engine = status({ simulatedError: { active: true, code: 'SIM', message: 'Test' } });
    const snap = deriveStatusSnapshot({ engine, error: null, receivedAt: '2026-12-18T09:59:00.000Z', nowMs: Date.parse('2026-12-18T10:00:06.000Z') });
    expect(snap.dataFreshness).toBe('stale');
    expect(isStale('2026-12-18T09:59:00.000Z', Date.parse('2026-12-18T10:00:06.000Z'))).toBe(true);
    expect(describeStatus(snap).tone).toBe('error');
  });

  it('normalizes unknown errors without losing known codes', () => {
    const known = normalizeUnknownError({ code: 'ENGINE_TIMEOUT', message: 'timeout', requestId: 'req-12345678' });
    expect(known.code).toBe('ENGINE_TIMEOUT');
    expect(known.retryable).toBe(true);
    expect(known.requestId).toBe('req-12345678');
    expect(userMessageFor(known)).toContain('nicht rechtzeitig');
    const unknown = normalizeUnknownError('kaputt');
    expect(unknown.code).toBe('INTERNAL_ERROR');
    expect(unknown.retryable).toBe(false);
  });
});

describe('rotating redacting logger', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'fhcc5-log-test-'));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  });

  it('writes structured timestamps, correlation IDs and redacts secrets', () => {
    const file = join(dir, 'logs', 'engine.log');
    const logger = new RotatingLogger({ filePath: file, source: 'test-source', now: () => new Date('2026-12-18T12:00:00.000Z') });
    logger.info('Anfrage mit Bearer syntheticTestSecret123', 'req-abcdefgh', { token: 'synthetic-secret', authorization: 'Bearer syntheticOther456', safe: 'sichtbar' });
    const raw = readFileSync(file, 'utf8');
    expect(raw).not.toContain('syntheticTestSecret123');
    expect(raw).not.toContain('synthetic-secret');
    expect(raw).not.toContain('syntheticOther456');
    const record = JSON.parse(raw.trim()) as { ts: string; level: string; source: string; correlationId: string; data: Record<string, unknown> };
    expect(record.ts).toBe('2026-12-18T12:00:00.000Z');
    expect(record.level).toBe('info');
    expect(record.source).toBe('test-source');
    expect(record.correlationId).toBe('req-abcdefgh');
    expect(record.data.token).toBe('[REDACTED]');
    expect(record.data.safe).toBe('sichtbar');
  });

  it('rotates logs and stays within maxFiles and maxBytes', () => {
    const file = join(dir, 'rotate.log');
    const logger = new RotatingLogger({ filePath: file, maxBytes: 700, maxFiles: 3, source: 'test' });
    for (let i = 0; i < 40; i++) logger.info(`Ereignis Nummer ${i} mit etwas Text`, `req-${String(i).padStart(8, '0')}`, { index: i });
    const files = readdirSync(dir).filter((n) => n.startsWith('rotate.log'));
    expect(files.length).toBeLessThanOrEqual(3);
    expect(files.length).toBeGreaterThanOrEqual(2);
    for (const f of files) expect(statSync(join(dir, f)).size).toBeLessThanOrEqual(700);
    const latest = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { message: string });
    expect(latest.some((r) => r.message.includes('Ereignis Nummer 39'))).toBe(true);
  });
});
