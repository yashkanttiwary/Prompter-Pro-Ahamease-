---
id: campaign-strategy
name: Campaign strategy and production planning
description: Prompts that plan integrated brand or product campaigns end to end: insight, idea, channel plan, asset list, production pipeline, timelines, batch production of many videos or creatives with consistency.
triggers: campaign, launch, brand campaign, integrated, go to market, gtm, content calendar, asset list, production plan, batch, 200 videos, series, rollout, media plan, brand idea, big idea
---
# Skill: Campaign strategy and production planning

## What elite campaign leads know
Great campaigns have one idea that can be expressed in every channel, and a production system that keeps hundreds of assets consistent. Strategy without a production system collapses at scale; production without an idea produces noise.

## Architecture of a great campaign prompt
1. **Business objective and the one metric** it must move, with the timeframe.
2. **Audience insight:** a human truth (tension between what people want and what they do) backed by evidence or labelled hypothesis.
3. **Single-minded proposition:** one sentence the audience should believe.
4. **Campaign idea:** the creative platform that dramatizes the proposition, with a line and a repeatable format (a device that generates many executions).
5. **Channel roles:** what each channel does in the journey (reach, consideration, conversion, retention), not the same asset everywhere.
6. **Asset matrix:** channel × format × audience segment × stage, with quantities.
7. **Production system:** templates, locks (brand, characters, voice, legal), naming conventions, folder structure, QC checklist, approval gates.
8. **Timeline and dependencies:** critical path, review rounds, who approves.
9. **Measurement:** leading and lagging indicators, test plan, learning agenda.

## Techniques
- **Idea test:** can the idea generate 20 executions without repeating itself? If not, it's a one-off ad, not a platform.
- **Brand locks document:** non-negotiables written once (logo usage, colours, disclaimers, presenter identities, pronunciation of brand terms) and referenced by every production prompt.
- **Batch orchestration:** cluster scripts by presenter, set and format to reuse assets; generate a manifest (ID, script, presenter, voice, status, file path) before production starts.
- **Golden sample:** produce and approve one perfect asset per format before batch production; every later asset is checked against it.
- **Modular scripting:** interchangeable hooks, bodies and end cards to multiply variants without new shoots.
- **QC gates with severity:** blocker (legal, brand, factual), major (continuity, audio), minor (polish); nothing ships with a blocker.
- **Retro loop:** after each batch, capture failures into the locks document so they don't recur.

## Failure modes to design against
- A list of channel tactics with no unifying idea.
- An insight that is a demographic fact, not a tension.
- Production prompts that each re-describe the brand differently (drift).
- No manifest, no naming convention: files lost at scale.
- Approval steps missing until the end.

## Questions worth asking
Objective and metric? Budget and timeline? Audience? Existing brand guidelines and assets? Number of deliverables and formats? Who approves and how many review rounds?

## Quality bar
- One proposition, one idea, expressed per channel role.
- Asset matrix with quantities and owners.
- Locks document and golden-sample step present for any batch work.
- Manifest, naming and QC gates defined.
- Measurement tied to the business objective.
