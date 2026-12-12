"""☰ The HUD / dropdown-menu icons (director 3 Dec: "one style, one tone"): round golden medallions like ui hud5-9.
PixelLab 64x64 (hud5 as the colour reference) -> art-source/pixellab/menuic/mi_<key>.png -> src/assets/ui/mi_<key>.webp
(texture 'ui_mi_<key>'). python3 -I tools/gen_menu_icons.py [key ...]  (no keys = all missing, then export all)"""
import os, sys, io, base64, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'art-source', 'pixellab', 'menuic'); OUT = os.path.join(ROOT, 'src', 'assets', 'ui')
ST = (', inside a round golden medallion with an ornate gold rim, a small red gem at the top and at the bottom, deep blue background '
      'inside the circle, single game ui icon, pixel art, rich colours, readable at small size, transparent background outside the medallion')
ICONS = {
  'bag': 'a brown leather adventurer backpack with buckles',
  'tree': 'a small glowing golden tree of life with branches and three bright nodes',
  'menu': 'three stacked golden horizontal bars like a list menu symbol',
  'char': 'a knight helmet bust portrait in steel and gold',
  'shop': 'a sparkling light blue diamond gem',
  'pvp': 'two crossed swords with a red spark between them',
  'tower': 'a tall dark stone tower with a glowing window at the top',
  'dungeon': 'a dark stone dungeon gate with an iron portcullis',
  'market': 'a small market stall with a red and white striped awning',
  'wheel': 'a colourful prize wheel with a gold pointer',
  'slot': 'a small golden slot machine with three cherries',
  'outfit': 'a folded purple noble coat with gold buttons',
  'mount': 'a white horse head with a golden bridle',
  'forge': 'a golden anvil with a glowing white-gold hammer above it',
  'party': 'two hands clasped in a handshake',
  'wiki': 'an open old book with golden pages',
  'full': 'four golden corner brackets forming a square, fullscreen symbol',
  'gear': 'a silver cogwheel settings symbol',
  'quest': 'a rolled parchment scroll with a red ribbon and an exclamation mark',
  'chat': 'a cream speech bubble with three dots',
  'chars': 'two small hero busts side by side, one blue and one gold',
  'guild': 'a blue heraldic shield with a golden lion crest',
  'weekly': 'a golden trophy cup with a star',
}
def ref():
    im = Image.open(os.path.join(OUT, 'hud5.webp')).convert('RGBA'); b = io.BytesIO(); im.save(b, 'PNG')
    return {'type': 'base64', 'base64': base64.b64encode(b.getvalue()).decode()}
def one(k, ci):
    out = os.path.join(RAW, f'mi_{k}.png')
    if os.path.exists(out): return k, 'exists'
    try: P.map_object(ICONS[k] + ST, 64, 64, out, 'side', color_image=ci); return k, 'ok'
    except Exception as e: return k, f'err {str(e)[:100]}'
if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True); ci = ref(); keys = sys.argv[1:] or list(ICONS)
    b0 = P.call('GET', '/balance')['credits']['usd']
    with cf.ThreadPoolExecutor(4) as ex:
        for r in ex.map(lambda k: one(k, ci), keys): print(*r, flush=True)
    for f in sorted(os.listdir(RAW)):
        if not f.endswith('.png'): continue
        im = Image.open(os.path.join(RAW, f)).convert('RGBA'); bb = im.getbbox()
        if bb: im = im.crop(bb)
        n = max(im.size); sq = Image.new('RGBA', (n, n)); sq.paste(im, ((n - im.width) // 2, (n - im.height) // 2))
        sq.save(os.path.join(OUT, f[:-4] + '.webp'), lossless=True)
    print(f"BALANCE ${b0:.3f} -> ${P.call('GET', '/balance')['credits']['usd']:.3f}", flush=True)
