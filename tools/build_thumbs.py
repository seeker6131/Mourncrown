"""Zone thumbnails for the travel picker: stack each zone's own generated layers the way the game
does (sky colour, far skyline, mid row, main row, floor, kerb foreground) into a 640x360 screen,
then shrink it to 160x90 (landscape) and 144x81 (portrait). Nothing is drawn, only existing scene images are composed.

Run from the repo root: python3 tools/build_thumbs.py
"""
import os
from PIL import Image

S = "assets/sprites/"
GROUND_TOP = 213
ZONES = {  # zone: (sky colour, far skyline?, fore_y)  -- the backdrops carry their own sky now
    "downtown": ("#79a7d8", False, 322),
    "park": ("#7ba3da", False, 342),
    "fishing": ("#7fb6e0", False, 305),
    "farm": ("#7aa4df", False, None),
    "vip": ("#7fa2d5", False, 325),
    "suburb": ("#74a3e0", False, 332),
    "immigration": ("#77a3e1", False, 322),
    "plaza": ("#74aae0", False, 325),
    "hospital": ("#79a7d8", False, None),
    "mine": ("#79a7d8", False, None),
    "port": ("#88d9ee", False, None),
}


def put(img, layer, bottom):
    """paste a layer, repeated across the width, with its bottom edge at y=bottom"""
    x = 0
    while x < img.width:
        img.alpha_composite(layer, (x, bottom - layer.height))
        x += layer.width


os.makedirs(S + "ui/zone_thumbs", exist_ok=True)
for z, (sky, far, fore_y) in ZONES.items():
    img = Image.new("RGBA", (640, 360), sky)
    if far:
        put(img, Image.open(S + "street/street_far_skyline_tile.png").convert("RGBA"), GROUND_TOP + 4)
    mid = S + "zones/zone_%s_mid.png" % z
    if os.path.exists(mid):
        put(img, Image.open(mid).convert("RGBA"), GROUND_TOP + 4)
    put(img, Image.open(S + "zones/zone_%s_main.png" % z).convert("RGBA"), GROUND_TOP + 4)
    g = Image.open(S + "zones/zone_%s_ground.png" % z).convert("RGBA")
    put(img, g, GROUND_TOP + g.height)
    fore = S + "zones/zone_%s_fore.png" % z
    if fore_y and os.path.exists(fore):
        put(img, Image.open(fore).convert("RGBA"), fore_y)
    img.resize((160, 90), Image.BOX).save(S + "ui/zone_thumbs/zone_thumb_%s.png" % z)
    img.resize((144, 81), Image.BOX).save(S + "ui/zone_thumbs/zone_thumb_%s_small.png" % z)   # portrait
    print("saved", z)
