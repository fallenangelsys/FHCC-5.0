# FHCC 5.0 – Gesamtarchitektur (Phase 03)

Stand: 18.12.2026 · Branch `feature/phase-03-foundation` · technischer Stand
`0.3.0` (Technische Vorschau, keine Designabnahme, keine produktive Nutzung).

Dieses Dokument beschreibt das in Phase 03 umgesetzte technische Fundament von
Fallen Heaven Control Center 5.0. Verbindliche Technologiewahl des Owners:
**Tauri 2 + Rust** (Desktop-Client), **React + TypeScript** (Frontend),
**Node.js + Discord.js** (Engine-Grundlage), **SQLite**, **Ollama/Halo**
unverändert, **Git/GitHub**. Electron ist nicht mehr Grundlage; Rust + GPUI
wird vorerst nicht weiterverfolgt. Die Prototypen und Vergleichsmessungen aus
Phase 02 bleiben als historische Nachweise erhalten.

## 1. Leitprinzipien

- Klare Trennung von Oberfläche, nativem Client, Engine, Daten und Sicherheit.
- Die Oberfläche ist ohne Engine vollständig bedienbar; kein blockierendes
  Preboot-Fenster.
- Keine stillen Fehlzustände: fehlende Werte sind „Unbekannt“, nie `0` oder
  „erfolgreich“. Ein erreichbarer Engine-Prozess bedeutet nicht automatisch
  eine aktive Discord-Verbindung.
- Nur tatsächlich benötigte Berechtigungen; keine Wildcards, keine
  Shell-/Dateisystem-Freigaben für das Frontend.
- Keine produktiven Daten, Tokens oder Dienste in Phase 03; alle Nachweise
  laufen mit einer synthetischen Test-Engine in isolierten Testverzeichnissen.
- Keine endgültige Gestaltung (Phase 04); die Oberfläche ist eine schlichte
  technische Testoberfläche.

## 2. Schichten und Codezuordnung

| Schicht | Verantwortung | Technologie | Umsetzung in Phase 03 |
| --- | --- | --- | --- |
| **A – Desktop-Client** | Fenster, Tray, native Funktionen, sichere Weitergabe an die Engine, Fensterzustand, Prozessdiagnose, OS-Integration | Rust, Tauri 2 | `apps/desktop/src-tauri/` (`lib.rs`, `engine_client.rs`, `window_state.rs`, `dpapi.rs`, `error.rs`) |
| **B – Frontend** | UI, Navigation, Dashboard, Module, Dialoge, Einstellungen, Tabellen, Benachrichtigungen, Lade-/Offline-Zustände | React 19, TypeScript (strict), React Router, Zod | `apps/desktop/src/` (`api/`, `state/`, `components/`, `pages/`) |
| **C – FHCC Engine** | Discord-Bot, Ereignisverarbeitung, Rollen, Booster, Verify V5, Economy, VIP, Module, Hintergrundaufgaben | Node.js 24, TypeScript, später Discord.js | Phase 03: synthetische Test-Engine `apps/engine/src/`; keine Discord-Verbindung |
| **D – Halo AI** | Gesprächsführung, Verifizierung, Wissensquellen, Modellverwaltung, Testlabor | bestehendes Ollama/Halo-Modell | unverändert; keine Einbindung in Phase 03 |
| **E – Data Layer** | SQLite, Konfiguration, historische Daten, Protokolle, Backups, Schema-Versionierung, spätere Migration | SQLite (`better-sqlite3`), JSON-Dateien mit Atomik-Schreibvorgang | `packages/configuration/`, `packages/diagnostics/src/logger.ts`, `apps/engine/src/sqlite-check.ts`, `apps/engine/src/state-file.ts` |
| **F – Security Layer** | Authentifizierung, Berechtigungen, Credential-Speicherung, Zugriffsschutz, sichere lokale Kommunikation, Eingabevalidierung, Audit-Logging | Tauri Capabilities/CSP, Rust-Allowlists, Loopback-Token, DPAPI | `capabilities/default.json`, `engine_client.rs`, `dpapi.rs`, `http-server.ts`, `secret-scan.mjs` |
| **G – Diagnostics Layer** | Dienst-, Prozess-, Verbindungsstatus, Laufzeit, Fehlerberichte, Versionen, Datenverfügbarkeit | TypeScript-Paket, Rust-Diagnose, JSONL-Logs | `packages/diagnostics/`, `/api/v1/diagnostics`, `page DiagnosticsPage` |

```mermaid
flowchart LR
  subgraph UI["Schicht A+B: Desktop-Client (Tauri 2 / Rust + WebView2)"]
    React["React/TypeScript-Frontend\n(HashRouter, EngineProvider, Seiten)"]
    Rust["Rust-Kern\nFenster, Tray, EngineClient, Validierung"]
    React -- "Tauri invoke (allowlistete Kommandos)" --> Rust
  end
  subgraph Proc["Eigener Benutzerprozess (Node.js)"]
    Engine["FHCC Engine\nPhase 03: synthetische Test-Engine"]
  end
  subgraph Data["Lokale Daten (benutzergebunden)"]
    State["engine.json\n(Instanz, Port, Token)"]
    Config["config.json\n(atomar, Revision, Backup)"]
    Logs["logs/engine.log\n(JSONL, rotierend, redigiert)"]
    DB["SQLite\n(später Produktivdaten)"]
  end
  Rust -- "liest pro Anfrage" --> State
  Rust -- "HTTP 127.0.0.1:<ephemeral>\nBearer-Token, Request-ID, Protokoll v1" --> Engine
  Engine --> Config
  Engine --> Logs
  Engine -.-> DB
  Halo["Schicht D: Halo/Ollama\n(bestehend, unverändert)"] -. "später" .-> Engine
```

## 3. Kommunikationsweg und Autoritätsgrenze

Das Frontend spricht **niemals direkt** mit der Engine oder dem Dateisystem.
Es ruft ausschließlich die explizit registrierten Tauri-Kommandos auf
(`app_info`, `engine_*`, `window_*`, `app_quit`, `test_mark_ready`). Der
Rust-Kern liest die Verbindungsdaten (`engine.json`) bei jeder Anfrage neu,
prüft Schema, Protokollversion und Testmodus, validiert Route/Methode/Nutzlast
und sendet erst dann eine authentifizierte Anfrage an
`http://127.0.0.1:<zufälliger Port>`. Der Bearer-Token verlässt die native
Schicht nie; das Frontend erhält nur validierte Antwortschemas. Die Engine
bindet ausschließlich an `127.0.0.1`, prüft Host, Origin, Authentifizierung,
Protokollversion, Anfrage-ID, Größenlimits und Idempotenz.

```mermaid
sequenceDiagram
  participant UI as React-Frontend
  participant Rust as Tauri/Rust (EngineClient)
  participant FS as engine.json
  participant Eng as Test-Engine (Node.js)
  UI->>Rust: invoke engine_get_status
  Rust->>FS: lesen + validieren (Schema, Protokoll v1, testMode)
  alt Zustandsdatei fehlt/ungültig/inkompatibel
    Rust-->>UI: CmdError ENGINE_STATE_MISSING/INVALID/INCOMPATIBLE_PROTOCOL
  else gültig
    Rust->>Eng: GET /api/v1/status (Bearer, X-FHCC-Request-Id, X-FHCC-Protocol-Version)
    Eng-->>Rust: {requestId, protocolVersion, data} oder Fehler-Envelope
    Rust->>Rust: Antwort-ID, Protokollversion, Datenschema prüfen
    Rust-->>UI: validiertes Envelope / strukturierter CmdError
  end
  UI->>UI: Zod-Validierung + Statusmodell (nie 0/Erfolg bei Fehlern)
```

Details: [IPC-API-CONTRACTS.md](IPC-API-CONTRACTS.md),
[PROCESS-LIFECYCLE.md](PROCESS-LIFECYCLE.md), [SECURITY.md](SECURITY.md).

## 4. Repository-Struktur (Entscheidung)

Das Repository ist als **npm-Workspaces-Monorepo** organisiert. Gegenüber der
Vorschlagsstruktur kamen `packages/` (gemeinsame, testbare Bibliotheken) und
`apps/` (ausführbare Anwendungen) hinzu; `research/`, `prototypes/`,
`reports/`, `scripts/`, `tests/`, `assets/`, `docs/` bleiben bestehen.
Begründung: Verträge, Konfigurationsmodell, Diagnose und gemeinsame Helfer
werden von Engine, Frontend und Tests ohne Duplikate genutzt; die
Abhängigkeitsrichtung ist streng azyklisch.

```text
FHCC-5.0/
├── apps/
│   ├── desktop/            # Tauri-2-App: React-Frontend (src/) + Rust (src-tauri/)
│   └── engine/             # synthetische Node.js-Test-Engine (src/, dist/)
├── packages/
│   ├── shared/             # Formatierung, Redaktion, Request-ID-Helfer
│   ├── contracts/          # Protokoll, API-Schemas (Zod), Fehlercodes, 33-Modul-Registry
│   ├── configuration/      # Konfigurationsschema v1, Defaults, atomarer Dateispeicher
│   └── diagnostics/        # Fehler-/Statusmodell, rotierender JSONL-Logger
├── assets/                 # Markenzeichen (SVG)
├── docs/                   # Fach- und Architekturdokumentation
├── docs/architecture/      # diese Architekturdokumentation + ADRs
├── reports/                # Messberichte, Screenshots, Nachweise (Phase 01–03)
├── prototypes/             # historische Prototypen Phase 02 (unverändert)
├── scripts/                # Prüf-, Mess-, Screenshot- und Praxis-Skripte
├── tests/                  # Node-Tests (Phase 01/02 + tests/phase03/)
└── .github/                # CI-Workflows, Issue-Vorlagen
```

Abhängigkeiten: `shared` ← `contracts` ← `configuration`/`diagnostics` ←
`engine`/`desktop`. Es gibt keine Zyklen; UI-Komponenten importieren keine
Engine-Interna, sondern nur `@fhcc5/contracts`/`@fhcc5/diagnostics`. Die
Engine importiert keine Desktop- oder UI-Module. Build-Ausgaben (`dist/`,
`target/`, `node_modules/`, `.tsbuildinfo`) bleiben lokal und werden nicht
committet.

## 5. Laufzeitbild

- **Desktop-Client:** ein Rust-Prozess (`fhcc5-desktop.exe`) mit WebView2-
  Kindprozessen; Fenster „main“; Schließen blendet in den System-Tray aus;
  „Anwendung beenden“ beendet nur die Oberfläche.
- **Engine:** eigenständiger Benutzerprozess (`node apps/engine/dist/main.js
  --test-mode --data-dir …`), nicht als Windows-Dienst registriert, kein
  Autostart, keine automatische Startung durch die Oberfläche. Ein
  benutzergebundener Named-Pipe-Lock verhindert Mehrfachinstanzen.
- **Kommunikation:** authentifiziertes Loopback-HTTP mit zufälligem Port und
  pro Start neuem 32-Byte-Token; Details siehe
  [IPC-API-CONTRACTS.md](IPC-API-CONTRACTS.md).
- **Daten:** `engine.json` (Verbindungsdaten, atomar, nur benutzerlesbar),
  `config.json` (versioniert, atomar, mit `.bak`), `logs/engine.log`
  (JSONL, rotierend, redigiert) im isolierten Datenverzeichnis; SQLite für
  spätere fachliche Daten vorbereitet und praktisch geprüft
  ([DATA-LAYER.md](DATA-LAYER.md)).

## 6. Abgrenzung Phase 03

Umgesetzt ist ausschließlich das technische Fundament: Desktop-Grundgerüst,
Fensterverwaltung, Tray, Test-Engine, gesicherte lokale Schnittstelle,
typisierte/versionierte Verträge, Modulregistrierung, Konfigurationsmodell,
Fehler-/Statusmodell, SQLite-Kompatibilitätsnachweis, Credential-Konzept,
Teststrategie und Nachweise. **Nicht** umgesetzt: endgültiges Design,
fachliche Logik der 33 Module, echte Discord-Verbindung, produktive
Datenmigration, Windows-Dienst/Autostart, Installer/Release,
Produktiv-Integration von Halo/Ollama. Die 33 Module sind registriert, aber
ausschließlich als `not_implemented`/`not_supported`/`unknown` ausgewiesen
([MODULE-SYSTEM.md](MODULE-SYSTEM.md)).

## 7. Dokumentenindex

- [DESKTOP-CLIENT.md](DESKTOP-CLIENT.md) – Tauri/Rust-Client, Fenster, Tray, Build/Dev
- [FRONTEND.md](FRONTEND.md) – React/TypeScript-Architektur, Zustandsmodell, Seiten
- [FHCC-ENGINE.md](FHCC-ENGINE.md) – synthetische Test-Engine, Lebenszyklus, Endpunkte
- [IPC-API-CONTRACTS.md](IPC-API-CONTRACTS.md) – Verfahrensvergleich, Protokoll v1, Fehlercodes
- [PROCESS-LIFECYCLE.md](PROCESS-LIFECYCLE.md) – Prozessmodelle, Szenarien A–J
- [SECURITY.md](SECURITY.md) – Tauri-Härtung, IPC-Schutz, Website-Studio-Grenze
- [MODULE-SYSTEM.md](MODULE-SYSTEM.md) – zentrale Registry und Laufzeitzustände
- [DATA-LAYER.md](DATA-LAYER.md) – SQLite-Nachweis, Konfigurationsspeicher, Logs
- [CREDENTIALS.md](CREDENTIALS.md) – DPAPI-Konzept und Trennung von Zugangsdaten
- [CONFIGURATION.md](CONFIGURATION.md) – Schema v1, Atomik, Entwurf vs. bestätigt
- [ERROR-STATUS-MODEL.md](ERROR-STATUS-MODEL.md) – Statusdimensionen, Fehlerobjekte, Retry
- [MIGRATION-PLAN.md](MIGRATION-PLAN.md) – späterer Datenübernahmeplan FHCC 4.2 → 5.0
- [TEST-STRATEGY.md](TEST-STRATEGY.md) – Testpyramide, Nachweise, Grenzen
- [ARCHITEKTUR-ENTSCHEIDUNGEN.md](ARCHITEKTUR-ENTSCHEIDUNGEN.md) – ADRs
