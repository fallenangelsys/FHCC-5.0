# FHCC 5.0 – Architekturvorschlag

Stand: 18.12.2026 · **Vorschlag, nicht beschlossen.** Die Technologie wählt der
Owner (siehe [Entscheidungsmatrix](FHCC-5.0-ENTSCHEIDUNGSMATRIX.md)). Der
Vorschlag ist technologieneutral und beschreibt Grenzen, Verantwortlichkeiten
und Verträge. Keine Implementierung in Phase 01–02.

## 1. Leitprinzipien

1. **Oberfläche und Bot sind getrennte Prozesse.** Ein Absturz, Schließen oder
   Update der Oberfläche beendet den Bot nicht. Umgekehrt startet die
   Oberfläche den Bot nicht ungefragt neu.
2. **Genau eine Engine-Instanz.** Die Engine sichert sich per Lockfile und
   benanntem Mutex; ein zweiter Start wird abgewiesen und gemeldet.
3. **Ein UI-Update löst keine Discord-Aktionen aus.** UI und Engine haben
   getrennte Update-Kanäle und Versionen.
4. **Bestehende Fachlogik bleibt.** Kein Backend-Neubau allein wegen des
   Desktop-Wechsels. Die Engine bleibt zunächst der bestehende Node-Dienst
   (discord.js, Express, better-sqlite3); eine spätere Teil-Migration nach Rust
   wird einzeln begründet, getestet und freigegeben.
5. **Offizielle Discord-Schnittstellen zuerst.** Inoffizielle
   Benutzeraccount-Zugriffe bleiben auf bestehende, vom Owner freigegebene
   Funktionen begrenzt; keine neuen Verfahren.
6. **Lokale Schnittstellen sind standardmäßig zu.** Nur Loopback, Token-pflichtig,
   Herkunftsprüfung, Audit-Log.
7. **Datenhoheit bleibt lokal.** Keine Telemetrie, keine Cloud-Abhängigkeit,
   keine produktiven Daten im öffentlichen Repository.

## 2. Zielbild

```
┌──────────────────────────────────────────────────────────────────────┐
│                        DESKTOP-CLIENT (UI)                           │
│  Navigation · Dashboard · 33 Module · Dialoge · Themes · Animationen │
│  Fensterverwaltung · Tray · Tastatur · Barrierefreiheit · Updates    │
└───────────────┬──────────────────────────────────────────────────────┘
                │  Lokale API (HTTP/JSON über 127.0.0.1, Capability-Token)
                │  + Ereignisstrom (SSE/WebSocket) für Live-Updates
┌───────────────▼──────────────────────────────────────────────────────┐
│                         FHCC ENGINE (Bot)                            │
│  Gateway · Verify V5 · Rollen · Booster · Economy · VIP · Events     │
│  Fachliche Module · Hintergrundjobs · Scheduler · Audit              │
│  ┌────────────────────┐   ┌──────────────────────────────────────┐   │
│  │  HALO AI           │   │  DATA LAYER                          │   │
│  │  Ollama-Client     │   │  SQLite (9 DBs) · JSON-Stores ·      │   │
│  │  Wissensquellen    │   │  Konfiguration · Protokolle ·        │   │
│  │  Testlabor         │   │  Backups · Wiederherstellung         │   │
│  └────────────────────┘   └──────────────────────────────────────┘   │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  SECURITY LAYER: Auth · Rollen · DPAPI-Credentials · Audit ·   │  │
│  │  Loopback-Schutz · Prozessschutz · Rate-Limits · CSP           │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

## 3. Komponenten

### 3.1 Desktop-Client

**Verantwortung:** Darstellung, Navigation, Dialoge, Themes, Animationen,
Fensterverwaltung, Tastaturbedienung, Barrierefreiheit, lokale
Einstellungen, Update der Oberfläche.

**Nicht verantwortlich für:** Discord-Aktionen, Datenbankzugriffe, fachliche
Entscheidungen, Timer, Bot-Lebenszyklus.

**Schnittstellen:** lokale API der Engine (lesend/schreibend nach
Berechtigung), Ereignisstrom, eigener Update-Kanal. Kein direkter
SQLite-Zugriff, keine Discord-Tokens im Client-Prozess.

**Kandidaten-Mapping:**

| Aspekt | Electron | Tauri 2 | Rust + GPUI |
| --- | --- | --- | --- |
| UI-Technik | HTML/CSS/TS in Chromium | HTML/CSS/TS in WebView2 | Native GPUI-Elemente |
| Webvorschau (Website Studio, Embed Studio) | eingebaut | eingebaut (WebView2) | nur über zusätzliche WebView-Einbettung (z. B. `native_view`/`gpui-webview`) |
| Barrierefreiheit | Chromium/ARIA, gut | WebView2/ARIA, gut | AccessKit, Annotationen selbst |
| Installer/Updater | electron-builder, reif | Tauri-Bundler, reif | selbst zu bauen |
| Ressourcen | hoch | mittel | niedrig |

### 3.2 FHCC Engine

**Verantwortung:** Discord-Gateway, alle 33 Module, Verify V5, Rollen- und
Booster-System, Economy, VIP, Ereignisverarbeitung, Hintergrundjobs,
Zeitpläne, Datenhaltung, Audit.

**Prozessmodell (Vorschlag):**

- Ein Engine-Prozess (Node.js, bestehender Dienst) mit:
  - **Einzelinstanz-Sperre:** Lockfile mit PID/Startzeit plus Windows-Mutex;
    Doppelstart bricht mit klarer Meldung ab.
  - **Health-Endpunkt:** `/healthz` mit Version, Startzeit, Gateway-Status,
    Job-Rückstand, Speicher; von der UI und vom Installer nutzbar.
  - **Kontrollkanal:** Start/Stopp/Restart durch den Nutzer über einen
    separaten Dienst oder geplanten Task, nicht durch die UI-Logik.
  - **Graceful Shutdown:** SIGTERM/CTRL+C schließt Gateway, Flush der
    SQLite-WAL, schreibt Abschluss-Journal.
- **Optionaler Dienstmodus:** Windows-Dienst oder Autostart-Task, damit der
  Bot unabhängig von der Anmeldung läuft. Owner-Entscheidung.
- **Dashboard-HTTP:** bleibt für Browserzugriff und Kompatibilität erhalten,
  wird aber vom Client über die lokale API angesprochen.

**Schnittstellenvertrag (Vorschlag, noch nicht eingefroren):**

- Basis: `http://127.0.0.1:<port>/api/v1/...`, JSON, `Authorization: Bearer
  <capability-token>`.
- Token: 256 Bit, beim ersten Start erzeugt, per DPAPI (CurrentUser) oder
  Windows Credential Manager gespeichert, nur für den angemeldeten Benutzer
  lesbar, rotierbar.
- Herkunftsprüfung: `Origin`/`Host`-Whitelist, `Sec-Fetch-Site`-Prüfung,
  kein CORS `*`.
- Fehlerformat einheitlich: `{ ok: false, error: { code, message, details? } }`.
- Versionierung: `/api/v1`; Breaking Changes nur mit neuer Major-Version.
- Ereignisse: SSE unter `/api/v1/events` (oder WebSocket), mit
  Sequenznummern und Reconnect-Nachlieferung.
- Idempotenz: schreibende Aktionen tragen `Idempotency-Key` (wie bestehende
  Economy-Idempotenz).

### 3.3 Halo AI

**Verantwortung:** Gesprächsführung, Wissensquellen, Testlabor,
Modellverwaltung über das bestehende lokale Ollama (Port 11434).

**Grenzen:** Halo führt keine Discord-Aktionen ohne explizite, bestätigte
Aktion aus. Wissensquellen werden lokal indexiert. Kein externer KI-Dienst
ohne Owner-Freigabe. Die Engine bleibt alleiniger Zugriffspunkt; der Client
spricht Halo über die Engine-API an.

### 3.4 Data Layer

**Bestand (bleibt zunächst unverändert):**

- 9 SQLite-Datenbanken: `fallen-heaven-index.sqlite3`, `accounts.sqlite3`,
  `advanced-discord.sqlite3`, `halo.sqlite3`, `image-moderation.sqlite3`,
  `inactive-reminders.sqlite3`, `activity-bus.sqlite3`,
  `voice-log-state.sqlite3`, `message-deletion-archive.sqlite3`.
- JSON-Stores (u. a. `guild-configs.json`, Modulkonfigurationen, Booster- und
  Verify-Zustände), Protokolle, Backups.
- Speicherort: `%APPDATA%` des angemeldeten Windows-Benutzers (Bestand).

**Vorschlag:**

- **Schema-Versionierung** pro SQLite-Datei (`PRAGMA user_version`) und
  Migrationsskripte mit Vorher-Sicherung.
- **Ein Datenzugriffsmodul** in der Engine; der Client sieht nur DTOs.
- **Backup/Restore** bleibt zweistufig: konsistenter Snapshot (SQLite
  `VACUUM INTO`/Backup-API + JSON-Kopien) und portables Backup; Restore
  validiert Version und Integrität, schreibt ein Abschluss-Journal und kann
  zurückrollen.
- **Datenpfade** werden über eine zentrale Funktion aufgelöst; ein späterer
  Wechsel auf `%LOCALAPPDATA%` oder einen frei wählbaren Datenordner ist
  Owner-Entscheidung und braucht eine Migration.

### 3.5 Security Layer

| Baustein | IST | Vorschlag 5.0 |
| --- | --- | --- |
| Dashboard-Anmeldung | Discord-OAuth2, JWT | beibehalten; zusätzlich lokale Client-Anmeldung per Capability-Token |
| Berechtigungen | Rollen/Teamfreigaben, teils Kommalisten | zentrale Berechtigungsprüfung in der Engine, UI blendet nur aus |
| Credentials | DPAPI CurrentUser, verschlüsselte Ablage | beibehalten; kein Token im Client; Rotation und Audit |
| Lokale Schnittstelle | Express auf Loopback, CSP deaktiviert | Loopback-only, Token, Origin-Prüfung, strikte CSP für Webinhalte, Rate-Limits |
| Prozessschutz | Einzelinstanz, Release-Gate | Lockfile + Mutex, Health-Heartbeat, signierte Updates |
| Audit | Abschluss-Journal, Protokolle | unveränderliches Audit-Log für sicherheitsrelevante Aktionen |
| Update | App-Update (Electron) + Bot-Hinweise | getrennte, signierte Kanäle für Client und Engine; kein Auto-Deploy |
| Secrets | `.env`/Konfiguration lokal | weiterhin nur lokal; Secret-Scan in CI und Hooks; keine Secrets in GitHub |

## 4. Prozess- und Lebenszyklusregeln

| Ereignis | Verhalten |
| --- | --- |
| Client startet | prüft Engine-Health; zeigt „Engine nicht erreichbar“ mit Startoption, startet sie aber nicht ungefragt |
| Client schließt | Engine läuft weiter; Client meldet sich sauber ab |
| Client stürzt ab | Engine läuft weiter; beim nächsten Start wird der Zustand neu geladen |
| Engine stürzt ab | Client zeigt Fehlerzustand und Neustartoption; Gateway-Reconnect durch Engine |
| Engine-Update | Client bleibt lauffähig; API-Version wird geprüft; kompatible Clients werden nicht beendet |
| Client-Update | löst keine Discord-Aktionen aus; Engine bleibt unberührt |
| Doppelstart Engine | zweite Instanz beendet sich mit Code und Meldung; keine zweite Gateway-Verbindung |
| Erststart | Ersteinrichtung mit Sicherheitsprüfung, keine automatischen Discord-Aktionen |
| Backup | Engine pausiert Schreibvorgänge kurz oder nutzt SQLite-Backup-API; Journal |
| Restore | nur mit Bestätigung, Validierung und Rückrollpunkt |

## 5. Datenfluss (Beispiel: Modul umschalten)

1. Nutzer schaltet im Client ein Modul um.
2. Client sendet `PATCH /api/v1/modules/:id` mit Capability-Token und
   Idempotency-Key.
3. Engine prüft Berechtigung, validiert Konfiguration, schreibt in den Store,
   startet/stoppt Modulressourcen, schreibt Audit-Eintrag.
4. Engine sendet Ereignis `module.updated` an alle verbundenen Clients.
5. Client aktualisiert die Ansicht; bei Fehler zeigt er den Fehlerzustand mit
   unverändertem, bestätigtem Zustand (kein veralteter Erfolg).

## 6. Was aus dem Bestand wiederverwendet wird

- **Unverändert (A):** fachliche Kernlogik der 33 Module, Sicherheitskorrekturen
  (Verify V5, Halo-Qualität, Teamfreigabe, Journal, Rollenprüfung,
  Protokollsicherung, Thread-Löschung, Booster-Logik, Economy-Idempotenz, VIP,
  Backup/Restore, Doppelprozess-Schutz), Datenbanken und Stores.
- **Verbessert (B):** Fehlerformat, zentrale Timer-Registry, Berechtigungsprüfung,
  Schema-Versionierung, CSP, Diagnose-Zusammenführung.
- **Neu (C):** Desktop-Client, Designsystem, lokale API mit Capability-Token,
  Prozessaufsicht/Health, Update-Trennung.
- **Ersetzt (D):** Electron-spezifische Renderer-/Preload-/IPC-Schicht, falls
  der Owner gegen Electron entscheidet.
- **Veraltet/redundant (E):** doppelte Changelogs, doppelte Diagnose-Einstiege,
  Cinema-Reste (bereits entfernt), Root-Debugreste.
- **Owner-Entscheidung (F):** inoffizielle Discord-Funktionen
  (Account-Verwaltung, Advanced Discord), Halo-Modellwahl, Dienstmodus,
  Datenpfadwechsel, Lizenz.

## 7. Offene Architekturentscheidungen (Owner)

1. Desktop-Technologie (Electron, Tauri 2, Rust + GPUI oder begründete
   Alternative).
2. Frontend-Framework (bei Web-Oberfläche: React, Svelte, Vue oder Vanilla;
   bei GPUI: eigene Komponenten).
3. Engine-Betriebsart: manuell gestartet, Autostart oder Windows-Dienst.
4. Verbleib der inoffiziellen Discord-Funktionen.
5. Datenpfad: `%APPDATA%` beibehalten oder migrieren.
6. Update-Kanäle und Signaturverfahren.
7. Lizenz des neuen Repositories.

## 8. Bewusst nicht enthalten

- Keine vollständige Implementierung, keine API-Spezifikation in OpenAPI,
  keine Datenbankschemata, keine UI-Mockups als Enddesign.
- Keine Festlegung auf eine Technologie oder ein Frontend-Framework.
- Keine Phase-03-Arbeit.
