# FHCC 5.0 – Prüfbericht P04-05 StarryNight und Animationen

Stand: 20.12.2026 · Phase 04 · Basis `45cfe6390f224dfc7db66a7a01f9c8af9a726e4e` ·
Branch `feat/phase-04-p04-05-starrynight-animationen` · **Draft-PR zur
unabhängigen Kontrolle; keine Selbstabnahme, kein Merge, F4-Abnahme ausstehend,
P04-06+ gesperrt**

> **Nachtrag Nachbesserung 01 (21.12.2026):** Dieser Bericht dokumentiert den
> ursprünglichen Prüfstand vor dem Nachbesserungsauftrag und bleibt als
> historischer Nachweis erhalten. Der aktuelle Stand nach Variante B
> (native Fensterzustandserkennung, erweiterte Messmethodik, finale Messung
> inklusive 1-h-Soak, Sichtprüfung, Regression) steht im
> [Nachbesserungsbericht P04-05-NACHLESSERUNG-01.md](P04-05-NACHLESSERUNG-01.md).
> Die dort ausgewiesenen Budgetüberschreitungen P-01/P-04 bleiben offen; die
> frühere P-08-Ursache (`document.hidden=false` bei Minimierung) ist behoben.

## 1. Grundlage, Umfang und Ergebnisüberblick

Der Owner hat P04-05 – StarryNight und Animationen am 20.12.2026 ausdrücklich
freigegeben und den bestehenden Auftrag mit den Owner-Entscheidungen A-01 bis
A-11, den Leistungsbudgets P-01 bis P-08, den Sicherheitsanforderungen und den
Testmatrizen bestätigt. Umgesetzt wurde ausschließlich P04-05 auf dem Branch
`feat/phase-04-p04-05-starrynight-animationen` vom verifizierten Stand
`45cfe63`. Der Design-Master ist unverändert (SHA-256
`44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes). Das alte FHCC-4.2-Projekt (außerhalb dieses Repositories)
blieb unangetastet; es wurden keine Systemeinstellungen geändert.

| Bereich | Ergebnis |
| --- | --- |
| Statische und Browserprüfungen | **31/31 bestanden** ([`starrynight-checks.json`](starrynight-checks.json)) |
| Kontrast über dem Sternenhimmel | **273/273 bestanden**, 0 Fehler; kleinster Median 5,37:1 (Sky), kleinster p01 4,65:1 |
| Screenshots | **35** PNGs + Manifest + Galerie unter `reports/screenshots/starrynight/` |
| Vergleich App ↔ Master (Himmel-Ebene) | **11/11 bestanden**, 0 abweichende Pixel; Galaxy max. Kanaldifferenz 1 |
| Determinismus | Wiederholung Base und Orange **byte-identisch** |
| Unit-Tests | **115/115** in 12 Dateien, davon **12** StarryNight-Tests |
| Typecheck / Build | bestanden; Tauri-Release-EXE gebaut |
| Native Leistungsmessung | **11 von 21 Budgetprüfungen bestanden, 10 überschritten**; P-02/P-03 kurzfristig eingehalten, P-06 bestanden; P-01, P-04, P-05 (p95), P-07 (CPU) und P-08 (Minimierung) überschritten bzw. nicht erfüllt; Details in Abschnitt 7 |
| Offene Nachweise | 1-h-Soak, native Systempräferenz ohne Emulation, Dialog-/Akzent-Benchmark, T-01/T-02, ACC-10 u. a. ausdrücklich offen (Abschnitt 9) |
| Abgrenzung | Draft-PR; **keine Selbstabnahme, kein Merge, keine Freigabe von P04-06+** |

## 2. Umsetzung

- **Neue gekapselte Dateien:** `apps/desktop/src/components/starrynight/model.ts`
  (Master-Formeln, Mulberry32, Stern-/Meteor-Erzeugung), `controller.ts`
  (Lebenszyklus, Canvas/DPR/Resize, Twinkle, WAAPI, Sichtbarkeit,
  Fehlerzustände, Cleanup), `StarryNight.tsx` (React-Kapselung über
  `useTheme()`), `starrynight.css` (tokenbasiertes Master-CSS).
- **Integration:** `App.tsx` bindet `<StarryNight />` vor der Shell ein;
  `main.tsx` importiert das CSS; `styles.css` stellt `body` auf
  `var(--spice-main)`/`isolation: isolate` und die Shell auf
  `position: relative`, damit die Himmel-Ebene hinter der Oberfläche liegt.
- **Autorität/Instanz:** Der `ThemeProvider` bleibt alleinige Autorität für
  Scheme und effektive Bewegung. `StarryNight` hält genau eine
  Controller-Instanz; Theme- und Bewegungsänderungen laufen über
  `setScheme`/`setMotion`, nicht über einen Neuaufbau. Keine zweite Ablage,
  kein `localStorage`/`sessionStorage`.
- **Canvas/Resize/DPR:** Canvas wird nur bei Größe, DPR oder Theme neu
  gezeichnet; keine rAF-Dauerschleife und keine Zeitgeber. `ResizeObserver`
  und `resize` entprellen 150 ms; 0-Abmessungen werden ignoriert. DPR-Wechsel
  werden über `matchMedia((resolution: Xdppx))` und `resize` erkannt; Auflösung
  `round(Breite × DPR) × round(Höhe × DPR)`.
- **Twinkle/Sternschnuppen:** vier CSS-Ebenen mit den Master-Keyframes
  (`twinkle1`–`twinkle4`, 5 s linear infinite); Glows je Stern mit
  `twinkle >= 0`; höchstens vier WAAPI-Sternschnuppen mit Keyframes
  315°/1500 px/ausblenden ab 70 %. Erststart-Dauer 3–5 s, Anfangsverzögerung
  0–7 s, Wiederholung nach `onfinish` mit Dauer 3–6 s und Verzögerung 0.
  Bei der Abdeckungsprüfung gegen den Master wurde die Wiederholungsdauer von
  zuvor 3–5 s auf die Master-Verteilung 3–6 s korrigiert und durch einen
  Modelltest sowie die Browserprüfung abgesichert.
- **Pause/Bewegung/Fehler:** `document.hidden` pausiert Twinkle und
  Sternschnuppen und setzt sie beim Sichtbarwerden fort;
  `prefers-reduced-motion: reduce` und `html[data-motion="off"]` schalten die
  Bewegung vollständig ab. Zustände werden über `data-canvas-state`,
  `data-meteor-state`, `data-sky-paused` und `data-star-count`/`data-glow-count`
  ausgewiesen; fehlendes Canvas oder fehlendes/fehlerhaftes WAAPI führen zu
  einem sicheren Zustand ohne Absturz.
- **Deterministischer Testmodus (AUD-02):** Im Prüflauf setzt der Testmarker
  `window.__FHCC_DETERMINISTIC__ = { seed: 20261219, algorithm: 'mulberry32',
  frozenAtMs: 1250, clockFixedAt: '2026-12-18T10:05:00.000Z' }`; der Controller
  nutzt dann einen **eigenen** Mulberry32-Strom statt `Math.random`. Das ist
  nötig, weil `packages/shared` in `createId()` global `Math.random` nutzt und
  sonst Sternenlage/Reproduzierbarkeit stören würde. Im regulären Betrieb bleibt
  `Math.random`; das reguläre Erscheinungsbild ist unverändert.

## 3. Funktionale Prüfungen (Auszug)

Alle 31 Prüfungen und ihre Rohdetails stehen in
[`starrynight-checks.json`](starrynight-checks.json).

| ID | Ergebnis | Kerninhalt |
| --- | --- | --- |
| `ANIM-STATIC-01..06` | 6/6 bestanden | Master-SHA/Größe, Dateien vorhanden, keine zweite Ablage/RAF/Zeitgeber/externe URL, nur ThemeProvider/Tokens, Master-Animationsregeln, Lizenzhinweise |
| `ANIM-01` | bestanden | genau eine Himmel-Ebene, Canvas `ready`, vier Twinkle-Ebenen, 61 Glows bei 7 Themes/1440×900 |
| `ANIM-02`, `ANIM-02-SIZES` | bestanden | 324 Sterne bei 1440×900; 263/174/135/83 bei 1280×820, 940×740, 600×900, 390×844 |
| `ANIM-03`, `ANIM-03-SIZES` | bestanden | Canvas-Größen je Größe; DPR 1,5 bei 1280×820 → 1920×1230, 263 Sterne |
| `ANIM-04` | bestanden | vier Ebenen `twinkle1`–`twinkle4`, 5 s, linear, infinite, je > 0 Glows |
| `ANIM-05` | bestanden | vier WAAPI-Sternschnuppen, Dauer 3–5 s (Erststart) bzw. 3–6 s (Wiederholung), Verzögerung 0–7 s; im eingefrorenen Testmodus pausiert, nativ laufend |
| `ANIM-06` | bestanden | exakte Master-Tokens in allen sieben Themes |
| `ANIM-07`, `ANIM-24` | bestanden | Live-Theme-Wechsel ohne doppelte Ebenen/Meteore; DOM-Knoten wachsen nicht (70 konstant) |
| `ANIM-08`, `ANIM-09` | bestanden | Aus schaltet Twinkle/Sternschnuppen ab; Ein erzeugt genau vier Ebenen und vier Sternschnuppen |
| `ANIM-11`, `ANIM-12` | bestanden | `reduce` schaltet alles ab und sperrt den Schalter; Laufzeitwechsel ohne Neustart |
| `ANIM-13`, `ANIM-15` | bestanden | verborgen: pausiert; sichtbar: kontrolliert fortgesetzt |
| `ANIM-14` | bestanden (Simulation) | Minimierung über `document.hidden` mechanismusgleich; nativer Minimiert-Lauf siehe Abschnitt 7; manuelle Sichtprüfung bleibt offen |
| `ANIM-16` | bestanden | Live-Resize 1440×900 → 1280×820 entprellt auf 263 Sterne; 0-Abmessungen sicher |
| `ANIM-21` | bestanden | `aria-hidden=true`, `pointer-events: none`, 0 fokussierbare Nachfahren |
| `ANIM-22` | bestanden | Wiederholungsaufnahmen Base/Orange byte-identisch |
| `ANIM-23` | bestanden | 425/425 lokale Anfragen, 0 externe |
| `ANIM-ERR-01` | bestanden | keine unerwarteten Konsolenfehler/Exceptions |

## 4. Kontrastprüfung über dem Sternenhimmel (VIS-02/A-11)

**Verfahren:** Gerenderte Textpositionen über dem Himmel in 7 Themes × 4
Routen (`dashboard`, `module`, `diagnose`, `ueber`) × 3 Animationsphasen
(0/1250/2500 ms). Pro Messung müssen der Median und mindestens 99 % der Pixel
die Schwelle 4,5:1 (groß 3:1) erreichen; `min` und `p01` werden separat
ausgewiesen. Rohdaten: [`P04-05-kontrastmessungen.json`](P04-05-kontrastmessungen.json).

| Theme | Messungen | Fehler | kleinster Median | kleinster p01 | kleinster Einzelwert |
| --- | --- | --- | --- | --- | --- |
| Base | 39 | 0 | 9,57:1 | 8,26:1 | 1,03:1* |
| Cotton-candy | 39 | 0 | 7,34:1 | 7,29:1 | 7,29:1 |
| Forest | 39 | 0 | 9,28:1 | 7,89:1 | 1,03:1* |
| Galaxy | 39 | 0 | 12,54:1 | 11,48:1 | 1,02:1* |
| Orange | 39 | 0 | 14,60:1 | 11,74:1 | 1,33:1* |
| Sky | 39 | 0 | 5,37:1 | 4,65:1 | 1,02:1* |
| Sunrise | 39 | 0 | 9,30:1 | 9,24:1 | 9,24:1 |

**Summe:** 273/273 bestanden, 0 Fehler, kleinster Median 5,37:1 (Sky),
kleinster p01 4,65:1.

\* Der kleinste Einzelwert `min` liegt bei einzelnen Themes unter 4,5:1
(Transparent-/Antialiasing-Randpixel an bzw. neben Textkanten). Die
Prüfregel des Auftrags/A-11 verlangt Median und ≥ 99 % der Pixel über der
Schwelle; diese sind in allen 273 Messungen erfüllt. `min` und `p01` werden
hier transparent ausgewiesen und nicht als Bestanden-Wert kaschiert.

Grenze: Es sind die Positionen der vier geprüften Routen über dem Himmel, nicht
Dialoge, Module, Editor-/Studio-Ansichten oder weitere spätere App-Positionen
(VIS-02/ACC-07 bleiben insoweit verpflichtend offen).

## 5. Screenshots, Determinismus und Vergleich mit dem Master

- **35 Screenshots** unter `reports/screenshots/starrynight/` mit
  `manifest.json` und `index.html`: 7 Theme-Gesamtansichten (1440×900),
  Animation aus, Reduced Motion, vier Größen (1280×820, 940×740, 600×900,
  390×844), je 11 App- und Master-Himmelbilder mit Präfixen
  `vergleich-app-…`/`vergleich-master-…`. Die Dateien liegen direkt im
  Screenshot-Ordner, weil der Secret-Scan keine Bild-Unterordner zulässt.
- **Reproduzierbarkeit:** Zwei aufeinanderfolgende Läufe erzeugen für Base und
  Orange byte-identische Dateien; SHA-256 in
  [`P04-05-screenshot-repro.json`](P04-05-screenshot-repro.json).
- **Vergleich App ↔ Master (`VIS-APP-MASTER`):** 7 Themes × 1440×900 plus Base
  in 1280×820, 940×740, 600×900 und 390×844 = **11 Vergleichspaare**. Toleranz:
  ≤ 4/255 Kanaldifferenz, ≤ 0,10 % abweichende Pixel gesamt, ≤ 0,20 % je
  Bereich. Ergebnis: **0 abweichende Pixel in allen 11 Paaren**, maximale
  Kanaldifferenz 1 (Galaxy). Der Vergleich betrifft die Himmel-Ebene; der
  vollständige UI-Pixelvergleich bleibt P04-06/P04-11.
- **Determinismus:** `ANIM-22` bestätigt die Byte-Gleichheit; der Testmarker
  und die fixierte Uhrzeit sind dokumentiert. Der reguläre Betrieb ist
  unverändert.

## 6. Design-Master, Abweichungen und Bewegung

- **Master unverändert:** `ANIM-STATIC-01` und `sha256sum` bestätigen SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d` und
  348.905 Bytes.
- **Abdeckung:** Formeln, Wahrscheinlichkeiten, Keyframes, Farben, Glows,
  Sternschnuppen, Aus-/Ein- und Reduced-Motion-Regeln entsprechen dem Master;
  Details in [P04-05-MASTER-ABDECKUNG.md](P04-05-MASTER-ABDECKUNG.md).
- **Keine eigenmächtigen visuellen Animationsänderungen:** CSS/Keyframes und
  Verhalten wurden nicht vereinfacht. Die Korrektur der Wiederholungsdauer auf
  3–6 s stellt die Master-Verteilung wieder her. Etwaige
  Budgetüberschreitungen werden in Abschnitt 7 offen benannt; eine
  Vereinfachung nach A-08 bedarf einer gesonderten Owner-Freigabe.
- **Host-Präferenz:** Der Messhost hat systemweit `prefers-reduced-motion:
  reduce` aktiv; die Windows-Einstellung wurde nicht geändert. Die native
  Messung emuliert die Medienpräferenz in WebView2 per CDP und dokumentiert
  dies; die Pause bei „Animationen aus“ wird zusätzlich über die gespeicherte
  App-Einstellung `appearance.motion=false` gemessen.

## 7. Native Leistungsmessung (P-01 bis P-08)

**Grundlage:** Release-EXE `apps/desktop/src-tauri/target/release/fhcc5-desktop.exe`,
3.756.032 Bytes, SHA-256
`5e712fed627b5ed6f061448b532572b00d8e271b5c9cea92de6b9b18b51bc9cf`
(WebView2 159.0.4402.72, Radeon 780M, Windows 11 10.0.26300, 16 logische
Prozessoren, 61,8 GB RAM). Vollständige Rohwerte, Serien, Umgebung und
Soll-Ist: [`animation-budget.json`](animation-budget.json).

**Verfahren:** 3 Läufe à 60 s „Animation an“, 3 Läufe à 60 s „Animation aus“,
je 1 Lauf à 60 s Reduced Motion und minimiert; je 10 s Aufwärmen; 1-s-Proben
(CPU/Working Set/Private Bytes 55–56 gültige Proben je 60 s wegen
Abfrageoverhead; GPU 60 Proben). Client 1280 × 820, Layout/Sky 1265 × 820
(vertikale Scrollbar) → 260 Sterne. Die CPU-/RAM-Werte stammen aus
`Win32_Process`-CPU-Zeitdeltas bzw. Working-Set/Private-Bytes des
Prozessbaums (Tauri-UI + WebView2, ohne Test-Engine); die GPU-Werte aus
kontinuierlichen `Get-Counter`-Proben (`GPU Process Memory`, `GPU Engine`) der
Baum-PIDs. Der Host hat `prefers-reduced-motion: reduce` aktiv; die
Windows-Einstellung wurde nicht verändert. Für „an/aus“ wurde die
Medienpräferenz in WebView2 per CDP auf `no-preference` emuliert, für den
Reduced-Motion-Lauf auf `reduce`.

| Budget | Kennzahl | Soll | Ist (Median) | Bewertung |
| --- | --- | --- | --- | --- |
| P-01 | CPU an, Durchschnitt (eines Kerns) | ≤ 2,0 % | **12,23 %** | **überschritten** |
| P-01 | CPU an, P95 | ≤ 5,0 % | **18,57 %** | **überschritten** |
| P-01 | CPU aus, Durchschnitt | ≤ 0,5 % | **0,78 %** | **überschritten** |
| P-02 | Working Set an, Durchschnitt / Maximum | ≤ 450 MB | 375,59 / 383,72 MB | bestanden (Kurzzeit) |
| P-02 | Working Set aus, Durchschnitt / Maximum | ≤ 450 MB | 369,23 / 377,23 MB | bestanden (Kurzzeit) |
| P-02 | Zuwachs an gegenüber aus | ≤ 20 MB | 6,36 MB | bestanden (Kurzzeit) |
| P-02 | 1-h-Soak / Wachstum | ≤ 5 MB/h | nicht durchgeführt | **offen** |
| P-03 | GPU-Speicher an, Durchschnitt / Maximum | ≤ 250 MB | 88,85 / 90,56 MB | bestanden |
| P-03 | GPU-Speicher aus, Durchschnitt / Maximum | ≤ 250 MB | 85,49 / 89,06 MB | bestanden |
| P-03 | Zuwachs an gegenüber aus | ≤ 30 MB | 3,36 MB | bestanden |
| P-04 | GPU-Auslastung an, Durchschnitt | ≤ 5,0 % | **13,43 %** | **überschritten** |
| P-04 | GPU-Auslastung an, P95 | ≤ 15,0 % | **46,68 %** | **überschritten** |
| P-04 | GPU-Auslastung aus, Durchschnitt | ≤ 1,0 % | 0,09 % | bestanden |
| P-05 | Bildrate, Durchschnitt | ≥ 55 fps | 55,54 fps | bestanden |
| P-05 | Frame-P95 | ≤ 20 ms | **20,5 ms** | **überschritten (knapp)** |
| P-05 | Frames > 50 ms | ≤ 1 % | 0 % | bestanden |
| P-06 | Theme-Reaktion Base ↔ Orange, Differenz an − aus | ≤ +10 ms | 55,95 − 54,65 = **+1,30 ms** | bestanden (Teil) |
| P-07 | Reduced-Motion-Zustand | Bewegung vollständig aus | motion=off, 0 Meteore, Twinkle `none` | Zustand bestanden (emuliertes `reduce`) |
| P-07 | Reduced-Motion-CPU | Werte wie aus (≤ 0,5 %) | **1,10 %** | **überschritten** |
| P-07 | native Systempräferenz ohne Emulation | – | nicht durchgeführt (Host `reduce`; Windows-Einstellung unverändert) | **offen** |
| P-08 | Minimiert: Pause | Animation pausiert | iconic=true, aber `document.hidden=false`, Twinkle/Meteore **running**, `skyPaused=false` | **nicht erfüllt** |
| P-08 | Minimiert: CPU | ≤ 0,5 % | **11,43 %** | **überschritten** |
| P-08 | Minimiert: GPU | ≤ 1,0 % | **5,31 %** | **überschritten** |

**Einordnung der Befunde:**

- **P-01 (CPU) und P-04 (GPU) deutlich überschritten.** Die StarryNight-Animation
  belastet den Prozessbaum messbar; „Animation aus“ liegt mit 0,78 % CPU knapp
  über dem Aus-Budget von 0,5 % (Grundlast der bestehenden Shell/WebView2).
- **P-05 (Bildrate):** Durchschnitt und Frames > 50 ms bestehen; der
  Frame-P95 liegt mit 20,5 ms knapp über 20 ms (einzelne Ausreißer bis
  43,3 ms in Lauf 2; Durchschnitt dort 53,75 fps).
- **P-07:** Der Reduced-Motion-Zustand ist korrekt (Bewegung vollständig aus),
  die CPU liegt mit 1,10 % über dem Aus-Budget; der native Systempräferenzlauf
  ohne Emulation fehlt.
- **P-08 – funktionaler Befund:** Die Browserprüfung `ANIM-13`/`ANIM-14` belegt
  die Pause bei `document.hidden=true`. Im nativen Lauf wurde das Fenster über
  `ShowWindow(6)` minimiert (`iconic=true`), WebView2 meldete jedoch weiterhin
  `document.hidden=false`; Twinkle und alle vier Sternschnuppen liefen weiter,
  CPU 11,43 % und GPU 5,31 %. Die native Pause bei Minimierung ist damit
  **nicht erfüllt/nicht nachgewiesen** und bleibt ein offener Befund.
- **Keine eigenmächtige Gegenmaßnahme:** Nach A-08 sind visuelle
  Animationsänderungen (z. B. weniger Sterne, niedrigere Bildrate, Glow-Reduktion)
  nur mit gesonderter Owner-Freigabe zulässig. Es wurde keine Vereinfachung
  vorgenommen und der Effekt nicht eigenmächtig standardmäßig abgeschaltet;
  die Budgetüberschreitungen werden offen ausgewiesen. **F4 ist auf dieser
  Grundlage nicht abnahmefähig; der Owner entscheidet über das weitere
  Vorgehen (A-08).**

**Messunsicherheit:** Die CPU-/RAM-Methode nutzt `Win32_Process`-Zeitdeltas
statt `\Process(*)\% Processor Time` (gleiche Größe, ohne den langsamen
`Get-Counter`-Overhead); Abfrageoverhead führt zu 55–56 statt 60 CPU-Proben je
Minute. GPU-Werte sind treiber-/zählerabhängig. Die Test-Engine ist nicht Teil
der App-Prozesssumme.

## 8. Lokale Prüfergebnisse

| Prüfung | Ergebnis |
| --- | --- |
| `npm run typecheck` | bestanden (Node-Build + Desktop-`tsc --noEmit`) |
| `npm run test:unit` | **115/115** Tests in 12 Dateien bestanden (davon 12 StarryNight-Tests) |
| `npm test` | siehe `npm run verify`-Lauf; bestehende Node-Testsuite |
| `npm run test:process` | 5/5 bestanden |
| `npm run starrynight:check` | **31/31 bestanden**, 35 Screenshots, 11 Vergleiche, 273 Kontrastmessungen |
| `npm run build -w @fhcc5/desktop` | bestanden (177 Module, `dist/assets/index-LNztb0mu.js`, CSS `index-C4JkzgEB.css`) |
| `npm run build:app` | Release-Build bestanden; EXE 3.756.032 Bytes, SHA-256 `5e712fed627b5ed6f061448b532572b00d8e271b5c9cea92de6b9b18b51bc9cf` |
| `npm run verify` | **bestanden**: 49 JS-Dateien, 66 JSON-Dateien, Lint 0 Fehler/4 vorbestehende Warnungen, 79 Markdown-Dateien/809 relative Links, 30/30 Node-Tests, Prototypen, Secret-Scan (525 Dateien) sauber |
| Secret-Scan | vor Commit ausgeführt; keine Secrets, keine unerlaubten Binärdateien |

## 9. Offene Nachweise, Befunde und Grenzen

**Befunde aus der nativen Messung:**

- **P04-05-B01 (P-08, funktional):** Native Minimierung pausiert die Animation
  nicht; WebView2 meldet `document.hidden=false`, CPU 11,43 %, GPU 5,31 %.
- **P04-05-B02 (P-01):** CPU an 12,23 % (Soll ≤ 2,0 %), P95 18,57 % (Soll
  ≤ 5,0 %), aus 0,78 % (Soll ≤ 0,5 %).
- **P04-05-B03 (P-04):** GPU-Auslastung an 13,43 % (Soll ≤ 5,0 %), P95 46,68 %
  (Soll ≤ 15,0 %).
- **P04-05-B04 (P-05):** Frame-P95 20,5 ms (Soll ≤ 20 ms), Durchschnitt
  55,54 fps und Frames > 50 ms 0 % bestanden.
- **P04-05-B05 (P-07):** Reduced-Motion-Zustand korrekt, CPU 1,10 % (Soll
  ≤ 0,5 %); native Systempräferenz ohne Emulation offen.

**Ausdrücklich nicht durchgeführt/offen:**

- **1-h-Soak (P-02):** nicht durchgeführt; kein Nachweis „kein Wachstum
  > 5 MB/h“. Die 60-s-Fenster belegen nur den Kurzzeit-Working-Set.
- **Native Windows-Systempräferenz ohne Emulation (P-07):** Die
  Systemeinstellung wurde nicht verändert. Der Host hat `reduce` aktiv
  (dokumentiert); gemessen wurde ein Reduced-Motion-Lauf in WebView2 mit
  emuliertem `reduce` sowie der Aus-Modus über die App-Einstellung.
- **Dialog-/Akzent-Teil der Benchmark-Suite (P-06):** nicht Teil der App;
  nur der Theme-Wechsel Base ↔ Orange wurde nativ gemessen.
- **Native Minimierung:** Der 60-s-Lauf minimiert das Fenster über die
  Fensteraktion und prüft Pause/PlayState; eine separate manuelle
  Minimierungs-Sichtprüfung steht aus.
- **T-01/T-02:** Tray-Sichtprüfung und echte Windows-DPI-Skalierung
  125 %/150 % bleiben offen.
- **ACC-10/ACC-11:** Screenreader und Zoom/Reflow bleiben offen.
- **VIS-01..VIS-08/S-01..S-06:** nur Himmel-Ebene verglichen; vollständiger
  UI-Vergleich und Zustandsvergleich auf App-Ebene offen.
- **SEC-10:** Penetrationstest/WebView2-Härtung bleibt offen.
- **F3-FOLLOW-01/02:** bleiben unverändert offen.
- **CI:** GitHub-Actions-Nachweis zum Draft-PR wird nach dem Push ergänzt
  (Abschnitt 10).

**Grenzen der Nachweise:** siehe [P04-05-BRIDGE-GRENZEN.md](P04-05-BRIDGE-GRENZEN.md).
Die Browserprüfung nutzt Desktop-Chrome über HTTP/Test-Bridge, nicht Tauri-IPC
oder WebView2; die native Messung nutzt die Release-EXE mit WebView2 und
Test-Engine, liefert aber keine Pixel-/Kontrastrohdaten.

## 10. GitHub-/CI-Status und Abgrenzung

Der Branch `feat/phase-04-p04-05-starrynight-animationen` wurde mit dem
verifizierten Basisstand `45cfe6390f224dfc7db66a7a01f9c8af9a726e4e` erstellt
und als **Draft-Pull-Request #25** gegen `main` vorgelegt:
<https://github.com/fallenangelsys/FHCC-5.0/pull/25>. Head zum Zeitpunkt der
CI-Prüfung: `50b1d87a73f9dace4e696f7aec50b870b82e4737`.

- **Lokaler `npm run verify`-Lauf vor dem Commit:** bestanden (Abschnitt 8).
- **GitHub Actions für `50b1d87`:** **6/6 Checks erfolgreich** (je 3 Checks in
  Push-Lauf [50679807185](https://github.com/fallenangelsys/FHCC-5.0/actions/runs/50679807185)
  und PR-Lauf [50679917974](https://github.com/fallenangelsys/FHCC-5.0/actions/runs/50679917974)):
  „Syntax, JSON, Lint, Doku, Phase-01/02-Tests, Phase-03-Node-Tests“,
  „Secret-Scan (Gitleaks + eigene Regeln)“ und „Tauri-Desktop (Rust-Tests,
  Release-Build)“ jeweils erfolgreich.
- **Draft-Status:** PR #25 ist `draft: true`, `state: open`, Basis `main`.
  Ein nachfolgender reiner Dokumentations-Commit (PR-/CI-Nachtrag) ändert
  keinen Anwendungs-/Prüfcode; der jeweilige CI-Status des finalen Heads ist im
  PR sichtbar.

**Kein Merge, kein Auto-Merge, keine Selbstabnahme, keine Freigabe von
P04-06+.** Der Owner entscheidet nach unabhängiger Kontrolle über F4 und –
wegen der offenen Budgetüberschreitungen – über das weitere Vorgehen nach
A-08.

## 11. Status

- **P04-05 umgesetzt und geprüft; als Draft-Pull-Request zur unabhängigen
  Kontrolle vorgelegt.**
- **Keine Selbstabnahme, kein Merge nach `main`, keine Abnahme von F4, keine
  Freigabe von P04-06 oder späteren Arbeitspaketen.**
- **Korrektur P04-04-Status:** Die veralteten Statusangaben in README,
  Phase-04-Plan, Prüfplan, FRONTEND, OFFENE-PUNKTE und CHANGELOG wurden anhand
  der dokumentierten Owner-Abnahme (20.12.2026, Grundlage `d1dd798`) und des
  Merges in `main` (Merge-Commit `10b7990`) korrigiert; die historischen
  P04-04-Nachweise selbst blieben unverändert.
- **Nachweise:** [P04-05-MASTER-ABDECKUNG.md](P04-05-MASTER-ABDECKUNG.md),
  [P04-05-ZUSTANDSMATRIX.md](P04-05-ZUSTANDSMATRIX.md),
  [P04-05-TESTMATRIX.md](P04-05-TESTMATRIX.md),
  [P04-05-BRIDGE-GRENZEN.md](P04-05-BRIDGE-GRENZEN.md),
  [P04-05-UMFANGSAUDIT.md](P04-05-UMFANGSAUDIT.md),
  [P04-05-OWNER-ENTSCHEIDUNGEN.md](P04-05-OWNER-ENTSCHEIDUNGEN.md),
  [`animation-budget.json`](animation-budget.json),
  [`starrynight-checks.json`](starrynight-checks.json),
  [`P04-05-kontrastmessungen.json`](P04-05-kontrastmessungen.json),
  [`P04-05-screenshot-repro.json`](P04-05-screenshot-repro.json),
  [P04-05-DATEIMANIFEST.json](P04-05-DATEIMANIFEST.json),
  [P04-05-GIT-DIFF.patch](P04-05-GIT-DIFF.patch) und
  `reports/screenshots/starrynight/`.
- **Draft-PR #25:** <https://github.com/fallenangelsys/FHCC-5.0/pull/25>.
  **Nicht gemergt; F4 nicht abnahmefähig; P04-06+ gesperrt.**

## 12. Nachtrag Nachbesserung 01 (21.12.2026)

- **Auftrag/Owner:** Variante B; Design-Master unverändert; keine visuelle
  Vereinfachung, keine Budgetabschwächung, kein Merge, keine Selbstabnahme.
- **Umsetzung:** native Fensterzustandserkennung in
  `apps/desktop/src-tauri/src/lib.rs` (`window_get_state`, Ereignis
  `fhcc://window-state`, Dedupe, keine neue Capability/Permission) und
  Controller-/Frontend-Anbindung; gezielte Optimierung `will-change:auto` im
  pausierten/ausgeschalteten Zustand; erweiterte Messskripte.
- **Ergebnis:** P-08 funktional behoben und nativ belegt (Minimierung, Tray,
  Wiederherstellung); native Reduced-Motion-Messung ohne Emulation; 1-h-Soak
  durchgeführt; P-01/P-04 bleiben wegen der WebView2-Frame-/Compositing-
  Grundlast außerhalb der Grenzwerte (Ursachenmatrix und Alternativen im
  Nachbesserungsbericht). Alle automatisierten Prüfungen erneut ausgeführt;
  Tests erweitert, nicht abgeschwächt; historische ANIM-IDs unverändert.
- **Aktuelle Rohdaten/Nachweise:** [`animation-budget.json`](animation-budget.json),
  [`P04-05-vorher-animation-budget.json`](P04-05-vorher-animation-budget.json),
  [`starrynight-checks.json`](starrynight-checks.json),
  [`P04-05-kontrastmessungen.json`](P04-05-kontrastmessungen.json),
  [`P04-05-screenshot-repro.json`](P04-05-screenshot-repro.json),
  [`P04-05-NACHLESSERUNG-01.md`](P04-05-NACHLESSERUNG-01.md),
  [`P04-05-DATEIMANIFEST.json`](P04-05-DATEIMANIFEST.json) und
  [`P04-05-GIT-DIFF.patch`](P04-05-GIT-DIFF.patch).
