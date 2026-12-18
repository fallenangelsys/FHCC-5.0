# FHCC 5.0 – Technologievergleich

Stand: 18.12.2026 · Phase 02 · Grundlage: drei Release-Prototypen mit
identischen synthetischen Daten, einheitlicher Benchmark-Harness,
45 Screenshots und Quellenrecherche.

- Rohdaten: [reports/benchmarks.json](../reports/benchmarks.json) ·
  [reports/benchmarks.csv](../reports/benchmarks.csv) ·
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
| Installer | NSIS, 121,5 MB | NSIS, 1,21 MB | keiner |
| EXE | 250,9 MB | 3,29 MB | 15,70 MB |
| Entpackt | 375,3 MB | 3,29 MB + System-WebView2 | 15,70 MB |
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
| 500-Zeilen-Tabelle virtualisiert | ja | ja | ja |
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

WS = Working Set, privat = Private Bytes, CPU = Prozent eines logischen Kerns.
GPU-Speicher und -Auslastung aus Windows-Zählern (ein Sample am Ende des
Fensters, Orientierung).

| Zustand | Kennzahl | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- | --- |
| **Leerlauf mit Animation** | WS Ø | 336,45 MB | **390,74 MB** | **54,17 MB** |
| | Privat Ø | 226,84 MB | 354,70 MB | 46,46 MB |
| | CPU Ø | 31,68 % | 34,60 % | **1,85 %** |
| | GPU-Speicher | 80,87 MB | 172,89 MB | 33,10 MB |
| | GPU-Auslastung | 7,35 % | 27,74 % | 1,19 % |
| | Prozesse | 4 | 7 | 1 |
| **Leerlauf ohne Animation** | WS Ø | 323,15 MB | 368,30 MB | 54,08 MB |
| | CPU Ø | 0,26 % | 1,85 % | 1,05 % |
| | GPU-Speicher | 75,34 MB | 66,23 MB | 20,90 MB |
| **500-Zeilen-Tabelle** | WS Ø | 396,56 MB | 381,74 MB | 57,09 MB |
| | CPU Ø | 0,00 % | 0,27 % | 0,00 % |
| | GPU-Speicher | 65,05 MB | 68,73 MB | 20,84 MB |
| **Last (schnelle Modulwechsel + Benchmark)** | WS Ø | 660,35 MB | 502,93 MB | **59,42 MB** |
| | Privat Ø | 809,75 MB | 685,67 MB | 52,78 MB |
| | CPU Ø | 86,86 % | 75,86 % | **6,54 %** |
| GPU unter Last (alle) | dediziert/Auslastung | nicht messbar (`null`) | nicht messbar (`null`) | nicht messbar (`null`) |

Befunde:

- **Leerlauf mit Animation** ist bei Electron und Tauri teuer (~32–35 % eines
  Kerns, 7–28 % GPU), weil der Sternenhimmel als Dauer-Animation läuft. Ohne
  Animation fallen beide auf unter 2 % CPU. GPUI bleibt auch mit Animation bei
  unter 2 % CPU und ~1 % GPU.
- **Tauri hat im Leerlauf den höchsten RAM-Bedarf** (390,7 MB), höher als
  Electron (336,5 MB), verursacht durch sechs WebView2-Prozesse und 173 MB
  GPU-Speicher. Bei Last liegt Tauri (502,9 MB) unter Electron (660,4 MB).
- **GPUI ist in allen Zuständen um etwa Faktor 6–11 sparsamer** (54–59 MB,
  ein Prozess).
- Die Werte enthalten keinen separaten Backend-Dienst (keiner vorhanden);
  ein späterer Node-Bot-Dienst kommt bei allen drei Optionen hinzu.
- GPU-Werte unter Last fehlen, weil der Benchmark-Prozess vor dem GPU-Sample
  endet; sie sind als `null` markiert, nicht geschätzt.

### 3.3 Bedienung und Animation (interne Suite, 1365×768, n je Kennzahl)

| Kennzahl | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Modul-/Ansichtswechsel Median / P95 (n=100) | 35,5 / 180,3 ms | **35,3 / 36,3 ms** | 72,5 / 80,4 ms |
| Theme-Wechsel Median / P95 (n=50) | 35,4 / 36,5 ms | **35,3 / 36,3 ms** | 73,4 / 85,9 ms |
| Akzentwechsel Median (n=25) | **35,1 ms** | 35,1 ms | 74,4 ms |
| Suche Median (n=25) | **34,3 ms** | 35,4 ms | 72,7 ms |
| Dialog öffnen Median (n=50) | 35,4 ms | **34,7 ms** | 73,6 ms |
| Toast Median (n=25) | 35,3 ms | **35,2 ms** | 73,5 ms |
| 500-Zeilen-Tabelle Median / P95 (n=10) | 142,8 / 175,6 ms | **35,5 / 36,4 ms** | 72,8 / 77,0 ms |
| Sternenhimmel 5 s: Ø fps | 56,5 | **56,7** | 36,3 |
| Frame-Zeit P95 | 18,2 ms | **18,2 ms** | 80,9 ms |
| Soak (200 Modul-, 100 Theme-Wechsel, 100 Dialoge) Fehler | 0 | 0 | 0 |

Befunde:

- Electron und Tauri liegen bei ~35 ms (zwei Frames bei 60 Hz, also an der
  Messgrenze durch den Bildtakt). Electron hat beim Modulwechsel einen
  P95-Ausreißer von 180 ms (erster Wechsel nach Last).
- Tauri baut die 500-Zeilen-Tabelle etwa viermal schneller auf als Electron
  (35 ms vs. 143 ms).
- GPUI liegt bei allen Aktionen bei ~73 ms (ca. zwei Frames bei ~36 fps) und
  erreicht nur 36,3 fps im Sternenhimmel (P95-Frame 80,9 ms). Die Aktionen
  warten auf den nächsten Frame; bei 36 fps entspricht das ~28 ms Frame-Abstand
  plus Callback-Verzögerung. Das ist die gemessene Realität auf diesem System
  (virtuelles Display, produktive FHCC lief parallel), keine Schätzung.
- Alle drei Prototypen liefen den Soak ohne Fehler durch (0 Laufzeitfehler).

### 3.4 Build, Artefakte, Stabilität

| Kennzahl | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- |
| Sauberer Release-Build | **25,8 s** | 113,8 s | 103,0 s |
| Installer (NSIS) | 121.545.028 B (121,5 MB) | **1.206.660 B (1,21 MB)** | – (kein Installer) |
| EXE | 250.922.496 B (250,9 MB) | 3.289.088 B (3,29 MB) | 15.704.576 B (15,70 MB) |
| Entpackte App | 375.289.519 B (375,3 MB) | 3,29 MB + System-WebView2 | 15,70 MB |
| Runtime-Komponenten | in EXE/win-unpacked enthalten (Chromium, Node, icudtl, ffmpeg) | WebView2 159.0.4402.55 (System, 0 B im Paket) | DirectX 11 / GPU-Treiber (System) |
| Prozesse im Leerlauf | 4 | 7 | 1 |
| Laufzeitfehler im Soak | 0 | 0 | 0 |
| Abstürze | keine beobachtet | keine beobachtet | keine beobachtet |

Build-Methoden: Electron `rm -rf dist && npm run build` (electron-builder NSIS);
Tauri `cargo clean && npm run build`; GPUI `cargo clean && cargo build --release
--locked`. Build-Ausgaben bleiben lokal und sind nicht im Repository.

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
  Installationen) muss sie mitgeliefert oder nachinstalliert werden.
- **Ressourcen:** Die WebView2-Prozessgruppe erhöht den RAM deutlich: 7 Prozesse,
  390,7 MB im Leerlauf (mehr als Electron), 502,9 MB unter Last. Der Vorteil
  liegt in Paketgröße, Build-Abhängigkeiten und Last-RAM, nicht im
  Leerlauf-RAM oder GPU-Speicher (Leerlauf: Tauri 172,9 MB GPU, der höchste
  Wert; GPU unter Last ist für alle drei nicht messbar).
- **Getrennter Node.js-Dienst:** Im Prototyp gibt es kein Backend. Der Ansatz
  „Tauri-Client + bestehender Node-Bot-Dienst“ ist Architekturvorschlag; der
  Rust-Host kann später Teilfunktionen nativ übernehmen.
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
  höchster Last-RAM (660,4 MB), 4 Prozesse, Chromium/Node-Angriffsfläche,
  hoher Leerlauf-CPU bei Animation (31,7 %). Im Bestand zusätzlich deaktivierte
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
| Tauri | Sidebar klappt bei 940×740 zur Icon-Leiste; Dashboard und Module sauber; **Mitgliedertabelle hat bei 1365×768 und 940×740 einen horizontalen Scrollbereich** (rechte Spalte „Status/Aktion“ angeschnitten, per Scroll erreichbar); Fehlerzustand und helle Themes sauber. |
| GPUI | Kompakte Spalten unter 1080 logischen Pixeln; Dashboard bei 940×740 zweispaltig, Diagramm teilweise unter dem Falz (Scrollbereich); 150 %-Skalierung lesbar; Umlaute/Symbole sichtbar; keine Bilder/Emojis. |

Keine Überlappungen oder abgeschnittenen Texte in den geprüften Kernansichten
außer dem genannten horizontalen Scrollbereich der Tauri-Tabelle. Die
Screenshots sind Vergleichsmaterial, keine Designfreigabe.

## 9. Vor- und Nachteile (Kurzfassung)

**Electron**
- + höchste Code-Kompatibilität, schnellster Build und Warmstart, volle
  Web-/Editor-/Barrierefreiheitsfähigkeit, ausgereift
- − größtes Paket, höchster RAM unter Last, Chromium/Node-Angriffsfläche,
  Leerlauf-CPU bei Animation, Altlasten-Risiko

**Tauri 2**
- + kleinstes Paket (1,21 MB), Sicherheits-/Capability-Modell, Rust-Host,
  Web-UI bleibt (React möglich), schnellste Tabellen und Interaktionen,
  WebView2-Vorschauen
- − höchster Leerlauf-RAM (WebView2), langsamer Start (642 ms), 7 Prozesse,
  WebView2-Abhängigkeit, 2 Sprachen/2 Toolchains, Build 113,8 s

**Rust + GPUI**
- + niedrigster RAM (54–59 MB), niedrigste CPU (1,9–6,5 %), schnellster und
  gleichmäßigster Start (220–232 ms), ein Prozess, native GPU-Oberfläche
- − 36 fps / 73 ms Aktionen, kein Webview (Embed/Website Studio fehlen),
  keine Bilder/Emojis, keine Barrierefreiheits-Annotationen, kein Installer/
  Tray, Pre-1.0-API, hoher Eigenaufwand

## 10. Vergleichsmessungen auf einen Blick

Alle Werte sind tatsächliche Messungen desselben Harness auf demselben
Mini-PC (Release-Builds, ein Lauf je Build; Start n = 10 warm + 10 kalt).
„n. v.“ = nicht vergleichbar bzw. nicht vorhanden; „n. m.“ = nicht messbar.

| Messgröße | Electron | Tauri 2 | Rust + GPUI | Hinweis |
| --- | --- | --- | --- | --- |
| **RAM** Leerlauf mit Animation (Working Set Ø) | 336,45 MB | 390,74 MB | **54,17 MB** | Prozessbaum; Tauri inkl. 6 WebView2-Prozesse |
| RAM Leerlauf ohne Animation (WS Ø) | 323,15 MB | 368,30 MB | 54,08 MB | |
| RAM 500-Zeilen-Tabelle (WS Ø) | 396,56 MB | 381,74 MB | 57,09 MB | |
| RAM Last, schnelle Modulwechsel (WS Ø / Privat Ø) | 660,35 / 809,75 MB | 502,93 / 685,67 MB | **59,42 / 52,78 MB** | 6-s-Fenster |
| **CPU** Leerlauf mit Animation (Ø eines Kerns) | 31,68 % | 34,60 % | **1,85 %** | Animation treibt Electron/Tauri |
| CPU Leerlauf ohne Animation | 0,26 % | 1,85 % | 1,05 % | |
| CPU Last (Ø eines Kerns) | 86,86 % | 75,86 % | **6,54 %** | |
| **GPU** Speicher Leerlauf mit Animation | 80,87 MB | 172,89 MB | **33,10 MB** | Windows-GPU-Zähler, ein Sample |
| GPU-Auslastung Leerlauf mit Animation | 7,35 % | 27,74 % | **1,19 %** | Summe aller Engines |
| GPU Speicher Last | n. m. (`null`) | n. m. (`null`) | n. m. (`null`) | Prozess endet vor GPU-Sample |
| **Kaltstart** Wanduhr Median / Mittel / Min / Max / P95 | 579,1 / 543,7 / 453,8 / 627,9 / 627,9 ms | 648,8 / 654,1 / 638,6 / 676,1 / 676,1 ms | **232,4 / 220,3 / 173,4 / 264,2 / 264,2 ms** | n = 10; nur App-Cache geleert, OS-Dateicache nicht |
| Kaltstart intern (App-Uhr) Median | 530,9 ms | 632,0 ms | 210,55 ms | |
| **Warmstart** Wanduhr Median / Mittel / Min / Max / P95 | **299,7 / 337,4 / 297,2 / 646,9 / 646,9 ms** | 642,1 / 633,2 / 596,5 / 657,1 / 657,1 ms | 219,6 / 217,2 / 186,9 / 234,3 / 234,3 ms | n = 10; P95 bei n=10 = Maximum |
| Warmstart intern (App-Uhr) Median | 246,25 ms | 617,0 ms | 199,1 ms | |
| **FPS** Sternenhimmel 5 s (Ø) | 56,5 fps | **56,7 fps** | 36,3 fps | 60-Hz-Anzeige begrenzt Electron/Tauri |
| **Frametimes** P95 | 18,2 ms | **18,2 ms** | 80,9 ms | 283 / 284 / 180 Samples |
| **Reaktionszeiten** Modulwechsel Median / P95 | 35,5 / 180,3 ms | **35,3 / 36,3 ms** | 72,5 / 80,4 ms | n = 100; Electron-P95 ist ein Ausreißer |
| Theme-Wechsel Median / P95 | 35,35 / 36,5 ms | **35,25 / 36,3 ms** | 73,36 / 85,92 ms | n = 50 |
| Akzentwechsel Median | 35,1 ms | **35,1 ms** | 74,37 ms | n = 25 |
| Suche Median | **34,3 ms** | 35,4 ms | 72,72 ms | n = 25 |
| Dialog öffnen Median | 35,4 ms | **34,7 ms** | 73,57 ms | n = 50 |
| Toast Median | 35,3 ms | **35,2 ms** | 73,53 ms | n = 25 |
| 500-Zeilen-Tabelle Median / P95 | 142,8 / 175,6 ms | **35,45 / 36,4 ms** | 72,79 / 76,99 ms | n = 10 |
| **Langzeitstabilität** Soak (200 Modul-, 100 Theme-Wechsel, 100 Dialoge) | 0 Fehler, 0 Abstürze | 0 Fehler, 0 Abstürze | 0 Fehler, 0 Abstürze | kurzzeitiger Soak (Minuten), kein Stunden-Soak |
| Speicherentwicklung über die Lastmessung | 660,35 MB WS | 502,93 MB WS | 59,42 MB WS | kein Leck-Test über Stunden |
| **Installergröße** | 121.545.028 B (121,5 MB) | **1.206.660 B (1,21 MB)** | n. v. (kein Installer) | NSIS, unsigniert |
| **Installierte Größe** (entpackt) | 375.289.519 B (375,3 MB) | 3.289.088 B (3,29 MB) + System-WebView2 | 15.704.576 B (15,70 MB) | Tauri/GPUI: EXE; WebView2/Runtime System |
| EXE-Größe | 250.922.496 B | 3.289.088 B | 15.704.576 B | |
| **Build-Zeit** sauberer Release-Build | **25,8 s** | 113,8 s | 103,0 s | je ein Lauf; Cargo-Registry/WebView2 vorhanden |
| Prozesse im Leerlauf | 4 | 7 | 1 | Prozessbaum |

Quellen: [benchmarks.json](../reports/benchmarks.json),
[benchmarks.csv](../reports/benchmarks.csv),
[build-times.json](../reports/build-times.json).

## 11. Nicht durchführbare oder nicht vergleichbare Prüfungen

| Prüfung | Status | Grund / Einschränkung |
| --- | --- | --- |
| Embed Studio Live-Vorschau, Website Studio Web-Vorschau | für GPUI **nicht vergleichbar** | GPUI bettet keinen Browser ein; nur mit Zusatzcrate (`gpui-webview`, GPL-3.0-or-later, jung) oder `native_view` (nur macOS). Electron/Tauri im Prototyp nur als Web-Fähigkeit belegt, nicht als echtes Studio getestet. |
| Installer-Installation, Update, Rollback, Signatur | **nicht durchgeführt** | Prototyp-Installer unsigniert; keine Installation auf sauberem System; GPUI hat keinen Installer (n. v.). |
| Separater Backend-Dienst (RAM/CPU getrennt) | **nicht vergleichbar** | Kein Prototyp hat ein Backend; gemessen wurde jeweils die gesamte App. |
| GPU-Auslastung/Speicher unter Last | **nicht messbar** (`null`) | Prozess endet vor dem GPU-Sample; nur Leerlaufwerte mit einem Sample. |
| Echte Kaltstarts (OS-Dateicache geleert) | **nicht durchführbar** | Kein Systemeingriff erlaubt; nur Anwendungs-Cache geleert. |
| Längere Laufzeit / Speicherleck über Stunden | **nicht durchgeführt** | Soak dauerte Minuten (200/100/100 Aktionen), nicht Stunden. |
| AccessKit-Baum, Screenreader, Fokusfalle GPUI | **nicht umgesetzt / nicht geprüft** | Keine AccessKit-Annotationen im GPUI-Prototyp; keine Screenreader-Prüfung. |
| System-Tray, Multi-Monitor, Windows-Snap, Drag-and-drop, Dateidialoge, Zwischenablage | **nicht geprüft / nicht umgesetzt** | In den Prototypen nicht implementiert bzw. nicht getestet; GPUI ohne Tray/Dialoge. |
| Native DPI-Skalierung (125 %/150 %) | **nicht durchgeführt** | Keine Windows-DPI-Änderung; Skalierung nur per App-Flag simuliert. |
| Windows 10, ARM, Mehrbenutzerbetrieb | **nicht geprüft** | Nur Windows 11 x64 vorhanden. |
| Echte Discord-Integrationstests | **nicht durchgeführt** | Kein Testserver, keine Tokens in Phase 01–02. |
| Tests des Altprojekts | **nicht durchgeführt** | Schutz des Produktivsystems (nur Inventar). |
| Discord-Quellen im Volltext (Support-Artikel, X-Post, YouTube) | **nicht direkt abrufbar** | Cloudflare-/Anmeldeschranke; über Suchindex/Sekundärquelle gekennzeichnet. |
| GPU-native Bildrate von GPUI auf echter Hardware | **unbekannt** | Testdisplay ist virtuell; 36,3 fps sind die gemessene Realität dieser Umgebung. |

## 12. Grenzen dieses Vergleichs

- Prototypen, keine vollständigen FHCC-Apps; kein Backend, keine echten
  Discord-Daten, keine 33 vollständigen Modul-UIs.
- Kaltstart ohne geleerten Windows-Dateicache; GPU-Werte mit einem Sample;
  Interaktionswerte durch den Bildtakt begrenzt.
- Laufende produktive FHCC-App, Ollama und Discord-Client als Störfaktoren.
- Keine Prüfung von Mehmontor, Tray, Snap, Drag-and-drop, Dateidialogen,
  Zwischenablage, Signatur, Installation auf sauberem System oder
  Screenreader.
- GPUI-Werte (36 fps) auf virtuellem Display; native GPU-Hardware nicht
  geprüft.
