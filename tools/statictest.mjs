// The game's files as the worker serves them: plain http goes to https (the game cannot start on an http page);
// big files go out still gzipped as stored, with their exact length (a cut download then fails as an error the
// page can retry, instead of arriving short); unzipped only for a client that takes no gzip; 304 when unchanged.
// node --no-warnings tools/statictest.mjs
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const W = await import(new URL('../server/worker.js', import.meta.url).href);
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++; };

// KV as the deploy fills it (tools/deploy_cbt.py): .wasm/.pck/.js gzipped under name.gz, metadata etag + size
const wasm = Buffer.alloc(300000); for (let i = 0; i < wasm.length; i++) wasm[i] = (i * 7919) % 251;
const gz = gzipSync(wasm, { level: 9 });
const html = Buffer.from('<!DOCTYPE html><title>Life City</title>');
const kv = new Map([
  ['index.wasm.gz', { body: gz, metadata: { etag: createHash('sha256').update(gz).digest('hex').slice(0, 24), size: gz.length } }],
  ['index.html', { body: html, metadata: { etag: 'abc', size: html.length } }],
]);
const stream = b => new ReadableStream({ start(c) { c.enqueue(new Uint8Array(b)); c.close(); } });
const env = { WEB: { async getWithMetadata(k) { const e = kv.get(k); return e ? { value: stream(e.body), metadata: e.metadata } : { value: null, metadata: null }; } } };
const ctx = { waitUntil() {} };
const get = (url, headers = {}, method = 'GET') => W.default.fetch(new Request(url, { method, headers }), env, ctx);
const bytes = async r => Buffer.from(await r.arrayBuffer());

let r = await get('http://lifecityth.com/?online=1');       // (a browser never sends the part after #)
ok(r.status === 301 && r.headers.get('location') === 'https://lifecityth.com/?online=1', 'http goes to https, same page and query (' + r.status + ' ' + r.headers.get('location') + ')');
r = await get('http://lifecityth.com/index.wasm', { 'accept-encoding': 'gzip' });
ok(r.status === 301 && r.headers.get('location') === 'https://lifecityth.com/index.wasm', 'a game file asked over http goes to https too');
r = await get('http://127.0.0.1:8799/index.html');
ok(r.status === 200, 'not this machine\'s own test server (' + r.status + ')');

r = await get('https://lifecityth.com/index.wasm', { 'accept-encoding': 'gzip, deflate, br' });
let b = await bytes(r);
ok(r.status === 200 && r.headers.get('content-encoding') === 'gzip', 'a browser taking gzip: the file goes out zipped, as stored');
ok(r.headers.get('content-length') === String(gz.length), 'with its exact length (' + r.headers.get('content-length') + ' = ' + gz.length + ')');
ok(b.equals(gz) && gunzipSync(b).equals(wasm), 'the bytes are the stored zip, and unzip to the game file');
ok(r.headers.get('content-type') === 'application/wasm', 'served as wasm (the browser compiles it while it downloads)');
ok(r.headers.get('vary') === 'accept-encoding' && r.headers.get('cache-control') === 'no-cache', 'kept apart per encoding, checked again on each visit');

r = await get('https://lifecityth.com/index.wasm');
b = await bytes(r);
ok(r.status === 200 && !r.headers.get('content-encoding') && b.equals(wasm), 'a client without gzip gets it unzipped');

const tag = r.headers.get('etag');
r = await get('https://lifecityth.com/index.wasm', { 'accept-encoding': 'gzip', 'if-none-match': 'W/' + tag });
ok(r.status === 304 && !r.headers.get('content-encoding') && !r.headers.get('content-length'), 'unchanged: 304, nothing to download (' + r.status + ')');

r = await get('https://lifecityth.com/index.wasm', { 'accept-encoding': 'gzip' }, 'HEAD');
ok(r.status === 200 && r.headers.get('content-encoding') === 'gzip' && (await bytes(r)).length === 0, 'HEAD: the headers only');

r = await get('https://lifecityth.com/');
b = await bytes(r);
ok(r.status === 200 && b.equals(html) && !r.headers.get('content-encoding'), 'the page itself as it is');
ok(/max-age=\d{7,}/.test(r.headers.get('strict-transport-security') || ''), 'and tells the browser to use https from now on');
r = await get('https://lifecityth.com/nothing.png');
ok(r.status === 404, 'a missing file: 404');
console.log('STATICTEST', fails ? 'FAIL ' + fails : 'PASS');
process.exit(fails ? 1 : 0);
