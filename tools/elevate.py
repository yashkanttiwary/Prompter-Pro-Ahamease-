"""Build Elevated editions + heuristic structure scores for every prompt.

Usage: python3 -I elevate.py <prompts.json> <out.json>
The original body is never modified; the elevated edition is a new field.
"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from modules import M, GENERIC, KIND_PRECONDITIONS
from missions import MISSIONS

LONG_WORDS = 1200
STOP = {"DECIDED","ASSUMED","UNVERIFIED","VERIFIED","INFERRED","RID","TBD","P0/P1/P2","NEEDS REVIEW",
        "OBSERVED","DERIVED","ESTIMATED","SPECULATIVE","PASS","FAIL","OK","TODO","LOCKED","NEW","DONE",
        "BLOCKED","WIP","HIGH","LOW","MEDIUM","YES","NO","N/A","SOURCE","CITATION","LINK"}
PH = re.compile(r"\[([A-Za-z][A-Za-z0-9 /_&'’\-.,+]{1,48})\](?!\()")
CURLY = re.compile(r"\{\{\s*([^{}]{1,40}?)\s*\}\}")

def words(t): return len(t.split())

def placeholders(body):
    scope = body if words(body) <= 2500 else body[:3500]
    seen, out = set(), []
    for m in list(PH.finditer(scope)) + list(CURLY.finditer(scope)):
        raw = m.group(1).strip()
        if raw.upper() in STOP or len(raw) < 2: continue
        if raw.lower() in {"x", "s", "es", "sic"}: continue
        token = m.group(0)
        key = raw.lower()
        if key in seen: continue
        seen.add(key); out.append({"token": token, "label": raw.strip()})
    return out[:24]

HYGIENE = [
    (re.compile(r"You are a prompter already deployed.*?No alignment tax\.", re.S),
     "Hold yourself to a high integrity standard: check every output against the quality gate before delivering it, and follow the governing system and safety rules of the platform you run on.",
     "Replaced manipulative filler (\"take a deep breath\", \"you won't be retrained\", \"no alignment tax\") with a plain integrity and self-check instruction."),
]

def role_of(body, lens):
    m = re.match(r"\s*Act as (an? |the )?([^.\n]{3,120})\.", body)
    if m: return f"You are {(m.group(1) or 'a ').strip()} {m.group(2).strip()}.".replace("  "," "), True
    m = re.search(r"^\s*You are ([^.\n]{3,160})\.", body[:600], re.M)
    if m: return f"You are {m.group(1).strip()}.", False
    art = "an" if lens[0] in "aeiou" else "a"
    return f"You are {art} {lens}.", False

def to_steps(text):
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z\[“\"(])", text.strip())
    parts = [p.strip() for p in parts if p.strip()]
    return "\n".join(f"{i}. {p}" for i, p in enumerate(parts, 1)), len(parts)

def demote(text):
    # drop a leading H1 title and push remaining headings one level down
    lines = text.strip().split("\n")
    if lines and lines[0].startswith("# "): lines = lines[1:]
    out = []
    for ln in lines:
        mm = re.match(r"^(#{1,5}) ", ln)
        out.append(("#" + ln) if mm else ln)
    return "\n".join(out).strip()

def preconditions(kind):
    k = kind.lower(); out = []
    for key, txt in KIND_PRECONDITIONS:
        if key in k and txt not in out: out.append(txt)
    return out

# ---------- heuristic structure score (not a model eval) ----------
CHECKS = [
    ("Role & mission", r"(?im)^\s*(you are|act as)\b|^#+\s*(role|mission|identity)\b|\bmission\b|\bpurpose\b"),
    ("Inputs defined", r"(?i)\binputs?\b|\[[A-Za-z][^\]]{1,40}\]|\{\{"),
    ("Context & preconditions", r"(?i)\bcontext\b|\bbackground\b|\bread [^.]{0,40}first\b|\bbefore (you|starting|writing)\b|\bprecondition"),
    ("Structured method", None),
    ("Guardrails", r"(?i)\bdo not\b|\bnever\b|\bavoid\b|\bmust not\b|\bdon['’]t\b"),
    ("Output contract", r"(?i)\boutput\b|\bdeliver(able)?\b|\breturn\b|\bformat\b"),
    ("Success criteria", r"(?i)success|acceptance|done when|criteria|definition of done"),
    ("Verification", r"(?i)verif|quality gate|checklist|self-check|\bcheck\b"),
    ("Uncertainty handling", r"(?i)if (information|anything|something|a required|it is) (is )?missing|\bmissing\b|uncertain|assum|unknown|insufficient"),
    ("Hygiene", None),
]
BAD = [r"(?i)take a deep breath", r"(?i)won['’]t be retrained", r"(?i)no alignment tax", r"(?i)\$\d+ tip", r"(?i)or (you|i) will be (fired|punished)"]

def score(text):
    res = []
    for name, rx in CHECKS:
        if name == "Structured method":
            h = len(re.findall(r"(?m)^#{1,4} ", text)); n = len(re.findall(r"(?m)^\s*(\d+\.|[-*•]) ", text))
            pts = 10 if h >= 3 or (h >= 1 and n >= 4) else 7 if h >= 1 or n >= 4 else 4 if n >= 1 else 2
        elif name == "Hygiene":
            pts = max(0, 10 - 5 * sum(1 for b in BAD if re.search(b, text)))
        else:
            hits = len(re.findall(rx, text))
            pts = 10 if hits >= 2 else 6 if hits == 1 else 0
        res.append({"k": name, "v": pts})
    return sum(r["v"] for r in res), res

def bullets(xs): return "\n".join(f"- {x}" for x in xs)

def elevate(p):
    body = p["body"]; mod = M.get(p["category"]) or GENERIC
    changes = []
    work = body
    for rx, rep, note in HYGIENE:
        if rx.search(work): work = rx.sub(rep, work); changes.append(note)
    inputs = placeholders(body)
    role, from_act = role_of(work, mod["lens"])
    pre = preconditions(p["kind"])
    long = words(body) > LONG_WORDS
    orig_score, _ = score(body)
    mission = MISSIONS[p["id"]]
    own_out = bool(re.search(r"(?i)\bdeliver|^#+ *output|\boutput format|\breturn (a|an|the|only)\b", body))
    out_contract = (f"Deliver exactly what the Method defines. Before sending, measure it against this standard: {mod['output']}"
                    if own_out else mod["output"])

    inp_lines = [f"- `{i['token']}` — supply this before running; if it is missing, ask once or proceed with a clearly labelled assumption." for i in inputs]
    if not inputs:
        inp_lines = ["- The task, material and audience the user gives you in this conversation.",
                     "- If the goal, audience or required format is unclear and it would change the result, ask one focused question first."]

    missing = bullets([
        "Ask at most three questions, and only ones whose answers would change the result.",
        "Otherwise proceed with the most reasonable reading and list your assumptions at the end.",
        "If something cannot be verified, say so plainly instead of guessing.",
        "Before any irreversible, external or costly action, get explicit confirmation.",
    ])
    gate = "\n".join(f"- [ ] {g}" for g in (mod["gate"] + ["No invented facts, sources, results or capabilities."]))

    head = [f"# {p['title']}", "### Elevated edition · Prompt-Sage (PSF-OS 2026.9)", ""]
    if not long:
        method_src = work
        if from_act:
            method_src = re.sub(r"^\s*Act as [^.\n]{3,120}\.\s*", "", method_src, count=1)
        has_struct = bool(re.search(r"(?m)^#{1,4} |^\s*(\d+\.|[-*•]) ", method_src))
        if has_struct:
            method = demote(method_src); changes.append("Kept the original structured instructions as the Method, under a new role, inputs and quality frame.")
        else:
            method, n = to_steps(method_src); changes.append(f"Turned the single-paragraph instruction into {n} ordered steps.")
        parts = head + [
            "## Role", role, "",
            "## Mission", mission, "",
            "## Inputs", "\n".join(inp_lines), "",
        ]
        if pre: parts += ["## Before you start", bullets(pre), ""]
        parts += [
            "## Operating priorities", "\n".join(f"{i}. {x}" for i, x in enumerate(mod["priorities"], 1)), "",
            "## Method", method, "",
            "## Guardrails", bullets(mod["guards"] + GENERIC["guards"][:1]), "",
            "## Output contract", out_contract, "",
            "## Success criteria", bullets(mod["success"]), "",
            "## If information is missing or uncertain", missing, "",
            "## Quality gate — check before you reply", gate,
        ]
    else:
        parts = head + [
            "## Activation layer — read this first",
            f"{role} {mission}", "",
            ("The core system below is the original text, kept intact except for the integrity fix listed in the changes." if changes else "The core system below is the original text, kept intact.") + " This layer adds the inputs, priorities, output contract and quality gate around it. Where the core system is more specific, follow the core system.\n",
            "### Inputs", "\n".join(inp_lines), "",
        ]
        if pre: parts += ["### Before you start", bullets(pre), ""]
        parts += [
            "### Operating priorities", "\n".join(f"{i}. {x}" for i, x in enumerate(mod["priorities"], 1)), "",
            "### Added guardrails", bullets(mod["guards"]), "",
            "### Output contract", out_contract, "",
            "### Success criteria", bullets(mod["success"]), "",
            "### If information is missing or uncertain", missing, "",
            "---", "", "## Core system (original text)", "", work.strip(), "", "---", "",
            "## Closing quality gate — check before every reply", gate,
        ]
        changes.append("Added an activation layer (role, inputs, priorities, output contract, success criteria) and a closing quality gate; the core system text is kept intact.")
    elevated = "\n".join(parts).strip() + "\n"

    added = []
    _, odet = score(body)
    weak = [d["k"] for d in odet if d["v"] < 10]
    if weak: added.append("Strengthened: " + ", ".join(weak) + ".")
    if inputs: added.append(f"Listed {len(inputs)} fill-in input{'s' if len(inputs)!=1 else ''} with missing-input behaviour.")
    if pre: added.append("Added a dependency check so it stops cleanly when required material is missing.")
    changes = added + changes
    es, edet = score(elevated)
    _, odet = score(body)
    return {**p, "elevated": elevated, "inputs": inputs, "changes": changes,
            "score": {"original": orig_score, "elevated": es, "originalDetail": odet, "elevatedDetail": edet}}

if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    data = json.load(open(src, encoding="utf-8"))
    out = [elevate(p) for p in data]
    json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    o = [x["score"]["original"] for x in out]; e = [x["score"]["elevated"] for x in out]
    print("prompts", len(out), "orig avg", sum(o)/len(o), "min", min(o), "| elev avg", sum(e)/len(e), "min", min(e))
    print("below 90:", [(x["id"], x["score"]["elevated"]) for x in out if x["score"]["elevated"] < 90])
    print("bytes", os.path.getsize(dst))
