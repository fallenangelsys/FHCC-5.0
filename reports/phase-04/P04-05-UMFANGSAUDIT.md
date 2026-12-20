# P04-05 – Umfangs- und Unversehrtheitsprüfung

Stand: 20.12.2026 · Basis `45cfe6390f224dfc7db66a7a01f9c8af9a726e4e` (Branch
`feat/phase-04-p04-05-starrynight-animationen`). Alle Pfade sind relativ zum
Repository `FHCC-5.0` (verifizierter Arbeitsordner).

## 1. Ergebnis

- **Keine Änderungen** an Design-Master, `design/`, `packages/`,
  `apps/engine/`, `apps/desktop/src-tauri/` (Quellcode/Konfiguration),
  CI-Workflows, Lock-/Build-Dateien, Prototypen oder produktiven Daten.
- **Design-Master unverändert:** SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes; geprüft durch `ANIM-STATIC-01`, `git diff` und
  `sha256sum`.
- **Altes FHCC-4.2-Projekt unangetastet:** Es wurden keine Dateien oder
  Prozesse außerhalb des verifizierten Repository-Ordners bearbeitet; das
  alte FHCC-4.2-Projekt blieb unberührt.
- **Keine Systemänderung:** keine Änderung der Windows-Einstellung für
  reduzierte Bewegung, keine DPI-/Registry-/Energieänderung, keine
  Installation, keine produktive Discord-Aktion, keine Migration.
- **Keine zweite Ablage:** StarryNight nutzt keine `localStorage`-/
  `sessionStorage`-Schlüssel und keine eigene Theme-Autorität; ThemeProvider
  bleibt alleinige Quelle für Scheme und effektive Bewegung.
- **Keine eigenmächtigen visuellen Animationsänderungen:** CSS/Keyframes,
  Farben, Anzahl und Verhalten folgen dem Master; die Wiederholungsdauer der
  Sternschnuppen wurde auf die Master-Verteilung 3–6 s korrigiert.
- **P04-06+ nicht begonnen:** keine Rahmen-/Navigations-/Modul-/Editor-/
  Studio-/Account-/System-Implementierung.
- **Draft-PR:** P04-05 wird als Draft-PR zur unabhängigen Kontrolle
  vorgelegt; kein Merge, keine Selbstabnahme, keine Freigabe von P04-06+.

## 2. Änderungsinventar gegenüber `45cfe63`

### 2.1 Geänderte Dateien

| Pfad | Zweck |
| --- | --- |
| `apps/desktop/src/App.tsx` | StarryNight-Ebene vor der Shell eingebunden |
| `apps/desktop/src/main.tsx` | `starrynight.css` importiert |
| `apps/desktop/src/styles.css` | `body` auf `--spice-main`/`isolation` und Shell auf `position: relative` für den Hintergrundstapel |
| `package.json` | Skript `starrynight:check` ergänzt |
| `README.md` | P04-04-Status auf Owner-Abnahme/Merge korrigiert; P04-05-Status und Nachweise ergänzt |
| `docs/FHCC-5.0-PHASE-04-PLAN.md` | P04-04-Status korrigiert; §3.6 P04-05-Freigabe/Vorlage; P04-05-Zeile; nächste Schritte |
| `docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md` | Statuszeile, VIS-02/ACC-07/ACC-08/SEC-09/NP-05 aktualisiert |
| `docs/FHCC-5.0-OFFENE-PUNKTE.md` | O-04/O-19/O-20/O-23 korrigiert, O-24 P04-05 ergänzt, Zusammenfassung aktualisiert |
| `docs/architecture/FRONTEND.md` | P04-05-Abschnitt, Verzeichnis, Tests, Grenzen; P04-04-Status korrigiert |
| `CHANGELOG.md` | neuer Eintrag zu P04-05 und P04-04-Statuskorrektur (Historie unverändert) |

### 2.2 Neue StarryNight-Dateien

| Pfad | Zweck |
| --- | --- |
| `apps/desktop/src/components/starrynight/model.ts` | Master-Formeln, Mulberry32, Stern-/Meteor-Erzeugung |
| `apps/desktop/src/components/starrynight/controller.ts` | Lebenszyklus, Canvas/DPR/Resize, Twinkle, WAAPI, Sichtbarkeit, Fehlerzustände, Cleanup |
| `apps/desktop/src/components/starrynight/StarryNight.tsx` | React-Kapselung über `useTheme()` |
| `apps/desktop/src/components/starrynight/starrynight.css` | tokenbasiertes Master-CSS |
| `apps/desktop/src/StarryNight.test.tsx` | 12 Tests |

### 2.3 Neue Prüfwerkzeuge und Nachweise

| Pfad | Zweck |
| --- | --- |
| `scripts/check-starrynight.mjs` | 31 Browser-/Statik-/Vergleichs-/Kontrastprüfungen, Screenshots, Manifeste, Repro |
| `scripts/measure-animation-budget.mjs` | native A/B-/Reduced-/Minimiert-Messung via WebView2-CDP |
| `scripts/measure-animation-window.ps1` | CPU/RAM/GPU-Messfenster (nur lesende Abfragen) |
| `reports/phase-04/starrynight-checks.json` | maschinelle Prüfnachweise |
| `reports/phase-04/P04-05-kontrastmessungen.json` | 273 Kontrastrohmessungen |
| `reports/phase-04/P04-05-screenshot-repro.json` | Wiederholungsnachweis |
| `reports/phase-04/animation-budget.json` | native Leistungsrohwerte, Median, Umgebung, Soll-Ist |
| `reports/phase-04/P04-05-PRUEFBERICHT.md` | Prüfbericht |
| `reports/phase-04/P04-05-MASTER-ABDECKUNG.md` | Master-Abdeckung |
| `reports/phase-04/P04-05-ZUSTANDSMATRIX.md` | Zustandsmatrix |
| `reports/phase-04/P04-05-TESTMATRIX.md` | Testmatrix |
| `reports/phase-04/P04-05-BRIDGE-GRENZEN.md` | Bridge-/Nachweisgrenzen |
| `reports/phase-04/P04-05-UMFANGSAUDIT.md` | dieses Dokument |
| `reports/phase-04/P04-05-OWNER-ENTSCHEIDUNGEN.md` | Bindung an Owner-Entscheidungen |
| `reports/phase-04/P04-05-DATEIMANIFEST.json` | Größen/SHA-256 der P04-05-Dateien (ohne sich selbst) |
| `reports/phase-04/P04-05-GIT-DIFF.patch` | Text-Diff-Momentaufnahme gegenüber `45cfe63` |
| `reports/screenshots/starrynight/` | 35 PNGs, `manifest.json`, `index.html` |

## 3. Prüfung der Unversehrtheit

- `git diff --name-only 45cfe63` enthält ausschließlich die oben genannten
  geänderten/neuen Dateien (inklusive der Nachweis- und Screenshotdateien;
  Binärdateien nur unter `reports/screenshots/starrynight/`).
- `git diff 45cfe63 -- design packages apps/engine apps/desktop/src-tauri` ist
  leer (keine Quell-/Konfigurationsänderung).
- Kein Commit mit P04-06+-Inhalt; keine Änderung an `.github/`.
- Die erzeugte Tauri-Release-EXE liegt unter dem ignorierten Build-Ausgabepfad
  `apps/desktop/src-tauri/target/` und ist kein Bestandteil des Commits.

Die maschinellen Größen- und SHA-256-Angaben stehen in
[`P04-05-DATEIMANIFEST.json`](P04-05-DATEIMANIFEST.json); der Patch in
[`P04-05-GIT-DIFF.patch`](P04-05-GIT-DIFF.patch).
