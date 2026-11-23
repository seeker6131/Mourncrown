"""🐍 The OBT gift pet (director 23 Nov): a little naga hatchling that slithers after the hero. The same steps as the fox
(tools/gen_season1.py pet / pet_walk): a PixelLab character (8 directions) -> its zip -> a slither animation -> build sheet.
python3 -I tools/gen_pet_snake.py create | walk   -> art-source/pixellab/pets/pet_snake.zip (+ .json state)"""
import os, sys, json, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art-source', 'pixellab', 'pets'); os.makedirs(OUT, exist_ok=True)
ST = os.path.join(OUT, 'pet_snake.json')
DESC = ('a cute small pet snake, a baby naga serpent with shiny emerald green scales and a golden belly, a small golden crest '
        'on its head like a tiny crown, big friendly dark eyes, its body lying low on the ground in an S curve with the head raised a little, '
        'top-down pixel art, muted desaturated dark-forest colours, soft shading')
def wait(jid):
    for _ in range(200):
        j = P.call('GET', f'/background-jobs/{jid}')
        if j.get('status') in ('completed', 'failed'): return j.get('status')
        time.sleep(5)
    return 'timeout'
def fetch_zip(d):
    for _ in range(60):
        try: z = urllib.request.urlopen(urllib.request.Request(f'{P.API}/characters/{d["cid"]}/zip', headers=P.HDR), timeout=300).read(); break
        except Exception: time.sleep(5)
    else: return 'zip failed'
    open(os.path.join(OUT, 'pet_snake.zip'), 'wb').write(z); return 'ok'
def create():
    d = json.load(open(ST)) if os.path.exists(ST) else {}
    if 'cid' not in d:
        r = P.call('POST', '/create-character-v3', {'description': DESC, 'image_size': {'width': 48, 'height': 48}, 'view': 'low top-down',
                                                    'outline': 'single color black outline', 'detail': 'high detail', 'name': 'pet_snake'})
        d['cid'] = r['character_id']; json.dump(d, open(ST, 'w')); print('create', wait(r['background_job_id']))
    print('zip', fetch_zip(d))
def walk():
    """the slither (pixminimax like the fox): 6 directions, west / south-west are mirrored in the build"""
    d = json.load(open(ST))
    if d.get('walk') == 'done': print('walk: done before'); return
    r = P.call('POST', '/characters/animations', {'character_id': d['cid'], 'action_description': 'the little snake slithers forward close to the ground, its body waving side to side in a smooth S curve, the crowned head held steady and a little raised, seamless loop',
              'animation_name': 'walk', 'mode': 'pixminimax', 'frame_count': 8, 'directions': ['south', 'south-east', 'east', 'north-east', 'north', 'north-west']})
    res = [wait(jid) for jid in r['background_job_ids']]
    d['walk'] = 'done' if all(x == 'completed' for x in res) else 'partial'; json.dump(d, open(ST, 'w')); print('walk', res)
    print('zip', fetch_zip(d))
if __name__ == '__main__':
    b0 = P.call('GET', '/balance')['credits']['usd']
    {'create': create, 'walk': walk}[sys.argv[1]]()
    b1 = P.call('GET', '/balance')['credits']['usd']; print(f'BALANCE ${b0:.3f} -> ${b1:.3f} (used ${b0 - b1:.3f})')
