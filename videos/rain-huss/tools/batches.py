# prints snapshot times (shot midpoints) in batches of 7, computed from the S(...) starts in assets/ep.js
import json, re, unicodedata
W = json.load(open("vo/vo.words.json", encoding="utf8")); DUR = json.load(open("tools/timing.json"))["DUR"]
def norm(s):
    s = unicodedata.normalize("NFD", s); s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9']", "", s.replace("’", "'").lower())
def cue(word, n=1):
    k = 0
    for w in W:
        if norm(w["w"]) == word:
            k += 1
            if k == n: return w["s"] + 0.15
    raise SystemExit(f"cue {word} {n} missing")
src = open("assets/ep.js", encoding="utf8").read()
starts = []
for line in src.split("\n"):
    m = re.match(r'for \(const \[k, n\] of (\[\[.*?\]\])\) S\(c\("(\w+)", n\) - ([\d.]+)', line)
    if m:
        for k, n in json.loads(m.group(1)): starts.append(cue(m.group(2), n) - float(m.group(3)))
        continue
    m = re.match(r'S\((?:c\("([^"]+)"(?:, (\d+))?\) - ([\d.]+)|([\d.]+)),', line)
    if m: starts.append(float(m.group(4)) if m.group(4) else cue(m.group(1), int(m.group(2) or 1)) - float(m.group(3)))
starts.append(DUR)
mids = [round((a + b) / 2, 2) for a, b in zip(starts, starts[1:])]
import sys
if "-n" in sys.argv: print(len(mids), "shots")
for i in range(0, len(mids), 7): print(",".join(map(str, mids[i:i + 7])))
