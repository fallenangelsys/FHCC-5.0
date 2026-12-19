import { Link, useParams } from 'react-router-dom';
import { MODULE_REGISTRY, getModuleDescriptor, type ModuleRuntime } from '@fhcc5/contracts';
import { useEngine } from '../state/EngineProvider.js';
import { useApi } from '../state/context.js';
import { useResource } from '../state/useResource.js';
import { ErrorNotice, InfoNotice, StatusPill, UnknownValue } from '../components/ui.js';

function serviceLabel(state: ModuleRuntime['serviceState']): string {
  switch (state) {
    case 'not_implemented': return 'Nicht implementiert (Phase 03)';
    case 'running': return 'Läuft';
    case 'stopped': return 'Gestoppt';
    case 'error': return 'Fehler';
    default: return 'Unbekannt';
  }
}

function availabilityLabel(state: ModuleRuntime['availabilityState']): string {
  switch (state) {
    case 'available': return 'Verfügbar';
    case 'unavailable': return 'Nicht verfügbar';
    case 'not_supported': return 'Nicht unterstützt';
    default: return 'Unbekannt';
  }
}

function activationLabel(state: ModuleRuntime['activationState']): string {
  switch (state) {
    case 'enabled': return 'Aktiviert';
    case 'disabled': return 'Deaktiviert';
    default: return 'Unbekannt';
  }
}

function runtimeMap(modules: ModuleRuntime[] | null): Map<string, ModuleRuntime> {
  return new Map((modules ?? []).map((m) => [m.moduleId, m]));
}

export function ModulesPage() {
  const api = useApi();
  const { reachable, instanceEpoch } = useEngine();
  const { resource, reload } = useResource(() => api.getModules(), [api, reachable, instanceEpoch], reachable);
  const runtimes = runtimeMap(resource.state === 'ready' ? resource.data.modules : null);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Zentrale Modulregistrierung</p>
          <h1>Module ({MODULE_REGISTRY.length})</h1>
          <p className="lead">33 fachliche Module aus der Funktionsmatrix. In Phase 03 sind die Module ausschließlich registriert und nicht implementiert. Laufzeitzustände meldet die Engine; fehlende Werte bleiben „Unbekannt“.</p>
        </div>
        {reachable ? <button type="button" onClick={reload}>Laufzeitzustände aktualisieren</button> : null}
      </header>

      {!reachable ? (
        <InfoNotice tone="neutral">
          Die Engine ist nicht erreichbar. Die Modulregistrierung ist lokal sichtbar; Laufzeitzustände sind unbekannt und werden nicht als „aktiv“ oder „0“ dargestellt.
        </InfoNotice>
      ) : resource.state === 'loading' ? (
        <p role="status">Laufzeitzustände werden geladen …</p>
      ) : resource.state === 'error' ? (
        <ErrorNotice error={resource.error} onRetry={reload} />
      ) : resource.state === 'ready' ? (
        <p className="hint">{resource.data.note}</p>
      ) : null}

      <div className="table-wrap">
        <table>
          <caption>Registrierte fachliche Module und Laufzeitzustände</caption>
          <thead>
            <tr>
              <th scope="col">Modul</th>
              <th scope="col">ID</th>
              <th scope="col">Klasse</th>
              <th scope="col">Kategorie</th>
              <th scope="col">Dienstzustand</th>
              <th scope="col">Verfügbarkeit</th>
              <th scope="col">Aktivierung</th>
            </tr>
          </thead>
          <tbody>
            {MODULE_REGISTRY.map((m) => {
              const rt = runtimes.get(m.id);
              return (
                <tr key={m.id}>
                  <td><Link to={`/modules/${m.id}`}>{m.displayName}</Link></td>
                  <td className="mono">{m.id}</td>
                  <td><StatusPill tone="neutral">{m.classification}</StatusPill></td>
                  <td>{m.category}</td>
                  <td>{rt ? serviceLabel(rt.serviceState) : <UnknownValue />}</td>
                  <td>{rt ? availabilityLabel(rt.availabilityState) : <UnknownValue />}</td>
                  <td>{rt ? activationLabel(rt.activationState) : <UnknownValue />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ModuleDetailPage() {
  const { moduleId } = useParams();
  const descriptor = moduleId ? getModuleDescriptor(moduleId) : undefined;
  if (!descriptor) {
    return (
      <div className="page">
        <h1>Modul nicht gefunden</h1>
        <p>Für diese ID ist kein fachliches Modul registriert.</p>
        <Link to="/modules">Zur Modulübersicht</Link>
      </div>
    );
  }
  return (
    <div className="page">
      <p className="eyebrow"><Link to="/modules">Module</Link> / {descriptor.id}</p>
      <h1>{descriptor.displayName}</h1>
      <p className="lead">{descriptor.description}</p>
      <div className="grid-2">
        <section className="panel">
          <h2>Metadaten</h2>
          <dl className="kv">
            <dt>Modul-ID</dt><dd className="mono">{descriptor.id}</dd>
            <dt>Klasse</dt><dd>{descriptor.classification}</dd>
            <dt>Kategorie</dt><dd>{descriptor.category}</dd>
            <dt>Icon-Schlüssel</dt><dd className="mono">{descriptor.icon}</dd>
            <dt>Route</dt><dd className="mono">{descriptor.route}</dd>
            <dt>Implementierungsstatus</dt><dd>Nur registriert – nicht implementiert (Phase 03)</dd>
          </dl>
        </section>
        <section className="panel">
          <h2>Vertrag</h2>
          <dl className="kv">
            <dt>Konfigurationsschema</dt><dd>Version {descriptor.configSchema.schemaVersion}, {descriptor.configSchema.fields.length} Felder (Fachkonfiguration folgt in späteren Phasen)</dd>
            <dt>Berechtigungen</dt><dd>{descriptor.permissions.join(', ')}</dd>
            <dt>Abhängigkeiten</dt><dd>{descriptor.dependencies.length === 0 ? 'Keine Abhängigkeiten modelliert (Phase 03)' : descriptor.dependencies.join(', ')}</dd>
            <dt>Laufzeitzustände</dt><dd><UnknownValue label="Unbekannt, solange die Engine keine Zustände meldet" /></dd>
          </dl>
        </section>
      </div>
    </div>
  );
}
