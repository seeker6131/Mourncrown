#!/usr/bin/env python3
"""mine_pose.py <repo> <sex> <outfit.zip> <group> <out_dir> [key=folder ...]
The pickaxe swing in the cave (7 frames, facing west; east is the mirror) in the game's 48x64 frames.
- the body: PixelLab's bare swing frames, placed on the game frame the way PixelLab's standing west rotation lines
  up with the game's standing west frame (the swing canvas is the rotation canvas with 10 px more above it)
- pieces PixelLab dressed on the swing (key=folder, tops, bottoms, shoes): their layers, placed the same way
- head pieces (hair, hat, glasses) and back pieces (wings, capes) of this sex: their own generated standing west frame,
  moved with the head of each swing frame (found by matching the standing head on the swing frame; the shoulders go
  with it, a chest match would follow the arms, which swing).
  No pixel is drawn: generated ones are moved.
Writes characters_base_<sex>_mine_west.png and <item>_mine_west.png into out_dir, prints HEAD_AT for avatar.gd."""
import io, json, os, sys, zipfile
from PIL import Image

repo, sex, zp, group, out = sys.argv[1:6]
pairs = [a.split("=", 1) for a in sys.argv[6:]]
z = zipfile.ZipFile(zp)
names = z.namelist()
S = os.path.join(repo, "assets/sprites/")
UP = 10                     # the swing canvas (68x88) has this many rows above the rotation canvas (68x68)


def img(n):
    return Image.open(io.BytesIO(z.read(n))).convert("RGBA")


def swing(prefix):
    g = sorted(n for n in names if n.startswith(prefix + "/animations/") and ("-%s/west/" % group) in n)
    return [img(n) for n in g]


def offset(bare, game):
    """where the PixelLab frame's (0,0) lands in the game frame: the best match of the opaque pixels"""
    ga = [a > 0 for a in game.getchannel("A").getdata()]
    gb, bb = game.getbbox(), bare.getbbox()
    best = None
    for dx in range(gb[0] - bb[0] - 4, gb[0] - bb[0] + 5):
        for dy in range(gb[3] - bb[3] - 4, gb[3] - bb[3] + 5):
            c = Image.new("RGBA", (48, 64))
            c.paste(bare, (dx, dy), bare)
            diff = sum(1 for a, b in zip(c.getchannel("A").getdata(), ga) if (a > 0) != b)
            if best is None or diff < best[0]:
                best = (diff, dx, dy)
    return best[1], best[2]


def place(f, o):
    c = Image.new("RGBA", (48, 64))
    c.paste(f, (o[0], o[1] - UP), f)
    return c


idle = Image.open(S + "characters/characters_base_%s_idle_west.png" % sex).convert("RGBA").crop((0, 0, 48, 64))
o = offset(img("bare/rotations/west.png"), idle)
print("rotation -> game offset", o)
base = [place(f, o) for f in swing("bare")]
if len(base) != 7:
    sys.exit("expected 7 swing frames, got %d" % len(base))
for i, f in enumerate(base):
    lost = sum(1 for a in swing("bare")[i].getchannel("A").getdata() if a) - sum(1 for a in f.getchannel("A").getdata() if a)
    if lost:
        print("  base frame %d loses %d px at the frame edge" % (i, lost))


def sheet(cells, W=48, H=64):
    s = Image.new("RGBA", (W * len(cells), H))
    for i, c in enumerate(cells):
        s.paste(c, (i * W, 0))
    return s


sheet(base).save(os.path.join(out, "characters_base_%s_mine_west.png" % sex))

# ---- the pieces PixelLab dressed on the swing
for key, folder in pairs:
    pre = [n.split("/")[0] + "/" + n.split("/")[1] for n in names if n.startswith("items/" + folder)]
    if not pre:
        print("MISSING", key, folder)
        continue
    fr = swing(pre[0])
    if len(fr) != 7:
        print("FRAME COUNT", key, len(fr))
        continue
    sheet([place(f, o) for f in fr]).save(os.path.join(out, "%s_mine_west.png" % key))
    print("dressed", key)


# ---- head and back pieces follow the body
def head_box(fr):
    """the standing frame's head: from the top of the body down to the narrowest row of the neck"""
    a = fr.getchannel("A")
    rows = [[x for x in range(48) if a.getpixel((x, y)) > 0] for y in range(64)]
    top = next(y for y in range(64) if rows[y])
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
                    f = fp[px, py] if 0 <= px < 48 and 0 <= py < 64 else (0, 0, 0, 0)
                    if t[3] > 0:
                        cost += 765 if f[3] == 0 else abs(t[0] - f[0]) + abs(t[1] - f[1]) + abs(t[2] - f[2])
                    elif f[3] > 0:
                        cost += 120
            if best is None or cost < best[0] or (cost == best[0] and abs(dx) + abs(dy) < abs(best[1]) + abs(best[2])):
                best = (cost, dx, dy)
    return best[1], best[2]


head = [match(idle, head_box(idle), f) for f in base]
print("head", head)
print('\t"%s_mine_west": [%s],' % (sex, ", ".join("Vector2(%d, %d)" % h for h in head)))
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
    src = Image.open(os.path.join(repo, e["files"]["west"]["path"])).convert("RGBA").crop((0, 0, W, H))
    cells = []
    for dx, dy in head:
        c = Image.new("RGBA", (W, H))
        c.paste(src, (dx, dy), src)
        cells.append(c)
    sheet(cells, W, H).save(os.path.join(out, "%s_mine_west.png" % key))
    print("follows the head:", key, W, H)
