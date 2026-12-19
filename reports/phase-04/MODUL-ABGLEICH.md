# Phase 04 – Abgleich der 33 Module mit dem verbindlichen Funktionskatalog (historisch)

> **Historisches Dokument – überholt seit 19.12.2026.** Dieser Abgleich gehört
> zur früheren, überholten Phase-04-Vorschau. Maßgeblich ist jetzt der Abgleich
> des verbindlichen Design-Masters:
> [MODUL-ABGLEICH-DESIGN-MASTER.md](MODUL-ABGLEICH-DESIGN-MASTER.md)
> (33 von 33 IDs vorhanden; 3 Titel, 31 Gruppen, 31 Felderzahlen und 33
> Beschreibungen weichen vom Funktionskatalog ab – Abweichung A-01 im
> [Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md)).

Stand: 19.12.2026 · Befund **P04-F04** · Entwurfsphase, keine Implementierung (historischer Stand)

## 1. Auftrag und Quellen

Die unabhängige Kontrolle hat mit P04-F04 verlangt, alle 33 Module der
Vorschau vollständig mit dem verbindlichen Funktionskatalog abzugleichen und
fehlende, doppelte oder falsch kategorisierte Funktionen zu dokumentieren.

Verbindlicher Funktionskatalog:

- **Funktionsmatrix** [docs/FHCC-5.0-FUNKTIONSMATRIX.md](../../docs/FHCC-5.0-FUNKTIONSMATRIX.md):
  33 fachliche Module, Felderzahlen (Summe 521), Zweck und Konfiguration je
  Modul.
- **Zentrale Registry** `packages/contracts/src/modules.ts`: 33 Deskriptoren
  mit Titel, Kategorie, Klasse, Beschreibung; Kategorien `Support`,
  `Moderation`, `Community`, `Wirtschaft`, `Automatisierung`, `Verwaltung`
  ([MODULE-SYSTEM](../../docs/architecture/MODULE-SYSTEM.md)).

Vorschauquelle vor der Korrektur: `prototypes/shared/data.json` (33 Module,
synthetische Daten für die Phase-02-Prototypen; bleibt unverändert, damit die
Prototyp-Parität erhalten bleibt).

Maschineller Abgleich: `node scripts/audit-phase04-modules.mjs`; Rohdaten in
[modul-abgleich.json](modul-abgleich.json).

## 2. Ergebnis des Abgleichs

| Prüfung | Ergebnis |
| --- | --- |
| Module vorhanden | **33 von 33** in beiden Quellen; keine fehlenden, keine überzähligen Module |
| Doppelte Modul-IDs | **0** |
| Titel | **2 Abweichungen**: `instantBanWords` („Instant Wort-Ban“ statt „Instant-Wort-Ban“), `memberVerify` („Mitglieder-Verifizierung“ statt „Mitglieder-Verifizierung / Verify V5“) |
| Kategorien | **23 von 33 falsch kategorisiert**: Quelldaten nutzten fünf eigene Kategorien (`Server` 16, `Community` 9, `Moderation` 5, `System` 2, `Economy` 1); davon sind `Server`, `System`, `Economy` keine Bindungskategorien. Bindung: `Community` 10, `Moderation` 9, `Verwaltung` 8, `Automatisierung` 3, `Wirtschaft` 2, `Support` 1 |
| Felderzahlen | **32 von 33 falsch**: nur `tempVoice` (18) stimmte; Summe der Vorschau 687 statt 521 Felder |
| Beschreibungen | **33 von 33 weichen ab**; die alten Kurztexte deckten zahlreiche Funktionen der Funktionsmatrix nicht ab (Abschnitt 4) |
| Erfundene Funktionen | `customRichPresence`: „Vorlagen“ steht nicht in der Funktionsmatrix; `roleSwap`: Registry nennt „nach Zustimmung“, die Matrix nennt nur „zeitlich begrenzt nach Regelwerk“ |

**Fehlende Funktionen** im Sinne von P04-F04 sind Funktionen, die der
verbindliche Katalog je Modul führt, die der Vorschau-Katalog aber weder in
der alten noch in der neuen Kurzbeschreibung zeigt. Die vollständige
Funktionsliste je Modul bleibt der Funktionsmatrix vorbehalten und wird erst
in Phase 06 fachlich umgesetzt.

## 3. Korrektur

`scripts/build-phase04-preview.mjs` erzeugt den Vorschau-Katalog jetzt so:

- **Titel, Kategorie und Beschreibung** kommen aus der zentralen Registry
  (`getModuleDescriptor(id)`).
- **Felderzahl** kommt aus der Übersichtstabelle der Funktionsmatrix.
- **Status, Icon, `enabled` und Version** bleiben synthetische Vorschauwerte
  aus `data.json`; sie sind kein Bestandteil des Funktionskatalogs.
- Der Build bricht ab, wenn ein Modul in Registry, Vorschauquelle oder
  Funktionsmatrix fehlt, doppelt ist oder die Anzahl von 33 abweicht.
- Die Kategorieauswahl der Vorschau entspricht der Registry-Reihenfolge
  (`Alle` + sechs Bindungskategorien).

`prototypes/shared/data.json` und alle Prototypen wurden nicht verändert.
Die Vorschau und alle acht Aufnahmen wurden neu erzeugt. Geprüft in Chrome
159 (Headless): Kategorieauswahl, 33 Karten, Kategorieverteilung
(1/9/10/2/3/8) und erster Eintrag (`accountGuard`, Moderation,
10 Felder) stimmen mit dem Katalog überein (siehe
[preview-checks.json](preview-checks.json)).

## 4. Modultabelle (Bindung gegenüber bisheriger Vorschauquelle)

Spalte „Nicht in der Vorschau-Beschreibung“ nennt Funktionen aus Zweck und
Konfiguration der Funktionsmatrix, die die Karte nicht vermittelt. Titel mit
`*` wichen ab.

| Nr. | Modul-ID | Titel (Bindung) | Kategorie (Bindung / vorher) | Felder (Bindung / vorher) | Nicht in der Vorschau-Beschreibung |
| --- | --- | --- | --- | --- | --- |
| 1 | accountGuard | Kontoschutz · Auto-Bann | Moderation / Moderation | 10 / 3 | Betriebsmodi Beobachten/Bann, Namensverdacht, Früh-Austritt, Ausnahme-IDs/-Rollen, Logkanal, Entscheidungsprotokoll |
| 2 | botProfile | Bot-Profil & Branding | Verwaltung / Server | 11 / 10 | Server-Nickname, App-Icon, App-Cover, Anwendungsbeschreibung, Start-Anwendung, erzwungene Bilder |
| 3 | customRichPresence | Custom Rich Presence | Community / Server | 14 / 17 | Status/Reconnect, Details-/State-Text, Zeitmodus, große/kleine Bilder, zwei Buttons, Aktualisierungsabstand; „Vorlagen“ nicht belegt |
| 4 | instantBanWords | Instant-Wort-Ban * | Moderation / Moderation | 11 / 24 | Wortliste, Groß-/Kleinschreibung, Nachricht löschen, Bannbegründung, Log-Embed, AutoMod-Logkanal, Wiederholungsschutz |
| 5 | general | Allgemein | Verwaltung / Server | 11 / 31 | Zeitzone, Statusmeldung/-art, Online-Status, Owner-/Teamrollen, Befehlsprotokoll, Tippanzeige, automatische Sicherung |
| 6 | moderation | Moderationsassistent | Moderation / Moderation | 24 / 38 | Anti-Spam-Schwellen, Mention-Spam, Risikobegriffe, Zeitfenster, Verwarnungsgrenzen, Timeout-Stufen, Mute-Rolle, Ausnahme-/Ignorierlisten, Aufbewahrung, Auto-Löschen |
| 7 | imageModeration | KI-Bildmoderation | Moderation / Moderation | 33 / 8 | Provider/Ollama-Konfiguration, Kategorien, Empfindlichkeit, Schwellenwert, Aktionen, Review-Kanal, Mindeststimmen, Abstimmungsdauer, Aufbewahrung, optionale externe Analyse, Prüffälle |
| 8 | welcomeFarewell | Welcome / Farewell | Community / Server | 14 / 15 | Rollen nach Verifizierung, automatische Beitrittsrolle, Rein-Raus-Bann, Platzhalter, Kanal- und Nachrichtentexte |
| 9 | birthdays | Geburtstage | Community / Server | 11 / 22 | Rollenmodus, Rolldauer, Ankündigungszeit, Zeitzone, Erwähnung, Ausschlussrollen, Logkanal |
| 10 | autoresponder | Auto Responder | Automatisierung / Server | 29 / 9 | Regex-Regeln, Regelliste, Mention-Schutz, Kanal-/Ignorierlisten, Löschbefehl |
| 11 | levels | Leveling | Community / Community | 15 / 36 | Sprach-XP, Mindestnachrichtenlänge, ignorierte Kanäle, ausgeschlossene Rollen, Levelrollen-Zuordnungen, kumulierte Belohnungen, Ankündigungen, Voice-Mindestteilnehmer, Rollenpanels |
| 12 | activityRace | Aktivitäts-Liga | Community / Community | 60 / 6 | Rollenvergabe, Platzierungs-Pings, Cooldown, Duplikatfenster, Voice-Mindestteilnehmer, Studio-Design, Rollen- und Buttonnamen |
| 13 | tickets | Support-Tickets | Support / Community | 15 / 13 | Teamzuweisung/Support-Rollen, Ticket-Kategorien, Log- und Panel-Kanäle, Nachrichtentexte, Ticket-Daten, optionale Halo-Antworten |
| 14 | logging | Serverprotokoll | Moderation / Server | 10 / 20 | Ereignisgruppen (Nachrichten, Rollen, Kanäle, Mitglieder), Dedupe, Token-Schwärzung, Audit-Log-Ereignisse |
| 15 | forumCleaner | Forum-Cleaner | Moderation / Server | 17 / 27 | Foren-IDs, Schwellen, Zeitplan, geschützte Threads, Scan mit Prüfung, manuelle Aktion, Statusanzeige |
| 16 | steamWorkshop | Steam Workshop | Community / Community | 14 / 34 | Steam-IDs, Kanal, Sync, Design je Eintrag, Statusanzeige |
| 17 | emojiManager | Emoji-Verwaltung | Verwaltung / Server | 5 / 4 | Emoji-Bibliothek, Zuordnungen, Vorschau vor Anwendung, Umbenennungs-Historie |
| 18 | voiceChatCleaner | Voice-Chat-Cleaner | Moderation / Community | 7 / 11 | Schwellen, Kanäle, Schutz von Public-Call-Vote-Nachrichten, Schutzregeln |
| 19 | tempVoice | TempVoice | Community / Community | 18 / 18 | Join-to-Create, Namensvorlagen, Regionen, Berechtigungen, Besitzer-Transfer |
| 20 | publicCallVote | Public-Call-Moderation | Moderation / Community | 17 / 25 | Abstimmungsdauer, Schwellen, Texte, Sperrliste und Entsperren, Design, Schutz vor Doppelabstimmung |
| 21 | serverBackup | Server-Backup | Verwaltung / System | 14 / 32 | Kategorien, Kanäle, Rollen, Berechtigungen, Zeitplan, Aufbewahrung, Schutz, Snapshot-Liste, Bestätigung |
| 22 | memberManagement | Member Management | Verwaltung / Server | 9 / 39 | Invite-Zuordnung, Notizen/Sanktionen, Admin-/Moderatorrollen, Index-Aktualisierung, Backfill, Bestätigungsdialog, Advanced-Daten |
| 23 | autoRole | Automatische Beitrittsrollen | Automatisierung / Server | 8 / 9 | Rollenregeln, Ausschlüsse, Managed-Role-Policy, Abbruch bei Konflikten |
| 24 | roleSwap | Rollen-Tausch | Community / Server | 3 / 16 | Zustandsdatei, Managed-Role-Policy, laufende Tauschvorgänge; Registry-Aussage „nach Zustimmung“ ist in der Matrix nicht belegt |
| 25 | counting | Zähl-Kanal | Community / Community | 26 / 23 | Startwert, Kanal, Fehlerverhalten, Sperrliste, Texte, Panel-Design |
| 26 | serverTagTracker | Server-Tag-Tracker | Community / Server | 9 / 30 | Rollen-ID, Präsenz-Intent, regelmäßiger Abgleich, Statusanzeige |
| 27 | boostRoles | Booster-Rollen | Wirtschaft / Server | 25 / 37 | Staffelrollen, Farbrollen, Boost-Top-Liste, Historie, Ledger/Baseline, Dry-Run, Prüfung, Boost-Meilensteine |
| 28 | heavenEconomy | Heaven Coins & VIP | Wirtschaft / Economy | 23 / 7 | Shop, VIP-Rollen, VIP-Panels, VIP-DM-Design, Rollentrenner, Geschenke, Transaktionsprotokoll, Abgleich/Idempotenz |
| 29 | antiraid | Raid-Schutz | Moderation / Moderation | 12 / 14 | Schwellen, Zeitfenster, Schilddauer, Aktion, Quarantäne-Rolle, junge Konten, Whitelist-Rollen, vertrauenswürdige Nutzer, Logkanal |
| 30 | memberVerify | Mitglieder-Verifizierung / Verify V5 * | Verwaltung / Server | 39 / 21 | Halo-Gespräch, Qualitätsprüfung, Teamfreigabe, Rollenvergabe, Abschluss-Journal, Wiederanlauf, Transkripte, Fristen, Leave-Guard, Rollenzustände |
| 31 | botUpdates | Bot-Updates | Verwaltung / System | 4 / 28 | Kanal, Blätter-Buttons, Changelog-Dateien, Panel-Design |
| 32 | roleSaver | Rollen-Saver | Verwaltung / Server | 8 / 35 | Schwarze Liste, Bots ausschließen, Managed Roles überspringen, Wiederholversuche, Verzögerung, maximale Rollen, Logkanal, Mitgliederabfrage und Löschung |
| 33 | inactiveReminder | Inaktivitäts-Erinnerung | Automatisierung / Community | 15 / 5 | Schwellen-Tage, Ausschlussrollen, Hinweis-Kanal, Einladungslink, Button-Labels, Bestätigungs- und Antworttexte, DM-Versand, Löschung von DMs |

## 5. Doppelte und überschneidende Funktionen

- **Keine doppelten Module oder IDs** in Vorschau, Registry oder Matrix.
- **Keine Funktion wurde hinzugefügt, umbenannt oder entfernt.** Die
  Überschneidungen stammen aus dem Bestand und sind in der Funktionsmatrix
  bereits vermerkt:
  - `levels` und `activityRace`: zwei getrennte XP-/Aktivitätswelten;
  - `moderation`, `instantBanWords`, `antiraid`: überlappende
    Moderationsschwellen und Ausnahmen;
  - `boostRoles` und `heavenEconomy`: Rollentrenner sowie Boost-Meilensteine;
  - `autoRole`, `roleSaver`, `memberVerify` und `roleSwap`: gemeinsame
    Managed-Role-Policy;
  - `serverBackup` (Modul) und Portable-Backup (außerhalb der 33 Module).
- Diese Überschneidungen werden in Phase 06 einzeln mit dem Owner geklärt
  (O-05); Phase 04 ändert daran nichts.

## 6. Grenzen

- Der Abgleich prüft Metadaten und Beschreibungen, nicht die fachliche
  Implementierung; die 33 Module bleiben in Phase 03/04 nur registriert.
- Die Felderzahlen der Matrix (521) zählen die fachlichen Konfigurationsfelder;
  die Vorschau zeigt sie nur als Information an.
- Der Abgleich ist ein Skriptlauf auf dem lokalen Stand; er ersetzt keine
  Owner-Abnahme der Module (Phase 06).
