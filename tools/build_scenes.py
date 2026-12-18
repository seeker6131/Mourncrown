#!/usr/bin/env python3
"""Zone scenery, front view only (no diagonal / 3-4 / isometric pieces).

Every picture comes from PixelLab (pixen) in assets/sprites/_src_pixen/scene/.
This script only snaps to the palette, trims, places the pieces side by side on
each zone's back layer (640x150, repeats every 640 px) and copies the floors.
Nothing is drawn here.

    python3 tools/build_scenes.py
"""
import os
import sys
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "sprites", "_src_pixen", "scene")
SPR = os.path.join(ROOT, "assets", "sprites")
LAYER_W, LAYER_H = 640, 210

import json
PAL = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in json.load(open(os.path.join(ROOT, "assets", "palette.json")))]
_cache = {}


def snap(img):
    """only clears half-transparent pixels. Snapping scenery to assets/palette.json turned greens
    yellow-brown (the palette has too few greens), so scenes keep the colours PixelLab drew."""
    img = img.convert("RGBA")
    px = img.load()
    for y in range(img.size[1]):
        for x in range(img.size[0]):
            if px[x, y][3] < 128:
                px[x, y] = (0, 0, 0, 0)
            else:
                px[x, y] = px[x, y][:3] + (255,)
    return img


def snap_to_palette(img):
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


def drop_bottom_bits(im):
    """the model sometimes adds small stray props under an object, separated by empty rows; they made the
    crop taller than the object, so it stood above the floor (the bait shop floated on the sea).
    Cut at the lowest empty-row gap when what lies below it is small."""
    a = im.getchannel("A")
    rows = [any(a.getpixel((x, y)) > 0 for x in range(im.width)) for y in range(im.height)]
    for y in range(im.height - 1, 0, -1):
        if not rows[y] and any(rows[:y]):
            below = im.height - y
            if below < 0.25 * im.height:
                cut = im.crop((0, 0, im.width, y))
                return cut.crop(cut.getbbox())
            break
    return im


OBJ = {}
for f in sorted(os.listdir(SRC)):
    if f.endswith(".png") and not f.startswith(("g_", "b_")):
        im = snap(Image.open(os.path.join(SRC, f)))
        if f not in ("jailwall.png", "sea.png"):      # these fill their image (no transparent border to trim)
            im = drop_bottom_bits(im.crop(im.getbbox()))
        OBJ[f[:-4]] = im
        im.save(os.path.join(SPR, "objects", "obj_" + f))


def strip(name, y=None):
    """repeat a seamless strip (fence, pier) across the whole layer, on the bottom row"""
    def under(img):
        s = OBJ[name]
        for x in range(0, LAYER_W, s.width):
            img.alpha_composite(s, (x, max(0, LAYER_H - s.height) if y is None else y))
    return under


def layer(items, under=None):
    img = Image.new("RGBA", (LAYER_W, LAYER_H), (0, 0, 0, 0))
    if under:
        under(img)
    for it in items:
        name, cx = it[0], it[1]
        lift = it[2] if len(it) > 2 else 0      # hang it up on a wall instead of standing on the floor
        o = OBJ[name]
        img.alpha_composite(o, (max(0, min(LAYER_W - o.width, cx - o.width // 2)), LAYER_H - o.height - lift))
    return img


def save(img, rel):
    img.save(os.path.join(SPR, rel))
    print("saved", rel, img.size)


# ---------------------------------------------------------------- composition rules
# far (skyline, parallax 0.3) → mid (b_*: back rows / tree lines, parallax 0.6) → main row (buildings the
# player walks into, doors on the back edge of the walk band) → floor → fore (at the kerb, in front of
# the characters: lamps, street trees, hydrant, bus stop, hedges).
# Scale: a character is 64 px tall; doors are at least that, 1-storey shops ~150, 2-storey ~180,
# lamps ~96, trees taller than people. Street things (lamps, bus stop, hydrant, mailbox) stand at the
# kerb, not between the shops. Spot x positions must match ZONES in scripts/main.gd.
MAIN = {
    "downtown": ([("m_clothes", 96), ("bush", 196), ("m_bank", 280), ("m_salon", 446), ("m_cafe", 600)], None),
    "park": ([("tree", 30), ("bench", 97), ("m_lotto", 188), ("bush", 246), ("ox_table", 324), ("tree", 400),
              ("bench", 470), ("bush", 530), ("tree", 600)], None),
    "fishing": ([("m_baitshop", 100)], "sea_and_boats"),
    "farm": ([("tree", 30), ("greenhouse", 130), ("m_farmstand", 255), ("m_barn", 420), ("m_silo", 528), ("tree", 604)], "fence"),
    "vip": ([("palm", 36), ("m_boutique", 190), ("m_jewel", 400), ("rope", 500), ("palm", 604)], None),
    "suburb": ([("m_house1", 120), ("m_house2", 300), ("m_house3", 480), ("bush", 600)], "fence"),
    "jail": ([("jail_window", 145, 70), ("bench", 340), ("clock", 493, 90), ("jail_window", 590, 70)], "jailwall"),
    # new players arrive here: the checkpoint building, a flower arch toward the road out
    "immigration": ([("tree", 30), ("m_immigration", 230), ("bush", 400), ("f_welcome_arch", 520), ("tree", 610)], None),
    # the big meeting place (4 screens wide): this 640 px row repeats along it
    "plaza": ([("tree", 26), ("bench", 104), ("m_fountain", 230), ("bench", 352), ("m_stage", 500), ("tree", 614)], None),
}
FORE = {   # standing on the kerb line (bottom of the image)
    "downtown": [("f_streettree", 30), ("lamp", 200), ("f_hydrant", 232), ("lamp", 370), ("m_busstop", 548)],
    "park": [("f_hedge", 60), ("lamp", 160), ("f_hedge", 260), ("lamp", 400), ("f_hedge", 560)],
    "fishing": [("f_barrels", 40), ("lamp", 250), ("f_barrels", 420), ("lamp", 600)],
    "vip": [("lamp", 80), ("f_planter", 300), ("lamp", 470), ("f_planter", 600)],
    "suburb": [("m_busstop", 76), ("lamp", 210), ("f_mailbox", 536), ("lamp", 380), ("f_streettree", 610)],
    "immigration": [("lamp", 120), ("f_planter", 330), ("lamp", 560)],
    "plaza": [("lamp", 60), ("f_hedge", 330), ("lamp", 600)],
}
MID = {"downtown": "b_city_mid", "park": "b_treeline", "farm": "b_treeline", "fishing": "b_sea",
       "vip": "b_vip_mid", "suburb": "b_roofs", "immigration": "b_city_mid", "plaza": "b_city_mid"}
MID_CROP = {"b_city_mid": 40, "b_sea": 22}   # rows from the top to drop (stray letters the model added)


def sea_and_boats(img):
    strip("sea")(img)
    for cx, sink in ((300, 10), (560, 14)):        # hull bottom a little under the water line
        o = OBJ["sailboat"]
        img.alpha_composite(o, (cx - o.width // 2, LAYER_H - 48 + sink + 12 - o.height))


# each zone's back row is one generated front-view street scene, made as 320x216 halves
# (bd_<zone>_a.png, _b.png ...) placed side by side; the plaza has four (1280 px wide)
BACKDROP_H = 216
for z in ("downtown", "park", "fishing", "farm", "vip", "suburb", "jail", "immigration", "plaza", "hospital"):
    parts = [Image.open(os.path.join(SRC, "bd_%s_%s.png" % (z, k))).convert("RGBA")
             for k in "abcd" if os.path.exists(os.path.join(SRC, "bd_%s_%s.png" % (z, k)))]
    img = Image.new("RGBA", (sum(p.width for p in parts), BACKDROP_H))
    x = 0
    for p in parts:
        img.alpha_composite(p, (x, 0))
        x += p.width
    save(img, "zones/zone_%s_main.png" % z)
for z, items in FORE.items():
    img = Image.new("RGBA", (LAYER_W, 150), (0, 0, 0, 0))
    for name, cx in items:
        o = OBJ[name]
        img.alpha_composite(o, (max(0, min(LAYER_W - o.width, cx - o.width // 2)), 150 - o.height))
    save(img, "zones/zone_%s_fore.png" % z)
# the old mid layers (skyline / tree line behind the row) are gone: every backdrop has its own sky
for z in MID:
    f = os.path.join(SPR, "zones/zone_%s_mid.png" % z)
    for g in (f, f + ".import"):
        if os.path.exists(g):
            os.remove(g)

def widen(img, rows):
    """stack bands of a generated floor (y0, y1) top to bottom: used to make the sidewalk wider by
    repeating a row of its own tiles and to keep less road (rearranges generated pixels, draws nothing)"""
    out = Image.new("RGBA", (img.width, sum(b - a for a, b in rows)))
    y = 0
    for a, b in rows:
        out.alpha_composite(img.crop((0, a, img.width, b)), (0, y))
        y += b - a
    return out


for z in ("downtown", "park", "farm", "fishing", "vip", "suburb", "jail"):
    g = snap(Image.open(os.path.join(SRC, "g_%s.png" % z)))
    if z == "downtown":   # sidewalk 0-68 (two tile rows), kerb 68-82, road below
        g = widen(g, [(0, 68), (34, 68), (68, 82), (96, 128)])
    if z == "suburb":     # sidewalk 0-75, kerb 75-90, road below
        g = widen(g, [(0, 75), (38, 75), (75, 90), (100, 121)])
    save(g, "zones/zone_%s_ground.png" % z)
# the new zones reuse generated floors: the checkpoint sits on the city sidewalk, the plaza on the VIP paving
import shutil
shutil.copy(os.path.join(SPR, "zones/zone_downtown_ground.png"), os.path.join(SPR, "zones/zone_immigration_ground.png"))
shutil.copy(os.path.join(SPR, "zones/zone_downtown_ground.png"), os.path.join(SPR, "zones/zone_hospital_ground.png"))
shutil.copy(os.path.join(SPR, "zones/zone_vip_ground.png"), os.path.join(SPR, "zones/zone_plaza_ground.png"))
