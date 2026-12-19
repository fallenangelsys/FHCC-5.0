# FHCC 5.0 – Abschlussbericht zu den F0-Auflagen

Stand: 19.12.2026 · Phase 04, Entwurfsphase · **keine Implementierung** ·
**F0 bedingt freigegeben am 19.12.2026** · **F0-Auflagen vorbereitet;
unabhängige Kontrolle ausstehend** · **Implementierung bis zur Bestätigung der
unabhängigen Kontrolle gesperrt (kein P04-02)**

Bezug: [Phase-04-Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md),
[Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md),
[Design-Master](../../design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html),
[Prüfnachweise](design-master-checks.json).

## 1. Zusammenfassung aller Änderungen

| Bereich | Änderung | Nachweis |
| --- | --- | --- |
| Owner-Entscheidungen | A-01 bis A-11 verbindlich in Plan §7, Offene Punkte O-18/O-19/O-20, Prüfplan, README, Master-README, Analyse, Entwicklungsplan und DESIGNVERGLEICH hinterlegt (u. a. A-05 Variante B, A-08 bedingt, A-11 verpflichtend) | [Plan §7](../../docs/FHCC-5.0-PHASE-04-PLAN.md), [OFFENE-PUNKTE](../../docs/FHCC-5.0-OFFENE-PUNKTE.md) |
| AUD-01 | Abdeckungsmatrix aller 521 Katalogfelder erstellt (33 Module, je Feld Modul, Ansicht, Arbeitspaket P04-07/Phase 06, Feldtyp, Validierung, Abhängigkeiten, Datenquelle); Lücken offen dokumentiert; Generatorskript | [FELDABDECKUNGSMATRIX.md](FELDABDECKUNGSMATRIX.md), [feldabdeckung.json](feldabdeckung.json), `scripts/build-field-coverage.mjs` |
| AUD-02 | Deterministischer Testmodus im Master-Prüfskript: Math.random-Seed 20261219 (Mulberry32), Animationen bei 1250 ms eingefroren, Wiederholung byte-identisch; reguläres Erscheinungsbild unverändert | `scripts/check-design-master.mjs`, [design-master-checks.json](design-master-checks.json) SHOT-02, Prüfplan §6.1 |
| AUD-03 | Bestandsprüfung/Guard für dynamische Versionen: zentrale Quellen konsistent (0.3.0), keine feste „4.2.1-test.7“ in App-Quellen, App-Info aus `CARGO_PKG_VERSION`, Anzeige nur aus App-Info; Anforderungen für Status-/Verbindungs-/Datenanzeige als VER-01..VER-05 im Prüfplan | `scripts/check-version-policy.mjs`, [version-policy-check.json](version-policy-check.json) |
| AUD-04 | Fehlende Theme-Aufnahmen Cotton Candy, Forest, Orange ergänzt (Dateien 23–25); alle sieben Themes visuell dokumentiert; Kontrastwerte, Darstellungsunterschiede und Befunde dokumentiert | [THEME-REFERENZ.md](THEME-REFERENZ.md), [Referenzgalerie](../screenshots/design-master/index.html), `scripts/build-theme-reference.mjs` |
| AUD-05 | QA-Vergleichstests von V-01..V-08 auf VIS-01..VIS-08 umbenannt; Designvergleich V-01..V-44 bleibt historischer Namensraum; alle Querverweise aktualisiert, Zuordnungstabelle im Prüfplan | [Prüfplan §1.1](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md), [DESIGNVERGLEICH.md](DESIGNVERGLEICH.md) |
| Plan/Prüfplan | F0-Auflagen, Audit-Befunde, Arbeitspakete, Abnahmekriterien, mandatorische Nachweise und Gate-Sperre eingearbeitet; deterministische Pixel-Toleranzen definiert | [Plan §3.1/§3.2](../../docs/FHCC-5.0-PHASE-04-PLAN.md), [Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) |
| Dokumentation | README, Master-README, Analyse, DESIGNVERGLEICH, OFFENE-PUNKTE, Entwicklungsplan, CHANGELOG, Referenzgalerie/Manifest auf 25 Aufnahmen, sieben Themes und 51 Prüfungen aktualisiert | siehe Einzelnachweise in den Dateien |
| Master/Integrität | Master unverändert; SHA-256 erneut geprüft | Abschnitt 9 |

**Nicht geändert:** Design-Master, Anwendungsquellen (`apps/desktop`, Pakete),
produktive FHCC-4.2-Installation, Systemeinstellungen. **Kein P04-02 begonnen.**

## 2. Status aller Owner-Entscheidungen

Alle Entscheidungen sind im [Plan §7](../../docs/FHCC-5.0-PHASE-04-PLAN.md)
verbindlich hinterlegt.

| ID | Entscheidung des Owners | Status in den Dokumenten | Umsetzungsstand |
| --- | --- | --- | --- |
| A-01 | Modulmetadaten aus dem verbindlichen Funktionskatalog; alle 33 Module und 521 Katalogfelder berücksichtigen | **freigegeben** | Matrix 521/521 erstellt; App-Umsetzung P04-07 offen |
| A-02 | Tatsächliche Modulstatus in der späteren Anwendung anzeigen; simulierte Zustände eindeutig kennzeichnen | **freigegeben** | App-Umsetzung P04-07 offen (F-22) |
| A-03 | Nicht erreichbaren und ungenutzten Legacy-CSS-Code nicht portieren | **freigegeben** | Umsetzung P04-02/P04-04 offen |
| A-04 | Speicherung über bestehende App-Konfigurationsschicht mit entsprechender Validierung | **freigegeben** | Umsetzung P04-03/P04-07/P04-08 offen (F-23, SEC-06) |
| A-05 | **Variante B:** Animationseinstellung dauerhaft speichern und nach Neustart wiederherstellen | **freigegeben (Variante B)** | Umsetzung P04-03/P04-05/P04-09 offen (F-24) |
| A-06 | Barrierefreien Skip-Link ergänzen, ohne das reguläre Erscheinungsbild zu verändern | **freigegeben** | Umsetzung P04-06/P04-09 offen (ACC-03) |
| A-07 | Sämtliche erforderlichen Drittanbieter-Lizenzhinweise vollständig mitführen | **freigegeben** | Umsetzung P04-10/Lizenzdatei offen; Hinweise im Master dokumentiert |
| A-08 | Konkrete visuelle Animationsänderungen ausschließlich nach gesonderter Owner-Freigabe | **bedingt freigegeben** | keine Animationsänderung vorgenommen; Plan §6/Prüfplan P-01..P-08 |
| A-09 | Alle sieben originalen StarryNight-Themes übernehmen; kein zusätzlicher Hellmodus in Phase 04 | **freigegeben** | sieben Themes dokumentiert (AUD-04); Umsetzung P04-02/P04-03 offen |
| A-10 | Vollständige Offline-Designumsetzung entsprechend der bestehenden Architektur und Phasenplanung | **freigegeben** | Umsetzung P04-02 bis P04-11 nach F0-Bestätigung |
| A-11 | Kontrastprüfung an tatsächlich gerenderten Positionen in allen sieben Themes durchführen | **verpflichtend** | Master-Nachweise in [THEME-REFERENZ.md](THEME-REFERENZ.md); App-Prüfung VIS-02/ACC-07 offen |

## 3. Status von AUD-01 bis AUD-05

| ID | Auflage | Umsetzung | Status | Offener Rest (implementierungsabhängig) |
| --- | --- | --- | --- | --- |
| AUD-01 | Alle 521 Katalogfelder einzeln; Zuordnung Modul/Ansicht/Arbeitspaket; Typ, Validierung, Abhängigkeiten, Datenquelle; Lücken dokumentieren; Offline vs. fachlich trennen | [FELDABDECKUNGSMATRIX.md](FELDABDECKUNGSMATRIX.md) (611 Zeilen) und [feldabdeckung.json](feldabdeckung.json); 521/521 Felder, 0 Duplikate, 0 unzugeordnet; 14 vollständige, 19 nur auszugsweise Matrix-Detaillisten offen verzeichnet; 521/521 Feldtyp-, Validierungs- und feldspezifische Abhängigkeitslücken als Phase-06-Aufgabe markiert | **ausführbarer Teil erledigt** (FLD-01..FLD-08 bestanden) | FLD-09 (App-Detailansichten 521 Felder, P04-07), FLD-10 (Funktionsmatrix nachziehen, P04-12/Phase 06), FLD-11 (Feldtypen/Validierung, Phase 06) |
| AUD-02 | Deterministischer Testmodus: Sternenpositionen reproduzierbar, Animationen zu definierten Zeitpunkten eingefroren, gleiche Viewports/Themes/Schrift/Testdaten, dynamische Bereiche behandelt, messbare Toleranzen begründet, keine Änderung am regulären Erscheinungsbild | Seed 20261219 (Mulberry32), Animationen bei 1250 ms via `document.getAnimations()` pausiert; 25 Aufnahmen mit gleichen Viewports, DPR 1, DM Sans, synthetischen Daten; Wiederholung von Aufnahme 01 (Base) und Aufnahme 25 (Orange mit Theme-Setup) byte-identisch (`firstSha256 == rerunSha256`); Toleranzen in Prüfplan §6.1 (Kanal > 4/255, ≤ 0,10 % gesamt, ≤ 0,20 % je Bereich, Struktur 0 Toleranz); Testmodus nur im Prüfskript | **Testmodus erledigt** (SHOT-02 bestanden) | VIS-03/VIS-04/S-01 App-Vergleich im deterministischen Modus (P04-11) |
| AUD-03 | „4.2.1-test.7“ nicht fest in neue App; Version aus zentraler Quelle; Build-/Verbindungs-/Datenstatus korrekt; keine veralteten/erfundenen Angaben; Gestaltung/Position der Statusanzeige erhalten | Guard `scripts/check-version-policy.mjs`: 4/4 ausführbare Prüfungen bestanden, VER-05 offen; zentrale Quellen alle 0.3.0; 0 Treffer für „4.2.1-test.7“ in App-Quellen; App-Info nutzt `CARGO_PKG_VERSION`; Oberfläche nutzt `appInfo.data.appVersion` bzw. „Version unbekannt“; Anforderungen/Falltests VER-01..VER-05 im Prüfplan | **Bestandsprüfung/Guard erledigt** | VER-05 (dynamische Statusanzeige in der App, P04-06/P04-07/P04-09) |
| AUD-04 | Referenzaufnahmen Cotton Candy, Forest, Orange; alle sieben Themes vollständig visuell dokumentiert; Kontrastwerte, Darstellungsunterschiede, Befunde | Dateien 23–25 ergänzt; 25 Aufnahmen, sieben Themes; [THEME-REFERENZ.md](THEME-REFERENZ.md) mit Token-/Rendern-Kontrastwerten, Unterschieden und Befunden; Galerie/Manifest aktualisiert | **erledigt** | App-Aufnahmen im Rahmen S-01/S-02 (P04-11) |
| AUD-05 | V-02-Mehrdeutigkeit beseitigen; eindeutige Namensräume; Querverweise aktualisieren; Nachweise/historische Zuordnungen erhalten; Doku-Prüfung erneut | Qualitätsprüfungstests heißen **VIS-01..VIS-08**; Designvergleich bleibt **V-01..V-44**; Zuordnungstabelle Prüfplan §1.1; Querverweise in Plan, Prüfplan, Analyse, OFFENE-PUNKTE aktualisiert; DESIGNVERGLEICH mit Namensraum-Hinweis | **erledigt** | keiner (Doku-Prüfung im Abschlusslauf) |

## 4. Vollständige Abdeckungsmatrix

Die vollständige Matrix mit **allen 521 Feldern einzeln** (Modul, Feldschlüssel,
vorgesehene Ansicht mit Registern, Arbeitspaket, Feldtyp, Validierung,
Abhängigkeiten, Datenquelle) steht in
[FELDABDECKUNGSMATRIX.md](FELDABDECKUNGSMATRIX.md); die maschinenlesbare Fassung
mit allen Feldern und Prüfungen in [feldabdeckung.json](feldabdeckung.json).
Erzeugung: `node scripts/build-field-coverage.mjs`.

**Prüfergebnis:** 33 Module, **521 Felder**, 521 eindeutige Schlüssel, **0
Duplikate**, **0 nicht zugeordnete Felder**, 0 Modulabweichungen. Alle Felder
sind `P04-07` (visuelle Offline-Darstellung) und `Phase 06` (fachliche
Implementierung) zugeordnet. Feldtypen, Validierungen und feldspezifische
Abhängigkeiten sind im Katalog nicht belegt und für alle 521 Felder als offene
Phase-06-Erhebung ausgewiesen (FLD-07). Die Funktionsmatrix-Detaillisten sind bei
14 Modulen vollständig, bei 19 Modulen nur Auszug (FLD-08, F-DOK-01); die
vollständige Einzellliste aller 521 Felder stammt aus dem Inventar.

| Modul | Titel (Binding) | Felder | Register | Matrix-Detailliste |
| --- | --- | --- | --- | --- |
| accountGuard | Kontoschutz · Auto-Bann | 10 | 3 | vollständig |
| botProfile | Bot-Profil & Branding | 11 | 5 | vollständig |
| customRichPresence | Custom Rich Presence | 14 | 3 | vollständig |
| instantBanWords | Instant-Wort-Ban | 11 | 3 | vollständig |
| general | Allgemein | 11 | 3 | vollständig |
| moderation | Moderationsassistent | 24 | 3 | vollständig |
| imageModeration | KI-Bildmoderation | 33 | 8 | Auszug (14 von 33) |
| welcomeFarewell | Welcome / Farewell | 14 | 3 | vollständig |
| birthdays | Geburtstage | 11 | 3 | vollständig |
| autoresponder | Auto Responder | 9 | 3 | vollständig |
| levels | Leveling | 15 | 3 | vollständig |
| activityRace | Aktivitäts-Liga | 60 | 3 | Auszug (11 von 60) |
| tickets | Support-Tickets | 15 | 3 | Auszug (2 von 15) |
| logging | Serverprotokoll | 10 | 3 | keine Einzelliste (nur Anzahl) |
| forumCleaner | Forum-Cleaner | 17 | 3 | keine Einzelliste (nur Anzahl) |
| steamWorkshop | Steam Workshop | 14 | 3 | Auszug (1 von 14) |
| emojiManager | Emoji-Verwaltung | 5 | 2 | Auszug (1 von 5) |
| voiceChatCleaner | Voice-Chat-Cleaner | 7 | 3 | keine Einzelliste (nur Anzahl) |
| tempVoice | TempVoice | 18 | 3 | keine Einzelliste (nur Anzahl) |
| publicCallVote | Public-Call-Moderation | 17 | 3 | keine Einzelliste (nur Anzahl) |
| serverBackup | Server-Backup | 14 | 3 | keine Einzelliste (nur Anzahl) |
| memberManagement | Member Management | 9 | 3 | vollständig |
| autoRole | Automatische Beitrittsrollen | 8 | 2 | keine Einzelliste (nur Anzahl) |
| roleSwap | Rollen-Tausch | 3 | 2 | keine Einzelliste (nur Anzahl) |
| counting | Zähl-Kanal | 26 | 3 | keine Einzelliste (nur Anzahl) |
| serverTagTracker | Server-Tag-Tracker | 9 | 3 | keine Einzelliste (nur Anzahl) |
| boostRoles | Booster-Rollen | 25 | 4 | Auszug (10 von 25) |
| heavenEconomy | Heaven Coins & VIP | 23 | 4 | Auszug (10 von 23) |
| antiraid | Raid-Schutz | 12 | 3 | vollständig |
| memberVerify | Mitglieder-Verifizierung / Verify V5 | 39 | 4 | Auszug (19 von 39) |
| botUpdates | Bot-Updates | 4 | 2 | vollständig |
| roleSaver | Rollen-Saver | 8 | 3 | vollständig |
| inactiveReminder | Inaktivitäts-Erinnerung | 15 | 3 | Auszug (3 von 15) |
| **Summe** | **33 Module** | **521** | **105** | **14 vollständig / 19 Auszug** |

## 5. Neue Referenzaufnahmen und Theme-Dokumentation

Ergänzt wurden die drei fehlenden Theme-Übersichten (1440 × 900, deterministischer
Testmodus, unveränderter Master):

- [23-uebersicht-cotton-candy-1440x900.png](../screenshots/design-master/23-uebersicht-cotton-candy-1440x900.png)
- [24-uebersicht-forest-1440x900.png](../screenshots/design-master/24-uebersicht-forest-1440x900.png)
- [25-uebersicht-orange-1440x900.png](../screenshots/design-master/25-uebersicht-orange-1440x900.png)

Damit sind alle sieben Themes visuell dokumentiert: Base (`01`), Sunrise (`13`),
Galaxy (`14`), Sky (`15`), Cotton Candy (`23`), Forest (`24`), Orange (`25`).
Galerie: [reports/screenshots/design-master/index.html](../screenshots/design-master/index.html),
Manifest: [manifest.json](../screenshots/design-master/manifest.json).
Kontrastwerte, Darstellungsunterschiede und Befunde je Theme:
[THEME-REFERENZ.md](THEME-REFERENZ.md). Kurz: An gerenderten Positionen
bestehen alle sieben Themes (kleinster Wert Sky Hero-Status 4,87:1); die reine
Gradient-Endpunkt-Rechnung liegt in Galaxy (4,21:1), Orange (2,48:1) und Sky
(1,79:1) unter 4,5:1 (A-11/O-20, in der App an gerenderten Positionen zu
prüfen). Cotton Candy und Sunrise nutzen dunklen Text (`#000000`), Orange gelbe
Sterne (`#FFE234`). Kein Hellmodus, sieben Themes.

## 6. Testergebnisse und reproduzierbare Nachweise

| Prüfung | Befehl | Ergebnis |
| --- | --- | --- |
| Master-Integrität | `sha256sum design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html` | SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`, 348.905 Bytes, unverändert |
| Master-Baseline + Referenzaufnahmen | `node scripts/check-design-master.mjs` | **51/51 bestanden**, 0 fehlgeschlagen, 4 Befunde, 6 nicht durchgeführt, 25 Aufnahmen, alle 7 Themes; SHOT-02: Wiederholung von Base (Hash `3a7cb1fe…f438`) und Orange mit Theme-Setup (Hash `d3d4727d…d7e`) byte-identisch; CSS-Übergänge im Testmodus auf Endzustand |
| Modulabgleich | `node scripts/audit-design-master-modules.mjs` | 33/33 IDs; 3 Titel, 31 Gruppen, 31 Felderzahlen (458 statt 521), 33 Beschreibungen; 0 Fehler |
| Feldabdeckung (AUD-01) | `node scripts/build-field-coverage.mjs` | **FLD-01 bis FLD-08 bestanden**, 33 Module, 521 Felder, 521 eindeutig, 0 Duplikate, 0 unzugeordnet, 0 Befunde |
| Versionsrichtlinie (AUD-03) | `node scripts/check-version-policy.mjs` | **VER-01 bis VER-04 bestanden (4/4 ausführbar)**, VER-05 offen (App-Anzeige), Version 0.3.0, 0 fest verdrahtete Master-Treffer |
| Theme-Referenz (AUD-04) | `node scripts/build-theme-reference.mjs` | 7 Themes dokumentiert |
| Syntax | `npm run check:syntax` | bestanden |
| JSON | `npm run check:json` | bestanden |
| Lint | `npm run lint` | bestanden (0 Fehler; vorbestehende Warnungen in Prototypen/Alt-Skript) |
| Doku-Prüfung | `npm run check:docs` | bestanden (54 Markdown-Dateien, 468 relative Links; Abschlusslauf) |
| Repository-Tests | `npm test` | 23/23 bestanden (Abschlusslauf) |
| Secret-Scan | `npm run check:secrets -- --no-gitleaks` | sauber, keine Zugangsdaten/verbotenen Dateien |

**Reproduzierbarkeit:** Alle Nachweise sind mit den genannten Befehlen lokal
reproduzierbar. Der Design-Master wird nur gelesen; das Prüfskript schreibt
Nachweise, Aufnahmen, Manifest und Galerie. Der deterministische Modus ist im Prüfskript dokumentiert (Seed, Zeitpunkt, dynamische Bereiche, Toleranzen im
Prüfplan §6.1); der Abschlusslauf vor dem Commit bestätigte alle genannten
Ergebnisse. Änderungen an Nachweisen nach dem Lauf werden nicht als bestanden
geführt.

## 7. Offene Befunde und Risiken

| Punkt | Status | Umgang |
| --- | --- | --- |
| F-ANIM-01 Bewegungsschalter nicht persistent | Befund am Master; **entschieden A-05 Variante B** | App: dauerhaft speichern/wiederherstellen (F-24, P04-03/P04-05) |
| F-THEME-01 kein Hellmodus | Befund am Master; **entschieden A-09** | sieben Themes, kein Hellmodus in Phase 04 |
| F-A11Y-02 kein Skip-Link | Befund am Master; **entschieden A-06** | Skip-Link in der App ohne Erscheinungsänderung (ACC-03) |
| F-RESP-01 / T-02 echte Windows-DPI | **offen** | D-01/D-02, T-02 nur mit Owner-Zustimmung; keine Systemänderung |
| T-01 Tray-Sichtprüfung | **offen** | D-03, P04-09 |
| NP-01..NP-06 | **nicht durchgeführt** | Leistung, DPI, Tray, Screenreader, Pixelvergleich, Penetrationstest bleiben ausdrücklich offen |
| A-11 / O-20 Kontrast in der App | **verpflichtend, App-Prüfung offen** | VIS-02/ACC-07 an tatsächlich gerenderten Positionen in allen sieben Themes; Masterwerte dokumentiert |
| F-DOK-01 / F-META-01 | **dokumentiert** | 19 Matrix-Auszüge und fehlende Feldtypen/Validierungen in Phase 06/P04-12 schließen (FLD-10/FLD-11); keine Felder entfernt |
| AUD-02 Pixelvergleich App ↔ Master | **offen** | VIS-03/VIS-04/S-01 nach F0-Bestätigung; Toleranzen vorab definiert |
| AUD-03 dynamische Statusanzeige | **offen (App)** | VER-05 in P04-06/P04-07/P04-09; Guard bleibt aktiv |
| P04-F01..P04-F04 | **offen/übernommen** | Fokus, Tastaturkürzel, Leistungsbudget, Modulabgleich in Plan/Prüfplan; keine Abschwächung |
| F0-Kontrollbestätigung | **ausstehend** | Implementierung bleibt gesperrt; kein P04-02 vor Bestätigung |
| Produktive Installation/System | **unverändert** | keine Installation, Migration, Systemänderung oder Discord-Aktion in diesem Auftrag |

## 8. GitHub-Nachweis

- Branch: `docs/phase-04-f0-conditions` (von `main` bei `5b208ec065c88c790fa5733c73438f8ae3ace3ed`)
- Pull Request: **#13** – https://github.com/fallenangelsys/FHCC-5.0/pull/13
- Inhalt-Commit: **`51a2a54`** (`docs(phase-04): erfüllte F0-Auflagen dokumentieren und nachweisen`)
- CI-Status für `51a2a54`: **grün** – 3/3 Prüfläufe erfolgreich (`Tauri-Desktop (Rust-Tests, Release-Build)`, `Secret-Scan (Gitleaks + eigene Regeln)`, `Syntax, JSON, Lint, Doku, Phase-01/02-Tests, Phase-03-Node-Tests`)
- Dieser GitHub-Nachweis wird mit einem Dokumentations-Commit im selben PR ergänzt; der CI-Lauf dieses Commits wird vor dem Merge geprüft.
- Der frühere PR #12 (`5b208ec`) bleibt als Vorgeschichte erhalten.

## 9. Bestätigung: Master und produktive Installation unverändert

- **Design-Master:** `design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html`
  ist unverändert; SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes, 1.281 Zeilen. Er wurde in diesem Auftrag nur gelesen und im
  Browser geprüft; keine Schreiboperation, kein Patch.
- **Produktive FHCC-4.2-Installation:** nicht angefasst. Keine Installation,
  kein Update, keine Migration, keine Änderung an Daten, Diensten, Registry oder
  Systemeinstellungen. Keine Discord-Aktionen, keine produktiven Zugangsdaten,
  keine Netzwerkaufrufe.
- **Anwendung:** `apps/desktop` und Pakete wurden nicht geändert; die
  Versionsrichtlinie ist als Guard dokumentiert, die Umsetzung folgt erst nach
  bestätigter F0-Freigabe.
- **Projektregeln:** Tests wurden nicht abgeschwächt; keine unbelegten
  Erfolgsmeldungen; alle Prüfergebnisse in Abschnitt 6 nennen Befehl und
  Ergebnis.

## 10. Erfüllung der F0-Wirksamkeitsbedingungen und nächster Schritt

| Bedingung | Status | Nachweis |
| --- | --- | --- |
| 1. Owner-Entscheidungen dokumentieren | erfüllt | Abschnitt 2, Plan §7 |
| 2. AUD-01 bis AUD-05 in Plan und Prüfplan einarbeiten | erfüllt | Plan §3.1/§3.2, Prüfplan §1.1/§6.1/§6.9/§6.10 |
| 3. Ausführbare Audit-Aufgaben vollständig erledigen | erfüllt | Abschnitt 3, Abschnitt 6 |
| 4. Implementierungsabhängige Aufgaben mit Abnahmekriterien, Arbeitspaketen, Nachweisen | erfüllt | Plan P04-02..P04-12, Prüfplan VIS/VER/FLD/S |
| 5. Integrität des Masters erneut prüfen | erfüllt | Abschnitt 9, STA-01 |
| 6. Relevante Repository-Prüfungen durchführen | erfüllt | Abschnitt 6 (Abschlusslauf) |
| 7. Änderungen und Nachweise auf GitHub dokumentieren | erfüllt | Abschnitt 8: PR #13, Commit `51a2a54`, CI 3/3 grün; Dokumentations-Commit im selben PR |
| 8. Abschlussbericht vorlegen | erfüllt | dieses Dokument |

**Nächster Schritt:** Die unabhängige Kontrollinstanz prüft die Erfüllung der
F0-Auflagen. Bis zu deren Bestätigung bleibt die Implementierung gesperrt.
Nach bestätigter F0-Freigabe beginnt ausschließlich **P04-02 – Design-Tokens**;
die Gates F0–F7 bleiben verbindlich und werden weder übersprungen noch
eigenständig geschlossen.

## Anhang A – Vollständige Feldliste (alle 521 Felder)

Ergänzung zu Abschnitt 4: Alle 521 Feldschlüssel je Modul (vollständige Attribute je Feld in [FELDABDECKUNGSMATRIX.md](FELDABDECKUNGSMATRIX.md) und [feldabdeckung.json](feldabdeckung.json)). Keine Entfernung, keine Zusammenfassung.

- **accountGuard** (Kontoschutz · Auto-Bann, 10 Felder): `accountGuard.enabled`, `accountGuard.mode`, `accountGuard.minAccountAgeDays`, `accountGuard.nameReviewEnabled`, `accountGuard.reviewAccountAgeDays`, `accountGuard.exemptUserIds`, `accountGuard.exemptRoleIds`, `accountGuard.logChannelId`, `accountGuard.earlyLeaveBanEnabled`, `accountGuard.earlyLeaveBanMinutes`
- **botProfile** (Bot-Profil & Branding, 11 Felder): `botProfile.applyProfileOnStartup`, `botProfile.forceApplyImages`, `botProfile.username`, `botProfile.guildNickname`, `botProfile.avatarImage`, `botProfile.bannerImage`, `botProfile.appIconImage`, `botProfile.appCoverImage`, `botProfile.applicationDescription`, `botProfile.applicationTags`, `botProfile.serverTagNote`
- **customRichPresence** (Custom Rich Presence, 14 Felder): `customRichPresence.enabled`, `customRichPresence.applicationId`, `customRichPresence.details`, `customRichPresence.state`, `customRichPresence.countMode`, `customRichPresence.largeImageKey`, `customRichPresence.largeImageText`, `customRichPresence.smallImageKey`, `customRichPresence.smallImageText`, `customRichPresence.button1Label`, `customRichPresence.button1Url`, `customRichPresence.button2Label`, `customRichPresence.button2Url`, `customRichPresence.updateIntervalSeconds`
- **instantBanWords** (Instant-Wort-Ban, 11 Felder): `instantBanWords.enabled`, `instantBanWords.words`, `instantBanWords.caseInsensitive`, `instantBanWords.logChannelId`, `instantBanWords.autoModLogChannelId`, `instantBanWords.deleteMessage`, `instantBanWords.banReason`, `instantBanWords.logEmbed.title`, `instantBanWords.logEmbed.description`, `instantBanWords.logEmbed.color`, `instantBanWords.logEmbed.footer`
- **general** (Allgemein, 11 Felder): `general.prefix`, `general.locale`, `general.timezone`, `general.statusMessage`, `general.statusType`, `general.onlineStatus`, `general.ownerUserIds`, `general.staffRoleIds`, `general.commandLogChannelId`, `general.enableTypingIndicator`, `general.autoBackupMinutes`
- **moderation** (Moderationsassistent, 24 Felder): `moderation.enabled`, `moderation.mode`, `moderation.logChannelId`, `moderation.autoDelete`, `moderation.badWords`, `moderation.highRiskTerms`, `moderation.criticalTerms`, `moderation.antiSpamEnabled`, `moderation.antiSpamThreshold`, `moderation.antiSpamWindowSeconds`, `moderation.mentionSpamThreshold`, `moderation.incidentWindowSeconds`, `moderation.warningWindowDays`, `moderation.maxWarnings`, `moderation.lightTimeoutMinutes`, `moderation.mediumTimeoutMinutes`, `moderation.highTimeoutMinutes`, `moderation.criticalTimeoutMinutes`, `moderation.criticalImmediateTimeout`, `moderation.muteRoleId`, `moderation.exemptRoleIds`, `moderation.ignoredChannelIds`, `moderation.warningDeleteSeconds`, `moderation.retentionDays`
- **imageModeration** (KI-Bildmoderation, 33 Felder): `imageModeration.enabled`, `imageModeration.provider`, `imageModeration.channelRules`, `imageModeration.excludedChannelIds`, `imageModeration.excludedRoleIds`, `imageModeration.categories`, `imageModeration.sensitivity`, `imageModeration.reviewThreshold`, `imageModeration.criticalThreshold`, `imageModeration.autoCleanMinConfidence`, `imageModeration.forwardUnclear`, `imageModeration.actions`, `imageModeration.autoActionsEnabled`, `imageModeration.allowMessageRemoval`, `imageModeration.autoDeleteOnConfirmedViolation`, `imageModeration.reviewChannelId`, `imageModeration.notifyChannelId`, `imageModeration.logChannelId`, `imageModeration.notifyRoleId`, `imageModeration.reviewRoleIds`, `imageModeration.finalRoleIds`, `imageModeration.ownerUserIds`, `imageModeration.minVotes`, `imageModeration.minTeamSharePercent`, `imageModeration.decisionMajorityPercent`, `imageModeration.voteDurationMinutes`, `imageModeration.reminderMinutes`, `imageModeration.createReviewThread`, `imageModeration.retentionDays`, `imageModeration.allowExternalAnalysis`, `imageModeration.baseUrl`, `imageModeration.model`, `imageModeration.apiKeyEnv`
- **welcomeFarewell** (Welcome / Farewell, 14 Felder): `welcomeFarewell.enabled`, `welcomeFarewell.welcomeEnabled`, `welcomeFarewell.reinRausBanEnabled`, `welcomeFarewell.welcomeAfterVerification`, `welcomeFarewell.verificationRoleId`, `welcomeFarewell.postVerificationRolesEnabled`, `welcomeFarewell.postVerificationRoleIds`, `welcomeFarewell.welcomeChannelId`, `welcomeFarewell.welcomeMessage`, `welcomeFarewell.farewellEnabled`, `welcomeFarewell.farewellChannelId`, `welcomeFarewell.farewellMessage`, `welcomeFarewell.autoRoleEnabled`, `welcomeFarewell.autoRoleName`
- **birthdays** (Geburtstage, 11 Felder): `birthdays.enabled`, `birthdays.channelId`, `birthdays.announceHour`, `birthdays.timezone`, `birthdays.roleId`, `birthdays.roleMode`, `birthdays.roleDurationHours`, `birthdays.mentionMembers`, `birthdays.leapDayPolicy`, `birthdays.excludeRoleIds`, `birthdays.logChannelId`
- **autoresponder** (Auto Responder, 9 Felder): `autoresponder.enabled`, `autoresponder.cooldownSeconds`, `autoresponder.caseInsensitive`, `autoresponder.mentionOnly`, `autoresponder.channelIds`, `autoresponder.ignoredChannelIds`, `autoresponder.allowUserMention`, `autoresponder.deleteCommand`, `autoresponder.rules`
- **levels** (Leveling, 15 Felder): `levels.enabled`, `levels.xpPerMessage`, `levels.minMessageLength`, `levels.ignoredChannelIds`, `levels.excludedRoleIds`, `levels.levelRoleMappings`, `levels.cumulativeRoleRewards`, `levels.announce`, `levels.announceChannelId`, `levels.levelUpMessage`, `levels.voiceXpPerMinute`, `levels.voiceMinimumParticipants`, `levels.levelRolesPanelChannelId`, `levels.rulesButtonLabel`, `levels.noXpButtonLabel`
- **activityRace** (Aktivitäts-Liga, 60 Felder): `activityRace.enabled`, `activityRace.panelChannelId`, `activityRace.ignoredChannelIds`, `activityRace.excludedRoleIds`, `activityRace.messageCooldownSeconds`, `activityRace.duplicateWindowMinutes`, `activityRace.minimumMessageLength`, `activityRace.voiceMinimumParticipants`, `activityRace.excludeDeafened`, `activityRace.placementPings`, `activityRace.placementPingChannelId`, `activityRace.placementPingLifetimeMinutes`, `activityRace.announceCompletedPeriods`, `activityRace.announcementChannelId`, `activityRace.completionDaily`, `activityRace.completionWeekly`, `activityRace.completionMonthly`, `activityRace.rankingLineTemplate`, `activityRace.rankingEmptyText`, `activityRace.rulesButtonLabel`, `activityRace.personalButtonLabel`, `activityRace.pingToggleButtonLabel`, `activityRace.separatorRoleName`, `activityRace.dailyChatRoleName`, `activityRace.dailyChatTop2RoleName`, `activityRace.dailyChatTop3RoleName`, `activityRace.dailyVoiceRoleName`, `activityRace.dailyVoiceTop2RoleName`, `activityRace.dailyVoiceTop3RoleName`, `activityRace.weeklyChatRoleName`, `activityRace.weeklyChatTop2RoleName`, `activityRace.weeklyChatTop3RoleName`, `activityRace.weeklyVoiceRoleName`, `activityRace.weeklyVoiceTop2RoleName`, `activityRace.weeklyVoiceTop3RoleName`, `activityRace.monthlyChatRoleName`, `activityRace.monthlyChatTop2RoleName`, `activityRace.monthlyChatTop3RoleName`, `activityRace.monthlyVoiceRoleName`, `activityRace.monthlyVoiceTop2RoleName`, `activityRace.monthlyVoiceTop3RoleName`, `activityRace.separatorRoleId`, `activityRace.dailyChatRoleId`, `activityRace.dailyChatTop2RoleId`, `activityRace.dailyChatTop3RoleId`, `activityRace.dailyVoiceRoleId`, `activityRace.dailyVoiceTop2RoleId`, `activityRace.dailyVoiceTop3RoleId`, `activityRace.weeklyChatRoleId`, `activityRace.weeklyChatTop2RoleId`, `activityRace.weeklyChatTop3RoleId`, `activityRace.weeklyVoiceRoleId`, `activityRace.weeklyVoiceTop2RoleId`, `activityRace.weeklyVoiceTop3RoleId`, `activityRace.monthlyChatRoleId`, `activityRace.monthlyChatTop2RoleId`, `activityRace.monthlyChatTop3RoleId`, `activityRace.monthlyVoiceRoleId`, `activityRace.monthlyVoiceTop2RoleId`, `activityRace.monthlyVoiceTop3RoleId`
- **tickets** (Support-Tickets, 15 Felder): `tickets.enabled`, `tickets.panelChannelId`, `tickets.panelTitle`, `tickets.panelDescription`, `tickets.panelButtonLabel`, `tickets.panelButtonEmoji`, `tickets.closeButtonLabel`, `tickets.supportRoleId`, `tickets.categoryId`, `tickets.useThreadMode`, `tickets.threadParentChannelId`, `tickets.oneOpenPerUser`, `tickets.closeArchive`, `tickets.closeMessage`, `tickets.logChannelId`
- **logging** (Serverprotokoll, 10 Felder): `logging.enabled`, `logging.channelId`, `logging.logMessages`, `logging.includeMessageContent`, `logging.logMembers`, `logging.logRoles`, `logging.logChannels`, `logging.logVoice`, `logging.logModeration`, `logging.ignoredChannelIds`
- **forumCleaner** (Forum-Cleaner, 17 Felder): `forumCleaner.enabled`, `forumCleaner.channelIds`, `forumCleaner.graceMinutes`, `forumCleaner.scanIntervalMinutes`, `forumCleaner.scanOnStartup`, `forumCleaner.includeArchived`, `forumCleaner.ignorePinned`, `forumCleaner.ignoreLocked`, `forumCleaner.requireNoReplies`, `forumCleaner.titleOnlyIsEmpty`, `forumCleaner.deleteMissingStarter`, `forumCleaner.deleteLeftAuthorPosts`, `forumCleaner.protectPinnedFromDepartedAuthors`, `forumCleaner.protectLockedFromDepartedAuthors`, `forumCleaner.leftAuthorGraceDays`, `forumCleaner.dryRun`, `forumCleaner.logChannelId`
- **steamWorkshop** (Steam Workshop, 14 Felder): `steamWorkshop.enabled`, `steamWorkshop.forumChannelId`, `steamWorkshop.workshopIds`, `steamWorkshop.appliedTagNames`, `steamWorkshop.syncIntervalMinutes`, `steamWorkshop.syncOnStartup`, `steamWorkshop.pinPosts`, `steamWorkshop.notifyOnUpdate`, `steamWorkshop.updateChannelId`, `steamWorkshop.mentionRoleId`, `steamWorkshop.buttonLabel`, `steamWorkshop.preferSteamPreviewImage`, `steamWorkshop.showRating`, `steamWorkshop.maxDescriptionLength`
- **emojiManager** (Emoji-Verwaltung, 5 Felder): `emojiManager.enabled`, `emojiManager.oldPrefix`, `emojiManager.newPrefix`, `emojiManager.includeStatic`, `emojiManager.includeAnimated`
- **voiceChatCleaner** (Voice-Chat-Cleaner, 7 Felder): `voiceChatCleaner.enabled`, `voiceChatCleaner.channelIds`, `voiceChatCleaner.emptyGraceSeconds`, `voiceChatCleaner.cleanupOnStartup`, `voiceChatCleaner.deletePinned`, `voiceChatCleaner.dryRun`, `voiceChatCleaner.logChannelId`
- **tempVoice** (TempVoice, 18 Felder): `tempVoice.enabled`, `tempVoice.creatorChannelIds`, `tempVoice.categoryId`, `tempVoice.channelNameTemplate`, `tempVoice.rememberUserProfiles`, `tempVoice.defaultUserLimit`, `tempVoice.defaultBitrate`, `tempVoice.defaultRegion`, `tempVoice.emptyGraceSeconds`, `tempVoice.interfaceChannelId`, `tempVoice.blacklistRoleIds`, `tempVoice.requiredRoleIds`, `tempVoice.allowRename`, `tempVoice.allowLimit`, `tempVoice.allowLock`, `tempVoice.allowRegion`, `tempVoice.allowTransfer`, `tempVoice.interfaceStyle`
- **publicCallVote** (Public-Call-Moderation, 17 Felder): `publicCallVote.enabled`, `publicCallVote.callChannelIds2`, `publicCallVote.callChannelIds3`, `publicCallVote.callChannelIds4`, `publicCallVote.callChannelIds`, `publicCallVote.minVotes`, `publicCallVote.passPercent`, `publicCallVote.timeoutSeconds`, `publicCallVote.resultAutoDeleteSeconds`, `publicCallVote.requestButtonLabel`, `publicCallVote.yesButtonLabel`, `publicCallVote.noButtonLabel`, `publicCallVote.passedOutcomeText`, `publicCallVote.failedOutcomeText`, `publicCallVote.voteReasons`, `publicCallVote.teamChannelId`, `publicCallVote.teamRoleIds`
- **serverBackup** (Server-Backup, 14 Felder): `serverBackup.enabled`, `serverBackup.dailyHour`, `serverBackup.keepBackups`, `serverBackup.startupSafetyBackup`, `serverBackup.includeGuildAssets`, `serverBackup.includeEmojis`, `serverBackup.includeStickers`, `serverBackup.includeScheduledEvents`, `serverBackup.restoreServerSettings`, `serverBackup.restoreRoles`, `serverBackup.restoreChannels`, `serverBackup.restoreEmojis`, `serverBackup.restoreStickers`, `serverBackup.logChannelId`
- **memberManagement** (Member Management, 9 Felder): `memberManagement.enabled`, `memberManagement.pageSize`, `memberManagement.hideBots`, `memberManagement.activityBackfillEnabled`, `memberManagement.activityBackfillDays`, `memberManagement.indexRefreshMinutes`, `memberManagement.adminRoleIds`, `memberManagement.moderatorRoleIds`, `memberManagement.logChannelId`
- **autoRole** (Automatische Beitrittsrollen, 8 Felder): `autoRole.enabled`, `autoRole.excludeBots`, `autoRole.roleIds`, `autoRole.assignmentDelaySeconds`, `autoRole.retryCount`, `autoRole.reconcileOnStartup`, `autoRole.maxStartupAssignments`, `autoRole.logChannelId`
- **roleSwap** (Rollen-Tausch, 3 Felder): `roleSwap.enabled`, `roleSwap.pairs`, `roleSwap.logChannelId`
- **counting** (Zähl-Kanal, 26 Felder): `counting.enabled`, `counting.channelId`, `counting.resetValue`, `counting.deleteWrongMessages`, `counting.preventSelfCount`, `counting.selfCountIsFail`, `counting.excludedRoleIds`, `counting.maxCount`, `counting.milestones`, `counting.milestoneMessage`, `counting.successReaction`, `counting.failReaction`, `counting.statusChannelId`, `counting.statusPanelEnabled`, `counting.rulesButtonLabel`, `counting.rankButtonLabel`, `counting.lossMessagesEnabled`, `counting.lossMessages`, `counting.clearChannelOnFail`, `counting.clearChannelDelaySeconds`, `counting.clearChannelKeepMessages`, `counting.strikesEnabled`, `counting.strikesToLock`, `counting.strikeLockHours`, `counting.strikeLockMessage`, `counting.strikeTolerance`
- **serverTagTracker** (Server-Tag-Tracker, 9 Felder): `serverTagTracker.enabled`, `serverTagTracker.monitorOnly`, `serverTagTracker.roleIds`, `serverTagTracker.scanIntervalMinutes`, `serverTagTracker.maxAssignmentsPerScan`, `serverTagTracker.startupScan`, `serverTagTracker.excludeBots`, `serverTagTracker.excludedRoleIds`, `serverTagTracker.logChannelId`
- **boostRoles** (Booster-Rollen, 25 Felder): `boostRoles.enabled`, `boostRoles.automaticRoleIds`, `boostRoles.separatorRoleIds`, `boostRoles.tierRoleMappings`, `boostRoles.cumulativeRoles`, `boostRoles.removableColorRoleIds`, `boostRoles.boostInfoChannelId`, `boostRoles.boostEndLogChannelId`, `boostRoles.logChannelId`, `boostRoles.boostAnnounceEnabled`, `boostRoles.boostAnnounceChannelId`, `boostRoles.boostTopEnabled`, `boostRoles.boostTopChannelId`, `boostRoles.boostTopPingsEnabled`, `boostRoles.boostTopPingChannelId`, `boostRoles.boostTopPingLifetimeMinutes`, `boostRoles.boostTopPlaceFieldName`, `boostRoles.boostTopPlaceLineTemplate`, `boostRoles.boostTopStatusFieldName`, `boostRoles.boostTopNextEvaluationFieldName`, `boostRoles.boostTopEmptyFieldName`, `boostRoles.boostTopEmptyText`, `boostRoles.boostTopPlaceName1`, `boostRoles.boostTopPlaceName2`, `boostRoles.boostTopPlaceName3`
- **heavenEconomy** (Heaven Coins & VIP, 23 Felder): `heavenEconomy.enabled`, `heavenEconomy.panelChannelId`, `heavenEconomy.coinEmoji`, `heavenEconomy.coinGiftsEnabled`, `heavenEconomy.coinGiftMinAmount`, `heavenEconomy.coinGiftMaxAmount`, `heavenEconomy.boostMilestoneReward`, `heavenEconomy.vipRoleMappings`, `heavenEconomy.vipPanelEnabled`, `heavenEconomy.vipPanelChannelId`, `heavenEconomy.separatorRoleName`, `heavenEconomy.separatorRoleId`, `heavenEconomy.paypalUrl`, `heavenEconomy.paysafecardUrl`, `heavenEconomy.supportChannelId`, `heavenEconomy.logChannelId`, `heavenEconomy.accountButtonLabel`, `heavenEconomy.shopButtonLabel`, `heavenEconomy.giftButtonLabel`, `heavenEconomy.coinGiftButtonLabel`, `heavenEconomy.buyButtonLabel`, `heavenEconomy.progressButtonLabel`, `heavenEconomy.adminButtonLabel`
- **antiraid** (Raid-Schutz, 12 Felder): `antiraid.enabled`, `antiraid.joinThreshold`, `antiraid.joinWindowSeconds`, `antiraid.shieldMinutes`, `antiraid.action`, `antiraid.actionDurationMinutes`, `antiraid.quarantineRoleId`, `antiraid.onlyRecentAccounts`, `antiraid.recentAccountDays`, `antiraid.whitelistRoleIds`, `antiraid.trustedUserIds`, `antiraid.logChannelId`
- **memberVerify** (Mitglieder-Verifizierung / Verify V5, 39 Felder): `memberVerify.enabled`, `memberVerify.panelChannelId`, `memberVerify.verifiedRoleId`, `memberVerify.unverifiedRoleId`, `memberVerify.welcomeChannelId`, `memberVerify.logChannelId`, `memberVerify.teamReviewChannelId`, `memberVerify.ownerPingRoleId`, `memberVerify.startNoticeEnabled`, `memberVerify.profileReviewEnabled`, `memberVerify.profileReviewMinSignals`, `memberVerify.profileReviewReminderEnabled`, `memberVerify.profileReviewReminderMinutes`, `memberVerify.banDeleteMessageDays`, `memberVerify.requireTeamApproval`, `memberVerify.questionCount`, `memberVerify.inactivityMinutes`, `memberVerify.inactivityWarningMinutes`, `memberVerify.fallbackEnabled`, `memberVerify.customQuestions`, `memberVerify.digitRatioPercent`, `memberVerify.maxDigitRun`, `memberVerify.autoBanFlaggedNames`, `memberVerify.minAccountAgeDays`, `memberVerify.autoBanYoungAccounts`, `memberVerify.flaggedTerms`, `memberVerify.unverifiedKickEnabled`, `memberVerify.unverifiedKickHours`, `memberVerify.unverifiedKickReason`, `memberVerify.reminderDelayMinutes`, `memberVerify.maxReminders`, `memberVerify.reminderChannelId`, `memberVerify.reminderPhrases`, `memberVerify.panelStartButton`, `memberVerify.decisionApprovePending`, `memberVerify.decisionApproveDone`, `memberVerify.decisionApproveResolved`, `memberVerify.decisionBan`, `memberVerify.decisionBanResolved`
- **botUpdates** (Bot-Updates, 4 Felder): `botUpdates.enabled`, `botUpdates.channelId`, `botUpdates.prevButtonLabel`, `botUpdates.nextButtonLabel`
- **roleSaver** (Rollen-Saver, 8 Felder): `roleSaver.enabled`, `roleSaver.blacklistedRoleIds`, `roleSaver.excludeBots`, `roleSaver.skipManagedRoles`, `roleSaver.restoreDelaySeconds`, `roleSaver.retryCount`, `roleSaver.maxStoredRoles`, `roleSaver.logChannelId`
- **inactiveReminder** (Inaktivitäts-Erinnerung, 15 Felder): `inactiveReminder.enabled`, `inactiveReminder.thresholdDays`, `inactiveReminder.excludedRoleIds`, `inactiveReminder.notifyChannelId`, `inactiveReminder.inviteUrl`, `inactiveReminder.joinButtonLabel`, `inactiveReminder.leaveButtonLabel`, `inactiveReminder.joinInviteButtonLabel`, `inactiveReminder.stayConfirmTitle`, `inactiveReminder.stayConfirmDescription`, `inactiveReminder.leaveConfirmTitle`, `inactiveReminder.leaveConfirmDescription`, `inactiveReminder.joinReplyText`, `inactiveReminder.stayReplyText`, `inactiveReminder.leaveReplyText`
