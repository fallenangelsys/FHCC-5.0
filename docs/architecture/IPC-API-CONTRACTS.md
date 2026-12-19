# FHCC 5.0 – IPC- und API-Verträge

Stand: Protokollversion **1**, API-Version `v1`, App-Version `0.3.0`.
Verbindliche Quelle: `packages/contracts/src/{protocol,api}.ts` sowie
`apps/desktop/src-tauri/src/engine_client.rs`.

## 1. Verfahrensvergleich und Auswahl

| Verfahren | Eignung | Bewertung |
| --- | --- | --- |
| **Authentifiziertes Loopback-HTTP** (gewählt) | Jeder Request mit Bearer-Token, Request-ID, Protokoll-Header; einfache, typisierte JSON-Verträge; integrierte Zeitlimits/Größenlimits; gute Testbarkeit mit Fake-Server und echter Engine; plattformübergreifend | **Gewählt.** Der Token bleibt im Rust-Client; das Frontend sieht nur Tauri-Kommandos. Kein CORS, keine Browser-Erreichbarkeit (Origin-Verbot, Host-Bindung, Loopback-Bindung). |
| Windows Named Pipes | Native, schützbar über DACL; kein Port; gute lokale Isolierung; aber plattformabhängig, mehr Boilerplate für Zeitlimits/Stream-Rahmung/JSON-Trennung, Berechtigungssetzung in Rust aufwendig, schlechter mit Node zu testen | Nicht für den Datenweg gewählt; **wird als benutzergebundener Single-Instance-Lock der Engine verwendet** (`instance-lock.ts`). |
| WebSocket | Bidirektional, aber zusätzliche Handshake-/Frame-Komplexität, keine Vorteile für Request/Response in Phase 03 | Verworfen (bleibt Option für spätere Push-Ereignisse). |
| stdio-Pipes (UI startet Engine als Kindprozess) | Kein Netzwerkport; koppelt aber den Engine-Lebenszyklus an die UI (UI-Abbruch beendet Engine bzw. verwaist) und widerspricht dem unabhängigen Hintergrunddienst | Verworfen. |
| Shared Memory / COM / gRPC | Unverhältnismäßig für Phase 03; gRPC bringt Toolchain- und Build-Abhängigkeiten | Verworfen. |

**Begründung der Auswahl.** Die Anforderungen – lokale Zugriffsbeschränkung,
Authentifizierung, typisierte Nachrichten, versionierter Vertrag,
Eingabe-/Antwortvalidierung, Request-IDs, Timeouts, Fehlercodes, kontrollierte
Wiederverbindung, Schutz vor veralteten Antworten und doppelten Aktionen,
Größenlimits, keine Netzwerk-Erreichbarkeit – lassen sich mit Loopback-HTTP
vollständig und transparent abbilden. Der Rust-Client ist die einzige Stelle,
die Port und Token kennt; er liest `engine.json` bei jeder Anfrage neu, sodass
veraltete Verbindungsdaten nach einem Engine-Neustart automatisch verworfen
werden. Das Frontend kann weder beliebige Shell-Befehle noch SQL ausführen oder
die Engine direkt ansprechen (CSP `connect-src 'self' ipc: http://ipc.localhost`,
keine Netzwerk-APIs im Frontend, keine Plugins).

## 2. Kanonische Protokollkonstanten

| Konstante | Wert |
| --- | --- |
| `PROTOCOL_VERSION` | `1` (Header `X-FHCC-Protocol-Version`, Envelope-Feld `protocolVersion`, `engine.json`-Feld `protocolVersion`) |
| `API_VERSION` | `v1` (Pfadpräfix `/api/v1`) |
| `APP_VERSION` | `0.3.0` |
| `HEADERS.authorization` | `authorization` (Bearer-Token, 32 Byte base64url = 43 Zeichen) |
| `HEADERS.requestId` | `x-fhcc-request-id`, Muster `^[A-Za-z0-9_-]{8,64}$` |
| `HEADERS.protocolVersion` | `x-fhcc-protocol-version` |
| `HEADERS.idempotentReplay` | `x-fhcc-idempotent-replay: 1` (nur Antwort bei Wiederholung) |
| `LIMITS.maxBodyBytes` | 65 536 (64 KiB) |
| `LIMITS.maxResponseBytes` | 524 288 (512 KiB, im Rust-Client erzwungen) |
| `LIMITS.maxConfigBytes` | 8 192 (8 KiB, Frontend und Rust) |
| `LIMITS.maxRequestIdLength` | 64 |
| `SHUTDOWN_CONFIRMATION` | `STOP_TEST_ENGINE` |
| `ENGINE_INSTANCE_EXIT_ALREADY_RUNNING` | 3 |

Jede Änderung an Pfaden, Headern, Envelope-Feldern oder Semantik ist eine
Vertragsänderung und erfordert eine neue `PROTOCOL_VERSION` (sowie neue
Schemas). Innerhalb von Version 1 sind nur rückwärtskompatible Ergänzungen
zulässig; unbekannte Felder werden von den Zod-Schemas abgewiesen
(`.strict()`), sodass ein stiller Vertragsbruch auffällt.

## 3. Nachrichtenformat

**Erfolg (HTTP 200):**

```json
{
  "requestId": "6f1c2c3e-8a4e-4b7e-9d0e-1a2b3c4d5e6f",
  "protocolVersion": 1,
  "data": { }
}
```

**Fehler (HTTP 4xx/5xx):**

```json
{
  "requestId": "6f1c2c3e-8a4e-4b7e-9d0e-1a2b3c4d5e6f",
  "error": {
    "code": "CONFIG_CONFLICT",
    "message": "Konfiguration wurde inzwischen geändert.",
    "details": { "currentRevision": 2 }
  }
}
```

Das Fehler-Envelope enthält `requestId` und `error` (ohne `protocolVersion`).
Der Rust-Client prüft bei jeder 2xx-Antwort: gültiges JSON, `requestId`
identisch mit der gesendeten ID, `protocolVersion == 1`, kein `error`-Objekt,
`data` vorhanden. Abweichungen ergeben `ENGINE_BAD_RESPONSE` bzw.
`ENGINE_INCOMPATIBLE_PROTOCOL`. Nicht-2xx-Antworten werden anhand des
Fehlercodes im Envelope und des HTTP-Status abgebildet; unlesbare
Fehlerkörper ergeben einen generischen Code mit HTTP-Status in `details`.
Einen Protokollkonflikt meldet die Engine mit HTTP 426 und
`error.code: ENGINE_INCOMPATIBLE_PROTOCOL`.

## 4. Endpunkte und Datenverträge

| Methode | Pfad | Anfrage | `data` bei Erfolg |
| --- | --- | --- | --- |
| GET | `/api/v1/status` | – | `EngineStatusData` |
| GET | `/api/v1/overview` | – | `EngineOverviewData` |
| GET | `/api/v1/modules` | – | `{ modules: ModuleRuntimeState[], note: string }` |
| GET | `/api/v1/config` | – | `{ config: ConfigDocument }` |
| PUT | `/api/v1/config` | `{ expectedRevision: number, values: ConfigValues }` | `{ config: ConfigDocument }` |
| GET | `/api/v1/diagnostics` | – | `DiagnosticsData` |
| POST | `/api/v1/test-events` | `{ type: TestEventType }` | `{ accepted: true, type, discord, crashScheduled }` |
| POST | `/api/v1/shutdown` | `{ confirm: "STOP_TEST_ENGINE" }` | `{ stopping: true }` |

`EngineStatusData` enthält u. a. `testMode: true`,
`environmentLabel: "TEST-ENGINE"`, `instanceId`, `pid`, `engineVersion`,
`protocolVersion: 1`, `startedAt`, `uptimeMs`, `lifecycle: "running" |
"stopping"`, `discord { state, lastChangedAt, detail }` und `simulatedError`.
`modules` enthält je Modul `moduleId`, `serviceState`, `availabilityState`,
`activationState`, `storageState`, `error`. Die vollständigen Schemas stehen
in `packages/contracts/src/api.ts` (Zod) und sind die einzige Quelle für
Frontend-Validierung und Typprüfung.

## 5. Fehlercodes

Die kanonische Liste `ERROR_CODES` umfasst:

- **Sicherheit/Transport:** `UNAUTHORIZED`, `FORBIDDEN_ORIGIN`, `BAD_HOST`,
  `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `NOT_FOUND`,
  `METHOD_NOT_ALLOWED`, `INVALID_REQUEST`, `INVALID_REQUEST_ID`,
  `INVALID_PROTOCOL_VERSION`, `ENGINE_INCOMPATIBLE_PROTOCOL`,
  `REQUEST_ID_CONFLICT`.
- **Konfiguration:** `CONFIG_VALIDATION`, `CONFIG_CONFLICT`, `CONFIG_CORRUPT`,
  `CONFIG_UNSUPPORTED_VERSION`, `CONFIG_STORAGE_FAILED`.
- **Test-Engine:** `TEST_EVENT_INVALID`, `SHUTDOWN_CONFIRMATION_REQUIRED`,
  `ENGINE_ALREADY_RUNNING`.
- **Client/Verbindung:** `ENGINE_STATE_MISSING`, `ENGINE_STATE_INVALID`,
  `ENGINE_UNAVAILABLE`, `ENGINE_TIMEOUT`, `ENGINE_BAD_RESPONSE`,
  `ENGINE_TRANSPORT`, `ENGINE_UNSUPPORTED_MODE`, `ENGINE_AUTH_FAILED`,
  `ENGINE_PAYLOAD_TOO_LARGE`, `ENGINE_HTTP_ERROR`, `ENGINE_ERROR`,
  `UI_BRIDGE_ERROR`, `UI_WINDOW_ERROR`, `UI_TEST_HARNESS_ERROR`,
  `UNSUPPORTED_FEATURE`, `INTERNAL_ERROR`.

Retry-fähig (`retryable: true`) sind ausschließlich `ENGINE_UNAVAILABLE`,
`ENGINE_TIMEOUT`, `ENGINE_TRANSPORT`, `ENGINE_STATE_MISSING`,
`ENGINE_STATE_INVALID`, `UI_BRIDGE_ERROR` (plus HTTP-5xx-Fehler im
Rust-Client). Alle anderen Fehler sind nicht automatisch wiederholbar.
Benutzertexte und technische Details sind getrennt
([ERROR-STATUS-MODEL.md](ERROR-STATUS-MODEL.md)).

HTTP-Zuordnungen der Engine: 400 `INVALID_REQUEST`, `INVALID_REQUEST_ID`,
`INVALID_PROTOCOL_VERSION`, `BAD_HOST`, `CONFIG_VALIDATION`,
`TEST_EVENT_INVALID`, `SHUTDOWN_CONFIRMATION_REQUIRED`; 401 `UNAUTHORIZED`;
403 `FORBIDDEN_ORIGIN`; 404 `NOT_FOUND`; 405 `METHOD_NOT_ALLOWED`; 409
`CONFIG_CONFLICT`, `CONFIG_CORRUPT`, `CONFIG_UNSUPPORTED_VERSION`,
`REQUEST_ID_CONFLICT`; 413 `PAYLOAD_TOO_LARGE`; 415
`UNSUPPORTED_MEDIA_TYPE`; 426 `ENGINE_INCOMPATIBLE_PROTOCOL`; 500
`CONFIG_STORAGE_FAILED`, `INTERNAL_ERROR`. Der Client wertet primär den
Fehlercode im Envelope aus.

## 6. Schutz gegen doppelte Aktionen und verspätete Antworten

- **Doppelte Aktionen:** Jede Mutation trägt eine eindeutige Request-ID. Die
  Engine speichert für 10 Minuten Fingerabdruck und Antwort. Eine Wiederholung
  mit derselben ID und demselben Inhalt liefert die gespeicherte Antwort
  (`X-FHCC-Idempotent-Replay: 1`), ohne die Aktion erneut auszuführen; gleiche
  ID mit anderem Inhalt wird mit `REQUEST_ID_CONFLICT` abgewiesen. Der
  Rust-Client erzeugt pro Aufruf eine neue UUID v4; das Frontend wiederholt
  fehlgeschlagene Mutationen nicht automatisch (nur der Benutzer kann erneut
  auslösen; die Bestätigungs- und Versionsprüfung verhindert Doppelwirkungen).
- **Verspätete Antworten:** Im Frontend verwerfen Generationszähler in
  `EngineProvider` und `useResource` Antworten älterer Anfragen; die
  Engine-Instanz-ID (`instanceEpoch`) erkennt Neustarts. Im Rust-Client wird
  die Antwort-ID gegen die Request-ID geprüft; eine verspätete Antwort auf
  eine alte Anfrage kann nie als Antwort auf eine neue Anfrage gelten, weil
  jede Anfrage eine eigene HTTP-Verbindung/Anfrage mit eigener ID ist.
- **Timeouts:** Rust 2,5 s pro Anfrage (Gesamtzeit inkl. Verbindung/Lesen);
  die Oberfläche abortet nicht aktiv, verwirft aber bei Zeitüberschreitung die
  Generation und plant den nächsten Poll mit Backoff. Ein hängender Request
  kann die Oberfläche nicht blockieren, weil `getStatus` asynchron läuft und
  der Rust-Client das Zeitlimit erzwingt.
- **Größenlimits:** Request 64 KiB, Antwort 512 KiB, Konfiguration 8 KiB;
  Überschreitung wird vor dem Senden (Konfiguration) bzw. beim Lesen
  (Antwort) abgewiesen.

## 7. Verbindungsdaten (`engine.json`)

Die Engine schreibt atomar in ihr Datenverzeichnis:

```json
{
  "schemaVersion": 1,
  "instanceId": "<uuid>",
  "pid": 1234,
  "port": 50000,
  "token": "<32 Byte base64url, pro Start neu>",
  "protocolVersion": 1,
  "startedAt": "2026-12-18T22:00:00.000Z",
  "testMode": true
}
```

Der Rust-Client akzeptiert nur `schemaVersion == 1`, nichtleere `instanceId`,
`pid > 0`, `port > 0`, `token.length >= 32`, `testMode == true` und
`protocolVersion == 1`. Fehlt die Datei → `ENGINE_STATE_MISSING`; ist sie
beschädigt/unvollständig → `ENGINE_STATE_INVALID`; ist die Protokollversion
fremd → `ENGINE_INCOMPATIBLE_PROTOCOL` (ohne Netzwerkzugriff); ist
`testMode` falsch → `ENGINE_UNSUPPORTED_MODE`. Die Datei wird **nie
gecacht**: Nach einem Engine-Neustart werden alte Ports/Tokens automatisch
verworfen. Die Zustandsdatei wird beim kontrollierten Beenden nur entfernt,
wenn die Instanz-ID noch zur eigenen Instanz passt; nach einem Absturz bleibt
sie als „veraltet“ liegen und wird von der Oberfläche als nicht erreichbar
erkannt.

## 8. Tauri-Kommandos als Außengrenze

Das Frontend sieht nur die 16 in [DESKTOP-CLIENT.md](DESKTOP-CLIENT.md)
gelisteten Kommandos. Davon sind 8 Engine-Kommandos (`engine_get_*`,
`engine_save_config`, `engine_test_event`, `engine_stop_test`), die ein
validiertes Erfolgs-Envelope zurückgeben, sowie `app_info`, sechs
Fenster-/App-Kommandos und `test_mark_ready`. Der Rust-Client erzwingt
zusätzlich eine feste Routen-/Methoden-Allowlist und die Mutations-Allowlist
für Testereignisse; ein manipuliertes Frontend kann keine anderen lokalen
Pfade, Methoden oder Testereignisse aufrufen. SQL, Shell oder Dateisystem sind
über die Brücke nicht erreichbar.

## 9. Kompatibilität und Versionierung

- **Protokollversion** (`protocolVersion`, Header, Pfad `v1`): vertragliche
  Gesamtversion; inkompatible Engines werden vor jedem Request abgelehnt.
- **Konfigurations-Schema** (`schemaVersion: 1`): eigene Versionierung;
  unbekannte Versionen werden nicht überschrieben und als Fehler gemeldet.
- **Engine-Zustandsdatei** (`schemaVersion: 1`): eigene Versionierung;
  unpassende Version gilt als ungültig.
- **App-Version** (`0.3.0`): rein informativ; ein App-Update ohne
  Protokolländerung bleibt kompatibel. Ein Engine-Update mit neuer
  Protokollversion erfordert ein gemeinsames Update von Client und Engine
  (später über Installer/Update-Kanal; Phase 03 hat bewusst keinen Updater).
