# P04-04 – Varianten- und Zustandsmatrix

Stand: 20.12.2026 · Quellen: `apps/desktop/src/components/ui-kit/*.tsx`,
`ui-kit.css`, Showcase `apps/desktop/src/pages/ComponentsPage.tsx`, Tests
`apps/desktop/src/Komponenten.test.tsx`, Browserprüfung
`scripts/check-components.mjs` ([komponenten-checks.json](komponenten-checks.json)).
Die Showcase zeigt nicht jeden Zustand gleichzeitig; die Spalte „Nachweis“
sagt, wo ein Zustand tatsächlich gezeigt oder getestet ist. **Keine
eigenmächtigen Korrekturen** an dieser Matrix; Einschränkungen sind offen
benannt.

## 1. Zustände je Komponente

Legende Zustände: **Std** = Standard, **Hov** = Hover, **Fok** = Tastaturfokus,
**Akt** = gedrückt/aktiv/ausgewählt, **Dis** = deaktiviert, **Lad** = Laden/
geschäftigt, **Feh** = Fehler, **Leer** = Leerzustand, **—** = nicht vorgesehen.

| Komponente | Varianten | Std | Hov | Fok | Akt | Dis | Lad | Feh | Leer | Nachweis in Showcase/Tests |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `Button` | primär, sekundär, Text, klein, Icon vor/nach | ja | ja (`:hover:not(:disabled)`) | ja (`:focus-visible`) | ja (`:active`) | ja | ja (`busy`, `aria-busy`, `disabled`) | — | — | Showcase: primär/sekundär/klein/Text/disabled/busy; Test 1; Kontrast misst auch Dis/Busy |
| `IconButton` | md/sm, mit/ohne `aria-pressed` | ja | ja | ja | ja (`aria-pressed=true` über `pressed`) | ja | — | — | — | Showcase: Standard, pressed, klein, disabled; Test 1; Pflicht-`label` statisch geprüft |
| `SearchButton` | Standard, optionales Kürzel | ja | ja | ja | — | Markup `disabled` vorhanden | — | — | — | Showcase: Standard + disabled; Test 1 prüft Kürzel; **Einschränkung:** keine eigene `.searchbtn:disabled`-Regel in `ui-kit.css` (N-04) |
| `Field` | Label, Hinweis, Fehler, Pflichtmarke | ja | — | — | — | — | — | ja (`role="alert"`) | — | Showcase: Hinweis, Fehler, Pflicht; Test 3; Fehler wird in der Kontrastmessung erfasst |
| `TextInput` | Standard, Suche (`type=search`), ungültig, disabled | ja | — | ja (`:focus-visible`) | — | ja | — | ja (`is-invalid`, `aria-invalid`) | — | Showcase: Standard, Suche, ungültig, disabled; Test 3 |
| `TextArea` | mehrzeilig, ungültig, disabled | ja | — | ja | — | ja | — | ja (`is-invalid`) | — | Showcase: mehrzeilig; CSS-Zustände für ungültig/disabled vorhanden, nicht separat in Showcase gezeigt; Test 3 deckt Feldtypen allg. ab |
| `Select` | Optionen, deaktivierte Option, ungültig, disabled | ja | — | ja | — | ja | — | ja (`is-invalid`) | — | Showcase: Auswahl mit deaktivierter Option; Test 3 prüft Optionen; Fehler-/Disabled-Styling vorhanden |
| `Switch` | ein/aus, disabled, loading | ja | — | ja (`:focus-visible`) | ja (`:checked`) | ja | ja (`loading` + `role="status"`) | — | — | Showcase: an, aus/disabled, loading; Test 3 (role=switch, Klick); Kontrast misst alle drei |
| `Pill` | `ok`, `warn`, `error`, `neutral` | ja | — | — (nicht fokussierbar) | — | — | — | — | — | Showcase: alle vier Töne; Test 2; Kontrast |
| `StatusChip` | `active`, `inactive`, `simulated`, `loading`, `error` | ja | — | — | — | — | ja (`role="status"` bei loading) | ja (Ton `error`) | — | Showcase: alle fünf; Test 2 (active/loading); Farbe nie alleiniges Merkmal |
| `FavoriteButton` | aktiv/inaktiv, md/sm, disabled | ja | ja | ja (`:focus-visible`) | ja (`aria-pressed=true`) | ja | — | — | — | Showcase: aktiv, inaktiv/disabled; Test 2 (toggle); Test 5 über Modulkachel |
| `StatusDot` | `ok`, `warn`, `error`, `neutral` | ja | — | — | — | — | — | — | — | Showcase: alle vier mit Text; dekorativ (`aria-hidden`); Kontrast des Begleittextes |
| `Card` | mit/ohne Titel, mit Aktionen, `section`/`article`/`div` | ja | — | — | — | — | — | — | — | Showcase: alle Karten; Test 5 (Titel/Aktion); Kontrast |
| `Metric` | Standard, `accent`, mit Icon/Detail | ja | — | — | — (Akzent ist Darstellung) | — | — | — | — | Showcase: 3 Kennzahlen (eine accent); Test 5; Kontrast |
| `ModuleTile` | Karten-/Listenlayout, Status, Favorit, Öffnen | ja | ja (Kachel-/Link-Hover, bei reduced motion ohne Transform) | ja (`:focus-visible` für Name/Öffnen/Favorit) | Favorit `aria-pressed` | Favorit möglich, Tile selbst nicht deaktivierbar | — | Status `error` möglich (Chip) | — | Showcase: Karten (active/inactive/simulated) + Liste; Test 5; Kontrast; Listenkachel in Sichtprüfung |
| `CategoryButton` | mit/ohne Icon/Zähler, aktiv/inaktiv, disabled | ja | ja | ja (`:focus-visible`) | ja (`aria-pressed=true`) | ja | — | — | — | Showcase: 4 Kategorien inkl. disabled; Test 5; Kontrast |
| `NoticeBox` | `info`, `warn`, `error`, `neutral`, Titel, Aktion | ja | — | Fokus nur auf Aktion (Button) | — | — | — | ja (`role="alert"` nur error; andere `role="status"`) | — | Showcase: alle vier Töne, Fehler mit RetryAction; Test 6; Kontrast |
| `EmptyState` | Titel, Beschreibung, Icon, Aktion; Tabellen-Leerzustand | ja | — | Aktion per Button fokussierbar | — | — | — | — | ja | Showcase: Favoriten-Leerzustand + leere Tabelle; Tests 6, 7; Kontrast |
| `Toast` | offen/geschlossen, Timer 3,2 s, Schließen | ja (offen) | ja (`toast-close`) | ja (`:focus-visible` am Schließen-Button) | — | — | — | — | geschlossen = nicht gerendert | Showcase: offen + „Toast erneut anzeigen“; Test 6 (Timer, Schließen); Kontrast |
| `RetryAction` | Standard-Label / eigenes Label | ja | ja (Button) | ja | ja (Button) | — | — | — | — | Showcase: in Fehler-NoticeBox; Kontrast; kein eigener Test (nutzt `Button`, Test 1) |
| `Dialog` | geschlossen/offen, Titel, Body, Footer, Schließen | offen | Buttons hovern | ja: Fokus im Dialog, Fokusfalle Tab/Shift+Tab | — | — | — | — | geschlossen = nicht gerendert | Showcase: Button öffnet; Tests 9 (Fokusfalle/Escape/Rückgabe); Browser COMP-BR-04 + `dialog-base.png`; Kontrast in 7 Themes |
| `Flyout` | geschlossen/offen, Einträge mit Icon/Beschreibung/Trail, `aria-pressed` je Eintrag | ja | ja | ja: Pfeiltasten/Home/End/Escape, `inert` geschlossen | Eintrag `aria-pressed` möglich | — (kein Disabled-Prop) | — | — | — | Showcase: Button öffnet; Test 10; Browser COMP-BR-04 + `flyout-base.png`; Kontrast in 7 Themes |
| `DataTable` | Zeilen, sortierbare Spalten (`aria-sort`), Caption, `onRowClick` | ja | ja (Zeilen-Hover per CSS) | Spalten/Buttons intern; **Zeile mit `onRowClick` nicht fokussierbar** | Sortierpfeile nur `aria-sort` (Sortierung durch Aufrufer) | — | — | — | ja (leere `rows` → `EmptyState`) | Showcase: gefüllte + leere Tabelle; Test 7; Kontrast; **Einschränkung N-05** |
| `List` | mit/ohne Label | ja | — | — | — | — | — | — | leere Liste rendert leer | Showcase + Test 7; `role="list"` |
| `ListRow` | Icon, Detail, Trailing, Aktion | ja | — | Aktion per Button | — | — | — | — | — | Showcase: 3 Zeilen; Test 7; Kontrast |
| `ViewToggle` | Karten/Liste, `label` | ja | ja | ja: Pfeil links/rechts wechselt und fokussiert | ja (`aria-pressed`) | — | — | — | — | Showcase + Test 8; Browser-Kontrast |
| `Tabs` | segmentiert (`role=tablist`/`role=tab`), Navigation (`aria-current`), deaktivierte Register | ja | ja | ja: Pfeiltasten/Home/End, Roving-`tabIndex` (segmentiert) | ja (`aria-selected`/`aria-current`) | ja (Register disabled) | — | — | — | Showcase: beide Varianten inkl. disabled; Test 8; Kontrast |
| `FileUpload` | Standard, disabled, Fehler, Hinweis, Auswahl-Callback | ja | Button-Token-Hover | ja: `:focus-within .btn` (Input unsichtbar, nativ fokussierbar) | — | ja (`input.disabled`, `is-disabled`) | — | ja (`role="alert"`, `aria-invalid`) | keine Datei = Standard | Showcase: Standard + Fehler/disabled; Test 4; Kontrast; Fokus optisch nicht als eigener Screenshot belegt |
| `Icon` | 20 Pfade, Größe, Klasse | ja | — | — | — | — | — | — | — | in allen Komponenten; statisch als Export/aria-hidden geprüft (COMP-STAT-03) |

## 2. Globale Fokus-, Tastatur- und Bewegungsregeln

- **Fokus sichtbar:** `.btn`, `.iconbtn`, `.searchbtn`, `.tab`,
  `.category-btn`, `.favorite-btn`, `.view-toggle button`, `.tile-open`,
  `.module-name`, `.switch`, `.toast-close`, `.flyout-link`, `.input`,
  `.select`, `textarea` haben `:focus-visible` mit
  `outline: 3px solid var(--fh-action-outline); outline-offset: 2px`;
  Datei-Upload über `:focus-within .btn`.
- **Maus-Fokus unterdrückt:** Die gleichen Bedienelemente setzen `:focus`
  ohne `:focus-visible` auf `outline: none`; die Tastaturdarstellung bleibt
  sichtbar.
- **Tastatur:** Dialog (Escape, Tab/Shift+Tab-Falle, Fokus-Rückgabe), Flyout
  (Escape, Pfeiltasten, Home/End), Tabs (Pfeiltasten, Home/End, Enter/Space),
  ViewToggle (Pfeil links/rechts), Schalter (Leertaste über echte Checkbox),
  natives Select/Input/Datei-Input. **Nicht** implementiert: Tastaturöffnung
  des Flyouts über eine Trigger-Komponente (Aufrufer steuert `open`), Fokus-
  Management für `DataTable`-Zeilenklicks.
- **Reduzierte Bewegung:** `@media (prefers-reduced-motion: reduce)` setzt
  Übergänge von `.btn`, `.iconbtn`, `.module-tile`, `.flyout`,
  `.switch::after` auf `none` und entfernt `.module-tile:hover`-Transform;
  `html[data-motion="off"]` entfernt die Kachel-Transform. P04-03 steuert
  `data-motion`; die Showcase-Prüfung läuft mit `no-preference`.
- **Ladezustände:** `Button busy` (`aria-busy="true"`, deaktiviert),
  `Switch loading` (deaktiviert, `role="status"` „Wird gespeichert …“),
  `StatusChip loading` (`role="status"` „Wird geladen“). Kein Ladezustand für
  Tabellen/Listen/Flyout/Dialog vorgesehen (Aufrufer zeigt `NoticeBox`/Skeleton
  nach P04-06 ff.).
- **Fehlerzustände:** `Field`/`TextInput`/`TextArea`/`Select` (`invalid`,
  `aria-invalid`, `.is-invalid`, `Field.error` mit `role="alert"`),
  `FileUpload` (`error`, `aria-invalid`, `role="alert"`), `NoticeBox tone="error"`
  (`role="alert"`), `StatusChip error`, `Pill error`; nicht jeder Fehlerzustand
  ist in der Showcase einzeln dargestellt (siehe Tabelle).

## 3. Einschränkungen und offene Befunde (nicht korrigiert)

- **N-04:** `SearchButton disabled` ist in Showcase/Test vorhanden, aber im
  ui-kit-CSS nicht separat gestaltet; Kontrast wird im gerenderten Disabled-
  Zustand mitgemessen und besteht, eine eigene Disabled-Optik ist offen.
- **N-05:** `DataTable` mit `onRowClick` ist per Maus bedienbar, aber die
  Zeile ist nicht fokussierbar und hat keine Tastaturalternative; die
  Showcase nutzt kein `onRowClick`. Für spätere App-Tabellen (P04-07) zu
  klären; ACC-05/ACC-12 bleiben offen.
- **N-06:** Hover-Zwischenzustände werden nicht als eigene Farbpaare gemessen
  (nur Endzustände; Fokus ist statisch/über Token geregelt). Kontrastnachweis
  gilt für die gerenderten Showcase-Positionen, nicht für Hover.
- **N-07:** Fokus auf Datei-Upload, deaktivierten Tabellen/Toasts und
  Fehlerzuständen ist implementiert/statisch geprüft, aber nicht mit einem
  eigenen Screenshot je Zustand belegt; Screenshots decken Endzustände der
  Showcase sowie Dialog/Flyout (Base) ab. VIS-06/VIS-08 bleiben offen.
