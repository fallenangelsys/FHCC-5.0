import { describe, expect, it } from 'vitest';
import { createDesktopApi, WindowActivitySchema, type InvokeFn } from './desktop.js';
import { sampleConfig, sampleStatus } from '../test/mockApi.js';

const envelope = (data: unknown, requestId = 'req-12345678') => ({ requestId, protocolVersion: 1, data });

describe('desktop API bridge', () => {
  it('validates engine responses and maps malformed data to ENGINE_BAD_RESPONSE', async () => {
    const invoke: InvokeFn = async () => envelope(sampleStatus());
    const api = createDesktopApi(invoke);
    const status = await api.getStatus();
    expect(status.instanceId).toBe('instance-1');

    const broken = createDesktopApi(async () => ({ requestId: 'req-12345678', protocolVersion: 1, data: { wrong: true } }));
    await expect(broken.getStatus()).rejects.toMatchObject({ code: 'ENGINE_BAD_RESPONSE' });
  });

  it('maps structured bridge errors to the shared error model', async () => {
    const api = createDesktopApi(async () => {
      throw { code: 'ENGINE_STATE_MISSING', message: 'keine Zustandsdatei', requestId: null };
    });
    await expect(api.getStatus()).rejects.toMatchObject({
      code: 'ENGINE_STATE_MISSING',
      retryable: true,
      userMessage: 'Die Engine läuft nicht oder hat keine Verbindungsdaten hinterlegt.',
    });
  });

  it('validates config requests locally and requires a confirmed next revision', async () => {
    let calls = 0;
    const api = createDesktopApi(async (command) => {
      calls += 1;
      if (command === 'engine_save_config') return envelope({ config: sampleConfig(2) });
      return null;
    });
    await expect(api.saveConfig({ expectedRevision: 0, values: { general: { language: 'fr' } } } as never)).rejects.toMatchObject({ code: 'CONFIG_VALIDATION' });
    expect(calls).toBe(0);
    const input = { general: { language: 'en' as const, minimizeToTray: true, startEngineWithUi: false as const }, modules: { enabledIds: [] }, appearance: { scheme: 'Galaxy' as const, motion: true } };
    await expect(api.saveConfig({ expectedRevision: 0, values: input })).rejects.toMatchObject({ code: 'ENGINE_BAD_RESPONSE' });
    expect(calls).toBe(1);
  });

  it('validates native window activity and rejects malformed payloads', async () => {
    const activity = await createDesktopApi(async () => ({ minimized: false, visible: true, focused: false, hidden: false })).getWindowActivity();
    expect(activity).toEqual({ minimized: false, visible: true, focused: false, hidden: false });
    expect(() => WindowActivitySchema.parse({ minimized: true, visible: true })).toThrow();
    await expect(createDesktopApi(async () => ({ minimized: true, visible: 'yes' })).getWindowActivity()).rejects.toMatchObject({ code: 'ENGINE_BAD_RESPONSE' });
  });

  it('rejects invalid test events and missing shutdown confirmations before invoking Rust', async () => {
    let calls = 0;
    const api = createDesktopApi(async () => { calls += 1; return null; });
    await expect(api.sendTestEvent('role.delete' as never)).rejects.toMatchObject({ code: 'TEST_EVENT_INVALID' });
    await expect(api.stopTestEngine('ja')).rejects.toMatchObject({ code: 'SHUTDOWN_CONFIRMATION_REQUIRED' });
    expect(calls).toBe(0);
  });
});
