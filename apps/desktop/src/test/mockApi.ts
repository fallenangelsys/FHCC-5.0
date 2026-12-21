import type { ConfigDocument, ConfigValues, DiagnosticsData, EngineModulesData, EngineOverviewData, EngineStatusData, TestEventData } from '@fhcc5/contracts';
import { MODULE_REGISTRY } from '@fhcc5/contracts';
import type { DesktopApi } from '../api/desktop.js';

export function sampleStatus(overrides: Partial<EngineStatusData> = {}): EngineStatusData {
  return {
    testMode: true,
    environmentLabel: 'TEST-ENGINE',
    instanceId: 'instance-1',
    pid: 4242,
    engineVersion: '0.3.0',
    protocolVersion: 1,
    startedAt: '2026-12-18T10:00:00.000Z',
    uptimeMs: 5000,
    lifecycle: 'running',
    discord: { state: 'disconnected', lastChangedAt: '2026-12-18T10:00:00.000Z', detail: 'Test-Engine gestartet' },
    simulatedError: null,
    ...overrides,
  };
}

export function sampleOverview(overrides: Partial<EngineOverviewData> = {}): EngineOverviewData {
  return {
    testMode: true,
    server: { id: 'test-guild', name: 'TESTUMGEBUNG – Fallen Heaven (synthetisch)', memberCount: 72, onlineCount: null, channelCount: 12, note: 'Synthetisch.' },
    modules: { total: 33, registered: 33, implemented: 0 },
    warnings: ['Testumgebung'],
    ...overrides,
  };
}

export function sampleModules(): EngineModulesData {
  return {
    testMode: true,
    modules: MODULE_REGISTRY.map((m) => ({
      moduleId: m.id,
      serviceState: 'not_implemented' as const,
      availabilityState: 'not_supported' as const,
      activationState: 'unknown' as const,
      storageState: 'not_applicable' as const,
      error: null,
    })),
    note: 'Alle 33 Module sind registriert, aber nicht implementiert.',
  };
}

export function sampleDiagnostics(): DiagnosticsData {
  return {
    testMode: true,
    engine: { pid: 4242, uptimeMs: 5000, rssBytes: 45_000_000, nodeVersion: 'v24.22.1', dataDirectory: 'synthetisches Test-Datenverzeichnis', logFile: 'logs/engine.log' },
    lastTestEvents: [{ type: 'discord.disconnect', at: '2026-12-18T10:00:00.000Z', requestId: 'req-12345678' }],
    simulated: { discordState: 'disconnected', errorActive: false },
    limits: { maxBodyBytes: 65536 },
  };
}

export function sampleValues(overrides: Partial<ConfigValues> = {}): ConfigValues {
  return {
    general: { language: 'de', minimizeToTray: true, startEngineWithUi: false },
    modules: { enabledIds: [] },
    appearance: { scheme: 'Base', motion: true },
    ...overrides,
  };
}

export function sampleConfig(revision = 0, values: ConfigValues = sampleValues()): ConfigDocument {
  return { schemaVersion: 2, revision, updatedAt: '2026-12-18T10:00:00.000Z', values };
}

export function sampleTestEvent(type: TestEventData['type']): TestEventData {
  return {
    accepted: true,
    type,
    discord: type === 'discord.connect'
      ? { state: 'connected', lastChangedAt: '2026-12-18T10:01:00.000Z', detail: 'Simuliert verbunden' }
      : { state: 'disconnected', lastChangedAt: '2026-12-18T10:01:00.000Z', detail: 'Simuliert getrennt' },
    crashScheduled: type === 'crash',
  };
}

export function createMockApi(overrides: Partial<DesktopApi> = {}): DesktopApi {
  const base: DesktopApi = {
    getAppInfo: async () => ({ appVersion: '0.3.0', protocolVersion: 1, testPreview: true, platform: 'windows' }),
    getStatus: async () => sampleStatus(),
    getOverview: async () => sampleOverview(),
    getModules: async () => sampleModules(),
    getDiagnostics: async () => sampleDiagnostics(),
    getConfig: async () => sampleConfig(0),
    saveConfig: async (request) => sampleConfig(request.expectedRevision + 1, request.values),
    sendTestEvent: async (type) => sampleTestEvent(type),
    stopTestEngine: async (confirm) => {
      if (confirm !== 'STOP_TEST_ENGINE') throw { code: 'SHUTDOWN_CONFIRMATION_REQUIRED', message: 'Bestätigung fehlt' };
      return { stopping: true };
    },
    getWindowActivity: async () => ({ minimized: false, visible: true, focused: true, hidden: false }),
    subscribeWindowActivity: async () => () => undefined,
    windowMinimize: async () => undefined,
    windowToggleMaximize: async () => true,
    windowToggleFullscreen: async () => true,
    windowCloseToTray: async () => undefined,
    windowShow: async () => undefined,
    appQuit: async () => undefined,
    markReady: async () => undefined,
  };
  return { ...base, ...overrides };
}
