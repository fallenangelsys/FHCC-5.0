# P04-04 – Abdeckung und Abweichungsmatrix gegenüber dem Design-Master

Stand: 20.12.2026 · Referenz: unveränderter Design-Master
`design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html`
(SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes; mit COMP-STAT-01 und `sha256sum` geprüft). Grundlage:
Quellvergleich der CSS-Kaskade und Markup-Bausteine des Masters mit
`apps/desktop/src/components/ui-kit/` und
`apps/desktop/src/pages/ComponentsPage.tsx`, Browser-Nachweise
([komponenten-checks.json](komponenten-checks.json), 19/19) und
[Kontrastrohdaten](P04-04-kontrastmessungen.json).

**Art des Nachweises:** strukturelle, tokenbasierte und gerenderte Abdeckung
(Klassen, Markup, Tokens, ARIA, Tastatur, Kontrast an 1.512 Positionen inkl.
Zuständen). Ein Pixelvergleich auf App-Ebene (VIS-01/VIS-03/VIS-06/VIS-08)
steht aus; die Showcase ist keine Nachbildung einer Master-Seite.

**Korrektur zur Dialog-Radius-Kaskade:** Im Master steht zunächst
`.dialog { border-radius: 22px }`; die spätere Regel
`.dialog { background: var(--panel2); border-radius: 24px }` überschreibt
diesen Wert. Der finale Master-Radius ist daher **24 px**. Die frühere
Behauptung „22 px wie Master“ war falsch; die Bibliothek verwendet 24 px.

## 1. Vollständige Abweichungsmatrix je Komponente

Legende: **konform** = sichtbare/strukturelle Master-Vorgabe übernommen;
**angepasst** = in diesem Nachbesserungslauf an den Master angeglichen;
**Erweiterung** = P04-04-Zusatz für Zustände/ARIA/Tastatur ohne Konflikt zur
Master-Optik; **Owner-Entscheidung** = bewusst nicht eigenmächtig geändert, mit
Begründung/Vergleichsaufnahme in
[P04-04-OWNER-ENTSCHEIDUNGEN.md](P04-04-OWNER-ENTSCHEIDUNGEN.md); die
verbleibenden Punkte wurden am 20.12.2026 verbindlich als **Option A**
bestätigt.

| Komponente (Export) | Master-Referenz | Umsetzung P04-04 | Status / Abweichung |
| --- | --- | --- | --- |
| `Button` | `.btn`, `.btn.secondary`, `.btn.small`, `.btn:not(.secondary):hover`, `.btn:active` (`scale(.97)`, `--fh-action-pressed`), `.btn[disabled]` | `Button.tsx`/`ui-kit.css`; Hover `--spice-button-active`, Aktiv `scale(.97)` + `--fh-action-pressed`/`--fh-action-pressed-ink`, Text-Button, Busy/Disabled, `ref` | angepasst (Hover/Aktiv/Pressed-Token); **Owner-Entscheidung:** Disabled `opacity:1` mit Token-Paar statt `.5` |
| `IconButton` | `.iconbtn`, `.iconbtn:active` | 36×36 (small 30×30), `--fh-action-soft`/`-ink`, Hover/Aktiv Tokens, Disabled Token-Paar, Pflicht-`label` | angepasst; **Owner-Entscheidung:** Disabled-Opacity wie Button |
| `SearchButton` | `.searchbtn`, `kbd` | Icon, Label, `kbd` „Strg K“; deaktivierte Optik mit `--fh-soft`/`--fh-on-panel-muted`, `kbd`-Anpassung, `cursor:not-allowed` | angepasst (N-04 behoben); **Owner-Entscheidung:** Disabled-Opacity wie Button |
| `Field` / `TextInput` / `TextArea` / `Select` | `.field`, `.input`, Formularfelder; Placeholder/Fokus | Label/Hinweis/Fehler (`role="alert"`), `aria-invalid`, Disabled Token-Paar, native Selects/Inputs | konform + Erweiterung (Hinweis-/Fehlerdarstellung, ARIA); Fokusmaß siehe unten |
| `Switch` | `.switch`, `.switch:checked`, `.switch:checked:after` (`--fh-action-ink`), `.switch:not(:checked)` | echte Checkbox `role="switch"`; Track/Thumb exakt mit Master-Token (`--fh-action`/`--fh-action-ink`), 45×25, Thumb 19 px, Übergänge `.22s` | **angepasst (BEO-01):** Thumb nutzt jetzt Master-final `--fh-action-ink` statt `--fh-row-ink-inverse`; Track/Thumb in Master/Bibliothek identisch; Disabled/Zusatz `opacity:1` (Owner-Entscheidung) |
| `Pill` | `.pill`, `.pill.green` | Töne ok/warn/error/neutral; ok entspricht grün | konform + Erweiterung (weitere Töne aus Token-Paaren) |
| `StatusChip` | `.module-state`, `.module-state.is-active` | fünf Zustände inkl. loading/error, Punkt + Text | konform + Erweiterung |
| `FavoriteButton` | `.favorite-btn`, `aria-pressed`, `aria-label` | Stern gefüllt/ungefüllt, Disabled, Größe | konform; Fokusmaß/Disabled-Opacity Owner-Entscheidung |
| `StatusDot` | `.dot`, `.live-dot` | vier Töne, `aria-hidden` | Erweiterung (mehr Töne, Tokenfarben) |
| `Card` | `.card` (`--radius` = 22 px, Padding 24 px), `.card h2` (21 px, -0,035em), `.card-head`, box-shadow/backdrop none | `<section>`/Optionen, Titel-ID, Aktionsbereich; Radius 22 px, Padding 24 px, Überschrift 21 px | **angepasst:** Radius 18→22 px, Padding 22→24 px, Überschrift 19→21 px; konform |
| `Metric` | `.metric` (Radius 20 px, min-height 142 px, Padding 21/22), `.metric strong` (900, -0,07em), `.metric small/.metric-foot` (opacity 1, muted), `.metric .symbol` (12/12 px, `--fh-soft`/`--fh-action-soft-ink`) | Icon/Detail/Akzent; min-height 142 px, 900/-0,07em, Symbol 12/12 px, Tokens; `vivid`-Vollflächen nicht übernommen | **angepasst:** min-height 132→142 px, Schrift 800/-0,05→900/-0,07em, Symbolposition; Abweichung: `vivid`-Vollflächen entfallen (keine eigenen Farbwerte/Tokenbindung) |
| `ModuleTile` | `.module-tile` (Padding 17 px, Radius 19 px, min-height 180 px, Hover `translateY(-3px)`/Schatten), `.as-list .module-tile` | Karten-/Listenlayout (`tile-list`), Padding 17 px, Radius 19 px, Hover-Transform/Schatten, Status/Favorit/Öffnen | **angepasst:** Padding 19→17 px, Hover-Transform/Schatten ergänzt; Listenklasse `.tile-list` statt `.as-list` (funktional gleich) |
| `CategoryButton` | `.category-btn`, `aria-pressed`, `.category-mark`, `.category-count` | Icon/Label/Zähler, aktiv/inaktiv, disabled | konform + Erweiterung (Disabled: transparenter/umgebender Token-Hintergrund, `--fh-on-panel-muted`, `opacity: 1`); Fokusmaß Owner-Entscheidung |
| `NoticeBox` | `.notice` | info/warn/error/neutral, Titel/Aktion, Rollen | konform + Erweiterung (Töne/Aktion/Rollen) |
| `EmptyState` | `.empty`, `.empty h3`, `.empty-action` | Titel/Beschreibung/Icon/Aktion | konform + Erweiterung (Icon, kompakter Abstand) |
| `Toast` | `.toast` (Position unten rechts, 3,2 s), `.toast:not([hidden])` (`view-in .26s`) | `role="status"`, Timer 3,2 s, Schließen-Button, `view-in .26s`, Token-Schatten | **angepasst:** `view-in` ergänzt; Abweichung: `.toast-close` als Tastatur-Ergänzung; Schatten per Token-`color-mix` |
| `RetryAction` | `.btn.secondary.small` | Button „Erneut versuchen“ | konform |
| `Dialog` | `<dialog class="dialog">` (final Radius 24 px, Padding 24 px, Breite 560 px), `.dialog[open]`/`::backdrop` (`dialog-in .26s`/`veil-in .35s`, Backdrop 14 px Blur), `.card-head`, `.iconbtn` | natives `<dialog>` mit `showModal()`/`:modal`, Radius 24 px, Backdrop 14 px Blur, `dialog-in`/`veil-in`, Fokusfalle/Escape/Rückgabe/Rerender-Stabil, `aria-modal`/`aria-labelledby`, `.dialog-body/.dialog-footer/.dialog-close` | **angepasst:** Radius 22→24 px (Kaskadenkorrektur), Eingangsanimationen ergänzt, echte Modalität; **Owner-Entscheidung:** sofortiges Schließen ohne `dialog-out`/`veil-out` |
| `Flyout` | `.flyout` (820 px, Padding 27 30 28, Radius 29 px, `backdrop-filter:none` in Token-Kaskade, Transition `.36s`), `.flyout-grid`, `.flyout-link` (Hover-Transform -2 px), `.flyout-icon/.flyout-trail` | Breite 820 px, Padding 27 30 28, Radius 29 px, Transition `.36s`, Link-Hover-Transform, `inert`/`aria-hidden`/unsichtbar geschlossen, Initialfokus/Kontextbindung/Rückgabe | **angepasst:** Breite 720→820 px, Radius/Padding/Backdrop, Link-Hover-Transform; konform |
| `DataTable` | `.tablewrap`, `.table` (border-spacing 0 6px), `th`, `td`, `td:first-child/last-child` | Caption, `aria-sort`, echte Zeilenaktion je Zeile, Interaktiv-Guard, Leerzustand; `td` ohne `nowrap` für Umbruch | konform + Erweiterung (Caption/`aria-sort`/Aktion/Leerzustand); `white-space:normal` bewusste Umbruch-Erweiterung |
| `List` | `.list` | native `<ul>` mit optionalem `aria-label` | **angepasst:** native Liste statt `role="list"`-Ersatz (REV-15); konform |
| `ListRow` | `.line`, `.line-icon`, `.line-tail`, `.grow strong/small` | native `<li>`, Icon/Titel/Detail/Trailing/Aktion | **angepasst:** `<li>` statt `<div>`; konform |
| `ViewToggle` | `.view-toggle`, Buttons mit `aria-label`/`aria-pressed` | `role="group"`, Pfeiltasten wechseln und fokussieren | konform + Erweiterung (Pfeiltasten/Group) |
| `Tabs` | `.tabs`, `.tab`, `.tab.active`, `.admin-nav` | segmentiert (`tablist`/`tab`/`selected`, manuelle Aktivierung, echte `tabpanel` mit `aria-controls`/`aria-labelledby`) und Navigation (`aria-current`) | **angepasst:** manuelle Aktivierung + echte Panels/ARIA (REV-06/07); konform; Disabled: umgebender/transparenter Hintergrund, `--fh-on-panel-muted`, `opacity: 1` |
| `FileUpload` | `.bp-file-button` (Label + verstecktes `input[type=file]`, `accept` png/jpeg/webp/gif, `:focus-within .btn`) | Label/Input/`accept`/Hinweis/Fehler/Disabled, Klassen `.file-upload-*`, Fokusrahmen `:focus-within .btn` | konform + Erweiterung (Fehler/Disabled/ARIA); Fokusmaß Owner-Entscheidung |
| `Icon` | `uiIcon`/`UI_ICONS`, `aria-hidden`, `focusable="false"` | 20 typisierte Pfade, `currentColor` | konform (Teilsatz der für P04-04 nötigen Pfade); Abweichung: nicht alle 36 Master-Icons übernommen |

## 2. Globale Abweichungen (vom Owner am 20.12.2026 als Option A bestätigt)

1. **Fokusmaß – Option A (verbindlich):** Bibliothek einheitlich 3 px /
   Offset 2 px; Master generisch 3 px / Offset 3 px, für Kategorie/Favorit/
   Tile/Modulname/ViewToggle/Schalter/Dialog-Schließen 2 px / Offset 3 px.
   Vergleichsaufnahmen:
   `reports/screenshots/komponenten-owner-vergleich/master-fokus.png` und
   `bibliothek-fokus.png`; Begründung: einheitliche kräftige
   Barrierefreiheits-Kennzeichnung.
2. **Disabled-Opacity – Option A (verbindlich):** Bibliothek mit
   tokenbasierten Disabled-Farben und `opacity:1`; Master
   `.btn[disabled] { opacity:.5 }`. Button, Icon, Suche und Schalter nutzen
   `--fh-soft`/`--fh-on-panel-muted`; Tabs und Kategorien behalten ihren
   transparenten bzw. umgebenden Token-Hintergrund mit `--fh-on-panel-muted`
   und `opacity: 1`. Vergleich: `master-deaktiviert.png` /
   `bibliothek-deaktiviert.png`; Begründung: messbarer Kontrast im
   deaktivierten Zustand.
3. **Dialog-Schließphase – Option A (verbindlich):** Master
   `dialog-out`/`veil-out` mit `closing`-Klasse; Bibliothek schließt sofort
   (Fokus-Rückgabe und Unsichtbarkeit unmittelbar). Vergleichsbezug:
   `dialog-base.png` und Master-Referenz
   `reports/screenshots/design-master/11-suche-dialog-base-1440x900.png`.

**Nicht offen, sondern gelöst:** BEO-01 – Option A bestätigt (Schalter-Thumb
nutzt Master-Token `--fh-action-ink`; Master und Bibliothek identisch,
Kontrast 6,54:1–14,37:1); REV-14 (`html[data-motion="off"]` deaktiviert alle
Übergänge/Animationen und Hover-/Aktiv-Transformationen inkl. Dialog,
`::backdrop`, Toast, Schalter).

## 3. Klassen- und Token-Abgleich (statisch)

- `ui-kit.css` enthält ausschließlich Design-Token-Variablen, **0 Farbwerte**
  (Hex/RGB/HSL) und **0 externe Ressourcen** (COMP-STAT-04).
- **23 Master-nahe Pflichtklassen** sind in COMP-STAT-07 abgedeckt
  (23 gefordert, 0 fehlend), u. a. `.btn`, `.iconbtn`, `.searchbtn`, `.field`,
  `.input`, `.switch`, `.pill`, `.module-state`, `.favorite-btn`, `.card`,
  `.metric`, `.module-tile`, `.category-btn`, `.tabs`, `.tab`, `.flyout`,
  `.dialog`, `.toast`, `.notice`, `.empty`, `.table`, `.line`, `.view-toggle`.
- Hilfsklassen sind P04-04-Ergänzungen ohne eigene Master-Entsprechung:
  `card-actions`, `dialog-body`, `dialog-close`, `dialog-footer`, `empty-icon`,
  `eyebrow`, `field-error`, `field-hint`, `file-field`, `file-upload-input`,
  `file-upload-label`, `flyout-close`, `flyout-label`, `metric-accent`,
  `setting-label`, `setting-text`, `tile-list`, `toast-close` sowie
  `status-chip-*`, `ui-dot-*`, `showcase-*` und `tabpanel`.

## 4. Bewusste Abgrenzungen (nicht P04-04)

Nicht umgesetzt und nicht als Abdeckung beansprucht: Rahmen/Kopfleiste/
Navigation/Suche/Brotkrume/Footer (P04-06), vollständige Modul-/Detailansichten
(P04-07), Editoren/Studios/Halo/Accounts/System (P04-08), StarryNight-Himmel/
Sternschnuppen/Seitenanimationen (P04-05, A-08), globale responsive Matrix
R-01..R-06 (P04-09) sowie visueller Pixelvergleich VIS-01..VIS-08 (P04-11).
Diese Punkte bleiben in
[FHCC-5.0-PRUEFPLAN.md](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) und
[FHCC-5.0-OFFENE-PUNKTE.md](../../docs/FHCC-5.0-OFFENE-PUNKTE.md) offen.
