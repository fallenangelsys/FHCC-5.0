# FHCC 5.0 – Prüfbericht P04-04 Komponentenbibliothek

Stand: 20.12.2026 · Phase 04 · **P04-04 umgesetzt und zur unabhängigen
Kontrolle vorgelegt** · **unabhängige Kontrolle und Owner-Abnahme der
Komponenten ausstehend** · **P04-05 und alle nachfolgenden Arbeitspakete
gesperrt**

Bezug: [Phase-04-Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md) §3.5/§4,
[Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) (VIS-01, VIS-02, VIS-06,
F-17, F-18, F-19, ACC-01, ACC-04, ACC-05, ACC-06, ACC-07, ACC-09, ACC-12),
[Komponentenmatrix](KOMPONENTENMATRIX.md),
[komponenten-checks.json](komponenten-checks.json).

## 1. Freigabe und Umfang

Der Owner hat am 20.12.2026 die **F3-Teilabnahme ausschließlich für P04-03**
auf Grundlage des unabhängig kontrollierten Stands
`c2ea925b115af58cc23719ecd6dc46913f1ebaed` erteilt. Die Nachbesserungen
F3-AUD-01 bis F3-AUD-04 sowie F3-NK-01 und F3-NK-02 wurden akzeptiert; die
Restrisiken wurden für den begrenzten Entwicklungsumfang akzeptiert und bleiben
verbindlich nachzuverfolgen. Zusätzlich wurden die Folgeauflagen
**F3-FOLLOW-01**, **F3-FOLLOW-02** und **F3-FOLLOW-03** verfügt und
**ausschließlich P04-04 – Komponentenbibliothek** freigegeben.

Umgesetzt wurde ausschließlich P04-04 auf dem Stand `c2ea925` (Arbeitsbaum,
noch kein Commit/Pull Request). Nicht umgesetzt: P04-05 oder spätere
Arbeitspakete, IAM-/Core-Engine-/Modulkonzepte, produktive Discord-Aktionen,
Datenbankoptimierung, Legacy-Migration, Änderungen an der produktiven
FHCC-4.2-Installation oder an Systemeinstellungen.

**Unverändert:** Design-Master (SHA-256
`44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes), Token-Werte, Farben/Schriften/Animationen des Masters,
bestehende P04-03-Funktionalität.

## 2. Umsetzung

### 2.1 Zentrale, typisierte Bibliothek

Neuer Ordner `apps/desktop/src/components/ui-kit/` mit strikt typisierten
Komponenten und einem zentralen Export (`index.ts`):

| Datei | Inhalt |
| --- | --- |
| `Icon.tsx` | typisierte Icon-Auswahl mit SVG-Pfaden aus dem Master (`aria-hidden`, `currentColor`) |
| `Button.tsx` | `Button` (primär/sekundär/Text, klein, Icon, Ladezustand), `IconButton` (Pflicht-Label), `SearchButton` |
| `Field.tsx` | `Field` (Label, Hinweis, Fehler mit `role="alert"`), `TextInput`, `TextArea`, `Select`, `Switch` (echte Checkbox, `role="switch"`) |
| `Status.tsx` | `Pill`, `StatusChip` (Punkt + Text), `FavoriteButton` (`aria-pressed`), `StatusDot` |
| `Card.tsx` | `Card`, `Metric`, `ModuleTile` (Karten-/Listenlayout), `CategoryButton` (`aria-pressed`) |
| `Feedback.tsx` | `NoticeBox` (info/warn/error/neutral), `EmptyState`, `Toast` (3,2 s, `role="status"`), `RetryAction` sowie kompatible `ErrorNotice`/`InfoNotice`/`UnknownValue` |
| `Overlay.tsx` | `Dialog` (Fokusfalle, Escape, Fokus-Rückgabe, `aria-modal`), `Flyout` (Pfeiltasten/Home/End/Escape, `inert`/`aria-hidden` im Ruhezustand) |
| `DataDisplay.tsx` | `DataTable` (Caption, `aria-sort`, Leerzustand), `List`, `ListRow`, `ViewToggle`, `Tabs` (segmentiert/navigation), `FileUpload` (nativer Datei-Input, Fokusrahmen, Fehlertext) |
| `ui-kit.css` | alle Komponentenstile ausschließlich über Design-Tokens; keine Farbwerte, keine externen Ressourcen |

`apps/desktop/src/components/ui.tsx` exportiert die bisherigen Phase-03-Bausteine
weiter aus der zentralen Bibliothek (keine doppelte Umsetzung). Die bestehenden
Seiten bleiben unverändert funktionsfähig.

### 2.2 Einbindung in der Oberfläche

- `src/main.tsx` bindet `ui-kit.css` nach den bisherigen Basisstilen ein.
- Neue Route `/components` (`src/pages/ComponentsPage.tsx`) zeigt eine
  technische Komponenten-Showcase mit allen Zuständen (Standard, deaktiviert,
  Lade-/Busy, Fehler, Leerzustand) und allen Komponenten. Die Theme-Wahl läuft
  über das bestehende Design-Auswahlfeld der Kopfleiste (P04-03).
- Die Showcase ist **keine** endgültige Ansicht und keine Navigation nach
  P04-06; sie ist Prüf- und Nachweisfläche für P04-04.
- Alle Stile verwenden die Variablen aus `@fhcc5/design-tokens`; ein
  Theme-Wechsel wirkt ohne Codeänderung auf alle Komponenten.

### 2.3 Nachweiswerkzeug

- `scripts/check-components.mjs` (Skript `npm run components:check`):
  7 statische Prüfungen und 6 Browserprüfungen mit Chrome Headless/CDP gegen
  die gebaute Oberfläche (`apps/desktop/dist`, lokale Prüf-Bridge, keine
  externen Hosts).
- Ausgaben: [`komponenten-checks.json`](komponenten-checks.json),
  [`reports/screenshots/komponenten/`](../screenshots/komponenten/index.html)
  mit `manifest.json` (SHA-256 je Aufnahme) und Galerie.
- Die Komponentenmatrix steht in
  [`KOMPONENTENMATRIX.md`](KOMPONENTENMATRIX.md).

## 3. Prüfergebnisse (lokal, 20.12.2026)

| Prüfung | Ergebnis | Inhalt |
| --- | --- | --- |
| `npm run components:check` | **13/13 bestanden** | 7 statische + 6 Browserprüfungen (Details §3.1, §4, §5) |
| `npm run test:unit` (Vitest) | **101/101 bestanden**, 11 Dateien | inkl. 10 neuer Tests in `Komponenten.test.tsx`; 91 bestehende Tests unverändert grün |
| `npm test` (Node) | **27/27 bestanden** | u. a. Design-Token-Artefakte, Docs, Prototypen, Secret-Muster |
| `npm run test:process` | **5/5 bestanden** | Phase-03-Prozess-/IPC-Tests (unverändert) |
| `npm run theme:check` | **13/13 bestanden** | P04-03-Regression: 7 Themes, Bewegungsmechanik, Offline/Laden, 10 Screenshots (Nachweise danach auf den committeten Stand zurückgesetzt) |
| `npm run typecheck` | grün | Pakete, Engine, Desktop-Frontend strict |
| `npm run build -w @fhcc5/desktop` | grün | Vite-Build mit Token-CSS, Schriften und Komponenten-CSS |
| `npm run verify` | grün | Syntax (44 JS), JSON (56), Lint 0 Fehler/4 vorbestehende Warnungen, Docs, Node-Tests, Prototypen, Secret-Scan |
| `npm run lint` | 0 Fehler, 4 vorbestehende Warnungen | alle 4 Warnungen in Dateien von vor P04-04 (`prototypes/...`, `scripts/inventory-existing.mjs`); keine neue Warnung |
| Design-Master | unverändert | SHA-256 `44ee7baa…c202d`, 348.905 Bytes |

Nach den Dokumentationsänderungen zu P04-04 (dieser Bericht,
Komponentenmatrix, Plan/Prüfplan/OFFENE-PUNKTE/FRONTEND/CHANGELOG,
CONFIGURATION/P04-03-Bericht): `check:docs` **61 Markdown-Dateien, 581 relative
Links** grün, `check:json`, `lint`, `check:secrets -- --no-gitleaks` und
`npm run verify` erneut grün. Mit den zusätzlichen Prüfstandsdokumenten
(20.12.2026): `check:docs` **67 Markdown-Dateien, 617 relative Links**,
`check:json` 58 JSON-Dateien gültig, Lint 0 Fehler/4 vorbestehende Warnungen,
Komponententests 101/101.

### 3.1 Statische Prüfungen (`components:check`)

| ID | Prüfung | Ergebnis |
| --- | --- | --- |
| COMP-STAT-01 | Design-Master unverändert (SHA-256) | bestanden |
| COMP-STAT-02 | Zentrale Komponentendateien vollständig vorhanden | bestanden (10/10) |
| COMP-STAT-03 | Alle geforderten Komponenten zentral exportiert | bestanden (27/27 Exporte) |
| COMP-STAT-04 | Komponenten-CSS nutzt ausschließlich Design-Tokens; keine Farbwerte, keine externen Ressourcen | bestanden (24 verwendete Token-Variablen, 0 Farbwerte, 0 unbekannte Variablen) |
| COMP-STAT-05 | Keine parallele Ablage (`localStorage`/`sessionStorage`) und keine Netzwerkaufrufe in der Bibliothek | bestanden |
| COMP-STAT-06 | Sichtbarer Fokus (`:focus-visible`) und `prefers-reduced-motion` geregelt | bestanden |
| COMP-STAT-07 | Master-nahe Komponentenklassen abgedeckt | bestanden |

### 3.2 Komponententests (`Komponenten.test.tsx`, 10 Tests)

1. Button-Varianten und Zustände; deaktiviert/geschäftigt verhindern Klicks;
   `aria-label` am Icon-Button, Kürzel an der Such-Schaltfläche.
2. Status-Chip, Pill und Favoritenstern mit `aria-pressed`.
3. Felder mit Label, Hinweis, Fehler (`role="alert"`), Auswahl und Schalter
   (`role="switch"`, Tastaturbedienung über die Checkbox).
4. Datei-Upload: akzeptierte Dateitypen, Fehlertext, Dateiauswahl-Callback.
5. Karte, Kennzahl, Modulkachel mit Favorit/Öffnen, Kategorie-Schaltfläche.
6. Hinweisbox-Rollen, Leerzustand und Toast mit 3,2-s-Timer.
7. Tabelle mit Caption/`aria-sort`/Leerzustand und Liste.
8. Tabs und Ansichtsumschalter: Pfeiltasten, Fokus, `aria-selected`/
   `aria-pressed`.
9. Dialog: Fokus im Dialog, Fokusfalle bei Tab/Shift+Tab, Escape schließt,
   Fokus kehrt zum Auslöser zurück.
10. Flyout: offen bedienbar per Pfeiltasten/Home, Escape schließt, im
    Ruhezustand `aria-hidden="true"`/inert.

## 4. Kontrastprüfung gemäß A-11 (VIS-02, ACC-07)

**Methode:** Chrome Headless/CDP, gebaute Oberfläche `apps/desktop/dist`,
Route `#/components`, 1440 × 900, DPR 1, `prefers-reduced-motion:
no-preference`, lokale Prüf-Bridge. Für jedes der sieben Themes wird nach dem
Theme-Wechsel der Endzustand abgewartet (Übergänge bis 0,36 s). Gemessen wird
jede gerenderte Textposition der Komponenten (sichtbare Textknoten in
Showcase, geöffnetem Dialog und geöffnetem Flyout), mit effektiver
Hintergrundfarbe (Alpha-Schichtung bis zur soliden Komponentenfläche),
tatsächlicher Schriftfarbe, Schriftgröße und -gewicht. Grenze: 4,5:1 normal,
3:1 für großen Text (≥ 24 px oder ≥ 18,66 px fett). Auch deaktivierte Zustände
werden geprüft und bestehen.

| Theme | Textpositionen | Fehler | kleinster Wert |
| --- | --- | --- | --- |
| Base | 170 | 0 | 4,96:1 |
| Cotton Candy | 170 | 0 | 4,63:1 |
| Forest | 170 | 0 | 6,74:1 |
| Galaxy | 170 | 0 | 4,58:1 |
| Orange | 170 | 0 | 4,67:1 |
| Sky | 170 | 0 | 4,73:1 |
| Sunrise | 170 | 0 | 5,12:1 |
| **Gesamt** | **1.190** | **0** | **4,58:1 (Galaxy)** |

Je Theme entfallen 170 Positionen auf 152 in der Showcase, 5 im Dialog und 13
im Flyout. Zusätzlich prüft COMP-BR-01 je Theme, dass Showcase-Hintergrund,
Karte, Kachel, Kennzahl und Primärbutton tatsächlich die Token-Werte des
jeweiligen Schemes verwenden (7 × 7 Farbvergleiche bestanden), und COMP-BR-02
die geladene Schrift DM sowie fehlenden waagerechten Überlauf.

**Grenze dieser Abnahme:** Die Messung deckt die in der Komponenten-Showcase
gerenderten Positionen ab (inkl. Dialog/Flyout). Kontraste an späteren
App-Positionen (Rahmen/Navigation, Sternenfeld, Moduldetailseiten, Editoren,
Studios, Accounts, System, Footer) bleiben **verpflichtend offen** und werden
in P04-06 bis P04-11 nachgewiesen. VIS-02 und ACC-07 sind damit weiterhin
**teilweise**, nicht abschließend bestanden.

## 5. Visuelle Nachweise und Sichtprüfung

Galerie: [`reports/screenshots/komponenten/index.html`](../screenshots/komponenten/index.html),
Manifest mit SHA-256:
[`manifest.json`](../screenshots/komponenten/manifest.json).
Gebaute Oberfläche mit lokaler Prüf-Bridge, synthetische Daten, keine echte
Engine-/Discord-Verbindung.

| Datei | Inhalt | Größe |
| --- | --- | --- |
| `base.png` | Showcase, Theme Base | 1440 × 4122 |
| `cotton-candy.png` | Showcase, Theme Cotton Candy | 1440 × 4122 |
| `forest.png` | Showcase, Theme Forest | 1440 × 4122 |
| `galaxy.png` | Showcase, Theme Galaxy | 1440 × 4122 |
| `orange.png` | Showcase, Theme Orange | 1440 × 4122 |
| `sky.png` | Showcase, Theme Sky | 1440 × 4122 |
| `sunrise.png` | Showcase, Theme Sunrise | 1440 × 4122 |
| `dialog-base.png` | geöffneter Dialog, Theme Base | 1440 × 900 |
| `flyout-base.png` | geöffnetes Flyout, Theme Base | 1440 × 900 |

**Sichtprüfung (manuell durchgeführt):** `base.png`, `sunrise.png`,
`dialog-base.png` und `flyout-base.png` wurden gesichtet. Alle Komponenten
sind sichtbar, Theme-Farben und DM Sans werden verwendet, Text ist nicht
abgeschnitten, das Listenlayout der Modulkachel ist einzeilig, Dialog und
Flyout liegen lesbar über der Seite. Die übrigen Theme-Aufnahmen
(`cotton-candy`, `forest`, `galaxy`, `orange`, `sky`) wurden nicht einzeln
mit den Augen geprüft; ihre Tokens, Kontraste und Dateiexistenz sind
programmatisch belegt (COMP-BR-01/03/06). Eine vollständige VIS-08-Sichtprüfung
durch Owner/Prüfer bleibt offen.

## 6. Barrierearmut, Tastatur und Fokus

**Umgesetzt und automatisiert geprüft:**

- sichtbarer Fokus über `:focus-visible` mit `3px solid var(--fh-action-outline)`
  (Token-Wert, in allen sieben Themes Teil der Kontrastprüfung der
  Fokusprüfungen aus P04-02),
- semantische Schaltflächen mit zugänglichen Namen; `IconButton` verlangt ein
  Pflicht-Label, `FavoriteButton` setzt `aria-pressed`,
- Formularfelder mit sichtbarem Label (`htmlFor`/`id`), Hinweis und
  Fehlermeldung (`role="alert"`, `aria-invalid`),
  `Switch` als echte Checkbox mit `role="switch"`,
- `Dialog`: `role="dialog"`, `aria-modal`, `aria-labelledby`, Fokusfalle per
  Tab/Shift+Tab, Escape schließt, Fokus kehrt zum Auslöser zurück (Vitest und
  Browserprüfung COMP-BR-04),
- `Flyout`: Escape, Pfeiltasten, Home/End, `aria-hidden`/inert im Ruhezustand
  (Vitest und Browserprüfung COMP-BR-04),
- `Tabs` und `ViewToggle`: Pfeiltasten/Home/End, Fokusführung,
  `aria-selected`/`aria-pressed`/`aria-current`,
- `FileUpload`: nativer, fokussierbarer Datei-Input mit Fokusrahmen über
  `:focus-within`,
- `Toast`: `role="status"`, Schließen per Tastatur,
- reduzierte Bewegung: `prefers-reduced-motion` und `html[data-motion="off"]`
  deaktivieren Übergangs-/Hover-Transformationen.

**Nicht durchgeführt / offen:** Screenreader-Prüfung (ACC-10, NP-04), Reflow
bei 200 % Zoom (ACC-11/R-06), vollständige Tastaturprüfung aller späteren
Ansichten (ACC-02, ACC-12), Fokus nach Neuzeichnen in späteren Ansichten
(ACC-05), echte Tauri-/WebView2-App-Prüfung. Die Browserprüfung nutzt die
gebaute Web-Oberfläche mit lokaler Prüf-Bridge, nicht die Tauri-App.

## 7. Folgeauflagen aus der F3-Teilabnahme P04-03

| Auflage | Stand 20.12.2026 | Nachweis/Grundlage |
| --- | --- | --- |
| F3-FOLLOW-01 | **offen** – serverseitige Absicherung gegen Inhaltsänderungen bei identischer Revision vor produktiver Modulkonfigurationsspeicherung | nicht Teil von P04-04; bleibt verbindlich nachzuverfolgen (produktive Konfigurationsarchitektur) |
| F3-FOLLOW-02 | **offen** – deterministische Tests für Backup-Zwischenfehler, parallele Speichervorgänge und Verbindungsabbrüche vor produktiver Freigabe der Konfigurationsarchitektur | nicht Teil von P04-04; bleibt verbindlich nachzuverfolgen |
| F3-FOLLOW-03 | **umgesetzt** – Screenshot- und Linkanzahlen im [P04-03-Prüfbericht](P04-03-PRUEFBERICHT.md) korrigiert (10 Screenshots, 534 relative Links im damaligen Prüflauf); Backup-Garantien in [CONFIGURATION.md](../../docs/architecture/CONFIGURATION.md) §3 um Grenzen und Nicht-Garantien präzisiert | siehe §8 |

## 8. Dokumentationskorrekturen (F3-FOLLOW-03)

- [P04-03-Prüfbericht](P04-03-PRUEFBERICHT.md) §2.3 nennt jetzt 10 Screenshots
  (7 Themes, Einstellungen, Offline- und Ladeanzeige) statt 8; §8.5 nennt
  534 relative Links statt 530 (tatsächlicher Wert des damaligen
  `check:docs`-Laufs mit 59 Markdown-Dateien).
- [CONFIGURATION.md](../../docs/architecture/CONFIGURATION.md) §3 präzisiert
  die Backup-Garantien: atomarer Write, gültiges Backup, gültige Hauptdatei
  auch bei Fehler zwischen Backup- und Hauptschreiben, keine automatische
  Wiederherstellung beschädigter Dateien. Ausdrücklich als **Grenzen**
  benannt: nur eine einzelne Sicherungsdatei (keine Versionierung), Atomik
  setzt die Rename-Semantik des Dateisystems voraus, kein Schutz gegen
  Hardware-/Medienfehler oder externe Manipulation; der Zwischenfehler ist
  nicht deterministisch injiziert getestet (F3-FOLLOW-02).

## 9. Offene Befunde, nicht geprüfte Anforderungen und Restrisiken

**Offene Befunde:** keine blockierenden Befunde in P04-04. Festgestellt und
dokumentiert:

- **N-01 (niedrig, Testtiefe):** Die Browserprüfung misst Kontraste an den
  Showcase-Positionen; Hover-/Fokus-Zwischenzustände werden nicht als eigene
  Farbpaare vermessen (Fokusrahmen ist über Token/Regel statisch geprüft,
  Hover-Zustände über Token-Kontrastwerte und Sichtprüfung, nicht über
  gerenderte Messung). Nachholen mit P04-09/P04-11.
- **N-02 (niedrig, Komponentenabgrenzung):** `Tabs`/`ViewToggle` und `Flyout`
  implementieren Pfeiltasten-Fokusführung; die vollständige Einbindung in
  Rahmen/Navigation/Suche folgt erst mit P04-06 und wird dort erneut geprüft.
- **N-03 (niedrig, visuelle Abweichung):** Die Showcase ist eine
  Prüfanordnung und keine Master-Ansicht; ein Pixelvergleich gegen den Master
  (VIS-01, VIS-03, VIS-06, VIS-08) ist nicht möglich/beabsichtigt. Die
  Komponenten orientieren sich an den Master-Klassen und -Tokens.

**Nicht geprüfte Anforderungen (ausdrücklich offen):** VIS-01 bis VIS-08 auf
App-Ebene, S-01 bis S-06, vollständige Funktionsprüfungen F-01 bis F-24,
Responsive-Matrix R-01 bis R-06, Tastatur-/Barrierefreiheitsprüfung ACC-01 bis
ACC-12 (insb. ACC-10 Screenreader, ACC-11 Zoom), D-01 bis D-04/T-01/T-02,
P-01 bis P-08, SEC-01 bis SEC-12 für die spätere App, echte Tauri-/WebView2-
Prüfung. Für P04-04 selbst gilt: Komponenten-Tests und Showcase-Browserprüfung
bestanden; die unabhängige Kontrolle und die Owner-Abnahme der Komponenten
stehen aus.

**Akzeptierte Restrisiken aus P04-03 (weiter nachzuverfolgen):** R-01
Inhaltsänderung bei identischer Revision ohne Neuladen (F3-FOLLOW-01), R-02
Backup-Zwischenfehler nur statisch begründet (F3-FOLLOW-02), R-03 einzelne
`.bak`-Datei ohne Versionierung.

**Neue Restrisiken P04-04:** Kontrastabdeckung nur für Showcase-Positionen
(siehe §4); Komponenten-Showcase ist keine endgültige Ansicht; alle
Komponenten bleiben ohne Engine und ohne Netzwerk bedienbar.

## 10. GitHub-/CI-Status und Abgrenzung

- Ausgangsstand: `main` `c2ea925b115af58cc23719ecd6dc46913f1ebaed`.
- Die Änderungen dieses Arbeitspakets liegen lokal im Arbeitsbaum; es wurde
  **kein Commit, kein Push und kein Pull Request** angelegt und kein CI-Lauf
  beansprucht. Der GitHub-/CI-Nachweis ist nach einer gesonderten
  Commit-/PR-Freigabe nachzutragen.
- Keine Änderung an der produktiven FHCC-4.2-Installation, keine
  Discord-/Engine-Aktionen, keine Systemeinstellungen, keine Legacy-Migration,
  keine Datenbankoptimierung, kein P04-05+.

## 10a. Nachtrag Prüfstand (20.12.2026, keine Funktionsänderung)

P04-04 wurde zur unabhängigen Kontrolle vorläufig entgegengenommen (keine
fachliche Abnahme, keine Freigabe von P04-05). Der vollständige Prüfstand ist
unter [P04-04-PRUEFSTAND.md](P04-04-PRUEFSTAND.md) gebündelt:
[Git-Diff](P04-04-GIT-DIFF.patch) und
[Dateimanifest](P04-04-DATEIMANIFEST.json),
[Master-Abdeckung](P04-04-MASTER-ABDECKUNG.md),
[Zustandsmatrix](P04-04-ZUSTANDSMATRIX.md),
[Bridge-Grenzen](P04-04-BRIDGE-GRENZEN.md),
[Umfangsaudit](P04-04-UMFANGSAUDIT.md) und
[Commit-/PR-Plan](P04-04-COMMIT-PR-PLAN.md). Das Prüfskript
`scripts/check-components.mjs` gibt jetzt zusätzlich die vollständigen
Rohdaten der 1.190 Kontrastmessungen in
[P04-04-kontrastmessungen.json](P04-04-kontrastmessungen.json) aus (je Theme
170 = 152 Showcase + 5 Dialog + 13 Flyout; 0 Fehler; min. 4,58:1). Das ist eine
reine Nachweiserweiterung; Komponenten, Styles, App-Verhalten und
Test-Assertions sind unverändert. Es wurde kein Commit, Push oder Pull Request
angelegt; die neuen offenen Prüfstandsbefunde N-04..N-07 sind in der
Zustandsmatrix dokumentiert und nicht eigenmächtig korrigiert.

## 11. Status

P04-04 – Komponentenbibliothek ist **umgesetzt und vorgelegt**. Die
unabhängige Kontrolle und die anschließende **Owner-Abnahme der Komponenten**
stehen aus. **P04-05 und alle nachfolgenden Arbeitspakete bleiben bis zur
gesonderten Owner-Freigabe gesperrt.**
