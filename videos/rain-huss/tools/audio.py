# tools/audio.py â€” synthesises a light bouncy beat + basketball bounce + net swish, then mixes with the VO.
# usage: python tools/audio.py   -> assets/audio/mix_raw.wav
# then: ffmpeg -y -i assets/audio/mix_raw.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100" -ac 2 -t <DUR> assets/audio/mix.wav
import json, re, wave, numpy as np
SR = 44100
OFF = json.load(open("tools/timing.json"))["OFF"]; DUR = json.load(open("tools/timing.json"))["DUR"]
N = int(SR * (DUR + 0.5))
rng = np.random.default_rng(7)
def read_wav(p):
    with wave.open(p) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        ch = w.getnchannels(); sr = w.getframerate()
    a = a.reshape(-1, ch).mean(1)
    if sr != SR: a = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a)
    return a
def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR; return (1 - np.exp(-t / a)) * np.exp(-t / d)
# ---------- one-shots ----------
def kick():
    n = int(0.45 * SR); t = np.arange(n) / SR; f = 50 + 90 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.16) * 0.9
def clap():
    n = int(0.3 * SR); x = rng.normal(0, 1, n); x = np.convolve(x, np.ones(6) / 6, "same")
    e = env(n, 0.001, 0.07); e[: int(0.012 * SR)] *= 1 + 0.6 * np.sin(np.linspace(0, 12, int(0.012 * SR)))
    return x * e * 0.35
def hat(open_=False):
    n = int((0.18 if open_ else 0.05) * SR); x = rng.normal(0, 1, n); x = x - np.convolve(x, np.ones(3) / 3, "same")
    return x * env(n, 0.0005, 0.06 if open_ else 0.015) * 0.16
def bass(f, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(n, 0.005, dur * 0.6) * 0.35
def pluck(f, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in [(1, 1), (2, 0.5), (3, 0.25), (4, 0.12)])
    return s * env(n, 0.003, 0.25) * 0.11
def bounce():   # basketball on hardwood: low thump + rubbery ring + tiny click
    n = int(0.35 * SR); t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * np.cumsum(140 * np.exp(-t * 18) + 70) / SR) * env(n, 0.0008, 0.06)
    ring = np.sin(2 * np.pi * 410 * t) * env(n, 0.001, 0.035) * 0.35
    click = rng.normal(0, 1, n) * env(n, 0.0002, 0.004) * 0.4
    return (thump + ring + click) * 0.9
def swish():
    n = int(0.6 * SR); x = rng.normal(0, 1, n); x = np.convolve(x, np.ones(18) / 18, "same")
    e = np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * e * 0.5
def place(buf, s, t, g=1.0):
    i = int(t * SR); j = min(len(buf), i + len(s))
    if 0 <= i < len(buf): buf[i:j] += s[: j - i] * g
# ---------- beat: 96 BPM, i-VI-III-VII in A minor ----------
music = np.zeros(N); bpm = 96; beat = 60 / bpm
chords = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
K, C, H, HO = kick(), clap(), hat(), hat(True)
t, bar = 0.0, 0
while t < DUR + 0.5:
    root, ch = chords[bar % 4]
    for b in range(4):
        tb = t + b * beat
        if b in (0, 2): place(music, K, tb)
        if b == 2 and bar % 2 == 1: place(music, K, tb + beat * 0.5, 0.7)
        if b in (1, 3): place(music, C, tb)
        for h in range(2): place(music, HO if (h == 1 and b == 3) else H, tb + h * beat / 2)
        place(music, bass(hz(root - 12), beat * 0.9), tb, 1.0 if b != 3 else 0.7)
        for k, m in enumerate(ch): place(music, pluck(hz(m + 12), beat), tb + k * 0.06 + (beat / 2 if b % 2 else 0), 0.9)
    t += 4 * beat; bar += 1
fade = int(1.2 * SR); music[-fade:] *= np.linspace(1, 0, fade)
# ---------- voice + sidechain-style duck ----------
vo = read_wav("vo/vo.wav"); voice = np.zeros(N); i0 = int(OFF * SR); voice[i0:i0 + len(vo)] = vo[: N - i0]
envv = np.convolve(np.abs(voice), np.ones(2205) / 2205, "same"); duck = 1 - 0.55 * np.clip(envv / (envv.max() * 0.25), 0, 1)
mix = voice * 1.0 + music * 0.2 * duck
# ---------- SFX: a bounce on every "Huss" word + swish on the winning basket ----------
W = json.load(open("vo/vo.words.json", encoding="utf8")); B = bounce()
for w in W:
    if re.match(r"^huss[.!,]?$", w["w"].strip().lower()): place(mix, B, w["s"] + OFF + 0.02, 0.55)
# swish on the winning basket: set SWISH_AT (seconds, timeline time) to the moment the ball drops through the net, or None
SWISH_AT = []  # no basket in RAIN HUSS
# rain ambience (soft filtered noise) over the rainy stretches: (start, end, level) in timeline seconds
RAIN_AT = [(1.6, 3.4, 0.5), (7.9, 19.9, 1.0), (38.1, 41.9, 1.0), (43.0, 48.3, 0.45), (48.7, 51.7, 0.9)]
for a0, a1, lv in RAIN_AT:
    n = int((a1 - a0) * SR); x = rng.normal(0, 1, n); x = np.convolve(x, np.ones(9) / 9, "same"); x = x - np.convolve(x, np.ones(200) / 200, "same")
    e = np.minimum(1, np.minimum(np.arange(n) / (0.25 * SR), (n - np.arange(n)) / (0.25 * SR)))
    place(mix, x * e * 0.10 * lv, a0)
for _t in (SWISH_AT if isinstance(SWISH_AT, list) else [SWISH_AT] if SWISH_AT else []): place(mix, swish(), _t, 0.35)
mix = mix / (np.abs(mix).max() + 1e-9) * 0.89
with wave.open("assets/audio/mix_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("mix_raw.wav", round(len(mix) / SR, 2), "s")
