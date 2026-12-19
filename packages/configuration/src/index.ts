/**
 * FHCC 5.0 – Konfigurationsmodell (Schema-Version 1).
 * Reine Validierung und Standardwerte; Dateispeicherung siehe ./node.
 */
import {
  CONFIG_SCHEMA_VERSION,
  ConfigDocumentSchema,
  ConfigValuesSchema,
  MODULE_REGISTRY,
  type ConfigDocument,
  type ConfigValues,
} from '@fhcc5/contracts';

export { CONFIG_SCHEMA_VERSION, ConfigDocumentSchema, ConfigValuesSchema };
export type { ConfigDocument, ConfigValues };

export interface ConfigIssue {
  path: string;
  message: string;
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; issues: ConfigIssue[] };

export const DEFAULT_CONFIG_VALUES: Readonly<ConfigValues> = Object.freeze({
  general: Object.freeze({ language: 'de' as const, minimizeToTray: true, startEngineWithUi: false as const }),
  modules: Object.freeze({ enabledIds: Object.freeze([]) as unknown as string[] }),
});

const MODULE_IDS = new Set(MODULE_REGISTRY.map((m) => m.id));

export function createDefaultConfig(revision = 0, now = new Date().toISOString()): ConfigDocument {
  return {
    schemaVersion: CONFIG_SCHEMA_VERSION,
    revision,
    updatedAt: now,
    values: cloneConfigValues(DEFAULT_CONFIG_VALUES),
  };
}

export function cloneConfigValues(values: ConfigValues): ConfigValues {
  return {
    general: { ...values.general },
    modules: { enabledIds: [...values.modules.enabledIds] },
  };
}

/** Validiert Werte inklusive Datentypen, Modul-IDs und Duplikaten. */
export function validateConfigValues(input: unknown): ValidationResult<ConfigValues> {
  const parsed = ConfigValuesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.length ? issue.path.join('.') : '(root)',
        message: issue.message,
      })),
    };
  }
  const issues: ConfigIssue[] = [];
  const seen = new Set<string>();
  parsed.data.modules.enabledIds.forEach((id, index) => {
    if (!MODULE_IDS.has(id)) issues.push({ path: `modules.enabledIds.${index}`, message: `Unbekannte Modul-ID: ${id}` });
    if (seen.has(id)) issues.push({ path: `modules.enabledIds.${index}`, message: `Doppelte Modul-ID: ${id}` });
    seen.add(id);
  });
  if (issues.length) return { ok: false, issues };
  return { ok: true, value: cloneConfigValues(parsed.data) };
}

export function validateConfigDocument(input: unknown): ValidationResult<ConfigDocument> {
  if (input && typeof input === 'object' && 'schemaVersion' in input) {
    const version = (input as { schemaVersion?: unknown }).schemaVersion;
    if (version !== CONFIG_SCHEMA_VERSION) {
      return { ok: false, issues: [{ path: 'schemaVersion', message: `Nicht unterstützte Schema-Version: ${String(version)}` }] };
    }
  }
  const parsed = ConfigDocumentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.length ? issue.path.join('.') : '(root)',
        message: issue.message,
      })),
    };
  }
  const values = validateConfigValues(parsed.data.values);
  if (!values.ok) return { ok: false, issues: values.issues };
  return {
    ok: true,
    value: {
      schemaVersion: CONFIG_SCHEMA_VERSION,
      revision: parsed.data.revision,
      updatedAt: parsed.data.updatedAt,
      values: values.value,
    },
  };
}

export type ConfigLoadResult =
  | { status: 'ok'; config: ConfigDocument; source: 'file' | 'default_created' }
  | { status: 'corrupt'; message: string }
  | { status: 'unsupported_version'; foundVersion: string }
  | { status: 'storage_error'; message: string };

export type ConfigSaveResult =
  | { status: 'ok'; config: ConfigDocument }
  | { status: 'validation_error'; issues: ConfigIssue[] }
  | { status: 'conflict'; currentRevision: number }
  | { status: 'corrupt'; message: string }
  | { status: 'unsupported_version'; foundVersion: string }
  | { status: 'storage_error'; message: string };
