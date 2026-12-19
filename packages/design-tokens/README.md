# `@fhcc5/design-tokens` – P04-02 Design-Tokens

Werkzeugunabhängiges Token-Modul für FHCC 5.0. Alle Werte stammen aus dem
unveränderten Design-Master
(`design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html`,
SHA-256 `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d`).

## Inhalt

| Datei | Zweck |
| --- | --- |
| `src/generated/tokens.json` | Maschinenlesbare Tokens (Schemes, Basistokens, responsive Basistokens, kontextabhängige Tokens, Farb-Literale, Abstände, Radien, Schatten, Effekte, Typografie, Fokus, Bewegung, ausgeschlossene Altregeln) |
| `styles/tokens.css` | CSS-Variablen: 7 Schemes (`[data-fh-scheme="…"]`), Basistokens, responsive `--rail`-Werte, kontextabhängiges `--fh-label-scrim`, extrahierte Skalen (`--fh5-*`), `@font-face` DM Sans |
| `assets/fonts/` | DM Sans Regular/Bold, Originalbytes aus dem Master (TTF) |
| `src/index.ts` | Typisierte API und Hilfsfunktionen (`getSchemeCssVariables`, `getSchemeCssText`, …) |
| `THIRD-PARTY-NOTICES.md` | StarryNight/Shooting-Star-MIT-Hinweis, DM-Sans-OFL-1.1-Hinweis und Volltext |

Die vollständige Token-Matrix mit Zuordnung zu den Originalzeilen steht in
[`reports/phase-04/TOKEN-MATRIX.md`](../../reports/phase-04/TOKEN-MATRIX.md).

## Erzeugen und prüfen

```bash
node scripts/build-design-tokens.mjs          # neu aus dem Master erzeugen
node scripts/build-design-tokens.mjs --check  # Artefakte gegen den Master prüfen
node scripts/build-token-preview.mjs          # Token-Vorschau erzeugen
node scripts/check-design-tokens.mjs          # Chrome-Prüfung, Kontrast, Screenshots
```

Die Extraktion ist deterministisch und liest den Master nur. Das Modul ist in
P04-02 noch **nicht** in `apps/desktop` eingebunden; der Einbau folgt erst nach
F2-Freigabe (F5).

## Regeln

- Keine erfundenen Werte und keine visuellen Änderungen am Master.
- Keine Übernahme nicht erreichbarer Hellmodus-Regeln (A-03, A-09).
- Fehlende Feldtypen, Validierungen und Abhängigkeiten nach AUD-01 werden hier
  nicht ergänzt; das bleibt Phase 06.
- Schrift- und Theme-Lizenzhinweise dürfen nicht entfernt werden (A-07).
