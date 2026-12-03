// Vite entry: composes the app once and mounts it.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './app/app.css';
import { composeApp } from './app/compose';

// Module top level, never inside a component: StrictMode renders components
// twice in development, which would create a second store (R18.11).
const result = composeApp();

const root = document.getElementById('root');
if (root === null) throw new Error('index.html has no #root element to mount the app into.');

createRoot(root).render(
  <StrictMode>
    <App result={result} />
  </StrictMode>,
);
