/* FHCC 5.0 – Electron-Prototyp (nur synthetische Daten, keine Netzwerkzugriffe).
   Alle Ansichten, Komponenten, Tastatursteuerung und die interne Benchmark-Suite. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  const num = (n) => new Intl.NumberFormat('de-DE').format(n);

  const STATUS_LABEL = { ready: 'Bereit', running: 'Läuft', attention: 'Hinweis', blocked: 'Blockiert', disabled: 'Inaktiv' };
  const PRESENCE_LABEL = { online: 'Online', idle: 'Abwesend', dnd: 'Bitte nicht stören', offline: 'Offline' };
  const VIEW_META = {
    dashboard: ['Dashboard', 'Kennzahlen, Aktivität und Ereignisse · synthetische Vorschau'],
    modules: ['Modulkatalog', '33 fachliche Module mit Suche, Filter und Betriebsstatus'],
    boosters: ['Booster-Rollen', 'Staffelrollen, Farbrollen und Rollentrenner'],
    branding: ['Bot & Branding', 'Profil, Präsenz, Tags und dynamische Akzentfarben'],
    members: ['Mitgliederverwaltung', '500 synthetische Mitglieder · Suche, Filter, Sortierung, Aktionen'],
  };
  const TAG_OPTIONS = ['Community', 'Support', 'Economy', 'Verify V5', 'Events', 'Musik'];
  const REQUIRED_BOOST_OPTIONS = [1, 2, 4, 7, 10, 14, 20, 30];

  const state = {
    data: null,
    meta: null,
    flags: null,
    view: 'dashboard',
    theme: 'dark',
    accent: 'aurora',
    animations: true,
    errorState: false,
    modules: [],
    moduleQuery: '',
    moduleCategory: 'Alle',
    moduleStatus: 'all',
    modulesLoad: { status: 'idle', error: '', timer: null },
    boosterRoles: [],
    boosterQuery: '',
    boosterKind: 'all',
    boosterOnlyActive: false,
    memberRows: [],
    memberQuery: '',
    memberRole: 'all',
    memberStatus: 'all',
    memberSort: 'name',
    memberSelected: new Set(),
    branding: null,
    dialog: null,
    benchErrors: [],
  };

  // --- Hilfsfunktionen ------------------------------------------------------

  function hexToRgb(hex) {
    const h = String(hex || '').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const int = parseInt(full, 16);
    if (Number.isNaN(int) || full.length !== 6) return [124, 92, 255];
    return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
  }

  function accentContrast(hex) {
    const [r, g, b] = hexToRgb(hex);
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq > 145 ? '#08101f' : '#ffffff';
  }

  function stats(values) {
    const clean = values.filter((v) => Number.isFinite(v)).slice().sort((a, b) => a - b);
    if (!clean.length) return { median: 0, p95: 0, n: 0 };
    const mid = Math.floor(clean.length / 2);
    const median = clean.length % 2 ? clean[mid] : (clean[mid - 1] + clean[mid]) / 2;
    const p95 = clean[Math.min(clean.length - 1, Math.ceil(0.95 * clean.length) - 1)];
    return { median: Math.round(median * 100) / 100, p95: Math.round(p95 * 100) / 100, n: clean.length };
  }

  function formatDays(days) {
    if (days < 1) return 'heute';
    if (days === 1) return 'vor 1 Tag';
    if (days < 30) return `vor ${days} Tagen`;
    const months = Math.floor(days / 30);
    if (months < 12) return `vor ${months} Mon.`;
    const years = Math.floor(days / 365);
    return `vor ${years} J.`;
  }

  function formatLastSeen(hours) {
    if (hours < 1) return 'gerade eben';
    if (hours < 24) return `vor ${hours} h`;
    return `vor ${Math.floor(hours / 24)} T.`;
  }

  // --- Theme & Akzent -------------------------------------------------------

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = state.theme;
    if (window.FHCCStarfield) window.FHCCStarfield.setTheme(state.theme);
    const label = $('#theme-label');
    const icon = $('#theme-icon');
    const btn = $('#theme-toggle');
    if (label) label.textContent = state.theme === 'dark' ? 'Dunkel' : 'Hell';
    if (icon) icon.textContent = state.theme === 'dark' ? '☾' : '☀';
    if (btn) btn.title = state.theme === 'dark' ? 'Zum hellen Theme wechseln' : 'Zum dunklen Theme wechseln';
  }

  function applyAccent(id) {
    const accent = state.data.accents.find((a) => a.id === id) || state.data.accents[0];
    state.accent = accent.id;
    const [r, g, b] = hexToRgb(accent.color);
    const [gr, gg, gb] = hexToRgb(accent.glow);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--accent', accent.color);
    rootStyle.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
    rootStyle.setProperty('--accent-glow', accent.glow);
    rootStyle.setProperty('--accent-contrast', accentContrast(accent.color));
    document.documentElement.dataset.accent = accent.id;
    if (window.FHCCStarfield) window.FHCCStarfield.setPalette({ accent: `${r}, ${g}, ${b}`, glow: `${gr}, ${gg}, ${gb}` });
    $$('.accent-dot').forEach((dot) => {
      const active = dot.dataset.accent === accent.id;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('input[name="branding-accent"]').forEach((input) => { input.checked = input.value === accent.id; });
  }

  function setAnimations(value) {
    state.animations = Boolean(value);
    const sw = $('#anim-switch');
    if (sw) sw.setAttribute('aria-checked', state.animations ? 'true' : 'false');
    if (window.FHCCStarfield) window.FHCCStarfield.setEnabled(state.animations);
  }

  // --- Toasts ---------------------------------------------------------------

  let toastSeq = 0;
  function showToast(text, tone = 'info', opts = {}) {
    const root = $('#toasts');
    if (!root) return null;
    const icons = { success: '✓', info: 'i', warning: '!', error: '✕' };
    const titles = { success: 'Erfolg', info: 'Hinweis', warning: 'Achtung', error: 'Fehler' };
    const el = document.createElement('div');
    el.className = `toast toast--${tone}`;
    el.dataset.toastId = `t-${++toastSeq}`;
    el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    el.innerHTML = `<div class="toast__icon" aria-hidden="true">${icons[tone] || 'i'}</div><div class="toast__body"><div class="toast__title">${esc(opts.title || titles[tone] || 'Hinweis')}</div><div class="toast__text">${esc(text)}</div></div><button type="button" class="toast__close" aria-label="Benachrichtigung schließen">✕</button>`;
    root.appendChild(el);
    while (root.children.length > 4) root.removeChild(root.firstElementChild);
    const remove = () => {
      if (!el.isConnected) return;
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 210);
    };
    el.querySelector('.toast__close').addEventListener('click', remove);
    const timeout = opts.timeout ?? 3600;
    const timer = setTimeout(remove, timeout);
    el._dismiss = () => { clearTimeout(timer); remove(); };
    return el;
  }

  // --- Dialoge --------------------------------------------------------------

  function dialogKeydown(event) {
    if (!state.dialog) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeDialog();
      return;
    }
    if (event.key === 'Tab') {
      const dialog = $('.dialog');
      if (!dialog) return;
      const focusables = $$('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])', dialog)
        .filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!focusables.length) { event.preventDefault(); dialog.focus(); return; }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  function openDialog({ title, subtitle = '', body = '', footer = '' }) {
    if (state.dialog) closeDialog(true);
    const lastFocus = document.activeElement;
    state.dialog = { lastFocus, title };
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-backdrop" data-action="dialog-backdrop">
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1">
        <header class="dialog__head">
          <div><h2 class="dialog__title" id="dialog-title">${esc(title)}</h2>${subtitle ? `<p class="dialog__sub">${esc(subtitle)}</p>` : ''}</div>
          <button type="button" class="btn btn-ghost btn-icon dialog__close" data-action="dialog-close" aria-label="Dialog schließen">✕</button>
        </header>
        <div class="dialog__body">${body}</div>
        <footer class="dialog__foot">${footer}</footer>
      </div>
    </div>`;
    document.addEventListener('keydown', dialogKeydown, true);
    const dialog = $('.dialog');
    const first = dialog.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea, button.btn-primary') || dialog;
    requestAnimationFrame(() => { try { first.focus(); } catch { /* ignore */ } });
  }

  function closeDialog(silent = false) {
    const root = $('#modal-root');
    if (!state.dialog) { if (root) root.innerHTML = ''; return; }
    const last = state.dialog.lastFocus;
    state.dialog = null;
    document.removeEventListener('keydown', dialogKeydown, true);
    if (root) root.innerHTML = '';
    if (!silent && last && document.contains(last)) {
      try { last.focus(); } catch { /* ignore */ }
    }
  }

  // --- Datenaufbereitung ----------------------------------------------------

  function getMemberRows() {
    if (state.memberRows.length) return state.memberRows;
    const base = state.data.members;
    const total = Number(state.data.tableRows) || 500;
    const rows = [];
    for (let i = 0; i < total; i++) {
      const b = base[i % base.length];
      const cycle = Math.floor(i / base.length);
      if (cycle === 0) {
        rows.push({ ...b, roles: [...b.roles], _key: `${b.id}:${b.username}`, _idx: i });
      } else {
        rows.push({
          ...b,
          roles: [...b.roles],
          _key: `${b.id}:${b.username}:${cycle}`,
          _idx: i,
          id: String(100000000000000000n + BigInt(i * 7919 + 104729)),
          username: `${b.username}_${cycle + 1}`,
          displayName: `${b.displayName} ${cycle + 1}`,
          level: Math.min(100, b.level + cycle),
          coins: b.coins + cycle * 137,
          joinedDaysAgo: b.joinedDaysAgo + cycle * 30,
          online: i % 4 === 0,
        });
      }
    }
    state.memberRows = rows;
    return rows;
  }

  function filteredModules() {
    const q = state.moduleQuery.trim().toLowerCase();
    return state.modules.filter((m) => {
      if (state.moduleCategory !== 'Alle' && m.category !== state.moduleCategory) return false;
      if (state.moduleStatus === 'active' && !m.enabled) return false;
      if (state.moduleStatus === 'inactive' && m.enabled) return false;
      if (['ready', 'running', 'attention', 'blocked', 'disabled'].includes(state.moduleStatus) && m.status !== state.moduleStatus) return false;
      if (q && !`${m.title} ${m.category} ${m.description} ${m.id}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function filteredMembers() {
    const q = state.memberQuery.trim().toLowerCase();
    const rows = getMemberRows().filter((m) => {
      if (state.memberRole !== 'all' && !m.roles.includes(state.memberRole)) return false;
      if (state.memberStatus === 'online' && !m.online) return false;
      if (state.memberStatus === 'verified' && !m.verified) return false;
      if (state.memberStatus === 'booster' && !(m.boosts > 0)) return false;
      if (q && !`${m.displayName} ${m.username} ${m.id}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const sorters = {
      name: (a, b) => a.displayName.localeCompare(b.displayName, 'de'),
      level: (a, b) => b.level - a.level || a.displayName.localeCompare(b.displayName, 'de'),
      coins: (a, b) => b.coins - a.coins || a.displayName.localeCompare(b.displayName, 'de'),
      joined: (a, b) => a.joinedDaysAgo - b.joinedDaysAgo || a.displayName.localeCompare(b.displayName, 'de'),
    };
    rows.sort(sorters[state.memberSort] || sorters.name);
    return rows;
  }

  // --- Navigation & Titelzeile ----------------------------------------------

  function renderNav() {
    const list = $('#nav-list');
    if (!list) return;
    list.innerHTML = state.data.navigation.map((n, i) => `
      <button type="button" class="nav-item ${state.view === n.id ? 'is-active' : ''}" data-action="nav" data-view="${esc(n.id)}" aria-current="${state.view === n.id ? 'page' : 'false'}">
        <span class="nav-item__icon" aria-hidden="true">${esc(n.icon)}</span>
        <span class="nav-item__label">${esc(n.label)}</span>
        <span class="nav-item__kbd" aria-hidden="true">${i + 1}</span>
        <span class="nav-item__tip" role="tooltip">${esc(n.label)} · Strg+${i + 1}</span>
      </button>`).join('');
  }

  function renderTopControls() {
    const dots = $('#accent-dots');
    if (dots) {
      dots.innerHTML = state.data.accents.map((a) => `<button type="button" class="accent-dot ${state.accent === a.id ? 'is-active' : ''}" data-action="accent" data-accent="${esc(a.id)}" style="background: linear-gradient(135deg, ${esc(a.color)}, ${esc(a.glow)})" aria-label="Akzentfarbe ${esc(a.name)}" aria-pressed="${state.accent === a.id ? 'true' : 'false'}" title="Akzent: ${esc(a.name)}"></button>`).join('');
    }
    const anim = $('#anim-switch');
    if (anim) anim.setAttribute('aria-checked', state.animations ? 'true' : 'false');
    const err = $('#error-switch');
    if (err) err.setAttribute('aria-checked', state.errorState ? 'true' : 'false');
    applyTheme(state.theme);
    applyAccent(state.accent);
  }

  function setView(view) {
    if (!VIEW_META[view]) return;
    const changed = state.view !== view;
    state.view = view;
    renderNav();
    const meta = VIEW_META[view];
    const title = $('#view-title');
    const sub = $('#view-subtitle');
    if (title) title.textContent = meta[0];
    if (sub) sub.textContent = meta[1];
    const content = $('#content');
    if (changed && content) {
      content.classList.remove('is-switching');
      void content.offsetWidth;
      content.classList.add('is-switching');
    }
    renderView();
    if (view === 'modules') ensureModulesLoaded();
    if (content) content.scrollTop = 0;
  }

  function renderView() {
    const content = $('#content');
    if (!content || !state.data) return;
    switch (state.view) {
      case 'dashboard': content.innerHTML = dashboardHtml(); break;
      case 'modules': content.innerHTML = modulesHtml(); break;
      case 'boosters': content.innerHTML = boostersHtml(); break;
      case 'branding': content.innerHTML = brandingHtml(); break;
      case 'members': content.innerHTML = membersHtml(); break;
      default: content.innerHTML = dashboardHtml();
    }
  }

  // --- Dashboard ------------------------------------------------------------

  function activityChartSvg() {
    const series = state.data.activity;
    const maxMsg = Math.max(...series.map((d) => d.messages), 1);
    const maxVoice = Math.max(...series.map((d) => d.voiceMinutes), 1);
    const W = 480;
    const H = 132;
    const baseY = H - 6;
    const plotH = H - 20;
    const step = (W - 16) / series.length;
    const bars = series.map((d, i) => {
      const x = 8 + i * step;
      const mh = Math.max(2, (d.messages / maxMsg) * plotH);
      const vh = Math.max(1, (d.voiceMinutes / maxVoice) * plotH);
      return `<g>
        <title>${String(d.hour).padStart(2, '0')}:00 · ${num(d.messages)} Nachrichten · ${num(d.voiceMinutes)} Voice-Minuten</title>
        <rect x="${(x + 1.5).toFixed(2)}" y="${(baseY - mh).toFixed(2)}" width="6.2" height="${mh.toFixed(2)}" rx="2" fill="var(--accent)" opacity="0.86"/>
        <rect x="${(x + 8.6).toFixed(2)}" y="${(baseY - vh).toFixed(2)}" width="3.2" height="${vh.toFixed(2)}" rx="1.5" fill="var(--accent-glow)" opacity="0.55"/>
      </g>`;
    }).join('');
    const grid = [0.25, 0.5, 0.75, 1].map((p) => `<line x1="8" x2="${W - 8}" y1="${(6 + plotH * (1 - p)).toFixed(1)}" y2="${(6 + plotH * (1 - p)).toFixed(1)}" stroke="var(--border)" stroke-width="1" stroke-dasharray="3 5"/>`).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Aktivitätsdiagramm der letzten 24 Stunden">${grid}${bars}<line x1="8" x2="${W - 8}" y1="${baseY}" y2="${baseY}" stroke="var(--border-strong)" stroke-width="1"/></svg>`;
  }

  function dashboardHtml() {
    const d = state.data.dashboard;
    const statsHtml = d.stats.map((s) => `
      <div class="card stat-card">
        <div class="stat-label">${esc(s.label)}</div>
        <div class="stat-value">${esc(s.value)}</div>
        <div class="stat-delta" data-tone="${esc(s.tone)}">${esc(s.delta)}</div>
      </div>`).join('');
    const healthHtml = d.health.map((h) => `
      <div class="health-row">
        <span class="status-dot status-dot--${esc(h.tone)}"></span>
        <span class="health-label">${esc(h.label)}</span>
        <span class="health-value">${esc(h.value)}</span>
      </div>`).join('');
    const eventsHtml = state.data.events.map((e) => {
      const dotTone = e.tone === 'danger' ? 'danger' : e.tone === 'success' ? 'success' : e.tone === 'warning' ? 'warning' : 'info';
      return `<div class="event-row">
        <span class="event-time">${esc(e.time)}</span>
        <span class="status-dot event-dot status-dot--${dotTone}"></span>
        <span class="event-text">${esc(e.text)} <span class="event-type">· ${esc(e.type)}</span></span>
      </div>`;
    }).join('');
    const moduleTotal = state.data.modules.length;
    const enabled = state.data.modules.filter((m) => m.enabled).length;

    return `<div class="view">
      <section class="card hero">
        <div>
          <h2>${esc(d.greeting)}</h2>
          <p>${esc(d.subtitle)} · ${enabled} von ${moduleTotal} Modulen aktiviert</p>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary" data-action="quick-action">Schnellaktion</button>
          <button type="button" class="btn btn-secondary" data-action="log-event">Ereignis protokollieren</button>
          <button type="button" class="btn btn-secondary" data-action="goto-modules">Modulkatalog öffnen</button>
        </div>
      </section>

      <section class="stats-grid" aria-label="Kennzahlen">${statsHtml}</section>

      <div class="dash-grid">
        <div class="dash-col">
          <section class="card">
            <div class="section-head">
              <h3 class="section-title">Aktivität · letzte 24 Stunden</h3>
              <span class="section-note">synthetische Testdaten</span>
            </div>
            ${activityChartSvg()}
            <div class="chart-legend">
              <span class="legend-key"><span class="legend-swatch"></span>Nachrichten</span>
              <span class="legend-key"><span class="legend-swatch legend-swatch--alt"></span>Voice-Minuten</span>
              <span class="section-note" style="margin-left:auto">00 · 06 · 12 · 18 · 23 Uhr</span>
            </div>
          </section>
          <section class="card">
            <div class="section-head">
              <h3 class="section-title">Ereignisverwaltung</h3>
              <span class="section-note">${state.data.events.length} letzte Ereignisse</span>
            </div>
            <div class="events-list">${eventsHtml}</div>
          </section>
        </div>
        <div class="dash-col">
          <section class="card">
            <div class="section-head">
              <h3 class="section-title">Systemzustand</h3>
              <span class="section-note">Testdaten</span>
            </div>
            <div class="health-list">${healthHtml}</div>
          </section>
          <section class="card">
            <div class="section-head">
              <h3 class="section-title">Schnellzugriff</h3>
              <span class="section-note">Tastatur</span>
            </div>
            <div class="health-list">
              <div class="health-row"><span class="status-dot status-dot--accent"></span><span class="health-label">Modulkatalog</span><span class="health-value">Strg+2</span></div>
              <div class="health-row"><span class="status-dot status-dot--accent"></span><span class="health-label">Booster-Rollen</span><span class="health-value">Strg+3</span></div>
              <div class="health-row"><span class="status-dot status-dot--accent"></span><span class="health-label">Bot &amp; Branding</span><span class="health-value">Strg+4</span></div>
              <div class="health-row"><span class="status-dot status-dot--accent"></span><span class="health-label">Mitglieder</span><span class="health-value">Strg+5</span></div>
            </div>
          </section>
        </div>
      </div>
    </div>`;
  }

  // --- Modulkatalog ---------------------------------------------------------

  function modulesCounterHtml() {
    const total = state.modules.length;
    if (state.modulesLoad.status !== 'ready') return `<strong>—</strong> von ${total} Modulen`;
    const list = filteredModules();
    const enabled = state.modules.filter((m) => m.enabled).length;
    return `<strong>${list.length}</strong> von ${total} Modulen · ${enabled} aktiviert`;
  }

  function moduleCardsHtml() {
    const list = filteredModules();
    if (!list.length) {
      return `<div class="card empty-state">
        <div style="font-size:22px">✧</div>
        <strong>Keine Module gefunden</strong>
        <span>Suche oder Filter anpassen, um Module anzuzeigen.</span>
        <button type="button" class="btn btn-secondary btn-sm" data-action="reset-module-filter">Filter zurücksetzen</button>
      </div>`;
    }
    return `<div class="modules-grid">${list.map((m) => `
      <article class="card module-card ${m.enabled ? '' : 'is-off'}" data-module-id="${esc(m.id)}">
        <div class="module-card__top">
          <div style="display:flex; gap:9px; min-width:0; align-items:flex-start">
            <div class="module-icon" aria-hidden="true">${esc(m.icon)}</div>
            <div style="min-width:0">
              <h3 class="module-title">${esc(m.title)}</h3>
              <div class="module-meta">
                <span class="chip">${esc(m.category)}</span>
                <span class="badge" data-status="${esc(m.status)}"><span class="status-dot"></span>${esc(STATUS_LABEL[m.status] || m.status)}</span>
              </div>
            </div>
          </div>
        </div>
        <p class="module-desc">${esc(m.description)}</p>
        <div class="module-card__foot">
          <div class="module-switch-wrap">
            <button type="button" class="switch switch--sm" role="switch" aria-checked="${m.enabled ? 'true' : 'false'}" aria-label="Modul ${esc(m.title)} ${m.enabled ? 'deaktivieren' : 'aktivieren'}" data-action="toggle-module" data-id="${esc(m.id)}"><span class="switch__thumb"></span></button>
            <span>${m.enabled ? 'Aktiv' : 'Inaktiv'}</span>
            <span>· ${m.fields} Felder</span>
          </div>
          <div class="module-card__actions">
            <button type="button" class="btn btn-secondary btn-sm" data-action="open-module" data-id="${esc(m.id)}">Details</button>
          </div>
        </div>
      </article>`).join('')}</div>`;
  }

  function modulesListInnerHtml() {
    if (state.modulesLoad.status === 'loading') {
      const cards = Array.from({ length: 9 }).map(() => `<div class="skeleton-card"><div class="skeleton skeleton-line skeleton-line--title" style="margin-top:16px"></div><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-line skeleton-line--short"></div><div class="skeleton skeleton-line"></div></div>`).join('');
      return `<div class="loading-note"><span class="spinner"></span>Modulkatalog wird geladen …</div><div class="modules-grid">${cards}</div>`;
    }
    if (state.modulesLoad.status === 'error') {
      return `<div class="error-panel" role="alert">
        <div class="error-icon" aria-hidden="true">!</div>
        <h3 class="error-title">Modulkatalog konnte nicht geladen werden</h3>
        <p class="error-text">${esc(state.modulesLoad.error || 'Der Bot hat keinen Modulkatalog geliefert.')} Die Ansicht zeigt den Fehlerzustand des Prototyps; es wurden keine Daten verändert.</p>
        <div style="display:flex; gap:8px; margin-top:4px">
          <button type="button" class="btn btn-primary" data-action="retry-modules">Erneut versuchen</button>
          <button type="button" class="btn btn-secondary" data-action="toggle-error">Fehlersimulation ausschalten</button>
        </div>
      </div>`;
    }
    return moduleCardsHtml();
  }

  function modulesBodyHtml() {
    if (state.modulesLoad.status === 'loading' || state.modulesLoad.status === 'error') {
      return modulesListInnerHtml();
    }
    return `<div id="modules-list">${modulesListInnerHtml()}</div>`;
  }

  function modulesHtml() {
    const categories = state.data.categories.map((c) => `<option value="${esc(c)}" ${state.moduleCategory === c ? 'selected' : ''}>${c === 'Alle' ? 'Alle Kategorien' : esc(c)}</option>`).join('');
    const statusOptions = [['all', 'Alle Status'], ['active', 'Aktiviert'], ['inactive', 'Deaktiviert'], ['ready', 'Bereit'], ['running', 'Läuft'], ['attention', 'Hinweis'], ['blocked', 'Blockiert'], ['disabled', 'Inaktiv']]
      .map(([v, l]) => `<option value="${v}" ${state.moduleStatus === v ? 'selected' : ''}>${l}</option>`).join('');
    return `<div class="view">
      <div class="modules-toolbar">
        <div class="search-box">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input id="modules-search" class="input" type="text" placeholder="Module durchsuchen … (Strg+K)" value="${esc(state.moduleQuery)}" aria-label="Module durchsuchen" autocomplete="off" spellcheck="false">
          ${state.moduleQuery ? `<button type="button" class="search-clear" data-action="clear-modules-search" aria-label="Suche leeren">✕</button>` : ''}
        </div>
        <select id="modules-category" class="select" aria-label="Kategorie filtern">${categories}</select>
        <select id="modules-status" class="select" aria-label="Status filtern">${statusOptions}</select>
        <div class="modules-counter" id="modules-count" aria-live="polite">${modulesCounterHtml()}</div>
      </div>
      <div id="modules-body">${modulesBodyHtml()}</div>
    </div>`;
  }

  function updateModulesList() {
    const list = $('#modules-list');
    if (list) list.innerHTML = modulesListInnerHtml();
    else updateModulesBody();
    const counter = $('#modules-count');
    if (counter) counter.innerHTML = modulesCounterHtml();
    const search = $('#modules-search');
    if (search) {
      const wrap = search.parentElement;
      const clear = wrap.querySelector('.search-clear');
      if (state.moduleQuery && !clear) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'search-clear'; btn.dataset.action = 'clear-modules-search'; btn.setAttribute('aria-label', 'Suche leeren'); btn.textContent = '✕';
        wrap.appendChild(btn);
      } else if (!state.moduleQuery && clear) clear.remove();
    }
  }

  function updateModulesBody() {
    const body = $('#modules-body');
    if (body) body.innerHTML = modulesBodyHtml();
    const counter = $('#modules-count');
    if (counter) counter.innerHTML = modulesCounterHtml();
  }

  function ensureModulesLoaded(force = false) {
    const ml = state.modulesLoad;
    if (!force && (ml.status === 'loading' || ml.status === 'ready')) return;
    clearTimeout(ml.timer);
    if (state.errorState) {
      ml.status = 'error';
      ml.error = 'Der Modulkatalog konnte nicht geladen werden (Fehlersimulation aktiv).';
      if (state.view === 'modules') updateModulesBody();
      return;
    }
    ml.status = 'loading';
    ml.error = '';
    if (state.view === 'modules') updateModulesBody();
    ml.timer = setTimeout(() => {
      if (state.errorState) {
        ml.status = 'error';
        ml.error = 'Der Modulkatalog konnte nicht geladen werden (Fehlersimulation aktiv).';
      } else {
        ml.status = 'ready';
      }
      if (state.view === 'modules') updateModulesBody();
    }, 460);
  }

  function waitModulesReady() {
    if (state.modulesLoad.status === 'ready') return Promise.resolve();
    return new Promise((resolve) => {
      const started = Date.now();
      const check = () => {
        if (state.modulesLoad.status === 'ready' || Date.now() - started > 4000) resolve();
        else setTimeout(check, 30);
      };
      check();
    });
  }

  function toggleModule(id) {
    const m = state.modules.find((x) => x.id === id);
    if (!m) return;
    m.enabled = !m.enabled;
    const btn = document.querySelector(`.module-card [data-action="toggle-module"][data-id="${id}"]`);
    if (btn) {
      btn.setAttribute('aria-checked', m.enabled ? 'true' : 'false');
      btn.setAttribute('aria-label', `Modul ${m.title} ${m.enabled ? 'deaktivieren' : 'aktivieren'}`);
      const label = btn.parentElement && btn.parentElement.querySelector('span:not(.switch__thumb)');
      if (label) label.textContent = m.enabled ? 'Aktiv' : 'Inaktiv';
    }
    const card = document.querySelector(`.module-card[data-module-id="${id}"]`);
    if (card) card.classList.toggle('is-off', !m.enabled);
    if (state.moduleStatus !== 'all') { updateModulesBody(); return; }
    const counter = $('#modules-count');
    if (counter) counter.innerHTML = modulesCounterHtml();
  }

  function openModuleDialog(id) {
    const m = state.modules.find((x) => x.id === id);
    if (!m) return;
    const body = `
      <div class="detail-list">
        <div class="detail-item"><span>Modul-ID</span><b>${esc(m.id)}</b></div>
        <div class="detail-item"><span>Kategorie</span><b>${esc(m.category)}</b></div>
        <div class="detail-item"><span>Status</span><b>${esc(STATUS_LABEL[m.status] || m.status)}</b></div>
        <div class="detail-item"><span>Version</span><b>${esc(m.version)}</b></div>
        <div class="detail-item"><span>Konfigurationsfelder</span><b>${m.fields} Felder</b></div>
        <div class="detail-item"><span>Aktiviert</span><b>${m.enabled ? 'Ja' : 'Nein'}</b></div>
      </div>
      <p style="margin:0; color:var(--text-2); font-size:12px">${esc(m.description)}</p>
      <div class="dialog__grid">
        <div class="field">
          <label for="module-note">Notiz (Testdaten)</label>
          <input id="module-note" class="input" type="text" placeholder="Optionale Notiz …" autocomplete="off">
        </div>
        <div class="field">
          <label for="module-priority">Priorität</label>
          <select id="module-priority" class="select"><option>Normal</option><option>Hoch</option><option>Niedrig</option></select>
        </div>
      </div>
      <div class="note-box">Synthetische Detailansicht. Änderungen werden nicht gespeichert und nicht an Discord gesendet.</div>`;
    const footer = `
      <span class="section-note" style="margin-right:auto">Detailansicht · ${esc(m.title)}</span>
      <button type="button" class="btn btn-secondary" data-action="dialog-close">Abbrechen</button>
      <button type="button" class="btn btn-primary" data-action="module-save" data-id="${esc(m.id)}">Speichern</button>`;
    openDialog({ title: m.title, subtitle: `Moduldetails · ${m.category}`, body, footer });
  }

  function saveModule(id) {
    const m = state.modules.find((x) => x.id === id);
    const note = $('#module-note');
    const priority = $('#module-priority');
    closeDialog();
    if (m) showToast(`„${m.title}“ gespeichert (Testdaten${priority ? `, Priorität ${priority.value}` : ''}${note && note.value.trim() ? ', mit Notiz' : ''}).`, 'success', { title: 'Modul gespeichert' });
  }

  // --- Booster-Rollen -------------------------------------------------------

  function boosterVisibleRows() {
    const roles = state.boosterRoles;
    const q = state.boosterQuery.trim().toLowerCase();
    const match = (r) => !q || `${r.name} ${r.note} ${r.kind}`.toLowerCase().includes(q);
    const onlyActive = state.boosterOnlyActive;
    const tiers = roles.filter((r) => r.kind === 'tier' && match(r) && (!onlyActive || r.active)).sort((a, b) => a.tier - b.tier);
    const colors = roles.filter((r) => r.kind === 'color' && match(r) && (!onlyActive || r.active)).sort((a, b) => b.position - a.position);
    const seps = roles.filter((r) => r.kind === 'separator');
    const sepBooster = seps.find((r) => r.name.includes('Booster'));
    const sepColor = seps.find((r) => r.name.includes('Farb'));
    const rows = [];
    if (state.boosterKind === 'all') {
      if (sepBooster) rows.push(sepBooster);
      rows.push(...tiers);
      if (sepColor) rows.push(sepColor);
      rows.push(...colors);
    } else if (state.boosterKind === 'tier') rows.push(...tiers);
    else if (state.boosterKind === 'color') rows.push(...colors);
    else rows.push(...seps.filter(match));
    return { rows, tiers, colors, seps };
  }

  function boosterRowsHtml() {
    const { rows } = boosterVisibleRows();
    if (!rows.length) return `<tr><td colspan="8"><div class="empty-state">Keine Rollen für diese Filter gefunden.</div></td></tr>`;
    return rows.map((r) => {
      if (r.kind === 'separator') {
        return `<tr class="separator-row" data-booster-id="${esc(r.id)}">
          <td colspan="5"><span class="separator-line">${esc(r.name.replace(/─+/g, '').trim())}</span> <span class="role-note">· ${esc(r.note)}</span></td>
          <td class="num">${r.position}</td>
          <td><span class="chip chip--neutral">geschützt</span></td>
          <td><div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" disabled title="Rollentrenner können nicht bearbeitet werden">Bearbeiten</button></div></td>
        </tr>`;
      }
      const kindLabel = r.kind === 'tier' ? 'Staffelrolle' : 'Farbrolle';
      return `<tr data-booster-id="${esc(r.id)}">
        <td><div class="role-cell"><span class="role-dot" style="background:${esc(r.color)}"></span><div><div class="role-name">${esc(r.name)}</div><div class="role-note">${esc(r.note)}</div></div></div></td>
        <td><span class="chip">${kindLabel}</span></td>
        <td class="num">${r.tier ? `Stufe ${r.tier}` : '—'}</td>
        <td class="num">${r.requirement ? `${r.requirement} Boost${r.requirement === 1 ? '' : 's'}` : '—'}</td>
        <td class="num">${num(r.holders)}</td>
        <td class="num">${r.position}</td>
        <td><button type="button" class="switch switch--sm" role="switch" aria-checked="${r.active ? 'true' : 'false'}" aria-label="Rolle ${esc(r.name)} ${r.active ? 'deaktivieren' : 'aktivieren'}" data-action="toggle-booster" data-id="${esc(r.id)}"><span class="switch__thumb"></span></button></td>
        <td><div class="row-actions"><button type="button" class="btn btn-secondary btn-sm" data-action="edit-booster" data-id="${esc(r.id)}">Bearbeiten</button></div></td>
      </tr>`;
    }).join('');
  }

  function boosterSummaryHtml() {
    const roles = state.boosterRoles;
    const tiers = roles.filter((r) => r.kind === 'tier').length;
    const colors = roles.filter((r) => r.kind === 'color').length;
    const seps = roles.filter((r) => r.kind === 'separator').length;
    const holders = roles.filter((r) => r.kind === 'tier').reduce((sum, r) => sum + r.holders, 0);
    return `<span class="chip chip--accent">${tiers} Staffelrollen</span>
      <span class="chip chip--accent">${colors} Farbrollen</span>
      <span class="chip">${seps} Rollentrenner</span>
      <span class="chip">${num(holders)} Rolleninhaber (Testdaten)</span>`;
  }

  function boostersHtml() {
    const kindOptions = [['all', 'Alle Rollenarten'], ['tier', 'Staffelrollen'], ['color', 'Farbrollen'], ['separator', 'Rollentrenner']]
      .map(([v, l]) => `<option value="${v}" ${state.boosterKind === v ? 'selected' : ''}>${l}</option>`).join('');
    const { rows, tiers, colors, seps } = boosterVisibleRows();
    return `<div class="view">
      <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center" id="booster-summary">${boosterSummaryHtml()}</div>
      <div class="modules-toolbar boosters-toolbar">
        <div class="search-box">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input id="boosters-search" class="input" type="text" placeholder="Rollen durchsuchen …" value="${esc(state.boosterQuery)}" aria-label="Booster-Rollen durchsuchen" autocomplete="off" spellcheck="false">
        </div>
        <select id="boosters-kind" class="select" aria-label="Rollenart filtern">${kindOptions}</select>
        <label class="top-switch" style="margin-left:4px">
          <span>Nur aktive</span>
          <button type="button" class="switch" role="switch" id="boosters-only-active" aria-checked="${state.boosterOnlyActive ? 'true' : 'false'}" aria-label="Nur aktive Rollen anzeigen" data-action="toggle-booster-only"><span class="switch__thumb"></span></button>
        </label>
        <div class="modules-counter" id="booster-count">${rows.filter((r) => r.kind !== 'separator').length} von ${tiers.length + colors.length} Rollen · ${seps.length} Trenner</div>
      </div>
      <div class="table-wrap table-wrap--boosters">
        <table class="table table--boosters">
          <thead><tr><th>Rolle</th><th>Art</th><th class="num">Stufe</th><th class="num">Benötigt</th><th class="num">Inhaber</th><th class="num">Position</th><th>Aktiv</th><th style="text-align:right">Aktion</th></tr></thead>
          <tbody id="booster-rows">${boosterRowsHtml()}</tbody>
        </table>
      </div>
    </div>`;
  }

  function updateBoosterTable() {
    const tbody = $('#booster-rows');
    if (tbody) tbody.innerHTML = boosterRowsHtml();
    const count = $('#booster-count');
    if (count) {
      const { rows, tiers, colors, seps } = boosterVisibleRows();
      count.textContent = `${rows.filter((r) => r.kind !== 'separator').length} von ${tiers.length + colors.length} Rollen · ${seps.length} Trenner`;
    }
    const summary = $('#booster-summary');
    if (summary) summary.innerHTML = boosterSummaryHtml();
  }

  function toggleBooster(id) {
    const r = state.boosterRoles.find((x) => x.id === id);
    if (!r) return;
    r.active = !r.active;
    updateBoosterTable();
  }

  function openBoosterDialog(id) {
    const r = state.boosterRoles.find((x) => x.id === id);
    if (!r) return;
    const reqOptions = REQUIRED_BOOST_OPTIONS.map((n) => `<option value="${n}" ${r.requirement === n ? 'selected' : ''}>${n} Boost${n === 1 ? '' : 's'}</option>`).join('');
    const body = `
      <div class="dialog__grid">
        <div class="field field--full">
          <label for="booster-name">Rollenname</label>
          <input id="booster-name" class="input" type="text" value="${esc(r.name)}" autocomplete="off">
        </div>
        <div class="field">
          <label for="booster-color">Farbe (Hex)</label>
          <input id="booster-color" class="input" type="text" value="${esc(r.color)}" autocomplete="off" spellcheck="false">
        </div>
        <div class="field">
          <label for="booster-req">Benötigte Boosts</label>
          <select id="booster-req" class="select">${reqOptions}</select>
        </div>
        <div class="field field--full">
          <label for="booster-note">Beschreibung (Testdaten)</label>
          <input id="booster-note" class="input" type="text" value="${esc(r.note)}" autocomplete="off">
        </div>
        <div class="field field--full">
          <div class="toggle-item" style="justify-content:space-between">
            <span>Rolle aktiv</span>
            <button type="button" class="switch" id="booster-active" role="switch" aria-checked="${r.active ? 'true' : 'false'}" aria-label="Rolle aktiv" data-action="toggle-dialog-switch"><span class="switch__thumb"></span></button>
          </div>
        </div>
      </div>
      <div class="note-box">Änderungen gelten nur im Prototyp (synthetische Daten) und werden nicht an Discord übertragen.</div>`;
    const footer = `
      <button type="button" class="btn btn-secondary" data-action="dialog-close">Abbrechen</button>
      <button type="button" class="btn btn-primary" data-action="booster-save" data-id="${esc(r.id)}">Speichern</button>`;
    openDialog({ title: 'Rolle bearbeiten', subtitle: `${r.kind === 'tier' ? 'Staffelrolle' : 'Farbrolle'} · ${r.id}`, body, footer });
  }

  function saveBooster(id) {
    const r = state.boosterRoles.find((x) => x.id === id);
    if (!r) { closeDialog(); return; }
    const name = $('#booster-name');
    const color = $('#booster-color');
    const req = $('#booster-req');
    const note = $('#booster-note');
    const active = $('#booster-active');
    const hex = color ? color.value.trim() : r.color;
    r.name = name && name.value.trim() ? name.value.trim() : r.name;
    r.color = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : r.color;
    r.requirement = req ? Number(req.value) : r.requirement;
    r.note = note && note.value.trim() ? note.value.trim() : r.note;
    r.active = active ? active.getAttribute('aria-checked') === 'true' : r.active;
    closeDialog();
    updateBoosterTable();
    showToast(`Rolle „${r.name}“ gespeichert (Testdaten).`, 'success', { title: 'Rolle gespeichert' });
  }

  // --- Bot & Branding -------------------------------------------------------

  function brandingPreviewHtml() {
    const b = state.branding;
    const p = state.data.botProfile;
    const d = state.data.dashboard.stats;
    const tagsHtml = TAG_OPTIONS.filter((t) => b.tags.has(t)).map((t) => `<span class="chip chip--accent">${esc(t)}</span>`).join('') || '<span class="chip chip--neutral">Keine Tags</span>';
    return `<div class="banner ${b.bannerAnim ? 'is-animated' : ''}" id="preview-banner">
        <div class="banner-title">${esc(p.bannerTitle)}</div>
        <div class="banner-sub">${esc(p.bannerSubtitle)}</div>
        <div class="banner-ornament" aria-hidden="true">✦</div>
      </div>
      <div class="bot-head">
        <div class="bot-avatar" aria-hidden="true">✦<span class="bot-avatar__status" id="preview-presence-dot" data-presence="${esc(b.presence)}"></span></div>
        <div style="min-width:0">
          <h3 class="bot-name" id="preview-name">${esc(b.name)}</h3>
          <div class="bot-tagline">${esc(p.tagline)}</div>
        </div>
      </div>
      <p class="bot-desc" id="preview-desc">${esc(b.description)}</p>
      <div class="tag-row" id="preview-tags">${tagsHtml}</div>
      <div class="tag-row" style="padding-bottom:2px"><span class="chip chip--info"><span class="status-dot status-dot--info"></span><span id="preview-activity">${esc(b.activity)}</span></span></div>
      <div class="preview-stats">
        <div class="preview-stat"><b>${esc(d[0].value)}</b><span>Mitglieder</span></div>
        <div class="preview-stat"><b>${esc(d[1].value)}</b><span>Aktive Boosts</span></div>
        <div class="preview-stat"><b>${esc(d[3].value)}</b><span>VIP-Mitglieder</span></div>
      </div>`;
  }

  function brandingHtml() {
    const b = state.branding;
    const p = state.data.botProfile;
    const presenceOptions = Object.entries(PRESENCE_LABEL).map(([v, l]) => `<option value="${v}" ${b.presence === v ? 'selected' : ''}>${l}</option>`).join('');
    const tagBoxes = TAG_OPTIONS.map((t) => `<label class="checkbox"><input type="checkbox" data-bind="branding-tag" value="${esc(t)}" ${b.tags.has(t) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('');
    const accentRadios = state.data.accents.map((a) => `
      <label class="accent-radio">
        <input type="radio" name="branding-accent" value="${esc(a.id)}" ${state.accent === a.id ? 'checked' : ''} data-action="branding-accent">
        <span class="accent-swatch" style="background:${esc(a.color)}"></span><span>${esc(a.name)}</span>
      </label>`).join('');
    return `<div class="view">
      <div class="branding-grid">
        <section class="card preview-card" aria-label="Vorschau des Bot-Profils">
          <div id="branding-preview">${brandingPreviewHtml()}</div>
        </section>
        <section class="card form-card" aria-label="Bot-Profil bearbeiten">
          <div class="section-head">
            <h3 class="section-title">Profil & Branding</h3>
            <span class="section-note">Testdaten · keine Discord-Änderung</span>
          </div>
          <div class="form-grid">
            <div class="field">
              <div class="form-label-row">
                <label for="brand-name">Anzeigename</label>
                <span class="tooltip"><button type="button" class="tip-btn" aria-label="Hilfe zum Anzeigenamen">?</button><span class="tip-bubble" role="tooltip">Name, der im Profil des Bots angezeigt wird. Nur synthetische Vorschau.</span></span>
              </div>
              <input id="brand-name" class="input" type="text" value="${esc(b.name)}" data-bind="branding-name" autocomplete="off">
            </div>
            <div class="field">
              <div class="form-label-row">
                <label for="brand-presence">Präsenz</label>
                <span class="tooltip"><button type="button" class="tip-btn" aria-label="Hilfe zur Präsenz">?</button><span class="tip-bubble" role="tooltip">Online-Status des Bots. „Bitte nicht stören“ ist im Prototyp nur eine Anzeige.</span></span>
              </div>
              <select id="brand-presence" class="select" data-bind="branding-presence">${presenceOptions}</select>
            </div>
            <div class="field field--full">
              <div class="form-label-row">
                <label for="brand-activity">Aktivitätstext</label>
                <span class="tooltip"><button type="button" class="tip-btn" aria-label="Hilfe zum Aktivitätstext">?</button><span class="tip-bubble" role="tooltip">Kurzer Text unter dem Bot-Namen, zum Beispiel „Beobachtet den Sternenhimmel“.</span></span>
              </div>
              <input id="brand-activity" class="input" type="text" value="${esc(b.activity)}" data-bind="branding-activity" autocomplete="off">
            </div>
            <div class="field field--full">
              <label for="brand-desc">Beschreibung</label>
              <textarea id="brand-desc" class="textarea" data-bind="branding-description" placeholder="Kurzbeschreibung des Bots">${esc(b.description)}</textarea>
            </div>
            <div class="field field--full">
              <span class="field-label">Tags (Mehrfachauswahl)</span>
              <div class="radio-row" style="gap:6px 14px">${tagBoxes}</div>
            </div>
            <div class="field field--full">
              <span class="field-label">Akzentfarbe (dynamisch)</span>
              <div class="radio-row">${accentRadios}</div>
            </div>
            <div class="field field--full">
              <div class="toggle-row">
                <div class="toggle-item">
                  <button type="button" class="switch switch--sm" role="switch" aria-checked="${b.bannerAnim ? 'true' : 'false'}" aria-label="Banner-Animation" data-action="branding-banner-anim"><span class="switch__thumb"></span></button>
                  <span>Banner-Animation</span>
                </div>
                <div class="toggle-item">
                  <button type="button" class="switch switch--sm" role="switch" aria-checked="${b.autoAccent ? 'true' : 'false'}" aria-label="Akzent automatisch anwenden" data-action="branding-auto-accent"><span class="switch__thumb"></span></button>
                  <span>Akzent automatisch anwenden</span>
                </div>
              </div>
            </div>
          </div>
          <div class="form-actions">
            <span class="section-note">Banner: ${esc(p.bannerTitle)} · ${esc(p.bannerSubtitle)}</span>
            <span class="spacer"></span>
            <button type="button" class="btn btn-secondary" data-action="branding-reset">Zurücksetzen</button>
            <button type="button" class="btn btn-primary" data-action="branding-save">Speichern</button>
          </div>
        </section>
      </div>
    </div>`;
  }

  function updateBrandingPreview() {
    const wrap = $('#branding-preview');
    if (wrap) wrap.innerHTML = brandingPreviewHtml();
  }

  function applyBrandingField(target) {
    const b = state.branding;
    const bind = target.dataset.bind;
    if (bind === 'branding-name') {
      b.name = target.value;
      const el = $('#preview-name'); if (el) el.textContent = b.name || '—';
    } else if (bind === 'branding-activity') {
      b.activity = target.value;
      const el = $('#preview-activity'); if (el) el.textContent = b.activity || '—';
    } else if (bind === 'branding-description') {
      b.description = target.value;
      const el = $('#preview-desc'); if (el) el.textContent = b.description;
    } else if (bind === 'branding-presence') {
      b.presence = target.value;
      const dot = $('#preview-presence-dot'); if (dot) dot.dataset.presence = b.presence;
    } else if (bind === 'branding-tag') {
      if (target.checked) b.tags.add(target.value); else b.tags.delete(target.value);
      updateBrandingPreview();
    }
  }

  // --- Mitgliederverwaltung -------------------------------------------------

  function initialsOf(name) {
    return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  }

  function memberRowsHtml(rows) {
    return rows.map((m) => {
      const selected = state.memberSelected.has(m._key);
      const roles = m.roles.slice(0, 2).map((r) => `<span class="chip">${esc(r)}</span>`).join('');
      const more = m.roles.length > 2 ? `<span class="chip chip--neutral">+${m.roles.length - 2}</span>` : '';
      const hue = m.avatarHue;
      return `<tr data-member-key="${esc(m._key)}" class="${selected ? 'is-selected' : ''}">
        <td class="check-col"><input type="checkbox" data-action="member-select" data-key="${esc(m._key)}" ${selected ? 'checked' : ''} aria-label="Mitglied ${esc(m.displayName)} auswählen"></td>
        <td>
          <div class="member-cell">
            <div class="avatar" style="background: linear-gradient(135deg, hsl(${hue} 72% 54%), hsl(${(hue + 42) % 360} 68% 36%))" aria-hidden="true">${esc(initialsOf(m.displayName))}<span class="avatar__status avatar__status--${m.online ? 'online' : 'offline'}"></span></div>
            <div style="min-width:0">
              <div class="member-name">${esc(m.displayName)}</div>
              <div class="member-user">@${esc(m.username)} · ${esc(m.id)}</div>
            </div>
          </div>
        </td>
        <td><div class="role-chips">${roles}${more}</div></td>
        <td class="num">${m.level}</td>
        <td class="num">${num(m.coins)}</td>
        <td class="num">${m.boosts ? `${m.boosts}★` : '—'}</td>
        <td>${formatDays(m.joinedDaysAgo)}</td>
        <td><span class="chip ${m.online ? 'chip--success' : 'chip--neutral'}">${m.online ? 'Online' : 'Offline'}</span> ${m.verified ? '<span class="chip chip--info">Verifiziert</span>' : ''}</td>
        <td><div class="row-actions"><button type="button" class="btn btn-secondary btn-sm" data-action="member-profile" data-key="${esc(m._key)}">Akte</button></div></td>
      </tr>`;
    }).join('');
  }

  function bulkBarHtml() {
    const n = state.memberSelected.size;
    if (!n) return '';
    return `<div class="bulk-bar">
      <span><strong>${n}</strong> ${n === 1 ? 'Mitglied' : 'Mitglieder'} ausgewählt</span>
      <span class="spacer"></span>
      <button type="button" class="btn btn-secondary btn-sm" data-action="member-clear-selection">Auswahl aufheben</button>
      <button type="button" class="btn btn-primary btn-sm" data-action="member-bulk">Aktion für Auswahl</button>
    </div>`;
  }

  function updateMembersBulkUi(rows) {
    const bulk = $('#members-bulk');
    if (bulk) bulk.innerHTML = bulkBarHtml();
    const all = $('#members-select-all');
    if (all) {
      const sel = rows.filter((r) => state.memberSelected.has(r._key)).length;
      all.checked = rows.length > 0 && sel === rows.length;
      all.indeterminate = sel > 0 && sel < rows.length;
    }
    const count = $('#members-count');
    if (count) count.textContent = `${rows.length} von ${getMemberRows().length} Mitgliedern`;
  }

  function renderMembersRows() {
    const rows = filteredMembers();
    const tbody = $('#members-rows');
    if (tbody) tbody.innerHTML = memberRowsHtml(rows);
    updateMembersBulkUi(rows);
  }

  function membersHtml() {
    const roles = Array.from(new Set(getMemberRows().flatMap((m) => m.roles))).sort((a, b) => a.localeCompare(b, 'de'));
    const roleOptions = ['<option value="all">Alle Rollen</option>', ...roles.map((r) => `<option value="${esc(r)}" ${state.memberRole === r ? 'selected' : ''}>${esc(r)}</option>`)].join('');
    const statusOptions = [['all', 'Alle Status'], ['online', 'Nur Online'], ['verified', 'Nur Verifizierte'], ['booster', 'Nur Booster']]
      .map(([v, l]) => `<option value="${v}" ${state.memberStatus === v ? 'selected' : ''}>${l}</option>`).join('');
    const sortOptions = [['name', 'Sortierung: Name A–Z'], ['level', 'Sortierung: Level (hoch)'], ['coins', 'Sortierung: Coins (hoch)'], ['joined', 'Sortierung: Zuletzt beigetreten']]
      .map(([v, l]) => `<option value="${v}" ${state.memberSort === v ? 'selected' : ''}>${l}</option>`).join('');
    const rows = filteredMembers();
    return `<div class="view">
      <div class="modules-toolbar members-toolbar">
        <div class="search-box">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <input id="members-search" class="input" type="text" placeholder="Mitglieder durchsuchen (Name, @user, ID) …" value="${esc(state.memberQuery)}" aria-label="Mitglieder durchsuchen" autocomplete="off" spellcheck="false">
        </div>
        <select id="members-role" class="select" aria-label="Rolle filtern">${roleOptions}</select>
        <select id="members-status" class="select" aria-label="Status filtern">${statusOptions}</select>
        <select id="members-sort" class="select" aria-label="Sortierung">${sortOptions}</select>
        <div class="members-count" id="members-count">${rows.length} von ${getMemberRows().length} Mitgliedern</div>
      </div>
      <div id="members-bulk">${bulkBarHtml()}</div>
      <div class="table-wrap table-wrap--members">
        <table class="table table--members">
          <thead><tr>
            <th class="check-col"><input type="checkbox" id="members-select-all" aria-label="Alle gefilterten Mitglieder auswählen"></th>
            <th>Mitglied</th><th>Rollen</th><th class="num">Level</th><th class="num">Coins</th><th class="num">Boosts</th><th>Beigetreten</th><th>Status</th><th style="text-align:right">Aktion</th>
          </tr></thead>
          <tbody id="members-rows">${memberRowsHtml(rows)}</tbody>
        </table>
      </div>
    </div>`;
  }

  function setMemberSelected(key, checked) {
    if (checked) state.memberSelected.add(key); else state.memberSelected.delete(key);
    const row = document.querySelector(`tr[data-member-key="${CSS.escape(key)}"]`);
    if (row) row.classList.toggle('is-selected', checked);
    updateMembersBulkUi(filteredMembers());
  }

  function openBulkDialog() {
    const n = state.memberSelected.size;
    if (!n) return;
    const body = `
      <p style="margin:0; font-size:12.5px; color:var(--text-2)"><strong>${n}</strong> ${n === 1 ? 'Mitglied ist' : 'Mitglieder sind'} ausgewählt. Die Aktion wird nur im Prototyp ausgeführt (synthetische Daten).</p>
      <div class="field">
        <label for="bulk-action">Aktion</label>
        <select id="bulk-action" class="select">
          <option>Zur Prüfung markieren</option>
          <option>Erinnerung vormerken</option>
          <option>Synchronisierung vormerken</option>
        </select>
      </div>
      <label class="checkbox"><input type="checkbox" id="bulk-confirm"><span>Aktion für die Auswahl bestätigen</span></label>`;
    const footer = `<button type="button" class="btn btn-secondary" data-action="dialog-close">Abbrechen</button><button type="button" class="btn btn-primary" data-action="bulk-confirm">Ausführen</button>`;
    openDialog({ title: 'Aktion für Auswahl', subtitle: 'Sammelaktion · Testdaten', body, footer });
  }

  function confirmBulk() {
    const confirm = $('#bulk-confirm');
    if (!confirm || !confirm.checked) {
      showToast('Bitte die Aktion zuerst bestätigen.', 'warning');
      if (confirm) confirm.focus();
      return;
    }
    const action = $('#bulk-action');
    const n = state.memberSelected.size;
    closeDialog();
    state.memberSelected.clear();
    renderMembersRows();
    showToast(`${n} ${n === 1 ? 'Mitglied' : 'Mitglieder'} · „${action ? action.value : 'Aktion'}“ ausgeführt (Testdaten).`, 'success', { title: 'Sammelaktion abgeschlossen' });
  }

  function openMemberProfile(key) {
    const m = getMemberRows().find((x) => x._key === key);
    if (!m) return;
    const body = `
      <div class="detail-list">
        <div class="detail-item"><span>Anzeigename</span><b>${esc(m.displayName)}</b></div>
        <div class="detail-item"><span>Benutzername</span><b>@${esc(m.username)}</b></div>
        <div class="detail-item"><span>ID (synthetisch)</span><b>${esc(m.id)}</b></div>
        <div class="detail-item"><span>Beigetreten</span><b>${formatDays(m.joinedDaysAgo)}</b></div>
        <div class="detail-item"><span>Level / Coins</span><b>${m.level} · ${num(m.coins)} Coins</b></div>
        <div class="detail-item"><span>Boosts</span><b>${m.boosts ? `${m.boosts} aktive Boosts` : 'keine'}</b></div>
        <div class="detail-item"><span>Status</span><b>${m.online ? 'Online' : `Offline · ${formatLastSeen(m.lastSeenHoursAgo)}`}</b></div>
        <div class="detail-item"><span>Verifiziert</span><b>${m.verified ? 'Ja' : 'Nein'}</b></div>
      </div>
      <div class="field">
        <span class="field-label">Rollen</span>
        <div class="role-chips" style="max-width:none">${m.roles.map((r) => `<span class="chip chip--accent">${esc(r)}</span>`).join('')}</div>
      </div>
      <div class="field">
        <label for="member-note">Interne Notiz (Testdaten)</label>
        <textarea id="member-note" class="textarea" placeholder="Optionale Notiz zur Mitgliederakte …"></textarea>
      </div>
      <label class="checkbox"><input type="checkbox" id="member-pin"><span>Notiz anheften</span></label>`;
    const footer = `<button type="button" class="btn btn-secondary" data-action="dialog-close">Schließen</button><button type="button" class="btn btn-primary" data-action="member-profile-save" data-key="${esc(m._key)}">Speichern</button>`;
    openDialog({ title: 'Mitgliederakte', subtitle: 'Synthetische Mitgliederdaten · keine produktiven Informationen', body, footer });
  }

  function saveMemberProfile(key) {
    closeDialog();
    const m = getMemberRows().find((x) => x._key === key);
    showToast(`Akte von ${m ? m.displayName : 'Mitglied'} gespeichert (Testdaten).`, 'success', { title: 'Mitgliederakte' });
  }

  // --- Schnellaktion --------------------------------------------------------

  function openQuickAction() {
    const body = `
      <div class="field">
        <label for="qa-kind">Aktion</label>
        <select id="qa-kind" class="select">
          <option>Synthetische Prüfung starten</option>
          <option>Sicherung simulieren</option>
          <option>Ereignis protokollieren</option>
        </select>
      </div>
      <div class="field">
        <label for="qa-note">Notiz (optional)</label>
        <input id="qa-note" class="input" type="text" placeholder="Kurze Beschreibung …" autocomplete="off">
      </div>
      <label class="checkbox"><input type="checkbox" id="qa-confirm"><span>Aktion bestätigen</span></label>
      <div class="note-box">Schnellaktionen sind im Prototyp reine Oberflächendemonstrationen mit synthetischen Daten.</div>`;
    const footer = `<button type="button" class="btn btn-secondary" data-action="dialog-close">Abbrechen</button><button type="button" class="btn btn-primary" data-action="qa-confirm">Ausführen</button>`;
    openDialog({ title: 'Schnellaktion', subtitle: 'Dashboard · Testdaten', body, footer });
  }

  function confirmQuickAction() {
    const confirm = $('#qa-confirm');
    if (!confirm || !confirm.checked) {
      showToast('Bitte die Aktion zuerst bestätigen.', 'warning');
      if (confirm) confirm.focus();
      return;
    }
    const kind = $('#qa-kind');
    closeDialog();
    showToast(`„${kind ? kind.value : 'Schnellaktion'}“ ausgeführt (Testdaten).`, 'success', { title: 'Schnellaktion' });
  }

  // --- Ereignisse -----------------------------------------------------------

  function handleContentClick(event) {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    switch (action) {
      case 'nav': setView(el.dataset.view); break;
      case 'accent': applyAccent(el.dataset.accent); break;
      case 'theme-toggle': applyTheme(state.theme === 'dark' ? 'light' : 'dark'); break;
      case 'toggle-animations': setAnimations(!state.animations); break;
      case 'toggle-error': toggleErrorState(); break;
      case 'quick-action': openQuickAction(); break;
      case 'log-event': showToast('Ereignis im synthetischen Protokoll vermerkt (Testdaten).', 'info', { title: 'Ereignis protokolliert' }); break;
      case 'goto-modules': setView('modules'); break;
      case 'toggle-module': toggleModule(el.dataset.id); break;
      case 'open-module': openModuleDialog(el.dataset.id); break;
      case 'clear-modules-search': {
        state.moduleQuery = '';
        const input = $('#modules-search');
        if (input) { input.value = ''; input.focus(); }
        updateModulesList();
        break;
      }
      case 'reset-module-filter': {
        state.moduleQuery = ''; state.moduleCategory = 'Alle'; state.moduleStatus = 'all';
        renderView();
        if (state.modulesLoad.status === 'idle' || state.modulesLoad.status === 'loading' || state.modulesLoad.status === 'error') ensureModulesLoaded(true);
        break;
      }
      case 'retry-modules': retryModules(); break;
      case 'toggle-booster': toggleBooster(el.dataset.id); break;
      case 'edit-booster': openBoosterDialog(el.dataset.id); break;
      case 'toggle-booster-only': {
        state.boosterOnlyActive = !state.boosterOnlyActive;
        el.setAttribute('aria-checked', state.boosterOnlyActive ? 'true' : 'false');
        updateBoosterTable();
        break;
      }
      case 'branding-banner-anim': {
        state.branding.bannerAnim = !state.branding.bannerAnim;
        el.setAttribute('aria-checked', state.branding.bannerAnim ? 'true' : 'false');
        const banner = $('#preview-banner'); if (banner) banner.classList.toggle('is-animated', state.branding.bannerAnim);
        break;
      }
      case 'branding-auto-accent': {
        state.branding.autoAccent = !state.branding.autoAccent;
        el.setAttribute('aria-checked', state.branding.autoAccent ? 'true' : 'false');
        break;
      }
      case 'branding-save': showToast(`Bot-Profil „${state.branding.name || '—'}“ mit Akzent „${state.accent}“ gespeichert (Testdaten).`, 'success', { title: 'Bot-Profil gespeichert' }); break;
      case 'branding-reset': resetBranding(); break;
      case 'member-clear-selection': state.memberSelected.clear(); renderMembersRows(); break;
      case 'member-bulk': openBulkDialog(); break;
      case 'member-profile': openMemberProfile(el.dataset.key); break;
      default: break;
    }
  }

  function handleContentChange(event) {
    const t = event.target;
    if (t.id === 'modules-category') { state.moduleCategory = t.value; updateModulesList(); return; }
    if (t.id === 'modules-status') { state.moduleStatus = t.value; updateModulesList(); return; }
    if (t.id === 'boosters-kind') { state.boosterKind = t.value; updateBoosterTable(); return; }
    if (t.id === 'members-role') { state.memberRole = t.value; renderMembersRows(); return; }
    if (t.id === 'members-status') { state.memberStatus = t.value; renderMembersRows(); return; }
    if (t.id === 'members-sort') { state.memberSort = t.value; renderMembersRows(); return; }
    if (t.id === 'members-select-all') {
      const rows = filteredMembers();
      if (t.checked) rows.forEach((r) => state.memberSelected.add(r._key)); else rows.forEach((r) => state.memberSelected.delete(r._key));
      renderMembersRows();
      return;
    }
    if (t.dataset.action === 'member-select') { setMemberSelected(t.dataset.key, t.checked); return; }
    if (t.dataset.action === 'branding-accent') { applyAccent(t.value); return; }
    if (t.dataset.bind) { applyBrandingField(t); }
  }

  function handleContentInput(event) {
    const t = event.target;
    if (t.id === 'modules-search') {
      state.moduleQuery = t.value;
      updateModulesList();
      return;
    }
    if (t.id === 'boosters-search') { state.boosterQuery = t.value; updateBoosterTable(); return; }
    if (t.id === 'members-search') { state.memberQuery = t.value; renderMembersRows(); return; }
    if (t.dataset.bind) applyBrandingField(t);
  }

  function handleModalClick(event) {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'dialog-backdrop') {
      if (event.target === el) closeDialog();
      return;
    }
    if (action === 'dialog-close') { closeDialog(); return; }
    if (action === 'toggle-dialog-switch') {
      const on = el.getAttribute('aria-checked') === 'true';
      el.setAttribute('aria-checked', on ? 'false' : 'true');
      return;
    }
    if (action === 'module-save') { saveModule(el.dataset.id); return; }
    if (action === 'booster-save') { saveBooster(el.dataset.id); return; }
    if (action === 'qa-confirm') { confirmQuickAction(); return; }
    if (action === 'bulk-confirm') { confirmBulk(); return; }
    if (action === 'member-profile-save') { saveMemberProfile(el.dataset.key); return; }
  }

  function toggleErrorState() {
    state.errorState = !state.errorState;
    const sw = $('#error-switch');
    if (sw) sw.setAttribute('aria-checked', state.errorState ? 'true' : 'false');
    if (state.view === 'modules') {
      const ml = state.modulesLoad;
      if (state.errorState) {
        clearTimeout(ml.timer);
        ml.status = 'error';
        ml.error = 'Der Modulkatalog konnte nicht geladen werden (Fehlersimulation aktiv).';
        updateModulesBody();
      } else if (ml.status === 'error') {
        ensureModulesLoaded(true);
      }
    }
    showToast(state.errorState ? 'Fehlersimulation aktiviert: Der Modulkatalog zeigt einen Fehlerzustand.' : 'Fehlersimulation deaktiviert.', state.errorState ? 'warning' : 'info', { timeout: 2400 });
  }

  function retryModules() {
    const ml = state.modulesLoad;
    if (state.errorState) {
      clearTimeout(ml.timer);
      ml.status = 'loading';
      ml.error = '';
      updateModulesBody();
      ml.timer = setTimeout(() => {
        ml.status = 'error';
        ml.error = 'Der Modulkatalog konnte nicht geladen werden (Fehlersimulation weiterhin aktiv).';
        if (state.view === 'modules') updateModulesBody();
        showToast('Fehlersimulation ist noch aktiv. Schalter „Fehler simulieren“ ausschalten, um neu zu laden.', 'warning');
      }, 460);
      return;
    }
    ensureModulesLoaded(true);
  }

  function resetBranding() {
    const p = state.data.botProfile;
    state.branding = {
      name: p.name,
      presence: p.presence,
      activity: p.activity,
      description: p.description,
      tags: new Set(p.tags),
      bannerAnim: true,
      autoAccent: true,
    };
    applyAccent(p.accent || 'aurora');
    renderView();
    showToast('Bot-Profil auf die synthetischen Ausgangsdaten zurückgesetzt.', 'info');
  }

  // --- Interne Benchmark-Suite ---------------------------------------------

  async function runBench() {
    const errors = [];
    const onError = (event) => errors.push(String(event.message || event.reason || 'unknown error'));
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onError);
    const samples = { module: [], theme: [], accent: [], search: [], dialog: [], toast: [], table: [] };
    const result = {
      prototype: 'electron',
      version: state.meta.appVersion,
      electron: state.meta.electron,
      chrome: state.meta.chrome,
      release: Boolean(state.meta.packaged),
      windowSize: state.flags.windowSize,
      scale: state.flags.scale,
      moduleSwitchMs: null,
      themeSwitchMs: null,
      accentSwitchMs: null,
      searchMs: null,
      dialogOpenMs: null,
      toastMs: null,
      tableRenderMs: null,
      animation: null,
      soak: null,
      errors,
    };

    async function measure(list, action) {
      const t0 = performance.now();
      action();
      await nextFrame();
      const dt = performance.now() - t0;
      list.push(dt);
      return dt;
    }

    try {
      if (state.errorState) {
        state.errorState = false;
        const sw = $('#error-switch'); if (sw) sw.setAttribute('aria-checked', 'false');
      }
      if (state.modulesLoad.status !== 'ready') {
        ensureModulesLoaded(true);
        await waitModulesReady();
      }
      setAnimations(true);
      applyTheme('dark');
      applyAccent('aurora');

      // 1) Modulwechsel (100)
      const views = ['dashboard', 'modules', 'boosters', 'branding', 'members'];
      setView('dashboard');
      await nextFrame();
      for (let i = 0; i < 100; i++) {
        const next = views[(i + 1) % views.length];
        await measure(samples.module, () => setView(next));
      }

      // 2) Theme-Wechsel (50)
      setView('dashboard');
      await nextFrame();
      for (let i = 0; i < 50; i++) {
        await measure(samples.theme, () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
      }
      applyTheme('dark');

      // 3) Akzentwechsel (25)
      const accents = state.data.accents.map((a) => a.id);
      for (let i = 0; i < 25; i++) {
        const next = accents[(i + 1) % accents.length];
        await measure(samples.accent, () => applyAccent(next));
      }
      applyAccent('aurora');

      // 4) Suche (25) – Module
      setView('modules');
      await nextFrame();
      const searchInput = $('#modules-search');
      for (let i = 0; i < 25; i++) {
        await measure(samples.search, () => {
          state.moduleQuery = 'verify';
          if (searchInput) searchInput.value = 'verify';
          updateModulesList();
        });
        state.moduleQuery = '';
        if (searchInput) searchInput.value = '';
        updateModulesList();
      }

      // 5) Dialog öffnen/schließen (50)
      for (let i = 0; i < 50; i++) {
        await measure(samples.dialog, () => openModuleDialog('accountGuard'));
        closeDialog(true);
        await nextFrame();
      }

      // 6) Toast (25)
      for (let i = 0; i < 25; i++) {
        let toastEl = null;
        await measure(samples.toast, () => { toastEl = showToast('Synthetische Prüfung abgeschlossen (Benchmark).', 'success', { title: 'Benchmark', timeout: 120 }); });
        if (toastEl) toastEl.remove();
      }

      // 7) Tabellen-Render (10) – 500 Zeilen
      setView('members');
      await nextFrame();
      for (let i = 0; i < 10; i++) {
        await measure(samples.table, () => {
          const tbody = $('#members-rows');
          if (tbody) tbody.innerHTML = memberRowsHtml(filteredMembers());
        });
      }

      // 8) Animation 5 s – Sternenhimmel
      setView('dashboard');
      await nextFrame();
      const frameTimes = [];
      const animStart = performance.now();
      let lastTs = 0;
      await new Promise((resolve) => {
        const loop = (ts) => {
          if (lastTs) frameTimes.push(ts - lastTs);
          lastTs = ts;
          if (performance.now() - animStart < 5000) requestAnimationFrame(loop);
          else resolve();
        };
        requestAnimationFrame(loop);
      });
      const animDuration = performance.now() - animStart;
      const sortedFrames = frameTimes.slice().sort((a, b) => a - b);
      const p95Frame = sortedFrames.length ? sortedFrames[Math.min(sortedFrames.length - 1, Math.ceil(0.95 * sortedFrames.length) - 1)] : 0;
      result.animation = {
        fpsAvg: Math.round(((frameTimes.length / animDuration) * 1000) * 10) / 10,
        frameMsP95: Math.round(p95Frame * 100) / 100,
        samples: frameTimes.length,
      };

      // 9) Soak: 200 Modulwechsel, 100 Theme-Wechsel, 100 Dialoge
      const soakErrorsBefore = errors.length;
      let soakModule = 0;
      let soakTheme = 0;
      let soakDialogs = 0;
      try {
        for (let i = 0; i < 200; i++) { setView(views[(i + 1) % views.length]); await nextFrame(); soakModule++; }
        for (let i = 0; i < 100; i++) { applyTheme(state.theme === 'dark' ? 'light' : 'dark'); await nextFrame(); soakTheme++; }
        for (let i = 0; i < 100; i++) { openModuleDialog('accountGuard'); await nextFrame(); closeDialog(true); await nextFrame(); soakDialogs++; }
      } catch (err) {
        errors.push(String(err && err.message ? err.message : err));
      }
      closeDialog(true);
      result.soak = { moduleSwitches: soakModule, themeSwitches: soakTheme, dialogs: soakDialogs, errors: errors.length - soakErrorsBefore };

      // Zurück in den Ausgangszustand
      applyTheme('dark');
      applyAccent('aurora');
      setView('dashboard');
      await nextFrame();
    } catch (err) {
      errors.push(String(err && err.message ? err.message : err));
    }

    result.moduleSwitchMs = stats(samples.module);
    result.themeSwitchMs = stats(samples.theme);
    result.accentSwitchMs = stats(samples.accent);
    result.searchMs = stats(samples.search);
    result.dialogOpenMs = stats(samples.dialog);
    result.toastMs = stats(samples.toast);
    result.tableRenderMs = stats(samples.table);
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onError);
    return result;
  }

  // --- Tastatur -------------------------------------------------------------

  function handleGlobalKeydown(event) {
    const ctrl = event.ctrlKey || event.metaKey;
    if (ctrl && !event.shiftKey && !event.altKey && /^[1-5]$/.test(event.key)) {
      event.preventDefault();
      const nav = state.data.navigation[Number(event.key) - 1];
      if (nav) setView(nav.id);
      return;
    }
    if (ctrl && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      const focusSearch = () => {
        const input = $('#modules-search') || $('#boosters-search') || $('#members-search');
        if (input) { input.focus(); input.select(); }
      };
      if (state.view === 'modules' || state.view === 'boosters' || state.view === 'members') {
        focusSearch();
      } else {
        setView('modules');
        setTimeout(focusSearch, 30);
      }
    }
  }

  function bindStaticEvents() {
    $('#win-min').addEventListener('click', () => window.fhcc.minimize());
    $('#win-max').addEventListener('click', () => window.fhcc.toggleMaximize());
    $('#win-close').addEventListener('click', () => window.fhcc.close());
    $('#titlebar').addEventListener('dblclick', (event) => {
      if (event.target.closest('button')) return;
      window.fhcc.toggleMaximize();
    });
    window.fhcc.onMaximized((maximized) => {
      const btn = $('#win-max');
      if (!btn) return;
      btn.setAttribute('aria-label', maximized ? 'Wiederherstellen' : 'Maximieren');
      btn.setAttribute('title', maximized ? 'Wiederherstellen' : 'Maximieren');
      btn.innerHTML = maximized
        ? '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="3.4" width="6.4" height="6.4" rx="1" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M4 3.2V2.2h5.6v5.6H8.6" stroke="currentColor" stroke-width="1.2" fill="none"/></svg>'
        : '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1" stroke="currentColor" stroke-width="1.3" fill="none"/></svg>';
    });
    const appRoot = $('#app');
    appRoot.addEventListener('click', handleContentClick);
    appRoot.addEventListener('change', handleContentChange);
    appRoot.addEventListener('input', handleContentInput);
    $('#modal-root').addEventListener('click', handleModalClick);
    document.addEventListener('keydown', handleGlobalKeydown);
    const navList = $('#nav-list');
    navList.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const items = $$('.nav-item', navList);
      const idx = items.indexOf(document.activeElement);
      if (idx < 0) return;
      event.preventDefault();
      const next = event.key === 'ArrowDown' ? (idx + 1) % items.length : (idx - 1 + items.length) % items.length;
      items[next].focus();
    });
  }

  // --- Start ----------------------------------------------------------------

  async function boot() {
    window.addEventListener('error', (event) => state.benchErrors.push(String(event.message || 'error')));
    window.addEventListener('unhandledrejection', (event) => state.benchErrors.push(String(event.reason || 'rejection')));

    const config = await window.fhcc.getConfig();
    state.data = config.data;
    state.meta = config.meta;
    state.flags = config.flags;
    state.modules = state.data.modules.map((m) => ({ ...m }));
    state.boosterRoles = state.data.boosterRoles.map((r) => ({ ...r }));
    state.theme = config.flags.theme;
    state.accent = config.flags.accent;
    state.animations = Boolean(config.flags.animations);
    state.errorState = Boolean(config.flags.errorState);
    state.view = config.flags.view;
    state.branding = {
      name: state.data.botProfile.name,
      presence: state.data.botProfile.presence,
      activity: state.data.botProfile.activity,
      description: state.data.botProfile.description,
      tags: new Set(state.data.botProfile.tags),
      bannerAnim: true,
      autoAccent: true,
    };

    document.title = `FHCC 5.0 · Electron Prototyp v${config.meta.appVersion}`;
    const sideVersion = $('#side-version'); if (sideVersion) sideVersion.textContent = `v${config.meta.appVersion}`;
    const electronEl = $('#status-electron'); if (electronEl) electronEl.textContent = `Electron ${config.meta.electron} · Chromium ${config.meta.chrome} · Node ${config.meta.node}`;
    const winEl = $('#status-window'); if (winEl) winEl.textContent = `Fenster ${config.flags.windowSize} · ${Math.round(config.flags.scale * 100)} %`;

    bindStaticEvents();
    renderTopControls();
    setAnimations(state.animations);
    applyTheme(state.theme);
    applyAccent(state.accent);
    const meta = VIEW_META[state.view] || VIEW_META.dashboard;
    const titleEl = $('#view-title'); if (titleEl) titleEl.textContent = meta[0];
    const subEl = $('#view-subtitle'); if (subEl) subEl.textContent = meta[1];
    renderNav();
    renderView();
    if (state.view === 'modules') ensureModulesLoaded();

    await nextFrame();
    await nextFrame();
    await window.fhcc.ready();

    if (config.flags.bench) {
      try {
        const result = await runBench();
        await window.fhcc.benchResult(result);
      } catch (err) {
        await window.fhcc.benchResult({
          prototype: 'electron', version: config.meta.appVersion, release: Boolean(config.meta.packaged),
          errors: [String(err && err.message ? err.message : err)], failed: true,
        });
      }
    }
  }

  // Für die interne Prüfung / spätere Skripte (kein Netzwerk, keine Geheimnisse).
  window.FHCC = {
    state,
    setView, setTheme: applyTheme, setAccent: applyAccent, setAnimations,
    showToast, openModuleDialog, closeDialog, openBoosterDialog, openQuickAction,
    filteredModules, filteredMembers, getMemberRows,
  };

  boot().catch((err) => {
    const content = document.getElementById('content');
    if (content) {
      content.innerHTML = `<div class="error-panel" role="alert"><div class="error-icon">!</div><h3 class="error-title">Prototyp konnte nicht gestartet werden</h3><p class="error-text">${esc(err && err.message ? err.message : err)}</p></div>`;
    }
  });
})();
