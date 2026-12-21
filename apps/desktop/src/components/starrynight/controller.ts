/**
 * P04-05 – einzige verantwortliche Verwaltung der StarryNight-Hintergrundeffekte.
 *
 * Lebenszyklus, Sichtbarkeit, Größen-/DPI-Änderungen, Theme-Wechsel, Pause und
 * vollständiges Aufräumen liegen in dieser Klasse. Es gibt keine
 * requestAnimationFrame-Schleife; die Sterne werden nur bei Größen-, DPI- oder
 * Theme-Änderungen gezeichnet. Twinkle läuft über vier CSS-Ebenen, Meteors über
 * höchstens vier kontrollierte WAAPI-Ketten.
 */
import type { ThemeScheme } from '@fhcc5/contracts';
import { getSchemeValues } from '@fhcc5/design-tokens';
import {
  METEOR_COUNT,
  RESIZE_DEBOUNCE_MS,
  TWINKLE_LAYER_COUNT,
  createMulberry32,
  createStars,
  initialMeteorDelay,
  meteorDuration,
  meteorFrames,
  meteorRelaunchDuration,
  meteorStartPosition,
  type RandomSource,
  type Star,
} from './model.js';

export interface StarryNightControllerOptions {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  scheme: ThemeScheme;
  motion: boolean;
  nativeHidden?: boolean;
  doc?: Document;
  win?: Window;
  random?: RandomSource;
  resizeDelayMs?: number;
}

type MeteorUnavailable = 'unsupported' | 'error';

interface MeteorJob {
  node: HTMLSpanElement;
  animation: Animation | null;
}

export class StarryNightController {
  private readonly root: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly doc: Document;
  private readonly win: Window;
  private readonly random: RandomSource;
  private readonly resizeDelayMs: number;

  private scheme: ThemeScheme;
  private motion: boolean;
  private docHidden = false;
  private nativeHidden = false;
  private started = false;
  private disposed = false;

  private stars: Star[] = [];
  private layers: HTMLDivElement[] = [];
  private width = 0;
  private height = 0;
  private resizeTimer: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private resizeHandler: (() => void) | null = null;
  private visibilityHandler: (() => void) | null = null;
  private dprMedia: MediaQueryList | null = null;
  private dprHandler: (() => void) | null = null;

  private meteorJobs: MeteorJob[] = [];
  private meteorGeneration = 0;
  private meteorUnavailable: MeteorUnavailable | null = null;

  constructor(options: StarryNightControllerOptions) {
    this.root = options.root;
    this.canvas = options.canvas;
    this.scheme = options.scheme;
    this.motion = options.motion;
    this.doc = options.doc ?? options.root.ownerDocument ?? document;
    this.win = options.win ?? this.doc.defaultView ?? window;
    // Nur im deterministischen Prüflauf (Marker mit Seed) erhält StarryNight
    // einen eigenen Mulberry32-Strom. So beeinflussen andere Math.random-Nutzer
    // der Oberfläche weder Sternenlage noch Reproduzierbarkeit; im regulären
    // Betrieb bleibt Math.random unverändert.
    const testSeed = (this.win as Window & { __FHCC_DETERMINISTIC__?: { seed?: unknown } }).__FHCC_DETERMINISTIC__?.seed;
    this.random = options.random ?? (typeof testSeed === 'number' && Number.isFinite(testSeed)
      ? createMulberry32(testSeed)
      : () => Math.random());
    this.nativeHidden = Boolean(options.nativeHidden);
    this.resizeDelayMs = options.resizeDelayMs ?? RESIZE_DEBOUNCE_MS;
  }

  private get hidden(): boolean {
    return this.docHidden || this.nativeHidden;
  }

  /** Startet Beobachtung und zeichnet den aktuellen Zustand. Idempotent. */
  start(): void {
    if (this.started || this.disposed) return;
    this.started = true;
    this.docHidden = Boolean(this.doc.hidden);
    this.attachResizeHandling();
    this.visibilityHandler = () => {
      this.docHidden = Boolean(this.doc.hidden);
      this.syncAnimationState();
    };
    this.doc.addEventListener('visibilitychange', this.visibilityHandler);
    this.watchDpr();
    this.rebuildStars();
    this.syncAnimationState();
  }

  /** Theme-Wechsel: nur Farben/Canvas neu zeichnen, keine doppelten Effekte. */
  setScheme(scheme: ThemeScheme): void {
    if (this.disposed) return;
    this.scheme = scheme;
    if (this.stars.length > 0) this.paintStars();
    this.updateMeteorGlow();
  }

  /** Effektive Bewegung aus dem ThemeProvider (Nutzerwunsch + Systempräferenz). */
  setMotion(motion: boolean): void {
    if (this.disposed) return;
    this.motion = motion;
    this.syncAnimationState();
  }

  /**
   * Nativer Fensterzustand aus der zentralen Tauri-Brücke (minimiert oder
   * verborgen). Fokusverlust allein wird hier nicht als verborgen gemeldet.
   * Schnelle Wechsel wirken synchron und idempotent.
   */
  setNativeWindowHidden(hidden: boolean): void {
    if (this.disposed) return;
    const next = Boolean(hidden);
    if (this.nativeHidden === next) return;
    this.nativeHidden = next;
    this.syncAnimationState();
  }

  /** Vollständige Ressourcenfreigabe (Unmount, StrictMode-Cleanup). */
  destroy(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.resizeTimer !== null) {
      this.win.clearTimeout(this.resizeTimer);
      this.resizeTimer = null;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    if (this.resizeHandler) {
      this.win.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    if (this.visibilityHandler) {
      this.doc.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    this.unwatchDpr();
    this.stopMeteors();
    this.clearLayers();
    this.stars = [];
    this.started = false;
  }

  private attachResizeHandling(): void {
    this.resizeHandler = () => this.scheduleResize();
    this.win.addEventListener('resize', this.resizeHandler);
    const ResizeObserverCtor = (this.win as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    if (typeof ResizeObserverCtor === 'function') {
      try {
        this.resizeObserver = new ResizeObserverCtor(() => this.scheduleResize());
        this.resizeObserver.observe(this.root);
      } catch {
        this.resizeObserver = null;
      }
    }
  }

  private scheduleResize(): void {
    if (this.disposed) return;
    if (this.resizeTimer !== null) this.win.clearTimeout(this.resizeTimer);
    this.resizeTimer = this.win.setTimeout(() => {
      this.resizeTimer = null;
      if (this.disposed) return;
      const width = this.root.clientWidth;
      const height = this.root.clientHeight;
      // Vorübergehende 0-Abmessungen (minimiert/verborgen) werden ignoriert.
      if (!width || !height) return;
      if (width !== this.width || height !== this.height || this.stars.length === 0) {
        this.rebuildStars();
      } else {
        this.paintStars();
      }
    }, this.resizeDelayMs);
  }

  private watchDpr(): void {
    this.unwatchDpr();
    if (typeof this.win.matchMedia !== 'function') return;
    try {
      const dpr = this.win.devicePixelRatio || 1;
      const media = this.win.matchMedia(`(resolution: ${dpr}dppx)`);
      const handler = () => {
        this.watchDpr();
        this.scheduleResize();
      };
      this.dprMedia = media;
      this.dprHandler = handler;
      if (typeof media.addEventListener === 'function') media.addEventListener('change', handler);
      else media.addListener?.(handler);
    } catch {
      this.dprMedia = null;
      this.dprHandler = null;
    }
  }

  private unwatchDpr(): void {
    const media = this.dprMedia;
    const handler = this.dprHandler;
    this.dprMedia = null;
    this.dprHandler = null;
    if (!media || !handler) return;
    try {
      if (typeof media.removeEventListener === 'function') media.removeEventListener('change', handler);
      else media.removeListener?.(handler);
    } catch {
      // Ein bereits entferntes MediaQueryList-Objekt ist unkritisch.
    }
  }

  private clearLayers(): void {
    for (const layer of this.layers) layer.remove();
    this.layers = [];
  }

  private rebuildStars(): boolean {
    const width = this.root.clientWidth;
    const height = this.root.clientHeight;
    if (!width || !height) return false;
    this.width = width;
    this.height = height;
    this.clearLayers();
    this.stars = createStars(width, height, this.random);
    this.layers = Array.from({ length: TWINKLE_LAYER_COUNT }, (_, index) => {
      const node = this.doc.createElement('div');
      node.className = `starrynight-twinkle starrynight-twinkle-${index + 1}`;
      return node;
    });
    let glowCount = 0;
    for (const star of this.stars) {
      if (star.twinkle < 0) continue;
      const layer = this.layers[star.twinkle];
      if (!layer) continue;
      const glow = this.doc.createElement('div');
      glow.className = 'starrynight-glow';
      glow.style.left = `${star.x}%`;
      glow.style.top = `${star.y}%`;
      glow.style.width = `${star.size}px`;
      glow.style.height = `${star.size}px`;
      glow.style.opacity = String(star.opacity);
      layer.append(glow);
      glowCount += 1;
    }
    this.root.append(...this.layers);
    this.root.dataset.starCount = String(this.stars.length);
    this.root.dataset.glowCount = String(glowCount);
    this.root.dataset.twinkleLayers = String(this.layers.length);
    this.paintStars();
    return true;
  }

  private paintStars(): void {
    const width = this.root.clientWidth || this.width;
    const height = this.root.clientHeight || this.height;
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    const dpr = this.win.devicePixelRatio || 1;
    try {
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      const ctx = this.canvas.getContext('2d');
      if (!ctx) {
        this.root.dataset.canvasState = 'unavailable';
        return;
      }
      const starColor = getSchemeValues(this.scheme).spice.star ?? '';
      ctx.scale(dpr, dpr);
      ctx.fillStyle = starColor;
      for (const star of this.stars) {
        ctx.globalAlpha = star.opacity;
        ctx.beginPath();
        ctx.arc((star.x / 100) * width + star.size / 2, (star.y / 100) * height + star.size / 2, star.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      this.root.dataset.canvasState = 'ready';
    } catch {
      // Canvas nicht verfügbar: Hintergrundverlauf bleibt nutzbar, kein Absturz.
      this.root.dataset.canvasState = 'unavailable';
    }
  }

  private updateMeteorGlow(): void {
    const glow = getSchemeValues(this.scheme).spice['shooting-star-glow'] ?? '';
    const match = /^#([0-9a-fA-F]{6})$/.exec(glow.trim());
    if (!match?.[1]) return;
    const hex = match[1];
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    if (![r, g, b].every(Number.isFinite)) return;
    const c = `rgba(${r},${g},${b},0.1)`;
    for (const { node } of this.meteorJobs) {
      node.style.boxShadow = `0 0 0 4px ${c}, 0 0 0 8px ${c}, 0 0 20px ${c}`;
    }
  }

  private ensureMeteors(): void {
    if (this.meteorJobs.length > 0 || !this.motion || this.meteorUnavailable) return;
    const probe = this.doc.createElement('span') as HTMLSpanElement & { animate?: unknown };
    if (typeof probe.animate !== 'function') {
      this.meteorUnavailable = 'unsupported';
      this.root.dataset.meteorState = 'unsupported';
      return;
    }
    for (let index = 0; index < METEOR_COUNT; index += 1) {
      const node = this.doc.createElement('span');
      node.className = 'shootingstar';
      this.root.append(node);
      const job: MeteorJob = { node, animation: null };
      this.meteorJobs.push(job);
      const duration = meteorDuration(this.random);
      const delay = initialMeteorDelay(this.random);
      this.launchMeteor(job, duration, delay);
      if (this.meteorUnavailable) break;
    }
    this.updateMeteorGlow();
  }

  private launchMeteor(job: MeteorJob, duration: number, delay: number): void {
    if (!this.motion || this.disposed || this.meteorUnavailable) return;
    const start = meteorStartPosition(this.random);
    job.node.style.top = start.top;
    job.node.style.right = start.right;
    let animation: Animation;
    try {
      animation = job.node.animate(meteorFrames(), { duration, delay, easing: 'linear' });
    } catch {
      this.failMeteors('error');
      return;
    }
    job.animation = animation;
    const generation = this.meteorGeneration;
    animation.onfinish = () => {
      if (this.disposed || !this.motion || this.meteorGeneration !== generation) return;
      this.launchMeteor(job, meteorRelaunchDuration(this.random), 0);
    };
    if (this.hidden) {
      try { animation.pause(); } catch { /* Pause ist optional. */ }
    }
  }

  private stopMeteors(): void {
    this.meteorGeneration += 1;
    for (const job of this.meteorJobs) {
      if (job.animation) {
        job.animation.onfinish = null;
        try { job.animation.cancel(); } catch { /* Bereits beendet. */ }
      }
      job.node.remove();
    }
    this.meteorJobs = [];
  }

  private pauseMeteors(): void {
    for (const job of this.meteorJobs) {
      try { job.animation?.pause(); } catch { /* Pause ist optional. */ }
    }
  }

  private playMeteors(): void {
    for (const job of this.meteorJobs) {
      try { job.animation?.play(); } catch { this.failMeteors('error'); return; }
    }
  }

  private failMeteors(reason: MeteorUnavailable): void {
    this.meteorUnavailable = reason;
    this.stopMeteors();
    this.root.dataset.meteorState = reason;
  }

  private syncAnimationState(): void {
    if (this.disposed) return;
    this.root.dataset.nativeWindowHidden = String(this.nativeHidden);
    this.root.dataset.webviewHidden = String(this.docHidden);
    this.root.dataset.skyPaused = String(this.hidden || !this.motion);
    if (!this.motion) {
      this.stopMeteors();
      if (!this.meteorUnavailable) this.root.dataset.meteorState = 'off';
      return;
    }
    if (this.meteorUnavailable) {
      this.root.dataset.meteorState = this.meteorUnavailable;
      return;
    }
    this.ensureMeteors();
    if (this.meteorUnavailable) return;
    if (this.hidden) {
      this.pauseMeteors();
      this.root.dataset.meteorState = 'paused';
    } else {
      this.playMeteors();
      if (!this.meteorUnavailable) this.root.dataset.meteorState = 'active';
    }
  }
}
