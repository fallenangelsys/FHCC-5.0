# FHCC 5.0 – Prüfbericht P04-03 Theme-Mechanik

Stand: 19.12.2026 · Phase 04 · **P04-03 umgesetzt und zur unabhängigen
Kontrolle vorgelegt** · **F3-Abnahme ausstehend** · **P04-04 ff. gesperrt**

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
  [`theme-mechanik-checks.json`](theme-mechanik-checks.json) und 8 Screenshots.
- `package.json`: Skript `theme:check`.

## 3. Testnachweise

### 3.1 Automatisierte Prüfungen (lokal, 19.12.2026)

| Prüfung | Ergebnis | Inhalt |
| --- | --- | --- |
| `npm run theme:check` | **12/12 bestanden** | 5 statische + 7 Browserprüfungen (Details §3.2) |
| `npm run test:unit` (Vitest) | **79/79 bestanden**, 10 Dateien | inkl. 10 neue Tests `ThemeMechanik.test.tsx`, 13 Konfigurationstests, 9 Engine-Tests |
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
| THEME-BR-07 | 7 Theme-Screenshots + 1 Einstellungs-Screenshot erzeugt | bestanden |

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
- **Status:** P04-03 vorgelegt; **F3-Abnahme ausstehend; P04-04+ gesperrt**.
