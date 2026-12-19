import type { ReactNode } from 'react';
import type { StructuredError } from '@fhcc5/diagnostics';

export function StatusPill({ tone, children }: { tone: 'ok' | 'warn' | 'error' | 'neutral'; children: ReactNode }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

export function ErrorNotice({ error, onRetry }: { error: StructuredError | null; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <div className="notice notice-error" role="alert">
      <strong>{error.userMessage}</strong>
      <p className="technical">
        Code: {error.code}
        {error.requestId ? ` · Anfrage-ID: ${error.requestId}` : ''}
      </p>
      {onRetry ? <button type="button" onClick={onRetry}>Erneut versuchen</button> : null}
    </div>
  );
}

export function InfoNotice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'neutral' }) {
  return <div className={`notice notice-${tone}`} role="status">{children}</div>;
}

export function UnknownValue({ label }: { label?: string }) {
  return <span className="unknown">{label ?? 'Unbekannt'}</span>;
}
