# prints the middle time of every shot in assets/ep.js (shot = a line starting with S( or a for-loop of S()
import json, re, unicodedata
W = json.load(open("vo/vo.words.json", encoding="utf8")); OFF = 0.15; DUR = json.load(open("tools/timing.json"))["DUR"]
def norm(s):
    s = unicodedata.normalize("NFD", s); s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9']", "", s.replace("’", "'").lower())
def cue(word, n=1):
    k = 0
    for w in W:
        if norm(w["w"]) == word:
            k += 1
            if k == n: return w["s"] + OFF
src = open("assets/ep.js", encoding="utf8").read()
T = []
for line in src.split("\n"):
    if line.startswith("S(0,"): T.append(0.0); continue
    m = re.match(r'S\(c\("([^"]+)"(?:,\s*(\d+))?\)\s*-\s*([\d.]+)', line)
    if m: T.append(cue(m.group(1), int(m.group(2) or 1)) - float(m.group(3))); continue
    m = re.match(r'for \(const \[k, n\] of (\[\[.*?\]\])\) S\(c\("([^"]+)", n\)\s*-\s*([\d.]+)', line)
    if m:
        for k, n in json.loads(m.group(1)): T.append(cue(m.group(2), n) - float(m.group(3)))
T.sort(); T.append(DUR)
mids = [round((a + b) / 2, 2) for a, b in zip(T, T[1:])]
print(len(mids), "shots")
for i in range(0, len(mids), 7): print(",".join(str(x) for x in mids[i:i + 7]))
