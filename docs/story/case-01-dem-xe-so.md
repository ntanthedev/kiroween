# GAME DESIGN SPECIFICATION — CASE #01: THE TORN PASSBOOK (ĐÊM XÉ SỔ) — THE DOUBLE TRAP

> English translation of the approved script. The Vietnamese original is kept in [`case-01-dem-xe-so.vi.md`](case-01-dem-xe-so.vi.md) and is the source for Vietnamese in-game text.

## 1. PROJECT OVERVIEW
- **Genre:** 3D first-person psychological detective game for the web (low-poly / low-budget visuals, dark and mildly eerie atmosphere, combined with simulated interactive 2D screens).
- **Target play time (MVP demo):** 6–10 minutes.
- **Educational core:** Train critical thinking and 5 Media Literacy skills: (1) Find the source, (2) Analyze, (3) Evaluate, (4) Create/share content responsibly, (5) Act correctly.
- **UI/UX style:** Dark interface with a psychological-horror feel (film grain, light glitch, red vignette pulsing with the heartbeat under stress), but text always stays sharp and readable.
- **Horror level:** Light psychological scares (flickering lights, knocks on the door, a shadow passing the window, glitching AI faces). NO heavy jumpscares that are offensive or hide investigation information.

---

## 2. GAME FLOW ARCHITECTURE (GAME STATE MACHINE)

In every case, the player first investigates the aftermath, then plays the insider. The game runs through the 7 states below in order, with one exception: during the investigation the player can move back and forth between `ACT1_INVESTIGATION_3D` and `ACT2_DEDUCTION_BOARD` until they press **Reconstruct the case**.

1. `START_MENU`: Choose language (`VI` / `EN`), a **Reduce effects** option, **Start** button. Language and Reduce effects are player preferences: they can also be changed from the pause menu without losing progress, and a restart keeps them.
2. `CASE_SELECT`: Case file board.
   - **Case #01 — The Torn Passbook** (`UNLOCKED` — goes straight into this case).
   - **Case #02 — The Other End** (`LOCKED`; after finishing case 1 it shows as `COMING SOON`, and selecting it only shows a notice. The demo has no playable Case #02. "Case #01 finished" survives restarts during the session and is not saved when the page reloads).
   - **Case #03 — The 2 A.M. Boat Ride** (`LOCKED`).
3. `CASE_BRIEFING`: Case intake screen (2D overlay + distress call audio). The player presses **Accept the case & Go to the scene**.
4. `ACT1_INVESTIGATION_3D`: First-person view inside the 3D room in the **Present (23:40)** state. The player walks around (WASD + mouse) and interacts (`E`) with objects to see the aftermath and collect 7 Clue Cards (`CLUE_01` -> `CLUE_07`), while facing psychological traps and light scares.
5. `ACT2_DEDUCTION_BOARD`: Open the Deduction Board (`Q` or interact with the board on the wall) at any time during the investigation to combine Clue Cards into **3 Core Conclusions**, in any order. A conclusion forms as soon as the player has its cards and combines them; the player does not need all 7 clues first. Closing the board returns to the room. If stuck, press `H` for the Assistant to give tiered hints. After the last conclusion appears, the board shows all three conclusions as one chain; the player reads it and then presses **Reconstruct the case**.
6. `ACT3_FLASHBACK_POV`: When the player presses **Reconstruct the case** -> a time-rewind effect, exactly once per run. Reuses the same 3D room with different lighting and a few props switched to the **Flashback** state. The player plays as **Ms. Lan (the victim)**: a few short dated beats show how the manipulation built up over the previous days, then the flashback returns to real time at **23:15**, where the player makes the **Final Decision**.
7. `ACT4_DEBRIEF`: A four-step recap of events in which each step names its psychological tactic, a level for each of the 5 Media Literacy skills, the consequences of the two choices not taken, links to real news reports, and download of the **3-Step Rule Card** to send to family. From here the player can **Play Case #01 again** (new run from `CASE_BRIEFING`) or go **Back to the case board** (`CASE_SELECT`).

---

## 3. HUD & CONTROLS IN 3D

- **Movement:** `W A S D` to walk, move the mouse to turn the camera (Pointer Lock).
- **Interaction:** When the screen center points at an interactable object, a label bar appears in the middle: `[Object name • E: action]`. Pressing `E` opens a 2D interface: the game releases Pointer Lock and stops movement so the player can read and use the mouse. On close (`ESC` or the `X` button), movement and camera control resume only once Pointer Lock is back. If the browser has not returned it, a **Click to continue** button appears.
- **Top-left HUD:**
  - Case name: `CASE #01: THE TORN PASSBOOK`
  - Location: `Ms. Lan's living room`
  - Search progress: `Clues found: X/7`
  - Current objective & Open question (updated dynamically with progress). Stages: entering the room (*"What made Ms. Lan tear up her passbook?"*), phone still locked, after `CLUE_02` (the open question in section 6), holding both `CLUE_02` and `CLUE_07` (*"Are the loan note and the 'officer' messages connected?"*), all 7 clues found, all three conclusions solved (*"Open the Deduction Board to reconstruct the case"*), the flashback (*"You are Ms. Lan"*), and 23:15 (*"What will you do?"*). Final wording is set by the author.
- **Top-right HUD:** Pause button (`II`; the pause menu offers Language, Reduce effects, and **Play this case again**, which asks for confirmation because it erases the run's progress) and a clock showing the time (`23:40` during the investigation -> rewinds to `23:15` when the flashback returns to real time; earlier flashback beats show their date).
- **Bottom HUD bar:** Shortcuts `Tab: Notebook (view collected cards)` | `Q: Deduction board` | `H: Assistant (Hints)`.

---

## 4. OPENING SCRIPT (CASE BRIEFING)

- **Setting:** The player is a freelance investigator who specializes in cyber fraud cases.
- **Intake scene (dark 2D overlay, pulsing call waveform):**
  - **Caller:** Minh (22, Ms. Lan's son — urgent voice, rain in the background).
  - **Dialogue:**
    > *"Please, you have to help my mom! About twenty minutes ago I video-called home and saw her panicking, crying while she tore up her 300-million savings passbook, then she ran out of the house into the rain. I can't reach her anymore. Her laptop and phone are still lying in the living room, the screen keeps flashing some bright red investment board. I'm rushing back from work but the traffic is terrible. I've sent you the door code. Please go in and find out what pushed my mom to do that!"*
- **Transition:** The screen fades to black -> a door lock clicks open -> rain outside the window -> the camera opens inside the 3D room.
- **EN amounts:** the EN text shows an approximate USD amount next to VND in the briefing and the debrief (for example next to 300 million and 20 million). The exchange rate used and its date are recorded with the EN text.

---

## 5. 3D ROOM DESIGN (1 MAP — 2 STATES)

Build only **one room** (compact, about 5 m x 6 m, a Vietnamese family living room with a home work corner) to keep development time short.

### Comparing the 2 states of the same room:

| Element | State 1: Present (`23:40` - Detective role) | State 2: Flashback (`23:15` - Ms. Lan role) |
| :--- | :--- | :--- |
| **Lighting** | Cold blue-grey, ceiling tube light flickers slightly, deep dark corners | Dim warm yellow at first, gradually shifting to cold red as pressure rises |
| **PC desk chair** | Pushed over to one side in a mess (sign of a hurried escape) | Neatly in front of the desk (player sits in place or stands close to the desk) |
| **Savings passbook** | Torn in half and scattered on the desk | Intact, next to the keyboard |
| **Laptop screen** | Bright red text `"ACCOUNT FROZEN - SYNTAX ERROR"` | Starts with a smooth green profit interface -> gradually turns into red error messages |
| **Phone** | Face down on the shelf, screen lit showing `12 missed calls from Son` | Right next to her hand, vibrating nonstop as the "Officer" messages arrive, then ringing when Minh calls |
| **Window** | Rain falling, light thunder and lightning outside the glass | Heavier rain, the curtain sways slightly |

---

## 6. DETAILS OF THE 6 INTERACTION POINTS & 7 CLUES (ACT 1)

On entering the room, the player immediately sees the aftermath (torn passbook, red screen, vibrating phone) and walks around the room interacting with the following 6 objects:

### 1. `OBJ_01` — Main desk: The torn savings passbook & handwritten notebook
- **Action:** Press `E` for a 2D close-up.
- **Content:**
  - A bank savings passbook torn in half, showing an early-withdrawal settlement of `300,000,000 VND`.
  - Ms. Lan's handwritten notebook:
    - *Oct 10:* "Tried depositing 2 million following Master Quang. 20 minutes later I withdrew 2.4 million, easy."
    - *Oct 12:* "Deposited another 10 million, withdrew 12.5 million. Everyone in the group is showing off profits."
    - *Oct 15:* "Master says tonight is the last VIP slot, I need the full 300 million to keep my rank. Must not tell Minh or the internal slot will leak."
  - At the bottom corner of the page is a sticky note: **`Phone PIN: 2009`** with a small line *"20/09, Minh's birthday"* (day and month, so it does not read as a birth year for 22-year-old Minh).
- **Clue obtained:**
  - `CLUE_01`: **[Small-win bait]** — At first the victim deposited small amounts and was allowed to withdraw real profits very easily to build trust.
- **Logic unlock:** The PIN `2009` unlocks `OBJ_05` (Phone). The phone accepts the correct PIN at any time; the note is where the player learns it.

### 2. `OBJ_02` — Under the desk: Plastic wastebasket
- **Action:** The player walks around the desk, looks down under it and presses `E` to search the wastebasket.
- **Content:**
  - A **ward police leaflet warning about online investment scams**, crumpled and thrown away. Optional: the player can unfold and read it. It is an official, independent source that Ms. Lan ignored. Reading it counts toward the "Find the source" skill (section 10.2) but is not needed for any clue.
  - A **hastily handwritten loan note** (shaky handwriting): *"Need to raise 20,000,000 VND urgently before 00:00 tonight to pay the disbursement fee for the 300M recovery file"*.
- **Clue obtained:**
  - `CLUE_02`: **[Unusual 20-million emergency loan]** — Even after losing 300 million, the victim is frantically borrowing another 20 million tonight for a different reason.
- **HUD open question update:** *"She already lost all 300 million. Why does Ms. Lan urgently need 20 million before midnight?"*

### 3. `OBJ_03` — Wooden cabinet: Family photo frame & bills
- **Action:** Press `E` to examine.
- **Content:** A photo of Ms. Lan with her son Minh. Tucked behind it are a roof repair notice and household bills, plus a note she copied from the "expert": *"Keep this absolutely confidential from your family"*.
- **Clue obtained:**
  - `CLUE_03`: **[Isolation & hiding from family]** — The scammer exploited financial pressure and forced the victim to keep it secret so nobody could warn her in time.

### 4. `OBJ_04` — Work desk: Laptop (2D mini-app: Browser + Image Magnifier)
- **Action:** Press `E` to switch to the 2D computer screen. There are 2 browser tabs and an investigation toolbar below with **`[Check Domain]`** and **`[Image Magnifier]`**.
- **Tab 1 — "VN-ProTrade" exchange:**
  - A fake candlestick chart interface with a flashing red dialog: *"SYSTEM ERROR: You entered an incorrect withdrawal syntax. Please deposit an additional 50,000,000 VND to verify your account"*.
  - Use **`[Check Domain]`** on the address bar `https://vn-protrade-vip99.example/withdraw` (a fictional domain: the `.example` ending is reserved and never points to a real site):
    - Result: the domain was registered **11 days ago**, anonymous foreign server, **NOT** on the list of licensed financial services. These are warning signs to verify, not proof on their own. Together with the blocked withdrawal and the demand for more money, they point to a fake exchange.
  - **Clue obtained `CLUE_04`:** **[Fake exchange on a newly created domain & the "syntax error" excuse]** — The site was created 11 days ago, is not licensed, and reports an input error to block withdrawals and demand more deposits.
- **Tab 2 — Ad page "Financial expert Tran Quang":**
  - Shows a photo of "Master Quang" in a suit holding an international finance certificate, and an ad video "Guaranteed 20% profit per day".
  - Use **`[Image Magnifier]`** to hover over the photo and click the **2 anomalies**:
    1. **The hand holding the certificate has 6 fingers** with fused joints.
    2. **The text on the certificate is distorted gibberish** (a typical AI image text-generation error).
  - **Clue obtained `CLUE_05`:** **[AI-generated expert photo]** — The 6-finger hand and the distorted text are typical signs of an AI-generated image. They are signs to verify; together with the unverifiable "guaranteed 20% per day" promise, they show the expert's identity cannot be trusted.

### 5. `OBJ_05` — Side shelf / desk end: Vibrating phone (2D mini-app: PIN entry + Chat + X-Ray)
- **Action:** Press `E` to pick up the phone.
- **Unlock step:** The lock screen shows `12 missed calls from Minh (Son)`. The player enters the PIN `2009` found at `OBJ_01`. While the notebook has not been read, the lock screen also shows *"Find the 4-digit passcode somewhere in the room"*. The correct PIN is accepted at any time. A wrong PIN shakes the lock screen and shows *"Wrong passcode"*; attempts are unlimited and the phone never locks the player out.
- **Messages app with 2 chat threads:**
  - **Thread 1 — Group "REAL-WORLD INVESTMENT VIP CLUB (48 members)":**
    - The whole group is flooded with messages showing off 50M and 100M profit transfer screenshots and praising "Master Quang".
    - Use the **`[Account Check / X-Ray]`** tool on group members:
      - Result: 46/48 accounts were all created within 1 week, avatars share AI traits, messages are sent exactly 3 seconds apart (bots / scripted shills).
    - **Clue obtained `CLUE_06`:** **[Group full of fake shill accounts]** — The crowd boasting about profits is staged to create FOMO (fear of missing out).
  - **Thread 2 — Private messages from "Lt. Col. Hung — Department for Recovery of Frozen Capital":**
    - Appeared right after Ms. Lan posted a plea for help in a Facebook group *"Exposing scams"*.
    - This account sends a photo in military uniform holding an official ID card, promises to recover the full 300 million within 24 hours, but demands an urgent transfer of **20,000,000 VND as a "payment gateway unlock fee"** to the personal account `NGUYEN VAN D***` before 00:00 tonight.
    - Use **`[Image Magnifier]`** on the officer's messages to mark the evidence. There are 3 findings: the rank insignia is misplaced / not to regulation, the name plate text is distorted (AI image), and the receiving account holder is an individual, not a government agency. Marking at least 1 finding counts as marking the evidence; marking all 3 raises the "Analyze" skill (section 10.2).
    - **PSYCHOLOGICAL TRAP TRIGGERS HERE (`TRAP_01`, the first time thread 2 is opened in a run; it never retriggers):**
      - While the player is reading, a flood of fake message pop-ups covers the screen: *"You have 15 minutes before the system closes your file!"*, *"Transfer now or you lose all 300 million!"*.
      - **Effect:** The screen border slowly turns red, a fast heartbeat sounds, and a flashing red button **`[TRANSFER 20,000,000 VND NOW]`** appears. There is no countdown.
      - *If the player clicks it by mistake:* This is a simulated interface; no money in the story moves during Act 1. The "Evaluate" skill drops to *Needs attention* (once per run; further clicks only show the warning again). The assistant shows a short, neutral warning that names the tactic and what to check: *"This is an urgency-pressure trap: a deadline plus a fee. Authorities NEVER charge fees to recover money online. Look again at who receives the money."* The flood stops, the player returns to the messages, can reread them, and can still obtain `CLUE_07` below.
      - *If the player closes the phone while the trap is running:* reopening thread 2 shows the flood again until the trap is resolved, without replaying the knock (`SCARE_04` plays once per run).
      - The transfer button is never the default keyboard focus, so `Enter` or `E` cannot press it by accident.
      - *If the player calmly presses `[Close / Verify]` and marks the evidence (whether or not they clicked by mistake earlier):* the flood is dismissed and the transfer button does not come back for the rest of the run.
    - **Clue obtained `CLUE_07`:** **[Double trap: fake money-recovery officer]** — The scammer uses an AI-generated officer photo to trick the panicking victim into paying another 20 million a second time.

### 6. `OBJ_06` — Pinboard on the wall (or shortcut `Q`): Deduction Board (ACT 2)
- Opens a 2D drag-and-drop / red-string interface for connecting Clue Cards. It can be opened at any time during the investigation; closing it (`ESC` or `X`) returns to the room.

---

## 7. CLUE COMBINATION LOGIC & HINT SYSTEM (DEDUCTION GRAPH)

The player must correctly combine **3 deduction clusters** on the Deduction Board (`Q`) to finish the investigation. The clusters can be solved in any order, and a cluster can be solved as soon as its cards are collected; solving `DED_03` first does not end the investigation. After the last of the three conclusions appears, the board lays out all three as one chain (bait -> locking the 300 million -> double trap) so the player rereads the whole case. Only then does the **Reconstruct the case** button appear, with the line *"At 23:15, what did Ms. Lan see?"*. Pressing it starts Act 3. If the player closes the board without pressing it, the button is still there when the board is reopened, and the HUD objective points back to the board.

| Conclusion ID | Cards to combine | Conclusion unlocked |
| :--- | :--- | :--- |
| `DED_01` | `CLUE_01` (Small-win bait) + `CLUE_06` (Fake account group) + `CLUE_05` (AI expert) | **The trust-building show:** The scammers used an AI identity, shills boasting profits, and small withdrawals to break down Ms. Lan's guard. |
| `DED_02` | `CLUE_04` (newly created exchange domain with "syntax error") + `CLUE_03` (Isolation, hiding it from her son) | **The strike on the fear of loss:** After forcing the victim to hide it from family and cash out 300 million, the fake exchange locked withdrawals to wear her down. |
| `DED_03` | `CLUE_02` (20M loan note) + `CLUE_07` (AI recovery officer) | **The "Double Trap" finisher:** When Ms. Lan desperately asked for help online, the scammers immediately impersonated authorities with an AI photo to take the last 20 million she borrowed before midnight. |

**Assistant system (`H`):**
- If fewer than 7 clues are found: the Assistant only hints at an area that still holds a clue (e.g. *"Have you checked under the desk carefully?"* or *"The phone is locked. Try looking for a passcode note around the main desk."*). While the phone is locked and the notebook has not been read, it points to the notebook first.
- If all clues are found and fewer than 2 wrong combinations were made: the Assistant asks the question behind one unsolved conclusion (e.g. *"Who was the 20 million loan meant for?"*).
- After 2 wrong combinations: the Assistant lightly highlights in yellow one pair of related cards.
- After 4 wrong combinations: the Assistant highlights all the cards of one unsolved conclusion.
- Wrong combinations are counted from the start of the run. Using hints never lowers a skill level.

---

## 8. LIGHT SCARES & PSYCHOLOGICAL EFFECTS (SCARE TRIGGERS)

| Event ID | Trigger condition | Visual / 3D effect | Audio effect |
| :--- | :--- | :--- | :--- |
| `SCARE_01` | First time closing `OBJ_01` (torn passbook) | The ceiling tube light flickers twice, then stays dim. | Buzzing fluorescent tube + a clock ticking louder and louder. |
| `SCARE_02` | Opening `OBJ_02` (wastebasket) and picking up the loan note | Lightning flashes through the window, a faint dark shadow appears behind the curtain and vanishes. | Low rolling thunder + window glass rattling slightly. |
| `SCARE_03` | Hitting the 6-finger hand on the laptop (`OBJ_04`) | The laptop screen glitches for 0.3 s, the AI face distorts slightly in red and black. | Short static burst. |
| `SCARE_04` | Triggering the message trap on the phone (`OBJ_05`). Once per run. | The 3D room behind darkens, the screen border turns red with the heartbeat; after 3 seconds there is a knock on the door. | Fast heartbeat + 3 deep knocks `knock - knock - knock`. |
| `SCARE_05` | Pressing **Reconstruct the case** after the last of the three conclusions (any order). Once per run. | All room lights cut out -> VHS noise -> the top-right clock spins back from `23:40`; the dated flashback beats follow, and the clock settles on `23:15` when the flashback returns to real time. | Cassette rewind sound + heavy breathing transitioning into Ms. Lan's POV. |

With **Reduce effects** on, every scare still plays at the same moment, but flicker, VHS noise, glitches and screen shake are toned down for players sensitive to flashing light. Sounds stay.

---

## 9. ACT 3: FLASHBACK & PLAYING THE INSIDER (SWITCH POV — 23:15)

After the player presses **Reconstruct the case**, the game puts the player **directly in Ms. Lan's role** in the same 3D room (flashback state). Short beats from her point of view, each labeled with its date, show how the manipulation built up. The flashback then returns to real time at `23:15`, the moment where she could still act differently. The 300 million was already lost before this moment.

### Sequence (the dated beats are short; the decision has no time limit):

Each beat plays its short effect, then waits; the player presses to move to the next beat. Nothing advances on its own. Beats 1–3 each end with one short explanation line, shown after the action or information it explains; the player then presses to continue. Beat 4 has no explanation before the choice: after the choice, the consequence screen shows the result and explanation of the chosen action only. Explanations add no score and no extra step.
1. **Beat 1 — Oct 10: The bait:**
   - Ms. Lan sees "Master Quang"'s ad promising "Guaranteed 20% profit per day".
   - The laptop shows a 2 million test deposit order -> the player presses `[Confirm]`.
   - The screen flashes bright green, small fireworks, a cheerful *"Ting!"*: **`+2,400,000 VND RECEIVED`**.
   - **Explanation (shown under the result after Confirm):** *"The first win is real money, paid to win her trust before the big deposit."*
2. **Beat 2 — Oct 12: Trusting the group:**
   - She deposits 10 million and withdraws 12.5 million.
   - Group messages keep popping up: *"Congrats sister Lan!"*, *"Get the 300M VIP package before the slots run out!"*.
   - **Explanation (shown after the group messages):** *"Most of the cheering group are fake accounts. When everyone seems to be winning, doubting feels foolish."*
3. **Beat 3 — Oct 15: The sudden crash:**
   - "Master Quang" says tonight is the last VIP slot and she must not tell Minh.
   - Quick cut: the balance of `300,000,000 VND` just deposited instantly turns bright red: **`ACCOUNT FROZEN — SYNTAX ERROR`**.
   - The 3D room lighting turns cold red. The screen shakes slightly. Messages from "Master Quang" disappear (`User does not exist`).
   - **Explanation (shown after the messages disappear):** *"'Last slot' and 'don't tell Minh' rushed her and cut her off from family. Once the 300 million was in, the account froze and the 'expert' was gone."*
4. **Beat 4 — Tonight, 23:15 (real time): The double trap closes in (Moment of Decision):**
   - The phone next to her hand vibrates wildly. A message window from **"Lt. Col. Hung - Capital Recovery"** pops up:
     > *"Ms. Lan! Your 300 million recovery file has been approved. Just transfer the 20 million verification fee before 00:00 and the money comes back right away. Absolutely DO NOT tell your son or the ward police, or the operation will leak and you'll lose all 300 million!"*
   - More messages keep flooding in. At the same time, an incoming call from **Minh (Son)** rings in the corner of the screen.
   - The screen border turns deep red, the heartbeat pounds. There is no countdown: the player has as much time as they need to read. The ending is recorded only when the player actively chooses 1 of 3 actions; clicking more than once still records a single result.
   - The choices are actions on Ms. Lan's phone, each with a short caption saying what it means: **`Transfer 20,000,000 VND`** in the chat with "Lt. Col. Hung" is Choice A; **`Decline`** on Minh's incoming call (the phone then turns off) is Choice B; **`Answer`** on Minh's call is Choice C. The actions accept clicks only after the messages and the call are fully shown, so a leftover click from the previous beat cannot make a choice:
     - **Choice A:** *Listen to "Lt. Col. Hung" and transfer the 20 million emergency loan to save the 300 million.*
       - **Result (Bad Ending):** The money is deducted immediately -> the "Lt. Col. Hung" account blocks her -> a total loss of 320 million plus the emergency loan debt. Tonight's choice cost the extra 20 million; the first 300 million was lost before 23:15.
       - **Explanation (on the consequence screen, chosen action only):** *"No government agency charges a fee to recover scammed money, so paying the 'verification fee' only lost another 20 million."*
     - **Choice B:** *Turn off the phone and not transfer more, but also reject her son's call out of fear of worrying him and shame.*
       - **Result (Neutral Ending):** Avoids the 20 million double trap, but misses the golden window to report to the bank/police and falls into a mental crisis enduring it alone. She keeps the 20 million; the 300 million was already lost before 23:15.
       - **Explanation (on the consequence screen, chosen action only):** *"Declining the call kept the 20 million, but she still faced it alone, and nobody helped her report in time."*
     - **Choice C:** *Cut contact with the impersonator, screenshot all the evidence (domain, account number, chat history), answer her son's call, tell him the truth and go to the ward police together right away.*
       - **Result (Best Ending):** Completely stops the double trap, keeps the 20 million, preserves digital evidence in time for the authorities, and helps stop the scammers from tricking others. The 300 million was already lost before 23:15, and this ending does not promise it will come back. The consequence scene shows her telling Minh the truth, saving screenshots of the domain, account number and chat, and going to the ward police with him.
       - **Explanation (on the consequence screen, chosen action only):** *"Answering Minh broke the isolation. Together they saved the evidence and reported it, and she kept the 20 million."*

---

## 10. ACT 4: DEBRIEF & REAL-WORLD VALUE (DEBRIEF SCREEN)

Shows a case file interface stamped **`DECODED`**:

1. **Case timeline (4 steps):**
   - *Step 1 (Bait):* Small wins & real withdrawals -> breaks down defenses.
   - *Step 2 (Shills):* A 48-member chat group in which 46 accounts are fake & an AI expert photo -> creates a crowd effect.
   - *Step 3 (Lock & Isolate):* Tells her to hide it from family, reports a syntax error to lock the 300 million -> pushes her into panic.
   - *Step 4 (Double Trap):* Impersonates an officer with an AI photo promising fee-based money recovery -> drains the victim a second time.
2. **Scorecard for the 5 Media Literacy skills (based on the player's actions):** each skill shows one of three levels, *Good*, *Pass* or *Needs attention*, with one line saying what the player did. There is no total score; `scoreDelta` in section 11 stays in the data and ranks the "Act correctly" level.

   | Skill | Needs attention | Pass | Good |
   | :--- | :--- | :--- | :--- |
   | *Find the source* | — | Used the domain check (required for `CLUE_04`) | Also read the ward police leaflet in the wastebasket |
   | *Analyze* | — | Found the required signs: 6 fingers, distorted text, the chat bots, 1 finding in the officer's messages | Found all 3 findings in the officer's messages |
   | *Evaluate* | Clicked the transfer button in the trap | — | Did not click it |
   | *Act correctly* | Choice A | Choice B | Choice C |
   | *Share responsibly* | Choice A or B | — | Choice C (saved evidence, told Minh) |

   - If the player clicked the transfer button in Act 1, the debrief adds one line without blame: under that pressure many people click, and that is how Ms. Lan was pulled in.
   - When "Share responsibly" is *Needs attention*, the debrief invites the player to send the Rule Card to family.
   - Using hints never lowers a level.
   - **If Ms. Lan had chosen differently:** right after the scorecard, the player can read the consequences of the two choices they did not make. This is read-only: it does not change the recorded choice or any level.
3. **Read about real cases (verified official sources, checked on 02/12/2026):**
   - [Ministry of Public Security: Hai Phong police break up a cyber fraud ring that took over 44.5 billion VND](https://www.bocongan.gov.vn/bai-viet/catp-hai-phong-boc-go-triet-pha-o-nhom-toi-pham-su-dung-cong-nghe-cao-loi-dung-khong-gian-mang-lua-dao-chiem-doat-hon-44-5-ty-dong-1788697801) — victims were first allowed to win and withdraw small amounts to build trust, then blocked from withdrawing with excuses such as system errors or account verification. The case used a fake gambling site rather than an investment exchange; the tactic matches `CLUE_01` and `CLUE_04`.
   - [Nhân Dân: Warning about scammers impersonating the Ministry of Public Security to help "recover" scammed money](https://nhandan.vn/canh-bao-thu-doan-mao-danh-bo-cong-an-ho-tro-lay-lai-tien-bi-lua-post804831.html) — fake police units and law offices target people who were already scammed and take money from them a second time; the ministry advises reporting directly to the police. Matches `DED_03` and Choice C.
   - Both articles are in Vietnamese. The EN version uses the same links and labels them *(article in Vietnamese)*.
4. **`[Download Family Rule Card]` button:** Exports a clean PNG image (portrait, for phone viewing) with 3 golden rules:
   - **Rule 1:** Unusually high returns and small withdrawals allowed first are signs of bait. Stop and check whether the platform is licensed before adding more money.
   - **Rule 2:** No government agency charges fees to "recover scammed money" online or via a personal bank account.
   - **Rule 3:** The more someone rushes you to transfer money and forbids telling your family -> the more certain it is a scam. Stop for 5 minutes and call a family member right away!
5. **If you have been scammed:** one line on the debrief: go directly to the police to report it, and do not pay any service that promises to "recover" the money (per the Nhân Dân article in 10.3). The Rule Card keeps its 3 rules.
6. **Fiction note:** the debrief states that the characters, the exchange, the domain and the "Department for Recovery of Frozen Capital" are fictional, while the articles in 10.3 are real cases.

---

## 11. SAMPLE DATA SCHEMA (JSON SKELETON FOR AGENTS)

`skillTag` is a label on the clue and is not shown to the player. Skill levels come from the player's actions in section 10.2.

The sample's `title`, `summary` and `conclusion` strings are only a data sample. The game's player-facing clue and conclusion text comes from sections 6 and 7 and lives in the locale files (EN from this script, VI from the Vietnamese script). The case data keeps only the structural fields: IDs, `sourceObject`, `skillTag`, `requiredClues`, `phonePin`, `outcome` and `scoreDelta`.

```json
{
  "caseId": "case_01_dem_xe_so",
  "title": "Case #01: The Torn Passbook",
  "phonePin": "2009",
  "clues": [
    {
      "id": "CLUE_01",
      "sourceObject": "OBJ_01",
      "title": "Small-win bait",
      "summary": "Deposit 2M withdraw 2.4M, deposit 10M withdraw 12.5M smoothly to build trust.",
      "skillTag": "analyze"
    },
    {
      "id": "CLUE_02",
      "sourceObject": "OBJ_02",
      "title": "20 million loan note",
      "summary": "Needs to raise 20 million before midnight to pay the disbursement fee for recovering 300 million.",
      "skillTag": "analyze"
    },
    {
      "id": "CLUE_03",
      "sourceObject": "OBJ_03",
      "title": "Isolation",
      "summary": "Financial pressure and being told by the scammer to hide everything from her son.",
      "skillTag": "evaluate"
    },
    {
      "id": "CLUE_04",
      "sourceObject": "OBJ_04",
      "title": "Fake exchange on a new domain",
      "summary": "vn-protrade-vip99.example was created 11 days ago, is unlicensed, and reports a syntax error to block withdrawals.",
      "skillTag": "source_check"
    },
    {
      "id": "CLUE_05",
      "sourceObject": "OBJ_04",
      "title": "AI expert photo",
      "summary": "The ad photo shows signs of AI generation to verify: a 6-finger hand and distorted text on the certificate.",
      "skillTag": "analyze"
    },
    {
      "id": "CLUE_06",
      "sourceObject": "OBJ_05",
      "title": "Chat group of fake accounts",
      "summary": "46/48 accounts boasting profits are bots / newly created accounts posting in sync.",
      "skillTag": "source_check"
    },
    {
      "id": "CLUE_07",
      "sourceObject": "OBJ_05",
      "title": "Double trap: capital recovery",
      "summary": "An impersonator using an AI officer photo pushes a 20 million fee transfer to a personal account.",
      "skillTag": "evaluate"
    }
  ],
  "deductions": [
    {
      "id": "DED_01",
      "requiredClues": ["CLUE_01", "CLUE_05", "CLUE_06"],
      "conclusion": "A trust-building show using an AI expert, shills and small-win bait."
    },
    {
      "id": "DED_02",
      "requiredClues": ["CLUE_03", "CLUE_04"],
      "conclusion": "Isolating the victim from family and using a fake exchange to lock 300 million with a syntax-error excuse."
    },
    {
      "id": "DED_03",
      "requiredClues": ["CLUE_02", "CLUE_07"],
      "conclusion": "Double trap: exploiting panic to impersonate a recovery officer and take another 20 million."
    }
  ],
  "flashbackChoices": [
    { "id": "CHOICE_A", "outcome": "bad", "scoreDelta": -30 },
    { "id": "CHOICE_B", "outcome": "neutral", "scoreDelta": 10 },
    { "id": "CHOICE_C", "outcome": "best", "scoreDelta": 50 }
  ]
}
```
