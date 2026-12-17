"""Put the game's web pages on mourncrown.com WITHOUT GitHub (29 Nov 2026: GitHub locked the account, the GitHub-linked
Pages site mourncrown.pages.dev could not be updated). A Cloudflare Worker 'mourncrown-web' (tools/web_worker.js) serves
the files from a KV namespace; this uploads only the files that changed, then the worker, then makes sure the domains
point at it.
  python3 -I tools/deploy_web_cf.py [folder]      folder = the built site (default: dist — run `npm run build` first)
The API token is NOT here: the session's network proxy adds it to requests to api.cloudflare.com.
Never touches other workers ('mourncrown' = the game server, 'pixeldeck-pay')."""
import base64, hashlib, json, os, sys, urllib.request, urllib.error, uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg = json.load(open(os.path.join(ROOT, 'server', 'cf.json')))
ACC, NAME, NS_TITLE, DOMAINS, ZONE = cfg['account'], 'mourncrown-web', 'mourncrown-web', ['mourncrown.com', 'www.mourncrown.com'], 'mourncrown.com'
API = f'https://api.cloudflare.com/client/v4/accounts/{ACC}'
SITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist'))

def call(method, path, body=None, raw=None, ctype='application/json', base=API):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(base + path, method=method, data=data, headers={'Content-Type': ctype, 'Authorization': 'Bearer proxy-injected'})
    try:
        with urllib.request.urlopen(req, timeout=300) as r: out = json.loads(r.read())
    except urllib.error.HTTPError as e:
        out = json.loads(e.read() or b'{}'); out.setdefault('success', False)
    if not out.get('success'): sys.exit(f'{method} {path} failed: {out.get("errors")}')
    return out['result']

assert os.path.isfile(os.path.join(SITE, 'index.html')), f'no index.html in {SITE}'
# 1. the KV namespace
ns = next((n['id'] for n in call('GET', '/storage/kv/namespaces?per_page=100') if n['title'] == NS_TITLE), None) or call('POST', '/storage/kv/namespaces', {'title': NS_TITLE})['id']
# 2. the files: upload what changed (a manifest of sha1s is kept in KV under __manifest)
files = {}
for d, _, fs in os.walk(SITE):
    for f in fs:
        p = os.path.join(d, f); k = os.path.relpath(p, SITE).replace(os.sep, '/')
        files[k] = open(p, 'rb').read()
try:
    req = urllib.request.Request(f'{API}/storage/kv/namespaces/{ns}/values/__manifest', headers={'Authorization': 'Bearer proxy-injected'})
    old = json.loads(urllib.request.urlopen(req, timeout=60).read())
except Exception: old = {}
new = {k: hashlib.sha1(v).hexdigest() for k, v in files.items()}
todo = [k for k in files if old.get(k) != new[k]]
batch, size = [], 0
def flush():
    global batch, size
    if batch: call('PUT', f'/storage/kv/namespaces/{ns}/bulk', batch); print(f'  uploaded {len(batch)} files'); batch, size = [], 0
for k in todo:
    v = base64.b64encode(files[k]).decode(); batch.append({'key': k, 'value': v, 'base64': True}); size += len(v)
    if size > 30_000_000 or len(batch) >= 5000: flush()
flush()
gone = [k for k in old if k not in files and k != '__manifest']
if gone: call('POST', f'/storage/kv/namespaces/{ns}/bulk/delete', gone); print(f'  removed {len(gone)} old files')
call('PUT', f'/storage/kv/namespaces/{ns}/bulk', [{'key': '__manifest', 'value': json.dumps(new)}])
print(f'files: {len(files)} ({len(todo)} changed)')
# 3. the worker
code = open(os.path.join(ROOT, 'tools', 'web_worker.js'), 'rb').read()
meta = {'main_module': 'worker.js', 'compatibility_date': '2025-01-01', 'bindings': [{'type': 'kv_namespace', 'name': 'WEB', 'namespace_id': ns}]}
b = uuid.uuid4().hex
body = (f'--{b}\r\nContent-Disposition: form-data; name="metadata"\r\nContent-Type: application/json\r\n\r\n{json.dumps(meta)}\r\n'
        f'--{b}\r\nContent-Disposition: form-data; name="worker.js"; filename="worker.js"\r\nContent-Type: application/javascript+module\r\n\r\n').encode() + code + f'\r\n--{b}--\r\n'.encode()
call('PUT', f'/workers/scripts/{NAME}', raw=body, ctype=f'multipart/form-data; boundary={b}')
print('worker', NAME, 'uploaded')
# 4. the domains
zone = call('GET', f'/zones?name={ZONE}', base='https://api.cloudflare.com/client/v4')[0]['id']
have = {d['hostname'] for d in call('GET', '/workers/domains') if d.get('service') == NAME}
for h in DOMAINS:
    if h not in have: call('PUT', '/workers/domains', {'hostname': h, 'service': NAME, 'zone_id': zone, 'environment': 'production'}); print('domain', h, 'attached')
print('live at https://' + DOMAINS[0])
