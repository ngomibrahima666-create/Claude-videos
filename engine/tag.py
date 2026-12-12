"""BallMasterIQ-style player tag (logo · cut-out photo · position / black name bar / team triangle).
Measured on the reference at 1080x1920, scale 1.0 (player ~140 px tall on screen)."""
import os
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FONT = os.path.join(ROOT, "assets", "fonts", "Montserrat.ttf")
TEAM_COLORS = {  # triangle colours (top, bottom of the gradient)
    "red": ((236, 64, 46), (230, 58, 42)),      # dark / coloured kits
    "pink": ((255, 158, 176), (240, 107, 124)),  # white / light kits
    "blue": ((144, 194, 224), (102, 160, 193)),  # defenders / small markers
}
def font(size, weight="Black"):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(weight)
    return f
def wide_text(text, size, fill, weight="Black", stretch=1.24, spacing=0.06, glow=0):
    """Text rendered with Montserrat then stretched horizontally -> 'extended' look of the reference."""
    f = font(size, weight)
    sp = int(size * spacing)
    widths = [f.getbbox(c)[2] - f.getbbox(c)[0] if c != " " else size // 3 for c in text]
    W = sum(widths) + sp * (len(text) - 1) + 8
    asc, desc = f.getmetrics()
    im = Image.new("RGBA", (W, asc + desc + 8), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x = 4
    for c, w in zip(text, widths):
        if c != " ":
            d.text((x - f.getbbox(c)[0], 4), c, font=f, fill=fill)
        x += w + sp
    bb = im.getbbox()
    im = im.crop(bb)
    im = im.resize((int(im.width * stretch), im.height), Image.LANCZOS)
    if glow:
        pad = glow * 3
        g = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
        g.alpha_composite(im, (pad, pad))
        a = g.split()[3].filter(ImageFilter.GaussianBlur(glow))
        halo = Image.new("RGBA", g.size, fill[:3] + (0,)); halo.putalpha(a.point(lambda v: int(v * 0.55)))
        halo.alpha_composite(g)
        return halo, pad
    return im, 0
@lru_cache(maxsize=64)
def load_rgba(path):
    return Image.open(path).convert("RGBA")
@lru_cache(maxsize=64)
def head_box(photo_path):
    """Find the head in an official cut-out portrait from its alpha channel -> (cx, top, head_w)."""
    import numpy as np
    a = np.array(load_rgba(photo_path).split()[3]) > 40
    rows = np.where(a.any(1))[0]
    top = rows[0]
    widths, centers = [], []
    for y in rows:
        xs = np.where(a[y])[0]
        widths.append(xs[-1] - xs[0]); centers.append((xs[-1] + xs[0]) / 2)
    widths = np.array(widths); full = widths.max()
    n = int(np.argmax(widths > 0.55 * full)) or len(widths) // 4
    head = slice(0, max(5, int(n * 0.75)))
    return float(np.median(np.array(centers)[head])), int(top), int(widths[head].max())
def bust(photo_path, width):
    """Tight head + top-of-shoulders crop (head ≈ 60 % of the photo width, like the reference)."""
    im = load_rgba(photo_path)
    cx, top, hw = head_box(photo_path)
    cw = hw / 0.60
    ch = cw * 1.06
    box = (int(cx - cw / 2), max(0, int(top - hw * 0.04)), int(cx + cw / 2), int(top - hw * 0.04 + ch))
    im = im.crop(box).convert("RGBa")  # premultiplied resize = no dark fringe
    h = int(im.height * width / im.width)
    return im.resize((width, h), Image.LANCZOS).convert("RGBA")
def triangle(w, h, color, outline=2):
    ss = 4
    im = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    top, bot = TEAM_COLORS.get(color, (color, color)) if isinstance(color, str) else (color, color)
    pts = [(0, 0), (w * ss - 1, 0), (w * ss // 2, h * ss - 1)]
    d.polygon(pts, fill=(18, 12, 10, 255))
    o = outline * ss
    inner = [(o * 1.7, o), (w * ss - 1 - o * 1.7, o), (w * ss // 2, h * ss - 1 - o * 2)]
    grad = Image.new("RGBA", im.size)
    gd = ImageDraw.Draw(grad)
    for y in range(im.height):
        u = y / max(1, im.height - 1)
        gd.line([(0, y), (im.width, y)], fill=tuple(int(top[i] + (bot[i] - top[i]) * u) for i in range(3)) + (255,))
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).polygon(inner, fill=255)
    im.paste(grad, (0, 0), m)
    return im.resize((w, h), Image.LANCZOS)
def shadow(im, blur, alpha=0.5, dy=0):
    pad = blur * 3
    s = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad + abs(dy)), (0, 0, 0, 0))
    a = Image.new("L", s.size, 0); a.paste(im.split()[3], (pad, pad + dy))
    a = a.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * alpha))
    s.putalpha(a)
    return s, pad
@lru_cache(maxsize=256)
def make_tag(name, position, photo, logo, color="red", scale=1.0):
    """Returns (RGBA image, (tip_x, tip_y)) -- paste so that tip lands 8*scale px above the head."""
    S = lambda v: max(1, int(round(v * scale)))
    bar_w, bar_h = S(276), S(76)
    tri_w, tri_h = S(44), S(38)
    photo_w = S(163)
    W, H = S(380), S(330)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cx = W // 2
    tri_top = H - tri_h - S(2)
    bar_bottom = tri_top + S(2)
    bar_top = bar_bottom - bar_h
    bar_l = cx - bar_w // 2
    if photo:  # photo behind the bar, its bottom slides ~30 % under the bar
        b = bust(photo, photo_w)
        py = bar_top + int(bar_h * 0.30) - b.height
        im.alpha_composite(b, (cx - b.width // 2, max(0, py)) if py >= 0 else (cx - b.width // 2, 0))
    face_y = bar_top - S(56)
    if logo:
        lg = load_rgba(logo)
        lg = lg.crop(lg.getbbox())
        lh = S(54); lw = int(lg.width * lh / lg.height)
        lg = lg.convert("RGBa").resize((lw, lh), Image.LANCZOS).convert("RGBA")
        sh, pad = shadow(lg, S(4), 0.55, S(2))
        x, y = bar_l + S(4), face_y - lh // 2
        im.alpha_composite(sh, (x - pad, y - pad)); im.alpha_composite(lg, (x, y))
    if position:
        t, _ = wide_text(position, S(36), (16, 18, 12, 255), stretch=1.30)
        sh, pad = shadow(t, S(3), 0.35, S(2))
        x, y = bar_l + bar_w - t.width - S(2), face_y - t.height // 2
        im.alpha_composite(sh, (x - pad, y - pad)); im.alpha_composite(t, (x, y))
    bar = Image.new("RGBA", (bar_w, bar_h), (13, 15, 8, 236))
    bd = ImageDraw.Draw(bar)
    bd.line([(0, bar_h - 1), (bar_w, bar_h - 1)], fill=(70, 72, 66, 236))
    sh, pad = shadow(bar, S(8), 0.55, S(5))
    im.alpha_composite(sh, (bar_l - pad, bar_top - pad)); im.alpha_composite(bar, (bar_l, bar_top))
    t, gp = wide_text(name.upper(), S(40), (250, 250, 246, 255), stretch=1.22, glow=S(5))
    tw = t.width - 2 * gp
    if tw > bar_w - S(30):  # long names shrink to fit
        f = (bar_w - S(30)) / tw
        t = t.resize((int(t.width * f), int(t.height * f)), Image.LANCZOS); gp = int(gp * f)
    im.alpha_composite(t, (cx - t.width // 2, bar_top + bar_h // 2 - t.height // 2))
    tr = triangle(tri_w, tri_h, color, outline=S(3))
    im.alpha_composite(tr, (cx - tri_w // 2, tri_top))
    return im, (cx, H - S(2))
@lru_cache(maxsize=64)
def make_marker(color="blue", scale=1.0):
    """Small triangle alone (≈28x24) over a player's head."""
    w, h = max(6, int(28 * scale)), max(5, int(24 * scale))
    return triangle(w, h, color, outline=max(1, int(2 * scale))), (w // 2, h)
