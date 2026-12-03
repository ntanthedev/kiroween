// UI_Text_Keys, EN. Wording from the EN script (docs/story/case-01-dem-xe-so.md)
// where it gives one (section 4 briefing with the C-8 change, section 6 OBJ_01);
// the rest is the author's own wording (R25.7). Key ids are mirrored in
// src/ui/uiKeys.ts; src/ui/locale.test.ts keeps the three in step.
// USD amounts use the rate recorded in `enMeta` (src/locales/index.ts).
export const uiEn: Record<string, string> = {
  'ui.start.button': 'Start',

  'ui.caseSelect.heading': 'Case files',
  'ui.caseSelect.status.UNLOCKED': 'Available',
  'ui.caseSelect.status.LOCKED': 'Locked',
  'ui.caseSelect.status.COMING_SOON': 'Coming soon',

  'ui.briefing.heading': 'Incoming call',
  'ui.briefing.caller': 'Minh',
  'ui.briefing.callerRole': "Ms. Lan's son, 22",
  'ui.briefing.dialogue':
    "Please, you have to help my mom! About twenty minutes ago I video-called home and saw her panicking, crying while she tore up her savings passbook of 300 million VND (about USD 11,500), then she ran out of the house into the rain. I can't reach her anymore. Her laptop and phone are still lying in the living room, the screen keeps flashing some bright red investment board. I'm rushing back from work but the traffic is terrible. I've sent you the door code. Please go in and find out what pushed my mom to do that!",
  'ui.briefing.accept': 'Accept the case & Go to the scene',

  'ui.hud.clickToContinue': 'Click to continue',
  'ui.hud.clueNotice': 'Clue found: {title}',

  'ui.label.OBJ_01.name': 'Main desk',
  'ui.label.OBJ_01.action': 'Examine',

  'ui.overlay.close': 'Close',

  'ui.obj01.heading': 'Main desk',
  'ui.obj01.passbook.title': 'Savings passbook (torn in half)',
  'ui.obj01.passbook.settlement': 'Early withdrawal settlement: 300,000,000 VND',
  'ui.obj01.notebook.title': "Ms. Lan's notebook",
  'ui.obj01.notebook.entry1.date': 'Oct 10',
  'ui.obj01.notebook.entry1.text':
    'Tried depositing 2 million following Master Quang. 20 minutes later I withdrew 2.4 million, easy.',
  'ui.obj01.notebook.entry2.date': 'Oct 12',
  'ui.obj01.notebook.entry2.text':
    'Deposited another 10 million, withdrew 12.5 million. Everyone in the group is showing off profits.',
  'ui.obj01.notebook.entry3.date': 'Oct 15',
  'ui.obj01.notebook.entry3.text':
    'Master says tonight is the last VIP slot, I need the full 300 million to keep my rank. Must not tell Minh or the internal slot will leak.',
  'ui.obj01.sticky.pin': 'Phone PIN: 2009',
  'ui.obj01.sticky.note': "20/09, Minh's birthday",
};
