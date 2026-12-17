"""💎 Gacha hero skins (director 24 Nov: "very beautiful, burning fire, aura, dark black smoke — looks rare; a Superlegend / Limited
plate under the feet; 2 per class, SL + Limited"). Same pipeline as the heroes: create-character-v3 (8 directions, idle), walk =
skeleton-v3 'walking-8-frames', attack = skeleton-v3 with the class's action (gen_attack_fix). The fire / aura / smoke are NOT
drawn into the frames: the game puts its own effect layers on top (rule: effects never in character frames).
python3 -I tools/gen_skins.py create sk_s_sl          (idle only — the sample the director looks at first)
python3 -I tools/gen_skins.py walk,attack sk_s_sl ... (after the OK)        zips -> art-source/pixellab/chars/<key>.zip"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
import gen_chars as G
import gen_anim as A
import gen_attack_fix as F

STYLE = ', legendary rare hero, top-down pixel art, rich saturated colours, dramatic rim light, glowing accents, soft shading'
SIZE = 64   # (a bigger canvas than the 48 px forms: more detail — the game scales it to hero height)

# (take 2) a short slash keeps a long blade in one piece (the big sweep bent / broke swords in some frames)
SLASH2 = ('a short, powerful diagonal slash: he raises the sword a little, cuts down across his body once and stops in a strong guard. '
          'The blade stays perfectly straight and rigid in his hands the whole time. Feet stay planted.')
SKINS = {   # key: (class action, description)
    # 😈 (director 7 Dec: a real-money LIMITED sword skin — "dual swords, a black demon form, attack effects twice as grand")
    'sk_s_dm': (('a fast double slash with two swords: he cuts down across his body with the sword in his right hand, then the sword in his left hand '
                 'cuts across the other way, and he ends in a low crossed-blades guard. Both blades stay perfectly straight and rigid in his hands the whole time. '
                 'Feet stay planted.'),
                'a fearsome black demon swordsman in a demonic form: dark charcoal skin with glowing crimson vein cracks, two large curved black horns, '
                'burning crimson eyes, jagged black obsidian armour plates on the shoulders, chest and arms with glowing violet runes, '
                'a tattered black shadow cape, holding two rigid curved black demon swords, one in each hand, each with a glowing crimson edge'),
    # 😈 (director 8 Dec: "the other classes, the same as the sword — new effects too") the demon set: same skin, horns, crimson veins,
    # violet runes and obsidian armour as sk_s_dm so the four look like one family (not like the box's lava / goat-horn / skull demons)
    'sk_a_dm': (F.SHOOT, 'a fearsome black demon archer in the same demonic form: dark charcoal skin with glowing crimson vein cracks, two swept-back black horns, '
                         'burning crimson eyes, sleek jagged black obsidian armour with glowing violet runes, a tattered black shadow cape, '
                         'holding one large plain black recurve longbow in the left hand, a simple thin dark string, no arrows, no quiver, nothing crossing the body'),   # (take 2: the glowing string / arrows came out as red lines across the body)
    'sk_m_dm': (F.CAST2, 'a fearsome black demon sorcerer in the same demonic form: dark charcoal skin with glowing crimson vein cracks, a crown of black horns, '
                         'burning crimson eyes, a long tattered black robe with glowing violet runes and black obsidian shoulder plates, '
                         'holding a tall rigid black staff topped with a glowing crimson demon eye held in black claws'),
    'sk_t_dm': (F.SMASH, 'a huge fearsome black demon warlord in the same demonic form: dark charcoal skin with glowing crimson vein cracks, two large curved black horns, '
                         'burning crimson eyes, heavy jagged black obsidian plate armour with glowing violet runes, a tattered black shadow cape, '
                         'holding a rigid giant black war hammer whose head is a black horned demon skull with glowing crimson eyes'),
    # 🤝 (director 9 Dec: the invite-a-friend reward skin, one per class) "Starbond guardians": white-gold armour, teal starlight,
    # a gold star emblem — bright and friendly, the opposite of the black demon set
    'sk_s_fr': (SLASH2, 'a radiant young starbond paladin in gleaming white and gold plate armour with glowing teal star emblems on the chest and shoulders, '
                        'a short flowing teal cape with tiny gold stars, a winged gold circlet, bright friendly teal eyes, '
                        'holding a broad straight rigid white-gold longsword with a glowing teal edge'),
    'sk_a_fr': (F.SHOOT, 'a radiant young starbond ranger in light white and gold leather armour with glowing teal star emblems, '
                         'a short flowing teal hooded cape with tiny gold stars, a winged gold circlet, bright friendly teal eyes, '
                         'holding one large plain white-gold recurve longbow in the left hand, a simple thin string, no arrows, no quiver, nothing crossing the body'),
    'sk_m_fr': (F.CAST2, 'a radiant young starbond mage in a long white and gold robe with glowing teal star patterns, a short teal mantle with tiny gold stars, '
                         'a winged gold circlet, bright friendly teal eyes, holding a tall rigid white-gold staff topped with a floating glowing teal star'),
    'sk_t_fr': (F.SMASH, 'a big radiant starbond guardian in heavy white and gold plate armour with glowing teal star emblems, a short teal cape with tiny gold stars, '
                         'a winged gold helmet, bright friendly teal eyes, holding a rigid giant white-gold war hammer whose head bears a glowing teal star'),
    # 🎄 (director 30 Nov: "Christmas LIMITED skins for every hero, grand") — a gacha event box until 25 Dec
    'sk_s_xm': (SLASH2, 'a festive Santa Claus paladin knight in gleaming red and white plate armour trimmed with soft white fur and gold holly leaves, '
                        'a red knight helmet shaped like a Santa hat with white fur rim and a white pom-pom, glowing warm golden eyes, a short red cape lined with white fur, '
                        'holding a broad straight rigid greatsword striped red and white like a candy cane with a glowing golden edge'),
    'sk_a_xm': (F.SHOOT, 'a festive Christmas elf ranger in green and red leather armour with gold bells and white fur trim, a pointed green elf hood-hat with a little gold bell, '
                         'pointed elf ears, rosy cheeks, holding a large rigid longbow striped red and white like a candy cane with a glowing gold string'),
    'sk_m_xm': (F.CAST2, 'a festive winter Santa archmage in a long flowing red velvet robe with thick white fur trim and glowing gold snowflake embroidery, '
                         'a tall red Santa wizard hat with a white fur rim and a white pom-pom, a short white beard, holding a tall rigid staff topped with a large glowing golden Christmas star'),
    'sk_t_xm': (F.SMASH, 'a huge festive nutcracker soldier guardian in bright red and gold royal armour with white fur trim, a tall black bearskin helmet with a gold band, '
                         'a square jaw and stern face, a big round shield painted like a wrapped green Christmas present with a red ribbon bow on one arm, '
                         'and a rigid giant war hammer shaped like a red and white candy cane'),
    # (director 24 Nov, take 2: "not grand enough — some swords break"): same size as the heroes, the grandeur from the design —
    # bold silhouette, glowing parts, ornaments close to the body (no wide wings: they warp in the moves); a short rigid weapon
    'sk_s_sl2': (SLASH2, 'a legendary flame dragon emperor knight in heavy ornate crimson armour with gleaming gold dragon-scale trim, '
                          'glowing molten orange cracks across the armour plates, a tall golden dragon crown helmet with curved horns and burning orange eyes, '
                          'two small folded dragon wings of fire on the back close to the shoulders, a long tattered black cape lined with glowing embers, '
                          'holding a broad straight flaming greatsword with a rigid glowing golden blade'),
    'sk_s_lt2': (SLASH2, 'a demon lord knight in jagged black armour with glowing red hellfire cracks, large curved black horns on the helmet, burning red eyes, '
                         'small folded black bat wings close to the back, a tattered dark red cape, holding a rigid black demon greatsword with a glowing red edge'),
    'sk_a_sl2': (F.SHOOT, 'a moonlight ranger in ornate white and silver elven armour with glowing pale blue moon runes, a hooded silver cloak with crescent moon embroidery, '
                          'a small silver moon circlet, holding a large rigid silver crescent longbow with a glowing blue string'),
    'sk_a_lt2': (F.SHOOT, 'a demonic soul hunter archer with a bone skull mask, small curved horns, small folded bat wings close to the back, dark purple leather armour '
                          'with glowing violet soul flames, holding a rigid bone longbow wreathed in violet ghost fire'),
    'sk_m_sl2': (F.CAST2, 'a frost archmage in a long ornate ice blue and white robe with glowing frozen crystal shoulder pieces, a tall crown of ice crystals, glowing icy eyes, '
                          'a flowing cape with frost patterns, holding a tall rigid staff topped with a large floating glowing ice crystal'),
    'sk_m_lt2': (F.CAST2, 'an infernal warlock demon with large curved goat horns, ashen grey skin, glowing orange eyes, a long black robe with burning hellfire edges and gold demonic sigils, '
                          'holding a tall rigid staff topped with a burning horned skull'),
    'sk_t_sl2': (F.SMASH, 'a stone fortress guardian in massive bronze and grey stone plate armour carved with glowing orange runes, a heavy crowned helmet with a glowing visor slit, '
                          'a huge round rune shield on one arm and a rigid giant stone war hammer'),
    'sk_t_lt2': (F.SMASH, 'a hulking lava demon brute in cracked black volcanic rock armour with glowing molten lava seams, huge curved horns, burning eyes, '
                          'a rock shield with a demon face on one arm and a rigid volcanic stone war hammer with molten edges'),
    'sk_s_sl': (F.SLASH, 'a legendary dragon knight in ornate crimson and gold plate armour shaped like dragon scales, dragon-head shoulder guards, '
                         'horned dragon helmet with glowing orange eyes, torn black cape with glowing ember edges, holding a large greatsword whose blade glows with molten orange runes'),
    'sk_s_lt': (F.SLASH, 'a night emperor knight in black and deep violet plate armour with silver filigree, a crown-like helmet with a dark visor and glowing violet eyes, '
                         'a long cape showing a starry night sky, holding a black longsword with a glowing violet edge'),
    'sk_a_sl': (F.SHOOT, 'a moonlight huntress-ranger in a white and silver hooded cloak with pale blue trim, silver leaf armour, glowing pale blue eyes under the hood, '
                         'holding a large silver longbow shaped like a crescent moon with a glowing string'),
    'sk_a_lt': (F.SHOOT, 'a thunder archer in dark navy and gold armour with lightning bolt engravings, a winged golden helmet, crackling blue energy at the gauntlets, '
                         'holding a golden longbow with a crackling electric blue string'),
    'sk_m_sl': (F.CAST2, 'a frost archmage in a long ice blue and white robe with frozen crystal shoulder pieces, a tall hood rimmed with frost, glowing icy eyes, '
                         'holding a tall staff topped with a floating jagged ice crystal'),
    'sk_m_lt': (F.CAST2, 'a golden star sage in a white and gold robe with a flowing cape showing a purple galaxy, a halo-like golden circlet, glowing golden eyes, '
                         'holding a golden staff with a small spinning star at its tip'),
    'sk_t_sl': (F.SMASH, 'a stone fortress guardian in massive bronze and grey stone plate armour carved with glowing orange runes, a heavy closed helmet with a glowing visor slit, '
                         'a huge round rune shield on one arm and a giant stone war hammer'),
    'sk_t_lt': (F.SMASH, 'a radiant golden god-guardian in shining gold plate armour with white wings engraved on the chest, a winged golden helmet, glowing white eyes, '
                         'a tall golden tower shield with a sun emblem and a glowing holy war hammer'),
}

def create(key):
    st = G.STATE.setdefault(key, {})
    if 'cid' in st: return st['cid']
    r = P.call('POST', '/create-character-v3', {'description': SKINS[key][1] + STYLE, 'image_size': {'width': SIZE, 'height': SIZE}, 'view': 'low top-down',
                                                'outline': 'single color black outline', 'detail': 'high detail', 'name': key})
    st['cid'] = r['character_id']; G.save(); print(key, 'create', G.jwait(r['background_job_id'])['status'], flush=True)
    return st['cid']

if __name__ == '__main__':
    steps, keys = sys.argv[1].split(','), sys.argv[2:]
    b0 = A.bal()
    for k in keys:
        if 'create' in steps: create(k)
        if 'walk' in steps: A.animate(k, 'walk', G.D8, {'mode': 'skeleton-v3', 'template_animation_id': 'walking-8-frames', 'motion_adjustments': {'arm_swing': 0.35}})
        if 'attack' in steps: A.animate(k, 'attack', G.D8, {'mode': 'skeleton-v3', 'frame_count': 8, 'action_description': SKINS[k][0]})
        print(k, 'zip', A.zip_of(k), flush=True)
    print(f'BALANCE ${b0:.3f} -> ${A.bal():.3f}', flush=True)
