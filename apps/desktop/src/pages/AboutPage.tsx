import { formatDateTime } from '@fhcc5/shared';
import { useEngine } from '../state/EngineProvider.js';
import { ErrorNotice, UnknownValue } from '../components/ui.js';

export function AboutPage() {
  const { appInfo } = useEngine();
  const info = appInfo.state === 'ready' ? appInfo.data : null;
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Phase 03 – Anwendungsarchitektur und technisches Fundament</p>
          <h1>Über diese technische Vorschau</h1>
          <p className="lead">Eigenständige FHCC-5.0-Tauri-Anwendung mit React/TypeScript-Frontend und isolierter synthetischer Test-Engine. Keine produktive FHCC-Installation, keine Discord-Integration, keine Designabnahme.</p>
        </div>
      </header>
      <section className="panel">
        <h2>Versionen</h2>
        {appInfo.state === 'error' ? <ErrorNotice error={appInfo.error} /> : null}
        <dl className="kv">
          <dt>Anwendungsversion</dt><dd>{info ? info.appVersion : <UnknownValue />}</dd>
          <dt>Protokollversion</dt><dd>{info ? `v${info.protocolVersion}` : <UnknownValue />}</dd>
          <dt>Plattform</dt><dd>{info ? info.platform : <UnknownValue />}</dd>
          <dt>Testvorschau</dt><dd>{info ? (info.testPreview ? 'Ja – technische Testoberfläche' : 'Nein') : <UnknownValue />}</dd>
          <dt>Build-Stand</dt><dd>{formatDateTime(import.meta.env.VITE_BUILD_TIME as string | undefined)}</dd>
        </dl>
      </section>
      <section className="panel">
        <h2>Architekturgrenzen</h2>
        <ul>
          <li>Desktop-Client: Rust und Tauri 2; alle nativen Funktionen und die Engine-Verbindung laufen über die Rust-Schale.</li>
          <li>Frontend: React und TypeScript; kein direkter Netzwerk-, Dateisystem-, Shell- oder SQL-Zugriff.</li>
          <li>Engine: bestehende Node.js-/Discord.js-Grundlage; in Phase 03 ausschließlich als synthetische Test-Engine ohne Discord-Verbindung.</li>
          <li>Halo/KI, produktive Datenbanken, Migration und die 33 Fachmodule sind nicht Teil dieser Phase.</li>
          <li>Die Gestaltung ist bewusst eine schlichte technische Testoberfläche; das endgültige Design folgt in Phase 04.</li>
        </ul>
      </section>
    </div>
  );
}
