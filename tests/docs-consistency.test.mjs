import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../scripts/lib/repo-files.mjs';

test('check-docs läuft fehlerfrei', () => {
  const res = spawnSync(process.execPath, [join(ROOT, 'scripts/check-docs.mjs')], { encoding: 'utf8', timeout: 60000 });
  assert.equal(res.status, 0, `${res.stdout}\n${res.stderr}`);
  assert.match(res.stdout, /\[docs\] OK/);
});

test('Entscheidungsmatrix hat 21 gewichtete Kriterien mit Summe 100', () => {
  const m = readFileSync(join(ROOT, 'docs/FHCC-5.0-ENTSCHEIDUNGSMATRIX.md'), 'utf8');
  const rows = [...m.matchAll(/^\|\s*K(\d{2})\s*\|[^|]*\|\s*(\d+)\s*\|/gm)];
  const weightById = new Map();
  for (const r of rows) {
    const id = 'K' + r[1];
    if (weightById.has(id)) assert.equal(weightById.get(id), Number(r[2]), `Gewicht für ${id} widersprüchlich`);
    weightById.set(id, Number(r[2]));
  }
  assert.equal(weightById.size, 21);
  const sum = [...weightById.values()].reduce((a, b) => a + b, 0);
  assert.equal(sum, 100);
  // Vollständige Rechenoffenlegung: Summenzeile muss die Matrixwerte nennen.
  assert.match(m, /76,60/);
  assert.match(m, /73,60/);
  assert.match(m, /53,20/);
  for (const name of ['Electron', 'Tauri', 'GPUI']) {
    assert.ok(m.includes(name), `Technologie fehlt: ${name}`);
  }
});

test('Abschlussbericht enthält alle 15 Pflichtpunkte', () => {
  const r = readFileSync(join(ROOT, 'reports/PHASE-01-02-ABSCHLUSS.md'), 'utf8');
  for (let i = 1; i <= 15; i++) {
    assert.match(r, new RegExp(`^##\\s*${i}\\.\\s`, 'm'), `Abschnitt ${i}. fehlt`);
  }
  assert.match(r, /https:\/\/github\.com\/fallenangelsys\/FHCC-5\.0/);
});

test('Benchmarks enthalten mindestens 10 Startläufe je Prototyp und Kennzahlen', () => {
  const b = JSON.parse(readFileSync(join(ROOT, 'reports/benchmarks.json'), 'utf8'));
  for (const proto of ['electron', 'tauri', 'gpui']) {
    const p = b.prototypes[proto];
    assert.ok(p, `Prototyp fehlt: ${proto}`);
    for (const mode of ['warm', 'cold']) {
      const s = p.start[mode].wallMs;
      assert.ok(s.n >= 10, `${proto} ${mode}: nur ${s.n} Läufe`);
      for (const k of ['median', 'mean', 'min', 'max', 'p95']) {
        assert.equal(typeof s[k], 'number', `${proto} ${mode}.${k} fehlt`);
      }
    }
    assert.ok(p.resources?.idle && p.resources?.table, `${proto}: Ressourcen fehlen`);
    assert.ok(p.interaction?.moduleSwitchMs && p.interaction?.animation, `${proto}: Interaktionen fehlen`);
    assert.ok(p.artifact?.exe?.bytes > 0, `${proto}: Artefaktgröße fehlt`);
    assert.ok(p.processCount?.idle >= 1, `${proto}: Prozessanzahl fehlt`);
  }
  const bt = JSON.parse(readFileSync(join(ROOT, 'reports/build-times.json'), 'utf8'));
  for (const proto of ['electron', 'tauri', 'gpui']) {
    assert.ok(bt.prototypes?.[proto]?.cleanBuildSeconds > 0, `${proto}: Build-Zeit fehlt`);
  }
});

test('Screenshot-Matrix ist vollständig (45 Aufnahmen, 15 je Prototyp)', () => {
  const m = JSON.parse(readFileSync(join(ROOT, 'reports/screenshots/manifest.json'), 'utf8'));
  assert.equal(m.screenshots.length, 45);
  for (const proto of ['electron', 'tauri', 'gpui']) {
    assert.equal(m.screenshots.filter((s) => s.prototype === proto).length, 15);
  }
});

test('keine privaten Pfade oder echten Kennungen in veröffentlichten Texten', () => {
  const files = ['README.md', 'docs/FHCC-5.0-BESTANDSANALYSE.md', 'reports/PHASE-01-02-ABSCHLUSS.md', 'research/SOURCES.md', 'reports/benchmarks.json', 'reports/build-times.json'];
  for (const rel of files) {
    const t = readFileSync(join(ROOT, rel), 'utf8');
    assert.doesNotMatch(t, /0xvoi/i, rel);
    assert.doesNotMatch(t, /C:\\Users\\/i, rel);
    assert.doesNotMatch(t, /\b1276125977805721640\b/, rel);
  }
});
