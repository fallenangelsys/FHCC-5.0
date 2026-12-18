/* FHCC 5.0 – Tauri 2 Prototyp · Frontend (nur synthetische Daten, kein Netzwerk) */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => new Intl.NumberFormat('de-DE').format(n);
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const clone = (o) => JSON.parse(JSON.stringify(o));
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const afterPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

const tauri = window.__TAURI__ || null;
const invoke = tauri && tauri.core ? tauri.core.invoke.bind(tauri.core) : null;

const MODULE_STATUS = {
  ready: { label: 'Bereit', tone: 'success' },
  running: { label: 'Läuft', tone: 'info' },
  attention: { label: 'Hinweise', tone: 'warning' },
  blocked: { label: 'Blockiert', tone: 'danger' },
  disabled: { label: 'Inaktiv', tone: 'neutral' },
};
function effectiveStatus(m) { if (!m.enabled) return 'disabled'; return m.status === 'disabled' ? 'ready' : m.status; }
const BOOSTER_KIND = { tier: 'Staffelrolle', color: 'Farbrolle', separator: 'Rollentrenner' };
const PRESENCE = { online: 'Online', idle: 'Abwesend', dnd: 'Bitte nicht stören', offline: 'Offline' };
const BRAND_TAGS = ['Community', 'Support', 'Economy', 'Verify V5', 'Events', 'Musik'];
const MEMBER_ROLES = ['Alle', 'Mitglied', 'Verifiziert', 'Booster', 'Veteran', 'Moderation'];
const MEMBER_STATUS = [
  ['all', 'Alle Status'],
  ['online', 'Online'],
  ['verified', 'Verifiziert'],
  ['unverified', 'Unverifiziert'],
  ['booster', 'Booster'],
];
const MEMBER_SORT = [
  ['name', 'Sortierung: Name'],
  ['level', 'Sortierung: Level'],
  ['coins', 'Sortierung: Coins'],
  ['joined', 'Sortierung: Beitritt'],
  ['lastSeen', 'Sortierung: Aktivität'],
];

const state = {
  data: null,
  cli: {},
  view: 'dashboard',
  theme: 'dark',
  accent: 'aurora',
  animations: true,
  errorState: false,
  scale: 1,
  modules: [],
  modulesLoaded: false,
  modulesLoading: false,
  modulesLoadToken: 0,
  moduleSearch: '',
  moduleCategory: 'Alle',
  moduleStatus: 'Alle',
  moduleOnlyEnabled: false,
  dashboardLoading: false,
  boosters: [],
  boosterSearch: '',
  boosterKind: 'Alle',
  boosterOnlyActive: false,
  members: [],
  memberView: [],
  memberSearch: '',
  memberRole: 'Alle',
  memberStatus: 'all',
  memberSort: 'name',
  memberSelected: new Set(),
  memberScrollRaf: 0,
  branding: null,
  brandingSaved: null,
  brandingBannerAnim: true,
};

const benchErrors = [];
window.addEventListener('error', (e) => benchErrors.push(String((e && e.message) || e || 'error')));
window.addEventListener('unhandledrejection', (e) => benchErrors.push(String((e && e.reason) || 'rejection')));

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
function hexToRgb(hex) {
  const h = String(hex || '#7c5cff').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  return ((parts[0] || '?')[0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
}
function validView(v) {
  return ['dashboard', 'modules', 'boosters', 'branding', 'members'].includes(v) ? v : 'dashboard';
}
const searchIcon = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><circle cx="7" cy="7" r="4.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.4 10.4L14 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

function buildMemberRows(base, count) {
  const rows = [];
  for (let i = 0; i < count; i++) {
    const m = base[i % base.length];
    const roundNo = Math.floor(i / base.length);
    rows.push({
      ...m,
      rowId: i,
      id: String(BigInt(m.id) + BigInt(roundNo)),
      displayName: roundNo === 0 ? m.displayName : `${m.displayName} ${roundNo + 1}`,
      username: roundNo === 0 ? m.username : `${m.username}_${roundNo + 1}`,
      coins: (m.coins + roundNo * 137) % 50000,
      level: ((m.level + roundNo * 3) % 99) + 1,
      joinedDaysAgo: m.joinedDaysAgo + roundNo * 11,
      lastSeenHoursAgo: (m.lastSeenHoursAgo + roundNo * 5) % 900,
    });
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* Theme / accent / scale                                              */
/* ------------------------------------------------------------------ */
function setTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = state.theme;
  $$('.seg-btn').forEach((b) => {
    const on = b.dataset.themeBtn === state.theme;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (!state.animations) drawSky(0);
}

function applyAccent(id) {
  if (!state.data) return;
  const a = state.data.accents.find((x) => x.id === id) || state.data.accents[0];
  state.accent = a.id;
  const rgb = hexToRgb(a.color);
  const root = document.documentElement;
  root.style.setProperty('--accent', a.color);
  root.style.setProperty('--accent-glow', a.glow);
  root.style.setProperty('--accent-soft', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`);
  root.style.setProperty('--accent-strong', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.42)`);
  root.dataset.accent = a.id;
  $$('.accent-dot').forEach((d) => d.classList.toggle('active', d.dataset.accent === a.id));
  $$('.accent-option').forEach((o) => o.classList.toggle('active', o.dataset.accent === a.id));
  if (!state.animations) drawSky(0);
}

function applyScale() {
  const s = Number(state.scale);
  document.documentElement.style.zoom = s && s !== 1 ? String(s) : '';
}

function setAnimations(on) {
  state.animations = !!on;
  const a = $('#anim-toggle');
  if (a) a.checked = state.animations;
  const b = $('#brand-anim-global');
  if (b) b.checked = state.animations;
  startSky();
}

/* ------------------------------------------------------------------ */
/* Starfield                                                           */
/* ------------------------------------------------------------------ */
const sky = { canvas: null, ctx: null, stars: [], w: 0, h: 0, dpr: 1, raf: 0, running: false, shoot: null, nextShoot: 4200 };
function initSky() {
  sky.canvas = $('#sky');
  sky.ctx = sky.canvas.getContext('2d');
  let seed = 0x5f0c0de;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  sky.stars = Array.from({ length: 190 }, () => ({
    x: rnd(), y: rnd(), r: 0.4 + rnd() * 1.5, a: 0.22 + rnd() * 0.72,
    tw: 0.5 + rnd() * 1.8, ph: rnd() * Math.PI * 2,
    dx: (rnd() - 0.5) * 0.000014, dy: (rnd() - 0.5) * 0.000009,
  }));
  resizeSky();
  window.addEventListener('resize', resizeSky);
  startSky();
}
function resizeSky() {
  if (!sky.canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  sky.dpr = dpr;
  sky.w = window.innerWidth;
  sky.h = window.innerHeight;
  sky.canvas.width = Math.max(1, Math.round(sky.w * dpr));
  sky.canvas.height = Math.max(1, Math.round(sky.h * dpr));
  sky.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!state.animations) drawSky(0);
}
function startSky() {
  if (!sky.ctx) return;
  if (sky.raf) cancelAnimationFrame(sky.raf);
  sky.raf = 0;
  if (!state.animations) { drawSky(0); return; }
  sky.running = true;
  let lastT = 0;
  const loop = (t) => {
    if (!state.animations) { sky.running = false; return; }
    drawSky(t);
    sky.raf = requestAnimationFrame(loop);
  };
  sky.raf = requestAnimationFrame(loop);
}
function drawSky(t) {
  const ctx = sky.ctx;
  if (!ctx || !sky.w || !sky.h) return;
  const W = sky.w, H = sky.h;
  const light = state.theme === 'light';
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (light) {
    grad.addColorStop(0, '#f2f5fd');
    grad.addColorStop(0.55, '#e8edf9');
    grad.addColorStop(1, '#dfe7f8');
  } else {
    grad.addColorStop(0, '#050814');
    grad.addColorStop(0.55, '#0a1024');
    grad.addColorStop(1, '#0d1733');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // accent nebula glows
  const a = (state.data && state.data.accents.find((x) => x.id === state.accent)) || { color: '#7c5cff' };
  const rgb = hexToRgb(a.color);
  const glow = ctx.createRadialGradient(W * 0.18, H * 0.1, 0, W * 0.18, H * 0.1, Math.max(W, H) * 0.55);
  glow.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${light ? 0.14 : 0.22})`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const glow2 = ctx.createRadialGradient(W * 0.86, H * 0.86, 0, W * 0.86, H * 0.86, Math.max(W, H) * 0.5);
  glow2.addColorStop(0, light ? 'rgba(56, 189, 248, 0.12)' : 'rgba(56, 189, 248, 0.12)');
  glow2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);
  // stars
  const starRGB = light ? '70, 85, 140' : '235, 240, 255';
  for (const s of sky.stars) {
    let x = s.x + (state.animations ? s.dx * t : 0);
    let y = s.y + (state.animations ? s.dy * t : 0);
    x = ((x % 1) + 1) % 1;
    y = ((y % 1) + 1) % 1;
    const twinkle = state.animations ? 0.62 + 0.38 * Math.sin(t * 0.001 * s.tw + s.ph) : 1;
    ctx.beginPath();
    ctx.fillStyle = `rgba(${starRGB}, ${(s.a * twinkle * (light ? 0.6 : 1)).toFixed(3)})`;
    ctx.arc(x * W, y * H, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // shooting star (only while animating)
  if (state.animations) {
    if (!sky.shoot && t > sky.nextShoot) {
      const sx = W * (0.15 + 0.65 * ((Math.sin(t * 0.00013) + 1) / 2));
      const sy = H * (0.06 + 0.22 * ((Math.cos(t * 0.00017) + 1) / 2));
      sky.shoot = { x: sx, y: sy, vx: 420 + (Math.sin(t) + 1) * 60, vy: 190 + (Math.cos(t) + 1) * 30, born: t, life: 780 };
      sky.nextShoot = t + 6200 + 3800 * ((Math.sin(t * 0.001) + 1) / 2);
    }
    if (sky.shoot) {
      const age = t - sky.shoot.born;
      const p = age / sky.shoot.life;
      if (p >= 1) sky.shoot = null;
      else {
        const s = sky.shoot;
        const hx = s.x + (s.vx * age) / 1000;
        const hy = s.y + (s.vy * age) / 1000;
        const tx = hx - s.vx * 0.16;
        const ty = hy - s.vy * 0.16;
        const lg = ctx.createLinearGradient(tx, ty, hx, hy);
        const alpha = Math.sin(Math.PI * p) * (light ? 0.55 : 0.9);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(1, `rgba(255, 244, 214, ${alpha.toFixed(3)})`);
        ctx.strokeStyle = lg;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Tooltips                                                            */
/* ------------------------------------------------------------------ */
let tipTarget = null;
function showTooltip(el) {
  const text = el.getAttribute('data-tooltip');
  if (!text) return;
  tipTarget = el;
  const tip = $('#tooltip');
  tip.textContent = text;
  tip.classList.add('show');
  const r = el.getBoundingClientRect();
  const tr = tip.getBoundingClientRect();
  let left = r.left + r.width / 2 - tr.width / 2;
  let top = r.bottom + 8;
  if (top + tr.height > window.innerHeight - 6) top = r.top - tr.height - 8;
  left = clamp(left, 6, window.innerWidth - tr.width - 6);
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}
function hideTooltip() {
  tipTarget = null;
  const tip = $('#tooltip');
  if (tip) tip.classList.remove('show');
}
function bindTooltips() {
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest && e.target.closest('[data-tooltip]');
    if (el) showTooltip(el);
    else if (tipTarget) hideTooltip();
  });
  document.addEventListener('pointerout', (e) => {
    if (!tipTarget) return;
    const el = e.target.closest && e.target.closest('[data-tooltip]');
    if (el === tipTarget && !(e.relatedTarget && tipTarget.contains(e.relatedTarget))) hideTooltip();
  });
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest && e.target.closest('[data-tooltip]');
    if (el) showTooltip(el);
  });
  document.addEventListener('focusout', () => { if (tipTarget) hideTooltip(); });
}

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */
const TOAST_ICONS = { success: '✓', warning: '!', danger: '✕', info: 'i' };
function showToast(title, message = '', tone = 'success', opts = {}) {
  const box = $('#toasts');
  if (!box) return;
  while (box.children.length >= 4) box.removeChild(box.firstElementChild);
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.setAttribute('role', tone === 'danger' ? 'alert' : 'status');
  el.innerHTML = `<span class="t-icon" aria-hidden="true">${TOAST_ICONS[tone] || 'i'}</span>
    <span class="t-body"><span class="t-title">${esc(title)}</span>${message ? `<span class="t-msg"> ${esc(message)}</span>` : ''}</span>
    <button type="button" class="t-close" aria-label="Benachrichtigung schließen">✕</button>`;
  const remove = () => {
    if (!el.isConnected) return;
    el.classList.add('out');
    setTimeout(() => { if (el.isConnected) el.remove(); }, 220);
  };
  el.querySelector('.t-close').addEventListener('click', remove);
  box.appendChild(el);
  const duration = opts.duration === undefined ? 3600 : opts.duration;
  if (duration > 0) setTimeout(remove, duration);
}

/* ------------------------------------------------------------------ */
/* Dialogs                                                             */
/* ------------------------------------------------------------------ */
const dialogState = { open: false, lastFocus: null, keyHandler: null };
function openDialog({ title, subtitle = '', bodyHTML, wide = false, actions = [], onMount = null }) {
  closeDialog(true);
  dialogState.lastFocus = document.activeElement;
  const root = $('#dialog-root');
  root.innerHTML = `<div class="modal-overlay" data-overlay>
    <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
      <div class="modal-head">
        <div><h2 id="modal-title">${esc(title)}</h2>${subtitle ? `<div class="modal-sub">${esc(subtitle)}</div>` : ''}</div>
        <button type="button" class="icon-btn" data-dialog-close aria-label="Dialog schließen" data-tooltip="Schließen (Esc)">✕</button>
      </div>
      <div class="modal-body">${bodyHTML}</div>
      <div class="modal-foot">${actions.map((a, i) => `<button type="button" class="btn ${a.cls || ''}" data-dialog-action="${i}">${esc(a.label)}</button>`).join('')}</div>
    </div>
  </div>`;
  dialogState.open = true;
  const modal = $('.modal', root);
  const overlay = $('[data-overlay]', root);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closeDialog(); });
  $$('[data-dialog-close]', root).forEach((b) => b.addEventListener('click', () => closeDialog()));
  $$('[data-dialog-action]', root).forEach((b) => b.addEventListener('click', () => {
    const action = actions[Number(b.dataset.dialogAction)];
    if (!action) return;
    const keep = action.onClick ? action.onClick(modal) : undefined;
    if (keep !== false) closeDialog();
  }));
  dialogState.keyHandler = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDialog(); return; }
    if (e.key === 'Tab') {
      const f = $$('button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter((el) => !el.disabled && el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  document.addEventListener('keydown', dialogState.keyHandler, true);
  if (onMount) onMount(modal);
  const focusTarget = $('[autofocus]', modal) || $('.modal-body button, .modal-body input, .modal-body select, .modal-body textarea', modal) || modal;
  requestAnimationFrame(() => { try { focusTarget.focus(); } catch { /* ignore */ } });
  return modal;
}
function closeDialog(silent = false) {
  const root = $('#dialog-root');
  if (!dialogState.open) { if (root) root.innerHTML = ''; return; }
  if (dialogState.keyHandler) document.removeEventListener('keydown', dialogState.keyHandler, true);
  dialogState.open = false;
  if (root) root.innerHTML = '';
  if (!silent && dialogState.lastFocus && document.contains(dialogState.lastFocus)) {
    try { dialogState.lastFocus.focus(); } catch { /* ignore */ }
  }
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */
function renderNav() {
  const nav = $('#nav');
  if (!nav || !state.data) return;
  nav.innerHTML = state.data.navigation.map((n, i) => `<button type="button" class="nav-item ${state.view === n.id ? 'active' : ''}" data-nav="${esc(n.id)}" aria-current="${state.view === n.id ? 'page' : 'false'}"><span class="nav-icon" aria-hidden="true">${esc(n.icon)}</span><span class="nav-label">${esc(n.label)}</span><kbd>Strg+${i + 1}</kbd></button>`).join('');
}
function renderAccentRow() {
  const row = $('#accent-row');
  if (!row || !state.data) return;
  row.innerHTML = state.data.accents.map((a) => `<button type="button" class="accent-dot ${state.accent === a.id ? 'active' : ''}" data-accent="${esc(a.id)}" style="--dot:${esc(a.color)}" data-tooltip="Akzentfarbe: ${esc(a.name)}" aria-label="Akzentfarbe ${esc(a.name)}" aria-pressed="${state.accent === a.id}"></button>`).join('');
}
function setView(view) {
  const target = validView(view);
  if (!state.data) return;
  state.view = target;
  renderNav();
  const viewEl = $('#view');
  if (!viewEl) return;
  viewEl.scrollTop = 0;
  renderView();
}
function renderView() {
  switch (state.view) {
    case 'dashboard': renderDashboardView(); break;
    case 'modules': renderModulesView(); break;
    case 'boosters': renderBoostersView(); break;
    case 'branding': renderBrandingView(); break;
    case 'members': renderMembersView(); break;
    default: renderDashboardView();
  }
}
function focusSearch() {
  const map = { modules: '#module-search', boosters: '#booster-search', members: '#member-search' };
  const el = map[state.view] ? $(map[state.view]) : null;
  if (el) { el.focus(); el.select(); return; }
  setView('modules');
  const tryFocus = () => {
    const input = $('#module-search');
    if (input) { input.focus(); input.select(); }
    else if (!state.modulesLoaded) setTimeout(tryFocus, 120);
  };
  setTimeout(tryFocus, 40);
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */
function activityChartSVG() {
  const rows = state.data.activity;
  const W = 640, H = 200, padL = 34, padR = 10, padT = 12, padB = 24;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const maxMsg = Math.max(...rows.map((r) => r.messages));
  const maxVoice = Math.max(...rows.map((r) => r.voiceMinutes));
  const slot = innerW / rows.length;
  const barW = slot * 0.58;
  const bars = rows.map((r, i) => {
    const h = (r.messages / maxMsg) * innerH;
    const x = padL + i * slot + (slot - barW) / 2;
    const y = padT + innerH - h;
    return `<rect class="bar" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2.5" data-tooltip="${String(r.hour).padStart(2, '0')}:00 · ${r.messages} Nachrichten · ${r.voiceMinutes} min Sprache"></rect>`;
  }).join('');
  const pts = rows.map((r, i) => `${(padL + i * slot + slot / 2).toFixed(1)},${(padT + innerH - (r.voiceMinutes / maxVoice) * innerH).toFixed(1)}`).join(' ');
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const y = padT + innerH * f;
    return `<line class="grid-line" x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}"></line><text class="axis-label" x="${padL - 6}" y="${y + 3}" text-anchor="end">${Math.round(maxMsg * (1 - f))}</text>`;
  }).join('');
  const labels = [0, 6, 12, 18, 23].map((h) => `<text class="axis-label" x="${(padL + h * slot + slot / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${String(h).padStart(2, '0')}:00</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Synthetische Aktivität der letzten 24 Stunden">${grid}${bars}<polyline class="voice-line" points="${pts}"></polyline>${labels}</svg>`;
}
function dashboardBodyHTML() {
  if (state.dashboardLoading) {
    return `<div class="stat-grid">${Array.from({ length: 6 }, () => '<div class="card skeleton-card"><div class="skeleton line short"></div><div class="skeleton line" style="height:26px;width:52%"></div><div class="skeleton line mid"></div></div>').join('')}</div>
      <div class="card skeleton-card"><div class="skeleton line short"></div><div class="skeleton line mid"></div><div class="skeleton" style="height:150px"></div></div>`;
  }
  const d = state.data.dashboard;
  const stats = d.stats.map((s) => `<div class="card stat-card"><div class="stat-label">${esc(s.label)}</div><div class="stat-value">${esc(s.value)}</div><div class="stat-delta ${esc(s.tone || '')}">${esc(s.delta)}</div></div>`).join('');
  const health = d.health.map((h) => `<div class="health-item"><span class="h-label">${esc(h.label)}</span><span class="status-pill tone-${esc(h.tone)} h-value">${esc(h.value)}</span></div>`).join('');
  const events = state.data.events.map((e) => `<div class="event-item"><span class="event-time">${esc(e.time)}</span><span class="event-dot ${esc(e.tone)}"></span><span class="event-text">${esc(e.text)}</span><span class="event-type">${esc(e.type)}</span></div>`).join('');
  return `
    <div class="stat-grid">${stats}</div>
    <div class="dash-grid">
      <div class="dash-col">
        <section class="card">
          <div class="card-head">
            <div><div class="card-title">Aktivität · letzte 24 Stunden</div><div class="card-sub">Synthetische Messreihe aus data.json · 24 Stundenwerte</div></div>
            <div class="chart-legend"><span class="legend-item"><span class="legend-swatch"></span>Nachrichten</span><span class="legend-item"><span class="legend-swatch line"></span>Sprachminuten</span></div>
          </div>
          <div class="activity-chart">${activityChartSVG()}</div>
          <div class="chart-foot"><span>Spitze Nachrichten: ${fmt(Math.max(...state.data.activity.map((r) => r.messages)))} / h</span><span>Spitze Sprache: ${fmt(Math.max(...state.data.activity.map((r) => r.voiceMinutes)))} min / h</span><span>Keine Live-Verbindung · keine Discord-Abfrage</span></div>
        </section>
        <section class="card">
          <div class="card-head"><div><div class="card-title">Ereignisse</div><div class="card-sub">Synthetische Ereignisliste · 8 Einträge</div></div><button type="button" class="btn btn-sm btn-ghost" data-action="events-all">Alle anzeigen</button></div>
          <div class="event-list">${events}</div>
        </section>
      </div>
      <div class="dash-col">
        <section class="card">
          <div class="card-head"><div><div class="card-title">Systemzustand</div><div class="card-sub">Synthetische Statuswerte</div></div><span class="chip tone-warning">Testdaten</span></div>
          <div class="health-list">${health}</div>
        </section>
        <section class="card">
          <div class="card-head"><div><div class="card-title">Gemeinsame Datenbasis</div><div class="card-sub">Identisch für Electron, Tauri und GPUI</div></div><span class="chip chip-accent">Synthetisch</span></div>
          <div class="info-grid">
            <div class="info-cell"><b>${state.modules.length}</b><span>fachliche Module</span></div>
            <div class="info-cell"><b>${state.data.members.length}</b><span>Basis-Mitglieder</span></div>
            <div class="info-cell"><b>${fmt(state.data.tableRows)}</b><span>Tabellenzeilen</span></div>
            <div class="info-cell"><b>${state.data.boosterRoles.length}</b><span>Booster-Einträge</span></div>
          </div>
          <div class="notice">${esc(state.data.meta.notice)}</div>
        </section>
      </div>
    </div>`;
}
function renderDashboardView() {
  const d = state.data.dashboard;
  $('#view').innerHTML = `
    <div class="view-head">
      <div><p class="eyebrow">ÜBERSICHT</p><h1>${esc(d.greeting)}</h1><p class="sub">${esc(d.subtitle)}</p></div>
      <div class="head-actions">
        <button type="button" class="btn" data-action="dashboard-reload" data-tooltip="Lädt die synthetischen Kennzahlen mit Ladezustand neu">Neu laden</button>
        <button type="button" class="btn btn-primary" data-action="quick-action" data-tooltip="Öffnet den Dialog für eine synthetische Schnellaktion">Schnellaktion</button>
      </div>
    </div>
    <div id="dash-body">${dashboardBodyHTML()}</div>`;
}
function reloadDashboard() {
  state.dashboardLoading = true;
  if (state.view === 'dashboard') renderView();
  setTimeout(() => {
    state.dashboardLoading = false;
    if (state.view === 'dashboard') renderView();
    showToast('Dashboard neu geladen', '6 Kennzahlen und 24 Stundenwerte aktualisiert.', 'success');
  }, 520);
}

/* ------------------------------------------------------------------ */
/* Modules                                                             */
/* ------------------------------------------------------------------ */
function filterModules() {
  const q = state.moduleSearch.trim().toLowerCase();
  return state.modules.filter((m) => {
    if (q && !`${m.id} ${m.title} ${m.category} ${m.description}`.toLowerCase().includes(q)) return false;
    if (state.moduleCategory !== 'Alle' && m.category !== state.moduleCategory) return false;
    if (state.moduleStatus !== 'Alle' && m.status !== state.moduleStatus) return false;
    if (state.moduleOnlyEnabled && !m.enabled) return false;
    return true;
  });
}
function moduleCountText(filtered) {
  const enabled = state.modules.filter((m) => m.enabled).length;
  return `${filtered.length} von ${state.modules.length} Modulen · ${enabled} aktiv`;
}
function moduleCardHTML(m) {
  const st = MODULE_STATUS[effectiveStatus(m)] || MODULE_STATUS.ready;
  return `<article class="module-card ${m.enabled ? '' : 'off'}" data-module="${esc(m.id)}">
    <div class="module-top">
      <span class="module-icon" aria-hidden="true">${esc(m.icon)}</span>
      <div style="min-width:0;flex:1 1 auto">
        <div class="module-title">${esc(m.title)}</div>
        <div class="module-meta"><span class="module-cat">${esc(m.category)}</span><span class="status-pill tone-${st.tone}">${st.label}</span></div>
      </div>
    </div>
    <p class="module-desc">${esc(m.description)}</p>
    <div class="module-foot">
      <span class="fields-note">${m.fields} Felder · v${esc(m.version)}</span>
      <span class="module-actions">
        <button type="button" class="btn btn-sm" data-action="module-detail" data-id="${esc(m.id)}" data-tooltip="Öffnet die synthetischen Moduldetails">Details</button>
        <span class="switch"><input type="checkbox" role="switch" data-change="module-toggle" data-id="${esc(m.id)}" ${m.enabled ? 'checked' : ''} aria-label="${esc(m.title)} aktiv"><span class="switch-ui" aria-hidden="true"></span></span>
      </span>
    </div>
  </article>`;
}
function skeletonGridHTML() {
  return `<div class="module-grid" aria-busy="true" aria-label="Module werden geladen">${Array.from({ length: 9 }, () => `<div class="skeleton-card"><div style="display:flex;gap:10px;align-items:center"><div class="skeleton tile"></div><div style="flex:1"><div class="skeleton line mid"></div><div class="skeleton line short" style="margin-top:6px"></div></div></div><div class="skeleton line"></div><div class="skeleton line mid"></div><div class="skeleton line short" style="margin-top:auto"></div></div>`).join('')}</div>`;
}
function errorPanelHTML() {
  return `<div class="error-panel" role="alert"><div class="big" aria-hidden="true">⚠</div><h3>Modulkatalog nicht verfügbar</h3><p>Die synthetischen Moduldaten konnten nicht geladen werden. Der Fehlerzustand ist über den Testschalter „Fehler simulieren“ aktiv.</p><button type="button" class="btn btn-primary" data-action="retry-modules">Erneut versuchen</button></div>`;
}
function emptyStateHTML() {
  return `<div class="empty-state"><div class="big" aria-hidden="true">✧</div><strong>Keine Module gefunden</strong><span>Suche oder Filter anpassen, um Einträge aus dem Katalog anzuzeigen.</span><button type="button" class="btn btn-sm" data-action="reset-module-filters">Filter zurücksetzen</button></div>`;
}
function renderModuleArea() {
  const area = $('#module-area');
  if (!area) return;
  const countEl = $('#module-count');
  if (!state.modulesLoaded) {
    area.innerHTML = skeletonGridHTML();
    if (countEl) countEl.textContent = 'Wird geladen …';
    return;
  }
  if (state.errorState) {
    area.innerHTML = errorPanelHTML();
    if (countEl) countEl.textContent = 'Katalog nicht verfügbar';
    return;
  }
  const filtered = filterModules();
  if (countEl) countEl.textContent = moduleCountText(filtered);
  if (!filtered.length) { area.innerHTML = emptyStateHTML(); return; }
  area.innerHTML = `<div class="module-grid">${filtered.map(moduleCardHTML).join('')}</div>`;
}
function renderModulesView() {
  const cats = state.data.categories.map((c) => `<option value="${esc(c)}" ${state.moduleCategory === c ? 'selected' : ''}>${c === 'Alle' ? 'Alle Kategorien' : esc(c)}</option>`).join('');
  const statuses = ['Alle', 'ready', 'running', 'attention', 'blocked', 'disabled'].map((s) => `<option value="${s}" ${state.moduleStatus === s ? 'selected' : ''}>${s === 'Alle' ? 'Alle Status' : (MODULE_STATUS[s] ? MODULE_STATUS[s].label : s)}</option>`).join('');
  $('#view').innerHTML = `
    <div class="view-head">
      <div><p class="eyebrow">KATALOG</p><h1>Modulkatalog</h1><p class="sub">33 fachliche Module aus der gemeinsamen synthetischen Datenbasis</p></div>
      <div class="head-actions"><span class="chip chip-accent">Gemeinsame Datenquelle</span><span class="chip">data.json · synthetisch</span></div>
    </div>
    <div class="card" style="margin-bottom:12px;padding:12px">
      <div class="toolbar" style="margin-bottom:0">
        <div class="search-wrap"><span class="search-icon">${searchIcon}</span><input id="module-search" class="input" type="search" placeholder="Module durchsuchen (Strg+K)" data-search="modules" value="${esc(state.moduleSearch)}" aria-label="Module durchsuchen"></div>
        <select id="module-category" class="select" data-change="module-category" aria-label="Kategorie filtern">${cats}</select>
        <select id="module-status" class="select" data-change="module-status" aria-label="Status filtern">${statuses}</select>
        <label class="switch-row" data-tooltip="Nur aktivierte Module anzeigen"><span>Nur aktive</span><span class="switch"><input id="module-only-active" type="checkbox" role="switch" data-change="module-only-active" ${state.moduleOnlyEnabled ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span></span></label>
        <span class="toolbar-note" id="module-count"></span>
      </div>
    </div>
    <div id="module-area"></div>`;
  if (!state.modulesLoaded && !state.modulesLoading) {
    state.modulesLoading = true;
    const token = ++state.modulesLoadToken;
    setTimeout(() => {
      if (token !== state.modulesLoadToken) return;
      state.modulesLoading = false;
      state.modulesLoaded = true;
      if (state.view === 'modules') renderModuleArea();
    }, 450);
  }
  renderModuleArea();
}
function syncModuleCard(m) {
  const card = $(`.module-card[data-module="${m.id}"]`);
  if (card) {
    card.classList.toggle('off', !m.enabled);
    const cb = $('input[data-change="module-toggle"]', card);
    if (cb) cb.checked = m.enabled;
  }
  const countEl = $('#module-count');
  if (countEl) countEl.textContent = moduleCountText(filterModules());
}
function openModuleDetail(id) {
  const m = state.modules.find((x) => x.id === id);
  if (!m) return;
  const st = MODULE_STATUS[effectiveStatus(m)] || MODULE_STATUS.ready;
  const body = `
    <div class="detail-grid">
      <div class="detail-cell"><span>Modul-ID</span><b class="mono">${esc(m.id)}</b></div>
      <div class="detail-cell"><span>Kategorie</span><b>${esc(m.category)}</b></div>
      <div class="detail-cell"><span>Status</span><b><span class="status-pill tone-${st.tone}">${st.label}</span></b></div>
      <div class="detail-cell"><span>Konfigurationsfelder</span><b>${m.fields} Felder · v${esc(m.version)}</b></div>
    </div>
    <p class="muted" style="font-size:12px">${esc(m.description)}</p>
    <div class="field"><span class="field-label">Modulstatus</span><label class="switch-row" style="justify-content:flex-start;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:10px;background:var(--input-bg)"><span class="switch"><input id="md-active" type="checkbox" role="switch" ${m.enabled ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span></span><span>Modul aktiv</span></label></div>
    <div class="form-grid">
      <div class="field"><label for="md-interval">Ausführungsintervall</label><select class="select" id="md-interval"><option>Sofort</option><option selected>Alle 5 Minuten</option><option>Alle 15 Minuten</option><option>Stündlich</option></select></div>
      <div class="field"><label for="md-mode">Betriebsmodus</label><select class="select" id="md-mode"><option selected>Standard</option><option>Nur protokollieren</option><option>Streng</option></select></div>
      <div class="field full"><label for="md-note">Hinweisnachricht</label><input class="input" id="md-note" type="text" value="Synthetische Konfiguration – keine produktive Wirkung"></div>
    </div>
    <div class="field"><span class="field-label">Optionen</span><div class="check-row">
      <label class="check-chip"><input type="checkbox" checked> Protokollieren</label>
      <label class="check-chip"><input type="checkbox"> Team benachrichtigen</label>
      <label class="check-chip"><input type="checkbox"> Still ausführen</label>
    </div></div>`;
  openDialog({
    title: m.title,
    subtitle: `Moduldetails · ${m.category} · synthetische Daten`,
    bodyHTML: body,
    wide: true,
    actions: [
      { label: 'Abbrechen', cls: 'btn-ghost' },
      {
        label: 'Speichern', cls: 'btn-primary',
        onClick: (modal) => {
          const active = $('#md-active', modal).checked;
          m.enabled = active;
          syncModuleCard(m);
          showToast('Gespeichert', `${m.title} wurde ${active ? 'aktiviert' : 'deaktiviert'}.`, 'success');
        },
      },
    ],
  });
}

/* ------------------------------------------------------------------ */
/* Boosters                                                            */
/* ------------------------------------------------------------------ */
function filterBoosters() {
  const q = state.boosterSearch.trim().toLowerCase();
  return state.boosters
    .filter((b) => {
      if (q && !`${b.id} ${b.name} ${b.note}`.toLowerCase().includes(q)) return false;
      if (state.boosterKind !== 'Alle' && b.kind !== state.boosterKind) return false;
      if (state.boosterOnlyActive && !b.separator && !b.active) return false;
      return true;
    })
    .sort((a, b) => b.position - a.position);
}
function renderBoosterArea() {
  const area = $('#booster-area');
  if (!area) return;
  const rows = filterBoosters();
  const countEl = $('#booster-count');
  if (countEl) countEl.textContent = `${rows.length} von ${state.boosters.length} Einträgen`;
  if (!rows.length) {
    area.innerHTML = `<div class="empty-state"><div class="big" aria-hidden="true">✧</div><strong>Keine Rollen gefunden</strong><span>Suche oder Filter anpassen.</span><button type="button" class="btn btn-sm" data-action="reset-booster-filters">Filter zurücksetzen</button></div>`;
    return;
  }
  const body = rows.map((b) => b.separator
    ? `<tr class="separator-row"><td colspan="8"><div class="separator-inner"><span>${esc(b.name)}</span><span class="separator-line"></span><span>Rollentrenner · nicht vergebbar</span></div></td></tr>`
    : `<tr>
        <td><div class="member-cell"><span class="dot" style="background:${esc(b.color)};color:${esc(b.color)}"></span><b>${esc(b.name)}</b></div></td>
        <td>${esc(BOOSTER_KIND[b.kind] || b.kind)}</td>
        <td>${b.tier ? `Stufe ${b.tier}` : '–'}</td>
        <td>${b.kind === 'tier' ? `ab ${b.requirement} Boost${b.requirement === 1 ? '' : 's'}` : 'ab 1 Boost'}</td>
        <td>${fmt(b.holders)}</td>
        <td class="mono">${b.position}</td>
        <td><span class="switch"><input type="checkbox" role="switch" data-change="booster-toggle" data-id="${esc(b.id)}" ${b.active ? 'checked' : ''} aria-label="${esc(b.name)} aktiv"><span class="switch-ui" aria-hidden="true"></span></span></td>
        <td><button type="button" class="btn btn-sm" data-action="booster-edit" data-id="${esc(b.id)}">Bearbeiten</button></td>
      </tr>`).join('');
  area.innerHTML = `<table class="data-table">
    <thead><tr><th>Rolle</th><th>Typ</th><th>Stufe</th><th>Benötigt</th><th>Inhaber</th><th>Position</th><th>Aktiv</th><th>Aktion</th></tr></thead>
    <tbody>${body}</tbody>
  </table>`;
}
function renderBoostersView() {
  const boostsStat = state.data.dashboard.stats.find((s) => s.id === 'boosts');
  const tiers = state.boosters.filter((b) => b.kind === 'tier').length;
  const colors = state.boosters.filter((b) => b.kind === 'color').length;
  const seps = state.boosters.filter((b) => b.separator).length;
  const kinds = [['Alle', 'Alle Typen'], ['tier', 'Staffelrollen'], ['color', 'Farbrollen'], ['separator', 'Rollentrenner']]
    .map(([v, l]) => `<option value="${v}" ${state.boosterKind === v ? 'selected' : ''}>${l}</option>`).join('');
  $('#view').innerHTML = `
    <div class="view-head">
      <div><p class="eyebrow">SERVER-BOOSTS</p><h1>Booster-Rollen</h1><p class="sub">Staffelrollen, Farbrollen und Rollentrenner · synthetische Daten</p></div>
      <div class="head-actions"><span class="chip chip-accent">${boostsStat ? esc(boostsStat.value) : '42'} aktive Boosts</span><button type="button" class="btn btn-sm" data-action="booster-add" data-tooltip="Öffnet den Dialog für eine synthetische neue Rolle">Rolle hinzufügen</button></div>
    </div>
    <div class="mini-stats">
      <div class="mini-stat"><b>${boostsStat ? esc(boostsStat.value) : '42'}</b><span>Aktive Boosts (synthetisch)</span></div>
      <div class="mini-stat"><b>${tiers}</b><span>Staffelrollen</span></div>
      <div class="mini-stat"><b>${colors}</b><span>Farbrollen</span></div>
      <div class="mini-stat"><b>${seps}</b><span>Rollentrenner</span></div>
    </div>
    <div class="card" style="margin-bottom:12px;padding:12px">
      <div class="toolbar" style="margin-bottom:0">
        <div class="search-wrap"><span class="search-icon">${searchIcon}</span><input id="booster-search" class="input" type="search" placeholder="Rollen durchsuchen (Strg+K)" data-search="boosters" value="${esc(state.boosterSearch)}" aria-label="Booster-Rollen durchsuchen"></div>
        <select id="booster-kind" class="select" data-change="booster-kind" aria-label="Rollentyp filtern">${kinds}</select>
        <label class="switch-row" data-tooltip="Inaktive Rollen und Farbrollen ausblenden"><span>Nur aktive</span><span class="switch"><input id="booster-only-active" type="checkbox" role="switch" data-change="booster-only-active" ${state.boosterOnlyActive ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span></span></label>
        <span class="toolbar-note" id="booster-count"></span>
      </div>
    </div>
    <div class="card table-card" id="booster-area"></div>`;
  renderBoosterArea();
}
function openBoosterDialog(id) {
  const isNew = !id;
  const b = isNew ? { id: '', name: 'Neue Rolle', kind: 'tier', tier: 1, requirement: 1, color: '#7C5CFF', holders: 0, position: 20, active: true, separator: false, note: 'Synthetische Rolle' } : state.boosters.find((x) => x.id === id);
  if (!b) return;
  const kindOpts = Object.entries(BOOSTER_KIND).map(([k, v]) => `<option value="${k}" ${b.kind === k ? 'selected' : ''}>${v}</option>`).join('');
  const body = `
    <div class="form-grid">
      <div class="field full"><label for="bd-name">Rollenname</label><input class="input" id="bd-name" type="text" value="${esc(b.name)}" ${b.separator ? 'disabled' : ''}></div>
      <div class="field"><label for="bd-kind">Typ</label><select class="select" id="bd-kind" ${b.separator ? 'disabled' : ''}>${kindOpts}</select></div>
      <div class="field"><label for="bd-tier">Stufe</label><input class="input" id="bd-tier" type="number" min="0" max="8" value="${b.tier}" ${b.separator ? 'disabled' : ''}></div>
      <div class="field"><label for="bd-req">Benötigte Boosts</label><input class="input" id="bd-req" type="number" min="0" max="100" value="${b.requirement}" ${b.separator ? 'disabled' : ''}></div>
      <div class="field"><label for="bd-color">Farbe (Hex)</label><input class="input" id="bd-color" type="text" value="${esc(b.color)}" ${b.separator ? 'disabled' : ''}></div>
      <div class="field full"><span class="field-label">Status</span><label class="switch-row" style="justify-content:flex-start;gap:10px;padding:8px 10px;border:1px solid var(--border);border-radius:10px;background:var(--input-bg)"><span class="switch"><input id="bd-active" type="checkbox" role="switch" ${b.active ? 'checked' : ''} ${b.separator ? 'disabled' : ''}><span class="switch-ui" aria-hidden="true"></span></span><span>Rolle aktiv</span></label></div>
    </div>
    ${b.separator ? '<p class="muted" style="font-size:11.5px">Rollentrenner sind reine Trennzeichen und werden nicht vergeben. Sie können nicht bearbeitet werden.</p>' : '<p class="muted" style="font-size:11.5px">Synthetische Bearbeitung ohne Discord-Wirkung.</p>'}`;
  openDialog({
    title: isNew ? 'Neue Booster-Rolle' : `Rolle bearbeiten · ${b.name}`,
    subtitle: 'Booster-Rollen · synthetische Daten',
    bodyHTML: body,
    actions: b.separator ? [{ label: 'Schließen', cls: 'btn-primary' }] : [
      { label: 'Abbrechen', cls: 'btn-ghost' },
      {
        label: isNew ? 'Anlegen' : 'Speichern', cls: 'btn-primary',
        onClick: (modal) => {
          const name = $('#bd-name', modal).value.trim();
          if (!name) { showToast('Name fehlt', 'Bitte einen Rollennamen eingeben.', 'warning'); return false; }
          const patch = {
            name,
            kind: $('#bd-kind', modal).value,
            tier: clamp(Number($('#bd-tier', modal).value) || 0, 0, 8),
            requirement: clamp(Number($('#bd-req', modal).value) || 0, 0, 100),
            color: /^#[0-9a-fA-F]{6}$/.test($('#bd-color', modal).value.trim()) ? $('#bd-color', modal).value.trim() : '#7C5CFF',
            active: $('#bd-active', modal).checked,
          };
          if (isNew) {
            const next = state.boosters.reduce((m, x) => Math.max(m, Number(String(x.id).replace('br-', '')) || 0), 0) + 1;
            state.boosters.push({ id: `br-${String(next).padStart(2, '0')}`, holders: 0, position: 20, separator: false, note: 'Synthetische Rolle', ...patch });
          } else {
            Object.assign(b, patch);
          }
          if (state.view === 'boosters') { renderBoostersView(); }
          showToast(isNew ? 'Rolle angelegt' : 'Rolle gespeichert', `${name} wurde synthetisch ${isNew ? 'angelegt' : 'aktualisiert'}.`, 'success');
        },
      },
    ],
  });
}

/* ------------------------------------------------------------------ */
/* Branding                                                            */
/* ------------------------------------------------------------------ */
function brandingFields() {
  const b = state.branding;
  return [
    { label: 'Anzeigename', value: b.name },
    { label: 'Status', value: b.presence },
    { label: 'Aktivitätstext', value: b.activity },
    { label: 'Akzentfarbe', value: b.accent },
    { label: 'Banner', value: b.bannerSubtitle },
  ];
}
function brandingPreviewHTML() {
  const b = state.branding;
  const presence = PRESENCE[b.presence] || b.presence;
  const inits = initials(b.name || 'FH');
  return `<div class="brand-banner ${state.brandingBannerAnim ? 'animated' : ''}"><div class="brand-banner-text"><b>${esc(b.bannerTitle || '')}</b><span>${esc(b.bannerSubtitle || '')}</span></div></div>
    <div class="brand-preview-body">
      <div class="brand-avatar">${esc(inits)}<span class="brand-presence ${esc(b.presence || 'offline')}" data-tooltip="Präsenz: ${esc(presence)}"></span></div>
      <div class="brand-name-row"><h2>${esc(b.name || '—')}</h2><span class="chip chip-accent">Bot</span><span class="chip">Synthetisch</span></div>
      <p class="brand-tagline">${esc(b.tagline || '')}</p>
      <p class="brand-desc">${esc(b.description || '')}</p>
      <div class="brand-tags">${(b.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join('') || '<span class="faint">Keine Tags ausgewählt</span>'}</div>
      <div class="brand-activity"><span class="dot" style="color:var(--ok);background:var(--ok)"></span><span>${esc(presence)}</span><span class="faint">·</span><span>${esc(b.activity || 'Keine Aktivität')}</span></div>
      <div class="brand-fields">${brandingFields().map((f) => `<div class="brand-field-row"><span>${esc(f.label)}</span><span>${esc(f.value || '—')}</span></div>`).join('')}</div>
    </div>`;
}
function renderBrandingPreview() {
  const el = $('#branding-preview');
  if (el) el.innerHTML = brandingPreviewHTML();
}
function renderBrandingView() {
  const b = state.branding;
  const presenceOpts = Object.entries(PRESENCE).map(([k, v]) => `<option value="${k}" ${b.presence === k ? 'selected' : ''}>${v}</option>`).join('');
  const tagChecks = BRAND_TAGS.map((t) => `<label class="check-chip"><input type="checkbox" data-change="brand-tag" value="${esc(t)}" ${b.tags.includes(t) ? 'checked' : ''}> ${esc(t)}</label>`).join('');
  const accentOpts = state.data.accents.map((a) => `<button type="button" class="accent-option ${state.accent === a.id ? 'active' : ''}" data-action="set-accent" data-accent="${esc(a.id)}" data-tooltip="Akzentfarbe ${esc(a.name)}"><span class="sw" style="background:${esc(a.color)}"></span>${esc(a.name)}</button>`).join('');
  $('#view').innerHTML = `
    <div class="view-head">
      <div><p class="eyebrow">BOT & BRANDING</p><h1>Bot-Profil &amp; Branding</h1><p class="sub">Live-Vorschau mit synthetischen Profildaten · Änderungen nur lokal</p></div>
      <div class="head-actions"><span class="chip chip-accent">Live-Vorschau</span><span class="chip">Keine Discord-Aktion</span></div>
    </div>
    <div class="branding-grid">
      <section class="card brand-preview" id="branding-preview">${brandingPreviewHTML()}</section>
      <section class="card">
        <div class="card-head"><div><div class="card-title">Profil bearbeiten</div><div class="card-sub">Alle Felder wirken sofort auf die Vorschau</div></div></div>
        <div class="form-grid" id="branding-form" autocomplete="off">
          <div class="field full"><label for="brand-name" data-tooltip="Name des Bots in der Vorschau">Anzeigename</label><input class="input" id="brand-name" type="text" data-field="branding" data-key="name" value="${esc(b.name)}" aria-describedby="brand-name-error"><span class="field-error" id="brand-name-error" hidden>Bitte einen Anzeigenamen eingeben.</span></div>
          <div class="field"><label for="brand-presence" data-tooltip="Präsenzstatus der Vorschau">Status</label><select class="select" id="brand-presence" data-change="brand-presence">${presenceOpts}</select></div>
          <div class="field"><label for="brand-activity" data-tooltip="Aktivitätstext unter dem Namen">Aktivitätstext</label><input class="input" id="brand-activity" type="text" data-field="branding" data-key="activity" value="${esc(b.activity)}"></div>
          <div class="field full"><label for="brand-tagline" data-tooltip="Kurzer Untertitel des Profils">Tagline</label><input class="input" id="brand-tagline" type="text" data-field="branding" data-key="tagline" value="${esc(b.tagline)}"></div>
          <div class="field full"><label for="brand-desc" data-tooltip="Beschreibung im Profil">Beschreibung</label><textarea class="textarea" id="brand-desc" data-field="branding" data-key="description">${esc(b.description)}</textarea></div>
          <div class="field"><label for="brand-banner-title" data-tooltip="Großer Titel im Banner">Banner-Titel</label><input class="input" id="brand-banner-title" type="text" data-field="branding" data-key="bannerTitle" value="${esc(b.bannerTitle || '')}"></div>
          <div class="field"><label for="brand-banner-sub" data-tooltip="Kleine Zeile im Banner">Banner-Untertitel</label><input class="input" id="brand-banner-sub" type="text" data-field="branding" data-key="bannerSubtitle" value="${esc(b.bannerSubtitle || '')}"></div>
          <div class="field full"><span class="field-label" data-tooltip="Sichtbare Tags im Profil">Tags (Mehrfachauswahl)</span><div class="check-row">${tagChecks}</div></div>
          <div class="field full"><span class="field-label">Akzentfarbe</span><div class="accent-picker">${accentOpts}</div></div>
          <div class="field full"><span class="field-label">Optionen</span>
            <div class="check-row" style="gap:12px">
              <label class="switch-row" style="flex:0 0 auto;gap:8px" data-tooltip="Bewegt den Banner-Verlauf"><span>Banner-Animation</span><span class="switch"><input id="brand-banner-anim" type="checkbox" role="switch" data-change="brand-banner-anim" ${state.brandingBannerAnim ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span></span></label>
              <label class="switch-row" style="flex:0 0 auto;gap:8px" data-tooltip="Globaler Schalter für Sternenhimmel und Übergänge"><span>Animationen</span><span class="switch"><input id="brand-anim-global" type="checkbox" role="switch" data-change="brand-anim-global" ${state.animations ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span></span></label>
            </div>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-ghost" data-action="reset-branding" data-tooltip="Verwirft ungespeicherte Änderungen">Zurücksetzen</button>
          <button type="button" class="btn btn-primary" data-action="save-branding" data-tooltip="Übernimmt die Änderungen in den synthetischen Zustand">Speichern</button>
        </div>
      </section>
    </div>`;
}
function saveBranding() {
  const input = $('#brand-name');
  const err = $('#brand-name-error');
  const name = (state.branding.name || '').trim();
  if (!name) {
    if (input) { input.classList.add('invalid'); input.focus(); }
    if (err) err.hidden = false;
    showToast('Anzeigename fehlt', 'Bitte einen Anzeigenamen eingeben.', 'danger');
    return;
  }
  if (input) input.classList.remove('invalid');
  if (err) err.hidden = true;
  state.branding.name = name;
  state.brandingSaved = clone(state.branding);
  renderBrandingPreview();
  showToast('Branding gespeichert', 'Profil wurde synthetisch aktualisiert (keine Discord-Aktion).', 'success');
}
function resetBranding() {
  state.branding = clone(state.brandingSaved);
  state.brandingBannerAnim = true;
  applyAccent(state.branding.accent || state.accent);
  if (state.view === 'branding') renderView();
  showToast('Zurückgesetzt', 'Ungespeicherte Änderungen wurden verworfen.', 'info');
}

/* ------------------------------------------------------------------ */
/* Members                                                             */
/* ------------------------------------------------------------------ */
function filterSortMembers() {
  const q = state.memberSearch.trim().toLowerCase();
  const rows = state.members.filter((m) => {
    if (q && !`${m.displayName} ${m.username} ${m.id}`.toLowerCase().includes(q)) return false;
    if (state.memberRole !== 'Alle' && !m.roles.includes(state.memberRole)) return false;
    if (state.memberStatus === 'online' && !m.online) return false;
    if (state.memberStatus === 'verified' && !m.verified) return false;
    if (state.memberStatus === 'unverified' && m.verified) return false;
    if (state.memberStatus === 'booster' && !m.boosts) return false;
    return true;
  });
  const sorters = {
    name: (a, b) => a.displayName.localeCompare(b.displayName, 'de'),
    level: (a, b) => b.level - a.level,
    coins: (a, b) => b.coins - a.coins,
    joined: (a, b) => a.joinedDaysAgo - b.joinedDaysAgo,
    lastSeen: (a, b) => a.lastSeenHoursAgo - b.lastSeenHoursAgo,
  };
  rows.sort(sorters[state.memberSort] || sorters.name);
  return rows;
}
function memberStatusInfo(m) {
  if (m.online) return { label: 'Online', tone: 'success' };
  if (m.verified) return { label: 'Verifiziert', tone: 'info' };
  return { label: 'Unverifiziert', tone: 'warning' };
}
function lastSeenText(h) {
  if (h < 1) return 'gerade eben';
  if (h < 24) return `vor ${h} h`;
  return `vor ${Math.floor(h / 24)} T`;
}
function memberRowHTML(m, idx) {
  const selected = state.memberSelected.has(m.rowId);
  const st = memberStatusInfo(m);
  const roles = m.roles.slice(0, 3).map((r) => `<span class="chip">${esc(r)}</span>`).join('') + (m.roles.length > 3 ? `<span class="chip">+${m.roles.length - 3}</span>` : '');
  return `<div class="table-row member-cols ${selected ? 'selected' : ''}" style="top:${40 + idx * 42}px" role="row" data-row="${m.rowId}">
    <div class="cell"><input type="checkbox" class="row-check" data-change="member-check" data-id="${m.rowId}" ${selected ? 'checked' : ''} aria-label="Mitglied ${esc(m.displayName)} auswählen"></div>
    <div class="cell"><div class="member-cell"><span class="avatar" style="background:hsl(${m.avatarHue} 58% 46%)" aria-hidden="true">${esc(initials(m.displayName))}</span><span class="m-name"><b>${esc(m.displayName)}</b><span>@${esc(m.username)}</span></span></div></div>
    <div class="cell mono">${esc(m.id)}</div>
    <div class="cell"><div class="role-chips">${roles}</div></div>
    <div class="cell">${m.boosts ? `✦ ${m.boosts}` : '–'}</div>
    <div class="cell">${m.level}</div>
    <div class="cell">${fmt(m.coins)}</div>
    <div class="cell"><span class="status-pill tone-${st.tone}">${st.label}</span></div>
    <div class="cell muted">${lastSeenText(m.lastSeenHoursAgo)}</div>
    <div class="cell"><button type="button" class="btn btn-sm" data-action="member-open" data-id="${m.rowId}" data-tooltip="Öffnet die synthetische Mitgliederakte">Akte</button></div>
  </div>`;
}
function renderMemberRowsWindow() {
  const sc = $('#members-scroll');
  const rowsEl = $('#members-rows');
  if (!sc || !rowsEl) return;
  const rows = state.memberView;
  const HEAD = 40, ROW = 42;
  if (!rows.length) {
    rowsEl.innerHTML = `<div class="empty-state" style="position:absolute;left:16px;right:16px;top:60px"><div class="big" aria-hidden="true">✧</div><strong>Keine Mitglieder gefunden</strong><span>Suche oder Filter anpassen.</span><button type="button" class="btn btn-sm" data-action="reset-member-filters">Filter zurücksetzen</button></div>`;
    return;
  }
  const viewH = sc.clientHeight || 420;
  const start = Math.max(0, Math.floor((sc.scrollTop - HEAD) / ROW) - 4);
  const visible = Math.ceil(viewH / ROW) + 9;
  const end = Math.min(rows.length, start + visible);
  const out = [];
  for (let i = start; i < end; i++) out.push(memberRowHTML(rows[i], i));
  rowsEl.innerHTML = out.join('');
}
function updateMemberSelectionUI() {
  const count = state.memberSelected.size;
  const countEl = $('#member-sel-count');
  if (countEl) countEl.textContent = count ? `${count} ausgewählt` : 'Keine Auswahl';
  const all = $('#member-check-all');
  if (all) {
    const total = state.memberView.length;
    const sel = state.memberView.filter((m) => state.memberSelected.has(m.rowId)).length;
    all.checked = total > 0 && sel === total;
    all.indeterminate = sel > 0 && sel < total;
  }
}
function rebuildMemberView() {
  state.memberView = filterSortMembers();
  const sc = $('#members-scroll');
  const inner = $('#members-inner');
  if (!sc || !inner) return;
  sc.scrollTop = 0;
  inner.style.height = `${40 + state.memberView.length * 42}px`;
  renderMemberRowsWindow();
  updateMemberSelectionUI();
  const foot = $('#member-foot-count');
  if (foot) foot.textContent = `${state.memberView.length} von ${state.members.length} Zeilen`;
}
function onMembersScroll() {
  if (state.memberScrollRaf) return;
  state.memberScrollRaf = requestAnimationFrame(() => {
    state.memberScrollRaf = 0;
    renderMemberRowsWindow();
  });
}
function renderMembersView() {
  const membersStat = state.data.dashboard.stats.find((s) => s.id === 'members');
  const online = state.members.filter((m) => m.online).length;
  const verified = state.members.filter((m) => m.verified).length;
  const roleOpts = MEMBER_ROLES.map((r) => `<option value="${esc(r)}" ${state.memberRole === r ? 'selected' : ''}>${r === 'Alle' ? 'Alle Rollen' : esc(r)}</option>`).join('');
  const statusOpts = MEMBER_STATUS.map(([v, l]) => `<option value="${v}" ${state.memberStatus === v ? 'selected' : ''}>${l}</option>`).join('');
  const sortOpts = MEMBER_SORT.map(([v, l]) => `<option value="${v}" ${state.memberSort === v ? 'selected' : ''}>${l}</option>`).join('');
  $('#view').innerHTML = `
    <div class="view-head">
      <div><p class="eyebrow">MITGLIEDER</p><h1>Mitgliederverwaltung</h1><p class="sub">Virtuelle Tabelle mit 500 Zeilen aus 72 synthetischen Basisdatensätzen</p></div>
      <div class="head-actions"><span class="chip chip-accent">Synthetische Stichprobe</span><span class="chip">Keine Discord-Daten</span></div>
    </div>
    <div class="mini-stats">
      <div class="mini-stat"><b>${membersStat ? esc(membersStat.value) : '1.284'}</b><span>Mitglieder gesamt (synthetisch)</span></div>
      <div class="mini-stat"><b>${state.members.length}</b><span>Tabellenzeilen (virtuell)</span></div>
      <div class="mini-stat"><b>${online}</b><span>Online in der Stichprobe</span></div>
      <div class="mini-stat"><b>${verified}</b><span>Verifiziert in der Stichprobe</span></div>
    </div>
    <div class="card" style="margin-bottom:12px;padding:12px">
      <div class="toolbar" style="margin-bottom:0">
        <div class="search-wrap"><span class="search-icon">${searchIcon}</span><input id="member-search" class="input" type="search" placeholder="Name, Handle oder ID suchen (Strg+K)" data-search="members" value="${esc(state.memberSearch)}" aria-label="Mitglieder durchsuchen"></div>
        <select id="member-role" class="select" data-change="member-role" aria-label="Rolle filtern">${roleOpts}</select>
        <select id="member-status" class="select" data-change="member-status" aria-label="Status filtern">${statusOpts}</select>
        <select id="member-sort" class="select" data-change="member-sort" aria-label="Sortierung wählen">${sortOpts}</select>
        <div class="bulk-bar"><span class="bulk-count" id="member-sel-count">Keine Auswahl</span><button type="button" class="btn btn-sm" data-action="bulk-apply" data-tooltip="Öffnet den Dialog für eine synthetische Sammelaktion">Auswahl anwenden</button><button type="button" class="btn btn-sm btn-ghost" data-action="clear-selection" data-tooltip="Hebt die Auswahl auf">Aufheben</button></div>
      </div>
    </div>
    <div class="card table-card">
      <div class="table-scroll" id="members-scroll">
        <div class="table-inner" id="members-inner">
          <div class="table-head-row member-cols" role="row">
            <div class="cell"><input type="checkbox" class="head-check" id="member-check-all" data-change="member-check-all" aria-label="Alle gefilterten Zeilen auswählen" data-tooltip="Alle gefilterten Zeilen auswählen"></div>
            <div class="cell">Mitglied</div><div class="cell">ID</div><div class="cell">Rollen</div><div class="cell">Boosts</div><div class="cell">Level</div><div class="cell">Coins</div><div class="cell">Status</div><div class="cell">Letzte Aktivität</div><div class="cell">Aktion</div>
          </div>
          <div id="members-rows"></div>
        </div>
      </div>
      <div class="table-foot"><span id="member-foot-count"></span><span>Virtuelle Darstellung · Zeilenhöhe 42 px · 500 Zeilen</span></div>
    </div>`;
  const sc = $('#members-scroll');
  if (sc) sc.addEventListener('scroll', onMembersScroll, { passive: true });
  rebuildMemberView();
}
function openMemberDialog(rowId) {
  const m = state.members.find((x) => x.rowId === Number(rowId));
  if (!m) return;
  const st = memberStatusInfo(m);
  const body = `
    <div class="detail-grid">
      <div class="detail-cell"><span>Anzeigename</span><b>${esc(m.displayName)}</b></div>
      <div class="detail-cell"><span>Handle</span><b>@${esc(m.username)}</b></div>
      <div class="detail-cell"><span>ID (synthetisch)</span><b class="mono">${esc(m.id)}</b></div>
      <div class="detail-cell"><span>Status</span><b><span class="status-pill tone-${st.tone}">${st.label}</span></b></div>
      <div class="detail-cell"><span>Rollen</span><b>${esc(m.roles.join(', '))}</b></div>
      <div class="detail-cell"><span>Boosts</span><b>${m.boosts || 0}</b></div>
      <div class="detail-cell"><span>Level</span><b>${m.level}</b></div>
      <div class="detail-cell"><span>Coins</span><b>${fmt(m.coins)}</b></div>
      <div class="detail-cell"><span>Beigetreten</span><b>vor ${m.joinedDaysAgo} Tagen</b></div>
      <div class="detail-cell"><span>Letzte Aktivität</span><b>${lastSeenText(m.lastSeenHoursAgo)}</b></div>
    </div>
    <div class="field"><label for="member-note">Team-Notiz (nur synthetisch)</label><textarea class="textarea" id="member-note" placeholder="Synthetische Notiz …"></textarea></div>`;
  openDialog({
    title: `Mitgliederakte · ${m.displayName}`,
    subtitle: 'Synthetische Mitgliederdaten · keine Discord-Aktion',
    bodyHTML: body,
    wide: true,
    actions: [
      { label: 'Schließen', cls: 'btn-ghost' },
      { label: 'Notiz speichern', cls: 'btn-primary', onClick: () => showToast('Notiz gespeichert', `Synthetische Notiz für ${m.displayName} abgelegt.`, 'success') },
    ],
  });
}
function openBulkDialog() {
  const count = state.memberSelected.size;
  if (!count) { showToast('Keine Auswahl', 'Bitte zuerst Mitglieder auswählen.', 'warning'); return; }
  const body = `
    <p class="muted" style="font-size:12px">Die Aktion wird nur auf den synthetischen Prototypzustand angewendet. Es wird keine Discord-Anfrage gesendet.</p>
    <div class="field"><label for="bulk-action">Aktion</label><select class="select" id="bulk-action"><option value="role">Rolle hinzufügen</option><option value="remind">Erinnerung senden</option><option value="verify">Als geprüft markieren</option><option value="export">Auswahl exportieren</option></select></div>
    <div class="field"><label for="bulk-role">Rolle (nur bei „Rolle hinzufügen“)</label><select class="select" id="bulk-role"><option>Event-Team</option><option>Support</option><option>Stammgast</option><option>Künstler</option></select></div>`;
  openDialog({
    title: `Sammelaktion · ${count} ausgewählt`,
    subtitle: 'Mitgliederverwaltung · synthetische Daten',
    bodyHTML: body,
    actions: [
      { label: 'Abbrechen', cls: 'btn-ghost' },
      {
        label: 'Anwenden', cls: 'btn-primary',
        onClick: (modal) => {
          const action = $('#bulk-action', modal).value;
          const role = $('#bulk-role', modal).value;
          const labels = { role: `Rolle „${role}“ hinzugefügt`, remind: 'Erinnerung vorgemerkt', verify: 'Als geprüft markiert', export: 'Auswahl exportiert' };
          showToast('Sammelaktion ausgeführt', `${labels[action] || action} · ${count} synthetische Mitglieder.`, 'success');
        },
      },
    ],
  });
}

/* ------------------------------------------------------------------ */
/* Quick action                                                        */
/* ------------------------------------------------------------------ */
function openQuickActionDialog() {
  const body = `
    <p class="muted" style="font-size:12px">Synthetische Schnellaktion ohne Wirkung auf Discord, Datenbanken oder Dienste.</p>
    <div class="field"><label for="qa-action">Aktion</label><select class="select" id="qa-action"><option value="cache">Cache neu aufbauen</option><option value="index">Kanalindex prüfen</option><option value="notify">Testbenachrichtigung senden</option><option value="backup">Struktur-Sicherung vorbereiten</option></select></div>
    <div class="field"><label for="qa-note">Notiz (optional)</label><input class="input" id="qa-note" type="text" placeholder="Synthetische Notiz …"></div>`;
  openDialog({
    title: 'Schnellaktion',
    subtitle: 'Dashboard · synthetische Demo',
    bodyHTML: body,
    actions: [
      { label: 'Abbrechen', cls: 'btn-ghost' },
      {
        label: 'Ausführen', cls: 'btn-primary',
        onClick: (modal) => {
          const sel = $('#qa-action', modal);
          const label = sel.options[sel.selectedIndex].textContent;
          showToast('Schnellaktion ausgeführt', `${label} · nur synthetische Simulation.`, 'success');
        },
      },
    ],
  });
}

/* ------------------------------------------------------------------ */
/* Event handling                                                      */
/* ------------------------------------------------------------------ */
function onViewClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  switch (action) {
    case 'dashboard-reload': reloadDashboard(); break;
    case 'quick-action': openQuickActionDialog(); break;
    case 'events-all': showToast('Ereignisliste', 'Alle 8 synthetischen Ereignisse sind bereits angezeigt.', 'info'); break;
    case 'module-detail': openModuleDetail(el.dataset.id); break;
    case 'retry-modules': {
      state.errorState = false;
      state.modulesLoaded = false;
      state.modulesLoading = false;
      const et = $('#error-toggle'); if (et) et.checked = false;
      const token = ++state.modulesLoadToken;
      if (state.view === 'modules') renderModulesView();
      setTimeout(() => { if (token === state.modulesLoadToken && state.view === 'modules') { showToast('Katalog geladen', '33 Module verfügbar.', 'success'); } }, 500);
      break;
    }
    case 'reset-module-filters':
      state.moduleSearch = ''; state.moduleCategory = 'Alle'; state.moduleStatus = 'Alle'; state.moduleOnlyEnabled = false;
      if (state.view === 'modules') renderModulesView();
      break;
    case 'reset-booster-filters':
      state.boosterSearch = ''; state.boosterKind = 'Alle'; state.boosterOnlyActive = false;
      if (state.view === 'boosters') renderBoostersView();
      break;
    case 'booster-edit': openBoosterDialog(el.dataset.id); break;
    case 'booster-add': openBoosterDialog(null); break;
    case 'set-accent':
      applyAccent(el.dataset.accent);
      if (state.branding) state.branding.accent = el.dataset.accent;
      renderBrandingPreview();
      break;
    case 'save-branding': saveBranding(); break;
    case 'reset-branding': resetBranding(); break;
    case 'member-open': openMemberDialog(el.dataset.id); break;
    case 'bulk-apply': openBulkDialog(); break;
    case 'clear-selection':
      state.memberSelected.clear();
      if (state.view === 'members') renderMemberRowsWindow();
      updateMemberSelectionUI();
      showToast('Auswahl aufgehoben', '', 'info', { duration: 1500 });
      break;
    case 'reset-member-filters':
      state.memberSearch = ''; state.memberRole = 'Alle'; state.memberStatus = 'all'; state.memberSort = 'name';
      if (state.view === 'members') renderMembersView();
      break;
    default: break;
  }
}
function onViewChange(e) {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const kind = el.dataset.change;
  switch (kind) {
    case 'module-toggle': {
      const m = state.modules.find((x) => x.id === el.dataset.id);
      if (!m) break;
      m.enabled = el.checked;
      if (state.moduleOnlyEnabled) renderModuleArea(); else syncModuleCard(m);
      break;
    }
    case 'module-category': state.moduleCategory = el.value; renderModuleArea(); break;
    case 'module-status': state.moduleStatus = el.value; renderModuleArea(); break;
    case 'module-only-active': state.moduleOnlyEnabled = el.checked; renderModuleArea(); break;
    case 'booster-toggle': {
      const b = state.boosters.find((x) => x.id === el.dataset.id);
      if (!b) break;
      b.active = el.checked;
      if (state.boosterOnlyActive) renderBoosterArea();
      break;
    }
    case 'booster-kind': state.boosterKind = el.value; renderBoosterArea(); break;
    case 'booster-only-active': state.boosterOnlyActive = el.checked; renderBoosterArea(); break;
    case 'brand-presence':
      state.branding.presence = el.value;
      renderBrandingPreview();
      break;
    case 'brand-tag': {
      const set = new Set(state.branding.tags || []);
      if (el.checked) set.add(el.value); else set.delete(el.value);
      state.branding.tags = BRAND_TAGS.filter((t) => set.has(t));
      renderBrandingPreview();
      break;
    }
    case 'brand-banner-anim':
      state.brandingBannerAnim = el.checked;
      renderBrandingPreview();
      break;
    case 'brand-anim-global':
      setAnimations(el.checked);
      break;
    case 'member-role': state.memberRole = el.value; rebuildMemberView(); break;
    case 'member-status': state.memberStatus = el.value; rebuildMemberView(); break;
    case 'member-sort': state.memberSort = el.value; rebuildMemberView(); break;
    case 'member-check': {
      const id = Number(el.dataset.id);
      if (el.checked) state.memberSelected.add(id); else state.memberSelected.delete(id);
      const row = el.closest('.table-row');
      if (row) row.classList.toggle('selected', el.checked);
      updateMemberSelectionUI();
      break;
    }
    case 'member-check-all': {
      state.memberView.forEach((m) => { if (el.checked) state.memberSelected.add(m.rowId); else state.memberSelected.delete(m.rowId); });
      renderMemberRowsWindow();
      updateMemberSelectionUI();
      break;
    }
    default: break;
  }
}
function onViewInput(e) {
  const t = e.target;
  if (!t || !t.dataset) return;
  if (t.dataset.search === 'modules') { state.moduleSearch = t.value; renderModuleArea(); return; }
  if (t.dataset.search === 'boosters') { state.boosterSearch = t.value; renderBoosterArea(); return; }
  if (t.dataset.search === 'members') { state.memberSearch = t.value; rebuildMemberView(); return; }
  if (t.dataset.field === 'branding') {
    const key = t.dataset.key;
    if (!key) return;
    state.branding[key] = t.value;
    if (key === 'name') {
      const err = $('#brand-name-error');
      const has = String(t.value || '').trim().length > 0;
      t.classList.toggle('invalid', !has && t.dataset.touched === '1');
      if (err) err.hidden = has || t.dataset.touched !== '1';
      if (!has) t.dataset.touched = '1';
    }
    renderBrandingPreview();
  }
}
function bindStatic() {
  $('#view').addEventListener('click', onViewClick);
  $('#view').addEventListener('change', onViewChange);
  $('#view').addEventListener('input', onViewInput);
  $('#nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-nav]');
    if (b) setView(b.dataset.nav);
  });
  $('#nav').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = $$('.nav-item', $('#nav'));
    const idx = items.indexOf(document.activeElement);
    if (idx === -1) return;
    e.preventDefault();
    const next = items[(idx + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length];
    next.focus();
  });
  const animToggle = $('#anim-toggle');
  if (animToggle) animToggle.addEventListener('change', () => setAnimations(animToggle.checked));
  const errToggle = $('#error-toggle');
  if (errToggle) errToggle.addEventListener('change', () => {
    state.errorState = errToggle.checked;
    if (state.view === 'modules') renderModuleArea();
    showToast(state.errorState ? 'Fehlerzustand aktiviert' : 'Fehlerzustand deaktiviert', state.errorState ? 'Der Modulkatalog zeigt jetzt den Fehlerzustand.' : 'Der Modulkatalog ist wieder verfügbar.', state.errorState ? 'warning' : 'info', { duration: 2200 });
  });
  $$('.seg-btn').forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.themeBtn)));
  $('#accent-row').addEventListener('click', (e) => {
    const b = e.target.closest('.accent-dot');
    if (b) { applyAccent(b.dataset.accent); if (state.branding) state.branding.accent = b.dataset.accent; renderBrandingPreview(); }
  });
  document.addEventListener('keydown', (e) => {
    if (dialogState.open) return;
    if (e.ctrlKey && !e.altKey && !e.metaKey) {
      const k = e.key.toLowerCase();
      if (k >= '1' && k <= '5') {
        const nav = state.data && state.data.navigation[Number(k) - 1];
        if (nav) { e.preventDefault(); setView(nav.id); }
        return;
      }
      if (k === 'k') { e.preventDefault(); focusSearch(); return; }
    }
  });
  bindTooltips();
}
function bindWindowControls() {
  const win = tauri && tauri.window && tauri.window.getCurrentWindow ? tauri.window.getCurrentWindow() : null;
  if (!win) return;
  const min = $('#win-min'), max = $('#win-max'), close = $('#win-close');
  if (min) min.addEventListener('click', () => { win.minimize().catch(() => {}); });
  if (max) max.addEventListener('click', () => { win.toggleMaximize().catch(() => {}); });
  if (close) close.addEventListener('click', () => { win.close().catch(() => {}); });
  const sync = async () => {
    try {
      const isMax = await win.isMaximized();
      if (max) max.setAttribute('data-tooltip', isMax ? 'Wiederherstellen' : 'Maximieren');
    } catch { /* ignore */ }
  };
  try { Promise.resolve(win.onResized(sync)).catch(() => {}); } catch { /* ignore */ }
  sync();
}
function syncStaticControls() {
  const a = $('#anim-toggle'); if (a) a.checked = state.animations;
  const e = $('#error-toggle'); if (e) e.checked = state.errorState;
  $$('.seg-btn').forEach((b) => {
    const on = b.dataset.themeBtn === state.theme;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

/* ------------------------------------------------------------------ */
/* Benchmark suite                                                     */
/* ------------------------------------------------------------------ */
function summarize(values) {
  const s = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!s.length) return { median: 0, p95: 0, mean: 0, min: 0, max: 0, n: 0 };
  const med = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  const p95 = s[Math.min(s.length - 1, Math.ceil(s.length * 0.95) - 1)];
  return { median: round(med), p95: round(p95), mean: round(s.reduce((x, y) => x + y, 0) / s.length), min: round(s[0]), max: round(s[s.length - 1]), n: s.length };
}
function nextFrame() { return new Promise((resolve) => requestAnimationFrame(resolve)); }

async function runBench(outPath) {
  const errors = benchErrors;
  const result = {
    prototype: 'tauri',
    version: (state.cli && state.cli.version) || '0.1.0',
    release: !(location.protocol === 'http:' && location.hostname === 'localhost'),
    windowSize: (state.cli && state.cli.windowSize) || `${window.innerWidth}x${window.innerHeight}`,
    userAgent: navigator.userAgent,
    startedAt: new Date().toISOString(),
  };
  const saved = {
    view: state.view, theme: state.theme, accent: state.accent, animations: state.animations, errorState: state.errorState,
  };
  try {
    state.errorState = false;
    state.modulesLoaded = true;
    state.modulesLoading = false;
    state.memberSearch = ''; state.memberRole = 'Alle'; state.memberStatus = 'all'; state.memberSort = 'name';
    const views = ['dashboard', 'modules', 'boosters', 'branding', 'members'];
    for (const v of views) { setView(v); await afterPaint(); }

    // 1) module / view switching
    let times = [];
    for (let i = 0; i < 100; i++) {
      const v = views[i % views.length];
      const t0 = performance.now();
      setView(v);
      await afterPaint();
      times.push(performance.now() - t0);
    }
    result.moduleSwitchMs = summarize(times);

    // 2) theme switch
    setView('dashboard'); await afterPaint();
    times = [];
    for (let i = 0; i < 50; i++) {
      const t0 = performance.now();
      setTheme(state.theme === 'dark' ? 'light' : 'dark');
      await afterPaint();
      times.push(performance.now() - t0);
    }
    result.themeSwitchMs = summarize(times);

    // 3) accent switch
    const accentIds = state.data.accents.map((a) => a.id);
    times = [];
    for (let i = 0; i < 25; i++) {
      const t0 = performance.now();
      applyAccent(accentIds[(i + 1) % accentIds.length]);
      await afterPaint();
      times.push(performance.now() - t0);
    }
    result.accentSwitchMs = summarize(times);

    // 4) search in module catalog
    setView('modules'); await afterPaint();
    const searchInput = $('#module-search');
    const terms = ['verify', 'boost', 'ticket', 'economy', 'guard', 'logging', '', 'voice', 'level', 'moderation'];
    times = [];
    for (let i = 0; i < 25; i++) {
      const term = terms[i % terms.length];
      const t0 = performance.now();
      state.moduleSearch = term;
      if (searchInput) searchInput.value = term;
      renderModuleArea();
      await afterPaint();
      times.push(performance.now() - t0);
    }
    result.searchMs = summarize(times);
    state.moduleSearch = ''; if (searchInput) searchInput.value = ''; renderModuleArea();

    // 5) dialog open
    times = [];
    for (let i = 0; i < 50; i++) {
      const t0 = performance.now();
      openModuleDetail(state.modules[i % state.modules.length].id);
      await afterPaint();
      times.push(performance.now() - t0);
      closeDialog(true);
    }
    result.dialogOpenMs = summarize(times);

    // 6) toast
    times = [];
    for (let i = 0; i < 25; i++) {
      const t0 = performance.now();
      showToast('Benchmark', `Toast ${i + 1}`, 'info', { duration: 400 });
      await afterPaint();
      times.push(performance.now() - t0);
    }
    result.toastMs = summarize(times);

    // 7) 500-row table render
    const memberTerms = ['', 'a', 'synth_01', 'Falkenau', 'Moderation', '', 'synth_07', 'Booster', 'Verifiziert', ''];
    times = [];
    for (let i = 0; i < 10; i++) {
      state.memberSearch = memberTerms[i % memberTerms.length];
      const t0 = performance.now();
      setView('members');
      await afterPaint();
      times.push(performance.now() - t0);
    }
    result.tableRenderMs = summarize(times);
    state.memberSearch = '';

    // 8) animation (5 s starfield)
    setAnimations(true);
    setView('dashboard');
    await new Promise((r) => setTimeout(r, 260));
    const frames = await new Promise((resolve) => {
      const deltas = [];
      let start = 0, last = 0;
      const tick = (ts) => {
        if (!start) { start = ts; last = ts; } else { deltas.push(ts - last); last = ts; }
        if (ts - start >= 5000) resolve(deltas); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const frameMs = frames.reduce((a, b) => a + b, 0);
    const sortedFrames = [...frames].sort((a, b) => a - b);
    result.animation = {
      fpsAvg: round(frames.length / (frameMs / 1000), 1),
      frameMsMedian: round(sortedFrames[Math.floor(sortedFrames.length / 2)] || 0),
      frameMsP95: round(sortedFrames[Math.min(sortedFrames.length - 1, Math.ceil(sortedFrames.length * 0.95) - 1)] || 0),
      samples: frames.length,
    };

    // 8b) keyboard navigation self-check
    const kb = { ctrlDigits: 0, ctrlK: false, escape: false };
    try {
      for (let i = 0; i < 5; i++) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: String(i + 1), ctrlKey: true, bubbles: true, cancelable: true }));
        if (state.view === state.data.navigation[i].id) kb.ctrlDigits++;
      }
      setView('modules'); await nextFrame();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true }));
      kb.ctrlK = !!(document.activeElement && document.activeElement.id === 'module-search');
      openModuleDetail(state.modules[0].id);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      kb.escape = !dialogState.open;
    } catch (e) { errors.push('keyboard: ' + String(e)); }
    result.keyboard = kb;

    // 9) soak stability
    const errBefore = errors.length;
    for (let i = 0; i < 200; i++) { setView(views[i % views.length]); await nextFrame(); }
    for (let i = 0; i < 100; i++) { setTheme(state.theme === 'dark' ? 'light' : 'dark'); await nextFrame(); }
    for (let i = 0; i < 100; i++) { openModuleDetail(state.modules[i % state.modules.length].id); await nextFrame(); closeDialog(true); }
    result.soak = { moduleSwitches: 200, themeSwitches: 100, dialogs: 100, errors: errors.length - errBefore };

    result.errors = errors.slice();
    result.finishedAt = new Date().toISOString();
  } catch (err) {
    result.errors = errors.concat([`bench fatal: ${err && err.stack ? err.stack : String(err)}`]);
  } finally {
    try {
      state.errorState = saved.errorState;
      state.memberSearch = '';
      setTheme(saved.theme);
      applyAccent(saved.accent);
      setAnimations(saved.animations);
      setView(saved.view);
    } catch { /* ignore */ }
  }
  try {
    await invoke('write_bench', { path: outPath, json: JSON.stringify(result, null, 2) });
  } catch (e) {
    benchErrors.push(`write_bench: ${String(e)}`);
    // Fallback: let the caller see the failure in the page title.
    document.title = 'BENCH_WRITE_FAILED';
  }
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */
async function init() {
  if (!invoke) {
    const view = $('#view');
    if (view) view.innerHTML = '<div class="error-panel" style="margin:48px auto;max-width:560px"><div class="big" aria-hidden="true">⚠</div><h3>Tauri-Brücke nicht verfügbar</h3><p>Dieser Prototyp muss als Tauri-Anwendung gestartet werden.</p></div>';
    return;
  }
  try {
    const [dataJson, cli] = await Promise.all([invoke('get_shared_data'), invoke('get_cli_config')]);
    state.cli = cli || {};
    state.data = JSON.parse(dataJson);
    state.theme = state.cli.theme === 'light' ? 'light' : 'dark';
    state.accent = state.data.accents.some((a) => a.id === state.cli.accent) ? state.cli.accent : 'aurora';
    state.animations = state.cli.animations !== false;
    state.errorState = state.cli.errorState === true;
    state.scale = Number(state.cli.scale) > 0 ? Number(state.cli.scale) : 1;
    state.modules = state.data.modules.map((m) => ({ ...m }));
    state.boosters = state.data.boosterRoles.map((b) => ({ ...b }));
    state.members = buildMemberRows(state.data.members, state.data.tableRows);
    state.branding = { ...clone(state.data.botProfile), accent: state.accent };
    state.brandingSaved = clone(state.branding);

    bindStatic();
    bindWindowControls();
    renderAccentRow();
    setTheme(state.theme);
    applyAccent(state.accent);
    applyScale();
    syncStaticControls();
    initSky();
    setView(validView(state.cli.view));
    await afterPaint();
    try { await invoke('prototype_ready'); } catch (e) { benchErrors.push(`prototype_ready: ${String(e)}`); }
    if (state.cli.bench) runBench(state.cli.bench);
  } catch (err) {
    const view = $('#view');
    if (view) view.innerHTML = `<div class="error-panel" style="margin:48px auto;max-width:560px"><div class="big" aria-hidden="true">⚠</div><h3>Start fehlgeschlagen</h3><p>${esc(String(err && err.message ? err.message : err))}</p></div>`;
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
