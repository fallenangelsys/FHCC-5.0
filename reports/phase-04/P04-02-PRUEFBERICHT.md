# P04-02 – Prüfbericht Design-Tokens

**Status:** P04-02 abgeschlossen; Nachbesserungen aus der unabhängigen F2-Kontrolle (F2-AUD-01 bis F2-AUD-03) eingearbeitet und erneut zur unabhängigen Kontrolle vorgelegt.
**F2-Abnahme:** ausstehend. **P04-03 oder spätere Arbeitspakete:** nicht begonnen.
**Datum:** 19.12.2026

## 1. Auftrag und Abgrenzung

Grundlage ist die Owner-Bestätigung von F0 mit der ergänzenden Auflage AUD-01
und der ausschließlichen Entwicklungsfreigabe für **P04-02 – Design-Tokens**.
Umgesetzt wurde ausschließlich P04-02:

- alle sieben originalen StarryNight-Farbschemata vollständig übernommen,
- relevante Design-Tokens aus dem **unveränderten** HTML-Design-Master extrahiert,
- DM Sans Regular/Bold bytegenau übernommen und Lizenzhinweise vollständig geführt,
- Farben, Abstände, Radien, Schatten, Typografie, Fokuszustände und
  Bewegungsparameter dokumentiert,
- Kontrastprüfung gemäß A-11 an tatsächlich gerenderten Positionen der
  Token-Vorschau durchgeführt (soweit im Arbeitspaket möglich),
- vollständige Token-Matrix mit Quellenzeilen erstellt,
- automatisierte Tests, reproduzierbare Nachweise und visuelle
  Vergleichsansichten bereitgestellt,
- Abweichungen und offene Befunde transparent dokumentiert.

**Nicht Teil von P04-02:** Komponenten, Rahmen/Navigation, Theme-Mechanik
(P04-03), Sternenfeld/Animationen (P04-05), Einbau in `apps/desktop` (F5/P04-10),
fachliche Feldimplementierung (Phase 06), fachliche Feldmetadaten (AUD-01).
Es wurden keine visuellen Änderungen und keine Vereinfachungen am Master
vorgenommen. Die 521 Bestandsfelder sind kein Bestandsnachweis einer
funktionalen Obergrenze; es wurden keine Feldtypen, Validierungen,
feldspezifischen Abhängigkeiten oder Registerzuordnungen erfunden.

## 2. Ergebnisübersicht

| Prüfbereich | Ergebnis |
| --- | --- |
| Design-Master unverändert | **bestanden** – SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`, 348.905 Bytes |
| StarryNight-Schemes | **7/7** (`Base`, `Cotton-candy`, `Forest`, `Galaxy`, `Orange`, `Sky`, `Sunrise`) |
| Farbwerte | **364/364** (7 × 52: 23 `--spice-*` + 29 `--fh-*`), JS und CSS 0 Abweichungen |
| Gerenderte Token-Gleichheit (VIS-01, Token-Ebene) | **364/364** CSS-Variablen + **7/7** kontextabhängiges `--fh-label-scrim` in der Vorschau exakt gleich, 0 Abweichungen (0 Toleranz) |
| Schriften | DM Sans Regular 400 (56.344 B) und Bold 700–900 (56.268 B), bytegenau, im Browser geladen |
| Token-Kategorien | 23 Basistokens, 1 responsives Basistoken (`--rail`, 2 Varianten), 1 kontextabhängiges Token (`--fh-label-scrim`), 53 Farb-Literale, 37 Abstands- + 6 Fluid-Tokens, 28 Radien, 17 Schatten, 6 Effekte, 35 Schriftgrößen, 9 Gewichte, 13 Zeilenhöhen, 13 Laufweiten, 12 Fokusregeln, 17 Übergänge, 23 Animationen, 10 Keyframes, 21 Dauer-Tokens, 9 JS-Bewegungsparameter, 9 Reduced-Motion-Regeln |
| Kontrast Token-Paare (4,5:1) | **63/63** Prüfungen bestanden, 0 Fehler |
| Kontrast Text über Himmel (A-11, VIS-02-Teilnachweis) | **63/63** Positionsprüfungen bestanden, 0 Fehler; kleinster Wert 5,09:1 (Galaxy) |
| Fokusring-Kontrast (3:1, zusätzlich) | **21/21** Prüfungen bestanden, 0 Fehler |
| Deterministische Screenshots (AUD-02) | **7/7** bei erneutem Laden byteidentisch, 1440×900 |
| Automatisierte Prüfungen | `scripts/check-design-tokens.mjs`: **15/15 bestanden**; Vitest **63/63**; Node-Tests **27/27**; Typprüfung grün; Lint 0 Fehler (4 vorbestehende Warnungen); Secret-Scan sauber |
| Offene Befunde | 5 dokumentierte Befunde/Abgrenzungen (Abschnitt 10), keine offenen Kontrastfehler |

## 3. Token-Matrix und Nachweise

| Nachweis | Inhalt |
| --- | --- |
| [`TOKEN-MATRIX.md`](TOKEN-MATRIX.md) | Vollständige Matrix: alle 52 Farbtokens × 7 Schemes, effektive Basistokens, responsive Basistokens (`--rail`), kontextabhängige Tokens (`--fh-label-scrim`), Farb-Literale, Abstände, Radien, Schatten, Effekte, Typografie, Fokusregeln, Bewegung, ausgeschlossene Altregeln – jeweils mit Quellzeile und Verwendung |
| [`design-tokens.json`](design-tokens.json) | Maschinenlesbare Nachweiskopie; identisch mit `packages/design-tokens/src/generated/tokens.json` |
| `packages/design-tokens/styles/tokens.css` | CSS-Variablen: 7 Schemes (`[data-fh-scheme="…"]`), Basistokens, extrahierte Skalen (`--fh5-*`), `@font-face` DM Sans |
| [`design-token-checks.json`](design-token-checks.json) | Maschinelle Nachweise: 15 Prüfungen, 7 Scrim-Werte gegen den Master, 63 Kontrastpaare, 63 Himmelspositionen, 21 Fokusprüfungen (3 je Scheme), Screenshot-Hashes, Befunde |
| [`token-vorschau/index.html`](token-vorschau/index.html) | Visuelle Token-Vorschau mit Scheme-Umschaltung (7 Schemes) |
| [`../screenshots/design-tokens/index.html`](../screenshots/design-tokens/index.html) | Vergleichsgalerie: Master-Referenz und Token-Vorschau je Scheme; `manifest.json` mit Hashes |
| `packages/design-tokens/THIRD-PARTY-NOTICES.md` | StarryNight/Shooting-Star-MIT-Hinweis und DM-Sans-OFL-1.1-Hinweis mit Volltext |
| `scripts/build-design-tokens.mjs` | Deterministische Extraktion aus dem Master (`--check` prüft auf Abweichungen) |
| `scripts/build-token-preview.mjs` | Erzeugt die Token-Vorschau deterministisch (`--check` prüft auf Abweichungen) |
| `scripts/check-design-tokens.mjs` | Statische + Chrome-Headless-Prüfung (CDP), Kontrast, Determinismus, Screenshots, Galerie |

Die Extraktion liest den Master nur. JS-Objekte (`STARRY_SCHEMES` L1175,
`FHCC_THEME_TOKENS` L1182) und CSS-Regeln (L197, L198–L204) wurden gegeneinander
geprüft: **0 Abweichungen**. Die frühere Hellmodus-Regeln (L38, L54) sind im
Master nicht erreichbar und gemäß A-03/A-09 ausgeschlossen; sie sind in der
Matrix separat als ausgeschlossen dokumentiert.

## 4. StarryNight-Farbschemata

Alle 7 Schemes enthalten exakt 23 `--spice-*`- und 29 `--fh-*`-Werte. Die
vollständige Wertetabelle steht in [`TOKEN-MATRIX.md`](TOKEN-MATRIX.md) §2.
Zusätzlich führt der Master das kontextabhängige Token `--fh-label-scrim`
außerhalb der JS-Schemes: `transparent` in `:root` (L482), `rgb(0 0 0 / 58%)`
für Galaxy, Orange und Sky (L483–L485), verwendet als Hintergrund exponierter
Labels (L486–L494, 8 Selektoren). Die Vorschau bildet dieses Scrim in
Galaxy/Orange/Sky nach. Das responsive `--rail` ist mit Basiswert 250px (L37)
und den Medienabfrage-Werten 278px (L46, `min-width:1650px`) sowie 212px (L47,
`max-width:1150px`) dokumentiert und im Token-CSS enthalten.
Die CSS-Ausgabe enthält Base als Standard in `:root` und die übrigen sechs
Schemes unter `[data-fh-scheme="<Name>"]`; die Theme-Auswahl und Persistenz
sind nicht Teil von P04-02 (P04-03, F2/F3).

## 5. Typografie und Lizenzen

| Schrift | Gewicht | Datei | Bytes | SHA-256 |
| --- | --- | --- | ---: | --- |
| DM Sans Regular | 400 | `packages/design-tokens/assets/fonts/DMSans-Regular.ttf` | 56.344 | `20ccb90498d8ca511bb0be31a74eccd5f29fbe1161852ef72781b703929e98ec` |
| DM Sans Bold | 700–900 | `packages/design-tokens/assets/fonts/DMSans-Bold.ttf` | 56.268 | `3764a2ce62fa95596c3315c1a0ca379e7cf827ed397c97fc036925b9b20b74dc` |

- Beide Dateien sind bytegleich mit den Base64-`@font-face`-Blöcken des Masters
  (L35, L36); Metadaten nennen Version 4.004, Copyright 2014 The DM Sans Project
  Authors und **SIL Open Font License 1.1**.
- Fließtextschrift im Master: `DM,system-ui,sans-serif` aus
  `font:15px/1.45 DM,system-ui,sans-serif` (L39).
- Die Schriften wurden im Browser tatsächlich geladen (Regular 400 und Bold
  700–900, Status `loaded`; `document.fonts.check` jeweils `true`).
- Lizenzhinweise: `packages/design-tokens/THIRD-PARTY-NOTICES.md` enthält den
  unveränderten StarryNight-/Shooting-Star-MIT-Hinweis aus dem Masterkopf
  (L4–30), die DM-Sans-Metadaten sowie den vollständigen OFL-1.1-Text.
- Die App-eigene Drittteil-Lizenzdatei bleibt Aufgabe von P04-10 (A-07).

## 6. Weitere Tokengruppen (Auszug und Methode)

Alle Werte und Quellzeilen stehen vollständig in [`TOKEN-MATRIX.md`](TOKEN-MATRIX.md).

- **Basistokens (23):** effektive `:root`-Kaskade aus L37/L53/L115–123/L206,
  darunter `--sky-grad`, `--panel`, `--ink`, `--muted`, `--stroke`, `--shadow`
  (`0 12px 35px #00000029`), `--ease` (`cubic-bezier(.2,.72,.24,1)`), `--radius`
  (`22px`). Drei Tokens sind im Master nicht referenziert (`--warning`,
  `--sky-glow`, `--sky-star`); sie sind mit 0 Verwendungen dokumentiert.
- **Responsive Basistokens (1):** `--rail` mit Basiswert `250px` (L37) und
  Medienabfrage-Varianten `278px` (`@media(min-width:1650px)`, L46) und `212px`
  (`@media(max-width:1150px)`, L47); in `tokens.css` als `@media`-Regeln.
- **Kontextabhängige Tokens (1):** `--fh-label-scrim` (Standard `transparent`
  L482; Override `rgb(0 0 0 / 58%)` für Galaxy/Orange/Sky L483–L485;
  Verwendung L494 in 8 Selektoren, 1 `var()`-Referenz).
- **Farb-Literale (53):** feste Werte außerhalb der Scheme-Variablen (z. B.
  Schatten, Overlays, Weiß) inklusive `rgb(0 0 0 / 58%)` des Scrims (L484), mit
  Vorkommen und Quellzeilen; nicht eigenmächtig umbenannt oder geändert.
- **Abstände (37 px-Tokens + 6 Fluid-Werte):** Pixel-Komponenten aus allen
  `padding*`-, `gap*`- und `margin*`-Deklarationen; `clamp()`-Werte separat.
  `0`, `auto`, `inherit` sind keine Tokens.
- **Radien (28):** alle `border-radius*`-Werte inkl. `50%`, `22px`, `12px`,
  `11px`, `var(--radius)`; `0` ausgenommen.
- **Schatten (17) und Effekte (6):** alle `box-shadow`-, `backdrop-filter`-,
  `filter`- und `text-shadow`-Werte.
- **Typografie:** 35 Größen (8–64 px und `clamp(...)`), 9 Gewichte (400–900),
  13 Zeilenhöhen (`.98`–`1.55`, inkl. `1.45` aus der Body-Kurzschrift), 13
  Laufweiten (`-.07em` bis `.16em`), Texttransformationen, Font-Kurzschriften.
- **Fokus (12 Regeln):** alle `:focus`-, `:focus-visible`- und
  `:focus-within`-Regeln mit Outline/Border/Box-Shadow, u. a. global
  `outline:3px solid var(--accent)` mit Offset 3px (L39), Aktions-Elemente mit
  `2px solid var(--fh-action-outline)` (L232/L310/L474/L513), Seite/Navigation
  mit `--fh-page-ink` (L176/L211/L498), Eingabefokus mit `border-color` und
  `box-shadow` (L84).
- **Bewegung:** 17 Übergänge, 23 Animationseinträge, 10 Keyframes, 21
  Dauer-Tokens (0 ms bis 5000 ms), 3 Easing-Werte (`ease`, `linear`,
  `var(--ease)` → `cubic-bezier(.2,.72,.24,1)`), 9 JS-Parameter (4 Meteore,
  Anfangsdauer 3–5 s, Anfangsverzögerung 0–6 s, Wiederholdauer 3–6 s, Easing
  linear; Flyout-Hover 85 ms/170 ms; Resize-Debounce 150 ms; Motion-Toggle),
  9 Reduced-Motion-Regeln (`prefers-reduced-motion: reduce`, `data-motion=off`).
  Die Werte sind aus dem Master extrahiert und nicht verändert.

## 7. Kontrastprüfung A-11 (soweit im Arbeitspaket möglich)

Die Prüfung erfolgte in **Chrome Headless** an der gerenderten
Token-Vorschau (1440×900, deterministischer Testmodus) über einen lokalen
Server. Gemessen wurden tatsächliche `getComputedStyle`-Farben und
`getBoundingClientRect`-Positionen; der Himmelshintergrund wurde wie in der
Master-Baseline KON-02 aus dem tatsächlichen linearen `--sky-grad`-Verlauf an
der Elementposition berechnet. In Galaxy/Orange/Sky wird der tatsächlich
gerenderte `--fh-label-scrim` der exponierten Labels über den Verlauf komponiert
(Audit-Nachbesserung); alle geprüften Positionen müssen im 1440×900-Viewport
sichtbar sein.

| Scheme | Token-Paare (4,5:1), kleinster Wert | Text über Himmel, kleinster Wert | davon Fußzeile | Fokusring (3:1), kleinster Wert |
| --- | ---: | ---: | ---: | ---: |
| Base | 4,81:1 | 7,00:1 | 7,00:1 | 3,43:1 |
| Cotton Candy | 4,93:1 | 7,09:1 | 7,09:1 | 3,60:1 |
| Forest | 5,04:1 | 5,43:1 | 5,43:1 | 4,62:1 |
| Galaxy | 4,69:1 | 5,09:1 | 5,09:1 | 3,86:1 |
| Orange | 5,99:1 | 8,29:1 | 8,29:1 | 4,67:1 |
| Sky | 6,76:1 | 10,91:1 | 10,91:1 | 4,73:1 |
| Sunrise | 5,33:1 | 5,78:1 | 5,78:1 | 5,12:1 |

- **63/63 Token-Paare** (Panel, gedämpft, Zeile, erhöht, Sekundärbutton,
  Aktionsbutton normal/Hover/gedrückt, Status-Pill) erfüllen 4,5:1 in allen
  7 Schemes.
- **7/7 Scrim-Prüfungen:** `--fh-label-scrim` stimmt im gerenderten Dokument
  je Scheme exakt mit dem Master überein (`transparent` bzw.
  `rgb(0 0 0 / 58%)` in Galaxy/Orange/Sky). Die Normalisierung ergibt
  einheitlich `transparent` bzw. `rgba(0,0,0,0.58)` (kein `NaN`);
  `TOK-08` liest alle sieben Werte direkt aus dem Master (L482/L484) und prüft
  sie gegen `tokens.json`.
- **63/63 Himmelspositionen** (Marke stark/klein, Brotkrume, Vorschau-Label,
  Hero-Überschrift/Status, Seitenüberschrift/-untertitel, Fußzeile) erfüllen
  die WCAG-AA-Schwelle (3:1 groß, 4,5:1 normal) in allen 7 Schemes. Der kleinste
  Wert ist in allen Schemes die Fußzeile; die exponierten Labels in
  Galaxy/Orange/Sky werden durch `--fh-label-scrim` zusätzlich abgedunkelt.
- **21/21 zusätzliche Fokusring-Prüfungen** (action-outline auf Panel und
  action-soft, page-ink über Himmel an der gerenderten Probe) erfüllen 3:1.
- **Grenze (F-TOK-03):** Die rein rechnerische Prüfung gegen die
  Gradient-Endpunkte (ohne gerenderte Position und ohne Scrim;
  `contrast.gradientEndpoint` in `design-token-checks.json`) unterschreitet die
  3:1-Schwelle an Endpunkten, unter anderem für `page-ink` in Orange (2,48:1)
  und Sky (1,79:1), wenn Text ganz unten direkt über dem Himmel läge. Das ist
  das bekannte VIS-02-Thema aus der Master-Analyse; an den tatsächlich
  gerenderten Text- und Fokuspositionen bestehen alle Prüfungen, für exponierte
  Labels zusätzlich durch `--fh-label-scrim`. Es wurde keine Farbe eigenmächtig
  geändert.
- **Abgrenzung:** Die Vorschau ist keine Komponentenabnahme und enthält kein
  Sternenfeld/Canvas. Die vollständige VIS-02-Prüfung an allen späteren
  App-Positionen (Dialoge, Flyouts, Module usw.) bleibt bis P04-04 ff. offen.

## 8. Automatisierte Tests und reproduzierbare Nachweise

Lokal ausgeführt am 19.12.2026 (Node 24.22.1, Chrome Headless, Windows):

| Befehl | Ergebnis |
| --- | --- |
| `node scripts/build-design-tokens.mjs --check` | OK – Artefakte stimmen mit dem Master überein |
| `node scripts/build-token-preview.mjs --check` | OK – Vorschau stimmt mit den Tokens überein |
| `node scripts/check-design-tokens.mjs` | **15/15 Prüfungen bestanden**; 364 Variablen + 7/7 `--fh-label-scrim` exakt normalisiert (`rgba(0,0,0,0.58)`), 7/7 Scrim-Werte gegen den Master (`TOK-08`), 63 Kontrastpaare, 63 Himmelspositionen, 21 Fokusprüfungen, 7 Screenshots (7/7 byteidentisch) |
| `npm run typecheck` | grün (Paket, Engine, Desktop-Frontend) |
| `npm run test:unit` (Vitest) | **63/63 Tests bestanden**, inkl. 11 neuer Token-Tests in `packages/design-tokens/test/design-tokens.test.ts` |
| `npm test` | **27/27 Tests bestanden**, inkl. 4 Node-Tests in `tests/design-tokens.test.mjs` (davon neu: Farbnormalisierungs-Regressionstest F2-AUD-01) |
| `npm run lint` | 0 Fehler, 4 vorbestehende Warnungen (keine in neuen Dateien) |
| `npm run check:syntax` | OK – 41 JavaScript-Dateien |
| `npm run check:json` | OK – 52 JSON-Dateien |
| `npm run check:docs` | OK – 50 Pflichtdateien, 58 Markdown-Dateien, 492 relative Links, 21 Kriterien, 12 ADRs, 5 Mermaid-Diagramme |
| `npm run check:secrets -- --no-gitleaks` | sauber; die zwei DM-Sans-TTFs sind als dokumentierte Binärdateien exakt allowlistet |
| `npm run check:prototypes` | OK (unverändert) |

Der deterministische Testmodus nutzt Seed 20261219 (Mulberry32), feste
Viewportgröße 1440×900 und deaktiviert im Testlauf Transitionen und Animationen
über `html[data-deterministic="1"]`; das reguläre Erscheinungsbild der Vorschau
bleibt animiert (Hover auf der Bewegungsprobe) und die reduzierte Bewegung wird
beachtet. Jeder Screenshot wurde nach erneutem Laden byteidentisch reproduziert.
Die Prüfungen laufen ohne externe Netzwerkanfragen; die Vorschau lädt nur
lokale Dateien.

**CI:** Der GitHub-PR und die CI-Prüfungen werden nach dem Commit in Abschnitt 13
nachgetragen (dieser Bericht wird mit dem Nachweis-Commit aktualisiert).

## 9. Visuelle Vergleichsansichten

- [`reports/phase-04/token-vorschau/index.html`](token-vorschau/index.html):
  Token-Vorschau mit allen 7 Schemes (Schema-Umschaltung), 52 Farb-Chips je
  Scheme, sichtbarem `--fh-label-scrim` in Galaxy/Orange/Sky, Oberflächen-/
  Button-/Fokusproben, Typografieprobe, Radien-/Schattenproben und
  Bewegungsprobe. Kennzeichnung: „keine Komponenten- oder Designabnahme“.
- [`reports/screenshots/design-tokens/index.html`](../screenshots/design-tokens/index.html):
  Vergleichsgalerie mit je Scheme der unveränderten Master-Referenz
  (1440×900) und der Token-Vorschau (1440×900).
- 7 PNG-Aufnahmen `reports/screenshots/design-tokens/01…07-token-vorschau-*-1440x900.png`
  mit SHA-256 im `manifest.json`; alle 7 byteidentisch reproduziert.
- Der Vorschau-Server (`node scripts/serve-design-master.mjs`, 127.0.0.1:4176)
  liefert jetzt auch die Token-Vorschau, die Token-Galerie und die lokalen
  Schriftdateien aus (`/reports/phase-04/token-vorschau/`,
  `/reports/screenshots/design-tokens/`).

## 10. Abweichungen und offene Befunde

| ID | Befund | Auswirkung / offener Punkt |
| --- | --- | --- |
| F-TOK-01 | Token-Vorschau ist keine Komponenten-/App-Abnahme; kein Sternenfeld | Vollständige VIS-02- und ACC-07-Prüfung an allen App-Positionen bleibt **verpflichtend offen** (P04-04/P04-06/P04-11); Komponentenvergleich VIS-03..VIS-08 später |
| F-TOK-02 | 53 Farb-Literale außerhalb der Scheme-Tokens sind dokumentiert, aber nicht semantisch umbenannt | Bei P04-04 muss jede Verwendung auf Masterquelle und Token-ID zurückgeführt werden; keine stillschweigende Ersetzung |
| F-TOK-03 | Rechnerisch unterschreiten Gradient-Endpunkte die 3:1-Schwelle (u. a. `page-ink`/`hero-ink`/`hero-muted`/`page-muted` in Orange 2,48:1 und Sky 1,79:1, `footer-ink` Orange oben 1:1, Sky oben 2,41:1; vollständig in `design-token-checks.json` → `contrast.gradientEndpoint`); gerenderte Positionen bestehen, exponierte Labels zusätzlich durch `--fh-label-scrim` | Bekanntes VIS-02-Thema; keine eigenmächtige Farbänderung; künftige Komponenten über dem unteren/oberen Himmel gesondert prüfen; Positionen außerhalb der Scrim-Labels gesondert messen |
| F-TOK-04 | App-eigene Drittteil-Lizenzdatei noch offen (A-07) | Hinweise liegen vollständig im Token-Paket; Übernahme in die Anwendung mit P04-10 |
| F-TOK-05 | Drei Basistokens sind im Master nicht referenziert (`--warning`, `--sky-glow`, `--sky-star`); Hellmodus-Regeln ausgeschlossen; Feldmetadaten laut AUD-01 offen | Transparent mit 0 Verwendungen bzw. als ausgeschlossen dokumentiert; keine erfundenen Feldtypen/Validierungen; 521 Felder sind keine funktionale Obergrenze |

Weitere offene Punkte außerhalb von P04-02: F2-Freigabe (ausstehend), F5-Einbau
in `apps/desktop` (nur nach F2 und P04-03 ff.), P04-03 nicht begonnen,
T-01/T-02, NP-01..NP-06, VIS-01..VIS-08 und ACC-07 auf App-Ebene,
FLD-09..FLD-11, VER-05. Die vollständige VIS-02- und ACC-07-Prüfung an
späteren App-Positionen bleibt **verpflichtend offen**; es wurden keine
Farb- oder Designänderungen vorgenommen (F2-AUD-03).

## 11. Unveränderte Schutzgüter

- **Design-Master:** unverändert; SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes (in `TOK-01` und im Test geprüft).
- **Apps/Desktop:** keine Änderung; das Token-Paket ist noch **nicht** in die App
  eingebunden (F5).
- **Produktive Installation FHCC 4.2:** nicht angefasst.
- **Discord-Verbindungen, produktive Daten, Zugangsdaten:** nicht verwendet oder
  geändert; alle Prüfungen nutzen ausschließlich lokale, synthetische Daten.
- **Systemeinstellungen:** nicht geändert; keine Installation, keine Migration,
  kein Release.
- **P04-03 oder spätere Arbeitspakete:** nicht begonnen.

## 12. Nachbesserungen aus der unabhängigen F2-Kontrolle (F2-AUD-01 bis F2-AUD-03)

- **F2-AUD-01 – Farbnormalisierung:** Prozentuale Alpha-Werte werden korrekt
  normalisiert (`rgb(0 0 0 / 58%)` → `rgba(0,0,0,0.58)`); zuvor ergab die
  Normalisierung `NaN`. `NaN`, nicht parsebare Werte und Werte außerhalb des
  gültigen Bereichs sind jetzt ausdrückliche Prüffehler
  (`{ ok: false, error }`); Kontrast- und Gradient-Rechnung brechen bei
  ungültigen Farben mit Fehler ab statt still zu überspringen. Die gemeinsame
  Normalisierung liegt in `scripts/lib/design-token-color.mjs`. Regressionstests
  decken 58 %, 10 %, 0,58 (gleich 58 %, ungleich 10 %) und ungültige Eingaben
  ab (`tests/design-tokens.test.mjs`). Alle sieben Scrim-Werte wurden erneut
  direkt aus dem Design-Master gelesen und geprüft (`TOK-08`): Base,
  Cotton-candy, Forest, Sunrise `transparent`; Galaxy, Orange, Sky
  `rgb(0 0 0 / 58%)` → `rgba(0,0,0,0.58)`; 7/7 ohne Abweichung, 0 ungültige
  Werte. `design-token-checks.json` wurde neu erzeugt.
- **F2-AUD-02 – Dokumentationskonsistenz:** Der minimale Kontrastwert im
  Prüfbericht ist mit dem maschinenlesbaren Nachweis abgeglichen: **5,09:1**
  (Galaxy, Fußzeile) statt zuvor 5,16:1. Die Ergebnisübersichten (Prüfbericht,
  CHANGELOG, README, Offene Punkte, Prüfplan) wurden auf widersprüchliche Werte
  kontrolliert und auf 15/15 Prüfungen bzw. 27/27 Node-Tests aktualisiert.
- **F2-AUD-03 – Offene Kontrastprüfung:** Die vollständige VIS-02- und
  ACC-07-Prüfung an späteren App-Positionen bleibt **verpflichtend offen**
  (P04-04 ff./P04-11) und ist in Prüfbericht, Prüfplan, Offene Punkte und
  `design-token-checks.json` (`summary.open`) so geführt. Keine eigenmächtigen
  Farb- oder Designänderungen; der Master ist unverändert.

## 13. GitHub-Nachweis

| Gegenstand | Nachweis |
| --- | --- |
| Branch | `feat/phase-04-p04-02-design-tokens` von `main` (`d4c8a89`) |
| Implementierungs-Commit | `a09e034723a3780c8c3469bde13bc53f59f17671` (38 Dateien) |
| Pull Request | [#14 – P04-02: Design-Tokens aus dem Master extrahieren und nachweisen](https://github.com/fallenangelsys/FHCC-5.0/pull/14) |
| CI auf PR-Kopf `a09e034` | **3/3 Prüfungen erfolgreich** in beiden Workflow-Läufen (Push und Pull Request): Syntax/JSON/Lint/Doku/Phase-01–03-Tests, Secret-Scan, Tauri-Desktop (Rust-Tests, Release-Build) |
| Merge | PR #14 per Merge-Commit `6413094d0e5cc2e395046af791772bd48c3a67d7` in `main` gemergt |
| CI auf `main` (`6413094`) | **3/3 Prüfungen erfolgreich** – Workflow-Lauf `50513153488`: Syntax/JSON/Lint/Doku/Phase-01–03-Tests, Secret-Scan, Tauri-Desktop (Rust-Tests, Release-Build) |
| Nachweis-Commit P04-02 | Reiner Dokumentations-Commit nach dem Merge (PR #15, Merge `316abef318a9a73f419583aeb5a0c13fe850e58c`); keine Codeänderung gegenüber `a09e034`. |
| Branch F2-Nachbesserung | `fix/phase-04-p04-02-f2-nachbesserung` von `main` (`316abef`) |
| Nachbesserungs-Commit | `af0c0325937667424dd281cedfaa6ac663061eb9` (11 Dateien) |
| Pull Request F2-Nachbesserung | [#16 – F2-Nachbesserungen P04-02: Farbnormalisierung, Doku-Konsistenz, offene Kontrastprüfung](https://github.com/fallenangelsys/FHCC-5.0/pull/16) |
| CI auf PR-Kopf `af0c032` | **6/6 Prüfungen erfolgreich** in beiden Workflow-Läufen (Push und Pull Request): Syntax/JSON/Lint/Doku/Phase-01–03-Tests, Secret-Scan, Tauri-Desktop (Rust-Tests, Release-Build) |
| Merge F2-Nachbesserung | PR #16 per Merge-Commit `6200dcff639cdceddaadf19baf70221420325244` in `main` gemergt |
| CI auf `main` (`6200dcf`) | **3/3 Prüfungen erfolgreich** – Workflow-Lauf `50520604083`: Syntax/JSON/Lint/Doku/Phase-01–03-Tests, Secret-Scan, Tauri-Desktop (Rust-Tests, Release-Build) |
| Nachweis-Commit F2-Nachbesserung | Reiner Dokumentations-Commit nach dem Merge (dieser Abschnitt); keine Codeänderung gegenüber `af0c032`. |

Der Design-Master ist in `main` unverändert (`44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes). Keine Einbindung in `apps/desktop`, keine Änderung an
produktiver Installation, Discord-Verbindungen, Systemeinstellungen oder Daten.
P04-03 wurde nicht begonnen.

## 14. Nächster Schritt

Anhalten. Die unabhängige Kontrolle prüft diesen Bericht, die Token-Matrix,
die Vorschau und die Nachweise. Danach entscheidet der Owner über **F2**
(Token-Freigabe). Erst nach F2 beginnt ausschließlich **P04-03 – Scheme- und
Bewegungsmechanik**. Keine eigenständige Fortsetzung.
