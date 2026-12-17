"""Build the sellable art pack (director 17 Dec: "make the pack, the cover, the caption" — sold on itch.io after the game closed).
Only art made with PixelLab for this game goes in (PixelLab terms 1.3 / 3.3: ours, commercial use allowed, no AI training).
Left out: Kenney sounds (CC0, not ours), pixelfx effects (MIT, not ours), art of unknown origin (title, plates, event pictures).
Every picture becomes a lossless PNG; character sheets get a meta.json (frame size, rows = directions, frames per row).
python3 -I tools/build_asset_pack.py <out_dir>"""
import json, os, re, shutil, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
A = os.path.join(ROOT, 'src', 'assets')
TD = os.path.join(A, 'td')
OUT = os.path.join(sys.argv[1], 'Mourncrown_DarkFantasy_RPG_Pack')

# Thai → English names from the game's own translations
EN = {}
for m in re.finditer(r"""(['"])((?:(?!\1).)+)\1\s*:\s*(['"])((?:(?!\3).)+)\3""", open(os.path.join(ROOT, 'src', 'core', 'i18n.ts'), encoding='utf-8').read()):
    EN.setdefault(m.group(2), m.group(4))
def en(th, fb):
    s = EN.get(th, fb)
    return re.sub(r'[^a-z0-9]+', '_', s.lower()).strip('_') or fb

def png(src, dst):
    if not re.search(r'\.(webp|png)$', src): return   # (metadata / licence files: not art)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if src.endswith('.png'): shutil.copyfile(src, dst)
    else: Image.open(src).save(dst, optimize=True)

CH = json.load(open(os.path.join(TD, 'chars.json')))
src = open(os.path.join(ROOT, 'src', 'world', 'stages.ts'), encoding='utf-8').read()
MON = {k: (kind, th) for k, kind, th in re.findall(r"M\('([a-z]+\d+)',\s*'([a-z_0-9]+)',\s*'([^']+)'", src)}
MON.update({k: (kind, th) for k, kind, th in re.findall(r"key: '(mo\d+)', kind: '([a-z_0-9]+)', name: '([^']+)'", src)})   # (the Deepwild's animals)
NPC = dict(re.findall(r"v\.add\('((?:np|an)\d+)',\s*'([^']+)'", open(os.path.join(ROOT, 'src', 'world', 'npcs.ts'), encoding='utf-8').read()))
SKIN = {k: th for k, th in re.findall(r"id: '(sk_[a-z_0-9]+)', cls: '[a-z]+', tier: '[a-z]+',[^}]*?name: '([^']+)'", open(os.path.join(ROOT, 'src', 'systems', 'skins.ts'), encoding='utf-8').read())} if os.path.exists(os.path.join(ROOT, 'src', 'systems', 'skins.ts')) else {}
for f in [os.path.join(ROOT, 'src', 'data', 'skins.ts')] + [os.path.join(ROOT, 'src', 'systems', x) for x in os.listdir(os.path.join(ROOT, 'src', 'systems'))]:
    t = open(f, encoding='utf-8').read()
    for k, th in re.findall(r"id: '(sk_[a-z_0-9]+)', cls: '[a-z]+', tier: '[a-z]+',[^}]*?name: '([^']+)'", t): SKIN.setdefault(k, th)
CLS = {'sword': 'swordsman', 'archer': 'archer', 'mage': 'mage', 'cleric': 'hammer_knight', 'assassin': 'assassin'}
FORMS = {'sword': ['hr1', 'hr2', 'hr3', 'hr13'], 'archer': ['hr4', 'hr5', 'hr6', 'hr14'], 'mage': ['hr7', 'hr8', 'hr9', 'hr15'], 'cleric': ['hr10', 'hr11', 'hr12', 'hr16'], 'assassin': ['hr17', 'hr18', 'hr19', 'hr20']}
HERO = {'hero': 'villager_male', 'heroF': 'villager_female', 'hg': 'villager_gatherer'}
for c, ks in FORMS.items():
    for i, k in enumerate(ks): HERO[k] = f'{CLS[c]}_tier{i + 1}'
SK_CLS = {'s': 'swordsman', 'a': 'archer', 'm': 'mage', 't': 'hammer_knight', 'n': 'assassin'}
SKIP = {'hr9_api', 'sk_a_dm_take1'}

def where(k):
    if k in SKIP: return None
    if k in HERO: return 'characters/heroes', HERO[k]
    if k.startswith('sk_'): p = k.split('_'); return 'characters/hero_skins', f"{SK_CLS.get(p[1], p[1])}_{en(SKIN.get(k, ''), '_'.join(p[2:]))}"
    if k.startswith('np'): return 'characters/npcs', en(NPC.get(k, ''), k)
    if k.startswith('an'): return 'characters/animals', en(NPC.get(k, ''), k)
    if k.startswith('bs'): kind, th = MON.get(k, (k, '')); return 'characters/bosses', f"{kind}_{en(th, k)}"
    if k.startswith('mo'): kind, th = MON.get(k, (k, '')); return 'characters/monsters', f"{kind}_{en(th, k)}"
    return 'characters/other', k

done, used = 0, set()
for k, m in CH.items():
    w = where(k)
    if not w: continue
    folder, name = w
    base = name
    i = 2
    while (folder, name) in used: name = f'{base}_{i}'; i += 1
    used.add((folder, name))
    d = os.path.join(OUT, folder, name); meta = {'idle_directions_left_to_right': m['dirs'], 'idle': {'file': 'idle.png', 'frame_size': m['idleFs'], 'layout': 'one row, one frame per direction (left to right in the directions order)', 'feet_y': m.get('idleFoot')}, 'animations': {}}
    for e in ('webp', 'png'):
        p = os.path.join(TD, f'{k}_idle.{e}')
        if os.path.exists(p): png(p, os.path.join(d, 'idle.png')); break
    for an, a in m.get('anims', {}).items():
        for e in ('webp', 'png'):
            p = os.path.join(TD, f'{k}_{an}.{e}')
            if os.path.exists(p):
                png(p, os.path.join(d, f'{an}.png'))
                meta['animations'][an] = {'file': f'{an}.png', 'frame_size': a['fs'], 'frames': a['n'], 'rows_top_to_bottom': a['dirs'], 'feet_y': a.get('foot'), **({'impact_frame': a['hit']} if 'hit' in a else {})}
                break
    for e in ('webp', 'png'):
        p = os.path.join(TD, f'ride_{k}.{e}')
        if os.path.exists(p): png(p, os.path.join(d, 'riding.png')); meta['riding'] = {'file': 'riding.png', 'note': 'seated pose for the mounts, one frame per direction'}; break
    json.dump(meta, open(os.path.join(d, 'meta.json'), 'w'), indent=1)
    done += 1

# mounts and pets
MT = json.load(open(os.path.join(TD, 'mounts.json')))
for k, m in MT.items():
    d = os.path.join(OUT, 'characters', 'mounts', k.replace('mt_', ''))
    files = [f for f in os.listdir(TD) if f.startswith(k + '_')]
    for f in files: png(os.path.join(TD, f), os.path.join(d, re.sub(r'\.(webp|png)$', '.png', f[len(k) + 1:])))
    DIR8 = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']
    json.dump({'directions_rows_top_to_bottom': DIR8, 'frame_size': m['fs'], 'feet_y': m.get('foot'),
               'idle': {'file': 'idle.png', 'layout': 'one row, one frame per direction (left to right in the directions order)'},
               'walk': {'file': 'walk.png', 'layout': 'one row per direction, %d frames per row' % m['n']}}, open(os.path.join(d, 'meta.json'), 'w'), indent=1)
PD = os.path.join(OUT, 'characters', 'pets')
for f in os.listdir(TD):
    if f.startswith('pet_'): png(os.path.join(TD, f), os.path.join(PD, re.sub(r'\.(webp|png)$', '.png', f[4:])))
os.makedirs(PD, exist_ok=True)
open(os.path.join(PD, 'README_pets.txt'), 'w').write('fox, snake, fairy, squid: 64x64 frames, 10 columns x 8 rows.\n'
    'Rows = directions top to bottom: south, south-east, east, north-east, north, north-west, west, south-west.\n'
    'Column 0 = standing, columns 1-9 = walk / fly loop.\ncloud: a single 64x64 picture.\n')
# effects (sprite sheets with their frame JSON — TexturePacker / Phaser format)
for f in os.listdir(os.path.join(TD, 'fx')):
    s = os.path.join(TD, 'fx', f); t = os.path.join(OUT, 'effects', f.replace('fx_', ''))
    if f.endswith('.json'):   # (point the sheet's own image name at the renamed PNG next to it)
        os.makedirs(os.path.dirname(t), exist_ok=True); j = json.load(open(s))
        if isinstance(j.get('meta'), dict): j['meta']['image'] = os.path.basename(t)[:-5] + '.png'
        json.dump(j, open(t, 'w'), indent=1)
    else: png(s, re.sub(r'\.(webp|png)$', '.png', t))
for f in os.listdir(os.path.join(A, 'vfx')): png(os.path.join(A, 'vfx', f), os.path.join(OUT, 'effects', 'small', re.sub(r'\.(webp|png)$', '.png', f)))
# props, buildings, tiles, wings, icons, UI
for f in os.listdir(os.path.join(TD, 'obj')): png(os.path.join(TD, 'obj', f), os.path.join(OUT, 'environment', 'props_and_buildings', re.sub(r'\.(webp|png)$', '.png', f)))
for f in os.listdir(TD):
    if re.match(r'tl\w*_wang\.png$', f): png(os.path.join(TD, f), os.path.join(OUT, 'environment', 'tilesets_32px_wang', f))
WJ = json.load(open(os.path.join(TD, 'wings', 'wings.json'))); WD = os.path.join(OUT, 'equipment', 'wings')
for k, m in WJ.items(): png(os.path.join(TD, 'wings', k + '.webp'), os.path.join(WD, k + '.png'))   # (notes.webp is a music-note particle, not wings: left out)
json.dump({k: {'frame_w': m['cw'], 'frame_h': m['ch'], 'rows_top_to_bottom': [{'s': 'south', 'se': 'south-east', 'e': 'east', 'ne': 'north-east', 'n': 'north'}[x] for x in m['dirs']],
               'flap_frames': m['frames'], 'drawn_in_front_of_the_character': [x for x in m['dirs'] if m['a'][x]['front']],
               'back_centre_per_frame': {x: m['a'][x]['mid'] for x in m['dirs']}} for k, m in WJ.items()}, open(os.path.join(WD, 'wings_meta.json'), 'w'), indent=1)
open(os.path.join(WD, 'README_wings.txt'), 'w').write('Each wing sheet: 5 rows (south, south-east, east, north-east, north) x 4 flap frames; frame size in wings_meta.json.\n'
    'West-side directions = the east-side rows mirrored. back_centre_per_frame = the pixel to pin on the character\'s upper back.\n'
    'Facing north / north-east the wings are drawn in front of the character, otherwise behind it.\n')
for f in os.listdir(os.path.join(A, 'icons')): png(os.path.join(A, 'icons', f), os.path.join(OUT, 'icons', 'items_and_passives', re.sub(r'\.(webp|png)$', '.png', f)))
for f in os.listdir(os.path.join(A, 'skills')): png(os.path.join(A, 'skills', f), os.path.join(OUT, 'icons', 'skills', re.sub(r'\.(webp|png)$', '.png', f)))
for f in os.listdir(os.path.join(A, 'ui')):
    if f.endswith('.json'): continue
    png(os.path.join(A, 'ui', f), os.path.join(OUT, 'ui', re.sub(r'\.(webp|png)$', '.png', f)))
print('characters', done)

# --- README and LICENSE (counts are read from what was just written)
def count(sub, dirs=False):
    p = os.path.join(OUT, sub)
    if not os.path.isdir(p): return 0
    return sum(1 for f in os.listdir(p) if (os.path.isdir(os.path.join(p, f)) if dirs else f.endswith('.png')))
N = {k: count('characters/' + k, True) for k in ['heroes', 'hero_skins', 'monsters', 'bosses', 'npcs', 'animals', 'mounts']}
N['pets'] = count('characters/pets'); N['fx'] = count('effects'); N['fxs'] = count('effects/small'); N['props'] = count('environment/props_and_buildings')
N['tiles'] = count('environment/tilesets_32px_wang'); N['wings'] = count('equipment/wings'); N['icons'] = count('icons/items_and_passives'); N['skills'] = count('icons/skills'); N['ui'] = count('ui')
N['png'] = sum(1 for _, _, fs in os.walk(OUT) for f in fs if f.endswith('.png'))
open(os.path.join(OUT, 'README.txt'), 'w').write(f"""MOURNCROWN - Dark Fantasy Top-Down RPG Pack
============================================
The complete art of Mourncrown, an online action RPG (2025-2026). {N['png']:,} PNG files, all transparent, pixel art.

CONTENTS
  characters/heroes ........ {N['heroes']:>3}  5 classes (swordsman, archer, mage, hammer knight, assassin) x 4 tiers + villagers
  characters/hero_skins .... {N['hero_skins']:>3}  costume variants of the hero classes
  characters/monsters ...... {N['monsters']:>3}  forest, swamp, snow, lava, sky, heaven and space creatures + wild animals
  characters/bosses ........ {N['bosses']:>3}  large bosses
  characters/npcs .......... {N['npcs']:>3}  town people
  characters/animals ....... {N['animals']:>3}  farm animals
  characters/mounts ........ {N['mounts']:>3}  horses, wolves, bears, dragons... (idle + walk)
  characters/pets .......... {N['pets']:>3}  sheets (see README_pets.txt)
  effects .................. {N['fx']:>3}  animated sprite sheets, each with a frame JSON
  effects/small ............ {N['fxs']:>3}  single effect pictures
  environment/props_and_buildings {N['props']}  trees, houses, furniture, ruins, decorations
  environment/tilesets_32px_wang {N['tiles']}  ground tilesets
  equipment/wings .......... {N['wings']:>3}  wing sheets, 5 directions x 4 flap frames (see README_wings.txt)
  icons/items_and_passives . {N['icons']:>3}
  icons/skills ............. {N['skills']:>3}
  ui ....................... {N['ui']:>3}  buttons, frames, bars, menu icons

CHARACTER SHEETS (heroes, skins, monsters, bosses, npcs, animals)
  Every character folder has idle.png, walk.png and meta.json; fighters also have attack.png, and some have die.png,
  special.png (a second attack), riding.png (seated pose for the mounts) or work moves (chop, mine, hunt).
  - idle.png: all 8 directions, one row, one frame per direction, left to right:
    south, south-east, east, north-east, north, north-west, west, south-west.
  - animation sheets: one row per direction, "frames" columns, square frames of "frame_size" pixels.
    The rows are listed in meta.json ("rows_top_to_bottom"): heroes, skins, NPCs and animals animate in all 8 directions;
    most monsters and bosses animate in 4 (south, east, north, west) - use the nearest one for diagonals.
  - meta.json also gives feet_y (the ground line inside the frame) and impact_frame (the frame where an attack hits).
  Example (Phaser 3):
    this.load.spritesheet('hero_walk', 'characters/heroes/swordsman_tier1/walk.png', {{ frameWidth: FS, frameHeight: FS }});
    // direction d (0 = south ... 7 = south-west), frames d*N ... d*N+N-1

EFFECTS
  effects/*.png + *.json: sprite sheets with a JSON-array frame list (TexturePacker / Aseprite style: frame rectangles,
  per-frame duration in ms, a frame tag). Phaser, PixiJS and most engines' sheet importers read them directly:
    this.load.atlas('fx', 'effects/x.png', 'effects/x.json');
  effects/small: single effect pictures (blasts, slashes, fireballs) for scaling / fading in code.

TILESETS
  32 x 32 px corner (Wang) tilesets, 160 x 128 px sheets = 5 x 4 cells: the 16 corner mixes of a LOWER ground (L)
  and an UPPER ground (U), e.g. dirt / grass. tilesets_32px_wang/wang_layout.txt gives the corners of every cell.
  They work with Tiled's terrain / Wang brush (corner set) and Godot's terrain sets.

STYLE
  Top-down (3/4 front) view, muted dark-fantasy palette, single-colour dark outline. Characters were made for a
  48-128 px display size; scale up by whole numbers (2x, 3x) with nearest-neighbour filtering to keep the pixels sharp.

HOW IT WAS MADE
  The art was generated with PixelLab (an AI pixel-art tool) under its commercial terms, then cut, cleaned, animated,
  aligned and touched up by hand for the game. Sounds and fonts are NOT included.

LICENSE: see LICENSE.txt
""")
open(os.path.join(OUT, 'environment', 'tilesets_32px_wang', 'wang_layout.txt'), 'w').write('''Each sheet: 5 columns x 4 rows of 32 px tiles.
Each cell is named by its 4 corners in the order NW NE SW SE; L = lower ground, U = upper ground.
row 0: LLLU  LLUU  LLUL  UUUL  UULU
row 1: LULU  UUUU  ULUL  ULUU  LUUU
row 2: LULL  UULL  ULLL  ULLU  LUUL
row 3: UUUU  LLLL  (empty) (empty) (empty)
UUUU = full upper ground, LLLL = full lower ground. Pick the cell whose corners match the map's corner grid.
''')
open(os.path.join(OUT, 'LICENSE.txt'), 'w').write("""MOURNCROWN RPG PACK - LICENSE

YOU MAY
  - use these assets in any number of your own games and projects, free or commercial, on any platform;
  - edit, recolour, cut and combine them;
  - show them in trailers, screenshots, store pages and streams of your project.

YOU MAY NOT
  - sell, share or give away the assets themselves, edited or not, alone or as part of another asset pack,
    sprite library, template or tileset (they must be part of a finished project);
  - use the assets, or anything made from them, to train or fine-tune AI / machine-learning models;
  - claim you drew them, or register them as your trademark / logo.

CREDIT
  Not required. "Art: Mourncrown RPG Pack" in your credits is appreciated.

NO WARRANTY
  The assets are provided "as is". The pack was made with AI assistance (PixelLab) and hand editing.
""")
print('readme', N)
