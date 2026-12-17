"""Christmas concept samples (director 27 Nov): snowman pet, baby reindeer pet, a Christmas sword-knight skin. Cheap pixflux concepts, one picture each."""
import sys, json, base64
sys.path.insert(0, 'tools'); import pixellab_api as P
OUT = 'art-source/pixellab/xmas/'
STYLE = ', top-down pixel art, muted desaturated dark-forest colours with warm festive red and gold accents, soft shading'
pal = base64.b64encode(open('art-source/pixellab/cover/ref_heroes.png', 'rb').read()).decode()
JOBS = [
  ('pet_snowman', 64, 'a small cute living snowman pet with a red knitted scarf, a tiny green santa hat, coal eyes and a carrot nose, round body, happy face, standing facing the viewer'),
  ('pet_reindeer', 64, 'a small cute baby reindeer pet with tiny antlers, a glowing red nose, a red collar with a golden bell, brown fur with white spots, standing facing the viewer'),
  ('skin_xmas_sword', 96, 'a heroic armored knight hero in a festive christmas outfit: white and gold plate armor with red cloth trim and white fur collar, a red cape, a santa hat over the helmet, holding a candy-cane striped longsword and a round shield with a holly wreath emblem, full body standing facing the viewer'),
]
for name, size, desc in JOBS:
    body = {'description': desc + STYLE, 'image_size': {'width': size, 'height': size}, 'outline': 'single color black outline', 'shading': 'medium shading', 'detail': 'highly detailed',
            'view': 'low top-down', 'direction': 'south', 'no_background': True, 'color_image': {'type': 'base64', 'base64': pal, 'format': 'png'}, 'seed': 1225}
    r = P.call('POST', '/create-image-pixflux', body)
    P.save_any_image(r, OUT + name + '.png'); print(name, 'ok', json.dumps(r.get('usage')))
