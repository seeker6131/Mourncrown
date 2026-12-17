"""Cover, screenshots and an animated GIF for the art pack's itch.io page (director 17 Dec). Reads the pack built by
tools/build_asset_pack.py.  python3 -I tools/build_pack_previews.py <pack_dir> <out_dir>"""
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFont

PACK, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
F = '/usr/share/fonts/truetype/dejavu/'
def font(n, serif=False): return ImageFont.truetype(F + ('DejaVuSerif-Bold.ttf' if serif else 'DejaVuSans-Bold.ttf'), n)
BG0, BG1, GOLD, TXT, DIM = (16, 11, 9), (44, 30, 22), (255, 210, 90), (255, 240, 210), (190, 165, 130)

def bg(w, h):
    im = Image.new('RGB', (w, h), BG0); d = ImageDraw.Draw(im)
    for y in range(h): t = y / h; d.line([(0, y), (w, y)], fill=tuple(int(BG1[i] * (1 - t) + BG0[i] * t) for i in range(3)))
    return im

def meta(p): return json.load(open(os.path.join(p, 'meta.json')))
def idle(p):
    """the south-facing standing frame, trimmed"""
    m = meta(p); fs = m['idle']['frame_size']; im = Image.open(os.path.join(p, 'idle.png')).convert('RGBA').crop((0, 0, fs, fs))
    b = im.getbbox(); return im.crop(b) if b else im
def walk(p, row=0):
    m = meta(p); a = m['animations'].get('walk')
    if not a: return [idle(p)]
    im = Image.open(os.path.join(p, a['file'])).convert('RGBA'); fs = a['frame_size']
    return [im.crop((i * fs, row * fs, (i + 1) * fs, (row + 1) * fs)) for i in range(a['frames'])]
def up(im, k): return im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.NEAREST)
def chars(folder): d = os.path.join(PACK, 'characters', folder); return [os.path.join(d, n) for n in sorted(os.listdir(d)) if os.path.isdir(os.path.join(d, n))]

def grid(title, sub, items, w=1280, h=720, cell=None, label=True, k=None):
    """items: [(image, label)] laid out in rows, each scaled to fit its cell, feet on one line"""
    im = bg(w, h); d = ImageDraw.Draw(im)
    d.text((40, 26), title, font=font(40, True), fill=GOLD); d.text((42, 78), sub, font=font(18), fill=DIM)
    n = len(items); top = 120; aw, ah = w - 60, h - top - 20
    cols = cell or max(1, round(math.sqrt(n * aw / ah))); rows = math.ceil(n / cols)
    cw, chh = aw / cols, ah / rows; lab = 16 if label else 0
    for i, (sp, name) in enumerate(items):
        c, r = i % cols, i // cols
        kk = k or min((cw - 8) / sp.width, (chh - 8 - lab) / sp.height); kk = max(1, math.floor(kk)) if kk >= 1 else kk
        s = up(sp, kk); x = int(30 + c * cw + (cw - s.width) / 2); y = int(top + r * chh + (chh - lab - s.height))
        im.paste(s, (x, y), s)
        if label:
            t = name.replace('_', ' ')[:28]; tw = d.textlength(t, font=font(11))
            d.text((30 + c * cw + (cw - tw) / 2, top + (r + 1) * chh - lab + 1), t, font=font(11), fill=TXT)
    return im

def short(n):
    for c in ('hammer_knight_', 'swordsman_', 'archer_', 'mage_', 'assassin_'):
        if n.startswith(c): return n[len(c):]
    return n
def mname(p): b = os.path.basename(p); return b.split('_', 1)[1] if '_' in b else b
def first(path, fs):
    s = Image.open(path).convert('RGBA').crop((0, 0, fs, fs)); b = s.getbbox(); return s.crop(b) if b else s

# --- the screenshots
heroes = chars('heroes'); skins = chars('hero_skins'); mons = chars('monsters'); boss = chars('bosses')
shots = [
    ('heroes', grid('Heroes — 5 classes x 4 tiers', '8 directions • idle, walk, attack sheets • + villagers', [(idle(p), os.path.basename(p)) for p in heroes], cell=8)),
    ('skins', grid('Hero Skins', 'demon, starbond, christmas, dragon knight... • 8 directions • idle, walk, attack', [(idle(p), short(os.path.basename(p))) for p in skins], cell=7)),
    ('monsters', grid('Monsters (1/2)', f'{len(mons)} monsters • forest, swamp, snow, lava, heaven, space • 8 directions • idle, walk, attack', [(idle(p), mname(p)) for p in mons[:len(mons) // 2]], cell=7)),
    ('monsters2', grid('Monsters (2/2)', 'every monster: idle, walk and attack sheets in 8 directions + meta.json', [(idle(p), mname(p)) for p in mons[len(mons) // 2:]], cell=7)),
    ('bosses', grid('Bosses', f'{len(boss)} big bosses • 8 directions • idle, walk, attack', [(idle(p), os.path.basename(p).split('_', 1)[1]) for p in boss], cell=6)),
]
fxd = os.path.join(PACK, 'effects'); fx = []
for f in sorted(os.listdir(fxd)):
    if not f.endswith('.json'): continue
    try:
        j = json.load(open(os.path.join(fxd, f))); fr = j['frames']; fr = fr if isinstance(fr, list) else list(fr.values()); r = fr[len(fr) // 2]['frame']
        sp = Image.open(os.path.join(fxd, f[:-5] + '.png')).convert('RGBA').crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h'])); b = sp.getbbox()
        if b: fx.append((sp.crop(b), f[:-5]))
    except Exception: pass
shots.append(('effects', grid('Effects', f'{len(fx)} animated effects • skills, hits, auras, portals • sprite sheets + frame JSON', fx[:96], cell=12, label=False)))
ic = os.path.join(PACK, 'icons', 'items_and_passives'); sk = os.path.join(PACK, 'icons', 'skills')
icons = [(Image.open(os.path.join(ic, f)).convert('RGBA'), f) for f in sorted(os.listdir(ic))] + [(Image.open(os.path.join(sk, f)).convert('RGBA'), f) for f in sorted(os.listdir(sk))]
shots.append(('icons', grid('Icons', f'{len(icons)} item, passive and skill icons', icons[:176], cell=16, label=False)))
pd = os.path.join(PACK, 'environment', 'props_and_buildings')
props = [(Image.open(os.path.join(pd, f)).convert('RGBA'), f) for f in sorted(os.listdir(pd)) if f.endswith('_0.png') or not f[-6:-4].strip('_').isdigit()]
props = [(p.crop(p.getbbox()), n) for p, n in props if p.getbbox()]
shots.append(('environment', grid('Environment', f'{len(os.listdir(pd))} props and buildings • 32 px Wang tilesets', props[:84], cell=12, label=False)))
others = [(idle(p), os.path.basename(p)) for p in chars('npcs') + chars('animals')]
mt = os.path.join(PACK, 'characters', 'mounts')
for n in sorted(os.listdir(mt)): others.append((first(os.path.join(mt, n, 'idle.png'), meta(os.path.join(mt, n))['frame_size']), 'mount ' + n))
pt = os.path.join(PACK, 'characters', 'pets')
for f in sorted(os.listdir(pt)):
    if f.endswith('.png'): others.append((first(os.path.join(pt, f), 64), 'pet ' + f[:-4]))
shots.append(('npcs_mounts', grid('NPCs, Animals, Mounts, Pets', 'town people, farm animals, horses, wolves, dragons... • 8 directions', others, cell=10)))
for i, (n, im) in enumerate(shots): im.save(os.path.join(OUT, f'{i + 1:02d}_{n}.png'))

# --- the cover (itch.io: 630 x 500)
W, H = 630, 500; cv = bg(W, H); d = ImageDraw.Draw(cv)
b = idle(next(p for p in boss if 'mourncrown' in p)); bb = up(b, min(330 / b.height, 2.6)); bb.putalpha(bb.getchannel('A').point(lambda a: int(a * 0.55)))
cv.paste(bb, ((W - bb.width) // 2, 70), bb)
line = [p for p in heroes if p.endswith('tier4')]
xs = W / (len(line) + 1)
for i, p in enumerate(line):
    s = up(idle(p), 3); cv.paste(s, (int(xs * (i + 1) - s.width / 2), 405 - s.height), s)
d.rectangle([0, 405, W, H], fill=(12, 8, 6))
t = 'MOURNCROWN'; f = font(54, True); d.text(((W - d.textlength(t, font=f)) / 2 + 3, 13), t, font=f, fill=(0, 0, 0)); d.text(((W - d.textlength(t, font=f)) / 2, 10), t, font=f, fill=GOLD)
t = 'Dark Fantasy Top-Down RPG Pack'; f = font(22); d.text(((W - d.textlength(t, font=f)) / 2, 78), t, font=f, fill=TXT)
n_png = sum(1 for _, _, fs in os.walk(PACK) for x in fs if x.endswith('.png'))
for i, t in enumerate([f'{n_png:,} PNG sprites • 8 directions • animated', f'{len(heroes)} heroes • {len(skins)} skins • {len(mons)} monsters • {len(boss)} bosses • {len(fx)} effects']):
    f = font(17 if i == 0 else 15); d.text(((W - d.textlength(t, font=f)) / 2, 420 + i * 30), t, font=f, fill=GOLD if i == 0 else TXT)
cv.save(os.path.join(OUT, '00_cover_630x500.png'))

# --- animated GIF: the top heroes and some skins walking toward the viewer
def walk_trim(p):
    fr = walk(p); box = None
    for f in fr:
        b = f.getbbox()
        if b: box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    return [f.crop(box) for f in fr] if box else fr
walkers = [walk_trim(p) for p in line + [skins[i] for i in (0, 5, 9, 17)]]
GW, GH = 1040, 200; frames = []
for i in range(8):
    fr = bg(GW, GH).convert('RGBA')
    for j, ws in enumerate(walkers):
        sp = up(ws[i % len(ws)], 2); x = int(GW / (len(walkers) + 1) * (j + 1) - sp.width / 2); fr.paste(sp, (x, GH - 14 - sp.height), sp)
    frames.append(fr.convert('P', palette=Image.ADAPTIVE))
frames[0].save(os.path.join(OUT, '10_heroes_walk.gif'), save_all=True, append_images=frames[1:], duration=110, loop=0, disposal=2)
print('png sprites', n_png)
