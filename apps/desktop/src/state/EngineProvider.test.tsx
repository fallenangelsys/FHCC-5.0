// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ApiContext } from './context.js';
import { EngineProvider, useEngine } from './EngineProvider.js';
import { createMockApi, sampleStatus } from '../test/mockApi.js';
import type { DesktopApi } from '../api/desktop.js';
import type { EngineStatusData } from '@fhcc5/contracts';

afterEach(cleanup);

function Probe() {
  const e = useEngine();
  return (
    <div>
      <span data-testid="engine">{e.snapshot.engineProcess}</span>
      <span data-testid="discord">{e.snapshot.discord}</span>
      <span data-testid="fresh">{e.snapshot.dataFreshness}</span>
      <span data-testid="reconnects">{e.reconnectCount}</span>
      <span data-testid="epoch">{e.instanceEpoch}</span>
      <span data-testid="instance">{e.status.state === 'ready' ? e.status.data.instanceId : e.status.state === 'stale' && e.status.data ? e.status.data.instanceId : 'none'}</span>
      <span data-testid="reachable">{String(e.reachable)}</span>
      <button type="button" onClick={e.refreshStatus}>refresh</button>
    </div>
  );
}

function renderProvider(api: DesktopApi, pollIntervalMs = 30, maxPollIntervalMs = 60) {
  return render(
    <ApiContext.Provider value={{ api }}>
      <EngineProvider api={api} pollIntervalMs={pollIntervalMs} maxPollIntervalMs={maxPollIntervalMs}>
        <Probe />
      </EngineProvider>
    </ApiContext.Provider>,
  );
}

describe('EngineProvider', () => {
  it('keeps UI state usable when engine is unreachable and reconnects afterwards', async () => {
    let calls = 0;
    const api = createMockApi({
      getStatus: async () => {
        calls += 1;
        if (calls === 1) throw { code: 'ENGINE_UNAVAILABLE', message: 'getrennt' };
        return sampleStatus({ instanceId: 'instance-new' });
      },
    });
    renderProvider(api);
    await waitFor(() => expect(screen.getByTestId('engine').textContent).toBe('unreachable'));
    expect(screen.getByTestId('discord').textContent).toBe('unknown');
    expect(screen.getByTestId('reachable').textContent).toBe('false');
    await waitFor(() => expect(screen.getByTestId('engine').textContent).toBe('running'));
    expect(screen.getByTestId('reachable').textContent).toBe('true');
    expect(screen.getByTestId('reconnects').textContent).toBe('1');
    expect(screen.getByTestId('instance').textContent).toBe('instance-new');
  });

  it('discards late responses from older requests (out-of-order protection)', async () => {
    const resolvers: Array<(value: EngineStatusData) => void> = [];
    const api = createMockApi({
      getStatus: () => new Promise<EngineStatusData>((resolve) => { resolvers.push(resolve); }),
    });
    renderProvider(api, 5000, 5000);
    await waitFor(() => expect(resolvers.length).toBe(1));
    fireEvent.click(screen.getByText('refresh'));
    await waitFor(() => expect(resolvers.length).toBe(2));
    // Neuere Antwort (zweite Anfrage) zuerst: verbunden.
    resolvers[1]?.(sampleStatus({ instanceId: 'instance-2', discord: { state: 'connected', lastChangedAt: null, detail: null } }));
    await waitFor(() => expect(screen.getByTestId('discord').textContent).toBe('connected'));
    // Verspätete ältere Antwort darf den neueren Zustand nicht überschreiben.
    resolvers[0]?.(sampleStatus({ instanceId: 'instance-1', discord: { state: 'disconnected', lastChangedAt: null, detail: null } }));
    await new Promise((r) => setTimeout(r, 80));
    expect(screen.getByTestId('discord').textContent).toBe('connected');
    expect(screen.getByTestId('instance').textContent).toBe('instance-2');
  });

  it('detects a restarted engine (new instance ID) and increments the instance epoch', async () => {
    let calls = 0;
    const api = createMockApi({
      getStatus: async () => {
        calls += 1;
        return sampleStatus({ instanceId: calls <= 1 ? 'instance-a' : 'instance-b' });
      },
    });
    renderProvider(api, 25, 50);
    await waitFor(() => expect(Number(screen.getByTestId('epoch').textContent)).toBeGreaterThanOrEqual(1), { timeout: 2000 });
    expect(screen.getByTestId('instance').textContent).toBe('instance-b');
  });

  it('marks data as stale when responses stop succeeding', async () => {
    let calls = 0;
    const api = createMockApi({
      getStatus: async () => {
        calls += 1;
        if (calls === 1) return sampleStatus();
        throw { code: 'ENGINE_TIMEOUT', message: 'Zeitüberschreitung' };
      },
    });
    renderProvider(api, 25, 50);
    await waitFor(() => expect(screen.getByTestId('engine').textContent).toBe('unreachable'));
    expect(screen.getByTestId('fresh').textContent).toBe('stale');
    expect(screen.getByTestId('reachable').textContent).toBe('false');
  });
});
