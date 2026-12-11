# tools/preview.py — builds preview/index.html for a list of props, one prop per second.
# usage: python tools/preview.py lib.js "Basketball:basketball" "Hoop:hoop" "Court:court:[30,50,true]" ...
import json, sys, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
module = sys.argv[1]
items = []
for a in sys.argv[2:]:
    parts = a.split(":", 3)
    lab, fn = parts[0], parts[1]
    args = json.loads(parts[2]) if len(parts) > 2 and parts[2] else []
    yaw = float(parts[3]) if len(parts) > 3 else 0.6
    items.append([lab, fn, args, yaw])
tpl = open(os.path.join(R, "preview", "index.tpl"), encoding="utf8").read()
out = tpl.replace("__DUR__", str(len(items))).replace("__LIST__", json.dumps(items)).replace("__MODULE__", module)
open(os.path.join(R, "preview", "index.html"), "w", encoding="utf8").write(out)
print("preview:", len(items), "props ->", ", ".join(i[0] for i in items))
print("snapshot times:", ",".join(f"{k + 0.5}" for k in range(len(items))))
