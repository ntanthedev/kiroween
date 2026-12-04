// Public barrel for Case #02 3D Study-Parlor world modules
// (`case-02-investigation-study/2.3` + `case-02-rewind-and-notebook/5.3` + `case-02-environment-art/3.1`).

export * from './case02Layout';
export {
  NOOP_CASE02_WORLD_SOUND,
  type Case02WorldSound,
  type Case02WorldSoundCue,
} from './sound';
export {
  MargaretStudyRoom,
  getCase02ShellBlackout,
  setCase02ShellBlackout,
  type MargaretStudyRoomProps,
} from './MargaretStudyRoom';
export {
  BAY_STORM_ARC_PEAK_INTENSITY,
  CASE02_ROOM_LIGHTS,
  Case02PresentScene,
  useCase02Selector,
  type Case02PresentSceneProps,
  type Case02RoomLightSpec,
} from './Case02PresentScene';
export {
  Case02FlashbackDirector,
  Case02FlashbackScene,
  type Case02FlashbackDirectorProps,
  type Case02FlashbackSceneProps,
} from './Case02FlashbackScene';
export {
  Case02PlayerRig,
  canReadCase02RigInput,
  case02CameraOwner,
  createCase02RigState,
  readCase02InputMode,
  stepCase02PlayerRig,
  type Case02PlayerRigProps,
  type Case02RigState,
} from './Case02PlayerRig';
export { Case02Targeting } from './Case02Targeting';
export { Case02InteractionMarkers } from './Case02InteractionMarkers';
export {
  InvestigatorPenlightRig,
  handleCase02PenlightKeyDown,
  type InvestigatorPenlightRigProps,
} from './InvestigatorPenlightRig';
export {
  Case02Scares,
  case02ScareElapsed,
  resetCase02ScareElapsed,
  type Case02ScareElapsedSnapshot,
  type Case02ScaresProps,
} from './Case02Scares';
