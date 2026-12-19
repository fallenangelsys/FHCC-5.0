# FHCC 5.0 – Data Layer (SQLite, Konfiguration, Protokolle)

Stand: Phase 03. Die Datenhaltung bleibt **SQLite** (Owner-Entscheidung); die
bestehende SQLite-Lösung (`better-sqlite3`, synchron, nativ) wird nicht
gewechselt, weil sie außerhalb von Electron unter Node.js 24 einwandfrei
funktioniert und keine Electron-Abhängigkeit besitzt.

## 1. Bestandsaufnahme nativer Node.js-Abhängigkeiten

| Aspekt | Befund Phase 03 |
| --- | --- |
| Laufzeit | Node.js `v24.22.1`, Windows x64; kein Electron im Prozessbaum der Engine |
| SQLite-Bindung | `better-sqlite3 13.0.2` (natives Modul, Prebuild für Node-ABI 137/Node 24 vorhanden und geladen) |
| Electron-Abhängigkeiten | keine; `better-sqlite3` wird direkt über Node geladen (`apps/engine/src/sqlite-check.ts`) |
| Node-ABI | Prebuild passt zu Node 24; ein späterer Node-Wechsel erfordert `npm rebuild better-sqlite3` bzw. erneute Installation (CI: `npm ci`) |
| Worker-/Prozess-Threads | `better-sqlite3` ist synchron; lange Abfragen gehören in der späteren Engine in Worker-Threads oder in kleine, begrenzte Transaktionen. Keine Worker-Threads in Phase 03 nötig |
| Verschlüsselte Zugangsdaten | nicht in SQLite; Credential-Konzept nutzt DPAPI ([CREDENTIALS.md](CREDENTIALS.md)) |
| Dateisystem | Datenverzeichnis `%LOCALAPPDATA%/FHCC-5.0/dev` (isoliert), Schreibzugriffe atomar (Temp + `fsync` + `rename`), Dateirechte `0600` |
| Windows DPAPI | nur im Rust-Client (`dpapi.rs`) für spätere Credential-Ablage; nicht in der Test-Engine aktiv |
| Halo/Ollama | unverändert; keine Einbindung in Phase 03 |

**Ergebnis:** Die bisherige SQLite-Bibliothek kann unverändert außerhalb von
Electron in einem eigenen Node-Prozess verwendet werden. Es gibt keinen
technischen Grund für einen Wechsel.

## 2. Praktische SQLite-Kompatibilitätsprüfung

Skript: `apps/engine/src/sqlite-check.ts` (`npm run phase03:sqlite`), Bericht:
`reports/phase-03/sqlite-compat.json` (alle 8 Prüfungen `passed`, erzeugt am
18.12.2026 mit Node.js v24.22.1, `better-sqlite3 13.0.2`, `electronUsed:
false`). Alle Datenbanken entstehen als isolierte synthetische Testdateien im
temporären Verzeichnis und werden danach gelöscht; **keine produktive
Datenbank wurde geöffnet oder verändert**.

| Prüfung | Inhalt | Ergebnis |
| --- | --- | --- |
| `open-read-write` | Datenbank öffnen, Tabelle anlegen, Datensätze schreiben und lesen (WAL-Journal) | bestanden (15,4 ms) |
| `transaction-commit` | Transaktion mit mehreren Einfügungen festschreiben, Sichtbarkeit prüfen | bestanden (7,4 ms) |
| `transaction-rollback` | Transaktion abbrechen, keine Teiländerung sichtbar | bestanden (2,7 ms) |
| `integrity-check` | `PRAGMA integrity_check` liefert `ok` | bestanden (4,0 ms) |
| `backup` | Online-Backup über `db.backup(...)`, Sicherung schreibgeschützt öffnen und Zähler prüfen | bestanden (13,4 ms) |
| `restore` | Sicherung in neue Datei kopieren, Integrität und Daten prüfen | bestanden (4,6 ms) |
| `locked-database` | zweiter Schreiber mit kurzem Timeout erhält `SQLITE_BUSY` (kein Datenverlust/Absturz) | bestanden (173,8 ms) |
| `corrupted-database` | absichtlich beschädigte Datei wird mit Fehler abgewiesen, nicht als gültig behandelt | bestanden (1,1 ms) |

Grenzen: Die Prüfung nutzt eine kleine synthetische Tabelle, keine produktiven
Datenmengen, keine Langzeitlast und keine parallele Multi-Process-Schreiblast
über längere Zeit. WAL-/Backup-Verhalten für die spätere produktive Datenbank
wird in der Migrations-/Engine-Phase erneut mit realistischen Datenmengen
geprüft ([MIGRATION-PLAN.md](MIGRATION-PLAN.md)).

## 3. Konfigurationsspeicherung

`ConfigStore` (`packages/configuration/src/node.ts`) speichert
`<data-dir>/config.json` mit Schema-Version 1. Einzelheiten:
[CONFIGURATION.md](CONFIGURATION.md). Kurz:

- Atomar: temporäre Datei im selben Verzeichnis (`wx`, `0600`), `fsync`,
  `rename`; bei Fehler wird die Temp-Datei entfernt, die alte Datei bleibt
  intakt.
- Vor jedem Überschreiben wird der vorherige Stand als `config.json.bak`
  gesichert; `recoverFromBackup()` prüft die Sicherung vor der
  Wiederherstellung.
- Beschädigte oder nicht unterstützte Dateien werden **nie** überschrieben;
  sie liefern `corrupt`/`unsupported_version` und werden in der Oberfläche
  klar gemeldet.
- Optimistische Nebenläufigkeit über `revision` + `expectedRevision`
  (Konflikt → 409 `CONFIG_CONFLICT`).

## 4. Verbindungsdatei und Protokolle

- `engine.json` (Verbindungsdaten der Engine): atomar geschrieben, nicht
  gecacht, vom Rust-Client vor jedem Request validiert; Entfernung nur durch
  die eigene Instanz beim kontrollierten Beenden
  ([IPC-API-CONTRACTS.md](IPC-API-CONTRACTS.md)).
- `logs/engine.log` (JSONL): rotierend (Standard 256 KiB je Datei, 3 Dateien),
  Zeitstempel UTC, Quelle, Korrelations-ID (= Request-ID), redigierte Daten.
  Keine Tokens, keine Request-Körper, keine Zugangsdaten.
- `window-state.json` (UI-Datenverzeichnis): Schema-Version 1, atomar,
  normalisiert ([DESKTOP-CLIENT.md](DESKTOP-CLIENT.md)).
- UI-Logs: In Phase 03 schreibt die Oberfläche keine eigene Logdatei; Fehler
  erscheinen in der Oberfläche und in der Engine-Diagnose. Ein UI-seitiger
  rotierender Logger ist für Phase 04/05 vorgesehen.

## 5. Spätere fachliche Datenhaltung (nicht Phase 03)

Die spätere Engine wird die fachlichen Daten in SQLite speichern:
Konfiguration/Bot-Einstellungen, Economy-Bestände mit idempotenten Buchungen,
Booster-Historie und Abonnements, Verify-Fälle und Abschluss-Journale,
Rollen-/Mitgliederzuordnungen, Embed- und Website-Entwürfe, Audit-/Aufgaben-
protokolle. Verbindliche Vorgaben für die Umsetzung:

1. **Schema-Versionierung:** `PRAGMA user_version` oder eine
   `schema_migrations`-Tabelle; jede Migration ist fortlaufend nummeriert,
   transaktional und rückwärts dokumentiert.
2. **Backup vor Migration:** vollständiges Backup (Online-Backup-API) plus
   Integritätsprüfung, bevor eine Migration schreibt; Backup bleibt bis nach
   erfolgreicher Verifikation erhalten.
3. **Atomare Schreibvorgänge:** fachliche Änderungen und zugehörige
   Idempotenz-/Journal-Einträge in derselben Transaktion.
4. **Idempotenz:** Economy-Gutschriften, Verify-Abschlüsse und
   Booster-Abgleiche erhalten eindeutige Schlüssel (z. B. Discord-Event-ID,
   Fall-ID), damit Wiederholungen nicht doppelt wirken.
5. **Keine produktive Migration in Phase 03.** Details und Rückrollplan in
   [MIGRATION-PLAN.md](MIGRATION-PLAN.md).

## 6. Datenverzeichnisse und Trennung

| Zweck | Ort (Phase 03) | Enthält |
| --- | --- | --- |
| Test-Engine-Daten | vom Harness/Tester gewähltes isoliertes Temp-Verzeichnis (`--data-dir`), Standard `%LOCALAPPDATA%/FHCC-5.0/dev` | `engine.json`, `config.json`, `.bak`, `logs/` |
| UI-Daten | `FHCC5_UI_DATA_DIR` oder App-Konfigurationsverzeichnis | `window-state.json` |
| Produktive FHCC-4.2-Daten | bestehender Ort der Altinstallation | **in Phase 03 nicht gelesen/geändert** (nur lesende Untersuchung der Credential-Lösung im Altprojekt durch den Owner/Plan, siehe CREDENTIALS.md) |

Die Test-Engine verwendet niemals den Standardpfad der produktiven
Altinstallation und öffnet keine Alt-Datenbank.
