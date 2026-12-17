"""Podium stage for the weekly boards' top 3 (director 28 Nov: "a beautiful podium, a background, radiant aura"). Empty stage — the game puts the heroes on it."""
import sys, json, time
sys.path.insert(0, 'tools'); import pixellab_api as P
OUT = 'art-source/pixellab/podium/'
desc = ("Full-bleed pixel art scene filling the whole canvas edge to edge, opaque background, wide landscape, seen straight from the front. "
        "An empty royal victory stage with exactly three ornate stone podiums standing on the floor, no people, no characters: "
        "the tallest podium for first place exactly in the centre, trimmed with gold and a golden laurel crest; a shorter podium with silver trim on the left at one fifth of the width; "
        "a shorter podium with bronze trim on the right at four fifths of the width. Each podium has a flat empty top. "
        "Behind the stage: a grand dark throne hall at night with tall violet banners, gothic arches, hanging lanterns, a starry sky through a huge round window, "
        "radiant golden god rays and a brilliant glowing aura of light rising behind the centre podium, sparkles and floating embers in the air, soft violet and gold glow. "
        "Dark fantasy colours: deep purple, navy and warm gold, high detail, crisp pixel art, game UI background. The top third darker and calm. No text, no letters, no numbers, no people.")
body = {"description": desc, "image_size": {"width": 688, "height": 330}, "seed": 2811, "no_background": False}
r = P.call('POST', '/generate-image-v2', body)
jid = r.get('background_job_id') or r.get('job_id') or r.get('id'); print('job', jid, str(r)[:200])
for i in range(120):
    time.sleep(5)
    j = P.call('GET', f'/background-jobs/{jid}')
    st = j.get('status')
    if st in ('completed', 'failed', 'error'): break
print('status', st)
json.dump(j, open(OUT + 'job.json', 'w'))
if st == 'completed': P.save_any_image(j, OUT + 'podium_s1.png'); print('saved')
else: print(json.dumps(j)[:800])
