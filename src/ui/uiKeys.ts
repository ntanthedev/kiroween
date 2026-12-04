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

  // Settings (menu and Pause_Menu)
  settingsLanguage: 'ui.settings.language',
  settingsLanguageVi: 'ui.settings.language.VI',
  settingsLanguageEn: 'ui.settings.language.EN',
  settingsReduceEffects: 'ui.settings.reduceEffects',

  // Coming_Soon_Notice
  comingSoonClose: 'ui.comingSoon.close',

  // CASE_BRIEFING call labels
  briefingCallerLabel: 'ui.briefing.callerLabel',
  briefingWaveform: 'ui.briefing.waveform',

  // HUD bottom bar and Pause button (script section 3)
  hudBarNotebook: 'ui.hud.bar.notebook',
  hudBarBoard: 'ui.hud.bar.board',
  hudBarHints: 'ui.hud.bar.hints',
  hudPause: 'ui.hud.pause',
  hudPauseLabel: 'ui.hud.pause.label',

  // Pause_Menu and Restart_Confirmation
  pauseTitle: 'ui.pause.title',
  pauseRestart: 'ui.pause.restart',
  pauseResume: 'ui.pause.resume',
  restartText: 'ui.restart.text',
  restartConfirm: 'ui.restart.confirm',
  restartCancel: 'ui.restart.cancel',

  // Notebook
  notebookTitle: 'ui.notebook.title',
  notebookEmpty: 'ui.notebook.empty',

  // Label_Bar rows of OBJ_02 to OBJ_05 (script section 6)
  labelObj02Name: 'ui.label.OBJ_02.name',
  labelObj02Action: 'ui.label.OBJ_02.action',
  labelObj03Name: 'ui.label.OBJ_03.name',
  labelObj03Action: 'ui.label.OBJ_03.action',
  labelObj04Name: 'ui.label.OBJ_04.name',
  labelObj04Action: 'ui.label.OBJ_04.action',
  labelObj05Name: 'ui.label.OBJ_05.name',
  labelObj05Action: 'ui.label.OBJ_05.action',

  // OBJ_02 wastebasket (script section 6)
  wastebasketHeading: 'ui.wastebasket.heading',
  leafletTitle: 'ui.wastebasket.leaflet.title',
  leafletCrumpled: 'ui.wastebasket.leaflet.crumpled',
  leafletUnfold: 'ui.wastebasket.leaflet.unfold',
  leafletText: 'ui.wastebasket.leaflet.text',
  loanNoteTitle: 'ui.wastebasket.loanNote.title',
  loanNotePickUp: 'ui.wastebasket.loanNote.pickUp',
  loanNoteText: 'ui.wastebasket.loanNote.text',

  // OBJ_03 cabinet (script section 6)
  cabinetHeading: 'ui.cabinet.heading',
  cabinetPhoto: 'ui.cabinet.photo',
  cabinetRoofNotice: 'ui.cabinet.roofNotice',
  cabinetBills: 'ui.cabinet.bills',
  cabinetNoteLabel: 'ui.cabinet.note.label',
  cabinetNoteText: 'ui.cabinet.note.text',

  // OBJ_04 laptop (script section 6)
  laptopHeading: 'ui.laptop.heading',
  laptopTab1: 'ui.laptop.tab1',
  laptopTab2: 'ui.laptop.tab2',
  laptopChart: 'ui.laptop.chart',
  laptopSystemError: 'ui.laptop.systemError',
  laptopAddress: 'ui.laptop.address',
  laptopCheckDomain: 'ui.laptop.checkDomain',
  laptopDomainResult: 'ui.laptop.domainResult',
  laptopExpertName: 'ui.laptop.expert.name',
  laptopExpertPhoto: 'ui.laptop.expert.photo',
  laptopExpertAd: 'ui.laptop.expert.ad',
  laptopAnomalySixFinger: 'ui.laptop.anomaly.sixFinger',
  laptopAnomalyCertText: 'ui.laptop.anomaly.certText',

  // Image_Magnifier (R28)
  magnifierButton: 'ui.magnifier.button',
  magnifierKey: 'ui.magnifier.key',
  magnifierLens: 'ui.magnifier.lens',
  magnifierClickPrompt: 'ui.magnifier.clickPrompt',
  magnifierTurnOn: 'ui.magnifier.turnOn',

  // OBJ_05 phone (script section 6)
  phoneHeading: 'ui.phone.heading',
  phoneMissedCalls: 'ui.phone.lock.missedCalls',
  phonePinLabel: 'ui.phone.pin.label',
  phonePinErase: 'ui.phone.pin.erase',
  phoneMessagesHeading: 'ui.phone.messages.heading',
  phoneBack: 'ui.phone.back',
  phoneThread1Name: 'ui.phone.thread1.name',
  phoneThread2Name: 'ui.phone.thread2.name',

  // Thread 1: the group (wording is the author's, the script describes the content)
  thread1Member1: 'ui.phone.thread1.member1',
  thread1Msg1: 'ui.phone.thread1.msg1',
  thread1Member2: 'ui.phone.thread1.member2',
  thread1Msg2: 'ui.phone.thread1.msg2',
  thread1Member3: 'ui.phone.thread1.member3',
  thread1Msg3: 'ui.phone.thread1.msg3',
  thread1Member4: 'ui.phone.thread1.member4',
  thread1Msg4: 'ui.phone.thread1.msg4',
  thread1Screenshot: 'ui.phone.thread1.screenshot',
  xrayButton: 'ui.phone.xray.button',
  xrayResult: 'ui.phone.xray.result',

  // Thread 2: the "officer" (wording is the author's, the script describes the content)
  thread2Msg1: 'ui.phone.thread2.msg1',
  thread2IdPhoto: 'ui.phone.thread2.idPhoto',
  thread2Msg2: 'ui.phone.thread2.msg2',
  thread2Msg3: 'ui.phone.thread2.msg3',
  thread2Account: 'ui.phone.thread2.account',
  findingInsignia: 'ui.phone.finding.insignia',
  findingNamePlate: 'ui.phone.finding.namePlate',
  findingAccount: 'ui.phone.finding.account',

  // TRAP_01 (script section 6)
  floodMsg1: 'ui.phone.flood.msg1',
  floodMsg2: 'ui.phone.flood.msg2',
  transferButton: 'ui.phone.transfer.button',
  closeVerifyButton: 'ui.phone.closeVerify.button',

  // Label_Bar row of OBJ_06 (script section 6)
  labelObj06Name: 'ui.label.OBJ_06.name',
  labelObj06Action: 'ui.label.OBJ_06.action',

  // HUD HintPanel (R21.2)
  hintHeading: 'ui.hint.heading',

  // Deduction_Board and Reconstruct_Action (script section 7, R20, R21)
  boardTitle: 'ui.board.title',
  boardClose: 'ui.board.close',
  boardInstructions: 'ui.board.instructions',
  boardSelectedCount: 'ui.board.selectedCount',
  boardCluesHeading: 'ui.board.clues.heading',
  boardCluesEmpty: 'ui.board.clues.empty',
  boardRedString: 'ui.board.redString',
  boardCombine: 'ui.board.combine',
  boardAssistant: 'ui.board.assistant',
  boardNoConclusion: 'ui.board.feedback.noConclusion',
  boardNothingFormed: 'ui.board.feedback.nothingFormed',
  boardConclusionsHeading: 'ui.board.conclusions.heading',
  boardConclusionsEmpty: 'ui.board.conclusions.empty',
  boardChainHeading: 'ui.board.chain.heading',
  boardReconstruct: 'ui.board.reconstruct',
} as const;

/** A UI_Text_Key id. */
export type UiKey = (typeof UI_KEYS)[keyof typeof UI_KEYS];
