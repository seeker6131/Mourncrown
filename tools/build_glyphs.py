"""✦ The item-slot font (director 3 Dec: "the upgrade numbers and the SET word are generated pictures, not code text"):
PixelLab glyphs art-source/pixellab/ui2/gl_*.png -> cropped, all the same height -> src/assets/ui/gl_<name>.webp
(loaded as ui_gl_<name> by ui/skin.ts; drawn by Kit.glyphs). python3 -I tools/build_glyphs.py"""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-source', 'pixellab', 'ui2'); OUT = os.path.join(ROOT, 'src', 'assets', 'ui')
H = 24          # px tall at 3x (the UI draws at 1/3): every glyph the same height
SMALL = set()   # (letters: tools/build_caps.py)
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('gl_') and f.endswith('.png')): continue
    n = f[3:-4]
    if n in ('G', 'O', 'D', 'S', 'E', 'T'): continue   # (the letters: tools/build_caps.py)
    im = Image.open(os.path.join(SRC, f)).convert('RGBA')
    a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0); bb = a.getbbox()
    if not bb: continue
    g = im.crop(bb); h = round(H * (1)); w = max(1, round(g.width * h / g.height))
    g = g.resize((w, h), Image.NEAREST)
    c = Image.new('RGBA', (w, H), (0, 0, 0, 0)); c.alpha_composite(g, (0, H - h))   # (on a common baseline)
    key = n if len(n) > 1 or not n.isalpha() or n.isupper() else 'l' + n   # (lowercase files: gl_lo… so the names never clash on any disk)
    c.save(os.path.join(OUT, f'gl_{key}.webp'), lossless=True); print(key, c.size)
