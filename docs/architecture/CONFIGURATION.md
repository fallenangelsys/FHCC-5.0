# FHCC 5.0 – Konfigurationsarchitektur

Stand: Phase 03, Schema-Version **1**. Quellen:
`packages/contracts/src/api.ts` (`ConfigValuesSchema`,
`ConfigDocumentSchema`), `packages/configuration/src/{index,node}.ts`,
`apps/desktop/src/pages/SettingsPage.tsx`.

## 1. Modell

```json
{
  "schemaVersion": 1,
  "revision": 3,
  "updatedAt": "2026-12-18T22:15:00.000Z",
  "values": {
    "general": {
      "language": "de",
      "minimizeToTray": true,
      "startEngineWithUi": false
    },
    "modules": {
      "enabledIds": []
    }
  }
}
```

| Feld | Typ | Regeln |
| --- | --- | --- |
| `schemaVersion` | `1` (Literal) | Nur Version 1 wird akzeptiert; andere Versionen werden als `CONFIG_UNSUPPORTED_VERSION` gemeldet und **nicht** überschrieben |
| `revision` | Ganzzahl ≥ 0 | Wird bei jedem erfolgreichen Speichern um 1 erhöht; Basis für optimistische Nebenläufigkeit |
| `updatedAt` | ISO-8601-Zeitstempel | Vom Server gesetzt |
| `values.general.language` | `"de"` \| `"en"` | Gespeichertes Metadatum; die Testoberfläche bleibt deutsch |
| `values.general.minimizeToTray` | Boolean | Dokumentiert die Absicht; das tatsächliche Schließen-Verhalten ist in Phase 03 fest „in den Tray ausblenden“ |
| `values.general.startEngineWithUi` | `false` (Literal) | Absichtlich fixiert: Die Oberfläche darf die Engine nie automatisch starten |
| `values.modules.enabledIds` | Liste eindeutiger Modul-IDs | Jede ID muss in der 33er-Registry existieren; keine Duplikate; wirkungslos in Phase 03 (nur Entwurfs-/Speichermuster) |

Unbekannte Felder werden durch die Zod-Schemas (`.strict()`) abgewiesen –
eine stillschweigende Übernahme oder ein stilles Verwerfen findet nicht statt.
Standardwerte (`DEFAULT_CONFIG_VALUES`): `language: "de"`,
`minimizeToTray: true`, `startEngineWithUi: false`, `enabledIds: []`.
`createDefaultConfig()` erzeugt Revision 0 mit `updatedAt = jetzt`.

## 2. Validierung

Zweistufig, identische Regeln in Frontend und Engine:

1. **Schemaprüfung** (`ConfigValuesSchema.safeParse`): Datentypen, Literale,
   Listenlänge, unbekannte Felder.
2. **Fachliche Prüfung** (`validateConfigValues`): Modul-IDs gegen die
   Registry, Duplikaterkennung; Fehler werden als `{path, message}` gemeldet
   (z. B. `modules.enabledIds.0: Unbekannte Modul-ID: foo`).

Fehlerergebnisse: `CONFIG_VALIDATION` (HTTP 400) mit `details.issues`,
`CONFIG_CONFLICT` (409) mit `details.currentRevision`, `CONFIG_CORRUPT` (409),
`CONFIG_UNSUPPORTED_VERSION` (409), `CONFIG_STORAGE_FAILED` (500). `ConfigStore.load()` unterscheidet `ok`
(`source: file | default_created`), `corrupt`, `unsupported_version`,
`storage_error`. Beschädigte/unbekannte Dateien werden **nie** durch
Standardwerte ersetzt oder überschrieben; die Oberfläche zeigt einen
deutlichen Fehlerzustand und erlaubt kein Speichern auf Basis eines
beschädigten Stands.

## 3. Speicherung und Atomik

`ConfigStore` (`packages/configuration/src/node.ts`):

- Datei: `<data-dir>/config.json`, Sicherung `<data-dir>/config.json.bak`.
- **Fehlt** `config.json`, wird einmalig die Standardkonfiguration (Revision
  0) atomar angelegt.
- **Lesen:** JSON parsen, Basisschema prüfen, Version prüfen, Werte
  validieren. Reihenfolge stellt sicher, dass eine fremde Schema-Version als
  `unsupported_version` (nicht als „corrupt“) erkannt wird.
- **Atomarer Schreibvorgang** (`atomicWriteJson`): temporäre Datei im selben
  Verzeichnis (`openSync(..., 'wx', 0o600)`), vollständiges Schreiben,
  `fsyncSync`, `closeSync`, `renameSync` auf die Zieldatei. Bei jedem Fehler
  wird die Temp-Datei entfernt; die alte Datei bleibt unverändert. Ein
  Absturz mittendrin hinterlässt höchstens eine Temp-Datei, nie eine halb
  geschriebene `config.json`.
- **Sicherung:** Vor jedem Überschreiben wird der bisherige Stand nach
  `config.json.bak` kopiert. `recoverFromBackup()` liest und validiert die
  Sicherung zuerst und schreibt sie erst dann atomar zurück; sie überschreibt
  also nie eine Datei mit ungültigem Inhalt. (Die automatische Wiederherstellung
  ist als Methode vorhanden und getestet; in Phase 03 wird sie nicht
  automatisch ausgelöst, um beschädigte Dateien nicht ungefragt zu ersetzen.)
- **Nebenläufigkeit:** `save(values, expectedRevision)` lädt den aktuellen
  Stand, vergleicht `revision` mit `expectedRevision` und schreibt nur bei
  Gleichheit mit `revision + 1`. Abweichung → `conflict` mit
  `currentRevision`. Damit können zwei gleichzeitige Speichervorgänge keine
  Änderung verlieren.
- **Fehler:** Dateisystemfehler werden auf stabile Fehlercodes reduziert
  (`describeFsError` → `error.code`), keine Pfade/Geheimnisse in der Meldung.

## 4. Entwurf vs. bestätigter Stand in der Oberfläche

`SettingsPage` trennt strikt:

| Zustand | Quelle | Verhalten |
| --- | --- | --- |
| **Bestätigter Stand** (`confirmed`) | Serverantwort `GET /config` bzw. erfolgreiches `PUT /config` | einzige Quelle für „gespeichert“; Anzeige von Revision und Zeitpunkt |
| **Entwurf** (`draft`) | lokale Bearbeitung im Formular | wird erst nach erfolgreicher, bestätigter Serverantwort ersetzt |

Ablauf beim Speichern:

1. Lokale Validierung (gleiche Regeln; zusätzlich 8-KiB-Grenze). Verstoß →
   Meldung, kein Request, Entwurf bleibt.
2. `PUT /api/v1/config` mit `{expectedRevision: confirmed.revision, values:
   draft}`.
3. **Nur bei Erfolg** (Antwort mit neuer Revision und passenden Werten) wird
   „Gespeichert“ angezeigt und `confirmed`/`draft` werden auf den
   Serverstand gesetzt.
4. Bei Fehler: Entwurf bleibt unangetastet; Meldung mit Benutzertext und
   Request-ID. Bei `CONFIG_CONFLICT` erscheint „Aktuellen Stand neu laden“;
   erst danach kann erneut gespeichert werden. Bei Speicherfehler wird
   niemals Erfolg angezeigt.

Ein Wechsel der Seite verwirft den Entwurf (bewusst kein globaler
Formularzustand). Die Oberfläche führt keine automatische Wiederholung von
Speichervorgängen durch.

## 5. Tests und Nachweise

- `packages/configuration/test/configuration.test.ts` (8 Tests): Defaults,
  gültige/ungültige Werte, unbekannte/doppelte Modul-IDs, Dokumentversion,
  Laden/Anlegen, Speichern mit Revision, Konflikt, beschädigte Datei (bleibt
  unverändert), nicht unterstützte Version (bleibt unverändert),
  Wiederherstellung aus `.bak`, Schreibfehler (z. B. Verzeichnis als Datei),
  Atomik (keine Temp-Reste).
- `apps/engine/test/engine.test.ts`: GET/PUT-Konfiguration, Konflikt (409),
  Validierungsfehler, beschädigte/unbekannte Datei.
- Rust-Test: 8-KiB-Limit und lokale Eingabevalidierung (`engine_save_config`),
  Konfigurationsgröße im Vertrag.
- Frontend-Tests (`App.test.tsx`): Entwurf/Bestätigt-Anzeige, kein Erfolg bei
  Fehler, Konflikt mit Neuladen, Erfolg erst nach Bestätigung.
- Praxis: Screenshot `1365x768-settings.png` (Einstellungen mit gespeichertem
  Stand und Entwurf).

## 6. Spätere Erweiterung und Migration

Neue Konfigurationsfelder werden additiv mit Schema-Version 1 ergänzt, solange
sie alte Dateien weiter lesen können (Default beim Laden fehlender optionaler
Felder nur über eine explizite neue Schema-Version, nicht stillschweigend).
Inkompatible Änderungen erhöhen `schemaVersion` auf 2 und benötigen eine
dokumentierte, getestete Migration mit vorheriger Sicherung; eine produktive
Konfigurationsmigration findet in Phase 03 **nicht** statt. Die Übernahme der
FHCC-4.2-Konfiguration ist in [MIGRATION-PLAN.md](MIGRATION-PLAN.md)
beschrieben.
