"""🌑 Props of the land above heaven + the sky dungeon, and the icons of its new materials (director 3 Dec).
props -> art-source/pixellab/guild/pp_div_<name>.png (tools/import_guild_art.py puts them in src/assets/td/obj)
icons -> art-source/pixellab/icons/<id>.png -> src/assets/icons/<id>.webp
python3 -I tools/gen_divine_props.py [key ...]"""
import os, sys, concurrent.futures as cf
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROPS = os.path.join(ROOT, 'art-source', 'pixellab', 'guild')
RAW_I = os.path.join(ROOT, 'art-source', 'pixellab', 'icons'); OUT_I = os.path.join(ROOT, 'src', 'assets', 'icons')
TAIL = (', a single object, seen from the front and slightly above like a classic 2D top-down RPG, upright, not isometric, '
        'no ground around it, pixel art, radiant white marble and pale gold, soft holy light, soft shading')
ITAIL = ', single item icon, pixel art, glowing, no background, game inventory icon'
JOBS = [
    ('pp_div_pillar', 'a tall intact white marble temple column with gold rings and a small golden flame on top', 72),
    ('pp_div_statue', 'a majestic white marble angel statue with spread wings holding a golden sword, on a gold pedestal', 88),
    ('pp_div_brazier', 'a golden brazier on a marble stand burning with a bright white-gold holy flame', 44),
    ('pp_div_arch', 'a grand white marble archway with gold trim and a glowing sun emblem on top', 104),
    ('pp_div_harp', 'a large golden harp standing on a small cloud', 48),
    ('pp_div_fountain', 'a round white marble fountain with glowing golden water', 64),
    ('pp_div_tree', 'a white tree of light with golden leaves glowing softly', 96),
    ('pp_div_crystal', 'a cluster of glowing pale gold and sky-blue crystals on white marble', 40),
    ('pp_div_cloud1', 'a big soft fluffy white cloud, sunlit from above with pale gold edges', 96),
    ('pp_div_cloud2', 'a long flat wispy white cloud bank with pale gold light', 128),
    ('pp_div_gate', 'a tall golden gate of heaven with marble pillars on both sides and a glowing portal between them', 112),
]
ICONS = [
    ('mat_feather', 'a large glowing white-gold angel feather'),
    ('mat_skylight', 'a radiant pale gold crystal shard full of sky light'),
    ('mat_godheart', 'a glowing golden heart-shaped divine gem with small wings and a ring of light'),
    ('mat_crown', 'a broken fragment of a shining golden crown with a sky-blue jewel'),
]

def prop(key, desc, size):
    out = os.path.join(PROPS, key + '.png')
    if os.path.exists(out): return key, 'exists'
    try: P.map_object(desc + TAIL, size, size, out, 'high top-down'); return key, 'ok'
    except Exception as e: return key, f'err {e}'

def icon(key, desc):
    raw = os.path.join(RAW_I, key + '.png')
    try:
        if not os.path.exists(raw): P.map_object(desc + ITAIL, 48, 48, raw, 'side')
        Image.open(raw).convert('RGBA').save(os.path.join(OUT_I, key + '.webp'), lossless=True); return key, 'ok'
    except Exception as e: return key, f'err {e}'

if __name__ == '__main__':
    only = set(sys.argv[1:]); os.makedirs(PROPS, exist_ok=True); os.makedirs(RAW_I, exist_ok=True)
    b0 = P.call('GET', '/balance')['credits']['usd']
    jobs = [(prop, j) for j in JOBS if not only or j[0] in only] + [(icon, j) for j in ICONS if not only or j[0] in only]
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda fj: fj[0](*fj[1]), jobs): print(*r, flush=True)
    print(f"BALANCE ${b0:.3f} -> ${P.call('GET', '/balance')['credits']['usd']:.3f}", flush=True)
