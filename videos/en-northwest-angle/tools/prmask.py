"""PR Sentinel patch -> RGBA PNG with ocean made transparent (soft), plus a finer GIBS sea patch around PR."""
import os, io, json, urllib.request, numpy as np
from PIL import Image, ImageFilter
M = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "map")
a = np.asarray(Image.open(os.path.join(M, "pr.jpg")).convert("RGB")).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = .3 * r + .59 * g + .11 * b
ocean = ((b > r + 6) & (b >= g - 4) & (lum < 95)) | (lum < 28)
m = Image.fromarray((~ocean * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(6))
rgba = Image.fromarray(a.astype(np.uint8)).convert("RGBA"); rgba.putalpha(m)
rgba.save(os.path.join(M, "pr.png"), optimize=True)
G = ("https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0"
     "&LAYERS=BlueMarble_ShadedRelief_Bathymetry&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg")
w, e, s, n, ppd = -69.5, -63.5, 16.5, 20.5, 300
img = Image.open(io.BytesIO(urllib.request.urlopen(G.format(s=s, w=w, n=n, e=e, W=int((e - w) * ppd), H=int((n - s) * ppd)), timeout=120).read())).convert("RGB")
img.save(os.path.join(M, "prsea.jpg"), quality=86)
meta = json.load(open(os.path.join(M, "meta.json")))
meta["prsea"] = dict(w=w, e=e, s=s, n=n, W=img.size[0], H=img.size[1])
json.dump(meta, open(os.path.join(M, "meta.json"), "w"), indent=1)
print("ok", rgba.size, img.size)
