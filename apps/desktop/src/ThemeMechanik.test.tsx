// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { THEME_SCHEMES, type ConfigDocument } from '@fhcc5/contracts';
import { AppContent } from './App.js';
import { ApiContext } from './state/context.js';
import { EngineProvider } from './state/EngineProvider.js';
import { createMockApi, sampleConfig, sampleStatus, sampleValues } from './test/mockApi.js';
import type { DesktopApi } from './api/desktop.js';

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.fhScheme;
  delete document.documentElement.dataset.motion;
  vi.restoreAllMocks();
});

function renderApp(api: DesktopApi, initialRoute = '/', pollIntervalMs = 60_000) {
  return render(
    <ApiContext.Provider value={{ api }}>
      <EngineProvider api={api} pollIntervalMs={pollIntervalMs} maxPollIntervalMs={pollIntervalMs}>
        <MemoryRouter initialEntries={[initialRoute]}>
          <AppContent />
        </MemoryRouter>
      </EngineProvider>
    </ApiContext.Provider>,
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

/** Simuliert die zentrale Engine-Konfiguration im Speicher (Revision, Persistenz). */
function configBackend(initial: ConfigDocument = sampleConfig(0)) {
  let stored = initial;
  let getCalls = 0;
  let saveCalls = 0;
  const savedRequests: Array<{ expectedRevision: number; values: ConfigDocument['values'] }> = [];
  const api = createMockApi({
    getConfig: async () => { getCalls += 1; return stored; },
    saveConfig: async (request) => {
      saveCalls += 1;
      savedRequests.push(request);
      if (request.expectedRevision !== stored.revision) throw { code: 'CONFIG_CONFLICT', message: 'Revision veraltet' };
      stored = {
        schemaVersion: 2,
        revision: stored.revision + 1,
        updatedAt: '2026-12-18T10:05:00.000Z',
        values: request.values,
      };
      return stored;
    },
  });
  return {
    api,
    savedRequests,
    getStored: () => stored,
    getGetCalls: () => getCalls,
    getSaveCalls: () => saveCalls,
    setStored: (doc: ConfigDocument) => { stored = doc; },
  };
}

function reducedMotionEnvironment(initialMatches: boolean) {
  const listeners = new Set<() => void>();
  const mq = {
    matches: initialMatches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: (_: string, cb: () => void) => { listeners.add(cb); },
    removeEventListener: (_: string, cb: () => void) => { listeners.delete(cb); },
  };
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => (query === '(prefers-reduced-motion: reduce)' ? mq : { matches: false, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
  return {
    setMatches(next: boolean) {
      mq.matches = next;
      for (const cb of listeners) cb();
    },
    listeners,
    restore() { window.matchMedia = original; },
  };
}

describe('P04-03 Theme-Mechanik', () => {
  it('Erststart: setzt Base/an, zeigt alle sieben Schemes und speichert keine zweite Ablage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const backend = configBackend();
    renderApp(backend.api);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Systemzustand' })).toBeTruthy());
    const select = screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    await waitFor(() => expect(select.disabled).toBe(false));
    expect(Array.from(select.options).map((o) => o.value)).toEqual([...THEME_SCHEMES]);
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['Base', 'Cotton Candy', 'Forest', 'Galaxy', 'Orange', 'Sky', 'Sunrise']);
    expect(select.value).toBe('Base');
    expect(document.documentElement.dataset.fhScheme).toBe('Base');
    expect(document.documentElement.dataset.motion).toBe('on');
    const toggle = screen.getByRole('button', { name: 'Animation an' });
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(setItem).not.toHaveBeenCalled();
  });

  it('wechselt alle sieben Themes über die zentrale Konfiguration und spiegelt sie in CSS', async () => {
    const backend = configBackend();
    renderApp(backend.api);
    const select = screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    await waitFor(() => expect(select.disabled).toBe(false));
    expect(select.value).toBe('Base');
    expect(backend.getSaveCalls()).toBe(0);
    // Base ist Ausgangszustand; die übrigen sechs Schemes werden einzeln gespeichert.
    for (const scheme of THEME_SCHEMES.filter((name) => name !== 'Base')) {
      fireEvent.change(select, { target: { value: scheme } });
      await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe(scheme));
      await waitFor(() => expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).disabled).toBe(false));
      expect(backend.getStored().values.appearance).toEqual({ scheme, motion: true });
    }
    expect(backend.getSaveCalls()).toBe(6);
    expect(backend.savedRequests.every((r, i) => r.expectedRevision === i)).toBe(true);
    expect(backend.savedRequests.at(-1)?.values).toEqual(sampleValues({ appearance: { scheme: 'Sunrise', motion: true } }));
  });

  it('Neustart: Theme und Animation werden aus der gespeicherten Konfiguration wiederhergestellt', async () => {
    const backend = configBackend();
    const first = renderApp(backend.api);
    const select = screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    await waitFor(() => expect(select.disabled).toBe(false));
    fireEvent.change(select, { target: { value: 'Galaxy' } });
    await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Galaxy'));
    await waitFor(() => expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'Animation an' }));
    await waitFor(() => expect(document.documentElement.dataset.motion).toBe('off'));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Animation aus' }).hasAttribute('disabled')).toBe(false));
    expect(backend.getStored().values.appearance).toEqual({ scheme: 'Galaxy', motion: false });

    first.unmount();
    delete document.documentElement.dataset.fhScheme;
    delete document.documentElement.dataset.motion;
    const restarted = renderApp(createMockApi({ getConfig: async () => backend.getStored() }));
    await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Galaxy'));
    expect(document.documentElement.dataset.motion).toBe('off');
    const select2 = screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    await waitFor(() => expect(select2.value).toBe('Galaxy'));
    expect(screen.getByRole('button', { name: 'Animation aus' }).getAttribute('aria-pressed')).toBe('false');
    restarted.unmount();
  });

  it('Engine nicht erreichbar: Standarddesign bleibt nutzbar, Steuerung ist ehrlich deaktiviert, kein Speichern', async () => {
    let configCalls = 0;
    let saveCalls = 0;
    const api = createMockApi({
      getStatus: async () => { throw { code: 'ENGINE_STATE_MISSING', message: 'keine Engine' }; },
      getConfig: async () => { configCalls += 1; return sampleConfig(0); },
      saveConfig: async () => { saveCalls += 1; return sampleConfig(1); },
    });
    renderApp(api);
    await waitFor(() => expect(screen.getAllByText('Engine gestoppt').length).toBeGreaterThanOrEqual(1));
    expect(configCalls).toBe(0);
    expect(saveCalls).toBe(0);
    expect(document.documentElement.dataset.fhScheme).toBe('Base');
    expect(document.documentElement.dataset.motion).toBe('on');
    expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Animation an' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByText(/Standarddesign/)).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Module' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Module (33)' })).toBeTruthy());
    expect(saveCalls).toBe(0);
  });

  it('ungültige Konfigurationswerte werden nicht übernommen; Standarddesign und Ladefehler mit Neu laden', async () => {
    let calls = 0;
    const invalid = {
      schemaVersion: 2,
      revision: 1,
      updatedAt: '2026-12-18T10:00:00.000Z',
      values: { ...sampleValues(), appearance: { scheme: 'Neon', motion: true } },
    } as unknown as ConfigDocument;
    const api = createMockApi({
      getConfig: async () => {
        calls += 1;
        return calls === 1 ? invalid : sampleConfig(2, sampleValues({ appearance: { scheme: 'Forest', motion: true } }));
      },
      saveConfig: async () => { throw new Error('darf nicht aufgerufen werden'); },
    });
    renderApp(api);
    await waitFor(() => expect(screen.getByText(/Darstellung konnte nicht geladen werden/)).toBeTruthy());
    expect(document.documentElement.dataset.fhScheme).toBe('Base');
    expect(document.documentElement.dataset.motion).toBe('on');
    const select = screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    expect(select.disabled).toBe(true);
    expect(select.value).toBe('Base');
    fireEvent.click(screen.getByRole('button', { name: 'Neu laden' }));
    await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Forest'));
    expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).disabled).toBe(false);
  });

  it('Schema-Version 1 oder unbekannte Version wird nicht stillschweigend als Theme übernommen', async () => {
    const oldDoc = { schemaVersion: 1, revision: 0, updatedAt: '2026-12-18T10:00:00.000Z', values: sampleValues() } as unknown as ConfigDocument;
    renderApp(createMockApi({ getConfig: async () => oldDoc }));
    await waitFor(() => expect(screen.getByText(/Darstellung konnte nicht geladen werden/)).toBeTruthy());
    expect(document.documentElement.dataset.fhScheme).toBe('Base');
    expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).disabled).toBe(true);
  });

  it('Speicherfehler: kein falscher Theme-Wechsel, Fehlermeldung sichtbar, gespeicherter Stand bleibt', async () => {
    const api = createMockApi({
      getConfig: async () => sampleConfig(0, sampleValues({ appearance: { scheme: 'Base', motion: true } })),
      saveConfig: async () => { throw { code: 'CONFIG_STORAGE_FAILED', message: 'Schreibfehler' }; },
    });
    renderApp(api);
    const select = screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    await waitFor(() => expect(select.disabled).toBe(false));
    fireEvent.change(select, { target: { value: 'Sky' } });
    await waitFor(() => expect(screen.getByText('Die Konfiguration konnte nicht sicher gespeichert werden.')).toBeTruthy());
    expect(document.documentElement.dataset.fhScheme).toBe('Base');
    expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).value).toBe('Base');
    fireEvent.click(screen.getByRole('button', { name: 'Animation an' }));
    await waitFor(() => expect(screen.getAllByText('Die Konfiguration konnte nicht sicher gespeichert werden.').length).toBeGreaterThanOrEqual(1));
    expect(document.documentElement.dataset.motion).toBe('on');
  });

  it('Revisionskonflikt beim Theme-Wechsel bietet Neu laden an und übernimmt danach den aktuellen Stand', async () => {
    let getCalls = 0;
    const api = createMockApi({
      getConfig: async () => {
        getCalls += 1;
        return getCalls === 1
          ? sampleConfig(0, sampleValues({ appearance: { scheme: 'Base', motion: true } }))
          : sampleConfig(5, sampleValues({ appearance: { scheme: 'Cotton-candy', motion: true } }));
      },
      saveConfig: async () => { throw { code: 'CONFIG_CONFLICT', message: 'Revision veraltet' }; },
    });
    renderApp(api);
    const select = screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    await waitFor(() => expect(select.disabled).toBe(false));
    fireEvent.change(select, { target: { value: 'Orange' } });
    await waitFor(() => expect(screen.getByText(/Konfiguration wurde inzwischen geändert/)).toBeTruthy());
    expect(document.documentElement.dataset.fhScheme).toBe('Base');
    fireEvent.click(screen.getByRole('button', { name: /Aktuellen Stand neu laden/ }));
    await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Cotton-candy'));
  });

  it('prefers-reduced-motion hat Vorrang: Animation aus, Schalter deaktiviert mit Systemhinweis, keine Speicherung', async () => {
    const env = reducedMotionEnvironment(true);
    let saveCalls = 0;
    const api = createMockApi({
      getConfig: async () => sampleConfig(0, sampleValues({ appearance: { scheme: 'Sky', motion: true } })),
      saveConfig: async () => { saveCalls += 1; return sampleConfig(1); },
    });
    try {
      renderApp(api);
      await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Sky'));
      expect(document.documentElement.dataset.motion).toBe('off');
      const toggle = screen.getByRole('button', { name: 'Animation aus' });
      await waitFor(() => expect(toggle.hasAttribute('disabled')).toBe(true));
      expect(toggle.getAttribute('aria-pressed')).toBe('false');
      expect(toggle.getAttribute('title')).toBe('Systemeinstellung: reduzierte Bewegung');
      fireEvent.click(toggle);
      expect(saveCalls).toBe(0);
      env.setMatches(false);
      await waitFor(() => expect(document.documentElement.dataset.motion).toBe('on'));
      const toggle2 = screen.getByRole('button', { name: 'Animation an' });
      expect(toggle2.hasAttribute('disabled')).toBe(false);
    } finally {
      env.restore();
    }
  });

  it('Einstellungen und Kopfleiste nutzen dieselbe zentrale Konfiguration ohne widersprüchliche Saves', async () => {
    const backend = configBackend(sampleConfig(0, sampleValues({ appearance: { scheme: 'Base', motion: true } })));
    renderApp(backend.api, '/settings');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    // Entwurf in den Einstellungen ändern (Sprache), dann Theme in der Kopfleiste wechseln.
    fireEvent.change(screen.getByLabelText('Sprache der Oberfläche (Metadaten)'), { target: { value: 'en' } });
    const select = screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    await waitFor(() => expect(select.disabled).toBe(false));
    fireEvent.change(select, { target: { value: 'Forest' } });
    await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Forest'));
    await waitFor(() => expect(screen.getByText('Forest', { selector: 'dd' })).toBeTruthy());
    // Der Sprach-Entwurf bleibt erhalten; der Theme-Wechsel hat ihn nicht überschrieben.
    expect((screen.getByLabelText('Sprache der Oberfläche (Metadaten)') as HTMLSelectElement).value).toBe('en');
    expect(screen.getByText('Ungespeicherte Änderungen im Entwurf')).toBeTruthy();
    expect(backend.getStored().values.general.language).toBe('de');
    expect(backend.getStored().values.appearance).toEqual({ scheme: 'Forest', motion: true });
    // Jetzt Einstellungen speichern: verwendet die neue Revision und behält das Theme bei.
    fireEvent.click(screen.getByRole('button', { name: 'Konfiguration speichern' }));
    await waitFor(() => expect(screen.getByText('Konfiguration bestätigt gespeichert (Revision 2).')).toBeTruthy());
    expect(backend.getStored().values.general.language).toBe('en');
    expect(backend.getStored().values.appearance).toEqual({ scheme: 'Forest', motion: true });
    expect(backend.savedRequests.map((r) => r.expectedRevision)).toEqual([0, 1]);
    // Kein zweiter paralleler Save: Revisionen sind streng fortlaufend.
    expect(backend.getStored().revision).toBe(2);
    expect(document.documentElement.dataset.fhScheme).toBe('Forest');
  });

  it('F3-AUD-02: zwischenzeitlich geänderte allgemeine Einstellungen werden feldbezogen übernommen, Nutzeränderung bleibt erhalten', async () => {
    const backend = configBackend(sampleConfig(0, sampleValues()));
    let instance = 'instance-1';
    const api = createMockApi({
      getStatus: async () => sampleStatus({ instanceId: instance }),
      getConfig: async () => backend.getStored(),
      saveConfig: backend.api.saveConfig,
    });
    renderApp(api, '/settings', 25);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    const tray = screen.getByLabelText(/Fenster schließen blendet in den System-Tray aus/) as HTMLInputElement;
    expect(tray.checked).toBe(true);
    // Nutzer ändert nur das Tray-Verhalten im Entwurf.
    fireEvent.click(tray);
    expect(tray.checked).toBe(false);
    // Zwischenzeitlich ändert eine andere Quelle die Sprache (Revision 1) und die Engine startet neu.
    backend.setStored(sampleConfig(1, sampleValues({ general: { language: 'en', minimizeToTray: true, startEngineWithUi: false } })));
    instance = 'instance-2';
    await waitFor(() => expect(screen.getByText('Revision').nextElementSibling?.textContent).toBe('1'));
    // Unverändertes Feld (Sprache) übernimmt den neuen bestätigten Wert; die Nutzeränderung (Tray) bleibt.
    await waitFor(() => expect((screen.getByLabelText('Sprache der Oberfläche (Metadaten)') as HTMLSelectElement).value).toBe('en'));
    expect((screen.getByLabelText(/Fenster schließen blendet in den System-Tray aus/) as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByText(/Änderungskonflikt im Entwurf/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Konfiguration speichern' }));
    await waitFor(() => expect(screen.getByText('Konfiguration bestätigt gespeichert (Revision 2).')).toBeTruthy());
    expect(backend.getStored().values.general).toEqual({ language: 'en', minimizeToTray: false, startEngineWithUi: false });
    expect(backend.savedRequests.map((r) => r.expectedRevision)).toEqual([1]);
  });

  it('F3-AUD-02: zwischenzeitlich geänderte Modul-Metadaten mit eigener Moduländerung blockieren das Speichern ausdrücklich', async () => {
    const backend = configBackend(sampleConfig(0, sampleValues()));
    let instance = 'instance-1';
    const api = createMockApi({
      getStatus: async () => sampleStatus({ instanceId: instance }),
      getConfig: async () => backend.getStored(),
      saveConfig: backend.api.saveConfig,
    });
    renderApp(api, '/settings', 25);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    // Nutzer ändert Modul-Metadaten im Entwurf.
    fireEvent.click(screen.getByLabelText(/Support-Tickets/));
    expect(screen.getByText('Ungespeicherte Änderungen im Entwurf')).toBeTruthy();
    // Zwischenzeitlich ändert eine andere Quelle dieselben Modul-Metadaten.
    backend.setStored(sampleConfig(1, sampleValues({ modules: { enabledIds: ['logging'] } })));
    instance = 'instance-2';
    await waitFor(() => expect(screen.getByText('Revision').nextElementSibling?.textContent).toBe('1'));
    await waitFor(() => expect(screen.getByText(/Änderungskonflikt im Entwurf/)).toBeTruthy());
    expect(screen.getByText('Konflikt – Speichern gesperrt')).toBeTruthy();
    const saveButton = screen.getByRole('button', { name: 'Konfiguration speichern' }) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(true);
    // Eigene Änderung bleibt sichtbar; nichts wurde gespeichert.
    expect((screen.getByLabelText(/Support-Tickets/) as HTMLInputElement).checked).toBe(true);
    expect(backend.getSaveCalls()).toBe(0);
    fireEvent.click(saveButton);
    expect(backend.getSaveCalls()).toBe(0);
    // Entwurf verwerfen löst den Konflikt auf und übernimmt den bestätigten Stand.
    fireEvent.click(screen.getByRole('button', { name: 'Entwurf verwerfen' }));
    await waitFor(() => expect(screen.queryByText(/Änderungskonflikt im Entwurf/)).toBeNull());
    expect((screen.getByLabelText(/Support-Tickets/) as HTMLInputElement).checked).toBe(false);
    expect((screen.getByLabelText(/Serverprotokoll/) as HTMLInputElement).checked).toBe(true);
  });

  it('F3-AUD-03: verspätete Speicherantwort einer überholten Engine-Instanz überschreibt keinen neueren Zustand', async () => {
    let stored = sampleConfig(0, sampleValues());
    let instance = 'instance-1';
    const pendingSave = deferred<ConfigDocument>();
    let saveCalls = 0;
    const api = createMockApi({
      getStatus: async () => sampleStatus({ instanceId: instance }),
      getConfig: async () => stored,
      saveConfig: async () => { saveCalls += 1; return pendingSave.promise; },
    });
    renderApp(api, '/', 25);
    const select = screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    await waitFor(() => expect(select.disabled).toBe(false));
    fireEvent.change(select, { target: { value: 'Sky' } });
    await waitFor(() => expect(saveCalls).toBe(1));
    // Engine-Neustart mit neuerer Konfiguration, während der alte Save noch aussteht.
    stored = sampleConfig(4, sampleValues({ appearance: { scheme: 'Forest', motion: true } }));
    instance = 'instance-2';
    await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Forest'));
    // Verspätete Antwort der alten Instanz (Revision 1, Sky) darf nichts überschreiben.
    pendingSave.resolve(sampleConfig(1, sampleValues({ appearance: { scheme: 'Sky', motion: true } })));
    await waitFor(() => expect(screen.getByLabelText('StarryNight-Design auswählen').hasAttribute('disabled')).toBe(false));
    expect(document.documentElement.dataset.fhScheme).toBe('Forest');
    expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).value).toBe('Forest');
  });

  it('F3-AUD-03: Speichern ist während ungeklärter Neuvalidierung gesperrt; verspätete Ladeantwort überschreibt keinen neueren Stand', async () => {
    const stored = sampleConfig(0, sampleValues({ appearance: { scheme: 'Base', motion: true } }));
    let instance = 'instance-1';
    let getCalls = 0;
    const slowLoad = deferred<ConfigDocument>();
    const api = createMockApi({
      getStatus: async () => sampleStatus({ instanceId: instance }),
      getConfig: async () => {
        getCalls += 1;
        if (getCalls === 1) return stored;
        if (instance === 'instance-2') return slowLoad.promise;
        return sampleConfig(5, sampleValues({ appearance: { scheme: 'Galaxy', motion: true } }));
      },
      saveConfig: async () => { throw new Error('darf während der Neuvalidierung nicht aufgerufen werden'); },
    });
    renderApp(api, '/', 25);
    const select = () => screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement;
    await waitFor(() => expect(select().disabled).toBe(false));
    // Neue Engine-Instanz: Neuvalidierung läuft und bleibt offen.
    instance = 'instance-2';
    await waitFor(() => expect(getCalls).toBe(2));
    await waitFor(() => expect(select().disabled).toBe(true));
    expect(screen.getByText(/Konfiguration wird überprüft – Speichern gesperrt/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Animation an' }).hasAttribute('disabled')).toBe(true);
    // Nochmalige neue Instanz: zweite Antwort ist schneller und neuer.
    instance = 'instance-3';
    await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Galaxy'));
    await waitFor(() => expect(select().disabled).toBe(false));
    // Die verspätete alte Antwort (Base) wird verworfen.
    slowLoad.resolve(stored);
    await new Promise((r) => setTimeout(r, 60));
    expect(document.documentElement.dataset.fhScheme).toBe('Galaxy');
    expect(select().value).toBe('Galaxy');
  });

  it('F3-NK-01: gleiche Revisionsnummer mit abweichendem bestätigtem Inhalt erkennt Serveränderung und überschreibt sie nicht', async () => {
    const backend = configBackend(sampleConfig(0, sampleValues()));
    let instance = 'instance-1';
    const api = createMockApi({
      getStatus: async () => sampleStatus({ instanceId: instance }),
      getConfig: async () => backend.getStored(),
      saveConfig: backend.api.saveConfig,
    });
    renderApp(api, '/settings', 25);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    // Nutzer ändert nur die Sprache im Entwurf.
    fireEvent.change(screen.getByLabelText('Sprache der Oberfläche (Metadaten)'), { target: { value: 'en' } });
    // Engine-Neustart mit derselben Revisionsnummer 0, aber abweichendem bestätigtem Inhalt (Tray aus).
    backend.setStored(sampleConfig(0, sampleValues({ general: { language: 'de', minimizeToTray: false, startEngineWithUi: false } })));
    instance = 'instance-2';
    const tray = () => screen.getByLabelText(/Fenster schließen blendet in den System-Tray aus/) as HTMLInputElement;
    await waitFor(() => expect(tray().checked).toBe(false));
    // Eigene Sprachänderung bleibt erhalten, unveränderte Felder spiegeln den neuen bestätigten Stand.
    expect((screen.getByLabelText('Sprache der Oberfläche (Metadaten)') as HTMLSelectElement).value).toBe('en');
    expect(screen.queryByText(/Änderungskonflikt im Entwurf/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Konfiguration speichern' }));
    await waitFor(() => expect(screen.getByText('Konfiguration bestätigt gespeichert (Revision 1).')).toBeTruthy());
    // Alte Entwurfswerte (Tray an) überschreiben die zwischenzeitliche Serveränderung (Tray aus) nicht.
    expect(backend.getStored().values.general).toEqual({ language: 'en', minimizeToTray: false, startEngineWithUi: false });
    expect(backend.savedRequests.at(-1)?.expectedRevision).toBe(0);
  });

  it('F3-NK-01: gleiche Revisionsnummer mit abweichendem bestätigtem Inhalt erzeugt bei gleicher Feldänderung Konflikt', async () => {
    const backend = configBackend(sampleConfig(0, sampleValues()));
    let instance = 'instance-1';
    const api = createMockApi({
      getStatus: async () => sampleStatus({ instanceId: instance }),
      getConfig: async () => backend.getStored(),
      saveConfig: backend.api.saveConfig,
    });
    renderApp(api, '/settings', 25);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    const tray = () => screen.getByLabelText(/Fenster schließen blendet in den System-Tray aus/) as HTMLInputElement;
    // Nutzer ändert das Tray-Verhalten.
    fireEvent.click(tray());
    expect(tray().checked).toBe(false);
    // Engine-Neustart mit derselben Revision 0, aber anderem bestätigtem Inhalt im selben Feld.
    backend.setStored(sampleConfig(0, sampleValues({ general: { language: 'en', minimizeToTray: false, startEngineWithUi: false } })));
    instance = 'instance-2';
    await waitFor(() => expect(screen.getByText(/Änderungskonflikt im Entwurf/)).toBeTruthy());
    const saveButton = screen.getByRole('button', { name: 'Konfiguration speichern' }) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(true);
    expect(backend.getSaveCalls()).toBe(0);
    expect((screen.getByLabelText('Sprache der Oberfläche (Metadaten)') as HTMLSelectElement).value).toBe('en');
    expect(tray().checked).toBe(false);
    fireEvent.click(saveButton);
    expect(backend.getSaveCalls()).toBe(0);
  });

  it('F3-NK-02: bei Neuvalidierung sind Speichern-Schaltfläche und Speicheraktion in den Einstellungen gesperrt', async () => {
    const stored = sampleConfig(0, sampleValues());
    let instance = 'instance-1';
    let getCalls = 0;
    let saveCalls = 0;
    const pending = deferred<ConfigDocument>();
    const api = createMockApi({
      getStatus: async () => sampleStatus({ instanceId: instance }),
      getConfig: async () => { getCalls += 1; return getCalls === 1 ? stored : pending.promise; },
      saveConfig: async () => { saveCalls += 1; throw new Error('darf während der Neuvalidierung nicht aufgerufen werden'); },
    });
    renderApp(api, '/settings', 25);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Gespeicherter Stand' })).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Sprache der Oberfläche (Metadaten)'), { target: { value: 'en' } });
    const saveButton = screen.getByRole('button', { name: 'Konfiguration speichern' }) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(false);
    // Neustart: Neuvalidierung läuft und bleibt offen, während der Entwurf ungespeichert ist.
    instance = 'instance-2';
    await waitFor(() => expect(getCalls).toBe(2));
    await waitFor(() => expect(saveButton.disabled).toBe(true));
    expect(screen.getByText('Neuvalidierung läuft – Speichern gesperrt')).toBeTruthy();
    expect(screen.getByText(/Konfiguration wird überprüft – Speichern gesperrt/)).toBeTruthy();
    expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Animation an' }).hasAttribute('disabled')).toBe(true);
    const form = saveButton.closest('form');
    expect(form).toBeTruthy();
    fireEvent.submit(form!);
    fireEvent.click(saveButton);
    expect(saveCalls).toBe(0);
    // Nach bestätigtem Abschluss ist der unveränderte Entwurf wieder speicherbar.
    pending.resolve(stored);
    await waitFor(() => expect(saveButton.disabled).toBe(false));
  });

  it('F3-AUD-04: nach Engine-Ausfall bleibt das zuletzt bestätigte Design als nicht überprüfbar sichtbar; Speichern gesperrt, Neustart lädt neu', async () => {
    let stored = sampleConfig(2, sampleValues({ appearance: { scheme: 'Sky', motion: false } }));
    let online = true;
    let instance = 'instance-1';
    let saveCalls = 0;
    const api = createMockApi({
      getStatus: async () => {
        if (!online) throw { code: 'ENGINE_STATE_MISSING', message: 'keine Engine' };
        return sampleStatus({ instanceId: instance });
      },
      getConfig: async () => stored,
      saveConfig: async () => { saveCalls += 1; return stored; },
    });
    renderApp(api, '/', 25);
    await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Sky'));
    expect(document.documentElement.dataset.motion).toBe('off');
    await waitFor(() => expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).disabled).toBe(false));
    // Engine-Ausfall nach erfolgreichem Laden.
    online = false;
    await waitFor(() => expect(screen.getByText(/Zuletzt bestätigtes Design – derzeit nicht überprüfbar/)).toBeTruthy());
    expect(document.documentElement.dataset.fhScheme).toBe('Sky');
    expect(document.documentElement.dataset.motion).toBe('off');
    expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Animation aus' }).hasAttribute('disabled')).toBe(true);
    expect(saveCalls).toBe(0);
    // Neustart/Wiederverbindung mit neuer Instanz und neuer gespeicherter Konfiguration.
    stored = sampleConfig(3, sampleValues({ appearance: { scheme: 'Forest', motion: true } }));
    instance = 'instance-2';
    online = true;
    await waitFor(() => expect(document.documentElement.dataset.fhScheme).toBe('Forest'), { timeout: 4000 });
    await waitFor(() => expect((screen.getByLabelText('StarryNight-Design auswählen') as HTMLSelectElement).disabled).toBe(false));
    expect(document.documentElement.dataset.motion).toBe('on');
    expect(screen.queryByText(/nicht überprüfbar/)).toBeNull();
  });
});
