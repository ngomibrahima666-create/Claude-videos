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
def thin(ts, gap=.25):
    out = []
    for t in sorted(ts):
        if not out or t - out[-1] >= gap: out.append(t)
    return out
# --- icons / badges / people / flags appearing: light pops
pops = thin([w(9) - .1, w(10), w(24) - .1, w(25) - .1, w(27) - .1, w(35) - .2, w(48) - .1, w(50) - .2, w(53) - .1, w(60) - .1, w(68) - .1,
        w(83) - .1, w(86) - .2, w(88) - .2, w(94) - .1, w(96) - .2, w(100) - .2, w(108) - .15, w(116) - .15, w(117) + .05, w(119) - .25,
        w(128) - .1, w(131) - .1, w(134) - .1, w(137) - .1, w(146) - .2, w(149) - .1, w(157) - .2, w(158) + .05, w(164) - .15, w(165) - .1,
        w(168) - .1, w(177) - .2, w(180) - .1, w(203) - .1, w(235) - .3, w(237) - .1, w(238) - .05])
for k, t in enumerate(pops):
    sfx(["pop_bubble", "click_bubble", "pop_dry"][k % 3], t + .08, .22 if k % 3 != 1 else .3)
# --- stamps (X) and checks
for t in [w(71) - .05, w(81) + .9, w(101) - .05, w(135)]:
    sfx("negative_tap", t + .2, .2, .9)
for t in [w(182) - .1]:
    sfx("check_click", t + .2, .3); sfx("sparkle_touch", t + .25, .12, 1.2)
# --- coloured regions revealed: soft sparkle
for t in thin([1.5, w(20) - .25, w(31) - .3, w(49) - .1, w(86) - .15, w(94) - .2, w(107) - .1, w(118) - .1, w(158) - .1, w(208) - .15, w(211) - .15], .3):
    sfx("sparkle_touch", t + .1, .11, 1.3)
# --- ground labels / dates
for t in [w(43), w(66), w(79), w(110), w(143), w(154), w(162), w(215) + .1]:
    sfx("pop_long", t + .05, .16)
# --- arcs drawing & split screen
for t in [w(46) - .2, w(57) - .3, w(112) - .2, w(148) - .3, w(214) - .25, 75.0]:
    sfx("wind_short", t + .3, .12, 1.2)
for t in [w(57) - .2, w(63) - .1]:
    sfx("air_woosh", t + .3, .12, 1.4)
# --- illustrated scenes in / out
for t in [w(127) - .25, w(188) - .3]:
    sfx("paper_slide", t + .3, .3, 1.0)
for t in [w(141) + .35, w(193) + .55]:
    sfx("paper_quick", t + .3, .3, .8)
# --- surprise, final reveal
sfx("pop_long", w(119) + .05, .2)
sfx("sparkle_sweep", w(237) + .15, .14, 2.4)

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
