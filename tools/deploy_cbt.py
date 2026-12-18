#!/usr/bin/env python3
"""Closed beta deploy: the web build + server/worker.js on <WORKER>.<subdomain>.workers.dev.

Uses its own D1 database, KV namespace and worker (created on the first run, reused after). Cloudflare API
credentials come from the environment (CF_API_TOKEN, or a proxy that adds them). Google sign-in needs this
game's own OAuth client id (set below, override with GOOGLE_CLIENT_ID).

    python3 tools/deploy_cbt.py build/cbt        # after exporting the "Web" preset to build/cbt/index.html
    python3 tools/deploy_cbt.py --worker-only    # only server/worker.js changed
"""
import gzip
import json
import os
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


def main(build, worker_only=False):
    db, new_db = d1_id()
    print("D1", db, "(new)" if new_db else "")
    schema = open(os.path.join(ROOT, "server", "schema.sql")).read()
    for stmt in [s.strip() for s in schema.split(";") if s.strip()]:
        cf("POST", "/d1/database/%s/query" % db, json.dumps({"sql": stmt}))
    kv = kv_id()
    print("KV", kv)

    # web files: the login script goes into index.html, big files are stored gzipped
    head = open(os.path.join(ROOT, "server", "web_head.html")).read()
    web_extra = os.path.join(ROOT, "server", "web")     # loading-screen art, served next to the game files
    files = [] if worker_only else [os.path.join(build, f) for f in sorted(os.listdir(build))] + [os.path.join(web_extra, f) for f in sorted(os.listdir(web_extra)) if not f.endswith(".import")]
    for p in files:
        f = os.path.basename(p)
        body = open(p, "rb").read()
        key = f
        if f == "index.html":
            body = body.decode().replace("</head>", head + "</head>", 1).encode()
        if f.endswith((".wasm", ".pck", ".js")):
            body = gzip.compress(body, 9)
            key = f + ".gz"
        cf("PUT", "/storage/kv/namespaces/%s/values/%s" % (kv, key), body, "application/octet-stream")
        print("  kv", key, len(body))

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
    })
    cf("POST", "/workers/scripts/%s/subdomain" % WORKER, json.dumps({"enabled": True, "previews_enabled": False}))
    sub = cf("GET", "/workers/subdomain")["subdomain"]
    print("https://%s.%s.workers.dev" % (WORKER, sub))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    main(args[0] if args else os.path.join(ROOT, "build", "cbt"), "--worker-only" in sys.argv)
