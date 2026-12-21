#!/usr/bin/env python3
"""outfit_export.py <zip> <sex> <repo> <out_dir> key=folderprefix ...
Lines the PixelLab outfit layers up with the game's base frames (feet y=54, centre x=24 of a 48x64 frame) and writes
<key>_{idle,walk,wave,sit}_<dir>.png. Pieces wider than 48 px (wings) get a wider frame, centre kept in the middle."""
import io, sys, zipfile, json
from PIL import Image
zp, sex, repo, out = sys.argv[1:5]
pairs = [a.split("=", 1) for a in sys.argv[5:]]
z = zipfile.ZipFile(zp)
names = z.namelist()
def img(n): return Image.open(io.BytesIO(z.read(n))).convert("RGBA")
GROUP = {"male": {"walk": "4fbef81c", "wave": "c544cd02", "sit": "d6d2d062"},
         "female": {"walk": "27b6bac2", "wave": "a3771052", "sit": "cb3a8e6e"}}[sex]
POSES = [("idle", "south"), ("idle", "west"), ("idle", "north"), ("walk", "south"), ("walk", "west"), ("walk", "north"),
         ("wave", "south"), ("sit", "west")]
import os
if os.path.exists("%s/assets/sprites/characters/characters_base_%s_idle_east.png" % (repo, sex)):
    POSES.append(("idle", "east"))      # the female's east rotation is its own file (kept like the older pieces)
def frames_of(prefix, pose, d):
    if pose == "idle":
        n = "%s/rotations/%s.png" % (prefix, d)
        return [img(n)] if n in names else []
    g = [n for n in names if n.startswith(prefix + "/animations/") and ("-%s/" % GROUP[pose]) in n and ("/%s/" % d) in n]
    return [img(n) for n in sorted(g)]
def base_frames(pose, d):
    im = Image.open("%s/assets/sprites/characters/characters_base_%s_%s_%s.png" % (repo, sex, pose, d)).convert("RGBA")
    return [im.crop((i * 48, 0, i * 48 + 48, 64)) for i in range(im.width // 48)]
def offset(bare, game):
    """where the PixelLab frame's (0,0) lands in the game frame: best alpha match"""
    ga = game.getchannel("A").point(lambda v: 255 if v > 0 else 0)
    gb = ga.getbbox()
    bb = bare.getchannel("A").point(lambda v: 255 if v > 0 else 0).getbbox()
    best = None
    cx, cy = gb[0] - bb[0], gb[3] - bb[3]
    for dx in range(cx - 4, cx + 5):
        for dy in range(cy - 4, cy + 5):
            c = Image.new("RGBA", (48, 64))
            c.paste(bare, (dx, dy), bare)
            diff = sum(1 for a, b in zip(c.getchannel("A").getdata(), game.getchannel("A").getdata()) if (a > 0) != (b > 0))
            if best is None or diff < best[0]:
                best = (diff, dx, dy)
    return best
offs = {}
for pose, d in POSES:
    bare, game = frames_of("bare", pose, d), base_frames(pose, d)
    if len(bare) != len(game):
        print("FRAMES DIFFER", pose, d, len(bare), len(game)); sys.exit(1)
    offs[(pose, d)] = [offset(b, g) for b, g in zip(bare, game)]
    bad = [o for o in offs[(pose, d)] if o[0] > 0]
    print("base %s %s: %d frames, offsets %s%s" % (pose, d, len(bare), sorted(set((o[1], o[2]) for o in offs[(pose, d)])), "  MISMATCH %s" % bad if bad else ""))
report = {}
for key, folder in pairs:
    prefix = [n.split("/")[0] + "/" + n.split("/")[1] for n in names if n.startswith("items/" + folder)][0]
    lay = {}
    half, top, bottom = 24, 0, 64
    for pose, d in POSES:
        fr = frames_of(prefix, pose, d)
        if not fr:
            print("MISSING", key, pose, d); continue
        if len(fr) != len(offs[(pose, d)]):
            print("FRAME COUNT", key, pose, d, len(fr)); continue
        lay[(pose, d)] = fr
        for f, o in zip(fr, offs[(pose, d)]):
            bb = f.getbbox()
            if bb:
                half = max(half, 24 - (bb[0] + o[1]), bb[2] + o[1] - 24)
                top, bottom = min(top, bb[1] + o[2]), max(bottom, bb[3] + o[2])
    W = 48 if half <= 24 else (half + 1) // 2 * 4    # wider frames stay a multiple of 4, centre in the middle
    pad = W // 2 - 24
    up = (-top + 3) // 4 * 4 if top < 0 else 0      # taller (horns, a halo): room above, the feet stay 10 px from the bottom
    H = 64 + up
    lost = 0
    for (pose, d), fr in lay.items():
        sheet = Image.new("RGBA", (W * len(fr), H))
        cells = []
        for i, (f, o) in enumerate(zip(fr, offs[(pose, d)])):
            c = Image.new("RGBA", (W, H))
            c.paste(f, (o[1] + pad, o[2] + up), f)
            lost += sum(1 for a in f.getchannel("A").getdata() if a > 0) - sum(1 for a in c.getchannel("A").getdata() if a > 0)
            cells.append(c)
        if (pose, d) == ("walk", "south"):   # the bad walk frames fixed by hand on the body (generation_log 2026-12-17)
            bad, good = (2, 6) if sex == "male" else (6, 2)
            cells[bad] = cells[good].transpose(Image.FLIP_LEFT_RIGHT)
        for i, c in enumerate(cells):
            sheet.paste(c, (i * W, 0))
        sheet.save("%s/%s_%s_%s.png" % (out, key, pose, d))
    report[key] = {"width": W, "height": H, "poses": len(lay), "lost_px": lost, "top": top, "bottom": bottom}
    print(key, report[key])
json.dump(report, open("%s/_report_%s.json" % (out, sex), "w"), indent=1)
