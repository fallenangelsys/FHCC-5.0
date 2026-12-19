import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  CONFIG_SCHEMA_VERSION,
  createDefaultConfig,
  validateConfigDocument,
  validateConfigValues,
} from '../src/index.js';
import { ConfigStore, atomicWriteJson } from '../src/node.js';

let dir: string;
const validValues = {
  general: { language: 'en' as const, minimizeToTray: false, startEngineWithUi: false as const },
  modules: { enabledIds: ['tickets', 'logging'] },
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'fhcc5-config-test-'));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

describe('configuration validation', () => {
  it('creates explicit defaults', () => {
    const def = createDefaultConfig();
    expect(def.schemaVersion).toBe(CONFIG_SCHEMA_VERSION);
    expect(def.revision).toBe(0);
    expect(def.values.general.startEngineWithUi).toBe(false);
    expect(validateConfigDocument(def).ok).toBe(true);
  });

  it('rejects unknown module IDs, duplicates and wrong types', () => {
    const unknown = validateConfigValues({ ...validValues, modules: { enabledIds: ['doesNotExist'] } });
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(unknown.issues[0]?.path).toBe('modules.enabledIds.0');
    const duplicate = validateConfigValues({ ...validValues, modules: { enabledIds: ['tickets', 'tickets'] } });
    expect(duplicate.ok).toBe(false);
    const wrongType = validateConfigValues({ ...validValues, general: { ...validValues.general, minimizeToTray: 'yes' } });
    expect(wrongType.ok).toBe(false);
  });
});

describe('ConfigStore (atomic persistence)', () => {
  it('creates the default file once and loads it afterwards', () => {
    const store = new ConfigStore(dir, { now: () => new Date('2026-12-18T10:00:00.000Z') });
    const first = store.load();
    expect(first.status).toBe('ok');
    if (first.status === 'ok') {
      expect(first.source).toBe('default_created');
      expect(first.config.revision).toBe(0);
    }
    const second = store.load();
    expect(second.status).toBe('ok');
    if (second.status === 'ok') expect(second.source).toBe('file');
  });

  it('saves with optimistic concurrency, persists and creates a backup', () => {
    let tick = 0;
    const store = new ConfigStore(dir, { now: () => new Date(Date.UTC(2026, 11, 18, 10, 0, tick++)) });
    expect(store.load().status).toBe('ok');
    const saved = store.save(validValues, 0);
    expect(saved.status).toBe('ok');
    if (saved.status === 'ok') {
      expect(saved.config.revision).toBe(1);
      expect(saved.config.values.general.language).toBe('en');
    }
    const conflict = store.save(validValues, 0);
    expect(conflict).toEqual({ status: 'conflict', currentRevision: 1 });
    const disk = JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8')) as { revision: number };
    expect(disk.revision).toBe(1);
    const backup = JSON.parse(readFileSync(join(dir, 'config.json.bak'), 'utf8')) as { revision: number };
    expect(backup.revision).toBe(0);
    const leftovers = readdirSync(dir).filter((n) => n.includes('.tmp-'));
    expect(leftovers).toEqual([]);
  });

  it('does not touch the file when validation fails', () => {
    const store = new ConfigStore(dir);
    store.load();
    const before = readFileSync(join(dir, 'config.json'), 'utf8');
    const result = store.save({ ...validValues, modules: { enabledIds: ['unknownModule'] } }, 0);
    expect(result.status).toBe('validation_error');
    expect(readFileSync(join(dir, 'config.json'), 'utf8')).toBe(before);
  });

  it('never overwrites corrupted config and can recover from backup', () => {
    const store = new ConfigStore(dir);
    store.load();
    expect(store.save(validValues, 0).status).toBe('ok');
    writeFileSync(join(dir, 'config.json'), '{ kaputt', 'utf8');
    const loaded = store.load();
    expect(loaded.status).toBe('corrupt');
    expect(store.save(validValues, 1).status).toBe('corrupt');
    expect(readFileSync(join(dir, 'config.json'), 'utf8')).toBe('{ kaputt');
    const recovered = store.recoverFromBackup();
    expect(recovered.status).toBe('ok');
    if (recovered.status === 'ok') expect(recovered.config.revision).toBe(0);
    expect(store.load().status).toBe('ok');
  });

  it('reports unsupported schema versions without overwriting them', () => {
    writeFileSync(join(dir, 'config.json'), JSON.stringify({ schemaVersion: 99, revision: 4, updatedAt: 'x', values: validValues }), 'utf8');
    const store = new ConfigStore(dir);
    const loaded = store.load();
    expect(loaded).toEqual({ status: 'unsupported_version', foundVersion: '99' });
    expect(store.save(validValues, 4)).toEqual({ status: 'unsupported_version', foundVersion: '99' });
  });

  it('writes atomically and leaves no temp files behind', () => {
    const target = join(dir, 'atomic.json');
    atomicWriteJson(target, { ok: true });
    atomicWriteJson(target, { ok: false });
    expect(JSON.parse(readFileSync(target, 'utf8'))).toEqual({ ok: false });
    expect(readdirSync(dir).filter((n) => n.includes('.tmp-'))).toEqual([]);
  });
});
