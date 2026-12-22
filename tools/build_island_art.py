"""The port and the island: turn the PixelLab originals in assets/sprites/_src_pixen/island/ into game images.
Nothing is drawn here: pictures are only copied, cut out of a sheet, centred on a canvas and given hard
(0/255) transparency. See assets/generation_log.md for the prompts, seeds and costs.

Run from the repo root: python3 tools/build_island_art.py
"""
import os
from PIL import Image

SRC = "assets/sprites/_src_pixen/island/"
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


def blobs(sheet):
    """the separate pictures of a sheet, left to right, each cut to its visible pixels"""
    alpha = [any(sheet.getpixel((x, y))[3] for y in range(sheet.height)) for x in range(sheet.width)]
    out, x = [], 0
    while x < len(alpha):
        if alpha[x]:
            s = x
            while x < len(alpha) and alpha[x]:
                x += 1
            part = sheet.crop((s, 0, x, sheet.height))
            out.append(part.crop(part.getbbox()))
        else:
            x += 1
    return out


# the two zones: a 640x216 backdrop and its 640x148 ground each, made in one piece (no seams)
Image.open(SRC + "port_main_s8.png").convert("RGBA").save(S + "zones/zone_port_main.png")
Image.open(SRC + "port_ground_s41.png").convert("RGBA").save(S + "zones/zone_port_ground.png")
# the island, with PixelLab inpaint_image repairs pasted back where they were cut from (each a 256 px wide cut-out,
# changed only inside its mask): the two loungers in the middle turned side-on like the one at the left end (so
# everyone lies on them the same way), and the shells on the sand taken away (they read as the mine's ore)
main = Image.open(SRC + "island_main_s8.png").convert("RGBA")
main.paste(Image.open(SRC + "island_main_beds_inpaint.png").convert("RGBA"), (160, 0))
main.save(S + "zones/zone_island_main.png")
ground = Image.open(SRC + "island_ground_s9.png").convert("RGBA")
ground.paste(Image.open(SRC + "island_ground_shells_a.png").convert("RGBA"), (0, 0))
ground.paste(Image.open(SRC + "island_ground_shells_b.png").convert("RGBA"), (200, 0))
ground.save(S + "zones/zone_island_ground.png")

# the signs over the places (32x32, as the other shop signs)
for src, name in [("sign_swim_s2", "swim"), ("sign_ferry_s1", "ferry"), ("sign_bar_s1", "beachbar"),
                  ("sign_surf_s1", "surf"), ("sign_sun_s1", "sunbed")]:
    hard(Image.open(SRC + src + ".png")).save(S + "ui/ui_sign_%s.png" % name)

# the beach bar's drinks, one sheet of 5 (asked for 4): from the left orange juice, coconut, mango smoothie,
# fruit punch, blue cocktail. 32x32 like the food icons
for im, name in zip(blobs(hard(Image.open(SRC + "drinks_s1.png"))), ["orange", "coconut", "mango", "punch", "blue"]):
    centred(im, 32, 32).save(S + "items/item_drink_%s.png" % name)

# the sea fish caught off the island's pier, one sheet of 4: tuna (wide: 48x32), grouper, parrotfish, octopus
for im, name in zip(blobs(hard(Image.open(SRC + "seafish_s1.png"))), ["tuna", "grouper", "parrot", "octopus"]):
    centred(im, max(32, im.width + (im.width % 2)), 32).save(S + "items/item_fish_%s.png" % name)

# the surfboard ridden on the waves (cut to its visible pixels)
os.makedirs(S + "island", exist_ok=True)
sb = hard(Image.open(SRC + "surfboard_s3.png"))
sb.crop(sb.getbbox()).save(S + "island/island_surfboard.png")
print("ok")
