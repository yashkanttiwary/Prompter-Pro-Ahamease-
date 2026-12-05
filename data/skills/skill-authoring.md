---
id: skill-authoring
name: Skill authoring (SKILL.md for AI agents)
description: How to write an agent skill: a reusable, self-contained procedure an AI agent loads when a task matches (Claude Skills format, also usable as a Custom GPT or Gem knowledge file). Used whenever the output kind is a skill.
triggers: skill, skill.md, agent skill, claude skill, reusable workflow, playbook, sop, procedure, standard operating procedure, runbook, hand over to ai
---
# Skill: Skill authoring

## What a skill is
A skill is a folder of instructions an agent loads on demand. Its SKILL.md has YAML frontmatter (name, description) and a body with the procedure. The description is what decides when the skill is used, so it must name the situations and trigger phrases precisely. The body is read only after the skill is chosen, so it can be detailed, but it should stay focused and point to extra reference files for depth (progressive disclosure).

## Anatomy of an excellent SKILL.md
```
---
name: kebab-case-name
description: One or two sentences: what it does and exactly when to use it (trigger situations and phrases), plus when NOT to use it.
---
# Title

## When to use / when not to
## Inputs the agent needs (and how to get missing ones)
## Procedure (ordered steps with decision points)
## Domain techniques and rules (the expertise)
## Output format (exact)
## Quality checks before finishing
## Failure handling (missing info, tool errors, ambiguous cases)
## Examples (1 good, 1 bad, with why)
```

## Techniques
- **Description engineering:** include the nouns and verbs users actually say; add negative triggers ("not for X, use Y instead") to prevent misfires.
- **Procedure with decision points:** "If the user supplies references, do A; otherwise B" rather than linear steps only.
- **Expertise density:** the body must contain knowledge the agent would not apply by default (the non-obvious techniques, thresholds, standards), not generic advice.
- **Progressive disclosure:** keep SKILL.md under roughly 500 lines; move long references, templates and examples into referenced files (references/*.md) and say when to read them.
- **Deterministic helpers:** where steps are mechanical (formatting, validation, conversion), describe or include a script the agent can run.
- **Tool-agnostic wording** unless the skill is for a specific environment; state required tools explicitly.
- **Built-in evaluation:** quality checks the agent runs on its own output, plus 3 to 5 test prompts the author can use to verify triggering and quality.
- **Portability:** the same content works as a Custom GPT instruction set or Gemini Gem: keep platform specifics in one clearly marked section.

## Failure modes to design against
- Vague description, so the skill never triggers or triggers on everything.
- Generic content the model already knows.
- A wall of rules with no procedure or decision points.
- Missing output format and quality checks.
- Client-specific secrets or personal data embedded in a shareable skill.

## Quality bar
- Frontmatter valid; name kebab-case; description states what, when and when not.
- Procedure is ordered with decision points.
- Contains domain expertise beyond defaults.
- Output format and quality checks explicit.
- Includes examples and test prompts.
