"""BallMasterIQ-style renderer.  usage: python render.py episode_dir [--preview 6.5,12.0 ...] [--draft] [--nointerp] Output: episode_dir/render_video.mp4 (1080x1920, 60 fps, no audio) [+ render.mp4 intermediate with voice]."""
import os, sys, json, math, subprocess, time
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tag as TAG
import overlays as OV
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")
OW, OH, FPS = 1080, 1920, 60
ep = sys.argv[1]
E = json.load(open(os.path.join(ep, "episode.json"), encoding="utf-8-sig"))
P = lambda p: p if os.path.isabs(p) else os.path.join(ep, p)
draft = "--draft" in sys.argv
previews = []
if "--preview" in sys.argv:
    previews = [float(x) for x in sys.argv[sys.argv.index("--preview") + 1].split(",")]
# ---------------- timeline
frames = []; group = -1; last = None
for it in E["edl"]:
    if "freeze" in it:
        frames += [(last, group, True)] * int(round(it["freeze"] * FPS)); continue
    a, b, sp = it["from"], it["to"], it.get("speed", 1.0)
    if last is None or abs(a - last) > 0.05: group += 1
    n = int(round((b - a) / sp * FPS))
    for k in range(n): frames.append((a + k * sp / FPS, group, False))
    last = a + (n - 1) * sp / FPS
N = len(frames)
T_out = np.arange(N) / FPS
src_t = np.array([f[0] for f in frames]); grp = np.array([f[1] for f in frames])
print(f"timeline: {N} frames = {N / FPS:.2f} s, {grp.max() + 1} shots")
# ---------------- tracks
TR = {k: np.array(v, dtype=float) for k, v in json.load(open(P(E.get("tracks", "tracks.json")))).items()}
def track(pid, t):
    a = TR.get(pid)
    if a is None or t < a[0, 0] - 0.05 or t > a[-1, 0] + 0.05: return None
    return [float(np.interp(t, a[:, 0], a[:, c])) for c in (1, 2, 3)]  # head_x, head_top, height (src px)
# ---------------- camera
cams = sorted(E["camera"], key=lambda k: k["t"])
def cam_target(k, i):
    if "follow" in k:
        r = track(k["follow"], src_t[i])
        if r:
            x, y, h = r
            return x + k.get("dx", 0), y + h * k.get("body", 0.55) + k.get("dy", 0)
        return None
    return k["x"], k["y"]
cx = np.zeros(N); cy = np.zeros(N); cw = np.zeros(N); cb = np.zeros(N)
prev = (960, 540)
for i in range(N):
    t = T_out[i]
    j = max([q for q, k in enumerate(cams) if k["t"] <= t] or [0])
    k0 = cams[j]; k1 = cams[min(j + 1, len(cams) - 1)]
    u = 0 if k1 is k0 else min(1, max(0, (t - k0["t"]) / max(1e-6, k1["t"] - k0["t"])))
    if k1.get("cut"): u = 0
    u = u * u * (3 - 2 * u)
    p0 = cam_target(k0, i) or prev; p1 = cam_target(k1, i) or p0
    cx[i] = p0[0] + (p1[0] - p0[0]) * u; cy[i] = p0[1] + (p1[1] - p0[1]) * u
    def kw(k):
        if "ph" in k:
            rr = track(k.get("follow") or E.get("hero"), src_t[i])
            if rr: return rr[2] * OW / k["ph"]
        return k.get("w", 640)
    cw[i] = kw(k0) + (kw(k1) - kw(k0)) * u
    cb[i] = k0.get("band", 1500) + (k1.get("band", 1500) - k0.get("band", 1500)) * u
    prev = (cx[i], cy[i])
def smooth(x, sigma_s):
    out = x.copy(); s = sigma_s * FPS; r = int(3 * s)
    ker = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); ker /= ker.sum()
    for g in np.unique(grp):  # never blend across a hard cut
        idx = np.where(grp == g)[0]
        out[idx] = np.convolve(np.pad(x[idx], r, mode="edge"), ker, "valid")
    return out
cx, cy = smooth(cx, E.get("cam_smooth", 0.35)), smooth(cy, E.get("cam_smooth", 0.35))
cw, cb = smooth(cw, 0.25), smooth(cb, 0.25)
# ---------------- source readers
class Reader:
    def __init__(self, path, start=0.0, fps=None):
        self.cap = cv2.VideoCapture(path); self.start = start
        self.fps = fps or self.cap.get(cv2.CAP_PROP_FPS); self.n = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT))
        self.pos = -10; self.cur = None
    def get(self, t):
        i = max(0, min(self.n - 1, int(round((t - self.start) * self.fps))))
        if i == self.pos: return self.cur
        if not (self.pos < i <= self.pos + 8):
            self.cap.set(cv2.CAP_PROP_POS_FRAMES, i); self.pos = i - 1
        while self.pos < i:
            ok, f = self.cap.read(); self.pos += 1
            if ok: self.cur = f
        return self.cur
    def covers(self, t):
        return self.start - 1e-6 <= t <= self.start + (self.n - 1) / self.fps + 1e-6
SRC = Reader(P(E["source"]))
_iv = E.get("interp") or []
if isinstance(_iv, dict): _iv = [_iv]
INTS = [Reader(P(x["file"]), x["start"], x.get("fps", 120)) for x in _iv
        if os.path.exists(P(x["file"])) and "--nointerp" not in sys.argv]
MASKS = E.get("mask_rects", [])
def src_frame(t):
    F = next((R.get(t) for R in INTS if R.covers(t)), None)
    if F is None: F = SRC.get(t)
    if MASKS:
        F = F.copy()
        for x0, y0, x1, y1 in MASKS:  # erase stream / broadcaster logos
            m = np.zeros(F.shape[:2], np.uint8); m[y0:y1, x0:x1] = 255
            a, b = max(0, y0 - 20), min(F.shape[0], y1 + 20); c_, d = max(0, x0 - 20), min(F.shape[1], x1 + 20)
            F[a:b, c_:d] = cv2.inpaint(F[a:b, c_:d], m[a:b, c_:d], 5, cv2.INPAINT_TELEA)
    return F
# ---------------- fx helpers
FX = E.get("fx", [])
def env(t, a, b, fin=0.38, fout=0.3):
    if t < a or t > b: return 0.0
    return max(0.0, min(1.0, (t - a) / fin if fin else 1, (b - t) / fout if fout else 1))
def paste(dst, im, x, y, alpha=1.0):
    if alpha <= 0.001: return
    a = np.asarray(im, dtype=np.float32)
    x, y = int(round(x)), int(round(y))
    h, w = a.shape[:2]
    x0, y0, x1, y1 = max(0, x), max(0, y), min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x0 >= x1 or y0 >= y1: return
    a = a[y0 - y:y1 - y, x0 - x:x1 - x]
    al = a[..., 3:4] / 255.0 * alpha
    reg = dst[y0:y1, x0:x1].astype(np.float32)
    dst[y0:y1, x0:x1] = (reg * (1 - al) + a[..., [2, 1, 0]] * al).astype(np.uint8)
# captions: groups of 2-4 words (<= 22 chars), break after punctuation
words = E.get("words") or (json.load(open(P(E["words_file"]), encoding="utf-8-sig")) if E.get("words_file") else [])
groups = []; cur = []
for w in words:
    txt = " ".join(x["w"] for x in cur + [w])
    if cur and (len(cur) >= 4 or len(txt) > 22 or cur[-1]["w"][-1:] in ".,!?"):
        groups.append(cur); cur = []
    cur.append(w)
if cur: groups.append(cur)
CAP = []
for gi, g in enumerate(groups):
    s = g[0]["s"]; e = groups[gi + 1][0]["s"] if gi + 1 < len(groups) else g[-1]["e"] + 0.4
    if e - g[-1]["e"] > 0.6: e = g[-1]["e"] + 0.35
    CAP.append((s, e, " ".join(x["w"] for x in g)))
LUT_C = np.clip((np.arange(256) - 128) * 1.07 + 128 + 2, 0, 255).astype(np.uint8)
yy4, xx4 = np.mgrid[0:OH // 4, 0:OW // 4].astype(np.float32) * 4
def to_out(sx, sy, i):
    s = OW / cw[i]; ch = cb[i] / s
    x0 = cx[i] - cw[i] / 2; y0 = cy[i] - ch / 2
    return (sx - x0) * s, (OH - cb[i]) / 2 + (sy - y0) * s, s
def compose(i):
    t = T_out[i]
    F = src_frame(src_t[i])
    Hs, Ws = F.shape[:2]
    # background: same frame, cover-scaled, very blurred, darkened
    bw = Hs * OW / OH
    bx = min(max(cx[i] - bw / 2, 0), Ws - bw)
    small = cv2.GaussianBlur(cv2.resize(F[:, int(bx):int(bx + bw)], (OW // 8, OH // 8),  interpolation=cv2.INTER_AREA), (0, 0), 3.2)
    out = cv2.resize(small, (OW, OH), interpolation=cv2.INTER_LINEAR).astype(np.float32) * 0.52
    # foreground band
    band = int(round(cb[i]))
    st, sb = E.get("safe_top", 0), E.get("safe_bottom", 0)
    cw[i] = min(cw[i], (Hs - st - sb) * OW / band, Ws)
    s = OW / cw[i]; ch = band / s
    x0 = min(max(cx[i] - cw[i] / 2, 0), Ws - cw[i]); y0 = min(max(cy[i] - ch / 2, st), Hs - sb - ch)
    cx[i], cy[i] = x0 + cw[i] / 2, y0 + ch / 2
    M = np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]])
    fg = cv2.warpAffine(F, M, (OW, band), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    if not draft:
        bl = cv2.GaussianBlur(fg, (0, 0), 1.3); fg = cv2.addWeighted(fg, 1.55, bl, -0.55, 0)
    fg = cv2.LUT(fg, LUT_C)
    hsv = cv2.cvtColor(fg, cv2.COLOR_BGR2HSV); hsv[..., 1] = cv2.multiply(hsv[..., 1], 1.16); fg = cv2.cvtColor(hsv,  cv2.COLOR_HSV2BGR)
    tb = cv2.resize(cv2.GaussianBlur(cv2.resize(fg, (OW // 4, band // 4)), (0, 0), 2.6), (OW, band))
    ramp = np.clip(1 - (np.arange(band) / band) / 0.30, 0, 1) ** 1.3
    ramp = np.maximum(ramp, np.clip((np.arange(band) / band - 0.93) / 0.07, 0, 1) * 0.6)[:, None, None]
    fg = fg * (1 - ramp) + tb * ramp
    top = (OH - band) // 2
    out[top:top + band] = fg
    for f in FX:  # spotlight
        if f["type"] == "spotlight":
            a = env(t, f["from"], f["to"], 0.3, 0.3)
            r = track(f["id"], src_t[i]) if a > 0 else None
            if not r: continue
            ox, oy, sc = to_out(r[0], r[1] + r[2] * 0.55, i)
            k = r[2] * sc / 140
            rx, ry = f.get("rx", 330) * k, f.get("ry", 420) * k
            d = np.sqrt(((xx4 - ox) / rx) ** 2 + ((yy4 - oy) / ry) ** 2)
            m = np.clip((1.35 - d) / 0.75, 0, 1); m = m * m * (3 - 2 * m)
            out *= cv2.resize(1 - a * f.get("dark", 0.66) * (1 - m), (OW, OH))[..., None]
    for f in FX:  # red zone on the pitch
        if f["type"] == "zone":
            a = env(t, f["from"], f["to"], 0.35, 0.35)
            if a <= 0: continue
            ox, oy, sc = to_out(f["x"], f["y"], i)
            d = np.sqrt(((xx4 - ox) / (f["rx"] * sc)) ** 2 + ((yy4 - oy) / (f["ry"] * sc)) ** 2)
            m = cv2.resize(np.clip(1 - d, 0, 1) ** 0.7 * a * 0.55, (OW, OH))[..., None]
            out = out * (1 - m) + (out * np.array([0.25, 0.25, 1.0]) + np.array([10, 10, 120])) * m
    for f in FX:  # warm flash
        if f["type"] == "flash":
            dur = f.get("dur", 1.0)
            a = env(t, f["at"], f["at"] + dur, dur * 0.42, dur * 0.5) * f.get("max", 0.5)
            if a <= 0: continue
            col = np.array([30, 105, 255], np.float32) * (1 - a) + np.array([45, 55, 220], np.float32) * a
            out = out * (1 - a) + (out * col / 255 * 1.35) * a
    out = np.clip(out, 0, 255).astype(np.uint8)
    for f in FX:  # chevrons
        if f["type"] == "chevrons":
            a = env(t, f["from"], f["to"], 0.2, 0.2)
            r = track(f["id"], src_t[i]) if a > 0 else None
            if not r: continue
            ox, oy, sc = to_out(r[0], r[1] + r[2] * f.get("at", 1.05), i)
            k = r[2] * sc / 140
            im = OV.chevrons(f.get("angle", 0), t - f["from"], size=max(10, int(28 * k)))
            ang = math.radians(f.get("angle", 0)); off = f.get("off", 60) * k
            paste(out, im, ox + math.cos(ang) * off - im.width / 2, oy + math.sin(ang) * off - im.height / 2, a)
    for f in FX:  # markers + tags over heads
        if f["type"] in ("marker", "tag"):
            fin, fo = (0.38, 0.3) if f["type"] == "tag" else (0.2, 0.2)
            a = env(t, f["from"], f["to"], fin, fo)
            r = track(f["id"], src_t[i]) if a > 0 else None
            if not r: continue
            ox, oy, sc = to_out(r[0], r[1], i)
            k = round(max(0.35, min(E.get("tag_max", 1.6), r[2] * sc / 140 * f.get("scale", 1.0))), 2)
            if f["type"] == "tag":
                im, (tx, ty) = TAG.make_tag(f["name"], f.get("pos", ""),
                                            os.path.join(ROOT, "assets", "players", f["photo"] + ".png") if  f.get("photo") else None,
                                            os.path.join(ROOT, "assets", "clubs", f["club"] + ".png") if  f.get("club") else None,
                                            f.get("color", "red"), k)
            else:
                im, (tx, ty) = TAG.make_marker(f.get("color", "blue"), k)
            paste(out, im, ox - tx, oy - 8 * k - ty, a)
    for s_, e_, txt in CAP:  # captions
        if s_ <= t < e_:
            im = OV.caption(txt); paste(out, im, OW / 2 - im.width / 2, E.get("caption_y", 1500) - im.height / 2)
    wm = OV.watermark(E.get("handle", "@HANDLE")); paste(out, wm, OW / 2 - wm.width / 2, E.get("watermark_y", 1620) -  wm.height / 2)
    for f in FX:  # subscribe button
        if f["type"] == "subscribe":
            im = OV.subscribe(t - f["at"], f.get("dur", 2.6))
            if im: paste(out, im, OW / 2 - im.width / 2, f.get("y", 1350) - im.height / 2)
    return out
if previews:
    for pt in previews:
        i = min(N - 1, int(round(pt * FPS)))
        cv2.imwrite(os.path.join(ep, f"preview_{pt:05.2f}.png"), compose(i))
        print("preview", pt, "src", round(src_t[i], 3))
    sys.exit()
out_path = os.path.join(ep, "render_video.mp4")
cmd = [FFMPEG, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{OW}x{OH}", "-r", str(FPS), "-i",  "-",
       "-c:v", "libx264", "-preset", "veryfast" if draft else "medium", "-crf", "20" if draft else "17", "-pix_fmt",  "yuv420p", out_path]
pp = subprocess.Popen(cmd, stdin=subprocess.PIPE); t0 = time.time()
for i in range(N):
    pp.stdin.write(compose(i).tobytes())
    if i % 240 == 0: print(f"{i}/{N}  {time.time() - t0:.0f}s", flush=True)
pp.stdin.close(); pp.wait()
print("done", out_path, f"{N / FPS:.2f}s  -> now run mix.py")
