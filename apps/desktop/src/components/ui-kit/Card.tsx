import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon.js';
import { StatusChip, type StatusChipState } from './Status.js';

export interface CardProps {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  as?: 'section' | 'article' | 'div';
  headingId?: string;
}

export function Card({ title, actions, children, className, as: Tag = 'section', headingId }: CardProps) {
  return (
    <Tag className={['card', className ?? ''].filter(Boolean).join(' ')}>
      {title || actions ? (
        <div className="card-head">
          {title ? <h2 id={headingId}>{title}</h2> : <span />}
          {actions ? <div className="card-actions">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </Tag>
  );
}

export interface MetricProps {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon?: IconName;
  accent?: boolean;
}

/** Kennzahl-Karte (Master: .metric). */
export function Metric({ label, value, detail, icon, accent = false }: MetricProps) {
  return (
    <div className={['metric', accent ? 'metric-accent' : ''].filter(Boolean).join(' ')}>
      <small>{label}</small>
      {icon ? <span className="symbol" aria-hidden="true"><Icon name={icon} size={20} /></span> : null}
      <div>
        <strong>{value}</strong>
        {detail ? <div className="metric-foot">{detail}</div> : null}
      </div>
    </div>
  );
}

export interface ModuleTileProps {
  title: string;
  description: string;
  icon: IconName;
  state: StatusChipState;
  stateLabel?: string;
  meta?: string;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  onOpen?: () => void;
  openLabel?: string;
  layout?: 'cards' | 'list';
}

/** Modulkachel mit Status-Chip, Favoritenstern und Öffnen-Schaltfläche. */
export function ModuleTile({
  title,
  description,
  icon,
  state,
  stateLabel,
  meta,
  favorite = false,
  onToggleFavorite,
  onOpen,
  openLabel = 'Konfigurieren',
  layout = 'cards',
}: ModuleTileProps) {
  return (
    <article className={layout === 'list' ? 'module-tile tile-list' : 'module-tile'}>
      <div className="tile-top">
        <span className="module-glyph" aria-hidden="true"><Icon name={icon} size={22} /></span>
        <StatusChip state={state} label={stateLabel} />
        {onToggleFavorite ? (
          <button
            type="button"
            className="favorite-btn"
            aria-label={favorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
            aria-pressed={favorite}
            onClick={onToggleFavorite}
          >
            <Icon name={favorite ? 'starFilled' : 'star'} size={18} />
          </button>
        ) : null}
      </div>
      <div className="tile-text">
        <h3>
          {onOpen ? (
            <button type="button" className="module-name" onClick={onOpen}>{title}</button>
          ) : title}
        </h3>
        <p>{description}</p>
      </div>
      <div className="tile-end">
        {meta ? <span className="tile-meta">{meta}</span> : null}
        {onOpen ? (
          <button type="button" className="tile-open" onClick={onOpen}>
            <span>{openLabel}</span>
            <span aria-hidden="true"><Icon name="arrowRight" size={15} /></span>
          </button>
        ) : null}
      </div>
    </article>
  );
}

export interface CategoryButtonProps {
  label: string;
  count?: number;
  icon?: IconName;
  pressed: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

/** Kategorie-/Register-Schaltfläche der Seitenleiste (Master: .category-btn). */
export function CategoryButton({ label, count, icon, pressed, onSelect, disabled = false }: CategoryButtonProps) {
  return (
    <button
      type="button"
      className="category-btn"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onSelect}
    >
      {icon ? <span className="category-mark" aria-hidden="true"><Icon name={icon} size={17} /></span> : null}
      <span className="grow">{label}</span>
      {typeof count === 'number' ? <span className="category-count">{count}</span> : null}
    </button>
  );
}
