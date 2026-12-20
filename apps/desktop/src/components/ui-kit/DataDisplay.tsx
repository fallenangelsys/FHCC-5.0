import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon.js';
import { EmptyState } from './Feedback.js';

export type SortDirection = 'ascending' | 'descending' | 'none';

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  render: (row: T, index: number) => ReactNode;
  sort?: SortDirection;
}

export interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  caption?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: ReactNode;
  getRowKey?: (row: T, index: number) => string | number;
  onRowClick?: (row: T, index: number) => void;
  className?: string;
}

/** Semantische Tabelle mit Beschriftung, Sortierangaben und Leerzustand. */
export function DataTable<T>({
  columns,
  rows,
  caption,
  emptyTitle = 'Keine Einträge',
  emptyDescription,
  getRowKey,
  onRowClick,
  className,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }
  return (
    <div className={['tablewrap', className ?? ''].filter(Boolean).join(' ')}>
      <table className="table">
        {caption ? <caption>{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col" aria-sort={col.sort && col.sort !== 'none' ? col.sort : undefined}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={getRowKey ? getRowKey(row, index) : index}
              onClick={onRowClick ? () => onRowClick(row, index) : undefined}
            >
              {columns.map((col) => (
                <td key={col.key}>{col.render(row, index)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface ListRowProps {
  icon?: IconName;
  title: ReactNode;
  detail?: ReactNode;
  trailing?: ReactNode;
  action?: ReactNode;
}

/** Listenzeile (Master: .line). */
export function ListRow({ icon, title, detail, trailing, action }: ListRowProps) {
  return (
    <div className="line">
      {icon ? <span className="line-icon" aria-hidden="true"><Icon name={icon} size={17} /></span> : null}
      <div className="grow">
        <strong>{title}</strong>
        {detail ? <small>{detail}</small> : null}
      </div>
      {action}
      {trailing ? <span className="line-tail">{trailing}</span> : null}
    </div>
  );
}

export interface ListProps {
  children: ReactNode;
  label?: string;
}

export function List({ children, label }: ListProps) {
  return <div className="list" role="list" aria-label={label}>{children}</div>;
}

export interface ViewToggleProps {
  value: 'cards' | 'list';
  onChange: (value: 'cards' | 'list') => void;
  label?: string;
}

/** Ansichtsumschalter Karten/Liste mit aria-pressed und Pfeiltasten. */
export function ViewToggle({ value, onChange, label = 'Ansicht' }: ViewToggleProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next = value === 'cards' ? 'list' : 'cards';
      onChange(next);
      const group = event.currentTarget;
      requestAnimationFrame(() => {
        const target = group.querySelector<HTMLButtonElement>(next === 'cards' ? '[data-view="cards"]' : '[data-view="list"]');
        target?.focus();
      });
    }
  };
  return (
    <div className="view-toggle" role="group" aria-label={label} onKeyDown={onKeyDown}>
      <button
        type="button"
        data-view="cards"
        aria-label="Kartenansicht"
        aria-pressed={value === 'cards'}
        onClick={() => onChange('cards')}
      >
        <Icon name="grid" size={18} />
      </button>
      <button
        type="button"
        data-view="list"
        aria-label="Listenansicht"
        aria-pressed={value === 'list'}
        onClick={() => onChange('list')}
      >
        <Icon name="list" size={18} />
      </button>
    </div>
  );
}

export interface TabsItem {
  id: string;
  label: ReactNode;
  icon?: IconName;
  disabled?: boolean;
}

export interface TabsProps {
  items: readonly TabsItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  variant?: 'segmented' | 'navigation';
}

/** Registerleiste; Pfeiltasten/Home/End bewegen den Fokus, Enter/Leertaste wählt. */
export function Tabs({ items, value, onChange, label, variant = 'segmented' }: TabsProps) {
  const baseId = useId();
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const enabled = items.filter((item) => !item.disabled);
    if (enabled.length === 0) return;
    const currentIndex = enabled.findIndex((item) => item.id === value);
    let next: TabsItem | undefined;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = enabled[(currentIndex + 1 + enabled.length) % enabled.length];
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = enabled[(currentIndex - 1 + enabled.length) % enabled.length];
    else if (event.key === 'Home') next = enabled[0];
    else if (event.key === 'End') next = enabled[enabled.length - 1];
    if (!next && (event.key === ' ' || event.key === 'Enter')) {
      const active = items.find((item) => item.id === value);
      if (active && !active.disabled) onChange(active.id);
      return;
    }
    if (next) {
      event.preventDefault();
      onChange(next.id);
      const el = document.getElementById(`${baseId}-tab-${next.id}`);
      el?.focus();
    }
  };
  return (
    <div
      className={variant === 'navigation' ? 'tabs admin-nav' : 'tabs'}
      role={variant === 'navigation' ? 'navigation' : 'tablist'}
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      {items.map((item) => {
        const active = item.id === value;
        const common = {
          id: `${baseId}-tab-${item.id}`,
          type: 'button' as const,
          className: active ? 'tab active' : 'tab',
          disabled: item.disabled,
          onClick: () => onChange(item.id),
        };
        if (variant === 'navigation') {
          return (
            <button key={item.id} {...common} aria-current={active ? 'page' : undefined}>
              {item.icon ? <span aria-hidden="true"><Icon name={item.icon} size={16} /></span> : null}
              {item.label}
            </button>
          );
        }
        return (
          <button
            key={item.id}
            {...common}
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
          >
            {item.icon ? <span aria-hidden="true"><Icon name={item.icon} size={16} /></span> : null}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export interface FileUploadProps {
  id?: string;
  label: string;
  accept?: string;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  hint?: ReactNode;
  error?: ReactNode;
  buttonLabel?: string;
}

/**
 * Datei-Upload über einen nativen, fokussierbaren Datei-Input (Master:
 * .bp-file-button). Der Input bleibt per Tastatur erreichbar; die sichtbare
 * Schaltfläche erhält den Fokusrahmen über :focus-within.
 */
export function FileUpload({
  id,
  label,
  accept = 'image/png,image/jpeg,image/webp,image/gif',
  disabled = false,
  onFiles,
  hint,
  error,
  buttonLabel = 'Bild auswählen',
}: FileUploadProps) {
  const autoId = useId();
  const inputId = id ?? `file-${autoId}`;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div className="file-field">
      <label className="file-upload-label" htmlFor={inputId}>
        <span className={['btn', 'secondary', 'small', disabled ? 'is-disabled' : ''].filter(Boolean).join(' ')}>
          <Icon name="plus" size={16} />
          <span>{buttonLabel}</span>
        </span>
        <input
          id={inputId}
          className="file-upload-input"
          type="file"
          accept={accept}
          disabled={disabled}
          aria-label={label}
          aria-describedby={errorId}
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            const files = event.target.files ? Array.from(event.target.files) : [];
            onFiles(files);
            event.target.value = '';
          }}
        />
      </label>
      {hint ? <small className="field-hint">{hint}</small> : null}
      {error ? <p id={errorId} className="field-error" role="alert">{error}</p> : null}
    </div>
  );
}
