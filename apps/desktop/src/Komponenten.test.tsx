// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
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
    expect(screen.getByRole('button', { name: /Suchen/ }).textContent).toContain('Strg K');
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

  it('Tabelle zeigt Spalten, Zeilen und Leerzustand; Liste rendert Zeilen', () => {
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
    expect(screen.getByRole('list', { name: 'Liste' }).textContent).toContain('Zeile');
    rerender(<DataTable columns={columns} rows={[]} emptyTitle="Leer" emptyDescription="Nichts da" />);
    expect(screen.getByRole('heading', { name: 'Leer' })).toBeTruthy();
  });
});

describe('P04-04 Komponentenbibliothek – Tastatur, Fokus und Overlays', () => {
  it('Tabs und Ansichtsumschalter reagieren auf Pfeiltasten und setzen ARIA-Zustände', async () => {
    function Harness() {
      const [tab, setTab] = useState('a');
      const [view, setView] = useState<'cards' | 'list'>('cards');
      return (
        <div>
          <Tabs
            label="Bereiche"
            value={tab}
            onChange={setTab}
            items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C', disabled: true }]}
          />
          <ViewToggle value={view} onChange={setView} />
        </div>
      );
    }
    render(<Harness />);
    const tabA = screen.getByRole('tab', { name: 'A' });
    expect(tabA.getAttribute('aria-selected')).toBe('true');
    tabA.focus();
    fireEvent.keyDown(tabA, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'B' }).getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'B' }));
    fireEvent.keyDown(screen.getByRole('tab', { name: 'B' }), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'A' }).getAttribute('aria-selected')).toBe('true');
    const cards = screen.getByRole('button', { name: 'Kartenansicht' });
    expect(cards.getAttribute('aria-pressed')).toBe('true');
    cards.focus();
    fireEvent.keyDown(cards.parentElement as HTMLElement, { key: 'ArrowRight' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Listenansicht' }).getAttribute('aria-pressed')).toBe('true'));
  });

  it('Dialog fokussiert, hält den Fokus, schließt per Escape und gibt den Fokus zurück', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>Öffnen</button>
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
    const dialog = screen.getByRole('dialog', { name: 'Testdialog' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Schließen' })));
    const field = screen.getByLabelText('Feld');
    expect(dialog.contains(field)).toBe(true);
    const close = screen.getByRole('button', { name: 'Schließen' });
    const done = screen.getByRole('button', { name: 'Fertig' });
    done.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    close.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(done);
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it('Flyout ist geschlossen inert und bedienbar per Pfeiltasten und Escape', () => {
    function Harness() {
      const [open, setOpen] = useState(true);
      return (
        <Flyout
          open={open}
          title="Navigation"
          items={[{ id: 'one', label: 'Eins', icon: 'grid' }, { id: 'two', label: 'Zwei', icon: 'diamond' }]}
          onSelect={() => undefined}
          onClose={() => setOpen(false)}
        />
      );
    }
    render(<Harness />);
    const flyout = screen.getByRole('dialog', { name: 'Navigation' });
    expect(flyout.className).toContain('open');
    const one = screen.getByRole('button', { name: /Eins/ });
    one.focus();
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Zwei/ }));
    fireEvent.keyDown(document, { key: 'Home' });
    expect(document.activeElement).toBe(one);
    fireEvent.keyDown(document, { key: 'Escape' });
    const closed = document.querySelector('.flyout') as HTMLElement;
    expect(closed.getAttribute('aria-hidden')).toBe('true');
    expect(closed.className).not.toContain('open');
  });
});
