'use strict';
/**
 * FHCC 5.0 – Electron-Technologieprototyp (nur synthetische Daten).
 * Hauptprozess: Fenster, sichere IPC-Brücke, CLI-Parameter, Startmessung,
 * Screenshot- und Benchmark-Ausgabe. Keine Netzwerkzugriffe.
 */
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { performance } = require('node:perf_hooks');

const START = performance.now();
const APP_ROOT = __dirname;
const PACKAGE = JSON.parse(fs.readFileSync(path.join(APP_ROOT, 'package.json'), 'utf8'));

function parseArgs(argv) {
  const out = {};
  const args = argv.slice();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('--')) continue;
    let key = a.slice(2);
    let value = true;
    const eq = key.indexOf('=');
    if (eq >= 0) {
      value = key.slice(eq + 1);
      key = key.slice(0, eq);
    } else if (i + 1 < args.length && !args[i + 1].startsWith('--')) {
      value = args[++i];
    }
    out[key] = value;
  }
  return out;
}

const rawArgs = parseArgs(process.argv.slice(1));
const FLAGS = {
  windowSize: String(rawArgs['window-size'] || '1365x768'),
  view: String(rawArgs.view || 'dashboard'),
  theme: String(rawArgs.theme || 'dark'),
  accent: String(rawArgs.accent || 'aurora'),
  animations: String(rawArgs.animations || 'on'),
  errorState: String(rawArgs['error-state'] || 'off'),
  scale: String(rawArgs.scale || '1.0'),
  readyFile: rawArgs['ready-file'] ? String(rawArgs['ready-file']) : '',
  bench: rawArgs.bench ? String(rawArgs.bench) : '',
  hold: Number(rawArgs.hold || 0),
  screenshot: rawArgs.screenshot ? String(rawArgs.screenshot) : '',
};

const VALID_VIEWS = ['dashboard', 'modules', 'boosters', 'branding', 'members'];
const VALID_THEMES = ['dark', 'light'];
const VALID_ANIMATIONS = ['on', 'off'];
const VALID_ACCENTS = ['aurora', 'ember', 'abyss', 'rose', 'gold'];

function parseWindowSize(value) {
  const m = /^(\d{3,5})x(\d{3,5})$/.exec(String(value));
  if (!m) return { width: 1365, height: 768, label: '1365x768' };
  const width = Math.max(860, Math.min(2400, Number(m[1])));
  const height = Math.max(600, Math.min(1500, Number(m[2])));
  return { width, height, label: `${width}x${height}` };
}

const SIZE = parseWindowSize(FLAGS.windowSize);
const SCALE = Math.max(1, Math.min(2, Number(FLAGS.scale) || 1));
const INITIAL = {
  view: VALID_VIEWS.includes(FLAGS.view) ? FLAGS.view : 'dashboard',
  theme: VALID_THEMES.includes(FLAGS.theme) ? FLAGS.theme : 'dark',
  accent: VALID_ACCENTS.includes(FLAGS.accent) ? FLAGS.accent : 'aurora',
  animations: VALID_ANIMATIONS.includes(FLAGS.animations) ? FLAGS.animations === 'on' : true,
  errorState: FLAGS.errorState === 'on',
  scale: SCALE,
  windowSize: SIZE.label,
  bench: Boolean(FLAGS.bench),
};

let mainWindow = null;
let windowMs = null;
let readyWritten = false;
let quitting = false;

function loadData() {
  const dataPath = path.join(APP_ROOT, 'app', 'data.json');
  return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
}

function writeJsonAtomic(target, value) {
  const dir = path.dirname(target);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, target);
}

function writeReadyMarker() {
  if (readyWritten || !FLAGS.readyFile) return;
  readyWritten = true;
  const payload = {
    prototype: 'electron',
    pid: process.pid,
    windowMs: windowMs === null ? null : Math.round((windowMs) * 10) / 10,
    readyMs: Math.round((performance.now() - START) * 10) / 10,
    windowSize: SIZE.label,
    packaged: app.isPackaged,
    timestamp: new Date().toISOString(),
  };
  writeJsonAtomic(FLAGS.readyFile, payload);
}

function finishAndQuit(delayMs) {
  if (quitting) return;
  quitting = true;
  const wait = Math.max(0, Number(delayMs) || 0);
  setTimeout(() => {
    try {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.destroy();
    } catch {}
    app.exit(0);
  }, wait);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: SIZE.width,
    height: SIZE.height,
    useContentSize: true,
    minWidth: 860,
    minHeight: 600,
    frame: false,
    show: false,
    backgroundColor: '#070b18',
    title: 'FHCC5 Electron Prototype',
    webPreferences: {
      preload: path.join(APP_ROOT, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
      devTools: !app.isPackaged,
      backgroundThrottling: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (SCALE !== 1) {
      try {
        mainWindow.webContents.setZoomFactor(SCALE);
      } catch {}
    }
    mainWindow.show();
    windowMs = performance.now() - START;
  });

  mainWindow.on('maximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('window:maximized', true);
  });
  mainWindow.on('unmaximize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('window:maximized', false);
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });
  mainWindow.webContents.on('will-attach-webview', (event) => event.preventDefault());
  mainWindow.webContents.session.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));

  mainWindow.loadFile(path.join(APP_ROOT, 'app', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// --- IPC -------------------------------------------------------------------

ipcMain.handle('app:get-config', () => ({
  data: loadData(),
  flags: INITIAL,
  meta: {
    prototype: 'electron',
    appVersion: PACKAGE.version,
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    v8: process.versions.v8,
    platform: `${os.type()} ${os.release()} ${process.arch}`,
    packaged: app.isPackaged,
    dataSha256: fs.existsSync(path.join(APP_ROOT, 'app', 'data.sha256'))
      ? fs.readFileSync(path.join(APP_ROOT, 'app', 'data.sha256'), 'utf8').trim().split(/\s+/)[0]
      : null,
  },
}));

ipcMain.handle('window:minimize', () => {
  if (mainWindow) mainWindow.minimize();
  return true;
});

ipcMain.handle('window:toggle-maximize', () => {
  if (!mainWindow) return false;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
  return mainWindow.isMaximized();
});

ipcMain.handle('window:close', () => {
  if (mainWindow) mainWindow.close();
  return true;
});

ipcMain.handle('window:is-maximized', () => Boolean(mainWindow && mainWindow.isMaximized()));

ipcMain.handle('app:ready', () => {
  writeReadyMarker();
  if (FLAGS.screenshot && mainWindow && !mainWindow.isDestroyed()) {
    const target = FLAGS.screenshot;
    setTimeout(async () => {
      try {
        const image = await mainWindow.webContents.capturePage();
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, image.toPNG());
        finishAndQuit(150);
      } catch (err) {
        console.error('screenshot failed:', err && err.message);
        finishAndQuit(150);
      }
    }, 900);
  }
  return true;
});

ipcMain.handle('app:bench-result', (_event, result) => {
  try {
    if (FLAGS.bench) {
      writeJsonAtomic(FLAGS.bench, result);
    }
  } catch (err) {
    console.error('bench write failed:', err && err.message);
  }
  finishAndQuit(FLAGS.hold || 0);
  return true;
});

ipcMain.handle('app:log', (_event, message) => {
  if (!app.isPackaged) console.log('[renderer]', message);
  return true;
});
