// 📶 Keeping the links alive (director 1 Dec: "the network / server stability — keep at it until it is good").
// Cloudflare showed the server itself healthy (6 crashes in 18 million requests a day); what players feel is the link: a phone
// that switches Wi-Fi ⇄ 4G or sleeps leaves a socket that looks open but carries nothing, and every action then waits for its
// time-out. So each socket sends "ping" every 15 s — Cloudflare answers "pong" itself without waking the server (server/worker.ts
// autoPong) — and a socket that has heard nothing for 40 s is dropped and remade at once. The numbers go to the back office
// (a 'net' report every 10 minutes when something happened) so we can see it getting better.
import { netReport } from './probe';

export const PING_MS = 15000, DEAD_MS = 40000;
/** reconnect waits: 0.5 s, 1 s, 2 s, 4 s, then 5 s at most — with a little spread so a deploy does not bring everyone at once */
export const nextWait = (w: number) => Math.min(5000, Math.max(500, w * 2));
export const spread = (w: number) => Math.round(w * (0.75 + Math.random() * 0.5));

const stat = { drops: 0, dead: 0, back: [] as number[], up: [] as number[], since: Date.now() };
/** a socket closed without us asking (kind: 'play' | 'room') — `upMs`: how long it had been open */
export function noteDrop(upMs: number) { stat.drops++; if (upMs > 0) stat.up.push(Math.round(upMs / 1000)); }
/** a socket came back `ms` after it dropped */
export function noteBack(ms: number) { if (ms > 0 && ms < 600000) stat.back.push(ms); }
setInterval(() => {
  if (!stat.drops && !stat.dead) { stat.since = Date.now(); return; }
  const med = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  netReport(JSON.stringify({ mins: Math.round((Date.now() - stat.since) / 60000), drops: stat.drops, dead: stat.dead, backMs: med(stat.back), backMax: Math.max(0, ...stat.back), upSec: med(stat.up), online: typeof navigator !== 'undefined' ? navigator.onLine : true }));
  stat.drops = 0; stat.dead = 0; stat.back = []; stat.up = []; stat.since = Date.now();
}, 10 * 60000);

/** ping this socket every 15 s; nothing heard for 40 s → `onDead` (the caller drops it and opens a new one at once) */
export function watchSocket(ws: WebSocket, onDead: () => void) {
  let last = Date.now();
  const mark = () => { last = Date.now(); };
  ws.addEventListener('message', mark); ws.addEventListener('open', mark);
  const iv = setInterval(() => {
    if (ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) { clearInterval(iv); return; }
    if (ws.readyState !== WebSocket.OPEN) return;
    if (Date.now() - last > DEAD_MS) { clearInterval(iv); stat.dead++; try { ws.close(4100, 'dead'); } catch { /* gone */ } onDead(); return; }
    try { ws.send('ping'); } catch { /* closing */ }
  }, PING_MS);
  ws.addEventListener('close', () => clearInterval(iv));
}

/** the phone is back on the network / the game is back on screen: the callers reconnect at once instead of waiting */
export function onNetBack(f: () => void) {
  if (typeof window === 'undefined') return () => undefined;
  const vis = () => { if (document.visibilityState === 'visible') f(); };
  window.addEventListener('online', f); document.addEventListener('visibilitychange', vis);
  return () => { window.removeEventListener('online', f); document.removeEventListener('visibilitychange', vis); };
}
