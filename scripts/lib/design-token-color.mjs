/**
 * P04-02 – Farbnormalisierung für die Token-Prüfung (F2-AUD-01).
 *
 * Unterstützt transparent, #rgb/#rgba/#rrggbb/#rrggbbaa sowie rgb()/rgba()
 * mit Komma- oder Leerzeichen-/Schrägstrich-Syntax. Prozentuale Alpha-Werte
 * werden korrekt in 0..1 umgerechnet (58% -> 0.58). NaN, nicht parsebare
 * Werte und Werte außerhalb des gültigen Bereichs liefern ausdrücklich
 * { ok: false, error } und werden von der Prüfung als Fehler gewertet.
 *
 * Die Funktionen sind absichtlich eigenständig (keine äußeren Referenzen) und
 * werden im Browser-Prüfskript über Function.prototype.toString eingebettet.
 */
function parseCssColor(value) {
  if (typeof value !== 'string') return { ok: false, error: 'not-a-string' };
  var text = value.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!text) return { ok: false, error: 'empty' };
  if (text === 'transparent') return { ok: true, r: 0, g: 0, b: 0, a: 0, normalized: 'transparent', error: null };
  if (text.charAt(0) === '#') {
    var h = text.slice(1);
    if (!/^[0-9a-f]+$/.test(h) || [3, 4, 6, 8].indexOf(h.length) < 0) return { ok: false, error: 'invalid-hex' };
    if (h.length === 3 || h.length === 4) {
      h = h.split('').map(function (c) { return c + c; }).join('');
    }
    var hr = parseInt(h.slice(0, 2), 16);
    var hg = parseInt(h.slice(2, 4), 16);
    var hb = parseInt(h.slice(4, 6), 16);
    var ha = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    var hra = Math.round(ha * 1000) / 1000;
    return { ok: true, r: hr, g: hg, b: hb, a: ha, normalized: 'rgba(' + hr + ',' + hg + ',' + hb + ',' + hra + ')', error: null };
  }
  var match = text.match(/^rgba?\(([^)]+)\)$/);
  if (!match) return { ok: false, error: 'unsupported-format' };
  var body = match[1].trim();
  var channelTexts;
  var alphaText = null;
  if (body.indexOf(',') >= 0) {
    if (body.indexOf('/') >= 0) return { ok: false, error: 'mixed-syntax' };
    var commaParts = body.split(',').map(function (p) { return p.trim(); });
    if (commaParts.length !== 3 && commaParts.length !== 4) return { ok: false, error: 'invalid-component-count' };
    channelTexts = commaParts.slice(0, 3);
    if (commaParts.length === 4) alphaText = commaParts[3];
  } else {
    var slashParts = body.split('/');
    if (slashParts.length > 2) return { ok: false, error: 'invalid-alpha' };
    channelTexts = slashParts[0].trim().split(' ').filter(function (p) { return p.length > 0; });
    if (channelTexts.length !== 3) return { ok: false, error: 'invalid-component-count' };
    if (slashParts.length === 2) {
      alphaText = slashParts[1].trim();
      if (!alphaText) return { ok: false, error: 'invalid-alpha' };
    }
  }
  var channels = [];
  for (var i = 0; i < 3; i++) {
    var part = channelTexts[i];
    if (!/^-?\d+(?:\.\d+)?$/.test(part)) return { ok: false, error: 'invalid-channel' };
    var n = Number(part);
    if (!Number.isFinite(n) || n < 0 || n > 255) return { ok: false, error: 'channel-out-of-range' };
    channels.push(n);
  }
  var alpha = 1;
  if (alphaText !== null) {
    if (alphaText.charAt(alphaText.length - 1) === '%') {
      var pct = alphaText.slice(0, -1);
      if (!/^\d+(?:\.\d+)?$/.test(pct)) return { ok: false, error: 'invalid-alpha' };
      var pv = Number(pct);
      if (!Number.isFinite(pv) || Number.isNaN(pv) || pv < 0 || pv > 100) return { ok: false, error: 'alpha-out-of-range' };
      alpha = pv / 100;
    } else {
      if (!/^-?\d+(?:\.\d+)?$/.test(alphaText)) return { ok: false, error: 'invalid-alpha' };
      var av = Number(alphaText);
      if (!Number.isFinite(av) || Number.isNaN(av) || av < 0 || av > 1) return { ok: false, error: 'alpha-out-of-range' };
      alpha = av;
    }
  }
  var roundedAlpha = Math.round(alpha * 1000) / 1000;
  return {
    ok: true,
    r: channels[0],
    g: channels[1],
    b: channels[2],
    a: alpha,
    normalized: 'rgba(' + channels[0] + ',' + channels[1] + ',' + channels[2] + ',' + roundedAlpha + ')',
    error: null,
  };
}

function normalizeCssColor(value) {
  var parsed = parseCssColor(value);
  if (!parsed.ok) return { ok: false, normalized: null, error: parsed.error };
  return { ok: true, normalized: parsed.normalized, error: null };
}

export { parseCssColor, normalizeCssColor };
