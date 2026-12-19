# FHCC 5.0 – Umsetzungsplan Phase 04 (überarbeitet)

Stand: 19.12.2026 · Phase 03 in `main` gemergt (`1e1a1d5`) · **Designrichtung F1
durch den Owner freigegeben** (Original-HTML als verbindlicher Design-Master) ·
**Freigabe F0 ausstehend** (unabhängige Prüfung dieses Plans und
Owner-Freigabe) · **keine Phase-04-Implementierung vor F0**

Dieser Plan ersetzt den bisherigen Phase-04-Plan. Grundlage ist nicht mehr die
frühere Vorschau, sondern der unveränderte Design-Master
[FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html](../design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html)
([Dokumentation](../design/design-master/README.md)). Analyse:
[FHCC-5.0-DESIGN-MASTER-ANALYSE.md](FHCC-5.0-DESIGN-MASTER-ANALYSE.md);
Vergleich mit der überholten Vorschau:
[DESIGNVERGLEICH.md](../reports/phase-04/DESIGNVERGLEICH.md); Modulabgleich:
[MODUL-ABGLEICH-DESIGN-MASTER.md](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md);
Prüfplan: [FHCC-5.0-PHASE-04-PRUEFPLAN.md](FHCC-5.0-PHASE-04-PRUEFPLAN.md).

## 1. Ausgangslage

- Phase 03 ist abgeschlossen, geprüft und in `main` gemergt
  ([Abschlussbericht](../reports/PHASE-03-ABSCHLUSS.md)).
- Der Owner hat am 19.12.2026 die ursprüngliche HTML-Datei als **verbindlichen
  Design-Master für Phase 04** freigegeben (Designrichtung F1) und die bisher
  erstellte Vorschau als überholt erklärt. Die Originaldatei ist unverändert
  gesichert (SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes).
- Die überholte Vorschau unter
  [design/phase-04-preview/](../design/phase-04-preview/README.md) bleibt als
  Historie mit Banner „Überholt“ erhalten und ist **keine** Grundlage oder
  Abnahmegrundlage mehr. Das alte Modul-Abgleichsdokument
  [MODUL-ABGLEICH.md](../reports/phase-04/MODUL-ABGLEICH.md) ist historisch.
- Die Master-Baseline ist geprüft: **50 von 50 Prüfungen bestanden, 4 Befunde,
  6 nicht durchgeführte Prüfungen**; 22 Referenzaufnahmen und eine
  [Vergleichsgalerie](../reports/screenshots/designvergleich/index.html)
  liegen vor ([Nachweise](../reports/phase-04/design-master-checks.json)).
- Der Master enthält alle 33 Modul-IDs, weicht aber in sichtbaren Metadaten
  vom verbindlichen Funktionskatalog ab: 3 Titel, 31 Gruppen, 31 Felderzahlen
  (458 statt 521), 33 Beschreibungen. Das ist **A-01** und wird nicht
  eigenmächtig im Master geändert.
- Verbindliche Technologiewahl unverändert: Tauri 2 + Rust, React/TypeScript,
  Node.js/Discord.js, SQLite, Ollama/Halo, Git/GitHub. Die technische
  Architektur von FHCC 5.0 bleibt erhalten; der Master ist visuelle und
  funktionale Referenz, nicht Ersatz der Architektur.
- Die produktive FHCC-4.2-Installation bleibt unverändert. Keine Installation,
  keine Migration, keine Bot-Anbindung, kein Release, keine Systemänderungen.

## 2. Ziel, Umfang und Leitplanken

**Ziel:** Phase 04 setzt das Design des Masters in der bestehenden Architektur
um: Tokens, die sieben StarryNight-Schemes, DM Sans, Komponenten,
StarryNight-Animationen, Rahmen/Navigation/Suche, Modulverwaltung mit
Detailseiten und Favoriten, Bot-Profil-Editor, Serververwaltung mit
Halo-Testlabor, Embed Studio, Website Studio, Accounts und System sowie
Barrierefreiheit – offline und mit synthetischen Daten, ohne Discord- oder
Engine-Aktionen.

**Verbindliche Regeln des Owners (wörtlich):**

> Übernimm das ursprüngliche Design möglichst pixelgenau.
> Keine eigenmächtigen Designänderungen, Vereinfachungen oder Neugestaltungen.
> Keine Entfernung vorhandener Elemente ohne meine Zustimmung.
> Technisch notwendige Abweichungen müssen begründet, dokumentiert und vorab
> freigegeben werden.
> Die technische Architektur von FHCC 5.0 bleibt erhalten.

Daraus folgt:

- Der Master wird nicht bearbeitet; Abweichungen werden als A-Punkte (§7)
  begründet, dokumentiert und **vor** der Umsetzung freigegeben.
- Alle sichtbaren Elemente und Funktionen des Masters sind im Umfang
  enthalten (§4). Keine Vereinfachung ohne Freigabe.
- Der Einbau erfolgt in der bestehenden Architektur (`apps/desktop`,
  React/TypeScript, Pakete). Keine neue Gestaltung, keine neue
  Laufzeitabhängigkeit mit wesentlicher Auswirkung ohne Einzelvorschlag
  (O-10).

**Nicht Teil von Phase 04:**

- Fachliche Implementierung der 33 Module und produktive Bot-Integration
  (Phase 06/07); echte Discord-Daten oder -Aktionen.
- Datenmigration, Installer, Update-Kanal, Windows-Dienst/Autostart
  (Phase 07–11).
- Verbindliche Festlegung von Lizenz, Update-Verfahren (O-10, O-11).
- Änderungen an der produktiven Installation oder an Systemeinstellungen
  (DPI, Energie, Registry) ohne ausdrückliche Owner-Freigabe.

## 3. Freigabepunkte

| Punkt | Entscheidung | Grundlage | Status |
| --- | --- | --- | --- |
| F0 | **Überarbeiteten Plan, Designvergleich, Modulabgleich, Prüfplan und Abweichungen A-01 bis A-10 freigeben** (unabhängige Prüfung + Owner) | dieses Dokument, [Designvergleich](../reports/phase-04/DESIGNVERGLEICH.md), [Modulabgleich](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md), [Prüfplan](FHCC-5.0-PHASE-04-PRUEFPLAN.md) | **ausstehend – sperrt die gesamte Implementierung** |
| F1 | Designrichtung annehmen | Original-HTML als Design-Master | **erteilt am 19.12.2026** (nur Designrichtung) |
| F2 | Tokens (7 Schemes, DM Sans, Abstände, Radien, Fokus, Bewegung) freigeben | Token-Übersicht, Kontrastwerte inkl. V-02 | ausstehend |
| F3 | Komponenten einzeln freigeben | Komponentenübersicht in der App | ausstehend |
| F4 | Rahmen, Navigation, Suche, Modulverwaltung, Detailseiten, Editoren, Studios, Serververwaltung, Accounts, System freigeben | Screenshot-Vergleich (S-01 bis S-06), Funktionsprüfungen | ausstehend |
| F5 | Einbau in `apps/desktop` freigeben | P04-02 bis P04-09 geprüft | ausstehend |
| F6 | Tray- und DPI-Prüfungen abnehmen (T-01, T-02) | Prüfprotokoll | ausstehend |
| F7 | Phase 04 abschließen | Abschlussbericht, Prüfungen grün | ausstehend |

Die Freigabe eines Abschnitts gilt nur für den vorgestellten Abschnitt. F1
enthält keine Freigabe für technische Abweichungen. Jeder A-Punkt wird mit
Entscheidung des Owners in §7 vermerkt.

## 4. Arbeitspakete

| ID | Arbeitspaket | Inhalt | Ergebnis | Abnahme |
| --- | --- | --- | --- | --- |
| P04-00 | Sicherung, Analyse und Dokumentation des Masters | Original sichern, SHA-256, Analyse, Vergleich, Modulabgleich, überholte Vorschau kennzeichnen, Vorschau-Server, Galerien, Prüfplan | Dokumentation und Nachweise dieses Stands | **abgeschlossen** (Dokumentation, keine Implementierung) |
| P04-01 | Planprüfung und Freigabe F0 | unabhängige Prüfung dieses Plans; Owner entscheidet F0 und A-01 bis A-10 | Freigabevermerk | ausstehend |
| P04-02 | Design-Tokens aus dem Master | 7 StarryNight-Schemes (je 23 `--spice-*`, 29 `--fh-*`), DM Sans Regular/Bold inkl. Lizenzhinweis, Abstände, Radien, Schatten, Fokus, Bewegungsstufen; Kontrastprüfung inkl. gerenderter Positionen (V-01, V-02) | Token-Modul im bestehenden Monorepo, Token-Dokument | Owner (F2) |
| P04-03 | Scheme- und Bewegungsmechanik | Theme-Auswahlfeld „Design“ mit 7 Schemes, Persistenz, CSS-Spiegelung/Fallback, „Animation an/aus“, `prefers-reduced-motion`, Verhalten gemäß A-05/A-09 | Theme-Steuerung mit Tests | Owner (F3) |
| P04-04 | Komponentenbibliothek | Button (primär/sekundär/klein/Icon/Suche/Text), Eingabefelder, Auswahl, Schalter, Status-Chip, Pill, Favoritenstern, Karten, Kacheln, Kategorie-/Register-Schaltfläche, Flyout, Dialog, Toast, Hinweisbox, Leerzustand, Kennzahlen, Listen/Tabellen, Ansichtsumschalter, Datei-Upload | wiederverwendbare Komponenten inkl. Tests | Owner je Komponente (F3) |
| P04-05 | StarryNight und Animationen | Himmelverlauf, Canvas-Sterne (`ceil(w×h/4000)`, DPR), 4 Twinkle-Ebenen, Glows, 4 WAAPI-Sternschnuppen, Pause bei verborgenem Tab, ResizeObserver, Schalter, reduzierte Bewegung; Leistungsmessung nach §6 | Animationsbausteine, `reports/phase-04/animation-budget.json` | Owner (F4) |
| P04-06 | Rahmen, Navigation und Suche | Horizontale Kopfleiste mit Marke, 6 Hauptnavigationseinträge, 3 Flyouts (9/6/2 Einträge, Hover/Klick/Pfeiltaste/Escape/Schleier), Brotkrume, Kopfzeile „DESIGNVORSCHAU“ + „Suchen Strg K“, Fußzeile, Globalsuche (49 Ziele, max. 25 Treffer), Alt+1…Alt+5, Fokusführung, Skip-Link nur nach A-06 | Navigationsrahmen mit Tests | Owner (F4) |
| P04-07 | Modulverwaltung, Favoriten und Detailseiten | Katalog (33 Module, Binding-Daten gemäß A-01, Zusammenfassung 24/9, Kategorienleiste, Suche/Status/Sortierung, Karten-/Listenansicht), Favoriten (Fokus bleibt erhalten, Persistenz), 33 Detailseiten mit 105 Registern, 24 Beispielschaltern in 4 Modulen, Standardschalter, Entwurf/Speichern/Zurücksetzen, Seitenkarten und Querverweise | Katalog, Favoriten und Detailansichten | Owner (F4) |
| P04-08 | Bot-Profil-Editor, Serververwaltung, Halo, Studios, Accounts, System | Bot-Profil (5 Register, 6 Assets, Validierung, Vorschau, Speichern), Serververwaltung (9 Register inkl. Aufbewahrung 1–3650), Halo-Testlabor (DE/EN, 100er-Limit, Offline-Antwort), Embed Studio (6 Vorlagen × DE/EN), Website Studio (100/75/45 %), Account-Verwaltung, System & Diagnose | Offline-Ansichten mit Tests | Owner (F4) |
| P04-09 | Barrierefreiheit, Tastatur, Responsive und praktische Prüfungen | sichtbarer Fokus, Rollen/Beschriftungen, Dialogfokus, Tastaturbedienung, Zoom 100–200 %, Responsive-Matrix 380–1920 px (inkl. 600 px zweispaltig), T-01/T-02 (Tray, echte DPI 125/150 %) nach §5 | Prüfprotokoll und Korrekturen | Owner (F6) |
| P04-10 | Einbau in die Anwendung | Übernahme der freigegebenen Bausteine und Ansichten in `apps/desktop` auf einem Feature-Branch; bestehende Architektur, Sicherheitsleitplanken (CSP, Allowlist, Kommandos, kein Netzwerk), keine Discord-/Engine-Aktionen; Tests, Typprüfung, Build, Doku | eingebaute, geprüfte Bausteine | Owner je Abschnitt (F5) |
| P04-11 | Visueller Vergleich und QA-Abschluss | Pixel-/Screenshot-Vergleich gegen den Master (V-01 bis V-08, S-01 bis S-06), Funktions-, Responsive-, Barrierefreiheits-, Leistungs- (P-01 bis P-08) und Sicherheits-/Regressionstests (SEC-01 bis SEC-12) nach [Prüfplan](FHCC-5.0-PHASE-04-PRUEFPLAN.md); Abweichungen nur mit Freigabebezug | `visual-diff.json`, App-Screenshots, Prüfprotokolle | Owner (F7) |
| P04-12 | Abschluss Phase 04 | Abschlussbericht, Nachweise, offene Punkte, Aktualisierung von Entwicklungsplan, Funktionsmatrix und Changelog | Abschlussbericht Phase 04 | Owner (F7) |

## 5. Offene praktische Prüfungen (T-01, T-02)

Diese Prüfungen wurden in Phase 03 **nicht** durchgeführt und bleiben bis zur
Durchführung ausdrücklich offen (O-14). Sie sind feste Aufgaben in P04-09
(Prüfplan D-01 bis D-04). Sie blockieren die Dokumentationsarbeit nicht, wohl
aber die Abnahme der betroffenen Desktop-Bausteine.

| ID | Prüfung | Vorgehen | Nachweis | Status |
| --- | --- | --- | --- | --- |
| T-01 | Tray-Sichtprüfung (Symbol und Menü) | Release-EXE starten, Fenster in den Tray schließen, Symbol und Menü mit eigenen Augen prüfen: Anzeigen, Ausblenden, Beenden; Ergebnis und Abweichungen notieren | manuelles Prüfprotokoll, Screenshot des Tray-Menüs | **offen** |
| T-02 | Echte Windows-DPI-Skalierung 125 % und 150 % | Auf einem Testdisplay oder nach ausdrücklicher Owner-Freigabe an der Anzeigeskalierung: 125 % und 150 % einstellen, App starten, Fenster, Dialoge, Texte, Fokus und Klickziele prüfen; danach Einstellung zurückstellen | Prüfprotokoll mit Aufnahmen je Skalierung; Abgleich mit den WebView-Zoom-Aufnahmen aus Phase 03 | **offen** |

Regeln für T-01 und T-02:

- Keine Änderung von Systemeinstellungen ohne vorherige Zustimmung des Owners.
  Die Einstellung der Anzeigeskalierung wird nur für die Prüfung und nur
  durch den Owner oder mit seiner ausdrücklichen Freigabe vorgenommen und
  danach zurückgestellt.
- Keine Installation der App; die lokale Release-EXE aus dem Build genügt.
- Getestet wird mit isolierten Testdaten; die produktive FHCC-4.2-Installation
  bleibt unberührt.
- Bis zum Abschluss beider Prüfungen bleibt O-14 in
  [FHCC-5.0-OFFENE-PUNKTE.md](FHCC-5.0-OFFENE-PUNKTE.md) offen. Ein
  erfolgreicher Build oder Screenshot ersetzt die praktische Prüfung nicht.
- Die 390-/380-px-Prüfungen des Masters liefen nur über CDP-Emulation
  (F-RESP-01); eine Aussage zur echten OS-Skalierung ist damit nicht getroffen.

## 6. Leistungsbudget für Animationen (P04-05)

Die Budgets gelten für den Release-Build der Anwendung (Tauri 2, WebView2)
unter Windows 11 auf dem Referenzsystem aus Phase 02 (Ryzen 9 PRO 8945HS,
64 GB RAM, Radeon 780M, 2560 × 1440 bei 100 % Skalierung). Messbedingungen:
Fenster 1280 × 820 sichtbar im Vordergrund, 10 s Aufwärmzeit, dann 60 s
Messfenster, drei Läufe, Median. Jede Kennzahl wird mit „Animationen an“ und
„Animationen aus“ (A/B) gemessen. Die Vorschau-Datei ist ein statisches
Entwurfsmittel und nicht Gegenstand dieser Messung. (Im Master heißt der
Schalter „Animation an/aus“; die Messung nutzt dessen App-Umsetzung.)

| Kennzahl | Messverfahren | Budget „Animationen an“ | Budget „Animationen aus“ |
| --- | --- | --- | --- |
| CPU-Auslastung (Summe aller App-Prozesse) | Windows-Zähler `\Process(*)\% Processor Time` für die App-PIDs, 1-s-Proben; zusätzlich WebView2-Renderer | Durchschnitt ≤ 2,0 % (eines Kerns), P95 ≤ 5,0 % | Durchschnitt ≤ 0,5 % |
| Arbeitsspeicher (Working Set, Summe App-Prozesse) | `\Process(*)\Working Set` bzw. `scripts/measure-process-tree.ps1`; zusätzlich 1-h-Soak | Zuwachs gegenüber „aus“ ≤ 20 MB; absoluter Leerlauf ≤ 450 MB; kein Wachstum > 5 MB/h | absoluter Leerlauf ≤ 450 MB |
| GPU-Speicher (dediziert, Summe App-Prozesse) | `\GPU Process Memory(*)\Dedicated Usage` für die App-PIDs | Zuwachs gegenüber „aus“ ≤ 30 MB; absolut ≤ 250 MB | absolut ≤ 250 MB |
| GPU-Auslastung | `\GPU Engine(*)\Utilization Percentage` für die App-PIDs, Summe aller Engines | Durchschnitt ≤ 5,0 %, P95 ≤ 15 % | Durchschnitt ≤ 1,0 % |
| Bildrate Sternenhimmel | `requestAnimationFrame`-Messung über 5 s (Verfahren wie Phase 02 `animation`) | Durchschnitt ≥ 55 fps; Frame-P95 ≤ 20 ms; Frames > 50 ms ≤ 1 % | entfällt |
| Reaktion der Oberfläche | bestehende Benchmark-Suite (Dialog, Theme, Akzent) | Median höchstens +10 ms gegenüber „aus“ | Referenzwert |
| Reduzierte Bewegung | `prefers-reduced-motion: reduce` und Schalter „Animationen: aus“ | Animation vollständig aus; Werte wie „aus“ | – |
| Ausgeblendet oder minimiert | 60 s im Hintergrund | Animation pausiert; CPU ≤ 0,5 %, GPU ≤ 1,0 % | CPU ≤ 0,5 %, GPU ≤ 1,0 % |

Regeln:

- **Nachweis:** P04-05 legt die Rohwerte je Lauf, den Median, die Umgebung und
  den Soll-Ist-Vergleich in `reports/phase-04/animation-budget.json` ab. Der
  Bericht wird in die Abnahme F4 einbezogen.
- **Überschreitung:** Wird ein Budget überschritten, wird der Effekt vereinfacht
  (weniger Sterne, niedrigere Bildrate, Pause bei ausgeblendetem Fenster). Ist
  das Budget danach noch überschritten, bleibt der Effekt standardmäßig aus,
  bis eine Lösung innerhalb des Budgets vorliegt. Jede Vereinfachung gegenüber
  dem Master ist eine Abweichung nach A-08 und vorab freizugeben.
- **Referenz Phase 02:** Die damaligen Prototypen lagen im Leerlauf mit
  Animation bei 31,7 % (Electron) und 34,6 % (Tauri) CPU sowie 390,7 MB (Tauri)
  Arbeitsspeicher. Diese Werte sind die Ausgangslage, nicht der Zielwert.
- **Stand:** Die Budgets sind verbindlich. Die Messung der
  Phase-04-Implementierung steht aus (NP-01) und ist vor der Abnahme F4
  nachzuholen. Für den Master wurden keine Leistungsmessungen durchgeführt.

## 7. Technisch notwendige Abweichungen (A-01 bis A-10)

Alle Punkte sind **offen**, bis der Owner sie freigibt. Sie sind die einzigen
zulässigen Abweichungen vom Master; weitere Abweichungen bedürfen einer
eigenen Freigabe. Der Master wird nicht geändert.

| ID | Thema | Begründung | Vorgeschlagene Regelung | Status |
| --- | --- | --- | --- | --- |
| A-01 | Modulmetadaten | Master weicht vom verbindlichen Funktionskatalog ab: 3 Titel, 31 Gruppen, 31 Felderzahlen (458 statt 521), 33 Beschreibungen; Einzelheiten [Modulabgleich](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) | Gestaltung bleibt wie im Master; angezeigt werden Binding-Daten (Titel, 6 Binding-Kategorien mit Zählern, Felderzahlen, Beschreibungen) | **vorab freizugeben** |
| A-02 | Modulstatus | Master zeigt statisch 24 Aktiv / 9 Inaktiv aus der Vorschau | In Phase 04 Offline-Vorschauwerte wie im Master; in der echten App echte Zustände (aktiv/inaktiv/Fehler) ehrlich und ohne erfundene Laufzeitwerte | **vorab freizugeben** |
| A-03 | Legacy-CSS-Schichten | Die Datei enthält tote, nicht erreichbare Schichten (linke Sidebar, Hell-Regeln, ungenutzte `scheme-grid`-Stile) | Nur das tatsächlich gerenderte Master-Design wird portiert; tote Schichten entfallen | **vorab freizugeben** |
| A-04 | Speicherung | Der Master nutzt `localStorage`-Schlüssel (`fhcc.designE.*`, `fhcc.starrynight.scheme`) für die Vorschau | In der App Speicherung über die bestehende Konfigurationsschicht mit Validierung; Schlüsselnamen sind nicht bindend; Verhalten (Favoriten, Entwurf, Speichern) bleibt gleich | **vorab freizugeben** |
| A-05 | Bewegungsschalter | F-ANIM-01: Der Master speichert „Animation an/aus“ nicht | Variante a) wie Master je Sitzung zurücksetzen; Variante b) in der App persistieren. Empfehlung: a) für Mastertreue, b) nur wenn der Owner es wünscht | **vorab freizugeben** |
| A-06 | Skip-Link | F-A11Y-02: Der Master hat keinen Sprunglink zum Hauptinhalt | Unsichtbaren Skip-Link als reine Barrierefreiheits-Ergänzung aufnehmen (im Ruhezustand nicht sichtbar, bei Tastaturfokus sichtbar) | **vorab freizugeben** |
| A-07 | Drittteil-Lizenzen | DM Sans (SIL OFL 1.1), StarryNight (MIT) und Shooting Star (MIT) sind im Master eingebettet | Lizenzhinweise im App-Bundle (Drittteil-Hinweise) mitführen; Projektlizenz bleibt O-11 | **vorab freizugeben** |
| A-08 | Animationsbudget | Bei Überschreitung des Budgets (§6) kann der Effekt vereinfacht werden müssen | Vereinfachung nur mit Angabe der konkreten Änderung und erneuter Messung; vorab freigeben | **vorab freizugeben** |
| A-09 | Kein Hellmodus | F-THEME-01: Hell/Dunkel-Schalter existiert nicht; `data-theme="light"` ist toter Code | In Phase 04 nur die 7 StarryNight-Schemes; kein Hellmodus, keine alten Akzente | **vorab freizugeben** |
| A-10 | Umfang und Datenquellen | Der Master ist offline/statisch; die App muss ihre Architektur behalten | Alle Master-Ansichten und -Interaktionen werden als Offline-Designumsetzung in Phase 04 umgesetzt; echte Engine-/Discord-Daten und Modulfunktionen folgen in Phase 06/07; keine Discord-Aktionen in Phase 04 | **vorab freizugeben** |

Zusätzlich als Prüfpunkt (keine Designabweichung): **A-11** – Kontrast an der
tatsächlich gerenderten Position in der App prüfen (Gradient-Endpunkt-Rechnung
in Galaxy/Orange/Sky unter 4,5:1; siehe [Analyse §3.2](FHCC-5.0-DESIGN-MASTER-ANALYSE.md)
und Prüfplan V-02). Ergebnis offen.

## 8. Übernommene offene Punkte und Befunde

| Quelle | Punkt | Umgang in diesem Plan |
| --- | --- | --- |
| Owner-Freigabe 19.12.2026 | Designrichtung F1 erteilt; Plan und Abweichungen vor Implementierung freigeben | F0 ergänzt; F1 dokumentiert |
| Master-Analyse | Modulmetadaten weichen vom Funktionskatalog ab | A-01, [Modulabgleich](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) |
| Befund F-ANIM-01 | Bewegungsschalter nicht persistent | A-05, Prüfpunkt F-24 |
| Befund F-THEME-01 | Kein Hellmodus; toter Hell-Zweig | A-03, A-09 |
| Befund F-A11Y-02 | Kein Skip-Link | A-06, Prüfplan ACC-03 |
| Befund F-RESP-01 | 390/380 px nur CDP-emuliert | T-02, Prüfplan D-01/D-02 (offen) |
| P04-F01 | Fokus bleibt beim Favoritenwechsel erhalten | Qualitätsregel übernommen; Master-Baseline MOD-03 bestanden, App-Prüfung F-06 offen |
| P04-F02 | Keine Hintergrund-Navigation per Kürzel bei offenem Dialog | Qualitätsregel übernommen; Master-Baseline KEY-02/KEY-04 bestanden, App-Prüfung F-04/F-15 offen |
| P04-F03 | Leistungsbudget für Animationen | Budgets wortgleich in §6 erhalten; Messung P-01 bis P-08 offen (NP-01) |
| P04-F04 | 33 Module gegen Funktionskatalog abgleichen | Für den Master mit Abweichungen wiederholt; A-01; Prüfung F-21 offen |
| T-01, T-02 (O-14) | Tray-Sichtprüfung, echte Windows-DPI-Skalierung | §5, Prüfplan D-01 bis D-04; bleiben offen |
| O-04 | Designabnahme je Abschnitt | Gates F2 bis F5 |
| NP-01 bis NP-06 | Leistung, DPI, Tray, Screenreader, Pixelvergleich, Penetrationstest | Prüfplan §5.2 und §6; ausdrücklich nicht bestanden |
| Frühere Leitplanken | Vorschau nur synthetisch, keine produktive Wirkung, keine Systemänderung | §2, §10; Prüfplan SEC-12 |

## 9. Tests und Nachweise

Der vollständige Prüfplan mit IDs, Status und Nachweisen steht in
[FHCC-5.0-PHASE-04-PRUEFPLAN.md](FHCC-5.0-PHASE-04-PRUEFPLAN.md). Kurz:

| Nachweis | Inhalt | Stand |
| --- | --- | --- |
| Master-Baseline | 50/50 Prüfungen, 4 Befunde, 22 Referenzaufnahmen, Kontrast- und Responsive-Daten | **bestanden** |
| Modulabgleich | 33 Module, Abweichungen A-01 | **erledigt** |
| Visueller Vergleich/Pixelvergleich | V-01 bis V-08, S-01 bis S-06 | offen (App) |
| Funktions-/Interaktionstests | F-01 bis F-24 | Master-Baseline bestanden; App offen |
| Responsive | R-01 bis R-06 | Master-Baseline bestanden; App offen |
| Windows-DPI/Tray | D-01 bis D-04, T-01/T-02 | **nicht durchgeführt** |
| Barrierefreiheit/Tastatur | ACC-01 bis ACC-12 | Grundprüfung bestanden; Screenreader nicht durchgeführt |
| Leistungsbudget | P-01 bis P-08, `animation-budget.json` | **nicht durchgeführt** |
| Sicherheit/Regression | SEC-01 bis SEC-12, `npm run verify:phase03`, CI | statische Master-Prüfung bestanden; App offen |

## 10. Technische Leitplanken und Risiken

- Tokens, Komponenten und Ansichten werden im bestehenden Monorepo gepflegt
  (React/TypeScript, Vite, Vitest); keine parallele Gestaltung. Die
  Master-Datei bleibt unveränderte Referenz, bis ein Abschnitt in
  `apps/desktop` freigegeben und eingebaut ist.
- Keine neue Laufzeitabhängigkeit mit wesentlicher Auswirkung ohne
  Einzelvorschlag (O-10). Die Schrift DM Sans wird als lokale Ressource
  eingebunden; keine externen Schriftserver, keine Netzwerkaufrufe.
- Alle Ansichten bleiben ohne Engine und ohne Netzwerk bedienbar. Keine
  Discord-Aufrufe, keine Telemetrie, keine Tokens.
- Offline-, simulierte und veraltete Werte werden direkt an der Anzeige
  gekennzeichnet (Master: „DESIGNVORSCHAU“, „Offline-Designvorschau“,
  „Datenstand: 18.12.2026 · keine Live-Verbindung“).
- Tests werden ergänzt, nicht abgeschwächt. Vor jedem Commit läuft der
  Secret-Scan; die CI bleibt grün (Ubuntu und Windows).

| Risiko | Auswirkung | Gegenmaßnahme |
| --- | --- | --- |
| Abweichung zwischen Master und App-Implementierung | Vertrauensverlust, Doppelarbeit | Tokens einmal aus dem Master ableiten; Pixel-/Screenshot-Vergleich V-01 bis V-08, Abnahme je Abschnitt |
| Nicht freigegebene Abweichung schleicht sich ein | Verstoß gegen Owner-Regel | A-01 bis A-10 vorab entscheiden; jede weitere Abweichung begründet, dokumentiert, vorab freigegeben |
| Modulmetadaten-Konflikt (A-01) | falsche Erwartung an Phase 06 | vor F0 entscheiden; Binding-Daten als Datenquelle, Master als Gestaltung |
| Großer Umfang (33 Detailseiten, 105 Register, Editoren) | Verzögerung, unvollständige Umsetzung | Arbeitspakete P04-06 bis P04-08; Register vollständig aus Master ableiten; Prüfung F-07 |
| Kontrast über dem Himmelverlauf an anderer Position | schlechte Lesbarkeit in Galaxy/Orange/Sky | V-02 an gerenderter Position messen; bei Bedarf vorab freigegebene Korrektur |
| Animation belastet CPU/RAM/GPU | schlechtere Ressourcenwerte | Budget §6, Messung P-01 bis P-08 vor F4; A-08 für Vereinfachungen |
| DPI-/Tray-Prüfung wird übersehen | ungeprüfte Desktop-Bausteine | T-01/T-02 mit Gate F6 |
| Unbemerkte private Daten in Aufnahmen/Dateien | Sicherheitsverstoß | ausschließlich synthetische Daten, Secret-Scan, Sichtprüfung, keine privaten Pfade in Textdateien |
| Alte Vorschau wird versehentlich weiterverwendet | falsche Gestaltung | Banner „Überholt“ in Vorschau und Berichten; Prüfplan und Plan nennen ausschließlich den Master |

## 11. Nächster Schritt

1. Unabhängige Prüfung dieses Plans, des Designvergleichs, des
   Modulabgleichs und des Prüfplans.
2. Owner entscheidet über **F0** und die Abweichungen **A-01 bis A-10**
   (insbesondere A-01 zu den Modulmetadaten und A-05/A-06/A-09).
3. Erst danach beginnt P04-02 (Tokens). Ohne F0 bleibt die Implementierung
   von Phase 04 gesperrt.

Die klickbare Vorschau auf Grundlage der Originaldatei, die Referenzaufnahmen
und die Vergleichsgalerie sind über `node scripts/serve-design-master.mjs`
unter `http://127.0.0.1:4176/` erreichbar. Es gelten weiterhin die Regeln aus
[AGENTS.md](../AGENTS.md).
