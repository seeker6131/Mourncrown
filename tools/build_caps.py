"""✦ The slot badge letters (director 3 Dec: "GodSet: the font fails, not proportional") — one pixel-font design for every
letter so GODSET / SET read cleanly at 6 px: 5x6 caps, a gold gradient and a dark outline, saved as pictures
src/assets/ui/gl_<L>.webp (drawn by Kit.glyphs; overrides the AI letters of tools/build_glyphs.py — run this after it)."""
import os
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', 'assets', 'ui')
CAPS = {
 'G': ['.###.', '#....', '#.###', '#...#', '#...#', '.###.'],
 'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '.###.'],
 'D': ['####.', '#...#', '#...#', '#...#', '#...#', '####.'],
 'S': ['.####', '#....', '.###.', '....#', '....#', '####.'],
 'E': ['#####', '#....', '####.', '#....', '#....', '#####'],
 'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..'],
}
GRAD = [(255, 246, 176), (255, 228, 110), (255, 204, 64), (246, 176, 40), (222, 140, 24), (190, 106, 16)]
EDGE = (40, 18, 6, 255); K = 3   # (3x: the UI draws them at a third)
for ch, rows in CAPS.items():
    w, h = len(rows[0]) + 2, len(rows) + 2
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); on = {(x + 1, y + 1) for y, r in enumerate(rows) for x, c in enumerate(r) if c == '#'}
    for (x, y) in on:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                if (x + dx, y + dy) not in on: im.putpixel((x + dx, y + dy), EDGE)
    for (x, y) in on: im.putpixel((x, y), GRAD[y - 1] + (255,))
    im = im.resize((w * K, h * K), Image.NEAREST); im.save(os.path.join(OUT, f'gl_{ch}.webp'), lossless=True); print(ch, im.size)
