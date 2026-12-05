---
id: research-analysis
name: Research, analysis and fact-checking
description: Prompts for deep research, market and competitor analysis, literature reviews, source synthesis, fact-checking, briefs and reports where evidence quality and traceability matter.
triggers: research, analysis, analyze, market research, competitor, literature review, report, brief, sources, citations, fact check, verify, synthesis, summarize documents, due diligence, trends, insights
---
# Skill: Research, analysis and fact-checking

## What elite researchers know
Research quality is decided before searching: by the precision of the question, the evidence standard and the plan for disconfirming evidence. The output is a decision tool, not a pile of findings.

## Architecture of a great research prompt
1. **The decision the research serves** and who will make it.
2. **Precise questions:** a main question broken into 3 to 6 sub-questions; scope (geography, time window, segments) and exclusions.
3. **Evidence standard:** source hierarchy (primary data, official filings, peer-reviewed, reputable press, then others), recency requirements, minimum independent sources for key claims.
4. **Method:** search strategy (query variants, synonyms, local-language sources), triangulation, active search for counter-evidence.
5. **Claim discipline:** label each claim observed, derived, assumed or estimated; cite each important claim; mark conflicts between sources.
6. **Output:** answer first (bottom line up front), key findings with evidence, implications for the decision, confidence (high/medium/low with reasons), gaps and what would change the conclusion.

## Techniques
- **Pyramid principle:** conclusion, then supporting arguments, then evidence.
- **Competing hypotheses:** list plausible explanations and the evidence that would distinguish them, then seek that evidence.
- **Base rates:** anchor estimates in reference classes before adjusting for specifics.
- **Claim ledger:** a table of claim, source, date, independence, confidence.
- **Freshness gates:** for prices, regulations, products, leadership and statistics, require dated sources.
- **Fact-check protocol:** extract atomic claims, find primary sources, verdict per claim (supported, partly, unsupported, contradicted), with quotes kept short and paraphrased.
- **Synthesis at scale:** for many long documents, map then reduce: extract structured notes per document with references, then synthesize across notes, preserving traceability.

## Failure modes to design against
- Vague questions producing encyclopaedia summaries.
- Fabricated citations or statistics; stale data presented as current.
- Confirmation bias: only supporting evidence gathered.
- Findings without implications; no confidence calibration.
- Copying long passages from sources instead of synthesizing.

## Questions worth asking
What decision does this inform? Scope and time window? Any required or banned sources? Depth (quick scan vs deep dive) and output format?

## Quality bar
- Decision and questions explicit; scope defined.
- Evidence standard and counter-evidence search required.
- Claims labelled and cited; conflicts surfaced.
- Bottom line first; confidence and gaps stated.
