/**
 * Einzige Stelle im Frontend, die Tauri-Kommandos aufruft.
 * Alle Antworten werden gegen die versionierten Verträge validiert; Fehler
 * werden in das einheitliche Fehlermodell überführt. Das Frontend sieht nie
 * das Engine-Token, keine Ports und keine freien Shell-/SQL-Schnittstellen.
 */
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { z } from 'zod';
import {
  ConfigResponseSchema,
  ConfigUpdateRequestSchema,
  DiagnosticsResponseSchema,
  ModulesResponseSchema,
  OverviewResponseSchema,
  SHUTDOWN_CONFIRMATION,
  ShutdownResponseSchema,
  StatusResponseSchema,
  TestEventRequestSchema,
  TestEventResponseSchema,
  type ConfigDocument,
  type ConfigUpdateRequest,
  type ConfigValues,
  type DiagnosticsData,
  type EngineModulesData,
  type EngineOverviewData,
  type EngineStatusData,
  type ShutdownData,
  type TestEventData,
  type TestEventType,
} from '@fhcc5/contracts';
import { makeError, normalizeUnknownError, type StructuredError } from '@fhcc5/diagnostics';

export const AppInfoSchema = z
  .object({
    appVersion: z.string().min(1),
    protocolVersion: z.number().int().positive(),
    testPreview: z.boolean(),
    platform: z.string().min(1),
  })
  .strict();
export type AppInfo = z.infer<typeof AppInfoSchema>;

export const WindowActivitySchema = z
  .object({
    minimized: z.boolean(),
    visible: z.boolean(),
    focused: z.boolean(),
    hidden: z.boolean(),
  })
  .strict();
export type WindowActivity = z.infer<typeof WindowActivitySchema>;
const WINDOW_STATE_EVENT = 'fhcc://window-state';

export type InvokeFn = (command: string, args?: Record<string, unknown>) => Promise<unknown>;

export interface DesktopApi {
  getAppInfo(): Promise<AppInfo>;
  getStatus(): Promise<EngineStatusData>;
  getOverview(): Promise<EngineOverviewData>;
  getModules(): Promise<EngineModulesData>;
  getDiagnostics(): Promise<DiagnosticsData>;
  getConfig(): Promise<ConfigDocument>;
  saveConfig(request: ConfigUpdateRequest): Promise<ConfigDocument>;
  sendTestEvent(type: TestEventType): Promise<TestEventData>;
  stopTestEngine(confirm: string): Promise<ShutdownData>;
  getWindowActivity(): Promise<WindowActivity>;
  subscribeWindowActivity(listener: (activity: WindowActivity) => void): Promise<() => void>;
  windowMinimize(): Promise<void>;
  windowToggleMaximize(): Promise<boolean>;
  windowToggleFullscreen(): Promise<boolean>;
  windowCloseToTray(): Promise<void>;
  windowShow(): Promise<void>;
  appQuit(): Promise<void>;
  markReady(route: string): Promise<void>;
}

function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown, source: 'bridge' | 'engine'): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw makeError('ENGINE_BAD_RESPONSE', `Antwort entsprach nicht dem Vertrag (${parsed.error.issues[0]?.path.join('.') || 'root'}).`, { source });
  }
  return parsed.data;
}

function wrapInvokeError(error: unknown): StructuredError {
  const normalized = normalizeUnknownError(error);
  if (normalized.code === 'UNKNOWN') return normalizeUnknownError(error, 'UI_BRIDGE_ERROR');
  return normalized;
}

export function createDesktopApi(invokeFn: InvokeFn = invoke): DesktopApi {
  async function call<T>(command: string, args: Record<string, unknown> | undefined, parse: (raw: unknown) => T): Promise<T> {
    let raw: unknown;
    try {
      raw = args === undefined ? await invokeFn(command) : await invokeFn(command, args);
    } catch (error) {
      throw wrapInvokeError(error);
    }
    try {
      return parse(raw);
    } catch (error) {
      throw normalizeUnknownError(error, 'ENGINE_BAD_RESPONSE');
    }
  }

  return {
    getAppInfo: () => call('app_info', undefined, (raw) => parseOrThrow(AppInfoSchema, raw, 'bridge')),

    getWindowActivity: () => call('window_get_state', undefined, (raw) => parseOrThrow(WindowActivitySchema, raw, 'bridge')),

    subscribeWindowActivity: async (listener) => {
      const unlisten = await listen<unknown>(WINDOW_STATE_EVENT, (event) => {
        const parsed = WindowActivitySchema.safeParse(event.payload);
        if (parsed.success) listener(parsed.data);
      });
      return () => { unlisten(); };
    },

    getStatus: () => call('engine_get_status', undefined, (raw) => parseOrThrow(StatusResponseSchema, raw, 'engine').data),

    getOverview: () => call('engine_get_overview', undefined, (raw) => parseOrThrow(OverviewResponseSchema, raw, 'engine').data),

    getModules: () => call('engine_get_modules', undefined, (raw) => parseOrThrow(ModulesResponseSchema, raw, 'engine').data),

    getDiagnostics: () => call('engine_get_diagnostics', undefined, (raw) => parseOrThrow(DiagnosticsResponseSchema, raw, 'engine').data),

    getConfig: () => call('engine_get_config', undefined, (raw) => parseOrThrow(ConfigResponseSchema, raw, 'engine').data.config),

    saveConfig: async (request) => {
      const validated = ConfigUpdateRequestSchema.safeParse(request);
      if (!validated.success) {
        throw makeError('CONFIG_VALIDATION', 'Konfigurationsanfrage ist ungültig.', {
          source: 'ui',
          details: validated.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        });
      }
      const raw: unknown = await (async () => {
        try {
          return await invokeFn('engine_save_config', {
            expectedRevision: validated.data.expectedRevision,
            values: validated.data.values,
          });
        } catch (error) {
          throw wrapInvokeError(error);
        }
      })();
      const parsed = parseOrThrow(ConfigResponseSchema, raw, 'engine');
      if (parsed.data.config.revision !== validated.data.expectedRevision + 1) {
        throw makeError('ENGINE_BAD_RESPONSE', 'Gespeicherte Revision passt nicht zur bestätigten Anfrage.', { source: 'engine' });
      }
      return parsed.data.config;
    },

    sendTestEvent: (type) => {
      const validated = TestEventRequestSchema.safeParse({ type });
      if (!validated.success) {
        return Promise.reject(makeError('TEST_EVENT_INVALID', 'Unbekanntes Testereignis.', { source: 'ui' }));
      }
      return call('engine_test_event', { eventType: validated.data.type }, (raw) => parseOrThrow(TestEventResponseSchema, raw, 'engine').data);
    },

    stopTestEngine: (confirm) => {
      if (confirm !== SHUTDOWN_CONFIRMATION) {
        return Promise.reject(makeError('SHUTDOWN_CONFIRMATION_REQUIRED', 'Bestätigung fehlt.', { source: 'ui' }));
      }
      return call('engine_stop_test', { confirm }, (raw) => parseOrThrow(ShutdownResponseSchema, raw, 'engine').data);
    },

    windowMinimize: () => call('window_minimize', undefined, () => undefined),
    windowToggleMaximize: () => call('window_toggle_maximize', undefined, (raw) => Boolean(parseOrThrow(z.boolean(), raw, 'bridge'))),
    windowToggleFullscreen: () => call('window_toggle_fullscreen', undefined, (raw) => Boolean(parseOrThrow(z.boolean(), raw, 'bridge'))),
    windowCloseToTray: () => call('window_close', undefined, () => undefined),
    windowShow: () => call('window_show', undefined, () => undefined),
    appQuit: () => call('app_quit', undefined, () => undefined),
    markReady: (route) => call('test_mark_ready', { route }, () => undefined),
  };
}

export type { ConfigValues };
