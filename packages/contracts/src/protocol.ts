/**
 * FHCC 5.0 – Protokollkonstanten zwischen Desktop-Client (Rust) und Engine.
 * Jede Änderung an Pfaden, Headern oder Vertragsversionen ist eine
 * Vertragsänderung und benötigt eine neue PROTOCOL_VERSION.
 */

export const APP_VERSION = '0.3.0';
export const API_VERSION = 'v1' as const;
export const PROTOCOL_VERSION = 1 as const;

export const HEADERS = {
  authorization: 'authorization',
  requestId: 'x-fhcc-request-id',
  protocolVersion: 'x-fhcc-protocol-version',
  idempotentReplay: 'x-fhcc-idempotent-replay',
} as const;

export const LIMITS = {
  maxBodyBytes: 64 * 1024,
  maxResponseBytes: 512 * 1024,
  maxConfigBytes: 8 * 1024,
  maxRequestIdLength: 64,
  engineStateFile: 'engine.json',
  configFile: 'config.json',
  logFile: 'logs/engine.log',
} as const;

export const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export const ROUTES = {
  status: '/api/v1/status',
  overview: '/api/v1/overview',
  modules: '/api/v1/modules',
  config: '/api/v1/config',
  diagnostics: '/api/v1/diagnostics',
  testEvents: '/api/v1/test-events',
  shutdown: '/api/v1/shutdown',
} as const;

export type ApiRoute = (typeof ROUTES)[keyof typeof ROUTES];

export const TEST_ENGINE_MARKER = 'FHCC 5.0 TEST-ENGINE – synthetisch, keine Discord-Verbindung' as const;
export const ENGINE_INSTANCE_EXIT_ALREADY_RUNNING = 3 as const;
export const SHUTDOWN_CONFIRMATION = 'STOP_TEST_ENGINE' as const;

export const ERROR_CODES = [
  'UNAUTHORIZED',
  'FORBIDDEN_ORIGIN',
  'BAD_HOST',
  'INVALID_REQUEST',
  'INVALID_REQUEST_ID',
  'INVALID_PROTOCOL_VERSION',
  'ENGINE_INCOMPATIBLE_PROTOCOL',
  'NOT_FOUND',
  'METHOD_NOT_ALLOWED',
  'UNSUPPORTED_MEDIA_TYPE',
  'PAYLOAD_TOO_LARGE',
  'REQUEST_ID_CONFLICT',
  'CONFIG_VALIDATION',
  'CONFIG_CONFLICT',
  'CONFIG_CORRUPT',
  'CONFIG_UNSUPPORTED_VERSION',
  'CONFIG_STORAGE_FAILED',
  'TEST_EVENT_INVALID',
  'SHUTDOWN_CONFIRMATION_REQUIRED',
  'ENGINE_STATE_MISSING',
  'ENGINE_STATE_INVALID',
  'ENGINE_UNAVAILABLE',
  'ENGINE_TIMEOUT',
  'ENGINE_BAD_RESPONSE',
  'ENGINE_TRANSPORT',
  'ENGINE_ALREADY_RUNNING',
  'ENGINE_UNSUPPORTED_MODE',
  'ENGINE_AUTH_FAILED',
  'ENGINE_PAYLOAD_TOO_LARGE',
  'ENGINE_HTTP_ERROR',
  'ENGINE_ERROR',
  'UI_BRIDGE_ERROR',
  'UI_WINDOW_ERROR',
  'UI_TEST_HARNESS_ERROR',
  'UNSUPPORTED_FEATURE',
  'INTERNAL_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** Technische Retry-Eigenschaft je Fehlercode (keine Endlos-Wiederholung). */
export const RETRYABLE_ERRORS: ReadonlySet<ErrorCode> = new Set<ErrorCode>([
  'ENGINE_UNAVAILABLE',
  'ENGINE_TIMEOUT',
  'ENGINE_TRANSPORT',
  'ENGINE_STATE_MISSING',
  'ENGINE_STATE_INVALID',
  'UI_BRIDGE_ERROR',
]);

export type EngineStateFile = {
  schemaVersion: 1;
  instanceId: string;
  pid: number;
  port: number;
  token: string;
  protocolVersion: number;
  startedAt: string;
  testMode: true;
};
