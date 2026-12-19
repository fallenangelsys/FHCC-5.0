/**
 * FHCC 5.0 – einheitliches Fehler- und Statusmodell.
 *
 * Grundregeln:
 *  - Ein erreichbarer Engine-Prozess bedeutet NICHT automatisch eine aktive
 *    Discord-Verbindung.
 *  - Ein fehlender Wert bedeutet NICHT 0 und NICHT „deaktiviert“.
 *  - Ein fehlgeschlagener Abruf bedeutet NICHT „gestoppt“.
 *  - Unbekannte Zustände bleiben ausdrücklich „unknown“.
 */
import type { EngineStatusData } from '@fhcc5/contracts';
import { RETRYABLE_ERRORS, type ErrorCode } from '@fhcc5/contracts';

export type ErrorSource = 'ui' | 'bridge' | 'engine' | 'network' | 'unknown';

export interface StructuredError {
  code: ErrorCode | 'UNKNOWN';
  /** Technische Nachricht – nur für Diagnose, nicht als alleiniger Benutzertext. */
  message: string;
  /** Benutzerfreundlicher Text in deutscher Sprache. */
  userMessage: string;
  retryable: boolean;
  requestId: string | null;
  source: ErrorSource;
  details?: unknown;
}

const USER_MESSAGES: Record<ErrorCode, string> = {
  UNAUTHORIZED: 'Die lokale Verbindung wurde von der Engine abgelehnt (Authentifizierung).',
  FORBIDDEN_ORIGIN: 'Die Anfrage kam aus einem unzulässigen Kontext und wurde blockiert.',
  BAD_HOST: 'Die Anfrage hatte einen ungültigen lokalen Host-Kopf und wurde blockiert.',
  INVALID_REQUEST: 'Die Anfrage war unvollständig oder nicht lesbar.',
  INVALID_REQUEST_ID: 'Die Anfrage-ID fehlt oder hat ein ungültiges Format.',
  INVALID_PROTOCOL_VERSION: 'Die Protokollversion der Anfrage ist ungültig.',
  ENGINE_INCOMPATIBLE_PROTOCOL: 'Die erreichbare Engine hat eine nicht kompatible Protokollversion.',
  NOT_FOUND: 'Die angeforderte lokale Funktion existiert nicht.',
  METHOD_NOT_ALLOWED: 'Die HTTP-Methode ist für diese Funktion nicht erlaubt.',
  UNSUPPORTED_MEDIA_TYPE: 'Der Inhaltstyp der Anfrage wird nicht unterstützt.',
  PAYLOAD_TOO_LARGE: 'Die Anfrage ist größer als das erlaubte Limit.',
  REQUEST_ID_CONFLICT: 'Dieselbe Anfrage-ID wurde mit anderem Inhalt wiederverwendet.',
  CONFIG_VALIDATION: 'Die Konfiguration ist ungültig. Bitte die markierten Felder prüfen.',
  CONFIG_CONFLICT: 'Die Konfiguration wurde inzwischen geändert. Bitte neu laden und erneut speichern.',
  CONFIG_CORRUPT: 'Die gespeicherte Konfiguration ist beschädigt und wurde nicht überschrieben.',
  CONFIG_UNSUPPORTED_VERSION: 'Die gespeicherte Konfiguration hat eine nicht unterstützte Version.',
  CONFIG_STORAGE_FAILED: 'Die Konfiguration konnte nicht sicher gespeichert werden.',
  TEST_EVENT_INVALID: 'Das angeforderte Testereignis ist unbekannt.',
  SHUTDOWN_CONFIRMATION_REQUIRED: 'Zum Stoppen der Test-Engine ist eine ausdrückliche Bestätigung nötig.',
  ENGINE_STATE_MISSING: 'Die Engine läuft nicht oder hat keine Verbindungsdaten hinterlegt.',
  ENGINE_STATE_INVALID: 'Die Verbindungsdaten der Engine sind ungültig und werden verworfen.',
  ENGINE_UNAVAILABLE: 'Die Engine ist nicht erreichbar.',
  ENGINE_TIMEOUT: 'Die Engine hat nicht rechtzeitig geantwortet.',
  ENGINE_BAD_RESPONSE: 'Die Antwort der Engine war unerwartet oder unvollständig.',
  ENGINE_TRANSPORT: 'Die lokale Verbindung zur Engine ist fehlgeschlagen.',
  ENGINE_ALREADY_RUNNING: 'Es läuft bereits eine Engine-Instanz für dieses Datenverzeichnis.',
  ENGINE_UNSUPPORTED_MODE: 'Die Engine läuft nicht im erlaubten Testmodus.',
  ENGINE_AUTH_FAILED: 'Die Test-Engine hat die Anfrage nicht authentifiziert.',
  ENGINE_PAYLOAD_TOO_LARGE: 'Die Anfrage an die Engine war zu groß.',
  ENGINE_HTTP_ERROR: 'Die Test-Engine hat die Anfrage mit einem Fehler beantwortet.',
  ENGINE_ERROR: 'Die Test-Engine hat einen nicht näher bezeichneten Fehler gemeldet.',
  UI_BRIDGE_ERROR: 'Die interne Kommunikation zwischen Oberfläche und Desktop-Schicht ist fehlgeschlagen.',
  UI_WINDOW_ERROR: 'Die Fensteraktion konnte nicht ausgeführt werden.',
  UI_TEST_HARNESS_ERROR: 'Die Test-Bereitschaftsdatei konnte nicht geschrieben werden.',
  UNSUPPORTED_FEATURE: 'Diese Funktion wird in Phase 03 nicht unterstützt.',
  INTERNAL_ERROR: 'Ein interner Fehler ist aufgetreten. Details stehen in der Diagnose.',
};

export function makeError(
  code: ErrorCode,
  message: string,
  options: { requestId?: string | null; source?: ErrorSource; details?: unknown } = {},
): StructuredError {
  return {
    code,
    message,
    userMessage: USER_MESSAGES[code],
    retryable: RETRYABLE_ERRORS.has(code),
    requestId: options.requestId ?? null,
    source: options.source ?? 'unknown',
    ...(options.details === undefined ? {} : { details: options.details }),
  };
}

export function normalizeUnknownError(input: unknown, fallbackCode: ErrorCode = 'INTERNAL_ERROR'): StructuredError {
  if (input && typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    const rawCode = typeof obj.code === 'string' ? obj.code : null;
    const known = rawCode !== null && rawCode in USER_MESSAGES;
    const message = typeof obj.message === 'string' ? obj.message : typeof input === 'string' ? input : 'Unbekannter Fehler';
    if (known) {
      return makeError(rawCode as ErrorCode, message, {
        requestId: typeof obj.requestId === 'string' ? obj.requestId : null,
        source: (obj.source === 'ui' || obj.source === 'bridge' || obj.source === 'engine' || obj.source === 'network') ? obj.source : 'bridge',
        details: obj.details,
      });
    }
    if (typeof rawCode === 'string') {
      return {
        code: rawCode as StructuredError['code'],
        message,
        userMessage: `Technischer Fehler (${rawCode}).`,
        retryable: false,
        requestId: typeof obj.requestId === 'string' ? obj.requestId : null,
        source: 'bridge',
        ...(obj.details === undefined ? {} : { details: obj.details }),
      };
    }
  }
  return makeError(fallbackCode, typeof input === 'string' ? input : 'Unbekannter Fehler', { source: 'unknown' });
}

export function userMessageFor(error: StructuredError | null | undefined): string {
  if (!error) return 'Kein Fehler bekannt.';
  return USER_MESSAGES[error.code as ErrorCode] ?? error.userMessage ?? error.message;
}

// ---------------------------------------------------------------------------
// Statusmodell
// ---------------------------------------------------------------------------

export type UiVisibility = 'visible' | 'minimized' | 'hidden_to_tray';

export type EngineProcessState =
  | 'running'
  | 'stopped'
  | 'starting'
  | 'stopping'
  | 'unreachable'
  | 'incompatible'
  | 'unknown';

export type DiscordConnectionState = 'connected' | 'disconnected' | 'connecting' | 'error' | 'unknown';

export type DataFreshness = 'fresh' | 'stale' | 'unknown';

export type SupportState = 'supported' | 'not_supported' | 'unknown';

export interface StatusSnapshot {
  uiActive: boolean;
  uiVisibility: UiVisibility;
  engineProcess: EngineProcessState;
  discord: DiscordConnectionState;
  dataFreshness: DataFreshness;
  simulatedError: { code: string; message: string } | null;
  support: SupportState;
}

/** Zustand einer asynchronen Ressource – fehlende Daten sind nie stillschweigend 0/Erfolg. */
export type AsyncResource<T> =
  | { state: 'loading'; previous: null }
  | { state: 'ready'; data: T; receivedAt: string }
  | { state: 'stale'; data: T | null; receivedAt: string | null; reason: string }
  | { state: 'error'; error: StructuredError; data: T | null; receivedAt: string | null }
  | { state: 'unavailable'; reason: string }
  | { state: 'unknown'; reason: string };

export function deriveEngineProcessState(
  engine: EngineStatusData | null,
  error: StructuredError | null,
  lifecycleHint: EngineProcessState | null = null,
): EngineProcessState {
  if (engine) return engine.lifecycle === 'running' ? 'running' : 'stopping';
  if (error) {
    if (error.code === 'ENGINE_INCOMPATIBLE_PROTOCOL' || error.code === 'INVALID_PROTOCOL_VERSION') return 'incompatible';
    if (error.code === 'ENGINE_STATE_MISSING') return lifecycleHint === 'stopped' ? 'stopped' : 'stopped';
    if (
      error.code === 'ENGINE_UNAVAILABLE' ||
      error.code === 'ENGINE_TIMEOUT' ||
      error.code === 'ENGINE_TRANSPORT' ||
      error.code === 'ENGINE_STATE_INVALID' ||
      error.code === 'ENGINE_BAD_RESPONSE'
    ) {
      return 'unreachable';
    }
    return lifecycleHint ?? 'unknown';
  }
  if (lifecycleHint) return lifecycleHint;
  return 'unknown';
}

export function deriveDiscordState(
  engine: EngineStatusData | null,
  engineProcess: EngineProcessState,
): DiscordConnectionState {
  if (engineProcess !== 'running' || !engine) return 'unknown';
  return engine.discord.state;
}

export function isStale(receivedAt: string | null, nowMs: number, maxAgeMs = 10_000): boolean {
  if (!receivedAt) return true;
  const t = Date.parse(receivedAt);
  if (!Number.isFinite(t)) return true;
  return nowMs - t > maxAgeMs;
}

export function deriveDataFreshness(receivedAt: string | null, nowMs: number, maxAgeMs = 10_000): DataFreshness {
  if (!receivedAt) return 'unknown';
  return isStale(receivedAt, nowMs, maxAgeMs) ? 'stale' : 'fresh';
}

export function deriveStatusSnapshot(input: {
  engine: EngineStatusData | null;
  error: StructuredError | null;
  receivedAt: string | null;
  nowMs: number;
  uiVisibility?: UiVisibility;
  maxAgeMs?: number;
  lifecycleHint?: EngineProcessState | null;
  support?: SupportState;
}): StatusSnapshot {
  const engineProcess = deriveEngineProcessState(input.engine, input.error, input.lifecycleHint ?? null);
  return {
    uiActive: true,
    uiVisibility: input.uiVisibility ?? 'visible',
    engineProcess,
    discord: deriveDiscordState(input.engine, engineProcess),
    dataFreshness: input.engine
      ? deriveDataFreshness(input.receivedAt, input.nowMs, input.maxAgeMs)
      : input.error && input.receivedAt
        ? 'stale'
        : 'unknown',
    simulatedError: input.engine?.simulatedError?.active ? input.engine.simulatedError : null,
    support: input.support ?? 'supported',
  };
}

export const ENGINE_STATE_LABELS: Record<EngineProcessState, string> = {
  running: 'Engine aktiv',
  stopped: 'Engine gestoppt',
  starting: 'Engine startet',
  stopping: 'Engine beendet sich',
  unreachable: 'Engine nicht erreichbar',
  incompatible: 'Engine nicht kompatibel',
  unknown: 'Engine-Status unbekannt',
};

export const DISCORD_STATE_LABELS: Record<DiscordConnectionState, string> = {
  connected: 'Discord verbunden',
  disconnected: 'Discord getrennt',
  connecting: 'Discord-Verbindungsversuch',
  error: 'Discord-Fehler',
  unknown: 'Discord-Status unbekannt',
};

export function describeEngineState(state: EngineProcessState): string {
  return ENGINE_STATE_LABELS[state];
}

export function describeDiscordState(state: DiscordConnectionState): string {
  return DISCORD_STATE_LABELS[state];
}

export function describeSupport(state: SupportState): string {
  if (state === 'supported') return 'Unterstützt';
  if (state === 'not_supported') return 'Nicht unterstützt';
  return 'Unbekannt';
}

export function describeStatus(snapshot: StatusSnapshot): { headline: string; tone: 'ok' | 'warn' | 'error' | 'neutral' } {
  if (snapshot.engineProcess === 'incompatible') return { headline: 'Engine nicht kompatibel', tone: 'error' };
  if (snapshot.engineProcess === 'unreachable') return { headline: 'Engine nicht erreichbar', tone: 'warn' };
  if (snapshot.engineProcess === 'stopped') return { headline: 'Engine gestoppt', tone: 'neutral' };
  if (snapshot.engineProcess === 'stopping') return { headline: 'Engine beendet sich', tone: 'warn' };
  if (snapshot.engineProcess === 'starting') return { headline: 'Engine startet', tone: 'warn' };
  if (snapshot.engineProcess === 'running') {
    if (snapshot.simulatedError) return { headline: 'Engine aktiv – simulierter Fehler', tone: 'error' };
    if (snapshot.discord === 'connected') return { headline: 'Engine aktiv – Discord verbunden', tone: 'ok' };
    if (snapshot.discord === 'connecting') return { headline: 'Engine aktiv – Discord-Verbindungsversuch', tone: 'warn' };
    if (snapshot.discord === 'error') return { headline: 'Engine aktiv – Discord-Fehler', tone: 'error' };
    if (snapshot.discord === 'disconnected') return { headline: 'Engine aktiv – Discord getrennt', tone: 'warn' };
    return { headline: 'Engine aktiv – Discord-Status unbekannt', tone: 'neutral' };
  }
  return { headline: 'Status unbekannt', tone: 'neutral' };
}

export function errorTone(error: StructuredError | null): 'error' | 'warn' | 'neutral' {
  if (!error) return 'neutral';
  if (error.retryable) return 'warn';
  return 'error';
}
