# Prototypen-Spezifikation – gemeinsamer Vergleichsstandard

Stand: 2026-12-18 · Phase 02 · **Synthetische Daten, keine produktive App.**

Alle drei Prototypen (`prototypes/electron`, `prototypes/tauri`, `prototypes/gpui`)
müssen dieselben Testdaten und dieselbe sichtbare Funktionalität anbieten. Die
Datenquelle ist ausschließlich `prototypes/shared/data.json` (SHA-256 wird im
Bericht belegt). Kein Prototyp darf Daten erfinden, die nicht in dieser Datei
stehen, oder produktive Inhalte anzeigen.

## 1. Gemeinsame Daten

| Bereich | Inhalt |
| --- | --- |
| `navigation` | Dashboard, Module, Booster-Rollen, Bot & Branding, Mitglieder |
| `dashboard` | 6 Kennzahlen, 4 Gesundheitswerte, Aktivitätsreihe (24 Stunden), 8 Ereignisse |
| `modules` | **33 fachliche Module** mit ID, Titel, Kategorie, Beschreibung, enabled, status, fields, icon |
| `boosterRoles` | 16 Einträge: 8 Staffelrollen, 6 Farbrollen, 2 Rollentrenner |
| `botProfile` | Name, Tagline, Beschreibung, Präsenz, Aktivität, Tags, Banner, 5 Felder |
| `members` | 72 synthetische Mitglieder (ID, Name, Rollen, Boosts, Coins, Level, Status) |
| `tableRows` | 500 – die Mitgliedertabelle wird deterministisch auf 500 Zeilen erweitert |
| `themes` | dark, light |
| `accents` | aurora, ember, abyss, rose, gold |

## 2. Pflichtansichten

1. **Desktop-Fenster** mit eigener Titelleiste, Minimieren, Maximieren, Schließen
   und Größenänderung.
2. **Hauptnavigation** mit den 5 Einträgen, Tastaturbedienung (Tab, Enter/Leertaste,
   Pfeiltasten), sichtbarem Fokus und Tastenkürzeln (`Strg+1`…`Strg+5`, `Strg+K`
   für die Suche, `Esc` für Dialoge).
3. **Dashboard**: Kennzahlen-Karten, Gesundheitsstatus, Aktivitätsdiagramm,
   Ereignisliste, Schnellaktionen (Dialog „Schnellaktion“, Toast).
4. **Modulkatalog mit 33 Einträgen**: Suche, Kategorie-Filter (Dropdown),
   Statusfilter (Auswahlfeld), Schalter pro Modul, Detail-Dialog mit Feldern,
   Zähler „x von 33 Modulen“, Ladezustand beim ersten Laden (mindestens 400 ms
   sichtbar), Fehlerzustand über Schalter „Fehler simulieren“.
5. **Booster-Rollen**: Tabelle der 8 Staffelrollen und 6 Farbrollen, Rollentrenner
   sichtbar getrennt, Filter, Suche, Schalter „Nur aktive“, Dialog „Rolle
   bearbeiten“ mit Eingabefeldern, Dropdown und Schalter, Toast beim Speichern.
6. **Bot-Profil & Branding**: Vorschau-Karte, Formular mit Textfeldern, Dropdown
   (Präsenz), Auswahlfeldern (Tags), Schalter, Akzentfarben-Auswahl, Speichern
   mit Toast, Tooltip auf den Feldern.
7. **Mitgliederverwaltung**: umfangreiche Tabelle mit 500 Zeilen (72 aus Daten,
   deterministisch erweitert), Suche, Filter (Rolle, Status), Dropdown
   (Sortierung), Auswahlfelder (Mehrfachauswahl), Aktionen (Dialog + Toast),
   virtuelles Scrollen oder gleichwertig performantes Scrollen.

## 3. Pflichtkomponenten (alle Prototypen)

- Buttons (primär, sekundär, gefährlich), Eingabefelder, Suchfelder
- Filter, Dropdowns, Auswahlfelder (Checkbox/Radio), Schalter (Switch)
- Tooltips (Hover und Fokus)
- Dialoge (modal, mit Fokusfalle, Esc, Bestätigung)
- Toasts (Erfolg, Warnung, Fehler, Info, automatisches Ausblenden)
- Scrollbereiche (Tabelle, Inhaltsbereich)
- Ladezustand (Skeleton/Spinner) und Fehlerzustand (Meldung + Wiederholen)
- Theme-Wechsel Dunkel/Hell
- 5 dynamische Akzentfarben (CSS-Variablen bzw. GPUI-Farbrollen)
- Animierter Sternenhimmel-Hintergrund (StarryNight-inspiriert: Sterne mit
  unterschiedlicher Helligkeit, langsame Drift, dezente Sternschnuppe; abschaltbar
  über Schalter „Animationen“)
- Fenstergrößenänderung, Maximieren, Minimieren
- Tastaturnavigation

## 4. Designrichtung (vorläufig, keine endgültige FHCC-Festlegung)

Dunkles „Nachtobservatorium“-Theme mit Glasmororie, feinen Sternenfeldern und
einer Akzentfarbe; helles „Morgengrau“-Theme mit denselben Kontraststufen.
Alle Texte auf Deutsch, Datumsformat `TT.MM.JJJJ` bzw. relative Angaben.
Schrift: Systemschrift (Segoe UI unter Windows) für Web-Prototypen; GPUI nutzt
eine eingebettete oder Systemschrift mit Fallback. Keine Discord-Logos, keine
discord-typischen Markenfarben, keine kopierten Oberflächen.

Die Darstellung ist ein **Vergleichsobjekt**, keine Designfreigabe.

## 5. Erforderliche Startparameter

Jeder Prototyp unterstützt:

```
--window-size 1920x1080|1365x768|940x740
--view dashboard|modules|boosters|branding|members
--theme dark|light
--accent aurora|ember|abyss|rose|gold
--animations on|off
--error-state on|off
--scale 1.0|1.25|1.5          (App-interne UI-Skalierung / Zoom, dokumentiert)
--ready-file <pfad>           (schreibt JSON mit windowMs, readyMs, pid beim Erreichen der Bedienbarkeit)
--bench <pfad>                (führt die interne Benchmark-Suite aus, schreibt JSON, beendet sich)
--hold <ms>                   (bleibt nach --bench <ms> offen, für externe Speichermessung)
```

Hinweis: Flags werden von jeder Technologie in der üblichen Schreibweise
akzeptiert (`--flag value` oder `--flag=value`).

## 6. Interne Benchmark-Suite (`--bench`)

Die Suite misst mit der jeweils eigenen Uhr (`performance.now()` bzw.
`std::time::Instant`) und schreibt JSON:

```json
{
  "prototype": "electron|tauri|gpui",
  "version": "…",
  "release": true,
  "windowSize": "1365x768",
  "moduleSwitchMs": {"median": 0, "p95": 0, "n": 100},
  "themeSwitchMs": {"median": 0, "p95": 0, "n": 50},
  "accentSwitchMs": {"median": 0, "p95": 0, "n": 25},
  "searchMs": {"median": 0, "p95": 0, "n": 25},
  "dialogOpenMs": {"median": 0, "p95": 0, "n": 50},
  "toastMs": {"median": 0, "p95": 0, "n": 25},
  "tableRenderMs": {"median": 0, "p95": 0, "n": 10},
  "animation": {"fpsAvg": 0, "frameMsP95": 0, "samples": 0},
  "soak": {"moduleSwitches": 200, "themeSwitches": 100, "dialogs": 100, "errors": 0},
  "errors": []
}
```

Messdefinitionen (für alle gleich):

- **Modulwechsel**: Ansichtswechsel Dashboard → Module → Booster → Branding →
  Mitglieder → Dashboard; Zeit vom Klick/der Aktion bis zum nächsten
  abgeschlossenen Frame.
- **Theme-Wechsel**: Dunkel ↔ Hell.
- **Akzentwechsel**: durch die 5 Akzentfarben.
- **Suche**: Eingabe eines Suchbegriffs in der Modulsuche bis zur gefilterten Liste.
- **Dialog öffnen/schließen**: Modul-Detail-Dialog.
- **Toast**: Anzeige eines Toasts bis sichtbar.
- **Tabellen-Render**: Aufbau der 500-Zeilen-Mitgliedertabelle.
- **Animation**: 5 Sekunden Sternenhimmel; Bildrate und P95-Frame-Zeit.
- **Soak**: 200 Modulwechsel, 100 Theme-Wechsel, 100 Dialoge; Fehler zählen.

## 7. Build und Abgabe

- **Release-Build** (keine Debug-Version). Electron: `electron-builder --win nsis`
  (Installer + `win-unpacked`). Tauri: `tauri build` (NSIS-Installer + exe).
  GPUI: `cargo build --release` (exe; kein Installer im Framework enthalten).
- Build-Ausgaben bleiben lokal (`dist/`, `target/` sind ignoriert). In das
  Repository kommen nur Quellcode, Lockfiles, Konfiguration und kleine,
  kuratierte Nachweise (Screenshots unter `reports/screenshots/`).
- Jeder Prototyp enthält eine `README.md` mit Build-Befehl, Versionen,
  bekannten Einschränkungen und der Bestätigung, dass keine produktiven Daten
  verwendet werden.
- Keine Netzwerkaufrufe an Discord oder andere Dienste zur Laufzeit.
- Keine Telemetrie.
