import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon.js';

function focusableIn(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )).filter((el) => !el.hasAttribute('hidden') && el.getAttribute('aria-hidden') !== 'true');
}

export interface DialogProps {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Dialog auf Basis von <dialog>. Fokusfalle, Escape und Fokus-Rückgabe werden
 * unabhängig von der Browserunterstützung (auch in jsdom) sichergestellt.
 */
export function Dialog({ open, title, onClose, children, footer, closeLabel = 'Schließen', initialFocusRef }: DialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function' && !dialog.open) {
      try { dialog.showModal(); } catch { /* jsdom/ältere Umgebung */ }
    }
    const target = initialFocusRef?.current ?? focusableIn(dialog)[0] ?? dialog;
    target.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const current = dialogRef.current;
      if (!current) return;
      const items = focusableIn(current);
      if (items.length === 0) {
        event.preventDefault();
        current.focus();
        return;
      }
      const first = items[0] as HTMLElement;
      const last = items[items.length - 1] as HTMLElement;
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (active === first || !current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const dialogEl = dialogRef.current;
      if (dialogEl && typeof dialogEl.close === 'function' && dialogEl.open) {
        try { dialogEl.close(); } catch { /* egal */ }
      }
      const prev = previousFocus.current;
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) prev.focus();
      previousFocus.current = null;
    };
  }, [open, onClose, initialFocusRef]);

  if (!open) return null;
  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      open
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="card-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="iconbtn dialog-close" aria-label={closeLabel} onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className="dialog-body">{children}</div>
      {footer ? <div className="dialog-footer">{footer}</div> : null}
    </dialog>
  );
}

export interface FlyoutItem {
  id: string;
  label: string;
  icon?: IconName;
  description?: string;
  pressed?: boolean;
}

export interface FlyoutProps {
  open: boolean;
  title: ReactNode;
  items: readonly FlyoutItem[];
  onSelect: (id: string) => void;
  onClose: () => void;
  closeLabel?: string;
  ariaLabel?: string;
}

/** Flyout-Menü mit Fokusführung (Pfeiltasten, Home/End, Escape) und inert im Ruhezustand. */
export function Flyout({ open, title, items, onSelect, onClose, closeLabel = 'Menü schließen', ariaLabel }: FlyoutProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      const panel = panelRef.current;
      if (!panel) return;
      const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('.flyout-link'));
      const activeIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        if (buttons.length === 0) return;
        event.preventDefault();
        const next = buttons[(activeIndex + 1 + buttons.length) % buttons.length];
        next?.focus();
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        if (buttons.length === 0) return;
        event.preventDefault();
        const prev = buttons[(activeIndex - 1 + buttons.length) % buttons.length];
        prev?.focus();
      } else if (event.key === 'Home' && buttons.length > 0) {
        event.preventDefault();
        buttons[0]?.focus();
      } else if (event.key === 'End' && buttons.length > 0) {
        event.preventDefault();
        buttons[buttons.length - 1]?.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <section
      ref={panelRef}
      className={open ? 'flyout open' : 'flyout'}
      aria-hidden={open ? undefined : true}
      aria-labelledby={titleId}
      aria-label={ariaLabel}
      role="dialog"
      tabIndex={-1}
      {...(open ? {} : { inert: true })}
    >
      <div className="flyout-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="iconbtn flyout-close" aria-label={closeLabel} onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className="flyout-grid">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="flyout-link"
            aria-pressed={item.pressed}
            onClick={() => onSelect(item.id)}
          >
            {item.icon ? <span className="flyout-icon" aria-hidden="true"><Icon name={item.icon} size={19} /></span> : null}
            <span className="flyout-label">
              <span>{item.label}</span>
              {item.description ? <small>{item.description}</small> : null}
            </span>
            <span className="flyout-trail" aria-hidden="true"><Icon name="arrowRight" size={15} /></span>
          </button>
        ))}
      </div>
    </section>
  );
}
