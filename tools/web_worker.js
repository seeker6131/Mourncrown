// 🌐 The game's web pages on mourncrown.com, served by a Cloudflare Worker from KV (tools/deploy_web_cf.py uploads them).
// Made 29 Nov 2026 when GitHub locked the account and the GitHub-linked Pages site could not be updated: this path needs
// only Cloudflare. Hashed files (assets/*) are cached for a year; the page itself, the service worker and version.json
// are always fresh, so a new upload reaches players on their next load.
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', txt: 'text/plain; charset=utf-8', xml: 'application/xml', wasm: 'application/wasm' };
const typeOf = k => TYPES[(k.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
const FRESH = /(^|\/)(index\.html|[^/]*\.html|sw\.js|version\.json|manifest\.webmanifest|move\.js)$/;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.hostname === 'www.mourncrown.com') { url.hostname = 'mourncrown.com'; return Response.redirect(url.toString(), 301); }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method', { status: 405 });
    let key = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (key === '' || key.endsWith('/')) key += 'index.html';
    const cache = caches.default, ck = new Request(url.origin + '/' + key);
    if (!FRESH.test(key)) { const hit = await cache.match(ck); if (hit) return hit; }
    let body = await env.WEB.get(key, 'arrayBuffer');
    if (!body && !key.includes('.')) { key += '/index.html'; body = await env.WEB.get(key, 'arrayBuffer'); }   // (/admin2 → admin2/index.html)
    if (!body) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
    const res = new Response(req.method === 'HEAD' ? null : body, { headers: {
      'content-type': typeOf(key),
      'cache-control': FRESH.test(key) ? 'no-cache' : key.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
      'x-content-type-options': 'nosniff',
    } });
    if (!FRESH.test(key) && req.method === 'GET') ctx.waitUntil(cache.put(ck, res.clone()));
    return res;
  },
};
