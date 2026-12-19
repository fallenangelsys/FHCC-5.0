import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import http from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { HEADERS, LIMITS, PROTOCOL_VERSION, ROUTES } from '@fhcc5/contracts';
import { ConfigStore } from '@fhcc5/configuration/node';
import { RotatingLogger } from '@fhcc5/diagnostics/logger';
import { startEngineServer, type RunningEngineServer } from '../src/http-server.js';
import { TestEngine } from '../src/test-engine.js';

const TOKEN = 'synthetic-test-token-0123456789abcdef0123456789abcdef';

interface TestResponse {
  status: number;
  headers: http.IncomingHttpHeaders;
  json: Record<string, unknown>;
  raw: string;
}

let dir: string;
let server: RunningEngineServer;
let shutdownCalls: number;
let crashCalls: number;

function reqId(suffix: string): string {
  return `req-${suffix.padEnd(10, '0')}`;
}

function request(
  method: string,
  path: string,
  options: { body?: string; token?: string | null; requestId?: string | null; protocol?: string | null; headers?: Record<string, string>; origin?: string } = {},
): Promise<TestResponse> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string> = { host: `127.0.0.1:${server.port}`, ...(options.headers ?? {}) };
    const token = options.token === undefined ? TOKEN : options.token;
    if (token !== null) headers[HEADERS.authorization] = `Bearer ${token}`;
    const rid = options.requestId === undefined ? reqId('default') : options.requestId;
    if (rid !== null) headers[HEADERS.requestId] = rid;
    const proto = options.protocol === undefined ? String(PROTOCOL_VERSION) : options.protocol;
    if (proto !== null) headers[HEADERS.protocolVersion] = proto;
    if (options.origin) headers.origin = options.origin;
    if (options.body !== undefined) headers['content-type'] = headers['content-type'] ?? 'application/json';
    const payload = options.body === undefined ? null : Buffer.from(options.body, 'utf8');
    if (payload) headers['content-length'] = String(payload.length);
    const req = http.request({ host: '127.0.0.1', port: server.port, method, path, headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let json: Record<string, unknown> = {};
        try { json = JSON.parse(raw) as Record<string, unknown>; } catch { /* leer */ }
        resolve({ status: res.statusCode ?? 0, headers: res.headers, json, raw });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function errorCode(res: TestResponse): string | undefined {
  return (res.json.error as { code?: string } | undefined)?.code;
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'fhcc5-engine-test-'));
  shutdownCalls = 0;
  crashCalls = 0;
  const logger = new RotatingLogger({ filePath: join(dir, 'logs', 'engine.log'), maxBytes: 64 * 1024, maxFiles: 2, source: 'engine-test' });
  const engine = new TestEngine({ instanceId: 'test-instance-0001', pid: process.pid, engineVersion: '0.3.0', nodeVersion: process.version, rssProvider: () => 12345678 });
  server = await startEngineServer({
    engine,
    configStore: new ConfigStore(dir),
    logger,
    token: TOKEN,
    onShutdown: () => { shutdownCalls += 1; },
    onCrash: () => { crashCalls += 1; },
  });
});

afterEach(async () => {
  await server.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
});

describe('local HTTP hardening', () => {
  it('rejects missing or wrong bearer token without leaking details', async () => {
    const missing = await request('GET', ROUTES.status, { token: null });
    expect(missing.status).toBe(401);
    expect(errorCode(missing)).toBe('UNAUTHORIZED');
    const wrong = await request('GET', ROUTES.status, { token: 'falscher-token' });
    expect(wrong.status).toBe(401);
    expect(wrong.raw).not.toContain(TOKEN);
    expect(wrong.headers['access-control-allow-origin']).toBeUndefined();
    expect(wrong.headers['cache-control']).toBe('no-store');
  });

  it('rejects browser origins, foreign host headers and invalid request metadata', async () => {
    const origin = await request('GET', ROUTES.status, { origin: 'https://evil.example' });
    expect(origin.status).toBe(403);
    expect(errorCode(origin)).toBe('FORBIDDEN_ORIGIN');
    const host = await request('GET', ROUTES.status, { headers: { host: 'evil.example' } });
    expect(host.status).toBe(400);
    expect(errorCode(host)).toBe('BAD_HOST');
    const rid = await request('GET', ROUTES.status, { requestId: null });
    expect(rid.status).toBe(400);
    expect(errorCode(rid)).toBe('INVALID_REQUEST_ID');
    const badRid = await request('GET', ROUTES.status, { requestId: 'bad id with spaces' });
    expect(badRid.status).toBe(400);
    expect(errorCode(badRid)).toBe('INVALID_REQUEST_ID');
    const noProto = await request('GET', ROUTES.status, { protocol: null });
    expect(noProto.status).toBe(400);
    expect(errorCode(noProto)).toBe('INVALID_PROTOCOL_VERSION');
    const wrongProto = await request('GET', ROUTES.status, { protocol: '999' });
    expect(wrongProto.status).toBe(426);
    expect(errorCode(wrongProto)).toBe('ENGINE_INCOMPATIBLE_PROTOCOL');
  });

  it('restricts routes and methods and requires JSON for bodies', async () => {
    const notFound = await request('GET', '/api/v1/does-not-exist');
    expect(notFound.status).toBe(404);
    expect(errorCode(notFound)).toBe('NOT_FOUND');
    const method = await request('DELETE', ROUTES.status);
    expect(method.status).toBe(405);
    expect(errorCode(method)).toBe('METHOD_NOT_ALLOWED');
    const media = await request('PUT', ROUTES.config, { body: JSON.stringify({ expectedRevision: 0, values: {} }), headers: { 'content-type': 'text/plain' } });
    expect(media.status).toBe(415);
    expect(errorCode(media)).toBe('UNSUPPORTED_MEDIA_TYPE');
    const badJson = await request('PUT', ROUTES.config, { body: '{kaputt', headers: { 'x-test': '1' } });
    expect(badJson.status).toBe(400);
    expect(errorCode(badJson)).toBe('INVALID_REQUEST');
  });

  it('enforces the body size limit', async () => {
    const big = 'x'.repeat(LIMITS.maxBodyBytes + 10);
    const res = await request('POST', ROUTES.testEvents, { body: JSON.stringify({ type: 'discord.connect', pad: big }) });
    expect(res.status).toBe(413);
    expect(errorCode(res)).toBe('PAYLOAD_TOO_LARGE');
  });
});

describe('authenticated API behavior', () => {
  it('returns validated status, overview, modules and diagnostics envelopes', async () => {
    const res = await request('GET', ROUTES.status);
    expect(res.status).toBe(200);
    expect(res.json.requestId).toBe(reqId('default'));
    expect(res.json.protocolVersion).toBe(PROTOCOL_VERSION);
    const data = res.json.data as Record<string, unknown>;
    expect(data.testMode).toBe(true);
    expect((data.discord as { state: string }).state).toBe('disconnected');
    expect(data.simulatedError).toBeNull();

    const overview = await request('GET', ROUTES.overview);
    const o = overview.json.data as { server: { onlineCount: unknown; name: string }; modules: { registered: number; implemented: number } };
    expect(o.server.onlineCount).toBeNull();
    expect(o.server.name).toContain('TESTUMGEBUNG');
    expect(o.modules.registered).toBe(33);
    expect(o.modules.implemented).toBe(0);

    const modules = await request('GET', ROUTES.modules);
    const m = modules.json.data as { modules: Array<{ serviceState: string; availabilityState: string }> };
    expect(m.modules).toHaveLength(33);
    expect(m.modules.every((x) => x.serviceState === 'not_implemented' && x.availabilityState === 'not_supported')).toBe(true);

    const diag = await request('GET', ROUTES.diagnostics);
    const d = diag.json.data as { engine: { rssBytes: number; dataDirectory: string }; limits: { maxBodyBytes: number } };
    expect(d.engine.rssBytes).toBe(12345678);
    expect(d.engine.dataDirectory).not.toContain(':');
    expect(d.limits.maxBodyBytes).toBe(LIMITS.maxBodyBytes);
  });

  it('validates configuration input, uses optimistic concurrency and persists atomically', async () => {
    const initial = await request('GET', ROUTES.config);
    expect(initial.status).toBe(200);
    const initialDoc = (initial.json.data as { config: { revision: number } }).config;
    expect(initialDoc.revision).toBe(0);

    const invalid = await request('PUT', ROUTES.config, {
      requestId: reqId('invalid'),
      body: JSON.stringify({ expectedRevision: 0, values: { general: { language: 'de', minimizeToTray: true, startEngineWithUi: false }, modules: { enabledIds: ['tickets'] } } }),
    });
    expect(invalid.status).toBe(400);
    expect(errorCode(invalid)).toBe('CONFIG_VALIDATION');

    const invalidScheme = await request('PUT', ROUTES.config, {
      requestId: reqId('invalid-scheme'),
      body: JSON.stringify({ expectedRevision: 0, values: { general: { language: 'de', minimizeToTray: true, startEngineWithUi: false }, modules: { enabledIds: [] }, appearance: { scheme: 'Light', motion: true } } }),
    });
    expect(invalidScheme.status).toBe(400);
    expect(errorCode(invalidScheme)).toBe('CONFIG_VALIDATION');

    const values = { general: { language: 'en', minimizeToTray: false, startEngineWithUi: false }, modules: { enabledIds: ['tickets'] }, appearance: { scheme: 'Forest', motion: false } };
    const saved = await request('PUT', ROUTES.config, { requestId: reqId('save1'), body: JSON.stringify({ expectedRevision: 0, values }) });
    expect(saved.status).toBe(200);
    expect((saved.json.data as { config: { revision: number } }).config.revision).toBe(1);
    const onDisk = JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8')) as { revision: number; schemaVersion: number; values: { appearance: { scheme: string; motion: boolean } } };
    expect(onDisk.revision).toBe(1);
    expect(onDisk.schemaVersion).toBe(2);
    expect(onDisk.values.appearance).toEqual({ scheme: 'Forest', motion: false });

    const conflict = await request('PUT', ROUTES.config, { requestId: reqId('conflict'), body: JSON.stringify({ expectedRevision: 0, values }) });
    expect(conflict.status).toBe(409);
    expect(errorCode(conflict)).toBe('CONFIG_CONFLICT');
    expect((conflict.json.error as { details: { currentRevision: number } }).details.currentRevision).toBe(1);
  });

  it('persists appearance (theme and motion) across a real engine restart', async () => {
    const initial = await request('GET', ROUTES.config);
    expect(initial.status).toBe(200);
    const values = {
      general: { language: 'de', minimizeToTray: true, startEngineWithUi: false },
      modules: { enabledIds: ['tickets'] },
      appearance: { scheme: 'Sky', motion: false },
    };
    const saved = await request('PUT', ROUTES.config, { requestId: reqId('restart1'), body: JSON.stringify({ expectedRevision: 0, values }) });
    expect(saved.status).toBe(200);
    expect((saved.json.data as { config: { revision: number; values: { appearance: unknown } } }).config.values.appearance).toEqual({ scheme: 'Sky', motion: false });

    await server.close();
    const logger = new RotatingLogger({ filePath: join(dir, 'logs', 'engine-restart.log'), maxBytes: 64 * 1024, maxFiles: 2, source: 'engine-test' });
    const engine = new TestEngine({ instanceId: 'test-instance-0002', pid: process.pid, engineVersion: '0.3.0', nodeVersion: process.version, rssProvider: () => 12345678 });
    server = await startEngineServer({ engine, configStore: new ConfigStore(dir), logger, token: TOKEN, onShutdown: () => { shutdownCalls += 1; }, onCrash: () => { crashCalls += 1; } });

    const after = await request('GET', ROUTES.config);
    expect(after.status).toBe(200);
    const doc = (after.json.data as { config: { revision: number; schemaVersion: number; values: { general: { language: string }; modules: { enabledIds: string[] }; appearance: unknown } } }).config;
    expect(doc.schemaVersion).toBe(2);
    expect(doc.revision).toBe(1);
    expect(doc.values.appearance).toEqual({ scheme: 'Sky', motion: false });
    expect(doc.values.modules.enabledIds).toEqual(['tickets']);
    expect(doc.values.general.language).toBe('de');
  });

  it('replays duplicate request IDs once and rejects reused IDs with different content', async () => {
    const values = { general: { language: 'de', minimizeToTray: true, startEngineWithUi: false }, modules: { enabledIds: ['levels'] }, appearance: { scheme: 'Base', motion: true } };
    const body = JSON.stringify({ expectedRevision: 0, values });
    const first = await request('PUT', ROUTES.config, { requestId: reqId('dup'), body });
    expect(first.status).toBe(200);
    expect((first.json.data as { config: { revision: number } }).config.revision).toBe(1);
    const replay = await request('PUT', ROUTES.config, { requestId: reqId('dup'), body });
    expect(replay.status).toBe(200);
    expect(replay.headers[HEADERS.idempotentReplay]).toBe('1');
    expect((replay.json.data as { config: { revision: number } }).config.revision).toBe(1);
    expect(JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8')).revision).toBe(1);
    const conflict = await request('PUT', ROUTES.config, {
      requestId: reqId('dup'),
      body: JSON.stringify({ expectedRevision: 1, values: { ...values, modules: { enabledIds: [] } } }),
    });
    expect(conflict.status).toBe(409);
    expect(errorCode(conflict)).toBe('REQUEST_ID_CONFLICT');
  });

  it('handles controlled test events, crash flag and explicit shutdown confirmation', async () => {
    const connect = await request('POST', ROUTES.testEvents, { requestId: reqId('event1'), body: JSON.stringify({ type: 'discord.connect' }) });
    expect(connect.status).toBe(200);
    expect((connect.json.data as { discord: { state: string } }).discord.state).toBe('connected');
    const status = await request('GET', ROUTES.status, { requestId: reqId('status2') });
    expect((status.json.data as { discord: { state: string } }).discord.state).toBe('connected');

    const raise = await request('POST', ROUTES.testEvents, { requestId: reqId('event2'), body: JSON.stringify({ type: 'error.raise' }) });
    expect(raise.status).toBe(200);
    const after = await request('GET', ROUTES.status, { requestId: reqId('status3') });
    expect((after.json.data as { simulatedError: { active: boolean } }).simulatedError.active).toBe(true);

    const badEvent = await request('POST', ROUTES.testEvents, { requestId: reqId('event3'), body: JSON.stringify({ type: 'role.delete' }) });
    expect(badEvent.status).toBe(400);
    expect(errorCode(badEvent)).toBe('TEST_EVENT_INVALID');

    const crash = await request('POST', ROUTES.testEvents, { requestId: reqId('event4'), body: JSON.stringify({ type: 'crash' }) });
    expect(crash.status).toBe(200);
    expect((crash.json.data as { crashScheduled: boolean }).crashScheduled).toBe(true);
    await new Promise((r) => setTimeout(r, 120));
    expect(crashCalls).toBe(1);

    const noConfirm = await request('POST', ROUTES.shutdown, { requestId: reqId('stop1'), body: JSON.stringify({ confirm: 'no' }) });
    expect(noConfirm.status).toBe(400);
    expect(errorCode(noConfirm)).toBe('SHUTDOWN_CONFIRMATION_REQUIRED');
    const stop = await request('POST', ROUTES.shutdown, { requestId: reqId('stop2'), body: JSON.stringify({ confirm: 'STOP_TEST_ENGINE' }) });
    expect(stop.status).toBe(200);
    expect(stop.json.data).toEqual({ stopping: true });
    await new Promise((r) => setTimeout(r, 120));
    expect(shutdownCalls).toBe(1);
  });
});
