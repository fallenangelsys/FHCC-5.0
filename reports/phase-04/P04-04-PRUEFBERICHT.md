# FHCC 5.0 – Prüfbericht P04-04 Komponentenbibliothek

Stand: 20.12.2026 · Phase 04 · **P04-04 nachgebessert; Owner-Entscheidungen
verbindlich als Option A bestätigt; unabhängige Gegenprüfung abgeschlossen
(technisch bestätigt); redaktionelle Auflagen umgesetzt; Abnahmevorlage
erstellt** · **Owner-Abnahme am 20.12.2026 erteilt (Grundlage `d1dd798`);
PR #24 gemergt (Merge-Commit `10b7990`)** · **P04-05 und alle nachfolgenden
Arbeitspakete gesperrt**

Bezug: [Phase-04-Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md) §3.5/§4,
[Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) (VIS-01, VIS-02, VIS-06,
F-17, F-18, F-19, ACC-01, ACC-04, ACC-05, ACC-06, ACC-07, ACC-09, ACC-12),
[Komponentenmatrix](KOMPONENTENMATRIX.md),
[komponenten-checks.json](komponenten-checks.json),
[Kontrastrohdaten](P04-04-kontrastmessungen.json),
[Reproduzierbarkeit](P04-04-screenshot-repro.json),
[Master-Abdeckung](P04-04-MASTER-ABDECKUNG.md),
[Owner-Entscheidungen](P04-04-OWNER-ENTSCHEIDUNGEN.md),
[Abnahmebericht](P04-04-ABNAHMEBERICHT.md),
[Owner-Abnahme](P04-04-OWNER-ABNAHME.md) und
[Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md).

## 1. Grundlage und Umfang der Nachbesserung

Grundlage ist die unabhängige Kontrolle zu Draft-PR #24 auf dem Stand
`ffe87d018169a77cc36084d7c16c4ff2237134e5` (Basis `main` = `c2ea925`).
Autorisiert und umgesetzt wurden ausschließlich die Nachbesserungen innerhalb
P04-04 auf dem vorhandenen Branch `feat/phase-04-p04-04-komponentenbibliothek`:

- funktionale Korrekturen N-04, N-05, REV-01 bis REV-07 und REV-15,
- Kontrastprüfung REV-08 bis REV-10 und N-06,
- Screenshot-/Prüfqualität REV-11, REV-12 und N-07,
- Master-Abgleich REV-13 und Bewegung REV-14,
- Bewertung BEO-01,
- vollständige Nachweise und erneute Prüfläufe.

Nicht geändert: Design-Master (SHA-256
`44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes), Token-Werte, bestehende P04-03-Funktionalität,
CI-Workflows, Build-/Lock-Dateien, `packages/`, `apps/engine/`,
`apps/desktop/src-tauri/`, übrige Seiten. Keine Datenbankmigration, keine
produktiven Discord-Aktionen, kein P04-05+.

## 2. Funktionale Nachbesserungen

| Befund | Umsetzung | Nachweis |
| --- | --- | --- |
| REV-01 | `Dialog` nutzt natives `<dialog>` mit `showModal()`; kein statisches `open`-Attribut mehr; Fallback nur für Umgebungen ohne `showModal` (jsdom). Hintergrundsperre, Top-Layer, Backdrop und `:modal` sind aktiv. | `Overlay.tsx`; Browser COMP-BR-04 (`modal`, `ariaModal`, `backgroundNotFocusable`, `backgroundBlocked`); Vitest Test 10 |
| REV-02 | Dialog-Effekt hängt nur von `open` ab; Callback-/Ref-Änderungen bei Eltern-Rerender lösen keinen Neu-Fokus aus. | `Overlay.tsx`; Browser COMP-BR-04 `rerenderFocus` (Fokus bleibt auf `sc-dialog-input`); Vitest Test 10 |
| REV-03 | Flyout-Tastatursteuerung liegt am Flyout-Panel statt global am `document`; Pfeile/Escape außerhalb des Flyout-Kontexts werden ignoriert. | `Overlay.tsx`; Browser COMP-BR-04 `externalArrowIgnored`/`externalEscapeIgnored`; Vitest Test 11 |
| REV-04 | Flyout fokussiert beim Öffnen den ersten Eintrag, gibt den Fokus per `returnFocusRef` oder zuvor aktivem Element zurück und behält ihn bei Eltern-Rerender. | `Overlay.tsx`, `ComponentsPage.tsx`; Browser COMP-BR-04; Vitest Tests 11, 12 |
| REV-05 | `DataTable` bietet je Zeile eine echte `button[type=button]`-Zeilenaktion; Klicks auf interaktive Nachfahren werden über `closest(...)` ignoriert. Tastaturbedienung über native Schaltfläche. | `DataDisplay.tsx`; Browser COMP-BR-08 (`afterNested` 0/1, `afterRowAction` 1/1, `afterCell` 2/1, `afterKeyboard` 3/1); Vitest Test 8 |
| REV-06 | Tabs auf manuelle Aktivierung umgestellt: Pfeile/Home/End bewegen nur den Fokus; Enter/Leertaste aktivieren native Buttons genau einmal und nur das gewählte Register. | `DataDisplay.tsx`; Browser COMP-BR-08 (`Aktivierungen: 1` nach Enter, `2` nach Leertaste, Pfeil aktiviert nicht); Vitest Test 9 |
| REV-07 | Echte `role="tabpanel"` je Register mit `aria-controls` und `aria-labelledby`; inaktive Panels `hidden`, deaktivierte Register werden übersprungen. | `DataDisplay.tsx`, `ComponentsPage.tsx`; Browser COMP-BR-08 `linksOk`, `selectedControlsExistingPanel`, 3 Tabs/3 Panels; Vitest Test 9 |
| REV-15 | `List`/`ListRow` auf native `<ul>`/`<li>` umgestellt (Liste ohne ARIA-Rollen-Ersatz). | `DataDisplay.tsx`; Browser COMP-BR-08 (`UL` mit 3 `LI`); Vitest Test 7 |
| N-04 | `.searchbtn:disabled` sichtbar über Token-Paar (`--fh-soft`/`--fh-on-panel-muted`), `cursor:not-allowed`, `opacity:1`, `kbd` angepasst. | `ui-kit.css`; Browser COMP-BR-08 `searchStyles` (Hintergrund, Text, Cursor unterscheidbar); Vitest Test 1 |
| N-05 | Zeilenaktion barrierefrei als eigene Schaltfläche je Zeile, `rowActionLabel`, keine Doppelauslösung bei verschachtelten Bedienelementen. | `DataDisplay.tsx`, `ComponentsPage.tsx`; Browser COMP-BR-08; Vitest Test 8 |

Zusätzlich wurden doppelte DOM-IDs in der Showcase behoben
(`sc-upload-section` / `sc-upload-input`) und `Button` um eine `ref`-Prop für
die Flyout-Fokus-Rückgabe ergänzt.

## 3. Kontrastprüfung (REV-08, REV-09, REV-10, N-06, BEO-01)

**Methode:** Chrome Headless/CDP gegen `apps/desktop/dist`,
Route `#/components`, 1440 × 900, DPR 1, lokale Prüf-Bridge, keine externen
Hosts. Während Messung und Aufnahme sind Übergänge/Animationen über einen
Prüf-Style (einschließlich `::backdrop`) deaktiviert. Hover-, Fokus- und
Aktivzustände werden über `CSS.forcePseudoState` tatsächlich im Browser
gerendert und gemessen; zusätzlich prüfen echte CDP-Maus-/Tastatureingaben die
funktionalen Regressionen.

**Strenge Farbnormalisierung (F2-AUD-01):** Gemeinsame Funktion
`parseCssColor` aus `scripts/lib/design-token-color.mjs` wird per
`toString()` in die Browserseite injiziert. Prozent-Alpha wird korrekt
verarbeitet. Ungültige, nicht unterstützte oder nicht auswertbare Farben
(z. B. `color(srgb …)`, `oklch(…)`, `rgb(NaN …)`, `garbage`) sind Prüffehler,
ebenso nicht unterstützte `background-image`-Werte, Gradients oder fehlende
solide Hintergründe. Die Alpha- und Gruppen-Opacity-Komposition bis zur
soliden Fläche wird berücksichtigt. Parser-Selbsttest mit 9 Fällen besteht
(COMP-BR-07).

**Vollständigkeit:** `validateContrastCompleteness` prüft alle 7 Themes, alle
Kontexte mit exakten Sollzahlen, endliche Messwerte, `pass`-Konsistenz,
Fehlerlisten und die Pflichtzustände Hover/Fokus/Aktiv. Leere, unvollständige
oder nicht endliche Messmengen sind niemals PASS. Node-Regressionstests:
`tests/p04-04-component-check.test.mjs` (3 Tests, u. a. leere/unvollständige
Mengen, nicht endliche Werte, versteckte Fehler mit `pass:true`,
Prozent-Alpha/strenge Parserfälle).

| Theme | Messungen | Fehler | kleinster Wert |
| --- | --- | --- | --- |
| Base | 216 | 0 | 4,96:1 |
| Cotton Candy | 216 | 0 | 4,63:1 |
| Forest | 216 | 0 | 5,04:1 |
| Galaxy | 216 | 0 | 4,58:1 |
| Orange | 216 | 0 | 4,67:1 |
| Sky | 216 | 0 | 4,73:1 |
| Sunrise | 216 | 0 | 5,12:1 |
| **Gesamt** | **1.512** | **0** | **4,58:1 (Galaxy)** |

Je Theme entfallen 216 Messungen auf: 162 Showcase, 5 Dialog, 13 Flyout,
2 Flyout-Hover, 2 Flyout-Fokus, 11 Hover-Proben, 11 Fokus-Proben und
10 Aktiv-Proben. Die 36 Zustandsmessungen stammen aus 30 Zustandsproben je
Theme: 26 interaktive Proben (9 Hover, 9 Fokus, 8 Aktiv; erzeugen 11/11/10
Messungen, alle mit mindestens einer Textmessung) und 4 Flyout-Proben
(2 Hover, 2 Fokus). Grenze: 4,5:1 normal, 3:1 für großen Text (≥ 24 px oder
≥ 18,66 px fett). Rohdaten mit Text, Tag, Klasse, Kontext, Farben, Größe,
Gewicht, `ratio`/`ratioRaw`, Grenze und `pass`:
[P04-04-kontrastmessungen.json](P04-04-kontrastmessungen.json).

**BEO-01 (Schalter, nicht-textlicher Kontrast):** Der Thumb nutzt jetzt das
Master-finale Token `--fh-action-ink` (keine Token-Änderung). Gemessener
Kontrast Thumb gegen Track (Grenze 3:1):

| Theme | ein (`:checked`) | aus |
| --- | --- | --- |
| Base | 6,54:1 | 8,57:1 |
| Cotton Candy | 10,71:1 | 8,00:1 |
| Forest | 7,48:1 | 9,46:1 |
| Galaxy | 7,85:1 | 8,62:1 |
| Orange | 11,92:1 | 8,88:1 |
| Sky | 14,37:1 | 9,51:1 |
| Sunrise | 9,92:1 | 11,06:1 |

Alle sieben Themes bestehen; kleinster Wert 6,54:1 (Base, ein). Die
Master-Gegenüberstellung (`master-schalter.png` / `bibliothek-schalter.png`)
zeigt identische Track-/Thumb-Farben. Eine Token-/Gestaltungsänderung ist für
BEO-01 nicht erforderlich; Optionen für eine abweichende Gestaltung sind in
[P04-04-OWNER-ENTSCHEIDUNGEN.md](P04-04-OWNER-ENTSCHEIDUNGEN.md) getrennt
dokumentiert.

**Grenze:** Die Messung deckt die in der Showcase gerenderten Positionen
(inkl. Dialog, Flyout, Zustände) ab. Kontraste an späteren App-Positionen
bleiben verpflichtend offen (VIS-02/ACC-07).

## 4. Screenshots, Determinismus und Sichtprüfung (REV-11, REV-12, N-07)

- **16 Screenshots** in `reports/screenshots/komponenten/`: 7 Theme-Ansichten,
  Dialog, Flyout und 7 Zustandsaufnahmen (`state-hover-base`,
  `state-focus-upload-base`, `state-disabled-base`, `state-error-base`,
  `state-loading-base`, `state-empty-base`, `state-toast-base`). Manifest v2
  mit Größe/SHA-256 und Galerie `index.html`.
- **Determinismus:** Während der Aufnahme werden Übergänge/Animationen
  einschließlich `::backdrop` per Prüf-Style eingefroren. Geschlossene
  Overlays sind unsichtbar (`visibility:hidden`, `opacity:0`,
  `aria-hidden="true"`, `inert`); vor und nach den Aufnahmen geprüft
  (COMP-BR-10).
- **Reproduzierbarkeit:** `scripts/check-component-reproducibility.mjs` führt
  `check-components.mjs` zweimal nacheinander aus. Ergebnis in
  [P04-04-screenshot-repro.json](P04-04-screenshot-repro.json): Dateibestand
  gleich, Manifest konsistent, Prüfungen und Kontrastzahlen stabil,
  **16/16 Screenshots byte-identisch** (gleiche SHA-256). Ein Lauf mit 16/16
  wurde zuvor bereits erreicht; der dokumentierte Endstand enthält keinen
  abweichenden Lauf.
- **Sichtprüfung:** Die sieben Zustandsaufnahmen sowie `dialog-base.png` und
  `flyout-base.png` wurden in diesem Nachbesserungslauf gesichtet: Hover-,
  Fokus-, Disabled-, Fehler-, Lade-, Leer- und Toast-Zustand sind erkennbar;
  Dialog und Flyout liegen vollständig lesbar über dem Hintergrund, keine
  Reste geschlossener Overlays. Die Sichtprüfung der übrigen Theme-Aufnahmen
  bleibt der unabhängigen Kontrolle vorbehalten (programmatisch durch
  COMP-BR-01/03/06 belegt).

Die Screenshot- und Zustandslisten in Prüfbericht, [Zustandsmatrix](P04-04-ZUSTANDSMATRIX.md)
und [Komponentenmatrix](KOMPONENTENMATRIX.md) entsprechen exakt diesem
Nachweisumfang.

## 5. Design-Master, Abweichungen und Bewegung (REV-13, REV-14)

Die vollständige Abweichungsmatrix steht in
[P04-04-MASTER-ABDECKUNG.md](P04-04-MASTER-ABDECKUNG.md); die
Owner-Entscheidungen mit Begründung und Vergleichsaufnahmen in
[P04-04-OWNER-ENTSCHEIDUNGEN.md](P04-04-OWNER-ENTSCHEIDUNGEN.md).

**In diesem Lauf an den Master angeglichen (Auszug):** Karten-Padding 24 px
und Kartenradius 22 px, Kartenüberschrift 21 px/-0,035em, Kennzahl
min-height 142 px/900/-0,07em, Symbolposition 12/12 px, Modulkachel
Padding 17 px/Radius 19 px/Hover-Transform und -Schatten, Flyout 820 px/
Radius 29 px/Padding 27 30 28/Backdrop 14 px, Dialog-Radius 24 px (die frühere
Aussage „22 px“ war falsch; die spätere Master-Regel überschreibt 22 px mit
24 px), Flyout-Link-Hover-Transform, Button-/Icon-/Search-/Tab-Aktivzustände,
Such-Disabled, Schalter-Farben (Track/Thumb) sowie die
Eingangsanimationen `dialog-in`, `veil-in` und `view-in` für Dialog und Toast.

**Vom Owner am 20.12.2026 verbindlich als Option A bestätigt (keine
eigenmächtige Änderung):**

1. **Fokusrahmen (Option A):** Bibliothek einheitlich
   `3px solid var(--fh-action-outline)` / Offset 2 px; Master nutzt für
   generische Buttons 3 px/3 px und für viele übrige Bedienelemente 2 px/3 px.
   Begründung: einheitlich kräftige, tokenbasierte Fokuskennzeichnung.
   Vergleich: `master-fokus.png` / `bibliothek-fokus.png`.
2. **Disabled-Darstellung (Option A):** Bibliothek mit tokenbasierten
   Disabled-Farben und `opacity: 1`; Button, Icon, Suche und Schalter nutzen
   `--fh-soft`/`--fh-on-panel-muted`, Tabs und Kategorien behalten ihren
   transparenten bzw. umgebenden Token-Hintergrund mit `--fh-on-panel-muted`
   und `opacity: 1`. Master `.btn[disabled]` mit `opacity: .5`. Begründung:
   messbarer Textkontrast auch im deaktivierten Zustand. Vergleich:
   `master-deaktiviert.png` / `bibliothek-deaktiviert.png`.
3. **Schließanimation des Dialogs (Option A):** Master definiert
   `dialog-out`/`veil-out` mit einer `closing`-Klasse; die Bibliothek schließt
   sofort (Fokus-Rückgabe, geschlossene Overlays unsichtbar, keine laufende
   Animation). Technische Begründung: deterministische Zustände und sofortige
   Barrierefreiheit; statische Vergleichsaufnahmen: `dialog-base.png` und
   Master-Referenz `reports/screenshots/design-master/11-suche-dialog-base-1440x900.png`.
4. **BEO-01 (Option A):** Schalter-Thumb nutzt das Master-Token
   `--fh-action-ink`; keine Abweichung, keine Token-Änderung.

**REV-14 (Bewegung aus):** Bei `html[data-motion="off"]` sind sämtliche
betroffenen Übergänge/Animationen deaktiviert (Buttons, Icon-/Such-/Tab-/
Kategorie-Schaltflächen, Modulkachel, Listenzeile, Flyout, Flyout-Link,
Schalter inkl. `::after`, Dialog inkl. `::backdrop`, Toast) und
Hover-/Aktiv-Transformationen auf `none` gesetzt. Der Browserlauf mit
`motion-toggle` prüft Übergänge, Transformationen sowie Dialog-, Backdrop-
und Toast-Animationen tatsächlich (COMP-BR-09: `transitionsOff:true`,
`transformsOff:true`, `dialogMotion`/`toastMotion` alle `none`).
`prefers-reduced-motion: reduce` ist analog geregelt.

## 6. Prüfergebnisse (lokal, 20.12.2026)

| Prüfung | Ergebnis | Inhalt |
| --- | --- | --- |
| `npm run components:check` | **19/19 bestanden** | 8 statische + 11 Browserprüfungen (COMP-STAT-01..08, COMP-BR-01..11) |
| `npm run build -w @fhcc5/desktop` | grün | Vite-Build mit aktuellem CSS/JS |
| `npm run typecheck` | grün | Pakete, Engine, Desktop-Frontend strict |
| `npm run test:unit` | **103/103 bestanden**, 11 Dateien | inkl. 12 Tests in `Komponenten.test.tsx` |
| `npm test` (Node) | **30/30 bestanden** | inkl. 3 neuer Regressionstests `tests/p04-04-component-check.test.mjs` |
| `npm run test:process` | **5/5 bestanden** | Phase-03-Prozess-/IPC-Tests (unverändert) |
| `npm run theme:check` | **13/13 bestanden** | P04-03-Regression; erzeugte Theme-Dateien danach auf den committeten Stand zurückgesetzt |
| `npm run verify` | grün | Syntax 47 JS, JSON 60, Docs 72 MD/743 relative Links, Lint 0 Fehler/4 vorbestehende Warnungen, Node-Tests, Prototypen, Secret-Scan sauber |
| Design-Master | unverändert | SHA-256 `44ee7baa…c202d`, 348.905 Bytes (COMP-STAT-01 und `sha256sum`) |

`npm run check:docs` wurde nach Abschluss der Dokumentenaktualisierung
erneut ausgeführt: **OK – 50 Pflichtdateien, 72 Markdown-Dateien, 743 relative
Links, 21 Kriterien, 12 ADRs, 5 Mermaid-Diagramme, 23 Abschluss-Abschnitte**.
`npm run check:json`: **60 JSON-Dateien gültig**. Die vier Lint-Warnungen liegen
in unveränderten Dateien vor P04-04 (`prototypes/...`,
`scripts/inventory-existing.mjs`).

### 6.1 Statische Prüfungen

COMP-STAT-01..08 bestanden: Master-Hash; 10 Komponentendateien; 27 Exporte;
Token-only-CSS ohne Farbwerte/externe Ressourcen; keine parallele Ablage/
Netzwerkaufrufe; sichtbarer Fokus, reduzierte Bewegung und sichtbarer
Disabled-Suchbutton; 23 Master-Klassen; gemeinsame strenge
Farbnormalisierung per `parseCssColor.toString()` im Browserprüfskript.

### 6.2 Browserprüfungen

COMP-BR-01..11 bestanden: Tokenbindung/7 Themes; DM-Schrift/kein Überlauf;
Kontrast 1.512 Positionen/0 Fehler/min. 4,58:1 inkl. Hover/Fokus/Aktiv und
Vollständigkeitsvalidierung; Dialog/Flyout-Verhalten; keine externen
Netzwerkanfragen/0 Konsolenfehler; 16 Screenshots; Parser-Selbsttest;
Interaktionsregressionen (Tabs, Tabellenaktionen, Such-Disabled,
Listen-Semantik); Bewegung aus; geschlossene Overlays/eingefrorene Aufnahme;
Datei-Upload-Fokusrahmen (`focus-within`, 3 px sichtbar).

## 7. Einzelstatus der Befunde

Legende: **behoben** = mit konkretem Nachweis belegt; **Owner-Entscheidung**
= bewusst nicht eigenmächtig geändert, Vergleich vorgelegt und am 20.12.2026
verbindlich als Option A bestätigt.

| Befund | Status | Nachweis |
| --- | --- | --- |
| REV-01 | behoben | COMP-BR-04 `modal`, `ariaModal`, `backgroundBlocked`; Vitest Test 10 |
| REV-02 | behoben | COMP-BR-04 `rerenderFocus`; Vitest Test 10 |
| REV-03 | behoben | COMP-BR-04 `externalArrowIgnored`, `externalEscapeIgnored`; Vitest Test 11 |
| REV-04 | behoben | COMP-BR-04 Flyout `initialFocusInside`, `focusReturned`, Dialog `focusReturned`; Vitest Tests 11, 12 |
| REV-05 | behoben | COMP-BR-08 Tabellenaktionen; Vitest Test 8 |
| REV-06 | behoben | COMP-BR-08 Tabs genau einmal; Vitest Test 9 |
| REV-07 | behoben | COMP-BR-08 ARIA-Beziehungen; Vitest Test 9 |
| REV-08 | behoben | Gemeinsame strenge Normalisierung; COMP-BR-07 Parser-Selbsttest; Node-Tests |
| REV-09 | behoben | `validateContrastCompleteness`; COMP-BR-03; Node-Tests |
| REV-10 | behoben | Alpha-/Opacity-/Gradient-Fehlerbehandlung; COMP-BR-03/07; Rohdaten `errors` |
| REV-11 | behoben | Freeze inkl. `::backdrop`; COMP-BR-10; 16/16 byte-identische Screenshots in `P04-04-screenshot-repro.json` |
| REV-12 | behoben; redaktionell korrigiert | Prüfbericht/Matrizen/Statusstellen/Prüfplan VIS-02 auf tatsächlichen Umfang korrigiert (19/19, 1.512 = 7 × 216, 16 Screenshots, je Theme 162 Showcase, 5 Dialog, 13 Flyout und 36 Zustandsmessungen aus 30 Zustandsproben) |
| REV-13 | Master angeglichen; Restpunkte durch Owner als Option A entschieden | Abweichungsmatrix `P04-04-MASTER-ABDECKUNG.md`; Vergleichsaufnahmen in `komponenten-owner-vergleich/`; Owner-Entscheidungen vom 20.12.2026 verbindlich; keine Master-/Token-Änderung |
| REV-14 | behoben | `html[data-motion="off"]`-Regeln; COMP-BR-09 inkl. Dialog/Backdrop/Toast |
| REV-15 | behoben | Native `ul`/`li`; COMP-BR-08; Vitest Test 7 |
| N-04 | behoben | `.searchbtn:disabled`; COMP-BR-08 `searchDisabledDistinct` |
| N-05 | behoben | Zeilenaktion + Interaktiv-Guard; COMP-BR-08; Vitest Test 8 |
| N-06 | behoben | 30 Zustandsproben je Theme (26 interaktive + 4 Flyout) mit 36 Zustandsmessungen in 1.512 Messungen; COMP-BR-03 |
| N-07 | behoben | 7 Zustands-Screenshots (16 gesamt), visuell kontrolliert, Manifest/Repro |
| BEO-01 | behoben/eingeordnet; Option A verbindlich | Master-Token `--fh-action-ink`, Nicht-Text-Kontrast 6,54:1–14,37:1 in allen Themes; Option A am 20.12.2026 bestätigt (`P04-04-OWNER-ENTSCHEIDUNGEN.md`) |

## 8. Weiter offene Anforderungen und Auflagen

- **F3-FOLLOW-01:** serverseitige Absicherung gegen Inhaltsänderungen bei
  identischer Revision vor produktiver Modulkonfigurationsspeicherung — offen.
- **F3-FOLLOW-02:** deterministische Tests für Backup-Zwischenfehler, parallele
  Speichervorgänge und Verbindungsabbrüche vor produktiver Freigabe der
  Konfigurationsarchitektur — offen.
- **F3-FOLLOW-03:** umgesetzt (P04-03-Bericht/CONFIGURATION.md §3).
- VIS-01..VIS-08, S-01..S-06, ACC-01..ACC-12 (insb. Screenreader ACC-10, Zoom
  ACC-11), F-01..F-24, R-01..R-06, P-01..P-08, T-01/T-02, SEC-10 sowie echte
  Tauri-/WebView2-Prüfung bleiben auf App-Ebene offen. Für P04-04 gelten nur
  die Showcase-Teilnachweise (VIS-02/ACC-07 1.512 Positionen,
  ACC-01/04/05/06/09/12, F-17/18/19, VIS-06 Teil).
- **Owner-Entscheidungen zu Fokusmaß, Disabled-Darstellung, Dialog-Schließphase
  und BEO-01 sind am 20.12.2026 verbindlich als Option A bestätigt**
  ([Owner-Entscheidungen](P04-04-OWNER-ENTSCHEIDUNGEN.md)).
- **Unabhängige Gegenprüfung abgeschlossen** (technisch bestätigt); beide
  redaktionellen Auflagen sind umgesetzt (Zustandsproben-Zahl, Disabled-
  Beschreibung Tabs/Kategorien). Zusätzlich ist die VIS-02-Aufschlüsselung im
  Prüfplan anhand der Rohdaten korrigiert (je Theme 216: 162 Showcase,
  5 Dialog, 13 Flyout, 36 Zustandsmessungen; 7 × 216 = 1.512).
  **Owner-Abnahme der Komponenten am 20.12.2026 erteilt** (Grundlage
  `d1dd798`; nur P04-04, keine vollständige App-/Barrierefreiheits-/
  Performance-Abnahme); [Owner-Abnahme](P04-04-OWNER-ABNAHME.md) und
  [Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md) dokumentieren
  Abnahme und Merge (Merge-Commit `10b7990`).
- **P04-05 und alle nachfolgenden Arbeitspakete bleiben bis zur gesonderten
  Owner-Freigabe gesperrt.**

**Akzeptierte Restrisiken aus P04-03:** R-01 Inhaltsänderung bei identischer
Revision (F3-FOLLOW-01), R-02 Backup-Zwischenfehler nur statisch begründet
(F3-FOLLOW-02), R-03 einzelne `.bak`-Datei ohne Versionierung.

## 9. Bridge-Grenzen

Die Browserprüfung nutzt die gebaute Web-Oberfläche mit lokaler Prüf-Bridge in
Chrome Headless, nicht die Tauri-/WebView2-App. Details und Grenzen in
[P04-04-BRIDGE-GRENZEN.md](P04-04-BRIDGE-GRENZEN.md). Sie ersetzt weder
P04-03-Rust-/Prozesstests noch T-01/T-02, Screenreader- oder praktische
Tauri-/WebView2-Prüfung.

## 10. GitHub-/CI-Status und Abgrenzung

- Branch: `feat/phase-04-p04-04-komponentenbibliothek` (vorhandener
  P04-04-Review-Branch, Basis `c2ea925`, Ausgangsstand `ffe87d0`).
- PR #24 wurde am 20.12.2026 nach Owner-Abnahme in `main` **gemergt**
  (Merge-Commit `10b7990bb27459e856c3f4c1f35e3b94182a8ec7`); kein Auto-Merge,
  keine Selbstfreigabe, keine Änderung an Branch-Protection oder
  Repository-Einstellungen.
- Änderungen werden auf diesem Branch committet und gepusht; der
  GitHub-Actions-Lauf für den neuen Head-Stand wird nach dem Push geprüft und
  im Chat/PR nachgewiesen. Der redaktionelle Folge-Commit vom 20.12.2026
  (Zustandsproben-Zahl, Disabled-Beschreibung Tabs/Kategorien,
  Abnahmevorlage, Patch/Manifest) ändert ausschließlich Dokumentation und
  Nachweise; derselbe Branch, kein Force-Push; nach Owner-Abnahme gemergt.
  `components:check` und
  `check-component-reproducibility.mjs` sind lokale Prüfskripte und nicht Teil
  der CI-Workflows; die CI prüft Syntax/JSON/Lint/Docs/Node-Tests/Typecheck/
  Vitest/Prozess/SQLite sowie Windows-Tauri.
- Keine Änderung an der produktiven FHCC-4.2-Installation, keine
  Discord-/Engine-Aktionen, keine Systemeinstellungen, keine Legacy-Migration,
  keine Datenbankoptimierung, kein P04-05+.

## 11. Status

P04-04 – Komponentenbibliothek ist **nachgebessert, erneut vorgelegt und am
20.12.2026 vom Owner fachlich abgenommen** (Grundlage `d1dd798`). PR #24 wurde
in `main` gemergt (Merge-Commit `10b7990`). Die vier Owner-Entscheidungen sind
verbindlich als Option A bestätigt; die Befunde REV-01..REV-15, N-04..N-07 und
BEO-01 sind einzeln geprüft und im
[Abnahmebericht](P04-04-ABNAHMEBERICHT.md) dokumentiert. Die unabhängige
Gegenprüfung ist abgeschlossen und bestätigt P04-04 technisch; die beiden
redaktionellen Auflagen und die VIS-02-Korrektur sind umgesetzt. Die Abnahme
gilt nur für P04-04 und nicht als vollständige App-, Barrierefreiheits- oder
Performance-Abnahme; Einzelheiten in [Owner-Abnahme](P04-04-OWNER-ABNAHME.md)
und [Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md).
**P04-05 und alle nachfolgenden Arbeitspakete bleiben bis zur gesonderten
Owner-Freigabe gesperrt.**
