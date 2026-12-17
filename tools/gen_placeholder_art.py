#!/usr/bin/env python3
"""Draws the placeholder pixel art (no AI credits) for the systems that do not have generated art yet:
farm, animals, fish, items, park / fishing / VIP / suburb / jail zones.

Every colour comes from assets/palette.json and every sprite gets a 1 px dark outline,
so the placeholders match the generated art. Replace them later with PixelLab art of the same size.

Run:  python3 tools/gen_placeholder_art.py [--force]   (then tools/build_pixen_art.py for the PixelLab art)
"""
import json
import os
import random
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPR = os.path.join(ROOT, "assets", "sprites")
PAL = json.load(open(os.path.join(ROOT, "assets", "palette.json")))
random.seed(7)

# palette names
INK, D1, D2, G3, G4, W5, WH = "#1a1423", "#3b2d3f", "#5a4e5e", "#8a7f8a", "#c2b8bf", "#f2ece8", "#ffffff"
SK1, SK2, SK3, SK4, BR = "#ffe0c8", "#f6bfa0", "#d9906f", "#a8604a", "#6e3b33"
PK1, PK2, RD, RD2 = "#ffb3c6", "#ff7b8a", "#e84a5f", "#a8304a"
Y1, Y2, Y3, OR1, OR2 = "#ffe066", "#f4c430", "#c48a1c", "#ffb35c", "#f08a3c"
GR1, GR2, GR3, GR4, GR5 = "#c8f08a", "#7fd860", "#3fa54a", "#24704a", "#16463a"
BL1, BL2, BL3, BL4, BL5 = "#a8e4ff", "#5cbcf0", "#3a7fd0", "#2a4e9a", "#1e2e5e"
PU1, PU2, PU3, TE1, TE2 = "#d0b0ff", "#9a72e0", "#6a4aa8", "#6ee0c8", "#2fa89a"
WD1, WD2, WD3, WD4 = "#c89a6a", "#9a6a44", "#6a4630", "#42291f"


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


PAL_RGB = [rgb(c) for c in PAL]


def new(w, h):
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def c(h):
    return rgb(h) + (255,)


def outline(img, col=INK):
    """1 px outline (4-neighbour) around every opaque pixel."""
    w, h = img.size
    px = img.load()
    add = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] and px[nx, ny][:3] != rgb(col):
                    add.append((x, y))
                    break
    for p in add:
        px[p] = c(col)
    return img


def save(img, rel):
    path = os.path.join(SPR, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.path.exists(path) and "--force" not in os.sys.argv:
        return  # keep generated art; pass --force to redraw every placeholder
    # safety: snap every pixel to the palette, alpha 0/255
    px = img.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            r, g, b, a = px[x, y]
            if a < 128:
                px[x, y] = (0, 0, 0, 0)
                continue
            best = min(PAL_RGB, key=lambda p: (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2)
            px[x, y] = best + (255,)
    img.save(path)
    print("saved", rel, img.size)


def sheet(frames):
    w, h = frames[0].size
    out = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(f, (i * w, 0))
    return out


def ell(d, x0, y0, x1, y1, col):
    d.ellipse([x0, y0, x1, y1], fill=c(col))


def rect(d, x0, y0, x1, y1, col):
    d.rectangle([x0, y0, x1, y1], fill=c(col))


# ------------------------------------------------------------------ farm: plots
def plot(kind):
    img, d = new(30, 16)
    base = {"dry": (WD2, WD1, WD3), "wet": (WD3, WD2, WD4), "locked": (G3, G4, D2)}[kind]
    ell(d, 1, 1, 28, 14, base[0])
    # furrows
    for y in (5, 8, 11):
        d.line([(5, y), (24, y)], fill=c(base[2]))
        d.line([(6, y - 1), (23, y - 1)], fill=c(base[1]))
    if kind == "locked":
        # small padlock
        rect(d, 12, 6, 17, 11, Y2)
        d.line([(13, 5), (13, 3), (16, 3), (16, 5)], fill=c(D1))
        d.point((14, 8), fill=c(D1))
    return outline(img)


for k in ("dry", "wet", "locked"):
    save(plot(k), "farm/farm_plot_%s.png" % k)


# ------------------------------------------------------------------ farm: crops (5 frames 24x28: seed, sprout, grow, ready, wilted)
def leaf(d, x, y, dx, dy, col, col2):
    d.polygon([(x, y), (x + dx, y + dy - 2), (x + dx * 2, y + dy)], fill=c(col))
    d.line([(x, y), (x + dx * 2, y + dy)], fill=c(col2))


def crop_frames(kind):
    frames = []
    for stage in range(5):
        img, d = new(24, 28)
        wilt = stage == 4
        g1, g2, g3 = (Y2, Y3, WD2) if wilt else (GR2, GR3, GR4)
        if stage == 0:
            # seed mound with seeds
            ell(d, 7, 22, 16, 26, WD2)
            for x in (9, 12, 14):
                d.point((x, 23), fill=c(Y1))
        elif stage == 1:
            d.line([(12, 26), (12, 20)], fill=c(g2))
            leaf(d, 12, 20, -2, -1, GR1, g2)
            leaf(d, 12, 20, 2, -1, GR1, g2)
        else:
            tall = 18 if stage == 2 else 24
            top = 27 - tall if not wilt else 27 - 16
            if kind == "spinach":
                # water spinach: many long hollow stems with arrow leaves
                for sx in (8, 11, 14, 17):
                    tx = sx + (random.choice((-1, 1)) if not wilt else 3)
                    d.line([(12, 27), (tx, top + 3)], fill=c(g3))
                    if wilt:
                        d.polygon([(tx, top + 3), (tx + 4, top + 7), (tx + 1, top + 8)], fill=c(g1))
                    else:
                        d.polygon([(tx - 3, top + 4), (tx, top), (tx + 3, top + 4), (tx, top + 8)], fill=c(g1 if sx % 2 else g2))
            elif kind == "tomato":
                d.line([(12, 27), (12, top)], fill=c(g3))
                for yy in range(top + 2, 26, 5):
                    leaf(d, 12, yy, -3, -1, g1, g3)
                    leaf(d, 12, yy + 2, 3, -1, g2, g3)
                if stage == 3:
                    for (x, y) in ((7, top + 8), (16, top + 12), (9, top + 16)):
                        ell(d, x - 2, y - 2, x + 2, y + 2, RD)
                        d.point((x - 1, y - 1), fill=c(PK1))
                if wilt:
                    ell(d, 14, 22, 17, 25, RD2)
            elif kind == "carrot":
                # feathery top, orange shoulder when ready
                for sx in (8, 10, 12, 14, 16):
                    d.line([(12, 25), (sx + (3 if wilt else 0), top + (4 if wilt else 0))], fill=c(g2))
                    ell(d, sx - 1 + (3 if wilt else 0), top - 1 + (4 if wilt else 0), sx + 1 + (3 if wilt else 0), top + 1 + (4 if wilt else 0), g1)
                if stage >= 3:
                    d.polygon([(9, 24), (15, 24), (12, 27)], fill=c(OR2 if not wilt else WD2))
            elif kind == "corn":
                d.line([(12, 27), (12, top)], fill=c(g3))
                d.line([(11, 27), (11, top + 2)], fill=c(g2))
                for yy in range(top + 4, 26, 6):
                    d.line([(12, yy), (6, yy - 4 + (6 if wilt else 0))], fill=c(g2))
                    d.line([(12, yy + 2), (18, yy - 2 + (6 if wilt else 0))], fill=c(g1))
                if stage == 3:
                    ell(d, 13, top + 9, 16, top + 16, Y1)
                    d.line([(14, top + 8), (16, top + 6)], fill=c(Y3))
        frames.append(outline(img))
    return frames


CROPS = ["spinach", "tomato", "carrot", "corn"]
for k in CROPS:
    save(sheet(crop_frames(k)), "farm/farm_crop_%s.png" % k)

# pests / toxin overlays
img, d = new(12, 8)
for x, y in ((2, 3), (7, 2), (5, 5)):
    ell(d, x, y, x + 2, y + 2, D1)
    d.point((x + 1, y), fill=c(RD))
save(img, "farm/farm_fx_pests.png")
img, d = new(12, 10)
for x, y, r in ((1, 5, 3), (6, 2, 2), (8, 6, 2)):
    ell(d, x, y, x + r, y + r, PU2)
    d.point((x + 1, y + 1), fill=c(PU1))
save(outline(img), "farm/farm_fx_toxin.png")
img, d = new(8, 10)
d.polygon([(4, 0), (7, 6), (4, 9), (1, 6)], fill=c(BL2))
d.point((3, 5), fill=c(WH))
save(outline(img), "farm/farm_fx_water.png")


# ------------------------------------------------------------------ animals: 2-frame walk sheets, facing west
def legs(d, xs, y, h, col, f):
    for i, x in enumerate(xs):
        off = (1 if (i + f) % 2 else -1) if f >= 0 else 0
        d.line([(x + off, y), (x + off, y + h)], fill=c(col))


def chicken(f):
    img, d = new(22, 20)
    legs(d, (9, 12), 14, 4, OR2, f)
    ell(d, 5, 6, 18, 15, WH)          # body
    ell(d, 13, 4, 19, 11, G4)          # tail
    ell(d, 3, 1, 10, 8, WH)            # head
    d.polygon([(3, 4), (0, 5), (3, 6)], fill=c(OR1))  # beak
    rect(d, 5, 0, 7, 1, RD)            # comb
    d.point((5, 4), fill=c(INK))
    ell(d, 9, 9, 14, 12, W5)            # wing
    return outline(img)


def pig(f):
    img, d = new(32, 24)
    legs(d, (8, 12, 19, 23), 16, 5, SK4, f)
    ell(d, 5, 5, 28, 19, PK1)
    ell(d, 1, 6, 11, 15, PK1)
    ell(d, 0, 9, 4, 13, PK2)            # snout
    d.point((1, 11), fill=c(RD2)); d.point((3, 11), fill=c(RD2))
    d.polygon([(6, 6), (8, 2), (10, 6)], fill=c(PK2))  # ear
    d.point((5, 9), fill=c(INK))
    d.line([(28, 9), (30, 8), (30, 10)], fill=c(PK2))   # tail
    ell(d, 12, 8, 22, 12, "#ffe0c8")
    return outline(img)


def cow(f):
    img, d = new(42, 32)
    legs(d, (11, 15, 27, 31), 21, 7, D1, f)
    ell(d, 8, 7, 38, 24, WH)
    ell(d, 14, 9, 22, 16, D1)           # spots
    ell(d, 27, 14, 33, 20, D1)
    ell(d, 0, 4, 12, 17, WH)            # head
    ell(d, 0, 11, 7, 18, PK1)           # muzzle
    d.point((2, 14), fill=c(RD2)); d.point((5, 14), fill=c(RD2))
    d.line([(3, 4), (2, 1)], fill=c(Y1)); d.line([(9, 4), (10, 1)], fill=c(Y1))  # horns
    d.point((4, 8), fill=c(INK))
    ell(d, 20, 21, 26, 25, PK1)          # udder
    d.line([(38, 10), (40, 18)], fill=c(D2))
    return outline(img)


def dog(f):
    img, d = new(28, 24)
    legs(d, (7, 10, 18, 21), 15, 6, WD2, f)
    ell(d, 5, 7, 24, 17, OR1)
    ell(d, 1, 1, 12, 12, OR1)
    ell(d, 0, 6, 4, 10, SK1)
    d.point((0, 7), fill=c(INK))
    d.polygon([(7, 1), (11, 0), (11, 6)], fill=c(WD2))   # ear
    d.point((4, 5), fill=c(INK))
    d.line([(24, 9), (27, 5)], fill=c(OR1))               # tail
    rect(d, 6, 11, 10, 12, RD)                            # collar
    return outline(img)


for name, fn in (("chicken", chicken), ("pig", pig), ("cow", cow), ("dog", dog)):
    save(sheet([fn(0), fn(1)]), "animals/animal_%s_walk.png" % name)


# ------------------------------------------------------------------ fish (20x12)
def fish(body, belly, fin, w=18):
    img, d = new(20, 12)
    ell(d, 2, 2, w - 4, 10, body)
    ell(d, 4, 6, w - 6, 10, belly)
    d.polygon([(w - 5, 6), (19, 1), (19, 11)], fill=c(fin))
    d.polygon([(8, 2), (11, 0), (12, 3)], fill=c(fin))
    d.point((5, 5), fill=c(INK))
    return outline(img)


save(fish(G3, G4, D2), "fish/fish_tilapia.png")
save(fish(BL3, BL1, BL4), "fish/fish_mackerel.png")
save(fish(WD2, WD1, WD3), "fish/fish_catfish.png")
save(fish(OR2, Y1, RD), "fish/fish_goldfish.png")
save(fish(PK2, PK1, RD2), "fish/fish_snapper.png")
img, d = new(20, 12)
rect(d, 3, 1, 9, 8, WD3); rect(d, 3, 6, 17, 10, WD3); rect(d, 4, 2, 8, 4, WD2)
save(outline(img), "fish/fish_junk_boot.png")
img, d = new(6, 8)
ell(d, 0, 2, 5, 7, RD); rect(d, 0, 2, 5, 3, WH); d.line([(2, 0), (2, 2)], fill=c(D1))
save(outline(img), "fish/fish_bobber.png")


# ------------------------------------------------------------------ item icons (16x16)
def icon(fn):
    img, d = new(16, 16)
    fn(d)
    return outline(img)


def seedbag(col):
    def f(d):
        d.polygon([(3, 4), (12, 4), (13, 14), (2, 14)], fill=c(WD1))
        rect(d, 4, 2, 11, 4, WD2)
        ell(d, 5, 7, 10, 12, col)
    return f


ICONS = {
    "seed_spinach": seedbag(GR2), "seed_tomato": seedbag(RD), "seed_carrot": seedbag(OR2), "seed_corn": seedbag(Y1),
    "crop_spinach": lambda d: ([d.line([(8, 14), (4 + i * 2, 3)], fill=c(GR3)) for i in range(4)], ell(d, 5, 10, 11, 13, GR2), d.polygon([(2, 4), (5, 1), (8, 4)], fill=c(GR2)), d.polygon([(8, 4), (11, 1), (14, 4)], fill=c(GR1))),
    "crop_tomato": lambda d: (ell(d, 2, 4, 13, 14, RD), d.polygon([(5, 4), (8, 1), (11, 4), (8, 6)], fill=c(GR3)), d.point((5, 7), fill=c(PK1))),
    "crop_carrot": lambda d: (d.polygon([(4, 5), (12, 5), (8, 15)], fill=c(OR2)), d.line([(8, 5), (5, 0)], fill=c(GR2)), d.line([(8, 5), (11, 0)], fill=c(GR3)), d.line([(6, 8), (8, 8)], fill=c(OR1))),
    "crop_corn": lambda d: (ell(d, 5, 1, 11, 14, Y1), d.polygon([(3, 15), (5, 5), (8, 15)], fill=c(GR2)), d.polygon([(8, 15), (11, 5), (13, 15)], fill=c(GR3))),
    "egg": lambda d: (ell(d, 3, 2, 12, 14, W5), d.point((5, 5), fill=c(WH))),
    "milk": lambda d: (rect(d, 4, 4, 11, 14, WH), d.polygon([(4, 4), (7, 1), (11, 4)], fill=c(BL2)), rect(d, 5, 8, 10, 10, BL2)),
    "pesticide": lambda d: (rect(d, 4, 5, 11, 14, GR3), rect(d, 6, 2, 9, 5, D2), d.line([(9, 2), (13, 2)], fill=c(D2)), rect(d, 5, 8, 10, 10, Y1)),
    "cleaner": lambda d: (rect(d, 4, 5, 11, 14, PU1), rect(d, 6, 2, 9, 5, BL2), ell(d, 6, 8, 9, 11, WH)),
    "fertilizer": lambda d: (d.polygon([(3, 4), (12, 4), (13, 14), (2, 14)], fill=c(TE2)), rect(d, 5, 7, 10, 10, Y1)),
    "feed_chicken": lambda d: (d.polygon([(3, 3), (12, 3), (13, 14), (2, 14)], fill=c(Y2)), ell(d, 5, 7, 10, 12, WH)),
    "feed_pig": lambda d: (d.polygon([(3, 3), (12, 3), (13, 14), (2, 14)], fill=c(PK2)), ell(d, 5, 7, 10, 12, PK1)),
    "feed_cow": lambda d: (ell(d, 1, 6, 14, 14, GR1), [d.line([(3 + i * 3, 13), (2 + i * 3, 4)], fill=c(GR2)) for i in range(4)]),
    "feed_dog": lambda d: (ell(d, 2, 8, 13, 14, BL2), ell(d, 4, 6, 11, 10, WD2)),
    "medicine": lambda d: (rect(d, 3, 4, 12, 13, WH), rect(d, 7, 5, 8, 12, RD), rect(d, 4, 8, 11, 9, RD)),
    "bait": lambda d: (ell(d, 2, 5, 13, 14, WD2), [d.line([(4 + i * 3, 9), (5 + i * 3, 7)], fill=c(PK2)) for i in range(3)]),
    "lottery": lambda d: (rect(d, 1, 3, 14, 12, PK1), d.line([(5, 3), (5, 12)], fill=c(RD)), rect(d, 7, 6, 12, 9, Y1)),
    "vip_pass": lambda d: (rect(d, 1, 3, 14, 12, Y2), rect(d, 2, 5, 13, 6, Y3), ell(d, 9, 7, 13, 11, RD)),
    "fishing_rod": lambda d: (d.line([(2, 14), (13, 1)], fill=c(WD3)), d.line([(13, 1), (14, 9)], fill=c(G4)), ell(d, 3, 10, 6, 13, D2)),
    "animal_chicken": lambda d: (ell(d, 3, 6, 13, 14, WH), ell(d, 2, 2, 8, 8, WH), rect(d, 4, 1, 6, 2, RD), d.point((0, 5), fill=c(OR1)), d.point((4, 4), fill=c(INK))),
    "animal_pig": lambda d: (ell(d, 1, 2, 14, 14, PK1), ell(d, 5, 8, 10, 12, PK2), d.point((4, 6), fill=c(INK)), d.point((11, 6), fill=c(INK))),
    "animal_cow": lambda d: (ell(d, 1, 2, 14, 14, WH), ell(d, 3, 9, 12, 14, PK1), ell(d, 9, 3, 13, 7, D1), d.point((4, 6), fill=c(INK)), d.point((11, 6), fill=c(INK))),
    "animal_dog": lambda d: (ell(d, 2, 2, 13, 14, OR1), ell(d, 5, 9, 10, 13, SK1), d.polygon([(1, 2), (4, 1), (3, 8)], fill=c(WD2)), d.polygon([(14, 2), (11, 1), (12, 8)], fill=c(WD2)), d.point((5, 6), fill=c(INK)), d.point((10, 6), fill=c(INK))),
}
for k, fn in ICONS.items():
    save(icon(fn), "items/item_%s.png" % k)
for k in ("tilapia", "mackerel", "catfish", "goldfish", "snapper", "junk_boot"):
    im = Image.open(os.path.join(SPR, "fish/fish_%s.png" % k))
    canvas = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    canvas.paste(im.resize((16, 10), Image.NEAREST), (0, 3))
    save(canvas, "items/item_fish_%s.png" % k)


# ------------------------------------------------------------------ zone grounds (192x147 tiles, walk band y 4..92 like the plaza)
def ground_grass():
    img, d = new(192, 147)
    rect(d, 0, 0, 191, 100, GR2)
    for i in range(70):
        x, y = random.randrange(192), random.randrange(2, 98)
        d.line([(x, y), (x + 1, y - 2)], fill=c(random.choice((GR3, GR1))))
    # stone path
    rect(d, 0, 40, 191, 58, G4)
    for x in range(0, 192, 16):
        off = 8 if (x // 16) % 2 else 0
        d.line([(x + off, 40), (x + off, 49)], fill=c(G3))
        d.line([(x + 8 - off, 49), (x + 8 - off, 58)], fill=c(G3))
    d.line([(0, 49), (191, 49)], fill=c(G3))
    d.line([(0, 40), (191, 40)], fill=c(G3)); d.line([(0, 58), (191, 58)], fill=c(G3))
    for x in range(0, 192, 24):  # flowers
        y = 70 + (x * 7) % 25
        d.point((x + 5, y), fill=c(PK2)); d.point((x + 14, y - 50 if y > 60 else y), fill=c(Y1))
    rect(d, 0, 101, 191, 104, GR4)        # hedge edge
    rect(d, 0, 105, 191, 146, GR3)
    for x in range(0, 192, 12):
        ell(d, x - 2, 100, x + 10, 112, GR3)
        d.point((x + 3, 104), fill=c(GR2))
    return img


def ground_farm():
    img, d = new(192, 147)
    rect(d, 0, 0, 191, 146, WD1)
    for i in range(120):
        x, y = random.randrange(192), random.randrange(147)
        d.point((x, y), fill=c(random.choice((WD2, SK3))))
    rect(d, 0, 100, 191, 146, GR3)
    for x in range(0, 192, 6):
        d.line([(x, 100), (x + 2, 96)], fill=c(GR3))
    return img


def ground_pier():
    img, d = new(192, 147)
    # wooden boards where people walk, water below
    rect(d, 0, 0, 191, 96, WD1)
    for y in range(0, 96, 8):
        d.line([(0, y), (191, y)], fill=c(WD2))
        for x in range((y * 5) % 48, 192, 48):
            d.line([(x, y), (x, y + 7)], fill=c(WD2))
            d.point((x + 3, y + 3), fill=c(WD3))
    rect(d, 0, 96, 191, 99, WD3)
    for x in range(8, 192, 32):
        rect(d, x, 96, x + 4, 112, WD3)
    rect(d, 0, 100, 191, 146, BL3)
    for i in range(40):
        x, y = random.randrange(186), random.randrange(104, 144)
        d.line([(x, y), (x + 5, y)], fill=c(random.choice((BL2, BL4))))
    for x in range(8, 192, 32):
        rect(d, x, 100, x + 4, 120, WD3)
    return img


def ground_vip():
    img, d = new(192, 147)
    rect(d, 0, 0, 191, 100, W5)
    for x in range(0, 192, 32):
        for y in range(0, 96, 32):
            rect(d, x, y, x + 31, y + 31, W5 if ((x + y) // 32) % 2 else G4)
            d.rectangle([x, y, x + 31, y + 31], outline=c(Y2))
    rect(d, 0, 40, 191, 58, RD)            # red carpet
    d.line([(0, 41), (191, 41)], fill=c(Y2)); d.line([(0, 57), (191, 57)], fill=c(Y2))
    rect(d, 0, 100, 191, 104, Y3)
    rect(d, 0, 105, 191, 146, D2)
    for x in range(0, 192, 48):
        rect(d, x + 10, 124, x + 34, 126, Y1)
    return img


def ground_suburb():
    img, d = new(192, 147)
    rect(d, 0, 0, 191, 100, G4)
    for x in range(0, 192, 24):
        d.line([(x, 0), (x, 100)], fill=c(G3))
    for y in range(0, 100, 24):
        d.line([(0, y), (191, y)], fill=c(G3))
    rect(d, 0, 100, 191, 104, W5)
    rect(d, 0, 105, 191, 146, D2)
    for x in range(0, 192, 48):
        rect(d, x + 10, 124, x + 34, 126, W5)
    return img


def ground_jail():
    img, d = new(192, 147)
    rect(d, 0, 0, 191, 146, G4)
    for y in (0, 30, 62, 96):
        d.line([(0, y), (191, y)], fill=c(G3))
    for x in range(0, 192, 64):
        d.line([(x, 0), (x, 146)], fill=c(G3))
    rect(d, 0, 0, 191, 3, D2)
    return img


for name, fn in (("park", ground_grass), ("farm", ground_farm), ("fishing", ground_pier), ("vip", ground_vip), ("suburb", ground_suburb), ("jail", ground_jail)):
    save(fn(), "zones/zone_%s_ground.png" % name)


# ------------------------------------------------------------------ zone main layers (640x118, objects stand on the bottom edge)
def tree(d, x, base, h=60, r=22):
    rect(d, x - 3, base - h + 18, x + 3, base - 1, WD2)
    d.line([(x - 3, base - h + 18), (x - 3, base - 1)], fill=c(WD3))
    ell(d, x - r, base - h - 6, x + r, base - h + 30, GR3)
    ell(d, x - r + 4, base - h - 10, x + r - 6, base - h + 18, GR2)
    ell(d, x - r + 10, base - h - 6, x, base - h + 6, GR1)


def bench(d, x, base):
    rect(d, x, base - 14, x + 34, base - 11, WD1)
    rect(d, x, base - 9, x + 34, base - 7, WD1)
    rect(d, x + 2, base - 7, x + 4, base - 1, D1)
    rect(d, x + 30, base - 7, x + 32, base - 1, D1)
    rect(d, x, base - 22, x + 34, base - 18, WD1)


def lamp(d, x, base):
    rect(d, x - 1, base - 50, x + 1, base - 1, D1)
    rect(d, x - 4, base - 3, x + 4, base - 1, D1)
    ell(d, x - 5, base - 58, x + 5, base - 48, Y1)
    rect(d, x - 6, base - 59, x + 6, base - 57, D1)


def sign(d, x, base, w, col, col2):
    rect(d, x + w // 2 - 2, base - 20, x + w // 2 + 1, base - 1, WD3)
    rect(d, x, base - 34, x + w, base - 20, col)
    rect(d, x + 2, base - 32, x + w - 2, base - 22, col2)


def park_layer():
    img, d = new(640, 118)
    b = 117
    tree(d, 40, b, 70, 26); tree(d, 250, b, 64, 22); tree(d, 430, b, 74, 28); tree(d, 600, b, 60, 22)
    bench(d, 80, b); bench(d, 470, b)
    lamp(d, 140, b); lamp(d, 380, b)
    # lottery booth
    rect(d, 160, b - 52, 216, b - 1, PK1)
    rect(d, 156, b - 60, 220, b - 50, RD)
    for x in range(156, 220, 8):
        rect(d, x, b - 60, x + 3, b - 50, WH)
    rect(d, 166, b - 44, 210, b - 26, BL1)
    rect(d, 164, b - 24, 212, b - 20, WD2)
    # board game table with umbrella
    rect(d, 300, b - 18, 350, b - 14, WD1)
    rect(d, 322, b - 14, 326, b - 1, WD3)
    rect(d, 323, b - 62, 324, b - 18, D2)
    d.polygon([(290, b - 50), (323, b - 66), (358, b - 50)], fill=c(TE1))
    d.polygon([(306, b - 50), (323, b - 66), (340, b - 50)], fill=c(WH))
    rect(d, 312, b - 22, 336, b - 18, W5)
    for i in range(3):
        d.line([(312 + 8 * i, b - 22), (312 + 8 * i, b - 18)], fill=c(D1))
    # flower bush
    for x in (205, 540):
        ell(d, x, b - 16, x + 30, b, GR3)
        for k in range(5):
            d.point((x + 5 + k * 5, b - 10 + (k % 2) * 3), fill=c(PK2))
    return outline(img)


def farm_layer():
    img, d = new(640, 118)
    b = 117
    # barn
    rect(d, 380, b - 70, 470, b - 1, RD)
    d.polygon([(372, b - 70), (425, b - 104), (478, b - 70)], fill=c(RD2))
    d.line([(372, b - 70), (425, b - 104), (478, b - 70)], fill=c(WH))
    rect(d, 405, b - 40, 445, b - 1, WD3)
    d.line([(405, b - 40), (445, b - 1)], fill=c(WH)); d.line([(445, b - 40), (405, b - 1)], fill=c(WH))
    d.rectangle([405, b - 40, 445, b - 1], outline=c(WH))
    rect(d, 417, b - 64, 433, b - 52, W5)
    # silo
    rect(d, 482, b - 86, 506, b - 1, G4)
    ell(d, 482, b - 96, 506, b - 78, G3)
    for y in range(b - 80, b, 10):
        d.line([(482, y), (506, y)], fill=c(G3))
    # greenhouse
    rect(d, 60, b - 46, 170, b - 1, BL1)
    d.polygon([(60, b - 46), (115, b - 70), (170, b - 46)], fill=c(BL1))
    for x in range(60, 171, 14):
        d.line([(x, b - 46), (x, b - 1)], fill=c(W5))
    d.line([(60, b - 46), (170, b - 46)], fill=c(W5))
    for x in range(70, 165, 12):
        ell(d, x, b - 14, x + 8, b - 4, GR2)
    # farm stand / shop
    rect(d, 220, b - 40, 290, b - 1, WD1)
    rect(d, 214, b - 52, 296, b - 40, GR3)
    for x in range(214, 296, 10):
        rect(d, x, b - 52, x + 4, b - 40, Y1)
    rect(d, 226, b - 32, 284, b - 20, W5)
    for x, col in ((230, RD), (242, OR2), (254, GR2), (266, Y1)):
        ell(d, x, b - 30, x + 8, b - 22, col)
    # fence
    for x in range(0, 640, 12):
        if 380 <= x <= 470 or 60 <= x <= 170:
            continue
        rect(d, x, b - 14, x + 2, b - 1, W5)
    d.line([(0, b - 10), (639, b - 10)], fill=c(W5)); d.line([(0, b - 5), (639, b - 5)], fill=c(W5))
    tree(d, 560, b, 66, 24); tree(d, 20, b, 56, 20)
    return outline(img)


def pier_layer():
    img, d = new(640, 118)
    b = 117
    # river with skyline across
    rect(d, 0, b - 30, 639, b, BL2)
    for i in range(50):
        x, y = random.randrange(630), random.randrange(b - 28, b - 2)
        d.line([(x, y), (x + 6, y)], fill=c(random.choice((BL1, BL3))))
    # bait shop hut
    rect(d, 60, b - 62, 140, b - 1, TE1)
    d.polygon([(52, b - 62), (100, b - 84), (148, b - 62)], fill=c(BL3))
    rect(d, 72, b - 48, 128, b - 30, BL1)
    rect(d, 70, b - 28, 130, b - 24, WD2)
    sign(d, 150, b, 40, WD2, Y1)
    # sailboat
    d.polygon([(380, b - 26), (440, b - 26), (430, b - 16), (390, b - 16)], fill=c(WH))
    d.line([(410, b - 26), (410, b - 70)], fill=c(D1))
    d.polygon([(412, b - 68), (412, b - 30), (438, b - 30)], fill=c(W5))
    d.polygon([(408, b - 62), (408, b - 30), (388, b - 30)], fill=c(PK1))
    # railing posts and life ring
    for x in range(0, 640, 40):
        rect(d, x, b - 20, x + 3, b - 1, WD3)
    d.line([(0, b - 18), (639, b - 18)], fill=c(WD3))
    ell(d, 260, b - 34, 280, b - 14, RD); ell(d, 265, b - 29, 275, b - 19, BL2)
    for a in ((263, b - 31), (277, b - 31), (263, b - 17), (277, b - 17)):
        d.point(a, fill=c(WH))
    lamp(d, 520, b)
    return outline(img)


def vip_layer():
    img, d = new(640, 118)
    b = 117
    # luxury boutique
    rect(d, 120, b - 100, 330, b - 1, W5)
    rect(d, 112, b - 106, 338, b - 98, Y2)
    rect(d, 112, b - 112, 338, b - 106, D1)
    rect(d, 140, b - 80, 210, b - 20, BL1)
    rect(d, 240, b - 80, 310, b - 20, BL1)
    rect(d, 212, b - 70, 238, b - 1, D1)
    ell(d, 216, b - 40, 220, b - 36, Y1)
    for x in (130, 220, 320):
        rect(d, x - 4, b - 98, x + 4, b - 1, Y2)
    rect(d, 140, b - 94, 310, b - 86, D1)
    for x in range(148, 304, 10):
        rect(d, x, b - 92, x + 5, b - 88, Y1)
    # mannequins in windows
    for x in (175, 275):
        ell(d, x - 4, b - 76, x + 4, b - 68, SK1)
        d.polygon([(x - 8, b - 66), (x + 8, b - 66), (x + 12, b - 34), (x - 12, b - 34)], fill=c(RD if x < 200 else PU2))
        rect(d, x - 1, b - 34, x + 1, b - 22, D2)
    # velvet rope
    for x in (370, 420, 470):
        rect(d, x, b - 22, x + 3, b - 1, Y2)
        ell(d, x - 1, b - 26, x + 4, b - 21, Y1)
    for x in (373, 423):
        d.arc([x, b - 24, x + 47, b - 8], 0, 180, fill=c(RD), width=2)
    # palm plants
    for x in (60, 560):
        rect(d, x - 10, b - 14, x + 10, b - 1, Y3)
        for k in range(-2, 3):
            d.line([(x, b - 14), (x + k * 8, b - 40 + abs(k) * 4)], fill=c(GR3), width=2)
    lamp(d, 520, b)
    return outline(img)


def house(d, x, b, wall, roof, w=110):
    rect(d, x, b - 60, x + w, b - 1, wall)
    d.polygon([(x - 8, b - 60), (x + w // 2, b - 96), (x + w + 8, b - 60)], fill=c(roof))
    rect(d, x + w // 2 - 10, b - 36, x + w // 2 + 10, b - 1, WD2)
    rect(d, x + 12, b - 46, x + 34, b - 26, BL1)
    rect(d, x + w - 34, b - 46, x + w - 12, b - 26, BL1)
    d.line([(x + 23, b - 46), (x + 23, b - 26)], fill=c(W5))
    d.line([(x + w - 23, b - 46), (x + w - 23, b - 26)], fill=c(W5))


def suburb_layer():
    img, d = new(640, 118)
    b = 117
    house(d, 30, b, SK1, BL3)
    house(d, 200, b, "#c8f08a", RD)
    house(d, 380, b, PU1, D2)
    tree(d, 170, b, 58, 20); tree(d, 350, b, 62, 22); tree(d, 540, b, 70, 26)
    # mailboxes / fence
    for x in range(0, 640, 10):
        rect(d, x, b - 10, x + 2, b - 1, WH)
    d.line([(0, b - 7), (639, b - 7)], fill=c(WH))
    # "for sale" sign on the player's future house
    sign(d, 500, b, 46, WD2, Y1)
    return outline(img)


def jail_layer():
    img, d = new(640, 118)
    b = 117
    # wall details: small window, bench, clock
    rect(d, 120, b - 100, 170, b - 70, BL5)
    for x in range(124, 170, 8):
        rect(d, x, b - 100, x + 2, b - 70, G4)
    rect(d, 300, b - 20, 380, b - 14, WD2)
    rect(d, 304, b - 14, 308, b - 1, WD3); rect(d, 372, b - 14, 376, b - 1, WD3)
    ell(d, 480, b - 100, 506, b - 74, W5)
    d.line([(493, b - 87), (493, b - 96)], fill=c(D1)); d.line([(493, b - 87), (500, b - 87)], fill=c(D1))
    sign(d, 40, b, 50, D2, Y1)
    return outline(img)


for name, fn in (("park", park_layer), ("farm", farm_layer), ("fishing", pier_layer), ("vip", vip_layer), ("suburb", suburb_layer), ("jail", jail_layer)):
    save(fn(), "zones/zone_%s_main.png" % name)

# jail bars in front of the player (tile 64 wide, 180 tall)
img, d = new(96, 180)
for x in range(4, 96, 32):
    rect(d, x, 0, x + 3, 179, G3)
    d.line([(x + 1, 0), (x + 1, 179)], fill=c(G4))
rect(d, 0, 10, 95, 14, G3)
save(outline(img), "zones/zone_jail_bars.png")

# simple pen fence tile 32x24
img, d = new(32, 24)
for x in (2, 16, 30):
    rect(d, x - 1, 2, x + 1, 23, WD1)
rect(d, 0, 6, 31, 8, WD1); rect(d, 0, 14, 31, 16, WD1)
save(outline(img), "farm/farm_fence.png")
# dirt overlay for a dirty pen
img, d = new(16, 8)
for x, y in ((1, 3), (7, 1), (11, 4), (4, 6)):
    ell(d, x, y, x + 3, y + 2, WD3)
save(img, "farm/farm_fx_dirt.png")
