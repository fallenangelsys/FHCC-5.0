# FHCC 5.0 – Desktop-Client (Tauri 2 + Rust)

Stand: Phase 03, Version `0.3.0`. Quellort: `apps/desktop/src-tauri/`.

## 1. Aufgabe und Abgrenzung

Der Desktop-Client ist die native Schicht A. Er erzeugt und verwaltet das
Anwendungsfenster, den System-Tray, den Fensterzustand, die sichere
Kommunikation mit der Engine und die Fenster-/Beenden-Kommandos. Er enthält
**keine fachliche Modul- oder Discord-Logik**. Die optische Fensterleiste und
das endgültige Design folgen in Phase 04; in Phase 03 verwendet das Fenster
native Dekorationen und eine schlichte technische Oberfläche.

## 2. Module

| Datei | Inhalt |
| --- | --- |
| `src/main.rs` | Einstiegspunkt; im Release ohne Konsolenfenster (`windows_subsystem = "windows"`); ruft `fhcc5_desktop_lib::run()` auf |
| `src/lib.rs` | Tauri-Builder, Kommando-Registry, Fenster-/Tray-Aufbau, Test-Harness-Argumente, Navigations-Allowlist, Fensterereignisse |
| `src/engine_client.rs` | Loopback-HTTP-Client, Zustandsdatei-Validierung, Request-ID/Protokoll-Header, Antwortvalidierung, Größenlimits, Fehlerabbildung, lokale Eingabevalidierung |
| `src/window_state.rs` | Fensterzustand (Position, Größe, Maximiert, Vollbild), Normalisierung auf Monitorgeometrie, atomares Speichern |
| `src/dpapi.rs` | Windows-DPAPI-Primitive (CurrentUser, UI verboten) mit synthetischen Tests; Grundlage der späteren Credential-Ablage |
| `src/error.rs` | `CmdError` (Code, Nachricht, Request-ID, Retry-Flag, Details) – enthält nie den Engine-Token |
| `tauri.conf.json` | Fenster-, CSP-, Build- und Bundle-Konfiguration |
| `capabilities/default.json` | Minimale Capability für das Fenster `main` (`core:default`) |

## 3. Anwendungsstart

1. `run()` liest und validiert die Test-Harness-Argumente
   (`--fhcc-test-window-size`, `--fhcc-test-scale`, `--fhcc-test-route`,
   `--fhcc-test-ready-file`). Ungültige Werte beenden den Start mit Code 2
   und einer klaren Meldung auf `stderr`.
2. Im `setup` werden `AppState` (Engine-Client, Fensterzustand, Harness,
   Zeitstempel) und die Pfade bestimmt:
   - Engine-Zustandsdatei: `FHCC5_ENGINE_STATE_FILE`, sonst
     `%LOCALAPPDATA%/FHCC-5.0/dev/engine.json` (Linux-Fallback
     `$XDG_DATA_HOME/fhcc5-dev/engine.json` bzw. Temp-Pfad).
   - UI-Zustandsverzeichnis: `FHCC5_UI_DATA_DIR`, sonst das
     plattformspezifische App-Konfigurationsverzeichnis der App.
3. Das Hauptfenster `main` wird über
   `WebviewWindowBuilder::from_config(...)` mit `on_navigation`-Allowlist und
   `on_page_load`-Hook gebaut. In `tauri.conf.json` ist `create: false` gesetzt,
   weil das Fenster zentral im Rust-Code erzeugt wird.
4. Fensterzustand wiederherstellen (nur ohne Test-Harness-Größe): gespeicherte
   physische Bounds werden auf die aktuelle Monitoranordnung normalisiert
   (Mindestgröße 880 × 640, vollständig außerhalb liegende Fenster werden auf
   dem Primärmonitor zentriert; Fenster auf Zweitmonitoren mit negativen
   Koordinaten bleiben erhalten). Maximiert-/Vollbild-Flags werden übernommen.
5. Optional Zoom (`set_zoom`), dann `show()` und `set_focus()` – **kein**
   Warten auf eine Engine, kein Preboot-Fenster. Die Oberfläche ist sofort
   bedienbar; die Engine-Verbindung stellt der Rust-Client später pro Anfrage
   her.
6. Der System-Tray wird mit Menü „FHCC 5.0 anzeigen“, „In den System-Tray
   ausblenden“ und „Oberfläche beenden (Engine läuft weiter)“ registriert;
   Linksklick auf das Tray-Symbol zeigt das Fenster an. Das Icon stammt aus
   den gebündelten App-Icons.

Startfehler (z. B. fehlendes Fensterbudget) werden mit verständlicher Meldung
beendet (Exit-Code 1), statt still zu hängen. Der Release-Build wurde in
Phase 03 praktisch gestartet und geprüft (siehe `reports/phase-03/`).

## 4. Fensterverwaltung und Tray

- **Minimieren:** `window_minimize` → `window.minimize()`.
- **Maximieren/Wiederherstellen:** `window_toggle_maximize` liefert den neuen
  Zustand als Boolean.
- **Vollbild:** `window_toggle_fullscreen` (sinnvoll für Präsentationen und
  Fehlerdiagnose; keine Designabhängigkeit).
- **Schließen:** Das native Schließen (`CloseRequested`) wird abgefangen:
  `api.prevent_close()`, Fensterzustand speichern, Fenster verbergen
  („in den Tray“). Die Oberfläche bleibt als Tray-Prozess aktiv; die Engine
  wird **niemals** dadurch gestoppt. Das Kommando `window_close` (Schaltfläche
  „Fenster schließen (Tray)“) tut dasselbe über `hide_main_window`.
- **Anwendung beenden:** `app_quit` speichert den Fensterzustand und ruft
  `app.exit(0)` auf – beendet ausschließlich die Oberfläche, nie die Engine.
  Das Tray-Menü „Oberfläche beenden“ verhält sich identisch.
- **Engine stoppen:** existiert ausschließlich als ausdrücklich bestätigter
  Diagnose-Befehl `engine_stop_test` mit `confirm = "STOP_TEST_ENGINE"` gegen
  die synthetische Test-Engine; kein Fenster-/Beenden-Pfad löst ihn aus.
- **Fensterleiste:** native Dekorationen (Minimieren/Maximieren/Schließen);
  zusätzlich technische Schaltflächen im UI. Die eigene Fensterleiste ist
  Phase 04.
- **Fokus:** `window_show` macht das Fenster sichtbar und fokussiert es;
  Fenster werden mit `set_focus()` nach dem Start fokussiert.
- **Mindestgröße:** 880 × 640 logisch in `tauri.conf.json`; die
  Zustandsnormalisierung erzwingt dieselben Minima in physischen Pixeln.
- **DPI:** Wiederherstellung nutzt physische Koordinaten und clamps gegen die
  aktuelle Monitorliste; ein Wechsel der Bildschirmskalierung führt nicht zu
  unerreichbaren Fenstern. Test-Skalierungen 100/125/150 % werden über
  WebView-Zoom (`--fhcc-test-scale`) geprüft; die tatsächliche OS-DPI-
  Skalierung 125/150 % auf einem 100-%-Mini-PC ist eine offene Prüfung für
  Phase 04 (siehe Einschränkungen).

Fensterzustand: `window-state.json` im UI-Datenverzeichnis mit
`schemaVersion: 1` und `bounds {x,y,width,height,maximized,fullscreen}`.
Schreiben erfolgt atomar (Temp-Datei + Umbenennen), gedrosselt (300 ms) bei
Move/Resize und sofort beim Schließen/Verlassen. Unbekannte Schema-Versionen
oder beschädigtes JSON werden verworfen und führen zu Standardwerten; die
Datei wird dabei nicht als gültig interpretiert.

## 5. Rust-Kommandos (IPC nach außen)

| Kommando | Argumente (JS → Rust) | Ergebnis |
| --- | --- | --- |
| `app_info` | – | `{appVersion, protocolVersion, testPreview, platform}` |
| `engine_get_status` | – | Erfolgs-Envelope `{requestId, protocolVersion, data}` |
| `engine_get_overview` | – | Erfolgs-Envelope |
| `engine_get_modules` | – | Erfolgs-Envelope |
| `engine_get_diagnostics` | – | Erfolgs-Envelope |
| `engine_get_config` | – | Erfolgs-Envelope |
| `engine_save_config` | `expectedRevision`, `values` | Erfolgs-Envelope; validiert Objekt + 8-KiB-Limit lokal |
| `engine_test_event` | `eventType` | Erfolgs-Envelope; Allowlist von 7 Testereignissen |
| `engine_stop_test` | `confirm` | Erfolgs-Envelope; nur mit `STOP_TEST_ENGINE` |
| `window_minimize` | – | `null` |
| `window_toggle_maximize` | – | Boolean (neuer Zustand) |
| `window_toggle_fullscreen` | – | Boolean |
| `window_close` | – | `null` (in Tray ausblenden) |
| `window_show` | – | `null` |
| `app_quit` | – | `null` (Oberfläche beenden) |
| `test_mark_ready` | `route` | `null`; schreibt nur bei gesetztem Test-Harness-Pfad eine Bereitschaftsdatei |

Fehler werden als `CmdError` mit `code`, `message`, `requestId`, `retryable`
und optional `details` geliefert. Der Engine-Token, vollständige Antwortkörper
oder Dateipfade gelangen nie in Fehlermeldungen oder Logs. Die
Antwortvalidierung gegen die Zod-Schemas des Frontends findet zusätzlich in
`apps/desktop/src/api/desktop.ts` statt.

## 6. Sicherheit im Client

- **Capability:** `capabilities/default.json` gewährt nur `core:default` für
  das Fenster `main`. Es sind keine Plugins für Shell, Dateisystem, HTTP,
  Dialoge, Opener oder Prozessstart eingebunden; damit existieren keine
  generischen JS-APIs für diese Fähigkeiten.
- **CSP (Produktion):** `default-src 'self'; script-src 'self'; style-src
  'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' ipc:
  http://ipc.localhost; object-src 'none'; base-uri 'self'; form-action
  'self'; frame-src 'none'`. `withGlobalTauri` ist `false`.
- **Dev-CSP:** erlaubt zusätzlich Inline-Styles/-Skripte und den Vite-
  Dev-Server/WebSocket auf `127.0.0.1:1420` – nur für Debug-Builds.
- **Navigation:** `on_navigation` erlaubt ausschließlich `http://tauri.localhost`
  (Produktion), `tauri://localhost` (Nicht-Windows-Fallback), `about:blank`
  sowie im Debug-Build `http://127.0.0.1:1420`. Externe URLs, `https`,
  `file:`, `data:`, `javascript:` und andere Ports werden blockiert. Es gibt
  keinen externen Link-Opener; neue Fenster werden nicht zugelassen.
- **Engine-Kommunikation:** strikte Routen-/Methoden-Allowlist im Rust-Client,
  Zustandsdatei-Prüfung (Schema 1, 32-Zeichen-Mindesttoken, `testMode: true`,
  Protokollversion 1) vor jedem Request, Request-ID-Abgleich, begrenzte
  Antwortgröße (512 KiB), Zeitlimit 2,5 s, keine automatischen Retries im
  Client (Wiederholung steuert die Oberfläche mit begrenztem Backoff).
- **Website Studio (zukünftige Grenze):** Nicht vertrauenswürdige Webinhalte
  dürfen niemals im privilegierten App-WebView mit Zugriff auf die
  Tauri-Kommandos laufen. Vorgesehen ist ein getrennter, isolierter
  WebView-/Prozesskontext ohne Tauri-IPC, ohne Engine-Token und mit eigener
  CSP; die Umsetzung ist Phase 06+. In Phase 03 gibt es keine solchen Inhalte
  und keine `iframe`-/Fremd-Navigationsfreigabe.
- **Test-Harness:** Die `--fhcc-test-*`-Argumente sind strikt validiert
  (Größe 400–10000, Zoom 0,5–3,0, Routen-Allowlist, Dateipfad), gewähren
  keine zusätzlichen Rechte und sind nur für die reproduzierbaren Nachweise
  gedacht. Sie sind auch im Release-Build vorhanden (technische Vorschau),
  werden aber in Phase 04/05 entfernt oder hinter einen Build-Schalter gelegt.

## 7. Build und Entwicklung

| Zweck | Befehl (Repo-Wurzel) |
| --- | --- |
| Abhängigkeiten | `npm ci` (Workspaces, Node ≥ 24) |
| Nur Node-Pakete/Engine | `npm run build:node` |
| Frontend-Build | `npm run build -w @fhcc5/desktop` |
| Kompletter Release-Build (ohne Installer-Bundle) | `npm run build:app` |
| Rust-Tests | `npm run test:rust` |
| Entwicklungsmodus | `npm run dev -w @fhcc5/desktop` (Tauri CLI startet Vite auf `127.0.0.1:1420` und den Debug-Build) |
| Nur Tauri-CLI-Build | `npm run tauri -w @fhcc5/desktop build` (Bundle in `tauri.conf.json` derzeit deaktiviert) |

Wichtig: Der Produktionsmodus benötigt das Cargo-Feature `custom-protocol`
(Alias in `Cargo.toml`: `custom-protocol = ["tauri/custom-protocol"]`). Ohne
dieses Feature verhält sich ein reiner `cargo build --release` wie ein
Entwicklungs-Build (Dev-URL, kein eingebettetes Frontend). `npm run build:app`
und der CI-Job setzen `--features custom-protocol`. Die Tauri-CLI aktiviert
das Feature bei `tauri build` selbst. Ein praktischer Fehler in Phase 03
(leeres Fenster bei reinem `cargo build --release`) wurde dadurch erkannt und
behoben; der Nachweis steht in `reports/phase-03/practical-checks.json`.

Bundle: `bundle.active = false`, `targets = []` – in Phase 03 wird bewusst
kein Installer und kein Release veröffentlicht. Der Release-EXE lag lokal bei
ca. 3,68 MB (ohne Installer, ohne WebView2-Runtime, ohne Engine/Knoten; siehe
Abschlussbericht).

## 8. Bekannte Grenzen

- Kein Code-Signing/Timestamping (keine Release-Veröffentlichung).
- Tray-Menüaktionen „Anzeigen/Ausblenden/Beenden“ sind im Code und in
  Unit-Tests abgedeckt; die Tray-Erkennung wurde im Praxislauf versucht
  (Ergebnis in `practical-checks.json`). Ein automatisierter Klick auf das
  Tray-Menü ist nicht Teil des Harness – manuelle Prüfung durch den Owner
  bleibt für Phase 04 vorgemerkt.
- Kein Single-Instance-Schutz für die Oberfläche selbst (mehrere UI-Fenster
  sind möglich und getestet); die Engine bleibt durch ihren Lock eindeutig.
- Die Test-Harness-Argumente sind in der technischen Vorschau enthalten.
