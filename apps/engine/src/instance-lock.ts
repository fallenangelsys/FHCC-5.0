/**
 * Einzelinstanz-Sperre für die Test-Engine.
 * Windows: Named Pipe (\\.\pipe\fhcc5-engine-test-<hash>); ein zweiter Prozess
 * erhält EADDRINUSE und beendet sich, ohne eine zweite Engine zu starten.
 * POSIX (nur für Tests/CI): exklusive Lock-Datei mit PID-Prüfung.
 */
import { createHash } from 'node:crypto';
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeSync } from 'node:fs';
import { createServer, type Server } from 'node:net';
import { join, resolve } from 'node:path';

export class AlreadyRunningError extends Error {
  constructor(message = 'Für dieses Datenverzeichnis läuft bereits eine Engine-Instanz.') {
    super(message);
    this.name = 'AlreadyRunningError';
  }
}

export interface InstanceLock {
  mechanism: 'windows_named_pipe' | 'exclusive_lock_file';
  release(): Promise<void>;
}

function pipeName(dataDir: string): string {
  const hash = createHash('sha256').update(resolve(dataDir).toLowerCase()).digest('hex').slice(0, 16);
  return `\\\\.\\pipe\\fhcc5-engine-test-${hash}`;
}

export async function acquireInstanceLock(
  dataDir: string,
  platform: NodeJS.Platform = process.platform,
): Promise<InstanceLock> {
  mkdirSync(dataDir, { recursive: true });
  if (platform === 'win32') {
    const name = pipeName(dataDir);
    const server = createServer((socket) => {
      // Die Sperr-Pipe dient nur der Exklusivität; sie transportiert keine Daten.
      socket.end();
    });
    await new Promise<void>((resolvePromise, rejectPromise) => {
      const onError = (error: NodeJS.ErrnoException) => {
        server.removeListener('listening', onListening);
        if (error.code === 'EADDRINUSE' || error.code === 'EACCES') rejectPromise(new AlreadyRunningError());
        else rejectPromise(error);
      };
      const onListening = () => {
        server.removeListener('error', onError);
        resolvePromise();
      };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(name);
    });
    return {
      mechanism: 'windows_named_pipe',
      release: () => new Promise<void>((res) => server.close(() => res())),
    };
  }

  const lockPath = join(dataDir, 'engine.lock');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(lockPath, 'wx', 0o600);
      writeSync(fd, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));
      closeSync(fd);
      return {
        mechanism: 'exclusive_lock_file',
        release: async () => {
          try { rmSync(lockPath, { force: true }); } catch { /* ignorieren */ }
        },
      };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'EEXIST') throw error;
      let alive = false;
      try {
        const pid = Number(JSON.parse(readFileSync(lockPath, 'utf8')).pid);
        if (Number.isInteger(pid) && pid > 0) {
          try { process.kill(pid, 0); alive = true; } catch { alive = false; }
        }
      } catch { alive = false; }
      if (alive) throw new AlreadyRunningError();
      try { rmSync(lockPath, { force: true }); } catch { /* ignorieren */ }
    }
  }
  throw new AlreadyRunningError();
}

export type { Server };
