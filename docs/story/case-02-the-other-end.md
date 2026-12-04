# GAME DESIGN SPECIFICATION — CASE #02: THE OTHER END (ĐẦU DÂY BÊN KIA) — WHERE THE EVIDENCE STOPS

> Authoritative expanded English design script for **Case #02: The Other End**. Built directly from the approved case brief [`CASE_02_THE_OTHER_END.md`](CASE_02_THE_OTHER_END.md) (kept intact as the canonical concept brief) and paired with the Vietnamese companion script [`case-02-the-other-end.vi.md`](case-02-the-other-end.vi.md). Both scripts share identical rules, IDs, timestamps, and verification boundaries.

## 1. PROJECT OVERVIEW
- **Genre:** First-person 3D investigative mystery game for desktop web browsers, pairing a warmly detailed suburban 3D room with multi-app 2D forensic interfaces.
- **Target play time:** 5–7 minutes on desktop (keyboard + mouse, zero account or backend).
- **Player promise:** In Case #01 (*The Torn Passbook*), you learned to recognize the second trap. In Case #02 (*The Other End*), you learn when to say **"this is where the evidence stops"** (*"đến đây thì bằng chứng dừng lại"*). The player succeeds by proving where the browser alert came from, establishing the exact sequence of the call and the remote session, and leaving the caller's real identity (**"Daniel — Westbridge Support"**) explicitly **unverified** rather than overclaiming from echoed news reprints or an unlinked same-name business.
- **Educational core:** Epistemic discipline and source verification:
  1. **Inspect the container, not just the claim:** Distinguish an HTML box drawn inside a web article (`E1`) from a genuine operating-system security event (`E2`).
  2. **Anchor causality in timestamps:** Verify whether an outgoing phone call (`19:14`, `E3`) preceded or followed a remote access session (`19:22`, `E4`).
  3. **Trace single-source echo chambers:** Recognize that two articles quoting the same announcement (`"According to the announcement..."`, `E6`) count as **one** source, and that a business name printed on an invoice (`E5`) or appearing in a public registry does not verify who was on the phone.
- **Atmosphere & UI/UX style:** Cozy-turned-tense suburban Ohio evening study — warm amber lamps, rain pattering against a Colonial sash window, dying fireplace embers, and subtle monitor-glow attention cues. **Non-horror:** zero jumpscares, zero flashlights, zero door knocks, zero flickering horror lights. Evidence text stays sharp, high-contrast DOM text at all times.
- **Ethical & non-stereotyping framing:** International call-center coverage appears strictly as an unverified public-lookup hypothesis (`E6` / `H3`) to teach source-tracing restraint. **Never** use voice, accent, nationality, or facial photographs as evidence of identity or guilt. Every internal web page, system log, and search result carries a visible **`Simulated dossier material`** badge. All phone numbers (`+1 (800) 555-0194`), `.example` domains, remote sessions, and `"Westbridge Support"` records exist solely inside the game.

---

## 2. GAME FLOW ARCHITECTURE (GAME STATE MACHINE)

As in every case, the player investigates the documented aftermath first (`20:15`), resolves the evidence board, and then steps into the insider's shoes at the critical moment (`19:12`–`19:14`). Case #02 runs on its own isolated state engine (`src/engine/case02/`) so Case #01's state, clues, PIN `2009`, 20M VND trap, and 5-skill rubric never leak into Case #02.

1. `START_MENU`:
   - Fresh sessions default to **English (`EN`)**, with a live **`VI` / `EN`** switch, a **`Reduce effects`** switch, and **`Start`**.
   - Language and Reduce effects synchronize cleanly across the session, apply immediately in any screen or pause menu without losing run progress, and persist across restarts within the session.
2. `CASE_SELECT`: Case file board showing three catalog entries:
   - **Case #01 — The Torn Passbook** (`case_01_dem_xe_so`: always `UNLOCKED`).
   - **Case #02 — The Other End** (`case_02`: always `UNLOCKED` from session start alongside Case #01).
   - **Case #03 — The 2 A.M. Boat Ride** (`case_03`: `LOCKED` at session start; becomes `COMING_SOON` as soon as either Case #01 or Case #02 reaches `ACT4` in the current session, displaying a dismissible coming-soon notice when clicked).
3. `CASE_BRIEFING`:
   - Displays pre-briefing investigation guidance alongside an intake call card from **Margaret Wilson** (67, retired elementary teacher in suburban Ohio) with her daughter **Emily** present, accompanied by gentle evening rain audio.
   - Consent note confirms Margaret and Emily have already contacted their bank and authorities, and have granted consent to review the saved dossier.
   - Pressing **`Open Dossier & Examine Room`** transitions into the 3D study (`ACT1`), or pressing back/exit returns to `CASE_SELECT`.
4. `ACT1` (`ACT1_INVESTIGATION_3D`):
   - First-person exploration inside Margaret's **6.4 m × 7.2 m × 2.85 m Suburban Ohio Study-Den** at **`20:15`** (Present aftermath).
   - The player walks freely (`WASD` + mouse look) and inspects 6 interaction points (`OBJ_01`–`OBJ_06`) in any order to gather **6 Evidence Cards (`E1`–`E6`)**.
5. `ACT2` (`ACT2_HYPOTHESIS_BOARD`):
   - Opened anytime from `ACT1` via `Q` or interacting with the West wall corkboard (`OBJ_06`); closing (`Esc` or `X`) returns to `ACT1` at the exact camera pose held before opening.
   - Evaluates **3 Hypotheses (`H1`, `H2`, `H3`)** using a **3-Verdict system** (`Refuted`, `Supported`, `Insufficient evidence`) plus a 2-slot chronology check on `H2` (`19:14` before `19:22`).
   - Once all 3 hypotheses are resolved (in any order), the board reveals the **5-step causal timeline** and enables **`Reconstruct`**.
6. `ACT3` (`ACT3_MARGARET_POV`):
   - Pressing **`Reconstruct`** transitions once per run into Margaret's seated point of view at her oak desk (`19:12` -> `19:13` -> `19:14`).
   - Foreground `$48,500` receipts disappear; the desk clock rewinds before `19:14`; two short player-paced beats lead to **3 verification choices at `19:14`** (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`) with **zero countdown timer** and a persistent **`$48,500` historical-record disclaimer**.
   - Selecting a choice shows an immediate, grounded reaction and a one-sentence explanation before proceeding to *The Notebook*.
7. `ACT4` (`ACT4_NOTEBOOK_DEBRIEF`):
   - Returns to Margaret's spiral notebook beneath `"Daniel — Westbridge Support"`, adding the investigator's unverified-identity inscription, Margaret and Emily's closing exchange, 3 structured summary rows (*What happened*, *Decisive evidence*, *What remains unknown*), an inline **"Try another choice from the same moment"** (`19:14`) simulator clearly separated from the `$48,500` historical dossier, a downloadable **`1080×1920` PNG Rule Card**, and the verified official **U.S. FTC tech-support scam guide** link.
   - From `ACT4`, the player can **`Play Case #02 Again`** (`CASE_BRIEFING`) or return **`Back to the case board`** (`CASE_SELECT`).

---

## 3. HUD & CONTROLS IN 3D

- **Movement & Camera:** `W A S D` to walk (2.0 m/s, normalized diagonals), mouse movement to look (`Pointer Lock`, ±85° vertical clamp).
- **Object Targeting & Overlays:** Aiming within `2.0 m` at an unobstructed interaction point displays the center Label Bar: `[Object name • E: action]`. Pressing `E` releases Pointer Lock and opens the 2D forensic overlay so the player can use the mouse freely. Closing the last overlay via its `X` button requests Pointer Lock in the same click gesture; closing via `Esc` (or `Tab` on the Journal) returns to Room Mode without Pointer Lock and shows **`Click to continue`**.
- **Enlarged Top-Left Mission & Objectives HUD (`data-testid="hud-top-left"`):**
  - Renders expanded (`data-compact="false"`) during Room Mode so the player always sees:
    - Case title: `Case #02 — The Other End`
    - Location: `Margaret's study (Ohio)`
    - Counter: `Evidence collected: X/6`
    - Mission badge + Stage Objective + Open Questions:
      - *Investigate:* `"Examine the room and check the saved dossier"` — *"Where did the alert come from? In what order did the call and support session happen? What still remains unknown?"*
      - *Match Call (one half of `E3` checked):* `"Match the notebook entry with the phone call history"` — *"When did the call tied to 'Daniel — Westbridge Support' happen, and who placed it?"*
      - *Deduce (all 6 evidence cards collected):* `"Open the evidence board to evaluate the three hypotheses"` — *"Which evidence refutes, supports, or falls short of proving each claim?"*
      - *Reconstruct (all 3 hypotheses solved):* `"Review the timeline on the board and press Reconstruct"` — *"Before placing the call at 19:14, what did Margaret see on her screen?"*
      - *Flashback (`ACT3` `19:12`–`19:13`):* `"Reconstruct in Margaret's shoes"` — *"What happened inside the web article before 19:14?"*
      - *Decision (`ACT3` `19:14` & Outcome):* `"Choose Margaret's action at 19:14"` — *"What will you do when this alert frame appears?"*
  - Automatically collapses to **`data-compact="true"`** whenever an `ACT1` overlay is open or `ACT2` is shown, keeping the case header and `X/6` counter visible without covering any 2D dossier window.
- **Top-Right HUD:** Room clock (`20:15` in `ACT1`/`ACT2`; `19:12` -> `19:13` -> `19:14` in `ACT3`) and Pause button (`II`, opening the shared Pause Menu with `VI`/`EN`, `Reduce effects`, `Play this case again` with confirmation, and `Resume`).
- **Bottom-Left Persistent Controls Hint:** `WASD Move · Mouse Look · E Inspect` (no flashlight indicator — Margaret's study is warmly lit).
- **Bottom Center Shortcut Bar:** `Tab: Journal` | `Q: Evidence Board` | `H: Assistant`.

---

## 4. OPENING SCRIPT (CASE BRIEFING)

- **Context:** Margaret Wilson (67), a retired elementary school teacher who taught for 34 years at Maple Grove Elementary in suburban Ohio, experienced a **$48,500 USD** loss earlier this evening after responding to a browser pop-up alert. Her daughter **Emily** arrived, helped her contact County Bank's fraud desk and local authorities, and preserved every open tab, log, and paper receipt on the study desk.
- **Pre-Briefing Guidance Banner:** Reminds the player of the 3-step loop: inspect Margaret's saved dossier (`E`), evaluate what the evidence proves—and where it stops—on the board (`Q`), then reconstruct `19:14`.
- **Intake Call Overlay (warm amber waveform, gentle Ohio autumn rain in background, no voiceover):**
  - **Caller:** **Margaret Wilson** *(Retired teacher, 67, Ohio — Emily beside her)*.
  - **Margaret's Dialogue:**
    > *"I saved everything. Can you help me see where this started?"*
  - **Extended Intake Context & Consent Note:**
    > *"Margaret and her daughter Emily have already reported to the bank and authorities. With Margaret's consent, the investigator may review the saved dossier. On the desk beside the computer sits her open teacher's planner — its last page reads 'Daniel — Westbridge Support' — next to wire and invoice records totaling $48,500."*
- **Transition into `ACT1`:** Pressing **`Open Dossier & Examine Room`** plays a soft entry fade with evening rain pattering outside the Colonial window and a short camera step from just inside the South study door (`x = -0.95, z = 3.25`) to the spawn point (`x = -0.95, z = 2.40, yaw = 180°, pitch = -27°`), facing Margaret's oak desk across the braided autumn rug.

---

## 5. 3D ROOM DESIGN: SUBURBAN OHIO STUDY-DEN (1 MAP — 2 STATES)

Case #02 takes place in a **completely bespoke 6.4 m × 7.2 m × 2.85 m Suburban Ohio Retired Teacher's Study-Den (`MargaretStudyRoom`)** — never reusing Ms. Lan's Vietnamese living room or horror lighting. Every surface uses procedural PBR `THREE.DataTexture` maps with zero text/glyphs baked into 3D textures.

### Architectural Zones (`x ∈ [-3.2, 3.2]`, `z ∈ [-3.6, 3.6]`, ceiling `2.85 m`):
- **Floor & Walls:** Warm honey-oak hardwood planks (`x`/`z` plank seams + wood grain), centered oval braided autumn rug (`russet`, `ochre`, `forest-sage`), sage-oatmeal Craftsman wallpaper above crisp white Shaker wainscoting (`0.95 m` chair rail) and white crown molding, plus a 6-panel white Colonial entry door on the South wall (`x = -0.95, z = 3.60`).
- **North Bay Window (`-Z`):** Wide 6-pane Colonial sash window (`x = 0.15`, `z = -3.60`, `1.80 m × 1.25 m`) with cream sheer curtains, wet wooden porch overhang outside, autumn Ohio maple silhouettes, a warm amber suburban streetlamp glow, and rain streaks behind a glass layer (`renderOrder={2}`).
- **North Study Desk (`OBJ_01` & `OBJ_04`):** Solid-oak teacher's study desk (`x ∈ [-1.55, 0.35]`, `z ∈ [-2.25, -1.45]`, height `0.76 m`) lit by a green-glass **brass banker's lamp**, holding Margaret's open **spiral teacher's planner (`OBJ_01` at `(-0.95, 0.80, -1.95)`)** on the left blotter and her **24-inch silver All-in-One Desktop PC (`OBJ_04` at `(-0.10, 1.04, -1.95)`)** on the right, with a wooden Windsor captain's desk chair (`x = -0.35, z = -1.05`) tucked slightly angled in front of the right half.
- **Northwest Mahogany Filing Credenza (`OBJ_02`):** Low mahogany credenza (`x ∈ [-3.05, -1.95]`, `z ∈ [-3.55, -2.95]`, height `0.82 m`) holding an accordion folder of printed `"Westbridge Support"` invoices and redacted bank statements (`OBJ_02` at `(-2.45, 0.88, -3.20)`, `$48,500`).
- **East Brick Fireplace & Mantel (`OBJ_03`):** Classic red-brick hearth (`x ∈ [2.65, 3.20]`, `z ∈ [-1.10, 0.70]`, mantel shelf `y = 1.38 m`) with subtle dying amber embers, brass fire screen, white/oak mantel shelf holding a **framed autumn portrait of Margaret & Emily**, a brass-on-walnut **`"34 Years — Maple Grove Elementary"`** retirement plaque, and a wooden mantel clock (`OBJ_03` at `(2.78, 1.56, -0.20)`).
- **West Built-in Oak Bookcases & Wide Corkboard (`OBJ_06`):** Twin oak bookcases (`x ∈ [-3.20, -2.82]`, `z ∈ [-2.05, -0.95]` and `z ∈ [0.45, 1.55]`) flanking a wide linen-backed oak **Evidence & Hypotheses Corkboard (`OBJ_06`)** (`z ∈ [-0.85, 0.35]`, `y ∈ [1.05, 1.95]`, anchor `(-3.14, 1.50, -0.25)`) hung at eye level.
- **Southeast Cozy Reading Nook (`OBJ_05`):** Forest-green tufted armchair (`x ∈ [1.85, 2.75]`, `z ∈ [1.75, 2.65]`), warm brass floor lamp (`x = 2.90, z = 2.90`), and a round walnut end-table (`x ∈ [1.25, 1.75]`, `z ∈ [1.35, 1.85]`, height `0.64 m`) holding a ceramic **chamomile tea mug** and Margaret's **unlocked smartphone on an angled charging dock (`OBJ_05` at `(1.50, 0.74, 1.60)`)**.

### Comparing the 2 States of Margaret's Study-Den:

| Element | State 1: Present Aftermath (`20:15` — Investigator) | State 2: Reconstruction (`19:12`–`19:14` — Margaret's POV) |
| :--- | :--- | :--- |
| **Camera & Role** | Free first-person walk (`WASD` + mouse look) from South door | Seated at Margaret's Windsor desk chair facing the 24" All-in-One PC & planner |
| **Lighting Mood** | Calm, somber late-evening study: warm brass banker's lamp + floor lamp + soft fireplace glow contrasted with cool rainlight at the North window | Warm early-evening study (`19:12`) with a focused cool-amber screen-attention glow while the web pop-up is active; eases back to calm warm study light as soon as Margaret leaves the pop-up tab (`BOOKMARKED_SUPPORT` or `CALL_EMILY`) |
| **`$48,500` Invoices (`OBJ_02`)** | Present on the credenza and referenced beside the desk dossier | Removed from the foreground (`19:12` precedes the transactions; a persistent banner reminds the player the original dossier still records `$48,500`) |
| **24" Desktop Screen (`OBJ_04`)** | Glyph-free multi-window forensic desktop glow | Glyph-free article layout (`19:12`), overlaid with an alert-colored modal shape (`19:13`–`19:14`), switching to calm official-guide blue if closed |
| **Teacher's Planner (`OBJ_01`)** | Open to the last page with `"Daniel — Westbridge Support"` written in ink | Open beside Margaret's hand with blank bottom space before the `19:14` call |
| **Smartphone (`OBJ_05`)** | Resting unlocked in its charging dock (`20:15` status bar) | Within reach for `CALL_EMILY` or dialing `+1 (800) 555-0194` |

---

## 6. DETAILS OF THE 6 INTERACTION POINTS & 6 EVIDENCE ITEMS (`E1`–`E6`)

Every forensic browser page, log viewer, and lookup tool on `OBJ_04` displays a prominent **`Simulated dossier material`** badge. Decorative life details (`OBJ_03` mantel portrait & plaque, secondary desktop notes/drafts, secondary phone apps) add human warmth and **never** gate progression.

### 1. `OBJ_01` — North Oak Desk (Left): Spiral Teacher's Planner
- **Action:** Press `E` (`Open notebook`) to open a skeuomorphic spiral-bound planner close-up.
- **Content:**
  - Margaret's neat cursive teacher's planner: earlier lines note library volunteer hours and calling Emily on Sunday; at the bottom of the **last page** is a firmer ink entry written tonight:
    - **`Daniel — Westbridge Support`**
    - Margin note: `+1 (800) 555-0194 — called about computer security alert`
  - **Forensic Action:** Click **`Record the "Daniel — Westbridge Support" entry`** (`CHECK_NOTEBOOK_ENTRY` -> sets `notebookChecked = true`).
- **Cross-Match Rule (`E3`):**
  - Checking `OBJ_01` alone records `notebookChecked` and updates the HUD stage to *Match Call*, prompting the player to compare with `OBJ_05`.
  - Once **both** `OBJ_01` (`CHECK_NOTEBOOK_ENTRY`) and `OBJ_05` (`CHECK_OUTGOING_CALL`) have been checked—**in either order**—the engine unlocks **`E3`**:
    - **`E3 · Notebook and phone call history`:** *Matching the "Daniel" entry with the 19:14 outgoing call log shows Margaret called the number on the page. "Daniel" is simply the name the caller gave.*

### 2. `OBJ_02` — Northwest Mahogany Credenza: Accordion Folder of Invoices & Redacted Statements
- **Action:** Press `E` (`Inspect documents`) to open the accordion folder spread.
- **Content:**
  - Two printed `"Westbridge Support — Priority Security & Vault Protection"` invoices alongside Margaret's **redacted County Bank wire/transfer statements** (account numbers masked `****-4819`) documenting a combined loss of **`$48,500 USD`**.
  - Investigator margin observation: *Anyone generating a PDF invoice can type the header `"Westbridge Support"`; a printed name on paper does not verify who issued the bill or where they operate.*
  - **Forensic Action:** Click **`Compare dates, amounts, and invoice name`** (`INSPECT_INVOICES`).
- **Evidence Obtained:**
  - **`E5 · Invoices and redacted statements`:** *Total loss is $48,500. The name "Westbridge Support" printed on paper does not verify who issued the invoice.*

### 3. `OBJ_03` — East Brick Fireplace Mantel: Framed Autumn Portrait, Retirement Plaque & Mantel Clock
- **Action:** Press `E` (`Look at photo`) to view the mantel vignette.
- **Content:**
  - Warm vector illustration of Margaret and Emily under golden Ohio sugar maples, beside her brass-on-walnut plaque (**`"34 Years — Maple Grove Elementary"`**) and wooden mantel clock (`20:15`).
  - Caption explicitly reassures the player: *A photo of Margaret and Emily in Ohio. An everyday room detail — you do not need to search decorative items to progress.*
- **Evidence Obtained:** **None** (zero engine state mutation; hints never send the player to `OBJ_03`).

### 4. `OBJ_04` — North Oak Desk (Right): 24" All-in-One Windows 11-Inspired Desktop OS
- **Action:** Press `E` (`Check browser & logs`) to open Margaret's widescreen desktop workspace.
- **Desktop Shell:** Suburban autumn Ohio wallpaper, centered Windows 11-style taskbar with system tray clock (`20:15`), desktop shortcut icons, **2 read-only context apps** (*Maple Grove Lesson Notes* and *Unsent Email Draft to Emily* — carry zero `data-evidence` attributes and dispatch zero actions), and **4 Forensic Dossier Apps/Tabs**, every one badged **`Simulated dossier material`**:
  1. **App/Tab 1 — Browser: *Ohio Daily Digest* & HTML Source Inspector (`E1`):**
     - Address bar: `https://ohio-daily-digest.example/local-news` (`Simulated dossier material`).
     - Displays an evening community article overlaid by a modal box styled like an OS warning: *"CRITICAL SYSTEM SECURITY ALERT — Call Support Immediately: +1 (800) 555-0194"*.
     - **HTML Source Inspector Pane:** Shows the page's DOM tree (`<article class="digest-story"> -> <div class="ad-slot-popup-frame" data-origin="third-party-embed">`), proving the "system alert" and phone number sit inside a web page container, not the operating system.
     - Clicking **`Inspect the alert frame source on the tab`** dispatches `INSPECT_SAVED_ALERT_TAB` -> collects **`E1`**:
       - **`E1 · Open news article tab`:** *The "support" frame sits inside a web page's content; the phone number appears right inside that frame.*
  2. **App/Tab 2 — OS Security Event Viewer & Official Support Guide (`E2`):**
     - Split comparison view (`Simulated dossier material`):
       - **Left (OS Event Viewer, `19:00`–`19:30`):** Zero kernel, firewall, or antivirus alerts recorded during the entire window. *(Includes epistemic caveat: the absence of a single local log entry does not prove everything by itself.)*
       - **Right (Bookmarked Simulated Official Support Guide, `https://support-docs.system-help.example/alerts`):** Explains that genuine operating-system security warnings never lock a browser tab or ask the user to call a toll-free number shown inside a pop-up.
     - Clicking **`Compare the security log with the official guide`** dispatches `COMPARE_SECURITY_AND_GUIDE` -> collects **`E2`**:
       - **`E2 · Security log & simulated official support guide`:** *No matching system alert appears in the same time window; the official source explains real technical alerts do not ask you to call a number in this pop-up. Missing a single log does not prove everything on its own.*
  3. **App/Tab 3 (Session Audit) — Remote Support Session Audit Log (`E4`):**
     - Displays the saved local audit log (`Simulated dossier material`) from the remote-access client installed that evening:
       - `Session ID: WB-8841-SIM | Inbound session established: 19:22:08 (19:22)` *(fictional gameplay timestamp)*.
     - Clicking **`Record the 19:22 remote session timestamp`** dispatches `INSPECT_SESSION_LOG` -> collects **`E4`**:
       - **`E4 · Remote support session log`:** *The remote access session recorded in the dossier began at 19:22 — after the 19:14 outgoing call.*
  4. **App/Tab 4 — Simulated Public Lookup: Shared-Source Diff & Business Registry (`E6`):**
     - Contains **two required forensic sub-checks** (completable in **either order**; both badged `Simulated dossier material`):
       - **Sub-check A — Shared-Source Article Diff (`TRACE_PUBLIC_ARTICLES`):** Side-by-side comparison of *Article 1* and *Article 2* reporting on a tech-support scam call center in India. Both articles open with the exact echoed attribution **`"According to the announcement..."`**, proving Article 2 merely reprinted Article 1's single press release rather than independently confirming anything—and neither article links that operation to Margaret's `19:14` call.
       - **Sub-check B — Business Registry Lookup (`CHECK_SAME_NAME_BUSINESS`):** Search for `"Westbridge Support"` returns a small IT business sharing the name, with zero matching phone number, zero matching billing address, and zero link to Margaret's `$48,500` invoice.
     - Completing both sub-checks unlocks **`E6`**:
       - **`E6 · Simulated public lookup results`:** *Both articles reprint the same announcement about a call center in India. The same-name business result lacks a verified link to the invoice. Neither the caller's identity nor their location is established.*

### 5. `OBJ_05` — Southeast End-Table Charging Dock: Margaret's Unlocked Smartphone (5-App Portrait UI)
- **Action:** Press `E` (`Check call log`) to pick up Margaret's unlocked smartphone (**no PIN lock screen** — Margaret gave consent to review her saved dossier).
- **Portrait Smartphone Shell:** Top notch + status bar (`20:15`, signal, battery), Home screen & bottom dock with **5 apps**:
  1. **Recents / Call Log (Forensic App):**
     - Highlights the **`19:14` — `Outgoing call`** to **`+1 (800) 555-0194`** (*number shown on web alert*), duration **`26m 18s`**, followed by later outgoing calls to `Emily (Daughter)` (`19:48`) and `County Bank Fraud Desk` (`19:56`).
     - Clicking **`Check the 19:14 outgoing call record`** dispatches `CHECK_OUTGOING_CALL` (`callLogChecked = true`), pairing with `OBJ_01` in either order to unlock **`E3`**.
  2. **Contacts (Read-Only Context):** `Emily (Daughter — Favorites)`, `County Bank Fraud Desk`, `Maple Grove Elementary Office`.
  3. **Messages (Read-Only Context):** Warm text exchange with Emily (*"Mom, don't touch anything else on the computer. I'm 10 minutes away, we'll call the bank together."*).
  4. **Photos (Read-Only Context):** Bespoke vector autumn portrait of Margaret and Emily matching the mantel frame.
  5. **Notes (Read-Only Context):** Everyday personal notes (book club questions, library reading list) — no hidden passcodes or red herrings.

### 6. `OBJ_06` — West Bookcase Wall (or Shortcut `Q`): Evidence & Hypotheses Corkboard (`ACT2`)
- **Action:** Press `E` (`Open evidence board`) or `Q` at any time during `ACT1` to evaluate `H1`–`H3`.

---

## 7. THREE-VERDICT HYPOTHESIS BOARD, CHRONOLOGY & HINT SYSTEM (`ACT2`)

Unlike Case #01's card-combining clusters, Case #02 introduces a **3-Verdict Corkboard** with SVG yarn connectors between pinned evidence cards (`E1`–`E6`) and three hypothesis cards (`H1`–`H3`). For each hypothesis, the player selects collected evidence cards, picks one of three verdicts (**`Refuted`**, **`Supported`**, or **`Insufficient evidence`**), and—for `H2`—orders the two timestamps (`Earlier (19:14)` -> `Later (19:22)`).

| Hypothesis ID | Claim on the Board | Correct Verdict | Required Action & Unlocked Summary |
| :--- | :--- | :--- | :--- |
| **`H1`** | *"This is an official alert sent by the security system."* | **`Refuted`** (`REFUTED`) | Link **`E1` + `E2`**. *Summary:* The alert frame lives inside a web article (`E1`), while the system security log shows no alert and the official support guide confirms real alerts never ask you to call a pop-up number (`E2`). |
| **`H2`** | *"The support session in the dossier began after Margaret's call."* | **`Supported`** (`SUPPORTED`) | Link **`E3` + `E4`** AND order chronology **`E3` (`19:14` call) -> `E4` (`19:22` session)**. *(Reversing `E4 -> E3` leaves `H2` unsolved with `'WRONG_ORDER'` feedback.)* *Summary:* The outgoing call occurred at `19:14` (`E3`), before the remote support session began at `19:22` (`E4`). |
| **`H3`** | *"Daniel belongs to the call center named in the article and is located in India."* | **`Insufficient evidence`** (`INSUFFICIENT`) | Link **`E5` + `E6`**. *Summary:* Both articles share one announcement source (`E6`) and the invoice name `"Westbridge Support"` (`E5`) does not verify the caller's identity or location. |

### Targeted Single-Source Misconception Callout (`H3` + `SUPPORTED`):
- **Trigger:** If the player evaluates **`H3`** with verdict **`Supported`** (treating the two articles as two independent confirmations, regardless of which `E1`–`E6` dossier cards are selected), the board **never deletes any collected evidence or solved hypothesis**.
- **Response:** Displays a highlighted callout box spotlighting **`"According to the announcement..."`**, explaining that two outlets reprinting the same announcement are still a single source—and offering both **`Return to dossier`** (back to `ACT1`) and **`Close` / Re-select Verdict** right on the board.

### 5-Step Causal Timeline & Reconstruct Gate:
- Hypotheses can be solved in **any of the 6 permutations**.
- Once `H1`, `H2`, and `H3` are all solved, the board stays in `ACT2`, reveals the **5-step causal timeline**:
  1. *Web alert:* The fake alert frame appeared inside the article.
  2. *Margaret calls (`19:14`):* Outgoing call placed to the alert's number.
  3. *Support session (`19:22`):* Remote session started after the call.
  4. *Transactions:* Transfers and `"Westbridge Support"` invoices occurred.
  5. *Loss discovered:* Total recorded loss of `$48,500`.
- Below the timeline, **`Reconstruct`** becomes active with lead text: *"All three hypotheses are resolved. Return to the moments before 19:14 to reconstruct Margaret's choice."*

### Deterministic Assistant (`H`):
- If `< 6` evidence items are collected: points to the first prop in `OBJ_01`, `OBJ_02`, `OBJ_04`, `OBJ_05` still holding an uncompleted check (never `OBJ_03`).
- If all 6 evidence items are collected and a hypothesis is unsolved:
  - With `< 2` wrong attempts: poses a Socratic question for the first unsolved hypothesis (`H1` -> `H2` -> `H3`).
  - With `>= 2` wrong attempts: highlights the matching evidence cards (`E1+E2`, `E3+E4`, or `E5+E6`) and names the verdict/order to verify.
- Once all 3 hypotheses are solved and before Reconstruct: highlights the **`Reconstruct`** button. Using hints carries zero penalty.

---

## 8. SUBTLE AMBIENT ATTENTION CUES & REDUCE EFFECTS (NON-HORROR)

Case #02 deliberately avoids horror tropes so the focus stays on Margaret's dignity and clear-headed source verification.

| Moment | Visual / 3D Study Cue | Audio Cue | Under `Reduce effects: ON` |
| :--- | :--- | :--- | :--- |
| **`CASE_BRIEFING` -> `ACT1` Entry** | Soft fade in; short smooth step from study doorway (`x = -0.95, z = 3.25`) to spawn (`x = -0.95, z = 2.40`); warm banker's lamp & amber hearth embers | Gentle evening rain outside the North bay window | Instant calm light levels; zero pulse on UI notification badges |
| **Opening `OBJ_04` / `OBJ_05` (`ACT1`)** | Soft monitor spill on oak desk; crisp DOM dossier panels with `Simulated dossier material` pill | Quiet ambient study room tone | Static badges (`data-pulse="off"`), zero motion transitions |
| **`ACT2 -> ACT3` Reconstruct (`19:12`)** | Foreground `$48,500` receipts disappear; camera seats smoothly at Margaret's desk chair; clock shifts `20:15 -> 19:12`; subtle cool-amber screen-attention vignette (`attentionActive = true`) | Soft clock-settle chime + gentle rain | Smooth motionless crossfade (`>= 0.5 s` or steady tint), zero flash (`<= 3` flashes/s everywhere, actually `0` flashes) |
| **Leaving the Pop-Up (`BOOKMARKED_SUPPORT` or `CALL_EMILY` at `19:14`)** | `attentionActive` immediately becomes `false`: the cool-amber alert border and 3D monitor glare ease away into warm banker's-lamp calm | Alert hum ceases, leaving warm quiet study ambiance | Immediate steady calm border & warm steady study light |

---

## 9. ACT 3: RECONSTRUCTION IN MARGARET'S SHOES (`19:12`–`19:14`)

Pressing **`Reconstruct`** places the player in Margaret's Windsor chair at her oak desk just before the `19:14` call. Every screen in `ACT3` displays the persistent historical-record banner:
> *"You are trying a different choice at the same moment in time. The original dossier still records the $48,500 loss."*

### Player-Paced Sequence (Zero Timers, Zero Auto-Advance):
1. **`BEAT_1` (`19:12`):**
   - The `$48,500` receipts are gone from the desk. Margaret is reading an evening local-news article on *Ohio Daily Digest* when a security alert frame suddenly pops up inside the page, urging her to call support immediately.
   - Player presses **`Continue`** (`ADVANCE_CASE02_ACT3`).
2. **`BEAT_2` (`19:13`):**
   - In front of Margaret sit three concrete options: the toll-free number inside the alert box (`+1 (800) 555-0194`), her bookmarked official support page in the browser toolbar, and Emily's contact on her phone.
   - Player presses **`Continue`** (`ADVANCE_CASE02_ACT3`).
3. **`DECISION` (`19:14` — Zero Countdown):**
   - Prompt: *"19:14 — What will Margaret do next?"*
   - The game waits indefinitely until the player chooses **1 of 3 verification actions** (`CHOOSE_CASE02_POV`). Each choice simulates **only the immediate next verification step**—never claiming one click guarantees losing or recovering money, and stopping before any remote access is shared:

| Choice ID | Player Action at `19:14` | Immediate In-Place Reaction (`OUTCOME`) | One-Sentence Explanation & Attention State |
| :--- | :--- | :--- | :--- |
| **`CALL_POPUP`** | **Call the number on the alert** | A simulated call connects with caller ID reading `"Daniel"`. The scene stops right before any remote access is shared. | *"The person answering knows what the alert says. Both the phone number and the introduction come from the same source."* (`attentionActive` stays `true`) |
| **`BOOKMARKED_SUPPORT`** | **Close the tab and open bookmarked support** | The alert disappears along with the browser tab; Margaret's simulated official support page opens cleanly for comparison. | *"Margaret switched to an independent source. A web page can draw an alert frame that looks identical to a system prompt."* (`attentionActive` eases to `false`) |
| **`CALL_EMILY`** | **Pause and call Emily from contacts** | Emily answers warmly: *"Where did you see this number, Mom? Let's open the support page you usually use together."* | *"This call gives Margaret time and another way to check. Having someone answer the phone does not verify the alert."* (`attentionActive` eases to `false`) |

- Pressing **`Open The Notebook`** (`PROCEED_TO_CASE02_DEBRIEF`) transitions from `OUTCOME` to `ACT4` and marks `case02Finished = true` for the session.

---

## 10. ACT 4: *THE NOTEBOOK* DEBRIEF & REAL-WORLD VALUE

`ACT4` opens on a warm, tactile close-up of **Margaret's Spiral Teacher's Notebook**:

1. **The Unverified Inscription:**
   - Beneath Margaret's ink line **`Daniel — Westbridge Support`**, the investigator adds a clear archival note:
     > **`Name given on the call. Identity unverified.`**
2. **Closing Mother–Daughter Exchange (Non-Blaming):**
   - **Margaret:** *"I thought I had to handle it myself."*
   - **Emily:** *"Calling me is enough. Let's go through this one step at a time."*
3. **Three Structured Dossier Summary Rows:**
   - **What happened:** A fake alert inside a news article prompted Margaret's `19:14` outgoing call, followed by a `19:22` remote session and a `$48,500` loss in the original dossier.
   - **Decisive evidence:** Comparing the web tab with the security log and official guide refutes the alert (`E1`, `E2`); the `19:14` call log preceding the `19:22` session proves the timeline (`E3`, `E4`).
   - **What remains unknown:** Two articles citing the same announcement and an unlinked same-name business cannot verify the identity or location of the caller named `"Daniel"` (`E5`, `E6`).
4. **Inline *"Try another choice from the same moment"* (`19:14`) Simulator:**
   - Lets the player preview the immediate `19:14` verification outcome of the two choices they did not pick (`PREVIEW_CASE02_DEBRIEF_CHOICE`), without mutating their recorded `primaryPovChoice` and under an explicit disclaimer:
     > *"Previewing another choice only simulates the next verification step at 19:14; the original dossier still records the $48,500 loss, and this debrief makes no promise of recovering funds."*
5. **Downloadable `1080×1920` Portrait PNG Rule Card:**
   - Takeaway headline: **`"Close the alert. Find support independently. Check the original source before trusting two accounts."`**
   - Three numbered rules exported cleanly via client-side Canvas 2D (`family-rule-card-en.png` / `family-rule-card-vi.png`):
     1. *Close the alert.*
     2. *Find support independently.*
     3. *Check the original source before trusting two accounts.*
6. **Verified Official Educational Resource (Strictly Separated from Fictional Dossier):**
   - [FTC — How To Spot, Avoid, and Report Tech Support Scams](https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams) (`target="_blank" rel="noopener noreferrer"`).
   - Accompanied by an explicit fiction note stating that Margaret, Emily, `"Daniel"`, `"Westbridge Support"`, `+1 (800) 555-0194`, `.example` pages, and timestamps are fictional, while the U.S. Federal Trade Commission article is a real public resource.

---

## 11. SAMPLE STRUCTURAL DATA SCHEMA (JSON SKELETON FOR AGENTS)

Player-facing strings live exclusively in `src/locales/case02.en.ts` (from this script) and `src/locales/case02.vi.ts` (from `case-02-the-other-end.vi.md`). `src/cases/case-02.ts` stores structural fields only:

```json
{
  "caseId": "case_02",
  "devTitle": "Case #02: The Other End",
  "lossAmountUsd": 48500,
  "outgoingCallTime": "19:14",
  "remoteSessionTime": "19:22",
  "evidences": [
    { "id": "E1", "sourceObjects": ["OBJ_04"] },
    { "id": "E2", "sourceObjects": ["OBJ_04"] },
    { "id": "E3", "sourceObjects": ["OBJ_01", "OBJ_05"] },
    { "id": "E4", "sourceObjects": ["OBJ_04"] },
    { "id": "E5", "sourceObjects": ["OBJ_02"] },
    { "id": "E6", "sourceObjects": ["OBJ_04"] }
  ],
  "hypotheses": [
    {
      "id": "H1",
      "expectedVerdict": "REFUTED",
      "requiredEvidence": ["E1", "E2"],
      "requiresChronology": false
    },
    {
      "id": "H2",
      "expectedVerdict": "SUPPORTED",
      "requiredEvidence": ["E3", "E4"],
      "requiresChronology": true,
      "expectedChronology": ["E3", "E4"]
    },
    {
      "id": "H3",
      "expectedVerdict": "INSUFFICIENT",
      "requiredEvidence": ["E5", "E6"],
      "requiresChronology": false
    }
  ],
  "povChoices": [
    { "id": "CALL_POPUP", "easesAttention": false },
    { "id": "BOOKMARKED_SUPPORT", "easesAttention": true },
    { "id": "CALL_EMILY", "easesAttention": true }
  ],
  "ftcResourceUrl": "https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams"
}
```
