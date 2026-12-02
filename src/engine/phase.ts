// Phases and the only Phase changes the engine may make (design "Phase state
// machine", R3.10).

/**
 * ACT1 = ACT1_INVESTIGATION_3D, ACT2 = ACT2_DEDUCTION_BOARD,
 * ACT3 = ACT3_FLASHBACK_POV, ACT4 = ACT4_DEBRIEF. Whether the Deduction_Board
 * is open is exactly `phase === 'ACT2'`; there is no separate flag.
 */
export const PHASES = [
  'START_MENU',
  'CASE_SELECT',
  'CASE_BRIEFING',
  'ACT1',
  'ACT2',
  'ACT3',
  'ACT4',
] as const;
export type Phase = (typeof PHASES)[number];

export type PhaseTransition = { readonly from: Phase; readonly to: Phase };

/**
 * The 12 edges of the design state diagram, in diagram order. A Phase change
 * that is not in this table is a bug (R3.10, P14). A Restart (R15.1) replaces
 * the whole Run_State, so its arrows (`ACT4 -> CASE_BRIEFING`,
 * `ACT4 -> CASE_SELECT`, `ACT1|ACT2|ACT3 -> CASE_BRIEFING`) are listed too.
 */
export const ALLOWED_TRANSITIONS: readonly PhaseTransition[] = [
  { from: 'START_MENU', to: 'CASE_SELECT' }, // START_GAME (R3.2)
  { from: 'CASE_SELECT', to: 'CASE_BRIEFING' }, // SELECT_CASE(case_01_dem_xe_so) (R3.4, R3.17)
  { from: 'CASE_BRIEFING', to: 'ACT1' }, // ACCEPT_CASE (R3.6)
  { from: 'ACT1', to: 'ACT2' }, // OPEN_DEDUCTION_BOARD (R3.7)
  { from: 'ACT2', to: 'ACT1' }, // CLOSE_DEDUCTION_BOARD (R3.13)
  { from: 'ACT2', to: 'ACT3' }, // PRESS_RECONSTRUCT, when available (R3.8)
  { from: 'ACT3', to: 'ACT4' }, // PROCEED_FROM_CONSEQUENCE (R3.9)
  { from: 'ACT4', to: 'CASE_BRIEFING' }, // RESTART_PLAY_AGAIN (R15.4)
  { from: 'ACT4', to: 'CASE_SELECT' }, // RESTART_TO_BOARD (R15.5)
  { from: 'ACT1', to: 'CASE_BRIEFING' }, // CONFIRM_RESTART (R15.6)
  { from: 'ACT2', to: 'CASE_BRIEFING' }, // CONFIRM_RESTART (R15.6)
  { from: 'ACT3', to: 'CASE_BRIEFING' }, // CONFIRM_RESTART (R15.6)
];
