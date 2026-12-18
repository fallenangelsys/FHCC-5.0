# FHCC 5.0 – Offene Punkte

Stand: 18.12.2026 · Phase 01–02 abgeschlossen · **Keine Technologieentscheidung
getroffen.** Dieses Dokument listet Owner-Entscheidungen, Grenzen, fehlende
Prüfungen und Sauberkeitsnachweise.

## 1. Offene Owner-Entscheidungen

| Nr. | Entscheidung | Optionen | Benötigte Grundlage | Blockiert |
| --- | --- | --- | --- | --- |
| O-01 | **Desktop-Technologie** | A: Electron, B: Tauri 2, C: Rust + GPUI, oder begründete Alternative | [Entscheidungsmatrix](FHCC-5.0-ENTSCHEIDUNGSMATRIX.md), [Technologievergleich](FHCC-5.0-TECHNOLOGIEVERGLEICH.md) | Phase 03–12 |
| O-02 | **Frontend-Framework** (bei Web-Oberfläche) | React, Svelte, Vue oder Vanilla JS/TS | Machbarkeits- und Barrierefreiheitsprüfung in Phase 03 | Phase 04 |
| O-03 | **Anwendungsarchitektur** | Vorschlag: getrennte Prozesse (Client + Engine) mit lokaler API; Varianten: Dienst vs. Autostart, IPC vs. HTTP | [Architekturvorschlag](FHCC-5.0-ARCHITEKTURVORSCHLAG.md) | Phase 03 |
| O-04 | **Designsystem, Themes, Farben, Animationen, Navigation** | Vorschläge aus den Prototypen sind nur Vergleichsobjekte | Phase 04 | Phase 04–06 |
| O-05 | **Module und Funktionsänderungen** | Jedes der 33 Module einzeln; Klassifizierung F (6 Module) und D (`advancedDiscord`) | [Funktionsmatrix](FHCC-5.0-FUNKTIONSMATRIX.md) | Phase 06 |
| O-06 | **Inoffizielle Discord-Funktionen** | beibehalten, kapseln, ausbauen oder entfernen (Account-Verwaltung, Advanced Discord: Boost-Abos, Powerups, Insights, Analytics, Invites, `members/supplemental`) | Risiko R-07 in [Migrationsrisiken](FHCC-5.0-MIGRATIONSRISIKEN.md) | Phase 06, 09 |
| O-07 | **Engine-Betriebsart** | manuell, Autostart oder Windows-Dienst | Architekturvorschlag §3.2 | Phase 07 |
| O-08 | **Datenpfad** | `%APPDATA%` beibehalten oder frei wählbarer/migrierter Datenordner | Migrationsrisiko R-16 | Phase 08 |
| O-09 | **Updates und Signatur** | Kanäle, Signaturzertifikat, Update-Mechanismus | Phase 11 | Phase 11 |
| O-10 | **Neue Abhängigkeiten mit wesentlicher Auswirkung** | z. B. WebView-Einbettung für GPUI, UI-Kit, State-Bibliothek | jeweils separater Vorschlag | Phase 03–06 |
| O-11 | **Lizenz des Repositories** | noch keine gewählt; bis dahin alle Rechte vorbehalten | Owner | vor Veröffentlichung |
| O-12 | **Produktive Installation, Migration, Release** | nicht freigegeben | Phase 08–12 | Phase 08–12 |
| O-13 | **Zielplattformen** | Windows 11 x64 belegt; Windows 10, ARM, Mehrbenutzerbetrieb offen | Testmatrix | Phase 03 |

## 2. Offene technische Punkte (keine Entscheidung, nur Befund)

- **GPUI-Webinhalte:** Embed-Studio-Live-Vorschau und Website-Studio-Web-Vorschau
  sind nativ nicht möglich; nur mit zusätzlicher WebView-Einbettung
  (`gpui-webview`, GPL-3.0-or-later, oder eigenes `native_view`-Wrapper).
  Lizenz, Stabilität und Aufwand sind ungeprüft.
- **GPUI-Barrierefreiheit:** AccessKit ist im Framework vorhanden, im Prototyp
  aber nicht annotiert; Fokusfalle in Dialogen fehlt.
- **GPUI-Installer/Updater/Tray:** nicht vorhanden; müsste selbst gebaut werden.
- **Tauri WebView2:** Abhängigkeit von der System-Runtime; RAM-Bedarf der
  WebView2-Prozessgruppe ist messbar höher als die EXE-Größe vermuten lässt.
- **Electron:** höchster RAM-Verbrauch, größtes Paket, Chromium/Node-Angriffsfläche;
  im Bestand zusätzlich deaktivierte CSP.
- **Native Module:** `better-sqlite3` bleibt nur unverändert nutzbar, wenn die
  Engine als Node-Dienst bleibt; bei Rust-Neubau ist eine SQLite-Crate nötig.
- **Toolchain:** GPUI 0.3.0 baut erst mit Rust 1.100.1 (1.99.1 scheiterte).
- **Installer-Signatur:** kein Zertifikat vorhanden; Prototyp-Installer sind
  unsigniert.

## 3. Nicht durchführbare oder nicht durchgeführte Prüfungen

| Prüfung | Status | Grund |
| --- | --- | --- |
| Tests des Altprojekts ausführen | nicht durchgeführt | Schutz des Produktivsystems; nur Inventar |
| Echte Discord-Integrationstests | nicht durchgeführt | kein Testserver/Tokens in Phase 01–02 |
| Support-Artikel „Discord Phoenix“ im Volltext | nicht direkt abrufbar | Cloudflare-Schutz; über Suchindex/Sekundärquelle dokumentiert |
| X-Post des Discord-CTO und YouTube-Video | nicht direkt abrufbar | Anmeldeschranke; Metadaten/Sekundärquelle |
| Screenreader-Prüfung | nicht durchgeführt | kein Screenreader-Test in Phase 02 |
| Installer-Installation auf sauberem System | nicht durchgeführt | nur Build erzeugt, keine systemweite Installation |
| Windows-Dateicache für Kaltstart leeren | nicht möglich ohne Systemeingriff | Kaltstart leert nur den App-Cache |
| GPU-Auslastung unter Last (BenchLoad) | nicht messbar | Prozess endet vor GPU-Sample; als `null` markiert |
| Mehrmonitor, Tray, Snap, Drag-and-drop, Dateidialoge, Zwischenablage | nicht geprüft | in den Prototypen nicht umgesetzt bzw. nicht getestet |
| DPI-Skalierung nativ (125 %/150 %) | nicht durchgeführt | Systemeinstellung nicht verändert; App-Flag-Skalierung geprüft |
| Windows 10 / ARM / Mehrbenutzerbetrieb | nicht geprüft | nur Windows 11 x64 vorhanden |
| Signaturprüfung der Installer | nicht durchgeführt | unsigniert |

## 4. Bekannte Einschränkungen der Messungen

- Produktive FHCC 4.2.1-test.7, Ollama und weitere Dienste liefen während der
  Messungen weiter (dokumentierte Störgröße; nicht gestoppt).
- Kaltstart leert nur den Anwendungscache; der Windows-Dateicache bleibt gefüllt.
- Tauri-Kaltstart unterscheidet sich kaum vom Warmstart, weil die WebView2-
  Runtime und die EXE im Dateicache bleiben.
- Interaktionswerte sind durch den 60-Hz-Bildtakt auf ~2 Frames begrenzt;
  GPUI-Renderdurchlauf auf diesem System ~36 fps (virtuelles Display).
- GPU-Werte stammen aus Windows-Zählern (ein Sample); sie sind eine Orientierung,
  keine Präzisionsmessung. Fehlende Werte sind `null`, keine Schätzung.
- Alle Prototypen haben keinen separaten Backend-Dienst; gemessen wurde jeweils
  die gesamte App.
- Die Skalierung 125 %/150 % ist App-intern über `--scale` simuliert, nicht
  Windows-DPI.

## 5. Fehlende Entwicklungswerkzeuge (Stand 18.12.2026)

| Werkzeug | Status | Auswirkung |
| --- | --- | --- |
| Node.js 24.22.1, npm 11.19.1 | vorhanden | – |
| Git 2.56.0 | vorhanden | – |
| Rust 1.100.1 / Cargo 1.100.1 | vorhanden (nach `rustup update stable`; vorher 1.99.1) | GPUI braucht ≥ 1.100 |
| Python 3.12.10 | vorhanden | – |
| Gitleaks 8.30.1 | vorhanden (temporär unter `%TEMP%/fhcc5-tools`) | eigener Secret-Scan nutzt es; CI lädt es |
| GitHub CLI (`gh`) | nicht vorhanden | GitHub-API direkt mit Git-Credential-Manager-Token genutzt |
| Windows SDK / MSVC-Buildtools | vorhanden (Tauri/GPUI gebaut) | – |
| WebView2 Runtime 159.0.4402.55 | vorhanden (System) | Tauri-Runtime |
| Signaturzertifikat | nicht vorhanden | Installer unsigniert |
| Screenreader | nicht geprüft/nicht verwendet | Barrierefreiheit nicht praktisch getestet |

**Systemweite Installationen:** keine. `npm install` arbeitete nur im
Repository (`node_modules`), Rust wurde per `rustup update stable` im
Benutzerprofil aktualisiert (vom Prototyp-Agenten ausgeführt, kein
System-Install). Keine Energie-, DPI- oder Registry-Änderungen.

## 6. Sauberkeit und Speicherbelegung

- Repository-Größe (ohne Build-Ausgaben) und Messwerte werden im
  [Abschlussbericht](../reports/PHASE-01-02-ABSCHLUSS.md) Punkt 15 genannt.
- Build-Ausgaben (`node_modules/`, `dist/`, `target/`) bleiben lokal und sind
  ignoriert; es gibt keine großen Archive oder mehrfachen Installer im
  Repository. Die Prototyp-Installer liegen nur einmal lokal im jeweiligen
  `dist/`- bzw. `target/`-Ordner.
- Temporäre Arbeitsordner unter `%TEMP%` (`fhcc5-work`, `fhcc5-official-bench`,
  `fhcc5-official-shots`, `fhcc5-electron-test`, `fhcc5-tools`) werden nach
  Abschluss entfernt; Nachweise liegen im Repository (`reports/`).
- Keine fremden Prozesse beendet, keine unbekannten Ordner gelöscht, keine
  Backups gelöscht, keine produktiven Daten verändert.
- Geprüfte Testprozesse (Prototypen, Benchmarks) werden über `taskkill /T /F`
  nur für die eigene Prozess-ID beendet.

## 7. Nächste Schritte nach Owner-Freigabe

1. Owner prüft [Abschlussbericht](../reports/PHASE-01-02-ABSCHLUSS.md),
   [Technologievergleich](FHCC-5.0-TECHNOLOGIEVERGLEICH.md) und
   [Entscheidungsmatrix](FHCC-5.0-ENTSCHEIDUNGSMATRIX.md).
2. Owner entscheidet O-01 (Technologie) und O-02 (Frontend, falls Web).
3. Freigabe für Phase 03: Architektur verbindlich machen, Schnittstellenverträge
   und Datenmodell ausarbeiten.
4. Erst danach Phase 04 ff. – jeweils mit Owner-Abnahme.
