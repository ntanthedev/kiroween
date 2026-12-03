// The one rule the red border and the heartbeat player share (design "Light
// scares and Pressure_State", DD-14, DD-20). Both read the same Pressure_State
// and the same `pauseOpen`, so they start, pulse, hold and stop together.
import type { PressureState } from '../../interaction/presentationContract';

export type PressurePlayback = 'off' | 'running' | 'held';

/**
 * 'off' while pressure is off; 'held' while pressure is on and the pause is
 * open; otherwise 'running'. A hold does not change `pressure` itself.
 */
export function pressurePlayback(pressure: PressureState, pauseOpen: boolean): PressurePlayback {
  if (!pressure.on) return 'off';
  return pauseOpen ? 'held' : 'running';
}
