"""Cute damage numbers (director 10 Dec: "prettier damage numbers that pop like a bubble and burst into fireworks").
Digits 0-9 + a CRIT label = PixelLab map objects (side view) -> art-source/pixellab/dmg/; pop bursts = /vfx lite.
python3 -I tools/gen_dmgfx.py [digits|fx|crit]"""
import os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P, gen_vfx2 as V
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art-source', 'pixellab', 'dmg'); os.makedirs(OUT, exist_ok=True)
NAMES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
DS = ('a single big chunky rounded bubble-letter number "{d}" ({n}), cute cartoon game font, solid cream white fill with a soft pink shading at the bottom '
      'and a small glossy white shine at the top left, thick dark outline, upright, centered, only the one number, nothing else, pixel art')
FX = [
 ('fx_pop_crit', 'a cute firework pop: a small round soap bubble bursts in the middle and sprays out a ring of pastel pink, gold, mint and sky blue stars, hearts and sparkles that fly outward and twinkle out, 0.6 seconds, no loop'),
 ('fx_pop_small', 'a tiny cute bubble pop: a small shiny round soap bubble bursts into a few white and pastel pink sparkles and tiny droplets, very fast, 0.35 seconds, no loop'),
]
def digit(i):
    out = os.path.join(OUT, f'd{i}.png')
    if os.path.exists(out): return i, 'exists'
    P.map_object(DS.format(d=i, n=NAMES[i]), 32, 32, out, view='side'); return i, 'ok'
if __name__ == '__main__':
    what = sys.argv[1:] or ['digits', 'fx']
    if 'digits' in what:
        with cf.ThreadPoolExecutor(3) as ex:
            for r in ex.map(digit, range(10)): print(r)
    if 'crit' in what:
        P.map_object('a cute cartoon game burst badge with the word "CRIT!" in chunky bubble letters, gold and pink, small stars around it, thick dark outline, pixel art', 64, 32, os.path.join(OUT, 'crit.png'), view='side')
    if 'burst' in what:   # (director 10 Dec: a crit number sits on a bold spiky starburst — everyone sees "a crit!" at once)
        SB = ['a bold comic-book starburst explosion shape with many sharp jagged spikes, bright yellow centre fading to orange then red at the spike tips, thick black outline, flat empty centre with no text, pixel art',
              'a big spiky comic impact burst badge, twelve long sharp points, hot orange and gold with a white-yellow centre, crimson tips, thick dark outline, empty middle, no text, pixel art',
              'a jagged lightning-edged starburst sticker, bright gold and orange with a red outer ring of spikes, white glowing middle left empty, thick black outline, no text, pixel art',
              'a comic POW explosion cloud shape with sharp zigzag spikes all around, yellow inside, orange and red edges, thick black outline, empty centre, no letters, pixel art']
        def sb(i):
            out = os.path.join(OUT, f'burst_{i}.png')
            if not os.path.exists(out): P.map_object(SB[i], 64, 64, out, view='side')
            return i
        with cf.ThreadPoolExecutor(2) as ex: print(list(ex.map(sb, range(4))))
    if 'fx' in what:
        V.OUT = OUT; V.STYLE = ' Bright cute pastel pixel art effect seen from the front, transparent background, readable at small size.'
        with cf.ThreadPoolExecutor(2) as ex:
            for r in ex.map(lambda j: V.one(j[0], j[1], None), FX): print(r)
