"""Split build/prompts.json into a small catalog + per-prompt files + full-text search file."""
import json, os, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missions import MISSIONS
from modules import M, GENERIC
src, out = sys.argv[1], sys.argv[2]
data = json.load(open(src, encoding="utf-8"))
os.makedirs(os.path.join(out, "p"), exist_ok=True)
catalog, search = [], {}
for p in data:
    meta = {k: p[k] for k in ("id","title","category","desc","status","source","version","kind","family","role","state","tags","origin","inputs","changes","score")}
    meta["mission"] = MISSIONS[p["id"]]
    meta["words"] = len(p["body"].split())
    meta["ewords"] = len(p["elevated"].split())
    catalog.append(meta)
    json.dump({"body": p["body"], "elevated": p["elevated"]}, open(os.path.join(out, "p", p["id"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    search[p["id"]] = re.sub(r"\s+", " ", p["body"]).lower()
json.dump(catalog, open(os.path.join(out, "catalog.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump(search, open(os.path.join(out, "search.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("catalog", os.path.getsize(os.path.join(out, "catalog.json")), "search", os.path.getsize(os.path.join(out, "search.json")))

mods = {k: v for k, v in M.items() if v}
mods["_generic"] = GENERIC
json.dump(mods, open(os.path.join(out, "modules.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("modules", len(mods))
