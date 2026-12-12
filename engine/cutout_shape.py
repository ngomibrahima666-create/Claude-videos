"""Bust cutout with a hand-drawn guide (OpenCV GrabCut).
usage: python cutout_shape.py frame.png out.png guide.json
guide.json = {"head": [cx, cy, rx, ry], "face": [cx, cy, rx, ry], "body": [[x,y],...], "core": [[x,y],...], "bg":  [[x0,y0,x1,y1],...]}"""
import sys, json, cv2, numpy as np
src, out, gpath = sys.argv[1:4]
G = json.load(open(gpath))
img = cv2.imread(src)
mask = np.full(img.shape[:2], cv2.GC_BGD, np.uint8)
cx, cy, rx, ry = G["head"]; cv2.ellipse(mask, (cx, cy), (rx, ry), 0, 0, 360, cv2.GC_PR_FGD, -1)
cv2.fillPoly(mask, [np.array(G["body"], np.int32)], cv2.GC_PR_FGD)
cx, cy, rx, ry = G["face"]; cv2.ellipse(mask, (cx, cy), (rx, ry), 0, 0, 360, cv2.GC_FGD, -1)
if G.get("core"): cv2.fillPoly(mask, [np.array(G["core"], np.int32)], cv2.GC_FGD)
for a, b, c, d in G.get("bg", []): mask[b:d, a:c] = cv2.GC_BGD
bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(img, mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
m = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
if n > 1:
    k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); m = np.where(lab == k, 255, 0).astype(np.uint8)
ff = 255 - m; cv2.floodFill(ff, None, (0, 0), 0); m = m | ff
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
m = cv2.GaussianBlur(m, (0, 0), 1.6)
rgba = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA); rgba[..., 3] = m
ys, xs = np.where(m > 20)
cv2.imwrite(out, rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
