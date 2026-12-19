#!/usr/bin/env node
/**
 * FHCC 5.0 – synthetische Test-Engine (Phase 03).
 * Startet nur mit --test-mode. Keine Discord-Verbindung, keine produktiven
 * Tokens, keine produktiven Datenbanken, kein Autostart, keine Dienstregistrierung.
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_VERSION, ENGINE_INSTANCE_EXIT_ALREADY_RUNNING, PROTOCOL_VERSION, TEST_ENGINE_MARKER } from '@fhcc5/contracts';
import { ConfigStore } from '@fhcc5/configuration/node';
import { RotatingLogger } from '@fhcc5/diagnostics/logger';
import { parseEngineArgs } from './args.js';
import { AlreadyRunningError, acquireInstanceLock, type InstanceLock } from './instance-lock.js';
import { startEngineServer } from './http-server.js';
import { TestEngine } from './test-engine.js';
import { removeEngineStateFileIfOwned, writeEngineStateFile } from './state-file.js';

async function main(): Promise<void> {
  let args: ReturnType<typeof parseEngineArgs>;
  try {
    args = parseEngineArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`[engine] Argumentfehler: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(2);
    return;
  }
  if (!args.testMode) {
    console.error('[engine] VERWEIGERT: Die synthetische Test-Engine startet nur mit --test-mode (FHCC5_TEST_MODE=1).');
    process.exit(2);
    return;
  }

  mkdirSync(args.dataDir, { recursive: true });
  let lock: InstanceLock | null = null;
  try {
    lock = await acquireInstanceLock(args.dataDir);
  } catch (error) {
    if (error instanceof AlreadyRunningError) {
      console.error(`[engine] ${error.message} (Exit-Code ${ENGINE_INSTANCE_EXIT_ALREADY_RUNNING})`);
      process.exit(ENGINE_INSTANCE_EXIT_ALREADY_RUNNING);
      return;
    }
    throw error;
  }

  const instanceId = randomUUID();
  const logger = new RotatingLogger({
    filePath: join(args.dataDir, 'logs', 'engine.log'),
    source: 'engine',
    maxBytes: 256 * 1024,
    maxFiles: 3,
  });
  const configStore = new ConfigStore(args.dataDir);
  const configLoad = configStore.load();
  if (configLoad.status === 'corrupt') logger.warn('Konfigurationsdatei beschädigt – wird nicht überschrieben', undefined, { reason: configLoad.message });
  else if (configLoad.status === 'unsupported_version') logger.warn('Konfigurationsversion nicht unterstützt', undefined, { version: configLoad.foundVersion });
  else if (configLoad.status === 'storage_error') logger.error('Konfiguration nicht lesbar', undefined, { reason: configLoad.message });

  const engine = new TestEngine({
    instanceId,
    pid: process.pid,
    engineVersion: APP_VERSION,
    nodeVersion: process.version,
    rssProvider: () => process.memoryUsage.rss(),
  });
  const token = randomBytes(32).toString('base64url');
  let stopping = false;
  let server: Awaited<ReturnType<typeof startEngineServer>> | null = null;

  async function gracefulShutdown(exitCode: number, reason: string): Promise<void> {
    if (stopping) return;
    stopping = true;
    engine.markStopping();
    logger.info('Test-Engine wird kontrolliert beendet', undefined, { reason, exitCode });
    try {
      await server?.close();
    } catch { /* ignorieren */ }
    removeEngineStateFileIfOwned(args.dataDir, instanceId);
    try { await lock?.release(); } catch { /* ignorieren */ }
    process.exit(exitCode);
  }

  try {
    server = await startEngineServer({
      engine,
      configStore,
      logger,
      token,
      port: args.port,
      onShutdown: () => { void gracefulShutdown(0, 'shutdown-endpoint'); },
      onCrash: () => {
        // Simulierter Absturz: Zustandsdatei bleibt absichtlich als veraltete Verbindungsinformation liegen.
        logger.error('Simulierter Absturz der Test-Engine', undefined, { exitCode: 70 });
        process.exit(70);
      },
    });
  } catch (error) {
    logger.error('HTTP-Server konnte nicht starten', undefined, { reason: error instanceof Error ? error.message : 'unbekannt' });
    try { await lock.release(); } catch { /* ignorieren */ }
    console.error('[engine] Start fehlgeschlagen.');
    process.exit(1);
    return;
  }

  const startedAt = new Date().toISOString();
  writeEngineStateFile(args.dataDir, {
    schemaVersion: 1,
    instanceId,
    pid: process.pid,
    port: server.port,
    token,
    protocolVersion: PROTOCOL_VERSION,
    startedAt,
    testMode: true,
  });
  logger.info('Test-Engine gestartet', undefined, { pid: process.pid, port: server.port, protocolVersion: PROTOCOL_VERSION, lock: lock.mechanism });
  console.log(`[engine] ${TEST_ENGINE_MARKER}`);
  console.log(`[engine] bereit auf 127.0.0.1:${server.port} (pid ${process.pid}, Protokoll v${PROTOCOL_VERSION})`);

  process.on('SIGINT', () => { void gracefulShutdown(0, 'SIGINT'); });
  process.on('SIGTERM', () => { void gracefulShutdown(0, 'SIGTERM'); });

  process.on('uncaughtException', (error) => {
    logger.error('Unbehandelte Ausnahme', undefined, { reason: error.message });
    try { removeEngineStateFileIfOwned(args.dataDir, instanceId); } catch { /* ignorieren */ }
    process.exit(1);
  });
  process.on('unhandledRejection', (reason) => {
    logger.error('Unbehandelte Promise-Ablehnung', undefined, { reason: reason instanceof Error ? reason.message : String(reason) });
  });
}

// Nur starten, wenn direkt ausgeführt (nicht beim Import in Tests).
const isDirectRun = process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  main().catch((error) => {
    console.error(`[engine] Unerwarteter Startfehler: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}

export { main };
