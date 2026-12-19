# FHCC 5.0 – Umsetzungsplan Phase 04

Stand: 19.12.2026 · Phase 03 in `main` gemergt (Merge-Commit `1e1a1d5`) ·
Phase 04 als Entwurfsphase freigegeben · **Designabnahme je Abschnitt offen**

Dieser Plan beschreibt die Umsetzung von Phase 04 (Designsystem, Themes,
Animationen und UI-Komponenten) nach dem Phase-03-Abschluss. Er ist ein
Umsetzungsvorschlag zur Freigabe. Die eigentliche Implementierung beginnt
erst mit der Abnahme der Vorschau und der einzelnen Designabschnitte.

## 1. Ausgangslage

- Phase 03 ist geprüft, in `main` gemergt und auf GitHub veröffentlicht
  ([Abschlussbericht](../reports/PHASE-03-ABSCHLUSS.md)).
- Die klickbare Vorschau liegt in
  [design/phase-04-preview/](../design/phase-04-preview/README.md) und zeigt
  Navigation, Farbwechsel, Favoriten und den responsiven Modulkatalog mit
  synthetischen Daten.
- Verbindliche Technologiewahl unverändert: Tauri 2 + Rust, React/TypeScript,
  Node.js/Discord.js, SQLite, Ollama/Halo, Git/GitHub.
- Die produktive FHCC-4.2-Installation bleibt unverändert. Keine Installation,
  keine Migration, keine Bot-Anbindung, kein Release.

## 2. Ziel und Grenzen

**Ziel:** Ein verbindliches, dokumentiertes Designsystem für die Anwendung
sowie die Gestaltung von Rahmen, Navigation, Modulkatalog und Kernkomponenten
auf Basis der freigegebenen Vorschau. Jeder größere Abschnitt wird dem Owner
vor dem Einbau gezeigt und einzeln abgenommen (Gate G3, O-04).

**Nicht Teil von Phase 04:**

- Fachliche Implementierung der 33 Module und produktive Bot-Integration
  (Phase 06/07).
- Datenmigration, Installer, Update-Kanal, Windows-Dienst/Autostart
  (Phase 07–11).
- Verbindliche Festlegung von Lizenz, Update-Verfahren oder neuer
  Abhängigkeiten mit wesentlicher Auswirkung (O-10, O-11).
- Änderungen an der produktiven Installation oder an Systemeinstellungen
  (DPI, Energie, Registry) ohne ausdrückliche Owner-Freigabe.

## 3. Arbeitspakete

| ID | Arbeitspaket | Inhalt | Ergebnis | Abnahme |
| --- | --- | --- | --- | --- |
| P04-01 | Vorschau-Abnahme | Vorschau vorführen; Rückmeldungen zu Farben, Typografie, Rahmen, Navigation und Modulkatalog einarbeiten | abgestimmte Designrichtung | Owner |
| P04-02 | Design-Tokens | Farb-, Typografie-, Abstands-, Radius-, Schatten-, Fokus- und Bewegungs-Tokens; Dunkel/Hell und fünf Akzentfarben; Kontrastprüfung (Text ≥ 4,5:1, große Schrift ≥ 3:1) | `tokens`-Modul und Token-Dokument | Owner je Gruppe |
| P04-03 | Theme- und Akzent-Mechanik | Theme-Umschaltung ohne Layoutsprung, Speicherung der Auswahl, Systemvorgabe, reduzierte Bewegung | Theme-Steuerung mit Tests | Owner |
| P04-04 | Komponentenbibliothek | Button, Eingabefeld, Auswahl, Schalter, Badge, Chip, Karte, Dialog (Fokusfalle, Esc), Toast, Tooltip, Tabelle/Liste, Lade- und Fehlerzustand | wiederverwendbare Komponenten inkl. Tests | Owner je Komponente |
| P04-05 | StarryNight und Animationen | dezenter Sternenhimmel, Sternschnuppe, Übergänge; Schalter „Animationen“; `prefers-reduced-motion`; Leistungsbudget (keine dauerhaft hohe CPU-Last) | Animationsbausteine und Messung | Owner |
| P04-06 | Rahmen und Navigation | Fensterleiste, Seitenleiste, schmale Ansicht, Tastaturkürzel, Fokusführung, Statusanzeigen, klare Kennzeichnung simulierter/veralteter Werte | Navigationsrahmen | Owner |
| P04-07 | Modulkatalog und Favoriten | responsives Raster (mehrspaltig bis einspaltig), Suche, Filter, Details, Favoriten mit lokaler Speicherung; Übernahme der Phase-03-Bildbefunde (Textumbruch, kompakte Liste, erreichbare Angaben) | Katalog- und Favoritenansicht im technischen Frontend | Owner |
| P04-08 | Barrierefreiheit und Tastatur | sichtbarer Fokus, Rollen und Beschriftungen, Dialogfokus, Tastaturbedienung aller Bedienelemente, Kontrast, Zoom 100–200 % | Prüfprotokoll und Korrekturen | Owner |
| P04-09 | Tray- und DPI-Praxisprüfung | die in Phase 03 offenen manuellen Windows-Prüfungen nach Abschnitt 4 ausführen und belegen | Prüfprotokoll und Aufnahmen | Owner |
| P04-10 | Einbau in die Anwendung | Übernahme der freigegebenen Bausteine in `apps/desktop` auf einem Feature-Branch; Tests, Typprüfung, Build, Doku | eingebaute, geprüfte Bausteine | Owner je Abschnitt |
| P04-11 | Abschluss Phase 04 | Bericht, Nachweise, Screenshots, offene Punkte, Aktualisierung von Entwicklungsplan, Funktionsmatrix und Changelog | Abschlussbericht Phase 04 | Owner |

## 4. Offene praktische Prüfungen aus Phase 03

Diese Prüfungen wurden in Phase 03 **nicht** durchgeführt und bleiben bis zur
Durchführung ausdrücklich offen (O-14). Sie sind hier als feste Aufgaben
übernommen und werden in P04-09 ausgeführt. Sie blockieren die
Entwurfsarbeit an der Vorschau nicht, wohl aber die Abnahme der betroffenen
Desktop-Bausteine (Fensterrahmen, Tray, Skalierung).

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

## 5. Freigabepunkte

| Punkt | Entscheidung | Grundlage |
| --- | --- | --- |
| F1 | Designrichtung der Vorschau annehmen oder ändern | Vorschau, Screenshots `reports/screenshots/phase04-preview/` |
| F2 | Tokens (Farben, Typografie, Abstände, Radien, Bewegung) freigeben | Token-Übersicht, Kontrastwerte |
| F3 | Komponenten einzeln freigeben | Komponenten-Vorschau |
| F4 | Rahmen, Navigation, Animationen und Modulkatalog freigeben | aktualisierte Vorschau |
| F5 | Einbau in `apps/desktop` freigeben | P04-02 bis P04-08 geprüft |
| F6 | Tray- und DPI-Prüfungen abnehmen (T-01, T-02) | Prüfprotokoll |
| F7 | Phase 04 abschließen | Abschlussbericht, Prüfungen grün |

Die Freigabe eines Entwurfs gilt jeweils nur für den vorgestellten Abschnitt.
Phase 05 und alle produktiven Schritte benötigen eigene Entscheidungen.

## 6. Technische Leitplanken

- Tokens und Komponenten werden im bestehenden Monorepo gepflegt; keine
  parallel laufende Gestaltung in der Vorschau-Datei. Die Vorschau bleibt
  eigenständiges Entwurfsmittel, bis ein Abschnitt in `apps/desktop`
  freigegeben und eingebaut ist.
- Keine neue Laufzeitabhängigkeit mit wesentlicher Auswirkung ohne
  Einzelvorschlag (O-10). Vorhandene Mittel (CSS-Variablen, React, Vite,
  Vitest) werden bevorzugt.
- Alle Ansichten bleiben ohne Engine und ohne Netzwerk bedienbar. Es gibt
  keine Discord-Aufrufe und keine Telemetrie.
- Werte aus Testdaten werden als simuliert gekennzeichnet; fehlende oder
  veraltete Werte werden direkt an der Anzeige markiert (Befund aus Phase 03).
- Tests werden ergänzt, nicht abgeschwächt. Vor jedem Commit läuft der
  Secret-Scan; die CI bleibt grün (Ubuntu und Windows).

## 7. Tests und Nachweise in Phase 04

| Nachweis | Inhalt |
| --- | --- |
| Unit- und Komponententests | Tokens, Theme-Umschaltung, Filter, Favoriten, Dialogfokus (Vitest) |
| Typprüfung und Lint | `npm run typecheck`, `npm run lint` |
| Dokumentationsprüfung | Links, Pflichtangaben, keine privaten Daten (`npm run check:docs`) |
| Visuelle Prüfung | Aufnahmen der Vorschau und der eingebauten Ansichten bei 1280, 940, 600 und 390 Pixeln sowie 125/150 % |
| Praktische Prüfungen | T-01, T-02, Start ohne Engine, Tastaturbedienung |
| Secret-Scan | `npm run check:secrets` lokal und in der CI |

## 8. Risiken und Gegenmaßnahmen

| Risiko | Auswirkung | Gegenmaßnahme |
| --- | --- | --- |
| Abweichung zwischen Vorschau und eingebauter App | Vertrauensverlust, Doppelarbeit | Tokens einmal definieren; Vorschau und App nutzen dieselben Werte; Abnahme je Abschnitt |
| Zu viele Gestaltungsänderungen auf einmal | lange Abstimmung, unklare Abnahme | kleine Arbeitspakete, je ein Freigabepunkt |
| Kontrast oder Fokus bei Farbwechseln zu schwach | schlechte Bedienbarkeit | Kontrastprüfung und Tastaturprüfung je Theme/Akzent |
| Animation belastet CPU/RAM | schlechtere Ressourcenwerte | Leistungsbudget, Schalter, reduzierte Bewegung, Messung |
| DPI- oder Tray-Prüfung wird übersehen | ungeprüfte Desktop-Bausteine | feste Aufgaben T-01/T-02 mit eigenem Abnahmepunkt |
| Unbemerkte private Daten in Aufnahmen | Sicherheitsverstoß | ausschließlich synthetische Daten, Secret-Scan, Sichtprüfung |

## 9. Nächster Schritt

Der Owner prüft die Vorschau (F1) und gibt die Designrichtung sowie die
ersten Tokens frei (F2). Danach beginnt P04-02. Ohne diese Freigabe bleibt die
Implementierung von Phase 04 gesperrt; es gelten weiterhin die Regeln aus
[AGENTS.md](../AGENTS.md).
