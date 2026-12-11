import json
W = json.load(open("vo/vo.words.json", encoding="utf8"))
print(" ".join(f"{w['w']}@{w['s']:.2f}" for w in W))
