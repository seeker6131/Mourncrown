"""💫 Fashion auras sold in the diamond shop (director 23 Nov): each aura = 3 layers so the hero stays clear and it has depth:
  <key>_ground  a flat seal on the ground under the feet (drawn under the hero)        — PixelLab VFX lite, loops
  <key>_back    flames / light rising BEHIND the hero, the middle left clear           — PixelLab VFX lite, loops
  front         a few small sparkles in front, drawn by code (src/world/auraView.ts)
python3 -I tools/gen_auras.py [key ...] -> art-source/pixellab/vfx2/fxa_<key>_*.png/.json, copied to src/assets/td/fx/
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_vfx2 as V
import pixellab_api as P

AURAS = {
  'phoenix': (   # 🔥 เพลิงหงส์ทอง
    'a flat magic seal lying on the ground under the feet of a standing hero, seen from the front and above so it is a wide flat ellipse: '
    'a ring of golden fire with small phoenix feather shapes around its rim, thin glowing gold runes, slowly turning, warm gold and orange, '
    'the centre of the ellipse empty and dark, seamless loop, about 2 seconds',
    'golden phoenix flames rising behind a standing hero: two tall curved plumes of gold and orange fire shaped like phoenix tail feathers '
    'rising up on the left and right sides and arching above, small embers floating up, leave the middle clear for the character, '
    'seamless loop, about 1.5 seconds'),
  'frost': (   # ❄ จันทราเหมันต์
    'a flat magic seal lying on the ground under the feet of a standing hero, seen from the front and above so it is a wide flat ellipse: '
    'a ring of pale icy blue light with a crescent moon pattern and small frost crystals around its rim, thin glowing silver runes, slowly turning, '
    'icy cyan and white, the centre of the ellipse empty and dark, seamless loop, about 2 seconds',
    'two tall separate columns of swirling pale blue frost mist and glittering white snowflakes rising on the left and right of a standing hero, '   # (try 2: the first was a solid grey tube arch)
    'wispy and soft like cold breath in moonlight, not a solid tube, not an arch, open in the middle and open at the top, icy cyan and white, seamless loop, about 1.5 seconds'),
  'forest': (   # 🌿 ป่าวิญญาณ
    'a flat magic seal lying on the ground under the feet of a standing hero, seen from the front and above so it is a wide flat ellipse: '
    'a ring of glowing green spirit roots and vines woven in a circle with small leaves sprouting around its rim, soft emerald light, slowly turning, '
    'emerald and lime green, the centre of the ellipse empty and dark, seamless loop, about 2 seconds',
    'forest spirit energy rising behind a standing hero: two tall curved swirls of glowing emerald green wisps with small green leaves spinning upward '
    'on the left and right sides and arching above, leave the middle clear for the character, seamless loop, about 1.5 seconds'),
  'storm': (   # ⚡ อัสนีม่วง
    'a flat magic seal lying on the ground under the feet of a standing hero, seen from the front and above so it is a wide flat ellipse: '
    'a ring of crackling violet lightning with small electric arcs jumping around its rim, glowing purple runes, slowly turning, '
    'violet and electric blue, the centre of the ellipse empty and dark, seamless loop, about 2 seconds',
    'violet storm energy rising behind a standing hero: two tall curved bolts of crackling purple and electric blue lightning flickering upward '
    'on the left and right sides and arching above, small sparks flying, leave the middle clear for the character, seamless loop, about 1.5 seconds'),
  'blossom': (   # 🌸 บุปผาราตรี
    'a flat magic seal lying on the ground under the feet of a standing hero, seen from the front and above so it is a wide flat ellipse: '
    'a ring of glowing pink night flowers and petals arranged in a circle with soft rose light, small petals drifting around its rim, slowly turning, '
    'soft pink and magenta, the centre of the ellipse empty and dark, seamless loop, about 2 seconds',
    'two tall separate streams of many small glowing pink cherry flower petals spiralling upward on the left and right of a standing hero, '   # (try 2: the first was small and lopsided)
    'soft rose and white glow, open in the middle, about twice as tall as the hero, no dark shapes, seamless loop, about 1.5 seconds'),
  'xmas': (   # 🎄 คริสต์มาส (director 27 Nov: a Christmas aura for everyone)
    'a flat magic seal lying on the ground under the feet of a standing hero, seen from the front and above so it is a wide flat ellipse: '
    'a christmas wreath ring of dark green holly leaves with bright red berries, small golden bells and tiny white snowflakes around its rim, '
    'soft warm golden light, slowly turning, deep green red and gold, the centre of the ellipse empty and dark, seamless loop, about 2 seconds',
    'two tall separate columns of softly swirling white snowflakes mixed with tiny twinkling red and gold star lights rising on the left and right of a standing hero, '
    'gentle like a snowy christmas night, wispy, open in the middle and open at the top, no solid shapes, seamless loop, about 1.5 seconds'),
  'egg': (   # 🥚 ไข่ปาฏิหาริย์ (director 7 Dec: the egg event's aura)
    'a flat magic seal lying on the ground under the feet of a standing hero, seen from the front and above so it is a wide flat ellipse: '
    'a ring of small painted festival eggs in pastel pink, sky blue, mint green and butter yellow with tiny white flowers and grass sprigs between them, '
    'soft warm golden light, slowly turning, the centre of the ellipse empty and dark, seamless loop, about 2 seconds',
    'two tall separate streams of small floating pastel painted eggs and tiny golden sparkles gently spiralling upward on the left and right of a standing hero, '
    'soft spring glow, open in the middle and open at the top, no solid shapes, seamless loop, about 1.5 seconds'),
  'darkbolt': (   # ⚡ อัสนีทมิฬ (director 7 Dec: the egg event's aura — black-purple lightning; try 2 "ugly — make it AAA, with yellow lightning mixed in": PRO artist)
    'PRO a flat magic seal lying on the ground under the feet of a standing hero, seen from the front and above so it is a wide flat ellipse: '
    'a sharp glowing ring of dark violet energy with thin branching electric arcs racing around it, bright golden yellow lightning forks and deep purple '
    'lightning forks crackling across the rim, small white-hot sparks, crisp clean high quality pixel art, the centre of the ellipse empty, seamless loop, about 1 second',
    'PRO a storm aura around a standing hero: thin sharp branching lightning bolts, some bright golden yellow and some deep violet purple with black edges, '
    'striking and flickering up both sides of the hero and arcing over the head, white-hot cores, faint dark purple haze, a few glowing sparks, '
    'crisp clean detailed high quality pixel art like a premium game effect, leave the middle clear for the character, seamless loop, about 1 second'),
}
if __name__ == '__main__':
    only = set(sys.argv[1:]); b0 = P.call('GET', '/balance')['credits']['usd']
    for k, (ground, back) in AURAS.items():
        if only and k not in only: continue
        print(*V.one(f'fxa_{k}_ground', ground, None), flush=True)
        print(*V.one(f'fxa_{k}_back', back, None), flush=True)
    V.copy_to_game()
    b1 = P.call('GET', '/balance')['credits']['usd']; print(f'BALANCE ${b0:.3f} -> ${b1:.3f} (used ${b0 - b1:.3f})')
