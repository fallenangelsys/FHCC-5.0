# FHCC 5.0 – Fehler-, Status- und Diagnosemodell

Stand: Phase 03. Quellen: `packages/contracts/src/api.ts`,
`packages/diagnostics/src/index.ts`, `packages/diagnostics/src/logger.ts`,
`apps/desktop/src-tauri/src/error.rs`.

## 1. Grundregeln

1. **Erreichbarer Prozess ≠ aktive Discord-Verbindung.** „Engine aktiv“ und
   „Discord verbunden/getrennt/Verbindungsversuch“ sind getrennte Achsen.
2. **Fehlender Wert ≠ 0.** Fehlende Zahlen/Texte erscheinen als „Unbekannt“,
   nie als `0` oder leerer Erfolg.
3. **Fehlgeschlagener Abruf ≠ gestoppt/deaktiviert.** Ein Fehler markiert die
   Ressource als `error`/`stale`/`unknown`, nicht als erfolgreich oder
   „deaktiviert“.
4. **Keine Erfolgsmeldung ohne Bestätigung.** Die Oberfläche meldet Erfolg
   nur nach gültiger, bestätigter Serverantwort.
5. **Unbekannte Zustände bleiben ausdrücklich unbekannt** (`unknown`),
   insbesondere Laufzeitzustände der 33 nicht implementierten Module.

## 2. Statusdimensionen

| Dimension | Werte | Bedeutung |
| --- | --- | --- |
| `uiActive` / `uiVisibility` | `visible`, `minimized`, `hidden_to_tray` | Oberfläche aktiv; Sichtbarkeit getrennt von Engine-Status |
| `engineProcess` | `running`, `stopped`, `starting`, `stopping`, `unreachable`, `incompatible`, `unknown` | Prozess-/Verbindungszustand der Engine; `starting`/`stopping` sind für die spätere Engine vorbereitet, in Phase 03 liefert die Engine `running` bzw. `lifecycle: stopping` |
| `discord` | `connected`, `disconnected`, `connecting`, `error`, `unknown` | Nur aussagekräftig, wenn `engineProcess === 'running'`; sonst `unknown` |
| `dataFreshness` | `fresh`, `stale`, `unknown` | `fresh`, wenn die letzte erfolgreiche Statusantwort ≤ 10 s alt ist; `stale` bei älteren/fehlgeschlagenen Daten; `unknown`, wenn nie Daten vorlagen |
| `support` | `supported`, `not_supported`, `unknown` | Funktionsunterstützung (Phase 03: vieles `not_supported`) |
| `simulatedError` | `null` oder `{code, message}` | Nur Test-Engine: über Testereignis `error.raise`/`error.clear` |

**Ableitungsregeln (`deriveEngineProcessState`):**

- Engine-Status vorhanden → `running` (bzw. `stopping` bei
  `lifecycle !== 'running'`).
- Fehler `ENGINE_INCOMPATIBLE_PROTOCOL`/`INVALID_PROTOCOL_VERSION` →
  `incompatible`.
- Fehler `ENGINE_STATE_MISSING` → `stopped` („Engine gestoppt“); das Fehlen
  der Zustandsdatei ist der Normalzustand einer nicht gestarteten Engine.
- `ENGINE_UNAVAILABLE`, `ENGINE_TIMEOUT`, `ENGINE_TRANSPORT`,
  `ENGINE_STATE_INVALID`, `ENGINE_BAD_RESPONSE` → `unreachable`.
- Sonst `lifecycleHint` oder `unknown`.

`deriveDiscordState` liefert `unknown`, solange die Engine nicht `running` ist.
`describeStatus` erzeugt die konsistente Überschrift (z. B. „Engine aktiv –
Discord getrennt“ mit Ton `warn`, „Engine aktiv – simulierter Fehler“ mit
`error`, „Engine nicht erreichbar“ mit `warn`, „Engine gestoppt“ mit
`neutral`). Dadurch stellen alle Ansichten den Zustand gleich dar.

**Ressourcenzustände (`AsyncResource<T>`):**

| Zustand | Felder | Anzeige |
| --- | --- | --- |
| `loading` | – | „Lade …“ |
| `ready` | `data`, `receivedAt` | Daten + Datenfrische |
| `stale` | `data \| null`, `receivedAt \| null`, `reason` | „Veraltet“-Hinweis; alte Daten bleiben sichtbar, klar markiert |
| `error` | `error`, `data \| null`, `receivedAt \| null` | Benutzerfehler + technische Details/Request-ID |
| `unavailable` | `reason` | „Nicht verfügbar“ (z. B. Funktion nicht unterstützt) |
| `unknown` | `reason` | „Unbekannt“ (z. B. Modullaufzeit ohne Engine) |

## 3. Strukturierte Fehler

`StructuredError` (Frontend/Diagnostics):

```ts
{
  code: ErrorCode | 'UNKNOWN';
  message: string;       // technische Nachricht (Diagnose)
  userMessage: string;   // deutscher Benutzertext, getrennt vom technischen Detail
  retryable: boolean;
  requestId: string | null;
  source: 'ui' | 'bridge' | 'engine' | 'network' | 'unknown';
  details?: unknown;     // nur unkritische Zusatzinfos, nie Geheimnisse
}
```

Rust `CmdError` (Tauri-Grenze): `{code, message, requestId, retryable,
details?}`. Die Code-Liste ist kanonisch in `packages/contracts`
(`ERROR_CODES`) und in [IPC-API-CONTRACTS.md](IPC-API-CONTRACTS.md) §5
dokumentiert; Benutzertexte liegen zentral in `USER_MESSAGES`
(`packages/diagnostics`). Ein unbekannter Code wird als „Technischer Fehler
(CODE)“ mit `retryable: false` behandelt, nicht verschwiegen.

**Retry-Strategie:** Nur `retryable`-Fehler werden wiederholt, und nur
kontrolliert:

- Status-Polling: Intervall startet bei 2 s; nach Fehlern wächst es um Faktor
  1,5 bis maximal 10 s (2 → 3 → 4,5 → 6,75 → 10 s). Nach Erfolg zurück auf
  2 s.
- Mutationen (Konfiguration speichern, Testereignisse, Shutdown) werden
  **nie** automatisch wiederholt. Der Benutzer kann bewusst erneut auslösen;
  Idempotenz-IDs und `expectedRevision` verhindern Doppelwirkungen.
- Keine Endlos-Wiederholung: Das Polling ist ein fester, gedrosselter
  Hintergrundrhythmus; Fehler werden nicht in einer engen Schleife
  wiederholt. Ein Generationszähler verwirft verspätete Antworten.

## 4. Diagnose und Protokollierung

- **JSONL-Logger** (`RotatingLogger`): Felder `ts` (UTC), `level`, `source`,
  `message`, optional `correlationId` (Request-ID), `data`. Größenlimit
  standardmäßig 256 KiB pro Datei, 3 Dateien (Rotation `.1`, `.2`), keine
  unbegrenzten Logs.
- **Redaktion:** `redactSecrets`/`redactValue` ersetzen Werte hinter
  Schlüsseln wie `token`, `password`, `secret`, `authorization`, `apiKey`,
  `credential` durch `[REDACTED]` und maskieren bekannte Token-Muster in
  Texten, auch in verschachtelten Strukturen. Nachrichten werden auf 1024
  Zeichen begrenzt.
- **Engine-Logs:** Start, verarbeitete/abgelehnte Anfragen (Methode, Pfad,
  Status, Request-ID – ohne Token/Körper), Konfigurationswarnungen, Shutdown,
  Absturz. Die Korrelations-ID ist die `X-FHCC-Request-Id`, die auch der
  Rust-Client in Fehlern und die Oberfläche in der Diagnose zeigt.
- **UI-Fehler:** `ErrorBoundary` je Route fängt Renderfehler ab, zeigt
  Benutzertext, technische Details und „Ansicht erneut versuchen“; ein Fehler
  in einem Bereich stürzt nicht die gesamte App ab. Einzelne fehlgeschlagene
  Abrufe (z. B. Module) lassen die Shell und andere Ansichten funktionsfähig.
- **Keine Geheimnisse in Logs/Fehlern:** Der Engine-Token, HTTP-Header,
  Request-Körper und Credential-Inhalte werden nie protokolliert oder in
  Fehlermeldungen übernommen.

## 5. Tests und Nachweise

- `packages/diagnostics/test/diagnostics.test.ts` (6 Tests): Fehlertexte,
  Retry-Flags, Ableitungen für Engine/Discord/Frische, `describeStatus`,
  Redaktion, Rotation/Größenlimit.
- Engine-Tests: Fehler-Envelopes, Request-ID-Korrelation, Protokollmismatch,
  Idempotenzkonflikt, ungültige Eingaben.
- Rust-Tests: Fehlerabbildung (Timeout, Transport, unerreichbar, ungültige
  Antwort, Protokollmismatch), Zeitüberschreitung.
- Frontend-Tests: Fehlergrenze, Offline-Zustände, verspätete Antworten,
  Stale-Markierung, kein Erfolg bei Speicherfehler/Konflikt, simulierte
  Fehleranzeige.
- Praxis: Screenshots `state-engine-stopped-dashboard/-modules`,
  `state-engine-crashed`, `state-incompatible-protocol`,
  `state-corrupt-state-file`, `state-simulated-error`.

## 6. Offene Punkte

- Ein eigener rotierender UI-Logger (Frontend-Fehler/Diagnose) ist für
  Phase 04/05 vorgesehen; aktuell liegen UI-Fehler nur im Speicher und in
  sichtbaren Ansichten vor.
- Die spätere Engine muss `starting`/`stopping`-Übergänge tatsächlich melden;
  die Verträge sind vorbereitet, die Test-Engine liefert sie nicht.
- Fehlercode-Erweiterungen erfordern eine Pflege der zentralen Liste und der
  Benutzertexte; ein unbekannter Code wird bewusst nicht als bekannten Code
  umgedeutet.
