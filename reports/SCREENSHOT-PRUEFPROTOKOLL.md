# Screenshot-Prüfprotokoll – alle 45 Aufnahmen

Stand: 18.12.2026 · Sichtprüfung aller 45 PNG-Dateien in
[reports/screenshots/](screenshots/) durch den Ersteller dieses Berichts.
Die Dateien wurden vollständig geöffnet und visuell geprüft (Ausnahme:
zwei Electron-Dateien über 768 KB wurden für die Sichtprüfung verkleinert
angezeigt; Originale unverändert im Repository). Geprüft wurden Ausrichtung,
Überläufe, abgeschnittene Inhalte, Überlappungen, Lesbarkeit, Kontraste,
Fokus-/Fehlerzustände, Themes, Akzente und Skalierung.

**P02-F05 (Nachkorrektur):** Die 15 Tauri-Aufnahmen wurden nach der Korrektur
der Mitgliedertabelle (flexible Spaltenbreiten, keine 860-px-Mindestbreite
für Mitgliederzeilen) neu erzeugt und vollständig erneut visuell geprüft.
Die beiden zuvor beanstandeten Aufnahmen sind jetzt ohne Abschneiden; alle
anderen Tauri-Ansichten sind unverändert in Ordnung.

Legende: **OK** = keine Auffälligkeit. **Befund** = sichtbare Einschränkung
oder Beobachtung, im Bericht dokumentiert.

## Electron (15)

| Datei | Ergebnis | Befund |
| --- | --- | --- |
| `1365x768-boosters-dark-rose.png` | OK | 16 Rollen inkl. 2 Trenner, Spalten ausgerichtet, kein Überlauf |
| `1365x768-branding-light-abyss.png` | OK | Vorschau + Formular passen, keine Überlappung |
| `1365x768-dashboard-dark-aurora.png` | OK | 5 Karten in Zeile 1, 6. Karte allein in Zeile 2 (Raster 5-spaltig), kein Überlauf |
| `1365x768-dashboard-dark-gold.png` | OK | wie oben, Akzent Gold konsistent |
| `1365x768-members-dark-gold.png` | OK | Tabelle vollständig sichtbar, keine abgeschnittene Spalte |
| `1365x768-modules-dark-abyss.png` | OK | 4-spaltiges Raster, Karten bündig, Scrollbereich am Rand |
| `1365x768-modules-dark-aurora.png` | OK | 33 Module, Status konsistent, kein Überlauf |
| `1365x768-modules-error-light-ember.png` | OK | Fehlerzustand lesbar; Sidebar eingeklappt dargestellt (Aufnahmezustand, kein Defekt) |
| `1365x768-modules-light-ember.png` | OK | helles Theme, Kontraste gut |
| `1365x768-modules-scale125.png` | OK | 3 Spalten, Text größer, nichts abgeschnitten |
| `1365x768-modules-scale150.png` | OK | 3 Spalten, Text groß, Karten vollständig |
| `1920x1080-dashboard-dark-aurora.png` | OK | 6 Karten in einer Zeile, Ereignisse sichtbar (für Sichtprüfung verkleinert) |
| `1920x1080-modules-dark-aurora.png` | OK | 5 Spalten, alle Karten bündig (für Sichtprüfung verkleinert) |
| `940x740-dashboard-dark-aurora.png` | OK | Sidebar als Icon-Leiste, Karten umbrechen, kein horizontaler Überlauf |
| `940x740-members-light-aurora.png` | OK | Tabelle passt ohne horizontales Abschneiden |

## Tauri 2 (15)

| Datei | Ergebnis | Befund |
| --- | --- | --- |
| `1365x768-boosters-dark-rose.png` | OK | 16 Rollen inkl. Trenner, alle Spalten sichtbar |
| `1365x768-branding-light-abyss.png` | OK | Formular und Vorschau passen, Tags umbrechen |
| `1365x768-dashboard-dark-aurora.png` | OK | 3×2 Karten, Diagramm + Status; Ereignisse unter dem Falz (Scrollbereich) |
| `1365x768-dashboard-dark-gold.png` | OK | wie oben, Gold konsistent |
| `1365x768-members-dark-gold.png` | OK | **P02-F05 behoben:** alle 10 Spalten inkl. „Aktion“ und „Akte“ vollständig sichtbar, kein Überlauf |
| `1365x768-modules-dark-abyss.png` | OK | 4 Spalten, Karten bündig |
| `1365x768-modules-dark-aurora.png` | OK | 33 Module, gut lesbar |
| `1365x768-modules-error-light-ember.png` | OK | Fehlerpanel zentriert, Button sichtbar |
| `1365x768-modules-light-ember.png` | OK | helles Theme, Kontraste gut |
| `1365x768-modules-scale125.png` | OK | 3 Spalten, Filterzeile passt |
| `1365x768-modules-scale150.png` | OK | 2 Spalten, Filterzeile umbricht sauber |
| `1920x1080-dashboard-dark-aurora.png` | OK | 6 Karten in Zeile, alle Bereiche sichtbar |
| `1920x1080-modules-dark-aurora.png` | OK | 6 Spalten, sauber ausgerichtet |
| `940x740-dashboard-dark-aurora.png` | OK | Sidebar-Panel schmal, 2-spaltige Karten, kein Überlauf |
| `940x740-members-light-aurora.png` | OK | **P02-F05 behoben:** alle Spalten inkl. „Status“, „Letzte Aktivität“ und „Aktion“ sichtbar; lange Texte kürzen per Ellipsis, kein Abschneiden |

**P02-F05 (Tauri-Tabelle):** Ursache des Überlaufs war eine starre
Spaltenmindestbreite von zusammen ~1134 px bei gleichzeitigem `min-width:
860px` der Tabellenzeilen in einem `.table-card { overflow: hidden }`. Die
Mitgliedertabelle nutzt jetzt flexible `fr`-Spalten mit kleineren Mindestbreiten
und `min-width: 0` in einem 100-%-Container. Bei 1365×768 und 940×740 sind
alle Spalten sichtbar; lange Namen/IDs/Statuswerte werden per Ellipsis
gekürzt. Kein anderer Tauri-Screenshot zeigt einen Überlauf.

## Rust + GPUI (15)

| Datei | Ergebnis | Befund |
| --- | --- | --- |
| `1365x768-boosters-dark-rose.png` | OK | 16 Rollen inkl. Trenner, Spalten ausgerichtet |
| `1365x768-branding-light-abyss.png` | OK | Vorschau + Formular, Tags als Schalter, kein Überlauf |
| `1365x768-dashboard-dark-aurora.png` | OK | 3×2 Karten, Diagramm + Status, Ereignisse scrollbar |
| `1365x768-dashboard-dark-gold.png` | OK | wie oben, Gold konsistent |
| `1365x768-members-dark-gold.png` | OK | 500 Zeilen virtualisiert, alle Spalten inkl. „Akte“ sichtbar |
| `1365x768-modules-dark-abyss.png` | OK | 3 Spalten, Karten bündig, 33 von 33 |
| `1365x768-modules-dark-aurora.png` | OK | wie oben, Aurora konsistent |
| `1365x768-modules-error-light-ember.png` | OK | Fehlerkarte zentriert, „Erneut versuchen“ sichtbar |
| `1365x768-modules-light-ember.png` | OK | helles Theme, Kontraste gut |
| `1365x768-modules-scale125.png` | OK | 2 Spalten, Text größer, nichts abgeschnitten |
| `1365x768-modules-scale150.png` | OK | 1 Spalte, Text groß, Karte vollständig (Rest scrollbar) |
| `1920x1080-dashboard-dark-aurora.png` | OK | 3×2 Karten, Diagramm links, Status/Ereignisse rechts; links unter dem Diagramm Leerraum (Optik, kein Defekt) |
| `1920x1080-modules-dark-aurora.png` | OK | weiterhin 3 Spalten (Platz nicht voll genutzt), Karten bündig |
| `940x740-dashboard-dark-aurora.png` | OK | 2-spaltige Karten, Inhalt unten ab Falz (scrollbar), kein horizontaler Überlauf |
| `940x740-members-light-aurora.png` | OK | kompakte Spalten, alle Spalten inkl. „Akte“ sichtbar, gut lesbar |

## Zusammenfassung

- **45 von 45 Aufnahmen gesichtet.** Keine Überlappungen, keine unlesbaren
  Kontraste, keine abgeschnittenen Texte in Kernansichten. Der einzige
  frühere Befund (Tauri-Mitgliedertabelle, 2 Aufnahmen) ist mit P02-F05
  behoben und die 15 Tauri-Aufnahmen wurden neu geprüft.
- Electron: alle 15 OK (eine Aufnahme mit eingeklappter Sidebar im
  Fehlerzustand; Raster mit einzeln stehender 6. Dashboard-Karte bei
  1365×768).
- Tauri: alle 15 OK (nach P02-F05 neu erzeugt und vollständig geprüft).
- GPUI: alle 15 OK; keine Bilder/Emojis, 1920-Dashboard mit Leerraum links,
  1920-Module mit 3 Spalten.
- Keine produktiven Daten, keine Tokens, keine privaten Pfade in den Bildern
  (nur synthetische Namen/IDs ab `100000000000000000`).
