"""🗡 The assassin class (director 10 Dec: "very strong, the hardest hits, fast, vanishes, dodges, brutal crits — but paper thin;
with a tank in the party it gets sturdier") — 4 forms + the free welcome skin for heroes who move to the class.
Same pipeline as the gacha skins (tools/gen_skins.py): create-character-v3 (8 directions) → walk skeleton-v3 'walking-8-frames'
→ attack skeleton-v3 with the dual-dagger strike.
python3 -I tools/gen_assassin.py create hr17 hr18 hr19 hr20 sk_n_wel   (standing pictures first: checked before the moves)
python3 -I tools/gen_assassin.py walk,attack hr17 ...                  zips -> art-source/pixellab/chars/<key>.zip"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
import gen_chars as G
import gen_anim as A

HERO = 'young man with short messy brown hair, '
PL = ', top-down pixel art, muted desaturated dark-forest colours, soft shading'
SKIN = ', legendary rare hero, top-down pixel art, rich saturated colours, dramatic rim light, glowing accents, soft shading'
STAB = ('a fast double dagger strike: he lunges forward a little and stabs with the short dagger in his right hand, then slashes across with the short '
        'dagger in his left hand, and springs back into a low crouched guard with both daggers ready. Both blades stay short, straight and rigid in his hands '
        'the whole time. Feet stay on the ground.')
SPECS = {   # key: (size, description, style)
    'hr17': (48, HERO + 'a nimble assassin in dark grey fitted leather armour, a dark hood, a grey cloth mask over nose and mouth, a black sash, '
                        'holding one short straight steel dagger in each hand', PL),
    'hr18': (48, HERO + 'a shadow killer in black and deep violet layered leather armour, a hooded cloak with torn edges, a black half face mask, '
                        'thin violet trims, holding one short curved dagger in each hand with a faint violet edge', PL),
    'hr19': (48, HERO + 'a master night assassin in ornate black leather armour with crimson plates and silver trim, a long crimson scarf flowing behind, '
                        'a black hood and a silver-rimmed face mask with glowing red eyes, holding one long curved crimson blade in each hand', PL),
    'hr20': (48, HERO + 'a god of death shadows in sleek black obsidian armour with gold filigree and glowing violet runes, a flowing shadow scarf, '
                        'a black hood with a gold crescent circlet, glowing violet eyes behind a black mask, holding one glowing violet-gold wavy kris dagger in each hand', PL),
    'sk_n_wel': (64, 'a crimson moon ninja assassin in fitted white and crimson armour with gold trim, a white fox mask with red markings, '
                     'a long flowing crimson scarf, a small crescent moon emblem on the chest, holding one short straight rigid blade with a glowing crimson edge in each hand', SKIN),
}

def create(key):
    st = G.STATE.setdefault(key, {})
    if 'cid' in st: return st['cid']
    size, desc, style = SPECS[key]
    r = P.call('POST', '/create-character-v3', {'description': desc + style, 'image_size': {'width': size, 'height': size}, 'view': 'low top-down',
                                                'outline': 'single color black outline', 'detail': 'high detail', 'name': key})
    st['cid'] = r['character_id']; G.save(); print(key, 'create', G.jwait(r['background_job_id'])['status'], flush=True)
    return st['cid']

if __name__ == '__main__':
    import concurrent.futures as cf
    steps, keys = sys.argv[1].split(','), sys.argv[2:]
    b0 = A.bal()
    def one(k):
        if 'create' in steps: create(k)
        if 'walk' in steps: A.animate(k, 'walk', G.D8, {'mode': 'skeleton-v3', 'template_animation_id': 'walking-8-frames', 'motion_adjustments': {'arm_swing': 0.35}})
        if 'attack' in steps: A.animate(k, 'attack', G.D8, {'mode': 'skeleton-v3', 'frame_count': 8, 'action_description': STAB})
        return k, A.zip_of(k)
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(one, keys): print(*r, flush=True)
    print(f'BALANCE ${b0:.3f} -> ${A.bal():.3f}', flush=True)
