# FHCC 5.0 – Phase-04-Vorschau (Entwurf)

Stand: 19.12.2026 · **Entwurf, nicht produktiv, ausschließlich synthetische Daten**

Diese Vorschau ist eine eigenständige, klickbare HTML-Datei. Sie zeigt die
geplante Gestaltung für Phase 04 und ist **nicht** in `apps/desktop` eingebaut.
Es besteht keine Verbindung zu Discord, zur Engine oder zu einem Benutzerkonto.
Alle Werte stammen aus `prototypes/shared/data.json` (33 Module, synthetische
Kennzahlen). Der Entwurf ist zur Abnahme gedacht; jede Gestaltung wird
abschnittsweise vom Owner freigegeben.

## Öffnen

```bash
node scripts/build-phase04-preview.mjs
# danach design/phase-04-preview/index.html im Browser öffnen
```

`index.html` ist eigenständig (CSS, JS und Daten inline) und kann per
Doppelklick oder über einen lokalen Server geöffnet werden. Die Vorlage liegt
in `index.template.html`; der Build-Befehl setzt die synthetischen Daten ein.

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
| Navigation | Seitenleiste bzw. bei schmalem Fenster Kopfbereich: Übersicht, Modulkatalog, Favoriten, Design-Bausteine; Tastatur `Strg+1`…`Strg+4`, sichtbarer Fokus |
| Farbwechsel | Farbschema Dunkel/Hell und fünf Akzentfarben (Aurora, Ember, Abyss, Rose, Gold) über CSS-Variablen; Auswahl bleibt lokal gespeichert |
| Modulkatalog | 33 Module, Suche, Kategorie- und Statusfilter, „Nur Favoriten“, Zähler „x von 33 Modulen“, Detail-Dialog (Esc, Schließen, Klick auf Hintergrund) |
| Favoriten | Stern an jeder Modulkarte und im Dialog; eigene Ansicht; Speicherung nur lokal im Browser (`localStorage`) |
| Responsivität | Raster mit mehreren Spalten bei breitem Fenster, eine Spalte auf schmalen Ansichten; geprüft bei 1280, 940, 600 und 390 Pixeln Breite ohne waagerechten Überlauf |
| Übersicht | Sechs simulierte Kennzahlen, ausdrücklich mit „Simuliert“ markiert; dauerhafter Hinweis „Simulierte Daten“ |
| Design-Bausteine | Farbvariablen, Typografie und Komponentenbeispiele (Buttons, Badges, Chips) |
| Animationen | Dezenter Sternenhimmel, abschaltbar; berücksichtigt `prefers-reduced-motion` |

## Nicht enthalten

- Kein Einbau in die Tauri-App, keine Engine-Anbindung, keine Discord-Aktion.
- Keine echte Konfiguration, keine Speicherung von Moduleinstellungen.
- Favoriten sind ein Bedienentwurf ohne Konto (nur lokaler Browser).
- Keine endgültige Designfreigabe; Farben, Abstände und Wortlaut sind Vorschläge.

## Nachweise

Aufnahmen mit Chrome 159 (Headless bzw. Geräte-Emulation) liegen unter
`reports/screenshots/phase04-preview/`:

| Bild | Inhalt |
| --- | --- |
| `01-uebersicht-dunkel-aurora.png` | Übersicht, Dunkel, Aurora, 1280 × 820 |
| `02-modulkatalog-dunkel-aurora.png` | Modulkatalog, Dunkel, Aurora, 1280 × 820 |
| `03-modulkatalog-hell-ember.png` | Modulkatalog, Hell, Ember, 1280 × 820 |
| `04-modulkatalog-600-hell-ember.png` | Modulkatalog, 600 × 900 (einspaltig) |
| `05-modulkatalog-390-hell-abyss.png` | Modulkatalog, 390 × 844 (schmal) |
| `06-favoriten-leer-dunkel-gold.png` | Favoriten-Leerzustand, Dunkel, Gold |
| `07-design-bausteine-dunkel-rose.png` | Design-Bausteine, Dunkel, Rose |
| `08-uebersicht-940x740-dunkel-aurora.png` | Übersicht, 940 × 740 |

Im Browser geprüfte Bedienschritte (Preview-Tab und lokaler Server):
Navigation zwischen allen vier Ansichten, Suche „Booster“ (1 Treffer),
Kategorie „Moderation“ (5 Treffer), Filter zurücksetzen, Favorit setzen und
entfernen, Favoritenansicht, Detail-Dialog öffnen und mit Esc schließen,
Favorit im Dialog, Wechsel Dunkel/Hell und Aurora/Ember mit gespeicherter
Auswahl, `Strg+3`, Überlaufprüfung bei 390 und 600 Pixeln
(`scrollWidth === clientWidth`, einspaltiges Raster). Die Aufnahmen stammen
aus einem getrennten Headless-Lauf mit frischem Profil; die Favoritenansicht
ist dort leer, weil das Profil keine lokale Auswahl enthält.
