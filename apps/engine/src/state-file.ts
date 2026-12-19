import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { LIMITS, type EngineStateFile } from '@fhcc5/contracts';
import { atomicWriteJson } from '@fhcc5/configuration/node';
import { z } from 'zod';

export const EngineStateFileSchema = z
  .object({
    schemaVersion: z.literal(1),
    instanceId: z.string().min(8),
    pid: z.number().int().positive(),
    port: z.number().int().positive().max(65535),
    token: z.string().min(32),
    protocolVersion: z.number().int().positive(),
    startedAt: z.string().min(1),
    testMode: z.literal(true),
  })
  .strict();

export function stateFilePath(dataDir: string): string {
  return join(dataDir, LIMITS.engineStateFile);
}

export function writeEngineStateFile(dataDir: string, state: EngineStateFile): string {
  const path = stateFilePath(dataDir);
  atomicWriteJson(path, state);
  return path;
}

/** Entfernt die Zustandsdatei nur, wenn sie zu dieser Instanz gehört. */
export function removeEngineStateFileIfOwned(dataDir: string, instanceId: string): boolean {
  const path = stateFilePath(dataDir);
  if (!existsSync(path)) return false;
  try {
    const parsed = EngineStateFileSchema.safeParse(JSON.parse(readFileSync(path, 'utf8')));
    if (!parsed.success || parsed.data.instanceId !== instanceId) return false;
    rmSync(path, { force: true });
    return true;
  } catch {
    return false;
  }
}
