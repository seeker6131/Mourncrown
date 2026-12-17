"""Redraw only some directions of a mount / character so they match the ones that are already right (director 30 Nov: the
rocket's straight front and back views came out tilted). generate-8-rotations-v3 sees the good pictures (direction_images) and
draws the missing ones; the result goes back into the game sheet (<key>_idle.webp, and _walk.webp when it has one frame).
python3 -I tools/gen_rotfix.py <key> <first dir> <keep dirs,..> "<description>"     -> art-source/pixellab/rotfix/<key>/<dir>.png"""
import os, sys, io, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pixellab_api as P
import gen_chars as G
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TD = os.path.join(ROOT, 'src', 'assets', 'td')
D8 = G.D8

def b64(im):
    buf = io.BytesIO(); im.save(buf, 'PNG'); return {'type': 'base64', 'base64': base64.b64encode(buf.getvalue()).decode()}

if __name__ == '__main__':
    key, first, keep, desc = sys.argv[1], sys.argv[2], sys.argv[3].split(','), sys.argv[4]
    fs = json.load(open(os.path.join(TD, 'mounts.json')))[key]['fs']
    sheet = Image.open(os.path.join(TD, f'{key}_idle.webp')).convert('RGBA')
    frame = lambda d: sheet.crop((D8.index(d) * fs, 0, (D8.index(d) + 1) * fs, fs))
    b0 = P.call('GET', '/balance')['credits']['usd']
    r = P.call('POST', '/generate-8-rotations-v3', {'first_frame': b64(frame(first)), 'first_frame_direction': first, 'view': 'low top-down',
                                                     'direction_images': {d: b64(frame(d)) for d in keep}, 'description': desc, 'no_background': True})
    j = G.jwait(r['background_job_id']); print('job', j.get('status'), flush=True)
    imgs = (j.get('last_response') or {}).get('images') or []
    out = os.path.join(ROOT, 'art-source', 'pixellab', 'rotfix', key); os.makedirs(out, exist_ok=True)
    order = D8[D8.index(first):] + D8[:D8.index(first)]
    for d, x in zip(order, imgs):
        data = x.get('base64') if isinstance(x, dict) else x
        Image.open(io.BytesIO(base64.b64decode(str(data).split(',')[-1]))).convert('RGBA').save(os.path.join(out, f'{d}.png'))
    print('saved', len(imgs), 'to', out)
    print(f'BALANCE ${b0:.4f} -> ${P.call("GET", "/balance")["credits"]["usd"]:.4f}')
