"""The mine (OBT, 1 Jan 2027): turn the PixelLab originals in assets/sprites/_src_pixen/mine/ into game images.
Nothing is drawn here: pictures are only copied, cut out of a sheet, centred on a canvas and given hard
(0/255) transparency. See assets/generation_log.md for the prompts, seeds and costs.

Run from the repo root: python3 tools/build_mine_art.py
"""
from PIL import Image

SRC = "assets/sprites/_src_pixen/mine/"
S = "assets/sprites/"


def hard(im):
    """0/255 transparency, as every other sprite in the game"""
    im = im.convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255 if a >= 128 else 0)
    return im


def centred(im, w, h):
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    c.alpha_composite(im, ((w - im.width) // 2, (h - im.height) // 2))
    return c


# the zone: one 640x216 backdrop (no seam: made in one piece) and its 640x148 ground
Image.open(SRC + "bd_mine_s41.png").convert("RGBA").save(S + "zones/zone_mine_main.png")
Image.open(SRC + "g_mine_s41.png").convert("RGBA").save(S + "zones/zone_mine_ground.png")

# the ores: one sheet of 11 small chunks (seed 1; it was asked for 7). Used, by place in the sheet from the left:
# 0 coal, 3 iron, 5 stone, 7 copper, 8 silver, 9 gold, 10 gem (1, 2, 4 and 6 are repeats of the same kinds)
sheet = hard(Image.open(SRC + "ores_sheet_s1.png"))
alpha = [any(sheet.getpixel((x, y))[3] for y in range(sheet.height)) for x in range(sheet.width)]
blobs, x = [], 0
while x < len(alpha):
    if alpha[x]:
        s = x
        while x < len(alpha) and alpha[x]:
            x += 1
        blobs.append((s, x))
    else:
        x += 1
assert len(blobs) == 11, blobs
PICK = {"ore_stone": 5, "ore_coal": 0, "ore_copper": 7, "ore_iron": 3, "ore_silver": 8, "ore_gold": 9, "ore_gem": 10}
for name, i in PICK.items():
    s, e = blobs[i]
    chunk = sheet.crop((s, 0, e, sheet.height))
    chunk = chunk.crop(chunk.getbbox())
    centred(chunk, 24, 24).save(S + "items/item_%s.png" % name)
    # the rock in the mine window: the same chunk at 3x (nearest), on a 72x72 canvas
    big = chunk.resize((chunk.width * 3, chunk.height * 3), Image.NEAREST)
    centred(big, 72, 72).save(S + "mine/mine_rock_%s.png" % name[4:])

hard(Image.open(SRC + "pickaxe_s1.png")).save(S + "items/item_pickaxe.png")
# signs over the places (the same round badge as every other shop sign)
hard(Image.open(SRC + "sign_cart_s1.png")).save(S + "ui/ui_sign_mine.png")
hard(Image.open("promo/icons/roadmap_mining.png")).save(S + "ui/ui_sign_mineshop.png")
hard(Image.open("promo/icons/roadmap_stocks.png")).save(S + "ui/ui_sign_stocks.png")
print("mine art built")
