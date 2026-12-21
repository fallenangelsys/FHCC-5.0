# P04-05 – Varianten- und Zustandsmatrix StarryNight

Stand: 20.12.2026 · Quellen: `apps/desktop/src/components/starrynight/*`,
`apps/desktop/src/StarryNight.test.tsx` (12 Tests), `scripts/check-starrynight.mjs`
(31/31 Prüfungen in [`starrynight-checks.json`](starrynight-checks.json)),
native Messung in [`animation-budget.json`](animation-budget.json). Die Spalte
„Nachweis“ nennt, wo der Zustand tatsächlich geprüft oder gemessen ist.

> **Nachtrag Nachbesserung 01 (20.12.2026):** Die Zeilen zu `prefers-reduced-motion`,
> minimalem Fenster und nativer Leistung beschreiben den ursprünglichen Stand.
> Aktuell gelten die ergänzten Zeilen in Abschnitt 1a: native Fensterzustände
> (`nativeWindowHidden`, `webviewHidden`), kombinierte Pause, Wiederherstellung,
> Tray-Verbergen und Reduced-Motion ohne Emulation. Details im
> [Nachbesserungsbericht](P04-05-NACHLESSERUNG-01.md).

## 1a. Nachtrag native Fensterzustände und Optimierung

| Zustand/Variante | Verhalten | Nachweis |
| --- | --- | --- |
| Nativ minimiert (WebView2 meldet `document.hidden=false`) | Tauri-Ereignis `fhcc://window-state` liefert `minimized=true, hidden=true`; Controller setzt `data-native-window-hidden=true`, `data-sky-paused=true`, Twinkle `paused`, vier Sternschnuppen `paused` | Native Läufe `hidden` in `animation-budget.json`; Rust-/Vitest-Tests; `P-08` |
| Nativ in Tray verborgen | `hide_main_window` veröffentlicht `visible=false, hidden=true`; identische Pause, kein Polling | Nativer Lauf `tray` in `animation-budget.json` |
| Wiederhergestellt | `show_main_window`/`unminimize` veröffentlicht `hidden=false`; bestehende Twinkle-Ebenen und vier Sternschnuppen laufen wieder (`running`), keine Duplikate | Nativer Lauf `restore` in `animation-budget.json`; `P-08` |
| Fokusverlust | `Focused(false)` allein setzt `hidden=false`; keine Pause | Rust-Unit-Test; Vitest `SN-REV01/02` |
| Initialzustand / schnelle Wechsel | `window_get_state` liefert Startzustand; Ereignisse sind dedupliziert und idempotent; ein bereits eingetroffenes Ereignis hat Vorrang | Rust-Unit-Tests; Vitest `SN-REV01/02` |
| Pausiert/aus: `will-change` | `.sky[data-sky-paused=true] .starrynight-twinkle` und `.shootingstar` setzen `will-change:auto`; im aktiven Zustand bleibt das Master-CSS unverändert | `ANIM-STATIC-01..06` (Master unverändert), `starrynight:check` 31/31, native Messung; Diagnose: Ruhelast 0,44 % statt 1,33 % CPU |
| Reduced Motion nativ | Host-Präferenz `reduce` ohne CDP-Emulation; Motion aus, 0 Sternschnuppen, Twinkle `animation-name:none` | Nativer Lauf `reduced` in `animation-budget.json`; `P-07` |

## 1. Zustände des Hintergrunds

| Zustand/Variante | Verhalten | Nachweis |
| --- | --- | --- |
| Standard, Animation an | eine `.sky`-Ebene, Canvas gezeichnet, vier Twinkle-Ebenen, vier WAAPI-Sternschnuppen laufen; `data-canvas-state=ready`, `data-meteor-state=active`, `data-sky-paused=false` | `ANIM-01..06`, Browser- und native Standardläufe |
| Animation aus (`appearance.motion=false` bzw. `data-motion=off`) | 0 Sternschnuppen, Twinkle `animation-name: none`, Canvas statisch gezeichnet, `data-meteor-state=off`, `data-sky-paused=true`; erneutes Einschalten erzeugt genau vier Ebenen und vier Sternschnuppen | `ANIM-08`, `ANIM-09`, Einheitstest „Motion aus/ein“, native Off-Läufe |
| `prefers-reduced-motion: reduce` | effektive Bewegung aus, Schalter gesperrt (ThemeProvider), keine Sternschnuppen, Twinkle `animation-name: none`; im Browser und im nativen Reduced-Motion-Lauf. CPU im nativen Lauf 1,10 % (Soll ≤ 0,5 %) | `ANIM-11`, `ANIM-12`, Modell-/Integrationstest, native Reduced-Motion-Lauf (WebView2 mit emuliertem `reduce`; Host `reduce`, Systemeinstellung unverändert) |
| Systempräferenz wechselt zur Laufzeit | `matchMedia`-Änderung setzt effektive Bewegung ohne Neustart durch; Schalter gesperrt/entsperrt | `ANIM-12`, ThemeMechanik-Tests |
| Verborgener Tab (`document.hidden=true`) | Twinkle `animation-play-state: paused`, vier Sternschnuppen pausiert, `data-sky-paused=true`, `data-meteor-state=paused` | `ANIM-13`, Einheitstest `ANIM-13/14/15` |
| Wieder sichtbar | bestehende Twinkle-Ebenen und vier Sternschnuppen laufen weiter; keine Duplikate | `ANIM-15`, Einheitstest |
| Minimiertes Fenster (nativ) | **Befund:** Fenster über `ShowWindow(6)` minimiert (`iconic=true`), WebView2 meldete aber `document.hidden=false`; Twinkle und vier Sternschnuppen liefen weiter, `skyPaused=false`, CPU 11,43 %, GPU 5,31 %. Browser-Simulation mit `document.hidden=true` besteht (`ANIM-13`/`ANIM-14`); die native Pause ist **nicht erfüllt/nicht nachgewiesen** | `animation-budget.json` (P-08), [Prüfbericht](P04-05-PRUEFBERICHT.md) §7; manuelle Minimierungs-Sichtprüfung offen |
| Theme-Wechsel (7 Themes) | Farben/Himmel/Canvas/Glows/Meteor-Glow aktualisieren; Ebenen-, Glow- und Meteoranzahl sowie DOM-Knoten bleiben konstant | `ANIM-06`, `ANIM-07`, `ANIM-24`, Theme-Screenshots |
| Wiederholte Theme-/Bewegungswechsel | DOM-Struktur wächst nicht; keine doppelten Controller/Effekte | `ANIM-24`, Einheitstest StrictMode, Browserprüfung |
| Größenänderung | nach 150 ms entprellt neu berechnet; Sternanzahl nach Master-Formel; vier Ebenen und vier Sternschnuppen bleiben; 0-Abmessungen werden ignoriert | `ANIM-16`, Einheitstest |
| Native Leistung | P-02/P-03 kurzfristig bestanden; P-06 bestanden; P-01/P-04/P-05-p95/P-07-CPU/P-08 überschritten bzw. nicht erfüllt | `animation-budget.json`, [Prüfbericht](P04-05-PRUEFBERICHT.md) §7 |
| DPR 1 / DPR 1,5 | Canvas-Auflösung `round(Breite × DPR) × round(Höhe × DPR)`; DPR 1,5 bei 1280 × 820 → 1920 × 1230, 263 Sterne; DPR-Wechsel über `matchMedia((resolution: Xdppx))` + Resize | `ANIM-03`, `ANIM-03-SIZES`, Einheitstest (DPR 2 bei 940 × 740) |
| Canvas nicht verfügbar / Kontextfehler | `data-canvas-state=unavailable`; Himmelverlauf bleibt nutzbar, kein Absturz | Einheitstest Fehlerzustände |
| WAAPI nicht verfügbar | `data-meteor-state=unsupported`; keine Sternschnuppen, kein Absturz | Einheitstest Fehlerzustände |
| WAAPI wirft beim Start | `data-meteor-state=error`; Knoten bereinigt, kein Absturz | Einheitstest Fehlerzustände |
| Unmount / StrictMode-Cleanup | Controller zerstört Beobachter, Listener, Timer, Ebenen und Sternschnuppen; hinterlässt keine `.sky`-Knoten | Einheitstest `ANIM-21`, Browserprüfung |
| Dekorativ | `aria-hidden=true`, `pointer-events: none`, keine fokussierbaren Nachfahren, keine Tab-Reihenfolge | `ANIM-21`, Einheitstest |
| Deterministischer Testmodus | Marker aktiv: eigener Mulberry32-Strom mit Seed 20261219, Uhrzeit fixiert, Animationen bei 1250 ms eingefroren; regulärer Betrieb unverändert | `ANIM-22`, Determinismus-Hashes, Browser-Screenshots |
| Externe Netzwerke | keine externen Anfragen im gesamten Prüflauf | `ANIM-23` (425/425 lokale Anfragen) |

## 2. Referenzgrößen und Sternenanzahl

| Größe | Formel `ceil(w×h/4000)` | Canvas bei DPR 1 | Nachweis |
| --- | --- | --- | --- |
| 1440 × 900 | 324 | 1440 × 900 | `ANIM-02`, `ANIM-03` |
| 1280 × 820 | 263 | 1280 × 820 | `ANIM-02-SIZES`, `ANIM-03-SIZES` |
| 940 × 740 | 174 | 940 × 740 | `ANIM-02-SIZES`, `ANIM-03-SIZES` |
| 600 × 900 | 135 | 600 × 900 | `ANIM-02-SIZES`, `ANIM-03-SIZES` |
| 390 × 844 | 83 | 390 × 844 | `ANIM-02-SIZES`, `ANIM-03-SIZES` |
| 1280 × 820 @ DPR 1,5 | 263 | 1920 × 1230 | `ANIM-03` |
| 1280 × 820 @ DPR 2 (Einheitstest) | 263 (bei 940 × 740: 174) | 1880 × 1480 | Einheitstest `ANIM-16` |

Hinweis zur nativen Messung: Das Tauri-Fenster hat 1280 × 820 Client-/Außenmaß;
die Layoutbreite der Seite ist wegen der vertikalen Scrollbar 1265 px. Bei
1265 × 820 ergibt die Master-Formel 260 Sterne. Das ist die tatsächliche
Sky-Fläche im nativen Lauf und wird in `animation-budget.json` gesondert
ausgewiesen.

## 3. Grenzen

Die Matrix belegt das Verhalten der StarryNight-Ebene und ihrer Integration in
die bestehende Shell. Sie belegt nicht das Verhalten späterer App-Ansichten,
Dialoge oder Module (P04-06+) und ersetzt keinen Screenreader- oder echten
DPI-Skalierungstest. Diese Punkte bleiben gemäß Prüfplan offen.
