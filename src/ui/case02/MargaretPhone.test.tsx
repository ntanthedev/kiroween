import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { case02, validateCase02Data } from '../../cases';
import {
  acceptCase,
  createStore,
  selectCase,
  setLanguage,
  startGame,
  type EngineStore,
} from '../../engine';
import { freshEngineForTest } from '../../engine/__fixtures__/reach';
import {
  acceptCase02,
  checkNotebookEntry,
  createCase02Engine,
  createCase02Store,
  getCase02CollectedEvidence,
  selectCase02,
  setCase02Language,
  type Case02Event,
  type Case02Store,
} from '../../engine/case02';
import { createInteractionChannel, type PointerLockPort } from '../../interaction/channel';
import { case02En } from '../../locales/case02.en';
import { case02Vi } from '../../locales/case02.vi';
import { MantelKeepsakeOverlay } from './overlays/MantelKeepsakeOverlay';
import { MargaretPhone } from './overlays/MargaretPhone';

function setupPhone(language: 'EN' | 'VI' = 'EN') {
  const validation = validateCase02Data(case02, { vi: case02Vi, en: case02En });
  const engine = createCase02Engine(validation);
  if (!engine.ok) throw new Error('createCase02Engine failed');
  const case02Store: Case02Store = createCase02Store(engine.state);
  case02Store.dispatch(setCase02Language(language));
  case02Store.dispatch(selectCase02());
  case02Store.dispatch(acceptCase02());

  const events: Case02Event[] = [];
  case02Store.subscribeEvents((ev) => events.push(ev));

  const bridgeStore: EngineStore = createStore(freshEngineForTest());
  bridgeStore.dispatch(startGame());
  bridgeStore.dispatch(selectCase('case_01_dem_xe_so'));
  bridgeStore.dispatch(acceptCase());
  bridgeStore.dispatch(setLanguage(language));

  const port: PointerLockPort = {
    request: vi.fn<() => void>(),
    exit: vi.fn<() => void>(),
  };
  const { channel } = createInteractionChannel(bridgeStore, port);
  return { case02Store, bridgeStore, channel, port, events };
}

describe('MargaretPhone & CrossMatchWidget (OBJ_05, R13.1-R13.4, C2A/3.2)', () => {
  test('opens unlocked with 5 apps, restores focus on Back, completes E3 + C2_SCARE_03 via CrossMatchWidget, and mounts MargaretEmilyPortraitArt with zero duplicate IDs', async () => {
    const { case02Store, bridgeStore, channel, events } = setupPhone('EN');
    channel.overlay.set('PHONE');

    const { container } = render(
      <>
        <MargaretPhone case02Store={case02Store} bridgeStore={bridgeStore} channel={channel} />
        <MantelKeepsakeOverlay
          case02Store={case02Store}
          bridgeStore={bridgeStore}
          channel={channel}
        />
      </>,
    );

    const phone = screen.getByTestId('case02-phone');
    expect(phone.textContent).toContain('20:45');

    // Open Recents -> CrossMatchWidget shows 19:14 (26m 18s) outgoing call to +1 (800) 555-0194
    fireEvent.click(screen.getByTestId('case02-phone-app-recents'));
    expect(screen.getByTestId('case02-phone-app-view-recents')).toBeTruthy();
    const widget = screen.getByTestId('case02-cross-match-widget');
    expect(widget.textContent).toContain('19:14');
    expect(widget.textContent).toContain('26m 18s');
    expect(widget.textContent).toContain('+1 (800) 555-0194');

    fireEvent.click(screen.getByTestId('case02-obj05-check-call'));
    expect(screen.getByTestId('case02-cross-match-status').getAttribute('data-status')).toBe(
      'pending',
    );

    // Pair with OBJ_01 notebook -> collects E3 + emits C2_SCARE_03
    act(() => {
      case02Store.dispatch(checkNotebookEntry());
    });
    expect(getCase02CollectedEvidence(case02Store.getState())).toEqual(['E3']);
    expect(events.some((e) => e.kind === 'C2_SCARE' && e.scare === 'C2_SCARE_03')).toBe(true);
    expect(screen.getByTestId('case02-cross-match-status').getAttribute('data-status')).toBe(
      'matched',
    );

    // Back button returns to Home Grid and restores focus to Recents tile
    fireEvent.click(screen.getByTestId('case02-phone-back'));
    await act(async () => {
      await Promise.resolve();
    });
    expect(document.activeElement).toBe(screen.getByTestId('case02-phone-app-recents'));
    expect(screen.getByTestId('case02-phone-recents-checked').textContent).toContain('E3');

    // Messages ($48,500 SMS), Voicemail (no scammer audio), Contacts, Photos (portrait SVG)
    fireEvent.click(screen.getByTestId('case02-phone-app-messages'));
    expect(screen.getByTestId('case02-phone-app-view-messages').textContent).toContain('$48,500');
    fireEvent.click(screen.getByTestId('case02-phone-back'));

    fireEvent.click(screen.getByTestId('case02-phone-app-voicemail'));
    expect(screen.getByTestId('case02-phone-app-view-voicemail').textContent).toContain('19:58');
    fireEvent.click(screen.getByTestId('case02-phone-back'));

    fireEvent.click(screen.getByTestId('case02-phone-app-contacts'));
    expect(screen.getByTestId('case02-phone-app-view-contacts').textContent).toContain('Emily');
    fireEvent.click(screen.getByTestId('case02-phone-back'));

    fireEvent.click(screen.getByTestId('case02-phone-app-photos'));
    const phoneSvg = within(screen.getByTestId('case02-phone-portrait')).getByRole('img');
    expect(phoneSvg.getAttribute('aria-label')).toBe(case02En['case02.obj03.portraitAlt']);

    // Simultaneous mount with MantelKeepsakeOverlay produces zero duplicate DOM IDs
    const ids = [...container.querySelectorAll('[id]')].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
