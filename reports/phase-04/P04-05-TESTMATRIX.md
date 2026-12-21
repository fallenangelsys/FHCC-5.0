# P04-05 – Test- und Nachweis-Matrix

Stand: 20.12.2026 · Phase 04 · Basis `45cfe6390f224dfc7db66a7a01f9c8af9a726e4e` ·
Branch `feat/phase-04-p04-05-starrynight-animationen`

## 1. Automatisierte Tests

| Prüfblock | Umfang | Ergebnis | Nachweis |
| --- | --- | --- | --- |
| TypeScript/Typecheck | `npm run typecheck` (Node-Build + Desktop-`tsc --noEmit`, Strict-Modus) | **bestanden** | lokaler Lauf 20.12.2026 |
| Vitest Unit | 12 Dateien, **115/115 Tests**; davon `StarryNight.test.tsx` **12 Tests** | **bestanden** | `npm run test:unit` |
| StarryNight-Tests | Master-Formel/Determinismus, 4 Twinkle-Ebenen, 4 WAAPI-Sternschnuppen, Master-Dauern 3–5 s/3–6 s, Keyframes, genau eine Folgekette, Theme-Wechsel, Aus/Ein, Sichtbarkeit, Resize/DPR, StrictMode/Cleanup, Fehlerzustände, dekorativ | **bestanden** | `apps/desktop/src/StarryNight.test.tsx` |
| Node-Tests | bestehende Suite `npm test` (`tests/*.test.mjs`) | **bestanden** (30/30; im `npm run verify`-Lauf bestätigt) | lokaler Lauf |
| Prozess-Tests | `npm run test:process` (`tests/phase03/*.test.mjs`) | **5/5 bestanden** | lokaler Lauf |
| Browser-/Animationsprüfung | `npm run starrynight:check`: **31/31 Prüfungen** | **bestanden** | [`starrynight-checks.json`](starrynight-checks.json) |
| Statische Prüfungen | `ANIM-STATIC-01..06`: Master-Integrität, Dateien vorhanden, keine zweite Ablage/RAF/Zeitgeber/externe URL, nur ThemeProvider/Tokens, Master-Animationsregeln, Lizenzhinweise | **6/6 bestanden** | `starrynight-checks.json` |
| Browser-Animation | `ANIM-01..09`, `ANIM-11..16`, `ANIM-21..24`, `ANIM-ERR-01`: Initialisierung, Formel, DPR, Twinkle-Keyframes, Sternschnuppen, 7 Themes, Live-Theme-Wechsel, Aus/Ein, reduzierte Bewegung (inkl. Laufzeitwechsel), Sichtbarkeit, Minimierungssimulation, Größen, Resize-Entprellung, DPR 1,5, dekorativ, Determinismus, DOM-Wachstum, keine Netzwerkanfragen, keine Konsolenfehler | **bestanden** | `starrynight-checks.json` |
| Screenshot-Vergleich App ↔ Master | `VIS-APP-MASTER`: 7 Themes × 1440 × 900 plus Base in 4 weiteren Größen = 11 Paare; Toleranz ≤ 4/255 Kanal, ≤ 0,10 % gesamt, ≤ 0,20 % je Bereich | **11/11 bestanden; 0 abweichende Pixel; Galaxy max. Kanaldifferenz 1** | `starrynight-checks.json`, `P04-05-screenshot-repro.json` |
| Kontrast über dem Himmel | `VIS-02/A-11`: 7 Themes × 4 Routen × 3 Animationsphasen (0/1250/2500 ms), **273/273**; Median ≥ 4,5:1 und ≥ 99 % der Pixel über Schwelle; `min`/`p01` separat | **0 Fehler; kleinster Median 5,37:1 (Sky), kleinster p01 4,65:1** | [`P04-05-kontrastmessungen.json`](P04-05-kontrastmessungen.json) |
| Screenshots | 35 PNGs: 7 Theme-Gesamtansichten, Animation aus, Reduced Motion, 4 Größen, 11 App-Himmel, 11 Master-Himmel; Manifest + Galerie | **vollständig** | `reports/screenshots/starrynight/` |
| Reproduzierbarkeit | Zwei aufeinanderfolgende Läufe: Base und Orange byte-identisch | **bestanden** | `P04-05-screenshot-repro.json` |
| Native Leistungsmessung | `node scripts/measure-animation-budget.mjs`: 3 × 60 s an, 3 × 60 s aus, je 1 × 60 s Reduced-Motion und minimiert; 10 s Aufwärmen; 1-s-Proben; GPU parallel; rAF 5 s; Theme-Reaktion | **11 von 21 Prüfungen bestanden, 10 überschritten/nicht erfüllt**: P-02/P-03 kurzfristig bestanden, P-06 bestanden; P-01 (CPU 12,23 %/18,57 %, aus 0,78 %), P-04 (GPU 13,43 %/46,68 %), P-05 (Frame-P95 20,5 ms), P-07 (CPU 1,10 %), P-08 (native Minimierung lief weiter, CPU 11,43 %, GPU 5,31 %) | [`animation-budget.json`](animation-budget.json), [Prüfbericht](P04-05-PRUEFBERICHT.md) §7 |
| Tauri-Release-Build | `npm run build:app`, WebView2 159.0.4402.72, Radeon 780M | **gebaut** | EXE `apps/desktop/src-tauri/target/release/fhcc5-desktop.exe`, Größe/SHA-256 in `animation-budget.json` |

## 2. Native Messung – Ablauf und Grenzen

- Test-Engine (`node apps/engine/dist/main.js --test-mode`) und Release-EXE
  werden je Lauf getrennt gestartet; das UI liest `appearance.motion` über die
  echte Engine-Brücke.
- Das Fenster wird auf 1280 × 820 gestartet. Die tatsächliche Layoutbreite ist
  wegen der vertikalen Scrollbar 1265 px (Sky 1265 × 820, 260 Sterne). Die
  Messung verwendet die tatsächliche Fläche und weist sie aus.
- Der Host hat systemweit `prefers-reduced-motion: reduce` aktiv (vor der
  Emulation ausgelesen und dokumentiert). Die Windows-Systemeinstellung wurde
  **nicht** verändert. Für „Animation an“ und „Animation aus“ wird die
  Medienpräferenz in der WebView2 über CDP auf `no-preference` emuliert; der
  Reduced-Motion-Lauf verwendet `reduce`; der Aus-Modus wird zusätzlich über
  die gespeicherte App-Einstellung `appearance.motion=false` gemessen.
- Die 60-s-Fenster werden mit 1-s-Proben für CPU/Working Set/Private Bytes
  erfasst (CPU aus `Win32_Process`-Zeitdeltas; 55–56 gültige Proben je 60 s
  wegen Abfrageoverhead); GPU-Speicher und GPU-Auslastung laufen parallel als
  kontinuierliche 1-s-`Get-Counter`-Proben für die Prozessbaum-PIDs. Die
  Test-Engine ist nicht Teil der App-Prozesssumme. Der native Minimiert-Lauf
  zeigt, dass WebView2 nach `ShowWindow(6)` weiter `document.hidden=false`
  meldet und die Animation nicht pausiert (Befund P04-05-B01).
- **Nicht durchgeführt/offen:** 1-h-Soak (P-02), separate native Prüfung der
  Windows-Systempräferenz ohne Emulation (P-07; Host-Präferenz und emulierter
  Reduced-Motion-Lauf liegen vor), Dialog-/Akzent-Teil der früheren
  Benchmark-Suite (P-06), echte Windows-DPI-Skalierung 125 %/150 % (T-02),
  manuelle Tray-Sichtprüfung (T-01), Screenreader (ACC-10).

## 3. Prüf-ID-Abdeckung

| Bereich | IDs | Status |
| --- | --- | --- |
| Statisch | `ANIM-STATIC-01..06` | 6/6 bestanden |
| Modell/Initialisierung | `ANIM-01..06` | bestanden (Browser + Unit-Tests) |
| Laufzeit/Interaktion | `ANIM-07..09`, `ANIM-11..16`, `ANIM-21..24`, `ANIM-ERR-01` | bestanden (Browser/Simulation; native Aspekte siehe Messung) |
| Determinismus | `ANIM-22` (App-Screenshots), `AUD-02` | byte-identisch; Testmarker im Browser/Unit-Test |
| Visueller Vergleich | `VIS-APP-MASTER` (Himmel-Ebene) | 11/11 bestanden; vollständiger UI-Vergleich offen |
| Kontrast | `VIS-02/A-11` | 273/273 bestanden; spätere App-Positionen offen |
| Leistung | `P-01..P-08` | nativer Lauf in `animation-budget.json`; offene Nachweise ausgewiesen |
| Gesamtsuite | `npm run verify` | lokaler Lauf vor Commit; CI mit Draft-PR ausstehend |

## 4. Nachtrag Nachbesserung 01 (21.12.2026)

Die Tabellen in Abschnitt 1–3 halten den ursprünglichen Prüfstand fest. Nach
Variante B wurden alle einschlägigen Prüfungen erneut ausgeführt; die
Unit-Suite umfasst jetzt **118 Tests in 12 Dateien** (vorher 117), davon
**14 StarryNight-Tests** (vorher 12; neu `SN-REV02` und `SN-REV01/02`). Die
Rust-Suite umfasst **22 Tests** (neu zwei Fensterzustands-Tests). Es wurden
keine bestehenden Tests entfernt, abgeschwächt oder umdefiniert; historische
IDs (`ANIM-STATIC-01..06`, `ANIM-01..24`, `ANIM-ERR-01`, `VIS-APP-MASTER`,
`VIS-02/A-11`, `P-01..P-08`) bleiben unverändert. `ANIM-14` bleibt die
historische Browser-Simulation; die native Minimierung wird zusätzlich über
`animation-budget.json` (P-08, Läufe `hidden`, `tray`, `restore`) belegt.

| Bereich | Neue/aktualisierte Nachweise |
| --- | --- |
| Native Fensterzustände | Rust-Tests `window_activity_*`; Vitest `SN-REV02` (Controller: nativer Zustand, Idempotenz, schnelle Wechsel) und `SN-REV01/02` (Komponente: ein Listener unter StrictMode, Initialzustand, Fokusverlust, Cleanup); native P-08-Läufe |
| Frontend-Bridge | `desktop.test.ts`: Zod-Validierung von `getWindowActivity`; Mock-API erweitert |
| Messmethodik | `measure-animation-budget.mjs`/`measure-animation-window.ps1`: Rollen, WMI-CPU-Gegenprüfung, GPU-Engines, ded./shared GPU-Speicher, Umgebung/Hintergrundlast, native Reduced Motion, Restore/Tray, Dialogreaktion, 1-h-Soak |
| StarryNight | `npm run starrynight:check`: 31/31; 35 Screenshots; 11 Master-Vergleiche (0 abweichende Pixel); 273 Kontraste; Wiederholung byte-identisch |
| Regression | `npm run verify`, `npm run typecheck`, `npm run test:unit` (118/118), `npm run test:process` (5/5), `npm run test:rust` (22/22), `npm run theme:check`, `npm run components:check`, `npm run verify:phase03`, `npm run build:app` |

Vollständige Ergebnisse, Rohdatenreferenzen, Sichtprüfung und die
Prüftabelle SN-REV01–12/P-01–08 stehen im
[Nachbesserungsbericht](P04-05-NACHLESSERUNG-01.md).
