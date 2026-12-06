"""📖 Thumbnails for the collection page (public/collection.html): wings, mounts, pets, auras from the game's own art.
python3 -I tools/build_collection.py  -> public/collection/<id>.png (transparent, cropped, scaled up crisp)"""
import os, json
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TD = os.path.join(ROOT, 'src', 'assets', 'td'); OUT = os.path.join(ROOT, 'public', 'collection')
os.makedirs(OUT, exist_ok=True)
def save(im, name, box=120, tint=None):
    im = im.convert('RGBA')
    if tint:   # (the black horse skin: the game multiplies the horse by a dark grey)
        r, g, b, a = im.split(); t = tuple(x / 255 for x in tint)
        im = Image.merge('RGBA', (r.point(lambda v: int(v * t[0])), g.point(lambda v: int(v * t[1])), b.point(lambda v: int(v * t[2])), a))
    bb = im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox(); im = im.crop(bb) if bb else im   # (faint stray pixels do not count)
    k = max(1, min(4, round(box / max(im.size)))); im = im.resize((im.width * k, im.height * k), Image.NEAREST)
    im.save(os.path.join(OUT, name + '.png'))
# the plain hero (facing the viewer) the wings and auras are shown on
CH = json.load(open(os.path.join(TD, 'chars.json')))['hero']; fs = CH['idleFs']; si = CH['dirs'].index('south')
HERO = Image.open(os.path.join(TD, 'hero_idle.webp')).convert('RGBA').crop((si * fs, 0, si * fs + fs, fs)); HB = HERO.getbbox()
BODY, FEET = HB[3] - HB[1], HB[3]
def on_hero(back, front=None, under=None, back_xy=None):
    """a canvas with the hero in the middle: `under` on the ground, `back` behind, `front` over"""
    c = Image.new('RGBA', (fs * 3, fs * 3), (0, 0, 0, 0)); hx, hy = fs, fs   # (the hero's frame at the centre)
    if under is not None: c.alpha_composite(under, (hx + fs // 2 - under.width // 2, hy + FEET - under.height // 2))
    if back is not None: c.alpha_composite(back, back_xy(hx, hy))
    c.alpha_composite(HERO, (hx, hy))
    if front is not None: c.alpha_composite(front, (hx, hy))
    return c
# 🪽 wings, worn: placed as the game places them (world/wingView.ts: width = body x 1.25, centre at 58% of the body up, lifted 9 px)
W = json.load(open(os.path.join(TD, 'wings', 'wings.json')))
for wid, m in W.items():
    sh = Image.open(os.path.join(TD, 'wings', wid + '.webp')).convert('RGBA'); cw, ch = m['cw'], m['ch']; info = m['a']['s']
    f = max(range(m['frames']), key=lambda i: (lambda b: (b[2] - b[0]) if b else 0)(sh.crop((i * cw, 0, i * cw + cw, ch)).getbbox()))   # (spread widest)
    fr = sh.crop((f * cw, 0, f * cw + cw, ch)); k = BODY * 1.25 / m['w']; fr = fr.resize((max(1, round(cw * k)), max(1, round(ch * k))), Image.NEAREST)
    mx, my = info['mid'][f][0] * k, info['mid'][f][1] * k, 
    save(on_hero(fr, back_xy=lambda hx, hy: (round(hx + fs / 2 - mx), round(hy + FEET - 9 - BODY * 0.58 - my))), 'wing_' + wid, 150)
# 🐎 mounts: the idle sheet, one square frame a direction (south-east)
for mid, key in {'horse': 'mt_horse', 'dragon': 'mt_dragon', 'wolf': 'mt_wolf2', 'bear': 'mt_bear2', 'stag': 'mt_stag2', 'panther': 'mt_panther2', 'gdragon': 'mt_gdragon2'}.items():
    sh = Image.open(os.path.join(TD, key + '_idle.webp')); s = sh.height
    save(sh.crop((s, 0, 2 * s, s)), 'mount_' + mid)
    if mid == 'horse': save(sh.crop((s, 0, 2 * s, s)), 'mount_horse_black', tint=(0x5a, 0x58, 0x66))
# 🦊 pets
save(Image.open(os.path.join(TD, 'pet_fox.webp')).crop((0, 0, 64, 64)), 'pet_fox', 90)
save(Image.open(os.path.join(TD, 'pet_cloud.png')), 'pet_cloud', 90)
save(Image.open(os.path.join(TD, 'pet_snake.webp')).crop((0, 0, 64, 64)), 'pet_snake', 90)
# 💫 fashion auras: the ground seal under the back flames (one frame of each)
FX = os.path.join(TD, 'fx')
for a in ['phoenix', 'frost', 'forest', 'storm', 'blossom']:
    def frame(part, i):
        j = json.load(open(os.path.join(FX, f'fxa_{a}_{part}.json'))); f = j['frames'][i]['frame']
        return Image.open(os.path.join(FX, f'fxa_{a}_{part}.png')).convert('RGBA').crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
    g, b = frame('ground', 6), frame('back', 6)   # (sized as world/auraView.ts: the seal 1.4 x the body wide, the flames 1.55 x tall)
    gk = BODY * 1.4 / g.width; g = g.resize((max(1, round(g.width * gk)), max(1, round(g.height * gk))), Image.NEAREST)
    bk = BODY * 1.55 / b.height; b = b.resize((max(1, round(b.width * bk)), max(1, round(b.height * bk))), Image.NEAREST)
    save(on_hero(b, under=g, back_xy=lambda hx, hy: (round(hx + fs / 2 - b.width / 2), round(hy + FEET + 2 - b.height * 0.97))), 'aura_' + a, 150)
print(len(os.listdir(OUT)), 'pictures')
