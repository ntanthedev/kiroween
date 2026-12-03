// English Locale_Text: one entry per Text_Key of the Required_Key_Set (R19.7).
// Plain data, no imports.
//
// Wording comes from docs/story/case-01-dem-xe-so.md wherever the script gives
// it (R19.5). Entries the script does not word are drafts (R19.6); they state
// no plot fact beyond the script and wait for the human copy review.
//
// Conventions:
// - `hud.clueCounter` is a template: the UI replaces `{found}` and `{total}`.
// - Amounts are written in VND. Next to 300 million, 20 million and 320 million
//   in the briefing and debrief text, the EN text adds an approximate USD value
//   (script section 4). The rate and its date are in `enMeta` (index.ts).
//   300,000,000 VND = about USD 11,500; 20,000,000 VND = about USD 770;
//   320,000,000 VND = about USD 12,300 (1 USD = 25,971 VND, 2026-12-02).
export const en: Record<string, string> = {
  // Case_Catalog titles (script section 2). The Case #01 title is also the HUD title.
  'case.case_01_dem_xe_so.title': `Case #01 — The Torn Passbook`,
  'case.case_02.title': `Case #02 — The Other End`,
  'case.case_03.title': `Case #03 — The 2 A.M. Boat Ride`,

  // CASE_SELECT (authored draft)
  'caseSelect.comingSoonNotice': `Case #02 — The Other End is coming soon. It is not playable in this demo.`,

  // HUD header (script section 3)
  'hud.location': `Ms. Lan's living room`,
  'hud.clueCounter': `Clues found: {found}/{total}`,

  // HUD stages (script sections 3, 6 and 7; the rest are authored drafts)
  'hud.stage.arrival.objective': `Search the room and collect clues`,
  'hud.stage.arrival.question': `What made Ms. Lan tear up her passbook?`,
  'hud.stage.phoneLocked.objective': `Find the phone's 4-digit passcode`,
  'hud.stage.phoneLocked.question': `Where in the room could the passcode be written down?`,
  'hud.stage.loanNote.objective': `Keep searching to find out what the 20 million is for`,
  'hud.stage.loanNote.question': `She already lost all 300 million. Why does Ms. Lan urgently need 20 million before midnight?`,
  'hud.stage.connect.objective': `Compare the loan note with the officer's messages`,
  'hud.stage.connect.question': `Are the loan note and the "officer" messages connected?`,
  'hud.stage.allClues.objective': `Connect the clues on the Deduction Board`,
  'hud.stage.allClues.question': `Which cards belong together?`,
  'hud.stage.reconstruct.objective': `Open the Deduction Board to reconstruct the case`,
  'hud.stage.reconstruct.question': `At 23:15, what did Ms. Lan see?`,
  'hud.stage.flashback.objective': `You are Ms. Lan`,
  'hud.stage.flashback.question': `How was she drawn in, day by day?`,
  'hud.stage.decision.objective': `Choose what Ms. Lan does on her phone`,
  'hud.stage.decision.question': `What will you do?`,

  // Clock labels (script sections 3 and 9)
  'clock.present': `23:40`,
  'clock.decision': `23:15`,
  'clock.beat1Date': `Oct 10`,
  'clock.beat2Date': `Oct 12`,
  'clock.beat3Date': `Oct 15`,

  // Clue cards (script section 6, "Clue obtained")
  'clue.CLUE_01.title': `Small-win bait`,
  'clue.CLUE_01.summary': `At first the victim deposited small amounts and was allowed to withdraw real profits very easily to build trust.`,
  'clue.CLUE_02.title': `Unusual 20-million emergency loan`,
  'clue.CLUE_02.summary': `Even after losing 300 million, the victim is frantically borrowing another 20 million tonight for a different reason.`,
  'clue.CLUE_03.title': `Isolation & hiding from family`,
  'clue.CLUE_03.summary': `The scammer exploited financial pressure and forced the victim to keep it secret so nobody could warn her in time.`,
  'clue.CLUE_04.title': `Fake exchange on a newly created domain & the "syntax error" excuse`,
  'clue.CLUE_04.summary': `The site was created 11 days ago, is not licensed, and reports an input error to block withdrawals and demand more deposits.`,
  'clue.CLUE_05.title': `AI-generated expert photo`,
  'clue.CLUE_05.summary': `The 6-finger hand and the distorted text are typical signs of an AI-generated image. They are signs to verify; together with the unverifiable "guaranteed 20% per day" promise, they show the expert's identity cannot be trusted.`,
  'clue.CLUE_06.title': `Group full of fake shill accounts`,
  'clue.CLUE_06.summary': `The crowd boasting about profits is staged to create FOMO (fear of missing out).`,
  'clue.CLUE_07.title': `Double trap: fake money-recovery officer`,
  'clue.CLUE_07.summary': `The scammer uses an AI-generated officer photo to trick the panicking victim into paying another 20 million a second time.`,

  // Conclusions (script section 7)
  'ded.DED_01.heading': `The trust-building show`,
  'ded.DED_01.text': `The scammers used an AI identity, shills boasting profits, and small withdrawals to break down Ms. Lan's guard.`,
  'ded.DED_02.heading': `The strike on the fear of loss`,
  'ded.DED_02.text': `After forcing the victim to hide it from family and cash out 300 million, the fake exchange locked withdrawals to wear her down.`,
  'ded.DED_03.heading': `The "Double Trap" finisher`,
  'ded.DED_03.text': `When Ms. Lan desperately asked for help online, the scammers immediately impersonated authorities with an AI photo to take the last 20 million she borrowed before midnight.`,

  // Reconstruct lead line (script section 7)
  'reconstruct.leadLine': `At 23:15, what did Ms. Lan see?`,

  // Phone (script sections 6 and 7)
  'phone.findPasscode': `Find the 4-digit passcode somewhere in the room`,
  'phone.wrongPasscode': `Wrong passcode`,
  'phone.trapWarning': `This is an urgency-pressure trap: a deadline plus a fee. Authorities NEVER charge fees to recover money online. Look again at who receives the money.`,

  // Hints (script section 7; the area and highlight lines are authored drafts)
  'hint.area.OBJ_01': `Take a closer look at the main desk. The torn passbook and the notebook may tell you more.`,
  'hint.area.OBJ_02': `Have you checked under the desk carefully?`,
  'hint.area.OBJ_03': `Have you looked at the wooden cabinet? Check behind the family photo.`,
  'hint.area.OBJ_04': `The laptop on the work desk is still on. Look at what is open on it.`,
  'hint.area.OBJ_05': `Have you picked up the phone on the shelf?`,
  'hint.passcode': `The phone is locked. Try looking for a passcode note around the main desk.`,
  'hint.question.DED_01': `Why did Ms. Lan trust the expert and the whole group?`,
  'hint.question.DED_02': `Why couldn't she withdraw the 300 million, and why was she alone?`,
  'hint.question.DED_03': `Who was the 20 million loan meant for?`,
  'hint.pairHighlight': `These two cards look related. Try combining them.`,
  'hint.fullHighlight': `These are all the cards of one conclusion you have not solved yet.`,
  'hint.reconstruct': `All three conclusions are solved. Open the Deduction Board and press Reconstruct the case.`,

  // Flashback (script section 9)
  'beat.1.content': `Ms. Lan sees "Master Quang"'s ad promising "Guaranteed 20% profit per day". The laptop shows a 2 million test deposit order.`,
  'beat.1.depositResult': `+2,400,000 VND RECEIVED`,
  'beat.1.explanation': `The first win is real money, paid to win her trust before the big deposit.`,
  'beat.2.content': `She deposits 10 million and withdraws 12.5 million. Group messages keep popping up: "Congrats sister Lan!", "Get the 300M VIP package before the slots run out!".`,
  'beat.2.explanation': `Most of the cheering group are fake accounts. When everyone seems to be winning, doubting feels foolish.`,
  'beat.3.content': `"Master Quang" says tonight is the last VIP slot and she must not tell Minh. The balance of 300,000,000 VND she just deposited instantly turns bright red: ACCOUNT FROZEN — SYNTAX ERROR. Messages from "Master Quang" disappear (User does not exist).`,
  'beat.3.explanation': `'Last slot' and 'don't tell Minh' rushed her and cut her off from family. Once the 300 million was in, the account froze and the 'expert' was gone.`,
  'beat.4.officerMessage': `Ms. Lan! Your 300 million recovery file has been approved. Just transfer the 20 million verification fee before 00:00 and the money comes back right away. Absolutely DO NOT tell your son or the ward police, or the operation will leak and you'll lose all 300 million!`,
  'beat.4.incomingCall': `Incoming call: Minh (Son)`,
  'choice.CHOICE_A.caption': `Listen to "Lt. Col. Hung" and transfer the 20 million emergency loan to save the 300 million.`,
  'choice.CHOICE_B.caption': `Turn off the phone and not transfer more, but also reject her son's call out of fear of worrying him and shame.`,
  'choice.CHOICE_C.caption': `Cut contact with the impersonator, screenshot all the evidence (domain, account number, chat history), answer her son's call, tell him the truth and go to the ward police together right away.`,

  // Consequences (script section 9): .text is the Result sentence, then the Explanation
  'consequence.bad.title': `Bad Ending`,
  'consequence.bad.text': `The money is deducted immediately, then the "Lt. Col. Hung" account blocks her: a total loss of 320 million (about USD 12,300) plus the emergency loan debt. Tonight's choice cost the extra 20 million (about USD 770); the first 300 million (about USD 11,500) was lost before 23:15. No government agency charges a fee to recover scammed money, so paying the 'verification fee' only lost another 20 million.`,
  'consequence.bad.money': `300,000,000 VND (about USD 11,500) was lost before 23:15. This choice lost another 20,000,000 VND (about USD 770): 320,000,000 VND in total (about USD 12,300), plus the emergency loan debt.`,
  'consequence.neutral.title': `Neutral Ending`,
  'consequence.neutral.text': `She avoids the 20 million (about USD 770) double trap, but misses the golden window to report to the bank or the police and falls into a mental crisis enduring it alone. She keeps the 20 million; the 300 million (about USD 11,500) was already lost before 23:15. Declining the call kept the 20 million, but she still faced it alone, and nobody helped her report in time.`,
  'consequence.neutral.money': `300,000,000 VND (about USD 11,500) was lost before 23:15. The 20,000,000 VND (about USD 770) is kept.`,
  'consequence.best.title': `Best Ending`,
  'consequence.best.text': `The double trap is stopped completely, the 20 million (about USD 770) is kept, the digital evidence is preserved in time for the authorities, and the scammers are less able to trick others. The 300 million (about USD 11,500) was already lost before 23:15, and this ending does not promise it will come back. She tells Minh the truth, saves screenshots of the domain, account number and chat, and goes to the ward police with him. Answering Minh broke the isolation. Together they saved the evidence and reported it, and she kept the 20 million.`,
  'consequence.best.money': `300,000,000 VND (about USD 11,500) was lost before 23:15. The 20,000,000 VND (about USD 770) is kept. This ending does not promise the 300,000,000 VND will come back.`,

  // Debrief timeline (script section 10.1)
  'debrief.timeline.1': `Step 1 (Bait): Small wins & real withdrawals → breaks down defenses.`,
  'debrief.timeline.2': `Step 2 (Shills): A 48-member chat group in which 46 accounts are fake & an AI expert photo → creates a crowd effect.`,
  'debrief.timeline.3': `Step 3 (Lock & Isolate): Tells her to hide it from family, reports a syntax error to lock the 300 million (about USD 11,500) → pushes her into panic.`,
  'debrief.timeline.4': `Step 4 (Double Trap): Impersonates an officer with an AI photo promising fee-based money recovery → drains the victim a second time.`,

  // Debrief skills and levels (script section 10.2)
  'debrief.skill.findSource.name': `Find the source`,
  'debrief.skill.analyze.name': `Analyze`,
  'debrief.skill.evaluate.name': `Evaluate`,
  'debrief.skill.actCorrectly.name': `Act correctly`,
  'debrief.skill.shareResponsibly.name': `Share responsibly`,
  'debrief.level.good': `Good`,
  'debrief.level.pass': `Pass`,
  'debrief.level.needsAttention': `Needs attention`,

  // "What you did" lines (script section 10.2 table; authored drafts of its conditions)
  'debrief.line.findSource.pass': `You used the domain check on the exchange.`,
  'debrief.line.findSource.good': `You used the domain check and also read the ward police leaflet from the wastebasket.`,
  'debrief.line.analyze.pass': `You spotted the 6-finger hand, the distorted text, the bots in the chat group and at least 1 sign in the officer's messages.`,
  'debrief.line.analyze.good': `You found all 3 signs in the officer's messages.`,
  'debrief.line.evaluate.needsAttention': `You clicked the transfer button in the trap.`,
  'debrief.line.evaluate.good': `You did not click the transfer button.`,
  'debrief.line.actCorrectly.needsAttention': `As Ms. Lan, you transferred the 20 million to "Lt. Col. Hung".`,
  'debrief.line.actCorrectly.pass': `As Ms. Lan, you turned off the phone and did not transfer, but you declined Minh's call.`,
  'debrief.line.actCorrectly.good': `As Ms. Lan, you cut contact with the impersonator and answered Minh's call.`,
  'debrief.line.shareResponsibly.needsAttention': `You did not tell Minh the truth or save the evidence.`,
  'debrief.line.shareResponsibly.good': `You saved the evidence and told Minh the truth.`,

  // Other debrief lines (script sections 10.2, 10.5, 10.6)
  'debrief.mistakenTransferLine': `Under that pressure many people click, and that is how Ms. Lan was pulled in.`,
  'debrief.shareInvite': `Send the Family Rule Card to your family.`,
  'debrief.scammedLine': `If you have been scammed: go directly to the police to report it, and do not pay any service that promises to "recover" the money.`,
  'debrief.fictionNote': `The characters, the exchange, the domain and the "Department for Recovery of Frozen Capital" are fictional. The articles linked in this debrief are real cases.`,

  // Rule Card (script section 10.4)
  'debrief.rule.1': `Unusually high returns and small withdrawals allowed first are signs of bait. Stop and check whether the platform is licensed before adding more money.`,
  'debrief.rule.2': `No government agency charges fees to "recover scammed money" online or via a personal bank account.`,
  'debrief.rule.3': `The more someone rushes you to transfer money and forbids telling your family → the more certain it is a scam. Stop for 5 minutes and call a family member right away!`,

  // News links (script section 10.3)
  'debrief.news.1.title': `Ministry of Public Security: Hai Phong police break up a cyber fraud ring that took over 44.5 billion VND`,
  'debrief.news.1.description': `Victims were first allowed to win and withdraw small amounts to build trust, then blocked from withdrawing with excuses such as system errors or account verification. The case used a fake gambling site rather than an investment exchange; the tactic matches the "Small-win bait" and "Fake exchange" clues.`,
  'debrief.news.1.languageNote': `(article in Vietnamese)`,
  'debrief.news.2.title': `Nhân Dân: Warning about scammers impersonating the Ministry of Public Security to help "recover" scammed money`,
  'debrief.news.2.description': `Fake police units and law offices target people who were already scammed and take money from them a second time; the ministry advises reporting directly to the police. Matches the "Double Trap" conclusion and the choice to answer Minh and report together.`,
  'debrief.news.2.languageNote': `(article in Vietnamese)`,
};
