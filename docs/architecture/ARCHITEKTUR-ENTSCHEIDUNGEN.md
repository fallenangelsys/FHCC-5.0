# FHCC 5.0 – Architecture Decision Records (Phase 03)

Jede Entscheidung ist als ADR mit Kontext, Entscheidung, Begründung, Folgen
und verworfenen Alternativen dokumentiert. Datum: 18.12.2026, Branch
`feature/phase-03-foundation`, Stand `0.3.0`.

## ADR-0001 – Desktop-Stack: Tauri 2 + Rust, React/TypeScript, Node.js/Discord.js, SQLite, Ollama/Halo

- **Status:** angenommen (Owner-Entscheidung, verbindlich).
- **Kontext:** Phase 01–02 verglichen Electron, Tauri 2 und Rust+GPUI. Der
  Owner wählte nach Prüfung Tauri 2 mit Rust, React/TypeScript, Node.js/
  Discord.js, SQLite und unverändertem Ollama/Halo.
- **Entscheidung:** FHCC 5.0 basiert auf Tauri 2 + Rust (Desktop), React +
  TypeScript (Frontend), Node.js + Discord.js (Engine-Grundlage), SQLite
  (Daten), Ollama/Halo (KI). Electron ist keine Grundlage; GPUI wird vorerst
  nicht weiterverfolgt. Die Engine wird **nicht** vollständig in Rust neu
  geschrieben.
- **Begründung:** Geringe Paket-/Ressourcengröße mit System-WebView2, native
  Sicherheitsgrenze in Rust, Weiterverwendung der bestehenden Node-/Discord.js-
  Fachlogie und der SQLite-Bindung, keine Electron-Altlasten.
- **Folgen:** Windows-WebView2-Abhängigkeit; Rust-Toolchain im Build;
  Prototypen aus Phase 02 bleiben historische Nachweise.
- **Alternativen:** Electron (verworfen), Rust+GPUI (vorerst nicht
  weiterverfolgt), vollständige Rust-Engine (ausdrücklich nicht).

## ADR-0002 – IPC: authentifiziertes Loopback-HTTP; Named Pipe nur als Instanz-Lock

- **Status:** angenommen.
- **Kontext:** Der Desktop-Client muss sicher mit einem separaten
  Engine-Prozess kommunizieren. Anforderungen: lokale Beschränkung,
  Authentifizierung, Typisierung, Versionierung, Validierung, Request-IDs,
  Timeouts, Fehlercodes, Idempotenz, Größenlimits.
- **Entscheidung:** Die Engine bietet HTTP ausschließlich auf
  `127.0.0.1:<ephemerer Port>` mit pro Start neuem 32-Byte-Bearer-Token. Der
  Rust-Client liest die Zustandsdatei pro Anfrage, prüft Schema/Testmodus/
  Protokollversion und ist der einzige Token-Inhaber. Das Frontend nutzt
  ausschließlich 16 feste Tauri-Kommandos. Windows Named Pipes werden für
  den Single-Instance-Lock der Engine je Datenverzeichnis verwendet.
- **Begründung:** Einfache, gut testbare, plattformübergreifende JSON-
  Verträge; Browser-/Netzwerkzugriff durch Bindung, Host-/Origin-Prüfung,
  Token und CSP ausgeschlossen; veraltete Verbindungsdaten werden durch
  Neulesen automatisch verworfen. Named Pipes als Datenweg wären
  plattformabhängig und aufwendiger, bringen für Request/Response keinen
  Mehrwert.
- **Folgen:** Lokale Portbindung; Token-Schutz hängt an Benutzerrechten des
  Zustandsverzeichnisses; später Push-Bedarf (z. B. WebSocket/Named Pipe)
  würde eine Protokollerweiterung erfordern.
- **Alternativen:** Named Pipes als Datenweg, WebSocket, stdio-Pipes
  (koppelt UI/Engine), gRPC/COM/Shared Memory – verworfen (siehe
  IPC-API-CONTRACTS.md §1).

## ADR-0003 – Prozessmodell: eigener Benutzerprozess, kein Dienst, kein Autostart, keine UI-Steuerung

- **Status:** angenommen (Phase 03).
- **Kontext:** Oberfläche und Bot-Dienst müssen unabhängig laufen;
  Zugangsdaten sollen später benutzergebunden über DPAPI nutzbar sein.
- **Entscheidung:** Die Engine ist ein separater Node-Prozess im selben
  Windows-Benutzerkonto. Sie startet nur mit ausdrücklicher Freigabe
  (`--test-mode` in Phase 03), nie automatisch durch die Oberfläche. Fenster
  schließen (Tray), Oberfläche beenden und Engine stoppen sind getrennte
  Aktionen; nur ein ausdrücklich bestätigter Diagnose-Befehl stoppt die
  Test-Engine. Keine Windows-Dienstregistrierung, kein Autostart.
- **Begründung:** Unabhängigkeit von UI-Abstürzen/-Neustarts, Benutzerbindung
  für DPAPI-`CurrentUser`, keine Adminrechte/Systemänderungen in Phase 03.
- **Folgen:** Späterer Autostart/Startkomfort ist offen (Owner-Entscheidung,
  Phase 05+). Ein Dienstbetrieb ohne Anmeldung bräuchte eine eigene
  Credential-Strategie.
- **Alternativen:** Windows-Dienst (Session-0-/Dienstkonto-Probleme mit
  DPAPI, Adminrechte, Phase-03-Verbot), Kindprozess der UI (Kopplung),
  Monolith (widerspricht Kernanforderung), geplanter Task (Phase 03 verboten).

## ADR-0004 – npm-Workspaces-Monorepo mit gemeinsamem Contracts-Paket

- **Status:** angenommen.
- **Kontext:** Engine, Frontend, Rust-Client und Tests benötigen dieselben
  Protokoll-, Modul- und Konfigurationsdefinitionen.
- **Entscheidung:** Struktur `apps/{desktop,engine}` und `packages/{shared,
  contracts,configuration,diagnostics}` mit streng azyklischer Abhängigkeit.
  `@fhcc5/contracts` ist die einzige Quelle für Protokollkonstanten,
  Fehlercodes, Zod-Schemas und die 33er-Registry.
- **Begründung:** Keine Duplikate/Drift, unabhängig testbare Pakete,
  übersichtliche Builds; die vorgeschlagene Struktur wurde nur technisch
  begründet ergänzt.
- **Folgen:** npm-Workspaces und Build-Reihenfolge (`build:node` vor
  Frontend/Engine); Rust prüft dieselben Regeln zusätzlich nativ (keine
  Codegenerierung in Phase 03).
- **Alternativen:** Einzelpaket (Kopplung/Duplikate), separate Repos
  (unverhältnismäßig).

## ADR-0005 – Synthetische Test-Engine mit strikter Testmodus-Freigabe und definierten Exit-Codes

- **Status:** angenommen.
- **Kontext:** Phase 03 darf keine Discord-Verbindung, keine produktiven
  Tokens/Daten und keinen zweiten produktiven Bot enthalten; die
  Prozess-/IPC-Architektur muss aber real geprüft werden.
- **Entscheidung:** Eigene Node-Test-Engine, die ohne `--test-mode` mit
  Exit 2 verweigert; Exit 3 = Lock belegt, 70 = simulierter Absturz (lässt
  `engine.json` als stale liegen), 0 = kontrolliertes Beenden mit Entfernung
  eigener Zustandsdaten. Alle Daten sind synthetisch und als `TEST-ENGINE`
  gekennzeichnet.
- **Begründung:** Reale Prozess-, IPC-, Lock-, Crash- und Reconnect-Pfade
  ohne Produktivrisiko; Absturz-/Neustartverhalten wird deterministisch
  prüfbar.
- **Folgen:** Die Test-Engine wird später durch die produktive Engine ersetzt;
  Verträge und Prozessmodell bleiben.
- **Alternativen:** Mock im selben Prozess (kein echter Prozessnachweis),
  echte Discord-Verbindung (verboten).

## ADR-0006 – Versionierte Konfiguration mit optimistischer Revision, Atomik und nie automatischem Überschreiben beschädigter Stände

- **Status:** angenommen.
- **Kontext:** Konfiguration muss sicher, nachvollziehbar und
  wiederherstellbar sein; Entwurf und gespeicherter Stand sind zu trennen;
  Owner-Vorlagen dürfen nicht ungefragt überschrieben werden.
- **Entscheidung:** `config.json` mit `schemaVersion: 1`, `revision`,
  `updatedAt`, validierten Werten; atomares Schreiben (Temp + `fsync` +
  `rename`), `.bak` vor jedem Überschreiben, optimistische Revision
  (`expectedRevision`), Fehlercode bei Konflikt; beschädigte/fremde Versionen
  werden nie überschrieben. Das Frontend zeigt Erfolg erst nach bestätigter
  Serverantwort.
- **Begründung:** Keine verlorenen Änderungen, keine halb geschriebenen
  Dateien, klare Fehlerzustände, manuelle Wiederherstellung möglich.
- **Folgen:** Kein automatisches „Reparieren“ beschädigter Dateien; spätere
  Schema-Migrationen benötigen explizite Version 2.
- **Alternativen:** Direktes Schreiben (nicht atomar), Last-Write-Wins (verliert
  Änderungen), Standardwerte bei Fehler (verdeckt Probleme).

## ADR-0007 – SQLite bleibt `better-sqlite3` unter Node.js (kein Wechsel)

- **Status:** angenommen.
- **Kontext:** Die bestehende SQLite-Bindung könnte von Electron abhängen;
  ein Wechsel wäre nur bei technischem Bedarf gerechtfertigt.
- **Entscheidung:** `better-sqlite3 13.0.2` bleibt; praktische Prüfung unter
  Node 24 ohne Electron (8/8 bestanden, `reports/phase-03/sqlite-compat.json`).
- **Begründung:** Funktioniert außerhalb von Electron, synchron und robust,
  WAL/Backup/Integrität/Transaktionen nachgewiesen; kein Migrationsaufwand.
- **Folgen:** Native Prebuild/ABI-Pflege bei Node-Updates; schwere Abfragen
  später in Worker/kleine Transaktionen auslagern.
- **Alternativen:** Wechsel auf andere SQLite-Bibliothek (kein Bedarf
  nachgewiesen), SQLite in Rust (würde Datenzugriff aufspalten).

## ADR-0008 – Credentials: DPAPI `CurrentUser` über native Schicht, Frontend ohne jeden Zugriff

- **Status:** angenommen (Konzept); Übergabe Engine ↔ DPAPI offen für Phase 05.
- **Kontext:** Zugangsdaten müssen sicher gespeichert und genutzt werden,
  ohne sie dem Frontend, Logs oder dem Netzwerk auszusetzen.
- **Entscheidung:** Windows DPAPI `CurrentUser` mit UI-Verbot und
  App-Entropie; Implementierung der Grundfunktion in Rust (`dpapi.rs`), nur
  mit synthetischen Tests. Spätere Nutzung nur in der Engine im selben
  Benutzerkonto; Frontend erhält weder Werte noch Entschlüsselung.
  Chiffrat-Hülle wird versioniert für spätere Rotation.
- **Begründung:** Benutzerbindung ohne eigene Schlüsselverwaltung, keine
  Klartextdateien, passt zum Benutzerprozess-Modell.
- **Folgen:** Kein Dienstbetrieb unter anderem Konto ohne neue Strategie;
  Übergabemechanismus (Rust-Helfer vs. N-API) wird in Phase 05 entschieden.
- **Alternativen:** Klartext/.env (verboten), Windows Credential Manager
  (später optionale Ablage, DPAPI bleibt Basis), `LocalMachine`-Scope (nur
  bei Dienstbetrieb nötig).

## ADR-0009 – Frontend-Zustandsmodell: zentrale Engine-Statusquelle, generierte Ressourcen, kein globaler Store

- **Status:** angenommen.
- **Kontext:** Lokaler UI-Zustand, globale Einstellungen, Serverdaten,
  Engine-Zustand und Formularentwürfe müssen getrennt bleiben; unbekannte
  Werte dürfen nicht als 0/Erfolg erscheinen; verspätete Antworten dürfen
  keine neueren überschreiben.
- **Entscheidung:** `EngineProvider` hält ausschließlich den Engine-Status
  (Polling 2 s, Backoff ×1,5 bis 10 s, Generationszähler,
  `instanceEpoch`); Seiten laden Serverdaten mit `useResource`
  (Generationszähler, `stale`-Markierung); Formulare trennen `draft` und
  `confirmed`; kein Redux/globaler Store. Statusregeln in
  `@fhcc5/diagnostics` (`derive*`, `describeStatus`), fehlende Werte =
  „Unbekannt“.
- **Begründung:** Minimaler Zustand, klare Verantwortlichkeiten, keine
  doppelte Datenhaltung, nachweisbarer Schutz vor Out-of-Order-Antworten.
- **Folgen:** Jede Seite lädt ihre Daten selbst; ein seitenübergreifender
  Cache ist bewusst nicht vorhanden.
- **Alternativen:** Globaler Store für alles (unübersichtlich, Duplikate),
  Daten in Komponenten ohne Generationenschutz (Race Conditions).

## ADR-0010 – Tauri-Härtung: minimale Capability, strikte CSP, Navigations-Allowlist, `custom-protocol`-Feature

- **Status:** angenommen.
- **Kontext:** Das WebView darf keine fremden Inhalte, Shell-/Dateizugriffe
  oder direkten Engine-Zugriff erhalten; spätere Website-Studio-Inhalte
  müssen getrennt bleiben.
- **Entscheidung:** Capability nur `core:default` für `main`; keine Plugins
  für fs/shell/http/dialog/opener; `withGlobalTauri: false`; strenge CSP in
  Produktion (Dev-CSP nur Debug); `on_navigation` erlaubt nur gebündelte
  App-Origin/`about:blank` (Dev-Origin nur Debug); 16 feste Kommandos; kein
  externer Opener. Release-Builds erfordern das Cargo-Feature
  `custom-protocol` (sonst Dev-URL/leeres Fenster). Website Studio erhält
  später einen isolierten WebView-/Prozesskontext ohne Tauri-Capability/
  Token (ADR in Phase 06).
- **Begründung:** Least Privilege, kleine Angriffsfläche, nachweisbare
  Grenzen; das `custom-protocol`-Feature ist eine Tauri-2-Build-Eigenheit,
  die praktisch verifiziert wurde.
- **Folgen:** Keine Bequem-APIs im Frontend; jede neue native Fähigkeit
  erfordert ein bewusstes Kommando + Test + Doku. Test-Harness-Argumente
  sind in der technischen Vorschau enthalten und werden später entfernt.
- **Alternativen:** Standard-Capabilities/Plugins (zu breit), `asset:`/
  `file:`-Navigation (zu breit), Website Studio im Haupt-WebView (verboten).

## ADR-0011 – Modulregistry: 33 Metadaten-Deskriptoren, Laufzeitzustände nur aus der Engine

- **Status:** angenommen.
- **Kontext:** Die 33 fachlichen Module bleiben Anforderungen, werden aber
  in Phase 03 nicht umgesetzt; Advanced Discord ist kein fachliches Modul.
- **Entscheidung:** Eingefrorene Registry in `@fhcc5/contracts` mit
  Deskriptorvertrag (ID, Name, Beschreibung, Kategorie, Klasse, Icon, Route,
  Konfigurationsschema, Rechte, Abhängigkeiten); Laufzeitzustände
  (`serviceState`, `availabilityState`, `activationState`, `storageState`,
  `error`) liefert ausschließlich `/api/v1/modules`. Phase 03:
  `not_implemented`/`not_supported`/`unknown`/`not_applicable`. Keine
  Navigationslogik für Module; Detailroute generisch. Advanced Discord bleibt
  außerhalb der Registry.
- **Begründung:** Keine erfundenen Zustände, unabhängige Erweiterbarkeit,
  keine Logik in der Navigation, Owner-Entscheidung zu Advanced Discord
  respektiert.
- **Folgen:** Module werden in späteren Phasen einzeln implementiert;
  Konfigurationsschema/Rechte/Abhängigkeiten sind vorbereitet, aber leer.
- **Alternativen:** Module direkt in der UI implementieren (verboten),
  Advanced Discord als Modul (Owner-Entscheidung dagegen).

## ADR-0012 – Reproduzierbare Praxisprüfung mit Test-Harness-Flags statt manueller Einzelprüfung

- **Status:** angenommen (Phase 03).
- **Kontext:** Windows-Prüfung (Fenstergrößen, Zoom, Szenarien A–J,
  Ressourcen, Screenshots) muss nachvollziehbar und wiederholbar sein, ohne
  Systemänderungen oder Produktivzugriffe.
- **Entscheidung:** Release-EXE akzeptiert strikt validierte Test-Flags
  (`--fhcc-test-window-size`, `--fhcc-test-scale`, `--fhcc-test-route`,
  `--fhcc-test-ready-file`) sowie die Umgebungsvariablen
  `FHCC5_ENGINE_STATE_FILE`/`FHCC5_UI_DATA_DIR`; ein Node-Harness orchestriert
  Prozesse, PowerShell-Helfer (Fenster, Prozessproben) und Screenshots; alle
  Daten liegen im Temp-Verzeichnis, Produktprozesse werden nur beobachtet.
- **Begründung:** Deterministische, wiederholbare Nachweise; keine
  manuellen Klickpfade nötig; Testflags gewähren keine zusätzlichen Rechte.
- **Folgen:** Testflags sind in der technischen Vorschau enthalten (Entfernung/
  Build-Schalter in Phase 04/05); UIA-Tray-Prüfung unter Windows 11 nicht
  automatisch möglich (dokumentierte Grenze).
- **Alternativen:** Manuelle Prüfung (nicht reproduzierbar), WebDriver/
  tauri-driver (zusätzliche Toolchain, für Phase 03 unverhältnismäßig).

## Offene Architekturentscheidungen (Phase 04+)

| Thema | Entscheidung nötig in | Optionen / Stand |
| --- | --- | --- |
| Autostart der Engine (Task/Startmenü/manuell) | Phase 05 | Owner-Entscheidung; Phase 03: keiner |
| „Engine starten“-Knopf in der UI | Phase 05 | Derzeit bewusst nein |
| Dienstbetrieb ohne Anmeldung | Phase 05+ | Nur mit neuer Credential-/Rechte-Strategie |
| Credential-Übergabe Engine ↔ DPAPI | Phase 05 | Rust-Helfer vs. N-API; Ablageort/ACL |
| Zustandsdatei-Härtung/Transport der produktiven Engine | Phase 05 | ACL, Token-Lebensdauer, optional Named Pipe |
| Website-Studio-Isolation | Phase 06 | Getrennter WebView-/Prozesskontext, Bedrohungsmodell-ADR |
| UI-Logging/Diagnose | Phase 04/05 | Rotierender UI-Logger |
| Design, Themes, Branding, Fensterleiste | Phase 04 | Owner-Entscheidungen (StarryNight, Dark/Light, Typografie …) |
| Echte OS-DPI-Prüfung 125/150 % | Phase 04 | Test mit realer Windows-Skalierung |
| Test-Harness-Flags | Phase 04/05 | Entfernen oder Build-Schalter |
| Lizenz | Owner | derzeit UNLICENSED |
