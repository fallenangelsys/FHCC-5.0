# FHCC 5.0 – Abschlussbericht Phase 01–02

Stand: 18.12.2026 · **STOPP nach Phase 01–02.** Keine Technologieentscheidung,
keine Installation, keine Migration, kein Release, kein Beginn von Phase 03.

## 1. URL des öffentlichen GitHub-Repositories

**https://github.com/fallenangelsys/FHCC-5.0** – öffentlich (Public),
Beschreibung: *Fallen Heaven Control Center – Next-generation Discord community
management and administration platform.* Erstellt unter dem GitHub-Konto
`fallenangelsys` (vorhandene Git-Credential-Manager-Anmeldung genutzt; keine
Zugangsdaten im Repository oder in Berichten). 12 Milestones
(`01 – Bestandsaufnahme und Architekturplanung` bis
`12 – Finale Produktivabnahme`) sind angelegt. Das bestehende
FHCC-4.2-Repository wurde nicht verändert und nicht als Remote verwendet.

## 2. Aktueller Branch und Commit-Hash

- **Branch:** `main` (freigegebener Phase-01/02-Stand); `develop` als
  Integrationsbranch; weitere Branches `research/project-phoenix`,
  `feature/prototype-parity`, `release/phase-01-02`.
- **Commit-Hash des finalen Stands:** der finale Commit auf `main` (HEAD).
  Ein Bericht kann seinen eigenen Commit-Hash nicht enthalten; der Hash wird
  dem Owner im Abschluss mitgeteilt und ist auf GitHub unter **Commits**
  (`main`, letzter Commit) sowie lokal über `git log -1` ablesbar. Der Stand
  enthält alle Quellen, Prototypen, Messskripte, Screenshots und Berichte.
- **Branches:** `main` (finaler Stand), `develop`, `research/project-phoenix`,
  `feature/prototype-parity`, `release/phase-01-02`,
  `fix/ci-electron-data-sha256` (CI-Korrektur) und `fix/audit-findings`
  (Korrekturen aus der unabhängigen Abschlussprüfung). Branch-Übersicht und
  letzte Commits wurden nach dem Push in GitHub geprüft (siehe Punkt 15).

## 3. Ergebnis der Bestandsaufnahme

- **Tatsächlich installierte Version:** FHCC **4.2.1-test.7**, aus
  `app.asar` verifiziert (nicht nur aus Doku). Laufende Dienste wurden nur
  lesend beobachtet: `FHCC.exe` (7 Prozesse), `DiscordBotClient.exe`
  (7 Prozesse), Ollama (2 Prozesse), Dashboard auf `127.0.0.1:3000`, Debug-Port
  9222.
- **Quellstand (`Discord Bot`, nur lesend):** `src/` 177 Dateien / 110.098
  Zeilen; `desktop/` 125 Dateien / 101.780 Zeilen; `tests/` 98 Dateien /
  17.840 Zeilen; `scripts/` 379 Dateien.
- **Struktur:** 34 FeatureCards = **33 fachliche Module** + 1 Systemfeature
  (`advancedDiscord`), 531 Konfigurationsfelder, 168 HTTP-Routen, 57
  IPC-Handler, 52 Preload-Kanäle, 9 SQLite-Datenbanken, viele JSON-Stores.
- **Versionen im Bestand:** Electron 43.8.1, electron-builder 26.15.7,
  Node `>=24.16.0 <27`, discord.js 14.27.0, better-sqlite3 13.0.2,
  Express 5.2.1, Vitest ^5.0.0.
- **Cinema:** in 4.2.1-test.7 entfernt (`src/features/cinema` existiert nicht);
  Kontozweck `cinema` bleibt als Altbestand dokumentiert. Keine Funktion wurde
  entfernt oder erfunden.
- **Dokumente:** [BESTANDSANALYSE](../docs/FHCC-5.0-BESTANDSANALYSE.md),
  [FUNKTIONSMATRIX](../docs/FHCC-5.0-FUNKTIONSMATRIX.md) (1.287 Zeilen),
  [ARCHITEKTUR-IST](../docs/FHCC-5.0-ARCHITEKTUR-IST.md),
  [TECHNISCHE-SCHULDEN](../docs/FHCC-5.0-TECHNISCHE-SCHULDEN.md) (TD-01…TD-22),
  [EXISTING-FHCC-INVENTORY.json](../research/EXISTING-FHCC-INVENTORY.json),
  [scripts/inventory-existing.mjs](../scripts/inventory-existing.mjs).

## 4. Vollständigkeit des Funktionskatalogs

- **Alle 33 fachlichen Module** sind mit Zweck, Implementierungsort,
  Datenquelle, Abhängigkeiten, Discord-Schnittstellen (offiziell/inoffiziell),
  Backend-/Renderer-Schnittstellen, Konfigurationsfeldern, Speicherorten,
  Berechtigungen, Sicherheitsmechanismen, Tests, bekannten Problemen,
  Electron-Abhängigkeit, Modulabhängigkeiten, Übergangsrisiken,
  Wiederverwendung und Klassifizierung A–F dokumentiert.
- **Bereiche außerhalb der 33 Module** (24 Abschnitte): Dashboard,
  Hauptnavigation, Serververwaltung, Embed Studio, Website Studio,
  Account-Verwaltung, Halo AI, Halo-Testlabor, Halo-Wissensquellen,
  Verify V5, Cinema (entfernt), Systemverwaltung, Diagnose, Backups,
  Wiederherstellung, Einstellungen, Benachrichtigungen, Ereignisverwaltung,
  Protokolle, Berechtigungen, Installer, Updates, Hintergrunddienste u. a.
- **Klassifizierung:** A = 7 Module, B = 19, C = 1 (`boostRoles`), D = 1
  Systemfeature (`advancedDiscord`), E = 1 Bereich (Cinema, entfernt),
  F = 6 (`customRichPresence`, `autoresponder`, `steamWorkshop`,
  `emojiManager`, `publicCallVote`, `roleSwap`). Keine Funktion wird ohne
  Owner-Entscheidung entfernt.
- **Offizielle vs. inoffizielle Discord-Schnittstellen** sind ausdrücklich
  getrennt: offiziell (Bot-Gateway/REST, OAuth2, RPC) vs. nicht offiziell
  (Benutzeraccount-Token für Boost-Abos, Powerups, Insights, Analytics,
  Invites, `members/supplemental`). Keine neuen inoffiziellen Verfahren
  entwickelt oder empfohlen.
- **Testinventar** (nicht ausgeführt, nur erfasst): 96 Vitest-Dateien,
  23 Release-Pflichtprüfungen, 1 Acceptance-Check, 1 manueller Check,
  3 Design-Checks; Übernahmeempfehlung je Gruppe in
  [TESTSTRATEGIE](../docs/FHCC-5.0-TESTSTRATEGIE.md).

## 5. Gebaute und tatsächlich getestete Prototypen

Drei eigenständige **Release**-Prototypen mit identischen synthetischen Daten
(`prototypes/shared/data.json`, SHA-256
`ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8`):

| Prototyp | Release-Artefakt | Größe | gebaut | getestet |
| --- | --- | --- | --- | --- |
| Electron 45.8.2 | `prototypes/electron/dist/FHCC5-Electron-Setup-0.1.0-x64.exe` / `win-unpacked/FHCC5-Electron.exe` | 121,5 MB / 250,9 MB | ja (25,8 s sauber) | 20 Startläufe, Ressourcen, 2 interne Benchläufe, 15 Screenshots |
| Tauri 2.13.1 | `prototypes/tauri/src-tauri/target/release/fhcc5-tauri.exe` + NSIS-Setup | 3,29 MB / 1,21 MB | ja (113,8 s sauber) | 20 Startläufe, Ressourcen, 2 interne Benchläufe, 15 Screenshots |
| Rust + GPUI 0.3.0 | `prototypes/gpui/target/release/fhcc5-gpui.exe` | 15,70 MB | ja (103,0 s sauber) | 20 Startläufe, Ressourcen, 2 interne Benchläufe, 15 Screenshots |

Geprüft in allen drei Prototypen: fünf Ansichten (Dashboard, Modulkatalog mit
33 Einträgen, Booster-Rollen mit 16 Einträgen inkl. 2 Rollentrennern, Bot &
Branding, Mitgliederverwaltung mit 500 virtuellen Zeilen), Suche, Filter,
Dropdowns, Schalter, Buttons, Tooltips, Dialoge, Toasts, Lade-/Fehlerzustände,
Dunkel/Hell, 5 Akzente, animierter Sternenhimmel, Tastaturnavigation
(`Strg+1…5`, `Strg+K`, `Esc`), Fenstergrößenänderung, Skalierung 125 %/150 %,
Fenstersteuerung (Minimieren/Maximieren/Schließen vorhanden; Klicks nicht
automatisiert geprüft). Ergebnisse: 45 Screenshots in
[reports/screenshots/](../reports/screenshots/) (Manifest mit Dateigrößen und
Metadaten, ohne SHA-256-Feld), Sichtprüfung aller 45 Aufnahmen im
[SCREENSHOT-PRUEFPROTOKOLL](SCREENSHOT-PRUEFPROTOKOLL.md), Rohwerte in
[benchmarks.json](../reports/benchmarks.json) und
[benchmarks.csv](../reports/benchmarks.csv).

**Einschränkungen der Prototypen (ehrlich):** GPUI ohne Webview, ohne
Bilddarstellung, ohne AccessKit-Annotationen, ohne Fokusfalle im Dialog, ohne
Installer/Tray; Tauri-Tabelle mit horizontalem Scrollbereich bei 1365×768 und
940×740; keine Backend-Dienste, keine Discord-Verbindung, keine Telemetrie.

## 6. Vergleich Electron / Tauri / GPUI

| Dimension | Electron | Tauri 2 | Rust + GPUI |
| --- | --- | --- | --- |
| Oberfläche | Chromium/HTML/CSS/JS | WebView2/HTML/CSS/JS | nativ, GPU (DirectX 11) |
| Start warm / kalt (Median) | 299,7 / 579,1 ms | 642,1 / 648,8 ms | **219,6 / 232,4 ms** |
| RAM Leerlauf (Ø, mit Animation) | 336,5 MB | 390,7 MB | **54,2 MB** |
| RAM Last (Ø) | 660,4 MB | 502,9 MB | **59,4 MB** |
| CPU Leerlauf mit Animation | 31,7 % | 34,6 % | **1,9 %** |
| GPU-Speicher Leerlauf | 80,9 MB | 172,9 MB | 33,1 MB |
| Prozesse | 4 | 7 | 1 |
| Modulwechsel Median | 35,5 ms | **35,3 ms** | 72,5 ms |
| 500-Zeilen-Tabelle Median | 142,8 ms | **35,5 ms** | 72,8 ms |
| Sternenhimmel Ø fps | 56,5 | **56,7** | 36,3 |
| Installer | 121,5 MB | **1,21 MB** | – |
| Entpackt | 375,3 MB | 3,29 MB + WebView2 | 15,70 MB |
| Sauberer Build | **25,8 s** | 113,8 s | 103,0 s |
| Embed-/Website-Vorschau | ja | ja (WebView2) | nein (ohne Zusatzcrate) |
| Barrierefreiheit | ARIA/DOM | ARIA/WebView2 (Tauri-Issue #207 offen) | AccessKit vorhanden, nicht umgesetzt |
| Framework-Reife | hoch (45.8.2) | hoch (2.13.1) | Pre-1.0 (0.3.0) |
| Matrix-Punkte (max. 100) | **76,6** | 73,6 | 53,2 |

Details, Eignungsmatrix und Quellen:
[TECHNOLOGIEVERGLEICH](../docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md) ·
[ENTSCHEIDUNGSMATRIX](../docs/FHCC-5.0-ENTSCHEIDUNGSMATRIX.md) ·
[PROJECT-PHOENIX](../research/PROJECT-PHOENIX.md) ·
[SOURCES](../research/SOURCES.md).
Kurzfazit der Recherche: Discord Phoenix (Rust + GPUI, Nitro-Early-Access seit
10.12.2026) belegt die Machbarkeit einer nativen Rust-Oberfläche, ist aber kein
Nachweis für FHCC-Anforderungen wie Embed-/Website-Vorschau, komplexe Editoren
und Barrierefreiheit; offizielle Phoenix-Leistungszahlen sind nicht
veröffentlicht.

## 7. Gemessene Leistungswerte

Alle Werte Release-Builds, einheitlicher Harness (`scripts/benchmarks.mjs`),
MINISFORUM UM890 Pro (Ryzen 9 PRO 8945HS, 64 GB, Radeon 780M, Windows 11 Pro
Build 26300, 2560×1440, 100 %/DPI 96). Produktive FHCC-App, Ollama und
Discord-Client liefen weiter (Störfaktor, nicht gestoppt).

**Start (je n = 10 warm, 10 kalt; Wanduhr bis sichtbar/bedienbar):**

| | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Warm Median / Mittel / Min / Max / P95 | 299,7 / 337,4 / 297,2 / 646,9 / 646,9 ms | 642,1 / 633,2 / 596,5 / 657,1 / 657,1 ms | 219,6 / 217,2 / 186,9 / 234,3 / 234,3 ms |
| Kalt Median / Mittel / Min / Max / P95 | 579,1 / 543,7 / 453,8 / 627,9 / 627,9 ms | 648,8 / 654,1 / 638,6 / 676,1 / 676,1 ms | 232,4 / 220,3 / 173,4 / 264,2 / 264,2 ms |
| Intern (App-Uhr) warm / kalt Median | 246,3 / 530,9 ms | 617,0 / 632,0 ms | 199,1 / 210,6 ms |

**Ressourcen (Prozessbaum, 6-s-Fenster):** siehe Tabelle in Punkt 6 und
Rohwerte in `reports/benchmarks.json` (`resources.idle`, `idleNoAnim`,
`table`, `benchLoad`; Privat-Bytes, Min/Max, Zeitreihen). GPU unter Last:
für alle drei `null` (nicht messbar, da Prozess vor GPU-Sample endet).

**Bedienung (Median / P95, falls verfügbar):**

| Aktion | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Modulwechsel (n=100) | 35,5 / 180,3 ms | 35,3 / 36,3 ms | 72,5 / 80,4 ms |
| Theme-Wechsel (n=50) | 35,4 / 36,5 ms | 35,3 / 36,3 ms | 73,4 / 85,9 ms |
| Akzentwechsel (n=25) | 35,1 ms | 35,1 ms | 74,4 ms |
| Suche (n=25) | 34,3 ms | 35,4 ms | 72,7 ms |
| Dialog (n=50) | 35,4 ms | 34,7 ms | 73,6 ms |
| Toast (n=25) | 35,3 ms | 35,2 ms | 73,5 ms |
| 500-Zeilen-Tabelle (n=10) | 142,8 / 175,6 ms | 35,5 / 36,4 ms | 72,8 / 77,0 ms |
| Sternenhimmel (5 s) | 56,5 fps, Frame-P95 18,2 ms | 56,7 fps, 18,2 ms | 36,3 fps, 80,9 ms |

**Stabilität:** Soak mit 200 Modulwechseln, 100 Theme-Wechseln, 100 Dialogen
in allen drei Prototypen: **0 Fehler, 0 Abstürze**. Speicherentwicklung über
die Lastmessung: Electron 660 MB, Tauri 503 MB, GPUI 59 MB Arbeitsfenster
(kein Leck-Test über Stunden; Grenze dokumentiert).

**Build und Artefakte:** Electron 25,8 s / 121,5 MB Installer / 375,3 MB
entpackt / 250,9 MB EXE; Tauri 113,8 s / 1,21 MB Installer / 3,29 MB EXE;
GPUI 103,0 s / kein Installer / 15,70 MB EXE. Methoden und Grenzen:
Abschnitt 5 der [TESTSTRATEGIE](../docs/FHCC-5.0-TESTSTRATEGIE.md).

## 8. Technische Vor- und Nachteile

- **Electron:** + höchste Code-Kompatibilität, kürzester Build, schnellster
  Warmstart unter den Web-Optionen, volle Editor-/Web-/A11y-Fähigkeit, reif;
  − größtes Paket, höchster RAM unter Last, Chromium/Node-Angriffsfläche,
  hohe Leerlauf-CPU bei Animation (31,7 %), Altlasten-Risiko.
- **Tauri 2:** + kleinstes Paket (1,21 MB), Capability-Sicherheit, Rust-Host,
  Web-UI bleibt, schnellste Interaktionen/Tabelle, WebView2-Vorschauen;
  − höchster Leerlauf-RAM (390,7 MB, 7 Prozesse), langsamer Start (642 ms),
  WebView2-Abhängigkeit, zwei Sprachen/Toolchains, Build 113,8 s.
- **Rust + GPUI:** + klar niedrigster RAM/CPU, schnellster und gleichmäßigster
  Start, ein Prozess, native GPU-Oberfläche; − 36 fps / 73 ms Aktionen, kein
  Webview (Embed/Website Studio fehlen), keine Bilder/Emojis, keine
  A11y-Annotationen, kein Installer/Tray, Pre-1.0-API, hoher Eigenaufwand.

**Empfehlung der Matrix:** Tauri 2 als beste Gesamtabwägung aus funktionaler
Eignung, gemessener Interaktionsleistung, Paketgröße, Sicherheit und
Langfristzielen; Electron als Rückfalloption bei Priorität auf geringstes
Risiko/kürzeste Umsetzung (Matrix-Punkte 76,6 vs. 73,6 – knapp, in
Sensitivitätsanalyse S3 dreht sich die Reihenfolge); GPUI für Phase 03 nicht
empfohlen. **Die Entscheidung trifft der Owner.**

## 9. Architekturvorschlag

[ARCHITEKTURVORSCHLAG](../docs/FHCC-5.0-ARCHITEKTURVORSCHLAG.md): klare
Trennung in fünf Schichten –

1. **Desktop-Client:** UI, Navigation, Dialoge, Themes, Animationen,
   Fensterverwaltung, Tray, Tastatur, Barrierefreiheit, eigener Update-Kanal;
   kein direkter SQLite-/Discord-Zugriff.
2. **FHCC Engine:** bestehender Node-Bot-Dienst mit Gateway, 33 Modulen,
   Verify V5, Rollen/Booster, Economy, VIP, Hintergrundjobs; Einzelinstanz per
   Lockfile + Mutex, Health-Endpunkt, Graceful Shutdown, optional als Dienst.
3. **Halo AI:** bestehendes lokales Ollama, Gesprächsführung, Wissensquellen,
   Testlabor; nur über die Engine erreichbar, keine Discord-Aktionen ohne
   Bestätigung.
4. **Data Layer:** 9 SQLite-DBs + JSON-Stores, Schema-Versionierung
   (`PRAGMA user_version`), zentrale Migrations-/Backup-/Restore-Logik mit
   Journal und Rückrollpunkt.
5. **Security Layer:** OAuth2/Dashboard-Login und lokale API mit
   Capability-Token (256 Bit, DPAPI-geschützt), Origin/`Sec-Fetch-Site`-Prüfung,
   strikte CSP für Webinhalte, zentrale Berechtigungsprüfung in der Engine,
   Audit-Log, getrennte signierte Update-Kanäle.

Lebenszyklusregeln: Client-Absturz/-Schließen beendet den Bot nicht;
Engine-Absturz zeigt Fehlerzustand und Neustartoption; Doppelstart der Engine
wird abgewiesen; UI-Update löst keine Discord-Aktionen aus; kein
Backend-Neubau allein wegen des Desktop-Wechsels. Schnittstellenvertrag
(Vorschlag): `http://127.0.0.1:<port>/api/v1/...`, JSON, Bearer-Token,
einheitliches Fehlerformat, SSE-Ereignisstrom, Idempotency-Key.

## 10. Migrationsrisiken

[MIGRATIONSRISIKEN](../docs/FHCC-5.0-MIGRATIONSRISIKEN.md): 22 Risiken
(R-01…R-22) mit Eintritt, Auswirkung, Frühwarnung, Gegenmaßnahme und Phase.
Die kritischsten:

- **R-01 Funktionslücke** (mittel/kritisch): 33 Module + Sicherheitskorrekturen
  müssen vollständig erhalten bleiben → Funktionsmatrix als Prüfliste,
  Modulabnahme durch Owner.
- **R-02/R-03 Datenverlust/Schema-Drift** (mittel–hoch/kritisch–hoch):
  9 SQLite-DBs, viele JSON-Stores, keine durchgängige Versionierung →
  kopierende Migration mit Vorher-Snapshot, Schema-Versionierung, Rückrollplan.
- **R-05/R-06 Prozesskopplung:** Doppelstart oder UI-Absturz reißt Bot mit →
  getrennte Prozesse, Lockfile/Mutex, Health, Tests.
- **R-07 Inoffizielle Discord-Funktionen:** ToS-/Sperrrisiko → keine neuen
  Verfahren, Kapselung, Owner-Entscheidung O-06.
- **R-08 GPUI-Reife** (hoch/hoch), **R-09 WebView2**, **R-10 native Module**
  (`better-sqlite3` bleibt im Node-Dienst), **R-11 Electron-Altlasten**,
  **R-12 Berechtigungslücken**, **R-13 Testkontinuität** (98 Vitest-Dateien,
  keine Abschwächung), **R-14 Update-Kopplung**, **R-15 Backup/Restore**,
  **R-20 Secrets im Public-Repo**, **R-22 Aufwand GPUI**.

## 11. Sicherheitsprüfung

- **Scanner:** `scripts/secret-scan.mjs` mit eigenen Regeln (Discord-Bot-Token,
  Client-Secret, generische Zugangsdaten, PEM-Schlüssel, JWT, DPAPI-Blobs,
  verbotene Dateiendungen/-pfade, unerwartete Binärdateien, Pfade in
  Commit-Nachrichten) **plus Gitleaks 8.30.1** (offizielle Regeln + eigene
  Regeln in `.gitleaks.toml`), geprüft für Arbeitsbaum, Historie, gestagte
  Dateien, Artefakte und Screenshots. Allowlist nur für ausdrücklich
  synthetische Platzhalter und dokumentierte Icons/Screenshots.
- **Ergebnis:** Arbeitsbaum sauber (157 Dateien, 0 Treffer), Historie sauber
  (9 Commits, 157 jemals hinzugefügte Pfade, 0 Treffer); Gitleaks 8.30.1 mit
  offiziellen und eigenen Regeln ohne Treffer (lokal und im CI-Job
  „Secret-Scan“).
- **Hooks:** `.githooks/pre-commit` und `.githooks/pre-push` blockieren bei
  Treffer; `scripts/install-hooks.mjs` aktiviert sie.
- **CI:** `.github/workflows/ci.yml` (Gitleaks-Action + eigene Regeln + eigene
  Gitleaks-Arbeitsbaumprüfung, Syntax, JSON, Lint, Doku, Tests,
  Prototyp-Parität) mit `contents: read` (Secret-Job zusätzlich
  `pull-requests: read`), keine Secrets, keine Veröffentlichung; separates
  `prototype-builds.yml` für Build-Prüfungen (Electron, Tauri, GPUI auf
  `windows-latest`, ohne Veröffentlichung).
- **CI-Ergebnisse:** Der erste manuell ausgelöste CI-Lauf auf `556d913`
  **schlug fehl**: `prototypes/electron/app/data.sha256` fehlte im Repository,
  weil `.gitignore` die Regel `*.sha256` enthielt. Korrektur: Ausnahme
  `!prototypes/electron/app/data.sha256` in `.gitignore`, Datei versioniert,
  Commit `6406d26` (Branch `fix/ci-electron-data-sha256`), Merge nach `develop`
  (`ba44b61`) und `main` (`085bb51`). Danach: CI auf `085bb51` **grün**
  (Secret-Scan-Job und Checks-Job), Prototype Release Builds auf `085bb51`
  **grün** für Electron, Tauri und GPUI. Die Runs wurden per
  `workflow_dispatch` ausgelöst, weil Push-Ereignisse in diesem Repository
  keine Läufe erzeugt haben (siehe Grenzen).
- **Inhalte:** keine Tokens, `.env`, Datenbanken, Backups, Mitgliederdaten,
  Protokolle oder Systempfade im Repository; alle Protokolldaten synthetisch;
  kein Quellcode der Altversion kopiert; Screenshots nur mit synthetischen
  Daten und ohne private Pfade. Keine Zugangsdaten in Issues/Actions.
- **Grenzen:** Gitleaks-Historie vor dem ersten Commit leer (kein Fehler);
  lokaler Gitleaks liegt nur temporär unter `%TEMP%` und wird nach Abschluss
  entfernt; die CI-Workflows sind auf GitHub aktiv, werden aber derzeit nur
  per `workflow_dispatch` gestartet (Push-Ereignisse lösten keine Läufe aus;
  Ursache nicht abschließend geklärt, siehe Punkt 15).

## 12. Offene Owner-Entscheidungen

[OFFENE-PUNKTE](../docs/FHCC-5.0-OFFENE-PUNKTE.md):
O-01 Desktop-Technologie (Electron / Tauri 2 / GPUI) · O-02 Frontend-Framework
(bei Web) · O-03 Architektur (getrennte Prozesse, API) · O-04 Designsystem,
Themes, Farben, Animationen, Navigation · O-05 Module und Funktionsänderungen
(je Modul) · O-06 Verbleib der inoffiziellen Discord-Funktionen · O-07
Engine-Betriebsart (manuell/Autostart/Dienst) · O-08 Datenpfad · O-09
Updates/Signatur · O-10 neue Abhängigkeiten mit wesentlicher Auswirkung ·
O-11 Lizenz (noch keine gewählt, `UNLICENSED`) · O-12 produktive Installation/
Migration/Release · O-13 Zielplattformen (Windows 10/ARM/Mehrbenutzer).

## 13. Bekannte Fehler und Einschränkungen

- **GPUI:** kein Webview → Embed-Studio- und Website-Studio-Vorschau fehlen;
  keine Bild-/Emoji-Darstellung; keine AccessKit-Rollen/Namen; Fokusfalle im
  Dialog unvollständig; kein Installer/Updater/Tray; 36,3 fps (Frame-P95
  80,9 ms); Aktionen ~73 ms (Frame-Callback); Rust ≥ 1.100 nötig (1.99.1
  scheiterte); IME/Zwischenablage nicht praktisch geprüft; kein
  Sicherheitsmodell-Dokument gefunden.
- **Tauri:** Mitgliedertabelle bei 1365×768 und 940×740 mit horizontalem
  Scrollbereich (Status-Spalte angeschnitten, erreichbar); höchster
  Leerlauf-RAM (390,7 MB, 7 Prozesse, 172,9 MB GPU); Start 642 ms; Kaltstart
  kaum schneller als Warmstart; WebView2-Abhängigkeit; kein Tray/Dialog-Plugin
  im Prototyp; Barrierefreiheit nur über WebView2/ARIA.
- **Electron:** Modulwechsel-P95-Ausreißer 180,3 ms (Median 35,5 ms);
  Tabellenaufbau 142,8 ms; Leerlauf-CPU 31,7 % mit Animation; größtes Paket;
  im Bestand CSP deaktiviert (Altlast).
- **Messungen:** Kaltstart ohne geleerten Windows-Dateicache; GPU unter Last
  `null`; GPU-Werte mit einem Sample; Interaktionswerte an 60-Hz-Grenze;
  laufende produktive FHCC/Ollama/Discord als Störfaktoren; kein Soak über
  Stunden; keine echten Discord-Integrationstests; keine nativen DPI-,
  Multi-Monitor-, Tray-, Snap-, Drag-and-drop-, Dateidialog- oder
  Screenreader-Tests.
- **Doku/Quellen:** Discord-Support-Artikel, CTO-X-Post und YouTube-Video waren
  aus der Kommandozeile nicht vollständig abrufbar (Cloudflare/Anmeldeschranke);
  als solche gekennzeichnet. Zwei Changelog-Dateien und zwei
  Diagnose-Einstiege im Bestand (TD-17/TD-18) sind Altlasten, nicht behoben.

## 14. Nicht durchführbare Prüfungen

Tests des Altprojekts ausführen (Produktivschutz) · echte
Discord-Integrationstests (kein Testserver/Tokens) · Installer-Installation auf
sauberem System · Signaturprüfung (unsigniert) · Windows-10-/ARM-/
Mehrbenutzerprüfung · native DPI-Umstellung · GPU-Auslastung unter Last ·
Screenreader-Prüfung · Tray/Multi-Monitor/Snap/Drag-and-drop/Dateidialoge/
Zwischenablage (in Prototypen nicht umgesetzt bzw. nicht getestet) ·
Volltextabruf der Cloudflare-/X-Quellen · längerer Soak über Stunden.
Details und Begründungen: [OFFENE-PUNKTE](../docs/FHCC-5.0-OFFENE-PUNKTE.md)
Abschnitt 3.

## 15. Bestätigung, dass das produktive System unverändert geblieben ist

- **Bestandsprojekt `Discord Bot`:** nur lesend analysiert. Die beim Start
  vorhandenen Änderungen/Untracked-Dateien wurden nicht angefasst; drei
  versehentlich berührte Pfade (`.gitignore`, `scripts/generate-shared-data.mjs`,
  `prototypes/`) wurden in den Ausgangszustand zurückgeführt und per
  `git status --porcelain` für diese Pfade als leer bestätigt. Kein Commit, kein
  Push, kein Branch-Wechsel im Altprojekt (`main` unverändert). Keine Datei im
  Altprojekt geändert, kein Backup gelöscht.
- **Produktive Dienste:** `FHCC.exe` (7 Prozesse), `DiscordBotClient.exe`
  (7 Prozesse) und Ollama liefen durchgehend und wurden nicht gestoppt,
  neu gestartet oder umkonfiguriert. Keine Discord-Aktionen, keine
  Rollen-/Economy-/Booster-/Verify-/Halo-Änderungen, keine Datenbank- oder
  Credential-Änderungen, keine zweite produktive Bot-Instanz gestartet.
- **System:** keine systemweiten Installationen, keine Energie-, DPI- oder
  Registry-Änderungen. Rust wurde per `rustup update stable` im Benutzerprofil
  aktualisiert (1.99.1 → 1.100.1, durch den GPUI-Prototyp-Agenten); Node- und
  npm-Pakete liegen nur im neuen Repository.
- **Speicherbelegung vorher/nachher:** vor Beginn (BESTANDSANALYSE §3):
  63.267 MB RAM gesamt, 42.899 MB frei, C: 755 GB frei. Nach den Messungen:
  42.311 MB RAM frei, C: 202,4 GB belegt / 750,4 GB frei. Nach der
  Temp-Bereinigung: 42.285 MB RAM frei (Schwankung durch den laufenden
  Produktivbetrieb), C: 202,3 GB belegt / 750,4 GB frei. Die verbleibende
  Differenz (~4,6 GB Datenträger) sind lokale Build-Ausgaben der Prototypen
  (`target/` Tauri/GPUI, `node_modules/`, Electron-`dist/`) und temporäre
  Werkzeuge; das Repository selbst enthält keine Build-Ausgaben. Entfernt
  wurden `%TEMP%/fhcc5-electron-test`, `fhcc5-official-bench`,
  `fhcc5-official-shots`, `%LOCALAPPDATA%/de.fallenheaven.fhcc5.prototype.tauri`
  und die verkleinerten Vorschaubilder; die kleinen Hilfsordner
  `%TEMP%/fhcc5-work` (GitHub-API-Hilfsskript, Protokolle) und
  `%TEMP%/fhcc5-tools` (Gitleaks) werden direkt nach der letzten Prüfung
  gelöscht. Fremde Temp-Ordner (`fhcc-advanced-discord-*`,
  `fhcc-birthdays-*`, `FHCC-Updates`) wurden nicht angefasst; eigene
  Testprozesse wurden über die jeweilige Prozess-ID beendet.
- **Unabhängige Abschlussprüfung:** Ein unabhängiger Audit-Agent prüfte den
  Stand `085bb51` (Spec, Design, Korrektheit, Qualität) und änderte nichts.
  Belegte Befunde wurden korrigiert: Statusangaben in der
  Eignungstabelle (§4 Technologievergleich: Embed-/Website-Studio und
  Ressourcen-Picker sind „technisch möglich, nicht im Prototyp umgesetzt“),
  Klassifizierung B = 19 (statt 16) in Funktionsmatrix, Bestandsanalyse und
  Bericht, GPU-/Frametime-/Manifest-Angaben, Tippfehler, fehlende
  GPUI-Klickeinschränkung, veralteter Berichtsstatus. Die Matrix wurde vom
  Audit exakt nachgerechnet (76,6 / 73,6 / 53,2; Gewichtung 100; S1–S3 und
  Vorteilssummen korrekt). Alle Korrekturen stehen auf `fix/audit-findings`
  und sind nach `develop` und `main` gemergt; danach `npm run verify` grün und
  CI auf dem finalen `main`-Stand erneut grün.
- **GitHub-Abschlussprüfung:** Repository öffentlich, Beschreibung korrekt,
  12 Milestones, 7 Branches (`main`, `develop`, `research/project-phoenix`,
  `feature/prototype-parity`, `release/phase-01-02`,
  `fix/ci-electron-data-sha256`, `fix/audit-findings`), Commits mit
  Präfix-Regeln, Secret-Scan der Historie sauber, CI-Lauf auf dem finalen
  `main`-Stand grün, Prototype Release Builds (Electron, Tauri, GPUI) grün.
  **Einschränkung:** Push-Ereignisse erzeugten keine Workflow-Läufe; alle
  Läufe wurden per `workflow_dispatch` gestartet (Workflows sind aktiv,
  Ursache nicht abschließend geklärt). Der finale Commit-Hash ist der
  `main`-HEAD auf GitHub (letzter Merge-Commit); er wird in der
  Abschlussnachricht an den Owner genannt.
- **Altprojekt:** Branch `main`; die drei vom Projekt berührten Pfade
  (`.gitignore`, `scripts/generate-shared-data.mjs`, `prototypes`) sind
  unverändert. Die vor Beginn vorhandenen Änderungen (123 geänderte Dateien
  bei der Bestandsanalyse, 125 geänderte und 288 unversionierte Dateien bei
  Abschluss durch den laufenden Produktivbetrieb) wurden nicht angefasst;
  ein dateiweiser Vergleich gegen eine Start-Baseline war nicht möglich.

**Abschlussgrenze:** Phase 01 und 02 sind damit beendet. Es wird gestoppt. Die
Technologieentscheidung trifft ausschließlich der Owner. Phase 03 beginnt erst
nach ausdrücklicher Freigabe.
