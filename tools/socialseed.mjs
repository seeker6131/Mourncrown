// A little social life on the local test server, for the friends / fashion screens and their checks:
//   WS_MODULE=<ws>/wrapper.mjs GATE_OFF=1 BOTS=bots.json node --no-warnings tools/localserver.mjs 8799 &
//   node --no-warnings tools/socialseed.mjs http://127.0.0.1:8799 bots.json &
// bots.json: [{"name": ..., "token": <64 hex digits>}, ...], eight players (any names and tokens: only this test server knows them)
// The bots dress up, become friends with Tester (account 1) or ask to, send private messages, give each other
// hearts in the plaza (and last week, so last week's top 3 wear their title), then stand in zones. When Tester
// comes into the plaza two of them like Tester's outfit. Runs (zone sockets open) until it is stopped.
import { readFileSync } from 'node:fs';
import * as E from '../server/econ.js';
const [base, file] = process.argv.slice(2);
const bots = JSON.parse(readFileSync(file, 'utf8'));
const TESTER = 'c'.repeat(64);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const say = (...a) => console.log('SEED', ...a);
async function call(tok, path, body) {
  const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return r.json().catch(() => ({}));
}
const hook = (path, body) => fetch(base + path, { method: 'POST', body: JSON.stringify(body || {}) });
const tokOf = n => bots.find(b => b.name === n).token;
const C = E.DATA.clothes;
const pieces = (sex, slot) => Object.keys(C).filter(id => C[id].slot === slot && C[id].sex.includes(sex) && C[id].cur === 'coins');

// 1. a state and an outfit for everyone (owned, so the zones show it)
const looks = {};
for (const [i, b] of bots.entries()) {
  await call(b.token, '/api/me');
  const sex = i % 2 ? 'male' : 'female';
  const outfit = {};
  for (const slot of ['hair', 'top', 'bottom', 'shoes']) { const l = pieces(sex, slot); outfit[slot] = l[(i * 5 + 3) % l.length]; }
  if (i % 3 === 0) { const l = pieces(sex, 'hat'); if (l.length) outfit.hat = l[i % l.length]; }
  if (i % 4 === 1) { const l = pieces(sex, 'back'); if (l.length) outfit.back = l[i % l.length]; }
  looks[b.name] = { sex, outfit, tint: i % 6, top_tint: 0 };
  await hook('/__state?name=' + encodeURIComponent(b.name), { player: { ...looks[b.name], name: b.name }, onboarded: true, owned: Object.values(outfit), tints: [0, 1, 2, 3, 4, 5] });
}
const [A, B, C2, D, F, G, H, I] = bots.map(b => b.name);
// 2. friends: A, B and F are Tester's friends; C asked Tester (waiting); Tester asked D
for (const n of [A, B, C2, F]) say('ask', n, (await call(tokOf(n), '/api/social', { op: 'ask', name: 'Tester' })).msg);
for (const n of [A, B, F]) say('yes', n, (await call(TESTER, '/api/social', { op: 'yes', name: n })).msg);
say('ask D', (await call(TESTER, '/api/social', { op: 'ask', name: D })).msg);
// 3. private messages (unread for Tester: two from A, one from B)
const dm = async (from, to, text) => { const r = await call(from === 'Tester' ? TESTER : tokOf(from), '/api/social', { op: 'dm', name: to, text }); await sleep(800); return r; };
await dm(A, 'Tester', 'หวัดดี วันนี้ว่างไหม ไปตกปลากัน');
await dm('Tester', A, 'ได้เลย เดี๋ยวตามไปนะ');
await dm(A, 'Tester', 'อยู่ลานกลางเมืองนะ ใส่หมวกอยู่');
await dm(A, 'Tester', 'ชุดใหม่ของเราสวยไหม ช่วยกดหัวใจให้หน่อย');
await dm(B, 'Tester', 'ที่เขตตกปลาปลาเยอะมาก มาเร็ว');
// 4. last week: hearts that make C first, A second, H third; seeing the board settles that week (prizes, titles)
const lw = [];
for (const g of [A, B, D, F, G, H, I]) lw.push([g, C2]);
for (const g of [B, D, F, G, I]) lw.push([g, A]);
for (const g of [A, B, D]) lw.push([g, H]);
await hook('/__lastweek', lw);
say('settle', JSON.stringify((await call(TESTER, '/api/fashion')).last.map(e => e.rank + ' ' + e.name)));

// 5. zone sockets: everyone into the plaza for this week's hearts, then to their own places
function join(b, zone, onMsg) {
  return new Promise(resolve => {
    const ws = new WebSocket(base.replace(/^http/, 'ws') + '/api/ws?zone=' + zone + '&token=' + b.token);
    const st = { ws, peers: {}, me: '' };
    ws.onopen = () => ws.send(JSON.stringify({ t: 'hi', x: 120 + Math.random() * 400, y: 250 + Math.random() * 30, dir: 'south', look: looks[b.name] }));
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.t === 'welcome') { st.me = m.you; for (const p of m.peers) st.peers[p.name] = p.id; resolve(st); }
      else if (m.t === 'join') st.peers[m.p.name] = m.p.id;
      if (onMsg) onMsg(st, m);
    };
    ws.onerror = () => resolve(st);
  });
}
const socks = {};
for (const b of bots) if (b.name !== F) socks[b.name] = await join(b, 'plaza');
await sleep(500);
const hearts = { [A]: [B, C2, D, G, H, I], [C2]: [A, B, D, G], [G]: [A, B, C2], [H]: [A, I], [B]: [H] };
// one heart per giver per round: a zone takes one like from a player every 1.5 s
const queue = {};
for (const [to, from] of Object.entries(hearts)) for (const g of from) (queue[g] = queue[g] || []).push(to);
while (Object.values(queue).some(q => q.length)) {
  for (const [g, q] of Object.entries(queue)) {
    const to = q.shift();
    if (to && socks[g] && socks[g].peers[to]) socks[g].ws.send(JSON.stringify({ t: 'like', to: socks[g].peers[to] }));
  }
  await sleep(1700);
}
await sleep(1000);
// to their places: B fishing, H downtown, I park; the rest stay in the plaza
for (const [n, z] of [[B, 'fishing'], [H, 'downtown'], [I, 'park']]) { socks[n].ws.close(); await sleep(100); socks[n] = await join(bots.find(b => b.name === n), z); }
// F is a friend who is not playing right now
await hook('/__seen?name=' + encodeURIComponent(F) + '&ago=7200000');
// Tester comes into the plaza: C and G like Tester's outfit
let liked = false;
const watch = (st, m) => {
  if (liked || m.t !== 'join' || m.p.name !== 'Tester') return;
  liked = true;
  setTimeout(() => socks[C2].ws.send(JSON.stringify({ t: 'like', to: m.p.id })), 4000);
  setTimeout(() => socks[G].ws.send(JSON.stringify({ t: 'like', to: m.p.id })), 9000);
};
for (const n of [C2, G]) socks[n].ws.addEventListener('message', e => watch(socks[n], JSON.parse(e.data)));
say('READY', JSON.stringify((await call(TESTER, '/api/social')).counts));
setInterval(() => {}, 1e6);
