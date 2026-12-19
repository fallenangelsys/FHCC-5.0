/**
 * P04-03 – zentrale Theme- und Konfigurationsmechanik.
 *
 * Einzige Quelle für Darstellung und Animation ist die zentrale App-Konfiguration
 * (Schema v2, `appearance.scheme` / `appearance.motion`) über die bestehende
 * Engine-Konfigurationsschnittstelle. Kein localStorage, keine zweite Ablage.
 * Die CSS-Spiegelung setzt `data-fh-scheme` (Token-Paket) und `data-motion`
 * (Master-Mechanik). `prefers-reduced-motion` hat Vorrang vor dem gespeicherten
 * Bewegungswunsch; der Schalter ist dann gesperrt.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CONFIG_SCHEMA_VERSION,
  ConfigValuesSchema,
  THEME_SCHEMES,
  type Appearance,
  type ConfigDocument,
  type ConfigValues,
  type ThemeScheme,
} from '@fhcc5/contracts';
import { validateConfigValues } from '@fhcc5/configuration';
import { makeError, normalizeUnknownError, type StructuredError } from '@fhcc5/diagnostics';
import { useApi } from './context.js';
import { useEngine } from './EngineProvider.js';

export type ConfigStatus = 'loading' | 'ready' | 'error' | 'unavailable';

export interface ThemeContextValue {
  configDoc: ConfigDocument | null;
  configStatus: ConfigStatus;
  configError: StructuredError | null;
  reloadConfig: () => void;
  saving: boolean;
  saveValues: (values: ConfigValues, expectedRevision?: number) => Promise<ConfigDocument>;
  saveAppearance: (next: Appearance) => Promise<ConfigDocument>;
  scheme: ThemeScheme;
  motionPreference: boolean;
  effectiveMotion: boolean;
  reducedMotion: boolean;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('ThemeContext fehlt.');
  return ctx;
}

export function defaultAppearance(): Appearance {
  return { scheme: 'Base', motion: true };
}

function isThemeScheme(value: unknown): value is ThemeScheme {
  return typeof value === 'string' && (THEME_SCHEMES as readonly string[]).includes(value);
}

/** Sichtbare Bezeichnung wie im Master-Auswahlfeld. */
export const SCHEME_LABELS: Record<ThemeScheme, string> = {
  Base: 'Base',
  'Cotton-candy': 'Cotton Candy',
  Forest: 'Forest',
  Galaxy: 'Galaxy',
  Orange: 'Orange',
  Sky: 'Sky',
  Sunrise: 'Sunrise',
};

/** Prüft eine bereits geladene Darstellung (für defensive Anzeige). */
export function safeAppearance(input: unknown): Appearance {
  if (!input || typeof input !== 'object') return defaultAppearance();
  const raw = input as { scheme?: unknown; motion?: unknown };
  return {
    scheme: isThemeScheme(raw.scheme) ? raw.scheme : defaultAppearance().scheme,
    motion: typeof raw.motion === 'boolean' ? raw.motion : defaultAppearance().motion,
  };
}

function reducedMotionQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)');
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const { reachable, instanceEpoch } = useEngine();
  const [configDoc, setConfigDoc] = useState<ConfigDocument | null>(null);
  const [configStatus, setConfigStatus] = useState<ConfigStatus>('unavailable');
  // F3-NK-02: Bestätigte Engine-Instanz der geladenen Konfiguration. Weicht sie
  // von der aktuellen Instanz ab, gilt der Status sofort als 'loading'.
  const [validatedEpoch, setValidatedEpoch] = useState<number | null>(null);
  const validatedEpochRef = useRef<number | null>(null);
  const [configError, setConfigError] = useState<StructuredError | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [saving, setSaving] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const savingRef = useRef(false);
  const configRef = useRef<ConfigDocument | null>(null);
  // F3-AUD-03: Generationsschutz für Lade- und Speicheroperationen.
  // Jede neue Validierung, jeder Verbindungswechsel und jeder Instanzwechsel
  // erhöht die Generation; Antworten älterer Generationen werden verworfen.
  const operationGen = useRef(0);
  const epochRef = useRef(instanceEpoch);
  epochRef.current = instanceEpoch;
  const reachableRef = useRef(reachable);
  reachableRef.current = reachable;
  const statusRef = useRef<ConfigStatus>(configStatus);
  statusRef.current = configStatus;

  const reloadConfig = useCallback(() => {
    // F3-NK-02: Neuvalidierung sperrt Speichern sofort, auch vor dem nächsten Render.
    operationGen.current += 1;
    statusRef.current = 'loading';
    setConfigStatus('loading');
    setConfigError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  // Erststart/Neustart/Wiederverbindung: Konfiguration laden, sobald die lokale Engine erreichbar ist.
  useEffect(() => {
    const myGen = ++operationGen.current;
    const myEpoch = epochRef.current;
    if (!reachable) {
      // F3-AUD-04: Zuletzt bestätigtes Design bleibt in der laufenden Sitzung sichtbar,
      // gilt aber als nicht aktuell überprüfbar; Speichern ist gesperrt.
      setConfigStatus('unavailable');
      setConfigError(null);
      return undefined;
    }
    let cancelled = false;
    // Jede (Neu-)Validierung blockiert das Speichern, bis sie bestätigt abgeschlossen ist.
    setConfigStatus('loading');
    setConfigError(null);
    void (async () => {
      try {
        const doc = await api.getConfig();
        if (cancelled || operationGen.current !== myGen || !reachableRef.current) return;
        if (doc.schemaVersion !== CONFIG_SCHEMA_VERSION) {
          throw makeError('CONFIG_UNSUPPORTED_VERSION', `Nicht unterstützte Schema-Version: ${String(doc.schemaVersion)}`, { source: 'engine' });
        }
        // Ungültige Konfigurationswerte (z. B. unbekanntes Scheme) werden nicht als Darstellung übernommen.
        const parsed = ConfigValuesSchema.safeParse(doc.values);
        if (!parsed.success) {
          throw makeError('CONFIG_VALIDATION', 'Die geladene Konfiguration enthält ungültige Darstellungswerte.', { source: 'engine' });
        }
        configRef.current = doc;
        setConfigDoc(doc);
        setValidatedEpoch(myEpoch);
        validatedEpochRef.current = myEpoch;
        setConfigStatus('ready');
      } catch (error) {
        if (cancelled || operationGen.current !== myGen || !reachableRef.current) return;
        setConfigError(normalizeUnknownError(error, 'ENGINE_BAD_RESPONSE'));
        setConfigStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [api, reachable, instanceEpoch, reloadNonce]);

  // prefers-reduced-motion beobachten (Systemeinstellung hat Vorrang, ACC-08).
  useEffect(() => {
    const mq = reducedMotionQuery();
    const update = () => setReducedMotion(Boolean(mq?.matches));
    update();
    if (!mq) return undefined;
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(update);
      return () => mq.removeListener?.(update);
    }
    return undefined;
  }, []);

  // F3-NK-02: Effektiver Status sperrt Speichern in jedem Render, in dem die
  // aktuelle Engine-Instanz noch nicht bestätigt validiert ist (auch vor dem Effekt).
  const effectiveStatus: ConfigStatus = !reachable
    ? 'unavailable'
    : configStatus === 'ready'
      ? (validatedEpoch === instanceEpoch ? 'ready' : 'loading')
      : configStatus === 'unavailable'
        ? 'loading'
        : configStatus;
  statusRef.current = effectiveStatus;
  validatedEpochRef.current = validatedEpoch;

  const appearance = safeAppearance(configDoc?.values.appearance);
  const scheme = appearance.scheme;
  const motionPreference = appearance.motion;
  const effectiveMotion = motionPreference && !reducedMotion;

  // CSS-Spiegelung: Token-Paket liest data-fh-scheme, Motion-Mechanik data-motion.
  useEffect(() => {
    const root = document.documentElement;
    const prevScheme = root.dataset.fhScheme;
    const prevMotion = root.dataset.motion;
    root.dataset.fhScheme = scheme;
    root.dataset.motion = effectiveMotion ? 'on' : 'off';
    return () => {
      if (prevScheme === undefined) delete root.dataset.fhScheme;
      else root.dataset.fhScheme = prevScheme;
      if (prevMotion === undefined) delete root.dataset.motion;
      else root.dataset.motion = prevMotion;
    };
  }, [scheme, effectiveMotion]);

  const saveValues = useCallback(async (values: ConfigValues, expectedRevision?: number): Promise<ConfigDocument> => {
    const current = configRef.current;
    if (!current || statusRef.current !== 'ready' || !reachableRef.current || validatedEpochRef.current !== epochRef.current) {
      throw makeError('ENGINE_UNAVAILABLE', 'Konfiguration ist nicht bestätigt geladen; Speichern nicht möglich.', { source: 'ui' });
    }
    if (savingRef.current) {
      throw makeError('CONFIG_CONFLICT', 'Ein Speichervorgang läuft bereits.', { source: 'ui' });
    }
    const validation = validateConfigValues(values);
    if (!validation.ok) {
      throw makeError('CONFIG_VALIDATION', 'Konfigurationswerte sind ungültig.', { source: 'ui', details: validation.issues });
    }
    // F3-AUD-02: Entwürfe sind an ihre Ausgangsrevision gebunden; eine veraltete
    // Basis wird ausdrücklich als Konflikt abgewiesen und nie stillschweigend ersetzt.
    const targetRevision = expectedRevision ?? current.revision;
    if (targetRevision !== current.revision) {
      throw makeError('CONFIG_CONFLICT', `Der Entwurf basiert auf Revision ${targetRevision}, aktuell ist Revision ${current.revision}.`, {
        source: 'ui',
        details: { currentRevision: current.revision },
      });
    }
    savingRef.current = true;
    setSaving(true);
    const myGen = operationGen.current;
    const myEpoch = epochRef.current;
    try {
      const saved = await api.saveConfig({ expectedRevision: targetRevision, values: validation.value });
      // F3-AUD-03: Verspätete Antworten überholter Instanzen/Verbindungen dürfen
      // keinen aktuelleren Zustand überschreiben.
      if (operationGen.current !== myGen || epochRef.current !== myEpoch || !reachableRef.current || statusRef.current !== 'ready') {
        throw makeError('ENGINE_UNAVAILABLE', 'Die Speicherantwort gehört zu einer überholten Engine-Instanz oder Verbindung und wurde verworfen.', { source: 'engine' });
      }
      configRef.current = saved;
      setConfigDoc(saved);
      setConfigStatus('ready');
      setConfigError(null);
      return saved;
    } catch (error) {
      throw normalizeUnknownError(error);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [api]);

  const saveAppearance = useCallback(async (next: Appearance): Promise<ConfigDocument> => {
    const current = configRef.current;
    if (!current) {
      throw makeError('ENGINE_UNAVAILABLE', 'Design kann ohne geladene Konfiguration nicht gespeichert werden.', { source: 'ui' });
    }
    // Nur die Darstellung ändern; alle übrigen Werte bleiben unverändert.
    return saveValues({ ...current.values, appearance: next });
  }, [saveValues]);

  const value = useMemo<ThemeContextValue>(() => ({
    configDoc,
    configStatus: effectiveStatus,
    configError,
    reloadConfig,
    saving,
    saveValues,
    saveAppearance,
    scheme,
    motionPreference,
    effectiveMotion,
    reducedMotion,
  }), [configDoc, effectiveStatus, configError, reloadConfig, saving, saveValues, saveAppearance, scheme, motionPreference, effectiveMotion, reducedMotion]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
