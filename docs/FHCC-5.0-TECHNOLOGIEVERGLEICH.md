# FHCC 5.0 – Technologievergleich

Stand: 18.12.2026 · Phase 02 · Grundlage: drei Release-Prototypen mit
identischen synthetischen Daten, einheitlicher Benchmark-Harness,
45 Screenshots und Quellenrecherche. **P02-Nachkorrektur** (F01–F07):
[PHASE-02-NACHKORREKTUR](../reports/PHASE-02-NACHKORREKTUR.md).

- Rohdaten: [reports/benchmarks.json](../reports/benchmarks.json) ·
  [reports/benchmarks.csv](../reports/benchmarks.csv) ·
  [reports/benchmarks-gpu-load.json](../reports/benchmarks-gpu-load.json)
  (fokussierte GPU-unter-Last-Nachmessung) ·
  [reports/build-times.json](../reports/build-times.json)
- Screenshots: [reports/screenshots/](../reports/screenshots/) (Manifest mit
  Dateigrößen und Metadaten in `manifest.json`, ohne SHA-256-Feld);
  Sichtprüfung aller 45 Aufnahmen:
  [SCREENSHOT-PRUEFPROTOKOLL](../reports/SCREENSHOT-PRUEFPROTOKOLL.md)
- Prototypen: [prototypes/README.md](../prototypes/README.md)
- Gewichtung und Empfehlung:
  [ENTSCHEIDUNGSMATRIX](FHCC-5.0-ENTSCHEIDUNGSMATRIX.md)

## 1. Kandidaten

| | A: Electron | B: Tauri 2 | C: Rust + GPUI |
| --- | --- | --- | --- |
| Version im Prototyp | Electron 45.8.2, Chromium 156.0.8078.159, Node 24.24.0 | Tauri 2.13.1 (Crate 2.13.1, wry 0.58.2, tao 0.38.0), WebView2 159.0.4402.55 | GPUI 0.3.0 + gpui_platform 0.3.0, Rust 1.100.1 |
| Oberfläche | HTML/CSS/JS in Chromium | HTML/CSS/JS in WebView2 | Native GPU-Elemente |
| Prozesse im Leerlauf | 4 | 7 (Host + 6 WebView2) | 1 |
| Installergröße (nur Client) | NSIS, 121,5 MB | NSIS, 1,21 MB | keiner |
| EXE | 250,9 MB | 3,29 MB | 15,70 MB |
| Installierte Anwendungsgröße | 375,3 MB (`win-unpacked`) | 3,29 MB EXE + System-WebView2 (ohne Bot-Engine) | 15,70 MB |
| Sauberer Release-Build | 25,8 s | 113,8 s | 103,0 s |

**Hinweis zur Fairness:** Alle drei Prototypen sind Release-Builds. GPUI lädt
keine Webinhalte, hat keinen Installer und kein Backend; Tauri und Electron
haben kein Backend. Gemessen wurde jeweils die gesamte App (UI-Anteil). Die
Werte sind auf demselben Mini-PC unter denselben Störfaktoren (produktive
FHCC-App, Ollama, Discord-Client) erhoben.

## 2. Prototyp-Umsetzung und Parität

Alle drei Prototypen nutzen `prototypes/shared/data.json` (SHA-256
`ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8`):
33 Module, 72 Basismitglieder (500 virtuelle Tabellenzeilen), 16 Booster-Rollen
(8 Staffel, 6 Farbe, 2 Trenner), 5 Akzente, Themes Dunkel/Hell, 5 Ansichten.

| Bereich | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Fenster, eigenes Titelleisten-Layout | ja (Chromium-Rahmenlos) | ja (dekorationslos, Rust-Fenstersteuerung) | ja (eigene Hitboxen) |
| Minimieren/Maximieren/Schließen | ja | ja | ja (Klick nicht automatisiert geprüft) |
| Navigation + `Strg+1…5`, `Strg+K` | ja | ja | ja |
| Dashboard, Module (33), Booster, Branding, Mitglieder | ja | ja | ja |
| Suche, Filter, Dropdowns, Schalter, Checkboxen, Radios | ja | ja | ja (Checkboxen als Auswahl) |
| Dialoge | ja, mit Fokusfalle | ja, mit Fokusfalle | ja, **ohne vollständige Fokusfalle** |
| Toasts, Tooltips | ja | ja | ja (Tooltips nur an i-Symbolen) |
| Lade-/Fehlerzustand | ja | ja | ja |
| Dunkel/Hell, 5 Akzente, Sternenhimmel | ja | ja | ja |
| Animation an/aus, Fehler simulieren | ja | ja | ja |
| 500-Zeilen-Tabelle virtualisiert | ja | ja | ja (GPUI nativ/GPU; Rendering-Aufwand nicht vollständig vergleichbar, P02-F04) |
| Skalierung `--scale` | ja | ja | ja |
| Barrierefreiheit (Rollen/ARIA/AccessKit) | ARIA/DOM | ARIA/DOM in WebView2 | **keine AccessKit-Annotationen** |
| Webvorschau / eingebetteter Browser | ja (Chromium) | ja (WebView2) | **nein** (nur mit Zusatzcrate) |
| Bilder / animierte Bilder | ja | ja | **nein** im Prototyp |
| Installer | ja | ja | **nein** |
| System-Tray | nicht im Prototyp | nicht im Prototyp | nein |

## 3. Messergebnisse

### 3.1 Startverhalten (je 10 Warm- und 10 Kaltstarts, 1365×768, Dashboard)

Wanduhr = externe Zeit von `spawn()` bis zur Ready-Datei (Fenster sichtbar und
bedienbar, 5-ms-Abfrage). Interne Marke = App-Uhr bis zum selben Punkt.
Kaltstart = Anwendungscache geleert (Electron-Profil bzw. WebView2-Daten),
3 s Wartezeit; Windows-Dateicache nicht geleert.

| Kennzahl (ms) | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| **Warm Wanduhr** Median | **299,7** | 642,1 | 219,6 |
| Warm Mittelwert | 337,4 | 633,2 | 217,2 |
| Warm Min / Max | 297,2 / 646,9 | 596,5 / 657,1 | 186,9 / 234,3 |
| Warm P95 | 646,9 | 657,1 | 234,3 |
| **Kalt Wanduhr** Median | **579,1** | 648,8 | 232,4 |
| Kalt Mittelwert | 543,7 | 654,1 | 220,3 |
| Kalt Min / Max | 453,8 / 627,9 | 638,6 / 676,1 | 173,4 / 264,2 |
| Kalt P95 | 627,9 | 676,1 | 264,2 |
| Interne Ready-Marke warm (Median) | 246,3 | 617,0 | 199,1 |
| Interne Ready-Marke kalt (Median) | 530,9 | 632,0 | 210,6 |

Befund: GPUI startet am schnellsten und am gleichmäßigsten. Electron ist warm
klar schneller als Tauri, kalt verliert es durch den geleerten Chromium-Cache
(~280 ms Unterschied), bleibt aber vor Tauri. Tauri profitiert kalt kaum vom
geleerten WebView2-Profil, weil WebView2-Runtime und EXE im Dateicache bleiben.
Electron hat einen Warm-Ausreißer (646,9 ms Maximum).

### 3.2 Ressourcen (Prozessbaum, 6-s-Fenster nach 6,5 s Aufwärmzeit)

P02-F01/F03: Alle Werte sind **Median (Mittelwert)** aus den 6 Rohproben je
Fenster (Zeitreihe in `benchmarks.json`). Working Set (WS) und Private Bytes
in MB; CPU einmal als Prozent **eines logischen Kerns** (Originalwert) und
zusätzlich **normiert auf die gesamte CPU-Kapazität** (Wert / 16 logische
Prozessoren). GPU-Speicher und -Auslastung aus Windows-Zählern (ein Sample am
Ende des Fensters, Status `available` im Leerlauf).

| Zustand | Kennzahl | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- | --- |
| **Leerlauf mit Animation** | WS Median (Mittel) | 335,78 (336,45) MB | **390,99 (390,74) MB** | **54,17 (54,17) MB** |
| | Privat Median (Mittel) | 226,53 (226,84) MB | 328,72 (354,70) MB | 46,46 (46,46) MB |
| | CPU je Kern Median (Mittel) | 31,68 (31,68) % | 35,57 (34,60) % | **1,57 (1,85) %** |
| | CPU normiert gesamt Median (Mittel) | 1,98 (1,98) % | 2,22 (2,16) % | **0,10 (0,12) %** |
| | GPU-Speicher | 80,87 MB | 172,89 MB | 33,10 MB |
| | GPU-Auslastung | 7,35 % | 27,74 % | 1,19 % |
| | Prozesse | 4 | 7 | 1 |
| **Leerlauf ohne Animation** | WS Median (Mittel) | 323,10 (323,15) MB | 368,27 (368,30) MB | 54,08 (54,08) MB |
| | CPU je Kern Median (Mittel) | 0,00 (0,26) % | 0,79 (1,85) % | 0,00 (1,05) % |
| | CPU normiert gesamt Median (Mittel) | 0,00 (0,02) % | 0,05 (0,12) % | 0,00 (0,07) % |
| | GPU-Speicher | 75,34 MB | 66,23 MB | 20,90 MB |
| **500-Zeilen-Tabelle** | WS Median (Mittel) | 396,53 (396,56) MB | 381,71 (381,74) MB | 57,09 (57,09) MB |
| | CPU je Kern Median (Mittel) | 0,00 (0,00) % | 0,00 (0,27) % | 0,00 (0,00) % |
| | GPU-Speicher | 65,05 MB | 68,73 MB | 20,84 MB |
| **Last (interne Benchmark-Suite, 2 Läufe, n=28)** | WS Median (Mittel) | 645,21 (630,68) MB | 515,48 (521,05) MB | **59,49 (59,50) MB** |
| | Privat Median (Mittel) | 788,39 (787,51) MB | 708,31 (706,25) MB | 52,82 (52,87) MB |
| | CPU je Kern Median (Mittel) | 87,34 (89,98) % | 71,84 (76,66) % | **5,09 (6,40) %** |
| | CPU normiert gesamt Median (Mittel) | 5,46 (5,62) % | 4,49 (4,79) % | **0,32 (0,40) %** |
| **GPU unter Last (Hauptlauf)** | Status | `not_measured` | `not_measured` | `not_measured` |
| **GPU unter Last (Nachmessung P02-F02, 1 Lauf)** | Speicher / Auslastung | 101,54 MB / 7,54 % | 409,34 MB / 20,82 % | **33,98 MB / 1,06 %** |

Befunde:

- **Leerlauf mit Animation** ist bei Electron und Tauri teuer (~32–36 % eines
  Kerns bzw. ~2,0–2,2 % der gesamten CPU, 7–28 % GPU), weil der Sternenhimmel
  als Dauer-Animation läuft. Ohne Animation fallen beide auf unter 2 % eines
  Kerns (0,00–0,05 % gesamt) ab. GPUI bleibt auch mit Animation unter 2 % eines
  Kerns (0,10 % gesamt) und ~1 % GPU.
- **Tauri hat im Leerlauf den höchsten RAM-Bedarf** (390,99 MB Median), höher
  als Electron (335,78 MB), verursacht durch sechs WebView2-Prozesse und
  172,89 MB GPU-Speicher. Bei Last liegt Tauri (515,48 MB Median) unter Electron
  (645,21 MB Median).
- **GPU unter Last (Nachmessung):** Tauri hat mit 409,34 MB den höchsten
  GPU-Speicher, Electron 101,54 MB, GPUI 33,98 MB. Die historischen Lastwerte
  des Hauptlaufs wurden nicht mit GPU-Abfrage erhoben und tragen deshalb den
  Status `not_measured` (nicht `null` als Messwert, nicht „technisch nicht
  messbar“). Die Nachmessung steht getrennt in
  [reports/benchmarks-gpu-load.json](../reports/benchmarks-gpu-load.json).
- **GPUI ist in allen Zuständen um etwa Faktor 6–12 sparsamer** (54–59 MB,
  ein Prozess).
- Die Werte enthalten keinen separaten Backend-Dienst (keiner vorhanden);
  ein späterer Node-Bot-Dienst kommt bei allen drei Optionen hinzu.

### 3.3 Bedienung und Animation (interne Suite, 2 gültige Läufe aggregiert)

P02-F06: Die Suite lief je Prototyp zweimal; alle gültigen Läufe sind
aggregiert (nicht mehr nur der letzte Lauf). Die Prototypen liefern je Lauf
nur Zusammenfassungen (keine Roh-Einzelwerte). Dargestellt ist der **Median
der Lauf-Mediane**; P95 ist das **Maximum der Lauf-P95-Werte** (konservativ);
Details je Lauf stehen unter `interaction.*.perRun` in `benchmarks.json`.

| Kennzahl (2 Läufe) | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Modul-/Ansichtswechsel Median / P95 (n=200 Aktionen) | 35,35 / 180,3 ms | **35,2 / 36,3 ms** | 72,59 / 81,65 ms |
| Theme-Wechsel Median / P95 (n=100) | 35,33 / 36,5 ms | **35,25 / 36,7 ms** | 73,36 / 87,72 ms |
| Akzentwechsel Median (n=50) | 35,25 ms | **35,15 ms** | 73,92 ms |
| Suche Median (n=50) | **34,25 ms** | 35,25 ms | 72,78 ms |
| Dialog öffnen Median (n=100) | 35,35 ms | **34,7 ms** | 73,46 ms |
| Toast Median (n=50) | **35,2 ms** | 35,3 ms | 73,31 ms |
| 500-Zeilen-Tabelle Median / P95 (n=20) | 149,73 / 175,6 ms | **35,4 / 36,6 ms** | 73,48 / 86,29 ms |
| Sternenhimmel 5 s: Ø fps (Mittel der Läufe) | 56,35 (56,2–56,5) | **56,75 (56,7–56,8)** | 35,72 (35,15–36,29) |
| Frame-Zeit P95 (Maximum der Lauf-P95) | 18,5 ms | **18,2 ms** | 88,16 ms |
| Soak (2×200 Modul-, 2×100 Theme-, 2×100 Dialoge) Fehler | 0 | 0 | 0 |

Befunde:

- Electron und Tauri liegen bei ~35 ms (zwei Frames bei 60 Hz, also an der
  Messgrenze durch den Bildtakt). Electron hat beim Modulwechsel einen
  P95-Ausreißer von 180,3 ms (erster Wechsel nach Last).
- Tauri baut die 500-Zeilen-Tabelle etwa viermal schneller auf als Electron
  (35,4 ms vs. 149,7 ms Median über beide Läufe).
- GPUI liegt bei allen Aktionen bei ~73 ms (ca. zwei bis drei Frames bei
  ~36 fps) und erreicht nur 35,72 fps im Sternenhimmel (Frame-P95 bis
  88,16 ms). Die Aktionen warten auf den nächsten Frame; das ist die gemessene
  Realität auf diesem System (virtuelles Display, produktive FHCC lief
  parallel), keine Schätzung.
- **P02-F04 (Vergleichbarkeit):** Die Mitgliedertabelle ist in allen drei
  Prototypen virtualisiert; GPUI rendert sie als native GPU-Elemente, Electron
  und Tauri als DOM/CSS. Der Rendering-Aufwand der 500-Zeilen-Tabelle ist daher
  nicht vollständig vergleichbar; die Tabellenzeiten sind Orientierungwerte,
  keine 1:1-Renderbenchmarks.
- Alle drei Prototypen liefen den Soak über beide Läufe ohne Fehler durch
  (0 Laufzeitfehler, 0 Abstürze).

### 3.4 Build, Artefakte, Stabilität

| Kennzahl | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Sauberer Release-Build | **25,8 s** | 113,8 s | 103,0 s |
| Installergröße (NSIS, unsigniert) | 121.545.028 B (121,5 MB) | **1.206.660 B (1,21 MB)** | – (kein Installer) |
| Tatsächlich ausgelieferte Dateien (EXE bzw. win-unpacked) | 250.922.496 B EXE; 375.289.519 B im Ordner `win-unpacked` (inkl. Chromium/Node-Ressourcen) | 3.289.088 B EXE (einzige Anwendungsdatei; WebView2 nicht gebündelt) | 15.704.576 B EXE |
| Installierte Anwendungsgröße | 375.289.519 B (375,3 MB) `win-unpacked` | 3.289.088 B (3,29 MB) EXE; exakte Installationsgröße inkl. Installer-Metadaten nicht separat gemessen | 15.704.576 B (15,70 MB) EXE, keine Installation |
| Zusätzlich benötigte System-Runtime | keine (Chromium/Node im Paket) | WebView2 159.0.4402.55: auf Windows 11 vorinstalliert, 0 B im Paket; ohne WebView2 muss die Runtime mitgeliefert/nachinstalliert werden (Größe nicht gemessen) | DirectX 11 / GPU-Treiber (System) |
| Spätere Größe inkl. Bot-Engine | nicht gemessen | nicht gemessen: Node.js-Engine (`apps/engine`) mit Discord.js, better-sqlite3, Halo-Anbindung und Daten kommt hinzu | nicht gemessen |
| Prozesse im Leerlauf | 4 | 7 | 1 |
| Laufzeitfehler im Soak (2 Läufe) | 0 | 0 | 0 |
| Abstürze | keine beobachtet | keine beobachtet | keine beobachtet |

Build-Methoden: Electron `rm -rf dist && npm run build` (electron-builder NSIS);
Tauri `cargo clean && npm run build`; GPUI `cargo clean && cargo build --release
--locked`. Build-Ausgaben bleiben lokal und sind nicht im Repository.

**P02-F07 (Größenvergleich):** Die Zahlen oben sind der Messstand des
Phase-02-Laufs. Der Tauri-Prototyp wurde für P02-F05 (Tabellenlayout) neu
gebaut; dabei änderten sich die Artefaktgrößen minimal auf 3.289.600 B EXE und
1.206.631 B Installer (keine neue Messreihe, nur die Neubau-Größe). Der kleine
Tauri-Installer ist **nicht** die Größe der späteren FHCC-5.0-Anwendung: Er
enthält nur den Tauri-Client; WebView2 ist System-Runtime, und die Node-Engine
mit ihren Abhängigkeiten sowie Daten kommen zusätzlich hinzu. Eine
Gesamtgröße von FHCC 5.0 wird hier nicht behauptet; sie ist in Phase 03/07 zu
messen.

## 4. Eignung für die FHCC-Anforderungen

Status: **umgesetzt** = im Prototyp vorhanden und praktisch geprüft
(Screenshots, Tastatur-/Mausbedienung oder Benchmark); **teilweise** = im
Prototyp vorhanden, mit Einschränkung; **technisch möglich** = mit der
Technologie machbar, aber im Prototyp **nicht umgesetzt**; **nicht umgesetzt**
= im Prototyp nicht vorhanden; **nicht geprüft** = keine praktische Prüfung.
Die Prototypen enthalten **keine** echten Editor-Ansichten (Embed Studio,
Website Studio, Ressourcen-Picker, Discord-Embed-Darstellung); diese Punkte
sind deshalb bei Electron und Tauri als „technisch möglich, nicht im Prototyp
umgesetzt“ und bei GPUI als „nicht umgesetzt“ bewertet.

| Anforderung | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Embed Studio mit Live-Vorschau | technisch möglich (Chromium), im Prototyp nicht umgesetzt | technisch möglich (WebView2), im Prototyp nicht umgesetzt | **nicht umgesetzt** (kein Webview; nur Zusatzcrate) |
| Website Studio mit echter Web-Vorschau | technisch möglich (Chromium), im Prototyp nicht umgesetzt | technisch möglich (WebView2), im Prototyp nicht umgesetzt | **nicht umgesetzt** |
| Komplexe Formulare | teilweise (DOM-Formulare im Prototyp: Eingaben, Dropdowns, Schalter, Checkboxen; kein Rich-Text-Editor) | teilweise (DOM-Formulare im Prototyp; kein Rich-Text-Editor) | teilweise (eigene Textfelder, einzeilig; keine mehrzeiligen/rich-text-Editoren) |
| Ressourcen-Picker (Emojis, Bilder, Rollen) | technisch möglich (DOM), im Prototyp nicht umgesetzt | technisch möglich (DOM), im Prototyp nicht umgesetzt | nicht umgesetzt (keine Bilddarstellung, keine Emoji-Auswahl) |
| Umfangreiche Tabellen | umgesetzt (500 Zeilen virtualisiert, 143 ms Aufbau) | umgesetzt (500 Zeilen virtualisiert, 35 ms) | umgesetzt (500 Zeilen, virtualisiert, 73 ms) |
| Tastaturnavigation | teilweise (Shortcuts Strg+1…5/Strg+K/Esc und Fokusfalle im Dialog implementiert; nicht jede Taste automatisiert getestet) | teilweise (Shortcuts und Fokusfalle implementiert; nicht jede Taste automatisiert getestet) | teilweise (Shortcuts, Esc, Tab; Fokusfalle im Dialog fehlt; Enter/Leertaste auf Buttons generisch nicht verdrahtet) |
| Zwischenablage | nicht geprüft | nicht geprüft | teilweise (Shortcuts im Textfeld implementiert, nicht praktisch geprüft) |
| Drag-and-drop | nicht geprüft | nicht geprüft | nicht umgesetzt |
| Dateidialoge | nicht geprüft (Electron-Dialog-API vorhanden) | nicht geprüft (Tauri-Dialog-Plugin möglich) | nicht umgesetzt |
| Fensterverwaltung (Min/Max/Close, Resize) | umgesetzt (eigene Titelleiste; Klicks nicht automatisiert geprüft) | umgesetzt (eigene Titelleiste; Klicks nicht automatisiert geprüft) | umgesetzt (eigene Hitboxen, nicht automatisiert geklickt) |
| System-Tray | nicht im Prototyp | nicht im Prototyp | nicht umgesetzt |
| Mehrmonitorbetrieb | nicht geprüft | nicht geprüft | nicht geprüft |
| Windows-Snap | nicht geprüft | nicht geprüft | nicht geprüft |
| Hohe DPI-Skalierung | App-Flag 125/150 % geprüft | App-Flag 125/150 % geprüft | App-Flag 125/150 % geprüft; keine native DPI-Prüfung |
| Accessibility | ARIA/DOM, Focus-Management (nicht mit Screenreader getestet) | ARIA/DOM in WebView2; Tauri-Issue #207 offen (nicht mit Screenreader getestet) | **nicht umgesetzt** (keine AccessKit-Rollen/Namen; Screenreader nicht getestet) |
| Texteingaben | umgesetzt (Suchfelder, Formulare) | umgesetzt (Suchfelder, Formulare) | teilweise (einzeilig, IME implementiert, nicht praktisch geprüft) |
| Unicode und Emojis | teilweise (Umlaute/Unicode sichtbar; Emojis nicht gezielt geprüft) | teilweise (Umlaute/Unicode sichtbar; Emojis nicht gezielt geprüft) | teilweise (Umlaute/Symbole sichtbar; Emojis nicht geprüft) |
| Bilddarstellung | nicht geprüft (Web-Fähigkeit vorhanden; keine Bilder im Prototyp) | nicht geprüft (Web-Fähigkeit vorhanden; keine Bilder im Prototyp) | **nicht umgesetzt** |
| Animierte Bilder | nicht geprüft | nicht geprüft | **nicht umgesetzt** |
| Discord-Embed-Darstellung | technisch möglich (HTML/CSS), im Prototyp nicht umgesetzt (nur eigene Karten) | technisch möglich (HTML/CSS), im Prototyp nicht umgesetzt (nur eigene Karten) | **nicht umgesetzt** (nur eigene Karten) |

## 5. Besondere Untersuchung Tauri 2

- **WebView2-Abhängigkeit:** Windows 11 liefert WebView2 159.0.4402.55
  vorinstalliert. Der Installer ist 1,21 MB klein, weil Runtime und Chromium
  nicht gebündelt werden. Auf Systemen ohne WebView2 (seltene Windows-10-
  Installationen) muss sie mitgeliefert oder nachinstalliert werden; ihre
  Größe wurde nicht gemessen.
- **Ressourcen:** Die WebView2-Prozessgruppe erhöht den RAM deutlich: 7 Prozesse,
  390,99 MB im Leerlauf (Median, mehr als Electron), 515,48 MB unter Last
  (Median über 2 Läufe). Der Vorteil liegt in Paketgröße,
  Build-Abhängigkeiten und Last-RAM, nicht im Leerlauf-RAM oder GPU-Speicher:
  Im Leerlauf hat Tauri mit 172,89 MB den höchsten GPU-Speicher, in der
  fokussierten Nachmessung unter Last mit 409,34 MB ebenfalls (Electron
  101,54 MB, GPUI 33,98 MB; GPU-Auslastung 20,82 %).
- **Getrennter Node.js-Dienst:** Im Prototyp gibt es kein Backend. Der Ansatz
  „Tauri-Client + bestehender Node-Bot-Dienst“ ist Architekturvorschlag; der
  Rust-Host kann später Teilfunktionen nativ übernehmen.
- **Größenvergleich (P02-F07):** Der Installer (1.206.660 B im Messstand;
  nach dem P02-F05-Neubau 1.206.631 B) und die ausgelieferte EXE (3.289.088 B
  bzw. 3.289.600 B) beschreiben nur den Tauri-Client. Die installierte
  Anwendungsgröße liegt in derselben Größenordnung (EXE plus Installer-
  Metadaten; nicht separat gemessen). WebView2 ist zusätzliche System-Runtime
  (auf Windows 11 vorhanden, sonst mitzuliefern). Die spätere FHCC-5.0-Größe
  umfasst zusätzlich die Node.js-Engine mit Discord.js, better-sqlite3 und
  Daten und ist nicht Teil dieser Messung. Die kleine Zahl ist kein Nachweis
  für die Gesamtgröße der künftigen Anwendung.
- **IPC-Berechtigungen:** Tauri-Capabilities erlauben feingranulare Rechte statt
  pauschalem Node-Zugriff wie in Electron; der Prototyp nutzt nur einen
  Rust-Befehl (`get_shared_data`) und das Frontend ohne Node-Integration.
- **SQLite außerhalb von Electron:** `better-sqlite3` bleibt im Node-Dienst
  unverändert nutzbar; ein Rust-Neubau der Datenhaltung wäre separat zu
  bewerten (SQLite-Crate, Migration).
- **Credential-Speicherung unter Windows:** Im Node-Dienst weiter DPAPI
  (CurrentUser); im Tauri-Host wäre ein Windows-Credential-Manager- oder
  DPAPI-Plugin nötig. Nicht im Prototyp umgesetzt.
- **WebView2 + CSP:** Website-/Embed-Vorschau braucht eine getrennte, gehärtete
  Webview-Instanz mit eigener CSP und ohne Zugriff auf die lokale API.

## 6. Besondere Untersuchung Rust + GPUI

- **API-Stabilität:** GPUI 0.3.0 (09.12.2026) ist Pre-1.0; Breaking Changes,
  keine MSRV-Garantie, folgt dem neuesten Stable-Rust ([SOURCES](../research/SOURCES.md) G1/G2).
- **Toolchain:** Mit Rust 1.99.1 schlug der Build fehl (`std::sync::DropGuard`
  erst ab 1.100); mit 1.100.1 baute der Prototyp. Das ist ein echtes
  Kompatibilitäts- und Wartungsrisiko.
- **Reife/Windows:** Windows wird über DirectX 11 unterstützt; GPUI ist die
  Oberfläche von Zed und seit Discord Phoenix stark im Fokus, aber das
  Ökosystem ist jung. Es gibt keine offizielle Komponentenbibliothek; Dialoge,
  Dropdowns, Tabellen, Eingabefelder, Tooltips und Fokusführung wurden im
  Prototyp selbst gebaut (Textfeld adaptiert aus dem offiziellen Beispiel
  `input.rs`).
- **Eigener Komponentenaufwand:** hoch. Für Formulare, Rich Text, Bilder,
  Emojis, Zwischenablage-Kontextmenüs, Drag-and-drop, Dateidialoge, Tray,
  Installer und Updates gibt es keine fertigen Bausteine.
- **Web-Inhalte:** GPUI bettet keinen Browser ein. Offizielle Beispiele nutzen
  `native_view` nur auf macOS; die Community-Crate `gpui-webview` (GPL-3.0-or-later,
  seit 16.11.2026) unterstützt WebView2, ist aber jung und lizenzrechtlich
  (GPL) für FHCC zu prüfen. Ohne Webview sind Embed Studio und Website Studio
  nicht möglich.
- **Rendering-Abhängigkeiten:** DirectX 11 / GPU-Treiber; auf dem Testsystem
  (virtuelles Display) ~36 fps. Ob auf nativer Hardware 60 fps erreicht werden,
  wurde nicht geprüft.
- **Barrierefreiheit:** AccessKit-Adapter vorhanden, aber Rollen, Namen,
  Zustände und Fokusfallen müssen von der App gesetzt werden; im Prototyp nicht
  umgesetzt und nicht mit Screenreader getestet.
- **Installer/Updates/Tray:** nicht vorhanden.

## 7. Besondere Untersuchung Electron

- **Stärken:** kürzester Build (25,8 s), wärmster Start (299,7 ms), größte
  Reife, volle Web-Fähigkeiten (Chromium), ARIA/Fokusfalle, beste
  Code-Kompatibilität zum Bestand (52 Preload-Kanäle, 57 IPC-Handler, 168
  HTTP-Routen im Bot). Electron 45.8.2 ist aktuell.
- **Schwächen:** größtes Paket (121,5 MB Installer, 375,3 MB entpackt),
  höchster Last-RAM (645,21 MB Median), 4 Prozesse, Chromium/Node-Angriffsfläche,
  hoher Leerlauf-CPU bei Animation (31,68 % eines Kerns, 1,98 % gesamt). Im
  Bestand zusätzlich deaktivierte
  CSP und monolithischer Bot-Prozess (Altlasten, nicht Electron-spezifisch).
- **Wartung:** häufige Chromium-Updates, große Abhängigkeitskette; das Ziel
  „langfristig ohne technische Altlasten“ wird nur teilweise erreicht.

## 8. Fenster- und Designmatrix (Sichtprüfung der 45 Screenshots)

Geprüft: 1920×1080, 1365×768, 940×740; Dunkel/Hell; Akzente Aurora, Ember,
Abyss, Rose, Gold; Skalierung 100/125/150 %; Fehlerzustand; Dialoge/Screens
in der Matrix.

| Prototyp | Beobachtung |
| --- | --- |
| Electron | 3-spaltiges Modulraster bei 1365×768 und 150 % sauber; bei 940×740 klappt die Sidebar zur Icon-Leiste, Dashboard-Karten umbrechen, kein horizontaler Überlauf; Fokus- und Fehlerzustände sichtbar. |
| Tauri | Sidebar klappt bei 940×740 zur Icon-Leiste; Dashboard und Module sauber; **Mitgliedertabelle nach P02-F05 korrigiert:** flexible Spaltenbreiten, bei 1365×768 und 940×740 alle Spalten inkl. „Status“ und „Aktion“ sichtbar (lange Texte per Ellipsis gekürzt), kein horizontaler Überlauf; Fehlerzustand und helle Themes sauber. Die 15 Tauri-Aufnahmen wurden neu erzeugt und geprüft. |
| GPUI | Kompakte Spalten unter 1080 logischen Pixeln; Dashboard bei 940×740 zweispaltig, Diagramm teilweise unter dem Falz (Scrollbereich); 150 %-Skalierung lesbar; Umlaute/Symbole sichtbar; keine Bilder/Emojis. |

Keine Überlappungen oder abgeschnittenen Texte in den geprüften Kernansichten;
der frühere Befund an der Tauri-Mitgliedertabelle ist mit P02-F05 behoben und
dokumentiert im [SCREENSHOT-PRUEFPROTOKOLL](../reports/SCREENSHOT-PRUEFPROTOKOLL.md).
Die Screenshots sind Vergleichsmaterial, keine Designfreigabe.

## 9. Vor- und Nachteile (Kurzfassung)

**Electron**
- + höchste Code-Kompatibilität, schnellster Build und Warmstart, volle
  Web-/Editor-/Barrierefreiheitsfähigkeit, ausgereift
- − größtes Paket, höchster RAM unter Last, Chromium/Node-Angriffsfläche,
  Leerlauf-CPU bei Animation, Altlasten-Risiko

**Tauri 2**
- + kleinstes Client-Paket (1,21 MB Installer, 3,29 MB EXE), Sicherheits-/
  Capability-Modell, Rust-Host, Web-UI bleibt (React möglich), schnellste
  Tabellen und Interaktionen, WebView2-Vorschauen
- − höchster Leerlauf-RAM (WebView2, 391 MB) und höchster GPU-Speicher unter
  Last (409 MB), langsamer Start (642 ms), 7 Prozesse, WebView2-Abhängigkeit,
  2 Sprachen/2 Toolchains, Build 113,8 s; Gesamtgröße inkl. späterer Bot-Engine
  nicht durch den Installer abgedeckt

**Rust + GPUI**
- + niedrigster RAM (54–59 MB), niedrigste CPU (1,6–6,4 % je Kern; 0,1–0,4 %
  gesamt), niedrigster GPU-Speicher (34–173 MB), schnellster und
  gleichmäßigster Start (220–232 ms), ein Prozess, native GPU-Oberfläche
- − 35,7 fps / ~73 ms Aktionen, kein Webview (Embed/Website Studio fehlen),
  keine Bilder/Emojis, keine Barrierefreiheits-Annotationen, kein Installer/
  Tray, Pre-1.0-API, hoher Eigenaufwand

## 10. Vergleichsmessungen auf einen Blick

Alle Werte sind tatsächliche Messungen desselben Harness auf demselben
Mini-PC (Release-Builds; Start n = 10 warm + 10 kalt; Ressourcen 6 Proben je
Fenster; interne Suite 2 gültige Läufe; nach P02-F01/F03/F06 korrigiert
aggregiert). Median (Mittel) in MB bzw. Prozent. „n. v.“ = nicht vergleichbar
bzw. nicht vorhanden; „n. m.“ = nicht gemessen; „not_measured“ = GPU-Indikator
im Hauptlauf nicht angefordert.

| Messgröße | Electron | Tauri 2 | Rust + GPUI | Hinweis |
| --- | --- | --- | --- | --- |
| **RAM** Leerlauf mit Animation, WS Median (Mittel) | 335,78 (336,45) MB | 390,99 (390,74) MB | **54,17 (54,17) MB** | Prozessbaum; Tauri inkl. 6 WebView2-Prozesse |
| RAM Leerlauf ohne Animation, WS Median (Mittel) | 323,10 (323,15) MB | 368,27 (368,30) MB | 54,08 (54,08) MB | |
| RAM 500-Zeilen-Tabelle, WS Median (Mittel) | 396,53 (396,56) MB | 381,71 (381,74) MB | 57,09 (57,09) MB | GPUI-Tabelle virtualisiert (P02-F04) |
| RAM Last, interne Suite (WS / Privat, Median) | 645,21 / 788,39 MB | 515,48 / 708,31 MB | **59,49 / 52,82 MB** | 2 Läufe, n=28 Proben |
| **CPU** Leerlauf mit Animation, je Kern Median (Mittel) | 31,68 (31,68) % | 35,57 (34,60) % | **1,57 (1,85) %** | Originalwert: 1 logischer Kern = 100 % |
| CPU Leerlauf mit Animation, normiert gesamt Median (Mittel) | 1,98 (1,98) % | 2,22 (2,16) % | **0,10 (0,12) %** | CPU je Kern / 16 logische Prozessoren |
| CPU Leerlauf ohne Animation, je Kern Median (Mittel) | 0,00 (0,26) % | 0,79 (1,85) % | 0,00 (1,05) % | |
| CPU Last, je Kern Median (Mittel) | 87,34 (89,98) % | 71,84 (76,66) % | **5,09 (6,40) %** | 2 Läufe, n=28 Proben |
| CPU Last, normiert gesamt Median (Mittel) | 5,46 (5,62) % | 4,49 (4,79) % | **0,32 (0,40) %** | CPU je Kern / 16 |
| **GPU** Speicher Leerlauf mit Animation | 80,87 MB | 172,89 MB | **33,10 MB** | Status `available`; Windows-GPU-Zähler, ein Sample |
| GPU-Auslastung Leerlauf mit Animation | 7,35 % | 27,74 % | **1,19 %** | Summe aller Engines |
| GPU Speicher Last (Hauptlauf) | `not_measured` | `not_measured` | `not_measured` | P02-F02: im historischen Lastpfad nicht angefordert |
| GPU Speicher / Auslastung Last (Nachmessung P02-F02) | 101,54 MB / 7,54 % | 409,34 MB / 20,82 % | **33,98 MB / 1,06 %** | Status `available`; 1 Lauf; `benchmarks-gpu-load.json` |
| **Kaltstart** Wanduhr Median / Mittel / Min / Max / P95 | 579,1 / 543,7 / 453,8 / 627,9 / 627,9 ms | 648,8 / 654,1 / 638,6 / 676,1 / 676,1 ms | **232,4 / 220,3 / 173,4 / 264,2 / 264,2 ms** | n = 10; nur App-Cache geleert, OS-Dateicache nicht |
| Kaltstart intern (App-Uhr) Median | 530,9 ms | 632,0 ms | 210,55 ms | |
| **Warmstart** Wanduhr Median / Mittel / Min / Max / P95 | **299,7 / 337,4 / 297,2 / 646,9 / 646,9 ms** | 642,1 / 633,2 / 596,5 / 657,1 / 657,1 ms | 219,6 / 217,2 / 186,9 / 234,3 / 234,3 ms | n = 10; P95 bei n=10 = Maximum |
| Warmstart intern (App-Uhr) Median | 246,25 ms | 617,0 ms | 199,1 ms | |
| **FPS** Sternenhimmel 5 s, Ø über 2 Läufe | 56,35 fps | **56,75 fps** | 35,72 fps | 60-Hz-Anzeige begrenzt Electron/Tauri |
| **Frametimes** P95 (Maximum der Lauf-P95) | 18,5 ms | **18,2 ms** | 88,16 ms | 2 Läufe; Samples gesamt 564 / 569 / 354 |
| **Reaktionszeiten** Modulwechsel Median / P95 | 35,35 / 180,3 ms | **35,2 / 36,3 ms** | 72,59 / 81,65 ms | 2 Läufe, n=200 Aktionen; Electron-P95 ist ein Ausreißer |
| Theme-Wechsel Median / P95 | 35,33 / 36,5 ms | **35,25 / 36,7 ms** | 73,36 / 87,72 ms | 2 Läufe, n=100 |
| Akzentwechsel Median | 35,25 ms | **35,15 ms** | 73,92 ms | 2 Läufe, n=50 |
| Suche Median | **34,25 ms** | 35,25 ms | 72,78 ms | 2 Läufe, n=50 |
| Dialog öffnen Median | 35,35 ms | **34,7 ms** | 73,46 ms | 2 Läufe, n=100 |
| Toast Median | **35,2 ms** | 35,3 ms | 73,31 ms | 2 Läufe, n=50 |
| 500-Zeilen-Tabelle Median / P95 | 149,73 / 175,6 ms | **35,4 / 36,6 ms** | 73,48 / 86,29 ms | 2 Läufe, n=20; GPUI virtualisiert (P02-F04) |
| **Langzeitstabilität** Soak (2×200 Modul-, 2×100 Theme-, 2×100 Dialoge) | 0 Fehler, 0 Abstürze | 0 Fehler, 0 Abstürze | 0 Fehler, 0 Abstürze | kurzzeitiger Soak (Minuten), kein Stunden-Soak |
| Speicherentwicklung über die Lastmessung | 645,21 MB WS (Median) | 515,48 MB WS (Median) | 59,49 MB WS (Median) | kein Leck-Test über Stunden |
| **Installergröße** (NSIS, unsigniert) | 121.545.028 B (121,5 MB) | **1.206.660 B (1,21 MB)** | n. v. (kein Installer) | Messstand Phase 02; P02-F05-Neubau: 1.206.631 B |
| **Installierte Anwendungsgröße** | 375.289.519 B (375,3 MB) `win-unpacked` | 3.289.088 B (3,29 MB) EXE + System-WebView2; exakte Installationsgröße nicht separat gemessen | 15.704.576 B (15,70 MB) EXE | nicht die spätere Gesamtgröße inkl. Bot-Engine |
| **Tatsächlich ausgelieferte Dateien** | EXE 250.922.496 B + Ressourcen im `win-unpacked` | EXE 3.289.088 B (bzw. 3.289.600 B nach P02-F05-Neubau) | EXE 15.704.576 B | Tauri: WebView2 System-Runtime (Win11 vorinstalliert, sonst zusätzlich) |
| **Spätere Größe inkl. Bot-Engine** | nicht gemessen | nicht gemessen (Node.js + Discord.js + better-sqlite3 + Daten zusätzlich) | nicht gemessen | keine Aussage zur Gesamtgröße von FHCC 5.0 |
| **Build-Zeit** sauberer Release-Build | **25,8 s** | 113,8 s | 103,0 s | je ein Lauf; Cargo-Registry/WebView2 vorhanden |
| Prozesse im Leerlauf | 4 | 7 | 1 | Prozessbaum |

Quellen: [benchmarks.json](../reports/benchmarks.json),
[benchmarks.csv](../reports/benchmarks.csv),
[benchmarks-gpu-load.json](../reports/benchmarks-gpu-load.json),
[build-times.json](../reports/build-times.json). Details und Grenzen der
Aggregation: [PHASE-02-NACHKORREKTUR](../reports/PHASE-02-NACHKORREKTUR.md).

## 11. Nicht durchführbare oder nicht vergleichbare Prüfungen

| Prüfung | Status | Grund / Einschränkung |
| --- | --- | --- |
| Embed Studio Live-Vorschau, Website Studio Web-Vorschau | für GPUI **nicht vergleichbar** | GPUI bettet keinen Browser ein; nur mit Zusatzcrate (`gpui-webview`, GPL-3.0-or-later, jung) oder `native_view` (nur macOS). Electron/Tauri im Prototyp nur als Web-Fähigkeit belegt, nicht als echtes Studio getestet. |
| Installer-Installation, Update, Rollback, Signatur | **nicht durchgeführt** | Prototyp-Installer unsigniert; keine Installation auf sauberem System; GPUI hat keinen Installer (n. v.). Die Tauri-Installergröße (1,21 MB) ist nur der Client, nicht die spätere Gesamtgröße inkl. Bot-Engine (P02-F07). |
| Separater Backend-Dienst (RAM/CPU getrennt) | **nicht vergleichbar** | Kein Prototyp hat ein Backend; gemessen wurde jeweils die gesamte App. |
| GPU-Auslastung/Speicher unter Last | im Hauptlauf **nicht gemessen** (`not_measured`), Nachmessung **vorhanden** | P02-F02: Der historische Lastpfad forderte keine GPU-Indikatoren an; Skript korrigiert. Fokussierte Nachmessung (1 Lauf, ein Sample am Ende des Fensters): Electron 101,54 MB / 7,54 %, Tauri 409,34 MB / 20,82 %, GPUI 33,98 MB / 1,06 % – nur Orientierung, kein Langzeit-Mittel. |
| Rendering-Aufwand der Mitgliedertabelle (GPUI) | **nicht vollständig vergleichbar** | P02-F04: GPUI rendert native GPU-Elemente mit eigener Virtualisierung, Electron/Tauri rendern DOM/CSS; `tableRenderMs` ist nur ein Orientierungswert. |
| Echte Kaltstarts (OS-Dateicache geleert) | **nicht durchführbar** | Kein Systemeingriff erlaubt; nur Anwendungs-Cache geleert. |
| Längere Laufzeit / Speicherleck über Stunden | **nicht durchgeführt** | Soak dauerte Minuten (200/100/100 Aktionen), nicht Stunden. |
| AccessKit-Baum, Screenreader, Fokusfalle GPUI | **nicht umgesetzt / nicht geprüft** | Keine AccessKit-Annotationen im GPUI-Prototyp; keine Screenreader-Prüfung. |
| System-Tray, Multi-Monitor, Windows-Snap, Drag-and-drop, Dateidialoge, Zwischenablage | **nicht geprüft / nicht umgesetzt** | In den Prototypen nicht implementiert bzw. nicht getestet; GPUI ohne Tray/Dialoge. |
| Native DPI-Skalierung (125 %/150 %) | **nicht durchgeführt** | Keine Windows-DPI-Änderung; Skalierung nur per App-Flag simuliert. |
| Windows 10, ARM, Mehrbenutzerbetrieb | **nicht geprüft** | Nur Windows 11 x64 vorhanden. |
| Echte Discord-Integrationstests | **nicht durchgeführt** | Kein Testserver, keine Tokens in Phase 01–02. |
| Tests des Altprojekts | **nicht durchgeführt** | Schutz des Produktivsystems (nur Inventar). |
| Discord-Quellen im Volltext (Support-Artikel, X-Post, YouTube) | **nicht direkt abrufbar** | Cloudflare-/Anmeldeschranke; über Suchindex/Sekundärquelle gekennzeichnet. |
| GPU-native Bildrate von GPUI auf echter Hardware | **unbekannt** | Testdisplay ist virtuell; 35,72 fps (Mittel über 2 Läufe) sind die gemessene Realität dieser Umgebung. |

## 12. Grenzen dieses Vergleichs

- Prototypen, keine vollständigen FHCC-Apps; kein Backend, keine echten
  Discord-Daten, keine 33 vollständigen Modul-UIs.
- Kaltstart ohne geleerten Windows-Dateicache; GPU-Werte mit einem Sample
  (Leerlauf und fokussierte Last-Nachmessung); Interaktionswerte durch den
  Bildtakt begrenzt.
- P02-F01/F03/F06: Ressourcen- und Interaktionswerte sind aus Rohserien bzw.
  Lauf-Zusammenfassungen aggregiert; die interne Suite liefert keine
  Roh-Einzelwerte je Aktion, daher ist der Median über 2 Läufe der Median der
  Lauf-Mediane (Details in `benchmarks.json`). Fehlende Werte sind `null` mit
  Status, nie 0.
- P02-F04: Die GPUI-Mitgliedertabelle ist virtualisiert und rendert nativ;
  Tabellenzeiten sind mit Electron/Tauri nicht 1:1 vergleichbar.
- P02-F07: Die genannten Größen gelten nur für die Prototyp-Clients; die
  spätere FHCC-5.0-Gesamtgröße inklusive Node-Engine, Abhängigkeiten und Daten
  ist nicht gemessen und wird nicht behauptet.
- Laufende produktive FHCC-App, Ollama und Discord-Client als Störfaktoren.
- Keine Prüfung von Mehrmonitor, Tray, Snap, Drag-and-drop, Dateidialogen,
  Zwischenablage, Signatur, Installation auf sauberem System oder
  Screenreader.
- GPUI-Werte (35,7 fps) auf virtuellem Display; native GPU-Hardware nicht
  geprüft.
