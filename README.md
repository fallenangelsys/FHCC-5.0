<div align="center">

<img src="assets/fhcc5-mark.svg" alt="FHCC 5.0" width="96" height="96">

# FALLEN HEAVEN CONTROL CENTER 5.0

**Next-generation Discord community management and administration platform.**

Phase 01–03 · Bestandsaufnahme, Technologievergleich, Anwendungsarchitektur

</div>

---

## Status

| Phase | Inhalt | Status |
| --- | --- | --- |
| 01 | Bestandsaufnahme, Architekturplanung, GitHub-Grundlage | **abgeschlossen** (Owner-Prüfung ausstehend) |
| 02 | Technologievergleich Electron / Tauri 2 / Rust + GPUI mit Prototypen und Messungen | **abgeschlossen**; Nachkorrektur P02-F01–F08 umgesetzt |
| 03 | Neue Anwendungsarchitektur: Tauri-2-Grundgerüst, React/TypeScript-Frontend, synthetische Test-Engine, Verträge, Sicherheits- und Prozessnachweise | **abgeschlossen**, in `main` gemergt (PR #1, Merge-Commit `1e1a1d5`) |
| 04 | Designsystem, Themes, Animationen und UI-Komponenten | **Design-Master verbindlich (F1)**; **F0 am 19.12.2026 durch Owner bestätigt**; **P04-02 Design-Tokens am 19.12.2026 F2-abgenommen**; **P04-03 Theme-Mechanik F3-teilabgenommen** (20.12.2026, Grundlage `c2ea925`); **P04-04 Komponentenbibliothek F3-abgenommen und in `main` gemergt** (Owner-Abnahme 20.12.2026, Grundlage `d1dd798`, Merge-Commit `10b7990`); **P04-05 StarryNight und Animationen umgesetzt und als Draft-PR #25 zur unabhängigen Kontrolle vorgelegt; Nachbesserung 01 (Variante B) eingearbeitet**: native Fensterzustandserkennung (P-08 funktional behoben), finale Messung inkl. 1-h-Soak und Sichtprüfung; **P-01/P-04 bleiben auf diesem WebView2-Host außerhalb der Grenzwerte (Ursachen/Allemativen dokumentiert), F4 nicht abnahmefähig**; **P04-06 und später gesperrt** |
| 05–12 | Module, Bot-Engine, Migration, Tests, Installer, Abnahme | Gesperrt bis zur jeweiligen Freigabe |

> **Phase-Grenze:** Nach der Architekturprüfung folgen Entwürfe. Verbindliche Technologiewahl:
> Tauri 2 + Rust, React/TypeScript, Node.js/Discord.js, SQLite, Ollama/Halo
> unverändert. Es wurde **keine** FHCC-5.0-App produktiv installiert, **keine**
> Daten migriert, **kein** produktiver Bot angebunden und **kein** Release
> veröffentlicht. Die bestehende FHCC-4.2-Installation blieb unverändert.
> Die Designabnahme und alle produktiven Schritte bleiben offen.

- **Bestandsversion:** FHCC 4.2.1-test.7 (installierte App aus `app.asar` verifiziert)
- **Neues Repository:** <https://github.com/fallenangelsys/FHCC-5.0> (öffentlich)
- **Arbeitsstand:** `main` mit Phase 01–03 (Merge-Commit `1e1a1d5`), P04-02 (F2-abgenommen, Grundlage `9d6dd58`), P04-03 (F3-teilabgenommen, Grundlage `c2ea925`) und P04-04 (F3-abgenommen, Merge-Commit `10b7990`); P04-05 StarryNight und Animationen auf dem Branch `feat/phase-04-p04-05-starrynight-animationen` umgesetzt und als Draft-PR #25 zur unabhängigen Kontrolle vorgelegt; Nachbesserung 01 (Variante B) mit nativer Fensterzustandserkennung, erweiterter Messmethodik, 1-h-Soak und Sichtprüfung eingearbeitet (F4-Abnahme ausstehend; P-08 behoben; native Budgets P-01/P-04 bleiben außerhalb der Grenzwerte, Ursachen/Allemativen offen ausgewiesen); P04-06+ gesperrt
- **Abschlussbericht Phase 03:** [reports/PHASE-03-ABSCHLUSS.md](reports/PHASE-03-ABSCHLUSS.md)
- **Verbindlicher Design-Master:** [design/design-master/](design/design-master/README.md) (Original-HTML, unverändert, klickbare Vorschau)
- **Analyse des Masters:** [docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md](docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md)
- **Designvergleich (alt ↔ Master):** [reports/phase-04/DESIGNVERGLEICH.md](reports/phase-04/DESIGNVERGLEICH.md)
- **Überarbeiteter Phase-04-Plan:** [docs/FHCC-5.0-PHASE-04-PLAN.md](docs/FHCC-5.0-PHASE-04-PLAN.md)
- **Prüfplan Phase 04:** [docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md](docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md)
- **Überholte Vorschau (nur Historie):** [design/phase-04-preview/](design/phase-04-preview/README.md)
- **Abschlussbericht Phase 01–02:** [reports/PHASE-01-02-ABSCHLUSS.md](reports/PHASE-01-02-ABSCHLUSS.md)
- **Phase-02-Nachkorrektur:** [reports/PHASE-02-NACHKORREKTUR.md](reports/PHASE-02-NACHKORREKTUR.md)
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

### Phase 03 – Anwendungsarchitektur und technisches Fundament

| Dokument | Inhalt |
| --- | --- |
| [docs/architecture/FHCC-5.0-ARCHITEKTUR.md](docs/architecture/FHCC-5.0-ARCHITEKTUR.md) | Gesamtarchitektur, Schichten A–G, Kommunikationsweg, Repository-Struktur (mit Diagrammen) |
| [docs/architecture/DESKTOP-CLIENT.md](docs/architecture/DESKTOP-CLIENT.md) | Tauri-2/Rust-Client: Start, Fenster, Tray, Kommandos, Sicherheit, Build |
| [docs/architecture/FRONTEND.md](docs/architecture/FRONTEND.md) | React/TypeScript-Frontend, Zustandsmodell, Seiten, Grenzen |
| [docs/architecture/FHCC-ENGINE.md](docs/architecture/FHCC-ENGINE.md) | Synthetische Test-Engine: Start, Lebenszyklus, Endpunkte, spätere Produktiv-Engine |
| [docs/architecture/IPC-API-CONTRACTS.md](docs/architecture/IPC-API-CONTRACTS.md) | Verfahrensvergleich, Protokoll v1, Endpunkte, Fehlercodes, Verbindungsdaten |
| [docs/architecture/PROCESS-LIFECYCLE.md](docs/architecture/PROCESS-LIFECYCLE.md) | Prozessmodelle, Zustandsmaschine, Szenarien A–J (mit Diagramm) |
| [docs/architecture/SECURITY.md](docs/architecture/SECURITY.md) | Tauri-Härtung, CSP, Navigation, IPC-Schutz, Credential-Schutz, Lieferkette |
| [docs/architecture/MODULE-SYSTEM.md](docs/architecture/MODULE-SYSTEM.md) | Zentrale Registrierung der 33 fachlichen Module, Deskriptorvertrag |
| [docs/architecture/DATA-LAYER.md](docs/architecture/DATA-LAYER.md) | SQLite-Nachweis, Konfigurationsspeicher, Protokolle, Datenverzeichnisse |
| [docs/architecture/CREDENTIALS.md](docs/architecture/CREDENTIALS.md) | DPAPI-Konzept, Benutzerbindung, spätere Migration und Rotation |
| [docs/architecture/CONFIGURATION.md](docs/architecture/CONFIGURATION.md) | Versioniertes Konfigurationsmodell, Atomik, Entwurf vs. bestätigt |
| [docs/architecture/ERROR-STATUS-MODEL.md](docs/architecture/ERROR-STATUS-MODEL.md) | Statusdimensionen, Fehlerobjekte, Retry-Regeln, Benutzertexte |
| [docs/architecture/MIGRATION-PLAN.md](docs/architecture/MIGRATION-PLAN.md) | Technischer Plan der späteren Datenübernahme (keine Migration in Phase 03) |
| [docs/architecture/TEST-STRATEGY.md](docs/architecture/TEST-STRATEGY.md) | Testpyramide, Nachweise, bekannte Testgrenzen |
| [docs/architecture/ARCHITEKTUR-ENTSCHEIDUNGEN.md](docs/architecture/ARCHITEKTUR-ENTSCHEIDUNGEN.md) | ADR-0001 bis ADR-0012 und offene Architekturentscheidungen |
| [reports/PHASE-03-ABSCHLUSS.md](reports/PHASE-03-ABSCHLUSS.md) | Abschlussbericht mit allen 23 Pflichtpunkten |
| [reports/phase-03/](reports/phase-03/) | Rohnachweise: praktische Windows-Prüfung, Screenshots, SQLite-Kompatibilität |
| [reports/screenshots/phase03-desktop/](reports/screenshots/phase03-desktop/) | 32 Aufnahmen der technischen Testoberfläche (synthetische Daten) |

### Phase 04 – Verbindlicher Design-Master, P04-02 und P04-03

| Dokument | Inhalt |
| --- | --- |
| [design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html](design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html) | **Verbindlicher Design-Master** (Original-HTML des Owners, unverändert, SHA-256 `44ee7baa…c202d`); selbst die klickbare Vorschau |
| [design/design-master/README.md](design/design-master/README.md) | Integrität, Öffnen über `scripts/serve-design-master.mjs`, Inhalt, Befunde, Lizenzen |
| [docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md](docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md) | Vollständige Analyse: Layout, Navigation, Farben/Schemes, Typografie, Icons, Modulkarten, Favoriten, 105 Register, Animationen, alle 93 JavaScript-Funktionen, Responsive, Datenschutz |
| [reports/phase-04/DESIGNVERGLEICH.md](reports/phase-04/DESIGNVERGLEICH.md) | Vollständiger Vergleich überholte Vorschau ↔ Master (V-01 bis V-44, historischer Namensraum), nicht übernommene Alt-Elemente, Abweichungen A-01 bis A-11 |
| [reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md](reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) | Abgleich aller 33 Module mit Registry/Funktionsmatrix: 3 Titel, 31 Gruppen, 31 Felderzahlen (458 statt 521), 33 Beschreibungen weichen ab (A-01) |
| [docs/FHCC-5.0-PHASE-04-PLAN.md](docs/FHCC-5.0-PHASE-04-PLAN.md) | Überarbeiteter Plan: F0 bis F7, Owner-Entscheidungen A-01 bis A-11, Auflagen AUD-01 bis AUD-05, P04-00 bis P04-12, Leistungsbudget, T-01/T-02; **F2-Abnahme P04-02, F3-Teilabnahme P04-03, F3-Abnahme P04-04 und Freigabe/Ausarbeitung P04-05 dokumentiert (§3.4–§3.6); P04-06+ gesperrt** |
| [docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md](docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) | Prüfplan mit Statusregeln, Namensräumen (VIS-01..VIS-08, V-01..V-44), 51/51 Master-Baseline bestanden, 4 Befunde, 6 nicht durchgeführte Prüfungen, App-Prüfungen offen |
| [reports/phase-04/F0-ABSCHLUSSBERICHT.md](reports/phase-04/F0-ABSCHLUSSBERICHT.md) | Abschlussbericht zu den F0-Auflagen: Entscheidungen, AUD-01 bis AUD-05, Nachweise, offene Punkte |
| [reports/phase-04/FELDABDECKUNGSMATRIX.md](reports/phase-04/FELDABDECKUNGSMATRIX.md) | AUD-01: alle 521 Katalogfelder einzeln (Modul, Ansicht, Arbeitspaket, Datenquelle); maschinenlesbar in `feldabdeckung.json` |
| [reports/phase-04/THEME-REFERENZ.md](reports/phase-04/THEME-REFERENZ.md) | AUD-04: alle sieben Themes, Kontrastwerte, Darstellungsunterschiede, Befunde |
| [reports/phase-04/design-master-checks.json](reports/phase-04/design-master-checks.json) | Maschinelle Master-Nachweise (51 Prüfungen, Kontrast, Responsive, Determinismus, Befunde) |
| [reports/phase-04/P04-02-PRUEFBERICHT.md](reports/phase-04/P04-02-PRUEFBERICHT.md) | P04-02 Design-Tokens: Ergebnis, Kontrast A-11, Nachweise, Befunde; **F2 am 19.12.2026 abgenommen** |
| [reports/phase-04/P04-03-PRUEFBERICHT.md](reports/phase-04/P04-03-PRUEFBERICHT.md) | P04-03 Theme-Mechanik: Änderungen, Tests, Risiken, Screenshots, GitHub-/CI-Nachweise; **F3-Teilabnahme am 20.12.2026 erteilt** (Grundlage `c2ea925`) |
| [reports/phase-04/theme-mechanik-checks.json](reports/phase-04/theme-mechanik-checks.json) | Maschinelle Theme-Nachweise: 13/13 Prüfungen, 7 Schemes × 52 Variablen + Scrim, Bewegungs-/Reduced-Motion-/Einstellungs-/Offline-/Lade-/Netzwerkprüfung |
| [reports/phase-04/P04-04-PRUEFBERICHT.md](reports/phase-04/P04-04-PRUEFBERICHT.md) | P04-04 Komponentenbibliothek: Prüfbericht, Komponentenmatrix und Nachweise; **F3 am 20.12.2026 durch Owner abgenommen** (Grundlage `d1dd798`), PR #24 in `main` gemergt (Merge-Commit `10b7990`) |
| [reports/phase-04/P04-05-PRUEFBERICHT.md](reports/phase-04/P04-05-PRUEFBERICHT.md) | P04-05 StarryNight und Animationen: Prüfbericht, Master-Abdeckung, Zustands-/Testmatrix, Bridge-Grenzen, Umfangsprüfung, Owner-Entscheidungen; **als Draft-PR #25 zur unabhängigen Kontrolle vorgelegt, F4-Abnahme ausstehend; Nachbesserung 01 (Variante B) im [Nachbesserungsbericht](reports/phase-04/P04-05-NACHLESSERUNG-01.md)** |
| [reports/phase-04/P04-05-NACHLESSERUNG-01.md](reports/phase-04/P04-05-NACHLESSERUNG-01.md) | Nachbesserungsbericht 01: Ursachenanalyse und Messmethodik, native Fensterzustandserkennung (SN-REV01/02), visuell gleichwertige Optimierung, finale native Messung inkl. 1-h-Soak, Sichtprüfung, Regression, Prüftabelle SN-REV01–12/P-01–08; **P-01/P-04 weiterhin außerhalb der Grenzwerte, P-08 behoben** |
| [reports/phase-04/starrynight-checks.json](reports/phase-04/starrynight-checks.json) | Maschinelle StarryNight-Nachweise: 31/31 Prüfungen, 11 Vergleichspaare App ↔ Master (0 abweichende Pixel), 273 Kontrastmessungen, deterministische Screenshots, keine externen Netzwerkanfragen |
| [reports/phase-04/animation-budget.json](reports/phase-04/animation-budget.json) | Native Leistungsmessung des Release-Builds (Tauri/WebView2): Rohwerte je Lauf, Median, Umgebung und Soll-Ist zu P-01..P-08; offene Nachweise und etwaige Budgetüberschreitungen ausgewiesen |
| [reports/screenshots/starrynight/manifest.json](reports/screenshots/starrynight/manifest.json) | 35 Screenshots (7 Themes, Animation aus, Reduced Motion, 4 Größen, 11 App-/Master-Himmelvergleiche) mit Manifest und Galerie; siehe [Galerie](reports/screenshots/starrynight/index.html) |
| [reports/screenshots/theme-mechanik/](reports/screenshots/theme-mechanik/index.html) | 7 Theme-Screenshots der gebauten Oberfläche + Einstellungsseite + Offline-/Ladeanzeige (1440 × 900, lokale Prüf-Bridge, Manifest mit SHA-256) |
| [reports/phase-04/TOKEN-MATRIX.md](reports/phase-04/TOKEN-MATRIX.md) | Vollständige Token-Matrix mit Quellzeilen (7 Schemes × 52 Farbwerte, Basistokens, Skalen, Typografie, Fokus, Bewegung) |
| [reports/phase-04/design-token-checks.json](reports/phase-04/design-token-checks.json) | Maschinelle Token-Nachweise (15/15 Prüfungen inkl. 7 Scrim-Werte gegen den Master, Kontrast, 364 Variablen, 7 Screenshots) |
| [reports/phase-04/token-vorschau/index.html](reports/phase-04/token-vorschau/index.html) | Token-Vorschau P04-02 (7 Schemes, keine Komponentenabnahme); Vergleichsgalerie: [reports/screenshots/design-tokens/](reports/screenshots/design-tokens/index.html) |
| [reports/screenshots/design-master/](reports/screenshots/design-master/index.html) | 25 Referenzaufnahmen des Masters (alle sieben Themes, deterministischer Modus) mit Galerie und Manifest |
| [reports/screenshots/designvergleich/](reports/screenshots/designvergleich/index.html) | Vergleichsgalerie: überholte Vorschau ↔ Master |
| [design/phase-04-preview/](design/phase-04-preview/README.md) | **Überholte Vorschau** mit Banner gekennzeichnet, nur historischer Nachweis; keine Implementierungsgrundlage |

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
├── apps/
│   ├── desktop/               Tauri-2-App: React-Frontend (src/) + Rust (src-tauri/)
│   └── engine/                synthetische Node.js-Test-Engine (Phase 03, nur Testmodus)
├── packages/                  shared, contracts, configuration, diagnostics (npm-Workspaces)
├── docs/                      Phase-01/02-Dokumentation
├── docs/architecture/         Architekturdokumente und ADRs (Phase 03)
├── design/design-master/      Verbindlicher Design-Master (Original-HTML, unverändert)
├── design/phase-04-preview/   Überholte Phase-04-Vorschau (nur Historie, Banner)
├── research/                  Project-Phoenix-Recherche, Quellen, Inventar-JSON
├── prototypes/
│   ├── shared/                data.json, SPEC.md (gemeinsamer Standard)
│   ├── electron/              Kandidat A: Electron 45.8.2
│   ├── tauri/                 Kandidat B: Tauri 2.13.1
│   └── gpui/                  Kandidat C: Rust + GPUI 0.3.0
├── scripts/                   Secret-Scan, Prüfungen, Benchmarks, Screenshots
├── tests/                     Repository-Tests (Struktur, Parität, Scanner, Doku), tests/phase03/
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
npm run verify            # Syntax, JSON, Lint, Doku, Tests, Secret-Scan
npm run verify:phase03    # zusätzlich Typprüfung, Vitest, Prozess-/IPC-Tests, Rust-Tests

# Prototypen (Release; Build-Ausgaben bleiben lokal)
cd prototypes/electron && npm ci && npm run build
cd prototypes/tauri    && npm ci && npm run build     # benötigt Rust stable + WebView2
cd prototypes/gpui     && cargo build --release       # benötigt Rust >= 1.100

# Messungen und Screenshots (nur gebaute Release-Artefakte)
node scripts/benchmarks.mjs
node scripts/screenshots.mjs

# Phase-03-Anwendung (Release-EXE ohne Installer, bleibt lokal)
npm run build:app                    # Frontend + fhcc5-desktop.exe mit custom-protocol
node scripts/phase03-practical.mjs   # praktische Windows-Prüfung (isoliertes Temp-Verzeichnis, synthetische Engine)
```

```bash
# Design-Master und Galerien lokal bereitstellen (nur 127.0.0.1:4176)
node scripts/serve-design-master.mjs      # http://127.0.0.1:4176/ -> Original-Master
node scripts/check-design-master.mjs      # 51 Prüfungen, 4 Befunde, 25 Referenzaufnahmen (deterministisch, 7 Themes)
node scripts/audit-design-master-modules.mjs  # Abgleich der 33 Module mit dem Funktionskatalog
node scripts/build-field-coverage.mjs    # AUD-01: Abdeckungsmatrix der 521 Katalogfelder
node scripts/check-version-policy.mjs    # AUD-03: dynamische Versionsquelle/Guard
node scripts/build-theme-reference.mjs   # AUD-04: Theme-Referenz aus den Nachweisen

# Überholte Vorschau (nur Historie) erzeugen
node scripts/build-phase04-preview.mjs
```

> **Offene praktische Prüfungen (übernommen als T-01/T-02 in Phase 04):**
> echte Windows-DPI-Skalierung 125/150 % (geprüft wurden WebView-Zoomstufen auf
> einem 100-%-Display) und der manuelle Sichtblick auf Tray-Symbol und -Menü
> (die UIA-Automatisierung findet unter Windows 11 keine Taskleisten-Elemente).
> Siehe [Phase-04-Plan](docs/FHCC-5.0-PHASE-04-PLAN.md) Abschnitt 5.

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
- Phase 03: Die lokale Test-Engine bindet nur an `127.0.0.1`, verlangt pro
  Start einen zufälligen Bearer-Token sowie Request-ID und Protokollversion;
  das Frontend erhält den Token nie und hat keine direkte Engine-Verbindung.
- Phase 03 enthält keine produktiven Tokens, keine Discord-Verbindung und
  keine produktive Datenbank; alle Nachweise nutzen synthetische Daten.
- Meldung von Sicherheitsbefunden: siehe [SECURITY.md](SECURITY.md).

## Lizenz

Die Projektlizenz für FHCC 5.0 ist **noch nicht festgelegt**; die Entscheidung
liegt beim Owner. Bis dahin gelten alle Rechte vorbehalten. Die verwendeten
Fremdbibliotheken (Electron: MIT; Tauri: MIT/Apache-2.0; GPUI: Apache-2.0)
behalten ihre eigenen Lizenzhinweise.

© 2026 FALLEN HEAVEN · *Wo gefallene Engel landen.*
