import json, subprocess, sys, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel(__import__("os").environ.get("WMODEL", "small"), device="cpu", compute_type="int8", cpu_threads=2)
for f in sys.argv[1:]:
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
    a = np.frombuffer(pcm, np.float32)
    segs, _ = m.transcribe(a, language="en", word_timestamps=True)
    ws = [[round(w.start, 3), round(w.end, 3), w.word.strip()] for s in segs for w in s.words]
    json.dump(ws, open(f.rsplit(".", 1)[0] + ".words.json", "w", encoding="utf-8"))
    print(f, len(ws)); print(" ".join(w[2] for w in ws))
