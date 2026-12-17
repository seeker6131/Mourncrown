"""Second batch of art: pixen pieces (fence, pests, bobber, grass, hedge) cropped
into place, and small pieces drawn here because pixen drew them wrong
(water drop, toxin, dirt, jail bars; textures for VIP, suburb and jail grounds)."""
import random
from PIL import Image, ImageDraw
R = 'assets/sprites/'
SRC = R + '_src_pixen/'
OUT = (34, 28, 44, 255)          # dark outline colour used by the other sprites
L = lambda p: Image.open(p).convert('RGBA')

def crop(im):
    return im.crop(im.getchannel('A').getbbox())

def outline(im):
    """add a 1 px dark outline around the opaque pixels"""
    w, h = im.size
    big = Image.new('RGBA', (w + 2, h + 2)); big.alpha_composite(im, (1, 1))
    a = big.getchannel('A').load(); o = big.copy(); px = o.load()
    for y in range(h + 2):
        for x in range(w + 2):
            if a[x, y] == 0 and any(0 <= x+dx < w+2 and 0 <= y+dy < h+2 and a[x+dx, y+dy]
                                    for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
                px[x, y] = OUT
    return o

def tile(tex, w, h, mirror=True):
    """fill w x h with tex, mirrored every other tile so seams match"""
    t = tex.size; out = Image.new('RGBA', (w, h))
    for y in range(0, h, t[1]):
        for x in range(0, w, t[0]):
            p = tex
            if mirror and (x // t[0]) % 2: p = p.transpose(Image.FLIP_LEFT_RIGHT)
            if mirror and (y // t[1]) % 2: p = p.transpose(Image.FLIP_TOP_BOTTOM)
            out.alpha_composite(p, (x, y))
    return out

# --- pixen pieces
crop(L(SRC + 'fx_fence.png')).save(R + 'farm/farm_fence.png')
crop(L(SRC + 'fx_pests.png')).save(R + 'farm/farm_fx_pests.png')
crop(L(SRC + 'fx_bobber.png')).save(R + 'fish/fish_bobber.png')

# --- drawn pieces
im = Image.new('RGBA', (8, 10)); d = ImageDraw.Draw(im)
d.polygon([(3, 0), (4, 0), (7, 6), (6, 8), (1, 8), (0, 6)], fill=(90, 170, 255, 255))
d.point([(2, 5), (2, 6)], fill=(220, 245, 255, 255))
outline(im).save(R + 'farm/farm_fx_water.png')

im = Image.new('RGBA', (12, 10)); d = ImageDraw.Draw(im)
for x, y, r in ((3, 6, 3), (8, 6, 2), (6, 2, 2)):
    d.ellipse((x - r, y - r, x + r, y + r), fill=(150, 70, 200, 255))
    d.point((x - r // 2, y - r // 2), fill=(230, 190, 255, 255))
outline(im).save(R + 'farm/farm_fx_toxin.png')

random.seed(3)
im = Image.new('RGBA', (16, 8)); d = ImageDraw.Draw(im)
d.ellipse((1, 2, 10, 7), fill=(110, 72, 44, 255)); d.ellipse((8, 1, 14, 5), fill=(110, 72, 44, 255))
d.point([(4, 4), (10, 3), (6, 5)], fill=(80, 50, 30, 255))
im.save(R + 'farm/farm_fx_dirt.png')

# jail bars: 96x180 strip, two round bars and a crossbar, shaded
im = Image.new('RGBA', (96, 180)); d = ImageDraw.Draw(im)
for bx in (16, 64):
    d.rectangle((bx - 1, 0, bx + 6, 179), fill=OUT)
    d.rectangle((bx, 0, bx + 5, 179), fill=(96, 98, 112, 255))
    d.line((bx + 1, 0, bx + 1, 179), fill=(150, 154, 170, 255))
    d.line((bx + 4, 0, bx + 4, 179), fill=(70, 70, 84, 255))
d.rectangle((0, 18, 95, 25), fill=OUT); d.rectangle((0, 19, 95, 24), fill=(96, 98, 112, 255))
d.line((0, 20, 95, 20), fill=(150, 154, 170, 255))
im.save(R + 'zones/zone_jail_bars.png')

# --- grounds (192x147; walk band on top, road/hedge edge at y 92 like the plaza tile)
# pixen grass/hedge textures came out too busy next to the clean city tiles, so
# the grounds keep their clean base and get shading, grass tufts and flowers here.
def shade(img, box, n, seed, amt=12):
    """darken or lighten single pixels by a little of their own colour"""
    rnd = random.Random(seed); px = img.load()
    for _ in range(n):
        x = rnd.randrange(box[0], box[2]); y = rnd.randrange(box[1], box[3])
        c = px[x, y]; k = rnd.choice((-amt, amt))
        px[x, y] = tuple(max(0, min(255, v + k)) for v in c[:3]) + (c[3],)

g = L(SRC + 'base_park_ground.png'); px = g.load(); rnd = random.Random(7)
lawn = px[20, 10]; dark = tuple(max(0, v - 40) for v in lawn[:3]) + (255,)
light = tuple(min(255, v + 30) for v in lawn[:3]) + (255,)
flowers = [(255, 240, 120, 255), (255, 170, 200, 255), (255, 255, 255, 255)]
def lawn_band(y0, y1, nt, nf):
    for _ in range(nt):            # grass tufts: a small "v"
        x = rnd.randrange(1, 190); y = rnd.randrange(y0 + 2, y1)
        if px[x, y][:3] != lawn[:3]: continue
        px[x, y] = dark; px[x - 1, y - 1] = dark; px[x + 1, y - 1] = light
    for _ in range(nf):            # flowers: centre + 4 petals
        x = rnd.randrange(2, 189); y = rnd.randrange(y0 + 2, y1 - 2)
        if px[x, y][:3] != lawn[:3]: continue
        c = rnd.choice(flowers)
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)): px[x+dx, y+dy] = c
        px[x, y] = (240, 170, 40, 255)
lawn_band(0, 35, 40, 6); lawn_band(56, 90, 40, 6)
hed = px[20, 120]; hd = tuple(max(0, v - 30) for v in hed[:3]) + (255,); hl = tuple(min(255, v + 25) for v in hed[:3]) + (255,)
for _ in range(160):               # leafy hedge: little leaf clumps
    x = rnd.randrange(1, 190); y = rnd.randrange(98, 145)
    px[x, y] = hd; px[x + 1, y] = hd; px[x, y - 1] = hl
g.save(R + 'zones/zone_park_ground.png')

for z, seed in (('vip', 1), ('suburb', 2), ('jail', 4)):
    g = L(SRC + f'base_{z}_ground.png')
    shade(g, (0, 6, 192, 147), 900, seed, 10)
    if z == 'jail':   # a few cracks
        d = ImageDraw.Draw(g); dk = tuple(max(0, v - 30) for v in g.getpixel((40, 50))[:3]) + (255,)
        for x0, y0 in ((30, 70), (130, 110), (90, 30)):
            d.line([(x0, y0), (x0 + 4, y0 + 3), (x0 + 3, y0 + 7), (x0 + 8, y0 + 9)], fill=dk)
    g.save(R + f'zones/zone_{z}_ground.png')
print('ok')

# --- virtual joystick (drawn: plain rings in the UI colours)
def disc(size, r_out, fill, ring=None, hi=None):
    im = Image.new('RGBA', (size, size)); d = ImageDraw.Draw(im); c = size / 2 - 0.5
    d.ellipse((c - r_out, c - r_out, c + r_out, c + r_out), fill=OUT)
    d.ellipse((c - r_out + 1, c - r_out + 1, c + r_out - 1, c + r_out - 1), fill=fill)
    if ring:
        r = r_out - 4
        d.ellipse((c - r, c - r, c + r, c + r), outline=ring)
    if hi:
        r = r_out - 3
        d.arc((c - r, c - r, c + r, c + r), 200, 260, fill=hi)
    return im
disc(56, 27, (255, 255, 255, 90), ring=(143, 227, 184, 200)).save(R + 'ui/ui_joystick_base_normal.png')
disc(24, 11, (143, 227, 184, 255), hi=(225, 255, 238, 255)).save(R + 'ui/ui_joystick_knob_normal.png')
disc(24, 11, (95, 199, 150, 255), hi=(190, 240, 210, 255)).save(R + 'ui/ui_joystick_knob_pressed.png')
