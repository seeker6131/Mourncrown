"""Round skill icons (director 22 Nov: "very beautiful, none alike, every form of every class, round buttons only").
PixelLab /generate-image-v2 (16 tries at 64 px per call; one picked per skill by eye) -> art-source/pixellab/skillicons3/.
Each class keeps its own colours and rim; the 5th form is brighter, starry. The battle button masks the picture to a circle
and draws its own class-coloured ring around it (TdUIScene.buildSkills).
python3 -I tools/gen_skill_icons3.py <id ...>   -> art-source/pixellab/skillicons3/<id>_sheet.png (+ <id>_NN.png)"""
import os, sys, io, json, time, base64, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art-source', 'pixellab', 'skillicons3'); os.makedirs(OUT, exist_ok=True)
SK = {   # id: what is painted inside (the skill's own look — no two alike)
    'v_bash': 'a plain wooden club swung down hard with a dusty impact burst, simple village weapon',
    's2_cleave': 'a steel sword splitting a boulder in two with orange sparks flying',
    's2_whirl': 'a sword spinning in a full circle leaving a silver whirlwind trail',
    's2_guard': 'a round steel shield raised in front with a pale blue guard glow',
    's3_charge': 'a knight lance charging forward with speed lines and a red trail',
    's3_crusade': 'a knightly longsword with a red cross hilt glowing with white holy light',
    's3_valor': 'a lion head crest on a blue banner with golden courage aura',
    's4_judgment': 'a golden sword falling from heaven through clouds onto the ground with a beam of light',
    's4_blades': 'many small holy golden blades circling in a storm',
    's4_aegis': 'a radiant golden shield with a sun emblem and a dome of light',
    'a2_double': 'two arrows flying side by side with green trails',
    'a2_fan': 'five arrows spreading out in a fan shape',
    'a2_focus': 'a hunter eye with a green crosshair focus',
    'a3_pierce': 'one arrow piercing through a heart-shaped target with a bright streak',
    'a3_rain': 'a rain of arrows falling from a dark sky',
    'a3_trap': 'a snare of thorny green vines bursting from the ground',
    'a4_spirit': 'a glowing green spirit deer shaped arrow',
    'a4_storm': 'an emerald storm of glowing arrows swirling',
    'a4_wind': 'a swirling green wind with a feather crown',
    'm2_bolt': 'a sharp ice crystal spear flying with frost mist',
    'm2_fire': 'a blazing fireball with a trail of flames',
    'm2_heal': 'soft green healing light with a leaf and sparkles',
    'm3_chain': 'a blue lightning bolt chaining between three points',
    'm3_arcane': 'an exploding purple star burst of arcane energy',
    'm3_volley': 'many small glowing magic missiles flying forward',
    'm4_meteor': 'a blood red meteor crashing down with fire',
    'm4_void': 'a black and violet void spear tearing space',
    'm4_dread': 'a dark wave of death skulls rippling outward',
    't2_slam': 'a heavy iron shield bash with a shockwave',
    't2_wall': 'a wall of iron plates locked together',
    't2_recover': 'a kneeling warrior silhouette with a warm healing glow',
    't3_quake': 'a war hammer smashing the ground with cracks spreading',
    't3_ram': 'an armoured shoulder ramming forward with steel sparks',
    't3_bulwark': 'a tower shield planted like a fortress gate',
    't4_titan': 'a giant armoured titan fist striking down from above',
    't4_fortress': 'a stone fortress tower with glowing orange runes',
    't4_lion': 'a roaring golden lion head with a sound wave',
}

SK.update({   # (no two alike: the five shield pictures became five different ideas)
    's2_guard': 'a sword held flat across the body in a guard stance with a pale blue parry flash',
    's3_valor': 'a burning red heart of courage with a sword rising through the flames',
    't2_slam': 'a heavy iron shield smashing forward with a white shockwave burst',
    't2_recover': "a warrior's steel gauntlet holding a glowing green heart crystal, healing sparkles",
    't3_bulwark': 'a huge tower shield planted in the ground like a fortress gate with a blue barrier wall behind it',
    'a3_pierce': 'a single arrow piercing through three targets in a row with a bright green streak',
    's5_heaven': 'a sword of lightning striking down from the heavens into the ground, white-gold lightning, wings of light',
    's5_storm': 'a ring of glowing divine swords spinning in a golden cyclone',
    's5_wings': 'a pair of radiant golden angel wings spread behind an upright sword',
    'a5_sky': 'five glowing sky-blue arrows streaking through white clouds',
    'a5_star': 'shooting stars shaped like arrows falling from a deep blue night sky',
    'a5_gale': 'a swirling sky-blue wind spiral carrying white feathers',
    'm5_comet': 'blue comets with long glowing tails raining down from starry space',
    'm5_galaxy': 'a spear made of a spiral galaxy flying forward',
    'm5_nova': 'an exploding pink and white supernova star with rays',
    't5_wrath': 'a giant golden war hammer crashing down with holy light cracks in the ground',
    't5_sanct': 'a glowing dome of holy light like a temple over a golden shield',
    't5_judge': 'rings of holy golden light waves spreading out from a bright centre',
})
SK.update({   # 🗡 the assassin (director 10 Dec: every picture new — none taken from another class)
    'n2_stab': 'a short steel dagger stabbing forward out of a black shadow with a violet spark at the tip',
    'n2_flurry': 'two crossed daggers spinning in a small violet whirl of slashes',
    'n2_vanish': 'a hooded figure dissolving into wisps of black smoke, only two violet eyes left',
    'n3_blink': 'a shadowy assassin silhouette streaking forward leaving a violet afterimage line',
    'n3_lotus': 'a lotus flower made of curved dagger blades blooming in violet light',
    'n3_mark': 'a glowing violet crosshair rune branded on a dark target with a dagger stuck in it',
    'n3_vanish': 'a black cloak swirling into a puff of violet smoke with a dagger falling through it',
    'n4_rend': 'two crimson blades tearing four claw-like slashes through the dark',
    'n4_storm': 'a storm of many crimson daggers spinning in a red cyclone',
    'n4_execute': 'a crimson moon behind a single curved blade dripping red light, execution',
    'n4_vanish': 'a crimson mask fading into black shadow mist with glowing red eyes',
    'n5_reaper': 'a giant violet-gold shadow scythe sweeping down from above with a spray of stars',
    'n5_lotus': 'a huge spinning ring of violet-gold kris daggers forming a mandala',
    'n5_doom': 'a black and gold death sigil circle with a skull of shadow erupting in the middle',
    'n5_vanish': 'a god of shadows melting into a starry black void, golden crescent circlet left glowing',
})
CLASS = {
    'v': 'warm earthy brown and green colours, a plain carved wooden rim',
    's': 'cold steel silver and crimson colours, a polished silver rim with rivets',
    'a': 'emerald green and amber colours, a bronze rim with tiny leaves',
    'm': 'deep violet and electric blue colours, a dark rim with small glowing runes',
    't': 'holy white and gold colours, a gold rim',
    'n': 'black, deep violet and crimson colours, a dark steel rim with thin violet edges',
}
FORM5 = {
    's': 'celestial white-gold and sky blue colours, a radiant silver-gold rim with tiny stars',
    'a': 'celestial sky blue and white colours, a radiant pale gold rim with tiny stars',
    'm': 'cosmic indigo, pink and starlight colours, a radiant rim of starlight',
    't': 'blazing holy gold and white colours, a radiant gold rim with tiny stars',
    'n': 'black, violet and gold colours, a radiant dark gold rim with tiny stars',
}
def prompt(sid):
    cls, tier = sid[0], sid[1] if sid[1].isdigit() else '1'
    pal = FORM5[cls] if tier == '5' else CLASS[cls]
    return (f'{SK[sid]}, {pal}, a circular fantasy RPG skill icon: the whole picture painted inside a perfect circle, a thin ornate ring '
            'around the edge, dark vignette background inside the circle, dramatic glow, rich saturated colours, crisp pixel art, '
            'readable at small size, centred, no text, no square frame')
def run(sid):
    sheet = os.path.join(OUT, f'{sid}_sheet.png')
    if os.path.exists(sheet): return sid, 'skip'
    r = P.call('POST', '/generate-image-v2', {'description': prompt(sid), 'image_size': {'width': 64, 'height': 64}, 'no_background': True}); jid = r.get('background_job_id')
    j = {}
    for _ in range(120):
        j = P.call('GET', f'/background-jobs/{jid}')
        if j.get('status') in ('completed', 'failed'): break
        time.sleep(5)
    if j.get('status') != 'completed': return sid, 'failed ' + json.dumps(j)[:200]
    imgs = []
    def walk(x):
        if isinstance(x, dict):
            if x.get('type') == 'base64' and x.get('base64'): imgs.append(x['base64']); return
            for v in x.values(): walk(v)
        elif isinstance(x, list):
            for v in x: walk(v)
    walk(j.get('last_response', j))
    ims = [Image.open(io.BytesIO(base64.b64decode(b.split(',')[-1]))).convert('RGBA') for b in imgs]
    for i, im in enumerate(ims): im.save(os.path.join(OUT, f'{sid}_{i:02d}.png'))
    n = len(ims); cols = 8; sc = 2; sh = Image.new('RGBA', (cols * (64 * sc + 6), ((n + cols - 1) // cols) * (64 * sc + 16)), (40, 34, 30, 255)); d = ImageDraw.Draw(sh)
    for i, im in enumerate(ims):
        x, y = (i % cols) * (64 * sc + 6) + 3, (i // cols) * (64 * sc + 16) + 14
        sh.alpha_composite(im.resize((64 * sc, 64 * sc), Image.NEAREST), (x, y)); d.text((x, y - 12), str(i), fill=(255, 255, 120, 255))
    sh.save(sheet); return sid, f'{n} images'
if __name__ == '__main__':
    ids = sys.argv[1:] or list(SK)
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(run, ids): print(*r, flush=True)
