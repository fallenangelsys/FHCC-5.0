# P04-04 – Commit- und Pull-Request-Plan (nicht ausgeführt)

Stand: 20.12.2026 · **Dieser Plan ist nicht ausgeführt.** Es wurde kein Commit,
kein Push und kein Pull Request angelegt. Vor jeder Ausführung ist eine
**gesonderte Owner-Autorisierung** erforderlich. P04-05 und alle nachfolgenden
Arbeitspakete bleiben gesperrt.

Ausgangspunkt: `main` = `c2ea925b115af58cc23719ecd6dc46913f1ebaed`.
Arbeitsbaum: lokale P04-04-Änderungen gemäß
[P04-04-UMFANGSAUDIT.md](P04-04-UMFANGSAUDIT.md) und
[P04-04-GIT-DIFF.patch](P04-04-GIT-DIFF.patch).

## 1. Vorgeschlagene Branch- und Commit-Struktur

Branch (Vorschlag): `feat/phase-04-p04-04-komponentenbibliothek` von
`c2ea925`. Drei logische Commits, damit Code, Nachweise und Dokumentation
getrennt prüfbar sind. Die Reihenfolge stellt sicher, dass jeder Commit
für sich baubar bleibt; die Nachweise werden im zweiten Commit ergänzt.

| Nr. | Commit-Nachricht (Vorschlag) | Enthaltene Pfade |
| --- | --- | --- |
| 1 | `feat(desktop): P04-04 zentrale Komponentenbibliothek und Showcase` | `apps/desktop/src/components/ui-kit/` (10), `apps/desktop/src/pages/ComponentsPage.tsx`, `apps/desktop/src/Komponenten.test.tsx`, `apps/desktop/src/App.tsx`, `apps/desktop/src/components/ui.tsx`, `apps/desktop/src/main.tsx`, `package.json`, `scripts/check-components.mjs` |
| 2 | `test(phase-04): P04-04 Prüfnachweise, Screenshots und Prüfstand` | `reports/phase-04/P04-04-PRUEFBERICHT.md`, `KOMPONENTENMATRIX.md`, `komponenten-checks.json`, `P04-04-kontrastmessungen.json`, `P04-04-MASTER-ABDECKUNG.md`, `P04-04-ZUSTANDSMATRIX.md`, `P04-04-BRIDGE-GRENZEN.md`, `P04-04-UMFANGSAUDIT.md`, `P04-04-COMMIT-PR-PLAN.md`, `P04-04-PRUEFSTAND.md`, `P04-04-GIT-DIFF.patch`, `P04-04-DATEIMANIFEST.json`, `reports/screenshots/komponenten/` (9 PNG, `manifest.json`, `index.html`) |
| 3 | `docs(phase-04): P04-04-Status und F3-FOLLOW-03 nachziehen` | `CHANGELOG.md`, `docs/FHCC-5.0-PHASE-04-PLAN.md`, `docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md`, `docs/FHCC-5.0-OFFENE-PUNKTE.md`, `docs/architecture/FRONTEND.md`, `docs/architecture/CONFIGURATION.md`, `reports/phase-04/P04-03-PRUEFBERICHT.md` |

Hinweise zu Commit 2:

- `P04-04-GIT-DIFF.patch` ist eine **Momentaufnahme** des Diffs ohne die
  Diff-Datei selbst und ohne das Manifest; `P04-04-DATEIMANIFEST.json`
  dokumentiert Größen/SHA-256 aller P04-04-Dateien (ohne sich selbst). Nach
  einem Commit ist der PR-Diff die maßgebliche Quelle; die Momentaufnahme
  nicht neu generieren, sonst wird sie self-referenziell.
- Die binären PNGs werden im Text-Patch nur als „Binary files differ“
  aufgeführt; ihre Inhalte stehen im Commit und sind über
  `reports/screenshots/komponenten/manifest.json` (SHA-256) sowie
  `P04-04-DATEIMANIFEST.json` gebunden.

## 2. Ausführungsschritte (erst nach Owner-Autorisierung)

```text
git switch -c feat/phase-04-p04-04-komponentenbibliothek c2ea925
git add apps/desktop/src/components/ui-kit apps/desktop/src/pages/ComponentsPage.tsx apps/desktop/src/Komponenten.test.tsx apps/desktop/src/App.tsx apps/desktop/src/components/ui.tsx apps/desktop/src/main.tsx package.json scripts/check-components.mjs
git commit -m "feat(desktop): P04-04 zentrale Komponentenbibliothek und Showcase"

git add reports/phase-04/P04-04-PRUEFBERICHT.md reports/phase-04/KOMPONENTENMATRIX.md reports/phase-04/komponenten-checks.json reports/phase-04/P04-04-kontrastmessungen.json reports/phase-04/P04-04-MASTER-ABDECKUNG.md reports/phase-04/P04-04-ZUSTANDSMATRIX.md reports/phase-04/P04-04-BRIDGE-GRENZEN.md reports/phase-04/P04-04-UMFANGSAUDIT.md reports/phase-04/P04-04-COMMIT-PR-PLAN.md reports/phase-04/P04-04-PRUEFSTAND.md reports/phase-04/P04-04-GIT-DIFF.patch reports/phase-04/P04-04-DATEIMANIFEST.json reports/screenshots/komponenten
git commit -m "test(phase-04): P04-04 Prüfnachweise, Screenshots und Prüfstand"

git add CHANGELOG.md docs/FHCC-5.0-PHASE-04-PLAN.md docs/FHCC-5.0-PHASE-04-PRUEFPLAN.md docs/FHCC-5.0-OFFENE-PUNKTE.md docs/architecture/FRONTEND.md docs/architecture/CONFIGURATION.md reports/phase-04/P04-03-PRUEFBERICHT.md
git commit -m "docs(phase-04): P04-04-Status und F3-FOLLOW-03 nachziehen"

git push -u origin feat/phase-04-p04-04-komponentenbibliothek
```

Hinweis: Falls die Repo-Konvention vor dem Push ein Rebase auf einen neueren
`main` verlangt, zuerst `git fetch`/`git rebase origin/main` und die Prüfungen
wiederholen. Kein Force-Push, kein Merge ohne Owner-Freigabe. Der
Secret-Scan-Hook (`check:secrets:staged`) ist vor jedem Commit auszuführen.

## 3. Pull-Request-Plan

- **Titel:** `P04-04 – Komponentenbibliothek (zentral, typisiert, 7 Themes,
  A-11-Kontrast, Showcase)`
- **Basis:** `main` bei `c2ea925` (oder aktueller freigegebener Stand nach
  Rebase); **Head:** `feat/phase-04-p04-04-komponentenbibliothek`
- **Labels (Vorschlag):** `phase-04`, `p04-04`, `needs-independent-review`
- **PR-Beschreibung (Kurzfassung):**
  - Umfang: zentrale `ui-kit`-Bibliothek, Showcase `/components`,
    `components:check` (13/13, 1.190 Kontrastpositionen, min. 4,58:1,
    9 Screenshots), 10 Komponententests, Komponentenmatrix, Prüfbericht,
    Prüfstand; F3-FOLLOW-03 in P04-03-Bericht/CONFIGURATION umgesetzt.
  - Nicht enthalten: P04-05+, IAM-/Core-/Modulkonzepte, produktive Aktionen,
    DB-Migration/-Optimierung, Design-Master-Änderung.
  - Offen und ausdrücklich nicht beansprucht: unabhängige Kontrolle und
    Owner-Abnahme der Komponenten; F3-FOLLOW-01/02; VIS-01..VIS-08,
    ACC-01..ACC-12, P-01..P-08 auf App-Ebene; T-01/T-02; echte
    Tauri-/WebView2-Prüfung; P04-05+ gesperrt.
  - Nachweise: Link auf `P04-04-PRUEFBERICHT.md`, `P04-04-PRUEFSTAND.md`,
    `P04-04-GIT-DIFF.patch`, `P04-04-DATEIMANIFEST.json` und
    `reports/screenshots/komponenten/index.html` (im Repo-PR relativ).
  - Testkommandos für Reviewer:
    `npm run typecheck`, `npm run test:unit`, `npm run components:check`,
    `npm run theme:check` (danach erzeugte Theme-Dateien nicht committen),
    `npm run verify`.
- **Reviewer-Checkliste (Vorschlag):**
  1. Diff gegen `c2ea925` nur mit erlaubten Pfaden; Master-Hash unverändert.
  2. `P04-04-GIT-DIFF.patch`/Manifest gegen den PR-Diff stichprobenartig
     abgleichen (inkl. 9 PNGs + Hashes).
  3. Komponentenquellen, 10 Tests, Skript und `komponenten-checks.json`
     vollständig; Showcase ist keine endgültige Ansicht.
  4. Master-Abdeckung und Zustandsmatrix je Komponente prüfen, insbesondere
     dokumentierte Abweichungen/offene Befunde N-01..N-03 sowie die
     Prüfstandsbefunde N-04..N-07.
  5. Kontrast-Rohdaten: 1.190 Messungen = 7 × 170; Verteilung 1.064/35/91;
     0 Fehler; min. 4,58:1; Methodengrenzen (Showcase-Positionen,
     Endzustände, keine Hover-Zwischenstände).
  6. Bridge-Grenzen gegenüber Tauri/WebView2 anerkennen; kein Ersatz für
     T-01/T-02, Screenreader, echte App-Prüfung.
  7. Offene F3-FOLLOW-01/02, VIS-/ACC-/Performance-Auflagen nicht als
     erledigt behandeln; keine Selbstfreigabe; P04-05+ gesperrt.
  8. CI-Läufe nach Push prüfen (Expected: bestehende Workflows auf Ubuntu und
     Windows; `components:check` ist lokal, nicht Teil der CI, sofern der
     Workflow es nicht aufruft – kein CI-Nachweis vor Push).
- **Merge-Regel:** Nur nach unabhängiger Prüfung und ausdrücklicher
  Owner-Abnahme; dieser Plan enthält keine Merge-/Freigabeanweisung.

## 4. Status

**Nicht ausgeführt.** Kein Commit, kein Push, kein Pull Request. Dieser Plan
dient ausschließlich der Vorbereitung der unabhängigen Prüfung.
