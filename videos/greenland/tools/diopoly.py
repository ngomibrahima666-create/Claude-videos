"""Island outlines traced from the Sentinel patch (dio.png alpha) -> assets/map/dio_poly.json {big:[[lon,lat]...], little:[...]}."""
import os, json, numpy as np
from PIL import Image
from skimage import measure
M = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "map")
meta = json.load(open(os.path.join(M, "meta.json")))["dio"]
a = np.asarray(Image.open(os.path.join(M, "dio.png")))[..., 3].astype(float) / 255
cs = sorted(measure.find_contours(a, .5), key=len, reverse=True)
W, H = a.shape[1], a.shape[0]
def ll(c):
    pts = [[round(meta["w"] + (x / W) * (meta["e"] - meta["w"]), 5), round(meta["n"] - (y / H) * (meta["n"] - meta["s"]), 5)] for y, x in c[::3]]
    return pts + [pts[0]]
P = [ll(c) for c in cs[:2]]
P.sort(key=lambda p: np.mean([q[0] for q in p]))
for p in P: print(len(p), min(q[0] for q in p), max(q[0] for q in p), min(q[1] for q in p), max(q[1] for q in p))
json.dump({"big": P[0], "little": P[1]}, open(os.path.join(M, "dio_poly.json"), "w"))
