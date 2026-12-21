/**
 * P04-05 – reine Modellfunktionen für StarryNight.
 *
 * Die Formeln und Zufallsreihenfolgen entsprechen dem unveränderten
 * Design-Master (initStars, launchMeteor, initMeteors). Sie sind hier
 * DOM-frei, damit Anzahl, DPR-unabhängige Geometrie und deterministische
 * Zufallsfolgen direkt geprüft werden können.
 */
export const STAR_AREA_DIVISOR = 4000;
export const TWINKLE_LAYER_COUNT = 4;
export const METEOR_COUNT = 4;
export const TWINKLE_DURATION_MS = 5000;
export const METEOR_MIN_DURATION_MS = 3000;
export const METEOR_MAX_DURATION_MS = 6000;
export const METEOR_MAX_DELAY_MS = 7000;
export const METEOR_TRAVEL_PX = 1500;
export const RESIZE_DEBOUNCE_MS = 150;
export const DETERMINISTIC_SEED = 20261219;
export const DETERMINISTIC_FROZEN_MS = 1250;

export type RandomSource = () => number;

export interface Star {
  x: number;
  y: number;
  size: 1 | 2;
  opacity: number;
  twinkle: -1 | 0 | 1 | 2 | 3;
}

export interface MeteorStart {
  top: string;
  right: string;
}

/** Anzahl der Sterne: ceil(Breite × Höhe / 4000), wie im Master. */
export function starCount(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 0;
  return Math.ceil((width * height) / STAR_AREA_DIVISOR);
}

/** Mulberry32 – identischer Algorithmus wie im deterministischen Testmodus (AUD-02). */
export function createMulberry32(seed: number): RandomSource {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomBetween(min: number, max: number, random: RandomSource): number {
  return random() * (max - min) + min;
}

/** Erzeugt die Sternenliste mit exakt der Reihenfolge aus initStars(). */
export function createStars(width: number, height: number, random: RandomSource = Math.random): Star[] {
  const count = starCount(width, height);
  return Array.from({ length: count }, () => {
    const x = randomBetween(0, 99, random);
    const y = randomBetween(0, 99, random);
    const size: 1 | 2 = random() < 0.5 ? 1 : 2;
    const opacity = randomBetween(0.5, 1, random);
    const twinkleRoll = random();
    const twinkle = twinkleRoll < 0.2
      ? Math.min(3, Math.floor(random() * 4)) as 0 | 1 | 2 | 3
      : -1;
    return { x, y, size, opacity, twinkle };
  });
}

/** Erststart-Dauer 3–5 s, wie im Master (initMeteors: Math.floor(Math.random()*3)+3). */
export function meteorDuration(random: RandomSource = Math.random): number {
  return (Math.floor(random() * 3) + 3) * 1000;
}

/** Wiederholungsdauer 3–6 s, wie im Master (launchMeteor.onfinish: Math.floor(Math.random()*4)+3). */
export function meteorRelaunchDuration(random: RandomSource = Math.random): number {
  return (Math.floor(random() * 4) + 3) * 1000;
}

/** Anfangsverzögerung 0–7 s, wie im Master. */
export function initialMeteorDelay(random: RandomSource = Math.random): number {
  return Math.floor(random() * 7) * 1000;
}

/**
 * Startposition nach der Master-Verteilung: 75 % am oberen Rand (rechts
 * zufällig 0–90 %), sonst am rechten Rand (oben zufällig 0–50 %).
 */
export function meteorStartPosition(random: RandomSource = Math.random): MeteorStart {
  if (random() < 0.75) {
    return { top: '-4px', right: `${randomBetween(0, 90, random)}%` };
  }
  return { top: `${randomBetween(0, 50, random)}%`, right: '-4px' };
}

/** Keyframes der Sternschnuppe, wie im Master (Bewegung 1500 px, 315°). */
export function meteorFrames(): Keyframe[] {
  return [
    { transform: 'rotate(315deg) translateX(0)', opacity: 1 },
    { opacity: 1, offset: 0.7 },
    { transform: `rotate(315deg) translateX(-${METEOR_TRAVEL_PX}px)`, opacity: 0 },
  ];
}
