// a browser that gets the server's answers gzipped (no brotli: some tablets and in-app browsers, seen live on 22 Dec):
// the browser unpacks them, and the game must read them as they are. Every /api answer of the local server goes through
// a small proxy here that gzips it; the game has to sign in and read its account without an error.
//   PORT=<local server> OUT=<folder> node tools/web/gzipcheck.js
const http = require('http'), zlib = require('zlib');
const { chromium } = require('playwright');
const PORT = +process.env.PORT || 8797, OUT = process.env.OUT || '/tmp/citylife-web';
let api = 0;
const proxy = http.createServer((q, r) => {
  const h = { ...q.headers };
  delete h['accept-encoding'];
  const u = http.request({ host: '127.0.0.1', port: PORT, path: q.url, method: q.method, headers: h }, a => {
    const c = [];
    a.on('data', d => c.push(d));
    a.on('end', () => {
      let b = Buffer.concat(c);
      const H = { ...a.headers };
      if (q.url.startsWith('/api/')) {
        b = zlib.gzipSync(b);
        H['content-encoding'] = 'gzip';
        delete H['transfer-encoding'];
        H['content-length'] = b.length;
        if (q.url.startsWith('/api/me')) api++;
      }
      r.writeHead(a.statusCode, H);
      r.end(b);
    });
  });
  u.on('error', () => r.destroy());
  q.pipe(u);
});
proxy.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 655, height: 770 }, isMobile: true, hasTouch: true })).newPage();
  await p.addInitScript(() => localStorage.setItem('mc_token', 'c'.repeat(64)));
  const errs = [];
  p.on('console', m => { if (/stream_peer_gzip|Parse JSON|SCRIPT ERROR/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.goto(`http://127.0.0.1:${proxy.address().port}/?online=1`);
  for (let i = 0; i < 60 && !api; i++) await p.waitForTimeout(500);
  await p.waitForTimeout(4000);
  await p.screenshot({ path: OUT + '/gzip.png' });
  if (!api) errs.push('the game never asked for the account');
  for (const e of errs) console.log('FAIL', e);
  console.log('GZIPCHECK ' + (errs.length ? 'FAIL' : 'PASS'));
  await b.close();
  process.exit(errs.length ? 1 : 0);
});
