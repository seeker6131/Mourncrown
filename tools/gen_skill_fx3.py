"""⚔ The skills that had no designed effect (director 3 Dec: "every skill's effect grand and beautiful, the angles exact").
PRO PixelLab VFX, same pipeline as tools/gen_vfx2.py -> art-source/pixellab/vfx2/fx_sk_<id>.* -> src/assets/td/fx/.
Line-shaped effects (pierce / shot / thrust / dash) are drawn pointing to the RIGHT, horizontal: the game rotates them
to the exact aim (world/tdCombat.ts SK_ROT). Round ones are centred, seen from the front and above.
python3 -I tools/gen_skill_fx3.py [key ...]"""
import os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_vfx2 as V
import pixellab_api as P
R = ', drawn horizontal pointing to the right, from the left edge to the right edge, 0.8 seconds, no loop'
C = ', centred, seen from the front and above, leave the middle clear for the character, 0.9 seconds, no loop'
G = ', centred on the ground, seen from the front and above, 1 second, no loop'
JOBS = [
 ('fx_sk_s4_judgment', 'PRO a heavenly judgment: a giant golden sword of light crashes into the ground, a cross of holy light and a wide golden shockwave ring with flying sparks' + G),
 ('fx_sk_s5_heaven', 'PRO a heavenly lightning sword strike: a huge blue-white lightning blade slams into the ground, branching lightning and a wide electric shockwave ring with golden sparks' + G),
 ('fx_sk_s5_storm', 'PRO a divine sword storm: many glowing golden and white sword slashes whirling in a full circle, bright arcs and sparkling trails spinning fast' + C),
 ('fx_sk_s5_wings', 'PRO a god of war awakening: huge radiant golden angel wings of light unfold behind the middle, feathers of light drifting, a bright golden aura' + C),
 ('fx_sk_s3_pounce', 'PRO a pouncing sword landing: a curved steel-blue sword arc crashes down with a burst of dust and a short shockwave' + G),
 ('fx_sk_s4_execute', 'PRO an executioner sword strike: one massive crimson and gold crescent slash with a heavy impact flash and flying sparks' + R),
 ('fx_sk_s5_blades', 'PRO a falling sword of light: a glowing golden-white sword plunges straight down from the sky into the ground and bursts into light and sparks' + G),
 ('fx_sk_a4_storm', 'PRO an emerald arrow storm hitting one spot: glowing green arrows rain down and burst into emerald light, leaves and wind' + G),
 ('fx_sk_a5_sky', 'PRO a sky-piercing arrow: a long glowing sky-blue and white arrow streak with a spiral of wind around it and a bright burst at the tip' + R),
 ('fx_sk_a5_star', 'PRO a falling star arrow: a shining golden star-arrow streaks down from the sky and explodes into stardust and sparkles on the ground' + G),
 ('fx_sk_a5_gale', 'PRO breath of the sky: a strong swirling wind of pale green and white spirals up around the middle with glinting leaves and light' + C),
 ('fx_sk_a3_snare', 'PRO a shadow-pinning arrow hit: a dark violet arrow strikes the ground and shadow chains burst out in a ring' + G),
 ('fx_sk_a4_leap', 'PRO a backflip arrow volley: three glowing green arrow streaks fanning out with a gust of wind' + R),
 ('fx_sk_a5_hunt', 'PRO a god-slaying arrow: one enormous radiant cyan arrow of lightning streaks through with a blinding burst and shockwave at the tip' + R),
 ('fx_sk_m4_meteor', 'PRO a blood meteor impact: a crimson flaming meteor crashes into the ground and explodes into red fire, embers and black smoke' + G),
 ('fx_sk_m5_comet', 'PRO a comet strike: a brilliant blue-white comet with a long glowing tail crashes into the ground and explodes into starlight and ice-blue fire' + G),
 ('fx_sk_m5_galaxy', 'PRO a milky way spear: a long spear of swirling violet and blue galaxy light full of stars streaks through and bursts at the tip' + R),
 ('fx_sk_m5_nova', 'PRO a supernova: a star collapses into a blinding white-gold point and explodes outward in a huge ring of fire, light and stardust' + G),
 ('fx_sk_m3_frost', 'PRO an ice prison: jagged pale blue ice crystals burst up out of the ground and freeze into a cage with frost mist' + G),
 ('fx_sk_m4_hole', 'PRO a black hole: a swirling disc of dark purple and black energy pulls glowing particles inward, then collapses into a violet burst' + G),
 ('fx_sk_m5_freeze', 'PRO a north star frost strike: a glowing ice-blue star falls and shatters on the ground into ice spikes and snow sparkles' + G),
 ('fx_sk_t4_titan', 'PRO a titan ground smash: the ground cracks in a big ring, rocks fly up and an orange shockwave spreads out with dust' + G),
 ('fx_sk_t5_wrath', 'PRO the wrath of a god hammer: a giant golden hammer of light smashes the ground, lightning cracks spread in a ring and golden rocks fly up' + G),
 ('fx_sk_t5_sanct', 'PRO a holy sanctuary: a large dome of golden-white holy light with glowing runes rises around the middle and shimmers' + C),
 ('fx_sk_t5_judge', 'PRO a wave of heavenly protection: a wide ring of golden holy light and feathers sweeps outward from the middle with a bright flash' + C),
 ('fx_sk_t3_chain', 'PRO a chain whirl: heavy iron chains with glowing orange links lash out in a circle and snap back to the middle' + C),
 ('fx_sk_t4_stun', 'PRO a sky-quelling hammer blow: a heavy hammer impact with a blinding yellow flash, spinning stun stars and a ring of dust' + G),
 ('fx_sk_t5_pull', 'PRO heaven-pulling earth smash: a vortex of golden light pulls inward, then the ground explodes with rocks and a golden shockwave' + C),
]
if __name__ == '__main__':
    only = set(sys.argv[1:]); jobs = [j for j in JOBS if not only or j[0] in only]
    b0 = P.call('GET', '/balance')['credits']['usd']
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda j: V.one(j[0], j[1], None), jobs): print(*r, flush=True)
    V.copy_to_game()
    print(f"BALANCE ${b0:.3f} -> ${P.call('GET', '/balance')['credits']['usd']:.3f}", flush=True)
