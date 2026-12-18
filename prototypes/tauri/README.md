# FHCC 5.0 – Technologie-Prototyp: Tauri 2

**Status:** Phase 02 · Vergleichsprototyp · **keine produktive FHCC-App** · **nur synthetische Daten**

Dieser Prototyp zeigt den Kandidaten **B: Tauri 2** (Rust-Kern, Microsoft Edge
WebView2 unter Windows, HTML/CSS/JavaScript als Oberfläche). Er dient
ausschließlich dem objektiven Vergleich mit den Prototypen in
`prototypes/electron/` und `prototypes/gpui/`. Alle drei nutzen dieselbe Datei
`prototypes/shared/data.json` und dieselbe Spezifikation in
`prototypes/shared/SPEC.md`.

- Keine Discord-Verbindung, keine Netzwerkaufrufe zur Laufzeit, keine Telemetrie.
- Keine produktiven Daten, Tokens, Mitglieder, Rollen oder Kanäle.
- Keine kopierten FHCC- oder Discord-Oberflächen; das Design ist ein vorläufiges
  Vergleichsobjekt und keine Designfreigabe.

## 1. Versionen

| Komponente | Version |
| --- | --- |
| Tauri CLI (`@tauri-apps/cli`) | 2.13.1 |
| Tauri API (`@tauri-apps/api`) | 2.13.0 |
| Tauri Crate (`tauri`) | siehe `src-tauri/Cargo.lock` (2.x, gepinnt) |
| Rust | 1.99.1 (stable-x86_64-pc-windows-msvc) |
| Node.js / npm | 24.22.1 / 11.19.1 |
| WebView2 Runtime (System) | 159.0.4402.55 |
| Frontend | Reines HTML/CSS/JavaScript (kein Bundler, kein Framework) |
| Fenster | 1365 × 768 Standard, frei skalierbar, eigene Titelleiste |

Die gemeinsamen Daten werden zur Kompilierzeit in die Binärdatei eingebettet
(`include_str!("../../../shared/data.json")` in `src-tauri/src/main.rs`) und über
den Tauri-Befehl `get_shared_data` an das Frontend gegeben. SHA-256 der
gemeinsamen Datei:

```
ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8  prototypes/shared/data.json
```

## 2. Build und Start

Voraussetzungen: Node.js 24+, Rust stable (MSVC-Toolchain), WebView2 Runtime
(Windows 11 vorinstalliert), NSIS wird beim ersten `tauri build` automatisch
von der Tauri-CLI heruntergeladen.

```powershell
cd prototypes/tauri
npm install
npm run build          # Release: NSIS-Installer + Release-EXE
```

Ergebnisse (lokal, nicht versioniert):

| Artefakt | Pfad | Größe |
| --- | --- | --- |
| Release-EXE | `src-tauri/target/release/fhcc5-tauri.exe` | 3.289.088 Bytes (3,14 MiB) |
| NSIS-Installer (x64) | `src-tauri/target/release/bundle/nsis/FHCC5 Tauri Prototype_0.1.0_x64-setup.exe` | 1.206.576 Bytes (1,15 MiB) |
| WebView2-Runtime | Systemkomponente, nicht mitgeliefert | 0 Bytes im Installer |
| Entpackte App | EXE + System-WebView2 | 3,14 MiB (ohne WebView2) |

Build-Zeit (gleicher Mini-PC, parallele Last durch andere Prototyp-Builds und
laufendes FHCC 4.2.1-test.7):

- Erster vollständiger Release-Build inklusive Abhängigkeitskompilierung: ca. **121 s**
  (57 s Abhängigkeiten im ersten Versuch, danach 64 s App + Bundle).
- Inkrementeller Release-Build nach Codeänderung: **64–67 s**.
- LTO, `opt-level = "s"`, `codegen-units = 1`, `strip = true`, `panic = "abort"`.

## 3. Startparameter

Der Rust-Kern liest die Argumente (unterstützt `--flag value` und `--flag=value`):

| Argument | Werte | Wirkung |
| --- | --- | --- |
| `--window-size` | `1920x1080`, `1365x768`, `940x740` | Setzt die **Innenfläche** (logisch) des Fensters |
| `--view` | `dashboard`, `modules`, `boosters`, `branding`, `members` | Startansicht |
| `--theme` | `dark`, `light` | Start-Theme |
| `--accent` | `aurora`, `ember`, `abyss`, `rose`, `gold` | Akzentfarbe |
| `--animations` | `on`, `off` | Sternenhimmel und Übergänge |
| `--error-state` | `on`, `off` | Fehlerzustand des Modulkatalogs |
| `--scale` | `1.0`, `1.25`, `1.5` | App-interne UI-Skalierung über CSS-Zoom (Layoutwirkung wie DPI-Skalierung; keine Systemänderung) |
| `--ready-file` | Pfad | Schreibt atomar JSON `{prototype, version, pid, windowMs, readyMs, unixMs}` bei erster Bedienbarkeit |
| `--bench` | Pfad | Führt die interne Benchmark-Suite aus, schreibt JSON und beendet die App |
| `--hold` | Millisekunden | Hält das Fenster nach `--bench` offen (für externe Speichermessung) |

Beispiel:

```powershell
.\src-tauri\target\release\fhcc5-tauri.exe --window-size 1365x768 --view modules --theme dark --bench C:\Temp\bench.json
```

## 4. Umgesetzte Funktionen (gemeinsamer Standard)

- **Fenster:** eigene Titelleiste (`data-tauri-drag-region`), Minimieren,
  Maximieren/Wiederherstellen, Schließen über die Tauri-Fenster-API,
  Größenänderung, Mindestgröße 800 × 600.
- **Navigation:** Dashboard, Module, Booster-Rollen, Bot & Branding, Mitglieder;
  Tastatur `Strg+1`…`Strg+5`, Pfeiltasten in der Navigation.
- **Dashboard:** 6 Kennzahlen, Systemzustand, Aktivitätsdiagramm (24 Stunden,
  SVG), 8 Ereignisse, Schnellaktions-Dialog, Ladezustand beim „Neu laden“.
- **Modulkatalog:** **33 Einträge**, Suche (`Strg+K`), Kategorie- und
  Statusfilter, Schalter „Nur aktive“, Schalter pro Modul, Detail-Dialog mit
  Eingabefeldern/Auswahlfeldern/Schalter, Ladezustand (450 ms Skelett beim
  ersten Öffnen), Fehlerzustand mit „Erneut versuchen“.
- **Booster-Rollen:** 8 Staffelrollen, 6 Farbrollen, 2 Rollentrenner; Suche,
  Typfilter, Schalter „Nur aktive“, Schalter pro Rolle, Bearbeiten-Dialog,
  Anlegen-Dialog, Toasts.
- **Bot & Branding:** Live-Vorschau (Banner, Avatar, Präsenz, Tags, Felder) und
  Formular mit Textfeldern, Textbereich, Dropdown, Mehrfachauswahl, Schaltern,
  5 Akzentfarben, Validierung, Speichern/Zurücksetzen, Tooltips.
- **Mitgliederverwaltung:** **500 Zeilen** (72 Basisdatensätze, deterministisch
  erweitert), virtuelle Darstellung (42 px Zeilenhöhe, sichtbarer Fensterbereich),
  Suche, Rollen-/Statusfilter, Sortierung, Mehrfachauswahl, Sammelaktions-Dialog,
  Mitgliederakte, horizontales Scrollen bei schmalen Fenstern.
- **Komponenten:** Buttons (primär/sekundär/gefährlich), Eingaben, Suche,
  Dropdowns, Checkboxen, Schalter, Tooltips (Hover und Fokus), modale Dialoge
  mit Fokusfalle und `Esc`, Toasts (Erfolg/Warnung/Fehler/Info), Scrollbereiche,
  Skelett-Ladezustand, Fehlerzustand, Theme-Wechsel, 5 Akzentfarben, animierter
  Sternenhimmel mit Sternschnuppe, abschaltbare Animationen.
- **Sicherheit:** `contextIsolation` des Webviews, CSP ohne externe Quellen,
  minimale Capabilities (nur Fensteraktionen, kein Shell-/Dateisystem-/HTTP-Plugin),
  kein Remote-Inhalt, keine Telemetrie. `withGlobalTauri` ist nur für diesen
  lokalen Prototyp aktiv.

## 5. Gemessene Werte (Release-Build, 18.12.2026)

Interne Benchmark-Suite, 1365 × 768, dunkles Theme, Fenster im Vordergrund
(`bench.json`, vollständig in `prototypes/tauri/BENCHMARK.json`):

| Messung | Median | P95 | n |
| --- | --- | --- | --- |
| Ansichtswechsel (Modulwechsel) | 35,3 ms | 36,5 ms | 100 |
| Theme-Wechsel | 35,3 ms | 37,5 ms | 50 |
| Akzentwechsel | 35,0 ms | 36,2 ms | 25 |
| Suche im Modulkatalog | 35,0 ms | 36,2 ms | 25 |
| Dialog öffnen | 34,7 ms | 36,0 ms | 50 |
| Toast anzeigen | 35,0 ms | 36,0 ms | 25 |
| 500-Zeilen-Tabelle aufbauen | 35,2 ms | 36,4 ms | 10 |

- **Methode:** Zeit von der Aktion bis nach zwei `requestAnimationFrame`-Frames
  (sichtbarer Frame). Bei 60 Hz sind ~33 ms die Untergrenze; die Werte messen
  therefore überwiegend die Frame-Taktung, nicht die Rechenzeit. Die tatsächliche
  Rechenzeit liegt deutlich darunter.
- **Animation (5 s Sternenhimmel):** 284 Frames, 56,7 fps im Mittel, Median
  17,6 ms, P95 18,3 ms (60-Hz-Anzeige).
- **Stabilität (Soak):** 200 Ansichtswechsel, 100 Theme-Wechsel, 100 Dialoge,
  **0 Fehler**, kein Absturz.
- **Tastatur-Selbstprüfung:** `Strg+1`…`Strg+5` = 5/5, `Strg+K` = Fokus im
  Suchfeld, `Esc` = Dialog geschlossen.
- **Leerlauf (Dashboard, 8 s nach Start, 1365 × 768):** 7 Prozesse
  (`fhcc5-tauri.exe` + 6 `msedgewebview2.exe`), Summe Working Set **382,5 MiB**,
  Summe Private Bytes **386,7 MiB**; Hauptprozess 26,0 MiB.
- **Startzeit:** siehe externe Messung im Hauptbericht (`reports/benchmarks.json`);
  der Prototyp schreibt `windowMs` (Fenster sichtbar) und `readyMs` (bedienbar)
  über `--ready-file`.

## 6. Bekannte Einschränkungen

- **WebView2-Abhängigkeit:** Die Darstellung hängt von der installierten
  Edge-WebView2-Runtime ab (hier 159.0.4402.55). Ohne Runtime startet die App
  nicht; der Installer kann sie nicht mitliefern (Größe/Verwaltung durch Windows).
  Die gemessenen 382,5 MiB Working Set enthalten die WebView2-Prozessgruppe.
- **Ungesignter Prototyp:** Der NSIS-Installer ist nicht signiert; Windows
  SmartScreen kann warnen. Kein Auto-Update, kein Tray, keine Multi-Monitor-/
  Snap-Prüfung in diesem Prototyp.
- **Skalierung:** `--scale` nutzt CSS-Zoom im WebView; die Windows-System-DPI
  wurde nicht verändert. 125 %/150 % wurden als Layoutprüfung gefahren, nicht als
  echte Monitor-DPI-Umstellung.
- **Benchmark-Auflösung:** Alle Interaktionswerte sind durch zwei Frames
  (~33 ms bei 60 Hz) begrenzt und damit nicht rechnerzeit-scharf. Die
  Frame-Rate-Messung ist auf die 60-Hz-Anzeige begrenzt.
- **Fensterknöpfe:** Minimieren/Maximieren/Schließen nutzen die Tauri-API und
  wurden nicht per automatisiertem Mausklick geprüft; Größenänderung und
  Darstellung wurden über die Startgrößen und Screenshots geprüft.
- **Daten:** `prototypes/shared/data.json` enthält rein synthetische Daten. Die
  Statuswerte im Schalter „Modul aktiv“ werden in der Oberfläche konsistent
  abgeleitet (aktiv + Status „Inaktiv“ wird als „Bereit“ angezeigt).
- **Kein Installer-Vergleich mit GPUI:** GPUI liefert kein Installer-Framework;
  siehe Hauptvergleich.
- Screenshots in `reports/screenshots/tauri-*.png` wurden per
  Windows-Bildschirmaufnahme der Clientfläche erzeugt (keine produktiven Inhalte).

## Einordnung der Messwerte

Die in dieser README genannten Zahlen sind eine **vorläufige
Referenzmessung** des Prototyp-Agenten. Maßgeblich sind die einheitlichen
Messungen des Benchmark-Harness für alle drei Prototypen in
[`reports/benchmarks.json`](../../reports/benchmarks.json) und
[`reports/build-times.json`](../../reports/build-times.json) (10 Warm- und 10
Kaltstarts, Ressourcen, Interaktion, Stabilität, Build).

## 7. Dateien

```
prototypes/tauri/
├── README.md
├── BENCHMARK.json              (Ergebnis der finalen internen Suite)
├── package.json / package-lock.json
├── scripts/make-icon.mjs       (erzeugt rein synthetisches Quell-Symbol)
├── src/
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── src-tauri/
    ├── Cargo.toml / Cargo.lock
    ├── build.rs
    ├── tauri.conf.json
    ├── capabilities/default.json
    ├── icons/                  (generiert mit `tauri icon`, synthetisch)
    └── src/main.rs             (CLI-Parser, Daten-Einbettung, Fenster, Befehle)
```
