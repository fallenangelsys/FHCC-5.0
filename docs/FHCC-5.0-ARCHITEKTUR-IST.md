# FHCC 5.0 – Architektur IST (Bestand 4.2.1-test.7)

Stand: 18.12.2026 · Lesende Bestandsaufnahme · Quellen: Quellcode und
vorhandene Dokumente; Laufzeitangaben nur aus lesender Prozess-/Port-Beobachtung.

## 1. Prozessmodell

```
┌──────────────────────────────────────────────────────────────────────┐
│ Electron-Hauptprozess (desktop/main.cjs, 2.955 Zeilen)               │
│ Fenster · Tray · Einzelinstanz · Erstanlauf-Sperre · Setup · Update  │
│ IPC (57 Handler) · Account-Verwaltung · Prozess-Supervisor           │
│ Portable-Backup · Control-Token · Update-Prüfung                     │
└───────────────┬───────────────────────────────────┬──────────────────┘
                │ IPC (contextBridge, 52 Kanäle)    │ spawn/HTTP Control-Token
┌───────────────▼───────────────────┐   ┌───────────▼──────────────────┐
│ Renderer (desktop/renderer/)      │   │ Bot-/Dashboard-Prozess       │
│ sandbox, contextIsolation, kein   │   │ src/index.js (6.099 Zeilen)  │
│ Node · app.js 9.763 Zeilen ·      │   │ discord.js 14 Gateway ·      │
│ 48 JS · 20 CSS · 2 HTML           │   │ Express 5 auf 127.0.0.1:3000 │
│ Ansichten, Dialoge, Toasts        │   │ 168 Routen · 33 Module ·     │
└───────────────────────────────────┘   │ SQLite/JSON · Timer          │
                                        └───────────┬──────────────────┘
                                                    │ HTTP 127.0.0.1:11434
                                        ┌───────────▼──────────────────┐
                                        │ Ollama (Halo, Bildmoderation)│
                                        └──────────────────────────────┘
Extern/lokal: Watchdog (FHCC-Server, Windows-Aufgabenplanung), DPAPI (PowerShell),
Discord API/Gateway, GitHub Releases (Update).
```

**Beobachtet am 18.12.2026 (nur lesend):** 7 `FHCC.exe`-Prozesse, Bot auf
`127.0.0.1:3000`, Remote-Debugging `127.0.0.1:9222`, Ollama auf `127.0.0.1:11434`.
Der Renderer ist nicht als eigener Prozessname sichtbar (läuft als
`FHCC.exe --type=renderer`).

## 2. Electron-Hauptprozess

- **Fenster:** `desktop/app-window.cjs`, `window-bounds.cjs`, `createWindow()`
  in `main.cjs`; `webPreferences`: `nodeIntegration: false`,
  `contextIsolation: true`, `sandbox: true` *(Codebeleg)*. Fenstergröße/-position
  in `window-state.json`.
- **Titelleiste/Tray:** eigene Titelleiste (`window-titlebar.js`, `window-chrome.css`),
  Tray (`createAppTray()`, `tray-mode.cjs`), Schließen blendet in den Tray aus
  (`resolveCloseAction`).
- **Einzelinstanz:** `app.requestSingleInstanceLock()` *(Codebeleg)*; ein zweiter
  Start wird abgefangen.
- **Erstanlauf-Sperre:** `first-start-gate.cjs` + `startup-mode.cjs`; automatische
  Startpfade dürfen die Sperre nicht aufheben, nur manueller Start oder
  `--start-bot --approve-first-start`; Standard-Startmodus `manual`.
- **Headless-Modus:** `--headless-bot` / `--quit-running` in `startup-mode.cjs`.
- **Setup:** eigenes Fenster `setup.html`/`setup.js` mit `setup-preload.cjs`;
  speichert Bot-Token/OAuth-Zugangsdaten in `secrets.bin`/`credentials/` (DPAPI).
- **Fenster-IPC:** `window:set-fullscreen`, `window:close-response`.
- **Prozess-Supervisor:** `desktop/process-supervisor.cjs` (43 KB): startet den
  Bot als Kindprozess, prüft `/api/app/health`, wählt Ersatzports
  (`candidateServicePorts`), Backoff (`nextBackoffDelay`), Restart-Budget,
  Log-Schwärzung (`redactLogValue`); `bot:control` (`start`/`stop`/`restart`),
  `bot:state`, `bot:ensure-dashboard`.
- **Control-Token:** generiertes Token zwischen Hauptprozess/Renderer und
  Bot-Dashboard; Dashboard-Routen für Desktop-Aktionen nutzen `requireDesktopApp`
  (z. B. `PUT /api/app/web/positions`).
- **Update:** `update-check.cjs`, `update-source.cjs`, `latest.yml` (Version,
  Größe, SHA-512); IPC `app:check-update`, `app:install-update`,
  `app:update-settings*`, `app:update-source*`, `app:update-token-set|clear`,
  `app:update-channel-test`; stiller Installer-Start (`cmd.exe /c updater`,
  `detached`, `windowsHide`).
- **Diagnose/Logs:** `app:info`, `app:logs`, `app:diagnostics`,
  `app:get-live-diagnostics`, `app:export-diagnostics`, `app:open-data-folder`,
  `app:open-log-folder`, `app:open-update-folder`, `app:open-external`,
  `app:base-url`; `readSanitizedLogTail` für `main-process.log` und `bot-crash.log`.
- **Portable-Backup:** `app:portable-backup-export|import`; Bot wird vor Import
  gestoppt, Format `FHCC-PORTABLE-1` (scrypt + verschlüsselter Stream,
  Transaktionsersatz).
- **Autostart:** `app:windows-autostart`, `app:windows-autostart-set` →
  `app.setLoginItemSettings`.
- **Fenster-/Sitzungsschutz:** `renderer-session.cjs`, `service-state.cjs`,
  `desktop/credential-status.cjs` (`security:secret-status`).

## 3. Preload und Renderer

- **Preload:** `desktop/preload.cjs`, 52 `ipcRenderer.invoke/send`-Kanäle;
  `contextBridge`-API für App-Info, Fenster, Setup, Accounts, Auth, API-Anfragen,
  Portables, Sicherheit.
- **Renderer-Umfang:** 48 JS-, 20 CSS-Dateien, 2 HTML (`index.html` 878 Zeilen,
  `setup.html`), insgesamt 67.281 Zeilen. Größte: `ui-desktop.css` 16.740,
  `app.js` 9.763, `ui-base.css` 8.011, `web-editor.js` 4.027,
  `server-management.js` 3.309.
- **Ansichten:** `data-view` in `index.html`: Übersicht, Web, Serververwaltung,
  Account-Verwaltung, Module, Embed Studio, System; zusätzlich Live-Diagnose.
  Wechsel über `fh:view-change`; Kommandopalette (`Strg+K`).
- **Komponenten:** eigene Titelleiste, Modulkarten, Modulformulare
  (`module-config-inputs.js`), `resource-picker.js` (Ressourcenauswahl für Kanäle/
  Rollen), `virtual-lists.js`, `dialog-manager.js`, `showAppConfirm` /
  `toast` zentral in `app.js`, 10 `<dialog>`-Elemente in `index.html`
  (`message-archive-panel`, `member-action-dialog`, `backup-restore-dialog`,
  `vip-confirm-dialog`, `acc-dialog`, `acc-diagnostics-dialog`,
  `portable-backup-dialog`, `studio-json-import-dialog`, `command-palette`,
  `emoji-rename-confirm-dialog`).
- **Eigene Panels:** `halo-panel.js`/`halo.css`, `image-moderation-panel.js`/
  `image-moderation.css`, `advanced-discord-panel.js`, `activity-race-studio.js`,
  `counting-panel.js`, `levels-panel.js`, `inactive-reminder-panel.js`,
  `temp-voice-ui.js`, `verify-panel.js`, `verify-v5-studio.js`,
  `economy-panel-studio.js`, `module-embed-studio.js`, `web-editor.js`.
- **API-Zugriff:** `apiRequest` gegen `http://127.0.0.1:<port>` mit Sitzungscookie;
  Request-Guard (`request-guard.js`), Poll-Scheduler (`stability.js`).

## 4. Bot-/Dashboard-Prozess

- **Einstieg:** `src/index.js` (6.099 Zeilen, 110k-Zeilen-`src` insgesamt):
  lädt `.env`, startet discord.js-Client, Express-App, Module, Timer und Datenbanken.
- **Gateway-Intents (Codebeleg):** `Guilds`, `GuildMembers`, `GuildMessages`,
  `MessageContent`, `GuildMessageReactions`, `GuildVoiceStates`,
  `GuildPresences`, `GuildModeration`, `DirectMessages`,
  `AutoModerationExecution`, `AutoModerationConfiguration`.
- **HTTP-Dashboard:** Express 5, `helmet({ contentSecurityPolicy: false })`,
  `cookie-parser`; Bindung `FALLEN_HEAVEN_BIND_HOST` Standard `127.0.0.1:3000`;
  **168 Routen** in `src/dashboard.js` (3.037 Zeilen). Präfixe: `/api/guild` 147,
  `/api/auth` 8, `/api/system` 4, `/api/config` 3, `/api/configs` 2,
  `/api/dashboard` 1, `/api/guilds` 1, `/api/live` 1, `/api/ping` 1.
- **Authentifizierung:** Discord-OAuth2 im Systembrowser, Redirect
  `http://127.0.0.1:3000/api/auth/discord/callback`; Sitzung als JWT im
  HttpOnly-Cookie; OAuth-State als JWT; `requireAuth` und `requireGuildAccess`
  (Guild-Bindung, `singleGuild.js`: nur Fallen Heaven bzw.
  `FALLEN_HEAVEN_GUILD_ID`).
- **Routen mit `requireAuth`:** 161 von 168; ohne Auth sind nur
  `/api/auth/status`, `/api/auth/discord/login`, `/api/auth/discord/callback`,
  `/api/auth/native/start|status|consume` und `/api/ping` *(Codebeleg, 3-Zeilen-Fenster)*.
- **Module:** 33 fachliche + `advancedDiscord` (Systemfeature); Registrierung über
  `featureCards` in `src/defaultConfig.js`; Einbindung in `src/index.js`;
  Bereitschaftsprüfung `src/runtime/moduleReadiness.js`.
- **Datenbanken:** `better-sqlite3` 13.0.2 (natives Modul, in `app.asar.unpacked`);
  Adapter `src/runtime/sqliteAdapter.js`; Migrationen additiv/idempotent
  (Qualitätsregel).
- **Halo:** `createHaloService`, `createHaloDiscordRuntime`; Ollama unter
  `OLLAMA_URL` (Standard `http://127.0.0.1:11434`), Standardmodell
  `qwen3.5:4b-q4_K_M`; 31 Dateien, 11.911 Zeilen; Tabellen in `halo.sqlite3`.
- **Verify V5:** `memberVerify.js` + `features/verify/` (20 Dateien, 9.645 Zeilen);
  Zustandsmaschine, Qualitätswächter, Rollen-Policy, Abschluss-Journal,
  Wiederanlauf, Transkripte, Nachrichtenkatalog (DE/EN), Design-Versionen.
- **Hintergrund-Timer:** `setInterval` in über 20 Dateien (u. a. `activityRace`,
  `birthdays`, `botUpdates`, `counting`, `forumCleaner`, `haloDiscord`,
  `heavenEconomy`, `imageModerationService`, `inactiveReminder`, `levels`,
  `memberManagement`, `memberVerify`, `serverBackup`, `serverContext`,
  `boostRoles`, `customRichPresence`, `activityBus`, `runtime/memberActivity`,
  `runtime/launcher.cjs`, `src/index.js`).
- **Single-Guild-Bindung:** `/api/guilds` liefert nur die gebundene Guild; andere
  `guildId` → 404; Bot verlässt andere Server beim Start und bei Einladung (Doku).

## 5. Datenpfade und Speicherorte

| Zweck | Pfad / Datei |
| --- | --- |
| App-Benutzerdaten | `%APPDATA%\FALLEN HEAVEN Control Center` |
| Laufzeitwurzel | `...\runtime` (`bot.lock`, `logs/`, `backups/`, `helpers/`, `gate-logs/`) |
| Datenwurzel | `...\runtime\data` (per `FALLEN_HEAVEN_DATA_DIR` überschreibbar) |
| Serverkonfiguration | `guild-configs.json`, `reaction-role-rules.json`, `seed-guild-configs.json` (nur Seed) |
| Serverindex | `server-index\fallen-heaven-index.sqlite3` (Nachrichten, FTS, `member_stats`, `jobs`, Checkpoints) |
| Accounts | `accounts\accounts.sqlite3` |
| Advanced Discord | `advanced-discord\advanced-discord.sqlite3` (14 `advanced_*`-Tabellen) |
| Halo | `halo\halo.sqlite3` (`halo_sessions`, `halo_messages`, `halo_memory`, `halo_user_prefs`) |
| Bildmoderation | `image-moderation.sqlite3` (`im_*`) |
| Inaktivität | `inactive-reminders.sqlite3`, Voice-Log-Datenbanken |
| Ereignisse | `activity-bus.sqlite3`, `system-event-scan.json` |
| Entwürfe/Designs | `verify-v5-designs.json`, `verify-transcripts.json`, `module-embeds` in Guild-Konfiguration, `web-editor.json` |
| Bilder | `studio-images\`, `web-editor-images\`, Embed-Asset-Cache |
| Backups | `data\server-backups\`, `runtime\backups\`, `data\backups\` |
| Zugangsdaten | `credentials\`, `secrets.bin` (DPAPI CurrentUser), Account-Tokens je Account DPAPI |
| Einstellungen | `startup-settings.json`, `update-settings.json`, `window-state.json`, `window-state-setup.json`, `update-settings.json` |
| Protokolle | `runtime\logs\main-process.log`, `bot-crash.log`, Launcher-Logs |
| Installation | `%LOCALAPPDATA%\Programs\FHCC` (`FHCC.exe`, `resources\app.asar`, `app.asar.unpacked`) |

## 6. Schnittstellen im Überblick

### 6.1 HTTP-Routen (168, `src/dashboard.js`)

- **Auth (8):** Discord-OAuth-Login/-Callback, `/api/auth/me`, `/api/auth/status`,
  Logout, native Auth (`/start`, `/status`, `/consume`).
- **Guild (147):** Konfiguration, Mitglieder, Kanäle, Rollen, Nachrichten,
  Modul-Embeds, Halo, Verify V5, Economy/VIP, Boosts, Counting, TempVoice,
  Public-Call-Vote, Role-Saver, Activity-Race, Inaktivität, Bildmoderation,
  Server-Backups, Systemereignisse, Live-Status, Advanced Discord,
  Studio-Bilder, Embed senden/bearbeiten.
- **System (4):** `GET /api/system/status`, `POST /api/system/start|stop|restart`.
- **Weitere:** `/api/ping`, `/api/guilds`, `/api/configs`, `/api/config/:guildId`,
  `/api/dashboard/schema`, `/api/live/status`.
- **Web-Editor-Routen in `src/index.js`:** `/app/web-editor.html`,
  `/api/web/positions`, `/api/web/positions/events` (SSE),
  `PUT /api/app/web/positions` (nur Desktop), Bildroute über
  `src/webEditorImagesRouter.js`.

### 6.2 IPC-Kanäle (57 Handler, `desktop/main.cjs`)

- **App/System:** `app:update-settings`, `app:update-settings-set`,
  `app:check-update`, `app:install-update`, `app:startup-mode`,
  `app:startup-mode-set`, `app:windows-autostart`, `app:windows-autostart-set`,
  `app:update-source`, `app:update-source-set`, `app:update-token-set`,
  `app:update-token-clear`, `app:update-channel-test`, `app:info`, `app:logs`,
  `app:diagnostics`, `app:get-live-diagnostics`, `app:open-data-folder`,
  `app:open-log-folder`, `app:open-update-folder`, `app:open-external`,
  `app:base-url`, `security:secret-status`.
- **Bot:** `bot:control`, `bot:ensure-dashboard`, `bot:state`.
- **Setup:** `setup:status`, `setup:save-bot-token`, `setup:save-credentials`,
  `setup:save-halo-token`, `setup:delete-halo-token`, `setup:delete-bot-token`,
  `setup:open-main`, `app:open-setup`, `setup:portable-backup-import`.
- **Portable:** `app:portable-backup-export`, `app:portable-backup-import`.
- **Accounts:** `accounts:list|create|update|set-token|clear-token|test|probe|toggle|reconnect|assign-tasks|prepare-removal|cancel-removal|remove|diagnostics`.
- **API/Auth/Fenster:** `api:request`, `auth:discord-login`, `auth:logout`,
  `window:set-fullscreen`, `window:close-response`.

## 7. Sicherheitsmechanismen (IST)

- **Renderer-Härtung:** `contextIsolation: true`, `sandbox: true`,
  `nodeIntegration: false`; nur Preload-Brücke; keine direkten Node-APIs.
- **Dashboard:** Bindung nur an Loopback (`127.0.0.1`); JWT-Sitzung im
  HttpOnly-Cookie; OAuth-State-JWT; Same-Origin-/Loopback-Prüfungen;
  `requireAuth` + `requireGuildAccess` auf 161/168 Routen; Control-Token für
  Desktop-Aktionen. **Helmet CSP ist deaktiviert** (`contentSecurityPolicy: false`).
- **Credentials:** DPAPI `CurrentUser` über PowerShell (`CryptProtectData`),
  keine Klartext-Tokens in Guild-Konfiguration, Logs oder Renderer; Account-Token
  nur über Account-Service; Release-Token in `secrets.bin`.
- **Update:** Manifest (`latest.yml`) liefert Version, Größe und SHA-512;
  Installer ohne passenden Hash/Größe wird verworfen; stiller Installer;
  kein Auto-Publish ohne Release-Gate.
- **Backup:** Portable-Backup verschlüsselt (Format `FHCC-PORTABLE-1`, scrypt
  N=32768/r=8/p=1, authentisierter Stream), Pfad-/Symlink-Schutz,
  transaktionaler Ersatz.
- **Betrieb:** Einzelinstanz-Sperre, Erstanlauf-Sperre, Bot-Lock
  (`runtime/bot.lock`), Restart-Budget im Supervisor, Testisolation
  (`assertTestIsolation`, `assertSafeWritePath`).
- **Discord:** Guild-Bindung an Fallen Heaven; Bot verlässt fremde Server;
  Rollenprüfungen; `Administrator` an 23 Stellen referenziert (Prüfung/Anforderung).
- **Bekannte Lücken:** CSP deaktiviert; inoffizielle Benutzeraccount-Tokens
  (rechtliches Risiko); Berechtigungen teils als Kommalisten (F-09);
  Schutz vor Doppelprozessen nur lokal.

## 8. Windows-Integration, Installer, Release-Gate, Updates

- **Windows:** `app.setLoginItemSettings` (Autostart), Tray, Einzelinstanz,
  Benutzerdaten unter `%APPDATA%`, Installation unter `%LOCALAPPDATA%`,
  PowerShell für DPAPI, Watchdog über `FHCC-Server` und Skripte unter
  `scripts/windows-server` (Doku; `watchdog.log`/`watchdog-boot-grace.txt`
  beobachtet).
- **Installer:** electron-builder 26.15.7, NSIS x64, `oneClick: false`,
  `allowToChangeInstallationDirectory: false`, `deleteAppDataOnUninstall: false`,
  `asar: true`, `asarUnpack: better-sqlite3`, `npmRebuild: false`,
  `artifactName: FHCC-Setup-${version}-${arch}.${ext}`; beobachtetes Artefakt
  4.2.1-test.7: 176.626.634 Bytes.
- **Release-Gate:** `scripts/mandatory-checks.json` (23 Release-Checks),
  `scripts/release-gate.cjs` schreibt `.release-gate/receipt.json` mit Version,
  Commit und Quelltext-Prüfsumme; `build:win` ergänzt Artefakt-Prüfsumme
  (`seal`); `release:publish` prüft Bestätigung (Version, Commit,
  Quelltext-Prüfsumme, Artefakt-Prüfsumme).
- **Updates:** App-Update über GitHub-Release-Kanal
  (`https://github.com/fallenangelsys/fhcc-releases`, `latest.yml`,
  SHA-512, Größe); Bot-Update-Hinweise über das Modul `botUpdates` und
  `bot-changelog.json`. Zwei getrennte Update-Wege.

## 9. Backup und Wiederherstellung

- **Serverstruktur:** `buildServerStructureSnapshot`, `listServerStructureBackups`,
  `createServerStructureBackup`, `previewServerStructureRestore`,
  `restoreServerStructureBackup` in `src/features/serverBackup.js`; Speicher
  `data/server-backups/`; Routen `GET/POST /api/guild/:guildId/server-backups`,
  `POST .../:backupId/preview-restore|restore`.
- **Portable-Gesamtbackup:** `.fhccbackup` mit Daten, Bildern, Embed-Entwürfen,
  Einstellungen und Zugangsdaten; Export/Import über IPC; Import stoppt den Bot
  und ersetzt Ziele transaktional; `runtime/data`, `runtime/backups`,
  `runtime/logs`, `credentials`, `secrets.bin`, `startup-settings.json`,
  `update-settings.json`.
- **Lokale Installations-Backups:** `FHCC-Backups` (beobachtet; nicht verändert)
  und `docs/TESTBUILD-BACKUP-ROLLBACK.md` (Doku).

## 10. Architekturbewertung (Kurzfassung)

Die IST-Architektur ist funktionsfähig, robust gegen Abstürze des Bots
(Supervisor/Health) und sichert Credentials per DPAPI. Die Hauptlasten für
FHCC 5.0 sind: ein monolithischer Bot-Prozess für Gateway, Dashboard und alle
Module; ein starker Electron-Renderer mit 67k Zeilen UI-Code; verteilte
Zuständigkeiten zwischen Main-Prozess und Bot; drei konkurrierende
Boost-Datenquellen; die inoffizielle Discord-Integration; und eine sehr breite
Routenfläche mit deaktivierter CSP. Details: [Technische Schulden](FHCC-5.0-TECHNISCHE-SCHULDEN.md).
