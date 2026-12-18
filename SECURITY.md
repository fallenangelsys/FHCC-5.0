# Security Policy – FHCC 5.0

Dieses Repository ist **öffentlich** und dient der Prüfung des
Entwicklungsstands durch Dritte und automatisierte Systeme. Es enthält nur
synthetische Testdaten und Dokumentation. Die produktive FHCC-Installation und
das bestehende FHCC-4.2-Projekt sind **nicht** Teil dieses Repositorys.

## 1. Niemals veröffentlichen

Folgende Inhalte dürfen nie in Dateien, Commits, Branches, Tags, Issues, Pull
Requests, Diskussionen, Wiki-Seiten, Release-Artefakten oder CI-Logs gelangen:

- Discord-Bot-Tokens und Discord-Benutzer-Tokens
- API-Schlüssel, Dashboard-Geheimnisse, OAuth-Client-Secrets
- `.env`-Dateien und jede andere Umgebungsdatei mit Werten
- verschlüsselte Zugangsdaten, DPAPI-Ablagen, `secrets.bin`, Keystores
- Sitzungsdateien (z. B. `*sitzung.json`, `*.session.json`, Cookies)
- produktive Datenbanken (`.sqlite`, `.sqlite3`, `.db`) und Backups
  (`.fhccbackup`, `.bak`, `.zip`, `.7z`)
- private Nachrichten, Verify-Protokolle, Mitgliederdaten, Voice-Logs
- private Laufzeitprotokolle, Crash-Dumps, Diagnoseexporte
- Zugangsdaten zu anderen Diensten (GitHub, Steam, Ollama, Cloud)
- unnötige private Systeminformationen (Benutzername, volle lokale Pfade,
  Hardware-Seriennummern, IP-Adressen)

## 2. Schutzmaßnahmen im Repository

| Maßnahme | Ort |
| --- | --- |
| Extensive `.gitignore` (Secrets, Datenbanken, Builds, Logs, private Daten) | `.gitignore` |
| Eigene Gitleaks-Regeln + Allowlist nur für synthetische Muster | `.gitleaks.toml` |
| Secret-Scan über Arbeitsbaum **und** Git-Historie | `scripts/secret-scan.mjs` |
| Zusätzliche Regeln ohne Gitleaks: verbotene Dateinamen, Binär- und Größenprüfung, Secret-Muster | `scripts/secret-scan.mjs` |
| Pre-Commit- und Pre-Push-Hook | `.githooks/pre-commit`, `.githooks/pre-push` |
| CI-Secret-Scan mit minimalen Rechten (`contents: read`) | `.github/workflows/ci.yml` |
| Keine Secrets in GitHub Actions, keine Schreibrechte für Workflows | Workflows |
| Repository-Tests für Struktur, Parität, Doku und Scanner | `tests/*.test.mjs` |

### Secret-Scan ausführen

```bash
npm run check:secrets                 # Arbeitsbaum + Historie
node scripts/secret-scan.mjs --staged # nur gestagte Änderungen (Hook)
node scripts/secret-scan.mjs --history
```

Der Scanner verwendet **Gitleaks**, wenn eine Binärdatei gefunden wird
(`gitleaks` im `PATH` oder `GITLEAKS_BIN`), und führt immer die eingebauten
Regeln aus. Ein Treffer bricht mit Exit-Code 1 ab. Die Allowlist ist eng
begrenzt: Sie erlaubt nur ausdrücklich als synthetisch markierte Muster
(`SYNTHETIC_…`, `EXAMPLE_…`, `TEST_…`) und die Dokumentation selbst. Die
Allowlist darf nicht erweitert werden, um einen echten Fund zu verstecken.

### Hooks aktivieren

```bash
node scripts/install-hooks.mjs   # setzt core.hooksPath auf .githooks
```

## 3. Umgang mit Zugangsdaten

- Der GitHub-Zugang wird über den vorhandenen Git Credential Manager des
  Owners genutzt; es werden keine Zugangsdaten in Dateien, Skripte oder Logs
  geschrieben.
- Für die Prototypen sind keine Zugangsdaten erforderlich. Sie enthalten keine
  Discord-Bibliothek und keine Netzwerkbefehle.
- Die Prototypen laden ausschließlich lokale, eingebettete synthetische Daten.

## 4. Sicherheitsmodell der Prototypen

| Prototyp | Isolierung |
| --- | --- |
| Electron | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, keine WebViews, Navigation nur `file://`, Permission-Requests abgelehnt, keine Netzwerkzugriffe |
| Tauri 2 | Minimale Capabilities, CSP ohne externe Quellen, kein Shell-/FS-/HTTP-Plugin, `withGlobalTauri` nur für lokale UI, keine Remote-Inhalte |
| GPUI | Natives Rust, keine Webinhalte, keine Netzwerk-Crates, stark eingeschränktes embedded WebView nicht integriert |

## 5. Bekannte Grenzen dieses Stands

- Es gibt noch keine Signatur oder geprüfte Update-Kette für FHCC 5.0; die
  Prototypen sind unsignierte Vergleichs-Builds und werden nicht installiert.
- Die Cloudflare-geschützte Discord-Support-Seite war aus der Kommandozeile
  nicht abrufbar; ihre Inhalte stammen aus der Websuche und sind im
  Quellenregister entsprechend markiert.
- Screenshots werden vor dem Commit gesichtet. Eine automatische
  OCR-Geheimnisprüfung von Bildern ist nicht eingerichtet; die Screenshots
  zeigen ausschließlich die synthetische Prototyp-Oberfläche.

## 6. Sicherheitsbefund melden

Befunde bitte **nicht** öffentlich als Issue mit Zugangsdaten oder
Exploit-Details posten. Stattdessen den Owner über GitHub (Konto
`fallenangelsys`) kontaktieren oder ein privates Security Advisory im
Repository öffnen. Bitte angeben: betroffene Datei/Version, Auswirkung,
Reproduktion mit synthetischen Daten. Keine echten Tokens oder Mitgliederdaten
anhängen.

## 7. Offizielle und inoffizielle Discord-Schnittstellen

Die Bestandsanalyse dokumentiert ausdrücklich, dass Teile der bestehenden
FHCC-Funktionen (erweiterte Discord-Infrastruktur, Account-Verwaltung mit
Benutzerkonten) **nicht offizielle** Discord-Zugriffswege verwenden. FHCC 5.0
entwickelt keine neuen solchen Verfahren. Eine spätere Entscheidung über deren
Ersatz oder Abschaltung trifft der Owner.
