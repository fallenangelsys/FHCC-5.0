/**
 * FHCC 5.0 – atomare Konfigurationsspeicherung (Node.js).
 * Schreibt über temporäre Datei + fsync + Umbenennen, sichert den vorherigen
 * Stand als .bak und überschreibt beschädigte/neuere Dateien nie ungefragt.
 *
 * F3-AUD-01: Lesende Prüfung und schreibende Schritte sind strikt getrennt.
 * Eine Datei wird immer erst vollständig gelesen und validiert; geschrieben
 * wird nur auf Grundlage eines gültigen Dokuments. Eine gültige Sicherung wird
 * nie durch eine beschädigte Hauptdatei ersetzt. Beim Wiederherstellen einer
 * gültigen Schema-v1-Sicherung bleibt die Sicherung selbst unverändert.
 */
import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeSync,
} from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import {
  CONFIG_SCHEMA_VERSION,
  ConfigDocumentSchema,
  cloneConfigValues,
  createDefaultConfig,
  migrateConfigDocumentV1,
  validateConfigValues,
  validateConfigDocument,
  type ConfigDocument,
  type ConfigLoadResult,
  type ConfigSaveResult,
  type ConfigValues,
} from './index.js';

export interface ConfigStoreOptions {
  now?: () => Date;
}

/** Schreibt Text atomar: temporäre Datei im selben Verzeichnis, fsync, rename. */
function atomicWriteRaw(filePath: string, text: string): void {
  const bytes = Buffer.from(text, 'utf8');
  mkdirSync(join(filePath, '..'), { recursive: true });
  const tmpPath = `${filePath}.tmp-${process.pid}-${randomBytes(6).toString('hex')}`;
  let fd: number | null = null;
  try {
    fd = openSync(tmpPath, 'wx', 0o600);
    writeSync(fd, bytes, 0, bytes.length, 0);
    fsyncSync(fd);
    closeSync(fd);
    fd = null;
    renameSync(tmpPath, filePath);
  } catch (error) {
    if (fd !== null) {
      try { closeSync(fd); } catch { /* ignorieren */ }
    }
    try { rmSync(tmpPath, { force: true }); } catch { /* ignorieren */ }
    throw error;
  }
}

/** Schreibt JSON atomar: temporäre Datei im selben Verzeichnis, fsync, rename. */
export function atomicWriteJson(filePath: string, value: unknown): void {
  atomicWriteRaw(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

/**
 * Ergebnis der rein lesenden Prüfung einer Datei. `legacyV1` markiert eine
 * gültige Schema-v1-Datei, die in `config` bereits auf Schema v2 übernommen,
 * aber noch nicht geschrieben wurde.
 */
type InspectResult =
  | { status: 'ok'; config: ConfigDocument; raw: string; legacyV1: boolean }
  | { status: 'corrupt'; message: string }
  | { status: 'unsupported_version'; foundVersion: string }
  | { status: 'storage_error'; message: string };

export class ConfigStore {
  readonly filePath: string;
  readonly backupPath: string;
  private readonly now: () => Date;

  constructor(readonly dataDir: string, options: ConfigStoreOptions = {}) {
    this.filePath = join(dataDir, 'config.json');
    this.backupPath = join(dataDir, 'config.json.bak');
    this.now = options.now ?? (() => new Date());
  }

  /** Liest die Konfiguration. Fehlt sie, wird einmalig der Standard angelegt. */
  load(): ConfigLoadResult {
    if (!existsSync(this.filePath)) {
      const config = createDefaultConfig(0, this.now().toISOString());
      try {
        mkdirSync(this.dataDir, { recursive: true });
        atomicWriteJson(this.filePath, config);
        return { status: 'ok', config, source: 'default_created' };
      } catch (error) {
        return { status: 'storage_error', message: `Standardkonfiguration konnte nicht angelegt werden: ${describeFsError(error)}` };
      }
    }
    const inspected = this.inspectFile(this.filePath);
    if (inspected.status !== 'ok') {
      if (inspected.status === 'storage_error') {
        return { status: 'storage_error', message: inspected.message };
      }
      return inspected;
    }
    if (inspected.legacyV1) {
      return this.commitMigration(inspected.config, inspected.raw);
    }
    return { status: 'ok', config: inspected.config, source: 'file' };
  }

  /**
   * Schreibt die übernommene v2-Konfiguration atomar und sichert vorher die
   * gültige v1-Hauptdatei. Schlägt ein Schreibschritt fehl, bleibt die
   * v1-Hauptdatei unverändert; eine gültige vorhandene Sicherung wird nicht
   * mit einem beschädigten Inhalt überschrieben.
   */
  private commitMigration(migrated: ConfigDocument, legacyRaw: string): ConfigLoadResult {
    try {
      this.writeBackupIfSafe(legacyRaw);
      atomicWriteJson(this.filePath, migrated);
      return { status: 'ok', config: migrated, source: 'migrated_v1' };
    } catch (error) {
      return { status: 'storage_error', message: `Konfiguration (Schema 1) konnte nicht auf Schema 2 übernommen werden: ${describeFsError(error)}` };
    }
  }

  /**
   * Sichert den zuvor validierten Rohinhalt atomar als .bak. Der Aufrufer
   * übergibt ausschließlich bereits als gültig geprüfte Inhalte.
   */
  private writeBackupIfSafe(validRaw: string): void {
    atomicWriteRaw(this.backupPath, validRaw);
  }

  /** Speichert neue Werte mit Optimistic Concurrency (expectedRevision). */
  save(valuesInput: unknown, expectedRevision: number): ConfigSaveResult {
    const validation = validateConfigValues(valuesInput);
    if (!validation.ok) return { status: 'validation_error', issues: validation.issues };
    const current = this.load();
    if (current.status !== 'ok') return current;
    if (current.config.revision !== expectedRevision) {
      return { status: 'conflict', currentRevision: current.config.revision };
    }
    const next: ConfigDocument = {
      schemaVersion: CONFIG_SCHEMA_VERSION,
      revision: current.config.revision + 1,
      updatedAt: this.now().toISOString(),
      values: cloneConfigValues(validation.value),
    };
    try {
      mkdirSync(this.dataDir, { recursive: true });
      // Nur eine lesend als gültig bestätigte Hauptdatei wird zur Sicherung.
      const main = this.inspectFile(this.filePath);
      if (main.status !== 'ok' || main.legacyV1) {
        return { status: 'storage_error', message: 'Konfiguration konnte nicht gespeichert werden: Hauptdatei nicht gültig lesbar.' };
      }
      this.writeBackupIfSafe(main.raw);
      atomicWriteJson(this.filePath, next);
      return { status: 'ok', config: next };
    } catch (error) {
      return { status: 'storage_error', message: `Konfiguration konnte nicht gespeichert werden: ${describeFsError(error)}` };
    }
  }

  /**
   * Stellt die letzte Sicherung wieder her. Die Sicherung wird zuerst rein
   * lesend geprüft und nie verändert. Eine gültige Schema-v1-Sicherung wird
   * in den aktuellen Schemastand übernommen und atomar in die Hauptdatei
   * geschrieben; die Sicherung selbst bleibt unverändert erhalten.
   */
  recoverFromBackup(): ConfigSaveResult {
    if (!existsSync(this.backupPath)) {
      return { status: 'storage_error', message: 'Keine Sicherungskopie der Konfiguration vorhanden.' };
    }
    const backup = this.inspectFile(this.backupPath);
    if (backup.status === 'ok') {
      try {
        atomicWriteJson(this.filePath, backup.config);
        return { status: 'ok', config: backup.config };
      } catch (error) {
        return { status: 'storage_error', message: `Wiederherstellung fehlgeschlagen: ${describeFsError(error)}` };
      }
    }
    if (backup.status === 'corrupt') return { status: 'corrupt', message: `Sicherungskopie beschädigt: ${backup.message}` };
    if (backup.status === 'unsupported_version') return { status: 'unsupported_version', foundVersion: backup.foundVersion };
    return { status: 'storage_error', message: backup.message };
  }

  /**
   * Rein lesende Prüfung einer Konfigurationsdatei. Führt keine Schreib-,
   * Kopier- oder Umbenennoperationen aus. Eine gültige Schema-v1-Datei wird
   * im Speicher auf v2 übernommen und als `legacyV1` gekennzeichnet.
   */
  private inspectFile(path: string): InspectResult {
    let raw: string;
    try {
      raw = readFileSync(path, 'utf8');
    } catch (error) {
      return { status: 'storage_error', message: `Konfigurationsdatei nicht lesbar: ${describeFsError(error)}` };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { status: 'corrupt', message: 'Konfigurationsdatei enthält kein gültiges JSON.' };
    }
    const version = parsed && typeof parsed === 'object' && 'schemaVersion' in parsed
      ? (parsed as { schemaVersion?: unknown }).schemaVersion
      : undefined;
    if (version === 1) {
      const migrated = migrateConfigDocumentV1(parsed);
      if (!migrated.ok) return { status: 'corrupt', message: 'Konfigurationsdatei (Schema 1) enthält ungültige Werte.' };
      return { status: 'ok', config: migrated.value, raw, legacyV1: true };
    }
    if (version !== undefined && version !== CONFIG_SCHEMA_VERSION) {
      return { status: 'unsupported_version', foundVersion: String(version) };
    }
    const basic = ConfigDocumentSchema.safeParse(parsed);
    if (!basic.success) {
      return { status: 'corrupt', message: 'Konfigurationsdatei entspricht nicht dem Schema.' };
    }
    const validated = validateConfigDocument(parsed);
    if (!validated.ok) return { status: 'corrupt', message: 'Konfigurationsdatei enthält ungültige Werte.' };
    return { status: 'ok', config: validated.value, raw, legacyV1: false };
  }
}

function describeFsError(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) return String((error as { code?: unknown }).code ?? 'UNKNOWN');
  return 'UNKNOWN';
}
