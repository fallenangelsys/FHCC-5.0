# P04-05 – Abdeckung gegenüber dem Design-Master (StarryNight und Animationen)

Stand: 20.12.2026 · Phase 04 · Basis `45cfe6390f224dfc7db66a7a01f9c8af9a726e4e` ·
Branch `feat/phase-04-p04-05-starrynight-animationen`

Dieses Dokument ordnet die StarryNight-Implementierung den unveränderten Regeln
des Design-Masters zu. Der Master wurde nicht verändert (SHA-256
`44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes; `ANIM-STATIC-01`). Es wurden keine eigenmächtigen visuellen
Animationsänderungen vorgenommen.

## 1. Quellen im Master und in der App

| Bereich | Master (Original-HTML) | App-Umsetzung |
| --- | --- | --- |
| Himmel-/CSS-Ebene | `.sky` mit `background: var(--sky-grad)`, `contain: strict`, `opacity: 1`; Zeilen 117, 125–142 | `components/starrynight/starrynight.css`, tokenbasiert; `.sky` zusätzlich dekorativ positioniert (`position: fixed`, `inset: 0`, `z-index: -1`, `pointer-events: none`), `aria-hidden="true"` |
| Sterne | `initStars()` Zeile 1194–1202 und `paintStars()` Zeile 1203–1208 | `model.ts` (`starCount`, `createStars`) und `controller.ts` (`rebuildStars`, `paintStars`) |
| Twinkle | vier `.starrynight-twinkle`-Ebenen und Keyframes `twinkle1`–`twinkle4` (5 s, linear, infinite), CSS Zeilen 127–136 | `controller.ts` erzeugt genau vier Ebenen; `starrynight.css` übernimmt die Keyframes und Laufzeitregeln unverändert |
| Glows | Für jeden Stern mit `twinkle >= 0`: `.starrynight-glow` in der zugehörigen Ebene, Position/Größe/Opazität aus dem Stern | `controller.ts` erzeugt die Glows in derselben Zuordnung; keine zusätzlichen Glows |
| Sternschnuppen | `launchMeteor()` und `initMeteors()` Zeile 1212–1222; vier `.shootingstar`-Knoten, WAAPI-Keyframes 315°/1500 px, Ausblenden, Schwanzlinie 300 px | `model.ts` (`meteorFrames`, Startposition, Dauern) und `controller.ts` (maximal vier Ketten, genau eine Folgekette je `onfinish`) |
| Farben | `STARRY_SCHEMES` / `--spice-*` und `--sky-grad` | `@fhcc5/design-tokens`; `ANIM-06` prüft alle sieben Themes auf exakte Token-Gleichheit; keine Farbwerte in `starrynight.css` außer `transparent`/`currentColor`-freien Master-Regeln |
| Bewegung aus | `@media(prefers-reduced-motion:reduce)` und `html[data-motion=off]` Zeilen 139–142 | `starrynight.css` übernimmt beide Regeln; `controller.ts` entfernt Sternschnuppen bei `motion=false` und pausiert bei verstecktem Dokument |
| Pause | `html[data-sky-paused=true] .starrynight-twinkle { animation-play-state: paused!important }`; `document.hidden` pausiert Meteore | `ThemeProvider`/Controller setzen `data-sky-paused`; Twinkle wird pausiert, WAAPI-Animationen werden pausiert/fortgesetzt |

## 2. Formeln und Wahrscheinlichkeiten

- **Sternenanzahl:** `ceil(Breite × Höhe / 4000)`; bei 1440 × 900 = 324, bei
  1280 × 820 = 263, 940 × 740 = 174, 600 × 900 = 135, 390 × 844 = 83
  (`ANIM-02`, `ANIM-02-SIZES`, Modelltest).
- **Sternattribute:** `x`, `y` in [0, 99), Größe 1 oder 2 (50 %), Opazität
  0,5–1, Twinkle-Wahrscheinlichkeit 20 % mit Ebene 0–3; exakt wie
  `Math.random()<.5` / `Math.random()<.2` in `initStars()`.
- **Glows:** Anzahl entspricht der Anzahl Sterne mit `twinkle >= 0`; im
  deterministischen Testmodus bei 1440 × 900 = 61 Glows (`ANIM-01`).
- **Meteor-Erststart:** Dauer 3–5 s (`floor(random*3)+3`), Verzögerung 0–7 s
  (`floor(random*7)`), Startposition 75 % oberer Rand (`top: -4px`,
  `right: 0–90 %`) sonst rechter Rand (`top: 0–50 %`, `right: -4px`).
- **Meteor-Wiederholung:** Dauer 3–6 s (`floor(random*4)+3`), Verzögerung 0 s;
  genau eine neue Kette nach `onfinish`, maximal vier gleichzeitig. Die
  Wiederholungsdauer wurde bei der Abdeckungsprüfung gegen den Master
  korrigiert und durch den Modelltest abgesichert.
- **Keyframes:** `rotate(315deg) translateX(0)` mit Opazität 1, Opazität 1 bei
  Offset 0,7, `rotate(315deg) translateX(-1500px)` mit Opazität 0; linear.

## 3. Abweichungen und technische Einordnungen

| Punkt | Art | Bewertung |
| --- | --- | --- |
| Kapselung als React-Komponente und Controller | technisch, kein visueller Unterschied | ThemeProvider bleibt alleinige Autorität; keine zweite Ablage; genau eine Controller-Instanz |
| Canvas-Neuzeichnen nur bei Größe/DPR/Theme statt rAF-Schleife | technisch, kein visueller Unterschied | vom Auftrag gefordert (keine rAF-Dauerschleife) |
| Resize-Entprellung 150 ms und Ignorieren von 0-Abmessungen | technisch, Schutz gegen Flackern/Fehler | vom Auftrag gefordert; Ergebnis bei Live-Resize und DPR geprüft |
| `prefers-reduced-motion` zusätzlich zu `data-motion=off` | Master-Regel übernommen | ThemeProvider setzt effektive Bewegung; Schalter gesperrt |
| Deterministischer Prüfmodus mit eigenem Mulberry32-Strom | nur Prüflauf, keine Änderung am regulären Erscheinungsbild | Marker `window.__FHCC_DETERMINISTIC__`; regulär bleibt `Math.random`; nötig, weil `packages/shared` `createId()` global `Math.random` nutzt |
| Himmel-Ebene im Pixelvergleich | Nachweis begrenzt auf `.sky`-Ebene | 7 Themes × 1440 × 900 plus Base in 4 weiteren Größen: 11 Vergleichspaare, 0 abweichende Pixel, Galaxy max. Kanaldifferenz 1 (`VIS-APP-MASTER`); vollständiger UI-Vergleich bleibt P04-06/P04-11 |
| `body`-Hintergrund und Shell-Stapelung | notwendige Integration | `body` auf `--spice-main` + `isolation: isolate`, Shell `position: relative`, damit `.sky` hinter der Oberfläche liegt; Tokens unverändert |
| Native Minimierung (P-08) | **Befund, keine Master-fremde Gestaltungsänderung** | Browser-Simulation mit `document.hidden=true` besteht (`ANIM-13`/`ANIM-14`). Im nativen Lauf meldete WebView2 nach `ShowWindow(6)` weiterhin `document.hidden=false`; Twinkle und Sternschnuppen liefen weiter (CPU 11,43 %, GPU 5,31 %). Die native Pause bei Minimierung ist **nicht erfüllt** und wird im Prüfbericht §7 offen ausgewiesen. |

## 4. Nachweise

- [`starrynight-checks.json`](starrynight-checks.json): 31/31 Prüfungen,
  `ANIM-STATIC-01..06`, `ANIM-01..24`, `ANIM-ERR-01`, `VIS-APP-MASTER`,
  `VIS-02/A-11`.
- [`P04-05-kontrastmessungen.json`](P04-05-kontrastmessungen.json):
  273 Messungen, 0 Fehler.
- [`P04-05-screenshot-repro.json`](P04-05-screenshot-repro.json):
  Wiederholung byte-identisch.
- `reports/screenshots/starrynight/`: 35 PNGs und Manifest.
- [P04-05-Prüfbericht](P04-05-PRUEFBERICHT.md),
  [P04-05-ZUSTANDSMATRIX.md](P04-05-ZUSTANDSMATRIX.md),
  [P04-05-TESTMATRIX.md](P04-05-TESTMATRIX.md).

## 5. Nachtrag Nachbesserung 01 (20.12.2026)

- **Design-Master unverändert:** SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes; `ANIM-STATIC-01` und `starrynight:check` (31/31) erneut
  bestanden.
- **Einzige Produktoptimierung:** `will-change: auto` für Twinkle-Ebenen und
  Sternschnuppen ausschließlich im pausierten/ausgeschalteten Zustand
  (`.sky[data-sky-paused=true]`). Im aktiven Zustand bleiben Master-CSS,
  Keyframes, Formel, Ebenen, Effektverteilung, Farben und Geschwindigkeiten
  unverändert; keine pauschalen GPU-Layer, keine Designvereinfachung.
- **Visuelle Nachweise erneut:** 11/11 App-Master-Vergleiche (0 abweichende
  Pixel, Galaxy max. Kanaldifferenz 1), 273/273 Kontrastmessungen, 35
  Screenshots, deterministische Wiederholung byte-identisch. Zusätzlich
  tatsächliche Sichtprüfung aller sieben Theme-Screenshots, Animation
  aus/reduziert, vier Größen, Dialog-Screenshot sowie Master-/App-Vergleich,
  getrennt dokumentiert im [Nachbesserungsbericht](P04-05-NACHLESSERUNG-01.md).
- **Native Fensterzustandserkennung:** behebt den Minimierungsbefund ohne
  visuelle Änderung (Zustandsmatrix Abschnitt 1a, Bridge-Grenzen Abschnitt 3).
- **Leistungsbudgets:** nicht abgeschwächt. P-01/P-04 bleiben für eine sichtbare
  60-fps-Animation auf dem WebView2-Host außerhalb der Grenzwerte; konkrete
  Alternativen liegen im Nachbesserungsbericht zur Owner-Entscheidung vor.
