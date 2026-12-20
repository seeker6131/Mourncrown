// renders tools/promo/promo.html into promo/systems/NN_<page>.jpg (1080x1350), one picture per game system and the roadmap.
// The game screens come from user://shots (tests/systemshots.tscn for the offline screens, the social test for the
// friends / fashion board / taxi head counts, tests/promoshot.tscn and tests/postershots.tscn for the plaza and the street).
//   NODE_PATH=$(npm root -g) node tools/promo/render.js            every page
//   NODE_PATH=$(npm root -g) node tools/promo/render.js fashion    one page
//   SHOTS=/path/to/shots/  where the game screens are (default ~/.local/share/citylife/shots/)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');
(async () => {
  const shots = process.env.SHOTS || path.join(os.homedir(), '.local/share/citylife/shots/');
  const html = 'file://' + path.join(__dirname, 'promo.html') + '?shots=' + encodeURIComponent('file://' + shots.replace(/\/?$/, '/'));
  const out = path.join(__dirname, '../../promo/systems');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  await p.goto(html + '#overview');
  const ids = await p.evaluate(() => window.PAGE_IDS);
  const want = process.argv.slice(2);
  let bad = 0;
  for (let n = 0; n < ids.length; n++) {
    const id = ids[n];
    if (want.length && !want.includes(id)) continue;
    await p.goto('about:blank');
    await p.goto(html + '#' + id);
    await p.evaluate(() => document.fonts.ready);
    const check = await p.evaluate(async () => {
      await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
      const broken = [...document.images].filter(i => !i.naturalWidth).map(i => i.src);
      const w = document.getElementById('w');
      let low = 0;
      for (const e of w.querySelectorAll('.cards, .chips, .grid4, .stage .shot, .rm')) low = Math.max(low, e.getBoundingClientRect().bottom);
      const foot = document.querySelector('footer b').getBoundingClientRect().top;
      // nothing may run past the sides or under the footer
      let wide = 0;
      for (const e of w.querySelectorAll('*')) if (!e.closest('.crop') || e.classList.contains('crop')) wide = Math.max(wide, e.getBoundingClientRect().right);   // a cropped screen is clipped by its box
      // text that does not fit its box (a word kept on one line running out of its card or pill)
      // (the stage is left out: its small screen hangs over the big one's edge on purpose; the page's right edge is checked above)
      const over = [...w.querySelectorAll('*')].filter(e => !e.closest('.shot') && !e.classList.contains('stage') && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0)
        .map(e => e.className || e.tagName).slice(0, 5);
      for (const e of w.querySelectorAll('.phase')) {   // the pills on a screen stay inside it
        const r = e.getBoundingClientRect(), box = e.closest('.shot').getBoundingClientRect();
        if (r.right > box.right - 4 || r.bottom > box.bottom - 4) over.push('pill ' + e.textContent);
      }
      return { broken, over, low: Math.round(low), foot: Math.round(foot), wide: Math.round(wide) };
    });
    await p.waitForTimeout(200);
    const file = path.join(out, String(n + 1).padStart(2, '0') + '_' + id + '.jpg');
    await p.screenshot({ path: file, type: 'jpeg', quality: 90 });
    const okLayout = check.low <= check.foot - 8 && check.wide <= 1080 && !check.broken.length && !check.over.length;
    if (!okLayout) bad++;
    console.log((okLayout ? 'ok   ' : 'FAIL ') + path.basename(file), 'content bottom', check.low, 'footer top', check.foot, 'right edge', check.wide,
      check.broken.length ? 'missing ' + check.broken.join(' ') : '', check.over.length ? 'overflow ' + check.over.join(', ') : '');
  }
  await b.close();
  process.exit(bad ? 1 : 0);
})();
