const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 915, height: 412 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.route(/workers\.dev|googleapis|accounts\.google/, r => r.abort());
  await p.goto('http://localhost:5173/'); await p.waitForTimeout(7000);
  await p.evaluate(() => { window.__game.scene.getScenes(true).forEach(x => x.scene.stop()); }); await p.waitForTimeout(300);
  await p.evaluate(() => window.__game.scene.start('TopDown', { stage: 15 })); await p.waitForTimeout(8000);
  await p.evaluate(() => { const s = window.__tdS(); s.level = 40; s.vipUntil = Date.now() + 1e10; s.hp = 1e6; window.__game.scene.getScene('TopDown').scene.restart({ stage: 15 }); });
  await p.waitForTimeout(9000);
  for (const [hx, hy] of [[1000, 700], [600, 400], [1500, 1000]]) {
  await p.evaluate(([x, y]) => { window.__HX = x; window.__HY = y; }, [hx, hy]);
  const out = await p.evaluate(() => {
    const td = window.__game.scene.getScene('TopDown'), c = td.combat, s = window.__tdS(), h = td.hero;
    c.setHold?.(true);
    const H = td.landing(window.__HX, window.__HY) ?? { x: h.x, y: h.y }; h.setPosition(H.x, H.y);
    for (let k = 0; k < 8; k++) c.spawn(td.st.land.mobs[0], H.x + 30 * k, H.y + 500, false);
    const pool = c.mons.filter(m => !m.animal).slice(-8);
    const res = [];
    const run = (name, opts, layout, expect, prep) => {
      for (const m of c.mons) m.alive = false;
      const L = {}; let i = 0;
      for (const [k, dx, dy, kind, hpk] of layout) { const m = pool[i++]; const at = td.landing(H.x + dx, H.y + dy) ?? { x: H.x + dx, y: H.y + dy }; m.alive = true; m.x = at.x; m.y = at.y; m.hx = at.x; m.hy = at.y; m.sp?.setPosition(at.x, at.y); m.boss = kind === 'boss'; m.elite = kind === 'elite'; m.wb = kind === 'wb' ? 1 : undefined; m.bounty = undefined; m.tgt = kind === 'ks' ? 'other' : undefined; m.max = (kind === 'boss' || kind === 'wb' ? 50 : kind === 'elite' ? 5 : 1) * 1000; m.hp = m.max * (hpk ?? 1); L[k] = m; }
      s.pot = { ...(s.pot ?? {}), aRange: 0, aPick: 'near', aBoss: 'all', aElite: 'all', aKs: false, aLoot: false, ...opts };
      td.autoTarget = null; td.autoBoss = null; td.bossFight = null; td.autoBad.clear(); td.swingOn = { t: null, hp: 0, at: 0 }; td.autoHome = { x: H.x, y: H.y, n: td.stageN }; c.prefer = null; td.path = null;
      h.setPosition(H.x, H.y); td.attacking = false;
      prep?.(L, td);
      const nm = o => Object.keys(L).find(k => L[k] === o) ?? (o ? '?' : '-');
      let t = td.time.now, steps = []; for (let k = 0; k < 3; k++) { td.attacking = false; c.prefer = null; td.autoStep(t += 50); steps.push(nm(td.autoTarget) + '/' + nm(c.prefer) + '[bad:' + [...td.autoBad.keys()].map(nm).join(',') + ' boss:' + nm(td.autoBoss) + ' path:' + (td.path ? td.path.length : 'null') + ']'); }
      const chosen = c.prefer ?? td.autoTarget; const got = nm(chosen);
      const ds = Object.keys(L).map(k => k + ':' + Math.round(Math.hypot(L[k].x - h.x, L[k].y - h.y)) + (L[k].alive ? '' : 'x')).join(' ');
      res.push(`${got === expect ? 'OK ' : 'BAD'} ${name}: got ${got}, want ${expect} | ${ds} | ${steps.join(' ')} hero ${Math.round(h.x)},${Math.round(h.y)}`);
    };
    // near normal 90px, far normal 300, elite 250, boss 380
    const base = [['N1', 90, 0, 'n'], ['N2', -300, 40, 'n'], ['E', 0, 250, 'elite'], ['B', -380, -60, 'boss']];
    run('default near', {}, base, 'N1');
    run('boss first', { aBoss: 'first' }, base, 'B');
    run('elite first', { aElite: 'first' }, base, 'E');
    run('boss+elite first', { aBoss: 'first', aElite: 'first' }, base, 'B');
    run('boss skip + elite first', { aBoss: 'skip', aElite: 'first' }, base, 'E');
    run('strong pick', { aPick: 'strong' }, base, 'B');
    run('strong, boss skip', { aPick: 'strong', aBoss: 'skip' }, base, 'E');
    run('strong, boss+elite skip', { aPick: 'strong', aBoss: 'skip', aElite: 'skip' }, base, 'N1');
    run('weak pick', { aPick: 'weak' }, [['N1', 90, 0, 'n', 1], ['N2', -300, 40, 'n', 0.2], ['E', 0, 250, 'elite']], 'N2');
    run('range 150', { aRange: 150, aBoss: 'first', aElite: 'first' }, base, 'N1');
    run('no steal', { aKs: true }, [['K', 60, 0, 'ks'], ['N2', -300, 40, 'n']], 'N2');
    run('roaming boss near, plain setting', {}, [['N1', 90, 0, 'n'], ['W', -250, 0, 'wb']], 'W');
    run('roaming boss skip', { aBoss: 'skip' }, [['N1', 90, 0, 'n'], ['W', -250, 0, 'wb']], 'N1');
    run('elite first, sticks to boss being fought', { aElite: 'first' }, [['B', 120, 0, 'boss'], ['E', -500, 100, 'elite']], 'B', (L, td) => { td.autoBoss = L.B; td.autoTarget = L.B; });
    run('boss let go a moment, elite far', { aBoss: 'first', aElite: 'first' }, [['B', 120, 0, 'boss'], ['N1', 60, 60, 'n'], ['E', -500, 100, 'elite']], 'N1', (L, td) => { td.autoBad.set(L.B, td.time.now + 4000); td.bossFight = { m: L.B, t: td.time.now }; });
    run('boss skip, boss near, monsters far', { aBoss: 'skip' }, [['B', 100, 0, 'boss'], ['N2', -320, 40, 'n']], 'N2');
    run('sticky normal, elite appears (elite first)', { aElite: 'first' }, [['N1', 90, 0, 'n'], ['E', 0, 260, 'elite']], 'E', (L, td) => { td.autoTarget = L.N1; });
    run('sticky normal, elite appears (plain)', {}, [['N1', 90, 0, 'n'], ['E', 0, 60, 'elite']], 'N1', (L, td) => { td.autoTarget = L.N1; });
    return res;
  });
  console.log('== hero near', hx, hy); console.log(out.filter(l => l.startsWith('BAD')).join('\n') || 'all OK (' + out.length + ')'); }
  console.log('ERR', errs.slice(0, 5).join('\n')); await b.close();
})();
