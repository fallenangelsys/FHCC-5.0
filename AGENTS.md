# AGENTS.md – Regeln für FHCC 5.0

Diese Regeln gelten für jede Arbeit in diesem Repository, für Menschen und für
KI-Agenten. Bei Widerspruch mit einer direkten Owner-Anweisung gilt die
strengere Schutzregel.

## 1. Phase-Grenze

- **Phase 01–02 sind abgeschlossen und eingefroren.** Phase 03 beginnt erst mit
  ausdrücklicher Owner-Freigabe der Desktop-Technologie.
- Keine endgültige Technologie-, Design-, Theme-, Lizenz- oder
  Architekturentscheidung treffen. Vorschläge sind als Vorschlag zu markieren.
- Keine FHCC-5.0-App installieren, veröffentlichen, migrieren oder produktiv
  einsetzen. Keine automatische Veröffentlichung.

## 2. Schutz des produktiven Systems

- Das bestehende FHCC-4.2-Projekt (Arbeitsordner `Discord Bot`) und die
  installierte App `FHCC 4.2.1-test.7` werden **nur lesend** behandelt.
- Verboten: Dateien dort ändern, Dienste starten/stoppen/neu starten,
  Discord-Mitglieder, Rollen, Economy-, Booster-, Verify- oder Halo-Daten
  ändern, Datenbanken öffnen und schreiben, Zugangsdaten ändern, Backups
  löschen, eine zweite produktive Bot-Instanz starten.
- Dieses Repository ist strikt getrennt. Kein Quellcode der Altversion
  ungeprüft kopieren; Übernahmen brauchen Lizenz-, Freigabe- und
  Sicherheitsprüfung.

## 3. Keine Geheimnisse, keine produktiven Daten

- Niemals veröffentlichen: Discord-Bot- oder Benutzer-Tokens, API-Schlüssel,
  Dashboard-Geheimnisse, `.env`-Dateien, verschlüsselte Zugangsdaten,
  Sitzungsdateien, produktive Datenbanken/Backups, private Nachrichten,
  Verify-Protokolle, personenbezogene Mitgliederdaten, private
  Laufzeitprotokolle, Zugangsdaten anderer Dienste, unnötige private
  Systeminformationen.
- Alle Prototypen, Tests und Beispiele verwenden **ausschließlich synthetische
  Daten** aus `prototypes/shared/data.json` (72 erfundene Mitglieder, fiktive
  IDs ab `100000000000000000`, keine echten Discord-IDs).
- Keine Zugangsdaten in Issues, Pull Requests, Diskussionen, Commit-Nachrichten
  oder GitHub Actions.
- `scripts/secret-scan.mjs` blockiert Commits und Pushes bei einem Treffer. Der
  Scan ist nie abzuschalten und nie abzuschwächen.
- Screenshots, Berichte und Artefakte vor dem Commit auf private Inhalte prüfen.

## 4. Git-Strategie

| Branch | Zweck |
| --- | --- |
| `main` | freigegebener Entwicklungsstand, keine ungeprüften Experimente |
| `develop` | aktueller Integrationsstand |
| `feature/*` | neue Funktionen |
| `fix/*` | Fehlerkorrekturen |
| `research/*` | Technologievergleiche und Prototypen |
| `release/*` | Veröffentlichungsvorbereitung |

Commit-Präfixe: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `perf:`,
`security:`, `build:`, `chore:`, `research:`.

Vor jedem Commit läuft der Secret-Scan. Keine Force-Pushes auf `main` oder
`develop`. Keine Änderungen am alten FHCC-Repository.

## 5. Wahrheit im Bericht

Jede Aussage fällt in genau eine Klasse:

- **Implementiert und praktisch geprüft**
- **Implementiert, aber praktisch ungeprüft**
- **Teilweise implementiert**
- **Nicht implementiert**
- **Technisch nicht unterstützt**
- **Nicht messbar / unbekannt**

Ein erfolgreicher Build ist kein Nachweis für eine funktionierende Funktion.
Geschätzte Werte werden nie als Messung ausgegeben. Nicht durchgeführte
Prüfungen werden ausdrücklich genannt. Die Umgebung (laufende produktive FHCC,
Ollama, weiterer Hintergrund) wird bei Messungen als Störfaktor dokumentiert.

## 6. Prototypen

- Alle drei Prototypen nutzen dieselbe Datei `prototypes/shared/data.json` und
  dieselbe Spezifikation `prototypes/shared/SPEC.md`.
- Build-Ausgaben bleiben lokal (`dist/`, `target/`, `node_modules/`). Keine
  großen Archive oder mehrfachen Installer im Repository.
- Keine Netzwerkaufrufe an Discord oder andere Dienste zur Laufzeit, keine
  Telemetrie. Keine Discord-Logos oder kopierten Oberflächen.
- Eine technologisch nicht umsetzbare Funktion wird als Einschränkung
  dokumentiert, nicht als bestanden ausgegeben.

## 7. Prüfungen

- `npm run verify` führt Syntaxprüfung, JSON-Prüfung, Linting,
  Dokumentationsprüfung, Repository-Tests, Prototyp-Paritätsprüfung und
  Secret-Scan aus.
- Tests werden nie abgeschwächt, übersprungen oder gelöscht, um einen Fehler zu
  verstecken.
- Neue Erkenntnisse mit Auswirkung auf Empfehlungen werden in den Berichten und
  in `docs/FHCC-5.0-OFFENE-PUNKTE.md` nachgeführt.

## 8. Sauberkeit

- Temporäre Dateien liegen in `%TEMP%` (außerhalb des Repositories) und werden
  nach Abschluss entfernt.
- Eigene Testprozesse werden kontrolliert beendet. Fremde Prozesse nie beenden.
- Keine Systemeinstellungen (Energie, DPI, Registry) ändern. Keine systemweiten
  Installationen ohne Owner-Freigabe.
- Keine produktiven Backups löschen, keine unbekannten Ordner löschen.

## 9. Offizielle und inoffizielle Discord-Schnittstellen

- Offiziell: Bot-Gateway/REST mit Bot-Token, OAuth2, Discord RPC.
- **Nicht offiziell:** Zugriffe mit Benutzeraccount-Token (Boost-Abos, Powerups,
  Insights, Analytics, Invites, `members/supplemental`). Diese Verfahren sind
  keine für Bots vorgesehenen Schnittstellen, rechtlich und betrieblich riskant
  und werden in FHCC 5.0 **nicht neu entwickelt**. Bestehende Funktionen bleiben
  bis zur Owner-Entscheidung erhalten.
- Keine neuen inoffiziellen Zugriffsverfahren in Phase 01–02 entwickeln.
