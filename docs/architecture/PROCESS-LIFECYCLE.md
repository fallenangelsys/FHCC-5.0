# FHCC 5.0 – Prozess- und Lebenszyklusmodell

Stand: Phase 03. Umsetzung: eigener Engine-Prozess (Node.js) unabhängig von
der Tauri-Oberfläche; Nachweise in `reports/phase-03/practical-checks.json`
und `tests/phase03/engine-process.test.mjs`.

## 1. Anforderung

Die Oberfläche und der Bot-Dienst müssen getrennt sein: Die Engine soll
weiterlaufen, wenn die Oberfläche geschlossen oder beendet wird; die
Oberfläche soll ohne Engine vollständig bedienbar sein, sich nach einem
Engine-Neustart mit neuen Verbindungsdaten wieder verbinden und nach einem
Absturz nutzbar bleiben. Ein zweiter UI-Start darf keine zweite Engine
erzeugen. Es gibt in Phase 03 **keine** Registrierung von Windows-Diensten
oder Autostart-Aufgaben und keinen automatischen Start eines produktiven Bots.

## 2. Verglichene Windows-Prozessmodelle

| Modell | Vorteile | Nachteile / Risiken für FHCC 5.0 | Bewertung |
| --- | --- | --- | --- |
| **Windows-Dienst** (Service Control Manager) | Start vor Anmeldung, Neustartverwaltung, läuft ohne UI | Läuft im Session-0-Kontext bzw. unter einem Dienstkonto: DPAPI-`CurrentUser`-Geheimnisse des angemeldeten Benutzers sind nicht ohne Weiteres entschlüsselbar; Bot müsste unter System-/Dienstkonto laufen (falsche Benutzerbindung, Rechteausweitung); Dienstinstallation erfordert Adminrechte; widerspricht Phase-03-Verbot der Dienstregistrierung | **Nicht gewählt.** Für eine spätere Phase nur als Option prüfen, falls ein Betrieb ohne Benutzeranmeldung gefordert wird – dann mit separater Credential-Strategie (z. B. Dienstkonto + DPAPI LocalMachine + ACL, was zusätzliche Härtung erfordert). |
| **Eigener Benutzerprozess** (gewählt) | Läuft im angemeldeten Benutzerkontext, damit DPAPI-`CurrentUser` und `%LOCALAPPDATA%`-Daten später direkt nutzbar sind; keine Adminrechte; unabhängig vom UI-Lebenszyklus; sauber überwacht/neu gestartet werden kann; kein Dienst, kein Autostart | Start muss ausdrücklich erfolgen (Phase 03); kein automatischer Start vor Anmeldung; Lebenszyklusverwaltung (späterer Autostart/Neustart) ist Phase 05+ | **Gewählt für Phase 03.** Entspricht der Owner-Entscheidung „unabhängiger Hintergrunddienst“ ohne Systemeingriff. |
| **UI startet Engine als Kindprozess** | Einfach; stdio-Pipes möglich | Lebenszyklus an UI gekoppelt; UI-Abbruch würde Engine beenden oder verwaist lassen; widerspricht Szenario C/A; Fenster schließen würde Bot stoppen | Verworfen. |
| **Ein Prozess (UI + Engine kombiniert)** | Geringste Prozesszahl | Kein unabhängiger Betrieb; UI-Absturz beendet Bot; widerspricht Kernanforderung | Verworfen. |
| Geplanter Task / Autostart | Benutzerkontext möglich | Systemänderung, in Phase 03 ausdrücklich verboten; Entscheidung über Autostart ist offen | Nicht in Phase 03; Phase 05+ mit Owner-Entscheidung. |

**Entscheidung:** Die Engine ist ein **separater Benutzerprozess**, der
ausschließlich mit `--test-mode` (bzw. später ausdrücklich freigegeben) startet
und **nie** von der Oberfläche automatisch gestartet oder gestoppt wird. Der
frühere Prototyp-Ansatz „Tauri startet Node als Sidecar“ wurde bewusst
verlassen. Die Engine-Instanz wird über einen benutzergebundenen Named-Pipe-
Lock je Datenverzeichnis geschützt; ein zweiter Start endet mit Exit-Code 3.

## 3. Zustandsmaschine der Engine

```mermaid
stateDiagram-v2
  [*] --> Gestartet: node main.js --test-mode
  Gestartet --> Verweigert: ohne --test-mode / Arg-Fehler (Exit 2)
  Gestartet --> Blockiert: Lock bereits belegt (Exit 3)
  Gestartet --> Laeuft: Lock + Server + engine.json geschrieben
  Laeuft --> Laeuft: GET/PUT/POST (idempotent, protokolliert)
  Laeuft --> Stopping: POST /shutdown (confirm) oder SIGINT/SIGTERM
  Stopping --> [*]: Server zu, engine.json entfernt, Lock frei (Exit 0)
  Laeuft --> Abgestuerzt: Testevent crash oder uncaughtException
  Abgestuerzt --> [*]: Exit 70/1, engine.json bleibt ggf. als stale liegen
```

Nach einem Absturz bleibt `engine.json` mit alter `instanceId`, altem Port und
altem Token liegen. Der Rust-Client liest die Datei bei jeder Anfrage neu:
Zunächst schlägt die Verbindung fehl (`ENGINE_UNAVAILABLE`,
`retryable`), die Oberfläche zeigt „Engine nicht erreichbar“ und markiert
vorhandene Daten als veraltet. Startet die Engine erneut, überschreibt sie
`engine.json` atomar mit neuer Instanz-ID, neuem Port und neuem Token; der
nächste Poll des Rust-Clients liest die neuen Daten und verbindet sich ohne
Neustart der Oberfläche. Die Oberfläche erkennt den Instanzwechsel
(`instanceEpoch`) und setzt den Wiederverbindungszähler.

## 4. Trennung der drei Aktionen

| Aktion | Auslöser | Wirkung auf Oberfläche | Wirkung auf Engine |
| --- | --- | --- | --- |
| **Fenster schließen** | Titelleisten-X, `window_close`, Tray „Ausblenden“ | Fenster wird verborgen; Prozess und Tray bleiben aktiv; Fensterzustand wird gespeichert | **keine** – Engine läuft weiter |
| **Desktop-Anwendung beenden** | `app_quit`, Tray „Oberfläche beenden“ | Oberfläche wird beendet (Exit 0); Fensterzustand gespeichert | **keine** – Engine läuft weiter |
| **Engine stoppen** | Nur `engine_stop_test` mit `confirm = STOP_TEST_ENGINE` (Diagnose-Seite, Checkbox-Bestätigung) oder manuelles Beenden des Engine-Prozesses | Oberfläche bleibt offen und zeigt „Engine gestoppt“/„nicht erreichbar“ | Kontrollierter Shutdown: `engine.json` und Lock werden entfernt (Exit 0) |

Es gibt keinen Pfad, auf dem Schließen oder Beenden der Oberfläche die Engine
stoppt. Umgekehrt startet kein UI-Pfad die Engine automatisch; der Schalter
`general.startEngineWithUi` ist in Phase 03 fest auf `false` und im UI
deaktiviert, damit die Trennung nicht versehentlich aufgehoben wird.

## 5. Szenarien A–J und Nachweise

| Szenario | Erwartung | Nachweis |
| --- | --- | --- |
| **A – Engine läuft, Oberfläche geschlossen** | UI-Fenster wird in den Tray ausgeblendet/beendet, Engine läuft weiter und ist erreichbar | Praxis: `windowChecks.closeToTray` (Fenster unsichtbar, UI-Prozess lebt, Engine-Status 200, Engine-PID lebt); `scenarios.uiCrash_engineKeepsRunning` |
| **B – Oberfläche läuft, Engine gestoppt** | UI startet vollständig, bleibt bedienbar, zeigt „Engine gestoppt“; nach Engine-Start Wiederverbindung ohne UI-Neustart | Praxis: Screenshots `state-engine-stopped-dashboard/-modules`, `state-reconnected`; `scenarios.uiWithoutEngineThenReconnect` (Reconnect-Dauer aus Engine-Log) |
| **C – Oberfläche stürzt ab, Engine läuft weiter** | Harter UI-Kill (Prozessbaum) lässt Engine unberührt; Status weiter 200 | Praxis: `scenarios.uiCrash_engineKeepsRunning`; UI-Kill per `taskkill /T /F` |
| **D – Engine stürzt ab, Oberfläche bleibt nutzbar** | Harter Engine-Kill (Exit ohne Cleanup, `engine.json` bleibt liegen) → UI lebt, zeigt veraltete Daten/nicht erreichbar; Screenshot | Praxis: `scenarios.engineCrash_uiStaysUsable` inkl. Screenshot `state-engine-crashed` |
| **E – Oberfläche startet neu und verbindet sich erneut** | Neustart der UI mit laufender Engine → sofort Status 200 | Praxis: Matrix/Neustarts; jeder Screenshot-Lauf ist ein neuer UI-Start mit laufender Engine (ready ≈ 0,4–0,6 s) |
| **F – Engine startet neu und meldet neuen Zustand** | Neue `instanceId`, neuer Port/Token; UI verbindet sich erneut, ohne UI-Neustart | Praxis: `scenarios.engineRestart_newInstanceReconnect` (`instanceIdChanged: true`, `tokenChanged: true`, `matchesNewInstance: true`, Reconnect-Dauer) + Screenshot `state-reconnected-new-instance` |
| **G – Zweiter UI-Start erzeugt keine zweite Engine** | Zwei UI-Prozesse, weiterhin genau ein Engine-Prozess für das Datenverzeichnis; Instanz-ID unverändert | Praxis: `scenarios.secondUiStart_singleEngine` (`ownEngineProcessCount: 1`, `instanceUnchanged: true`); zusätzlich Engine-Lock-Test (zweiter Engine-Start → Exit 3) |
| **H – Kontrolliertes Beenden und Stoppen** | Shutdown-Endpoint mit Bestätigung beendet Engine mit Exit 0, entfernt `engine.json`; UI bleibt offen | Praxis: `scenarios.controlledShutdownEngineA/C/D/E`, `controlledShutdown_uiRemains` + Screenshot `state-engine-stopped-after-ui`; Rust-Integrationstest |
| **I – Veraltete Verbindungsdaten werden verworfen** | Stale `engine.json` nach Crash blockiert neuen Start nicht; UI nutzt nach Neustart automatisch neue Daten | Praxis: Szenario D→F; Rust-Tests `corrupt_and_incompatible_state_files_are_rejected_before_any_network_call`, `validates_…`; Prozesstest „Absturz/Neustart neuer Token“ |
| **J – Fehlerhafte/inkompatible Engine-Version** | UI startet, zeigt klaren Fehler („nicht kompatible Protokollversion“ bzw. beschädigte Verbindungsdaten), bleibt bedienbar; kein Netzwerkzugriff bei Protokollmismatch | Praxis: Screenshots `state-incompatible-protocol`, `state-corrupt-state-file`; `scenarios.incompatibleEngineProtocol`, `corruptEngineState`; Rust-Test mit Zustandsdatei `protocolVersion: 99` ohne Server |

Ergänzend decken die automatisierten Tests Protokollmismatch auf
HTTP-Ebene (`tests/phase03/engine-process.test.mjs`), ungültige Header,
fehlende Authentifizierung, falsche Hosts/Origins, zu große Körper und
Idempotenzkonflikte ab (siehe [TEST-STRATEGY.md](TEST-STRATEGY.md)).

## 6. Bereinigung und Kontrolle

- Das Praxis-Harness verwendet ausschließlich `%TEMP%/fhcc5-phase03-practical`
  als Arbeitsverzeichnis und entfernt es im `finally`-Block (inkl.
  Wiederholungsversuchen für Windows-Dateisperren).
- Beendet werden nur Prozesse, die das Harness selbst gestartet hat
  (PID-Baum der eigenen UI plus Engine-PID aus `engine.json`); vor dem Lauf
  werden ausschließlich eigene verwaiste Testprozesse (Name
  `fhcc5-desktop.exe` bzw. `node.exe` mit Harness-Datenverzeichnis) bereinigt.
- Produktive Prozesse (`FHCC`, `DiscordBotClient`, `ollama`) werden nur
  beobachtet (PID-/Anzahl-Snapshot vor/nach dem Lauf) und nie berührt; das
  Harness vergleicht die Snapshots.
- Es werden keine Windows-Dienste, Autostart-Einträge, Registry-Werte oder
  Firewall-Regeln angelegt oder geändert.

## 7. Offene Entscheidungen (Phase 05+)

1. Soll die Engine später automatisch mit Windows starten (geplanter Task im
   Benutzerkontext, Startmenü-Verknüpfung, manueller Start)? Phase 03
   implementiert bewusst keinen Autostart; der Schalter `startEngineWithUi`
   bleibt bis zu einer Owner-Entscheidung wirkungslos.
2. Soll die Oberfläche in einer späteren Phase einen ausdrücklich vom Owner
   freigegebenen „Engine starten“-Knopf erhalten? In Phase 03 nein – die UI
   startet nie eine Engine.
3. Soll die Engine später als Dienst für Betrieb ohne Anmeldung laufen? Nur
   mit gesonderter Credential- und Rechte-Architektur; nicht in Phase 03.
4. Single-Instance der Oberfläche (Fokus auf vorhandenes Fenster bei zweitem
   Start) ist nicht gefordert und nicht umgesetzt.
