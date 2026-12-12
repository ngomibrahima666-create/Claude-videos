"""Static/animated graphics of the BallMasterIQ look (all PIL RGBA, cached)."""
import os, math
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(os.path.dirname(HERE), "assets", "fonts", "Montserrat.ttf")
def font(size, weight="ExtraBold"):
    f = ImageFont.truetype(FONT, size); f.set_variation_by_name(weight); return f
def with_shadow(im, blur=4, alpha=0.6, dy=3):
    pad = blur * 3
    out = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad + dy), (0, 0, 0, 0))
    a = Image.new("L", out.size, 0); a.paste(im.split()[3], (pad, pad + dy))
    sh = Image.new("RGBA", out.size, (0, 0, 0, 0)); sh.putalpha(a.filter(ImageFilter.GaussianBlur(blur)).point(lambda  v: int(v * alpha)))
    sh.alpha_composite(im, (pad, pad))
    return sh
@lru_cache(maxsize=512)
def caption(text, size=52):
    """White caption, Montserrat ExtraBold, soft black drop shadow."""
    f = font(size, "ExtraBold")
    bb = f.getbbox(text)
    im = Image.new("RGBA", (bb[2] - bb[0] + 8, bb[3] - bb[1] + 12), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((4 - bb[0], 4 - bb[1]), text, font=f, fill=(255, 255, 255, 255))
    return with_shadow(im, blur=5, alpha=0.75, dy=3)
@lru_cache(maxsize=4)
def watermark(handle, size=84):
    """Permanent @HANDLE, white ~34 % + dark shadow (y ≈ 1620)."""
    f = font(size, "ExtraBold")
    bb = f.getbbox(handle)
    im = Image.new("RGBA", (bb[2] - bb[0] + 10, bb[3] - bb[1] + 14), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((5 - bb[0], 5 - bb[1]), handle, font=f, fill=(235, 238, 228, 255))
    a = im.split()[3].point(lambda v: int(v * 0.34)); body = im.copy(); body.putalpha(a)
    sh = Image.new("RGBA", (im.width + 24, im.height + 28), (0, 0, 0, 0))
    m = Image.new("L", sh.size, 0); m.paste(im.split()[3], (12, 16))
    sh.putalpha(m.filter(ImageFilter.GaussianBlur(4)).point(lambda v: int(v * 0.35)))
    sh.alpha_composite(body, (12, 12))
    return sh
@lru_cache(maxsize=32)
def chevron(size, alpha):
    s = size * 4
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    w = s * 0.22
    pts = [(s * 0.15, s * 0.1), (s * 0.15 + w, s * 0.1), (s * 0.85, s * 0.5), (s * 0.15 + w, s * 0.9), (s * 0.15, s *  0.9), (s * 0.85 - w, s * 0.5)]
    d.polygon(pts, fill=(170, 240, 160, int(255 * alpha)))
    return im.resize((size, size), Image.LANCZOS)
def chevrons(angle_deg, t, size=26, n=3):
    """3 stacked chevrons flowing in direction angle_deg (0 = right, 90 = down). t = seconds since start."""
    span = size * 0.75
    W = int(size + span * (n + 1)) + 4
    im = Image.new("RGBA", (W, size + 4), (0, 0, 0, 0))
    phase = (t * 2.2) % 1.0
    for k in range(n + 1):
        pos = (k + phase) * span
        u = pos / (span * (n + 0.999))
        if u > 1: continue
        a = math.sin(math.pi * u) ** 0.8
        im.alpha_composite(chevron(size, max(0.0, min(1.0, a))), (int(pos), 2))
    return im.rotate(-angle_deg, resample=Image.BICUBIC, expand=True)
@lru_cache(maxsize=4)
def _bell(h, color):
    s = h * 4
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    lw = max(2, s // 14)
    d.arc((s * .22, s * .12, s * .78, s * .75), 180, 360, fill=color, width=lw)
    d.line((s * .22, s * .44, s * .22, s * .68), fill=color, width=lw); d.line((s * .78, s * .44, s * .78, s * .68),  fill=color, width=lw)
    d.line((s * .12, s * .70, s * .88, s * .70), fill=color, width=lw)
    d.ellipse((s * .42, s * .76, s * .58, s * .88), outline=color, width=lw)
    return im.resize((h, h), Image.LANCZOS)
@lru_cache(maxsize=4)
def _bell_filled(h, color):
    s = h * 4
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.pieslice((s * .22, s * .12, s * .78, s * .75), 180, 360, fill=color)
    d.rectangle((s * .22, s * .43, s * .78, s * .70), fill=color)
    d.polygon([(s * .12, s * .72), (s * .88, s * .72), (s * .78, s * .62), (s * .22, s * .62)], fill=color)
    d.ellipse((s * .42, s * .74, s * .58, s * .88), fill=color)
    return im.resize((h, h), Image.LANCZOS)
@lru_cache(maxsize=4)
def _cursor(h):
    s = h * 4
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    pts = [(s * .1, s * .05), (s * .1, s * .85), (s * .3, s * .66), (s * .45, s * .95), (s * .58, s * .89), (s * .44,  s * .6), (s * .72, s * .6)]
    d.polygon(pts, fill=(255, 255, 255, 255), outline=(0, 0, 0, 255), width=s // 18)
    return im.resize((h, h), Image.LANCZOS)
SUB_CLICK = 0.95   # cursor clicks "Subscribe"   (mix.py puts the click sound here)
BELL_CLICK = 1.60  # cursor clicks the bell        (click + bell sound here)
def subscribe(t, dur=2.6):
    """Subscribe pill + bell: click Subscribe at SUB_CLICK (turns red 'Subscribed'),
    then click the bell at BELL_CLICK (bell fills and swings). Returns RGBA or None."""
    if t < 0 or t > dur: return None
    clicked = t >= SUB_CLICK; rung = t >= BELL_CLICK
    a_in = min(1, t / 0.2); a_out = min(1, (dur - t) / 0.25)
    H = 64; outer = Image.new("RGBA", (300, 110), (0, 0, 0, 0))
    d = ImageDraw.Draw(outer)
    d.rounded_rectangle((4, 8, 296, 8 + H), radius=H // 2, fill=(16, 16, 16, 235))
    label = "Subscribed" if clicked else "Subscribe"
    f = font(25, "Bold")
    tw = f.getbbox(label)[2]
    pill_w = tw + 44
    d.rounded_rectangle((12, 14, 12 + pill_w, 14 + H - 12), radius=(H - 12) // 2, fill=(230, 33, 23, 255) if clicked  else (255, 255, 255, 255))
    d.text((12 + 22, 14 + (H - 12) / 2), label, font=f, fill=(255, 255, 255, 255) if clicked else (10, 10, 10, 255),  anchor="lm")
    bell = _bell_filled(34, (255, 255, 255, 255)) if rung else _bell(34, (255, 255, 255, 255))
    if rung and t - BELL_CLICK < 0.7:  # damped swing
        k = t - BELL_CLICK
        bell = bell.rotate(18 * math.exp(-k * 4) * math.sin(k * 28), resample=Image.BICUBIC, center=(17, 4))
    bx = 12 + pill_w + 30
    outer.alpha_composite(bell, (bx, 22))
    sx, sy = 12 + pill_w * 0.55, 44; bxx, byy = bx + 14, 46
    if t < SUB_CLICK:
        u = min(1, t / 0.85); u = 1 - (1 - u) ** 3; cx, cy = 260 + (sx - 260) * u, 100 + (sy - 100) * u
    elif t < BELL_CLICK:
        u = min(1, (t - SUB_CLICK - 0.12) / 0.4); u = max(0, u); u = u * u * (3 - 2 * u); cx, cy = sx + (bxx - sx) *  u, sy + (byy - sy) * u
    else:
        u = max(0, min(1, (t - BELL_CLICK - 0.35) / 0.4)); cx, cy = bxx + 60 * u, byy + 50 * u
    pressed = abs(t - SUB_CLICK) < 0.08 or abs(t - BELL_CLICK) < 0.08
    if t < BELL_CLICK + 0.75:
        outer.alpha_composite(_cursor(26 if pressed else 30), (int(cx), int(cy)))
    a = outer.split()[3].point(lambda v: int(v * min(a_in, a_out)))
    outer.putalpha(a)
    return outer
