import { z } from 'zod';
import { PROTOCOL_VERSION, SHUTDOWN_CONFIRMATION, TEST_ENGINE_MARKER } from './protocol.js';

/** Fehlerantwort der Engine bzw. des Rust-Bridges. */
export const EngineErrorSchema = z
  .object({
    code: z.enum([
      'UNAUTHORIZED', 'FORBIDDEN_ORIGIN', 'BAD_HOST', 'INVALID_REQUEST', 'INVALID_REQUEST_ID',
      'INVALID_PROTOCOL_VERSION', 'ENGINE_INCOMPATIBLE_PROTOCOL', 'NOT_FOUND', 'METHOD_NOT_ALLOWED',
      'UNSUPPORTED_MEDIA_TYPE', 'PAYLOAD_TOO_LARGE', 'REQUEST_ID_CONFLICT', 'CONFIG_VALIDATION',
      'CONFIG_CONFLICT', 'CONFIG_CORRUPT', 'CONFIG_UNSUPPORTED_VERSION', 'CONFIG_STORAGE_FAILED',
      'TEST_EVENT_INVALID', 'SHUTDOWN_CONFIRMATION_REQUIRED', 'ENGINE_STATE_MISSING', 'ENGINE_STATE_INVALID',
      'ENGINE_UNAVAILABLE', 'ENGINE_TIMEOUT', 'ENGINE_BAD_RESPONSE', 'ENGINE_TRANSPORT',
      'ENGINE_ALREADY_RUNNING', 'ENGINE_UNSUPPORTED_MODE', 'ENGINE_AUTH_FAILED',
      'ENGINE_PAYLOAD_TOO_LARGE', 'ENGINE_HTTP_ERROR', 'ENGINE_ERROR',
      'UI_BRIDGE_ERROR', 'UI_WINDOW_ERROR', 'UI_TEST_HARNESS_ERROR', 'UNSUPPORTED_FEATURE', 'INTERNAL_ERROR',
    ]),
    message: z.string(),
    details: z.unknown().optional(),
  })
  .strict();

export const ErrorEnvelopeSchema = z
  .object({
    requestId: z.string().nullable(),
    error: EngineErrorSchema,
  })
  .strict();

export type EngineErrorPayload = z.infer<typeof EngineErrorSchema>;

export function successEnvelope<T extends z.ZodType>(data: T) {
  return z
    .object({
      requestId: z.string(),
      protocolVersion: z.number().int(),
      data,
    })
    .strict();
}

export type SuccessEnvelope<T> = { requestId: string; protocolVersion: number; data: T };

export const DiscordStateSchema = z.enum(['connected', 'disconnected', 'connecting', 'error', 'unknown']);
export type DiscordState = z.infer<typeof DiscordStateSchema>;

export const ModuleServiceStateSchema = z.enum(['not_implemented', 'running', 'stopped', 'error', 'unknown']);
export const ModuleAvailabilityStateSchema = z.enum(['available', 'unavailable', 'not_supported', 'unknown']);
export const ModuleActivationStateSchema = z.enum(['enabled', 'disabled', 'unknown']);
export const ModuleStorageStateSchema = z.enum(['ok', 'error', 'not_applicable', 'unknown']);
export const ModuleRuntimeSchema = z
  .object({
    moduleId: z.string().min(1),
    serviceState: ModuleServiceStateSchema,
    availabilityState: ModuleAvailabilityStateSchema,
    activationState: ModuleActivationStateSchema,
    storageState: ModuleStorageStateSchema,
    error: z.object({ code: z.string(), message: z.string() }).strict().nullable(),
  })
  .strict();
export type ModuleRuntime = z.infer<typeof ModuleRuntimeSchema>;

export const EngineStatusDataSchema = z
  .object({
    testMode: z.literal(true),
    environmentLabel: z.string(),
    instanceId: z.string().min(1),
    pid: z.number().int().positive(),
    engineVersion: z.string().min(1),
    protocolVersion: z.number().int(),
    startedAt: z.string().min(1),
    uptimeMs: z.number().nonnegative(),
    lifecycle: z.enum(['running', 'stopping']),
    discord: z
      .object({
        state: DiscordStateSchema,
        lastChangedAt: z.string().nullable(),
        detail: z.string().nullable(),
      })
      .strict(),
    simulatedError: z
      .object({ active: z.boolean(), code: z.string(), message: z.string() })
      .strict()
      .nullable(),
  })
  .strict();
export type EngineStatusData = z.infer<typeof EngineStatusDataSchema>;

export const EngineOverviewDataSchema = z
  .object({
    testMode: z.literal(true),
    server: z
      .object({
        id: z.literal('test-guild'),
        name: z.string(),
        memberCount: z.number().int().nonnegative(),
        onlineCount: z.number().int().nonnegative().nullable(),
        channelCount: z.number().int().nonnegative(),
        note: z.string(),
      })
      .strict(),
    modules: z.object({ total: z.number().int(), registered: z.number().int(), implemented: z.number().int() }).strict(),
    warnings: z.array(z.string()),
  })
  .strict();
export type EngineOverviewData = z.infer<typeof EngineOverviewDataSchema>;

export const EngineModulesDataSchema = z
  .object({
    testMode: z.literal(true),
    modules: z.array(ModuleRuntimeSchema),
    note: z.string().min(1),
  })
  .strict();
export type EngineModulesData = z.infer<typeof EngineModulesDataSchema>;

export const DiagnosticsDataSchema = z
  .object({
    testMode: z.literal(true),
    engine: z
      .object({
        pid: z.number().int().positive(),
        uptimeMs: z.number().nonnegative(),
        rssBytes: z.number().int().nonnegative().nullable(),
        nodeVersion: z.string(),
        dataDirectory: z.literal('synthetisches Test-Datenverzeichnis'),
        logFile: z.string(),
      })
      .strict(),
    lastTestEvents: z.array(
      z.object({ type: z.string(), at: z.string(), requestId: z.string() }).strict(),
    ),
    simulated: z
      .object({
        discordState: DiscordStateSchema,
        errorActive: z.boolean(),
      })
      .strict(),
    limits: z.object({ maxBodyBytes: z.number().int().positive() }).strict(),
  })
  .strict();
export type DiagnosticsData = z.infer<typeof DiagnosticsDataSchema>;

export const TEST_EVENT_TYPES = [
  'discord.connecting',
  'discord.connect',
  'discord.disconnect',
  'discord.error',
  'error.raise',
  'error.clear',
  'crash',
] as const;
export type TestEventType = (typeof TEST_EVENT_TYPES)[number];

export const TestEventRequestSchema = z.object({ type: z.enum(TEST_EVENT_TYPES) }).strict();
export type TestEventRequest = z.infer<typeof TestEventRequestSchema>;

export const TestEventDataSchema = z
  .object({
    accepted: z.literal(true),
    type: z.enum(TEST_EVENT_TYPES),
    discord: EngineStatusDataSchema.shape.discord,
    crashScheduled: z.boolean(),
  })
  .strict();
export type TestEventData = z.infer<typeof TestEventDataSchema>;

export const ShutdownRequestSchema = z.object({ confirm: z.literal(SHUTDOWN_CONFIRMATION) }).strict();

export const ShutdownDataSchema = z.object({ stopping: z.literal(true) }).strict();
export type ShutdownData = z.infer<typeof ShutdownDataSchema>;

/** Versioniertes Konfigurationsmodell (Phase 04: Schema v2 mit Darstellung/Theme). */
export const CONFIG_SCHEMA_VERSION = 2 as const;

/** Die sieben originalen StarryNight-Schemes (A-09, kein Hellmodus). */
export const THEME_SCHEMES = ['Base', 'Cotton-candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise'] as const;
export const ThemeSchemeSchema = z.enum(THEME_SCHEMES);
export type ThemeScheme = z.infer<typeof ThemeSchemeSchema>;

export const AppearanceSchema = z
  .object({
    scheme: ThemeSchemeSchema,
    motion: z.boolean(),
  })
  .strict();
export type Appearance = z.infer<typeof AppearanceSchema>;

export const ConfigValuesSchema = z
  .object({
    general: z
      .object({
        language: z.enum(['de', 'en']),
        minimizeToTray: z.boolean(),
        startEngineWithUi: z.literal(false),
      })
      .strict(),
    modules: z
      .object({
        enabledIds: z.array(z.string().min(1).max(64)).max(33),
      })
      .strict(),
    appearance: AppearanceSchema,
  })
  .strict();
export type ConfigValues = z.infer<typeof ConfigValuesSchema>;

export const ConfigDocumentSchema = z
  .object({
    schemaVersion: z.literal(CONFIG_SCHEMA_VERSION),
    revision: z.number().int().nonnegative(),
    updatedAt: z.string().min(1),
    values: ConfigValuesSchema,
  })
  .strict();
export type ConfigDocument = z.infer<typeof ConfigDocumentSchema>;

export const ConfigUpdateRequestSchema = z
  .object({
    expectedRevision: z.number().int().nonnegative(),
    values: ConfigValuesSchema,
  })
  .strict();
export type ConfigUpdateRequest = z.infer<typeof ConfigUpdateRequestSchema>;

export const ConfigDataSchema = z.object({ config: ConfigDocumentSchema }).strict();
export type ConfigData = z.infer<typeof ConfigDataSchema>;

export const HealthDataSchema = z
  .object({ status: z.literal('ok'), testMode: z.literal(true), protocolVersion: z.literal(PROTOCOL_VERSION) })
  .strict();

/** Validatoren für vollständige Antworten (Antwortvalidierung im Frontend). */
export const StatusResponseSchema = successEnvelope(EngineStatusDataSchema);
export const OverviewResponseSchema = successEnvelope(EngineOverviewDataSchema);
export const ModulesResponseSchema = successEnvelope(EngineModulesDataSchema);
export const DiagnosticsResponseSchema = successEnvelope(DiagnosticsDataSchema);
export const ConfigResponseSchema = successEnvelope(ConfigDataSchema);
export const TestEventResponseSchema = successEnvelope(TestEventDataSchema);
export const ShutdownResponseSchema = successEnvelope(ShutdownDataSchema);

export const ENGINE_MARKER = TEST_ENGINE_MARKER;
