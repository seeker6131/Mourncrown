#!/usr/bin/env python3
"""Turns the PixelLab (pixen) images in assets/sprites/_src_pixen/ into game assets:
snaps every pixel to assets/palette.json, trims, builds crop/animal sheets, item icons,
and composes the zone background layers (640x118) from the objects.

Run after tools/gen_placeholder_art.py (this overwrites the placeholders it replaces):
    python3 tools/build_pixen_art.py
"""
import json
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "sprites", "_src_pixen")
SPR = os.path.join(ROOT, "assets", "sprites")
PAL = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in json.load(open(os.path.join(ROOT, "assets", "palette.json")))]
_cache = {}


def snap(img):
    img = img.convert("RGBA")
    px = img.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            r, g, b, a = px[x, y]
            if a < 128:
                px[x, y] = (0, 0, 0, 0)
                continue
            k = (r, g, b)
            if k not in _cache:
                _cache[k] = min(PAL, key=lambda p: (p[0] - r) ** 2 * 3 + (p[1] - g) ** 2 * 4 + (p[2] - b) ** 2 * 2)
            px[x, y] = _cache[k] + (255,)
    return img


def load(name, trim=True):
    img = snap(Image.open(os.path.join(SRC, name + ".png")))
    if trim and img.getbbox():
        img = img.crop(img.getbbox())
    return img


def save(img, rel):
    path = os.path.join(SPR, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)
    print("saved", rel, img.size)


def fit_bottom(img, w, h):
    """put img on a w x h canvas, centred, feet on the bottom row (scaled down 2x if it does not fit)."""
    if img.width > w or img.height > h:
        img = img.resize((max(1, img.width // 2), max(1, img.height // 2)), Image.NEAREST)
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    c.paste(img, ((w - img.width) // 2, h - img.height), img)
    return c


# ---------------------------------------------------------------- animals: 2-frame walk (second frame bobs 1 px)
HALF = ("chicken", "pig", "dog")   # drawn at 48 px; halved so they sit right next to 48x64 people
for k in ("chicken", "pig", "cow", "dog"):
    a = load("animal_" + k)
    icon_src = a
    if k in HALF:
        a = a.resize((a.width // 2, a.height // 2), Image.NEAREST)
    w, h = a.width, a.height + 1
    sheet = Image.new("RGBA", (w * 2, h), (0, 0, 0, 0))
    sheet.paste(a, (0, 1), a)
    sheet.paste(a, (w, 0), a)
    save(sheet, "animals/animal_%s_walk.png" % k)
    # 24 px tall icon for lists
    icon = icon_src.resize((icon_src.width // 2, icon_src.height // 2), Image.NEAREST) if icon_src.height > 24 else icon_src
    save(icon, "items/item_animal_%s.png" % k)


# ---------------------------------------------------------------- crops: 5 frames 32x32 (seed, sprout, growing, ready, wilted)
def wilt(img):
    """recolour greens to yellow/brown and droop by 2 px"""
    out = img.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if a and g > r and g > b:
                px[x, y] = (196, 138, 28, 255) if g > 150 else (154, 106, 68, 255)
    c = Image.new("RGBA", out.size, (0, 0, 0, 0))
    c.paste(out.resize((out.width, max(1, out.height - 4)), Image.NEAREST), (0, 4))
    return snap(c)


seed = fit_bottom(load("crop_seed"), 32, 32)
sprout = fit_bottom(load("crop_sprout"), 32, 32)
for k in ("spinach", "tomato", "carrot", "corn"):
    grow = fit_bottom(load("crop_%s_grow" % k), 32, 32)
    ready = fit_bottom(load("crop_%s_ready" % k), 32, 32)
    frames = [seed, sprout, grow, ready, wilt(grow)]
    sheet = Image.new("RGBA", (32 * 5, 32), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(f, (i * 32, 0), f)
    save(sheet, "farm/farm_crop_%s.png" % k)

# ---------------------------------------------------------------- item icons (24x24)
for f in sorted(os.listdir(SRC)):
    if f.startswith("item_") and f.endswith(".png"):
        name = f[:-4]
        img = snap(Image.open(os.path.join(SRC, f)))
        save(img, "items/%s.png" % name)
        if name.startswith("item_fish_"):
            save(img, "fish/%s.png" % name[5:])

# objects, zone layers and zone floors: see tools/build_scenes.py (front-view set)


def c(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


# ---------------------------------------------------------------- farm plots: dry / wet (darker) / locked (grey)
soil = load("plot_soil")
save(soil, "farm/farm_plot_dry.png")
wet = soil.copy()
px = wet.load()
for y in range(wet.height):
    for x in range(wet.width):
        r, g, b, a = px[x, y]
        if a:
            px[x, y] = (int(r * 0.7), int(g * 0.65), int(b * 0.65), 255)
save(snap(wet), "farm/farm_plot_wet.png")
lock = soil.convert("LA").convert("RGBA")   # a plot not bought yet: the same soil in grey
save(snap(lock), "farm/farm_plot_locked.png")


