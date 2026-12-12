"""Item icons for the class weapons (PixelLab map objects 48x48 -> art-source/pixellab/icons/<icon>.png -> src/assets/icons/<icon>.webp).
Loaded as texture 'icon_<icon>' (same key the panels use)."""
import os, sys, concurrent.futures as cf
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import pixellab_api as P
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'art-source', 'pixellab', 'icons'); OUT = os.path.join(ROOT, 'src', 'assets', 'icons')
ST = ', single item icon, pixel art, diagonal pose, no background, game inventory icon'
ICONS = {
 'wand0': 'a short plain wooden magic wand with a tiny blue crystal tip',
 'staff2': 'a tall silver staff topped with a glowing crescent moon',
 'staff3': 'a dark twisted staff with a horned skull and a glowing purple gem',
 'bow0': 'a small simple wooden short bow with a string',
 'bow1': 'a dark brown recurve hunting bow with leather grip',
 'bow2': 'an elegant silver elven longbow with leaf engravings',
 'bow3': 'a glowing emerald green spirit bow with vine decorations',
 'mace0': 'a simple iron flanged mace with a wooden handle',
 'hammer1': 'an iron war hammer with a square head',
 'hammer2': 'a heavy steel war hammer with a rivetted head and a small shield emblem',
 'hammer3': 'a huge titan maul with glowing orange runes on a stone head',

 'sword0': 'a plain wooden training sword', 'sword1': 'a sharp steel sword with a leather grip', 'sword2': 'an ornate silver knight sword with a blue gem in the hilt',
 'sword3': 'a flaming red saber with fire along the blade', 'staff0': 'a twisted oak staff topped with a green-blue orb',
 'armor0': 'a plain linen tunic', 'armor1': 'a brown leather hunter armour vest', 'armor2': 'a grey chain mail shirt', 'armor3': 'a golden knight breastplate with a red cape',
 'ring0': 'a simple copper ring with a small green stone', 'amulet0': 'a gold amulet with a big red ruby', 'amulet1': 'a silver pendant with a glowing violet crystal',
 'gem0': 'a glowing green forest heart gem', 'potion_hp': 'a small round red health potion bottle', 'potion_hp_l': 'a large red health potion flask with a gold cap',
 'potion_mp': 'a small round blue mana potion bottle', 'gel': 'a blob of green slime gel', 'spore': 'a purple spotted mushroom cap', 'pelt': 'a folded grey wolf pelt',
 'fang': 'a single sharp goblin fang',
 # 📜 (director 30 Nov: "the deeds / tickets need their own pictures" — they all reused the return scroll)
 'cls_ticket': 'a rolled royal purple scroll tied with a gold cord, showing a small crossed sword, bow, staff and shield emblem in gold',
 'upg_move': 'a small dark iron blacksmith anvil with a glowing golden curved arrow arching over it from left to right, a few sparks',
 'deed': 'an open cream parchment ownership deed with a big red wax seal and a gold ribbon, ornate border, a small golden wing emblem',
 'scroll_return': 'a rolled parchment scroll glowing with a blue teleport rune', 'ration': 'a small burlap sack of travel rations with bread and dried meat',
 'tonic_atk': 'a small round flask of glowing red-orange strength tonic with a sword emblem', 'tonic_def': 'a small square flask of steel-blue defence tonic with a shield emblem',
 'tonic_exp': 'a small star-shaped flask of shimmering golden experience tonic',
 'secret_box': 'a mysterious ornate treasure box of white marble and gold with small feathered golden wings on its sides, a glowing violet keyhole and violet light leaking from the lid seams',
 # 🏪 the shop (director 23 Nov: real pictures for what the shop sells)
 'shop_dia1': 'a single small glowing bright cyan blue cut diamond with a sparkle',
 'shop_dia2': 'three glowing bright cyan blue cut diamonds stacked together with sparkles',
 'shop_dia3': 'a small heap of glowing bright cyan blue cut diamonds with sparkles',
 'shop_dia4': 'a leather pouch spilling many glowing bright cyan blue cut diamonds with sparkles',
 'shop_vip1': 'a royal crown badge of polished silver and sky blue gems with a soft sky blue glow',
 'shop_vip2': 'a royal crown badge of gold and violet amethyst gems with a violet glow',
 'shop_vip3': 'a grand royal golden crown badge with red rubies and a radiant golden glow and sparkles',
 'shop_vip4': 'a majestic royal crown of white platinum and gold with one large brilliant diamond, crimson velvet cap and a radiant white starlight glow',
 'shop_bag': 'a big brown leather adventurer backpack bulging with extra pockets and brass buckles',
 'shop_build': 'a golden builder hammer crossed over a glowing blue hourglass',
 'shop_ticket': 'a golden dungeon entry ticket with a torn edge and a small red skull seal',
 'shop_dia5': 'an open wooden treasure chest overflowing with glowing bright cyan blue cut diamonds and sparkles',
 'tonic_sta': 'a small round glass flask of bright yellow-green stamina tonic with a cork stopper and a glowing lightning bolt emblem',

 'ore_iron': 'a chunk of raw grey iron ore with rusty streaks', 'ore_silver': 'a chunk of raw silver ore with pale shiny veins', 'ore_obsidian': 'a sharp shard of glossy black obsidian with an orange glow inside',
 'ore_frost': 'a cluster of pale blue frost crystals', 'ore_mithril': 'a chunk of glowing teal mithril ore',
 'gem_emerald': 'a brilliant faceted forest emerald glowing green with a leaf inside', 'gem_soul': 'a ghostly violet soul crystal with a faint wailing face inside',
 'gem_magma': 'a pulsing magma heart stone, black crust cracked with molten orange', 'gem_frosttear': 'a teardrop shaped diamond of frozen ice glowing icy white-blue',
 'gem_crown': 'a jagged shard of a rusted iron crown glowing with purple curse light',
 'elix_iron': 'a sturdy iron-capped vial of grey-red strength potion', 'elix_silver': 'a slender silver vial of glittering white crit potion', 'elix_obsidian': 'a heavy black glass flask of dark orange defence potion',
 'elix_frost': 'a frosty pale blue vial of swift potion with snowflakes', 'elix_mithril': 'a teal glowing mithril-capped vial of vitality potion',
 'elix_emerald': 'a glowing emerald green ornate potion flask with leaf engraving and golden cap', 'elix_soul': 'a ghostly violet soul potion bottle with a skull stopper and swirling spirits',
 'elix_magma': 'a blazing red-orange magma potion flask with molten glow and obsidian cap', 'elix_frosttear': 'an icy crystal teardrop shaped potion bottle glowing pale cyan',
 # Legend (4) and SL (5) gear, drawn for real (they used to be recolours of the Super Rare art)
 'sword4': 'a regal golden royal greatsword glowing with warm dawn sunlight, a sun emblem on the crossguard',
 'sword5': 'a legendary greatsword with a white-hot glowing blade and a dark crimson hilt, wrapped in broken black curse chains',
 'staff4': 'a golden celestial staff topped with a swirling blue galaxy orb and tiny orbiting stars',
 'staff5': 'a legendary staff of jagged black abyss crystal holding a violet void eye with swirling dark purple energy',
 'bow4': 'a golden recurve bow with a taut bowstring, its two limbs made of red-orange flaming phoenix feathers',
 'bow5': 'a legendary silver recurve bow with a taut glowing bowstring, the limbs crackling with white-blue lightning',
 'hammer4': 'a golden war hammer whose head is a blazing sun disc with short rays',
 'hammer5': 'a legendary colossal war hammer of dark stone with glowing crimson cracks and a spiked head',
 'armor4': 'a golden dragon scale breastplate with overlapping red-gold scales and small horned pauldrons',
 'armor5': 'a legendary white and silver celestial breastplate with thin gold trim, two small white feathered wings on the shoulders and a glowing blue gem in the chest',
 'gem4': 'a single phoenix feather glowing gold and orange with tiny embers',
 'gem5': 'a legendary radiant eye-shaped gemstone of dawn light, golden iris with white rays',
 'ring_c': 'a plain necklace of brown wooden beads on a thin cord',
 # 🛡 helmets + boots (director 22 Nov: gear slots 3 -> 5) — the same look as the armour of each rarity
 'helm0': 'a simple plain linen hood cap', 'helm1': 'a brown leather hunter cap with a small feather', 'helm2': 'an empty grey iron soldier helmet with a nose guard and cheek plates, no head inside',
 'helm3': 'a golden knight helmet with a closed visor and a red plume', 'helm4': 'a golden dragon scale helmet with two curved horns and overlapping red-gold scales',
 'helm5': 'a legendary white and silver celestial helmet with thin gold trim, two small white feathered wings on the sides and a glowing blue gem on the brow',
 'boots0': 'a pair of simple woven straw sandals', 'boots1': 'a pair of brown leather hiking boots', 'boots2': 'a pair of grey iron armoured greaves boots',
 'boots3': 'a pair of golden knight armoured boots with red trim', 'boots4': 'a pair of golden dragon scale boots with overlapping red-gold scales and small claws at the toes',
 'boots5': 'a big pair of legendary tall white and silver celestial plate boots with gold trim and small white feathered wings at the ankles, filling the frame',
 # 💠 the abyss crystal (awakening past +10) and the gear choice chests (were drawn in code)
 'abyss': 'a jagged dark violet abyss crystal cluster with a swirling black void core and a cold purple glow',
 'pick_rare': 'a small wooden treasure chest with blue steel bands and a glowing blue sword emblem on the lid',
 'pick_sr': 'an ornate treasure chest with purple velvet panels, gold trim and a glowing violet sword emblem on the lid',
 'pick_legend': 'a grand golden treasure chest with orange glowing gems, ornate gold trim and a radiant sword emblem on the lid',
 # ✦ (director 4 Dec) the divine potions — gold and white, so they read apart from the old red / blue ones
 'potion_hp_g': 'a radiant ornate crystal flask of glowing crimson red healing potion with a golden winged stopper, gold filigree and a tiny white halo glow',
 'potion_mp_g': 'a radiant ornate crystal flask of glowing sapphire blue mana potion with a golden winged stopper, gold filigree and a tiny white halo glow',
 # 🥚 (director 7 Dec) the egg event's currency, dropped by every monster
 'ev_egg': 'one glowing golden miracle egg standing upright with cracks of bright white-gold light shining out, tiny gold sparkles around it',
 'elix_god': 'a radiant ornate crystal elixir bottle with a golden crown stopper and swirling rainbow light', 'essence': 'a floating pale blue spirit wisp essence', 'shard': 'a glowing purple mana crystal shard',
}
ICONS['potion_hp_x'] = 'a tall slim crystal flask of bright glowing ruby red healing potion with a silver lightning bolt emblem and a silver cap, small sparks around it, fast and powerful'   # (⚡ the quick potion, director 10 Dec)
ICONS.update({   # 🗡 the assassin's twin daggers (director 10 Dec): one picture per rarity, none taken from another weapon
 'dagger0': 'a pair of plain small iron training daggers crossed, wooden handles',
 'dagger1': 'a pair of sharp steel daggers crossed, black leather grips',
 'dagger2': 'a pair of curved silver daggers crossed with a faint violet edge',
 'dagger3': 'a pair of curved black assassin daggers crossed with glowing violet runes',
 'dagger4': 'a pair of ornate crimson moon-curved blades crossed with gold guards',
 'dagger5': 'a pair of legendary shadow kris daggers crossed, wavy black blades with glowing violet edges and gold hilts',
 'god_dagger': 'a pair of divine white-gold wavy kris daggers crossed, glowing sun gems in the hilts, golden light',
})

def run(k):
    out = os.path.join(RAW, k + '.png')
    if os.path.exists(out): return k, 'skip'
    try: P.map_object(ICONS[k] + ST, 48, 48, out, 'side'); return k, 'ok'
    except Exception as e: return k, f'err {e}'
if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    if 'import' not in sys.argv:
        with cf.ThreadPoolExecutor(3) as ex:
            for r in ex.map(run, list(ICONS)): print(*r, flush=True)
    for f in os.listdir(RAW):
        im = Image.open(os.path.join(RAW, f)).convert('RGBA'); im = im.crop(im.getbbox())
        n = max(im.size); sq = Image.new('RGBA', (n, n)); sq.paste(im, ((n - im.width) // 2, (n - im.height) // 2))
        sq.resize((40, 40), Image.NEAREST if n <= 40 else Image.LANCZOS).save(os.path.join(OUT, f[:-4] + '.webp'), lossless=True)
    print('icons', len(os.listdir(OUT)))
