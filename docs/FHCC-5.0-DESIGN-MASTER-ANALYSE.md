# FHCC 5.0 – Design-Master: Vollständige Analyse

Stand: 19.12.2026 · Verbindlicher Design-Master für Phase 04 · Designrichtung
F1 durch Owner freigegeben · Analyse und Dokumentation, **keine
Phase-04-Implementierung**

Grundlage: [design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html](../design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html)
(SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes, 1.281 Zeilen, unverändert). Alle Aussagen in diesem Dokument
beziehen sich auf diese Datei. Maschinelle Nachweise:
[design-master-checks.json](../reports/phase-04/design-master-checks.json)
(51 Prüfungen, 4 Befunde) und
[design-master-module-alignment.json](../reports/phase-04/design-master-module-alignment.json).
Die überholte Vorschau wird in [DESIGNVERGLEICH.md](../reports/phase-04/DESIGNVERGLEICH.md)
gegenübergestellt.

## 1. Aufbau der Datei

| Teil | Umfang / Lage | Inhalt |
| --- | --- | --- |
| Kopf | Zeilen 4–30 | Lizenzhinweise StarryNight (MIT), Shooting Star (Delroy Prithvi), Copyright |
| CSS | Zeilen 35–736 | Basisdesign („Entwurf E“, linke Sidebar), StarryNight-Konzept C (horizontale Kopfleiste), eingebettete Schriften (2 × `@font-face`), StarryNight-Himmel, v2-Token, Modul-/Detail-/Editor-/Studio-Stile, Responsive |
| Body | Zeilen 737–744 | `#sky` mit Canvas, `#nav-veil`, `.shell` mit `.sidebar` (Kopfleiste), `.workspace` (Topbar, `main#content`, Footer), `<dialog id="dialog">`, `#toast`, `<script>` |
| JavaScript | Zeilen 746–1281 | Datenbestand, Zustand, Renderer, Ereignisse, StarryNight-Animationen; 93 benannte Funktionen, 24 Arrow-Konstanten |

Kennzahlen der statischen Prüfung (STA-01 bis STA-06):

- 33 Module, 6 Modulgruppen, 7 StarryNight-Schemes, 36 Inline-SVG-Symbole,
  93 benannte Funktionen, 24 Arrow-Funktionskonstanten.
- 4 `localStorage`-Schlüssel: `fhcc.designE.preview.v2`,
  `fhcc.designE.favorites`, `fhcc.designE.botProfile.v1`,
  `fhcc.starrynight.scheme`.
- Keine `fetch`-, `XMLHttpRequest`-, `WebSocket`- oder `sendBeacon`-Aufrufe,
  keine externen `<script>`/`<link>`/`<img>`/`<iframe>`-Ressourcen. Die
  einzigen Netzadressen stehen in Kommentaren bzw. Beispieldaten
  (Lizenz-URLs, `https://discord.gg/fallen-heaven`, `https://twitch.tv/…`,
  `https://…`).
- Zwei eingebettete Schriften: DM Sans Regular (400) und DM Sans Bold
  (700–900), SIL Open Font License 1.1, zusammen 112.612 Bytes. Der
  Dateikopf enthält den vollständigen MIT-Hinweis für StarryNight und die
  Shooting-Star-Animation.

Die Datei ist aus mehreren Gestaltungsschichten zusammengesetzt. Sichtbar ist
die letzte Schicht (StarryNight-Konzept C mit den sieben Schemes). Frühere
Schichten (linke Sidebar im Basisdesign, Hell-Regeln über `data-theme=light`,
ungenutzte `scheme-grid`-Flyout-Stile) bleiben in der Datei, sind aber über
die Oberfläche nicht erreichbar. Für die spätere Implementierung gilt das
gerenderte Endergebnis als Referenz (Abweichung A-03 in
[Plan](FHCC-5.0-PHASE-04-PLAN.md) §7).

## 2. Layout, Seitenstruktur und Navigation

### 2.1 Rahmen

- `.shell` ist ein Flex-Spalten-Layout mit `height: 100dvh`; `.sidebar` ist
  zur **horizontalen Kopfleiste** umgestaltet (Flex-Zeile, mindestens 76 px
  hoch, Padding `19px clamp(18px,3vw,60px)`), transparent über dem
  Sternenhimmel.
- Links steht die Marke: Emblem (CSS-gezeichnet, `aria-hidden`) und
  zweizeilige Wortmarke „FALLEN HEAVEN“ / „CONTROL CENTER“.
- Danach folgt `#navigation` mit sechs Einträgen; rechts `.nav-settings` mit
  dem Schalter „Animation an/aus“ (Icon ✧) und dem Auswahlfeld „Design“ mit
  Farbpunkt und sieben Schemes. Der Server-Umschalter und der Avatar-Bereich
  der alten Sidebar sind per CSS ausgeblendet (`.sidebar .server,
  .sidebar .side-bottom{display:none}`), bleiben aber im DOM.
- `.workspace` enthält `.topbar` (48 px hoch: Brotkrume links; rechts
  `DESIGNVORSCHAU` und Suchschaltfläche „Suchen `Strg K`“), `main#content`
  mit `.content-inner#view` (maximal 1510 px breit, Container `fhcc-view`,
  Scrollcontainer) und `.footer` („FHCC · 4.2.1-test.7 · Offline“ sowie
  „Datenstand: 18.12.2026 · keine Live-Verbindung“). **AUD-03:** Diese
  Master-Werte sind statische Referenzangaben und dürfen nicht fest in die
  neue Anwendung übernommen werden; die App bezieht Version, Verbindungs- und
  Datenstatus aus zentralen Laufzeitquellen und behält Gestaltung/Position der
  Statusanzeige bei (siehe Prüfplan VER-01 bis VER-05).
- Der Sternenhimmel liegt als feste `.sky`-Ebene hinter allem
  (`position:fixed; inset:0; z-index:-1; pointer-events:none`).
- Bei schmalen Fenstern bricht die Kopfleiste um: `.sidebar` wird
  `flex-wrap: wrap`, die Navigation rutscht in eine eigene Zeile mit
  horizontalem Scrollen (`overflow-x:auto`), die Einstellungen bleiben rechts.

### 2.2 Hauptnavigation und Flyouts

Die sechs Einträge (Reihenfolge fest): **Übersicht** (`center`),
**Serververwaltung** (`community`, Flyout), **Module** (`modules`, Flyout),
**Content Studio** (Sammelgruppe aus `studio` und `web`, Flyout),
**Accounts** (`accounts`), **System** (`system`). Der aktive Eintrag erhält
`aria-current="page"`; die Gruppe „Content Studio“ gilt auch auf Website
Studio als aktiv. `Accounts` hat keinen Flyout und kein Tastaturkürzel.

| Flyout | Auslöser | Einträge |
| --- | --- | --- |
| Serververwaltung | `#nav-community` | 9 Register: Events, Kanäle & Rollen, Mitglieder, Halo, Verify, Server-Boosts, VIP & Heaven Coins, Server-Backups, Systemereignisse |
| Module | `#nav-modules` | 6 Einträge: Alle 33 Module, Booster-Rollen, Verifizierung, Kontoschutz, Economy & VIP, Server-Backups |
| Content Studio | `#nav-studioGroup` | Embed Studio, Website Studio |

Flyout-Verhalten (`#flyout`, `#flyout-title`, `#flyout-grid`, Schließen-Button
`#close-flyout`, Hintergrund `#nav-veil`):

- Öffnen bei Mauszeigerkontakt nach 85 ms Verzögerung; Schließen 170 ms nach
  Verlassen, sofern nicht angeheftet und der Fokus nicht im Flyout liegt.
- Klick oder Tastatur (Enter/Leertaste) heftet das Menü an; erneuter Klick auf
  den Auslöser schließt es. `ArrowDown` am Auslöser öffnet fokussiert den
  ersten Eintrag. `Escape` schließt und gibt den Fokus an den Auslöser zurück.
- `focusin` außerhalb von Flyout, Auslöser und Navigation schließt; Klick auf
  den Schleier schließt; `inert` und `aria-hidden` werden gesetzt, der
  Auslöser führt `aria-expanded` und `aria-controls="flyout"`.
- Ein Flyout-Eintrag schließt das Menü, navigiert und setzt den Fokus auf die
  Brotkrume (`#crumb`, `tabindex="-1"`). Die Einträge tragen
  `aria-pressed`-Unterstützung für den gewählten Zustand; Icons wechseln
  zyklisch aus einer sechsteiligen Liste.
- Darstellung: Panel `var(--fh-panel)`, 3-spaltiges Raster (bei ≤400 px
  einspaltig), Einträge als Karten mit Icon, Text und Pfeil; Ein-/Ausblendung
  über `opacity`, `transform` und `visibility` (0,36 s). Unter 1020 px liegt
  das Flyout unter der umgebrochenen Kopfleiste (`top:100%`).

### 2.3 Tastaturkürzel und Suche

- **Alt+1** Übersicht, **Alt+2** Serververwaltung, **Alt+3** Module,
  **Alt+4** Content Studio (Embed Studio), **Alt+5** System. Die Kürzel sind
  gesperrt, solange ein Dialog offen ist oder ein Eingabefeld fokussiert ist.
- **Strg+K / Cmd+K** öffnet den modalen Suchdialog (`openSearch`), sofern er
  nicht bereits offen ist. Die Suche fasst zusammen: 7 Bereiche aus
  `sections`, 9 Register aus `serverTabs` und 33 Module = 49 Einträge; sie
  filtert per Teilstring (case-insensitive) und zeigt höchstens 25 Treffer.
  `Enter` im Suchfeld öffnet den ersten Treffer; ein Klick auf einen Treffer
  schließt den Dialog und navigiert. Eine leere Suche zeigt die ersten 25
  Einträge (Beginn: Übersicht, Serververwaltung, Module, Account-Verwaltung,
  System, Embed Studio, Website Studio). Ohne Treffer erscheint „Keine
  Treffer.“.
- Der Dialog ist ein natives `<dialog>` mit `showModal()`, trägt
  `aria-labelledby="dialog-title"`, Schließen-Button „Schließen“ und schließt
  per `Escape` (Cancel wird abgefangen) sowie per Klick außerhalb der
  Dialogfläche. Das Schließen ist bei aktiver Animation um 180 ms verzögert
  (`dialog.closing`), danach stellt der Browser den Fokus auf den vorherigen
  Auslöser wieder her. Solange der Dialog offen ist, sind Alt-Kürzel gesperrt
  und der Fokus bleibt im Dialog (im Test 16 Tab-Schritte).
- Nach Flyout-Navigation liegt der Fokus auf der Brotkrume; nach dem Schließen
  des Suchdialogs (Escape oder Trefferauswahl) stellt der Browser den Fokus
  auf den vorherigen Auslöser außerhalb des Dialogs zurück (im Test die
  Suchschaltfläche).

### 2.4 Ansichten und Seitenstruktur

Das JavaScript hält den Zustand `{page, sub, module, moduleTab, filter,
saved, draft, studioTemplate, studioLang, studioDraft, studioSaved,
retentionSaved, retentionDraft, haloEnabled, haloLang, haloMessages, webWidth,
layout}` und rendert `#view` vollständig neu (`render()`). Sieben Bereiche:

| Bereich | Inhalt |
| --- | --- |
| Übersicht (`center`) | Hero „FALLEN HEAVEN.“ mit Statuszeile „Control Center · Botstatus aus dem Archiv“ und Button „Module verwalten →“; vier Kennzahlen (Mitglieder 2.097, Boosts 58, Booster 39, Module 24 / 33); Karte „Serveraktivität“ mit fünf Zeilen (Bot gestartet, Discord verbunden, Content Studio bereit, Prozessschutz aktiv, Control Center bereit) und Button „Ereignisse →“; Karte „Systemstatus“ (Discord 128 ms, Bot Verbunden, Warnungen Keine, Serverindex 1.981.125 Einträge 98 %); zwei Mini-Karten (Letzte Sicherung 18.12.2026 · 02:05 Uhr; Verify & Halo) |
| Serververwaltung (`community`, 9 Register) | **Events**: Kennzahlen (2.097 / 58 / 39 / Tier 3), „Geplante Events“ (leer), „Server-Insights“-Hinweis. **Kanäle & Rollen**: leere Kanalsuche/Auflistung, leere Rollenverwaltung. **Mitglieder**: Kennzahlen (2.097, 39, Online —, Team —), deaktivierte Suche/Filter, leerer Hinweis. **Halo**: Testlabor (siehe §7.5). **Verify**: Protokollsuche (deaktiviert), leere Liste, „Aufbewahrung“ mit Eingabe 1–3650 Tage und Speichern, Karten „Verify V5“ und „Halo“. **Server-Boosts**: Boost-Überblick (Stufe 3, 58 / 58 bestätigt, 58 Discord-Boosts, 58 bestätigte Einzelboosts, 39 aktive Booster, 0 offene Rollenkorrekturen), Rollenabgleich, Verwaltung, Booster-Mitgliedertabelle (leer), Links zu Booster-Rollen und Economy. **VIP & Heaven Coins**: leere Kontoliste, VIP-Stufen Bronze/Silber/Gold. **Server-Backups**: eine Sicherung (18.12.2026 · 02:05) und Hinweis. **Systemereignisse**: vier Ereigniszeilen und Hinweis |
| Module (`modules`) | Modulverwaltung mit Übersicht, Kategorienleiste, Steuerleiste, Raster/Liste; ohne Auswahl Katalog, mit Auswahl Detailansicht (siehe §4) |
| Content Studio – Embed Studio (`studio`) | Nachricht bearbeiten (Vorlage, Sprache, Titel, Beschreibung, Akzentfarbe, Entwurf speichern) und Discord-Vorschau (siehe §7.6) |
| Content Studio – Website Studio (`web`) | Karten „Seiten“ (Startseite, Karriere), „Darstellung“ mit Desktop/Tablet/Mobil, „Vorschau“ mit `#webViewport` (100 / 75 / 45 %) und Hinweis, dass die echte Website nicht geladen wird |
| Accounts (`accounts`) | Account-Verwaltung: Leerzustand „Keine Zugangsdaten geladen“ und Kontotypen (Discord Bot, Halo, Weitere Zugänge) |
| System (`system`) | System & Diagnose: vier Kennzahlen (Discord 128 ms, Index 98 %, Warnungen 0, Version 4.2.1 test.7), Dienstzustand (Bot verbunden, Discord verbunden, Letzte Sicherung) und Diagnose-Karten (Bot-Protokoll, Startverhalten, Updates; „Produktive App“) |

Jede Ansicht beginnt mit `page-head` (H1 + Untertitel) oder einem
Detailkopf; der Brotkrume zeigt `Bereich` bzw. `Bereich / Unterbereich` oder
`Module / Modulname`. Alle Ansichten sind offline und mit synthetischen
Werten; es gibt keine Discord-Aufrufe.

## 3. Farben, Themes und Akzentfarben

### 3.1 Schichten und Variablen

1. **Basisschicht (Entwurf E):** Variablen wie `--base`, `--side`, `--panel`,
   `--stroke`, `--ink`, `--muted`, `--radius`; u. a. mit Hell-Regeln unter
   `html[data-theme=light]`. Das `<html>`-Element ist fest auf
   `data-theme="dark"` gesetzt; ein Umschalter existiert nicht.
2. **StarryNight-Konzept C:** horizontale Kopfleiste, transparente Flächen
   über dem Himmel, `--sky-grad: linear-gradient(180deg, var(--spice-sidebar-alt) 0%, var(--spice-sidebar) 100%)`.
3. **StarryNight-Port:** 23 `--spice-*`-Variablen je Scheme (star, star-glow,
   shooting-star, shooting-star-glow, main, main-elevated, card, sidebar,
   sidebar-alt, text, subtext, button, button-active, button-disabled,
   highlight, highlight-elevated, shadow, selected-row, misc,
   notification-error, notification, tab-active, player).
4. **FHCC-v2-Token:** 29 `--fh-*`-Variablen je Scheme (panel, raised, row,
   soft, border, border-hover, on-panel, on-panel-muted, panel-accent,
   panel-green, panel-green-bg, row-ink-inverse, button-ink,
   button-active-ink, page-ink, page-muted, page-green, footer-ink, hero-ink,
   hero-muted, action, action-hover, action-pressed, action-ink,
   action-hover-ink, action-pressed-ink, action-soft, action-soft-ink,
   action-outline).
5. **CSS-Spiegelung:** `html:has(#theme option[value="…"]:checked)` setzt die
   `--spice-*`-Werte !important für alle sieben Schemes (Fallback ohne
   JavaScript). `applyScheme(name, save)` setzt zusätzlich alle Variablen
   inline auf `document.documentElement`, `data-scheme`, das Auswahlfeld und
   speichert in `localStorage['fhcc.starrynight.scheme']`.

### 3.2 Die sieben Schemes

| Scheme | Himmel (oben → unten) | Panel | Action | Page-Ink | Besonderheit |
| --- | --- | --- | --- | --- | --- |
| Base | `#000000` → `#142B44` | `#152238` | `#85919e` | `#FFFFFF` | Dunkelblau, Standard |
| Cotton Candy | `#FF71B2` → `#509BE1` | `#9F45B0` | `#ff9ac8` | `#000000` | Heller Verlauf, dunkle Schrift |
| Forest | `#000000` → `#14442B` | `#011502` | `#87a093` | `#FFFFFF` | Dunkelgrün |
| Galaxy | `#00076F` → `#B133C9` | `#9F45B0` | `#cf81de` | `#FFE4F2` | Magenta/Violett |
| Orange | `#000000` → `#E69138` | `#C37728` | `#efb980` | `#FFFFFF` | Stern `#FFE234` |
| Sky | `#1E48A9` → `#62CFF4` | `#6B94F5` | `#99e0f8` | `#FFFFFF` | Himmelblau |
| Sunrise | `#FFAE41` → `#F83D41` | `#C49C48` | `#fb9698` | `#000000` | Warm, dunkle Schrift |

Zusätzlich existieren Statusfarben (u. a. `--fh-panel-green #89ffc8` auf
`#123c28` in Base; in hellen Schemes angepasst), Fokus-Outline
`--fh-action-outline` und die Schatten-/Glow-Farben der Schemes. Der
Farbpunkt neben „Design“ zeigt den Himmelsverlauf (`--sky-grad`).

**Kontrast (gemessen mit `scripts/check-design-master.mjs`):**

- Alle geprüften Token-Paare auf Panels, Zeilen und Bedienelementen
  (on-panel/panel, muted/panel, accent/panel, green/green-bg, action-ink auf
  action/action-hover, on-panel/row, action-soft, button-ink auf
  spice-button) erfüllen in allen sieben Schemes 4,5:1 (KON-01).
- Gerenderter Text über dem Himmelsverlauf (Marke, Brotkrume,
  Vorschau-Label, Hero-Überschrift und -Status, Fußzeile, Seitenüberschrift
  und -untertitel) erfüllt an den geprüften Positionen bei 1440 × 900 die
  WCAG-AA-Schwellen (3:1 für großen, 4,5:1 für normalen Text) in allen
  Schemes (KON-02). Kleinster gemessener Wert: Sky Hero-Status 4,87:1;
  Base Fußzeile 7,02:1; Galaxy Fußzeile 5,15:1. **Grenze:** Die reine
  Gradient-Endpunkt-Rechnung (unterer Endpunkt, nicht positionsbezogen) liegt
  für `page-ink`/`hero-ink` in Galaxy (4,21:1), Orange (2,48:1) und Sky
  (1,79:1) unter 4,5:1 (bei Orange und Sky auch unter 3:1 für großen Text).
  Sie ist im Bericht als Information enthalten; die tatsächlich gerenderten
  Positionen (Hero/Seitenkopf oben, Fußzeile unten) bestehen die Prüfung.
  Für die spätere App bleibt der Kontrast an der jeweils gerenderten Position
  zu prüfen (offene Prüfung VIS-02 im
  [Prüfplan](FHCC-5.0-PHASE-04-PRUEFPLAN.md)).
- **Befund F-THEME-01:** Es gibt keinen Hellmodus-Schalter. Die
  Hell-Variablen sind toter Legacy-Code. Ein helles Schema wäre eine neue
  Ergänzung, keine Wiederherstellung des Masters.

## 4. Typografie, Icons und Abstände

### 4.1 Typografie

- Schrift: **DM Sans** (eingebettet als Base64-TTF; Regular 400 = 56.344
  Bytes, Bold 700–900 = 56.268 Bytes, `font-display: swap`), Fallback
  `system-ui, sans-serif`; `font-family: DM` wird überall verwendet.
  Body: `15px/1.45`.
- Überschriften: Hero `clamp(35px, 4.2vw, 64px)`, Gewicht 900,
  `letter-spacing: -.06em`, `line-height: .98`; Detailüberschrift
  `clamp(23px, 2.7vw, 39px)`, 900; Kartenüberschrift `21px`, 800/900
  (`letter-spacing: -.035em`); Mini-Karten `18px`; Kacheltitel `16px/1.2`.
- Navigation: 14 px, Gewicht 700; bei ≤1250 px 12 px und kompakteres Padding.
- Fließtext/Karten: 12–15 px; Sekundärtexte 11–13 px; Kennzahlen
  `clamp(28px, 3vw, 44px)` in Boost-Stats, Metrikwerte groß und fett;
  Kennzahlen der Übersicht 44–47 px; Labels 12 px, Gewicht 600–800.
- Formulare: `input`, `select`, `textarea` erben `font: inherit` (15 px),
  Eingabefelder mit dunkler Zeilenfläche und Fokus-Schatten
  (`box-shadow: 0 0 0 3px var(--soft)` plus Akzentrahmen); `::placeholder`
  mit gedämpfter Panel-Farbe.
- Zahlen und Code: Kennzahlen mit `letter-spacing` eng; eine Monospace-Schrift
  wird nur für `<kbd>`/Code genutzt (System-Fallback). Keine weitere
  Webfont-Datei.

### 4.2 Icons

- 36 eigene Inline-SVG-Symbole in `UI_ICONS` (Glyphen: ☆ ★ ✧ ✦ ◇ ♢ ◈ ◉ ◎ ✓
  × ⌕ ⌄ › → ← ↗ ▦ ≡ ▤ ▥ ▧ ▣ ◷ ⌂ ↺ ↻ ↵ ⇄ ! # ⌗ ☺ ⚑ ⚙ ＋). Einheitlicher
  Stil: 24 × 24 `viewBox`, `stroke="currentColor"`, `fill="none"`,
  `stroke-width="1.7"`, runde Enden, `aria-hidden="true"`,
  `focusable="false"`. Nicht auflösbare Glyphen werden als Text escaped
  ausgegeben (`uiIcon`).
- Modul-Icons: `iconMap` ordnet jedem der 33 Module eine Glyphe zu (z. B.
  accountGuard ✓, instantBanWords !, moderation ⚑, imageModeration ▧,
  boostRoles ◇, memberVerify ✓, general ⚙).
- Markenemblem und Serverlogo sind CSS-Formen (kein Bild); Kennzahlen-Symbole
  sitzen in abgerundeten Flächen oben rechts in der Metrikkarte.
- **Status- und Aktionssymbole** sind ausschließlich dekorativ; Beschriftungen
  stehen als Text daneben.

### 4.3 Abstände, Radien, Fokus

- Inhalt maximal 1510 px, seitlich `clamp(20px, 3vw, 60px)`, oben 12 px,
  unten 25 px; Kartenpadding 24 px (`18px` in der Detail-Seitenleiste),
  Rasterabstände 12 px (Module), 13–16 px (Kennzahlen/Karten), 4–7 px in
  Listen und Kategorien.
- Radien: Karten/Panels ca. 18–20 px (`var(--radius)`), Hero 30 px,
  Kategorie-/Tab-Schaltflächen 11–13 px, Eingabefelder ca. 10–11 px,
  Kennzahlen 18 px, Modul-Glyph 42 × 42 px (Detail 62 × 62 px) mit
  abgerundetem Quadrat, Favoritenstern 29 × 30 px, Switches ca. 42 × 24 px.
- Fokus: `:focus-visible` mit 2 px Outline und 2–3 px Offset in
  `--fh-action-outline` (im Hero/Header `--fh-page-ink`), zusätzlich
  `outline-color` für Tab-, Karten- und Kategorie-Schaltflächen; Formularfokus
  über Rahmen + 3-px-Schatten. Die ersten acht Tab-Stationen der Übersicht
  zeigen im Test einen sichtbaren Fokusrahmen (KEY-05).
- Abstände in Kopfleiste/Navigation: Kopfleiste 19 px vertikal, 26 px Gap
  (≤1250 px 12 px); Navigationseinträge 44 px Mindesthöhe, 14 px
  Horizontalpadding, 13 px Radius, 7 px Gap; Themenselect 112–160 px breit.

## 5. Modulkarten, Favoriten und Kategorien

### 5.1 Katalog

- **Kopf:** Seitentitel „Module“, Untertitel „Fallen Heaven ·
  Modulverwaltung“, Button „System & Diagnose“; Zusammenfassungsleiste mit
  „33 Module gesamt“, „24 Aktiv“ (grüner Punkt), „9 Inaktiv“ und Notiz
  „Archivstand · 18.12.2026 / Offline-Designvorschau“.
- **Zweispaltiges Layout:** links klebende Kategorienleiste (210–245 px) mit
  Überschrift „Module entdecken“, „Alle Module 33“, „Favoriten 0“ (Star),
  Trennlinie und den sechs Gruppen; rechts Suchergebnisbereich. Bei ≤1060 px
  schmale Leiste (185 px), bei ≤760 px eine Spalte mit umgebrochener
  Kategorienleiste (Grid, 2 Spalten ≤900 px).
- **Gruppen (Master):** Sicherheit & Moderation 7, Community 5, Rollen &
  Economy 8, Server & Voice 6, Integrationen 4, System 3. Jede Gruppe hat
  Icon und Zähler; die Kategorie-Schaltflächen zeigen `aria-pressed`.
- **Steuerleiste:** Suchfeld „Modul suchen …“ (`aria-label="Module
  durchsuchen"`), Statusauswahl (Alle Status / Aktiv / Inaktiv), Sortierung
  (Standard / Name A–Z), Karten-/Listenansicht (zwei Icon-Schaltflächen mit
  `aria-pressed`). Ergebniszeile: „33 Module“ (`aria-live="polite"`) und
  „Filter zurücksetzen“ (setzt Gruppe, Status und Suchtext zurück; Sortierung
  und Ansicht bleiben).
- **Kachel (Kartenansicht):** Icon-Glyphe (42 px), Status-Chip „Aktiv“ mit
  grünem Punkt bzw. „Inaktiv“ ohne Punkt, Favoritenstern, Titel als
  Schaltfläche (`module-name`), Kurzbeschreibung, Fußzeile mit Meta-Text
  („9 Archivfelder“, bei `botProfile` „5 Bereiche“, bei 0 Feldern
  „8 Ansichten“ – betrifft `imageModeration`) und „Konfigurieren →“.
  Hover hebt die Karte um 3 px an und verstärkt den Rahmen. Die Listenansicht
  (`as-list`) ist einzeilig mit 82 px Mindesthöhe, Icon/Status/Stern links,
  Text in der Mitte, Meta/Aktion rechts.
- **Suchen/Filter/Sortierung:** Suche prüft Name, Beschreibung, ID und
  Gruppennamen; Status filtert über die 9 inaktiven IDs; Sortierung „Name
  A–Z“ sortiert mit `localeCompare(…, 'de')` und hebt die Gruppierung auf.
  Leerer Treffer: „Keine passenden Module / Ändere die Suche oder die Filter.“
  mit Button „Alle Module anzeigen“.
- **Favoriten:** `Set` im Speicher, Persistenz in
  `localStorage['fhcc.designE.favorites']` (JSON-Array, gegen bekannte
  Modul-IDs validiert), Stern in Kachel und Detailkopf, `aria-pressed`,
  wechselndes `aria-label` („Zu Favoriten hinzufügen“ / „Aus Favoriten
  entfernen“), Kategorie „Favoriten“ mit Zähler. Der `render()`-Wrapper merkt
  sich vor dem Neuzeichnen ID, `aria-label` und `onclick` des fokussierten
  Elements und stellt den Fokus danach auf dem passenden neuen Element wieder
  her; im Test bleibt der Fokus nach dem Umschalten auf dem Stern (MOD-03).
  Bei leerer Favoritenansicht erscheint derselbe Leerzustand mit
  „Alle Module anzeigen“.
- **Abgleich:** Die Master-Metadaten weichen vom verbindlichen
  Funktionskatalog ab (3 Titel, 31 Gruppen, 31 Felderzahlen, 33
  Beschreibungen; siehe [Modulabgleich](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md)).
  Die 9 inaktiven Module im Master sind `botProfile`, `moderation`,
  `imageModeration`, `birthdays`, `autoresponder`, `tickets`, `emojiManager`,
  `autoRole`, `antiraid` (synthetische Vorschauwerte, keine Katalogdaten).

### 5.2 Moduldetail

- **Kopf:** Button „← Alle Module“, Kopfkarte mit 62-px-Icon, Gruppenname als
  Eyebrow, H1, Kurzbeschreibung, Status-Chip und Favoritenstern.
- **Dreispaltiges Detail:** linke Registerleiste (210 px, `detail-rail`,
  `aria-label="Moduleinstellungen"`, Einträge als `category-btn` mit
  `aria-pressed`), mittlere Karte mit Einstellungen, rechte Seitenkarten
  (bei ≤1450 px unter dem Inhalt zweispaltig, ≤900 px einspaltig, ≤760 px
  alles einspaltig). Insgesamt 33 Detailansichten mit **105 Registern**
  (2 bis 8 Register je Modul; `imageModeration` hat 8:
  Übersicht, Erkennungseinstellungen, Automatische Aktionen,
  Team-Abstimmung, Channel-Verwaltung, Moderationshistorie, Statistiken,
  API & Systemstatus). `botProfile` hat die fünf Register Bot-Profil,
  Anwendungsbranding, Serverprofil, Presence, Anwenden & Vorschau (separater
  Editor, §7.4).
- **Inhalte:** Vier Module haben ausgearbeitete Beispielseiten
  (`examplePages`): `boostRoles` (4 Register, 7 Schalter),
  `memberVerify` (4 Register, 8 Schalter), `heavenEconomy` (4 Register, 5
  Schalter), `imageModeration` (4 von 8 Registern mit je 1 Schalter, übrige
  leer). Alle übrigen Module zeigen im ersten Register einen Schalter
  „Modul aktivieren“ (Standard = Aktivstatus) und einen Hinweis mit der
  Kurzbeschreibung; weitere Register zeigen den Leerzustand
  „Gestaltung dieser Konfigurationsgruppe. Die produktiven Felder werden
  erst bei Integration übernommen.“
- **Schalter:** `check()` erzeugt einen Switch mit `aria-label`, Standardwert
  `activeModule(id)`; Änderung schreibt in `state.draft` und setzt
  „Ungespeicherte Vorschauänderungen“. „Vorschau speichern“ überträgt den
  Entwurf in `state.saved` und speichert `fhcc.designE.preview.v2`
  (`saved`, `studioSaved`, `retentionSaved`, `haloEnabled`); Toast „Modul
  lokal gespeichert. Keine Live-Konfiguration geändert.“ „Zurücksetzen“
  verwirft nur ungespeicherte Entwürfe (nicht den gespeicherten Stand).
  Nach Neuladen bleiben gespeicherte Werte erhalten (DET-02/DET-03).
- **Querverweise:** `boostRoles` Register 3/4 → „Embed Studio öffnen“;
  `memberVerify` Register 2 → „Halo-Testlabor“, Register 4 →
  „Verify-Protokolle“; `heavenEconomy` → „Economy öffnen“.
- **Seitenkarten:** „Modulstatus“ (Archivstatus Aktiv/Inaktiv, Felder bzw.
  „8 Unteransichten“, Offline-Hinweis), bei `boostRoles` „Boost-Abgleich“
  (58 Boosts, 39 Booster, Button Server-Boosts), bei `memberVerify`
  „Verify-Werkzeuge“ (Protokolle, Halo-Testlabor), sonst
  „Designvorschau“-Hinweis.

## 6. Animationen, Hintergrundeffekte und Übergänge

- **StarryNight-Himmel:** `.sky` mit `linear-gradient(180deg, sidebar-alt,
  sidebar)`, darüber `<canvas class="starrynight-stars">`. `initStars()`
  erzeugt `ceil(Breite × Höhe / 4000)` Sterne (bei 1440 × 900: 324) mit
  Position in Prozent, Größe 1 oder 2 px, Opazität 0,5–1 und für 20 % der
  Sterne eine von vier Twinkle-Ebenen (im Test 67 Glows). `paintStars()`
  zeichnet DPR-abhängig (Canvas × `devicePixelRatio`), Farbe
  `--spice-star`. Vier CSS-Ebenen (`.starrynight-twinkle-1…4`) animieren
  Glows mit `twinkle1`–`twinkle4` (5 s linear, infinite, unterschiedliche
  Phasen). Ein `ResizeObserver` zeichnet nach 150 ms Verzögerung neu.
- **Sternschnuppen:** `initMeteors()` erzeugt vier `<span
  class="shootingstar">`; `launchMeteor()` bewegt sie per Web Animations API
  (`rotate(315deg) translateX(0 → -1500px)`, Dauer 3–6 s, zufälliger Start
  oben rechts oder rechts, Verzögerung 0–7 s, Endlos-Wiederholung mit neuer
  Zufallsdauer). Glow über `boxShadow` in `--spice-shooting-star-glow`.
  Bei `document.hidden` werden Animationen pausiert
  (`data-sky-paused="true"`).
- **Schalter „Animation an/aus“:** `syncMotion()` setzt `data-motion`
  (`on`/`off`), `aria-pressed`, Beschriftung und deaktiviert den Schalter bei
  `prefers-reduced-motion: reduce` mit Titel „Systemeinstellung: reduzierte
  Bewegung“. Bei „aus“ werden Sternschnuppen entfernt, Twinkle-Animationen
  gestoppt (`animation: none`, Glows bleiben statisch), Übergänge und
  Animationen per CSS auf 0,001 ms gesetzt. Der Schalter wird nicht
  gespeichert (F-ANIM-01).
- **Weitere Keyframes (10 insgesamt):** `grow` (Fortschrittsbalken),
  `view-in` (0,3 s, gestaffelt 25/50/75 ms für die ersten vier Kinder von
  `#view`), `dialog-in` (0,26 s) / `veil-in` (0,35 s) / `dialog-out` /
  `veil-out` (Schließen 180 ms), `twinkle1`–`twinkle4`.
- **Reveal beim Scrollen:** Der `render()`-Wrapper beobachtet Karten und
  Modulkarten unterhalb des sichtbaren Bereichs per `IntersectionObserver`
  (Schwelle 0,12) und fügt beim Eintritt `reveal-on-scroll` hinzu.
- **Weitere Übergänge:** Flyout/Veil 0,36–0,4 s; Schaltflächen, Tabs,
  Kacheln, Zeilen und Eingabefelder 0,2–0,38 s; Toast `view-in` 0,26 s;
  Sternschnuppen- und Twinkle-Effekte sind die einzigen dauerhaft laufenden
  Animationen. Bei `prefers-reduced-motion: reduce` wird zusätzlich global
  die Animationsdauer auf 0,001 ms gesetzt.
- **Leistung:** Der Master wurde **nicht** auf CPU, RAM oder GPU gemessen
  (NP-01); die Budgets aus [Plan](FHCC-5.0-PHASE-04-PLAN.md) §6 gelten für
  die spätere App-Implementierung (P04-05).

## 7. Schaltflächen, Dialoge und sämtliche interaktiven Elemente

### 7.1 Schaltflächen und Formularelemente

- `.btn` (primär, gefüllt mit `--fh-action`/`--fh-action-ink`), `.btn.secondary`
  (erhöhte Fläche), `.btn.small`, `.iconbtn`, `.searchbtn` mit `<kbd>Strg K</kbd>`,
  `.text-btn` („Filter zurücksetzen“), `.tab`/`.admin-nav .tab`,
  `.category-btn`, `.favorite-btn`, `.tile-open`, `.view-toggle button`,
  `.theme-trigger` (nicht verwendet; das native `<select id="theme">` ist der
  Trigger), `.bp-file-button`, `.bp-tag-remove`.
- Eingaben: Text, Suche, Zahl (`retentionDays`, min 1, max 3650, step 1),
  Farbe (`embedColor`), Auswahl (Theme, Status, Sortierung, Sprache,
  Vorlage, Bot-Status/Aktivitätstyp), Textarea (`embedText`, Bot-Felder),
  Schalter (`.switch` als Checkbox), Datei (6 Bot-Bildfelder).
- Zustände: Hover, Active, `:focus-visible`, `:disabled` (Opacity 0,6,
  `cursor:not-allowed`), `aria-pressed`/`aria-current` für Umschalter und
  Navigation. Ladezustände gibt es nur im Bot-Editor („Bild wird geladen …“
  bei Dateiverarbeitung, Button deaktiviert).
- Kennzeichnungen: `.pill`, `.module-state`, `.snapshot-check`, `.live-dot`,
  `.demo` („DESIGNVORSCHAU“), `.line-tail`/`.ok` (Statuswerte), `.muted`.

### 7.2 Dialog (Suche) und Toast

- Ein `<dialog id="dialog">` mit Kopfzeile (Titel `#dialog-title`,
  Schließen-Button) und `#dialog-body`; Inhalt wird pro Öffnung neu aufgebaut
  (Sucheingabe + Trefferliste `.list`). Native Modalität, Fokusfalle,
  `Escape`, Klick außerhalb; Schließen-Override mit 180-ms-Animation (siehe
  §2.3). Kein weiterer Dialog im Master; Moduldetails sind Seiten, kein
  Modal.
- `#toast` unten rechts (`position:fixed`, `role="status"`, `hidden`),
  Nachrichten: „Modul lokal gespeichert. Keine Live-Konfiguration geändert.“,
  „Vorschauänderungen zurückgesetzt.“, „Halo-Vorschau lokal
  aktiviert/deaktiviert.“, „Aufbewahrung nur für die Vorschau gespeichert.“,
  „Embed-Entwurf nur lokal gespeichert.“, „Bot-Profil als lokaler Entwurf
  gespeichert.“, „Entwurf auf den letzten gespeicherten Stand
  zurückgesetzt.“, „Bitte prüfe die aufgeführten Angaben.“,
  „Bitte warte, bis die Bildvorschau geladen ist.“, „Bitte prüfe die
  aufgeführten Angaben.“ u. a.; Anzeigedauer 3,2 s (`notify`).

### 7.3 Flyout, Schleier und Kopfleisten-Elemente

Siehe §2.2. Zusätzlich: Mauskontakt auf einen Navigationseintrag ohne
Flyout schließt ein offenes Flyout; Fokus auf Theme-Auswahl oder
Pointerdown schließt es; der Schließen-Button im Flyout setzt den Fokus
zurück; der Schleier (`#nav-veil.open`) blendet mit Unschärfe ein.

### 7.4 Bot-Profil-Editor (`botProfile`)

- **Register:** Bot-Profil (Identität + Profilbilder), Anwendungsbranding
  (App-Informationen, App-Tags, App-Medien), Serverprofil (Server-Spitzname,
  Server-Bio, Servermedien), Presence (Status, Aktivitätstyp, Aktivitätstext,
  Stream-URL, Vorschau), Anwenden & Vorschau (Änderungsliste, Optionen
  „Beim Start anwenden“, „Bilder erneut anwenden“, Übersicht).
- **Felder und Grenzen (`BOT_CAPS`):** `username` 32, `nickname` 32,
  `description` 400, `bio` 190, `activity` 128, `streamUrl` 2048;
  Schalter `applyOnStart`, `forceImages`; Tags max. 5, je 1–20 Zeichen;
  Status `online`, `idle`, `dnd`, `invisible`; Aktivitätstypen `none`,
  `playing`, `watching`, `listening`, `competing`, `streaming`, `custom`.
  Standardwerte: Benutzername „Fallen Heaven“, Spitzname „Fallen Heaven AI“,
  Beschreibung „https://discord.gg/fallen-heaven“, fünf Beispiel-Tags
  (moderation, leveling, ai, utility, community), Status online.
- **Assets:** sechs Bereiche `avatar`, `banner`, `appIcon`, `appCover`,
  `serverAvatar`, `serverBanner`. Eingabe per Dateiauswahl oder lokaler
  Referenz (URL/Pfad als Text). Dateien: PNG, JPEG, WebP, GIF; max. 384 KiB,
  mindestens 1 Byte; zusätzlich Dekodierprüfung über `Image` (Breite/Höhe > 0,
  max. 16.000.000 Pixel). Fehlermeldungen erscheinen am Asset; ungültige
  Dateien werden nicht übernommen. Kein Netzwerkabruf einer Referenz.
- **Vorschau:** `botProfileCard(scope)` rendert Karte mit Banner, Avatar,
  Presence-Punkt, Name, APP-Label, Aktivität und Beschreibung für die
  Vorschau „Bot-Profil“, „App“ oder „Serverprofil“ (Serverprofil erbt
  Avatar/Banner vom globalen Profil, wenn kein eigenes Bild gesetzt ist).
- **Speichern/Validieren:** `botValidate()` prüft Längen, Benutzername
  (2–32 Zeichen, keine Rand-Leerzeichen, keine Steuerzeichen), Steuerzeichen
  in Spitzname/Bio/Aktivität, Tags (max. 5, 1–20 Zeichen, keine Duplikate),
  Status und Aktivitätstyp, Pflicht-Aktivitätstext bei Typ ungleich `none`,
  Stream-URL (bei `streaming` gültige HTTPS-Adresse zu Twitch oder YouTube),
  Anwendeoptionen (Boolean) und Assets. Fehlerliste als `role="alert"`-Box
  „Bitte korrigieren“; Speichern nur bei gültigem Entwurf; Ablage in
  `localStorage['fhcc.designE.botProfile.v1']`, Status „Lokal gespeichert“;
  „Zurücksetzen“ stellt den gespeicherten Stand wieder her. Geprüft: leerer
  Benutzername wird abgelehnt, falscher Dateityp und 400-KiB-Datei werden
  abgelehnt, gültiges PNG wird übernommen, Speichern und Neuladen
  funktionieren (BOT-01).

### 7.5 Halo-Testlabor (`community / halo`)

- Karte „Halo-Testlabor“ mit Sprachauswahl DE/EN (`#chatLang`), Pill „Lokale
  Beispieldarstellung“, Chatbereich `#chat` (`role="log"`,
  `aria-live="polite"`), Begrüßungsblase (DE: „Hey, schön, dass du hier
  bist! 🖤 …“, EN: „Hey, glad you’re here! 🖤 …“), Formular `.chat-compose`
  mit Eingabe (`#chatInput`, maxlength 1000, `aria-label` sprachabhängig) und
  „Senden“. Senden erzeugt eine Mitgliedsblase und eine feste Offline-Antwort
  („Offline-Vorschau: keine Modellantwort erzeugt.“ bzw. englisch); maximal
  100 Nachrichten je Sprache im Speicher; Eingabe wird geleert; Chat scrollt
  ans Ende. Sprachwechsel setzt Fokus auf die Sprachauswahl.
- Karte „Modell“: statische Zeilen „qwen3.5:4b-q4_K_M“ (Konfiguriertes
  Modell) und „Offline“ (Keine Modellverbindung), Schalter „Halo aktivieren“
  (deaktiviert Eingabe und Senden, gespeichert in `haloEnabled`, Toast);
  Karte „Wissensquellen“ mit Hinweis, dass keine produktiven Regeln geladen
  werden; Karte „Gesprächsführung“ mit Hinweis auf die Original-App.
- Geprüft: Senden, Sprachwechsel mit Fokus, Deaktivieren mit Speicherung
  über Neuladen (HALO-01). Keine Modellverbindung, keine Ollama-Anfrage.

### 7.6 Embed Studio (`studio`)

- 6 Vorlagen (`Willkommen`, `Regeln`, `Ankündigung`, `Level Up`,
  `Aktivitäts-Liga`, `Steam Workshop`) × 2 Sprachen (Deutsch, English);
  Standardinhalte je Vorlage/Sprache in `embedDefault()`. Eingaben: Titel
  (max. 256), Beschreibung (Textarea, max. 4096), Akzentfarbe
  (`<input type="color">`, Standard `#9a8cff`; Farbwert nur als
  `#rrggbb` übernommen). Live-Vorschau „Discord-Vorschau“ mit Karte „Fallen
  Heaven“ und gefärbtem Rand; bei Eingabe sofortige Aktualisierung und Status
  „Ungespeicherter Entwurf“. „Entwurf speichern“ legt den Entwurf unter
  `state.studioSaved['de|en:Vorlage']` in `fhcc.designE.preview.v2` ab
  (Status „Lokal gespeichert“, Toast). Vorlagen-/Sprachwechsel setzt Fokus
  auf das jeweilige Auswahlfeld. Geprüft: 6 Vorlagen, Live-Vorschau,
  Speichern, Wechsel mit Fokus, gespeicherter Entwurf beim Zurückwechseln
  (STU-01). Kein Discord-Versand.

### 7.7 Website Studio (`web`), Serververwaltung, Accounts, System

- Website Studio: Karten „Seiten“ (Startseite, Karriere), „Darstellung“ mit
  drei Tabs „Desktop“ (100 %), „Tablet“ (75 %), „Mobil“ (45 %)
  (`aria-pressed`, aktive Klasse `.tab.active`), „Vorschau“ mit
  `#webViewport` (Breite in Prozent, `min-height:300px`, Zeilenfläche,
  Überschrift „FALLEN HEAVEN“, Untertitel „Website-Editor ·
  Layoutvorschau“) und Hinweis, dass die echte Website nicht geladen wird.
  Geprüft: Breitenverhältnisse 1,0 / 0,75 / 0,45 und `aria-pressed` (WEB-01).
  Kein iframe, keine externe Seite.
- Aufbewahrung (Verify): `#retentionDays` (1–3650), `saveRetention()` prüft
  ganze Zahl, zeigt bei Fehler „Bitte eine ganze Zahl zwischen 1 und 3650
  eingeben.“ und fokussiert das Feld, sonst „Lokal gespeichert: N Tage“ und
  Toast; Wert in `retentionSaved` (SRVIS-02).
- Server-Boosts, Events, Mitglieder, Kanäle & Rollen, VIP, Backups,
  Systemereignisse: überwiegend lesende Platzhalter mit deaktivierten
  Suchfeldern und ehrlichen Leerzuständen („Keine … geladen“), dazu
  Querverweise (Booster-Rollen konfigurieren, Economy öffnen, Halo öffnen,
  Modul konfigurieren, Halo-Testlabor, Protokolle).
- Accounts: keine Zugangsdaten, keine Tokens; Liste der Kontotypen.
- System & Diagnose: vier Kennzahlen, Dienstzustand, Diagnose-Hinweis
  „Keine aktuellen Systeminformationen verfügbar.“ und drei Zeilen mit
  Verweis auf die produktive App.

## 8. Responsives Verhalten

### 8.1 Regeln im CSS

**15 verschiedene Media-Query-Bedingungen** (34 Vorkommen im CSS; Basis +
StarryNight-Schichten):
`min-width:1650px`, `max-width:1450px`, `max-width:1250px`,
`max-width:1150px`, `max-width:1060px`, `max-width:1020px`,
`max-width:900px`, `max-width:850px`, `max-width:760px`,
`max-width:520px`, `max-width:450px`, `max-width:400px`,
`max-width:380px`, `min-width:1600px`, `prefers-reduced-motion:reduce`.

**4 Container-Query-Bedingungen** (7 Vorkommen) auf `.content-inner`
(`container-type:inline-size`, Name `fhcc-view`): `max-width:1100px`, `max-width:900px`, `max-width:820px`,
`max-width:520px`. Sie messen die echte Inhaltsbreite (auch bei
eingebetteten schmalen Bereichen) und ergänzen die Fenster-Breakpoints.

Wesentliche Wirkungen:

- **≤1450 px:** Modulkacheln zwei Spalten; Detail-Seitenleiste unter dem
  Inhalt (zweispaltig); `module-detail-shell` 190 px + Inhalt.
- **≤1250 px:** kompaktere Kopfleiste (Gap 12 px), Navigation 12 px/Padding
  9 × 10 px, Themenselect min. 102 px, Bewegungsschalter nur Icon mit
  CSS-`:before`-Glyphe ✧, Marke kleiner.
- **≤1020 px:** Kopfleiste bricht um (`flex-wrap`), Navigation volle Breite
  mit horizontalem Scrollen, Einstellungen rechts.
- **≤1060 px:** Modulkategorienleiste 185 px, Detail-Rail 190 px.
- **≤900 px:** Dashboard-, Detail- und Mini-Raster einspaltig; Hero und
  Seitenkopf umbrechen; Metrik-Symbole ausgeblendet; Container ≤900 px:
  Modulbrowser und Detail einspaltig, Kategorien-/Detail-Rail als
  2-spaltiges Grid.
- **≤850 px:** Boost-Statistiken 2 × 2.
- **≤760 px:** Modulbrowser und Detail einspaltig; Kategorienleiste als
  umgebrochenes Flex-Raster; Shell einspaltig (Basisregel); kompaktere
  Abstände.
- **≤520 px / Container ≤520 px:** Formularfelder einspaltig,
  Metrik-Schrift `clamp(22px, 6.8vw, 33px)`, Footer umbricht, Modulkacheln
  und Listen einspaltig, Detail-Rail/Kategorien einspaltig,
  Detail-Kopf/Speicherleiste umgebrochen (Meldung volle Breite).
- **≤450 px / ≤400 px / ≤380 px:** weitere Verkleinerungen (u. a. Footer
  umgebrochen, Flyout-Raster bei ≤400 px einspaltig, Demo-Label 10 px,
  Marke 16 px).

### 8.2 Tatsächlich geprüfte Darstellung

Matrix aus 9 Ansichten × 11 Fensterbreiten (380, 390, 430, 520, 600, 768,
940, 1024, 1280, 1440, 1920 px): **kein waagerechter Überlauf** in
Dokument, Inhalt oder Ansicht (RESP-01). Bei 600 px ist das Modulraster
zweispaltig (2 × 280 px), bei 520, 390 und 380 px einspaltig (RESP-02;
Container-Query greift unterhalb von 520 px Inhaltsbreite). Die Navigation
scrollt bei 1280, 1024, 600, 520, 430, 390 und 380 px horizontal in ihrer
eigenen Zeile (`navScrolls: true`), ohne die Seite zu verbreitern.
Aufnahmen: 600 × 900, 940 × 740, 1280 × 820, 390 × 844 (Übersicht, Module,
Booster-Rollen) unter
[reports/screenshots/design-master/](../reports/screenshots/design-master/index.html).

**Grenzen:** Die Breiten unter ca. 500 px wurden über CDP-Geräte-Emulation
in Chrome Headless auf Windows geprüft, nicht auf einem echten schmalen
Display und nicht mit echter Windows-DPI-Skalierung (F-RESP-01; T-02 bleibt
offen). Ein Querformat-Test (z. B. 844 × 390) war nicht Teil der Matrix.

## 9. Sämtliche JavaScript-Funktionen

Die Datei enthält 93 benannte Funktionen und 24 Arrow-Funktionskonstanten.
Die folgende Zuordnung nennt jede Funktion und ihren Zweck (Namen exakt wie
im Skript).

### 9.1 Zustand, Speicherung und Rahmen

| Funktion | Zweck |
| --- | --- |
| `loadLocal` | Lädt und validiert `saved`, `studioSaved`, `retentionSaved`, `haloEnabled` aus `fhcc.designE.preview.v2` |
| `persistLocal` | Schreibt diese vier Bereiche zurück; gibt Erfolg (try/catch) zurück |
| `navigate` | Erste Definition der Hauptnavigation; wird später durch die Flyout-fähige Neuzuweisung (siehe unten) überschrieben |
| `go` | Wechselt `page`/optional `sub`, schließt Modulauswahl, rendert, scrollt nach oben |
| `setSub` | Wechselt das Register der Serververwaltung und fokussiert das aktive Register |
| `notify` | Zeigt die Toast-Nachricht 3,2 s an (`role="status"`) |
| `render` | Zeichnet die aktuelle Ansicht, Brotkrume und (im Wrapper) Fokuswiederherstellung/Reveal |
| `openSearch` | Baut und öffnet den modalen Suchdialog; enthält die lokale Funktion `update` |
| `hideMenu` | Schließt das Flyout, setzt `inert`, `aria-hidden`, `aria-expanded`, Schleier, optional Fokus zurück |
| `showMenu` | Öffnet ein Flyout für `community`, `modules` oder `studioGroup`, erzeugt Einträge |
| `closeSoon` | Verzögertes Schließen (170 ms) nach Verlassen, außer angeheftet/innen fokussiert |

### 9.2 Übersicht, Module, Katalog, Detail

| Funktion | Zweck |
| --- | --- |
| `dashboard` | Rendert die Übersicht (Hero, Kennzahlen, Serveraktivität, Systemstatus, Mini-Karten) |
| `field` | Hilfsfunktion für `<label class="field">` |
| `check` | Erzeugt einen Schalter (Switch) mit Label, Beschreibung, Standardwert und Entwurfsänderung |
| `markDirty` | Setzt `#saveState` auf „Ungespeicherte Vorschauänderungen“ |
| `groupButton` | Erzeugt eine Kategorie-Schaltfläche mit Icon, Label und Zähler |
| `moduleSet` | Validiert und setzt `browserState` (Gruppe, Status, Sortierung, Ansicht) und rendert neu |
| `clearModuleFilters` | Setzt Gruppe, Status und Suchtext zurück und rendert neu |
| `toggleFavorite` | Schaltet Favorit um, speichert in `localStorage` und rendert neu |
| `moduleList` | Rendert die Modulverwaltung (Zusammenfassung, Kategorien, Steuerleiste, Raster) |
| `moduleSelection` | Filtert und sortiert die Module nach Gruppe, Status, Suche und Sortierung |
| `moduleTile` | Rendert eine Modulkachel (Icon, Status, Favorit, Titel, Text, Meta, Aktion) |
| `filterMods` | Wendet Suche/Filter an, aktualisiert Zähler und Grid/Leerzustand |
| `openModule` | Öffnet ein Modul (setzt Seite, Modul, erstes Register), rendert, schließt Dialog |
| `setModuleTab` | Wechselt das Detailregister und fokussiert es |
| `moduleNav` | Rendert die Registerleiste des Moduls |
| `detailBody` | Rendert den Inhalt eines Registers (Beispielseiten, Standardschalter, Leerzustand, Querverweise) |
| `moduleDetail` | Rendert die vollständige Detailansicht (inkl. Bot-Profil-Sonderfall) |
| `resetDetail` | Verwirft Entwürfe des aktuellen Moduls (bzw. Bot-Reset) und benachrichtigt |
| `saveDetail` | Überträgt Entwürfe in `saved`, persistiert lokal, aktualisiert Status/Toast |

### 9.3 Bot-Profil-Editor

| Funktion | Zweck |
| --- | --- |
| `botDefaults` | Liefert den Standardentwurf (Felder, Tags, Status, sechs leere Assets) |
| `botImageData` | Validiert eine Data-URL als zulässiges Bildformat |
| `botStreamValid` | Prüft die Stream-URL (leer oder http/https) |
| `botValidate` | Vollständige Entwurfsprüfung (Längen, Zeichen, Benutzername, Tags, URL) und Fehlerliste |
| `botReadSaved` | Lädt und bereinigt gespeicherten Bot-Entwurf aus `fhcc.designE.botProfile.v1` |
| `botDirty` | Vergleicht Entwurf mit gespeichertem Stand |
| `botChangedLabels` | Listet geänderte Felder/Assets für die Änderungsansicht |
| `botSetText` | Übernimmt Textfeldwert (mit Längenprüfung) in den Entwurf und aktualisiert die Ansicht |
| `botSetOption` | Setzt Status, Aktivitätstyp oder Schalter im Entwurf |
| `botAddTag` | Fügt Tag mit Prüfung (Länge, Duplikat, max. 5) hinzu |
| `botRemoveTag` | Entfernt Tag an Index |
| `botCancelImage` | Bricht laufende Bildlesevorgänge für ein Asset ab (Zähler) |
| `botSetRef` | Setzt lokale Bildreferenz (Text) für ein Asset |
| `botClearImage` | Leert ein Asset und rendert neu |
| `botFileError` | Setzt Asset-Fehlermeldung, entfernt Pending-Status |
| `botReadImage` | Prüft Dateityp/Größe, liest per FileReader, prüft Data-URL und Bildabmessungen |
| `botSave` | Validiert, speichert Entwurf in `localStorage`, aktualisiert Status/Toast |
| `botReset` | Verwirft ungespeicherte Änderungen, stellt gespeicherten Stand wieder her |
| `botSaveStatus` | Liefert Statustext (geladen/ungespeichert/gespeichert/Sitzung) |
| `botRefresh` | Aktualisiert Speicherstatus, Fehlerliste und Live-Vorschau in der Ansicht |
| `botErrorsMarkup` | Rendert die Fehlerbox (`role="alert"`) mit Korrekturhinweisen |
| `botScopeForTab` | Ordnet Register der Vorschauart global/app/server zu |
| `botActivityText` | Erzeugt Anzeigetext aus Status/Aktivitätstyp/Aktivitätstext |
| `botImg` | Rendert ein Asset als `<img>` mit leerem `alt` aus geprüften Daten |
| `botInitials` | Erzeugt Initialen für den Avatar-Platzhalter |
| `botProfileCard` | Rendert die Profilkarte für die Live-Vorschau |
| `botText` | Erzeugt ein Bot-Textfeld mit Zähler und Hinweis |
| `botSelect` | Erzeugt ein Bot-Auswahlfeld |
| `botAsset` | Erzeugt einen Asset-Block (Vorschau, Datei-Button, Referenzfeld, Entfernen) |
| `botSection` | Erzeugt einen Abschnitt mit Titel, Hinweis und Inhalt |
| `botToggle` | Erzeugt einen Schalter für Bot-Optionen |
| `botTags` | Erzeugt Tag-Liste und Eingabeformular |
| `botChanges` | Rendert die Liste der offenen Änderungen |
| `botOverviewContent` | Rendert die Übersichtsseite „Anwenden & Vorschau“ |
| `botBody` | Wählt und rendert den Inhalt des aktiven Bot-Registers |
| `botSide` | Rendert die rechte Vorschau-/Wirkungsbereichsspalte |
| `botSavebar` | Rendert Fehlerbox, Speicherstatus und Schaltflächen |

### 9.4 Serververwaltung, Halo, Studios, Accounts, System

| Funktion | Zweck |
| --- | --- |
| `serverPage` | Rendert die neun Register der Serververwaltung |
| `saveRetention` | Validiert und speichert die Aufbewahrungsdauer (1–3650 Tage) |
| `haloPage` | Rendert das Halo-Testlabor (Chat, Sprache, Modell, Schalter) |
| `changeHaloLang` | Wechselt die Sprache (de/en), rendert neu, fokussiert die Auswahl |
| `setHaloEnabled` | Schaltet Halo um, speichert lokal, rendert neu, Toast |
| `chatSend` | Verarbeitet das Chatformular: Blase, Offline-Antwort, 100er-Limit, Scroll |
| `embedKey` | Schlüssel `sprache:vorlage` für Embed-Entwürfe |
| `embedDefault` | Standardtitel/-text/-farbe je Vorlage und Sprache |
| `embedLocal` | Liefert Entwurf, gespeicherten Stand oder Standard für den Schlüssel |
| `studio` | Rendert das Embed Studio (Editor + Discord-Vorschau) |
| `embedUpdate` | Übernimmt Eingaben in Entwurf und Live-Vorschau, setzt Status |
| `saveEmbed` | Speichert Embed-Entwurf lokal im Preview-Speicher, Toast |
| `applyTemplate` | Wechselt die Vorlage, rendert neu, fokussiert die Auswahl |
| `applyEmbedLanguage` | Wechselt die Sprache, rendert neu, fokussiert die Auswahl |
| `accounts` | Rendert die Account-Verwaltung (Leerzustand, Kontotypen) |
| `web` | Rendert das Website Studio |
| `setViewport` | Wechselt die Vorschau-Breite (100/75/45 %) und `aria-pressed` |
| `system` | Rendert System & Diagnose |

### 9.5 StarryNight und Animationen

| Funktion | Zweck |
| --- | --- |
| `applyScheme` | Prüft Schemename, setzt `--spice-*`/`--fh-*` inline, `data-scheme`, Auswahlfeld, speichert, zeichnet Sterne/Meteor-Glows neu |
| `initStars` | Erzeugt Sterne (`ceil(w*h/4000)`), vier Twinkle-Ebenen und Glows, zeichnet Canvas |
| `paintStars` | Zeichnet Sterne DPR-abhängig auf das Canvas |
| `updateMeteorGlow` | Setzt den Glow der Sternschnuppen auf die Scheme-Farbe |
| `launchMeteor` | Startet eine Sternschnuppe per WAAPI, plant Folgelauf, pausiert bei verstecktem Tab |
| `initMeteors` | Erzeugt vier Sternschnuppen-Knoten und startet sie |
| `syncMotion` | Setzt `data-motion`, `aria-paused`, Schalterzustand, startet/stoppt Meteore |

### 9.6 Arrow-Funktionskonstanten (24)

`el` (ID-Lookup), `esc` (HTML-Escaping), `uiIcon` (Glyphe → SVG/Text),
`iconLabel` (Pfeil-Labels), `btn` (Button-Markup), `notice` (Hinweisbox),
`card` (Karte), `line` (Listenzeile), `list` (Liste), `metric`
(Kennzahlkarte), `metrics` (Kennzahlraster), `head` (Seitenkopf), `tabs`
(Register), `table` (Tabelle), `empty` (Leerzustand), `groupOf`
(Modulgruppe), `activeModule` (Aktivstatus), `moduleStatus` (Status-Chip),
`favoritesButton` (Stern), `selected` (Auswahlattribut), `botClone`
(Entwurf kopieren), `random` (Zufallszahl), `handleReduce`
(Reduced-Motion-Listener) und `resizeSky` (verzögertes Neuzeichnen).

### 9.7 Globale Listener, Inline-Handler und DOM-Ereignisse

- `keydown` (Dokument): `Strg/Cmd+K` öffnet Suche; `Alt+1…5` navigieren
  (gesperrt bei offenem Dialog oder in Eingabefeldern); `Escape` schließt
  Flyout und setzt Fokus zurück.
- Suchdialog: `input` auf `#quickSearch` (Filter), `keydown` Enter (erster
  Treffer), `cancel` wird in animiertes `close()` umgeleitet, Klick außerhalb
  schließt, Schließen-Button.
- Flyout: `pointerenter`/`pointerleave` an Auslösern, Flyout und
  Schließen-Button; `click` auf Schleier; `focusin` (Dokument); `keydown`
  ArrowDown an Auslösern.
- Navigation: Klick auf Schaltflächen; Pfeiltasten werden nicht für die
  horizontale Navigation verwendet (Tab-Reihenfolge).
- Theme: `change` auf `#theme`; `pointerdown`/`focus` schließen Flyout.
- Bewegung: Klick auf `#motion-toggle`; `change`/`addListener` auf
  `prefers-reduced-motion`; `visibilitychange`; `ResizeObserver` auf `.sky`.
- `render`-Wrapper: Fokuswiederherstellung, `enter`-Klasse für Ansichtseinblendung,
  Scroll-Reveal; `dialog.close`-Überschreibung für die Schließanimation.
- Inline-Handler: `onclick` für `go`, `openSearch`, `toggleFavorite`,
  `moduleSet`, `clearModuleFilters`, `openModule`, `botClearImage`,
  `botRemoveTag`, `botReset`, `botSave`, `setModuleTab`, `resetDetail`,
  `setSub`, `setViewport`; `oninput`/`onchange`/`onsubmit` für `filterMods`,
  `moduleSet`, `botSetText`, `botSetOption`, `botReadImage`, `botSetRef`,
  `changeHaloLang`, `chatSend`, `setHaloEnabled`, `applyTemplate`,
  `applyEmbedLanguage`, `embedUpdate`, `saveRetention` (indirekt),
  `botAddTag`.

## 10. Datenflüsse, Speicherung und Sicherheit

### 10.1 `localStorage`

| Schlüssel | Inhalt | Validierung beim Lesen |
| --- | --- | --- |
| `fhcc.starrynight.scheme` | Name eines der 7 Schemes | Nur bekannte Namen, sonst Base |
| `fhcc.designE.favorites` | JSON-Array von Modul-IDs | Nur bekannte IDs, sonst leeres Set |
| `fhcc.designE.preview.v2` | `{saved, studioSaved, retentionSaved, haloEnabled}` | Schlüssel nur `^[a-zA-Z0-9-]+$`, Werte Boolean; Studio-Schlüssel nur `^(de\|en):(6 Vorlagen)$`, Längen 256/4096, Farbe `#rrggbb`; Aufbewahrung ganzzahlig 1–3650; Halo Boolean |
| `fhcc.designE.botProfile.v1` | Bot-Entwurf (Felder, Tags, Optionen, sechs Assets mit `ref`/`data`/`name`) | `botReadSaved`/`botValidate` prüfen Typen, Längen, Zeichen, Tags, URLs und Bilddaten; nur eigenes Format |

Alle Zugriffe sind in `try/catch` gekapselt; ohne `localStorage` bleibt die
Vorschau sitzungsbezogen nutzbar (entsprechende Hinweise „Nur für diese
Sitzung gespeichert“). Es werden keine Cookies, keine IndexedDB und keine
Netzspeicher verwendet.

### 10.2 Sicherheit und Datenschutz

- Keine Netzwerkprimitive, keine externen Ressourcen, keine Telemetrie, keine
  Discord- oder Engine-Aufrufe (STA-02, NET-01, NET-02).
- Alle dynamischen Texte werden über `esc()` escaped oder als `textContent`
  gesetzt; Bot-Bilddaten werden nur als Data-URL nach Format-, Größen- und
  Dekodierprüfung gerendert. Externe Bild-URLs werden nicht geladen (die
  Referenzangabe bleibt Text).
- Keine Zugangsdaten, Tokens oder produktiven Daten; Version und Archivstand
  sind statische Zeichenketten. Der Footer kennzeichnet „Offline“ und
  „keine Live-Verbindung“; der Topbar-Schriftzug lautet „DESIGNVORSCHAU“.
- Die Datei enthält keine CSP-Metaelemente; für die spätere App gilt die
  gehärtete CSP/Navigations-Allowlist aus Phase 03 unverändert weiter
  (Leitplanke, keine Übernahme der Vorschau als Produktkonfiguration).

## 11. Befunde, Grenzen und offene Entscheidungen

| ID | Art | Inhalt | Umgang |
| --- | --- | --- | --- |
| F-ANIM-01 | Befund | Bewegungsschalter wird nicht gespeichert | Entscheidung A-05 (persistieren oder ephemer lassen) |
| F-THEME-01 | Befund | Kein Hell/Dunkel-Schalter, `data-theme=light` toter Legacy-Zweig | Entscheidung A-09 (kein Hellmodus in Phase 04) |
| F-A11Y-02 | Befund | Kein Skip-Link zum Hauptinhalt | Entscheidung A-06 (unauffällige Ergänzung) |
| F-RESP-01 | Grenze | 390/380 px nur per CDP-Emulation geprüft | T-02 (echte Windows-DPI-Prüfung) bleibt offen |
| — | Offener Punkt | Modulmetadaten weichen vom verbindlichen Funktionskatalog ab | Abweichung A-01, siehe [Modulabgleich](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) |
| — | Offener Punkt | Historische CSS-Schichten (Sidebar-Basis, Hell, `scheme-grid`) nicht sichtbar | Abweichung A-03 (nur effektives Design portieren) |
| — | Nicht durchgeführt | CPU/RAM/GPU-Messung, Screenreader, Pixelvergleich gegen Implementierung, echte DPI/Tray | Siehe [Prüfplan](FHCC-5.0-PHASE-04-PRUEFPLAN.md); ausdrücklich nicht als bestanden gewertet |

Der Master bleibt unverändert. Alle technisch notwendigen Abweichungen für
die spätere Implementierung sind in
[FHCC-5.0-PHASE-04-PLAN.md](FHCC-5.0-PHASE-04-PLAN.md) §7 (A-01 bis A-11)
begründet und müssen vor Beginn der Implementierung freigegeben werden.
