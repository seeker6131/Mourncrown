"""Snowy buildings → the game (src/assets/td/winter/<name>.webp). Same size as the green picture (its foot / meta stay right);
pixels PixelLab left half see-through are snapped to fully clear / solid (crisp edges)."""
import glob, os
from PIL import Image
for f in sorted(glob.glob('art-source/pixellab/winter/*_snow.png')):
    name = os.path.basename(f)[:-9]; src = Image.open(f'src/assets/td/obj/{name}.png'); im = Image.open(f).convert('RGBA')
    if im.size != src.size: im = im.resize(src.size, Image.NEAREST)
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]; px[x, y] = (r, g, b, 0 if a < 100 else 255)
    im.save(f'src/assets/td/winter/{name}.webp', lossless=True, method=6); print(name, src.size, im.size)
