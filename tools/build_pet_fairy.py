# 🧚 The invite fairy (art-source/pixellab/pets/pet_fairy.zip) → src/assets/td/pet_fairy.webp
# Sheet: 8 rows in the game's direction order (south, south-east, east, north-east, north, north-west, west, south-west),
# 10 columns of 64 px: column 0 = standing, 1-9 = walk. Every picture is centred on the 64 px canvas (PixelLab pads its
# walk canvases evenly around the 48 px standing one, so the fox stays on the same spot). West / south-west walk were not
# generated: mirrored from east / south-east.
import io, sys, zipfile
from PIL import Image, ImageOps
D8 = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']
MIRROR = {'west': 'east', 'south-west': 'south-east'}   # (the fairy: flight made for 6 directions)
C = 64
z = zipfile.ZipFile(sys.argv[1] if len(sys.argv) > 1 else 'art-source/pixellab/pets/pet_fairy.zip')
names = set(z.namelist())
def img(n): return Image.open(io.BytesIO(z.read(n))).convert('RGBA')
def put(sheet, im, col, row):
    sheet.alpha_composite(im, (col * C + (C - im.width) // 2, row * C + (C - im.height) // 2))
sheet = Image.new('RGBA', (C * 10, C * 8))
for r, d in enumerate(D8):
    put(sheet, img(f'Idle/rotations/{d}.png'), 0, r)
    src, flip = (MIRROR[d], True) if f'Idle/animations/walk/{d}/frame_000.png' not in names else (d, False)
    for i in range(9):
        im = img(f'Idle/animations/walk/{src}/frame_{i:03d}.png')
        put(sheet, ImageOps.mirror(im) if flip else im, 1 + i, r)
out = sys.argv[2] if len(sys.argv) > 2 else 'src/assets/td/pet_fairy.webp'
sheet.save(out, lossless=True)
print('wrote', out, sheet.size)
