# P04-04 – Prüfstand für die erneute unabhängige Kontrolle

Stand: 20.12.2026 · Basis `main` = `c2ea925b115af58cc23719ecd6dc46913f1ebaed` ·
Branch `feat/phase-04-p04-04-komponentenbibliothek` (vorhandener
P04-04-Review-Branch, Ausgangsstand `ffe87d0`; PR #24 am 20.12.2026 gemergt,
Merge-Commit `10b7990`) · **P04-04 nachgebessert; Owner-Entscheidungen
verbindlich als Option A bestätigt; unabhängige Gegenprüfung abgeschlossen
(technisch bestätigt); redaktionelle Auflagen umgesetzt; Owner-Abnahme am
20.12.2026 erteilt (Grundlage `d1dd798`); [Abnahmebericht](P04-04-ABNAHMEBERICHT.md),
[Abnahmevorlage](P04-04-ABNAHMEVORLAGE.md) und
[Owner-Abnahme](P04-04-OWNER-ABNAHME.md) liegen vor; P04-05+ gesperrt.**

Dieser Index bündelt die Nachweise für die erneute unabhängige Kontrolle.
Alle Pfade sind relativ zu `reports/phase-04/` bzw. wie angegeben.

| Nr. | Anforderung | Bereitgestellter Nachweis | Status |
| --- | --- | --- | --- |
| 1 | Vollständiger Git-Diff, alle neuen Dateien | [P04-04-GIT-DIFF.patch](P04-04-GIT-DIFF.patch) (Text-Patch inkl. neuer Dateien; Binärdateien als Binary-Diff; Datei selbst und Manifest nicht im Patch) · [P04-04-DATEIMANIFEST.json](P04-04-DATEIMANIFEST.json) (Größe/SHA-256 der P04-04-Dateien) · [P04-04-UMFANGSAUDIT.md](P04-04-UMFANGSAUDIT.md) | bereitgestellt |
| 2 | Vollständige Komponentenquellen, Tests, Prüfskripte, Matrizen, Nachweise | `apps/desktop/src/components/ui-kit/` (10 Dateien), `apps/desktop/src/pages/ComponentsPage.tsx`, `apps/desktop/src/Komponenten.test.tsx` (12 Tests), `scripts/check-components.mjs`, `scripts/check-component-reproducibility.mjs`, `scripts/lib/component-check-validation.mjs`, `tests/p04-04-component-check.test.mjs` (3 Tests), [KOMPONENTENMATRIX.md](KOMPONENTENMATRIX.md), [P04-04-PRUEFBERICHT.md](P04-04-PRUEFBERICHT.md), [P04-04-ZUSTANDSMATRIX.md](P04-04-ZUSTANDSMATRIX.md), [komponenten-checks.json](komponenten-checks.json), [P04-04-kontrastmessungen.json](P04-04-kontrastmessungen.json), [P04-04-screenshot-repro.json](P04-04-screenshot-repro.json) | vollständig im Arbeitsbaum/Branch |
| 3 | 16 Screenshots, Manifest, Galerie, Reproduzierbarkeit | `reports/screenshots/komponenten/`: 7 Themes (je 1440×4275), `dialog-base`, `flyout-base` (je 1440×900), 7 Zustandsaufnahmen (`state-hover-base`, `state-focus-upload-base`, `state-disabled-base`, `state-error-base`, `state-loading-base`, `state-empty-base`, `state-toast-base`), `manifest.json` (SHA-256/Größe), `index.html`; zwei aufeinanderfolgende Läufe: **16/16 byte-identisch** ([Repro-JSON](P04-04-screenshot-repro.json)) | bereitgestellt |
| 4 | Abdeckung/Abweichungsmatrix gegenüber dem Design-Master | [P04-04-MASTER-ABDECKUNG.md](P04-04-MASTER-ABDECKUNG.md): vollständige Abweichungsmatrix je Komponente, korrigierte Dialog-Radius-Kaskade (final 24 px), angeglichene Werte; [P04-04-OWNER-ENTSCHEIDUNGEN.md](P04-04-OWNER-ENTSCHEIDUNGEN.md) mit am 20.12.2026 verbindlich als Option A bestätigten Punkten und Vergleichsaufnahmen unter `reports/screenshots/komponenten-owner-vergleich/` | bereitgestellt; Pixelvergleich VIS-06/08 auf App-Ebene offen |
| 5 | Alle Varianten und Zustände inkl. Fehler, Laden, Fokus, deaktiviert | [P04-04-ZUSTANDSMATRIX.md](P04-04-ZUSTANDSMATRIX.md): je Komponente Std/Hover/Fokus/aktiv/Disabled/Laden/Fehler/Leer, Nachweise in Showcase/Test/Browser/Kontrast/Screenshots; behobene Befunde N-04..N-07/REV-01..REV-15/BEO-01 | bereitgestellt; Nachweislücken benannt |
| 6 | Vollständige Rohdaten der 1.512 Kontrastmessungen | [P04-04-kontrastmessungen.json](P04-04-kontrastmessungen.json): 1.512 Einträge, je Theme 216 (162 Showcase, 5 Dialog, 13 Flyout, 2 Flyout-Hover, 2 Flyout-Fokus, 11 Hover, 11 Fokus, 10 Aktiv), 0 Fehler, min. 4,58:1; je Messung Text, Tag, Klasse, Kontext, Farben, Größe/Gewicht, `ratio`/`ratioRaw`, Grenze, `pass`, `errors`; strenge Normalisierung F2-AUD-01, Transparenz-/Gradient-Fehler; Methode/Browser/Viewport im Kopf | bereitgestellt |
| 7 | Grenzen der Browser-Prüf-Bridge gegenüber Tauri/WebView2 | [P04-04-BRIDGE-GRENZEN.md](P04-04-BRIDGE-GRENZEN.md): simulierte Kommandos, belegte Aussagen, 11 Grenzen (Rust/IPC, Engine, Dateisystem, WebView2, CSP/Custom-Protocol, native Fenster/DPI, Screenreader, Showcase-Positionen, keine endgültige Ansicht, Sichtprüfung, Master-Vergleich) | bereitgestellt |
| 8 | Erhalt aller offenen F3-FOLLOW-, VIS-, ACC- und Performance-Auflagen | [FHCC-5.0-OFFENE-PUNKTE.md](../../docs/FHCC-5.0-OFFENE-PUNKTE.md), [FHCC-5.0-PHASE-04-PRUEFPLAN.md](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md), [CONFIGURATION.md](../../docs/architecture/CONFIGURATION.md) §3; F3-FOLLOW-01/02 offen, F3-FOLLOW-03 umgesetzt; VIS-01..08, ACC-01..12, P-01..08, T-01/T-02, SEC-10 offen | erhalten, keine Abnahme vorweggenommen |
| 9 | Keine unbeabsichtigten Änderungen außerhalb des Arbeitspakets | [P04-04-UMFANGSAUDIT.md](P04-04-UMFANGSAUDIT.md): Änderungen ausschließlich auf dem P04-04-Branch im autorisierten Umfang; `design/`, `packages/`, `apps/engine/`, `apps/desktop/src-tauri/`, CI-Workflows, Token-Artefakte unverändert; Master-Hash unverändert | lokal geprüft; durch unabhängige Gegenprüfung bestätigt; redaktioneller Folge-Commit nur Dokumentation/Patch/Manifest |
| 10 | Commit-/PR-/CI-Nachweis | [P04-04-COMMIT-PR-PLAN.md](P04-04-COMMIT-PR-PLAN.md), [Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md); Commits/Push auf vorhandenem Branch; PR #24 am 20.12.2026 gemergt (Merge-Commit `10b7990`); CI für Head `d1dd798` 6/6 und auf `main` 3/3 erfolgreich | nachgewiesen |
| 11 | Abnahmebericht mit Einzelprüfung und Sichtprüfung aller 7 Themes | [P04-04-ABNAHMEBERICHT.md](P04-04-ABNAHMEBERICHT.md): verbindliche Owner-Entscheidungen Option A, Einzelstatus REV-01..15/N-04..07/BEO-01, Kontrast-/Repro-Auswertung, vollständige Sichtprüfung der 7 Theme-Gesamtaufnahmen, offene Auflagen, umgesetzte redaktionelle Auflagen | bereitgestellt; Gegenprüfung abgeschlossen, Owner-Abnahme erteilt, keine Selbstfreigabe |
| 12 | Abschließende Abnahmevorlage für den Owner | [P04-04-ABNAHMEVORLAGE.md](P04-04-ABNAHMEVORLAGE.md): Gegenstand, bestätigte Nachweise, offene Auflagen, Entscheidungsoptionen; Option „F3-Abnahme erteilt“ am 20.12.2026 bestätigt | abgeschlossen |
| 13 | Owner-Abnahme und finaler Merge-/Abnahmebericht | [P04-04-OWNER-ABNAHME.md](P04-04-OWNER-ABNAHME.md) und [P04-04-MERGE-ABNAHMEBERICHT.md](P04-04-MERGE-ABNAHMEBERICHT.md): Grundlage `d1dd798`, Merge-Commit `10b7990`, Änderungsumfang, Master-Integrität, CI-Nachweise, erhaltene Auflagen | bereitgestellt; Abnahme nur P04-04; P04-05+ gesperrt |

## Offene Auflagen (nicht erledigt, ausdrücklich erhalten)

- **F3-FOLLOW-01:** serverseitige Absicherung gegen Inhaltsänderungen bei
  identischer Revision vor produktiver Modulkonfigurationsspeicherung — offen.
- **F3-FOLLOW-02:** deterministische Tests für Backup-Zwischenfehler, parallele
  Speichervorgänge und Verbindungsabbrüche vor produktiver Freigabe der
  Konfigurationsarchitektur — offen.
- **F3-FOLLOW-03:** umgesetzt (Korrekturen P04-03-Bericht/CONFIGURATION.md §3).
- **VIS-01..VIS-08**, **S-01..S-06**, **ACC-01..ACC-12** (insb. ACC-10
  Screenreader, ACC-11 Zoom), **F-01..F-24**, **R-01..R-06**, **P-01..P-08**,
  **T-01/T-02**, **SEC-10**, echte Tauri-/WebView2-Prüfung — auf App-Ebene
  offen; für P04-04 nur Showcase-Teilnachweise (VIS-02/ACC-07 1.512
  Positionen inkl. Zustände; ACC-01/04/05/06/09/12, F-17/18/19, VIS-06 Teil).
- **Owner-Entscheidungen** zu Fokusmaß, Disabled-Opacity, Dialog-Schließphase
  und BEO-01-Optionen sind am 20.12.2026 **verbindlich als Option A bestätigt**
  ([P04-04-OWNER-ENTSCHEIDUNGEN.md](P04-04-OWNER-ENTSCHEIDUNGEN.md)).
- **Unabhängige Gegenprüfung abgeschlossen** (technisch bestätigt); die beiden
  redaktionellen Auflagen und die VIS-02-Korrektur sind umgesetzt.
  **Owner-Abnahme der Komponenten am 20.12.2026 erteilt** (Grundlage
  `d1dd798`; nur P04-04, keine vollständige App-/Barrierefreiheits-/Performance-
  Abnahme); [Owner-Abnahme](P04-04-OWNER-ABNAHME.md) und
  [Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md) dokumentieren den
  Stand.
- **P04-05 und alle nachfolgenden Arbeitspakete bleiben bis zur gesonderten
  Owner-Freigabe gesperrt.**

## Aktuelle lokale Prüfwerte (20.12.2026)

- `npm run components:check`: **19/19 bestanden** (8 statisch, 11 Browser;
  COMP-STAT-01..08, COMP-BR-01..11); **1.512 Kontrastpositionen**, 0 Fehler,
  min. **4,58:1**; 30 Zustandsproben je Theme (26 interaktive + 4 Flyout) mit
  36 Zustandsmessungen; 16 Screenshots; Rohdaten 1.512 Messungen;
  Nicht-Text-Kontrast Schalter 6,54:1–14,37:1 (ein) / 8,00:1–11,06:1 (aus).
- `node scripts/check-component-reproducibility.mjs`: **OK**, 16/16
  Screenshots byte-identisch über zwei aufeinanderfolgende Läufe; Dateibestand,
  Manifest, Prüfungen und Kontrast stabil.
- Vitest **103/103** (11 Dateien, davon 12 P04-04), Node **30/30** (davon 3
  neue Kontrastvalidierungs-Tests), Prozess **5/5**, `theme:check` **13/13**
  (P04-03-Regression, danach auf committeten Stand zurückgesetzt),
  Typecheck/Build/`npm run verify` grün; Lint 0 Fehler/4 vorbestehende
  Warnungen; Secret-Scan sauber; `check:json` 60 JSON-Dateien gültig.
- Design-Master unverändert: SHA-256 `44ee7baa…c202d`, 348.905 Bytes.
