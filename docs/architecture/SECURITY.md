# FHCC 5.0 – Sicherheitskonzept (Phase 03)

Stand: 18.12.2026. Geprüfte Grundlagen: offizielle Tauri-2-Dokumentation
(Capabilities, Permissions, CSP, Isolation/WebView-Sicherheit) sowie die
eigene Implementierung in `apps/desktop/src-tauri/`, `apps/engine/`,
`packages/` und `scripts/secret-scan.mjs`.

## 1. Schutzziele und Annahmen

- **Schutzgut 1:** Zugangsdaten (später Discord-Token, Halo-/API-Schlüssel)
  dürfen nie im Frontend, in Logs, Fehlermeldungen oder im Repository
  erscheinen.
- **Schutzgut 2:** Die lokale Steuerungsschnittstelle darf nicht von
  Webseiten, anderen Netzwerkgeräten oder fremden Benutzern steuerbar sein.
- **Schutzgut 3:** Das Frontend darf keine beliebigen nativen Befehle, Shells,
  SQL-Anweisungen oder Dateisystemzugriffe ausführen.
- **Schutzgut 4:** Nicht vertrauenswürdige Webinhalte (später Website Studio)
  dürfen keine privilegierten Kommandos oder Geheimnisse erreichen.
- **Annahme:** Ein-Rechner-/Ein-Benutzer-Betrieb im angemeldeten
  Windows-Benutzerkonto. Schadsoftware mit denselben Benutzerrechten kann
  Dateien des Benutzers lesen; dagegen schützt DPAPI-Geheimhaltung teilweise
  (gleiche Benutzeridentität kann DPAPI-Daten entschlüsseln), nicht aber gegen
  vollständige Kontoübernahme. Diese Grenze wird offen dokumentiert.

## 2. Tauri-Härtung

### 2.1 Capabilities und Berechtigungen

- `apps/desktop/src-tauri/capabilities/default.json` gilt nur für das Fenster
  `main` und gewährt ausschließlich `core:default` (Standard-Kernrechte ohne
  Dateisystem, Shell, HTTP, Dialoge, Opener, Prozessstart).
- Es sind **keine** Tauri-Plugins für `fs`, `shell`, `http`, `dialog`,
  `opener`, `process` oder `updater` eingebunden. Die zugehörigen
  Berechtigungen existieren damit nicht.
- `withGlobalTauri` ist `false`; das Frontend erhält keine globale
  `window.__TAURI__`-API, sondern nutzt das schmale `@tauri-apps/api`-Modul.
- Keine Wildcard-Berechtigungen, keine zusätzlichen Fensterlabels.

### 2.2 Content Security Policy

Produktion (`tauri.conf.json` → `app.security.csp`):

```text
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:;
font-src 'self'; connect-src 'self' ipc: http://ipc.localhost;
object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'none'
```

Damit sind nur gebündelte Skripte/Stile erlaubt; `eval`, Inline-Skripte,
externe Skripte, `object`/`embed`, Frames und Verbindungen zu fremden Hosts
sind blockiert. Das Frontend kann die Engine nicht direkt per `fetch`
erreichen (kein `127.0.0.1:<port>` in `connect-src`); der Datenweg läuft
ausschließlich über Tauri-IPC-Kommandos. Die Dev-CSP erlaubt zusätzlich
Inline-Stile/-Skripte sowie `http://127.0.0.1:1420`/`ws://127.0.0.1:1420` für
den Vite-Entwicklungsserver – nur in Debug-Builds.

### 2.3 Navigation und externe Inhalte

- `on_navigation` erlaubt nur die gebündelte App-Origin
  (`http://tauri.localhost`, `tauri://localhost` bzw. im Debug-Build
  `http://127.0.0.1:1420`) und `about:blank`. `https`, `file:`, `data:`,
  `javascript:` und fremde Hosts/Ports werden blockiert (Unit-Tests in
  `lib.rs`).
- Es gibt keinen `shell-open`-/`opener`-Aufruf und keine `target="_blank"`-
  Links; neue Fenster werden nicht zugelassen.
- Die App lädt keine externen Skripte, Schriften, Bilder oder Telemetrie.
- **Website Studio (spätere Phase):** Nicht vertrauenswürdige Webinhalte
  dürfen nicht im privilegierten Haupt-WebView mit Zugriff auf die
  Tauri-Kommandos gerendert werden. Die Architektur sieht dafür einen
  getrennten WebView-/Prozesskontext mit eigener Origin/CSP ohne
  Tauri-Capability, ohne Engine-Token und ohne Netzwerkzugriff auf die lokale
  Engine vor (Isolation statt gemeinsamer Kontext). In Phase 03 existiert
  keine solche Ansicht; es werden keine `iframe`s, `<webview>`-Tags oder
  externen URLs geladen. Die endgültige Isolationsmechanik wird vor Umsetzung
  des Website Studios (Phase 06+) als eigener ADR mit Bedrohungsmodell
  festgelegt und geprüft.

### 2.4 IPC-Kommandos (Allowlist-Prinzip)

- Nur 16 explizit registrierte Kommandos sind erreichbar. Engine-Kommandos
  sind statisch auf feste Routen/Methoden abgebildet; der Rust-Client
  validiert zusätzlich Methode/Pfad gegen eine Allowlist.
- Eingabevalidierung im Rust-Client: Konfigurationswerte müssen ein JSON-Objekt
  sein und ≤ 8 KiB; Testereignisse nur aus der 7er-Allowlist; Shutdown nur mit
  `STOP_TEST_ENGINE`; Testroute nur aus der festen Routen-Allowlist.
  Frontend-seitig validiert Zod alle Eingaben und Antworten.
- Es gibt kein Kommando für Dateizugriff, Prozessstart, Shell, SQL oder
  beliebige URLs. Test-Harness-Kommandos (`test_mark_ready`) schreiben nur,
  wenn der Startparameter `--fhcc-test-ready-file` gesetzt wurde, und nur in
  dieses Verzeichnis; die Route wird allowlist-geprüft.
- Fehlerobjekte (`CmdError`) enthalten Code, Nachricht, Request-ID, Retry-Flag
  und optionale Details – niemals Token, Header oder vollständige Antwortkörper.

### 2.5 Ressourcen und Dateisystem

- Die App schreibt ausschließlich: `window-state.json` im UI-Datenverzeichnis
  (bzw. `FHCC5_UI_DATA_DIR`), die Test-Bereitschaftsdatei (nur Harness) und
  über die Engine `engine.json`, `config.json`, `.bak`, Logs. Es gibt keinen
  generischen Dateidialog und keinen Dateisystem-Zugriff aus dem WebView.
- Fensterzustand wird beim Laden geprüft (Schema-Version, Typen) und
  normalisiert; beschädigte Dateien werden ignoriert, nicht ausgeführt.

## 3. Schutz der lokalen Engine-Schnittstelle

| Bedrohung | Maßnahme | Umsetzung |
| --- | --- | --- |
| Fremdzugriff aus dem Netzwerk | Bindung nur an `127.0.0.1`, Remote-Adressprüfung; Windows-Firewall-Regeln nicht nötig, da keine externe Bindung | `http-server.ts` |
| Zugriff durch Webseiten im Browser (CSRF/DNS-Rebinding) | `Origin`- und `Sec-Fetch-Site`-Header verboten; `Host` muss exakt `127.0.0.1:<port>` sein; kein CORS; Frontend-CSP erlaubt keine direkte Engine-Verbindung | `http-server.ts` |
| Unauthentifizierte lokale Prozesse | Pro Start zufälliger 32-Byte-Bearer-Token (base64url); Vergleich über SHA-256-Hash in konstanter Zeit; Token nur im benutzergebundenen Zustandsspeicher | `main.ts`, `http-server.ts`, `engine_client.rs` |
| Veraltete/fremde Verbindungsdaten | Schema-/Protokoll-/Testmodus-Prüfung vor jedem Request; Datei pro Anfrage neu lesen; keineCache-Wiederverwendung; fremde `engine.json` mit falscher Protokollversion wird ohne Netzwerkzugriff abgewiesen | `engine_client.rs` |
| Doppelte Aktionen | Request-ID-Pflicht + Idempotenz-Fingerabdruck; Konflikt bei gleicher ID mit anderem Inhalt; UI wiederholt Mutationen nicht automatisch | `http-server.ts`, Frontend |
| Größen-/Ressourcenmissbrauch | 64-KiB-Anfragelimit, 8-KiB-Konfigurationslimit, 512-KiB-Antwortlimit, Zeitlimit 2,5 s, begrenzte Idempotenz-Cache-Laufzeit (10 min), feste Routenanzahl | Engine + Rust |
| Protokollkonflikte | Explizite Protokollversion in Header, Zustandsdatei, Envelope; inkompatible Engines werden mit klarer Meldung abgelehnt | durchgängig |
| Mehrfachinstanzen | Benutzergebundener Named-Pipe-Lock je Datenverzeichnis (Windows) bzw. Lockfile (POSIX); zweiter Start endet mit Exit 3 | `instance-lock.ts` |
| Lokaler Mitleser/Manipulation | Zustandsdatei liegt im Benutzerprofil (`%LOCALAPPDATA%`), Schreibrechte nur Benutzer (Node-Modus 0600; Windows erbt Benutzer-ACL des Profils); Token ist pro Start gültig und nur für Loopback-Requests nutzbar; keine Tokens in Logs/Fehlern | `state-file.ts`, `main.ts` |

**Grenzen:** Der Schutz basiert auf Benutzerisolierung des Betriebssystems.
Ein Prozess mit denselben Benutzerrechten kann die Zustandsdatei lesen und die
Loopback-Schnittstelle ansprechen; das ist bei einem lokalen Ein-Benutzer-
Werkzeug ohne separaten Dienstbenutzer unvermeidbar und wird nicht als
Bedrohung durch andere Benutzer/Webinhalte kaschiert. Für die spätere
produktive Engine ist eine zusätzliche Härtung (z. B. Zugriffs-ACL auf die
Zustandsdatei, kürzere Token-Lebensdauer, optionaler Named-Pipe-Transport)
als Phase-05-Entscheidung vorgesehen. In Phase 03 gibt es keine produktiven
Tokens und keine Discord-Verbindung.

## 4. Credential-Schutz

- Die native DPAPI-Grundlage (`dpapi.rs`, CurrentUser, `CRYPTPROTECT_UI_FORBIDDEN`,
  App-Entropie) ist implementiert und mit synthetischen Geheimnissen getestet
  (Roundtrip, Tamper-Erkennung, Fremdblob-Ablehnung). Sie enthält keine
  produktiven Daten.
- Das Frontend erhält niemals Zugangsdaten, Tokens oder Entschlüsselungs-
  funktionen. Spätere Credential-Nutzung findet ausschließlich in der Engine
  im Benutzerkontext statt ([CREDENTIALS.md](CREDENTIALS.md)).
- Logs werden vor dem Schreiben redigiert (Token-, Passwort-, Secret-,
  Authorization-Muster; `packages/diagnostics/src/logger.ts`), zusätzlich
  werden nur Metadaten (Methode/Pfad/Status/Request-ID) protokolliert.
- Das Praxis-Harness liest den Engine-Token nur intern für Testanfragen; er
  wird weder ausgegeben noch in Berichte geschrieben. Synthetische Tokens in
  Tests sind als synthetisch erkennbar und keine echten Zugangsdaten.

## 5. Repository- und Lieferkettensicherheit

- `.gitleaks.toml` + `scripts/secret-scan.mjs` (eigene Regeln für Discord-
  Bot-/Client-Tokens, GitHub-Tokens, Private Keys, JWTs, generische Secrets,
  verbotene Dateipfade, Binärdatei-Allowlist) laufen als Pre-Commit- und
  Pre-Push-Hook sowie in der CI (Gitleaks + eigene Regeln).
- Öffentliches Repository enthält keine `.env`, keine produktiven Datenbanken/
  Backups, keine Laufzeitlogs, keine privaten Pfade/Benutzernamen, keine
  produktiven Discord-IDs, keine produktiven Screenshots. Screenshots zeigen
  ausschließlich synthetische Daten der Test-Engine.
- Abhängigkeiten werden über `package-lock.json` fixiert; CI nutzt `npm ci`.
  Keine großen Build-Artefakte im Git (`target/`, `dist/`, `node_modules/`
  ignoriert; Installer/Release nicht veröffentlicht).
- Der bisherige FHCC-4.2-Quellcode wird nicht ungeprüft veröffentlicht; die
  Lizenz bleibt offen (UNLICENSED, keine Lizenzdatei).

## 6. Prüfungen und Nachweise

- **Automatisierte Sicherheitstests:** Rust-Tests für Navigation-Allowlist,
  Request-ID-Abgleich, Protokollmismatch, fehlende/falsche Zustandsdatei,
  Zeitüberschreitung, unerreichbare Engine, lokale Eingabevalidierung,
  DPAPI-Tamper; Engine-Tests für Authentifizierung, Host/Origin, Größenlimit,
  Idempotenzkonflikt, Protokollversion, Testmodus-Zwang; Frontend-Tests für
  ungültige Antworten/Eingaben.
- **Praktische Prüfung:** Siehe `reports/phase-03/practical-checks.json`
  (Szenarien A–J) und `reports/screenshots/phase03-desktop/`.
- **Secret-Scan:** lokaler Lauf + CI-Job `Secret-Scan (Gitleaks + eigene
  Regeln)` (Ergebnisse im Abschlussbericht).
- **Offene Punkte:** Code-Signing der späteren Releases, finales
  Website-Studio-Isolationskonzept (ADR in Phase 06), Härtung der Zustands-
  datei-ACL/Transportwahl für die produktive Engine (Phase 05).
