// Load test: N bot players at once, each living a little life like a real player.
//   HTTP (the game server's actions):  node tools/loadtest.mjs http <base-url> <tokens.json> <seconds>
//     each bot: takes its state, fishes (cast, wait for the bite, pull), farms (buy seeds, plant, water,
//     harvest), buys and eats food, sells the catch, takes taxis, banks money, buys lottery tickets, and now
//     and then starts a fight (aggression, jail); a 'tick' every 20 s like the game
//   zone sockets: node tools/loadtest.mjs ws <ws-base> <tokens.json> <seconds>
//     each bot joins a zone, walks (a move 8 times a second while walking, like the game), chats, waves,
//     punches someone near, and changes zone now and then
// Prints request counts, failures and response times (p50 / p95 / max) per action.
import { readFileSync } from 'node:fs';
const [mode, base, tokFile, secsArg] = process.argv.slice(2);
const SECS = Number(secsArg || 120);
const bots = JSON.parse(readFileSync(tokFile, 'utf8'));
const END = Date.now() + SECS * 1000;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const stats = {};
const note = (k, ms, ok) => { const s = stats[k] || (stats[k] = { n: 0, bad: 0, t: [] }); s.n++; if (!ok) s.bad++; s.t.push(ms); };
const errs = {};
function report() {
  const pc = (t, p) => { const s = [...t].sort((a, b) => a - b); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0); };
  console.log('\n' + 'action'.padEnd(16) + 'count'.padStart(7) + 'fail'.padStart(6) + 'p50ms'.padStart(8) + 'p95ms'.padStart(8) + 'maxms'.padStart(8));
  let all = 0, bad = 0;
  for (const [k, s] of Object.entries(stats).sort()) {
    all += s.n; bad += s.bad;
    console.log(k.padEnd(16) + String(s.n).padStart(7) + String(s.bad).padStart(6) + String(pc(s.t, 0.5)).padStart(8) + String(pc(s.t, 0.95)).padStart(8) + String(pc(s.t, 1)).padStart(8));
  }
  console.log('total ' + all + ' requests/messages, ' + bad + ' failed, over ' + SECS + ' s (' + (all / SECS).toFixed(1) + '/s)');
  if (Object.keys(errs).length) console.log('errors:', errs);
}

// ------------------------------------------------------------------ HTTP
async function call(bot, path, body) {
  const t0 = Date.now();
  try {
    const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + bot.token, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    return { code: r.status, d, ms: Date.now() - t0 };
  } catch (e) { errs[e.message] = (errs[e.message] || 0) + 1; return { code: 0, d: {}, ms: Date.now() - t0 }; }
}
let ridn = 0;
async function act(bot, ops, label) {
  const r = await call(bot, '/api/act', { rid: (Date.now().toString(16) + (ridn++).toString(16)).slice(-12).padStart(12, '0'), ops: ops.map(([op, a]) => ({ op, a: a || {} })) });
  const ok = r.code === 200;
  if (!ok) errs['act ' + r.code + ' ' + (r.d.error || '')] = (errs['act ' + r.code + ' ' + (r.d.error || '')] || 0) + 1;
  note(label, r.ms, ok);
  if (ok) bot.s = r.d.state;
  return r;
}
const FOODS = ['food_bread', 'food_chicken_rice', 'food_meatball', 'food_bubble_tea'];
const ZONES = ['downtown', 'plaza', 'park', 'fishing', 'vip', 'suburb', 'farm', 'hospital'];
async function httpBot(bot, i) {
  await sleep(rnd(0, 3000));                                   // they do not all arrive in the same second
  let r = await call(bot, '/api/state'); note('state', r.ms, r.code === 200);
  if (r.code === 200) bot.s = r.d.state;
  await act(bot, [['dev_grant'], ['buy_item', { id: 'rod', n: 1 }], ['vip_pass']], 'setup');   // bots are dev accounts: coins once
  let tick = Date.now();
  while (Date.now() < END) {
    if (Date.now() - tick > 20000) { tick = Date.now(); await act(bot, [['tick']], 'tick'); }
    const job = pick(['fish', 'fish', 'fish', 'farm', 'farm', 'eat', 'sell', 'taxi', 'bank', 'lotto', 'fight', 'idle', 'idle']);
    if (job === 'fish') {
      await act(bot, [['buy_item', { id: 'bait', n: 5 }], ['fish_cast']], 'fish_cast');
      await sleep(rnd(8000, 14000));
      await act(bot, [['fish_pull']], 'fish_pull');
    } else if (job === 'farm') {
      const k = Math.floor(rnd(0, 6));
      const crop = pick(['spinach', 'carrot', 'tomato', 'corn']);
      await act(bot, [['buy_item', { id: 'seed_' + crop, n: 1 }], ['harvest', { i: k }], ['clear', { i: k }], ['plant', { i: k, crop }], ['water', { i: k }]], 'farm');
    } else if (job === 'eat') {
      const f = pick(FOODS);
      await act(bot, [['buy_item', { id: f, n: 1 }], ['eat', { id: f }]], 'eat');
    } else if (job === 'sell') {
      const fish = Object.keys((bot.s && bot.s.storage) || {}).filter(k => k.startsWith('fish_') || k.startsWith('crop_'));
      if (fish.length) await act(bot, [['sell_item', { id: pick(fish), n: 99 }]], 'sell');
    } else if (job === 'taxi') {
      await act(bot, [['taxi', { to: pick(ZONES.filter(z => z !== 'farm' && z !== 'hospital').concat(['farm'])) }]], 'taxi');
    } else if (job === 'bank') {
      await act(bot, [[pick(['bank_in', 'bank_out']), { c: Math.floor(rnd(10, 200)) }]], 'bank');
    } else if (job === 'lotto') {
      await act(bot, [['lotto', { n: Math.floor(rnd(0, 100)) }]], 'lotto');
    } else if (job === 'fight') {
      await act(bot, [['brawl']], 'fight');
      if (bot.s && bot.s.jailed) await act(bot, [['bail']], 'bail');
    }
    await sleep(rnd(2000, 6000));        // a person reads, walks, looks around between things
  }
}

// ------------------------------------------------------------------ zone sockets
const WZ = ['downtown', 'park', 'fishing', 'vip', 'suburb', 'plaza'];
const LINES = ['หวัดดี', 'ไปตกปลากัน', 'ชุดสวยจัง', '555', 'ใครไปฟาร์มบ้าง', 'เจอกันที่น้ำพุ'];
let recv = 0;
function wsBot(bot, i, zoneName) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const ws = new WebSocket(base + '/api/ws?zone=' + zoneName + '&token=' + bot.token);
    const st = { x: rnd(40, 600), y: rnd(230, 300), dir: 'south', peers: [] };
    let timers = [];
    const send = m => { try { ws.send(JSON.stringify(m)); note('ws_' + m.t, 0, true); } catch (e) {} };
    ws.onopen = () => send({ t: 'hi', x: st.x, y: st.y, dir: 'south', look: { sex: i % 2 ? 'female' : 'male', outfit: {} } });
    ws.onerror = () => { errs['ws error'] = (errs['ws error'] || 0) + 1; };
    ws.onclose = () => { timers.forEach(clearInterval); resolve(); };
    ws.onmessage = e => {
      recv++;
      const m = JSON.parse(e.data);
      if (m.t === 'welcome') { note('ws_welcome', Date.now() - t0, true); st.peers = m.peers.map(p => p.id); live(); }
      else if (m.t === 'join') st.peers.push(m.p.id);
      else if (m.t === 'leave') st.peers = st.peers.filter(p => p !== m.id);
    };
    function live() {
      let walking = false, tx = st.x;
      timers.push(setInterval(() => {         // the game's movement: 8 updates a second while walking
        if (!walking) { if (Math.random() < 0.02) { walking = true; tx = rnd(20, 620); } return; }
        const d = tx - st.x;
        if (Math.abs(d) < 3) { walking = false; send({ t: 'mv', x: Math.round(st.x), y: Math.round(st.y), dir: st.dir, w: false }); return; }
        st.x += Math.sign(d) * 6; st.dir = d > 0 ? 'east' : 'west';
        send({ t: 'mv', x: Math.round(st.x), y: Math.round(st.y), dir: st.dir, w: true });
      }, 125));
      timers.push(setInterval(() => {
        const r = Math.random();
        if (r < 0.25) send({ t: 'say', text: pick(LINES) });
        else if (r < 0.35) send({ t: 'emo', k: pick(['wave', 'happy', 'love']) });
        else if (r < 0.42 && st.peers.length) send({ t: 'brawl', to: pick(st.peers), win: Math.random() < 0.5 });
      }, rnd(4000, 9000)));
      timers.push(setTimeout(() => ws.close(), Math.max(0, END - Date.now())));
    }
  });
}
async function wsLife(bot, i) {
  await sleep(rnd(0, 4000));
  while (Date.now() < END - 5000) {
    await wsBot(bot, i, process.env.ZONE || WZ[i % WZ.length]);    // ZONE=plaza puts everyone in one zone
  }
}

const t0 = Date.now();
if (mode === 'http') await Promise.all(bots.map(httpBot));
else await Promise.all(bots.map(wsLife));
console.log('bots ' + bots.length + ' mode ' + mode + ' took ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s' + (mode === 'ws' ? ', socket messages received ' + recv + ' (' + (recv / SECS).toFixed(0) + '/s)' : ''));
report();
