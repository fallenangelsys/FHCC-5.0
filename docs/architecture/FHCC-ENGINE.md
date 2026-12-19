# FHCC 5.0 – FHCC Engine (Phase 03: synthetische Test-Engine)

Stand: Phase 03. Quellort: `apps/engine/src/`, Build `apps/engine/dist/`.
Die Engine-Grundlage bleibt **Node.js + Discord.js** (Owner-Entscheidung). In
Phase 03 existiert noch **keine** Discord-Anbindung und keine fachliche
Modullogik; die synthetische Test-Engine dient ausschließlich dem Nachweis der
tatsächlichen Desktop-, IPC- und Prozessarchitektur.

## 1. Aufgabe und Markierung

Die Test-Engine ist eindeutig als Testumgebung gekennzeichnet:

- Konsole: `FHCC 5.0 TEST-ENGINE – synthetisch, keine Discord-Verbindung`.
- HTTP-Daten: `testMode: true`, `environmentLabel: "TEST-ENGINE"`.
- Synthetische Serverübersicht (`test-guild`, 72 Mitglieder, Online unbekannt,
  12 Kanäle), keine Discord-Abfragen.
- Keine produktiven Tokens, keine Rollen-/Member-/Economy-Aktionen, keine
  produktive Datenbank, kein Autostart, keine Windows-Dienstregistrierung,
  keine Discord-Verbindung.

## 2. Start und Argumente (`args.ts`)

| Argument / Umgebung | Bedeutung |
| --- | --- |
| `--test-mode` oder `FHCC5_TEST_MODE=1` | **Pflichtfreigabe**; ohne sie verweigert die Engine den Start mit Exit-Code 2 |
| `--data-dir <pfad>` / `--data-dir=…` oder `FHCC5_DATA_DIR` | isoliertes Datenverzeichnis; Standard `%LOCALAPPDATA%/FHCC-5.0/dev` (Linux: `$XDG_DATA_HOME/fhcc5-dev` bzw. `~/.local/share/fhcc5-dev`) |
| `--port <0–65535>` / `--port=…` | optionaler Port; Standard `0` (ephemärer Port, nur `127.0.0.1`) |
| unbekanntes Argument | Fehler, Exit-Code 2 |

Exit-Codes: **0** kontrolliertes Beenden (Zustandsdatei und Lock entfernt);
**2** fehlende Testfreigabe/Argumentfehler; **3** bereits laufende Instanz für
dasselbe Datenverzeichnis (`ENGINE_ALREADY_RUNNING`); **70** simulierter
Absturz über Testereignis `crash` (Zustandsdatei bleibt absichtlich als
veraltete Verbindungsinformation liegen); **1** sonstiger Start-/Laufzeitfehler.

## 3. Lebenszyklus (`main.ts`)

1. Argumente parsen, Testmodus erzwingen.
2. Datenverzeichnis anlegen; Instanz-Lock erwerben (`instance-lock.ts`):
   unter Windows ein benutzergebundener Named Pipe
   (`\\.\pipe\fhcc5-engine-<hash des Datenverzeichnisses>`), unter POSIX eine
   Lock-Datei mit `O_EXCL` und PID-Prüfung. Ein zweiter Start für dasselbe
   Verzeichnis endet mit Exit-Code 3.
3. Rotierenden JSONL-Logger initialisieren (`logs/engine.log`, 256 KiB je
   Datei, 3 Rotationen, sensible Felder redigiert).
4. Konfiguration laden (`ConfigStore`), beschädigte/nicht unterstützte
   Konfiguration nur protokollieren, nie überschreiben.
5. Test-Engine-Zustand und Zufallstoken erzeugen (`randomBytes(32)` →
   base64url), HTTP-Server auf `127.0.0.1:0` starten.
6. Zustandsdatei `engine.json` atomar schreiben (Temp + Umbenennen,
   Benutzerrechte), dann Startmeldung ausgeben.
7. Signale `SIGINT`/`SIGTERM` lösen kontrolliertes Beenden aus
   (`gracefulShutdown(0)`): Server schließen, eigene Zustandsdatei nur bei
   passender Instanz-ID entfernen, Lock freigeben, Prozess beenden.
8. `POST /api/v1/shutdown` mit Bestätigung löst denselben Pfad aus (30 ms
   verzögert, damit die Antwort noch gesendet wird). Beim simulierten Absturz
   (`crash`) wird die Zustandsdatei **nicht** entfernt.

Die Oberfläche startet oder stoppt die Engine **nie automatisch**; jeder Start
erfolgt ausdrücklich durch den Benutzer bzw. im Test durch das Harness.

## 4. Lokale HTTP-Schnittstelle (`http-server.ts`)

Bindung ausschließlich `127.0.0.1` mit ephemärem Port. Jede Anfrage durchläuft
folgende Prüfungen, bevor eine Route ausgeführt wird:

1. **Remote-Adresse** muss Loopback sein (`127.0.0.1`, `::1`, `::ffff:127.0.0.1`).
2. **Kein Browser-Kontext:** `Origin`- und `Sec-Fetch-Site`-Header sind
   verboten (Webseiten im Browser können die Schnittstelle nicht aufrufen).
3. **Host-Kopf** muss exakt `127.0.0.1:<gebundener Port>` sein (DNS-Rebinding-
   Schutz).
4. **Authentifizierung:** `Authorization: Bearer <token>`; Vergleich über
   SHA-256-Hashes in konstanter Zeit.
5. **Request-ID:** `X-FHCC-Request-Id`, Format `^[A-Za-z0-9_-]{8,64}$`.
6. **Protokollversion:** `X-FHCC-Protocol-Version` muss `1` sein, sonst
   `ENGINE_INCOMPATIBLE_PROTOCOL` mit Details `{expected, received}`.
7. **Route/Methode:** Allowlist (siehe unten), sonst `NOT_FOUND` bzw.
   `METHOD_NOT_ALLOWED`.
8. **Inhalt:** Für `PUT`/`POST` ist `Content-Type: application/json`
   erforderlich; Körper maximal 64 KiB (`PAYLOAD_TOO_LARGE`); GET mit Körper
   ist `INVALID_REQUEST`.
9. **Idempotenz:** Für Mutationen wird ein Fingerabdruck aus Methode, Pfad und
   Rohtext gebildet. Gleiche Request-ID + gleicher Inhalt liefert die
   gespeicherte Antwort mit Header `X-FHCC-Idempotent-Replay: 1` (keine
   zweite Aktion); gleiche ID + anderer Inhalt → `REQUEST_ID_CONFLICT`.
   Einträge laufen nach 10 Minuten ab.
10. **Antworten:** `{requestId, protocolVersion, data}` mit
    `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`,
    `X-Content-Type-Options: nosniff`. Fehler:
    `{requestId, error:{code,message,details?}}` (ohne `protocolVersion`;
    Protokollkonflikt: HTTP 426 mit `ENGINE_INCOMPATIBLE_PROTOCOL`).

Antwortgröße wird vom Rust-Client auf 512 KiB begrenzt; die Engine begrenzt
Anfragen auf 64 KiB und Konfigurationsnutzlasten auf 8 KiB.

### Routen (Protokoll v1)

| Methode | Pfad | Zweck | Antwort `data` |
| --- | --- | --- | --- |
| GET | `/api/v1/status` | Dienststatus, Instanz, Laufzeit, Discord-Simulation, simulierter Fehler | `EngineStatusData` |
| GET | `/api/v1/overview` | synthetische Serverübersicht, Modulzähler, Warnhinweise | `EngineOverviewData` |
| GET | `/api/v1/modules` | Laufzeitzustände aller 33 Module | `{modules: ModuleRuntimeState[], note}` |
| GET | `/api/v1/config` | geladene Konfiguration (Revision, Werte) oder Fehler | `{config: ConfigDocument}` |
| PUT | `/api/v1/config` | Konfiguration speichern (`expectedRevision`, `values`) | `{config: ConfigDocument}`; `CONFIG_CONFLICT` bei veralteter Revision |
| GET | `/api/v1/diagnostics` | Laufzeit-/Prozessdaten, letzte Testereignisse, simulierte Zustände, Limits | `DiagnosticsData` |
| POST | `/api/v1/test-events` | kontrolliertes Testereignis (`type`) | `{accepted, type, discord, crashScheduled}` |
| POST | `/api/v1/shutdown` | kontrolliertes Beenden (`confirm: "STOP_TEST_ENGINE"`) | `{stopping: true}` |

**Testereignisse:** `discord.connecting`, `discord.connect`,
`discord.disconnect`, `discord.error`, `error.raise`, `error.clear`, `crash`.
Sie wirken ausschließlich auf den simulierten Zustand der Test-Engine.
Insbesondere `error.raise` setzt einen simulierten Fehler
(`SIMULATED_ERROR`), `crash` beendet den Prozess mit Code 70.

**Konfiguration:** `ConfigStore` (`packages/configuration`) speichert
`config.json` schema-versioniert (v1), atomar, mit `.bak`-Sicherung und
optimistischer Revision. Beschädigte oder nicht unterstützte Dateien werden
nie überschrieben und als `CONFIG_CORRUPT`/`CONFIG_UNSUPPORTED_VERSION`
gemeldet; Schreibfehler als `CONFIG_STORAGE_FAILED`.

## 5. Modulübersicht und fachliche Grenzen

Die Engine liefert für alle 33 registrierten Module:
`serviceState: "not_implemented"`, `availabilityState: "not_supported"`,
`activationState: "unknown"`, `storageState: "not_applicable"`, `error: null`.
Sie enthält keine Discord.js-Client-Instanz, keine Guild-Konfigurationen,
keine Economy-/Booster-/Verify-Logik und keine Halo-Aufrufe. Die bestehenden
fachlichen Sicherheitskorrekturen (Verify V5, Booster, Economy usw.) bleiben
verbindliche Anforderungen für die späteren Phasen und werden hier weder neu
implementiert noch verändert.

## 6. Protokollierung und Diagnose

`RotatingLogger` (`packages/diagnostics/src/logger.ts`) schreibt JSONL mit
`ts`, `level`, `source`, `message`, optional `correlationId` (Request-ID) und
`data`. Rotation bei 256 KiB, maximal 3 Dateien; sensible Schlüssel (Token,
Passwörter, Secrets, Authorization usw.) werden vor dem Schreiben redigiert.
Protokolliert werden u. a. Start, jede verarbeitete/fehlgeschlagene Anfrage
(Methode, Pfad, Status, Request-ID – **ohne** Token oder Körperinhalte),
Konfigurationswarnungen, Shutdown und Absturz. Das Praxis-Harness nutzt diese
Logeinträge, um Verbindungs- und Wiederverbindungszeiten zu messen.

## 7. Tests der Engine

- Vitest (`apps/engine/test/engine.test.ts`): API-Contracts, Validierung,
  Testmodus, Idempotenz, Konfigurationsfehler, Test-Engine-Zustände.
- Node-Prozesstests (`tests/phase03/engine-process.test.mjs`, 5 Tests):
  Verweigerung ohne Testmodus, Einzelinstanz + kontrolliertes Beenden,
  Absturz mit stale Zustandsdatei + neuer Token nach Neustart, IPC-Schutz
  gegen den echten Prozess (fehlender/falscher Token → 401, `Origin` und
  `Sec-Fetch-Site` → 403, falscher `Host` → 400), Protokollversionskonflikt
  (426).
- Rust-Integrationstest (`engine_client.rs`): startet die echte Node-Engine,
  prüft Status, 33 Module, Konfigurationsspeichern, Konflikt,
  Testereignis, kontrolliertes Beenden und Entfernen der Zustandsdatei.
- SQLite-Prüfung (`sqlite-check.ts`, `npm run phase03:sqlite`) – siehe
  [DATA-LAYER.md](DATA-LAYER.md).

## 8. Weg zur späteren produktiven Engine (nicht Phase 03)

Die spätere Engine bleibt Node.js/Discord.js und übernimmt die bestehenden
fachlichen Sicherheitskorrekturen. Vorgesehen: modulare Engine-Struktur je
Modul, Konfigurations- und Datenzugriff über SQLite mit Schema-Versionierung
und Migrationen, Credential-Zugriff über DPAPI im Benutzerkontext,
Halo/Ollama-Anbindung, echte Discord-Ereignisverarbeitung, Auftrags-/
Idempotenzverarbeitung, Diagnose- und Logkonzept wie hier beschrieben. Der
Übergang von der Test-Engine zur produktiven Engine ist eine bewusste
Phase-05/07-Entscheidung; Phase 03 liefert dafür Verträge, Prozessmodell und
Sicherheitsgrenzen.
