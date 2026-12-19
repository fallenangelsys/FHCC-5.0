# FHCC 5.0 – Verbindlicher Design-Master

Stand: 19.12.2026 · **Verbindliche Designreferenz für Phase 04** · Designrichtung
F1 durch den Owner freigegeben · **keine Phase-04-Implementierung**

Diese Datei dokumentiert den Design-Master für FHCC 5.0. Der Owner hat die
ursprüngliche HTML-Datei am 19.12.2026 ausdrücklich als verbindlichen
Design-Master freigegeben und die bisherige Phase-04-Vorschau als überholt
erklärt. Der Master ist die visuelle und funktionale Referenz; er ersetzt nicht
die technische Architektur von FHCC 5.0 (Tauri 2 + Rust, React/TypeScript,
Node.js/Discord.js, SQLite, Ollama/Halo).

## 1. Datei und Integrität

| Merkmal | Wert |
| --- | --- |
| Datei | `design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html` |
| Herkunft | Originaldatei des Owners, unverändert übernommen |
| Größe | 348.905 Bytes |
| Inhaltliche Zeilen | 1.281 (plus abschließender Zeilenumbruch) |
| SHA-256 | `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d` |
| Sprache / Titel | Deutsch / „Fallen Heaven Control Center – Entwurf E – StarryNight“ |
| Format | Eine eigenständige HTML-Datei mit Inline-CSS, Inline-JavaScript, eingebetteter Schrift und Inline-SVG-Symbolen |
| Externe Abhängigkeiten | Keine. Keine Netzwerkaufrufe, keine externen Bilder, Schriften oder Skripte |

**Unveränderlichkeitsregel:** Die Datei wird nicht bearbeitet. Jede Änderung
am Master wäre eine neue Entscheidung des Owners mit neuer Version und neuem
SHA-256. Prüfskripte und Vergleiche lesen die Datei ausschließlich.

Prüfung der Unverändertheit (Bestandteil von `scripts/check-design-master.mjs`):

```bash
sha256sum design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html
node scripts/check-design-master.mjs     # prüft SHA-256 und alle Funktionen; schreibt Nachweise
node scripts/audit-design-master-modules.mjs  # Abgleich der 33 Module mit dem Funktionskatalog
```

## 2. Klickbare Vorschau öffnen

Die Originaldatei ist selbst die klickbare Vorschau. Sie kann direkt im
Browser geöffnet oder über den lokalen Vorschau-Server bereitgestellt werden:

```bash
node scripts/serve-design-master.mjs
# Design-Master:        http://127.0.0.1:4176/
# Referenzaufnahmen:    http://127.0.0.1:4176/reports/screenshots/design-master/
# Vergleichsgalerie:    http://127.0.0.1:4176/reports/screenshots/designvergleich/
```

Der Server bindet nur an `127.0.0.1`, liefert nur die freigegebenen Pfade und
schreibt nichts. Es werden keine Daten an Discord, an die Engine oder an
Dritte übertragen. Alle angezeigten Werte sind synthetische Archivwerte
(„Datenstand: 18.12.2026 · keine Live-Verbindung“). Lokale Eingaben bleiben im
`localStorage` des jeweiligen Browsers.

## 3. Inhalt des Masters (Kurzfassung)

Der vollständige Befund steht in
[FHCC-5.0-DESIGN-MASTER-ANALYSE.md](../../docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md).
Kurz:

- **Rahmen:** horizontale Kopfleiste mit Marke „FALLEN HEAVEN · CONTROL
  CENTER“, sechs Hauptnavigationseinträgen (Übersicht, Serververwaltung,
  Module, Content Studio, Accounts, System), drei Flyout-Menüs,
  Brotkrume, `Designvorschau`-Kennzeichnung, Suche (`Strg K`), Fußzeile.
  Keine linke Seitenleiste; die alte Sidebar-Struktur bleibt nur als
  ungenutzte DOM-/CSS-Schicht in der Datei.
- **Ansichten:** Übersicht (Hero „FALLEN HEAVEN.“, vier Kennzahlen,
  Serveraktivität, Systemstatus, Mini-Karten), Serververwaltung mit neun
  Registern (Events, Kanäle & Rollen, Mitglieder, Halo, Verify, Server-Boosts,
  VIP & Heaven Coins, Server-Backups, Systemereignisse), Modulverwaltung
  (33 Module in sechs Gruppen, 24 aktiv / 9 inaktiv, Suche, Status, Sortierung,
  Karten-/Listenansicht, Favoriten), 33 Moduldetail-Ansichten mit insgesamt
  105 Registern und dem Bot-Profil-Editor, Account-Verwaltung, Embed Studio,
  Website Studio und System & Diagnose.
- **Farbschemata:** sieben StarryNight-Schemes (Base, Cotton Candy, Forest,
  Galaxy, Orange, Sky, Sunrise) über das Auswahlfeld „Design“, gespeichert in
  `localStorage['fhcc.starrynight.scheme']`. Kein Hell/Dunkel-Schalter; die
  historischen Hell-Regeln sind nicht über die Oberfläche erreichbar.
- **Typografie:** eingebettete Schrift **DM Sans** (Regular 400, Bold 700–900,
  Base64-TTF, zusammen 112.612 Bytes), Fallback `system-ui, sans-serif`.
- **Animationen:** StarryNight-Sternenhimmel (Canvas-Sterne, vier
  Twinkle-Ebenen, Glows, vier Sternschnuppen), Schalter „Animation an/aus“,
  `prefers-reduced-motion`, Pause bei ausgeblendetem Tab, Seiten- und
  Dialogübergänge.
- **Interaktion (offline):** Suche mit Trefferliste, Flyout-Menüs,
  Tastaturkürzel `Alt+1`…`Alt+5` und `Strg/Cmd+K`, Favoriten, Filter,
  Entwurf/Speichern/Zurücksetzen für Moduleinstellungen, Bot-Profil-Editor mit
  Bildprüfung (PNG/JPEG/WebP/GIF, max. 384 KiB), Halo-Testlabor (DE/EN),
  Embed Studio (6 Vorlagen, DE/EN), Website Studio (Desktop/Tablet/Mobil),
  Aufbewahrungs-Einstellung (1–3650 Tage).
- **Bestand:** 93 benannte JavaScript-Funktionen, 24 Arrow-Funktionskonstanten,
  36 Inline-SVG-Icons, vier `localStorage`-Schlüssel. Keine `fetch`-,
  `XMLHttpRequest`-, `WebSocket`- oder `sendBeacon`-Aufrufe.

## 4. Bestätigte Prüfungen und Befunde

`node scripts/check-design-master.mjs` hat den Master in Chrome Headless
(CDP) geprüft: **51 von 51 Prüfungen bestanden**, **vier Befunde** dokumentiert.
Rohnachweise: [design-master-checks.json](../../reports/phase-04/design-master-checks.json).
Referenzaufnahmen (**25 PNG**; Größen 1440 × 900, 1280 × 820, 940 × 740,
600 × 900 und 390 × 844; **alle sieben Themes** Base, Cotton Candy, Forest,
Galaxy, Orange, Sky, Sunrise; Dialog, Flyout, Moduldetails):
[reports/screenshots/design-master/](../../reports/screenshots/design-master/index.html)
mit [manifest.json](../../reports/screenshots/design-master/manifest.json). Alle
Aufnahmen entstehen im deterministischen Testmodus (AUD-02: Seed 20261219,
Animationen bei 1250 ms eingefroren); die Wiederholung ist byte-identisch.
Kontrastwerte, Darstellungsunterschiede und Befunde aller sieben Themes:
[THEME-REFERENZ.md](../../reports/phase-04/THEME-REFERENZ.md).

Befunde am Master (nicht eigenmächtig geändert; Entscheidungen des Owners vom
19.12.2026 sind in [Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md) §7 verbindlich):

| ID | Befund | Entscheidung/Umgang |
| --- | --- | --- |
| F-ANIM-01 | Der Schalter „Animation“ wird nicht gespeichert; nach Neuladen ist Animation wieder an | **A-05 Variante B:** In der App dauerhaft speichern und nach Neustart wiederherstellen |
| F-THEME-01 | Kein Hell/Dunkel-Schalter; `data-theme="light"` ist toter Legacy-CSS-Zweig | **A-09:** kein Hellmodus in Phase 04; nur die sieben StarryNight-Themes |
| F-A11Y-02 | Kein Skip-Link zum Hauptinhalt | **A-06:** in der App als barrierefreier Skip-Link ohne Änderung des regulären Erscheinungsbilds |
| F-RESP-01 | 390/380-px-Prüfung erfolgte über CDP-Geräte-Emulation, nicht auf echtem Windows-Display | Echte Windows-DPI-Prüfung bleibt T-02 (offen) |

Weitere, nicht durchgeführte Prüfungen (ausdrücklich **nicht bestanden**,
sondern offen): CPU-/RAM-/GPU-Messung (gilt für die spätere App, P04-05),
echte Windows-DPI-Skalierung 125/150 % (T-02), Tray-Sichtprüfung (T-01),
Screenreader-Prüfung, Pixelvergleich gegen die spätere Implementierung.

## 5. Modulabgleich mit dem verbindlichen Funktionskatalog

Der Master enthält alle 33 Modul-IDs, weicht aber in den angezeigten
Metadaten vom verbindlichen Funktionskatalog ab: 3 Titel, 31 Gruppen
(6 Master-Gruppen gegenüber 6 Binding-Kategorien), 31 Felderzahlen (Summe 458
statt 521) und 33 Kurzbeschreibungen. Einzelheiten, Tabelle und
Lösung (A-01 am 19.12.2026 freigegeben: Binding-Daten, alle 33 Module und
521 Katalogfelder berücksichtigen; [FELDABDECKUNGSMATRIX.md](../../reports/phase-04/FELDABDECKUNGSMATRIX.md)):
[MODUL-ABGLEICH-DESIGN-MASTER.md](../../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md).
Maschinell: [design-master-module-alignment.json](../../reports/phase-04/design-master-module-alignment.json).

## 6. Abgrenzung zur überholten Phase-04-Vorschau

Die frühere Vorschau unter [design/phase-04-preview/](../phase-04-preview/README.md)
ist **überholt** und nicht mehr Grundlage für die Implementierung. Der
vollständige Vergleich beider Versionen mit allen Abweichungen steht in
[DESIGNVERGLEICH.md](../../reports/phase-04/DESIGNVERGLEICH.md); die
Gegenüberstellung der Aufnahmen in der
[Vergleichsgalerie](../../reports/screenshots/designvergleich/index.html).

## 7. Lizenz- und Herkunftshinweise

Der Originalkopf des Masters enthält unverändert:

- **StarryNight** (Spicetify-Theme) von b-chen00 und laignelet16, Copyright
  (c) 2019 morpheusthewhite, **MIT-Lizenz**
  (<https://github.com/spicetify/spicetify-themes/tree/master/StarryNight>);
  portiert wurden Hintergrundgradient, Twinkle-/Glow-Zeiten und Meteore.
- **Pure CSS Shooting Star Animation Effect**, Copyright (c) 2021 Delroy
  Prithvi (<https://codepen.io/delroyprithvi/pen/LYyJROR>), MIT-Lizenzhinweis
  im Dateikopf.
- **DM Sans** (Regular/Bold, Version 4.004, <https://github.com/googlefonts/dm-fonts>),
  eingebettet als Base64-TTF; die Schrift-Metadaten nennen die **SIL Open Font
  License 1.1** (<https://scripts.sil.org/OFL>).

Der MIT-Hinweis und der Shooting-Star-Hinweis stehen vollständig im
Kommentarblock der Originaldatei (Zeilen 4–30) und dürfen nicht entfernt
werden. Die Projektlizenz von FHCC 5.0 ist weiterhin offen (O-11). Vor einer
Auslieferung der App (P04-10) müssen sämtliche erforderlichen Drittanbieter-
Lizenzhinweise vollständig in einer Drittteil-Lizenzdatei der Anwendung
mitgeführt werden (**A-07 freigegeben**).

## 8. Weiterführende Dokumente

| Dokument | Inhalt |
| --- | --- |
| [FHCC-5.0-DESIGN-MASTER-ANALYSE.md](../../docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md) | Vollständige Analyse: Layout, Navigation, Farben, Typografie, Icons, Modulkarten, Animationen, Interaktionen, Responsive, alle JavaScript-Funktionen |
| [DESIGNVERGLEICH.md](../../reports/phase-04/DESIGNVERGLEICH.md) | Vollständiger Vergleich Master ↔ überholte Vorschau, Screenshot-Paare, Abweichungen |
| [MODUL-ABGLEICH-DESIGN-MASTER.md](../../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) | Abgleich aller 33 Module mit Funktionsmatrix und Registry |
| [FHCC-5.0-PHASE-04-PRUEFPLAN.md](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) | Vollständiger Prüfplan mit Nachweisen, Status und offenen Prüfungen |
| [FHCC-5.0-PHASE-04-PLAN.md](../../docs/FHCC-5.0-PHASE-04-PLAN.md) | Überarbeiteter Umsetzungsplan (F0 bedingt freigegeben 19.12.2026, Kontrolle ausstehend) |
| [THEME-REFERENZ.md](../../reports/phase-04/THEME-REFERENZ.md) | Alle sieben Themes: Referenzaufnahmen, Kontrastwerte, Unterschiede, Befunde |
| [F0-ABSCHLUSSBERICHT.md](../../reports/phase-04/F0-ABSCHLUSSBERICHT.md) | Nachweis der F0-Auflagen A-01 bis A-11 und AUD-01 bis AUD-05 |
| [reports/screenshots/design-master/](../../reports/screenshots/design-master/index.html) | 25 Referenzaufnahmen des Originals (alle sieben Themes) |
| [reports/phase-04/design-master-checks.json](../../reports/phase-04/design-master-checks.json) | Maschinenlesbare Prüfnachweise (51 Prüfungen, 4 Befunde) |
