# FHCC 5.0 – Prüfbericht P04-03 Theme-Mechanik

Stand: 19.12.2026 (Bericht), Nachtrag 20.12.2026 · Phase 04 · **P04-03
umgesetzt; Nachbesserungen F3-AUD-01..04 und Nachkontrollen F3-NK-01/02
umgesetzt** · **F3-Teilabnahme durch Owner am 20.12.2026 erteilt** (Grundlage
`c2ea925`; Restrisiken R-01..R-03 akzeptiert und verbindlich nachzuverfolgen;
F3-FOLLOW-01/02 offen; F3-FOLLOW-03 umgesetzt) · **P04-04 vorgelegt, P04-05+
gesperrt**

Bezug: [Phase-04-Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md) §3.4/§4,
[Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) (VIS-01, VIS-02, F-23,
F-24, ACC-07, ACC-08),
[Konfigurationsarchitektur](../../docs/architecture/CONFIGURATION.md).

## 1. Freigabe und Umfang

Der Owner hat am 19.12.2026 die **F2-Abnahme für P04-02** auf Grundlage des
geprüften Stands `9d6dd588b106594a8dcf2a6dc571f0c9a3d1260c` erteilt
(F2-AUD-01 und F2-AUD-02 behoben, F2-AUD-03-Auflage erfüllt; vollständige
VIS-02/ACC-07-Prüfung bleibt verpflichtend offen) und anschließend
**ausschließlich P04-03 – Theme-Mechanik** freigegeben.

Umgesetzt wurde ausschließlich P04-03:

- alle sieben originalen Themes (`Base`, `Cotton-candy`, `Forest`, `Galaxy`,
  `Orange`, `Sky`, `Sunrise`) über das bestehende Design-Token-Paket,
- dauerhafte Speicherung der Theme-Auswahl und des Bewegungswunsches in der
  zentralen App-Konfiguration (Schema v2) über die bestehende
  Konfigurationsschicht mit Validierung,
- vollständig offline möglicher Theme-Wechsel (nur lokale Engine und lokale
  App-Ressourcen),
- Erststart, Neustart, nicht erreichbare Engine, ungültige
  Konfigurationswerte, Speicherfehler und Revisionskonflikte,
- `prefers-reduced-motion` mit Vorrang und gesperrtem Bewegungsschalter,
- keine parallele/widersprüchliche Theme-Ablage (kein `localStorage`, eine
  Lade-/Speicherstelle, gemeinsame Nutzung durch Kopfleiste und
  Einstellungsseite).

**Nicht geändert:** Design-Master (SHA-256 unverändert
`44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes), Farben/Schriften/Animationen des Masters, Design-Token-Werte,
produktive FHCC-4.2-Installation, Discord-Verbindungen, produktive Daten,
Systemeinstellungen. Keine Legacy-Migration, keine Datenbankoptimierung, keine
IAM-/Core-Engine-/Module-Konzepte, kein P04-04+.

## 2. Änderungen

### 2.1 Zentrale Konfiguration (Schema v2)

- `packages/contracts/src/api.ts`: `CONFIG_SCHEMA_VERSION = 2`,
  `THEME_SCHEMES`, `ThemeSchemeSchema`, `AppearanceSchema`
  (`{ scheme, motion }`, strikt) und `ConfigValuesSchema.appearance`.
- `packages/configuration/src/index.ts`: Defaults
  `appearance: { scheme: 'Base', motion: true }`, `cloneConfigValues`,
  `validateConfigValues` inkl. Scheme-Enum/Motion-Boolean/
  Unbekannt-Feld-Abweisung, eingefrorenes v1-Schema und
  `migrateConfigDocumentV1`.
- `packages/configuration/src/node.ts`: `ConfigStore.load()` übernimmt eine
  **gültige** Schema-v1-Datei explizit auf v2 (`source: 'migrated_v1'`):
  Sicherung nach `config.json.bak`, Erhalt von `general`,
  `modules.enabledIds`, `revision`, `updatedAt`, neue Darstellung `Base`/`an`,
  atomarer Write. Ungültige v1-Dateien werden als `corrupt` gemeldet und nicht
  verändert; fremde Versionen bleiben `unsupported_version`. Schlägt das
  Schreiben fehl, bleibt die v1-Datei unverändert (`storage_error`). Dies ist
  eine **interne Schema-Übernahme**, keine FHCC-4.2-Migration.
- Dokumentation: [CONFIGURATION.md](../../docs/architecture/CONFIGURATION.md)
  §1–§6 aktualisiert.

### 2.2 Theme- und Bewegungsmechanik in `apps/desktop`

- `src/state/ThemeProvider.tsx` (neu): einzige Lade-/Speicherstelle für die
  Oberfläche. Lädt bei Erreichbarkeit/Neustart (`instanceEpoch`) über
  `api.getConfig()`, prüft Schema-Version und Werte gegen das strikte Schema,
  spiegelt `data-fh-scheme` und `data-motion` auf `<html>`, beobachtet
  `prefers-reduced-motion`, speichert nur bestätigt mit `expectedRevision`
  und sperrt parallele Speichervorgänge. Kein `localStorage`.
- `src/components/ThemeControl.tsx` (neu): Auswahlfeld „Design“ mit den sieben
  Master-Labels (`Base`, `Cotton Candy`, `Forest`, `Galaxy`, `Orange`, `Sky`,
  `Sunrise`), Schalter „Animation an/aus“ mit `aria-pressed`; bei
  `prefers-reduced-motion: reduce` deaktiviert mit Titel
  „Systemeinstellung: reduzierte Bewegung“; ehrliche Anzeige von
  Nicht-Erreichbarkeit, Ladefehlern, Speicherfehlern und Revisionskonflikt
  mit „Aktuellen Stand neu laden“.
- `src/App.tsx`: `ThemeProvider` innerhalb `EngineProvider`; `ThemeControl` in
  der Kopfleiste.
- `src/pages/SettingsPage.tsx`: auf `useTheme()` umgestellt (kein eigener
  Config-Lade-/Speicherpfad mehr); Entwurf übernimmt die Darstellung aus dem
  bestätigten Stand; Anzeige von Design/Animation im gespeicherten Stand.
- Token-Einbindung: `@fhcc5/design-tokens` in `apps/desktop/package.json`,
  Vite-Alias (inkl. `tokens.css`), TS-Pfad, Import in `src/main.tsx`;
  `src/styles.css` vollständig auf Token-Variablen umgestellt (keine
  hartcodierten Farbwerte, keine neuen Farben, keine Master-Änderung);
  `index.html` `color-scheme` auf `dark`. Die Phase-03-Testoberfläche erhält
  damit die Theme-Farben; sie ist **keine** finale Komponenten-/Designumsetzung
  (P04-04 ff.).

### 2.3 Nachweiswerkzeuge

- `scripts/lib/theme-check-bridge.js`: lokale Prüf-Bridge (nur im Prüflauf,
  simuliert App-/Engine-Antworten im Speicher, keine Netzwerk-/Discord-Aktion).
- `scripts/check-theme-mechanism.mjs`: statische Prüfungen + Chrome-Headless-
  Prüfung der gebauten Oberfläche (`apps/desktop/dist`), Ausgabe
  [`theme-mechanik-checks.json`](theme-mechanik-checks.json) und 10 Screenshots
  (7 Themes, Einstellungen, Offline- und Ladeanzeige; F3-NK-02 ergänzte die
  letzten beiden; Anzahl mit F3-FOLLOW-03 korrigiert).
- `package.json`: Skript `theme:check`.

## 3. Testnachweise

### 3.1 Automatisierte Prüfungen (lokal, 19.12.2026)

| Prüfung | Ergebnis | Inhalt |
| --- | --- | --- |
| `npm run theme:check` | **13/13 bestanden** | 5 statische + 8 Browserprüfungen (Details §3.2, §8) |
| `npm run test:unit` (Vitest) | **91/91 bestanden**, 10 Dateien | inkl. 18 Tests `ThemeMechanik.test.tsx`, 17 Konfigurationstests, 9 Engine-Tests; Details §7/§8 |
| `npm test` (Node) | **27/27 bestanden** | u. a. Design-Token-Artefakte, Docs, Prototypen, Secret-Muster |
| `npm run test:process` | **5/5 bestanden** | Phase-03-Prozess-/IPC-Tests (unverändert) |
| `npm run typecheck` | grün | Pakete, Engine, Desktop-Frontend strict |
| `npm run build -w @fhcc5/desktop` | grün | Vite-Build mit Token-CSS, Schriften und gebündelter Oberfläche |
| `npm run lint` | 0 Fehler, 4 vorbestehende Warnungen | keine neue Warnung |
| `npm run check:syntax`, `check:json`, `check:docs`, `check:prototypes`, `check:secrets -- --no-gitleaks` | grün | 43 JS-Dateien, 54 JSON-Dateien, Doku-Links, Secret-Muster |
| Rust (`test:rust`) | unverändert, CI | keine Rust-Quelldatei geändert |

**Neue/angepasste Tests im Detail:**

- `ThemeMechanik.test.tsx` (10 Tests):
  1. Erststart: `Base`/`an`, alle 7 Schemes + Master-Labels, kein
     `localStorage`-Schreibzugriff.
  2. Wechsel aller sechs weiteren Schemes einzeln mit bestätigter Speicherung
     und CSS-Spiegelung (fortlaufende Revisionen 0–5).
  3. Neustart: Theme und Animation werden aus gespeicherter Konfiguration
     wiederhergestellt.
  4. Engine nicht erreichbar: Standarddesign, Steuerung deaktiviert, kein
     Laden/Speichern, Navigation bleibt nutzbar.
  5. Ungültige Konfigurationswerte (Scheme `Neon`): nicht übernommen,
     Standarddesign, Ladefehler mit „Neu laden“; danach gültiger Stand.
  6. Alte Schema-Version 1 wird nicht stillschweigend als Theme übernommen.
  7. Speicherfehler: kein falscher Wechsel, Fehlermeldung, gespeicherter
     Stand bleibt.
  8. Revisionskonflikt: Meldung, „Aktuellen Stand neu laden“ übernimmt den
     aktuellen Stand.
  9. `prefers-reduced-motion`: `data-motion=off`, Schalter deaktiviert mit
     Systemhinweis, kein Speichern; nach Aufhebung wieder `an`.
  10. Einstellungen + Kopfleiste: gemeinsame Konfiguration, kein
      widersprüchlicher Save, Entwurf bleibt erhalten, Theme bleibt beim
      Speichern erhalten (Revisionen 0→1→2).
- `packages/configuration/test/configuration.test.ts` (13 Tests): zusätzlich
  strikte Appearance-Validierung (7 Schemes, falsches Scheme, Motion-Typ,
  Zusatzfeld), v1→v2-Übernahme mit Backup/Werten/Revision und ohne erneute
  Übernahme, ungültige v1-Datei bleibt unverändert, Persistenz über neue
  `ConfigStore`-Instanz, Speicherfehler.
- `apps/engine/test/engine.test.ts` (9 Tests): zusätzlich ungültiges Scheme →
  `CONFIG_VALIDATION`, Persistenz von `Sky`/`aus` über **echten
  Engine-Neustart** mit derselben Konfigurationsdatei (Schema 2, Revision 1,
  übrige Werte erhalten).
- `contracts.test.ts`/`App.test.tsx`/`desktop.test.ts`: auf Schema v2 und
  Appearance angepasst.

### 3.2 Browserprüfung der gebauten Oberfläche (`theme:check`)

Methode: Chrome Headless/CDP, gebautes `apps/desktop/dist`, 1440 × 900,
lokale Prüf-Bridge anstelle der Rust-Brücke. Kein externer Host, keine
Browserfehler. Nachweis: [`theme-mechanik-checks.json`](theme-mechanik-checks.json).

| ID | Prüfung | Ergebnis |
| --- | --- | --- |
| THEME-STAT-01 | Design-Master unverändert (SHA-256) | bestanden |
| THEME-STAT-02 | Token-Paket eingebunden; keine hartcodierten Farben in `styles.css` | bestanden |
| THEME-STAT-03 | Token-Paket, Vertrag und App decken exakt 7 Schemes ab | bestanden |
| THEME-STAT-04 | Keine parallele Ablage; Einstellungen/Kopfleiste nutzen dieselbe Schicht | bestanden |
| THEME-STAT-05 | Bewegung über `data-motion` + `prefers-reduced-motion` | bestanden |
| THEME-BR-01 | 7 Schemes über Auswahlfeld; je Scheme 52 Variablen + `--fh-label-scrim` exakt = 364 + 7 Werte; 7 Optionen/Labels | bestanden |
| THEME-BR-02 | `.app-header`/`.panel` nutzen tatsächlich die Theme-Farbe; Schrift `DM` (Regular/Bold) geladen | bestanden |
| THEME-BR-03 | Bewegungsschalter aus/an: `data-motion`, `aria-pressed`, Speicherung über zentrale Konfiguration, fortlaufende Revision | bestanden |
| THEME-BR-04 | `prefers-reduced-motion`: Vorrang, Schalter deaktiviert mit Systemtitel, kein Speichern, danach wieder `an` | bestanden |
| THEME-BR-05 | Einstellungsseite zeigt denselben gespeicherten Stand (Design `Forest`, Animation `an`) | bestanden |
| THEME-BR-06 | Keine externen Netzwerkanfragen, keine Browserfehler | bestanden |
| THEME-BR-07 | 7 Theme-Screenshots + 1 Einstellungs-Screenshot + Offline- und Ladeanzeige (10) erzeugt | bestanden |
| THEME-BR-08 | Offline- und Ladeanzeige sichtbar; Designsteuerung und Speichern gesperrt | bestanden |

## 4. Screenshots

Galerie: [`reports/screenshots/theme-mechanik/index.html`](../screenshots/theme-mechanik/index.html),
Manifest mit SHA-256: [`manifest.json`](../screenshots/theme-mechanik/manifest.json).
Aufnahmen der gebauten Oberfläche mit lokaler Prüf-Bridge (synthetische Daten,
keine echte Engine-/Discord-Verbindung), 1440 × 900:

| Datei | Inhalt |
| --- | --- |
| [`base.png`](../screenshots/theme-mechanik/base.png) | Systemzustand, Theme Base |
| [`cotton-candy.png`](../screenshots/theme-mechanik/cotton-candy.png) | Systemzustand, Theme Cotton Candy |
| [`forest.png`](../screenshots/theme-mechanik/forest.png) | Systemzustand, Theme Forest |
| [`galaxy.png`](../screenshots/theme-mechanik/galaxy.png) | Systemzustand, Theme Galaxy |
| [`orange.png`](../screenshots/theme-mechanik/orange.png) | Systemzustand, Theme Orange |
| [`sky.png`](../screenshots/theme-mechanik/sky.png) | Systemzustand, Theme Sky |
| [`sunrise.png`](../screenshots/theme-mechanik/sunrise.png) | Systemzustand, Theme Sunrise |
| [`einstellungen-forest.png`](../screenshots/theme-mechanik/einstellungen-forest.png) | Einstellungsseite mit gespiegeltem Design/Animation (Forest, Schema 2, Revision 9) |
| [`offline.png`](../screenshots/theme-mechanik/offline.png) | Offline-Anzeige der Kopfleiste: zuletzt bestätigtes Design Forest, Hinweis „derzeit nicht überprüfbar“, Schalter/Auswahl deaktiviert (F3-AUD-04) |
| [`loading.png`](../screenshots/theme-mechanik/loading.png) | Ladeanzeige der Kopfleiste: „Konfiguration wird überprüft – Speichern gesperrt“, Schalter/Auswahl deaktiviert (F3-NK-02) |

Die Screenshots zeigen die Theme-Spiegelung der Phase-03-Testoberfläche mit
Token-Farben; sie sind **keine** Abnahme der späteren Komponenten, des
StarryNight-Himmels (P04-05) oder der Kontrastwerte an App-Positionen.

## 5. Verbindliche offene Punkte und Risiken

| Punkt | Status / Risiko | Umgang |
| --- | --- | --- |
| VIS-02/ACC-07 an App-Positionen | **verpflichtend offen**; P04-03 prüft Token-Gleichheit/Spiegelung, **keine** Kontrastabnahme der Phase-03-Testoberfläche | Messung an allen gerenderten Positionen ab P04-04 ff./P04-11; keine Abnahme vorgetäuscht |
| VIS-01..VIS-08 Komponenten-/App-Ebene | offen; Pixelvergleich gegen Master nicht durchgeführt | P04-04 ff./P04-11 mit deterministischem Testmodus |
| StarryNight-Animation | nicht Teil von P04-03; `data-motion` steuert derzeit nur generische CSS-Pausenregeln, kein Himmel/Canvas | P04-05 mit Leistungsbudget; `prefers-reduced-motion`-Mechanik ist vorbereitet |
| Phase-03-Testoberfläche | Mit Token-Farben versehen, um Theme-Wechsel sichtbar/echt zu prüfen; Gestaltung ist nicht die finale Master-Umsetzung | Komponenten und Ansichten folgen P04-04 ff. gemäß Freigabe |
| Schema v1→v2 | Einmalige automatische Übernahme beim Laden mit Backup; schlägt der Write fehl, bleibt v1 unverändert und die Engine meldet `storage_error` | Tests decken gültige/ungültige v1, Backup, Wiederholung und Schreibfehler ab; keine FHCC-4.2-Migration |
| Browser-Nachweis | nutzt die gebaute Oberfläche mit lokaler Prüf-Bridge, nicht die echte Tauri-/WebView2-App | Rust-/Prozess-Tests und CI bleiben eigenständiger Nachweis; praktische Windows-Prüfung bleibt T-01/T-02 bzw. späterer App-Prüfung vorbehalten |
| Parallelität | Ein laufender Speichervorgang sperrt weitere; Konflikt wird ehrlich gemeldet | Vitest-Test gemeinsame Schicht; keine automatische Wiederholung |
| Tray-/DPI-Prüfungen T-01/T-02 | unverändert offen | nicht Teil von P04-03 |
| Berechtigungen/System | keine System-/Produktivänderung | nur isolierte Testdaten und lokale Prüfung |

## 6. GitHub- und CI-Nachweise

- **Implementierungs-Commit:** `979ec05ef5a06eed5fe9a74f72354616edd330ea`
  (Branch `feat/phase-04-p04-03-theme-mechanik`)
- **Pull Request:** [#18 – P04-03 Theme-Mechanik (zentrale Konfiguration Schema v2)](https://github.com/fallenangelsys/FHCC-5.0/pull/18)
- **CI auf dem PR-Head `979ec05`:** Workflow-Run
  [50526659794](https://github.com/fallenangelsys/FHCC-5.0/actions/runs/50526659794)
  – **3/3 erfolgreich** (Secret-Scan, Syntax/JSON/Lint/Doku/Node-Tests inkl.
  Typecheck/Vitest/Prozess-/SQLite-Tests, Tauri-Desktop Rust-Tests und
  Release-Build).
- **Merge auf `main`:** Merge-Commit
  `d0d9ae9910b04d0ff41013f1b59ea9a00f7168a9` (PR #18).
- **CI auf `main` (`d0d9ae9`):** Workflow-Run
  [50527608074](https://github.com/fallenangelsys/FHCC-5.0/actions/runs/50527608074)
  – **3/3 erfolgreich** (gleiche drei Jobs, `completed/success`).
- **Lokale Nachweise:** `theme:check` 12/12, Vitest 79/79, Node 27/27,
  Prozess 5/5, Typprüfung, Vite-Build, Lint 0 Fehler, Syntax/JSON/Doku/
  Prototypen/Secret-Scan grün (Details §3).
- Die GitHub-/CI-Referenzen wurden anschließend über einen separaten
  Nachweis-Commit/PR ergänzt; Inhalt und Nachweise von P04-03 bleiben
  unverändert.
- **Status:** P04-03 vorgelegt; Nachbesserungen F3-AUD-01..04 umgesetzt (§7); **unabhängige Nachkontrolle und F3-Abnahme ausstehend; P04-04+ gesperrt**.

## 7. Nachbesserungen nach unabhängiger Kontrolle (F3-AUD-01..04)

Die unabhängige Kontrolle von P04-03 auf Stand `8152b86` hat PR #18/#19,
CI-Läufe, unveränderten Design-Master und Implementierungsumfang bestätigt,
**F3 jedoch vorläufig nicht freigegeben** und ausschließlich die folgenden
Nachbesserungen innerhalb P04-03 autorisiert. Sie sind umgesetzt; eine
unabhängige Nachkontrolle und F3-Freigabe stehen aus.

### 7.1 F3-AUD-01 – Sichere Backup-Wiederherstellung

- `packages/configuration/src/node.ts`: Lesende Prüfung (`inspectFile`) und
  schreibende Schritte sind getrennt. `inspectFile` verändert keine Datei;
  eine gültige Schema-v1-Datei wird nur im Speicher auf v2 übernommen und als
  `legacyV1` markiert. `load()` schreibt die Übernahme erst danach atomar
  (`commitMigration`), `recoverFromBackup()` prüft die Sicherung rein lesend
  und schreibt erst dann atomar in die Hauptdatei.
- Eine Sicherung (`.bak`) wird ausschließlich aus lesend als gültig geprüftem
  Rohinhalt atomar geschrieben; eine beschädigte Hauptdatei ersetzt nie ein
  gültiges Backup. Eine gültige Schema-v1-Sicherung wird beim Wiederherstellen
  im Speicher auf v2 übernommen und in die Hauptdatei geschrieben; die
  Sicherung selbst bleibt byte-identisch erhalten. Schreibfehler lassen
  Hauptdatei und Sicherung unverändert und melden `storage_error`.
- **Regressionstests** (`configuration.test.ts`, 4 neue): beschädigte
  Hauptdatei + gültiges v1-Backup (Laden/Speichern ändern das Backup nicht,
  Wiederherstellung erzeugt v2 mit erhaltenen Werten/Revision, Backup bleibt
  byte-identisch, erneutes Laden `source: file`); fehlende Hauptdatei +
  gültiges v1-Backup; Schreibfehler bei der Wiederherstellung (Hauptpfad ist
  Verzeichnis, Backup unverändert, keine Temp-Reste); Schreibfehler bei der
  v1-Übernahme (Sicherungspfad ist Verzeichnis, v1-Hauptdatei unverändert).

### 7.2 F3-AUD-02 – Revisionssichere Einstellungsentwürfe

- `apps/desktop/src/pages/SettingsPage.tsx`: Der Entwurf enthält nun seine
  tatsächliche Ausgangsrevision (`baseRevision`) und Ausgangswerte
  (`baseValues`). Bei einer neuen bestätigten Konfiguration werden Felder
  einzeln abgeglichen: unveränderte Felder übernehmen den neuen bestätigten
  Wert; eigene Änderungen bleiben erhalten, solange der Server dasselbe Feld
  nicht ebenfalls geändert hat; ändern beide Seiten dasselbe Feld, wird ein
  Konflikt markiert und das Speichern gesperrt (Meldung, „Entwurf verwerfen“
  oder „Neu laden“). Die Darstellung wird weiterhin aus der zentralen
  Konfiguration gespiegelt.
- `apps/desktop/src/state/ThemeProvider.tsx`: `saveValues(values,
  expectedRevision)` speichert ausschließlich mit der übergebenen
  Ausgangsrevision; eine abweichende Revision wird mit `CONFIG_CONFLICT`
  abgewiesen. Das Zusammenspiel Theme-Wechsel in der Kopfleiste + offener
  Entwurf bleibt erhalten (Entwurfsbasis wird auf die neue Revision gesetzt,
  Nutzeränderungen bleiben, gemeinsame Speicherung mit fortlaufender Revision).
- **Regressionstests** (`ThemeMechanik.test.tsx`, 2 neue): zwischenzeitlich
  geänderte allgemeine Einstellungen (Sprache) werden feldbezogen übernommen,
  während die eigene Tray-Änderung erhalten bleibt und mit erwarteter Revision
  1 bestätigt gespeichert wird; zwischenzeitlich geänderte Modul-Metadaten
  mit eigener Moduländerung erzeugen einen ausdrücklichen Konflikt, sperren
  den Speichern-Knopf, senden keinen Request und lassen sich durch „Entwurf
  verwerfen“ auflösen. Der bestehende Test zu Theme-Wechsel + offenem Entwurf
  bleibt unverändert grün.

### 7.3 F3-AUD-03 – Asynchrone Zustandskonsistenz

- `apps/desktop/src/state/ThemeProvider.tsx`: Generationszähler
  (`operationGen`) und Engine-Instanz (`epochRef`) schützen Lade- und
  Speichervorgänge. Jede Neuvalidierung, jeder Verbindungswechsel und jeder
  Instanzwechsel erhöht die Generation; Antworten älterer Generationen sowie
  Speicherantworten überholter Instanzen/Verbindungen werden verworfen und
  überschreiben keinen neueren Zustand. Jede (Neu-)Validierung setzt den
  Status auf `loading`; Speichern ist nur bei bestätigtem Status `ready` und
  erreichbarer Engine möglich und damit während ungeklärter Neuvalidierung
  gesperrt.
- **Regressionstests** (`ThemeMechanik.test.tsx`, 2 neue): gezielt verzögerte
  Speicherantwort einer alten Engine-Instanz nach Neustart überschreibt den
  neueren Stand (`Forest`) nicht; Speichern ist während einer offenen
  Neuvalidierung gesperrt, eine verspätete Ladeantwort einer überholten
  Instanz überschreibt den neueren Stand (`Galaxy`) nicht. Verbindungsabbruch
  und Neustart sind im Offline-/Neustarttest (§7.4) und im bestehenden
  Engine-Neustarttest (`engine.test.ts`) abgedeckt.

### 7.4 F3-AUD-04 – Ehrliche Offline-Anzeige

- Verhalten: Nach zuvor erfolgreich geladener Konfiguration bleibt das zuletzt
  bestätigte Design innerhalb der laufenden App-Sitzung sichtbar und wird in
  der Kopfleiste ausdrücklich als „Zuletzt bestätigtes Design – derzeit nicht
  überprüfbar (Konfiguration nicht erreichbar). Speichern gesperrt.“
  gekennzeichnet. Speichern ist gesperrt. Beim Erststart ohne erreichbare
  Konfiguration gilt `Base`/`an` als Rückfalllösung. Eine Wiederverbindung/
  ein Neustart lädt die Konfiguration neu. Keine zusätzliche persistente
  Theme-Ablage.
- Dokumentiert in [CONFIGURATION.md](../../docs/architecture/CONFIGURATION.md)
  §4a; `ThemeControl.tsx` zeigt die Offline- und Ladehinweise.
- **Regressionstest** (`ThemeMechanik.test.tsx`, 1 neuer): nach erfolgreichem
  Laden (`Sky`/`aus`) folgt Engine-Ausfall; Design und Animation bleiben
  sichtbar, Hinweis „nicht überprüfbar“ erscheint, Steuerung/Speichern sind
  gesperrt, kein Save-Aufruf; Wiederverbindung mit neuer Instanz lädt
  `Forest`/`an` und hebt den Hinweis auf. Der bestehende Erststart-Test
  (Engine nicht erreichbar → `Base`/`an`, deaktiviert) bleibt unverändert.

### 7.5 Prüfungen und Abgrenzung der Nachbesserung

- `npm run test:unit` (Vitest): **88/88 bestanden** (10 Dateien) im Stand
  F3-AUD-01..04, davon `ThemeMechanik.test.tsx` 15/15,
  `configuration.test.ts` 17/17, `engine.test.ts` 9/9; nach F3-NK-01/02
  **91/91** (§8).
- `npm run theme:check`: **12/12 bestanden** im Stand F3-AUD-01..04; nach
  F3-NK-01/02 **13/13** (§8; Nachweise
  [`theme-mechanik-checks.json`](theme-mechanik-checks.json) und Screenshots
  aktualisiert).
- `npm test` (Node): **27/27 bestanden**; `npm run test:process`: **5/5
  bestanden**; `npm run typecheck`: grün; `npm run build -w @fhcc5/desktop`:
  grün; `npm run lint`: **0 Fehler, 4 vorbestehende Warnungen**;
  `check:syntax`, `check:json`, `check:docs`, `check:prototypes`,
  `check:secrets -- --no-gitleaks`: grün. Vitest wurde dreimal wiederholt:
  **88/88** je Lauf.
- Unverändert: Design-Master (SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes), Farben/Schriften/Animationen/Token-Werte, keine produktiven
  Daten, keine Discord-Verbindung, keine Systemänderung, keine
  FHCC-4.2-Migration/Datenbankoptimierung, kein P04-04+.
- **Weiter verpflichtend offen:** VIS-02/ACC-07 an App-Positionen,
  VIS-01..VIS-08 auf Komponenten-/App-Ebene, StarryNight-Animation (P04-05),
  T-01/T-02; keine vorzeitige Abnahme.
- **GitHub/CI der Nachbesserung:** PR #20, Merge `8809eb5`, CI auf PR und
  `main` erfolgreich (§7.6).

### 7.6 Nachweise der Nachbesserung (GitHub/CI)

- **Implementierungs-Commit:** `40b7a21ed0b77eba89b379d7f23a911544ea3616`
  (Branch `fix/phase-04-p04-03-f3-aud`)
- **Pull Request:** [#20 – F3-AUD-01..04 Nachbesserungen P04-03 Theme-Mechanik](https://github.com/fallenangelsys/FHCC-5.0/pull/20)
- **CI auf dem PR-Head `40b7a21`:** Workflow-Run
  [50532702306](https://github.com/fallenangelsys/FHCC-5.0/actions/runs/50532702306)
  – **success** (3/3 Jobs: Secret-Scan, Node/Syntax/JSON/Lint/Doku/Node-Tests
  inkl. Typecheck/Vitest/Prozess-/SQLite-Tests, Tauri-Desktop Rust-Tests und
  Release-Build).
- **Merge auf `main`:** Merge-Commit
  `8809eb5e5b39f995229079650caa38ac9353f844` (PR #20).
- **CI auf `main` (`8809eb5`):** Workflow-Run
  [50533326843](https://github.com/fallenangelsys/FHCC-5.0/actions/runs/50533326843)
  – **success** (3/3 Jobs, `completed/success`).
- **Design-Master unverändert:** SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes.
- Die GitHub-/CI-Referenzen wurden anschließend über einen separaten
  Nachweis-Commit/PR (Branch `docs/p04-03-f3-aud-nachweis`) ergänzt; Inhalt
  und Nachweise der Nachbesserung bleiben unverändert.
- **Status:** Nachbesserungen F3-AUD-01..04 vorgelegt; **unabhängige
  Nachkontrolle und F3-Abnahme ausstehend; P04-04+ gesperrt**.

## 8. Nachkontrollen nach unabhängiger Kontrolle (F3-NK-01/02)

Die unabhängige statische Nachkontrolle von Stand `3f45caa` hat die Merges von
PR #20 und #21, alle zwölf erfolgreichen CI-Jobs der vier referenzierten Läufe
sowie den unveränderten Design-Master bestätigt. **F3 bleibt vorläufig nicht
freigegeben.** Autorisiert wurden ausschließlich die folgenden Nachkontrollen
und erforderlichen Korrekturen innerhalb P04-03. Sie sind umgesetzt; eine
unabhängige Nachkontrolle und F3-Freigabe stehen aus.

### 8.1 F3-NK-01 – Inhaltsabgleich bei identischer Revisionsnummer

- `apps/desktop/src/pages/SettingsPage.tsx`: `rebaseDraft` bricht nicht mehr
  allein bei gleicher Revisionsnummer ab, sondern nur, wenn zusätzlich der
  bestätigte Inhalt (`confirmed.values`) mit den Ausgangswerten des Entwurfs
  (`draft.baseValues`) übereinstimmt. Trägt dieselbe Revisionsnummer nach
  Engine-Neustart, Wiederherstellung oder Neuerzeugung einen abweichenden
  bestätigten Inhalt, wird dieser feldbezogen wie eine neue Bestätigung
  abgeglichen: unveränderte Entwurfsfelder übernehmen den neuen bestätigten
  Wert, eigene Änderungen bleiben erhalten, beidseitige Änderung desselben
  Felds erzeugt einen Konflikt. Alte Entwürfe können geänderte Werte nicht
  mehr überschreiben.
- Zusätzliche Absicherung: `staleBase` erkennt auch bei gleicher Revision eine
  abweichende Entwurfsbasis; `save()` lehnt ab, solange `baseValues` nicht dem
  bestätigten Stand entsprechen, und sendet weiterhin `baseRevision` als
  `expectedRevision`.
- **Regressionstests** (`ThemeMechanik.test.tsx`, 2 neue): (1) gleiche
  Revision 0, Server ändert Tray auf `aus`, Nutzer ändert Sprache auf `en` →
  Neustart mit neuer Instanz, Tray wird übernommen, Sprache bleibt, Speichern
  mit `expectedRevision 0` schreibt `en`/`aus` (alte Werte überschreiben die
  Serveränderung nicht); (2) gleiche Revision 0, Nutzer und Server ändern
  dasselbe Feld (Tray) → Konfliktmeldung, Speichern-Knopf deaktiviert, kein
  Request, eigene Änderung bleibt sichtbar, bestätigter Stand wird gespiegelt.

### 8.2 F3-NK-02 – Konsequente Speichersperre während Neuvalidierung

- `apps/desktop/src/state/ThemeProvider.tsx`: `reloadConfig` erhöht die
  Generation sofort und setzt Status/Ref synchron auf `loading`; der effektive
  Status berücksichtigt zusätzlich die bestätigte Engine-Instanz
  (`validatedEpoch`), sodass ein Instanzwechsel das Speichern bereits im selben
  Render sperrt. `saveValues` lehnt außerhalb von `ready` bzw. bei nicht
  bestätigter Instanz ab und verwirft Antworten, wenn währenddessen eine
  Neuvalidierung begann.
- `apps/desktop/src/components/ThemeControl.tsx`: Design-Auswahl und
  Bewegungsschalter sind nur bei `configStatus === 'ready'` bedienbar; bei
  `loading` erscheint „Konfiguration wird überprüft – Speichern gesperrt.“
- `apps/desktop/src/pages/SettingsPage.tsx`: „Konfiguration speichern“ ist
  außerhalb von `ready` deaktiviert (zusätzlich `saving`/`conflict`/`staleBase`),
  der Status zeigt „Neuvalidierung läuft – Speichern gesperrt“, und `save()`
  lehnt einen Speicherversuch während `loading` ab.
- **Regressionstest** (`ThemeMechanik.test.tsx`, 1 neuer): offener Entwurf in
  den Einstellungen, Engine-Neustart mit verzögerter `getConfig`-Antwort →
  Speichern-Knopf deaktiviert, Ladehinweise in Einstellungen und Kopfleiste
  sichtbar, Design-/Animationssteuerung deaktiviert, `submit`/Klick lösen
  keinen Speicherrequest aus; nach bestätigtem Abschluss ist der unveränderte
  Entwurf wieder speicherbar. Der bestehende F3-AUD-03-Test prüft zusätzlich
  die Kopfleiste.

### 8.3 Präzisierung der Backup-Dokumentation

- [CONFIGURATION.md](../../docs/architecture/CONFIGURATION.md) §3 und §6
  präzisieren den Fehlerfall **nach erfolgreichem Backup-Schreiben, aber vor
  erfolgreichem Schreiben der Hauptdatei**: Das Backup enthält bereits den
  zuvor gültigen Rohinhalt (byte-identisch); die Hauptdatei bleibt wegen des
  atomaren Schreibens (Temp-Datei + `fsync` + `rename`) unverändert auf ihrem
  alten, ebenfalls gültigen Stand. Es geht kein Stand verloren; `load()`/
  `save()` melden `storage_error`, ein nächster Ladevorgang kann die Übernahme
  wiederholen, und das Backup enthält weiterhin ausschließlich gültigen Inhalt.
  Die tatsächlichen Garantien folgen aus `atomicWriteRaw` (Temp-Datei im selben
  Verzeichnis, `fsync`, `rename`, Temp-Bereinigung bei Fehler) und sind durch
  die bestehenden Schreibfehler-Tests (Backup-Pfad blockiert, Hauptpfad
  blockiert, keine Temp-Reste) gedeckt; eine Fehlerinjektion genau zwischen
  Backup- und Hauptschreiben ist mit dem Dateisystem-API nicht deterministisch
  möglich und wird deshalb nicht als eigener Test beansprucht.
- **Grenzen der Backup-Garantie (F3-FOLLOW-03, 20.12.2026 nachgetragen):**
  [CONFIGURATION.md](../../docs/architecture/CONFIGURATION.md) §3 nennt die
  Grenzen ausdrücklich: genau eine Sicherungsdatei `config.json.bak` ohne
  Versionierung/Aufbewahrung älterer Stände; Atomik setzt die Rename-Semantik
  des Dateisystems voraus; kein Schutz gegen Hardware-/Medienfehler, Viren,
  externe Dateimanipulation oder Stromausfall während eines Schreibcaches; die
  Zwischenfehler-Injektion zwischen Backup- und Hauptschreiben ist nicht
  deterministisch getestet und bleibt als **F3-FOLLOW-02** offen.

### 8.4 Visuelle Sichtprüfung Offline- und Ladeanzeige

- `scripts/check-theme-mechanism.mjs` und `scripts/lib/theme-check-bridge.js`
  erzeugen und prüfen zwei weitere Aufnahmen der gebauten Oberfläche mit
  lokaler Prüf-Bridge: `offline.png` und `loading.png` (1440 × 900, Theme
  Forest, Kopfleiste). Neuer Browser-Check **THEME-BR-08** prüft zusätzlich
  programmatisch Hinweistext und deaktivierte Steuerung; Screenshot-Check
  **THEME-BR-07** umfasst nun 10 Aufnahmen.
- **Sichtprüfung durchgeführt:** Beide Aufnahmen wurden gesichtet.
  `offline.png` zeigt unverändert das gespeicherte Design Forest, den Hinweis
  „Zuletzt bestätigtes Design – derzeit nicht überprüfbar (Konfiguration nicht
  erreichbar). Speichern gesperrt.“ sowie ausgegraute Design-Auswahl und
  Animationsschalter („Animation an“). `loading.png` zeigt das weiterhin
  sichtbare Forest mit „Konfiguration wird überprüft – Speichern gesperrt.“; Schalter und Auswahl sind ebenfalls deaktiviert. Keine Überlappung oder
  abgeschnittenen Texte in der Kopfleiste erkennbar.
- Galerie/Manifest unter [`reports/screenshots/theme-mechanik/`](../screenshots/theme-mechanik/index.html)
  wurden neu erzeugt.

### 8.5 Wiederholte vollständige Prüfungen (lokal, 19.12.2026)

| Prüfung | Ergebnis |
| --- | --- |
| `npm run test:unit` (Vitest) | **91/91 bestanden**, 10 Dateien (ThemeMechanik 18/18, Konfiguration 17/17, Engine 9/9) |
| `npm test` (Node) | **27/27 bestanden** |
| `npm run test:process` | **5/5 bestanden** |
| `npm run theme:check` | **13/13 bestanden** (5 statische + 8 Browserprüfungen, 10 Screenshots) |
| `npm run typecheck` | grün |
| `npm run build -w @fhcc5/desktop` | grün |
| `npm run lint` | 0 Fehler, 4 vorbestehende Warnungen |
| `check:syntax`, `check:json`, `check:docs`, `check:prototypes`, `check:secrets -- --no-gitleaks` | grün (43 JS-, 54 JSON-Dateien, 59 Markdown-Dateien/534 relative Links, Secret-Scan sauber; Linkzahl mit F3-FOLLOW-03 auf den tatsächlichen Wert des damaligen Laufs korrigiert) |
| Design-Master | unverändert, SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`, 348.905 Bytes |

- Unverändert: Farben/Schriften/Animationen/Token-Werte, keine produktiven
  Daten, keine Discord-Verbindung, keine Systemänderung, keine
  FHCC-4.2-Migration/Datenbankoptimierung, kein P04-04+.
- **Weiter verpflichtend offen:** VIS-02/ACC-07 an App-Positionen,
  VIS-01..VIS-08 auf Komponenten-/App-Ebene, StarryNight-Animation (P04-05),
  T-01/T-02, echte Tauri-/WebView2-App-Prüfung; keine vorzeitige Abnahme.

### 8.6 Nachweise der Nachkontrollen (GitHub/CI)

- **Implementierungs-Commit:** `cce1444796a447d29d277a3dc8f2e8e70320757b`
  (Branch `fix/phase-04-p04-03-f3-nk`)
- **Pull Request:** [#22 – P04-03: Nachkontrollen F3-NK-01/02 (Speichersperre, Inhaltsabgleich, Backup-Doku, Sichtprüfung)](https://github.com/fallenangelsys/FHCC-5.0/pull/22)
- **CI auf dem Commit `cce1444`:**
  [Push-Run 50540838144](https://github.com/fallenangelsys/FHCC-5.0/actions/runs/50540838144)
  und [PR-Run 50540851682](https://github.com/fallenangelsys/FHCC-5.0/actions/runs/50540851682)
  – jeweils **success** (3/3 Jobs: Secret-Scan, Syntax/JSON/Lint/Doku/Node-Tests
  inkl. Typecheck/Vitest/Prozess-/SQLite-Tests, Tauri-Desktop Rust-Tests und
  Release-Build).
- **Merge auf `main`:** Merge-Commit
  `098ff7947b65a1f16083f5c706dd3f30ec6765c3` (PR #22).
- **CI auf `main` (`098ff79`):** Workflow-Run
  [50541821090](https://github.com/fallenangelsys/FHCC-5.0/actions/runs/50541821090)
  – **success** (3/3 Jobs, `completed/success`).
- **Design-Master unverändert:** SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes.
- Die GitHub-/CI-Referenzen wurden anschließend über einen separaten
  Nachweis-Commit/PR ergänzt; Inhalt und Nachweise der Nachkontrollen bleiben
  unverändert.
- **Status:** Nachkontrollen F3-NK-01/02 vorgelegt; **unabhängige Nachkontrolle
  und F3-Abnahme ausstehend; P04-04+ gesperrt**.
