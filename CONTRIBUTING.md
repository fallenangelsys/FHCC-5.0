# Contributing – FHCC 5.0

Dieses Repository befindet sich am Ende von **Phase 01–02**. Phase 03 beginnt
erst nach der Technologieentscheidung des Owners. Bis dahin sind Änderungen nur
für Dokumentation, Prüfungen, Werkzeuge und die drei Vergleichsprototypen
vorgesehen.

## 1. Branch-Modell

| Branch | Zweck |
| --- | --- |
| `main` | freigegebener Entwicklungsstand; nur geprüfte, abgestimmte Änderungen |
| `develop` | laufender Integrationsstand |
| `feature/<thema>` | neue Funktionen |
| `fix/<thema>` | Fehlerkorrekturen |
| `research/<thema>` | Technologievergleiche, Recherche, Prototypen |
| `release/<version>` | Veröffentlichungsvorbereitung |

Beispiele aus diesem Stand: `research/project-phoenix`,
`feature/prototype-parity`, `release/phase-01-02`.

## 2. Commit-Nachrichten

Format: `<typ>: <kurze Beschreibung>`

Erlaubte Typen: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `perf:`,
`security:`, `build:`, `chore:`, `research:`.

Beispiele:

```
docs: Funktionsmatrix für 33 Module und Querschnittsbereiche ergänzen
research: Project-Phoenix-Quellen mit Abrufdatum dokumentieren
test: Parität der gemeinsamen Prototypdaten prüfen
security: Secret-Scan für Historie und gestagte Änderungen ergänzen
```

Keine Geheimnisse, keine produktiven Daten und keine unnötigen privaten
Systeminformationen in Commit-Nachrichten oder Diffs.

## 3. Vor dem Commit

```bash
npm ci
node scripts/install-hooks.mjs   # einmalig: aktiviert .githooks
npm run verify
```

Der Pre-Commit-Hook führt den Secret-Scan über die gestagten Änderungen aus.
Der Pre-Push-Hook führt den vollständigen Scan über Arbeitsbaum und Historie
aus. Ein Treffer blockiert. Hooks dürfen nicht umgangen werden.

## 4. Pull Requests

- Klein halten und auf ein Thema begrenzen.
- Beschreiben: Was, Warum, Wie geprüft, Was nicht geprüft.
- Ergebnisklasse je Aussage angeben (implementiert und praktisch geprüft,
  implementiert aber ungeprüft, teilweise, nicht implementiert, technisch nicht
  unterstützt, unbekannt).
- Keine Screenshots mit echten Daten, keine Logs mit Tokens.
- Die CI muss grün sein (Syntax, Lint, Tests, Secret-Scan, Doku, Builds).

## 5. Prototypen ändern

- Zuerst `prototypes/shared/SPEC.md` und `prototypes/shared/data.json` lesen.
- Daten nur über `node scripts/generate-shared-data.mjs` ändern; danach alle
  drei Prototypen neu bauen und `node scripts/verify-prototypes.mjs` ausführen.
- Keine produktiven Daten, keine Discord-Verbindungen, keine Telemetrie.
- Build-Ausgaben bleiben lokal. Keine Installer oder Archive committen.
- Nicht umsetzbare Funktionen als Einschränkung dokumentieren, nicht als
  bestanden darstellen.

## 6. Dokumentation

- Deutsch, klare Aussagen, keine erfundenen Zahlen.
- Messwerte nur aus `reports/benchmarks.json` oder mit Quellenangabe.
- Quellen mit URL und Abrufdatum in `research/SOURCES.md`.
- Offene Punkte in `docs/FHCC-5.0-OFFENE-PUNKTE.md` nachführen.

## 7. Nicht zulässig

- Änderungen am bestehenden FHCC-4.2-Projekt oder an der installierten App.
- Start/Stopp produktiver Dienste oder eine zweite Bot-Instanz.
- Systemweite Installationen oder Systemänderungen ohne Owner-Freigabe.
- Löschen fremder Dateien, Backups oder unbekannter Ordner.
- Abschwächen, Überspringen oder Löschen von Tests.
- Veröffentlichen von Zugangsdaten, produktiven Daten oder privaten
  Systeminformationen.
