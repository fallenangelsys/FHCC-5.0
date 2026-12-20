# P04-04 – Abweichungen zur Owner-Entscheidung

Stand: 20.12.2026 · **Alle vier Punkte am 20.12.2026 durch den Owner
verbindlich als Option A bestätigt** · Referenz: unveränderter Design-Master
`design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html`
(SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes; unverändert). Es wurden **keine** Token- oder
Master-Änderungen vorgenommen. Die vollständige Abweichungsmatrix steht in
[P04-04-MASTER-ABDECKUNG.md](P04-04-MASTER-ABDECKUNG.md).

Die Vergleichsaufnahmen liegen unter
`reports/screenshots/komponenten-owner-vergleich/` mit
[`manifest.json`](../screenshots/komponenten-owner-vergleich/manifest.json)
(Hashes, Größen, gemessene `getComputedStyle`-Werte). Aufgenommen mit Chrome
Headless/CDP, statische Zustände mit deaktivierten Übergängen/Animationen;
Fokus wurde für die Aufnahme forciert, Deaktiviert gesetzt, Schalter auf „ein“
gestellt. Der Master wurde dafür nicht verändert.

## 1. Fokusrahmen

| | Master | Komponentenbibliothek |
| --- | --- | --- |
| Regel | Generische Buttons/Eingaben: `outline: 3px solid` / Offset `3px`; spätere Master-Regeln für Kategorie-, Favoriten-, Tile-Open-, Modulname-, ViewToggle-, Schalter- und Dialog-Schließen-Elemente: `2px solid var(--fh-action-outline)` / Offset `3px` | Einheitlich `.btn`, `.iconbtn`, `.searchbtn`, `.tab`, `.category-btn`, `.favorite-btn`, `.view-toggle button`, `.tile-open`, `.module-name`, `.switch`, `.toast-close`, `.flyout-link`, `.input`, `.select`, `textarea`: `3px solid var(--fh-action-outline)` / Offset `2px` |
| Gemessen | `master-fokus.png`: `outlineWidth: 3px`, `outlineOffset: 3px`, Farbe `rgb(133,145,158)` | `bibliothek-fokus.png`: `outlineWidth: 3px`, `outlineOffset: 2px`, Farbe `rgb(133,145,158)` |

**Vergleichsaufnahmen:** [`master-fokus.png`](../screenshots/komponenten-owner-vergleich/master-fokus.png)
↔ [`bibliothek-fokus.png`](../screenshots/komponenten-owner-vergleich/bibliothek-fokus.png).

**Begründung der Abweichung:** Einheitlich kräftige, tokenbasierte und
konsistente Fokuskennzeichnung über alle Bedienelemente (Barrierefreiheit,
ACC-01). Der Unterschied betrifft 1 px Outline-Breite bei einigen
Master-Bedienelementen bzw. 1 px Offset beim generischen Button; Farbe und
Token sind identisch.

**Optionen zur Owner-Entscheidung:**

- **A (empfohlen, aktueller Stand):** Einheitlich 3 px / Offset 2 px beibehalten.
- **B:** Exakt je Komponente an den Master angleichen (generischer Button
  3 px/3 px, übrige genannte Elemente 2 px/3 px); erfordert Aufsplitten der
  gemeinsamen Fokusregel.
- **C:** Anderer Kompromiss (z. B. 3 px/3 px einheitlich); nur nach
  ausdrücklicher Owner-Vorgabe.

## 2. Deaktivierte Schaltflächen

| | Master | Komponentenbibliothek |
| --- | --- | --- |
| Regel | `.btn[disabled] { opacity: .5; cursor: not-allowed }` | `.btn:disabled, .btn.is-disabled` nutzt Token-Paar `background: var(--fh-soft)`, `color: var(--fh-on-panel-muted)`, `border-color: var(--fh-border)`, `opacity: 1`, `cursor: not-allowed`; ebenso Icon-, Such- und Schalter-Disabled. `.tab:disabled` und `.category-btn:disabled` behalten ihren transparenten bzw. umgebenden Token-Hintergrund und setzen `color: var(--fh-on-panel-muted)`, `cursor: not-allowed` und `opacity: 1` |
| Gemessen | `master-deaktiviert.png`: `opacity: 0.5`, `cursor: not-allowed` | `bibliothek-deaktiviert.png`: `opacity: 1`, `cursor: not-allowed` |

**Vergleichsaufnahmen:** [`master-deaktiviert.png`](../screenshots/komponenten-owner-vergleich/master-deaktiviert.png)
↔ [`bibliothek-deaktiviert.png`](../screenshots/komponenten-owner-vergleich/bibliothek-deaktiviert.png).

**Präzisierung (20.12.2026):** Die frühere Beschreibung fasste Tab- und
Kategorie-Disabled zu eng mit `--fh-soft` zusammen. Tatsächlich behalten
`.tab:disabled` und `.category-btn:disabled` ihren transparenten bzw.
umgebenden Token-Hintergrund; Textfarbe ist `--fh-on-panel-muted`, die
Deckkraft bleibt `opacity: 1`. Die Kontrastmessung besteht auch für diese
Positionen. Button, Icon, Suche und Schalter nutzen weiterhin das Token-Paar
`--fh-soft`/`--fh-on-panel-muted` mit `opacity: 1`.

**Begründung der Abweichung:** Die Bibliothek hält den Textkontrast auch im
deaktivierten Zustand messbar und A-11-konform; `opacity: .5` würde die
effektiven Farbkontraste der Disabled-Positionen absenken (WCAG nimmt
deaktivierte Bedienelemente aus, die P04-04-Prüfung misst sie dennoch mit).
Keine Token-Änderung.

**Optionen zur Owner-Entscheidung:**

- **A (empfohlen, aktueller Stand):** Tokenbasierte Disabled-Farben mit
  `opacity: 1` beibehalten; alle Disabled-Positionen bestehen die
  Kontrastmessung.
- **B:** Master-`opacity: .5` übernehmen; die Disabled-Kontrastwerte müssten
  neu bewertet und die Prüferwartung angepasst werden.
- **C:** Neues/geändertes Disabled-Tokenpaar; nur mit gesonderter
  Token-Autorisierung (nicht umgesetzt).

**BEO-01 (Schalter):** Hier ist **keine** Abweichung mehr offen. Der Thumb
nutzt das Master-finale Token `--fh-action-ink`; Track/Thumb sind in Master
und Bibliothek identisch (`rgb(133,145,158)` / `rgb(0,0,0)` in Base;
Vergleich `master-schalter.png` / `bibliothek-schalter.png`). Der
Nicht-Text-Kontrast Thumb/Track liegt in allen sieben Themes zwischen
6,54:1 und 14,37:1 (ein) bzw. 8,00:1 und 11,06:1 (aus) und damit über 3:1.
Falls der Owner eine andere Schalteroptik wünscht (z. B. heller Thumb im
ausgeschalteten Zustand), wäre dafür eine gesonderte Token-/Gestaltungsfreigabe
erforderlich; die aktuelle Lösung benötigt sie nicht.

## 3. Schließanimation des Dialogs

| | Master | Komponentenbibliothek |
| --- | --- | --- |
| Regel | `.dialog[open]`/`::backdrop`: `dialog-in .26s`/`veil-in .35s`; beim Schließen `.dialog.closing`: `dialog-out .18s`/`veil-out .18s` | Eingangsanimationen `dialog-in .26s`/`veil-in .35s` und Toast `view-in .26s` übernommen; Schließen erfolgt sofort ohne `closing`-Animationsphase |
| Aufnahme | statische Endzustände: `reports/screenshots/design-master/11-suche-dialog-base-1440x900.png`, `12-flyout-serververwaltung-base-1440x900.png` | `dialog-base.png`, `flyout-base.png`; geschlossene Overlays unsichtbar (COMP-BR-10) |

**Begründung der Abweichung (technisch/Barrierefreiheit):** Sofortiges
Schließen stellt Fokus-Rückgabe, Hintergrundfreigabe und die Anforderung
„geschlossene Overlays nicht teilweise sichtbar“ unmittelbar her und hält
Screenshot- und Zustandsprüfungen deterministisch. Eine verzögerte
Schließphase würde eine zusätzliche Übergangslogik mit Timer und
Fokus-Rückgabe nach Animationsende erfordern; sie wurde ohne Owner-Entscheidung
nicht eingeführt.

**Optionen zur Owner-Entscheidung:**

- **A (empfohlen, aktueller Stand):** Sofortiges Schließen beibehalten.
- **B:** Master-Schließanimation `dialog-out`/`veil-out` mit verzögertem
  Unmount/Fokus-Rückgabe nachrüsten (nur bei `data-motion` nicht `off` und
  ohne `prefers-reduced-motion`).

## 4. Entscheidungsvorlage

| Punkt | Option A | Option B | Option C | Entscheidung |
| --- | --- | --- | --- | --- |
| Fokusrahmen | 3 px / 2 px einheitlich (empfohlen) | Master je Komponente | anderes einheitliches Maß | **entschieden am 20.12.2026: Option A (verbindlich)** |
| Disabled | Tokenbasierte Farben, opacity 1 (empfohlen) | Master opacity .5 | neues Token (gesondert) | **entschieden am 20.12.2026: Option A (verbindlich)** |
| Dialog-Schließen | sofort (empfohlen) | Master-Schließanimation | – | **entschieden am 20.12.2026: Option A (verbindlich)** |
| BEO-01 | Master-Token `--fh-action-ink` (empfohlen, bereits umgesetzt) | andere Schalteroptik mit Token-Freigabe | – | **entschieden am 20.12.2026: Option A (verbindlich)** |

**Entscheidung vom 20.12.2026 (verbindlich):** Der Owner hat alle vier Punkte
ausdrücklich als **Option A** bestätigt. Der aktuelle Stand bleibt damit
unverändert gültig: Fokusrahmen 3 px/Offset 2 px, tokenbasierte Disabled-Farben
mit `opacity: 1` (Tabs/Kategorien: umgebender bzw. transparenter Hintergrund,
`--fh-on-panel-muted`), sofortiges Schließen des Dialogs, Schalter mit
Master-Token `--fh-action-ink`. Es sind keine Token- oder Master-Änderungen
erforderlich. Die Vergleichsaufnahmen bleiben Bestandteil des Nachweises. Die
unabhängige Gegenprüfung ist abgeschlossen (technisch bestätigt, redaktionelle
Auflagen umgesetzt; [Abnahmebericht](P04-04-ABNAHMEBERICHT.md),
[Abnahmevorlage](P04-04-ABNAHMEVORLAGE.md)); die Owner-Abnahme der Komponenten
steht aus.
