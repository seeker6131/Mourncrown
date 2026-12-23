// renders tools/promo/cbt.html into promo/cbt_open_feed.jpg (1080x1350) and promo/cbt_open_story.jpg (1080x1920)
//   SHOTS=/path/to/shots/ NODE_PATH=$(npm root -g) node tools/promo/cbt.js      (the pictures of tests/cbtposter.tscn)
const { chromium } = require('playwright');
const path = require('path'), os = require('os');
(async () => {
  const shots = (process.env.SHOTS || path.join(os.homedir(), '.local/share/citylife/shots/')).replace(/\/?$/, '/');
  const b = await chromium.launch();
  let bad = 0;
  for (const [f, h] of [['feed', 1350], ['story', 1920]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: 1 });
    await p.goto('file://' + path.join(__dirname, 'cbt.html') + '?shots=' + encodeURIComponent('file://' + shots) + '#' + f);
    const r = await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
      const out = [...document.images].filter(i => !i.naturalWidth).map(i => 'missing ' + i.src);
      for (const e of document.querySelectorAll('.head > *, .tag, .url, .info')) {
        const q = e.getBoundingClientRect();
        if (q.left < 16 || q.right > 1064 || q.bottom > innerHeight - 10) out.push('off the page: ' + e.textContent.trim().slice(0, 20));
      }
      if (document.fonts.size !== [...document.fonts].filter(x => x.status === 'loaded').length) out.push('font not loaded');
      return out;
    });
    await p.screenshot({ path: path.join(__dirname, '../../promo/cbt_open_' + f + '.jpg'), type: 'jpeg', quality: 93 });
    console.log(r.length ? 'FAIL ' : 'ok   ', f, r.join(', '));
    bad += r.length;
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
