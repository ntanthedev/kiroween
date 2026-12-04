// Vite entry: composes the app once and mounts it.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './app/app.css';
import { composeApp, syncDocumentLanguage } from './app/compose';
// Module top level, never inside a component: StrictMode renders components
// twice in development, which would create a second store (R18.11).
const result = composeApp();
// `lang` of the document follows the Language Preference from the first render
// and on every change (R25.5); index.html keeps `lang="en"` as the default
// until this runs. A rejected Case_Data has no store and keeps that default.
if (result.ok) syncDocumentLanguage(result.store, document.documentElement);
const root = document.getElementById('root');
if (root === null) throw new Error('index.html has no #root element to mount the app into.');
createRoot(root).render(
  <StrictMode>
    <App result={result} />
  </StrictMode>,
);
