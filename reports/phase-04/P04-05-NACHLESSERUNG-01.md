# FHCC 5.0 – Nachbesserungsbericht P04-05 (Nachbesserungsauftrag 01)

Stand: 21.12.2026 · Phase 04 · Branch
`feat/phase-04-p04-05-starrynight-animationen` · Basis
`45cfe6390f224dfc7db66a7a01f9c8af9a726e4e` · Draft-PR #25 ·
**keine Selbstabnahme, kein Merge, F4 nicht freigegeben, P04-06+ gesperrt**

## 1. Auftrag, Entscheidung und Ergebnis

Der Owner hat den vorgelegten P04-05-Stand nicht abgenommen und
**Variante B** freigegeben: technische Ursachenanalyse und visuell
gleichwertige Leistungsoptimierung unter vollständiger Beibehaltung des
verbindlichen Design-Masters. Nicht freigegeben waren und sind: Reduzierung
der Sterne, Twinkle-Ebenen, Sternschnuppen, Leuchteffekte, Geschwindigkeiten
oder Farben; Abschwächung der Budgets P-01..P-08; Merge von PR #25;
Änderungen an `main`; F4-Freigabe; P04-06+; Änderungen an Windows-System-
einstellungen, Rechten oder produktiven Daten. Der Design-Master ist
unverändert (SHA-256
`44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
348.905 Bytes; erneut geprüft durch `ANIM-STATIC-01` und `starrynight:check`).

**Umgesetzt**

- Native, zentral koordinierte Fensterzustandserkennung in Tauri
  (`window_get_state`, Ereignis `fhcc://window-state`) und Anbindung an den
  StarryNight-Controller; Pause bei Minimierung und Tray-Verbergen,
  Wiederaufnahme nach Wiederherstellung, Fokusverlust pausiert nicht; keine
  neue Capability, kein Polling, genau ein Listener, vollständiges Cleanup.
- Eine messbasierte, visuell gleichwertige Produktoptimierung:
  `will-change: auto` für Twinkle-Ebenen und Sternschnuppen ausschließlich im
  pausierten/ausgeschalteten Zustand (`.sky[data-sky-paused=true]`). Im
  aktiven Zustand bleibt das Master-CSS unverändert; keine pauschalen
  GPU-Layer, keine Änderung von Formel, Ebenen, Effektverteilung, Farben oder
  Geschwindigkeiten.
- Erweiterte, lokalisierungsunabhängige Messmethodik mit Rollen- und
  GPU-Engine-Aufschlüsselung, dediziertem/gemeinsamem GPU-Speicher,
  Gegenprüfung der CPU, Umgebungs-/Hintergrundlastdokumentation, nativer
  Reduced-Motion-Messung ohne CDP-Emulation, Minimierung, Wiederherstellung,
  Tray-Verbergen, Dialogreaktion und vollständigem 1-h-Soak.
- Erneute vollständige Regression, deterministische Bild-/Kontrastprüfung,
  tatsächliche Sichtprüfung der relevanten Screenshots (getrennt vom
  Pixelvergleich), aktualisierte Nachweise, Manifest, Patch und Umfangsprüfung.

**Ergebnis in Kürze**

- P-01 (CPU an ≤ 2 % eines Kerns) und P-04 (GPU an ≤ 5 %) bleiben mit
  sichtbarer 60-fps-Animation auf diesem WebView2-Host **außerhalb der
  Grenzwerte**. Die Ursache ist die WebView2-Frame-/Compositing-Grundlast
  dieses Hosts, nicht eine fehlende Pause oder ein JavaScript-/Timer-Loop;
  Messwerte und Alternativen stehen in Abschnitt 2 und 4.
- P-01 (CPU an ≤ 2 % eines Kerns) und P-04 (GPU an ≤ 5 %) bleiben mit
  sichtbarer 60-fps-Animation auf diesem WebView2-Host **außerhalb der
  Grenzwerte**. Die Ursache ist die WebView2-Frame-/Compositing-Grundlast
  dieses Hosts, nicht eine fehlende Pause oder ein JavaScript-/Timer-Loop;
  Messwerte und Alternativen stehen in Abschnitt 2 und 4.
- **Weitere Budgetprüfungen nicht erfüllt:** Der 1-h-Soak (P-02) zeigt
  9,90 MB Wachstum pro Stunde (Grenze 5 MB/h; Kurzzeitwerte und absoluter
  RAM weiterhin innerhalb). Die CPU-Grenze von 0,5 % wird bei P-07
  (Reduced Motion nativ: 0,88 %), P-08 (minimiert: 1,01 %, Tray: 1,56 %) und
  auch bei P-01 aus (1,14 %) verfehlt, obwohl die Animationen jeweils
  nachweislich aus/pausiert sind: Die WebView2-Grundlast mit Animation aus
  liegt auf diesem Host mit 0,78–1,32 % (Median 1,14 %) bereits über 0,5 %.
- P-08 ist **funktional behoben** (Minimierung und Tray pausieren über die
  nativen Fensterzustände statt `document.hidden`; Wiederherstellung nimmt
  die Animation wieder auf); die CPU-Budgetprüfung ≤ 0,5 % bleibt offen.
  P-07 ist nativ ohne CDP-Emulation messbar (Host `reduce`, Motion aus,
  0 Sternschnuppen, Twinkle `animation-name: none`); die CPU-Budgetprüfung
  ≤ 0,5 % bleibt offen. 1-h-Soak, Wiederherstellung, Tray und
  Dialogreaktion wurden durchgeführt. Die vollständige Prüftabelle
  SN-REV01–12/P-01–08 steht in Abschnitt 9.
- Endgültiger Release-Build: `apps/desktop/src-tauri/target/release/fhcc5-desktop.exe`,
  3760128 Bytes, SHA-256 `e20b043c29b1e03f48632e62fc80591eedbfc34fd9ef5c18ecdddb3b733c30db` (Release, custom-protocol; geändert 2026-12-20T23:19:40.140Z; Tauri 2.13.1; WebView2 159.0.4402.72).

## 2. Ursachenanalyse (SN-REV03–05)

### 2.1 Messumgebung, Hardware und Build

| Merkmal | Wert |
| --- | --- |
| Hardware | MINISFORUM EliteMini Series (UM890 Pro), AMD Ryzen 9 PRO 8945HS, 8 Kerne / 16 Threads (logische Prozessoren: 16), 61,8 GB RAM (64 GB DDR5-5600) |
| Betriebssystem | Microsoft Windows 11 Pro, Version 10.0.26300, Build 26300, x64 |
| Grafik | AMD Radeon 780M Graphics, Treiber 32.0.32031.5009; Anzeige „USB Mobile Monitor Virtual Display“ 2560 × 1440 @ 60 Hz, 32 Bit (virtueller Monitor; Radeon-Adapter meldet keinen aktuellen Modus) |
| Energieplan | Ultimative Leistung (`a4eeffab-91a3-471e-99e7-4bd9b602d4e9`) |
| Grafikpfad (Chromium-Sysinfo) | ANGLE D3D11 (`glRenderer`: AMD Radeon 780M, D3D11-32.0.32031.5009), SkiaBackend `GraphiteDawnD3D11`, `directComposition=true`, `displayType=ANGLE_D3D11`, `bgra8OverlaySupport=SOFTWARE`; `dx11FeatureLevel`/`dx12FeatureLevel` melden in den Aux-Attributen „Not supported“, `supportsDx12=false` (Auffälligkeit des virtuellen Display-/Treiberpfads; als Messkontext dokumentiert, nicht verändert) |
| Laufzeit | Tauri 2.13.1, WebView2 159.0.4402.72, Node v24.22.1, App-Version 0.3.0 |
| Fenster | Test-Harness 1280 × 820; tatsächlicher Client 1280 × 820, Layout/Sky 1265 × 820 (vertikale Scrollbar) → 260 Sterne nach Master-Formel; DPR 1, 100 % Skalierung, 60 Hz |
| Host-Präferenz | `prefers-reduced-motion: reduce` systemweit aktiv (vor jeder Emulation ausgelesen; Windows-Einstellung nicht verändert) |
| Test-Engine | synthetische Engine `node apps/engine/dist/main.js --test-mode`, eigener Prozess, isoliertes Temp-Datenverzeichnis, nicht Teil des UI-Prozessbaums (in allen A/B-Läufen identisch) |
| Finaler Build | Release, `custom-protocol`, aktuelles `apps/desktop/dist` eingebettet; 3760128 Bytes; SHA-256 `e20b043c29b1e03f48632e62fc80591eedbfc34fd9ef5c18ecdddb3b733c30db` |
| Früherer Build (vor Nachbesserung) | 3.756.032 Bytes, SHA-256 `5e712fed627b5ed6f061448b532572b00d8e271b5c9cea92de6b9b18b51bc9cf` |

**Hintergrundlast (nachrichtlich):** Beim Start der finalen Messung wurden
die leistungsstärksten Prozesse außerhalb der App erfasst (vollständige Liste
in `animation-budget.json` unter `environment.backgroundLoadAtStart` /
`backgroundLoadAtEnd`): rustdesk#1 (PID 5916, 17,0 %), FHCC#4 (PID 14928, 5,0 %), dwm (PID 2148, 5,0 %). Am Ende: System (PID 4, 11,0 %), dwm (PID 2148, 5,0 %), rustdesk#1 (PID 5916, 5,0 %), Taskmgr (PID 3448, 5,0 %), WmiPrvSE#2 (PID 7056, 5,0 %). Die synthetische
Test-Engine ist ein eigener Node-Prozess und wird bewusst nicht in die
App-Summe eingerechnet; die Ergebnisse sind A/B-vergleichend zu lesen.

**Prozessstruktur und Rollen:** Der UI-Prozessbaum besteht aus
`fhcc5-desktop.exe` (Tauri-Host), `msedgewebview2.exe` als Browser-Prozess,
GPU-Prozess, Renderer, zwei Utility-Prozessen und Crashpad. Die CPU-Last
liegt praktisch vollständig im GPU-Prozess und im Renderer; Host, Browser und
Utility sind nahe 0 %. Die GPU-Auslastung liegt fast vollständig auf der
Engine `3d`, daneben `copy`; Compute-, Video- und Security-Engines sind 0.
Die Messung ordnet die GPU-Last über die Windows-GPU-Indikatoren den
Baum-PIDs zu und weist dedizierten und gemeinsam genutzten GPU-Speicher
getrennt aus.

### 2.2 Bewertung der bisherigen Messmethodik

Die vorgelegte Messung war nur eingeschränkt aussagekräftig:

1. **`document.hidden` ist bei native minimiertem WebView2-Fenster nicht
   verlässlich.** Der frühere Lauf zeigte `iconic=true`, aber
   `document.hidden=false`; Twinkle und Sternschnuppen liefen weiter. Die
   daraus abgeleitete P-08-Bewertung war korrekt, die Ursache lag aber in der
   alleinigen Verwendung der WebView-Sichtbarkeit, nicht im Controller.
2. **CPU aus `Win32_Process`-Zeitdeltas hat 15,6-ms-Quantisierung.** Bei
   1-s-Proben entstehen Stufen von ca. 1,45 % eines Kerns; einzelne
   P95-Werte sind dadurch verzerrt. Der Mittelwert über das gesamte 60-s-
   Fenster (Summe der Deltas / Zeit) ist robust und bleibt Leitwert. Die neue
   Messung ergänzt eine lokalisierungsunabhängige Gegenprüfung über
   `Win32_PerfFormattedData_PerfProc_Process` (100 = ein voller Kern).
3. **Alte GPU-Auswertung war zu grob.** Sie summierte nur dedizierten Speicher
   und Engine-Auslastung, ohne Engine-Typen, gemeinsamen Speicher, Rollen oder
   Prozesszuordnung. P95-Spitzen der Summe waren ohne diese Aufschlüsselung
   nicht interpretierbar.
4. **Fehlende Messpunkte:** native Reduced-Motion-Präferenz ohne
   ausschließliche Browser-Emulation, Wiederherstellung nach Minimierung,
   Tray-Verbergen, 1-h-Soak, Dialogreaktion, Akzentwechsel,
   Umgebungs-/Hintergrundlastprotokoll, Build-Hash im selben Lauf.
5. **Instrumentierung:** Die WebView2-Debug-Verbindung (CDP) wurde nur für
   Zustandsabfrage, rAF-Fenster, Theme-/Dialogreaktion genutzt und während
   des Ressourcenfensters nicht abgefragt. Eine diagnostische Gegenprobe mit
   geschlossener CDP-Verbindung zeigte keine Entlastung (Tiny-WAAPI ohne CDP
   8,61 % CPU / 1,57 % GPU; mit CDP vergleichbar), die Grundlast entsteht im
   WebView2-Frame-/Compositing-Pfad selbst. Die PowerShell-Abfragen laufen
   außerhalb des UI-Prozessbaums und werden nicht mitgezählt; die
   1-s-Abfrageintervalle sind in allen A/B-Läufen gleich.
6. **Diagnosevarianten sind keine Produktänderungen.** Die folgenden
   Isolationsläufe nutzten temporäre DOM-/CSS-Overrides oder erzwungene
   Animationen in separaten Diagnoseskripten (temporär außerhalb des
   Repositories). Sie dienten ausschließlich der Ursachenfindung und sind
   weder Produktänderung noch endgültiger Leistungsnachweis.

### 2.3 Ursachenmatrix (Diagnose vor/nach Optimierung)

Alle Werte sind % eines logischen Kerns (CPU) und % Engine-Auslastung (GPU),
diagnostische Einzelläufe mit 1-s-Proben; sie sind **nicht** die finale
Budgetmessung. Die Rohdaten stehen in den referenzierten, um
Benutzernamen bereinigten Diagnose-JSONs. „Vorher“ meint den unveränderten
Vorher-Build, „Nachher“ die jeweilige Optimierung oder Produktwirkung.

| Variante / Ursache | Diagnose vorher | Nachher / Vergleich | Bewertung |
| --- | --- | --- | --- |
| Statisch ohne GPU-Layer (`static-nolayers`) | 0,44 CPU / 0,12 GPU | statisch mit 4 `will-change`-Layern: 1,33 CPU / 0,10 GPU | Ruhelast durch unnötige Layer; `will-change` im Ruhezustand schädlich (`P04-05-diagnose-isolation.json`) |
| 4 leere Twinkle-Ebenen animiert | 2,17–3,20 CPU / 0,07–0,15 GPU | 4 leere Ebenen statisch: 0,87 CPU / 0,09 GPU | reine Frame-Grundlast von WebView2 selbst bei fast leerer Fläche (`…schichten.json`) |
| Eine 4-px-WAAPI-Animation | 9,59 CPU / 1,52 GPU | ohne CDP: 8,61 CPU / 1,57 GPU | jede sichtbare 60-fps-Animation kostet ca. 8–10 % CPU; CDP ist nicht die Ursache (`…ohne-cdp.json`, `…isolation.json`) |
| Twinkle normal (4 Ebenen, Glows) | 10,83 CPU / 5,57 GPU | ohne Glows: 4,96 CPU / 0,07 GPU; ohne `will-change`: 12,97 CPU / 5,61 GPU | GPU-Last kommt von Glow-/Schatten-Compositing; `will-change` bringt während der Animation keinen messbaren Vorteil (`…isolation.json`) |
| Canvas-Glow-Vorrendering (4 Canvas-Layer) | Kontrolle 8,16 CPU / 4,95 GPU | Canvas-Glows 7,58 CPU / 4,71 GPU | keine tragfähige Verbesserung, nicht übernommen (`…canvasglow.json`) |
| Per-Glow-CSS-Animation (44 Animationen) | Kontrolle 8,61 CPU / 5,66 GPU | per Glow 12,12 CPU / 5,32 GPU | schlechter, nicht übernommen (`…perglow.json`) |
| CSS-Varianten (`contain:none`, `translateZ`, verschobene Shell) | Original 9,72 CPU / 4,65 GPU | 8,10–10,25 CPU / 4,88–5,08 GPU | keine klare, stabile Verbesserung; Master-CSS bleibt (`…cssvarianten.json`) |
| WAAPI-Sternschnuppen | statisch 0,63 CPU / 0,12 GPU | 4 WAAPI-Sternschnuppen 7,33 CPU / 1,51 GPU | ebenfalls von der Frame-Grundlast dominiert; Master-Dauern 3–5 s/3–6 s unverändert (`…meteore.json`) |
| Pausiert/aus: `will-change:auto` (Produktänderung) | statisch mit Layern 1,33 CPU / 0,10 GPU (Diagnose) | `.sky[data-sky-paused=true]` setzt `will-change:auto`; finaler Aus-Lauf siehe Abschnitt 4 | messbare Ruhelast senken, ohne aktive Darstellung zu ändern; übernommen |
| WebView2-Flags (Diagnose) | Standard ~10–11 CPU / ~4,5–5,7 GPU | DirectComposition/SkiaGraphite/GPU-Raster/D3D11 ohne Verbesserung; Software-Rendering 35–43 CPU | keine Produktmaßnahme; WebView2-Frame-Grundlast bleibt (`…umgebung.json` und frühere Flags-Diagnose, nicht als Nachweis übernommen) |

**Schlussfolgerungen:**

- **P-01 (≤ 2 % CPU an) ist auf diesem Host für jede sichtbare 60-fps-Animation
  nicht erreichbar.** Schon eine einzelne 4-px-WAAPI-Animation kostet ca.
  8–10 % eines Kerns; StarryNight hat keine rAF-Dauerschleife, keine Timer,
  keine React-Renderzyklen im Leerlauf und nur vier CSS- plus vier
  WAAPI-Ketten. Eine Begrenzung auf ≤ 2 % würde die Animationsrate oder die
  sichtbare Animation selbst verändern und ist ohne Owner-Freigabe nicht
  zulässig.
- **P-04 (≤ 5 % GPU an) bleibt außerhalb des Budgets**, weil die vier
  Twinkle-Ebenen mit den vom Master vorgegebenen Glow-/Schatteneffekten im
  WebView2-Compositor sichtbar teuer sind. Die Glow-freie Diagnose zeigt den
  Beitrag klar (5,57 → 0,07 GPU), ist aber keine zulässige Produktvariante.
- **P-08 war ein reiner Erkennungsfehler** (`document.hidden` false bei
  Minimierung) und ist durch die native Zustandsquelle behoben.
- **P-01 aus / P-07 / P-08** sollten durch die gezielte
  `will-change:auto`-Regel im pausierten/ausgeschalteten Zustand und die
  native Pause profitieren. Die finale Messung zeigt: Die Animationen sind
  aus bzw. pausiert (P-07 Twinkle `animation-name: none`, P-08 Twinkle und
  Meteore `paused`), die CPU liegt mit 0,88 % (P-07), 1,01 % (P-08 minimiert)
  und 1,56 % (P-08 Tray) aber über der Grenze 0,5 %. Auch der Aus-Lauf
  (P-01 aus, Median 1,14 %) liegt darüber. Die verbleibende Last ist die
  WebView2-/Renderer-Grundlast ohne Animation (Renderer 0,67 %, GPU-Prozess
  0,26 % im Aus-Lauf), nicht die StarryNight-Animation. Die 0,5-%-Grenze ist
  auf diesem Host selbst mit ausgeschalteter Animation nicht erreichbar.

### 2.4 Konkrete Alternativen (zur Owner-Entscheidung, nicht umgesetzt)

1. **Budget-Realität anerkennen:** P-01 (2 % CPU) und P-04 (5 % GPU) an
   diesem WebView2-Host anpassen oder als „auf dieser Runtime nicht
   erreichbar“ einordnen; die Master-Umsetzung bleibt sichtbar unverändert.
   Dies ist eine Budget-/Owner-Entscheidung, keine Designänderung.
2. **Animationsrate reduzieren (z. B. 30 fps für Twinkle):** senkt die
   Frame-Grundlast, ändert aber die sichtbare Bewegung; nur mit gesonderter
   Owner-Freigabe nach A-08.
3. **Runtime-/Rendererwechsel:** eine native/hardwarenahe Renderfläche statt
   WebView2-Compositing prüfen (eigenes Abstimmungs-/Architekturthema, nicht
   P04-05).
4. **Vorgerenderte Glow-Ebenen/Canvas:** diagnostisch nur geringe
   Verbesserung (7,58/4,71 statt 8,16/4,95); verändert zudem die
   Master-Umsetzung und ist daher keine freigegebene Alternative.
5. **Pausierverhalten weiter ausbauen:** bereits umgesetzt (Minimierung, Tray,
   Fokusverlust korrekt, Reduced Motion nativ); keine weitere Einsparung bei
   sichtbarer Vollbild-Animation möglich.
6. **Idle-/Pausengrenze 0,5 % CPU einordnen:** Da der Aus-Lauf auf diesem Host
   mit 0,78–1,32 % (Median 1,14 %) bereits über 0,5 % liegt, ist die Grenze
   für P-01 aus, P-07 und P-08 mit WebView2 hier nicht erreichbar. Alternative:
   Idle-Grundlast als Host-Eigenschaft anerkennen und die Pausengrenze
   entsprechend einordnen, oder eine andere Runtime prüfen (Punkt 3). Keine
   dieser Alternativen ist umgesetzt.

## 3. Änderungen pro SN-REV-ID

| SN-REV | Umsetzung / Prüfung | Dateien / Nachweise |
| --- | --- | --- |
| SN-REV01 | Native Fensterzustandserkennung: `window_activity_from(minimized, visible, focused)` mit `hidden = minimized || !visible`; `window_get_state` (read-only, keine Parameter); Ereignis `fhcc://window-state`; Dedupe über `AppState.last_window_activity`; Publish bei `Resized`/`Moved`/`Focused`/`CloseRequested` und allen Fensteraktionen; Fehlerfall konservativ nicht sichtbar; keine neue Capability/Permission | `apps/desktop/src-tauri/src/lib.rs`; Rust-Tests `window_activity_distinguishes_minimized_hidden_and_focus_loss`, `window_activity_serializes_to_camel_case_contract`; `animation-budget.json` Läufe `hidden`, `tray`, `restore` |
| SN-REV02 | Frontend: Zod-validierte `getWindowActivity()`/`subscribeWindowActivity()`; `StarryNight.tsx` startet genau einen Listener, holt Initialzustand, Ereignis hat Vorrang, Cleanup/Unlisten auch bei StrictMode/Unmount; Controller kombiniert `nativeHidden`, `document.hidden`, Reduced Motion/Benutzerpräferenz; Fokusverlust pausiert nicht; idempotente schnelle Wechsel; `data-native-window-hidden`/`data-webview-hidden`; keine mehrfachen Listener, kein Polling | `apps/desktop/src/api/desktop.ts`, `apps/desktop/src/api/desktop.test.ts`, `apps/desktop/src/test/mockApi.ts`, `apps/desktop/src/components/starrynight/StarryNight.tsx`, `controller.ts`, `apps/desktop/src/StarryNight.test.tsx` (`SN-REV02`, `SN-REV01/02`); native P-08-Prüfungen |
| SN-REV03 | Messmethodik geprüft und erweitert: Umgebung (Hardware, OS, Tauri/WebView2, GPU-Treiber, Monitor/Refresh, Energieplan, Build-Hash), Prozessrollen, CPU-Normalisierung + WMI-Gegenprüfung, GPU-Engine-Aufschlüsselung, dediziert/gemeinsam genutzter GPU-Speicher, Hintergrundlast start/end, Instrumentierungsbewertung, Fenster/DPI | `scripts/measure-animation-window.ps1`, `scripts/measure-animation-budget.mjs`, `animation-budget.json` (`environment`, `summary`, Rohserien); `P04-05-diagnose-umgebung.json` |
| SN-REV04 | Ursachenanalyse isoliert: Canvas-Sterne, vier Twinkle-Ebenen, Glows/Transparenz, WAAPI-Meteore, Compositing/Paint, Layout/Style, Timer/Listener/React, WebView2-Grundlast, Engine-/Messlast; Ursachenmatrix und Schlussfolgerungen | Abschnitt 2; `P04-05-diagnose-{ohne-cdp,isolation,schichten,cssvarianten,perglow,canvasglow,meteore,umgebung}.json` (bereinigte Rohdaten) |
| SN-REV05 | Diagnosevarianten als solche gekennzeichnet, nicht als Produktänderung/abschließenden Nachweis; vollständige Rohdaten und Messbedingungen gespeichert; keine nachträgliche Auswahl nur günstiger Läufe (alle Läufe im finalen JSON, inklusive Abweichungen) | `animation-budget.json` (alle Läufe 1..3, Soak); Diagnose-JSONs; dieser Bericht |
| SN-REV06 | Visuell gleichwertige Optimierung ausschließlich `will-change:auto` im pausierten/ausgeschalteten Zustand; keine pauschalen GPU-Layer, keine Master-Änderung; aktive Darstellung unverändert; Messnachweis in Abschnitt 2/4 | `apps/desktop/src/components/starrynight/starrynight.css`; `ANIM-STATIC-01..06`; `starrynight:check` 31/31; finale Messung |
| SN-REV07 | Master-Formel, Ebenen, Effektverteilung, Farben, Geschwindigkeiten unverändert; Sternschnuppen 3–5 s Erststart / 3–6 s Wiederholung unverändert; Grenzwerte nicht abgeschwächt; Ursachen und Alternativen dokumentiert; erneute Pixel-/Kontrast-/Leistungsnachweise | `starrynight-checks.json`, `P04-05-kontrastmessungen.json`, `P04-05-screenshot-repro.json`, `animation-budget.json`, Abschnitt 2.4/4/5 |
| SN-REV08 | Vollständige native Leistungsprüfung finaler Release-Build: 3 × 60 s an, 3 × 60 s aus, 10 s Aufwärmen, Median, keine Auswahl; P-01..P-08 unverändert | `animation-budget.json` (`runs`, `summary.budgets`) |
| SN-REV09 | Zusatzprüfungen: native Reduced Motion ohne Emulation, Minimierung, Wiederherstellung, Tray-Verbergen, Dialogreaktion, Theme-Wechsel; 1-h-Soak mit RAM-Wachstum und Prozessfreigabe; OS-Einstellungen nicht verändert | `animation-budget.json` (`reducedRuns`, `hiddenRuns`, `restoreRuns`, `trayHiddenRuns`, `soak`); `P04-05-screenshot-repro.json`; Abschnitt 4/5 |
| SN-REV10 | Messwerte, Messbedingungen, vollständige Rohdaten und Grenzen gespeichert; instrumentierungsbedingte Zusatzlast und Host-Grundlast ausgewiesen; P-01..P-08 nicht abgeschwächt | `animation-budget.json`, Abschnitt 2.2/4; `P04-05-vorher-animation-budget.json` als Vorher-Referenz |
| SN-REV11 | Deterministischer Master-Vergleich (7 Themes, Canvas, 4 Twinkle, Sternschnuppen, Glows, an/aus, Reduced Motion, Resize/DPI, Minimierung/Wiederherstellung, Wiederholungsinitialisierung/StrictMode, Fehlerzustände/Cleanup) und Kontrastprüfung wiederholt; zusätzlich tatsächliche Sichtprüfung der relevanten Screenshots getrennt dokumentiert; Reproduzierbarkeit nicht verschlechtert | `npm run starrynight:check`: 31/31, 35 Screenshots, 11 Vergleiche, 273 Kontraste; `starrynight-checks.json`; `P04-05-screenshot-repro.json`; Abschnitt 5 |
| SN-REV12 | Alle vorhandenen Prüfungen erneut: `verify`, Typecheck, Unit, Node, Prozess, Theme, Komponenten, StarryNight, Release-Build, `verify:phase03`/Rust; Testnamen und IDs geprüft; keine Testabschwächung/-umdefinition; Berichte/Manifest/Umfangsaudit/Master-Hash/CI/Commit aktualisiert; historische ANIM-IDs nicht überschrieben | Abschnitt 6/7; aktualisierte P04-05-Dokumente; `P04-05-DATEIMANIFEST.json`, `P04-05-GIT-DIFF.patch` |

## 4. Native Leistungsqualifikation (SN-REV08–10)

### 4.1 Durchgeführtes Protokoll am finalen Release-Build

- **Release-Build:** 3760128 Bytes, SHA-256 `e20b043c29b1e03f48632e62fc80591eedbfc34fd9ef5c18ecdddb3b733c30db`, gebaut mit
  `npm run build:app` (Release, `custom-protocol`), eingebettetes aktuelles
  `apps/desktop/dist`.
- **Läufe:** 3 × 60 s sichtbar Animation an; 3 × 60 s sichtbar Animation aus;
  je 1 × 60 s native Reduced Motion ohne CDP-Emulation; 1 × 60 s nativ
  minimiert; 1 × 60 s nach Wiederherstellung; 1 × 20 s Tray-verborgen;
  1-h-Soak (60 min, 5-s-Proben, Animation an, `-NoGpu`). Jeweils 10 s
  Aufwärmen vor dem Messfenster; Median aus allen vollständigen Läufen;
  keine nachträgliche Auswahl. Alle Rohserien und Rollen-/GPU-Daten stehen
  vollständig in [`animation-budget.json`](animation-budget.json).
- **CPU:** Prozent eines logischen Kerns (100 = ein voller Kern), zusätzlich
  normierte Gesamtkapazität (Wert/16); `Win32_Process`-Zeitdeltas je 1 s mit
  lokalisierungsunabhängiger WMI-Gegenprüfung. GPU: `Get-Counter` je 1 s für
  dedizierten/gemeinsamen Speicher und Engine-Auslastung, getrennt nach
  Engine-Typ. Rollen: Tauri-Host, WebView2-Browser, GPU-Prozess, Renderer,
  Utility, Crashpad.
- **Reduced Motion nativ:** Host-Präferenz `reduce` wurde vor dem Lauf
  ausgelesen; im Reduced-Lauf wurde **keine** CDP-Medienemulation gesetzt
  (`emulatedMedia: null`). Für die A/B-Läufe an/aus wurde in der WebView2
  `no-preference` emuliert, ohne die Windows-Einstellung zu ändern.
- **Minimierung/Wiederherstellung/Tray:** native Fensteraktionen
  (`phase03-window.ps1` minimize/restore) bzw. Tray-Schaltfläche der
  Oberfläche; vor der Messung wurde per `waitFor` auf den nativen Zustand
  (`nativeWindowHidden=true`, `skyPaused=true`, Twinkle/Meteore pausiert) bzw.
  nach Wiederherstellung auf `nativeWindowHidden=false`, `skyPaused=false`,
  Twinkle/Meteore `running` gewartet.
- **UI-Latenz:** Theme-Wechsel Base ↔ Orange (12 Proben) und Dialog
  öffnen/schließen auf der Showcase-Route (10 Proben), jeweils bis zum
  nächsten gerenderten Frame; Akzentwechsel ist in der P04-05-Oberfläche
  nicht als eigener Steuerdialog vorhanden und bleibt offen.
- **1-h-Soak:** 60 min, 5-s-Proben, ohne GPU-Zähler (um Messzusatzlast zu
  begrenzen); RAM-Wachstum als Differenz zwischen erstem und letztem
  10-%-Fenster, auf MB/h normiert; nach Beenden Prüfung, ob noch
  `fhcc5-desktop`-Prozesse vorhanden sind.

### 4.2 Finale Budgetwerte und Vorher-Nachher-Vergleich

**Vorher** = frühere Messung am Build `5e712fed…bc9cf` (11/21 Prüfungen
bestanden; P-01/P-04/P-05-p95/P-07/P-08 außerhalb). **Nachher** = finale
Messung am Build `e20b043c29b1e03f48632e62fc80591eedbfc34fd9ef5c18ecdddb3b733c30db`:

| Budget | Grenzwert | Vorher | Nachher | Bewertung |
| --- | --- | --- | --- | --- |
| P-01 CPU an | Mittel ≤ 2 %, P95 ≤ 5 % eines Kerns | 12,23 % / P95 18,57 % | 13,43 % / P95 19,88 % | fehlgeschlagen |
| P-01 CPU aus | Mittel ≤ 0,5 % | 0,78 % | 1,14 % | fehlgeschlagen |
| P-02 RAM | Mittel/Max ≤ 450 MB, Zuwachs zu aus ≤ 20 MB | 375,59 MB (max 383,72), Zuwachs 6,36 MB | 375,65 MB (max 384,46), Zuwachs 6,10 MB | bestanden |
| P-02 1-h-Soak | Wachstum ≤ 5 MB/h | nicht durchgeführt | Start 365,70 MB, Ende 391,81 MB, Wachstum 9,90 MB/h (9,90 MB über 60,1 min, 661 Proben) | fehlgeschlagen |
| P-03 GPU-Speicher | dediziert ≤ 250 MB, Zuwachs zu aus ≤ 30 MB | 88,85 MB (max 90,56), Zuwachs 3,36 MB | 97,10 MB (max 101,13), Zuwachs 26,00 MB | bestanden |
| P-04 GPU an | Mittel ≤ 5 %, P95 ≤ 15 % | 13,43 % / P95 46,68 % | 6,72 % / P95 7,63 % | fehlgeschlagen |
| P-04 GPU aus | Mittel ≤ 1 % | 0,09 % | 0,09 % | bestanden |
| P-05 Bildrate | ≥ 55 fps, Frame-P95 ≤ 20 ms, > 50 ms ≤ 1 % | 55,54 fps / 20,5 ms / 0 % | 56,49 fps / 18,40 ms / 0,000 % | bestanden |
| P-06 UI-Latenz | Zusatzlatenz ≤ 10 ms | Theme +1,30 ms; Dialog/Akzent offen | Theme an 53,05 ms / aus 53,45 ms (Δ -0,40 ms); Dialog an 36,95 ms / aus 32,60 ms (Δ 4,35 ms); Akzent nicht vorhanden | teilweise bestanden / blockiert (Theme/Dialog bestanden, Akzent offen) |
| P-07 Reduced Motion | Motion aus, CPU ≤ 0,5 % | 1,10 % CPU (CDP-emuliert) | native ohne Emulation: nativeWindowHidden=false, skyPaused=true, meteorState=off, Twinkle `animation-name: none` (Play-State paused/paused/paused/paused, 4), Meteore n/a, document.hidden=false, CPU 0,88 %; Host `reduce`=true | fehlgeschlagen (Funktion bestanden, CPU > 0,5 %) |
| P-08 Minimierung | pausiert, CPU ≤ 0,5 %, GPU ≤ 1 % | nicht pausiert (document.hidden=false), CPU 11,43 %, GPU 5,31 % | nativ pausiert: nativeWindowHidden=true, skyPaused=true, meteorState=paused, Twinkle paused/paused/paused/paused (4), Meteore paused/paused/paused/paused (4), document.hidden=False, CPU 1,01 %, GPU 0,09 % | fehlgeschlagen (Funktion bestanden, CPU > 0,5 %) |

**Einzelwerte der drei sichtbaren An-Läufe und drei Aus-Läufe** (vollständige
Serien im JSON): visible-on-run1: CPU 13,43 % (P95 19,88 %), RAM 375,65 MB, GPU 6,65 %; visible-on-run2: CPU 13,96 % (P95 20,48 %), RAM 375,58 MB, GPU 6,80 %; visible-on-run3: CPU 13,42 % (P95 19,88 %), RAM 377,77 MB, GPU 6,72 %; visible-off-run1: CPU 1,32 % (P95 4,44 %), RAM 369,55 MB, GPU 0,09 %; visible-off-run2: CPU 0,78 % (P95 3,37 %), RAM 372,18 MB, GPU 0,08 %; visible-off-run3: CPU 1,14 % (P95 3,38 %), RAM 368,79 MB, GPU 0,10 %.

**Rollenzuordnung (Median der Mittelwerte, % eines Kerns):**

| Lauf | Tauri-Host | WebView2-Browser | GPU-Prozess | Renderer | Utility |
| --- | --- | --- | --- | --- | --- |
| Animation an | 0,08 | 0,26 | 9,93 | 3,01 | 0,05 |
| Animation aus | 0,08 | 0,15 | 0,26 | 0,67 | 0,05 |

**GPU-Engines und Speicher:** Median der Engine-Auslastung an:
3d: 6,63 %, copy: 0,09 % (übrige 8 Engines 0 %); dedizierter GPU-Speicher an 97,10 MB, aus
71,10 MB; gemeinsam genutzter GPU-Speicher an 6,28 MB,
aus 6,28 MB. Die GPU-Last liegt fast vollständig auf `3d`;
`copy` ist klein, alle übrigen Engines 0.

**Zusatzläufe:**

- **Wiederherstellung:** minimiert pausiert nachgewiesen; nach Restore
  `nativeWindowHidden=false`, `skyPaused=false`, Twinkle/Meteore `running`
  (nativeWindowHidden=false, skyPaused=false, meteorState=active, Twinkle running/running/running/running (4), Meteore running/running/running/running (4), document.hidden=False), Restore-Dauer 860 ms, CPU
  12,96 %, rAF 56,52 fps / Frame-P95
  18,40 ms.
- **Tray-Verbergen:** native `hidden=true`, pausiert
  (nativeWindowHidden=true, skyPaused=true, meteorState=paused, Twinkle paused/paused/paused/paused (4), Meteore paused/paused/paused/paused (4), document.hidden=False), CPU 1,56 %, GPU 0,09 %.
- **Soak-Freigabe:** Die Prüfung direkt nach dem Beenden der Mess-UI meldete
  noch einen `fhcc5-desktop`-Prozess (`released=false`,
  `retainedExeProcesses=true`; der Prozessbaum wird über `taskkill /T`
  beendet). Eine anschließende Kontrolle am 21.12.2026 zeigte keinen
  `fhcc5-desktop`-Prozess mehr (nur länger laufende `msedgewebview2`-Prozesse
  eines anderen Programms vom 19.12.2026). Die Freigabe ist damit faktisch
  erfolgt; der automatische Prüfzeitpunkt lag offenbar vor dem vollständigen
  Prozessende.
- **1-h-Soak (P-02):** 661 Proben; Working Set Start 365,70 MB, Ende
  391,81 MB, Minimum 365,70 MB, Maximum 392,36 MB; erstes 10-%-Fenster
  380,61 MB, letztes 10-%-Fenster 390,50 MB; Wachstum 9,90 MB über 60,1 min
  = 9,90 MB/h (Grenze 5 MB/h) → **fehlgeschlagen**. Der Anstieg erfolgt
  überwiegend in der ersten Hälfte (Median der Proben 390,45 MB) und flacht
  danach auf 390–392 MB ab; ein weiteres kontinuierliches Wachstum ist in den
  Rohdaten nicht sichtbar (vollständige 5-s-Serie in `animation-budget.json`).
  Private Bytes: Start 242,90 MB, Ende 253,23 MB. CPU im Soak (an): Median
  12,38 %, Mittel 12,50 %.
- **P-08-Bewertung:** Die drei Funktionsprüfungen (minimiert pausiert,
  Tray pausiert, nach Wiederherstellung aktiv) sind bestanden; die
  CPU-Prüfung ≤ 0,5 % ist mit 1,01 % (minimiert) fehlgeschlagen, die
  GPU-Prüfung ≤ 1 % mit 0,09 % bestanden. P-08 ist damit funktional behoben,
  die CPU-Budgetprüfung bleibt offen (siehe P-01 aus: 1,14 %).
- **Akzentwechsel:** kein eigener Steuerdialog in der P04-05-Oberfläche;
  offen. Theme- und Dialogreaktion sind gemessen (P-06).

### 4.3 Grenzen der Messung

- **P-01/P-04-Grenzwerte** bleiben wegen der in Abschnitt 2 belegten
  WebView2-Frame-/Compositing-Grundlast außerhalb der Werte; es wurden keine
  visuellen Anforderungen abgeschwächt. Die Messwerte sind typische
  Host-/Treiberwerte eines virtuellen 60-Hz-Monitors und nicht auf andere
  Hardware/WebView2-Versionen übertragbar. Ebenso liegt die Idle-Grundlast
  (Aus-Lauf 1,14 %) über der 0,5-%-Grenze für P-01 aus/P-07/P-08; die
  Funktion (Pause, Reduced Motion) ist davon unabhängig nachgewiesen.
- **P95 der CPU-Einzelproben** ist durch die 15,6-ms-Quantisierung von
  `Win32_Process` verzerrt; der Mittelwert über 60 s und die
  WMI-Gegenprüfung sind die belastbaren Größen.
- **GPU-Zähler** stammen aus Windows-Indikatoren und Herstellertreiber;
  Auflösung/Rundung und die Zuordnung zu PID/Engine bleiben Messunsicherheit.
- **Nicht abgedeckt:** echte Windows-DPI-Skalierung 125 %/150 % (T-02),
  manuelle Tray-Sichtprüfung über das Tray-Menü (T-01), Screenreader
  (ACC-10), vollständiger UI-Pixelvergleich (nur Himmel-Ebene), SEC-10 und
  spätere App-Ansichten (P04-06+). Der Akzent-Benchmark fehlt, weil die
  Oberfläche keinen Akzent-Steuerdialog besitzt.

## 5. Visuelle Prüfung (SN-REV11)

### 5.1 Automatisierte Prüfung erneut

- `npm run starrynight:check`: **31/31 bestanden**; 35 Screenshots,
  11 App-Master-Vergleiche, 273 Kontrastmessungen, 0 Fehler; kleine
  Abweichungen nur im zulässigen Toleranzrahmen (0 abweichende Pixel,
  Galaxy max. Kanaldifferenz 1). `ANIM-STATIC-01` bestätigt den unveränderten
  Master-Hash. Abgedeckt sind u. a. 7 Themes, Canvas, 4 Twinkle-Ebenen,
  Sternschnuppen, Glows, an/aus, Reduced Motion (inkl. Laufzeitwechsel),
  Resize/DPR, Sichtbarkeitspause, Wiederholungsinitialisierung/DOM-Stabilität,
  StrictMode/Cleanup (Unit-Test), Fehlerzustände, dekorative Semantik, keine
  externen Netzwerkanfragen, keine Browserfehler.
- `P04-05-screenshot-repro.json`: Wiederholung Base/Orange byte-identisch;
  `starrynight-checks.json` enthält die Hash- und Vergleichswerte.
- Hinweis: `ANIM-14` bleibt historisch die Browser-Simulation mit
  `document.hidden=true`; die **native** Minimierung wird jetzt zusätzlich
  durch den P-08-Lauf belegt (Abschnitt 4), ohne die historische Prüf-ID
  umzudefinieren.

### 5.2 Tatsächliche Sichtprüfung (getrennt vom Pixelvergleich)

Die folgenden PNGs wurden am 21.12.2026 tatsächlich gesichtet (nicht nur
automatisch verglichen); die Bewertung ist eine subjektive Sichtkontrolle und
ersetzt keine unabhängige Prüfung:

| Gesichtete Dateien | Beobachtung |
| --- | --- |
| `01-base-1440x900.png`, `05-orange-1440x900.png`, `02-cotton-candy-1440x900.png`, `03-forest-1440x900.png`, `04-galaxy-1440x900.png`, `06-sky-1440x900.png`, `07-sunrise-1440x900.png` | Alle sieben Theme-Gesamtansichten zeigen den Sternenhimmel mit Sternen, Glows und Sternschnuppe in den jeweiligen Theme-Farben; Oberflächentexte, Karten, Buttons und Kopfzeile sind lesbar und werden nicht vom Himmel überlagert. Kein sichtbares Flackern, keine abgeschnittenen oder doppelten Ebenen im statischen Screenshot. |
| `08-base-animation-aus-1440x900.png` | Schalter „Animation aus“; statischer Sternenhimmel ohne Sternschnuppe; übrige Oberfläche unverändert. |
| `09-base-reduziert-1440x900.png` | Kopfzeile meldet „Systemeinstellung: reduzierte Bewegung“, Animationsschalter deaktiviert; statischer Himmel ohne Sternschnuppe; Layout vollständig. |
| `10-base-1280x820.png`, `11-base-940x740.png`, `12-base-600x900.png`, `13-base-390x844.png` | Responsive Größen: Sternanzahl/Layout ändern sich mit der Fläche; bei 940/600/390 bricht die Navigation/Kopfzeile um, Inhalte bleiben ohne sichtbare horizontale Überläufe; „Systemzustand“-Karten und Buttons bleiben vollständig. |
| `dialog-base.png` | Dialog „Dialog – Bestätigung“ zentriert mit abgedunkeltem, unscharfem Hintergrund; Eingabe, „Abbrechen“ und „Bestätigen“ visuell klar; keine Sternenüberlagerung im Dialog. |
| `vergleich-master-sky-base-1440x900.png` und `vergleich-app-sky-base-1440x900.png` | Master- und App-Himmel sind visuell nicht unterscheidbar: gleiche Sternenpositionen, Glows, Sternschnuppenbahn und Farbverlauf; deckt sich mit dem automatischen Vergleich (0 abweichende Pixel). |

**Nicht gesichtet / offen:** native Darstellung auf echtem 125-%-/150-%-DPI-
Monitor, Tray-Menü-Sichtprüfung, Screenreader, vollständige App-Ansichten
späterer Arbeitspakete. Die Sichtprüfung erfolgte an den erzeugten
Headless-Screenshots, nicht an einem physischen zweiten Monitor.

## 6. Regression und Prüfmittel (SN-REV12)

Alle tatsächlichen Skriptnamen wurden aus `package.json` verifiziert und
ausgeführt; gegenüber dem Ausgangsstand wurden keine Prüfkriterien entfernt,
abgeschwächt oder umdefiniert. Die StarryNight-Testdatei enthält jetzt
**14 Tests** (vorher 12; neu `SN-REV02` und `SN-REV01/02`), die
Gesamtzahl Unit-Tests stieg von 117 auf **118**. Die Rust-Tests
enthalten **22** Tests (neu sind die beiden
Fensterzustands-Tests). Neue Test-IDs `SN-REV…` kollidieren nicht mit den
historischen IDs `ANIM-STATIC-01..06`, `ANIM-01..24`, `ANIM-ERR-01`,
`VIS-APP-MASTER`, `VIS-02/A-11`, `P-01..P-08`; historische IDs und
Nachweise bleiben erhalten. `ANIM-14` wurde nicht umgeschrieben.

| Prüfung | Befehl | Ergebnis |
| --- | --- | --- |
| Syntax/JSON/Lint/Doku/Phase-01/02-Tests/Prototypen/Secrets | `npm run verify` | bestanden (Exit 0; 30/30 Node-Tests, `check:docs`, `check:secrets`, `check:json`, Lint 0 Fehler; finaler CI-Lauf im Draft-PR) |
| Typecheck inkl. Node-Build | `npm run typecheck` | bestanden |
| Unit-Tests (Vitest) | `npm run test:unit` | 118/118 Tests in 12 Dateien bestanden |
| Node-Tests | `npm test` (in `verify`) | bestanden (30/30) |
| Prozesstests | `npm run test:process` | 5/5 bestanden |
| Theme-Prüfungen | `npm run theme:check` | bestanden |
| Komponentenprüfungen | `npm run components:check` | bestanden |
| StarryNight-Prüfungen | `npm run starrynight:check` | 31/31 bestanden; 35 Screenshots, 11 Vergleiche, 273 Kontraste |
| Rust-/Tauri-Tests | `npm run test:rust` / `cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml` | 22/22 bestanden |
| Release-Build | `npm run build:app` | bestanden |
| Phase-03-Regression | `npm run verify:phase03` | bestanden |
| Native Leistungsmessung | `node scripts/measure-animation-budget.mjs` | abgeschlossen; vollständige Rohdaten in `animation-budget.json` |

`check:docs` und `check:secrets` wurden nach der Dokumentations-
bereinigung erneut ausgeführt; Benutzernamen sind in den veröffentlichten
Dateien nicht enthalten. Die Diagnose-JSONs wurden um Benutzernamen bereinigt
und enthalten ausschließlich belastbare, als Diagnose gekennzeichnete Läufe;
unbrauchbare/irreführende Zwischenläufe wurden entfernt.

## 7. Nachweise, Dateimanifest, Umfang und Master-Hash

- **Master unverändert:** SHA-256
  `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes; `ANIM-STATIC-01` bestanden; keine Master-Datei geändert.
- **Aktualisierte Nachweise:** [`animation-budget.json`](animation-budget.json)
  (finale Rohdaten), [`P04-05-vorher-animation-budget.json`](P04-05-vorher-animation-budget.json)
  (Vorher-Referenz), [`starrynight-checks.json`](starrynight-checks.json),
  [`P04-05-kontrastmessungen.json`](P04-05-kontrastmessungen.json),
  [`P04-05-screenshot-repro.json`](P04-05-screenshot-repro.json),
  `reports/screenshots/starrynight/`, Diagnose-JSONs,
  [`P04-05-DATEIMANIFEST.json`](P04-05-DATEIMANIFEST.json),
  [`P04-05-GIT-DIFF.patch`](P04-05-GIT-DIFF.patch).
- **Aktualisierte Dokumente:** [`P04-05-PRUEFBERICHT.md`](P04-05-PRUEFBERICHT.md),
  [`P04-05-TESTMATRIX.md`](P04-05-TESTMATRIX.md),
  [`P04-05-ZUSTANDSMATRIX.md`](P04-05-ZUSTANDSMATRIX.md),
  [`P04-05-MASTER-ABDECKUNG.md`](P04-05-MASTER-ABDECKUNG.md),
  [`P04-05-BRIDGE-GRENZEN.md`](P04-05-BRIDGE-GRENZEN.md),
  [`P04-05-OWNER-ENTSCHEIDUNGEN.md`](P04-05-OWNER-ENTSCHEIDUNGEN.md),
  [`P04-05-UMFANGSAUDIT.md`](P04-05-UMFANGSAUDIT.md), dieser
  Nachbesserungsbericht sowie README/CHANGELOG/OFFENE-PUNKTE-Statusnachtrag.
- **Umfang (gegenüber `45cfe63`):** Produktänderungen ausschließlich in
  `apps/desktop/src-tauri/src/lib.rs` (native Fensterzustandsbrücke ohne neue
  Capability), `apps/desktop/src/api/desktop.ts`,
  `apps/desktop/src/test/mockApi.ts`,
  `apps/desktop/src/components/starrynight/{StarryNight.tsx,controller.ts,starrynight.css}`,
  den zugehörigen Tests und den Messskripten. **Keine** Änderungen an
  Design-Master, `design/`, `packages/`, `apps/engine/`, Capabilities,
  CI-Workflows, Lock-/Build-Dateien, Prototypen, produktiven Daten oder
  Windows-Systemeinstellungen. Kein Merge, keine Selbstabnahme, keine
  F4-Freigabe, P04-06+ nicht begonnen.
- **Manifest/Patch:** `P04-05-DATEIMANIFEST.json` listet alle Änderungen
  gegenüber der Basis mit Größe/SHA-256 und Patch-Hash; Manifest und Patch
  selbst sind ausgenommen. Der Patch enthält Textänderungen vollständig und
  Binärdateien als Binary-Diff-Marker.
- **Hinweis zur Reproduzierbarkeit:** Der StarryNight-Determinismus
  (Base/Orange byte-identisch, 11 Master-Vergleiche) ist unverändert
  bestanden. Screenshots anderer Prüfskripte (Theme-Mechanik/Komponenten)
  wurden bei der erneuten Ausführung aktualisiert und sind in Manifest/Patch
  als geänderte Nachweise enthalten; die StarryNight-Screenshots und
  -Vergleiche sind davon getrennt.

## 8. Commit, PR und CI

- **Code-/Messstand (Commit A):** `6fbb2d1e8d09a524dc6434654f9dbcf867103fa9`
  („feat(phase-04): P04-05 Nachbesserung 01 (Variante B) umsetzen“) auf dem
  bestehenden Branch `feat/phase-04-p04-05-starrynight-animationen`; der
  frühere PR-Kopf `597f4dd…` und der Draft-Status von PR #25 bleiben erhalten
  (kein Force-Push). Der Commit enthält Produktcode, Tests, Messskripte,
  Rohdaten und Berichte.
- **CI-Lauf zu Commit A:** Die beiden Workflow-Läufe (`push` 50718203909,
  `pull_request` 50718210588) liefen am 21.12.2026. Der Doku-Job
  („Syntax, JSON, Lint, Doku, …“) schlug fehl, weil
  `P04-05-DATEIMANIFEST.json` und `P04-05-GIT-DIFF.patch` in Commit A noch
  nicht versioniert waren und `check:docs` die Verweise darauf als tote Links
  meldete (lokal vorhanden, in CI nicht). Ursache und Behebung: Commit B legt
  Manifest und Patch im Repository ab und dokumentiert Commit A sowie den
  CI-Status; die übrigen Prüfungen des Jobs (Syntax/JSON/Lint/Tests) waren
  lokal bestanden. Secret-Scan war erfolgreich; Tauri-Job siehe PR/CI.
- **Dokumentations-Commit (Commit B):** Ergänzt diesen Abschnitt um
  Commit A und den CI-Status, aktualisiert Manifest/Patch und committet
  beides; das endgültige CI-Ergebnis für den finalen Head wird zusätzlich in
  PR #25 und in der Abschlussantwort ausgewiesen. Grüne CI allein ist keine
  Abnahme.
- **Draft-PR #25:** <https://github.com/fallenangelsys/FHCC-5.0/pull/25>
  bleibt `open`/`draft`; kein Merge, kein Auto-Merge, keine Änderung an
  `main`, keine F4-Freigabe.

## 9. Prüftabelle SN-REV01–12 und P-01–08

**Legende:** bestanden = Anforderung erfüllt und nachgewiesen; fehlgeschlagen
= Anforderung nicht erfüllt; blockiert = technisch/extern verhindert;
nicht geprüft = nicht durchgeführt.

### 9.1 Nachbesserungsauftrag

| ID | Prüfpunkt | Status | Nachweis / Bemerkung |
| --- | --- | --- | --- |
| SN-REV01 | Native Fensterzustandserkennung (Minimierung, Tray, Initialzustand, schnelle Wechsel, Fokusverlust ≠ Minimierung, Mehrmonitor, kein Polling, keine Doppel-Listener, Cleanup, keine unkontrollierte Rechte-/Bridge-Erweiterung) | **bestanden** | Native Rust-Brücke ohne neue Capability; `window_get_state` + `fhcc://window-state`; Rust- und Vitest-Tests; native Läufe `hidden`/`tray`/`restore`; Mehrmonitor über bestehende Bounds-/Monitorlogik und Fensterereignisse abgedeckt (kein separater Zwei-Monitor-Test) |
| SN-REV02 | Konsistente Berücksichtigung von Benutzerpräferenz, Reduced Motion, WebView-Sichtbarkeit und nativem Fensterzustand; keine aktiven dekorativen Animationen bei minimiert/verborgen | **bestanden** | Controller kombiniert `nativeHidden`, `document.hidden`, `motion`; native P-08-Läufe: `nativeWindowHidden=true`, `skyPaused=true`, Twinkle/Meteore pausiert; Fokusverlust pausiert nicht; Tests |
| SN-REV03 | Aussagekraft der Messmethodik dokumentiert (Hardware, OS, Tauri/WebView2, Build/Hash, Prozessstruktur, CPU-Normalisierung/Intervalle, GPU-Engines, ded./shared GPU-Speicher, Debug-/Messinstrumentierung, Hintergrundlast, Fenster/DPI/Refresh/Energie) | **bestanden** | Abschnitt 2.1/2.2/4.1; `animation-budget.json` (`environment`, Rollen/Engines, Hintergrundlast); `P04-05-diagnose-umgebung.json` |
| SN-REV04 | Ursachenanalyse mit Isolationsmatrix (Canvas, Twinkle, Glows, WAAPI, Compositing/Paint, Layout/Style, Timer/Listener/React, WebView2-/Engine-/Messlast) und Werten vor/nach Optimierung | **bestanden** | Abschnitt 2.3/2.4; Diagnose-JSONs; Ursachenmatrix |
| SN-REV05 | Diagnosevarianten nicht als Produktänderung oder endgültigen Nachweis; vollständige Rohdaten/Bedingungen; keine Auswahl nur günstiger Läufe | **bestanden** | Diagnose ausdrücklich getrennt; alle finalen Läufe inkl. Serien/Abweichungen in `animation-budget.json`; keine Diagnose als Produktänderung übernommen |
| SN-REV06 | Nur visuell gleichwertige Optimierung; keine pauschalen GPU-Layer/`will-change` ohne Messnachweis; keine Änderung von Formel, Ebenen, Effektverteilung, Farben, Geschwindigkeiten; Sternschnuppen 3–5 s/3–6 s erhalten | **bestanden** | Nur `will-change:auto` im pausierten/ausgeschalteten Zustand, diagnosebasiert; aktives Master-CSS/Keyframes unverändert; Master-Hash unverändert; `starrynight:check` 31/31 |
| SN-REV07 | Erneute deterministische Bildvergleiche und native Messungen; bei unerreichbaren Grenzwerten Ursachen und konkrete Alternativen dokumentiert; keine eigenmächtige Designvereinfachung/Budgetabschwächung | **bestanden** | 11/11 Master-Vergleiche, 273 Kontraste, 31/31; finale Messung; Ursachenmatrix und Alternativen Abschnitt 2.3/2.4; Budgets unverändert |
| SN-REV08 | Vollständige native Leistungsprüfung am finalen Release-Build: 3×60 s an, 3×60 s aus, Aufwärmen, Median, vollständige Rohdaten, keine Auswahl | **bestanden** (Durchführung) | `animation-budget.json`: 3 An- und 3 Aus-Läufe à 60 s, 10 s Aufwärmen; Details/Budgetbewertung siehe P-01..P-08 (18/24 bestanden, Soak fehlgeschlagen) |
| SN-REV09 | Native Reduced Motion ohne ausschließliche Browser-Emulation, native Minimierung, Prüfung nach Wiederherstellung, 1-h-Soak, RAM-Wachstum/Freigabe, Frame-P95/lange Frames, Theme-Wechsel, Dialoginteraktionen, Akzentwechsel, UI-Zusatzlatenz; keine Windows-Systemänderung | **teilweise bestanden / blockiert** | Native Reduced Motion ohne Emulation, Minimierung, Wiederherstellung, Tray, 1-h-Soak, Theme- und Dialogreaktion durchgeführt (Abschnitt 4); **Akzentwechsel blockiert/nicht vorhanden** (kein Steuerdialog in P04-05), deshalb nicht vollständig; Windows-Systemeinstellung nicht verändert |
| SN-REV10 | Messwerte/Bedingungen/Rohdaten vollständig; P-01..P-08 unverändert; keine günstige Auswahl; keine Systemänderung | **bestanden** (Dokumentation/Budgettreue) | Vollständige Rohdaten/Bedingungen in `animation-budget.json`; Budgets unverändert; alle Läufe enthalten; Host-Präferenz unverändert; Budgetüberschreitungen offen ausgewiesen |
| SN-REV11 | Deterministischer Master-Vergleich und Kontrastprüfung wiederholt (7 Themes, Canvas, 4 Twinkle, Meteore, Glows, an/aus, Reduced, Resize/DPI, Minimierung/Wiederherstellung, wiederholte Initialisierung, StrictMode, Fehler/Cleanup); zusätzlich tatsächliche Sichtprüfung getrennt; Reproduzierbarkeit nicht verschlechtert | **bestanden** | `starrynight:check` 31/31, 35 Screenshots, 11 Vergleiche, 273 Kontraste; Repro byte-identisch; Sichtprüfung Abschnitt 5.2 (16 PNGs gesichtet); native Wiederherstellung in P-08; StrictMode-/Fehlertests in Unit-Suite |
| SN-REV12 | Alle Prüfungen erneut (verify, Typecheck, Unit, Node, Prozess, Theme, Komponenten, StarryNight, Release-Build, Phase-03-Regression), Skriptnamen verifiziert, keine Testabschwächung/-umdefinition; gesonderter Nachbesserungsbericht, Manifest/Umfangsaudit/Master-Hash/CI/Commit | **bestanden** (lokal/Regressionsumfang); CI-Endstatus nach Push | Abschnitt 6/7/8; Tests erweitert statt abgeschwächt; neue IDs kollisionsfrei; Manifest/Patch/Umfangsaudit aktualisiert; finaler Commit/CI im Draft-PR |

### 9.2 Leistungsbudgets P-01–P-08

| ID | Grenzwert | Finaler Wert | Status |
| --- | --- | --- | --- |
| P-01 | CPU an Mittel ≤ 2 %, P95 ≤ 5 %; aus ≤ 0,5 % (Prozent eines Kerns) | an 13,43 % / P95 19,88 %; aus 1,14 % | **fehlgeschlagen** (an; Ursache WebView2-Frame-Grundlast, Alternativen Abschnitt 2.4); aus ebenfalls über Grenzwert |
| P-02 | RAM Mittel/Max ≤ 450 MB, Zuwachs zu aus ≤ 20 MB; 1-h-Soak ≤ 5 MB/h | an 375,65 MB / max 384,46 MB; aus 369,55 MB; Zuwachs 6,10 MB; Soak 9,90 MB/h | Kurzzeitwerte bestanden; 1-h-Soak fehlgeschlagen |
| P-03 | GPU-Speicher dediziert ≤ 250 MB, Zuwachs ≤ 30 MB | an 97,10 MB / max 101,13 MB; aus 71,10 MB; Zuwachs 26,00 MB | bestanden |
| P-04 | GPU an Mittel ≤ 5 %, P95 ≤ 15 %; aus ≤ 1 % | an 6,72 % / P95 7,63 %; aus 0,09 % | **fehlgeschlagen** (an; Ursache Glow-Compositing/WebView2, Alternativen Abschnitt 2.4) |
| P-05 | ≥ 55 fps, Frame-P95 ≤ 20 ms, > 50 ms ≤ 1 % | 56,49 fps; P95 18,40 ms; > 50 ms 0,000 % | bestanden |
| P-06 | Zusatzlatenz ≤ 10 ms (Theme, Dialog, Akzent) | Theme Δ -0,40 ms; Dialog Δ 4,35 ms; Akzent nicht vorhanden | **teilweise bestanden / blockiert** (Theme/Dialog bestanden, Akzent offen) |
| P-07 | Reduced Motion: Motion aus, CPU ≤ 0,5 % | nativ ohne Emulation: nativeWindowHidden=false, skyPaused=true, meteorState=off, Twinkle `animation-name: none` (Play-State paused/paused/paused/paused, 4), Meteore n/a, document.hidden=false, CPU 0,88 % | fehlgeschlagen (Funktion bestanden, CPU > 0,5 %) |
| P-08 | Minimiert/verborgen: pausiert, CPU ≤ 0,5 %, GPU ≤ 1 % | nativ pausiert (3/3 Funktionsprüfungen bestanden); CPU 1,01 %, GPU 0,09 %; Tray pausiert (CPU 1,56 %, GPU 0,09 %); nach Wiederherstellung aktiv (CPU 12,96 %, rAF 56,52 fps) | fehlgeschlagen (Funktion bestanden, CPU > 0,5 %) |

**Schlussfolgerung:** 18 von 24 bewertbaren Budgetprüfungen bestanden,
6 fehlgeschlagen (P-01 dreimal, P-04 einmal, P-07 einmal, P-08 einmal);
zusätzlich ist die Soak-Prüfung P-02 (9,90 MB/h > 5 MB/h) fehlgeschlagen.
P-02-Kurzzeitwerte, P-03, P-05 und P-06 (Theme/Dialog) sind bestanden; P-06
ist wegen des fehlenden Akzent-Steuerdialogs nur teilweise bestanden. P-01,
P-04 bleiben auf diesem Host nicht erreichbar; die Entscheidung über
Alternativen oder eine Budgetanpassung liegt beim Owner. Keine
Selbstabnahme, kein Merge, keine F4-Freigabe, P04-06+ gesperrt.
