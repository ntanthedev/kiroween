# AGENTS.md

First-person 3D web game "Case #01: The Torn Passbook" (Đêm Xé Sổ). These conventions apply to every coding agent (Kiro, Claude Code and others).

## Finding the spec

Read in this order:

1. `.kiro/steering/product.md`, `tech.md`, `structure.md`.
2. The spec that owns the task: `.kiro/specs/<spec>/requirements.md` → `design.md` → `tasks.md`.
3. Only the sections of `docs/story/case-01-dem-xe-so.md` that the requirements reference.

Sources of truth: approved specs for behavior; the script for plot and dialogue; `src/cases` for IDs and machine-readable conditions. When two sources conflict, stop and report to whoever assigned the task; do not pick one yourself. `KIROWEEN_PLAYBOOK.md` is a note for humans, not a spec.

## Taking a task

- A task comes with an ID, a base commit and the paths you may edit. If you pick one yourself, take an unfinished task in `tasks.md` whose dependencies are all in the base.
- Create the branch and worktree from that exact base:

  ```sh
  git worktree add -b task/<spec>-<id> ../kiroween-<spec>-<id> <BASE>
  ```

- Only one agent writes to a branch at a time.
- Edit only inside the task's paths. If a shared file must change (engine schema, case data, `package.json`), stop and send a blocking example to the `case-engine` spec owner.
- Do not edit `requirements.md` or `design.md`. If the task would change what the player can do, when, or with what consequence, report it to the spec owner.
- Task status in `tasks.md` is updated by the integrator when merging. Agents outside Kiro do not edit `tasks.md`.

## Doing the task

- Implement behavior through the normal play path, not through shortcuts that exist only in tests.
- Before handing off, run the commands listed in the Commands table of `structure.md`.
- Never commit secrets. The `.kiro/` folder must be committed.

## Handing off through Git

- Small commits on the task branch, message format `<spec>/<id>: <behavior>`.
- Push the branch: `git push -u origin task/<spec>-<id>`. Do not merge into `main`; the integrator merges, runs the shared tests and updates `tasks.md`.
- The last commit (or the PR description) carries this note:

  ```text
  Task: <spec>/<id>   Base: <sha>   Head: <sha>
  Files: <changed files>
  Commands: <command> → <actual result>
  Try it: <steps to play it yourself>
  Open: <one remaining risk or question>
  ```

- Stopping midway: commit the partial work to the branch and add `Last green: <sha>`, `Failing: <test or step>`, `Next: <next action>`. The next agent checks out that exact HEAD and reproduces the failure before fixing it.

## Claude Code

If the session has not loaded this file, create `CLAUDE.md` containing exactly one line: `@AGENTS.md`.
