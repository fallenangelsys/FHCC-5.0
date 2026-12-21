import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import '@fhcc5/design-tokens/tokens.css';
import './styles.css';
import './components/ui-kit/ui-kit.css';
import './components/starrynight/starrynight.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  document.body.textContent = 'FHCC 5.0 konnte nicht gestartet werden: Wurzelelement fehlt.';
} else {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
