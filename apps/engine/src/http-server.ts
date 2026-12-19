/**
 * Lokale, authentifizierte HTTP-Schnittstelle der Test-Engine.
 * Bindet ausschließlich an 127.0.0.1, prüft Host/Origin/Bearer-Token,
 * Request-ID und Protokollversion, begrenzt Nachrichtengrößen, validiert
 * Eingaben und Antworten und schützt Mutationen per Request-ID-Idempotenz.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import {
  ConfigUpdateRequestSchema,
  HEADERS,
  LIMITS,
  PROTOCOL_VERSION,
  REQUEST_ID_PATTERN,
  ROUTES,
  ShutdownRequestSchema,
  TestEventRequestSchema,
  type ErrorCode,
} from '@fhcc5/contracts';
import type { ConfigStore } from '@fhcc5/configuration/node';
import type { RotatingLogger } from '@fhcc5/diagnostics/logger';
import { TestEngine } from './test-engine.js';

export interface EngineServerOptions {
  engine: TestEngine;
  configStore: ConfigStore;
  logger: RotatingLogger;
  token: string;
  port?: number;
  onCrash?: () => void;
  onShutdown?: () => void;
}

export interface RunningEngineServer {
  port: number;
  close(): Promise<void>;
}

const HTTP_STATUS: Partial<Record<ErrorCode, number>> = {
  UNAUTHORIZED: 401,
  FORBIDDEN_ORIGIN: 403,
  BAD_HOST: 400,
  INVALID_REQUEST: 400,
  INVALID_REQUEST_ID: 400,
  INVALID_PROTOCOL_VERSION: 400,
  ENGINE_INCOMPATIBLE_PROTOCOL: 426,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  UNSUPPORTED_MEDIA_TYPE: 415,
  PAYLOAD_TOO_LARGE: 413,
  REQUEST_ID_CONFLICT: 409,
  CONFIG_VALIDATION: 400,
  CONFIG_CONFLICT: 409,
  CONFIG_CORRUPT: 409,
  CONFIG_UNSUPPORTED_VERSION: 409,
  CONFIG_STORAGE_FAILED: 500,
  TEST_EVENT_INVALID: 400,
  SHUTDOWN_CONFIRMATION_REQUIRED: 400,
  INTERNAL_ERROR: 500,
};

interface IdempotencyEntry {
  fingerprint: string;
  status: number;
  body: string;
  expiresAt: number;
}

function sha256(input: string | Buffer): string {
  return createHash('sha256').update(input).digest('hex');
}

function tokenEquals(expectedHash: Buffer, provided: string): boolean {
  const providedHash = createHash('sha256').update(provided).digest();
  return providedHash.length === expectedHash.length && timingSafeEqual(providedHash, expectedHash);
}

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders: Record<string, string> = {},
): string {
  const text = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...extraHeaders,
  });
  res.end(text);
  return text;
}

function errorBody(code: ErrorCode, message: string, requestId: string | null, details?: unknown) {
  return {
    requestId,
    error: { code, message, ...(details === undefined ? {} : { details }) },
  };
}

export async function startEngineServer(options: EngineServerOptions): Promise<RunningEngineServer> {
  const { engine, configStore, logger, token } = options;
  const tokenHash = createHash('sha256').update(token).digest();
  const idempotency = new Map<string, IdempotencyEntry>();
  let boundPort = 0;

  const server: Server = createServer((req, res) => {
    void handle(req, res).catch((error) => {
      const requestId = headerValue(req, HEADERS.requestId);
      logger.error('Interner Fehler bei HTTP-Anfrage', requestId ?? undefined, { message: error instanceof Error ? error.message : 'unbekannt' });
      if (!res.headersSent) {
        sendJson(res, 500, errorBody('INTERNAL_ERROR', 'Interner Fehler der Test-Engine.', requestId ?? null));
      } else {
        res.end();
      }
    });
  });

  function headerValue(req: IncomingMessage, name: string): string | null {
    const value = req.headers[name];
    if (Array.isArray(value)) return value[0] ?? null;
    return typeof value === 'string' ? value : null;
  }

  function fail(res: ServerResponse, code: ErrorCode, message: string, requestId: string | null, details?: unknown): number {
    const status = HTTP_STATUS[code] ?? 500;
    sendJson(res, status, errorBody(code, message, requestId, details));
    return status;
  }

  function ok(res: ServerResponse, requestId: string, data: unknown, replay = false): number {
    sendJson(
      res,
      200,
      { requestId, protocolVersion: PROTOCOL_VERSION, data },
      replay ? { [HEADERS.idempotentReplay]: '1' } : {},
    );
    return 200;
  }

  function readBody(req: IncomingMessage): Promise<{ ok: true; text: string } | { ok: false; code: ErrorCode; message: string }> {
    return new Promise((resolvePromise) => {
      const contentLength = req.headers['content-length'];
      if (contentLength !== undefined) {
        const declared = Number(contentLength);
        if (!Number.isFinite(declared) || declared < 0) {
          resolvePromise({ ok: false, code: 'INVALID_REQUEST', message: 'Ungültige Content-Length-Angabe.' });
          return;
        }
        if (declared > LIMITS.maxBodyBytes) {
          req.resume();
          resolvePromise({ ok: false, code: 'PAYLOAD_TOO_LARGE', message: 'Anfrage überschreitet das Größenlimit.' });
          return;
        }
      }
      const chunks: Buffer[] = [];
      let total = 0;
      let done = false;
      req.on('data', (chunk: Buffer) => {
        if (done) return;
        total += chunk.length;
        if (total > LIMITS.maxBodyBytes) {
          done = true;
          req.resume();
          resolvePromise({ ok: false, code: 'PAYLOAD_TOO_LARGE', message: 'Anfrage überschreitet das Größenlimit.' });
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => {
        if (done) return;
        done = true;
        resolvePromise({ ok: true, text: Buffer.concat(chunks).toString('utf8') });
      });
      req.on('error', () => {
        if (done) return;
        done = true;
        resolvePromise({ ok: false, code: 'INVALID_REQUEST', message: 'Anfrage konnte nicht gelesen werden.' });
      });
    });
  }

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const method = (req.method ?? '').toUpperCase();
    const rawUrl = req.url ?? '';
    let pathname: string;
    try {
      pathname = new URL(rawUrl, 'http://127.0.0.1').pathname;
    } catch {
      fail(res, 'INVALID_REQUEST', 'Ungültiger Anfragepfad.', null);
      return;
    }

    // 1. Nur lokale Verbindungen (zusätzlich zur Bindung an 127.0.0.1).
    const remote = req.socket.remoteAddress ?? '';
    if (!(remote === '127.0.0.1' || remote === '::ffff:127.0.0.1' || remote === '::1')) {
      fail(res, 'FORBIDDEN_ORIGIN', 'Nur lokale Verbindungen sind erlaubt.', null);
      return;
    }
    // 2. Kein Browser-Kontext / keine fremde Webseite: Origin-Header ist verboten.
    if (req.headers.origin !== undefined || req.headers['sec-fetch-site'] !== undefined) {
      fail(res, 'FORBIDDEN_ORIGIN', 'Anfragen mit Browser-Origin sind nicht erlaubt.', null);
      return;
    }
    // 3. Host-Kopf muss exakt an den lokalen Listener gebunden sein (DNS-Rebinding-Schutz).
    const host = headerValue(req, 'host');
    if (host !== `127.0.0.1:${boundPort}`) {
      fail(res, 'BAD_HOST', 'Ungültiger Host-Kopf.', null);
      return;
    }
    // 4. Authentifizierung über Bearer-Token (konstante Zeit über Hash-Vergleich).
    const authorization = headerValue(req, HEADERS.authorization);
    if (!authorization || !authorization.startsWith('Bearer ') || !tokenEquals(tokenHash, authorization.slice(7))) {
      fail(res, 'UNAUTHORIZED', 'Fehlende oder ungültige Authentifizierung.', null);
      return;
    }
    // 5. Request-ID: Pflicht, Format begrenzt, keine Steuerzeichen.
    const requestId = headerValue(req, HEADERS.requestId);
    if (!requestId || !REQUEST_ID_PATTERN.test(requestId)) {
      fail(res, 'INVALID_REQUEST_ID', 'X-FHCC-Request-Id fehlt oder ist ungültig.', null);
      return;
    }
    // 6. Protokollversion.
    const protocolHeader = headerValue(req, HEADERS.protocolVersion);
    if (!protocolHeader || !/^\d+$/.test(protocolHeader)) {
      fail(res, 'INVALID_PROTOCOL_VERSION', 'X-FHCC-Protocol-Version fehlt oder ist ungültig.', requestId);
      return;
    }
    const protocol = Number(protocolHeader);
    if (protocol !== PROTOCOL_VERSION) {
      fail(res, 'ENGINE_INCOMPATIBLE_PROTOCOL', 'Nicht kompatible Protokollversion.', requestId, {
        expected: PROTOCOL_VERSION,
        received: protocol,
      });
      return;
    }

    const routeMethods: Record<string, readonly string[]> = {
      [ROUTES.status]: ['GET'],
      [ROUTES.overview]: ['GET'],
      [ROUTES.modules]: ['GET'],
      [ROUTES.config]: ['GET', 'PUT'],
      [ROUTES.diagnostics]: ['GET'],
      [ROUTES.testEvents]: ['POST'],
      [ROUTES.shutdown]: ['POST'],
    };
    const allowed = routeMethods[pathname];
    if (!allowed) {
      logger.warn('Unbekannte Route', requestId, { method, path: pathname });
      fail(res, 'NOT_FOUND', 'Route nicht gefunden.', requestId);
      return;
    }
    if (!allowed.includes(method)) {
      fail(res, 'METHOD_NOT_ALLOWED', 'Methode nicht erlaubt.', requestId);
      return;
    }

    let rawBody = '';
    if (method === 'PUT' || method === 'POST') {
      const contentType = headerValue(req, 'content-type') ?? '';
      if (!contentType.toLowerCase().startsWith('application/json')) {
        req.resume();
        fail(res, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type muss application/json sein.', requestId);
        return;
      }
      const body = await readBody(req);
      if (!body.ok) {
        logger.warn('Anfrage abgelehnt', requestId, { code: body.code, path: pathname });
        fail(res, body.code, body.message, requestId);
        return;
      }
      rawBody = body.text;
    } else if (Number(req.headers['content-length'] ?? 0) > 0) {
      req.resume();
      fail(res, 'INVALID_REQUEST', 'GET-Anfragen dürfen keinen Inhalt enthalten.', requestId);
      return;
    }

    // Idempotenzschutz für Mutationen: gleiche Request-ID + gleicher Inhalt => gleiche Antwort, keine zweite Aktion.
    const nowMs = Date.now();
    for (const [key, entry] of idempotency) {
      if (entry.expiresAt <= nowMs) idempotency.delete(key);
    }
    const fingerprint = method === 'PUT' || method === 'POST' ? sha256(`${method} ${pathname}\n${rawBody}`) : null;
    if (fingerprint) {
      const existing = idempotency.get(requestId);
      if (existing) {
        if (existing.fingerprint !== fingerprint) {
          logger.warn('Request-ID-Konflikt', requestId, { method, path: pathname });
          fail(res, 'REQUEST_ID_CONFLICT', 'Request-ID wurde bereits mit anderem Inhalt verwendet.', requestId);
          return;
        }
        res.writeHead(existing.status, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          [HEADERS.idempotentReplay]: '1',
        });
        res.end(existing.body);
        logger.info('Idempotente Wiederholung beantwortet', requestId, { method, path: pathname });
        return;
      }
    }

    const jsonBody = (): unknown => {
      try {
        return JSON.parse(rawBody);
      } catch {
        return undefined;
      }
    };

    let status = 200;
    let data: unknown = null;
    let error: { code: ErrorCode; message: string; details?: unknown } | null = null;
    let postAction: (() => void) | null = null;
    let replayHeaders: Record<string, string> = {};

    switch (`${method} ${pathname}`) {
      case `GET ${ROUTES.status}`:
        data = engine.status();
        break;
      case `GET ${ROUTES.overview}`:
        data = engine.overview();
        break;
      case `GET ${ROUTES.modules}`:
        data = engine.modules();
        break;
      case `GET ${ROUTES.diagnostics}`:
        data = engine.diagnostics();
        break;
      case `GET ${ROUTES.config}`: {
        const loaded = configStore.load();
        if (loaded.status === 'ok') data = { config: loaded.config };
        else if (loaded.status === 'corrupt') error = { code: 'CONFIG_CORRUPT', message: loaded.message };
        else if (loaded.status === 'unsupported_version') error = { code: 'CONFIG_UNSUPPORTED_VERSION', message: `Schema-Version ${loaded.foundVersion} wird nicht unterstützt.` };
        else error = { code: 'CONFIG_STORAGE_FAILED', message: loaded.message };
        break;
      }
      case `PUT ${ROUTES.config}`: {
        const parsedJson = jsonBody();
        if (parsedJson === undefined) {
          error = { code: 'INVALID_REQUEST', message: 'Anfrage enthält kein gültiges JSON.' };
          break;
        }
        const parsed = ConfigUpdateRequestSchema.safeParse(parsedJson);
        if (!parsed.success) {
          error = {
            code: 'CONFIG_VALIDATION',
            message: 'Konfigurationsanfrage entspricht nicht dem Schema.',
            details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
          };
          break;
        }
        const saved = configStore.save(parsed.data.values, parsed.data.expectedRevision);
        if (saved.status === 'ok') data = { config: saved.config };
        else if (saved.status === 'validation_error') error = { code: 'CONFIG_VALIDATION', message: 'Konfigurationswerte sind ungültig.', details: saved.issues };
        else if (saved.status === 'conflict') error = { code: 'CONFIG_CONFLICT', message: 'Konfiguration wurde inzwischen geändert.', details: { currentRevision: saved.currentRevision } };
        else if (saved.status === 'corrupt') error = { code: 'CONFIG_CORRUPT', message: saved.message };
        else if (saved.status === 'unsupported_version') error = { code: 'CONFIG_UNSUPPORTED_VERSION', message: `Schema-Version ${saved.foundVersion} wird nicht unterstützt.` };
        else error = { code: 'CONFIG_STORAGE_FAILED', message: saved.message };
        break;
      }
      case `POST ${ROUTES.testEvents}`: {
        const parsedJson = jsonBody();
        if (parsedJson === undefined) {
          error = { code: 'INVALID_REQUEST', message: 'Anfrage enthält kein gültiges JSON.' };
          break;
        }
        const parsed = TestEventRequestSchema.safeParse(parsedJson);
        if (!parsed.success) {
          error = { code: 'TEST_EVENT_INVALID', message: 'Unbekanntes Testereignis.' };
          break;
        }
        const result = engine.applyTestEvent(parsed.data.type, requestId);
        data = result;
        if (result.crashScheduled && options.onCrash) {
          replayHeaders = {};
          postAction = () => setTimeout(() => options.onCrash?.(), 60);
        }
        break;
      }
      case `POST ${ROUTES.shutdown}`: {
        const parsedJson = jsonBody();
        const parsed = ShutdownRequestSchema.safeParse(parsedJson);
        if (!parsed.success) {
          error = { code: 'SHUTDOWN_CONFIRMATION_REQUIRED', message: 'Bestätigung „STOP_TEST_ENGINE“ fehlt.' };
          break;
        }
        engine.markStopping();
        data = { stopping: true };
        if (options.onShutdown) postAction = () => setTimeout(() => options.onShutdown?.(), 30);
        break;
      }
      default:
        error = { code: 'NOT_FOUND', message: 'Route nicht gefunden.' };
    }

    if (error) {
      status = HTTP_STATUS[error.code] ?? 500;
      const bodyText = JSON.stringify(errorBody(error.code, error.message, requestId, error.details));
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(bodyText);
      if (fingerprint && status < 500) {
        idempotency.set(requestId, { fingerprint, status, body: bodyText, expiresAt: nowMs + 10 * 60 * 1000 });
      }
      logger.warn('Anfrage fehlgeschlagen', requestId, { method, path: pathname, code: error.code, status });
    } else {
      status = 200;
      const bodyText = JSON.stringify({ requestId, protocolVersion: PROTOCOL_VERSION, data });
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...replayHeaders,
      });
      res.end(bodyText);
      if (fingerprint) {
        idempotency.set(requestId, { fingerprint, status, body: bodyText, expiresAt: nowMs + 10 * 60 * 1000 });
      }
      logger.info('Anfrage verarbeitet', requestId, { method, path: pathname, status });
    }
    if (postAction) postAction();
    void replayHeaders;
  }

  await new Promise<void>((resolvePromise, rejectPromise) => {
    const onError = (error: Error) => rejectPromise(error);
    server.once('error', onError);
    server.listen(options.port ?? 0, '127.0.0.1', () => {
      server.removeListener('error', onError);
      const address = server.address();
      if (!address || typeof address === 'string') {
        rejectPromise(new Error('Kein TCP-Listener erhalten.'));
        return;
      }
      boundPort = address.port;
      resolvePromise();
    });
  });

  return {
    port: boundPort,
    close: () =>
      new Promise<void>((resolvePromise) => {
        server.close(() => resolvePromise());
        server.closeAllConnections?.();
      }),
  };
}
