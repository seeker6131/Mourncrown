"""Winter village (director 28 Nov): the same building with snow on its roof (PixelLab edit-images-v2, one 192px picture a call)."""
import sys, json, time, base64
sys.path.insert(0, 'tools'); import pixellab_api as P
OUT = 'art-source/pixellab/winter/'
DESC = ("Winter: thick fresh white snow lying on the whole roof, a soft snow overhang along the roof edges and a few small icicles, "
        "a little snow on the window sills, chimney top and door canopy. Keep the building exactly the same shape, size, position, "
        "colours, outline and camera angle; only add snow. Pixel art, transparent background.")
for name in sys.argv[1:]:
    b64 = base64.b64encode(open(f'src/assets/td/obj/{name}.png', 'rb').read()).decode()
    from PIL import Image; w, h = Image.open(f'src/assets/td/obj/{name}.png').size
    body = {"method": "edit_with_text", "edit_images": [{"image": {"type": "base64", "base64": b64, "format": "png"}, "width": w, "height": h}],
            "image_size": {"width": w, "height": h}, "description": DESC, "seed": 2811, "no_background": True}
    r = P.call('POST', '/edit-images-v2', body)
    jid = r.get('background_job_id') or r.get('job_id'); print(name, 'job', jid, str(r)[:160])
    for i in range(120):
        time.sleep(5); j = P.call('GET', f'/background-jobs/{jid}'); st = j.get('status')
        if st in ('completed', 'failed', 'error'): break
    print(name, st); json.dump(j, open(OUT + f'{name}.job.json', 'w'))
    if st == 'completed': P.save_any_image(j, OUT + f'{name}_snow.png'); print('saved')
    else: print(json.dumps(j)[:600])
