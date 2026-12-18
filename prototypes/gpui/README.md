# FHCC 5.0 – GPUI-Prototyp (Kandidat C)

Stand: 18.12.2026 · Phase 02 · **Synthetische Daten, keine produktive App.**

Nativer Rust-Prototyp mit **GPUI 0.3.0** für den Technologievergleich
Electron / Tauri 2 / Rust + GPUI. Der Prototyp dient ausschließlich der
objektiven Gegenüberstellung und legt **kein** endgültiges FHCC-Design fest.

## 1. Technische Basis

| Bestandteil | Version / Wert |
| --- | --- |
| Sprache | Rust 1.100.1 stable, Target `x86_64-pc-windows-msvc` |
| UI-Framework | `gpui` 0.3.0 + `gpui_platform` 0.3.0 (Apache-2.0) |
| Weitere Crates | `serde` 1, `serde_json` 1, `sha2` 0.10, `unicode-segmentation` 1.12 |
| Datenquelle | `prototypes/shared/data.json`, per `include_str!` eingebettet |
| Datenprüfung | SHA-256 `ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8`, 33 Module, 72 Mitglieder, 16 Rollen |
| Build-Profil | `release`: `opt-level = 3`, `strip = true`, `panic = "unwind"` |
| Installer | **kein Installer** – GPUI bringt keinen Bundler mit (nur `.exe`) |

**Wichtiger Toolchain-Befund:** GPUI 0.3.0 nutzt `std::sync::DropGuard`
(`drop_guard`, in Rust 1.100 stabilisiert). Mit dem auf dem Mini-PC
vorinstallierten Rust 1.99.1 schlug der Build mit `E0658` fehl. Nach
`rustup update stable` (1.100.1) baute alles. GPUI gibt keine MSRV-Garantie und
folgt dem jeweils neuesten Stable (`rust-toolchain.toml` im GPUI-Repository:
1.100.0). Das ist ein echtes Wartungs- und Kompatibilitätsrisiko für FHCC 5.0.

## 2. Build und Start

```powershell
cd prototypes/gpui
rustup update stable      # GPUI 0.3.0 verlangt Rust >= 1.100
cargo build --release
.\target\release\fhcc5-gpui.exe --window-size 1365x768 --view dashboard
```

Release-Artefakt: `target/release/fhcc5-gpui.exe` (Größe siehe Abschnitt 6).
Build-Ausgaben (`target/`) bleiben lokal und sind in `.gitignore` ausgeschlossen.

### Startparameter

| Parameter | Werte |
| --- | --- |
| `--window-size` | `1920x1080`, `1365x768`, `940x740` (Clientgröße; Rahmen +16 × +8 px) |
| `--view` | `dashboard`, `modules`, `boosters`, `branding`, `members` |
| `--theme` | `dark`, `light` |
| `--accent` | `aurora`, `ember`, `abyss`, `rose`, `gold` |
| `--animations` | `on` / `off` |
| `--error-state` | `on` / `off` (simulierter Ladefehler im Modulkatalog) |
| `--scale` | `1.0`, `1.25`, `1.5` (App-interne UI-Skalierung, kein OS-DPI) |
| `--ready-file <pfad>` | schreibt `{prototype, pid, windowMs, readyMs}` nach dem ersten Frame |
| `--bench <pfad>` | führt die interne Benchmark-Suite aus, schreibt JSON, beendet sich |
| `--hold <ms>` | bleibt nach `--bench` offen (für externe Speichermessung) |
| `--dialog module\|role\|member\|quick\|bulk` | Zusatzhilfe für Screenshots (öffnet einen Dialog) |

## 3. Umgesetzte Funktionen (gegen `prototypes/shared/SPEC.md`)

- **Fenster:** eigenes, aus dem Clientbereich gezeichnetes Titelleisten-Layout;
  Minimieren, Maximieren, Schließen und Ziehen über GPUI-`WindowControlArea`-
  Trefferzonen (Windows behandelt sie nativ); Größenänderung ab 820 × 600 px.
- **Navigation:** 5 Einträge, aktive Markierung, Tastenkürzel `Strg+1`…`Strg+5`,
  `Strg+K` (Suche fokussieren), `Esc` (Dialog/Dropdown/Tooltip schließen),
  `Tab`/`Shift+Tab` (Fokuswechsel), `Pfeil hoch/runter` und `Enter`/`Leertaste`
  auf Navigationseinträgen.
- **Dashboard:** 6 Kennzahlenkarten, Gesundheitsstatus, 24-Stunden-Balkendiagramm,
  8 Ereignisse, Schnellaktions-Dialog, Aktualisieren-Toast.
- **Modulkatalog:** 33 Einträge, Suche, Kategorie-Dropdown, Status-Dropdown,
  Schalter pro Modul, Filterzähler, Detail-Dialog mit Schalter und Speichern,
  Ladezustand (Skelett, 450 ms beim ersten Öffnen), Fehlerzustand mit
  „Erneut versuchen“.
- **Booster-Rollen:** 16 Einträge (8 Staffelrollen, 6 Farbrollen, 2 Rollentrenner),
  Trenner visuell getrennt ohne Schalter/Aktion, Suche, Art-Dropdown, Schalter
  „Nur aktive“, Bearbeiten-Dialog (Textfeld, Art-Dropdown, Aktiv-Schalter),
  Toast beim Speichern.
- **Bot & Branding:** Vorschau-Karte, Anzeigename/Aktivität als Textfelder,
  Präsenz-Dropdown, 4 Tag-Schalter, 5 Akzentfarben, Animations- und
  Fehler-Schalter, Speichern/Verwerfen mit Toast, Tooltip-Box beim Überfahren
  der i-Symbole.
- **Mitgliederverwaltung:** 500 Zeilen (72 Datensätze, deterministisch
  erweitert: `members[i % 72]`, Name mit Suffix „· Nachschub n“, Level/Coins
  moduloversetzt), virtualisierte Liste (`uniform_list`), Suche, Rollen-,
  Status- und Sortier-Dropdown, Mehrfachauswahl mit „Alle sichtbaren
  auswählen“, „Auswahl aufheben“, Bestätigungsdialog, Mitgliederakte-Dialog,
  kompakte Spalten bei schmalem Fenster (< 1080 logische Pixel).
- **Komponenten:** Buttons (primär/sekundär/gefährlich/ghost), Text- und
  Suchfelder, Filter, Dropdowns (anchored/deferred), Schalter, Tooltips,
  modale Overlays, Toasts (Erfolg/Warnung/Fehler/Info, automatisches Ausblenden
  nach 3,2 s), Scrollbereiche, Lade- und Fehlerzustände.
- **Darstellung:** Dunkles „Nachtobservatorium“-Theme, helles Theme, 5 dynamische
  Akzentfarben, animierter Sternenhimmel (120 Sterne, Twinkle, langsame Drift,
  Sternschnuppe; per Schalter abschaltbar).
- **Daten:** ausschließlich `prototypes/shared/data.json`, zur Compile-Zeit
  eingebettet, zur Laufzeit per SHA-256 und Mengen geprüft; keine Netzwerkaufrufe,
  keine Telemetrie.

## 4. Einschränkungen und nicht umgesetzte Punkte (ehrlich)

| Bereich | Status im Prototyp |
| --- | --- |
| Textfelder | Eigene `TextInput`-Entity, adaptiert vom offiziellen GPUI-Beispiel `input.rs` (Apache-2.0), einzeilig. Tippen, Löschen, Pfeile, Home/End, Auswahl, Kopieren/Einfügen/Ausschneiden über Tastenkürzel. Kein Kontextmenü, kein Mehrzeilenfeld, IME/Marked-Text ist implementiert, aber nicht praktisch getestet. |
| Tooltips | Eigene Hover-Tooltip-Box an den i-Symbolen (Branding). Kein natives GPUI-`tooltip`-Primitive, keine Tooltips auf jedem Button, nicht fokussierbar. |
| Dialoge | Modales Overlay mit `.occlude()`, Fokus auf den Dialog, Esc und Klick außerhalb schließen, Enter auf Dialogebene nicht separat verdrahtet. **Keine vollständige Fokusfalle:** `Tab` kann den Dialog verlassen. |
| Barrierefreiheit | Fokusführungen (`focusable`, `tab_stop`), Tastaturkürzel und Navigation per Enter/Pfeiltasten vorhanden. **Keine AccessKit-Rollen/Beschriftungen** vergeben; generische Buttons reagieren nicht auf Enter/Leertaste. Screenreader-Nutzung ist nicht getestet und gilt als nicht umgesetzt. |
| Dropdowns | GPUI-`deferred`/`anchored`-Panels, keine nativen Menüs; kein Type-Ahead, keine Pfeiltastensteuerung im geöffneten Menü. |
| Fokus/Tab | Eigene globale Bindings für `Tab`/`Shift+Tab`; nicht mit jedem Widget-Pfad durchgetestet. |
| Web-Inhalte | **Nicht möglich ohne Zusatzcrate** (z. B. `gpui-webview`, GPL-3.0-or-later, oder `native_view` nur macOS). Embed-Studio-Live-Vorschau und Website-Studio-Web-Vorschau fehlen daher. |
| Bilder/Animationen | Keine Bilddarstellung, keine animierten Bilder/GIFs, kein Emoji-Test. UI-Symbole sind Textzeichen (Segoe UI Symbol); Umlaute sichtbar geprüft. |
| Fenster | Minimieren/Maximieren/Schließen über `WindowControlArea`-Hitboxen; nicht automatisiert angeklickt. Kein eigenes App-Icon, kein System-Tray, kein Mehrmonitor-Test, kein Windows-Snap-Test, kein Drag-and-drop, keine Dateidialoge. |
| Tastatur | `Strg+1…5`, `Strg+K`, Tippen im Suchfeld und `Esc` im Dialog wurden praktisch geprüft. `Tab`-Reihenfolge, Pfeiltasten/Enter auf Navigationseinträgen, Zwischenablage und IME sind implementiert, aber nicht praktisch geprüft. |
| Skalierung | `--scale` multipliziert alle UI-Maße (App-intern). 125 % und 150 % wurden visuell geprüft; das ist **nicht** dasselbe wie Windows-DPI-Skalierung. Systemweite Skalierung wurde nicht verändert. |
| Lokalisierung | Oberfläche fest auf Deutsch; keine Übersetzungsressourcen. |
| Installer/Update | Kein Installer, kein Updater, kein Signaturpfad (Framework liefert keinen Bundler). |
| Benchmark-Semantik | GPUI-Aktionen wurden bis zum `on_next_frame`-Callback nach dem Render gemessen. Auf dem Testsystem lag die Bildrate bei ca. 36 fps (virtuelles Display, produktive FHCC-Instanz und weitere Dienste liefen parallel). Die Latenzen von ca. 74 ms entsprechen etwa zwei Frame-Abständen; der Callback wird offenbar erst nach dem Folgeframe zugestellt. Das ist die **gemessene** GPUI-Realität, keine Schätzung. |
| Tabellen | 500 Zeilen virtualisiert; bei `< 1080` logischen Pixeln werden Rollen-, Boosts- und Beitritts-Spalte ausgeblendet (kompakte Ansicht). |

## 5. Visuelle Prüfung

Screenshots der tatsächlichen Release-.exe liegen unter `screenshots/`
(Aufnahme per Windows-Clientbereich, 100 % Systemskalierung, 2560 × 1440
Primärdisplay):

- `1920x1080-dashboard-dark-aurora.png`, `1920x1080-modules-dark-gold.png`
- `1365x768-dashboard-dark-aurora.png`, `1365x768-modules-dark-aurora.png`,
  `1365x768-modules-light-ember.png`
- `1365x768-boosters-dark-ember.png`, `1365x768-branding-light-abyss.png`,
  `1365x768-members-dark-rose.png`
- `940x740-dashboard-dark-aurora.png`, `940x740-members-light-aurora.png`
- `1365x768-dialog-module.png`, `1365x768-dialog-role.png`
- `1365x768-modules-error-light-ember.png`
- `1365x768-modules-scale125.png`, `1365x768-modules-scale150.png`

Zusätzlich praktisch mit echten Eingaben geprüft (eigene Testfenster):

- Maus: Navigation Dashboard → Module, Kategorie-Dropdown → Filter „Moderation“
  (5 von 33), Kartenklick → Modul-Dialog.
- Tastatur: `Strg+2` wechselt zur Modulansicht, `Strg+K` fokussiert das Suchfeld,
  Tippen von „ticket“ filtert auf 1 von 33 Modulen (Support-Tickets), `Esc`
  schließt den Dialog.
- Nicht praktisch geprüft: `Tab`-Fokusreihenfolge, Pfeiltasten/Enter auf
  Navigationseinträgen, Zwischenablage-Aktionen, IME, Minimieren/Maximieren/
  Schließen per Klick, Größenänderung per Maus.

## 6. Messwerte (Release-Build, 18.12.2026)

Rohdaten: [`BENCHMARK.json`](BENCHMARK.json). System: MINISFORUM UM890 Pro
(Ryzen 9 PRO 8945HS, 64 GB RAM, Radeon 780M), Windows 11 Pro Build 26300,
produktive FHCC-App und Discord-Client liefen parallel.

| Messung | Wert |
| --- | --- |
| Sauberer Release-Build (`cargo clean && cargo build --release`) | 98,3 s (1 m 38 s) |
| Release-Exe | 15.704.576 Bytes (15,7 MB), SHA-256 `d06df955c79f9a871579b41bc21a8fcb06d78f75ce0837e10ba9daf4950ecdb2` |
| Start bis erster Frame (`windowMs`) | 108,5 ms (Einzellauf mit `--ready-file`) |
| Start bis bedienbar (`readyMs`) | 168,7 ms (Einzellauf) |
| Arbeitsspeicher im Leerlauf | ca. 93 MB (ein Prozess, `Get-Process WorkingSet64`, früherer Einzellauf) |
| Modulwechsel (Median / P95, n = 100) | 72,2 ms / 82,4 ms |
| Theme-Wechsel (Median / P95, n = 50) | 73,0 ms / 80,4 ms |
| Akzentwechsel (Median / P95, n = 25) | 73,9 ms / 87,8 ms |
| Suche (Median / P95, n = 25) | 72,7 ms / 87,6 ms |
| Dialog öffnen (Median / P95, n = 50) | 73,4 ms / 87,4 ms |
| Toast (Median / P95, n = 25) | 73,6 ms / 86,0 ms |
| Tabellen-Render 500 Zeilen (Median / P95, n = 10) | 73,2 ms / 87,1 ms |
| Animation (5 s Sternenhimmel) | 36,4 fps avg, P95-Frame 89,4 ms, 179 Samples |
| Soak (200 Modulwechsel, 100 Themes, 100 Dialoge) | 0 Fehler |
| Installer | nicht vorhanden (GPUI ohne Bundler) |

Hinweis: Die Zahlen in diesem Abschnitt sind eine **vorläufige
Referenzmessung** des Prototyp-Agenten (Einzellauf). Maßgeblich sind die
einheitlichen Messungen des Benchmark-Harness für alle drei Prototypen in
[`reports/benchmarks.json`](../../reports/benchmarks.json) (10 Warm- und 10
Kaltstarts, Ressourcen, Interaktion, Stabilität, Build). Dieser Prototyp
liefert dafür `--ready-file`, `--bench` und `--hold`.

## 7. Herkunft und Lizenz

- Eigener Quellcode für diesen Vergleichsprototyp; keine Übernahme aus dem
  bestehenden FHCC-4.2-Repository.
- Die Text-Eingabe in `src/input.rs` ist eine gekürzte Adaption des offiziellen
  GPUI-Beispiels `crates/gpui/examples/input.rs` (zed-industries/gpui,
  Apache-2.0, abgerufen am 18.12.2026). GPUI selbst steht unter Apache-2.0.
- Alle Daten sind synthetisch. Es wurden keine produktiven Discord-Daten,
  Tokens, Mitgliederinformationen oder Backups verwendet oder veröffentlicht.
- Dieses Verzeichnis ist ein Vergleichsobjekt, keine Design- oder
  Technologieentscheidung des Owners.
