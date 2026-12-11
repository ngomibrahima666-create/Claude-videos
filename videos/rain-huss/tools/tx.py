# tools/tx.py â€” word-level transcription (faster-whisper) -> <audio>.words.json
# usage: python tools/tx.py <lang: en|fr|es|pt|de|...> vo/vo.wav
import json, sys, subprocess, numpy as np, os
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
from faster_whisper import WhisperModel
lang, path = sys.argv[1], sys.argv[2]
m = WhisperModel(os.environ.get("WMODEL", "base"), device="cpu", compute_type="int8", cpu_threads=2)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
a = np.frombuffer(raw, dtype="float32")
segs, _ = m.transcribe(a, language=lang, word_timestamps=True)
W = [{"w": w.word.strip(), "s": round(w.start, 2), "e": round(w.end, 2)} for s in segs for w in s.words]
out = path.rsplit(".", 1)[0] + ".words.json"
json.dump(W, open(out, "w", encoding="utf8"), ensure_ascii=False)
dur = W[-1]["e"] - W[0]["s"] if W else 1
print(f"{len(W)} words, {len(W) / dur * 60:.0f} wpm -> {out}")
print(" ".join(x["w"] for x in W))
