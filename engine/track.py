"""Track players' heads.
usage: python track.py episode_dir [id ...]
reads  episode_dir/tracks_in.json : {"source": "...mp4", "players": [ {...}, ... ]}
  mode "keys": anchors = [[t, head_x, head_top_y, (height)], ...] placed by hand (+ "snap": true on grass, "lerp":  true if occluded)
  default mode: anchors = rough body centres + "kit" colour ("red", "white", "blue", "any"), automatic silhouette  tracking
writes episode_dir/tracks.json {"id": [[t, head_x, head_top, height], ...]} and track_debug_<id>.jpg"""
import sys, os, json, cv2, numpy as np
ep = sys.argv[1]
cfg = json.load(open(os.path.join(ep, "tracks_in.json"), encoding="utf-8-sig"))
cap = cv2.VideoCapture(cfg["source"])
FPS = cap.get(cv2.CAP_PROP_FPS)
W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)); H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
_pos = [-10]
def frame(i):
    if i != _pos[0] + 1:
        cap.set(cv2.CAP_PROP_POS_FRAMES, i)
    _pos[0] = i
    return cap.read()[1]
def lerp(A, t):
    if t <= A[0][0]: return A[0][1:3]
    for a, b in zip(A, A[1:]):
        if a[0] <= t <= b[0]:
            u = (t - a[0]) / (b[0] - a[0]) if b[0] > a[0] else 0
            return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
    return A[-1][1:3]
K = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
def kit_mask(hsv, kit):
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    if kit == "red":
        m = (((h < 10) | (h > 160)) & (s > 80) & (v > 50))
    elif kit == "white":
        m = (v > 170) & (s < 60)
    elif kit == "blue":
        m = (h > 100) & (h < 130) & (s > 90) & (v > 60)
    else:
        m = ~((h > 30) & (h < 90) & (s > 50))
    return m.astype(np.uint8) * 255
def grass(hsv):
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    return (h > 28) & (h < 95) & (s > 45) & (v > 68)
def find(f, px, py, R, kit, hx_prev=None, lastH=60, top_prev=None):
    """Silhouette = non-grass pixels; the kit colour only picks WHICH silhouette."""
    x0, y0 = int(max(0, px - R)), int(max(0, py - R * 1.4)); x1, y1 = int(min(W, px + R)), int(min(H, py + R))
    crop = f[y0:y1, x0:x1]
    if crop.size == 0: return None
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    ng = (~grass(hsv)).astype(np.uint8) * 255
    ng = cv2.morphologyEx(ng, cv2.MORPH_OPEN, K)
    km = kit_mask(hsv, kit) > 0
    n, lab, st, cen = cv2.connectedComponentsWithStats(ng)
    best = None
    for k in range(1, n):
        if st[k][4] < 60: continue
        sel = lab == k
        ratio = km[sel].mean() if kit != "any" else 1
        if ratio < 0.06: continue
        d = (cen[k][0] + x0 - px) ** 2 + (cen[k][1] + y0 - py) ** 2
        if best is None or d < best[0]: best = (d, k)
    if best is None or best[0] > (R * 0.95) ** 2: return None
    k = best[1]; sel = lab == k
    hx = (hx_prev - x0) if hx_prev is not None else cen[k][0]
    w = max(6, lastH * 0.22)
    cols = slice(int(max(0, hx - w)), int(min(sel.shape[1], hx + w + 1)))
    rows = np.where(sel[:, cols].any(1))[0]
    if len(rows) == 0: return None
    if top_prev is not None:
        lim = top_prev - y0 - lastH * 0.18
        rows = rows[rows >= lim]
        if len(rows) == 0: return None
    top = rows[0]
    band = sel[top:top + max(4, int(lastH * 0.12)), int(max(0, hx - w * 1.6)):int(min(sel.shape[1], hx + w * 1.6 +  1))]
    ys, xs = np.where(band)
    head_x = xs.mean() + max(0, hx - w * 1.6) if len(xs) else hx
    bot = np.where(sel[:, cols].any(1))[0][-1]
    return head_x + x0, top + y0, max(10, bot - top)
def debug(pid, a, n=12):
    tiles = []
    for q in np.linspace(0, len(a) - 1, n).astype(int):
        t, x, y, h = a[q][:4]; f = frame(int(round(t * FPS))).copy(); x, y, h = int(x), int(y), int(h)
        cv2.line(f, (x - 12, y), (x + 12, y), (0, 255, 255), 1); cv2.circle(f, (x, y - 8), 3, (0, 0, 255), -1)
        c = f[max(0, y - 60):y + 90, max(0, x - 75):x + 75]
        c = cv2.copyMakeBorder(c, 0, 150 - c.shape[0], 0, 150 - c.shape[1], 0)
        c = cv2.resize(c, (300, 300), interpolation=cv2.INTER_CUBIC)
        cv2.putText(c, f"{t:.2f}", (4, 18), 0, 0.55, (0, 255, 255), 2); tiles.append(c)
    rows = [np.hstack(tiles[i:i + 6]) for i in range(0, len(tiles), 6)]
    cv2.imwrite(os.path.join(ep, f"track_debug_{pid}.jpg"), np.vstack(rows))
def snap_key(t, x, y, h):
    """Refine a rough head-top key onto the top of the non-grass silhouette (grass backgrounds only)."""
    f = frame(int(round(t * FPS)))
    R = int(max(30, h * 0.45))
    x0, y0 = int(max(0, x - R)), int(max(0, y - R)); x1, y1 = int(min(W, x + R)), int(min(H, y + R + h * 0.4))
    hsv = cv2.cvtColor(f[y0:y1, x0:x1], cv2.COLOR_BGR2HSV)
    ng = (~grass(hsv)).astype(np.uint8) * 255
    ng = cv2.morphologyEx(ng, cv2.MORPH_OPEN, K)
    n, lab, st, cen = cv2.connectedComponentsWithStats(ng)
    px, py = int(x - x0), int(min(y1 - y0 - 1, y - y0 + h * 0.2))
    best = None
    for k in range(1, n):
        if st[k][4] < 40: continue
        ys, xs = np.where(lab == k)
        d = np.min((xs - px) ** 2 + (ys - py) ** 2)
        if best is None or d < best[0]: best = (d, k)
    if best is None or best[0] > (h * 0.3) ** 2: return x, y
    sel = lab == best[1]
    band = slice(int(max(0, px - h * 0.18)), int(min(sel.shape[1], px + h * 0.18)))
    rows = np.where(sel[:, band].any(1))[0]
    rows = rows[rows >= py - h * 0.35]
    if not len(rows): return x, y
    top = rows[0]
    ys, xs = np.where(sel[top:top + max(3, int(h * 0.08)), band])
    nx = (xs.mean() + band.start + x0) if len(xs) else x
    return float(nx), float(top + y0)
def keys_track(A, Hpx):
    """Between two hand keys: template-match the head patch forward from the first key AND backward
    from the second, then cross-fade -> exact on every key, smooth in between, no drift."""
    def follow(i_from, i_to, x, y):
        step = 1 if i_to >= i_from else -1
        pw, ph = max(8, int(Hpx * 0.18)), max(10, int(Hpx * 0.28))
        S = max(8, int(Hpx * 0.16))
        if step == -1:
            cap.set(cv2.CAP_PROP_POS_FRAMES, i_to); fr = [cap.read()[1] for _ in range(i_from - i_to + 1)]; _pos[0] =  -10
            get = lambda i: fr[i - i_to]
        else:
            get = frame
        res = {i_from: (x, y)}
        prev = get(i_from)
        for i in range(i_from + step, i_to + step, step):
            cur = get(i)
            xi, yi = int(round(x)), int(round(y))
            tpl = prev[max(0, yi - 3):yi + ph, max(0, xi - pw):xi + pw]
            win = cur[max(0, yi - 3 - S):yi + ph + S, max(0, xi - pw - S):xi + pw + S]
            if tpl.size and win.shape[0] > tpl.shape[0] and win.shape[1] > tpl.shape[1]:
                r = cv2.matchTemplate(win, tpl, cv2.TM_CCOEFF_NORMED)
                _, mv, _, ml = cv2.minMaxLoc(r)
                if mv > 0.35:
                    x = ml[0] + max(0, xi - pw - S) + (xi - max(0, xi - pw)) + (x - xi)
                    y = ml[1] + max(0, yi - 3 - S) + (yi - max(0, yi - 3)) + (y - yi)
            res[i] = (x, y); prev = cur
        return res
    out = []
    for a, b in zip(A, A[1:]):
        ia, ib = int(round(a[0] * FPS)), int(round(b[0] * FPS))
        fw = follow(ia, ib, a[1], a[2]); bw = follow(ib, ia, b[1], b[2])
        for i in range(ia, ib + (1 if b is A[-1] else 0)):
            u = (i - ia) / max(1, ib - ia); u = u * u * (3 - 2 * u)
            ha = a[3] if len(a) > 3 else Hpx; hb = b[3] if len(b) > 3 else Hpx
            out.append([i / FPS, fw[i][0] * (1 - u) + bw[i][0] * u, fw[i][1] * (1 - u) + bw[i][1] * u, ha + (hb - ha)  * (i - ia) / max(1, ib - ia)])
    return out
out = json.load(open(os.path.join(ep, "tracks.json"))) if os.path.exists(os.path.join(ep, "tracks.json")) else {}
only = set(sys.argv[2:])
for P in cfg["players"]:
    if only and P["id"] not in only: continue
    if P.get("mode") == "keys":
        if P.get("snap"):
            A2 = []
            for k in P["anchors"]:
                hk = k[3] if len(k) > 3 else P.get("h", 80)
                nx, ny = snap_key(k[0], k[1], k[2], hk)
                print(f"  snap {P['id']} t={k[0]}: ({k[1]},{k[2]}) -> ({nx:.0f},{ny:.0f})")
                A2.append([k[0], nx, ny] + list(k[3:]))
            P["anchors"] = A2
        if P.get("lerp"):
            A = P["anchors"]; i0, i1 = int(round(A[0][0] * FPS)), int(round(A[-1][0] * FPS))
            rows = []
            for i in range(i0, i1 + 1):
                t = i / FPS; xy = lerp(A, t)
                hs = [k[3] if len(k) > 3 else P.get("h", 80) for k in A]
                rows.append([t, xy[0], xy[1], float(np.interp(t, [k[0] for k in A], hs))])
            a = np.array(rows, dtype=float)
        else:
            a = np.array(keys_track(P["anchors"], P.get("h", 80)), dtype=float)
        for col_ in (1, 2):
            a[:, col_] = np.convolve(np.pad(a[:, col_], 2, mode="edge"), np.ones(5) / 5, "valid")
        out[P["id"]] = [[round(r[0], 4), round(r[1], 1), round(r[2], 1), round(r[3], 1)] for r in a]
        a = np.hstack([a, np.ones((len(a), 1))]); print(P["id"], len(a), "frames (keys)")
        debug(P["id"], a); continue
    A = P["anchors"]; R = P.get("r", 70); kit = P.get("kit", "any"); pull = P.get("pull", 0.25)
    i0, i1 = int(round(A[0][0] * FPS)), int(round(A[-1][0] * FPS))
    raw = []; prev = None; lastH = P.get("h", 60); hxp = None; topp = None
    for i in range(i0, i1 + 1):
        t = i / FPS; ax, ay = lerp(A, t)
        px, py = (prev if prev else (ax, ay))
        px, py = px + (ax - px) * pull, py + (ay - py) * pull
        f = frame(i)
        r = find(f, px, py, R, kit, hxp, lastH, topp)
        if r:
            cx, top, h = r; lastH = 0.85 * lastH + 0.15 * min(h, lastH * 1.3); hxp = cx; topp = top
            prev = (cx, top + lastH * 0.45)
            raw.append([t, cx, top, lastH, 1])
        else:
            prev = (px, py)
            raw.append([t, px, py - lastH * 0.45, lastH, 0])
    a = np.array(raw, dtype=float)
    for c in (1, 2, 3):
        x = a[:, c]
        med = np.array([np.median(x[max(0, j - 4):j + 5]) for j in range(len(x))])
        k = 9
        a[:, c] = np.convolve(np.pad(med, k // 2, mode="edge"), np.ones(k) / k, "valid")
    a[:, 2] += P.get("head_dy", 0)
    out[P["id"]] = [[round(r[0], 4), round(r[1], 1), round(r[2], 1), round(r[3], 1)] for r in a]
    print(P["id"], len(a), "frames, detected", int(a[:, 4].sum()))
    debug(P["id"], a)
json.dump(out, open(os.path.join(ep, "tracks.json"), "w"))
