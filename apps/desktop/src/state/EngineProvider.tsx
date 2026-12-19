import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { EngineStatusData } from '@fhcc5/contracts';
import {
  deriveStatusSnapshot,
  normalizeUnknownError,
  type AsyncResource,
  type EngineProcessState,
  type StatusSnapshot,
  type StructuredError,
} from '@fhcc5/diagnostics';
import type { AppInfo, DesktopApi } from '../api/desktop.js';
import { ApiContext } from './context.js';

export interface EngineContextValue {
  appInfo: AsyncResource<AppInfo>;
  status: AsyncResource<EngineStatusData>;
  engineError: StructuredError | null;
  snapshot: StatusSnapshot;
  nowMs: number;
  reachable: boolean;
  refreshStatus: () => void;
  reconnectCount: number;
  instanceEpoch: number;
}

export const EngineContext = createContext<EngineContextValue | null>(null);

export function useEngine(): EngineContextValue {
  const ctx = useContext(EngineContext);
  if (!ctx) throw new Error('EngineContext fehlt.');
  return ctx;
}

export interface EngineProviderProps {
  api?: DesktopApi;
  children: ReactNode;
  pollIntervalMs?: number;
  maxPollIntervalMs?: number;
  staleAfterMs?: number;
}

export function EngineProvider({
  api: apiOverride,
  children,
  pollIntervalMs = 2000,
  maxPollIntervalMs = 10_000,
  staleAfterMs = 10_000,
}: EngineProviderProps) {
  const contextApi = useContext(ApiContext);
  const api = apiOverride ?? contextApi?.api;
  if (!api) throw new Error('DesktopApi fehlt (ApiContext oder api-Prop).');
  const [appInfo, setAppInfo] = useState<AsyncResource<AppInfo>>({ state: 'loading', previous: null });
  const [status, setStatus] = useState<AsyncResource<EngineStatusData>>({ state: 'loading', previous: null });
  const [engineError, setEngineError] = useState<StructuredError | null>(null);
  const [receivedAt, setReceivedAt] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [reconnectCount, setReconnectCount] = useState(0);
  const [instanceEpoch, setInstanceEpoch] = useState(0);
  const generation = useRef(0);
  const lastInstanceId = useRef<string | null>(null);
  const hadError = useRef(false);

  const refreshStatus = useCallback(() => setRefreshNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const info = await api.getAppInfo();
        if (!cancelled) setAppInfo({ state: 'ready', data: info, receivedAt: new Date().toISOString() });
      } catch (error) {
        if (!cancelled) setAppInfo({ state: 'error', error: normalizeUnknownError(error, 'UI_BRIDGE_ERROR'), data: null, receivedAt: null });
      }
    })();
    return () => { cancelled = true; };
  }, [api]);

  // Statusabfrage mit fester Kadenz, begrenztem Backoff und Generationsschutz.
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let backoff = pollIntervalMs;
    const run = async () => {
      if (stopped) return;
      const gen = ++generation.current;
      try {
        const data = await api.getStatus();
        if (stopped || gen !== generation.current) return; // verspätete/veraltete Antwort verwerfen
        const stamp = new Date().toISOString();
        setStatus({ state: 'ready', data, receivedAt: stamp });
        setEngineError(null);
        setReceivedAt(stamp);
        if (hadError.current) {
          hadError.current = false;
          setReconnectCount((c) => c + 1);
        }
        if (lastInstanceId.current !== null && lastInstanceId.current !== data.instanceId) {
          setInstanceEpoch((e) => e + 1);
        }
        lastInstanceId.current = data.instanceId;
        backoff = pollIntervalMs;
        if (!stopped) timer = setTimeout(() => { void run(); }, pollIntervalMs);
      } catch (error) {
        if (stopped || gen !== generation.current) return;
        const structured = normalizeUnknownError(error, 'UI_BRIDGE_ERROR');
        hadError.current = true;
        setEngineError(structured);
        setStatus((prev) => {
          if (prev.state === 'ready') return { state: 'stale', data: prev.data, receivedAt: prev.receivedAt, reason: structured.userMessage };
          return { state: 'error', error: structured, data: null, receivedAt: null };
        });
        backoff = Math.min(maxPollIntervalMs, Math.max(pollIntervalMs, Math.round(backoff * 1.5)));
        if (!stopped) timer = setTimeout(() => { void run(); }, backoff);
      }
    };
    void run();
    return () => {
      stopped = true;
      generation.current += 1;
      if (timer) clearTimeout(timer);
    };
  }, [api, pollIntervalMs, maxPollIntervalMs, refreshNonce]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const snapshot = useMemo(() => {
    const data = status.state === 'ready' || status.state === 'stale' ? status.data : null;
    const activeEngine = engineError ? null : data;
    return deriveStatusSnapshot({
      engine: activeEngine,
      error: engineError,
      receivedAt: engineError ? receivedAt : status.state === 'ready' || status.state === 'stale' ? status.receivedAt : null,
      nowMs,
      maxAgeMs: staleAfterMs,
    });
  }, [status, engineError, receivedAt, nowMs, staleAfterMs]);

  const value: EngineContextValue = {
    appInfo,
    status,
    engineError,
    snapshot,
    nowMs,
    reachable: status.state === 'ready' && engineError === null && snapshot.engineProcess === 'running',
    refreshStatus,
    reconnectCount,
    instanceEpoch,
  };

  return (
    <ApiContext.Provider value={{ api }}>
      <EngineContext.Provider value={value}>{children}</EngineContext.Provider>
    </ApiContext.Provider>
  );
}
