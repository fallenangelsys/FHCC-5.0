# FHCC 5.0 – Modulabgleich: Design-Master ↔ verbindlicher Funktionskatalog

Stand: 19.12.2026 · Phase 04, Entwurfsphase · **keine Implementierung** ·
Ergebnis: **33 von 33 Modulen vorhanden**, aber **3 Titel, 31 Gruppen, 31
Felderzahlen und 33 Beschreibungen weichen ab** · **A-01 am 19.12.2026
freigegeben** (Binding-Modulmetadaten, alle 33 Module und 521 Katalogfelder;
[FELDABDECKUNGSMATRIX.md](FELDABDECKUNGSMATRIX.md))

## 1. Quellen und Vorgehen

| Quelle | Rolle |
| --- | --- |
| [Design-Master HTML](../../design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html) (SHA-256 `44ee7b…c202d`) | verbindliche visuelle und funktionale Referenz; wird nicht verändert |
| `packages/contracts/src/modules.ts` (Registry) | verbindliche Modul-IDs, Titel, Kategorien, Feldlisten |
| [FHCC-5.0-FUNKTIONSMATRIX.md](../../docs/FHCC-5.0-FUNKTIONSMATRIX.md) | verbindlicher Funktionskatalog (Beschreibungen, Felder) |
| `scripts/audit-design-master-modules.mjs` | dauerverwendbares Abgleichsskript (liest Master und Binding, schreibt JSON) |
| [design-master-module-alignment.json](design-master-module-alignment.json) | maschineller Nachweis mit allen 33 Zeilen |

Der Abgleich wurde mit `node scripts/audit-design-master-modules.mjs`
erzeugt. Geprüft wurden: Vorhandensein aller Binding-IDs im Master, keine
doppelten IDs, Titel, Gruppe (Master) gegenüber Kategorie (Binding),
Felderanzahl (Master-Metatext gegenüber Funktionsmatrix) und
Kurzbeschreibung. Der Master enthält alle 33 IDs; keine ID fehlt, keine ist
doppelt.

## 2. Zusammenfassung

| Merkmal | Design-Master | Verbindlicher Funktionskatalog | Abweichung |
| --- | --- | --- | --- |
| Modul-IDs | 33 | 33 | 0 (vollständig, keine Duplikate) |
| Titel | 33 | 33 | **3** (`botProfile`, `instantBanWords`, `memberVerify`) |
| Gruppen / Kategorien | 6 Gruppen | 6 Kategorien | **31 Zuordnungen** (nur 2 Module stimmen überein: `welcomeFarewell`, `birthdays`) |
| Felderzahlen | Summe **458** | Summe **521** | **31** Module (30 × +1, `imageModeration` 0 → 33; `botProfile` und `general` je 11 = 11) |
| Kurzbeschreibungen | 33 eigene Texte | 33 Katalogtexte | **33** |
| Status | 24 Aktiv / 9 Inaktiv | keine Statusangabe im Katalog | 9 Inaktiv: `botProfile`, `moderation`, `imageModeration`, `birthdays`, `autoresponder`, `tickets`, `emojiManager`, `autoRole`, `antiraid` (Vorschauwerte) |

**Kategorien (Binding):** Support 1, Moderation 9, Automatisierung 3,
Verwaltung 8, Community 10, Wirtschaft 2.

**Gruppen (Master):** Sicherheit & Moderation 7, Community 5, Rollen &
Economy 8, Server & Voice 6, Integrationen 4, System 3.

**Inaktive Module nach Binding-Kategorie:** Moderation 3, Verwaltung 2,
Automatisierung 2, Community 1, Support 1.

**Titelabweichungen:**

| Modul-ID | Master | Binding |
| --- | --- | --- |
| `botProfile` | Bot Profil & Branding | Bot-Profil & Branding |
| `instantBanWords` | Instant Wort-Ban | Instant-Wort-Ban |
| `memberVerify` | Mitglieder-Verifizierung | Mitglieder-Verifizierung / Verify V5 |

**Beispiele für Gruppenabweichungen:** `logging` steht im Master unter
„System“, im Katalog unter „Moderation“; `tickets` unter „Community“
gegenüber „Support“; `boostRoles` und `heavenEconomy` unter „Rollen &
Economy“ gegenüber „Wirtschaft“; `autoresponder`, `autoRole` und
`inactiveReminder` unter „Community“ bzw. „Rollen & Economy“ gegenüber
„Automatisierung“.

**Beschreibungen:** Alle 33 Kurzbeschreibungen des Masters sind eigene,
kürzere Vorschautexte und stimmen nicht mit den Katalogbeschreibungen
überein (Einzeltexte im JSON und in der Funktionsmatrix). Sie sind nur im
Modul-Kachel-/Detailkopf sichtbar und haben keine Auswirkung auf Schalter
oder Feldlisten.

## 3. Vollständige Tabelle (33 Module)

Spalten: Nr., Modul-ID, Titel im Master, Titel der Bindung, Gruppe im
Master, Kategorie der Bindung, Felder Master / Bindung, Status im Master,
Abweichung.

| Nr. | Modul-ID | Titel im Master | Titel der Bindung | Gruppe im Master | Kategorie der Bindung | Felder Master / Bindung | Status im Master | Abweichung |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `accountGuard` | Kontoschutz · Auto-Bann | Kontoschutz · Auto-Bann | Sicherheit & Moderation | Moderation | 9 / 10 | Aktiv | Gruppe: „Sicherheit & Moderation“ → Kategorie „Moderation“; Felder: 9 → 10 |
| 2 | `botProfile` | Bot Profil & Branding | Bot-Profil & Branding | Integrationen | Verwaltung | 11 / 11 | Inaktiv | Titel: „Bot Profil & Branding“ → „Bot-Profil & Branding“; Gruppe: „Integrationen“ → Kategorie „Verwaltung“ |
| 3 | `customRichPresence` | Custom Rich Presence | Custom Rich Presence | Integrationen | Community | 13 / 14 | Aktiv | Gruppe: „Integrationen“ → Kategorie „Community“; Felder: 13 → 14 |
| 4 | `instantBanWords` | Instant Wort-Ban | Instant-Wort-Ban | Sicherheit & Moderation | Moderation | 10 / 11 | Aktiv | Titel: „Instant Wort-Ban“ → „Instant-Wort-Ban“; Gruppe: „Sicherheit & Moderation“ → Kategorie „Moderation“; Felder: 10 → 11 |
| 5 | `general` | Allgemein | Allgemein | System | Verwaltung | 11 / 11 | Aktiv | Gruppe: „System“ → Kategorie „Verwaltung“ |
| 6 | `moderation` | Moderationsassistent | Moderationsassistent | Sicherheit & Moderation | Moderation | 23 / 24 | Inaktiv | Gruppe: „Sicherheit & Moderation“ → Kategorie „Moderation“; Felder: 23 → 24 |
| 7 | `imageModeration` | KI-Bildmoderation | KI-Bildmoderation | Sicherheit & Moderation | Moderation | 0 / 33 | Inaktiv | Gruppe: „Sicherheit & Moderation“ → Kategorie „Moderation“; Felder: 0 → 33 |
| 8 | `welcomeFarewell` | Welcome / Farewell | Welcome / Farewell | Community | Community | 13 / 14 | Aktiv | Felder: 13 → 14 |
| 9 | `birthdays` | Geburtstage | Geburtstage | Community | Community | 10 / 11 | Inaktiv | Felder: 10 → 11 |
| 10 | `autoresponder` | Auto Responder | Auto Responder | Community | Automatisierung | 8 / 9 | Inaktiv | Gruppe: „Community“ → Kategorie „Automatisierung“; Felder: 8 → 9 |
| 11 | `levels` | Leveling | Leveling | Rollen & Economy | Community | 14 / 15 | Aktiv | Gruppe: „Rollen & Economy“ → Kategorie „Community“; Felder: 14 → 15 |
| 12 | `activityRace` | Aktivitäts-Liga | Aktivitäts-Liga | Rollen & Economy | Community | 59 / 60 | Aktiv | Gruppe: „Rollen & Economy“ → Kategorie „Community“; Felder: 59 → 60 |
| 13 | `tickets` | Support-Tickets | Support-Tickets | Community | Support | 14 / 15 | Inaktiv | Gruppe: „Community“ → Kategorie „Support“; Felder: 14 → 15 |
| 14 | `logging` | Serverprotokoll | Serverprotokoll | System | Moderation | 9 / 10 | Aktiv | Gruppe: „System“ → Kategorie „Moderation“; Felder: 9 → 10 |
| 15 | `forumCleaner` | Forum-Cleaner | Forum-Cleaner | Server & Voice | Moderation | 16 / 17 | Aktiv | Gruppe: „Server & Voice“ → Kategorie „Moderation“; Felder: 16 → 17 |
| 16 | `steamWorkshop` | Steam Workshop | Steam Workshop | Integrationen | Community | 13 / 14 | Aktiv | Gruppe: „Integrationen“ → Kategorie „Community“; Felder: 13 → 14 |
| 17 | `emojiManager` | Emoji-Verwaltung | Emoji-Verwaltung | Server & Voice | Verwaltung | 4 / 5 | Inaktiv | Gruppe: „Server & Voice“ → Kategorie „Verwaltung“; Felder: 4 → 5 |
| 18 | `voiceChatCleaner` | Voice-Chat-Cleaner | Voice-Chat-Cleaner | Server & Voice | Moderation | 6 / 7 | Aktiv | Gruppe: „Server & Voice“ → Kategorie „Moderation“; Felder: 6 → 7 |
| 19 | `tempVoice` | TempVoice | TempVoice | Server & Voice | Community | 17 / 18 | Aktiv | Gruppe: „Server & Voice“ → Kategorie „Community“; Felder: 17 → 18 |
| 20 | `publicCallVote` | Public-Call-Moderation | Public-Call-Moderation | Sicherheit & Moderation | Moderation | 16 / 17 | Aktiv | Gruppe: „Sicherheit & Moderation“ → Kategorie „Moderation“; Felder: 16 → 17 |
| 21 | `serverBackup` | Server-Backup | Server-Backup | System | Verwaltung | 13 / 14 | Aktiv | Gruppe: „System“ → Kategorie „Verwaltung“; Felder: 13 → 14 |
| 22 | `memberManagement` | Member Management | Member Management | Server & Voice | Verwaltung | 8 / 9 | Aktiv | Gruppe: „Server & Voice“ → Kategorie „Verwaltung“; Felder: 8 → 9 |
| 23 | `autoRole` | Automatische Beitrittsrollen | Automatische Beitrittsrollen | Rollen & Economy | Automatisierung | 7 / 8 | Inaktiv | Gruppe: „Rollen & Economy“ → Kategorie „Automatisierung“; Felder: 7 → 8 |
| 24 | `roleSwap` | Rollen-Tausch | Rollen-Tausch | Rollen & Economy | Community | 2 / 3 | Aktiv | Gruppe: „Rollen & Economy“ → Kategorie „Community“; Felder: 2 → 3 |
| 25 | `counting` | Zähl-Kanal | Zähl-Kanal | Server & Voice | Community | 25 / 26 | Aktiv | Gruppe: „Server & Voice“ → Kategorie „Community“; Felder: 25 → 26 |
| 26 | `serverTagTracker` | Server-Tag-Tracker | Server-Tag-Tracker | Rollen & Economy | Community | 8 / 9 | Aktiv | Gruppe: „Rollen & Economy“ → Kategorie „Community“; Felder: 8 → 9 |
| 27 | `boostRoles` | Booster-Rollen | Booster-Rollen | Rollen & Economy | Wirtschaft | 24 / 25 | Aktiv | Gruppe: „Rollen & Economy“ → Kategorie „Wirtschaft“; Felder: 24 → 25 |
| 28 | `heavenEconomy` | Heaven Coins & VIP | Heaven Coins & VIP | Rollen & Economy | Wirtschaft | 22 / 23 | Aktiv | Gruppe: „Rollen & Economy“ → Kategorie „Wirtschaft“; Felder: 22 → 23 |
| 29 | `antiraid` | Raid-Schutz | Raid-Schutz | Sicherheit & Moderation | Moderation | 11 / 12 | Inaktiv | Gruppe: „Sicherheit & Moderation“ → Kategorie „Moderation“; Felder: 11 → 12 |
| 30 | `memberVerify` | Mitglieder-Verifizierung | Mitglieder-Verifizierung / Verify V5 | Sicherheit & Moderation | Verwaltung | 38 / 39 | Aktiv | Titel: „Mitglieder-Verifizierung“ → „Mitglieder-Verifizierung / Verify V5“; Gruppe: „Sicherheit & Moderation“ → Kategorie „Verwaltung“; Felder: 38 → 39 |
| 31 | `botUpdates` | Bot-Updates | Bot-Updates | Integrationen | Verwaltung | 3 / 4 | Aktiv | Gruppe: „Integrationen“ → Kategorie „Verwaltung“; Felder: 3 → 4 |
| 32 | `roleSaver` | Rollen-Saver | Rollen-Saver | Rollen & Economy | Verwaltung | 7 / 8 | Aktiv | Gruppe: „Rollen & Economy“ → Kategorie „Verwaltung“; Felder: 7 → 8 |
| 33 | `inactiveReminder` | Inaktivitäts-Erinnerung | Inaktivitäts-Erinnerung | Community | Automatisierung | 14 / 15 | Aktiv | Gruppe: „Community“ → Kategorie „Automatisierung“; Felder: 14 → 15 |

## 4. Bewertung und Lösungsvorschlag (A-01)

Der Master ist die verbindliche **Designreferenz**, der Funktionskatalog ist
die verbindliche **Datenquelle** der Architektur. Beide widersprechen sich in
den sichtbaren Modulmetadaten. Der Master wird deshalb **nicht** geändert;
stattdessen wird die Angleichung als technisch notwendige Abweichung A-01 vor
Beginn der Implementierung zur Freigabe vorgelegt ([Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md) §6).

**Vorschlag (Empfehlung, noch nicht freigegeben):**

1. Gestaltung, Anordnung und Interaktion der Modulverwaltung bleiben wie im
   Master (Zusammenfassungsleiste, Kategorienleiste, Kacheln, Detailseiten).
2. Angezeigt werden die **Binding-Daten**: 3 abweichende Titel, die 6
   Binding-Kategorien mit ihren Zählern (Support, Moderation, Community,
   Wirtschaft, Automatisierung, Verwaltung) statt der 6 Master-Gruppen, die
   Felderzahlen aus der Funktionsmatrix (Summe 521; `imageModeration` zeigt
   dann „33 Archivfelder“ statt „8 Ansichten“) und die 33
   Katalogbeschreibungen.
3. Die 9 Inaktiv-Werte des Masters bleiben als Vorschau-Kennzeichnung nur,
   solange keine echten Laufzustände vorliegen; die App zeigt echte Zustände
   (A-02).
4. Alternativ kann der Owner die Master-Metadaten für die reine
   Designvorschau bestätigen und die Katalogdaten erst in der echten
   Anwendung zeigen; auch das wäre vorab zu entscheiden. Ohne Entscheidung
   gilt Punkt 2 als empfohlene Vorgabe.

**Auswirkung:** 31 von 33 Kacheln zeigen eine andere Gruppe und eine andere
Felderzahl; 3 Titel und alle 33 Beschreibungen ändern sich sichtbar. Das ist
eine bewusste, dokumentierte Abweichung vom Master zugunsten der
verbindlichen Architektur – keine eigenmächtige Designänderung.

## 5. Abgrenzung zum historischen Modulabgleich

Der frühere Abgleich [MODUL-ABGLEICH.md](MODUL-ABGLEICH.md) gehörte zur
überholten Vorschau. Dort waren Titel, Kategorien, Beschreibungen und
Felderzahlen bereits an Registry und Funktionsmatrix gebunden (33/33, 521
Felder). Dieses Dokument ist **überholt**; für den Master gilt ausschließlich
der hier beschriebene Abgleich.

## 6. Reproduktion

```bash
node scripts/audit-design-master-modules.mjs
# schreibt reports/phase-04/design-master-module-alignment.json
```
