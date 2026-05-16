# CLAUDE.md

> claude code-specific addendum. **read `AGENTS.md` first** — it's the canonical source for stack, setup, commands, code standards, and workflow. this file only adds the claude-specific stuff on top.

---

## reading order when context is tight

1. `README.md` — the user's evolving vision
2. `docs/PLAN.md` — current shipped state + what's left (start here on a fresh checkout)
3. `docs/DESIGN.md` — canonical spec (NOTE: original spec has the user click an "Auto-Edit" button; the shipped reality auto-fires the same pipeline on upload AND there's no auto-edit button anymore — see `apps/desktop/src/components/editor/AssetsPanel.tsx`'s `preprocessAsset` for the truth)
4. `docs/DEMO.md` — the recorded-walkthrough script + judging hooks + "do not click X" list + crew mode reveal in step 5.5
5. `docs/NOT-DOING.md` — cuts
6. `docs/PRODUCT-DESIGN.md` — UI/UX brief (frontend work + claude.ai design generation)
7. `AGENTS.md` — universal agent rules
8. `apps/backend/app/core/` — gemini wrapper, timeline, prompts, embeddings, frames, crew roles
9. `apps/backend/app/api/` — fastapi routers — `/assets /auto-edit /chat /crew /export /index /search /providers /transcribe`
10. `apps/desktop/src/stores/editor-store.ts` — frontend state shape (Asset pipeline + cachedTimeline)
11. `infra/k8s/` — cluster manifests

---

## skills to use proactively (no need to ask)

| skill | when to invoke |
|---|---|
| **superpowers:brainstorming** | any new feature, scope change, or "should we do X" question — BEFORE writing code |
| **superpowers:writing-plans** | any task with >3 steps; output goes in `docs/PLAN.md` |
| **superpowers:test-driven-development** | every non-trivial feature or bug fix — tests first, then implementation |
| **superpowers:verification-before-completion** | before claiming a task is done — run lint + tests + smoke and report the output |
| **superpowers:executing-plans** | when working through tasks in `docs/PLAN.md` |
| **superpowers:using-git-worktrees** | when starting a feature branch that needs isolation from current workspace |
| **superpowers:systematic-debugging** | any bug or unexpected behavior — reproduce → minimise → hypothesise → fix |
| **superpowers:dispatching-parallel-agents** | when 2+ independent tasks can run without shared state |
| **python-patterns** + **python-testing** | backend work |
| **coding-standards** | frontend typescript work |
| **rust-patterns** + **rust-testing** | tauri rust core work |
| **kotlin-patterns**, **cpp-testing**, etc. | not relevant in this repo — ignore |
| **docs** (context7) | looking up latest gemini-sdk / tauri / remotion / fastapi api docs before writing integration code |

---

## subagents to use proactively

| agent | when to dispatch |
|---|---|
| **planner** | any multi-step implementation, before touching code |
| **code-reviewer** | after every commit-sized chunk |
| **security-reviewer** | before any commit that touches auth, secrets, or external API calls |
| **python-reviewer** | backend python changes |
| **typescript-reviewer** | desktop webview changes |
| **rust-reviewer** | tauri rust core changes |
| **build-error-resolver** | when builds fail; minimal diffs only |
| **e2e-runner** | for playwright smoke tests (`apps/desktop/tests/e2e/smoke.spec.ts`) |
| **doc-updater** | when docs/DESIGN.md or AGENTS.md needs to reflect new reality |
| **refactor-cleaner** | end-of-day, dead-code pass |
| **general-purpose** / **Explore** | searching the repo when unsure where something lives |

run them **in parallel** when tasks are independent (multiple tool calls in a single message).

---

## ABSOLUTE rules (never break)

- **never write comments in code** — code is self-explanatory via naming and type signatures only. no module docstrings, no function docstrings, no inline `# ...` / `// ...` / `/* */` / `/** */`. shebangs (`#!/usr/bin/env ...`) and JSON `$schema` keys are exempt. applies to python, ts, rust, sh, yaml, dockerfile, BUILD.bazel. if you want to comment, rename the function or extract a helper instead.
- **never use emojis anywhere in the codebase** — source files, UI strings, shell output, commit messages, branch names, PR titles. use lucide-react icons in the frontend; plain text labels everywhere else.
- **never delete or move files in `samples/`** — that's the hero demo footage; losing it kills the demo
- **never modify `docs/NOT-DOING.md` without explicit human confirmation** — only the human prunes scope
- **never bypass the brainstorming → writing-plans flow for new features** — even if "it'll just take a sec"
- **never commit secrets** — `.env`, k8s secrets, API keys. always check `git status` before staging
- **never use `--no-verify`** on git commits — fix the hook failure, don't skip it
- **never run destructive git** (`reset --hard`, `push --force`, `branch -D`) without explicit confirmation
- **never call openai / claude / mistral APIs from code** — gemini is the sponsor; all model calls go through `apps/backend/app/core/llm/providers.py` (gemini cloud + local ollama both supported via `X-LLM-Provider` header)
- **never expose the gemini API key to the desktop** — keys live only in the k8s secret, only the backend reads them
- **never add `helm` charts** — plain k8s yaml is locked
- **never add a database** — zustand + in-process dict + qdrant only this hackathon

---

## things to do PROACTIVELY (without being asked)

- re-read `README.md` at the start of every task — the user adds ideas constantly
- after every chunk of code, run `code-reviewer` subagent
- before claiming work is done, run the verification-before-completion skill
- if a build error blocks progress for >5 min, dispatch `build-error-resolver`
- if you're about to create a 3+ step plan, run `superpowers:writing-plans` instead
- if you're about to write something that already exists, dispatch `Explore` to find it
- update `docs/PLAN.md` as tasks complete — strikethrough done items, move slipped items to the bottom. for hackathon-scope work the entire MVP shipped, see PLAN.md for the snapshot.

---

## verification before completion (MANDATORY)

before saying "done" on any task, run and paste the output:

```bash
cd apps/backend && uv run ruff check . && uv run pytest -x

cd apps/desktop && pnpm exec tsc --noEmit

cd apps/desktop/src-tauri && cargo fmt --check && cargo clippy -- -D warnings && cargo test

cd apps/desktop && pnpm exec playwright test --reporter=line
```

note: biome is NOT installed in this repo despite earlier docs claiming otherwise — tsc is the only ts gate. pyright is unconfigured at the monorepo root and shows phantom errors for backend deps; ignore those, ruff + pytest are the real gates.

if any of these fail, the task is not done. fix and re-run.

---

## the user's voice (also in `AGENTS.md`)

casual lowercase. "sorta", "ykwim", "shit like that", "man thanks". use it for prose, docs, commit messages, chat updates. precise stuff (code, commands, schemas) stays precise.
