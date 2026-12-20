# FHCC 5.0 – Komponentenmatrix P04-04

Stand: 20.12.2026 · Grundlage: [Phase-04-Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md)
§4 P04-04, [Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md),
[P04-04-Prüfbericht](P04-04-PRUEFBERICHT.md),
[komponenten-checks.json](komponenten-checks.json).

Zentrale Bibliothek: `apps/desktop/src/components/ui-kit/` (Export über
`index.ts`), Stile in `ui-kit.css` ausschließlich über Design-Tokens.
Tests: `apps/desktop/src/Komponenten.test.tsx` (10 Tests);
Browser-/Kontrastprüfung: `npm run components:check` auf Route `#/components`.
Visuelle Nachweise: `reports/screenshots/komponenten/` – 7 Theme-Aufnahmen
(`base`, `cotton-candy`, `forest`, `galaxy`, `orange`, `sky`, `sunrise`) sowie
`dialog-base.png` und `flyout-base.png`.

| Komponente / Anforderung | Export / Datei | Varianten und Zustände | Theme / A-11 | Tastatur und Barrierefreiheit | Tests / Nachweise |
| --- | --- | --- | --- | --- | --- |
| Button (primär, sekundär, klein, Icon, Suche, Text) | `Button`, `IconButton`, `SearchButton` · `Button.tsx` | primär/sekundär/Text, Größe `md`/`sm`, `disabled`, `busy` (`aria-busy`), Icon vor/nach Text, Icon-Button, Such-Button mit Kürzel | `--spice-button`, `--fh-button-ink`, `--fh-action-soft/-ink`; in 7 Themes gerendert und gemessen | echte `<button>`-Elemente, `aria-label` Pflicht bei `IconButton`, `aria-pressed` optional, Fokusrahmen | Test 1; COMP-BR-01/02/03; alle Theme-Screenshots |
| Eingabefelder und Auswahl | `Field`, `TextInput`, `TextArea`, `Select` · `Field.tsx` | Standard, Fokus, deaktiviert, ungültig (`aria-invalid`), Hinweis, Fehler (`role="alert"`), Pflichtfeldmarkierung, Auswahl mit deaktivierter Option | `--fh-row`, `--fh-on-panel`, `--fh-on-panel-muted`; Fehlergrenze `--spice-notification-error`; 7 Themes gemessen | sichtbares `<label>`, `htmlFor`/`id`, `aria-describedby`, Tastatur nativ | Tests 3, 4; COMP-BR-03; `base.png`, `sunrise.png` |
| Schalter | `Switch` · `Field.tsx` | ein/aus, deaktiviert, Ladezustand (`loading`, Statusmeldung) | `--fh-action`, `--fh-soft`, `--fh-row-ink-inverse`; 7 Themes | echte Checkbox mit `role="switch"`, Label und Beschreibung, Leertaste, Fokus bleibt | Test 3; COMP-BR-03 |
| Status-Chip und Pill | `StatusChip`, `Pill`, `StatusDot` · `Status.tsx` | aktiv, inaktiv, simuliert, wird geladen (`role="status"`), Fehler; Pills ok/warn/error/neutral | `--fh-soft`, `--fh-on-panel`, `--fh-panel-green(-bg)`, `--fh-action-soft/-ink`; 7 Themes | Text + Punkt (Farbe nicht alleiniges Merkmal), Statusrolle für Laden | Test 2; COMP-BR-03 |
| Favoritenstern | `FavoriteButton` · `Status.tsx`, `ModuleTile` · `Card.tsx` | aktiv/inaktiv, deaktiviert, `aria-pressed`, Label wechselt | `--fh-action`/`--fh-action-ink`; 7 Themes | `<button>` mit zugänglichem Namen, Fokus bleibt auf der Schaltfläche | Tests 2, 5; COMP-BR-03 |
| Karten und Kacheln | `Card`, `ModuleTile` · `Card.tsx` | Karte mit Titel/Aktion; Modulkachel im Karten- und Listenlayout mit Status, Favorit, Öffnen, Metadaten | `--fh-panel`, `--fh-border(-hover)`, `--fh-on-panel(-muted)`; 7 Themes inkl. Token-Vergleich | semantische Überschriften, verschachtelte Buttons vermieden (Titel-Button + Favorit + Öffnen getrennt) | Test 5; COMP-BR-01/02/03; alle Theme-Screenshots |
| Kategorie-/Register-Schaltfläche | `CategoryButton` · `Card.tsx`, `Tabs` · `DataDisplay.tsx` | Kategorie mit Zahl/Icon, `aria-pressed`, deaktiviert; Tabs segmentiert (`role="tab"`, `aria-selected`) und Navigation (`aria-current="page"`) | `--fh-action-soft/-ink`, `--spice-button`/`--fh-button-ink`; 7 Themes | Pfeiltasten/Home/End mit Fokusführung, Roving-`tabIndex`, deaktivierte Optionen übersprungen | Tests 5, 8; COMP-BR-03 |
| Flyout | `Flyout` · `Overlay.tsx` | offen/geschlossen; Einträge mit Icon, Beschreibung, Trail, `aria-pressed`; im Ruhezustand `aria-hidden` + inert | `--fh-panel`, `--fh-action-soft/-ink`, `--fh-action`; in 7 Themes geöffnet gemessen | Escape schließt, Pfeiltasten/Home/End, Fokus auf Einträgen, `role="dialog"`/`aria-labelledby` | Test 10; COMP-BR-03/04; `flyout-base.png` |
| Dialog | `Dialog` · `Overlay.tsx` | geschlossen/offen, Titel, Inhalt, Footer, Schließen-Schaltfläche, Klick außerhalb | `--fh-panel`, `--fh-on-panel`, `--fh-border`; in 7 Themes geöffnet gemessen | `role="dialog"`, `aria-modal`, `aria-labelledby`, Fokusfalle (Tab/Shift+Tab), Escape, Fokus-Rückgabe | Test 9; COMP-BR-03/04; `dialog-base.png` |
| Toast | `Toast` · `Feedback.tsx` | offen/geschlossen, 3,2-s-Auto-Schließen, Schließen-Schaltfläche | `--fh-panel`, `--fh-border-hover`, `--fh-on-panel`; 7 Themes | `role="status"`, Schließen per Tastatur, kein Fokuszwang | Test 6; COMP-BR-03 |
| Hinweisbox | `NoticeBox` · `Feedback.tsx` | info, warn, error (`role="alert"`), neutral, optionaler Titel/Aktion | `--fh-row`/`--fh-raised`, `--fh-on-panel`, Rand `--spice-notification-error`; 7 Themes | ehrliche Rolle, Text nicht nur farblich unterschieden | Test 6; COMP-BR-03 |
| Leerzustand | `EmptyState` · `Feedback.tsx` | Titel, Beschreibung, optionales Icon/Aktion; auch als Tabellen-Leerzustand | `--fh-row`, `--fh-border` (gestrichelt), `--fh-on-panel(-muted)`; 7 Themes | semantische Überschrift, Aktion als Button | Tests 6, 7; COMP-BR-03 |
| Kennzahlen | `Metric` · `Card.tsx` | Label, Wert, Detail, Icon, Akzentvariante | `--fh-panel`, `--fh-on-panel`, `--fh-on-panel-muted`, Akzentwert `--fh-panel-accent`; 7 Themes (4,58:1 min) | Textliche Kennzeichnung, Icon dekorativ (`aria-hidden`) | Test 5; COMP-BR-01/03 |
| Listen/Tabellen | `List`, `ListRow`, `DataTable` · `DataDisplay.tsx` | Listenzeile mit Icon/Detail/Trailing/Aktion; Tabelle mit Caption, Spalten, `aria-sort`, Zeilen, Leerzustand | `--fh-row`, `--fh-raised` (Hover), `--fh-on-panel(-muted)`; 7 Themes | `table`/`th scope`/`caption`, `role="list"` mit Label | Test 7; COMP-BR-03 |
| Ansichtsumschalter | `ViewToggle` · `DataDisplay.tsx` | Karten/Liste, `aria-pressed`, Pfeiltasten wechseln und fokussieren | `--fh-soft`, `--fh-action`/`--fh-action-ink`; 7 Themes | `role="group"` mit Label, Pfeiltasten, sichtbarer Fokus | Test 8; COMP-BR-03 |
| Datei-Upload | `FileUpload` · `DataDisplay.tsx` | Standard, Fokus, deaktiviert, Fehler (`role="alert"`), Hinweis, Datei-Auswahl-Callback | `--fh-action-soft/-ink`, `--fh-soft`, `--fh-on-panel-muted`; 7 Themes | nativer `input[type=file]` mit Label, `aria-describedby`, Fokusrahmen über `:focus-within` | Test 4; COMP-BR-03 |
| Icon-Helfer | `Icon` · `Icon.tsx` | 20 typisierte Pfade aus dem Master (Stern gefüllt/ungfüllt, Funkeln, Diamant, Kreis, Ziel, Haken, Schließen, Suche, Pfeile, Plus, Zahnrad, Raster, Liste, Flagge) | `currentColor`, keine eigenen Farben | `aria-hidden`, `focusable="false"` | COMP-STAT-03/04 |

## Status der Abnahme

- **Bestanden (lokal):** `components:check` 13/13 (7 statisch, 6 Browser),
  Vitest 101/101 (davon 10 P04-04), Kontrast 1.190/1.190 Positionen in allen
  7 Themes (kleinster Wert 4,58:1), 9 Screenshots erzeugt und manifestiert,
  `theme:check` 13/13 (Regression), Typen/Build/Lint/Docs/Secret-Scan grün.
- **Offen:** unabhängige Kontrolle, Owner-Abnahme der Komponenten (F3),
  vollständige Kontraste an späteren App-Positionen (VIS-02/ACC-07),
  Pixel-/Zustandsvergleich gegen den Master (VIS-01..VIS-08),
  Screenreader-/Zoom-Prüfung, echte Tauri-/WebView2-Prüfung; **P04-05+ bleibt
  bis zur gesonderten Owner-Freigabe gesperrt.**
