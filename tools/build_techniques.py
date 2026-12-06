"""Merge tools/techniques_src.py (core) with tools/techniques/p*.py packs into data/techniques.json."""
import importlib, json, os, sys, re, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import techniques_src as core
items = list(core.T)
pkg = os.path.join(os.path.dirname(os.path.abspath(__file__)), "techniques")
for f in sorted(os.listdir(pkg)):
    if re.match(r"p\d+_.*\.py$", f):
        items += importlib.import_module("techniques." + f[:-3]).T
ids = collections.Counter(t["id"] for t in items)
dups = [k for k, v in ids.items() if v > 1]
names = collections.Counter(t["name"].lower() for t in items)
dupn = [k for k, v in names.items() if v > 1]
assert not dups, f"duplicate ids: {dups}"
for t in items:
    for k in ("id","name","cat","what","use","avoid","how","ev","dom"): assert t.get(k), (t.get("id"), k)
out = sys.argv[1] if len(sys.argv) > 1 else "data/techniques.json"
json.dump(items, open(out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
cats = collections.Counter(t["cat"] for t in items)
doms = collections.Counter(d for t in items for d in t["dom"])
print(len(items), "techniques |", os.path.getsize(out), "bytes")
print("by category:", dict(cats.most_common()))
print("by domain:", dict(doms.most_common()))
print("duplicate names:", dupn or "none")
