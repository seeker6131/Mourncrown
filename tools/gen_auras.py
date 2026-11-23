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
}
if __name__ == '__main__':
    only = set(sys.argv[1:]); b0 = P.call('GET', '/balance')['credits']['usd']
    for k, (ground, back) in AURAS.items():
        if only and k not in only: continue
        print(*V.one(f'fxa_{k}_ground', ground, None), flush=True)
        print(*V.one(f'fxa_{k}_back', back, None), flush=True)
    V.copy_to_game()
    b1 = P.call('GET', '/balance')['credits']['usd']; print(f'BALANCE ${b0:.3f} -> ${b1:.3f} (used ${b0 - b1:.3f})')
