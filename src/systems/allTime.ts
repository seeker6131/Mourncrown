// 🏛 The all-time boards "ทำเนียบตลอดกาล" (director 4 Dec): never reset, worked out on the server from the saves at most a
// minute old (a save reaches the database within 30 s). Top 20 for the players; how much each one grew in 24 hours, with a red
// 🔺 when it jumped far past normal play — so the players themselves spot who got too strong / too rich too fast and press
// 🚩 (the report goes to the back office only; nothing happens to anyone by itself). Diamonds are never shown (director).
// The 🔺 limits below are for the admin, never told to players.
import type { GameState } from '../core/state';
import { derive } from './stats';
import { divinePower } from './divine';

export type AtBoard = 'gold' | 'lv' | 'pw' | 'dp' | 'tw';
/** per: 'acc' = the account (gold and the tower are shared by its characters) · 'char' = each character on its own */
export const AT_BOARDS: { k: AtBoard; name: string; unit: string; per: 'acc' | 'char' }[] = [
  { k: 'gold', name: '💰 มหาเศรษฐี', unit: 'ทอง', per: 'acc' },
  { k: 'lv', name: '⭐ เลเวล', unit: 'เลเวล', per: 'char' },
  { k: 'pw', name: '⚔ พลังต่อสู้', unit: 'พลัง', per: 'char' },
  { k: 'dp', name: '🌑 พลังเทพ', unit: 'พลังเทพ', per: 'char' },
  { k: 'tw', name: '🗼 หอคอยสูงสุด', unit: 'ชั้น', per: 'acc' },
];
export const AT_SHOW = 20;          // (director: the top 20 is enough)
export const AT_KEEP = 200;         // kept in each hourly snapshot (to know the growth of everyone who can reach the top 20)
export const AT_ADMIN = 100;        // the back office sees this many

/** one line on a board: key = account id (acc boards) or id#slot (characters) */
export interface AtEntry { key: string; id: string; name: string; cls: string; lv: number; v: number; t: number }
export type AtLists = Record<AtBoard, AtEntry[]>;
export type AtSnap = Partial<Record<AtBoard, Record<string, number>>>;

type Bag = Record<string, unknown>;
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

/** the numbers of one save: one account line + one line per character */
export function atOfSave(id: string, accName: string | null, s: GameState): { acc: { gold: number; tw: number; name: string; cls: string; lv: number }; chars: { slot: number; name: string; cls: string; lv: number; exp: number; pw: number; dp: number }[] } {
  const p = s as GameState & { alts?: Record<string, Bag>; slot?: number; twTop?: number; tw?: { best?: number } };
  const chars: { slot: number; name: string; cls: string; lv: number; exp: number; pw: number; dp: number }[] = [];
  const one = (slot: number, c: GameState) => {
    let pw = 0, dp = 0;
    try { pw = Math.round(num(derive(c).power)); } catch { /* a broken character: no power */ }
    try { dp = Math.round(num(divinePower(c))); } catch { /* no divine power */ }
    chars.push({ slot, name: String(c.name || accName || '?'), cls: String(c.cls ?? 'novice'), lv: num(c.level) || 1, exp: num(c.exp), pw, dp });
  };
  one(p.slot ?? 1, s);
  for (const [k, alt] of Object.entries(p.alts ?? {})) one(Number(k), { ...(s as unknown as Bag), ...alt } as unknown as GameState);
  return { acc: { gold: Math.floor(num(s.gold)), tw: Math.max(num(p.twTop), num(p.tw?.best)), name: String(accName || s.name || '?'), cls: String(s.cls ?? 'novice'), lv: num(s.level) || 1 }, chars };
}

/** every board, best first (ties: more EXP for levels, then the key — always the same order) */
export function atBuild(saves: { id: string; name: string | null; s: GameState }[]): AtLists {
  const L: AtLists = { gold: [], lv: [], pw: [], dp: [], tw: [] };
  for (const r of saves) {
    const o = atOfSave(r.id, r.name, r.s);
    if (o.acc.gold > 0) L.gold.push({ key: r.id, id: r.id, name: o.acc.name, cls: o.acc.cls, lv: o.acc.lv, v: o.acc.gold, t: 0 });
    if (o.acc.tw > 0) L.tw.push({ key: r.id, id: r.id, name: o.acc.name, cls: o.acc.cls, lv: o.acc.lv, v: o.acc.tw, t: 0 });
    for (const c of o.chars) {
      const key = `${r.id}#${c.slot}`, base = { key, id: r.id, name: c.name, cls: c.cls, lv: c.lv };
      L.lv.push({ ...base, v: c.lv, t: c.exp });
      if (c.pw > 0) L.pw.push({ ...base, v: c.pw, t: 0 });
      if (c.dp > 0) L.dp.push({ ...base, v: c.dp, t: 0 });
    }
  }
  for (const k of Object.keys(L) as AtBoard[]) L[k].sort((a, b) => b.v - a.v || b.t - a.t || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return L;
}

/** what the hourly snapshot keeps: the top AT_KEEP numbers of each board */
export function atSnap(L: AtLists): AtSnap {
  const o: AtSnap = {};
  for (const b of AT_BOARDS) { const m: Record<string, number> = {}; for (const e of L[b.k].slice(0, AT_KEEP)) m[e.key] = e.v; o[b.k] = m; }
  return o;
}

/** 🔺 grew far past normal play in 24 hours (admin numbers — never shown to players).
 *  prev undefined = was not in yesterday's top 200 at all: only suspicious when it is now high on the board. */
export function atHot(k: AtBoard, v: number, prev: number | undefined, rank: number): boolean {
  if (prev === undefined) return rank <= AT_SHOW && (k === 'gold' ? v >= 1_000_000 : k === 'pw' || k === 'dp');
  const up = v - prev;
  switch (k) {
    case 'gold': return up >= 1_000_000 && v >= prev * 3;
    case 'lv': return up >= 15;
    case 'pw': return up > 0 && v >= prev * 1.6;
    case 'dp': return up >= 60;
    case 'tw': return up >= 40;
  }
}

export interface AtRow { name: string; cls: string; lv: number; v: number; up?: number; hot?: 1; key: string }
/** the rows for a board: growth against the snapshot of 24 hours ago (none when there is no snapshot yet) */
export function atRows(L: AtLists, k: AtBoard, old: AtSnap | null, n: number): AtRow[] {
  return L[k].slice(0, n).map((e, i) => {
    const prev = old ? old[k]?.[e.key] : undefined;
    const row: AtRow = { name: e.name, cls: e.cls, lv: e.lv, v: e.v, key: e.key };
    if (old) { if (prev !== undefined && e.v !== prev) row.up = e.v - prev; if (atHot(k, e.v, prev, i + 1)) row.hot = 1; }
    return row;
  });
}

/** my place on a board: the account (acc boards) or my best character (character boards); 0 = not on it */
export function atMine(L: AtLists, k: AtBoard, id: string): { rank: number; v: number } {
  const i = L[k].findIndex(e => e.id === id);
  return i < 0 ? { rank: 0, v: 0 } : { rank: i + 1, v: L[k][i].v };
}
