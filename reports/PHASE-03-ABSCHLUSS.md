# FHCC 5.0 – Phase-03-Abschlussbericht

Stand: 19.12.2026 · Technische Vorschau `0.3.0` · Branch `feature/phase-03-foundation`
· **in `main` gemergt** (Merge-Commit `1e1a1d5`, siehe „Merge-Abschluss“ am Ende)

**Grenze:** Phase 03 ist technisch abgeschlossen und endet hier. Es wurde
**keine** Phase 04 begonnen, **kein** endgültiges Design festgelegt, **keine**
fachliche Modulimplementierung und **keine** produktive Bot-Integration
erstellt, **keine** Daten migriert, **keine** produktive Installation
durchgeführt und **kein** Release veröffentlicht. Die produktive
FHCC-4.2-Installation blieb unverändert. Die unabhängige Prüfung ist
durchgeführt und ihre Befunde sind umgesetzt (Abschnitt 17); die
Owner-Freigabe für den Merge von PR #1 nach Prüfung und die folgende
Entwurfsphase liegt vor. Die Abnahme des Designs bleibt offen.

Die Nachweise sind auf GitHub im Branch `feature/phase-03-foundation` und in
Pull Request #1 abgelegt. Alle Nachweise verwenden ausschließlich synthetische
Daten und isolierte Testverzeichnisse.

## 1. Repository-URL

<https://github.com/fallenangelsys/FHCC-5.0> (öffentlich, historischer
Ausgangspunkt von PR #1 auf `main` bei `e7ace85`).

## 2. Entwicklungsbranch

`feature/phase-03-foundation` (von `develop`/`main` abgezweigt), Pull Request
**#1** gegen `main`. Die bisherigen Phase-01/02-Nachweise auf `main` sind
erhalten und wurden nicht verändert.

## 3. Commit-Hash

Branch `feature/phase-03-foundation` (Basis `main`: `e7ace85`). Commits in
Reihenfolge:

| Commit | Inhalt |
| --- | --- |
| `019b5b0` | Phase-03-Fundament: Tauri-Client, Test-Engine, Pakete, Praxis-Harness, IPC-/Prozesstests |
| `2c85e27` | CI: Doku-Prüfung und Windows-Build/Test |
| `0e13d79` | 15 Architekturdokumente, 12 ADRs, Bericht, Nachweise, 32 Screenshots, README/CHANGELOG/Plan/Matrix |
| `9e28cec` | CI: Gitleaks-Download gegen transiente Timeouts gehärtet (Retry/Zeitlimits) |
| `4254691` | Test: Warten auf Übersicht in `App.test.tsx` (Race auf Ubuntu behoben, Issue #9) |
| `e223021` | Audit-Korrekturen: Fehlercode-Katalog, Rust-Warnungen/toter Code, Harness-Prozessfilter (Abschnitt 17) |
| _(Doku-Commit)_ | Abschlussbericht, synchronisierte Dokumente und finale Nachweise (dieser Commit; Hash im GitHub-Verlauf und in Pull Request #1) |

Die **finale Branchspitze** ist der letzte Doku-Commit, der diesen Bericht
enthält. Der Hash steht im GitHub-Verlauf, in Pull Request #1 und in der
Abschlussmeldung; ein Commit kann seinen eigenen Hash nicht enthalten.

## 4. Architekturübersicht

Verbindliche Technologiewahl des Owners: **Tauri 2 + Rust** (Desktop-Client),
**React + TypeScript** (Frontend), **Node.js/Discord.js** (Engine-Grundlage),
**SQLite**, **Ollama/Halo unverändert**, **Git/GitHub**. Electron ist nicht
mehr Grundlage.

Sieben Schichten mit klarer Verantwortung ([FHCC-5.0-ARCHITEKTUR.md](../docs/architecture/FHCC-5.0-ARCHITEKTUR.md),
mit Mermaid-Fluss- und Sequenzdiagramm):

| Schicht | Inhalt in Phase 03 |
| --- | --- |
| A – Desktop-Client | `fhcc5-desktop.exe` (Tauri 2, Rust): Fenster, Tray, Fensterzustand, Engine-Client, DPAPI-Grundfunktion, gehärtete Capability/CSP/Navigation |
| B – Frontend | React 19 + TypeScript strict, HashRouter, Seiten Dashboard/Module/Detail/Diagnose/Einstellungen/Über, zentrale Engine-Statusquelle |
| C – FHCC Engine | synthetische Test-Engine (Node.js 24, nur `--test-mode`), keine Discord-Verbindung |
| D – Halo AI | unverändert, nicht eingebunden |
| E – Data Layer | SQLite-Nachweis (`better-sqlite3`), versionierte Konfiguration (atomar, `.bak`), JSONL-Logs, `engine.json` |
| F – Security Layer | Loopback-Token, Request-IDs, Protokollversion, Rust-Allowlists, CSP, Capability `core:default`, Secret-Scan |
| G – Diagnostics Layer | Statusmodell, strukturierte Fehler, `/api/v1/diagnostics`, rotierende redigierte Logs |

Kommunikationsweg: Frontend → Tauri-Kommandos (16 Allowlist-Kommandos, kein
Shell-/Datei-/SQL-Zugriff) → Rust-`EngineClient` (liest `engine.json` pro
Anfrage neu, prüft Schema/Protokoll/Testmodus) → authentifiziertes
Loopback-HTTP an die Engine. Der Token verlässt die native Schicht nie; das
Frontend spricht nie direkt mit der Engine.

Repository: npm-Workspaces-Monorepo mit `apps/{desktop,engine}` und
`packages/{shared,contracts,configuration,diagnostics}`; Abhängigkeiten streng
azyklisch (ADR-0004).

## 5. Umgesetzte Komponenten

| Komponente | Ort | Inhalt |
| --- | --- | --- |
| Desktop-Client | `apps/desktop/src-tauri/src/{main,lib,engine_client,window_state,dpapi,error}.rs` | Start mit Fehlerbehandlung, Fenster/Tray, Schließen in Tray, App-Beenden ≠ Engine-Stopp, Fensterzustand mit Rahmenkompensation, 16 Kommandos, Navigations-Allowlist |
| Frontend | `apps/desktop/src/{api,state,components,pages}` | API-Brücke mit Zod, `EngineProvider` (2-s-Poll, Backoff ×1,5 bis max. 10 s, Generationszähler), `useResource` mit Stale-Schutz, Entwurf vs. bestätigte Konfiguration, Fehlergrenze, Tastaturgrundlage |
| Test-Engine | `apps/engine/src/{main,args,http-server,state-file,instance-lock,test-engine,sqlite-check}.ts`; Konfigurationsspeicher `packages/configuration/`, Logger `packages/diagnostics/src/logger.ts` | Testmodus-Zwang (Exit 2), Einzelinstanz-Lock (Exit 3), Crash-Simulation (Exit 70), sauberer Shutdown (Exit 0), 8 Routen unter `/api/v1`, Idempotenz, Größenlimits |
| Verträge | `packages/contracts/src/` | `PROTOCOL_VERSION=1`, 8 Endpunkte, Zod-Schemas (`.strict()`), Fehlercodes, 33er-Modulregistry |
| Konfiguration | `packages/configuration/src/` | Schema v1, Defaults, Validierung, Revision/`expectedRevision` (409), atomare Speicherung, `.bak`, nie automatisches Überschreiben beschädigter Stände |
| Diagnose | `packages/diagnostics/src/` | Statusableitung (unbekannt ≠ 0/aktiv), Fehlertexte, Redaktion, rotierender JSONL-Logger |
| Praxis-Harness | `scripts/phase03-practical.mjs`, `phase03-window.ps1`, `phase03-samples.ps1` | startet Release-EXE und echte Engine in isoliertem Temp-Verzeichnis, 32 Screenshots, Szenarien A–J, Fenster-/Tray-Prüfungen, RAM/CPU-Messungen, Bereinigung |
| Dokumentation | `docs/architecture/*.md` (15), `reports/PHASE-02-NACHKORREKTUR.md`, dieser Bericht | Architektur, ADR-0001..0012, Diagramme, Teststrategie, Migrationsplan |

## 6. Geänderte Dateien

Vollständige dateigenaue Liste: Pull Request #1 bzw.
`git diff --stat main...feature/phase-03-foundation`. Gruppen:

- **Neu:** `apps/desktop/**`, `apps/engine/**`, `packages/**`,
  `docs/architecture/**` (15 Dateien), `tests/phase03/engine-process.test.mjs`,
  `scripts/phase03-*.{mjs,ps1}`, `tsconfig.base.json`, `vitest.config.ts`,
  `reports/phase-03/*.json`, `reports/screenshots/phase03-desktop/*.png`
  (32), dieser Bericht.
- **Geändert:** `package.json`, `package-lock.json`,
  `.github/workflows/ci.yml`, `README.md`, `CHANGELOG.md`,
  `docs/FHCC-5.0-ENTWICKLUNGSPLAN.md`, `docs/FHCC-5.0-FUNKTIONSMATRIX.md`,
  `scripts/check-docs.mjs`, `scripts/screenshots.mjs`,
  `reports/PHASE-02-NACHKORREKTUR.md` (in den Phase-03-Commits),
  `docs/architecture/TEST-STRATEGY.md` (Testanzahl).
- **Nicht committet (lokal, per `.gitignore` ausgeschlossen):**
  `node_modules/`, `dist/`, `target/`, `*.tsbuildinfo`, Release-EXE
  `apps/desktop/src-tauri/target/release/fhcc5-desktop.exe`. Keine großen
  Build-Dateien im Repository (Prüfung in `check-docs`).

## 7. Ergebnisse der Phase-02-Nachkorrektur

Alle acht Befunde P02-F01 bis P02-F08 sind umgesetzt und in
[PHASE-02-NACHKORREKTUR.md](PHASE-02-NACHKORREKTUR.md) belegt:

| Befund | Ergebnis |
| --- | --- |
| P02-F01 Statistik | Echte Median-/Mittel-/Min-/Max-/P95-Werte aus Rohwerten; fehlende Werte `null` mit Status; CSV-Spalten korrekt; Rohdaten bytegleich |
| P02-F02 GPU unter Last | Lastpfad mit `-IncludeGpu`; vier Zustände (`not_measured`, `not_measurable`, `measurement_failed`, `available`); Nachmessung: Electron 101,54 MB / 7,54 %, Tauri 409,34 MB / 20,82 %, GPUI 33,98 MB / 1,06 % |
| P02-F03 CPU | Zusätzlich normierte Gesamt-CPU (`cpuPercentTotal`) je Probe/Statistik/CSV; Werte je Kern erhalten; 16 logische Prozessoren |
| P02-F04 GPUI-Tabelle | Virtualisierungsunterschied dokumentiert, Vergleichsgrenzen in TECHVERGLEICH/Matrix |
| P02-F05 Tabellenüberlauf | Tauri-Prototyp korrigiert, 15 Tauri-Screenshots neu erzeugt, visuell geprüft, Manifest 45 Einträge |
| P02-F06 Aggregation | Alle gültigen Wiederholungen berücksichtigt; Median der Laufwerte/P95 als Maximum dokumentiert |
| P02-F07 Größenvergleich | Installer, ausgelieferte Dateien, installierte Größe, System-Runtime und spätere Engine-Größe getrennt; keine Behauptung zur Gesamtgröße |
| P02-F08 GitHub Actions | Ursache: Repository-Ereigniszustellung an Actions-Dispatcher; Neu-Registrierung über Actions-Berechtigung; automatische Push-/PR-Läufe entstanden (u. a. CI 50404836638, CI-PR 50404843020, Prototype-PR 50404842990); CI für Phase 03 erweitert |

Die Phase-03-CI-Läufe sind in Abschnitt 13 aufgeführt.

## 8. Auswahl des IPC-Verfahrens und Begründung

**Gewählt:** authentifiziertes **Loopback-HTTP** an `127.0.0.1:<zufälliger
Port>` mit pro Start neuem 32-Byte-Bearer-Token (base64url), Request-ID
(`x-fhcc-request-id`, 8–64 Zeichen), Protokollversion
(`x-fhcc-protocol-version: 1`) und versionierten JSON-Envelopes
(`{requestId, protocolVersion, data|error}`). Der **Windows-Named-Pipe** wird
ausschließlich als benutzergebundener **Einzelinstanz-Lock** der Engine
verwendet. Das Frontend sieht nur Tauri-Kommandos; der Rust-Client ist die
einzige Stelle mit Port und Token. Details:
[IPC-API-CONTRACTS.md](../docs/architecture/IPC-API-CONTRACTS.md),
ADR-0002.

**Begründung:** Request/Response mit Authentifizierung, typisierten Verträgen,
Timeouts, Größenlimits, Idempotenz und guter Testbarkeit (Fake-Server, echte
Node-Engine, Rust-Integrationstest) ist vollständig und transparent abbildbar;
keine Plattformabhängigkeit im Datenweg; der Token bleibt nativ. WebSocket
(bidirektional, aber ohne Vorteil in Phase 03), stdio-Pipes (koppeln den
Engine-Lebenszyklus an die UI) und gRPC/COM/Shared Memory (unverhältnismäßig)
wurden verworfen. Schutz: Bindung nur `127.0.0.1`, `Host` exakt
`127.0.0.1:<port>`, `Origin`/`Sec-Fetch-Site` verboten (403), Token-Pflicht
(401), Protokollversion (426), 64-KiB-Anfrage-/512-KiB-Antwort-/8-KiB-
Konfigurationslimit, Idempotenz-Fingerabdruck 10 Minuten.

## 9. Gewähltes Prozessmodell und Begründung

**Gewählt:** eigener **Benutzerprozess** für die Engine (Node.js), vollständig
getrennt von der Tauri-Oberfläche. Kein Windows-Dienst, kein Autostart, keine
Registrierung, kein Start/Stopp der Engine durch die Oberfläche. Die
Tauri-App startet nie eine Engine; die Test-Engine startet nur mit
`--test-mode --data-dir <isoliert>`.

| Aktion | Wirkung auf die Engine |
| --- | --- |
| Fenster schließen (Titelleisten-X oder `window_close`) | keine; Fenster wird in den Tray ausgeblendet, Fensterzustand gespeichert |
| Oberfläche beenden (`app_quit`/Tray) | keine; nur die Oberfläche endet |
| Engine stoppen (`engine_stop_test` mit `STOP_TEST_ENGINE`) | kontrollierter Shutdown: Exit 0, `engine.json` und Lock entfernt |

**Begründung:** Der Bot-Dienst soll unabhängig von der Oberfläche laufen und
einen UI-Absturz überleben; DPAPI-`CurrentUser` und `%LOCALAPPDATA%` bleiben
später direkt nutzbar; keine Adminrechte, keine Systemänderung. Ein
Windows-Dienst (Session 0/Dienstkonto) würde die Benutzerbindung der
Credentials brechen und Adminrechte verlangen; ein Kindprozess der UI oder ein
kombinierter Prozess würde die geforderte Isolierung verletzen. Details:
[PROCESS-LIFECYCLE.md](../docs/architecture/PROCESS-LIFECYCLE.md), ADR-0003.
Exit-Codes: 0 sauber, 2 ohne `--test-mode`/Argfehler, 3 bereits belegt
(Mehrfachstart), 70 simulierter Absturz (stale `engine.json` bleibt liegen).

## 10. Ergebnis der SQLite-Kompatibilitätsprüfung

**Bestanden: 8 von 8 Prüfungen** (`reports/phase-03/sqlite-compat.json`,
`npm run phase03:sqlite`). Umgebung: Node.js `v24.22.1` (Windows x64),
`better-sqlite3 13.0.2` (natives Modul, Prebuild für Node 24), **ohne
Electron** (`electronUsed: false`), isolierte synthetische Testdatenbanken im
Temp-Verzeichnis, danach gelöscht. Keine produktive Datenbank geöffnet oder
verändert; kein Wechsel der SQLite-Lösung (ADR-0007).

| Prüfung | Ergebnis |
| --- | --- |
| `open-read-write` (WAL) | bestanden |
| `transaction-commit` | bestanden |
| `transaction-rollback` | bestanden |
| `integrity-check` | bestanden (`ok`) |
| `backup` (Online-Backup, schreibgeschützt geprüft) | bestanden |
| `restore` | bestanden |
| `locked-database` (`SQLITE_BUSY` bei zweitem Schreiber) | bestanden |
| `corrupted-database` (Fehler statt gültiger Daten) | bestanden |

**Grenzen:** kleine synthetische Datenmengen, keine Mehrmonats-/Multi-Prozess-
Dauerlast; WAL/Backup werden in der späteren Engine-/Migrationsphase mit
realistischen Datenmengen erneut geprüft
([DATA-LAYER.md](../docs/architecture/DATA-LAYER.md)).

## 11. Credential-Architektur

- Bestehende FHCC-4.2-Lösung (DPAPI) nur lesend untersucht; keine produktiven
  Credentials exportiert, rotiert oder veröffentlicht.
- **DPAPI `CurrentUser`** über eine native Rust-Schicht (`dpapi.rs`,
  `CRYPTPROTECT_UI_FORBIDDEN`, App-Entropie) ist als Grundlage implementiert
  und mit **synthetischen** Geheimnissen getestet: Roundtrip,
  Tamper-Erkennung, Ablehnung fremder Blobs (3 Tests).
- Das **Frontend erhält niemals** Zugangsdaten, Tokens oder
  Entschlüsselungsfunktionen; Credential-Nutzung findet ausschließlich in der
  Engine im Benutzerkontext statt.
- Geplant: getrennte Ablage je Zweck, Versionierung/`keyId` für Rotation,
  Fehlerzustände „fehlt/beschädigt/nicht entschlüsselbar“ ohne Secret-Inhalt,
  spätere Migration mit synthetischen Tests und Owner-Freigabe.
- Grenze: DPAPI schützt nicht gegen Schadsoftware mit denselben
  Benutzerrechten. Details und offene Entscheidungen (ACL/Transport,
  Schlüsselrotation, Dienstkonto-Frage):
  [CREDENTIALS.md](../docs/architecture/CREDENTIALS.md), ADR-0008.

## 12. Sicherheitskonzept

- **Tauri-Härtung:** Capability nur für Fenster `main` mit `core:default`;
  keine Plugins für `fs`, `shell`, `http`, `dialog`, `opener`, `process`,
  `updater`; `withGlobalTauri: false`; strikte Produktions-CSP
  (`default-src 'self'`, `object-src 'none'`, `frame-src 'none'`, `connect-src
  'self' ipc: http://ipc.localhost`); Navigations-Allowlist (nur App-Origin und
  `about:blank`; externe/`file:`/`javascript:`-URLs blockiert, per Test).
- **IPC nach außen:** 16 explizit registrierte Kommandos; keine Shell-, Datei-,
  SQL- oder URL-Freiheit; Eingabevalidierung in Rust (Konfiguration ≤ 8 KiB,
  7er-Testereignis-Allowlist, Shutdown-Bestätigung) und im Frontend (Zod);
  `CmdError` enthält nie Token, Header oder vollständige Antwortkörper.
- **Engine-Schnittstelle:** nur `127.0.0.1`, Token-Pflicht, Host-/Origin-Prüfung,
  Request-ID-Pflicht, Idempotenz, Größenlimits, Protokollversion,
  Zustandsdatei-Prüfung (Schema, Tokenlänge, `testMode`, Protokollversion)
  **vor jedem Netzwerkaufruf**, kein Caching der Zustandsdatei.
- **Logs:** JSONL, rotierend, redigiert, nur Metadaten; keine Tokens.
- **Repository:** Secret-Scan (eigene Regeln + Gitleaks in CI), Binär-
  Allowlist, keine privaten Pfade/Benutzernamen/produktiven Daten; Report- und
  JSON-Prüfung in `check-docs`.
- **Website Studio (später):** nicht vertrauenswürdige Webinhalte kommen nie
  ins privilegierte WebView; Isolations-ADR folgt vor Umsetzung (Phase 06+).
- Details: [SECURITY.md](../docs/architecture/SECURITY.md), ADR-0010.

## 13. Tests und tatsächliche Ergebnisse

| Prüfung | Befehl | Ergebnis |
| --- | --- | --- |
| Syntax / JSON / Lint | `npm run check:syntax`, `check:json`, `lint` | bestanden (27 JS-Dateien, 39 JSON-Dateien, ESLint 0 Fehler / 4 Hinweise in bestehenden Prototyp-/Hilfsskripten) |
| Dokumentation | `npm run check:docs` | bestanden (50 Pflichtdateien, 42 Markdown-Dateien, 184 relative Links, 15 Architekturdokumente, 12 ADRs, 5 Mermaid-Diagramme, 23 Abschlussabschnitte, 32 Screenshots) |
| Repository-Tests | `npm test` | bestanden |
| Typprüfung | `npm run typecheck` (TypeScript strict) | bestanden |
| Vitest | `npm run test:unit` | **52 Tests bestanden** (Shared 4, Contracts 7, Diagnostics 6, Configuration 8, Engine 8, Desktop 19) |
| Rust | `npm run test:rust` | **20 Tests bestanden** |
| Prozess/IPC | `npm run test:process` | **5 Tests bestanden** gegen den echten Engine-Prozess `apps/engine/dist/main.js` |
| SQLite | `npm run phase03:sqlite` | **8 von 8 bestanden** |
| Secret-Scan | `npm run check:secrets -- --no-gitleaks` | bestanden (Gitleaks zusätzlich in der CI) |
| Praktische Windows-Prüfung | `node scripts/phase03-practical.mjs` | bestanden, `checks.completed: true`, `error: null` (Details Abschnitt 14) |

**Test der realen Einstiegspunkte (Schwerpunkt der Prüfung):**

- **Echter Tauri-Einstieg:** Das Praxis-Harness startet die gebaute
  Release-EXE `apps/desktop/src-tauri/target/release/fhcc5-desktop.exe`
  (Tauri 2, `--features custom-protocol`, eingebettetes Frontend) mit den
  Harness-Flags. Alle Szenarien, Fensteraktionen, Screenshots und Messungen
  laufen über diese EXE, nicht über einen Mock. Der Reconnect wird im echten
  Engine-Log (`Anfrage verarbeitet /api/v1/status`) nachgewiesen; die
  Oberfläche bezieht ihre Daten über die echten Tauri-Kommandos und den echten
  Rust-`EngineClient`.
- **Echter Engine-Einstieg:** `tests/phase03/engine-process.test.mjs` startet
  `apps/engine/dist/main.js --test-mode --data-dir …` als eigenen OS-Prozess
  und prüft: Verweigerung ohne `--test-mode` (Exit 2), Einzelinstanz-Lock
  (zweiter Start Exit 3), sauberes Beenden (Exit 0, Zustandsdatei entfernt),
  Crash (Exit 70, stale `engine.json`, neuer Token, alter Token → 401),
  **IPC-Schutz am realen Prozess** (fehlender/falscher Token → 401, `Origin`
  und `Sec-Fetch-Site` → 403, falscher `Host` → 400, gültige Anfrage → 200)
  und Protokollmismatch → 426.
- **Rust-Integrationstest:** `connects_to_the_real_synthetic_engine_process`
  startet die echte Engine als Kindprozess und führt über den echten
  Rust-`EngineClient` Status, 33 Module, Konfiguration speichern/Konflikt,
  Testereignis und kontrollierten Shutdown aus. Weitere Rust-Tests prüfen den
  Client gegen einen Fake-HTTP-Server (Auth-Header, Request-ID-Abgleich,
  Timeout, Protokollmismatch, Zustandsdatei-Manipulation vor jedem
  Netzwerkaufruf, lokale Eingabe-Allowlists).
- **Mehrfachstart real:** zweite Tauri-EXE parallel gestartet
  (`uiProcessesRunning: 2`), weiterhin genau **ein** eigener Engine-Prozess
  (`ownEngineProcessCount: 1`), Instanz-ID unverändert; zusätzlich zweiter
  Engine-Start → Exit 3. Die Oberfläche selbst ist bewusst nicht
  Single-Instance (offen dokumentiert).
- **Grenze der Abdeckung (ehrlich):** Die zusätzlichen negativen
  IPC-Fälle Größenlimit, Idempotenzkonflikt und falscher Content-Type werden
  gegen die echte HTTP-Server-Implementierung in Vitest geprüft, nicht gegen
  einen separaten OS-Prozess; die genannten Authentifizierungs-, Origin-,
  Host- und Protokollfälle laufen gegen den echten gestarteten Engine-Prozess.
  Der Tauri-Kommandopuffer wird über die reale EXE (gültige Aufrufe) und die
  Rust-Tests (inkl. Fehlerfälle) geprüft; ein automatisiertes Frontend-Tool
  gibt es nicht.

**CI-Läufe für den geprüften Code-Commit `e223021`** (GitHub Actions, alle
Jobs grün: Secret-Scan, Syntax/JSON/Lint/Doku/Node-Tests auf Ubuntu,
Tauri-Desktop auf Windows mit Rust-Tests und Release-Build):

| Workflow | Ereignis | Lauf-ID | Ergebnis |
| --- | --- | --- | --- |
| CI | push | 50421674715 | success |
| CI | pull_request | 50421679494 | success |
| Prototype Release Builds | pull_request | 50421679400 | success |

Der abschließende Doku-/Nachweis-Commit auf demselben Branch enthält keine
Codeänderungen und wird von derselben CI geprüft; die Lauf-IDs stehen in
Pull Request #1. Frühere grüne Läufe: `4254691` (CI push 50417663294, CI PR
50417667314, Prototype PR 50417667262), `0e13d79` (CI PR 50415955121,
Prototype PR 50415955365); der Push-Lauf 50415950975 schlug nur wegen des
Gitleaks-Download-Timeouts fehl (Fix `9e28cec`).

## 14. Windows-Nachweise

Umgebung: Windows 11 Pro Build 26300 x64, 16 logische CPUs (AMD Ryzen 9 PRO
8945HS), 61,8 GB RAM, 2560×1440 bei 100 % Skalierung; produktive Prozesse
liefen weiter (Störfaktor, nur beobachtet). Release-EXE: **3.676.160 Bytes**.
Alle Werte stammen aus dem finalen Lauf vom 19.12.2026 (00:47–00:52 UTC) mit
neu gebauter Release-EXE nach den Audit-Korrekturen
(`reports/phase-03/practical-checks.json`; Lauf ohne Fehler, Temp-Verzeichnis
entfernt).

| Nachweis | Ergebnis |
| --- | --- |
| Anwendungsstart bis Bereitmeldung | **325 ms** (erster Matrix-Start 325 ms) |
| Erste Statusanfrage an Engine | **286 ms** nach UI-Start |
| Oberfläche ohne Engine | startet und bleibt bedienbar, Status „Engine gestoppt“; Screenshots `state-engine-stopped-*.png` |
| Wiederverbindung nach Engine-Start | **1787 ms** (aus Engine-Log beobachtet) |
| Engine-Neustart nach Crash | neue `instanceId`, neuer Token, **1599 ms** bis erste Statusanfrage, `matchesNewInstance: true`, `instanceIdChanged: true`, `tokenChanged: true` |
| UI-Abbruch, Engine läuft weiter | UI hart beendet (`taskkill`), Engine-PID lebt, `/api/v1/status` vorher/nachher 200, gleiche Instanz |
| Engine-Absturz (harter Kill) | stale `engine.json` bleibt liegen, UI-Prozess und Fenster leben, Screenshot `state-engine-crashed.png` |
| Zweiter UI-Start | 2 UI-Prozesse, 1 Engine-Prozess, Instanz unverändert |
| Kontrolliertes Beenden | Exit 0, `engine.json` entfernt, UI bleibt sichtbar und bedienbar (Screenshots) |
| Inkompatible Protokollversion (`protocolVersion: 99`) | UI startet, lebt, zeigt klaren Fehlerzustand; dass dabei kein Netzwerkaufruf erfolgt, belegt der Rust-Test `corrupt_and_incompatible_state_files_are_rejected_before_any_network_call` |
| Beschädigte `engine.json` | UI startet, lebt, zeigt Fehlerzustand |
| Simulierter Fehler (`error.raise`) | UI zeigt Fehlerzustand, lebt |
| Fenster minimieren/maximieren/wiederherstellen | `iconic: true`, `zoomed: true`, danach `zoomed: false` |
| Schließen in Tray | Fenster unsichtbar, UI-Prozess lebt, Engine läuft (Status 200, PID lebt) |
| Wiederanzeigen | Fenster sichtbar |
| Fensterzustand speichern/wiederherstellen | gespeicherte Bounds (120, 90, 1200, 760) nach Neustart exakt wiederhergestellt (`matchesPosition: true`, `matchesSize: true`), Screenshot `state-window-restored.png` |
| **Tray-Sichtprüfung — OFFEN** | UIA-Automatisierung findet unter Windows 11 keine Taskleisten-Elemente (`trayDetection.found: false`, `hits: []`). Belegt sind nur Tray-Aufbau ohne Fehler, Schließen in den Tray und Wiederanzeigen. Der manuelle Sichtblick auf Symbol und Menü (Anzeigen/Ausblenden/Beenden) ist **nicht durchgeführt** und für Phase 04 vorgemerkt. |
| **Echte DPI-Skalierung — OFFEN** | Die Testmatrix nutzt **WebView-Zoom** 100/125/150 % (18 Aufnahmen) auf einem Display mit 100 % Systemskalierung. Eine praktische Prüfung mit echter Windows-Anzeigeskalierung 125 %/150 % wurde **nicht** durchgeführt und ist für Phase 04 vorgemerkt. |

Fensterprüfung: 22 Matrix-/Zusatzaufnahmen (3 Größen × 3 Zoomstufen ×
Dashboard/Module plus Einstellungen, Diagnose, Über, Moduldetail) und 10
Zustandsaufnahmen.

## 15. Ressourcenmessungen

Gemessen mit `scripts/phase03-samples.ps1` (Prozessbaum ab UI-PID, getrennt
nach UI, WebView2, Engine, Gesamt; Working Set und Private Bytes; CPU je Kern
und normiert auf 16 logische Prozessoren). Mediane (n = 5 Proben à 1 s; Soak
n = 13 à 5 s; Engine allein n = 4):

| Zustand | Gesamt Working Set | UI | WebView2 | Engine | CPU gesamt (normiert) |
| --- | --- | --- | --- | --- | --- |
| Sichtbar, Leerlauf | **421,24 MB** | 24,85 MB | 338,78 MB | 57,67 MB | Median 0,05 % (Mittel 0,07 %) |
| Minimiert | **420,80 MB** | 24,89 MB | 338,15 MB | 57,76 MB | Median 0,04 % |
| In Tray geschlossen | **422,26 MB** | 24,93 MB | 339,34 MB | 57,99 MB | Median 0 % (Mittel 0,02 %) |
| 60-s-Soak sichtbar | **432,35 MB** | 24,87 MB | 348,76 MB | 58,73 MB | Median 0,05 % |
| 60-s-Soak geschlossen/Tray | **436,05 MB** | 24,85 MB | 352,13 MB | 59,09 MB | Median 0,06 % (Mittel 0,05 %) |
| Engine allein (UI beendet) | **59,19 MB** | – | – | 59,19 MB | – |

Ehrliche Einordnung:

- Der Verbund besteht aus 8 Prozessen (1 UI, 6 WebView2, 1 Engine); die
  Engine allein belegt 59,19 MB.
- Zwischen sichtbarem und verborgenem Betrieb zeigte sich **keine messbare
  Einsparung**: RAM blieb nahezu gleich (im 60-s-Soak sogar leicht höher,
  436,05 vs. 432,35 MB), die WebView2-CPU lag verborgen bei Median 0,06 %
  (sichtbar 0,04 %) der Gesamt-CPU – beides im Rauschbereich. Die Forderung
  „keine unnötigen UI-Animationen im Hintergrund“ ist in der technischen
  Oberfläche nur insoweit belegt, als keine Animationen implementiert sind;
  eine gezielte Hintergrund-Drosselung wurde nicht nachgewiesen.
- Die Werte sind nicht mit der vollständigen FHCC-4.2-App vergleichbar (leere
  technische Testoberfläche, keine Modullogik, keine Discord-Verbindung).
- CPU-Werte je Kern (Median, Mittel): WebView2 sichtbar 0,74 % (1,09 %),
  Engine sichtbar 0 % (0 %); Details in `practical-checks.json`.

## 16. Screenshots

- **32 Aufnahmen** in `reports/screenshots/phase03-desktop/`, Manifest
  `reports/phase-03/screenshots.json` (32 Einträge, alle Dateien vorhanden).
- Matrix: 3 Fenstergrößen (1920×1080, 1365×768, 940×740) × 3 Zoomstufen
  (100/125/150 %) × Dashboard/Module = 18; zusätzlich Einstellungen, Diagnose,
  Über, Moduldetail `boostRoles` = 4; Zustandsaufnahmen = 10
  (Engine gestoppt ×2, wiederverbunden, Engine abgestürzt, neue Instanz,
  Engine gestoppt bei laufender UI, Protokollkonflikt, beschädigte
  Zustandsdatei, simulierter Fehler, Fenster wiederhergestellt).
- Der ursprüngliche Praxislauf und die nachträgliche Sichtprüfung sind
  getrennte Nachweise. Für den letzten Praxislauf lag zunächst keine erneute
  Sichtprüfung vor.

### Sichtprüfung der finalen Aufnahmen vom 19.12.2026

Geprüfter Stand ist `19f5f00`. Alle 32 unterschiedlichen Dateipfade des
Manifests sind im Git-Baum vorhanden. Die 32 Dateigrößen stimmen überein.
Die verkleinerten GitHub-Vorschauen wurden einzeln auf sichtbare Überlagerungen,
Umbrüche und Plausibilität der Anzeigen durchgesehen. Der Vergleich umfasst
keine Bedienung der EXE, keine pixelgenaue Prüfung und keinen neuen Audit.

| Dateien im Screenshot-Ordner | Anzahl | Sichtbefund und Folgerung |
| --- | ---: | --- |
| `1365x768-s*` und `1920x1080-s*` | 12 | Dashboard und Modulliste sind in den sichtbaren Ausschnitten gegliedert. Für die Bereiche unterhalb des Bildrands ist ein Scrolltest erforderlich. |
| `940x740-s100-*` | 2 | Kompakte Darstellung. Für längere Tabellen bleibt die Erreichbarkeit aller Spalten zu prüfen. |
| `940x740-s125-*` | 2 | Der Name der Testumgebung bricht mitten im Wort um. Die Spalte „Aktivierung“ ist im ersten Ausschnitt nur teilweise sichtbar. |
| `940x740-s150-*` | 2 | Das Dashboard wechselt zu einer Spalte. Die rechten Tabellenspalten liegen außerhalb des sichtbaren Ausschnitts. Ein Standbild belegt weder die Bedienbarkeit noch einen Datenverlust. |
| `1365x768-about`, `-diagnostics`, `-settings`, `-module-detail` | 4 | Technische Ansichten einschließlich der Metadaten von `boostRoles`. Die Schalter und fachlichen Funktionen wurden hier nicht betätigt. |
| `state-engine-stopped-*`, `state-engine-crashed` | 4 | Fehlende Serverdaten sind erkennbar. Nach Ausfall bleiben einzelne ältere Engine-Werte sichtbar. Die Kennzeichnung als veraltet gehört in die Nähe der Werte. |
| `state-corrupt-state-file`, `state-incompatible-protocol` | 2 | Beide Fehler sind voneinander unterscheidbar. |
| `state-reconnected`, `state-reconnected-new-instance`, `state-window-restored` | 3 | Verbindungszustände und das wiederhergestellte Fenster sind sichtbar. Das Tray-Menü ist auf keinem dieser Bilder zu sehen. |
| `state-simulated-error` | 1 | „Discord verbunden“ steht neben dem Hinweis auf die synthetische Umgebung. Künftig die Simulation direkt am Wert kenntlich machen. Das Bild belegt keine echte Discord-Verbindung. |

Die Befunde werden in Phase 04 aufgegriffen. Die manuellen Windows-Prüfungen
in Abschnitt 14 und die Designabnahme bleiben offen.

## 17. Auditbefunde

Die unabhängige Prüfung wurde am 19.12.2026 nach Commit `4254691` und den
grünen CI-Läufen durchgeführt (nur lesend; eigener Bericht des Prüfers).
Bewertung: **SPEC 8/10, DESIGN 8/10, CORRECTNESS 8/10, QUALITY 7/10**.

**Ausdrücklich bestätigt:**
- Prozessisolierung, IPC-Sicherheit und Mehrfachstarts sind über die **realen
  Einstiegspunkte** belegt (Release-EXE `fhcc5-desktop.exe`, Engine-Prozess
  `apps/engine/dist/main.js`, Rust-Client gegen echte Engine), nicht nur über
  Hilfsfunktionstests.
- Fehlende praktische Tray- und DPI-Prüfungen sind konsistent als **offen**
  gekennzeichnet (Bericht, TEST-STRATEGY, DESKTOP-CLIENT, README).
- 32 Screenshots vorhanden und synthetisch (Stichprobe geprüft), 23
  Berichtsabschnitte, 15 Architekturdokumente, 12 ADRs, 5 Mermaid-Diagramme,
  SQLite 8/8, Manifest 45 Einträge intakt.
- Produktion unberührt (Prozess-Snapshot identisch, kein eigener Restprozess,
  Harness-Temp-Ordner entfernt); Issues #2–#7/#9 geschlossen, #8 offen für
  Prüfung/Freigabe, Milestone 3 aktualisiert.

**Befunde und Umgang (alle behoben oder eingeordnet):**

| # | Schwere | Befund | Umsetzung |
| --- | --- | --- | --- |
| 1 | hoch | PR #1 noch Entwurf mit Platzhaltertext | PR-Beschreibung vollständig ersetzt, PR auf „Ready for review“ gesetzt (GitHub) |
| 2 | mittel | IPC-Doku wich vom getesteten Verhalten ab (HTTP-Statuszuordnung, Fehler-Envelope mit `protocolVersion`) | Doku an Code und Tests angepasst: `IPC-API-CONTRACTS.md` §3/§5, `CONFIGURATION.md` §2, `FHCC-ENGINE.md` §4 (Fehler-Envelope `{requestId, error}`; 400/426/409 korrekt) |
| 3 | mittel | Bericht: nicht existierende Dateinamen, falscher Verweis, falscher CPU-Vergleichswert | §5 Dateiliste korrigiert, §13 Verweis korrigiert, §15 Werte aus JSON korrigiert |
| 4 | mittel | `docs/FHCC-5.0-OFFENE-PUNKTE.md` noch mit „keine Technologieentscheidung“ | Synchronisiert: O-01–O-03 entschieden markiert, O-14–O-17 neu, Tray/DPI als offen, nächste Schritte aktualisiert |
| 5 | mittel | Eigener SQLite-Temp-Ordner und Prüflogs unter `%TEMP%` verblieben | Eigene Reste entfernt; Ursache: abgebrochener früherer SQLite-Lauf; finaler Lauf ohne Reste (Abschnitt 22) |
| 6 | niedrig | Harness bereinigte jeden `fhcc5-desktop.exe` statt nur eigener Prozesse | `ownProcesses()` verlangt jetzt die Harness-Kennung in der Kommandozeile; Aufräumen erfasst nur eigene Prozesse |
| 7 | niedrig | Fest verdrahtete Felder `enginePort: null`, `networkRequestPossible: false` im Praxis-JSON | Aus dem Harness entfernt; stattdessen ehrlicher Hinweis auf den Rust-Test; JSON wurde mit dem finalen Lauf neu erzeugt |
| 8 | niedrig | Rust nutzte 7 Fehlercodes außerhalb des Katalogs (`ENGINE_UNSUPPORTED_MODE`, `ENGINE_AUTH_FAILED`, `ENGINE_PAYLOAD_TOO_LARGE`, `ENGINE_HTTP_ERROR`, `ENGINE_ERROR`, `UI_WINDOW_ERROR`, `UI_TEST_HARNESS_ERROR`) | In `ERROR_CODES`, `EngineErrorSchema`, `USER_MESSAGES` und `IPC-API-CONTRACTS.md` §5 ergänzt |
| 9 | niedrig | Toter Code und 10 Rust-Compiler-Warnungen | Entfernt/bereinigt: `started_at`, `state_file()`, `path()`, `void replayHeaders`, wirkungsloses `map_err`, falsch platzierter Doc-Kommentar, DPAPI-Test-Gate; Rust-Tests kompilieren ohne Warnungen |
| 10 | niedrig | `FHCC-ENGINE.md` listete nur 4 Prozesstests; Linkanzahl in P02-Nachkorrektur veraltet | 5 Prozesstests inkl. IPC-Schutztest eingetragen; Linkanzahl auf 184 aktualisiert |
| 11 | niedrig | Zeitpunkt der Praxisnachweise nicht eingeordnet | Hinweis ergänzt: Audit-Korrekturen sind nicht-funktional, Praxis-Lauf mit neu gebauter Release-EXE wiederholt; Nachweise in diesem Bericht stammen aus dem finalen Lauf |

**Grenzen der Prüfung:** Es gab genau eine unabhängige Prüfung (Auftrag).
Die Korrekturen wurden nicht erneut auditiert, sondern durch die vollständigen
automatisierten Prüfungen, die grünen CI-Läufe und den wiederholten
Praxis-Lauf verifiziert. Der Auditor führte `cargo test` und den
Praxis-Harness nicht selbst aus; diese sind durch lokale Läufe und die
CI-Läufe belegt. Die Aussage „keine produktiven Datenbanken geöffnet“ stützt
sich auf Codeisolation und Prozess-Snapshot und ist von außen nicht messbar.

## 18. Behobene Fehler

| Fehler | Ursache | Behebung / Nachweis |
| --- | --- | --- |
| Leeres Fenster im Release-Build (`about:blank`) | `cargo build --release` ohne Cargo-Feature `custom-protocol` lädt Dev-URL statt eingebettetem Frontend | Feature `custom-protocol` in `Cargo.toml`, Build-Skripte/CI nutzen `--features custom-protocol`; praktisch mit Release-EXE belegt, ADR-0010 |
| Fensterwiederherstellung um Titel-/Rahmenmaß zu groß | Wiederherstellung nutzte Außenmaße als Innenmaße | `inner_size_for_outer()` in `window_state.rs` + Test `inner_size_compensates_window_frame`; Praxis: Bounds exakt (120, 90, 1200, 760) |
| Praxis-Harness: Wartefunktion brach bei `0`/`false` ab | Falsy-Prüfung statt `null`/`undefined`/`false` | `waitFor` akzeptiert `0`; Lauf erfolgreich |
| Praxis-Harness: Start las veraltete `engine.json` | Zustandsdatei-Rennen beim Neustart | Warten auf `pid === child.pid` |
| PowerShell-Sampling bei nur einer PID | HashSet-Unroll-Problem bei Rückgabe | `return ,$set` + `List[int]` in `phase03-samples.ps1` |
| Secret-Scan blockierte App-Icons | Binärdatei-Allowlist zu eng | Icon-Ausnahme in `.gitleaks.toml`/Scanner + Test |
| P02-F01..F08 | siehe Abschnitt 7 | siehe `PHASE-02-NACHKORREKTUR.md` |
| `scripts/screenshots.mjs --only` überschrieb das Manifest | Manifest wurde nur mit dem gewählten Prototyp neu geschrieben | Bestehende Einträge anderer Prototypen werden übernommen und sortiert; 45-Einträge-Prüfung in `check-docs` |
| `App.test.tsx`: sporadischer CI-Fehlschlag auf Ubuntu (Lauf 50417065106) | Test prüfte die Übersichtskachel unmittelbar nach dem Status-Banner, obwohl die Übersicht unabhängig geladen wird (Race) | Test wartet auf die Übersicht und prüft die Online-Zeile verschärft auf „Unbekannt“ ohne „0“ (Issue #9; 5 Wiederholungen + 52/52 Vitest) |
| CI: Gitleaks-Download im Push-Lauf 50415950975 nach 300 s Timeout | `curl` ohne Wiederholung/Zeitlimit; transienter Netzwerkfehler (PR-Lauf grün) | `curl` mit Retry, Verbindungs- und Gesamtzeitlimit; CI-Läufe für `4254691` grün |
| Auditbefunde 2–10 | Doku-/Katalog-/Harness-/Aufräumlücken | Siehe Abschnitt 17; alle behoben und geprüft |

## 19. Bekannte Einschränkungen

- **Offen und nicht als bestanden gemeldet:** praktische Tray-Sichtprüfung
  (Symbol/Menü) und praktische Prüfung echter Windows-DPI-Skalierung
  125 %/150 % (geprüft wurde WebView-Zoom bei 100-%-Systemskalierung).
- Keine echte Discord-Verbindung, keine produktive Bot-Integration, keine
  produktiven Daten, keine Datenmigration, kein Installer, kein Code-Signing,
  kein Update-Kanal, kein Windows-Dienst, kein Autostart (bewusste
  Phase-03-Grenze).
- 60-s-Soak sichtbar/verborgen statt Stundenmessung; keine
  Hintergrund-Drosselung nachgewiesen (Abschnitt 15).
- SQLite: kleine synthetische Datenmengen, keine Mehrmonats-/Multi-Prozess-
  Dauerlast.
- Oberfläche ist nicht Single-Instance (zweites Fenster möglich und getestet);
  die Engine ist über Named-Pipe-Lock eindeutig.
- Test-Harness-Flags `--fhcc-test-*` sind in der Release-EXE der technischen
  Vorschau enthalten; für Phase 04/05 zur Entfernung/Build-Schalter vorgemerkt.
- Kein UI-eigener rotierender Logger in Phase 03.
- Negative IPC-Tests zu Größenlimit/Idempotenz/Content-Type laufen gegen den
  echten HTTP-Server im Testprozess, nicht als separater OS-Prozess
  (Authentifizierung/Origin/Host/Protokoll gegen den echten Engine-Prozess).
- Website-Studio-Isolation nur konzeptionell (ADR folgt in Phase 06+).
- Gitleaks-Binary lokal nicht installiert; lokaler Scan über eigene Regeln,
  Gitleaks in der CI.
- Keine Lizenz festgelegt (Owner-Entscheidung); alle Rechte vorbehalten.

## 20. Offene Owner-Entscheidungen

Vollständig in
[ARCHITEKTUR-ENTSCHEIDUNGEN.md](../docs/architecture/ARCHITEKTUR-ENTSCHEIDUNGEN.md)
(„Offene Architekturentscheidungen“) und
[FHCC-5.0-OFFENE-PUNKTE.md](../docs/FHCC-5.0-OFFENE-PUNKTE.md); u. a.:

1. **Entwürfe von Phase 04 einzeln freigeben** (Navigation, Dashboard,
   Typografie, Farben, StarryNight, Themes, Komponenten, Fensterleiste).
2. **Engine-Autostart/-Dienst:** manueller Start, geplanter Task im
   Benutzerkontext oder Dienst (nur mit eigener Credential-Architektur)?
   Phase 03 implementiert keinen Autostart; `startEngineWithUi` bleibt `false`.
3. **„Engine starten“-Knopf in der UI** (in Phase 03 bewusst nein).
4. **Single-Instance der Oberfläche** (Fokus auf vorhandenes Fenster) ja/nein.
5. **Härtung der produktiven Engine:** ACL auf Zustandsdatei, kürzere
   Token-Lebensdauer, optionaler Named-Pipe-Transport (Phase 05).
6. **Website-Studio-Isolations-ADR** vor Umsetzung (Phase 06+).
7. **Migrationsdetails** (Backup-Aufbewahrung, Rückrollfenster, Reihenfolge)
   vor Phase 08; keine Migration in Phase 03.
8. **Lizenz** des Projekts weiterhin offen.
9. **Tray-Sichtprüfung und echte DPI-Prüfung** als Bestandteil der
   Phase-04-Abnahme durch den Owner.

## 21. Nachweis der unveränderten Produktivinstallation

- Prozess-Snapshot vor und nach dem Praxis-Lauf (nur beobachtet):
  `FHCC` 7 Prozesse, `DiscordBotClient` 7 Prozesse, `ollama` 1 Prozess –
  **PIDs und Anzahl identisch** (`productionProcessesUnchanged: true`), siehe
  `practical-checks.json` → `baseline`.
- Keine produktiven Datenbanken, Backups, Konfigurationen, Tokens oder Logs
  geöffnet, verändert oder ins Repository übernommen; alle Testdaten lagen in
  `%TEMP%/fhcc5-phase03-practical` bzw. isolierten Temp-Verzeichnissen.
- Keine Installation, Deinstallation, Deaktivierung oder Neustarts von
  FHCC 4.2 / DiscordBotClient / Ollama; keine Windows-Dienste, Autostart-
  Einträge, Registry- oder Firewall-Änderungen.
- Keine produktive Bot-Instanz gestartet; die Test-Engine lief ausschließlich
  mit `--test-mode` und ohne Discord-Verbindung.

## 22. Bereinigungsnachweis

- Eigene Testprozesse: vor dem Lauf keine verwaisten eigenen Prozesse
  (`leftoverProcessesFound: []`); nach dem Lauf keine übrig
  (`remainingOwnProcesses: []`); alle gestarteten UI-/Engine-Prozesse beendet.
- Temp-Verzeichnis `%TEMP%/fhcc5-phase03-practical` entfernt
  (`tempDirRemoved: true`); Testdatenbanken und SQLite-Temp-Dateien gelöscht.
- Nachtrag nach Audit: Ein eigener SQLite-Testordner eines abgebrochenen
  früheren Laufs (`%TEMP%/fhcc5-sqlite-*`) und temporäre Prüflogs wurden
  gezielt entfernt; der finale Praxis- und SQLite-Lauf hinterließ keine
  eigenen Reste (geprüft).
- Keine fremden Temp-Verzeichnisse oder Prozesse angefasst (u. a.
  `fhcc-advanced-discord-*`, `fhcc-birthdays-*`, `FHCC-Updates` unberührt).
- Speicherbelegung im finalen Lauf: Laufwerk C: **211,58 GB belegt** vorher /
  211,57 GB nachher (741,16 / 741,17 GB frei); freier RAM 42.034,5 MB vorher /
  42.025,7 MB nachher (normales Systemrauschen, Testprozesse beendet). Der
  Anstieg gegenüber dem früheren Lauf (208,36 GB) entsteht durch lokale
  Build-Artefakte (`target/`), die nicht eingecheckt sind.
- Repository: keine großen Build-Artefakte eingecheckt (`node_modules/`,
  `dist/`, `target/`, EXE lokal und ignoriert); keine Installer/ZIP-Archive
  erzeugt oder aufbewahrt; Nachweise (JSON, Screenshots, Berichte) erhalten.
- Secret-Scan und `check-docs` (inkl. Prüfung auf private Pfade/Benutzernamen
  in `.md/.json/.csv/.yml/.txt/.svg`) bestanden.

## 23. Vorbereitung für Phase 04

- **Verfügbare Grundlagen:** lauffähige Tauri-2-App mit technischem Frontend
  (React/TS strict), zentrale Modulregistry, typisierte API-Brücke, Engine-
  Statusmodell mit ehrlichen Offline-/Fehler-/Unbekannt-Zuständen, 16
  Kommandos, Testpyramide und Praxis-Harness, CI auf Ubuntu/Windows.
- **Übergang nach PR #1.** Für Phase 04 sind interaktive Entwürfe mit
  synthetischen Daten freigegeben. Vor der Übernahme jedes größeren
  Designabschnitts entscheidet der Owner anhand der Vorschau. Die manuellen
  Tray- und DPI-Tests bleiben Teil der Abnahme. Engine-Start und Testflags
  sind separate Entscheidungen.
- **Nicht begonnen:** Designsystem, finale Navigation, Dashboard im
  Enddesign, Modulumsetzung, Bot-Integration, Migration, Installer/Release.
  Die Freigabe zur Gestaltung umfasst weder Installation noch Produktivbetrieb.

## Prüfungen dieses Abschlusses

- `npm run verify:phase03`: **Exit 0** – Syntax 27 JS-Dateien; JSON 39
  Dateien; ESLint 0 Fehler / 4 Hinweise (bestehende Prototyp-/Hilfsskripte);
  Doku 50 Pflichtdateien, 42 Markdown-Dateien, 184 relative Links, 21
  Kriterien, 12 ADRs, 5 Mermaid-Diagramme, 23 Abschlussabschnitte;
  Repository-Tests 23/23; Typprüfung bestanden; Vitest 52/52; Prozess/IPC
  5/5; Rust 20/20 (ohne Compiler-Warnungen).
- `npm run check:secrets -- --no-gitleaks`: **sauber** (Arbeitsbaum 292
  Dateien, Historie 23 Commits); Gitleaks zusätzlich in der CI.
- `npm run phase03:sqlite`: **8/8 bestanden**, `allPassed: true` (Lauf
  19.12.2026 00:55 UTC), danach keine Temp-Reste eigenen Ursprungs.
- `node scripts/phase03-practical.mjs`: **Exit 0**, `checks.completed: true`,
  `error: null`, 32 Screenshots; `cleanup`: `leftoverProcessesFound: []`,
  `tempDirRemoved: true`, `remainingOwnProcesses: []`,
  `productionProcessesUnchanged: true` (Lauf 19.12.2026 00:47–00:52 UTC mit
  dem Code von `e223021`, Release-EXE 3.676.160 Bytes).
- Unabhängige Prüfung: einmal durchgeführt (Abschnitt 17); Befunde umgesetzt
  in `e223021`; keine erneute Prüfung (Auftrag).
- CI-Läufe für `e223021`: siehe Abschnitt 13; der abschließende
  Doku-/Nachweis-Commit enthält keine Codeänderungen und wird von derselben
  CI geprüft (Lauf-IDs in Pull Request #1).
- GitHub: Branch `feature/phase-03-foundation` veröffentlicht, Pull Request
  #1 bereit zur Prüfung, Issues #2–#9, Milestone 3.
- **Grenze gewahrt:** keine Phase 04 begonnen, keine Migration, keine
  produktive Installation, kein Release.

### Merge-Abschluss

- **Merge von PR #1 nach `main`:** 19.12.2026, Merge-Commit
  `1e1a1d5c7843570ce5cd570ec21127e1af96e922` (Branchspitze vor dem Merge:
  `aa8bbf1a7a43d92d51f415e91ddd957482134325`).
- **Erforderliche Prüfungen vor dem Merge:** alle 9 Check-Läufe für `aa8bbf1`
  erfolgreich; Workflow `CI` (Push 50481324817, Pull Request 50481328359) und
  `Prototype Release Builds` (Pull Request 50481328340) erfolgreich.
- **Prüfungen nach dem Merge auf `main`:** Workflow `CI` (50483590477) und
  `Prototype Release Builds` (50483590514) für `1e1a1d5` erfolgreich.
- **Issue #8:** mit diesem Abschluss geschlossen.
- **Übergabe an Phase 04:** klickbare Vorschau unter
  [design/phase-04-preview/](../design/phase-04-preview/README.md),
  Umsetzungsplan unter [FHCC-5.0-PHASE-04-PLAN.md](../docs/FHCC-5.0-PHASE-04-PLAN.md).
  Die offenen Tray- und DPI-Prüfungen sind als T-01/T-02 übernommen und
  bleiben offen. Keine produktive Installation, keine Migration, keine
  Bot-Integration, kein Release.
