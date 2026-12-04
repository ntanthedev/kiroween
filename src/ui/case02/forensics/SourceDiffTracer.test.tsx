import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { case02, validateCase02Data } from '../../../cases';
import {
  acceptCase02,
  createCase02Engine,
  createCase02Store,
  getCase02CollectedEvidence,
  selectCase02,
  setCase02Language,
  type Case02Store,
} from '../../../engine/case02';
import { case02En } from '../../../locales/case02.en';
import { case02Vi } from '../../../locales/case02.vi';
import { SourceDiffTracer } from './SourceDiffTracer';

function setupTracer(language: 'EN' | 'VI' = 'EN'): Case02Store {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  const store = createCase02Store(engine.state);
  store.dispatch(setCase02Language(language));
  store.dispatch(selectCase02());
  store.dispatch(acceptCase02());
  return store;
}

describe('SourceDiffTracer (OBJ_04 E6, R12.6, R16.3, R16.4)', () => {
  test('highlights shared "According to the announcement…" clause and verifies dissolved Westbridge Support LLC in either order', () => {
    const store = setupTracer('EN');
    const { unmount } = render(<SourceDiffTracer case02Store={store} />);

    expect(screen.getByTestId('simulated-dossier-badge').textContent).toBe(
      'Simulated dossier material',
    );
    expect(screen.getByTestId('case02-e6-article-1').getAttribute('data-highlighted')).toBe(
      'false',
    );

    // Check dissolved LLC first -> E6 not yet collected
    fireEvent.click(screen.getByTestId('case02-e6-check-business'));
    expect(getCase02CollectedEvidence(store.getState())).toEqual([]);

    // Highlight shared press-release clause -> collects E6
    fireEvent.click(screen.getByTestId('case02-e6-trace-articles'));
    expect(screen.getByTestId('case02-e6-article-1').getAttribute('data-highlighted')).toBe('true');
    expect(screen.getByTestId('case02-e6-article-2').getAttribute('data-highlighted')).toBe('true');
    expect(screen.getByTestId('case02-e6-shared-clause').textContent).toContain(
      'According to the announcement',
    );
    expect(getCase02CollectedEvidence(store.getState())).toEqual(['E6']);

    unmount();

    // Reopen restores both checkmarks
    render(<SourceDiffTracer case02Store={store} />);
    expect(screen.getByTestId('case02-e6-trace-articles').getAttribute('data-checked')).toBe(
      'true',
    );
    expect(screen.getByTestId('case02-e6-check-business').getAttribute('data-checked')).toBe(
      'true',
    );
  });
});
