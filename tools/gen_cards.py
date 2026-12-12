import sys, json, base64, io, os, time, concurrent.futures as cf
sys.path.insert(0, '/home/user/RPG-Newgame/tools'); import pixellab_api as P
from PIL import Image
OUT = '/home/user/RPG-Newgame/art-source/pixellab/cards'; SRC = '/home/user/RPG-Newgame/src/assets/td'
FR = {'f': 'mossy bronze and green', 'c': 'weathered grey stone', 'v': 'scorched orange iron', 'i': 'frosted silver and ice blue', 'h': 'shining gold and white', 's': 'electric blue and violet', 't': 'deep purple with stars', 'B': 'blood red and heavy gold, glowing', 'X': 'rainbow prismatic gold'}
def ref(k):
    a = Image.open(f'{SRC}/{k}_idle.webp').convert('RGBA'); h = a.height; f = a.crop((0, 0, h, h)); f = f.crop(f.getbbox())
    s = max(1, 128 // max(f.size)); f = f.resize((f.width * s, f.height * s), Image.NEAREST)
    b = io.BytesIO(); f.save(b, 'PNG'); return {'image': {'type': 'base64', 'base64': base64.b64encode(b.getvalue()).decode()}, 'size': {'width': f.width, 'height': f.height}, 'usage_description': 'the monster to draw in the card picture: keep its shape, colours and details'}
def one(job):
    k, name, tier = job; out = f'{OUT}/{k}_0.png'
    if os.path.exists(out): return k, 'skip'
    desc = (f'a fantasy collectible monster trading card, vertical, an ornate {FR[tier]} frame, a large portrait of the monster ({name}) '
            'in the middle, dramatic background matching it, an empty name banner at the top and an empty plain text box at the bottom, no words, no letters, no numbers, pixel art')
    r = P.call('POST', '/generate-image-v2', {'description': desc, 'image_size': {'width': 120, 'height': 168}, 'no_background': False, 'reference_images': [ref(k)], 'seed': 777})
    jid = r.get('background_job_id') or r.get('id'); d = P.wait(f'/background-jobs/{jid}')
    imgs = []
    def walk(x):
        if isinstance(x, dict):
            if x.get('type') == 'base64' and x.get('base64'): imgs.append(x['base64']); return
            for v in x.values(): walk(v)
        elif isinstance(x, list):
            for v in x: walk(v)
    walk(d)
    for i, b in enumerate(imgs): open(f'{OUT}/{k}_{i}.png', 'wb').write(base64.b64decode(b.split(',')[-1]))
    return k, len(imgs)
if __name__ == '__main__':
    args = [l.strip() for l in open(sys.argv[2]) if l.strip()] if sys.argv[1] == '-f' else sys.argv[1:]
    jobs = [tuple(a.split(':')) for a in args]
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(one, jobs): print(*r, flush=True)
