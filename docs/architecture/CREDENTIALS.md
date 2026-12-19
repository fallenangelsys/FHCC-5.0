# FHCC 5.0 – Credential-Architektur (Phase 03)

Stand: Phase 03. In Phase 03 werden **keine** produktiven Zugangsdaten
verwendet, exportiert, rotiert oder veröffentlicht. Alle praktischen Tests
nutzen ausschließlich synthetische Geheimnisse (z. B. erkennbar synthetische
Teststrings). Die produktive FHCC-4.2-Installation bleibt unverändert.

## 1. Bestehende FHCC-4.2-Lösung (nur lesend untersucht)

Die bisherige Lösung speichert Zugangsdaten benutzergebunden auf dem
Windows-Rechner; die Anwendung läuft im angemeldeten Benutzerkonto. Für
FHCC 5.0 wird dieses Prinzip beibehalten: **Windows DPAPI im
`CurrentUser`-Scope** mit anwendungsbezogener Entropie, UI verboten. Eine
Ablage in Klartextdateien, `.env`-Dateien oder im Repository ist
ausgeschlossen. Eine produktive Migration bestehender Credentials ist nicht
Teil von Phase 03; die spätere Übernahme ist im Migrationsplan beschrieben.

## 2. Gewählte Architektur

```mermaid
flowchart LR
  subgraph EngineProc["Engine-Prozess (Benutzerkonto, Node.js)"]
    CredUse["später: Credential-Nutzung\n(z. B. Discord-Client, Halo)"]
  end
  subgraph Native["Desktop-Client (Tauri/Rust, Benutzerkonto)"]
    DPAPI["dpapi.rs\nCryptProtectData / CryptUnprotectData\nCurrentUser, UI verboten, App-Entropie"]
  end
  Store[("Benutzergebundener Speicher\n%LOCALAPPDATA%\\FHCC-5.0\\…\nDPAPI-Chiffrat + Metadaten")]
  UI["React-Frontend"] -- "nie Credentials, nie Token" --> Native
  EngineProc -- "später: entschlüsseln über native Brücke oder eigenen\nDPAPI-Aufruf im selben Benutzerkontext" --> DPAPI
  DPAPI --> Store
```

**Kernentscheidungen:**

1. **Windows DPAPI, Scope `CurrentUser`.** Geheimnisse werden mit
   `CryptProtectData` verschlüsselt und mit `CryptUnprotectData` nur für
   dasselbe Windows-Benutzerkonto lesbar. `CRYPTPROTECT_UI_FORBIDDEN` ist
   gesetzt, damit nie ein UI-Dialog erscheint. Zusätzliche App-Entropie
   (`ENTROPY` in `dpapi.rs`) bindet das Chiffrat an FHCC 5.0; sie ist kein
   Geheimnis, sondern eine Domänentrennung.
2. **Benutzerbindung und Hintergrunddienst.** Die Engine läuft als separater
   Prozess **im selben angemeldeten Benutzerkonto** (Entscheidung in
   [PROCESS-LIFECYCLE.md](PROCESS-LIFECYCLE.md)). Dadurch kann sie später
   DPAPI-`CurrentUser`-Geheimnisse entschlüsseln – anders als ein
   Windows-Dienst unter System-/Dienstkonto. Ein Dienstbetrieb ohne
   Benutzeranmeldung würde eine gesonderte Credential-Strategie erfordern
   (z. B. Dienstkonto + `LocalMachine`-Scope + gehärtete ACLs) und ist nicht
   Teil von Phase 03.
3. **Schutz vor dem Frontend.** Das React-Frontend erhält niemals
   Credentials, Entschlüsselungsfunktionen oder den Engine-Token. Es gibt kein
   Tauri-Kommando, das Geheimnisse liefert oder entschlüsselt. Die spätere
   Nutzung erfolgt ausschließlich in der Engine bzw. über eine eng begrenzte
   native Funktion, die nur die Engine aufrufen kann (nicht das WebView).
4. **Sichere Übergabe an die Engine.** Für Phase 05+ vorgesehen: Die Engine
   liest das DPAPI-Chiffrat selbst aus einer benutzergebundenen Datei und
   entschlüsselt es über einen dedizierten nativen Helfer (Rust-Bibliothek
   oder signiertes Hilfsmodul) im selben Benutzerkontext; der Klartext bleibt
   im Engine-Prozessspeicher und wird nie über HTTP, Tauri-IPC oder Logs
   übertragen. Alternativ kann die Engine DPAPI direkt über eine schmale
   native Node-Erweiterung nutzen; die Entscheidung fällt in Phase 05 nach
   einem Vergleich der Angriffsfläche. In Phase 03 ist nur die
   DPAPI-Grundfunktion im Rust-Client implementiert und getestet.
5. **Schutz vor Auslesen durch das Frontend.** Es gibt keine Anzeige von
   Tokens in der Oberfläche (auch nicht maskiert als „letzte 4 Zeichen“).
   Diagnose zeigt nur Metadaten wie „Credential vorhanden: ja/nein“,
   „zuletzt aktualisiert“ – niemals Werte. Fehlermeldungen nennen nur
   Fehlercodes (z. B. `CREDENTIAL_MISSING`, `CREDENTIAL_CORRUPT`), keine
   Klartextwerte.

## 3. Implementierte DPAPI-Grundfunktion (Phase 03)

`apps/desktop/src-tauri/src/dpapi.rs`:

- `protect(plaintext) -> Result<Vec<u8>, String>`: `CryptProtectData` mit
  `CRYPTPROTECT_UI_FORBIDDEN`, App-Entropie, `CurrentUser` (Standard ohne
  `CRYPTPROTECT_LOCAL_MACHINE`).
- `unprotect(ciphertext) -> Result<Vec<u8>, String>`: `CryptUnprotectData`
  mit derselben Entropie; lehnt fremde/manipulierte Blobs ab (Fehler statt
  Panik).
- Nicht-Windows-Stubs liefern einen klaren Fehler (keine stille
  Klartext-Ablage).
- Kein Schlüsselmanagement im Frontend, keine Datei-Credentials, keine
  Umgebungsvariablen mit echten Geheimnissen.

**Tests (`cargo test`):** Roundtrip mit synthetischem Geheimnis,
Tamper-Erkennung (verändertes Chiffrat schlägt fehl), Ablehnung eines
fremden/ungültigen Blobs, leere Eingabe. Es werden keine echten Credentials
verwendet.

## 4. Fehlerbehandlung und Zustände

| Zustand | Erkennung | Verhalten (später) | Benutzeranzeige |
| --- | --- | --- | --- |
| Credential fehlt | kein Eintrag vorhanden | Modul/Dienst bleibt inaktiv, kein Absturz | „Zugangsdaten fehlen“ + Handlungsanweisung |
| Credential beschädigt | `CryptUnprotectData` schlägt fehl (Tamper, fremdes Konto, geänderte Entropie) | Eintrag wird nicht gelöscht, nicht überschrieben; Ersatz nur durch Owner-Aktion | „Zugangsdaten beschädigt – bitte neu hinterlegen“ |
| Falsches Benutzerkonto / anderes Profil | Entschlüsselung schlägt fehl | wie beschädigt; kein Klartext-Fallback | klare Meldung, keine Endlosschleife |
| Schreibfehler | Dateisystemfehler | kein Erfolg angezeigt, alter Eintrag bleibt | strukturierter Fehler mit Request-ID |
| Fehlende Berechtigung | OS-Fehler | kein Retry-Sturm | Diagnosehinweis |

Grundsatz: Keine Endlos-Wiederholung, keine Erfolgsmeldung ohne bestätigten
Speichervorgang, keine Geheimnisse in Fehlermeldungen, Logs oder Diagnose.

## 5. Schlüsselrotation und spätere Migration

- **DPAPI-Rotation:** DPAPI-Schlüssel werden von Windows je Benutzer
  verwaltet; eine „Rotation“ bedeutet hier, ein Geheimnis neu zu
  verschlüsseln (z. B. nach Verdacht oder bei Wechsel der App-Entropie in
  einer neuen Version). Vorgesehen: versionierte Chiffrat-Hülle
  `{version, algorithm: "dpapi-currentuser", blob, updatedAt}`. Eine neue
  Version kann alte Hüllen lesen und beim nächsten erfolgreichen Speichern
  neu verschlüsseln (fauler Upgrade-Pfad). Ein Fehlschlag lässt die alte
  Hülle unangetastet.
- **Credential-Migration FHCC 4.2 → 5.0:** Nur lesend und nur nach
  ausdrücklicher Owner-Freigabe: Die bestehenden Geheimnisse werden im
  Benutzerkontext entschlüsselt und in die neue Hülle verschlüsselt; dazwischen
  findet keine Übertragung an Frontend/Netz/Logs statt. Vorher wird ein
  Backup der alten Ablage erstellt (unverändert erhalten). Schlägt die
  Übernahme fehl, bleibt die Altinstallation vollständig funktionsfähig.
- **Discord-Token-Rotation** (später): Ein neuer Token wird ausschließlich in
  der Engine bzw. der nativen Credential-Schicht gesetzt; das Frontend sieht
  nur „Token vorhanden, zuletzt aktualisiert“. Ein Widerrufen/Ersetzen im
  Discord-Portal bleibt Owner-Aufgabe.
- **Keine produktiven Zugangsdaten in Phase 03:** weder exportiert noch
  rotiert noch veröffentlicht.

## 6. Offene Entscheidungen (Phase 05+)

1. Konkreter Übergabeweg Engine ↔ DPAPI: Rust-Helfer (Sidecar/CLI oder
   native Bibliothek mit N-API) vs. eigene schmale Node-Erweiterung. Kriterien:
   Angriffsfläche, Build-Aufwand (Rust-Toolchain ist durch Tauri vorhanden),
   Testbarkeit, Signierung.
2. Ob der `LocalMachine`-Scope für einen späteren Dienstbetrieb überhaupt
   benötigt wird (hängt von der Autostart-/Dienstentscheidung ab).
3. Ablageort der Chiffrat-Datei (unter `%LOCALAPPDATA%\FHCC-5.0\credentials\`
   mit Benutzer-ACL; zusätzliche ACL-Härtung auf den eigenen Benutzer).
4. Ob optional der Windows Credential Manager (generische Credentials) statt
   eigener Datei genutzt wird; DPAPI bleibt in beiden Fällen die
   Kryptobasis. Die Entscheidung wird als ADR in Phase 05 dokumentiert.
5. Anzeige-/Pflege-UI für Credentials (nur Status, kein Klartext) – Phase 04/05.
