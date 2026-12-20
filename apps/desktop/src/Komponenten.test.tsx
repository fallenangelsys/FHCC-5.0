// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useRef, useState } from 'react';
import {
  Button,
  IconButton,
  SearchButton,
  Field,
  TextInput,
  Select,
  Switch,
  Pill,
  StatusChip,
  FavoriteButton,
  Card,
  Metric,
  ModuleTile,
  CategoryButton,
  NoticeBox,
  EmptyState,
  Toast,
  Dialog,
  Flyout,
  DataTable,
  List,
  ListRow,
  ViewToggle,
  Tabs,
  FileUpload,
} from './components/ui-kit/index.js';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('P04-04 Komponentenbibliothek – Schaltflächen und Status', () => {
  it('rendert alle Button-Varianten, Zustände und verhindert Klicks bei deaktiviert/geschäftigt', () => {
    const onClick = vi.fn();
    render(
      <div>
        <Button onClick={onClick}>Primär</Button>
        <Button variant="secondary" onClick={onClick}>Sekundär</Button>
        <Button variant="text" onClick={onClick}>Text</Button>
        <Button size="sm" onClick={onClick}>Klein</Button>
        <Button disabled onClick={onClick}>Deaktiviert</Button>
        <Button busy onClick={onClick}>Speichert</Button>
        <IconButton label="Einstellungen" icon="gear" onClick={onClick} />
        <SearchButton onClick={onClick} />
        <SearchButton disabled />
      </div>,
    );
    const primary = screen.getByRole('button', { name: 'Primär' });
    expect(primary.className).toContain('btn');
    expect(screen.getByRole('button', { name: 'Sekundär' }).className).toContain('secondary');
    expect(screen.getByRole('button', { name: 'Text' }).className).toContain('text-btn');
    expect(screen.getByRole('button', { name: 'Klein' }).className).toContain('small');
    expect(screen.getByRole('button', { name: 'Deaktiviert' }).hasAttribute('disabled')).toBe(true);
    const busy = screen.getByRole('button', { name: 'Speichert' });
    expect(busy.getAttribute('aria-busy')).toBe('true');
    expect(busy.hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: 'Einstellungen' }).getAttribute('aria-label')).toBe('Einstellungen');
    const searches = screen.getAllByRole('button', { name: /Suchen/ });
    expect(searches[0]?.textContent).toContain('Strg K');
    expect(searches).toHaveLength(2);
    expect(searches[1]?.hasAttribute('disabled')).toBe(true);
    fireEvent.click(primary);
    expect(onClick).toHaveBeenCalledTimes(1);
    fireEvent.click(busy);
    fireEvent.click(screen.getByRole('button', { name: 'Deaktiviert' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('Status-Chip, Pill und Favoritenstern sind beschriftet und zugänglich', () => {
    const onToggle = vi.fn();
    render(
      <div>
        <StatusChip state="active" />
        <StatusChip state="loading" />
        <Pill tone="ok">Bestätigt</Pill>
        <FavoriteButton active={false} onToggle={onToggle} />
      </div>,
    );
    expect(screen.getByText('Aktiv').closest('.module-state')?.className).toContain('status-chip-active');
    expect(screen.getByRole('status').textContent).toContain('Wird geladen');
    expect(screen.getByText('Bestätigt').className).toContain('pill-ok');
    const fav = screen.getByRole('button', { name: 'Zu Favoriten hinzufügen' });
    expect(fav.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(fav);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

describe('P04-04 Komponentenbibliothek – Formulare', () => {
  it('beschriftet Felder, zeigt Fehler als alert und Schalter als role=switch', () => {
    const onChange = vi.fn();
    render(
      <div>
        <Field label="Name" htmlFor="name" hint="Hinweis" error="Pflichtfeld" required>
          <TextInput id="name" invalid aria-describedby="name-error" />
        </Field>
        <Field label="Status" htmlFor="status">
          <Select id="status" options={[{ value: 'all', label: 'Alle' }, { value: 'active', label: 'Aktiv' }]} />
        </Field>
        <Switch label="Animation" description="Dauerhaft gespeichert" checked onChange={onChange} />
      </div>,
    );
    const input = screen.getByLabelText(/Name/) as HTMLInputElement;
    expect(input.id).toBe('name');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('Pflichtfeld');
    expect(screen.getByText('Hinweis')).toBeTruthy();
    const select = screen.getByLabelText('Status') as HTMLSelectElement;
    expect(select.options).toHaveLength(2);
    const sw = screen.getByRole('switch', { name: 'Animation' }) as HTMLInputElement;
    expect(sw.checked).toBe(true);
    fireEvent.click(sw);
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('Datei-Upload akzeptiert nur die Auswahl und meldet Fehler', () => {
    const onFiles = vi.fn();
    render(
      <FileUpload id="upload" label="Bild auswählen" error="Nur PNG erlaubt" hint="Maximal 384 KiB" onFiles={onFiles} />,
    );
    const input = screen.getByLabelText('Bild auswählen') as HTMLInputElement;
    expect(input.type).toBe('file');
    expect(input.accept).toContain('image/png');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('Nur PNG erlaubt');
    const file = new File(['x'], 'test.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(onFiles.mock.calls[0]?.[0]).toHaveLength(1);
  });
});

describe('P04-04 Komponentenbibliothek – Karten, Listen und Feedback', () => {
  it('rendert Karten, Kennzahlen, Modulkacheln mit Favorit und Kategorie-Schaltfläche', () => {
    const onFavorite = vi.fn();
    const onOpen = vi.fn();
    const onSelect = vi.fn();
    render(
      <div>
        <Card title="Titel" actions={<Button size="sm">Aktion</Button>}><p>Inhalt</p></Card>
        <Metric label="Module" value="33" detail="Gesamt" icon="grid" />
        <ModuleTile
          title="Booster-Rollen"
          description="Beschreibung"
          icon="diamond"
          state="active"
          meta="7 Felder"
          favorite={false}
          onToggleFavorite={onFavorite}
          onOpen={onOpen}
        />
        <CategoryButton label="Moderation" count={8} icon="flag" pressed onSelect={onSelect} />
      </div>,
    );
    expect(screen.getByRole('heading', { name: 'Titel' })).toBeTruthy();
    expect(screen.getByText('33')).toBeTruthy();
    expect(screen.getByText('Module').closest('.metric')?.className).toContain('metric');
    expect(screen.getByRole('button', { name: 'Konfigurieren' }).textContent).toContain('Konfigurieren');
    fireEvent.click(screen.getByRole('button', { name: 'Konfigurieren' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Zu Favoriten hinzufügen' }));
    expect(onFavorite).toHaveBeenCalledTimes(1);
    const cat = screen.getByRole('button', { name: /Moderation/ });
    expect(cat.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(cat);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('Hinweisbox, Leerzustand und Toast erfüllen Rolle und Timer', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    const { rerender } = render(
      <div>
        <NoticeBox tone="error" title="Fehler">Text</NoticeBox>
        <NoticeBox tone="info">Hinweis</NoticeBox>
        <EmptyState title="Keine Einträge" description="Beschreibung" />
        <Toast message="Gespeichert" open onDismiss={onDismiss} durationMs={3200} />
      </div>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Fehler');
    expect(screen.getByText('Gespeichert').closest('.toast')?.getAttribute('role')).toBe('status');
    expect(screen.getByRole('heading', { name: 'Keine Einträge' })).toBeTruthy();
    vi.advanceTimersByTime(3200);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    rerender(<Toast message="Gespeichert" open={false} onDismiss={onDismiss} />);
    expect(document.querySelector('.toast')).toBeNull();
  });

  it('Tabelle zeigt Spalten, Zeilen und Leerzustand; Liste nutzt native ul/li-Semantik', () => {
    interface Row { id: string; name: string; count: number }
    const columns = [
      { key: 'name', header: 'Name', render: (row: Row) => row.name },
      { key: 'count', header: 'Anzahl', render: (row: Row) => row.count, sort: 'ascending' as const },
    ];
    const rows: Row[] = [{ id: 'a', name: 'Alpha', count: 2 }];
    const { rerender } = render(
      <div>
        <DataTable columns={columns} rows={rows} caption="Testtabelle" getRowKey={(r) => r.id} />
        <List label="Liste"><ListRow title="Zeile" detail="Detail" trailing="OK" /></List>
      </div>,
    );
    expect(screen.getByRole('table').textContent).toContain('Alpha');
    expect(screen.getByText('Testtabelle')).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Anzahl' }).getAttribute('aria-sort')).toBe('ascending');
    const list = screen.getByRole('list', { name: 'Liste' });
    expect(list.tagName).toBe('UL');
    expect(list.textContent).toContain('Zeile');
    const item = screen.getByRole('listitem');
    expect(item.tagName).toBe('LI');
    expect(item.textContent).toContain('Zeile');
    rerender(<DataTable columns={columns} rows={[]} emptyTitle="Leer" emptyDescription="Nichts da" />);
    expect(screen.getByRole('heading', { name: 'Leer' })).toBeTruthy();
  });

  it('REV-05/N-05: Zeilenaktion ist tastaturbedienbar und verschachtelte Aktionen lösen sie nicht doppelt aus', () => {
    interface Row { id: string; name: string }
    const rows: Row[] = [{ id: 'a', name: 'Alpha' }];
    const onRowClick = vi.fn();
    const onNested = vi.fn();
    const columns = [
      {
        key: 'name',
        header: 'Name',
        render: (row: Row) => (
          <span>
            {row.name}
            <button type="button" onClick={onNested}>Details</button>
          </span>
        ),
      },
    ];
    render(
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        onRowClick={onRowClick}
        rowActionLabel={(row) => `${row.name} öffnen`}
      />,
    );
    const nested = screen.getByRole('button', { name: 'Details' });
    fireEvent.click(nested);
    expect(onNested).toHaveBeenCalledTimes(1);
    expect(onRowClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Alpha'));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    const action = screen.getByRole('button', { name: 'Alpha öffnen' });
    expect(action.tagName).toBe('BUTTON');
    expect(action.getAttribute('type')).toBe('button');
    expect(action.tabIndex).not.toBe(-1);
    fireEvent.click(action);
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(onNested).toHaveBeenCalledTimes(1);
  });
});

describe('P04-04 Komponentenbibliothek – Tastatur, Fokus und Overlays', () => {
  it('REV-06/REV-07: Tabs bewegen den Fokus, aktivieren per Klick genau einmal und verknüpfen tabpanels vollständig', () => {
    const onChange = vi.fn();
    function Harness() {
      const [tab, setTab] = useState('a');
      const [view, setView] = useState<'cards' | 'list'>('cards');
      return (
        <div>
          <Tabs
            label="Bereiche"
            value={tab}
            onChange={(id) => { onChange(id); setTab(id); }}
            items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C', disabled: true }]}
            panels={{ a: <p>Panel A</p>, b: <p>Panel B</p>, c: <p>Panel C</p> }}
          />
          <ViewToggle value={view} onChange={setView} />
        </div>
      );
    }
    render(<Harness />);
    const tabA = screen.getByRole('tab', { name: 'A' });
    const tabB = screen.getByRole('tab', { name: 'B' });
    expect(tabA.getAttribute('aria-selected')).toBe('true');
    expect(tabA.tabIndex).toBe(0);
    expect(tabB.tabIndex).toBe(-1);
    const controlsA = tabA.getAttribute('aria-controls');
    const controlsB = tabB.getAttribute('aria-controls');
    expect(controlsA).toBeTruthy();
    expect(controlsB).toBeTruthy();
    expect(controlsA).not.toBe(controlsB);
    const panelA = document.getElementById(controlsA as string);
    const panelB = document.getElementById(controlsB as string);
    expect(panelA?.getAttribute('role')).toBe('tabpanel');
    expect(panelB?.getAttribute('role')).toBe('tabpanel');
    expect(panelA?.getAttribute('aria-labelledby')).toBe(tabA.id);
    expect(panelB?.getAttribute('aria-labelledby')).toBe(tabB.id);
    expect(panelA?.hidden).toBe(false);
    expect(panelB?.hidden).toBe(true);

    tabA.focus();
    fireEvent.keyDown(tabA, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(tabB);
    expect(tabB.getAttribute('aria-selected')).toBe('false');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(tabB, { key: 'Enter' });
    fireEvent.keyDown(tabB, { key: ' ' });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(tabB);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(tabB.getAttribute('aria-selected')).toBe('true');
    expect(panelB?.hidden).toBe(false);
    expect(panelA?.hidden).toBe(true);
    fireEvent.keyDown(tabB, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(tabA);
    expect(onChange).toHaveBeenCalledTimes(1);

    const cards = screen.getByRole('button', { name: 'Kartenansicht' });
    expect(cards.getAttribute('aria-pressed')).toBe('true');
    cards.focus();
    fireEvent.keyDown(cards.parentElement as HTMLElement, { key: 'ArrowRight' });
    return waitFor(() => expect(screen.getByRole('button', { name: 'Listenansicht' }).getAttribute('aria-pressed')).toBe('true'));
  });

  it('REV-01/REV-02: Dialog nutzt showModal, hält Fokus bei Rerender, schließt per Escape und gibt Fokus zurück', async () => {
    const showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    const originalShowModal = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = showModal as unknown as typeof HTMLDialogElement.prototype.showModal;
    const close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });
    const originalClose = HTMLDialogElement.prototype.close;
    HTMLDialogElement.prototype.close = close as unknown as typeof HTMLDialogElement.prototype.close;
    try {
      function Harness() {
        const [open, setOpen] = useState(false);
        const [tick, setTick] = useState(0);
        return (
          <div>
            <button type="button" onClick={() => setOpen(true)}>Öffnen</button>
            <span data-tick>{tick}</span>
            <button type="button" onClick={() => setTick((n) => n + 1)}>Neu zeichnen</button>
            <Dialog
              open={open}
              title="Testdialog"
              onClose={() => setOpen(false)}
              footer={<button type="button" onClick={() => setOpen(false)}>Fertig</button>}
            >
              <label htmlFor="dialog-field">Feld</label>
              <input id="dialog-field" />
            </Dialog>
          </div>
        );
      }
      render(<Harness />);
      const trigger = screen.getByRole('button', { name: 'Öffnen' });
      trigger.focus();
      fireEvent.click(trigger);
      const dialog = screen.getByRole('dialog', { name: 'Testdialog' }) as HTMLDialogElement;
      expect(dialog.getAttribute('aria-modal')).toBe('true');
      expect(showModal).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Schließen' })));

      const field = screen.getByLabelText('Feld');
      field.focus();
      fireEvent.click(screen.getByRole('button', { name: 'Neu zeichnen' }));
      expect(showModal).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(field);

      const closeButton = screen.getByRole('button', { name: 'Schließen' });
      const done = screen.getByRole('button', { name: 'Fertig' });
      done.focus();
      fireEvent.keyDown(document, { key: 'Tab' });
      expect(document.activeElement).toBe(closeButton);
      closeButton.focus();
      fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
      expect(document.activeElement).toBe(done);
      fireEvent.keyDown(document, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(document.activeElement).toBe(trigger);
      expect(close).toHaveBeenCalled();
    } finally {
      HTMLDialogElement.prototype.showModal = originalShowModal;
      HTMLDialogElement.prototype.close = originalClose;
    }
  });

  it('REV-03/REV-04: Flyout fokussiert initial, begrenzt Tastatur auf den Kontext und gibt Fokus zurück', async () => {
    const onClose = vi.fn();
    function Harness() {
      const [open, setOpen] = useState(false);
      const triggerRef = useRef<HTMLButtonElement | null>(null);
      return (
        <div>
          <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>Menü öffnen</button>
          <input aria-label="Suchfeld" />
          <Flyout
            open={open}
            title="Navigation"
            returnFocusRef={triggerRef}
            items={[{ id: 'one', label: 'Eins', icon: 'grid' }, { id: 'two', label: 'Zwei', icon: 'diamond' }]}
            onSelect={() => setOpen(false)}
            onClose={() => { onClose(); setOpen(false); }}
          />
        </div>
      );
    }
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Menü öffnen' });
    const input = screen.getByLabelText('Suchfeld');
    const closed = document.querySelector('.flyout') as HTMLElement;
    expect(closed.getAttribute('aria-hidden')).toBe('true');
    expect(closed.hasAttribute('inert')).toBe(true);
    trigger.focus();
    fireEvent.click(trigger);
    const flyout = screen.getByRole('dialog', { name: 'Navigation' });
    const one = screen.getByRole('button', { name: /Eins/ });
    const two = screen.getByRole('button', { name: /Zwei/ });
    await waitFor(() => expect(document.activeElement).toBe(one));

    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(document.activeElement).toBe(input);
    expect(onClose).not.toHaveBeenCalled();
    expect(flyout.className).toContain('open');

    one.focus();
    fireEvent.keyDown(one, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(two);
    fireEvent.keyDown(two, { key: 'Home' });
    expect(document.activeElement).toBe(one);
    fireEvent.keyDown(one, { key: 'Escape' });
    await waitFor(() => expect(document.querySelector('.flyout')?.className).not.toContain('open'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(trigger);
    expect(document.querySelector('.flyout')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('REV-04: Flyout behält den Fokus bei Eltern-Rerender ohne erneutes Fokussieren', async () => {
    function Harness() {
      const [tick, setTick] = useState(0);
      const [open] = useState(true);
      return (
        <div>
          <span>{tick}</span>
          <button type="button" onClick={() => setTick((n) => n + 1)}>Neu zeichnen</button>
          <Flyout
            open={open}
            title="Navigation"
            items={[{ id: 'one', label: 'Eins' }, { id: 'two', label: 'Zwei' }]}
            onSelect={() => undefined}
            onClose={() => undefined}
          />
        </div>
      );
    }
    render(<Harness />);
    const two = screen.getByRole('button', { name: 'Zwei' });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Eins' })));
    two.focus();
    fireEvent.click(screen.getByRole('button', { name: 'Neu zeichnen' }));
    expect(document.activeElement).toBe(two);
  });
});
