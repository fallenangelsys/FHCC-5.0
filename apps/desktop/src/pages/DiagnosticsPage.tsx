import { useState } from 'react';
import { formatBytes, formatDateTime, formatUptime } from '@fhcc5/shared';
import { normalizeUnknownError, type StructuredError } from '@fhcc5/diagnostics';
import type { TestEventType } from '@fhcc5/contracts';
import { useEngine } from '../state/EngineProvider.js';
import { useApi } from '../state/context.js';
import { useResource } from '../state/useResource.js';
import { ErrorNotice, InfoNotice, UnknownValue } from '../components/ui.js';

const SIMPLE_EVENTS: Array<{ type: TestEventType; label: string }> = [
  { type: 'discord.connecting', label: 'Discord: Verbindungsversuch simulieren' },
  { type: 'discord.connect', label: 'Discord: Verbunden simulieren' },
  { type: 'discord.disconnect', label: 'Discord: Getrennt simulieren' },
  { type: 'discord.error', label: 'Discord: Fehler simulieren' },
  { type: 'error.raise', label: 'Allgemeinen Fehler auslösen' },
  { type: 'error.clear', label: 'Fehler zurücksetzen' },
];

export function DiagnosticsPage() {
  const api = useApi();
  const { reachable, refreshStatus } = useEngine();
  const { resource, reload } = useResource(() => api.getDiagnostics(), [api, reachable], reachable);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<StructuredError | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmCrash, setConfirmCrash] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);

  async function sendEvent(type: TestEventType) {
    setPending(type);
    setError(null);
    setMessage(null);
    try {
      const result = await api.sendTestEvent(type);
      setMessage(
        result.crashScheduled
          ? 'Absturz wurde simuliert. Die Test-Engine beendet sich in Kürze; die Oberfläche bleibt nutzbar.'
          : `Testereignis „${result.type}“ angenommen (synthetisch, keine Discord-Aktion).`,
      );
      refreshStatus();
      reload();
    } catch (e) {
      setError(normalizeUnknownError(e));
    } finally {
      setPending(null);
    }
  }

  async function stopEngine() {
    setPending('stop');
    setError(null);
    setMessage(null);
    try {
      const result = await api.stopTestEngine('STOP_TEST_ENGINE');
      setMessage(result.stopping ? 'Stopp der Test-Engine bestätigt. Die Engine beendet sich kontrolliert.' : 'Stopp angenommen.');
      refreshStatus();
    } catch (e) {
      setError(normalizeUnknownError(e));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Nur synthetische Testumgebung</p>
          <h1>Diagnose und Teststeuerung</h1>
          <p className="lead">Diese Steuerung wirkt ausschließlich auf die isolierte Test-Engine. Es gibt keine Discord-Verbindung, keine Rollen-, Economy- oder Mitgliedsaktionen.</p>
        </div>
        {reachable ? <button type="button" onClick={() => { reload(); refreshStatus(); }}>Diagnose aktualisieren</button> : null}
      </header>

      {!reachable ? (
        <InfoNotice tone="neutral">
          Die Test-Engine ist nicht erreichbar. Diagnosewerte und Teststeuerung sind nicht verfügbar. Der Status wird automatisch weiter geprüft; die Oberfläche bleibt bedienbar.
        </InfoNotice>
      ) : resource.state === 'loading' ? (
        <p role="status">Diagnose wird geladen …</p>
      ) : resource.state === 'error' ? (
        <ErrorNotice error={resource.error} onRetry={reload} />
      ) : resource.state === 'ready' ? (
        <section className="panel" aria-labelledby="diag-data-title">
          <h2 id="diag-data-title">Engine-Diagnose</h2>
          <dl className="kv kv-wide">
            <dt>PID</dt><dd>{resource.data.engine.pid}</dd>
            <dt>Laufzeit</dt><dd>{formatUptime(resource.data.engine.uptimeMs)}</dd>
            <dt>Arbeitsspeicher (RSS)</dt><dd>{resource.data.engine.rssBytes === null ? <UnknownValue /> : formatBytes(resource.data.engine.rssBytes)}</dd>
            <dt>Node.js</dt><dd className="mono">{resource.data.engine.nodeVersion}</dd>
            <dt>Datenverzeichnis</dt><dd>{resource.data.engine.dataDirectory}</dd>
            <dt>Protokolldatei</dt><dd className="mono">{resource.data.engine.logFile}</dd>
            <dt>Nachrichtenlimit</dt><dd>{resource.data.limits.maxBodyBytes} Bytes</dd>
            <dt>Simulierter Discord-Zustand</dt><dd>{resource.data.simulated.discordState}</dd>
            <dt>Simulierter Fehler aktiv</dt><dd>{resource.data.simulated.errorActive ? 'Ja' : 'Nein'}</dd>
          </dl>
          <h3>Letzte Testereignisse</h3>
          {resource.data.lastTestEvents.length === 0 ? (
            <p className="hint">Noch keine Testereignisse.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th scope="col">Zeit</th><th scope="col">Ereignis</th><th scope="col">Anfrage-ID</th></tr></thead>
                <tbody>
                  {resource.data.lastTestEvents.slice().reverse().map((ev, index) => (
                    <tr key={`${ev.requestId}-${index}`}>
                      <td>{formatDateTime(ev.at)}</td>
                      <td className="mono">{ev.type}</td>
                      <td className="mono">{ev.requestId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {error ? <ErrorNotice error={error} /> : null}
      {message ? <p role="status" className="success-text">{message}</p> : null}

      <section className="panel" aria-labelledby="test-events-title">
        <h2 id="test-events-title">Kontrollierte Testereignisse</h2>
        <div className="button-row">
          {SIMPLE_EVENTS.map((ev) => (
            <button key={ev.type} type="button" disabled={!reachable || pending !== null} onClick={() => void sendEvent(ev.type)}>
              {pending === ev.type ? 'Wird gesendet …' : ev.label}
            </button>
          ))}
        </div>
      </section>

      <section className="panel" aria-labelledby="stop-title">
        <h2 id="stop-title">Test-Engine stoppen</h2>
        <p className="hint">Stoppt ausschließlich die synthetische Test-Engine. Die Oberfläche bleibt geöffnet und zeigt danach „Engine gestoppt“ bzw. „nicht erreichbar“. Kein produktiver Bot wird beeinflusst.</p>
        <label className="check-row">
          <input type="checkbox" checked={confirmCrash} onChange={(e) => setConfirmCrash(e.target.checked)} disabled={!reachable || pending !== null} />
          Ich bestätige den simulierten Absturz der Test-Engine (nur Testumgebung).
        </label>
        <button type="button" disabled={!reachable || pending !== null || !confirmCrash} onClick={() => { void sendEvent('crash').then(() => setConfirmCrash(false)); }}>
          {pending === 'crash' ? 'Absturz wird ausgelöst …' : 'Absturz simulieren'}
        </button>
        <hr />
        <label className="check-row">
          <input type="checkbox" checked={confirmStop} onChange={(e) => setConfirmStop(e.target.checked)} disabled={!reachable || pending !== null} />
          Ich bestätige das kontrollierte Stoppen der Test-Engine.
        </label>
        <button type="button" disabled={!reachable || pending !== null || !confirmStop} onClick={() => { void stopEngine().then(() => setConfirmStop(false)); }}>
          {pending === 'stop' ? 'Stopp wird angefordert …' : 'Test-Engine stoppen'}
        </button>
      </section>
    </div>
  );
}
