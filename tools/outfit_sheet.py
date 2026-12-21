#!/usr/bin/env python3
"""outfit_sheet.py <repo> <sex> <out.png> <dir_or_repo:item:W> ...: each row = one outfit on the base in every pose/frame"""
import sys
from PIL import Image
repo, sex, out = sys.argv[1:4]
rows = []
POSES = [("idle", "south"), ("idle", "west"), ("idle", "north"), ("walk", "south"), ("walk", "west"), ("walk", "north"), ("wave", "south"), ("sit", "west")]
CW = 64
for spec in sys.argv[4:]:
    parts = spec.split(":")      # src:item[,item...]  each item may be item@W
    src, items = parts[0], parts[1].split(",")
    cells = []
    for pose, d in POSES:
        b = Image.open("%s/assets/sprites/characters/characters_base_%s_%s_%s.png" % (repo, sex, pose, d)).convert("RGBA")
        n = b.width // 48
        for i in range(n):
            c = Image.new("RGBA", (CW, 64), (90, 100, 130, 255) if (len(cells) // 1) % 2 == 0 else (100, 110, 140, 255))
            lay = []
            for it in items:
                nm, W = (it.split("@") + ["48"])[:2]; W = int(W)
                p = ("%s/assets/sprites/outfit" % repo if src == "repo" else src) + "/%s_%s_%s.png" % (nm, pose, d)
                try: im = Image.open(p).convert("RGBA")
                except Exception: continue
                fr = im.crop((i * W, 0, i * W + W, 64)) if im.width >= (i + 1) * W else im.crop((0, 0, W, 64))
                lay.append((nm, fr, W))
            back = [l for l in lay if l[0].startswith(("wings", "cape"))]
            front = [l for l in lay if not l[0].startswith(("wings", "cape"))]
            def put(l): c.alpha_composite(l[1], ((CW - l[2]) // 2, 0))
            if d != "north":
                for l in back: put(l)
            c.alpha_composite(b.crop((i * 48, 0, i * 48 + 48, 64)), ((CW - 48) // 2, 0))
            for l in front: put(l)
            if d == "north":
                for l in back: put(l)
            cells.append(c)
    row = Image.new("RGBA", (CW * len(cells), 64))
    for i, c in enumerate(cells): row.paste(c, (i * CW, 0))
    rows.append(row)
sh = Image.new("RGBA", (max(r.width for r in rows), 66 * len(rows)), (30, 30, 40, 255))
for i, r in enumerate(rows): sh.paste(r, (0, i * 66))
sh = sh.resize((sh.width * 2, sh.height * 2), Image.NEAREST)
sh.save(out); print("saved", out, sh.size)
