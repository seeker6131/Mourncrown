"""⚔ The team dungeon "ดันเจี้ยนพิเศษ (ทีม)" (director 11 Dec: a party of 2-4, 3 different stages a day, the best rewards).
Three stages, each its own look: 1 the sunken coral palace, 2 the clockwork forge, 3 the hall of nightmare mirrors.
python3 -I tools/gen_teamdng.py [key ...]   (key 'stand' = only the standing pictures first: the sample step)"""
import os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_chars as G
G.PL = ''
D4 = G.D4
SEA = ', top-down pixel art, deep sunken ruins colours: teal, sea green, pale coral pink and wet stone grey with soft bioluminescent glow, soft shading'
FORGE = ', top-down pixel art, dark forge colours: soot black, tarnished brass, copper and iron with glowing orange molten light, soft shading'
DREAM = ', top-down pixel art, nightmare colours: black, deep indigo and silver glass with cold violet and pale cyan glow, soft shading'
SPECS = [
 # 1 — the sunken coral palace
 ('mo45', 48, D4, 'coral golem, a hulking humanoid made of pink and white coral branches and barnacled stones, glowing teal eyes, seaweed hanging from its arms' + SEA,
  [('walk', 'lumbering forward heavily'), ('attack', 'slamming both coral fists down forward')]),
 ('mo46', 48, D4, 'merfolk spear warrior, a green-scaled fish-man with fin crest and gills, wearing shell armour, holding a long trident' + SEA,
  [('walk', 'walking forward with the trident ready'), ('attack', 'thrusting the trident forward hard')]),
 ('mo47', 48, D4, 'abyssal angler fish floating above the ground, a dark round fish with a huge fanged mouth and a glowing teal lure on a stalk over its head' + SEA,
  [('walk', 'swimming forward through the air'), ('attack', 'lunging forward with its huge fanged jaws open')]),
 ('bs21', 128, D4, 'kraken queen, a giant sea witch with the upper body of a pale crowned woman in coral and pearl armour and a huge lower body of dark teal octopus tentacles, holding a coral sceptre' + SEA,
  [('walk', 'gliding forward on writhing tentacles'), ('attack', 'whipping two huge tentacles down forward'),
   ('special', 'raising the sceptre as a whirlpool of water swirls around her'), ('die', 'sinking down as her tentacles go limp and her crown falls')]),
 # 2 — the clockwork forge
 ('mo48', 48, D4, 'brass clockwork automaton soldier, a riveted brass humanoid robot with a round glass head showing turning gears, a hammer for one hand' + FORGE,
  [('walk', 'marching forward stiffly'), ('attack', 'swinging its hammer arm down forward')]),
 ('mo49', 32, D4, 'small fire imp blacksmith, a red-skinned imp with a soot leather apron and tiny horns, holding glowing tongs and a red-hot ingot' + FORGE,
  [('walk', 'scampering forward'), ('attack', 'throwing a glowing hot ingot forward')]),
 ('mo50', 48, D4, 'molten iron slime, a bubbling blob of glowing orange molten metal with a black cooled crust and floating bolts and gears inside' + FORGE,
  [('walk', 'oozing forward'), ('attack', 'rearing up and splashing molten metal forward')]),
 ('bs22', 128, D4, 'iron colossus, a towering steam-powered iron war golem with a furnace glowing in its open chest, smoking chimney shoulders and a giant spiked anvil fist' + FORGE,
  [('walk', 'stomping forward with steam bursting from its joints'), ('attack', 'smashing its giant anvil fist down forward'),
   ('special', 'opening its chest furnace and blasting a wave of fire'), ('die', 'falling apart as its furnace goes dark and steam pours out')]),
 # 3 — the hall of nightmare mirrors
 ('mo51', 48, D4, 'mirror phantom, a ghostly figure made of cracked silver glass shards in the shape of a hooded person, cold violet light inside the cracks' + DREAM,
  [('walk', 'gliding forward with shards floating'), ('attack', 'slashing forward with a long glass shard blade')]),
 ('mo52', 48, D4, 'shadow jester, a thin grinning harlequin in black and indigo diamond-pattern clothes with a white mask and bells on its hat, holding two curved daggers' + DREAM,
  [('walk', 'skipping forward'), ('attack', 'spinning and slashing forward with both daggers')]),
 ('mo53', 48, D4, 'crystal nightmare spider, a large spider made of black glass with glowing violet crystal spikes on its back and many pale cyan eyes' + DREAM,
  [('walk', 'crawling forward'), ('attack', 'rearing up and stabbing forward with its crystal front legs')]),
 ('bs23', 128, D4, 'nightmare mirror queen, a tall regal queen with a cracked porcelain mask, a huge gown made of shattered mirror pieces, floating, with a ring of small mirrors orbiting her' + DREAM,
  [('walk', 'floating forward with her mirror ring turning'), ('attack', 'thrusting her hand forward as mirror shards fly forward'),
   ('special', 'spreading her arms as the orbiting mirrors flash with violet light'), ('die', 'shattering into a burst of mirror shards')]),
]
if __name__ == '__main__':
    args = sys.argv[1:]; stand = 'stand' in args; only = {a for a in args if a != 'stand'}
    todo = [(k, s, d, desc, [] if stand else an) for k, s, d, desc, an in SPECS if (not only or k in only) and not G.STATE.get(k, {}).get('zip')]
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(G.run, todo): print(*r, flush=True)
