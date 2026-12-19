# FHCC 5.0 – Phase-04-Vorschau (Entwurf) – ÜBERHOLT

> **Überholt seit 19.12.2026.** Der Owner hat die ursprüngliche HTML-Datei als
> verbindlichen Design-Master für Phase 04 freigegeben. Diese Vorschau ist eine
> eigenständige Neuentwicklung und **keine Grundlage für die Implementierung**.
> Sie bleibt nur als historischer Nachweis erhalten (Banner in der Vorschau
> selbst, in der Screenshot-Galerie und in den zugehörigen Berichten). Maßgeblich
> sind der [Design-Master](../design-master/README.md), der
> [Designvergleich](../../reports/phase-04/DESIGNVERGLEICH.md) und der
> [überarbeitete Phase-04-Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md).
> Das alte Prüfskript `scripts/check-phase04-preview.mjs` und die alten
> JSON-Nachweise sind historisch und keine Abnahmegrundlage mehr.

Stand: 19.12.2026 · **überholt**, nicht produktiv, ausschließlich synthetische Daten

Diese historische Vorschau ist eine eigenständige, klickbare HTML-Datei. Sie
zeigte den früheren Gestaltungsentwurf für Phase 04 und ist **nicht** in
`apps/desktop` eingebaut. Die folgenden Abschnitte beschreiben den damaligen
Stand als Historie.
Es besteht keine Verbindung zu Discord, zur Engine oder zu einem Benutzerkonto.
Kennzahlen, Status, Icons und Versionen sind synthetisch
(`prototypes/shared/data.json`). **Titel, Kategorien, Beschreibungen und
Felderzahlen der 33 Module** kommen aus dem verbindlichen Funktionskatalog:
`packages/contracts/src/modules.ts` und
`docs/FHCC-5.0-FUNKTIONSMATRIX.md`. Der Entwurf ist zur Abnahme gedacht; jede
Gestaltung wird abschnittsweise vom Owner freigegeben.

## Öffnen

```bash
node scripts/build-phase04-preview.mjs
# danach design/phase-04-preview/index.html im Browser öffnen
```

`index.html` ist eigenständig (CSS, JS und Daten inline) und kann per
Doppelklick oder über einen lokalen Server geöffnet werden. Die Vorlage liegt
in `index.template.html`; der Build-Befehl setzt die synthetischen Daten ein
und bricht ab, wenn ein Modul in Registry, Funktionsmatrix oder Datenquelle
fehlt oder doppelt ist.

Gezielte Zustände über URL-Parameter (nur für Vorschau und Aufnahmen):

```
?view=overview|catalog|favorites|tokens
?theme=dark|light
?accent=aurora|ember|abyss|rose|gold
?animations=on|off
```

## Enthaltene Funktionen

| Bereich | Funktion |
| --- | --- |
| Navigation | Seitenleiste bzw. bei schmalem Fenster Kopfbereich: Übersicht, Modulkatalog, Favoriten, Design-Bausteine; Tastatur `Strg+1`…`Strg+4`, sichtbarer Fokus; bei geöffnetem Dialog nur `Esc`, keine Hintergrund-Navigation (P04-F02) |
| Farbwechsel | Farbschema Dunkel/Hell und fünf Akzentfarben (Aurora, Ember, Abyss, Rose, Gold) über CSS-Variablen; Auswahl bleibt lokal gespeichert |
| Modulkatalog | 33 Module mit Titeln, Kategorien, Beschreibungen und Felderzahlen aus dem verbindlichen Funktionskatalog; Suche, Kategorie- und Statusfilter, „Nur Favoriten“, Zähler „x von 33 Modulen“, Detail-Dialog (Esc, Schließen, Klick auf Hintergrund) |
| Favoriten | Stern an jeder Modulkarte und im Dialog; eigene Ansicht; Speicherung nur lokal im Browser (`localStorage`); Tastaturfokus bleibt beim Hinzufügen und Entfernen erhalten (P04-F01) |
| Responsivität | Raster mit mehreren Spalten bei breitem Fenster, eine Spalte auf schmalen Ansichten; geprüft bei 1280, 940, 600 und 390 Pixeln Breite ohne waagerechten Überlauf |
| Übersicht | Sechs simulierte Kennzahlen, ausdrücklich mit „Simuliert“ markiert; dauerhafter Hinweis „Simulierte Daten“ |
| Design-Bausteine | Farbvariablen, Typografie und Komponentenbeispiele (Buttons, Badges, Chips) |
| Animationen | Dezenter Sternenhimmel, abschaltbar; berücksichtigt `prefers-reduced-motion`; messbares Leistungsbudget für die spätere App-Implementierung siehe [Phase-04-Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md) Abschnitt 5 (in der Vorschau nicht gemessen) |

## Nicht enthalten

- Kein Einbau in die Tauri-App, keine Engine-Anbindung, keine Discord-Aktion.
- Keine echte Konfiguration, keine Speicherung von Moduleinstellungen.
- Favoriten sind ein Bedienentwurf ohne Konto (nur lokaler Browser).
- Keine endgültige Designfreigabe; Farben, Abstände und Wortlaut sind Vorschläge.

## Prüfung, Befunde und Korrekturen vor F1

Die Kontrolle vor der Designfreigabe hat vier Befunde benannt; alle sind
geprüft und korrigiert, ohne Phase 04 zu implementieren:

- **P04-F01** Tastaturfokus bleibt beim Hinzufügen und Entfernen von Favoriten
  erhalten (Karte, Filter, Favoritenansicht, Dialog).
- **P04-F02** Bei geöffnetem Dialog sind `Strg+1`…`Strg+4` und `/` gesperrt.
- **P04-F03** Messbares Leistungsbudget für Animationen (CPU, RAM, GPU,
  Bildrate) in [Phase-04-Plan](../../docs/FHCC-5.0-PHASE-04-PLAN.md) Abschnitt 5.
- **P04-F04** Abgleich aller 33 Module mit dem verbindlichen Funktionskatalog:
  [Modulabgleich](../../reports/phase-04/MODUL-ABGLEICH.md).

Befundbericht mit tatsächlichen Testergebnissen:
[BEFUNDE-VORSCHAU](../../reports/phase-04/BEFUNDE-VORSCHAU.md). Reproduzierbar:

```bash
node scripts/build-phase04-preview.mjs
node scripts/audit-phase04-modules.mjs      # schreibt reports/phase-04/modul-abgleich.json
node scripts/check-phase04-preview.mjs     # braucht die Vorschau auf http://127.0.0.1:4173/
```

## Nachweise

Galerie zur Designabnahme:
[**reports/screenshots/phase04-preview/index.html**](../../reports/screenshots/phase04-preview/index.html)
(alle acht Aufnahmen mit Bildunterschriften und Vollbild-Links).

Aufnahmen mit Chrome 159 (Headless bzw. Geräte-Emulation), nach den
Korrekturen neu erzeugt, liegen unter `reports/screenshots/phase04-preview/`:

| Bild | Inhalt |
| --- | --- |
| `01-uebersicht-dunkel-aurora.png` | Übersicht, Dunkel, Aurora, 1280 × 820 |
| `02-modulkatalog-dunkel-aurora.png` | Modulkatalog, Dunkel, Aurora, 1280 × 820 |
| `03-modulkatalog-hell-ember.png` | Modulkatalog, Hell, Ember, 1280 × 820 |
| `04-modulkatalog-600-hell-ember.png` | Modulkatalog, 600 × 900 (einspaltig) |
| `05-modulkatalog-390-hell-abyss.png` | Modulkatalog, 390 × 844 (schmal) |
| `06-favoriten-leer-dunkel-gold.png` | Favoriten-Leerzustand, Dunkel, Gold |
| `07-design-bausteine-dunkel-rose.png` | Design-Bausteine, Dunkel, Rose |
| `08-uebersicht-940x740-dunkel-aurora.png` | Übersicht, Dunkel, Aurora, 940 × 740 |

Im Browser geprüfte Bedienschritte (Preview-Tab und lokaler Server):
Navigation zwischen allen vier Ansichten, Suche „Booster“ (1 Treffer),
Kategorie „Moderation“ (5 Treffer), Filter zurücksetzen, Favorit setzen und
entfernen, Favoritenansicht, Detail-Dialog öffnen und mit Esc schließen,
Favorit im Dialog, Wechsel Dunkel/Hell und Aurora/Ember mit gespeicherter
Auswahl, `Strg+3`, Überlaufprüfung bei 390 und 600 Pixeln
(`scrollWidth === clientWidth`, einspaltiges Raster). Die Aufnahmen stammen
aus einem getrennten Headless-Lauf mit frischem Profil; die Favoritenansicht
ist dort leer, weil das Profil keine lokale Auswahl enthält.
