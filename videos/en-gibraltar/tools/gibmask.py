"""Local Sentinel patches -> vector shapes traced from imagery (assets/map/local.json):
 gib = Gibraltar (land south of the frontier, east of the bay), esp = Spanish land in the patch.
Also flattens open water on gib/strait patches (removes Sentinel mosaic seams). Raw copies kept as *_raw.jpg
(delete them after re-running basemap)."""
import os, json, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
from skimage import measure
M = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "map")
meta = json.load(open(os.path.join(M, "meta.json")))
def load(k):
    raw = os.path.join(M, k + "_raw.jpg")
    if not os.path.exists(raw): os.replace(os.path.join(M, k + ".jpg"), raw)
    return np.asarray(Image.open(raw).convert("RGB")).astype(np.float32)
def landmask(a, it, edges):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = .3 * r + .59 * g + .11 * b
    wet = ndimage.binary_opening((b > r + 8) & (b >= g - 6) & (lum < 110), iterations=it)
    lab, n = ndimage.label(wet); ids = set()
    for e in edges: ids |= set({"b": lab[-1], "t": lab[0], "l": lab[:, 0], "r": lab[:, -1]}[e].tolist())
    ids.discard(0)
    return ndimage.binary_fill_holes(~np.isin(lab, list(ids)))
def parent_tone(k, par, shape):
    # parent patch resampled onto this patch's window -> water colour matches the layer below (no visible box)
    A, B = meta[k], meta[par]; ppd = B["W"] / (B["e"] - B["w"])
    box = ((A["w"] - B["w"]) * ppd, (B["n"] - A["n"]) * ppd, (A["e"] - B["w"]) * ppd, (B["n"] - A["s"]) * ppd)
    im = Image.open(os.path.join(M, par + ".jpg")).convert("RGB").resize((shape[1], shape[0]), Image.BICUBIC, box=box)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(max(2, shape[1] // 300)))).astype(np.float32)
def flatten(a, land, k, blur=10, par=None):
    water = ~land
    wa_ = np.asarray(Image.fromarray((water * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)[..., None] / 255
    tone = parent_tone(k, par, a.shape)
    detail = a - np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(25))).astype(np.float32)
    Image.fromarray(np.clip(a * (1 - wa_) + (tone + detail * .15) * wa_, 0, 255).astype(np.uint8)).save(os.path.join(M, k + ".jpg"), quality=88)
    print(k, "flattened onto", par)
# --- local Gibraltar patch
P = meta["gib"]; ppd = P["W"] / (P["e"] - P["w"])
X = lambda lon: int(round((lon - P["w"]) * ppd)); Y = lambda lat: int(round((P["n"] - lat) * ppd))
a = load("gib"); land = landmask(a, 2, "brl")
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
yb = Y(36.1545)
gib = land & (yy >= yb) & (xx >= X(-5.375))
lab, n = ndimage.label(gib); gib = lab == (1 + int(np.argmax(ndimage.sum(gib, lab, range(1, n + 1)))))
esp = land & ~gib & ~((yy >= yb) & (xx >= X(-5.375)))
cx, cy = X(-5.349), Y(36.157); esp &= ((xx - cx) ** 2 + ((yy - cy) / np.cos(np.radians(36.15))) ** 2) < (0.05 * ppd) ** 2  # disc around the frontier (no patch-edge rectangle)
def rings(mask, min_px=400, tol=1.5):
    lab, n = ndimage.label(mask); out = []
    for i in range(1, n + 1):
        m = lab == i
        if m.sum() < min_px: continue
        for c in measure.find_contours(np.pad(m, 1).astype(float), .5):
            if len(c) < 20: continue
            c = measure.approximate_polygon(c, tol)
            out.append([[round(P["w"] + (x - 1) / ppd, 5), round(P["n"] - (y - 1) / ppd, 5)] for y, x in c])
    return out
L = dict(gib=max(rings(gib, 100, 1.5), key=len), esp=rings(esp, 3000))
json.dump(L, open(os.path.join(M, "local.json"), "w"))
print("gib pts", len(L["gib"]), "esp rings", len(L["esp"]), "gib px", gib.sum(), "area km2", gib.sum() * (111.32 / ppd) ** 2 * np.cos(np.radians(36.13)))
Image.fromarray((np.stack([gib, esp, land], -1) * 255).astype(np.uint8)).resize((960, 660)).save("/tmp/claude-0/s/275582299807/scratchpad/gibmask.png")
sa = load("strait"); flatten(sa, landmask(sa, 2, "tblr"), "strait", 6, "iber")  # strait first (its parent is GIBS iber)
flatten(a, land, "gib", 10, "strait")
