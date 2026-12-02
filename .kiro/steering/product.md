---
inclusion: always
---

# Product

Approved script: [`docs/story/case-01-dem-xe-so.md`](../../docs/story/case-01-dem-xe-so.md). This file covers only scope and principles. Plot, dialogue, IDs and conditions live in the script. Once a behavior has an approved spec in `.kiro/specs/`, the spec is authoritative for that behavior.

## Player and promise

The player opens the game in a desktop browser (keyboard + mouse, script section 3), needs no account, and plays one 6–10 minute run in Vietnamese or English.

Promise: the player finds and connects the evidence themselves to understand why Ms. Lan, after already losing 300 million VND, is about to transfer another 20 million. Then they stand in Ms. Lan's place at 23:15 and make the decision themselves.

## Demo scope (Case #01)

| Part | Script section |
|---|---|
| 7-state flow, from menu to debrief | 2 |
| HUD and FPS controls | 3 |
| Briefing call | 4 |
| One room, two states: 23:40 and 23:15 | 5 |
| 6 interaction points, 7 clues, PIN, phone trap | 6 |
| 3 conclusions and hint assistant | 7 |
| 5 light scares | 8 |
| Flashback as Ms. Lan, choices A/B/C | 9 |
| Debrief, 5-skill score, PNG rule card | 10 |

- The whole flow exists in both VI and EN.
- Cases #02 and #03 are not playable in the demo. Case #02 shows as "coming soon" after Case #01 is finished (script section 2). The button into Case #01 is always easy to find.
- Out of scope: accounts, backend, AI at play time, touch controls.

## The slice to protect when cutting scope

The 20 million loan note → the "capital recovery officer" messages on the phone → the player connects the two pieces of evidence → rewind to 23:15 → the decision between the recovery promise and Minh's call → the consequence. When cutting, drop complex shaders, extra scares and decoration first.

## Experience principles

- Text on evidence is always readable. Effects never hide investigation information.
- Light scares per section 8. No heavy jumpscares. A Reduce effects option tones down flashing and shaking without changing when scares happen.
- Every 2D screen has a way out by key and by button.
- In every case the player investigates the aftermath first, then plays the insider (script section 2).
- Pressure (red vignette, heartbeat, vibration, message floods) follows the rhythm of messages and choices, never random. No timer makes a choice for the player; the rules are in script sections 6 and 9.
- The debrief scores what the player actually did in that run.
- Fictional plot is kept separate from real news sources. Debrief news links must be verified official sources (section 10.3).
