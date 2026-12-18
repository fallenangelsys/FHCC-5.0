# FHCC 5.0 – Phase-02-Nachkorrektur (P02-F01 bis P02-F07)

Stand: 18.12.2026 · Branch `feature/phase-03-foundation` · Bearbeiter: Phase-03-Umsetzung
Grundlage: Prüfung der öffentlich zugänglichen Quellen und Messskripte durch
ChatGPT. Keine produktiven Daten oder Dienste wurden berührt; die Rohdaten der
Historienmessung (`start.*.raw`, `series`, `benchRuns`) blieben unverändert.
Die Nachkorrektur ist verhältnismäßig: Skripte und Auswertung wurden korrigiert,
vorhandene Rohdaten neu aggregiert und nur die Tauri-Aufnahmen neu erzeugt, die
vom Tabellenüberlauf betroffen waren. Kein vollständiger Phase-02-Neulauf.

Hinweis: **P02-F08 (GitHub Actions)** ist nicht Teil dieses Berichts und wird
im Phase-03-Abschnitt des Hauptzweigs dokumentiert.

## P02-F01 – Statistische Auswertung

**Befund.** `scripts/benchmarks.mjs` bzw. `scripts/measure-process-tree.ps1`
lieferten für Ressourcen nur `avg`/`max`/`min`/`last`; die CSV-Ausgabe trug den
Durchschnitt (`avg`) in der Spalte `median` ein und setzte `median` teils
gleich `mean`. Damit wurden Durchschnittswerte als Median bezeichnet.
Zusätzlich fehlten für Zeitreihen echte Median-, Minimum- und Maximum-Werte.

**Ursache.** Das PowerShell-Skript berechnete nur einfache Mittelwerte je
Messfenster; die Node-Auswertung übernahm diese Felder unverändert und füllte
die CSV-Spalten `median`/`min`/`max` mit `avg` auf.

**Korrektur.** `stats()` in `scripts/benchmarks.mjs` berechnet aus gültigen
Rohwerten jetzt Median, Mittelwert, Minimum, Maximum und P95; fehlende Werte
bleiben `null` und tragen einen Status (`missing`-Zähler, `gpuStatus`, keine 0).
`enrichResourceResult()` und `aggregateLoadSamples()` berechnen die Statistik
aus den Rohserien (`series`) und ergänzen `median`, `mean`, `min`, `max`, `p95`
und `n`; `avg` bleibt als Mittelwert erhalten. Die CSV-Ausgabe schreibt echte
Mediane in die Spalte `median` und Mittelwerte in `mean`. Für historische Daten
wurde `node scripts/benchmarks.mjs --reaggregate` ausgeführt (keine App
gestartet).

**Beleg / Ergebnis.** `reports/benchmarks.json` (Schema 2, `p02Corrections`,
`methodology`) und `reports/benchmarks.csv` (123 Zeilen). Beispiele
Arbeitsfenster Leerlauf mit Animation (Working Set, MB):

| Prototyp | Median | Mittel | Min | Max | P95 | n |
| --- | --- | --- | --- | --- | --- | --- |
| Electron | 335,78 | 336,45 | 334,95 | 340,69 | 340,69 | 6 |
| Tauri 2 | 390,99 | 390,74 | 389,56 | 392,03 | 392,03 | 6 |
| GPUI | 54,17 | 54,17 | 54,17 | 54,17 | 54,17 | 6 |

Unverändert geprüft: `start.warm.raw`, `start.cold.raw`, alle `series` und
alle `benchRuns` sind vor/nach der Reaggregation bytegleich (Deep-Equal-
Vergleich gegen eine Sicherung). Grenze: Die interne Benchmark-Suite liefert
keine Roh-Einzelwerte je Aktion; dort wird transparent über Laufwerte
aggregiert (siehe P02-F06).

## P02-F02 – GPU unter Last

**Befund.** Im Last-Messpfad (`runBenchOnce`) wurde
`measure-process-tree.ps1` ohne `-IncludeGpu` aufgerufen. Die Lastwerte
enthielten deshalb `gpuDedicatedMB: null`, `gpuUtilizationPercent: null` und
`gpuNote: "nicht angefordert"`; die Doku bezeichnete sie pauschal als
„nicht messbar“.

**Ursache.** Fehlender Parameter im Lastaufruf und fehlende Unterscheidung
zwischen „nicht angefordert“, „technisch nicht verfügbar“ und „Abfrage ohne
Wert“.

**Korrektur.** Der Lastpfad übergibt jetzt `-IncludeGpu`. Das PowerShell-
Skript unterscheidet vier Zustände in `gpuStatus`:
`not_measured` (nicht angefordert), `not_measurable` (Indikatoren technisch
nicht verfügbar), `measurement_failed` (Abfrage ohne passende Instanz/Wert)
und `available` (Wert vorhanden). Die Node-Auswertung übernimmt den Status je
Messung und leitet ihn aus historischen Daten ab (`inferGpuStatus`). Die
historischen Lastwerte des Hauptlaufs bleiben als `not_measured` markiert
(`reports/benchmarks.json`, keine künstliche Null). Zusätzlich wurde eine
fokussierte Nachmessung mit den vorhandenen Release-Prototypen durchgeführt
(`node scripts/benchmarks.mjs --gpu-load`, ein Lastlauf je Prototyp, ein
GPU-Sample am Ende des 15-s-Fensters) und getrennt in
`reports/benchmarks-gpu-load.json` gespeichert.

**Ergebnis der Nachmessung (Status `available`, Störfaktor Produktivbetrieb):**

| Prototyp | GPU-Speicher dediziert | GPU-Auslastung | Status |
| --- | --- | --- | --- |
| Electron | 101,54 MB | 7,54 % | `available` |
| Tauri 2 | 409,34 MB | 20,82 % | `available` |
| GPUI | 33,98 MB | 1,06 % | `available` |

**Grenzen.** Die Nachmessung ist ein einzelner Lauf mit einem Sample am Ende
des Messfensters (wie die Leerlaufwerte). Sie ist keine Langzeitmessung und
ersetzt nicht die historischen Rohdaten; die Dokumentation nennt beide Werte
getrennt. In `benchmarks.json` verweist `focusedGpuLoadFollowUp` auf die
Zusatzdatei.

## P02-F03 – CPU-Auslastung

**Befund.** Die CPU-Werte waren nur als Prozent eines logischen Prozessors
ausgegeben (100 = ein Kern voll). Die Auslastung der gesamten CPU-Kapazität
fehlte.

**Korrektur.** `measure-process-tree.ps1` ermittelt die Anzahl logischer
Prozessoren (`[Environment]::ProcessorCount`, hier 16) und schreibt je Probe
`cpuPercentTotal = cpuPercentOneCore / logicalProcessors` sowie eine
zusammengefasste `cpuPercentTotal`-Statistik. `benchmarks.mjs` berechnet daraus
Median/Mittel/Min/Max/P95 und ergänzt CSV-Zeilen
`resources.*.cpuPercentTotal`. Die bisherigen Werte je logischem Kern bleiben
unverändert erhalten (Originalwerte). Die Matrix-/Doku-Tabellen zeigen beide
Werte.

**Beleg / Ergebnis (Median (Mittel)):**

| Zustand | Electron je Kern / gesamt | Tauri 2 je Kern / gesamt | GPUI je Kern / gesamt |
| --- | --- | --- | --- |
| Leerlauf mit Animation | 31,68 (31,68) % / 1,98 (1,98) % | 35,57 (34,60) % / 2,22 (2,16) % | 1,57 (1,85) % / 0,10 (0,12) % |
| Last (2 Läufe, n=28) | 87,34 (89,98) % / 5,46 (5,62) % | 71,84 (76,66) % / 4,49 (4,79) % | 5,09 (6,40) % / 0,32 (0,40) % |

Formel dokumentiert in `methodology.cpuNormalization` in
`reports/benchmarks.json` und in
[docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md](../docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md)
§3.2/§10.

## P02-F04 – Vergleichbarkeit GPUI-Tabelle

**Befund.** Die GPUI-Mitgliedertabelle verwendet Virtualisierung; die
Implementierungen sind hinsichtlich des Rendering-Aufwands nicht vollständig
vergleichbar.

**Korrektur.** Die Vergleichsgrenze ist ausdrücklich dokumentiert in
TECHNOLOGIEVERGLEICH §2, §3.3, §10, §11 und §12 sowie in den Hinweisen der
CSV-Zeilen `interaction.tableRenderMs` (`min/max`-Basis,
Virtualisierungshinweis). GPUI rendert native GPU-Elemente, Electron/Tauri
DOM/CSS; die Tabellenzeiten (Median 149,73 / 35,4 / 73,48 ms) bleiben als
Orientierung gekennzeichnet und werden nicht als 1:1-Renderbenchmark
verwendet.

## P02-F05 – Tabellenüberlauf Tauri

**Befund.** In `reports/screenshots/tauri/1365x768-members-dark-gold.png` und
`940x740-members-light-aurora.png` waren rechte Spalten der Mitgliedertabelle
abgeschnitten („Aktion“ bzw. „Status/Aktion“).

**Ursache.** `.member-cols` hatte starre Spaltenbreiten mit einer Summe von
ca. 1134 px; `.table-inner` und die Tabellenzeilen erzwangen zusätzlich
`min-width: 860px`, während `.table-card { overflow: hidden }` den Überlauf
abschnitt. Bei 940×740 (Sidebar 62 px) und 1365×768 reichte der Platz nicht.

**Korrektur.** In `prototypes/tauri/src/styles.css` wurden die
Mitgliederspalten auf flexible `fr`-Breiten mit kleineren Mindestbreiten
umgestellt (Summe Mindestbreite ~746 px inkl. Abständen/Innenabstand),
`#members-inner` auf `width: 100%; min-width: 0`, und die 860-px-Mindestbreite
für Mitgliederzeilen per spezifischerer Regel aufgehoben. Lange Inhalte
kürzen per Ellipsis; die übrigen Ansichten (Booster-Tabelle, Module,
Dashboard) blieben unverändert. Der Tauri-Prototyp wurde neu gebaut
(`npm run build`, Release NSIS, EXIT 0). Die 15 Tauri-Screenshots wurden mit
`scripts/screenshots.mjs --only tauri` neu erzeugt, das Manifest wurde mit den
30 bestehenden Electron-/GPUI-Einträgen zusammengeführt (45 Einträge,
Dateigrößen aktualisiert) und alle 15 neuen Tauri-Aufnahmen wurden visuell
geprüft.

**Ergebnis.** Beide beanstandeten Aufnahmen zeigen jetzt alle 10 Spalten
vollständig (1365×768: alle Spalten inkl. „Aktion“; 940×740: alle Spalten inkl.
„Status“, „Letzte Aktivität“, „Aktion“, Texte teils per Ellipsis gekürzt).
Aktualisiert: `reports/SCREENSHOT-PRUEFPROTOKOLL.md`,
`docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md` §8. Die übrigen 13 Tauri-Aufnahmen
zeigen keine neuen Auffälligkeiten. Durch den Neubau änderten sich die
Artefaktgrößen minimal (EXE 3.289.088 → 3.289.600 B, Installer 1.206.660 →
1.206.631 B); die historischen Messwerte in `benchmarks.json` bleiben als
Messstand unverändert, die Neubau-Größen sind in TECHVERGLEICH §3.4/§10
genannt.

## P02-F06 – Benchmark-Aggregation

**Befund.** Bei zwei Benchmark-Läufen (`benchRuns`, Länge 2) gingen in
`interaction` und `resources.benchLoad` nur die Werte des letzten Laufs ein
(`benchRuns[benchRuns.length - 1]`), obwohl beide Läufe gültig waren. Bei den
Startwerten (`start.*.raw`) war die Statistik dagegen korrekt.

**Ursache.** `const bench = benchRuns[benchRuns.length - 1].bench;` und die
Übernahme des letzten `loadSample`; die übrigen Läufe blieben nur im Array
`benchRuns` liegen.

**Korrektur.** `aggregateBenchRuns()` wertet alle gültigen Läufe aus
(`runs`, `skipped`, `perRun` je Kennzahl). Da die interne Suite je Lauf nur
Zusammenfassungen liefert, gilt transparent: `median`/`mean` = Median/Mittel
der Lauf-Mediane (Fallback Lauf-Mittel), `min`/`max` aus Lauf-Minima/-Maxima
(falls vorhanden, sonst aus Lauf-Medianen; `minMaxBasis`), `p95` = Maximum der
Lauf-P95 (konservativ), `n` = Summe der Aktionen. Für Animation gilt
`fpsAvg` = Mittel der Lauf-Mittel, `frameMsP95` = Maximum der Lauf-P95,
`samples` = Summe; Soak-Zähler und Fehler werden über alle Läufe summiert.
`aggregateLoadSamples()` führt die Lastproben beider Läufe zu einer Reihe
(n=28) zusammen. Die historischen Rohdaten wurden nicht verändert;
`--reaggregate` erzeugt JSON/CSV neu, künftige Voll-Läufe nutzen dieselbe
Aggregation.

**Ergebnis (Auszug, 2 gültige Läufe):**

| Kennzahl | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Modulwechsel Median / P95 (n=200) | 35,35 / 180,3 ms | 35,2 / 36,3 ms | 72,593 / 81,649 ms |
| 500-Zeilen-Tabelle Median / P95 (n=20) | 149,725 / 175,6 ms | 35,4 / 36,6 ms | 73,479 / 86,291 ms |
| FPS Ø (Mittel der Läufe) | 56,35 | 56,75 | 35,72 |
| Frame-P95 (Maximum der Lauf-P95) | 18,5 ms | 18,2 ms | 88,158 ms |
| Soak-Fehler (Summe) | 0 | 0 | 0 |
| Last-RAM WS Median (Mittel), n=28 | 645,21 (630,68) MB | 515,48 (521,05) MB | 59,49 (59,50) MB |
| Last-CPU je Kern Median (Mittel), n=28 | 87,337 (89,983) % | 71,842 (76,658) % | 5,092 (6,402) % |

Vorher (nur letzter Lauf) waren z. B. für Electron 35,5 / 180,3 ms, 142,8 /
175,6 ms, 56,5 fps, 18,2 ms und 660,35 MB WS ausgewiesen. Die neue Aggregation
ist in `methodology.interaction` und `aggregation` je Prototyp dokumentiert.

## P02-F07 – Größenvergleich

**Befund.** Die Doku stellte Tauri mit „1,21 MB“ als kleinste Anwendung dar,
ohne klar zu trennen: Installergröße, tatsächlich ausgelieferte Dateien,
installierte Anwendungsgröße, zusätzlich benötigte System-Runtime (WebView2)
und spätere Größe inklusive Bot-Engine.

**Korrektur.** TECHVERGLEICH §1, §3.4, §5, §9, §10, §11 und §12
unterscheiden jetzt ausdrücklich:

| Kategorie | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Installergröße (NSIS, unsigniert) | 121.545.028 B (121,5 MB) | 1.206.660 B (1,21 MB) | kein Installer |
| Tatsächlich ausgelieferte Dateien | EXE 250.922.496 B + Ressourcen im `win-unpacked` | EXE 3.289.088 B (Neubau nach P02-F05: 3.289.600 B) | EXE 15.704.576 B |
| Installierte Anwendungsgröße | 375.289.519 B (`win-unpacked`) | 3.289.088 B EXE; exakte Installationsgröße nicht separat gemessen | 15.704.576 B EXE |
| Zusätzliche System-Runtime | keine (Chromium/Node enthalten) | WebView2 (Windows 11 vorinstalliert, 0 B im Paket; sonst mitzuliefern, Größe nicht gemessen) | DirectX 11 / GPU-Treiber |
| Spätere Größe inkl. Bot-Engine | nicht gemessen | nicht gemessen (Node.js, Discord.js, better-sqlite3, Halo, Daten zusätzlich) | nicht gemessen |

Es wird keine Gesamtgröße für FHCC 5.0 behauptet; die spätere Größe ist in
Phase 03/07 zu messen. Die historischen Artefaktgrößen in
`benchmarks.json` bleiben erhalten; die Neubau-Größen des Tauri-Prototyps
nach dem Layout-Fix stehen in TECHVERGLEICH §3.4/§10.

## Prüfungen dieser Nachkorrektur

- `node --check scripts/benchmarks.mjs` OK.
- `node scripts/benchmarks.mjs --reaggregate` OK; Rohdaten (Start-Raws,
  Serien, `benchRuns`) vor/nach bytegleich.
- `node scripts/benchmarks.mjs --gpu-load` OK; drei Prototypen `available`.
- Tauri-Prototyp `npm run build` OK; 15 Screenshots neu erzeugt, Manifest
  45 Einträge, alle 15 visuell geprüft.
- `npm run check:docs`, `npm test`, `npm run check:json`, `npm run lint`,
  `npm run check:syntax`: Ergebnisse werden nach der Integration im
  Phase-03-Abschlussbericht genannt.

## Offene Punkte / Grenzen

- GPU unter Last: nur ein Nachmesslauf mit einem Sample je Prototyp; kein
  Langzeit-Mittel. Die historischen Hauptlauf-Lastwerte bleiben
  `not_measured`.
- Interne Suite ohne Roh-Einzelwerte: Aggregation über Lauf-Zusammenfassungen
  (Median der Lauf-Mediane, P95 als Maximum); dokumentiert, nicht kaschiert.
- Die interne CPU-Normierung nutzt 16 logische Prozessoren des Mini-PCs; auf
  anderer Hardware ist `cpuPercentTotal` entsprechend der Kernanzahl zu
  lesen.
- Der Tauri-Neubau für P02-F05 wurde nicht als neue Messreihe behandelt;
  Artefaktgrößen des Neubaus sind nur als Differenz dokumentiert.
- P02-F08 (GitHub Actions) wird im Phase-03-Abschnitt ergänzt.
