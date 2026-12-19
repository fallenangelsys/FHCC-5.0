# FHCC 5.0 – Backup- und Migrationsplan (FHCC 4.2 → FHCC 5.0)

Stand: Phase 03 – **Plan only**. In Phase 03 findet **keine** Datenübernahme,
keine produktive Migration und keine Änderung an bestehenden Backups statt.
Die produktive FHCC-4.2-Installation bleibt vollständig unverändert. Dieser
Plan beschreibt die spätere, ausdrücklich vom Owner freizugebende Übernahme.

## 1. Grundsätze

1. **Kopie statt Original:** Migriert wird ausschließlich eine Kopie der
   Alt-Daten in ein isoliertes Zielverzeichnis. Die Altinstallation bleibt
   während der gesamten Vorbereitung laufen und unangetastet.
2. **Backup zuerst:** Vor jedem schreibenden Schritt wird ein vollständiges,
   geprüftes Backup erstellt; bestehende Backups werden weder gelöscht noch
   überschrieben.
3. **Trockenlauf und Verifikation:** Jede Migration läuft zuerst als
   Trockenlauf gegen eine Kopie und wird gegen Inventar, Prüfsummen und
   fachliche Regeln verifiziert.
4. **Rückrollbarkeit:** Bis zur ausdrücklichen Owner-Freigabe bleibt die
   Altinstallation die produktive Instanz. Ein Abbruch der Vorbereitung
   berührt den Produktivbetrieb nicht.
5. **Idempotenz:** Ein erneuter Migrationslauf darf keine Daten verdoppeln
   (Economy-Buchungen, Verify-Fälle, Booster-Historie, Entwürfe).
6. **Keine Geheimnis-Leaks:** Zugangsdaten werden nur im Benutzerkontext
   überführt und nie in Logs, Berichte, Tests oder Repository geschrieben.

## 2. Bestandsaufnahme (Quellen)

Vollständige Erfassung vor der Migration (Inventar mit Größe, Datum,
Prüfsumme, Schema-Version). Kategorien:

| Kategorie | Beispiele (FHCC 4.2) | Geplante Übernahme | Besonderheiten |
| --- | --- | --- | --- |
| Konfiguration / Bot-Einstellungen | Guild-/Modul-Einstellungen, Kanäle, Rollen-IDs, Schalter | Mapping auf FHCC-5.0-Konfigurationsschema (Version 1 → später) | Owner-Vorlagen dürfen nicht ungefragt überschrieben werden; unklare Felder werden als Differenz/Prüfpunkt gemeldet |
| Economy | Kontostände, Transaktionen, Shop-/VIP-Käufe | Übernahme in SQLite mit idempotenten Schlüsseln | Bestände müssen exakt summen; jede Buchung mit Quell-ID; Abgleich Alt-Saldo = Neusaldo je Konto |
| Booster | bestätigte Einzelboost-Abonnements, Staffel-/Farbrollen-Zuordnungen, Historie | Übernahme in Tabellen mit Quell-IDs und Status | Teilweiser/vollständiger Boost-Verlust wird erst nach Übernahme durch die neue Engine ereignisgesteuert abgeglichen; keine Rollenänderung während der Migration |
| Verify (V5) | Fälle, Gesprächsprotokolle, Abschluss-Journale, Teamfreigaben | Übernahme der Fälle/Protokolle; laufende Fälle markieren | Keine doppelte Willkommensnachricht, keine Wiederholung von Abschlussaktionen; laufende Fälle werden nach Übernahme manuell/Team geprüft |
| Rollen-/Mitgliederverwaltung | Zuordnungen, Konfigurationen | Übernahme der Konfiguration; Live-Zustand kommt aus Discord | Discord bleibt Quelle der Wahrheit für Mitgliederrollen; lokal nur Zuordnungs-/Konfigurationsdaten |
| VIP | Konfiguration, Laufzeiten, Zuordnungen | Übernahme wie Economy/Booster | Ablaufzeiten in UTC normalisieren |
| Halo AI | Ollama-/Modellkonfiguration, Wissensquellen, Testlabor-Einstellungen | Konfiguration übernehmen; Ollama/Modell bleiben unverändert bestehen | Keine Modellgewichte oder Prompts mit Geheimnissen duplizieren; Wissensquellen als Dateien inventarisieren |
| Embed-Entwürfe | Entwürfe, Vorlagen | Übernahme in Entwurfstabellen | Keine automatische Veröffentlichung |
| Website-Entwürfe | Seitenentwürfe, Assets | Übernahme in Entwurfstabellen/Dateiablage | Website Studio folgt später; Entwürfe nur archivieren/übernehmen |
| Cinema / Serververwaltung / Mitgliederverwaltung / Systemdiagnose | Konfigurationen, Logs, Diagnosedaten | Konfiguration übernehmen; alte Logs nur archivieren, nicht in die neue Runtime übernehmen | Keine privaten Nachrichten/Protokolle veröffentlichen |
| Zugangsdaten | Discord-Token, API-Schlüssel, Halo-Zugänge | Siehe [CREDENTIALS.md](CREDENTIALS.md): getrennte, freizugebende Überführung im Benutzerkontext | Niemals in Berichte/Logs; Altinstallation behält ihre Credentials bis zur Umschaltung |
| Backups / Archive | bestehende Sicherungen der Altinstallation | unverändert erhalten; nur lesend für Kopien nutzen | Keine Löschung, keine Überschreibung |
| Alt-Logs / Audit | Protokolle, Verify-Journale | Archivkopie (optional, nur mit Owner-Freigabe) | Datenschutz: keine Weitergabe an das öffentliche Repository |

## 3. Kompatibilitäts- und Schema-Prüfung

1. **Schema-Inventar:** Für jede Quelle Schema-Version, Tabellen/Dateien,
   Zeilenzahlen, Fremdschlüssel, Integrität (`PRAGMA integrity_check` bei
   SQLite) erfassen.
2. **Zielmodell:** FHCC-5.0-SQLite-Schema mit Schema-Versionierung
   (`user_version`/`schema_migrations`), das alle Kategorien abbildet.
3. **Mapping-Tabelle:** Quellfeld → Zielfeld inkl. Typ, Normalisierung
   (UTC-Zeiten, IDs als Text, Währungsbeträge als Ganzzahl in kleinster
   Einheit), Pflicht/Optional, Konfliktregel.
4. **Nicht abbildbare Felder:** Werden nicht still verworfen, sondern im
   Migrationsbericht als „offen“ ausgewiesen und vom Owner entschieden.
5. **Kompatibilitätsprüfung:** Unbekannte Schema-Versionen oder beschädigte
   Quellen stoppen die Migration mit klarem Bericht; es wird nichts
   „passend gemacht“.

## 4. Ablauf der späteren Migration

```mermaid
flowchart TD
  A[Phase 0: Owner-Freigabe + Zeitfenster] --> B[Phase 1: Inventar + Backup der Altinstallation\n(Altinstallation läuft weiter)]
  B --> C[Phase 2: Isolierte Kopie in Sandbox\nQuell-Integrität prüfen]
  C --> D[Phase 3: Trockenlauf Migration\nin neue Test-SQLite]
  D --> E{Verifikation ok?}
  E -- nein --> F[Migrationsbericht + Abbruch\nAltinstallation unverändert]
  E -- ja --> G[Phase 4: Credential-Übernahme\n(nur Benutzerkontext, freigegeben)]
  G --> H[Phase 5: Kontrollierte Umschaltung\nnur nach expliziter Owner-Freigabe]
  H --> I[Phase 6: Nachkontrolle\n(Stichproben, Summen, Discord-Abgleich)]
  I -- Fehler --> J[Rückrollung: Altinstallation weiter betreiben\nneue Daten bleiben isoliert]
```

**Phase 1 – Inventar und Sicherung.** Bestehende Backups nur lesend nutzen;
zusätzlich ein konsistentes Backup der Altinstallation erstellen (Online-
Backup-API bzw. Dateikopie im gesicherten Zustand) und dessen Integrität
prüfen. Altinstallation läuft weiter.

**Phase 2 – Isolierte Kopie.** Kopie der Alt-Daten in ein Sandbox-
Verzeichnis außerhalb des produktiven Pfads. Integritätsprüfung der Kopie
(`integrity_check`, Datei-Prüfsummen). Keine Schreibzugriffe auf das
Original.

**Phase 3 – Trockenlauf.** Migration der Kopie in eine neue, versionierte
FHCC-5.0-SQLite-Datenbank in einer einzigen bzw. je Kategorie klar
abgegrenzten Transaktionen. Jede Entität erhält eine stabile Quell-ID
(`source_system`, `source_id`) als Idempotenzschlüssel. Bei Fehler wird die
Transaktion zurückgerollt; der Trockenlauf kann beliebig wiederholt werden.

**Verifikation (vor jedem Weitergehen):**

- Zeilenzahlen je Tabelle/Kategorie gegen Inventar.
- Summen: Economy-Salden je Konto, VIP-Laufzeiten, Booster-Abos,
  Verify-Fallzahlen.
- Stichproben (deterministisch ausgewählt, dokumentiert) im Vergleich
  Alt/Kopie/Neu.
- Regeln: keine doppelten Quell-IDs, keine Waisen, alle Pflichtfelder
  gesetzt, Zeitzonen UTC, keine Geheimnisse in der Zieldatenbank (außer der
  vorgesehenen Credential-Ablage).
- `PRAGMA integrity_check` = `ok` und `PRAGMA foreign_key_check` leer.
- Migrationsbericht mit Differenzen und offenen Feldern.

**Phase 4 – Zugangsdaten.** Getrennte, freigegebene Überführung nach
[CREDENTIALS.md](CREDENTIALS.md); die Altinstallation behält ihre Credentials
bis zur Umschaltung; kein paralleler zweiter produktiver Bot.

**Phase 5 – Umschaltung (nur mit Owner-Freigabe).** Altinstallation wird
kontrolliert beendet (durch den Owner), die neue Engine wird mit dem
migrierten Datenverzeichnis gestartet, Discord-Verbindung erst dann. Kein
automatischer Start, kein Dienst, keine Installation ohne ausdrückliche
Freigabe.

**Phase 6 – Nachkontrolle.** Abgleich der Live-Zustände (Rollen, Booster,
Economy) gegen die Datenbank, Prüfung der Logs auf Fehler, Stichproben mit
dem Team. Auftretende Differenzen werden dokumentiert und nur nach
Owner-Entscheidung korrigiert; Economy-/Rolleneingriffe nur idempotent.

## 5. Rückrollbarkeit

- **Vor Umschaltung:** Altinstallation ist unverändert; Abbruch = Sandbox und
  neue Testdaten verwerfen, Altinstallation weiterbetreiben.
- **Nach Umschaltung:** Altinstallation und ihre Backups bleiben vollständig
  erhalten. Rückrollung = neue Engine stoppen, Altinstallation wieder starten
  (Owner-Aktion), neue Datenbank isoliert aufbewahren. Etwaige im neuen
  System entstandene Discord-Änderungen (z. B. Economy-Gutschriften) werden
  nicht automatisch zurückgedreht, sondern im Migrationsbericht ausgewiesen
  und nach Owner-Entscheidung behandelt.
- **Backup-Aufbewahrung:** Bis zur endgültigen Abnahme durch den Owner
  bleiben sowohl das Vormigrations-Backup als auch die Altinstallation
  erhalten; nichts wird automatisch gelöscht.

## 6. Datenschutz und Öffentlichkeit

- Migrationsberichte, Stichproben und Logs bleiben lokal bzw. werden nur
  aggregiert/anonymisiert dokumentiert. Das öffentliche Repository enthält
  keine Mitgliederdaten, privaten Nachrichten, Verify-Protokolle,
  Zugangsdaten oder produktiven Datenbanken/Backups.
- Die Migration ist **nicht** Teil von Phase 03. Phase 03 liefert nur den
  Plan sowie die Bausteine (versionierte Speicherung, atomare Schreibvorgänge,
  Backup-/Restore-Nachweis, Idempotenzkonzepte, Statusmodell).

## 7. Offene Entscheidungen des Owners

1. Zeitpunkt und Zeitfenster der Migration; ob die Altinstallation während
   der Vorbereitung weiterläuft (empfohlen: ja).
2. Verbindliche Abbildung der Alt-Konfiguration auf das neue Schema,
   insbesondere nicht abbildbare Felder und Owner-Vorlagen.
3. Umgang mit laufenden Verify-Fällen und offenen Booster-Abos zum
   Umschaltzeitpunkt.
4. Aufbewahrungsdauer und Ort der Archivkopien (Alt-Logs, Embed-/Website-
   Entwürfe, Backups).
5. Freigabe der Credential-Übernahme (getrennt von der Datenmigration).
6. Ob und wann Halo-Wissensquellen in das neue Datenverzeichnis kopiert oder
   weiter am bestehenden Ort belassen werden.
