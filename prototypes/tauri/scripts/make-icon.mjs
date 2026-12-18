#!/usr/bin/env node
/**
 * Erzeugt ein rein synthetisches Prototyp-Symbol (512x512 PNG) ohne externe
 * Abhängigkeiten. Kein FHCC-Logo, keine fremden Marken.
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), 'icon-source.png');
const W = 512, H = 512;
const px = Buffer.alloc(W * H * 4);

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function set(x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  const sa = a / 255, da = px[i + 3] / 255;
  const oa = sa + da * (1 - sa);
  if (oa === 0) return;
  px[i] = Math.round((r * sa + px[i] * da * (1 - sa)) / oa);
  px[i + 1] = Math.round((g * sa + px[i + 1] * da * (1 - sa)) / oa);
  px[i + 2] = Math.round((b * sa + px[i + 2] * da * (1 - sa)) / oa);
  px[i + 3] = Math.round(oa * 255);
}
// Rounded-square background with night gradient
const R = 96;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const dx = Math.max(R - x, 0, x - (W - R));
    const dy = Math.max(R - y, 0, y - (H - R));
    const d = Math.hypot(dx, dy);
    const alpha = Math.max(0, Math.min(1, R - d + 0.5));
    if (alpha <= 0) continue;
    const t = y / H;
    const r = Math.round(10 + 22 * (1 - t)), g = Math.round(14 + 26 * (1 - t)), b = Math.round(34 + 58 * (1 - t));
    set(x, y, r, g, b, alpha * 255);
  }
}
// deterministic stars
let seed = 0x5f0c0de;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
for (let i = 0; i < 90; i++) {
  const sx = Math.floor(rnd() * W), sy = Math.floor(rnd() * H * 0.8);
  const a = 0.25 + rnd() * 0.75, rr = rnd() < 0.85 ? 1.2 : 2.2;
  for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) {
    const dd = Math.hypot(xx, yy);
    if (dd <= rr) set(sx + xx, sy + yy, 225, 232, 255, 255 * a * (1 - dd / (rr + 0.8)));
  }
}
// Aurora wings / star glyph (original geometric shape)
const cx = 256, cy = 268;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const nx = (x - cx) / 150, ny = (y - cy) / 150;
    // four-point star
    const star = Math.pow(Math.abs(nx), 0.55) + Math.pow(Math.abs(ny), 0.55);
    if (star < 1.0) {
      const t = Math.min(1, star);
      const r = Math.round(167 + 88 * (1 - t)), g = Math.round(139 + 80 * (1 - t)), b = 250;
      set(x, y, r, g, b, 235 * (1 - t * 0.25));
    }
    // wing arcs
    const w1 = Math.abs(Math.hypot(nx + 0.55, ny - 0.18) - 0.62);
    const w2 = Math.abs(Math.hypot(nx - 0.55, ny - 0.18) - 0.62);
    if ((w1 < 0.035 || w2 < 0.035) && Math.abs(ny) < 0.62) {
      set(x, y, 253, 230, 138, 190);
    }
  }
}
// encode PNG
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;
  px.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
writeFileSync(OUT, png);
console.log(`icon source written: ${OUT} (${png.length} bytes)`);
