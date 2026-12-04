import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { createStore, getDebrief, getPreferences, setLanguage } from '../../engine';
import { reachAct4 } from '../../engine/__fixtures__/reach';
import { t } from '../../locales/ui';
import { uiEn } from '../../locales/ui.en';
import { uiVi } from '../../locales/ui.vi';
import { FLASHBACK_UI_KEYS } from '../flashback/uiKeys';
import { RuleCardButton } from './RuleCardButton';
import type { ExportRuleCardDeps, ExportRuleCardResult } from './ruleCard/export';
import {
  RULE_CARD_FONT_FAMILY,
  RULE_CARD_FONT_URL,
  createRuleCardFont,
  type FontFaceLike,
} from './ruleCard/font';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setupAct4() {
  const store = createStore(reachAct4({ choice: 'CHOICE_C' }));
  const debrief = getDebrief(store.getState());
  if (debrief === null) throw new Error('expected debrief in ACT4');
  return { store, ruleCardKeys: debrief.ruleCardKeys };
}

describe('RuleCardButton', () => {
  test('renders localized label and exports once per click with current Language rule texts and 0 dispatches', async () => {
    const { store, ruleCardKeys } = setupAct4();
    const dispatchSpy = vi.spyOn(store, 'dispatch');
    const calls: { language: string; title: string; rules: readonly string[]; family: string }[] = [];

    const exporter = vi.fn(async (deps: ExportRuleCardDeps): Promise<ExportRuleCardResult> => {
      const language = deps.getLanguage();
      const content = deps.getContent(language);
      calls.push({ language, title: content.title, rules: content.rules, family: deps.font.family });
      return { status: 'downloaded', fileName: `family-rule-card-${language.toLowerCase()}.png` };
    });

    render(<RuleCardButton store={store} ruleCardKeys={ruleCardKeys} exporter={exporter} />);

    const button = screen.getByTestId('debrief-download-rule-card');
    expect(button.textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefDownload]);
    expect(screen.queryByTestId('debrief-rule-card-error')).toBeNull();

    fireEvent.click(button, { detail: 1 });
    await waitFor(() => expect(exporter).toHaveBeenCalledTimes(1));

    expect(calls[0]).toEqual({
      language: 'VI',
      title: t('VI', FLASHBACK_UI_KEYS.debriefHeading),
      rules: ruleCardKeys.map((key) => t('VI', key)),
      family: RULE_CARD_FONT_FAMILY,
    });
    expect(dispatchSpy).not.toHaveBeenCalled();

    // Switch Language to EN and download again.
    act(() => store.dispatch(setLanguage('EN')));
    expect(getPreferences(store.getState()).language).toBe('EN');
    expect(button.textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefDownload]);

    fireEvent.click(button, { detail: 1 });
    await waitFor(() => expect(exporter).toHaveBeenCalledTimes(2));

    expect(calls[1]).toEqual({
      language: 'EN',
      title: t('EN', FLASHBACK_UI_KEYS.debriefHeading),
      rules: ruleCardKeys.map((key) => t('EN', key)),
      family: RULE_CARD_FONT_FAMILY,
    });
  });

  test('activates once on Enter or Space, ignores key repeat, multi-click detail > 1, and overlapping clicks', async () => {
    const { store, ruleCardKeys } = setupAct4();
    const gate = deferred<ExportRuleCardResult>();
    const exporter = vi.fn(() => gate.promise);

    render(<RuleCardButton store={store} ruleCardKeys={ruleCardKeys} exporter={exporter} />);
    const button = screen.getByTestId('debrief-download-rule-card');

    // Multi-click (second click of double click) and repeat keydown do nothing.
    fireEvent.click(button, { detail: 2 });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    fireEvent.keyDown(button, { key: ' ', repeat: true });
    expect(exporter).toHaveBeenCalledTimes(0);

    // Enter starts one export; overlapping click & Space while in-flight are ignored.
    fireEvent.keyDown(button, { key: 'Enter', repeat: false });
    fireEvent.click(button, { detail: 1 });
    fireEvent.keyDown(button, { key: ' ', repeat: false });
    expect(exporter).toHaveBeenCalledTimes(1);

    await act(async () => {
      gate.resolve({ status: 'downloaded', fileName: 'family-rule-card-vi.png' });
      await gate.promise;
    });

    // Once settled, Space triggers a new export.
    exporter.mockResolvedValueOnce({ status: 'downloaded', fileName: 'family-rule-card-vi.png' });
    fireEvent.keyDown(button, { key: ' ', repeat: false });
    await waitFor(() => expect(exporter).toHaveBeenCalledTimes(2));
  });

  test('shows ui.debrief.cardError on failure, updates it on Language switch, and clears on retry success', async () => {
    const { store, ruleCardKeys } = setupAct4();
    const exporter = vi
      .fn<(deps: ExportRuleCardDeps) => Promise<ExportRuleCardResult>>()
      .mockResolvedValueOnce({ status: 'error', reason: 'font' })
      .mockResolvedValueOnce({ status: 'downloaded', fileName: 'family-rule-card-en.png' });

    render(<RuleCardButton store={store} ruleCardKeys={ruleCardKeys} exporter={exporter} />);
    const button = screen.getByTestId('debrief-download-rule-card');

    fireEvent.click(button, { detail: 1 });
    const alert = await screen.findByTestId('debrief-rule-card-error');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert.textContent).toBe(uiVi[FLASHBACK_UI_KEYS.debriefCardError]);

    act(() => store.dispatch(setLanguage('EN')));
    expect(screen.getByTestId('debrief-rule-card-error').textContent).toBe(uiEn[FLASHBACK_UI_KEYS.debriefCardError]);

    // Retry succeeds and clears the error.
    fireEvent.click(button, { detail: 1 });
    await waitFor(() => expect(screen.queryByTestId('debrief-rule-card-error')).toBeNull());
  });

  test('does not show an error when an export is discarded due to a Run change', async () => {
    const { store, ruleCardKeys } = setupAct4();
    const exporter = vi.fn(async (): Promise<ExportRuleCardResult> => ({ status: 'discarded' }));

    render(<RuleCardButton store={store} ruleCardKeys={ruleCardKeys} exporter={exporter} />);
    fireEvent.click(screen.getByTestId('debrief-download-rule-card'), { detail: 1 });

    await waitFor(() => expect(exporter).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId('debrief-rule-card-error')).toBeNull();
  });
});

describe('createRuleCardFont', () => {
  test('loads the bundled font once via FontFace, adds it to fontSet, and retries after rejection', async () => {
    expect(RULE_CARD_FONT_URL.length).toBeGreaterThan(0);

    const added: FontFaceLike[] = [];
    const created: { family: string; source: string; descriptors?: FontFaceDescriptors }[] = [];
    let shouldFail = true;

    const loader = createRuleCardFont({
      family: RULE_CARD_FONT_FAMILY,
      url: '/assets/PlusJakartaSans-Variable.ttf',
      fontSet: {
        add(face) {
          added.push(face);
        },
      },
      createFontFace(family, source, descriptors) {
        created.push({ family, source, descriptors });
        const face: FontFaceLike = {
          async load() {
            if (shouldFail) throw new Error('decode failed');
            return face;
          },
        };
        return face;
      },
    });

    // First attempt fails -> nothing added to fontSet, cache cleared.
    await expect(loader.load()).rejects.toThrow(/decode failed/);
    expect(added).toHaveLength(0);

    // Retry succeeds -> added once and cached across subsequent calls.
    shouldFail = false;
    await loader.load();
    await loader.load();
    expect(created).toHaveLength(2);
    expect(created[1]?.source).toBe('url("/assets/PlusJakartaSans-Variable.ttf")');
    expect(added).toHaveLength(1);
  });
});
