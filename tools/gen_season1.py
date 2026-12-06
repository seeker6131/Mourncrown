"""🎟 Season 1 "the hourglass of time" + 👑 supporter rewards (director 22 Nov: "เจนออร่า อนุ ปีก สัตว์เลี้ยง ป้ายชื่อ").
One sample of each first (the director looks, then the rest: the wing's other views, the pet's walk):
  plate5      the season name plate (96x32, like plates 1-4)          -> art-source/pixellab/plates/plate5.png
  monument    the supporters' monument for the village plaza            -> art-source/pixellab/season1/monument.png
  fx_sup_aura the supporter aura (VFX lite, loops at the hero's feet)   -> art-source/pixellab/vfx2/fx_sup_aura.*
  x_time      the season wing, front view (tools/gen_wings.py)          -> art-source/pixellab/wings/x_time_s.png
  pet_fox     the season pet, 8 directions (create-character-v3)        -> art-source/pixellab/season1/pet_fox.zip
python3 -I tools/gen_season1.py [job ...]"""
import os, sys, json, time, urllib.request, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art-source', 'pixellab', 'season1'); os.makedirs(OUT, exist_ok=True)
HOUSE = (', a single object, seen from the front and slightly above like a classic 2D top-down RPG, upright, not isometric, no ground around it, '
         'pixel art, muted desaturated dark-forest colours, soft shading')

def plate5():
    out = os.path.join(ROOT, 'art-source', 'pixellab', 'plates', 'plate5.png')
    if os.path.exists(out): return 'skip'
    P.map_object('a long thin horizontal ornate name plate frame for a game, bronze and polished gold border, a small golden hourglass on the middle of the frame, '
                 'tiny brass clock gears at both ends, the middle is an empty flat dark blue panel for text, symmetrical left and right, flat front view, pixel art, no text, no background',
                 96, 32, out, 'side'); return 'ok'

def monument():
    out = os.path.join(OUT, 'monument2.png')   # (the first came out turned to a corner — redone facing the viewer)
    if os.path.exists(out): return 'skip'
    import gen_buildings as B
    P.map_object('a tall carved stone monument facing straight at the viewer, front face flat and symmetrical, no corner facing the viewer, on a wide stepped stone base, a golden royal crown on its top, a large polished shining gold plaque on the front face engraved with rows of tiny names, '
                 'two small purple and gold banners hanging at its sides, a few candles at its base' + HOUSE, 96, 128, out, 'high top-down', color_image=B.CI); return 'ok'

def aura():
    import gen_vfx2 as V
    return V.one('fx_sup_aura', 'a royal supporter aura on the ground around the feet of a hero: a slowly turning flat ring of warm golden light with tiny purple crown-shaped sparkles, '
                 'small gold motes drifting upward from the ring, the middle stays empty where the hero stands, seamless loop, about 2 seconds, mostly transparent', None)[1]

def wing():
    import gen_wings as W
    return W.one(('x_time', 's'))[2]

def pet():
    st = os.path.join(OUT, 'pet_fox.json'); d = json.load(open(st)) if os.path.exists(st) else {}
    if d.get('zip'): return 'skip'
    if 'cid' not in d:
        r = P.call('POST', '/create-character-v3', {'description': 'a cute small spirit fox pet, fluffy white fur, a big bushy tail whose tip burns with soft pale blue ghost flame, small blue flames at the ear tips, big friendly dark eyes, four legs, standing, top-down pixel art, muted desaturated dark-forest colours, soft shading',
                                                    'image_size': {'width': 48, 'height': 48}, 'view': 'low top-down', 'outline': 'single color black outline', 'detail': 'high detail', 'name': 'pet_fox'})
        d['cid'] = r['character_id']; json.dump(d, open(st, 'w'))
        for _ in range(200):
            j = P.call('GET', f"/background-jobs/{r['background_job_id']}")
            if j.get('status') in ('completed', 'failed'): break
            time.sleep(5)
        if j.get('status') != 'completed': return 'create ' + str(j.get('status'))
    for _ in range(60):
        try: z = urllib.request.urlopen(urllib.request.Request(f'{P.API}/characters/{d["cid"]}/zip', headers=P.HDR), timeout=300).read(); break
        except Exception: time.sleep(5)
    else: return 'zip failed'
    open(os.path.join(OUT, 'pet_fox.zip'), 'wb').write(z); d['zip'] = 1; json.dump(d, open(st, 'w')); return 'ok'

def pet_walk():
    st = os.path.join(OUT, 'pet_fox.json'); d = json.load(open(st))
    if d.get('walk') == 'done': return 'skip'
    r = P.call('POST', '/characters/animations', {'character_id': d['cid'], 'action_description': 'the little fox trots forward happily, four legs stepping in turn, its fluffy flaming tail swaying', 'animation_name': 'walk', 'mode': 'pixminimax', 'frame_count': 8,
                                                  'directions': ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']})
    res = []
    for jid in r['background_job_ids']:
        for _ in range(200):
            j = P.call('GET', f'/background-jobs/{jid}')
            if j.get('status') in ('completed', 'failed'): break
            time.sleep(5)
        res.append(j.get('status'))
    d['walk'] = 'done' if all(x == 'completed' for x in res) else 'partial'; json.dump(d, open(st, 'w'))
    for _ in range(60):
        try: z = urllib.request.urlopen(urllib.request.Request(f'{P.API}/characters/{d["cid"]}/zip', headers=P.HDR), timeout=300).read(); break
        except Exception: time.sleep(10)
    else: return 'zip failed ' + str(res)
    open(os.path.join(OUT, 'pet_fox.zip'), 'wb').write(z); return 'ok ' + str(res)

def wing_views():
    import gen_wings as W
    return ' '.join(W.one(('x_time', v))[2] for v in ('n', 'e', 'se', 'ne'))

JOBS = {'wing_views': wing_views, 'pet_walk': pet_walk, 'plate5': plate5, 'monument': monument, 'fx_sup_aura': aura, 'x_time': wing, 'pet_fox': pet}
if __name__ == '__main__':
    only = sys.argv[1:] or list(JOBS)
    b0 = P.call('GET', '/balance')['credits']['usd']
    def go(k):
        try: return k, JOBS[k]()
        except Exception as e: return k, f'err {e!r}'[:200]
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(go, only): print(*r, flush=True)
    time.sleep(30); b1 = P.call('GET', '/balance')['credits']['usd']
    print(f'BALANCE ${b0:.3f} -> ${b1:.3f} (used ${b0 - b1:.3f})', flush=True)
