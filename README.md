<div align="center">

<img src="assets/fhcc5-mark.svg" alt="FHCC 5.0" width="96" height="96">

# FALLEN HEAVEN CONTROL CENTER 5.0

**Next-generation Discord community management and administration platform.**

Phase 01–02 · Bestandsaufnahme, GitHub-Grundlage, Technologievergleich

</div>

---

## Status

| Phase | Inhalt | Status |
| --- | --- | --- |
| 01 | Bestandsaufnahme, Architekturplanung, GitHub-Grundlage | **abgeschlossen** (Owner-Prüfung ausstehend) |
| 02 | Technologievergleich Electron / Tauri 2 / Rust + GPUI mit Prototypen und Messungen | **abgeschlossen** (Owner-Entscheidung ausstehend) |
| 03–12 | Architektur, Designsystem, Module, Bot-Engine, Migration, Tests, Installer, Abnahme | **nicht begonnen** – gesperrt bis Owner-Entscheidung |

> **Phase-Grenze:** Nach Phase 01–02 wird gestoppt. Es wurde **keine** Technologie
> ausgewählt, **keine** FHCC-5.0-App installiert und **keine** produktive Daten
> verändert. Die endgültige Entscheidung trifft ausschließlich der Owner.

- **Bestandsversion:** FHCC 4.2.1-test.7 (installierte App aus `app.asar` verifiziert)
- **Neues Repository:** <https://github.com/fallenangelsys/FHCC-5.0> (öffentlich)
- **Arbeitsstand:** Branch `main` (freigegebener Phase-01/02-Stand), Integration auf `develop`
- **Abschlussbericht:** [reports/PHASE-01-02-ABSCHLUSS.md](reports/PHASE-01-02-ABSCHLUSS.md)
- **Offene Owner-Entscheidungen:** [docs/FHCC-5.0-OFFENE-PUNKTE.md](docs/FHCC-5.0-OFFENE-PUNKTE.md)

Die bisherige FHCC-Installation bleibt vollständig unangetastet. Dieses
Repository enthält **keinen** kopierten Quellcode der Altversion und **keine**
produktiven Daten. Alle Prototypen verwenden ausschließlich synthetische Daten
aus `prototypes/shared/data.json`.

---

## Dokumentation

### Phase 01 – Bestand

| Dokument | Inhalt |
| --- | --- |
| [docs/FHCC-5.0-BESTANDSANALYSE.md](docs/FHCC-5.0-BESTANDSANALYSE.md) | Versionsstand, Laufzeitbeobachtung, Quellcode-Inventar, Module, Speicher |
| [docs/FHCC-5.0-FUNKTIONSMATRIX.md](docs/FHCC-5.0-FUNKTIONSMATRIX.md) | Alle 33 fachlichen Module und jeder Bereich mit Zweck, Quelle, Schnittstellen, Risiken, Klassifizierung A–F |
| [docs/FHCC-5.0-ARCHITEKTUR-IST.md](docs/FHCC-5.0-ARCHITEKTUR-IST.md) | Prozessmodell, IPC, HTTP-Routen, Datenpfade, DPAPI, Installer, Updates, Release-Gate |
| [docs/FHCC-5.0-TECHNISCHE-SCHULDEN.md](docs/FHCC-5.0-TECHNISCHE-SCHULDEN.md) | 22 belegte technische Schulden mit Schweregrad und Beleg |
| [research/EXISTING-FHCC-INVENTORY.json](research/EXISTING-FHCC-INVENTORY.json) | Maschinenlesbare Aufnahme (Module, Felder, Dateien, Tests) |

### Phase 02 – Vergleich

| Dokument | Inhalt |
| --- | --- |
| [research/PROJECT-PHOENIX.md](research/PROJECT-PHOENIX.md) | Recherche zu Discord Project Phoenix, GPUI, Quellen mit Abrufdatum, bestätigte Fakten vs. Berichte |
| [research/SOURCES.md](research/SOURCES.md) | Quellenregister mit URL, Datum und Zugriffsdatum |
| [docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md](docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md) | Kandidaten A/B/C, Prototyp-Umsetzung, Messergebnisse, Eignung für Editoren, Grenzen |
| [docs/FHCC-5.0-ENTSCHEIDUNGSMATRIX.md](docs/FHCC-5.0-ENTSCHEIDUNGSMATRIX.md) | 21 Kriterien, Gewichtung, begründete Bewertungen, Empfehlung, Unsicherheiten |
| [docs/FHCC-5.0-ARCHITEKTURVORSCHLAG.md](docs/FHCC-5.0-ARCHITEKTURVORSCHLAG.md) | Desktop-Client, FHCC Engine, Halo AI, Data Layer, Security Layer |
| [docs/FHCC-5.0-MIGRATIONSRISIKEN.md](docs/FHCC-5.0-MIGRATIONSRISIKEN.md) | Übergangsrisiken, Wahrscheinlichkeit, Auswirkung, Gegenmaßnahmen |
| [docs/FHCC-5.0-TESTSTRATEGIE.md](docs/FHCC-5.0-TESTSTRATEGIE.md) | Bestehende Tests, Wiederverwendbarkeit, neue Prüfungen, keine Abschwächung |
| [docs/FHCC-5.0-OFFENE-PUNKTE.md](docs/FHCC-5.0-OFFENE-PUNKTE.md) | Owner-Entscheidungen, fehlende Werkzeuge, Einschränkungen, Sauberkeit |
| [reports/PHASE-01-02-ABSCHLUSS.md](reports/PHASE-01-02-ABSCHLUSS.md) | Abschlussbericht mit allen 15 Pflichtpunkten |
| [reports/benchmarks.json](reports/benchmarks.json) / [benchmarks.csv](reports/benchmarks.csv) | Rohwerte und Tabellen aller Messungen |
| [reports/build-times.json](reports/build-times.json) | Saubere Release-Build-Zeiten (Electron 25,8 s, Tauri 113,8 s, GPUI 103,0 s) |
| [reports/screenshots/](reports/screenshots/) | Screenshot-Matrix (3 Größen, 2 Themes, 5 Akzente, 3 Skalierungen) |
| [reports/SCREENSHOT-PRUEFPROTOKOLL.md](reports/SCREENSHOT-PRUEFPROTOKOLL.md) | Sichtprüfung aller 45 Screenshots mit Befunden |

### Planung und Regeln

| Dokument | Inhalt |
| --- | --- |
| [docs/FHCC-5.0-ENTWICKLUNGSPLAN.md](docs/FHCC-5.0-ENTWICKLUNGSPLAN.md) | 12 Phasen, Milestones, Branches, Commit-Regeln, Freigabegates |
| [AGENTS.md](AGENTS.md) | Verbindliche Regeln für Menschen und KI-Agenten in diesem Repository |
| [SECURITY.md](SECURITY.md) | Sicherheitsregeln für das öffentliche Repository und Meldeweg |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branch-Workflow, Commits, Prüfungen, Hooks |
| [CHANGELOG.md](CHANGELOG.md) | Änderungsliste dieses Stands |

---

## Repository-Struktur

```
FHCC-5.0/
├── README.md · AGENTS.md · SECURITY.md · CONTRIBUTING.md · CHANGELOG.md
├── .github/workflows/         CI: Syntax, Lint, Tests, Secret-Scan, Docs, Builds
├── .githooks/                 pre-commit und pre-push (Secret-Scan)
├── docs/                      Phase-01/02-Dokumentation
├── research/                  Project-Phoenix-Recherche, Quellen, Inventar-JSON
├── prototypes/
│   ├── shared/                data.json, SPEC.md (gemeinsamer Standard)
│   ├── electron/              Kandidat A: Electron 45.8.2
│   ├── tauri/                 Kandidat B: Tauri 2.13.1
│   └── gpui/                  Kandidat C: Rust + GPUI 0.3.0
├── scripts/                   Secret-Scan, Prüfungen, Benchmarks, Screenshots
├── tests/                     Repository-Tests (Struktur, Parität, Scanner, Doku)
├── reports/                   Abschlussbericht, Messwerte, Screenshots
└── assets/                    Eigenes synthetisches Projektzeichen
```

Build-Ausgaben (`dist/`, `target/`, `node_modules/`, `.exe`, `.asar`) bleiben
lokal und sind durch `.gitignore` und den Secret-Scan ausgeschlossen.

---

## Die drei Prototypen

Alle drei Prototypen sind eigenständige Release-Builds mit **denselben Daten**
(`prototypes/shared/data.json`, SHA-256 `ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8`)
und demselben Funktionsumfang nach [prototypes/shared/SPEC.md](prototypes/shared/SPEC.md):
fünf Ansichten, 33 Module, Booster-Rollen mit Rollentrennern, Bot-Branding,
500-Zeilen-Mitgliedertabelle, Suche/Filter/Dropdowns/Schalter/Dialoge/Toasts/
Tooltips, Lade- und Fehlerzustände, Dunkel/Hell, fünf Akzente, animierter
Sternenhimmel, Tastaturnavigation, Größenänderung.

| Kandidat | Technologie | Release-Artefakt (lokal) | Kurzprofil |
| --- | --- | --- | --- |
| A | Electron 45.8.2 | `prototypes/electron/dist/FHCC5-Electron-Setup-0.1.0-x64.exe` | Bewährt, größtes Paket, höchster RAM-Verbrauch, volle Web-Freiheit |
| B | Tauri 2.13.1 | `prototypes/tauri/src-tauri/target/release/bundle/nsis/FHCC5 Tauri Prototype_0.1.0_x64-setup.exe` | Kleinstes Paket, WebView2-Abhängigkeit, HTML/CSS/JS bleibt, Rust-Kern |
| C | Rust + GPUI 0.3.0 | `prototypes/gpui/target/release/fhcc5-gpui.exe` | Native GPU-Oberfläche, ein Prozess, klein, aber jung und ohne Webinhalt/Installer |

> Die Prototypen sind **Vergleichsobjekte**, keine FHCC-5.0-App und keine
> Designfreigabe. Die endgültige Technologie wählt der Owner anhand der
> [Entscheidungsmatrix](docs/FHCC-5.0-ENTSCHEIDUNGSMATRIX.md).

### Selbst bauen und prüfen

```bash
# Repository-Prüfungen (Node 24, npm 11)
npm ci
npm run verify            # Syntax, JSON, Doku, Tests, Secret-Scan

# Prototypen (Release; Build-Ausgaben bleiben lokal)
cd prototypes/electron && npm ci && npm run build
cd prototypes/tauri    && npm ci && npm run build     # benötigt Rust stable + WebView2
cd prototypes/gpui     && cargo build --release       # benötigt Rust >= 1.100

# Messungen und Screenshots (nur gebaute Release-Artefakte)
node scripts/benchmarks.mjs
node scripts/screenshots.mjs
```

---

## Hardware und Messumgebung

| Merkmal | Wert |
| --- | --- |
| Mini-PC | MINISFORUM UM890 Pro (EliteMini Series) |
| CPU | AMD Ryzen 9 PRO 8945HS, 8 Kerne / 16 Threads (Radeon 780M integriert) |
| RAM | 64 GB DDR5-5600 |
| Betriebssystem | Windows 11 Pro, Build 26300, x64 |
| Display | 2560 × 1440, 100 % Skalierung |
| Störfaktoren | Produktive FHCC 4.2.1-test.7, Ollama und weitere Dienste liefen weiter |

Details, Mediane, P95-Werte und Grenzen: [reports/benchmarks.json](reports/benchmarks.json)
und [docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md](docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md).

---

## Sicherheit

- Keine Tokens, keine `.env`, keine produktiven Datenbanken, keine Backups,
  keine Mitgliederdaten und keine Laufzeitprotokolle im Repository.
- Vor jedem Commit und Push läuft `scripts/secret-scan.mjs` (Gitleaks, falls
  installiert, plus eigene Regeln). Ein Treffer blockiert.
- Die Git-Historie wird geprüft; die CI führt denselben Scan aus.
- Meldung von Sicherheitsbefunden: siehe [SECURITY.md](SECURITY.md).

## Lizenz

Die Projektlizenz für FHCC 5.0 ist **noch nicht festgelegt**; die Entscheidung
liegt beim Owner. Bis dahin gelten alle Rechte vorbehalten. Die verwendeten
Fremdbibliotheken (Electron: MIT; Tauri: MIT/Apache-2.0; GPUI: Apache-2.0)
behalten ihre eigenen Lizenzhinweise.

© 2026 FALLEN HEAVEN · *Wo gefallene Engel landen.*
