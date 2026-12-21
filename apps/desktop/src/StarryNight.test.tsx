// @vitest-environment jsdom
import { StrictMode, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ApiContext } from './state/context.js';
import { EngineProvider } from './state/EngineProvider.js';
import { createMockApi, sampleConfig, sampleValues } from './test/mockApi.js';
import { AppContent } from './App.js';
import { StarryNightController } from './components/starrynight/controller.js';
import {
  DETERMINISTIC_SEED,
  METEOR_COUNT,
  TWINKLE_LAYER_COUNT,
  createMulberry32,
  createStars,
  meteorDuration,
  meteorFrames,
  meteorRelaunchDuration,
  starCount,
} from './components/starrynight/model.js';

interface FakeAnimation {
  onfinish: (() => void) | null;
  pause: ReturnType<typeof vi.fn>;
  play: ReturnType<typeof vi.fn>;
  cancel: ReturnType<typeof vi.fn>;
}

interface FakeContext {
  globalAlpha: number;
  fillStyle: string;
  scale: ReturnType<typeof vi.fn>;
  beginPath: ReturnType<typeof vi.fn>;
  arc: ReturnType<typeof vi.fn>;
  fill: ReturnType<typeof vi.fn>;
}

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly observe = vi.fn();
  readonly disconnect = vi.fn();
  readonly unobserve = vi.fn();
  constructor(readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }
  trigger(): void {
    this.callback([], this as unknown as ResizeObserver);
  }
}

const roots: HTMLElement[] = [];
const controllers: StarryNightController[] = [];
let ctx: FakeContext;
let animations: FakeAnimation[];
let animateMock: ReturnType<typeof vi.fn>;
let getContextMock: ReturnType<typeof vi.spyOn>;
let originalResizeObserver: typeof ResizeObserver | undefined;
let originalAnimateDescriptor: PropertyDescriptor | undefined;
let originalDprDescriptor: PropertyDescriptor | undefined;
let originalHiddenDescriptor: PropertyDescriptor | undefined;

function installCanvasMock(): void {
  ctx = {
    globalAlpha: 1,
    fillStyle: '',
    scale: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
  };
  getContextMock = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => ctx) as never);
}

function installAnimateMock(impl?: (frames: Keyframe[], options: KeyframeAnimationOptions) => unknown): void {
  animations = [];
  animateMock = vi.fn((frames: Keyframe[], options: KeyframeAnimationOptions) => {
    if (impl) return impl(frames, options);
    const animation: FakeAnimation = {
      onfinish: null,
      pause: vi.fn(),
      play: vi.fn(),
      cancel: vi.fn(),
    };
    animations.push(animation);
    return animation;
  });
  originalAnimateDescriptor = Object.getOwnPropertyDescriptor(HTMLSpanElement.prototype, 'animate');
  Object.defineProperty(HTMLSpanElement.prototype, 'animate', {
    configurable: true,
    writable: true,
    value: animateMock,
  });
}

function setViewport(width: number, height: number): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
}

function createRoot(width: number, height: number, dpr = 1): { root: HTMLDivElement; canvas: HTMLCanvasElement } {
  const root = document.createElement('div');
  root.className = 'sky';
  let w = width;
  let h = height;
  Object.defineProperty(root, 'clientWidth', { configurable: true, get: () => w });
  Object.defineProperty(root, 'clientHeight', { configurable: true, get: () => h });
  const canvas = document.createElement('canvas');
  canvas.className = 'starrynight-stars';
  root.append(canvas);
  document.body.append(root);
  roots.push(root);
  Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: dpr });
  (root as HTMLDivElement & { __setSize: (nw: number, nh: number) => void }).__setSize = (nw, nh) => {
    w = nw;
    h = nh;
  };
  return { root, canvas };
}

function setRootSize(root: HTMLElement, width: number, height: number): void {
  (root as HTMLElement & { __setSize: (nw: number, nh: number) => void }).__setSize(width, height);
}

function createController(root: HTMLElement, canvas: HTMLCanvasElement, motion: boolean, seed = DETERMINISTIC_SEED): StarryNightController {
  const controller = new StarryNightController({
    root,
    canvas,
    scheme: 'Base',
    motion,
    random: createMulberry32(seed),
  });
  controllers.push(controller);
  return controller;
}

beforeEach(() => {
  roots.length = 0;
  controllers.length = 0;
  FakeResizeObserver.instances = [];
  originalResizeObserver = (window as Window & { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
  Object.defineProperty(window, 'ResizeObserver', { configurable: true, writable: true, value: FakeResizeObserver });
  originalDprDescriptor = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
  originalHiddenDescriptor = Object.getOwnPropertyDescriptor(document, 'hidden');
  originalAnimateDescriptor = Object.getOwnPropertyDescriptor(HTMLSpanElement.prototype, 'animate');
  installCanvasMock();
  installAnimateMock();
  setViewport(1440, 900);
});

afterEach(() => {
  for (const controller of controllers) controller.destroy();
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const root of roots) root.remove();
  if (originalResizeObserver === undefined) {
    Reflect.deleteProperty(window, 'ResizeObserver');
  } else {
    Object.defineProperty(window, 'ResizeObserver', { configurable: true, writable: true, value: originalResizeObserver });
  }
  if (originalDprDescriptor) Object.defineProperty(window, 'devicePixelRatio', originalDprDescriptor);
  else Reflect.deleteProperty(window, 'devicePixelRatio');
  if (originalHiddenDescriptor) Object.defineProperty(document, 'hidden', originalHiddenDescriptor);
  if (originalAnimateDescriptor) Object.defineProperty(HTMLSpanElement.prototype, 'animate', originalAnimateDescriptor);
  else Reflect.deleteProperty(HTMLSpanElement.prototype, 'animate');
});

describe('P04-05 StarryNight – Modell und exakte Masterwerte', () => {
  it('ANIM-02: Sternenanzahl entspricht ceil(Breite × Höhe / 4000) für alle Referenzgrößen', () => {
    expect(starCount(1440, 900)).toBe(324);
    expect(starCount(1280, 820)).toBe(263);
    expect(starCount(940, 740)).toBe(174);
    expect(starCount(600, 900)).toBe(135);
    expect(starCount(390, 844)).toBe(83);
    expect(starCount(0, 900)).toBe(0);
    expect(starCount(-10, 10)).toBe(0);
    expect(starCount(Number.NaN, 10)).toBe(0);
  });

  it('ANIM-01/04: deterministische Sternenliste nutzt Seed 20261219 und die Master-Verteilung', () => {
    const first = createStars(1440, 900, createMulberry32(DETERMINISTIC_SEED));
    const second = createStars(1440, 900, createMulberry32(DETERMINISTIC_SEED));
    expect(first).toHaveLength(324);
    expect(second).toEqual(first);
    expect(first.every((star) => star.x >= 0 && star.x < 99)).toBe(true);
    expect(first.every((star) => star.y >= 0 && star.y < 99)).toBe(true);
    expect(first.every((star) => star.size === 1 || star.size === 2)).toBe(true);
    expect(first.every((star) => star.opacity >= 0.5 && star.opacity <= 1)).toBe(true);
    expect(first.every((star) => star.twinkle >= -1 && star.twinkle <= 3)).toBe(true);
    const twinkling = first.filter((star) => star.twinkle >= 0);
    expect(twinkling.length).toBeGreaterThan(0);
    expect(new Set(twinkling.map((star) => star.twinkle)).size).toBe(TWINKLE_LAYER_COUNT);
  });

  it('ANIM-05: Sternschnuppen-Keyframes entsprechen dem Master (315°, 1500 px, Ausblenden ab 70 %)', () => {
    expect(meteorFrames()).toEqual([
      { transform: 'rotate(315deg) translateX(0)', opacity: 1 },
      { opacity: 1, offset: 0.7 },
      { transform: 'rotate(315deg) translateX(-1500px)', opacity: 0 },
    ]);
  });

  it('ANIM-05: Master-Dauern – Erststart 3–5 s, Wiederholung 3–6 s', () => {
    const initial = new Set<number>();
    const relaunch = new Set<number>();
    for (let seed = 1; seed <= 40; seed += 1) {
      const a = createMulberry32(seed);
      const b = createMulberry32(seed);
      initial.add(meteorDuration(a));
      relaunch.add(meteorRelaunchDuration(b));
    }
    expect([...initial].sort()).toEqual([3000, 4000, 5000]);
    expect([...relaunch].sort()).toEqual([3000, 4000, 5000, 6000]);
  });
});

describe('P04-05 StarryNight – Controller, Lebenszyklus und Fehlerzustände', () => {
  it('ANIM-01/02/03/04: start erzeugt Canvas mit DPR, exakt viele Sterne, vier Twinkle-Ebenen und Glows', () => {
    const { root, canvas } = createRoot(1280, 820, 1.5);
    const controller = createController(root, canvas, false);
    controller.start();
    expect(canvas.width).toBe(1920);
    expect(canvas.height).toBe(1230);
    expect(ctx.scale).toHaveBeenCalledWith(1.5, 1.5);
    expect(ctx.arc).toHaveBeenCalledTimes(263);
    expect(ctx.fillStyle).toBe('#FFFFFF');
    expect(root.querySelectorAll('.starrynight-twinkle')).toHaveLength(4);
    const expectedGlows = createStars(1280, 820, createMulberry32(DETERMINISTIC_SEED)).filter((s) => s.twinkle >= 0).length;
    expect(root.querySelectorAll('.starrynight-glow')).toHaveLength(expectedGlows);
    expect(root.querySelectorAll('.shootingstar')).toHaveLength(0);
    expect(root.dataset.meteorState).toBe('off');
    expect(root.dataset.canvasState).toBe('ready');
    controller.destroy();
  });

  it('ANIM-05/06/07/08/09: vier Sternschnuppen, Theme-Wechsel und Wieder-Einschalten ohne Duplikate', () => {
    const { root, canvas } = createRoot(1440, 900, 1);
    const controller = createController(root, canvas, true);
    controller.start();
    expect(root.querySelectorAll('.shootingstar')).toHaveLength(METEOR_COUNT);
    expect(animateMock).toHaveBeenCalledTimes(4);
    expect(root.dataset.meteorState).toBe('active');
    for (let i = 0; i < 4; i += 1) {
      const call = animateMock.mock.calls[i];
      expect(call?.[0]).toEqual(meteorFrames());
      const options = call?.[1] as KeyframeAnimationOptions;
      expect(options.easing).toBe('linear');
      expect(options.duration).toBeGreaterThanOrEqual(3000);
      expect(options.duration).toBeLessThanOrEqual(5000);
      expect((options.delay as number) % 1000).toBe(0);
    }
    // Reguläre Wiederholung: onfinish startet genau eine neue Kette mit Dauer 3–6 s und Verzögerung 0.
    const first = animations[0];
    expect(first).toBeTruthy();
    first!.onfinish?.();
    expect(animateMock).toHaveBeenCalledTimes(5);
    const repeatOptions = animateMock.mock.calls[4]?.[1] as KeyframeAnimationOptions;
    expect(repeatOptions.delay).toBe(0);
    expect(repeatOptions.duration).toBeGreaterThanOrEqual(3000);
    expect(repeatOptions.duration).toBeLessThanOrEqual(6000);

    // Theme-Wechsel: Canvas-Farbe und Meteor-Glow aktualisieren, keine neuen Ebenen/Meteore.
    ctx.arc.mockClear();
    controller.setScheme('Orange');
    expect(ctx.fillStyle).toBe('#FFE234');
    expect(ctx.arc).toHaveBeenCalledTimes(324);
    expect(root.querySelectorAll('.starrynight-twinkle')).toHaveLength(4);
    expect(root.querySelectorAll('.shootingstar')).toHaveLength(4);
    expect(animateMock).toHaveBeenCalledTimes(5);
    expect((root.querySelector('.shootingstar') as HTMLElement).style.boxShadow).toMatch(/rgba\(255,\s*252,\s*234,\s*0\.1\)/);

    // Schnelles Umschalten: aus entfernt alles, an erzeugt genau vier neue Ketten.
    for (let i = 0; i < 3; i += 1) {
      controller.setMotion(false);
      expect(root.querySelectorAll('.shootingstar')).toHaveLength(0);
      expect(root.dataset.meteorState).toBe('off');
      controller.setMotion(true);
      expect(root.querySelectorAll('.shootingstar')).toHaveLength(4);
      controller.setMotion(true);
      expect(root.querySelectorAll('.shootingstar')).toHaveLength(4);
    }
    expect(root.querySelectorAll('.starrynight-twinkle')).toHaveLength(4);
    controller.destroy();
    // Die bereits regulär beendete erste Animation (Index 0) wird nicht erneut storniert;
    // alle danach aktuellen Ketten wurden bei „aus“ oder beim Aufräumen beendet.
    expect(animations.slice(1).every((animation) => animation.cancel.mock.calls.length >= 1)).toBe(true);
  });

  it('ANIM-13/14/15: hidden pausiert Twinkle und Meteore; sichtbar nimmt kontrolliert wieder auf', () => {
    const { root, canvas } = createRoot(1440, 900, 1);
    let hidden = false;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    const controller = createController(root, canvas, true);
    controller.start();
    expect(root.dataset.skyPaused).toBe('false');
    expect(root.dataset.meteorState).toBe('active');
    expect(animations.every((a) => a.pause.mock.calls.length === 0)).toBe(true);
    expect(animations.every((a) => a.play.mock.calls.length === 1)).toBe(true);

    hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(root.dataset.skyPaused).toBe('true');
    expect(root.dataset.meteorState).toBe('paused');
    expect(animations.every((a) => a.pause.mock.calls.length === 1)).toBe(true);

    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(root.dataset.skyPaused).toBe('false');
    expect(root.dataset.meteorState).toBe('active');
    expect(animations.every((a) => a.play.mock.calls.length === 2)).toBe(true);
    expect(animateMock).toHaveBeenCalledTimes(4);
    controller.destroy();
  });

  it('SN-REV02: nativer Fensterzustand pausiert unabhängig von document.hidden und ist idempotent', () => {
    const { root, canvas } = createRoot(1440, 900, 1);
    const controller = createController(root, canvas, true);
    controller.start();
    expect(root.dataset.nativeWindowHidden).toBe('false');
    expect(root.dataset.skyPaused).toBe('false');
    expect(root.dataset.meteorState).toBe('active');

    // Minimiert/verborgen bei weiterhin document.hidden=false.
    controller.setNativeWindowHidden(true);
    expect(root.dataset.nativeWindowHidden).toBe('true');
    expect(root.dataset.skyPaused).toBe('true');
    expect(root.dataset.meteorState).toBe('paused');
    expect(animations.every((a) => a.pause.mock.calls.length === 1)).toBe(true);
    // Doppelte Meldung erzeugt keine zusätzliche Aktion.
    controller.setNativeWindowHidden(true);
    expect(animations.every((a) => a.pause.mock.calls.length === 1)).toBe(true);

    // Wiederherstellung nimmt die bestehenden Ketten wieder auf.
    controller.setNativeWindowHidden(false);
    expect(root.dataset.skyPaused).toBe('false');
    expect(root.dataset.meteorState).toBe('active');
    expect(animations.every((a) => a.play.mock.calls.length === 2)).toBe(true);
    expect(animateMock).toHaveBeenCalledTimes(4);

    // Schnelle Zustandswechsel: letzter Zustand gewinnt.
    controller.setNativeWindowHidden(true);
    controller.setNativeWindowHidden(false);
    controller.setNativeWindowHidden(true);
    expect(root.dataset.skyPaused).toBe('true');
    expect(root.dataset.meteorState).toBe('paused');
    controller.destroy();
  });

  it('ANIM-16: schnelle Größenänderungen werden entprellt; 0-Abmessungen und DPI-Wechsel sind sicher', () => {
    vi.useFakeTimers();
    const { root, canvas } = createRoot(1280, 820, 1);
    const controller = createController(root, canvas, false);
    controller.start();
    expect(ctx.arc).toHaveBeenCalledTimes(263);
    expect(FakeResizeObserver.instances).toHaveLength(1);
    ctx.arc.mockClear();

    setRootSize(root, 1440, 900);
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
    FakeResizeObserver.instances[0]?.trigger();
    vi.advanceTimersByTime(149);
    expect(ctx.arc).toHaveBeenCalledTimes(0);
    vi.advanceTimersByTime(1);
    expect(ctx.arc).toHaveBeenCalledTimes(324);
    expect(root.querySelectorAll('.starrynight-twinkle')).toHaveLength(4);

    // Vorübergehende 0-Abmessungen: kein Fehler, keine Zerstörung der Ebenen.
    setRootSize(root, 0, 0);
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(150);
    expect(root.querySelectorAll('.starrynight-twinkle')).toHaveLength(4);

    // Rückkehr auf 940 × 740 bei DPR 2: neue Sternenanzahl 174 und korrekte Canvas-Auflösung.
    setRootSize(root, 940, 740);
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 });
    ctx.arc.mockClear();
    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(150);
    expect(ctx.arc).toHaveBeenCalledTimes(174);
    expect(canvas.width).toBe(1880);
    expect(canvas.height).toBe(1480);
    expect(root.querySelectorAll('.starrynight-twinkle')).toHaveLength(4);
    controller.destroy();
  });

  it('ANIM-22: deterministischer Testmodus nutzt einen eigenen Mulberry32-Strom unabhängig von Math.random', () => {
    const key = '__FHCC_DETERMINISTIC__';
    const original = (window as unknown as Record<string, unknown>)[key];
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0.424242);
    try {
      (window as unknown as Record<string, unknown>)[key] = { seed: DETERMINISTIC_SEED };
      const first = createRoot(1440, 900, 1);
      const controllerA = new StarryNightController({ root: first.root, canvas: first.canvas, scheme: 'Base', motion: false });
      controllers.push(controllerA);
      controllerA.start();
      const expected = createStars(1440, 900, createMulberry32(DETERMINISTIC_SEED)).filter((s) => s.twinkle >= 0).length;
      expect(first.root.querySelectorAll('.starrynight-glow')).toHaveLength(expected);
      const styleA = Array.from(first.root.querySelectorAll('.starrynight-glow')).map((el) => el.getAttribute('style'));
      expect(randomSpy).not.toHaveBeenCalled();
      controllerA.destroy();

      const second = createRoot(1440, 900, 1);
      const controllerB = new StarryNightController({ root: second.root, canvas: second.canvas, scheme: 'Base', motion: false });
      controllers.push(controllerB);
      controllerB.start();
      const styleB = Array.from(second.root.querySelectorAll('.starrynight-glow')).map((el) => el.getAttribute('style'));
      expect(styleB).toEqual(styleA);
      expect(randomSpy).not.toHaveBeenCalled();
      controllerB.destroy();
    } finally {
      if (original === undefined) Reflect.deleteProperty(window, key);
      else (window as unknown as Record<string, unknown>)[key] = original;
    }
  });

  it('ANIM-17/18/24: mehrfaches Mounten, Unmounten und Zustandswechsel hinterlassen keine Ressourcen', () => {
    const { root, canvas } = createRoot(1440, 900, 1);
    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    let expectedAnimations = 0;
    for (let cycle = 0; cycle < 8; cycle += 1) {
      const controller = createController(root, canvas, true);
      controller.start();
      expect(root.querySelectorAll('.shootingstar')).toHaveLength(4);
      expect(root.querySelectorAll('.starrynight-twinkle')).toHaveLength(4);
      controller.destroy();
      expectedAnimations += 4;
      expect(root.querySelectorAll('.starrynight-twinkle')).toHaveLength(0);
      expect(root.querySelectorAll('.starrynight-glow')).toHaveLength(0);
      expect(root.querySelectorAll('.shootingstar')).toHaveLength(0);
      expect(root.children).toHaveLength(1);
    }
    expect(animations).toHaveLength(expectedAnimations);
    expect(animations.every((animation) => animation.cancel.mock.calls.length === 1)).toBe(true);
    expect(FakeResizeObserver.instances).toHaveLength(8);
    expect(FakeResizeObserver.instances.every((observer) => observer.disconnect.mock.calls.length === 1)).toBe(true);
    const addedResize = addSpy.mock.calls.filter(([name]) => name === 'resize').length;
    const removedResize = removeSpy.mock.calls.filter(([name]) => name === 'resize').length;
    expect(addedResize).toBe(8);
    expect(removedResize).toBe(8);

    // Wiederholte Zustandswechsel ohne Wachstum.
    const stable = createController(root, canvas, true);
    stable.start();
    const baselineNodes = root.querySelectorAll('*').length;
    for (let i = 0; i < 20; i += 1) {
      stable.setMotion(i % 2 === 0);
      stable.setScheme(i % 2 === 0 ? 'Galaxy' : 'Base');
      expect(root.querySelectorAll('*').length).toBeLessThanOrEqual(baselineNodes);
    }
    stable.destroy();
  });

  it('ANIM-19: Canvas- und WAAPI-Fehler werden sicher abgefangen und gekennzeichnet', () => {
    getContextMock.mockImplementation((() => { throw new Error('Canvas blockiert'); }) as never);
    const { root, canvas } = createRoot(1280, 820, 1);
    const controller = createController(root, canvas, true);
    expect(() => controller.start()).not.toThrow();
    expect(root.dataset.canvasState).toBe('unavailable');
    expect(root.dataset.meteorState).toBe('active');
    controller.destroy();

    // WAAPI nicht verfügbar: betroffener Effekt wird deaktiviert, kein Absturz.
    Reflect.deleteProperty(HTMLSpanElement.prototype, 'animate');
    installCanvasMock();
    const second = createRoot(1280, 820, 1);
    const noWaapi = createController(second.root, second.canvas, true);
    expect(() => noWaapi.start()).not.toThrow();
    expect(second.root.dataset.meteorState).toBe('unsupported');
    expect(second.root.querySelectorAll('.shootingstar')).toHaveLength(0);
    expect(second.root.querySelectorAll('.starrynight-twinkle')).toHaveLength(4);
    noWaapi.destroy();

    // WAAPI vorhanden, wirft aber beim Start: sicherer Fehlerzustand.
    installAnimateMock(() => { throw new Error('WAAPI-Fehler'); });
    const third = createRoot(1280, 820, 1);
    const failing = createController(third.root, third.canvas, true);
    expect(() => failing.start()).not.toThrow();
    expect(third.root.dataset.meteorState).toBe('error');
    expect(third.root.querySelectorAll('.shootingstar')).toHaveLength(0);
    failing.destroy();
  });

  it('ANIM-21: Hintergrund ist dekorativ, nicht fokussierbar und nicht Teil der Tab-Reihenfolge', async () => {
    const api = createMockApi({
      getConfig: async () => sampleConfig(0, sampleValues({ appearance: { scheme: 'Base', motion: true } })),
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <StrictMode>
        <ApiContext.Provider value={{ api }}>
          <EngineProvider api={api} pollIntervalMs={60_000} maxPollIntervalMs={60_000}>
            <MemoryRouter initialEntries={['/']}>{children}</MemoryRouter>
          </EngineProvider>
        </ApiContext.Provider>
      </StrictMode>
    );
    const originalClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    const originalClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return (this as HTMLElement).classList?.contains('sky') ? window.innerWidth : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return (this as HTMLElement).classList?.contains('sky') ? window.innerHeight : 0; } });
    const { unmount } = render(<AppContent />, { wrapper });
    const sky = await waitFor(() => {
      const node = document.querySelector('.sky');
      expect(node).toBeTruthy();
      return node as HTMLElement;
    });
    await waitFor(() => expect(document.querySelectorAll('.shootingstar')).toHaveLength(4));
    // StrictMode: genau eine Hintergrundinstanz und genau vier Twinkle-Ebenen.
    expect(document.querySelectorAll('.sky')).toHaveLength(1);
    expect(document.querySelectorAll('.starrynight-twinkle')).toHaveLength(4);
    expect(sky.getAttribute('aria-hidden')).toBe('true');
    expect(sky.querySelectorAll('button, a, input, select, textarea, [tabindex]')).toHaveLength(0);
    expect(sky.id).toBe('sky');
    unmount();
    await waitFor(() => expect(document.querySelector('.sky')).toBeNull());
    expect(document.querySelectorAll('.shootingstar')).toHaveLength(0);
    if (originalClientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', originalClientWidth);
    else Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    if (originalClientHeight) Object.defineProperty(HTMLElement.prototype, 'clientHeight', originalClientHeight);
    else Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });

  it('SN-REV01/02: genau ein nativer Fenster-Listener unter StrictMode; Initialzustand und Cleanup vollständig', async () => {
    const listeners = new Set<(activity: { minimized: boolean; visible: boolean; focused: boolean; hidden: boolean }) => void>();
    const subscribe = vi.fn(async (listener: (activity: { minimized: boolean; visible: boolean; focused: boolean; hidden: boolean }) => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    });
    const getWindowActivity = vi.fn(async () => ({ minimized: true, visible: true, focused: false, hidden: true }));
    const api = createMockApi({
      getConfig: async () => sampleConfig(0, sampleValues({ appearance: { scheme: 'Base', motion: true } })),
      getWindowActivity,
      subscribeWindowActivity: subscribe,
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <StrictMode>
        <ApiContext.Provider value={{ api }}>
          <EngineProvider api={api} pollIntervalMs={60_000} maxPollIntervalMs={60_000}>
            <MemoryRouter initialEntries={['/']}>{children}</MemoryRouter>
          </EngineProvider>
        </ApiContext.Provider>
      </StrictMode>
    );
    const originalClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    const originalClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return (this as HTMLElement).classList?.contains('sky') ? window.innerWidth : 0; } });
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return (this as HTMLElement).classList?.contains('sky') ? window.innerHeight : 0; } });
    const { unmount } = render(<AppContent />, { wrapper });
    const sky = await waitFor(() => {
      const node = document.querySelector('.sky');
      expect(node).toBeTruthy();
      return node as HTMLElement;
    });
    await waitFor(() => expect(listeners.size).toBe(1));
    // Initialzustand kommt aus der nativen Abfrage und pausiert den Hintergrund.
    await waitFor(() => expect(sky.dataset.nativeWindowHidden).toBe('true'));
    expect(sky.dataset.skyPaused).toBe('true');
    expect(sky.dataset.meteorState).toBe('paused');
    expect(subscribe).toHaveBeenCalled();
    // Fokusverlust allein (focused=false, visible=true, minimized=false) pausiert nicht.
    for (const listener of listeners) listener({ minimized: false, visible: true, focused: false, hidden: false });
    expect(sky.dataset.nativeWindowHidden).toBe('false');
    expect(sky.dataset.skyPaused).toBe('false');
    expect(sky.dataset.meteorState).toBe('active');
    // Schnelle Wechsel: letzter nativer Zustand gewinnt.
    for (const listener of listeners) listener({ minimized: false, visible: false, focused: false, hidden: true });
    for (const listener of listeners) listener({ minimized: false, visible: true, focused: true, hidden: false });
    for (const listener of listeners) listener({ minimized: true, visible: true, focused: false, hidden: true });
    expect(sky.dataset.skyPaused).toBe('true');
    expect(sky.dataset.meteorState).toBe('paused');
    unmount();
    await waitFor(() => expect(listeners.size).toBe(0));
    expect(document.querySelector('.sky')).toBeNull();
    if (originalClientWidth) Object.defineProperty(HTMLElement.prototype, 'clientWidth', originalClientWidth);
    else Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    if (originalClientHeight) Object.defineProperty(HTMLElement.prototype, 'clientHeight', originalClientHeight);
    else Reflect.deleteProperty(HTMLElement.prototype, 'clientHeight');
  });
});
