// Public API for Case #02: The Other End engine.
export * from './ids';
export * from './phase';
export * from './types';
export * from './actions';
export * from './events';
export {
  addCase02DomFlag,
  addCase02Evidence,
  addCase02PlayedScare,
  addCase02SolvedHypothesis,
  addToCase02IdSet,
  addToCase02Ordered,
  createCase02Engine,
  freshCase02Active,
  freshCase02Engine,
  type Case02ActiveState,
  type Case02BoardFeedback,
  type Case02Hint,
  type Case02IdSet,
  type Case02LoadError,
  type Case02Preferences,
  type Case02State,
  type CreateCase02EngineResult,
} from './state';
export {
  allCase02EvidenceCollected,
  allCase02HypothesesSolved,
  computeCase02Hint,
  computeCase02HintTier,
  hasPendingInspectionOnObject,
  maybeClearCase02Hint,
  requestCase02HintOnActive,
  type Case02DeductionHintOrdinal,
} from './hints';
export {
  computeCase02PillarReview,
  deriveCase02EpistemicFacts,
  type Case02EpistemicFacts,
  type Case02PillarReview,
  type Case02PillarReviewItem,
} from './pillars';
export {
  dispatchCase02,
  type Case02DispatchResult,
} from './reducer';
export * from './selectors';
export * from './store';
export * from './textkeys';
