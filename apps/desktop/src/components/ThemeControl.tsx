/**
 * P04-03 – Theme-Auswahlfeld „Design“ und Bewegungsschalter „Animation an/aus“.
 * Bedient ausschließlich die zentrale Konfiguration über ThemeProvider.
 * Bei Speicherfehlern wird die gespeicherte Darstellung nicht als erfolgreich
 * übernommen; die Meldung bleibt sichtbar.
 */
import { useState } from 'react';
import { THEME_SCHEMES, type ThemeScheme } from '@fhcc5/contracts';
import { normalizeUnknownError, type StructuredError } from '@fhcc5/diagnostics';
import { ErrorNotice } from './ui.js';
import { SCHEME_LABELS, useTheme } from '../state/ThemeProvider.js';

export function ThemeControl() {
  const theme = useTheme();
  const [saveError, setSaveError] = useState<StructuredError | null>(null);

  const canSave = theme.configStatus === 'ready' && Boolean(theme.configDoc) && !theme.saving;

  async function changeScheme(next: ThemeScheme) {
    if (!canSave || next === theme.scheme) return;
    setSaveError(null);
    try {
      await theme.saveAppearance({ scheme: next, motion: theme.motionPreference });
    } catch (error) {
      setSaveError(normalizeUnknownError(error));
    }
  }

  async function toggleMotion() {
    if (!canSave || theme.reducedMotion) return;
    setSaveError(null);
    try {
      await theme.saveAppearance({ scheme: theme.scheme, motion: !theme.motionPreference });
    } catch (error) {
      setSaveError(normalizeUnknownError(error));
    }
  }

  const unavailable = theme.configStatus === 'unavailable';
  const loading = theme.configStatus === 'loading';
  const failed = theme.configStatus === 'error';
  const disabled = !canSave;

  return (
    <div className="theme-control" aria-label="Darstellung">
      <button
        type="button"
        id="motion-toggle"
        className="motion-toggle"
        aria-pressed={theme.effectiveMotion}
        disabled={disabled || theme.reducedMotion}
        title={theme.reducedMotion ? 'Systemeinstellung: reduzierte Bewegung' : 'Animation an oder aus (dauerhaft gespeichert)'}
        onClick={() => { void toggleMotion(); }}
      >
        Animation {theme.effectiveMotion ? 'an' : 'aus'}
      </button>
      <span className="theme-field">
        <label htmlFor="theme">Design</label>
        <select
          id="theme"
          aria-label="StarryNight-Design auswählen"
          value={theme.scheme}
          disabled={disabled}
          onChange={(e) => {
            const next = THEME_SCHEMES.find((name) => name === e.target.value);
            if (next) void changeScheme(next);
          }}
        >
          {THEME_SCHEMES.map((name) => (
            <option key={name} value={name}>{SCHEME_LABELS[name]}</option>
          ))}
        </select>
      </span>
      {theme.reducedMotion ? <span className="theme-note">Systemeinstellung: reduzierte Bewegung</span> : null}
      {unavailable && !theme.configDoc ? <span className="theme-note" role="status">Standarddesign (Konfiguration nicht erreichbar)</span> : null}
      {unavailable && theme.configDoc ? (
        <span className="theme-note" role="status">Zuletzt bestätigtes Design – derzeit nicht überprüfbar (Konfiguration nicht erreichbar). Speichern gesperrt.</span>
      ) : null}
      {loading && theme.configDoc ? (
        <span className="theme-note" role="status">Konfiguration wird überprüft – Speichern gesperrt.</span>
      ) : null}
      {failed ? (
        <span className="theme-note theme-note-error" role="alert">
          Darstellung konnte nicht geladen werden.{' '}
          <button type="button" onClick={theme.reloadConfig}>Neu laden</button>
        </span>
      ) : null}
      {saveError ? (
        <div className="theme-error">
          <ErrorNotice error={saveError} />
          {saveError.code === 'CONFIG_CONFLICT' ? (
            <button type="button" onClick={theme.reloadConfig}>Aktuellen Stand neu laden</button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
