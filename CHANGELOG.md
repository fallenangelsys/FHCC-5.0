# Changelog – FHCC 5.0

Alle wichtigen Änderungen an diesem Repository. Format orientiert sich an
*Keep a Changelog*; Versionen vor der Technologieentscheidung sind
Vorabstände ohne Produktrelease.

## [0.1.0-phase01-02] – 2026-12-18

Phase 01–02: Bestandsaufnahme, GitHub-Grundlage, Technologievergleich.
**Kein Produktrelease. Keine Technologieentscheidung.**

### Hinzugefügt

- Öffentliches Repository `FHCC-5.0` mit Beschreibung, 12 Milestones und
  Branch-Modell (`main`, `develop`, `research/*`, `feature/*`, `release/*`).
- Bestandsaufnahme der installierten FHCC 4.2.1-test.7 (lesend):
  - Funktionsmatrix für alle **33 fachlichen Module** und **34 System- und
    Querschnittsbereiche** mit Klassifizierung A–F, Schnittstellen,
    offiziellen und nicht offiziellen Discord-Zugriffen, Risiken und
    Wiederverwendung.
  - Architektur IST, Bestandsanalyse, 22 belegte technische Schulden,
    maschinenlesbares Inventar (`research/EXISTING-FHCC-INVENTORY.json`).
- Recherche zu Discord Project Phoenix und GPUI mit Quellenregister und
  Abrufdatum (`research/PROJECT-PHOENIX.md`, `research/SOURCES.md`).
- Drei eigenständige Release-Prototypen mit gemeinsamer Spezifikation und
  gemeinsamen synthetischen Daten (`prototypes/shared/data.json`, SHA-256
  `ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8`):
  - `prototypes/electron`: Electron 45.8.2, NSIS-Installer, 5 Ansichten,
    33 Module, 500-Zeilen-Tabelle, Benchmarksuite.
  - `prototypes/tauri`: Tauri 2.13.1 (Rust-Kern, WebView2), NSIS-Installer,
    eingebettete gemeinsame Daten, 5 Ansichten, 33 Module, virtualisierte
    Tabelle, Benchmarksuite.
  - `prototypes/gpui`: nativer Rust-Prototyp mit GPUI 0.3.0, 5 Ansichten,
    33 Module, virtualisierte Tabelle, Benchmarksuite, dokumentierte Grenzen.
- Messwerkzeuge und Rohdaten: `scripts/benchmarks.mjs`,
  `scripts/measure-process-tree.ps1`, `scripts/screenshots.mjs`,
  `scripts/capture-window.ps1`, `reports/benchmarks.json`,
  `reports/benchmarks.csv`, `reports/screenshots/` (45 Aufnahmen).
- Entscheidungsmatrix mit 21 gewichteten Kriterien, begründeter Empfehlung und
  ausdrücklich markierten Unsicherheiten.
- Architekturvorschlag (Desktop-Client, FHCC Engine, Halo AI, Data Layer,
  Security Layer) und Migrationsrisikoanalyse.
- Sicherheitsgrundlage: ausführliche `.gitignore`, `.gitleaks.toml`,
  `scripts/secret-scan.mjs` (Arbeitsbaum, gestagte Änderungen, Historie),
  Pre-Commit- und Pre-Push-Hooks.
- Automatisierte Prüfungen: `tests/` (Struktur, Datenparität, Secret-Scanner,
  Dokumente, Messwerte) und GitHub-Actions-Workflows ohne Schreibrechte und
  ohne Zugangsdaten.
- Dokumentationsprüfung, Syntaxprüfung, Lint-Konfiguration.

### Geändert

- Gemeinsame Prototypdaten bereinigt: Status ist jetzt konsistent aus
  `enabled` abgeleitet (`disabled` nur bei deaktivierten Modulen).

### Nicht enthalten

- Keine Technologieentscheidung, keine Phase-03-Arbeit, kein Installer für
  FHCC 5.0, keine Datenmigration, kein produktives Release.
- Keine Übernahme von Quellcode der Altversion.
- Keine Lizenzfestlegung (Owner-Entscheidung).
