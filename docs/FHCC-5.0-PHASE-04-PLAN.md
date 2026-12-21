# FHCC 5.0 – Umsetzungsplan Phase 04 (überarbeitet)

Stand: 20.12.2026 · Phase 03 in `main` gemergt (`1e1a1d5`) · **Designrichtung F1
durch den Owner freigegeben** (Original-HTML als verbindlicher Design-Master) ·
**F0 bedingt freigegeben am 19.12.2026** (Owner-Entscheidungen A-01 bis A-11,
Auflagen AUD-01 bis AUD-05) · **F2-Abnahme P04-02 am 19.12.2026 erteilt**
(Grundlage `9d6dd588b106594a8dcf2a6dc571f0c9a3d1260c`, §3.4) · **F3-Teilabnahme
P04-03 am 20.12.2026 erteilt** (Grundlage `c2ea925`, §3.5; Folgeauflagen
F3-FOLLOW-01..03) · **F3-Abnahme P04-04 am 20.12.2026 erteilt und PR #24 in
`main` gemergt** (Grundlage `d1dd798`, Merge-Commit `10b7990`, §3.5) ·
**P04-05 am 20.12.2026 durch Owner freigegeben, umgesetzt und als Draft-PR #25
zur unabhängigen Kontrolle vorgelegt** (§3.6; F4-Abnahme ausstehend) · **P04-06 ff.
gesperrt**

Dieser Plan ersetzt den bisherigen Phase-04-Plan. Grundlage ist nicht mehr die
frühere Vorschau, sondern der unveränderte Design-Master
[FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html](../design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html)
([Dokumentation](../design/design-master/README.md)). Analyse:
[FHCC-5.0-DESIGN-MASTER-ANALYSE.md](FHCC-5.0-DESIGN-MASTER-ANALYSE.md);
Vergleich mit der überholten Vorschau:
[DESIGNVERGLEICH.md](../reports/phase-04/DESIGNVERGLEICH.md); Modulabgleich:
[MODUL-ABGLEICH-DESIGN-MASTER.md](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md);
Prüfplan: [FHCC-5.0-PHASE-04-PRUEFPLAN.md](FHCC-5.0-PHASE-04-PRUEFPLAN.md).

## 1. Ausgangslage

- Phase 03 ist abgeschlossen, geprüft und in `main` gemergt
  ([Abschlussbericht](../reports/PHASE-03-ABSCHLUSS.md)).
- Der Owner hat am 19.12.2026 die ursprüngliche HTML-Datei als **verbindlichen
  Design-Master für Phase 04** freigegeben (Designrichtung F1) und die bisher
  erstellte Vorschau als überholt erklärt. Die Originaldatei ist unverändert
  gesichert (SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes).
- Die überholte Vorschau unter
  [design/phase-04-preview/](../design/phase-04-preview/README.md) bleibt als
  Historie mit Banner „Überholt“ erhalten und ist **keine** Grundlage oder
  Abnahmegrundlage mehr. Das alte Modul-Abgleichsdokument
  [MODUL-ABGLEICH.md](../reports/phase-04/MODUL-ABGLEICH.md) ist historisch.
- Die Master-Baseline ist geprüft: **51 von 51 Prüfungen bestanden, 4 Befunde,
  6 nicht durchgeführte Prüfungen**; **25 Referenzaufnahmen** (alle sieben Themes,
  deterministischer Testmodus) und eine
  [Vergleichsgalerie](../reports/screenshots/designvergleich/index.html)
  liegen vor ([Nachweise](../reports/phase-04/design-master-checks.json)).
- Der Master enthält alle 33 Modul-IDs, weicht aber in sichtbaren Metadaten
  vom verbindlichen Funktionskatalog ab: 3 Titel, 31 Gruppen, 31 Felderzahlen
  (458 statt 521), 33 Beschreibungen. Das ist **A-01** und wird nicht
  eigenmächtig im Master geändert.
- Verbindliche Technologiewahl unverändert: Tauri 2 + Rust, React/TypeScript,
  Node.js/Discord.js, SQLite, Ollama/Halo, Git/GitHub. Die technische
  Architektur von FHCC 5.0 bleibt erhalten; der Master ist visuelle und
  funktionale Referenz, nicht Ersatz der Architektur.
- Die produktive FHCC-4.2-Installation bleibt unverändert. Keine Installation,
  keine Migration, keine Bot-Anbindung, kein Release, keine Systemänderungen.

## 2. Ziel, Umfang und Leitplanken

**Ziel:** Phase 04 setzt das Design des Masters in der bestehenden Architektur
um: Tokens, die sieben StarryNight-Schemes, DM Sans, Komponenten,
StarryNight-Animationen, Rahmen/Navigation/Suche, Modulverwaltung mit
Detailseiten und Favoriten, Bot-Profil-Editor, Serververwaltung mit
Halo-Testlabor, Embed Studio, Website Studio, Accounts und System sowie
Barrierefreiheit – offline und mit synthetischen Daten, ohne Discord- oder
Engine-Aktionen.

**Verbindliche Regeln des Owners (wörtlich):**

> Übernimm das ursprüngliche Design möglichst pixelgenau.
> Keine eigenmächtigen Designänderungen, Vereinfachungen oder Neugestaltungen.
> Keine Entfernung vorhandener Elemente ohne meine Zustimmung.
> Technisch notwendige Abweichungen müssen begründet, dokumentiert und vorab
> freigegeben werden.
> Die technische Architektur von FHCC 5.0 bleibt erhalten.

Daraus folgt:

- Der Master wird nicht bearbeitet; Abweichungen werden als A-Punkte (§7)
  begründet, dokumentiert und **vor** der Umsetzung freigegeben.
- Alle sichtbaren Elemente und Funktionen des Masters sind im Umfang
  enthalten (§4). Keine Vereinfachung ohne Freigabe.
- Der Einbau erfolgt in der bestehenden Architektur (`apps/desktop`,
  React/TypeScript, Pakete). Keine neue Gestaltung, keine neue
  Laufzeitabhängigkeit mit wesentlicher Auswirkung ohne Einzelvorschlag
  (O-10).

**Nicht Teil von Phase 04:**

- Fachliche Implementierung der 33 Module und produktive Bot-Integration
  (Phase 06/07); echte Discord-Daten oder -Aktionen.
- Datenmigration, Installer, Update-Kanal, Windows-Dienst/Autostart
  (Phase 07–11).
- Verbindliche Festlegung von Lizenz, Update-Verfahren (O-10, O-11).
- Änderungen an der produktiven Installation oder an Systemeinstellungen
  (DPI, Energie, Registry) ohne ausdrückliche Owner-Freigabe.

## 3. Freigabepunkte

| Punkt | Entscheidung | Grundlage | Status |
| --- | --- | --- | --- |
| F0 | **Bedingte Freigabe des überarbeiteten Plans, Designvergleichs, Modulabgleichs, Prüfplans und der Abweichungen A-01 bis A-11 unter Auflagen AUD-01 bis AUD-05** (unabhängige Prüfung + Owner) | dieses Dokument, [Designvergleich](../reports/phase-04/DESIGNVERGLEICH.md), [Modulabgleich](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md), [Prüfplan](FHCC-5.0-PHASE-04-PRUEFPLAN.md), [F0-Abschlussbericht](../reports/phase-04/F0-ABSCHLUSSBERICHT.md) | **bestätigt am 19.12.2026 durch Owner nach unabhängiger Kontrolle von PR #13/Merge `d4c8a89`; ergänzende Auflage AUD-01; Entwicklungsfreigabe ausschließlich P04-02** (§3.3) |
| F1 | Designrichtung annehmen | Original-HTML als Design-Master | **erteilt am 19.12.2026** (nur Designrichtung) |
| F2 | Tokens (7 Schemes, DM Sans, Abstände, Radien, Fokus, Bewegung) freigeben | Token-Übersicht, Kontrastwerte inkl. VIS-02 (A-11) | **abgenommen am 19.12.2026 durch Owner** auf Grundlage `9d6dd588b106594a8dcf2a6dc571f0c9a3d1260c`; F2-AUD-01..03 erledigt, VIS-02/ACC-07 an App-Positionen bleiben verpflichtend offen (§3.4) |
| F3 | Komponenten einzeln freigeben | Komponentenübersicht in der App | **P04-03 Theme-Mechanik am 20.12.2026 F3-teilabgenommen** (Grundlage `c2ea925`; F3-AUD-01..04, F3-NK-01/02 akzeptiert; Restrisiken R-01..R-03 nachzuverfolgen; Folgeauflagen F3-FOLLOW-01..03). **P04-04-Komponenten am 20.12.2026 F3-abgenommen** (Grundlage `d1dd798`, Owner-Abnahme; PR #24 in `main` gemergt, Merge-Commit `10b7990`; Abnahme nur P04-04). **P04-05 am 20.12.2026 durch Owner freigegeben, umgesetzt und als Draft-PR vorgelegt** ([P04-05-Prüfbericht](../reports/phase-04/P04-05-PRUEFBERICHT.md)); F4-Abnahme ausstehend; P04-06+ gesperrt |
| F4 | Rahmen, Navigation, Suche, Modulverwaltung, Detailseiten, Editoren, Studios, Serververwaltung, Accounts, System freigeben | Screenshot-Vergleich (S-01 bis S-06), Funktionsprüfungen | ausstehend |
| F5 | Einbau in `apps/desktop` freigeben | P04-02 bis P04-09 geprüft | ausstehend |
| F6 | Tray- und DPI-Prüfungen abnehmen (T-01, T-02) | Prüfprotokoll | ausstehend |
| F7 | Phase 04 abschließen | Abschlussbericht, Prüfungen grün | ausstehend |

Die Freigabe eines Abschnitts gilt nur für den vorgestellten Abschnitt. F1
enthält keine Freigabe für technische Abweichungen. Jeder A-Punkt wird mit
Entscheidung des Owners in §7 vermerkt.

### 3.1 F0-Auflagen (bedingte Freigabe vom 19.12.2026)

Die unabhängige Kontrollinstanz hat PR #12, Plan, Designvergleich,
Modulabgleich, Prüfplan und CI auf `main` geprüft und F0 **bedingt** erteilt.
Die Auflagen sind vor Beginn der Implementierung zu erfüllen; danach prüft die
unabhängige Kontrolle die Erfüllung. **Bis zu deren Bestätigung bleibt die
Implementierung gesperrt** (insbesondere P04-02). Die Freigabepunkte F0–F7
bleiben unverändert; kein Gate wird übersprungen oder eigenständig geschlossen.

| Auflage | Inhalt | Status | Nachweis |
| --- | --- | --- | --- |
| 1 | Sämtliche Owner-Entscheidungen dokumentieren | **erfüllt** | §7 (A-01 bis A-11), [OFFENE-PUNKTE](FHCC-5.0-OFFENE-PUNKTE.md) O-18/O-19/O-20, [F0-Abschlussbericht](../reports/phase-04/F0-ABSCHLUSSBERICHT.md) |
| 2 | AUD-01 bis AUD-05 in Plan und Prüfplan einarbeiten | **erfüllt** | §3.2, Prüfplan §5.3/§6.1–§6.3 |
| 3 | Bereits ausführbare Audit-Aufgaben vollständig erledigen | **erfüllt** | AUD-01 Matrix, AUD-02 Testmodus, AUD-03 Guard, AUD-04 Themes, AUD-05 IDs |
| 4 | Implementierungsabhängige Audit-Aufgaben mit Abnahmekriterien, Arbeitspaketen und Nachweisen hinterlegen | **erfüllt** | §3.2, Arbeitspakete P04-02 bis P04-12, Prüfplan VIS-01 bis VIS-08, VER-01 bis VER-05, S-01 bis S-06 |
| 5 | Integrität des Design-Masters erneut prüfen | **erfüllt** | SHA-256 `44ee7baa…c202d`, 348.905 Bytes, `design-master-checks.json` STA-01 |
| 6 | Alle relevanten Repository-Prüfungen durchführen | **erfüllt** | Abschnitt 9 und F0-Abschlussbericht |
| 7 | Änderungen und Nachweise auf GitHub dokumentieren | **erfüllt** | PR, Commits und CI-Status im F0-Abschlussbericht |
| 8 | Abschlussbericht zur Erfüllung der F0-Auflagen vorlegen | **erfüllt** | [F0-ABSCHLUSSBERICHT.md](../reports/phase-04/F0-ABSCHLUSSBERICHT.md) |

### 3.2 Audit-Befunde AUD-01 bis AUD-05

| ID | Auflage | Umsetzung in Phase 04 | Arbeitspaket | Status / Nachweis |
| --- | --- | --- | --- | --- |
| AUD-01 | Abdeckung aller 521 Katalogfelder einzeln | Dauerhafte Matrix mit Modul, Ansicht, Arbeitspaket, Feldtyp, Validierung, Abhängigkeiten, Datenquelle; Trennung Offline (P04-07) und fachlich (Phase 06); fehlende Metadaten offen ausweisen | P04-00, P04-07, P04-12; Phase 06 | **erledigt:** [FELDABDECKUNGSMATRIX.md](../reports/phase-04/FELDABDECKUNGSMATRIX.md), `feldabdeckung.json`, `scripts/build-field-coverage.mjs` (521/521, 0 Duplikate, 0 unzugeordnet; 19 Matrix-Auszüge dokumentiert) |
| AUD-02 | Deterministischer Testmodus für visuelle Vergleiche | Fester Seed 20261219 (Mulberry32) für Sternenpositionen; Animationen bei 1250 ms eingefroren; identische Viewports/Themes/Schrift DM Sans/synthetische Daten; dynamische Bereiche dokumentiert; Pixel-Toleranzen in Prüfplan §6.1; keine Änderung am regulären Master | P04-00, P04-05, P04-11 | **Testmodus erledigt:** 25 Aufnahmen im deterministischen Modus, Wiederholung byte-identisch (`design-master-checks.json` SHOT-02); App-Pixelvergleich VIS-03/VIS-04 offen |
| AUD-03 | Dynamische Versionsinformationen | Keine feste Übernahme von „4.2.1-test.7“; Version aus zentraler Quelle (`CARGO_PKG_VERSION`/App-Info), Verbindungs- und Datenstatus aus tatsächlichem Laufzeitzustand; Gestaltung/Position der Statusanzeige bleibt | P04-06, P04-07, P04-09, P04-11 | **Guard erledigt:** `scripts/check-version-policy.mjs` 4/4 ausführbare Prüfungen bestanden, VER-05 offen (Version 0.3.0, 0 fest verdrahtete Master-Treffer); App-Umsetzung offen (VER-05) |
| AUD-04 | Vollständige Theme-Dokumentation | Referenzaufnahmen für Cotton Candy, Forest, Orange ergänzt; alle sieben Themes visuell dokumentiert; Kontrastwerte, Darstellungsunterschiede und Befunde dokumentiert | P04-00, P04-02, P04-11 | **erledigt:** 25 Aufnahmen (7 Themes), [THEME-REFERENZ.md](../reports/phase-04/THEME-REFERENZ.md); Kontrastwerte aus `design-master-checks.json` |
| AUD-05 | Eindeutige Prüf- und Referenz-IDs | QA-Vergleichstests von V-01..V-08 auf **VIS-01..VIS-08** umbenannt; Designvergleich V-01..V-44 bleibt historischer Namensraum; alle Querverweise aktualisiert | P04-00, P04-11 | **erledigt:** Namensraumtabelle Prüfplan §1.1, Querverweise in Plan/Prüfplan/Analyse/OFFENE-PUNKTE, `check:docs` grün |

### 3.3 Owner-Bestätigung F0 und Freigabe P04-02 (19.12.2026)

Die unabhängige dokumentarische Kontrolle von PR #13, Merge-Commit
`d4c8a89805b2375aa60111d6336dbe76488f35ea`, CI, F0-Abschlussbericht,
Phase-04-Plan und Feldabdeckungsmatrix ist erfolgt. Der Owner hat **F0 bestätigt**
und **ausschließlich P04-02 – Design-Tokens** freigegeben.

- **Ergänzende Auflage AUD-01:** Die 521 Katalogfelder bleiben verbindlicher
  Bestandsnachweis. Fehlende Feldtypen, Validierungsregeln, feldspezifische
  Abhängigkeiten und genaue Registerzuordnungen dürfen nicht erfunden werden.
  Für die visuelle Umsetzung benötigte Informationen sind vor den betroffenen
  Komponenten und Moduldetailseiten zu erheben; die vollständige fachliche
  Implementierung bleibt Phase 06 vorbehalten. Die 521 Bestandsfelder sind keine
  funktionale Obergrenze für FHCC 5.0.
- Parallele neue Konzepte für IAM, Core Engine und Module sind **keine**
  Implementierungsfreigabe.
- **P04-02 vorgelegt:** [P04-02-Prüfbericht](../reports/phase-04/P04-02-PRUEFBERICHT.md),
  [TOKEN-MATRIX](../reports/phase-04/TOKEN-MATRIX.md), `packages/design-tokens`,
  Token-Vorschau und Token-Screenshots; **F2-Abnahme ausstehend**.
- **Keine eigenständige Fortsetzung mit P04-03** oder späteren Arbeitspaketen.
  Produktive Installation, Discord-Verbindungen, Systemeinstellungen und
  produktive Daten bleiben unverändert.

### 3.4 F2-Abnahme P04-02 und Freigabe P04-03 (19.12.2026)

Die unabhängige Nachkontrolle der F2-Auditbefunde ist abgeschlossen:
F2-AUD-01 und F2-AUD-02 behoben, F2-AUD-03-Auflage erfüllt, vollständige
App-Kontrastprüfung (VIS-02/ACC-07) weiterhin verpflichtend offen. Der Owner
hat **F2 für P04-02 auf Grundlage des geprüften Stands
`9d6dd588b106594a8dcf2a6dc571f0c9a3d1260c` abgenommen** und die
Implementierungsfreigabe **ausschließlich für P04-03 – Theme-Mechanik**
erteilt.

- **P04-03 vorgelegt:** [P04-03-Prüfbericht](../reports/phase-04/P04-03-PRUEFBERICHT.md),
  [`theme-mechanik-checks.json`](../reports/phase-04/theme-mechanik-checks.json),
  Screenshots unter `reports/screenshots/theme-mechanik/`; **F3-Abnahme
  ausstehend**. GitHub-Nachweis: PR #18, Implementierungs-Commit `979ec05`,
  Merge-Commit `d0d9ae9`; CI-Runs 50526659794 (PR) und 50527608074 (`main`)
  jeweils 3/3 erfolgreich.
- **Unabhängige Kontrolle P04-03 (Stand `8152b86`):** PR #18/#19,
  CI-Läufe, unveränderter Design-Master und Implementierungsumfang bestätigt;
  **F3 vorläufig nicht freigegeben**. Autorisierte Nachbesserungen innerhalb
  P04-03: **F3-AUD-01** sichere Backup-Wiederherstellung, **F3-AUD-02**
  revisionssichere Einstellungsentwürfe, **F3-AUD-03** asynchrone
  Zustandskonsistenz, **F3-AUD-04** ehrliche Offline-Anzeige. Umsetzung und
  Nachweise im [P04-03-Prüfbericht](../reports/phase-04/P04-03-PRUEFBERICHT.md)
  §7; GitHub-Nachweis: PR #20, Implementierungs-Commit `40b7a21`, Merge-Commit
  `8809eb5`; CI-Runs 50532702306 (PR) und 50533326843 (`main`) jeweils
  erfolgreich.
- **Unabhängige Nachkontrolle P04-03 (Stand `3f45caa`):** Merges PR #20/#21,
  alle zwölf erfolgreichen CI-Jobs und unveränderter Design-Master bestätigt;
  **F3 vorläufig nicht freigegeben**. Autorisierte Nachkontrollen innerhalb
  P04-03: **F3-NK-01** Inhaltsabgleich bei identischer Revisionsnummer,
  **F3-NK-02** konsequente Speichersperre während Neuvalidierung in
  `ThemeControl` und `SettingsPage`, gezielte Regressionstests, präzisierte
  Backup-Dokumentation, nachgeholte visuelle Sichtprüfung von Offline- und
  Ladeanzeige sowie vollständige Prüfwiederholung; Nachweise im
  [P04-03-Prüfbericht](../reports/phase-04/P04-03-PRUEFBERICHT.md) §8;
  **unabhängige Nachkontrolle und F3-Freigabe ausstehend, P04-04 ff. weiter
  gesperrt**.
- Die F2-Abnahme ist **keine** vollständige Design-, Komponenten- oder
  Barrierefreiheitsabnahme. VIS-02/ACC-07 an späteren App-Positionen sowie
  VIS-01 bis VIS-08 auf Komponenten-/App-Ebene bleiben verpflichtend offen.
- **Keine Fortsetzung mit P04-04 oder späteren Arbeitspaketen** vor
  ausdrücklicher Owner-Freigabe. Produktive FHCC-4.2-Installation,
  Discord-Verbindungen, produktive Daten und Systemeinstellungen bleiben
  unverändert; keine Legacy-Migration, Datenbankoptimierung oder Umsetzung
  paralleler IAM-/Core-Engine-/Module-Konzepte.

### 3.5 F3-Teilabnahme P04-03 und Freigabe P04-04 (20.12.2026)

Der Owner hat die **F3-Teilabnahme ausschließlich für P04-03** auf Grundlage
des unabhängig kontrollierten Stands
`c2ea925b115af58cc23719ecd6dc46913f1ebaed` erteilt. Die Nachbesserungen
**F3-AUD-01 bis F3-AUD-04** sowie **F3-NK-01 und F3-NK-02** wurden akzeptiert.
Die dokumentierten Restrisiken werden für den begrenzten Entwicklungsumfang
akzeptiert und bleiben verbindlich nachzuverfolgen.

**Verbindliche Folgeauflagen:**

- **F3-FOLLOW-01:** Serverseitige Absicherung gegen Inhaltsänderungen bei
  identischer Revision vor produktiver Modulkonfigurationsspeicherung.
  **Offen**, nicht Teil von P04-04.
- **F3-FOLLOW-02:** Deterministische Tests für Backup-Zwischenfehler, parallele
  Speichervorgänge und Verbindungsabbrüche vor produktiver Freigabe der
  Konfigurationsarchitektur. **Offen**, nicht Teil von P04-04.
- **F3-FOLLOW-03:** Korrektur der dokumentierten Abweichungen bei Screenshot-
  und Linkanzahlen; Backup-Garantien präzise formulieren. **Umgesetzt** im
  [P04-03-Prüfbericht](../reports/phase-04/P04-03-PRUEFBERICHT.md) und in
  [CONFIGURATION.md](architecture/CONFIGURATION.md) §3, nachgewiesen im
  [P04-04-Prüfbericht](../reports/phase-04/P04-04-PRUEFBERICHT.md) §8.

**Freigabe ausschließlich P04-04 – Komponentenbibliothek:** Der Owner hat
P04-04 mit zehn Anforderungen freigegeben (unveränderter Design-Master,
wiederverwendbare/typisierte/zentral gepflegte Komponenten, alle sieben
Themes, Tastatur/Fokus/Barrierefreiheit, Lade-/Fehler-/Deaktiviert-/Leerzustände,
Kontrastprüfungen gemäß A-11, keine eigenen Design-/Animationsänderungen,
nachvollziehbare Komponentenmatrix mit Tests und visuellen Nachweisen,
unabhängige Kontrolle und anschließende Owner-Abnahme der Komponenten,
Erhalt aller offenen Prüfanforderungen).

- **P04-04 vorgelegt:** [P04-04-Prüfbericht](../reports/phase-04/P04-04-PRUEFBERICHT.md),
  [Komponentenmatrix](../reports/phase-04/KOMPONENTENMATRIX.md),
  [`komponenten-checks.json`](../reports/phase-04/komponenten-checks.json),
  Screenshots unter `reports/screenshots/komponenten/`; der damalige Vorlage-Stand
  ist durch die nachfolgende unabhängige Gegenprüfung, die Owner-Abnahme und den
  Merge abgeschlossen (siehe Nachtrag).
- **Nachtrag 20.12.2026:** P04-04 wurde nach unabhängiger Gegenprüfung und
  Nachbesserung am 20.12.2026 durch den Owner fachlich abgenommen (Grundlage
  `d1dd798ed1bba6e50994181c69645db6a012add0`; [Owner-Abnahme](../reports/phase-04/P04-04-OWNER-ABNAHME.md))
  und in `main` gemergt (Merge-Commit
  `10b7990bb27459e856c3f4c1f35e3b94182a8ec7`). Die Abnahme gilt nur für
  P04-04. P04-05 wurde anschließend gesondert durch den Owner freigegeben
  (§3.6); **P04-06 und sämtliche nachfolgenden Arbeitspakete bleiben gesperrt.**
- Weiterhin **verbindlich offen:** F3-FOLLOW-01/02, VIS-01 bis VIS-08 auf
  Komponenten-/App-Ebene, VIS-02/ACC-07 an späteren App-Positionen, T-01/T-02,
  echte Tauri-/WebView2-Prüfung, Screenreader ACC-10.
- Keine Umsetzung der parallel entwickelten IAM-, Core-Engine- oder
  Modulkonzepte; keine produktiven Discord-Aktionen, Datenbankoptimierung,
  Legacy-Migration oder Änderungen an der produktiven FHCC-Installation.

### 3.6 Freigabe und Vorlage P04-05 – StarryNight und Animationen (20.12.2026)

Nach der Owner-Abnahme von P04-04 hat der Owner **P04-05 – StarryNight und
Animationen** am 20.12.2026 ausdrücklich freigegeben und den vollständigen
Agentenauftrag mit den bestehenden Owner-Entscheidungen A-01 bis A-11,
Leistungsbudgets P-01 bis P-08, Sicherheitsanforderungen und Testmatrizen
bestätigt.

- **Grundlage:** Branch `feat/phase-04-p04-05-starrynight-animationen` vom
  verifizierten `main`-Stand `45cfe6390f224dfc7db66a7a01f9c8af9a726e4e`.
- **Umfang:** ausschließlich P04-05 (gekapselte StarryNight-Komponente,
  Controller, Master-Formeln, Canvas/DPR/Resize, vier Twinkle-Ebenen, vier
  WAAPI-Sternschnuppen, Pause bei verborgener/minimierter Oberfläche,
  `prefers-reduced-motion`, deterministischer Testmodus, Prüfwerkzeuge und
  Nachweise). Design-Master unverändert; keine eigenmächtigen visuellen
  Animationsänderungen; ThemeProvider bleibt alleinige Autorität; keine zweite
  Ablage.
- **Nachweise:** [P04-05-Prüfbericht](../reports/phase-04/P04-05-PRUEFBERICHT.md),
  [Master-Abdeckung](../reports/phase-04/P04-05-MASTER-ABDECKUNG.md),
  [Zustandsmatrix](../reports/phase-04/P04-05-ZUSTANDSMATRIX.md),
  [Testmatrix](../reports/phase-04/P04-05-TESTMATRIX.md),
  [Bridge-Grenzen](../reports/phase-04/P04-05-BRIDGE-GRENZEN.md),
  [Umfangsprüfung](../reports/phase-04/P04-05-UMFANGSAUDIT.md),
  [Owner-Entscheidungen](../reports/phase-04/P04-05-OWNER-ENTSCHEIDUNGEN.md),
  [`animation-budget.json`](../reports/phase-04/animation-budget.json),
  [`starrynight-checks.json`](../reports/phase-04/starrynight-checks.json),
  `reports/phase-04/P04-05-kontrastmessungen.json`,
  `reports/phase-04/P04-05-screenshot-repro.json` und
  `reports/screenshots/starrynight/`.
- **Abgrenzung:** P04-05 ist als Draft-Pull-Request #25 zur unabhängigen Kontrolle
  vorgelegt (<https://github.com/fallenangelsys/FHCC-5.0/pull/25>). **Keine Selbstabnahme, kein Merge nach `main`, keine Abnahme von
  F4 und keine Freigabe von P04-06 oder späteren Arbeitspaketen.** Die native
  Leistungsmessung besteht 11 von 21 Budgetprüfungen; überschritten bzw. nicht
  erfüllt sind P-01 (CPU), P-04 (GPU), P-05 (Frame-P95), P-07 (Reduced-Motion-
  CPU) und P-08 (native Minimierung pausiert nicht); P-02/P-03 sind nur
  kurzfristig bestanden, der 1-h-Soak bleibt offen. Die Befunde sind im
  Prüfbericht ausdrücklich benannt und nicht durch eigenmächtige visuelle
  Änderungen verdeckt; **F4 ist auf dieser Grundlage nicht abnahmefähig.**

## 4. Arbeitspakete

| ID | Arbeitspaket | Inhalt | Ergebnis | Abnahme |
| --- | --- | --- | --- | --- |
| P04-00 | Sicherung, Analyse und Dokumentation des Masters | Original sichern, SHA-256, Analyse, Vergleich, Modulabgleich, überholte Vorschau kennzeichnen, Vorschau-Server, Galerien, Prüfplan; **F0-Auflagen:** Feldabdeckungsmatrix (AUD-01), deterministischer Testmodus (AUD-02), Versions-Guard (AUD-03), sieben Theme-Referenzen (AUD-04), ID-Namensräume (AUD-05) | Dokumentation und Nachweise dieses Stands | **abgeschlossen** (Dokumentation, keine Implementierung) |
| P04-01 | Planprüfung und Freigabe F0 | unabhängige Prüfung dieses Plans; Owner entscheidet F0 und A-01 bis A-11; Auflagen AUD-01 bis AUD-05 vorbereiten; unabhängige Kontrolle bestätigt F0-Erfüllung | Freigabevermerk | **abgeschlossen** – F0 am 19.12.2026 bestätigt, P04-02 freigegeben (§3.3) |
| P04-02 | Design-Tokens aus dem Master | 7 StarryNight-Schemes (je 23 `--spice-*`, 29 `--fh-*`), DM Sans Regular/Bold inkl. Lizenzhinweis, Abstände, Radien, Schatten, Fokus, Bewegungsstufen; Kontrastprüfung an tatsächlich gerenderten Positionen in allen 7 Themes (A-11, VIS-01, VIS-02) | Token-Modul `packages/design-tokens`, Token-Matrix, Vorschau, Screenshots, Prüfbericht | **abgeschlossen; F2 am 19.12.2026 durch Owner abgenommen** (Grundlage `9d6dd58`; F2-AUD-01..03 erledigt, VIS-02/ACC-07 App-Ebene verpflichtend offen) |
| P04-03 | Scheme- und Bewegungsmechanik | Theme-Auswahlfeld „Design“ mit 7 Schemes, Persistenz, CSS-Spiegelung/Fallback, „Animation an/aus“ inkl. **Persistenz gemäß A-05 Variante B** (dauerhaft speichern und nach Neustart wiederherstellen) über die bestehende Konfigurationsschicht mit Validierung (A-04), `prefers-reduced-motion`, Verhalten gemäß A-09 | Theme-Steuerung mit Tests (F-24, VIS-01) | **F3-Teilabnahme am 20.12.2026 erteilt** (Grundlage `c2ea925`; F3-AUD-01..04 und F3-NK-01/02 akzeptiert; Restrisiken R-01..R-03 nachzuverfolgen; Folgeauflagen F3-FOLLOW-01..03) ([P04-03-Prüfbericht](../reports/phase-04/P04-03-PRUEFBERICHT.md)) |
| P04-04 | Komponentenbibliothek | Button (primär/sekundär/klein/Icon/Suche/Text), Eingabefelder, Auswahl, Schalter, Status-Chip, Pill, Favoritenstern, Karten, Kacheln, Kategorie-/Register-Schaltfläche, Flyout, Dialog, Toast, Hinweisbox, Leerzustand, Kennzahlen, Listen/Tabellen, Ansichtsumschalter, Datei-Upload | wiederverwendbare Komponenten inkl. Tests | **abgeschlossen; F3-Abnahme am 20.12.2026 durch Owner erteilt (Grundlage `d1dd798`), PR #24 in `main` gemergt (Merge-Commit `10b7990`)** ([P04-04-Prüfbericht](../reports/phase-04/P04-04-PRUEFBERICHT.md), [Komponentenmatrix](../reports/phase-04/KOMPONENTENMATRIX.md)) |
| P04-05 | StarryNight und Animationen | Himmelverlauf, Canvas-Sterne (`ceil(w×h/4000)`, DPR), 4 Twinkle-Ebenen, Glows, 4 WAAPI-Sternschnuppen, Pause bei verborgenem Tab, ResizeObserver, Schalter, reduzierte Bewegung; Leistungsmessung nach §6; **deterministischer Testmodus AUD-02** (Seed, Animationen bei definierter Zeit eingefroren, keine Änderung am regulären Erscheinungsbild) für Screenshot-Vergleiche | Animationsbausteine, `reports/phase-04/animation-budget.json`, deterministischer Screenshot-Nachweis | **umgesetzt und als Draft-PR vorgelegt; unabhängige Kontrolle und F4-Abnahme ausstehend; P04-06+ gesperrt** ([P04-05-Prüfbericht](../reports/phase-04/P04-05-PRUEFBERICHT.md)) |
| P04-06 | Rahmen, Navigation und Suche | Horizontale Kopfleiste mit Marke, 6 Hauptnavigationseinträge, 3 Flyouts (9/6/2 Einträge, Hover/Klick/Pfeiltaste/Escape/Schleier), Brotkrume, Kopfzeile „DESIGNVORSCHAU“ + „Suchen Strg K“, Fußzeile **mit dynamischer Version (AUD-03)**, Globalsuche (49 Ziele, max. 25 Treffer), Alt+1…Alt+5, Fokusführung, barrierefreier Skip-Link nach A-06 (ohne Änderung des regulären Erscheinungsbilds) | Navigationsrahmen mit Tests (VER-01 bis VER-05) | Owner (F4) |
| P04-07 | Modulverwaltung, Favoriten und Detailseiten | Katalog (33 Module, Binding-Daten gemäß A-01, alle 521 Katalogfelder gemäß [Abdeckungsmatrix](../reports/phase-04/FELDABDECKUNGSMATRIX.md) berücksichtigen, Zusammenfassung 24/9, Kategorienleiste, Suche/Status/Sortierung, Karten-/Listenansicht), Favoriten (Fokus bleibt erhalten, Persistenz), 33 Detailseiten mit 105 Registern, 24 Beispielschaltern in 4 Modulen, Standardschalter, Entwurf/Speichern/Zurücksetzen über bestehende Konfigurationsschicht mit Validierung (A-04), Seitenkarten und Querverweise; **tatsächliche Modulstatus anzeigen, simulierte Zustände eindeutig kennzeichnen (A-02)** | Katalog, Favoriten und Detailansichten; Feldabdeckung 521/521 nachgewiesen | Owner (F4) |
| P04-08 | Bot-Profil-Editor, Serververwaltung, Halo, Studios, Accounts, System | Bot-Profil (5 Register, 6 Assets, Validierung, Vorschau, Speichern), Serververwaltung (9 Register inkl. Aufbewahrung 1–3650), Halo-Testlabor (DE/EN, 100er-Limit, Offline-Antwort), Embed Studio (6 Vorlagen × DE/EN), Website Studio (100/75/45 %), Account-Verwaltung, System & Diagnose | Offline-Ansichten mit Tests | Owner (F4) |
| P04-09 | Barrierefreiheit, Tastatur, Responsive und praktische Prüfungen | sichtbarer Fokus, Rollen/Beschriftungen, Dialogfokus, Tastaturbedienung, Zoom 100–200 %, Responsive-Matrix 380–1920 px (inkl. 600 px zweispaltig), T-01/T-02 (Tray, echte DPI 125/150 %) nach §5; **AUD-03:** Build-, Verbindungs- und Datenstatus korrekt aus Laufzeitquellen anzeigen | Prüfprotokoll und Korrekturen | Owner (F6) |
| P04-10 | Einbau in die Anwendung | Übernahme der freigegebenen Bausteine und Ansichten in `apps/desktop` auf einem Feature-Branch; bestehende Architektur, Sicherheitsleitplanken (CSP, Allowlist, Kommandos, kein Netzwerk), keine Discord-/Engine-Aktionen; Tests, Typprüfung, Build, Doku | eingebaute, geprüfte Bausteine | Owner je Abschnitt (F5) |
| P04-11 | Visueller Vergleich und QA-Abschluss | Pixel-/Screenshot-Vergleich gegen den Master (VIS-01 bis VIS-08, S-01 bis S-06) im deterministischen Testmodus (AUD-02), Funktions-, Responsive-, Barrierefreiheits-, Leistungs- (P-01 bis P-08) und Sicherheits-/Regressionstests (SEC-01 bis SEC-12) nach [Prüfplan](FHCC-5.0-PHASE-04-PRUEFPLAN.md); Abweichungen nur mit Freigabebezug | `visual-diff.json`, App-Screenshots, Prüfprotokolle | Owner (F7) |
| P04-12 | Abschluss Phase 04 | Abschlussbericht, Nachweise, offene Punkte, Aktualisierung von Entwicklungsplan, Funktionsmatrix und Changelog; **AUD-01:** Funktionsmatrix-Detaillisten der 19 nur auszugsweise dokumentierten Module nachziehen und Feldtypen/Validierungen aus Phase 06 in die Abdeckungsmatrix zurückschreiben | Abschlussbericht Phase 04, aktualisierte Abdeckungsmatrix | Owner (F7) |

## 5. Offene praktische Prüfungen (T-01, T-02)

Diese Prüfungen wurden in Phase 03 **nicht** durchgeführt und bleiben bis zur
Durchführung ausdrücklich offen (O-14). Sie sind feste Aufgaben in P04-09
(Prüfplan D-01 bis D-04). Sie blockieren die Dokumentationsarbeit nicht, wohl
aber die Abnahme der betroffenen Desktop-Bausteine.

| ID | Prüfung | Vorgehen | Nachweis | Status |
| --- | --- | --- | --- | --- |
| T-01 | Tray-Sichtprüfung (Symbol und Menü) | Release-EXE starten, Fenster in den Tray schließen, Symbol und Menü mit eigenen Augen prüfen: Anzeigen, Ausblenden, Beenden; Ergebnis und Abweichungen notieren | manuelles Prüfprotokoll, Screenshot des Tray-Menüs | **offen** |
| T-02 | Echte Windows-DPI-Skalierung 125 % und 150 % | Auf einem Testdisplay oder nach ausdrücklicher Owner-Freigabe an der Anzeigeskalierung: 125 % und 150 % einstellen, App starten, Fenster, Dialoge, Texte, Fokus und Klickziele prüfen; danach Einstellung zurückstellen | Prüfprotokoll mit Aufnahmen je Skalierung; Abgleich mit den WebView-Zoom-Aufnahmen aus Phase 03 | **offen** |

Regeln für T-01 und T-02:

- Keine Änderung von Systemeinstellungen ohne vorherige Zustimmung des Owners.
  Die Einstellung der Anzeigeskalierung wird nur für die Prüfung und nur
  durch den Owner oder mit seiner ausdrücklichen Freigabe vorgenommen und
  danach zurückgestellt.
- Keine Installation der App; die lokale Release-EXE aus dem Build genügt.
- Getestet wird mit isolierten Testdaten; die produktive FHCC-4.2-Installation
  bleibt unberührt.
- Bis zum Abschluss beider Prüfungen bleibt O-14 in
  [FHCC-5.0-OFFENE-PUNKTE.md](FHCC-5.0-OFFENE-PUNKTE.md) offen. Ein
  erfolgreicher Build oder Screenshot ersetzt die praktische Prüfung nicht.
- Die 390-/380-px-Prüfungen des Masters liefen nur über CDP-Emulation
  (F-RESP-01); eine Aussage zur echten OS-Skalierung ist damit nicht getroffen.

## 6. Leistungsbudget für Animationen (P04-05)

Die Budgets gelten für den Release-Build der Anwendung (Tauri 2, WebView2)
unter Windows 11 auf dem Referenzsystem aus Phase 02 (Ryzen 9 PRO 8945HS,
64 GB RAM, Radeon 780M, 2560 × 1440 bei 100 % Skalierung). Messbedingungen:
Fenster 1280 × 820 sichtbar im Vordergrund, 10 s Aufwärmzeit, dann 60 s
Messfenster, drei Läufe, Median. Jede Kennzahl wird mit „Animationen an“ und
„Animationen aus“ (A/B) gemessen. Die Vorschau-Datei ist ein statisches
Entwurfsmittel und nicht Gegenstand dieser Messung. (Im Master heißt der
Schalter „Animation an/aus“; die Messung nutzt dessen App-Umsetzung.)

| Kennzahl | Messverfahren | Budget „Animationen an“ | Budget „Animationen aus“ |
| --- | --- | --- | --- |
| CPU-Auslastung (Summe aller App-Prozesse) | Windows-Zähler `\Process(*)\% Processor Time` für die App-PIDs, 1-s-Proben; zusätzlich WebView2-Renderer | Durchschnitt ≤ 2,0 % (eines Kerns), P95 ≤ 5,0 % | Durchschnitt ≤ 0,5 % |
| Arbeitsspeicher (Working Set, Summe App-Prozesse) | `\Process(*)\Working Set` bzw. `scripts/measure-process-tree.ps1`; zusätzlich 1-h-Soak | Zuwachs gegenüber „aus“ ≤ 20 MB; absoluter Leerlauf ≤ 450 MB; kein Wachstum > 5 MB/h | absoluter Leerlauf ≤ 450 MB |
| GPU-Speicher (dediziert, Summe App-Prozesse) | `\GPU Process Memory(*)\Dedicated Usage` für die App-PIDs | Zuwachs gegenüber „aus“ ≤ 30 MB; absolut ≤ 250 MB | absolut ≤ 250 MB |
| GPU-Auslastung | `\GPU Engine(*)\Utilization Percentage` für die App-PIDs, Summe aller Engines | Durchschnitt ≤ 5,0 %, P95 ≤ 15 % | Durchschnitt ≤ 1,0 % |
| Bildrate Sternenhimmel | `requestAnimationFrame`-Messung über 5 s (Verfahren wie Phase 02 `animation`) | Durchschnitt ≥ 55 fps; Frame-P95 ≤ 20 ms; Frames > 50 ms ≤ 1 % | entfällt |
| Reaktion der Oberfläche | bestehende Benchmark-Suite (Dialog, Theme, Akzent) | Median höchstens +10 ms gegenüber „aus“ | Referenzwert |
| Reduzierte Bewegung | `prefers-reduced-motion: reduce` und Schalter „Animationen: aus“ | Animation vollständig aus; Werte wie „aus“ | – |
| Ausgeblendet oder minimiert | 60 s im Hintergrund | Animation pausiert; CPU ≤ 0,5 %, GPU ≤ 1,0 % | CPU ≤ 0,5 %, GPU ≤ 1,0 % |

Regeln:

- **Nachweis:** P04-05 legt die Rohwerte je Lauf, den Median, die Umgebung und
  den Soll-Ist-Vergleich in `reports/phase-04/animation-budget.json` ab. Der
  Bericht wird in die Abnahme F4 einbezogen.
- **Überschreitung:** Wird ein Budget überschritten, wird der Effekt vereinfacht
  (weniger Sterne, niedrigere Bildrate, Pause bei ausgeblendetem Fenster). Ist
  das Budget danach noch überschritten, bleibt der Effekt standardmäßig aus,
  bis eine Lösung innerhalb des Budgets vorliegt. Jede Vereinfachung gegenüber
  dem Master ist eine Abweichung nach A-08 und nur nach gesonderter Owner-Freigabe zulässig.
- **Referenz Phase 02:** Die damaligen Prototypen lagen im Leerlauf mit
  Animation bei 31,7 % (Electron) und 34,6 % (Tauri) CPU sowie 390,7 MB (Tauri)
  Arbeitsspeicher. Diese Werte sind die Ausgangslage, nicht der Zielwert.
- **Stand:** Die Budgets sind verbindlich. Die Messung der
  Phase-04-Implementierung steht aus (NP-01) und ist vor der Abnahme F4
  nachzuholen. Für den Master wurden keine Leistungsmessungen durchgeführt.

## 7. Verbindliche Owner-Entscheidungen (A-01 bis A-11)

Die Entscheidungen des Owners vom 19.12.2026 sind **verbindlich** und gelten
für die gesamte Phase-04-Planung und -Umsetzung. Sie sind die einzigen
zulässigen Abweichungen vom Master; weitere Abweichungen bedürfen einer
eigenen Freigabe. Der Master wird nicht geändert.

| ID | Thema | Begründung | Verbindliche Regelung | Status (19.12.2026) |
| --- | --- | --- | --- | --- |
| A-01 | Modulmetadaten | Master weicht vom verbindlichen Funktionskatalog ab: 3 Titel, 31 Gruppen, 31 Felderzahlen (458 statt 521), 33 Beschreibungen; Einzelheiten [Modulabgleich](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) | Modulmetadaten aus dem verbindlichen Funktionskatalog übernehmen; Gestaltung bleibt wie im Master; **alle 33 Module und 521 Katalogfelder** berücksichtigen ([Abdeckungsmatrix](../reports/phase-04/FELDABDECKUNGSMATRIX.md)) | **freigegeben** |
| A-02 | Modulstatus | Master zeigt statisch 24 Aktiv / 9 Inaktiv aus der Vorschau | Tatsächliche Modulstatus in der späteren Anwendung anzeigen; simulierte Zustände eindeutig kennzeichnen | **freigegeben** |
| A-03 | Legacy-CSS-Schichten | Die Datei enthält tote, nicht erreichbare Schichten (linke Sidebar, Hell-Regeln, ungenutzte `scheme-grid`-Stile) | Nicht erreichbaren und ungenutzten Legacy-CSS-Code nicht portieren | **freigegeben** |
| A-04 | Speicherung | Der Master nutzt `localStorage`-Schlüssel (`fhcc.designE.*`, `fhcc.starrynight.scheme`) für die Vorschau | Speicherung über die bestehende App-Konfigurationsschicht mit entsprechender Validierung | **freigegeben** |
| A-05 | Bewegungsschalter | F-ANIM-01: Der Master speichert „Animation an/aus“ nicht | **Variante B:** Animationseinstellung dauerhaft speichern und nach einem Neustart wiederherstellen | **freigegeben (Variante B)** |
| A-06 | Skip-Link | F-A11Y-02: Der Master hat keinen Sprunglink zum Hauptinhalt | Barrierefreien Skip-Link ergänzen, ohne das reguläre Erscheinungsbild zu verändern | **freigegeben** |
| A-07 | Drittteil-Lizenzen | DM Sans (SIL OFL 1.1), StarryNight (MIT) und Shooting Star (MIT) sind im Master eingebettet | Sämtliche erforderlichen Drittanbieter-Lizenzhinweise vollständig mitführen; Projektlizenz bleibt O-11 | **freigegeben** |
| A-08 | Animationsbudget | Bei Überschreitung des Budgets (§6) kann der Effekt vereinfacht werden müssen | Konkrete visuelle Animationsänderungen ausschließlich nach gesonderter Owner-Freigabe; Messung nach §6 | **bedingt freigegeben** |
| A-09 | Kein Hellmodus | F-THEME-01: Hell/Dunkel-Schalter existiert nicht; `data-theme="light"` ist toter Code | Alle sieben originalen StarryNight-Themes übernehmen (Base, Cotton Candy, Forest, Galaxy, Orange, Sky, Sunrise); kein zusätzlicher Hellmodus in Phase 04 | **freigegeben** |
| A-10 | Umfang und Datenquellen | Der Master ist offline/statisch; die App muss ihre Architektur behalten | Vollständige Offline-Designumsetzung entsprechend der bestehenden Architektur und Phasenplanung; echte Engine-/Discord-Daten und Modulfunktionen folgen in Phase 06/07; keine Discord-Aktionen in Phase 04 | **freigegeben** |
| A-11 | Kontrastprüfung | Gradient-Endpunkt-Rechnung in Galaxy/Orange/Sky unter 4,5:1; gerenderte Positionen im Master bestehen ([Analyse §3.2](FHCC-5.0-DESIGN-MASTER-ANALYSE.md), [Theme-Referenz](../reports/phase-04/THEME-REFERENZ.md)) | Kontrastprüfung an tatsächlich gerenderten Positionen in **allen sieben Themes** durchführen; Nachweis je Theme, Grenze 4,5:1 normal / 3:1 groß; Ergebnis offen (VIS-02, ACC-07) | **verpflichtend** |

## 8. Übernommene offene Punkte und Befunde

| Quelle | Punkt | Umgang in diesem Plan |
| --- | --- | --- |
| Owner-Freigabe 19.12.2026 | Designrichtung F1 erteilt; Plan und Abweichungen vor Implementierung freigeben | F0 ergänzt; F1 dokumentiert |
| Bedingte F0-Freigabe 19.12.2026 | Owner-Entscheidungen A-01 bis A-11; Auflagen AUD-01 bis AUD-05; Implementierung bis Kontrollbestätigung gesperrt | §3.1, §3.2, §7; [F0-Abschlussbericht](../reports/phase-04/F0-ABSCHLUSSBERICHT.md) |
| AUD-01 | 521 Katalogfelder einzeln abdecken; fehlende Metadaten dokumentieren | [FELDABDECKUNGSMATRIX.md](../reports/phase-04/FELDABDECKUNGSMATRIX.md), `feldabdeckung.json`; Metadatenlücken Phase 06 übergeben |
| AUD-02 | Deterministischer Testmodus für visuelle Vergleiche | Testmodus in `check-design-master.mjs` (Seed 20261219, 1250 ms), Prüfplan §6.1, VIS-03/VIS-04 |
| AUD-03 | Keine feste Master-Version in der neuen App; zentrale Versionsquelle | §3.2, Prüfplan VER-01 bis VER-05; Guard `check-version-policy.mjs` 4/4 ausführbar, VER-05 offen |
| AUD-04 | Alle sieben Themes visuell dokumentieren (Cotton Candy, Forest, Orange ergänzt) | 25 Referenzaufnahmen, [THEME-REFERENZ.md](../reports/phase-04/THEME-REFERENZ.md) |
| AUD-05 | Eindeutige Prüf-/Referenz-IDs; V-02-Mehrdeutigkeit beseitigen | VIS-01..VIS-08 (Prüfplan); V-01..V-44 bleibt Designvergleich; Prüfplan §1.1 |
| Master-Analyse | Modulmetadaten weichen vom Funktionskatalog ab | A-01, [Modulabgleich](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) |
| Befund F-ANIM-01 | Bewegungsschalter nicht persistent | A-05, Prüfpunkt F-24 |
| Befund F-THEME-01 | Kein Hellmodus; toter Hell-Zweig | A-03, A-09 |
| Befund F-A11Y-02 | Kein Skip-Link | A-06, Prüfplan ACC-03 |
| Befund F-RESP-01 | 390/380 px nur CDP-emuliert | T-02, Prüfplan D-01/D-02 (offen) |
| P04-F01 | Fokus bleibt beim Favoritenwechsel erhalten | Qualitätsregel übernommen; Master-Baseline MOD-03 bestanden, App-Prüfung F-06 offen |
| P04-F02 | Keine Hintergrund-Navigation per Kürzel bei offenem Dialog | Qualitätsregel übernommen; Master-Baseline KEY-02/KEY-04 bestanden, App-Prüfung F-04/F-15 offen |
| P04-F03 | Leistungsbudget für Animationen | Budgets wortgleich in §6 erhalten; Messung P-01 bis P-08 offen (NP-01) |
| P04-F04 | 33 Module gegen Funktionskatalog abgleichen | Für den Master mit Abweichungen wiederholt; A-01; Prüfung F-21 offen |
| T-01, T-02 (O-14) | Tray-Sichtprüfung, echte Windows-DPI-Skalierung | §5, Prüfplan D-01 bis D-04; bleiben offen |
| O-04 | Designabnahme je Abschnitt | Gates F2 bis F5 |
| NP-01 bis NP-06 | Leistung, DPI, Tray, Screenreader, Pixelvergleich, Penetrationstest | Prüfplan §5.2 und §6; ausdrücklich nicht bestanden |
| Frühere Leitplanken | Vorschau nur synthetisch, keine produktive Wirkung, keine Systemänderung | §2, §10; Prüfplan SEC-12 |

## 9. Tests und Nachweise

Der vollständige Prüfplan mit IDs, Status und Nachweisen steht in
[FHCC-5.0-PHASE-04-PRUEFPLAN.md](FHCC-5.0-PHASE-04-PRUEFPLAN.md). Kurz:

| Nachweis | Inhalt | Stand |
| --- | --- | --- |
| Master-Baseline | 51/51 Prüfungen, 4 Befunde, 25 Referenzaufnahmen (7 Themes), deterministischer Testmodus, Kontrast- und Responsive-Daten | **bestanden** |
| Modulabgleich | 33 Module, Abweichungen A-01 | **erledigt** |
| Feldabdeckung (AUD-01) | 521/521 Felder, 33 Module, 0 Duplikate, 0 unzugeordnet; 19 Matrix-Auszüge offen dokumentiert | **erledigt** (Matrix); Feldtypen/Validierung Phase 06 |
| Versionsrichtlinie (AUD-03) | `check-version-policy.mjs`: 4/4 ausführbare Prüfungen bestanden, VER-05 offen; Version 0.3.0, 0 fest verdrahtete Master-Treffer | **Guard bestanden**; App-Umsetzung offen (VER-05) |
| Theme-Referenzen (AUD-04) | 25 Aufnahmen, 7 Themes, Kontrastwerte und Befunde | **erledigt** ([THEME-REFERENZ.md](../reports/phase-04/THEME-REFERENZ.md)) |
| ID-Namensräume (AUD-05) | VIS-01 bis VIS-08 (Prüfplan), V-01 bis V-44 (Designvergleich) | **erledigt** |
| Visueller Vergleich/Pixelvergleich | VIS-01 bis VIS-08, S-01 bis S-06 | offen (App) |
| Funktions-/Interaktionstests | F-01 bis F-24 | Master-Baseline bestanden; App offen |
| Responsive | R-01 bis R-06 | Master-Baseline bestanden; App offen |
| Windows-DPI/Tray | D-01 bis D-04, T-01/T-02 | **nicht durchgeführt** |
| Barrierefreiheit/Tastatur | ACC-01 bis ACC-12 | Grundprüfung bestanden; Screenreader nicht durchgeführt |
| Leistungsbudget | P-01 bis P-08, `animation-budget.json` | **nativ gemessen (Release-EXE): 11/21 Prüfungen bestanden, 10 überschritten/nicht erfüllt** (P-01, P-04, P-05-p95, P-07-CPU, P-08-Minimierung; P-02/P-03 kurzfristig bestanden, 1-h-Soak offen; P-06-Teil bestanden) – offen ausgewiesen, keine eigenmächtige Vereinfachung (A-08) |
| Sicherheit/Regression | SEC-01 bis SEC-12, `npm run verify:phase03`, CI | statische Master-Prüfung bestanden; App offen |

## 10. Technische Leitplanken und Risiken

- Tokens, Komponenten und Ansichten werden im bestehenden Monorepo gepflegt
  (React/TypeScript, Vite, Vitest); keine parallele Gestaltung. Die
  Master-Datei bleibt unveränderte Referenz, bis ein Abschnitt in
  `apps/desktop` freigegeben und eingebaut ist.
- Keine neue Laufzeitabhängigkeit mit wesentlicher Auswirkung ohne
  Einzelvorschlag (O-10). Die Schrift DM Sans wird als lokale Ressource
  eingebunden; keine externen Schriftserver, keine Netzwerkaufrufe.
- Alle Ansichten bleiben ohne Engine und ohne Netzwerk bedienbar. Keine
  Discord-Aufrufe, keine Telemetrie, keine Tokens.
- Offline-, simulierte und veraltete Werte werden direkt an der Anzeige
  gekennzeichnet (Master: „DESIGNVORSCHAU“, „Offline-Designvorschau“,
  „Datenstand: 18.12.2026 · keine Live-Verbindung“).
- Tests werden ergänzt, nicht abgeschwächt. Vor jedem Commit läuft der
  Secret-Scan; die CI bleibt grün (Ubuntu und Windows).

| Risiko | Auswirkung | Gegenmaßnahme |
| --- | --- | --- |
| Abweichung zwischen Master und App-Implementierung | Vertrauensverlust, Doppelarbeit | Tokens einmal aus dem Master ableiten; Pixel-/Screenshot-Vergleich VIS-01 bis VIS-08 im deterministischen Testmodus, Abnahme je Abschnitt |
| Nicht freigegebene Abweichung schleicht sich ein | Verstoß gegen Owner-Regel | A-01 bis A-11 sind entschieden; jede weitere Abweichung (insbesondere Animationsänderungen nach A-08) begründet, dokumentiert, vorab freigegeben |
| Modulmetadaten-Konflikt (A-01) | falsche Erwartung an Phase 06 | entschieden: Binding-Daten als Datenquelle, Master als Gestaltung; 521-Felder-Abdeckungsmatrix als Nachweis |
| Fehlende Feldtypen/Validierungen im Katalog (AUD-01) | Lücke zwischen visueller und fachlicher Umsetzung | in Matrix offen ausgewiesen; Erhebung und Typisierung in Phase 06, Funktionsmatrix-Detaillisten nachziehen (P04-12) |
| Feste/erfundene Versions- oder Statusangaben (AUD-03) | falsche Laufzeitinformation | zentrale Versionsquelle/App-Info; Guard `check-version-policy.mjs`; Verbindungs-/Datenstatus nur aus tatsächlichem Zustand |
| Zufällige Sternenpositionen/Animationen verfälschen Pixelvergleiche (AUD-02) | nicht reproduzierbare Abweichungen | deterministischer Testmodus (Seed 20261219, 1250 ms); keine Änderung am regulären Master |
| Mehrdeutige Prüf-IDs (AUD-05) | Verwechslung Designvergleich/Prüfplan | Namensräume VIS (Prüfplan) und V (Designvergleich) getrennt; Prüfplan §1.1 |
| Großer Umfang (33 Detailseiten, 105 Register, Editoren) | Verzögerung, unvollständige Umsetzung | Arbeitspakete P04-06 bis P04-08; Register vollständig aus Master ableiten; Prüfung F-07 |
| Kontrast über dem Himmelverlauf an anderer Position | schlechte Lesbarkeit in Galaxy/Orange/Sky | VIS-02 an gerenderter Position messen; bei Bedarf vorab freigegebene Korrektur |
| Animation belastet CPU/RAM/GPU | schlechtere Ressourcenwerte | Budget §6, Messung P-01 bis P-08 vor F4; A-08 für Vereinfachungen |
| DPI-/Tray-Prüfung wird übersehen | ungeprüfte Desktop-Bausteine | T-01/T-02 mit Gate F6 |
| Unbemerkte private Daten in Aufnahmen/Dateien | Sicherheitsverstoß | ausschließlich synthetische Daten, Secret-Scan, Sichtprüfung, keine privaten Pfade in Textdateien |
| Alte Vorschau wird versehentlich weiterverwendet | falsche Gestaltung | Banner „Überholt“ in Vorschau und Berichten; Prüfplan und Plan nennen ausschließlich den Master |

## 11. Nächster Schritt

1. Die unabhängige Kontrolle prüft **P04-04 – Komponentenbibliothek** anhand
   des [P04-04-Prüfberichts](../reports/phase-04/P04-04-PRUEFBERICHT.md), der
   [Komponentenmatrix](../reports/phase-04/KOMPONENTENMATRIX.md), der
   Nachweise und der Screenshots; der Owner entscheidet anschließend über die
   **Abnahme der Komponenten**. Ein Commit/Pull-Request/CI-Nachweis zu P04-04
   liegt noch nicht vor und wird gesondert beauftragt.
2. **P04-05 und sämtliche nachfolgenden Arbeitspakete bleiben bis zur
gesonderten Owner-Freigabe gesperrt.**
3. **Verbindlich nachzuverfolgen:** F3-FOLLOW-01 (serverseitige Absicherung
   bei identischer Revision vor produktiver Modulkonfigurationsspeicherung)
   und F3-FOLLOW-02 (deterministische Tests für Backup-Zwischenfehler,
   parallele Speichervorgänge und Verbindungsabbrüche vor produktiver Freigabe
   der Konfigurationsarchitektur); F3-FOLLOW-03 ist umgesetzt.
4. VIS-02/ACC-07 an späteren App-Positionen sowie VIS-01 bis VIS-08 auf
   Komponenten-/App-Ebene bleiben verpflichtend offen und werden in den
   folgenden Arbeitspaketen nachgewiesen; kein Gate wird übersprungen oder
   eigenständig als abgeschlossen markiert.

Die klickbare Vorschau auf Grundlage der Originaldatei, die Referenzaufnahmen
und die Vergleichsgalerie sind über `node scripts/serve-design-master.mjs`
unter `http://127.0.0.1:4176/` erreichbar. Es gelten weiterhin die Regeln aus
[AGENTS.md](../AGENTS.md).
