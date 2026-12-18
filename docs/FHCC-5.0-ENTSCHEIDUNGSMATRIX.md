# FHCC 5.0 – Entscheidungsmatrix

Stand: 18.12.2026 · Phase 02 · **Die endgültige Technologieentscheidung trifft
ausschließlich der Owner.** Diese Matrix bewertet die drei Kandidaten
nachvollziehbar und spricht eine begründete Empfehlung aus.

- Messgrundlage: [reports/benchmarks.json](../reports/benchmarks.json),
  [reports/benchmarks.csv](../reports/benchmarks.csv),
  [reports/build-times.json](../reports/build-times.json)
- Vergleich und Quellen:
  [TECHNOLOGIEVERGLEICH](FHCC-5.0-TECHNOLOGIEVERGLEICH.md),
  [PROJECT-PHOENIX](../research/PROJECT-PHOENIX.md),
  [SOURCES](../research/SOURCES.md)

## 1. Methodik

- **21 Kriterien** aus der Owner-Vorgabe (§21). Jedes Kriterium hat ein
  **Gewicht** (Summe **100**), das die Bedeutung für die Ziele von FHCC 5.0
  ausdrückt (ressourcenschonend, schnell, sicher, langfristig wartbar, 33
  Module, komplexe Editoren, Embed-/Website-Studio, Windows-Integration).
- **Bewertung 1–5** je Kandidat (5 = am besten geeignet). Die Bewertung stützt
  sich auf eigene Messungen, die Prototypen und direkt geprüfte Quellen.
  Unbekanntes wird als **unbekannt** gekennzeichnet und nicht mit einer
  erfundenen Punktzahl versehen; die Bewertung nennt dann die Unsicherheit.
- **Punkte** = Bewertung × Gewicht / 5. Maximal 100 Punkte.
- Die Gewichtung ist eine Setzung des Berichts, keine Owner-Vorgabe; sie ist
  unten begründet und in Abschnitt 4 auf Sensitivität geprüft.

### Gewichtungsbegründung (Kurzform)

| Schwerpunkt | Kriterien | Summe |
| --- | --- | --- |
| Leistung und Ressourcen | K01 (12), K02 (5), K03 (8), K05 (4) | 29 |
| Sicherheit und Betrieb | K06 (6), K07 (7), K17 (5), K21 (5) | 23 |
| Produktfähigkeit | K04 (4), K08 (5), K12–K16 (4+4+4+4+3), K19 (2), K20 (2) | 32 |
| Entwicklung und Wartung | K09 (5), K10 (4), K11 (3), K18 (4) | 16 |

Die Altarchitektur ist laut Owner „nicht verbindliche UI- oder
Desktop-Architektur“; deshalb ist die Code-Kompatibilität (K11) niedrig
gewichtet. Ressourcen (K01) und Sicherheit (K07) sind hoch gewichtet, weil die
App im 24/7-Betrieb läuft und langfristig ohne Altlasten wartbar sein soll.

## 2. Bewertungstabelle

| ID | Kriterium | Gewicht | Electron | Tauri 2 | GPUI | Begründung (Messung / Quelle) |
| --- | --- | --- | --- | --- | --- | --- |
| K01 | Ressourcenverbrauch | 12 | 2 | 3 | 5 | Leerlauf WS: Electron 336,5 MB, Tauri 390,7 MB (7 Prozesse), GPUI 54,2 MB (1 Prozess). Last WS: 660,4 / 502,9 / 59,4 MB. CPU mit Animation: 31,7 / 34,6 / 1,9 %. GPU-Speicher: 80,9 / 172,9 / 33,1 MB. Quelle: benchmarks.json. |
| K02 | Startgeschwindigkeit | 5 | 4 | 2 | 5 | Warm Wanduhr Median: 299,7 / 642,1 / 219,6 ms; kalt: 579,1 / 648,8 / 232,4 ms (je n=10). Quelle: benchmarks.json. |
| K03 | Bedienungsgeschwindigkeit | 8 | 4 | 5 | 2 | Modulwechsel Median: 35,5 / 35,3 / 72,5 ms; Tabelle: 142,8 / 35,5 / 72,8 ms; GPUI 36,3 fps (P95-Frame 80,9 ms). Electron/Tauri an der 60-Hz-Grenze. Quelle: benchmarks.json. |
| K04 | Darstellungsqualität | 4 | 4 | 4 | 3 | Screenshots aller drei Prototypen scharf und konsistent; GPUI ohne Bild-/Emoji-Darstellung im Prototyp. Quelle: reports/screenshots. |
| K05 | Animationen | 4 | 4 | 4 | 2 | Sternenhimmel 5 s: 56,5 / 56,7 / 36,3 fps; Frame-P95 18,2 / 18,2 / 80,9 ms. Quelle: benchmarks.json. |
| K06 | Stabilität | 6 | 4 | 4 | 3 | Soak (200/100/100) 0 Fehler bei allen; keine Abstürze. Electron/Tauri ausgereift; GPUI Pre-1.0, 36 fps, Fokusfalle fehlt. Quellen: benchmarks.json, Prototyp-READMEs. |
| K07 | Sicherheit | 7 | 3 | 4 | 4 | Electron: Chromium+Node im Paket, 4 Prozesse, im Bestand CSP deaktiviert (TD-14). Tauri: Capability-Modell, kleiner Rust-Host, WebView2-Sandbox. GPUI: kleinste Angriffsfläche, aber kein dokumentiertes Sicherheitsmodell gefunden (unbekannt). Quellen: TD-14, Tauri-Docs, GPUI-Docs. |
| K08 | Barrierefreiheit | 5 | 4 | 3 | 2 | Electron: Chromium/ARIA, Fokusfalle im Prototyp. Tauri: WebView2/ARIA, aber Tauri-Issue #207 (a11y) offen. GPUI: AccessKit vorhanden, im Prototyp keine Rollen/Namen, keine Fokusfalle, Screenreader ungetestet. Quellen: Prototyp-READMEs, SOURCES G5/T6. |
| K09 | Wartbarkeit | 5 | 4 | 4 | 2 | Electron: riesiges Ökosystem, JS/TS, aber Chromium-Updates und Altlasten. Tauri: Rust + Web-UI, zwei Sprachen, klare Grenzen. GPUI: Pre-1.0, Breaking Changes, keine MSRV, alle Komponenten selbst. Quellen: SOURCES G1/G2, Prototypen. |
| K10 | Entwicklungsaufwand | 4 | 5 | 3 | 1 | Electron: Bestandscode und IPC direkt weiterverwendbar. Tauri: Web-UI übertragbar, IPC/Preload müssen ersetzt werden. GPUI: gesamte UI neu, Webview/Installer/Tray/A11y fehlen. Quelle: Bestandsanalyse (52 Preload-Kanäle, 57 IPC-Handler), Prototypen. |
| K11 | Bestehende Code-Kompatibilität | 3 | 5 | 2 | 1 | Electron ist die Bestandstechnologie (Electron 43.8.1 → 45.8.2). Tauri kann HTML/CSS/JS des Renderers teilweise nutzen, nicht die Electron-IPC. GPUI nutzt nichts davon. Quelle: ARCHITEKTUR-IST. |
| K12 | Eignung für 33 Module | 4 | 5 | 4 | 3 | Electron: 33 Module laufen bereits. Tauri: Modulkatalog mit 33 Einträgen, Tabelle 35 ms. GPUI: 33 Einträge funktionieren, jedes Modul braucht eigene native UI. Quelle: Prototypen, FUNKTIONSMATRIX. |
| K13 | Eignung für komplexe Editoren | 4 | 5 | 4 | 2 | Electron/Tauri: DOM-Formulare, contenteditable, Rich-Text möglich. GPUI: einzeilige Textfelder, kein Rich-Text, IME nicht praktisch geprüft. Quelle: Prototyp-READMEs. |
| K14 | Eignung für Embed Studio | 4 | 5 | 4 | 1 | Electron: Chromium rendert Embeds. Tauri: WebView2 rendert Embeds (getrennte, gehärtete Webview nötig). GPUI: kein Webview; nur Zusatzcrate `gpui-webview` (GPL-3.0-or-later, jung) oder `native_view` (nur macOS). Quellen: SOURCES G3/G4, Prototyp. |
| K15 | Eignung für Website Studio | 4 | 5 | 4 | 1 | Wie K14: echte Web-Vorschau nur mit eingebettetem Browser; GPUI ohne Webview nicht möglich. Quelle: Prototyp-READMEs. |
| K16 | Windows-Integration | 3 | 4 | 4 | 2 | Electron/Tauri: Fenster, Tray, Dialoge, Snap, Multi-Monitor über ausgereifte APIs (im Prototyp nicht alle geprüft). GPUI: nur Fenstersteuerung; Tray, Dateidialoge, Multi-Monitor, Snap nicht umgesetzt/geprüft. Quellen: Prototypen. |
| K17 | Abhängigkeiten | 5 | 2 | 3 | 4 | Electron bündelt Chromium+Node (~375 MB entpackt). Tauri hängt an System-WebView2 (159.0.4402.55 vorhanden) + Rust-Crates. GPUI: wenige Crates, DirectX 11, aber Rust-Stable ≥ 1.100 nötig. Quellen: benchmarks.json, build-times.json, SOURCES. |
| K18 | Framework-Reife | 4 | 5 | 4 | 1 | Electron 45.8.2 (seit 2013). Tauri 2.13.1 (v2 stabil). GPUI 0.3.0 (09.12.2026, Pre-1.0, Breaking Changes). Quellen: SOURCES G1/G2/T5. |
| K19 | Installer | 2 | 5 | 5 | 1 | Electron: NSIS 121,5 MB. Tauri: NSIS 1,21 MB. GPUI: kein Installer/Bundler. Quelle: benchmarks.json, build-times.json. |
| K20 | Updates | 2 | 4 | 4 | 1 | Electron: electron-updater-Ökosystem, Bestand hat Update-Pfad. Tauri: offizielles Updater-Plugin (im Prototyp nicht umgesetzt). GPUI: kein Updater. Quellen: ARCHITEKTUR-IST, Tauri-Docs, Prototyp. |
| K21 | Langfristiger Betrieb | 5 | 3 | 4 | 2 | Electron: hoher RAM/CPU, Chromium-Angriffsfläche, Altlasten. Tauri: klein, WebView2 wird von Microsoft gepflegt, Capability-Sicherheit. GPUI: jung, API-Churn, Toolchain-Zwang, aber aktive Entwicklung (Zed, Discord Phoenix). Quellen: benchmarks.json, SOURCES D1/G1. |

## 3. Ergebnis

| Kandidat | Gewichtete Punkte (max. 100) | Rang |
| --- | --- | --- |
| A: Electron | **76,6** | 1 |
| B: Tauri 2 | **73,6** | 2 |
| C: Rust + GPUI | **53,2** | 3 |

Berechnung: Summe(Bewertung × Gewicht / 5) über alle 21 Kriterien.
Electron gewinnt knapp (3,0 Punkte Vorsprung) durch Code-Kompatibilität,
Entwicklungsaufwand, Editoren/Webvorschauen, Barrierefreiheit, Reife und
Warmstart. Tauri liegt bei Sicherheit, Abhängigkeiten, Paketgröße,
Tabellenleistung und langfristigem Betrieb vorn. GPUI gewinnt nur bei
Ressourcen und Startzeit deutlich, verliert aber bei Funktionalität
(Webvorschau, Editoren, Barrierefreiheit, Installer, Reife) klar.

## 4. Sensitivitätsanalyse

Die Gewichtung ist eine Setzung; deshalb wurden drei Alternativen gerechnet:

| Szenario | Änderung | Electron | Tauri 2 | GPUI |
| --- | --- | --- | --- | --- |
| Basis | siehe Tabelle | 76,6 | 73,6 | 53,2 |
| S1 „Ressourcen stärker“ | K01 12→16; K11 3→2, K10 4→3, K02 5→4, K09 5→4 | 74,6 | 73,8 | 55,4 |
| S2 „Langfrist/Sicherheit stärker“ | K21 5→8, K07 7→8, K17 5→6; K11 3→2, K10 4→3, K02 5→4, K18 4→3, K01 12→11 | 75,2 | 74,6 | 53,4 |
| S3 „Strategische Ziele“ | K01 12→16, K07 7→9, K17 5→6, K21 5→7; K11 3→1, K10 4→2, K02 5→3, K18 4→3, K09 5→4, K03 8→7 | 72,8 | **74,4** | 56,6 |

Ergebnis: Electron und Tauri liegen in allen Szenarien dicht beieinander
(0,6–3,0 Punkte). Tauri übernimmt nur in S3 die Führung, wenn Kompatibilität
und Aufwand fast ungewichtet und Ressourcen, Sicherheit, Abhängigkeiten und
langfristiger Betrieb deutlich stärker gewichtet werden. GPUI bleibt in allen
Szenarien deutlich zurück.

## 5. Unbekannte und Unsicherheiten

| Punkt | Status | Auswirkung auf die Bewertung |
| --- | --- | --- |
| GPUI-Sicherheitsmodell | unbekannt (keine projektspezifische Doku gefunden) | K07 mit 4 bewertet wegen kleiner Angriffsfläche; Unsicherheit ±1 |
| GPUI native Bildrate auf echter GPU | unbekannt (nur virtuelles Display, 36 fps) | K03/K05 könnten auf nativer Hardware besser sein; Funktionslücken bleiben |
| Tauri Barrierefreiheit in WebView2 | teilweise bekannt (ARIA im Webinhalt, Tauri-Issue #207 offen) | K08 mit 3 bewertet; Unsicherheit ±1 |
| Electron-Leerlauf-CPU mit Animation | gemessen 31,7 % auf diesem System; Optimierung möglich | K01 mit 2 bewertet; mit optimierter Animation besser |
| Aufwand für 33 Modul-Neustarts | nicht gemessen (Phase 03) | K10 ist eine Einschätzung aus dem Prototyp-Umfang |
| Signatur/Update-Betrieb | nicht geprüft | K19/K20 nur Framework-Eignung, keine Betriebsprüfung |
| Discord-Phoenix-Zahlen | nicht offiziell veröffentlicht | nicht in die Bewertung eingeflossen |

## 6. Empfehlung

**Empfehlung: Tauri 2 (Kandidat B) als Desktop-Technologie für FHCC 5.0, mit
Electron als Rückfalloption und GPUI nicht für Phase 03.**

Begründung:

1. **Funktionale Eignung:** Tauri kann als einziger Kandidat neben Electron
   Embed Studio und Website Studio mit echter Web-Vorschau, komplexe Formulare
   und Barrierefreiheit über WebView2/ARIA abbilden und dabei die bestehende
   Web-UI-Logik (HTML/CSS/JS, später React) weiterverwenden.
2. **Gemessene Leistung:** Tauri erreicht die schnellsten Interaktionen
   (35 ms, 56,7 fps) und die schnellste 500-Zeilen-Tabelle (35 ms), bei
   identischem Funktionsumfang.
3. **Langfristziele:** 1,21 MB Installer statt 121,5 MB, Capability-basierte
   Sicherheit, kein gebündeltes Chromium/Node, Rust-Kern für native Aufgaben –
   das entspricht dem Ziel „langfristig ohne technische Altlasten“.
4. **Grenzen offen benannt:** Tauri hat im Leerlauf mehr RAM (390,7 MB) und
   startet langsamer (642 ms) als Electron; die WebView2-Abhängigkeit bleibt.
   Diese Nachteile sind für eine 24/7-Admin-App vertretbar und teilweise
   optimierbar (z. B. Animationen drosseln, Startpfad verschlanken).
5. **Warum nicht die Matrix-Nummer 1?** Electron liegt in der gewichteten
   Summe mit 76,6 zu 73,6 knapp vorn, weil Kompatibilität, Aufwand und Reife
   kurzfristig stark wirken. Der Vorsprung ist klein und verschwindet, sobald
   die vom Owner genannten langfristigen Ziele stärker gewichtet werden
   (Szenario S3: Tauri 74,4 vor Electron 72,8). Electron bleibt die richtige
   Wahl, wenn **Risikominimierung und schnellste Umsetzung** oberste Priorität
   haben; dann bleibt allerdings das Ressourcen-/Altlastenprofil von Electron.
6. **Warum nicht GPUI?** GPUI ist bei Ressourcen und Startzeit überlegen, kann
   aber die Kernanforderungen (Embed-/Website-Vorschau, komplexe Editoren,
   Barrierefreiheit, Installer, Reife) in Phase 03 nicht erfüllen. Eine
   spätere Neubewertung ist sinnvoll, wenn GPUI 1.0 erreicht und eine
   WebView-Einbettung mit akzeptabler Lizenz verfügbar ist.

**Fallback:** Electron, falls der Owner das geringste Migrationsrisiko und die
kürzeste Zeit bis zur ersten lauffähigen Version priorisiert.

**Nächster Schritt:** Owner entscheidet O-01 (Technologie) und O-02 (Frontend,
falls Tauri/Electron). Erst danach beginnt Phase 03.

## 7. Offenlegung der vollständigen Berechnung

Formel je Kandidat und Kriterium: **Punkte = Bewertung (1–5) × Gewicht / 5**.
Gesamt = Summe der 21 Kriterienpunkte (maximal 100). Die Gewichte wurden vor
der Endberechnung festgelegt und danach **nicht** verändert. Es gab keine
nachträgliche Anpassung von Gewichten oder Bewertungen, damit eine Technologie
gewinnt; die Empfehlung in Abschnitt 6 ist eine getrennte, ausdrücklich
begründete Abwägung und ändert die Matrixwerte nicht.

| ID | Kriterium | Gewicht | Bew. E | Bew. T | Bew. G | Punkte E | Punkte T | Punkte G | Differenz E−T |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| K01 | Ressourcenverbrauch | 12 | 2 | 3 | 5 | 4,80 | 7,20 | 12,00 | −2,40 |
| K02 | Startgeschwindigkeit | 5 | 4 | 2 | 5 | 4,00 | 2,00 | 5,00 | +2,00 |
| K03 | Bedienungsgeschwindigkeit | 8 | 4 | 5 | 2 | 6,40 | 8,00 | 3,20 | −1,60 |
| K04 | Darstellungsqualität | 4 | 4 | 4 | 3 | 3,20 | 3,20 | 2,40 | 0,00 |
| K05 | Animationen | 4 | 4 | 4 | 2 | 3,20 | 3,20 | 1,60 | 0,00 |
| K06 | Stabilität | 6 | 4 | 4 | 3 | 4,80 | 4,80 | 3,60 | 0,00 |
| K07 | Sicherheit | 7 | 3 | 4 | 4 | 4,20 | 5,60 | 5,60 | −1,40 |
| K08 | Barrierefreiheit | 5 | 4 | 3 | 2 | 4,00 | 3,00 | 2,00 | +1,00 |
| K09 | Wartbarkeit | 5 | 4 | 4 | 2 | 4,00 | 4,00 | 2,00 | 0,00 |
| K10 | Entwicklungsaufwand | 4 | 5 | 3 | 1 | 4,00 | 2,40 | 0,80 | +1,60 |
| K11 | Code-Kompatibilität | 3 | 5 | 2 | 1 | 3,00 | 1,20 | 0,60 | +1,80 |
| K12 | Eignung für 33 Module | 4 | 5 | 4 | 3 | 4,00 | 3,20 | 2,40 | +0,80 |
| K13 | Komplexe Editoren | 4 | 5 | 4 | 2 | 4,00 | 3,20 | 1,60 | +0,80 |
| K14 | Embed Studio | 4 | 5 | 4 | 1 | 4,00 | 3,20 | 0,80 | +0,80 |
| K15 | Website Studio | 4 | 5 | 4 | 1 | 4,00 | 3,20 | 0,80 | +0,80 |
| K16 | Windows-Integration | 3 | 4 | 4 | 2 | 2,40 | 2,40 | 1,20 | 0,00 |
| K17 | Abhängigkeiten | 5 | 2 | 3 | 4 | 2,00 | 3,00 | 4,00 | −1,00 |
| K18 | Framework-Reife | 4 | 5 | 4 | 1 | 4,00 | 3,20 | 0,80 | +0,80 |
| K19 | Installer | 2 | 5 | 5 | 1 | 2,00 | 2,00 | 0,40 | 0,00 |
| K20 | Updates | 2 | 4 | 4 | 1 | 1,60 | 1,60 | 0,40 | 0,00 |
| K21 | Langfristiger Betrieb | 5 | 3 | 4 | 2 | 3,00 | 4,00 | 2,00 | −1,00 |
| **Summe** | | **100** | | | | **76,60** | **73,60** | **53,20** | **+3,00** |

Summenprobe der Gewichte: 12+5+8+4+4+6+7+5+5+4+3+4+4+4+4+3+5+4+2+2+5 = 100.
Summenprobe der Punkte: Electron 76,60; Tauri 73,60; GPUI 53,20;
Differenz Electron − Tauri = +3,00.

## 8. Warum Tauri 2 trotz 76,6 zu 73,6 empfohlen wird

Die Matrix und die Empfehlung sind zwei getrennte Schritte. Nachvollziehbar:

1. **Die Matrix misst Eignung über alle 21 Kriterien mit fester Gewichtung.**
   Electron gewinnt sie mit 76,6 zu 73,6 (Vorsprung 3,0 Punkte).
2. **Der Vorsprung kommt aus der Summe vieler kleiner Vorteile**, nicht aus
einem einzelnen starken Kriterium: Electron holt 10,4 Punkte Vorsprung
   (Start +2,0; Barrierefreiheit +1,0; Aufwand +1,6; Kompatibilität +1,8;
   33 Module, Editoren, Embed Studio, Website Studio und Framework-Reife je
   +0,8). Tauri holt 7,4 Punkte (Ressourcen −2,4; Bedienung −1,6; Sicherheit
   −1,4; Abhängigkeiten −1,0; langfristiger Betrieb −1,0). Sieben Kriterien
   sind gleichstand. Netto bleiben +3,0 für Electron.
3. **Die Empfehlung gewichtet die langfristigen Owner-Ziele stärker als die
   kurzfristige Umsetzungsnähe.** Der Owner hat die Altarchitektur ausdrücklich
   nicht als verbindlich gesetzt und nennt „schnell, ressourcenschonend,
   modular, langfristig ohne technische Altlasten“ als Ziele. Genau dort liegt
   Tauris Stärke: 1,21 MB statt 121,5 MB Installer, Capability-Sicherheit,
   kein gebündeltes Chromium/Node, WebView2-Vorschauen und Web-UI bleiben
   nutzbar. Die Matrixwerte werden dafür **nicht** geändert.
4. **Die Empfehlung ist keine Mehrheitsentscheidung der Matrix, sondern eine
   dokumentierte Abwägung.** Wer die Matrix Rangfolge strikt als Entscheidung
   liest, wählt Electron. Wer die langfristigen Ziele stärker gewichtet,
   wählt Tauri. Die Sensitivitätsanalyse zeigt beides: In S1 und S2 bleibt
   Electron knapp vorn (74,6 zu 73,8; 75,2 zu 74,6), in S3 (Ressourcen,
   Sicherheit, Abhängigkeiten und langfristiger Betrieb stärker; Kompatibilität
   und Aufwand fast ungewichtet) liegt Tauri mit 74,4 zu 72,8 vorn.
5. **Deshalb lautet die Empfehlung:** Tauri 2, wenn die langfristigen Ziele
   Vorrang haben; Electron als Rückfalloption, wenn minimales Risiko und
   kürzeste Umsetzung Vorrang haben. Beide Optionen sind vertretbar; die
   Entscheidung trifft der Owner.

**Grenze der Aussage:** Die Gewichte sind eine Setzung des Berichts. Andere
Gewichte verschieben das Ergebnis; deshalb sind alle Gewichte, Bewertungen,
Begründungen und die vollständige Rechnung offengelegt. Es wurde kein
Kriterium nachträglich verändert.
