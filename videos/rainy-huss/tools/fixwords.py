# normalises whisper spellings of the hero's name (hus/husse/hush...) -> Huss / huss / hussing
import json, re
W = json.load(open("vo/vo.words.json", encoding="utf8"))
for i, w in enumerate(W):
    raw = w["w"].strip(); m = re.match(r"^([Hh]us+e?)([.,!?]?)$", raw)
    if m:
        prev = W[i - 1]["w"].strip().lower() if i else ""
        w["w"] = "huss" if prev in ("every", "more") else "Huss!"
    elif re.match(r"^hus+h?ing", raw.lower()): w["w"] = "hussing" + raw[-1] if raw[-1] in ".,!" else "hussing"
json.dump(W, open("vo/vo.words.json", "w", encoding="utf8"), ensure_ascii=False)
print(" ".join(x["w"] for x in W))
