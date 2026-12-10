"""PixelLab damage digits -> one strip the game turns into a bitmap font (src/assets/dmg/digits.png + .json).
Each digit is trimmed, made grey (so every digit has the same look and the game tints it per hit type: white, gold, violet...)
and scaled to one height. python3 -I tools/import_dmg.py"""
import os, json
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-source', 'pixellab', 'dmg'); OUT = os.path.join(ROOT, 'src', 'assets', 'dmg'); os.makedirs(OUT, exist_ok=True)
H = 28
def grey(im):
    px = im.load(); L = sorted(int(0.3 * r + 0.55 * g + 0.15 * b) for r, g, b, a in im.getdata() if a >= 40); top = L[int(len(L) * 0.95)] or 1
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a < 40: px[x, y] = (0, 0, 0, 0); continue
            l = (0.3 * r + 0.55 * g + 0.15 * b) / top   # (each digit's own brightest = white: a pink "2" and a cream "5" end up alike)
            l = int(min(1, 0.55 + l * 0.5) * 255) if l > 0.45 else int(l * 60)   # (fill bright, outline near black)
            px[x, y] = (l, l, l, 255)
    return im
cells, ims = {}, []
for d in range(10):
    im = Image.open(os.path.join(SRC, f'd{d}.png')).convert('RGBA'); im = im.crop(im.getbbox())
    im = grey(im); w = max(1, round(im.width * H / im.height)); ims.append((str(d), im.resize((w, H), Image.NEAREST)))
if os.path.exists(os.path.join(SRC, 'crit.png')):
    im = Image.open(os.path.join(SRC, 'crit.png')).convert('RGBA'); im = im.crop(im.getbbox()); im.save(os.path.join(OUT, 'crit.png'))
x = 0; strip = Image.new('RGBA', (sum(i.width + 2 for _, i in ims), H))
for c, im in ims: strip.paste(im, (x, 0)); cells[c] = [x, im.width]; x += im.width + 2
strip.save(os.path.join(OUT, 'digits.png')); json.dump({'h': H, 'c': cells}, open(os.path.join(OUT, 'digits.json'), 'w'))
print('ok', cells)
