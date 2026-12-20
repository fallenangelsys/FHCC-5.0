/**
 * P04-04 – Vollständigkeits- und Plausibilitätsprüfung der Kontrastmessungen.
 *
 * Leere, unvollständige, nicht endliche oder mit Auswertungsfehlern behaftete
 * Messmengen werden niemals als PASS gewertet. Die Prüfung erwartet alle
 * Schemes und je Scheme exakt die vorgesehenen Messpositionen je Kontext.
 */
export function validateContrastCompleteness({
  raw,
  expectedSchemes,
  expectedPerScheme,
  requiredStates = ['hover', 'focus', 'active'],
}) {
  const errors = [];
  const measurements = Array.isArray(raw) ? raw : [];
  if (!Array.isArray(raw)) errors.push('Messungen sind keine Liste');
  if (!Array.isArray(expectedSchemes) || expectedSchemes.length === 0) errors.push('Erwartete Schemes fehlen');
  if (measurements.length === 0) errors.push('Leere Messmenge');
  if (!expectedPerScheme || typeof expectedPerScheme !== 'object') errors.push('Erwartete Positionen fehlen');

  let failures = 0;
  const perScheme = {};
  const schemes = [...new Set(measurements.map((m) => m?.scheme))];
  for (const scheme of expectedSchemes || []) {
    if (!schemes.includes(scheme)) errors.push(`Scheme fehlt: ${scheme}`);
  }
  for (const scheme of schemes) {
    if (!(expectedSchemes || []).includes(scheme)) errors.push(`Unerwartetes Scheme: ${String(scheme)}`);
  }

  for (const scheme of expectedSchemes || []) {
    const list = measurements.filter((m) => m?.scheme === scheme);
    perScheme[scheme] = { total: list.length, contexts: {} };
    if (list.length === 0) errors.push(`${scheme}: keine Messungen`);
    for (const [context, expected] of Object.entries(expectedPerScheme || {})) {
      const ctxList = list.filter((m) => m?.context === context);
      perScheme[scheme].contexts[context] = ctxList.length;
      if (ctxList.length !== expected) {
        errors.push(`${scheme}/${context}: ${ctxList.length} Messungen, erwartet ${expected}`);
      }
    }
    const knownContexts = new Set(Object.keys(expectedPerScheme || {}));
    for (const m of list) {
      let failed = false;
      if (!knownContexts.has(m?.context)) errors.push(`${scheme}: unbekannter Kontext ${String(m?.context)}`);
      const finite = typeof m.ratioRaw === 'number' && Number.isFinite(m.ratioRaw)
        && typeof m.ratio === 'number' && Number.isFinite(m.ratio)
        && typeof m.required === 'number' && Number.isFinite(m.required) && m.required > 0;
      if (!finite) {
        errors.push(`${scheme}/${String(m?.context)}/${String(m?.text ?? '').slice(0, 30)}: nicht endliche oder unvollständige Messwerte`);
        failed = true;
      }
      if (!Array.isArray(m.errors)) {
        errors.push(`${scheme}/${String(m?.context)}: errors-Liste fehlt`);
        failed = true;
      } else if (m.errors.length > 0) {
        failed = true;
      }
      if (typeof m.pass !== 'boolean') {
        errors.push(`${scheme}/${String(m?.context)}: pass fehlt`);
        failed = true;
      } else {
        const expectedPass = finite && Array.isArray(m.errors) && m.errors.length === 0 && m.ratioRaw >= m.required;
        if (m.pass !== expectedPass) errors.push(`${scheme}/${String(m?.context)}: pass widerspricht Messwert`);
        if (!expectedPass) failed = true;
      }
      if (failed) failures += 1;
    }
  }

  for (const state of requiredStates) {
    for (const scheme of expectedSchemes || []) {
      const count = measurements.filter((m) => m?.scheme === scheme && m?.context === state).length;
      if (count === 0) errors.push(`${scheme}/${state}: keine Zustandsmessung`);
    }
  }

  return {
    ok: errors.length === 0 && failures === 0,
    errors,
    failures,
    total: measurements.length,
    perScheme,
  };
}
