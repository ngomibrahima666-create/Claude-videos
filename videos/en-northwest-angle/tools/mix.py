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
# --- icons / badges / people / flags appearing: light pops
pops = [w(27) - .15, w(30) - .1, 11.6, w(42) - .2, w(55) + .05, w(58) - .2, w(91) - .15, w(99) - .2, w(100) - .25, w(113) - .15,
        w(137) - .2, w(141) - .1, w(148) - .1, w(151) - .1, 51.9, 53.1, w(164) - .15, w(170) - .1, w(183) - .1, w(184) - .1,
        w(192) - .2, w(195) - .15, w(205) - .1, w(225) - .1]
for k, t in enumerate(pops):
    sfx(["pop_bubble", "click_bubble", "pop_dry"][k % 3], t + .08, .22 if k % 3 != 1 else .3)
# --- stamps (X) and checks
for t in [w(13) - .05, w(16) + .05, w(87) - .1, w(172) - .08, w(200)]:
    sfx("negative_tap", t + .2, .2, .9)
for t in [52.1, 53.3]:
    sfx("check_click", t + .15, .28); sfx("sparkle_touch", t + .2, .1, 1.2)
sfx("click_bubble", w(167) + .15, .26)
# --- coloured regions revealed: soft sparkle
for t in [w(9) - .3, w(12) - .15, w(15) - .15, w(18) - .15, 5.9, w(39) - .35, w(44) - .45, w(54) - .3, w(55) - .2, w(89) - .15, w(131) - .1, w(192) - .1, w(214) - .15]:
    sfx("sparkle_touch", t + .1, .11, 1.3)
# --- ground labels / dates
for t in [w(22) - .1, w(51) - .1, w(107) - .1, w(124), w(143) - .15, w(180) - .15, w(205) - .1]:
    sfx("pop_long", t + .05, .16)
# --- arcs drawing & split screen
for t in [w(29) - .1, w(77) - .1, w(95) - .1, w(117) - .15, w(123) - .15, w(155) - .15, w(218) - .2]:
    sfx("wind_short", t + .3, .12, 1.2)
for t in [w(55) - .35, w(62) - .35]:
    sfx("air_woosh", t + .3, .12, 1.4)
# --- illustrated scenes in / out
for t in [w(63) - .25, w(162) - .25]:
    sfx("paper_slide", t + .3, .3, 1.0)
for t in [w(88) - .1, w(174) - .3]:
    sfx("paper_quick", t + .3, .3, .8)
# --- diplomats' surprise, final reveal
sfx("pop_long", w(101) + .05, .2)
sfx("sparkle_sweep", w(225) + .15, .14, 2.4)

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
