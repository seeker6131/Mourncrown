// 🌙 Offline farming (director 22 Nov: "turn it on and close the game; everyone Lv15+ can, VIP gets the full system and more,
// both still less than playing with the screen on all day — and every kind of item can still drop, just a bit harder").
// The hero keeps hunting on one monster map while the game is closed. When the player comes back (or presses stop) the
// SERVER works out how long it was, how many monsters that is (fewer per minute than real play; VIP more and for longer),
// pays each kill with the normal kill rules (EXP, gold, materials, gear of every rarity — the same rolls, fewer kills), and
// eats the food the trip needs (no food = a slower hunt). Rates are never shown in the game.
import type { GameState } from '../core/state';
import { STAGES } from '../world/stages';
import { applyKill } from './rewards';
import { vipActive } from './premium';
import { supplyPerHour } from './supplies';
import { addItem, sellPrice } from './inventory';
import { clampRes } from './economy';

export const OFF_LV = 15;
/** monsters a minute while away (playing by hand is several times more) */
export const OFF_KPM = { free: 2, vip: 3.5 };
/** the longest one trip counts */
export const OFF_HOURS = { free: 8, vip: 12 };
/** 🪵🪨🍖 what the hero gathers on the way, a minute (grows with the level; VIP x1.75) — far less than gathering by hand */
export const OFF_RES = { wood: 1.2, stone: 1, food: 0.8 };
/** at most this many kills worked out in one go (server time) */
export const OFF_MAX_KILLS = 3000;

type OS = GameState & { off?: { at: number; n: number }; tdUnlockAll?: boolean };
export const offOn = (s: GameState) => !!(s as OS).off;
/** the map an offline trip would use: this one if it is a monster map the hero may enter, else the highest open one */
export function offMapFor(s: GameState, n: number) {
  const ok = (m: number) => m >= 1 && m <= STAGES.length && STAGES[m - 1].req <= s.level;
  if (ok(n)) return n;
  for (let m = STAGES.length; m >= 1; m--) if (ok(m)) return m;
  return 0;
}
/** (server) start: the hero goes hunting on map n while the game is closed */
export function offStart(s: GameState, n: number, now: number): { ok: true; n: number; hours: number } | { refused: string } {
  if (s.level < OFF_LV) return { refused: 'level' };
  if (offOn(s)) return { refused: 'on' };
  const m = offMapFor(s, Math.floor(Number(n) || 0)); if (!m) return { refused: 'map' };
  (s as OS).off = { at: now, n: m };
  return { ok: true, n: m, hours: vipActive(s, now) ? OFF_HOURS.vip : OFF_HOURS.free };
}
export interface OffResult { mins: number; kills: number; n: number; vip: boolean; exp: number; gold: number; levels: number; wood: number; stone: number; meat: number; food: number; hungry: boolean; items: { id: string; qty: number; rar: number }[]; sold: number; soldGold: number }
/** (server) back: pay the trip and stop (null = no trip running) */
export function offSettle(s: GameState, now: number, rnd: () => number = Math.random): OffResult | null {
  const o = (s as OS).off; if (!o) return null;
  delete (s as OS).off;
  const vip = vipActive(s, now), st = STAGES[o.n - 1];
  const mins = Math.max(0, Math.min(now - o.at, (vip ? OFF_HOURS.vip : OFF_HOURS.free) * 3600000)) / 60000;
  const res: OffResult = { mins: Math.floor(mins), kills: 0, n: o.n, vip, exp: 0, gold: 0, levels: 0, wood: 0, stone: 0, meat: 0, food: 0, hungry: false, items: [], sold: 0, soldGold: 0 };
  if (!st || mins < 1) return res;
  // the trip's food (the same rule as hunting on that map); not enough = only part of the trip was hunted
  const need = supplyPerHour(s, o.n, now) * mins / 60, eat = Math.min(s.res.food, Math.ceil(need));
  s.res.food -= eat; res.food = eat; const part = need > 0 ? Math.max(0.25, eat / need) : 1; res.hungry = part < 1;
  const kills = Math.min(OFF_MAX_KILLS, Math.floor(mins * (vip ? OFF_KPM.vip : OFF_KPM.free) * part));
  const got: { id: string; qty: number; gear?: { rar?: number; aff?: { k: string; v: number }[]; set?: string } }[] = [];
  const give = (id: string, qty: number, gear?: { rar?: number; aff?: { k: string; v: number }[]; set?: string }) => { got.push({ id, qty, gear }); return true; };
  for (let i = 0; i < kills; i++) {
    const mon = st.land.mobs[Math.floor(rnd() * st.land.mobs.length)];
    const r = applyKill(s, o.n, mon, false, false, rnd, false, give);
    res.exp += r.exp; res.gold += r.gold; res.levels += r.levels;
  }
  res.kills = kills;
  { // 🪵🪨🍖 gathered on the way (the warehouse's room still limits it)
    const k = mins * (1 + s.level / 50) * (vip ? 1.75 : 1), w0 = s.res.wood, s0 = s.res.stone, f0 = s.res.food;
    s.res.wood += Math.floor(OFF_RES.wood * k); s.res.stone += Math.floor(OFF_RES.stone * k); s.res.food += Math.floor(OFF_RES.food * k); clampRes(s);
    res.wood = s.res.wood - w0; res.stone = s.res.stone - s0; res.meat = s.res.food - f0;
  }
  // into the bag; what does not fit is sold to the shop (the gold is in the result)
  const sum = new Map<string, { id: string; qty: number; rar: number }>();
  for (const g of got) {
    if (addItem(s, g.id, g.qty, 0, g.gear)) { const k = g.id + ':' + (g.gear?.rar ?? ''); const e = sum.get(k) ?? { id: g.id, qty: 0, rar: g.gear?.rar ?? -1 }; e.qty += g.qty; sum.set(k, e); }
    else { const v = sellPrice({ uid: 0, id: g.id, qty: 1, upg: 0, ...(g.gear ?? {}) } as never) * g.qty; s.gold += v; res.sold += g.qty; res.soldGold += v; }
  }
  res.items = [...sum.values()].sort((a, b) => b.rar - a.rar || b.qty - a.qty);
  return res;
}
