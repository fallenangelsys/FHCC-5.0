#!/usr/bin/env node
/**
 * FHCC 5.0 – Phase 02: Screenshot-Matrix der drei Prototypen.
 *
 * Electron nutzt webContents.capturePage (exakte Clientgröße). Tauri und GPUI
 * werden über den Windows-Clientbereich ihres eigenen Fensters aufgenommen
 * (scripts/capture-window.ps1) – nur synthetische Prototyp-Daten.
 *
 * Aufruf: node scripts/screenshots.mjs [--only electron|tauri|gpui]
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_ROOT = join(ROOT, 'reports', 'screenshots');
const TMP = join(os.tmpdir(), 'fhcc5-official-shots');
const PS = 'powershell.exe';

const argv = process.argv.slice(2);
const onlyIdx = argv.indexOf('--only');
const ONLY = onlyIdx >= 0 ? argv[onlyIdx + 1] : '';

const PROTOCOLS = {
  electron: {
    exe: join(ROOT, 'prototypes', 'electron', 'dist', 'win-unpacked', 'FHCC5-Electron.exe'),
    mode: 'capture-page',
    profile: join(TMP, 'electron-profile'),
  },
  tauri: {
    exe: join(ROOT, 'prototypes', 'tauri', 'src-tauri', 'target', 'release', 'fhcc5-tauri.exe'),
    mode: 'window',
  },
  gpui: {
    exe: join(ROOT, 'prototypes', 'gpui', 'target', 'release', 'fhcc5-gpui.exe'),
    mode: 'window',
  },
};

const SHOTS = [
  { name: '1920x1080-dashboard-dark-aurora', size: '1920x1080', view: 'dashboard', theme: 'dark', accent: 'aurora' },
  { name: '1920x1080-modules-dark-aurora', size: '1920x1080', view: 'modules', theme: 'dark', accent: 'aurora' },
  { name: '1365x768-dashboard-dark-aurora', size: '1365x768', view: 'dashboard', theme: 'dark', accent: 'aurora' },
  { name: '1365x768-modules-dark-aurora', size: '1365x768', view: 'modules', theme: 'dark', accent: 'aurora' },
  { name: '1365x768-modules-light-ember', size: '1365x768', view: 'modules', theme: 'light', accent: 'ember' },
  { name: '1365x768-boosters-dark-rose', size: '1365x768', view: 'boosters', theme: 'dark', accent: 'rose' },
  { name: '1365x768-branding-light-abyss', size: '1365x768', view: 'branding', theme: 'light', accent: 'abyss' },
  { name: '1365x768-members-dark-gold', size: '1365x768', view: 'members', theme: 'dark', accent: 'gold' },
  { name: '940x740-dashboard-dark-aurora', size: '940x740', view: 'dashboard', theme: 'dark', accent: 'aurora' },
  { name: '940x740-members-light-aurora', size: '940x740', view: 'members', theme: 'light', accent: 'aurora' },
  { name: '1365x768-modules-dark-abyss', size: '1365x768', view: 'modules', theme: 'dark', accent: 'abyss' },
  { name: '1365x768-dashboard-dark-gold', size: '1365x768', view: 'dashboard', theme: 'dark', accent: 'gold' },
  { name: '1365x768-modules-scale125', size: '1365x768', view: 'modules', theme: 'dark', accent: 'aurora', scale: '1.25' },
  { name: '1365x768-modules-scale150', size: '1365x768', view: 'modules', theme: 'dark', accent: 'aurora', scale: '1.5' },
  { name: '1365x768-modules-error-light-ember', size: '1365x768', view: 'modules', theme: 'light', accent: 'ember', error: 'on' },
];

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function killTree(pid) {
  if (!pid) return;
  try { spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', timeout: 15000 }); } catch {}
}
function psJson(args) {
  const res = spawnSync(PS, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(ROOT, 'scripts', 'capture-window.ps1'), ...args], { encoding: 'utf8', timeout: 60000 });
  const text = (res.stdout || '').trim();
  const i = text.indexOf('{');
  if (i < 0) throw new Error(`capture-window: ${text.slice(0, 200)} ${(res.stderr || '').slice(0, 300)}`);
  return JSON.parse(text.slice(i));
}

async function captureElectron(shot, outFile) {
  const p = PROTOCOLS.electron;
  const args = ['--window-size', shot.size, '--view', shot.view, '--theme', shot.theme, '--accent', shot.accent, '--scale', shot.scale || '1.0', '--error-state', shot.error || 'off', '--animations', 'on', '--screenshot', outFile, `--user-data-dir=${p.profile}`];
  const res = spawnSync(p.exe, args, { encoding: 'utf8', timeout: 60000 });
  if (res.error) throw res.error;
  for (let i = 0; i < 60 && !existsSync(outFile); i++) await sleep(100);
  if (!existsSync(outFile)) throw new Error(`Electron-Screenshot fehlt: ${outFile} (exit ${res.status})`);
}

async function captureWindow(protoKey, shot, outFile) {
  const p = PROTOCOLS[protoKey];
  const ready = join(TMP, `${protoKey}-ready.json`);
  try { rmSync(ready, { force: true }); } catch {}
  const args = ['--window-size', shot.size, '--view', shot.view, '--theme', shot.theme, '--accent', shot.accent, '--scale', shot.scale || '1.0', '--error-state', shot.error || 'off', '--animations', 'on', '--ready-file', ready];
  if (protoKey === 'gpui' && shot.dialog) args.push('--dialog', shot.dialog);
  const child = spawn(p.exe, args, { stdio: 'ignore', windowsHide: false });
  try {
    for (let i = 0; i < 200 && !existsSync(ready); i++) await sleep(50);
    await sleep(2200);
    if (child.exitCode !== null) throw new Error(`${protoKey}: Prozess beendet vor Screenshot`);
    const r = psJson(['-RootPid', String(child.pid), '-OutFile', outFile]);
    if (!r.ok) throw new Error(`${protoKey}: capture fehlgeschlagen`);
  } finally {
    killTree(child.pid);
    await sleep(350);
  }
}

async function main() {
  mkdirSync(TMP, { recursive: true });
  const keys = Object.keys(PROTOCOLS).filter((k) => !ONLY || k === ONLY);
  const manifestPath = join(OUT_ROOT, 'manifest.json');
  const manifest = { generatedAt: new Date().toISOString(), note: 'Aufnahmen der Release-Prototypen mit synthetischen Daten; keine produktiven Inhalte.', screenshots: [] };
  // Bei --only die Einträge der anderen Prototypen aus dem bestehenden Manifest erhalten.
  if (ONLY && existsSync(manifestPath)) {
    try {
      const existing = JSON.parse(readFileSync(manifestPath, 'utf8'));
      if (Array.isArray(existing.screenshots)) {
        manifest.screenshots = existing.screenshots.filter((s) => !keys.includes(s.prototype));
      }
    } catch { /* beschädigtes Manifest wird neu aufgebaut */ }
  }
  for (const key of keys) {
    const p = PROTOCOLS[key];
    if (!existsSync(p.exe)) throw new Error(`Release-Artefakt fehlt: ${p.exe}`);
    const dir = join(OUT_ROOT, key);
    mkdirSync(dir, { recursive: true });
    for (const shot of SHOTS) {
      const outFile = join(dir, shot.name + '.png');
      try { rmSync(outFile, { force: true }); } catch {}
      console.log(`[${key}] ${shot.name}`);
      if (p.mode === 'capture-page') await captureElectron(shot, outFile);
      else await captureWindow(key, shot, outFile);
      if (!existsSync(outFile)) throw new Error(`Screenshot fehlt: ${outFile}`);
      manifest.screenshots.push({ prototype: key, file: `reports/screenshots/${key}/${shot.name}.png`, bytes: statSync(outFile).size, ...shot });
    }
  }
  const protoOrder = Object.keys(PROTOCOLS);
  const shotOrder = new Map(SHOTS.map((s, i) => [s.name, i]));
  manifest.screenshots.sort((a, b) => protoOrder.indexOf(a.prototype) - protoOrder.indexOf(b.prototype) || (shotOrder.get(a.name) ?? 99) - (shotOrder.get(b.name) ?? 99));
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`Fertig: ${manifest.screenshots.length} Screenshots.`);
}

main().catch((err) => { console.error('SCREENSHOT FEHLER:', err && err.stack ? err.stack : err); process.exit(1); });
