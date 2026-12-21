#!/usr/bin/env python3
"""outfit_rigid_walk.py <repo> <sex> <dir> <item> <W>: walking frames for a back piece from its own standing frames.
PixelLab's walk dressing kept losing the big wings (half wings, empty frames), so each walking frame uses the
piece's generated standing frame for that direction, moved with the body: the base's walking frame is matched to
its standing frame (head and chest) and the piece follows it. No pixel is drawn, the generated ones are moved."""
import sys
from PIL import Image
repo, sex, d, item, W = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5])
B = "%s/assets/sprites/characters/characters_base_%s_%%s_%%s.png" % (repo, sex)
def alpha_set(im, rows):
    return {(x, y) for y in range(*rows) for x in range(im.width) if im.getpixel((x, y))[3] > 0}
for fdir in ["south", "west", "north"]:
    idle = Image.open(B % ("idle", fdir)).convert("RGBA").crop((0, 0, 48, 64))
    walk = Image.open(B % ("walk", fdir)).convert("RGBA")
    n = walk.width // 48
    ref = alpha_set(idle, (8, 44))
    piece = Image.open("%s/%s_idle_%s.png" % (d, item, fdir)).convert("RGBA")
    H = piece.height
    out = Image.new("RGBA", (W * n, H))
    shifts = []
    for i in range(n):
        f = walk.crop((i * 48, 0, i * 48 + 48, 64))
        cur = alpha_set(f, (8, 44))
        best = None
        for dx in range(-3, 4):
            for dy in range(-3, 4):
                moved = {(x + dx, y + dy) for (x, y) in ref}
                s = len(moved & cur) / len(moved | cur)
                if best is None or s > best[0] or (s == best[0] and abs(dx) + abs(dy) < abs(best[1]) + abs(best[2])):
                    best = (s, dx, dy)
        shifts.append(best[1:])
        cell = Image.new("RGBA", (W, H))
        cell.paste(piece, (best[1], best[2]), piece)
        lost = sum(1 for a in piece.getchannel("A").getdata() if a) - sum(1 for a in cell.getchannel("A").getdata() if a)
        if lost:
            print("  frame %d loses %d px at the edge" % (i, lost))
        out.paste(cell, (i * W, 0))
    out.save("%s/%s_walk_%s.png" % (d, item, fdir))
    print(item, fdir, shifts)
