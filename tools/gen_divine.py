"""🌑 The divine content (director 3 Dec): monsters of the land above heaven + the two bosses (map boss, sky-dungeon titan).
python3 -I tools/gen_divine.py [key ...]     zips -> art-source/pixellab/chars/<key>.zip (state in state.json, re-run safe)"""
import os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_chars as G
import gen_anim as A
G.PL = ''
ST = ', top-down pixel art, radiant white marble, pale gold and soft sky-blue colours, holy celestial glow, soft shading'
D4 = G.D4
SPECS = [
 ('mo22', 48, D4, 'celestial soldier angel in white and gold plate armour, small feathered wings, glowing halo, golden spear and round sun shield' + ST,
  [('walk', 'marching forward'), ('attack', 'thrusting the golden spear forward')]),
 ('mo23', 48, D4, 'fallen angel archer with grey-gold torn wings, hooded white robe with gold trim, bow made of light' + ST,
  [('walk', 'gliding forward'), ('attack', 'drawing the light bow and shooting a glowing arrow forward')]),
 ('mo24', 64, D4, 'hulking golem made of white storm clouds bound by golden rings, a glowing blue lightning core in its chest' + ST,
  [('walk', 'drifting forward heavily'), ('attack', 'slamming both cloud fists down with a flash of lightning')]),
 ('mo25', 64, D4, 'majestic golden lion with large feathered white wings and a radiant sun mane' + ST,
  [('walk', 'prowling forward'), ('attack', 'pouncing forward with a roar and golden claws')]),
 ('bs9', 128, D4, 'towering six-winged archangel in shining gold and white armour, cracked halo, face hidden by a golden mask, holding a huge flaming greatsword' + ST,
  [('walk', 'walking forward slowly, wings moving'), ('attack', 'swinging the flaming greatsword in a huge slash'),
   ('special', 'raising the greatsword to the sky as a pillar of holy light crashes down around it'),
   ('die', 'dropping to its knees as its wings fade into falling feathers of light')]),
 ('bs8', 128, D4, 'colossal sky titan of white marble and gold with clouds flowing around its shoulders, a crown of floating stars and a giant golden hammer' + ST,
  [('walk', 'stomping forward'), ('attack', 'swinging the giant golden hammer down hard'),
   ('special', 'raising the hammer and smashing the ground so rings of golden shockwaves burst out'),
   ('die', 'cracking apart into pieces of marble and drifting clouds')]),
 # ── more monsters (director 3 Dec: "many kinds, no boredom") — map 1 golden clouds / map 2 storm temple / map 3 star throne
 ('mo26', 32, D4, 'small chubby cherub angel with tiny white wings and a halo, holding a glowing golden holy book' + ST,
  [('walk', 'fluttering forward'), ('attack', 'opening the book and firing a small beam of holy light')]),
 ('mo27', 64, D4, 'golden pegasus horse with large white feathered wings and a mane of light' + ST,
  [('walk', 'trotting forward'), ('attack', 'rearing up and kicking forward with glowing hooves')]),
 ('mo28', 48, D4, 'storm valkyrie warrior woman with silver winged helmet, blue and white armour, crackling lightning spear' + ST,
  [('walk', 'striding forward'), ('attack', 'hurling the lightning spear forward')]),
 ('mo29', 48, D4, 'garuda warrior, eagle-headed humanoid with golden feathers, red and gold Thai temple armour, a curved golden blade' + ST,
  [('walk', 'stalking forward with wings half open'), ('attack', 'slashing forward with the curved golden blade')]),
 ('mo30', 64, D4, 'thunder naga serpent with a jewelled golden crest and blue-white scales, sparks of lightning along its body' + ST,
  [('walk', 'slithering forward'), ('attack', 'rearing up and spitting a bolt of lightning forward')]),
 ('mo31', 48, D4, 'stormcloud spirit ram with curling golden horns and a body of dark grey cloud flashing with lightning' + ST,
  [('walk', 'charging forward'), ('attack', 'ramming forward with its glowing horns')]),
 ('mo32', 48, D4, 'star knight in deep navy armour covered with tiny glowing stars, a sword shaped like a comet' + ST,
  [('walk', 'marching forward'), ('attack', 'swinging the comet sword in a starry slash')]),
 ('mo33', 48, D4, 'floating nebula wraith, a hooded ghost made of violet and blue space dust with glowing star eyes' + ST,
  [('walk', 'floating forward'), ('attack', 'reaching forward and releasing a burst of stardust')]),
 ('mo34', 64, D4, 'giant stag made of constellations, a translucent dark blue body outlined by glowing star points and antlers of starlight' + ST,
  [('walk', 'walking forward'), ('attack', 'charging forward with its starlight antlers')]),
 ('mo35', 48, D4, 'ophanim angel, golden interlocking wheels covered with many glowing eyes, surrounded by small flames, floating' + ST,
  [('walk', 'rolling forward through the air'), ('attack', 'spinning fast and firing rays of light from its eyes')]),
 ('mo36', 48, D4, 'comet hound, a sleek wolf of blazing white-blue fire with a long glowing comet tail' + ST,
  [('walk', 'running forward'), ('attack', 'lunging forward with a blazing bite')]),
 ('bs10', 128, D4, 'mighty thunder god with a long white beard, blue and gold armour, a crown of storm clouds, holding a golden vajra thunderbolt' + ST,
  [('walk', 'striding forward'), ('attack', 'swinging the vajra so a lightning bolt strikes forward'),
   ('special', 'raising the vajra to the sky as many lightning bolts rain down around him'),
   ('die', 'falling to one knee as the storm around him fades')]),
 ('bs11', 128, D4, 'king of the stars on a floating throne of gold, a cloak of deep space full of galaxies, a crown of bright stars, holding a sceptre with a small sun' + ST,
  [('walk', 'floating forward on the throne'), ('attack', 'pointing the sceptre and firing a beam of starlight'),
   ('special', 'raising the sceptre as meteors fall from the sky around him'),
   ('die', 'dissolving into a cloud of fading stars')]),
 ('bs12', 128, D4, 'giant king garuda, an enormous eagle-headed god with golden feathered wings, red and gold Thai royal armour and a jewelled crown' + ST,
  [('walk', 'stalking forward with wings spread'), ('attack', 'striking forward with huge golden talons'),
   ('special', 'beating its wings so a golden whirlwind blasts outward'),
   ('die', 'collapsing with its wings folding as golden feathers scatter')]),
 ('bs13', 128, D4, 'colossal Thai temple guardian giant (yaksha) with green and gold skin, fierce fanged face, ornate golden crown and a huge club' + ST,
  [('walk', 'stomping forward'), ('attack', 'swinging the huge club down'),
   ('special', 'slamming the club into the ground so golden cracks spread outward'),
   ('die', 'crumbling into gold-flecked stone')]),
]
if __name__ == '__main__':
    only = set(sys.argv[1:]); todo = [s for s in SPECS if (not only or s[0] in only) and not G.STATE.get(s[0], {}).get('zip')]
    b0 = A.bal()
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(G.run, todo): print(*r, flush=True)
    b1 = A.bal(); print(f'DIVINE BALANCE ${b0} -> ${b1}  (used ${b0 - b1:.4f})', flush=True)
