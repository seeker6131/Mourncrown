#!/usr/bin/env python3
"""island_pose.py <repo> <sex> <outfit.zip> <pose> <group> <dir> <order> <out_dir> [key=folder ...]
A pose of the island (surf: facing west, east is the mirror; drink: facing the camera) in the game's 48x64 frames,
made the way tools/mine_pose.py makes the pickaxe swing. order: which of PixelLab's frames, in what order
(e.g. 3,4,5,6,5,4 is the crouched sway on the board, played in a loop).
- the body: PixelLab's bare frames of the pose, placed on the game frame the way PixelLab's standing rotation of that
  direction lines up with the game's standing frame
- pieces PixelLab dressed on the pose (key=folder, the swim tops and bottoms): their layers, placed the same way
- head pieces (hair, hat, glasses) and back pieces (wings, capes) of this sex: their own generated standing west frame,
  moved with the head of each frame (found by matching the standing head on the frame; the shoulders go
  with it, a chest match would follow the arms, which move).
  No pixel is drawn: generated ones are moved.
Writes characters_base_<sex>_<pose>_<dir>.png and <item>_<pose>_<dir>.png into out_dir, prints HEAD_AT for avatar.gd.
Shoes are not needed: everyone is barefoot on the island.
GROW=24,16 (environment): every frame of the pose that much wider (the feet still in the middle) and taller at the
bottom (the top stays where it was) than the piece's own frame, so pieces moved far with the head (a cape's hem, wings)
stay whole. For the reclined pose on a sun lounger, which reaches further across and lower than a standing body; the
game reads the frames the same way (avatar.gd POSE_GROW)."""
import io, json, os, sys, zipfile
from PIL import Image

repo, sex, zp, pose, group, fdir, order, out = sys.argv[1:9]
order = [int(x) for x in order.split(",")]
pairs = [a.split("=", 1) for a in sys.argv[9:]]
z = zipfile.ZipFile(zp)
names = z.namelist()
S = os.path.join(repo, "assets/sprites/")
UP = 0                      # these poses were made on the rotation canvas itself (68x68)
GX, DN = [int(v) for v in os.environ.get("GROW", "0,0").split(",")]
CW, CH = 48 + GX, 64 + DN
P = GX // 2                 # the 48 px wide game frame's place in the wider one


def img(n):
    return Image.open(io.BytesIO(z.read(n))).convert("RGBA")


def frames(prefix):
    g = sorted(n for n in names if n.startswith(prefix + "/animations/") and ("-%s/%s/" % (group, fdir)) in n)
    fr = [img(n) for n in g]
    return [fr[i] for i in order] if len(fr) > max(order) else []


def offset(bare, game):
    """where the PixelLab frame's (0,0) lands in the game frame: the best match of the opaque pixels"""
    ga = [a > 0 for a in game.getchannel("A").getdata()]
    gb, bb = game.getbbox(), bare.getbbox()
    best = None
    for dx in range(gb[0] - bb[0] - 4, gb[0] - bb[0] + 5):
        for dy in range(gb[3] - bb[3] - 4, gb[3] - bb[3] + 5):
            c = Image.new("RGBA", game.size)
            c.paste(bare, (dx, dy), bare)
            diff = sum(1 for a, b in zip(c.getchannel("A").getdata(), ga) if (a > 0) != b)
            if best is None or diff < best[0]:
                best = (diff, dx, dy)
    return best[1], best[2]


def place(f, o):
    c = Image.new("RGBA", (CW, CH))
    c.paste(f, (o[0], o[1] - UP), f)
    return c


idle = Image.open(S + "characters/characters_base_%s_idle_%s.png" % (sex, fdir)).convert("RGBA").crop((-P, 0, 48 + P, CH))
o = offset(img("bare/rotations/%s.png" % fdir), idle)
print("rotation -> game offset", o)
base = [place(f, o) for f in frames("bare")]
if len(base) != len(order):
    sys.exit("expected %d frames, got %d" % (len(order), len(base)))
for i, f in enumerate(base):
    lost = sum(1 for a in frames("bare")[i].getchannel("A").getdata() if a) - sum(1 for a in f.getchannel("A").getdata() if a)
    if lost:
        print("  base frame %d loses %d px at the frame edge" % (i, lost))


def sheet(cells, W=48, H=64):
    s = Image.new("RGBA", (W * len(cells), H))
    for i, c in enumerate(cells):
        s.paste(c, (i * W, 0))
    return s


sheet(base, CW, CH).save(os.path.join(out, "characters_base_%s_%s_%s.png" % (sex, pose, fdir)))

# ---- the pieces PixelLab dressed on the pose
for key, folder in pairs:
    pre = [n.split("/")[0] + "/" + n.split("/")[1] for n in names if n.startswith("items/" + folder)]
    if not pre:
        print("MISSING", key, folder)
        continue
    fr = frames(pre[0])
    if len(fr) != len(order):
        print("FRAME COUNT", key, len(fr))
        continue
    sheet([place(f, o) for f in fr], CW, CH).save(os.path.join(out, "%s_%s_%s.png" % (key, pose, fdir)))
    print("dressed", key)


# ---- head and back pieces follow the body
def head_box(fr):
    """the standing frame's head: from the top of the body down to the narrowest row of the neck"""
    a = fr.getchannel("A")
    rows = [[x for x in range(fr.width) if a.getpixel((x, y)) > 0] for y in range(fr.height)]
    top = next(y for y in range(fr.height) if rows[y])
    widths = [(max(r) - min(r) + 1) if r else 0 for r in rows]
    neck = min(range(top + 10, top + 24), key=lambda y: widths[y])
    xs = [x for y in range(top, neck) for x in rows[y]]
    return min(xs), top, max(xs) + 1, neck


def match(tpl, box, fr, rng=16):
    x0, y0, x1, y1 = box
    tp, fp = tpl.load(), fr.load()
    best = None
    for dy in range(-rng, rng + 1):
        for dx in range(-rng, rng + 1):
            cost = 0
            for y in range(y0, y1):
                for x in range(x0, x1):
                    px, py = x + dx, y + dy
                    t = tp[x, y]
                    f = fp[px, py] if 0 <= px < fr.width and 0 <= py < fr.height else (0, 0, 0, 0)
                    if t[3] > 0:
                        cost += 765 if f[3] == 0 else abs(t[0] - f[0]) + abs(t[1] - f[1]) + abs(t[2] - f[2])
                    elif f[3] > 0:
                        cost += 120
            if best is None or cost < best[0] or (cost == best[0] and abs(dx) + abs(dy) < abs(best[1]) + abs(best[2])):
                best = (cost, dx, dy)
    return best[1], best[2]


head = [match(idle, head_box(idle), f) for f in base]
print("head", head)
print('\t"%s_%s_%s": [%s],' % (sex, pose, fdir, ", ".join("Vector2(%d, %d)" % h for h in head)))
m = json.load(open(os.path.join(repo, "assets/manifest.json")))
done = {k for k, _ in pairs}
for e in m["assets"]:
    if e.get("layer_of") != "characters_base_" + sex or not e["id"].endswith("_idle"):
        continue
    key = e["id"][:-5]
    slot = e.get("slot", "")
    if slot not in ("hair", "hat", "glasses", "back") or key in done:
        continue
    W, H = e.get("frame_size", [48, 64])
    src = Image.open(os.path.join(repo, e["files"][fdir]["path"])).convert("RGBA").crop((0, 0, W, H))
    cells = []
    OW = W + GX
    for dx, dy in head:
        c = Image.new("RGBA", (OW, H + DN))
        c.paste(src, (dx + (OW - W) // 2, dy), src)
        cells.append(c)
    sheet(cells, OW, H + DN).save(os.path.join(out, "%s_%s_%s.png" % (key, pose, fdir)))
    print("follows the head:", key, W, H)
