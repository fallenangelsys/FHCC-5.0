import { useState } from 'react';
import { normalizeUnknownError, type StructuredError } from '@fhcc5/diagnostics';
import { useApi } from '../state/context.js';
import { ErrorNotice } from './ui.js';

/**
 * Zentrale Fenstersteuerung der Oberfläche. Unterscheidet ausdrücklich:
 *  - Fenster schließen: blendet die Oberfläche in den Tray aus; Engine läuft weiter.
 *  - Anwendung beenden: beendet nur die Desktop-Oberfläche; Engine läuft weiter.
 *  - Engine stoppen: nur ausdrücklich auf der Diagnose-Seite (Test-Engine).
 */
export function WindowControls() {
  const api = useApi();
  const [error, setError] = useState<StructuredError | null>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>, note: string) {
    setError(null);
    setMessage(null);
    try {
      await action();
      setMessage(note);
    } catch (e) {
      setError(normalizeUnknownError(e, 'UI_BRIDGE_ERROR'));
    }
  }

  return (
    <section className="panel" aria-labelledby="window-controls-title">
      <h2 id="window-controls-title">Fenstersteuerung</h2>
      <div className="button-row">
        <button type="button" onClick={() => void run(() => api.windowMinimize(), 'Fenster minimiert.')}>Minimieren</button>
        <button type="button" onClick={() => void run(() => api.windowToggleMaximize(), 'Fenster maximiert oder wiederhergestellt.')}>Maximieren / Wiederherstellen</button>
        <button type="button" onClick={() => void run(() => api.windowToggleFullscreen(), 'Vollbild umgeschaltet.')}>Vollbild</button>
        <button type="button" onClick={() => void run(() => api.windowCloseToTray(), 'Fenster geschlossen – Oberfläche bleibt im Tray, Engine läuft weiter.')}>Fenster schließen (Tray)</button>
        <button
          type="button"
          onClick={() => {
            if (!confirmQuit) { setConfirmQuit(true); return; }
            setConfirmQuit(false);
            void run(() => api.appQuit(), 'Anwendung beendet – die Engine wurde nicht gestoppt.');
          }}
        >
          {confirmQuit ? 'Beenden bestätigen (nur Oberfläche)' : 'Anwendung beenden'}
        </button>
      </div>
      <p className="hint">
        „Fenster schließen“ blendet die Oberfläche in den System-Tray aus. „Anwendung beenden“ beendet nur die Oberfläche.
        Beide Aktionen stoppen niemals die Engine. Die Test-Engine wird ausschließlich auf der Diagnose-Seite ausdrücklich gestoppt.
      </p>
      {message ? <p role="status" className="success-text">{message}</p> : null}
      <ErrorNotice error={error} />
    </section>
  );
}
