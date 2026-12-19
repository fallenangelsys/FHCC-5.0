import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';
import type { AsyncResource } from '@fhcc5/diagnostics';
import { normalizeUnknownError } from '@fhcc5/diagnostics';

/**
 * Lädt eine Ressource mit Generationsschutz: verspätete Antworten älterer
 * Anfragen werden kontrolliert verworfen. Fehlende Daten bleiben Fehler oder
 * „unbekannt“ und werden nie als Erfolg/0 dargestellt.
 */
export function useResource<T>(
  loader: () => Promise<T>,
  deps: DependencyList,
  enabled: boolean,
): { resource: AsyncResource<T>; reload: () => void } {
  const [resource, setResource] = useState<AsyncResource<T>>(
    enabled ? { state: 'loading', previous: null } : { state: 'unknown', reason: 'Engine nicht erreichbar' },
  );
  const [nonce, setNonce] = useState(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const generation = useRef(0);

  useEffect(() => {
    const gen = ++generation.current;
    if (!enabled) {
      setResource({ state: 'unknown', reason: 'Engine nicht erreichbar' });
      return;
    }
    setResource((prev) => {
      if (prev.state === 'ready' || prev.state === 'stale') return prev;
      return { state: 'loading', previous: null };
    });
    let cancelled = false;
    void (async () => {
      try {
        const data = await loaderRef.current();
        if (cancelled || gen !== generation.current) return;
        setResource({ state: 'ready', data, receivedAt: new Date().toISOString() });
      } catch (error) {
        if (cancelled || gen !== generation.current) return;
        const structured = normalizeUnknownError(error, 'ENGINE_BAD_RESPONSE');
        setResource((prev) => ({
          state: 'error',
          error: structured,
          data: prev.state === 'ready' || prev.state === 'stale' ? prev.data : null,
          receivedAt: prev.state === 'ready' || prev.state === 'stale' ? prev.receivedAt : null,
        }));
      }
    })();
    return () => {
      cancelled = true;
      generation.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, nonce, ...deps]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { resource, reload };
}
