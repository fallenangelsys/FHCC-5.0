# FHCC 5.0 – Designvergleich: überholte Phase-04-Vorschau ↔ verbindlicher Design-Master

Stand: 19.12.2026 · Phase 04, Entwurfsphase · **keine Implementierung** ·
Designrichtung F1 durch den Owner freigegeben (Original-HTML als Design-Master);
die bisherige Vorschau ist **überholt** · F0 bedingt freigegeben; unabhängige
Kontrolle der Auflagen ausstehend

**Namensraum (AUD-05):** Die IDs `V-01` bis `V-44` in diesem Dokument sind der
historische Namensraum des **Designvergleichs** (überholte Vorschau ↔ Master)
und werden nicht umbenannt. Die visuellen Vergleichstests der späteren App
heißen im [Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) §6.1
`VIS-01` bis `VIS-08` (früher V-01..V-08; der frühere Kontrasttest V-02 ist
jetzt VIS-02).

## 1. Auftrag, Quellen und Methode

Der Owner hat mit der Freigabe vom 19.12.2026 die ursprüngliche HTML-Datei als
verbindlichen Design-Master bestimmt und die bisherige Phase-04-Vorschau als
überholt erklärt. Dieser Bericht vergleicht beide Versionen vollständig und
dokumentiert jede Abweichung, damit die überholte Vorschau nicht versehentlich
weiterverwendet wird.

| Gegenstand | Überholte Vorschau | Verbindlicher Design-Master |
| --- | --- | --- |
| Datei | [design/phase-04-preview/index.html](../../design/phase-04-preview/index.html) (erzeugt aus `index.template.html`) | [design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html](../../design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html) |
| Status | **überholt**, archiviert als historischer Nachweis | **verbindlich**, Designrichtung F1, unverändert |
| Herkunft | Eigene Neuentwicklung durch den Agenten | Originaldatei des Owners |
| Größe | ca. 65,5 KB | 348.905 Bytes, 1.281 Zeilen |
| SHA-256 | nicht bindend | `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d` |
| Prüfung | 14/14 in Chrome Headless ([preview-checks.json](preview-checks.json)) – historisch | 51/51 in Chrome Headless, 4 Befunde ([design-master-checks.json](design-master-checks.json)) |
| Screenshots | 8 Aufnahmen, [Galerie](../screenshots/phase04-preview/index.html) – historisch | 25 Aufnahmen (alle sieben Themes, deterministischer Modus), [Galerie](../screenshots/design-master/index.html) |
| Analyse | [Bericht Phase 04](BEFUNDE-VORSCHAU.md) – historisch | [Design-Master-Analyse](../../docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md) |
| Modulabgleich | [MODUL-ABGLEICH.md](MODUL-ABGLEICH.md) – historisch, Katalog war dort korrekt gebunden | [MODUL-ABGLEICH-DESIGN-MASTER.md](MODUL-ABGLEICH-DESIGN-MASTER.md) – 3 Titel, 31 Gruppen, 31 Felderzahlen, 33 Beschreibungen weichen ab |
| Vergleichsgalerie | – | [reports/screenshots/designvergleich/index.html](../screenshots/designvergleich/index.html) |

**Methode:** Quellcode- und CSS-Analyse beider Dateien (Struktur, Tokens,
Komponenten, Funktionen, Speicherung), Ausführung beider Dateien in Chrome
159 Headless über das DevTools-Protokoll mit frischen Profilen, echte
Maus-/Tastatureingaben, Aufnahmen mit identischen Viewports (1280 × 820,
940 × 740, 600 × 900, 390 × 844, 1440 × 900) und Sichtvergleich. Die
Master-Prüfungen sind mit `node scripts/check-design-master.mjs` und
`node scripts/audit-design-master-modules.mjs` reproduzierbar.

## 2. Gesamturteil

Die überholte Vorschau ist **keine Variante des Masters**, sondern eine
eigenständige Neugestaltung mit anderer Informationsarchitektur, anderer
Farb- und Schriftsystematik und anderem Funktionsumfang. Deshalb ist eine
„Korrektur“ der alten Vorschau nicht möglich; die Implementierung basiert
vollständig auf dem Master. Die alten Dateien, Skripte, Berichte und
Screenshots bleiben als Historie erhalten (Banner „Überholt“), sind aber keine
Abnahmegrundlage mehr.

Kurzfassung der größten Unterschiede:

- **Rahmen/Navigation:** alte Vorschau mit linker Seitenleiste (252 px) und vier
  Ansichten; Master mit horizontaler Kopfleiste, sechs Hauptbereichen, drei
  Flyout-Menüs und 49 Suchzielen.
- **Umfang:** alte Vorschau zeigt Übersicht, Katalog, Favoriten und
  Design-Bausteine; der Master zeigt zusätzlich 33 Moduldetails mit 105
  Registern, Bot-Profil-Editor, neun Serververwaltungs-Register, Halo-Testlabor,
  Embed Studio, Website Studio, Account-Verwaltung und System & Diagnose.
- **Farben:** alte Vorschau mit Dunkel/Hell und fünf Akzenten (Aurora, Ember,
  Abyss, Rose, Gold); Master mit sieben StarryNight-Schemes (Base, Cotton Candy,
  Forest, Galaxy, Orange, Sky, Sunrise) und ohne Hellmodus.
- **Typografie:** alte Vorschau mit Systemschrift (`Segoe UI`-Stapel) und
  Monospace; Master mit eingebetteter DM Sans (Regular/Bold).
- **Animation:** alte Vorschau mit 90 CSS-Sternen und einer CSS-Sternschnuppe;
  Master mit StarryNight-Port (Canvas-Sterne nach Fläche, vier
  Twinkle-Ebenen, Glow-Punkte, vier WAAPI-Sternschnuppen, Pause bei
  verborgenem Tab).
- **Katalog:** alte Vorschau mit fünf Status-Badges, Kategorie-Chips,
  Versionsangaben und Detail-Dialog; Master mit 24/9-Aktivstatus,
  Kachel-Metadaten („Archivfelder“, „Bereiche“, „Ansichten“), Karten-/Listen-
  ansicht, Favoriten in der Kategorienleiste und eigenen Detailseiten.
- **Moduldaten:** alte Vorschau war an den verbindlichen Funktionskatalog
  gebunden (Titel, 6 Kategorien, 521 Felder); der Master zeigt 3 abweichende
  Titel, 6 eigene Gruppen, 458 Felder und 33 eigene Kurzbeschreibungen – hier
  ist eine freigegebene Angleichung nötig (A-01).

## 3. Vollständiger Abweichungskatalog

„Überholte Vorschau“ = bisherige Datei unter `design/phase-04-preview/`.
„Master“ = unveränderte Originaldatei. Alle Angaben sind in den Prüfskripten
und der [Analyse](../../docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md) belegt.

| Nr. | Bereich | Überholte Vorschau | Design-Master (verbindlich) | Bewertung / Umgang |
| --- | --- | --- | --- | --- |
| V-01 | Seitentitel | „FHCC 5.0 · Phase-04-Vorschau (Entwurf)“ | „Fallen Heaven Control Center – Entwurf E – StarryNight“ | Master übernehmen |
| V-02 | Rahmen | Linke Seitenleiste 252 px, Hauptbereich rechts, Sidebar scrollt | Horizontale Kopfleiste (≥76 px) mit Marke, Navigation, Einstellungen; Inhalt darunter, Footer unten | Master übernehmen; alte Sidebar entfällt |
| V-03 | Marke | „FHCC 5.0“ mit ✦-Kachel, Untertitel „Phase-04-Vorschau“, Entwurfs-Chip | Emblem + „FALLEN HEAVEN“ / „CONTROL CENTER“ | Master übernehmen |
| V-04 | Hauptnavigation | 4 Einträge: Übersicht, Modulkatalog, Favoriten, Design-Bausteine | 6 Einträge: Übersicht, Serververwaltung, Module, Content Studio, Accounts, System; 3 Flyouts | Master übernehmen |
| V-05 | Flyout-Menüs | Nicht vorhanden | Serververwaltung (9), Module (6), Content Studio (2) mit Hover, Klick, Pfeiltaste, Escape, Schleier | Master übernehmen, inkl. Tastaturverhalten |
| V-06 | Ansichten | 4: Übersicht, Katalog, Favoriten, Design-Bausteine | 7 Bereiche + 9 Serverregister + 33 Moduldetails + 5 Bot-Register + Halo/Studios | Master übernehmen; alle Master-Ansichten im Plan berücksichtigt |
| V-07 | Übersicht | Titel „Ruhiger Überblick, klare Zustände.“, Hinweisbox, 6 simulierte Kennzahlen mit „Simuliert“-Marke, Schnellzugriffe, „Was der Entwurf beantwortet“ | Hero „FALLEN HEAVEN.“, 4 Kennzahlen (2.097 / 58 / 39 / 24 / 33), Serveraktivität, Systemstatus, zwei Mini-Karten | Master übernehmen |
| V-08 | Statuskennzeichnung | Chip „Simulierte Daten“ in der Kopfzeile; „Simuliert“ an jeder Kennzahl | „DESIGNVORSCHAU“ in der Kopfzeile; „Offline-Designvorschau“ in der Modul-Zusammenfassung; Footer „Offline“ und „Datenstand: 18.12.2026 · keine Live-Verbindung“ | Master übernehmen; ehrliche Offline-Kennzeichnung bleibt Pflicht |
| V-09 | Kopfzeile | Titel/Brotkrume, Simuliert-Chip, Animationen-Schalter (Role switch), Theme-Schnellwechsel | Brotkrume links; rechts „DESIGNVORSCHAU“ und Suchbutton „Suchen Strg K“ | Master übernehmen |
| V-10 | Fußzeile | Keine (Sidebar-Fußnotiz) | „FHCC · 4.2.1-test.7 · Offline“ links, „Datenstand: 18.12.2026 · keine Live-Verbindung“ rechts | Master übernehmen |
| V-11 | Farbsystem | Dunkel/Hell (CSS-Variablen) + 5 Akzente: Aurora `#7c5cff`, Ember `#ff7a45`, Abyss `#2dd4bf`, Rose `#f472b6`, Gold `#f5b942` | 7 StarryNight-Schemes über `<select id="theme">`: Base, Cotton-candy, Forest, Galaxy, Orange, Sky, Sunrise; je 23 `--spice-*` + 29 `--fh-*` | Master übernehmen; Hellmodus und alte Akzente entfallen (A-09) |
| V-12 | Theme-Bedienung | Zwei segmentierte Buttons + fünf Farbpunkte, `localStorage` je Theme/Akzent | Natives Auswahlfeld „Design“ mit Farbpunkt; ein `localStorage`-Schlüssel `fhcc.starrynight.scheme` | Master übernehmen |
| V-13 | Typografie | Systemstapel `Segoe UI`, system-ui, …; Monospace für Tastenkürzel | Eingebettete DM Sans Regular (400) + Bold (700–900), Fallback system-ui; `Strg K` in `<kbd>` | Master übernehmen; Drittteil-Lizenzhinweis vor App-Auslieferung (A-07) |
| V-14 | Hintergrund | Zwei radiale Farbverläufe + 90 deterministische CSS-Sternpunkte + 1 CSS-Sternschnuppe | StarryNight-Himmel: `linear-gradient(180deg, sidebar-alt, sidebar)`, Canvas mit `ceil(w×h/4000)` Sternen, 4 Twinkle-Ebenen, Glows, 4 WAAPI-Sternschnuppen | Master übernehmen; Leistungsbudget der App beachten (P04-05) |
| V-15 | Animationen | Twinkle 2,6–6 s, eine Sternschnuppe alle 11 s; `prefers-reduced-motion`; Schalter „Animationen“ | Twinkle 5 s in 4 Phasen; 4 Sternschnuppen 3–6 s mit zufälligem Neustart; Pause bei verborgenem Tab; Schalter „Animation an/aus“; `prefers-reduced-motion` sperrt Schalter | Master übernehmen; Messung der App noch offen; F-ANIM-01 (Schalter nicht persistent) |
| V-16 | Überschriften | h1 `clamp(22px, 2.4vw, 30px)`, Gewicht 700 | Hero `clamp(35px, 4.2vw, 64px)` Gewicht 900; Detail `clamp(23px, 2.7vw, 39px)`; Karten 21 px | Master übernehmen |
| V-17 | Karten/Kacheln | Panel mit `backdrop-filter`, 14–20 px Radius, Listen mit Chips/Badges | Flächen mit `--fh-panel`, 1-px-Rahmen, Kacheln mit 3-px-Hover, Karten 24 px Padding; keine Unschärfe auf Karten | Master übernehmen |
| V-18 | Icons | Textglyphen (◈ ⬡ ★ ◐ …) und CSS-Punkte | 36 einheitliche Inline-SVG-Icons (24 × 24, `stroke-width 1.7`) + CSS-Emblem | Master übernehmen |
| V-19 | Modulkatalog – Kopf | „Modulkatalog“, Lead-Text | „Module“, Untertitel „Fallen Heaven · Modulverwaltung“, Button „System & Diagnose“, Zusammenfassung 33 / 24 / 9 mit Archivstand | Master übernehmen |
| V-20 | Kategorien | Auswahlfeld mit „Alle“ + 6 Binding-Kategorien (Support, Moderation, Community, Wirtschaft, Automatisierung, Verwaltung) | Klebende Kategorienleiste mit „Alle Module“, „Favoriten“, 6 Master-Gruppen (Sicherheit & Moderation 7, Community 5, Rollen & Economy 8, Server & Voice 6, Integrationen 4, System 3) | Master-Gestaltung; Datenbindung an Binding-Kategorien freigegeben (A-01) |
| V-21 | Modulkarten | Icon-Kachel, Stern, Titel, Beschreibung, Kategorie-Chip, Status-Badge (Bereit/Läuft/Prüfen/Blockiert/Deaktiviert), „X Felder · v1.0.0“, „Details“ | Glyphe 42 px, Status-Chip Aktiv/Inaktiv, Stern, Titel-Button, Kurzbeschreibung, Meta („X Archivfelder“ / „5 Bereiche“ / „8 Ansichten“), „Konfigurieren →“ | Master übernehmen; Feldzahlen aus Funktionsmatrix (A-01) |
| V-22 | Statusmodell | 5 Status-Badges aus Protokolldaten | 2 Status: Aktiv (grüner Punkt, 24) / Inaktiv (9) | Master übernehmen; echte Laufzeitstatus in der App müssen ehrlich abgebildet werden (A-02) |
| V-23 | Katalogsteuerung | Suche, Kategorie, Status, „Nur Favoriten“-Button, „Filter zurücksetzen“ | Suche, Status, Sortierung (Standard/Name A–Z), Karten-/Listenansicht, „Filter zurücksetzen“, `aria-live`-Zähler | Master übernehmen |
| V-24 | Favoriten | Eigene Ansicht + „Nur Favoriten“-Filter; Schlüssel `fhcc5-phase04-preview-favorites` | Kategorie „Favoriten“ mit Zähler, Stern in Kachel und Detailkopf; Schlüssel `fhcc.designE.favorites` | Master übernehmen; Speicherung in der App über Konfiguration (A-04) |
| V-25 | Detailansicht | Modal-Dialog mit Metadaten (Kategorie, Status, Felder, Version) und Favoriten-Button | Eigene Seite mit Kopfkarte, Registerleiste, Inhalt, Speicherleiste, Seitenkarten; 33 Module, 105 Register; Bot-Profil-Editor | Master übernehmen |
| V-26 | Modul-Einstellungen | Keine | 24 Beispielschalter in 4 Modulen, Standardschalter in allen übrigen, Entwurf/Speichern/Zurücksetzen, `fhcc.designE.preview.v2` | Master übernehmen (offline, lokale Vorschau) |
| V-27 | Bot-Profil-Editor | Nicht vorhanden | 5 Register, 11 Felder, 5 Tags, 6 Bild-Assets (≤384 KiB), Validierung, Live-Vorschau, lokaler Speicher | Master übernehmen (P04-08) |
| V-28 | Serververwaltung | Nicht vorhanden | 9 Register inkl. Halo-Testlabor, Verify-Aufbewahrung, Boosts, Events, Backups, Systemereignisse | Master übernehmen (P04-08) |
| V-29 | Content Studio | Nicht vorhanden | Embed Studio (6 Vorlagen, DE/EN, Vorschau, lokale Entwürfe) und Website Studio (100/75/45 %-Vorschau) | Master übernehmen (P04-08; keine echte Website, kein Discord-Versand) |
| V-30 | Accounts/System | Nicht vorhanden | Account-Verwaltung (Leerzustand, Kontotypen), System & Diagnose (4 Kennzahlen, Dienstzustand, Diagnose) | Master übernehmen (P04-08) |
| V-31 | Suche | `/` fokussiert die Katalogsuche; kein Suchdialog | `Strg/Cmd+K` öffnet modalen Suchdialog über Bereiche, Serverregister und Module (max. 25 Treffer, Enter öffnet ersten Treffer) | Master übernehmen |
| V-32 | Tastaturkürzel | `Strg+1`…`Strg+4`; bei Dialog gesperrt | `Alt+1`…`Alt+5` (ohne Accounts); gesperrt bei Dialog/Eingabefeldern; `Strg+K`; Flyout mit `ArrowDown`/`Escape` | Master übernehmen; alte Kürzel entfallen |
| V-33 | Fokusführung | Eigene Fokuswiederherstellung für Favoriten (P04-F01); `:focus-visible` 2 px | `render()`-Wrapper stellt Fokus über ID/`onclick`/`aria-label` wieder her (MOD-03 belegt); sichtbarer Fokus auf ersten 8 Tab-Stationen | Qualitätsregel bleibt erhalten; Master-Mechanik übernehmen |
| V-34 | Dialog | Eigener Modul-Detail-Dialog + kein Suchdialog | Einziger Dialog: Suchdialog (`<dialog>`, Fokusfalle, Escape, Klick außerhalb, 180-ms-Schließanimation) | Master übernehmen |
| V-35 | Toast | Unten mittig, `aria-live`, 2,4 s | Unten rechts, `role="status"`, 3,2 s | Master übernehmen |
| V-36 | Responsive – Regeln | 3 Breakpoints (1040, 920, 620 px); unter 620 px einspaltig | 15 Media Queries + 4 Container Queries (`fhcc-view`: 1100/900/820/520 px) | Master übernehmen |
| V-37 | Responsive – Modulraster | 1280 px dreispaltig, 600 px und 390 px einspaltig | 1440 px dreispaltig, ≤1450 px zweispaltig; 600 px zweispaltig (2 × 280 px), ≤520 px Inhaltsbreite einspaltig (520/390/380 px) | Master übernehmen; Abweichung bei 600 px dokumentiert und getestet (RESP-02) |
| V-38 | Responsive – Navigation | Unter 920 px Kopfzeile mit umgebrochener Navigation (kein Scrollen) | Kopfleiste bricht bei ≤1020/900 px um; Navigation scrollt horizontal (1280, 1024, 600, 520, 430, 390, 380 px) | Master übernehmen |
| V-39 | Katalog-Metadaten | Titel, Kategorien, Beschreibungen, Felderzahlen aus Registry/Funktionsmatrix (33/33, 521 Felder) | 33 IDs, aber 3 Titel, 31 Gruppen, 31 Felderzahlen (458 gesamt), 33 Beschreibungen weichen ab | **entschieden:** Design bleibt Master, Daten kommen aus Binding-Katalog → A-01 freigegeben; Abdeckung aller 521 Felder in [FELDABDECKUNGSMATRIX.md](FELDABDECKUNGSMATRIX.md) |
| V-40 | Datenquellen | `prototypes/shared/data.json` für Status/Icon/Version, Katalogdaten aus Registry/Matrix | Statische Werte direkt im Skript (Archivstand 18.12.2026) | In der App echte Datenquellen (Phase 06/07); Master bleibt Referenz |
| V-41 | Speicherung | 4 Schlüssel `fhcc5-phase04-preview-*` | 4 Schlüssel `fhcc.designE.*` / `fhcc.starrynight.scheme` | Technisch auf App-Speicher abbilden (A-04) |
| V-42 | Größe/Komplexität | ca. 65 KB, eine Ansichtsdatei | 349 KB, 93 Funktionen, 36 Icons, 105 Detailregister, 6 Editor-Assets | Höherer Implementierungsaufwand; Arbeitspakete P04-02 bis P04-09 |
| V-43 | Prüfstand | 14/14 Prüfungen, 8 Screenshots | 51/51 Prüfungen, 4 Befunde, 25 Screenshots (25 davon im deterministischen Modus, alle sieben Themes) | Neuer Prüfstand ist bindend; alter Stand historisch |
| V-44 | Alter vs. neuer Prüfbericht | „Befunde P04-F01 bis P04-F04 behoben“ | F01/F02 waren Fehler der alten Vorschau; als Qualitätsregeln übernommen. F03 (Budget) bleibt. F04 (Modulabgleich) stellt sich für den Master neu (V-39) | In [Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md) §7 (Abweichungen) und §8 (übernommene Befunde) übernommen |

## 4. Detailvergleich der Gestaltungsbereiche

### 4.1 Rahmen, Navigation und Suche

Die überholte Vorschau nutzte ein klassisches Seitenleisten-Layout mit
Markenkachel, vier Ansichten, einem Simuliert-Chip und einem
Animationen-Schalter (Role `switch`) in der Kopfzeile. Der Master nutzt eine
transparente horizontale Kopfleiste über dem Sternenhimmel: Markenemblem und
Wortmarke links, sechs Navigationseinträge (davon drei mit Flyout), rechts
der Animationsschalter (Label „Animation an/aus“) und das Design-Auswahlfeld.
Die alte Sidebar-Struktur ist im Master nur noch als ungenutzte
DOM-/CSS-Schicht vorhanden.

Die alte Vorschau hatte keine Flyouts, keine Globalsuche und keine
Brotkrume; Tastaturkürzel waren `Strg+1…4`. Der Master führt drei Flyouts
(9/6/2 Einträge) mit Hover-, Klick- und Tastaturbedienung, eine Brotkrume,
eine modale Suche über 49 Ziele mit `Strg/Cmd+K`, Trefferbegrenzung auf 25
und `Alt+1…5` ein (KEY-01 bis KEY-04, NAV-01 bis NAV-04).

### 4.2 Übersicht

Die alte Übersicht war eine ruhige Entwurfsseite mit sechs Kennzahlen,
Simuliert-Marken, Schnellzugriffskarten und Erklärtexten („Was der Entwurf
beantwortet“). Der Master zeigt ein Hero „FALLEN HEAVEN.“ mit Statuszeile
und Button „Module verwalten →“, vier Kennzahlen (2.097 Mitglieder, 58 Boosts,
39 Booster, 24 / 33 Module), zwei große Karten „Serveraktivität“ und
„Systemstatus“ mit Fortschrittsbalken (98 %) und zwei Mini-Karten („Letzte
Sicherung“, „Verify & Halo“). Die Offline-Kennzeichnung liegt im Master in
der Kopfzeile („DESIGNVORSCHAU“), der Modul-Zusammenfassung und der Fußzeile
(„Offline“, „keine Live-Verbindung“) statt in einem Simuliert-Chip.

### 4.3 Farben, Themes und Typografie

Alte Vorschau: zwei Themes (Dunkel `#070b18`-Familie, Hell `#eef0f8`-Familie)
und fünf Akzente, umgeschaltet über segmentierte Buttons und Farbpunkte;
Systemschrift. Master: sieben StarryNight-Schemes mit eigenem Himmel-Verlauf,
Panel-, Aktions- und Textfarben; ein Auswahlfeld „Design“; eingebettete
DM Sans; Statusfarben Grün `#89ffc8` auf `#123c28` (Base). Der Hellmodus der
alten Vorschau existiert im Master nicht; die alten Akzentnamen fehlen. Die
Kontrastprüfung des Masters (KON-01/KON-02) bestätigt 4,5:1 auf allen
geprüften Token-Paaren und 3:1/4,5:1 für Text über dem Himmelverlauf in allen
sieben Schemes.

### 4.4 Modulkatalog, Favoriten und Detail

Die alte Vorschau hatte ein Suchformular mit Kategorie-, Status- und
„Nur Favoriten“-Filter, fünffarbige Status-Badges, Kategorie-Chips,
Versionsnummern und einen Detail-Dialog. Der Master hat eine
Zusammenfassungsleiste (33 / 24 / 9), eine Kategorienleiste (Alle, Favoriten,
sechs Gruppen), Suche + Status + Sortierung + Karten-/Listenansicht,
Kacheln mit Meta-Angaben und „Konfigurieren →“ sowie vollständige Detailseiten
mit Registerleiste (105 Register), Schaltern, Speicherleiste und Seitenkarten.
Ein Modul-Detail-Dialog existiert im Master nicht.

Der Favoritenmechanismus unterscheidet sich in der Speicherung
(`fhcc5-phase04-preview-favorites` gegenüber `fhcc.designE.favorites`) und in
der Darstellung (eigene Ansicht + Filter gegenüber Kategorie + Zähler +
Stern). Beide Versionen erhalten den Tastaturfokus beim Umschalten; im Master
ist das mit MOD-03 belegt. Die alte Vorschau band ihre Katalogdaten an den
verbindlichen Funktionskatalog; der Master tut das nicht (V-39).

### 4.5 Weitere Ansichten

Alle weiteren Ansichten des Masters fehlen in der alten Vorschau vollständig:
Bot-Profil-Editor (5 Register, 6 Assets, Validierung), Serververwaltung
(9 Register, u. a. Halo-Testlabor, Verify-Aufbewahrung, Boosts, Events,
Backups), Embed Studio (6 Vorlagen, DE/EN, Discord-Vorschau), Website Studio
(3 Viewport-Stufen), Account-Verwaltung, System & Diagnose. Sie sind
Bestandteil des verbindlichen Referenzumfangs und werden in Phase 04 als
Design-/Offline-Umsetzung geplant (P04-08); die fachliche Anbindung
folgt in Phase 06/07.

### 4.6 Animationen und Responsive

Die alte Vorschau animierte 90 CSS-Sternpunkte und eine Sternschnuppe; der
Master portiert StarryNight mit Canvas-Sternen (Fläche / 4000, DPR-aware),
vier Twinkle-Ebenen, Glow-Punkten, vier Meteoren per Web Animations API,
Pause bei verborgenem Tab und ResizeObserver. Der Schalter heißt im Master
„Animation an/aus“ und ist bei `prefers-reduced-motion` deaktiviert; die alte
Vorschau speicherte ihren Animationszustand, der Master nicht (F-ANIM-01).

Beim Responsive-Verhalten ist der auffälligste Unterschied das Modulraster:
Die alte Vorschau war bei 600 px einspaltig, der Master zeigt dort zwei
Spalten (2 × 280 px) und schaltet erst unterhalb von 520 px Inhaltsbreite
(Container-Query) auf eine Spalte (520, 390, 380 px). Die Kopfleiste scrollt
im Master bei mehreren Breiten horizontal in der Navigationszeile; kein
geprüfter Zustand erzeugt einen waagerechten Überlauf der Seite (RESP-01).

## 5. Screenshot-Vergleich

Die Gegenüberstellung liegt als HTML-Galerie unter
[reports/screenshots/designvergleich/index.html](../screenshots/designvergleich/index.html).
Alle Master-Aufnahmen stehen einzeln in der
[Master-Galerie](../screenshots/design-master/index.html) (25 PNG, alle sieben
Themes; Manifest: [manifest.json](../screenshots/design-master/manifest.json)); die
alten Aufnahmen bleiben in der
[historischen Galerie](../screenshots/phase04-preview/index.html).

| Paar | Überholte Vorschau | Design-Master | Sichtbare Hauptunterschiede |
| --- | --- | --- | --- |
| Übersicht, 1280 × 820 | [01-uebersicht-dunkel-aurora.png](../screenshots/phase04-preview/01-uebersicht-dunkel-aurora.png) | [16-uebersicht-1280x820.png](../screenshots/design-master/16-uebersicht-1280x820.png) | Linke Sidebar ↔ horizontale Kopfleiste; 6 simulierte Kennzahlen ↔ Hero + 4 Kennzahlen; Dunkel/Aurora ↔ Base-StarryNight; Systemschrift ↔ DM Sans |
| Modulkatalog, 1280 × 820 | [02-modulkatalog-dunkel-aurora.png](../screenshots/phase04-preview/02-modulkatalog-dunkel-aurora.png) | [17-module-1280x820.png](../screenshots/design-master/17-module-1280x820.png) | Filterformular + 5 Status-Badges ↔ Zusammenfassung, Kategorienleiste, Kacheln mit Aktiv/Inaktiv und Meta; 6 Binding-Kategorien als Dropdown ↔ 6 Master-Gruppen in der Leiste |
| Farbsystem (Konzeptvergleich), 1280 × 820 ↔ 1440 × 900 | [03-modulkatalog-hell-ember.png](../screenshots/phase04-preview/03-modulkatalog-hell-ember.png) | [13-uebersicht-sunrise-1440x900.png](../screenshots/design-master/13-uebersicht-sunrise-1440x900.png) | Alt: Hell/Ember über Theme-Schalter und fünf Akzente; Master: Sunrise aus sieben StarryNight-Schemes über das Auswahlfeld „Design“, kein Hellmodus |
| Modulkatalog, 600 × 900 | [04-modulkatalog-600-hell-ember.png](../screenshots/phase04-preview/04-modulkatalog-600-hell-ember.png) | [19-module-600x900.png](../screenshots/design-master/19-module-600x900.png) | Alt: Hell/Ember, einspaltig, Filterformular; Master: Base, Kopfzeile umgebrochen, zweispaltiges Raster, Kategorien im 2-Spalten-Raster |
| Modulkatalog, 390 × 844 | [05-modulkatalog-390-hell-abyss.png](../screenshots/phase04-preview/05-modulkatalog-390-hell-abyss.png) | [21-module-390x844.png](../screenshots/design-master/21-module-390x844.png) | Alt: Hell/Abyss, einspaltig; Master: Base, einspaltig, Kategorienleiste einspaltig, horizontale Navigation |

Weitere Master-Referenzen ohne altes Gegenstück: 01–12 (Übersicht, Module,
Booster-Rollen, Verify, Bot-Profil, Serververwaltung, Halo-Testlabor, Embed
Studio, Website Studio, System, Suchdialog, Flyout), 14–15 (Galaxy, Sky),
18 (Module 940 × 740), 20 (Übersicht 390 × 844), 22 (Booster-Rollen
390 × 844). Die alte Aufnahme 08 (Übersicht 940 × 740) hat kein direktes
Master-Gegenstück. Die alten acht Aufnahmen zeigen den Zustand vor der
Überholung; sie sind nur noch historisches Vergleichsmaterial.

## 6. Was aus der überholten Vorschau nicht übernommen wird

Der Owner hat die alte Vorschau vollständig als Grundlage ausgeschlossen.
Deshalb werden folgende ausschließlich dort vorhandene Elemente **nicht** in
die Implementierung übernommen (keine Entfernung aus dem Master, sondern
Nichtübernahme der überholten Neuentwicklung):

- linke Seitenleiste, Markenkachel „FHCC 5.0“, Entwurfs-Chip, Simuliert-Chip;
- Ansichten „Favoriten“ (separat) und „Design-Bausteine“ mit Token-Karten,
  Typografiebeispielen und Komponentenreihe;
- Hell/Dunkel-Umschaltung und die fünf Akzente Aurora, Ember, Abyss, Rose,
  Gold;
- Status-Badges Bereit/Läuft/Prüfen/Blockiert/Deaktiviert,
  Kategorie-Chips und Versionsangaben „v1.0.0“;
- Modul-Detail-Dialog mit Metadatenliste;
- Tastaturkürzel `Strg+1…4`, `/` und der frühere Fokus-Workaround;
- alte Speicher- und URL-Parameter (`?view=`, `?theme=`, `?accent=`,
  `?animations=`), alte `localStorage`-Schlüssel und das alte Build-Skript als
  Abnahmegrundlage.

Erhalten bleiben die **Qualitätsregeln**, die aus den früheren Befunden
abgeleitet wurden, weil sie auch für den Master gelten (und dort bereits
erfüllt sind): Fokus bleibt beim Favoritenwechsel erhalten (P04-F01 → MOD-03,
KEY-05), bei offenem Dialog navigieren keine Hintergrund-Kürzel (P04-F02 →
KEY-02, KEY-04), das Leistungsbudget bleibt bindend (P04-F03 → Plan §6), und
alle 33 Module werden gegen den verbindlichen Funktionskatalog abgeglichen
(P04-F04 → [MODUL-ABGLEICH-DESIGN-MASTER.md](MODUL-ABGLEICH-DESIGN-MASTER.md)).

## 7. Verbindliche Owner-Entscheidungen zu technischen Abweichungen (A-01 bis A-11)

Die folgenden Punkte sind keine Designänderungen, sondern für die Umsetzung in
der bestehenden Architektur zu entscheiden. Der Owner hat sie am 19.12.2026
verbindlich entschieden; maßgeblich ist [Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md)
§7. Der Master bleibt unverändert.

| ID | Thema | Kurzfassung und Entscheidung |
| --- | --- | --- |
| A-01 | Katalogdaten | Titel, Gruppen/Kategorien, Felderzahlen und Beschreibungen aus Registry/Funktionsmatrix statt der Master-Werte (sichtbare Änderungen an 31 Kacheln/Leisten, 3 Titeln, 33 Beschreibungen, 521 statt 458 Felder) – **freigegeben; alle 33 Module und 521 Felder berücksichtigen** |
| A-02 | Status | Master zeigt statisch 24 Aktiv / 9 Inaktiv; die App muss echte Zustände ehrlich abbilden, simulierte Zustände eindeutig kennzeichnen – **freigegeben** |
| A-03 | Legacy-CSS | Nur das effektiv gerenderte Master-Design wird portiert; tote Schichten (Sidebar-Basis, Hell-Regeln, ungenutzte `scheme-grid`-Stile) entfallen – **freigegeben** |
| A-04 | Speicherung | `localStorage`-Vorschauverhalten auf App-Konfiguration mit Validierung übertragen; Schlüsselnamen sind nicht bindend – **freigegeben** |
| A-05 | Bewegungsschalter | F-ANIM-01: **Variante B freigegeben** – Animationseinstellung dauerhaft speichern und nach einem Neustart wiederherstellen |
| A-06 | Skip-Link | F-A11Y-02: barrierefreien Skip-Link ohne Änderung des regulären Erscheinungsbilds ergänzen – **freigegeben** |
| A-07 | Lizenzen | DM Sans OFL und StarryNight-/Shooting-Star-MIT-Hinweise vollständig als Drittanbieter-Hinweise mitführen – **freigegeben** |
| A-08 | Animationsbudget | Bei Budgetüberschreitung Effekt nach Plan §6 vereinfachen – **bedingt freigegeben: konkrete visuelle Animationsänderungen nur nach gesonderter Owner-Freigabe** |
| A-09 | Kein Hellmodus | Alle sieben originalen StarryNight-Schemes; kein zusätzlicher Hellmodus in Phase 04 – **freigegeben** |
| A-10 | Umfang | Alle Master-Ansichten als vollständige Offline-Designumsetzung entsprechend der bestehenden Architektur; fachliche Daten folgen in Phase 06/07 – **freigegeben** |
| A-11 | Kontrastprüfung | Kontrast an tatsächlich gerenderten Positionen in allen sieben Themes prüfen (Gradient-Endpunkt-Rechnung in Galaxy/Orange/Sky unter 4,5:1; gerenderte Positionen im Master bestehen) – **verpflichtend** (VIS-02, ACC-07) |

## 8. Nachweise und Reproduktion

```bash
node scripts/check-design-master.mjs          # 51 Prüfungen, 4 Befunde, 25 Referenzaufnahmen (deterministisch, 7 Themes)
node scripts/audit-design-master-modules.mjs  # 33 Module gegen Registry/Funktionsmatrix
node scripts/build-field-coverage.mjs         # AUD-01: 521-Felder-Abdeckungsmatrix
node scripts/check-version-policy.mjs          # AUD-03: Versionsquellen/Guard
node scripts/serve-design-master.mjs          # lokale Vorschau + Galerien auf 127.0.0.1:4176
```

- Master-Nachweise: [design-master-checks.json](design-master-checks.json)
- Modulabgleich: [design-master-module-alignment.json](design-master-module-alignment.json)
- Referenzaufnahmen: [reports/screenshots/design-master/](../screenshots/design-master/index.html)
- Vergleichsgalerie: [reports/screenshots/designvergleich/index.html](../screenshots/designvergleich/index.html)
- Alte Nachweise (historisch): [preview-checks.json](preview-checks.json),
  [BEFUNDE-VORSCHAU.md](BEFUNDE-VORSCHAU.md), [MODUL-ABGLEICH.md](MODUL-ABGLEICH.md)

**Nicht durchgeführt:** Pixelvergleich gegen die spätere Implementierung
(diese ist nicht freigegeben und nicht begonnen), Leistungsmessung,
Windows-DPI-Prüfung 125/150 %, Tray-Prüfung, Screenreader-Prüfung. Diese
Punkte sind im [Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) als
offen geführt und werden nicht als bestanden gewertet.
