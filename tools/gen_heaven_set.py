"""🪽 Fallen Heaven take 2 (director 8 Dec: "make it look like an AAA game, not just new ground"): big hand-placed set-pieces —
a fallen colossus, the ruined gate of heaven, a light-fall, floating islands, grand stairs, a broken throne, holy braziers.
Richer colours than the dark-forest props (no house palette, no "muted"): the game adds glow / fog / light on top.
-> art-source/pixellab/heaven2/<key>.png, then tools/import_guild_art.py style import (see TopDownScene.placeHeavenSet).
python3 -I tools/gen_heaven_set.py [key ...]"""
import os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art-source', 'pixellab', 'heaven2')
TAIL = (', a single object, seen from the front and slightly above like a classic 2D top-down RPG, upright, not isometric, '
        'no ground around it, pixel art, rich detailed shading, pale marble, gleaming gold and soft violet holy light, dramatic rim light')
JOBS = [
    ('hv_colossus', 'a giant fallen angel statue lying broken on its side, huge cracked white marble wings, a gold halo snapped in two, rubble around it', 192),
    ('hv_gate', 'a grand ruined gate of heaven: two tall cracked white marble towers with gold domes joined by a broken golden arch, glowing violet light inside the gateway', 192),
    ('hv_lightfall', 'a floating chunk of white marble ruins in the air pouring a waterfall of glowing golden light down into a round marble basin of shining light', 160),
    ('hv_island', 'a small floating rock island with a broken white marble shrine and a dead golden tree on top, roots and crystals hanging underneath', 128),
    ('hv_stairs', 'a grand wide broken white marble staircase with gold railings leading up to nothing, cracked steps, a fallen gold statue at its foot', 160),
    ('hv_throne', 'a shattered golden angel throne on a cracked round marble dais, tall broken wings carved on its back, a torn white banner beside it', 128),
    ('hv_fountain', 'a broken round white marble fountain with an angel statue in the middle, glowing pale blue holy water spilling over the cracked rim', 128),
    ('hv_brazier', 'a tall ornate golden brazier on a marble stand burning with a bright violet and white holy flame', 64),
    ('hv_banner', 'a tall marble pole with a long torn white and gold heavenly banner with a sun emblem, ragged edges', 96),
    ('hv_bell', 'a giant cracked bronze and gold temple bell fallen on the ground half sunk in marble rubble', 96),
]


def one(key, desc, size):
    out = os.path.join(OUT, key + '.png')
    if os.path.exists(out): return key, 'exists'
    try: P.map_object(desc + TAIL, size, size, out, 'high top-down'); return key, 'ok'
    except Exception as e: return key, f'err {e}'


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    only = set(sys.argv[1:])
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda j: one(*j), [j for j in JOBS if not only or j[0] in only]): print(*r, flush=True)
    print('GEN', P.call('GET', '/balance').get('subscription', {}).get('generations'), flush=True)
