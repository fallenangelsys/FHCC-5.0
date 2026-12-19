# FHCC 5.0 – Theme-Referenz: alle sieben StarryNight-Themes (AUD-04)

Stand: 19.12.2026 · Phase 04, Entwurfsphase · **keine Phase-04-Implementierung** · Quelle: unveränderter Design-Master (SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`), Nachweise in [`design-master-checks.json`](design-master-checks.json) und [`manifest.json`](../screenshots/design-master/manifest.json).

## 1. Zweck

AUD-04 verlangt Referenzaufnahmen für **Cotton Candy, Forest und Orange** sowie eine vollständige visuelle Dokumentation aller sieben originalen Themes (Base, Cotton Candy, Forest, Galaxy, Orange, Sky, Sunrise) einschließlich Kontrastwerten, Darstellungsunterschieden und Befunden. Die Aufnahmen 13–15 (Sunrise, Galaxy, Sky) und 23–25 (Cotton Candy, Forest, Orange) zeigen jeweils die Übersicht bei 1440 × 900 im deterministischen Testmodus (Seed 20261219, Animationen bei 1250 ms eingefroren).

## 2. Übersicht der sieben Themes

| Theme | Auswahlwert (`dataset.scheme`) | Referenzaufnahme | Panel/Fläche | Aktion | Seiten-Text (`page-ink`) | Stern (`star`) | Token-Kontrast min. | Gerenderter Text min. | Token-Endpunkt-Befund |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Base** | `Base` | [01-uebersicht-base-1440x900.png](../screenshots/design-master/01-uebersicht-base-1440x900.png) | `#152238` | `#85919e` | `#FFFFFF` | `#FFFFFF` | 4.81:1 (action-ink / action-hover) | 7.02:1 (Fußzeile) | keine (alle Endpunktpaare ≥ 4,5:1) |
| **Cotton Candy** | `Cotton-candy` | [23-uebersicht-cotton-candy-1440x900.png](../screenshots/design-master/23-uebersicht-cotton-candy-1440x900.png) | `#9F45B0` | `#ff9ac8` | `#000000` | `#FFFFFF` | 4.63:1 (panel-accent / panel) | 7.07:1 (Fußzeile) | keine (alle Endpunktpaare ≥ 4,5:1) |
| **Forest** | `Forest` | [24-uebersicht-forest-1440x900.png](../screenshots/design-master/24-uebersicht-forest-1440x900.png) | `#011502` | `#87a093` | `#FFFFFF` | `#FFFFFF` | 5.35:1 (footer-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position) | 5.42:1 (Fußzeile) | keine (alle Endpunktpaare ≥ 4,5:1) |
| **Galaxy** | `Galaxy` | [14-uebersicht-galaxy-1440x900.png](../screenshots/design-master/14-uebersicht-galaxy-1440x900.png) | `#9F45B0` | `#cf81de` | `#FFE4F2` | `#FFFFFF` | 4.21:1 (page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position) | 5.15:1 (Fußzeile) | page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: **4.21:1**; hero-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: **4.21:1** |
| **Orange** | `Orange` | [25-uebersicht-orange-1440x900.png](../screenshots/design-master/25-uebersicht-orange-1440x900.png) | `#C37728` | `#efb980` | `#FFFFFF` | `#FFE234` | 2.48:1 (page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position) | 8.16:1 (Fußzeile) | page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: **2.48:1**; hero-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: **2.48:1** |
| **Sky** | `Sky` | [15-uebersicht-sky-1440x900.png](../screenshots/design-master/15-uebersicht-sky-1440x900.png) | `#6B94F5` | `#99e0f8` | `#FFFFFF` | `#FFFFFF` | 1.79:1 (page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position) | 4.87:1 (Hero-Status) | page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: **1.79:1**; hero-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: **1.79:1** |
| **Sunrise** | `Sunrise` | [13-uebersicht-sunrise-1440x900.png](../screenshots/design-master/13-uebersicht-sunrise-1440x900.png) | `#C49C48` | `#fb9698` | `#000000` | `#FFFFFF` | 5.12:1 (panel-accent / panel) | 5.78:1 (Fußzeile) | keine (alle Endpunktpaare ≥ 4,5:1) |

## 3. Kontrastwerte im Detail

### 3.1 Token-Paare (KON-01, 12 Paare je Theme)

Alle 84 geprüften Token-Paare auf Panels, Zeilen und Bedienelementen erfüllen ≥ 4,5:1. Zusätzlich enthält die Token-Prüfung rein rechnerische **Gradient-Endpunkt-Paare** (`page-ink`/`hero-ink` gegen `sidebar` als dunkelsten/hellsten Endpunkt), die nicht der tatsächlich gerenderten Position entsprechen. Dort bestehen 3 Themes nicht (Befund zu A-11/O-20, keine Designänderung im Master):

| Theme | Token-Paare | bestanden | Endpunkt-Ausreißer | kleinster Tokenwert |
| --- | --- | --- | --- | --- |
| Base | 12 | 12 | — | 4.81:1 (action-ink / action-hover) |
| Cotton Candy | 12 | 12 | — | 4.63:1 (panel-accent / panel) |
| Forest | 12 | 12 | — | 5.35:1 (footer-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position) |
| Galaxy | 12 | 10 | page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: 4.21:1; hero-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: 4.21:1 | 4.21:1 (page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position) |
| Orange | 12 | 10 | page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: 2.48:1; hero-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: 2.48:1 | 2.48:1 (page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position) |
| Sky | 12 | 10 | page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: 1.79:1; hero-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position: 1.79:1 | 1.79:1 (page-ink / sidebar (Gradient-Endpunkt) – nur Endpunkt, nicht Position) |
| Sunrise | 12 | 12 | — | 5.12:1 (panel-accent / panel) |

### 3.2 Gerenderte Positionen (KON-02: Marke, Brotkrume, Vorschau-Label, Hero, Hero-Status, Fußzeile, Seitenkopf, Seitenuntertitel)

An den tatsächlich gerenderten Positionen (Hintergrundverlauf an der Texthöhe angenähert) bestehen **alle sieben Themes** ohne Ausreißer. Werte je Theme (kleinster gemessener Wert und alle Messpositionen):

| Theme | Kleinster Wert | Erforderlich | Alle Messungen (Label: Wert) |
| --- | --- | --- | --- |
| Base | **7.02:1** (Fußzeile, erforderlich 4.5:1) | 4.5:1 | Marke stark: 20.77:1 · Marke klein: 9.96:1 · Brotkrume: 9.83:1 · Vorschau-Label: 9.83:1 · Hero-Überschrift: 19.86:1 · Hero-Status: 9.41:1 · Fußzeile: 7.02:1 · Seitenüberschrift: 20.08:1 · Seitenuntertitel: 9.57:1 · Brotkrume: 9.83:1 · Vorschau-Label: 9.83:1 |
| Cotton Candy | **7.07:1** (Fußzeile, erforderlich 4.5:1) | 4.5:1 | Marke stark: 8.1:1 · Marke klein: 8.01:1 · Brotkrume: 7.75:1 · Vorschau-Label: 7.75:1 · Hero-Überschrift: 7.4:1 · Hero-Status: 7.28:1 · Fußzeile: 7.07:1 · Seitenüberschrift: 7.53:1 · Seitenuntertitel: 7.43:1 · Brotkrume: 7.75:1 · Vorschau-Label: 7.75:1 |
| Forest | **5.42:1** (Fußzeile, erforderlich 4.5:1) | 4.5:1 | Marke stark: 20.69:1 · Marke klein: 9.92:1 · Brotkrume: 9.68:1 · Vorschau-Label: 9.68:1 · Hero-Überschrift: 19.36:1 · Hero-Status: 9.09:1 · Fußzeile: 5.42:1 · Seitenüberschrift: 19.7:1 · Seitenuntertitel: 9.33:1 · Brotkrume: 9.68:1 · Vorschau-Label: 9.68:1 |
| Galaxy | **5.15:1** (Fußzeile, erforderlich 4.5:1) | 4.5:1 | Marke stark: 13.59:1 · Marke klein: 15.96:1 · Brotkrume: 15.19:1 · Vorschau-Label: 15.19:1 · Hero-Überschrift: 11.46:1 · Hero-Status: 12.83:1 · Fußzeile: 5.15:1 · Seitenüberschrift: 11.95:1 · Seitenuntertitel: 13.62:1 · Brotkrume: 15.19:1 · Vorschau-Label: 15.19:1 |
| Orange | **8.16:1** (Fußzeile, erforderlich 4.5:1) | 4.5:1 | Marke stark: 20.1:1 · Marke klein: 19.68:1 · Brotkrume: 18.07:1 · Vorschau-Label: 18.07:1 · Hero-Überschrift: 14.6:1 · Hero-Status: 12.72:1 · Fußzeile: 8.16:1 · Seitenüberschrift: 15.95:1 · Seitenuntertitel: 14.41:1 · Brotkrume: 18.07:1 · Vorschau-Label: 18.07:1 |
| Sky | **4.87:1** (Hero-Status, erforderlich 4.5:1) | 4.5:1 | Marke stark: 7.64:1 · Marke klein: 7.34:1 · Brotkrume: 6.56:1 · Vorschau-Label: 6.56:1 · Hero-Überschrift: 5.37:1 · Hero-Status: 4.87:1 · Fußzeile: 10.77:1 · Seitenüberschrift: 5.78:1 · Seitenuntertitel: 5.37:1 · Brotkrume: 6.56:1 · Vorschau-Label: 6.56:1 |
| Sunrise | **5.78:1** (Fußzeile, erforderlich 4.5:1) | 4.5:1 | Marke stark: 11:1 · Marke klein: 10.86:1 · Brotkrume: 10.32:1 · Vorschau-Label: 10.32:1 · Hero-Überschrift: 9.43:1 · Hero-Status: 9:1 · Fußzeile: 5.78:1 · Seitenüberschrift: 9.78:1 · Seitenuntertitel: 9.43:1 · Brotkrume: 10.32:1 · Vorschau-Label: 10.32:1 |

### 3.3 Darstellungsunterschiede

- **Dunkle Text-Schemes:** Cotton Candy und Sunrise verwenden `page-ink` `#000000` (schwarzer Text) auf hellen/farbigen Flächen; die übrigen fünf Themes verwenden hellen Text (`#FFFFFF` bzw. Galaxy `#FFE4F2`).
- **Sternfarbe:** Orange nutzt gelbe Sterne (`#FFE234`), alle übrigen Themes weiße Sterne (`#FFFFFF`).
- **Panel-/Aktionsfarben:** Base `#152238`/`#85919e`, Cotton Candy `#9F45B0`/`#ff9ac8`, Forest `#011502`/`#87a093`, Galaxy `#9F45B0`/`#cf81de`, Orange `#C37728`/`#efb980`, Sky `#6B94F5`/`#99e0f8`, Sunrise `#C49C48`/`#fb9698`.
- **Hintergrundverlauf:** Jedes Theme hat einen eigenen Verlauf zwischen `sidebar` und `sidebar-alt`; die gerenderte Kontrastmessung bezieht die Textposition im Verlauf ein. Die reinen Endpunktwerte sind in Galaxy (4,21:1), Orange (2,48:1) und Sky (1,79:1) für `page-ink`/`hero-ink` unter 4,5:1, ohne dass daraus eine Abweichung am gerenderten Ort folgt.
- **Kein Hellmodus:** Es gibt ausschließlich diese sieben Themes; `data-theme="light"` ist toter Legacy-Code (F-THEME-01, A-09).
- **Animation:** Alle Themes nutzen denselben Sternenhimmel (Canvas, 4 Twinkle-Ebenen, Glows, 4 Sternschnuppen); der Bewegungsschalter wird im Master nicht gespeichert (F-ANIM-01, A-05 Variante B).

## 4. Befunde und Risiken

| ID | Befund | Status/Umgang |
| --- | --- | --- |
| F-THEME-01 | Kein Hell/Dunkel-Schalter in der Oberfläche; `data-theme="light"` ist toter Legacy-Zweig | entschieden mit A-09: nur die sieben StarryNight-Themes in Phase 04, kein Hellmodus |
| F-ANIM-01 | Bewegungsschalter wird im Master nicht persistiert | entschieden mit A-05 Variante B: in der App dauerhaft speichern und nach Neustart wiederherstellen |
| O-20 / A-11 | Gradient-Endpunkt-Rechnung unter 4,5:1 in Galaxy, Orange, Sky; gerenderte Positionen bestehen | verpflichtende Kontrastprüfung an tatsächlich gerenderten Positionen in allen sieben Themes in der App (VIS-02, ACC-07); Master unverändert |
| F-RESP-01 | Schmale Breiten nur per CDP-Emulation geprüft | bleibt als T-02 offen; betrifft nicht die Theme-Farben |

## 5. Nachweise und Reproduktion

- Alle 25 Referenzaufnahmen: [Galerie](../screenshots/design-master/index.html), [Manifest](../screenshots/design-master/manifest.json); davon sieben Theme-Übersichten: `01-uebersicht-base-1440x900.png` sowie `13`/`14`/`15` (Sunrise/Galaxy/Sky) und `23`/`24`/`25` (Cotton Candy/Forest/Orange).
- Maschinelle Nachweise: [design-master-checks.json](design-master-checks.json) (THEME-01, THEME-02, KON-01, KON-02, SHOT-01, SHOT-02).
- Reproduktion: `node scripts/check-design-master.mjs`, danach `node scripts/build-theme-reference.mjs`.
- Der Master wurde gelesen und nicht verändert (SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`, 348.905 Bytes).
