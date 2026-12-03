"""🌑 Ground of the land above heaven (director 3 Dec): a PixelLab top-down tileset (lower = clouds, upper = marble road),
packed into the game's 5x4 wang layout (TopDownScene LAYOUT, 32px) -> src/assets/td/tl10_wang.png
python3 -I tools/gen_divine_tiles.py"""
import os, sys, json, base64, io
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SETS = {   # key: (lower, upper, transition)
    'tl10': ('soft fluffy white and pale gold sunlit clouds, heavenly cloud floor', 'polished white marble floor tiles with thin gold inlay lines, holy temple road', 'golden marble edge fading into clouds'),
    'tl11': ('dark grey-blue storm clouds with faint flashes of lightning', 'cracked white marble floor with glowing blue lightning runes', 'silver marble edge with crackling blue sparks'),
    'tl12': ('deep dark blue starry night sky void with tiny twinkling stars and faint violet nebula', 'path of pale gold crystal tiles glowing with starlight', 'glowing gold edge with drifting stardust'),
}
KEY = (sys.argv[1:] or ['tl10'])[0]
RAW = os.path.join(ROOT, 'art-source', 'pixellab', KEY + '_raw.json')
OUT = os.path.join(ROOT, 'src', 'assets', 'td', KEY + '_wang.png')
LAYOUT = [['LLLU', 'LLUU', 'LLUL', 'UUUL', 'UULU'], ['LULU', 'UUUU', 'ULUL', 'ULUU', 'LUUU'], ['LULL', 'UULL', 'ULLL', 'ULLU', 'LUUL'], ['UUUU', 'LLLL']]

def poll(tid):
    import time, urllib.error
    for _ in range(400):
        try: d = P.call('GET', '/tilesets/' + tid)
        except urllib.error.HTTPError as e:
            if e.code in (404, 423, 425): time.sleep(5); continue
            raise
        if (d.get('tileset') or {}).get('tiles'): return d
        time.sleep(5)
    raise TimeoutError(tid)

def gen():
    if os.path.exists(RAW): return json.load(open(RAW))
    if os.path.exists(RAW + '.id'):
        d = poll(open(RAW + '.id').read().strip()); json.dump(d, open(RAW, 'w')); return d
    b0 = P.call('GET', '/balance')['credits']['usd']
    r = P.call('POST', '/create-tileset', {
        'lower_description': SETS[KEY][0], 'upper_description': SETS[KEY][1], 'transition_description': SETS[KEY][2],
        'tile_size': {'width': 32, 'height': 32}, 'view': 'high top-down', 'transition_size': 0.25})
    print('queued', json.dumps(r)[:300], flush=True)
    tid = r.get('tileset_id') or r.get('id') or (r.get('data') or {}).get('tileset_id')
    open(RAW + '.id', 'w').write(str(tid))
    d = poll(tid)
    json.dump(d, open(RAW, 'w'))
    print(f"BALANCE ${b0:.3f} -> ${P.call('GET', '/balance')['credits']['usd']:.3f}", flush=True)
    return d

def img_of(x):
    if isinstance(x, dict):
        if x.get('base64'): return Image.open(io.BytesIO(base64.b64decode(x['base64'].split(',')[-1]))).convert('RGBA')
        if x.get('url'): return Image.open(io.BytesIO(P.fetch(x['url']))).convert('RGBA')
    if isinstance(x, str) and len(x) > 100: return Image.open(io.BytesIO(base64.b64decode(x.split(',')[-1]))).convert('RGBA')
    return None

def find_tiles(d):
    """every tile with its four corners (lower/upper) -> {key 'TL TR BL BR' as L/U: image}"""
    out = {}
    def walk(x):
        if isinstance(x, dict):
            c = x.get('corners')
            im = img_of(x.get('image')) if 'image' in x else None
            if isinstance(c, dict) and im is not None:
                k = ''.join('U' if str(c.get(p, '')).lower() in ('upper', 'u', '1') else 'L' for p in ('NW', 'NE', 'SW', 'SE'))
                out.setdefault(k, im)
            for v in x.values(): walk(v)
        elif isinstance(x, list):
            for v in x: walk(v)
    walk(d); return out

if __name__ == '__main__':
    d = gen(); t = find_tiles(d)
    print('tiles found', sorted(t))
    if len(t) < 16: print(json.dumps(d)[:1500]); sys.exit(1)
    sheet = Image.new('RGBA', (160, 128), (0, 0, 0, 0))
    for ty, row in enumerate(LAYOUT):
        for tx, k in enumerate(row): sheet.paste(t[k].resize((32, 32), Image.NEAREST), (tx * 32, ty * 32))
    sheet.save(OUT); print('saved', OUT)
