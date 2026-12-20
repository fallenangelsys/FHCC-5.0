# P04-04 – Commit-, Push- und PR-Nachweis

Stand: 20.12.2026 · Branch:
`feat/phase-04-p04-04-komponentenbibliothek` (vorhandener P04-04-Review-Branch,
Ausgangsstand `ffe87d018169a77cc36084d7c16c4ff2237134e5`, Basis
`c2ea925b115af58cc23719ecd6dc46913f1ebaed`) · **PR #24 am 20.12.2026
nach Owner-Abnahme gemergt (Merge-Commit
`10b7990bb27459e856c3f4c1f35e3b94182a8ec7`).**

## 1. Freigabegrenzen

- Änderungen ausschließlich auf dem vorhandenen P04-04-Review-Branch.
- **Kein Merge, kein Auto-Merge, keine Selbstfreigabe, keine Änderung an
  Branch-Protection oder Repository-Einstellungen.**
- Keine Datenbankmigration, keine produktiven Discord-Aktionen, keine
  Änderungen außerhalb des autorisierten P04-04-Umfangs; P04-05+ gesperrt.
- Nach Vorlage der Nachweise wird angehalten; die unabhängige Gegenprüfung
  ist abgeschlossen, die ausdrückliche Owner-Entscheidung folgt.

## 2. Commit-Inhalt der Nachbesserung

Ein Nachbesserungs-Commit auf dem vorhandenen Branch bündelt die autorisierten
Korrekturen und Nachweise:

- Anwendung: `apps/desktop/src/components/ui-kit/{Overlay,DataDisplay,Button}.tsx`,
  `apps/desktop/src/components/ui-kit/ui-kit.css`,
  `apps/desktop/src/pages/ComponentsPage.tsx`,
  `apps/desktop/src/Komponenten.test.tsx`;
- Prüfwerkzeug/Tests: `scripts/check-components.mjs`,
  `scripts/check-component-reproducibility.mjs`,
  `scripts/lib/component-check-validation.mjs`,
  `tests/p04-04-component-check.test.mjs`;
- Nachweise: `reports/phase-04/P04-04-*.md`,
  `reports/phase-04/KOMPONENTENMATRIX.md`,
  `reports/phase-04/komponenten-checks.json`,
  `reports/phase-04/P04-04-kontrastmessungen.json`,
  `reports/phase-04/P04-04-screenshot-repro.json`,
  `reports/phase-04/P04-04-GIT-DIFF.patch`,
  `reports/phase-04/P04-04-DATEIMANIFEST.json`,
  `reports/screenshots/komponenten/` (16 PNG, `manifest.json`, `index.html`),
  `reports/screenshots/komponenten-owner-vergleich/` (6 PNG, `manifest.json`).

Vor dem Commit wird der Secret-Scan (`npm run check:secrets:staged`) und
`npm run verify` ausgeführt. `P04-04-GIT-DIFF.patch` ist eine Momentaufnahme
gegenüber `c2ea925` ohne sich selbst und ohne Manifest; das Manifest listet
Größen/SHA-256 der P04-04-Dateien ohne sich selbst.

## 3. Ausgeführte Git-Schritte

```text
git add <P04-04-Dateien>
npm run check:secrets:staged
git commit -m "fix(phase-04): P04-04 nach unabhängiger Kontrolle nachgebessert"
git push origin feat/phase-04-p04-04-komponentenbibliothek
```

Kein Force-Push, kein Rebase auf fremde Commits, kein Merge. Der genaue
Commit-Hash und der CI-Lauf werden in PR #24 und im Abschlussbericht im Chat
dokumentiert; der Ablauf und die Abgrenzung stehen in
[P04-04-PRUEFBERICHT.md](P04-04-PRUEFBERICHT.md) §10. Patch und Manifest sind
die Momentaufnahme des Arbeitsbaums vor diesem Commit.

**Folge-Commit zur erneuten Kontrolle (20.12.2026):** Die verbindlichen
Owner-Entscheidungen (Option A), der [Abnahmebericht](P04-04-ABNAHMEBERICHT.md)
und die Statusaktualisierungen werden auf demselben Branch dokumentiert und
automatisch per CI geprüft; erneut ohne Force-Push, ohne Merge und bei
unverändertem Draft-Status von PR #24.

**Redaktioneller Folge-Commit (20.12.2026):** Die beiden Auflagen aus der
unabhängigen Gegenprüfung von `e700745` werden ausschließlich in der
Dokumentation umgesetzt: Korrektur der Zustandsproben-Zahl auf 30
Zustandsproben mit 36 Zustandsmessungen je Theme und Präzisierung der
Disabled-Beschreibung für Tabs/Kategorien. Zusätzlich werden
[Abnahmevorlage](P04-04-ABNAHMEVORLAGE.md), Patch und Dateimanifest
aktualisiert. Keine Änderung an Anwendungscode, Design-Master, Design-Tokens,
Tests oder Prüfverfahren; derselbe Branch, kein Force-Push, PR #24 bleibt
Draft und ungemergt.

**Redaktioneller Abschluss-Commit (20.12.2026):** Der festgestellte
Widerspruch in Prüfplan VIS-02 wird anhand der Rohdaten korrigiert: je Theme
216 Messungen aus 162 Showcase, 5 Dialog, 13 Flyout und 36 Zustandsmessungen
aus 30 Zustandsproben, insgesamt 7 × 216 = 1.512 Messungen. Dabei werden
Abnahmevorlage, Patch und Dateimanifest aktualisiert; keine Änderung an
Anwendungscode, Design-Master, Design-Tokens, Tests oder Prüfverfahren;
derselbe Branch, kein Force-Push; PR #24 wurde später nach Owner-Abnahme
gemergt.

## 4. Pull Request #24

- **Status:** am 20.12.2026 nach ausdrücklicher Owner-Abnahme in `main`
  gemergt (Merge-Commit `10b7990bb27459e856c3f4c1f35e3b94182a8ec7`); keine
  Selbstfreigabe, keine Änderung an Branch-Protection oder Repo-Einstellungen.
- **Titel/Umfang:** P04-04 Komponentenbibliothek – Nachbesserung nach
  unabhängiger Kontrolle (N-04/N-05, REV-01..REV-15, BEO-01).
- **Nachweise im PR:** Verweis auf
  [P04-04-PRUEFBERICHT.md](P04-04-PRUEFBERICHT.md),
  [P04-04-PRUEFSTAND.md](P04-04-PRUEFSTAND.md),
  [P04-04-MASTER-ABDECKUNG.md](P04-04-MASTER-ABDECKUNG.md),
  [P04-04-OWNER-ENTSCHEIDUNGEN.md](P04-04-OWNER-ENTSCHEIDUNGEN.md),
  [P04-04-ABNAHMEBERICHT.md](P04-04-ABNAHMEBERICHT.md),
  [P04-04-ABNAHMEVORLAGE.md](P04-04-ABNAHMEVORLAGE.md),
  [P04-04-GIT-DIFF.patch](P04-04-GIT-DIFF.patch),
  [P04-04-DATEIMANIFEST.json](P04-04-DATEIMANIFEST.json),
  [P04-04-screenshot-repro.json](P04-04-screenshot-repro.json) und die
  Screenshot-Galerien.
- **Reviewer-Checkliste:**
  1. Diff gegen `c2ea925` nur mit erlaubten P04-04-Pfaden; Master-Hash
     unverändert; keine Token-/CI-/Repo-Änderung.
  2. `components:check` 19/19 und Repro-Protokoll 16/16 nachvollziehen;
     `P04-04-kontrastmessungen.json` 1.512 Positionen, 0 Fehler, min. 4,58:1,
     30 Zustandsproben je Theme (26 interaktive + 4 Flyout) mit 36
     Zustandsmessungen.
  3. Funktionsregressionen N-04/N-05/REV-01..07/REV-15 in Vitest- und
     Browserprüfung prüfen; Dialog/Flyout/Tabs/Tabelle/Liste/Suche.
  4. Master-Abweichungsmatrix und die verbindlich als Option A bestätigten
     Owner-Entscheidungen mit Vergleichsaufnahmen prüfen; BEO-01-Daten
     (6,54:1–14,37:1) bestätigen.
  5. Offene F3-FOLLOW-01/02, VIS-/ACC-/Performance-/Tauri-/WebView2-Auflagen
     und P04-05+-Sperre anerkennen; keine Selbstfreigabe.
  6. CI-Läufe für den gepushten Head prüfen; Owner-Abnahme erteilt und PR
     gemergt; CI auf `main` geprüft.

## 5. CI

Die bestehenden GitHub-Actions-Workflows prüfen Syntax/JSON/Lint/Docs/
Node-Tests/Typecheck/Vitest/Prozess/SQLite sowie Windows-Tauri;
`components:check` und `check-component-reproducibility.mjs` sind lokale
Prüfskripte und nicht Teil der CI. Der CI-Status des gepushten Head-Stands wird nach dem Push geprüft und im
Abschlussbericht im Chat sowie in PR #24 nachgewiesen. Der redaktionelle
Folge-Commit ändert nur Dokumentation, Patch und Manifest. Für den Merge-Commit
`10b7990` war die CI auf `main` erfolgreich (3/3 Checks); die
Owner-Abnahme ist in [P04-04-OWNER-ABNAHME.md](P04-04-OWNER-ABNAHME.md) und im
[Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md) dokumentiert.
