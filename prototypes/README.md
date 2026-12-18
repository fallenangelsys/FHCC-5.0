# Prototypen – Technologievergleich (Phase 02)

Drei eigenständige Release-Prototypen mit **identischen synthetischen Daten** und
möglichst identischer sichtbarer Funktionalität. Sie sind **keine** produktiven
FHCC-Apps und enthalten keine produktiven Daten, Tokens oder Verbindungen zu
Discord.

| Prototyp | Technologie | Quelle | Release-Artefakt (lokal, nicht im Repo) |
| --- | --- | --- | --- |
| [electron](electron/README.md) | Electron 45.8.2, Chromium 156, Node 24.24.0 | `prototypes/electron/` | `dist/FHCC5-Electron-Setup-0.1.0-x64.exe`, `dist/win-unpacked/FHCC5-Electron.exe` |
| [tauri](tauri/README.md) | Tauri 2.13.1, WebView2 159.0.4402.55, Rust 1.99.1/1.100.1 | `prototypes/tauri/` | `src-tauri/target/release/fhcc5-tauri.exe`, NSIS-Setup |
| [gpui](gpui/README.md) | Rust 1.100.1, GPUI 0.3.0 (crate), gpui_platform 0.3.0 | `prototypes/gpui/` | `target/release/fhcc5-gpui.exe` |

## Gemeinsame Daten

`prototypes/shared/data.json` (SHA-256
`ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8`) wird
erzeugt von `scripts/generate-shared-data.mjs` und ist die einzige Datenquelle:

- 33 fachliche Module (Status konsistent mit `enabled`), 5 Akzente
  (`aurora`, `ember`, `abyss`, `rose`, `gold`), Themes `dark`/`light`.
- 72 Basismitglieder, 500 Tabellenzeilen (virtuell dargestellt), 16
  Booster-Rollen (8 Staffelrollen, 6 Farbrollen, 2 Rollentrenner).
- Bot-Profil und Branding, 5 Navigationsbereiche.

Einbindung:

- **Electron:** byte-identische Kopie unter `electron/app/data.json` mit
  `app/data.sha256`; `npm run sync-data` aktualisiert beides.
- **Tauri:** `include_str!("../../shared/data.json")` in
  `src-tauri/src/main.rs`.
- **GPUI:** `include_str!("../../shared/data.json")` in `src/data.rs` mit
  SHA-256-Assertion beim Start.

`node scripts/generate-shared-data.mjs --check` prüft die Übereinstimmung.
`node scripts/verify-prototypes.mjs` prüft Parität und Pflichtmerkmale.

## Bedienung und Flags

Alle drei Prototypen unterstützen dieselben Ansichten (Dashboard, Module,
Booster-Rollen, Bot & Branding, Mitglieder), Themes, Akzente, Sternenhimmel,
Dialoge, Toasts, Tooltips, Suche, Filter, Dropdowns, Schalter, Lade- und
Fehlerzustände sowie Tastaturnavigation (`Strg+1`…`Strg+5`, `Strg+K`).

| Flag | Bedeutung |
| --- | --- |
| `--window-size=WxH` | Fenstergröße, z. B. `1365x768` |
| `--scale=1.0\|1.25\|1.5` | UI-Skalierung |
| `--view=dashboard\|modules\|boosters\|branding\|members` | Startansicht |
| `--theme=dark\|light` | Start-Theme |
| `--accent=aurora\|ember\|abyss\|rose\|gold` | Start-Akzent |
| `--error` | Fehlerzustand simulieren |
| `--bench=<datei>` | Interne Benchmark-Suite schreiben |
| `--ready-file=<datei>` | Messmarke (Fenster sichtbar, bedienbar) schreiben |

Electron akzeptiert zusätzlich `--user-data-dir=<ordner>` (isoliertes Profil).
Die vollständigen Befehle stehen in den READMEs der Prototypen.

## Messungen und Screenshots

- Leistungsmessung: `node scripts/benchmarks.mjs` → `reports/benchmarks.json`,
  `reports/benchmarks.csv` (Start, Ressourcen, Interaktion, Animation, Tabelle,
  Stabilität, Build). Methodik und Grenzen: `reports/benchmarks.json`
  (`method`) und [TESTSTRATEGIE](../docs/FHCC-5.0-TESTSTRATEGIE.md).
- Screenshots: `node scripts/screenshots.mjs` → `reports/screenshots/{electron,tauri,gpui}/`
  (45 PNGs, 3 Größen × Themes × Akzente × Skalierungen × Fehlerzustand).
- Die Prototypen sind auf die Messumgebung (Windows 11, 2560×1440, 100 %,
  DPI 96) ausgelegt; die Skalierung 125 %/150 % wird über das Flag simuliert,
  nicht über Windows-DPI-Einstellungen.

## Einschränkungen

- **Electron:** höchster RAM-Bedarf, größtes Paket; Chromium/Node im Prozess.
- **Tauri:** WebView2-Abhängigkeit; UI und Rust-Host getrennt; Tabellenansicht
  hat bei 1365×768 und 940×740 einen horizontalen Scrollbereich (rechte Spalten
  angeschnitten, per Scrollen erreichbar).
- **GPUI:** kein Webbrowser eingebettet – Embed- und Website-Vorschau sind im
  Prototyp nur als Platzhalter/Textansicht dargestellt; keine AccessKit-
  Annotationen; kein Installer; keine Tray-Integration; Tastaturfokus nur
  teilweise (Enter/Space, Pfeiltasten in der Tabelle). Siehe
  [gpui/README.md](gpui/README.md).
- Keine der drei Apps spricht mit Discord, Ollama, dem Internet oder lokalen
  FHCC-Daten. Es gibt keine Update- oder Installationslogik.
