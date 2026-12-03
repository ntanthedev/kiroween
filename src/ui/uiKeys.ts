// UI_Text_Key ids (DD-16). The VI and EN values live in src/locales/ui.vi.ts and
// ui.en.ts; components read them through `t(language, key, vars)`. Keys are
// grouped by the screen that uses them. The set equals both dictionaries'
// key sets (src/ui/locale.test.ts).
export const UI_KEYS = {
  // START_MENU
  startButton: 'ui.start.button',

  // CASE_SELECT
  caseSelectHeading: 'ui.caseSelect.heading',
  caseStatusUnlocked: 'ui.caseSelect.status.UNLOCKED',
  caseStatusLocked: 'ui.caseSelect.status.LOCKED',
  caseStatusComingSoon: 'ui.caseSelect.status.COMING_SOON',

  // CASE_BRIEFING (script section 4)
  briefingHeading: 'ui.briefing.heading',
  briefingCaller: 'ui.briefing.caller',
  briefingCallerRole: 'ui.briefing.callerRole',
  briefingDialogue: 'ui.briefing.dialogue',
  briefingAccept: 'ui.briefing.accept',

  // HUD
  clickToContinue: 'ui.hud.clickToContinue',
  clueNotice: 'ui.hud.clueNotice',

  // Label_Bar (OBJ_01 row in IR-M1)
  labelObj01Name: 'ui.label.OBJ_01.name',
  labelObj01Action: 'ui.label.OBJ_01.action',

  // Object_Screen chrome
  close: 'ui.overlay.close',

  // OBJ_01 close-up (script section 6)
  obj01Heading: 'ui.obj01.heading',
  obj01PassbookTitle: 'ui.obj01.passbook.title',
  obj01PassbookSettlement: 'ui.obj01.passbook.settlement',
  obj01NotebookTitle: 'ui.obj01.notebook.title',
  obj01Entry1Date: 'ui.obj01.notebook.entry1.date',
  obj01Entry1Text: 'ui.obj01.notebook.entry1.text',
  obj01Entry2Date: 'ui.obj01.notebook.entry2.date',
  obj01Entry2Text: 'ui.obj01.notebook.entry2.text',
  obj01Entry3Date: 'ui.obj01.notebook.entry3.date',
  obj01Entry3Text: 'ui.obj01.notebook.entry3.text',
  obj01StickyPin: 'ui.obj01.sticky.pin',
  obj01StickyNote: 'ui.obj01.sticky.note',
} as const;

/** A UI_Text_Key id. */
export type UiKey = (typeof UI_KEYS)[keyof typeof UI_KEYS];
