import { useRef, useState } from 'react';
import {
  Button,
  IconButton,
  SearchButton,
  Field,
  TextInput,
  TextArea,
  Select,
  Switch,
  Pill,
  StatusChip,
  FavoriteButton,
  StatusDot,
  Card,
  Metric,
  ModuleTile,
  CategoryButton,
  NoticeBox,
  EmptyState,
  Toast,
  RetryAction,
  Dialog,
  Flyout,
  DataTable,
  List,
  ListRow,
  ViewToggle,
  Tabs,
  FileUpload,
  type DataTableColumn,
  type FlyoutItem,
} from '../components/ui-kit/index.js';

interface DemoRow {
  id: string;
  name: string;
  status: string;
  fields: number;
}

const DEMO_ROWS: DemoRow[] = [
  { id: 'boostRoles', name: 'Booster-Rollen', status: 'Aktiv', fields: 7 },
  { id: 'memberVerify', name: 'Mitgliederverifizierung', status: 'Aktiv', fields: 8 },
  { id: 'imageModeration', name: 'Bildmoderation', status: 'Inaktiv', fields: 4 },
];

const FLYOUT_ITEMS: FlyoutItem[] = [
  { id: 'overview', label: 'Übersicht', icon: 'grid', description: 'Systemzustand und Kennzahlen' },
  { id: 'modules', label: 'Module', icon: 'diamond', description: '33 Module und Einstellungen' },
  { id: 'search', label: 'Suche', icon: 'search', description: 'Bereiche und Module finden' },
  { id: 'server', label: 'Serververwaltung', icon: 'gear', description: 'Events und Aufbewahrung' },
  { id: 'verify', label: 'Verify', icon: 'check', description: 'Verifizierung und Protokolle' },
  { id: 'halo', label: 'Halo-Testlabor', icon: 'sparkle', description: 'Offline-Testlabor' },
];

/**
 * P04-04 – Komponenten-Showcase.
 * Technische Vorschau der Komponentenbibliothek mit allen Zuständen und
 * allen sieben Themes (Theme-Wahl über die Kopfleiste). Keine Discord- oder
 * Engine-Aktionen, keine produktiven Daten. Keine endgültige Ansicht (F4).
 */
export function ComponentsPage() {
  const [switchOn, setSwitchOn] = useState(true);
  const [favorite, setFavorite] = useState(true);
  const [category, setCategory] = useState('all');
  const [tab, setTab] = useState('overview');
  const [navTab, setNavTab] = useState('events');
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [toastOpen, setToastOpen] = useState(true);
  const [uploadName, setUploadName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [tabActivations, setTabActivations] = useState(0);
  const [rowClicks, setRowClicks] = useState(0);
  const [nestedClicks, setNestedClicks] = useState(0);
  const flyoutTriggerRef = useRef<HTMLButtonElement | null>(null);

  const columns: DataTableColumn<DemoRow>[] = [
    { key: 'name', header: 'Modul', render: (row) => row.name, sort: 'ascending' },
    { key: 'status', header: 'Status', render: (row) => <Pill tone={row.status === 'Aktiv' ? 'ok' : 'neutral'}>{row.status}</Pill> },
    { key: 'fields', header: 'Felder', render: (row) => row.fields },
    {
      key: 'details',
      header: 'Details',
      render: (row) => (
        <Button
          variant="text"
          size="sm"
          aria-label={`Details zu ${row.name}`}
          onClick={() => setNestedClicks((n) => n + 1)}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className="page showcase">
      <div className="ui-showcase" id="component-showcase">
        <div className="ui-showcase-head">
          <div>
            <p className="eyebrow">P04-04 · Komponentenbibliothek</p>
            <h1>Komponenten – alle Zustände</h1>
            <p>
              Technische Vorschau der zentralen Komponenten auf Basis der unveränderten
              Design-Tokens. Theme-Wechsel über „Design“ in der Kopfleiste. Keine endgültige
              Ansicht (F4), keine Discord- oder Engine-Aktion.
            </p>
          </div>
          <span className="showcase-badge" data-contrast-group="badge">7 Themes · Token-basiert</span>
        </div>

        <Card title="Schaltflächen" headingId="sc-buttons">
          <div className="showcase-stack">
            <div className="showcase-row">
              <Button variant="primary">Primär</Button>
              <Button variant="secondary">Sekundär</Button>
              <Button variant="primary" size="sm">Klein</Button>
              <Button variant="secondary" size="sm" leadingIcon="plus">Klein sekundär</Button>
              <Button variant="text" trailingIcon="arrowRight">Text-Schaltfläche</Button>
              <Button variant="primary" disabled>Deaktiviert</Button>
              <Button variant="primary" busy>Speichert …</Button>
            </div>
            <div className="showcase-row">
              <IconButton label="Einstellungen öffnen" icon="gear" />
              <IconButton label="Suche öffnen" icon="search" pressed />
              <IconButton label="Hinzufügen (klein)" icon="plus" size="sm" />
              <IconButton label="Geschlossen (deaktiviert)" icon="close" disabled />
              <SearchButton />
              <SearchButton disabled />
            </div>
          </div>
        </Card>

        <div className="showcase-grid">
          <Card title="Eingabefelder" headingId="sc-fields">
            <div className="showcase-stack">
              <div className="fields">
                <Field label="Anzeigename" htmlFor="sc-name" hint="Sichtbarer Name der Testumgebung.">
                  <TextInput id="sc-name" defaultValue="Fallen Heaven" aria-describedby="sc-name-hint" />
                </Field>
                <Field label="Suche" htmlFor="sc-search">
                  <TextInput id="sc-search" type="search" placeholder="Modul suchen …" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
                </Field>
                <Field label="Ungültiger Wert" htmlFor="sc-invalid" error="Bitte eine Zahl zwischen 1 und 3650 eingeben.">
                  <TextInput id="sc-invalid" invalid defaultValue="0" aria-describedby="sc-invalid-error" />
                </Field>
                <Field label="Auswahl" htmlFor="sc-select">
                  <Select
                    id="sc-select"
                    defaultValue="all"
                    options={[
                      { value: 'all', label: 'Alle Status' },
                      { value: 'active', label: 'Aktiv' },
                      { value: 'inactive', label: 'Inaktiv' },
                      { value: 'disabled', label: 'Nicht verfügbar', disabled: true },
                    ]}
                  />
                </Field>
              </div>
              <Field label="Beschreibung" htmlFor="sc-textarea" hint="Mehrzeiliges Textfeld.">
                <TextArea id="sc-textarea" rows={3} defaultValue="Lokale Vorschau ohne produktive Wirkung." />
              </Field>
              <Field label="Deaktiviertes Feld" htmlFor="sc-disabled">
                <TextInput id="sc-disabled" disabled defaultValue="Nicht bearbeitbar" />
              </Field>
            </div>
          </Card>

          <Card title="Schalter" headingId="sc-switches">
            <Switch
              id="sc-switch-on"
              label="Animation an/aus"
              description="Standardzustand: eingeschaltet, dauerhaft gespeichert."
              checked={switchOn}
              onChange={setSwitchOn}
            />
            <Switch
              id="sc-switch-off"
              label="Deaktivierter Schalter"
              description="Nicht bedienbar, Text bleibt lesbar."
              checked={false}
              onChange={() => undefined}
              disabled
            />
            <Switch
              id="sc-switch-loading"
              label="Wird gespeichert"
              description="Ladezustand mit role=status."
              checked
              onChange={() => undefined}
              loading
            />
          </Card>
        </div>

        <Card title="Status, Pillen und Favoriten" headingId="sc-status">
          <div className="showcase-row">
            <StatusChip state="active" />
            <StatusChip state="inactive" />
            <StatusChip state="simulated" />
            <StatusChip state="loading" />
            <StatusChip state="error" />
            <Pill tone="ok">Bestätigt</Pill>
            <Pill tone="warn">Prüfen</Pill>
            <Pill tone="error">Fehler</Pill>
            <Pill tone="neutral">Neutral</Pill>
            <FavoriteButton active={favorite} onToggle={() => setFavorite((v) => !v)} />
            <FavoriteButton active={false} onToggle={() => undefined} disabled />
            <span className="showcase-row"><StatusDot tone="ok" /> Verbunden</span>
            <span className="showcase-row"><StatusDot tone="warn" /> Prüfung</span>
            <span className="showcase-row"><StatusDot tone="error" /> Fehler</span>
            <span className="showcase-row"><StatusDot tone="neutral" /> Unbekannt</span>
          </div>
        </Card>

        <Card
          title="Kennzahlen"
          headingId="sc-metrics"
          actions={<Button variant="secondary" size="sm" trailingIcon="arrowRight">Ereignisse</Button>}
        >
          <div className="showcase-metrics">
            <Metric label="Module gesamt" value="33" detail="Alle registriert" icon="grid" />
            <Metric label="Aktiv" value="24" detail="Archivstand" icon="circle" accent />
            <Metric label="Inaktiv" value="9" detail="Keine Live-Daten" icon="diamond" />
          </div>
        </Card>

        <Card title="Modulkacheln" headingId="sc-tiles">
          <div className="module-tiles">
            <ModuleTile
              title="Booster-Rollen"
              description="Verknüpft Boost-Abos mit Rollen und protokolliert Änderungen."
              icon="diamond"
              state="active"
              meta="7 Archivfelder"
              favorite={favorite}
              onToggleFavorite={() => setFavorite((v) => !v)}
              onOpen={() => undefined}
            />
            <ModuleTile
              title="Bildmoderation"
              description="Prüft Anhänge regelbasiert und dokumentiert Entscheidungen."
              icon="flag"
              state="inactive"
              stateLabel="Inaktiv"
              meta="4 Archivfelder"
              onOpen={() => undefined}
            />
            <ModuleTile
              title="Halo-Testlabor"
              description="Offline-Testumgebung für Antworten ohne Discord-Verbindung."
              icon="sparkle"
              state="simulated"
              meta="8 Ansichten"
              onOpen={() => undefined}
            />
          </div>
          <div className="showcase-stack" style={{ marginTop: 12 }}>
            <ModuleTile
              layout="list"
              title="Mitgliederverifizierung"
              description="Beispiel für die Listenansicht."
              icon="check"
              state="active"
              meta="8 Archivfelder"
              onOpen={() => undefined}
            />
          </div>
        </Card>

        <Card title="Kategorien, Register und Ansicht" headingId="sc-nav">
          <div className="showcase-grid">
            <div className="showcase-category-rail showcase-stack">
              <CategoryButton label="Alle Module" count={33} icon="grid" pressed={category === 'all'} onSelect={() => setCategory('all')} />
              <CategoryButton label="Favoriten" count={1} icon="star" pressed={category === 'favorites'} onSelect={() => setCategory('favorites')} />
              <CategoryButton label="Moderation" count={8} icon="flag" pressed={category === 'moderation'} onSelect={() => setCategory('moderation')} />
              <CategoryButton label="Deaktiviert" count={0} icon="close" pressed={false} onSelect={() => undefined} disabled />
            </div>
            <div className="showcase-stack">
              <Tabs
                label="Bereiche"
                value={tab}
                onChange={(id) => {
                  setTab(id);
                  setTabActivations((n) => n + 1);
                }}
                items={[
                  { id: 'overview', label: 'Übersicht', icon: 'grid' },
                  { id: 'modules', label: 'Module', icon: 'diamond' },
                  { id: 'disabled', label: 'Deaktiviert', icon: 'close', disabled: true },
                ]}
                panels={{
                  overview: <p className="showcase-note">Aktives Register: Übersicht · Aktivierungen: {tabActivations}</p>,
                  modules: <p className="showcase-note">Aktives Register: Module · Aktivierungen: {tabActivations}</p>,
                  disabled: <p className="showcase-note">Deaktiviertes Register</p>,
                }}
              />
              <Tabs
                label="Serververwaltung"
                variant="navigation"
                value={navTab}
                onChange={setNavTab}
                items={[
                  { id: 'events', label: 'Events', icon: 'circle' },
                  { id: 'roles', label: 'Rollen', icon: 'gear' },
                  { id: 'backups', label: 'Backups', icon: 'diamond' },
                ]}
              />
              <div className="showcase-row">
                <ViewToggle value={view} onChange={setView} />
                <span className="showcase-note">Ansicht: {view === 'cards' ? 'Karten' : 'Liste'}</span>
                <Button variant="text" onClick={() => setCategory('all')}>Filter zurücksetzen</Button>
              </div>
              <div className="tabs" style={{ marginBottom: 0 }}>
                <span className="tab active">Aktives Register</span>
                <span className="tab">Inaktives Register</span>
              </div>
            </div>
          </div>
        </Card>

        <div className="showcase-grid">
          <Card title="Tabelle" headingId="sc-table">
            <DataTable
              columns={columns}
              rows={DEMO_ROWS}
              caption="Synthetische Moduldaten"
              getRowKey={(row) => row.id}
              onRowClick={() => setRowClicks((n) => n + 1)}
              rowActionLabel={(row) => `${row.name} öffnen`}
            />
            <p className="showcase-note" data-table-counters>Zeilenaktionen: {rowClicks} · Details: {nestedClicks}</p>
          </Card>
          <Card title="Leere Tabelle" headingId="sc-empty-table">
            <DataTable
              columns={columns}
              rows={[]}
              emptyTitle="Keine passenden Module"
              emptyDescription="Ändere die Suche oder die Filter."
            />
          </Card>
        </div>

        <div className="showcase-grid">
          <Card title="Liste" headingId="sc-list">
            <List label="Serveraktivität">
              <ListRow icon="arrowRight" title="Bot gestartet" detail="Laufzeitstatus" trailing="OK" />
              <ListRow icon="check" title="Prozessschutz aktiv" detail="Sicherheit" action={<Pill tone="ok">Aktiv</Pill>} />
              <ListRow icon="diamond" title="Keine Verbindung" detail="Offline-Vorschau" trailing="—" />
            </List>
          </Card>
          <Card title="Rückmeldungen" headingId="sc-notices">
            <div className="showcase-stack">
              <NoticeBox tone="info" title="Hinweis">Nur lokale Vorschau – keine produktive Wirkung.</NoticeBox>
              <NoticeBox tone="warn" title="Achtung">Speichern ist während der Prüfung gesperrt.</NoticeBox>
              <NoticeBox tone="error" title="Fehler" action={<RetryAction onRetry={() => undefined} />}>
                Die Aktion konnte nicht abgeschlossen werden.
              </NoticeBox>
              <NoticeBox tone="neutral">Neutraler Hinweis ohne Aktion.</NoticeBox>
            </div>
          </Card>
        </div>

        <div className="showcase-grid">
          <Card title="Leerzustand" headingId="sc-empty">
            <EmptyState
              title="Keine Favoriten"
              description="Markiere Module mit dem Stern, um sie hier zu sammeln."
              action={<Button variant="secondary" size="sm">Alle Module anzeigen</Button>}
            />
          </Card>
          <Card title="Toast" headingId="sc-toast">
            <div className="showcase-stack">
              <Toast message="Nur Designvorschau – keine Aktion auf Discord." open={toastOpen} onDismiss={() => setToastOpen(false)} />
              {!toastOpen ? (
                <Button variant="secondary" size="sm" onClick={() => setToastOpen(true)}>Toast erneut anzeigen</Button>
              ) : null}
              <p className="showcase-note">role=status, 3,2 s Anzeigedauer, Schließen per Tastatur möglich.</p>
            </div>
          </Card>
        </div>

        <Card title="Dialog und Flyout" headingId="sc-overlays">
          <div className="showcase-overlay-stage">
            <Button variant="secondary" onClick={() => setDialogOpen(true)}>Dialog öffnen</Button>
            <Button ref={flyoutTriggerRef} variant="secondary" onClick={() => setFlyoutOpen((v) => !v)} aria-expanded={flyoutOpen}>
              {flyoutOpen ? 'Flyout schließen' : 'Flyout öffnen'}
            </Button>
            <Flyout
              open={flyoutOpen}
              title="Navigation"
              items={FLYOUT_ITEMS}
              onSelect={() => setFlyoutOpen(false)}
              onClose={() => setFlyoutOpen(false)}
              returnFocusRef={flyoutTriggerRef}
            />
          </div>
        </Card>

        <Card title="Datei-Upload" headingId="sc-upload-section">
          <div className="showcase-stack">
            <FileUpload
              id="sc-upload-input"
              label="Bild auswählen"
              hint="PNG, JPEG, WebP oder GIF (nur lokale Dateiauswahl, kein Upload)."
              buttonLabel="Bild auswählen"
              onFiles={(files) => {
                const file = files[0];
                if (!file) return;
                setUploadName(file.name);
                if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
                  setUploadError('Nur PNG, JPEG, WebP oder GIF sind zulässig.');
                } else {
                  setUploadError(null);
                }
              }}
            />
            {uploadName ? <p className="showcase-note" role="status">Ausgewählt: {uploadName}</p> : null}
            <FileUpload
              id="sc-upload-error"
              label="Ungültige Datei (Fehlerzustand)"
              error={uploadError ?? 'Beispiel: Datei überschreitet die zulässige Größe.'}
              disabled
              onFiles={() => undefined}
            />
          </div>
        </Card>

        <Dialog
          open={dialogOpen}
          title="Dialog – Bestätigung"
          onClose={() => setDialogOpen(false)}
          footer={(
            <>
              <Button variant="secondary" onClick={() => setDialogOpen(false)}>Abbrechen</Button>
              <Button onClick={() => setDialogOpen(false)}>Bestätigen</Button>
            </>
          )}
        >
          <p>Der Fokus bleibt im Dialog. Escape schließt den Dialog und gibt den Fokus zurück.</p>
          <Field label="Beispiel-Eingabe" htmlFor="sc-dialog-input">
            <TextInput id="sc-dialog-input" defaultValue="Fokusfalle aktiv" />
          </Field>
        </Dialog>
      </div>
    </div>
  );
}
