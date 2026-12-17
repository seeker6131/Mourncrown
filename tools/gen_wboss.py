"""🌋 World boss art (director 26 Nov: bigger than the roaming bosses, still sharp). Uses gen_chars.run (same state file / zip).
python3 -I tools/gen_wboss.py [anims]   — without 'anims' only the character (sample), with it the walk / attack / special too"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_chars as G
DESC = ('colossal fallen titan king in cracked black-and-gold plate armour, a huge crown of black thorns dripping molten gold, '
        'torn deep purple royal cape, glowing violet eyes, a burning violet heart visible through a crack in the chest plate, '
        'holding a giant two-handed cursed greatsword with glowing violet runes, standing facing the viewer, symmetrical, imposing')
ANIMS = [('walk', 'slowly stomping forward'), ('attack', 'swinging the giant greatsword down in a heavy slash'),
         ('special', 'raising the greatsword high to the sky and slamming it into the ground with a violet shockwave')]
if __name__ == '__main__' and 'moves' not in sys.argv[1:]:
    print(G.run(('bs7', 192, G.D4, DESC, ANIMS if 'anims' in sys.argv[1:] else [])))
    print(G.P.call('GET', '/balance')['credits'])

# round 2 (director 26 Nov: "the boss runs and moves around; realistic running in every direction"): every move in 8 directions,
# skeleton-v3 keeps the standing look (sword, cape, crown). python3 -I tools/gen_wboss.py moves
SK = lambda act: {'mode': 'skeleton-v3', 'frame_count': 8, 'action_description': act}
MOVES = [('walk', SK('running heavily forward, armoured legs pounding the ground, torn purple cape flowing behind, greatsword held low at its side')),
         ('attack', SK('swinging the giant greatsword from high over the right shoulder down across the body in a heavy slash')),
         ('special', SK('raising the greatsword high above the head with both hands, then slamming it down into the ground'))]
if __name__ == '__main__' and 'moves' in sys.argv[1:]:
    import concurrent.futures as cf
    import gen_anim as A
    b0 = A.bal(); jobs = [(n, [d], x) for n, x in MOVES for d in G.D8]
    with cf.ThreadPoolExecutor(3) as ex:
        for j, r in zip(jobs, ex.map(lambda j: A.animate('bs7', *j), jobs)): print(j[0], j[1], r, flush=True)
    print('zip', A.zip_of('bs7')); b1 = A.bal(); print(f'WBOSS BALANCE ${b0} -> ${b1}  (used ${b0 - b1:.4f})', flush=True)
