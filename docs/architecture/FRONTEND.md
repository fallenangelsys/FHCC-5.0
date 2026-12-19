# FHCC 5.0 – Frontend-Architektur

Stand: Phase 03, technische Testoberfläche (React 19, TypeScript 7.1 im
Strict-Modus, Vite 7, React Router 7, Zod 4). Quellort: `apps/desktop/src/`.

## 1. Grundsätze

- **Striktes TypeScript:** `strict`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `noFallthroughCasesInSwitch`; Build bricht bei
  Typfehlern ab.
- **Keine fachliche Logik in der Oberfläche:** Die UI zeigt an, was Engine und
  Verträge liefern; sie erfindet keine Zustände, keine Discord-Daten und keine
  Erfolgsmeldungen.
- **Keine endgültige Gestaltung:** schlichte technische Oberfläche mit
  Systemschriften und neutralen Farben. Farben, Typografie, StarryNight,
  Animationen, Karten, Icons, Fensterleiste usw. sind ausdrücklich Phase 04
  (siehe `docs/FHCC-5.0-ENTWICKLUNGSPLAN.md`).
- **Zugriff nur über die Brücke:** `api/desktop.ts` kapselt alle
  `invoke`-Aufrufe und validiert jede Antwort mit Zod. Komponenten rufen nie
  `invoke` direkt auf und kennen keine Tokens oder Dateipfade.

## 2. Verzeichnisstruktur

```text
apps/desktop/src/
├── api/desktop.ts          # Tauri-Brücke + Zod-Validierung (Antworten/Eingaben)
├── state/
│   ├── context.tsx         # ApiContext
│   ├── EngineProvider.tsx  # Engine-Statusabfrage, Backoff, Reconnect, Instanz-Epoch
│   └── useResource.ts      # Ressourcen mit Generationsschutz (verspätete Antworten verwerfen)
├── components/
│   ├── ErrorBoundary.tsx   # Fehlergrenze je Ansicht (Scope = Route)
│   ├── ui.tsx              # Kleine Präsentationsbausteine (Pill, ResourceBlock, DataTable …)
│   └── WindowControls.tsx  # Minimieren/Maximieren/Vollbild/Tray/Beenden
├── pages/
│   ├── DashboardPage.tsx   # Systemzustand (Engine, Discord, Sitzung, synthetische Serverübersicht)
│   ├── ModulesPage.tsx     # Modulliste (33) + Moduldetail
│   ├── DiagnosticsPage.tsx # Teststeuerung (nur Test-Engine) + Diagnose + Stopp mit Bestätigung
│   ├── SettingsPage.tsx    # Konfigurationseditor (Entwurf vs. bestätigter Stand)
│   └── AboutPage.tsx       # Versionen, Testhinweis, Designgrenze
├── test/mockApi.ts         # Synthetischer API-Mock für Komponententests
├── App.tsx                 # Shell, Navigation, Router, Fehlergrenze, Skip-Link
├── main.tsx                # Einstiegspunkt
└── styles.css              # Technische Basisstile
```

Der Router ist ein `HashRouter` (`#/…`), damit die Anwendung unter dem
Tauri-Protokoll ohne Server-Rewrites funktioniert. Routen: `/`, `/modules`,
`/modules/:moduleId`, `/diagnostics`, `/settings`, `/about`, `*` (nicht
gefunden). `AppContent` ist ohne Router exportiert und in Tests mit
`MemoryRouter` verwendbar.

## 3. Zustandsmodell – strikte Trennung

| Zustandsart | Ort | Lebensdauer | Anmerkung |
| --- | --- | --- | --- |
| Lokaler UI-Zustand | `useState` in der jeweiligen Seite/Komponente | Komponentenlebensdauer | z. B. Bestätigungs-Checkbox, Meldungstexte, aufklappbare Details |
| Anwendungsinformationen | `EngineProvider.appInfo` (`AsyncResource`) | App-Laufzeit | Version/Protokoll/Plattform über `app_info` |
| Engine-Zustand | `EngineProvider.status`, `engineError`, `snapshot` | App-Laufzeit, Polling | einzige Quelle für Prozess-/Discord-/Datenfrische |
| Serverdaten (Übersicht, Module, Diagnose, Konfiguration) | `useResource` je Seite | Seitenlebensdauer | kein globaler Store, keine Duplikation |
| Ungespeicherte Formulardaten | lokaler `draft` in `SettingsPage` | Seitenlebensdauer | wird erst nach bestätigtem Speichern durch Serverstand ersetzt |
| Bestätigte Backend-Konfiguration | `confirmed` in `SettingsPage` (Serverantwort) | Seitenlebensdauer | Revision + Werte; einzige Quelle für „gespeichert“ |

Es gibt keinen globalen Zustandsspeicher für alle Daten. Die Engine-Statusabfrage
liegt zentral, weil sie von Shell, Dashboard, Fensterkontext und Fehleranzeige
gemeinsam benötigt wird.

## 4. Datenzugriff und Fehlerbehandlung

`createDesktopApi(invokeFn?)` kapselt 16 Kommandos. Jeder Aufruf:

1. validiert die Eingabe lokal (z. B. Konfigurationswerte, Testereignis,
   Shutdown-Bestätigung) und wirft bei Verstoß einen strukturierten Fehler
   (`CONFIG_VALIDATION`, `TEST_EVENT_INVALID`,
   `SHUTDOWN_CONFIRMATION_REQUIRED`) **ohne** Rust zu rufen;
2. ruft das Tauri-Kommando auf;
3. normalisiert Fehler in das gemeinsame Fehlermodell
   (`normalizeUnknownError`) – bekannte Codes behalten ihre Benutzertexte und
   Request-IDs;
4. validiert die Antwort mit dem passenden Zod-Schema (Envelope + Daten) und
   wirft bei Abweichung `ENGINE_BAD_RESPONSE` (bzw. `UI_BRIDGE_ERROR` für
   `app_info`).

`EngineProvider` fragt `getStatus` sofort und danach alle 2 s ab. Fehler
erhöhen den Abstand auf das 1,5-Fache (Minimum 2 s, Maximum 10 s, also
2 → 3 → 4,5 → 6,75 → 10 s); nach Erfolg wird auf 2 s zurückgesetzt und
`reconnectCount` erhöht. Ein Generationszähler verwirft verspätete Antworten
älterer Anfragen; ein Wechsel der `instanceId` erhöht `instanceEpoch` (Engine-
Neustart). Bei Fehlern nach zuvor gültigen Daten wird die Ressource `stale`
(„veraltet“) statt gelöscht; die Anzeige kennzeichnet Datenfrische explizit.

Weitere Ressourcen (`overview`, `modules`, `diagnostics`, `config`) werden mit
`useResource` geladen, sobald die Engine erreichbar ist; bei nicht erreichbarer
Engine bleiben sie `unknown` mit Begründung („Engine nicht erreichbar“) und
werden nicht als leer/erfolgreich dargestellt. `reload()` erhöht eine Nonce;
die Generationszählung verwirft veraltete Antworten.

**Fehlergrenzen:** `ErrorBoundary` umschließt den Routeninhalt
(`key={location.pathname}`), sodass ein Fehler in einer Ansicht Shell,
Navigation und andere Ansichten nicht abstürzen lässt. Die Grenze zeigt eine
verständliche Meldung, technische Details nur als Diagnose und bietet „Ansicht
erneut versuchen“ an.

**Unbekannte Werte:** `formatDuration`/`formatPercent`/`formatTimestamp`
liefern „Unbekannt“ statt 0/„–“; die synthetische Serverübersicht zeigt
`onlineCount: null` als „Unbekannt (nicht simuliert)“. Ein fehlender Wert wird
nie als `0` dargestellt.

## 5. Seiten

- **Systemzustand (`/`):** Statuszeile aus `StatusSnapshot` (z. B. „Engine
  aktiv – Discord getrennt“, „Engine gestoppt“, „Engine nicht kompatibel“),
  Datenfrische, Wiederverbindungszähler, Engine-Details (PID, Version,
  Protokoll, Laufzeit, Instanz-ID, letzte Antwort), synthetische
  Serverübersicht (Mitglieder 72, Online unbekannt, Kanäle 12), Sitzungszustand
  der Oberfläche, Hinweis zur Trennung Engine/Discord. Buttons: „Status
  aktualisieren“, Fenstersteuerung.
- **Module (`/modules`, `/modules/:moduleId`):** vollständige 33er-Registry
  aus `@fhcc5/contracts` (Name, ID, Klasse, Kategorie) kombiniert mit den
  Laufzeitzuständen der Engine. Anzeige „Nicht implementiert (Phase 03)“,
  „Nicht unterstützt“, Aktivierung „Unbekannt“ – nie „Aktiviert“ oder
  „Läuft“. Detailseite zeigt Metadaten, Konfigurationsschema (leer), Rechte,
  Abhängigkeiten („Keine Abhängigkeiten modelliert“) und Laufzeitzustand.
- **Diagnose (`/diagnostics`):** Engine-Diagnose (PID, Laufzeit, RSS,
  Node-Version, Datenverzeichnis, Logdatei), letzte Testereignisse,
  Teststeuerung mit 7 Testereignissen (nur synthetische Test-Engine) und
  kontrolliertem Stoppen: Der Stopp-Button bleibt deaktiviert, bis die
  Bestätigungs-Checkbox gesetzt ist; gesendet wird `STOP_TEST_ENGINE`.
- **Einstellungen (`/settings`):** Editor für Sprache (`de`/`en`), „Fenster
  schließen blendet in den Tray aus“ und `startEngineWithUi` (in Phase 03 fest
  `false`, nicht aktivierbar, weil die Engine nie automatisch startet) sowie
  Modul-Aktivierungsliste (Entwurf; als „nicht wirksam in Phase 03“
  gekennzeichnet). „Gespeicherter Stand“ zeigt Revision, Zeitpunkt und Werte;
  „Entwurf“ ist separat. Speichern sendet `expectedRevision` + Entwurf; Erfolg
  wird **nur** nach bestätigter Antwort mit neuer Revision angezeigt und
  übernimmt die bestätigten Werte in den Entwurf. Fehler (Validierung,
  Konflikt, beschädigt, Speicherfehler) lassen den Entwurf unangetastet und
  zeigen eine klare Meldung; bei Konflikt gibt es „Aktuellen Stand neu laden“.
- **Über (`/about`):** App-Version, Protokollversion, Plattform, Testhinweis,
  Designgrenze (Phase 04), Lizenzstatus „nicht gewählt (UNLICENSED)“, keine
  produktive Nutzung.
- **Fenstersteuerung (Shell):** „Minimieren“, „Maximieren / Wiederherstellen“,
  „Vollbild“, „Fenster schließen (Tray)“, „Anwendung beenden“ mit
  Zweiklick-Bestätigung („Beenden bestätigen (nur Oberfläche)“). Ein Hinweis
  stellt klar, dass keine dieser Aktionen die Engine stoppt.

## 6. Tastaturnavigation und Barrierefreiheit (Grundlage)

- Skip-Link „Zum Inhalt springen“ auf `#main-content`, `main` mit
  `tabIndex={-1}`.
- Semantische Navigation (`nav` mit `aria-label`), Links, Tabellen mit
  `caption`/Spaltenköpfen, Formularelemente mit `<label>`, Statusmeldungen mit
  `role="status"`/`role="alert"`, Fehlergrenze mit `role="alert"`.
- Alle interaktiven Elemente sind per Tastatur erreichbar (native Buttons,
  Selects, Checkboxen, Links); Fokusreihenfolge folgt der DOM-Reihenfolge.
- Die endgültige visuelle Gestaltung und ein vollständiger Accessibility-Audit
  folgen in Phase 04.

## 7. Tests

- `src/api/desktop.test.ts`: Schema-Validierung, Fehlerabbildung,
  Eingabevalidierung ohne invoke, ungültige Antworten.
- `src/state/EngineProvider.test.tsx`: Offline→Reconnect, verspätete
  Antworten (Out-of-Order), Instanzwechsel/Epoch, `stale`-Markierung.
- `src/App.test.tsx`: Offline-Bedienbarkeit, 33 Module mit ehrlichen
  Zuständen, Fehlergrenze, Moduldetail, Konfigurationsspeichern
  (Fehler/Konflikt/Erfolg erst nach Bestätigung), Teststeuerung mit
  Bestätigung, Trennung Schließen/Beenden/Engine-Stopp, simulierter Fehler.
- Alle Tests laufen mit Vitest + Testing Library + jsdom und synthetischem
  Mock (`test/mockApi.ts`); sie berühren weder Tauri noch Engine.

## 8. Grenzen

- Kein Design, keine Themes, keine Animationen, keine Diagramme/Charts.
- Keine Formularentwürfe über Seitenwechsel hinweg (Entwurf bewusst lokal).
- Keine i18n-Umschaltung zur Laufzeit: `general.language` ist ein
  gespeichertes Metadatum; die Testoberfläche bleibt deutsch.
- Die Konfigurationsmodul-Liste ist ein Entwurfs-/Speichermuster ohne
  fachliche Wirkung; Module bleiben nicht implementiert.
- Der `startEngineWithUi`-Schalter ist absichtlich auf `false` fixiert, um die
  Anforderung „UI startet Engine nie automatisch“ nicht durch Konfiguration
  aushebelbar zu machen.
