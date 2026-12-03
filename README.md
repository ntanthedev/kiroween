# The Torn Passbook (Đêm Xé Sổ)

At 23:40, a torn passbook lies on a desk in Ms. Lan’s room. She has already lost 300 million VND. Her son wants to know what happened. In this fictional desktop mystery, the player investigates the room, then returns to 23:15 and sits in Ms. Lan’s chair. The evidence stays the same. What changes is how much time, context and support the person making the decision has.

**Build status at [`ebed5d7`](https://github.com/ntanthedev/kiroween/commit/ebed5d71e6649a8d98f1edad3d1703b54dd58861).** The case engine, bilingual case data and engine tests are in the repository. The browser entry point currently displays an engine status screen. The first playable room and a public game URL are pending.

## How we used Kiro

We used Kiro IDE to turn the [case script](docs/story/case-01-dem-xe-so.md) into three feature specs. Each moves from requirements to design to tasks. The engine spec describes what counts as evidence, when the player can reconstruct the case and how a choice becomes final. The other two specs assign those rules to objects, screens and browser journeys. Each implementation task identifies its prerequisites, the files it owns and a check someone else can repeat.

| Kiro feature | What it contributed |
| --- | --- |
| [Specs](.kiro/specs/) | One early acceptance check follows a player to the desk. Opening the passbook should move the counter to 1/7. Closing and opening it again should leave the counter at 1/7. The room task list makes that a desktop playtest before the team builds out the remaining evidence screens. |
| [Steering](.kiro/steering/) | The product, tech and structure files keep the team working from the same story and module boundaries. The engine decides whether an action counts. The room and interface read the result from one store. |
| [Post-task hook](.kiro/hooks/case-engine-checks.json) | We configured `PostTaskExec` to run the type checker, test suite and linter. A separate [GitHub Actions workflow](.github/workflows/ci.yml) runs these checks on pull requests and pushes to main. |
| [Custom reviewer](.kiro/agents/engine-reviewer.md) | We used a read-only engine reviewer in Kiro. Its brief asks for the requirement, the expected and observed behavior, the effect on the player and what remains unverified. |
| [MCP configuration](.kiro/settings/mcp.json) | The project configures Context7 for API references, Playwright for browser interaction, Chrome DevTools for inspection and Sequential Thinking for design work. The room checkpoints specify which browser evidence to collect. |

Two decisions illustrate the workflow:

- **What happens if a player restarts during an event?** The team strengthened the regression test by restarting from inside an event listener. A deliberate change to process a nested action immediately made the new test fail. The pull request records the experiment and how to repeat it. [Restart regression and test results](https://github.com/ntanthedev/kiroween/pull/11)
- **Who owns the screen at the rewind?** The two presentation specs meet on the frame when the detective becomes Ms. Lan. We reconciled them before implementation, assigning the camera to one owner per phase and defining when the board releases the mouse. The task lists now share one browser journey to that moment. [Design and task review](https://github.com/ntanthedev/kiroween/pull/20)

## The planned Case 01 experience

1. **Investigate at 23:40.** Walk through one Vietnamese room with a keyboard and mouse. Examine the passbook, laptop, phone and other objects to collect seven clues.
2. **Reconstruct the case.** Pair evidence to reach three conclusions. The player decides when to press Reconstruct.
3. **Rewind to 23:15.** Experience four moments from Ms. Lan’s seat. The final call waits for a deliberate choice, even under pressure.
4. **See the consequence.** Each choice has its own outcome. The debrief revisits the timeline, offers feedback on five media-literacy skills and lets the player start again.

The design provides Vietnamese and English text and a Reduce effects setting. Case 01 is the playable target for Kiroween. [English script](docs/story/case-01-dem-xe-so.md) · [Vietnamese script](docs/story/case-01-dem-xe-so.vi.md)

## Run the current checkout

Use Node.js 22.13 or later in the 22.x series and npm. From the repository root:

```sh
npm ci
npm run typecheck
npm test
npm run lint
```

To inspect the engine status screen, start the installed Vite server and open the local URL it prints:

```sh
npx --no-install vite
```

The engine uses TypeScript, Zod, Vitest and fast-check. React and Vite provide the browser entry point. [PR #19](https://github.com/ntanthedev/kiroween/pull/19) records 1,265 passing tests across 59 files at engine checkpoint 21. Follow the [investigation tasks](.kiro/specs/investigation-room/tasks.md) for the first room and the [rewind and debrief tasks](.kiro/specs/rewind-and-debrief/tasks.md) for the complete story.

## Kiroween 2026 submission

The proposed category is **Costume Contest**. The design uses the same desk twice: first as a place to read evidence, then as the place where the messages arrive and a decision has to be made.

| Submission item | Current status |
| --- | --- |
| Project description and Kiro write-up in English | Included above. The Devpost entry also needs the project description and an account of how Kiro was used. |
| Public GitHub source, assets, setup instructions and root `.kiro/` directory | Source, setup commands and Kiro files are here. Verify public access and add the team’s chosen, GitHub-detectable open-source license before submission. |
| Working application URL | Pending deployment and a desktop playthrough on the public URL. |
| Public YouTube demo under three minutes | Pending footage of the working desktop build. Use English narration or provide an English translation. |
| Category, applicable bonus entries and testing instructions | Confirm in the Devpost form. Provide English instructions and any required judge credentials in the designated private field. |

[Official submission requirements](https://kiroween.devpost.com/rules)
