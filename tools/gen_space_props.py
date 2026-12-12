"""🌌 Props and icons of the space map (director 10 Dec). Same pipeline as gen_divine_props.py:
props -> art-source/pixellab/guild/pp_sp_<name>.png (tools/import_guild_art.py -> src/assets/td/obj) · icons -> src/assets/icons/<id>.webp
python3 -I tools/gen_space_props.py [key ...]"""
import os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_divine_props as D
D.TAIL = (', a single object, seen from the front and slightly above like a classic 2D top-down RPG, upright, not isometric, '
          'no ground around it, pixel art, dark sci-fi colours: gunmetal grey, deep violet, glowing cyan and green lights, soft shading')
JOBS = [
    ('pp_sp_wreck', 'the broken wrecked hull of a small crashed spaceship, torn grey metal plates, a cracked cockpit window and sparking wires', 112),
    ('pp_sp_dish', 'a tall satellite dish antenna tower of dark steel with a blinking red light on top', 80),
    ('pp_sp_crystal', 'a cluster of large glowing toxic green and violet alien crystals growing from dark rock', 56),
    ('pp_sp_pod', 'a round sci-fi escape pod lying open, white and grey metal with a glowing cyan window', 56),
    ('pp_sp_tank', 'a tall cylindrical sci-fi fuel tank with yellow and black hazard stripes and glowing green liquid inside a window', 56),
    ('pp_sp_reactor', 'a sci-fi energy reactor pylon of dark metal with a glowing pulsing cyan core in the middle', 72),
    ('pp_sp_rock', 'a big jagged dark grey asteroid boulder with small craters and a few glowing green crystal veins', 64),
    ('pp_sp_crate', 'a stack of two dark metal sci-fi cargo crates with glowing cyan stripes', 44),
    ('pp_sp_lamp', 'a slim sci-fi floor lamp post of dark steel with a glowing cyan light bar', 40),
    ('pp_sp_gate', 'a tall round sci-fi stargate portal ring of dark metal with glowing cyan runes and a swirling blue-violet space vortex inside', 112),
]
ICONS = [
    ('mat_stardust', 'a small sharp glowing star fragment shard, bright white-gold core with cyan sparkles'),
    ('mat_spacecore', 'a round glowing sci-fi energy core orb in a dark metal frame, bright cyan and violet light'),
    ('ic_spacesuit', 'a sci-fi astronaut space helmet, white and silver with a glowing cyan visor'),
]
if __name__ == '__main__':
    only = set(sys.argv[1:]); os.makedirs(D.PROPS, exist_ok=True); os.makedirs(D.RAW_I, exist_ok=True)
    jobs = [(D.prop, j) for j in JOBS if not only or j[0] in only] + [(D.icon, j) for j in ICONS if not only or j[0] in only]
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda fj: fj[0](*fj[1]), jobs): print(*r, flush=True)
