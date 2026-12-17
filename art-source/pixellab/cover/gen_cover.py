"""Login cover sample (director 27 Nov): 4 form-5 heroes, cursed castle + mourning crown sky. No text (the game draws the logo)."""
import sys, json, base64, time
sys.path.insert(0, 'tools'); import pixellab_api as P
OUT = 'art-source/pixellab/cover/'
ref = base64.b64encode(open(OUT + 'ref_heroes.png', 'rb').read()).decode()
desc = ("Full-bleed epic fantasy game title screen key art filling the whole canvas edge to edge, opaque background, no empty or white areas, wide landscape, pixel art. "
        "Four LARGE heroes stand side by side in the foreground, centred, their figures filling the lower half of the picture, seen from the front, full body: a golden-winged paladin knight with a sword and shield, a silver-winged "
        "elf archer in green with a bow, a dark robed mage with golden wings holding a glowing staff, and a golden armored "
        "cleric with a war hammer and shield. Behind them, far away, a ruined cursed castle under a stormy purple-green sky with a "
        "huge glowing black crown floating above it, faint green magic mist and drifting embers. Dark enchanted forest on the "
        "left and right edges. Muted desaturated dark-forest colours with gold and violet highlights, soft rim light on the heroes, "
        "dramatic, high detail. The whole sky is filled with dark stormy clouds glowing violet and sickly green; keep the top quarter of the sky calmer (space for a logo). No text, no letters, no logo, no UI.")
body = {"description": desc, "image_size": {"width": 688, "height": 384}, "seed": 2712, "no_background": False,
        "reference_images": [{"image": {"type": "base64", "base64": ref, "format": "png"}, "size": {"width": 948, "height": 252},
                              "usage_description": "These are the four heroes (left to right: paladin, archer, mage, cleric). Keep their armour, colours, wings and halos."}]}
r = P.call('POST', '/generate-image-v2', body)
jid = r.get('background_job_id') or r.get('job_id') or r.get('id'); print('job', jid, str(r)[:200])
for i in range(120):
    time.sleep(5)
    j = P.call('GET', f'/background-jobs/{jid}')
    st = j.get('status'); 
    if st in ('completed', 'failed', 'error'): break
print('status', st)
json.dump(j, open(OUT + 'job.json', 'w'))
if st == 'completed': P.save_any_image(j, OUT + 'cover_s2.png'); print('saved')
else: print(json.dumps(j)[:800])
