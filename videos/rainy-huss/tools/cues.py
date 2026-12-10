# prints the start time of every cue("word", n) used in assets/ep.js, with the same normalisation as index.tpl
import json, re, unicodedata
W = json.load(open("vo/vo.words.json", encoding="utf8"))
def norm(s):
    s = unicodedata.normalize("NFD", s); s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9']", "", s.replace("’", "'").lower())
def cue(word, n=1):
    k = 0
    for w in W:
        if norm(w["w"]) == word:
            k += 1
            if k == n: return w["s"] + 0.15
    return None
src = open("assets/ep.js", encoding="utf8").read()
for m in re.finditer(r'c\("([^"]+)"(?:,\s*(\d+))?\)', src):
    word, n = m.group(1), int(m.group(2) or 1)
    line = src[: m.start()].count("\n") + 1
    print(f"line {line:4d}  cue('{word}',{n}) -> {cue(word, n)}")
