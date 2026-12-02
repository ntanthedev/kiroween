// PLACEHOLDER (case-engine task 3.8): the UI spec replaces this screen. The
// text is hard-coded English developer text on purpose: the locales stay empty
// until task 5.2, and the error screen must not depend on locale data, since it
// is shown exactly when the Case_Data (and so the text setup) may be broken.
import { useSyncExternalStore } from 'react';
import { getPhase, type EngineStore, type ValidationIssue } from '../engine';
import type { ComposeResult } from './compose';

export function App({ result }: { result: ComposeResult }) {
  return result.ok ? <OkScreen store={result.ui.store} /> : <ErrorScreen issues={result.issues} />;
}

/** The Case_Data was rejected: list every issue and start no Run (R1.6). */
function ErrorScreen({ issues }: { issues: ValidationIssue[] }) {
  return (
    <main>
      <h1>Case data failed validation</h1>
      <ul>
        {issues.map((issue, index) => (
          <li key={index}>
            <code>{issue.path.join('.')}</code>: {issue.message}
          </li>
        ))}
      </ul>
    </main>
  );
}

/** The Engine is running: show the current Phase read from the shared store. */
function OkScreen({ store }: { store: EngineStore }) {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  return (
    <main>
      <h1>ok</h1>
      <p>
        Phase: <code>{getPhase(state)}</code>
      </p>
    </main>
  );
}
