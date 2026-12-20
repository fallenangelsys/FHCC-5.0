import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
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
 * Dialog auf Basis eines nativen <dialog>. Beim Öffnen wird showModal()
 * verwendet: Der Browser sperrt den Hintergrund, legt den Dialog in den
 * Top-Layer und stellt ::backdrop dar. Fokusfalle, Escape und Fokus-Rückgabe
 * bleiben zusätzlich für Umgebungen ohne showModal (jsdom) abgesichert.
 * Der Effekt hängt ausschließlich von `open` ab; Callback-/Ref-Änderungen bei
 * Eltern-Rerendern verschieben den Fokus daher nicht.
 */
export function Dialog({ open, title, onClose, children, footer, closeLabel = 'Schließen', initialFocusRef }: DialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const initialFocusRefRef = useRef(initialFocusRef);
  onCloseRef.current = onClose;
  initialFocusRefRef.current = initialFocusRef;

  useEffect(() => {
    if (!open) return undefined;
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const dialogEl: HTMLDialogElement = dialog;
    const active = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    previousFocus.current = active && active !== document.body ? active : null;

    if (typeof dialogEl.showModal === 'function' && !dialogEl.open) {
      try {
        dialogEl.showModal();
      } catch {
        // jsdom/ältere Umgebung: Fallback unten setzt das open-Attribut.
      }
    }
    if (!dialogEl.open) dialogEl.setAttribute('open', '');

    const target = initialFocusRefRef.current?.current ?? focusableIn(dialogEl)[0] ?? dialogEl;
    target.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusableIn(dialogEl);
      if (items.length === 0) {
        event.preventDefault();
        dialogEl.focus();
        return;
      }
      const first = items[0] as HTMLElement;
      const last = items[items.length - 1] as HTMLElement;
      const activeEl = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (activeEl === first || !dialogEl.contains(activeEl)) {
          event.preventDefault();
          last.focus();
        }
      } else if (activeEl === last || !dialogEl.contains(activeEl)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (dialogEl.open) {
        if (typeof dialogEl.close === 'function') {
          try { dialogEl.close(); } catch { /* egal */ }
        }
        dialogEl.removeAttribute('open');
      }
      const prev = previousFocus.current;
      previousFocus.current = null;
      if (prev && document.contains(prev) && typeof prev.focus === 'function') prev.focus();
    };
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={(event) => { event.preventDefault(); onCloseRef.current(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onCloseRef.current(); }}
    >
      <div className="card-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="iconbtn dialog-close" aria-label={closeLabel} onClick={() => onCloseRef.current()}>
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
  /** Auslöser, zu dem der Fokus beim Schließen zurückkehrt. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Flyout-Menü mit Fokusführung (Pfeiltasten, Home/End, Escape) und inert im
 * Ruhezustand. Beim Öffnen erhält der erste Menüeintrag den Fokus; beim
 * Schließen kehrt der Fokus zum Auslöser zurück. Die Tastatursteuerung ist auf
 * den Flyout-Kontext begrenzt (Handler am Panel, kein globaler keydown-Listener).
 */
export function Flyout({ open, title, items, onSelect, onClose, closeLabel = 'Menü schließen', ariaLabel, returnFocusRef }: FlyoutProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const returnFocusRefRef = useRef(returnFocusRef);
  onCloseRef.current = onClose;
  returnFocusRefRef.current = returnFocusRef;

  useEffect(() => {
    if (!open) return undefined;
    const panel = panelRef.current;
    if (!panel) return undefined;
    const active = returnFocusRefRef.current?.current
      ?? (typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null);
    previousFocus.current = active && active !== document.body ? active : null;
    const target = panel.querySelector<HTMLElement>('.flyout-link:not(:disabled)')
      ?? panel.querySelector<HTMLElement>('.flyout-close')
      ?? panel;
    target.focus();
    return () => {
      const prev = previousFocus.current;
      previousFocus.current = null;
      if (prev && document.contains(prev) && typeof prev.focus === 'function') prev.focus();
    };
  }, [open]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('.flyout-link:not(:disabled)'));
    const activeIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onCloseRef.current();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      if (buttons.length === 0) return;
      event.preventDefault();
      const next = buttons[(activeIndex + 1 + buttons.length) % buttons.length];
      next?.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      if (buttons.length === 0) return;
      event.preventDefault();
      const prevIndex = activeIndex < 0 ? buttons.length - 1 : (activeIndex - 1 + buttons.length) % buttons.length;
      buttons[prevIndex]?.focus();
    } else if (event.key === 'Home' && buttons.length > 0) {
      event.preventDefault();
      buttons[0]?.focus();
    } else if (event.key === 'End' && buttons.length > 0) {
      event.preventDefault();
      buttons[buttons.length - 1]?.focus();
    }
  }

  return (
    <section
      ref={panelRef}
      className={open ? 'flyout open' : 'flyout'}
      aria-hidden={open ? undefined : true}
      aria-labelledby={titleId}
      aria-label={ariaLabel}
      role="dialog"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      {...(open ? {} : { inert: true })}
    >
      <div className="flyout-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="iconbtn flyout-close" aria-label={closeLabel} onClick={() => onCloseRef.current()}>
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
