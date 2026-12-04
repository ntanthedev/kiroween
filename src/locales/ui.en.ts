// UI_Text_Keys, EN. Wording from the EN script (docs/story/case-01-dem-xe-so.md)
// where it gives one (section 3 HUD, section 4 briefing with the C-8 change, section 6 OBJ_01 to OBJ_06, section 7 Deduction Board);
// the rest is the author's own wording (R25.7). Key ids are mirrored in
// src/ui/uiKeys.ts and src/ui/flashback/uiKeys.ts; src/ui/locale.test.ts keeps the key sets in step.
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

  'ui.settings.language': 'Language',
  'ui.settings.language.VI': 'Tiếng Việt',
  'ui.settings.language.EN': 'English',
  'ui.settings.reduceEffects': 'Reduce effects',

  'ui.comingSoon.close': 'Close',

  'ui.briefing.callerLabel': 'Caller',
  'ui.briefing.waveform': 'Call audio waveform',

  'ui.hud.bar.notebook': 'Tab: Notebook',
  'ui.hud.bar.board': 'Q: Deduction board',
  'ui.hud.bar.hints': 'H: Assistant (Hints)',
  'ui.hud.pause': 'II',
  'ui.hud.pause.label': 'Pause',

  'ui.pause.title': 'Paused',
  'ui.pause.restart': 'Play this case again',
  'ui.pause.resume': 'Resume',
  'ui.restart.text': 'Play this case again? This erases the progress of this run.',
  'ui.restart.confirm': 'Confirm',
  'ui.restart.cancel': 'Cancel',

  'ui.notebook.title': 'Notebook',
  'ui.notebook.empty': 'No clue cards yet. Search the room to collect some.',

  'ui.label.OBJ_02.name': 'Wastebasket',
  'ui.label.OBJ_02.action': 'Search',
  'ui.label.OBJ_03.name': 'Wooden cabinet',
  'ui.label.OBJ_03.action': 'Examine',
  'ui.label.OBJ_04.name': 'Work desk',
  'ui.label.OBJ_04.action': 'Use the laptop',
  'ui.label.OBJ_05.name': 'Phone',
  'ui.label.OBJ_05.action': 'Pick up',

  'ui.wastebasket.heading': 'Wastebasket',
  'ui.wastebasket.leaflet.title': 'Ward police leaflet: warning about online investment scams',
  'ui.wastebasket.leaflet.crumpled': 'A crumpled leaflet. Optional: unfold it to read it.',
  'ui.wastebasket.leaflet.unfold': 'Unfold the leaflet',
  'ui.wastebasket.leaflet.text':
    'Beware of online investment scams. A promise of very high, guaranteed returns is a warning sign. Check that a platform is licensed before you deposit money. No government agency charges a fee to recover lost money. If you are unsure, talk to your family and ask the ward police.',
  'ui.wastebasket.loanNote.title': 'Handwritten loan note',
  'ui.wastebasket.loanNote.pickUp': 'Pick up the note',
  'ui.wastebasket.loanNote.text':
    'Need to raise 20,000,000 VND urgently before 00:00 tonight to pay the disbursement fee for the 300M recovery file',

  'ui.cabinet.heading': 'Wooden cabinet',
  'ui.cabinet.photo': 'Photo of Ms. Lan with her son Minh',
  'ui.cabinet.roofNotice': 'Roof repair notice',
  'ui.cabinet.bills': 'Household bills',
  'ui.cabinet.note.label': 'Note copied from the "expert"',
  'ui.cabinet.note.text': 'Keep this absolutely confidential from your family',

  'ui.laptop.heading': 'Work desk',
  'ui.laptop.tab1': 'VN-ProTrade',
  'ui.laptop.tab2': 'Financial expert Tran Quang',
  'ui.laptop.chart': 'Candlestick chart (simulated)',
  'ui.laptop.systemError':
    'SYSTEM ERROR: You entered an incorrect withdrawal syntax. Please deposit an additional 50,000,000 VND to verify your account',
  'ui.laptop.address': 'https://vn-protrade-vip99.example/withdraw',
  'ui.laptop.checkDomain': '[Check Domain]',
  'ui.laptop.domainResult':
    'The domain was registered 11 days ago. The server is anonymous and foreign. It is NOT on the list of licensed financial services. These are warning signs to verify, not proof on their own. Together with the blocked withdrawal and the demand for more money, they point to a fake exchange.',
  'ui.laptop.expert.name': 'Master Quang',
  'ui.laptop.expert.photo': 'Photo of "Master Quang" in a suit, holding an international finance certificate',
  'ui.laptop.expert.ad': 'Ad video: "Guaranteed 20% profit per day"',
  'ui.laptop.anomaly.sixFinger': 'The hand holding the certificate has 6 fingers with fused joints',
  'ui.laptop.anomaly.certText': 'The text on the certificate is distorted gibberish',

  'ui.magnifier.button': '[Image Magnifier]',
  'ui.magnifier.key': 'M',
  'ui.magnifier.lens': 'Magnifier lens',
  'ui.magnifier.clickPrompt': 'Click a suspicious spot',
  'ui.magnifier.turnOn': 'Turn on the Image Magnifier (button or M) to inspect the photo',

  'ui.phone.heading': 'Phone',
  'ui.phone.lock.missedCalls': '12 missed calls from Minh (Son)',
  'ui.phone.pin.label': 'Passcode',
  'ui.phone.pin.erase': 'Erase',
  'ui.phone.messages.heading': 'Messages',
  'ui.phone.back': 'Back to messages',
  'ui.phone.thread1.name': 'REAL-WORLD INVESTMENT VIP CLUB (48 members)',
  'ui.phone.thread2.name': 'Lt. Col. Hung — Department for Recovery of Frozen Capital',

  'ui.phone.thread1.member1': 'Thanh Mai',
  'ui.phone.thread1.msg1': 'Just withdrew 50M in profit! Transfer screenshot below. Thank you, Master Quang!',
  'ui.phone.thread1.member2': 'Đức Hiếu',
  'ui.phone.thread1.msg2': '100M profit this week. Master Quang is never wrong!',
  'ui.phone.thread1.member3': 'Bích Ngọc',
  'ui.phone.thread1.msg3': 'Master Quang is the real deal. Everyone, do not miss the VIP slot!',
  'ui.phone.thread1.member4': 'Quốc Tuấn',
  'ui.phone.thread1.msg4': 'Another 50M in profit today. Thank you, Master!',
  'ui.phone.thread1.screenshot': 'Screenshot of a profit transfer',
  'ui.phone.xray.button': '[Account Check / X-Ray]',
  'ui.phone.xray.result':
    '46 of 48 accounts were created within the last week. Their avatars share AI traits. Their messages are sent exactly 3 seconds apart, like bots or scripted shills.',

  'ui.phone.thread2.msg1':
    'Ms. Lan, I am Lt. Col. Hung of the Department for Recovery of Frozen Capital. This is my official ID card.',
  'ui.phone.thread2.idPhoto': 'Photo of a man in military uniform holding an official ID card',
  'ui.phone.thread2.msg2':
    'Your file has been approved. We commit to recovering the full 300 million within 24 hours.',
  'ui.phone.thread2.msg3':
    'First, transfer 20,000,000 VND as the "payment gateway unlock fee" to the account below before 00:00 tonight.',
  'ui.phone.thread2.account': 'Receiving account: NGUYEN VAN D***',
  'ui.phone.finding.insignia': 'The rank insignia is misplaced or not to regulation',
  'ui.phone.finding.namePlate': 'The text on the name plate is distorted (AI image)',
  'ui.phone.finding.account': 'The receiving account holder is an individual, not a government agency',

  'ui.phone.flood.msg1': 'You have 15 minutes before the system closes your file!',
  'ui.phone.flood.msg2': 'Transfer now or you lose all 300 million!',
  'ui.phone.transfer.button': '[TRANSFER 20,000,000 VND NOW]',
  'ui.phone.closeVerify.button': '[Close / Verify]',

  'ui.label.OBJ_06.name': 'Pinboard',
  'ui.label.OBJ_06.action': 'Open the Deduction Board',

  'ui.hint.heading': 'Assistant hint',

  'ui.board.title': 'Deduction Board',
  'ui.board.close': 'Close',
  'ui.board.instructions': 'Select clue cards to link with red string, then press Combine.',
  'ui.board.selectedCount': 'Selected: {count}',
  'ui.board.clues.heading': 'Clue cards',
  'ui.board.clues.empty': 'No clue cards yet. Search the room to collect clues before combining them.',
  'ui.board.redString': 'Red string connecting selected cards',
  'ui.board.combine': 'Combine',
  'ui.board.assistant': 'Assistant',
  'ui.board.feedback.noConclusion': 'These cards form no conclusion.',
  'ui.board.feedback.nothingFormed': 'Nothing was formed.',
  'ui.board.conclusions.heading': 'Conclusions',
  'ui.board.conclusions.empty': 'No conclusions yet. Select clue cards and press Combine.',
  'ui.board.chain.heading': 'Conclusion chain',
  'ui.board.reconstruct': 'Reconstruct the case',

  // rewind-and-debrief: ACT3 flashback and ACT4 debrief (script sections 9 and 10).
  // Script wording where it gives one; the rest is the author's own wording.
  'ui.flashback.pause': 'II',
  'ui.flashback.pause.label': 'Pause',
  'ui.flashback.continue': 'Continue',

  'ui.flashback.region.laptop': 'Laptop screen',
  'ui.flashback.region.phone': 'Phone',
  'ui.flashback.region.thread': 'Message thread',
  'ui.flashback.region.phoneActions': 'Phone actions',

  'ui.flashback.beat1.confirm': '[Confirm]',
  'ui.flashback.beat1.ad': 'Master Quang: "Guaranteed 20% profit per day"',
  'ui.flashback.beat1.order': 'Test deposit order: 2,000,000 VND',

  'ui.flashback.beat2.deposit': 'Deposit: 10,000,000 VND',
  'ui.flashback.beat2.withdrawal': 'Withdrawal: 12,500,000 VND',
  'ui.flashback.beat2.groupTitle': 'REAL-WORLD INVESTMENT VIP CLUB (48 members)',
  'ui.flashback.beat2.group.1': 'Congrats sister Lan!',
  'ui.flashback.beat2.group.2': 'Get the 300M VIP package before the slots run out!',
  'ui.flashback.beat2.group.3': 'Master Quang is the real deal. Everyone, do not miss the VIP slot!',
  'ui.flashback.beat2.group.4': 'Another 50M in profit today. Thank you, Master!',

  'ui.flashback.beat3.lastSlot': 'Master Quang: Tonight is the last VIP slot. Do not tell Minh.',
  'ui.flashback.beat3.balance': 'Balance: 300,000,000 VND',
  'ui.flashback.beat3.frozen': 'ACCOUNT FROZEN — SYNTAX ERROR',
  'ui.flashback.beat3.gone': 'User does not exist',

  'ui.flashback.beat4.followup.1': 'Ms. Lan, the system is about to close your file!',
  'ui.flashback.beat4.followup.2': 'Transfer now or you lose all 300 million!',
  'ui.flashback.beat4.thread': 'Lt. Col. Hung - Capital Recovery',
  'ui.flashback.phone.transfer': 'Transfer 20,000,000 VND',
  'ui.flashback.phone.decline': 'Decline',
  'ui.flashback.phone.answer': 'Answer',

  'ui.flashback.scene.bad':
    'The 20,000,000 VND is deducted at once, then the "Lt. Col. Hung" account blocks Ms. Lan.',
  'ui.flashback.scene.neutral':
    "Minh's call is declined and the phone turns off. Ms. Lan is left alone in the room.",
  'ui.flashback.scene.best':
    'Ms. Lan tells Minh the truth, saves screenshots of the domain, the account number and the chat, and goes to the ward police with him.',

  'ui.debrief.stamp': 'DECODED',
  'ui.debrief.heading': 'Case #01 debrief',
  'ui.debrief.timeline': 'Case timeline',
  'ui.debrief.skills': 'Media literacy skills',
  'ui.debrief.alternatives': 'If Ms. Lan had chosen differently',
  'ui.debrief.news': 'Read about real cases',
  'ui.debrief.download': '[Download Family Rule Card]',
  'ui.debrief.cardError': 'The Rule Card could not be created. Please try again.',
  'ui.debrief.playAgain': 'Play Case #01 again',
  'ui.debrief.backToBoard': 'Back to the case board',
  'ui.debrief.language': 'Language',
  'ui.debrief.unavailable': 'The debrief is not available for this run.',
};
