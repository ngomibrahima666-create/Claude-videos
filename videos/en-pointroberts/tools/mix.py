"""VO + soft GeoGlobeTales-style SFX (Mixkit set in assets/sfx-geo), peak-aligned, ducked under the voice, -14 LUFS."""
import json, subprocess, numpy as np, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.path.join(ROOT, "assets", "sfx-geo")
A = lambda *p: os.path.join(ROOT, "assets", *p)
SR = 44100

def load(f):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, 2).copy()

WJ = json.load(open(A("audio", "vo.words.json"), encoding="utf-8"))
W = [x[0] for x in WJ]
vo = load(A("audio", "vo.wav"))
DUR = WJ[-1][1] + 0.9
N = int(DUR * SR)
voice = np.zeros((N, 2), np.float32); voice[: min(N, len(vo))] = vo[:N]
bus = np.zeros((N, 2), np.float32)

CACHE = {}
def snd(name):
    if name not in CACHE:
        s = load(os.path.join(LIB, name + ".wav")); s /= max(1e-6, np.abs(s).max())
        env = np.convolve(np.abs(s[:, 0]), np.ones(441) / 441, "same")
        CACHE[name] = (s, int(env.argmax()))
    return CACHE[name]

# gain = linear amplitude of the sound's peak relative to full scale (voice peaks ~0.9 before loudnorm)
def sfx(name, t, g, maxlen=None, align="peak"):
    s, pk = snd(name)
    if maxlen: s = s[: int(maxlen * SR)].copy(); f = min(len(s), int(.08 * SR)); s[-f:] *= np.linspace(1, 0, f)[:, None]
    i = int(t * SR) - (pk if align == "peak" else 0)
    if i < 0: s = s[-i:]; i = 0
    j = min(N, i + len(s))
    if i < N: bus[i:j] += s[: j - i] * g

CAM = json.load(open(os.path.join(ROOT, "tools", "camtimes.json")))
w = lambda i: W[i]
# --- camera moves: soft air whooshes (peak ~0.45 s after the move starts)
sfx("air_long", 1.25, .16, 3.2)
for k, t in enumerate(CAM[1:]):
    sfx(["air_quick", "air_fast", "air_woosh"][k % 3], t + .45, .13, 1.6)
# --- icons / badges / people / flags / pills appearing: light pops
pops = [w(10) - .25, w(14) - .2, w(18) - .2, w(20) - .1, w(21), w(27) - .1, w(41) - .2, w(50) - .15, w(53) - .15, w(60) - .1,
        w(93), w(95) - .25, w(103) - .1, w(113), w(117) - .35, w(117) + .1, w(122) - .1, w(125), w(132), w(133), w(137), w(141) - .1,
        w(152), w(161) - .1, w(163) + .25, w(170) - .3, w(180) - .1, w(195) - .1, w(198), w(200) - .3, w(211) - .15, w(213) - .15]
for k, t in enumerate(pops):
    sfx(["pop_bubble", "click_bubble", "pop_dry"][k % 3], t + .08, .22 if k % 3 != 1 else .3)
# --- stamps (X) and checks
for t in [w(28) + .1, w(62), w(165) - .1, w(170) + .05, w(182), w(188)]:
    sfx("negative_tap", t + .2, .2, .9)
for t in [w(24), w(184), w(200) + .05]:
    sfx("check_click", t + .15, .3); sfx("sparkle_touch", t + .2, .12, 1.2)
# --- coloured regions revealed: soft sparkle
for t in [1.6, w(32) - .35, w(37) - .3, w(57) - .2, w(73) + .1, w(84), w(105) - .1, w(136) - .3, w(206) - .5]:
    sfx("sparkle_touch", t + .1, .11, 1.3)
# --- ground labels / dates / key word
for t in [w(49) - .1, w(57), w(72) - .1, w(113) - .1]:
    sfx("pop_long", t + .05, .16)
# --- arcs / lines drawing, vehicles moving, split screen
for t in [w(30) - .1, w(68), w(76) - .1, w(129), w(151) - .1, w(170) - .15, w(174) - .1, w(209) - .3, w(214) - .2]:
    sfx("wind_short", t + .3, .12, 1.2)
for t in [71.05, 73.3]:
    sfx("air_woosh", t + .3, .12, 1.4)
# --- illustrated scenes in / out, gate drop
for t in [w(155) - .2, w(183) - .3]:
    sfx("paper_slide", t + .3, .3, 1.0)
for t in [w(166) - .15, w(192) + .45]:
    sfx("paper_quick", t + .3, .3, .8)
sfx("error_click", w(163) + .25, .18)
# --- characters' surprise, final reveal
sfx("pop_long", w(95) + .05, .2)
sfx("sparkle_sweep", w(222) - .1, .14, 2.4)

# duck the SFX bus under the voice (sidechain-style, 4:1-ish), keep >= 8 dB below voice envelope
env = np.convolve(np.abs(voice[:, 0]), np.ones(2205) / 2205, "same")
duck = 1.0 - 0.45 * np.clip(env / 0.06, 0, 1)
bus *= duck[:, None]
benv = np.convolve(np.abs(bus[:, 0]), np.ones(2205) / 2205, "same")
lim = np.maximum(env, 0.02) * 0.4  # bus envelope never above voice envelope -8 dB (floor in silences)
over = np.where(benv > lim, lim / np.maximum(benv, 1e-9), 1.0)
bus *= np.convolve(over, np.ones(441) / 441, "same")[:, None]

out = np.clip(voice + bus, -1, 1)
tmp = A("audio", "mix_raw.f32")
out.astype(np.float32).tofile(tmp)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", tmp,
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), A("audio", "mix.wav")], check=True)
os.remove(tmp)
print("mix ok", round(DUR, 2), "sfx peak", round(float(np.abs(bus).max()), 3))
