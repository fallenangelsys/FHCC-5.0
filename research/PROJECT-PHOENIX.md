# Recherche: Discord Project Phoenix und GPUI

Stand: 18.12.2026 · Phase 02 · Recherche mit Quellenregister
([SOURCES.md](SOURCES.md)). **Bestätigte Fakten** sind mit Primärquelle belegt;
**Berichte** sind Sekundärquellen oder Aussagen ohne belastbare Messung;
**Unbekannt** heißt: nicht gefunden.

## 1. Kurzfassung

- **Bestätigt:** Discord hat am **10.12.2026** „Discord Phoenix“ in den
  Nitro-Early-Access gestartet. Discord Engineering nennt Phoenix „our Rust
  rewrite of the clients, offering significantly improved performance over our
  existing clients“. Die Ausrollung betrifft Desktop, iOS und Android.
  [D1]
- **Bestätigt:** Die Desktop-Oberfläche ist nativ in Rust mit **GPUI** neu
  geschrieben; Electron wird ersetzt. Discord nutzt die System-WebView nur für
  eingebettete Inhalte wie YouTube und Activities. [D2][D3]
- **Bestätigt:** **GPUI ist nicht von Discord**, sondern das Open-Source-Framework
  von Zed Industries (Apache-2.0), das Zed und Delta antreibt. Discord ist
  Anwender. [G1][G2]
- **Nicht bestätigt:** Offizielle Discord-Zahlen zu RAM, CPU, Startzeit,
  Paketgröße oder Update-Geschwindigkeit von Phoenix. Die verbreiteten Werte
  (290 MB, „fast instant“, „10x weniger“) sind Aussagen von Discord-Verantwortlichen
  in sozialen Medien oder Sekundärberichte, keine kontrollierten Messungen.
- **Nicht bestätigt:** Ob Discord exakt GPUI 0.3.0 oder einen eigenen Fork nutzt.
- **Für FHCC 5.0:** Phoenix belegt, dass eine native Rust-Oberfläche mit GPUI
  für einen großen Desktop-Client machbar ist. Phoenix ist aber **kein Beweis**
  für die Eignung von GPUI für FHCC-Anforderungen wie Embed Studio mit
  Live-Vorschau, Website Studio mit echter Web-Vorschau, komplexe Formulare,
  Barrierefreiheit und Installer. Diese Fragen wurden in Phase 02 praktisch
  geprüft (siehe [Technologievergleich](../docs/FHCC-5.0-TECHNOLOGIEVERGLEICH.md)).

## 2. Warum Discord Electron ersetzt

**Bestätigte offizielle Aussagen:**

- Phoenix „opens faster“, „uses a fraction of the resources (RAM and CPU)“ und
  verbessert die Plattformparität (z. B. Kontowechsel auf Desktop und Mobil).
  [D4]
- Discord Engineering: Phoenix bietet „significantly improved performance over
  our existing clients“. [D1]
- Die Rust-Migration 2025 zielte offiziell auf ein schnelleres, flüssigeres
  Verhalten und einen geringeren Speicherbedarf. [D5]
- Der Discord-CTO sagte, Rust sei seit 2018 im Einsatz (Infrastruktur, Voice,
  Teile des Clients); das Ziel sei der vollständige Client in Rust. Electron und
  React Native „go away“; auf Mobil bleibt die native Oberfläche, teilt aber
  App-Logik über Rust mit dem Desktop. [D2][D3]

**Nicht gefunden:** Offizielle Aussagen zu Entwicklergeschwindigkeit,
Update-Geschwindigkeit, Stabilitätsmetriken, Fehlerbehandlung oder
Prozessarchitektur von Phoenix.

**Einordnung:** Die genannten Gründe (Startzeit, RAM/CPU, Parität) sind
plausibel und deckungsgleich mit den Messungen dieses Vergleichs: Electron hat
in allen drei Prototypen den höchsten Speicherbedarf und das größte Paket
(siehe Technologievergleich). Die konkreten Discord-Zahlen sind jedoch nicht
unabhängig belegt.

## 3. Was wurde in Rust neu geschrieben?

| Bestandteil | Stand | Beleg |
| --- | --- | --- |
| Desktop-Client | Native Rust-Oberfläche mit GPUI; System-WebView nur für eingebettete Inhalte (YouTube, Activities) | [D2][D3] |
| Mobile Clients | Native iOS/Android-Oberfläche, gemeinsame Rust-App-Logik mit Desktop; React Native entfällt | [D2][D3] |
| Browser-Client | Nicht Teil des Nitro-Early-Access; offizielle Aussage zur Neuentwicklung fehlt | [D4] |
| 2025 | Hybrid: einzelne Kern-Stores und API-Schnittstellen in gemeinsamem Rust innerhalb der bestehenden Apps | [D5][D6] |
| 2024 | Noch keine Phoenix-Ankündigung gefunden; Discord Engineering beschreibt Electron weiter als Desktop-Hülle | [D7] |

**Zeitlinie (belegt):** Rust seit 2018 [D2] · 2025 hybride Rust-Migration
[D5][D6] · 04.11.2026 CTO-Ankündigung [D2] · 07.11.2026 offizielles Video [D3]
· 10.12.2026 Nitro-Early-Access-Start [D1] · 14.12.2026 Patch Notes [D1] ·
15.12.2026 Support-Artikel [D4].

## 4. Rolle von GPUI

- **GPUI** ist ein GPU-beschleunigtes UI-Framework für Rust von Zed Industries,
  Apache-2.0, aktuell **0.3.0** (crates.io, veröffentlicht 09.12.2026). [G1][G2]
- Es zeichnet direkt auf Metal (macOS), DirectX 11 (Windows), wgpu (Linux) und
  WebAssembly; Ziel sind 120 fps. [G1]
- Plattformen: macOS, Windows, Linux, FreeBSD; Browser via WebAssembly; iOS
  experimentell. [G1]
- **API-Stabilität:** Pre-1.0; Releases können Breaking Changes enthalten; keine
  MSRV-Garantie; folgt dem jeweils neuesten Stable-Rust. [G1]
- **Komponenten:** GPUI liefert Kern-Primitive; eine offizielle Komponentenbibliothek
  gibt es nicht. Die Community-Liste „Awesome GPUI“ und Drittbibliotheken
  (z. B. `gpui-kit`, `gpui-component`) ergänzen Komponenten. [G1]
- **Webinhalte:** GPUI bettet keinen Browser ein. Offizielle Beispiele zeigen
  `native_view` (WKWebView auf macOS); die Community-Crate `gpui-webview`
  unterstützt WKWebView, WebView2, WebKitGTK und iframe (GPL-3.0-or-later). [G1][G3][G4]
- **Barrierefreiheit:** GPUI nutzt AccessKit mit Adaptern für macOS, Windows
  UI Automation und Linux AT-SPI. Rollen, Namen, Zustände und Aktionen müssen
  von der Anwendung gesetzt werden; Rollen allein liefern kein
  Tastaturverhalten. [G5]
- **Sicherheitsmodell / Prozessmodell / Installer / Updater:** keine
  projektspezifische offizielle Dokumentation gefunden. **Unbekannt.**

## 5. Berichte und Behauptungen (nicht als Messung verwendbar)

| Aussage | Quelle | Bewertung |
| --- | --- | --- |
| „Discord Phoenix 290,2 MB“ im Task-Manager mit zwei Konten | CTO-Screenshot, über Berichte [D2][S1] | Momentaufnahme, keine kontrollierte Messung |
| „Kaltstart nahezu sofort statt 5,5 s bei Electron“ | CTO-Aussage, zusammengefasst von InfoQ [S1] | Keine Methode, kein Gerät, keine Wiederholungen |
| „Bis zu 10× weniger ressourcenintensiv“, 607 MB → 58 MB RAM | Social-Media-Behauptung, zitiert von Tom’s Hardware [S2] | Unverifiziert, keine Discord-Messung |
| Android-Alpha 440–550 MB RAM | Notebookcheck-Test mit gepatchter Alpha [S3] | Kleine Stichprobe, Patch/Overlay kann Werte erhöhen |
| Browser-Client nutzt Rust/WASM | InfoQ [S1] | Keine offizielle Discord-Aussage |
| Discord nutzt eigene GPUI-Patches | InfoQ [S1] | Nicht bestätigt; exakte GPUI-Version unbekannt |

## 6. Offizielle vs. nicht offizielle Discord-Schnittstellen (FHCC-Kontext)

| Schnittstelle | Status | Verwendung in FHCC 4.2.1-test.7 |
| --- | --- | --- |
| Gateway/REST mit Bot-Token (discord.js) | Offiziell | Kern aller 33 Module |
| OAuth2 für Dashboard-Anmeldung | Offiziell | Dashboard-Login im Systembrowser |
| Discord RPC (Rich Presence) | Offiziell | Modul `customRichPresence` |
| Benutzeraccount-Token für Boost-Abos, Powerups, Insights, Analytics, Invites, `members/supplemental` | **Nicht offiziell** (keine für Bots vorgesehene Schnittstelle; ToS-/Sperrrisiko) | Account-Verwaltung, Erweiterte Discord-Integration (`advancedDiscord`) |
| Cinema/Go-Live über Benutzeraccount | Entfernt | `src/features/cinema` existiert nicht mehr; Kontozweck `cinema` als Altbestand |

FHCC 5.0 entwickelt in Phase 01–02 **keine neuen** inoffiziellen Verfahren.
Bestehende Funktionen bleiben bis zur Owner-Entscheidung erhalten.

## 7. Quellen mit Abrufdatum

Alle Quellen abgerufen am **18.12.2026**. Vollständige Liste mit URLs:
[SOURCES.md](SOURCES.md).

- **[D1]** Discord Engineering, „Discord Patch Notes: December 14, 2026“,
  14.12.2026 – direkt abgerufen und geprüft.
- **[D2]** Stanislav Vishnevskiy (Discord CTO), X-Post, 04.11.2026 – Primärpost
  über X nicht direkt abrufbar (Anmeldewand); Inhalt über [S1] und Suchindex.
- **[D3]** Discord, „Rebuilding Discord in Rust | Project Phoenix“, YouTube,
  07.11.2026 – Metadaten/Beschreibung über Websuche; Video nicht abgespielt.
- **[D4]** Discord Support, „How to Try Discord Phoenix with Nitro Early Access“,
  Stand 15.12.2026 – Seite ist Cloudflare-geschützt; Inhalt über Suchindex und
  [S1], nicht direkt im Volltext geprüft.
- **[D5]** Discord Engineering, „Discord Patch Notes: June 3, 2025“, 03.06.2025.
- **[D6]** Discord Engineering, „Supercharging Discord Mobile“, 05.03.2025.
- **[D7]** Discord Engineering, „How Discord Seamlessly Upgraded Millions of
  Users to 64-Bit Architecture“, 13.12.2024.
- **[G1]** Zed Industries, GPUI GitHub README, `zed-industries/gpui`, abgerufen
  18.12.2026 – direkt abgerufen.
- **[G2]** crates.io, `gpui` 0.3.0, veröffentlicht 09.12.2026 – über
  `cargo info gpui` geprüft.
- **[G3]** GPUI Examples, `native_view.rs`, `zed-industries/gpui` – direkt
  abgerufen.
- **[G4]** streetwriters, `gpui-webview`, GitHub, angelegt 16.11.2026 – über
  Websuche.
- **[G5]** GPUI Docs, „Accessibility“, gpui.rs – über Websuche.
- **[S1]** InfoQ, „Discord Rewrites Desktop and Mobile Clients in Rust Using
  Zed’s GPU-Accelerated Rendering Framework“, 19.11.2026.
- **[S2]** Tom’s Hardware, „Discord rebuilt using Rust…“, 11.12.2026.
- **[S3]** Notebookcheck, „Discord’s Rust rewrite, Phoenix…“, 22.11.2026.

## 8. Offene Fragen

1. Welche GPUI-Version oder welchen Fork nutzt Discord? **Unbekannt.**
2. Wie hoch sind die offiziellen Phoenix-Werte für Start, RAM, CPU und
   Paketgröße? **Nicht veröffentlicht.**
3. Wie löst Discord Webinhalte (Activities, YouTube) in der nativen Oberfläche
   und wie barrierefrei ist die Oberfläche? Offiziell nicht dokumentiert.
4. Welche Update- und Installer-Architektur nutzt Phoenix? **Unbekannt.**
