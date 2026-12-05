"""Build data/skills/index.json from the frontmatter of data/skills/*.md."""
import json, os, re, sys
d = sys.argv[1] if len(sys.argv) > 1 else "data/skills"
out = []
for f in sorted(os.listdir(d)):
    if not f.endswith(".md"): continue
    t = open(os.path.join(d, f), encoding="utf-8").read()
    m = re.match(r"---\n(.*?)\n---\n(.*)", t, re.S)
    meta = dict(re.findall(r"^(\w+):\s*(.*)$", m.group(1), re.M))
    out.append({"id": meta["id"], "name": meta["name"], "description": meta["description"],
                "triggers": [x.strip() for x in meta.get("triggers", "").split(",") if x.strip()],
                "file": f, "words": len(m.group(2).split())})
core = [x for x in out if x["id"] == "core-prompt-architecture"]
out = core + [x for x in out if x["id"] != "core-prompt-architecture"]
json.dump(out, open(os.path.join(d, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "skills;", sum(x["words"] for x in out), "words")
