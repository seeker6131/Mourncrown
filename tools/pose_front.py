#!/usr/bin/env python3
"""pose_front.py <repo> [--check]: the arms and the pickaxe in front of the hair, hats and glasses.

In the pickaxe swing (tools/mine_pose.py) the hair, hats and glasses are the standing pictures moved with the head.
In the first frames the arms lift the pickaxe over the head, in front of the face: a piece drawn on top of the body
would hide the arms and the handle there. The head in those frames is the standing head moved by HEAD_AT (the same
pixels), so every body pixel above the neck that is not the standing head's is the arm, the hand or the pickaxe:
those pixels are cleared from the head pieces' frames, and the body's own arm shows in front of the hair.
Nothing is drawn: generated pixels are only taken away where the generated arm is in front of them.
Run it after mine_pose.py (it is safe to run again). --check: print what would change, change nothing."""
import json, os, re, sys
from PIL import Image

repo = sys.argv[1]
check = "--check" in sys.argv
S = repo + "/assets/sprites/"
# (sex, pose_dir): the frames whose arms are over the head
FRONT = {("male", "mine_west"): [0, 1], ("female", "mine_west"): [0, 1]}
HEAD_PIECES = ("hair_", "hat_", "glasses_")
SAME = 40          # the standing head's pixel, give or take the colour steps of the art

src = open(repo + "/scripts/avatar.gd").read()
def head_at(key):
    m = re.search(r'"%s": \[(.*?)\]' % key, src)
    return [(int(a), int(b)) for a, b in re.findall(r"Vector2\((-?\d+), (-?\d+)\)", m.group(1))]

frame_size = {}
for a in json.load(open(repo + "/assets/manifest.json"))["assets"]:
    if a.get("frame_size") and a["id"].endswith("_idle"):
        frame_size[a["id"][:-5]] = tuple(a["frame_size"])

def neck_row(idle):
    """the narrowest row under the head of the standing body: the neck"""
    best, row = 99, 0
    for y in range(26, 40):
        n = sum(1 for x in range(48) if idle.getpixel((x, y))[3] >= 128)
        if 0 < n < best:
            best, row = n, y
    return row

total = 0
for (sex, pd), frames in FRONT.items():
    pose, d = pd.split("_")
    body = Image.open(S + "characters/characters_base_%s_%s.png" % (sex, pd)).convert("RGBA")
    idle = Image.open(S + "characters/characters_base_%s_idle_%s.png" % (sex, d)).convert("RGBA").crop((0, 0, 48, 64))
    heads = head_at("%s_%s" % (sex, pd))
    neck = neck_row(idle)
    masks = {}
    for f in frames:
        fr = body.crop((f * 48, 0, f * 48 + 48, 64))
        dx, dy = heads[f]
        m = set()
        for y in range(neck + dy):
            for x in range(48):
                p = fr.getpixel((x, y))
                if p[3] < 128:
                    continue
                q = idle.getpixel((x - dx, y - dy)) if 0 <= x - dx < 48 and 0 <= y - dy < 64 else (0, 0, 0, 0)
                if q[3] < 128 or sum(abs(p[i] - q[i]) for i in range(3)) >= SAME:
                    m.add((x, y))
        masks[f] = m
    for fn in sorted(os.listdir(S + "outfit")):
        if not fn.endswith("_%s.png" % pd) or not fn.startswith(HEAD_PIECES):
            continue
        item = fn[: -len("_%s.png" % pd)]
        fw, fh = frame_size.get(item, (48, 64))
        im = Image.open(S + "outfit/" + fn).convert("RGBA")
        px = im.load()
        n = 0
        for f, m in masks.items():
            if (f + 1) * fw > im.width:
                continue
            for (bx, by) in m:
                x, y = f * fw + bx + (fw - 48) // 2, by + (fh - 64)
                if 0 <= y < im.height and px[x, y][3] > 0:
                    px[x, y] = (0, 0, 0, 0)
                    n += 1
        if n:
            total += n
            print("%s: %d pixels behind the arms" % (fn, n))
            if not check:
                im.save(S + "outfit/" + fn)
print("pose_front: %d pixels %s" % (total, "would change" if check else "cleared"))
