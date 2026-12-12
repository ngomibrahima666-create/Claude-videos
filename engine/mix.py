"""Sound design + final mix (SOFT sound effects).
usage: python mix.py episode_dir [--replan]
  writes sfx_plan.json (auto, editable: move 'at', add 'mute': true or 'gain_db') and the final mp4."""
import os, sys, json, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import overlays as OV
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = os.environ.get("FFMPEG", "ffmpeg")
SFX = os.path.join(ROOT, "assets", "sfx")
FPS = 60
# name: (file, 'moment' inside the file in s, gain dB, low-pass Hz)
LIB = {
    "whoosh_a": ("whoosh_fast.wav", 0.73, -19, 7000),
    "whoosh_b": ("whoosh_cine.wav", 1.08, -19, 7000),
    "flash":    ("whoosh_cine.wav", 1.08, -16, 6000),
    "pop":      ("pop_dry.wav", 0.13, -22, 6000),
    "click":    ("mouse_click.wav", 0.14, -15, 9000),
    "bell":     ("bell_notification.wav", 0.10, -16, 8000),
}
ep = sys.argv[1]
E = json.load(open(os.path.join(ep, "episode.json"), encoding="utf-8-sig"))
P = lambda p: p if os.path.isabs(p) else os.path.join(ep, p)
plan_path = os.path.join(ep, "sfx_plan.json")
t = 0.0; last = None; cuts = []
for it in E["edl"]:
    if "freeze" in it:
        t += round(it["freeze"] * FPS) / FPS; continue
    a, b, sp = it["from"], it["to"], it.get("speed", 1.0)
    if last is not None and abs(a - last) > 0.05: cuts.append(round(t, 3))
    n = int(round((b - a) / sp * FPS)); t += n / FPS; last = a + (n - 1) * sp / FPS
total = t
if "--replan" in sys.argv or not os.path.exists(plan_path):
    plan = [{"what": "cut", "sfx": "whoosh_a" if k % 2 == 0 else "whoosh_b", "at": c} for k, c in enumerate(cuts)]
    for f in E.get("fx", []):
        if f["type"] == "tag":
            plan.append({"what": "tag " + f["name"], "sfx": "pop", "at": round(f["from"] + 0.05, 3)})
        elif f["type"] == "flash":
            plan.append({"what": "flash", "sfx": "flash", "at": round(f["at"] + f.get("dur", 1.0) * 0.42, 3)})
        elif f["type"] == "subscribe":
            plan.append({"what": "click Subscribe", "sfx": "click", "at": round(f["at"] + OV.SUB_CLICK, 3)})
            plan.append({"what": "click bell", "sfx": "click", "at": round(f["at"] + OV.BELL_CLICK, 3)})
            plan.append({"what": "bell", "sfx": "bell", "at": round(f["at"] + OV.BELL_CLICK + 0.04, 3)})
    plan.sort(key=lambda x: x["at"])
    json.dump(plan, open(plan_path, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
plan = json.load(open(plan_path, encoding="utf-8"))
ins = ["-i", os.path.join(ep, "render_video.mp4"), "-i", P(E["voice"])]
fc = ["[1:a]aresample=48000,apad[vo]"]; mix = ["[vo]"]; idx = 2
if E.get("music"):  # only if the user explicitly asked for music
    ins += ["-stream_loop", "-1", "-i", P(E["music"])]
    fc.append(f"[{idx}:a]aresample=48000,volume={E.get('music_gain', 0.13)},afade=t=out:st={total -  1.6:.2f}:d=1.5[mu]")
    mix.append("[mu]"); idx += 1
for k, ev in enumerate(plan):
    if ev.get("mute"): continue
    file, moment, gain, lp = LIB[ev["sfx"]]
    start = ev["at"] - moment
    trim = max(0.0, -start); delay = max(0.0, start)
    ins += ["-i", os.path.join(SFX, file)]
    fc.append(f"[{idx}:a]aresample=48000,atrim=start={trim:.3f},asetpts=PTS-STARTPTS,lowpass=f={lp},"
              f"afade=t=in:d=0.02,volume={ev.get('gain_db', gain)}dB,adelay={int(delay * 1000)}:all=1[s{k}]")
    mix.append(f"[s{k}]"); idx += 1
fc.append("".join(mix) + f"amix=inputs={len(mix)}:duration=first:dropout_transition=0:normalize=0,"
          f"atrim=duration={total:.3f},alimiter=limit=0.89[a]")
out = os.path.join(ep, E.get("final_name", "final.mp4"))
subprocess.run([FF, "-v", "error", "-y"] + ins + ["-filter_complex", ";".join(fc), "-map", "0:v", "-map", "[a]",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", f"{total:.3f}", out], check=True)
print("mixed", out, f"{total:.2f}s,", len(plan), "sfx")
