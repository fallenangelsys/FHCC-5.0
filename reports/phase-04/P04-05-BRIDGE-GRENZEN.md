# P04-05 – Grenzen der Prüf-Bridge und der Nachweise

Stand: 20.12.2026 · Phase 04 · Branch `feat/phase-04-p04-05-starrynight-animationen`

Dieses Dokument trennt, was die P04-05-Nachweise tatsächlich belegen, von dem,
was sie nicht belegen. Es ersetzt keine spätere vollständige App-Abnahme.

## 1. Browserprüfung `starrynight:check`

- **Verfahren:** Chrome Headless über CDP, lokaler HTTP-Server auf
  `127.0.0.1`, frische Profile, gebautes `apps/desktop/dist`. Die Route wird
  über die echte Hash-Navigation gewechselt (`dashboard`, `module`, `diagnose`,
  `ueber`). Der deterministische Testmodus setzt
  `window.__FHCC_DETERMINISTIC__` und friert die Zeit auf
  `2026-12-18T10:05:00.000Z` sowie Animationen bei 1250 ms ein.
- **Belegt:** DOM-/CSS-/Canvas-Verhalten der StarryNight-Ebene, Token-Farben in
  sieben Themes, Master-Formel, DPR, Resize-Entprellung, vier Twinkle-Ebenen,
  vier WAAPI-Sternschnuppen, Theme-Wechsel ohne Duplikate, Aus/Ein,
  `prefers-reduced-motion` (auch Laufzeitwechsel), Sichtbarkeitspause,
  Fehler-/DOM-Stabilität, dekorative Semantik, keine externen
  Netzwerkanfragen, gerenderte Kontraste über dem Himmel, Pixelvergleich der
  Himmel-Ebene gegen den Master.
- **Belegt nicht:**
  1. **Keine Tauri-/Rust-Bridge:** `invoke`, Capabilities/ACLs,
     `tauri::generate_handler!`, Rust-Validierung, CSP und Custom-Protocol sind
     nicht Teil des Browserlaufs. Die App wird über HTTP ausgeliefert.
  2. **Keine echte Engine:** Kein Node-Engine-Prozess, kein Loopback-Token,
     keine echte Konfigurationspersistenz im Browserlauf (dafür separate
     Engine-/Prozesstests und der native Messlauf).
  3. **Keine WebView2-Runtime:** Geprüft ist Desktop-Chrome, nicht die
     installierte WebView2; Rendering-/Compositing-Unterschiede sind im
     Browserlauf nicht ausgeschlossen. Der native Messlauf nutzt WebView2,
     liefert aber keine Pixel-/Kontrastrohdaten.
  4. **Keine echte OS-Umgebung:** Kein echtes Display-DPI 125 %/150 %,
     kein Screenreader, kein Tray, keine manuelle Sichtprüfung.
  5. **Minimierung:** `ANIM-14` simuliert die Pause über `document.hidden`.
     Der native Minimiert-Lauf zeigt dagegen: Nach `ShowWindow(6)`
     (`iconic=true`) meldete WebView2 weiterhin `document.hidden=false`;
     Twinkle und Sternschnuppen liefen weiter (CPU 11,43 %, GPU 5,31 %). Die
     native Pause bei Minimierung ist daher nicht erfüllt/nicht nachgewiesen
     und bleibt ein offener Befund (P-08, P04-05-B01).
  6. **Himmel-Ebene statt Gesamt-UI:** Der Pixelvergleich (`VIS-APP-MASTER`)
     vergleicht die StarryNight-Himmel-Ebene gegen die Master-Himmel-Ebene,
     nicht die vollständige Oberfläche (Rahmen, Navigation, Module folgen
     P04-06/P04-11).
  7. **Kontrastumfang:** 273 Positionen auf vier Routen in drei
     Animationsphasen über dem Himmel; Dialoge, Module, Editor-/Studio-Ansichten
     und weitere App-Positionen bleiben verpflichtend offen (VIS-02/ACC-07).

## 2. Native Leistungsmessung `animation-budget`

- **Verfahren:** Release-EXE (`apps/desktop/src-tauri/target/release/fhcc5-desktop.exe`)
  mit Test-Engine (`--test-mode`), getrennten Datenverzeichnissen, WebView2-
  Debug-Port und CDP. Je Lauf 10 s Aufwärmen, dann 60 s Messfenster; 3 Läufe
  „Animation an“, 3 Läufe „Animation aus“, je 1 Lauf Reduced Motion und
  minimiert. CPU/Working Set/Private Bytes 1-s-Proben des Prozessbaums
  (Tauri-UI + WebView2, ohne Test-Engine; CPU aus `Win32_Process`-Zeitdeltas,
  nicht aus `\Process(*)\% Processor Time`; 55–56 gültige Proben je 60 s);
  GPU-Speicher/-Auslastung parallel als kontinuierliche 1-s-`Get-Counter`-Proben
  für die Baum-PIDs; rAF über 5 s; Theme-Wechsel Base ↔ Orange bis zum nächsten
  gerenderten Frame.
- **Belegt:** native Ressourcenwerte des Release-Builds unter den genannten
  Bedingungen, tatsächliche Animationseinstellung über die Engine, Pause und
  Stillstand bei „Animation aus“, Reduced-Motion-Lauf in WebView2 mit
  emuliertem `reduce`, Bildrate und Theme-Reaktionszeit. **Nicht belegt:**
  Pause bei nativ minimiertem Fenster – der Lauf zeigt das Gegenteil
  (Animation lief weiter); die Budgetüberschreitungen P-01/P-04/P-05-p95/
  P-07-CPU/P-08 sind offen ausgewiesen.
- **Belegt nicht / offen:**
  1. **Host-Systempräferenz:** Der Host hat `prefers-reduced-motion: reduce`
     aktiv. Die Windows-Systemeinstellung wurde nicht verändert. Für „an/aus“
     wurde die Medienpräferenz in WebView2 per CDP auf `no-preference`
     emuliert; der Reduced-Motion-Lauf nutzt `reduce`. Ein separater nativer
     Lauf mit unveränderter Systempräferenz ohne Emulation liegt nicht vor.
  2. **1-h-Soak (P-02):** nicht durchgeführt; kein Nachweis „kein Wachstum
     > 5 MB/h“.
  3. **Benchmark-Suite (P-06):** Nur der Theme-Teil (Base ↔ Orange) wurde in
     der nativen App gemessen; Dialog und Akzent der früheren
     Prototypen-Suite sind nicht Teil der App und bleiben offen.
  4. **Fenster-/Layoutbreite:** Client 1280 × 820, Layout/Sky 1265 × 820
     (vertikale Scrollbar) → 260 Sterne. Die Master-Referenz 263 Sterne gilt
     für 1280 × 820 ohne Scrollbar.
  5. **GPU-Zähler:** Die GPU-Werte stammen aus `Get-Counter` für die PIDs des
     Prozessbaums; andere Systemprozesse sind ausgeschlossen, aber
     Treiber-/Messrundung und Windows-Zählerauflösung bleiben als
     Messunsicherheit bestehen.
  6. **Keine vollständige App-Leistung:** Die Messung betrifft die bestehende
     Shell mit StarryNight-Hintergrund, nicht spätere Module, Dialoge oder
     Studios.
  7. **Budgetüberschreitungen:** P-01 (CPU an 12,23 %/P95 18,57 %, aus
     0,78 %), P-04 (GPU an 13,43 %/P95 46,68 %), P-05 (Frame-P95 20,5 ms),
     P-07 (Reduced-Motion-CPU 1,10 %) und P-08 (native Minimierung) sind
     überschritten bzw. nicht erfüllt (11 von 21 Prüfungen bestanden). Es
     wurden keine eigenmächtigen visuellen Änderungen zur Budgeteinhaltung
     vorgenommen (A-08); die Entscheidung liegt beim Owner.
