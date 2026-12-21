#!/usr/bin/env python3
"""outfit_install.py <repo> <sex> <src_dir> <report.json> item ...: copies the exported files into the game and writes
their manifest entries (<id>_idle and <id>_walk; wave/sit files are found by name, like the older pieces)"""
import sys, json, shutil, os
repo, sex, src, rep = sys.argv[1], sys.argv[2], sys.argv[3], json.load(open(sys.argv[4]))
mp = os.path.join(repo, "assets/manifest.json")
m = json.load(open(mp))
SLOT = lambda k: "back" if k.split("_")[0] in ("cape", "wings") else k.split("_")[0]
for k in sys.argv[5:]:
    W, H = rep[k]["width"], rep[k].get("height", 64)
    for f in os.listdir(src):
        if f.startswith(k + "_") and f.endswith(".png") and f[len(k) + 1:].split("_")[0] in ("idle", "walk", "wave", "sit"):
            shutil.copy(os.path.join(src, f), os.path.join(repo, "assets/sprites/outfit", f))
    p = lambda pose, d: "assets/sprites/outfit/%s_%s_%s.png" % (k, pose, d)
    east = {"path": p("idle", "east"), "frames": 1} if os.path.exists(os.path.join(repo, p("idle", "east"))) else {"mirror_of": "west", "flip_h": True}
    idle = {"id": k + "_idle", "layer_of": "characters_base_" + sex, "slot": SLOT(k), "frame_size": [W, H], "pivot": [W // 2, H - 10],
            "files": {"south": {"path": p("idle", "south"), "frames": 1}, "west": {"path": p("idle", "west"), "frames": 1},
                      "north": {"path": p("idle", "north"), "frames": 1}, "east": east}}
    walk = {"id": k + "_walk", "layer_of": "characters_base_%s_walk" % sex, "slot": SLOT(k), "frame_size": [W, H], "pivot": [W // 2, H - 10],
            "files": {"south": {"path": p("walk", "south"), "frames": 8}, "west": {"path": p("walk", "west"), "frames": 8},
                      "north": {"path": p("walk", "north"), "frames": 8}, "east": {"mirror_of": "west", "flip_h": True}}, "fps": 13, "loop": True}
    for e in (idle, walk):
        i = next((n for n, a in enumerate(m["assets"]) if a["id"] == e["id"]), None)
        if i is None:
            m["assets"].append(e)
        else:
            m["assets"][i].update({"frame_size": e["frame_size"], "pivot": e["pivot"]})
    print("installed", k, W)
s = json.dumps(m, indent=2, ensure_ascii=False) + "\n"
open(mp, "w").write(s)
