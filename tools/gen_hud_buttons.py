"""Small pictures for the left-side HUD buttons (director 22 Nov: "everything still drawn in code / emoji -> real art").
PixelLab map objects 32x32 -> art-source/pixellab/hudbtn/<key>.png -> src/assets/ui/hb_<key>.webp (texture 'ui_hb_<key>')."""
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import pixellab_api as P
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'art-source', 'pixellab', 'hudbtn'); OUT = os.path.join(ROOT, 'src', 'assets', 'ui')
ST = ', single game ui icon, pixel art, bold simple shape, readable at small size, no background'
ICONS = {
  'chat': 'a cream white speech bubble with three small dots inside, thin dark outline',
  'report': 'a small red warning flag on a short wooden pole',
  'chars': 'two small hero silhouette busts side by side, blue and gold',
  'map': 'a rolled-open parchment treasure map with a red X mark',
  'party': 'two hands clasped in a handshake, warm skin tones with gold cuffs',
  'pass': 'a golden ticket with a small hourglass emblem in the middle',
}
# the top-right menu icons that were drawn in code (saved as src/assets/ui/<name>.webp -> 'ui_<name>', the keys the menu uses)
TOP = {
  'mail': 'a closed cream envelope with a red wax seal',
  'fs': 'four golden corner brackets forming a square frame, fullscreen symbol',
  'diamond': 'a brilliant cut sparkling light blue diamond gem',
  'shop': 'a small wooden market stall with a red and white striped awning and goods on the counter',
  'wheel': 'a small colourful prize wheel with red yellow blue and purple slices, a gold rim and a gold pointer on top',
}
def top():
    raw = os.path.join(ROOT, 'art-source', 'pixellab', 'hudtop'); os.makedirs(raw, exist_ok=True)
    for k, d in TOP.items():
        out = os.path.join(raw, k + '.png')
        if not os.path.exists(out): P.map_object(d + ST, 48, 48, out, 'side'); print(k, 'ok', flush=True)
        im = Image.open(out).convert('RGBA'); im = im.crop(im.getbbox()); im.save(os.path.join(OUT, k + '.webp'), lossless=True)
if __name__ == '__main__':
    if sys.argv[1:2] == ['top']: top(); sys.exit()
    os.makedirs(RAW, exist_ok=True)
    keys = sys.argv[1:] or list(ICONS)
    for k in keys:
        out = os.path.join(RAW, k + '.png')
        if not os.path.exists(out): P.map_object(ICONS[k] + ST, 32, 32, out, 'side'); print(k, 'ok', flush=True)
    for f in os.listdir(RAW):
        im = Image.open(os.path.join(RAW, f)).convert('RGBA'); im = im.crop(im.getbbox())
        n = max(im.size); sq = Image.new('RGBA', (n, n)); sq.paste(im, ((n - im.width) // 2, (n - im.height) // 2))
        sq.save(os.path.join(OUT, 'hb_' + f[:-4] + '.webp'), lossless=True)
