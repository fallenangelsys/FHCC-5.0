# FHCC 5.0 – Offene Punkte

Stand: 20.12.2026 · Phase 01–03 abgeschlossen und in `main` gemergt
(Merge-Commit `1e1a1d5`) · **Technologieentscheidung des Owners umgesetzt**
(Tauri 2 + Rust, React/TypeScript, Node.js/Discord.js, SQLite, Ollama/Halo
unverändert; ADR-0001). Der Design-Master ist als verbindlich freigegeben
(Designrichtung F1); Analyse, Designvergleich, Modulabgleich, Prüfplan und
überarbeiteter Plan liegen vor. Die Implementierung beginnt erst nach F0
(unabhängige Prüfung und Owner-Freigabe des Plans sowie der Abweichungen
A-01 bis A-11; F0 bedingt freigegeben, unabhängige Kontrolle ausstehend). Die frühere Vorschau ist überholt. Dieses Dokument listet
Owner-Entscheidungen, Grenzen, fehlende Prüfungen und Sauberkeitsnachweise.

## 1. Offene Owner-Entscheidungen

| Nr. | Entscheidung | Optionen | Benötigte Grundlage | Blockiert |
| --- | --- | --- | --- | --- |
| O-01 | **Desktop-Technologie** | **entschieden:** Tauri 2 + Rust (ADR-0001); Phase-02-Prototypen bleiben Vergleichsobjekte | [Architektur](architecture/FHCC-5.0-ARCHITEKTUR.md) | erledigt |
| O-02 | **Frontend-Framework** | **entschieden:** React 19 + TypeScript strict (ADR-0001) | [FRONTEND](architecture/FRONTEND.md) | erledigt |
| O-03 | **Anwendungsarchitektur** | **entschieden:** getrennte Benutzerprozesse, authentifiziertes Loopback-HTTP, kein Dienst, kein Autostart (ADR-0002, ADR-0003) | [PROCESS-LIFECYCLE](architecture/PROCESS-LIFECYCLE.md) | erledigt (Feinentscheidungen offen) |
| O-04 | **Designsystem, Themes, Farben, Animationen, Navigation** | **Designrichtung F1 erteilt;** Original-HTML ist verbindlicher Design-Master ([design/design-master/](../design/design-master/README.md)). Analyse, [Designvergleich](../reports/phase-04/DESIGNVERGLEICH.md), [Modulabgleich](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md), [Prüfplan](FHCC-5.0-PHASE-04-PRUEFPLAN.md) und [Plan](FHCC-5.0-PHASE-04-PLAN.md) vorgelegt; frühere Vorschau überholt. **F0 am 19.12.2026 durch Owner bestätigt** (nach unabhängiger Kontrolle von PR #13), Entscheidungen A-01 bis A-11 (O-18), ergänzende Auflage AUD-01; **P04-02 Design-Tokens abgeschlossen und am 19.12.2026 F2-abgenommen** (Grundlage `9d6dd58`); **P04-03 Theme-Mechanik am 20.12.2026 F3-teilabgenommen** (Grundlage `c2ea925`); **P04-04 Komponentenbibliothek am 20.12.2026 vom Owner fachlich abgenommen (Grundlage `d1dd798`) und in `main` gemergt (Merge-Commit `10b7990`); Owner-Entscheidungen am 20.12.2026 verbindlich als Option A bestätigt; unabhängige Gegenprüfung abgeschlossen, redaktionelle Auflagen und VIS-02-Korrektur umgesetzt**; Abnahme nur P04-04 (keine vollständige App-/Barrierefreiheits-/Performance-Abnahme); **P04-05 am 20.12.2026 durch Owner freigegeben, umgesetzt und als Draft-PR zur unabhängigen Kontrolle vorgelegt (F4-Abnahme ausstehend); P04-06+ gesperrt**. Danach Abnahme je Abschnitt (F3–F4) | P04-04 abgenommen; P04-05 vorgelegt; P04-06+ nur mit gesonderter Freigabe | Phase 04–06 |
| O-05 | **Module und Funktionsänderungen** | Jedes der 33 Module einzeln; Klassifizierung F (6 Module) und D (`advancedDiscord`) | [Funktionsmatrix](FHCC-5.0-FUNKTIONSMATRIX.md) | Phase 06 |
| O-06 | **Inoffizielle Discord-Funktionen** | beibehalten, kapseln, ausbauen oder entfernen (Account-Verwaltung, Advanced Discord: Boost-Abos, Powerups, Insights, Analytics, Invites, `members/supplemental`) | Risiko R-07 in [Migrationsrisiken](FHCC-5.0-MIGRATIONSRISIKEN.md) | Phase 06, 09 |
| O-07 | **Engine-Betriebsart** | manuell, Autostart oder Windows-Dienst | Architekturvorschlag §3.2 | Phase 07 |
| O-08 | **Datenpfad** | `%APPDATA%` beibehalten oder frei wählbarer/migrierter Datenordner | Migrationsrisiko R-16 | Phase 08 |
| O-09 | **Updates und Signatur** | Kanäle, Signaturzertifikat, Update-Mechanismus | Phase 11 | Phase 11 |
| O-10 | **Neue Abhängigkeiten mit wesentlicher Auswirkung** | z. B. WebView-Einbettung für GPUI, UI-Kit, State-Bibliothek | jeweils separater Vorschlag | Phase 03–06 |
| O-11 | **Lizenz des Repositories** | noch keine gewählt; bis dahin alle Rechte vorbehalten | Owner | vor Veröffentlichung |
| O-12 | **Produktive Installation, Migration, Release** | nicht freigegeben | Phase 08–12 | Phase 08–12 |
| O-13 | **Zielplattformen** | Windows 11 x64 belegt; Windows 10, ARM, Mehrbenutzerbetrieb offen | Testmatrix | Phase 04+ |
| O-14 | **Tray-Sichtprüfung und echte DPI-Skalierung** | **offen**; als Aufgaben T-01 (Tray-Sichtprüfung) und T-02 (echte Windows-Skalierung 125 %/150 %) in [PHASE-04-PLAN](FHCC-5.0-PHASE-04-PLAN.md) Abschnitt 5 übernommen | [Abschlussbericht Phase 03](../reports/PHASE-03-ABSCHLUSS.md) §14/§19 | Phase 04, Abnahme P04-09 |
| O-15 | **Härtung der produktiven Engine** | ACL auf Zustandsdatei, kürzere Token-Lebensdauer, optional Named-Pipe-Transport | [SECURITY](architecture/SECURITY.md) §3 | Phase 05 |
| O-16 | **Website-Studio-Isolation** | eigener WebView-/Prozesskontext ohne Tauri-IPC; ADR vor Umsetzung | [SECURITY](architecture/SECURITY.md) §2.3 | Phase 06+ |
| O-17 | **Test-Harness-Flags in der Release-EXE** | entfernen oder hinter Build-Schalter legen | [DESKTOP-CLIENT](architecture/DESKTOP-CLIENT.md) §6 | Phase 04/05 |
| O-18 | **Owner-Entscheidungen A-01 bis A-11** | **entschieden am 19.12.2026:** A-01 Binding-Modulmetadaten (33 Module, 521 Felder), A-02 echte Modulstatus/simulierte Zustände kennzeichnen, A-03 kein totes Legacy-CSS, A-04 Speicherung über App-Konfiguration mit Validierung, **A-05 Variante B** (Animationseinstellung dauerhaft speichern und nach Neustart wiederherstellen), A-06 Skip-Link ohne Erscheinungsänderung, A-07 Drittanbieter-Lizenzhinweise vollständig, **A-08 bedingt** (visuelle Animationsänderungen nur nach gesonderter Owner-Freigabe), A-09 alle sieben StarryNight-Themes/kein Hellmodus, A-10 vollständige Offline-Designumsetzung, **A-11 verpflichtend** (Kontrast an gerenderten Positionen in allen sieben Themes) | [Plan](FHCC-5.0-PHASE-04-PLAN.md) §7, [F0-Abschlussbericht](../reports/phase-04/F0-ABSCHLUSSBERICHT.md) | verbindlich für Phase 04 |
| O-19 | **Freigabe F0, F2-Abnahme, F3-Teilabnahme P04-03 und Freigabe P04-04** | **F0 am 19.12.2026 durch Owner bestätigt** (unabhängige Kontrolle PR #13/Merge `d4c8a89`); ergänzende Auflage AUD-01. **F2-Abnahme für P04-02 am 19.12.2026 erteilt** auf Grundlage `9d6dd588b106594a8dcf2a6dc571f0c9a3d1260c`; F2-AUD-01..03 erledigt. **F3-Teilabnahme P04-03 am 20.12.2026 erteilt** auf Grundlage von `c2ea925b115af58cc23719ecd6dc46913f1ebaed`: F3-AUD-01..04 sowie F3-NK-01/02 akzeptiert; Restrisiken R-01..R-03 für den begrenzten Entwicklungsumfang akzeptiert und verbindlich nachzuverfolgen; Folgeauflagen **F3-FOLLOW-01/02 offen**, **F3-FOLLOW-03 umgesetzt**. **Freigabe ausschließlich P04-04 – Komponentenbibliothek** erteilt; P04-04 nach unabhängiger Kontrolle nachgebessert; Owner-Entscheidungen (Fokusmaß, Disabled-Darstellung, Dialog-Schließphase, BEO-01) am 20.12.2026 verbindlich als Option A bestätigt; unabhängige Gegenprüfung abgeschlossen (technisch bestätigt), redaktionelle Auflagen und VIS-02-Korrektur umgesetzt; **F3-Abnahme P04-04 am 20.12.2026 durch Owner erteilt (Grundlage `d1dd798`), PR #24 in `main` gemergt (Merge-Commit `10b7990`)**; [Owner-Abnahme](../reports/phase-04/P04-04-OWNER-ABNAHME.md), [Merge- und Abnahmebericht](../reports/phase-04/P04-04-MERGE-ABNAHMEBERICHT.md), [Abnahmebericht](../reports/phase-04/P04-04-ABNAHMEBERICHT.md) und [Abnahmevorlage](../reports/phase-04/P04-04-ABNAHMEVORLAGE.md) liegen vor ([Prüfbericht](../reports/phase-04/P04-04-PRUEFBERICHT.md)); Abnahme nur P04-04; **P04-05 am 20.12.2026 durch Owner freigegeben, umgesetzt und als Draft-PR #25 zur unabhängigen Kontrolle vorgelegt (F4-Abnahme ausstehend)**; **P04-06+ gesperrt** | [Plan](FHCC-5.0-PHASE-04-PLAN.md) §3.3–§3.6, [P04-02-Prüfbericht](../reports/phase-04/P04-02-PRUEFBERICHT.md), [P04-03-Prüfbericht](../reports/phase-04/P04-03-PRUEFBERICHT.md), [P04-04-Prüfbericht](../reports/phase-04/P04-04-PRUEFBERICHT.md) | P04-02 F2-abgenommen; P04-03 F3-teilabgenommen; P04-04 F3-abgenommen und gemergt; P04-05 vorgelegt; P04-06+ gesperrt |
| O-20 | **Kontrast an gerenderter Position (A-11, verpflichtend)** | **verpflichtend und für die App offen**; die reine Gradient-Endpunkt-Rechnung liegt für `page-ink`/`hero-ink` in Galaxy (4,21:1), Orange (2,48:1) und Sky (1,79:1) unter 4,5:1; gerenderte Positionen im Master bestehen in allen sieben Themes. In der App an jeder tatsächlich gerenderten Position messen (Prüfplan VIS-02, ACC-07). **P04-02:** Token-Vorschau 63/63 Himmelspositionen, 63/63 Token-Paare, 21/21 Fokusprüfungen bestanden; die vollständige **VIS-02- und ACC-07-Prüfung an App-Positionen (Sternenfeld, Dialoge, Flyouts, Module) bleibt verpflichtend offen** (F2-AUD-03). **P04-03** weist nur die Theme-Spiegelung/Token-Gleichheit der Oberfläche nach (364/364 Variablen + Scrim), **keine** Kontrastabnahme der Phase-03-Testoberfläche; **P04-04:** 1.512/1.512 gerenderte Textpositionen der Komponenten-Showcase inkl. Dialog, Flyout und Hover-/Fokus-/Aktivzuständen in allen 7 Themes bestanden (je 216 inkl. 30 Zustandsproben mit 36 Zustandsmessungen; 0 Fehler; kleinster Wert 4,58:1 in Galaxy); **P04-05:** 273/273 gerenderte Textpositionen über dem neuen Sternenhimmel (7 Themes × 4 Routen × 3 Animationsphasen) bestanden (0 Fehler; kleinster Median 5,37:1 in Sky, kleinster p01 4,65:1); die Kontraste an späteren App-Positionen (Dialoge, Module, Editor-/Studio-Ansichten) bleiben **verpflichtend offen**. Nachweise in [THEME-REFERENZ.md](../reports/phase-04/THEME-REFERENZ.md), [design-token-checks.json](../reports/phase-04/design-token-checks.json), [theme-mechanik-checks.json](../reports/phase-04/theme-mechanik-checks.json), [komponenten-checks.json](../reports/phase-04/komponenten-checks.json) und [P04-05-kontrastmessungen.json](../reports/phase-04/P04-05-kontrastmessungen.json) | [Master-Analyse](FHCC-5.0-DESIGN-MASTER-ANALYSE.md) §3.2, [Theme-Referenz](../reports/phase-04/THEME-REFERENZ.md), [design-master-checks.json](../reports/phase-04/design-master-checks.json), [design-token-checks.json](../reports/phase-04/design-token-checks.json), [P04-04-Prüfbericht](../reports/phase-04/P04-04-PRUEFBERICHT.md) | Phase 04 (P04-05 ff./P04-11) |
| O-21 | **P04-02 Design-Tokens und F2** | Token-Modul `packages/design-tokens` (7 Schemes, 364 Farbwerte, DM Sans inkl. Lizenzen, Skalen, Fokus, Bewegung), vollständige [TOKEN-MATRIX](../reports/phase-04/TOKEN-MATRIX.md), Vorschau, 7 Screenshots, 15/15 Browser-/Token-Prüfungen bestanden (inkl. 7 Scrim-Werte gegen den Master und korrigerter Farbnormalisierung, F2-Nachbesserung); **F2-Abnahme am 19.12.2026 erteilt** (Grundlage `9d6dd58`). Offene Befunde F-TOK-01..F-TOK-05 bleiben als Abgrenzungen für spätere App-Positionen dokumentiert | [P04-02-Prüfbericht](../reports/phase-04/P04-02-PRUEFBERICHT.md), [design-token-checks.json](../reports/phase-04/design-token-checks.json) | F2 erledigt; P04-03 vorgelegt |
| O-22 | **P04-03 Theme-Mechanik und F3** | Zentrale Konfiguration Schema v2 mit `appearance: {scheme, motion}` inkl. dokumentierter v1→v2-Übernahme (Backup, keine stillen Defaults), `ThemeProvider`/`ThemeControl` in `apps/desktop`, Token-CSS eingebunden, alle 7 Schemes, offline-fähig, Fehler/Konflikt/`prefers-reduced-motion`; [P04-03-Prüfbericht](../reports/phase-04/P04-03-PRUEFBERICHT.md) mit 13/13 Browserprüfungen, Tests und 10 Screenshots (inkl. Offline-/Ladeanzeige). Unabhängige Kontrollen auf `8152b86`/`3f45caa`: F3-AUD-01..04 und F3-NK-01/02 umgesetzt und nachgewiesen. **F3-Teilabnahme P04-03 am 20.12.2026 durch Owner erteilt** (Grundlage `c2ea925`); Restrisiken R-01..R-03 akzeptiert und verbindlich nachzuverfolgen; **F3-FOLLOW-03 umgesetzt** (10 Screenshots, 534 relative Links im damaligen Lauf, Backup-Garantien/Grenzen in CONFIGURATION.md §3 präzisiert); **F3-FOLLOW-01/02 offen** (serverseitige Absicherung bei identischer Revision; deterministische Tests Backup-Zwischenfehler/parallele Saves/Verbindungsabbrüche) | [P04-03-Prüfbericht](../reports/phase-04/P04-03-PRUEFBERICHT.md), [theme-mechanik-checks.json](../reports/phase-04/theme-mechanik-checks.json), [CONFIGURATION.md](architecture/CONFIGURATION.md) | F3-Teilabnahme erteilt; Restrisiken und F3-FOLLOW-01/02 nachzuverfolgen |
| O-23 | **P04-04 Komponentenbibliothek und Komponentenabnahme** | Zentrale typisierte Bibliothek `apps/desktop/src/components/ui-kit/` (Icon, Button/IconButton/SearchButton, Field/TextInput/TextArea/Select/Switch, Pill/StatusChip/FavoriteButton/StatusDot, Card/Metric/ModuleTile/CategoryButton, NoticeBox/EmptyState/Toast/RetryAction, Dialog/Flyout, DataTable/List/ListRow/ViewToggle/Tabs/FileUpload), tokenbasiertes `ui-kit.css`, Showcase-Route `/components`; [P04-04-Prüfbericht](../reports/phase-04/P04-04-PRUEFBERICHT.md), [Komponentenmatrix](../reports/phase-04/KOMPONENTENMATRIX.md), `components:check` 19/19 (8 statisch, 11 Browser), 1.512/1.512 Kontrastpositionen in 7 Themes inkl. Hover/Fokus/Aktiv (min. 4,58:1), 12 Komponententests, Vitest 103/103, 16 Screenshots, 16/16 reproduzierbar; Nachbesserung nach unabhängiger Kontrolle auf PR #24, keine Master-/Token-Änderung. **Owner-Entscheidungen (Fokusmaß, Disabled-Darstellung, Dialog-Schließphase, BEO-01) am 20.12.2026 verbindlich als Option A bestätigt.** Erneute Kontrolle mit Einzelstatus N-04..N-07/REV-01..REV-15/BEO-01 und Sichtprüfung aller 7 Theme-Gesamtaufnahmen im [Abnahmebericht](../reports/phase-04/P04-04-ABNAHMEBERICHT.md). Unabhängige Gegenprüfung abgeschlossen (technisch bestätigt); redaktionelle Auflagen umgesetzt (30 Zustandsproben mit 36 Zustandsmessungen je Theme; Disabled-Beschreibung Tabs/Kategorien präzisiert; VIS-02 korrigiert). **F3-Abnahme P04-04 am 20.12.2026 durch Owner erteilt (Grundlage `d1dd798`); PR #24 in `main` gemergt (Merge-Commit `10b7990`).** Abnahme nur P04-04 (keine vollständige App-/Barrierefreiheits-/Performance-Abnahme). **P04-05 am 20.12.2026 gesondert durch Owner freigegeben und umgesetzt; P04-06+ gesperrt.** VIS-01..VIS-08/ACC-01..ACC-12 auf App-Ebene bleiben offen | [P04-04-Prüfbericht](../reports/phase-04/P04-04-PRUEFBERICHT.md), [P04-04-Abnahmebericht](../reports/phase-04/P04-04-ABNAHMEBERICHT.md), [P04-04-Owner-Abnahme](../reports/phase-04/P04-04-OWNER-ABNAHME.md), [P04-04-Merge- und Abnahmebericht](../reports/phase-04/P04-04-MERGE-ABNAHMEBERICHT.md), [P04-04-Abnahmevorlage](../reports/phase-04/P04-04-ABNAHMEVORLAGE.md), [Komponentenmatrix](../reports/phase-04/KOMPONENTENMATRIX.md), [komponenten-checks.json](../reports/phase-04/komponenten-checks.json), Screenshots unter `reports/screenshots/komponenten/` | P04-04 F3-abgenommen und gemergt; P04-05 vorgelegt; P04-06+ nur mit gesonderter Freigabe |
| O-24 | **P04-05 StarryNight und Animationen** | Gekapselte StarryNight-Komponente `apps/desktop/src/components/starrynight/` (Model, Controller, React-Kapselung, tokenbasiertes CSS), Integration in `App.tsx`/`main.tsx`/`styles.css`; Master-Formel `ceil(Breite × Höhe / 4000)`, DPR/Resize (150 ms entprellt), 4 Twinkle-Ebenen, 4 WAAPI-Sternschnuppen, Pause bei verborgener/minimierter Oberfläche, `prefers-reduced-motion`, deterministischer Testmodus mit eigenem Mulberry32-Strom; [P04-05-Prüfbericht](../reports/phase-04/P04-05-PRUEFBERICHT.md), [Master-Abdeckung](../reports/phase-04/P04-05-MASTER-ABDECKUNG.md), [Zustandsmatrix](../reports/phase-04/P04-05-ZUSTANDSMATRIX.md), [Testmatrix](../reports/phase-04/P04-05-TESTMATRIX.md), [Bridge-Grenzen](../reports/phase-04/P04-05-BRIDGE-GRENZEN.md), [Umfangsprüfung](../reports/phase-04/P04-05-UMFANGSAUDIT.md), [Owner-Entscheidungen](../reports/phase-04/P04-05-OWNER-ENTSCHEIDUNGEN.md), [`animation-budget.json`](../reports/phase-04/animation-budget.json), `starrynight:check` 31/31, 35 Screenshots, 11 Vergleichspaare (0 abweichende Pixel), 273/273 Kontrastmessungen, Vitest 114/114, deterministische Wiederholung byte-identisch; native Leistungsmessung: 11/21 Budgetprüfungen bestanden, überschritten/nicht erfüllt P-01 (CPU 12,23 %/18,57 %, aus 0,78 %), P-04 (GPU 13,43 %/46,68 %), P-05 (Frame-P95 20,5 ms), P-07 (Reduced-Motion-CPU 1,10 %) und P-08 (native Minimierung pausiert nicht; CPU 11,43 %, GPU 5,31 %); P-02/P-03 kurzfristig bestanden, 1-h-Soak offen; P-06-Teil bestanden; keine eigenmächtige Vereinfachung (A-08); keine Master-/Token-Änderung. **P04-05 als Draft-PR #25 zur unabhängigen Kontrolle vorgelegt; F4 nicht abnahmefähig; keine Selbstabnahme, kein Merge, keine Freigabe von P04-06+.** | [P04-05-Prüfbericht](../reports/phase-04/P04-05-PRUEFBERICHT.md), [animation-budget.json](../reports/phase-04/animation-budget.json), [starrynight-checks.json](../reports/phase-04/starrynight-checks.json), Screenshots unter `reports/screenshots/starrynight/` | P04-05 vorgelegt; Budgetüberschreitungen P-01/P-04/P-05-p95/P-07/P-08 offen; unabhängige Kontrolle/F4 ausstehend; P04-06+ gesperrt |

## 2. Offene technische Punkte (keine Entscheidung, nur Befund)

- **GPUI-Webinhalte:** Embed-Studio-Live-Vorschau und Website-Studio-Web-Vorschau
  sind nativ nicht möglich; nur mit zusätzlicher WebView-Einbettung
  (`gpui-webview`, GPL-3.0-or-later, oder eigenes `native_view`-Wrapper).
  Lizenz, Stabilität und Aufwand sind ungeprüft.
- **GPUI-Barrierefreiheit:** AccessKit ist im Framework vorhanden, im Prototyp
  aber nicht annotiert; Fokusfalle in Dialogen fehlt.
- **GPUI-Installer/Updater/Tray:** nicht vorhanden; müsste selbst gebaut werden.
- **Tauri WebView2:** Abhängigkeit von der System-Runtime; RAM-Bedarf der
  WebView2-Prozessgruppe ist messbar höher als die EXE-Größe vermuten lässt.
- **Electron:** höchster RAM-Verbrauch, größtes Paket, Chromium/Node-Angriffsfläche;
  im Bestand zusätzlich deaktivierte CSP.
- **Native Module:** `better-sqlite3` bleibt nur unverändert nutzbar, wenn die
  Engine als Node-Dienst bleibt; bei Rust-Neubau ist eine SQLite-Crate nötig.
- **Toolchain:** GPUI 0.3.0 baut erst mit Rust 1.100.1 (1.99.1 scheiterte).
- **Installer-Signatur:** kein Zertifikat vorhanden; Prototyp-Installer sind
  unsigniert.

## 3. Nicht durchführbare oder nicht durchgeführte Prüfungen

| Prüfung | Status | Grund |
| --- | --- | --- |
| Tests des Altprojekts ausführen | nicht durchgeführt | Schutz des Produktivsystems; nur Inventar |
| Echte Discord-Integrationstests | nicht durchgeführt | kein Testserver/Tokens; bewusst erst Phase 10 |
| Support-Artikel „Discord Phoenix“ im Volltext | nicht direkt abrufbar | Cloudflare-Schutz; über Suchindex/Sekundärquelle dokumentiert |
| X-Post des Discord-CTO und YouTube-Video | nicht direkt abrufbar | Anmeldeschranke; Metadaten/Sekundärquelle |
| Screenreader-Prüfung | nicht durchgeführt | kein Screenreader-Test in Phase 02 |
| Installer-Installation auf sauberem System | nicht durchgeführt | nur Build erzeugt, keine systemweite Installation |
| Windows-Dateicache für Kaltstart leeren | nicht möglich ohne Systemeingriff | Kaltstart leert nur den App-Cache |
| GPU-Auslastung unter Last (BenchLoad) | historischer Hauptlauf `not_measured`; Nachmessung `available` (P02-F02) | Lastpfad ohne `-IncludeGpu`; fokussierte Nachmessung in `reports/benchmarks-gpu-load.json` |
| Mehrmonitor, Snap, Drag-and-drop, Dateidialoge, Zwischenablage | nicht geprüft | in den Prototypen nicht umgesetzt bzw. nicht getestet |
| Tray-Sichtprüfung (Symbol/Menü) | **offen**, Aufgabe T-01 in [PHASE-04-PLAN](FHCC-5.0-PHASE-04-PLAN.md) | UIA findet unter Windows 11 keine Taskleisten-Elemente (`trayDetection.found: false`); Schließen in den Tray und Wiederanzeigen sind belegt, manueller Sichtblick für P04-09 übernommen |
| DPI-Skalierung nativ (125 %/150 %) | **offen**, Aufgabe T-02 in [PHASE-04-PLAN](FHCC-5.0-PHASE-04-PLAN.md) | Systemeinstellung nicht verändert; echte OS-DPI-Prüfung für P04-09 übernommen |
| Windows 10 / ARM / Mehrbenutzerbetrieb | nicht geprüft | nur Windows 11 x64 vorhanden |
| Signaturprüfung der Installer | nicht durchgeführt | unsigniert |
| Leistungsmessung des Design-Masters (CPU/RAM/GPU) | **nicht durchgeführt** (NP-01) | Master ist eine statische Referenzdatei; die Budgets gelten für den Release-Build der App (Prüfplan P-01 bis P-08) |
| Pixelvergleich Master ↔ spätere App | **nicht durchgeführt** (NP-05) | Implementierung erst nach Bestätigung der F0-Auflagen; deterministisches Verfahren in Prüfplan VIS-01 bis VIS-08 |
| Penetrationstest/WebView2-Härtung der späteren App | **nicht durchgeführt** (NP-06) | nicht Teil der statischen Referenz; Prüfplan SEC-10, Phase 09 |
| Echte Windows-DPI-Skalierung des Masters | **nicht durchgeführt** (NP-02, F-RESP-01) | 390/380 px nur CDP-emuliert; T-02 bleibt offen |

## 4. Bekannte Einschränkungen der Messungen

- Produktive FHCC 4.2.1-test.7, Ollama und weitere Dienste liefen während der
  Messungen weiter (dokumentierte Störgröße; nicht gestoppt).
- Kaltstart leert nur den Anwendungscache; der Windows-Dateicache bleibt gefüllt.
- Tauri-Kaltstart unterscheidet sich kaum vom Warmstart, weil die WebView2-
  Runtime und die EXE im Dateicache bleiben.
- Interaktionswerte sind durch den 60-Hz-Bildtakt auf ~2 Frames begrenzt;
  GPUI-Renderdurchlauf auf diesem System ~36 fps (virtuelles Display).
- GPU-Werte stammen aus Windows-Zählern (ein Sample); sie sind eine Orientierung,
  keine Präzisionsmessung. Fehlende Werte sind `null`, keine Schätzung.
- Alle Prototypen haben keinen separaten Backend-Dienst; gemessen wurde jeweils
  die gesamte App.
- Die Skalierung 125 %/150 % ist App-intern über `--scale` simuliert, nicht
  Windows-DPI.

## 5. Fehlende Entwicklungswerkzeuge (Stand 18.12.2026)

| Werkzeug | Status | Auswirkung |
| --- | --- | --- |
| Node.js 24.22.1, npm 11.19.1 | vorhanden | – |
| Git 2.56.0 | vorhanden | – |
| Rust 1.100.1 / Cargo 1.100.1 | vorhanden (nach `rustup update stable`; vorher 1.99.1) | GPUI braucht ≥ 1.100 |
| Python 3.12.10 | vorhanden | – |
| Gitleaks 8.30.1 | vorhanden (temporär unter `%TEMP%/fhcc5-tools`) | eigener Secret-Scan nutzt es; CI lädt es |
| GitHub CLI (`gh`) | nicht vorhanden | GitHub-API direkt mit Git-Credential-Manager-Token genutzt |
| Windows SDK / MSVC-Buildtools | vorhanden (Tauri/GPUI gebaut) | – |
| WebView2 Runtime 159.0.4402.55 | vorhanden (System) | Tauri-Runtime |
| Signaturzertifikat | nicht vorhanden | Installer unsigniert |
| Screenreader | nicht geprüft/nicht verwendet | Barrierefreiheit nicht praktisch getestet |

**Systemweite Installationen:** keine. `npm install` arbeitete nur im
Repository (`node_modules`), Rust wurde per `rustup update stable` im
Benutzerprofil aktualisiert (vom Prototyp-Agenten ausgeführt, kein
System-Install). Keine Energie-, DPI- oder Registry-Änderungen.

## 6. Sauberkeit und Speicherbelegung

- Repository-Größe (ohne Build-Ausgaben) und Messwerte werden im
  [Abschlussbericht](../reports/PHASE-01-02-ABSCHLUSS.md) Punkt 15 genannt.
- Build-Ausgaben (`node_modules/`, `dist/`, `target/`) bleiben lokal und sind
  ignoriert; es gibt keine großen Archive oder mehrfachen Installer im
  Repository. Die Prototyp-Installer liegen nur einmal lokal im jeweiligen
  `dist/`- bzw. `target/`-Ordner.
- Temporäre Arbeitsordner unter `%TEMP%` (`fhcc5-work`, `fhcc5-official-bench`,
  `fhcc5-official-shots`, `fhcc5-electron-test`, `fhcc5-tools`) werden nach
  Abschluss entfernt; Nachweise liegen im Repository (`reports/`).
- Phase 03: Der Praxis-Harness nutzt `%TEMP%/fhcc5-phase03-practical` und
  entfernt es im `finally`-Block; nach dem Audit wurden eigene Temp-Reste (ein
  SQLite-Testordner eines abgebrochenen Laufs und temporäre Prüflogs) entfernt.
- Keine fremden Prozesse beendet, keine unbekannten Ordner gelöscht, keine
  Backups gelöscht, keine produktiven Daten verändert.
- Geprüfte Testprozesse (Prototypen, Benchmarks) werden über `taskkill /T /F`
  nur für die eigene Prozess-ID beendet.

## 7. Übergang von Phase 03 zu Phase 04

Die technische Prüfung ist abgeschlossen. PR #1 ist in `main` gemergt
(Merge-Commit `1e1a1d5`, CI und Prototype Release Builds für `aa8bbf1` und
`1e1a1d5` grün), Issue #8 geschlossen. Der
[Abschlussbericht](../reports/PHASE-03-ABSCHLUSS.md) trennt in Abschnitt 16
die nachträgliche Bildsichtung vom ursprünglichen Praxislauf.

Der Owner hat die Original-HTML als **verbindlichen Design-Master** für
Phase 04 freigegeben (Designrichtung F1):
[design/design-master/](../design/design-master/README.md). Die frühere
Vorschau unter [design/phase-04-preview/](../design/phase-04-preview/README.md)
ist **überholt** und als solche gekennzeichnet; sie ist keine Grundlage der
Implementierung mehr. Vollständige Analyse:
[FHCC-5.0-DESIGN-MASTER-ANALYSE.md](FHCC-5.0-DESIGN-MASTER-ANALYSE.md);
Vergleich: [DESIGNVERGLEICH.md](../reports/phase-04/DESIGNVERGLEICH.md);
Modulabgleich: [MODUL-ABGLEICH-DESIGN-MASTER.md](../reports/phase-04/MODUL-ABGLEICH-DESIGN-MASTER.md);
überarbeiteter Plan: [FHCC-5.0-PHASE-04-PLAN.md](FHCC-5.0-PHASE-04-PLAN.md);
Prüfplan: [FHCC-5.0-PHASE-04-PRUEFPLAN.md](FHCC-5.0-PHASE-04-PRUEFPLAN.md).
Die Master-Baseline ist mit 51/51 Prüfungen, 4 Befunden und 25
Referenzaufnahmen (alle sieben Themes, deterministischer Testmodus) belegt. F0 und A-01 bis A-11 sind entschieden; P04-02 ist F2-abgenommen, P04-03 ist F3-teilabgenommen und P04-04 (Komponentenbibliothek) ist nachgebessert, am 20.12.2026 vom Owner fachlich abgenommen (Grundlage `d1dd798`) und in `main` gemergt (Merge-Commit `10b7990`); die Abnahme gilt nur für P04-04; die unabhängige Gegenprüfung ist abgeschlossen, die redaktionellen Auflagen sind umgesetzt; P04-05 (StarryNight und Animationen) wurde am 20.12.2026 durch den Owner gesondert freigegeben, umgesetzt und als Draft-PR zur unabhängigen Kontrolle vorgelegt; **Nachbesserung 01 (Variante B, 21.12.2026) hat die native Fensterzustandserkennung (P-08 behoben), die Messmethodik inkl. 1-h-Soak und die Sichtprüfung eingearbeitet; P-01/P-04 bleiben auf diesem WebView2-Host außerhalb der Grenzwerte und liegen mit Ursachen/Allemativen dem Owner vor (F4-Abnahme ausstehend)**; P04-06 und alle weiteren Arbeitspakete bleiben bis zur gesonderten Owner-Freigabe gesperrt (O-18, O-19, O-22, O-23, O-24). F3-FOLLOW-01/02 bleiben verbindlich nachzuverfolgen; F3-FOLLOW-03 ist umgesetzt. Die manuellen Tray- und DPI-Prüfungen sind als T-01 und T-02 übernommen und bleiben offen; der Kontrast an gerenderter Position bleibt als A-11/O-20 für spätere App-Positionen verpflichtend offen.

- Bei 940 × 740 und 125/150 % Zoom Bezeichnungen lesbar umbrechen und alle
  Tabellenspalten per Maus und Tastatur erreichbar machen. In der Vorschau
  darf alternativ eine kompakte Liste sämtliche Angaben enthalten.
- Simulierte Verbindungen und veraltete Werte direkt an den Daten ausweisen.
- Den Start eines zweiten Fensters als eigenes Bedienkonzept prüfen. Ein
  vorhandenes Fenster zu fokussieren bleibt ein Vorschlag. Die Engine läuft
  davon unabhängig.
- Vier ungenutzte Variablen in den älteren Werkzeugen und Prototypen sowie
  Hinweise zur Node-Laufzeit der GitHub Actions separat verfolgen. Die
  eingefrorenen Vergleichsprototypen bleiben in dieser Dokumentationsänderung
  unverändert.
- O-04 erfordert eine Bestätigung je Designabschnitt; die Komponenten aus
  P04-04 sind abgenommen und gemergt; P04-05 ist umgesetzt und als Draft-PR
  vorgelegt. O-07 und O-14 bis O-17 bleiben offen. Echte Windows-Skalierung und
  Tray-Menü gesondert prüfen. P04-06 und alle weiteren Arbeitspakete erst nach
  ausdrücklicher Freigabe.
- Phase 05 und die weiteren Phasen erfordern eigene Entscheidungen. Keine
  produktive Installation, Migration oder Bot-Integration in der Entwurfsphase.
