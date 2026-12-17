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
    # 🎨 (director 8 Dec: "make the heaven / god maps prettier — finer ground and grass, light and atmosphere") take 2 of each: richer ground
    'tl9b': ('dark violet celestial meadow, soft short blue-white glowing grass blades, tiny glowing white and pale gold star flowers, scattered stardust, rich detailed texture',
             'ancient cracked white marble road tiles with worn gold inlay, faint violet light glowing in the cracks, rich detailed texture',
             'crumbling marble edge overgrown with glowing blue-white grass'),
    'tl10b': ('soft fluffy white and pale gold sunlit clouds with short golden grass tufts and tiny white flowers growing on them, warm light, rich detailed texture',
              'polished white marble floor tiles with ornate gold inlay patterns and small gold sun emblems, rich detailed texture',
              'gold-trimmed marble edge with golden grass and cloud wisps'),
    'tl11b': ('dark grey-blue storm clouds with silver-blue grass tufts and faint glowing blue flowers, rich detailed texture',
              'cracked white marble floor with glowing blue lightning runes and silver inlay, rich detailed texture',
              'silver marble edge with silver-blue grass and crackling sparks'),
    'tl12b': ('deep dark blue starry night void with tiny twinkling stars, faint violet nebula and small floating glowing crystal shards, rich detailed texture',
              'path of pale gold crystal tiles with engraved constellation lines glowing with starlight, rich detailed texture',
              'glowing gold crystal edge with drifting stardust'),
    # (take 3: tl10b repeated its flowers in a visible grid; tl11b came out white — low-contrast, dark storm)
    'tl10c': ('soft white and pale gold cloud floor with gentle warm shading and subtle low-contrast variation, a few tiny gold sparkles, no repeating pattern',
              'polished warm white marble floor tiles with thin gold inlay lines and soft worn edges',
              'gold-trimmed marble edge fading into soft clouds'),
    'tl11c': ('dark stormy navy and slate blue cloud floor, swirling darker grey-blue cloud texture, low contrast, very dark, faint blue glints',
              'cracked dark grey marble floor tiles with thin glowing blue lightning rune lines',
              'dark silver marble edge with small blue sparks'),
    # 🌌 the space map (director 10 Dec): a wrecked alien station on an asteroid — not the starry heaven of tl12
    'tl13': ('dark grey cratered asteroid rock surface with small sharp stones, faint violet dust and tiny glowing green alien crystal shards, low contrast, rich detailed texture',
             'riveted dark gunmetal space station floor plates with thin glowing cyan light strips and hazard markings, rich detailed texture',
             'broken bent metal floor edge with exposed wires over asteroid rock'),
    # (take 2: the floor plates never came — the upper ground was rock again; crystals stood in a grid)
    'tl13b': ('dark charcoal grey asteroid rock ground, smooth low contrast, soft craters and fine violet dust, no repeating pattern',
              'flat square metal floor panels of a sci-fi space station, dark steel with rivets at the corners and thin glowing cyan lines between the panels',
              'raised steel floor rim with small yellow and black hazard stripes'),
    # ⚔ the team dungeon (director 11 Dec): 1 the sunken coral palace · 2 the clockwork forge · 3 the hall of nightmare mirrors
    'tl14': ('dark wet teal sea floor sand with small pebbles, tiny pink coral bits and faint glowing sea moss, low contrast, no repeating pattern',
             'old sunken palace floor of worn pale stone tiles with teal algae in the cracks and small inlaid shells',
             'broken stone tile edge covered with seaweed and coral over wet sand'),
    'tl15': ('dark soot black forge floor of packed ash and coal dust with tiny glowing orange embers, low contrast, no repeating pattern',
             'riveted dark iron floor plates with brass bolts and thin glowing orange cracks of heat',
             'bent iron plate edge with brass rivets over ash'),
    'tl16': ('deep black and indigo void floor with faint swirling violet mist, low contrast, no repeating pattern',
             'polished black glass floor tiles with thin silver frames and faint violet reflections',
             'cracked silver-framed glass edge fading into violet mist'),
    # 🌊 open-field maps (director 11 Dec: "no walls, only water"): water for the two lands whose own set has none —
    # the upper ground is a reference crop of the land's own floor tile so the banks meet the floor seamlessly
    'tl5w': ('dark murky green-black swamp water with faint ripples, a few small floating dead leaves and pale lily pads, low contrast, no repeating pattern',
             'dark haunted forest floor of damp soil and dead purple-grey leaves, matching the reference',
             'muddy bank with dead roots and grey reeds'),
    'tl6w': ('deep dark blue icy water with faint ripples and a few small thin white ice floes, low contrast, no repeating pattern',
             'soft white snow ground, matching the reference',
             'snowy bank with a thin rim of cracked ice'),
    'tl12': ('deep dark blue starry night sky void with tiny twinkling stars and faint violet nebula', 'path of pale gold crystal tiles glowing with starlight', 'glowing gold edge with drifting stardust'),
}
KEY = (sys.argv[1:] or ['tl10'])[0]
RAW = os.path.join(ROOT, 'art-source', 'pixellab', KEY + '_raw.json')
OUT = os.path.join(ROOT, 'src', 'assets', 'td', KEY + '_wang.png')
REFS = {'tl5w': ('tl5', 32, 96), 'tl6w': ('tl6', 32, 32)}   # key: the land's wang sheet + the floor tile (x, y) used as the upper reference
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
    body = {
        'lower_description': SETS[KEY][0], 'upper_description': SETS[KEY][1], 'transition_description': SETS[KEY][2],
        'tile_size': {'width': 32, 'height': 32}, 'view': 'high top-down', 'transition_size': 0.25}
    if KEY in REFS:
        w, x0, y0 = REFS[KEY]; t = Image.open(os.path.join(ROOT, 'src', 'assets', 'td', w + '_wang.png')).convert('RGBA').crop((x0, y0, x0 + 32, y0 + 32))
        b = io.BytesIO(); t.save(b, 'PNG'); body['upper_reference_image'] = {'type': 'base64', 'base64': base64.b64encode(b.getvalue()).decode()}
        body['lower_walkable'] = False; body['upper_walkable'] = True
    r = P.call('POST', '/create-tileset', body)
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
