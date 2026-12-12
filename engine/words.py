"""Word timings of the voice-over, spelled exactly like the script.
usage: python words.py voice.wav script.txt words.json <lang> ["Name1, Name2"]
faster-whisper (local) gives timings; difflib aligns them onto the script tokens."""
import json, os, re, subprocess, sys, difflib, unicodedata
import numpy as np
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
from faster_whisper import WhisperModel
FF = os.environ.get("FFMPEG", "ffmpeg")
wav, script, out, lang = sys.argv[1:5]
names = sys.argv[5] if len(sys.argv) > 5 else None
m = WhisperModel("small.en" if lang == "en" else "small", device="cpu", compute_type="int8", cpu_threads=4)
raw = subprocess.run([FF, "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],  capture_output=True).stdout
audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
segs, _ = m.transcribe(audio, language=lang, word_timestamps=True, beam_size=5, initial_prompt=names)
W = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", s.lower()).encode("ascii",  "ignore").decode())
toks = open(script, encoding="utf-8-sig").read().split()
a = [norm(t) for t in toks]; b = [norm(w[0]) for w in W]
sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
times = [None] * len(toks)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1): times[i1 + k] = (W[j1 + k][1], W[j1 + k][2])
    elif j2 > j1:
        s, e = W[j1][1], W[j2 - 1][2]; n = i2 - i1
        for k in range(n): times[i1 + k] = (s + (e - s) * k / n, s + (e - s) * (k + 1) / n)
for i in range(len(toks)):
    if times[i] is None:
        p = next((times[j][1] for j in range(i - 1, -1, -1) if times[j]), 0.0)
        q = next((times[j][0] for j in range(i + 1, len(toks)) if times[j]), p + 0.3)
        times[i] = (p, max(p + 0.05, q))
words = [{"w": t, "s": round(s, 3), "e": round(e, 3)} for t, (s, e) in zip(toks, times)]
json.dump(words, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(words), "words; last end", words[-1]["e"])
