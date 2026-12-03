// UI_Text_Key ids of rewind-and-debrief (design "UI_Text_Keys", DD-18). The VI and
// EN values live in src/locales/ui.vi.ts and ui.en.ts; components read them
// through `t(language, key, vars)`. Keys are grouped by the screen that uses
// them. Together with UI_KEYS (src/ui/uiKeys.ts) the set equals both
// dictionaries' key sets (src/ui/locale.test.ts).
export const FLASHBACK_UI_KEYS = {
  // ACT3 HUD and shared controls
  pause: 'ui.flashback.pause',
  pauseLabel: 'ui.flashback.pause.label',
  continue: 'ui.flashback.continue',

  // Region labels (accessible names of the laptop, phone and thread areas)
  regionLaptop: 'ui.flashback.region.laptop',
  regionPhone: 'ui.flashback.region.phone',
  regionThread: 'ui.flashback.region.thread',
  regionPhoneActions: 'ui.flashback.region.phoneActions',

  // Beat 1 (script section 9)
  beat1Confirm: 'ui.flashback.beat1.confirm',
  beat1Ad: 'ui.flashback.beat1.ad',
  beat1Order: 'ui.flashback.beat1.order',

  // Beat 2
  beat2Deposit: 'ui.flashback.beat2.deposit',
  beat2Withdrawal: 'ui.flashback.beat2.withdrawal',
  beat2GroupTitle: 'ui.flashback.beat2.groupTitle',
  beat2Group1: 'ui.flashback.beat2.group.1',
  beat2Group2: 'ui.flashback.beat2.group.2',
  beat2Group3: 'ui.flashback.beat2.group.3',
  beat2Group4: 'ui.flashback.beat2.group.4',

  // Beat 3
  beat3LastSlot: 'ui.flashback.beat3.lastSlot',
  beat3Balance: 'ui.flashback.beat3.balance',
  beat3Frozen: 'ui.flashback.beat3.frozen',
  beat3Gone: 'ui.flashback.beat3.gone',

  // Beat 4 and the Phone_Actions (R10.8: each label at most 24 characters)
  beat4Followup1: 'ui.flashback.beat4.followup.1',
  beat4Followup2: 'ui.flashback.beat4.followup.2',
  beat4Thread: 'ui.flashback.beat4.thread',
  phoneTransfer: 'ui.flashback.phone.transfer',
  phoneDecline: 'ui.flashback.phone.decline',
  phoneAnswer: 'ui.flashback.phone.answer',

  // Consequence_Scene captions (R11.2 to R11.4; RD-M2 scenes)
  sceneBad: 'ui.flashback.scene.bad',
  sceneNeutral: 'ui.flashback.scene.neutral',
  sceneBest: 'ui.flashback.scene.best',

  // Debrief_Screen (script section 10)
  debriefStamp: 'ui.debrief.stamp',
  debriefHeading: 'ui.debrief.heading',
  debriefTimeline: 'ui.debrief.timeline',
  debriefSkills: 'ui.debrief.skills',
  debriefAlternatives: 'ui.debrief.alternatives',
  debriefNews: 'ui.debrief.news',
  debriefDownload: 'ui.debrief.download',
  debriefCardError: 'ui.debrief.cardError',
  debriefPlayAgain: 'ui.debrief.playAgain',
  debriefBackToBoard: 'ui.debrief.backToBoard',
  debriefLanguage: 'ui.debrief.language',
  debriefUnavailable: 'ui.debrief.unavailable',
} as const;
/** A UI_Text_Key id of rewind-and-debrief. */
export type FlashbackUiKey = (typeof FLASHBACK_UI_KEYS)[keyof typeof FLASHBACK_UI_KEYS];
