/**
 * FHCC 5.0 – Konfigurationsmodell (Schema-Version 1).
 * Reine Validierung und Standardwerte; Dateispeicherung siehe ./node.
 */
import { z } from 'zod';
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
  appearance: Object.freeze({ scheme: 'Base' as const, motion: true }),
});

const MODULE_IDS = new Set(MODULE_REGISTRY.map((m) => m.id));

function moduleIssues(ids: readonly string[]): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  const seen = new Set<string>();
  ids.forEach((id, index) => {
    if (!MODULE_IDS.has(id)) issues.push({ path: `modules.enabledIds.${index}`, message: `Unbekannte Modul-ID: ${id}` });
    if (seen.has(id)) issues.push({ path: `modules.enabledIds.${index}`, message: `Doppelte Modul-ID: ${id}` });
    seen.add(id);
  });
  return issues;
}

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
    appearance: { ...values.appearance },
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
  const issues = moduleIssues(parsed.data.modules.enabledIds);
  if (issues.length) return { ok: false, issues };
  return { ok: true, value: cloneConfigValues(parsed.data) };
}

// Schema v1 (Phase 03) – nur für die explizite, getestete Übernahme auf v2 (CONFIGURATION.md §6).
const LegacyGeneralV1Schema = z
  .object({
    language: z.enum(['de', 'en']),
    minimizeToTray: z.boolean(),
    startEngineWithUi: z.literal(false),
  })
  .strict();
const LegacyConfigValuesV1Schema = z
  .object({
    general: LegacyGeneralV1Schema,
    modules: z.object({ enabledIds: z.array(z.string().min(1).max(64)).max(33) }).strict(),
  })
  .strict();
const LegacyConfigDocumentV1Schema = z
  .object({
    schemaVersion: z.literal(1),
    revision: z.number().int().nonnegative(),
    updatedAt: z.string().min(1),
    values: LegacyConfigValuesV1Schema,
  })
  .strict();

/** Übernimmt eine gültige Schema-v1-Konfiguration explizit auf Schema v2 (Standard-Darstellung Base/an). */
export function migrateConfigDocumentV1(input: unknown): ValidationResult<ConfigDocument> {
  const parsed = LegacyConfigDocumentV1Schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.length ? issue.path.join('.') : '(root)',
        message: issue.message,
      })),
    };
  }
  const issues = moduleIssues(parsed.data.values.modules.enabledIds);
  if (issues.length) return { ok: false, issues };
  return {
    ok: true,
    value: {
      schemaVersion: CONFIG_SCHEMA_VERSION,
      revision: parsed.data.revision,
      updatedAt: parsed.data.updatedAt,
      values: {
        general: { ...parsed.data.values.general },
        modules: { enabledIds: [...parsed.data.values.modules.enabledIds] },
        appearance: { ...DEFAULT_CONFIG_VALUES.appearance },
      },
    },
  };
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
  | { status: 'ok'; config: ConfigDocument; source: 'file' | 'default_created' | 'migrated_v1' }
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
