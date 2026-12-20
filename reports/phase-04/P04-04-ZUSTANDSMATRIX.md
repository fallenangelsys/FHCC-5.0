# P04-04 – Varianten- und Zustandsmatrix

Stand: 20.12.2026 · Quellen: `apps/desktop/src/components/ui-kit/*.tsx`,
`ui-kit.css`, Showcase `apps/desktop/src/pages/ComponentsPage.tsx`, Tests
`apps/desktop/src/Komponenten.test.tsx` (12 Tests), Browserprüfung
`scripts/check-components.mjs` ([komponenten-checks.json](komponenten-checks.json),
19/19 Prüfungen, 1.512 Kontrastmessungen). Die Spalte „Nachweis“ nennt, wo
ein Zustand tatsächlich gezeigt, gemessen oder getestet ist. Die Showcase ist
eine technische Prüffläche, keine endgültige Ansicht.

## 1. Zustände je Komponente

Legende Zustände: **Std** = Standard, **Hov** = Hover, **Fok** = Tastaturfokus,
**Akt** = gedrückt/aktiv/ausgewählt, **Dis** = deaktiviert, **Lad** = Laden/
geschäftigt, **Feh** = Fehler, **Leer** = Leerzustand, **—** = nicht vorgesehen.
Alle Hover-/Fokus-/Aktiv-Angaben sind, wo messbar, über die 30
Zustandsproben je Theme (26 interaktive Proben + 4 Flyout-Proben) im Browser
gerendert und in den 1.512 Messungen enthalten; daraus entstehen 36
Zustandsmessungen je Theme.

| Komponente | Varianten | Std | Hov | Fok | Akt | Dis | Lad | Feh | Leer | Nachweis in Showcase/Tests/Browser |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `Button` | primär, sekundär, Text, klein, Icon vor/nach | ja | ja (`:hover:not(:disabled)`, `--spice-button-active`) | ja (`:focus-visible`, 3 px/2 px) | ja (`:active`, `scale(.97)`, `--fh-action-pressed`) | ja (Token-Paar, sichtbar) | ja (`busy`, `aria-busy`, `disabled`) | — | — | Showcase: primär/sekundär/klein/Text/disabled/busy; Vitest Test 1; Hover/Fokus/Aktiv-Proben (je Theme); `state-hover-base.png`, `state-disabled-base.png` |
| `IconButton` | md/sm, mit/ohne `aria-pressed` | ja | ja | ja | ja (`aria-pressed=true` über `pressed`) | ja (Token-Paar) | — | — | — | Showcase: Standard, pressed, klein, disabled; Test 1; Hover/Fokus/Aktiv-Proben; `state-hover-base.png` |
| `SearchButton` | Standard, optionales Kürzel | ja | ja | ja | ja (`:active`) | ja (eigene `.searchbtn:disabled`-Regel, `kbd` angepasst, `opacity:1`) | — | — | — | Showcase: Standard + disabled; Test 1; COMP-BR-08 `searchDisabledDistinct` (Hintergrund/Text/Cursor unterscheidbar); `state-hover-base.png`, `state-disabled-base.png` |
| `Field` | Label, Hinweis, Fehler, Pflichtmarke | ja | — | — | — | — | — | ja (`role="alert"`) | — | Showcase: Hinweis, Fehler, Pflicht; Test 3; Fehler in Kontrastmessung; `state-error-base.png` |
| `TextInput` | Standard, Suche (`type=search`), ungültig, disabled | ja | — | ja (`:focus-visible`) | — | ja | — | ja (`is-invalid`, `aria-invalid`) | — | Showcase: Standard, Suche, ungültig, disabled; Test 3 |
| `TextArea` | mehrzeilig, ungültig, disabled | ja | — | ja | — | ja | — | ja (`is-invalid`) | — | Showcase: mehrzeilig; CSS-Zustände vorhanden; Test 3 |
| `Select` | Optionen, deaktivierte Option, ungültig, disabled | ja | — | ja | — | ja | — | ja (`is-invalid`) | — | Showcase: Auswahl mit deaktivierter Option; Test 3 |
| `Switch` | ein/aus, disabled, loading | ja | — | ja (`:focus-visible`) | ja (`:checked`, Thumb `--fh-action-ink`) | ja | ja (`loading` + `role="status"`) | — | — | Showcase: an, aus/disabled, loading; Test 3; Textkontrast + BEO-01-Nichttextkontrast in 7 Themes; `state-loading-base.png` |
| `Pill` | `ok`, `warn`, `error`, `neutral` | ja | — | — (nicht fokussierbar) | — | — | — | — | — | Showcase: alle vier Töne; Test 2; Kontrast |
| `StatusChip` | `active`, `inactive`, `simulated`, `loading`, `error` | ja | — | — | — | — | ja (`role="status"` bei loading) | ja (Ton `error`) | — | Showcase: alle fünf; Test 2 (active/loading); Farbe nie alleiniges Merkmal |
| `FavoriteButton` | aktiv/inaktiv, md/sm, disabled | ja | ja | ja (`:focus-visible`) | ja (`aria-pressed=true`) | ja | — | — | — | Showcase: aktiv, inaktiv/disabled; Tests 2, 5 |
| `StatusDot` | `ok`, `warn`, `error`, `neutral` | ja | — | — | — | — | — | — | — | Showcase: alle vier mit Text; dekorativ (`aria-hidden`); Begleittext gemessen |
| `Card` | mit/ohne Titel, mit Aktionen, `section`/`article`/`div` | ja (Radius 22 px, Padding 24 px) | — | — | — | — | — | — | — | Showcase: alle Karten; Test 5; Kontrast; alle Theme-Screenshots |
| `Metric` | Standard, `accent`, mit Icon/Detail | ja (min-height 142 px, Symbol 12/12 px) | — | — | — (Akzent ist Darstellung) | — | — | — | — | Showcase: 3 Kennzahlen (eine accent); Test 5; Kontrast |
| `ModuleTile` | Karten-/Listenlayout, Status, Favorit, Öffnen | ja (Padding 17 px, Radius 19 px) | ja (Hover-Transform -3 px/Schatten; bei Bewegung aus ohne Transform) | ja (`:focus-visible` für Name/Öffnen/Favorit) | Favorit `aria-pressed` | Favorit möglich, Tile selbst nicht deaktivierbar | — | Status `error` möglich (Chip) | — | Showcase: Karten + Liste; Test 5; Hover/Fokus/Aktiv-Proben; Sichtprüfung |
| `CategoryButton` | mit/ohne Icon/Zähler, aktiv/inaktiv, disabled | ja | ja | ja (`:focus-visible`) | ja (`aria-pressed=true`) | ja (transparenter/umgebender Hintergrund, `--fh-on-panel-muted`, `opacity: 1`) | — | — | — | Showcase: 4 Kategorien inkl. disabled; Test 5; Hover/Fokus/Aktiv-Proben |
| `NoticeBox` | `info`, `warn`, `error`, `neutral`, Titel, Aktion | ja | — | Fokus nur auf Aktion (Button) | — | — | — | ja (`role="alert"` nur error; andere `role="status"`) | — | Showcase: alle vier Töne, Fehler mit RetryAction; Test 6; `state-error-base.png` |
| `EmptyState` | Titel, Beschreibung, Icon, Aktion; Tabellen-Leerzustand | ja | — | Aktion per Button fokussierbar | — | — | — | — | ja | Showcase: Favoriten-Leerzustand + leere Tabelle; Tests 6, 7; `state-empty-base.png` |
| `Toast` | offen/geschlossen, Timer 3,2 s, Schließen, Eingangsanimation `view-in` | ja (offen) | ja (`toast-close`) | ja (`:focus-visible` am Schließen-Button) | — | — | — | — | geschlossen = nicht gerendert | Showcase: offen + „Toast erneut anzeigen“; Test 6; `state-toast-base.png`; Bewegung aus: Animation `none` (COMP-BR-09) |
| `RetryAction` | Standard-Label / eigenes Label | ja | ja (Button) | ja | ja (Button) | — | — | — | — | Showcase: in Fehler-NoticeBox; Kontrast; nutzt `Button` (Test 1) |
| `Dialog` | geschlossen/offen, Titel, Body, Footer, Schließen; modal mit Backdrop | offen (Radius 24 px, Backdrop 14 px Blur, `dialog-in`/`veil-in`) | Buttons hovern | ja: Initialfokus, Fokusfalle Tab/Shift+Tab, Fokus bleibt bei Eltern-Rerender, Rückgabe an Auslöser | — | — | — | — | geschlossen = nicht im DOM/unsichtbar, Fokus zurück | Showcase: Button öffnet; Test 10; COMP-BR-04 (Modalität, Hintergrundsperre, Backdrop, Fokus); `dialog-base.png`; Kontrast 7 Themes |
| `Flyout` | geschlossen/offen, Einträge mit Icon/Beschreibung/Trail, `aria-pressed` je Eintrag | ja (820 px, Radius 29 px, Padding 27 30 28) | ja (Link-Hover mit -2 px Transform) | ja: Initialfokus, Pfeiltasten/Home/End/Escape nur im Kontext, Rückgabe, Rerender-stabil | Eintrag `aria-pressed` möglich | — (kein Disabled-Prop) | — | — | geschlossen: `visibility:hidden`, `opacity:0`, `aria-hidden`, `inert` | Showcase: Button öffnet; Tests 11, 12; COMP-BR-04/10; `flyout-base.png`; Kontrast 7 Themes inkl. Flyout-Hover/Fokus |
| `DataTable` | Zeilen, sortierbare Spalten (`aria-sort`), Caption, `onRowClick` mit Zeilenaktion | ja | ja (Zeilen-Hover) | ja: echte Zeilenaktions-Schaltfläche je Zeile, Tastatur/Enter | Sortierpfeile nur `aria-sort` (Sortierung durch Aufrufer) | — | — | — | ja (leere `rows` → `EmptyState`) | Showcase: gefüllte + leere Tabelle mit Zählern; Test 7, 8; COMP-BR-08 (keine Doppelauslösung bei verschachtelten Buttons, Tastatur); `state-empty-base.png` |
| `List` | mit/ohne Label, native `ul` | ja | — | — | — | — | — | — | leere Liste rendert leer | Showcase + Test 7; COMP-BR-08: `UL` mit 3 `LI`, kein Rollen-Ersatz |
| `ListRow` | Icon, Detail, Trailing, Aktion, native `li` | ja | — | Aktion per Button | — | — | — | — | — | Showcase: 3 Zeilen; Test 7; COMP-BR-08 |
| `ViewToggle` | Karten/Liste, `label` | ja | ja | ja: Pfeil links/rechts wechselt und fokussiert | ja (`aria-pressed`) | — | — | — | — | Showcase + Test 8; Kontrast |
| `Tabs` | segmentiert (`role=tablist`/`role=tab`), Navigation (`aria-current`), deaktivierte Register; manuelle Aktivierung | ja | ja | ja: Pfeile/Home/End bewegen nur Fokus; Roving-`tabIndex` | ja (`aria-selected`/`aria-current`); Enter/Leertaste aktivieren genau einmal | ja (Register disabled, übersprungen; umgebender/transparenter Hintergrund, `--fh-on-panel-muted`, `opacity: 1`) | — | — | — | Showcase: beide Varianten inkl. disabled, echte `tabpanel` mit `aria-controls`/`aria-labelledby`; Test 9; COMP-BR-08 (`Aktivierungen` 1/2, 3 Tabs/3 Panels) |
| `FileUpload` | Standard, disabled, Fehler, Hinweis, Auswahl-Callback | ja | Button-Token-Hover | ja: `:focus-within .btn` (3 px sichtbarer Rahmen) | — | ja (`input.disabled`, `is-disabled`) | — | ja (`role="alert"`, `aria-invalid`) | keine Datei = Standard | Showcase: Standard + Fehler/disabled; Test 4; COMP-BR-11; `state-focus-upload-base.png`, `state-error-base.png` |
| `Icon` | 20 Pfade, Größe, Klasse | ja | — | — | — | — | — | — | — | in allen Komponenten; statisch als Export/`aria-hidden` geprüft (COMP-STAT-03) |

## 2. Globale Fokus-, Tastatur-, Bewegungs- und Zustandsregeln

- **Fokus sichtbar:** `.btn`, `.iconbtn`, `.searchbtn`, `.tab`,
  `.category-btn`, `.favorite-btn`, `.view-toggle button`, `.tile-open`,
  `.module-name`, `.switch`, `.toast-close`, `.flyout-link`, `.input`,
  `.select`, `textarea`, `.tabpanel` haben `:focus-visible` mit
  `outline: 3px solid var(--fh-action-outline); outline-offset: 2px`;
  Datei-Upload über `:focus-within .btn` mit demselben Rahmen. Abweichung zum
  Master (Offset/Breite) ist am 20.12.2026 als Option A verbindlich
  [Owner-entschieden](P04-04-OWNER-ENTSCHEIDUNGEN.md).
- **Maus-Fokus unterdrückt:** Die gleichen Bedienelemente setzen `:focus`
  ohne `:focus-visible` auf `outline: none`; die Tastaturdarstellung bleibt
  sichtbar.
- **Tastatur:** Dialog (Initialfokus, Escape, Tab/Shift+Tab-Falle,
  Hintergrundsperre, Fokus-Rückgabe, Fokusstabilität bei Rerender), Flyout
  (Initialfokus, Escape/Pfeile/Home/End nur im Flyout-Kontext, Fokus-Rückgabe,
  Rerender-stabil), Tabs (Pfeile/Home/End nur Fokus, Enter/Leertaste genau
  eine Aktivierung des gewählten Registers), ViewToggle (Pfeile),
  DataTable (echte Zeilenaktions-Buttons, Enter), Schalter (Leertaste über
  echte Checkbox), natives Select/Input/Datei-Input. Flyout-Öffnung steuert
  der Aufrufer über `open` (kein eigener Trigger im Kit).
- **Reduzierte Bewegung / Bewegung aus:** `@media (prefers-reduced-motion:
  reduce)` und `html[data-motion="off"]` setzen Übergänge/Animationen der
  betroffenen Komponenten auf `none !important` und Hover-/Aktiv-Transformationen
  auf `none !important` – einschließlich `Dialog[open]`, `::backdrop`, Toast,
  Flyout-Link, Modulkachel, Schalter inkl. `::after`, Button-/Icon-/Such-/Tab-/
  Kategorie-/Listen-/ViewToggle-Elemente. Browser COMP-BR-09 prüft dies bei
  `data-motion="off"` tatsächlich (Transitions `0s`, Transform `none`,
  Dialog-/Backdrop-/Toast-Animation `none`).
- **Ladezustände:** `Button busy` (`aria-busy="true"`, deaktiviert),
  `Switch loading` (deaktiviert, `role="status"` „Wird gespeichert …“),
  `StatusChip loading` (`role="status"` „Wird geladen“).
- **Fehlerzustände:** `Field`/`TextInput`/`TextArea`/`Select` (`invalid`,
  `aria-invalid`, `.is-invalid`, `Field.error` mit `role="alert"`),
  `FileUpload` (`error`, `aria-invalid`, `role="alert"`), `NoticeBox tone="error"`
  (`role="alert"`), `StatusChip error`, `Pill error`.

## 3. Nachweislücken und Grenzen

- **Zustands-Screenshots:** `state-hover-base.png`, `state-focus-upload-base.png`,
  `state-disabled-base.png`, `state-error-base.png`, `state-loading-base.png`,
  `state-empty-base.png`, `state-toast-base.png` belegen die relevanten
  Zustände visuell; `dialog-base.png` und `flyout-base.png` die Overlays.
  Alle 16 Aufnahmen sind über zwei aufeinanderfolgende Läufe byte-identisch
  reproduzierbar ([P04-04-screenshot-repro.json](P04-04-screenshot-repro.json)).
- **Nicht mit eigenem Screenshot belegt:** `Pill`-Einzeltöne, `StatusDot`-
  Einzelzustände und die Variante `TextArea`/`Select` im Fehler-/Disabled-Zustand
  sind in der Showcase bzw. über Tests/Kontrast abgedeckt, aber nicht als
  eigene Aufnahme isoliert. VIS-06/VIS-08 auf App-Ebene bleiben offen.
- **Kontrast:** 1.512 Messungen inkl. 30 Zustandsproben je Theme (26
  interaktive + 4 Flyout) mit 36 Zustandsmessungen; spätere App-Positionen
  (Rahmen, Navigation, Detailseiten, Editoren, Studios, Accounts, System,
  Footer) bleiben offen (VIS-02/ACC-07).
- **Master-Abweichungen:** Fokusmaß, Disabled-Opacity und Dialog-Schließphase
  sind am 20.12.2026 als Option A verbindlich
  [Owner-entschieden](P04-04-OWNER-ENTSCHEIDUNGEN.md);
  BEO-01 ist über das Master-Token ohne Abweichung gelöst und als Option A
  bestätigt.
- **Grenze der Browserprüfung:** Chrome Headless mit lokaler Bridge, keine
  Tauri-/WebView2-App, kein Screenreader (ACC-10), kein Zoom/Reflow
  (ACC-11/R-06). Details in [P04-04-BRIDGE-GRENZEN.md](P04-04-BRIDGE-GRENZEN.md).
