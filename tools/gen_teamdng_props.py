"""⚔ Props, ground and icons of the team dungeon "ดันเจี้ยนพิเศษ (ทีม)" (director 11 Dec: every picture generated, never a repeat).
The three stages dress the divine plan (TopDownScene divDress) with their own pieces: pp_tc_* coral palace, pp_tf_* forge,
pp_tm_* mirror hall. props -> art-source/pixellab/guild (tools/import_guild_art.py) · icons -> src/assets/icons
python3 -I tools/gen_teamdng_props.py [key ...]"""
import os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_divine_props as D
B = ', a single object, seen from the front and slightly above like a classic 2D top-down RPG, upright, not isometric, no ground around it, pixel art, '
SEA = B + 'sunken ruins colours: teal, sea green, pale coral pink and wet stone grey with soft bioluminescent glow, soft shading'
FORGE = B + 'dark forge colours: soot black, tarnished brass, copper and iron with glowing orange molten light, soft shading'
DREAM = B + 'nightmare colours: black, deep indigo and silver glass with cold violet and pale cyan glow, soft shading'
JOBS = [
    # 1 the sunken coral palace
    ('pp_tc_pillar', 'a tall broken sunken palace stone column wrapped in pink coral and swaying seaweed', 72, SEA),
    ('pp_tc_brazier', 'a big open giant clam shell holding a glowing teal pearl', 44, SEA),
    ('pp_tc_statue', 'an old weathered stone mermaid statue holding a trident, covered in barnacles and coral', 88, SEA),
    ('pp_tc_crystal', 'a cluster of glowing teal and pink sea anemones and coral', 40, SEA),
    ('pp_tc_fountain', 'a sunken round stone basin with a swirling glowing teal whirlpool of water inside', 64, SEA),
    ('pp_tc_tree', 'a huge branching pink and orange coral tree with small glowing fish around it', 96, SEA),
    ('pp_tc_harp', 'a sunken wooden treasure chest overflowing with gold coins and pearls, covered in barnacles', 48, SEA),
    ('pp_tc_arch', 'a grand sunken palace stone archway overgrown with coral and hanging seaweed, a glowing shell emblem on top', 104, SEA),
    ('pp_tc_gate', 'a tall round stone portal ring covered in coral with a swirling glowing teal water vortex inside', 112, SEA),
    ('pp_tc_cloud1', 'a big rock covered in coral, sea urchins and starfish', 64, SEA),
    ('pp_tc_cloud2', 'a tall clump of long dark green swaying kelp seaweed', 56, SEA),
    # 2 the clockwork forge
    ('pp_tf_pillar', 'a tall iron smokestack pillar with brass rings, smoke and sparks coming out of the top', 72, FORGE),
    ('pp_tf_brazier', 'a small iron crucible on a stand full of glowing orange molten metal', 44, FORGE),
    ('pp_tf_statue', 'a big blacksmith anvil on a stone block with a heavy hammer resting on it', 64, FORGE),
    ('pp_tf_crystal', 'a pile of glowing red-hot iron ingots and brass gears', 40, FORGE),
    ('pp_tf_fountain', 'a large round smelting furnace of dark brick and iron with a glowing open mouth of fire', 80, FORGE),
    ('pp_tf_tree', 'a tall clockwork machine tower of brass gears and pistons with steam puffing out', 96, FORGE),
    ('pp_tf_harp', 'a weapon rack of dark wood holding newly forged swords, axes and spears', 56, FORGE),
    ('pp_tf_arch', 'a grand iron forge gateway with huge brass gears on both sides and a glowing hammer emblem on top', 104, FORGE),
    ('pp_tf_gate', 'a tall round iron portal ring of turning brass cogs with a swirling glowing orange fire vortex inside', 112, FORGE),
    ('pp_tf_cloud1', 'a pile of dark coal and slag rocks with glowing orange cracks', 64, FORGE),
    ('pp_tf_cloud2', 'a stack of iron barrels and wooden crates of ore', 48, FORGE),
    # 3 the hall of nightmare mirrors
    ('pp_tm_pillar', 'a tall slender black marble column with a cracked silver mirror set in it and a violet flame on top', 72, DREAM),
    ('pp_tm_brazier', 'a black iron candelabra with tall violet flame candles', 48, DREAM),
    ('pp_tm_statue', 'a tall ornate standing mirror in a twisted silver frame, the glass showing a dark ghostly face', 88, DREAM),
    ('pp_tm_crystal', 'a cluster of sharp black glass shards with glowing violet edges', 40, DREAM),
    ('pp_tm_fountain', 'a round black glass pool on a silver base with a floating glowing violet eye above it', 64, DREAM),
    ('pp_tm_tree', 'a twisted dead black tree with shattered mirror pieces hanging from its branches like leaves', 96, DREAM),
    ('pp_tm_harp', 'an old broken jester puppet theatre box of black wood with violet curtains', 56, DREAM),
    ('pp_tm_arch', 'a grand black and silver gothic archway with a huge cracked mirror eye emblem on top', 104, DREAM),
    ('pp_tm_gate', 'a tall oval silver mirror portal frame with a swirling violet and pale cyan nightmare vortex inside', 112, DREAM),
    ('pp_tm_cloud1', 'a big floating black glass crystal rock with violet light inside', 64, DREAM),
    ('pp_tm_cloud2', 'a pile of shattered mirror pieces and a broken silver frame', 56, DREAM),
]
ICONS = [
    ('td_shard', 'a sharp glowing shard of a team emblem, three colours swirling inside: teal, molten orange and violet'),
    ('td_box', 'an ornate dark chest bound with brass and coral with a glowing violet lock, three gems on the lid: teal, orange and violet'),
    ('td_scroll', 'a rolled parchment scroll tied with a teal ribbon, three glowing runes on it in teal, orange and violet, soft magic glow'),   # (📜 the bond scroll, 11 Dec)
]
def prop(key, desc, size, tail):
    out = os.path.join(D.PROPS, key + '.png')
    if os.path.exists(out): return key, 'exists'
    try: D.P.map_object(desc + tail, size, size, out, 'high top-down'); return key, 'ok'
    except Exception as e: return key, f'err {e}'
if __name__ == '__main__':
    only = set(sys.argv[1:]); os.makedirs(D.PROPS, exist_ok=True); os.makedirs(D.RAW_I, exist_ok=True)
    jobs = [(prop, j) for j in JOBS if not only or j[0] in only] + [(D.icon, j) for j in ICONS if not only or j[0] in only]
    with cf.ThreadPoolExecutor(2) as ex:
        for r in ex.map(lambda fj: fj[0](*fj[1]), jobs): print(*r, flush=True)
