# P04-04 – Prüfstand für die unabhängige Kontrolle

Stand: 20.12.2026 · Basis `c2ea925b115af58cc23719ecd6dc46913f1ebaed` ·
**P04-04 vorläufig entgegengenommen, fachliche Abnahme/Freigabe nicht
erteilt; P04-05+ gesperrt.** Kein Commit, kein Push, kein Pull Request.

Dieser Index bündelt die 10 Punkte der Vorbereitung zur unabhängigen Prüfung.
Alle Pfade sind relativ zu `reports/phase-04/` bzw. wie angegeben.

| Nr. | Anforderung | Bereitgestellter Nachweis | Status |
| --- | --- | --- | --- |
| 1 | Vollständiger Git-Diff gegenüber `c2ea925`, alle neuen Dateien | [P04-04-GIT-DIFF.patch](P04-04-GIT-DIFF.patch) (Text-Patch inkl. neuer Dateien; Binärdateien als Binary-Diff; Datei selbst und Manifest nicht im Patch) · [P04-04-DATEIMANIFEST.json](P04-04-DATEIMANIFEST.json) (Größe/SHA-256 aller P04-04-Dateien) · [P04-04-UMFANGSAUDIT.md](P04-04-UMFANGSAUDIT.md) (Inventar) | bereitgestellt; Diff-Momentaufnahme, kein Commit |
| 2 | Vollständige Komponentenquellen, Tests, Prüfskripte, Matrix, Prüfnachweise | `apps/desktop/src/components/ui-kit/` (10 Dateien), `apps/desktop/src/pages/ComponentsPage.tsx`, `apps/desktop/src/Komponenten.test.tsx`, `scripts/check-components.mjs`, [KOMPONENTENMATRIX.md](KOMPONENTENMATRIX.md), [P04-04-PRUEFBERICHT.md](P04-04-PRUEFBERICHT.md), [komponenten-checks.json](komponenten-checks.json), [P04-04-kontrastmessungen.json](P04-04-kontrastmessungen.json) | vollständig im Arbeitsbaum |
| 3 | Alle 9 Screenshots, Manifest, Galerie | `reports/screenshots/komponenten/`: `base`, `cotton-candy`, `forest`, `galaxy`, `orange`, `sky`, `sunrise` (je 1440×4122), `dialog-base`, `flyout-base` (je 1440×900), `manifest.json` (SHA-256/Größe), `index.html` (Galerie); Integrität gegen Manifest geprüft | bereitgestellt |
| 4 | Abdeckung jeder Komponente gegenüber dem Design-Master | [P04-04-MASTER-ABDECKUNG.md](P04-04-MASTER-ABDECKUNG.md): 27 geforderte Exporte + StatusDot/RetryAction/Kompatibilität, Master-Referenz, Abdeckungsart, Abweichungen; Klassenabgleich 58 Master-Klassen, 18 Hilfsklassen, 24 Tokens | bereitgestellt; Pixel-/Zustandsvergleich VIS-06/08 offen |
| 5 | Alle Varianten und Zustände inkl. Fehler, Laden, Fokus, deaktiviert | [P04-04-ZUSTANDSMATRIX.md](P04-04-ZUSTANDSMATRIX.md): je Komponente Std/Hover/Fokus/aktiv/Disabled/Laden/Fehler/Leer, Nachweis in Showcase/Test/Kontrast, offene Befunde N-04..N-07 | bereitgestellt; Hover-Kontrast und einzelne Zustands-Screenshots offen |
| 6 | Vollständige Rohdaten der 1.190 Kontrastmessungen | [P04-04-kontrastmessungen.json](P04-04-kontrastmessungen.json): 1.190 Einträge, je Theme 170 (152 Showcase, 5 Dialog, 13 Flyout), 1.064/35/91 gesamt, 0 Fehler, min. 4,58:1; je Messung Text, Tag, Klasse, Kontext, Farben, Größe/Gewicht, `ratio`/`ratioRaw`, Grenze, `pass`; Methode/Browser/Viewport im Kopf | bereitgestellt (Prüfskript um Rohdaten-Ausgabe erweitert; keine App-Änderung) |
| 7 | Grenzen der Browser-Prüf-Bridge gegenüber Tauri/WebView2 | [P04-04-BRIDGE-GRENZEN.md](P04-04-BRIDGE-GRENZEN.md): simulierte Kommandos, belegte Aussagen, 10 Grenzen (Rust/IPC, Engine, Dateisystem, WebView2, CSP/Custom-Protocol, native Fenster/DPI, Screenreader, Showcase-Positionen, keine endgültige Ansicht, Sichtprüfung) | bereitgestellt |
| 8 | Erhalt aller offenen F3-FOLLOW-, VIS-, ACC- und Performance-Auflagen | [FHCC-5.0-OFFENE-PUNKTE.md](../../docs/FHCC-5.0-OFFENE-PUNKTE.md) (O-04, O-19, O-20, O-22, O-23), [FHCC-5.0-PHASE-04-PRUEFPLAN.md](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md), [CONFIGURATION.md](../../docs/architecture/CONFIGURATION.md) §3; F3-FOLLOW-01/02 offen, F3-FOLLOW-03 umgesetzt; VIS-01..08, ACC-01..12, P-01..08, T-01/T-02, SEC-10 offen | erhalten, keine Abnahme vorweggenommen |
| 9 | Keine unbeabsichtigten Änderungen außerhalb des Arbeitspakets | [P04-04-UMFANGSAUDIT.md](P04-04-UMFANGSAUDIT.md): 11 geänderte + neue Dateien nur P04-04/F3-FOLLOW-03/Prüfvorbereitung; `design/`, `packages/`, `apps/engine/`, `src-tauri/` unverändert; Master-Hash unverändert; nichts gestaged | lokal geprüft; unabhängige Bestätigung ausstehend |
| 10 | Nachvollziehbarer Commit- und Pull-Request-Plan | [P04-04-COMMIT-PR-PLAN.md](P04-04-COMMIT-PR-PLAN.md): Branch, 3 Commits mit Pfadlisten/Nachrichten, exakte Git-Schritte, PR-Titel/-Beschreibung, Reviewer-Checkliste, Merge-Regel | bereitgestellt, nicht ausgeführt |

## Offene Auflagen (nicht erledigt, ausdrücklich erhalten)

- **F3-FOLLOW-01:** serverseitige Absicherung gegen Inhaltsänderungen bei
  identischer Revision vor produktiver Modulkonfigurationsspeicherung — offen.
- **F3-FOLLOW-02:** deterministische Tests für Backup-Zwischenfehler, parallele
  Speichervorgänge und Verbindungsabbrüche vor produktiver Freigabe der
  Konfigurationsarchitektur — offen.
- **F3-FOLLOW-03:** umgesetzt (Korrekturen P04-03-Bericht/CONFIGURATION.md §3).
- **VIS-01..VIS-08**, **S-01..S-06**, **ACC-01..ACC-12** (insb. ACC-10
  Screenreader, ACC-11 Zoom), **F-01..F-24**, **R-01..R-06**, **P-01..P-08**,
  **T-01/T-02**, **SEC-10**, echte Tauri-/WebView2- und CI-Prüfung — auf
  App-Ebene offen; für P04-04 nur Showcase-Teilnachweise (VIS-02/ACC-07
  1.190 Positionen; ACC-01/04/05/06/09/12, F-17/18/19, VIS-06 Teil).
- **Unabhängige Kontrolle und Owner-Abnahme der Komponenten** stehen aus.
- **P04-05 und alle nachfolgenden Arbeitspakete bleiben bis zur gesonderten
  Owner-Freigabe gesperrt.**

## Aktuelle lokale Prüfwerte (20.12.2026)

- `npm run components:check`: **13/13 bestanden**; 1.190 Kontrastpositionen,
  min. 4,58:1; 9 Screenshots; Rohdaten 1.190 Messungen.
- Vitest **101/101** (11 Dateien, davon 10 P04-04), Node **27/27**, Prozess
  **5/5**, `theme:check` **13/13** (P04-03-Regression, danach auf committeten
  Stand zurückgesetzt), Typecheck/Build/`npm run verify` grün; Lint 0 Fehler,
  4 vorbestehende Warnungen; `check:docs` **67 Markdown-Dateien/617 relative
  Links** (mit den neuen Prüfstandsdokumenten; 50 Pflichtdateien). `check:json`:
  58 JSON-Dateien gültig.
- Screenshot-/Manifest-Integrität: 9 PNGs, Größen/Hashes in
  `reports/screenshots/komponenten/manifest.json`.
