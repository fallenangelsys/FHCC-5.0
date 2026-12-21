# P04-05 – Bindung an Owner-Entscheidungen

Stand: 20.12.2026 · Phase 04 · Branch `feat/phase-04-p04-05-starrynight-animationen`

P04-05 wurde auf Grundlage der dokumentierten Owner-Entscheidungen vom
19.12.2026 und der P04-04-Entscheidungen (Option A, 20.12.2026) umgesetzt.
Der Owner hat P04-05 am 20.12.2026 ausdrücklich freigegeben und den
bestehenden Auftrag unverändert bestätigt. Es wurden keine neuen visuellen
Abweichungen eigenmächtig vorgenommen.

## 1. Owner-Entscheidungen A-01 bis A-11

| ID | Entscheidung | Umsetzung/Bindung in P04-05 |
| --- | --- | --- |
| A-01 | Modulmetadaten aus dem Funktionskatalog | nicht berührt (P04-06+) |
| A-02 | Tatsächliche Modulstatus, simulierte Zustände kennzeichnen | nicht berührt (P04-06+) |
| A-03 | Kein totes Legacy-CSS | StarryNight-CSS enthält nur tatsächlich genutzte Master-Regeln; keine ungenutzten Legacy-Schichten |
| A-04 | Speicherung über die App-Konfigurationsschicht | Keine eigene Speicherung in StarryNight; keine `localStorage`-/`sessionStorage`-Nutzung; `appearance.motion`/`appearance.scheme` kommen aus dem ThemeProvider (Engine-Konfiguration) |
| A-05 Variante B | Bewegungseinstellung dauerhaft speichern und wiederherstellen | StarryNight liest nur `theme.effectiveMotion`; Persistenz bleibt in der bestehenden Konfiguration/ThemeProvider; native Läufe laden „an“ und „aus“ aus gespeicherter Konfiguration |
| A-06 | Skip-Link ohne Erscheinungsänderung | unverändert; StarryNight ist dekorativ und liegt hinter der Shell |
| A-07 | Drittlizenzen vollständig | Lizenzhinweise StarryNight/Shooting Star MIT und DM Sans OFL 1.1 unverändert vorhanden (`ANIM-STATIC-06`) |
| A-08 | Visuelle Animationsänderungen nur nach gesonderter Owner-Freigabe | **Keine eigenmächtigen visuellen Änderungen.** Die Master-Regeln wurden übernommen; die Wiederholungsdauer der Sternschnuppen wurde auf die Master-Verteilung 3–6 s korrigiert. Etwaige Budgetüberschreitungen werden nur ausgewiesen und nicht durch eigenmächtige Vereinfachung verdeckt. |
| A-09 | Alle sieben StarryNight-Themes, kein Hellmodus | sieben Themes geprüft und verglichen; keine Hellmodus-Ergänzung |
| A-10 | Vollständige Offline-Designumsetzung, keine Discord-Aktionen | StarryNight nutzt nur lokale Tokens/Assets; keine externen Netzwerkanfragen (`ANIM-23`); keine produktive Wirkung |
| A-11 | Kontrast an gerenderten Positionen in allen sieben Themes | 273/273 Messungen über dem Sternenhimmel in 7 Themes × 4 Routen × 3 Phasen, 0 Fehler; spätere App-Positionen bleiben offen |

## 2. P04-04-Optionen A

Die am 20.12.2026 verbindlich bestätigten P04-04-Optionen A bleiben erhalten:

- Fokusrahmen einheitlich 3 px/Offset 2 px,
- deaktivierte Schaltflächen mit Token-Farben und `opacity: 1`,
- sofortiges Schließen des Dialogs,
- Schalter-Thumb mit `--fh-action-ink`.

P04-05 ändert keine P04-04-Komponente, keine Design-Tokens und keinen
Design-Master. Die StarryNight-Ebene ist dekorativ (`aria-hidden`) und
beeinflusst keine Fokus- oder Dialogregeln.

## 3. Umsetzungsentscheidungen ohne visuelle Abweichung

| Thema | Entscheidung | Begründung |
| --- | --- | --- |
| Controller-Instanz | genau eine Instanz je StarryNight-Mount; Theme/Motion über Setter | verhindert doppelte Ebenen/Meteore bei StrictMode/Rerender |
| Zeichnen | Canvas nur bei Größe/DPR/Theme neu zeichnen; keine rAF-Schleife, keine Zeitgeber | Auftragsanforderung, geringere Last |
| Resize | 150 ms Entprellung, 0-Abmessungen ignorieren | Schutz gegen Flackern und Fehler bei Minimierung |
| DPR | `matchMedia((resolution: Xdppx))` + `resize` | erkennt DPR-Wechsel ohne Neustart |
| Testmodus | eigener Mulberry32-Strom bei `window.__FHCC_DETERMINISTIC__`, sonst `Math.random` | `packages/shared` nutzt `Math.random` in `createId()`; Testreproduzierbarkeit ohne Eingriff in den regulären Betrieb |
| Sternschnuppen | höchstens vier Ketten; `onfinish` startet genau eine neue mit Dauer 3–6 s; Fehler über `data-*-state` | Master-Verhalten, robuste Fehlerzustände |
| Kontrast | gerenderte Screenshots in drei Phasen, Median und ≥ 99 % der Pixel über Schwelle; `min`/`p01` separat | A-11 verlangt gerenderte Positionen, nicht Gradient-Endpunkte |
| Screenshotablage | direkt unter `reports/screenshots/starrynight/` (Präfixe `vergleich-app-…`, `vergleich-master-…`) | Secret-Scan erlaubt keine Bild-Unterordner; alle Nachweise bleiben auffindbar |

## 4. Ausdrücklich offene Owner-/Prüfentscheidungen

- F4-Abnahme für P04-05 (unabhängige Kontrolle und Owner) steht aus.
- Keine Selbstabnahme, kein Merge nach `main`, keine Freigabe von P04-06 oder
  späteren Arbeitspaketen.
- F3-FOLLOW-01/02, VIS-01..VIS-08/S-01..S-06/ACC-01..ACC-12/F-01..F-24/
  R-01..R-06/T-01/T-02/SEC-10 und die offenen Leistungsnachweise bleiben
  erhalten.
- **Nachbesserung 01 (20.12.2026):** Der Owner hat den vorgelegten Stand nicht
  abgenommen und **Variante B** freigegeben: technische Ursachenanalyse und
  visuell gleichwertige Leistungsoptimierung unter vollständiger Beibehaltung
  des Design-Masters; keine eigenmächtige visuelle Vereinfachung, keine
  Abschwächung der Budgets P-01..P-08, kein Merge, keine Selbstabnahme, keine
  F4-Freigabe, P04-06+ gesperrt. Umsetzung und Ergebnisse stehen im
  [Nachbesserungsbericht](P04-05-NACHLESSERUNG-01.md).
- Die ursprüngliche native Messung überschreitet mehrere Leistungsbudgets (P-01, P-04,
  P-05-p95, P-07-CPU) und zeigt einen funktionalen Minimierungsbefund (P-08:
  WebView2 meldet bei minimiertem Fenster `document.hidden=false`, Animation
  lief weiter). Eine Vereinfachung oder sonstige visuelle Animationsänderung
  nach A-08 ist nur mit gesonderter Owner-Freigabe zulässig; bis dahin bleibt
  die Master-Umsetzung unverändert, und F4 ist nicht abnahmefähig.
