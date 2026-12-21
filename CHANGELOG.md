# Changelog – FHCC 5.0

Alle wichtigen Änderungen an diesem Repository. Format orientiert sich an
*Keep a Changelog*; Versionen vor der Technologieentscheidung sind
Vorabstände ohne Produktrelease.

## [Unveröffentlicht] – 2026-12-20

Phase-03-Abschluss und Phase-04-Entwurf. **Kein Produktrelease, keine
Designabnahme, keine produktive Installation, keine Migration.**

### Runde 16 – P04-05 Nachbesserung 01 (Variante B) (21.12.2026)

Der Owner hat den P04-05-Stand nicht abgenommen und Variante B freigegeben:
technische Ursachenanalyse und visuell gleichwertige Optimierung bei
unverändertem Design-Master (SHA-256 `44ee7baa…c202d`), ohne Budget-
abschwächung und ohne Merge/F4-Freigabe.

- **Native Fensterzustandserkennung (SN-REV01/02):** `window_get_state` und
  dedupliziertes Ereignis `fhcc://window-state` in
  `apps/desktop/src-tauri/src/lib.rs`, Zod-validierte Frontend-Brücke und
  Controller-Anbindung. Minimierung/Tray pausieren nativ, Wiederherstellung
  nimmt Twinkle und Sternschnuppen wieder auf, Fokusverlust pausiert nicht;
  keine neue Capability/Permission, kein Polling, ein Listener mit Cleanup.
- **Optimierung (SN-REV06/07):** ausschließlich `will-change:auto` im
  pausierten/ausgeschalteten Zustand; aktive Master-Regeln, Formel, Ebenen,
  Farben, Geschwindigkeiten und Sternschnuppen-Dauern (3–5 s/3–6 s) bleiben
  unverändert.
- **Messung (SN-REV03–05, 08–10):** erweiterte rollen-/enginebasierte
  Messmethodik (dediziert/gemeinsam genutzter GPU-Speicher, WMI-CPU-
  Gegenprüfung, Umgebung/Hintergrundlast), native Reduced-Motion-Messung ohne
  Emulation, Minimierung, Wiederherstellung, Tray, Dialogreaktion und
  vollständiger 1-h-Soak. **P-08 ist behoben**; P-01/P-04 bleiben wegen der
  WebView2-Frame-/Compositing-Grundlast außerhalb der Grenzwerte (Ursachen
  und konkrete Alternativen im Nachbesserungsbericht).
- **Visuelle Prüfung (SN-REV11):** deterministischer Master-Vergleich und
  Kontrastprüfung erneut bestanden (31/31, 11 Vergleiche, 273 Kontraste,
  35 Screenshots, Repro byte-identisch); tatsächliche Sichtprüfung von
  16 PNGs getrennt dokumentiert.
- **Regression (SN-REV12):** alle vorhandenen Prüfungen erneut ausgeführt;
  Tests erweitert (118 Unit-Tests, 22 Rust-Tests), keine Abschwächung, keine
  Überschreibung historischer ANIM-IDs. Details, Rohdaten, Sichtprüfung und
  Prüftabelle im
  [Nachbesserungsbericht](reports/phase-04/P04-05-NACHLESSERUNG-01.md).
  **Weiterhin Draft-PR #25, keine Selbstabnahme, kein Merge, F4 offen,
  P04-06+ gesperrt.**

### Runde 15 – P04-05 StarryNight und Animationen umgesetzt und als Draft-PR vorgelegt (20.12.2026)

Der Owner hat P04-05 – StarryNight und Animationen am 20.12.2026 auf Grundlage
von `45cfe6390f224dfc7db66a7a01f9c8af9a726e4e` ausdrücklich freigegeben. Die
Umsetzung erfolgt ausschließlich auf dem Branch
`feat/phase-04-p04-05-starrynight-animationen`; der Design-Master bleibt
unverändert (SHA-256 `44ee7baa…c202d`, 348.905 Bytes).

- **Umsetzung:** Gekapselte StarryNight-Komponente
  (`apps/desktop/src/components/starrynight/`) mit Master-Formel
  `ceil(Breite × Höhe / 4000)`, DPR/Resize (150 ms entprellt),
  4 Twinkle-Ebenen, 4 WAAPI-Sternschnuppen (Erststart 3–5 s, Wiederholung
  3–6 s), Pause bei verborgener/minimierter Oberfläche,
  `prefers-reduced-motion`, deterministischem Testmodus mit eigenem
  Mulberry32-Strom; ThemeProvider bleibt alleinige Autorität; keine zweite
  Ablage; keine eigenmächtigen visuellen Animationsänderungen.
- **Tests/Nachweise:** Vitest 115/115 (12 Dateien, davon 12 StarryNight-Tests),
  Typecheck bestanden, `starrynight:check` 31/31, 35 Screenshots,
  11 Vergleichspaare App ↔ Master (0 abweichende Pixel), 273/273
  Kontrastmessungen, deterministische Wiederholung byte-identisch; native
  Leistungsmessung in `reports/phase-04/animation-budget.json` mit
  ausdrücklich benannten offenen Nachweisen (u. a. 1-h-Soak, native
  Systempräferenz ohne Emulation, Dialog-/Akzent-Benchmark). **Ergebnis:**
  11 von 21 Budgetprüfungen bestanden; überschritten bzw. nicht erfüllt sind
  P-01 (CPU), P-04 (GPU), P-05 (Frame-P95 20,5 ms), P-07 (Reduced-Motion-CPU
  1,10 %) und P-08 (native Minimierung pausiert nicht; CPU 11,43 %, GPU 5,31 %);
  P-02/P-03 kurzfristig bestanden, 1-h-Soak offen; P-06-Teil bestanden. Keine
  eigenmächtige visuelle Vereinfachung (A-08); F4 nicht abnahmefähig. Details im
  [P04-05-Prüfbericht](reports/phase-04/P04-05-PRUEFBERICHT.md).
- **Statuskorrektur P04-04:** README, Phase-04-Plan, Prüfplan, FRONTEND,
  OFFENE-PUNKTE und dieser Eintrag führen P04-04 nun anhand der dokumentierten
  Owner-Abnahme (20.12.2026, Grundlage `d1dd798`) und des Merges in `main`
  (Merge-Commit `10b7990`) als F3-abgenommen und gemergt; die historischen
  P04-04-Nachweise bleiben unverändert.
- **Abgrenzung:** P04-05 ist als Draft-Pull-Request #25 zur unabhängigen Kontrolle
  vorgelegt (<https://github.com/fallenangelsys/FHCC-5.0/pull/25>); CI 6/6
  erfolgreich für `50b1d87`; keine Selbstabnahme, kein Merge nach `main`, keine Abnahme von
  F4 und keine Freigabe von P04-06 oder späteren Arbeitspaketen. Das alte
  FHCC-4.2-Projekt und die Windows-Systemeinstellungen blieben unangetastet.

### Runde 14 – P04-04 Owner-Abnahme und Merge nach main (20.12.2026)

Der Owner hat am 20.12.2026 die ausdrückliche fachliche Abnahme von P04-04 –
Komponentenbibliothek und Showcase auf Grundlage des geprüften Stands
`d1dd798ed1bba6e50994181c69645db6a012add0` erteilt. Vor dem Merge wurden
PR-Umfang, Master-Integrität und CI (6/6 für `d1dd798`) geprüft. PR #24 wurde
anschließend als Merge-Commit `10b7990bb27459e856c3f4c1f35e3b94182a8ec7` in
`main` gemergt; die CI auf `main` war erfolgreich (3/3). Die Abnahme gilt
ausschließlich für P04-04 und nicht als vollständige App-, Barrierefreiheits-
oder Performance-Abnahme; F3-FOLLOW-01/02 und alle übrigen offenen
Prüfanforderungen bleiben erhalten; **P04-05+ bleibt gesperrt**.
Dokumentiert in `reports/phase-04/P04-04-OWNER-ABNAHME.md` und
`reports/phase-04/P04-04-MERGE-ABNAHMEBERICHT.md`.

### Runde 13 – P04-04 Prüfplan VIS-02 redaktionell bereinigt (20.12.2026)

Der in der Gegenprüfung bemerkte Widerspruch in Prüfplan VIS-02 wurde anhand
der Rohdaten korrigiert. Je Theme gelten 216 Messungen: 162 Showcase, 5 Dialog,
13 Flyout und 36 Zustandsmessungen aus 30 Zustandsproben (26 interaktive +
4 Flyout); über sieben Themes sind das 7 × 216 = **1.512 Messungen**.
Abnahmevorlage, Patch und Dateimanifest sowie die betroffenen Berichte und
Statusstellen wurden aktualisiert. Keine Änderung an Anwendungscode,
Design-Master, Design-Tokens oder Prüfverfahren. PR #24 bleibt Draft und
ungemergt; keine Selbstfreigabe; Owner-Abnahme ausstehend; **P04-05+ gesperrt**.

### Runde 12 – P04-04 redaktionelle Auflagen aus der Gegenprüfung (20.12.2026)

Die unabhängige Gegenprüfung von Draft-PR #24 (Head `e700745`) hat P04-04
technisch bestätigt und zwei redaktionelle Auflagen benannt. Beide wurden
ausschließlich in der Dokumentation umgesetzt; keine Änderung an
Anwendungscode, Design-Master, Design-Tokens oder Prüfverfahren.

- **Zustandsproben korrigiert:** Einheitlich 30 Zustandsproben je Theme
  (26 interaktive Proben: 9 Hover, 9 Fokus, 8 Aktiv; 4 Flyout-Proben: 2 Hover,
  2 Fokus) mit insgesamt 36 Zustandsmessungen je Theme.
- **Disabled-Beschreibung präzisiert:** Button, Icon, Suche und Schalter nutzen
  `--fh-soft`/`--fh-on-panel-muted` mit `opacity: 1`; Tabs und Kategorien
  behalten ihren transparenten bzw. umgebenden Token-Hintergrund mit
  `--fh-on-panel-muted` und `opacity: 1`; alle Disabled-Positionen bestehen die
  Kontrastmessung.
- **Nachweise/Status:** Alle betroffenen Berichte und Statusstellen, Patch und
  Dateimanifest aktualisiert; Abnahmevorlage
  `reports/phase-04/P04-04-ABNAHMEVORLAGE.md` erstellt.
- **Unverändert:** PR #24 bleibt Draft und ungemergt; keine Selbstfreigabe;
  Owner-Abnahme der Komponenten ausstehend; F3-FOLLOW-01/02 sowie VIS-/ACC-/
  Performance-/Tauri-/WebView2-/DPI-Prüfungen offen; **P04-05+ gesperrt**.

### Runde 11 – P04-04 Owner-Entscheidungen und erneute Kontrolle (20.12.2026)

Der Owner hat die vier offenen P04-04-Punkte am 20.12.2026 verbindlich als
**Option A** bestätigt: Fokusrahmen einheitlich 3 px/Offset 2 px, deaktivierte
Schaltflächen mit tokenbasierten Farben und `opacity: 1` (Button/Icon/Suche/
Schalter: `--fh-soft`/`--fh-on-panel-muted`; Tabs/Kategorien: umgebender bzw.
transparenter Hintergrund, `--fh-on-panel-muted`), sofortiges Schließen des Dialogs,
Schalter-Thumb mit Master-Token `--fh-action-ink`. Die Umsetzung bleibt
unverändert; keine Token-/Master-Änderung. Die Entscheidungen sind in
`reports/phase-04/P04-04-OWNER-ENTSCHEIDUNGEN.md` verbindlich dokumentiert.

- **Erneute Kontrolle:** Alle Befunde REV-01..REV-15, N-04..N-07 und BEO-01
  einzeln geprüft; vollständiger Bericht in
  `reports/phase-04/P04-04-ABNAHMEBERICHT.md`.
- **Nachweise erneut ausgeführt:** Build und Typecheck grün; `components:check`
  19/19; `check-component-reproducibility.mjs` **16/16 Screenshots
  byte-identisch**; 1.512 Kontrastmessungen, 0 Fehler, min. 4,5807:1; Vitest
  103/103; Node 30/30; Master unverändert.
- **Sichtprüfung:** Alle sieben Theme-Gesamtaufnahmen wurden in voller Länge
  gesichtet; keine Darstellungsfehler oder Reste geschlossener Overlays.
- **Offen:** unabhängige Gegenprüfung und Owner-Abnahme der Komponenten;
  F3-FOLLOW-01/02; VIS-/ACC-/Performance-/Tauri-/WebView2-/DPI- und
  vollständige App-Prüfungen; **P04-05+ gesperrt**; PR #24 bleibt Draft.

### Runde 10 – P04-04 Nachbesserung nach unabhängiger Kontrolle (20.12.2026)

Die unabhängige Kontrolle von Draft-PR #24 (Stand `ffe87d0`) hat P04-04 nicht
abnahmereif bewertet (N-04..N-07, REV-01..REV-15, BEO-01). Die autorisierten
Nachbesserungen wurden ausschließlich innerhalb P04-04 auf dem vorhandenen
Branch `feat/phase-04-p04-04-komponentenbibliothek` umgesetzt. Keine Änderung
an Design-Master, Tokens, CI-Workflows, Branch-Protection, Datenbank oder
produktiven Discord-Aktionen; P04-05+ bleibt gesperrt.

- **Funktional:** native `<dialog>`-Modalität (`showModal()`/`:modal`,
  Hintergrundsperre, Backdrop, Fokusfalle, Rerender-Fokus, Escape/Rückgabe);
  Flyout-Initialfokus, Kontextbindung und Fokus-Rückgabe; DataTable-Zeilenaktion
  als echte Schaltfläche ohne Doppelauslösung; Tabs manuell mit genau einer
  Aktivierung und echten `tabpanel`/ARIA-Beziehungen; native `ul`/`li`-Listen;
  sichtbar deaktivierte Suche.
- **Kontrast:** gemeinsame strenge Farbnormalisierung F2-AUD-01, Prozent-Alpha,
  Fehler für ungültige/nicht unterstützte Farben und Gradients,
  Alpha-/Opacity-Komposition; Vollständigkeitsprüfung (leere/unvollständige/
  nicht endliche Mengen nie PASS); 7 Themes mit **1.512 Messungen** inkl.
  30 Zustandsproben je Theme (26 interaktive Hover-/Fokus-/Aktiv-Proben + 4
  Flyout-Zustandsproben; 36 Zustandsmessungen), 0 Fehler, min. 4,58:1;
  BEO-01-Nichttextkontrast Schalter 6,54:1–14,37:1 (Master-Token
  `--fh-action-ink`, keine Token-Änderung).
- **Screenshots/Qualität:** deterministischer Freeze inkl. `::backdrop`,
  geschlossene Overlays unsichtbar, **16 Screenshots** (7 Themes, Dialog,
  Flyout, 7 Zustände), Manifest v2/Galerie, **16/16 byte-identisch** über zwei
  aufeinanderfolgende Läufe (`P04-04-screenshot-repro.json`).
- **Master/Bewegung:** Abweichungsmatrix vollständig
  (`P04-04-MASTER-ABDECKUNG.md`, Dialog-Radius-Kaskade final 24 px korrigiert);
  Kartenradius 22 px, Modulkachel-Padding 17 px, Dialog-/Toast-Eingangs-
  animationen und weitere Master-Werte angeglichen; verbleibende Punkte
  (Fokusmaß, Disabled-Opacity, Dialog-Schließphase, BEO-01-Optionen) mit
  Vergleichsaufnahmen zur Owner-Entscheidung vorgelegt
  (`P04-04-OWNER-ENTSCHEIDUNGEN.md`). `html[data-motion="off"]` deaktiviert
  Übergänge/Animationen/Transformationen inklusive Dialog/Backdrop/Toast.
- **Tests/Nachweise:** `components:check` **19/19** (8 statisch, 11 Browser);
  Vitest **103/103** (12 P04-04-Tests); Node **30/30** (3 neue
  Validierungs-Regressionstests); Prozess 5/5; `theme:check` 13/13 (danach
  zurückgesetzt); Typecheck/Build/Verify grün; Lint 0 Fehler/4 vorbestehende
  Warnungen; Master-Hash unverändert.
- **Offen:** erneute unabhängige Kontrolle, Owner-Abnahme und
  Owner-Entscheidungen; F3-FOLLOW-01/02; VIS-/ACC-/Performance-/Tauri-/
  WebView2-Prüfungen; **P04-05+ gesperrt**. PR #24 bleibt Draft; kein Merge.

### Runde 9 – F3-Teilabnahme P04-03, Folgeauflagen und P04-04 Komponentenbibliothek (20.12.2026)

Der Owner hat die **F3-Teilabnahme ausschließlich für P04-03** auf Grundlage
von `c2ea925b115af58cc23719ecd6dc46913f1ebaed` erteilt (F3-AUD-01..04 sowie
F3-NK-01/02 akzeptiert; Restrisiken R-01..R-03 für den begrenzten
Entwicklungsumfang akzeptiert und verbindlich nachzuverfolgen) und
**ausschließlich P04-04 – Komponentenbibliothek** freigegeben. **F3-FOLLOW-01**
(serverseitige Absicherung gegen Inhaltsänderungen bei identischer Revision vor
produktiver Modulkonfigurationsspeicherung) und **F3-FOLLOW-02**
(deterministische Tests für Backup-Zwischenfehler, parallele Speichervorgänge
und Verbindungsabbrüche vor produktiver Freigabe der Konfigurationsarchitektur)
bleiben verbindlich offen und sind nicht Teil von P04-04. **F3-FOLLOW-03** ist
umgesetzt: P04-03-Prüfbericht korrigiert (10 Screenshots, 534 relative Links
im damaligen Lauf), Backup-Garantien und ihre Grenzen in
[CONFIGURATION.md](docs/architecture/CONFIGURATION.md) §3 präzisiert.
**P04-05 und alle nachfolgenden Arbeitspakete bleiben gesperrt.** Keine
Änderung am Design-Master, keine produktiven Discord-Aktionen,
Datenbankoptimierung, Legacy-Migration oder Änderung der produktiven
FHCC-4.2-Installation.

#### Hinzugefügt

- **Zentrale Komponentenbibliothek `apps/desktop/src/components/ui-kit/`:**
  typisierte und zentral exportierte Bausteine (`Icon`, `Button`/`IconButton`/
  `SearchButton`, `Field`/`TextInput`/`TextArea`/`Select`/`Switch`, `Pill`/
  `StatusChip`/`FavoriteButton`/`StatusDot`, `Card`/`Metric`/`ModuleTile`/
  `CategoryButton`, `NoticeBox`/`EmptyState`/`Toast`/`RetryAction`, `Dialog`/
  `Flyout`, `DataTable`/`List`/`ListRow`/`ViewToggle`/`Tabs`/`FileUpload`),
  tokenbasiertes `ui-kit.css` (24 Tokens, keine Farbwerte, keine externen
  Ressourcen), `ui.tsx` als Re-Export; alle sieben Themes berücksichtigt.
- **Showcase-Route `/components`** mit allen Komponenten und Zuständen
  (Standard, deaktiviert, Busy/Laden, Fehler, Leerzustand) als technische
  Prüffläche, ausdrücklich keine endgültige Ansicht; Nav-Eintrag
  „Komponenten“.
- **Zustände, Tastatur/Fokus, Barrierefreiheit:** sichtbarer Fokus
  (`:focus-visible`), `aria-busy`, `role="status"`/`role="alert"`,
  `aria-invalid`, `aria-pressed`/`aria-selected`/`aria-current`/`aria-sort`,
  Dialog-Fokusfalle/Escape/Fokus-Rückgabe, Flyout mit Pfeiltasten/Home/End/
  Escape und `inert`/`aria-hidden`, Tabs/ViewToggle mit Pfeiltasten, Switch als
  Checkbox mit `role="switch"`, reduzierte Bewegung.
- **Tests:** `apps/desktop/src/Komponenten.test.tsx` (10 Tests);
  `scripts/check-components.mjs` (`npm run components:check`, 13/13: 7
  statische + 6 Browserprüfungen mit Chrome Headless, Kontrast A-11 an 1.190
  gerenderten Textpositionen in 7 Themes, 0 Fehler, kleinster Wert 4,58:1 in
  Galaxy, Fokus-/Escape-Prüfungen Dialog/Flyout, keine externen Anfragen,
  9 Screenshots unter `reports/screenshots/komponenten/` inkl. `manifest.json`
  und Galerie).
- **Nachweise/Dokumentation:**
  [P04-04-Prüfbericht](reports/phase-04/P04-04-PRUEFBERICHT.md),
  [Komponentenmatrix](reports/phase-04/KOMPONENTENMATRIX.md),
  [komponenten-checks.json](reports/phase-04/komponenten-checks.json);
  Phase-04-Plan (§3.5, §4, §11), Prüfplan (Teilnachweise VIS-02, VIS-06,
  F-17..F-19, ACC-01/04/05/06/07/09/12, SEC-09),
  [OFFENE-PUNKTE](docs/FHCC-5.0-OFFENE-PUNKTE.md) (O-04, O-19, O-20, O-22,
  neu O-23) und [FRONTEND.md](docs/architecture/FRONTEND.md) aktualisiert.

#### Prüfungen (lokal, 20.12.2026)

- `npm run components:check` **13/13 bestanden** (1.190 Kontrastpositionen,
  min. 4,58:1, 9 Screenshots); Vitest **101/101** (11 Dateien, inkl.
  `Komponenten.test.tsx` 10/10); Node **27/27**; Prozess **5/5**;
  `theme:check` **13/13** (P04-03-Regression, 10 Screenshots, danach
  Nachweise auf committeten Stand zurückgesetzt); `typecheck`, Vite-Build und
  `npm run verify` grün; Lint 0 Fehler, 4 vorbestehende Warnungen;
  Syntax/JSON/Docs/Prototypen/Secret-Scan grün; Design-Master unverändert
  (SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes).
- **GitHub/CI:** Für P04-04 liegt noch kein Commit/Pull Request/CI-Nachweis
  vor; die Änderungen sind lokal im Arbeitsbaum auf Basis `c2ea925`.
- **Prüfvorbereitung (20.12.2026):** P04-04 vorläufig zur unabhängigen
  Kontrolle entgegengenommen, keine fachliche Abnahme/Freigabe; Prüfstand
  gebündelt in [P04-04-PRUEFSTAND.md](reports/phase-04/P04-04-PRUEFSTAND.md)
  (Git-Diff, Dateimanifest, Master-Abdeckung, Zustandsmatrix, Bridge-Grenzen,
  Umfangsaudit, Commit-/PR-Plan); Prüfskript um Rohdaten der 1.190
  Kontrastmessungen erweitert ([P04-04-kontrastmessungen.json](reports/phase-04/P04-04-kontrastmessungen.json));
  keine App-/Komponentenänderung, kein Commit/Push/PR, P04-05+ gesperrt.
- **Weiterhin offen:** unabhängige Kontrolle und Owner-Abnahme der
  Komponenten (F3); F3-FOLLOW-01/02; VIS-01..VIS-08 und ACC-01..ACC-12 auf
  App-Ebene; Kontraste an späteren App-Positionen (VIS-02/ACC-07); T-01/T-02;
  echte Tauri-/WebView2- und Screenreader-Prüfung; **P04-05+ gesperrt**.

### Runde 8 – Nachkontrollen F3-NK-01/02 zu P04-03 (19.12.2026)

Unabhängige statische Nachkontrolle von Stand `3f45caa` bestätigt Merges
PR #20/#21, alle zwölf erfolgreichen CI-Jobs und unveränderten Design-Master;
**F3 weiter vorläufig nicht freigegeben**. Ausschließlich die autorisierten
Nachkontrollen innerhalb P04-03 wurden umgesetzt; keine Änderung am
Design-Master, keine produktiven Systemänderungen, keine Legacy-Migration oder
Datenbankoptimierung, **P04-04+ gesperrt**.

#### Behoben / präzisiert

- **F3-NK-01 Inhaltsabgleich bei identischer Revision:** `SettingsPage` bricht
  den Entwurfsabgleich nur noch bei gleicher Revision **und** gleichem
  bestätigtem Inhalt ab; dieselbe Revisionsnummer mit abweichendem Inhalt
  (Neustart/Wiederherstellung/Neuerzeugung) wird feldbezogen abgeglichen bzw.
  als Konflikt erkannt. Alte Entwürfe überschreiben keine geänderten Werte.
  2 neue Regressionstests.
- **F3-NK-02 Speichersperre während Neuvalidierung:** `ThemeProvider` sperrt
  über synchronen Lade-Status und bestätigte Engine-Instanz (`validatedEpoch`)
  sofort; `ThemeControl` und `SettingsPage` deaktivieren Speichern außerhalb
  von `ready`, `save()`/`saveValues()` lehnen Speichern während `loading` ab.
  1 neuer Regressionstest.
- **Backup-Dokumentation:** Fehlerfall nach erfolgreichem Backup-Schreiben,
  aber vor erfolgreichem Schreiben der Hauptdatei in
  [CONFIGURATION.md](docs/architecture/CONFIGURATION.md) §3/§6 präzisiert
  (Hauptdatei bleibt gültig/unverändert, Backup gültig, kein Datenverlust).
- **Visuelle Sichtprüfung:** neue Aufnahmen `offline.png` und `loading.png`
  (Theme-Mechanik-Screenshots, 10 gesamt) erzeugt, gesichtet und über neuen
  Check THEME-BR-08 programmatisch geprüft; Galerie/Manifest aktualisiert.

#### Prüfungen

- Vitest **91/91** (ThemeMechanik 18, Konfiguration 17), `theme:check` **13/13**
  (10 Screenshots), Node **27/27**, Prozess **5/5**, Typecheck, Vite-Build,
  Lint 0 Fehler (4 vorbestehende Warnungen), Syntax/JSON/Doku/Prototypen/
  Secret-Scan grün; Design-Master unverändert (SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`).
- Details und GitHub-/CI-Referenzen im
  [P04-03-Prüfbericht](reports/phase-04/P04-03-PRUEFBERICHT.md) §8.
- **Weiterhin offen:** unabhängige Nachkontrolle/F3, VIS-02/ACC-07,
  VIS-01..VIS-08, StarryNight-Animation, T-01/T-02.

### Runde 7 – Nachbesserungen F3-AUD-01..04 zu P04-03 (19.12.2026)

Unabhängige Kontrolle von P04-03 auf Stand `8152b86`: PR #18/#19, CI-Läufe,
unveränderter Design-Master und Implementierungsumfang bestätigt; **F3
vorläufig nicht freigegeben**. Ausschließlich die autorisierten Nachbesserungen
innerhalb P04-03 wurden umgesetzt; keine Änderung am Design-Master, keine
produktiven Daten/Discord-/Systemänderungen, keine FHCC-4.2-Migration oder
Datenbankoptimierung, **P04-04+ gesperrt**.

#### Behoben

- **F3-AUD-01 Sichere Backup-Wiederherstellung:** `ConfigStore` trennt lesende
  Prüfung (`inspectFile`) und schreibende Schritte; Sicherungen werden nur aus
  gültigem Inhalt geschrieben; eine beschädigte Hauptdatei ersetzt nie ein
  gültiges Backup; eine gültige Schema-v1-Sicherung wird sicher in die
  Hauptdatei übernommen (v2) und bleibt selbst byte-identisch erhalten;
  Schreibfehler lassen Hauptdatei/Backup unverändert. 4 neue Konfigurationstests.
- **F3-AUD-02 Revisionssichere Entwürfe:** Entwürfe in `SettingsPage` sind an
  `baseRevision`/`baseValues` gebunden; Feldabgleich übernimmt unveränderte
  Felder, erhält eigene Änderungen und sperrt bei beidseitiger Änderung
  desselben Felds das Speichern (Konfliktmeldung). `saveValues` speichert nur
  mit der Ausgangsrevision. 2 neue Theme-Mechanik-Tests; Theme-Wechsel +
  offener Entwurf bleiben kombiniert.
- **F3-AUD-03 Asynchrone Zustandskonsistenz:** Generations-/Instanzschutz für
  Lade- und Speichervorgänge; verspätete Antworten überholter Instanzen oder
  Verbindungen werden verworfen; Speichern ist während ungeklärter
  Neuvalidierung gesperrt. 2 neue Tests mit verzögerten Antworten, Neustart
  und Verspätungen.
- **F3-AUD-04 Ehrliche Offline-Anzeige:** Nach Engine-Ausfall bleibt das zuletzt
  bestätigte Design in der Sitzung sichtbar, wird als „derzeit nicht
  überprüfbar“ gekennzeichnet und Speichern bleibt gesperrt; Erststart ohne
  Konfiguration fällt auf `Base`/`an` zurück; Neustart lädt neu. Keine
  zusätzliche persistente Ablage. 1 neuer Test; dokumentiert in
  [CONFIGURATION.md](docs/architecture/CONFIGURATION.md) §4a.

#### Prüfungen

- Vitest **88/88** (ThemeMechanik 15, Konfiguration 17), `theme:check` 12/12,
  Node-/Prozess-Tests, Typecheck, Vite-Build, Lint 0 Fehler; Details und
  GitHub-/CI-Referenzen im [P04-03-Prüfbericht](reports/phase-04/P04-03-PRUEFBERICHT.md) §7.
- **Weiterhin offen:** unabhängige Nachkontrolle/F3, VIS-02/ACC-07,
  VIS-01..VIS-08, StarryNight-Animation, T-01/T-02.
- **GitHub/CI:** PR #20, Commit `40b7a21`, Merge `8809eb5`; CI-Run
  50532702306 (PR) und 50533326843 (`main`) erfolgreich; Referenzen über
  Nachweis-Commit/PR ergänzt.

### Runde 6 – F2-Abnahme P04-02 und P04-03 Theme-Mechanik (19.12.2026)

Der Owner hat **F2 für P04-02 auf Grundlage `9d6dd588b106594a8dcf2a6dc571f0c9a3d1260c`
abgenommen** (F2-AUD-01/02 behoben, F2-AUD-03-Auflage erfüllt; VIS-02/ACC-07
an App-Positionen bleiben verpflichtend offen) und **ausschließlich P04-03 –
Theme-Mechanik** freigegeben. Keine Änderung am Design-Master, keine
produktive Installation, keine Discord-Verbindung, keine Migration,
keine Systemänderung; **P04-04+ nicht begonnen, F3-Abnahme ausstehend**.

#### Hinzugefügt

- **Zentrale Konfiguration Schema v2:** `appearance: { scheme, motion }` in
  `@fhcc5/contracts` (7 Schemes, strikt validiert), Defaults `Base`/`an`, in
  `@fhcc5/configuration` inkl. dokumentierter, getesteter v1→v2-Übernahme
  (Backup `.bak`, atomarer Write, Werte/Revision erhalten, ungültige v1 bleibt
  unangetastet); `CONFIG_SCHEMA_VERSION` von 1 auf 2. Interne
  Schema-Übernahme, **keine** FHCC-4.2-Migration.
- **Theme-Mechanik in `apps/desktop`:** `ThemeProvider` (einzige Lade-/Speicher-
  stelle, Validierung, kein `localStorage`), `ThemeControl` in der Kopfleiste
  (Design-Auswahl mit 7 Schemes, Schalter „Animation an/aus“ mit
  `aria-pressed`), CSS-Spiegelung `data-fh-scheme`/`data-motion`, Fallback
  `Base`/`an` bei nicht erreichbarer/ungültiger Konfiguration,
  `prefers-reduced-motion` mit Vorrang und gesperrtem Schalter, ehrliche
  Fehler-/Konfliktmeldungen mit „Aktuellen Stand neu laden“; Einstellungsseite
  nutzt denselben Provider und dieselbe Revision (keine widersprüchlichen
  Saves).
- **Token-Einbindung:** `@fhcc5/design-tokens` in Desktop-Abhängigkeiten,
  Vite-/TS-Alias und `main.tsx`; `apps/desktop/src/styles.css` vollständig auf
  Token-Variablen umgestellt (keine hartcodierten Farben, keine neuen Farben,
  keine Änderung am Master); Theme-Wechsel vollständig offline-fähig.
- **Tests/Nachweise:** `ThemeMechanik.test.tsx` (10 Tests: Erststart, 7
  Schemes, Neustart, Engine nicht erreichbar, ungültige Werte, alte
  Schema-Version, Speicherfehler, Revisionskonflikt, reduzierte Bewegung,
  gemeinsame Konfigurationsschicht); Konfigurations-/Engine-Tests inkl.
  v1→v2, Speicherfehler und echtem Engine-Neustart;
  `scripts/check-theme-mechanism.mjs` (12/12, 364 Variablen + Scrim je Scheme,
  7 Theme- + 1 Einstellungs-Screenshot unter
  `reports/screenshots/theme-mechanik/`); [P04-03-Prüfbericht](reports/phase-04/P04-03-PRUEFBERICHT.md),
  [theme-mechanik-checks.json](reports/phase-04/theme-mechanik-checks.json),
  [CONFIGURATION.md](docs/architecture/CONFIGURATION.md) auf Schema v2/§4a/§6
  aktualisiert.

#### Prüfungen

- `theme:check`: **12/12 bestanden** (inkl. 0 externe Netzwerkanfragen,
  0 Browserfehler, `prefers-reduced-motion`, Einstellungs-Spiegelung).
- Vitest **79/79**, Node-Tests **27/27**, TypeScript/Typprüfung grün, Lint
  0 Fehler (4 vorbestehende Warnungen), Syntax/JSON/Docs/Secret-Scan/
  Prototypen grün, Desktop-Build (Vite) grün.
- **Weiterhin verpflichtend offen:** VIS-02/ACC-07 an späteren App-Positionen,
  VIS-01 bis VIS-08 auf Komponenten-/App-Ebene, vollständige StarryNight-
  Animation (P04-05), praktische Tray-/DPI-Prüfungen T-01/T-02.
- **GitHub/CI:** PR #18, Implementierungs-Commit `979ec05`, Merge-Commit
  `d0d9ae9`; CI-Run 50526659794 (PR) und 50527608074 (`main`) jeweils 3/3
  erfolgreich; Nachweis-Commit/PR mit Referenzen ergänzt.

### Runde 5 – F2-Nachbesserungen P04-02 (19.12.2026)

Unabhängige F2-Kontrolle von P04-02; ausschließlich Nachbesserungen innerhalb
P04-02, **keine F2-Freigabe, kein P04-03**, keine Änderung am Master oder an
der produktiven Installation.

#### Geändert

- **F2-AUD-01 Farbnormalisierung:** gemeinsame Normalisierung
  `scripts/lib/design-token-color.mjs`; prozentuale Alpha-Werte werden korrekt
  umgerechnet (`rgb(0 0 0 / 58%)` → `rgba(0,0,0,0.58)`, zuvor `NaN`). `NaN`,
  nicht parsebare Werte und Werte außerhalb des gültigen Bereichs sind jetzt
  ausdrückliche Prüffehler; Kontrast- und Gradient-Rechnung brechen bei
  ungültigen Farben ab. Regressionstests für 58 %, 10 %, 0,58 und ungültige
  Eingaben in `tests/design-tokens.test.mjs`. Alle 7 Scrim-Werte werden erneut
  direkt gegen den Master geprüft (`TOK-08`).
- **F2-AUD-02 Dokumentationskonsistenz:** kleinster Himmel-Kontrastwert im
  Prüfbericht mit dem maschinenlesbaren Nachweis abgeglichen (5,09:1 Galaxy,
  zuvor 5,16:1); Ergebnisübersichten auf 15/15 Prüfungen und 27/27 Node-Tests
  aktualisiert.
- **F2-AUD-03 Offene Kontrastprüfung:** vollständige VIS-02- und ACC-07-Prüfung
  an späteren App-Positionen bleibt verpflichtend offen; keine Farb- oder
  Designänderung.

#### Prüfungen

- `scripts/check-design-tokens.mjs`: **15/15 bestanden**; 364/364 Variablen
  exakt, 7/7 Scrim-Werte gegen den Master (`TOK-08`), 7/7 Scrim-Normalisierung
  gültig (`rgba(0,0,0,0.58)`, 0 ungültige Werte), 63/63 Token-Paare,
  63/63 Himmelspositionen, 21/21 Fokusprüfungen, 7/7 Screenshots byteidentisch.
- Vitest **63/63**, Node-Tests **27/27**, `typecheck` grün, Lint 0 Fehler
  (4 vorbestehende Warnungen), Syntax/JSON/Docs/Secret-Scan/Prototypen grün.

### Runde 4 – P04-02 Design-Tokens und F0-Bestätigung (19.12.2026)

Der Owner hat F0 nach unabhängiger Kontrolle von PR #13/Merge `d4c8a89`
bestätigt und **ausschließlich P04-02** freigegeben (ergänzende Auflage AUD-01:
keine erfundenen Feldmetadaten, 521 Felder keine funktionale Obergrenze).
P04-02 ist abgeschlossen und vorgelegt; **F2-Abnahme ausstehend, P04-03 nicht
begonnen**. Keine Änderung am Master, keine Einbindung in `apps/desktop`, keine
produktive Installation oder Datenänderung.

#### Hinzugefügt

- Neues Workspace-Paket `packages/design-tokens` (`@fhcc5/design-tokens`):
  `tokens.json`, `styles/tokens.css`, `src/index.ts`, Tests, README und
  `THIRD-PARTY-NOTICES.md` (StarryNight/Shooting Star MIT, DM Sans OFL 1.1
  inklusive Volltext).
- DM Sans Regular (56.344 B) und Bold (56.268 B) bytegenau aus den
  Master-Base64-Blöcken extrahiert (`packages/design-tokens/assets/fonts/`).
- 7 StarryNight-Schemes mit je 23 `--spice-*` und 29 `--fh-*` (364 Werte),
  JS- und CSS-Gegenprüfung 0 Abweichungen; 23 Basistokens, 1 responsives
  Basistoken (`--rail`: 250px, 278px ab 1650px, 212px bis 1150px),
  1 kontextabhängiges Token (`--fh-label-scrim`: transparent, in
  Galaxy/Orange/Sky `rgb(0 0 0 / 58%)`), 53 Farb-Literale,
  37 Abstands- und 6 Fluid-Tokens, 28 Radien, 17 Schatten, 6 Effekte,
  35 Schriftgrößen, 9 Gewichte, 13 Zeilenhöhen, 13 Laufweiten, 12 Fokusregeln,
  17 Übergänge, 23 Animationen, 10 Keyframes, 21 Dauer-Tokens,
  9 JS-Bewegungsparameter, 9 Reduced-Motion-Regeln.
- `scripts/build-design-tokens.mjs`: deterministische Extraktion mit `--check`;
  erzeugt `reports/phase-04/TOKEN-MATRIX.md` und `reports/phase-04/design-tokens.json`.
- `scripts/build-token-preview.mjs` und `scripts/check-design-tokens.mjs`:
  Token-Vorschau (7 Schemes, keine Komponentenabnahme), Chrome-Headless-Prüfung,
  `reports/phase-04/design-token-checks.json`, 7 Token-Screenshots (1440×900,
  byteidentisch) und Vergleichsgalerie `reports/screenshots/design-tokens/`.
- `reports/phase-04/P04-02-PRUEFBERICHT.md` als vollständiger Prüfbericht für
  unabhängige Kontrolle und F2.
- Tests: `packages/design-tokens/test/design-tokens.test.ts` (11 Tests) und
  `tests/design-tokens.test.mjs` (3 Tests); npm-Skripte `tokens:build`,
  `tokens:preview`, `tokens:check`.

#### Geändert

- Plan §3.3 (Owner-Bestätigung F0, ergänzende AUD-01, Freigabe nur P04-02),
  Gate-Tabelle, P04-01/P04-02-Status, Prüfplan VIS-01/VIS-02 (Teilnachweise),
  Offene Punkte (O-04, O-19, O-20, O-21), README und Vorschau-Server.
- `scripts/secret-scan.mjs`: die zwei DM-Sans-TTFs sind als dokumentierte
  Binärdateien exakt allowlistet (keine Abschwächung der Regeln).
- `package.json`/`package-lock.json`: Workspace `packages/design-tokens`,
  `build:node` und Token-Skripte.

#### Prüfungen

- `scripts/check-design-tokens.mjs`: 14/14 bestanden (Stand Runde 4; nach
  F2-Nachbesserung Runde 5: 15/15); 364/364 Variablen exakt,
  63/63 Token-Paare (4,5:1), 63/63 Himmelspositionen (A-11, VIS-02-Teilnachweis),
  7/7 Scrim-Prüfungen (--fh-label-scrim) bestanden, 21/21 Fokusprüfungen (3:1),
  7/7 Screenshots byteidentisch (Footer im 1440×900-Viewport sichtbar), keine
externen Netzwerkaufrufe, keine Browserfehler.
- Vitest 63/63, Node-Tests 26/26 (Stand Runde 4; Runde 5: 27/27), `typecheck` grün, Lint 0 Fehler (4 vorbestehende
  Warnungen), Syntax/JSON/Docs/Secret-Scan/Prototypen grün.

### Runde 3 – F0-Auflagen und bedingte Freigabe (19.12.2026)

Der Owner hat F0 **bedingt freigegeben** (Owner-Entscheidungen A-01 bis A-11,
Auflagen AUD-01 bis AUD-05). Alle ausführbaren Auflagen sind vorbereitet und
dokumentiert; die Umsetzung bleibt bis zur Bestätigung der unabhängigen
Kontrolle gesperrt (**keine Phase-04-Implementierung, kein P04-02**).

#### Hinzugefügt

- `reports/phase-04/F0-ABSCHLUSSBERICHT.md`: Abschlussbericht zu den
  F0-Auflagen (Entscheidungen, AUD-01 bis AUD-05, Nachweise, offene Punkte).
- AUD-01: `reports/phase-04/FELDABDECKUNGSMATRIX.md` und
  `reports/phase-04/feldabdeckung.json` mit allen 521 Katalogfeldern einzeln
  (Modul, Ansicht, Arbeitspaket P04-07/Phase 06, Feldtyp, Validierung,
  Abhängigkeiten, Datenquelle); erzeugt von `scripts/build-field-coverage.mjs`.
  Befund: 14 Matrix-Detaillisten vollständig, 19 nur Auszug (offen dokumentiert);
  Feldtypen/Validierungen nicht im Katalog belegt (Phase 06).
- AUD-02: deterministischer Testmodus in `scripts/check-design-master.mjs`
  (Mulberry32-Seed 20261219, Animationen bei 1250 ms eingefroren, unverändertes
  reguläres Erscheinungsbild); Nachweis SHOT-02 byte-identisch.
- AUD-03: `scripts/check-version-policy.mjs` und
  `reports/phase-04/version-policy-check.json` (4/4 ausführbare Prüfungen
  bestanden, VER-05 offen: zentrale Version 0.3.0, keine feste „4.2.1-test.7“
  in App-Quellen, App-Info aus CARGO_PKG_VERSION).
- AUD-04: Referenzaufnahmen 23–25 für Cotton Candy, Forest und Orange;
  `reports/phase-04/THEME-REFERENZ.md` mit Kontrastwerten, Unterschieden und
  Befunden für alle sieben Themes; erzeugt von `scripts/build-theme-reference.mjs`.
- AUD-05: Prüfplan-Namensraum `VIS-01` bis `VIS-08` (früher V-01..V-08);
  Designvergleich `V-01` bis `V-44` bleibt historisch; Querverweise aktualisiert.

#### Geändert

- Plan und Prüfplan: Owner-Entscheidungen A-01 bis A-11 (u. a. A-05 Variante B,
  A-08 bedingt, A-11 verpflichtend) und AUD-01 bis AUD-05 eingearbeitet;
  F0-Status „bedingt erteilt, unabhängige Kontrolle ausstehend“; Gates F0–F7
  und Sperre bis Kontrollbestätigung dokumentiert; Pixel-Toleranzen und
  deterministisches Verfahren definiert.
- Master-Baseline auf **51/51 Prüfungen**, **25 Referenzaufnahmen** (alle sieben
  Themes) aktualisiert; README, Master-README, Offene Punkte (O-04, O-18 bis
  O-20), Analyse, Entwicklungsplan und Designvergleich angeglichen.

### Runde 2 – Verbindlicher Design-Master (19.12.2026)

Designrichtung F1 durch den Owner erteilt (Original-HTML als Design-Master);
frühere Vorschau überholt; **keine Phase-04-Implementierung**; F0 wurde in
Runde 3 bedingt erteilt.

#### Hinzugefügt

- Verbindlicher Design-Master unverändert gesichert:
  `design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html`
  (SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes) mit `design/design-master/README.md` (Integrität, Öffnen,
  Inhalte, Befunde, Lizenzhinweise).
- Vollständige Analyse `docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md`: Layout,
  Navigation, Flyouts, Suche, 7 StarryNight-Schemes, DM Sans, 36 SVG-Icons,
  Modulkarten, Favoriten, 105 Detailregister, Bot-Profil-Editor,
  Serververwaltung, Halo-Testlabor, Embed/Website Studio, Animationen,
  Responsive, alle 93 benannten JavaScript-Funktionen und 24 Arrow-Konstanten.
- Vollständiger Designvergleich `reports/phase-04/DESIGNVERGLEICH.md`
  (V-01 bis V-44) und Vergleichsgalerie
  `reports/screenshots/designvergleich/index.html`.
- Modulabgleich `reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md` und
  `reports/phase-04/design-master-module-alignment.json`: 33/33 IDs; 3 Titel,
  31 Gruppen, 31 Felderzahlen (458 statt 521) und 33 Beschreibungen weichen
  vom verbindlichen Funktionskatalog ab (Abweichung A-01).
- Prüfplan `docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md` mit Statusregeln,
  Master-Baseline-Prüfungen (in Runde 3 auf 51/51 erweitert), 4 Befunden, 6 ausdrücklich nicht
  durchgeführten Prüfungen und offenen App-Prüfungen (visuell, Screenshots,
  Funktion, Responsive, Windows-DPI, Barrierefreiheit, CPU/RAM/GPU, Sicherheit,
  Regression).
- Prüfskripte `scripts/check-design-master.mjs` (in Runde 3: 51 Prüfungen, 25
  Referenzaufnahmen unter `reports/screenshots/design-master/`, Nachweise
  `reports/phase-04/design-master-checks.json`),
  `scripts/audit-design-master-modules.mjs` und lokaler Vorschau-Server
  `scripts/serve-design-master.mjs` (nur `127.0.0.1:4176`, freigegebene Pfade).

#### Geändert

- `docs/FHCC-5.0-PHASE-04-PLAN.md` vollständig überarbeitet: F0 bis F7,
  A-01 bis A-11 (Runde 3), P04-00 bis P04-12, Leistungsbudget wortgleich erhalten,
  T-01/T-02 und frühere Befunde P04-F01 bis P04-F04 übernommen.
- Überholte Vorschau gekennzeichnet: Banner in
  `design/phase-04-preview/index.html` (aus `index.template.html` neu erzeugt),
  `design/phase-04-preview/README.md`, `reports/screenshots/phase04-preview/index.html`,
  `reports/phase-04/BEFUNDE-VORSCHAU.md` und `reports/phase-04/MODUL-ABGLEICH.md`.
- README, Entwicklungsplan und offene Punkte aktualisiert; neue offene Punkte
  O-18 (A-01 bis A-11, in Runde 3 erweitert), O-19 (F0), O-20 (Kontrast an gerenderter Position)
  aufgenommen; O-04 aktualisiert, O-14 bleibt offen.

#### Überholt / historisch

- Die frühere Phase-04-Vorschau (`design/phase-04-preview/`) ist keine
  Implementierungs- oder Abnahmegrundlage mehr; ihre Prüfungen und
  Screenshots bleiben als Historie erhalten.

### Runde 1 – Frühere Vorschau (historisch)

#### Hinzugefügt

- Klickbare Phase-04-Vorschau (`design/phase-04-preview/`): Navigation,
  Farbwechsel (Dunkel/Hell, fünf Akzente), Favoriten, responsiver
  Modulkatalog mit 33 synthetischen Modulen, Detail-Dialog,
  Design-Bausteine, Sternenhimmel abschaltbar; eigenständige HTML-Datei,
  erzeugt mit `scripts/build-phase04-preview.mjs`.
- Phase-04-Umsetzungsplan `docs/FHCC-5.0-PHASE-04-PLAN.md` mit Arbeitspaketen
  P04-01 bis P04-11, Freigabepunkten F1–F7 und den Aufgaben T-01/T-02 für die
  offenen Tray- und DPI-Prüfungen.
- 8 Vorschau-Aufnahmen unter `reports/screenshots/phase04-preview/` und
  Abnahmegalerie `reports/screenshots/phase04-preview/index.html`.
- Befundbericht [reports/phase-04/BEFUNDE-VORSCHAU.md](reports/phase-04/BEFUNDE-VORSCHAU.md)
  und Modulabgleich [reports/phase-04/MODUL-ABGLEICH.md](reports/phase-04/MODUL-ABGLEICH.md)
  mit maschinenlesbaren Ergebnissen (`reports/phase-04/*.json`).
- Prüfskripte `scripts/audit-phase04-modules.mjs` und
  `scripts/check-phase04-preview.mjs` (14 Prüfungen in Chrome Headless).
- Leistungsbudget für Animationen (CPU, RAM, GPU, Bildrate) in
  `docs/FHCC-5.0-PHASE-04-PLAN.md` Abschnitt 5 (P04-F03); Messung steht für
  P04-05 aus.

### Geändert

- Befunde der Kontrolle vor F1 korrigiert: Fokus bleibt beim Hinzufügen und
  Entfernen von Favoriten erhalten (P04-F01); Tastaturkürzel navigieren nicht
  mehr im Hintergrund, solange der Detail-Dialog offen ist (P04-F02); der
  Vorschau-Katalog übernimmt Titel, Kategorien, Beschreibungen und
  Felderzahlen aus Registry und Funktionsmatrix (P04-F04); Screenshots neu
  erzeugt.
- PR #1 in `main` gemergt (Merge-Commit `1e1a1d5`); CI und Prototype Release
  Builds für `aa8bbf1` und `1e1a1d5` erfolgreich; Issue #8 geschlossen.
- Phase-03-Abschlussbericht um den Merge-Abschluss ergänzt.
- README, Entwicklungsplan und offene Punkte auf den Stand nach dem Merge und
  die Phase-04-Vorschau synchronisiert; O-14 bleibt mit T-01/T-02 offen.

## [0.3.0-phase03] – 2026-12-18

Phase 03: Anwendungsarchitektur und technisches Fundament.
**Technische Vorschau. Kein Produktrelease, keine Designabnahme, keine
produktive Installation, keine Migration.**

### Hinzugefügt

- npm-Workspaces-Monorepo mit `packages/{shared,contracts,configuration,diagnostics}`
  und `apps/{desktop,engine}`; strenge TypeScript-Typprüfung.
- Tauri-2-Desktop-Client (`apps/desktop/src-tauri/`, Rust): Fensterverwaltung,
  System-Tray, Schließen in den Tray, „Anwendung beenden“ getrennt von
  „Engine stoppen“, Fensterzustand mit Rahmenkompensation, native
  DPAPI-Grundfunktion, gehärtete Konfiguration (nur `core:default`, strikte
  CSP, Navigations-Allowlist, `withGlobalTauri: false`), 16 allowlistete
  Tauri-Kommandos.
- React-19-/TypeScript-Frontend (`apps/desktop/src/`): HashRouter, Seiten
  Dashboard, Module, Detail, Diagnose, Einstellungen, Über; zentrale
  Engine-Statusquelle mit begrenztem Backoff, Generationszähler gegen
  verspätete Antworten, Entwurf vs. bestätigte Konfiguration, ehrliche
  Offline-/Fehler-/Unbekannt-Zustände, Fehlergrenze, Tastaturgrundlage.
- Synthetische Node.js-Test-Engine (`apps/engine/`, nur mit `--test-mode`):
  authentifiziertes Loopback-HTTP (`127.0.0.1`, zufälliger Port, 32-Byte-Token
  pro Start), Protokoll v1, Request-IDs, Idempotenz, Größenlimits,
  Protokollversion, rotierende redigierte JSONL-Logs, Named-Pipe-Lock gegen
  Mehrfachinstanzen, definierte Exit-Codes.
- Verträge (`@fhcc5/contracts`): Zod-Schemas, Fehlercodes, 33er-Modulregistry
  (Klassen A=7, B=19, C=1, F=6; ohne `advancedDiscord`).
- Konfigurationsmodell (`@fhcc5/configuration`): Schema v1, Defaults,
  Validierung, optimistische Revision, atomare Speicherung, `.bak`-Sicherung,
  beschädigte/inkompatible Stände werden nie automatisch überschrieben.
- Diagnose (`@fhcc5/diagnostics`): Statusmodell, strukturierte Fehler,
  Benutzertexte, Rotation.
- Praktische Windows-Nachweise: `scripts/phase03-practical.mjs`,
  `phase03-window.ps1`, `phase03-samples.ps1`; 32 Screenshots der technischen
  Testoberfläche (`reports/screenshots/phase03-desktop/`),
  `reports/phase-03/{practical-checks,screenshots,sqlite-compat}.json`.
- 15 Architekturdokumente in `docs/architecture/` mit Mermaid-Diagrammen und
  ADR-0001 bis ADR-0012; `reports/PHASE-02-NACHKORREKTUR.md`,
  `reports/PHASE-03-ABSCHLUSS.md`.
- Tests: 52 Vitest-Tests, 20 Rust-Tests, 5 Prozess-/IPC-Tests gegen die echte
  Engine, 8 SQLite-Prüfungen; CI erweitert (Typprüfung, Vitest, Prozess-/IPC,
  SQLite, Windows-Job mit Rust-Tests und Release-Build mit `custom-protocol`).

### Geändert

- CI-Workflow um Phase-03-Jobs erweitert; Secret-Scan-Icon-Ausnahme
  dokumentiert und getestet.
- Funktionsmatrix und Entwicklungsplan mit dem Phase-03-Stand synchronisiert.
- `scripts/screenshots.mjs`: `--only` erhält jetzt die Manifest-Einträge der
  anderen Prototypen.

### Behoben

- Leeres Fenster bei `cargo build --release` ohne `--features custom-protocol`
  (Build-Feature ergänzt und dokumentiert).
- Fensterwiederherstellung stellte Außenmaße statt Innenmaße wieder her
  (Rahmenkompensation in `window_state.rs`, Test ergänzt).
- Harness: Wartefunktion akzeptierte `0`/`false` nicht, Start wartete auf
  veraltete `engine.json`, PowerShell-HashSet-Unroll-Problem bei einer PID.
- Phase-02-Befunde P02-F01 bis P02-F08 (Statistik, GPU unter Last,
  CPU-Normierung, GPUI-Vergleichbarkeit, Tabellenüberlauf, Aggregation,
  Größenvergleich, GitHub-Actions-Ereigniszustellung).

### Nicht enthalten / offen

- Kein endgültiges Design (Phase 04), keine fachliche Implementierung der
  33 Module, keine Discord-Verbindung, keine Datenmigration, kein Installer,
  kein Release, kein Windows-Dienst, kein Autostart.
- Offene praktische Prüfungen: echte OS-DPI-Skalierung 125/150 % (geprüft:
  WebView-Zoom) und manueller Sichtblick auf Tray-Symbol/-Menü (UIA findet
  unter Windows 11 keine Taskleisten-Elemente).

## [0.1.0-phase01-02] – 2026-12-18

Phase 01–02: Bestandsaufnahme, GitHub-Grundlage, Technologievergleich.
**Kein Produktrelease. Keine Technologieentscheidung.**

### Hinzugefügt

- Öffentliches Repository `FHCC-5.0` mit Beschreibung, 12 Milestones und
  Branch-Modell (`main`, `develop`, `research/*`, `feature/*`, `release/*`).
- Bestandsaufnahme der installierten FHCC 4.2.1-test.7 (lesend):
  - Funktionsmatrix für alle **33 fachlichen Module** und **34 System- und
    Querschnittsbereiche** mit Klassifizierung A–F, Schnittstellen,
    offiziellen und nicht offiziellen Discord-Zugriffen, Risiken und
    Wiederverwendung.
  - Architektur IST, Bestandsanalyse, 22 belegte technische Schulden,
    maschinenlesbares Inventar (`research/EXISTING-FHCC-INVENTORY.json`).
- Recherche zu Discord Project Phoenix und GPUI mit Quellenregister und
  Abrufdatum (`research/PROJECT-PHOENIX.md`, `research/SOURCES.md`).
- Drei eigenständige Release-Prototypen mit gemeinsamer Spezifikation und
  gemeinsamen synthetischen Daten (`prototypes/shared/data.json`, SHA-256
  `ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8`):
  - `prototypes/electron`: Electron 45.8.2, NSIS-Installer, 5 Ansichten,
    33 Module, 500-Zeilen-Tabelle, Benchmarksuite.
  - `prototypes/tauri`: Tauri 2.13.1 (Rust-Kern, WebView2), NSIS-Installer,
    eingebettete gemeinsame Daten, 5 Ansichten, 33 Module, virtualisierte
    Tabelle, Benchmarksuite.
  - `prototypes/gpui`: nativer Rust-Prototyp mit GPUI 0.3.0, 5 Ansichten,
    33 Module, virtualisierte Tabelle, Benchmarksuite, dokumentierte Grenzen.
- Messwerkzeuge und Rohdaten: `scripts/benchmarks.mjs`,
  `scripts/measure-process-tree.ps1`, `scripts/screenshots.mjs`,
  `scripts/capture-window.ps1`, `reports/benchmarks.json`,
  `reports/benchmarks.csv`, `reports/screenshots/` (45 Aufnahmen).
- Entscheidungsmatrix mit 21 gewichteten Kriterien, begründeter Empfehlung und
  ausdrücklich markierten Unsicherheiten.
- Architekturvorschlag (Desktop-Client, FHCC Engine, Halo AI, Data Layer,
  Security Layer) und Migrationsrisikoanalyse.
- Sicherheitsgrundlage: ausführliche `.gitignore`, `.gitleaks.toml`,
  `scripts/secret-scan.mjs` (Arbeitsbaum, gestagte Änderungen, Historie),
  Pre-Commit- und Pre-Push-Hooks.
- Automatisierte Prüfungen: `tests/` (Struktur, Datenparität, Secret-Scanner,
  Dokumente, Messwerte) und GitHub-Actions-Workflows ohne Schreibrechte und
  ohne Zugangsdaten.
- Dokumentationsprüfung, Syntaxprüfung, Lint-Konfiguration.

### Geändert

- Gemeinsame Prototypdaten bereinigt: Status ist jetzt konsistent aus
  `enabled` abgeleitet (`disabled` nur bei deaktivierten Modulen).

### Nicht enthalten

- Keine Technologieentscheidung, keine Phase-03-Arbeit, kein Installer für
  FHCC 5.0, keine Datenmigration, kein produktives Release.
- Keine Übernahme von Quellcode der Altversion.
- Keine Lizenzfestlegung (Owner-Entscheidung).
