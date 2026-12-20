# FHCC 5.0 – Abnahmebericht P04-04 Komponentenbibliothek

Stand: 20.12.2026 · Phase 04 · **Owner-Entscheidungen verbindlich bestätigt
(Option A)** · **erneute Kontrolle durchgeführt und dokumentiert** ·
**unabhängige Gegenprüfung abgeschlossen (technisch bestätigt); redaktionelle
Auflagen umgesetzt; Abnahmevorlage erstellt** ·
**Owner-Abnahme am 20.12.2026 erteilt (Grundlage `d1dd798`)** ·
**PR #24 gemergt (Merge-Commit `10b7990`)** · **P04-05 und alle nachfolgenden
Arbeitspakete gesperrt**

Bezug: [P04-04-Prüfbericht](P04-04-PRUEFBERICHT.md),
[Owner-Abnahme](P04-04-OWNER-ABNAHME.md),
[Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md),
[Abnahmevorlage](P04-04-ABNAHMEVORLAGE.md),
[Owner-Entscheidungen](P04-04-OWNER-ENTSCHEIDUNGEN.md),
[Prüfstand](P04-04-PRUEFSTAND.md),
[Master-Abdeckung](P04-04-MASTER-ABDECKUNG.md),
[Zustandsmatrix](P04-04-ZUSTANDSMATRIX.md),
[Komponentenmatrix](KOMPONENTENMATRIX.md),
[Umfangsprüfung](P04-04-UMFANGSAUDIT.md),
[komponenten-checks.json](komponenten-checks.json),
[Kontrastrohdaten](P04-04-kontrastmessungen.json) und
[Reproduzierbarkeit](P04-04-screenshot-repro.json).

## 1. Verbindliche Owner-Entscheidungen

Der Owner hat am 20.12.2026 alle vier Punkte ausdrücklich als **Option A**
bestätigt. Die Entscheidungen sind für P04-04 verbindlich; der umgesetzte Stand
bleibt unverändert. Weitere Angaben und Vergleichsaufnahmen stehen in
[P04-04-OWNER-ENTSCHEIDUNGEN.md](P04-04-OWNER-ENTSCHEIDUNGEN.md).

| Punkt | Verbindliche Entscheidung | Umsetzung |
| --- | --- | --- |
| Fokusrahmen | **Option A:** einheitlich 3 px / Offset 2 px (`--fh-action-outline`) | unverändert umgesetzt; statisch und im Browser geprüft; Datei-Upload über `:focus-within` mit 3 px |
| Deaktivierte Schaltflächen | **Option A:** tokenbasierte Disabled-Farben, `opacity: 1` (Button/Icon/Suche/Schalter: `--fh-soft` / `--fh-on-panel-muted`; Tabs/Kategorien: transparenter bzw. umgebender Token-Hintergrund, `--fh-on-panel-muted`) | unverändert umgesetzt; Disabled-Kontraste in allen 7 Themes gemessen, 0 Fehler |
| Dialog-Schließen | **Option A:** Schließen sofort, ohne `dialog-out`/`veil-out` | unverändert umgesetzt; Fokus-Rückgabe und Unsichtbarkeit sofort, geschlossene Overlays unsichtbar |
| BEO-01 Schalteroptik | **Option A:** Master-Token `--fh-action-ink` | bereits umgesetzt; Track/Thumb wie Master; Nicht-Text-Kontrast 6,54:1–14,37:1 (ein) / 8,00:1–11,06:1 (aus) |

Keine Token- oder Master-Änderung. Der Design-Master ist unverändert
(SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes).

## 2. Umfang und Methode der erneuten Kontrolle

Grundstand des Codes: Commit
`70d607cf16b5e8c73f4cddecb9abfdb0d7056f0f` auf
`feat/phase-04-p04-04-komponentenbibliothek`; diese Dokumentation folgt in
einem Dokumentations-Commit auf demselben Branch.

Geprüft wurden:

1. **Quellcode:** `Overlay.tsx`, `DataDisplay.tsx`, `Button.tsx`,
   `ComponentsPage.tsx`, `ui-kit.css` sowie die zugehörigen Exporte und Tests.
2. **Prüfwerkzeuge:** `scripts/check-components.mjs`,
   `scripts/lib/component-check-validation.mjs`,
   `scripts/check-component-reproducibility.mjs`,
   `tests/p04-04-component-check.test.mjs`.
3. **Nachweise:** Rohdaten der Kontrastmessungen (alle 1.512 Einträge
   programmatisch auf Anzahl, Verteilung, Endlichkeit, Fehler und `pass`
   ausgewertet), `komponenten-checks.json`, Manifest v2 und Repro-Protokoll.
4. **Erneute Prüfläufe am 20.12.2026:** Build, zwei aufeinanderfolgende
   vollständige `check-components.mjs`-Läufe über
   `check-component-reproducibility.mjs`, Vitest, Node-Tests und Typecheck.
5. **Sichtprüfung:** alle sieben Theme-Gesamtaufnahmen in voller Länge;
   Dialog, Flyout, sieben Zustandsaufnahmen und die sechs
   Owner-Vergleichsaufnahmen wurden bereits in der Nachbesserungsrunde gesichtet
   und sind über die Repro-Prüfung byte-identisch.

**Abgrenzung:** Diese Zusammenstellung dokumentiert die erneute Prüfung durch
die Umsetzungsseite. Die unabhängige Gegenprüfung wurde am 20.12.2026 in einer
getrennten Arbeitskopie auf `e700745543f075968a50604ff88cd536a9d1925c`
durchgeführt; sie bestätigte P04-04 technisch und benannte zwei redaktionelle
Auflagen. Beide Auflagen wurden umgesetzt (§8). Die Owner-Abnahme steht aus;
diese Dokumentation enthält keine Selbstfreigabe.

## 3. Einzelstatus aller Befunde

| Befund | Ergebnis | Beleg aus der erneuten Kontrolle |
| --- | --- | --- |
| REV-01 | bestätigt behoben | `Dialog` nutzt natives `<dialog>` mit `showModal()`; Browser: `modal: true`, `ariaModal: "true"`, `backgroundNotFocusable: true`, `backgroundBlocked: true`; Vitest Test 10 |
| REV-02 | bestätigt behoben | Effekt hängt nur von `open` ab; Browser `rerenderFocus: {before: true, after: true, fieldFocused: true}`; Vitest Test 10 |
| REV-03 | bestätigt behoben | Tastaturhandler am Flyout-Panel; Browser `externalArrowIgnored: true`, `externalEscapeIgnored: true`; Vitest Test 11 |
| REV-04 | bestätigt behoben | Flyout: `initialFocusInside: true`, `initialFocusText: "Übersicht…"`, `arrowMoved: true`, `homeMoved: true`, `escapeClosed: true`, `focusReturned: true` („Flyout öffnen“); Dialog `escapeClosed: true`, `focusReturned: true` („Dialog öffnen“); Rerender-stabil (Vitest Test 12) |
| REV-05 | bestätigt behoben | `DataTable` mit echter `button[type=button]`-Zeilenaktion und Interaktiv-Guard; Browser-Zähler: Details-Klick → Zeilenaktionen 0/Details 1; Aktionsklick → 1/1; Zellenklick → 2/1; Tastatur Enter → 3/1; Vitest Test 8 |
| REV-06 | bestätigt behoben | Tabs manuell: Pfeil nur Fokus (`selectedText: "Übersicht"`), Enter wählt „Module“ mit `Aktivierungen: 1`, Leertaste wählt „Übersicht“ mit `Aktivierungen: 2`; Endstand genau 2; Vitest Test 9 |
| REV-07 | bestätigt behoben | Browser: 3 Tabs, 3 Panels, `linksOk: true`, `selectedControlsExistingPanel: true`, `hiddenInactive: 2`, `disabledSkipped: true`; echte `role="tabpanel"` mit `aria-controls`/`aria-labelledby`; Vitest Test 9 |
| REV-08 | bestätigt behoben | Gemeinsame Normalisierung `parseCssColor`; Browser-Selbsttest 9 Fälle bestanden (Prozent-Alpha korrekt; `color(srgb …)`, `oklch(…)`, `garbage`, ungültiges Alpha, `NaN` abgelehnt); Node-Tests |
| REV-09 | bestätigt behoben | `validateContrastCompleteness`: 7 Themes erwartet, exakte Sollzahlen je Kontext, Endlichkeit, `pass`-Konsistenz, Pflichtzustände; leere/unvollständige/nicht endliche Mengen nie PASS (Node-Tests); Lauf: `validation.ok: true`, 0 Fehler |
| REV-10 | bestätigt behoben | Ungültige/nicht unterstützte Farben, `background-image`/Gradients und fehlende solide Hintergründe werden als Fehler erfasst; Alpha-/Opacity-Komposition; Rohdaten: 0 Fehler in 1.512 Messungen |
| REV-11 | bestätigt behoben | Freeze für `*, *::before, *::after, *::backdrop`; geschlossene Overlays unsichtbar (`visibility: hidden`, `opacity: 0`, `aria-hidden="true"`, `inert`) in allen 7 Themes und am Ende; zwei Läufe: **16/16 Screenshots byte-identisch**, Manifest konsistent, Prüfungen/Kontrast stabil |
| REV-12 | bestätigt behoben; redaktionell korrigiert | Prüfbericht, Zustandsmatrix, Komponentenmatrix, Prüfstand und Prüfplan VIS-02 nennen exakt 19/19 Prüfungen, 1.512 Messungen (je Theme 216: 162 Showcase, 5 Dialog, 13 Flyout, 36 Zustandsmessungen), 16 Screenshots und 30 Zustandsproben je Theme (26 interaktive + 4 Flyout) mit 36 Zustandsmessungen; Sichtprüfungsumfang ist benannt |
| REV-13 | bestätigt; Abweichungen durch Owner entschieden | Vollständige Abweichungsmatrix in `P04-04-MASTER-ABDECKUNG.md`; verbleibende Punkte Fokusrahmen, Disabled-Darstellung und Dialog-Schließphase am 20.12.2026 als Option A bestätigt; Disabled-Beschreibung für Tabs/Kategorien präzisiert; BEO-01 ohne Abweichung; keine Master-/Token-Änderung; Vergleichsaufnahmen vorhanden |
| REV-14 | bestätigt behoben | Bei `html[data-motion="off"]`: Übergänge `0s` für Button/Icon/Suche/Tab/Kategorie/Kachel/Flyout/Flyout-Link/Schalter (`::after`); Hover-/Aktiv-Transformationen `none`; Dialog-, Backdrop- und Toast-Animation `none`; Browser `motionOff: true` |
| REV-15 | bestätigt behoben | `List`/`ListRow` rendern `UL` mit 3 `LI` ohne Rollen-Ersatz; Browser `listSemantics: {tag: "UL", role: null, items: ["LI","LI","LI"]}`; Vitest Test 7 |
| N-04 | bestätigt behoben | Deaktivierte Suche: `backgroundColor: rgb(15, 24, 40)` statt `rgb(48, 61, 80)`, `color: rgb(173, 181, 189)` statt Weiß, `cursor: not-allowed`, `opacity: 1`; `searchDisabledDistinct: true`; Vitest Test 1 |
| N-05 | bestätigt behoben | Zeilenaktion je Zeile als zugängliche Schaltfläche (`rowActionLabel`), keine Doppelauslösung bei verschachtelten Bedienelementen; Browserzähler und `controlsReal` bestätigt; Vitest Test 8 |
| N-06 | bestätigt behoben | 30 Zustandsproben je Theme (26 interaktive: 9 Hover, 9 Fokus, 8 Aktiv; 4 Flyout: 2 Hover, 2 Fokus) mit 36 Zustandsmessungen (11 Hover, 11 Fokus, 10 Aktiv, 2 Flyout-Hover, 2 Flyout-Fokus), alle im Browser mit `CSS.forcePseudoState` gerendert und gemessen; je Theme 216 Messungen |
| N-07 | bestätigt behoben | 7 Zustandsaufnahmen (zusammen 16 Screenshots) mit Manifest v2 und Galerie; Zustände in `P04-04-ZUSTANDSMATRIX.md` dokumentiert; vollständige Sichtprüfung der 7 Theme-Gesamtaufnahmen in dieser Runde nachgeholt |
| BEO-01 | bestätigt behoben/eingeordnet; Option A verbindlich | Schalter-Thumb nutzt Master-Token `--fh-action-ink`; Nicht-Text-Kontrast je Theme (ein/aus): Base 6,54/8,57, Cotton Candy 10,71/8,00, Forest 7,48/9,46, Galaxy 7,85/8,62, Orange 11,92/8,88, Sky 14,37/9,51, Sunrise 9,92/11,06; alle ≥ 3:1, keine Fehler |

## 4. Schwerpunkte der Kontrolle

### 4.1 Funktionale Korrekturen

Die Korrekturen sind im Quellcode und in der gebauten Oberfläche wirksam:
Dialogmodalität, Hintergrundsperre, Fokusfalle, Rerender-Fokus und
Fokus-Rückgabe; Flyout-Initialfokus, Kontextbindung der Tastatur und
Fokus-Rückgabe; Tabellenaktionen ohne Doppelauslösung; Tabs mit manueller
Aktivierung und vollständigen ARIA-Beziehungen; native Listensemantik; sichtbar
deaktivierte Suche. Alle 12 Vitest-Tests in `Komponenten.test.tsx` und alle
11 Browserprüfungen COMP-BR-01..11 bestehen.

### 4.2 Aussagekraft der Kontrastprüfung

Die Messung ist nicht auf Token-Paare beschränkt: Sie misst jeden sichtbaren
direkten Textknoten in der gerenderten Showcase, im geöffneten Dialog, im
geöffneten Flyout, in Flyout-Hover/Fokus sowie in den Hover-/Fokus-/Aktiv-
Proben. Grundlage sind 1.512 Messungen (7 Themes × 216), davon je Theme 162
Showcase, 5 Dialog, 13 Flyout, 2 Flyout-Hover, 2 Flyout-Fokus, 11 Hover,
11 Fokus und 10 Aktiv. Die 36 Zustandsmessungen stammen aus 30 Zustandsproben:
26 interaktive Proben (9 Hover, 9 Fokus, 8 Aktiv) und 4 Flyout-Proben
(2 Hover, 2 Fokus). Unabhängig ausgewertet: **0 Fehler**, alle Werte endlich,
`validation.ok: true`. Kleinster Wert je Theme: Base 4,9637:1, Cotton Candy
4,6340:1, Forest 5,0376:1, Galaxy 4,5807:1, Orange 4,6693:1, Sky 4,7309:1,
Sunrise 5,1154:1. Grenze bleibt: nur Showcase-Positionen; spätere
App-Positionen sind offen (VIS-02/ACC-07).

### 4.3 Vollständigkeit der Nachweise

`components:check` 19/19; Vitest 103/103 (11 Dateien, davon 12 P04-04);
Node-Tests 30/30 (davon 3 Kontrastvalidierungs-Regressionen); Typecheck und
Build grün; `komponenten-checks.json`, 1.512 Rohmessungen, 16-Screenshot-Manifest
v2, Repro-Protokoll, Diff-Patch und Dateimanifest liegen vor. Manifest v2 und
Repro-Protokoll wurden in diesem Lauf neu erzeugt; die Screenshot-Bytes sind
unverändert.

### 4.4 Reproduzierbarkeit

`node scripts/check-component-reproducibility.mjs` am 20.12.2026: **OK –
16/16 Screenshots identisch**; Dateibestand gleich `true`, Manifest konsistent
`true`, Prüfungen stabil `true`, Kontrast stabil `true`; 19/19 Prüfungen,
1.512 Messungen und 0 Fehler in beiden Läufen. Die PNG-SHA-256-Werte stimmen mit
dem Manifest und dem vorherigen Stand überein.

## 5. Vollständige Sichtprüfung der sieben Theme-Gesamtaufnahmen

Alle sieben Gesamtaufnahmen (`base`, `cotton-candy`, `forest`, `galaxy`,
`orange`, `sky`, `sunrise`; je 1440 × 4275, Manifest v2) wurden in voller Länge
gesichtet. Feststellungen:

- **Vollständigkeit:** Jede Aufnahme zeigt dieselben Abschnitte vollständig:
  Kopfzeile/Theme-Auswahl, Schaltflächen, Eingabefelder, Schalter, Status/Pills/
  Favoriten, Kennzahlen, Modulkacheln, Kategorien/Register/Ansicht, Tabelle,
  leere Tabelle, Liste, Rückmeldungen, Leerzustand, Toast, Dialog/Flyout-
  Auslöser, Datei-Upload und Fenstersteuerung. Kein abgeschnittener oder
  fehlender Bereich, kein waagerechter Überlauf.
- **Abgeschlossene Overlays:** Kein Dialog und kein Flyout ist in den
  Gesamtaufnahmen sichtbar; die geschlossenen Overlays hinterlassen keine
  sichtbaren Reste.
- **Zustände:** Deaktivierte Elemente, Fehlerrahmen, Fokus-/Aktivdarstellungen
  und Schalterzustände sind in allen Themes erkennbar; Text bleibt lesbar.
- **Theme-Unterschiede:** Die Aufnahmen unterscheiden sich entsprechend der
  Theme-Tokens (z. B. Base dunkelblau, Cotton Candy magenta/pink, Forest grün,
  Galaxy violett/blau, Orange orangebraun, Sky blau, Sunrise gold/orange).
  Aufbau, Abstände und Komponentenpositionen sind identisch.
- **Befunde:** Keine sichtbaren Darstellungsfehler, Überlappungen oder
  Kontrastauffälligkeiten festgestellt. Die programmatische Kontrastprüfung
  ergänzt diese Sichtprüfung.

Grenze: Sichtprüfung in Chrome Headless bei 1440 × 900, DPR 1; keine
Tauri-/WebView2-Darstellung, keine echte DPI-Skalierung, kein Screenreader.

## 6. Weiter offene Auflagen (nicht bestanden gewertet)

- **Unabhängige Gegenprüfung abgeschlossen** (technisch bestätigt; zwei
  redaktionelle Auflagen umgesetzt, §8). **Owner-Abnahme der Komponenten am
  20.12.2026 erteilt** (Grundlage `d1dd798`); Abnahme nur für P04-04, keine
  vollständige App-, Barrierefreiheits- oder Performance-Abnahme. Siehe
  [Owner-Abnahme](P04-04-OWNER-ABNAHME.md) und
  [Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md).
- **F3-FOLLOW-01/02** bleiben offen (F3-FOLLOW-03 umgesetzt).
- **VIS-01..VIS-08, S-01..S-06, ACC-01..ACC-12** (insbesondere Screenreader
  ACC-10, Zoom/Reflow ACC-11, vollständige App-Kontraste ACC-07),
  **F-01..F-24, R-01..R-06, P-01..P-08, T-01/T-02, SEC-10** sowie echte
  **Tauri-/WebView2-, DPI- und vollständige App-Prüfungen** sind nicht
  durchgeführt und werden nicht als bestanden gewertet. Für P04-04 gelten nur
  die Showcase-Teilnachweise.
- **PR #24:** am 20.12.2026 in `main` gemergt (Merge-Commit `10b7990`); kein
  Auto-Merge, keine Selbstfreigabe, keine Branch-Protection-/Repo-Änderung.
- **P04-05 und alle nachfolgenden Arbeitspakete:** gesperrt bis zur
  ausdrücklichen Owner-Freigabe.

## 7. Ergebnis

Die bestätigten Owner-Entscheidungen sind verbindlich dokumentiert. Die
Befunde REV-01..REV-15, N-04..N-07 und BEO-01 sind einzeln mit Nachweis
bestätigt; die sieben Theme-Gesamtaufnahmen sind vollständig gesichtet. Die
unabhängige Gegenprüfung hat P04-04 technisch bestätigt und zwei redaktionelle
Auflagen benannt; beide sind umgesetzt (§8). Der Owner hat P04-04 am
20.12.2026 auf Grundlage von `d1dd798` ausdrücklich fachlich abgenommen; PR #24
wurde in `main` gemergt (Merge-Commit `10b7990`). Einzelheiten in
[P04-04-OWNER-ABNAHME.md](P04-04-OWNER-ABNAHME.md) und
[P04-04-MERGE-ABNAHMEBERICHT.md](P04-04-MERGE-ABNAHMEBERICHT.md). Die Abnahme
gilt nur für P04-04, nicht als vollständige App-, Barrierefreiheits- oder
Performance-Abnahme. **P04-05+ bleibt bis zur gesonderten Owner-Freigabe
gesperrt.**

## 8. Redaktionelle Korrekturen nach unabhängiger Gegenprüfung (20.12.2026)

Ausschließlich Dokumentation, Patch und Dateimanifest wurden geändert; kein
Anwendungscode, kein Design-Master, keine Design-Tokens und kein
Prüfverfahren.

1. **Zustandsproben-Zahl korrigiert:** Alle betroffenen Stellen nennen jetzt
   einheitlich **30 Zustandsproben je Theme** (26 interaktive Proben: 9 Hover,
   9 Fokus, 8 Aktiv; 4 Flyout-Proben: 2 Hover, 2 Fokus) mit **36
   Zustandsmessungen je Theme** (11 Hover, 11 Fokus, 10 Aktiv, 2 Flyout-Hover,
   2 Flyout-Fokus). Die Rohdaten (216 Messungen je Theme, 1.512 gesamt) sind
   unverändert. Aktualisiert wurden
   [P04-04-PRUEFBERICHT.md](P04-04-PRUEFBERICHT.md),
   [P04-04-PRUEFSTAND.md](P04-04-PRUEFSTAND.md),
   [P04-04-ZUSTANDSMATRIX.md](P04-04-ZUSTANDSMATRIX.md),
   [KOMPONENTENMATRIX.md](KOMPONENTENMATRIX.md),
   [P04-04-MASTER-ABDECKUNG.md](P04-04-MASTER-ABDECKUNG.md),
   [P04-04-COMMIT-PR-PLAN.md](P04-04-COMMIT-PR-PLAN.md),
   [P04-04-UMFANGSAUDIT.md](P04-04-UMFANGSAUDIT.md),
   [P04-04-BRIDGE-GRENZEN.md](P04-04-BRIDGE-GRENZEN.md), `CHANGELOG.md`,
   [FHCC-5.0-OFFENE-PUNKTE.md](../../docs/FHCC-5.0-OFFENE-PUNKTE.md),
   [FHCC-5.0-PHASE-04-PRUEFPLAN.md](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md)
   und [FRONTEND.md](../../docs/architecture/FRONTEND.md).
2. **Disabled-Beschreibung präzisiert:** Button, Icon, Suche und Schalter
   nutzen `--fh-soft`/`--fh-on-panel-muted` mit `opacity: 1`. Tabs und
   Kategorien behalten ihren transparenten bzw. umgebenden Token-Hintergrund
   mit `color: var(--fh-on-panel-muted)` und `opacity: 1`. Alle
   Disabled-Positionen bestehen die Kontrastmessung.
3. **Nachweise:** `P04-04-GIT-DIFF.patch` und `P04-04-DATEIMANIFEST.json`
   wurden konsistent neu erzeugt; die Abnahmevorlage
   [P04-04-ABNAHMEVORLAGE.md](P04-04-ABNAHMEVORLAGE.md) wurde erstellt.
4. **VIS-02-Aufschlüsselung korrigiert:** Der in der Gegenprüfung bemerkte
   Widerspruch in `docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md` VIS-02 wurde anhand
   der Rohdaten bereinigt. Dort stehen jetzt je Theme 216 Messungen aus
   162 Showcase, 5 Dialog, 13 Flyout und 36 Zustandsmessungen aus 30
   Zustandsproben (26 interaktive + 4 Flyout) sowie insgesamt
   7 × 216 = 1.512 Messungen; alle sieben Themes sind bestätigt.
5. **Grenzen:** PR #24 wurde am 20.12.2026 nach Owner-Abnahme in `main`
   gemergt (Merge-Commit `10b7990`); keine Selbstfreigabe; P04-05+ bleibt bis
   zur ausdrücklichen Owner-Freigabe gesperrt.
