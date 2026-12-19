import { useEffect, useState } from 'react';
import { MODULE_REGISTRY, type ConfigDocument, type ConfigValues } from '@fhcc5/contracts';
import { cloneConfigValues, validateConfigValues, type ConfigIssue } from '@fhcc5/configuration';
import { formatDateTime } from '@fhcc5/shared';
import { normalizeUnknownError, type StructuredError } from '@fhcc5/diagnostics';
import { useEngine } from '../state/EngineProvider.js';
import { SCHEME_LABELS, useTheme } from '../state/ThemeProvider.js';
import { ErrorNotice, InfoNotice } from '../components/ui.js';

/**
 * F3-AUD-02: Ein Entwurf ist an die Revision gebunden, auf der er beruht
 * (`baseRevision`/`baseValues`). Trifft eine neuere bestätigte Konfiguration
 * ein, werden Felder einzeln abgeglichen:
 *  - vom Nutzer unveränderte Felder übernehmen den neuen bestätigten Wert,
 *  - vom Nutzer geänderte Felder bleiben erhalten, solange der Server sie
 *    nicht ebenfalls geändert hat,
 *  - haben beide Seiten dasselbe Feld geändert, wird ein Konflikt markiert und
 *    das Speichern ausdrücklich gesperrt (kein stilles Überschreiben).
 * Die Darstellung (Design/Animation) wird immer aus der zentralen Konfiguration
 * gespiegelt und nie aus einem veralteten Entwurf gespeichert.
 */
interface DraftState {
  baseRevision: number;
  baseValues: ConfigValues;
  values: ConfigValues;
  conflict: boolean;
}

function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

function sameValues(a: ConfigValues, b: ConfigValues): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function rebaseDraft(
  draft: DraftState,
  confirmed: ConfigDocument,
): DraftState {
  // F3-NK-01: Nicht nur die Revisionsnummer vergleichen. Nach Engine-Neustart,
  // Wiederherstellung oder Neuerzeugung kann dieselbe Revision einen anderen
  // bestätigten Inhalt tragen; dieser muss wie eine neue Bestätigung abgeglichen werden.
  if (confirmed.revision === draft.baseRevision && sameValues(draft.baseValues, confirmed.values)) return draft;
  const oldBase = draft.baseValues;
  const server = confirmed.values;
  const next = cloneConfigValues(draft.values);
  // Darstellung wird immer aus dem bestätigten Stand gespiegelt.
  next.appearance = { ...server.appearance };
  let conflict = draft.conflict;

  const userLang = draft.values.general.language !== oldBase.general.language;
  const serverLang = server.general.language !== oldBase.general.language;
  if (!userLang) {
    next.general.language = server.general.language;
  } else if (serverLang) {
    conflict = true;
  }

  const userTray = draft.values.general.minimizeToTray !== oldBase.general.minimizeToTray;
  const serverTray = server.general.minimizeToTray !== oldBase.general.minimizeToTray;
  if (!userTray) {
    next.general.minimizeToTray = server.general.minimizeToTray;
  } else if (serverTray) {
    conflict = true;
  }

  const userModules = !sameIds(draft.values.modules.enabledIds, oldBase.modules.enabledIds);
  const serverModules = !sameIds(server.modules.enabledIds, oldBase.modules.enabledIds);
  if (!userModules) {
    next.modules = { enabledIds: [...server.modules.enabledIds] };
  } else if (serverModules) {
    conflict = true;
  }

  return {
    baseRevision: confirmed.revision,
    baseValues: cloneConfigValues(server),
    values: next,
    conflict,
  };
}

export function SettingsPage() {
  const { reachable } = useEngine();
  const theme = useTheme();
  const {
    configDoc: confirmed,
    configStatus,
    configError,
    saving,
    saveValues,
    reloadConfig,
    scheme,
    motionPreference,
    reducedMotion,
  } = theme;

  const [draft, setDraft] = useState<DraftState | null>(null);
  const [saveError, setSaveError] = useState<StructuredError | null>(null);
  const [issues, setIssues] = useState<ConfigIssue[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  // Bestätigte Backend-Konfiguration feldbezogen in den Entwurf übernehmen.
  useEffect(() => {
    if (!confirmed) return;
    setDraft((prev) => {
      if (!prev) {
        return {
          baseRevision: confirmed.revision,
          baseValues: cloneConfigValues(confirmed.values),
          values: cloneConfigValues(confirmed.values),
          conflict: false,
        };
      }
      return rebaseDraft(prev, confirmed);
    });
  }, [confirmed]);

  const values = draft?.values ?? null;
  const conflict = Boolean(draft?.conflict);
  const staleBase = Boolean(draft && confirmed && (draft.baseRevision !== confirmed.revision || !sameValues(draft.baseValues, confirmed.values)));
  const dirty = Boolean(values && confirmed && !sameValues(values, confirmed.values));

  function updateDraft(next: ConfigValues) {
    setDraft((prev) => (prev ? { ...prev, values: next } : prev));
    setSuccess(null);
    setSaveError(null);
    setIssues([]);
  }

  async function save() {
    // F3-NK-02: Speichern ist nur bei bestätigtem, erreichbarem Stand erlaubt.
    if (!draft || !values || !confirmed || saving || !reachable || configStatus !== 'ready') return;
    if (draft.conflict || draft.baseRevision !== confirmed.revision || !sameValues(draft.baseValues, confirmed.values)) return;
    setSaveError(null);
    setSuccess(null);
    setIssues([]);
    const validation = validateConfigValues(values);
    if (!validation.ok) {
      setIssues(validation.issues);
      return;
    }
    try {
      const saved = await saveValues(validation.value, draft.baseRevision);
      // Erfolg wird erst nach bestätigter Antwort der Engine angezeigt.
      setDraft({
        baseRevision: saved.revision,
        baseValues: cloneConfigValues(saved.values),
        values: cloneConfigValues(saved.values),
        conflict: false,
      });
      setSuccess(`Konfiguration bestätigt gespeichert (Revision ${saved.revision}).`);
    } catch (e) {
      setSaveError(normalizeUnknownError(e));
      setSuccess(null);
    }
  }

  function discardDraft() {
    if (!confirmed) return;
    setDraft({
      baseRevision: confirmed.revision,
      baseValues: cloneConfigValues(confirmed.values),
      values: cloneConfigValues(confirmed.values),
      conflict: false,
    });
    setSaveError(null);
    setIssues([]);
    setSuccess(null);
  }

  function reloadConfirmed() {
    setDraft(null);
    setSaveError(null);
    setIssues([]);
    setSuccess(null);
    reloadConfig();
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Versionierte Konfiguration (Schema v2)</p>
          <h1>Einstellungen der Test-Engine</h1>
          <p className="lead">Gespeicherter Stand und Entwurf sind getrennt. Eine Speicherung wird nur nach bestätigter Antwort der Engine als erfolgreich angezeigt. Die Werte gelten ausschließlich für die synthetische Test-Engine.</p>
        </div>
      </header>

      {!reachable ? (
        <InfoNotice tone="neutral">Die Test-Engine ist nicht erreichbar. Gespeicherte Konfiguration und Entwurf können derzeit nicht geladen oder gespeichert werden.</InfoNotice>
      ) : configStatus === 'loading' ? (
        <p role="status">Konfiguration wird geladen …</p>
      ) : configStatus === 'error' ? (
        <ErrorNotice error={configError} onRetry={reloadConfirmed} />
      ) : null}

      {saveError ? (
        <div className="stack">
          <ErrorNotice error={saveError} />
          {saveError.code === 'CONFIG_CONFLICT' ? (
            <button type="button" onClick={reloadConfirmed}>Aktuellen Stand neu laden (Entwurf verwerfen)</button>
          ) : null}
          {saveError.code === 'CONFIG_CORRUPT' ? (
            <InfoNotice tone="warn">Die beschädigte Datei wurde nicht überschrieben. Der gespeicherte Stand muss außerhalb der Oberfläche geprüft oder aus der Sicherung wiederhergestellt werden.</InfoNotice>
          ) : null}
        </div>
      ) : null}
      {conflict ? (
        <div className="notice notice-error" role="alert">
          <strong>Änderungskonflikt im Entwurf:</strong> Die gespeicherte Konfiguration wurde inzwischen in denselben Feldern geändert. Der Entwurf wurde nicht automatisch zusammengeführt; Speichern ist gesperrt. Bitte den Entwurf verwerfen oder den aktuellen Stand neu laden.
        </div>
      ) : null}
      {success ? <p role="status" className="success-text">{success}</p> : null}
      {issues.length > 0 ? (
        <div className="notice notice-error" role="alert">
          <strong>Die Eingaben sind ungültig:</strong>
          <ul>{issues.map((issue) => <li key={`${issue.path}-${issue.message}`}>{issue.path}: {issue.message}</li>)}</ul>
        </div>
      ) : null}

      {confirmed && draft && values && reachable && configStatus !== 'error' ? (
        <>
          <section className="panel" aria-labelledby="saved-state-title">
            <h2 id="saved-state-title">Gespeicherter Stand</h2>
            <dl className="kv">
              <dt>Schema-Version</dt><dd>{confirmed.schemaVersion}</dd>
              <dt>Revision</dt><dd>{confirmed.revision}</dd>
              <dt>Zuletzt gespeichert</dt><dd>{formatDateTime(confirmed.updatedAt)}</dd>
              <dt>Design</dt><dd>{SCHEME_LABELS[scheme]}</dd>
              <dt>Animation</dt><dd>{motionPreference ? 'an' : 'aus'}{reducedMotion ? ' (Systemeinstellung: reduzierte Bewegung aktiv)' : ''}</dd>
              <dt>Status</dt><dd>{conflict ? 'Konflikt – Speichern gesperrt' : staleBase ? 'Entwurfsbasis veraltet – Speichern gesperrt' : configStatus === 'loading' ? 'Neuvalidierung läuft – Speichern gesperrt' : dirty ? 'Ungespeicherte Änderungen im Entwurf' : 'Entwurf entspricht dem gespeicherten Stand'}</dd>
            </dl>
            <p className="hint">Design und Animation werden über die Kopfleiste geändert und dauerhaft in dieser zentralen Konfiguration gespeichert (Schema v2). Dieser Entwurf ändert Sprache, Tray-Verhalten und Modul-Metadaten und ist an Revision {draft.baseRevision} gebunden.</p>
          </section>

          <form
            className="panel form"
            onSubmit={(e) => { e.preventDefault(); void save(); }}
            aria-label="Konfigurationsentwurf"
          >
            <h2>Entwurf bearbeiten</h2>
            <label htmlFor="cfg-language">Sprache der Oberfläche (Metadaten)</label>
            <select
              id="cfg-language"
              value={values.general.language}
              disabled={saving}
              onChange={(e) => updateDraft({ ...values, general: { ...values.general, language: e.target.value === 'en' ? 'en' : 'de' } })}
            >
              <option value="de">Deutsch</option>
              <option value="en">Englisch</option>
            </select>

            <label className="check-row" htmlFor="cfg-tray">
              <input
                id="cfg-tray"
                type="checkbox"
                checked={values.general.minimizeToTray}
                disabled={saving}
                onChange={(e) => updateDraft({ ...values, general: { ...values.general, minimizeToTray: e.target.checked } })}
              />
              Fenster schließen blendet in den System-Tray aus (Engine läuft weiter)
            </label>

            <p className="hint">Automatischer Engine-Start mit der Oberfläche: nicht unterstützt (in Phase 03 fest deaktiviert).</p>

            <fieldset>
              <legend>Aktivierte Module (Entwurf, nur Metadaten)</legend>
              <div className="module-checks">
                {MODULE_REGISTRY.map((m) => {
                  const checked = values.modules.enabledIds.includes(m.id);
                  return (
                    <label key={m.id} className="check-row">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={saving}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...values.modules.enabledIds, m.id]
                            : values.modules.enabledIds.filter((id) => id !== m.id);
                          updateDraft({ ...values, modules: { enabledIds: next } });
                        }}
                      />
                      {m.displayName} <span className="mono">({m.id})</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="button-row">
              <button type="submit" disabled={saving || !dirty || conflict || staleBase || !reachable || configStatus !== 'ready'}>{saving ? 'Speichern läuft …' : 'Konfiguration speichern'}</button>
              <button type="button" disabled={saving || !dirty} onClick={discardDraft}>Entwurf verwerfen</button>
              <button type="button" disabled={saving} onClick={reloadConfirmed}>Neu laden</button>
            </div>
          </form>
        </>
      ) : null}
    </div>
  );
}
