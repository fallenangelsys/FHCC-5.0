import os from 'node:os';
import { join, resolve } from 'node:path';

export interface EngineArgs {
  testMode: boolean;
  dataDir: string;
  port: number;
}

export function defaultDataDir(env: NodeJS.ProcessEnv = process.env): string {
  if (env.FHCC5_DATA_DIR) return resolve(env.FHCC5_DATA_DIR);
  if (process.platform === 'win32') {
    const base = env.LOCALAPPDATA || join(os.homedir(), 'AppData', 'Local');
    return join(base, 'FHCC-5.0', 'dev');
  }
  const base = env.XDG_DATA_HOME || join(os.homedir(), '.local', 'share');
  return join(base, 'fhcc5-dev');
}

/**
 * Die synthetische Test-Engine startet nur mit ausdrücklicher Testfreigabe
 * (--test-mode oder FHCC5_TEST_MODE=1). Ohne Freigabe verweigert sie den Start,
 * damit nie versehentlich eine produktive Instanz entsteht.
 */
export function parseEngineArgs(argv: string[], env: NodeJS.ProcessEnv = process.env): EngineArgs {
  let testMode = env.FHCC5_TEST_MODE === '1';
  let dataDir = defaultDataDir(env);
  let port = 0;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === undefined) continue;
    if (arg === '--test-mode') {
      testMode = true;
      continue;
    }
    if (arg === '--data-dir' || arg === '--port') {
      const value = argv[i + 1];
      if (value === undefined) throw new Error(`Wert fehlt für ${arg}`);
      i += 1;
      if (arg === '--data-dir') dataDir = resolve(value);
      else {
        const parsed = Number(value);
        if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) throw new Error(`Ungültiger Port: ${value}`);
        port = parsed;
      }
      continue;
    }
    if (arg.startsWith('--data-dir=')) {
      dataDir = resolve(arg.slice('--data-dir='.length));
      continue;
    }
    if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) throw new Error(`Ungültiger Port: ${arg}`);
      port = parsed;
      continue;
    }
    throw new Error(`Unbekanntes Argument: ${arg}`);
  }
  return { testMode, dataDir, port };
}
