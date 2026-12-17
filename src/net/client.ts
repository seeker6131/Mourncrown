// The ONLY way the game client changes valuable state: act('action', args).
// Offline: the server rules (src/server/handlers.ts) run here on this device.
// Online (net/play.ts): the same rules run on the game server with its own dice — the device runs them too only to
// show the result at once, and the server's answer replaces the valuable fields. Actions with dice are decided ONLY by
// the server: call actServer() for those (a kill's loot, gathering, upgrades, crafting, picking up loot).
import { TEST_HOOKS } from '../core/testHooks';
import { handlers, type Handlers } from '../server/handlers';
import { S, bus, EV } from '../core/events';
import { tr } from '../core/i18n';
import { play } from './play';
import { trial } from '../core/trial';
import { isAdmin } from './cloud';

export const refused = (r: unknown): r is { refused: string } => !!r && typeof r === 'object' && 'refused' in (r as object) && !!(r as { refused?: string }).refused;
const local = (name: string, args: unknown) => (handlers as unknown as Record<string, (s: unknown, a: unknown, c: unknown) => unknown>)[name](S(), args, { now: Date.now(), rnd: Math.random, admin: TEST_HOOKS || isAdmin() })   // (the server checks the admin for real; this only lets the device show the same result);
/** actions the server alone decides when online (they roll dice or hand out loot) */
export const SERVER_ONLY = new Set(['ptPack', 'sgRoll', 'sgSpark', 'resetPoints', 'offStart', 'offStop', 'offCancel', 'kill', 'gather', 'upgradeItem', 'craft', 'pickup', 'dungeonClear', 'marketCancel', 'marketBuy', 'marketBrowse', 'marketHistory', 'marketMine', 'wheelSpin', 'openPick', 'dwheelSpin', 'starTrade', 'guildCreate', 'guildBrowse', 'guildJoinReal', 'guildLeave', 'cbtClaim', 'dungeonTicket', 'charCreate', 'charSwitch', 'charSlotBuy', 'charGive']);
export const isOnline = () => play.online;
/** an answer that means "not done" */
const failed = (r: unknown) => r === false || r === null || refused(r);
/** actions often refused in normal play (no toast — the resync alone fixes the screen) */
const QUIET = new Set(['spawn', 'hit', 'kill', 'gather', 'pickup', 'move', 'pot', 'potion']);

// 📦 (28 Nov — the server quota: the spawn / bot-kill notes were most of the messages) spawns and bot kills wait here and go as one
//  message about once a second; any other action sends them first, so the server always knows a monster before its kill
type SpawnNote = { key: string; boss: boolean; animal?: boolean; sid: number; then?: (r: { sid: number; elite: boolean }) => void };
const spawnQ: SpawnNote[] = [], goneQ: number[] = []; let spawnT: ReturnType<typeof setTimeout> | null = null;
export function flushSpawns() {
  if (spawnT) { clearTimeout(spawnT); spawnT = null; }
  if (!spawnQ.length && !goneQ.length) return;
  if (!play.online) return;   // (🗼 30 Nov: kept, not dropped — they go when the connection is back: net:ready below)
  const list = spawnQ.splice(0), gone = goneQ.splice(0);
  play.send('spawns', { list: list.map(({ then: _t, ...x }) => x), gone }).then(o => {
    const ans = (o.r as { list?: { sid: number; elite: boolean }[] } | null)?.list ?? [];
    list.forEach((x, i) => { const a = ans[i]; if (a && x.then) x.then(a); });
  });
}
const later = () => { if (!spawnT) spawnT = setTimeout(flushSpawns, 900); };
/** a monster spawned on this device: named here at once, told to the server with the next batch (online) */
export function spawnNote(args: { key: string; boss: boolean; animal?: boolean }, then?: (r: { sid: number; elite: boolean }) => void): { sid: number; elite: boolean } {
  const r = local('spawn', args) as { sid: number; elite: boolean };
  // (🗼 llSJllSJ 30 Nov: "the tower is still bugged") a monster that appeared while the phone's connection was down was never
  //  told — the server then refused its kill, and the floor / dungeon came up short. It waits here (the newest 200) instead.
  if (trial.on) return r;   // (🧪 the trial's monsters are the copy's alone)
  spawnQ.push({ ...args, sid: r.sid, then }); if (spawnQ.length > 200) spawnQ.splice(0, spawnQ.length - 200);
  if (play.online) { if (spawnQ.length >= 60) flushSpawns(); else later(); }
  return r;
}
/** a bot took this monster (the test crowd): its spawn is gone — told with the next batch */
bus.on('net:ready', () => { if (spawnQ.length || goneQ.length) flushSpawns(); });   // (the spawns kept while offline)
export function botKillNote(sid: number) { local('botKill', { sid }); if (play.online && !trial.on) { goneQ.push(sid); if (goneQ.length >= 100) flushSpawns(); else later(); } }

export function act<K extends keyof Handlers>(name: K, args: Parameters<Handlers[K]>[1], then?: (r: ReturnType<Handlers[K]>) => void): ReturnType<Handlers[K]> {
  const r = local(name, args) as ReturnType<Handlers[K]>;
  if (play.online && !trial.on) {   // (🧪 a skin trial: the copy only)
    flushSpawns();   // (the monsters spawned so far reach the server before this action)   // the server runs it too (its dice, its clock); its answer corrects this device
    const sent = name === 'spawn' && r && typeof r === 'object' && 'sid' in (r as object) ? { ...(args as object), sid: (r as { sid: number }).sid } : args;   // same monster number on both sides
    play.send(name, sent).then(o => {
      if (failed(o.r) && !failed(r) && !(refused(o.r) && ['offline', 'timeout'].includes(o.r.refused))) {   // worked here, not on the server: show the truth now
        play.resync(); if (QUIET.has(name)) { /* (happens in normal play) */ } else bus.emit(EV.TOAST, tr('⚠ เซิร์ฟเวอร์ไม่รับ — ปรับข้อมูลให้ตรงกับเซิร์ฟแล้ว'), '#ff8a8a');
      }
      then?.(o.r as ReturnType<Handlers[K]>);
    });
  }
  return r;
}
/** an action decided by the server (online) — offline it runs here */
export async function actServer<K extends keyof Handlers>(name: K, args: Parameters<Handlers[K]>[1]): Promise<ReturnType<Handlers[K]>> {
  if (!play.online || trial.on) return local(name, args) as ReturnType<Handlers[K]>;
  flushSpawns();
  return (await play.send(name, args)).r as ReturnType<Handlers[K]>;
}

/** 🛜 (director 10 Dec) a run's result (dungeon / tower / sky): an online account whose net is down waits for the server
 *  ('offline' → the game asks again) — never the local rule, which knows nothing of the run and refused it ('map') */
export async function claimServer<K extends keyof Handlers>(name: K, args: Parameters<Handlers[K]>[1]): Promise<ReturnType<Handlers[K]>> {
  if (!play.online && play.linked && !trial.on) return { refused: 'offline' } as ReturnType<Handlers[K]>;
  return actServer(name, args);
}
/** an action only the server object knows (not a shared rule): the answer, or refused 'offline' */
export async function callServer(name: string, args: unknown): Promise<unknown> {
  if (!play.online) return { refused: 'offline' };
  if (trial.on) return { refused: 'trial' };
  flushSpawns();
  return (await play.send(name, args)).r;
}
