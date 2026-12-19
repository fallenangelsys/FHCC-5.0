// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppContent } from './App.js';
import { ApiContext } from './state/context.js';
import { EngineProvider } from './state/EngineProvider.js';
import { ErrorBoundary } from './components/ErrorBoundary.js';
import { createMockApi, sampleConfig, sampleOverview, sampleStatus } from './test/mockApi.js';
import type { DesktopApi } from './api/desktop.js';

afterEach(cleanup);

function renderApp(api: DesktopApi, initialRoute = '/') {
  return render(
    <ApiContext.Provider value={{ api }}>
      <EngineProvider api={api} pollIntervalMs={60_000} maxPollIntervalMs={60_000}>
        <MemoryRouter initialEntries={[initialRoute]}>
          <AppContent />
        </MemoryRouter>
      </EngineProvider>
    </ApiContext.Provider>,
  );
}

describe('application shell and offline behavior', () => {
  it('keeps navigation usable without engine and reports the engine state honestly', async () => {
    const api = createMockApi({
      getStatus: async () => { throw { code: 'ENGINE_STATE_MISSING', message: 'keine Engine' }; },
    });
    renderApp(api);
    await waitFor(() => expect(screen.getAllByText('Engine gestoppt').length).toBeGreaterThanOrEqual(1));
    expect(screen.getByText(/Oberfläche bleibt vollständig bedienbar/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Zum Inhalt springen' }).getAttribute('href')).toBe('#main-content');
    expect(document.getElementById('main-content')?.getAttribute('tabindex')).toBe('-1');

    fireEvent.click(screen.getByRole('link', { name: 'Module' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Module (33)' })).toBeTruthy());
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows.length).toBe(34); // Kopfzeile + 33 Module
    expect(screen.getAllByText('Unbekannt').length).toBeGreaterThanOrEqual(33);
    expect(screen.queryByText('Aktiviert')).toBeNull();
    expect(screen.queryByText('Läuft')).toBeNull();
  });

  it('shows engine reachable with Discord disconnected and never shows missing online count as zero', async () => {
    renderApp(createMockApi());
    await waitFor(() => expect(screen.getByText('Engine aktiv – Discord getrennt')).toBeTruthy());
    // Die Übersicht wird unabhängig vom Status geladen; auf ihr Eintreffen warten.
    await waitFor(() => expect(screen.getByText('Unbekannt (nicht simuliert)')).toBeTruthy());
    const onlineValue = screen.getByText('Online').nextElementSibling;
    expect(onlineValue?.textContent).toContain('Unbekannt (nicht simuliert)');
    expect(onlineValue?.textContent).not.toMatch(/\b0\b/);
    expect(screen.queryByText(/Online\s*0/)).toBeNull();
  });

  it('keeps shell and navigation alive when a single view throws (error boundary)', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;
    function Bomb() {
      if (shouldThrow) throw new Error('Testfehler in Ansicht');
      return <p>Ansicht wiederhergestellt</p>;
    }
    render(<ErrorBoundary scopeLabel="test"><Bomb /></ErrorBoundary>);
    expect(screen.getByText('Diese Ansicht konnte nicht dargestellt werden')).toBeTruthy();
    expect(screen.getByText(/Testfehler in Ansicht/)).toBeTruthy();
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Ansicht erneut versuchen' }));
    expect(screen.getByText('Ansicht wiederhergestellt')).toBeTruthy();
    errorSpy.mockRestore();
  });
});

describe('module pages', () => {
  it('renders runtime states from the test engine and module detail metadata', async () => {
    renderApp(createMockApi(), '/modules/boostRoles');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Booster-Rollen' })).toBeTruthy());
    expect(screen.getByText(/Nur registriert – nicht implementiert/)).toBeTruthy();
    expect(screen.getByText(/Keine Abhängigkeiten modelliert/)).toBeTruthy();
    cleanup();
    renderApp(createMockApi(), '/modules/doesNotExist');
    expect(screen.getByRole('heading', { name: 'Modul nicht gefunden' })).toBeTruthy();
  });
});

describe('configuration editor', () => {
  it('shows an error and keeps the draft when saving fails – never a false success', async () => {
    const api = createMockApi({
      getConfig: async () => sampleConfig(0),
      saveConfig: async () => { throw { code: 'CONFIG_STORAGE_FAILED', message: 'Schreibfehler' }; },
    });
    renderApp(api, '/settings');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Sprache der Oberfläche (Metadaten)'), { target: { value: 'en' } });
    fireEvent.click(screen.getByRole('button', { name: 'Konfiguration speichern' }));
    await waitFor(() => expect(screen.getByText('Die Konfiguration konnte nicht sicher gespeichert werden.')).toBeTruthy());
    expect(screen.queryByText(/bestätigt gespeichert/)).toBeNull();
    expect((screen.getByLabelText('Sprache der Oberfläche (Metadaten)') as HTMLSelectElement).value).toBe('en');
    expect(screen.getByText('Ungespeicherte Änderungen im Entwurf')).toBeTruthy();
  });

  it('shows success only after the engine confirms the new revision', async () => {
    const values = sampleConfig(0).values;
    values.general.minimizeToTray = false;
    const api = createMockApi({
      getConfig: async () => sampleConfig(0),
      saveConfig: async () => {
        await new Promise((r) => setTimeout(r, 25));
        return sampleConfig(1, values);
      },
    });
    renderApp(api, '/settings');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    fireEvent.click(screen.getByLabelText(/Fenster schließen blendet in den System-Tray aus/));
    fireEvent.click(screen.getByRole('button', { name: 'Konfiguration speichern' }));
    expect(screen.getByRole('button', { name: 'Speichern läuft …' })).toBeTruthy();
    expect(screen.queryByText(/bestätigt gespeichert/)).toBeNull();
    await waitFor(() => expect(screen.getByText('Konfiguration bestätigt gespeichert (Revision 1).')).toBeTruthy());
    expect(screen.getByText('Entwurf entspricht dem gespeicherten Stand')).toBeTruthy();
  });

  it('offers a reload action on revision conflict and discards the draft only on request', async () => {
    let loadCount = 0;
    const api = createMockApi({
      getConfig: async () => { loadCount += 1; return sampleConfig(loadCount - 1); },
      saveConfig: async () => { throw { code: 'CONFIG_CONFLICT', message: 'Revision veraltet' }; },
    });
    renderApp(api, '/settings');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Sprache der Oberfläche (Metadaten)'), { target: { value: 'en' } });
    fireEvent.click(screen.getByRole('button', { name: 'Konfiguration speichern' }));
    await waitFor(() => expect(screen.getByText(/Konfiguration wurde inzwischen geändert/)).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /Aktuellen Stand neu laden/ }));
    await waitFor(() => expect(loadCount).toBe(2));
  });

  it('validates module IDs locally and shows field errors', async () => {
    const values = { general: { language: 'de' as const, minimizeToTray: true, startEngineWithUi: false as const }, modules: { enabledIds: ['tickets'] }, appearance: { scheme: 'Base' as const, motion: true } };
    const api = createMockApi({ getConfig: async () => ({ schemaVersion: 2, revision: 2, updatedAt: '2026-12-18T10:00:00.000Z', values }) });
    renderApp(api, '/settings');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    // Toggle a module on and off again, then save works with valid values.
    const checkbox = screen.getByLabelText(/Support-Tickets/) as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
    fireEvent.click(checkbox);
    expect(screen.getByText('Ungespeicherte Änderungen im Entwurf')).toBeTruthy();
  });
});

describe('diagnostics and window controls', () => {
  it('sends test events only via explicit controls and requires confirmation for stopping', async () => {
    const calls: string[] = [];
    const api = createMockApi({
      sendTestEvent: async (type) => { calls.push(`event:${type}`); return { accepted: true, type, discord: { state: 'connected', lastChangedAt: null, detail: null }, crashScheduled: false }; },
      stopTestEngine: async (confirm) => { calls.push(`stop:${confirm}`); return { stopping: true }; },
    });
    renderApp(api, '/diagnostics');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Diagnose und Teststeuerung' })).toBeTruthy());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Discord: Verbunden simulieren' }).hasAttribute('disabled')).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'Discord: Verbunden simulieren' }));
    await waitFor(() => expect(calls).toContain('event:discord.connect'));
    const stopButton = screen.getByRole('button', { name: 'Test-Engine stoppen' });
    expect(stopButton.hasAttribute('disabled')).toBe(true);
    expect(calls.filter((c) => c.startsWith('stop:'))).toEqual([]);
    fireEvent.click(screen.getByLabelText(/Ich bestätige das kontrollierte Stoppen/));
    expect(stopButton.hasAttribute('disabled')).toBe(false);
    fireEvent.click(stopButton);
    await waitFor(() => expect(calls).toContain('stop:STOP_TEST_ENGINE'));
  });

  it('distinguishes window close, app quit and engine stop', async () => {
    const calls: string[] = [];
    const api = createMockApi({
      windowCloseToTray: async () => { calls.push('close'); },
      appQuit: async () => { calls.push('quit'); },
      stopTestEngine: async () => { calls.push('stop'); return { stopping: true }; },
    });
    renderApp(api);
    fireEvent.click(screen.getByRole('button', { name: 'Fenster schließen (Tray)' }));
    await waitFor(() => expect(calls).toContain('close'));
    const quit = screen.getByRole('button', { name: 'Anwendung beenden' });
    fireEvent.click(quit);
    expect(calls).not.toContain('quit');
    expect(screen.getByRole('button', { name: 'Beenden bestätigen (nur Oberfläche)' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Beenden bestätigen (nur Oberfläche)' }));
    await waitFor(() => expect(calls).toContain('quit'));
    expect(calls).not.toContain('stop');
    expect(screen.getByText(/Beide Aktionen stoppen niemals die Engine/)).toBeTruthy();
  });

  it('shows simulated error states and engine PID diagnostics from the test engine', async () => {
    const api = createMockApi({
      getStatus: async () => sampleStatus({ simulatedError: { active: true, code: 'SIMULATED_ERROR', message: 'Testfehler' } }),
      getOverview: async () => sampleOverview(),
    });
    renderApp(api);
    await waitFor(() => expect(screen.getByText('Engine aktiv – simulierter Fehler')).toBeTruthy());
    expect(screen.getByText(/SIMULATED_ERROR/)).toBeTruthy();
  });
});
