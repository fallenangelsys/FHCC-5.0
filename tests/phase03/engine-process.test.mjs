/**
 * Prozess- und Isolationsprüfungen der synthetischen Test-Engine.
 * Startet den tatsächlich gebauten Engine-Prozess (apps/engine/dist/main.js)
 * mit isolierten Test-Datenverzeichnissen. Keine produktiven Dienste/Daten.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ENGINE = join(ROOT, 'apps', 'engine', 'dist', 'main.js');

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function waitFor(predicate, timeoutMs = 8000, label = 'Bedingung') {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const value = await predicate();
    if (value) return value;
    await sleep(40);
  }
  throw new Error(`Timeout: ${label}`);
}

function startEngine(dataDir, extraArgs = []) {
  const child = spawn(process.execPath, [ENGINE, '--test-mode', '--data-dir', dataDir, ...extraArgs], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => { stdout += String(d); });
  child.stderr.on('data', (d) => { stderr += String(d); });
  return { child, getStdout: () => stdout, getStderr: () => stderr };
}

function waitExit(child, timeoutMs = 8000) {
  return new Promise((resolvePromise, rejectPromise) => {
    if (child.exitCode !== null) { resolvePromise(child.exitCode); return; }
    const timer = setTimeout(() => rejectPromise(new Error('Prozess wurde nicht beendet')), timeoutMs);
    child.once('exit', (code) => { clearTimeout(timer); resolvePromise(code); });
  });
}

function request(port, method, path, options = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const headers = {
      host: options.host ?? `127.0.0.1:${port}`,
      'x-fhcc-request-id': options.requestId ?? `proc-${Math.random().toString(16).slice(2, 12)}`,
      'x-fhcc-protocol-version': String(options.protocol ?? 1),
      ...(options.headers ?? {}),
    };
    if (!options.omitAuth) headers.authorization = `Bearer ${options.token}`;
    let body = null;
    if (options.json !== undefined) {
      body = Buffer.from(JSON.stringify(options.json), 'utf8');
      headers['content-type'] = 'application/json';
      headers['content-length'] = String(body.length);
    }
    const req = http.request({ host: '127.0.0.1', port, method, path, headers, timeout: 3000 }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let parsed = null;
        try { parsed = JSON.parse(raw); } catch { /* leer */ }
        resolvePromise({ status: res.statusCode, json: parsed, raw });
      });
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', rejectPromise);
    if (body) req.write(body);
    req.end();
  });
}

function readState(dataDir) {
  const p = join(dataDir, 'engine.json');
  if (!existsSync(p)) return null;
  try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; }
}

async function startAndWaitReady(dataDir, extraArgs = []) {
  const proc = startEngine(dataDir, extraArgs);
  const state = await waitFor(() => {
    const s = readState(dataDir);
    return s && s.pid === proc.child.pid ? s : null;
  }, 8000, 'Engine-Zustandsdatei');
  return { proc, state };
}

async function cleanupProcess(proc) {
  if (proc && proc.child.exitCode === null) {
    try { proc.child.kill(); } catch { /* ignorieren */ }
    try { await waitExit(proc.child, 3000); } catch { try { proc.child.kill('SIGKILL'); } catch { /* ignorieren */ } }
  }
}

function tempDir(prefix) {
  return mkdtempSync(join(tmpdir(), `fhcc5-p03-${prefix}-`));
}

test('Test-Engine verweigert Start ohne --test-mode', async () => {
  const dir = tempDir('notest');
  try {
    const child = spawn(process.execPath, [ENGINE, '--data-dir', dir], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let err = '';
    child.stderr.on('data', (d) => { err += String(d); });
    const code = await waitExit(child);
    assert.equal(code, 2);
    assert.match(err, /VERWEIGERT/);
    assert.equal(readState(dir), null);
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test('Engine startet einzeln, zweite Instanz wird abgelehnt, kontrolliertes Beenden räumt Zustand auf', async () => {
  const dir = tempDir('single');
  let first;
  try {
    first = await startAndWaitReady(dir);
    const { state } = first;
    assert.equal(state.testMode, true);
    assert.equal(state.protocolVersion, 1);
    assert.ok(state.token.length >= 32);
    assert.ok(state.port > 0);
    const status = await request(state.port, 'GET', '/api/v1/status', { token: state.token, requestId: 'single-status-1' });
    assert.equal(status.status, 200);
    assert.equal(status.json.data.testMode, true);
    assert.equal(status.json.data.discord.state, 'disconnected');

    const second = startEngine(dir);
    const secondCode = await waitExit(second.child);
    assert.equal(secondCode, 3, second.getStderr());
    assert.equal(readState(dir).instanceId, state.instanceId, 'Zustand der ersten Instanz darf sich nicht ändern');
    const still = await request(state.port, 'GET', '/api/v1/status', { token: state.token, requestId: 'single-status-2' });
    assert.equal(still.status, 200);

    const stop = await request(state.port, 'POST', '/api/v1/shutdown', { token: state.token, requestId: 'single-stop-1', json: { confirm: 'STOP_TEST_ENGINE' } });
    assert.equal(stop.status, 200);
    const code = await waitExit(first.proc.child);
    assert.equal(code, 0);
    await waitFor(() => readState(dir) === null, 4000, 'Zustandsdatei entfernt');
    first = null;
  } finally {
    if (first) await cleanupProcess(first.proc);
    rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  }
});

test('Absturz hinterlässt veraltete Verbindungsdaten; Neustart erzeugt neue Instanz und alter Token wird abgelehnt', async () => {
  const dir = tempDir('crash');
  let first;
  let second;
  try {
    first = await startAndWaitReady(dir);
    const oldState = first.state;
    const crash = await request(oldState.port, 'POST', '/api/v1/test-events', { token: oldState.token, requestId: 'crash-event-1', json: { type: 'crash' } });
    assert.equal(crash.status, 200);
    assert.equal(crash.json.data.crashScheduled, true);
    const code = await waitExit(first.proc.child);
    assert.equal(code, 70);
    const stale = readState(dir);
    assert.equal(stale.instanceId, oldState.instanceId, 'Absturz lässt Zustandsdatei absichtlich liegen');
    await assert.rejects(() => request(oldState.port, 'GET', '/api/v1/status', { token: oldState.token, requestId: 'stale-status-1' }), /ECONNREFUSED|connect/);

    second = await startAndWaitReady(dir);
    const newState = second.state;
    assert.notEqual(newState.instanceId, oldState.instanceId);
    assert.notEqual(newState.token, oldState.token);
    const withOld = await request(newState.port, 'GET', '/api/v1/status', { token: oldState.token, requestId: 'old-token-1' });
    assert.equal(withOld.status, 401);
    const withNew = await request(newState.port, 'GET', '/api/v1/status', { token: newState.token, requestId: 'new-token-1' });
    assert.equal(withNew.status, 200);
    const stop = await request(newState.port, 'POST', '/api/v1/shutdown', { token: newState.token, requestId: 'crash-stop-1', json: { confirm: 'STOP_TEST_ENGINE' } });
    assert.equal(stop.status, 200);
    assert.equal(await waitExit(second.proc.child), 0);
    second = null;
  } finally {
    if (first) await cleanupProcess(first.proc);
    if (second) await cleanupProcess(second.proc);
    rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  }
});

test('IPC-Schutz der echten Engine: fehlender/falscher Token, Browser-Origin und falscher Host werden abgelehnt', async () => {
  const dir = tempDir('ipc');
  let started;
  try {
    started = await startAndWaitReady(dir);
    const { port, token } = started.state;
    const noAuth = await request(port, 'GET', '/api/v1/status', { omitAuth: true, requestId: 'ipc-noauth-1' });
    assert.equal(noAuth.status, 401);
    assert.equal(noAuth.json.error.code, 'UNAUTHORIZED');
    const badToken = await request(port, 'GET', '/api/v1/status', { token: 'falscher-token-0000000000000000000000000000', requestId: 'ipc-badtoken-1' });
    assert.equal(badToken.status, 401);
    assert.equal(badToken.json.error.code, 'UNAUTHORIZED');
    const origin = await request(port, 'GET', '/api/v1/status', { token, requestId: 'ipc-origin-1', headers: { origin: 'https://example.invalid' } });
    assert.equal(origin.status, 403);
    assert.equal(origin.json.error.code, 'FORBIDDEN_ORIGIN');
    const secFetch = await request(port, 'GET', '/api/v1/status', { token, requestId: 'ipc-secfetch-1', headers: { 'sec-fetch-site': 'cross-site' } });
    assert.equal(secFetch.status, 403);
    assert.equal(secFetch.json.error.code, 'FORBIDDEN_ORIGIN');
    const badHost = await request(port, 'GET', '/api/v1/status', { token, requestId: 'ipc-host-1', host: `localhost:${port}` });
    assert.equal(badHost.status, 400);
    assert.equal(badHost.json.error.code, 'BAD_HOST');
    const ok = await request(port, 'GET', '/api/v1/status', { token, requestId: 'ipc-ok-1' });
    assert.equal(ok.status, 200);
    const stop = await request(port, 'POST', '/api/v1/shutdown', { token, requestId: 'ipc-stop-1', json: { confirm: 'STOP_TEST_ENGINE' } });
    assert.equal(stop.status, 200);
    assert.equal(await waitExit(started.proc.child), 0);
    started = null;
  } finally {
    if (started) await cleanupProcess(started.proc);
    rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  }
});

test('Protokollversionskonflikt wird von der echten Engine abgelehnt', async () => {
  const dir = tempDir('protocol');
  let proc;
  try {
    const started = await startAndWaitReady(dir);
    proc = started.proc;
    const mismatch = await request(started.state.port, 'GET', '/api/v1/status', { token: started.state.token, protocol: 99, requestId: 'proto-mismatch-1' });
    assert.equal(mismatch.status, 426);
    assert.equal(mismatch.json.error.code, 'ENGINE_INCOMPATIBLE_PROTOCOL');
    const stop = await request(started.state.port, 'POST', '/api/v1/shutdown', { token: started.state.token, requestId: 'proto-stop-1', json: { confirm: 'STOP_TEST_ENGINE' } });
    assert.equal(stop.status, 200);
    assert.equal(await waitExit(proc.child), 0);
    proc = null;
  } finally {
    if (proc) await cleanupProcess(proc);
    rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
  }
});
