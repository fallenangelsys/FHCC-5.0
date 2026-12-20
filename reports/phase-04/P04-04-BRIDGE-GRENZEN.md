# P04-04 – Grenzen der Browser-Prüf-Bridge gegenüber Tauri/WebView2

Stand: 20.12.2026 · Gegenstand: `scripts/lib/theme-check-bridge.js` (von
`scripts/check-components.mjs` injiziert), `scripts/check-components.mjs`,
`apps/desktop/src-tauri/tauri.conf.json`, `apps/desktop/src/api/desktop.ts`,
`apps/desktop/src-tauri/src/lib.rs`. Die P04-04-Browserprüfung nutzt **Chrome
Headless** (im Lauf: Chrome 159) gegen die gebaute Oberfläche
`apps/desktop/dist` auf einem lokalen HTTP-Server (`127.0.0.1`) mit der
injizierten Prüf-Bridge. Sie ist **keine** echte Tauri-/WebView2-Prüfung.

## 1. Was die Bridge simuliert

`theme-check-bridge.js` definiert `window.__TAURI_INTERNALS__.invoke` und
beantwortet die von der Technischen Vorschau verwendeten Kommandos rein im
Speicher:

| Kommando | Bridge-Verhalten | Einschränkung |
| --- | --- | --- |
| `app_info` | feste Antwort `{appVersion:'0.3.0', protocolVersion:1, testPreview:true, platform:'windows'}` | keine Rust-Kommandoausführung, keine Plattform-/Build-Ermittlung |
| `engine_get_status` | feste synthetische Test-Engine, Instanz-ID `theme-check-instance`, optional `online=false` | kein Prozess, kein Loopback-HTTP, kein Token/ACL |
| `engine_get_overview` | feste synthetische Übersicht (33 Module, 72 Mitglieder, 12 Kanäle) | keine echte Engine-Antwort |
| `engine_get_modules` | leere Modulliste mit Hinweis | Modul-/Detailansichten werden damit nicht geprüft |
| `engine_get_diagnostics` | feste synthetische Diagnose | keine echte Engine-/Logdatei |
| `engine_get_config` | In-Memory-Konfiguration (Schema 2, Revision 0, `Base`/`an`); `holdConfig` für Ladezustand | keine `config.json`, kein `ConfigStore`, keine Atomik/Backups/Dateirechte |
| `engine_save_config` | In-Memory-Speicherung mit Revisionsprüfung; `CONFIG_CONFLICT` bei falscher Revision; `failNextSave` möglich | kein Atomik-Write, kein Backup, kein `fsync`/Rename, kein Engine-Neustart, keine echte Persistenz; im Komponenten-Prüflauf werden keine Speicherungen ausgelöst |
| `test_mark_ready`, `window_*`, `app_quit` | `null`/`true` | keine Fensterereignisse, kein Tray, kein Beenden |
| unbekannte Kommandos | Fehler `UI_BRIDGE_ERROR` | Rust-Kommando-Allowlist/Capabilities werden nicht geprüft |

Die Bridge wird per `Page.addScriptToEvaluateOnNewDocument` **vor** dem Laden
der Seite injiziert. Der Prüflauf verwendet keine Discord-Daten, keine
Engine-Verbindung und keine externen Hosts (`COMP-BR-05`: 7 Anfragen, alle an
`127.0.0.1:<Prüfport>`, 0 externe Hosts, 0 Konsolenfehler).

## 2. Was die Browserprüfung tatsächlich belegt

- Die **gebündelte React-/TypeScript-Oberfläche** (`apps/desktop/dist`) mit
  `#/components` wird in Chromium geladen; `ThemeProvider`/`ThemeControl`,
  Router, Komponenten-CSS und Tokens werden ausgeführt.
- Die **sieben Themes** sind über das echte Design-Auswahlfeld umschaltbar;
  Komponentenflächen, Karten, Kacheln, Kennzahlen und Primärbutton entsprechen
  in allen sieben Schemes den erwarteten Token-Werten (COMP-BR-01).
- **DM Sans** ist geladen; die Showcase hat keinen waagerechten Überlauf bei
  1440 × 900 (COMP-BR-02).
- **1.190 gerenderte Textpositionen** (1.064 Showcase, 35 Dialog, 91 Flyout;
  je Theme 170) erfüllen in allen sieben Themes die A-11-Grenzen
  (4,5:1 normal / 3:1 groß); 0 Fehler, kleinster Wert 4,58:1 (Galaxy)
  (COMP-BR-03, [Rohdaten](P04-04-kontrastmessungen.json)).
- **Dialog/Flyout-Tastatur:** Fokus liegt beim Öffnen im Dialog, Escape
  schließt beide, Fokus kehrt zum Auslöser zurück, Flyout ist geschlossen
  `aria-hidden`/inert (COMP-BR-04); die 9 Screenshots werden aus dieser
  gebauten Oberfläche erzeugt (COMP-BR-06).

## 3. Was die Bridge nicht belegt (Grenzen)

1. **Keine Rust-/Tauri-Schicht:** `invoke` läuft nicht über Tauri-IPC,
   Capabilities/ACLs, `tauri::generate_handler!`, Rust-Validierung oder den
   echten `ApiContext`-Fehlerpfad. Die Kommandos in
   `apps/desktop/src-tauri/src/lib.rs` und `api/desktop.ts` werden nicht
   gegen die Bridge-Antworten ausgeführt; Zod-Validierung der Bridge-Antworten
   läuft zwar im Frontend, die Bridge liefert aber bereits passende Daten.
2. **Keine echte Engine und keine Prozessgrenze:** Es gibt keinen
   Node-Engine-Prozess, kein Loopback-HTTP, keinen Token, kein
   Zustandsverzeichnis, keine Engine-Neustarts und keine echten Fehler wie
   Zeitüberschreitung/Verbindungsabbruch. Die P04-03-Engine-/Prozesstests
   bleiben ein getrennter Nachweis.
3. **Keine echte Dateisystem-Persistenz:** Die Bridge hält die Konfiguration
   nur im Speicher. `ConfigStore`, atomares Schreiben, Backup,
   Wiederherstellung, Dateirechte und Konfliktfälle auf Dateiebene sind nicht
   Teil der Browserprüfung (F3-FOLLOW-01/02 bleiben offen).
4. **Keine WebView2-Laufzeit:** Geprüft wird Desktop-Chrome 159 unter
   Windows, nicht die installierte WebView2-Runtime in der Tauri-App.
   Unterschiede bei Rendering/Compositing (z. B. `color-mix`,
   `backdrop-filter`, `<dialog>`-Darstellung, Schriftglättung, Scrollbars,
   Fokusdarstellung) sind nicht ausgeschlossen.
5. **Keine Tauri-CSP und kein Custom-Protocol:** Die Oberfläche wird über
   `http://127.0.0.1:<Port>/` ausgeliefert; Header wie die CSP aus
   `tauri.conf.json` (`default-src 'self'; script-src 'self'; ...`) werden
   nicht gesetzt. Ressourcen-/Font-Auflösung und `connect-src`/`ipc:` sind
   daher anders als in der App. Die Prüfung belegt nur, dass die Seite in
   diesem Prüfserver keine externen Hosts anfragt.
6. **Keine native Fenster-/OS-Umgebung:** Kein Tauri-Fenster, keine echte
   Titelleiste, kein Tray, keine nativen Menüs, keine Dateiauswahl-Dialoge
   (der Upload wird nur über DOM-Input/Callback getestet), keine
   Zwischenablage, kein Mehrmonitor. Viewport 1440 × 900 bei
   `deviceScaleFactor: 1` ist kein Nachweis für T-02 (echte Windows-DPI
   125 %/150 %), T-01 (Tray-Sichtprüfung) oder andere Bildschirmgrößen.
7. **Keine echte Tastatur-/Screenreader-Umgebung:** Tastaturereignisse werden
   per CDP/Skript ausgelöst, nicht über die Windows-Eingabepipeline oder
   einen Screenreader (ACC-10). Zoom/Reflow (ACC-11, R-06) sind nicht
   geprüft.
8. **Nur Showcase-Positionen:** Die Kontrastmessung gilt für die gerenderten
   Positionen der Showcase, des Dialogs und des Flyouts in den sieben Themes.
   Sie gilt nicht für Rahmen/Navigation, Sternenfeld, Moduldetailseiten,
   Editoren, Studios, Accounts, System oder Footer (VIS-02/ACC-07 bleiben dort
   offen). Hover-Zwischenzustände werden nicht als eigene Farbpaare gemessen.
9. **Keine endgültige Ansicht:** Die Showcase ist eine technische Anordnung
   (keine Master-Seite); ein Pixel-/Zustandsvergleich gegen Master-Aufnahmen
   (VIS-01, VIS-03, VIS-06, VIS-08) und die Einbindung in Rahmen/Navigation
   (P04-05 ff.) stehen aus.
10. **Sichtprüfung eingeschränkt:** Von den Prüfer:innen wurden im bisherigen
    Lauf `base.png`, `sunrise.png`, `dialog-base.png` und `flyout-base.png`
    gesichtet; die übrigen fünf Theme-Aufnahmen sind nicht einzeln mit den
    Augen geprüft. Die vollständige Sichtprüfung obliegt der unabhängigen
    Kontrolle.

## 4. Einordnung für die unabhängige Kontrolle

Die Browserprüfung ist ein **Nachweis für Komponentenverhalten, Tokenbindung,
Kontrast an Showcase-Positionen, DOM-Fokusführung und Screenshot-Erzeugung**
in Chromium. Sie ersetzt weder die P04-03-Rust-/Prozesstests noch eine spätere
praktische Tauri-/WebView2-Prüfung der App. Für P04-04 gilt weiterhin:
unabhängige Kontrolle und Owner-Abnahme der Komponenten ausstehend;
**P04-05+ gesperrt**.
