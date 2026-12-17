"""🐙 The team dungeon baby squid (director 11 Dec): a tiny squid that floats after the hero. The same steps as the fox
(tools/gen_season1.py pet / pet_walk): a PixelLab character (8 directions) -> its zip -> a slither animation -> build sheet.
python3 -I tools/gen_pet_squid.py create | walk   -> art-source/pixellab/pets/pet_squid.zip (+ .json state)"""
import os, sys, json, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art-source', 'pixellab', 'pets'); os.makedirs(OUT, exist_ok=True)
ST = os.path.join(OUT, 'pet_squid.json')
DESC = ('a tiny cute baby squid pet floating in the air, a round teal-blue head with glowing cyan spots, big shiny golden eyes, '
        'eight short curly tentacles with pale suckers dangling below, a tiny pink coral crown on its head, facing forward, top-down pixel art, bright friendly colours, soft shading')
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
    open(os.path.join(OUT, 'pet_squid.zip'), 'wb').write(z); return 'ok'
def create():
    d = json.load(open(ST)) if os.path.exists(ST) else {}
    if 'cid' not in d:
        r = P.call('POST', '/create-character-v3', {'description': DESC, 'image_size': {'width': 48, 'height': 48}, 'view': 'low top-down',
                                                    'outline': 'single color black outline', 'detail': 'high detail', 'name': 'pet_squid'})
        d['cid'] = r['character_id']; json.dump(d, open(ST, 'w')); print('create', wait(r['background_job_id']))
    print('zip', fetch_zip(d))
def walk():
    """the slither (pixminimax like the fox): 6 directions, west / south-west are mirrored in the build"""
    d = json.load(open(ST))
    if d.get('walk') == 'done': print('walk: done before'); return
    r = P.call('POST', '/characters/animations', {'character_id': d['cid'], 'action_description': 'the tiny baby squid swims forward through the air, its head bobbing gently, its eight little tentacles rippling and pulsing behind it, seamless loop',
              'animation_name': 'walk', 'mode': 'pixminimax', 'frame_count': 8, 'directions': ['south', 'south-east', 'east', 'north-east', 'north', 'north-west']})
    res = [wait(jid) for jid in r['background_job_ids']]
    d['walk'] = 'done' if all(x == 'completed' for x in res) else 'partial'; json.dump(d, open(ST, 'w')); print('walk', res)
    print('zip', fetch_zip(d))
if __name__ == '__main__':
    b0 = P.call('GET', '/balance')['credits']['usd']
    {'create': create, 'walk': walk}[sys.argv[1]]()
    b1 = P.call('GET', '/balance')['credits']['usd']; print(f'BALANCE ${b0:.3f} -> ${b1:.3f} (used ${b0 - b1:.3f})')
