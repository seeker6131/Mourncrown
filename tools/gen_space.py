"""🌌 The space map (director 10 Dec: "a space map for the whole server — hard monsters, the top heroes can stand, the best drops").
Sci-fi, NOT the starry heaven throne (tl12 / mo32-36): a wrecked alien space station on an asteroid.
python3 -I tools/gen_space.py [key ...]   (key 'stand' = only the standing pictures first: the sample step)"""
import os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_chars as G
G.PL = ''
ST = ', top-down pixel art, dark sci-fi space colours: gunmetal grey, deep violet and black with glowing cyan and toxic green lights, soft shading'
D4 = G.D4
SPECS = [
 ('mo40', 48, D4, 'alien void crab, a big armoured crab-like alien with a jagged violet crystal shell on its back, two glowing cyan eyes on stalks, four thick legs and two large pincers crackling with green plasma' + ST,
  [('walk', 'scuttling forward'), ('attack', 'snapping both plasma pincers forward')]),
 ('mo41', 48, D4, 'sentinel robot drone, a floating round gunmetal war machine with one big glowing red eye, small thrusters underneath, two short cannon arms and antenna fins' + ST,
  [('walk', 'hovering forward'), ('attack', 'firing a red laser beam forward from its eye')]),
 ('mo42', 48, D4, 'alien raider soldier, a tall thin grey-skinned alien with a big smooth head and large black eyes, wearing dark violet sci-fi armour with glowing cyan seams, holding a plasma rifle' + ST,
  [('walk', 'marching forward with the rifle ready'), ('attack', 'firing a burst of cyan plasma bolts forward from the rifle')]),
 ('mo43', 64, D4, 'giant asteroid sandworm, a thick segmented worm with rocky grey plates, a round mouth ringed with glowing orange teeth, bursting up out of the ground' + ST,
  [('walk', 'burrowing forward through the ground'), ('attack', 'rearing up and slamming its open jaws down forward')]),
 ('mo44', 48, D4, 'floating void squid, a translucent deep violet jellyfish-squid with a glowing pink brain inside its bell and long trailing tentacles sparkling with stardust' + ST,
  [('walk', 'drifting forward with tentacles waving'), ('attack', 'lashing its glowing tentacles forward')]),
 ('bs20', 128, D4, 'colossal alien overlord, a huge four-armed alien warlord in black and violet sci-fi power armour with a glowing green core in its chest, a crown of crystal spikes, holding two plasma blades' + ST,
  [('walk', 'stomping forward heavily'), ('attack', 'swinging both plasma blades in a huge cross slash'),
   ('special', 'raising all four arms as green meteors rain down around it'),
   ('die', 'collapsing to its knees as its chest core shatters into green light')]),
]
if __name__ == '__main__':
    args = sys.argv[1:]; stand = 'stand' in args; only = {a for a in args if a != 'stand'}
    todo = [(k, s, d, desc, [] if stand else an) for k, s, d, desc, an in SPECS if (not only or k in only) and not G.STATE.get(k, {}).get('zip')]
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(G.run, todo): print(*r, flush=True)
