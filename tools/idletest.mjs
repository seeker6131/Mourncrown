// Connections that went quiet leave the zone. A phone that loses its network never says goodbye, and Cloudflare
// may notice only minutes later: until then everyone else would see that player frozen where they stood (and
// counted on the map). Every game says 'ping' every 20 s (Cloudflare answers 'pong' for the zone); a connection
// that has said nothing for ZONE_IDLE_MS is let go by the zone's alarm. Games from before the keepalive (they
// never sent one) are left alone, as before.
// node --no-warnings tools/idletest.mjs http://127.0.0.1:8799 <bots.json>
// (the local server with WS_MODULE, BOTS, ZONE_IDLE_MS=1500, ZONE_SWEEP_MS=500; with NO_AUTORESPONSE=1 as well
// the zone answers the keepalive itself, as it would if Cloudflare did not)
import { readFileSync } from 'node:fs';
const base = process.argv[2], bots = JSON.parse(readFileSync(process.argv[3], 'utf8'));
const { WebSocket } = await import(process.env.WS_MODULE);
const IDLE = Number(process.env.ZONE_IDLE_MS) || 1500, SWEEP = Number(process.env.ZONE_SWEEP_MS) || 500;
const TESTER = 'c'.repeat(64);
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await sleep(25); } return f(); };
const zone = async z => (await fetch(base + '/__test/zone?zone=' + z)).json();

// a game: says hi, then (ping) its keepalive at once and every IDLE/3 ms, as the real one does every 20 s
function client(token, z, x, ping = true) {
  const ws = new WebSocket(base.replace('http', 'ws') + '/api/ws?zone=' + z + '&token=' + token);
  const c = { ws, msgs: [], peers: new Map(), you: '', closed: 0, pongs: 0, timer: null };
  ws.on('open', () => {
    ws.send(JSON.stringify({ t: 'hi', x, y: 262, dir: 'south', look: { sex: 'male', outfit: {} } }));
    if (ping) { ws.send('ping'); c.timer = setInterval(() => { try { ws.send('ping'); } catch (e) {} }, IDLE / 3); }
  });
  ws.on('message', d => {
    const t = d.toString();
    if (t === 'pong') { c.pongs++; return; }
    const m = JSON.parse(t);
    c.msgs.push(m);
    if (m.t === 'welcome') { c.you = m.you; c.peers.clear(); for (const p of m.peers) c.peers.set(p.id, p.name); }
    if (m.t === 'join') c.peers.set(m.p.id, m.p.name);
    if (m.t === 'leave') c.peers.delete(m.id);
  });
  ws.on('close', code => { c.closed = code || 1; clearInterval(c.timer); });
  ws.on('error', () => {});
  c.quiet = () => clearInterval(c.timer);
  return c;
}
const left = (c, id) => c.msgs.some(m => m.t === 'leave' && m.id === id);
const copies = (c, name) => [...c.peers.values()].filter(n => n === name).length;

console.log(process.env.NO_AUTORESPONSE ? '(the zone answers the keepalive itself)' : '(Cloudflare answers the keepalive)');
const obs = client(bots[0].token, 'downtown', 400);
const live = client(bots[1].token, 'downtown', 450);
const old = client(bots[2].token, 'downtown', 500, false);       // a game from before the keepalive
const dead = client(TESTER, 'downtown', 550);                      // a phone that will lose its network
const hid = client(bots[3].token, 'downtown', 600);               // a page that will be hidden (the game asleep)
await until(() => obs.you && live.you && old.you && dead.you && hid.you && obs.peers.size === 4);
ok(obs.peers.size === 4, 'five players in the zone');
await until(() => obs.pongs > 0);
ok(obs.pongs > 0, 'the keepalive is answered');
const z0 = await zone('downtown');
ok(z0.alarmAt > Date.now(), 'the zone has its next look at quiet connections set');

dead.quiet(); dead.ws._socket.pause();       // nothing comes from it, nothing reaches it
hid.quiet();                                 // still connected, says nothing
await until(() => left(obs, dead.you) && left(obs, hid.you), IDLE + SWEEP * 3 + 1500);
ok(left(obs, dead.you), 'the phone that lost its network leaves for everyone');
ok(left(obs, hid.you), 'the page that went quiet leaves for everyone');
await until(() => hid.closed);
ok(hid.closed === 4001, 'and is told why (4001), so it comes back by itself when it wakes up (' + hid.closed + ')');
await sleep(IDLE + SWEEP * 2);
ok(!left(obs, live.you) && !left(obs, obs.you), 'players whose games keep saying ping stay');
ok(!left(obs, old.you), 'a game from before the keepalive is left alone, as before');
const z1 = await zone('downtown');
ok(z1.socks.filter(s => !s.gone).length === 3, 'the zone holds three players now (' + z1.socks.filter(s => !s.gone).map(s => s.name).join(', ') + ')');

// someone arriving sees only the players really here
const late = client(bots[4].token, 'downtown', 300);
await until(() => late.you);
ok(late.peers.size === 3 && copies(late, 'Tester') === 0 && copies(late, bots[3].name) === 0, 'someone arriving sees the three players here, no frozen ones');

// the hidden page wakes up and comes back: one copy of it
const back = client(bots[3].token, 'downtown', 600);
await until(() => back.you && copies(obs, bots[3].name) === 1);
ok(copies(obs, bots[3].name) === 1, 'back again: the others see one of it');

// everyone goes: the zone stops looking (no alarm left set on an empty zone)
for (const c of [obs, live, old, late, back]) c.ws.close();
dead.ws.terminate();
await sleep(SWEEP * 3 + 300);
const z2 = await zone('downtown');
const n2 = z2.alarms;
await sleep(SWEEP * 3);
const z3 = await zone('downtown');
ok(z3.alarmAt === null && z3.alarms === n2, 'an empty zone has no alarm left running (' + z3.alarmAt + ', ' + n2 + ' -> ' + z3.alarms + ')');
console.log('IDLETEST', fails ? 'FAIL ' + fails : 'PASS');
process.exit(fails ? 1 : 0);
