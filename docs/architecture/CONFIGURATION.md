# FHCC 5.0 – Konfigurationsarchitektur

Stand: Phase 04, P04-03 (19.12.2026), Schema-Version **2**. Quellen:
`packages/contracts/src/api.ts` (`ConfigValuesSchema`, `AppearanceSchema`,
`ConfigDocumentSchema`), `packages/configuration/src/{index,node}.ts`,
`apps/desktop/src/state/ThemeProvider.tsx`,
`apps/desktop/src/pages/SettingsPage.tsx`,
`apps/desktop/src/components/ThemeControl.tsx`.

## 1. Modell

```json
{
  "schemaVersion": 2,
  "revision": 3,
  "updatedAt": "2026-12-19T10:15:00.000Z",
  "values": {
    "general": {
      "language": "de",
      "minimizeToTray": true,
      "startEngineWithUi": false
    },
    "modules": {
      "enabledIds": []
    },
    "appearance": {
      "scheme": "Base",
      "motion": true
    }
  }
}
```

| Feld | Typ | Regeln |
| --- | --- | --- |
| `schemaVersion` | `2` (Literal) | Nur Version 2 wird unverändert akzeptiert; Version 1 wird explizit übernommen (§6), alle anderen Versionen werden als `CONFIG_UNSUPPORTED_VERSION` gemeldet und **nicht** überschrieben |
| `revision` | Ganzzahl ≥ 0 | Wird bei jedem erfolgreichen Speichern um 1 erhöht; Basis für optimistische Nebenläufigkeit |
| `updatedAt` | ISO-8601-Zeitstempel | Vom Server gesetzt |
| `values.general.language` | `"de"` \| `"en"` | Gespeichertes Metadatum; die Testoberfläche bleibt deutsch |
| `values.general.minimizeToTray` | Boolean | Dokumentiert die Absicht; das tatsächliche Schließen-Verhalten ist fest „in den Tray ausblenden“ |
| `values.general.startEngineWithUi` | `false` (Literal) | Absichtlich fixiert: Die Oberfläche darf die Engine nie automatisch starten |
| `values.modules.enabledIds` | Liste eindeutiger Modul-IDs | Jede ID muss in der 33er-Registry existieren; keine Duplikate; wirkungslos (nur Entwurfs-/Speichermuster) |
| `values.appearance.scheme` | `"Base"` \| `"Cotton-candy"` \| `"Forest"` \| `"Galaxy"` \| `"Orange"` \| `"Sky"` \| `"Sunrise"` | Eines der sieben originalen StarryNight-Schemes (A-09); kein Hellmodus, keine freien Farbwerte |
| `values.appearance.motion` | Boolean | Bewegungswunsch gemäß A-05 Variante B; `false` = Animation aus. `prefers-reduced-motion: reduce` hat Vorrang und sperrt den Schalter unabhängig vom gespeicherten Wert |

Unbekannte Felder werden durch die Zod-Schemas (`.strict()`) abgewiesen –
eine stillschweigende Übernahme oder ein stilles Verwerfen findet nicht statt.
Standardwerte (`DEFAULT_CONFIG_VALUES`): `language: "de"`,
`minimizeToTray: true`, `startEngineWithUi: false`, `enabledIds: []`,
`appearance: { scheme: "Base", motion: true }`.
`createDefaultConfig()` erzeugt Revision 0 mit `updatedAt = jetzt`.

## 2. Validierung

Zweistufig, identische Regeln in Frontend und Engine:

1. **Schemaprüfung** (`ConfigValuesSchema.safeParse`): Datentypen, Literale,
   Scheme-Enum, Motion-Boolean, Listenlänge, unbekannte Felder.
2. **Fachliche Prüfung** (`validateConfigValues`): Modul-IDs gegen die
   Registry, Duplikaterkennung; Fehler werden als `{path, message}` gemeldet
   (z. B. `modules.enabledIds.0: Unbekannte Modul-ID: foo`).

Fehlerergebnisse: `CONFIG_VALIDATION` (HTTP 400) mit `details.issues`,
`CONFIG_CONFLICT` (409) mit `details.currentRevision`, `CONFIG_CORRUPT` (409),
`CONFIG_UNSUPPORTED_VERSION` (409), `CONFIG_STORAGE_FAILED` (500).
`ConfigStore.load()` unterscheidet `ok` (`source: file | default_created |
migrated_v1`), `corrupt`, `unsupported_version`, `storage_error`. Beschädigte/
unbekannte Dateien werden **nie** durch Standardwerte ersetzt oder
überschrieben; die Oberfläche zeigt einen deutlichen Fehlerzustand, übernimmt
keine ungültige Darstellung und erlaubt kein Speichern auf Basis eines
beschädigten oder ungültigen Stands.

## 3. Speicherung und Atomik

`ConfigStore` (`packages/configuration/src/node.ts`):

- Datei: `<data-dir>/config.json`, Sicherung `<data-dir>/config.json.bak`.
- **Fehlt** `config.json`, wird einmalig die Standardkonfiguration (Revision
  0, Schema 2) atomar angelegt.
- **Lesen:** JSON parsen, Version prüfen, Werte validieren. Eine gültige
  Schema-v1-Datei wird nach §6 übernommen; jede andere fremde Version wird als
  `unsupported_version` (nicht als „corrupt“) erkannt.
- **Atomarer Schreibvorgang** (`atomicWriteJson`): temporäre Datei im selben
  Verzeichnis (`openSync(..., 'wx', 0o600)`), vollständiges Schreiben,
  `fsyncSync`, `closeSync`, `renameSync` auf die Zieldatei. Bei jedem Fehler
  wird die Temp-Datei entfernt; die alte Datei bleibt unverändert. Ein
  Absturz mittendrin hinterlässt höchstens eine Temp-Datei, nie eine halb
  geschriebene `config.json`.
- **Sicherung:** Vor jedem Überschreiben wird der bisherige Stand nach
  `config.json.bak` kopiert. `recoverFromBackup()` liest und validiert die
  Sicherung zuerst und schreibt sie erst dann atomar zurück; sie überschreibt
  also nie eine Datei mit ungültigem Inhalt. Die automatische Wiederherstellung
  wird nicht automatisch ausgelöst, um beschädigte Dateien nicht ungefragt zu
  ersetzen.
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
| **Bestätigter Stand** (`confirmed`) | Serverantwort `GET /config` bzw. erfolgreiches `PUT /config` | einzige Quelle für „gespeichert“, Design und Animation; Anzeige von Revision und Zeitpunkt |
| **Entwurf** (`draft`) | lokale Bearbeitung im Formular | wird erst nach erfolgreicher, bestätigter Serverantwort ersetzt; übernimmt die Darstellung aus dem bestätigten Stand |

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

Ein Wechsel der Seite verwirft den Entwurf. Die Oberfläche führt keine
automatische Wiederholung von Speichervorgängen durch.

## 4a. Theme- und Bewegungsmechanik (P04-03)

- `ThemeProvider` (`apps/desktop/src/state/ThemeProvider.tsx`) ist die einzige
  Stelle, die die Konfiguration für die Oberfläche lädt und speichert. Er
  liegt innerhalb des `EngineProvider`, lädt bei Erreichbarkeit/Neustart
  (`instanceEpoch`) über `api.getConfig()` und validiert die Werte gegen
  `ConfigValuesSchema`. Kein `localStorage`, keine zweite Theme-Ablage.
- `appearance.scheme` wird als `data-fh-scheme` auf `<html>` gespiegelt
  (Token-Paket `@fhcc5/design-tokens`), `appearance.motion` als
  `data-motion="on"|"off"`. Fehlt die Konfiguration oder ist sie ungültig/
  nicht erreichbar, gilt das dokumentierte Standarddesign `Base`/`an`, und
  die Steuerung ist ehrlich deaktiviert.
- Das Auswahlfeld „Design“ und der Schalter „Animation an/aus“ (Kopfleiste,
  `ThemeControl`) sowie die Einstellungsseite nutzen denselben Provider und
  speichern ausschließlich über `saveValues`/`saveAppearance` mit
  `expectedRevision`. Ein laufender Speichervorgang sperrt parallele
  Speicherungen; Fehler und Revisionskonflikte werden angezeigt, ohne die
  gespeicherte Darstellung fälschlich zu übernehmen.
- `prefers-reduced-motion: reduce` setzt `data-motion="off"`, deaktiviert den
  Schalter mit Titel „Systemeinstellung: reduzierte Bewegung“ und löst keine
  Speicherung aus. Der gespeicherte Bewegungswunsch bleibt erhalten und wirkt
  wieder, sobald die Systemeinstellung es zulässt.
- Alle Theme-Wechsel sind vollständig offline möglich: Sie benötigen nur die
  lokale Engine und die lokalen App-Ressourcen, keine externen Dienste.

## 5. Tests und Nachweise

- `packages/configuration/test/configuration.test.ts` (13 Tests): Defaults,
  gültige/ungültige Werte inkl. `appearance` (7 Schemes, ungültiges Scheme,
  Motion-Typ, unbekannte Felder), Modul-IDs, Dokumentversion, Laden/Anlegen,
  Speichern mit Revision, Konflikt, beschädigte Datei (bleibt unverändert),
  v1→v2-Übernahme mit Backup und Werten, ungültige v1-Datei (bleibt
  unverändert), Persistenz über neue `ConfigStore`-Instanz, Speicherfehler,
  Atomik (keine Temp-Reste), nicht unterstützte Version.
- `apps/engine/test/engine.test.ts` (9 Tests): GET/PUT-Konfiguration,
  ungültiges Scheme → `CONFIG_VALIDATION`, Konflikt (409), Persistenz von
  Theme und Animation über einen echten Engine-Neustart mit derselben Datei.
- Frontend-Tests (`ThemeMechanik.test.tsx`, 10 Tests): Erststart, alle sieben
  Schemes, Neustart-Wiederherstellung, Engine nicht erreichbar, ungültige
  Konfigurationswerte, alte Schema-Version, Speicherfehler, Revisionskonflikt,
  `prefers-reduced-motion`, gemeinsame Konfigurationsschicht für
  Einstellungen/Kopfleiste.
- `apps/desktop/src/App.test.tsx`: Entwurf/Bestätigt-Anzeige, kein Erfolg bei
  Fehler, Konflikt mit Neuladen, Erfolg erst nach Bestätigung.
- `scripts/check-theme-mechanism.mjs`: 12/12 Prüfungen (Statik + Chrome-
  Headless gegen die gebaute Oberfläche mit lokaler Prüf-Bridge), 364
  Scheme-Variablen + Scrim je Scheme, 8 Screenshots.
- Node-Tests: `tests/design-tokens.test.mjs`, Theme-Screenshots nicht in der
  CI-Browserprüfung; die Browserprüfung ist ein lokaler Nachweis wie
  `tokens:check`.

## 6. Schema-v1-Übernahme auf Schema v2 (P04-03)

P04-03 führt `appearance` als Pflichtfeld ein. Damit alte, gültige
Schema-v1-Dateien nicht stillschweigend mit Defaults ergänzt werden, erhöht
sich `schemaVersion` auf **2**. Die Übernahme ist eine **interne
Schema-Übernahme der App-Konfiguration**, keine FHCC-4.2-Migration und keine
Datenbankänderung (die FHCC-4.2-Übernahme bleibt [MIGRATION-PLAN.md](MIGRATION-PLAN.md)
und späteren Phasen vorbehalten).

Ablauf beim Laden einer Datei mit `schemaVersion: 1`:

1. Strikte Prüfung gegen das eingefrorene v1-Schema (`general` ohne
   `appearance`, `modules.enabledIds`, `revision`, `updatedAt`,
   `schemaVersion: 1`). Ungültige v1-Dateien werden als `corrupt` gemeldet,
   nicht verändert und nicht überschrieben.
2. Werte bleiben erhalten (`general`, `modules.enabledIds`, `revision`,
   `updatedAt`); `appearance` erhält die dokumentierten Standardwerte
   `{ scheme: "Base", motion: true }`; `schemaVersion` wird `2`.
3. Die ursprüngliche v1-Datei wird zuerst nach `config.json.bak` gesichert,
   danach wird die v2-Datei atomar geschrieben (`source: migrated_v1`).
   Schlägt das Schreiben fehl, bleibt die v1-Datei unverändert und `load()`
   liefert `storage_error`.
4. Beim nächsten Laden ist die Datei eine normale v2-Datei (`source: file`);
   eine erneute Übernahme findet nicht statt.

Ein Wechsel auf eine höhere Version oder eine fremde Version wird weiterhin
als `unsupported_version` gemeldet und nie überschrieben. Neue Felder in
Zukunft werden entweder additiv mit einer neuen Schema-Version und derselben
dokumentierten, gesicherten Übernahme eingeführt; stille Defaults beim Laden
fehlender Felder sind ausgeschlossen.
