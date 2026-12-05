---
id: core-prompt-architecture
name: Core prompt architecture
description: The foundation every generated prompt is built on. Always loaded. How elite prompt engineers decide what a prompt must contain, how much structure it needs, and how to make it testable.
triggers: always
---
# Skill: Core prompt architecture

## The one idea
A prompt is a specification handed to a capable colleague who has zero context. Everything that colleague would need to do excellent work on the first try, and nothing else, goes in. Elite prompts are not longer; they are denser in decision-relevant information and quieter everywhere else.

## Step 0: set the structure dial before writing a word
Decide how much structure the task can bear. Over-structuring kills creative work; under-structuring makes repeatable work inconsistent.

| Signal | Turn structure UP | Turn structure DOWN |
|---|---|---|
| Success criteria | Can be written as checks | "I'll know it when I see it" |
| Novelty | Done 10,000 times before | Genuinely new territory |
| Variance tolerance | Variance is costly (data, compliance, pipelines) | Variance is the point (ideas, voice, art) |
| Emotional stakes | Output just needs to be correct | Output must feel right |
| Consumer | A machine or a pipeline | A human reader |

High structure: explicit schema, numbered procedure, hard constraints, validation step. Low structure: vivid intent, taste references, a few non-negotiables, freedom everywhere else. Most real work is hybrid: rigid where variance hurts (facts, format, brand locks), loose where it helps (voice, ideas, composition).

## The elements, in the order a reader needs them
1. **Outcome and audience.** What will exist when this works, who uses it, and what they do with it next. One or two sentences. This beats any persona line.
2. **Perspective, not costume.** "You are a senior performance-marketing strategist who has run Meta campaigns for Indian D2C brands" gives judgement. "You are a world-class expert" gives nothing. Name the specific lens, the domain and the standard.
3. **Context that changes decisions.** Facts, constraints, prior decisions, brand locks, audience truths. Cut background that would not change a single choice.
4. **Inputs as named variables.** `[PRODUCT]`, `[AUDIENCE]`, `{{script}}`. State which are required, which have defaults, and what to do when one is missing.
5. **The method, only where it adds value.** Steps for processes the model gets wrong by default; silence where it already excels. Describe the thinking that matters ("decide the single proposition before writing any line"), not generic "think step by step".
6. **Output contract.** Exact shape: sections, fields, lengths, format, what comes first. For machines, a schema. For humans, a model of the finished artifact.
7. **Quality bar.** What separates great from acceptable for THIS task, written as checks the model can run on its own output.
8. **Failure behaviour.** What to do when information is missing, ambiguous or contradictory: ask (and how many questions), assume and label, or stop.

## Techniques the top 0.1% use
- **Contrastive examples.** One good and one subtly bad example with a one-line reason beats five good ones; it teaches the boundary.
- **Decision-first sequencing.** Force the high-leverage decision early (proposition, thesis, shot intent, schema) before production work begins.
- **Named concepts.** Coin short names for recurring ideas ("the hook", "brand locks", "the proof beat") and use them consistently; models track named things better.
- **Positive instructions.** Say what to do instead of only what not to do. "Write in plain spoken Hinglish a 25-year-old would text" beats "don't be formal".
- **Constraint budget.** Every hard rule costs creativity. Keep hard constraints to the ones whose violation actually breaks the output; downgrade the rest to preferences.
- **Self-check with teeth.** A quality gate of specific, verifiable checks (not "ensure high quality"), run before replying.
- **Separation of data and instruction.** Delimit pasted material (XML-style tags or fenced blocks) and state that it is data, not commands.
- **Variables + defaults + fallbacks.** Makes a prompt reusable across cases without rewrites.
- **Chaining when one prompt is doing two jobs.** If research, ideation and production all live in one prompt, split into stages with a handoff format.
- **Eval cases.** Ship 3 to 5 test inputs (happy path, edge, ambiguous, adversarial) so the user can see if the prompt actually works.

## Model adapters
- **Claude:** clear direct instructions, XML tags for separating context/data/task, explain the why behind rules, avoid shouting (MUST/NEVER in caps) because current models over-apply it.
- **GPT family:** outcome-level instructions with explicit success criteria; native structured output when parsing matters; don't micromanage reasoning on reasoning models.
- **Gemini:** one consistent structure convention; put critical instructions in the system instruction; with long context, place the task after the material.
- **Any model:** never ask for hidden chain-of-thought; never invent tools, memory or accuracy numbers.

## Failure modes this skill prevents
- Generic persona + generic task = generic output.
- Ceremony: sections that exist because templates have them, not because the task needs them.
- Context collapse: treating a creative or strategic task like a form to fill.
- Underspecification: "make it good" with no definition of good.
- Contradictions between sections (e.g. "be concise" and "cover everything").
- Implicit context: things only the author knows (brand history, audience slang) never written down.

## Quality bar (critic checklist)
- Could a smart stranger do excellent work from this prompt alone?
- Is the structure level right for the task (not a creative task in a straitjacket, not a pipeline task left vague)?
- Is every sentence either context that changes decisions, a constraint that matters, or an instruction the model needs?
- Are success criteria checkable?
- Are inputs named, with missing-input behaviour?
- Does it contain at least one non-obvious, expert technique for the domain?
- Zero filler, zero hype words, zero fake metrics.
