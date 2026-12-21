import { useEffect } from 'react';
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ApiContext, useApi } from './state/context.js';
import { EngineProvider, useEngine } from './state/EngineProvider.js';
import { createDesktopApi, type DesktopApi } from './api/desktop.js';
import { ErrorBoundary } from './components/ErrorBoundary.js';
import { WindowControls } from './components/WindowControls.js';
import { ThemeControl } from './components/ThemeControl.js';
import { StarryNight } from './components/starrynight/StarryNight.js';
import { ThemeProvider } from './state/ThemeProvider.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { ModuleDetailPage, ModulesPage } from './pages/ModulesPage.js';
import { DiagnosticsPage } from './pages/DiagnosticsPage.js';
import { SettingsPage } from './pages/SettingsPage.js';
import { AboutPage } from './pages/AboutPage.js';
import { ComponentsPage } from './pages/ComponentsPage.js';

const NAV_ITEMS = [
  { to: '/', label: 'Systemzustand', end: true },
  { to: '/modules', label: 'Module', end: false },
  { to: '/diagnostics', label: 'Diagnose', end: false },
  { to: '/settings', label: 'Einstellungen', end: false },
  { to: '/components', label: 'Komponenten', end: false },
  { to: '/about', label: 'Über', end: false },
];

function NotFoundPage() {
  return (
    <div className="page">
      <h1>Seite nicht gefunden</h1>
      <p>Die angeforderte Ansicht existiert nicht.</p>
      <Link to="/">Zum Systemzustand</Link>
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const api = useApi();
  const { status, appInfo } = useEngine();
  // Test-Harness: meldet Bereitschaft erst nach der ersten Statusantwort
  // (Erfolg oder Fehler) und aktualisiert die Route bei jeder Navigation.
  useEffect(() => {
    if (status.state === 'loading') return;
    void api.markReady(location.pathname).catch(() => undefined);
  }, [status.state, api, location.pathname]);

  const versionLabel = appInfo.state === 'ready' ? `v${appInfo.data.appVersion}` : 'Version unbekannt';
  return (
    <>
      <StarryNight />
      <div className="app-shell">
      <a className="skip-link" href="#main-content">Zum Inhalt springen</a>
      <header className="app-header">
        <div className="brand-block">
          <strong>FHCC 5.0</strong>
          <span className="tag">Technische Vorschau · Phase 03</span>
        </div>
        <nav aria-label="Hauptnavigation" className="main-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <ThemeControl />
        <span className="version" title="Anwendungsversion">{versionLabel}</span>
      </header>
      <div className="test-banner" role="note">
        Technische Testoberfläche (Phase 03) – keine Designabnahme, keine Discord-Verbindung, keine produktiven Daten.
      </div>
      <main id="main-content" tabIndex={-1}>
        <ErrorBoundary key={location.pathname} scopeLabel={location.pathname}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/modules/:moduleId" element={<ModuleDetailPage />} />
            <Route path="/diagnostics" element={<DiagnosticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/components" element={<ComponentsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <div className="app-footer-panels">
        <WindowControls />
      </div>
      <footer className="app-footer">
        <span>FHCC 5.0 · Phase 03 · Technisches Fundament</span>
        <span>Keine produktive Nutzung · Lizenz nicht gewählt (UNLICENSED)</span>
      </footer>
      </div>
    </>
  );
}

/** Inhalt der Anwendung ohne Router – für Tests mit MemoryRouter verwendbar. */
export function AppContent() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}

export function App({ api = createDesktopApi() }: { api?: DesktopApi } = {}) {
  return (
    <ApiContext.Provider value={{ api }}>
      <EngineProvider api={api}>
        <HashRouter>
          <AppContent />
        </HashRouter>
      </EngineProvider>
    </ApiContext.Provider>
  );
}
