/**
 * Synthetischer Zustand der FHCC-Test-Engine.
 * Keine Discord-Verbindung, keine produktiven Tokens, keine produktiven Daten.
 */
import {
  LIMITS,
  MODULE_REGISTRY,
  TEST_ENGINE_MARKER,
  type DiagnosticsData,
  type DiscordState,
  type EngineModulesData,
  type EngineOverviewData,
  type EngineStatusData,
  type TestEventData,
  type TestEventType,
} from '@fhcc5/contracts';

export interface TestEngineContext {
  instanceId: string;
  pid: number;
  engineVersion: string;
  nodeVersion: string;
  rssProvider?: () => number | null;
  now?: () => Date;
}

export type TestEventResult = TestEventData & { crashScheduled: boolean };

export class TestEngine {
  readonly instanceId: string;
  readonly pid: number;
  readonly engineVersion: string;
  readonly nodeVersion: string;
  readonly startedAtMs: number;
  lifecycle: 'running' | 'stopping' = 'running';
  private discordState: DiscordState = 'disconnected';
  private discordLastChangedAt: string | null;
  private discordDetail: string | null = 'Test-Engine gestartet – keine Discord-Verbindung';
  private simulatedError: { code: string; message: string } | null = null;
  private lastTestEvents: Array<{ type: string; at: string; requestId: string }> = [];
  private readonly rssProvider: () => number | null;
  private readonly now: () => Date;

  constructor(context: TestEngineContext) {
    this.instanceId = context.instanceId;
    this.pid = context.pid;
    this.engineVersion = context.engineVersion;
    this.nodeVersion = context.nodeVersion;
    this.rssProvider = context.rssProvider ?? (() => null);
    this.now = context.now ?? (() => new Date());
    this.startedAtMs = this.now().getTime();
    this.discordLastChangedAt = this.now().toISOString();
  }

  private iso(): string {
    return this.now().toISOString();
  }

  private uptimeMs(): number {
    return Math.max(0, this.now().getTime() - this.startedAtMs);
  }

  status(): EngineStatusData {
    return {
      testMode: true,
      environmentLabel: TEST_ENGINE_MARKER,
      instanceId: this.instanceId,
      pid: this.pid,
      engineVersion: this.engineVersion,
      protocolVersion: 1,
      startedAt: new Date(this.startedAtMs).toISOString(),
      uptimeMs: this.uptimeMs(),
      lifecycle: this.lifecycle,
      discord: {
        state: this.discordState,
        lastChangedAt: this.discordLastChangedAt,
        detail: this.discordDetail,
      },
      simulatedError: this.simulatedError ? { active: true, ...this.simulatedError } : null,
    };
  }

  overview(): EngineOverviewData {
    return {
      testMode: true,
      server: {
        id: 'test-guild',
        name: 'TESTUMGEBUNG – Fallen Heaven (synthetisch)',
        memberCount: 72,
        onlineCount: null,
        channelCount: 12,
        note: 'Alle Angaben sind synthetisch. Keine Discord-Abfrage, keine produktiven Daten.',
      },
      modules: {
        total: MODULE_REGISTRY.length,
        registered: MODULE_REGISTRY.length,
        implemented: 0,
      },
      warnings: [
        'Testumgebung: keine Discord-Verbindung, keine produktiven Rollen- oder Economy-Aktionen.',
        'Module sind in Phase 03 nur registriert und nicht implementiert.',
      ],
    };
  }

  modules(): EngineModulesData {
    return {
      testMode: true,
      modules: MODULE_REGISTRY.map((module) => ({
        moduleId: module.id,
        serviceState: 'not_implemented',
        availabilityState: 'not_supported',
        activationState: 'unknown',
        storageState: 'not_applicable',
        error: null,
      })),
      note: 'Laufzeitzustände der Test-Engine: Alle 33 Module sind registriert, aber in Phase 03 nicht implementiert.',
    };
  }

  diagnostics(): DiagnosticsData {
    let rss: number | null = null;
    try {
      const value = this.rssProvider();
      rss = typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
    } catch {
      rss = null;
    }
    return {
      testMode: true,
      engine: {
        pid: this.pid,
        uptimeMs: this.uptimeMs(),
        rssBytes: rss,
        nodeVersion: this.nodeVersion,
        dataDirectory: 'synthetisches Test-Datenverzeichnis',
        logFile: LIMITS.logFile,
      },
      lastTestEvents: [...this.lastTestEvents],
      simulated: {
        discordState: this.discordState,
        errorActive: this.simulatedError !== null,
      },
      limits: { maxBodyBytes: LIMITS.maxBodyBytes },
    };
  }

  markStopping(): void {
    this.lifecycle = 'stopping';
  }

  applyTestEvent(type: TestEventType, requestId: string): TestEventResult {
    const at = this.iso();
    let crashScheduled = false;
    switch (type) {
      case 'discord.connecting':
        this.discordState = 'connecting';
        this.discordDetail = 'Simulierter Verbindungsversuch (Test-Engine)';
        this.discordLastChangedAt = at;
        break;
      case 'discord.connect':
        this.discordState = 'connected';
        this.discordDetail = 'Simuliert verbunden – keine echte Discord-Verbindung';
        this.discordLastChangedAt = at;
        break;
      case 'discord.disconnect':
        this.discordState = 'disconnected';
        this.discordDetail = 'Simuliert getrennt – keine echte Discord-Verbindung';
        this.discordLastChangedAt = at;
        break;
      case 'discord.error':
        this.discordState = 'error';
        this.discordDetail = 'Simulierter Discord-Fehler (Test-Engine)';
        this.discordLastChangedAt = at;
        break;
      case 'error.raise':
        this.simulatedError = { code: 'SIMULATED_ERROR', message: 'Simulierter Fehlerzustand der Test-Engine' };
        break;
      case 'error.clear':
        this.simulatedError = null;
        break;
      case 'crash':
        crashScheduled = true;
        break;
    }
    this.lastTestEvents.push({ type, at, requestId });
    if (this.lastTestEvents.length > 20) this.lastTestEvents = this.lastTestEvents.slice(-20);
    return {
      accepted: true,
      type,
      discord: {
        state: this.discordState,
        lastChangedAt: this.discordLastChangedAt,
        detail: this.discordDetail,
      },
      crashScheduled,
    };
  }
}
