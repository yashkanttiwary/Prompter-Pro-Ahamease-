# Ahamease Prompt Library

A searchable library of 163 prompts for learning, AI video production, research, engineering, prompt design and decisions. Every prompt has two versions:

- **Original**: exactly as written or recovered.
- **Elevated**: the same prompt with a clear role and mission, fill-in inputs, operating priorities, guardrails, an output contract, success criteria, missing-information behaviour and a quality gate, built with Prompt-Sage Fusion OS 2026.9.

The site uses the Ahamease design language from the earlier Ahamease prompt builder (the animated orb, the pastel field that follows the pointer, the dot grid and glass surfaces).

## Ahamease Brain

The Brain generates prompts the way the original Ahamease app did, using your whole library as its harness.

- **Core instruction:** your master brain prompt in `data/master-brain.txt` (editable per browser in Settings).
- **Harness:** for each request it finds the closest library prompts, adds their Elevated text, the category standard and the full library index, then appends a short runtime adapter (no fake tools, output markers, mode).
- **Modes:** Build with AI (adaptive inquiry: asks 1 to 3 questions first) and Direct Prompt (generates straight away).
- **Clean output:** visitors see only the extracted prompt (`BEGIN_FINAL_OUTPUT`); confidence scores, assumptions, decision logs and scans are hidden. The owner can show them for their own browser in Settings.
- **Composer:** attach text files, Fix & Complete, voice input, suggestions, New Chat; save any generated prompt to "My generated" in the library.
- **Adapt with Brain:** from any prompt in the library, tailor it to a new task.

### Gemini key

Two ways, use either or both:

1. **Server key (works for every visitor):** in Vercel, open the project, go to Settings, Environment Variables, and add `GEMINI_API_KEY` (optional: `GEMINI_MODEL`, default `gemini-3.8-flash`; `BRAIN_RATE_LIMIT`, default 12 requests per 10 minutes per visitor). Redeploy. The key stays on the server (`api/brain.js`).
2. **Settings key (per browser):** click the gear in the Brain and paste a key. It is stored in that browser and sent directly to Google.

## Features

- Full-text search across every prompt (press `/` or `Ctrl/⌘ K`)
- Filters by category, family, source and sort order (including "Biggest upgrade")
- Reader with Elevated, Original, What changed and Fill in & copy views
- Fill in & copy: type values for a prompt's placeholders and copy the completed prompt
- Saved prompts (kept in your browser), copy links to any prompt (`/#p=p81`), download as Markdown, export the whole library

## About the scores

Each prompt gets a structure score out of 100: ten elements (role and mission, inputs, context, structured method, guardrails, output contract, success criteria, verification, uncertainty handling, hygiene), each scored 0 to 10 from what is present in the text. It is a heuristic check of structure, not a measured evaluation of model output. Originals average 65; Elevated editions average 98, with a minimum of 92.

## Structure

```
index.html, styles.css, app.js   static site, no build step
brain.js                         Ahamease Brain (chat, harness, extraction)
api/brain.js                     Vercel function: Gemini proxy with server key
data/master-brain.txt            master brain prompt
data/modules.json                category standards used by the Brain
data/catalog.json                metadata, missions, inputs, changes, scores
data/p/<id>.json                 original and Elevated text for each prompt
data/search.json                 full-text search index
source/prompts.json              the original library data
tools/                           the elevation engine (Python 3, no dependencies)
```

## Rebuild the Elevated editions

```bash
python3 -I tools/elevate.py source/prompts.json build/prompts.json
python3 -I tools/split.py build/prompts.json data
```

`tools/modules.py` holds the category modules (priorities, guardrails, output contracts, success criteria, quality gates) and `tools/missions.py` holds the hand-written mission for each prompt. Edit either, then rebuild.

## Deploy

Static site, deployed on Vercel from the `main` branch. No environment variables or API keys are needed.

The previous Ahamease prompt builder (React + Gemini) is preserved in this repository's git history.
