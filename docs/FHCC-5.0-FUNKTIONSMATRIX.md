# FHCC 5.0 – Funktionsmatrix (Bestand 4.2.1-test.7)

Stand: 18.12.2026 · Phase 01 · **Reine lesende Bestandsaufnahme**, keine Änderung am
Altprojekt. Quellen: Quellcode im Projektordner `Discord Bot` (Arbeitsstand),
installierte App `%LOCALAPPDATA%\Programs\FHCC\resources\app.asar` (Version
4.2.1-test.7 verifiziert), vorhandene Dokumente (`AGENTS.md`, `README.md`,
`docs/FUNKTIONSINVENTAR.md`, `docs/ARCHITEKTUR-AUDIT.md`, `docs/MODUL-AUDIT.md`,
`docs/FEHLERLISTE.md`, `docs/engineering/QUALITY-REGISTERS.md`) sowie die
maschinenlesbare Aufnahme `research/EXISTING-FHCC-INVENTORY.json`.

**Abgrenzung:** Aussagen aus dem Quellcode sind mit *(Codebeleg)* markiert.
Aussagen aus älteren Dokumenten, die in dieser Runde nicht neu geprüft wurden,
sind mit *(Doku, nicht neu geprüft)* markiert. Laufzeitaussagen ohne eigene
Messung sind ausdrücklich Vermutungen. Es wurden **keine Tests ausgeführt** und
**keine Dienste gestartet oder gestoppt**.

**Synchronisation Phase 03 (18.12.2026):** Der technische Stand ist in
[docs/architecture/MODULE-SYSTEM.md](architecture/MODULE-SYSTEM.md) umgesetzt.
Alle 33 fachlichen Module sind als Metadaten in der zentralen Registry
registriert (A = 7, B = 19, C = 1, F = 6), in Phase 03 aber **nicht
implementiert** (`registered_only`; Laufzeitzustände `not_implemented`,
`not_supported`, `unknown`). `advancedDiscord` bleibt bewusst außerhalb der
Registry. Die fachliche Klassifizierung A–F dieser Matrix bleibt unverändert
und wird erst in späteren Phasen (ab Phase 06) umgesetzt. Die Oberfläche ist
eine schlichte technische Testoberfläche, keine Designfreigabe.

## 1. Legende

### 1.1 Klassifizierung (Vorschlag; der Owner entscheidet)

| Klasse | Bedeutung |
| --- | --- |
| **A** | Unverändert übernehmen |
| **B** | Vorhandene Implementierung verbessern |
| **C** | Vollständig neu entwickeln |
| **D** | Durch modernere Technologie ersetzen |
| **E** | Veraltet oder redundant |
| **F** | Owner-Entscheidung erforderlich |

Keine bestehende Funktion wird allein aufgrund der Klassifizierung entfernt.

### 1.2 Discord-Schnittstellen

- **OFFIZIELL:** Discord Gateway und REST mit **Bot-Token** (discord.js 14.27.0),
  Discord OAuth2 für die Anmeldung im Dashboard, Discord RPC für Rich Presence.
- **NICHT OFFIZIELL / EINGESCHRÄNKT:** Zugriffe mit **Benutzeraccount-Token**
  (Account-Verwaltung, Erweiterte Discord-Integration: Boost-Abos, Powerups,
  Insights, Analytics, Invites, `members/supplemental`). Diese Verfahren sind
  keine für Bots vorgesehenen Discord-Schnittstellen. Sie sind rechtlich und
  betrieblich riskant (ToS, Kontosperre) und werden in FHCC 5.0 nicht neu
  entwickelt. Bestehende Funktionen bleiben erhalten, bis der Owner entscheidet.
- **ENTFERNT:** Cinema / Go-Live-Streaming über Benutzeraccount und Sidecar.
  `src/features/cinema` existiert nicht mehr *(Codebeleg)*; der Konto-Zweck
  `cinema` bleibt als leerer Altbestand sichtbar.

### 1.3 Gemeinsame Angaben für alle fachlichen Module

Sofern beim Einzelmodul nichts anderes steht, gilt:

- **Implementierung:** Feature in `src/features/` (Details je Modul), Registrierung
  über `featureCards` in `src/defaultConfig.js` und Einbindung in `src/index.js`.
- **Konfiguration:** Felder in `guild-configs.json` unter dem Modulschlüssel;
  Validierung über `src/storage.js` / `atomicJsonStore.js`; Oberfläche über
  `desktop/renderer/app.js`, `module-config-inputs.js`, `module-sections.js`.
- **Datenquelle:** offizieller Bot (Gateway/REST) plus lokale Dateien/SQLite.
- **Berechtigungen:** Team-Aktionen prüfen konfigurierte Rollen-IDs und
  Discord-Berechtigungen; Dashboard-Aufrufe laufen über `requireAuth` und
  `requireGuildAccess` (Guild-Bindung an Fallen Heaven, `singleGuild.js`);
  schreibende Routen nutzen zusätzlich den Control-Token der Desktop-App.
- **Electron-Abhängigkeit:** Der Modul-Kern in `src/` ist Electron-frei; die
  Bedienoberfläche ist an Electron-Renderer/Preload gebunden (im Einzelnen
  angegeben). Eine Wiederverwendung im neuen Backend ist daher möglich.
- **API-Richtung:** `GET/POST/PUT/PATCH/DELETE /api/guild/:guildId/...` jeweils
  mit `requireAuth` und `requireGuildAccess`, sofern nicht anders genannt.

## 2. Gesamtübersicht

- **FeatureCards:** 34 = **33 fachliche Module** + 1 Systemfeature
  (`advancedDiscord`, `system: true`).
- **Konfigurationsfelder:** 531 gesamt, davon 521 in fachlichen Modulen.
- **HTTP-Routen:** 168 in `src/dashboard.js` (161 mit `requireAuth` in den ersten
  drei Zeilen; die 7 übrigen sind Auth-Endpunkte und `/api/ping`) *(Codebeleg)*.
- **IPC:** 57 Handler in `desktop/main.cjs`, 52 Kanäle in `desktop/preload.cjs`
  *(Codebeleg)*.
- **Bereiche ohne eigenen FeatureCard:** Dashboard, Hauptnavigation,
  Serververwaltung, Embed Studio, Website Studio, Account-Verwaltung, Halo,
  Halo-Testlabor, Halo-Wissensquellen, Verify V5 (Fachkern), Systemverwaltung,
  Diagnose, Backups/Wiederherstellung, Einstellungen, Benachrichtigungen,
  Ereignisverwaltung, Protokolle, Berechtigungen, Installer, Updates,
  Hintergrunddienste.

### 2.1 Modulübersicht (33 fachliche Module)

| Nr. | Modul-ID | Titel | Felder | Klasse | Electron-Abhängigkeit | Quellort |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | accountGuard | Kontoschutz · Auto-Bann | 10 | B | niedrig | `src/features/accountGuard.js` |
| 2 | botProfile | Bot Profil & Branding | 11 | B | niedrig | `src/index.js`, `src/defaultConfig.js` |
| 3 | customRichPresence | Custom Rich Presence | 14 | F | niedrig | `src/features/customRichPresence.js` |
| 4 | instantBanWords | Instant Wort-Ban | 11 | B | niedrig | `src/features/instantBanWords.js` |
| 5 | general | Allgemein | 11 | B | niedrig | `src/index.js`, `src/defaultConfig.js` |
| 6 | moderation | Moderationsassistent | 24 | B | niedrig | `src/features/moderation.js` |
| 7 | imageModeration | KI-Bildmoderation | 33 | B | mittel (Panel) | `src/features/imageModeration/` |
| 8 | welcomeFarewell | Welcome / Farewell | 14 | B | niedrig | `src/features/welcomeFarewell.js` |
| 9 | birthdays | Geburtstage | 11 | B | niedrig | `src/features/birthdays.js`, `birthdaysDate.js` |
| 10 | autoresponder | Auto Responder | 9 | F | niedrig | `src/features/autoResponder.js` |
| 11 | levels | Leveling | 15 | B | niedrig | `src/features/levels.js` |
| 12 | activityRace | Aktivitäts-Liga | 60 | B | mittel (Studio) | `src/features/activityRace.js`, `activityCompletionThreads.js`, `activityBus.js` |
| 13 | tickets | Support-Tickets | 15 | A | niedrig | `src/features/tickets.js`, `ticketLifecycle.js` |
| 14 | logging | Serverprotokoll | 10 | A | niedrig | `src/features/logging.js`, `src/runtime/managedLogChannels.js` |
| 15 | forumCleaner | Forum-Cleaner | 17 | A | niedrig | `src/features/forumCleaner.js` |
| 16 | steamWorkshop | Steam Workshop | 14 | F | niedrig | `src/features/steamWorkshop.js` |
| 17 | emojiManager | Emoji-Verwaltung | 5 | F | niedrig | `src/features/emojiManager.js` |
| 18 | voiceChatCleaner | Voice-Chat-Cleaner | 7 | A | niedrig | `src/features/voiceChatCleaner.js` |
| 19 | tempVoice | TempVoice | 18 | B | mittel (UI) | `src/features/tempVoice.js`, `tempVoiceRegions.js` |
| 20 | publicCallVote | Public-Call-Moderation | 17 | F | niedrig | `src/features/publicCallVote.js` |
| 21 | serverBackup | Server-Backup | 14 | B | niedrig | `src/features/serverBackup.js` |
| 22 | memberManagement | Member Management | 9 | B | mittel (Ansicht) | `src/features/memberManagement.js`, `memberIntelligenceEngine.js`, `serverContext.js`, `voiceCoverage.js` |
| 23 | autoRole | Automatische Beitrittsrollen | 8 | A | niedrig | `src/features/autoRole.js`, `src/runtime/managedRoleService.js` |
| 24 | roleSwap | Rollen-Tausch | 3 | F | niedrig | `src/features/roleSwap.js` |
| 25 | counting | Zähl-Kanal | 26 | B | mittel (Panel) | `src/features/counting.js` |
| 26 | serverTagTracker | Server-Tag-Tracker | 9 | B | niedrig | `src/features/serverTagTracker.js` |
| 27 | boostRoles | Booster-Rollen | 25 | C | niedrig | `src/features/boostRoles.js`, `boostSystemIndex.js`, `boostSource.js` |
| 28 | heavenEconomy | Heaven Coins & VIP | 23 | B | niedrig | `src/features/heavenEconomy.js` |
| 29 | antiraid | Raid-Schutz | 12 | B | niedrig | `src/features/antiraid.js` |
| 30 | memberVerify | Mitglieder-Verifizierung (Verify V5) | 39 | B | mittel (Studio) | `src/features/memberVerify.js`, `src/features/verify/` |
| 31 | botUpdates | Bot-Updates | 4 | A | niedrig | `src/features/botUpdates.js`, `bot-changelog.json` |
| 32 | roleSaver | Rollen-Saver | 8 | A | niedrig | `src/features/roleSaver.js` |
| 33 | inactiveReminder | Inaktivitäts-Erinnerung | 15 | B | mittel (Panel) | `src/features/inactiveReminder.js`, `voiceCoverage.js`, `voiceLogImport.js` |
| – | advancedDiscord | Discord-Infrastruktur (System) | 10 | D | mittel | `src/features/advancedDiscord/`, `src/features/accounts/` |

## 3. Fachmodule im Detail

### 3.1 accountGuard – Kontoschutz · Auto-Bann (Klasse B)

- **Zweck:** Prüft neue Beitritte auf junge Konten (Beobachten oder Bann), Namensverdacht und Früh-Austritt (`earlyLeaveBanEnabled`); protokolliert Entscheidungen.
- **Implementierung:** `src/features/accountGuard.js`, `src/runtime/accountGuardConfig.js`; Konfiguration über Renderer-Modulkarte.
- **Datenquelle:** Gateway-Beitritt (`GuildMembers`), Discord-REST-Bann, Entscheidungsprotokoll (`account-guard-decisions.json`, Doku).
- **Abhängigkeiten:** Logging, allgemeine Owner-/Team-Rollen; Discord-Berechtigung `BanMembers`.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `guildMemberAdd`/Leave, REST `ban`.
- **Backend-Schnittstellen:** Konfiguration über `/api/config/:guildId`; kein eigener HTTP-Endpunkt gefunden.
- **Renderer-Schnittstellen:** Modulformular in `desktop/renderer/app.js` (10 Felder).
- **Konfigurationsfelder:** `enabled`, `mode`, `minAccountAgeDays`, `nameReviewEnabled`, `reviewAccountAgeDays`, `exemptUserIds`, `exemptRoleIds`, `logChannelId`, `earlyLeaveBanEnabled`, `earlyLeaveBanMinutes`.
- **Speicherorte:** `guild-configs.json`, Entscheidungsprotokoll (Doku).
- **Berechtigungen:** Bannrecht des Bots; Ausnahmen für Bots/Team.
- **Sicherheitsmechanismen:** Namensverdacht nur Protokoll (laut Feldbeschreibung), Ausnahmelisten.
- **Tests:** `tests/account-guard.test.js`, `tests/account-guard-early-leave.test.js`.
- **Bekannte Probleme:** Bannmodus kann junge Konten ohne Teamprüfung sperren (bewusstes Verhalten, Risiko Fehlbann).
- **Electron-Abhängigkeit:** niedrig (Kern reines Node).
- **Modulabhängigkeiten:** Logging, allgemeine Konfiguration.
- **Übergangsrisiken:** Verhalten muss beim Backend-Umzug unverändert bleiben; Ausnahmelisten dürfen nicht verloren gehen.
- **Wiederverwendung:** hoch – reine Bot-Logik.

### 3.2 botProfile – Bot Profil & Branding (Klasse B)

- **Zweck:** Setzt Name, Server-Nickname, Avatar, Banner, App-Icon, Cover, Beschreibung, Tags und Presence des Bots.
- **Implementierung:** `src/index.js` (Anwendung beim Start/auf Aktion), Felder in `src/defaultConfig.js`.
- **Datenquelle:** Bot-Token, lokale Bilder, `guild-configs.json`.
- **Abhängigkeiten:** Discord-Anwendung (Developer Portal), lokale Bilddateien.
- **Discord-Schnittstellen:** Offiziell (Bot): `PATCH /users/@me`, Application-Emoji/Description/Tags, Guild-Nickname.
- **Backend-Schnittstellen:** `/api/config/:guildId`.
- **Renderer-Schnittstellen:** Modulformular (11 Felder), Bildvorschau.
- **Konfigurationsfelder:** `applyProfileOnStartup`, `forceApplyImages`, `username`, `guildNickname`, `avatarImage`, `bannerImage`, `appIconImage`, `appCoverImage`, `applicationDescription`, `applicationTags`, `serverTagNote`.
- **Speicherorte:** `guild-configs.json`, Bildablage in `data/`.
- **Berechtigungen:** Bot eigene Profilrechte; `ManageNicknames` für Server-Nickname.
- **Sicherheitsmechanismen:** Schreiben nur über Konfiguration; keine Token im Renderer.
- **Tests:** keine eigene Testdatei gefunden; Konfigurationsprüfungen über Modul-Tests.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general` (Status/Presence).
- **Übergangsrisiken:** Rate-Limits bei Profiländerungen; Bilder müssen migriert werden.
- **Wiederverwendung:** hoch.

### 3.3 customRichPresence – Custom Rich Presence (Klasse F)

- **Zweck:** Eigene Live-Präsenz über Discord-RPC (Details, State, Bilder, Buttons, Zähler).
- **Implementierung:** `src/features/customRichPresence.js`; Renderer-Modulformular.
- **Datenquelle:** `applicationId`, lokale Konfiguration, Discord-RPC (`discord-rpc` 4.0.1).
- **Abhängigkeiten:** Discord-Anwendung, optional Discord-Desktop-Client.
- **Discord-Schnittstellen:** Offiziell: Discord RPC (Rich Presence).
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/custom-rich-presence/status`, `POST .../reconnect`.
- **Renderer-Schnittstellen:** Modulformular (14 Felder), Statusanzeige.
- **Konfigurationsfelder:** `enabled`, `applicationId`, `details`, `state`, `countMode`, `largeImageKey`, `largeImageText`, `smallImageKey`, `smallImageText`, `button1Label`, `button1Url`, `button2Label`, `button2Url`, `updateIntervalSeconds`.
- **Speicherorte:** `guild-configs.json`.
- **Berechtigungen:** lokale Anwendung; keine Discord-Bot-Rechte.
- **Sicherheitsmechanismen:** URL-Felder; Mindestabstand (12 s laut Doku), Retry 2 min.
- **Tests:** keine eigene Testdatei; Smoke-Skript `custom-rich-presence-smoke.mjs` (Doku).
- **Bekannte Probleme:** Überschneidung mit Presence in `botProfile`; Nutzen optional.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** keine.
- **Übergangsrisiken:** RPC-Verbindung nur bei laufendem Client; Owner-Entscheidung nötig.
- **Wiederverwendung:** mittel.

### 3.4 instantBanWords – Instant Wort-Ban (Klasse B)

- **Zweck:** Entfernt Mitglieder bei verbotenen Begriffen sofort und protokolliert im Log-Embed.
- **Implementierung:** `src/features/instantBanWords.js`.
- **Datenquelle:** Gateway-Nachrichten, Wortliste, Log-Kanäle, `guild-configs.json`.
- **Abhängigkeiten:** Discord-Berechtigungen `BanMembers`, `ManageMessages`; Logging.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `messageCreate`, REST Nachricht löschen/Bann.
- **Backend-Schnittstellen:** `/api/config/:guildId`.
- **Renderer-Schnittstellen:** Modulformular (11 Felder).
- **Konfigurationsfelder:** `enabled`, `words`, `caseInsensitive`, `logChannelId`, `autoModLogChannelId`, `deleteMessage`, `banReason`, `logEmbed.title`, `logEmbed.description`, `logEmbed.color`, `logEmbed.footer`.
- **Speicherorte:** `guild-configs.json`.
- **Berechtigungen:** Bann- und Nachrichtenrechte des Bots; Ausnahmen über Teamrollen (Doku).
- **Sicherheitsmechanismen:** Wiederholungsschutz (Doku), Log-Embed.
- **Tests:** Smoke `instant-ban-words-smoke.mjs` (Doku).
- **Bekannte Probleme:** Fehlbann ohne Prüfinstanz möglich (Doku).
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** Logging.
- **Übergangsrisiken:** Wortlisten müssen verlustfrei übernommen werden.
- **Wiederverwendung:** hoch.

### 3.5 general – Allgemein (Klasse B)

- **Zweck:** Basiseinstellungen: Präfix, Sprache, Zeitzone, Status, Owner-/Teamrollen, Befehlsprotokoll, Tippanzeige, automatische Sicherung.
- **Implementierung:** `src/index.js`, `src/defaultConfig.js`; Renderer-Modulformular.
- **Datenquelle:** `guild-configs.json`, Bot-Präsenz.
- **Abhängigkeiten:** alle Module (Rollen-/Zeitzonenbasis).
- **Discord-Schnittstellen:** Offiziell (Bot): Presence, Rollen.
- **Backend-Schnittstellen:** `/api/config/:guildId`, `/api/guild/:guildId/stats`.
- **Renderer-Schnittstellen:** Modulformular (11 Felder).
- **Konfigurationsfelder:** `prefix`, `locale`, `timezone`, `statusMessage`, `statusType`, `onlineStatus`, `ownerUserIds`, `staffRoleIds`, `commandLogChannelId`, `enableTypingIndicator`, `autoBackupMinutes`.
- **Speicherorte:** `guild-configs.json`, `backups/`.
- **Berechtigungen:** Owner-/Teamrollen als Referenz für andere Module.
- **Sicherheitsmechanismen:** zentrale Konfigurationsvalidierung.
- **Tests:** keine eigene Testdatei; Modulstrukturtests.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** keine (Basis).
- **Übergangsrisiken:** Zeitzone/Sprache müssen identisch migriert werden.
- **Wiederverwendung:** hoch.

### 3.6 moderation – Moderationsassistent (Klasse B)

- **Zweck:** Verwarnungen, Timeouts, Incidents, Anti-Spam-Schwellen, Risikobegriffe.
- **Implementierung:** `src/features/moderation.js`; `moderation-incidents.json` (Doku).
- **Datenquelle:** Gateway-Nachrichten, Konfiguration, Discord-Moderationsrechte.
- **Abhängigkeiten:** Logging, `general` (Teamrollen).
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway, REST Timeout/Kick/Bann, Audit-Log.
- **Backend-Schnittstellen:** `/api/config/:guildId`; Incident-Daten im Systemereignis-/Modulkontext.
- **Renderer-Schnittstellen:** Modulformular (24 Felder).
- **Konfigurationsfelder:** `enabled`, `mode`, `logChannelId`, `autoDelete`, `badWords`, `highRiskTerms`, `criticalTerms`, `antiSpamEnabled`, `antiSpamThreshold`, `antiSpamWindowSeconds`, `mentionSpamThreshold`, `incidentWindowSeconds`, `warningWindowDays`, `maxWarnings`, `lightTimeoutMinutes`, `mediumTimeoutMinutes`, `highTimeoutMinutes`, `criticalTimeoutMinutes`, `criticalImmediateTimeout`, `muteRoleId`, `exemptRoleIds`, `ignoredChannelIds`, `warningDeleteSeconds`, `retentionDays`.
- **Speicherorte:** `guild-configs.json`, Incident-Datei.
- **Berechtigungen:** `ModerateMembers`, `BanMembers`, `ManageMessages`; Teamrollen-Ausnahmen.
- **Sicherheitsmechanismen:** Schwellenwerte, Ausnahmerollen, Incident-Fenster.
- **Tests:** Smoke `moderation-assistant-smoke.mjs` (Doku).
- **Bekannte Probleme:** Überschneidung mit `instantBanWords` und `antiraid`; uneinheitliche Fehlerbehandlung (Doku).
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** Logging, `general`.
- **Übergangsrisiken:** laufende Verwarnungs-/Incident-Daten müssen erhalten bleiben.
- **Wiederverwendung:** hoch.

### 3.7 imageModeration – KI-Bildmoderation (Klasse B)

- **Zweck:** Lokale Bildprüfung (Ollama oder kompatibler Anbieter), Prüffälle mit Teamabstimmung, Aktionen.
- **Implementierung:** `src/features/imageModeration/` (Analyzer, Service, Store, Embeds, Config); Renderer `image-moderation-panel.js`, `image-moderation.css`.
- **Datenquelle:** Anhänge aus Gateway-Nachrichten, `image-moderation.sqlite3` (`im_cache`, `im_cases`, `im_events`, `im_items`, `im_votes`), Ollama/Provider.
- **Abhängigkeiten:** Ollama bzw. externer Anbieter (`baseUrl`, `model`, `apiKeyEnv`), Logging, Review-Rollen.
- **Discord-Schnittstellen:** Offiziell (Bot): Anhänge, Nachrichten, Threads, Rollen; Provider-Aufruf nur bei `allowExternalAnalysis`.
- **Backend-Schnittstellen:** `/api/guild/:guildId/image-moderation/overview`, `/cases`, `/cases/:caseId`, `/cases/:caseId/resolve`, `/cleanup`, `/manual-check`, `/provider-test`.
- **Renderer-Schnittstellen:** eigenes Panel mit eigenem CSS, Modulkonfiguration (33 Felder).
- **Konfigurationsfelder:** u. a. `provider`, `channelRules`, `categories`, `sensitivity`, `reviewThreshold`, `actions`, `reviewChannelId`, `minVotes`, `voteDurationMinutes`, `retentionDays`, `allowExternalAnalysis`, `baseUrl`, `model`, `apiKeyEnv` (33 gesamt).
- **Speicherorte:** `image-moderation.sqlite3`, Bildablage, `guild-configs.json`.
- **Berechtigungen:** Review-Rollen, `ownerUserIds`, Bann-/Löschrechte nur bei aktivierten Aktionen.
- **Sicherheitsmechanismen:** Standard lokal; externe Analyse nur ausdrücklich aktiviert; Aufbewahrungsfrist; Abstimmungs-Mehrheit.
- **Tests:** Smoke `image-moderation-smoke.mjs`, `-hold`, `-provider-storage` (Doku).
- **Bekannte Probleme:** Analyse teuer; Datenschutz/Aufbewahrung prüfen (Doku); eigenes Panel umgeht Designsystem.
- **Electron-Abhängigkeit:** mittel (eigenes Renderer-Panel).
- **Modulabhängigkeiten:** Logging, Rollenprüfung.
- **Übergangsrisiken:** SQLite-Daten und Bilder müssen migriert werden; Modell/Provider-Konfiguration.
- **Wiederverwendung:** mittel.

### 3.8 welcomeFarewell – Welcome / Farewell (Klasse B)

- **Zweck:** Begrüßung/Verabschiedung mit Embeds, Rollen nach Verifizierung, optionaler Beitrittsrolle.
- **Implementierung:** `src/features/welcomeFarewell.js`; `welcome-rein-raus.json` (Doku).
- **Datenquelle:** Gateway `guildMemberAdd/Remove`, `guild-configs.json`.
- **Abhängigkeiten:** Verify (`verificationRoleId`, `welcomeAfterVerification`), AutoRole, Logging.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway-Mitglieder, REST Nachrichten, Rollen.
- **Backend-Schnittstellen:** `/api/config/:guildId`.
- **Renderer-Schnittstellen:** Modulformular (14 Felder), Embed-Design über Studio.
- **Konfigurationsfelder:** `enabled`, `welcomeEnabled`, `reinRausBanEnabled`, `welcomeAfterVerification`, `verificationRoleId`, `postVerificationRolesEnabled`, `postVerificationRoleIds`, `welcomeChannelId`, `welcomeMessage`, `farewellEnabled`, `farewellChannelId`, `farewellMessage`, `autoRoleEnabled`, `autoRoleName`.
- **Speicherorte:** `guild-configs.json`, `welcome-rein-raus.json`.
- **Berechtigungen:** `ManageRoles` für Rollen; Kanal-Schreibrechte.
- **Sicherheitsmechanismen:** Platzhalter-Validierung, Rollenprüfung.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `memberVerify`, `autoRole`, `logging`.
- **Übergangsrisiken:** Platzhalter und Rollen-IDs müssen erhalten bleiben.
- **Wiederverwendung:** hoch.

### 3.9 birthdays – Geburtstage (Klasse B)

- **Zweck:** Tägliche Glückwünsche, Geburtstagsrolle mit Dauer, Schaltjahr-Regel, Zeitzone.
- **Implementierung:** `src/features/birthdays.js`, `birthdaysDate.js`; Store `birthdays-state.json` (Doku).
- **Datenquelle:** Timer, `guild-configs.json`, Discord-Rollen/Nachrichten.
- **Abhängigkeiten:** `general` (Zeitzone), Managed-Role-Policy.
- **Discord-Schnittstellen:** Offiziell (Bot): REST Nachricht/Rolle, Gateway-Mitglieder für Namen.
- **Backend-Schnittstellen:** `/api/config/:guildId`.
- **Renderer-Schnittstellen:** Modulformular (11 Felder).
- **Konfigurationsfelder:** `enabled`, `channelId`, `announceHour`, `timezone`, `roleId`, `roleMode`, `roleDurationHours`, `mentionMembers`, `leapDayPolicy`, `excludeRoleIds`, `logChannelId`.
- **Speicherorte:** `guild-configs.json`, Geburtstags-Zustand.
- **Berechtigungen:** `ManageRoles`, Kanal-Schreibrechte.
- **Sicherheitsmechanismen:** ausgeschlossene Rollen, Schaltjahr-Regel.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** Timer-Zuverlässigkeit im Dauerbetrieb prüfen (Doku).
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`, Managed-Role-Service.
- **Übergangsrisiken:** Geburtstagsdaten dürfen nicht verloren gehen (Datumsformat/Zeitzone).
- **Wiederverwendung:** hoch.

### 3.10 autoresponder – Auto Responder (Klasse F)

- **Zweck:** Regelbasierte Textantworten mit Regex, Cooldown und Doppelpost-Schutz.
- **Implementierung:** `src/features/autoResponder.js`.
- **Datenquelle:** Gateway-Nachrichten, Regeln aus `guild-configs.json`, In-Memory-Cooldowns.
- **Abhängigkeiten:** `general` (Locale).
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `messageCreate`, REST Antwort.
- **Backend-Schnittstellen:** `/api/config/:guildId`.
- **Renderer-Schnittstellen:** Modulformular (9 Felder, Regeln als Liste).
- **Konfigurationsfelder:** `enabled`, `cooldownSeconds`, `caseInsensitive`, `mentionOnly`, `channelIds`, `ignoredChannelIds`, `allowUserMention`, `deleteCommand`, `rules`.
- **Speicherorte:** `guild-configs.json`.
- **Berechtigungen:** Kanal-Schreibrechte.
- **Sicherheitsmechanismen:** Regex-Cache, Cooldown, Mention-Schutz.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** Überschneidung mit Halo-Wissensantworten; Abgrenzung nötig (Doku).
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** keine.
- **Übergangsrisiken:** Regex-Regeln müssen unverändert übernommen werden.
- **Wiederverwendung:** hoch; Owner-Entscheidung zur Zukunft.

### 3.11 levels – Leveling (Klasse B)

- **Zweck:** XP für Chat und Sprache, Levelrollen, Ankündigungen, Rollenpanels.
- **Implementierung:** `src/features/levels.js`; Renderer `levels-panel.js`.
- **Datenquelle:** `leveling-progress.json`, `leveling-panel.json`, `leveling-info-panel.json` (Doku), Gateway.
- **Abhängigkeiten:** `general`, Managed-Role-Service, Logging.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `messageCreate`/Voice-State, REST Rollen/Nachrichten.
- **Backend-Schnittstellen:** `/api/guild/:guildId/levels/grant-all`, `/set-level`, `/wipe-roles`, `PUT .../design`, `PUT .../info-design`.
- **Renderer-Schnittstellen:** `levels-panel.js`, Modulformular (15 Felder).
- **Konfigurationsfelder:** `enabled`, `xpPerMessage`, `minMessageLength`, `ignoredChannelIds`, `excludedRoleIds`, `levelRoleMappings`, `cumulativeRoleRewards`, `announce`, `announceChannelId`, `levelUpMessage`, `voiceXpPerMinute`, `voiceMinimumParticipants`, `levelRolesPanelChannelId`, `rulesButtonLabel`, `noXpButtonLabel`.
- **Speicherorte:** Leveling-JSON-Dateien, `guild-configs.json`.
- **Berechtigungen:** `ManageRoles`, Kanal-Schreibrechte; Admin-Aktionen über Dashboard.
- **Sicherheitsmechanismen:** Mindestnachrichtenlänge, ausgeschlossene Rollen/Kanäle.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** zweite XP-Welt neben `activityRace` (Doku); häufige Schreibvorgänge.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`, Managed-Role-Service.
- **Übergangsrisiken:** XP-Stände und Rollenlogik müssen erhalten bleiben; Zusammenführung mit Liga nur mit Owner-Freigabe.
- **Wiederverwendung:** hoch.

### 3.12 activityRace – Aktivitäts-Liga (Klasse B)

- **Zweck:** Tägliche, wöchentliche und monatliche Ranglisten für Chat und Sprache, Rollenvergabe, Abschluss-Threads, Panels.
- **Implementierung:** `src/features/activityRace.js` (3.592 Zeilen), `activityCompletionThreads.js`, `activityBus.js`; Renderer `activity-race-studio.js`.
- **Datenquelle:** Gateway-Aktivität, `activity-race.json`, `activity-bus.sqlite3`, Thread-Index, Discord-Rollen.
- **Abhängigkeiten:** `levels` (getrennte XP-Welt), Managed-Role-Service, `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway, REST Rollen/Threads/Nachrichten.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/activity-race`, `POST .../refresh`, `.../roles/create`, `.../roles/preview`, `PUT .../design`, `GET .../activity-bus/shadow`.
- **Renderer-Schnittstellen:** `activity-race-studio.js`, Modulformular (60 Felder).
- **Konfigurationsfelder:** u. a. `panelChannelId`, `ignoredChannelIds`, `excludedRoleIds`, `messageCooldownSeconds`, `duplicateWindowMinutes`, `voiceMinimumParticipants`, `excludeDeafened`, `placementPings`, `announceCompletedPeriods`, `completionDaily/Weekly/Monthly`, `rankingLineTemplate`, viele Rollen- und Buttonnamen (60 gesamt).
- **Speicherorte:** `activity-race.json`, `activity-bus.sqlite3`, Abschluss-Threads in Discord.
- **Berechtigungen:** `ManageRoles`, `ManageThreads`, Kanal-Schreibrechte.
- **Sicherheitsmechanismen:** Cooldown, Duplikatfenster, ausgeschlossene Rollen/Kanäle, deterministische Thread-Namen (Doku).
- **Tests:** `tests/activity-bus.test.js`, `tests/activity-completion-threads.test.js`.
- **Bekannte Probleme:** zweite XP-/Aktivitätswelt neben `levels`; sehr große Datei, 60 Felder; Neustart mitten in der Auswertung (Doku).
- **Electron-Abhängigkeit:** mittel (eigenes Studio-Panel).
- **Modulabhängigkeiten:** `levels`, Managed-Role-Service, `general`.
- **Übergangsrisiken:** Ranglisten-Historie, Heartbeat und Rollenlogik müssen erhalten bleiben; Zusammenführung nur mit Owner-Freigabe.
- **Wiederverwendung:** mittel (starke Kopplung an Discord-Rollen/Threads).

### 3.13 tickets – Support-Tickets (Klasse A)

- **Zweck:** Ticket-Panel, Modal, Kanal-Erstellung, gesperrter Lebenszyklus (Schließen/Wiederöffnen).
- **Implementierung:** `src/features/tickets.js`, `src/features/ticketLifecycle.js`.
- **Datenquelle:** `tickets.json`, Discord-Interaktionen/Kanäle, `guild-configs.json`.
- **Abhängigkeiten:** `general`, Logging, Halo (optional bei Ticketantworten, Doku).
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway-Interaktionen, REST Kanäle/Permissions/Nachrichten.
- **Backend-Schnittstellen:** `/api/config/:guildId`; Ticket-Lebenszyklus über Interaktionen.
- **Renderer-Schnittstellen:** Modulformular (15 Felder).
- **Konfigurationsfelder:** u. a. `enabled`, Panel-/Kategorie-/Log-Kanäle, Support-Rollen, Nachrichtentexte (15 gesamt; Details in `defaultConfig.js`).
- **Speicherorte:** `tickets.json`, Discord-Kanäle.
- **Berechtigungen:** `ManageChannels`, `ManageRoles`, Kanalrechte.
- **Sicherheitsmechanismen:** prozesslokale Lifecycle-Sperre, Berechtigungsprüfung.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** Doppelantworten von Halo (Doku).
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`, `logging`.
- **Übergangsrisiken:** offene Tickets und `tickets.json` müssen verlustfrei übernommen werden.
- **Wiederverwendung:** hoch.

### 3.14 logging – Serverprotokoll (Klasse A)

- **Zweck:** Spiegelt Serveränderungen als Embeds in Team-Logkanäle, mit Dedupe.
- **Implementierung:** `src/features/logging.js`, `src/runtime/managedLogChannels.js`.
- **Datenquelle:** Gateway-Ereignisse (Nachrichten, Rollen, Kanäle, Mitglieder), `guild-configs.json`.
- **Abhängigkeiten:** `general`, alle Module, die Logkanäle nutzen.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway, REST Nachrichten, Audit-Log.
- **Backend-Schnittstellen:** `/api/config/:guildId`.
- **Renderer-Schnittstellen:** Modulformular (10 Felder).
- **Konfigurationsfelder:** Log-Kanäle und Schalter pro Ereignisgruppe (10 gesamt).
- **Speicherorte:** `guild-configs.json`; Logkanäle in Discord.
- **Berechtigungen:** Kanal-Schreibrechte, `ViewAuditLog` für Audit-Events.
- **Sicherheitsmechanismen:** Dedupe, Token-Schwärzung in Logs (Doku).
- **Tests:** `tests/managed-log-channels.test.js`.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`.
- **Übergangsrisiken:** Logkanal-Zuordnung muss erhalten bleiben.
- **Wiederverwendung:** hoch.

### 3.15 forumCleaner – Forum-Cleaner (Klasse A)

- **Zweck:** Bereinigt ausgewählte Foren nach Regeln (Timer oder manuelle Aktion).
- **Implementierung:** `src/features/forumCleaner.js`.
- **Datenquelle:** Discord-Forum-Threads, `guild-configs.json`.
- **Abhängigkeiten:** `general`, Discord-Thread-Rechte.
- **Discord-Schnittstellen:** Offiziell (Bot): REST Foren/Threads löschen/archivieren.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/forum-cleaner`, `POST .../scan`.
- **Renderer-Schnittstellen:** Modulformular (17 Felder) und Statusanzeige.
- **Konfigurationsfelder:** u. a. Foren-IDs, Schwellen, Zeitplan, Schalter (17 gesamt).
- **Speicherorte:** `guild-configs.json`.
- **Berechtigungen:** `ManageThreads`, `ManageMessages`.
- **Sicherheitsmechanismen:** Scan mit Prüfung, geschützte Threads (Doku).
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`.
- **Übergangsrisiken:** Löschregeln müssen exakt übernommen werden.
- **Wiederverwendung:** hoch.

### 3.16 steamWorkshop – Steam Workshop (Klasse F)

- **Zweck:** Veröffentlicht Workshop-Mods als geprüftes Katalog-Embed mit Design pro Eintrag.
- **Implementierung:** `src/features/steamWorkshop.js`, `steam-workshop.json` (Doku).
- **Datenquelle:** Steam-API (extern), `guild-configs.json`, Discord-Nachrichten.
- **Abhängigkeiten:** externe Steam-Schnittstelle, Logging, `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): REST Nachrichten/Kanäle; Steam ist kein Discord-Dienst.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/steam-workshop`, `POST .../sync`, `PUT .../design`, `PUT .../items/:workshopId/design`, `DELETE .../items/:workshopId/design`.
- **Renderer-Schnittstellen:** Modulformular (14 Felder), Statusanzeige.
- **Konfigurationsfelder:** u. a. `enabled`, Steam-IDs, Kanal, Design, Schalter (14 gesamt).
- **Speicherorte:** `guild-configs.json`, `steam-workshop.json`.
- **Berechtigungen:** Kanal-Schreibrechte.
- **Sicherheitsmechanismen:** Sync-Prüfung, keine Benutzertokens.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** Nutzen optional; externe Abhängigkeit (Doku).
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`, Logging.
- **Übergangsrisiken:** Steam-API-Verhalten und gespeicherte Designs.
- **Wiederverwendung:** hoch; Owner-Entscheidung.

### 3.17 emojiManager – Emoji-Verwaltung (Klasse F)

- **Zweck:** Emojis importieren, umbenennen, Vorschau und Historie.
- **Implementierung:** `src/features/emojiManager.js`; `emoji-rename-history.json`, `src/runtime/emojiLibrary.js`.
- **Datenquelle:** Discord-Emojis, lokale Bibliothek, `guild-configs.json`.
- **Abhängigkeiten:** Discord-Emoji-Rechte.
- **Discord-Schnittstellen:** Offiziell (Bot): REST Emojis (`ManageGuildExpressions`/`ManageEmojisAndStickers`).
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/emoji-manager`, `POST .../apply`, `POST .../preview`.
- **Renderer-Schnittstellen:** Modulformular (5 Felder), Vorschau und Historie.
- **Konfigurationsfelder:** 5 Felder (u. a. `enabled` und Zuordnungen).
- **Speicherorte:** `guild-configs.json`, `emoji-rename-history.json`, Emoji-Bibliothek.
- **Berechtigungen:** `ManageGuildExpressions` bzw. `ManageEmojisAndStickers`.
- **Sicherheitsmechanismen:** Vorschau vor Anwendung, Historie.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** optional (Doku).
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** keine.
- **Übergangsrisiken:** lokale Emoji-Bibliothek und Historie.
- **Wiederverwendung:** hoch; Owner-Entscheidung.

### 3.18 voiceChatCleaner – Voice-Chat-Cleaner (Klasse A)

- **Zweck:** Räumt leere oder verwaiste Sprachkanäle auf; schützt Public-Call-Vote-Nachrichten.
- **Implementierung:** `src/features/voiceChatCleaner.js`.
- **Datenquelle:** Gateway-Voice-States, Discord-Kanäle, `guild-configs.json`.
- **Abhängigkeiten:** `publicCallVote` (Schutz), `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `voiceStateUpdate`, REST Kanäle löschen.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/voice-chat-cleaner`.
- **Renderer-Schnittstellen:** Modulformular (7 Felder), Statusanzeige.
- **Konfigurationsfelder:** 7 Felder (Schalter, Kanäle, Schwellen).
- **Speicherorte:** `guild-configs.json`.
- **Berechtigungen:** `ManageChannels`.
- **Sicherheitsmechanismen:** geschützte Kanäle/Nachrichten, Prüfung.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `publicCallVote`, `general`.
- **Übergangsrisiken:** Schutzregeln für Public-Call-Vote.
- **Wiederverwendung:** hoch.

### 3.19 tempVoice – TempVoice (Klasse B)

- **Zweck:** Temporäre Sprachkanäle mit Join-to-Create, Panel, Rechten, Regionen, Nutzerprofilen und Transfer.
- **Implementierung:** `src/features/tempVoice.js` (2.970 Zeilen), `tempVoiceRegions.js`; Renderer `temp-voice-ui.js`.
- **Datenquelle:** `temp-voice.json`, Gateway-Voice-States, Discord-Kanäle/Rollen.
- **Abhängigkeiten:** `general`, Managed-Role-Service, Regionen-Cache.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `voiceStateUpdate`, REST Kanäle/Berechtigungen.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/temp-voice`, `PUT .../design`, `DELETE .../profiles`, `DELETE .../profiles/:userId`.
- **Renderer-Schnittstellen:** `temp-voice-ui.js`, Modulformular (18 Felder).
- **Konfigurationsfelder:** u. a. Generator-Kanäle, Kategorien, Namensvorlagen, Regionen, Berechtigungen (18 gesamt).
- **Speicherorte:** `temp-voice.json`, `guild-configs.json`.
- **Berechtigungen:** `ManageChannels`, `MoveMembers`, `ManageRoles`.
- **Sicherheitsmechanismen:** Rechteprüfung pro Kanal, Besitzer-Transfer, Cleanup.
- **Tests:** `tests/temp-voice-regions.test.js`.
- **Bekannte Probleme:** sehr große Einzeldatei (Doku).
- **Electron-Abhängigkeit:** mittel (eigenes UI-Modul).
- **Modulabhängigkeiten:** `general`, Managed-Role-Service.
- **Übergangsrisiken:** laufende temporäre Kanäle beim Umstieg; Zustandsdatei.
- **Wiederverwendung:** mittel.

### 3.20 publicCallVote – Public-Call-Moderation (Klasse F)

- **Zweck:** Abstimmung über öffentliche Sprachrunden mit Sperren pro Mitglied.
- **Implementierung:** `src/features/publicCallVote.js` (1.903 Zeilen), `public-call-vote.json`.
- **Datenquelle:** Discord-Interaktionen, Voice-States, `guild-configs.json`.
- **Abhängigkeiten:** `voiceChatCleaner`, `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway, REST Nachrichten/Kanäle.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/public-call-vote`, `/locks`, `PUT .../design`, `DELETE .../locks/:userId`.
- **Renderer-Schnittstellen:** Modulformular (17 Felder), Sperrliste.
- **Konfigurationsfelder:** u. a. Kanäle, Schwellen, Abstimmungsdauer, Texte (17 gesamt).
- **Speicherorte:** `public-call-vote.json`, `guild-configs.json`.
- **Berechtigungen:** Kanalrechte, Rollenprüfung.
- **Sicherheitsmechanismen:** Sperren, Schutz vor Doppelabstimmung.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** Nutzen optional (Doku); große Datei.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `voiceChatCleaner`.
- **Übergangsrisiken:** laufende Abstimmungen/Sperren.
- **Wiederverwendung:** mittel; Owner-Entscheidung.

### 3.21 serverBackup – Server-Backup (Klasse B)

- **Zweck:** Sichert Serverstruktur (Kategorien, Kanäle, Rollen, Berechtigungen) und stellt sie mit Vorschau wieder her.
- **Implementierung:** `src/features/serverBackup.js`; Speicher `data/server-backups/` *(Codebeleg)*.
- **Datenquelle:** Discord-Guild-Struktur, Snapshot-JSON, `guild-configs.json`.
- **Abhängigkeiten:** Discord-Verwaltungsrechte, `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): REST Guild/Kanäle/Rollen.
- **Backend-Schnittstellen:** `GET/POST /api/guild/:guildId/server-backups`, `POST .../:backupId/preview-restore`, `POST .../:backupId/restore`.
- **Renderer-Schnittstellen:** Backup-Liste, Wiederherstellungsdialog (`backup-restore-dialog`) in `app.js`.
- **Konfigurationsfelder:** 14 Felder (Zeitplan, Aufbewahrung, Schutz, Schalter).
- **Speicherorte:** `data/server-backups/`, `guild-configs.json`.
- **Berechtigungen:** `ManageGuild`, `ManageChannels`, `ManageRoles`.
- **Sicherheitsmechanismen:** Vorschau vor Wiederherstellung, explizite Bestätigung.
- **Tests:** `tests/testbuild-backup-086.test.js` (indirekt); Wiederherstellung im Betrieb nicht neu geprüft.
- **Bekannte Probleme:** Wiederherstellung praktisch nicht vollständig geprüft (Doku).
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`.
- **Übergangsrisiken:** Snapshot-Format; Wiederherstellung darf keine produktiven Rollen ungeprüft ändern.
- **Wiederverwendung:** hoch.

### 3.22 memberManagement – Member Management (Klasse B)

- **Zweck:** Mitgliederliste, Suche, Rollen, Voice-Aktivität, Invite-Zuordnung, Notizen/Sanktionen, Mitgliederakte.
- **Implementierung:** `src/features/memberManagement.js`, `memberIntelligenceEngine.js`, `serverContext.js`, `voiceCoverage.js`; Renderer `server-management.js`.
- **Datenquelle:** Bot-Cache, SQLite-Index (`member_stats`, `member_channel_stats`), Advanced-Discord-Daten (Server-Account, inoffiziell), `member-management.json`.
- **Abhängigkeiten:** `accounts`/`advancedDiscord`, Serverindex, `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway-Mitglieder, REST Mitglieder/Rollen; zusätzlich inoffizieller Server-Account für Zusatzdaten.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/management`, `/members`, `/member/:userId`, `/member/:userId/intelligence-status`, `POST .../member/:userId/action`, `/config-roles`, `/stats`, `/system-events`.
- **Renderer-Schnittstellen:** `server-management.js` (3.309 Zeilen), Mitgliederakte.
- **Konfigurationsfelder:** `enabled`, `pageSize`, `hideBots`, `activityBackfillEnabled`, `activityBackfillDays`, `indexRefreshMinutes`, `adminRoleIds`, `moderatorRoleIds`, `logChannelId`.
- **Speicherorte:** `member-management.json`, Serverindex-SQLite, `server-context/`.
- **Berechtigungen:** `GuildMembers`, `ManageRoles`; Admin-/Moderatorrollen aus Konfiguration.
- **Sicherheitsmechanismen:** Rollenprüfung, Bestätigungsdialog für Aktionen.
- **Tests:** `tests/overview-data.test.js` (näher), `tests/managed-role-cancellation.test.js`; keine eigene Mitgliederakte-Testdatei.
- **Bekannte Probleme:** Invite-/Zusatzdaten ohne Server-Account unvollständig; `fetch`-Rate-Limits (Doku).
- **Electron-Abhängigkeit:** mittel (eigene Ansicht).
- **Modulabhängigkeiten:** `accounts`, `advancedDiscord`, `serverContext`, `voiceCoverage`.
- **Übergangsrisiken:** Mitgliederdaten sind personenbezogen und dürfen nicht in das öffentliche Repo gelangen; Datenquelle muss getrennt werden.
- **Wiederverwendung:** mittel.

### 3.23 autoRole – Automatische Beitrittsrollen (Klasse A)

- **Zweck:** Vergibt Rollen nach Regeln bei Beitritt und über Scan-Jobs.
- **Implementierung:** `src/features/autoRole.js`, `src/runtime/managedRoleService.js`, `tests/managed-role-cancellation.test.js`.
- **Datenquelle:** Gateway-Beitritte, `guild-configs.json`, Discord-Rollen.
- **Abhängigkeiten:** Managed-Role-Policy, `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `guildMemberAdd`, REST Rollen.
- **Backend-Schnittstellen:** `/api/config/:guildId`.
- **Renderer-Schnittstellen:** Modulformular (8 Felder).
- **Konfigurationsfelder:** 8 Felder (Schalter, Rollen-IDs, Regeln, Ausschlüsse).
- **Speicherorte:** `guild-configs.json`.
- **Berechtigungen:** `ManageRoles`.
- **Sicherheitsmechanismen:** Managed-Role-Policy (nur verwaltete Rollen), Abbruch bei Konflikten.
- **Tests:** `tests/managed-role-cancellation.test.js`.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`, Managed-Role-Service.
- **Übergangsrisiken:** Rollenregeln und Managed-Policy.
- **Wiederverwendung:** hoch.

### 3.24 roleSwap – Rollen-Tausch (Klasse F)

- **Zweck:** Tauscht Rollen zeitlich begrenzt nach Regelwerk.
- **Implementierung:** `src/features/roleSwap.js`; `role-swap-state.json`.
- **Datenquelle:** `guild-configs.json`, Discord-Rollen.
- **Abhängigkeiten:** Managed-Role-Service, `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): REST Rollen.
- **Backend-Schnittstellen:** `/api/config/:guildId`.
- **Renderer-Schnittstellen:** Modulformular (3 Felder).
- **Konfigurationsfelder:** 3 Felder.
- **Speicherorte:** `role-swap-state.json`, `guild-configs.json`.
- **Berechtigungen:** `ManageRoles`.
- **Sicherheitsmechanismen:** zeitliche Begrenzung, Zustandsdatei.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** Nutzen optional (Doku).
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** Managed-Role-Service.
- **Übergangsrisiken:** laufende Tauschvorgänge.
- **Wiederverwendung:** hoch; Owner-Entscheidung.

### 3.25 counting – Zähl-Kanal (Klasse B)

- **Zweck:** Zählspiel mit Regeln, Sperren, Reset und Panel-Design.
- **Implementierung:** `src/features/counting.js` (2.218 Zeilen); Renderer `counting-panel.js`.
- **Datenquelle:** Gateway-Nachrichten, `counting-state.json`, `guild-configs.json`.
- **Abhängigkeiten:** `general`, Logging.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `messageCreate`, REST Nachrichten/Löschen.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/counting`, `/counting/locks`, `POST .../reset`, `PUT .../design`, `DELETE .../locks/:userId`.
- **Renderer-Schnittstellen:** `counting-panel.js`, Modulformular (26 Felder).
- **Konfigurationsfelder:** u. a. Kanal, Startwert, Regeln, Fehlerverhalten, Texte, Design (26 gesamt).
- **Speicherorte:** `counting-state.json`, `guild-configs.json`.
- **Berechtigungen:** Kanal-Schreib-/Löschrechte.
- **Sicherheitsmechanismen:** Sperren, prozessinterner Zustand.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** großer Umfang für ein Zählspiel (Doku).
- **Electron-Abhängigkeit:** mittel (eigenes Panel).
- **Modulabhängigkeiten:** `general`.
- **Übergangsrisiken:** Zählerstand und Sperren.
- **Wiederverwendung:** hoch.

### 3.26 serverTagTracker – Server-Tag-Tracker (Klasse B)

- **Zweck:** Koppelt eine Rolle an den Server-Tag und gleicht regelmäßig ab.
- **Implementierung:** `src/features/serverTagTracker.js`; `server-tag-tracker.json`.
- **Datenquelle:** Gateway-Präsenzen, Discord-Rollen, `guild-configs.json`.
- **Abhängigkeiten:** `general`, `GuildPresences`-Intent.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `presenceUpdate`/`guildMemberUpdate`, REST Rollen.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/server-tag-tracker`, `POST .../sync`.
- **Renderer-Schnittstellen:** Modulformular (9 Felder), Statusanzeige.
- **Konfigurationsfelder:** 9 Felder.
- **Speicherorte:** `server-tag-tracker.json`, `guild-configs.json`.
- **Berechtigungen:** `ManageRoles`, Presence-Intent.
- **Sicherheitsmechanismen:** Abgleich mit Konfiguration, Logging.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`.
- **Übergangsrisiken:** Tag-Zuordnung und Rollenstatus.
- **Wiederverwendung:** hoch.

### 3.27 boostRoles – Booster-Rollen (Klasse C)

- **Zweck:** Staffelrollen, Farbrollen, Rollentrenner, Boost-Top-Liste, Boost-Abgleich und Historie.
- **Implementierung:** `src/features/boostRoles.js` (4.622 Zeilen), `boostSystemIndex.js` (623), `boostSource.js` (264); Boost-Daten aus `advancedDiscord` (Abo-Liste, Baseline).
- **Datenquelle:** Discord `premiumSince`/System-Boosterrolle/Boost-Zähler, Boost-Systemnachrichten im Serverindex, `advanced_boost_subscriptions` (Server-Account, inoffiziell), `boost-role-ledger.json`, `boost-index-status.json`, `guild-configs.json`.
- **Abhängigkeiten:** `advancedDiscord`/`accounts` (exakte Abos), Serverindex, `heavenEconomy` (Meilensteine), `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway, REST Rollen/Mitglieder/Nachrichten; zusätzlich inoffizieller Server-Account für Boost-Abos.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/boost-role-progress`, `/boost-role-dry-run`, `/boost-top`; `POST .../boost-role-sync`, `/boost-role-verify`, `/boost-top/refresh`, `/boost-baseline-member`, `/boost-activity-import`, `/boost-activity-preview`; `PUT .../boost-top/design`.
- **Renderer-Schnittstellen:** Modulformular (25 Felder), Boost-Fortschritt und Rollenansicht in `app.js`.
- **Konfigurationsfelder:** u. a. `automaticRoleIds`, `separatorRoleIds`, `tierRoleMappings`, `cumulativeRoles`, `removableColorRoleIds`, `boostInfoChannelId`, `boostEndLogChannelId`, `logChannelId`, `boostAnnounce*`, `boostTop*` (25 gesamt).
- **Speicherorte:** `boost-role-ledger.json`, `boost-index-status.json`, `advanced-discord.sqlite3` (`advanced_boost_*`), `guild-configs.json`.
- **Berechtigungen:** `ManageRoles`; Server-Account-Token nur über Account-Verwaltung.
- **Sicherheitsmechanismen:** Dry-Run, Prüfung, Baseline gegen Doppelauszahlung (Doku), Trenner nicht vergebbar.
- **Tests:** `tests/boost*.test.js` (7 Dateien: aaa-boost-regression, boost-consumers, boost-data-source, boost-rest-member-adapter, boost-role-separator-086, boost-safety-b01-b04, boost-source).
- **Bekannte Probleme:** drei konkurrierende Boost-Wahrheiten (F-05, Doku); Zahlen wichen ab (Doku); sehr große Datei.
- **Electron-Abhängigkeit:** niedrig (Kern), Ansicht im Renderer.
- **Modulabhängigkeiten:** `accounts`, `advancedDiscord`, `heavenEconomy`, Serverindex.
- **Übergangsrisiken:** Rollen-Ledger und Baseline dürfen nicht brechen; exakte Abo-Quelle nur mit Owner-Freigabe.
- **Wiederverwendung:** Logik teilweise; Neustruktur mit einer Quelle pro Kennzahl.

### 3.28 heavenEconomy – Heaven Coins & VIP (Klasse B)

- **Zweck:** Coins, Konten, Transaktionen, Shop, VIP-Rollen/Panels, Boost-Meilensteine, Rollentrenner.
- **Implementierung:** `src/features/heavenEconomy.js` (2.825 Zeilen); Renderer `economy-panel-studio.js`.
- **Datenquelle:** `heaven-economy.json`, `heaven-economy-panels.json`, Boost-Baseline, Discord-Interaktionen.
- **Abhängigkeiten:** `boostRoles`/`advancedDiscord` (Meilensteine), `general`, Logging.
- **Discord-Schnittstellen:** Offiziell (Bot): Interaktionen (Buttons), DMs, Rollen, Panels; kein Benutzertoken.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/heaven-economy`, `PATCH .../account`, `POST .../reconcile`, `POST .../separator-sync`, `PUT .../panel-design`, `PUT .../dm-design`, `GET/PUT /api/guild/:guildId/vip-panels*`, `POST .../vip-panels/refresh`.
- **Renderer-Schnittstellen:** `economy-panel-studio.js`, Modulformular (23 Felder).
- **Konfigurationsfelder:** u. a. `panelChannelId`, `coinEmoji`, `coinGiftsEnabled`, `coinGiftMin/MaxAmount`, `boostMilestoneReward`, `vipRoleMappings`, `vipPanelEnabled`, `vipPanelChannelId`, `separatorRoleName`, `separatorRoleId`, Zahlungslinks, Kanal-IDs, Button-Labels (23 gesamt).
- **Speicherorte:** `heaven-economy.json`, `heaven-economy-panels.json`, Boost-Baseline in `advanced-discord.sqlite3`.
- **Berechtigungen:** Rollen-/Kanalrechte; Admin-Aktionen über Dashboard.
- **Sicherheitsmechanismen:** Idempotenz/Baseline gegen Doppelauszahlung (Doku), Transaktionsprotokoll.
- **Tests:** Smoke-Suiten `test:economy` (8 Skripte, Doku), `tests/boost-consumers.test.js`.
- **Bekannte Probleme:** echte Auszahlung nicht getestet (Doku); Kopplung an Advanced-Baseline; große Datei.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `boostRoles`, `advancedDiscord`, `general`.
- **Übergangsrisiken:** Guthaben/Transaktionen sind kritische Daten; Idempotenz muss erhalten bleiben.
- **Wiederverwendung:** hoch, mit gehärteter Transaktionsschicht.

### 3.29 antiraid – Raid-Schutz (Klasse B)

- **Zweck:** Erkennt Massenbeitritte und Spam, sperrt/quarantäniert schwellenbasiert.
- **Implementierung:** `src/features/antiraid.js`.
- **Datenquelle:** Gateway-Beitritte/Nachrichten, `guild-configs.json`.
- **Abhängigkeiten:** `general`, Logging, Moderation.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway, REST Rollen/Timeout/Kick/Bann.
- **Backend-Schnittstellen:** `/api/config/:guildId`.
- **Renderer-Schnittstellen:** Modulformular (12 Felder).
- **Konfigurationsfelder:** `enabled`, `joinThreshold`, `joinWindowSeconds`, `shieldMinutes`, `action`, `actionDurationMinutes`, `quarantineRoleId`, `onlyRecentAccounts`, `recentAccountDays`, `whitelistRoleIds`, `trustedUserIds`, `logChannelId`.
- **Speicherorte:** `guild-configs.json`.
- **Berechtigungen:** `ModerateMembers`, `BanMembers`, `ManageRoles`.
- **Sicherheitsmechanismen:** Schwellen, Schild-Dauer, Whitelists.
- **Tests:** keine eigene Testdatei gefunden; Smoke im Security-Paket (Doku).
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`, `logging`.
- **Übergangsrisiken:** Schwellen und Aktionen müssen identisch bleiben.
- **Wiederverwendung:** hoch.

### 3.30 memberVerify – Mitglieder-Verifizierung / Verify V5 (Klasse B)

- **Zweck:** Verifizierung über Panel, Privatthread/Sprache, Halo-Gespräch, Qualitätsprüfung, Entscheidung, Rollenvergabe, Abschluss-Journal, Wiederanlauf.
- **Implementierung:** `src/features/memberVerify.js` (7.358 Zeilen) + `src/features/verify/` (20 Dateien, 9.645 Zeilen: Flow, Handlers, TurnGuard, QualityEvaluator, OverallAssessment, Config, DesignStore, Payloads, Closing, Recovery, Transcript, CompletionJournal, RolePolicy, State, MessageCatalog, I18n, Deadline, LeaveGuard); Renderer `verify-panel.js`, `verify-v5-studio.js`.
- **Datenquelle:** Discord-Interaktionen/Threads/Kanäle, Halo/Ollama, `member-verify.json`, `verify-transcripts.json`, `verify-v5-designs.json`, `halo.sqlite3`, `guild-configs.json`.
- **Abhängigkeiten:** Halo, `welcomeFarewell`, `autoRole`, `logging`, Managed-Role-Service; Ollama.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway-Interaktionen, Threads, Nachrichten, Rollen, Timeouts/Banns; keine Benutzertokens.
- **Backend-Schnittstellen:** `GET/PUT /api/guild/:guildId/member-verify/design`, `GET/PUT .../messages`, `POST .../publish`, `/import`, `/reset`, `/messages/draft`, `/messages/publish`, `/messages/restore`, `/messages/migrate`, `GET .../transcripts`, `/transcripts/export`, `/transcripts/:id`, `POST .../transcripts/purge`.
- **Renderer-Schnittstellen:** `verify-panel.js`, `verify-v5-studio.js`, Modulformular (39 Felder).
- **Konfigurationsfelder:** u. a. `panelChannelId`, `verifiedRoleId`, `unverifiedRoleId`, `welcomeChannelId`, `logChannelId`, `teamReviewChannelId`, `requireTeamApproval`, `questionCount`, `inactivityMinutes`, `customQuestions`, `digitRatioPercent`, `maxDigitRun`, `autoBanFlaggedNames`, `minAccountAgeDays`, `autoBanYoungAccounts`, `unverifiedKick*`, `reminder*`, `decision*` (39 gesamt); V5-Felder in `memberVerify` (v5Questions, flowVersion, rulesTextDe/En, messageDesigns).
- **Speicherorte:** `member-verify.json`, `verify-transcripts.json`, `verify-v5-designs.json`, `halo.sqlite3`, `guild-configs.json`.
- **Berechtigungen:** Teamrollen, `ManageRoles`, `ModerateMembers`, `BanMembers`; Owner-Ping-Rolle.
- **Sicherheitsmechanismen:** vier Rollenzustände (`verified`, `not_verified`, `unknown`, `unavailable`), manuelle Teamfreigabe, Abschluss-Journal, Rollenprüfung vor Abschluss, Recovery ohne Löschen, Wissensschutz gegen unbelegte Halo-Antworten, Fristen/Leave-Guard.
- **Tests:** 25 Testdateien (u. a. verify-v5-flow, -handlers, -turn-guard, -recovery, -closing, -catalog, -config, verify-completion-journal, verify-role-policy, verify-role-grant-cycle, verify-interaction-safety, verify-v5-route-auth) + P0-Regressionsskripte in `scripts/` (Doku).
- **Bekannte Probleme:** sehr große Komplexität; P0-Fehler P0-V01 bis P0-V15 in 4.2.1-test.4/5 behoben (Register); 73 Legacy-Einträge ohne `state` bleiben unverändert; Produktivabnahme offen.
- **Electron-Abhängigkeit:** mittel (Studio/Panel im Renderer).
- **Modulabhängigkeiten:** `features/halo/*`, `welcomeFarewell`, `autoRole`, `logging`, Managed-Role-Service.
- **Übergangsrisiken:** höchste fachliche Sensibilität; Zustandsmaschine, Journale, Transkripte und Konfiguration müssen bytegenau erhalten bleiben; keine automatische Sanktion bei technischen Fehlern.
- **Wiederverwendung:** hoch für den Fachkern; Oberfläche neu.

### 3.31 botUpdates – Bot-Updates (Klasse A)

- **Zweck:** Update-Hinweise und Changelog als Discord-Panel mit Blättern.
- **Implementierung:** `src/features/botUpdates.js`, `src/features/bot-changelog.json` (Hinweis: Laufzeit liest `bot-changelog.json` im Wurzelverzeichnis, laut `.gitignore`-Kommentar; zwei Dateien vorhanden).
- **Datenquelle:** `bot-changelog.json`, `bot-updates-panel.json`, Discord-Nachrichten.
- **Abhängigkeiten:** `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): REST Nachrichten/Kanäle/Buttons.
- **Backend-Schnittstellen:** `PUT /api/guild/:guildId/bot-updates/design`.
- **Renderer-Schnittstellen:** Modulformular (4 Felder).
- **Konfigurationsfelder:** `enabled`, `channelId`, `prevButtonLabel`, `nextButtonLabel`.
- **Speicherorte:** `bot-changelog.json`, `bot-updates-panel.json`, `guild-configs.json`.
- **Berechtigungen:** Kanal-Schreibrechte.
- **Sicherheitsmechanismen:** keine besonderen.
- **Tests:** keine eigene Testdatei gefunden.
- **Bekannte Probleme:** zwei Changelog-Dateien (Wurzel und `src/features/`) – Altbestand.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `general`.
- **Übergangsrisiken:** Changelog-Format.
- **Wiederverwendung:** hoch.

### 3.32 roleSaver – Rollen-Saver (Klasse A)

- **Zweck:** Sichert Rollen eines Mitglieds und stellt sie nach einem Rejoin wieder her.
- **Implementierung:** `src/features/roleSaver.js`; `role-saver.json`.
- **Datenquelle:** Gateway-Mitglieder/Rollen, `guild-configs.json`.
- **Abhängigkeiten:** Managed-Role-Service, `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway `guildMemberRemove/Add`, REST Rollen.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/role-saver`, `GET .../member/:userId`, `DELETE .../member/:userId`.
- **Renderer-Schnittstellen:** Modulformular (8 Felder).
- **Konfigurationsfelder:** `enabled`, `blacklistedRoleIds`, `excludeBots`, `skipManagedRoles`, `restoreDelaySeconds`, `retryCount`, `maxStoredRoles`, `logChannelId`.
- **Speicherorte:** `role-saver.json`, `guild-configs.json`.
- **Berechtigungen:** `ManageRoles`.
- **Sicherheitsmechanismen:** schwarze Liste, Managed-Role-Policy, Wiederholversuche.
- **Tests:** `tests/role-recovery-logic.test.js`.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** Managed-Role-Service.
- **Übergangsrisiken:** gespeicherte Rollenstände (personenbezogen).
- **Wiederverwendung:** hoch.

### 3.33 inactiveReminder – Inaktivitäts-Erinnerung (Klasse B)

- **Zweck:** Ermittelt inaktive Mitglieder anhand belegter Voice-Abdeckung und schreibt sie per DM/Button an.
- **Implementierung:** `src/features/inactiveReminder.js` (1.709 Zeilen), `voiceCoverage.js`, `voiceLogImport.js`; Renderer `inactive-reminder-panel.js`.
- **Datenquelle:** `inactive-reminders.sqlite3`, `voice_capture_coverage`/`voice_capture_gaps`, `voice-log-state.sqlite3`, `member-verify`-Status, `guild-configs.json`.
- **Abhängigkeiten:** `voiceLogImport`, `voiceCoverage`, `memberManagement`, `general`.
- **Discord-Schnittstellen:** Offiziell (Bot): REST DMs, Buttons, Kanäle; Gateway-Interaktionen.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/inactive-reminder`, `POST .../preview`, `/scan`, `/send`, `/send-manual`, `/cleanup-responded`, `/delete-dm`, `/delete-all-dms`, `PUT .../design`.
- **Renderer-Schnittstellen:** `inactive-reminder-panel.js`, Modulformular (15 Felder).
- **Konfigurationsfelder:** `enabled`, `thresholdDays`, `excludedRoleIds`, `notifyChannelId`, `inviteUrl`, Button-Labels, Bestätigungstexte, Antworttexte (15 gesamt).
- **Speicherorte:** `inactive-reminders.sqlite3`, Voice-Log-Datenbanken, `guild-configs.json`.
- **Berechtigungen:** Teamrollen; DM-Rechte des Bots.
- **Sicherheitsmechanismen:** Einstufung nur bei vollständiger Voice-Abdeckung; keine automatische Sanktion (Doku); Bestätigungsdialoge.
- **Tests:** keine eigene Testdatei gefunden.
- **Speicherorte/Test-Hinweis:** Funktion hängt an vollständiger Mitgliederliste (Rate-Limits beim Start, Doku).
- **Bekannte Probleme:** Start-Rate-Limits blockierten Inaktivitätslauf (F-17, Doku); Datenquelle Aktivität klären.
- **Electron-Abhängigkeit:** mittel (eigenes Panel).
- **Modulabhängigkeiten:** `voiceLogImport`, `voiceCoverage`, `memberManagement`.
- **Übergangsrisiken:** personenbezogene Reminder-Daten und DM-Protokolle; SQLite-Migration.
- **Wiederverwendung:** mittel.

## 4. Systemfeature: advancedDiscord – Discord-Infrastruktur (Klasse D)

- **Zweck:** Zusatzdaten über einen Benutzeraccount: exakte Boost-Abos, Powerups, Insights, Analytics, Invites, `members/supplemental`; Capability-Prüfung und Aufgaben-Router.
- **Implementierung:** `src/features/advancedDiscord/` (8 Dateien, 3.368 Zeilen), `src/features/accounts/` (8 Dateien, 2.093 Zeilen); Renderer `advanced-discord-panel.js`, `advanced-module-data.js`, `account-management.js`.
- **Datenquelle:** Benutzeraccount-Token (DPAPI), `advanced-discord.sqlite3` (14 `advanced_*`-Tabellen), Discord-REST (inoffiziell).
- **Abhängigkeiten:** `accounts` (Token, Router, Tasks), Serverindex, Guild-Konfiguration.
- **Discord-Schnittstellen:** **NICHT OFFIZIELL** für Bots: `/guilds/:id/premium/subscriptions`, `/powerups`, `/analytics/*`, `/invites`, `/members/supplemental` mit Benutzeraccount-Token.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/advanced-discord`, `POST .../sync`, `/capabilities/probe`, `/restart`, `/rewards`.
- **Renderer-Schnittstellen:** eigenes Panel, eigenes Datenmodul, Account-Dialoge über IPC `accounts:*`.
- **Konfigurationsfelder:** `guildId`, `boostsSyncMinutes`, `analyticsSyncMinutes`, `inviteSyncMinutes`, `analyticsDays`, `analyticsInterval`, `cacheSeconds`, `retentionDays`, `inviteAttributionEnabled`, `grantMissingBoostRewards`.
- **Speicherorte:** `advanced-discord.sqlite3`, `accounts.sqlite3`, DPAPI-Token je Account.
- **Berechtigungen:** Account-Aufgaben (`server.boosts`, `server.boostHistory`, `server.powerups`, `server.insights`, `server.analytics`, `server.invites`, `server.members`; Dekorationsaufgaben nur Präsenz).
- **Sicherheitsmechanismen:** Token nur DPAPI-verschlüsselt, kein Rückfall zwischen Accounts, kein Token im Renderer/Log, Entfernen nur mit Bestätigung.
- **Tests:** `tests/accounts.test.js`, `account-security.test.js`, `account-tasks.test.js`, `analytics-insights.test.js`, `presence-config.test.js`, `boost-rest-member-adapter.test.js`.
- **Bekannte Probleme:** falsch als Modul verpackt (F-04); inoffizielle Discord-Nutzung (ToS-/Sperrrisiko); Insights-Zahlen fehlerhaft (F-07, Doku).
- **Electron-Abhängigkeit:** mittel (Account-IPC im Main-Prozess).
- **Modulabhängigkeiten:** wird von `boostRoles`, `memberManagement`, `serverBackup`-Umfeld und `heavenEconomy` konsumiert.
- **Übergangsrisiken:** höchste Sicherheits-/Rechtsfrage; Daten und Aufgabenkatalog müssen erhalten bleiben; Owner-Entscheidung nötig.
- **Wiederverwendung:** Account-Service und Store teilweise; REST-Client als Infrastruktur, unabhängig von der Modulverpackung.

## 5. Bereiche außerhalb der 33 Module

### 5.1 Dashboard / Übersicht (Klasse C)

- **Zweck:** Startansicht mit Kennzahlen (Mitglieder, Boosts, Coins, VIP, Verify, Tickets), Gesundheitsstatus, Aktivität und Schnellzugriffen.
- **Implementierung:** `desktop/renderer/app.js` (`renderOverview`, `loadOverviewData`), `overview-data.js`, `index.html`; Daten aus `src/dashboard.js`.
- **Datenquelle:** Bot-Statistiken, `/api/guilds`, `/api/live/status`, `/api/guild/:guildId/stats`, `/system-events`, lokale Stores.
- **Abhängigkeiten:** praktisch alle Module; `requireAuth`, `requireGuildAccess`.
- **Discord-Schnittstellen:** nur mittelbar über Bot-Cache (offiziell).
- **Backend-Schnittstellen:** `GET /api/guilds`, `/api/live/status`, `/api/guild/:guildId/stats`, `/statistics`.
- **Renderer-Schnittstellen:** Electron-Renderer mit Preload-Brücke; `apiRequest`.
- **Konfigurationsfelder:** keine eigenen (Guild-Konfiguration).
- **Speicherorte:** keine eigenen; liest Bot-/Moduldaten.
- **Berechtigungen:** angemeldeter Discord-Benutzer mit Guild-Zugriff.
- **Sicherheitsmechanismen:** Sitzung, Guild-Bindung, Same-Origin.
- **Tests:** `tests/overview-data.test.js`, `tests/module-category-coverage.test.js`.
- **Bekannte Probleme:** Kennzahlen teils doppelt zu Serverstatistiken (Doku).
- **Electron-Abhängigkeit:** hoch (Renderer, Preload, Fenster).
- **Modulabhängigkeiten:** alle.
- **Übergangsrisiken:** Ansicht muss neu gebaut werden; Kennzahlen-Quellen müssen eindeutig werden.
- **Wiederverwendung:** Bausteine (`overview-data.js`) teilweise.

### 5.2 Hauptnavigation (Klasse C)

- **Zweck:** 8 Hauptansichten: Übersicht, Web, Serververwaltung, Account-Verwaltung, Module, Embed Studio, System; Live-Diagnose als weitere Ansicht; Kommandopalette (`Strg+K`) und Mobile-Drawer.
- **Implementierung:** `desktop/renderer/index.html` (`data-view`-Buttons), `app.js` (Ansichtswechsel, `fh:view-change`), `nav-drawer.js`, `mobile-bridge.js`, `window-titlebar.js`.
- **Datenquelle:** Renderer-Zustand, Fenster-IPC.
- **Abhängigkeiten:** Preload (`window:*`), alle Ansichten.
- **Discord-Schnittstellen:** keine.
- **Backend-Schnittstellen:** keine direkten (Ansichten laden über HTTP).
- **Renderer-Schnittstellen:** `data-view`, `fh:view-change`, Kommandopalette.
- **Konfigurationsfelder:** keine.
- **Speicherorte:** `window-state.json` (Fenstergröße/-position).
- **Berechtigungen:** keine eigenen.
- **Sicherheitsmechanismen:** keine besonderen.
- **Tests:** `tests/app-window.test.js`, `tests/desktop/window-bounds.test.js`.
- **Bekannte Probleme:** zwei Diagnose-Einstiege (System und Live-Diagnose, F-13).
- **Electron-Abhängigkeit:** hoch.
- **Modulabhängigkeiten:** alle Ansichten.
- **Übergangsrisiken:** Navigationsregister muss aus dem Renderer in eine zentrale Struktur wandern.
- **Wiederverwendung:** Konzept, kein Code.

### 5.3 Serververwaltung (Klasse B)

- **Zweck:** Serverübersicht, Kanäle, Rollen, Mitglieder, Events, Boosts, Discord-Insights, Onboarding, VIP/Coins, Backups, Systemereignisse.
- **Implementierung:** `desktop/renderer/server-management.js` (3.309 Zeilen), `src/features/serverContext.js`, `src/dashboard.js`.
- **Datenquelle:** Bot-Cache, Serverindex, Advanced Discord (Server-Account), lokale Stores.
- **Abhängigkeiten:** `serverContext`, `memberManagement`, `advancedDiscord`, `serverBackup`, `heavenEconomy`.
- **Discord-Schnittstellen:** offiziell (Bot); zusätzlich inoffiziell über Server-Account (Insights/Powerups/Onboarding).
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/stats`, `/channels`, `/config-roles`, `/system-events`, `/members`, `/role/:roleId`, `PATCH /channel/:channelId`, `/role/:roleId`.
- **Renderer-Schnittstellen:** eigene Ansicht, Ressourcen-Picker (`resource-picker.js`).
- **Konfigurationsfelder:** keine eigenen.
- **Speicherorte:** `server-context/`, Serverindex-SQLite.
- **Berechtigungen:** `requireGuildAccess`; Discord-Rechte für Änderungen.
- **Sicherheitsmechanismen:** Bestätigungsdialoge, Rollenprüfung.
- **Tests:** `tests/server-management` nicht vorhanden; `tests/overview-data.test.js`, `tests/analytics-insights.test.js`.
- **Bekannte Probleme:** unbrauchbare Insights-/Onboarding-Zahlen (F-07, Doku).
- **Electron-Abhängigkeit:** hoch.
- **Modulabhängigkeiten:** viele.
- **Übergangsrisiken:** Ansicht stark an Renderer/Advanced-Daten gekoppelt.
- **Wiederverwendung:** Teilkomponenten.

### 5.4 Mitgliederverwaltung / Booster-Verwaltung / Economy / VIP / Rollenverwaltung / Rollentrenner / Verify V5 / Erweiterte Discord-Integration

Diese Bereiche sind durch die Module in Abschnitt 3 abgedeckt:

| Bereich | Modul(e) |
| --- | --- |
| Mitgliederverwaltung | 3.22 `memberManagement` (Mitgliederakte, Suche, Rollen, Voice) |
| Booster-Verwaltung | 3.27 `boostRoles` (Staffelrollen, Farbrollen, Rollentrenner, Boost-Top) |
| Economy | 3.28 `heavenEconomy` |
| VIP-System | 3.28 `heavenEconomy` (`vipRoleMappings`, VIP-Panels, VIP-DM-Design) |
| Rollenverwaltung | 3.23 `autoRole`, 3.32 `roleSaver`, 3.24 `roleSwap`, `src/runtime/managedRoleService.js`, `serverContext.js` |
| Rollentrenner | 3.27 `boostRoles` (`separatorRoleIds`), 3.28 `heavenEconomy` (`separatorRoleName/Id`) |
| Verify V5 | 3.30 `memberVerify` + `src/features/verify/` |
| Erweiterte Discord-Integration | Abschnitt 4 `advancedDiscord` + `accounts` |

### 5.5 Halo AI (Klasse B)

- **Zweck:** KI-Assistent im Discord und in der App (Gespräche, Wissen, Persönlichkeit, Mitgliederbezug, Testlabor).
- **Implementierung:** `src/features/halo/` – 31 Dateien, 11.911 Zeilen (u. a. `haloService.js` 3.500, `haloDiscord.js` 2.249, `haloPersonality.js` 818, `haloCriticalFacts.js` 750, `haloConfig.js` 593, `haloStore.js` 462, `haloPrompt.js` 439, `haloEvidence.js`, `haloKnowledge.js`, `haloKnowledgeGuard.js`, `haloVision.js`, `haloThreads.js`, `haloQuestion.js`, `haloRules.js`, `haloPermissions.js`, `haloPublishedEmbeds.js`); Renderer `halo-panel.js`, `halo.css`.
- **Datenquelle:** lokales Ollama (`OLLAMA_URL`, Standard `http://127.0.0.1:11434`), Standardmodell `qwen3.5:4b-q4_K_M`, `halo.sqlite3` (`halo_sessions`, `halo_messages`, `halo_memory`, `halo_user_prefs` laut Doku), Guild-Konfiguration, Serverwissen.
- **Abhängigkeiten:** Ollama-Dienst, `memberVerify` (Verify-Gespräche), `tickets` (optional), Serverindex, Rollen/Rechte.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway-Nachrichten/Threads/DMs, REST Nachrichten; Vision über Bildanhänge.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/halo/status`, `/sessions`, `POST .../sessions`, `GET .../sessions/:sessionId`, `POST .../sessions/:sessionId/messages`, `GET/PUT .../settings`, `PUT .../design`, `GET .../personality`, `POST .../personality/preview`, `GET .../members`, `/members/:userId`; Testlabor siehe 5.6.
- **Renderer-Schnittstellen:** `halo-panel.js` (1.814 Zeilen), eigenes CSS.
- **Konfigurationsfelder:** Halo-Konfiguration (Modell, Persönlichkeit, Schalter, Kanäle) in `guild-configs.json`; keine FeatureCard (kein Modul im Modulkatalog).
- **Speicherorte:** `halo.sqlite3`, `halo-published-embeds`/Guild-Konfiguration, `guild-configs.json`.
- **Berechtigungen:** `haloPermissions.js`, Teamrollen, Mitgliederbezug nur für Berechtigte (Doku).
- **Sicherheitsmechanismen:** Wissensschutz (`haloKnowledgeGuard.js`, `haloEvidence.js`), Prompt-Aufbau, keine Cloud-Synchronisierung (FHCC-Fakten), lokale Speicherung.
- **Tests:** 18 Testdateien (`halo-*.test.js`), Acceptance `halo-model-real` (nicht Teil der Release-Suite, gilt bis Lauf als nicht bestanden).
- **Bekannte Probleme:** Modellaufwärmzeit ~10,7 s (F-19, Doku); 28–31 Dateien/11,9k Zeilen erschweren Wartung; Qualität stark modellabhängig.
- **Electron-Abhängigkeit:** mittel (eigenes Panel); Kern reines Node.
- **Modulabhängigkeiten:** `memberVerify`, Serverwissen, Tickets.
- **Übergangsrisiken:** Ollama-Modell und Prompt-/Wissenslogik müssen unverändert bleiben; Verlauf in `halo.sqlite3`.
- **Wiederverwendung:** hoch (eigener Dienst, klar abgrenzbar als Halo-AI-Schicht).

### 5.6 Halo-Testlabor (Klasse B)

- **Zweck:** Reproduzierbare Halo-Szenarien ausführen, Chat testen, Bericht als JSON exportieren.
- **Implementierung:** `src/features/halo/haloTestLab.js` (`HALO_TEST_LAB_SCENARIOS`, `runHaloTestLab`, `chatHaloTestLab`, `exportHaloTestLab`, `buildHaloTestLabKnowledgeContext`); Renderer `halo-panel.js`.
- **Datenquelle:** Halo-Service, Szenarien, Guild-Konfiguration, Wissenskontext; Speicher `halo-test-lab.json` (Doku/JSON-Inventar).
- **Abhängigkeiten:** Halo, Ollama, Verify-Konfiguration.
- **Discord-Schnittstellen:** keine direkten (ruft Halo-Service).
- **Backend-Schnittstellen:** `POST /api/guild/:guildId/halo/test-lab`, `POST .../test-lab/chat`, `GET .../test-lab/export`.
- **Renderer-Schnittstellen:** Testlabor-Bereich im Halo-Panel.
- **Konfigurationsfelder:** keine eigenen.
- **Speicherorte:** `halo-test-lab.json` (sofern gespeichert).
- **Berechtigungen:** `requireAuth`, `requireGuildAccess`.
- **Sicherheitsmechanismen:** nur lokale Verarbeitung; Export als Download.
- **Tests:** `tests/halo-test-lab.test.js`.
- **Bekannte Probleme:** keine belegt.
- **Electron-Abhängigkeit:** mittel (Panel).
- **Modulabhängigkeiten:** Halo.
- **Übergangsrisiken:** Testläufe mit echtem Modell langsam; Ergebnisformat erhalten.
- **Wiederverwendung:** hoch.

### 5.7 Halo-Wissensquellen (Klasse B)

- **Zweck:** Belegte Antworten aus Serverregeln, öffentlichen Kanälen, FHCC-internem Wissen, veröffentlichten Embeds, Modul-/Native-Fakten und Mitgliederdaten; Schutz vor unbelegten Aussagen.
- **Implementierung:** `haloKnowledge.js`, `haloFhccKnowledge.js` (`getFhccKnowledge`, `answerFhccFact`), `haloKnowledgeGuard.js`, `haloEvidence.js`, `haloModuleFacts.js`, `haloNativeFacts.js`, `haloCriticalFacts.js`, `haloPublishedEmbeds.js`, `haloDataAccess.js`, `haloInterests.js`, `haloPrompt.js`.
- **Datenquelle:** Discord-Kanäle (Regeln/öffentliche Infos, Cache 60 s), Guild-Konfiguration, `featureCards`-Katalog, Serverindex, veröffentlichte Embeds.
- **Abhängigkeiten:** Serverindex, Guild-Konfiguration, Halo-Service.
- **Discord-Schnittstellen:** Offiziell (Bot): Lesen öffentlicher Kanäle über REST/Gateway-Cache.
- **Backend-Schnittstellen:** nur mittelbar über Halo-Routen.
- **Renderer-Schnittstellen:** keine eigenen.
- **Konfigurationsfelder:** erlaubte Kanäle/Regelquelle in der Halo-/Verify-Konfiguration.
- **Speicherorte:** Serverindex, `guild-configs.json`, In-Memory-Cache.
- **Berechtigungen:** nur öffentliche/erlaubte Quellen.
- **Sicherheitsmechanismen:** Quellenbindung, Wissenswächter gegen erfundene Details, Unsicherheitserkennung.
- **Tests:** `halo-knowledge-guard`, `halo-internal-knowledge`, `halo-native-facts`, `halo-module-facts`, `halo-message-evidence`, `halo-source-context`, `halo-source-format`, `halo-rule-knowledge`, `halo-published-embeds`, `halo-data-access`.
- **Bekannte Probleme:** leere Regelquelle erzeugt Warnung; Aktualität hängt an Kanalstand/Index.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** Serverindex, `memberVerify`-Regeln.
- **Übergangsrisiken:** Wissenswächter und Quellenformat sind Qualitätskern von Halo; bytegenaue Übernahme nötig.
- **Wiederverwendung:** hoch.

### 5.8 Embed Studio (Klasse B)

- **Zweck:** Embeds für Module, Economy-Panels und Studio-Vorlagen entwerfen, live anzeigen, als JSON importieren und speichern.
- **Implementierung:** `desktop/renderer/app.js` (Studio-Renderer), `module-embed-studio.js`, `studio-components.js`, `studio-json-import.js`, `economy-panel-studio.js`, `discord-supplied.html` (Referenz); Backend `src/runtime/moduleEmbedCatalog.js`, `moduleEmbedDesigns.js`, `moduleEmbedRuntime.js`, `moduleEmbedState.js`, `persistentEmbedService.js`, `embedDesignPipeline.js`, `embedAssetCache.js`, `embedOnly.js`, `studioEmbedPayload.js`, `localImageStore.js`.
- **Datenquelle:** `guild-configs.json` (Embed-Designs je Modul/Slot), lokale Studio-Bilder, Discord-Nachrichten/Embeds.
- **Abhängigkeiten:** Bildablage, Discord-Nachrichtenrechte, Module (Slot-Katalog).
- **Discord-Schnittstellen:** Offiziell (Bot): REST Nachrichten senden/bearbeiten, Embeds, Anhänge.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/module-embeds`, `GET/PUT .../module-embeds/:moduleId/:slot`, `POST .../studio-image`, `POST .../embed/send`, `POST .../embed/edit`, `GET /api/guild/:guildId/message-emojis`.
- **Renderer-Schnittstellen:** Studio-Bereiche im `app.js`, Vorschau, JSON-Import-Dialog.
- **Konfigurationsfelder:** keine eigenen Felder; Designs pro Modul/Slot.
- **Speicherorte:** `guild-configs.json`, `data/studio-images/`, Embed-Asset-Cache.
- **Berechtigungen:** `requireGuildAccess`, Discord-Sende-/Bearbeitungsrechte.
- **Sicherheitsmechanismen:** Embed-Validierung, erlaubte Bild-URLs/lokale Bilder, JSON-Import-Prüfung, Asset-Cache-Bereinigung.
- **Tests:** `tests/module-embed-studio.test.js`, `tests/discord-embed-validation.test.js`.
- **Bekannte Probleme:** viele Sonderfälle (Mehrfach-Embeds, Platzhalter); Studio-Code stark in `app.js` verwoben.
- **Electron-Abhängigkeit:** hoch (Renderer).
- **Modulabhängigkeiten:** alle Module mit Design-Slots, Economy-Panel-Studio.
- **Übergangsrisiken:** gespeicherte Designs und Bildpfade müssen erhalten bleiben; Live-Vorschau ist ein Prüfpunkt für Tauri/GPUI.
- **Wiederverwendung:** Backend-Pipeline hoch; UI neu.

### 5.9 Website Studio (Klasse F)

- **Zweck:** Editor für Positionen/Inhalte der öffentlichen Web-Oberfläche mit Echtzeit-Aktualisierung (SSE), Bildern und Vorschau.
- **Implementierung:** `desktop/renderer/web-editor.js` (4.027 Zeilen), `web-editor.html`, `web-editor.css`, `web-view.js`, `web-view.css`; Backend `src/webEditorStore.js`, `src/webEditorImages.js`, `src/webEditorImagesRouter.js`, Routen in `src/index.js`.
- **Datenquelle:** `web-editor.json` (max. 4.000 Einträge), `data/web-editor-images/`, SSE-Ereignisse.
- **Abhängigkeiten:** Desktop-App-Fenster (WebView/Editor), lokale Bilder.
- **Discord-Schnittstellen:** keine.
- **Backend-Schnittstellen:** `GET /app/web-editor.html`, `GET /api/web/positions`, `GET /api/web/positions/events` (SSE), `PUT /api/app/web/positions` (nur Desktop-App), Bildroute unter `/api/web/images/:file` (Doku).
- **Renderer-Schnittstellen:** eigenes Editor-Fenster/Ansicht.
- **Konfigurationsfelder:** keine FeatureCard.
- **Speicherorte:** `web-editor.json`, `web-editor-images/`.
- **Berechtigungen:** Schreiben nur mit Desktop-Control-Token; Lesen öffentlich (Positionen).
- **Sicherheitsmechanismen:** Pfadprüfung, Größenbegrenzung, Sanitizing.
- **Tests:** `web-editor-store.test.js`, `web-editor-images.test.js`, `web-editor-images-route.test.js`, `web-editor-preview-parity.test.js`.
- **Bekannte Probleme:** eigene Web-Oberfläche neben der App; Nutzen/Wartung doppelt; Rolle unklar.
- **Electron-Abhängigkeit:** hoch.
- **Modulabhängigkeiten:** keine.
- **Übergangsrisiken:** echte Web-Vorschau und Editor sind ein Prüfpunkt für Tauri/GPUI; Owner-Entscheidung über Zukunft.
- **Wiederverwendung:** Speicher/API ja; UI-Konzept prüfen.

### 5.10 Account-Verwaltung (Klasse B)

- **Zweck:** Zentrale Verwaltung mehrerer Discord-Benutzeraccounts mit Zwecken (`server`, `decoration`, `general`, stillgelegt `cinema`), getrennten Aufgaben, Tokens, Verbindungstest, Capabilities, Entfernen mit Namensbestätigung.
- **Implementierung:** `src/features/accounts/` (8 Dateien: `accountService.js`, `accountStore.js`, `accountSecrets.js`, `accountTaskRouter.js`, `accountTasks.js`, `accountsFeature.js`, `dpapi.js`, `presenceRuntime.js`), `desktop/main.cjs` (IPC), `desktop/preload.cjs`, `desktop/renderer/account-management.js`.
- **Datenquelle:** `accounts.sqlite3` (`accounts`, `account_usage`, `accounts_meta`), DPAPI-Token je Account, Discord-REST über Benutzeraccount.
- **Abhängigkeiten:** Windows DPAPI (PowerShell `ProtectedData`, Scope CurrentUser), Advanced-Discord-Dienst, `memberVerify`-Presence (Dekorationsaccount).
- **Discord-Schnittstellen:** **NICHT OFFIZIELL** für Bots: Benutzeraccount-Token gegen Discord-REST (`/users/@me`, `/guilds/:id/...`).
- **Backend-Schnittstellen:** Account-Aufrufe über Electron-IPC (`accounts:list|create|update|set-token|clear-token|test|probe|toggle|reconnect|assign-tasks|prepare-removal|cancel-removal|remove|diagnostics`).
- **Renderer-Schnittstellen:** `account-management.js` (685 Zeilen), Dialoge `acc-dialog`, `acc-diagnostics-dialog`.
- **Konfigurationsfelder:** Aufgabenkatalog in `accountTasks.js` (`TASKS`, `SYSTEM_TASKS`, `TASKS_BY_PURPOSE`); keine Guild-FeatureCard.
- **Speicherorte:** `accounts.sqlite3`, DPAPI-Token (verschlüsselt), `accounts_meta`.
- **Berechtigungen:** lokaler Benutzer; Zweck bindet Aufgaben; kein Rückfall zwischen Accounts.
- **Sicherheitsmechanismen:** DPAPI CurrentUser, Token nie im Renderer/Log/Guild-Config, Löschung nur mit vorbereiteter Bestätigung, kein automatisches Entfernen bei Fehlern.
- **Tests:** `tests/accounts.test.js`, `account-security.test.js`, `account-tasks.test.js`, `presence-config.test.js`, `tests/desktop/credential-status.test.js`.
- **Bekannte Probleme:** F-01/F-02/F-03 in der Fehlerliste vom 9.12.2026 beschrieben (Löschfluss); im Register spätere Korrekturen dokumentiert, hier nicht neu getestet. Inoffizieller Account-Einsatz bleibt rechtlich riskant.
- **Electron-Abhängigkeit:** hoch (IPC im Main-Prozess).
- **Modulabhängigkeiten:** `advancedDiscord`, `boostRoles`, `memberManagement`, `presenceRuntime`.
- **Übergangsrisiken:** Token-Versiegelung muss unter neuem Prozessaufbau erhalten bleiben; Account-Daten sind sensibel.
- **Wiederverwendung:** mittel; Krypto- und Store-Logik prüfen.

### 5.11 Erweiterte Discord-Integration (Klasse D)

Siehe Abschnitt 4 (`advancedDiscord`). Ergänzend: `accountTaskRouter.js` ordnet jeden REST-Pfad genau einer Aufgabe und einem Account zu; unbekannte Pfade werden abgelehnt; `presenceRuntime.js` hält Dekorationsaccounts online. Die Funktion ist technisch als Infrastruktur notwendig, als eigenes Modul aber falsch verpackt. Die Nutzung von Benutzeraccount-Tokens ist **keine offizielle Discord-Schnittstelle**.

### 5.12 Cinema (Klasse E)

- **Zweck:** Ehemaliges Go-Live-Streaming über Cinema-Account, Sidecar und ffmpeg.
- **Implementierung:** `src/features/cinema/` existiert nicht mehr *(Codebeleg)*; `ensureCinemaAccountsRetired` in `accountsFeature.js`; Konto-Zweck `cinema` bleibt ohne Aufgaben sichtbar; keine Cinema-Routen mehr in `src/dashboard.js` gefunden.
- **Datenquelle:** keine.
- **Abhängigkeiten:** keine aktiven.
- **Discord-Schnittstellen:** entfernt.
- **Übergangsrisiken:** Altbestand in Account-Datenbank (Zweck `cinema`) und mögliche alte Konfigurationsfelder; keine neue Entwicklung.
- **Wiederverwendung:** keine.

### 5.13 Systemverwaltung (Klasse C)

- **Zweck:** Einstellungen, Updates, Autostart, Startmodus, Datenordner, Portable-Backup, Token-Status, Setup, Diagnose.
- **Implementierung:** `desktop/main.cjs` (2.955 Zeilen), `desktop/startup-mode.cjs`, `desktop/first-start-gate.cjs`, `desktop/portable-backup.cjs`, `desktop/credential-status.cjs`, `desktop/update-check.cjs`, `desktop/update-source.cjs`, `desktop/app-window.cjs`, `desktop/tray-mode.cjs`, `desktop/renderer/system-center.js`, `setup.html/js`.
- **Datenquelle:** `%APPDATA%\FALLEN HEAVEN Control Center` (runtime, credentials, secrets.bin, startup-settings.json, update-settings.json, window-state.json), Registry/Autostart, GitHub Releases.
- **Abhängigkeiten:** Electron `app`, `Tray`, `BrowserWindow`, `setLoginItemSettings`, Windows-Aufgabenplanung, Node.
- **Discord-Schnittstellen:** keine direkten (verwaltet Bot-Prozess).
- **Backend-Schnittstellen:** `GET /api/system/status`, `POST /api/system/start|stop|restart`; IPC `app:*`, `setup:*`, `security:secret-status`, `bot:control`, `bot:state`.
- **Renderer-Schnittstellen:** Systemansicht, Setup-Fenster (`setup.html`), Dialoge `portable-backup-dialog`.
- **Konfigurationsfelder:** Startmodus (`auto`/`manual`), Update-Einstellungen, Fenstergröße, Setup-Credentials.
- **Speicherorte:** `startup-settings.json`, `update-settings.json`, `window-state.json`, `secrets.bin`, `credentials/`.
- **Berechtigungen:** lokaler Benutzer; Control-Token zwischen Renderer und Bot.
- **Sicherheitsmechanismen:** Einzelinstanz-Sperre (`requestSingleInstanceLock`), Erstanlauf-Sperre, sandboxed Renderer (`contextIsolation`, `sandbox`, kein Node), Token nur im Hauptprozess.
- **Tests:** `tests/desktop/first-start-gate.test.js`, `service-state.test.js`, `supervisor-policy.test.js`, `supervisor-restart.test.js`, `tray-mode.test.js`, `window-bounds.test.js`, `tests/system-diagnostics.test.js`.
- **Bekannte Probleme:** verstreute Zuständigkeit zwischen Main-Prozess und Bot; zwei Update-Wege; viele IPC-Kanäle.
- **Electron-Abhängigkeit:** sehr hoch.
- **Modulabhängigkeiten:** alle Prozesse.
- **Übergangsrisiken:** Neubau der Desktop-Schicht muss Autostart, Einzelinstanz, Setup, Updates und Datenordner nachbilden.
- **Wiederverwendung:** Konzepte und Prüflogik (z. B. `startup-mode.cjs`, `first-start-gate.cjs`) teilweise.

### 5.14 Diagnose / Live-Diagnose (Klasse B)

- **Zweck:** CPU, Heap, Event-Loop, Ping, Index, Jobs, Fehlerspeicher, Scheduler; Diagnoseexport; Systemereignisse.
- **Implementierung:** `src/runtime/liveDiagnostics.js`, `desktop/renderer/live-diagnostics.js`, `desktop/main.cjs` (`app:get-live-diagnostics`, `app:diagnostics`, `app:export-diagnostics`).
- **Datenquelle:** Prozessmetriken, `/api/live/status`, `/api/guild/:guildId/system-events`, `diagnostic-history.json`.
- **Abhängigkeiten:** Bot-Health, Serverindex, Logs.
- **Discord-Schnittstellen:** keine.
- **Backend-Schnittstellen:** `GET /api/live/status`, `GET /api/guild/:guildId/system-events`.
- **Renderer-Schnittstellen:** Live-Diagnose-Ansicht, System-Diagnose im Electron-Main.
- **Konfigurationsfelder:** keine.
- **Speicherorte:** `diagnostic-history.json`, Logs.
- **Berechtigungen:** `requireAuth`, `requireGuildAccess`, lokaler Desktop-Zugriff.
- **Sicherheitsmechanismen:** geschwärzte Logauszüge (`readSanitizedLogTail`), keine Tokens in Exporten (Doku).
- **Tests:** `tests/system-diagnostics.test.js`.
- **Bekannte Probleme:** zwei Diagnose-Einstiege (F-13); Fehlerliste zeigt alte Fehler erneut (Doku).
- **Electron-Abhängigkeit:** hoch (Main-IPC).
- **Modulabhängigkeiten:** Health, Logs.
- **Übergangsrisiken:** Diagnose muss im getrennten Architekturmodell prozessübergreifend funktionieren.
- **Wiederverwendung:** mittel.

### 5.15 Backups (Klasse B)

- **Zweck:** Zwei Ebenen: (a) Serverstruktur-Backups (Kanäle, Rollen, Kategorien, Berechtigungen) als Snapshots; (b) Portable-Gesamtbackup (`.fhccbackup`) für Daten, Bilder, Embed-Entwürfe, Einstellungen und Zugangsdaten.
- **Implementierung:** `src/features/serverBackup.js` (759 Zeilen), `desktop/portable-backup.cjs` (547 Zeilen), `desktop/main.cjs` (`app:portable-backup-export|import`), Renderer `app.js` (Backup-Liste, Portable-Dialog).
- **Datenquelle:** Discord-Guild-Struktur, `data/server-backups/`, `runtime/data`, `runtime/backups`, `runtime/logs`, `credentials`, `secrets.bin`, Einstellungsdateien.
- **Abhängigkeiten:** Discord-Verwaltungsrechte, Lösch-/Schreibrechte im Datenordner, Bot-Stopp für Portable-Import.
- **Discord-Schnittstellen:** Offiziell (Bot) für Serverstruktur.
- **Backend-Schnittstellen:** `GET/POST /api/guild/:guildId/server-backups`; portable nur IPC.
- **Renderer-Schnittstellen:** `backup-restore-dialog`, `portable-backup-dialog`, Export/Import-Buttons.
- **Konfigurationsfelder:** 14 Felder in `serverBackup` (Zeitplan, Aufbewahrung, Schalter).
- **Speicherorte:** `data/server-backups/`, `runtime/backups/`, `data/backups/`; zusätzlich lokale Installations-Backups außerhalb des Repos (beobachtet: `FHCC-Backups`, nicht verändert).
- **Berechtigungen:** lokaler Benutzer; Discord-Rollenrechte für Server-Backup.
- **Sicherheitsmechanismen:** Portable-Format `FHCC-PORTABLE-1` mit scrypt (N=32768, r=8, p=1), verschlüsselter Stream, Pfad-/Symlink-Prüfung, Transaktionsersatz; Server-Backup mit Vorschau.
- **Tests:** `tests/testbuild-backup-086.test.js`, Smoke `portable-backup-smoke` (Doku).
- **Bekannte Probleme:** Portable-Import verlangt gestoppten Bot; Wiederherstellung im Betrieb nicht neu geprüft.
- **Electron-Abhängigkeit:** hoch (Portable), niedrig (Server-Backup).
- **Modulabhängigkeiten:** `serverContext`, `general`, alle Datenstores.
- **Übergangsrisiken:** Backup-Format und Verschlüsselung müssen abwärtskompatibel bleiben; bestehende Backups dürfen nie gelöscht werden.
- **Wiederverwendung:** hoch (Format und Prüflogik).

### 5.16 Wiederherstellung (Klasse B)

- **Zweck:** Vorschau und Wiederherstellung von Serverstruktur-Backups; transaktionaler Import des Portable-Backups.
- **Implementierung:** `src/features/serverBackup.js` (`previewServerStructureRestore`, `restoreServerStructureBackup`), `desktop/portable-backup.cjs` (`extractEncryptedBackup`, `replaceTargetsTransactional`), `desktop/main.cjs`.
- **Datenquelle:** Snapshot-JSON in `server-backups/`, `.fhccbackup`-Archiv, laufende Datenbanken.
- **Abhängigkeiten:** Bot-Stopp/Neustart, Discord-Rechte, Schreibrechte.
- **Discord-Schnittstellen:** Offiziell (Bot) für Serverstruktur.
- **Backend-Schnittstellen:** `POST .../server-backups/:backupId/preview-restore`, `POST .../:backupId/restore`.
- **Renderer-Schnittstellen:** `backup-restore-dialog`, Portable-Import-Dialog.
- **Konfigurationsfelder:** Optionen im Wiederherstellungsaufruf (`options`), keine eigenen Feature-Felder.
- **Speicherorte:** Ziel `runtime/data`, `runtime/backups`, `runtime/logs`, `credentials`, `secrets.bin`.
- **Berechtigungen:** lokaler Benutzer; Discord-Verwaltungsrechte.
- **Sicherheitsmechanismen:** Vorschau vor Ausführung, explizite Bestätigung, Transaktionsersatz mit Staging, Abbruch bei nicht vollständig gestopptem Bot.
- **Tests:** `tests/testbuild-backup-086.test.js`; kein vollständiger Restore-E2E-Test in dieser Runde gesehen.
- **Bekannte Probleme:** Restore-Pfad gilt als praktisch ungeprüft (Doku).
- **Electron-Abhängigkeit:** hoch.
- **Modulabhängigkeiten:** alle Stores, Bot-Lifecycle.
- **Übergangsrisiken:** Datenverlust bei falscher Reihenfolge; Migration muss transaktional bleiben.
- **Wiederverwendung:** Konzept und Prüfungen hoch.

### 5.17 Einstellungen (Klasse C)

- **Zweck:** Serverkonfiguration (531 Felder), Startmodus, Update-Einstellungen, Fensterzustand, Setup-Credentials, Benachrichtigungen.
- **Implementierung:** `src/defaultConfig.js` (3.707 Zeilen), `src/storage.js`, `src/runtime/atomicJsonStore.js`, `desktop/renderer/app.js` (Modulformulare), `desktop/main.cjs`.
- **Datenquelle:** `guild-configs.json` (atomar, mit Schutzdatei/Recovery), `startup-settings.json`, `update-settings.json`, `window-state.json`, `secrets.bin`.
- **Abhängigkeiten:** alle Module, Electron-Main.
- **Discord-Schnittstellen:** keine direkten.
- **Backend-Schnittstellen:** `GET/PUT /api/config/:guildId`, `POST /api/config/:guildId/reset`, `GET /api/configs`, `POST /api/configs/import`, `GET /api/dashboard/schema`.
- **Renderer-Schnittstellen:** Modulkonfiguration, Setup-Assistent (`setup.html/js`), Systemansicht.
- **Konfigurationsfelder:** 531 (521 fachlich + 10 advancedDiscord).
- **Speicherorte:** siehe Datenquelle; `%APPDATA%\FALLEN HEAVEN Control Center`.
- **Berechtigungen:** `requireAuth`, `requireGuildAccess`; Schreiben nur Desktop/Control-Token.
- **Sicherheitsmechanismen:** atomare Writes, Schutzmodus bei beschädigter Datei, bewusster Reset, Schema-Prüfung.
- **Tests:** `tests/config-boundary-audit.test.js`, `tests/test-isolation.test.js`, viele modulbezogene Tests.
- **Bekannte Probleme:** eine große Datei für alles; Schreibkonflikte möglich (Doku).
- **Electron-Abhängigkeit:** hoch (UI), Speicherung niedrig.
- **Modulabhängigkeiten:** alle.
- **Übergangsrisiken:** vollständige, verlustfreie Migration aller 531 Felder nötig.
- **Wiederverwendung:** Speicherlogik hoch.

### 5.18 Benachrichtigungen (Klasse C)

- **Zweck:** Toasts und Dialoge in der Oberfläche; Discord-Log-/Hinweismeldungen über Module; keine OS-Push-Benachrichtigungen gefunden.
- **Implementierung:** `desktop/renderer/app.js` (`toast`, `showAppConfirm`), `dialog-manager.js`, `dialog-system.css`, `index.html` (10 `<dialog>`-Elemente), `desktop/main.cjs` (`dialog.showMessageBox` im Setup).
- **Datenquelle:** Renderer-Ereignisse, API-Antworten.
- **Abhängigkeiten:** Renderer, teils `window.opener.fallenHeavenConfirm` für Popouts.
- **Discord-Schnittstellen:** Discord-Benachrichtigungen laufen über Module/Logging (offiziell).
- **Backend-Schnittstellen:** keine zentralen; Fehler kommen als HTTP/`{ok,error}`.
- **Renderer-Schnittstellen:** `toast(text, tone)`, `showAppConfirm(options)`.
- **Konfigurationsfelder:** keine.
- **Speicherorte:** keine.
- **Berechtigungen:** keine.
- **Sicherheitsmechanismen:** zentrale Bestätigung, kein `window.confirm/alert/prompt` (Qualitätsregel).
- **Tests:** `scripts/dialog-smoke.cjs` (Doku), UI-Contract-Smokes.
- **Bekannte Probleme:** mehrere historische Toast-/Dialog-Systeme; Vereinheitlichung dokumentiert.
- **Electron-Abhängigkeit:** hoch.
- **Modulabhängigkeiten:** alle Ansichten.
- **Übergangsrisiken:** neues Benachrichtigungssystem muss Bestätigungen und Fehlerkanäle vereinheitlichen.
- **Wiederverwendung:** Konzept, UI neu.

### 5.19 Ereignisverwaltung (Klasse B)

- **Zweck:** Erfassung und Auswertung von Discord-Ereignissen (Aktivität, Systemereignisse, Guild-Lebenszyklus, Logs).
- **Implementierung:** `src/features/activityBus.js`, `src/features/activityRace.js`, `src/features/logging.js`, `src/runtime/guildLifecycleHooks.js`, `src/runtime/discord-event-bridge.cjs`, `src/features/serverContext.js` (System-Scan/Backfill).
- **Datenquelle:** Gateway-Ereignisse, `activity-bus.sqlite3`, Serverindex, Systemereignis-Scan.
- **Abhängigkeiten:** Gateway-Intents, Serverindex, Module.
- **Discord-Schnittstellen:** Offiziell (Bot): Gateway, Audit-Log (soweit berechtigt).
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/system-events`, `GET .../activity-bus/shadow`.
- **Renderer-Schnittstellen:** Ereignislisten in Übersicht/Serververwaltung.
- **Konfigurationsfelder:** `general.commandLogChannelId`, Log-Kanäle, `memberManagement.indexRefreshMinutes` u. a.
- **Speicherorte:** `activity-bus.sqlite3`, Serverindex-SQLite, `system-event-scan.json`.
- **Berechtigungen:** Gateway-Intents; Admin-Rollen für Ansichten.
- **Sicherheitsmechanismen:** Schattenbetrieb, Dedupe, keine Rohinhalte in Exporten (Doku).
- **Tests:** `tests/activity-bus.test.js`, `tests/activity-completion-threads.test.js`, `tests/managed-log-channels.test.js`.
- **Bekannte Probleme:** verteilte Erfassung ohne zentrale Registry.
- **Electron-Abhängigkeit:** niedrig.
- **Modulabhängigkeiten:** `logging`, `activityRace`, `memberManagement`.
- **Übergangsrisiken:** Ereignis-Cursor/Checkpoints müssen erhalten bleiben, sonst Doppel- oder Fehlzählung.
- **Wiederverwendung:** hoch.

### 5.20 Protokolle (Klasse B)

- **Zweck:** Laufzeitprotokolle (Main-Prozess, Bot-Crash, Launcher), geschwärzte Diagnoseauszüge, Discord-Logkanäle, langsame Operationen.
- **Implementierung:** `desktop/main.cjs` (`app:logs`, `app:export-diagnostics`, `readSanitizedLogTail`), `src/runtime/quietLog.js`, `src/runtime/slowOperationLog.js`, `src/features/logging.js`, `src/features/verify/verifyTranscript*.js`.
- **Datenquelle:** `runtime/logs/main-process.log`, `runtime/logs/bot-crash.log`, Launcher-Logs, stdout/stderr des Bot-Prozesses, Discord-Logkanäle.
- **Abhängigkeiten:** Log-Verzeichnis, Rechte, Schwärzung.
- **Discord-Schnittstellen:** Offiziell (Bot) für Discord-Logs.
- **Backend-Schnittstellen:** `GET /api/guild/:guildId/system-events`, `GET /api/live/status`; Logs nur über IPC.
- **Renderer-Schnittstellen:** Systemansicht (Log-Anzeige, Ordner öffnen), Diagnoseexport.
- **Konfigurationsfelder:** Log-Kanäle je Modul.
- **Speicherorte:** `runtime/logs/`, Discord-Kanäle.
- **Berechtigungen:** lokaler Benutzer; Discord-Kanalrechte.
- **Sicherheitsmechanismen:** Schwärzung von Tokens/Secrets in Auszügen, getrennte Logs pro Prozess.
- **Tests:** `tests/runtime/slow-operation-log.test.js`, `tests/runtime/utils.test.js`.
- **Bekannte Probleme:** Logrotation/Rotation nicht geprüft; mehrere Logquellen.
- **Electron-Abhängigkeit:** hoch (Desktop-Logs).
- **Modulabhängigkeiten:** Logging, Verify.
- **Übergangsrisiken:** Protokolle können personenbezogene Daten enthalten und dürfen nicht ins öffentliche Repo.
- **Wiederverwendung:** mittel.

### 5.21 Berechtigungen (Klasse B)

- **Zweck:** Dashboard-Anmeldung (Discord-OAuth2), Guild-Bindung, Control-Token der Desktop-App, Discord-Intents/-Permissions, Teamrollen.
- **Implementierung:** `src/dashboard.js` (`requireAuth`, `requireGuildAccess`, JWT-HttpOnly-Cookie, OAuth-State-JWT), `src/index.js` (Helmet, Loopback-Bindung, Control-Token, `requireDesktopApp`), `src/runtime/singleGuild.js`, `src/features/halo/haloPermissions.js`, `desktop/main.cjs`.
- **Datenquelle:** Discord-OAuth-Profil, `DASHBOARD_SECRET`/JWT, `guild-configs.json` (Owner-/Teamrollen), Discord-Intents.
- **Abhängigkeiten:** Discord-Anwendung (OAuth-Redirect `http://127.0.0.1:3000/api/auth/discord/callback`), Windows-Benutzer.
- **Discord-Schnittstellen:** Offiziell: OAuth2, Gateway-Intents (`Guilds`, `GuildMembers`, `GuildMessages`, `MessageContent`, `GuildMessageReactions`, `GuildVoiceStates`, `GuildPresences`, `GuildModeration`, `DirectMessages`, `AutoModeration*`), REST-Permissions (u. a. `ViewChannel`, `ReadMessageHistory`, `ManageChannels`, `ManageRoles`, `ManageGuild`, `BanMembers`, `ModerateMembers`; `Administrator` 23 Fundstellen).
- **Backend-Schnittstellen:** 161 von 168 Routen mit `requireAuth`; öffentlich: `/api/auth/status`, `/api/auth/discord/login`, `/api/auth/discord/callback`, `/api/auth/native/start|status|consume`, `/api/ping`.
- **Renderer-Schnittstellen:** Login-Status, `apiRequest` mit Sitzung, Popout-Bestätigung.
- **Konfigurationsfelder:** `general.ownerUserIds`, `general.staffRoleIds`, Admin-/Moderatorrollen in Modulen, Halo-Berechtigungen.
- **Speicherorte:** Sitzung im HttpOnly-Cookie (JWT), `secrets.bin`/DPAPI für Zugangsdaten.
- **Berechtigungen:** fein granuliert nur teilweise; viele Aktionen setzen Admin-/Teamrollen oder Discord-Rechte voraus; `Administrator` wird an 23 Stellen referenziert (Prüfung/Anforderung).
- **Sicherheitsmechanismen:** HttpOnly/SameSite-Cookie, OAuth-State, Loopback-Bindung `127.0.0.1`, Control-Token, CSP bei Helmet deaktiviert (deshalb keine CSP; Risiko).
- **Tests:** `tests/verify-v5-route-auth.test.js`, `tests/request-guard.test.js`, `tests/account-security.test.js`.
- **Bekannte Probleme:** breite Routenfläche; Berechtigungen teils als Kommaliste (F-09); CSP deaktiviert; Control-Token-Handhabung prüfen.
- **Electron-Abhängigkeit:** mittel (Control-Token/Preload).
- **Modulabhängigkeiten:** alle Routen.
- **Übergangsrisiken:** Sicherheitsmodell muss im neuen Client/Engine getrennt neu aufgebaut werden (lokale API mit Capability-Token).
- **Wiederverwendung:** Konzepte (Loopback, JWT-Cookie, Guild-Bindung, Rollenprüfung).

### 5.22 Installer (Klasse C)

- **Zweck:** Windows-NSIS-Installer (x64), Installation pro Benutzer, Desktop-/Startmenü-Verknüpfung, Update über bestehende Installation.
- **Implementierung:** `package.json` (`build`-Block, electron-builder 26.15.7), `scripts/generate-update-manifest.cjs`, Release-Skripte; beobachtetes Artefakt `dist/FHCC-Setup-4.2.1-test.7-x64.exe` (176.626.634 Bytes) und `win-unpacked/`.
- **Datenquelle:** `app.asar` (94.362.940 Bytes in der Installation), `app.asar.unpacked` (better-sqlite3), Electron-Laufzeit.
- **Abhängigkeiten:** Node 24, electron-builder, Windows NSIS, Code-Signierung nicht erkennbar.
- **Discord-Schnittstellen:** keine.
- **Backend-Schnittstellen:** keine.
- **Renderer-Schnittstellen:** keine.
- **Konfigurationsfelder:** `appId: de.fallenheaven.discordbot`, `productName: FHCC`, `executableName: FHCC`, `oneClick: false`, `allowToChangeInstallationDirectory: false`, `deleteAppDataOnUninstall: false`, `asar: true`, `npmRebuild: false`, `asarUnpack: better-sqlite3`.
- **Speicherorte:** Installation `%LOCALAPPDATA%\Programs\FHCC`; Daten in `%APPDATA%\FALLEN HEAVEN Control Center`; Backups in `%APPDATA%\FALLEN HEAVEN Control Center\runtime` bzw. `data/backups`.
- **Berechtigungen:** Benutzer-Installation, keine Adminrechte erkennbar.
- **Sicherheitsmechanismen:** ASAR-Paket-Audit blockiert Builds mit Laufzeitdaten; Update-Prüfsumme; kein Auto-Publish ohne Gate.
- **Tests:** `scripts/package-artifact-audit.cjs`, `packaged-bot-runtime-smoke.cjs`, `release-gate.cjs` (Doku).
- **Bekannte Probleme:** laufende Instanz sperrt Dateien (Installer endet ohne Meldung, Doku); kein Fortschrittsfenster im stillen Modus; kein Installer für andere Technologien vorhanden (Phase 02 prüft).
- **Electron-Abhängigkeit:** sehr hoch.
- **Modulabhängigkeiten:** gesamte App.
- **Übergangsrisiken:** neuer Installer/Updater muss Datenordner und Autostart übernehmen.
- **Wiederverwendung:** Konfigurationswissen, Update-Manifest-Logik.

### 5.23 Updates (Klasse B)

- **Zweck:** App-Update über GitHub-Release-Kanal (Version, Größe, SHA-512) sowie Bot-Update-Hinweise im Discord.
- **Implementierung:** `desktop/update-check.cjs`, `desktop/update-source.cjs`, `desktop/main.cjs` (`app:check-update`, `app:install-update`, `app:update-*`), `src/features/botUpdates.js`.
- **Datenquelle:** GitHub API/Releases `fallenangelsys/fhcc-releases`, `latest.yml`, `latest.yml`-SHA-512, `update-settings.json`, `bot-changelog.json`.
- **Abhängigkeiten:** GitHub-Erreichbarkeit, optionaler Release-Token (DPAPI), Installer.
- **Discord-Schnittstellen:** Bot-Updates über offiziellen Bot (REST).
- **Backend-Schnittstellen:** keine HTTP-Routen für App-Update; IPC `app:check-update|install-update|update-settings*|update-source*|update-token*|update-channel-test`.
- **Renderer-Schnittstellen:** Systemansicht, Update-Bestätigungsdialog.
- **Konfigurationsfelder:** Update-Kanal/Quelle/Token in `update-settings.json`; `botUpdates.enabled`, `channelId`, Button-Labels.
- **Speicherorte:** `update-settings.json`, `last-update.log`, Installer-Downloadordner.
- **Berechtigungen:** lokaler Benutzer; Release-Token DPAPI-geschützt.
- **Sicherheitsmechanismen:** Manifest ist Integritätsquelle (SHA-512 + Größe), Installer ohne passenden Hash wird verworfen; stiller Installer; Token verlässt Electron-Brücke nie (Doku).
- **Tests:** `tests/auto-update-smoke`/`github-release-update-smoke` (Skripte, Doku).
- **Bekannte Probleme:** zwei Update-Wege (App und Bot-Panel); App-Update nicht live getestet (Doku).
- **Electron-Abhängigkeit:** hoch (App-Update).
- **Modulabhängigkeiten:** Installer, GitHub-Releases.
- **Übergangsrisiken:** neuer Updater muss signierte/prüfsummengeschützte Pakete und Rollback beherrschen.
- **Wiederverwendung:** Manifest-/Prüf-Logik hoch.

### 5.24 Hintergrunddienste (Klasse B)

- **Zweck:** Bot-Prozess-Überwachung, Health-Heartbeat, Port-Reservierung, Wiederanlauf, Watchdog, zeitgesteuerte Modulaufgaben, Ollama.
- **Implementierung:** `desktop/process-supervisor.cjs` (43 KB, Health-Auswertung, Kandidatenports, Backoff, Restart-Budget, Log-Schwärzung), `desktop/main.cjs` (Start/Stop `bot:control`), `src/runtime/launcher.cjs`, `src/index.js`, `setInterval` in über 20 Dateien (u. a. `activityRace`, `birthdays`, `botUpdates`, `counting`, `forumCleaner`, `haloDiscord`, `heavenEconomy`, `imageModerationService`, `inactiveReminder`, `levels`, `memberManagement`, `memberVerify`, `serverBackup`, `serverContext`, `boostRoles`, `customRichPresence`, `activityBus`), Watchdog unter `scripts/windows-server/` und `%LOCALAPPDATA%\FHCC-Server` (watchdog.log, watchdog-boot-grace.txt beobachtet).
- **Datenquelle:** Health-Endpunkt `/api/app/health`, `bot.lock`, Prozessstatus, Windows-Aufgabenplanung, Timer.
- **Abhängigkeiten:** Node-Runtime, Electron-Main, Ollama, Windows-Dienste.
- **Discord-Schnittstellen:** Bot-Gateway (offiziell).
- **Backend-Schnittstellen:** `POST /api/system/start|stop|restart`, `GET /api/live/status`.
- **Renderer-Schnittstellen:** Systemstatus, Bot-Steuerung.
- **Konfigurationsfelder:** `general.autoBackupMinutes`, Sync-Intervalle (`advancedDiscord.*`), `memberManagement.indexRefreshMinutes`.
- **Speicherorte:** `bot.lock`, Logs, `inactive-reminders.sqlite3`, `activity-bus.sqlite3`.
- **Berechtigungen:** lokaler Prozessbenutzer; Watchdog-Aufgabe.
- **Sicherheitsmechanismen:** Einzelinstanz, Erstanlauf-Sperre, Restart-Budget, Log-Schwärzung, kein zweiter Bot bei belegtem Port (Doku).
- **Tests:** `tests/desktop/supervisor-policy.test.js`, `supervisor-restart.test.js`, `module-background-cancellation.test.js`, Smoke `watchdog-soak-stress` (Doku).
- **Bekannte Probleme:** verteilte Timer ohne zentrale Registry; 24/7-Verhalten nicht in dieser Runde gemessen; Start-Rate-Limits.
- **Electron-Abhängigkeit:** mittel (Supervisor im Main-Prozess).
- **Modulabhängigkeiten:** fast alle Module.
- **Übergangsrisiken:** Neue Architektur muss Bot ohne UI starten/halten und Doppelstart verhindern; Timer-Lifecycle muss zentralisiert werden.
- **Wiederverwendung:** Supervisor-/Lock-Logik teilweise.

## 6. Discord-Schnittstellen: offiziell vs. nicht unterstützt

| Schnittstelle | Art | Verwendung | Bewertung |
| --- | --- | --- | --- |
| Gateway (discord.js 14.27.0) | **Offiziell** | Bot-Events aller Module | unterstützt |
| REST mit Bot-Token | **Offiziell** | Nachrichten, Rollen, Kanäle, Embeds, Moderation | unterstützt |
| OAuth2 Authorization Code | **Offiziell** | Dashboard-Login im Systembrowser | unterstützt |
| Discord RPC (`discord-rpc`) | **Offiziell** | Custom Rich Presence | unterstützt |
| REST mit Benutzeraccount-Token | **Nicht offiziell** | `advancedDiscord`: Boost-Abos, Powerups, Insights, Analytics, Invites, `members/supplemental`; Account-Verwaltung; Dekorationspräsenz | nicht für Bots vorgesehen; ToS-/Sperrrisiko; **keine Neuentwicklung** |
| Cinema-Sidecar (Benutzeraccount) | **Entfernt** | Go-Live-Streaming | entfernt, keine Neuentwicklung |
| Steam-API | Externer Dienst (kein Discord) | Steam Workshop | Drittanbieter |
| Ollama `127.0.0.1:11434` | Lokaler Dienst (kein Discord) | Halo, Bildmoderation | lokal |

## 7. Klassifizierungsübersicht und Übergangsrisiken

| Klasse | Fachmodule | Nicht-Modul-Bereiche |
| --- | --- | --- |
| A (unverändert) | tickets, logging, forumCleaner, voiceChatCleaner, autoRole, roleSaver, botUpdates | – |
| B (verbessern) | 19 Module: accountGuard, activityRace, antiraid, birthdays, botProfile, counting, general, heavenEconomy, imageModeration, inactiveReminder, instantBanWords, levels, memberManagement, memberVerify, moderation, serverBackup, serverTagTracker, tempVoice, welcomeFarewell | Serververwaltung, Halo, Halo-Testlabor, Halo-Wissensquellen, Embed Studio, Account-Verwaltung, Diagnose, Backups, Wiederherstellung, Ereignisverwaltung, Protokolle, Berechtigungen, Updates, Hintergrunddienste, Ticket-/Log-Bereiche |
| C (neu entwickeln) | boostRoles (Rollen-/Quellenlogik neu ordnen) | Dashboard, Hauptnavigation, Systemverwaltung, Einstellungen, Benachrichtigungen, Installer |
| D (ersetzen) | advancedDiscord (Infrastruktur) | – |
| E (veraltet) | – | Cinema (entfernt) |
| F (Owner-Entscheidung) | customRichPresence, autoresponder, steamWorkshop, emojiManager, publicCallVote, roleSwap | Website Studio |

**Wichtigste Übergangsrisiken (Querschnitt):**

1. **Datenverlust:** 531 Konfigurationsfelder, 9 SQLite-Datenbanken, zahlreiche JSON-Stores, Verify-Journale/Transkripte, Economy-Guthaben und Boost-Ledger müssen verlustfrei und idempotent übernommen werden.
2. **Sicherheit:** Benutzeraccount-Tokens (inoffiziell) und DPAPI-Bindung; kein Token darf in neuen Client oder Logs gelangen.
3. **Fachlogik:** Verify V5, Economy-Idempotenz, Boost-Staffeln und Rollenprüfung dürfen sich nicht ändern.
4. **Betrieb:** 24/7-Betrieb, Einzelinstanz, Erstanlauf-Sperre, Watchdog und Autostart müssen erhalten bleiben; UI und Bot müssen getrennt startbar sein.
5. **Format:** Backup-/Portable-Format und Update-Manifest müssen abwärtskompatibel bleiben.
6. **Recht:** Die inoffizielle Discord-Nutzung ist eine Owner-Entscheidung mit rechtlichem Risiko.

