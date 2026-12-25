#!/usr/bin/env python3
"""Closed beta deploy: the web build + server/worker.js on <WORKER>.<subdomain>.workers.dev.

Uses its own D1 database, KV namespace and worker (created on the first run, reused after). Cloudflare API
credentials come from the environment (CF_API_TOKEN, or a proxy that adds them). Google sign-in needs this
game's own OAuth client id (set below, override with GOOGLE_CLIENT_ID).

    python3 tools/deploy_cbt.py build/cbt        # after exporting the "Web" preset to build/cbt/index.html
    python3 tools/deploy_cbt.py --worker-only    # only server/worker.js changed

The game was closed on 25 Dec 2026: it runs only with --reopen, on the owner's word.
It refuses to deploy when the live game was built from a commit this branch does not have (someone deployed
newer work) or when what it deploys has uncommitted changes; --force skips that check (only when you are sure).
It also refuses a game whose newest entry in scripts/updates.gd is the one already live: players are told about every
update in the game's "what is new" window (the owner's rule). --same-news: the same game put up once more.
"""
import gzip
import time
import urllib.parse
import json
import os
import re
import subprocess
import sys

ACCOUNT = os.environ.get("CF_ACCOUNT", "2a23c3f4cabf7dee140f122ac5876004")
WORKER = "citylife"
D1_NAME = "citylife"
KV_NAME = "citylife-web"
# the game's own OAuth client (Web application, origin https://citylife.egowenit.workers.dev); public, not a secret
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "481032367362-ctan8lj2e2gqu70cdhqh9o5fht9ha7a4.apps.googleusercontent.com")
API = "https://api.cloudflare.com/client/v4/accounts/" + ACCOUNT
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def cf(method, path, data=None, ctype="application/json", files=None):
    cmd = ["curl", "-s", "-X", method, API + path]
    if os.environ.get("CF_API_TOKEN"):
        cmd += ["-H", "Authorization: Bearer " + os.environ["CF_API_TOKEN"]]
    if files:
        for name, (fname, fpath, ft) in files.items():
            cmd += ["-F", "%s=@%s;filename=%s;type=%s" % (name, fpath, fname, ft)]
    elif data is not None:
        cmd += ["-H", "Content-Type: " + ctype, "--data-binary", "@-"]
    out = subprocess.run(cmd, input=data if isinstance(data, bytes) else (data or "").encode(), capture_output=True).stdout
    try:
        r = json.loads(out)
    except Exception:
        raise SystemExit("bad answer for %s %s: %r" % (method, path, out[:300]))
    if not r.get("success"):
        raise SystemExit("failed %s %s: %s" % (method, path, r.get("errors")))
    return r["result"]


def kv_put(kv, key, body):
    """Store a file with its content hash as metadata: the worker sends it as an ETag, so browsers check
    with the server before using a cached copy and only download again when the file really changed."""
    import hashlib
    import tempfile
    etag = hashlib.sha256(body).hexdigest()[:24]
    meta = {"etag": etag, "size": len(body)}     # size: the worker sends it as the length of a file sent as stored
    with tempfile.NamedTemporaryFile(delete=False) as t:
        t.write(body)
    try:
        cmd = ["curl", "-s", "-X", "PUT", API + "/storage/kv/namespaces/%s/values/%s" % (kv, urllib.parse.quote(key, safe="")),
               "-F", "value=@%s;type=application/octet-stream" % t.name, "-F", "metadata=" + json.dumps(meta)]
        if os.environ.get("CF_API_TOKEN"):
            cmd += ["-H", "Authorization: Bearer " + os.environ["CF_API_TOKEN"]]
        r = json.loads(subprocess.run(cmd, capture_output=True).stdout or b"{}")
        if not r.get("success"):
            raise SystemExit("failed KV put %s: %s" % (key, r.get("errors")))
    finally:
        os.unlink(t.name)


def d1_id():
    for d in cf("GET", "/d1/database"):
        if d["name"] == D1_NAME:
            return d["uuid"], False
    return cf("POST", "/d1/database", json.dumps({"name": D1_NAME}))["uuid"], True


def kv_id():
    for k in cf("GET", "/storage/kv/namespaces?per_page=100"):
        if k["title"] == KV_NAME:
            return k["id"]
    return cf("POST", "/storage/kv/namespaces", json.dumps({"title": KV_NAME}))["id"]


def admin_files():
    """(path on disk, KV key) for /admin/: server/admin/* and pictures taken from the game's assets."""
    out = [(os.path.join(ROOT, "server", "admin", f), "admin/" + f) for f in sorted(os.listdir(os.path.join(ROOT, "server", "admin")))]
    ui = os.path.join(ROOT, "assets", "sprites", "ui")
    pics = {"coin": "ui_icon_coin_normal", "gold": "ui_icon_gold_normal", "map": "ui_icon_map_normal", "friends": "ui_icon_friends_normal",
            "bag": "ui_icon_bag_normal", "settings": "ui_icon_settings_normal", "chat": "ui_icon_chat_normal", "emote": "ui_icon_emote_normal",
            "id": "ui_id_card_normal", "panel": "ui_panel_window_normal", "btn": "ui_button_mint_normal", "btn_down": "ui_button_mint_pressed",
            "look": "ui_glyph_look_normal"}
    out += [(os.path.join(ui, v + ".png"), "admin/img/%s.png" % k) for k, v in pics.items()]
    for z in ["downtown", "park", "fishing", "farm", "vip", "suburb", "immigration", "plaza", "hospital", "mine"]:
        out.append((os.path.join(ui, "zone_thumbs", "zone_thumb_%s.png" % z), "admin/img/zone_%s.png" % z))
    # each piece of clothing's picture, for the clothes form (made by tests/adminicons.tscn from the game's own art)
    icons = os.path.join(ROOT, "server", "admin_icons")
    out += [(os.path.join(icons, f), "admin/img/c/" + f) for f in sorted(os.listdir(icons)) if f.endswith(".png")]
    fonts = os.path.join(ROOT, "assets", "fonts")
    for k, f in {"th400": "thai-400", "th700": "thai-700", "la400": "latin-400", "la700": "latin-700"}.items():
        out.append((os.path.join(fonts, "noto-sans-thai-%s-normal.woff" % f), "admin/img/%s.woff" % k))
    return out


def git(*args):
    return subprocess.run(["git"] + list(args), cwd=ROOT, capture_output=True, text=True)


def news_id():
    """The newest entry of the game's "what is new" window (scripts/updates.gd)."""
    m = re.search(r'const LIST := \[\s*\{"id": "([^"]+)"', open(os.path.join(ROOT, "scripts", "updates.gd")).read())
    if not m:
        raise SystemExit("not deployed: no update found in scripts/updates.gd")
    return m.group(1)


def news_guard(live_news, mine):
    if live_news == mine:
        raise SystemExit('not deployed: players would not be told what changed. Add an entry on top of LIST in scripts/updates.gd\n'
                         '(the newest one, "%s", is already live), export again, then deploy. Only the same game once more: --same-news' % mine)


def guard(kv, check_news=True):
    """Never deploy over work this copy does not have. The live game names the commit it was built from
    (version.json); that commit must be in this branch's history, or another session (or another account) has
    deployed newer work that this deploy would wipe. Uncommitted changes to what gets deployed are refused too,
    since the version is named after HEAD. --force skips both checks."""
    dirty = git("status", "--porcelain", "--", "server", "scripts", "scenes", "assets", "project.godot", "export_presets.cfg").stdout.strip()
    if dirty:
        raise SystemExit("not deployed: commit these first (the live version is named after the commit):\n" + dirty)
    cmd = ["curl", "-s", API + "/storage/kv/namespaces/%s/values/version.json" % kv]
    if os.environ.get("CF_API_TOKEN"):
        cmd += ["-H", "Authorization: Bearer " + os.environ["CF_API_TOKEN"]]
    out = subprocess.run(cmd, capture_output=True).stdout
    try:
        r = json.loads(out)
    except Exception:
        raise SystemExit("not deployed: could not read the live version: %r" % out[:200])
    if "v" not in r:
        if any(e.get("code") == 10009 for e in r.get("errors") or []):     # no version yet: the first deploy
            print("  no live version yet")
            return
        raise SystemExit("not deployed: could not read the live version: %s" % r.get("errors"))
    live = r["v"]
    commit = live.split("-")[0]
    if git("cat-file", "-e", commit + "^{commit}").returncode != 0:
        git("fetch", "-q", "origin")
    if git("cat-file", "-e", commit + "^{commit}").returncode != 0:
        raise SystemExit("not deployed: the live game (%s) was built from commit %s, which this copy does not have.\n"
                         "Someone deployed work that is not here: find its branch, merge it, then deploy." % (live, commit))
    if git("merge-base", "--is-ancestor", commit, "HEAD").returncode != 0:
        raise SystemExit("not deployed: the live game (%s) has commit %s that this branch does not.\n"
                         "Merge it first (git merge %s), test, then deploy." % (live, commit, commit))
    print("  live", live, "is in this branch's history")
    if check_news:
        news_guard(r.get("news"), news_id())


def main(build, worker_only=False, force=False, same_news=False):
    kv = kv_id()
    print("KV", kv)
    if not force:
        guard(kv, check_news=not worker_only and not same_news)
    db, new_db = d1_id()
    print("D1", db, "(new)" if new_db else "")
    schema = open(os.path.join(ROOT, "server", "schema.sql")).read()
    for stmt in [s.strip() for s in schema.split(";") if s.strip()]:
        cf("POST", "/d1/database/%s/query" % db, json.dumps({"sql": stmt}))

    # web files: the login script goes into index.html, big files are stored gzipped
    head = open(os.path.join(ROOT, "server", "web_head.html")).read()
    # the version of this deploy: the page knows its own, and /version.json tells open pages a newer one is up
    version = "%s-%d" % (subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip(), int(time.time()))
    head = "<script>window.CL_VERSION = %s;</script>\n" % json.dumps(version) + head
    web_extra = os.path.join(ROOT, "server", "web")     # loading-screen art, served next to the game files
    files = [] if worker_only else [os.path.join(build, f) for f in sorted(os.listdir(build)) if not f.endswith(".import")] + [os.path.join(web_extra, f) for f in sorted(os.listdir(web_extra)) if not f.endswith(".import")]
    # the back office (/admin/): its page, plus the game's own icons, panel frame, zone pictures and font
    admin = [] if worker_only else admin_files()
    for p, key in [(p, os.path.basename(p)) for p in files] + admin:
        f = os.path.basename(p)
        body = open(p, "rb").read()
        if key == "index.html":       # the game page only, not /admin/
            body = body.decode().replace("</head>", head + "</head>", 1).encode()
        if f.endswith((".wasm", ".pck", ".js")):
            body = gzip.compress(body, 9)
            key = key + ".gz"
        kv_put(kv, key, body)
        print("  kv", key, len(body))

    if not worker_only:
        kv_put(kv, "version.json", json.dumps({"v": version, "news": news_id()}).encode())
        print("  version", version)

    meta = {
        "main_module": "worker.js",
        "compatibility_date": "2026-01-01",
        "bindings": [
            {"type": "kv_namespace", "name": "WEB", "namespace_id": kv},
            {"type": "d1", "name": "DB", "id": db},
            {"type": "durable_object_namespace", "name": "ZONE", "class_name": "Zone"},
            {"type": "plain_text", "name": "GOOGLE_CLIENT_ID", "text": GOOGLE_CLIENT_ID},
        ],
    }
    have = [s["id"] for s in cf("GET", "/workers/scripts")]
    if WORKER not in have:
        meta["migrations"] = {"new_tag": "v1", "new_sqlite_classes": ["Zone"]}
    mp = os.path.join(build, "..", "cbt_meta.json")
    json.dump(meta, open(mp, "w"))
    cf("PUT", "/workers/scripts/" + WORKER, files={
        "metadata": ("metadata.json", mp, "application/json"),
        "worker.js": ("worker.js", os.path.join(ROOT, "server", "worker.js"), "application/javascript+module"),
        "econ.js": ("econ.js", os.path.join(ROOT, "server", "econ.js"), "application/javascript+module"),
        "econ_data.js": ("econ_data.js", os.path.join(ROOT, "server", "econ_data.js"), "application/javascript+module"),
        "qrcode.js": ("qrcode.js", os.path.join(ROOT, "server", "qrcode.js"), "application/javascript+module"),
    })
    cf("POST", "/workers/scripts/%s/subdomain" % WORKER, json.dumps({"enabled": True, "previews_enabled": False}))
    sub = cf("GET", "/workers/subdomain")["subdomain"]
    print("https://%s.%s.workers.dev" % (WORKER, sub))


if __name__ == "__main__":
    if "--reopen" not in sys.argv:
        # the owner closed the game on 25 Dec 2026 and its worker, D1 and KV were deleted: running this would
        # create them again. Only with the owner's word that the game opens again.
        raise SystemExit("not deployed: Life City was closed by its owner on 25 Dec 2026 (see CLAUDE.md). "
                         "Add --reopen only when the owner asks to open it again.")
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    main(args[0] if args else os.path.join(ROOT, "build", "cbt"), "--worker-only" in sys.argv, "--force" in sys.argv, "--same-news" in sys.argv)
