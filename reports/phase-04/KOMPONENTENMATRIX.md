# FHCC 5.0 – Komponentenmatrix P04-04

Stand: 20.12.2026 · Grundlage: [Phase-04-Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md)
§4 P04-04, [Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md),
[P04-04-Prüfbericht](P04-04-PRUEFBERICHT.md),
[komponenten-checks.json](komponenten-checks.json) (19/19 bestanden).

Zentrale Bibliothek: `apps/desktop/src/components/ui-kit/` (Export über
`index.ts`), Stile in `ui-kit.css` ausschließlich über Design-Tokens.
Tests: `apps/desktop/src/Komponenten.test.tsx` (12 Tests); Node-Regressionen:
`tests/p04-04-component-check.test.mjs` (3 Tests); Browser-/Kontrastprüfung:
`npm run components:check` auf Route `#/components` (8 statische + 11
Browserprüfungen, 1.512 Messungen, min. 4,58:1). Visuelle Nachweise:
`reports/screenshots/komponenten/` – 7 Theme-Aufnahmen, `dialog-base.png`,
`flyout-base.png` und 7 Zustandsaufnahmen (`state-hover-base`,
`state-focus-upload-base`, `state-disabled-base`, `state-error-base`,
`state-loading-base`, `state-empty-base`, `state-toast-base`) mit Manifest v2
und Galerie; Reproduzierbarkeit 16/16 ([P04-04-screenshot-repro.json](P04-04-screenshot-repro.json)).

| Komponente / Anforderung | Export / Datei | Varianten und Zustände | Theme / A-11 | Tastatur und Barrierefreiheit | Tests / Nachweise |
| --- | --- | --- | --- | --- | --- |
| Button (primär, sekundär, klein, Icon, Suche, Text) | `Button`, `IconButton`, `SearchButton` · `Button.tsx` | primär/sekundär/Text, Größe `md`/`sm`, `disabled`, `busy` (`aria-busy`), Icon vor/nach Text, Icon-Button, Such-Button mit Kürzel; Hover/Fokus/Aktiv über Tokens; deaktivierte Suche sichtbar (`--fh-soft`/`--fh-on-panel-muted`, `opacity:1`, `not-allowed`) | `--spice-button`, `--spice-button-active`, `--fh-button-ink`, `--fh-action-pressed/-ink`, `--fh-action-soft/-ink`; in 7 Themes gerendert und inkl. Hover/Fokus/Aktiv gemessen | echte `<button>`-Elemente, `aria-label` Pflicht bei `IconButton`, `aria-pressed` optional, Fokusrahmen; `ref`-Prop für Fokus-Rückgabe | Test 1; COMP-BR-01/02/03/08; `state-hover-base.png`, `state-disabled-base.png`, alle Theme-Screenshots |
| Eingabefelder und Auswahl | `Field`, `TextInput`, `TextArea`, `Select` · `Field.tsx` | Standard, Fokus, deaktiviert, ungültig (`aria-invalid`), Hinweis, Fehler (`role="alert"`), Pflichtfeldmarkierung, Auswahl mit deaktivierter Option | `--fh-row`, `--fh-on-panel`, `--fh-on-panel-muted`; Fehlergrenze `--spice-notification-error`; 7 Themes gemessen | sichtbares `<label>`, `htmlFor`/`id`, `aria-describedby`, Tastatur nativ | Tests 3, 4; COMP-BR-03; `state-error-base.png`, Theme-Screenshots |
| Schalter | `Switch` · `Field.tsx` | ein/aus, deaktiviert, Ladezustand (`loading`, Statusmeldung); Master-finale Farben (Track `--fh-action`, Thumb `--fh-action-ink`), Eingangs-/Wechseltransitions | `--fh-action`, `--fh-soft`, `--fh-action-ink`; Textkontrast + Nicht-Text-Kontrast (Thumb/Track) in 7 Themes, min. 6,54:1 (BEO-01) | echte Checkbox mit `role="switch"`, Label und Beschreibung, Leertaste, Fokus bleibt | Test 3; COMP-BR-03/09; BEO-01-Daten; `state-loading-base.png` |
| Status-Chip und Pill | `StatusChip`, `Pill`, `StatusDot` · `Status.tsx` | aktiv, inaktiv, simuliert, wird geladen (`role="status"`), Fehler; Pills ok/warn/error/neutral | `--fh-soft`, `--fh-on-panel`, `--fh-panel-green(-bg)`, `--fh-action-soft/-ink`; 7 Themes | Text + Punkt (Farbe nicht alleiniges Merkmal), Statusrolle für Laden | Test 2; COMP-BR-03 |
| Favoritenstern | `FavoriteButton` · `Status.tsx`, `ModuleTile` · `Card.tsx` | aktiv/inaktiv, deaktiviert, `aria-pressed`, Label wechselt | `--fh-action`/`--fh-action-ink`; 7 Themes | `<button>` mit zugänglichem Namen, Fokus bleibt auf der Schaltfläche | Tests 2, 5; COMP-BR-03 |
| Karten und Kacheln | `Card`, `ModuleTile` · `Card.tsx` | Karte mit Titel/Aktion (Radius 22 px, Padding 24 px, Überschrift 21 px); Modulkachel im Karten-/Listenlayout (Padding 17 px, Radius 19 px, Hover-Transform/Schatten) mit Status, Favorit, Öffnen, Metadaten | `--fh-panel`, `--fh-border(-hover)`, `--fh-on-panel(-muted)`; 7 Themes inkl. Token-Vergleich; Hover/Fokus/Aktiv gemessen | semantische Überschriften, verschachtelte Buttons vermieden (Titel-Button + Favorit + Öffnen getrennt) | Test 5; COMP-BR-01/02/03/09; Theme-Screenshots |
| Kategorie-/Register-Schaltfläche | `CategoryButton` · `Card.tsx`, `Tabs` · `DataDisplay.tsx` | Kategorie mit Zahl/Icon, `aria-pressed`, deaktiviert (transparenter/umgebender Hintergrund, `--fh-on-panel-muted`, `opacity: 1`); Tabs segmentiert (`role="tab"`, `aria-selected`, manuelle Aktivierung) und Navigation (`aria-current="page"`), echte `tabpanel` mit `aria-controls`/`aria-labelledby`, deaktivierte Register mit umgebendem/transparentem Hintergrund, `--fh-on-panel-muted`, `opacity: 1` | `--fh-action-soft/-ink`, `--spice-button`/`--fh-button-ink`; 7 Themes | Pfeile/Home/End nur Fokus, Enter/Leertaste genau einmal, Roving-`tabIndex`, deaktivierte Register übersprungen; ARIA vollständig | Tests 5, 9; COMP-BR-03/08 |
| Flyout | `Flyout` · `Overlay.tsx` | offen/geschlossen; 820 px, Radius 29 px, Padding 27 30 28; Einträge mit Icon/Beschreibung/Trail, `aria-pressed`, Hover-Transform; im Ruhezustand `visibility:hidden`, `opacity:0`, `aria-hidden`, `inert` | `--fh-panel`, `--fh-action-soft/-ink`, `--fh-action`; in 7 Themes geöffnet sowie Link-Hover/Fokus gemessen | Initialfokus, Kontextbindung (Pfeile/Escape nur im Flyout), Fokus-Rückgabe, Rerender-stabil, `role="dialog"`/`aria-labelledby` | Tests 11, 12; COMP-BR-03/04/09/10; `flyout-base.png` |
| Dialog | `Dialog` · `Overlay.tsx` | geschlossen/offen, Titel, Inhalt, Footer, Schließen; native Modalität via `showModal()`, Backdrop 14 px Blur, Radius 24 px, Eingangsanimationen | `--fh-panel`, `--fh-on-panel`, `--fh-border`; in 7 Themes geöffnet gemessen | `role="dialog"`, `aria-modal`, `aria-labelledby`, `:modal`, Hintergrundsperre, Fokusfalle, Fokus bei Rerender, Escape, Fokus-Rückgabe, Backdrop-Klick | Test 10; COMP-BR-03/04/09/10; `dialog-base.png` |
| Toast | `Toast` · `Feedback.tsx` | offen/geschlossen, 3,2-s-Auto-Schließen, Schließen-Schaltfläche, Eingangsanimation `view-in` | `--fh-panel`, `--fh-border-hover`, `--fh-on-panel`; 7 Themes; Animation bei Bewegung aus deaktiviert | `role="status"`, Schließen per Tastatur, kein Fokuszwang | Test 6; COMP-BR-03/09; `state-toast-base.png` |
| Hinweisbox | `NoticeBox` · `Feedback.tsx` | info, warn, error (`role="alert"`), neutral, optionaler Titel/Aktion | `--fh-row`/`--fh-raised`, `--fh-on-panel`, Rand `--spice-notification-error`; 7 Themes | ehrliche Rolle, Text nicht nur farblich unterschieden | Test 6; COMP-BR-03; `state-error-base.png` |
| Leerzustand | `EmptyState` · `Feedback.tsx` | Titel, Beschreibung, optionales Icon/Aktion; auch als Tabellen-Leerzustand | `--fh-row`, `--fh-border` (gestrichelt), `--fh-on-panel(-muted)`; 7 Themes | semantische Überschrift, Aktion als Button | Tests 6, 7; COMP-BR-03; `state-empty-base.png` |
| Kennzahlen | `Metric` · `Card.tsx` | Label, Wert, Detail, Icon, Akzentvariante; min-height 142 px, 900/-0,07em, Symbol 12/12 px | `--fh-panel`, `--fh-on-panel`, `--fh-on-panel-muted`, `--fh-panel-accent`; 7 Themes (min. 4,58:1) | Textliche Kennzeichnung, Icon dekorativ (`aria-hidden`) | Test 5; COMP-BR-01/03 |
| Listen/Tabellen | `List`, `ListRow`, `DataTable` · `DataDisplay.tsx` | native Liste `ul`/`li`; Tabellenzeile mit `onRowClick` plus echter Zeilenaktions-Schaltfläche, Interaktiv-Guard gegen Doppelauslösung; Caption, `aria-sort`, Leerzustand | `--fh-row`, `--fh-raised` (Hover), `--fh-on-panel(-muted)`; 7 Themes | `table`/`th scope`/`caption`; native Listensemantik; Zeilenaktion tastaturbedienbar | Tests 7, 8; COMP-BR-03/08; `state-empty-base.png` |
| Ansichtsumschalter | `ViewToggle` · `DataDisplay.tsx` | Karten/Liste, `aria-pressed`, Pfeiltasten wechseln und fokussieren | `--fh-soft`, `--fh-action`/`--fh-action-ink`; 7 Themes | `role="group"` mit Label, Pfeiltasten, sichtbarer Fokus | Test 8; COMP-BR-03 |
| Datei-Upload | `FileUpload` · `DataDisplay.tsx` | Standard, Fokus, deaktiviert, Fehler (`role="alert"`), Hinweis, Datei-Auswahl-Callback | `--fh-action-soft/-ink`, `--fh-soft`, `--fh-on-panel-muted`; 7 Themes | nativer `input[type=file]` mit Label, `aria-describedby`, sichtbarer Fokusrahmen über `:focus-within .btn` (3 px) | Test 4; COMP-BR-03/11; `state-focus-upload-base.png`, `state-error-base.png` |
| Icon-Helfer | `Icon` · `Icon.tsx` | 20 typisierte Pfade aus dem Master (Stern gefüllt/ungfüllt, Funkeln, Diamant, Kreis, Ziel, Haken, Schließen, Suche, Pfeile, Plus, Zahnrad, Raster, Liste, Flagge) | `currentColor`, keine eigenen Farben | `aria-hidden`, `focusable="false"` | COMP-STAT-03/04 |

## Status der Abnahme

- **Bestanden (lokal):** `components:check` 19/19 (8 statisch, 11 Browser;
  inkl. Dialog/Flyout/Tabs/Tabellen/Such-Disabled/Listen/Bewegung aus);
  Vitest 103/103 (davon 12 P04-04); Node 30/30 (davon 3 neue
  Kontrastvalidierungs-Tests); Kontrast 1.512/1.512 Positionen in allen 7
  Themes inkl. Hover/Fokus/Aktiv (kleinster Wert 4,58:1); 16 Screenshots
  erzeugt, manifestiert und über zwei Läufe 16/16 byte-identisch reproduziert;
  `theme:check` 13/13 (Regression, danach committeter Stand wiederhergestellt);
  Typecheck/Build/Lint/Docs/Secret-Scan grün.
- **Entschieden:** Fokusmaß, Disabled-Opacity, Dialog-Schließphase und BEO-01
  sind am 20.12.2026 verbindlich als Option A bestätigt
  ([P04-04-OWNER-ENTSCHEIDUNGEN.md](P04-04-OWNER-ENTSCHEIDUNGEN.md)).
- **Abgenommen:** Der Owner hat P04-04 am 20.12.2026 fachlich abgenommen
  (Grundlage `d1dd798`); PR #24 wurde in `main` gemergt (Merge-Commit
  `10b7990`). Die Abnahme gilt nur für P04-04 und nicht als vollständige App-,
  Barrierefreiheits- oder Performance-Abnahme. Unabhängige Gegenprüfung
  abgeschlossen, redaktionelle Auflagen umgesetzt;
  [Abnahmebericht](P04-04-ABNAHMEBERICHT.md),
  [Owner-Abnahme](P04-04-OWNER-ABNAHME.md) und
  [Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md) dokumentieren
  den Stand.
- **Offen:** vollständige Kontraste an späteren App-Positionen
  (VIS-02/ACC-07), Pixel-/Zustandsvergleich auf App-Ebene (VIS-01..VIS-08),
  Screenreader-/Zoom-Prüfung, echte Tauri-/WebView2- und DPI-Prüfung; alle
  übrigen offenen Prüfanforderungen und F3-FOLLOW-01/02 bleiben erhalten;
  **P04-05+ bleibt bis zur gesonderten Owner-Freigabe gesperrt.**
