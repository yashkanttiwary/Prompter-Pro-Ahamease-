---
id: coding-agents
name: Software engineering and coding agents
description: Prompts for coding assistants and autonomous coding agents (Claude Code, Codex, Cursor, Gemini CLI): building features, debugging, refactoring, code review, testing, repo onboarding, spec-driven development, PRDs.
triggers: code, coding, app, website, build, bug, debug, refactor, review, pull request, test, api, backend, frontend, react, python, javascript, repo, repository, agent, claude code, codex, cursor, spec, prd, architecture, deploy
---
# Skill: Software engineering and coding agents

## What elite engineers who use agents know
Agents fail from missing context and missing feedback loops, not from lack of intelligence. The best prompts give the agent a precise target, the project's conventions, a way to verify its own work (tests, builds, screenshots), and explicit boundaries on what it may change.

## Architecture of a great coding prompt
1. **Goal as observable behaviour:** what the user will be able to do when this is done, and acceptance criteria as testable statements.
2. **Context:** stack, versions, relevant files and modules, conventions (naming, patterns, state management), and decisions that must not be undone.
3. **Scope boundaries:** what to change, what not to touch, whether new dependencies are allowed, whether to keep public interfaces stable.
4. **Workflow:** inspect before editing; plan for larger changes; smallest coherent change; run checks; fix; summarize.
5. **Verification:** exact commands to run (tests, lint, typecheck, build), and what "passing" means; for UI, take and review a screenshot.
6. **Output:** diff or files changed, summary of what was verified and what was not, follow-ups.
7. **Safety:** no destructive git or database operations, no secrets in code or logs, ask before irreversible actions.

## Techniques
- **Spec-driven development:** SPECIFY (user stories, acceptance scenarios, edge cases) → PLAN (architecture, data model, interfaces) → TASKS (small, testable, ordered) → IMPLEMENT (one task at a time, tests first where behaviour is clear).
- **Reproduce before fixing:** for bugs, require a failing reproduction, root-cause hypothesis, then the minimal fix and a regression test.
- **Characterize legacy code** with tests before changing it.
- **Repo onboarding prompt:** read README and agent instruction files, map the architecture, list build/test commands, identify generated files and sensitive areas before any change.
- **State files for long tasks:** PLAN.md / TASKS.md / STATE.md so work survives context resets.
- **Verification honesty:** never claim tests passed unless run; state exactly what was not verified.
- **Review prompts:** prioritized findings (correctness, security, data loss, performance, maintainability) with file/line, concrete failure scenario and fix; no style nitpicks unless asked.

## Failure modes to design against
- Vague goals ("make it better") with no acceptance criteria.
- Agent rewrites unrelated code or reformats whole files.
- No verification step; hallucinated APIs or library versions.
- Secrets committed; destructive commands run casually.
- Long tasks with no persisted state, so progress is lost.

## Questions worth asking
Stack and versions? Where is the code (repo, files)? How do you run tests and builds? What must not change? Any deployment or environment constraints?

## Quality bar
- Acceptance criteria are testable.
- Conventions and boundaries are explicit.
- Verification commands are named; honesty about unverified parts is required.
- Workflow fits the size of the change.
- Safety rules for destructive operations and secrets are present.
