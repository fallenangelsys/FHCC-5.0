import { useId, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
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
  /** Beschriftung der tastaturbedienbaren Zeilenaktion; Standard: „Zeile N öffnen“. */
  rowActionLabel?: (row: T, index: number) => string;
  className?: string;
}

const INTERACTIVE_DESCENDANT = 'button, a[href], input, select, textarea, label, summary, [role="button"], [role="link"], [contenteditable="true"]';

function isInteractiveDescendant(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(INTERACTIVE_DESCENDANT));
}

/**
 * Semantische Tabelle mit Beschriftung, Sortierangaben und Leerzustand.
 * Eine Zeilenaktion (`onRowClick`) wird zusätzlich als echte Schaltfläche je
 * Zeile angeboten; Klicks auf verschachtelte Bedienelemente lösen die
 * Zeilenaktion nicht noch einmal aus.
 */
export function DataTable<T>({
  columns,
  rows,
  caption,
  emptyTitle = 'Keine Einträge',
  emptyDescription,
  getRowKey,
  onRowClick,
  rowActionLabel,
  className,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }
  function handleRowClick(event: ReactMouseEvent<HTMLTableRowElement>, row: T, index: number) {
    if (!onRowClick) return;
    if (isInteractiveDescendant(event.target)) return;
    onRowClick(row, index);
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
            {onRowClick ? <th scope="col">Aktion</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={getRowKey ? getRowKey(row, index) : index}
              onClick={onRowClick ? (event) => handleRowClick(event, row, index) : undefined}
            >
              {columns.map((col) => (
                <td key={col.key}>{col.render(row, index)}</td>
              ))}
              {onRowClick ? (
                <td>
                  <button
                    type="button"
                    className="btn secondary small row-action"
                    aria-label={rowActionLabel ? rowActionLabel(row, index) : `Zeile ${index + 1} öffnen`}
                    onClick={() => onRowClick(row, index)}
                  >
                    Öffnen
                  </button>
                </td>
              ) : null}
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

/** Listenzeile (Master: .line) als natives Listenelement. */
export function ListRow({ icon, title, detail, trailing, action }: ListRowProps) {
  return (
    <li className="line">
      {icon ? <span className="line-icon" aria-hidden="true"><Icon name={icon} size={17} /></span> : null}
      <div className="grow">
        <strong>{title}</strong>
        {detail ? <small>{detail}</small> : null}
      </div>
      {action}
      {trailing ? <span className="line-tail">{trailing}</span> : null}
    </li>
  );
}

export interface ListProps {
  children: ReactNode;
  label?: string;
}

/** Native Liste (ul/li) mit optionaler zugänglicher Beschriftung. */
export function List({ children, label }: ListProps) {
  return <ul className="list" aria-label={label}>{children}</ul>;
}

export interface ViewToggleProps {
  value: 'cards' | 'list';
  onChange: (value: 'cards' | 'list') => void;
  label?: string;
}

/** Ansichtsumschalter Karten/Liste mit aria-pressed und Pfeiltasten. */
export function ViewToggle({ value, onChange, label = 'Ansicht' }: ViewToggleProps) {
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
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
  /** Panels je Register-ID; werden als role="tabpanel" mit aria-labelledby gerendert. */
  panels?: Readonly<Record<string, ReactNode>>;
}

/**
 * Registerleiste: Pfeiltasten/Home/End bewegen nur den Fokus; Enter/Leertaste
 * wählen das fokussierte Register über die native Schaltflächenaktivierung
 * genau einmal aus. Im segmentierten Modus werden die Register über
 * aria-controls/aria-labelledby mit ihren tabpanels verbunden.
 */
export function Tabs({ items, value, onChange, label, variant = 'segmented', panels }: TabsProps) {
  const baseId = useId();
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const enabled = items.filter((item) => !item.disabled);
  const hasPanels = variant !== 'navigation' && panels !== undefined;
  const tabId = (item: TabsItem) => `${baseId}-tab-${item.id}`;
  const panelId = (item: TabsItem) => `${baseId}-panel-${item.id}`;
  const activeEnabled = enabled.some((item) => item.id === value);
  const tabStopId = enabled.some((item) => item.id === focusedId)
    ? focusedId
    : (activeEnabled ? value : enabled[0]?.id);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (enabled.length === 0) return;
    const targetId = (event.target as HTMLElement | null)?.id;
    const currentIndex = enabled.findIndex((item) => tabId(item) === targetId);
    if (currentIndex < 0) return;
    let next: TabsItem | undefined;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = enabled[(currentIndex + 1) % enabled.length];
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = enabled[(currentIndex - 1 + enabled.length) % enabled.length];
    else if (event.key === 'Home') next = enabled[0];
    else if (event.key === 'End') next = enabled[enabled.length - 1];
    if (!next) return;
    event.preventDefault();
    setFocusedId(next.id);
    document.getElementById(tabId(next))?.focus();
  };

  return (
    <>
      <div
        className={variant === 'navigation' ? 'tabs admin-nav' : 'tabs'}
        role={variant === 'navigation' ? 'navigation' : 'tablist'}
        aria-label={label}
        onKeyDown={onKeyDown}
      >
        {items.map((item) => {
          const active = item.id === value;
          const common = {
            id: tabId(item),
            type: 'button' as const,
            className: active ? 'tab active' : 'tab',
            disabled: item.disabled,
            onClick: () => {
              if (item.disabled) return;
              setFocusedId(item.id);
              onChange(item.id);
            },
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
              aria-controls={hasPanels ? panelId(item) : undefined}
              tabIndex={item.id === tabStopId ? 0 : -1}
            >
              {item.icon ? <span aria-hidden="true"><Icon name={item.icon} size={16} /></span> : null}
              {item.label}
            </button>
          );
        })}
      </div>
      {hasPanels ? items.map((item) => (
        <div
          key={`${item.id}-panel`}
          id={panelId(item)}
          className="tabpanel"
          role="tabpanel"
          aria-labelledby={tabId(item)}
          hidden={item.id !== value}
          tabIndex={0}
        >
          {panels?.[item.id] ?? null}
        </div>
      )) : null}
    </>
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
