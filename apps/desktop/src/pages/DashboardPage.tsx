import { formatDateTime, formatUptime } from '@fhcc5/shared';
import { describeDiscordState, describeEngineState, describeStatus } from '@fhcc5/diagnostics';
import { useEngine } from '../state/EngineProvider.js';
import { useApi } from '../state/context.js';
import { useResource } from '../state/useResource.js';
import { ErrorNotice, InfoNotice, StatusPill, UnknownValue } from '../components/ui.js';

export function DashboardPage() {
  const api = useApi();
  const { status, snapshot, engineError, refreshStatus, reconnectCount, reachable, instanceEpoch } = useEngine();
  const { resource: overview, reload: reloadOverview } = useResource(() => api.getOverview(), [api, reachable, instanceEpoch], reachable);
  const described = describeStatus(snapshot);
  const engineData = status.state === 'ready' || status.state === 'stale' ? status.data : null;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Phase 03 · Technische Testoberfläche</p>
          <h1>Systemzustand</h1>
          <p className="lead">Aktuelle technische Statuswerte aus der lokalen Desktop-Schicht und der synthetischen Test-Engine. Keine Discord-Live-Daten.</p>
        </div>
        <button type="button" onClick={refreshStatus}>Status aktualisieren</button>
      </header>

      <div className={`status-banner status-${described.tone}`} role="status" aria-live="polite">
        <strong>{described.headline}</strong>
        <span>
          Datenqualität: {snapshot.dataFreshness === 'fresh' ? 'aktuell' : snapshot.dataFreshness === 'stale' ? 'veraltet' : 'unbekannt'}
          {' · '}Wiederverbindungen: {reconnectCount}
        </span>
      </div>

      {engineError ? (
        <div className="stack">
          <ErrorNotice error={engineError} onRetry={refreshStatus} />
          <InfoNotice tone="neutral">
            Die Oberfläche bleibt vollständig bedienbar. Die Engine wird nicht automatisch gestartet; sie wird separat als Testprozess gestartet.
          </InfoNotice>
        </div>
      ) : null}

      {snapshot.simulatedError ? (
        <div className="notice notice-error" role="alert">
          <strong>Simulierter Fehlerzustand der Test-Engine</strong>
          <p className="technical">{snapshot.simulatedError.code}: {snapshot.simulatedError.message}</p>
        </div>
      ) : null}

      {status.state === 'loading' ? <p role="status">Status wird geladen …</p> : null}

      <div className="grid-2">
        <section className="panel" aria-labelledby="engine-state-title">
          <h2 id="engine-state-title">Engine</h2>
          <dl className="kv">
            <dt>Prozessstatus</dt>
            <dd><StatusPill tone={snapshot.engineProcess === 'running' ? 'ok' : snapshot.engineProcess === 'incompatible' ? 'error' : 'warn'}>{describeEngineState(snapshot.engineProcess)}</StatusPill></dd>
            <dt>Discord-Verbindung</dt>
            <dd><StatusPill tone={snapshot.discord === 'connected' ? 'ok' : snapshot.discord === 'disconnected' || snapshot.discord === 'error' ? 'warn' : 'neutral'}>{describeDiscordState(snapshot.discord)}</StatusPill></dd>
            <dt>Engine-Version</dt>
            <dd>{engineData ? engineData.engineVersion : <UnknownValue />}</dd>
            <dt>Protokollversion</dt>
            <dd>{engineData ? `v${engineData.protocolVersion}` : <UnknownValue />}</dd>
            <dt>Laufzeit</dt>
            <dd>{engineData ? formatUptime(engineData.uptimeMs) : <UnknownValue />}</dd>
            <dt>Instanz-ID</dt>
            <dd className="mono">{engineData ? engineData.instanceId : <UnknownValue />}</dd>
            <dt>Letzte gültige Antwort</dt>
            <dd>{formatDateTime(status.state === 'ready' || status.state === 'stale' ? status.receivedAt : null)}</dd>
          </dl>
          {engineData ? <p className="hint">Testumgebung: {engineData.environmentLabel}</p> : null}
        </section>

        <section className="panel" aria-labelledby="overview-title">
          <h2 id="overview-title">Synthetische Serverübersicht</h2>
          {!reachable ? (
            <p className="unknown">Keine Serverdaten verfügbar, solange die Engine nicht erreichbar ist. Fehlende Werte werden nicht als 0 dargestellt.</p>
          ) : overview.state === 'loading' ? (
            <p role="status">Übersicht wird geladen …</p>
          ) : overview.state === 'error' ? (
            <ErrorNotice error={overview.error} onRetry={reloadOverview} />
          ) : overview.state === 'ready' ? (
            <>
              <dl className="kv">
                <dt>Server</dt>
                <dd>{overview.data.server.name}</dd>
                <dt>Server-ID</dt>
                <dd className="mono">{overview.data.server.id}</dd>
                <dt>Mitglieder (synthetisch)</dt>
                <dd>{overview.data.server.memberCount}</dd>
                <dt>Online</dt>
                <dd>{overview.data.server.onlineCount === null ? <UnknownValue label="Unbekannt (nicht simuliert)" /> : overview.data.server.onlineCount}</dd>
                <dt>Kanäle (synthetisch)</dt>
                <dd>{overview.data.server.channelCount}</dd>
                <dt>Module registriert / implementiert</dt>
                <dd>{overview.data.modules.registered} / {overview.data.modules.implemented}</dd>
              </dl>
              <p className="hint">{overview.data.server.note}</p>
              <ul className="list-plain">
                {overview.data.warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
            </>
          ) : (
            <p className="unknown">Übersicht unbekannt.</p>
          )}
        </section>
      </div>

      <section className="panel" aria-labelledby="session-title">
        <h2 id="session-title">Sitzung der Oberfläche</h2>
        <dl className="kv kv-wide">
          <dt>Oberfläche aktiv</dt>
          <dd>Ja</dd>
          <dt>Fensterzustand</dt>
          <dd>{snapshot.uiVisibility === 'visible' ? 'sichtbar' : snapshot.uiVisibility === 'minimized' ? 'minimiert' : 'im Tray ausgeblendet'}</dd>
          <dt>Letzte Engine-Ressource</dt>
          <dd>{engineData ? `PID ${engineData.pid} · Uptime ${formatUptime(engineData.uptimeMs)}` : <UnknownValue />}</dd>
          <dt>Test-Engine-Markierung</dt>
          <dd>{engineData?.testMode ? 'Testmodus aktiv (synthetisch)' : <UnknownValue />}</dd>
        </dl>
        <p className="hint">Ein erreichbarer Engine-Prozess bedeutet nicht automatisch eine aktive Discord-Verbindung. Diese Anwendung enthält keine Discord-Integration.</p>
      </section>
    </div>
  );
}
