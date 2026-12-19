# FHCC 5.0 – Prüfplan Phase 04

Stand: 19.12.2026 · Phase 04, Entwurfsphase · **keine Implementierung** ·
Bezug: [verbindlicher Design-Master](../design/design-master/README.md),
[überarbeiteter Phase-04-Plan](FHCC-5.0-PHASE-04-PLAN.md)

Dieser Prüfplan legt fest, wie Phase 04 gegen den verbindlichen Design-Master
geprüft wird. Er trennt streng zwischen **bestandenen Prüfungen des
Referenzstands** (Master-Baseline), **Befunden**, **offenen Prüfungen** und
**nicht durchgeführten Prüfungen**. Nichts gilt als bestanden, solange kein
nachvollziehbarer Nachweis vorliegt. Die Implementierung der App ist erst
nach Freigabe F0 (unabhängige Prüfung des Plans und Owner-Freigabe) erlaubt;
alle Prüfungen der späteren App stehen daher auf **offen**.

## 1. Statusregeln

| Status | Bedeutung |
| --- | --- |
| **bestanden** | Prüfung wurde ausgeführt, Nachweis liegt im Repository und ist in diesem Plan verlinkt |
| **Befund** | beobachtete Abweichung oder Grenze; als Befund dokumentiert, nicht stillschweigend korrigiert |
| **offen** | Prüfung ist geplant, aber noch nicht ausgeführt (z. B. weil die Implementierung nicht freigegeben ist) |
| **nicht durchgeführt** | Prüfung wurde nicht ausgeführt und ist ausdrücklich **nicht** als bestanden gewertet |
| **abgelehnt/entfällt** | nur nach dokumentierter Owner-Entscheidung |

Grundregeln:

- Ein Screenshot, Build oder Probelauf ersetzt keine praktische Prüfung.
- Eine Prüfung ohne verlinkten Nachweis wird nicht als bestanden geführt.
- Befunde und technisch notwendige Abweichungen werden vorab zur Freigabe
  vorgelegt (A-01 bis A-10 im [Plan](FHCC-5.0-PHASE-04-PLAN.md) §7); sie
  werden nicht eigenmächtig in den Master eingearbeitet.
- Der Master bleibt unverändert (SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`).
- Alle Testdaten sind synthetisch. Keine Discord-Aufrufe, keine Tokens, keine
  produktiven Daten, keine Systemänderungen (DPI, Energie, Registry) ohne
  ausdrückliche Owner-Freigabe.

## 2. Prüfgegenstände und Nachweise

| Gegenstand | Pfad | Rolle |
| --- | --- | --- |
| Design-Master | [design-master/HTML](../design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html) | verbindliche Referenz, unverändert |
| Master-Dokumentation | [design-master/README.md](../design/design-master/README.md) | Integrität, Öffnen, Befunde |
| Vollständige Analyse | [FHCC-5.0-DESIGN-MASTER-ANALYSE.md](FHCC-5.0-DESIGN-MASTER-ANALYSE.md) | Layout, Farben, Typografie, Icons, Modulkarten, Animationen, Interaktionen, Responsive, alle JS-Funktionen |
| Designvergleich | [DESIGNVERGLEICH.md](../reports/phase-04/DESIGNVERGLEICH.md) | Master ↔ überholte Vorschau, alle Abweichungen |
| Modulabgleich | [MODUL-ABGLEICH-DESIGN-MASTER.md](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) | 33 Module gegen Registry/Funktionsmatrix |
| Maschinelle Master-Nachweise | [design-master-checks.json](../reports/phase-04/design-master-checks.json) | 50 Prüfungen, 4 Befunde, 6 nicht durchgeführt, Kontrast- und Responsive-Daten |
| Modulabgleich (JSON) | [design-master-module-alignment.json](../reports/phase-04/design-master-module-alignment.json) | 33 Zeilen, Abweichungszusammenfassung |
| Referenzaufnahmen Master | [Galerie](../reports/screenshots/design-master/index.html), [manifest.json](../reports/screenshots/design-master/manifest.json) | 22 PNG aller geprüften Zustände |
| Vergleichsgalerie | [designvergleich/index.html](../reports/screenshots/designvergleich/index.html) | Paare überholte Vorschau ↔ Master |
| Historische Vorschau | [phase04-preview/README.md](../design/phase-04-preview/README.md) | überholt, nur Historie |
| Später: App-Nachweise | `reports/phase-04/implementation-*.json`, `reports/screenshots/phase04-app/` | vorgesehen, noch nicht vorhanden |

Reproduktion der Master-Baseline:

```bash
node scripts/check-design-master.mjs          # ~2–3 min, Chrome Headless via CDP
node scripts/audit-design-master-modules.mjs
node scripts/serve-design-master.mjs          # Vorschau + Galerien auf 127.0.0.1:4176
```

## 3. Prüfübersicht

| Bereich | Master-Baseline | Spätere App-Implementierung | Nachweis |
| --- | --- | --- | --- |
| Visueller Vergleich / Pixelvergleich | Referenzaufnahmen erstellt; Pixelvergleich gegen App **offen** | **offen** (V-01 bis V-08) | 22 Referenz-PNG; später `visual-diff.json` |
| Screenshot-Vergleiche | 22 Master-Aufnahmen + 5 Vergleichspaare **bestanden** (Sichtprüfung); App-Aufnahmen **offen** | **offen** (S-01 bis S-06) | Galerien, Manifest |
| Funktions- und Interaktionstests | 50/50 Prüfungen **bestanden**; 4 Befunde | **offen** (F-01 bis F-24) | `design-master-checks.json` |
| Responsive Darstellung | Matrix 9 × 11 Breiten **bestanden** (380–1920 px) | **offen** (R-01 bis R-06) | `responsive` in JSON, Aufnahmen |
| Windows-DPI-Skalierung | **nicht durchgeführt** (NP-02, T-02) | **offen** (D-01 bis D-04) | später Prüfprotokoll |
| Barrierefreiheit und Tastatur | Grundprüfung **bestanden** (A11Y-01, KEY-01 bis KEY-05); Skip-Link fehlt (F-A11Y-02); Screenreader **nicht durchgeführt** (NP-04) | **offen** (ACC-01 bis ACC-12) | JSON, später Prüfprotokoll |
| CPU-, RAM- und GPU-Auslastung | **nicht durchgeführt** (NP-01) | **offen** (P-01 bis P-08) | später `animation-budget.json` |
| Sicherheits- und Regressionstests | statische Prüfung **bestanden** (NET-01, NET-02, STA-02); App-Härtung **offen** (NP-06) | **offen** (SEC-01 bis SEC-12) | JSON, CI, Secret-Scan |

## 4. Bestandene Prüfungen der Master-Baseline

Alle 50 Prüfungen wurden mit Chrome 159.0.8154.112 Headless (CDP), lokaler
Datei, frischen Profilen und Emulation von `prefers-reduced-motion`
(`no-preference` und `reduce`) ausgeführt. Ergebnis: **50 bestanden,
0 fehlgeschlagen, 4 Befunde, 6 nicht durchgeführte Prüfungen**. Nachweise:
[design-master-checks.json](../reports/phase-04/design-master-checks.json),
Aufnahmen unter [reports/screenshots/design-master/](../reports/screenshots/design-master/index.html).

| Prüfgruppe | Einzelprüfungen | Ergebnis | Inhalt (Kurzform) |
| --- | --- | --- | --- |
| STA-01 bis STA-06 | 6 | bestanden | SHA-256/Größe der Originaldatei; keine Netzwerkprimitive/externen Ressourcen; 33 Module, 7 Schemes, 36 Icons, 93 Funktionen + 24 Arrow-Consts; Lizenzhinweise im Original; Token-Struktur der Schemes; 6 Gruppen mit 33 Modulen |
| KON-01, KON-02 | 2 | bestanden | Token-Kontrast auf Panel-, Zeilen- und Bedienelementen ≥ 4,5:1 in allen 7 Schemes; gerenderter Text über dem Himmel ≥ 3:1 (groß) / 4,5:1 (normal) an den geprüften Positionen (kleinster Wert Sky Hero-Status 4,87:1) |
| UI-01 bis UI-05 | 5 | bestanden | Titel/Sprache/Marke/Navigation/Kopf-/Fußzeile; 6 Hauptnavigationseinträge; Hero, 4 Kennzahlen, Offline-Kennzeichnung; Sternenhimmel standardmäßig aktiv (Canvas, 4 Twinkle-Ebenen, Glows, 4 Sternschnuppen); kein waagerechter Überlauf bei 1440 × 900 |
| ANIM-01 bis ANIM-03 | 3 | bestanden | Schalter stoppt/startet Meteore und Twinkle; Schalter wird nicht gespeichert (Befund F-ANIM-01); `prefers-reduced-motion` deaktiviert Animation und sperrt den Schalter |
| THEME-01, THEME-02 | 2 | bestanden | Alle 7 Schemes über das Design-Auswahlfeld umschaltbar; Auswahl bleibt nach Neuladen erhalten; Hell/Dunkel-Schalter nicht vorhanden (Befund F-THEME-01) |
| NAV-01 bis NAV-04 | 4 | bestanden | Flyout „Serververwaltung“ (9 Einträge, Hover); Flyout „Module“ per Pfeiltaste/Escape mit Fokus zurück; Navigation „Halo“ mit `aria-current` und Fokus auf Brotkrume; Flyout „Content Studio“ (Embed/Website Studio) |
| KEY-01 bis KEY-05 | 5 | bestanden | Alt+1…Alt+5; Strg+K, Suche „Booster“ → Booster-Rollen, Alt-Kürzel im Dialog gesperrt; Escape schließt nach Animation mit Fokus zurück; 16 Tab-Schritte bleiben im Dialog; sichtbarer Fokus auf den ersten 8 Tab-Stationen |
| MOD-01 bis MOD-05 | 5 | bestanden | Katalog 33 Module/6 Gruppen/24 aktiv/9 inaktiv; Steuerleiste; Favorit mit Fokus- und Speichererhalt; Favoritenfilter/Entfernen/Leerzustand; Suche, Statusfilter, Sortierung A–Z, Listenansicht, Filter zurücksetzen |
| DET-01 bis DET-04 | 4 | bestanden | Detailansicht Booster-Rollen (4 Register, 3 Schalter, Seitenkarten); Speichern lokal persistent; Zurücksetzen verwirft nur Ungespeichertes; Sonder-/Standardmodule (Verify 4, Economy 4, Bildmoderation 8, Allgemein 3 Register) |
| BOT-01 | 1 | bestanden | Bot-Profil-Editor: leerer Benutzername abgelehnt; falscher Bildtyp und 400-KiB-Datei abgelehnt; gültiges PNG übernommen; Speichern und Neuladen |
| SRV-01, SRV-02 | 2 | bestanden | Alle 9 Serververwaltungs-Register rendern; Aufbewahrung lehnt ungültige Werte ab, speichert 30 Tage lokal |
| HALO-01 | 1 | bestanden | Halo-Testlabor: Senden, Sprachwechsel DE/EN mit Fokus, Deaktivieren mit Speicherung |
| STU-01 | 1 | bestanden | Embed Studio: 6 Vorlagen, DE/EN, Live-Vorschau, Entwurf speichern, Vorlagenwechsel mit Fokus |
| WEB-01 | 1 | bestanden | Website Studio: Desktop/Tablet/Mobil (100/75/45 %), `aria-pressed` |
| SYS-01 | 1 | bestanden | Account-Verwaltung und System & Diagnose ohne Zugangsdaten, mit Offline-Hinweis |
| A11Y-01, A11Y-02 | 2 | bestanden | Grundprüfung über 11 Ansichten (benannte Schaltflächen, beschriftete Felder, keine doppelten IDs/ungültigen ARIA); Skip-Link-Prüfung (Ergebnis: nicht vorhanden, Befund F-A11Y-02) |
| RESP-01, RESP-02 | 2 | bestanden | 9 Ansichten × 11 Breiten (380–1920 px) ohne waagerechten Überlauf; Modulraster 600 px zweispaltig (2 × 280 px), 520/390/380 px einspaltig (Container-Query) |
| SHOT-01 | 1 | bestanden | 22 Referenzaufnahmen des unveränderten Masters |
| NET-01, NET-02 | 2 | bestanden | Keine Konsolenfehler/Ausnahmen/externen Netzwerkanfragen im Lauf; keine Zugangsdaten oder Discord-Aufrufe im Skript |

Sichtprüfung der Referenzaufnahmen: Die Aufnahmen 01–22 wurden gesichtet
(Übersicht, Module, Details, Bot-Profil, Serververwaltung, Halo, Studios,
System, Suchdialog, Flyout, Sunrise/Galaxy/Sky, 600 px, 390 px, Booster-Rollen
mobil). Die eingebettete Schrift DM Sans, das Kopfleisten-Layout und die vier
aufgenommenen Schemes (Base, Sunrise, Galaxy, Sky) sind in den Aufnahmen
sichtbar. Die übrigen drei Schemes (Cotton Candy, Forest, Orange) wurden über
Token- und Kontrastprüfung sowie Funktionsumschaltung (THEME-01, KON-01,
KON-02) geprüft, nicht als Referenzaufnahme aufgenommen. Die 600-px-Aufnahme
zeigt die vorgesehene horizontale Scrollleiste der Navigation.

## 5. Befunde und nicht durchgeführte Prüfungen (Master-Baseline)

### 5.1 Befunde

| ID | Befund | Nachweis | Umgang |
| --- | --- | --- | --- |
| F-ANIM-01 | Bewegungsschalter wird nicht gespeichert; nach Neuladen ist Animation wieder an | ANIM-02, [Analyse §11](FHCC-5.0-DESIGN-MASTER-ANALYSE.md) | Entscheidung A-05 (persistieren oder ephemer) |
| F-THEME-01 | Kein Hell/Dunkel-Schalter; `data-theme="light"` ist toter Legacy-Zweig | THEME-01, Analyse §3.2 | Entscheidung A-09 (kein Hellmodus in Phase 04) |
| F-A11Y-02 | Kein Skip-Link zum Hauptinhalt | A11Y-02 | Entscheidung A-06 (unsichtbare Barrierefreiheits-Ergänzung) |
| F-RESP-01 | 390/380 px nur über CDP-Geräte-Emulation geprüft, nicht auf echtem Windows-Display | RESP-01, NP-02 | bleibt als T-02 offen; keine Aussage zur echten OS-Skalierung |
| V-02 (offen) | Reine Gradient-Endpunkt-Rechnung für `page-ink`/`hero-ink` unter 4,5:1 in Galaxy (4,21), Orange (2,48), Sky (1,79); gerenderte Positionen bestehen | KON-02, [Analyse §3.2](FHCC-5.0-DESIGN-MASTER-ANALYSE.md) | in der App an jeder gerenderten Position prüfen (A-11, V-02) |

### 5.2 Ausdrücklich nicht durchgeführte Prüfungen (nicht bestanden)

| ID | Prüfung | Grund | Geplant in |
| --- | --- | --- | --- |
| NP-01 | CPU-, RAM- und GPU-Messung | Master ist statische Referenzdatei; Budgets gelten für Release-Build | P-01 bis P-08 (App) |
| NP-02 | Echte Windows-DPI-Skalierung 125 %/150 % | Systemeinstellung ohne Owner-Freigabe nicht verändert | D-01/D-02, T-02 |
| NP-03 | Tray-Sichtprüfung (Symbol/Menü) | betrifft die gebaute Desktop-App | D-03, T-01 |
| NP-04 | Screenreader-Prüfung (NVDA/Narrator) | kein Screenreader im Prüflauf | A-10 |
| NP-05 | Pixelgenauer Vergleich gegen die spätere Implementierung | Implementierung nicht freigegeben/nicht begonnen | V-01 bis V-08 |
| NP-06 | Penetrationstest/WebView2-Härtung der App | nicht Teil der statischen Referenz | SEC-10, Phase 09 |

## 6. Prüfplan für die spätere App-Implementierung (Status: offen)

Alle folgenden Prüfungen sind **offen**, bis die Implementierung nach F0
freigegeben, gebaut und geprüft ist. Jede Prüfung erhält einen Nachweis unter
`reports/phase-04/` oder `reports/screenshots/`.

### 6.1 Visuelle Vergleichstests mit der Original-HTML (V)

| ID | Prüfung | Vorgehen | Nachweis | Status |
| --- | --- | --- | --- | --- |
| V-01 | Token-Gleichheit | Für alle 7 Schemes 23 `--spice-*`- und 29 `--fh-*`-Werte der App gegen den Master vergleichen; Abweichungen nur gemäß A-01/A-10 | `visual-diff.json` (Tokens) | offen |
| V-02 | Kontrast an gerenderter Position | Text über dem Himmel (Marke, Brotkrume, Label, Hero, Seitenkopf, Fußzeile) in allen 7 Schemes an der tatsächlichen Position messen; Grenze aus §5.1 beachten | Messwerte je Scheme | offen |
| V-03 | Pixelvergleich Standardansichten | App und Master bei identischem Viewport (1440 × 900, 1280 × 820, 940 × 740, 600 × 900, 390 × 844), DPR 1, frischem Profil, gestoppter Animation, fixierter Uhrzeit und identischen Inhalten aufnehmen; Pixel-/Struktur-Diff mit Toleranz und Begründung je Abweichung | `visual-diff.json`, Screenshot-Paare | offen |
| V-04 | Pixelvergleich Detailansichten | 33 Moduldetails (Stichprobe mindestens 4 Beispielmodule vollständig, alle 33 auf korrekte Registerzahl), Bot-Profil (5 Register), Serververwaltung (9 Register), Halo, Embed, Website, Accounts, System | Screenshot-Paare | offen |
| V-05 | Farb- und Typografievergleich | 7 Schemes im Vollbild, DM Sans geladen (kein Fallback sichtbar), Überschriftengrößen und Radien stichprobenartig messen | Messprotokoll | offen |
| V-06 | Zustandsvergleich | Fokus, Hover, gedrückt, deaktiviert, Fehler, Leerzustand, Toast, Dialog, Flyout gegen Master-Aufnahmen | Screenshot-Paare | offen |
| V-07 | Abweichungsklassifikation | Jede Pixeldifferenz einer Ursache zuordnen: genehmigte Abweichung (A-01 bis A-10), technisch begründet und freigegeben, oder Fehler (Nacharbeit) | Abweichungsliste mit Freigabebezug | offen |
| V-08 | Sichtprüfung | Alle Aufnahmen durch Owner/Prüfer gesichtet; Ergebnis schriftlich | Prüfprotokoll | offen |

Verfahren für V-03 (verbindlich): Animationen im Testmodus einfrieren
(`prefers-reduced-motion: reduce` oder Schalter „Animation aus“), Sternschnuppen
ausblenden, Zeit- und Zufallswerte fixieren, identische Fenstergröße und
Zoomstufe 100 %, gleiche Testsitzung für App und Master. Gemeldet werden
Anteil abweichender Pixel, mittlere Farbdifferenz und eine Liste der
Differenzbereiche. Ein Grenzwert wird vor dem ersten Vergleich festgelegt und
im Nachweis genannt; sichtbare Abweichungen außerhalb genehmigter Punkte
gelten als Fehler.

### 6.2 Screenshot-Vergleiche (S)

| ID | Prüfung | Vorgehen | Nachweis | Status |
| --- | --- | --- | --- | --- |
| S-01 | Referenzsatz der App | Die 22 Motive der Master-Referenz mit der App aufnehmen (Größen 1440 × 900, 1280 × 820, 940 × 740, 600 × 900, 390 × 844; Schemes Base, Sunrise, Galaxy, Sky; inkl. Dialog, Flyout, Moduldetails); ergänzend Aufnahmen der Schemes Cotton Candy, Forest und Orange | `reports/screenshots/phase04-app/` + Manifest | offen |
| S-02 | Paarweise Gegenüberstellung | App- und Master-Aufnahme je Motiv in einer Galerie nebeneinander, mit Diff-Notiz | `reports/screenshots/designvergleich-app/index.html` | offen |
| S-03 | Vergleichsmatrix | 5 Pflichtpaare aus dem Designvergleich, die 4 Schemes des Referenzsatzes plus die 3 ergänzenden Schemes sowie alle 4 Beispielmodule | Matrix im Prüfprotokoll | offen |
| S-04 | Schmale und mittlere Breiten | 600 × 900 (zweispaltig) und 390 × 844 (einspaltig) für Übersicht, Module, Detail | Screenshots + Sichtprüfung | offen |
| S-05 | Sichtprüfung durch Owner | Vorlage der Galerie zur Abnahme (Gate F4) | Abnahmevermerk | offen |
| S-06 | Aufbewahrung | Aufnahmen versioniert, Manifest mit SHA-256; keine privaten Daten | Manifest, Secret-Scan | offen |

### 6.3 Funktions- und Interaktionstests (F)

Die Master-Baseline hat die folgenden Funktionen bereits bestanden (siehe §4).
Für die App werden dieselben Fälle sowie die zusätzlichen App-Fälle erneut
ausgeführt. Erwartung: gleiches Verhalten; Abweichungen nur gemäß A-01 bis A-10.
Die Master-Baseline-IDs aus §4 decken die fachlichen Entsprechungen zu F-01
bis F-20 ab; F-21 bis F-24 sind ausschließlich App-Prüfungen.

| ID | Prüfung | Erwartung | Status |
| --- | --- | --- | --- |
| F-01 | Hauptnavigation, Brotkrume, aktiver Eintrag | 6 Einträge, `aria-current`, Brotkrume inkl. Unterbereich/Modul | offen |
| F-02 | Flyouts (Hover, Klick anheften, Pfeiltaste, Escape, Schleier, Fokus) | wie Master, 3 Menüs mit 9/6/2 Einträgen | offen |
| F-03 | Globalsuche (`Strg/Cmd+K`) | 49 Suchziele, max. 25 Treffer, Enter öffnet ersten Treffer, Escape/Fokusfalle | offen |
| F-04 | Tastaturkürzel | Alt+1…Alt+5, gesperrt bei Dialog/Eingabefeld | offen |
| F-05 | Modulkatalog | 33 Module, 6 Binding-Kategorien (A-01), Zähler, Suche, Status, Sortierung, Karten/Liste, Filter zurücksetzen | offen |
| F-06 | Favoriten | Stern in Kachel/Detail, `aria-pressed`, Fokus bleibt, Persistenz, Leerzustand | offen |
| F-07 | Moduldetails | 33 Module, 105 Register, Beispielseiten (boostRoles 7, memberVerify 8, heavenEconomy 5, imageModeration 4 Schalter), Standardschalter | offen |
| F-08 | Entwurf/Speichern/Zurücksetzen | nur lokale Vorschau, Persistenz, Zurücksetzen verwirft nur Ungespeichertes | offen |
| F-09 | Bot-Profil-Editor | 5 Register, Validierung (Längen, Name, Tags, Stream-URL), 6 Assets, Typ/Größe/Dekodierung, Vorschau, Speichern/Neuladen | offen |
| F-10 | Serververwaltung | 9 Register, deaktivierte Platzhalter ehrlich, Aufbewahrung 1–3650 | offen |
| F-11 | Halo-Testlabor | DE/EN, Senden, 100er-Limit, Leeren, Offline-Antwort, Schalter mit Persistenz | offen |
| F-12 | Embed Studio | 6 Vorlagen × DE/EN, Live-Vorschau, Farbwert `#rrggbb`, Speichern, Fokus bei Wechsel | offen |
| F-13 | Website Studio | 100/75/45 %, `aria-pressed`, kein iframe/externe Seite | offen |
| F-14 | Accounts und System | Leerzustand ohne Zugangsdaten, Offline-Hinweis, Diagnose ohne Live-Werte | offen |
| F-15 | Dialogverhalten | `<dialog>`, Fokusfalle, Escape, Klick außerhalb, 180-ms-Schließanimation, Fokus zurück | offen |
| F-16 | Toasts | 3,2 s, `role="status"`, Meldungen wie Master | offen |
| F-17 | Deaktivierte und Fehlerzustände | `disabled`, Fehlermeldungen, Fokus auf Fehlerfeld | offen |
| F-18 | Leerzustände | Module, Favoriten, Serverregister, Accounts mit klaren Hinweisen | offen |
| F-19 | Tastaturbedienung gesamt | alle Bedienelemente per Tab/Enter/Leertaste/Pfeiltasten bedienbar | offen |
| F-20 | Keine Live-Aktionen | keine Discord-, Engine- oder Netzwerkaufrufe in Phase 04; Offline-Kennzeichnung sichtbar | offen |
| F-21 | Echte Datenquelle (App) | Module/Titel/Kategorien/Felder/Beschreibungen aus Registry/Funktionsmatrix gemäß A-01 | offen |
| F-22 | Laufzeitzustände (App) | echte Aktiv-/Inaktiv-/Fehlerzustände ehrlich angezeigt (A-02) | offen |
| F-23 | Persistenz (App) | Speicherung über App-Konfiguration, Schema-Validierung, keine stillen Datenverluste (A-04) | offen |
| F-24 | Bewegungsschalter (App) | Verhalten gemäß A-05-Entscheidung, `prefers-reduced-motion` beachtet | offen |

### 6.4 Responsive Darstellung (R)

| ID | Prüfung | Vorgehen | Status |
| --- | --- | --- | --- |
| R-01 | Breitenmatrix | 9 Ansichten × 11 Breiten (380, 390, 430, 520, 600, 768, 940, 1024, 1280, 1440, 1920 px): kein waagerechter Überlauf | offen |
| R-02 | Modulraster | 1440 px 3 Spalten, ≤1450 px 2, 600 px 2 × 280 px, ≤520 px Inhaltsbreite 1 Spalte | offen |
| R-03 | Navigation | horizontales Scrollen der Navigationszeile bei ≤1020/900 px ohne Seitenüberlauf | offen |
| R-04 | Detailansichten/Editor | Detail-Rail, Speicherleiste, Bot-Editor, Studios und Serververwaltung bei 600 und 390 px | offen |
| R-05 | Querformat/kleine Höhe | 844 × 390 und 1280 × 600 auf Bedienbarkeit und Scrollen prüfen | offen |
| R-06 | Zoom 100–200 % | Browser-/WebView-Zoom 125, 150, 200 %: Text lesbar, keine abgeschnittenen oder unerreichbaren Bedienelemente | offen |

### 6.5 Windows-DPI-Skalierung (D) und praktische Prüfungen (T)

| ID | Prüfung | Vorgehen | Nachweis | Status |
| --- | --- | --- | --- | --- |
| D-01 | Skalierung 125 % (T-02) | Release-Build bei 125 % Systemskalierung starten; Fenster, Kopfleiste, Dialoge, Texte, Fokus, Klickziele prüfen; danach zurückstellen | Prüfprotokoll + Aufnahmen | offen |
| D-02 | Skalierung 150 % (T-02) | wie D-01 bei 150 % | Prüfprotokoll + Aufnahmen | offen |
| D-03 | Tray-Sichtprüfung (T-01) | Release-EXE starten, in den Tray schließen, Symbol/Menü prüfen: Anzeigen, Ausblenden, Beenden | Prüfprotokoll + Screenshot | offen |
| D-04 | 100-%-Referenz und Abgleich | 100-%-Aufnahmen mit WebView-Zoom-Aufnahmen aus Phase 03 abgleichen; Abweichungen dokumentieren | Vergleichstabelle | offen |

Regeln für T-01/T-02: keine Systemänderung ohne vorherige Zustimmung des
Owners; DPI nur für die Prüfung und nur durch den Owner oder mit
ausdrücklicher Freigabe ändern und danach zurückstellen; keine Installation,
lokale Release-EXE genügt; isolierte Testdaten; produktive
FHCC-4.2-Installation bleibt unberührt. Bis zum Abschluss bleibt O-14 offen.

### 6.6 Barrierefreiheit und Tastaturbedienung (ACC)

Die Test-IDs heißen `ACC-01` bis `ACC-12`, damit sie nicht mit den
Freigabepunkten A-01 bis A-10 (Plan §7) verwechselt werden. Freigabebezüge
wie „A-06“ verweisen auf den Plan.

| ID | Prüfung | Erwartung | Status |
| --- | --- | --- | --- |
| ACC-01 | Fokus sichtbar | `:focus-visible` auf allen fokussierbaren Elementen, 2 px Outline, ausreichender Kontrast in allen 7 Schemes | offen |
| ACC-02 | Tab-Reihenfolge | logische Reihenfolge in Kopfleiste, Flyout, Katalog, Detail, Editor, Dialog | offen |
| ACC-03 | Skip-Link (F-A11Y-02) | nur nach Freigabe A-06: Sprung zum Hauptinhalt, im Ruhezustand unsichtbar, bei Fokus sichtbar | offen |
| ACC-04 | Dialog-Fokusfalle | permanenter Fokus im `<dialog>`, Escape schließt, Fokus kehrt zum Auslöser zurück | offen |
| ACC-05 | Fokus nach Neuzeichnen | Favoriten, Filter, Register- und Ansichtswechsel verlieren den Fokus nicht | offen |
| ACC-06 | Namen, Rollen, Zustände | Schaltflächen benannt, Felder beschriftet, `aria-pressed`/`aria-expanded`/`aria-current` korrekt, keine doppelten IDs | offen |
| ACC-07 | Kontrast | alle Text-/Hintergrund-Paare ≥ 4,5:1 (groß ≥ 3:1) in allen 7 Schemes an gerenderter Position (V-02) | offen |
| ACC-08 | Reduzierte Bewegung | `prefers-reduced-motion` stoppt Animationen, Schalter gesperrt, keine Bewegung bei Seiten-/Dialogwechsel | offen |
| ACC-09 | Formulare | sichtbare Labels, Fehlermeldungen mit `role="alert"`, Fehlerfokus, Pflichtwerte erklärt | offen |
| ACC-10 | Screenreader | NVDA oder Windows Narrator: Übersicht, Modulkatalog, Detailansicht, Dialog, Bot-Editor stichprobenartig; Ergebnis protokolliert (NP-04) | offen |
| ACC-11 | Zoom/Vergrößerung | 200 % Zoom ohne Informationsverlust (siehe R-06) | offen |
| ACC-12 | Tastatur vollständig | alle Funktionen ohne Maus erreichbar, keine Tastaturfallen | offen |

### 6.7 CPU-, RAM- und GPU-Auslastung (P)

Die Budgets und Messbedingungen stehen wortgleich in
[Plan §6](FHCC-5.0-PHASE-04-PLAN.md). Sie gelten für den Release-Build der
Tauri-App unter Windows 11 auf dem Referenzsystem (Ryzen 9 PRO 8945HS, 64 GB
RAM, Radeon 780M, 2560 × 1440, 100 %). **Bisher wurde keine dieser Messungen
durchgeführt (NP-01).**

| ID | Prüfung | Kennzahl/Budget (Kurzform) | Nachweis | Status |
| --- | --- | --- | --- | --- |
| P-01 | CPU im Leerlauf | „an“ Durchschnitt ≤ 2,0 %, P95 ≤ 5,0 %; „aus“ ≤ 0,5 % | `animation-budget.json` | offen |
| P-02 | Arbeitsspeicher | Zuwachs „an“ gegenüber „aus“ ≤ 20 MB; Leerlauf ≤ 450 MB; 1-h-Soak ohne Wachstum > 5 MB/h | `animation-budget.json` | offen |
| P-03 | GPU-Speicher (dediziert) | Zuwachs ≤ 30 MB; absolut ≤ 250 MB | `animation-budget.json` | offen |
| P-04 | GPU-Auslastung | „an“ Durchschnitt ≤ 5,0 %, P95 ≤ 15 %; „aus“ ≤ 1,0 % | `animation-budget.json` | offen |
| P-05 | Bildrate Sternenhimmel | Durchschnitt ≥ 55 fps; Frame-P95 ≤ 20 ms; Frames > 50 ms ≤ 1 % | `animation-budget.json` | offen |
| P-06 | Reaktionszeit | Median höchstens +10 ms gegenüber „aus“ (Dialog, Theme, Akzent) | `animation-budget.json` | offen |
| P-07 | Reduzierte Bewegung / Schalter aus | Animation vollständig aus; Werte wie „aus“ | `animation-budget.json` | offen |
| P-08 | Ausgeblendet/minimiert | 60 s im Hintergrund: Animation pausiert; CPU ≤ 0,5 %, GPU ≤ 1,0 % | `animation-budget.json` | offen |

Messbedingungen: Fenster 1280 × 820 sichtbar im Vordergrund (bzw. ausgeblendet
für P-08), 10 s Aufwärmzeit, 60 s Messfenster, drei Läufe, Median, A/B
(„Animation an“/„Animation aus“). Überschreitet ein Wert das Budget, wird der
Effekt nach Plan §6 vereinfacht (A-08); danach erneute Messung.

### 6.8 Sicherheits- und Regressionstests (SEC)

| ID | Prüfung | Erwartung/Nachweis | Status |
| --- | --- | --- | --- |
| SEC-01 | Keine Netzwerkaufrufe in Phase 04 | keine `fetch`-/XHR-/WebSocket-Aufrufe, keine externen Ressourcen im gebauten Frontend | offen |
| SEC-02 | Tauri-Härtung erhalten | CSP, Navigations-Allowlist, `core:default`, `withGlobalTauri: false`, 16 Kommandos unverändert (Phase 03) | offen |
| SEC-03 | Kein neues Token/Secret im Frontend | Engine-Token bleibt im Rust-Prozess; keine Tokens/Keys im Bundle oder Repo | offen |
| SEC-04 | XSS/HTML-Injektion | alle dynamischen Texte escaped oder als `textContent`; Test mit `<script>`/`<img onerror>` in Suchfeld, Tags, Bot-Feldern, Embed-Text | offen |
| SEC-05 | Bild-Upload Bot-Editor | Typ nur PNG/JPEG/WebP/GIF, ≤ 384 KiB, ≤ 16 MP, ungültige Daten abgelehnt, keine externen URL-Abrufe | offen |
| SEC-06 | Speicher-Validierung | `localStorage`-/App-Konfigurationsdaten werden beim Laden validiert (Bad Data führt nicht zu Fehlern/Injektion) | offen |
| SEC-07 | Keine Discord-/Engine-Aktionen | Phase 04 löst keine Discord-Aufrufe, Nachrichten oder Konfigurationsänderungen an der Engine aus | offen |
| SEC-08 | Abhängigkeiten | keine neue Laufzeitabhängigkeit mit wesentlicher Auswirkung ohne O-10 | offen |
| SEC-09 | Secret-Scan und Doku-Prüfung | `npm run check:secrets`, `npm run check:docs`, `npm run check:json`, `npm run check:syntax`, `npm run lint` grün | offen |
| SEC-10 | WebView2-Härtung/Penetrationstest | Prüfung der gebauten App (NP-06), spätestens Phase 09 | offen |
| SEC-11 | Regression Phase 03 | `npm run verify:phase03` und CI (Ubuntu + Windows) grün; 52 Vitest-, 20 Rust-, 5 Prozess-/IPC-Tests, 8 SQLite-Prüfungen unverändert | offen |
| SEC-12 | Keine Produktivwirkung | produktive FHCC-4.2-Installation unverändert; keine Systemänderungen ohne Freigabe; synthetische Daten | offen |

## 7. Nachweisablage und Traceability

| Nachweis | Datei (geplant/aktuell) | Erzeugt durch |
| --- | --- | --- |
| Master-Baseline (aktuell) | [design-master-checks.json](../reports/phase-04/design-master-checks.json) | `scripts/check-design-master.mjs` |
| Modulabgleich (aktuell) | [design-master-module-alignment.json](../reports/phase-04/design-master-module-alignment.json) | `scripts/audit-design-master-modules.mjs` |
| Master-Screenshots (aktuell) | [reports/screenshots/design-master/](../reports/screenshots/design-master/index.html) | `scripts/check-design-master.mjs` |
| Pixel-/Token-Vergleich (geplant) | `reports/phase-04/visual-diff.json` | App-Vergleichsskript (mit P04-11) |
| App-Screenshots (geplant) | `reports/screenshots/phase04-app/` + `manifest.json` | Aufnahmeskript (mit P04-11) |
| Leistungsbudget (geplant) | `reports/phase-04/animation-budget.json` | Messskript P04-05 |
| Barrierefreiheit/DPI/Tray (geplant) | Prüfprotokoll unter `reports/phase-04/` | P04-09/P04-11 |

Traceability zu den Anforderungen des Owners:

| Anforderung | Prüfbereich | Status |
| --- | --- | --- |
| Vollständige Analyse des Masters | [Analyse](FHCC-5.0-DESIGN-MASTER-ANALYSE.md) §1–§11, STA-Prüfungen | erledigt (Dokument) |
| Master unverändert gesichert | STA-01 (SHA-256) | bestanden |
| Bisherige Vorschau überholt gekennzeichnet | Banner in `design/phase-04-preview/` und Berichten | erledigt (Dokument) |
| Vollständiger Designvergleich | [DESIGNVERGLEICH.md](../reports/phase-04/DESIGNVERGLEICH.md), 44 Abweichungspositionen | erledigt (Dokument) |
| Modulabgleich mit Funktionskatalog | [MODUL-ABGLEICH-DESIGN-MASTER.md](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) | erledigt; A-01 offen |
| Visuelle Vergleichstests | V-01 bis V-08, S-01 bis S-06 | Master-Baseline bestanden; App offen |
| Funktions-/Interaktionstests | F-01 bis F-24 | Master-Baseline bestanden; App offen |
| Responsive Darstellung | R-01 bis R-06 | Master-Baseline bestanden; App offen |
| Windows-DPI-Skalierung | D-01 bis D-04, T-02 | nicht durchgeführt (NP-02) |
| Barrierefreiheit/Tastatur | ACC-01 bis ACC-12 | Grundprüfung bestanden; Screenreader nicht durchgeführt |
| CPU/RAM/GPU | P-01 bis P-08 | nicht durchgeführt (NP-01) |
| Sicherheit/Regression | SEC-01 bis SEC-12 | statische Master-Prüfung bestanden; App offen |
| Nachweise, keine ungetesteten „bestanden“-Werte | Statusregeln §1, Trennung §4/§5/§6 | erfüllt |

## 8. Abnahme

Die Prüfergebnisse werden vor jedem Gate (F2 bis F7) aktualisiert. Ein Gate
gilt nur als erfüllt, wenn alle zugehörigen Prüfungen **bestanden** sind oder
eine dokumentierte, vom Owner freigegebene Abweichung (A-01 bis A-10)
vorliegt. Offene Punkte aus §5 bleiben offen, bis der Nachweis in §6
vorliegt; sie werden in [FHCC-5.0-OFFENE-PUNKTE.md](FHCC-5.0-OFFENE-PUNKTE.md)
geführt.
