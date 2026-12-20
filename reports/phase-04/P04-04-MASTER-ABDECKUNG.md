# P04-04 – Abdeckung gegenüber dem verbindlichen Design-Master

Stand: 20.12.2026 · Referenz: unveränderter Design-Master
`design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html`
(SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes). Grundlage: Quellvergleich von `apps/desktop/src/components/ui-kit/`
und `apps/desktop/src/pages/ComponentsPage.tsx` mit den CSS-Regeln und
Markup-Bausteinen des Masters sowie die Nachweise aus
[komponenten-checks.json](komponenten-checks.json) und
[P04-04-PRUEFBERICHT.md](P04-04-PRUEFBERICHT.md).

**Art des Nachweises:** strukturelle und tokenbasierte Abdeckung (Klassen,
Markup, Tokens, ARIA, Tastatur, Kontrast an Showcase-Positionen). Ein
Pixel-/Zustandsvergleich gegen Master-Aufnahmen (VIS-06, VIS-08) und die
endgültige Einbindung in Rahmen/Navigation/Ansichten (P04-05 ff.) stehen aus.
Die Showcase ist keine Nachbildung einer Master-Seite.

## 1. Abdeckung je Komponente

Legende: **übernommen** = Master-Klasse/Markup und Tokenbindung vorhanden;
**übertragen** = Master-Baustein mit P04-04-Erweiterungen (z. B. Zustände,
ARIA, Tastatur); **Erweiterung** = Ergänzung für P04-04-Anforderungen ohne
eigene Master-Klasse; **Abweichung** = sichtbar oder strukturell anders als im
Master, unten begründet.

| Komponente (Export) | Master-Referenz | Umsetzung in P04-04 | Abdeckung | Abweichung / Ergänzung |
| --- | --- | --- | --- | --- |
| `Button` | `.btn`, `.btn.secondary`, `.btn.small`, `.btn:hover`, `.btn:active`, `.btn[disabled]` | `Button.tsx`, `ui-kit.css` `.btn`/`.secondary`/`.small`/`:disabled`/`:focus-visible`; `busy` setzt `disabled` + `aria-busy` | übernommen, Varianten primär/sekundär/Text/klein | Disabled über Token-Paar (`--fh-soft`/`--fh-on-panel-muted`) statt `opacity:.5`, damit A-11 auch im deaktivierten Zustand messbar bleibt; `busy` und Icon-Slots sind Ergänzungen |
| `IconButton` | `.iconbtn` | `Button.tsx`; quadratische Schaltfläche, Pflicht-`label` als `aria-label`, optional `pressed` | übernommen | 36×36 px (small 30×30), Hintergrund `--fh-action-soft` statt Master-`--row`; `disabled`-Zustand ergänzt |
| `SearchButton` | `.searchbtn`, `kbd` („Suchen Strg K“) | `Button.tsx`; Icon, Label, `kbd` „Strg K“ | übernommen | tokenbasierte Farben (`--fh-action-soft`/`--fh-action-soft-ink`);   deaktivierter Zustand ist im Markup/Showcase vorhanden, aber im ui-kit-CSS nicht gesondert gestaltet (offener Befund N-04, nicht korrigiert) |
| `Field` | `.field`, `.fields`; Labels in Master-Formularen (`label.field`, `strong`) | `Field.tsx`; `<label htmlFor>`, Hinweis, Fehler mit `role="alert"`, `required`-Markierung | übertragen | Hinweis-/Fehlerdarstellung (`.field-hint`, `.field-error`) ist eine P04-04-Ergänzung für definierte Fehlerzustände und Barrierefreiheit; Master nutzt dafür keine eigenen Klassen |
| `TextInput` | `.input`, `::placeholder` | `Field.tsx`; `.input`, `aria-invalid`, `disabled` | übernommen | Ungültig-/Disabled-Zustände über Token-Farben und `aria-invalid` ergänzt |
| `TextArea` | `textarea` (Master-Formular) | `Field.tsx`; `.input.textarea`/`textarea.input`, `aria-invalid`, `disabled` | übernommen | wie `TextInput` |
| `Select` | `select` (Master-Formular) | `Field.tsx`; `.select`, Optionen inkl. `disabled`, `aria-invalid` | übernommen | Fehler-/Disabled-Zustand ergänzt |
| `Switch` | `.setting`, `.switch` (Checkbox), `:checked` | `Field.tsx`; echte Checkbox mit `role="switch"`, Label/`aria-describedby`, `disabled`, `loading` mit `role="status"` | übernommen + Erweiterung | Track/Thumb tokenbasiert (`--fh-soft`/`--fh-action`, `--fh-row-ink-inverse`), 1-px-Rahmen `--fh-action-outline` statt randlos/`#fff`; `loading`/Disabled-Zustände ergänzt |
| `Pill` | `.pill`, `.pill.green` | `Status.tsx`; Töne `ok`/`warn`/`error`/`neutral` | übernommen + Erweiterung | `pill-ok` entspricht `.pill.green`; `warn`/`error`/`neutral` sind aus bestehenden Token-Paaren abgeleitet (Master nennt nur Basis und grün) |
| `StatusChip` | `.module-state`, `.module-state i`, `.module-state.is-active` | `Status.tsx`; fünf Zustände `active`/`inactive`/`simulated`/`loading`/`error`, Rolle `status` beim Laden | übernommen + Erweiterung | Nur `is-active` ist Master-Klasse; weitere Zustände sind gemäß A-02 („simulierte Zustände kennzeichnen“) und P04-04 erforderlich; Farbe nie alleiniges Merkmal (Punkt + Text) |
| `FavoriteButton` | `.favorite-btn`, `aria-pressed`, `aria-label` wechselt | `Status.tsx`; Stern gefüllt/ungefüllt, `disabled`, `size` | übernommen | Disabled-Zustand ergänzt; Icon-Pfade aus dem Master |
| `StatusDot` | `.dot` (grün), `.live-dot` | `Status.tsx`; Töne `ok`/`warn`/`error`/`neutral` mit `aria-hidden` | übertragen | Mehr Töne als Master; Tokenfarben (`--fh-page-green`, `--fh-panel-accent`, `--spice-notification-error`) |
| `Card` | `.card`, `.card-head` | `Card.tsx`; `<section>`/Optionen, Titel-ID, Aktionsbereich | übernommen | `.card-actions` ist eine Ergänzung; im Master-Override sind Karten `box-shadow:none`/`backdrop-filter`; ui-kit nutzt bewusst nur Rand/Fläche (keine Glas-/Unschärfe-Änderung ohne Freigabe A-08) |
| `Metric` | `.metric`, `.metric small/strong/.metric-foot/.symbol`, `.metric.vivid` | `Card.tsx`; `Metric` mit Icon, Detail, `accent` | übernommen + Erweiterung | `vivid`-Vollflächenfarben werden nicht übernommen (keine eigenen Farbwerte); `accent` nutzt `--fh-panel-accent` als Rand/Akzentwert; Schriftgewicht 800/Letter-Spacing -.05em statt 900/-.07em (A-10-Tokenbindung) |
| `ModuleTile` | `.module-tiles`, `.module-tile`, `.tile-top/.module-glyph/.tile-text/.module-name/.tile-end/.tile-meta/.tile-open`, `.as-list .module-tile` | `Card.tsx`; Karten- und Listenlayout (`tile-list`), StatusChip, Favorit, Öffnen | übernommen | Listenklasse heißt `.tile-list` statt `.as-list`; Hover-Schatten/Animation aus dem Master nicht übernommen (Token-only, reduzierte Bewegung); Favorit ist als Button mit `.favorite-btn` eingebaut statt separater Helferfunktion |
| `CategoryButton` | `.category-btn`, `aria-pressed`, `.category-mark`, `.grow`, `.category-count` | `Card.tsx`; Icon, Label, Zähler, aktiv/inaktiv, `disabled` | übernommen | Disabled-Zustand ergänzt (Master hat keine eigene Disabled-Regel) |
| `NoticeBox` | `.notice` (Basis), Master-Aufrufe `notice(...)` | `Feedback.tsx`; Töne `info`/`warn`/`error`/`neutral`, Titel, Aktion, `role="alert"` bei Fehler | übernommen + Erweiterung | Tonvarianten, Aktionsbereich und Rollen sind P04-04-Ergänzungen; Farben/Ränder ausschließlich Tokens |
| `EmptyState` | `.empty`, `.empty h3`, `.empty-action` | `Feedback.tsx`; Titel, Beschreibung, optionales Icon/Aktion | übernommen | `.empty-icon` ergänzt; Aktionsabstand kompakter |
| `Toast` | `.toast`, `hidden`-Logik, 3,2-s-Anzeigedauer, Position unten rechts | `Feedback.tsx`; `role="status"`, Timer 3,2 s, Schließen-Schaltfläche, in Showcase statisch eingebettet | übernommen + Erweiterung | `.toast-close` ist eine Ergänzung (Tastatur-Schließen); `view-in`-Animation nicht neu eingeführt (A-08/Animationsverbot ohne Freigabe); Schatten per Token-`color-mix` |
| `RetryAction` | `.btn.secondary.small` | `Feedback.tsx`; `Button` mit Label „Erneut versuchen“ | übernommen | keine eigene Master-Klasse |
| `Dialog` | `<dialog class="dialog">`, `.card-head`, `.iconbtn`-Schließen, `.dialog::backdrop` | `Overlay.tsx`; `<dialog open>`, `aria-modal`, `aria-labelledby`, Fokusfalle, Escape, Fokus-Rückgabe, Footer | übernommen + Erweiterung | `.dialog-body`/`.dialog-footer`/`.dialog-close` ergänzt; manuelle Fokusfalle zusätzlich zur nativen `<dialog>`-Unterstützung (auch für jsdom); `dialog-in`-Animation nicht eingeführt; Breite 560 px/Radiant 24 px wie Master |
| `Flyout` | `<section class="flyout" aria-hidden inert aria-labelledby>`, `.flyout-head`, `.flyout-grid`, `.flyout-link`, `.flyout-icon`, `.flyout-trail` | `Overlay.tsx`; `open`-Klasse, `role="dialog"`, Escape, Pfeiltasten/Home/End, `inert`/`aria-hidden` geschlossen | übernommen + Erweiterung | Breite 720 px statt 820 px; tokenbasierte Hintergründe; Hover-Transform der Links nicht eingeführt; `open`-Transition .36 s wie Master, bei reduzierter Bewegung deaktiviert |
| `DataTable` | `.tablewrap`, `.table`, `th`, `td`, `td:first-child/last-child` | `DataDisplay.tsx`; Caption, `aria-sort`, Zeilen, Leerzustand über `EmptyState` | übernommen + Erweiterung | Caption/`aria-sort`/Leerzustand sind Barrierefreiheits-/P04-04-Ergänzungen; `td` ohne `white-space:nowrap` für Umbruch bei schmalen Ansichten; `onRowClick` ist nicht tastaturfokussierbar (offener Befund N-05) |
| `List` | `.list`, `.line` | `DataDisplay.tsx`; `role="list"` mit optionalem Label | übernommen | ARIA-Rolle ergänzt |
| `ListRow` | `.line`, `.line-icon`, `.line-tail`, `.grow strong/small` | `DataDisplay.tsx`; Icon, Titel, Detail, Trailing, Aktion | übernommen | Aktion optional |
| `ViewToggle` | `.view-toggle`, Buttons mit `aria-label` „Kartenansicht“/„Listenansicht“ und `aria-pressed` | `DataDisplay.tsx`; `role="group"`, Pfeiltasten wechseln und fokussieren | übernommen + Erweiterung | Pfeiltastennavigation und `role="group"` ergänzt |
| `Tabs` | `.tabs`, `.tab`, `.tab.active`, `.admin-nav` (Navigation) | `DataDisplay.tsx`; segmentiert (`role="tablist"`, `role="tab"`, `aria-selected`, Roving-`tabIndex`) und Navigation (`aria-current="page"`) | übernommen + Erweiterung | Tastatur/Pfeiltasten/Home/End und ARIA-Zustände ergänzt; deaktivierte Register werden übersprungen |
| `FileUpload` | `.bp-file-button` (Label mit verstecktem `input[type=file]`, `accept` png/jpeg/webp/gif, Fokus über `:focus-within .btn`) | `DataDisplay.tsx` + `ui-kit.css`; Label, versteckter nativer Input, `accept`, Hinweis, Fehler (`role="alert"`), `disabled` | übertragen | Klassennamen `.file-upload-*` statt `.bp-file-button`; Fehler-/Hinweis-/Disabled-Zustände und `aria-describedby`/`aria-invalid` ergänzt; kein Upload, nur lokale Dateiauswahl |
| `Icon` | `uiIcon(...)`/`UI_ICONS`-SVG-Pfade, `aria-hidden`, `focusable="false"` | `Icon.tsx`; 20 typisierte Pfade (u. a. Stern, Funkeln, Diamant, Kreis, Ziel, Haken, Schließen, Suche, Pfeile, Plus, Zahnrad, Raster, Liste, Flagge) | übernommen (Teilsatz der Master-Icons) | Nur die für P04-04 nötigen Pfade; Pfade aus `currentColor`, keine eigenen Farben |
| Kompatibilität: `StatusPill`, `ErrorNotice`, `InfoNotice`, `UnknownValue` | Phase-03-APIs, ursprünglich `components/ui.tsx` | `ui.tsx` exportiert aus `ui-kit`; `StatusPill` = `Pill`; `ErrorNotice`/`InfoNotice` nutzen `.notice` | übernommen | Keine Verhaltensänderung der bestehenden Seiten beabsichtigt; Tests 91/91 unverändert grün |

## 2. Klassen- und Token-Abgleich (statisch)

- `ui-kit.css` enthält **24 verwendete Design-Token-Variablen**, **0
  Farbwerte** (Hex/RGB/HSL) und **0 externe Ressourcen** (COMP-STAT-04).
- **58 Klassen** aus `ui-kit.css` kommen auch im Master vor (u. a. `.btn`,
  `.iconbtn`, `.searchbtn`, `.field`, `.input`, `.switch`, `.pill`,
  `.module-state`, `.favorite-btn`, `.card`, `.metric`, `.module-tile`,
  `.category-btn`, `.tabs`, `.tab`, `.flyout`, `.dialog`, `.toast`, `.notice`,
  `.empty`, `.table`, `.line`, `.view-toggle`, `.admin-nav`).
- **18 Hilfsklassen** sind P04-04-Ergänzungen: `card-actions`,
  `dialog-body`, `dialog-close`, `dialog-footer`, `empty-icon`, `eyebrow`,
  `field-error`, `field-hint`, `file-field`, `file-upload-input`,
  `file-upload-label`, `flyout-close`, `flyout-label`, `metric-accent`,
  `setting-label`, `setting-text`, `tile-list`, `toast-close` (dazu
  `status-chip-*`, `ui-dot-*`, `showcase-*` für Zustände/Showcase).
- **23 Master-nahe Pflichtklassen** sind in COMP-STAT-07 abgedeckt
  (23 geforderte Klassen, 0 fehlend).

## 3. Bewusste Abgrenzungen (nicht P04-04)

Nicht umgesetzt und nicht als Abdeckung beansprucht: Rahmen/Kopfleiste/
Navigation/Suche/Brotkrume/Footer (P04-06), vollständige Modul-/Detailansichten
(P04-07), Editoren/Studios/Halo/Accounts/System (P04-08), StarryNight-Himmel,
Sternschnuppen und Seitenanimationen (P04-05, A-08), globale responsive Matrix
R-01..R-06 (P04-09) sowie visueller Pixelvergleich VIS-01..VIS-08 (P04-11).
Diese Punkte bleiben in [FHCC-5.0-PRUEFPLAN.md](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md)
und [FHCC-5.0-OFFENE-PUNKTE.md](../../docs/FHCC-5.0-OFFENE-PUNKTE.md) offen.

## 4. Offene Abweichungen (nicht eigenmächtig korrigiert)

- **Fokus:** Master nutzt überwiegend `2px` Outline/Offset 3 px; ui-kit nutzt
  einheitlich `3px solid var(--fh-action-outline)`/Offset 2 px. Im P04-04 nicht
  geändert; Abweichung ist im Prüfbericht N-01 und im Prüfplan ACC-01 vermerkt.
- **Disabled:** Token-Paar statt `opacity:.5`; bewusste A-11-Entscheidung.
- **Animationen:** keine neuen Master-Animationen (`view-in`, `dialog-in`,
  Link-Hover-Transformation) übernommen; keine eigenmächtige Animationsänderung.
- **Klassennamen:** `tile-list`, `file-upload-*`, `pill-ok`, `status-chip-*`
  und Hilfsklassen weichen vom Master ab; Struktur/Funktion ist oben je
  Komponente zugeordnet.
- **Nicht per Pixel geprüft:** Die Aussagen beruhen auf Quellvergleich,
  Tokenbindung und Komponenten-Showcase; ein visueller Zustandsvergleich gegen
  Master-Aufnahmen bleibt VIS-06/VIS-08.
