#!/usr/bin/env python3
# python3 tools/app_icons.py .   (from the repo root; writes server/web/app_icon_*.png and server/admin/app_icon_*.png)
# App icons for the installed game and back office, made from the generated game icon (assets/icon.png) and the
# generated settings button: scaled (nearest for whole steps), padded with the icon's own background colour,
# the back office one recoloured (background only) and badged with the gear.
import sys
from PIL import Image
from collections import deque
ROOT = sys.argv[1]
BG = (255, 214, 226, 255)
MINT = (178, 232, 214, 255)
icon = Image.open(ROOT + '/assets/icon.png').convert('RGBA')          # 256x256, full bleed, flat pink background
gear = Image.open(ROOT + '/assets/sprites/ui/ui_icon_settings_normal.png').convert('RGBA')   # 46x46

def recolor_bg(im, new):
    """flood fill from the border over pixels exactly the background colour (the face keeps its own pinks)"""
    im = im.copy(); px = im.load(); w, h = im.size
    seen = set(); q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    n = 0
    while q:
        p = q.popleft()
        if p in seen: continue
        seen.add(p)
        x, y = p
        if not (0 <= x < w and 0 <= y < h) or sum((px[x, y][i] - BG[i]) ** 2 for i in range(3)) > 144: continue
        # (the generated background is not perfectly flat: shades within 12 of it count as background)
        px[x, y] = tuple(max(0, min(255, px[x, y][i] + new[i] - BG[i])) for i in range(3)) + (255,); n += 1
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    # the soft edge between hair and background is part background: take the old background out of those
    # pixels and put the new one in (each is unmixed against its strongest neighbour inside the figure)
    src = icon.load(); fixed = 0
    d2 = lambda c: sum((c[i] - BG[i]) ** 2 for i in range(3))
    for y in range(h):
        for x in range(w):
            if (x, y) in seen and d2(src[x, y]) <= 144: continue
            near = [(x + i, y + j) for i in (-1, 0, 1) for j in (-1, 0, 1) if 0 <= x + i < w and 0 <= y + j < h]
            if not any(q in seen and d2(src[q]) <= 144 for q in near): continue
            ring = [(x + i, y + j) for i in range(-2, 3) for j in range(-2, 3) if 0 <= x + i < w and 0 <= y + j < h]
            fg = max((src[q] for q in ring), key=d2)
            c = src[x, y]
            den = d2(fg)
            if den == 0: continue
            a = sum((c[i] - BG[i]) * (fg[i] - BG[i]) for i in range(3)) / den
            a = min(1.0, max(0.0, a))
            if a > 0.97: continue
            px[x, y] = tuple(max(0, min(255, round(c[i] + (1 - a) * (new[i] - BG[i])))) for i in range(3)) + (255,)
            fixed += 1
    print('edge pixels unmixed', fixed)
    return im, n

def badge(im, size, cx, cy):
    """the gear button, scaled by whole steps (nearest) then to size, centred at (cx, cy)"""
    k = max(1, round(size / gear.width))
    g = gear.resize((gear.width * k, gear.height * k), Image.NEAREST)
    if g.width != size: g = g.resize((size, size), Image.LANCZOS)
    out = im.copy(); out.alpha_composite(g, (int(cx - size / 2), int(cy - size / 2)))
    return out

def maskable(base, bg):
    """80% size, bottom aligned (the shirt runs off the bottom edge as in the original), the rest in background
    colour: the face stays inside the safe circle a launcher may cut the icon to"""
    c = Image.new('RGBA', (320, 320), bg)
    c.alpha_composite(base, (32, 64))
    return c.resize((640, 640), Image.NEAREST)

def save(im, path, size):
    (im if im.width == size else im.resize((size, size), Image.NEAREST if size % im.width == 0 else Image.LANCZOS)).convert('RGB').save(path, optimize=True)

# game
W = ROOT + '/server/web/'
save(icon, W + 'app_icon_512.png', 512)
save(icon, W + 'app_icon_192.png', 192)
save(maskable(icon, BG), W + 'app_icon_maskable_512.png', 512)
# back office: mint background, gear badge top right (over hair and background, clear of the face)
adm, n = recolor_bg(icon, MINT)
print('recoloured', n, 'background pixels')
A = ROOT + '/server/admin/'
a512 = badge(adm.resize((512, 512), Image.NEAREST), 184, 512 - 104, 104)
save(a512, A + 'app_icon_512.png', 512)
save(a512, A + 'app_icon_192.png', 192)
save(a512, A + 'app_icon_180.png', 180)
m = maskable(adm, MINT)                       # 640: face area from (64,128)
m = badge(m, 150, 640 * 0.70, 640 * 0.30)     # inside the safe circle (centre 320, radius 256)
save(m, A + 'app_icon_maskable_512.png', 512)
