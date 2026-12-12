"""Covers 9:16 (1080x1920) + 3:4 (1080x1440) from a video frame + <=4-word title."""
import subprocess, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = float(os.environ.get("T", "45.2"))
fr = os.path.join(R, "renders", "cover_src.png")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(T), "-i", os.path.join(R, "renders", os.environ.get("VIDEO", "en-greenland.mp4")), "-frames:v", "1", fr], check=True)
base = Image.open(fr).convert("RGB")
box = (0, 1330, 1080, 1430); band = base.crop(box)
for _ in range(3): band = band.filter(ImageFilter.GaussianBlur(28))
base.paste(band, box[:2])
F = os.path.join(R, "assets", "fonts", "Poppins-ExtraBold.ttf")
def title(img, y, lines, size):
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(F, size)
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    yy = y
    for txt, col in lines:
        w = d.textlength(txt, font=f); x = (img.width - w) / 2
        ds.text((x, yy + 8), txt, font=f, fill=(0, 0, 0, 200))
        yy += int(size * 1.08)
    img.paste(Image.alpha_composite(img.convert("RGBA"), sh.filter(ImageFilter.GaussianBlur(10))).convert("RGB"))
    d = ImageDraw.Draw(img); yy = y
    for txt, col in lines:
        w = d.textlength(txt, font=f); x = (img.width - w) / 2
        d.text((x, yy), txt, font=f, fill=col, stroke_width=6, stroke_fill=(20, 20, 20))
        yy += int(size * 1.08)
    return img
L = [("IS GREENLAND", (255, 255, 255)), ("A COUNTRY?", (255, 210, 58))]
c916 = title(base.copy(), 1180, L, 150); c916.save(os.path.join(R, "renders", "cover_9x16.jpg"), quality=92)
c34 = base.crop((0, 300, 1080, 1740)); c34 = title(c34, 900, L, 140); c34.save(os.path.join(R, "renders", "cover_3x4.jpg"), quality=92)
print("covers ok")
