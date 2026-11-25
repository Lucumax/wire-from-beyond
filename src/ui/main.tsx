import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/500.css';
import '@fontsource/newsreader/600.css';
import '@fontsource/newsreader/400-italic.css';
import '@fontsource/courier-prime/700.css';
import './styles/tokens.css';
import './styles/app.css';
import { App } from './App';
import { parseScene } from './state/scenes';

// The clock is read once, here, and injected into the core (tech.md).
const instant = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App instant={instant} scene={parseScene(window.location.search)} />
    </StrictMode>,
  );
}
