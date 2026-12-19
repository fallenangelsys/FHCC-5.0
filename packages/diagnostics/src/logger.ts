/**
 * FHCC 5.0 – strukturiertes, redigierendes und größenbegrenztes Protokoll.
 * Node-spezifisch; wird von der Engine und Tests verwendet, nie vom Frontend.
 */
import { appendFileSync, existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { redactSecrets, redactValue } from '@fhcc5/shared';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogRecord {
  ts: string;
  level: LogLevel;
  source: string;
  message: string;
  correlationId?: string;
  data?: unknown;
}

export interface LoggerOptions {
  filePath: string;
  maxBytes?: number;
  maxFiles?: number;
  source?: string;
  now?: () => Date;
}

export class RotatingLogger {
  readonly filePath: string;
  readonly maxBytes: number;
  readonly maxFiles: number;
  readonly source: string;
  private readonly now: () => Date;

  constructor(options: LoggerOptions) {
    this.filePath = options.filePath;
    this.maxBytes = Math.max(512, options.maxBytes ?? 256 * 1024);
    this.maxFiles = Math.max(1, options.maxFiles ?? 3);
    this.source = options.source ?? 'engine';
    this.now = options.now ?? (() => new Date());
  }

  debug(message: string, correlationId?: string, data?: unknown): LogRecord {
    return this.write('debug', message, correlationId, data);
  }

  info(message: string, correlationId?: string, data?: unknown): LogRecord {
    return this.write('info', message, correlationId, data);
  }

  warn(message: string, correlationId?: string, data?: unknown): LogRecord {
    return this.write('warn', message, correlationId, data);
  }

  error(message: string, correlationId?: string, data?: unknown): LogRecord {
    return this.write('error', message, correlationId, data);
  }

  currentSize(): number {
    try {
      return existsSync(this.filePath) ? statSync(this.filePath).size : 0;
    } catch {
      return 0;
    }
  }

  private rotateIfNeeded(incomingBytes: number): void {
    const size = this.currentSize();
    if (size === 0 || size + incomingBytes <= this.maxBytes) return;
    // Älteste Datei entfernen, dann .log -> .log.1, .log.1 -> .log.2 usw.
    for (let i = this.maxFiles - 1; i >= 1; i--) {
      const src = i === 1 ? this.filePath : `${this.filePath}.${i - 1}`;
      const dst = `${this.filePath}.${i}`;
      if (existsSync(src)) {
        if (existsSync(dst)) rmSync(dst, { force: true });
        renameSync(src, dst);
      }
    }
  }

  private write(level: LogLevel, message: string, correlationId?: string, data?: unknown): LogRecord {
    const record: LogRecord = {
      ts: this.now().toISOString(),
      level,
      source: this.source,
      message: redactSecrets(message).slice(0, 1024),
      ...(correlationId ? { correlationId: redactSecrets(correlationId).slice(0, 64) } : {}),
      ...(data === undefined ? {} : { data: redactValue(data) }),
    };
    const line = `${JSON.stringify(record)}\n`;
    const bytes = Buffer.byteLength(line, 'utf8');
    try {
      mkdirSync(dirname(this.filePath), { recursive: true });
      if (bytes > this.maxBytes) {
        // Einzelne überlange Zeile wird gekürzt, damit die Größengrenze gilt.
        record.message = `${record.message.slice(0, Math.max(0, this.maxBytes - 200))}…`;
        const clipped = `${JSON.stringify(record)}\n`;
        this.rotateIfNeeded(Buffer.byteLength(clipped, 'utf8'));
        appendFileSync(this.filePath, clipped, { encoding: 'utf8' });
        return record;
      }
      this.rotateIfNeeded(bytes);
      appendFileSync(this.filePath, line, { encoding: 'utf8' });
    } catch {
      // Ein Protokollfehler darf die Anwendung nicht abstürzen lassen.
    }
    return record;
  }
}
