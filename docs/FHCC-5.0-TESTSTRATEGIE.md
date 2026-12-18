# FHCC 5.0 – Teststrategie

Stand: 18.12.2026 · Phase 01–02. Grundsatz: **Kein Test wird abgeschwächt, um
eine Technologie besser erscheinen zu lassen.** Nicht durchgeführte Prüfungen
werden als nicht durchgeführt gekennzeichnet.

## 1. Inventar der bestehenden Tests (4.2.1-test.7)

In Phase 01–02 wurden **keine** Tests des Altprojekts ausgeführt (Schutz des
Produktivsystems). Erfasst wurde der Bestand aus
[BESTANDSANALYSE](FHCC-5.0-BESTANDSANALYSE.md) §9:

- **Vitest:** 96 Testdateien, 17.840 Zeilen (inkl. 2 Hilfsdateien). Gruppen:
  Verify 25, Halo 18, Boosts 7, Accounts/Presence 6, Module/Studio 6,
  Dashboard/Desktop/System 11, Sonstige 24.
- **Pflichtprüfungen:** `scripts/mandatory-checks.json` mit 23 Release-Checks
  (u. a. architecture-guard, test-isolation, unit-tests, module-boundaries,
  module-logic, ui-contract, stage2-acceptance, headless-bot, advanced-discord,
  auth, economy, security, backup, roles, community, intelligence,
  design-pipeline, visual-ui, quality, release-readiness, cleanup-dist,
  release-gate-negative), 1 Acceptance-Check (`halo-model-real`), 1 manueller
  Check (`screenshot-review`), 3 Design-Checks.
- **Smoke-Suiten:** über `npm run test:*` (u. a. `test:economy` mit 8 Skripten,
  `test:security`, `test:community`, `test:ui-contract`) und viele Skripte
  unter `scripts/`.

## 2. Übernahme in FHCC 5.0

| Testgruppe | Übernahme | Begründung |
| --- | --- | --- |
| Verify (25), Halo (18), Boosts (7), Accounts/Presence (6), Module/Studio (6), Economy, Security, Backup, Roles, Community, Intelligence | **unverändert möglich**, solange die Engine der bestehende Node-Dienst bleibt | prüfen Fachlogik, Stores und HTTP-Routen unabhängig von der Desktop-Hülle |
| headless-bot, module-boundaries, module-logic, auth, test-isolation | **unverändert möglich** | Engine- und Vertragsprüfungen |
| Dashboard-/Desktop-/System-Tests (11) | **prüfen und anpassen** | prüfen teils Electron-IPC, Preload und Fensterlogik; diese Schicht wird ersetzt |
| ui-contract, visual-ui, design-pipeline | **neu schreiben** | hängen an DOM/CSS des alten Renderers und den alten Screenshots |
| architecture-guard | **ersetzen** | prüft alte CSS-Größen und Dateigrenzen; neue Architektur braucht eigene Regeln |
| release-gate, release-readiness, cleanup-dist | **anpassen** | neuer Build- und Updatepfad |
| halo-model-real, screenshot-review | **beibehalten** (manuell/Acceptance) | Modellqualität und Sichtprüfung bleiben Pflicht |

Regel: Jede übernommene Testdatei erhält im neuen Repository denselben Inhalt
oder eine dokumentierte, begründete Anpassung. Keine Assertion wird entfernt,
ohne dass der Grund und der Ersatz festgehalten sind.

## 3. Testebenen für Phase 03+

1. **Unit (Engine):** Fachlogik der 33 Module, Idempotenz, Berechtigungen,
   Booster-Regeln (Staffel, Farbe, Trenner, teilweiser Verlust), Verify V5,
   Halo-Prompt-/Wissenslogik.
2. **Vertrag (lokale API):** OpenAPI/JSON-Schema, Fehlerformat, Versionierung,
   Idempotency-Key, Capability-Token, Origin-Prüfung.
3. **Integration (Engine + Daten):** echte SQLite-Dateien in temporären
   Verzeichnissen, Migrationen, Backup/Restore mit Integritätsprüfung.
4. **UI-Komponenten:** Navigation, Tabellenvirtualisierung, Dialoge (Fokusfalle,
   Escape), Dropdowns, Toasts, Tooltips, Lade-/Fehlerzustände, Themes,
   Akzente, Skalierung.
5. **End-to-End:** Client + Engine, Start/Stopp, Engine nicht erreichbar,
   Doppelstart, Absturz des Clients, Update ohne Discord-Aktion.
6. **Barrierefreiheit:** Tastaturbedienung aller Ansichten, Fokusreihenfolge,
   Kontraste (WCAG AA), Screenreader (AccessKit/UI Automation bzw. WebView).
7. **Leistung:** Budgets aus den Prototypmessungen (Start, RAM, CPU,
   Interaktionslatenz, Frametimes, Tabellenwechsel, Modulwechsel).
8. **Sicherheit:** Secret-Scan, Abhängigkeitsprüfung, Berechtigungsmatrix,
   CSP, lokale Angriffsfläche, Credential-Speicherung.
9. **Migration:** Testkopie der 9 SQLite-DBs und JSON-Stores, Vergleich
   Zeilen/Hashes, Rückrollprobe.
10. **Installer/Update/Wiederherstellung:** Installation, Update, Rollback,
    Deinstallation ohne Datenverlust, Restore aus Backup.

## 4. Automatisierte Prüfungen in diesem Repository (Phase 01–02)

| Prüfung | Befehl | Inhalt |
| --- | --- | --- |
| Syntax | `npm run check:syntax` | `node --check` für alle JS-Dateien, Shared-Data-Abgleich |
| JSON | `npm run check:json` | alle JSON-Dateien, Konsistenz der gemeinsamen Daten |
| Lint | `npm run lint` | ESLint 10 auf JavaScript und Skripte |
| Doku | `npm run check:docs` | Pflichtdateien, relative Links, private Muster, 21 Kriterien (Summe 100), 15 Berichtspunkte, Benchmarks ≥ 10 Läufe, 45 Screenshots |
| Tests | `npm test` | `node:test`: Struktur, Secret-Scanner, Prototyp-Parität, Doku-Konsistenz |
| Prototypen | `npm run check:prototypes` | Datenparität, Pflichtmerkmale, Release-Artefakte (Hinweis) |
| Secrets | `npm run check:secrets` | eigene Regeln + Gitleaks (≥ 8.30.1, falls installiert): Arbeitsbaum, Historie, Artefakte, Screenshots |
| Gesamt | `npm run verify` | alle oben genannten Prüfungen |

**Git-Hooks:** `.githooks/pre-commit` und `.githooks/pre-push` rufen den
Secret-Scanner auf; bei Treffer wird der Commit/Push blockiert. Installation:
`npm run hooks:install`.

**CI:** [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) (Syntax, JSON,
Lint, Doku, Tests, Secret-Scan mit Gitleaks-Action und eigenem Scanner) und
[`prototype-builds.yml`](../.github/workflows/prototype-builds.yml) (Build-Prüfung
der drei Prototypen auf `windows-latest`). Berechtigungen: nur `contents: read`
(Secret-Job zusätzlich `pull-requests: read`). Keine Secrets, keine
Veröffentlichung, keine kostenpflichtigen Dienste.

## 5. Messverfahren der Prototypen

Skript: `scripts/benchmarks.mjs`; Ergebnis: `reports/benchmarks.json` und
`reports/benchmarks.csv`.

- **Umgebung:** MINISFORUM UM890 Pro, Ryzen 9 PRO 8945HS, 64 GB DDR5-5600,
  Radeon 780M, Windows 11 Pro Build 26300, 2560×1440, 100 % (DPI 96). Die produktive
  FHCC-Instanz, Ollama und ein Debug-Browser liefen während der Messung weiter
  und wurden **nicht** gestoppt; das ist eine dokumentierte Störgröße.
- **Release-Builds:** Electron `win-unpacked` (electron-builder, NSIS),
  Tauri `--release`, GPUI `--release`. Keine Debug-Builds.
- **Start:** je 10 Warmstarts und 10 Kaltstarts. Warm = gleiches
  Benutzerprofil; Kalt = App-Cache (Electron-Profil, Tauri-WebView2-Daten)
  gelöscht, 3 s Wartezeit. Der OS-Dateicache wird **nicht** geleert (keine
  Systemänderung). Gemessen: Wanduhr bis zur Ready-Datei (Fenster sichtbar und
  bedienbar) und die interne Marke der App bis zum selben Punkt. Median,
  Mittelwert, Minimum, Maximum, P95.
- **Ressourcen:** gesamter Prozessbaum (Electron inkl. Renderer/GPU/Utility,
  Tauri inkl. aller WebView2-Kinder, GPUI ein Prozess). Privat Working Set,
  CPU in Prozent eines Kerns, GPU-Speicher und GPU-Auslastung über
  Windows-Zähler, soweit verfügbar. Zustände: Leerlauf, Animation, Tabelle,
  schnelle Modulwechsel, Soak. Bei Tauri/GPUI gibt es keinen separaten
  Backend-Dienst im Prototyp.
- **Interaktion:** Theme-Wechsel, Modulwechsel, Suche, Dropdown, Dialog,
  Tabelle – über die interne Benchmark-Suite der jeweiligen App.
- **Stabilität:** wiederholte Modul-/Theme-Wechsel, Dialoge, Speicherentwicklung
  über die Soak-Dauer, Laufzeitfehler.
- **Build:** Artefaktgröße, entpackte Größe, Prozessanzahl, saubere Build-Zeit
  (separat gemessen, `reports/build-times.json`).

## 6. Nicht durchgeführte Prüfungen (Phase 01–02)

- Keine Tests des Altprojekts ausgeführt.
- Keine echten Discord-Integrationstests (kein Testserver, keine Tokens).
- Keine Barrierefreiheits-Prüfung mit Screenreader.
- Keine Multi-Monitor-, Tray-, Drag-and-drop-, Zwischenablage-, Dateidialog-
  oder Windows-Snap-Tests der Prototypen (in den READMEs als Einschränkung
  dokumentiert).
- Keine Installer-Installation auf einem sauberen System (nur Build erzeugt).
- Keine Kalibrierung der Energieeinstellungen oder DPI-Änderungen; Skalierung
  über App-Flag simuliert.
- Keine belastbaren GPU-Auslastungswerte für GPUI, falls der Windows-Zähler
  keine Zuordnung liefert (im Bericht als nicht messbar markiert).
