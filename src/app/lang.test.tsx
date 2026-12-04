// R25.5: `lang` of the HTML document follows the Language Preference, at mount and on every change.
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { setLanguage } from '../engine';
import { App } from './App';
import { composeApp, syncDocumentLanguage, type ComposeResult } from './compose';

function composeOk(): Extract<ComposeResult, { ok: true }> {
  const result = composeApp();
  if (!result.ok) throw new Error('compose failed');
  return result;
}

afterEach(() => {
  document.documentElement.lang = '';
});

describe('document language (R25.5)', () => {
  test('is set from the Preference at mount, then follows every Language change', () => {
    const { store } = composeOk();
    const stop = syncDocumentLanguage(store, document.documentElement);
    expect(document.documentElement.lang).toBe('en');
    act(() => store.dispatch(setLanguage('VI')));
    expect(document.documentElement.lang).toBe('vi');
    act(() => store.dispatch(setLanguage('EN')));
    expect(document.documentElement.lang).toBe('en');
    stop();
  });

  test('stops following once the returned function is called', () => {
    const { store } = composeOk();
    const stop = syncDocumentLanguage(store, document.documentElement);
    stop();
    act(() => store.dispatch(setLanguage('VI')));
    expect(document.documentElement.lang).toBe('en');
  });

  test('the language buttons of the start menu change it through the real App', () => {
    const result = composeOk();
    const stop = syncDocumentLanguage(result.store, document.documentElement);
    render(<App result={result} />);
    expect(document.documentElement.lang).toBe('en');
    act(() => screen.getByTestId('settings-language-VI').click());
    expect(document.documentElement.lang).toBe('vi');
    act(() => screen.getByTestId('settings-language-EN').click());
    expect(document.documentElement.lang).toBe('en');
    stop();
  });
});
