// Lifecycle phases and allowed transitions for Case #02: The Other End.

export const CASE02_LIFECYCLE_PHASES = [
  'IDLE',
  'CASE_BRIEFING',
  'ACT1',
  'ACT2',
  'ACT3',
  'ACT4',
] as const;
export type Case02LifecyclePhase = (typeof CASE02_LIFECYCLE_PHASES)[number];

export type Case02EnginePhase = Exclude<Case02LifecyclePhase, 'IDLE'> | 'CASE_SELECT';

export const CASE02_ALLOWED_TRANSITIONS: ReadonlyArray<
  readonly [from: Case02LifecyclePhase, to: Case02LifecyclePhase]
> = [
  ['IDLE', 'CASE_BRIEFING'],
  ['CASE_BRIEFING', 'IDLE'],
  ['CASE_BRIEFING', 'ACT1'],
  ['ACT1', 'ACT2'],
  ['ACT2', 'ACT1'],
  ['ACT2', 'ACT3'],
  ['ACT3', 'ACT4'],
  ['ACT4', 'CASE_BRIEFING'],
  ['ACT4', 'IDLE'],
  ['ACT1', 'CASE_BRIEFING'],
  ['ACT2', 'CASE_BRIEFING'],
  ['ACT3', 'CASE_BRIEFING'],
] as const;

export function isCase02TransitionAllowed(
  from: Case02LifecyclePhase,
  to: Case02LifecyclePhase,
): boolean {
  if (from === to) return true;
  return CASE02_ALLOWED_TRANSITIONS.some(([src, dst]) => src === from && dst === to);
}
