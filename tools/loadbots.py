#!/usr/bin/env python3
"""Load-test accounts on the live game server: `setup N` makes N bot players (team accounts, so they can play
before the opening day) and writes their session tokens to the file given as the second argument (keep it
private, it is never committed); `cleanup` deletes every bot account and everything it left behind.
Bot accounts are marked google = 'loadbot:NNN' so nothing else is touched."""
import json, os, sys, secrets, hashlib, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_cbt as D

def db():
    return D.d1_id()[0]

def q(dbid, sql):
    return D.cf("POST", "/d1/database/%s/query" % dbid, json.dumps({"sql": sql}))

def setup(n, out):
    dbid = db()
    now = int(time.time() * 1000)
    toks = []
    stmts = []
    for i in range(1, n + 1):
        tok = secrets.token_hex(32)
        h = hashlib.sha256(tok.encode()).hexdigest()
        name = "บอททดสอบ%03d" % i
        g = "loadbot:%03d" % i
        stmts.append("INSERT OR IGNORE INTO accounts (google, name, name_key, created, seen) VALUES ('%s', '%s', '%s', %d, %d)" % (g, name, name.lower(), now, now))
        stmts.append("INSERT INTO sessions (token, account, expires) SELECT '%s', id, %d FROM accounts WHERE google = '%s'" % (h, now + 86400000, g))
        stmts.append("INSERT OR IGNORE INTO devs (account) SELECT id FROM accounts WHERE google = '%s'" % g)
        toks.append({"name": name, "token": tok})
    for k in range(0, len(stmts), 60):
        q(dbid, ";\n".join(stmts[k:k + 60]))
    with open(out, "w") as f:
        json.dump(toks, f)
    os.chmod(out, 0o600)
    r = q(dbid, "SELECT COUNT(*) AS n FROM accounts WHERE google LIKE 'loadbot:%'")
    print("bots on the server:", r[0]["results"][0]["n"])

def cleanup():
    dbid = db()
    ids = "(SELECT id FROM accounts WHERE google LIKE 'loadbot:%')"
    tables = [r["name"] for r in q(dbid, "SELECT name FROM sqlite_master WHERE type = 'table'")[0]["results"]]
    for t in tables:
        if t in ("accounts", "settings", "wl_emails", "_cf_KV", "d1_migrations") or t.startswith("sqlite"):
            continue
        cols = [c["name"] for c in q(dbid, "PRAGMA table_info(%s)" % t)[0]["results"]]
        if "account" in cols:
            q(dbid, "DELETE FROM %s WHERE account IN %s" % (t, ids))
        if "other" in cols:          # friends, requests, private messages, hearts: the other side too
            q(dbid, "DELETE FROM %s WHERE other IN %s" % (t, ids))
    q(dbid, "DELETE FROM accounts WHERE google LIKE 'loadbot:%'")
    r = q(dbid, "SELECT COUNT(*) AS n FROM accounts WHERE google LIKE 'loadbot:%'")
    print("bots left:", r[0]["results"][0]["n"])

if __name__ == "__main__":
    if sys.argv[1] == "setup":
        setup(int(sys.argv[2]), sys.argv[3])
    else:
        cleanup()
