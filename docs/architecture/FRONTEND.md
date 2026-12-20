# FHCC 5.0 – Frontend-Architektur

Stand: Phase 04 (P04-04), technische Oberfläche mit Theme-Mechanik (P04-03) und
Komponentenbibliothek (P04-04) (React 19, TypeScript 7.1 im Strict-Modus,
Vite 7, React Router 7, Zod 4). Quellort: `apps/desktop/src/`.

## 1. Grundsätze

- **Striktes TypeScript:** `strict`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `noFallthroughCasesInSwitch`; Build bricht bei
  Typfehlern ab.
- **Keine fachliche Logik in der Oberfläche:** Die UI zeigt an, was Engine und
  Verträge liefern; sie erfindet keine Zustände, keine Discord-Daten und keine
  Erfolgsmeldungen.
- **Schrittweise Designumsetzung:** P04-02 liefert Tokens, P04-03 die
  Theme-Mechanik, P04-04 die Komponentenbibliothek (Showcase-Route `/components`).
  Endgültige Ansichten, Rahmen/Navigation/Suche, StarryNight und Animationen
  sowie der visuelle Vergleich folgen in P04-05 bis P04-11; die Showcase ist
  keine endgültige Ansicht.
- **Zugriff nur über die Brücke:** `api/desktop.ts` kapselt alle
  `invoke`-Aufrufe und validiert jede Antwort mit Zod. Komponenten rufen nie
  `invoke` direkt auf und kennen keine Tokens oder Dateipfade.

## 2. Verzeichnisstruktur

```text
apps/desktop/src/
├── api/desktop.ts          # Tauri-Brücke + Zod-Validierung (Antworten/Eingaben)
├── state/
│   ├── context.tsx         # ApiContext
│   ├── EngineProvider.tsx  # Engine-Statusabfrage, Backoff, Reconnect, Instanz-Epoch
│   └── useResource.ts      # Ressourcen mit Generationsschutz (verspätete Antworten verwerfen)
├── components/
│   ├── ErrorBoundary.tsx   # Fehlergrenze je Ansicht (Scope = Route)
│   ├── ui.tsx              # Re-Export zentraler Bausteine aus ui-kit
│   ├── ui-kit/             # P04-04: zentrale, typisierte Komponentenbibliothek
│   │   ├── Icon.tsx        # 20 SVG-Pfade aus dem Master, aria-hidden, currentColor
│   │   ├── Button.tsx      # Button, IconButton, SearchButton
│   │   ├── Field.tsx       # Field, TextInput, TextArea, Select, Switch
│   │   ├── Status.tsx      # Pill, StatusChip, FavoriteButton, StatusDot
│   │   ├── Card.tsx        # Card, Metric, ModuleTile, CategoryButton
│   │   ├── Feedback.tsx    # NoticeBox, EmptyState, Toast, RetryAction
│   │   ├── Overlay.tsx     # Dialog (Fokusfalle), Flyout (Pfeiltasten/inert)
│   │   ├── DataDisplay.tsx # DataTable, List, ListRow, ViewToggle, Tabs, FileUpload
│   │   ├── ui-kit.css      # tokenbasierte Stile, Fokus, reduzierte Bewegung
│   │   └── index.ts        # zentraler Export
│   └── WindowControls.tsx  # Minimieren/Maximieren/Vollbild/Tray/Beenden
├── pages/
│   ├── DashboardPage.tsx   # Systemzustand (Engine, Discord, Sitzung, synthetische Serverübersicht)
│   ├── ModulesPage.tsx     # Modulliste (33) + Moduldetail
│   ├── DiagnosticsPage.tsx # Teststeuerung (nur Test-Engine) + Diagnose + Stopp mit Bestätigung
│   ├── SettingsPage.tsx    # Konfigurationseditor (Entwurf vs. bestätigter Stand)
│   ├── ComponentsPage.tsx  # P04-04: technische Komponenten-Showcase (keine endgültige Ansicht)
│   └── AboutPage.tsx       # Versionen, Testhinweis, Designgrenze
├── test/mockApi.ts         # Synthetischer API-Mock für Komponententests
├── App.tsx                 # Shell, Navigation, Router, Fehlergrenze, Skip-Link
├── main.tsx                # Einstiegspunkt
└── styles.css              # Technische Basisstile
```

Der Router ist ein `HashRouter` (`#/…`), damit die Anwendung unter dem
Tauri-Protokoll ohne Server-Rewrites funktioniert. Routen: `/`, `/modules`,
`/modules/:moduleId`, `/diagnostics`, `/settings`, `/components`, `/about`, `*`
(nicht gefunden). `AppContent` ist ohne Router exportiert und in Tests mit
`MemoryRouter` verwendbar.

## 2a. Komponentenbibliothek (P04-04)

- Alle wiederverwendbaren Bausteine liegen zentral in
  `src/components/ui-kit/` und werden über `index.ts` exportiert; `ui.tsx`
  reicht die bisherigen APIs (`StatusPill`, `ErrorNotice`, `InfoNotice`,
  `UnknownValue`) aus der Bibliothek durch. Keine doppelten Komponenten in
  Seiten.
- Farben, Radien, Abstände und Schatten kommen ausschließlich aus den
  Design-Tokens (`@fhcc5/design-tokens`); `ui-kit.css` enthält keine
  Farbwerte und keine externen Ressourcen. Ein Theme-Wechsel (P04-03) wirkt
  damit auf alle Komponenten; alle sieben Themes sind in der Showcase
  nachgewiesen.
- Zustände: Standard, deaktiviert, geschäftigt/Laden (`aria-busy`, `role="status"`),
  Fehler (`role="alert"`, `aria-invalid`), Leerzustand (`EmptyState`),
  Hinweisboxen, Toast (3,2 s).
- Tastatur/Fokus: sichtbarer Fokus über `:focus-visible`, `Dialog` mit
  Fokusfalle/Escape/Fokus-Rückgabe, `Flyout` mit Pfeiltasten/Home/End/Escape
  und `inert`/`aria-hidden` im Ruhezustand, `Tabs`/`ViewToggle` mit
  Pfeiltasten, `Switch` auf Basis einer Checkbox mit `role="switch"`;
  `prefers-reduced-motion` und `html[data-motion="off"]` reduzieren Bewegung.
- Verbindliche Owner-Entscheidungen vom 20.12.2026 (P04-04): Fokusrahmen
  einheitlich 3 px/Offset 2 px, deaktivierte Schaltflächen mit tokenbasierten
  Farben und `opacity: 1` (Button/Icon/Suche/Schalter: `--fh-soft`/
  `--fh-on-panel-muted`; Tabs/Kategorien: umgebender bzw. transparenter
  Hintergrund, `--fh-on-panel-muted`), Dialog schließt sofort, Schalter-Thumb mit Master-Token
  `--fh-action-ink` (jeweils Option A; Details in
  [P04-04-OWNER-ENTSCHEIDUNGEN.md](../../reports/phase-04/P04-04-OWNER-ENTSCHEIDUNGEN.md)).
- **Owner-Abnahme P04-04:** am 20.12.2026 fachlich abgenommen auf Grundlage
  `d1dd798` und in `main` gemergt (Merge-Commit `10b7990`); Abnahme nur für
  P04-04, keine vollständige App-, Barrierefreiheits- oder Performance-Abnahme;
  P04-05+ bleibt gesperrt (Nachweise in
  `reports/phase-04/P04-04-OWNER-ABNAHME.md`).
- Die Route `/components` ist eine technische Showcase und Prüffläche, keine
  endgültige Ansicht und keine Navigation nach P04-06. Nachweise:
  [P04-04-Prüfbericht](../../reports/phase-04/P04-04-PRUEFBERICHT.md) und
  [Komponentenmatrix](../../reports/phase-04/KOMPONENTENMATRIX.md).

## 3. Zustandsmodell – strikte Trennung

| Zustandsart | Ort | Lebensdauer | Anmerkung |
| --- | --- | --- | --- |
| Lokaler UI-Zustand | `useState` in der jeweiligen Seite/Komponente | Komponentenlebensdauer | z. B. Bestätigungs-Checkbox, Meldungstexte, aufklappbare Details |
| Anwendungsinformationen | `EngineProvider.appInfo` (`AsyncResource`) | App-Laufzeit | Version/Protokoll/Plattform über `app_info` |
| Engine-Zustand | `EngineProvider.status`, `engineError`, `snapshot` | App-Laufzeit, Polling | einzige Quelle für Prozess-/Discord-/Datenfrische |
| Serverdaten (Übersicht, Module, Diagnose, Konfiguration) | `useResource` je Seite | Seitenlebensdauer | kein globaler Store, keine Duplikation |
| Ungespeicherte Formulardaten | lokaler `draft` in `SettingsPage` | Seitenlebensdauer | wird erst nach bestätigtem Speichern durch Serverstand ersetzt |
| Bestätigte Backend-Konfiguration | `confirmed` in `SettingsPage` (Serverantwort) | Seitenlebensdauer | Revision + Werte; einzige Quelle für „gespeichert“ |

Es gibt keinen globalen Zustandsspeicher für alle Daten. Die Engine-Statusabfrage
liegt zentral, weil sie von Shell, Dashboard, Fensterkontext und Fehleranzeige
gemeinsam benötigt wird.

## 4. Datenzugriff und Fehlerbehandlung

`createDesktopApi(invokeFn?)` kapselt 16 Kommandos. Jeder Aufruf:

1. validiert die Eingabe lokal (z. B. Konfigurationswerte, Testereignis,
   Shutdown-Bestätigung) und wirft bei Verstoß einen strukturierten Fehler
   (`CONFIG_VALIDATION`, `TEST_EVENT_INVALID`,
   `SHUTDOWN_CONFIRMATION_REQUIRED`) **ohne** Rust zu rufen;
2. ruft das Tauri-Kommando auf;
3. normalisiert Fehler in das gemeinsame Fehlermodell
   (`normalizeUnknownError`) – bekannte Codes behalten ihre Benutzertexte und
   Request-IDs;
4. validiert die Antwort mit dem passenden Zod-Schema (Envelope + Daten) und
   wirft bei Abweichung `ENGINE_BAD_RESPONSE` (bzw. `UI_BRIDGE_ERROR` für
   `app_info`).

`EngineProvider` fragt `getStatus` sofort und danach alle 2 s ab. Fehler
erhöhen den Abstand auf das 1,5-Fache (Minimum 2 s, Maximum 10 s, also
2 → 3 → 4,5 → 6,75 → 10 s); nach Erfolg wird auf 2 s zurückgesetzt und
`reconnectCount` erhöht. Ein Generationszähler verwirft verspätete Antworten
älterer Anfragen; ein Wechsel der `instanceId` erhöht `instanceEpoch` (Engine-
Neustart). Bei Fehlern nach zuvor gültigen Daten wird die Ressource `stale`
(„veraltet“) statt gelöscht; die Anzeige kennzeichnet Datenfrische explizit.

Weitere Ressourcen (`overview`, `modules`, `diagnostics`, `config`) werden mit
`useResource` geladen, sobald die Engine erreichbar ist; bei nicht erreichbarer
Engine bleiben sie `unknown` mit Begründung („Engine nicht erreichbar“) und
werden nicht als leer/erfolgreich dargestellt. `reload()` erhöht eine Nonce;
die Generationszählung verwirft veraltete Antworten.

**Fehlergrenzen:** `ErrorBoundary` umschließt den Routeninhalt
(`key={location.pathname}`), sodass ein Fehler in einer Ansicht Shell,
Navigation und andere Ansichten nicht abstürzen lässt. Die Grenze zeigt eine
verständliche Meldung, technische Details nur als Diagnose und bietet „Ansicht
erneut versuchen“ an.

**Unbekannte Werte:** `formatDuration`/`formatPercent`/`formatTimestamp`
liefern „Unbekannt“ statt 0/„–“; die synthetische Serverübersicht zeigt
`onlineCount: null` als „Unbekannt (nicht simuliert)“. Ein fehlender Wert wird
nie als `0` dargestellt.

## 5. Seiten

- **Systemzustand (`/`):** Statuszeile aus `StatusSnapshot` (z. B. „Engine
  aktiv – Discord getrennt“, „Engine gestoppt“, „Engine nicht kompatibel“),
  Datenfrische, Wiederverbindungszähler, Engine-Details (PID, Version,
  Protokoll, Laufzeit, Instanz-ID, letzte Antwort), synthetische
  Serverübersicht (Mitglieder 72, Online unbekannt, Kanäle 12), Sitzungszustand
  der Oberfläche, Hinweis zur Trennung Engine/Discord. Buttons: „Status
  aktualisieren“, Fenstersteuerung.
- **Module (`/modules`, `/modules/:moduleId`):** vollständige 33er-Registry
  aus `@fhcc5/contracts` (Name, ID, Klasse, Kategorie) kombiniert mit den
  Laufzeitzuständen der Engine. Anzeige „Nicht implementiert (Phase 03)“,
  „Nicht unterstützt“, Aktivierung „Unbekannt“ – nie „Aktiviert“ oder
  „Läuft“. Detailseite zeigt Metadaten, Konfigurationsschema (leer), Rechte,
  Abhängigkeiten („Keine Abhängigkeiten modelliert“) und Laufzeitzustand.
- **Diagnose (`/diagnostics`):** Engine-Diagnose (PID, Laufzeit, RSS,
  Node-Version, Datenverzeichnis, Logdatei), letzte Testereignisse,
  Teststeuerung mit 7 Testereignissen (nur synthetische Test-Engine) und
  kontrolliertem Stoppen: Der Stopp-Button bleibt deaktiviert, bis die
  Bestätigungs-Checkbox gesetzt ist; gesendet wird `STOP_TEST_ENGINE`.
- **Einstellungen (`/settings`):** Editor für Sprache (`de`/`en`), „Fenster
  schließen blendet in den Tray aus“ und `startEngineWithUi` (in Phase 03 fest
  `false`, nicht aktivierbar, weil die Engine nie automatisch startet) sowie
  Modul-Aktivierungsliste (Entwurf; als „nicht wirksam in Phase 03“
  gekennzeichnet). „Gespeicherter Stand“ zeigt Revision, Zeitpunkt und Werte;
  „Entwurf“ ist separat. Speichern sendet `expectedRevision` + Entwurf; Erfolg
  wird **nur** nach bestätigter Antwort mit neuer Revision angezeigt und
  übernimmt die bestätigten Werte in den Entwurf. Fehler (Validierung,
  Konflikt, beschädigt, Speicherfehler) lassen den Entwurf unangetastet und
  zeigen eine klare Meldung; bei Konflikt gibt es „Aktuellen Stand neu laden“.
- **Über (`/about`):** App-Version, Protokollversion, Plattform, Testhinweis,
  Designgrenze (Phase 04), Lizenzstatus „nicht gewählt (UNLICENSED)“, keine
  produktive Nutzung.
- **Fenstersteuerung (Shell):** „Minimieren“, „Maximieren / Wiederherstellen“,
  „Vollbild“, „Fenster schließen (Tray)“, „Anwendung beenden“ mit
  Zweiklick-Bestätigung („Beenden bestätigen (nur Oberfläche)“). Ein Hinweis
  stellt klar, dass keine dieser Aktionen die Engine stoppt.

## 6. Tastaturnavigation und Barrierefreiheit (Grundlage)

- Skip-Link „Zum Inhalt springen“ auf `#main-content`, `main` mit
  `tabIndex={-1}`.
- Semantische Navigation (`nav` mit `aria-label`), Links, Tabellen mit
  `caption`/Spaltenköpfen, Formularelemente mit `<label>`, Statusmeldungen mit
  `role="status"`/`role="alert"`, Fehlergrenze mit `role="alert"`.
- Alle interaktiven Elemente sind per Tastatur erreichbar (native Buttons,
  Selects, Checkboxen, Links); Fokusreihenfolge folgt der DOM-Reihenfolge.
- **P04-04-Komponenten:** sichtbarer Fokus (`outline: 3px solid
  var(--fh-action-outline)`, Offset 2 px; Abweichung zum Master als
  Owner-Entscheidung dokumentiert), Pflicht-Label bei `IconButton`,
  `aria-pressed`/`aria-selected`/`aria-current`/`aria-sort`, echte
  `<dialog>`-Modalität mit `showModal()`/`:modal`, Hintergrundsperre, Backdrop,
  Fokusfalle, Rerender-Fokus, Escape und Fokus-Rückgabe,
  Flyout-Tastaturbedienung nur im Kontext mit Initialfokus, Fokus-Rückgabe und
  `inert` im Ruhezustand, manuelle Tab-Aktivierung mit echten `tabpanel` und
  vollständigen `aria-controls`/`aria-labelledby`-Beziehungen,
  Pfeiltasten/Home/End für Tabs und ViewToggle, `ul`/`li`-Listen, sichtbar
  deaktivierte Suche, `html[data-motion="off"]` deaktiviert Übergänge,
  Animationen und Transformationen einschließlich Dialog/Backdrop/Toast.
- Die endgültige visuelle Gestaltung, der vollständige Accessibility-Audit
  (inkl. Screenreader ACC-10 und Zoom ACC-11) und die Kontraste an späteren
  App-Positionen folgen in P04-05 bis P04-11.

## 7. Tests

- `src/Komponenten.test.tsx` (12 Tests, P04-04): Button-Varianten und
  Zustände, Status/Favorit, beschriftete Felder/Fehler/`role="switch"`,
  Datei-Upload, Karten/Kennzahlen/Modulkacheln, Hinweisbox/Leerzustand/Toast,
  native Tabelle/Liste, Zeilenaktion ohne Doppelauslösung, Tabs manuell/ARIA,
  Dialog-Modalität/Rerender-Fokus/Escape/Rückgabe, Flyout-Initialfokus/
  Kontextbindung/Fokus-Rückgabe/Rerender-Stabilität. Browser-/Kontrastprüfung:
  `npm run components:check` (19/19: 8 statisch, 11 Browser; 1.512
  Textpositionen in 7 Themes inkl. 30 Zustandsproben je Theme (26 interaktive
  + 4 Flyout; 36 Zustandsmessungen), min. 4,58:1;
  16 Screenshots; [Reproduzierbarkeit](../../reports/phase-04/P04-04-screenshot-repro.json)
  16/16); Details im
  [P04-04-Prüfbericht](../../reports/phase-04/P04-04-PRUEFBERICHT.md).
- `src/api/desktop.test.ts`: Schema-Validierung, Fehlerabbildung,
  Eingabevalidierung ohne invoke, ungültige Antworten.
- `src/state/EngineProvider.test.tsx`: Offline→Reconnect, verspätete
  Antworten (Out-of-Order), Instanzwechsel/Epoch, `stale`-Markierung.
- `src/App.test.tsx`: Offline-Bedienbarkeit, 33 Module mit ehrlichen
  Zuständen, Fehlergrenze, Moduldetail, Konfigurationsspeichern
  (Fehler/Konflikt/Erfolg erst nach Bestätigung), Teststeuerung mit
  Bestätigung, Trennung Schließen/Beenden/Engine-Stopp, simulierter Fehler.
- Alle Tests laufen mit Vitest + Testing Library + jsdom und synthetischem
  Mock (`test/mockApi.ts`); sie berühren weder Tauri noch Engine.

## 8. Grenzen

- P04-04 liefert Komponenten und eine technische Showcase; die endgültige
  Einbindung in Rahmen/Navigation/Ansichten, StarryNight/Animationen sowie der
  Pixel-/Zustandsvergleich gegen den Master stehen aus (P04-05 bis P04-11).
- Die Kontrastprüfung P04-04 deckt die Showcase-Positionen inklusive Dialog,
  Flyout und Zustandsproben in allen sieben Themes ab (1.512 Positionen),
  nicht die späteren App-Positionen.
- Keine Diagramme/Charts; keine echte Tauri-/WebView2-Prüfung in der
  Browserprüfung (dort lokale Prüf-Bridge); Screenreader nicht geprüft.
- Keine Formularentwürfe über Seitenwechsel hinweg (Entwurf bewusst lokal).
- Keine i18n-Umschaltung zur Laufzeit: `general.language` ist ein
  gespeichertes Metadatum; die Testoberfläche bleibt deutsch.
- Die Konfigurationsmodul-Liste ist ein Entwurfs-/Speichermuster ohne
  fachliche Wirkung; Module bleiben nicht implementiert.
- Der `startEngineWithUi`-Schalter ist absichtlich auf `false` fixiert, um die
  Anforderung „UI startet Engine nie automatisch“ nicht durch Konfiguration
  aushebelbar zu machen.
