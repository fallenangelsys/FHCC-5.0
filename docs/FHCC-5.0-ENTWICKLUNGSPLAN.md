# FHCC 5.0 – Entwicklungsplan

Stand 19.12.2026 · Phase 01–03 abgeschlossen und in `main` gemergt
(Merge-Commit `1e1a1d5`) · Phase-04-Vorschau und -Plan vorgelegt ·
Implementierung von Phase 04 bis zur Abschnittsfreigabe gesperrt.

## 1. Ziel

FALLEN HEAVEN CONTROL CENTER 5.0 wird als eigenständige, moderne, schnelle,
ressourcenschonende, modulare und langfristig wartbare Desktop-Anwendung neu
entwickelt. Die bestehende Version 4.2.1-test.7 ist funktionale Referenz und
bleibt vollständig unangetastet. Die neue Anwendung trennt Oberfläche und
Bot-Dienst klar, erhält alle bestehenden Funktionen und Daten und vermeidet
technische Altlasten.

## 2. Phasen und GitHub-Milestones

| # | Milestone | Inhalt | Freigabe | Status |
| --- | --- | --- | --- | --- |
| 01 | Bestandsaufnahme und Architekturplanung | Quellcode-Inventar, Funktionsmatrix, Architektur IST, technische Schulden, GitHub-Grundlage | Owner (Phase 01–02 erteilt) | **abgeschlossen** |
| 02 | Technologievergleich: Electron, Tauri und GPUI | Recherche, drei Prototypen, Messungen, Screenshots, Entscheidungsmatrix, Empfehlung | Owner (Phase 01–02 erteilt) | **abgeschlossen**, Entscheidung offen |
| 03 | Neue Anwendungsarchitektur | Verbindliche Architektur, Prozessgrenzen, Schnittstellenverträge, Datenmodell, Sicherheitskonzept | Owner | **abgeschlossen**, in `main` gemergt (`1e1a1d5`) |
| 04 | Designsystem, Themes, Animationen und UI-Komponenten | Tokens, Komponenten, Barrierefreiheit, StarryNight-Motive, Theme-Matrix | Owner je Abschnitt | **Vorschau und Plan vorgelegt**; Einzelabnahme vor Einbau |
| 05 | Navigation und Dashboard | Hauptnavigation, Command-Palette, Dashboard, Benachrichtigungen | Owner | gesperrt |
| 06 | Vollständige Modul-Neugestaltung | 33 Module einzeln mit Owner besprechen und umsetzen | Owner je Modul | gesperrt |
| 07 | Integration der Bot-Engine | Engine-Anbindung, Prozessaufsicht, Einzelinstanz, Health, Start/Stopp | Owner | gesperrt |
| 08 | Datenübernahme und Kompatibilität | Migration aus 4.2.1-test.7, Kompatibilitätsmatrix, Rückrollplan | Owner | gesperrt |
| 09 | Sicherheit, Leistung und Stabilität | Bedrohungsmodell, Härtung, Last-/Soak-Tests, Fehlerpfade | Owner | gesperrt |
| 10 | Praktische Discord-Integrationstests | Tests gegen einen Testserver mit synthetischen Konten; keine Produktionsdaten | Owner | gesperrt |
| 11 | Installer, Updates und Wiederherstellung | Signatur, Update-Kanal, Rollback, Backup/Restore, Erststart-Sicherheit | Owner | gesperrt |
| 12 | Finale Produktivabnahme | Abnahmekatalog, Sichtprüfung, Owner-Freigabe, kontrollierte Installation | Owner | gesperrt |

Die Milestones sind im Repository angelegt. Phase 01–03 sind umgesetzt und in
`main` gemergt. Die Freigabe von Phase 04 gilt für Vorschauen und die
Abschnittsabnahme; die Implementierung beginnt nach Freigabe F1/F2 aus
[PHASE-04-PLAN](FHCC-5.0-PHASE-04-PLAN.md). Phase 05–12 bleiben gesperrt.

## 3. Git-Strategie

| Branch | Zweck | Regeln |
| --- | --- | --- |
| `main` | freigegebener Entwicklungsstand | nur geprüfte, abgestimmte Commits; keine Experimente |
| `develop` | aktueller Integrationsstand | Integration von Feature/Fix/Research |
| `feature/*` | neue Funktionen | von `develop`, per Pull Request zurück |
| `fix/*` | Fehlerkorrekturen | mit Regressionstest |
| `research/*` | Technologievergleiche und Prototypen | keine Produktivwirkung |
| `release/*` | Veröffentlichungsvorbereitung | nur nach Owner-Freigabe |

Commit-Präfixe: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `perf:`,
`security:`, `build:`, `ci:`, `chore:`, `research:`. Jeder Commit und Push läuft
durch den Secret-Scan (`.githooks/pre-commit`, `.githooks/pre-push`).

## 4. Freigabegates

| Gate | Bedingung |
| --- | --- |
| G1 – Technologie | Owner wählt Desktop-Technologie, Frontend-Framework und Architekturtyp anhand der Entscheidungsmatrix |
| G2 – Architektur | Architekturvorschlag wird verbindlich; Schnittstellenverträge und Datenmodell freigegeben |
| G3 – Design | Designsystem, Themes, Farben, Animationen und Navigation freigegeben |
| G4 – Module | Jede Modul-Neugestaltung wird einzeln mit dem Owner besprochen |
| G5 – Datenmigration | Migrationsplan, Sicherung, Rückrollplan und Kompatibilitätstests freigegeben |
| G6 – Release | Pflichtprüfungen grün, Sicherheitsprüfung, Installer-Signatur, Owner-Abnahme |

## 5. Phase 01–02: Umfang und Ergebnis

**Bestandsaufnahme (Phase 01):**
- Installierte Version 4.2.1-test.7 aus `app.asar` verifiziert.
- 177 Dateien / 110.098 Zeilen `src/`, 125 Dateien / 101.780 Zeilen `desktop/`,
  98 Testdateien / 17.840 Zeilen `tests/`, 379 Skripte.
- 34 FeatureCards = **33 fachliche Module** + 1 Systemfeature
  (`advancedDiscord`), 531 Konfigurationsfelder, 168 HTTP-Routen, 57 IPC-Handler,
  52 Preload-Kanäle.
- Alle vom Owner genannten Bereiche dokumentiert, inklusive Halo, Verify V5,
  Embed Studio, Website Studio, Account-Verwaltung, Erweiterte
  Discord-Integration, Cinema (entfernt), System, Diagnose, Backups,
  Wiederherstellung, Installer, Updates, Hintergrunddienste.
- Klassifizierung A–F je Komponente; keine Funktion wird ohne Owner entfernt.

**Technologievergleich (Phase 02):**
- Recherche zu Discord Project Phoenix und GPUI mit Quellen und Abrufdatum.
- Drei Release-Prototypen mit identischen synthetischen Daten und identischem
  Funktionsumfang: Electron 45.8.2, Tauri 2.13.1, Rust + GPUI 0.3.0.
- Messungen: Start (10 warm + 10 kalt je Prototyp), RAM/CPU/GPU, Interaktion,
  Animation, 500-Zeilen-Tabelle, Soak, Build-Größen, Build-Zeiten.
- Screenshot-Matrix: 3 Fenstergrößen, 2 Themes, 5 Akzente, 3 Skalierungen,
  Fehlerzustand (45 Aufnahmen).
- Entscheidungsmatrix mit 21 Kriterien, Gewichtung, Begründung, Quellen und
  Empfehlung; endgültige Entscheidung beim Owner.

## 6. Phase 03+ – Leitplanken (Vorschlag, nicht beschlossen)

- Desktop-Client und FHCC Engine sind getrennte Prozesse mit klarer
  Schnittstelle (lokale API mit Capability-Token, siehe
  [Architekturvorschlag](FHCC-5.0-ARCHITEKTURVORSCHLAG.md)).
- Ein Absturz oder Schließen der Oberfläche beendet den Bot nicht; der Bot
  läuft als genau eine Instanz mit Prozesssperre und Health-Heartbeat.
- Ein UI-Update löst keine produktiven Discord-Aktionen aus.
- Bestehende Sicherheitskorrekturen (Verify V5, Halo-Gesprächsqualität,
  manuelle Teamfreigabe, Abschluss-Journal, Rollenprüfung, Protokollsicherung,
  Thread-Löschung, Booster-Einzelabonnements, teilweiser Boost-Verlust,
  Booster-Staffel- und Farbrollen, Rollentrenner, Economy-Idempotenz, VIP,
  Backup/Restore, Doppelprozess-Schutz, Erstanlauf-Sicherheit,
  Berechtigungsprüfungen) bleiben verbindlich.
- Kein vollständiger Backend-Neubau allein wegen eines Desktop-Wechsels. Eine
  spätere Rust-Migration einzelner Backend-Teile wird separat begründet,
  getestet und freigegeben.
- Offizielle Discord-Schnittstellen werden bevorzugt; keine neuen inoffiziellen
  Zugriffsverfahren.

## 7. Risiken und Steuerung

Die vollständige Risikoliste steht in
[MIGRATIONSRISIKEN](FHCC-5.0-MIGRATIONSRISIKEN.md). Die wichtigsten Punkte:

1. **Ressourcen- und Zeitrisiko GPUI:** junges Framework, keine Webvorschau,
   kein Installer, fehlende Barrierefreiheits-Annotationen im Prototyp.
2. **WebView2-Abhängigkeit Tauri:** Systemkomponente, RAM-Bedarf der
   WebView2-Prozesse, Verhalten auf Zielsystemen.
3. **Electron-Altlasten:** Größe, RAM, Chromium/Node-Angriffsfläche, aber
   höchste Code-Kompatibilität und Reife.
4. **Datenmigration:** 9 SQLite-Datenbanken, viele JSON-Stores, DPAPI-Tokens,
   keine Schema-Vollversionierung.
5. **Inoffizielle Discord-Zugriffe:** rechtliche und betriebliche Risiken der
   Benutzeraccount-Funktionen; Owner-Entscheidung nötig.
6. **Testkontinuität:** 98 Vitest-Dateien und über 140 Smoke-Suiten dürfen
   nicht abgeschwächt werden.

## 8. Nächster Schritt

PR #1 ist in `main` gemergt. Die interaktive Vorschau liegt in
[design/phase-04-preview/](../design/phase-04-preview/README.md), der
vollständige Umsetzungsplan in [FHCC-5.0-PHASE-04-PLAN.md](FHCC-5.0-PHASE-04-PLAN.md).
Der Owner prüft die Vorschau (Freigabepunkt F1) und gibt danach die
Designrichtung und die ersten Tokens frei (F2). Die offenen Bildbefunde aus
Phase 03 (Abschnitt 16 des Abschlussberichts) sind eingearbeitet. Die offenen
praktischen Prüfungen Tray-Sichtprüfung und echte Windows-DPI-Skalierung
125 %/150 % sind als Aufgaben T-01 und T-02 in Abschnitt 4 des Phase-04-Plans
erfasst und bleiben bis zur Durchführung offen (O-14). Jede größere
Gestaltung wird dem Owner vor dem Einbau gezeigt. Die Freigabe eines Entwurfs
umfasst ausschließlich den vorgestellten Abschnitt.

## 9. Phase 03 – Umfang und Ergebnis

**Umgesetzt (technisches Fundament, Version `0.3.0`):**
- Monorepo `apps/{desktop,engine}` und `packages/{shared,contracts,configuration,diagnostics}`.
- Tauri-2-Desktop-Client (Rust) mit Fensterverwaltung, Tray, Fensterzustand,
  DPAPI-Grundfunktion, gehärteter Capability/CSP/Navigation und 16 Kommandos.
- React-/TypeScript-Frontend mit Router, Engine-Statusquelle, Offline- und
  Fehlerzuständen, Entwurf vs. bestätigter Konfiguration, Fehlergrenze.
- Synthetische Test-Engine (nur `--test-mode`) mit gesichertem Loopback-HTTP
  (Protokoll v1), Einzelinstanz-Lock, rotierenden Logs und SQLite-Nachweis.
- 33 Module als Metadaten registriert (nicht implementiert), versioniertes
  Konfigurationsmodell, Fehler-/Statusmodell, Credential-Konzept,
  Migrationsplan.
- 15 Architekturdokumente + ADR-0001 bis ADR-0012, Diagramme,
  Phase-02-Nachkorrektur, Phase-03-Abschlussbericht.
- Nachweise: 52 Vitest-, 20 Rust-, 5 Prozess-/IPC-Tests, 8 SQLite-Prüfungen,
  praktische Windows-Prüfung mit Release-EXE und synthetischer Engine,
  32 Screenshots, Ressourcenmessungen, CI auf Ubuntu und Windows.

**Ausdrücklich offen (Phase 04+):**
- Endgültiges Design, Designsystem, Navigation, Themes, Animationen.
- Fachliche Umsetzung der 33 Module und produktive Bot-Integration.
- Datenmigration, Installer/Release, Windows-Dienst/Autostart.
- Praktische Prüfung echter Windows-DPI-Skalierung 125/150 % (Phase 03 prüfte
  WebView-Zoomstufen bei 100-%-Systemskalierung) und manueller Sichtblick auf
  Tray-Symbol und -Menü (UIA-Automatisierung unter Windows 11 ohne Treffer).
  Beide sind als T-01/T-02 im [Phase-04-Plan](FHCC-5.0-PHASE-04-PLAN.md)
  Abschnitt 4 übernommen und bleiben bis zur Durchführung offen.

## 10. Phase 04 – Vorschau und Plan

- **Vorschau:** [design/phase-04-preview/](../design/phase-04-preview/README.md)
  ist eine eigenständige, klickbare HTML-Datei mit Navigation, Farbwechsel
  (Dunkel/Hell, fünf Akzente), Favoriten und responsivem Modulkatalog. Sie
  nutzt ausschließlich synthetische Daten und ist nicht in `apps/desktop`
  eingebaut.
- **Plan:** [FHCC-5.0-PHASE-04-PLAN.md](FHCC-5.0-PHASE-04-PLAN.md) beschreibt
  die Arbeitspakete P04-01 bis P04-11, die Freigabepunkte F1 bis F7 und die
  offenen praktischen Prüfungen T-01/T-02.
- **Status:** Entwurf abgeschlossen; die Implementierung beginnt erst nach
  Freigabe der Vorschau und der einzelnen Designabschnitte.
- Offene Owner-Entscheidungen siehe
  [ARCHITEKTUR-ENTSCHEIDUNGEN.md](architecture/ARCHITEKTUR-ENTSCHEIDUNGEN.md)
  und [FHCC-5.0-OFFENE-PUNKTE.md](FHCC-5.0-OFFENE-PUNKTE.md).
