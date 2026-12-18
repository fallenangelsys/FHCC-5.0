# FHCC 5.0 – Migrationsrisiken

Stand: 18.12.2026 · Grundlage: Bestandsanalyse, Architektur IST, technische
Schulden (TD-01…TD-22) und Messungen der Prototypen. Eintritt =
Wahrscheinlichkeit (niedrig/mittel/hoch), Auswirkung = Schwere
(niedrig/mittel/hoch/kritisch).

## 1. Risikoregister

| ID | Risiko | Eintritt | Auswirkung | Frühwarnung | Gegenmaßnahme | Phase |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | **Funktionslücke:** Eine der 33 Module oder eine Sicherheitskorrektur wird beim Neubau vergessen oder verändert | mittel | kritisch | Abgleich gegen Funktionsmatrix (531 Felder) und Abnahmekatalog | Funktionsmatrix als Prüfliste; je Modul Owner-Abnahme; Regressionstests vor Umbau | 03–06, 12 |
| R-02 | **Datenverlust oder -beschädigung** bei Migration der 9 SQLite-DBs und JSON-Stores | mittel | kritisch | Integritätsprüfung, Zeilen-/Hash-Vergleich | Nur kopierende Migration mit Vorher-Snapshot; Rückrollplan; Migration im Testsystem; nie in Produktion ohne Backup | 08 |
| R-03 | **Schema-Drift:** keine durchgängige Versionierung (TD-21), unterschiedliche Adapter | hoch | hoch | `PRAGMA user_version` fehlt/abweichend | Schema-Versionierung einführen, Migrationskette testen, Altbestand nur lesen | 03, 08 |
| R-04 | **Credential-Verlust:** DPAPI-gebundene Tokens (CurrentUser) sind nach Neuinstallation/Benutzerwechsel nicht lesbar | mittel | hoch | Entschlüsselung schlägt fehl | Neu-Anmeldung statt Kopie erzwingen; verschlüsselte Ablage nicht portieren; klare Fehlermeldung | 08, 11 |
| R-05 | **Doppelter Bot:** UI oder Installer startet eine zweite Engine, zwei Gateways | mittel | hoch | zwei Prozesse, doppelte Events | Lockfile + Mutex + Health; Start nur über Dienst/Autostart; Test „Doppelstart“ | 07, 09 |
| R-06 | **UI-Absturz reißt Bot mit** (wenn UI und Bot im selben Prozess bleiben) | mittel | hoch | Prozessbaum | Getrennte Prozesse; UI-Update ohne Bot-Neustart; Absturztest | 03, 07 |
| R-07 | **Inoffizielle Discord-Nutzung:** Sperre/ToS-Risiko der Benutzeraccount-Funktionen (TD-05) | mittel | hoch | Discord-Änderungen an Endpunkten | Keine neuen Verfahren; Funktionen kapseln; Owner-Entscheidung über Verbleib; offizielle Alternativen prüfen | 02 (offen), 06 |
| R-08 | **GPUI-Reife:** Breaking Changes, fehlende Komponenten, kein Webview, kein Installer, AccessKit-Lücken | hoch | hoch | Compile-Fehler nach Update, fehlende Fokusführung | Version pinnen; Komponenten selbst bauen; Webview-Einbettung prototypisch prüfen; Barrierefreiheitstests; Alternative Tauri/Electron offenhalten | 03–04 |
| R-09 | **WebView2-Abhängigkeit (Tauri):** fehlende/veraltete Runtime, Updateverhalten, RAM der Kindprozesse | mittel | mittel | WebView2-Version, Prozesszahl | Runtime-Prüfung im Installer; Evergreen-WebView2 voraussetzen; Mindestversion dokumentieren | 11 |
| R-10 | **Native Module:** better-sqlite3 13.0.2 ist an Node/Electron-ABI gebunden (TD-07) | mittel | mittel | `NODE_MODULE_VERSION`-Fehler | Engine bleibt Node-Dienst → keine Neucompilierung nötig; bei Rust-Neubau SQLite-Crate separat bewerten | 07–08 |
| R-11 | **Electron-Altlasten:** Größe, RAM, Chromium-Angriffsfläche, CSP deaktiviert (TD-14) | hoch (bei Electron) | mittel | Messwerte, Sicherheitsprüfung | Bei Electron: CSP aktivieren, Abhängigkeiten aktualisieren, Renderer härten | 09 |
| R-12 | **Berechtigungslücken:** teils Kommalisten, UI-Prüfungen nicht autoritativ (TD-15) | mittel | hoch | Abweichung UI/Engine | Alle Prüfungen in der Engine; UI nur Darstellung; Berechtigungstests | 03, 09 |
| R-13 | **Testkontinuität:** 98 Vitest-Dateien und Smoke-Suiten werden beim Umbau geschwächt oder vergessen | mittel | hoch | sinkende Testabdeckung | Tests inventarisieren, in CI übernehmen, keine Abschwächung; neue UI-Tests ergänzen | 03, 09 |
| R-14 | **Update koppelt UI und Bot:** UI-Update startet Bot neu oder löst Aktionen aus | mittel | hoch | Neustartzeitpunkt, Discord-Aktionen | Getrennte Update-Kanäle; Update nur im Leerlauf; keine Discord-Aufrufe im Updatepfad | 11 |
| R-15 | **Backup/Restore-Fehler:** inkonsistenter Snapshot bei laufenden Schreibvorgängen | mittel | hoch | Integritätsprüfung schlägt fehl | SQLite-Backup-API/`VACUUM INTO`, Journal, Restore-Validierung, Rückrollpunkt | 08, 11 |
| R-16 | **Datenpfad-/Benutzerbindung:** `%APPDATA%` und CurrentUser-DPAPI (TD-08) | mittel | mittel | Umzug auf anderen Benutzer | Datenpfad zentral auflösen; optionaler Datenordner (Owner); Dokumentation | 08 |
| R-17 | **Halo-Qualität:** Modell-/Prompt-Änderungen verschlechtern Gesprächsqualität | mittel | mittel | Testlabor-Werte | Halo-Testlabor als Regressionstest; Modellversion pinnen | 06–07 |
| R-18 | **Ressourcen unter Last:** 500-Zeilen-Tabelle, Animationen, schnelle Modulwechsel | mittel | mittel | Frametimes, RAM-Wachstum | Messungen wiederholen; Virtualisierung; Animationsbudget; Soak-Tests | 09 |
| R-19 | **Barrierefreiheit:** Fokusführung, Tastaturbedienung, Screenreader | mittel | mittel | Tastaturtests, AccessKit-Baum | Fokusfallen, Rollen/Namen/Zustände, Kontraste, Tests mit Screenreader | 04, 09 |
| R-20 | **Lieferketten-/Secret-Risiko:** versehentliche Zugangsdaten im öffentlichen Repo | niedrig | kritisch | Secret-Scan-Treffer | Gitleaks + eigene Regeln in Hooks und CI; keine Tokens in Issues/Actions; `.gitignore` | laufend |
| R-21 | **Build-/Toolchain-Risiko:** GPUI verlangt aktuelles Stable-Rust (hier 1.100.1; 1.99.1 scheiterte) | mittel | niedrig | Compile-Fehler | Toolchain pinnen und dokumentieren; CI mit fester Rust-Version | 03 |
| R-22 | **Zeit-/Aufwandsrisiko:** GPUI erfordert eigene Komponenten (Tabellen, Dialoge, Formulare, Webview) | hoch | hoch | Aufwand Prototyp vs. Zielbild | Aufwand in Entscheidungsmatrix; schrittweise Modulabnahme; Fallback Tauri/Electron | 03–06 |

## 2. Risiken nach Technologieoption

| Risiko | Electron | Tauri 2 | Rust + GPUI |
| --- | --- | --- | --- |
| R-01 Funktionslücke | niedrig (Renderer-Bestand vorhanden) | mittel (Renderer neu, Logik bleibt) | hoch (gesamte UI neu) |
| R-02/03 Daten | niedrig–mittel | niedrig–mittel | niedrig–mittel (Engine bleibt Node) |
| R-05/06 Prozesse | mittel (heute gekoppelt) | niedrig (getrennte Prozesse) | niedrig (getrennte Prozesse) |
| R-08 Framework-Reife | niedrig | niedrig–mittel | hoch |
| R-09 WebView2 | entfällt | mittel | entfällt (Webview nur für Vorschauen) |
| R-10 Native Module | mittel (Rebuild) | niedrig (Engine bleibt Node) | niedrig (Engine bleibt Node) |
| R-11 Altlasten | hoch | niedrig | niedrig |
| R-18 Last | mittel–hoch (RAM) | mittel | niedrig–mittel |
| R-19 Barrierefreiheit | niedrig | niedrig–mittel | hoch (selbst annotieren) |
| R-22 Aufwand | niedrig–mittel | mittel | hoch |

## 3. Migrationsreihenfolge (Vorschlag, keine Freigabe)

1. **Sicherung:** vollständiges Backup der 9 SQLite-DBs, JSON-Stores,
   Konfiguration und Protokolle; Integritätsprüfung; Aufbewahrung.
2. **Engine entkoppeln:** lokale API mit Capability-Token, Health,
   Einzelinstanz-Sperre, Timer-Registry, einheitliches Fehlerformat.
3. **Client aufbauen:** Designsystem, Navigation, Dashboard, dann Module
   einzeln nach Owner-Freigabe (Phase 04–06).
4. **Parallelbetrieb:** neuer Client gegen bestehende Engine auf einer Kopie
   der Daten; Vergleich mit 4.2.1-test.7.
5. **Datenübernahme:** kopierende Migration mit Schema-Versionierung,
   Validierung und Rückrollplan; keine In-place-Änderung der Produktion.
6. **Abnahme:** Abnahmekatalog, Sicherheitsprüfung, Installer-Test,
   Wiederherstellungstest, Owner-Freigabe.

## 4. Nicht migrierbare oder bewusst nicht übernommene Bestandteile

- Electron-spezifische Renderer-/Preload-/IPC-Interna (bei Wechsel auf Tauri
  oder GPUI) – werden durch die neue Client-API ersetzt.
- Cinema (bereits aus 4.2.1-test.7 entfernt) – nur Altbestand in
  Kontozwecken; keine Wiederbelebung vorgesehen.
- DPAPI-geschützte Tokens – werden nicht kopiert, sondern neu angemeldet.
- Root-Debugreste und doppelte Changelogs – nicht übernehmen.

## 5. Offene Risiken ohne Owner-Entscheidung

- Verbleib der inoffiziellen Discord-Funktionen (R-07).
- Zielplattform: Windows 11 x64 ist belegt; Windows 10/ARM nicht geprüft.
- Mehrbenutzerbetrieb am selben PC (CurrentUser-DPAPI, `%APPDATA%`).
- Signaturzertifikat für Installer und Updates (nicht vorhanden).
