# FHCC 5.0 – Technische Schulden (Bestand 4.2.1-test.7)

Stand: 18.12.2026 · Lesende Bestandsaufnahme · Keine Korrektur am Altprojekt.
Schweregrade: **kritisch** (akute Gefahr), **hoch** (blockiert Wartung/Qualität),
**mittel** (spürbarer Mehraufwand/Risiko), **niedrig** (Ordnung). Die Liste ist
nicht abschließend; sie enthält nur belegte Befunde aus Quellcode oder
dokumentierten Berichten (Quelle jeweils angegeben).

| ID | Schuld | Schwere | Beleg |
| --- | --- | --- | --- |
| TD-01 | **Monolithischer Bot-Prozess:** Gateway, Express-Dashboard (168 Routen), Module und SQLite-Zugriffe in einem Node-Prozess | hoch | `src/index.js` 6.099 Zeilen, `src/dashboard.js` 3.037 Zeilen |
| TD-02 | **Übergroße Einzeldateien** | hoch | `ui-desktop.css` 16.740, `app.js` 9.763, `ui-base.css` 8.011, `memberVerify.js` 7.358, `boostRoles.js` 4.622, `web-editor.js` 4.027, `server-management.js` 3.309, `haloService.js` 3.500 |
| TD-03 | **Drei konkurrierende Boost-Wahrheiten:** `premiumSince`/Systemrolle, Boost-Nachrichtenindex, Abo-Baseline | hoch | `boostRoles.js`, `boostSystemIndex.js`, `advancedDiscordService.js`; F-05 |
| TD-04 | **Advanced Discord als Modul verpackt:** Infrastruktur (REST, Cache, Capabilities, Router) hängt an einer Modulkonfiguration und eigenem Panel | hoch | `src/defaultConfig.js` (`advancedDiscord`, `system: true`), `advanced-discord-panel.js`; F-04 |
| TD-05 | **Inoffizielle Discord-Nutzung:** Benutzeraccount-Tokens für Boosts, Insights, Analytics, Invites, `members/supplemental` | hoch | `src/features/advancedDiscord/`, `src/features/accounts/` |
| TD-06 | **Electron-Kopplung des Renderers:** 52 Preload-Kanäle, 57 IPC-Handler; Update, Setup, Accounts, Fenster, API-Weiterleitung nur über Electron | mittel | `desktop/main.cjs`, `desktop/preload.cjs` |
| TD-07 | **Natives SQLite (better-sqlite3 13.0.2):** ABI-Bindung an Node/Electron, `npmRebuild: false`, `asarUnpack` | mittel | `package.json` |
| TD-08 | **Windows-Benutzerbindung:** Daten unter `%APPDATA%`, Credentials DPAPI CurrentUser | mittel | `src/shared/paths.js`, `desktop/portable-backup.cjs`, `accounts/dpapi.js` |
| TD-09 | **CSS-Altbestand:** `ui-desktop.css` + `ui-base.css` > 24.000 Zeilen, viele feste Farbwerte, Architekturwächter erlaubt nur Schrumpfen | mittel | `desktop/renderer/*.css`, `AGENTS.md` §4 |
| TD-10 | **Renderer-Zustand nach Fehlern veraltet:** alte Daten bleiben ohne Veraltet-Kennzeichnung sichtbar | mittel | `account-management.js` (Doku: `ARCHITEKTUR-AUDIT.md` §5.4) |
| TD-11 | **Uneinheitliches Fehlerformat:** `{ok,error}` (IPC), HTTP-Status, Exceptions | mittel | `desktop/main.cjs`, `src/dashboard.js` (Doku) |
| TD-12 | **Verteilte Hintergrund-Timer:** `setInterval` in über 20 Dateien, keine zentrale Registry, kein gemeinsamer Lifecycle | mittel | Suche in `src/` |
| TD-13 | **Doppelte Testpflege:** 96 Vitest-Dateien plus zahlreiche Smoke-Skripte; 23 Release-Checks; Überlappungen | niedrig | `tests/`, `scripts/mandatory-checks.json` |
| TD-14 | **Deaktivierte CSP:** `helmet({ contentSecurityPolicy: false })`; breite Routenfläche (168) | mittel | `src/index.js:4260` |
| TD-15 | **Berechtigungen teils als Kommalisten** (F-09); `Administrator` an 23 Stellen referenziert | mittel | Fehlerliste F-09, Quellcode-Suche |
| TD-16 | **Zwei Update-Wege:** App-Update (Electron) und Bot-Update-Hinweise (Discord) | niedrig | `desktop/update-check.cjs`, `src/features/botUpdates.js` |
| TD-17 | **Zwei Diagnose-Einstiege:** System und Live-Diagnose (F-13) | niedrig | `desktop/renderer/index.html`, `app.js` |
| TD-18 | **Zwei Changelog-Dateien:** `bot-changelog.json` (Wurzel) und `src/features/bot-changelog.json` | niedrig | Dateisystem; `.gitignore`-Kommentar |
| TD-19 | **Eigene Modul-Panels umgehen das Designsystem:** Halo, Bildmoderation, Advanced Discord, Activity-Race-Studio, Counting, Levels, Inaktivität, TempVoice, Verify | mittel | `desktop/renderer/*` |
| TD-20 | **Root-Debugreste und Altdateien:** `a3-*`, `audit3*.cjs`, `build-*.log`, `v-a3-*` u. a. | niedrig | Dateisystem (Doku: `ARCHITEKTUR-AUDIT.md` §6) |
| TD-21 | **Datenmigration ohne Schema-Versionierung im Überblick:** neun SQLite-Dateien und viele JSON-Stores mit unterschiedlichen Adaptern | mittel | `src/runtime/sqliteAdapter.js`, Store-Dateien |
| TD-22 | **Testkatalog/Changelog-Pflege:** 288 unverfolgte und 123 geänderte Dateien im Arbeitsstand, 64 Commits vor `origin/main` | mittel | `git status`, `git rev-list` (nur Beobachtung) |

## 1. Erläuterung der wichtigsten Befunde

### 1.1 Monolith und Kopplung (TD-01, TD-06, TD-12)

`src/index.js` startet Gateway, HTTP-Server, alle Module, Halo und Timer im selben
Prozess. Ein blockierender SQLite-Aufruf oder eine langsame Halo-Antwort kann
Dashboard, Gateway-Verarbeitung und Module zugleich verzögern *(Doku-Hypothese,
nicht gemessen)*. Der Renderer ist vollständig von Electron-IPC abhängig; jede
Technologie ohne Electron braucht eine neue Brücke und ein neues Prozessmodell.
Die Timer sind über die Module verstreut; beim Neubau muss es eine zentrale
Registry mit sauberem Start/Stop/Lifecycle geben.

### 1.2 Boost-Daten (TD-03)

Drei Quellen werden getrennt interpretiert:

1. `boostRoles.js`: `premiumSince`, System-Boosterrolle, Boost-Zähler.
2. `boostSystemIndex.js`: Boost-Systemnachrichten aus dem Serverindex.
3. `advancedDiscordService.js` / `boostSource.js`: Abo-Liste und Baseline aus
   `advanced_boost_*` (Server-Account, inoffiziell).

Das Protokoll meldete „Unmögliche Boost-Verteilung (65 persönlich / 64 Discord)“
(Doku). Notwendig ist **eine** verbindliche Quelle pro Kennzahl mit
dokumentiertem Fallback („Nicht verfügbar“ statt Schätzung).

### 1.3 Sicherheit und Recht (TD-05, TD-14, TD-15)

- Benutzeraccount-Tokens gegen Discord-REST sind keine für Bots vorgesehenen
  Schnittstellen. Risiken: Kontosperre, ToS-Verstoß, Haftung. FHCC 5.0 entwickelt
  keine neuen inoffiziellen Verfahren; bestehende Funktionen bleiben bis zur
  Owner-Entscheidung erhalten.
- CSP ist in Helmet deaktiviert; die lokale API hat 168 Routen. Ein neuer Client
  sollte eine eng definierte lokale API mit Capability-Token, CSP und restriktiven
  CORS-Regeln erhalten.
- Berechtigungen liegen teils als Kommalisten in Konfigurationsfeldern; die
  Prüfung ist nicht überall zentral. `Administrator` wird an 23 Stellen
  referenziert.

### 1.4 Daten und Migration (TD-07, TD-08, TD-21)

Neun SQLite-Dateien (u. a. Serverindex, Accounts, Advanced Discord, Halo,
Bildmoderation, Inaktivität, Activity-Bus, Voice-Log, Message-Archive) und viele
JSON-Stores (u. a. `guild-configs.json` mit 531 Feldern, `heaven-economy.json`,
`boost-role-ledger.json`, `member-verify.json`, `verify-transcripts.json`,
`verify-v5-designs.json`, `web-editor.json`) sind verlustfrei zu übernehmen.
`better-sqlite3` ist nativ und an die Node-ABI gebunden; außerhalb von Electron
muss die Kompatibilität (Node-Version, Prebuild, ABI) ausdrücklich geprüft werden.
DPAPI CurrentUser bindet Credentials an Windows-Benutzer und Rechner.

### 1.5 Wartbarkeit (TD-02, TD-09, TD-19, TD-20)

Die größten Dateien überschreiten 7.000–16.000 Zeilen. Das Designsystem ist in
mehrere Stylesheets aufgeteilt, `ui-base.css` führt Altbestand. Mehrere Module
bringen eigene Panels und eigenes CSS mit. Root-Debugreste liegen im
Projektordner. Für FHCC 5.0 ist eine modulare Struktur mit einer Komponenten-
bibliothek, einem Token-System und klaren Modulgrenzen vorgesehen.

## 2. Empfohlene Reihenfolge für Phase 03+ (Vorschlag, keine Freigabe)

1. **Sicherheit zuerst:** Bedrohungsmodell für lokale API, Control-Token,
   CSP, Credential-Speicherung, Umgang mit Benutzeraccount-Tokens.
2. **Datenvertrag:** Schema für alle 9 SQLite-Dateien und JSON-Stores,
   Import/Export, Idempotenz, Backup/Restore, Migrationsnachweis mit Kopien.
3. **Eine Quelle pro Kennzahl:** Boosts, XP/Aktivität, Mitgliederstatistik,
   Konfiguration.
4. **Prozessgrenzen:** Desktop-Client, FHCC Engine (Bot), Halo AI, Data Layer,
   Security Layer; Bot ohne UI startbar und einzeln aktualisierbar.
5. **Modulweise Neugestaltung:** beginnend mit Verify V5 (höchste Sensibilität),
   Booster-Rollen, Economy/VIP, Mitgliederverwaltung; dann die übrigen Module.
6. **Teststrategie:** Fachkerntests unverändert übernehmen; UI-/Electron-Tests
   technologieneutral neu aufbauen; keine Abschwächung.

## 3. Nicht in dieser Runde geprüft

- Laufzeitverhalten (Speicher, CPU, Stürze) des Altprojekts.
- Ob alle dokumentierten Fehler (FEHLERLISTE) im aktuellen Stand noch bestehen.
- Inhalt der produktiven Datenbanken (bewusst nicht gelesen).
- Ob der Installer 4.2.1-test.7 exakt dem lokalen Arbeitsstand entspricht.
