# Token-Matrix – P04-02 Design-Tokens

Generiert von `scripts/build-design-tokens.mjs` aus dem **unveränderten** Design-Master. Nicht von Hand bearbeiten.

- **Quelle:** `design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html`
- **SHA-256:** `44ee7baa41b8e5fb59b234344b49be9996b6c0f4d1a91bea61d3572f9fec202d` (348905 Bytes, 1281 Zeilen)
- **Modul:** `packages/design-tokens` (`@fhcc5/design-tokens`), CSS: `packages/design-tokens/styles/tokens.css`
- **Maschinenlesbar:** `packages/design-tokens/src/generated/tokens.json`, Nachweiskopie `reports/phase-04/design-tokens.json`
- **Grundsatz:** Keine erfundenen Werte, keine visuellen Änderungen. Fehlende Feldtypen/Validierungen/Abhängigkeiten laut AUD-01 bleiben offen und werden hier nicht erfunden.

## 1. Übersicht

| Gruppe | Anzahl | Quelle im Master |
| --- | ---: | --- |
| StarryNight-Schemes | 7 | JS `STARRY_SCHEMES` L1175, `FHCC_THEME_TOKENS` L1182; CSS L197 und L198–L204 |
| Farbwerte je Scheme | 23 `--spice-*` + 29 `--fh-*` = 52 | JS + CSS gegengeprüft, 0 Abweichungen |
| Farbwerte gesamt | 364 | 7 Schemes × 52 |
| Semantische Basistokens | 23 | effektive `:root`-Kaskade L37–L206 |
| Responsive Basistokens | 1 (2 Varianten) | `:root` in `@media` (L46/L47) |
| Kontextabhängige Tokens | 1 | Master-Definition/Overrides außerhalb der JS-Schemes (z. B. `--fh-label-scrim` L482–L484, Verwendung L494) |
| Farb-Literale im aktiven CSS | 53 | aktive CSS-Regeln inkl. kontextabhängiger Tokens (ohne Hellmodus) |
| Abstands-Skala (px) | 37 | `padding`, `gap`, `margin` |
| Fluid-Abstände (`clamp()`) | 6 | `padding`, `gap`, `margin` |
| Radien | 28 | `border-radius*` |
| Schatten | 17 | `box-shadow` |
| Effekte | 6 | `backdrop-filter`, `filter`, `text-shadow` |
| Schriftdateien | 2 | `@font-face` L35, 36 |
| Typografie-Größen / -Gewichte / Zeilenhöhen / Laufweiten | 35 / 9 / 13 / 13 | aktive CSS-Regeln |
| Fokus-Regeln | 12 | `:focus`, `:focus-visible`, `:focus-within` |
| Übergänge / Animationen / Keyframes | 17 / 23 / 10 | aktive CSS-Regeln |
| Dauer-Tokens / Easing-Werte | 21 / 3 | aus Übergängen/Animationen |
| JS-Bewegungsparameter | 9 | Meteore, Flyout, Resize, Motion-Toggle |
| Reduced-Motion-Regeln | 9 | `prefers-reduced-motion`, `data-motion=off` |
| Ausgeschlossene Hellmodus-Altregeln | 2 | L38, 54 |

## 2. StarryNight-Farbschemata (vollständig)

Alle 364 Farbwerte wurden doppelt aus dem Master gelesen: aus den JS-Objekten (L1175, L1182) und aus den CSS-Regeln (L197, L198–L204). Gegenprüfung: **0 Abweichungen**.

### 2.1 `--spice-*` (23 je Scheme)

| Token | Base | Cotton-candy | Forest | Galaxy | Orange | Sky | Sunrise | Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--spice-star` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFE234` | `#FFFFFF` | `#FFFFFF` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-star-glow` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFF3AD` | `#FFFFFF` | `#FFFFFF` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-shooting-star` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFF099` | `#FFFFFF` | `#FFFFFF` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-shooting-star-glow` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFCEA` | `#FFFFFF` | `#FFFFFF` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-main` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-main-elevated` | `#152238` | `#9F45B0` | `#011502` | `#9F45B0` | `#E69138` | `#6B94F5` | `#C49C48` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-card` | `#152238` | `#9F45B0` | `#011502` | `#9F45B0` | `#C37728` | `#6B94F5` | `#C49C48` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-sidebar` | `#142B44` | `#509BE1` | `#14442B` | `#B133C9` | `#E69138` | `#62CFF4` | `#F83D41` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-sidebar-alt` | `#000000` | `#FF71B2` | `#000000` | `#00076F` | `#000000` | `#1E48A9` | `#FFAE41` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-text` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFE4F2` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-subtext` | `#ADB5BD` | `#FFF4F4` | `#ADB5BD` | `#FFFFFF` | `#FFFFFF` | `#040A18` | `#E0E0E0` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-button-active` | `#FFF3C4` | `#D3E9FF` | `#9893DA` | `#FFF3C4` | `#E06666` | `#FFF3C4` | `#FFF3C4` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-button` | `#FFF3C4` | `#D3E9FF` | `#C4C6FF` | `#FFF3C4` | `#FBE39B` | `#FFF3C4` | `#FFF3C4` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-button-disabled` | `#000000` | `#FFFFFF` | `#000000` | `#939BB6` | `#000000` | `#000000` | `#000000` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-highlight` | `#191919` | `#A763B6` | `#191919` | `#9D00FF` | `#191919` | `#95B3F8` | `#191919` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-highlight-elevated` | `#152238` | `#7F78BE` | `#011502` | `#9D00FF` | `#E69138` | `#AAC2F9` | `#C49C48` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-shadow` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-selected-row` | `#FFFFFF` | `#FFA0AD` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#000000` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-misc` | `#7F7F7F` | `#7F7F7F` | `#DBF9F4` | `#7F7F7F` | `#F9F7DB` | `#7F7F7F` | `#7F7F7F` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-notification-error` | `#E22134` | `#E22134` | `#E22134` | `#E22134` | `#E22134` | `#E22134` | `#E22134` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-notification` | `#4687D6` | `#4687D6` | `#77BE80` | `#4687D6` | `#E69138` | `#4687D6` | `#4687D6` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-tab-active` | `#333333` | `#333333` | `#333333` | `#333333` | `#333333` | `#333333` | `#333333` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--spice-player` | `#181818` | `#181818` | `#181818` | `#181818` | `#181818` | `#181818` | `#181818` | JS L1175; CSS L197, L198/L199/L200/L201/L202/L203/L204 |

### 2.2 `--fh-*` (29 je Scheme)

| Token | Base | Cotton-candy | Forest | Galaxy | Orange | Sky | Sunrise | Quelle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `--fh-panel` | `#152238` | `#9F45B0` | `#011502` | `#9F45B0` | `#C37728` | `#6B94F5` | `#C49C48` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-raised` | `#131f32` | `#8f3e9e` | `#011302` | `#8f3e9e` | `#c9853e` | `#7a9ff6` | `#caa65a` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-row` | `#111c2e` | `#823990` | `#011102` | `#823990` | `#ce8f4f` | `#86a7f7` | `#cfae69` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-soft` | `#0f1828` | `#71317d` | `#010f01` | `#71317d` | `#d49e66` | `#96b3f8` | `#d5b97d` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-border` | `#FFFFFF29` | `#FFFFFF29` | `#FFFFFF29` | `#FFFFFF29` | `#080A1429` | `#080A1429` | `#080A1429` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-border-hover` | `#FFFFFF66` | `#FFFFFF66` | `#FFFFFF66` | `#FFFFFF66` | `#080A1466` | `#080A1466` | `#080A1466` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-on-panel` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#000000` | `#000000` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-on-panel-muted` | `#ADB5BD` | `#FFF4F4` | `#ADB5BD` | `#FFFFFF` | `#000000` | `#040A18` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-panel-accent` | `#85919e` | `#ffeaf3` | `#87a093` | `#f7eafa` | `#271e15` | `#202f34` | `#452929` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-panel-green` | `#89ffc8` | `#89ffc8` | `#89ffc8` | `#89ffc8` | `#0a4729` | `#0a4729` | `#0a4729` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-panel-green-bg` | `#123c28` | `#123c28` | `#123c28` | `#123c28` | `#d6fbe5` | `#d6fbe5` | `#d6fbe5` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-row-ink-inverse` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#080A14` | `#080A14` | `#080A14` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-button-ink` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-button-active-ink` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-page-ink` | `#FFFFFF` | `#000000` | `#FFFFFF` | `#FFE4F2` | `#FFFFFF` | `#FFFFFF` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-page-muted` | `#ADB5BD` | `#000000` | `#ADB5BD` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-page-green` | `#77f0ac` | `#000000` | `#77f0ac` | `#77f0ac` | `#77f0ac` | `#77f0ac` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-footer-ink` | `#ADB5BD` | `#000000` | `#ADB5BD` | `#FFFFFF` | `#000000` | `#040A18` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-hero-ink` | `#FFFFFF` | `#000000` | `#FFFFFF` | `#FFE4F2` | `#FFFFFF` | `#FFFFFF` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-hero-muted` | `#ADB5BD` | `#000000` | `#ADB5BD` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-action` | `#85919e` | `#ff9ac8` | `#87a093` | `#cf81de` | `#efb980` | `#99e0f8` | `#fb9698` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-action-hover` | `#707a85` | `#d681a8` | `#71867b` | `#ae6cba` | `#c99b6c` | `#81bcd0` | `#d37e80` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-action-pressed` | `#606872` | `#b86f90` | `#61736a` | `#955da0` | `#ac855c` | `#6ea1b3` | `#b56c6d` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-action-ink` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-action-hover-ink` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-action-pressed-ink` | `#FFFFFF` | `#000000` | `#FFFFFF` | `#FFFFFF` | `#000000` | `#000000` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-action-soft` | `#303d50` | `#b659b6` | `#213625` | `#ab53bb` | `#ce873d` | `#76a6f6` | `#d19b5b` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-action-soft-ink` | `#FFFFFF` | `#000000` | `#FFFFFF` | `#000000` | `#000000` | `#000000` | `#000000` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |
| `--fh-action-outline` | `#85919e` | `#ffeaf3` | `#87a093` | `#f7eafa` | `#271e15` | `#202f34` | `#452929` | JS L1182; CSS L197, L198/L199/L200/L201/L202/L203/L204 |

## 3. Semantische Basistokens

Effektive `:root`-Werte nach CSS-Kaskade (spätere gleichspezifische Deklaration gewinnt; Hellmodus ausgeschlossen). `Verwendungen` zählt `var(--…)` im Master.

| ID | Token | Wert | Quellzeile | Verwendungen |
| --- | --- | --- | --- | ---: |
| BASE-01 | `--rail` | `250px` | L37 | 1 |
| BASE-02 | `--warning` | `#f8cb77` | L37 | 0 |
| BASE-03 | `--ease` | `cubic-bezier(.2,.72,.24,1)` | L53 | 14 |
| BASE-04 | `--radius` | `22px` | L53 | 2 |
| BASE-05 | `--sky-glow` | `#a7a4ff` | L53 | 0 |
| BASE-06 | `--sky-star` | `#ddd8ff` | L53 | 0 |
| BASE-07 | `--base` | `var(--spice-main)` | L116 | 2 |
| BASE-08 | `--side` | `transparent` | L116 | 1 |
| BASE-09 | `--sky-grad` | `linear-gradient(180deg,var(--spice-sidebar-alt) 0%,var(--spice-sidebar) 100%)` | L117 | 3 |
| BASE-10 | `--panel` | `var(--fh-panel)` | L118 | 7 |
| BASE-11 | `--panel2` | `var(--fh-raised)` | L118 | 5 |
| BASE-12 | `--row` | `var(--fh-row)` | L118 | 14 |
| BASE-13 | `--ink` | `var(--spice-text)` | L119 | 13 |
| BASE-14 | `--muted` | `var(--fh-page-muted)` | L119 | 21 |
| BASE-15 | `--stroke` | `var(--fh-border)` | L119 | 25 |
| BASE-16 | `--hero` | `var(--fh-panel)` | L121 | 2 |
| BASE-17 | `--shadow` | `0 12px 35px #00000029` | L121 | 2 |
| BASE-18 | `--soft` | `var(--fh-soft)` | L121 | 13 |
| BASE-19 | `--green` | `#77f0ac` | L122 | 4 |
| BASE-20 | `--green-bg` | `#123c28` | L122 | 1 |
| BASE-21 | `--accent` | `var(--fh-panel-accent)` | L206 | 13 |
| BASE-22 | `--btn` | `var(--fh-action)` | L206 | 5 |
| BASE-23 | `--btn-hover` | `var(--fh-action-hover)` | L206 | 2 |

### 3.1 Responsive Basistokens (Medienabfragen)

Basistokens, die der Master innerhalb von `@media`-Regeln auf `:root` überschreibt. Werte unverändert; Kontext der Originalregel.

| ID | Token | Basiswert | Basiszeile | Kontext | Überschriebener Wert | Quellzeile |
| --- | --- | --- | ---: | --- | --- | ---: |
| RESP-01 | `--rail` | `250px` | L37 | `@media(min-width:1650px)` | `278px` | L46 |
| RESP-01 | `--rail` | `250px` | L37 | `@media(max-width:1150px)` | `212px` | L47 |

### 3.2 Kontextabhängige Tokens

Custom Properties außerhalb der JS-Schemes (23 + 29), die der Master in `:root` definiert und/oder per Scheme-Kontext überschreibt.

#### CTX-01 `--fh-label-scrim`

- **Standard:** `transparent` (L482, Selektor `:root`)

| Kontext | Selektor | Schemes | Wert | Quellzeile |
| --- | --- | --- | --- | ---: |
| – | `html:is([data-scheme="Galaxy"],[data-scheme="Orange"],[data-scheme="Sky"])` | `Galaxy`, `Orange`, `Sky` | `rgb(0 0 0 / 58%)` | L484 |

| Verwendung | Zeilen | Selektoren |
| --- | --- | --- |
| `background: var(--fh-label-scrim)` | L494 | `html:is([data-scheme="Galaxy"],[data-scheme="Orange"],[data-scheme="Sky"]) .sidebar .brand, html:is([data-scheme="Galaxy"],[data-scheme="Orange"],[data-scheme="Sky"]) #navigation, html:is([data-scheme="Galaxy"],[data-scheme="Orange"],[data-scheme="Sky"]) .crumb, html:is([data-scheme="Galaxy"],[data-scheme="Orange"],[data-scheme="Sky"]) .top-right .demo, html:is([data-scheme="Galaxy"],[data-scheme="Orange"],[data-scheme="Sky"]) .hero>div, html:is([data-scheme="Galaxy"],[data-scheme="Orange"],[data-scheme="Sky"]) .page-head>div, html:is([data-scheme="Galaxy"],[data-scheme="Orange"],[data-scheme="Sky"]) .group-title, html:is([data-scheme="Galaxy"],[data-scheme="Orange"],[data-scheme="Sky"]) .results-meta` (8 Selektoren) |

Verwendungen im Master: 1 · Kontextabhängiges Token außerhalb der JS-Schemes: Master-Definition in :root und bedingte Overrides je Scheme; Werte unverändert.

## 4. Typografie

### 4.1 Eingebettete Schriften

| ID | Datei | Familie | Gewicht | Format | Bytes | SHA-256 | Quelle | Lizenz |
| --- | --- | --- | --- | --- | ---: | --- | --- | --- |
| FONT-01 | `packages/design-tokens/assets/fonts/DMSans-Regular.ttf` | DM | 400 | truetype | 56344 | `20ccb90498d8ca511bb0be31a74eccd5f29fbe1161852ef72781b703929e98ec` | L35 | SIL Open Font License 1.1; Copyright 2014 The DM Sans Project Authors (https://github.com/googlefonts/dm-fonts); Version 4.004 |
| FONT-02 | `packages/design-tokens/assets/fonts/DMSans-Bold.ttf` | DM | 700 900 | truetype | 56268 | `3764a2ce62fa95596c3315c1a0ca379e7cf827ed397c97fc036925b9b20b74dc` | L36 | SIL Open Font License 1.1; Copyright 2014 The DM Sans Project Authors (https://github.com/googlefonts/dm-fonts); Version 4.004 |

- **Schriftfamilie im Fließtext:** `DM,system-ui,sans-serif` (L39, `font:15px/1.45 DM,system-ui,sans-serif`)
- **Lizenzhinweise:** vollständig in `packages/design-tokens/THIRD-PARTY-NOTICES.md` (StarryNight MIT, Shooting Star MIT, DM Sans SIL OFL 1.1).

### 4.2 Größen, Gewichte, Zeilenhöhen, Laufweiten

#### Größen (`font-size`) (35)

| ID | Wert | CSS-Variable | Vorkommen | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | ---: | --- |
| TYPO-SIZE-01 | `0` | `--fh5-font-size-01` | 2 | L102, L191 – z. B. `.nav-settings .motion-toggle` (L102); `.nav-settings .motion-toggle` (L191) |
| TYPO-SIZE-02 | `8px` | `--fh5-font-size-02` | 2 | L102, L191 – z. B. `.brand small` (L102); `.brand small` (L191) |
| TYPO-SIZE-03 | `9px` | `--fh5-font-size-03` | 1 | L59 – z. B. `.brand small` (L59) |
| TYPO-SIZE-04 | `10px` | `--fh5-font-size-04` | 4 | L40, L49, L104, L625 – z. B. `.brand small` (L40); `.demo` (L49); `.footer` (L104); `.bp-bot-label` (L625) |
| TYPO-SIZE-05 | `11px` | `--fh5-font-size-05` | 10 | L41, L42, L43, L274, L284, L400, L430, L618 – z. B. `.server small` (L41); `.nav-label` (L42); `.side-bottom small` (L42); `.demo` (L43); `.footer` (L43) … (10 Vorkommen) |
| TYPO-SIZE-06 | `12px` | `--fh5-font-size-06` | 32 | L39, L44, L45, L48, L49, L102, L188, L191, L208, L234, L242, L247, L252, L264, L268, L282, L285, L297, L305, L321, L325, L568, L597, L604, L628 – z. B. `small` (L39); `.metric-foot` (L44); `.line small` (L44); `.line-tail` (L44); `.status-index .meta` (L44) … (32 Vorkommen) |
| TYPO-SIZE-07 | `13px` | `--fh5-font-size-07` | 31 | L42, L43, L44, L45, L67, L69, L104, L181, L209, L241, L248, L259, L263, L299, L320, L397, L535, L570, L574, L593, L606, L626, L634, L635 – z. B. `.side-bottom strong` (L42); `.status` (L43); `.searchbtn` (L43); `.btn.small` (L44); `.metric small` (L44) … (31 Vorkommen) |
| TYPO-SIZE-08 | `14px` | `--fh5-font-size-08` | 9 | L41, L43, L44, L45, L62, L98, L309, L581 – z. B. `.server-logo` (L41); `.server strong` (L41); `.crumb` (L43); `.line strong` (L44); `.table` (L45) … (9 Vorkommen) |
| TYPO-SIZE-09 | `15px` | `--fh5-font-size-09` | 4 | L44, L48, L74, L99 – z. B. `.hero .status` (L44); `.nav-glyph` (L48); `.hero .btn` (L74); `.flyout-trail` (L99) |
| TYPO-SIZE-10 | `16px` | `--fh5-font-size-10` | 5 | L44, L66, L105, L279, L567 – z. B. `.hero p` (L44); `.chevron` (L66); `.brand strong` (L105); `.tile-text h3` (L279); `.bp-section-head h3,.bp-overview-grid h3` (L567) … (5 Vorkommen) |
| TYPO-SIZE-11 | `17px` | `--fh5-font-size-11` | 4 | L44, L102, L104, L251 – z. B. `.line-icon` (L44); `.brand strong` (L102); `.nav-settings .motion-toggle:before` (L104); `.category-mark` (L251) |
| TYPO-SIZE-12 | `18px` | `--fh5-font-size-12` | 8 | L39, L43, L191, L261, L267, L506, L508, L639 – z. B. `h3` (L39); `.iconbtn` (L43); `.nav-settings .motion-toggle:before` (L191); `.view-toggle button,.favorite-btn` (L261); `.group-title h2` (L267) … (8 Vorkommen) |
| TYPO-SIZE-13 | `19px` | `--fh5-font-size-13` | 4 | L44, L45, L99, L102 – z. B. `.mini-card h3` (L44); `.module-card h3` (L45); `.flyout-icon` (L99); `.nav-settings .motion-toggle:before` (L102) |
| TYPO-SIZE-14 | `20px` | `--fh5-font-size-14` | 7 | L47, L48, L59, L96, L509, L624, L639 – z. B. `.brand strong` (L47); `.brand strong` (L48); `.brand strong` (L59); `.flyout-head h2` (L96); `#close-flyout,.dialog .card-head>.iconbtn` (L509) … (7 Vorkommen) |
| TYPO-SIZE-15 | `21px` | `--fh5-font-size-15` | 3 | L44, L77, L276 – z. B. `.metric .symbol` (L44); `.card h2` (L77); `.favorite-btn` (L276) |
| TYPO-SIZE-16 | `22px` | `--fh5-font-size-16` | 2 | L257, L273 – z. B. `.module-searchbox>span` (L257); `.tile-top .module-glyph` (L273) |
| TYPO-SIZE-17 | `23px` | `--fh5-font-size-17` | 2 | L40, L96 – z. B. `.brand strong` (L40); `.flyout-head button` (L96) |
| TYPO-SIZE-18 | `24px` | `--fh5-font-size-18` | 3 | L45, L319, L616 – z. B. `.module-glyph` (L45); `.boost-hero h2` (L319); `.bp-avatar` (L616) |
| TYPO-SIZE-19 | `25px` | `--fh5-font-size-19` | 1 | L39 – z. B. `h2` (L39) |
| TYPO-SIZE-20 | `26px` | `--fh5-font-size-20` | 4 | L395, L401, L431, L582 – z. B. `.detail-headline .detail-icon` (L395); `.module-summary strong` (L401); `.module-summary strong` (L431); `.bp-asset-thumb` (L582) |
| TYPO-SIZE-21 | `29px` | `--fh5-font-size-21` | 1 | L44 – z. B. `.mini-card .large-glyph` (L44) |
| TYPO-SIZE-22 | `32px` | `--fh5-font-size-22` | 2 | L48, L295 – z. B. `.page-head h1` (L48); `.detail-headline .detail-icon` (L295) |
| TYPO-SIZE-23 | `33px` | `--fh5-font-size-23` | 2 | L48, L318 – z. B. `.metric strong` (L48); `.boost-hero .module-glyph` (L318) |
| TYPO-SIZE-24 | `35px` | `--fh5-font-size-24` | 2 | L104, L193 – z. B. `.hero h1` (L104); `.hero h1` (L193) |
| TYPO-SIZE-25 | `38px` | `--fh5-font-size-25` | 1 | L48 – z. B. `.hero h1` (L48) |
| TYPO-SIZE-26 | `40px` | `--fh5-font-size-26` | 1 | L44 – z. B. `.page-head h1` (L44) |
| TYPO-SIZE-27 | `44px` | `--fh5-font-size-27` | 2 | L47, L102 – z. B. `.hero h1` (L47); `.hero h1` (L102) |
| TYPO-SIZE-28 | `clamp(22px,6.8vw,33px)` | `--fh5-font-size-28` | 2 | L477, L479 – z. B. `.metric strong` (L477); `.metric strong` (L479) |
| TYPO-SIZE-29 | `clamp(23px,2.7vw,39px)` | `--fh5-font-size-29` | 1 | L298 – z. B. `.detail-headline h1` (L298) |
| TYPO-SIZE-30 | `clamp(27px,8vw,35px)` | `--fh5-font-size-30` | 2 | L477, L479 – z. B. `.hero h1` (L477); `.hero h1` (L479) |
| TYPO-SIZE-31 | `clamp(28px,3vw,44px)` | `--fh5-font-size-31` | 1 | L326 – z. B. `.boost-stats strong` (L326) |
| TYPO-SIZE-32 | `clamp(28px,3vw,45px)` | `--fh5-font-size-32` | 1 | L240 – z. B. `.module-summary strong` (L240) |
| TYPO-SIZE-33 | `clamp(29px,3vw,45px)` | `--fh5-font-size-33` | 1 | L44 – z. B. `.metric strong` (L44) |
| TYPO-SIZE-34 | `clamp(34px,4.0vw,68px)` | `--fh5-font-size-34` | 1 | L44 – z. B. `.hero h1` (L44) |
| TYPO-SIZE-35 | `clamp(35px,4.2vw,64px)` | `--fh5-font-size-35` | 2 | L73, L154 – z. B. `.hero h1` (L73); `.hero h1` (L154) |

#### Gewichte (`font-weight`) (9)

| ID | Wert | CSS-Variable | Vorkommen | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | ---: | --- |
| TYPO-WEIGHT-01 | `400` | `--fh5-font-weight-01` | 2 | L73 – z. B. `.hero p` (L73); `.hero .status` (L73) |
| TYPO-WEIGHT-02 | `500` | `--fh5-font-weight-02` | 2 | L573, L576 – z. B. `.bp-field-label small` (L573); `.bp-field small` (L576) |
| TYPO-WEIGHT-03 | `600` | `--fh5-font-weight-03` | 5 | L241, L325, L570, L585, L597 – z. B. `.module-summary span` (L241); `.boost-stats small` (L325); `.bp-field` (L570); `.bp-asset-name` (L585); `.bp-tag` (L597) … (5 Vorkommen) |
| TYPO-WEIGHT-04 | `650` | `--fh5-font-weight-04` | 2 | L248, L618 – z. B. `.category-btn` (L248); `.bp-presence,.bp-context` (L618) |
| TYPO-WEIGHT-05 | `700` | `--fh5-font-weight-05` | 24 | L40, L41, L42, L43, L44, L45, L67, L98, L181, L208, L209, L274, L297 – z. B. `.brand small` (L40); `.server-logo` (L41); `.nav-label` (L42); `.nav-btn` (L42); `.avatar` (L42) … (24 Vorkommen) |
| TYPO-WEIGHT-06 | `750` | `--fh5-font-weight-06` | 1 | L285 – z. B. `.tile-open` (L285) |
| TYPO-WEIGHT-07 | `800` | `--fh5-font-weight-07` | 5 | L240, L247, L321, L567, L625 – z. B. `.module-summary strong` (L240); `.category-rail h2,.detail-rail-title` (L247); `.snapshot-check` (L321); `.bp-section-head h3,.bp-overview-grid h3` (L567); `.bp-bot-label` (L625) … (5 Vorkommen) |
| TYPO-WEIGHT-08 | `850` | `--fh5-font-weight-08` | 1 | L616 – z. B. `.bp-avatar` (L616) |
| TYPO-WEIGHT-09 | `900` | `--fh5-font-weight-09` | 6 | L40, L44, L73 – z. B. `.brand strong` (L40); `.hero h1` (L44); `.hero .btn` (L44); `.page-head h1` (L44); `.metric strong` (L44) … (6 Vorkommen) |

#### Zeilenhöhen (`line-height`) (13)

| ID | Wert | CSS-Variable | Vorkommen | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | ---: | --- |
| TYPO-LINE-HEIGHT-01 | `.98` | `--fh5-line-height-01` | 2 | L40, L73 – z. B. `.brand strong` (L40); `.hero h1` (L73) |
| TYPO-LINE-HEIGHT-02 | `1` | `--fh5-line-height-02` | 12 | L44, L59, L66, L240, L257, L326, L504, L515, L523, L550, L598, L616 – z. B. `.metric strong` (L44); `.brand strong` (L59); `.chevron` (L66); `.module-summary strong` (L240); `.module-searchbox>span` (L257) … (12 Vorkommen) |
| TYPO-LINE-HEIGHT-03 | `1.04` | `--fh5-line-height-03` | 1 | L44 – z. B. `.hero h1` (L44) |
| TYPO-LINE-HEIGHT-04 | `1.08` | `--fh5-line-height-04` | 1 | L298 – z. B. `.detail-headline h1` (L298) |
| TYPO-LINE-HEIGHT-05 | `1.12` | `--fh5-line-height-05` | 1 | L44 – z. B. `.page-head h1` (L44) |
| TYPO-LINE-HEIGHT-06 | `1.15` | `--fh5-line-height-06` | 2 | L45, L624 – z. B. `.module-card h3` (L45); `.bp-profile-name strong` (L624) |
| TYPO-LINE-HEIGHT-07 | `1.2` | `--fh5-line-height-07` | 2 | L279, L625 – z. B. `.tile-text h3` (L279); `.bp-bot-label` (L625) |
| TYPO-LINE-HEIGHT-08 | `1.3` | `--fh5-line-height-08` | 1 | L567 – z. B. `.bp-section-head h3,.bp-overview-grid h3` (L567) |
| TYPO-LINE-HEIGHT-09 | `1.35` | `--fh5-line-height-09` | 5 | L345, L529, L535, L554, L556 – z. B. `.category-rail h2,.detail-rail-title` (L345); `.btn,.searchbtn,.tile-open,.iconbtn` (L529); `.nav-settings .motion-toggle .motion-label` (L535); `.module-summary>div>span:not(.summary-note)` (L554); `.category-count` (L556) … (5 Vorkommen) |
| TYPO-LINE-HEIGHT-10 | `1.4` | `--fh5-line-height-10` | 7 | L45, L350, L570, L597, L604, L618, L628 – z. B. `.input,select,textarea` (L45); `.category-rail .category-btn,.detail-rail .category-btn` (L350); `.bp-field` (L570); `.bp-tag` (L597); `.bp-tag-error` (L604) … (7 Vorkommen) |
| TYPO-LINE-HEIGHT-11 | `1.45` | `--fh5-line-height-11` | 1 | L39 – z. B. `body` (L39) |
| TYPO-LINE-HEIGHT-12 | `1.5` | `--fh5-line-height-12` | 6 | L45, L282, L568, L606, L626, L635 – z. B. `.notice` (L45); `.tile-text p` (L282); `.bp-section-head p,.bp-preview-note,.bp-note,.bp-section small,.bp-image-note` (L568); `.bp-errors` (L606); `.bp-secondary-name,.bp-description` (L626) … (6 Vorkommen) |
| TYPO-LINE-HEIGHT-13 | `1.55` | `--fh5-line-height-13` | 1 | L242 – z. B. `.module-summary .summary-note` (L242) |

#### Laufweiten (`letter-spacing`) (13)

| ID | Wert | CSS-Variable | Vorkommen | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | ---: | --- |
| TYPO-LETTER-SPACING-01 | `-.07em` | `--fh5-letter-spacing-01` | 1 | L44 – z. B. `.metric strong` (L44) |
| TYPO-LETTER-SPACING-02 | `-.068em` | `--fh5-letter-spacing-02` | 1 | L44 – z. B. `.hero h1` (L44) |
| TYPO-LETTER-SPACING-03 | `-.06em` | `--fh5-letter-spacing-03` | 1 | L73 – z. B. `.hero h1` (L73) |
| TYPO-LETTER-SPACING-04 | `-.05em` | `--fh5-letter-spacing-04` | 3 | L59, L240, L616 – z. B. `.brand strong` (L59); `.module-summary strong` (L240); `.bp-avatar` (L616) |
| TYPO-LETTER-SPACING-05 | `-.045em` | `--fh5-letter-spacing-05` | 2 | L40, L298 – z. B. `.brand strong` (L40); `.detail-headline h1` (L298) |
| TYPO-LETTER-SPACING-06 | `-.04em` | `--fh5-letter-spacing-06` | 2 | L39, L326 – z. B. `h1,h2,h3` (L39); `.boost-stats strong` (L326) |
| TYPO-LETTER-SPACING-07 | `-.035em` | `--fh5-letter-spacing-07` | 1 | L77 – z. B. `.card h2` (L77) |
| TYPO-LETTER-SPACING-08 | `-.03em` | `--fh5-letter-spacing-08` | 1 | L319 – z. B. `.boost-hero h2` (L319) |
| TYPO-LETTER-SPACING-09 | `-.025em` | `--fh5-letter-spacing-09` | 1 | L267 – z. B. `.group-title h2` (L267) |
| TYPO-LETTER-SPACING-10 | `.07em` | `--fh5-letter-spacing-10` | 1 | L69 – z. B. `.top-right .demo` (L69) |
| TYPO-LETTER-SPACING-11 | `.12em` | `--fh5-letter-spacing-11` | 1 | L42 – z. B. `.nav-label` (L42) |
| TYPO-LETTER-SPACING-12 | `.13em` | `--fh5-letter-spacing-12` | 1 | L40 – z. B. `.brand small` (L40) |
| TYPO-LETTER-SPACING-13 | `.16em` | `--fh5-letter-spacing-13` | 1 | L59 – z. B. `.brand small` (L59) |

#### Texttransformation (1)

| ID | Wert | CSS-Variable | Vorkommen | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | ---: | --- |
| TYPO-TRANSFORM-01 | `uppercase` | `--fh5-text-transform-01` | 1 | L42 – z. B. `.nav-label` (L42) |

#### Font-Kurzschreibweisen (`font`) (3)

| ID | Wert | CSS-Variable | Vorkommen | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | ---: | --- |
| TYPO-FONT-SHORTHAND-01 | `12px DM` | `--fh5-font-shorthand-01` | 1 | L43 – z. B. `kbd` (L43) |
| TYPO-FONT-SHORTHAND-02 | `15px/1.45 DM,system-ui,sans-serif` | `--fh5-font-shorthand-02` | 1 | L39 – z. B. `body` (L39) |
| TYPO-FONT-SHORTHAND-03 | `700 19px/1 DM,sans-serif` | `--fh5-font-shorthand-03` | 1 | L42 – z. B. `.nav-glyph` (L42) |

## 5. Abstände

Methode: Alle `padding*`-, `gap*`- und `margin*`-Deklarationen des aktiven CSS wurden gelesen. Pixel-Komponenten bilden die Abstands-Skala (`--fh5-space-*`); `clamp()`-Werte werden separat als Fluid-Tokens geführt. `0`, `auto` und `inherit` sind keine eigenen Tokens.

### 5.1 Pixel-Skala

| ID | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | --- |
| SPACE-01 | `-38px` | `--fh5-space-01` | L616 – z. B. `.bp-avatar` (L616) |
| SPACE-02 | `-32px` | `--fh5-space-02` | L639 – z. B. `.bp-avatar` (L639) |
| SPACE-03 | `1px` | `--fh5-space-03` | L187 – z. B. `.scheme-label` (L187) |
| SPACE-04 | `2px` | `--fh5-space-04` | L43, L248 – z. B. `kbd` (L43); `.category-btn` (L248) |
| SPACE-05 | `3px` | `--fh5-space-05` | L103, L193, L260, L625 – z. B. `.sidebar #navigation` (L103); `.hero` (L193); `.view-toggle` (L260); `.bp-bot-label` (L625) |
| SPACE-06 | `4px` | `--fh5-space-06` | L40, L43, L44, L45, L59, L69, L187, L234, L238, L260, L314, L340, L440, L580, L592, L608, L618 – z. B. `.brand` (L40); `.demo` (L43); `.mini-card p` (L44); `.pill` (L45); `.brand small` (L59) … (18 Vorkommen) |
| SPACE-07 | `5px` | `--fh5-space-07` | L42, L45, L48, L100, L187, L235, L283, L297, L320, L385, L452, L555, L597, L618 – z. B. `#navigation` (L42); `.setting p` (L45); `#navigation` (L48); `::picker(select)` (L100); `::picker(select)` (L100) … (15 Vorkommen) |
| SPACE-08 | `6px` | `--fh5-space-08` | L42, L43, L44, L45, L48, L103, L104, L187, L274, L279, L286, L288, L307, L308, L344, L378, L569, L596, L597, L623, L625 – z. B. `.nav-label` (L42); `kbd` (L43); `.list` (L44); `.tabs` (L45); `.tabs` (L45) … (25 Vorkommen) |
| SPACE-09 | `7px` | `--fh5-space-09` | L40, L42, L43, L44, L45, L49, L61, L62, L97, L207, L241, L272, L285, L299, L398, L427, L531, L532, L570, L586, L607, L626 – z. B. `.brand small` (L40); `.side-bottom` (L42); `.footer` (L43); `.page-head p` (L44); `.status-index` (L44) … (23 Vorkommen) |
| SPACE-10 | `8px` | `--fh5-space-10` | L40, L43, L44, L45, L48, L49, L67, L96, L104, L151, L181, L184, L191, L209, L253, L255, L256, L262, L266, L304, L307, L313, L321, L323, L494, L532, L572, L591, L597, L602, L615, L628, L634 – z. B. `.brand` (L40); `.status` (L43); `.iconbtn` (L43); `.demo` (L43); `.btn` (L44) … (40 Vorkommen) |
| SPACE-11 | `9px` | `--fh5-space-11` | L43, L44, L45, L48, L67, L100, L102, L184, L191, L248, L274, L285, L344, L399, L428, L636 – z. B. `.top-right` (L43); `.searchbtn` (L43); `.metric-foot` (L44); `.pill` (L45); `.topbar` (L48) … (17 Vorkommen) |
| SPACE-12 | `10px` | `--fh5-space-12` | L42, L43, L44, L45, L48, L62, L102, L104, L183, L191, L209, L247, L248, L283, L291, L344, L397, L404, L494, L595, L606, L608, L627, L628, L631 – z. B. `.nav-label` (L42); `.side-bottom` (L42); `.topbar` (L43); `.footer` (L43); `.card-head` (L44) … (38 Vorkommen) |
| SPACE-13 | `11px` | `--fh5-space-13` | L41, L42, L44, L45, L47, L103, L248, L256, L532 – z. B. `.server` (L41); `.server` (L41); `.nav-btn` (L42); `.hero .status` (L44); `.btn` (L44) … (13 Vorkommen) |
| SPACE-14 | `12px` | `--fh5-space-14` | L41, L42, L43, L44, L45, L48, L59, L67, L98, L100, L191, L237, L246, L253, L255, L262, L266, L269, L302, L304, L313, L393, L477, L552, L577, L579, L586, L591, L595, L606, L609, L623, L630, L638, L639 – z. B. `.server` (L41); `.nav-btn` (L42); `.nav-btn` (L42); `.iconbtn` (L43); `.searchbtn` (L43) … (48 Vorkommen) |
| SPACE-15 | `13px` | `--fh5-space-15` | L40, L42, L43, L45, L278, L287, L313, L321, L322, L628, L632 – z. B. `.brand` (L40); `.nav-label` (L42); `.side-bottom` (L42); `.searchbtn` (L43); `.tab` (L45) … (14 Vorkommen) |
| SPACE-16 | `14px` | `--fh5-space-16` | L44, L45, L48, L62, L98, L102, L103, L104, L247, L306, L317, L398, L427, L566, L570, L578 – z. B. `.hero .btn` (L44); `.status-index` (L44); `.mini-card` (L44); `.module-grid` (L45); `.fields` (L45) … (24 Vorkommen) |
| SPACE-17 | `15px` | `--fh5-space-17` | L44, L45, L104, L193, L287, L293, L608, L614 – z. B. `.grid4` (L44); `.notice` (L45); `.toast` (L45); `.metric` (L104); `.hero` (L193) … (9 Vorkommen) |
| SPACE-18 | `16px` | `--fh5-space-18` | L40, L44, L45, L47, L48, L96, L102, L103, L104, L287, L300, L316, L393, L591, L614, L639 – z. B. `.sidebar` (L40); `.sidebar` (L40); `.page-head` (L44); `.grid4` (L44); `.dashboard-grid` (L44) … (26 Vorkommen) |
| SPACE-19 | `17px` | `--fh5-space-19` | L44, L45, L48, L104, L270, L323 – z. B. `.btn` (L44); `.toolbar` (L45); `.hero` (L48); `.card` (L48); `.card` (L104) … (7 Vorkommen) |
| SPACE-20 | `18px` | `--fh5-space-20` | L45, L47, L101, L262, L294, L303, L313, L639 – z. B. `.tabs` (L45); `.embed-box` (L45); `.sidebar` (L47); `.content` (L47); `.grid4` (L101) … (11 Vorkommen) |
| SPACE-21 | `19px` | `--fh5-space-21` | L44, L45, L102, L103, L311, L607 – z. B. `.card-head` (L44); `.mini-card` (L44); `.module-card` (L45); `.toast` (L45); `.sidebar` (L102) … (8 Vorkommen) |
| SPACE-22 | `20px` | `--fh5-space-22` | L44, L45, L104, L237, L245, L291, L292, L307 – z. B. `.hero .btn` (L44); `.savebar` (L45); `.empty` (L45); `.embed-preview` (L45); `.content` (L104) … (10 Vorkommen) |
| SPACE-23 | `21px` | `--fh5-space-23` | L44 – z. B. `.metric` (L44) |
| SPACE-24 | `22px` | `--fh5-space-24` | L40, L44, L237, L238, L294, L322, L565 – z. B. `.sidebar` (L40); `.page-head` (L44); `.card` (L44); `.metric` (L44); `.mini-card` (L44) … (11 Vorkommen) |
| SPACE-25 | `23px` | `--fh5-space-25` | L46 – z. B. `.mini-card` (L46) |
| SPACE-26 | `24px` | `--fh5-space-26` | L40, L44, L45, L47, L48, L77, L265, L311, L316, L565 – z. B. `.sidebar` (L40); `.hero` (L44); `.dialog` (L45); `.hero` (L47); `.hero` (L48) … (10 Vorkommen) |
| SPACE-27 | `25px` | `--fh5-space-27` | L46 – z. B. `.card` (L46) |
| SPACE-28 | `26px` | `--fh5-space-28` | L43, L58, L104, L151, L237 – z. B. `.topbar` (L43); `.content` (L43); `.footer` (L43); `.sidebar` (L58); `.hero` (L104) … (7 Vorkommen) |
| SPACE-29 | `27px` | `--fh5-space-29` | L94 – z. B. `.flyout` (L94) |
| SPACE-30 | `28px` | `--fh5-space-30` | L94 – z. B. `.flyout` (L94) |
| SPACE-31 | `30px` | `--fh5-space-31` | L94 – z. B. `.flyout` (L94) |
| SPACE-32 | `32px` | `--fh5-space-32` | L44, L46, L71 – z. B. `.hero` (L44); `.content` (L46); `.hero` (L71) |
| SPACE-33 | `36px` | `--fh5-space-33` | L44 – z. B. `.hero` (L44) |
| SPACE-34 | `38px` | `--fh5-space-34` | L71 – z. B. `.hero` (L71) |
| SPACE-35 | `40px` | `--fh5-space-35` | L46 – z. B. `.hero` (L46) |
| SPACE-36 | `42px` | `--fh5-space-36` | L557 – z. B. `.metric>small` (L557) |
| SPACE-37 | `50px` | `--fh5-space-37` | L45 – z. B. `.empty` (L45) |

### 5.2 Fluid-Werte (clamp) (6)

| ID | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | --- |
| SPACE-FLUID-01 | `0 clamp(18px,3vw,60px)` | `--fh5-space-fluid-01` | L69 – z. B. `.topbar` (L69) |
| SPACE-FLUID-02 | `12px clamp(20px,3vw,60px) 25px` | `--fh5-space-fluid-02` | L70 – z. B. `.content` (L70) |
| SPACE-FLUID-03 | `19px clamp(18px,3vw,60px)` | `--fh5-space-fluid-03` | L58 – z. B. `.sidebar` (L58) |
| SPACE-FLUID-04 | `9px clamp(20px,3vw,60px)` | `--fh5-space-fluid-04` | L70 – z. B. `.footer` (L70) |
| SPACE-FLUID-05 | `clamp(16px,1.8vw,25px)` | `--fh5-space-fluid-05` | L564 – z. B. `.bp-module .detail-main>.card` (L564) |
| SPACE-FLUID-06 | `clamp(7px,2vw,18px)` | `--fh5-space-fluid-06` | L468 – z. B. `#webViewport` (L468) |

## 6. Radien

| ID | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | --- |
| RADIUS-01 | `0 10px 10px 0` | `--fh5-radius-01` | L45 – z. B. `.table td:last-child` (L45) |
| RADIUS-02 | `1px` | `--fh5-radius-02` | L40 – z. B. `.emblem:after` (L40) |
| RADIUS-03 | `5px` | `--fh5-radius-03` | L43, L45 – z. B. `kbd` (L43); `.embed-box` (L45) |
| RADIUS-04 | `6px` | `--fh5-radius-04` | L43, L598, L625 – z. B. `.demo` (L43); `.bp-tag-remove` (L598); `.bp-bot-label` (L625) |
| RADIUS-05 | `8px` | `--fh5-radius-05` | L45, L100, L261, L285 – z. B. `.pill` (L45); `select option` (L100); `.view-toggle button,.favorite-btn` (L261); `.tile-open` (L285) |
| RADIUS-06 | `9px` | `--fh5-radius-06` | L44, L99, L185, L597 – z. B. `.line-icon` (L44); `.flyout-icon` (L99); `.scheme-preview` (L185); `.bp-tag` (L597) |
| RADIUS-07 | `10px` | `--fh5-radius-07` | L44, L45, L96, L260, L583 – z. B. `.metric .symbol` (L44); `.tab` (L45); `.flyout-head button` (L96); `.view-toggle` (L260); `.bp-asset-thumb.wide` (L583) … (5 Vorkommen) |
| RADIUS-08 | `10px 0 0 10px` | `--fh5-radius-08` | L45 – z. B. `.table td:first-child` (L45) |
| RADIUS-09 | `11px` | `--fh5-radius-09` | L42, L43, L45, L209, L248, L628 – z. B. `.nav-btn` (L42); `.iconbtn` (L43); `.searchbtn` (L43); `.input,select,textarea` (L45); `#theme` (L209); `.category-btn` (L248) … (7 Vorkommen) |
| RADIUS-10 | `12px` | `--fh5-radius-10` | L41, L44, L45, L256, L494, L582, L591, L606 – z. B. `.server-logo` (L41); `.btn` (L44); `.line` (L44); `.progress` (L44); `.progress span` (L44); `.module-glyph` (L45) … (14 Vorkommen) |
| RADIUS-11 | `13px` | `--fh5-radius-11` | L62, L98, L273 – z. B. `.nav-btn` (L62); `.flyout-link` (L98); `.tile-top .module-glyph` (L273) |
| RADIUS-12 | `14px` | `--fh5-radius-12` | L41, L100 – z. B. `.server` (L41); `::picker(select)` (L100) |
| RADIUS-13 | `14px 14px 14px 4px` | `--fh5-radius-13` | L45 – z. B. `.bubble` (L45) |
| RADIUS-14 | `14px 14px 4px 14px` | `--fh5-radius-14` | L45 – z. B. `.bubble.member` (L45) |
| RADIUS-15 | `15px` | `--fh5-radius-15` | L44, L45, L304 – z. B. `.hero .btn` (L44); `.empty` (L45); `.toast` (L45); `.detail-save` (L304) |
| RADIUS-16 | `16px` | `--fh5-radius-16` | L45, L578 – z. B. `.tabs` (L45); `.bp-asset` (L578) |
| RADIUS-17 | `17px` | `--fh5-radius-17` | L307, L610 – z. B. `.admin-nav` (L307); `.bp-profile` (L610) |
| RADIUS-18 | `18px` | `--fh5-radius-18` | L45, L255 – z. B. `.module-card` (L45); `.module-controls` (L255) |
| RADIUS-19 | `19px` | `--fh5-radius-19` | L270 – z. B. `.module-tile` (L270) |
| RADIUS-20 | `20px` | `--fh5-radius-20` | L44, L45, L246, L274, L321, L616 – z. B. `.metric` (L44); `.switch` (L45); `.category-rail,.detail-rail` (L246); `.module-state` (L274); `.snapshot-check` (L321); `.bp-avatar` (L616) … (6 Vorkommen) |
| RADIUS-21 | `22px` | `--fh5-radius-21` | L45 – z. B. `.dialog` (L45) |
| RADIUS-22 | `23px` | `--fh5-radius-22` | L294 – z. B. `.detail-headline` (L294) |
| RADIUS-23 | `24px` | `--fh5-radius-23` | L88, L104, L237, L316 – z. B. `.dialog` (L88); `.hero` (L104); `.module-summary` (L237); `.boost-overview` (L316) |
| RADIUS-24 | `26px` | `--fh5-radius-24` | L44 – z. B. `.hero` (L44) |
| RADIUS-25 | `29px` | `--fh5-radius-25` | L94 – z. B. `.flyout` (L94) |
| RADIUS-26 | `30px` | `--fh5-radius-26` | L71 – z. B. `.hero` (L71) |
| RADIUS-27 | `50%` | `--fh5-radius-27` | L40, L42, L43, L45, L132, L137, L182, L243, L619 – z. B. `.emblem:before` (L40); `.avatar` (L42); `.dot` (L43); `.switch:after` (L45); `.starrynight-glow` (L132); `.shootingstar` (L137) … (9 Vorkommen) |
| RADIUS-28 | `var(--radius)` | `--fh5-radius-28` | L44, L76 – z. B. `.card` (L44); `.card,.metric,.module-card` (L76) |

## 7. Schatten und Effekte

### 7.1 Schatten (`box-shadow`)

| ID | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | --- |
| SHADOW-01 | `0 0 0 3px color-mix(in srgb,var(--green) 15%,transparent)` | `--fh5-shadow-01` | L43 – z. B. `.dot` (L43) |
| SHADOW-02 | `0 0 0 3px var(--soft)` | `--fh5-shadow-02` | L84 – z. B. `input:not(.switch):focus,textarea:focus,select:focus` (L84) |
| SHADOW-03 | `0 0 8px 2px var(--spice-star-glow)` | `--fh5-shadow-03` | L132 – z. B. `.starrynight-glow` (L132) |
| SHADOW-04 | `0 10px 25px #0003` | `--fh5-shadow-04` | L271 – z. B. `.module-tile:hover` (L271) |
| SHADOW-05 | `0 10px 28px #08071d35` | `--fh5-shadow-05` | L80 – z. B. `.module-card:hover` (L80) |
| SHADOW-06 | `0 15px 40px #0004` | `--fh5-shadow-06` | L45 – z. B. `.toast` (L45) |
| SHADOW-07 | `0 15px 40px #08071c55` | `--fh5-shadow-07` | L100 – z. B. `::picker(select)` (L100) |
| SHADOW-08 | `0 20px 70px #0006` | `--fh5-shadow-08` | L45 – z. B. `.dialog` (L45) |
| SHADOW-09 | `0 22px 65px #08061d65` | `--fh5-shadow-09` | L94 – z. B. `.flyout` (L94) |
| SHADOW-10 | `0 5px 16px #0e092237` | `--fh5-shadow-10` | L74 – z. B. `.hero .btn` (L74) |
| SHADOW-11 | `0 5px 16px #27196530` | `--fh5-shadow-11` | L83 – z. B. `.tab.active` (L83) |
| SHADOW-12 | `0 6px 15px #0003` | `--fh5-shadow-12` | L217 – z. B. `.nav-btn[aria-current=page]:hover,.nav-btn[aria-current=page][aria-expanded=true],.nav-btn[aria-expanded=true]:hover,.btn:not(.secondary):hover,.hero .btn:not(.secondary):hover,.tab.active:hover` (L217) |
| SHADOW-13 | `0 6px 18px #3a27c54d` | `--fh5-shadow-13` | L42 – z. B. `.nav-btn[aria-current=page]` (L42) |
| SHADOW-14 | `0 8px 15px #0003` | `--fh5-shadow-14` | L75, L82, L83, L166 – z. B. `.hero .btn:hover` (L75); `.btn:not(.secondary):hover` (L82); `.hero .btn:not(.secondary):hover` (L83); `.btn:not(.secondary):hover,.hero .btn:not(.secondary):hover,.tab.active:hover` (L166) |
| SHADOW-15 | `0 8px 18px #09071b26` | `--fh5-shadow-15` | L63 – z. B. `.nav-btn:hover,.nav-btn[aria-expanded=true]` (L63) |
| SHADOW-16 | `inset 0 0 0 2px var(--fh-panel-accent)` | `--fh5-shadow-16` | L180 – z. B. `.flyout-link[aria-pressed=true]` (L180) |
| SHADOW-17 | `var(--shadow)` | `--fh5-shadow-17` | L44 – z. B. `.hero` (L44); `.card` (L44) |

### 7.2 Effekte (`backdrop-filter`, `filter`, `text-shadow`)

| ID | Eigenschaft | Wert | CSS-Variable | Quellen (Zeilen, Beispiele) |
| --- | --- | --- | --- | --- |
| EFFECT-01 | `backdrop-filter` | `blur(10px)` | `--fh5-effect-01` | L71 – z. B. `.hero` (L71) |
| EFFECT-02 | `backdrop-filter` | `blur(12px)` | `--fh5-effect-02` | L76 – z. B. `.card,.metric,.module-card` (L76) |
| EFFECT-03 | `backdrop-filter` | `blur(14px)` | `--fh5-effect-03` | L88 – z. B. `.dialog::backdrop` (L88) |
| EFFECT-04 | `backdrop-filter` | `blur(16px)` | `--fh5-effect-04` | L92 – z. B. `.veil` (L92) |
| EFFECT-05 | `backdrop-filter` | `blur(22px)` | `--fh5-effect-05` | L94 – z. B. `.flyout` (L94) |
| EFFECT-06 | `backdrop-filter` | `blur(4px)` | `--fh5-effect-06` | L45 – z. B. `.dialog::backdrop` (L45) |

## 8. Fokuszustände

Alle Regeln mit `:focus`, `:focus-visible` oder `:focus-within` und Fokus-/Eingabe-Indikatoren (Outline, Border, Box-Shadow). Reihenfolge der Kaskade gemäß Master; spätere Regeln überschreiben frühere.

| ID | Zeile | Selektor | Kontext | Deklarationen |
| --- | ---: | --- | --- | --- |
| FOCUS-01 | L39 | `button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,a:focus-visible` | – | `outline: 3px solid var(--accent)`; `outline-offset: 3px` |
| FOCUS-02 | L84 | `input:not(.switch):focus,textarea:focus,select:focus` | – | `border-color: var(--accent)`; `box-shadow: 0 0 0 3px var(--soft)` |
| FOCUS-03 | L176 | `.nav-btn:focus-visible,.theme-trigger:focus-visible` | – | `outline-color: var(--fh-page-ink)` |
| FOCUS-04 | L211 | `#theme:focus-visible` | – | `outline: 2px solid var(--fh-page-ink)`; `outline-offset: 3px` |
| FOCUS-05 | L223 | `.btn.secondary:hover,.iconbtn:hover,.searchbtn:hover,.flyout-link:hover,.flyout-link:focus-visible,.tab:not(.active):hover` | – | `border-color: var(--fh-action-outline)` (L224) |
| FOCUS-06 | L232 | `.btn:focus-visible,.tab:focus-visible,.iconbtn:focus-visible,.searchbtn:focus-visible,.flyout-link:focus-visible,.input:focus-visible,select:focus-visible,textarea:focus-visible` | – | `outline-color: var(--fh-action-outline)` |
| FOCUS-07 | L310 | `.category-btn:focus-visible,.favorite-btn:focus-visible,.tile-open:focus-visible,.module-name:focus-visible,.view-toggle button:focus-visible` | – | `outline: 2px solid var(--fh-action-outline)`; `outline-offset: 3px` |
| FOCUS-08 | L474 | `.module-settings .switch:focus-visible,.switch:focus-visible` | – | `outline: 2px solid var(--fh-action-outline)`; `outline-offset: 3px` |
| FOCUS-09 | L498 | `#theme:focus-visible` | – | `outline-color: var(--fh-page-ink)` |
| FOCUS-10 | L513 | `.favorite-btn:focus-visible,#close-flyout:focus-visible,.dialog .card-head>.iconbtn:focus-visible` | – | `outline: 2px solid var(--fh-action-outline)`; `outline-offset: 3px` |
| FOCUS-11 | L589 | `.bp-file-button:focus-within .btn` | – | `outline: 2px solid var(--fh-action-outline)`; `outline-offset: 3px` |
| FOCUS-12 | L601 | `.bp-tag-remove:focus-visible` | – | `outline: 2px solid var(--fh-action-outline)`; `outline-offset: 2px` |

## 9. Bewegung

### 9.1 Dauer-Tokens

| ID | Wert | CSS-Variable | Quellschreibweisen | Zeilen |
| --- | ---: | --- | --- | --- |
| MOTION-DURATION-01 | 0ms | `--fh5-duration-01` | `0ms` | L106, L107 |
| MOTION-DURATION-02 | 0.001ms | `--fh5-duration-02` | `.001ms` | L106, L107 |
| MOTION-DURATION-03 | 25ms | `--fh5-duration-03` | `25ms` | L86 |
| MOTION-DURATION-04 | 50ms | `--fh5-duration-04` | `50ms` | L86 |
| MOTION-DURATION-05 | 75ms | `--fh5-duration-05` | `75ms` | L86 |
| MOTION-DURATION-06 | 150ms | `--fh5-duration-06` | `.15s` | L44, L45 |
| MOTION-DURATION-07 | 160ms | `--fh5-duration-07` | `.16s` | L248 |
| MOTION-DURATION-08 | 180ms | `--fh5-duration-08` | `.18s` | L91, L270 |
| MOTION-DURATION-09 | 200ms | `--fh5-duration-09` | `.2s` | L79 |
| MOTION-DURATION-10 | 220ms | `--fh5-duration-10` | `.22s` | L81, L84, L98 |
| MOTION-DURATION-11 | 240ms | `--fh5-duration-11` | `.24s` | L100 |
| MOTION-DURATION-12 | 250ms | `--fh5-duration-12` | `.25s` | L62, L81, L100 |
| MOTION-DURATION-13 | 260ms | `--fh5-duration-13` | `.26s` | L88, L90 |
| MOTION-DURATION-14 | 280ms | `--fh5-duration-14` | `.28s` | L98 |
| MOTION-DURATION-15 | 300ms | `--fh5-duration-15` | `.3s` | L62, L80, L81, L86 |
| MOTION-DURATION-16 | 350ms | `--fh5-duration-16` | `.35s` | L66, L88 |
| MOTION-DURATION-17 | 360ms | `--fh5-duration-17` | `.36s` | L94 |
| MOTION-DURATION-18 | 380ms | `--fh5-duration-18` | `.38s` | L62, L91 |
| MOTION-DURATION-19 | 400ms | `--fh5-duration-19` | `.4s` | L92 |
| MOTION-DURATION-20 | 650ms | `--fh5-duration-20` | `.65s` | L85 |
| MOTION-DURATION-21 | 5000ms | `--fh5-duration-21` | `5s` | L127 |

### 9.2 Easing-Werte

| ID | Wert | Zeilen |
| --- | --- | --- |
| MOTION-EASING-01 | `ease` | L88, L91, L92, L248, L270 |
| MOTION-EASING-02 | `linear` | L127 |
| MOTION-EASING-03 | `var(--ease)` | L62, L66, L80, L81, L84, L85, L86, L88, L90, L91, L94, L98 |
| – | `--ease: cubic-bezier(.2,.72,.24,1)` (siehe Basistokens) | L53 |

### 9.3 Übergänge (`transition`)

| ID | Zeile | Selektor | Wert |
| --- | ---: | --- | --- |
| MOTION-TRANSITION-01 | L44 | `.btn` | `background .15s,transform .15s` |
| MOTION-TRANSITION-02 | L45 | `.switch:after` | `transform .15s` |
| MOTION-TRANSITION-03 | L62 | `.nav-btn` | `background .38s var(--ease),color .25s,box-shadow .3s` |
| MOTION-TRANSITION-04 | L66 | `.chevron` | `transform .35s var(--ease)` |
| MOTION-TRANSITION-05 | L79 | `.line` | `background .2s,border-color .2s,transform .2s` |
| MOTION-TRANSITION-06 | L80 | `.module-card` | `background .3s,border-color .3s,transform .3s var(--ease),box-shadow .3s` |
| MOTION-TRANSITION-07 | L81 | `.btn,.iconbtn,.searchbtn,.tab` | `background .3s var(--ease),color .25s,box-shadow .3s,transform .22s var(--ease),border-color .25s` |
| MOTION-TRANSITION-08 | L84 | `.switch` | `background .22s` |
| MOTION-TRANSITION-09 | L84 | `.switch:after` | `transform .22s var(--ease)` |
| MOTION-TRANSITION-10 | L84 | `input,textarea,select` | `border-color .22s,box-shadow .22s,background .22s` |
| MOTION-TRANSITION-11 | L92 | `.veil` | `opacity .4s ease,visibility .4s` |
| MOTION-TRANSITION-12 | L94 | `.flyout` | `transform .36s var(--ease),opacity .36s,visibility .36s` |
| MOTION-TRANSITION-13 | L98 | `.flyout-link` | `background .28s,transform .22s var(--ease)` |
| MOTION-TRANSITION-14 | L100 | `::picker(select)` | `opacity .24s,transform .24s,display .24s allow-discrete,overlay .24s allow-discrete` |
| MOTION-TRANSITION-15 | L100 | `select::picker-icon` | `rotate .25s` |
| MOTION-TRANSITION-16 | L248 | `.category-btn` | `background .16s ease,color .16s ease,border .16s ease` |
| MOTION-TRANSITION-17 | L270 | `.module-tile` | `transform .18s ease,border-color .18s ease,box-shadow .18s ease` |

### 9.4 Animationen (`animation*`)

| ID | Zeile | Selektor | Eigenschaft | Wert |
| --- | ---: | --- | --- | --- |
| MOTION-ANIMATION-01 | L85 | `.progress span` | `animation` | `grow .65s var(--ease) both` |
| MOTION-ANIMATION-02 | L86 | `.content-inner.enter>*` | `animation` | `view-in .3s var(--ease) both` |
| MOTION-ANIMATION-03 | L86 | `.content-inner.enter>*:nth-child(2)` | `animation-delay` | `25ms` |
| MOTION-ANIMATION-04 | L86 | `.content-inner.enter>*:nth-child(3)` | `animation-delay` | `50ms` |
| MOTION-ANIMATION-05 | L86 | `.content-inner.enter>*:nth-child(4)` | `animation-delay` | `75ms` |
| MOTION-ANIMATION-06 | L88 | `.dialog::backdrop` | `animation` | `veil-in .35s ease both` |
| MOTION-ANIMATION-07 | L88 | `.dialog[open]` | `animation` | `dialog-in .26s var(--ease)` |
| MOTION-ANIMATION-08 | L90 | `.toast:not([hidden])` | `animation` | `view-in .26s var(--ease)` |
| MOTION-ANIMATION-09 | L91 | `.dialog.closing` | `animation` | `dialog-out .18s var(--ease) both` |
| MOTION-ANIMATION-10 | L91 | `.dialog.closing::backdrop` | `animation` | `veil-out .18s ease both` |
| MOTION-ANIMATION-11 | L91 | `.reveal-on-scroll` | `animation` | `view-in .38s var(--ease) both` |
| MOTION-ANIMATION-12 | L106 | `html[data-motion=off] *,html[data-motion=off] *::before,html[data-motion=off] *::after` | `animation-delay` | `0ms` |
| MOTION-ANIMATION-13 | L106 | `html[data-motion=off] *,html[data-motion=off] *::before,html[data-motion=off] *::after` | `animation-duration` | `.001ms` |
| MOTION-ANIMATION-14 | L107 | `*,*::before,*::after` | `animation-delay` | `0ms` |
| MOTION-ANIMATION-15 | L107 | `*,*::before,*::after` | `animation-duration` | `.001ms` |
| MOTION-ANIMATION-16 | L127 | `.starrynight-twinkle` | `animation` | `5s linear infinite` |
| MOTION-ANIMATION-17 | L128 | `.starrynight-twinkle-1` | `animation-name` | `twinkle1` |
| MOTION-ANIMATION-18 | L129 | `.starrynight-twinkle-2` | `animation-name` | `twinkle2` |
| MOTION-ANIMATION-19 | L130 | `.starrynight-twinkle-3` | `animation-name` | `twinkle3` |
| MOTION-ANIMATION-20 | L131 | `.starrynight-twinkle-4` | `animation-name` | `twinkle4` |
| MOTION-ANIMATION-21 | L139 | `.starrynight-twinkle` | `animation` | `none` |
| MOTION-ANIMATION-22 | L140 | `html[data-motion=off] .starrynight-twinkle` | `animation` | `none` |
| MOTION-ANIMATION-23 | L142 | `html[data-sky-paused=true] .starrynight-twinkle` | `animation-play-state` | `paused` |

### 9.5 Keyframes

| ID | Zeile | Name | Definition |
| --- | ---: | --- | --- |
| MOTION-KEYFRAME-01 | L85 | `grow` | `@keyframes growfrom{transform:scaleX(0)}to{transform:scaleX(1)}` |
| MOTION-KEYFRAME-02 | L87 | `view-in` | `@keyframes view-infrom{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}` |
| MOTION-KEYFRAME-03 | L89 | `dialog-in` | `@keyframes dialog-infrom{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}` |
| MOTION-KEYFRAME-04 | L89 | `veil-in` | `@keyframes veil-infrom{opacity:0}to{opacity:1}` |
| MOTION-KEYFRAME-05 | L91 | `dialog-out` | `@keyframes dialog-outto{opacity:0;transform:translateY(6px) scale(.98)}` |
| MOTION-KEYFRAME-06 | L91 | `veil-out` | `@keyframes veil-outto{opacity:0}` |
| MOTION-KEYFRAME-07 | L133 | `twinkle1` | `@keyframes twinkle10%,80%,100%{opacity:1}20%,60%{opacity:0}` |
| MOTION-KEYFRAME-08 | L134 | `twinkle2` | `@keyframes twinkle20%,20%,100%{opacity:1}40%,80%{opacity:0}` |
| MOTION-KEYFRAME-09 | L135 | `twinkle3` | `@keyframes twinkle320%,60%{opacity:1}0%,80%,100%{opacity:0}` |
| MOTION-KEYFRAME-10 | L136 | `twinkle4` | `@keyframes twinkle440%,80%{opacity:1}0%,20%,100%{opacity:0}` |

### 9.6 JS-Bewegungsparameter

| ID | Parameter | Wert | Quellzeile | Quellausschnitt |
| --- | --- | --- | ---: | --- |
| MOTION-JS-01 | Meteoriten – Anzahl | 4 Meteore | L1221 | `for(let i=0;i<4;i++)` |
| MOTION-JS-02 | Meteoriten – Anfangsdauer | 3000–5000 ms (random 3–5 s) | L1221 | `(Math.floor(Math.random()*3)+3)*1000` |
| MOTION-JS-03 | Meteoriten – Anfangsverzögerung | 0–6000 ms (random 0–6 s, Schritte 1000 ms) | L1221 | `Math.floor(Math.random()*7)*1000` |
| MOTION-JS-04 | Meteoriten – Wiederholdauer | 3000–6000 ms (random 3–6 s), Verzögerung 0 | L1217 | `(Math.floor(Math.random()*4)+3)*1000,0` |
| MOTION-JS-05 | Meteoriten – Easing | linear | L1216 | `easing:'linear'` |
| MOTION-JS-06 | Flyout – Öffnungsverzögerung bei Hover | 85 ms | L1257 | `setTimeout(()=>showMenu(key),85)` |
| MOTION-JS-07 | Flyout – Schließverzögerung nach Pointer Leave | 170 ms | L1252 | `},170)` |
| MOTION-JS-08 | Sternenhimmel – Resize-Debounce | 150 ms | L1230 | `},150)` |
| MOTION-JS-09 | Animationstoggle – reduzierte Bewegung | Bei prefers-reduced-motion:reduce deaktiviert; data-motion=off stoppt Twinkle und entfernt Meteore; Twinkle dann opacity .5 | L1224 | `document.documentElement.dataset.motion=enabled?'on':'off'` |

### 9.7 Reduzierte Bewegung

| ID | Zeile | Kontext | Selektor | Deklarationen |
| --- | ---: | --- | --- | --- |
| MOTION-REDUCED-01 | L50 | `@media(prefers-reduced-motion:reduce)` | `*` | `transition: none` |
| MOTION-REDUCED-02 | L106 | – | `html[data-motion=off] *,html[data-motion=off] *::before,html[data-motion=off] *::after` | `animation-duration: .001ms`; `transition-duration: .001ms`; `animation-delay: 0ms`; `scroll-behavior: auto` |
| MOTION-REDUCED-03 | L107 | `@media(prefers-reduced-motion:reduce)` | `*,*::before,*::after` | `animation-duration: .001ms`; `transition-duration: .001ms`; `animation-delay: 0ms`; `scroll-behavior: auto` |
| MOTION-REDUCED-05 | L139 | `@media(prefers-reduced-motion:reduce)` | `.shootingstar` | `display: none` |
| MOTION-REDUCED-04 | L139 | `@media(prefers-reduced-motion:reduce)` | `.starrynight-twinkle` | `animation: none` |
| MOTION-REDUCED-06 | L140 | – | `html[data-motion=off] .starrynight-twinkle` | `animation: none`; `opacity: .5` |
| MOTION-REDUCED-07 | L141 | – | `html[data-motion=off] .shootingstar` | `display: none` |
| MOTION-REDUCED-08 | L315 | `@media(prefers-reduced-motion:reduce)` | `.module-tile,.category-btn` | `transition: none` |
| MOTION-REDUCED-09 | L315 | `@media(prefers-reduced-motion:reduce)` | `.module-tile:hover` | `transform: none` |

## 10. Farb-Literale im aktiven CSS

Werte außerhalb der Scheme-Variablen (z. B. feste Overlays, Schatten, weiße Schrift). Sie sind dokumentiert, aber noch keine semantischen Tokens; eine spätere Komponente darf sie nur mit Quellenbezug verwenden.

| ID | Wert | Vorkommen | Zeilen |
| --- | --- | ---: | --- |
| COLOR-LITERAL-01 | `#0003` | 6 | L75, L82, L83, L166, L217, L271 |
| COLOR-LITERAL-02 | `#0004` | 1 | L45 |
| COLOR-LITERAL-03 | `#0006` | 1 | L45 |
| COLOR-LITERAL-04 | `#05061eb5` | 1 | L45 |
| COLOR-LITERAL-05 | `#08061d65` | 1 | L94 |
| COLOR-LITERAL-06 | `#08071c55` | 1 | L100 |
| COLOR-LITERAL-07 | `#08071caa` | 2 | L88, L92 |
| COLOR-LITERAL-08 | `#08071d35` | 1 | L80 |
| COLOR-LITERAL-09 | `#09071b26` | 1 | L63 |
| COLOR-LITERAL-10 | `#0e092237` | 1 | L74 |
| COLOR-LITERAL-11 | `#181920` | 1 | L45 |
| COLOR-LITERAL-12 | `#24252c` | 1 | L45 |
| COLOR-LITERAL-13 | `#27196530` | 1 | L83 |
| COLOR-LITERAL-14 | `#29265bee` | 1 | L94 |
| COLOR-LITERAL-15 | `#33219b` | 1 | L44 |
| COLOR-LITERAL-16 | `#33266b` | 2 | L74, L83 |
| COLOR-LITERAL-17 | `#3a27c54d` | 1 | L42 |
| COLOR-LITERAL-18 | `#4221a8` | 1 | L41 |
| COLOR-LITERAL-19 | `#5639d7` | 1 | L44 |
| COLOR-LITERAL-20 | `#6253eb` | 1 | L42 |
| COLOR-LITERAL-21 | `#6333b8` | 1 | L44 |
| COLOR-LITERAL-22 | `#6351d9` | 2 | L63, L65 |
| COLOR-LITERAL-23 | `#6961ff` | 1 | L41 |
| COLOR-LITERAL-24 | `#6df0b9` | 1 | L44 |
| COLOR-LITERAL-25 | `#7344df` | 1 | L42 |
| COLOR-LITERAL-26 | `#7656ff` | 1 | L44 |
| COLOR-LITERAL-27 | `#7772cb26` | 1 | L64 |
| COLOR-LITERAL-28 | `#7a58ed` | 1 | L42 |
| COLOR-LITERAL-29 | `#8750e0` | 1 | L44 |
| COLOR-LITERAL-30 | `#9a8cff` | 1 | L45 |
| COLOR-LITERAL-31 | `#a292ff20` | 1 | L72 |
| COLOR-LITERAL-32 | `#d4cbff` | 1 | L99 |
| COLOR-LITERAL-33 | `#d5ceff26` | 1 | L94 |
| COLOR-LITERAL-34 | `#dfdcff` | 1 | L44 |
| COLOR-LITERAL-35 | `#e1d7ff` | 1 | L99 |
| COLOR-LITERAL-36 | `#e2af45` | 1 | L620 |
| COLOR-LITERAL-37 | `#e5e0ff` | 1 | L96 |
| COLOR-LITERAL-38 | `#e6e1ff` | 1 | L73 |
| COLOR-LITERAL-39 | `#e8e2fa` | 2 | L75, L83 |
| COLOR-LITERAL-40 | `#ebecff` | 1 | L44 |
| COLOR-LITERAL-41 | `#eee` | 1 | L45 |
| COLOR-LITERAL-42 | `#f1767a` | 1 | L621 |
| COLOR-LITERAL-43 | `#f6f2ff` | 1 | L74 |
| COLOR-LITERAL-44 | `#fff` | 7 | L41, L44, L45, L94, L96, L98 |
| COLOR-LITERAL-45 | `#ffffff09` | 1 | L98 |
| COLOR-LITERAL-46 | `#ffffff12` | 1 | L99 |
| COLOR-LITERAL-47 | `#ffffff13` | 1 | L44 |
| COLOR-LITERAL-48 | `#ffffff1e` | 1 | L99 |
| COLOR-LITERAL-49 | `#ffffff24` | 1 | L185 |
| COLOR-LITERAL-50 | `#ffffff50` | 1 | L182 |
| COLOR-LITERAL-51 | `rgb(0 0 0 / 58%)` | 1 | L484 |
| COLOR-LITERAL-52 | `transparent` | 24 | L40, L43, L58, L67, L69, L72, L79, L138, L144, L174, L186, L248, L258, L261, L264, L280, L285, L482, L512, L541, L598 |
| COLOR-LITERAL-53 | `white` | 8 | L42, L44, L45, L63, L65 |

## 11. Ausgeschlossene Altregeln (A-03/A-09)

| ID | Zeile | Selektor | Grund | Anzahl Deklarationen |
| --- | ---: | --- | --- | ---: |
| LEGACY-01 | L38 | `html[data-theme=light]` | Hellmodus (html[data-theme=light]) ist im Master nicht erreichbar (<html data-theme="dark">, keine Umschaltung) – gemäß A-09 kein Hellmodus in Phase 04, gemäß A-03 nicht übernommen. | 17 |
| LEGACY-02 | L54 | `html[data-theme=light]` | Hellmodus (html[data-theme=light]) ist im Master nicht erreichbar (<html data-theme="dark">, keine Umschaltung) – gemäß A-09 kein Hellmodus in Phase 04, gemäß A-03 nicht übernommen. | 16 |

## 12. Methodik und Grenzen

- Der Master wird nur gelesen; SHA-256 und Größe werden vor jeder Extraktion geprüft.
- JS- und CSS-Werte der 7 Schemes werden gegeneinander geprüft (0 Abweichungen).
- Abstände werden als Pixel-Skala aus den tatsächlich verwendeten Werten extrahiert; sie sind keine neuen visuellen Festlegungen.
- Farb-Literale und Fokusregeln sind vollständig aus dem aktiven CSS dokumentiert. Nicht erreichbare Hellmodus-Regeln sind ausgeschlossen.
- Kontrastwerte und gerenderte Prüfungen stehen in `reports/phase-04/design-token-checks.json` und `reports/phase-04/P04-02-PRUEFBERICHT.md`.
