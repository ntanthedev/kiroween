# GAME DESIGN SPECIFICATION — CASE #02: THE OTHER END (ĐẦU DÂY BÊN KIA) — WHERE THE EVIDENCE STOPS

> Authoritative expanded English master script for **Case #02: The Other End** (`caseId: "case_02"`). Built directly from the canonical concept brief [`CASE_02_THE_OTHER_END.md`](CASE_02_THE_OTHER_END.md) (preserved untouched as the original editorial brief) and paired in strict 1-to-1 structural and emotional parity with [`case-02-the-other-end.vi.md`](case-02-the-other-end.vi.md), the authoritative source for Vietnamese in-game text.
>
> **Companion Kiro Engineering Specifications:**
> - [`.kiro/specs/case-02-the-other-end/`](../../.kiro/specs/case-02-the-other-end/) — Pure TypeScript engine, 3-verdict board reducer, sub-inspection marks, scare event emitter, 4-Pillar Epistemic Review, schema & locales.
> - [`.kiro/specs/case-02-investigation-study/`](../../.kiro/specs/case-02-investigation-study/) — `7.6 m × 8.4 m × 3.05 m` 3-Zone Craftsman Study-Parlor, `F` Brass Investigator Penlight, 5 interactive forensic tools, overlays & room scares `C2_SCARE_01`–`C2_SCARE_05`.
> - [`.kiro/specs/case-02-rewind-and-notebook/`](../../.kiro/specs/case-02-rewind-and-notebook/) — `C2_SCARE_06` Tape-Seek Blackout Rewind (`20:45 -> 19:12`), 4-beat zero-countdown Margaret POV (`ACT3`), procedural WebAudio synthesis, and `ACT4` *The Notebook* debrief & archival Rule Card.
> - [`.kiro/specs/case-02-environment-art/`](../../.kiro/specs/case-02-environment-art/) — 18-texture procedural PBR library, articulated parametric 3D props, 5 original narrative/forensic SVGs, and 20-shot WebGL performance budget.

---

## 1. PROJECT OVERVIEW & PSYCHOLOGICAL HORROR PHILOSOPHY

- **Genre:** First-person 3D **Remote-Access Home-Invasion Psychological Detective** game for desktop web browsers, pairing a deeply atmospheric 1920s Ohio Craftsman study-parlor with 5 tactile, multi-window 2D digital forensic tools.
- **Target play time:** 5–7 minutes on desktop (`WASD` + mouse + keyboard shortcuts; zero accounts, zero backend, zero runtime network calls except opening the verified FTC public guide in a new tab).
- **The Player Promise:**
  - In Ms. Lan's case (*Case #01: The Torn Passbook*), you learned to recognize **the second trap**.
  - In Margaret's case (*Case #02: The Other End*), you learn how—and when—to say **"this is where the evidence stops"** (*"đến đây thì bằng chứng dừng lại"*).
  - The player wins when they prove where the fake security alert actually originated (`E1`, `E2`), reconstruct the exact causal sequence between Margaret's outgoing telephone call (`19:14`) and the remote-control session (`19:22`, `E3`, `E4`), and deliberately leave the real identity and physical location of **"Daniel — Westbridge Support"** in an **unverified (`Insufficient evidence`)** state (`E5`, `E6`) rather than over-claiming from a single echoed press release or an unlinked same-name business registry.
- **Horror Subgenre — *Invasion of Sanctuary* Without Breaking Human Dignity:**
  - The dread of *The Other End* does not come from monsters or cheap gore; it comes from **digital home invasion**. An unseen stranger crossed into a retired teacher's warm, orderly study—not by forcing the front lock, but through an embedded HTML `<div>`, a calm alias on a toll-free line, and a remote-desktop **Privacy Curtain** (`[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]`) that turned Margaret's own monitor pitch-black while her `Retirement_403b.pdf` folder was opened and **$48,500 USD** was wired out of her life savings right in front of her.
  - Inside the storm-lashed **1920s Craftsman Study-Parlor (`20:45` Aftermath)**, every sensory detail reinforces that lingering violation: bare sugar-maple branches scrape the wet North porch roof; distant utility-pole transformers arc cyan-white across the Colonial bay glass (`C2_SCARE_04`); the emerald cased-glass banker's lamp dips under November grid brownouts (`C2_SCARE_02`); the carved walnut **1920s Grandfather Clock** ticks with heavy mechanical finality in the Southwest Foyer; floating dust motes drift through the warm tungsten beam of the investigator's **`F` Brass Penlight**; and on the 24-inch All-in-One PC, the **green webcam indicator LED** suddenly double-blinks while a phantom remote cursor twitches across the glass (`C2_SCARE_01`).
  - **Unwavering Dignity Rule:** Psychological tension targets the *intrusion* and *epistemic traps*, **never** Margaret's age or intelligence. Margaret Wilson (67, retired after 34 years teaching elementary reading at Maple Grove Elementary) is sharp, caring, and methodical: when she realized something was wrong, she preserved every browser tab, session log, invoice, and handwritten note so the truth could be traced. Warm life anchors—her autumn maple-leaf portrait with her daughter Emily, her 34-year teaching plaque, a porcelain cup of chamomile tea, and her spiral lesson planner—stay untarnished and **never** hide passcodes or gate progression.
- **4-Pillar Epistemic Core (`Case02PillarReview`):**
  1. **Origin Verification (`originVerification`):** Inspect the technical container rather than trusting visual mimicry—distinguish an inline web-page modal (`E1`) from genuine operating-system security telemetry and official documentation (`E2`).
  2. **Sequence Reconstruction (`sequenceReconstruction`):** Anchor causality in independent timestamps—prove that Margaret's `19:14` outgoing call (`E3`) preceded the `19:22:08` remote-access session (`E4`).
  3. **Source Independence (`sourceIndependence`):** Detect circular reporting—recognize that two news articles opening with the verbatim clause **`"According to the announcement..."`** (`E6`) represent **one** shared press release, and that a typed name on a PDF invoice (`E5`) or a dissolved same-name LLC proves no link to the caller.
  4. **Epistemic Restraint (`epistemicRestraint` — *"Where the Evidence Stops"*):** Resist the detective-game urge to name a culprit beyond the dossier; mark `H3` as **`Insufficient evidence`** and pause before trusting unverified authority at `19:14`.
- **Ethical, Non-Stereotyping & Fictional-Boundary Guardrails (`R12.5`):**
  - International call-center coverage appears strictly as a simulated public-lookup hypothesis (`E6` / `H3`) designed to test whether the player checks primary sources instead of jumping to conclusions.
  - **Zero** voice recordings, spoken accents, nationalities, or facial photographs are ever used as evidence of identity or guilt (`C2_SCARE_03` uses pure telephone-line dead-air static and 3 standard North American disconnect tones—zero human voice).
  - Every simulated web page, system log, packet replay, and registry lookup carries a prominent **`Simulated dossier material`** badge. All phone numbers (`+1 (800) 555-0194`), `.example` domains, session IDs (`WB-8841-SIM`), and `"Westbridge Support"` records are 100% fictional gameplay constructs.

---

## 2. GAME FLOW ARCHITECTURE (ISOLATED 7-STATE MACHINE)

In every Kiroween case, the player first investigates the preserved aftermath (`20:45`), resolves the formal reasoning board, and then steps into the insider's shoes in the quiet minutes before the pivotal action (`19:12`–`19:14`). Case #02 executes on a dedicated, pure-TypeScript state engine (`src/engine/case02/`) so Case #01's state, clues, PIN `2009`, 20-million-VND double trap, and 5-skill `scoreDelta` rubric never bleed into Case #02.

```text
[START_MENU] ──► [CASE_SELECT] ──► [CASE_BRIEFING (20:45 Intake)]
                       ▲                         │
                       │                         ▼
                       │          ┌──► [ACT1_INVESTIGATION_3D (20:45)] ◄──┐
                       │          │              │  ▲                     │
                       │          │         Q / OBJ_06 / Esc              │
                       │          │              ▼  │                     │
                       │          │    [ACT2_HYPOTHESIS_BOARD (3-Verdict)]┘
                       │          │              │
                       │          │     Press "Reconstruct" (C2_SCARE_06: 20:45 -> 19:12)
                       │          │              ▼
                       │          │    [ACT3_MARGARET_POV (19:12 -> 19:13 -> 19:14 -> Outcome)]
                       │          │              │
                       │          │     Press "Open The Notebook"
                       │          │              ▼
                       └──────────┴─── [ACT4_NOTEBOOK_DEBRIEF (Inscription + 4 Pillars + FTC)]
```

1. **`START_MENU`:**
   - Fresh sessions boot in **English (`EN`)** by default, exposing live **`VI` / `EN`** language toggles, a **`Reduce effects`** accessibility toggle (`reduceEffects: false` by default), and **`Start`**.
   - Both `language` and `reduceEffects` apply instantaneously across all 3D and 2D layers—including mid-run inside the Pause Menu—without resetting investigation state, and persist cleanly across case restarts within the browser session.
2. **`CASE_SELECT` (Case File Catalog):**
   - **Case #01 — The Torn Passbook** (`case_01_dem_xe_so`: `UNLOCKED`).
   - **Case #02 — The Other End** (`case_02`: `UNLOCKED` from session start on the Case #02 branch so players and evaluators can launch directly into Margaret's dossier).
   - **Case #03 — The 2 A.M. Boat Ride** (`case_03`: `LOCKED` at start; transitions to `COMING_SOON` as soon as either Case #01 or Case #02 reaches `ACT4` during the session, opening a dismissible archival preview notice when clicked).
3. **`CASE_BRIEFING` (`20:45` Intake & Consent Screen):**
   - Displays a concise 3-step forensic orientation banner, the **`OhioHouseMapArt`** Craftsman study floorplan vignette, and an incoming audio-waveform intake card from **Margaret Wilson (67)** and her daughter **Emily** against November rain and distant wind.
   - Confirms that County Bank's fraud department and local law enforcement have already been notified, and that Margaret has given informed consent for the investigator to examine her untouched study and saved files.
   - Pressing **`Open Dossier & Enter Study`** transitions into `ACT1`; pressing Back returns cleanly to `CASE_SELECT`.
4. **`ACT1` (`ACT1_INVESTIGATION_3D` — Present Aftermath, `20:45`):**
   - First-person exploration (`WASD` + mouse look + `F` Brass Investigator Penlight) inside Margaret's **`7.6 m × 8.4 m × 3.05 m` 1920s Craftsman 3-Zone Study-Parlor** at **`20:45`**.
   - The player inspects 6 physical stations (`OBJ_01`–`OBJ_06`) in any order, operating 5 bespoke forensic tools across the desk, credenza, computer, and smartphone to assemble **6 Evidence Cards (`E1`–`E6`)** while experiencing 4 room-and-screen cyber-intrusion scares (`C2_SCARE_01`–`C2_SCARE_04`).
5. **`ACT2` (`ACT2_HYPOTHESIS_BOARD` — 3-Verdict Corkboard):**
   - Opened seamlessly at any moment from `ACT1` via `Q` or interacting (`E`) with the West wall pinboard (`OBJ_06`); closing (`Esc` or `X`) restores `ACT1` at the exact standing position and camera angles held prior to opening.
   - The player evaluates **3 Hypotheses (`H1`, `H2`, `H3`)** in any order using **3 Epistemic Verdicts** (**`Refuted`**, **`Supported`**, **`Insufficient evidence`**), orders the two event timestamps on `H2` (`19:14` before `19:22`), and navigates the non-punitive single-source echo-chamber trap on `H3` (`C2_SCARE_05`).
   - Resolving all three hypotheses unlocks the **5-Step Reconstructed Timeline** on the corkboard and reveals the **`Reconstruct`** button.
6. **`ACT3` (`ACT3_MARGARET_POV` — Seated Reconstruction, `19:12`–`19:14`):**
   - Pressing **`Reconstruct`** triggers **`C2_SCARE_06`** (*Tape-Seek Blackout Rewind*, once per run): room lamps cut out at `20:45`, magnetic tape/hard-drive seek audio and a distant dial-tone echo spin the Grandfather Clock pendulum and desk clock backward to **`19:12`**, the `$48,500` wire receipts vanish from the foreground, and the camera settles smoothly into Margaret's desk chair (`SEATED_EYE_HEIGHT = 1.18 m`) with **zero WebGL Canvas remount**.
   - Plays through **4 player-paced beats** (`BEAT_1` at `19:12`, `BEAT_2` at `19:13`, `BEAT_3 / DECISION` at `19:14`, and `BEAT_4 / OUTCOME`) with **zero countdown timer**, carryover-click protection (`Case02ChoiceGate`), and a persistent **`$48,500` historical-record disclaimer** across every beat.
7. **`ACT4` (`ACT4_NOTEBOOK_DEBRIEF` — *The Notebook*):**
   - Opens on the final page of Margaret's spiral planner beneath `"Daniel — Westbridge Support"`, where a fountain pen inscribes: **`"Name given on the call. Identity unverified."`**
   - Presents Margaret and Emily's closing exchange, 3 forensic summary lines, Case #02's **4-Pillar Epistemic Review**, an inline read-only **"Try another choice at 19:14"** simulator, the verified **U.S. FTC Tech Support Scams** link, and a downloadable **`1080×1920` Dark-Archival Walnut-and-Brass PNG Rule Card**, plus **`Play Case #02 Again`** (`CASE_BRIEFING`) and **`Back to Case Board`** (`CASE_SELECT`).

---

## 3. HUD, CONTROLS & BRASS INVESTIGATOR PENLIGHT (`F`) IN 3D

- **Locomotion & Camera (`Case02PlayerRig`):**
  - `W A S D` moves horizontally at `2.0 m/s` (diagonal vectors normalized), bounded by `PLAYER_RADIUS = 0.30 m` against room walls and 10 disjoint furniture AABBs with `>= 1.25 m` accessible walkways.
  - Mouse look uses browser `Pointer Lock` (`yawDeg = 180°` faces due North `-Z`; vertical pitch clamped to `[-85°, +85°]`; standing `EYE_HEIGHT = 1.60 m` in `ACT1`, transitioning smoothly to `SEATED_EYE_HEIGHT = 1.18 m` in `ACT3`).
- **Object Targeting & Pointer Lock Lifecycle (`Case02Targeting`):**
  - Aiming within `INTERACTION_RANGE = 2.0 m` (`INTERACTION_RADIUS = 0.40 m`) with unobstructed line-of-sight across `CASE02_OCCLUDERS` illuminates a crisp center prompt: `[Object Name • E: Action]`.
  - Pressing `E` releases Pointer Lock, halts player velocity, and opens the corresponding 2D forensic overlay.
  - Closing the final open overlay via its on-screen `X` button requests Pointer Lock inside that same user click gesture; closing via `Esc` (or toggling `Tab` off the Journal) returns cleanly to Room Mode without forcing OS cursor capture and displays a centered **`Click to continue`** prompt until clicked.
- **Brass Investigator Penlight (`F` Key — `InvestigatorPenlightRig`):**
  - Pressing `F` during `ACT1` toggles the investigator's pocket **warm-tungsten Brass Penlight** (`case02PenlightState`, strictly separate from Case #01's `flashlightState`).
  - Because Margaret's Craftsman parlor sits under a moody November brownout—illuminated by localized pools from the emerald banker's lamp, dying fireplace embers, pleated floor lamp, and cold rain-washed bay glass—toggling `F` sweeps a warm archival beam across dark walnut wainscoting, reveals `64` drifting dust motes (`DustMotesInstanced`) suspended in the chilly air, and catches specular glints on wire-O notebook coils, brass clock weights, and catenary pinboard yarn.
  - Under `Reduce effects: ON` or `pauseOpen: true`, floating dust motes freeze in place and penlight transitions are instantaneous without flicker.
- **Responsive Top-Left Mission & Questions HUD (`data-testid="hud-top-left"`):**
  - In 3D Room Mode (`data-compact="false"`), renders an expanded, high-legibility dossier header:
    - **Case Header:** `CASE #02: THE OTHER END`
    - **Location:** `Margaret's Craftsman Study — Maple Grove, Ohio`
    - **Evidence Counter:** `Evidence collected: X/6`
    - **Dynamic Mission Stage & Open Guiding Questions:**
      - *Stage 1 — Initial Entry (`Investigate`):* `"Examine the study and inspect Margaret's saved dossier"` — *"Where did the alert come from? In what order did the call and support session happen? What still remains unknown?"*
      - *Stage 2 — Partial Call Link (`Match Call`, either `OBJ_01` or `OBJ_05` checked alone):* `"Cross-match the planner note with Margaret's phone call history"` — *"Who dialed the number tied to 'Daniel — Westbridge Support' at 19:14, and how long did that call last?"*
      - *Stage 3 — Partial Desktop Forensics (e.g., 1 of 2 sub-checks in `E1`, `E2`, or `E6` done):* `"Complete the paired verification checks on Margaret's desktop"` — *"Does an independent source or second anomaly confirm what the first check suggested?"*
      - *Stage 4 — Full Dossier Collected (`Deduce`, `6/6` Evidence Cards):* `"Open the West wall corkboard (Q) to judge all three hypotheses"` — *"Which claims are refuted, which are supported by sequence, and where does the evidence stop?"*
      - *Stage 5 — Board Solved (`Reconstruct`, `H1`–`H3` resolved):* `"Review the 5-step causal chain on the corkboard and press Reconstruct"` — *"At 19:12, right before dialing that number, what was Margaret looking at?"*
      - *Stage 6 — Pre-Call POV (`Flashback`, `ACT3` `19:12`–`19:13`):* `"Seated in Margaret's chair before the 19:14 call"` — *"Beyond the screaming browser alert, what quiet verification channels sit within reach?"*
      - *Stage 7 — Critical Choice (`Decision`, `ACT3` `19:14` & `Outcome`):* `"Test a verification step at 19:14"` — *"Which source will Margaret check next?"*
  - Whenever any `ACT1` 2D overlay or `ACT2` corkboard opens, the Top-Left HUD automatically collapses to **`data-compact="true"`**, keeping the case badge and `X/6` counter pinned cleanly out of the way of forensic documents.
- **Top-Right Clock & Pause HUD:**
  - Displays the room timestamp (**`20:45`** throughout `ACT1`/`ACT2`; rewinding rapidly during `C2_SCARE_06` to **`19:12`** -> **`19:13`** -> **`19:14`** in `ACT3`) alongside the Pause button (`II`), which opens the Pause Menu (`VI` / `EN`, `Reduce effects`, `Play this case again` with progress-reset confirmation, and `Resume`).
- **Bottom HUD Bars:**
  - **Bottom-Left Controls Strip:** `WASD Move · Mouse Look · E Inspect · F Penlight: ON/OFF` (hidden during seated `ACT3`).
  - **Bottom-Center Dossier Shortcuts:** `Tab: Dossier Journal (E1–E6)` | `Q: Corkboard (H1–H3)` | `H: Assistant`.

---

## 4. OPENING SCRIPT (CASE BRIEFING — `20:45` NOVEMBER GALE INTAKE)

- **Narrative Context (`20:45`):**
  - Outside Maple Grove, Ohio, a late-November gale drives cold rain sideways through bare sugar maples, causing intermittent voltage dips along the suburban power grid.
  - Ninety minutes earlier, **Margaret Wilson (67)**—a widowed, retired elementary reading teacher—was quietly reading local community news in her Craftsman study when a crimson security lockup erupted inside her browser. By `19:40`, after a **`26m 18s`** phone call and an **`19:22:08`** remote-desktop session hidden behind a black maintenance screen, **$48,500 USD** had been wired out of her retirement accounts in two tranches (`$24,000` at `19:31` and `$24,500` at `19:39`).
  - At `19:52`, an automated County Bank fraud-alert text message reached Margaret's phone, breaking the spell. She immediately called her daughter **Emily** at `19:58`. Together, Margaret and Emily contacted County Bank's fraud desk (`20:04`) and local police, froze her remaining accounts, and left the study untouched so an independent digital-forensics investigator could reconstruct every step.
- **Intake Call Screen (`Case02Briefing` — Dark Walnut & Amber Waveform Overlay):**
  - Displays the **`OhioHouseMapArt`** vector floorplan vignette of the 3-zone study-parlor, a gentle November rain + wind bed, and a steady, composed intake transmission—never hysterical, preserving Margaret's quiet resolve:
  - **Caller Header:** **Margaret Wilson (67, Retired Teacher — Maple Grove, Ohio)** · *Daughter Emily Wilson on the line*.
  - **Intake Dialogue:**
    > **Margaret:** *"I saved everything. Can you help me see where this started?"*
    >
    > **Emily:** *"We've already filed reports with County Bank's fraud department and the local police. Mom didn't close a single browser tab or delete a single log. Beside the computer is her spiral teacher's planner—on the last page she wrote down 'Daniel — Westbridge Support,' right next to wire records totaling $48,500. With Mom's consent, the study is yours to examine."*
  - **Consent & Epistemic Mandate Banner:**
    > *"Informed Consent Recorded — Dossier ID `case_02`. Your mandate is threefold: Where did the alert come from? In what order did the call and the support session happen? And where does the verifiable evidence stop?"*
- **Scene Entry Transition (`CASE_BRIEFING -> ACT1`):**
  - Pressing **`Open Dossier & Enter Study`** fades through darkness as a brass deadbolt clicks open in the Southwest Foyer, November rain pelts the North storm bay glass, the 1920s Grandfather Clock ticks slowly in the half-dark, and the investigator steps forward from the threshold (`x = -1.10, z = 3.75, pitch = -18°`) to `CASE02_SPAWN_POINT` (`x = -1.10, y = 1.60, z = 2.75, yaw = 180°, pitch = -22°`), looking straight across the Kashan carpet toward the emerald glow of Margaret's oak desk and the unblinking 24-inch monitor.

---

## 5. 3D ROOM DESIGN: 1920s CRAFTSMAN 3-ZONE STUDY-PARLOR (`7.6 m × 8.4 m × 3.05 m`)

Case #02 builds a completely original **1920s Suburban Ohio Craftsman 3-Zone Study-Parlor (`MargaretStudyRoom`)** spanning **`7.6 m × 8.4 m × 3.05 m`** (`x ∈ [-3.80, 3.80]`, `z ∈ [-4.20, 4.20]`, ceiling `3.05 m`), textured exclusively with 18 deterministic procedural `THREE.DataTexture` PBR maps (zero `CanvasTexture`, zero baked 3D glyphs/digits, `<= 4` `PointLight`s + `1` `AmbientLight` + budgeted penlight rig).

### 5.1 Spatial Layout & The Three Atmospheric Zones

```text
                        NORTH (z = -4.20, yaw = 180°)
        ┌───────────────────┬───────────────────┬───────────────────┐
        │ NW Credenza       │  3-Panel Recessed │  NE Damp Wallpaper│
        │ [OBJ_02: $48,500  │  Storm Bay Alcove │  Rain-Line Corner │
        │  Lighttable]      │  (Maple Trees +   │                   │
        │ (-3.05, -3.60)    │   Transformer Arc)│                   │
        │                   └─────────┬─────────┘                   │
        │   ┌─────────────────────────┴───────────┐                 │
  WEST  │   │ North Solid-Oak Study Desk          │                 │  EAST
(x=-3.8)├───┤ [OBJ_01 Planner]   [OBJ_04 24" PC]  │                 ├───┐ (x=+3.8)
        │Bk │ (-1.10, -2.05)     (-0.15, -2.10)   │                 │   │
        │cs │         [Pushed-Aside Chair]        │                 │   │
        ├───┘                                     │    Ohio Red-Brick│   │
        │ [OBJ_06: 3D Catenary-Yarn Corkboard]    │   Masonry Hearth│   │
        │ (-3.72, 1.52, -0.50)                    │   [OBJ_03 Mantel│   │
        ├───┐      Central Crimson-Gold           │    Portrait +   │   │
        │Bk │      Kashan Woven Carpet            │    34-Yr Plaque]│   │
        │cs │      (>= 1.25 m Clear Walkways)     │   (3.18, -0.30) ├───┘
        ├───┘                                     │                 │
        │ SW Foyer Threshold                      │ SE Reading Nook │
        │ • Grandfather Clock [-3.48, 0, 1.90]    │ • Wingback Chair│
        │ • Hall Tree & Entry Door (x = -1.10)    │ • Chamomile Tea │
        │ • Spawn (-1.10, 1.60, 2.75)             │ • [OBJ_05 Phone]│
        │                                         │   (1.78, 1.82)  │
        └─────────────────────────────────────────┴─────────────────┘
                        SOUTH (z = +4.20, yaw = 0°)
```

1. **Zone 1 — Southwest Foyer Threshold (`SW`):**
   - Framed by warm cream Shaker wainscoting, dark quarter-sawn walnut coffered ceiling beams, a 6-panel Colonial entry door (`x = -1.10, z = 4.20`), a carved oak hall tree, and the **2.28 m Carved Walnut 1920s Grandfather Clock** (`[-3.48, 0, 1.90]`). Behind its beveled glass door hang dual brass weights and an articulated brass pendulum (`pendulumTheta(t)`) ticking steadily through the quiet parlor.
2. **Zone 2 — Recessed 3-Panel North Storm Bay Alcove & Teacher's Desk (`N` / `NW`):**
   - **North Storm Bay Alcove (`x = 0.00, z = -4.20`):** Three-faceted Colonial sash windows with parted cream sheer curtains swaying gently in drafty gusts, sage-botanical William Morris wallpaper showing a subtle damp rain-line peel near the upper sash, and rain-streaked autumn-leaf glass (`renderOrder={2}`). Outside stand a wet wooden porch soffit, three wind-tossed bare sugar-maple silhouettes, a flickering amber suburban streetlamp, `110` diagonal storm rain streaks, and a distant utility-pole transformer silhouette that arcs cyan-white during `C2_SCARE_04`.
   - **North Solid-Oak Study Desk & Northwest Mahogany Credenza:** Directly beneath the bay alcove stands Margaret's oak teacher's desk lit by a curved emerald cased-glass **Brass Banker's Lamp** (`BankersLamp3D`), holding her open **Spiral Planner & Tortoiseshell Bifocals (`OBJ_01`)** on the left and her **24" Brushed-Aluminum All-in-One PC (`OBJ_04`, with physical green webcam LED mesh)** on the right, its wooden chair pushed slightly askew as if she stood up abruptly when the `19:52` bank alert arrived. In the Northwest corner sits the satin red-mahogany **Filing Credenza (`OBJ_02`)** with accordion folders, sealed bank envelopes, and a backlit forensic lighttable spread.
3. **Zone 3 — Central Kashan Parlor, East Masonry Hearth, SE Reading Nook & West Corkboard (`Center` / `E` / `SE` / `W`):**
   - **East Weathered Red-Brick Hearth (`OBJ_03`):** Breathing charcoal embers glow faintly behind a brass mesh fire screen; above the corbelled oak mantel sit Margaret & Emily's framed autumn portrait, her walnut-and-brass 34-year Maple Grove Elementary plaque, and a ticking wooden mantel clock.
   - **Southeast Wingback Reading Nook (`OBJ_05`):** A high-back button-tufted forest-green wingback chair, pleated-shade brass floor lamp, and round walnut pedestal table holding a porcelain **chamomile tea mug** (with delicate steam wisps) beside Margaret's **unlocked smartphone in its angled wooden charging dock (`OBJ_05`)**.
   - **West Built-in Oak Bookcases & 3D Catenary-Yarn Corkboard (`OBJ_06`):** Twin oak bookcases flank the linen-backed oak pinboard (`(-3.72, 1.52, -0.50)`), featuring 6 pinned index cards, brass pushpins, and real 3D sagged catenary `TubeGeometry` yarn threads in red, amber, and teal.

### 5.2 Comparing the Two States of the Same 3D Room

| Architectural / Prop Element | State 1: Present Aftermath (`20:45` — Investigator Role) | State 2: Pre-Call Reconstruction (`19:12`–`19:14` — Margaret's POV) |
| :--- | :--- | :--- |
| **Camera & Posture** | Free standing first-person walk (`EYE_HEIGHT = 1.60 m`, `WASD` + mouse look + `F` Penlight) | Seated smoothly in Margaret's desk chair (`SEATED_EYE_HEIGHT = 1.18 m`, zero Canvas remount) facing `OBJ_04` & `OBJ_01` |
| **Ambient & Lamp Lighting** | Somber brownout-shadowed study: emerald banker's lamp pool, dim floor lamp, dying embers, cold blue-slate storm light at North bay, toggleable `F` Penlight catching 64 dust motes | Early-evening dusk (`19:12`) turned tense by crimson alert glare spilling across the oak desk (`attentionActive = true`); eases monotonically to warm banker's-lamp & cyan/sage calm if Margaret closes the tab or calls Emily |
| **Desk Chair** | Pushed back and angled askew beside the right desk knee-well (sign of sudden shock upon reading the `19:52` bank SMS) | Drawn neatly up to the oak desk beneath Margaret |
| **24" All-in-One PC (`OBJ_04`) & Webcam LED** | Forensic multi-window desktop glow (`desktop2045`); green webcam LED double-blinks on `C2_SCARE_01`; flashes matte-black Privacy Curtain on `C2_SCARE_02` | Starts on *Ohio Daily Digest* hijacked by crimson lockup geometry (`popupAlert1912`), easing to calm official-guide layout (`calmGuide1914`) when leaving the trap tab |
| **Spiral Teacher's Planner (`OBJ_01`)** | Open to the final page bearing firm evening ink: `"Daniel — Westbridge Support"` + `+1 (800) 555-0194` | Open beside Margaret's left hand with clean uninked bottom lines prior to the `19:14` call |
| **`$48,500` Credenza Wires & Invoices (`OBJ_02`)** | Spread across the Northwest mahogany credenza lighttable (`19:31` `$24,000` + `19:39` `$24,500` = `$48,500`) | Absent from foreground (`19:12` precedes the wires; persistent HUD disclaimer reminds player the historical dossier still records `$48,500`) |
| **Grandfather Clock (`SW` Foyer)** | Hands & HUD read **`20:45`**; pendulum ticks steadily; strikes a single deep `F2`/`C2` chime on `C2_SCARE_04` | Spins rapidly backward with tape-seek whirr during `C2_SCARE_06`, settling at **`19:12` -> `19:13` -> `19:14`** |
| **Smartphone on Dock (`OBJ_05`)** | Resting unlocked in SE wooden dock (`20:45`, `19:52` bank fraud SMS & `19:58` Emily call logged) | Within Margaret's reach beside her desk/chair to dial Emily (`CALL_EMILY`) or the pop-up number (`CALL_POPUP`) |

---

## 6. DETAILS OF THE 6 INTERACTION POINTS, 5 FORENSIC TOOLS & EVIDENCE (`E1`–`E6`)

Every simulated webpage, event log, session replay, and public registry on `OBJ_04` renders a visible **`Simulated dossier material`** badge. Everyday personal items (`OBJ_03` mantel keepsakes, read-only lesson notes, email drafts, book-club notes) enrich Margaret's humanity and **never** gate clues or trigger penalties.

### 6.1 Summary Matrix of Evidence & Sub-Inspection Marks

| Evidence ID | Title | Source Station(s) | Forensic Tool(s) Used | Required Sub-Inspection Marks (`Inspection_Marks`) |
| :--- | :--- | :--- | :--- | :--- |
| **`E1`** | Open news article tab | `OBJ_04` | `BrowserDevToolsInspector` (`F12`) | `e1AlertTabOpened` + flag **both** DOM anomalies (`NEWS_ARTICLE_ORIGIN`, `MODAL_ONMOUSELEAVE_TRAP`; `e1DomFlags.length === 2`) |
| **`E2`** | Security log & simulated official support guide | `OBJ_04` | `TimelineSyncComparator` (Channel A) | `e2SecurityCompared` (`19:00–19:30`: `0` threats) **AND** `e2GuideChecked` (Bookmarked Official OS Guide) |
| **`E3`** | Notebook and phone call history | `OBJ_01` + `OBJ_05` | `CrossMatchWidget` (Bidirectional) | `notebookChecked` (`OBJ_01` `"Daniel"`) **AND** `callLogChecked` (`OBJ_05` `19:14` outgoing `26m 18s`), in either order |
| **`E4`** | Remote support session log | `OBJ_04` | `TimelineSyncComparator` (Channel B) | `e4SessionInspected` (`19:22:08` inbound session + Privacy-Curtain file access replay) |
| **`E5`** | Invoices and redacted statements | `OBJ_02` | `DocumentForensicsLighttable` | `e5InvoicesMatched` (`19:31` `$24,000` + `19:39` `$24,500` = **`$48,500 USD`** vs unauthenticated `"Westbridge Support"` invoice) |
| **`E6`** | Simulated public lookup results | `OBJ_04` | `SourceDiffTracer` | `articleSourceTraced` (`"According to the announcement..."`) **AND** `sameNameChecked` (dissolved `"Westbridge Support LLC"`), in either order |

---

### 6.2 Station-by-Station Walkthrough

#### 1. `OBJ_01` — North Oak Desk (Left): Spiral Teacher's Planner & Tortoiseshell Bifocals
- **3D Coordinates & Walked Pose:** Prop anchor `(-1.10, 0.80, -2.05)` (helical wire-O metal coils, brass pen, folded tortoiseshell reading bifocals); walked inspection pose `(-1.10, 1.60, -1.35)` straight north from spawn.
- **Prompt & Overlay:** `[Teacher's Planner • E: Open notebook]` -> opens `NotebookCloseup`.
- **Forensic Content:**
  - Upper entries in Margaret's calm cursive list Tuesday reading-circle books at Maple Grove Library and a Sunday dinner reminder with Emily.
  - At the bottom of the final page, written tonight with heavier pen pressure, sits a two-line entry:
    - **`Daniel — Westbridge Support`**
    - *Margin note:* `+1 (800) 555-0194 — computer security alert`
  - Clicking **`Log handwritten "Daniel — Westbridge Support" note`** dispatches `CHECK_NOTEBOOK_ENTRY` (`notebookChecked = true`).
- **Bidirectional Pairing (`E3`):**
  - If `OBJ_05`'s `19:14` call record has not yet been logged, the HUD updates to *Match Call*: *"Cross-match the planner note with Margaret's phone call history."*
  - As soon as **both** `notebookChecked` and `callLogChecked` (`OBJ_05`) are true—regardless of which prop was inspected first—`CrossMatchWidget` locks the match, awards **`E3`**, and emits **`C2_SCARE_03`** (*`26m 18s` Dead Air Echo*) once per run:
    - **`E3 · Notebook and phone call history`:** *Matching the handwritten "Daniel — Westbridge Support" note with the 19:14 outgoing call record (26m 18s) proves Margaret dialed the pop-up number herself; "Daniel" is solely the name the speaker gave on the line.*

#### 2. `OBJ_02` — Northwest Mahogany Credenza: Forensic Tool #1 — `DocumentForensicsLighttable`
- **3D Coordinates & Walked Pose:** Prop anchor `(-3.05, 0.88, -3.60)` (accordion legal folders, sealed County Bank envelopes, warm brass blotter lamp); walked pose `(-3.05, 1.60, -2.85)`.
- **Prompt & Overlay:** `[Invoices & Bank Wires • E: Examine on lighttable]` -> opens `InvoicesOverlay` housing the interactive **`DocumentForensicsLighttable`**.
- **Forensic Content & Mechanics:**
  - Switching on the lighttable's angled inspection backlight reveals paper grain, absence of watermarks, and timestamp alignment across **three physical sheets**:
    1. **Printed Invoice (`"Westbridge Support — Priority Security & Vault Protection"`):** Generic word-processor layout billing **`$48,500.00 USD`**, carrying zero cryptographic signature, zero verifiable merchant routing ID, and zero physical street address—demonstrating that anyone generating a PDF can type `"Westbridge Support"` in the header.
    2. **Redacted County Bank Wire Confirmation #1 (`19:31`):** Outgoing domestic/wire transfer of **`$24,000.00 USD`** from Margaret's linked retirement savings (`Account ****-4819`) executed at **`19:31`**—nine minutes into the remote session, while Margaret's screen was blacked out under the Privacy Curtain.
    3. **Redacted County Bank Wire Confirmation #2 (`19:39`):** Second outgoing wire transfer of **`$24,500.00 USD`** from `Account ****-4819` executed eight minutes later at **`19:39`**, bringing the documented total loss to exactly **`$48,500 USD`**.
  - Clicking **`Verify $48,500 wire timestamps (19:31 & 19:39) against unauthenticated invoice`** dispatches `INSPECT_INVOICES` (`e5InvoicesMatched = true`).
- **Evidence & Scare Triggered:**
  - Unlocks **`E5`** and immediately triggers **`C2_SCARE_04`** (*Transformer Arc & Chair Reflection Silhouette*) once per run:
    - **`E5 · Invoices and redacted statements`:** *Redacted County Bank statements confirm two outgoing wires under the hidden screen ($24,000 at 19:31 and $24,500 at 19:39) totaling $48,500 USD. The name "Westbridge Support" printed on the invoice does not authenticate who created it.*

#### 3. `OBJ_03` — East Masonry Fireplace Mantel: Portrait, 34-Year Plaque & Hearth Clock
- **3D Coordinates & Walked Pose:** Prop anchor `(3.18, 1.56, -0.30)`; walked pose `(2.40, 1.60, -0.30)`.
- **Prompt & Overlay:** `[Fireplace Mantel • E: Look at keepsakes]` -> opens `MantelKeepsakeOverlay`.
- **Narrative & Dignity Anchor (Zero Puzzle-Gating):**
  - Displays **`MargaretEmilyPortraitArt`** (Margaret and Emily smiling on a leaf-strewn Ohio porch under golden sugar maples), **`RetirementPlaqueArt`** (*"In Grateful Recognition — 34 Years of Dedicated Teaching — Maple Grove Elementary — Margaret Wilson"*), dying charcoal embers, and the wooden mantel clock (`20:45`).
  - Explicit caption: *"Margaret and her daughter Emily in Maple Grove, beside her 34-year teaching plaque. A detail of a warm, lived-in home—you never have to rummage through family keepsakes to unlock the investigation."*
  - **Evidence Obtained:** **None** (zero engine state changes; Assistant `H` never directs the player to `OBJ_03`).

#### 4. `OBJ_04` — North Oak Desk (Right): 24" All-in-One Desktop OS (`MargaretComputer`)
- **3D Coordinates & Walked Pose:** Prop anchor `(-0.15, 1.05, -2.10)` (brushed-aluminum curved stand, slim bezel, **green webcam indicator LED mesh** at top center); walked pose `(-0.15, 1.60, -1.35)`.
- **Prompt & Overlay:** `[24" Desktop PC • E: Inspect saved workspace]` -> opens `MargaretComputer`, a Windows 11-inspired widescreen desktop (`20:45` system tray clock, autumn Maple Grove wallpaper, **`Simulated dossier material`** badges on every forensic window).
- **Read-Only Life-Context Windows (Zero `data-evidence`, Zero Engine Mutation):**
  - *Maple Grove Volunteer Reading List.txt* (phonics book list for third-grade tutoring) and *Draft Email to Emily* (asking what pie to bake for Thanksgiving).
- **Three Interactive Desktop Forensic Tools:**

  1. **Forensic Tool #2 — `BrowserDevToolsInspector` (`F12` Toggle on *Ohio Daily Digest* Tab -> `E1`):**
     - Saved browser tab at `https://ohio-daily-digest.example/local-news` (`Simulated dossier material`), featuring **`OhioDigestPhotoArt`** (a local Maple Grove autumn streetscape article) violently covered by a crimson modal styled like an OS kernel panic:
       > *"CRITICAL SYSTEM SECURITY LOCKUP — Defender Threat Code 0x80072EE7 — Hard Drive & Banking Credentials at Immediate Risk. Call Certified Support Toll-Free: +1 (800) 555-0194. Do NOT close this window."*
     - Pressing **`[Inspect Page Source / F12]`** slides open **`BrowserDevToolsInspector`**, exposing the live HTML DOM tree alongside CSS computed layers so the player can click and flag **2 technical anomalies** (`e1DomFlags`):
       - **DOM Anomaly 1 — Third-Party Web Container Origin (`NEWS_ARTICLE_ORIGIN`):** The top-level document origin is `https://ohio-daily-digest.example` running inside a standard web browser tab (`e1AlertTabOpened = true`)—not an operating-system dialog or kernel process. *(Flagging whichever anomaly the player clicks first (`e1DomFlags.length === 1`) triggers **`C2_SCARE_01` — Phantom Cursor & Webcam LED Blink** once per run!)*
       - **DOM Anomaly 2 — Inline Scam Modal & Bait Script (`MODAL_ONMOUSELEAVE_TRAP`):** `<div id="fake-os-shield" class="ad-slot-popup-frame" onmouseleave="playSirenLoop(); requestFullscreenTrap()" data-phone="+1 (800) 555-0194">` — proving both the alarm frame and the phone number are ordinary HTML injected into web content.
     - Once the alert tab is inspected and **both** DOM anomalies are flagged (`e1DomFlags.length === 2`), the engine awards **`E1`**:
       - **`E1 · Open news article tab`:** *Browser DevTools (`F12`) proves the "security support" lockup and `+1 (800) 555-0194` sit inside an HTML `<div>` embedded in a local news webpage—not the operating system.*

  2. **Forensic Tool #3 — `TimelineSyncComparator` (Dual-Channel Log & Session Synchronizer -> `E2` & `E4`):**
     - **Channel A — System Security Log (`19:00–19:30`) vs Bookmarked Official OS Guide (`E2`):**
       - *Left Pane (`OS Event Viewer`, `19:00–19:30`, `Simulated dossier material`):* Displays continuous system telemetry across `19:00`–`19:30` showing **`0` security threats, `0` kernel faults, and `0` firewall breaches** (`e2SecurityCompared = true`). Includes a rigorous epistemic note: *The absence of a single local log entry does not prove everything by itself—cross-check against an independent official reference.*
       - *Right Pane (`Bookmarked Official OS Support Guide`, `https://support-docs.system-help.example/alerts`, `Simulated dossier material`):* Margaret's own bookmarked documentation explicitly states that genuine operating-system security warnings never lock a browser tab, sound a web siren, or instruct users to dial a toll-free phone number inside a pop-up (`e2GuideChecked = true`).
       - Completing both Channel A sub-checks unlocks **`E2`**:
         - **`E2 · Security log & simulated official support guide`:** *Zero system threats were logged between 19:00 and 19:30, and the bookmarked official guide confirms genuine OS alerts never ask you to dial a pop-up phone number. A missing single log does not prove everything on its own, so pairing both channels is decisive.*
     - **Channel B — `19:22:08` Remote Support Session Log & Privacy-Curtain Packet Replay (`E4`):**
       - Opens local audit file `WB-8841-SIM.log` (`Simulated dossier material`) paired with **`RemotePrivacyDiagramArt`** (a chilling forensic schematic showing how remote-support "privacy mode" blanks the homeowner's physical monitor while granting full background desktop control to the remote operator):
         - `19:22:08 (19:22)` — Inbound remote-desktop session `WB-8841-SIM` established *(8 minutes after Margaret's `19:14` outgoing call)*.
         - `19:24:15` — Remote operator toggled **`PRIVACY_CURTAIN_MODE = ENABLED`**, displaying `[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]` on Margaret's 24" screen while background file-access packets opened `C:\Users\MWilson\Documents\Retirement_403b.pdf` and `C:\Users\MWilson\Downloads\CountyBank_Wire.pdf` right before the `19:31` and `19:39` wires.
       - Clicking **`Log 19:22:08 session start & Privacy-Curtain file replay`** (`INSPECT_SESSION_LOG`, `e4SessionInspected = true`) awards **`E4`** and immediately fires **`C2_SCARE_02`** (*Privacy Curtain Blackout & Banker's Lamp Brownout*) once per run:
         - **`E4 · Remote support session log`:** *The remote-access audit log (`WB-8841-SIM`) began at 19:22:08—after Margaret's 19:14 outgoing call—and activated a black Privacy Curtain while accessing `Retirement_403b.pdf` and `CountyBank_Wire.pdf`.*

  3. **Forensic Tool #4 — `SourceDiffTracer` (Shared-Source Text Diff & Business Registry -> `E6`):**
     - Designed specifically to test whether the investigator recognizes **single-source circular reporting** versus independent corroboration (`Simulated dossier material`):
     - **Sub-check A — Article Source Comparison (`TRACE_PUBLIC_ARTICLES`, `articleSourceTraced = true`):**
       - Places two online tech-crime articles side-by-side (*Midwest Cyber Watch* and *Tri-State Tech Bulletin*), both mentioning an enforcement raid on a tech-support call center in India.
       - Running **`SourceDiffTracer`** highlights the identical verbatim attribution in both leads: **`"According to the announcement..."`**, proving the second article merely syndicated the exact same press release as the first—counting as **one** unlinked announcement with zero evidence tying that facility to Margaret's `19:14` call.
     - **Sub-check B — Corporate Registry Lookup (`CHECK_SAME_NAME_BUSINESS`, `sameNameChecked = true`):**
       - Querying `"Westbridge Support"` in the simulated public business registry returns **`"Westbridge Support LLC"`**, a small regional IT contractor **administratively dissolved two years ago**, bearing no matching phone number, no matching bank account, and zero connection to Margaret's `$48,500` invoice.
     - Completing both Sub-check A and Sub-check B (in either order) unlocks **`E6`**:
       - **`E6 · Simulated public lookup results`:** *`SourceDiffTracer` proves both articles reprint the same single announcement ("According to the announcement...") about a call center in India, and the dissolved "Westbridge Support LLC" registry entry has zero link to Margaret's invoice. Neither the caller's real identity nor their location is verified.*

#### 5. `OBJ_05` — Southeast End-Table Charging Dock: Portrait 5-App Unlocked Smartphone (`MargaretPhone`) & Forensic Tool #5 — `CrossMatchWidget`
- **3D Coordinates & Walked Pose:** Prop anchor `(1.78, 0.74, 1.82)` (angled walnut charging dock with soft pulsing edge glow beside the chamomile tea mug); walked pose `(1.10, 1.60, 1.82)`.
- **Prompt & Overlay:** `[Margaret's Smartphone • E: Check call & message logs]` -> opens `MargaretPhone`.
- **Zero Lock Screen:** Unlocked with Margaret's consent (`20:45` status bar, zero PIN pad, zero reuse of Case #01's `2009`).
- **Five Portrait Smartphone Apps:**
  1. **`Recents` (Call History + Forensic Tool #5: `CrossMatchWidget`):**
     - Lists tonight's calls in reverse chronological order:
       - `20:04` — `County Bank Fraud Desk` *(Outgoing, 14m 05s)*
       - `19:58` — `Emily (Daughter)` *(Outgoing, 5m 12s)*
       - **`19:14` — `+1 (800) 555-0194` (`Outgoing Call` · Duration: `26m 18s`)**
     - Activating **`CrossMatchWidget`** on the `19:14` outgoing record dispatches `CHECK_OUTGOING_CALL` (`callLogChecked = true`), pairing bidirectionally with `OBJ_01` (`"Daniel — Westbridge Support"`) to unlock **`E3`** and trigger **`C2_SCARE_03`** once per run.
  2. **`Voicemail` (Read-Only Context — Non-Stereotyping Compliant):**
     - Contains an afternoon Maple Grove Library book-hold notice (`15:20`) and County Bank's automated fraud-case reference confirmation (`20:19`). **Zero** recorded voice or accent from `"Daniel"` appears anywhere in the game.
  3. **`Messages` (SMS Context — Timeline Anchor):**
     - **Thread 1 — `County Bank Security Alert` (`19:52`):** Automated fraud alert flagging two high-value outgoing wires (`$24,000.00` at `19:31` and `$24,500.00` at `19:39`, total `$48,500.00`)—showing how Margaret discovered the theft 12 minutes after the `26m 18s` call disconnected at `19:40`.
     - **Thread 2 — `Emily` (`19:59`):** *"Mom, breathe—don't touch the mouse or close anything on the screen. I'm two streets away. We'll call County Bank's fraud desk together as soon as I walk in."*
  4. **`Contacts` (Read-Only Context):** `Emily (Daughter — ★ Favorite)`, `County Bank Fraud Desk`, `Maple Grove Elementary Main Office`.
  5. **`Photos` (Read-Only Context):** `MargaretEmilyPortraitArt` autumn porch photo and a snapshot of Margaret's retirement book-basket from her third-grade class.

#### 6. `OBJ_06` — West Wall 3D Catenary-Yarn Corkboard (`ACT2` `Case02Board`)
- **3D Coordinates & Walked Pose:** Prop anchor `(-3.72, 1.52, -0.50)` between the West built-in oak bookcases; walked pose `(-2.85, 1.60, -0.50)`.
- **Prompt & Action:** `[Hypothesis Corkboard • E: Evaluate evidence (Q)]` -> opens `ACT2` (`Case02Board`).

---

## 7. THREE-VERDICT HYPOTHESIS CORKBOARD, CHRONOLOGY & 4-TIER ASSISTANT (`ACT2`)

Instead of Case #01's simple card clustering, Case #02's West wall corkboard (`Case02Board`) trains formal investigative discipline. Pinned Evidence Cards (`E1`–`E6`) connect via **catenary yarn curves** to **3 Hypothesis Cards (`H1`, `H2`, `H3`)**. To resolve each hypothesis, the player links its decisive evidence pair, assigns one of **3 Epistemic Verdicts** (**`Refuted`**, **`Supported`**, or **`Insufficient evidence`**), and—on `H2`—places the two timestamps into **`Earlier` -> `Later`** chronological slots.

### 7.1 Canonical Hypothesis Resolution Table

| ID | Hypothesis Statement on Corkboard | Correct Verdict | Required Evidence & Chronology | Archival Conclusion Unlocked |
| :--- | :--- | :--- | :--- | :--- |
| **`H1`** | *"This is an official alert sent by the security system."* | **`Refuted`** (`REFUTED`) | Link **`E1` + `E2`** *(no chronology slots)* | **Browser Container Spoof:** DevTools (`E1`) proves the alert and phone number live inside a webpage `<div>`, while the OS Event Viewer (`0` threats) and official guide (`E2`) confirm the system never issued it. |
| **`H2`** | *"The support session recorded in the dossier began after Margaret's call."* | **`Supported`** (`SUPPORTED`) | Link **`E3` + `E4`** **AND** order **`E3` (`19:14` outgoing call) -> `E4` (`19:22` remote session)** | **Call-Initiated Intrusion:** Margaret dialed `+1 (800) 555-0194` at `19:14` (`E3`), eight minutes *before* inbound remote session `WB-8841-SIM` connected at `19:22:08` (`E4`). *(Submitting `E4 -> E3` returns `'WRONG_ORDER'` without solving `H2`.)* |
| **`H3`** | *"Daniel is the person from the call center named in the article and is located in India."* | **`Insufficient evidence`** (`INSUFFICIENT`) | Link **`E5` + `E6`** *(no chronology slots)* | **Where the Evidence Stops:** Both articles echo one press release (`"According to the announcement..."`, `E6`), and neither the unauthenticated `"Westbridge Support"` invoice (`E5`) nor the dissolved same-name LLC verifies who spoke on the line or where they were located. |

### 7.2 Non-Punitive Single-Source Misconception Callout (`H3` Submitted as `SUPPORTED`)
- **Trigger Condition:** Whenever a player submits **`H3`** with verdict **`Supported`**—falling into the classic echo-chamber trap of counting two articles as two independent confirmations—the engine **never** deletes any collected Evidence Card (`E1`–`E6`), **never** resets solved `H1`/`H2` states, and **never** locks progression.
- **Forensic & Sensory Feedback:**
  1. Emits **`C2_SCARE_05`** (*Echo Chamber Yarn Snap*, once per run): the red yarn attempting to tie `"Daniel"` to the overseas press release pulls taut and snaps cleanly on the corkboard.
  2. Opens a non-blaming **Single-Source Spotlight Callout** highlighting the verbatim phrase **`"According to the announcement..."`** side-by-side across both articles:
     > *"Two articles quoting the same announcement are still a single source—and neither links that press release or the dissolved 'Westbridge Support LLC' to Margaret's 19:14 call. Re-examine E5 and E6: does the dossier actually verify Daniel's identity, or does the evidence stop here?"*
  3. Provides two immediate actions: **`Return to Dossier (ACT1)`** (to re-inspect `SourceDiffTracer` if desired) or **`Re-select Verdict on Board`**.

### 7.3 Five-Step Reconstructed Timeline & `Reconstruct` Gate
- `H1`, `H2`, and `H3` may be resolved in **any of the 6 possible orders**.
- As soon as the third hypothesis resolves, the corkboard unfurls the complete **5-Step Causal Chain** across the bottom rail:
  1. **`19:12` — Web Alert Trap:** Embedded HTML modal inside *Ohio Daily Digest* mimics an OS lockup displaying `+1 (800) 555-0194`.
  2. **`19:14` — Outgoing Call (`26m 18s`):** Margaret dials the pop-up number; the speaker gives the unverified name `"Daniel — Westbridge Support"`.
  3. **`19:22:08` — Remote Session & Privacy Curtain:** Session `WB-8841-SIM` connects after the call and blacks out Margaret's screen (`[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]`) while opening her retirement and bank PDFs.
  4. **`19:31` & `19:39` — Hidden Wire Transfers:** Two outgoing wires (`$24,000` + `$24,500`) execute behind the blacked-out screen alongside a generic `"Westbridge Support"` PDF invoice.
  5. **`19:52` — `$48,500` Loss Discovered:** County Bank's fraud SMS alerts Margaret after the call ends; she calls Emily (`19:58`) and preserves the entire dossier (`20:45`).
- Beneath this chain, the **`Reconstruct`** button activates with the prompt: *"All three hypotheses judged—including where the evidence stops. Rewind to 19:12 and sit in Margaret's chair."*

### 7.4 Deterministic 4-Tier Assistant (`H` Key — Zero Score Penalty)
- Using `H` **never** lowers any pillar in the `ACT4` 4-Pillar Epistemic Review:
  - **Tier 1 — Incomplete Dossier (`< 6` Evidence Cards):** Points deterministically to the first station in `OBJ_01 -> OBJ_02 -> OBJ_04 -> OBJ_05` with an unfinished forensic check (e.g., reminding the player to pair `OBJ_01` with `OBJ_05` via `CrossMatchWidget` for `E3`, or to finish both DOM flags in `F12` for `E1`). Never points to `OBJ_03`.
  - **Tier 2 — Socratic Epistemic Prompt (`6/6` collected, `0–1` wrong board evaluations):** Poses a focused question for the first unresolved hypothesis (`H1 -> H2 -> H3`), e.g., *"Can a printed company name and two reprints of one announcement prove who was on the phone?"*
  - **Tier 3 — Evidence Pair Highlight (`2–3` wrong board evaluations):** Softly illuminates the exact two Evidence Cards required for the target unsolved hypothesis (`E1+E2`, `E3+E4`, or `E5+E6`) in warm amber.
  - **Tier 4 — Full Structural Guidance (`>= 4` wrong board evaluations, or all 3 solved):** Highlights both the required Evidence Cards and the exact verdict/chronology check to verify (or highlights **`Reconstruct`** once `H1`–`H3` are solved).

---

## 8. PSYCHOLOGICAL CYBER-INTRUSION SCARES (`C2_SCARE_01`–`C2_SCARE_06`) & `REDUCE EFFECTS`

Every scare in Case #02 is a **deterministic, one-shot engine event** (`playedScares` in `Case02ActiveState`, firing at most once per run and resetting cleanly on `newRun`) rooted directly in **remote-access intrusion, surveillance dread, and epistemic tension**—never cheap monster pop-ups, never obscuring readable text, and never mocking the victim.

| Scare ID | Exact Engine Trigger (Once per Run) | 3D Room & 2D Overlay Visual Effect | Procedural WebAudio Cue (`case02Sound.ts`) | Behavior Under `Reduce effects: ON` |
| :--- | :--- | :--- | :--- | :--- |
| **`C2_SCARE_01`**<br>*Phantom Cursor & Webcam LED Blink* | Flagging the **1st DOM anomaly** inside `OBJ_04` `BrowserDevToolsInspector` (`e1DomFlags.length === 1`) | A ghostly recorded remote-session cursor briefly darts across `MargaretComputer` toward the window's close button while the physical 3D **green webcam LED** on `AllInOneMonitor3D` double-blinks in the dim room. | Crisp micro-relay click + faint high-frequency CRT/sensor hum (`0.35 s`). | `0` flashes; webcam LED shifts smoothly to a steady indicator glow (`>= 0.5 s` fade); phantom cursor appears as a static archival ghost marker without darting motion. |
| **`C2_SCARE_02`**<br>*Privacy Curtain Blackout* | Inspecting the **`19:22:08` session log** (`E4`, `INSPECT_SESSION_LOG`) in `TimelineSyncComparator` | `OBJ_04` briefly drops into the chilling matte-black remote curtain **`[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]`** as file paths `Retirement_403b.pdf` & `CountyBank_Wire.pdf` scroll past; simultaneously, the 3D **emerald banker's lamp** dips in a 1.2 s grid brownout. | Rapid phantom mechanical keystroke bursts + hard-drive seek chatter (`1.2 s`) + low 60 Hz brownout mains dip. | `0` lamp flicker/dip; screen crossfades smoothly (`0.6 s`) into a static archival preview card of the Privacy Curtain message; audio remains clear. |
| **`C2_SCARE_03`**<br>*`26m 18s` Dead Air Echo & Disconnect Tones* | Completing the **`E3` cross-match** (`OBJ_01` `"Daniel"` + `OBJ_05` `19:14` `26m 18s` call, either order) | Subtle cold slate vignette breathes around the phone/notebook edge while the North bay sheer curtains stir against the storm-lashed sash. **Zero voice, zero accent, zero face.** | 1.5 s of hollow telephone-line dead-air static ending in **3 cold North American SIT/disconnect tones** + subtle wooden window-sash rattle. | Vignette pulse disabled (`0` oscillation), sheer curtains remain frozen; dead-air static and 3 disconnect tones play cleanly at comfortable gain. |
| **`C2_SCARE_04`**<br>*Transformer Arc & Chair Reflection Silhouette* | Verifying **`$48,500` wires & invoice (`E5`)** on `OBJ_02` `DocumentForensicsLighttable` | Outside the 3-panel North bay glass, the distant utility-pole transformer arcs cyan-white across the rain streaks, throwing a stark fleeting silhouette of Margaret's empty desk chair across the Kashan carpet. | Distant muffled electrical transformer buzz-pop + rolling November thunder + **single deep `F2`/`C2` strike** from the 1920s Grandfather Clock. | Cyan-white flash completely suppressed (`0` flashes/s); replaced by a gentle, steady cool moonlight shift at the bay window while thunder and Grandfather Clock chime play. |
| **`C2_SCARE_05`**<br>*Echo Chamber Yarn Snap* | Submitting **`H3` as `SUPPORTED`** on `OBJ_06` (`Case02Board`) | The over-tensioned red catenary yarn attempting to tie `"Daniel"` to the echoed press release snaps back cleanly on both the 2D board and 3D `CorkPinboard3D` as `"According to the announcement..."` lights up in amber. *(Zero clue loss.)* | Sharp acoustic twine-pluck snap + crisp archival paper rustle (`0.4 s`). | Instantaneous calm line detach without recoil shake; amber callout box fades in smoothly (`0.5 s`). |
| **`C2_SCARE_06`**<br>*Tape-Seek Blackout Rewind (`20:45 -> 19:12`)* | Pressing **`Reconstruct`** on `Case02Board` (`ACT2 -> ACT3`) | 6-step timed transition (`cut` -> `power_hum` -> `dial_rewind` -> `receipt_vanish` -> `flashback_seat` -> `done`): lamps cut out at `20:45`, Grandfather Clock pendulum & desk clock spin backward `20:45 -> 19:12`, `$48,500` receipts vanish in the dark, and camera glides to Margaret's desk chair (`SEATED_EYE_HEIGHT = 1.18 m`, zero Canvas remount). | Magnetic tape / HDD reverse-seek sweep + distant dial-tone echo settling into quiet `19:12` November rain. | Blackout strobe/spin replaced by a smooth, steady `0.8 s` archival crossfade from `20:45` corkboard to seated `19:12` desk pose (`0` flashes, zero camera jitter). |

---

## 9. ACT 3: SEATED RECONSTRUCTION IN MARGARET'S SHOES (`19:12`–`19:14`)

After `C2_SCARE_06` settles at **`19:12`**, the player sits directly in Margaret's wooden chair (`SEATED_EYE_HEIGHT = 1.18 m`) facing the 24-inch All-in-One PC (`OBJ_04` at `(-0.15, 1.05, -2.10)`) and her open, still-unmarked spiral teacher's planner (`OBJ_01` at `(-1.10, 0.80, -2.05)`).

- **Persistent Historical-Record Disclaimer (Visible Across All 4 Beats):**
  > *"You are testing a different choice from the same moment. The original dossier still records the $48,500 loss."*
- **Zero-Timer & Carryover-Click Protection Rules:**
  - Nothing auto-advances, and **no countdown timer** ever rushes or forces a decision.
  - `Case02ChoiceGate` locks choice inputs until `BEAT_3` (`19:14`) has fully rendered and settled, ensuring a rapid click from `BEAT_2` cannot accidentally trigger an option, and guarantees idempotent single-choice recording (`primaryPovChoice`).

### The 4 Player-Paced Reconstruction Beats:

1. **`BEAT_1` (`19:12` — *The Hijacked Evening Tab*):**
   - The `$48,500` wire receipts are absent—they have not happened yet. Warm amber light from the emerald banker's lamp falls across Margaret's blank planner page while rain patters softly against the bay glass.
   - On the 24" monitor, Margaret is reading an autumn community feature on *Ohio Daily Digest* when the crimson fake security lockup (`popupAlert1912`) suddenly slams over the page accompanied by a low synthesized alert siren (softened/muted safely under `Reduce effects: ON`), warning of immediate credential theft and urging her to call **`+1 (800) 555-0194`**.
   - `attentionActive` becomes `true`, casting a tense crimson-amber edge spill over the desk. The game waits quietly until the player presses **`Continue`** (`ADVANCE_CASE02_ACT3`).

2. **`BEAT_2` (`19:13` — *Two Quiet Anchors Beside the Siren*):**
   - Margaret pauses with her hand near her reading bifocals. While the web modal demands she dial `+1 (800) 555-0194` without closing the window, two quiet, familiar channels sit right beside her:
     - On the top browser toolbar: her **Bookmarked Official OS Support Guide** (`support-docs.system-help.example`).
     - Beside her porcelain chamomile mug: her **Portrait Smartphone** displaying **Emily (Daughter)** in Favorites.
   - The player absorbs the spatial contrast at their own pace and presses **`Continue`** (`ADVANCE_CASE02_ACT3`).

3. **`BEAT_3 / DECISION` (`19:14` — *Moment of Verification, Zero Countdown*):**
   - Clock settles at **`19:14`**. Prompt: *"19:14 — The alert frame fills the tab. Which verification step will Margaret take next?"*
   - The player chooses **1 of 3 concrete actions** (`CHOOSE_CASE02_POV`). Each branch simulates **only the immediate next verification step**, halting strictly before any remote software is installed or money moves:

| Choice ID | Player Action at `19:14` | `BEAT_4 / OUTCOME`: Immediate Enactment | Canonical One-Sentence Insight & Room Tension State |
| :--- | :--- | :--- | :--- |
| **`CALL_POPUP`** | **Dial `+1 (800) 555-0194` shown inside the alert** | Simulated phone interface connects; caller ID / voice-line caption displays **`"Daniel — Westbridge Support"`**, calmly repeating the exact threat code on Margaret's screen. **Halts immediately before any remote-access tool is shared.** | *"The person answering knows what the alert says. Both the phone number and the introduction come from the same source."* (`attentionActive` remains `true`; crimson monitor tension lingers as a sober warning.) |
| **`BOOKMARKED_SUPPORT`** | **Close the browser tab and open the bookmarked official support guide** | Margaret closes the hijacked *Ohio Daily Digest* tab—silencing the lockup instantly—and opens her bookmarked official OS guide (`calmGuide1914`) to verify how real system alerts behave. | *"Margaret switched to an independent source. A web page can draw an alert frame that looks identical to a system prompt."* (`attentionActive` eases monotonically to `false`; crimson glare dissolves into calm emerald banker's-lamp light.) |
| **`CALL_EMILY`** | **Pause and call Emily from her phone's Contacts** | Margaret steps back from the keyboard and dials Emily from Contacts. Emily picks up right away: *"Where did you see this number, Mom? Let's open the support page you usually use together."* | *"This call gives Margaret time and another way to check. Having someone answer the phone does not verify the alert."* (`attentionActive` eases monotonically to `false`; the room settles into warm, unhurried evening light.) |

4. **`BEAT_4 / OUTCOME` -> Transition to `ACT4`:**
   - After reading the enacted step and its one-sentence insight, pressing **`Open The Notebook`** (`PROCEED_TO_CASE02_DEBRIEF`) records `case02Finished = true` for the session and opens `ACT4`.

---

## 10. ACT 4: *THE NOTEBOOK* DEBRIEF, 4-PILLAR EPISTEMIC REVIEW & ARCHIVAL RULE CARD

`ACT4` opens on a tactile, high-contrast close-up of **Margaret's Spiral Teacher's Planner (`OBJ_01`)** resting on dark walnut under warm brass light:

### 10.1 The Fountain-Pen Archival Inscription
- Directly beneath Margaret's original ink line **`Daniel — Westbridge Support`**, a fountain-pen nib scratches softly across the paper (`case02Sound.ts`) to add the investigator's permanent archival boundary line:
  > **`Name given on the call. Identity unverified.`**

### 10.2 Closing Mother–Daughter Exchange (Warm, Non-Blaming Dignity)
- **Margaret:** *"I thought I had to handle it myself."*
- **Emily:** *"Calling me is enough. Let's go through this one step at a time."*

### 10.3 Three Forensic Dossier Summary Lines
1. **What happened:** At `19:12`, an HTML trap embedded inside a local news article prompted Margaret's `19:14` outgoing call (`26m 18s`), leading to an `19:22:08` remote-desktop session that hid her screen behind a maintenance Privacy Curtain while two wires (`$24,000` at `19:31` and `$24,500` at `19:39`) drained **`$48,500 USD`** in the historical dossier.
2. **Decisive evidence:** `BrowserDevToolsInspector` (`E1`) paired with the zero-threat OS Event Viewer and official guide (`E2`) **refuted** `H1`; cross-matching the planner and `19:14` outgoing call log (`E3`) ahead of the `19:22:08` session log (`E4`) **supported** `H2`'s causal timeline.
3. **What remains unknown:** `DocumentForensicsLighttable` (`E5`) and `SourceDiffTracer` (`E6`) proved that a typed `"Westbridge Support"` header, a dissolved same-name LLC, and two articles quoting the same `"According to the announcement..."` press release leave `"Daniel"`'s real identity and location **unverified (`H3: Insufficient evidence`)**.

### 10.4 Case #02's 4-Pillar Epistemic Review (`Case02PillarReview`)
Completely isolated from Case #01's 5-skill `scoreDelta` rubric, Case #02 evaluates the investigator's run deterministically across **4 Epistemic Pillars** using three non-punitive tiers (**`NEEDS_ATTENTION`**, **`VERIFIED`**, **`EXEMPLARY`**), each accompanied by a one-line factual summary of what the player did (using Assistant hints `H` **never** lowers any tier):

| Pillar ID & Name | `NEEDS_ATTENTION` | `VERIFIED` | `EXEMPLARY` |
| :--- | :--- | :--- | :--- |
| **`originVerification`**<br>*Origin Verification* | `primaryPovChoice === 'CALL_POPUP'` *(dialed the pop-up alert number at `19:14` instead of switching to an independent source)* | `h1WrongAttempts > 0 && primaryPovChoice !== 'CALL_POPUP'` *(refuted `H1` after board retries and chose an independent channel at `19:14`)* | `h1WrongAttempts === 0 && primaryPovChoice !== 'CALL_POPUP'` *(refuted `H1` cleanly on the first board submission and chose an independent channel at `19:14`)* |
| **`sequenceReconstruction`**<br>*Sequence Reconstruction* | `h2ChronologyReversed === true` *(reversed the `19:14 -> 19:22` chronology order on `H2` before correcting)* | `!h2ChronologyReversed && h2WrongAttempts > 0` *(never reversed `19:14 -> 19:22` chronology, solving `H2` as `SUPPORTED` after board retries)* | `!h2ChronologyReversed && h2WrongAttempts === 0` *(locked `19:14 -> 19:22` chronology and solved `H2` as `SUPPORTED` on the first board submission)* |
| **`sourceIndependence`**<br>*Source Independence* | `h3SingleSourceTriggered === true` *(submitted `H3` as `SUPPORTED` (`C2_SCARE_05`), treating two reprints of `"According to the announcement..."` as independent proof before self-correcting)* | `!h3SingleSourceTriggered && h3WrongAttempts > 0` *(never triggered `H3 + SUPPORTED`, solving `H3` as `INSUFFICIENT` after non-echo retries)* | `!h3SingleSourceTriggered && h3WrongAttempts === 0` *(never triggered `H3 + SUPPORTED` and resolved `H3` as `INSUFFICIENT` on the first board submission)* |
| **`epistemicRestraint`**<br>*Where the Evidence Stops* | `primaryPovChoice === 'CALL_POPUP'` *(dialed the unverified pop-up number at `19:14` where both number and `"Daniel"` share one source)* | `h3SingleSourceTriggered && primaryPovChoice !== 'CALL_POPUP'` *(triggered the `H3` single-source callout before marking `INSUFFICIENT`, then chose an independent channel at `19:14`)* | `!h3SingleSourceTriggered && primaryPovChoice !== 'CALL_POPUP'` *(avoided the `H3` single-source over-claim **and** switched to `BOOKMARKED_SUPPORT` or `CALL_EMILY` at `19:14`)* |

### 10.5 Inline Read-Only *"Try Another Choice at 19:14"* Simulator
- Directly beneath the 4-Pillar Review sits an interactive archival simulator separated by a brass rule divider (`PREVIEW_CASE02_DEBRIEF_CHOICE`), allowing the player to click and inspect the two `19:14` verification choices they did not select during `ACT3` without replaying the whole case.
- **Immutability & Non-Recovery Guarantee:** Previewing alternative choices never alters `primaryPovChoice`, never mutates any 4-Pillar tier, and displays a clear boundary note:
  > *"Exploring another choice at 19:14 only illustrates the next verification step. Margaret's historical dossier still records the $48,500 loss, and this debrief never promises that lost wire funds can be recovered."*

### 10.6 Verified Official Educational Resource & Real-World Action Note
- **Verified Official Public Link (Checked 02/12/2026 — Strictly Separated from Fictional Westbridge Dossier):**
  - [FTC — How To Spot, Avoid, and Report Tech Support Scams](https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams) (`target="_blank" rel="noopener noreferrer"`).
- **If You or a Family Member Encountered a Tech-Support Scam:** Contact your bank or wire provider's fraud department immediately to request an urgent wire recall/freeze, disconnect from the internet and remove remote-access tools (after preserving evidence or with trusted assistance), report the incident officially at `ReportFraud.ftc.gov`, and **never** pay anyone who contacts you promising to "recover" wired funds for a fee.
- **Explicit Fiction Notice:** States clearly that Margaret Wilson, Emily, `"Daniel"`, `"Westbridge Support"`, `"Westbridge Support LLC"`, `+1 (800) 555-0194`, `WB-8841-SIM`, and all `.example` domains are fictional educational simulations, whereas the U.S. Federal Trade Commission guide is a real public resource.

### 10.7 Downloadable `1080×1920` Dark-Archival Walnut-and-Brass PNG Rule Card
- Clicking **`[Download Family Rule Card (PNG)]`** (`exportCase02RuleCard`) renders a crisp, WCAG-contrast-verified **`1080×1920` portrait PNG** (`family-rule-card-case02-en.png`, set in `Plus Jakarta Sans` on deep dark-archival walnut paper with warm brass rules, designed for sharing in family group chats):
  - **Core Takeaway Banner:** **`"Close the alert. Find support independently. Check the original source before trusting two accounts."`**
  - **Rule 1 — Close the Alert:** Legitimate operating systems never lock a browser tab or demand you call a toll-free number inside a pop-up. Close the tab or browser (`Alt+F4` / Task Manager)—never dial the number on the screen.
  - **Rule 2 — Find Support Independently (Never Grant a "Privacy Curtain"):** Pause and call a trusted family member or open a bookmarked official support site yourself. Never let an unsolicited or pop-up tech agent black out or hide your screen "for maintenance."
  - **Rule 3 — Trace the Original Source Before Trusting Two Accounts:** Two articles repeating `"According to the announcement..."` are still one source, and a company name typed on an invoice proves nothing on its own. Know where the evidence stops.

---

## 11. SAMPLE STRUCTURAL DATA SCHEMA (JSON SKELETON FOR AGENTS)

Player-facing strings live exclusively in `src/locales/case02.en.ts` (authored from this script) and `src/locales/case02.vi.ts` (authored from [`case-02-the-other-end.vi.md`](case-02-the-other-end.vi.md)). `src/cases/case-02.ts` stores only validated structural identifiers, timestamps, amounts, sub-inspection requirements, scare mappings, and verdict rules:

```json
{
  "caseId": "case_02",
  "devTitle": "Case #02: The Other End",
  "presentTime": "20:45",
  "preCallStartTime": "19:12",
  "outgoingCallTime": "19:14",
  "outgoingCallDuration": "26m 18s",
  "remoteSessionTime": "19:22",
  "remoteSessionExactTime": "19:22:08",
  "fraudAlertSmsTime": "19:52",
  "emilyCallTime": "19:58",
  "wireTransfers": [
    { "id": "WIRE_01", "time": "19:31", "amountUsd": 24000 },
    { "id": "WIRE_02", "time": "19:39", "amountUsd": 24500 }
  ],
  "lossAmountUsd": 48500,
  "roomBoundsMeters": { "width": 7.6, "depth": 8.4, "height": 3.05 },
  "evidences": [
    {
      "id": "E1",
      "sourceObjects": ["OBJ_04"],
      "forensicTool": "BrowserDevToolsInspector",
      "requiredMarks": ["e1AlertTabOpened", "NEWS_ARTICLE_ORIGIN", "MODAL_ONMOUSELEAVE_TRAP"],
      "pillarTag": "originVerification"
    },
    {
      "id": "E2",
      "sourceObjects": ["OBJ_04"],
      "forensicTool": "TimelineSyncComparator",
      "requiredMarks": ["e2SecurityCompared", "e2GuideChecked"],
      "pillarTag": "originVerification"
    },
    {
      "id": "E3",
      "sourceObjects": ["OBJ_01", "OBJ_05"],
      "forensicTool": "CrossMatchWidget",
      "requiredMarks": ["notebookChecked", "callLogChecked"],
      "pillarTag": "sequenceReconstruction"
    },
    {
      "id": "E4",
      "sourceObjects": ["OBJ_04"],
      "forensicTool": "TimelineSyncComparator",
      "requiredMarks": ["e4SessionInspected"],
      "pillarTag": "sequenceReconstruction"
    },
    {
      "id": "E5",
      "sourceObjects": ["OBJ_02"],
      "forensicTool": "DocumentForensicsLighttable",
      "requiredMarks": ["e5InvoicesMatched"],
      "pillarTag": "sourceIndependence"
    },
    {
      "id": "E6",
      "sourceObjects": ["OBJ_04"],
      "forensicTool": "SourceDiffTracer",
      "requiredMarks": ["articleSourceTraced", "sameNameChecked"],
      "pillarTag": "epistemicRestraint"
    }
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
      "requiresChronology": false,
      "singleSourceMisconceptionVerdict": "SUPPORTED"
    }
  ],
  "scareEvents": [
    { "id": "C2_SCARE_01", "trigger": "FIRST_E1_DOM_FLAG" },
    { "id": "C2_SCARE_02", "trigger": "COLLECT_E4_PRIVACY_CURTAIN" },
    { "id": "C2_SCARE_03", "trigger": "COLLECT_E3_CALL_MATCH" },
    { "id": "C2_SCARE_04", "trigger": "COLLECT_E5_WIRE_LIGHTTABLE" },
    { "id": "C2_SCARE_05", "trigger": "SUBMIT_H3_AS_SUPPORTED" },
    { "id": "C2_SCARE_06", "trigger": "PRESS_CASE02_RECONSTRUCT" }
  ],
  "epistemicPillars": [
    "originVerification",
    "sequenceReconstruction",
    "sourceIndependence",
    "epistemicRestraint"
  ],
  "povChoices": [
    { "id": "CALL_POPUP", "easesAttention": false },
    { "id": "BOOKMARKED_SUPPORT", "easesAttention": true },
    { "id": "CALL_EMILY", "easesAttention": true }
  ],
  "ftcResourceUrl": "https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams"
}
```
