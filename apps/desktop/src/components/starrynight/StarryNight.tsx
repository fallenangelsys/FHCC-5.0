/**
 * P04-05 – StarryNight-Hintergrund als gekapselte React-Komponente.
 *
 * Der ThemeProvider bleibt alleinige Autorität für Scheme und effektive
 * Bewegung. Diese Komponente beobachtet nur die daraus abgeleiteten Werte und
 * hält genau eine Controller-Instanz; StrictMode und Rerender erzeugen keine
 * doppelten Hintergründe.
 */
import { useEffect, useRef } from 'react';
import { useApi } from '../../state/context.js';
import { useTheme } from '../../state/ThemeProvider.js';
import { StarryNightController } from './controller.js';

export function StarryNight() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<StarryNightController | null>(null);
  const theme = useTheme();
  const api = useApi();

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return undefined;
    const controller = new StarryNightController({
      root,
      canvas,
      scheme: theme.scheme,
      motion: theme.effectiveMotion,
      doc: root.ownerDocument,
      win: root.ownerDocument.defaultView ?? window,
    });
    controllerRef.current = controller;
    controller.start();
    let disposed = false;
    let unlisten: (() => void) | null = null;
    let eventSeen = false;
    const applyActivity = (activity: { hidden: boolean }) => {
      if (disposed) return;
      controller.setNativeWindowHidden(activity.hidden);
    };
    // Initialzustand und Folgeereignisse kommen aus derselben nativen Quelle.
    // Ein bereits eingetroffenes Ereignis hat Vorrang vor der Startantwort.
    api.subscribeWindowActivity((activity) => {
      eventSeen = true;
      applyActivity(activity);
    }).then((stop) => {
      if (disposed) stop();
      else unlisten = stop;
    }).catch(() => {
      // Ohne Tauri-Brücke (z. B. Browserprüfung) bleibt die WebView-Sichtbarkeit.
    });
    api.getWindowActivity().then((activity) => {
      if (!eventSeen) applyActivity(activity);
    }).catch(() => {
      // Startzustand wird dann über WebView-Sichtbarkeit abgedeckt.
    });
    return () => {
      disposed = true;
      if (unlisten) unlisten();
      unlisten = null;
      controller.destroy();
      if (controllerRef.current === controller) controllerRef.current = null;
    };
    // Nur beim Mounten wird eine Instanz erzeugt; Theme/Bewegung laufen über
    // die nachfolgenden Effekte, damit kein doppelter Lebenszyklus entsteht.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.setScheme(theme.scheme);
  }, [theme.scheme]);

  useEffect(() => {
    controllerRef.current?.setMotion(theme.effectiveMotion);
  }, [theme.effectiveMotion]);

  // `prefers-reduced-motion` wird über effectiveMotion abgedeckt; ein
  // zusätzliches Abhängigkeitsobjekt ist nicht nötig und würde den Controller
  // unnötig neu aufbauen. Der Wert reducedMotion ist hier nur Dokumentation.
  void theme.reducedMotion;

  return (
    <div
      id="sky"
      className="sky"
      aria-hidden="true"
      ref={rootRef}
      data-sky-paused="false"
      data-meteor-state="off"
      data-canvas-state="pending"
      data-native-window-hidden="false"
      data-webview-hidden="false"
    >
      <canvas className="starrynight-stars" ref={canvasRef} />
    </div>
  );
}
