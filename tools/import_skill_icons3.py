"""The picked round icons (art-source/pixellab/skillicons3/<id>_<NN>.png, chosen by eye) -> src/assets/skills/<id>.webp,
then run tools/pack_atlas.py (the battle buttons and the skill window read the skill atlas)."""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-source', 'pixellab', 'skillicons3'); OUT = os.path.join(ROOT, 'src', 'assets', 'skills')
PICK = {   # id: the try picked (director 22 Nov: round, none alike)
    's5_heaven': 2, 's5_storm': 6, 's5_wings': 11, 'a5_sky': 2, 'a5_star': 7, 'a5_gale': 4,
    'm5_comet': 1, 'm5_galaxy': 9, 'm5_nova': 5, 'a2_fan': 0, 'm3_chain': 2, 't2_recover': 0,
    't5_wrath': 10, 't5_sanct': 2, 't5_judge': 9, 's2_guard': 4, 's3_valor': 9, 't2_slam': 2, 't3_bulwark': 3, 'a3_pierce': 6,
    # 🗡 the assassin (director 10 Dec: every picture new)
    'n2_stab': 13, 'n2_flurry': 13, 'n2_vanish': 1, 'n3_blink': 2, 'n3_lotus': 7, 'n3_mark': 4, 'n3_vanish': 5,
    'n4_rend': 6, 'n4_storm': 4, 'n4_execute': 0, 'n4_vanish': 4, 'n5_reaper': 0, 'n5_lotus': 1, 'n5_doom': 2, 'n5_vanish': 4,
}
if __name__ == '__main__':
    for sid, n in PICK.items():
        p = os.path.join(SRC, f'{sid}_{n:02d}.png')
        if not os.path.exists(p): print('missing', sid); continue
        im = Image.open(p).convert('RGBA'); im = im.crop(im.getbbox())
        s = max(im.size); sq = Image.new('RGBA', (s, s)); sq.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
        sq.save(os.path.join(OUT, sid + '.webp'), lossless=True); print(sid, sq.size)
