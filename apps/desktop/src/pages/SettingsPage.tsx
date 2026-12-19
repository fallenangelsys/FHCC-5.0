import { useEffect, useState } from 'react';
import { MODULE_REGISTRY, type ConfigDocument, type ConfigValues } from '@fhcc5/contracts';
import { cloneConfigValues, validateConfigValues, type ConfigIssue } from '@fhcc5/configuration';
import { formatDateTime } from '@fhcc5/shared';
import { normalizeUnknownError, type StructuredError } from '@fhcc5/diagnostics';
import { useEngine } from '../state/EngineProvider.js';
import { useApi } from '../state/context.js';
import { useResource } from '../state/useResource.js';
import { ErrorNotice, InfoNotice } from '../components/ui.js';

export function SettingsPage() {
  const api = useApi();
  const { reachable, instanceEpoch } = useEngine();
  const { resource, reload } = useResource(() => api.getConfig(), [api, reachable, instanceEpoch], reachable);

  const [confirmed, setConfirmed] = useState<ConfigDocument | null>(null);
  const [draft, setDraft] = useState<ConfigValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<StructuredError | null>(null);
  const [issues, setIssues] = useState<ConfigIssue[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  // Bestätigte Backend-Konfiguration übernehmen; ein vorhandener Entwurf wird nicht überschrieben.
  useEffect(() => {
    if (resource.state === 'ready') {
      setConfirmed(resource.data);
      setDraft((prev) => prev ?? cloneConfigValues(resource.data.values));
    }
  }, [resource]);

  const dirty = Boolean(draft && confirmed && JSON.stringify(draft) !== JSON.stringify(confirmed.values));

  function updateDraft(next: ConfigValues) {
    setDraft(next);
    setSuccess(null);
    setSaveError(null);
    setIssues([]);
  }

  async function save() {
    if (!draft || !confirmed || saving) return;
    setSaveError(null);
    setSuccess(null);
    setIssues([]);
    const validation = validateConfigValues(draft);
    if (!validation.ok) {
      setIssues(validation.issues);
      return;
    }
    setSaving(true);
    try {
      const saved = await api.saveConfig({ expectedRevision: confirmed.revision, values: validation.value });
      // Erfolg wird erst nach bestätigter Antwort der Engine angezeigt.
      setConfirmed(saved);
      setDraft(cloneConfigValues(saved.values));
      setSuccess(`Konfiguration bestätigt gespeichert (Revision ${saved.revision}).`);
    } catch (e) {
      setSaveError(normalizeUnknownError(e));
      setSuccess(null);
    } finally {
      setSaving(false);
    }
  }

  function discardDraft() {
    if (!confirmed) return;
    setDraft(cloneConfigValues(confirmed.values));
    setSaveError(null);
    setIssues([]);
    setSuccess(null);
  }

  function reloadConfirmed() {
    setDraft(null);
    setConfirmed(null);
    setSaveError(null);
    setIssues([]);
    setSuccess(null);
    reload();
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Versionierte Konfiguration (Schema v1)</p>
          <h1>Einstellungen der Test-Engine</h1>
          <p className="lead">Gespeicherter Stand und Entwurf sind getrennt. Eine Speicherung wird nur nach bestätigter Antwort der Engine als erfolgreich angezeigt. Die Werte gelten ausschließlich für die synthetische Test-Engine.</p>
        </div>
      </header>

      {!reachable ? (
        <InfoNotice tone="neutral">Die Test-Engine ist nicht erreichbar. Gespeicherte Konfiguration und Entwurf können derzeit nicht geladen oder gespeichert werden.</InfoNotice>
      ) : resource.state === 'loading' ? (
        <p role="status">Konfiguration wird geladen …</p>
      ) : resource.state === 'error' ? (
        <ErrorNotice error={resource.error} onRetry={reloadConfirmed} />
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
      {success ? <p role="status" className="success-text">{success}</p> : null}
      {issues.length > 0 ? (
        <div className="notice notice-error" role="alert">
          <strong>Die Eingaben sind ungültig:</strong>
          <ul>{issues.map((issue) => <li key={`${issue.path}-${issue.message}`}>{issue.path}: {issue.message}</li>)}</ul>
        </div>
      ) : null}

      {confirmed && draft && reachable ? (
        <>
          <section className="panel" aria-labelledby="saved-state-title">
            <h2 id="saved-state-title">Gespeicherter Stand</h2>
            <dl className="kv">
              <dt>Schema-Version</dt><dd>{confirmed.schemaVersion}</dd>
              <dt>Revision</dt><dd>{confirmed.revision}</dd>
              <dt>Zuletzt gespeichert</dt><dd>{formatDateTime(confirmed.updatedAt)}</dd>
              <dt>Status</dt><dd>{dirty ? 'Ungespeicherte Änderungen im Entwurf' : 'Entwurf entspricht dem gespeicherten Stand'}</dd>
            </dl>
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
              value={draft.general.language}
              disabled={saving}
              onChange={(e) => updateDraft({ ...draft, general: { ...draft.general, language: e.target.value === 'en' ? 'en' : 'de' } })}
            >
              <option value="de">Deutsch</option>
              <option value="en">Englisch</option>
            </select>

            <label className="check-row" htmlFor="cfg-tray">
              <input
                id="cfg-tray"
                type="checkbox"
                checked={draft.general.minimizeToTray}
                disabled={saving}
                onChange={(e) => updateDraft({ ...draft, general: { ...draft.general, minimizeToTray: e.target.checked } })}
              />
              Fenster schließen blendet in den System-Tray aus (Engine läuft weiter)
            </label>

            <p className="hint">Automatischer Engine-Start mit der Oberfläche: nicht unterstützt (in Phase 03 fest deaktiviert).</p>

            <fieldset>
              <legend>Aktivierte Module (Entwurf, nur Metadaten)</legend>
              <div className="module-checks">
                {MODULE_REGISTRY.map((m) => {
                  const checked = draft.modules.enabledIds.includes(m.id);
                  return (
                    <label key={m.id} className="check-row">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={saving}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...draft.modules.enabledIds, m.id]
                            : draft.modules.enabledIds.filter((id) => id !== m.id);
                          updateDraft({ ...draft, modules: { enabledIds: next } });
                        }}
                      />
                      {m.displayName} <span className="mono">({m.id})</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="button-row">
              <button type="submit" disabled={saving || !dirty}>{saving ? 'Speichern läuft …' : 'Konfiguration speichern'}</button>
              <button type="button" disabled={saving || !dirty} onClick={discardDraft}>Entwurf verwerfen</button>
              <button type="button" disabled={saving} onClick={reloadConfirmed}>Neu laden</button>
            </div>
          </form>
        </>
      ) : null}
    </div>
  );
}
