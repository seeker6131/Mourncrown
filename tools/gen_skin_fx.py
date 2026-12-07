"""💥 Every skill effect, new, for each gacha skin (director 25 Nov: "whoever wears these skins gets ALL new skill effects —
grand, a little see-through, shards flying, exploding; never stacked on the old ones; SL / LIMITED in the skin's own colours,
LIMITED grander"). One PixelLab VFX (artist pro) per skin x skill + the normal hit -> src/assets/td/fx/fxk_<skin>_<skill>.png/json
(the game plays it instead of everything old: src/world/tdCombat.ts fxS).
python3 -I tools/gen_skin_fx.py [skin ...]      (no args = all 8 skins; files already made are skipped)
"""
import os, sys, shutil, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_vfx2 as V
import pixellab_api as P

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V.OUT = os.path.join(ROOT, 'art-source', 'pixellab', 'skinfx'); os.makedirs(V.OUT, exist_ok=True)
GAME = os.path.join(ROOT, 'src', 'assets', 'td', 'fx')
V.STYLE = (' Pixel art VFX for a fantasy action game seen from the front and above: vivid saturated glowing colours, a bright white-hot core, '
           'luminous glow at the edges, shiny sparkles and twinkling glints, high contrast so it pops on a dark background; keep it readable at small size.')

MID = ', leave the middle clear for the character'
# what each skill does (no colours: the skin's theme gives them); True = around the hero
ACT = {
  'sword': {
    's2_cleave': ('a heavy downward sword cleave: one thick crescent arc slams down and explodes on impact', False),
    's2_whirl': ('a whirlwind sword spin: two circular slash rings sweep around the middle and burst outward', True),
    's2_guard': ('a guard stance: a shield sigil flashes in front of the middle and settles into a glowing aura', True),
    's3_charge': ('a charging thrust: a spear-like streak of energy with speed lines that bursts at the tip', False),
    's3_crusade': ('a double cross slash: two crossed slash arcs forming an X that explode', False),
    's3_valor': ('a war cry: flames of power flare up around the middle', True),
    's4_judgment': ('a giant sword of energy slams down from above into the ground, a cross-shaped blast and a shockwave ring', False),
    's4_blades': ('a blade storm: four swords of energy spin in a ring around the middle with glowing trails', True),
    's4_aegis': ('a great shield of light with a crest forms around the middle and pulses', True),
    's5_heaven': ('a colossal blade of energy and lightning crashes down from the sky and explodes', False),
    's5_storm': ('a divine sword tempest: many blades of energy whirl in a huge spinning storm around the middle', True),
    's5_wings': ('great wings of energy spread open behind the middle with a burst of feathers of light', True),
    'hit': ('a sword hit: a sharp crescent slash flash across the target with sparks', False),
  },
  'archer': {
    'a2_double': ('two arrows hit in quick succession: two impact bursts', False),
    'a2_fan': ('an arrow volley impact: a spray of sparks and splinters', False),
    'a2_focus': ('a hunter focus: energy swirls upward around the middle with a calm glow', True),
    'a3_pierce': ('a piercing arrow hit: a sharp streak bursts through with a ring of wind', False),
    'a3_rain': ('an arrow of energy strikes down into the ground and bursts', False),
    'a3_trap': ('a trap erupts: thorny energy vines burst out of the ground in a circle and lash outward', True),
    'a4_spirit': ('a spirit arrow hit: a glowing beast-shaped burst of energy', False),
    'a4_storm': ('an arrow storm: many glowing arrows rain down into one spot and explode', False),
    'a4_wind': ('a wind king buff: a swirling wind spiral rises around the middle', True),
    'a5_sky': ('a sky-piercing arrow hit: a huge beam of energy blasts through and explodes', False),
    'a5_star': ('a falling star arrow: a shooting star arrow crashes down and explodes in a starburst', False),
    'a5_gale': ('a divine gale: a tornado of wind and feathers of energy swirls around the middle', True),
    'hit': ('an arrow hit: a small sharp burst of energy and splinters', False),
  },
  'mage': {
    'm2_bolt': ('a magic bolt hit: a burst of energy shards and mist', False),
    'm2_fire': ('a fireball hit: a round explosion with embers', False),
    'm2_heal': ('a healing light: sparkles rise from a glowing circle under the middle', True),
    'm3_chain': ('a lightning strike hits from above with crackling sparks', False),
    'm3_arcane': ('a starburst of magic: a magic circle flashes and a ring of star-shaped light bursts outward', True),
    'm3_volley': ('a magic missile hit: an energy burst with tiny stars', False),
    'm4_meteor': ('a meteor crashes into the ground and explodes into fire and smoke', False),
    'm4_void': ('a void spear hit: an energy spear pierces and bursts into dark shards', False),
    'm4_dread': ('a wave of dread: a shockwave ring with shadowy wisps spreads out from the middle', True),
    'm5_comet': ('a comet crashes down and explodes in a huge blast', False),
    'm5_galaxy': ('a galaxy spear hit: a spear of swirling cosmic energy pierces and bursts into stars', False),
    'm5_nova': ('a supernova: a blinding sphere of energy explodes outward from the middle in a huge ring', True),
    'hit': ('a magic hit: a small burst of energy with runes scattering', False),
  },
  'cleric': {
    't2_slam': ('a shield bash: a thick impact shockwave with dust in front', False),
    't2_wall': ('an iron wall stance: plates of light lock together around the middle', True),
    't2_recover': ('a recovery: warm light rises gently around the middle', True),
    't3_quake': ('an earthquake hammer slam: the ground cracks in a ring with dust and flying stones', True),
    't3_ram': ('a charge impact: a burst with dust and speed lines', False),
    't3_bulwark': ('a bulwark shield: a large hexagon barrier forms around the middle', True),
    't4_titan': ('a titan ground smash: the ground cracks in a big ring, rocks fly up and a shockwave spreads out', False),
    't4_fortress': ('a fortress stance: stone-like armor of light builds up around the middle', True),
    't4_lion': ('a lion roar hammer spin: circular hammer shockwaves sweep around the middle with a roaring lion-shaped aura', True),
    't5_wrath': ('a divine hammer of wrath slams down from above, a huge blast and shockwave', False),
    't5_sanct': ('a holy sanctuary: a dome of light with runes forms around the middle', True),
    't5_judge': ('a guardian wave: a great ring of energy bursts outward from the middle', True),
    'hit': ('a hammer hit: a heavy impact flash with sparks', False),
  },
}
# each skin's look (its own colours, clearly) — LIMITED: grander
SKIN = {
  'sk_s_sl2': ('sword', 'sl', 'made of dragon fire: blazing orange and golden flames, molten embers, glinting dragon scales'),
  'sk_s_lt2': ('sword', 'lt', 'made of demonic hellfire: crimson red and black flames, dark smoke, glowing red cracks'),
  'sk_a_sl2': ('archer', 'sl', 'made of moonlight: silver-white and pale blue light, crescent moon glints, starry sparkles'),
  'sk_a_lt2': ('archer', 'lt', 'made of soul fire: violet and purple ghost flames, wisps of spirits, faint skulls of light'),
  'sk_m_sl2': ('mage', 'sl', 'made of frost: icy cyan and white crystals, snowflakes, frozen mist'),
  'sk_m_lt2': ('mage', 'lt', 'made of infernal fire: orange and yellow hellfire, burning skulls, black smoke'),
  'sk_t_sl2': ('cleric', 'sl', 'made of stone and runes: glowing bronze-gold runes, flying rock chunks, warm orange light'),
  'sk_t_lt2': ('cleric', 'lt', 'made of lava: molten orange-red lava, black volcanic rock shards, fiery eruptions'),
  # 🎄 (director 30 Nov: Christmas LIMITED, "grand") — festive light, never fire-and-gore
  'sk_s_xm': ('sword', 'lt', 'made of Christmas magic: brilliant red and gold light, swirling red-and-white candy-cane ribbons of light, bursting white snowflakes and glittering golden stars'),
  'sk_a_xm': ('archer', 'lt', 'made of Christmas magic: vivid emerald green and gold light, jingling golden bells of light, holly leaves, bursting snowflakes and sparkling stars'),
  'sk_m_xm': ('mage', 'lt', 'made of Christmas magic: radiant golden starlight and pure white snow, a big glowing Christmas star bursting, swirling snowflakes and twinkling sparkles'),
  'sk_t_xm': ('cleric', 'lt', 'made of Christmas magic: red, green and gold light, bursting gift-wrap ribbons and bows of light, golden sparkles and a flurry of snowflakes'),
  'sk_s_dm': ('sword', 'dm', 'made of black demonic shadow fire: crimson red and deep violet flames, swirling black smoke, glowing crimson cracks and violet runes, two crossed dark blades of energy'),   # (😈 the 199-baht LIMITED skin: twice as grand)
}
TIER = {'sl': 'grand and glowing, with shards and sparks flying out',
        'lt': 'EPIC and overwhelming: bigger and more explosive, a double shockwave, a storm of shards and glittering sparks flying out',
        'dm': 'LEGENDARY and twice as overwhelming: huge, a double shockwave, a demonic rune circle flashing on the ground, a storm of crimson and violet shards, see-through glowing light'}

def jobs(skins):
    out = []
    for sk in skins:
        cls, tier, look = SKIN[sk]
        for sid, (act, mid) in ACT[cls].items():
            dur = '0.45 seconds' if sid == 'hit' else '1 second'
            out.append((f'fxk_{sk}_{sid}', f'PRO {act}, {look}, {TIER[tier]}, {dur}, no loop' + (MID if mid else ''), None))
    return out

if __name__ == '__main__':
    skins = sys.argv[1:] or list(SKIN)
    only = os.environ.get('ONLY')   # (one effect first: the sample — ONLY=s4_judgment)
    todo = [j for j in jobs(skins) if not os.path.exists(os.path.join(GAME, j[0] + '.json')) and (not only or j[0].endswith('_' + only))]
    b0 = P.call('GET', '/balance')['credits']['usd']; print('todo', len(todo), f'balance ${b0:.3f}', flush=True)
    def run(j):
        if P.call('GET', '/balance')['credits']['usd'] < float(os.environ.get('MIN', 0.8)): return j[0], 'skipped: balance low'
        k, r = V.one(*j)
        for ext in ('.png', '.json'):
            src = os.path.join(V.OUT, k + ext)
            if os.path.exists(src): shutil.copyfile(src, os.path.join(GAME, k + ext))
        return k, r
    with cf.ThreadPoolExecutor(3) as ex:
        for k, r in ex.map(run, todo): print(k, r, flush=True)
    print(f'BALANCE ${b0:.3f} -> ${P.call("GET", "/balance")["credits"]["usd"]:.3f}', flush=True)
