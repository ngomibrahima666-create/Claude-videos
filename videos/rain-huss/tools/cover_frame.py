# tools/cover_frame.py — makes cover/frame/ = a copy of the project with captions and bubbles hidden,
# so `npx hyperframes snapshot cover/frame --at <t>` gives a clean frame for the thumbnails.
import shutil, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = os.path.join(R, "cover", "frame")
shutil.rmtree(F, ignore_errors=True); os.makedirs(F)
shutil.copytree(os.path.join(R, "assets"), os.path.join(F, "assets"))
for f in ["hyperframes.json", "meta.json", "package.json"]:
    if os.path.exists(os.path.join(R, f)): shutil.copy(os.path.join(R, f), F)
s = open(os.path.join(R, "index.html"), encoding="utf8").read().replace("</style>", "#caps,#bubbles{display:none!important}</style>", 1)
open(os.path.join(F, "index.html"), "w", encoding="utf8").write(s)
print("cover/frame ready")
