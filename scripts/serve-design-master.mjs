#!/usr/bin/env node
/**
 * Kleiner lokaler Vorschau-Server (nur 127.0.0.1) für den Design-Master,
 * die Referenzaufnahmen und die Vergleichsgalerie. Kein Build, kein Netzwerk
 * nach außen, keine Schreiboperationen. Aufruf:
 *   node scripts/serve-design-master.mjs
 * Danach öffnen: http://127.0.0.1:4176/
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HOST = '127.0.0.1';
const PORT = (() => {
  const p = Number(process.env.PORT);
  return process.env.PORT && Number.isInteger(p) && p >= 1 && p <= 65535 ? p : 4176;
})();
const MASTER_URL = '/design/design-master/FHCC-DESIGN-ENTWURF-E-MODULE-VERWALTUNG.html';
const PREFIXES = [
  '/design/design-master/',
  '/reports/screenshots/design-master/',
  '/reports/screenshots/designvergleich/',
  '/reports/screenshots/design-tokens/',
  '/reports/screenshots/phase04-preview/',
  '/reports/phase-04/',
  '/packages/design-tokens/assets/fonts/',
  '/docs/FHCC-5.0-DESIGN-MASTER-ANALYSE.md',
];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.ttf': 'font/ttf',
};

const server = createServer((req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end('Method Not Allowed'); return; }
    const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    if (url.pathname === '/' || url.pathname === '/design/design-master' || url.pathname === '/design/design-master/') {
      res.writeHead(302, { Location: MASTER_URL }); res.end(); return;
    }
    let pathname = decodeURIComponent(url.pathname);
    if (!PREFIXES.some((p) => pathname.startsWith(p))) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Nicht freigegeben für den Vorschau-Server.'); return; }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = normalize(join(ROOT, pathname));
    const allowedRoot = PREFIXES.some((p) => file.startsWith(join(ROOT, p)));
    if (!allowedRoot || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Nicht gefunden.'); return; }
    const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
    const size = statSync(file).size;
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(file).pipe(res);
    console.log(`[preview] ${req.method} ${url.pathname} -> 200 (${size} B)`);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Serverfehler');
    console.error('[preview] Fehler:', err.message);
  }
});
server.listen(PORT, HOST, () => {
  console.log(`[preview] Design-Master: http://${HOST}:${PORT}${MASTER_URL}`);
  console.log(`[preview] Referenzaufnahmen: http://${HOST}:${PORT}/reports/screenshots/design-master/`);
  console.log(`[preview] Vergleichsgalerie: http://${HOST}:${PORT}/reports/screenshots/designvergleich/`);
  console.log(`[preview] Token-Vorschau (P04-02): http://${HOST}:${PORT}/reports/phase-04/token-vorschau/`);
  console.log(`[preview] Token-Vergleichsansichten: http://${HOST}:${PORT}/reports/screenshots/design-tokens/`);
});
