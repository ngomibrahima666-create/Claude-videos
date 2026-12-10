# tools/build.py — injects the whisper words + duration + title into src/index.tpl -> index.html
# usage: python tools/build.py "EPISODE TITLE"
import json, subprocess, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
title = sys.argv[1] if len(sys.argv) > 1 else "EPISODE"
W = json.load(open(os.path.join(ROOT, "vo/vo.words.json"), encoding="utf8"))
OFF = 0.15  # the voice starts 0.15 s after frame 0 (mix.py uses the same offset)
W = [{"w": w["w"], "s": round(w["s"] + OFF, 3), "e": round(w["e"] + OFF, 3)} for w in W]
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(ROOT, "vo/vo.wav")], capture_output=True, text=True).stdout)
DUR = round(dur + OFF + 0.6, 2)
tpl = open(os.path.join(ROOT, "src/index.tpl"), encoding="utf8").read()
out = tpl.replace("__WORDS__", json.dumps(W, ensure_ascii=False)).replace("__DUR__", str(DUR)).replace("__TITLE__", title)
open(os.path.join(ROOT, "index.html"), "w", encoding="utf8").write(out)
json.dump({"OFF": OFF, "DUR": DUR}, open(os.path.join(ROOT, "tools/timing.json"), "w"))
print("DUR", DUR, "words", len(W))
