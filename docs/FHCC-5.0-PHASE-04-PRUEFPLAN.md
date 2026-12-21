# FHCC 5.0 – Prüfplan Phase 04

Stand: 20.12.2026 · Phase 04 · **P04-02 F2-abgenommen, P04-03 F3-teilabgenommen, P04-04 F3-abgenommen und in `main` gemergt (Merge-Commit `10b7990`), P04-05 umgesetzt und als Draft-PR zur unabhängigen Kontrolle vorgelegt, P04-06 ff. gesperrt** ·
Bezug: [verbindlicher Design-Master](../design/design-master/README.md),
[überarbeiteter Phase-04-Plan](FHCC-5.0-PHASE-04-PLAN.md),
[F0-Abschlussbericht](../reports/phase-04/F0-ABSCHLUSSBERICHT.md)

Dieser Prüfplan legt fest, wie Phase 04 gegen den verbindlichen Design-Master
geprüft wird. Er trennt streng zwischen **bestandenen Prüfungen des
Referenzstands** (Master-Baseline und F0-Audit), **Befunden**, **offenen
Prüfungen** und **nicht durchgeführten Prüfungen**. Nichts gilt als bestanden,
solange kein nachvollziehbarer Nachweis vorliegt. F0 wurde am 19.12.2026
**bedingt** erteilt (Owner-Entscheidungen A-01 bis A-11, Auflagen AUD-01 bis
AUD-05). Die F0-Auflagen sind vorbereitet; **die Implementierung der App ist
erst nach Bestätigung der unabhängigen Kontrolle erlaubt**. Alle Prüfungen der
späteren App stehen daher auf **offen**.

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
  vorgelegt (A-01 bis A-11 im [Plan](FHCC-5.0-PHASE-04-PLAN.md) §7, Stand
  19.12.2026 entschieden); sie werden nicht eigenmächtig in den Master
  eingearbeitet.
- Der Master bleibt unverändert (SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`).
- Alle Testdaten sind synthetisch. Keine Discord-Aufrufe, keine Tokens, keine
  produktiven Daten, keine Systemänderungen (DPI, Energie, Registry) ohne
  ausdrückliche Owner-Freigabe.

### 1.1 Namensräume und eindeutige Prüf-IDs (AUD-05)

Die frühere Doppelverwendung von `V-01`..`V-08` (Prüfplan) und `V-01`..`V-44`
(Designvergleich) ist beseitigt. Es gelten getrennte Namensräume:

| Präfix | Bereich | Umfang | Historische Zuordnung |
| --- | --- | --- | --- |
| `A-01`..`A-11` | Owner-Entscheidungen | Plan §7 | unverändert |
| `AUD-01`..`AUD-05` | F0-Auflagen der unabhängigen Kontrolle | Plan §3.2, dieser Prüfplan | neu |
| `V-01`..`V-44` | **Designvergleich** überholte Vorschau ↔ Master | [DESIGNVERGLEICH.md](../reports/phase-04/DESIGNVERGLEICH.md) | **bleibt unverändert als historischer Nachweis** |
| `VIS-01`..`VIS-08` | **Visuelle Vergleichstests** Master ↔ spätere App | Prüfplan §6.1 | früher V-01..V-08; z. B. alter Kontrasttest V-02 → **VIS-02** |
| `S-01`..`S-06` | Screenshot-Vergleiche App | Prüfplan §6.2 | unverändert |
| `F-01`..`F-24` | Funktions-/Interaktionstests | Prüfplan §6.3 | unverändert |
| `VER-01`..`VER-05` | Versionsrichtlinie (AUD-03) | Prüfplan §6.9 | neu |
| `FLD-01`..`FLD-11` | Feldabdeckung (AUD-01) | Prüfplan §6.10 | neu |
| `ACC-01`..`ACC-12` | Barrierefreiheit/Tastatur | Prüfplan §6.6 | unverändert |

Bestehende Nachweise und historische Zuordnungen bleiben erhalten; die alten
`V-02`-Hinweise auf den Kontrasttest meinen ab jetzt `VIS-02`. Der
Designvergleich wird nicht umbenannt.

## 2. Prüfgegenstände und Nachweise

| Gegenstand | Pfad | Rolle |
| --- | --- | --- |
| Design-Master | [design-master/HTML](../design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html) | verbindliche Referenz, unverändert |
| Master-Dokumentation | [design-master/README.md](../design/design-master/README.md) | Integrität, Öffnen, Befunde |
| Vollständige Analyse | [FHCC-5.0-DESIGN-MASTER-ANALYSE.md](FHCC-5.0-DESIGN-MASTER-ANALYSE.md) | Layout, Farben, Typografie, Icons, Modulkarten, Animationen, Interaktionen, Responsive, alle JS-Funktionen |
| Designvergleich | [DESIGNVERGLEICH.md](../reports/phase-04/DESIGNVERGLEICH.md) | Master ↔ überholte Vorschau, alle Abweichungen |
| Modulabgleich | [MODUL-ABGLEICH-DESIGN-MASTER.md](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) | 33 Module gegen Registry/Funktionsmatrix |
| Maschinelle Master-Nachweise | [design-master-checks.json](../reports/phase-04/design-master-checks.json) | 51 Prüfungen, 4 Befunde, 6 nicht durchgeführt, Kontrast-, Responsive- und Determinismus-Daten |
| Modulabgleich (JSON) | [design-master-module-alignment.json](../reports/phase-04/design-master-module-alignment.json) | 33 Zeilen, Abweichungszusammenfassung |
| Feldabdeckungsmatrix (AUD-01) | [FELDABDECKUNGSMATRIX.md](../reports/phase-04/FELDABDECKUNGSMATRIX.md), [feldabdeckung.json](../reports/phase-04/feldabdeckung.json) | 521 Felder einzeln, 33 Module, Prüfungen FLD-01 bis FLD-08 |
| Theme-Referenz (AUD-04) | [THEME-REFERENZ.md](../reports/phase-04/THEME-REFERENZ.md) | alle 7 Themes, Kontrastwerte, Darstellungsunterschiede, Befunde |
| Versionsrichtlinie (AUD-03) | [version-policy-check.json](../reports/phase-04/version-policy-check.json) | `scripts/check-version-policy.mjs`, VER-01 bis VER-05 |
| Referenzaufnahmen Master | [Galerie](../reports/screenshots/design-master/index.html), [manifest.json](../reports/screenshots/design-master/manifest.json) | **25 PNG** (alle 7 Themes, deterministischer Modus) |
| Vergleichsgalerie | [designvergleich/index.html](../reports/screenshots/designvergleich/index.html) | Paare überholte Vorschau ↔ Master |
| Historische Vorschau | [phase04-preview/README.md](../design/phase-04-preview/README.md) | überholt, nur Historie |
| Später: App-Nachweise | `reports/phase-04/implementation-*.json`, `reports/screenshots/phase04-app/` | vorgesehen, noch nicht vorhanden |

Reproduktion der Master-Baseline:

```bash
node scripts/check-design-master.mjs          # ~2–3 min, Chrome Headless via CDP, deterministische Aufnahmen
node scripts/audit-design-master-modules.mjs
node scripts/build-field-coverage.mjs         # AUD-01: 521-Felder-Abdeckungsmatrix
node scripts/check-version-policy.mjs         # AUD-03: Versionsquellen und Guard
node scripts/serve-design-master.mjs          # Vorschau + Galerien auf 127.0.0.1:4176
```

## 3. Prüfübersicht

| Bereich | Master-Baseline | Spätere App-Implementierung | Nachweis |
| --- | --- | --- | --- |
| Visueller Vergleich / Pixelvergleich | 25 deterministische Referenzaufnahmen, 7 Themes; **P04-02:** Token-Gleichheit 364/364 und VIS-02-Teilnachweis 63/63 in der Token-Vorschau bestanden; Pixelvergleich gegen App **offen** | **offen** (VIS-01 bis VIS-08; P04-02-Teilnachweis in `design-token-checks.json`) | 25 Referenz-PNG + 7 Token-Screenshots; später `visual-diff.json` |
| Screenshot-Vergleiche | 25 Master-Aufnahmen (7 Themes) + 5 Vergleichspaare **bestanden** (Sichtprüfung); App-Aufnahmen **offen** | **offen** (S-01 bis S-06) | Galerien, Manifest |
| Funktions- und Interaktionstests | 51/51 Prüfungen **bestanden**; 4 Befunde | **offen** (F-01 bis F-24) | `design-master-checks.json` |
| Feldabdeckung (AUD-01) | 521/521 Felder, 0 Duplikate, 0 unzugeordnet; 19 Matrix-Auszüge dokumentiert | **offen** (FLD-09 bis FLD-11, Phase 06) | `FELDABDECKUNGSMATRIX.md`, `feldabdeckung.json` |
| Versionsrichtlinie (AUD-03) | Guard 4/4 ausführbare Prüfungen bestanden (Version 0.3.0, 0 feste Master-Treffer); VER-05 offen | **offen** (VER-05, App-Anzeige) | `version-policy-check.json` |
| Theme-Dokumentation (AUD-04) | 7 Themes visuell dokumentiert, Kontrastwerte und Befunde | **bestanden** (Master) | `THEME-REFERENZ.md`, 25 PNG |
| Responsive Darstellung | Matrix 9 × 11 Breiten **bestanden** (380–1920 px) | **offen** (R-01 bis R-06) | `responsive` in JSON, Aufnahmen |
| Windows-DPI-Skalierung | **nicht durchgeführt** (NP-02, T-02) | **offen** (D-01 bis D-04) | später Prüfprotokoll |
| Barrierefreiheit und Tastatur | Grundprüfung **bestanden** (A11Y-01, KEY-01 bis KEY-05); Skip-Link fehlt (F-A11Y-02); Screenreader **nicht durchgeführt** (NP-04) | **offen** (ACC-01 bis ACC-12) | JSON, später Prüfprotokoll |
| CPU-, RAM- und GPU-Auslastung | **nicht durchgeführt** (NP-01) | **offen** (P-01 bis P-08) | später `animation-budget.json` |
| Sicherheits- und Regressionstests | statische Prüfung **bestanden** (NET-01, NET-02, STA-02); App-Härtung **offen** (NP-06) | **offen** (SEC-01 bis SEC-12) | JSON, CI, Secret-Scan |

## 4. Bestandene Prüfungen der Master-Baseline

Alle 51 Prüfungen wurden mit Chrome 159.0.8154.112 Headless (CDP), lokaler
Datei, frischen Profilen und Emulation von `prefers-reduced-motion`
(`no-preference` und `reduce`) ausgeführt; die Referenzaufnahmen entstehen im
deterministischen Testmodus (AUD-02). Ergebnis: **51 bestanden,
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
| NAVIS-01 bis NAVIS-04 | 4 | bestanden | Flyout „Serververwaltung“ (9 Einträge, Hover); Flyout „Module“ per Pfeiltaste/Escape mit Fokus zurück; Navigation „Halo“ mit `aria-current` und Fokus auf Brotkrume; Flyout „Content Studio“ (Embed/Website Studio) |
| KEY-01 bis KEY-05 | 5 | bestanden | Alt+1…Alt+5; Strg+K, Suche „Booster“ → Booster-Rollen, Alt-Kürzel im Dialog gesperrt; Escape schließt nach Animation mit Fokus zurück; 16 Tab-Schritte bleiben im Dialog; sichtbarer Fokus auf den ersten 8 Tab-Stationen |
| MOD-01 bis MOD-05 | 5 | bestanden | Katalog 33 Module/6 Gruppen/24 aktiv/9 inaktiv; Steuerleiste; Favorit mit Fokus- und Speichererhalt; Favoritenfilter/Entfernen/Leerzustand; Suche, Statusfilter, Sortierung A–Z, Listenansicht, Filter zurücksetzen |
| DET-01 bis DET-04 | 4 | bestanden | Detailansicht Booster-Rollen (4 Register, 3 Schalter, Seitenkarten); Speichern lokal persistent; Zurücksetzen verwirft nur Ungespeichertes; Sonder-/Standardmodule (Verify 4, Economy 4, Bildmoderation 8, Allgemein 3 Register) |
| BOT-01 | 1 | bestanden | Bot-Profil-Editor: leerer Benutzername abgelehnt; falscher Bildtyp und 400-KiB-Datei abgelehnt; gültiges PNG übernommen; Speichern und Neuladen |
| SRVIS-01, SRVIS-02 | 2 | bestanden | Alle 9 Serververwaltungs-Register rendern; Aufbewahrung lehnt ungültige Werte ab, speichert 30 Tage lokal |
| HALO-01 | 1 | bestanden | Halo-Testlabor: Senden, Sprachwechsel DE/EN mit Fokus, Deaktivieren mit Speicherung |
| STU-01 | 1 | bestanden | Embed Studio: 6 Vorlagen, DE/EN, Live-Vorschau, Entwurf speichern, Vorlagenwechsel mit Fokus |
| WEB-01 | 1 | bestanden | Website Studio: Desktop/Tablet/Mobil (100/75/45 %), `aria-pressed` |
| SYS-01 | 1 | bestanden | Account-Verwaltung und System & Diagnose ohne Zugangsdaten, mit Offline-Hinweis |
| A11Y-01, A11Y-02 | 2 | bestanden | Grundprüfung über 11 Ansichten (benannte Schaltflächen, beschriftete Felder, keine doppelten IDs/ungültigen ARIA); Skip-Link-Prüfung (Ergebnis: nicht vorhanden, Befund F-A11Y-02) |
| RESP-01, RESP-02 | 2 | bestanden | 9 Ansichten × 11 Breiten (380–1920 px) ohne waagerechten Überlauf; Modulraster 600 px zweispaltig (2 × 280 px), 520/390/380 px einspaltig (Container-Query) |
| SHOT-01, SHOT-02 | 2 | bestanden | 25 Referenzaufnahmen des unveränderten Masters (alle 7 Themes); deterministischer Modus: Seed 20261219, Animationen bei 1250 ms eingefroren, Wiederholung byte-identisch |
| NET-01, NET-02 | 2 | bestanden | Keine Konsolenfehler/Ausnahmen/externen Netzwerkanfragen im Lauf; keine Zugangsdaten oder Discord-Aufrufe im Skript |

Sichtprüfung der Referenzaufnahmen: Die Aufnahmen 01–25 wurden gesichtet
(Übersicht, Module, Details, Bot-Profil, Serververwaltung, Halo, Studios,
System, Suchdialog, Flyout, **alle sieben Themes** Base/Cotton Candy/Forest/
Galaxy/Orange/Sky/Sunrise, 600 px, 390 px, Booster-Rollen mobil). Die
eingebettete Schrift DM Sans, das Kopfleisten-Layout und alle sieben Schemes
sind in den Aufnahmen sichtbar. Cotton Candy, Forest und Orange wurden mit
AUD-04 ergänzt (Dateien 23–25). Kontrastwerte, Darstellungsunterschiede und
Befunde je Theme stehen in [THEME-REFERENZ.md](../reports/phase-04/THEME-REFERENZ.md).
Die 600-px-Aufnahme zeigt die vorgesehene horizontale Scrollleiste der
Navigation. Alle Aufnahmen wurden mit festem Seed und eingefrorenen
Animationen erzeugt; der Wiederholungstest (SHOT-02) ist byte-identisch.

## 5. Befunde und nicht durchgeführte Prüfungen (Master-Baseline)

### 5.1 Befunde

| ID | Befund | Nachweis | Umgang |
| --- | --- | --- | --- |
| F-ANIM-01 | Bewegungsschalter wird nicht gespeichert; nach Neuladen ist Animation wieder an | ANIM-02, [Analyse §11](FHCC-5.0-DESIGN-MASTER-ANALYSE.md) | entschieden: **A-05 Variante B** – in der App dauerhaft speichern und nach Neustart wiederherstellen |
| F-THEME-01 | Kein Hell/Dunkel-Schalter; `data-theme="light"` ist toter Legacy-Zweig | THEME-01, Analyse §3.2 | entschieden: **A-09** – nur die 7 StarryNight-Themes, kein Hellmodus in Phase 04 |
| F-A11Y-02 | Kein Skip-Link zum Hauptinhalt | A11Y-02 | entschieden: **A-06** – barrierefreier Skip-Link ohne Änderung des regulären Erscheinungsbilds |
| F-DOK-01 | Funktionsmatrix führt bei 19 von 33 Modulen die Konfigurationsfelder nur auszugsweise (14 vollständig); vollständige Einzelliste nur im Inventar | [FELDABDECKUNGSMATRIX.md](../reports/phase-04/FELDABDECKUNGSMATRIX.md), `summary.matrixPartialModuleIds` | dokumentiert; alle 521 Felder über Inventar abgedeckt; Detaillisten in Phase 06/P04-12 nachziehen (FLD-10) |
| F-META-01 | Feldtypen, Validierungen und feldspezifische Abhängigkeiten sind im Katalog nicht belegt | `feldabdeckung.json` (`metadataGaps`) | in Matrix offen ausgewiesen; Erhebung in Phase 06 (FLD-11), keine erfundenen Typen |
| F-RESP-01 | 390/380 px nur über CDP-Geräte-Emulation geprüft, nicht auf echtem Windows-Display | RESP-01, NP-02 | bleibt als T-02 offen; keine Aussage zur echten OS-Skalierung |
| VIS-02 (offen) | Reine Gradient-Endpunkt-Rechnung für `page-ink`/`hero-ink` unter 4,5:1 in Galaxy (4,21), Orange (2,48), Sky (1,79); gerenderte Positionen bestehen | KON-02, [Analyse §3.2](FHCC-5.0-DESIGN-MASTER-ANALYSE.md) | in der App an jeder gerenderten Position prüfen (A-11, VIS-02) |

### 5.2 Ausdrücklich nicht durchgeführte Prüfungen (nicht bestanden)

| ID | Prüfung | Grund | Geplant in |
| --- | --- | --- | --- |
| NP-01 | CPU-, RAM- und GPU-Messung | Master ist statische Referenzdatei; Budgets gelten für Release-Build | P-01 bis P-08 (App) |
| NP-02 | Echte Windows-DPI-Skalierung 125 %/150 % | Systemeinstellung ohne Owner-Freigabe nicht verändert | D-01/D-02, T-02 |
| NP-03 | Tray-Sichtprüfung (Symbol/Menü) | betrifft die gebaute Desktop-App | D-03, T-01 |
| NP-04 | Screenreader-Prüfung (NVDA/Narrator) | kein Screenreader im Prüflauf | ACC-10 |
| NP-05 | Pixelgenauer Vergleich gegen die spätere Implementierung | P04-05 vergleicht die StarryNight-Himmel-Ebene (7 Themes, 5 Größen) mit dem Master; der vollständige UI-Pixelvergleich steht aus | VIS-01 bis VIS-08 |
| NP-06 | Penetrationstest/WebView2-Härtung der App | nicht Teil der statischen Referenz | SEC-10, Phase 09 |

## 6. Prüfplan für die spätere App-Implementierung (Status: offen)

Alle folgenden Prüfungen sind **offen**, bis die Implementierung nach F0
freigegeben, gebaut und geprüft ist. Jede Prüfung erhält einen Nachweis unter
`reports/phase-04/` oder `reports/screenshots/`.

### 6.1 Visuelle Vergleichstests mit der Original-HTML (V)

| ID | Prüfung | Vorgehen | Nachweis | Status |
| --- | --- | --- | --- | --- |
| VIS-01 | Token-Gleichheit | Für alle 7 Schemes 23 `--spice-*`- und 29 `--fh-*`-Werte der App gegen den Master vergleichen; Abweichungen nur gemäß A-01/A-10 | `visual-diff.json` (Tokens) | **teilweise:** Token-Modul/Vorschau 364/364 Werte exakt (P04-02); P04-03: gebaute Oberfläche spiegelt 364/364 Variablen + `--fh-label-scrim` je Scheme exakt (`theme-mechanik-checks.json`); Pixelvergleich App-Ebene offen (ab F5/P04-11); F3-AUD-01..04 und F3-NK-01/02 ändern keine Token-Werte |
| VIS-02 | Kontrast an gerenderter Position | Text über dem Himmel (Marke, Brotkrume, Label, Hero, Seitenkopf, Fußzeile) in allen 7 Schemes an der tatsächlichen Position messen; Grenze aus §5.1 beachten | Messwerte je Scheme | **teilweise:** Token-Vorschau 63/63 Positionsprüfungen + 63/63 Token-Paare + 21/21 Fokusprüfungen bestanden (P04-02); P04-03 prüft nur Theme-Spiegelung, **keine** Kontrastabnahme der Phase-03-Testoberfläche; **P04-04:** Komponenten-Showcase 1.512/1.512 gerenderte Textpositionen in allen 7 Themes bestanden (je Theme 216: 162 Showcase, 5 Dialog, 13 Flyout und 36 Zustandsmessungen aus 30 Zustandsproben [26 interaktive + 4 Flyout]; 7 × 216 = 1.512 Messungen; 0 Fehler; kleinster Wert 4,58:1 in Galaxy; [P04-04-Prüfbericht](../reports/phase-04/P04-04-PRUEFBERICHT.md) §4, [komponenten-checks.json](../reports/phase-04/komponenten-checks.json)); **P04-05:** 273/273 gerenderte Textpositionen über dem neuen Sternenhimmel (7 Themes × 4 Routen × 3 Animationsphasen, 0 Fehler, kleinster Median 5,37:1 in Sky, kleinster p01 4,65:1; [P04-05-Prüfbericht](../reports/phase-04/P04-05-PRUEFBERICHT.md), [P04-05-Kontrastrohdaten](../reports/phase-04/P04-05-kontrastmessungen.json)); echte App-Positionen außerhalb der geprüften Routen/Showcase inkl. Dialoge/Module/Editoren **verpflichtend offen** (VIS-02 und ACC-07, F2-AUD-03) |
| VIS-03 | Pixelvergleich Standardansichten | App und Master bei identischem Viewport (1440 × 900, 1280 × 820, 940 × 740, 600 × 900, 390 × 844), DPR 1, frischem Profil, gestoppter Animation, fixierter Uhrzeit und identischen Inhalten aufnehmen; Pixel-/Struktur-Diff mit Toleranz und Begründung je Abweichung | `visual-diff.json`, Screenshot-Paare | offen |
| VIS-04 | Pixelvergleich Detailansichten | 33 Moduldetails (Stichprobe mindestens 4 Beispielmodule vollständig, alle 33 auf korrekte Registerzahl), Bot-Profil (5 Register), Serververwaltung (9 Register), Halo, Embed, Website, Accounts, System | Screenshot-Paare | offen |
| VIS-05 | Farb- und Typografievergleich | 7 Schemes im Vollbild, DM Sans geladen (kein Fallback sichtbar), Überschriftengrößen und Radien stichprobenartig messen | Messprotokoll | offen |
| VIS-06 | Zustandsvergleich | Fokus, Hover, gedrückt, deaktiviert, Fehler, Leerzustand, Toast, Dialog, Flyout gegen Master-Aufnahmen | Screenshot-Paare | **teilweise:** P04-04 zeigt alle Zustände in der Komponenten-Showcase und belegt 16 Screenshots (7 Themes, Dialog, Flyout, 7 Zustandsaufnahmen, 16/16 reproduzierbar) sowie 12 Komponententests; Hover/Fokus/Aktiv sind im Browser gerendert und gemessen; Owner-Vergleichsaufnahmen für Fokus/Disabled/Schalter liegen vor; ein Zustands-/Pixelvergleich gegen Master-Aufnahmen auf App-Ebene steht aus |
| VIS-07 | Abweichungsklassifikation | Jede Pixeldifferenz einer Ursache zuordnen: genehmigte Abweichung (A-01 bis A-11), technisch begründet und freigegeben, oder Fehler (Nacharbeit) | Abweichungsliste mit Freigabebezug | offen |
| VIS-08 | Sichtprüfung | Alle Aufnahmen durch Owner/Prüfer gesichtet; Ergebnis schriftlich | Prüfprotokoll | offen |

**Deterministischer Testmodus (AUD-02, verbindlich für VIS-03/VIS-04 und S-01):**

- **Zufall:** `Math.random` wird vor dem Laden der Seite durch einen festen
  Mulberry32-Generator mit Seed **20261219** ersetzt; App und Master verwenden
  denselben Seed. Damit sind Sternenpositionen, Glows und Sternschnuppen-Pfade
  reproduzierbar.
- **Animationen:** Nach dem Laden und nach jedem Ansichtswechsel werden alle
  Animationen über `document.getAnimations()` pausiert und auf den definierten
  Zeitpunkt **1250 ms** gesetzt (endliche Animationen auf `Endzeit − 1 ms`).
  CSS-Übergänge werden im Testmodus auf ihren Endzustand gesetzt
  (`transition:none` nur im Prüfskript), damit keine zeitabhängigen
  Zwischenzustände und Layer-Effekte entstehen. Der Schalter bleibt auf
  „Animation an“ (`data-motion="on"`); der reguläre Master wird nicht verändert
  und `prefers-reduced-motion` wird für die Referenzaufnahmen nicht als Ersatz
  für das Einfrieren verwendet.
- **Gleiche Bedingungen:** Viewport (1440 × 900, 1280 × 820, 940 × 740,
  600 × 900, 390 × 844), DPR 1, Zoom 100 %, frisches Profil, eingebettete
  Schrift DM Sans, identische synthetische Testdaten, identisches Theme. Keine
  Netzwerkdienste, keine Live-Daten, keine Uhrzeit-/Datumsanzeige im Master.
- **Dynamische Bildbereiche:** Sternenfeld (Canvas), Twinkle-Glows und
  Sternschnuppen sind durch Seed und Einfrieren deterministisch und werden
  nicht maskiert. Text-Antialiasing (Subpixel) ist die einzige verbleibende
  Rauschquelle. Falls die spätere App andere Renderer-Rundung zeigt, werden
  solche Bereiche vor dem Vergleich dokumentiert maskiert – niemals
  stillschweigend ausgeblendet.
- **Messbare Pixel-Toleranz:** Ein Pixel gilt als abweichend, wenn ein
  Farbkanal um mehr als **4/255** abweicht (begründet: Subpixel-Antialiasing
  und Farbverlaufs-Rundung bei identischer Schrift; kleine echte
  Designänderungen liegen darüber). Zulässig sind höchstens **0,10 %**
  abweichende Pixel im Gesamtbild und **0,20 %** je benanntem Bereich.
  Strukturelle Abweichungen (fehlende/verschobene Elemente, andere Größen,
  Textinhalt) sind **nie** toleriert und gelten unabhängig vom Pixelanteil als
  Fehler. Tokenwerte werden in VIS-01 exakt (0 Toleranz) verglichen.
- **Nachweis:** `visual-diff.json` enthält Seed, eingefrorenen Zeitpunkt,
  Browser/OS, Viewports, Toleranzen, Anteil abweichender Pixel, mittlere
  Farbdifferenz, Differenzbereiche und Zuordnung nach VIS-07. Toleranzen werden
  vor dem ersten Vergleich festgelegt und nicht nachträglich gelockert.
- **Reguläres Erscheinungsbild:** Der Testmodus ist reiner Prüfcode. Die
  spätere App erhält keine sichtbare Teststeuerung und keinen veränderten
  Standardzustand; die 25 Referenzaufnahmen wurden im deterministischen Modus
  byte-identisch reproduziert (SHOT-02).

### 6.2 Screenshot-Vergleiche (S)

| ID | Prüfung | Vorgehen | Nachweis | Status |
| --- | --- | --- | --- | --- |
| S-01 | Referenzsatz der App | Die **25 Motive** der Master-Referenz mit der App im deterministischen Testmodus aufnehmen (Größen 1440 × 900, 1280 × 820, 940 × 740, 600 × 900, 390 × 844; **alle sieben Schemes** Base, Cotton Candy, Forest, Galaxy, Orange, Sky, Sunrise; inkl. Dialog, Flyout, Moduldetails) | `reports/screenshots/phase04-app/` + Manifest | offen |
| S-02 | Paarweise Gegenüberstellung | App- und Master-Aufnahme je Motiv in einer Galerie nebeneinander, mit Diff-Notiz | `reports/screenshots/designvergleich-app/index.html` | offen |
| S-03 | Vergleichsmatrix | 5 Pflichtpaare aus dem Designvergleich, alle sieben Schemes des Referenzsatzes sowie alle 4 Beispielmodule | Matrix im Prüfprotokoll | offen |
| S-04 | Schmale und mittlere Breiten | 600 × 900 (zweispaltig) und 390 × 844 (einspaltig) für Übersicht, Module, Detail | Screenshots + Sichtprüfung | offen |
| S-05 | Sichtprüfung durch Owner | Vorlage der Galerie zur Abnahme (Gate F4) | Abnahmevermerk | offen |
| S-06 | Aufbewahrung | Aufnahmen versioniert, Manifest mit SHA-256; keine privaten Daten | Manifest, Secret-Scan | offen |

### 6.3 Funktions- und Interaktionstests (F)

Die Master-Baseline hat die folgenden Funktionen bereits bestanden (siehe §4).
Für die App werden dieselben Fälle sowie die zusätzlichen App-Fälle erneut
ausgeführt. Erwartung: gleiches Verhalten; Abweichungen nur gemäß A-01 bis A-11.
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
| F-17 | Deaktivierte und Fehlerzustände | `disabled`, Fehlermeldungen, Fokus auf Fehlerfeld | **teilweise:** P04-04-Komponenten zeigen/beschreiben deaktivierte, geschäftige und Fehlerzustände (Tests, `role="alert"`, `aria-invalid`, Styles); vollständige App-Positionen offen |
| F-18 | Leerzustände | Module, Favoriten, Serverregister, Accounts mit klaren Hinweisen | **teilweise:** P04-04 stellt `EmptyState` (inkl. Tabellen-Leerzustand) bereit und prüft ihn; Einbindung in Module/Favoriten/Serverregister/Accounts offen |
| F-19 | Tastaturbedienung gesamt | alle Bedienelemente per Tab/Enter/Leertaste/Pfeiltasten bedienbar | **teilweise:** P04-04-Tests und Browserprüfung belegen native Bedienung, Pfeiltasten/Home/End (Tabs, ViewToggle, Flyout), Escape und Fokusfalle (Dialog); vollständige App-Tastaturprüfung offen |
| F-20 | Keine Live-Aktionen | keine Discord-, Engine- oder Netzwerkaufrufe in Phase 04; Offline-Kennzeichnung sichtbar | offen |
| F-21 | Echte Datenquelle (App) | Module/Titel/Kategorien/Felder/Beschreibungen aus Registry/Funktionsmatrix gemäß A-01; alle 521 Felder gemäß Abdeckungsmatrix berücksichtigt | offen |
| F-22 | Laufzeitzustände (App) | echte Aktiv-/Inaktiv-/Fehlerzustände ehrlich angezeigt (A-02); simulierte Zustände eindeutig gekennzeichnet | offen |
| F-23 | Persistenz (App) | Speicherung über App-Konfiguration, Schema-Validierung, keine stillen Datenverluste (A-04) | **teilweise:** P04-03 Theme/Animation über zentrale App-Konfiguration Schema v2 inkl. v1→v2-Übernahme, Neustart-, Fehler- und Konflikttests (`ThemeMechanik.test.tsx`, `engine.test.ts`, `configuration.test.ts`, `theme-mechanik-checks.json`); **F3-AUD-01** sichere Backup-Wiederherstellung, **F3-AUD-02** revisionssichere Entwürfe mit Feldabgleich/Konfliktsperre, **F3-AUD-03/04** Generationsschutz und ehrliche Offline-Anzeige, **F3-NK-01/02** Inhaltsabgleich bei gleicher Revision und konsequente Speichersperre während Neuvalidierung; übrige App-Persistenz ab P04-07 offen |
| F-24 | Bewegungsschalter (App) | Verhalten gemäß **A-05 Variante B**: Einstellung dauerhaft speichern und nach Neustart wiederherstellen; `prefers-reduced-motion` beachtet | **bestanden für P04-03-Mechanik:** „Animation an/aus“ speichert `appearance.motion` bestätigt, stellt sie nach Neustart wieder her, `data-motion`, `prefers-reduced-motion` sperrt Schalter ohne Speicherung (Vitest 18/18 Theme-Mechanik, Browserprüfung 13/13); vollständige StarryNight-Animation und App-weite Prüfung folgen P04-05/P04-11 |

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
Owner-Entscheidungen A-01 bis A-11 (Plan §7) verwechselt werden. Freigabebezüge
wie „A-06“ verweisen auf den Plan.

| ID | Prüfung | Erwartung | Status |
| --- | --- | --- | --- |
| ACC-01 | Fokus sichtbar | `:focus-visible` auf allen fokussierbaren Elementen, 2 px Outline, ausreichender Kontrast in allen 7 Schemes | **teilweise:** P04-04-Bibliothek regelt sichtbaren Fokus (`outline: 3px solid var(--fh-action-outline)`, Offset 2 px) statisch und in der Showcase; Abweichung zum Master (dort teils 2 px/3 px bzw. 3 px/3 px) wurde am 20.12.2026 vom Owner als Option A (einheitlich 3 px/Offset 2 px) verbindlich bestätigt; vollständige App-Abdeckung offen |
| ACC-02 | Tab-Reihenfolge | logische Reihenfolge in Kopfleiste, Flyout, Katalog, Detail, Editor, Dialog | offen |
| ACC-03 | Skip-Link (F-A11Y-02) | nur nach Freigabe A-06: Sprung zum Hauptinhalt, im Ruhezustand unsichtbar, bei Fokus sichtbar | offen |
| ACC-04 | Dialog-Fokusfalle | permanenter Fokus im `<dialog>`, Escape schließt, Fokus kehrt zum Auslöser zurück | **teilweise:** P04-04-Dialog in Vitest und Browserprüfung COMP-BR-04 bestanden (Fokusfalle, Escape, Rückgabe); Einbindung in spätere App-Dialoge offen |
| ACC-05 | Fokus nach Neuzeichnen | Favoriten, Filter, Register- und Ansichtswechsel verlieren den Fokus nicht | **teilweise:** P04-04-`Tabs`/`ViewToggle` erhalten den Fokus bei Pfeiltasten-/Ansichtswechsel (Test 8); Favoriten/Filter auf App-Ebene offen |
| ACC-06 | Namen, Rollen, Zustände | Schaltflächen benannt, Felder beschriftet, `aria-pressed`/`aria-expanded`/`aria-current` korrekt, keine doppelten IDs | **teilweise:** P04-04-Komponenten mit Pflicht-Label (`IconButton`), `aria-pressed`, `aria-selected`, `aria-current`, `role="switch"`, `role="alert"`/`role="status"`, `aria-sort`; vollständige App-Prüfung (inkl. `aria-expanded`) offen |
| ACC-07 | Kontrast | alle Text-/Hintergrund-Paare ≥ 4,5:1 (groß ≥ 3:1) in allen 7 Schemes an gerenderter Position (VIS-02) | **teilweise, verpflichtend:** P04-02 Token-Vorschau-Teilnachweis; P04-03 nur Theme-Spiegelung; **P04-04:** 1.512/1.512 Textpositionen der Komponenten-Showcase inkl. Dialog/Flyout sowie Hover-/Fokus-/Aktivzuständen in allen 7 Themes bestanden (30 Zustandsproben je Theme: 26 interaktive + 4 Flyout, 36 Zustandsmessungen, strenge Farbnormalisierung, Alpha-/Opacity-Komposition, Gradients gesperrt), 0 Fehler, kleinster Wert 4,58:1; BEO-01-Nichttextkontrast Schalter 6,54:1–14,37:1; **P04-05:** 273/273 Textpositionen über dem Sternenhimmel in 7 Themes, 4 Routen und 3 Animationsphasen (Median ≥ 4,5:1, ≥ 99 % der Pixel ≥ Schwelle; kleinster Median 5,37:1, kleinster p01 4,65:1); Kontraste an späteren App-Positionen (Dialoge, Module, Editor-/Studio-Ansichten) **weiter verpflichtend offen** |
| ACC-08 | Reduzierte Bewegung | `prefers-reduced-motion` stoppt Animationen, Schalter gesperrt, keine Bewegung bei Seiten-/Dialogwechsel | **teilweise:** P04-03 Mechanik umgesetzt/getestet (`data-motion=off`, Schalter deaktiviert mit Systemhinweis, keine Speicherung; CSS pausiert Animationen/Transitions); **P04-05:** StarryNight vollständig statisch bei `reduce` und bei „Animationen aus“ (Browser ANIM-11/ANIM-12, nativer Reduced-Motion-Lauf in WebView2 mit emuliertem `reduce`); vollständige Seiten-/Dialogwechsel folgen P04-11 |
| ACC-09 | Formulare | sichtbare Labels, Fehlermeldungen mit `role="alert"`, Fehlerfokus, Pflichtwerte erklärt | **teilweise:** P04-04-`Field`/`TextInput`/`Select` mit Label, Hinweis, `role="alert"`-Fehler und `aria-invalid` (Test 3); Fehlerfokus und vollständige App-Formulare offen |
| ACC-10 | Screenreader | NVDA oder Windows Narrator: Übersicht, Modulkatalog, Detailansicht, Dialog, Bot-Editor stichprobenartig; Ergebnis protokolliert (NP-04) | offen |
| ACC-11 | Zoom/Vergrößerung | 200 % Zoom ohne Informationsverlust (siehe R-06) | offen |
| ACC-12 | Tastatur vollständig | alle Funktionen ohne Maus erreichbar, keine Tastaturfallen | **teilweise:** P04-04-Komponenten (Buttons, Felder, Schalter, Tabs, ViewToggle, Dialog, Flyout) getestet; vollständige App-Funktionen offen |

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
| SEC-09 | Secret-Scan und Doku-Prüfung | `npm run check:secrets`, `npm run check:docs`, `npm run check:json`, `npm run check:syntax`, `npm run lint` grün | **lokal bestanden** (P04-03 §8.5, P04-04 §3; `npm run verify` grün, Lint 0 Fehler/4 vorbestehende Warnungen); P04-04-CI erfolgreich (6/6 PR, 3/3 `main`); P04-05 lokal geprüft, CI-Nachweis mit Draft-PR ausstehend |
| SEC-10 | WebView2-Härtung/Penetrationstest | Prüfung der gebauten App (NP-06), spätestens Phase 09 | offen |
| SEC-11 | Regression Phase 03 | `npm run verify:phase03` und CI (Ubuntu + Windows) grün; 52 Vitest-, 20 Rust-, 5 Prozess-/IPC-Tests, 8 SQLite-Prüfungen unverändert | offen |
| SEC-12 | Keine Produktivwirkung | produktive FHCC-4.2-Installation unverändert; keine Systemänderungen ohne Freigabe; synthetische Daten | offen |

### 6.9 Versionsrichtlinie (VER, AUD-03)

Die Master-Version `4.2.1-test.7` ist eine statische Referenzangabe und darf
**nicht** fest in die neue Anwendung übernommen werden. Die tatsächliche
Version kommt aus der zentralen Versionsquelle; Verbindungs- und Datenstatus
werden aus dem tatsächlichen Laufzeitzustand dargestellt. Gestaltung und
Position der ursprünglichen Statusanzeige (Fußzeile/System) bleiben erhalten.

| ID | Prüfung | Vorgehen/Nachweis | Status |
| --- | --- | --- | --- |
| VER-01 | Zentrale Versionsquellen konsistent | `package.json`, `apps/desktop/package.json`, `apps/desktop/src-tauri/tauri.conf.json`, `Cargo.toml` stimmen überein (aktuell 0.3.0) | **Guard bestanden** (`version-policy-check.json`) |
| VER-02 | Keine fest verdrahtete Master-Version | `scripts/check-version-policy.mjs` scannt App-Quellen auf `4.2.1-test.7`; kein Treffer | **Guard bestanden** (0 Treffer) |
| VER-03 | Version aus zentraler Quelle | App-Info liefert `app_version` aus `CARGO_PKG_VERSION`; Vertrag prüft `appVersion` | **Guard bestanden**; App-Nachweis offen |
| VER-04 | Keine erfundene Version in der Oberfläche | Anzeige nur aus App-Info; unbekannter Zustand „Version unbekannt“ | **Guard bestanden**; App-Nachweis offen |
| VER-05 | Statusanzeige dynamisch, Gestaltung/Position erhalten | In der App: Version, Build-/Verbindungs-/Datenstatus aus tatsächlichem Zustand (Offline/Live, Datenstand, ggf. „keine Live-Verbindung“); keine statischen Master-Texte; Gestaltung und Position der Fußzeile/Systemanzeige wie Master; veraltete Werte klar kennzeichnen | **offen** (P04-06/P04-07/P04-09/P04-11) |

Zusätzlich für die Abnahme: Ein Suchlauf über das gebaute Frontend darf
`4.2.1-test.7` nicht als feste Anzeige enthalten (nur in Referenzdokumenten,
Master und Tests synthetischer Altstände zulässig).

### 6.10 Feldabdeckung und Funktionsmatrix (FLD, AUD-01)

Die ausführbaren Prüfungen FLD-01 bis FLD-08 sind mit
`scripts/build-field-coverage.mjs` **bestanden** und in
[FELDABDECKUNGSMATRIX.md](../reports/phase-04/FELDABDECKUNGSMATRIX.md) sowie
`feldabdeckung.json` belegt (33 Module, 521 Felder, 521 eindeutige Schlüssel,
0 Duplikate, 0 nicht zugeordnet, 14 vollständige und 19 auszugsweise
Matrixdetaillisten). Die implementierungsabhängigen Prüfungen bleiben offen:

| ID | Prüfung | Abnahmekriterium | Arbeitspaket | Status |
| --- | --- | --- | --- | --- |
| FLD-01 | 33 Module, 521 Felder, 521 eindeutige Schlüssel | Inventar und Übersicht stimmen überein | P04-00 | **bestanden** |
| FLD-02 | Feldzahlen je Modul stimmen mit der Matrix-Übersicht überein | keine Abweichung; Matrixdetaillisten als vollständig/Auszug gekennzeichnet | P04-00 | **bestanden** |
| FLD-03 | Keine doppelten Feldschlüssel | 0 Duplikate | P04-00 | **bestanden** |
| FLD-04 | Keine nicht zugeordneten Felder | alle Feldschlüssel mit Modulpräfix und Modulzuordnung | P04-00 | **bestanden** |
| FLD-05 | Jedes Feld hat Modul, Ansicht, Arbeitspaket, funktionale Phase | 521/521 Zeilen vollständig; Offline P04-07 / fachlich Phase 06 getrennt | P04-00 | **bestanden** |
| FLD-06 | Detailregister je Modul vorhanden | 33 Module mit mindestens 2 Registern (105 gesamt) | P04-00 | **bestanden** |
| FLD-07 | Fehlende Metadaten offen ausgewiesen | Feldtyp/Validierung/feldspezifische Abhängigkeiten als „nicht belegt – Phase 06“ dokumentiert, keine erfundenen Werte | P04-00 | **bestanden** |
| FLD-08 | Matrix-Detaillisten vollständig/teilweise transparent | 14 vollständig, 19 Auszüge in `matrixPartialModuleIds`; keine stille Kürzung | P04-00 | **bestanden** |
| FLD-09 | App berücksichtigt alle 521 Felder in der Offline-Detailansicht | Jedes der 521 Felder ist in seiner Modulansicht als Offline-Feld/Schalter oder klar gekennzeichneter Platzhalter vorhanden; keine Entfernung/Zusammenfassung ohne Freigabe; Abgleich gegen `feldabdeckung.json` | P04-07 | **offen** |
| FLD-10 | Funktionsmatrix-Detaillisten nachgezogen | Alle 19 Auszugsmodule führen ihre Felder einzeln auf; Abgleich mit Inventar 521/521 | P04-12 (Phase 06) | **offen** |
| FLD-11 | Feldtypen, Validierung, feldspezifische Abhängigkeiten erhoben | Für alle 521 Felder in `packages/contracts` typisiert/validiert und in Matrix nachgetragen; Abweichungen begründet | Phase 06 | **offen** |

## 7. Nachweisablage und Traceability

| Nachweis | Datei (geplant/aktuell) | Erzeugt durch |
| --- | --- | --- |
| Master-Baseline (aktuell) | [design-master-checks.json](../reports/phase-04/design-master-checks.json) | `scripts/check-design-master.mjs` |
| Modulabgleich (aktuell) | [design-master-module-alignment.json](../reports/phase-04/design-master-module-alignment.json) | `scripts/audit-design-master-modules.mjs` |
| Feldabdeckung (aktuell) | [FELDABDECKUNGSMATRIX.md](../reports/phase-04/FELDABDECKUNGSMATRIX.md), [feldabdeckung.json](../reports/phase-04/feldabdeckung.json) | `scripts/build-field-coverage.mjs` |
| Theme-Referenz (aktuell) | [THEME-REFERENZ.md](../reports/phase-04/THEME-REFERENZ.md) | aus `design-master-checks.json` und Referenzaufnahmen |
| Versionsrichtlinie (aktuell) | [version-policy-check.json](../reports/phase-04/version-policy-check.json) | `scripts/check-version-policy.mjs` |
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
| Modulabgleich mit Funktionskatalog | [MODUL-ABGLEICH-DESIGN-MASTER.md](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md) | erledigt; A-01 freigegeben |
| AUD-01 Feldabdeckung | FLD-01 bis FLD-11, [FELDABDECKUNGSMATRIX.md](../reports/phase-04/FELDABDECKUNGSMATRIX.md) | FLD-01..08 bestanden; FLD-09..11 offen (Phase 06/P04-12) |
| AUD-02 Deterministischer Testmodus | SHOT-02, VIS-03/04, S-01, Abschnitt 6.1 | Testmodus bestanden; App-Vergleich offen |
| AUD-03 Versionsrichtlinie | VER-01 bis VER-05, `version-policy-check.json` | Guard bestanden; VER-05 offen (App) |
| AUD-04 Theme-Dokumentation | 25 Referenzaufnahmen, [THEME-REFERENZ.md](../reports/phase-04/THEME-REFERENZ.md) | erledigt (Master) |
| AUD-05 Eindeutige IDs | Abschnitt 1.1, Namensräume VIS/V | erledigt |
| Visuelle Vergleichstests | VIS-01 bis VIS-08, S-01 bis S-06 | Master-Baseline bestanden; App offen |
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
eine dokumentierte, vom Owner freigegebene Abweichung (A-01 bis A-11)
vorliegt. Offene Punkte aus §5 bleiben offen, bis der Nachweis in §6
vorliegt; sie werden in [FHCC-5.0-OFFENE-PUNKTE.md](FHCC-5.0-OFFENE-PUNKTE.md)
geführt. **F0** ist bedingt erteilt; bis zur Bestätigung der F0-Auflagen durch
die unabhängige Kontrolle beginnt keine Implementierung (insbesondere nicht
P04-02). Die Gates F0 bis F7 werden weder übersprungen noch eigenständig als
abgeschlossen markiert.
