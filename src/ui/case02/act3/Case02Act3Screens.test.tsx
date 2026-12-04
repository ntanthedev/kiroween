import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  getCase02LifecyclePhase,
  setCase02Language,
  setCase02ReduceEffects,
  type Case02PovChoice,
} from '../../../engine/case02';
import { createCase02PresentationHarness } from '../../../presentation/case02/__fixtures__/harness';
import { Case02Act3Screens, Case02PresentationProvider } from './Case02Act3Screens';

function renderAct3Harness() {
  const h = createCase02PresentationHarness();
  h.pressReconstruct();
  const utils = render(
    <Case02PresentationProvider
      store={h.store}
      contract={h.contractBundle.contract}
      controller={h.controller}
    >
      <Case02Act3Screens />
    </Case02PresentationProvider>,
  );
  return { ...h, ...utils };
}

describe('Case02Act3Screens (case-02-rewind-and-notebook/6.4)', () => {
  test('renders C2_SCARE_06 rewind (20:45 -> 19:12), persistent $48,500 disclaimer, 4-beat flow, pause/focus restore, and carryover/multi-click/repeat guards', () => {
    const h = renderAct3Harness();

    // First frame after Reconstruct: Case02RewindScreen @ 20:45, zero action buttons, no HUD bottom bar.
    expect(screen.getByTestId('case02-rewind-screen').getAttribute('data-step-id')).toBe(
      'cut',
    );
    expect(screen.getByTestId('case02-spin-clock').textContent).toBe('20:45');
    expect(screen.queryByTestId('case02-act3-continue')).toBeNull();
    expect(screen.queryByTestId('hud-bottom-bar')).toBeNull();

    // Mid-rewind spin & pause freeze
    act(() => {
      h.clock.advance(1800);
    });
    expect(screen.getByTestId('case02-rewind-screen').getAttribute('data-step-id')).toBe(
      'receipt_vanish',
    );
    expect(screen.getByTestId('case02-spin-clock').textContent).toBe('19:59');

    // Escape opens pause and freezes rewind clock across arbitrary advance
    fireEvent.keyDown(window, { code: 'Escape', key: 'Escape' });
    expect(h.contractBundle.contract.getPauseOpen()).toBe(true);
    expect(screen.getByTestId('case02-rewind-screen').getAttribute('data-status')).toBe(
      'held',
    );
    act(() => {
      h.clock.advance(5000);
    });
    expect(screen.getByTestId('case02-spin-clock').textContent).toBe('19:59');

    act(() => {
      h.contractBundle.pause.close();
      h.clock.advance(2400); // remaining 2400 ms -> 4200 ms rewind done -> beat1 starts!
    });

    // BEAT_1 (19:12): Ohio Daily Digest + $48,500 disclaimer; Continue disabled before 1200 ms.
    expect(screen.queryByTestId('case02-rewind-screen')).toBeNull();
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('BEAT_1');
    expect(screen.getByTestId('case02-act3').getAttribute('data-attention')).toBe('active');
    expect(screen.getByTestId('case02-act3-disclaimer').textContent).toContain('$48,500');
    expect(screen.getByTestId('case02-spin-clock').textContent).toBe('19:12');
    expect(screen.queryByTestId('case02-beat1-hijack-modal')).toBeNull();
    expect((screen.getByTestId('case02-act3-continue') as HTMLButtonElement).disabled).toBe(
      true,
    );

    act(() => {
      h.clock.advance(550); // hijack_lockup
    });
    expect(screen.getByTestId('case02-beat1-hijack-modal').textContent).toContain(
      '+1 (800) 555-0194',
    );

    act(() => {
      h.clock.advance(650); // ready @ 1200 ms
    });
    const beat1Continue = screen.getByTestId('case02-act3-continue') as HTMLButtonElement;
    expect(beat1Continue.disabled).toBe(false);

    // Focus restore across PauseMenu open -> close
    beat1Continue.focus();
    expect(document.activeElement).toBe(beat1Continue);
    act(() => {
      h.contractBundle.pause.open();
    });
    document.body.focus();
    act(() => {
      h.contractBundle.pause.close();
    });
    expect(document.activeElement).toBe(beat1Continue);

    // Advance to BEAT_2 (19:13)
    fireEvent.click(beat1Continue);
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('BEAT_2');
    expect(
      screen.getByTestId('case02-beat2-anchor-bookmark').getAttribute('data-revealed'),
    ).toBe('true');
    expect(
      screen.getByTestId('case02-beat2-anchor-emily').getAttribute('data-revealed'),
    ).toBe('false');

    act(() => {
      h.clock.advance(1250);
    });
    expect(
      screen.getByTestId('case02-beat2-anchor-emily').getAttribute('data-revealed'),
    ).toBe('true');
    fireEvent.click(screen.getByTestId('case02-act3-continue'));

    // DECISION (19:14): neutral heading focused; choices disabled before 450 ms choices_ready!
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('DECISION');
    expect(document.activeElement?.id).toBe('case02-decision-heading');
    const emilyBtn = screen.getByTestId('case02-pov-CALL_EMILY') as HTMLButtonElement;
    const popupBtn = screen.getByTestId('case02-pov-CALL_POPUP') as HTMLButtonElement;
    expect(emilyBtn.disabled).toBe(true);

    // Carryover click before 450 ms does nothing
    fireEvent.click(emilyBtn);
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('DECISION');

    act(() => {
      h.clock.advance(450);
    });
    expect(emilyBtn.disabled).toBe(false);

    // Live EN -> VI switch in DECISION keeps choicesReady intact
    act(() => {
      h.store.dispatch(setCase02Language('VI'));
      h.store.dispatch(setCase02ReduceEffects(true));
    });
    expect(screen.getByTestId('case02-act3').getAttribute('data-reduce-effects')).toBe(
      'true',
    );
    expect(emilyBtn.disabled).toBe(false);

    // Double-click (detail: 2) and held Enter (repeat: true) are refused
    fireEvent.click(popupBtn, { detail: 2 });
    fireEvent.keyDown(popupBtn, { key: 'Enter', repeat: true });
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('DECISION');

    // Single click on CALL_EMILY transitions to OUTCOME and eases attention!
    fireEvent.click(emilyBtn, { detail: 1 });
    expect(screen.getByTestId('case02-act3').getAttribute('data-step')).toBe('OUTCOME');
    expect(screen.getByTestId('case02-act3').getAttribute('data-attention')).toBe('eased');
    expect(screen.getByTestId('case02-outcome-enactment').getAttribute('data-choice')).toBe(
      'CALL_EMILY',
    );
    expect(screen.queryByTestId('case02-outcome-explanation')).toBeNull();

    act(() => {
      h.clock.advance(900);
    });
    expect(screen.getByTestId('case02-outcome-explanation')).toBeTruthy();
    expect((screen.getByTestId('case02-act3-proceed') as HTMLButtonElement).disabled).toBe(
      true,
    );

    act(() => {
      h.clock.advance(600); // 1500 ms -> ready
    });
    const proceedBtn = screen.getByTestId('case02-act3-proceed') as HTMLButtonElement;
    expect(proceedBtn.disabled).toBe(false);
    fireEvent.click(proceedBtn);
    expect(getCase02LifecyclePhase(h.store.getState())).toBe('ACT4');

    h.dispose();
  });

  test.each([
    ['CALL_POPUP', 'active', 'case02-enactment-call-popup'],
    ['BOOKMARKED_SUPPORT', 'eased', 'case02-enactment-bookmarked-support'],
    ['CALL_EMILY', 'eased', 'case02-enactment-call-emily'],
  ] as const satisfies ReadonlyArray<readonly [Case02PovChoice, string, string]>)(
    'renders distinct enactment and attention state for %s',
    (choice, expectedAttention, enactmentTestId) => {
      const h = renderAct3Harness();
      act(() => {
        h.clock.advance(4200 + 1200);
      });
      fireEvent.click(screen.getByTestId('case02-act3-continue'));
      act(() => {
        h.clock.advance(1250);
      });
      fireEvent.click(screen.getByTestId('case02-act3-continue'));
      act(() => {
        h.clock.advance(450);
      });

      fireEvent.click(screen.getByTestId(`case02-pov-${choice}`), { detail: 1 });
      expect(screen.getByTestId('case02-act3').getAttribute('data-attention')).toBe(
        expectedAttention,
      );
      expect(screen.getByTestId(enactmentTestId)).toBeTruthy();
      h.dispose();
    },
  );
});
