# Phase 04 – Befunde der Kontrolle vor der Designfreigabe F1 (historisch)

> **Historisches Dokument – überholt seit 19.12.2026.** Die hier beschriebenen
> Befunde und Korrekturen P04-F01 bis P04-F04 betreffen die frühere
> Phase-04-Vorschau. Der Owner hat die Original-HTML als verbindlichen
> Design-Master freigegeben; die frühere Vorschau ist keine Grundlage der
> Implementierung mehr. Die Qualitätsregeln aus P04-F01 bis P04-F04 sind in den
> [überarbeiteten Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md) §8 und den
> [Prüfplan](../../docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md) übernommen. Aktuell:
> [DESIGNVERGLEICH.md](DESIGNVERGLEICH.md), [Design-Master](../../design/design-master/README.md),
> [Master-Prüfnachweise](design-master-checks.json).

Stand: 19.12.2026 · Branch `fix/phase-04-preview-review` · **Entwurfsphase, keine
Phase-04-Implementierung, keine Designfreigabe** (historischer Stand)

Die unabhängige Kontrolle hat den GitHub-Abschluss von Phase 03 und den
Phase-04-Plan bestätigt und vor der Designfreigabe F1 vier Befunde an der
Vorschau benannt. Dieses Dokument beschreibt Befund, Korrektur und die
tatsächlich ausgeführten Prüfungen. Die produktive FHCC-4.2-Installation,
das Altprojekt und `prototypes/shared/data.json` blieben unverändert.

## P04-F01 – Tastaturfokus beim Hinzufügen und Entfernen von Favoriten

**Befund.** Nach dem Umschalten eines Favoriten wurden Katalog- und
Favoritenraster neu gezeichnet. Der zuvor fokussierte Stern-Button wurde
dabei aus dem DOM entfernt; der Tastaturfokus fiel auf den Seitenanfang
zurück. Das betraf Karten im Katalog, den Filter „Nur Favoriten“, die
Favoritenansicht und den Favoriten-Button im Detail-Dialog.

**Korrektur in `design/phase-04-preview/index.template.html`.**
`toggleFavorite` merkt sich vor dem Neuzeichnen, woher der Fokus kam:

- Karte im Raster: Nach dem Neuzeichnen erhält der neue Stern derselben Karte
  den Fokus. Fehlt die Karte (Filter „Nur Favoriten“ oder letzter Favorit),
  geht der Fokus auf den Stern der nächsten Karte an gleicher Position; ist
  keine Karte mehr da, auf „Filter zurücksetzen“ (Katalog) bzw. „Zum
  Modulkatalog“ (Favoritenansicht).
- Detail-Dialog: Der Fokus bleibt auf dem Favoriten-Button im Dialog.

**Tatsächliche Prüfung.** Chrome 159 Headless über das DevTools-Protokoll mit
echten Tastendrücken (Leertaste) auf dem fokussierten Stern
(`node scripts/check-phase04-preview.mjs`):

| Prüfung | Ergebnis |
| --- | --- |
| Favorit auf Karte hinzufügen | OK – Fokus bleibt auf `accountGuard`-Stern, `aria-pressed="true"`, Zähler 1 |
| Favorit auf Karte entfernen | OK – Fokus bleibt auf demselben Stern, `aria-pressed="false"`, Zähler 0 |
| Favorit im Dialog | OK – Fokus bleibt auf `#modal-fav`, Dialog offen, Zähler 1 |
| Entfernen im Filter „Nur Favoriten“ (letzte Karte) | OK – Fokus auf `#reset-filter`, 0 Karten |
| Entfernen in der Favoritenansicht (2 → 1) | OK – Fokus auf dem Stern der verbleibenden Karte (`botProfile`) |
| Entfernen des letzten Favoriten | OK – Fokus auf `#fav-to-catalog`, 0 Karten |

## P04-F02 – Hintergrundnavigation per Tastaturkürzel bei geöffnetem Dialog

**Befund.** Der globale Tastaturhandler verarbeitete `Strg+1` bis `Strg+4`
auch dann, wenn der Detail-Dialog offen war. Die Ansicht im Hintergrund
wechselte, obwohl der Dialog noch offen blieb. Die Suche (`/`) war bereits
ausgenommen.

**Korrektur.** Der Tastaturhandler prüft jetzt zuerst `dialog.open`. Bei
offenem Dialog wird ausschließlich `Escape` an den Dialog weitergegeben;
`Strg+1` bis `Strg+4` und `/` werden ignoriert. Nach dem Schließen sind die
Kürzel wieder aktiv.

**Tatsächliche Prüfung** (dieselbe Ausführung wie oben):

| Prüfung | Ergebnis |
| --- | --- |
| `Strg+1`, `Strg+3`, `Strg+4` bei offenem Dialog | OK – Ansicht bleibt `catalog`, Dialog bleibt offen, Fokus bleibt im Dialog |
| `/` bei offenem Dialog | OK – Suche wird nicht fokussiert, Fokus bleibt auf `#modal-fav` |
| `Escape`, danach `Strg+1` und `Strg+2` | OK – Dialog schließt, Ansicht wechselt auf `overview`, dann `catalog` |

## P04-F03 – Messbare Leistungsbudgets für Animationen

**Befund.** Der Plan nannte nur das Ziel „keine dauerhaft hohe CPU-Last“.
CPU-, RAM- und GPU-Auslastung sowie Bildrate und Reaktionszeit waren nicht
mit messbaren Grenzwerten hinterlegt.

**Korrektur.** [FHCC-5.0-PHASE-04-PLAN.md](../../docs/FHCC-5.0-PHASE-04-PLAN.md)
enthält jetzt Abschnitt 5 „Leistungsbudget für Animationen (P04-05)“ mit
Budgetwerten und Messverfahren:

- **CPU** (Summe App-Prozesse): Durchschnitt ≤ 2,0 % eines Kerns, P95 ≤ 5,0 %
  mit Animation; ≤ 0,5 % ohne Animation.
- **RAM** (Working Set): Zuwachs durch Animation ≤ 20 MB, absoluter Leerlauf
  ≤ 450 MB, kein Wachstum > 5 MB/h im 1-h-Soak.
- **GPU-Speicher** (dediziert): Zuwachs ≤ 30 MB, absolut ≤ 250 MB.
- **GPU-Auslastung**: Durchschnitt ≤ 5,0 %, P95 ≤ 15 %; ohne Animation ≤ 1,0 %.
- **Bildrate**: Durchschnitt ≥ 55 fps, Frame-P95 ≤ 20 ms, Frames > 50 ms ≤ 1 %.
- **Reaktion**: höchstens +10 ms Median gegenüber „Animationen aus“.
- **Reduzierte Bewegung / ausgeblendetes Fenster**: Animation aus bzw.
  pausiert, Werte wie „aus“.

Messbedingungen: Release-Build (Tauri, WebView2), Referenzsystem aus Phase 02,
Fenster 1280 × 820, 10 s Aufwärmzeit, 60 s Messung, drei Läufe, Median,
A/B-Vergleich „an/aus“. Nachweis wird `reports/phase-04/animation-budget.json`.
Bei Überschreitung wird der Effekt vereinfacht oder bleibt aus. Die früheren
Prototypenwerte (31,7 % Electron, 34,6 % Tauri CPU im Leerlauf mit Animation)
sind als Ausgangslage, nicht als Zielwert eingeordnet.

**Status.** Budgets sind festgelegt. Eine Messung der Phase-04-Implementierung
gibt es noch nicht, weil Phase 04 nicht begonnen ist; die Messung ist Nachweis
für P04-05 und Abnahmebedingung F4. Die Vorschau ist ein statisches
HTML-Entwurfsmittel und nicht Gegenstand des Budgets.

## P04-F04 – Vollständiger Abgleich aller 33 Module mit dem Funktionskatalog

**Befund.** Der Abgleich
(`node scripts/audit-phase04-modules.mjs`, Rohdaten
[modul-abgleich.json](modul-abgleich.json)) ergab:

- **33 von 33 Modulen** vorhanden, keine fehlenden, überzähligen oder
  doppelten Module.
- **23 von 33 falsch kategorisiert**: Die Vorschau nutzte Kategorien aus den
  Protokolldaten (`Server`, `System`, `Economy`), die keine Bindungskategorien
  der zentralen Registry sind.
- **2 abweichende Titel**: `instantBanWords`, `memberVerify`.
- **32 von 33 falschen Felderzahlen** (Summe 687 statt 521; nur `tempVoice`
  stimmte).
- **33 abweichende Beschreibungen**; viele Funktionen aus der Funktionsmatrix
  kamen in der Vorschau nicht vor. Zwei Aussagen waren nicht durch die Matrix
  belegt („Vorlagen“ bei `customRichPresence`, „nach Zustimmung“ bei
  `roleSwap` aus der Registry).
- **Keine doppelten Funktionen** durch die Korrektur; bestehende
  Überschneidungen (z. B. `levels`/`activityRace`) sind dokumentiert.

**Korrektur.** `scripts/build-phase04-preview.mjs` übernimmt Titel,
Kategorie und Beschreibung aus `packages/contracts/src/modules.ts` und die
Felderzahl aus `docs/FHCC-5.0-FUNKTIONSMATRIX.md`; Status, Icon und Version
bleiben synthetische Vorschauwerte. Der Build bricht bei Abweichungen von 33
Modulen, doppelten oder fehlenden IDs ab. Die Vorschau und alle Aufnahmen
wurden neu erzeugt. Details, Modultabelle und Überschneidungen stehen in
[MODUL-ABGLEICH.md](MODUL-ABGLEICH.md).

**Tatsächliche Prüfung** in Chrome 159 Headless:

| Prüfung | Ergebnis |
| --- | --- |
| Kategorieauswahl | OK – `Alle`, `Support`, `Moderation`, `Community`, `Wirtschaft`, `Automatisierung`, `Verwaltung` |
| Anzahl Karten | OK – 33 |
| Verteilung je Kategorie | OK – 1 / 9 / 10 / 2 / 3 / 8 (Summe 33) |
| Erster Eintrag `accountGuard` | OK – Titel „Kontoschutz · Auto-Bann“, Kategorie `Moderation`, „10 Felder“ |
| Suche „Booster“ | OK – 1 Treffer |

## Screenshots zur Designabnahme

Alle acht Aufnahmen unter `reports/screenshots/phase04-preview/` wurden nach
den Korrekturen mit Chrome 159 (Headless, frisches Profil) neu erzeugt. Sie
liegen übersichtlich in der Galerie
[reports/screenshots/phase04-preview/index.html](../../reports/screenshots/phase04-preview/index.html)
mit Bildunterschriften und Links auf die volle Größe. Bei der Aufnahme
geprüft: kein waagerechter Überlauf (`scrollWidth === clientWidth`), Raster
bei 1280 px dreispaltig, bei 600 px und 390 px einspaltig.

## Tatsächlicher Prüfstand dieser Runde

- `node scripts/build-phase04-preview.mjs` – Vorschau erzeugt (65.502 Bytes,
  33 Module, Katalogmetadaten aus Registry und Funktionsmatrix).
- `node scripts/audit-phase04-modules.mjs` – Abgleich geschrieben:
  33/33 vorhanden, 0 fehlend/überzählig/doppelt; Abweichungen der alten
  Quelle 2 Titel, 23 Kategorien, 32 Felder, 33 Beschreibungen.
- `node scripts/check-phase04-preview.mjs` – **14/14 Prüfungen bestanden**,
  **0 Konsolenfehler**; Ergebnis in [preview-checks.json](preview-checks.json).
- Aufnahmen: 8 PNG-Dateien neu erzeugt, Galerie erstellt.
- Projektprüfungen: `npm run check:docs`, `npm test`, `npm run check:secrets -- --no-gitleaks`
  und Syntaxprüfung werden vor dem Commit ausgeführt; Ergebnisse stehen in
  der Abschlussmeldung und im Pull Request.

## Grenzen und offene Punkte

- Geprüft wurde die Vorschau in Chrome 159 Headless auf Windows; nicht in der
  Tauri-App (dort ist die Vorschau nicht eingebaut) und nicht mit einem
  Screenreader.
- Die Funktionstexte der Funktionsmatrix werden in der Vorschau weiterhin nur
  kurz dargestellt; die vollständige Liste bleibt Bindung für Phase 06.
- Leistungsbudgets sind definiert, aber noch nicht gemessen (P04-05 vor F4).
- T-01 (Tray-Sichtprüfung) und T-02 (echte DPI-Skalierung 125 %/150 %) bleiben
  offen (O-14); keine Systemeinstellung wurde geändert.
- Die Designfreigabe F1 und die Tokenfreigabe F2 stehen aus. Die eigentliche
  Phase-04-Implementierung hat nicht begonnen.
