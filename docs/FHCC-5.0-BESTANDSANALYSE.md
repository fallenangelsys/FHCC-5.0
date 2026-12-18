# FHCC 5.0 – Bestandsanalyse (Phase 01)

Stand: 18.12.2026 · **Reine lesende Aufnahme.** Keine Datei im bestehenden Projekt
geändert, kein Dienst gestartet oder gestoppt, keine Tests ausgeführt, keine
produktiven Daten gelesen oder verändert. Dieses Dokument fasst die detaillierte
[Funktionsmatrix](FHCC-5.0-FUNKTIONSMATRIX.md), die
[Architektur IST](FHCC-5.0-ARCHITEKTUR-IST.md), die
[Technischen Schulden](FHCC-5.0-TECHNISCHE-SCHULDEN.md) und die maschinenlesbare
Aufnahme `research/EXISTING-FHCC-INVENTORY.json` zusammen.

## 1. Methode und Grenzen

- **Gelesen:** Quellcode im Projektordner (`src/`, `desktop/`, `tests/`, `scripts/`,
  `package.json`), vorhandene Dokumentation (`AGENTS.md`, `README.md`, `docs/*`,
  `docs/engineering/*`), Maschinenlesbarkeit über `src/defaultConfig.js`.
- **Verifiziert:** installierte App-Version aus `app.asar` (`package.json`),
  Prozessliste und offene Loopback-Ports (nur lesend, per CIM/NetTCPConnection),
  Dateigrößen, Zeilenzahlen, Routen-, IPC- und Preload-Zahlen, Modul- und
  Feldlisten, Testdateiliste.
- **Nicht geprüft:** Laufzeitverhalten der Module, Discord-Verbindungen, echte
  Datenbankinhalte, Tests, Installer-Lauf, Update-Lauf, UI-Klickpfade. Aussagen
  dazu stammen aus vorhandenen Berichten und sind als *(Doku)* markiert.
- **Arbeitsstand:** Der Quellordner hat lokale Änderungen (123 geänderte, 2
  gelöschte, 288 nicht verfolgte Dateien laut `git status`) und ist 64 Commits vor
  `origin/main`. Zeilenzahlen beziehen sich auf diesen Arbeitsstand. Die
  installierte App entspricht `package.json` 4.2.1-test.7; ob jeder lokale
  Arbeitsstand bereits im Installer enthalten ist, wurde nicht geprüft.

## 2. Versionsstand

| Gegenstand | Befund | Beleg |
| --- | --- | --- |
| Installierte App | **4.2.1-test.7** (`name: fhcc`) | `app.asar` → `package.json` gelesen |
| Installationsort | `%LOCALAPPDATA%\Programs\FHCC` | Dateisystem, lesend |
| Installierter Installer-Build | `FHCC-Setup-4.2.1-test.7-x64.exe`, 176.626.634 Bytes, 18.12.2026 00:28 | `dist/` (nicht verändert) |
| Quellstand | `package.json` Version 4.2.1-test.7, Produktname FHCC, App-ID `de.fallenheaven.discordbot` | Datei gelesen |
| Laufzeitversionen | Electron 43.8.1, electron-builder 26.15.7, Node `>=24.16.0 <27`, discord.js 14.27.0, better-sqlite3 13.0.2, Express 5.2.1, Helmet 8.3.0, jsonwebtoken 9.0.3, Vitest ^5.0.0, ESLint ^10.10.0 | `package.json` |
| Git | Branch `main`, 64 Commits vor `origin/main`, 123 geänderte + 288 unverfolgte Dateien | `git status`, `git rev-list` |
| Alte Doku | `docs/FUNKTIONSINVENTAR.md` und `docs/MODUL-AUDIT.md` beschreiben 4.1.4-test.127 (9.12.2026); `docs/FEHLERLISTE.md` gleicher Stand | Dateien gelesen |

**Abweichung zur älteren Doku:** Cinema wurde entfernt (`src/features/cinema`
fehlt, keine Cinema-Routen mehr in `src/dashboard.js`, `ensureCinemaAccountsRetired`
in `accountsFeature.js`). Der Konto-Zweck `cinema` bleibt als leerer Altbestand.
Die älteren Dokumente führen Cinema noch als Modul; das ist überholt.

## 3. Laufzeitbeobachtung (nur lesend, 18.12.2026)

- **FHCC.exe:** 7 Prozesse (Hauptprozess, 2 Renderer, GPU-Prozess, 2 Utility-Prozesse,
  ein weiterer Prozess). Der Hauptprozess läuft mit `--remote-debugging-port=9222`.
- **Port 3000:** Bot-/Dashboard-Dienst auf `127.0.0.1` (PID des Bot-Prozesses).
- **Port 9222:** Remote-Debugging des laufenden FHCC.exe (nur Loopback).
- **Port 11434:** `ollama.exe serve` (Ollama, nur Loopback).
- **Weitere Prozesse:** DiscordBotClient (Test-Client des Nutzers), nicht Teil von FHCC.
- **Speicher:** 63.267 MB gesamt, 42.899 MB frei; Datenträger C: 755 GB frei.
- **Hardware:** MINISFORUM EliteMini, AMD Ryzen 9 PRO 8945HS (8 Kerne/16 Threads,
  Radeon 780M), Windows 11 Pro Build 26300, 64 GB RAM, Display 2560×1440.
- **Störfaktor:** Die produktive App und Ollama liefen während der Analyse weiter.
  Es wurde nichts an Energieeinstellungen, Diensten oder Systemkonfiguration geändert.

## 4. Quellcode-Inventar

| Bereich | Dateien | Zeilen | Anmerkung |
| --- | --- | --- | --- |
| `src/` (Bot, API, Module, Runtime) | 177 | 110.098 | inkl. 31 Halo-, 20 Verify-Dateien |
| `desktop/` (Main, Preload, Renderer) | 125 | 101.780 | Renderer allein 67.281 Zeilen |
| `tests/` (Vitest) | 98 | 17.840 | 96 `*.test.js` + 2 Hilfsdateien |
| `scripts/` | 379 | – | Build, Release, Smoke-Suiten, Watchdog |
| `src/dashboard.js` | 1 | 3.037 | **168 HTTP-Routen** |
| `desktop/main.cjs` | 1 | 2.955 | **57 IPC-Handler** |
| `desktop/preload.cjs` | 1 | – | **52 Preload-Kanäle** |
| `src/defaultConfig.js` | 1 | 3.707 | **34 FeatureCards = 33 fachliche Module + 1 Systemfeature; 531 Felder** |

**Größte Dateien:** `desktop/renderer/ui-desktop.css` 16.740 Zeilen,
`desktop/renderer/app.js` 9.763, `desktop/renderer/ui-base.css` 8.011,
`desktop/renderer/web-editor.js` 4.027, `desktop/renderer/server-management.js`
3.309, `src/features/memberVerify.js` 7.358, `src/features/boostRoles.js` 4.622,
`src/index.js` 6.099, `src/features/halo/haloService.js` 3.500,
`src/features/verify/verifyV5Handlers.js` 2.817.

## 5. Architekturüberblick

Vier aktive Prozessrollen plus externe lokale Dienste:

1. **Electron-Hauptprozess** (`desktop/main.cjs`): Fenster, Tray, Einzelinstanz,
   Erstanlauf-Sperre, Setup, Update, IPC, Account-Verwaltung, Prozess-Supervisor,
   Portable-Backup, Control-Token.
2. **Renderer** (`desktop/renderer/`): reine Anzeige und Bedienung, sandboxed,
   `contextIsolation: true`, `nodeIntegration: false`, Preload-Brücke mit 52 Kanälen.
3. **Bot-/Dashboard-Prozess** (`src/index.js`): discord.js-Gateway, Express-Dashboard
   auf `127.0.0.1:3000`, 168 Routen, alle 33 fachlichen Module, SQLite-Zugriffe,
   Halo-Anbindung, Hintergrund-Timer.
4. **Ollama** (`127.0.0.1:11434`): lokales Sprachmodell (Standard `qwen3.5:4b-q4_K_M`)
   für Halo und Bildmoderation.
5. **Watchdog** (separat, `FHCC-Server`/`scripts/windows-server`): Health-Überwachung
   und Wiederanlauf (Doku; im Betrieb als Ordner/Protokoll beobachtet).

**Datenhaltung:** `%APPDATA%\FALLEN HEAVEN Control Center\runtime\data` mit
`guild-configs.json`, 9 SQLite-Datenbanken (`fallen-heaven-index.sqlite3`,
`accounts.sqlite3`, `advanced-discord.sqlite3`, `halo.sqlite3`,
`image-moderation.sqlite3`, `inactive-reminders.sqlite3`, `activity-bus.sqlite3`,
`voice-log-state.sqlite3`, `message-deletion-archive.sqlite3`) und vielen
JSON-Stores; Zugangsdaten in `credentials/` und `secrets.bin` (DPAPI CurrentUser).

## 6. Module (vollständig)

Alle 34 FeatureCards sind standardmäßig aktiviert (`enabled` nicht auf `false`
gesetzt); 33 sind fachliche Module, `advancedDiscord` ist als Systemfeature
markiert (`system: true`) und wird von `src/moduleCatalog.js` als Infrastruktur
klassifiziert.

| Nr. | ID | Titel | Bereich | Felder | Klasse | Quelldatei(en) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | accountGuard | Kontoschutz · Auto-Bann | Moderation | 10 | B | `accountGuard.js`, `runtime/accountGuardConfig.js` |
| 2 | botProfile | Bot Profil & Branding | Server | 11 | B | `src/index.js`, `defaultConfig.js` |
| 3 | customRichPresence | Custom Rich Presence | Server | 14 | F | `customRichPresence.js` |
| 4 | instantBanWords | Instant Wort-Ban | Moderation | 11 | B | `instantBanWords.js` |
| 5 | general | Allgemein | Server | 11 | B | `src/index.js`, `defaultConfig.js` |
| 6 | moderation | Moderationsassistent | Moderation | 24 | B | `moderation.js` |
| 7 | imageModeration | KI-Bildmoderation | Moderation | 33 | B | `imageModeration/*` (6 Dateien) |
| 8 | welcomeFarewell | Welcome / Farewell | Server | 14 | B | `welcomeFarewell.js` |
| 9 | birthdays | Geburtstage | Server | 11 | B | `birthdays.js`, `birthdaysDate.js` |
| 10 | autoresponder | Auto Responder | Server | 9 | F | `autoResponder.js` |
| 11 | levels | Leveling | Community | 15 | B | `levels.js` |
| 12 | activityRace | Aktivitäts-Liga | Community | 60 | B | `activityRace.js`, `activityCompletionThreads.js`, `activityBus.js` |
| 13 | tickets | Support-Tickets | Community | 15 | A | `tickets.js`, `ticketLifecycle.js` |
| 14 | logging | Serverprotokoll | Server | 10 | A | `logging.js`, `runtime/managedLogChannels.js` |
| 15 | forumCleaner | Forum-Cleaner | Server | 17 | A | `forumCleaner.js` |
| 16 | steamWorkshop | Steam Workshop | Community | 14 | F | `steamWorkshop.js` |
| 17 | emojiManager | Emoji-Verwaltung | Server | 5 | F | `emojiManager.js` |
| 18 | voiceChatCleaner | Voice-Chat-Cleaner | Community | 7 | A | `voiceChatCleaner.js` |
| 19 | tempVoice | TempVoice | Community | 18 | B | `tempVoice.js`, `tempVoiceRegions.js` |
| 20 | publicCallVote | Public-Call-Moderation | Community | 17 | F | `publicCallVote.js` |
| 21 | serverBackup | Server-Backup | System | 14 | B | `serverBackup.js` |
| 22 | memberManagement | Member Management | Server | 9 | B | `memberManagement.js`, `memberIntelligenceEngine.js`, `serverContext.js`, `voiceCoverage.js` |
| 23 | autoRole | Automatische Beitrittsrollen | Server | 8 | A | `autoRole.js`, `runtime/managedRoleService.js` |
| 24 | roleSwap | Rollen-Tausch | Server | 3 | F | `roleSwap.js` |
| 25 | counting | Zähl-Kanal | Community | 26 | B | `counting.js` |
| 26 | serverTagTracker | Server-Tag-Tracker | Server | 9 | B | `serverTagTracker.js` |
| 27 | boostRoles | Booster-Rollen | Server | 25 | C | `boostRoles.js`, `boostSystemIndex.js`, `boostSource.js` |
| 28 | heavenEconomy | Heaven Coins & VIP | Economy | 23 | B | `heavenEconomy.js` |
| 29 | antiraid | Raid-Schutz | Moderation | 12 | B | `antiraid.js` |
| 30 | memberVerify | Mitglieder-Verifizierung | Server | 39 | B | `memberVerify.js` + `verify/*` (20 Dateien) |
| 31 | botUpdates | Bot-Updates | System | 4 | A | `botUpdates.js`, `bot-changelog.json` |
| 32 | roleSaver | Rollen-Saver | Server | 8 | A | `roleSaver.js` |
| 33 | inactiveReminder | Inaktivitäts-Erinnerung | Community | 15 | B | `inactiveReminder.js`, `voiceCoverage.js`, `voiceLogImport.js` |
| – | advancedDiscord | Discord-Infrastruktur (System) | Infrastruktur | 10 | D | `advancedDiscord/*` (8), `accounts/*` (8) |

Die vollständige Feldliste je Modul steht in `research/EXISTING-FHCC-INVENTORY.json`
(`modules[].fieldKeys`) und in `src/defaultConfig.js`.

## 7. Bereiche außerhalb der 33 Module

Dashboard, Hauptnavigation, Serververwaltung, Embed Studio, Website Studio
(Web-Editor), Account-Verwaltung, Halo AI (31 Dateien, 11.911 Zeilen),
Halo-Testlabor, Halo-Wissensquellen, Verify V5 (Fachkern im Modul 30), Cinema
(entfernt), Systemverwaltung, Diagnose/Live-Diagnose, Backups,
Wiederherstellung, Einstellungen, Benachrichtigungen, Ereignisverwaltung,
Protokolle, Berechtigungen, Installer, Updates und Hintergrunddienste sind mit
Zweck, Schnittstellen, Speicherorten, Risiken und Klassifizierung in der
[Funktionsmatrix](FHCC-5.0-FUNKTIONSMATRIX.md) Abschnitt 5 beschrieben.

## 8. Datenhaltung

- **Konfiguration:** `guild-configs.json` (531 Felder, atomare Writes mit
  Schutzdatei/Recovery), `reaction-role-rules.json`, `startup-settings.json`,
  `update-settings.json`, `window-state.json`.
- **SQLite:** `fallen-heaven-index.sqlite3` (Nachrichten, Mitgliederstatistik,
  Jobs, FTS, Checkpoints), `accounts.sqlite3`, `advanced-discord.sqlite3`
  (14 `advanced_*`-Tabellen), `halo.sqlite3`, `image-moderation.sqlite3`,
  `inactive-reminders.sqlite3`, `activity-bus.sqlite3`,
  `voice-log-state.sqlite3`, `message-deletion-archive.sqlite3`.
- **JSON-Stores (Auswahl):** `activity-race.json`, `heaven-economy.json`,
  `heaven-economy-panels.json`, `boost-role-ledger.json`,
  `boost-index-status.json`, `member-verify.json`, `verify-transcripts.json`,
  `verify-v5-designs.json`, `tickets.json`, `counting-state.json`,
  `temp-voice.json`, `public-call-vote.json`, `server-tag-tracker.json`,
  `role-saver.json`, `role-swap-state.json`, `web-editor.json`, `tickets.json`
  u. v. m. (vollständige Suche über `grep`-Inventar möglich).
- **Backups:** `data/server-backups/`, `runtime/backups/`, `data/backups/`;
  Portable-Format `.fhccbackup`.
- **Bilder:** `data/studio-images/`, `data/web-editor-images/`, Embed-Asset-Cache.
- **Zugangsdaten:** `%APPDATA%\FALLEN HEAVEN Control Center\credentials/`,
  `secrets.bin`; Account-Tokens per DPAPI (CurrentUser) je Account.
- **Protokolle:** `runtime/logs/main-process.log`, `bot-crash.log`, Launcher-Logs.

## 9. Tests: Inventar (nicht ausgeführt)

- **Vitest:** 96 Testdateien (17.840 Zeilen inkl. 2 Hilfsdateien). Gruppen nach
  Dateiname: Verify 25, Halo 18, Boosts 7, Accounts/Presence 6,
  Module/Studio 6, Dashboard/Desktop/System 11, Sonstige 24.
- **Pflichtprüfungen:** `scripts/mandatory-checks.json` enthält 23 Release-Checks
  (u. a. architecture-guard, test-isolation, unit-tests, module-boundaries,
  module-logic, ui-contract, stage2-acceptance, headless-bot, advanced-discord,
  auth, economy, security, backup, roles, community, intelligence,
  design-pipeline, visual-ui, quality, release-readiness, cleanup-dist,
  release-gate-negative), 1 Acceptance-Check (`halo-model-real`, echtes Modell),
  1 manuellen Check (`screenshot-review`) und 3 zusätzliche Design-Checks.
- **Smoke-Suiten:** über `npm run test:*` gebündelt (u. a. `test:economy` mit 8
  Skripten, `test:security`, `test:community`, `test:ui-contract`); zahlreiche
  Skripte unter `scripts/`.
- **Nicht ausgeführt:** In Phase 01–02 wurden keine Tests des Altprojekts
  gestartet. Frühere Ergebnisse sind Doku, kein Nachweis für den aktuellen Stand.

## 10. Klassifizierung und bekannte Probleme

**Verteilung der 33 fachlichen Module:** A = 7 (tickets, logging, forumCleaner,
voiceChatCleaner, autoRole, roleSaver, botUpdates); B = 16; C = 1 (boostRoles);
F = 6 (customRichPresence, autoresponder, steamWorkshop, emojiManager,
publicCallVote, roleSwap); D = 1 Systemfeature (advancedDiscord); E = 1 Bereich
(Cinema, entfernt). Keine Funktion wird ohne Owner-Entscheidung entfernt.

**Bekannte Probleme (Quellen: `docs/FEHLERLISTE.md` Stand 9.12.2026, Register,
Codebeleg):**

- Drei konkurrierende Boost-Wahrheiten (F-05, hoch).
- Advanced Discord als Modul statt Infrastruktur (F-04, hoch).
- Inoffizielle Discord-Nutzung über Benutzeraccount-Tokens (rechtlich riskant).
- Fehlerbilder im Account-Löschfluss (F-01–F-03; spätere Korrekturen im Register
  dokumentiert, hier nicht nachgetestet).
- Insights-/Onboarding-Zahlen fehlerhaft (F-07, Doku).
- Start-Rate-Limits bei Inaktivitätsläufen (F-17, Doku).
- Übergroße Dateien (F-18) und monolithischer Bot-Prozess.
- Zwei Diagnose-Einstiege (F-13); zwei Changelog-Dateien.
- Verify-V5: 73 Legacy-Einträge ohne `state` bleiben unverändert; P0-V01 bis
  P0-V15 in 4.2.1-test.4/5 behoben (Register); Produktivabnahme offen.
- Halo-Modellaufwärmzeit ca. 10,7 s (F-19, Doku).
- Cinema entfernt; alte Doku noch nicht überall nachgeführt.

**Offene Punkte für Phase 03 (nur Vorschläge, keine Entscheidung):**

1. Zukunft von Website Studio, Custom Rich Presence, Auto Responder, Steam
   Workshop, Emoji-Verwaltung, Public-Call-Vote und Rollen-Tausch.
2. Umgang mit der inoffiziellen Discord-Integration (vollständig erhalten,
   getrennt kapseln oder ablösen – Owner-Entscheidung mit Rechtsprüfung).
3. Verbindliche Datenquelle pro Kennzahl (insbesondere Boosts, XP/Aktivität).
4. Ziel-Architekturtyp und Migrationsweg der 9 SQLite-Datenbanken und JSON-Stores.

