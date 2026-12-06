# Ahamease Prompt Library

A searchable library of 163 prompts for learning, AI video production, research, engineering, prompt design and decisions. Every prompt has two versions:

- **Original**: exactly as written or recovered.
- **Elevated**: the same prompt with a clear role and mission, fill-in inputs, operating priorities, guardrails, an output contract, success criteria, missing-information behaviour and a quality gate, built with Prompt-Sage Fusion OS 2026.9.

The site uses the Ahamease design language from the earlier Ahamease prompt builder (the animated orb, the pastel field that follows the pointer, the dot grid and glass surfaces).

## Ahamease Brain

The Brain writes prompts, system prompts and agent skills the way an expert prompt engineer would, in five stages:

1. **Understand:** first the model works out what you actually want to accomplish: the real goal behind the wording, the deliverable, who will use it, the target model or tool, the domain, explicit and implied constraints, and any ambiguities. Every later stage reads this.
1. **Depth:** the Understand stage lists the context the executing AI will need, and the planner picks a depth (light, standard, deep or very deep, from about 150 words to many pages) with a reason. The drafter must write that context out in full: the master prompt's brevity rules apply to filler, never to context. If the result still comes out far below the chosen depth, the Brain runs one more pass to add the missing context.
1. **Nothing is lost on a model switch:** if a model stops partway through a step (quota, overload), the next model receives the text written so far and continues it instead of starting over. If every model fails, the answer shows what was kept (understanding, vision, research, plan, partial draft) and **Continue** picks up from there with whichever model you choose.
1. **Add instructions mid-run:** while the Brain works you can type into the chat box. The note joins the request from the next step on; if the prompt was already being written, the Brain runs one more pass to apply it.
1. **Envision:** next the model thinks about the task and writes the pinnacle outcome: a north star, what the best result does for its audience, the qualities that make it exceptional, what mediocre looks like, and checkable signs of success. Every later stage aims at this.
2. **Research (web):** with Gemini (Google Search grounding), Claude (web search tool) or OpenRouter (web search tool), the model searches independently for current, model-specific techniques, including ones not in the library. Reused while you answer the Brain's questions. Off switch in Settings.
3. **Plan:** reads the vision and research, then chooses expert skills, library techniques (by each technique's use-when / avoid-when notes), techniques found in research, reference prompts with the pattern to borrow, structure level, and whether to ask clarifying questions.
4. **Draft:** your master brain prompt plus the vision, the research, the research techniques, the library techniques, the skills and the references. No length limit: if a model stops at its output limit, the Brain asks it to continue and stitches the parts together.
5. **Critique and refine (Deep quality):** checks the draft against the vision, every selected technique and every skill's quality bar, fixes gaps and removes anti-patterns.

### Technique library (`data/techniques.json`)

516 techniques in 22 categories (reasoning, specification, examples, image, video, audio, content, storytelling, creativity, engineering, agents, research, data, teaching, strategy, evaluation, verification, workflow, production, perspective, model adapters, and anti-patterns to remove), each with what it is, when to use it, when to avoid it (including on reasoning models), how to apply it and the evidence behind it. Browsable in the library under **Prompt techniques**. The planner sees every general technique plus every technique for the task's domains (up to 320 per request) and picks up to 30 for the drafter. Edit `tools/techniques_src.py` or a pack in `tools/techniques/`, then run `python3 -I tools/build_techniques.py data/techniques.json`.

### Save prompts to GitHub

Settings, Save prompts to GitHub: enter a repo (owner/name), branch, folder and a fine-grained token with Contents: Read and write on that repo only. Every prompt saved to "My generated" is committed as a Markdown file with frontmatter, deletions are mirrored, and Sync now (also run on page load) pulls prompts saved on other devices and pushes local ones. The token stays in that browser. Use a private repo, not this site's public repo.

### Expert skills (`data/skills/`)

Core prompt architecture (always used), image generation and editing, AI video and motion, performance advertising creative, campaign strategy and production, video scriptwriting (incl. Hinglish), copywriting and brand voice, creative writing, software engineering and coding agents, research and fact-checking, teaching and tutoring, decisions and forecasting, data analysis and dashboards, system prompts for assistants and agents, and skill authoring. They are browsable in the library under **Brain skills**. To add or edit a skill, change the Markdown file and run `python3 -I tools/skills_index.py data/skills`.

### Output and quality

- **Prompt / Skill toggle:** Skill produces a complete SKILL.md you can give to an AI agent (Claude Skills, Custom GPT, Gemini Gem).
- **Quality (Settings):** Deep uses three model calls (plan, draft, review); Fast uses two (plan, draft).
- Modes: Build with AI (may ask up to 3 questions first) and Direct Prompt (builds straight away).
- Composer: attach text files, Fix & Complete, voice input, suggestions; save results to "My generated"; Adapt with Brain from any library prompt.

### AI provider and key

Open **Settings** (top right of the page, or the gear in the Brain). Pick any provider, paste a key, the models available on that key load automatically into the Model list (or choose Other to type any model name), then **Test connection** and **Save**.

Supported: Google Gemini, Anthropic Claude, OpenAI, OpenRouter (hundreds of models with one key), Groq, DeepSeek, Mistral, xAI Grok, Together AI, and any custom OpenAI-compatible endpoint (Ollama, LM Studio, vLLM, Azure and others).

- Gemini, Claude, OpenRouter and custom endpoints are called directly from the browser.
- OpenAI, Groq, DeepSeek, Mistral, xAI and Together block browser calls, so `api/brain.js` relays those requests, forwarding the key for that request only without storing it.
- Keys are saved per provider in the visitor's browser.

**Server keys (optional, lets visitors generate without a key):** in Vercel, open the project, go to Settings, Environment Variables, and add any of `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY`, `MISTRAL_API_KEY`, `XAI_API_KEY`, `TOGETHER_API_KEY`. Optional default models: `GEMINI_MODEL`, `OPENAI_MODEL` and so on. `BRAIN_RATE_LIMIT` sets requests per 10 minutes per visitor (default 12). Redeploy after adding.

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

## Keys, saved chats and testing

- **Backup keys:** Settings takes up to 3 backup keys per provider. When a key is rejected or runs out of quota, the Brain tries the next key on the same model before it switches models, and says so in the answer. Keys from the same project usually share one quota. "Forget my keys when I close this tab" keeps keys in session storage only.
- **Saved chats:** the conversation, history and any unfinished run are saved in this browser, so a refresh or closed tab loses nothing. Closing the chat window no longer stops a run; the send button becomes Stop while the Brain works (the work so far is kept, and Continue picks it up). New chat clears the saved chat.
- **Cost per run:** the planner sees the 140 most relevant techniques and the 30 closest library prompts; the drafter sees the last 3 turns and only the newest deliverable in full. Fast mode merges Understand and Envision into one call.
- **Security:** a Content-Security-Policy and related headers are set in `vercel.json`. The server relay only answers requests from this site's own pages.
- **Evals:** `tools/evals/golden.json` holds 15 representative tasks; `tools/evals/run_evals.py` runs them through the live site with a real key (`GEMINI_KEY=... python3 tools/evals/run_evals.py --url https://prompter-pro-ahamease.vercel.app`) and grades each prompt with deterministic checks. Results land in `tools/evals/results/`.
