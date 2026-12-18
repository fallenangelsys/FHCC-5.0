/* FHCC 5.0 – Elektron-Prototyp: StarryNight-inspirierter Sternenhimmel.
 * Reines Canvas-2D, keine Abhängigkeiten, keine Netzwerkzugriffe.
 * Sterne driften langsam, funkeln dezent; gelegentlich eine Sternschnuppe.
 */
(() => {
  'use strict';

  const canvas = document.getElementById('starfield');
  const ctx = canvas.getContext('2d', { alpha: true });
  let width = 0;
  let height = 0;
  let dpr = 1;
  let enabled = true;
  let rafId = 0;
  let last = 0;
  let time = 0;
  let stars = [];
  let shooting = null;
  let nextShootingAt = 4200;
  let palette = { star: '255, 255, 255', accent: '124, 92, 255', glow: '167, 139, 250' };
  let theme = 'dark';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildStars() {
    const rnd = mulberry32(0xfa11e4);
    const density = Math.max(70, Math.min(240, Math.round((width * height) / 8500)));
    stars = Array.from({ length: density }, () => {
      const depth = rnd();
      return {
        x: rnd() * width,
        y: rnd() * height,
        r: 0.35 + depth * 1.35,
        base: 0.22 + rnd() * 0.62,
        phase: rnd() * Math.PI * 2,
        speed: 0.35 + rnd() * 1.4,
        vx: (0.0035 + depth * 0.009) * (0.5 + rnd()),
        vy: (0.002 + depth * 0.006) * (0.4 + rnd()),
        tint: rnd() > 0.86 ? 'accent' : 'star',
      };
    });
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
    if (!enabled) drawStatic();
  }

  function starColor(tint, alpha) {
    const rgb = tint === 'accent' ? palette.glow : palette.star;
    return `rgba(${rgb}, ${alpha.toFixed(3)})`;
  }

  function draw(timeMs) {
    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
      const twinkle = 0.68 + 0.32 * Math.sin(timeMs * 0.001 * s.speed + s.phase);
      const alpha = Math.max(0.05, Math.min(0.95, s.base * twinkle));
      ctx.beginPath();
      ctx.fillStyle = starColor(s.tint, alpha);
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.r > 1.25) {
        ctx.beginPath();
        ctx.fillStyle = starColor(s.tint, alpha * 0.18);
        ctx.arc(s.x, s.y, s.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (shooting) {
      const p = Math.min(1, (timeMs - shooting.start) / shooting.duration);
      const ease = p * p * (3 - 2 * p);
      const x = shooting.x + shooting.dx * ease;
      const y = shooting.y + shooting.dy * ease;
      const trailX = x - shooting.dx * 0.16;
      const trailY = y - shooting.dy * 0.16;
      const fade = Math.sin(Math.PI * p);
      const grad = ctx.createLinearGradient(trailX, trailY, x, y);
      grad.addColorStop(0, `rgba(${palette.glow}, 0)`);
      grad.addColorStop(1, `rgba(${palette.glow}, ${(0.85 * fade).toFixed(3)})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(trailX, trailY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.9 * fade).toFixed(3)})`;
      ctx.arc(x, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
      if (p >= 1) shooting = null;
    }
  }

  function drawStatic() {
    ctx.clearRect(0, 0, width, height);
    for (const s of stars) {
      ctx.beginPath();
      ctx.fillStyle = starColor(s.tint, Math.min(0.8, s.base));
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function tick(now) {
    if (!enabled) return;
    if (!last) last = now;
    const dt = Math.min(64, now - last);
    last = now;
    time += dt;

    for (const s of stars) {
      s.x += s.vx * dt * 0.06;
      s.y += s.vy * dt * 0.06;
      if (s.x > width + 4) s.x = -4;
      if (s.y > height + 4) s.y = -4;
    }

    if (!shooting && time > nextShootingAt) {
      const startX = width * (0.15 + Math.random() * 0.7);
      const startY = height * (0.04 + Math.random() * 0.3);
      const len = 180 + Math.random() * 160;
      const angle = (Math.PI / 180) * (118 + Math.random() * 22);
      shooting = {
        start: time,
        duration: 900 + Math.random() * 500,
        x: startX,
        y: startY,
        dx: Math.cos(angle) * len,
        dy: Math.sin(angle) * len,
      };
      nextShootingAt = time + 5200 + Math.random() * 5200;
    }

    draw(time);
    rafId = requestAnimationFrame(tick);
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (enabled) {
      last = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    } else {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      shooting = null;
      drawStatic();
    }
  }

  function setPalette(next) {
    palette = { ...palette, ...next };
    if (!enabled) drawStatic();
  }

  function setTheme(nextTheme) {
    theme = nextTheme;
    palette = theme === 'light'
      ? { star: '76, 84, 128', accent: palette.accent, glow: palette.glow }
      : { star: '235, 240, 255', accent: palette.accent, glow: palette.glow };
    if (!enabled) drawStatic();
  }

  window.addEventListener('resize', resize);
  resize();
  setEnabled(true);

  window.FHCCStarfield = { setEnabled, setPalette, setTheme, isEnabled: () => enabled };
})();
