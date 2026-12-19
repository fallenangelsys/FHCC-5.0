/**
 * FHCC 5.0 – gemeinsame Hilfsfunktionen.
 * Reine Funktionen ohne Node- oder Browser-spezifische APIs, damit Frontend,
 * Engine und Tests dieselbe Logik verwenden.
 */

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function newRequestId(): string {
  const c = (globalThis as unknown as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const part = () => Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0');
  return `${part()}-${part()}-${part()}-${part()}`;
}

export function round(value: number, digits = 2): number {
  if (!Number.isFinite(value)) return NaN;
  // Exponenten-Verschiebung vermeidet Binär-Fließkommafehler (z. B. 1.005 * 100).
  return Number(`${Math.round(Number(`${value}e${digits}`))}e-${digits}`);
}

/** Formatiert Bytes. Fehlende Werte werden nie als 0 dargestellt. */
export function formatBytes(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return 'Unbekannt';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${round(bytes / 1024, 1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${round(bytes / (1024 * 1024), 1)} MB`;
  return `${round(bytes / (1024 * 1024 * 1024), 2)} GB`;
}

export function formatMs(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return 'Unbekannt';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${round(ms / 1000, 1)} s`;
}

export function formatPercent(percent: number | null | undefined): string {
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return 'Unbekannt';
  return `${round(percent, 2)} %`;
}

export function formatUptime(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return 'Unbekannt';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours} h ${minutes} min ${seconds} s`;
  if (minutes > 0) return `${minutes} min ${seconds} s`;
  return `${seconds} s`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (typeof iso !== 'string' || iso.length === 0) return 'Unbekannt';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unbekannt';
  return date.toLocaleString('de-DE');
}

const REDACT_PATTERNS: RegExp[] = [
  /(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi,
  /\b[MNO][A-Za-z\d_-]{20,}\.[A-Za-z\d_-]{5,}\.[A-Za-z\d_-]{25,}\b/g,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
];

/** Entfernt erkennbare Geheimnis-Muster aus Freitext. */
export function redactSecrets(input: string): string {
  let out = input;
  for (const pattern of REDACT_PATTERNS) out = out.replace(pattern, (_m, prefix?: string) => `${typeof prefix === 'string' ? prefix : ''}[REDACTED]`);
  return out;
}

const SECRET_KEY_RE = /(token|secret|password|passwd|authorization|api[-_]?key|credential|cookie)/i;

/** Redigiert sensible Felder rekursiv für Logs und Diagnoseausgaben. */
export function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[TRUNCATED]';
  if (typeof value === 'string') return redactSecrets(value).slice(0, 1024);
  if (typeof value === 'number' || typeof value === 'boolean' || value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.slice(0, 50).map((entry) => redactValue(entry, depth + 1));
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      out[key] = SECRET_KEY_RE.test(key) ? '[REDACTED]' : redactValue(entry, depth + 1);
    }
    return out;
  }
  return '[UNSERIALIZABLE]';
}

export function safeJsonStringify(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return '"[UNSERIALIZABLE]"';
  }
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1))}…`;
}
