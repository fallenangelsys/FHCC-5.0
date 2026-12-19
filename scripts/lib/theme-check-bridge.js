/*
 * P04-03 – lokale Prüf-Bridge für den Browser-Nachweis der Theme-Mechanik.
 * Wird NUR vom Prüfskript vor dem Laden der gebauten Desktop-Oberfläche
 * injiziert und simuliert die Rust-/Engine-Brücke rein im Speicher.
 * Keine Netzwerkzugriffe, keine Discord-Aktionen, keine produktiven Daten.
 */
(() => {
  const now = '2026-12-18T10:00:00.000Z';
  let config = {
    schemaVersion: 2,
    revision: 0,
    updatedAt: now,
    values: {
      general: { language: 'de', minimizeToTray: true, startEngineWithUi: false },
      modules: { enabledIds: [] },
      appearance: { scheme: 'Base', motion: true },
    },
  };
  const check = { saveCalls: [], getConfigCalls: 0, failNextSave: null, online: true, holdConfig: false, instanceId: 'theme-check-instance', instanceCounter: 0 };
  check.setOnline = (value) => { check.online = Boolean(value); };
  check.holdConfig = false;
  check.restartInstance = () => { check.instanceCounter += 1; check.instanceId = `theme-check-instance-${check.instanceCounter}`; };
  window.__FHCC_THEME_CHECK__ = check;
  const envelope = (data) => ({ requestId: 'req-12345678', protocolVersion: 1, data });
  const status = {
    testMode: true,
    environmentLabel: 'TEST-ENGINE',
    instanceId: 'theme-check-instance',
    pid: 4242,
    engineVersion: '0.3.0',
    protocolVersion: 1,
    startedAt: now,
    uptimeMs: 5000,
    lifecycle: 'running',
    discord: { state: 'disconnected', lastChangedAt: now, detail: 'Synthetische Test-Engine' },
    simulatedError: null,
  };
  const overview = {
    testMode: true,
    server: { id: 'test-guild', name: 'TESTUMGEBUNG – Fallen Heaven (synthetisch)', memberCount: 72, onlineCount: null, channelCount: 12, note: 'Synthetisch.' },
    modules: { total: 33, registered: 33, implemented: 0 },
    warnings: ['Testumgebung'],
  };
  const diagnostics = {
    testMode: true,
    engine: { pid: 4242, uptimeMs: 5000, rssBytes: 45000000, nodeVersion: 'v24.22.1', dataDirectory: 'synthetisches Test-Datenverzeichnis', logFile: 'logs/engine.log' },
    lastTestEvents: [],
    simulated: { discordState: 'disconnected', errorActive: false },
    limits: { maxBodyBytes: 65536 },
  };
  window.__TAURI_INTERNALS__ = {
    invoke: async (cmd, args = {}) => {
      switch (cmd) {
        case 'app_info':
          return { appVersion: '0.3.0', protocolVersion: 1, testPreview: true, platform: 'windows' };
        case 'engine_get_status':
          if (!check.online) throw { code: 'ENGINE_STATE_MISSING', message: 'keine Engine' };
          return envelope({ ...status, instanceId: check.instanceId });
        case 'engine_get_overview':
          return envelope(overview);
        case 'engine_get_modules':
          return envelope({ testMode: true, modules: [], note: 'Prüf-Bridge: keine Moduldetails geladen.' });
        case 'engine_get_diagnostics':
          return envelope(diagnostics);
        case 'engine_get_config':
          check.getConfigCalls += 1;
          if (check.holdConfig) return new Promise(() => {});
          return envelope({ config });
        case 'engine_save_config': {
          if (check.failNextSave) {
            const failure = check.failNextSave;
            check.failNextSave = null;
            throw failure;
          }
          const expectedRevision = Number(args.expectedRevision);
          const values = args.values;
          if (expectedRevision !== config.revision) {
            throw { code: 'CONFIG_CONFLICT', message: 'Revision veraltet', details: { currentRevision: config.revision } };
          }
          config = {
            schemaVersion: 2,
            revision: config.revision + 1,
            updatedAt: new Date(Date.UTC(2026, 11, 18, 10, 5, config.revision)).toISOString(),
            values,
          };
          check.saveCalls.push({ expectedRevision, scheme: values.appearance.scheme, motion: values.appearance.motion, revision: config.revision });
          return envelope({ config });
        }
        case 'test_mark_ready':
          return null;
        case 'window_minimize':
        case 'window_close':
        case 'window_show':
        case 'app_quit':
          return null;
        case 'window_toggle_maximize':
        case 'window_toggle_fullscreen':
          return true;
        default:
          throw { code: 'UI_BRIDGE_ERROR', message: `Prüf-Bridge kennt Befehl nicht: ${cmd}` };
      }
    },
  };
})();
