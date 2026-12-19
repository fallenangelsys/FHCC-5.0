import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
  appearance: { scheme: 'Sky' as const, motion: false },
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
    expect(def.values.appearance).toEqual({ scheme: 'Base', motion: true });
    expect(validateConfigDocument(def).ok).toBe(true);
  });

  it('validates appearance strictly (seven schemes, motion boolean, no extra fields)', () => {
    const missing = validateConfigValues({ general: validValues.general, modules: validValues.modules });
    expect(missing.ok).toBe(false);
    const badScheme = validateConfigValues({ ...validValues, appearance: { scheme: 'Light', motion: true } });
    expect(badScheme.ok).toBe(false);
    if (!badScheme.ok) expect(badScheme.issues.some((i) => i.path.startsWith('appearance.scheme'))).toBe(true);
    expect(validateConfigValues({ ...validValues, appearance: { scheme: 'Base', motion: 'yes' } }).ok).toBe(false);
    expect(validateConfigValues({ ...validValues, appearance: { scheme: 'Base', motion: true, extra: true } }).ok).toBe(false);
    for (const scheme of ['Base', 'Cotton-candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise']) {
      expect(validateConfigValues({ ...validValues, appearance: { scheme, motion: true } }).ok).toBe(true);
    }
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

  it('migrates a valid schema v1 config explicitly to v2, keeps backup and values, and does not re-migrate', () => {
    const v1 = {
      schemaVersion: 1,
      revision: 3,
      updatedAt: '2026-12-18T09:00:00.000Z',
      values: { general: { language: 'en', minimizeToTray: false, startEngineWithUi: false }, modules: { enabledIds: ['tickets'] } },
    };
    writeFileSync(join(dir, 'config.json'), JSON.stringify(v1), 'utf8');
    const store = new ConfigStore(dir);
    const loaded = store.load();
    expect(loaded.status).toBe('ok');
    if (loaded.status === 'ok') {
      expect(loaded.source).toBe('migrated_v1');
      expect(loaded.config.schemaVersion).toBe(2);
      expect(loaded.config.revision).toBe(3);
      expect(loaded.config.updatedAt).toBe('2026-12-18T09:00:00.000Z');
      expect(loaded.config.values.general).toEqual({ language: 'en', minimizeToTray: false, startEngineWithUi: false });
      expect(loaded.config.values.modules.enabledIds).toEqual(['tickets']);
      expect(loaded.config.values.appearance).toEqual({ scheme: 'Base', motion: true });
    }
    const disk = JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8')) as { schemaVersion: number; revision: number };
    expect(disk.schemaVersion).toBe(2);
    expect(disk.revision).toBe(3);
    expect(JSON.parse(readFileSync(join(dir, 'config.json.bak'), 'utf8'))).toEqual(v1);
    expect(readdirSync(dir).filter((n) => n.includes('.tmp-'))).toEqual([]);
    const again = store.load();
    expect(again.status).toBe('ok');
    if (again.status === 'ok') expect(again.source).toBe('file');
  });

  it('does not migrate an invalid schema v1 config and leaves the file untouched', () => {
    const invalid = { schemaVersion: 1, revision: 1, updatedAt: 'x', values: { general: { language: 'de', minimizeToTray: true, startEngineWithUi: false }, modules: { enabledIds: ['doesNotExist'] } } };
    writeFileSync(join(dir, 'config.json'), JSON.stringify(invalid), 'utf8');
    const store = new ConfigStore(dir);
    expect(store.load().status).toBe('corrupt');
    expect(JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8'))).toEqual(invalid);
    expect(store.save(validValues, 0).status).toBe('corrupt');
  });

  it('persists appearance across a new store instance and rejects invalid appearance without touching the file', () => {
    const store = new ConfigStore(dir);
    store.load();
    const saved = store.save({ ...validValues, appearance: { scheme: 'Sunrise', motion: false } }, 0);
    expect(saved.status).toBe('ok');
    const before = readFileSync(join(dir, 'config.json'), 'utf8');
    const invalid = store.save({ ...validValues, appearance: { scheme: 'Neon', motion: false } as never }, 1);
    expect(invalid.status).toBe('validation_error');
    expect(readFileSync(join(dir, 'config.json'), 'utf8')).toBe(before);
    const reopened = new ConfigStore(dir).load();
    expect(reopened.status).toBe('ok');
    if (reopened.status === 'ok') {
      expect(reopened.config.values.appearance).toEqual({ scheme: 'Sunrise', motion: false });
      expect(reopened.config.revision).toBe(1);
    }
  });

  it('reports a storage error when the default config cannot be created', () => {
    const fileAsDir = join(dir, 'not-a-directory');
    writeFileSync(fileAsDir, 'blockiert', 'utf8');
    const store = new ConfigStore(fileAsDir);
    const loaded = store.load();
    expect(loaded.status).toBe('storage_error');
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

  it('F3-AUD-01: lädt eine beschädigte Hauptdatei nie über ein gültiges v1-Backup; Wiederherstellung lässt das Backup intakt', () => {
    const v1 = {
      schemaVersion: 1,
      revision: 3,
      updatedAt: '2026-12-18T09:00:00.000Z',
      values: { general: { language: 'en', minimizeToTray: false, startEngineWithUi: false }, modules: { enabledIds: ['tickets'] } },
    };
    const backupRaw = `${JSON.stringify(v1)}\n`;
    writeFileSync(join(dir, 'config.json.bak'), backupRaw, 'utf8');
    writeFileSync(join(dir, 'config.json'), '{ kaputt', 'utf8');
    const store = new ConfigStore(dir);

    expect(store.load().status).toBe('corrupt');
    expect(store.save(validValues, 3).status).toBe('corrupt');
    expect(readFileSync(join(dir, 'config.json.bak'), 'utf8')).toBe(backupRaw);
    expect(readFileSync(join(dir, 'config.json'), 'utf8')).toBe('{ kaputt');

    const recovered = store.recoverFromBackup();
    expect(recovered.status).toBe('ok');
    if (recovered.status === 'ok') {
      expect(recovered.config.schemaVersion).toBe(2);
      expect(recovered.config.revision).toBe(3);
      expect(recovered.config.updatedAt).toBe('2026-12-18T09:00:00.000Z');
      expect(recovered.config.values.general).toEqual(v1.values.general);
      expect(recovered.config.values.modules.enabledIds).toEqual(['tickets']);
      expect(recovered.config.values.appearance).toEqual({ scheme: 'Base', motion: true });
    }
    // Backup bleibt unverändert (Integrität nach der Wiederherstellung).
    expect(readFileSync(join(dir, 'config.json.bak'), 'utf8')).toBe(backupRaw);
    const main = JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8')) as { schemaVersion: number; revision: number };
    expect(main.schemaVersion).toBe(2);
    expect(main.revision).toBe(3);
    const loaded = store.load();
    expect(loaded.status).toBe('ok');
    if (loaded.status === 'ok') {
      expect(loaded.source).toBe('file');
      expect(loaded.config.revision).toBe(3);
    }
    expect(readdirSync(dir).filter((n) => n.includes('.tmp-'))).toEqual([]);
  });

  it('F3-AUD-01: stellt ein gültiges v1-Backup auch bei fehlender Hauptdatei wieder her und lässt das Backup unverändert', () => {
    const v1 = {
      schemaVersion: 1,
      revision: 5,
      updatedAt: '2026-12-18T09:30:00.000Z',
      values: { general: { language: 'de', minimizeToTray: true, startEngineWithUi: false }, modules: { enabledIds: [] } },
    };
    const backupRaw = JSON.stringify(v1);
    writeFileSync(join(dir, 'config.json.bak'), backupRaw, 'utf8');
    const store = new ConfigStore(dir);
    expect(store.recoverFromBackup().status).toBe('ok');
    expect(readFileSync(join(dir, 'config.json.bak'), 'utf8')).toBe(backupRaw);
    const loaded = store.load();
    expect(loaded.status).toBe('ok');
    if (loaded.status === 'ok') {
      expect(loaded.source).toBe('file');
      expect(loaded.config.revision).toBe(5);
      expect(loaded.config.values.appearance).toEqual({ scheme: 'Base', motion: true });
    }
    expect(readdirSync(dir).filter((n) => n.includes('.tmp-'))).toEqual([]);
  });

  it('F3-AUD-01: Schreibfehler bei der Wiederherstellung lässt das v1-Backup unverändert', () => {
    const v1 = {
      schemaVersion: 1,
      revision: 2,
      updatedAt: '2026-12-18T09:45:00.000Z',
      values: { general: { language: 'de', minimizeToTray: true, startEngineWithUi: false }, modules: { enabledIds: ['tickets'] } },
    };
    const backupRaw = JSON.stringify(v1);
    writeFileSync(join(dir, 'config.json.bak'), backupRaw, 'utf8');
    // Hauptpfad ist ein Verzeichnis: atomares Umbenennen muss fehlschlagen.
    mkdirSync(join(dir, 'config.json'));
    const store = new ConfigStore(dir);
    const recovered = store.recoverFromBackup();
    expect(recovered.status).toBe('storage_error');
    expect(readFileSync(join(dir, 'config.json.bak'), 'utf8')).toBe(backupRaw);
    expect(readdirSync(dir).filter((n) => n.includes('.tmp-'))).toEqual([]);
  });

  it('F3-AUD-01: Schreibfehler bei der v1-Übernahme lässt die v1-Hauptdatei unverändert', () => {
    const v1 = {
      schemaVersion: 1,
      revision: 4,
      updatedAt: '2026-12-18T09:50:00.000Z',
      values: { general: { language: 'en', minimizeToTray: false, startEngineWithUi: false }, modules: { enabledIds: ['tickets'] } },
    };
    const mainRaw = JSON.stringify(v1);
    writeFileSync(join(dir, 'config.json'), mainRaw, 'utf8');
    // Sicherungspfad ist ein Verzeichnis: Schreiben der Sicherung schlägt fehl.
    mkdirSync(join(dir, 'config.json.bak'));
    const store = new ConfigStore(dir);
    const loaded = store.load();
    expect(loaded.status).toBe('storage_error');
    expect(readFileSync(join(dir, 'config.json'), 'utf8')).toBe(mainRaw);
    expect(readdirSync(dir).filter((n) => n.includes('.tmp-'))).toEqual([]);
  });
});
