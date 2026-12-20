import { useEffect, type ReactNode } from 'react';
import type { StructuredError } from '@fhcc5/diagnostics';
import { Button } from './Button.js';

export type NoticeTone = 'info' | 'warn' | 'error' | 'neutral';

export interface NoticeBoxProps {
  tone?: NoticeTone;
  title?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Hinweisbox mit ehrlicher Rolle (Fehler: alert, sonst status). */
export function NoticeBox({ tone = 'info', title, children, action, className }: NoticeBoxProps) {
  return (
    <div
      className={['notice', `notice-${tone}`, className ?? ''].filter(Boolean).join(' ')}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {title ? <strong>{title}</strong> : null}
      <div className={title ? 'notice-body' : undefined}>{children}</div>
      {action ? <div className="notice-action">{action}</div> : null}
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
}

/** Leerzustand (Master: .empty). */
export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="empty">
      {icon ? <div className="empty-icon" aria-hidden="true">{icon}</div> : null}
      <h3>{title}</h3>
      {description ? <p>{description}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export interface ToastProps {
  message: ReactNode;
  open: boolean;
  onDismiss?: () => void;
  durationMs?: number;
}

/** Toast (Master: 3,2 s, role="status"); der Timer läuft nur bei offenem Toast. */
export function Toast({ message, open, onDismiss, durationMs = 3200 }: ToastProps) {
  useEffect(() => {
    if (!open || durationMs <= 0 || !onDismiss) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [open, durationMs, onDismiss]);
  if (!open) return null;
  return (
    <div className="toast" role="status">
      <span>{message}</span>
      {onDismiss ? (
        <button type="button" className="toast-close" aria-label="Hinweis schließen" onClick={onDismiss}>×</button>
      ) : null}
    </div>
  );
}

/** Kompatibler Fehlerhinweis für bestehende Phase-03-Seiten. */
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

export function RetryAction({ onRetry, label = 'Erneut versuchen' }: { onRetry: () => void; label?: string }) {
  return <Button variant="secondary" size="sm" onClick={onRetry}>{label}</Button>;
}
