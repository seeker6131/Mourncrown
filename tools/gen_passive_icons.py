"""Icons of the form passives (director 29 Nov: 16 new passives, 4 classes x forms 2-5). PixelLab map objects 48x48 ->
art-source/pixellab/passives/<id>.png -> src/assets/icons/pas_<id>.webp (texture 'icon_pas_<id>').
  python3 -I tools/gen_passive_icons.py [id ...]   (no id = all missing; 'import' = only crop/convert)"""
import os, sys, concurrent.futures as cf
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import pixellab_api as P
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'art-source', 'pixellab', 'passives'); OUT = os.path.join(ROOT, 'src', 'assets', 'icons')
ST = ', single skill ability icon, pixel art, centred, no background, no text, game skill icon, muted dark fantasy colours with a bright glow'
ICONS = {
 'ps_fury': 'a cracked steel sword blade wreathed in red rage flames',
 'ps_pierce': 'a steel sword point breaking through a cracked iron shield',
 'ps_bshield': 'a round crimson shield glowing red with a blood drop emblem',
 'ps_exec': 'a huge dark executioner greatsword with a glowing red edge and a small skull on the hilt',
 'pa_windstep': 'a pale green feathered winged boot with swirling wind',
 'pa_lock': 'a golden target crosshair with an arrow stuck in the centre',
 'pa_chain': 'two arrows linked by a crackling blue lightning chain',
 'pa_deadly': 'a black arrow with a glowing red skull arrowhead',
 'pm_flow': 'a glowing blue hourglass circled by flowing blue mana streams',
 'pm_echo': 'two overlapping glowing violet magic spell circles, one a faded echo of the other',
 'pm_mshield': 'a translucent glowing blue mana bubble shield with runes on it',
 'pm_rift': 'a swirling purple void rift portal cracking open with sparks',
 'pt_faith': 'a glowing golden holy cross with a green healing leaf',
 'pt_thorns': 'a silver round shield covered in sharp golden thorns',
 'pt_guard': 'a golden angel wing wrapped around a glowing white heart',
 'pt_judge': 'a heavy golden holy war hammer bursting with white light',
}
def run(k):
    out = os.path.join(RAW, k + '.png')
    if os.path.exists(out): return k, 'skip'
    try: P.map_object(ICONS[k] + ST, 48, 48, out, 'side'); return k, 'ok'
    except Exception as e: return k, f'err {e}'
if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    ids = [a for a in sys.argv[1:] if a in ICONS] or list(ICONS)
    if 'import' not in sys.argv:
        with cf.ThreadPoolExecutor(3) as ex:
            for r in ex.map(run, ids): print(*r, flush=True)
    for f in os.listdir(RAW):
        im = Image.open(os.path.join(RAW, f)).convert('RGBA'); im = im.crop(im.getbbox())
        n = max(im.size); sq = Image.new('RGBA', (n, n)); sq.paste(im, ((n - im.width) // 2, (n - im.height) // 2))
        sq.resize((40, 40), Image.NEAREST if n <= 40 else Image.LANCZOS).save(os.path.join(OUT, 'pas_' + f[:-4] + '.webp'), lossless=True)
    print('done')
