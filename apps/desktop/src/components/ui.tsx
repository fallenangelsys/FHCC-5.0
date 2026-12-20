/**
 * Kompatibilitäts-Export der bisherigen Phase-03-Bausteine.
 * Die zentrale Umsetzung liegt seit P04-04 in ./ui-kit (typisiert, getestet,
 * tokenbasiert). Bestehende Seiten importieren weiterhin aus ./ui.js.
 */
export { Pill as StatusPill, ErrorNotice, InfoNotice, UnknownValue } from './ui-kit/index.js';
