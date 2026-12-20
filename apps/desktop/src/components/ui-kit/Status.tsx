import type { ReactNode } from 'react';
import { Icon } from './Icon.js';

export type PillTone = 'ok' | 'warn' | 'error' | 'neutral';

/** Kompakte Status-Pille (bestehende Konvention: pill pill-<tone>). */
export function Pill({ tone = 'neutral', children }: { tone?: PillTone; children: ReactNode }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

export type StatusChipState = 'active' | 'inactive' | 'simulated' | 'loading' | 'error';

export interface StatusChipProps {
  state: StatusChipState;
  label?: string | undefined;
  title?: string | undefined;
}

const STATUS_LABELS: Record<StatusChipState, string> = {
  active: 'Aktiv',
  inactive: 'Inaktiv',
  simulated: 'Simuliert',
  loading: 'Wird geladen',
  error: 'Fehler',
};

/** Status-Chip mit Punkt und Text; Farbe nie alleiniges Merkmal. */
export function StatusChip({ state, label, title }: StatusChipProps) {
  const text = label ?? STATUS_LABELS[state];
  return (
    <span
      className={`module-state status-chip status-chip-${state}`}
      title={title}
      role={state === 'loading' ? 'status' : undefined}
    >
      <i aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}

export interface FavoriteButtonProps {
  active: boolean;
  onToggle: () => void;
  labelActive?: string;
  labelInactive?: string;
  disabled?: boolean;
  size?: 'md' | 'sm';
}

/** Favoritenstern mit aria-pressed; Fokus bleibt auf der Schaltfläche. */
export function FavoriteButton({
  active,
  onToggle,
  labelActive = 'Aus Favoriten entfernen',
  labelInactive = 'Zu Favoriten hinzufügen',
  disabled = false,
  size = 'md',
}: FavoriteButtonProps) {
  return (
    <button
      type="button"
      className={['favorite-btn', size === 'sm' ? 'small' : ''].filter(Boolean).join(' ')}
      aria-label={active ? labelActive : labelInactive}
      aria-pressed={active}
      disabled={disabled}
      onClick={onToggle}
    >
      <Icon name={active ? 'starFilled' : 'star'} size={18} />
    </button>
  );
}

export function StatusDot({ tone = 'neutral' }: { tone?: 'ok' | 'warn' | 'error' | 'neutral' }) {
  return <span className={`ui-dot ui-dot-${tone}`} aria-hidden="true" />;
}
