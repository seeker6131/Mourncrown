// A player's old connection must never show up as a second copy of them. On a phone the connection can die
// without a goodbye (app in the background, signal lost): when the game comes back it opens a new one, and the
// zone still holds the old one. The zone must drop the old one at once, for everyone, and never list it.
// node --no-warnings tools/ghosttest.mjs http://127.0.0.1:8799 <bots.json>
// (the local server with WS_MODULE and BOTS set: tools/localserver.mjs)
import { readFileSync } from 'node:fs';
const base = process.argv[2], bots = JSON.parse(readFileSync(process.argv[3], 'utf8'));
const { WebSocket } = await import(process.env.WS_MODULE);
const TESTER = 'c'.repeat(64);
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await sleep(25); } return f(); };

function client(token, zone, x) {
  const ws = new WebSocket(base.replace('http', 'ws') + '/api/ws?zone=' + zone + '&token=' + token);
  const c = { ws, msgs: [], peers: new Map(), you: '', closed: 0 };
  ws.on('open', () => ws.send(JSON.stringify({ t: 'hi', x, y: 262, dir: 'south', look: { sex: 'male', outfit: {} } })));
  ws.on('message', d => {
    const m = JSON.parse(d.toString());
    c.msgs.push(m);
    if (m.t === 'welcome') { c.you = m.you; c.peers.clear(); c.pose = {}; for (const p of m.peers) { c.peers.set(p.id, p.name); c.pose[p.name] = p.pose; } }
    if (m.t === 'join') { c.peers.set(m.p.id, m.p.name); (c.pose || (c.pose = {}))[m.p.name] = m.p.pose; }
    if (m.t === 'leave') c.peers.delete(m.id);
  });
  ws.on('close', code => { c.closed = code || 1; });
  ws.on('error', () => {});
  return c;
}
const copies = (c, name) => [...c.peers.values()].filter(n => n === name).length;

const obs = client(bots[0].token, 'downtown', 400);
await until(() => obs.you);
const a = client(TESTER, 'downtown', 500);
await until(() => a.you && copies(obs, 'Tester') === 1);
ok(copies(obs, 'Tester') === 1, 'Tester comes in: the others see one Tester');

// the phone goes quiet: its connection stays open but nothing is read or answered any more
a.ws._socket.pause();
const b = client(TESTER, 'downtown', 300);
await until(() => b.you);
ok(b.you && b.you !== a.you, 'the game comes back with a new connection');
ok(copies(b, 'Tester') === 0, 'coming back: my old connection is not in my own list (no second me)');
await until(() => obs.msgs.some(m => m.t === 'leave' && m.id === a.you), 1500);
ok(obs.msgs.some(m => m.t === 'leave' && m.id === a.you), 'the others are told the old connection left, at once');
await until(() => copies(obs, 'Tester') === 1);
ok(copies(obs, 'Tester') === 1, 'the others see one Tester, not two');

// the old connection says something on its way out: nobody hears it, it cannot act here any more
a.ws.send(JSON.stringify({ t: 'say', text: 'ghost' }));
a.ws.send(JSON.stringify({ t: 'brawl', to: obs.you, win: true }));
await sleep(600);
ok(!obs.msgs.some(m => m.t === 'say' && m.id === a.you), 'the old connection can no longer talk here');
ok(!obs.msgs.some(m => m.t === 'brawl' && m.id === a.you), 'the old connection can no longer start a fight here');

// someone who arrives now sees one Tester
const late = client(bots[1].token, 'downtown', 200);
await until(() => late.you);
ok(copies(late, 'Tester') === 1, 'someone arriving later sees one Tester');

// the quiet phone wakes up: it reads the goodbye and its connection ends (no second leave for anyone)
a.ws._socket.resume();
await until(() => a.closed, 3000);
ok(a.closed === 4000, 'the old connection was closed as replaced (' + a.closed + ')');
await sleep(300);
ok(obs.msgs.filter(m => m.t === 'leave' && m.id === a.you).length === 1, 'one leave for the old connection, not two');
ok(copies(obs, 'Tester') === 1 && copies(late, 'Tester') === 1, 'still one Tester for everyone');

// two quick comebacks in a row (a flaky signal): still one Tester, and the newest is the one that stays
const c2 = client(TESTER, 'downtown', 320);
const c3 = client(TESTER, 'downtown', 340);
await until(() => c2.closed && c3.you, 3000);
await sleep(300);
ok(c3.you && copies(c3, 'Tester') === 0, 'quick comebacks: the newest connection sees no other me');
ok(copies(obs, 'Tester') === 1 && copies(late, 'Tester') === 1, 'quick comebacks: the others still see one Tester');
ok(b.closed === 4000, 'the connection before was replaced');

// leaving normally: gone for everyone
c3.ws.close();
await until(() => copies(obs, 'Tester') === 0);
ok(copies(obs, 'Tester') === 0 && copies(late, 'Tester') === 0, 'Tester leaves: nobody sees a Tester');

// a pose that lasts (on a sun lounger, on a bench, on the waves) is seen by someone who comes in later; walking ends it
const lier = client(TESTER, 'downtown', 360);
await until(() => lier.you);
lier.ws.send(JSON.stringify({ t: 'emo', k: 'lie' }));
await sleep(300);
const late2 = client(bots[2] ? bots[2].token : bots[1].token, 'downtown', 380);
await until(() => late2.you && late2.pose && 'Tester' in late2.pose);
ok(late2.pose && late2.pose.Tester === 'lie', 'someone coming in sees the one on the lounger lying, not standing (' + (late2.pose && late2.pose.Tester) + ')');
lier.ws.send(JSON.stringify({ t: 'mv', x: 400, y: 262, dir: 'east', w: true }));
await sleep(300);
const late3 = client(bots[0].token, 'downtown', 420);
await until(() => late3.you && late3.pose && 'Tester' in late3.pose);
ok(late3.pose && late3.pose.Tester === '', 'after walking off: standing for whoever comes next');
lier.ws.send(JSON.stringify({ t: 'emo', k: 'sit' }));
lier.ws.send(JSON.stringify({ t: 'emo', k: 'up' }));
await sleep(300);
const late4 = client(bots[1].token, 'downtown', 440);
await until(() => late4.you && late4.pose && 'Tester' in late4.pose);
ok(late4.pose && late4.pose.Tester === '', 'up again: standing for whoever comes next');

for (const c of [obs, late, a, b, c2, c3, lier, late2, late3, late4]) try { c.ws.terminate(); } catch (e) {}
console.log(fails ? 'GHOSTTEST FAIL ' + fails : 'GHOSTTEST PASS');
process.exit(fails ? 1 : 0);
