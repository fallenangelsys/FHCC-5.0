# FHCC 5.0 – Modulsystem und zentrale Modulregistrierung

Stand: Phase 03. Quelle: `packages/contracts/src/modules.ts`,
`apps/desktop/src/pages/ModulesPage.tsx`, Engine-Route `/api/v1/modules`.

## 1. Grundsatz

Die bestehenden **33 fachlichen Module** aus der Funktionsmatrix bleiben als
funktionale Anforderungen erhalten. In Phase 03 werden sie **registriert, aber
nicht implementiert**. Die Registrierung enthält ausschließlich Metadaten und
den Erweiterungsvertrag – keine fachliche Logik, keine UI-Navigation und
keine erfundenen Laufzeitzustände. Laufzeitzustände liefert ausschließlich die
Engine; fehlende Werte bleiben ausdrücklich `unknown`.

**Advanced Discord** (inoffizielle Account-Grunddienste) ist bewusst **kein**
fachliches Modul und daher nicht in der Registry. Diese Owner-Entscheidung
wird nicht eigenmächtig geändert.

## 2. Umfang und Klassen

`MODULE_COUNT = 33`; Verteilung nach Klassen: **A = 7, B = 19, C = 1, F = 6**
(C = `boostRoles`, Booster-Rollen; F = Auto Responder, Custom Rich Presence,
Emoji-Verwaltung, Public-Call-Moderation, Rollen-Tausch, Steam Workshop).

Kategorien: `Support`, `Moderation`, `Community`, `Wirtschaft`,
`Automatisierung`, `Verwaltung`.

Alle Module sind in `MODULE_REGISTRY` eingefroren (`Object.freeze`) und
werden über `getModuleDescriptor(id)` bzw. `moduleCountByClass()` abgefragt.
Tests prüfen Eindeutigkeit, Vollständigkeit (33), Klassenzahlen und die
Abwesenheit von `advancedDiscord`.

## 3. Deskriptorvertrag

Jedes Modul kann langfristig definieren:

| Feld | Typ / Bedeutung | Phase-03-Wert |
| --- | --- | --- |
| `id` | stabile Modul-ID (camelCase, z. B. `boostRoles`) | gesetzt, 33 eindeutige IDs |
| `displayName` | Anzeigename | gesetzt |
| `description` | Beschreibung | gesetzt |
| `category` | Kategorie | gesetzt |
| `classification` | Klasse A/B/C/F (Fach-/Owner-Zuordnung) | gesetzt |
| `icon` | Icon-Schlüssel (kein Design; spätere Icon-Bibliothek) | gesetzt (z. B. `gem`, `ticket`) |
| `route` | UI-Route | `/modules/<id>` |
| `configSchema` | Konfigurationsschema (Schema-Version + Felder) | `{ schemaVersion: 1, fields: [] }` – noch keine Felder; Modulkonfiguration ist nicht aktiv |
| `permissions` | erforderliche Berechtigungen | `module.<id>.view`, `module.<id>.configure` (Namensraum vorbereitet, keine Durchsetzung in Phase 03) |
| `dependencies` | Modulabhängigkeiten | `[]` (keine Abhängigkeiten modelliert) |
| `implementationStatus` | Umsetzungsstand der Registry | `"registered_only"` |

Laufzeitzustände werden **nicht** im Deskriptor gespeichert, sondern über die
Engine bezogen (`ModuleRuntimeState`):

| Feld | Werte | Bedeutung in Phase 03 |
| --- | --- | --- |
| `moduleId` | Modul-ID | Zuordnung zur Registry |
| `serviceState` | `running`, `stopped`, `starting`, `error`, `not_implemented`, `unknown` | immer `not_implemented` |
| `availabilityState` | `available`, `not_supported`, `unknown` | immer `not_supported` |
| `activationState` | `active`, `inactive`, `unknown` | immer `unknown` (keine erfundene Aktivierung) |
| `storageState` | `ready`, `not_applicable`, `error`, `unknown` | immer `not_applicable` |
| `error` | `null` oder strukturierter Fehler | `null` |

Die Engine liefert diese Zustände für alle 33 IDs aus der Registry
(`/api/v1/modules`), inklusive Hinweis „Alle 33 Module sind registriert, aber
in Phase 03 nicht implementiert.“ Das Frontend zeigt die Registry-Tabelle mit
den Laufzeitzuständen zusammen; unbekannte Zustände erscheinen als
„Unbekannt“, nicht als „Aktiviert“ oder „Läuft“. Die Detailseite zeigt
Metadaten, Rechte, Abhängigkeiten, Konfigurationsschema und Laufzeitzustand.

## 4. Erweiterungsregeln

1. **Keine fachliche Logik in Navigationskomponenten.** Die Navigation in
   `App.tsx` kennt nur feste Hauptbereiche (`/`, `/modules`, `/diagnostics`,
   `/settings`, `/about`); Moduldetails werden generisch über
   `/modules/:moduleId` aus der Registry aufgelöst. Neue Module erfordern
   keinen Eingriff in die Hauptnavigation.
2. **Unabhängigkeit:** Jedes Modul soll später eigene Konfiguration,
   Berechtigungen, Abhängigkeiten, Dienst-/Aktivierungszustand und Fehler
   definieren. Die Registry ist die einzige Metadatenquelle; die Engine
   implementiert und meldet den Laufzeitzustand. UI und fachliche Logik
   bleiben getrennt.
3. **Erweiterung in späteren Phasen:** Ein neues/konkretisiertes Modul ergänzt
   Deskriptor (Konfigurationsschema, Berechtigungen, Abhängigkeiten,
   Route/Icon) in `packages/contracts` und die Engine-Implementierung; die
   Registry-Version wird bei Bedarf über die Vertragsversionierung geführt.
   Bis dahin bleibt `implementationStatus: "registered_only"`.
4. **Keine erfundenen Daten:** Die UI darf keine Modulzustände ableiten oder
   Standardwerte als aktiv darstellen. Fehlt die Engine, bleibt die
   Modulliste sichtbar (Registry ist lokal), die Laufzeitzustände fehlen mit
   Begründung „Engine nicht erreichbar“.
5. **Keine vollständige Umsetzung der 33 Module in Phase 03.** Die
   Konfigurationsseite erlaubt lediglich einen wirkungslosen Entwurf der
   Modul-IDs (`enabledIds`), klar gekennzeichnet als nicht wirksam.

## 5. Testnachweise

- `packages/contracts/test/contracts.test.ts`: 33 eindeutige IDs, Klassen
  A=7/B=19/C=1/F=6, `boostRoles` in C, kein `advancedDiscord`, Routen
  `/modules/<id>`, leere Abhängigkeiten, Konfigurationsschema-Version 1.
- `apps/engine/test/engine.test.ts`: `/api/v1/modules` liefert alle 33
  Zustände mit den ehrlichen Phase-03-Werten.
- `apps/desktop/src/App.test.tsx`: Modulliste mit 33 Zeilen und
  „Unbekannt“-Aktivierung; keine „Aktiviert“/„Läuft“-Anzeige; Detailseite
  `boostRoles` und „Modul nicht gefunden“.
- Praxis: Screenshots `*-modules.png` in drei Fenstergrößen und drei
  Zoomstufen sowie `1365x768-module-detail.png`.
