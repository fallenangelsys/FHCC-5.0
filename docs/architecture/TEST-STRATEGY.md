# FHCC 5.0 – Teststrategie und Nachweise (Phase 03)

Stand: 18.12.2026. Alle Prüfungen sind reproduzierbar über npm-Skripte; die
CI führt sie automatisiert auf Ubuntu und Windows aus (`.github/workflows/ci.yml`).

## 1. Testpyramide

| Ebene | Werkzeug | Ort | Zweck |
| --- | --- | --- | --- |
| Typprüfung | TypeScript 7.1 `tsc --noEmit` (strict) | alle Workspaces | Typfehler, ungenutzte Importe, Vertragstreue |
| Unit-Tests (TypeScript) | Vitest 5 | `packages/*/test`, `apps/engine/test`, `apps/desktop/src/**/*.test.*` | Shared/Contracts/Configuration/Diagnostics, Engine-API, Frontend-API + Zustand + Komponenten |
| Rust-Unit- und Integrationstests | `cargo test` | `apps/desktop/src-tauri/src/*.rs` | Engine-Client (inkl. Fake-HTTP-Server und **echter Node-Test-Engine**), Fensterzustand, DPAPI, Navigation, Harness-Argumente, Fehlerabbildung |
| Prozess-/IPC-Tests | Node-Testrunner | `tests/phase03/engine-process.test.mjs` | echte Engine-Prozesse: Testmodus-Zwang, Einzelinstanz, kontrolliertes Beenden, Absturz/stale Zustandsdatei/neuer Token, IPC-Schutz (Token/Origin/Host), Protokollmismatch |
| SQLite-Kompatibilität | Node-Skript | `apps/engine/src/sqlite-check.ts` (`npm run phase03:sqlite`) | echte native SQLite-Dateien: öffnen, lesen, schreiben, Transaktion, Rollback, Integrität, Backup, Restore, Lock, Korruption |
| Praktische Windows-Prüfung | Release-EXE + PowerShell-Harness | `scripts/phase03-practical.mjs` | echte Tauri-App, Fenster, Tray, Szenarien A–J, Fensterzustand, Ressourcen, Screenshots |
| Sicherheits-/Secret-Prüfung | eigenes Scanner-Skript + Gitleaks (CI) | `scripts/secret-scan.mjs`, `.gitleaks.toml` | keine Geheimnisse/privaten Pfade/produktiven Daten im Repository |
| Projektprüfungen | Node-Skripte | `npm run check:docs`, `check:json`, `check:syntax`, `lint`, `test` | Doku-Konsistenz, JSON, Syntax, Markdown, bestehende Phase-01/02-Nachweise |

**Grundsatz:** Reine Hilfsfunktionstests gelten nicht als Nachweis der
Prozessarchitektur. Deshalb gibt es zusätzlich echte Prozess-, IPC-, Rust-
Integrations- und Release-EXE-Praxistests.

## 2. Automatisierte Tests im Detail

### 2.1 TypeScript-Pakete und Engine (Vitest)

- `packages/shared` (4): Formatierung, Redaktion, Request-ID, Status-Helfer.
- `packages/contracts` (7): Protokollkonstanten, Routen, Fehlercodes,
  Envelope-/Datenschemas, 33er-Modulregistry (Klassen, Eindeutigkeit, kein
  `advancedDiscord`).
- `packages/configuration` (8): Defaults, Validierung, Modul-IDs, Laden/
  Anlegen, Revisionskonflikt, beschädigte/unkonforme Dateien (unverändert),
  `.bak`-Wiederherstellung, Schreibfehler, Atomik.
- `packages/diagnostics` (6): Benutzertexte/Retry, Statusableitung, Frische,
  `describeStatus`, Redaktion, Logger-Rotation/Größenlimit.
- `apps/engine` (8): Testmodus/Argumente, HTTP-Authentifizierung, Header-/
  Host-/Origin-Prüfung, Body-Limit, Idempotenz/Wiederholung/Konflikt,
  Protokollversion, Status/Overview/Module/Diagnostics, Konfiguration inkl.
  Konflikt und beschädigter Datei, Testereignisse, Shutdown-Bestätigung.
- `apps/desktop/src` (19): API-Brücke (Zod/Antworten/Fehler/Eingabe-
  validierung), `EngineProvider` (Offline→Reconnect, Out-of-Order,
  Instanzwechsel, `stale`), `App` (Offline-Bedienbarkeit, 33 Module mit
  ehrlichen Zuständen, Fehlergrenze, Detailseite, Konfigurationsentwurf vs.
  bestätigt inkl. Fehler/Konflikt, Teststeuerung mit Bestätigung, Trennung
  Fenster/App/Engine, simulierter Fehler).

Ausführung: `npm run test:unit` (Vitest, alle Workspaces). Stand beim
Abschluss: **52 Tests bestanden**.

### 2.2 Rust (`cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml`)

20 Tests, u. a.:

- **Engine-Client gegen Fake-HTTP-Server:** Authentifizierung/Header,
  Request-ID-Abgleich, ungültige/fehlende Antwortfelder, Fehler-Envelopes,
  Protokollmismatch, Zeitüberschreitung, unerreichbare Engine, Antwortgröße.
- **Zustandsdatei:** fehlend/ungültig/inkompatibel/falscher Testmodus werden
  **vor jedem Netzwerkaufruf** abgewiesen; veraltete Datei wird verworfen.
- **Lokale Eingabevalidierung:** Konfigurationsgröße (8 KiB), Testereignis-
  Allowlist, Shutdown-Bestätigung.
- **Echte Node-Test-Engine:** Start → Status/Module (33) → Konfiguration
  speichern/Konflikt → Testereignis → kontrolliertes Beenden → Zustandsdatei
  entfernt.
- **Navigation:** Allowlist (App-Origin, `about:blank`, Dev-Origin nur Debug);
  externe/`file:`/`javascript:`-URLs blockiert.
- **Fensterzustand:** Normalisierung (Mindestgröße, Off-Screen, negative
  Zweitmonitor-Koordinaten), Speichern/Laden (Schema 1, atomar), beschädigte
  Datei = Standard, Rahmenkompensation beim Wiederherstellen.
- **DPAPI:** Roundtrip, Tamper, leerer/fremder Blob (synthetische Daten).
- **Harness-Argumente:** strikte Validierung von Größe, Skalierung, Route,
  Dateipfad.

### 2.3 Prozess- und IPC-Tests (`npm run test:process`)

5 Tests mit echten Node-Engine-Prozessen (isoliertes Temp-Verzeichnis):

1. Verweigerung ohne `--test-mode` (Exit 2).
2. Einzelinstanz-Lock (zweiter Start Exit 3) und kontrolliertes Beenden
   (Exit 0, Zustandsdatei/Lock entfernt).
3. Harter Absturz (simuliertes `crash`, Exit 70) lässt `engine.json` als
   veraltete Verbindung liegen; Neustart erzeugt neue Instanz-ID, neuen Port
   und neuen Token; der alte Token wird mit 401 abgelehnt.
4. IPC-Schutz gegen den echten Engine-Prozess: fehlender/falscher Token → 401
   `UNAUTHORIZED`, Browser-`Origin` und `Sec-Fetch-Site` → 403
   `FORBIDDEN_ORIGIN`, falscher `Host` → 400 `BAD_HOST`, gültige Anfrage → 200.
5. Protokollversionskonflikt auf HTTP-Ebene (426, Header/Envelope).

### 2.4 SQLite (`npm run phase03:sqlite`)

8 Prüfungen, alle bestanden; Bericht `reports/phase-03/sqlite-compat.json`
(siehe [DATA-LAYER.md](DATA-LAYER.md) §2).

## 3. Praktische Windows-Prüfung

`scripts/phase03-practical.mjs` startet die **Release-EXE**
(`apps/desktop/src-tauri/target/release/fhcc5-desktop.exe`, gebaut mit
`--features custom-protocol`) und die gebaute Test-Engine. Alle Prozesse und
Daten liegen in einem isolierten Temp-Verzeichnis; Produktprozesse werden nur
beobachtet. Steuerung über `phase03-window.ps1` (eigenes Fenster, Win32-/
UIA-Aufrufe), Messung über `phase03-samples.ps1` (Prozessbaum, RAM, CPU),
Screenshots über das bestehende Fenster-Aufnahmeskript.

Abgedeckt:

- **Matrix:** 3 Fenstergrößen (1920×1080, 1365×768, 940×740) × 3 Zoomstufen
  (100/125/150 %) × Ansichten Dashboard/Module = 18 Aufnahmen, plus
  Einstellungen, Diagnose, Über, Moduldetail (22 Matrix-/Zusatzaufnahmen).
- **Szenarien A–J:** UI-Crash mit laufender Engine; Oberfläche ohne Engine
  und Wiederverbindung; harter Engine-Absturz (stale `engine.json`), UI
  bleibt nutzbar; Engine-Neustart mit neuer Instanz und Reconnect ohne
  UI-Neustart; zweiter UI-Start erzeugt keine zweite Engine; kontrolliertes
  Beenden mit Exit 0; inkompatible Protokollversion; beschädigte
  Zustandsdatei; simulierter Fehler. Screenshots `state-*.png`.
- **Fenster:** Minimieren, Maximieren/Wiederherstellen, Schließen in den Tray
  (Fenster unsichtbar, UI lebt, Engine läuft), Wiederanzeigen,
  Fensterzustand speichern (Position/Größe) und nach Neustart
  wiederherstellen (Position und Größe exakt), Tray-Erkennungsversuch.
- **Ressourcen:** sichtbar, minimiert, in den Tray geschlossen (je 5 Proben),
  60-s-Soak sichtbar und 60-s-Soak geschlossen (13 Proben à 5 s),
  Engine allein; getrennt nach UI, WebView2, Engine, Gesamt; RAM (Working Set,
  Privat) und CPU (je Kern und normiert gesamt).
- **Start/Verbindung:** Startdauer bis Bereitmeldung, Verbindungsdauer bis
  erste Statusanfrage, Wiederverbindungsdauer aus dem Engine-Log.
- **Bereinigung:** eigene Prozesse beendet, Temp-Verzeichnis entfernt,
  Produktprozess-Snapshot vor/nach verglichen.

Ergebnisse: `reports/phase-03/practical-checks.json` und
`reports/phase-03/screenshots.json`; Screenshots in
`reports/screenshots/phase03-desktop/`. Zusammenfassung im
Abschlussbericht (`reports/PHASE-03-ABSCHLUSS.md`).

## 4. Negative Sicherheitstests

- Engine: fehlender/falscher Token, `Origin`/`Sec-Fetch-Site`, falscher Host,
  zu großer Körper, falscher Content-Type, ungültige Request-ID,
  Protokollversion, unbekannte Route/Methode, Idempotenzkonflikt.
- Rust-Client: Zustandsdatei-Manipulation (Schema, Tokenlänge, Testmodus,
  Protokollversion), Antwort-ID-Mismatch, Protokoll-Mismatch in der Antwort,
  Zeitüberschreitung, zu große/ungültige Antwort, Eingabe-Allowlists.
- Frontend: Zod-Ablehnung ungültiger Antworten, lokale
  Eingabevalidierung ohne invoke, Fehlergrenze, keine Erfolgsmeldung bei
  Fehlern.
- DPAPI: manipuliertes Chiffrat, fremder Blob.
- Repository: Secret-Scan (eigene Regeln + Gitleaks in CI), Binärdatei-
  Allowlist, keine privaten Pfade/Benutzernamen in Berichten/Doku.

## 5. Bekannte Testgrenzen (ehrlich)

- **DPI:** Die Zoomstufen 100/125/150 % werden über WebView-Zoom geprüft, nicht
  über eine echte Windows-Anzeigeskalierung (die Testumgebung läuft mit
  100 %). Eine Prüfung mit realer OS-Skalierung 125/150 % ist für Phase 04
  vorgemerkt.
- **Tray-Sichtprüfung:** Die UIA-Automatisierung findet unter Windows 11
  keine Taskleisten-Elemente (XAML-Taskleiste); die Tray-Registrierung ist
  durch erfolgreichen Aufbau (Start ohne Fehler) belegt, das Schließen in
  den Tray und Wiederanzeigen funktionieren; ein manueller Sichtblick auf
  Symbol/Menü durch den Owner steht aus.
- **Keine echte Discord-Verbindung, keine produktiven Daten, kein produktiver
  Bot** – bewusst (Phase-03-Grenze).
- **Kein Installer/Update/Code-Signing-Test** – Phase 03 veröffentlicht keine
  Releases.
- **Kurzer Soak:** 60 s sichtbar/verborgen, keine Stundenmessung; eine
  Langzeitmessung folgt in späterer Phase.
- **SQLite:** kleine synthetische Datenmengen, keine Mehrmonats-/Multi-
  Prozess-Dauerlast.
- **Windows-Dienste/Autostart:** nicht getestet, weil nicht umgesetzt/verboten.
- **Website-Studio-Isolation:** konzeptionell beschrieben, nicht umgesetzt
  (Phase 06+).
- **Gitleaks lokal:** Das Gitleaks-Binary ist auf dem Mini-PC nicht
  installiert; lokal laufen die eigenen Regeln, in der CI zusätzlich Gitleaks.

## 6. Reproduzierbarkeit / Befehle

| Befehl | Inhalt |
| --- | --- |
| `npm ci` | Abhängigkeiten aus Lockfile (Node ≥ 24) |
| `npm run typecheck` | strenge Typprüfung aller Workspaces |
| `npm run test:unit` | Vitest (52 Tests) |
| `npm run test:rust` | `cargo test` (20 Tests) |
| `npm run test:process` | Prozess-/IPC-Tests (5) |
| `npm run phase03:sqlite` | SQLite-Prüfung + Bericht |
| `npm run check:secrets` | eigener Secret-Scan |
| `npm run check:docs` | Doku-Konsistenzprüfung |
| `npm run check:json` / `check:syntax` / `lint` | Projektprüfungen |
| `npm run build:app` | Frontend + Release-EXE mit `custom-protocol` |
| `node scripts/phase03-practical.mjs` | praktische Windows-Prüfung (setzt gebaute EXE und Engine voraus) |
| `npm run verify:phase03` | gebündelte Phase-03-Prüfungen |
