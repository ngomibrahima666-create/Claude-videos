"""Local Sentinel patch -> vector shapes traced from the imagery (assets/map/local.json):
 ptr = Point Roberts (land south of the 49th-parallel border on the Tsawwassen peninsula tip),
 can = Canadian land north of the border, usl = US mainland land south of the border (Blaine side).
Plus a finer GIBS sea patch (prsea) under the local patch. The local patch itself is used as JPG with feather (coast, not island)."""
import os, io, json, urllib.request, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
from skimage import measure
M = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "map")
meta = json.load(open(os.path.join(M, "meta.json")))
P = meta["pr"]; ppd = P["W"] / (P["e"] - P["w"])
X = lambda lon: int(round((lon - P["w"]) * ppd)); Y = lambda lat: int(round((P["n"] - lat) * ppd))
RAW = os.path.join(M, "pr_raw.jpg")
if not os.path.exists(RAW): os.replace(os.path.join(M, "pr.jpg"), RAW)  # first run only: basemap output = raw Sentinel (delete pr_raw.jpg after re-running basemap)
a = np.asarray(Image.open(RAW).convert("RGB")).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = .3 * r + .59 * g + .11 * b
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
yb = Y(49.0018)
def ocean_of(wet, it):
    wet = ndimage.binary_opening(wet, iterations=it)
    lab, n = ndimage.label(wet)
    ids = set(lab[-1, :].tolist()) | set(lab[:, 0].tolist()); ids.discard(0)
    return np.isin(lab, list(ids))
# strict water test (keeps dark forest as land) -> Point Roberts
strict = ndimage.binary_fill_holes(~ocean_of((b > g + 6) & (b > r + 14) & (lum < 95), 2))
pr = strict & (yy >= yb) & (xx >= X(-123.0947) + (yy - yb) * 0.33) & (xx <= X(-123.0213)) & (xx >= X(-123.2))
pr = ndimage.binary_opening(pr, iterations=2)
# lenient water test (follows farmland/urban coasts) -> Canada / US mainland
len_ = ndimage.binary_fill_holes(~ocean_of(((b > r + 6) & (b >= g - 4) & (lum < 95)) | (lum < 28), 3))
can = len_ & (yy < yb)
can |= ndimage.binary_dilation(pr, iterations=3) & (yy < yb + 2) & (yy >= yb - 2) & len_  # no gap at the land border
usl = len_ & (yy >= yb) & (xx > X(-122.95))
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
lab, n = ndimage.label(pr); pr = lab == (1 + int(np.argmax(ndimage.sum(pr, lab, range(1, n + 1)))))
L = dict(ptr=rings(pr, 100, 1.2)[0], can=rings(can, 3000), usl=rings(usl, 3000))
json.dump(L, open(os.path.join(M, "local.json"), "w"))
print("ptr", len(L["ptr"]), "can rings", len(L["can"]), "usl rings", len(L["usl"]))
# flatten the open water (removes the Sentinel mosaic seams): constant deep-water tone + 25% of the original detail
water = ~len_ & ~strict
wm = Image.fromarray((water * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))
wa_ = np.asarray(wm).astype(np.float32)[..., None] / 255
tone = np.median(a[water & (yy > a.shape[0] * .6)], axis=0)
img = Image.fromarray(a.astype(np.uint8))
detail = a - np.asarray(img.filter(ImageFilter.GaussianBlur(25))).astype(np.float32)
flat = tone + detail * .25
Image.fromarray(np.clip(a * (1 - wa_) + flat * wa_, 0, 255).astype(np.uint8)).save(os.path.join(M, "pr.jpg"), quality=88)
print("water tone", tone)
json.dump(meta, open(os.path.join(M, "meta.json"), "w"), indent=1)
