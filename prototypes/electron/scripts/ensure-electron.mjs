#!/usr/bin/env node
/**
 * Stellt sicher, dass die Electron-Binary heruntergeladen ist.
 * npm 11 kann Installationsskripte von Abhängigkeiten zurückhalten; dann fehlt
 * node_modules/electron/dist/electron.exe und `node install.js` wird hier
 * nachgeholt. Es werden keine Systemeinstellungen verändert.
 */
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const exe = resolve(ROOT, 'node_modules', 'electron', 'dist', 'electron.exe');
const installer = resolve(ROOT, 'node_modules', 'electron', 'install.js');
if (existsSync(exe)) {
  process.exit(0);
}
if (!existsSync(installer)) {
  console.error('Electron ist nicht installiert. Zuerst `npm install` ausführen.');
  process.exit(1);
}
console.log('Electron-Binary fehlt – führe node_modules/electron/install.js aus …');
const result = spawnSync(process.execPath, [installer], { cwd: ROOT, stdio: 'inherit' });
if (result.status !== 0 || !existsSync(exe)) {
  console.error('Electron-Binary konnte nicht installiert werden.');
  process.exit(1);
}
console.log('Electron-Binary installiert:', exe);
