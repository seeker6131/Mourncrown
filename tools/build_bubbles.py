"""Chat bubble styles (PixelLab pixen) → trimmed 9-slice images + assets/bubbles.json
with the slice margins and which particle each style floats (also pixen)."""
import json, os
from PIL import Image
SRC = 'assets/sprites/_src_pixen/'
OUT = 'assets/sprites/ui/bubbles/'
PART = {'cloud': 'puff', 'heart': 'heart', 'star': 'star', 'candy': 'candy', 'flower': 'petal', 'ice': 'snow',
        'flame': 'ember', 'night': 'star', 'vip': 'star', 'ocean': 'bubble'}
TH = {'cloud': 'ฟองเมฆปุย', 'heart': 'ฟองหัวใจ', 'star': 'ฟองดาวทอง', 'candy': 'ฟองลูกกวาด', 'flower': 'ฟองดอกไม้',
      'ice': 'ฟองน้ำแข็ง', 'flame': 'ฟองไฟลุก', 'night': 'ฟองราตรี', 'vip': 'ฟองมงกุฎ VIP', 'ocean': 'ฟองทะเล'}

def dist(a, b):
    return sum(abs(x - y) for x, y in zip(a[:3], b[:3]))

info = {}
for style in PART:
    im = Image.open(SRC + 'bubble_%s.png' % style).convert('RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    w, h = im.size
    px = im.load()
    a = im.getchannel('A').load()
    # rows where the body is (wide), the tail is below it
    wide = [y for y in range(h) if sum(1 for x in range(w) if a[x, y]) > w * 0.6]
    body_bottom = max(wide)
    tail_x = [x for y in range(body_bottom + 1, h) for x in range(int(w * 0.55)) if a[x, y]]
    cy = (min(wide) + body_bottom) // 2
    cx = w // 2
    c = px[cx, cy]
    l = cx
    while l > 0 and dist(px[l - 1, cy], c) < 60: l -= 1
    r = cx
    while r < w - 1 and dist(px[r + 1, cy], c) < 60: r += 1
    t = cy
    while t > 0 and dist(px[cx, t - 1], c) < 60: t -= 1
    b = cy
    while b < h - 1 and dist(px[cx, b + 1], c) < 60: b += 1
    m = {'left': max(l + 2, (max(tail_x) + 2) if tail_x else 0), 'right': w - r + 1, 'top': t + 2, 'bottom': h - b + 1}
    im.save(OUT + 'bubble_%s.png' % style)
    info['bubble_' + style] = {'name': TH[style], 'margins': m, 'size': [w, h], 'inside': [l, t, r, b],
                               'text': '#%02x%02x%02x' % (max(0, c[0] - 170), max(0, c[1] - 170), max(0, c[2] - 150)),
                               'particle': PART[style]}
for p in set(PART.values()):
    im = Image.open(SRC + 'part_%s.png' % p).convert('RGBA')
    im.crop(im.getchannel('A').getbbox()).save('assets/sprites/fx/particles/particle_%s.png' % p)
json.dump(info, open('assets/bubbles.json', 'w'), indent=1, ensure_ascii=False)
for k, v in info.items(): print(k, v['size'], v['margins'], v['inside'])
