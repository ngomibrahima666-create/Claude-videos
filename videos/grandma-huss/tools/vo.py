# tools/vo.py — joins vo/p1.mp3, p2.mp3, p3.mp3 … in order, trims pauses longer than 0.35 s, optional tempo -> vo/vo.wav
# usage: python tools/vo.py 1.00      (tempo factor; 1.00 when the raw voice is already 225-265 words/min)
import glob, re, subprocess, sys
tempo = sys.argv[1] if len(sys.argv) > 1 else "1.00"
parts = sorted(glob.glob("vo/p*.mp3"), key=lambda p: int(re.findall(r"\d+", p)[-1]))
args = []
for p in parts: args += ["-i", p]
ins = "".join(f"[{i}]" for i in range(len(parts)))
flt = f"{ins}concat=n={len(parts)}:v=0:a=1,silenceremove=stop_periods=-1:stop_duration=0.35:stop_threshold=-42dB,atempo={tempo},aresample=44100"
subprocess.run(["ffmpeg", "-v", "error", "-y", *args, "-filter_complex", flt, "vo/vo.wav"], check=True)
d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", "vo/vo.wav"], capture_output=True, text=True).stdout.strip()
print("vo/vo.wav", d, "s from", len(parts), "parts")
