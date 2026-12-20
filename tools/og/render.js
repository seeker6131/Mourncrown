// renders tools/og/og.html into server/web/og.jpg (1200x630, the picture shown when a link is shared)
//   NODE_PATH=$(npm root -g) node tools/og/render.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(__dirname, 'og.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  const out = path.join(__dirname, '../../server/web/og.jpg');
  await p.screenshot({ path: out, type: 'jpeg', quality: 88 });
  await b.close();
  console.log('wrote', out);
})();
