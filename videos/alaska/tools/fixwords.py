"""Manual fixes after align.py (verified with Whisper medium on the segments)."""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(R, "assets/audio/vo.words.json"); W = json.load(open(p))
FIX = {87: [27.24, 27.5], 88: [27.6, 28.2], 89: [28.4, 28.6], 90: [28.62, 28.8], 118: [38.9, 39.4]}
for i, v in FIX.items(): W[i] = v
json.dump(W, open(p, "w")); print("fixed", list(FIX))
