# FHCC 5.0 – Technologieprototyp: Electron

Vergleichsobjekt für Phase 02. **Keine produktive FHCC-App.** Es werden
ausschließlich synthetische Daten aus `../shared/data.json` verwendet; es gibt
keine Netzwerkzugriffe, keine Telemetrie und keine Verbindung zu Discord.
Das Design ist ein vorläufiges Vergleichsobjekt und keine endgültige
FHCC-Designfreigabe.

## Versionen

| Baustein | Version |
| --- | --- |
| Electron | 45.8.2 (Chromium 156.0.8078.159, Node 24.24.0) |
| electron-builder | 26.18.0 |
| Windows | 11 Pro, 10.0.26300, x64 |
| Node.js (Build) | 24.22.1 |
| npm | 11.19.1 |

Die Versionen sind in `package.json` exakt gepinnt; `package-lock.json` ist
eingecheckt. Die bestehende FHCC nutzt Electron 43.8.1; der Prototyp nutzt die
aktuelle stabile Version, um den Technologievergleich nicht durch eine alte
Version zu verzerren.

## Datenquelle

`app/data.json` ist eine bytegleiche Kopie von `prototypes/shared/data.json`.
`npm run sync-data` kopiert und prüft die Datei; die Prüfsumme steht in
`app/data.sha256`.

```
SHA-256  ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8
Inhalt   33 fachliche Module, 16 Booster-Rollen-Einträge, 72 Mitglieder
         (Tabelle deterministisch auf 500 Zeilen erweitert), 5 Akzente
```

## Build

Voraussetzungen: Node.js 24, npm 11, Windows x64. Keine systemweite
Installation nötig; alle Werkzeuge liegen in `node_modules`.

```bash
cd prototypes/electron
npm install
node node_modules/electron/install.js   # nur nötig, falls npm den Electron-Download überspringt (npm 11)
npm run build                            # Release-NSIS-Installer + win-unpacked
```

`npm run build` führt zuerst `ensure-electron` und `sync-data` aus und baut
dann mit `electron-builder --win nsis --publish never`. Der Build ist
unsigniert (`signAndEditExecutable: false`), es wird kein Icon gesetzt
(Electron-Standardicon). Build-Ausgaben bleiben lokal in `dist/` und sind
durch `.gitignore` ausgeschlossen.

Gemessene Build-Zeit (warmer Cache, parallele Last durch andere
Prototyp-Builds): 26,3 s (erster Lauf), 25,7 s (zweiter Lauf), 28,0 s (dritter
Lauf nach Skript-Ergänzung).

## Artefakte (lokal, nicht im Repository)

| Artefakt | Pfad | Größe |
| --- | --- | --- |
| NSIS-Installer | `dist/FHCC5-Electron-Setup-0.1.0-x64.exe` | 121.545.050 Bytes (121,5 MB) |
| Entpackte App | `dist/win-unpacked/` | 375.289.514 Bytes (375,3 MB, 58 Dateien) |
| Hauptprogramm | `dist/win-unpacked/FHCC5-Electron.exe` | 250.922.496 Bytes |
| App-Archiv | `dist/win-unpacked/resources/app.asar` | 196.143 Bytes |

## Start und Flags

```bash
# Entwicklungsmodus
npm start -- --window-size 1365x768 --view modules

# Gebaute App (Release)
dist/win-unpacked/FHCC5-Electron.exe --window-size 1365x768 --view modules

# Screenshot (webContents.capturePage, exakte Fenstergröße), beendet sich danach
FHCC5-Electron.exe --window-size 1920x1080 --view dashboard --theme dark --accent aurora --screenshot C:/tmp/shot.png

# Interne Benchmark-Suite, schreibt JSON und beendet sich
FHCC5-Electron.exe --window-size 1365x768 --ready-file C:/tmp/ready.json --bench C:/tmp/bench.json
```

Unterstützte Flags (jeweils `--flag value` oder `--flag=value`):

```
--window-size WxH     Standard 1365x768 (getestet: 1920x1080, 1365x768, 940x740)
--view                dashboard | modules | boosters | branding | members
--theme               dark | light
--accent              aurora | ember | abyss | rose | gold
--animations          on | off
--error-state         on | off (Modulkatalog startet im Fehlerzustand)
--scale               1.0 | 1.25 | 1.5 (Chromium-Zoom über setZoomFactor)
--ready-file <pfad>   schreibt JSON {prototype, pid, windowMs, readyMs, ...} atomar
--bench <pfad>        interne Benchmark-Suite, schreibt JSON, beendet sich
--hold <ms>           bleibt nach --bench <ms> offen (externe Speichermessung)
--screenshot <pfad>   capturePage nach dem ersten Render, beendet sich danach
```

Zusätzlich akzeptiert die App Chromium-Schalter wie `--user-data-dir` (wird
für isolierte Testprofile genutzt).

## Umgesetzte Funktionen

- Eigene Titelleiste (Minimieren, Maximieren/Wiederherstellen, Schließen,
  Doppelklick auf Titelleiste), Größenänderung, Mindestgröße 860×600.
- Hauptnavigation mit 5 Ansichten, `Strg+1`…`Strg+5`, Pfeiltasten in der
  Navigation, `Strg+K` fokussiert die Suche der aktuellen Ansicht (sonst
  Modulkatalog), `Esc` schließt Dialoge.
- **Dashboard**: 6 Kennzahlen, Systemzustand, Aktivitätsdiagramm (SVG, 24
  Stunden), 8 Ereignisse, Schnellaktion mit Dialog (Bestätigungspflicht) und
  Toast.
- **Modulkatalog mit 33 Einträgen**: Suche, Kategorie- und Statusfilter,
  Schalter pro Modul, Detail-Dialog mit Eingabefeld/Dropdown und Speichern,
  Ladezustand (Skelett, 460 ms beim ersten Laden), Fehlerzustand über Schalter
  „Fehler simulieren“ mit „Erneut versuchen“.
- **Booster-Rollen**: 8 Staffelrollen, 6 Farbrollen, 2 Rollentrenner sichtbar
  getrennt; Suche, Art-Filter, Schalter „Nur aktive“; Bearbeiten-Dialog mit
  Textfeldern, Dropdown, Schalter, Speichern-Toast.
- **Bot & Branding**: Vorschau-Karte (Banner, Avatar, Präsenz, Tags), Formular
  mit Textfeldern, Präsenz-Dropdown, Tag-Checkboxen, Akzent-Radios (5 Farben,
  live), zwei Schalter, Tooltips, Speichern/Zurücksetzen mit Toast.
- **Mitgliederverwaltung**: 500 Zeilen (72 Datensätze + deterministische
  Erweiterung), Suche, Rollen-/Statusfilter, Sortierung, Mehrfachauswahl mit
  Sammelaktion (Dialog + Bestätigung + Toast), Mitgliederakte-Dialog.
- Komponenten: Buttons (primär/sekundär/gefährlich/ghost), Inputs, Suche,
  Selects, Checkboxen, Radios, Switches, Tooltips, modale Dialoge mit
  Fokusfalle, Toasts (Erfolg/Info/Warnung/Fehler), Scrollbereiche,
  Lade-/Fehlerzustände, Themes Dunkel/Hell, 5 Akzentfarben,
  StarryNight-inspirierter Canvas-Sternenhimmel (Drift, Funkeln, gelegentliche
  Sternschnuppe, abschaltbar).
- Sicherheit: `contextIsolation: true`, `nodeIntegration: false`,
  `sandbox: true`, feste Preload-API, CSP ohne Inline-Skripte, `connect-src
  'none'`, keine Navigation, keine neuen Fenster, keine WebViews, keine
  Berechtigungen, keine `remote`-Inhalte.

## Messwerte (lokal, 18.12.2026, Release-Build)

Die produktive FHCC 4.2.1-test.7 lief während der Messung weiter
(Hintergrundlast; keine Dienste wurden gestoppt). Die vollständige
Benchmark-Auswertung mit 10 Wiederholungen erstellt das übergeordnete
Benchmark-Skript; hier stehen die Werte des Prototyps.

**Start (gepackte App, 1365×768, 5 Läufe, `ready-file`):**

| Lauf | Fenster sichtbar (ms) | Bedienbar (ms) |
| --- | --- | --- |
| 1 | 167,3 | 242,2 |
| 2 | 170,3 | 240,5 |
| 3 | 164,7 | 239,0 |
| 4 | 186,1 | 262,7 |
| 5 | 162,2 | 238,6 |

**Interne Benchmark-Suite (`--bench`, gepackte App, 1365×768):**

| Messung | Median (ms) | P95 (ms) | n |
| --- | --- | --- | --- |
| Modulwechsel | 35,4 | 165,2 | 100 |
| Theme-Wechsel | 35,5 | 36,5 | 50 |
| Akzentwechsel | 35,2 | 37,0 | 25 |
| Suche | 34,3 | 35,5 | 25 |
| Dialog öffnen/schließen | 35,3 | 36,5 | 50 |
| Toast | 35,2 | 36,4 | 25 |
| Tabellen-Render (500 Zeilen) | 151,2 | 181,7 | 10 |

Wiederholungsläufe streuten um wenige Prozent (Modulwechsel 35,4–35,6 ms,
Tabellen-Render 141,6–160,8 ms). Die übergeordnete Messung mittelt über zehn
Startläufe und mehrere Benchmark-Läufe.

- Animation (5 s Sternenhimmel): 56,5 fps im Mittel, P95-Frame 18,3 ms
  (283 Samples). Die Werte enthalten die doppelte `requestAnimationFrame`-
  Wartezeit (~33 ms bei 60 Hz); die eigentliche Arbeit liegt darunter.
- Soak: 200 Modulwechsel, 100 Theme-Wechsel, 100 Dialoge, 0 Fehler.
- Leerlauf (Dashboard, Animation an, 7 s nach Start): 4 Prozesse
  (Hauptprozess, GPU, Renderer, Utility), zusammen 339,2 MB Working Set
  (einmalige externe Messung über `Win32_Process`).
- GPU-Auslastung und GPU-Speicher wurden nicht mit dem Prototyp gemessen
  (übergeordnete Messung).

## Bekannte Einschränkungen

- Kein eigenes App-Icon, keine Code-Signierung (Prototyp).
- `--scale` bildet UI-Skalierung über Chromium-Zoom ab, nicht über die
  Windows-DPI-Einstellung. Bei 150 % auf 940×740 bleibt die Oberfläche
  bedienbar; die Statusleiste wird rechts abgeschnitten, die Tabelle scrollt
  horizontal in ihrem Container.
- Die 500-Zeilen-Tabelle rendert alle Zeilen als DOM (kein virtuelles
  Scrollen); gemessener Median 151 ms. Für den Prototyp ausreichend, für die
  spätere App ist Virtualisierung einzuplanen.
- Die Mitgliedertabelle erweitert die 72 Datensätze deterministisch
  (`Name 2`, `Name 3`, …), damit 500 Zeilen ohne zusätzliche Personendaten
  entstehen; andere Prototypen können dieselbe oder eine gleichwertige Regel
  verwenden.
- Kaltstart im engeren Sinn (geleerter Dateisystem-Cache) ist auf diesem
  Rechner nicht ohne Systemeingriff reproduzierbar; die übergeordnete Messung
  dokumentiert die verwendete Methode.
- Kein automatischer Neustart, kein Tray, kein Installer-Testlauf: Der
  Installer wurde gebaut, aber nicht installiert (Schutz der produktiven
  Installation).
- Die Produktiv-App und Ollama liefen während der Messung weiter; dadurch
  können Start- und CPU-Werte streuen.

## Einordnung der Messwerte

Die in dieser README genannten Zahlen sind eine **vorläufige
Referenzmessung** des Prototyp-Agenten. Maßgeblich sind die einheitlichen
Messungen des Benchmark-Harness für alle drei Prototypen in
[`reports/benchmarks.json`](../../reports/benchmarks.json) und
[`reports/build-times.json`](../../reports/build-times.json) (10 Warm- und 10
Kaltstarts, Ressourcen, Interaktion, Stabilität, Build).

## Dateien

```
prototypes/electron/
├── main.cjs                  Hauptprozess, Fenster, IPC, CLI, Messausgabe
├── preload.cjs               contextBridge-API (Fenstersteuerung, Daten, Ready, Bench)
├── app/
│   ├── index.html            Oberfläche (CSP, Titelleiste, Navigation)
│   ├── styles.css            Designsystem (Dunkel/Hell, Akzente, Komponenten)
│   ├── starfield.js          Canvas-Sternenhimmel
│   ├── app.js                Ansichten, Zustand, Dialoge, Toasts, Benchmark-Suite
│   ├── data.json             Kopie der gemeinsamen synthetischen Daten
│   └── data.sha256           Prüfsumme der Datenkopie
├── scripts/sync-data.mjs     Kopiert und verifiziert die gemeinsamen Daten
├── scripts/ensure-electron.mjs Stellt die Electron-Binary sicher
├── package.json              Versionen, Skripte, electron-builder-Konfiguration
├── package-lock.json         Gepinnte Abhängigkeiten
├── README.md                 Diese Datei
└── dist/                     Build-Ausgaben (lokal, ignoriert)
```
