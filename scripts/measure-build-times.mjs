#!/usr/bin/env node
/**
 * Misst saubere Release-Builds der drei Prototypen (Wanduhr, ein Lauf je Prototyp).
 * Entfernt dazu die lokalen Build-Ausgaben (dist/ bzw. target/) der Prototypen und
 * baut neu. Ergebnisse nach reports/build-times.json. Build-Ausgaben bleiben lokal.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, rmSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;

function run(cmd, args, cwd) {
  const res = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 900000, shell: process.platform === 'win32' });
  if (res.status !== 0) {
    console.error(res.stdout || '');
    console.error(res.stderr || '');
    throw new Error(`${cmd} ${args.join(' ')} fehlgeschlagen (Exit ${res.status}) in ${cwd}`);
  }
}

const JOBS = {
  electron: {
    dir: join(ROOT, 'prototypes', 'electron'),
    clean: () => rmSync(join(ROOT, 'prototypes', 'electron', 'dist'), { recursive: true, force: true }),
    build: () => run('npm', ['run', 'build'], join(ROOT, 'prototypes', 'electron')),
    method: 'rm -rf prototypes/electron/dist && npm run build (electron-builder --win nsis, inkl. sync-data und ensure-electron)',
    artifacts: [
      ['installer', join(ROOT, 'prototypes', 'electron', 'dist', 'FHCC5-Electron-Setup-0.1.0-x64.exe')],
      ['exe', join(ROOT, 'prototypes', 'electron', 'dist', 'win-unpacked', 'FHCC5-Electron.exe')],
    ],
  },
  tauri: {
    dir: join(ROOT, 'prototypes', 'tauri'),
    clean: () => run('cargo', ['clean'], join(ROOT, 'prototypes', 'tauri', 'src-tauri')),
    build: () => run('npm', ['run', 'build'], join(ROOT, 'prototypes', 'tauri')),
    method: 'cargo clean (in src-tauri) && npm run build (tauri build, Release, NSIS; nutzt vorhandene Cargo-Registry und WebView2)',
    artifacts: [
      ['exe', join(ROOT, 'prototypes', 'tauri', 'src-tauri', 'target', 'release', 'fhcc5-tauri.exe')],
      ['installerDir', join(ROOT, 'prototypes', 'tauri', 'src-tauri', 'target', 'release', 'bundle', 'nsis')],
    ],
  },
  gpui: {
    dir: join(ROOT, 'prototypes', 'gpui'),
    clean: () => run('cargo', ['clean'], join(ROOT, 'prototypes', 'gpui')),
    build: () => run('cargo', ['build', '--release', '--locked'], join(ROOT, 'prototypes', 'gpui')),
    method: 'cargo clean && cargo build --release --locked (GPUI 0.3.0, Rust stable; Cargo-Registry vorhanden)',
    artifacts: [['exe', join(ROOT, 'prototypes', 'gpui', 'target', 'release', 'fhcc5-gpui.exe')]],
  },
};

const reportPath = join(ROOT, 'reports', 'build-times.json');
let existing = { prototypes: {} };
try { existing = JSON.parse((await import('node:fs')).readFileSync(reportPath, 'utf8')); } catch {}
const out = { measuredAt: new Date().toISOString(), machine: 'MINISFORUM UM890 Pro, Ryzen 9 PRO 8945HS, 64 GB, Windows 11 Pro 26300; produktive FHCC/Ollama liefen weiter (Stoerfaktor)', prototypes: { ...(existing.prototypes || {}) } };

for (const [key, job] of Object.entries(JOBS)) {
  if (ONLY && key !== ONLY) continue;
  console.log(`[build] ${key}: sauberer Release-Build ...`);
  job.clean();
  const t0 = performance.now();
  job.build();
  const seconds = Math.round(((performance.now() - t0) / 1000) * 10) / 10;
  const artifacts = {};
  for (const [name, p] of job.artifacts) {
    if (!existsSync(p)) throw new Error(`${key}: Artefakt fehlt nach Build: ${p}`);
    artifacts[name] = p;
  }
  const exeBytes = statSync(artifacts.exe).size;
  out.prototypes[key] = {
    cleanBuildSeconds: seconds,
    method: job.method,
    exeBytes,
    exePath: artifacts.exe.replace(ROOT, '.').replace(/\\/g, '/'),
    measuredAt: new Date().toISOString(),
  };
  console.log(`[build] ${key}: ${seconds} s, exe=${exeBytes} Bytes`);
}

mkdirSync(join(ROOT, 'reports'), { recursive: true });
writeFileSync(reportPath, JSON.stringify(out, null, 2) + '\n');
console.log('[build] geschrieben: reports/build-times.json');
