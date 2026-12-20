# FHCC 5.0 – Abnahmevorlage P04-04 Komponentenbibliothek

Stand: 20.12.2026 · Phase 04 · **Owner-Abnahme am 20.12.2026 erteilt
(Grundlage `d1dd798`)** · **PR #24 gemergt (Merge-Commit `10b7990`)** ·
**P04-05 und alle nachfolgenden Arbeitspakete gesperrt**

Bezug: [Owner-Abnahme](P04-04-OWNER-ABNAHME.md),
[Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md),
[Prüfbericht](P04-04-PRUEFBERICHT.md),
[Abnahmebericht](P04-04-ABNAHMEBERICHT.md),
[Prüfstand](P04-04-PRUEFSTAND.md),
[Owner-Entscheidungen](P04-04-OWNER-ENTSCHEIDUNGEN.md),
[Master-Abdeckung](P04-04-MASTER-ABDECKUNG.md),
[Zustandsmatrix](P04-04-ZUSTANDSMATRIX.md),
[Komponentenmatrix](KOMPONENTENMATRIX.md),
[Umfangsprüfung](P04-04-UMFANGSAUDIT.md),
[komponenten-checks.json](komponenten-checks.json),
[Kontrastrohdaten](P04-04-kontrastmessungen.json),
[Reproduzierbarkeit](P04-04-screenshot-repro.json),
[Git-Diff](P04-04-GIT-DIFF.patch) und
[Dateimanifest](P04-04-DATEIMANIFEST.json).

## 1. Gegenstand der Abnahme

Gegenstand ist ausschließlich **P04-04 – Komponentenbibliothek** auf dem
vorhandenen Review-Branch `feat/phase-04-p04-04-komponentenbibliothek`
(PR #24, Basis `main` = `c2ea925`; gemergt am 20.12.2026 als Merge-Commit
`10b7990bb27459e856c3f4c1f35e3b94182a8ec7`). Die Showcase-Route `/components`
ist eine technische Prüffläche; die Abnahme umfasst keine endgültige
App-Ansicht und keine späteren Arbeitspakete.

Grundlage der unabhängigen Gegenprüfung war der Head
`e700745543f075968a50604ff88cd536a9d1925c`. Die Gegenprüfung bestätigte
P04-04 technisch und benannte zwei redaktionelle Auflagen. Beide Auflagen
wurden auf demselben Branch ausschließlich in der Dokumentation umgesetzt:

1. **Zustandsproben:** Einheitlich **30 Zustandsproben je Theme** (26
   interaktive Proben: 9 Hover, 9 Fokus, 8 Aktiv; 4 Flyout-Proben: 2 Hover,
   2 Fokus) mit insgesamt **36 Zustandsmessungen je Theme** (11 Hover,
   11 Fokus, 10 Aktiv, 2 Flyout-Hover, 2 Flyout-Fokus). Je Theme ergeben
   sich damit **216 Messungen**: 162 Showcase, 5 Dialog, 13 Flyout und
   36 Zustandsmessungen; über sieben Themes sind das **7 × 216 = 1.512
   Messungen** (0 Fehler).
2. **Disabled-Beschreibung:** Button, Icon, Suche und Schalter nutzen
   `--fh-soft`/`--fh-on-panel-muted` mit `opacity: 1`. Tabs und Kategorien
   behalten ihren transparenten bzw. umgebenden Token-Hintergrund und setzen
   `color: var(--fh-on-panel-muted)` sowie `opacity: 1`. Alle
   Disabled-Positionen bestehen die Kontrastmessung.

Zusätzlich wurde der in der Gegenprüfung bemerkte Widerspruch in Prüfplan
VIS-02 anhand der Rohdaten korrigiert: je Theme 216 Messungen aus 162 Showcase,
5 Dialog, 13 Flyout und 36 Zustandsmessungen, insgesamt 1.512 über sieben
Themes.
Es wurden **keine** Änderungen an Anwendungscode, Design-Master,
Design-Tokens, Tests oder Prüfverfahren vorgenommen. Patch, Dateimanifest und
die betroffenen Berichte/Statusstellen wurden konsistent aktualisiert.

## 2. Bestätigte Nachweise

- **Befunde:** REV-01..REV-15, N-04..N-07 und BEO-01 sind einzeln geprüft;
  die redaktionellen Punkte zu REV-12/N-06 und zur Disabled-Beschreibung sind
  umgesetzt. Einzelstatus im [Abnahmebericht](P04-04-ABNAHMEBERICHT.md).
- **Owner-Entscheidungen:** Alle vier Punkte am 20.12.2026 verbindlich als
  Option A bestätigt (Fokus 3 px/Offset 2 px; tokenbasierte Disabled-Farben
  mit `opacity: 1`; sofortiges Schließen des Dialogs; BEO-01 mit Master-Token
  `--fh-action-ink`). Keine Token- oder Master-Änderung.
- **Lokale Prüfungen:** `components:check` 19/19; Vitest 103/103 (12
  P04-04-Tests); Node 30/30; Typecheck/Build/Verify grün;
  `check-component-reproducibility.mjs`: **16/16 Screenshots byte-identisch**;
  **1.512 Kontrastmessungen, 0 Fehler, kleinster Wert 4,5807:1 (Galaxy)**;
  BEO-01-Nichttextkontrast 6,54:1–14,37:1 (ein) / 8,00:1–11,06:1 (aus);
  Design-Master unverändert
  (`44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`,
  348.905 Bytes).
- **Erhalt der Grenzen:** Keine Änderung außerhalb des P04-04-Umfangs; PR #24
  wurde am 20.12.2026 nach Owner-Abnahme gemergt (Merge-Commit `10b7990`).
  CI-Nachweise: PR-Head `d1dd798` 6/6 erfolgreich, CI auf `main` 3/3
  erfolgreich (Details in [Owner-Abnahme](P04-04-OWNER-ABNAHME.md) und
  [Merge- und Abnahmebericht](P04-04-MERGE-ABNAHMEBERICHT.md)).

## 3. Weiter offene Auflagen (nicht Teil dieser Abnahme)

- **F3-FOLLOW-01/02** bleiben offen; F3-FOLLOW-03 ist umgesetzt.
- **VIS-01..VIS-08, S-01..S-06, ACC-01..ACC-12** (insb. Screenreader ACC-10,
  Zoom/Reflow ACC-11, vollständige App-Kontraste ACC-07), **F-01..F-24,
  R-01..R-06, P-01..P-08, T-01/T-02, SEC-10** sowie echte
  **Tauri-/WebView2-, DPI- und vollständige App-Prüfungen** bleiben auf
  App-Ebene offen.
- **P04-05 und alle nachfolgenden Arbeitspakete** bleiben bis zur
  ausdrücklichen Owner-Freigabe gesperrt; eine Freigabe von P04-04 umfasst
  keine Freigabe von P04-05+.

## 4. Entscheidung des Owners

**Entschieden am 20.12.2026:** Der Owner hat die ausdrückliche fachliche
Abnahme von P04-04 auf Grundlage des geprüften Stands
`d1dd798ed1bba6e50994181c69645db6a012add0` erteilt; Einzelheiten in
[P04-04-OWNER-ABNAHME.md](P04-04-OWNER-ABNAHME.md).

- [x] **F3-Abnahme für P04-04 erteilt** – auf Grundlage des geprüften Stands
  inklusive der umgesetzten redaktionellen Auflagen und der VIS-02-Korrektur;
  P04-05+ bleibt bis zur gesonderten Freigabe gesperrt.
- [ ] **F3-Abnahme für P04-04 mit Auflagen erteilt** – Auflagen bitte unten
  benennen.
- [ ] **F3-Abnahme für P04-04 nicht erteilt** – Gründe bitte unten benennen.

Auflagen/Gründe: keine über die erhaltenen offenen Prüfanforderungen und
F3-FOLLOW-01/02 hinaus.

**Owner:** Owner-Entscheidung im Chat vom 20.12.2026 · **Datum:** 20.12.2026

**Hinweis:** Die Abnahme ist in [P04-04-OWNER-ABNAHME.md](P04-04-OWNER-ABNAHME.md)
dokumentiert; PR #24 wurde als Merge-Commit
`10b7990bb27459e856c3f4c1f35e3b94182a8ec7` in `main` gemergt. Die Abnahme gilt
nur für P04-04 und nicht als vollständige App-, Barrierefreiheits- oder
Performance-Abnahme; P04-05+ bleibt gesperrt.
