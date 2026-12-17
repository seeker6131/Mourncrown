// 🎟 Season pass (director 22 Nov: "ซีซั่นพาส ขอเป็นเงินจริง"). One season at a time (the admin sets its dates in the back
// office → D1 kv 'pass_season'). Playing earns pass points (counted on the server only): monsters, roaming bosses, the daily
// dungeon, the daily login, the village raid — with a daily cap so nobody needs to play all day. Every 100 points = 1 level,
// 50 levels. Two rows of rewards: the free row for everyone, the premium row for those who bought the season's pass with
// REAL MONEY (the QR slip top-up, like diamonds). Rewards are looks, comfort items, gold and a few diamonds back — no power,
// nothing random (no odds anywhere). Unclaimed rewards can be claimed until the season ends.
import type { GameState } from '../core/state';
import { addItem } from './inventory';
import { grantDiamonds } from './premium';

/** players can use it (director 22 Nov, later the same day: "open it" — the season's dates are set in the back office 👑) */
export const PASS_FLAGS = { open: true };
export const PASS_THB = 199;
export const PASS_LEVELS = 50;
export const PASS_PER_LV = 88;   // (director 23 Nov: done in 20 days at the day cap — 50 × 88 = 4,400 = 20 × 220; seasons 28 days)
/** points a day at most (all sources together) */
export const PASS_DAY_CAP = 220;
export const PASS_POINTS = { kill: 1, wb: 10, dungeon: 25, login: 30, raid: 25 } as const;
export type PassSource = keyof typeof PASS_POINTS;

export interface PassSeason { id: string; name: string; from: number; to: number }
/** the season now (the server sets it from the back office before running an action) */
export let PASS_SEASON: PassSeason | null = null;
export function setPassSeason(z: PassSeason | null) { PASS_SEASON = z; }
export const passOn = (z: PassSeason | null | undefined, now: number) => !!z && !!z.id && now >= z.from && now < z.to;

export interface PassReward { text: string; gold?: number; items?: { id: string; qty: number }[]; dia?: number; wing?: string; pet?: string; plate?: string; title?: string; big?: boolean }
/** the season's look rewards (season 1 "the hourglass of time": art in art-source/pixellab/season1, wings, plates) */
export const PASS_TITLES: Record<string, string> = { s1free: 'นักเดินทางแห่งกาลเวลา', s1prem: 'ผู้ครองกาลเวลา' };
function freeRow(): PassReward[] {
  return Array.from({ length: PASS_LEVELS }, (_, i) => {
    const lv = i + 1;
    if (lv === 50) return { text: 'ฉายา「นักเดินทางแห่งกาลเวลา」', title: 's1free', big: true };
    if (lv % 10 === 0) return { text: `💰 ${(lv * 300).toLocaleString()} + ยาฟื้นพลังใหญ่ x5`, gold: lv * 300, items: [{ id: 'hp_potion_l', qty: 5 }], big: true };
    if (lv % 5 === 0) return { text: 'ผลึกมานา x3', items: [{ id: 'mana_shard', qty: 3 }] };
    const k = lv % 4;
    return k === 1 ? { text: `💰 ${(300 + lv * 40).toLocaleString()}`, gold: 300 + lv * 40 } : k === 2 ? { text: 'ยาฟื้นพลัง x5', items: [{ id: 'hp_potion', qty: 5 }] }
      : k === 3 ? { text: 'ยามานา x5', items: [{ id: 'mp_potion', qty: 5 }] } : { text: 'ม้วนกลับหมู่บ้าน x2', items: [{ id: 'scroll_return', qty: 2 }] };
  });
}
function premRow(): PassReward[] {
  return Array.from({ length: PASS_LEVELS }, (_, i) => {
    const lv = i + 1;
    if (lv === 1) return { text: '🏷 ป้ายชื่อซีซั่น「นาฬิกาทราย」', plate: 's1', big: true };
    if (lv === 20) return { text: '🦊 สัตว์เลี้ยง จิ้งจอกวิญญาณ', pet: 'fox', big: true };
    if (lv === 35) return { text: 'ฉายา「ผู้ครองกาลเวลา」', title: 's1prem', big: true };
    if (lv === 50) return { text: '🪽 ปีกนาฬิกาทราย (Limited ซีซั่น 1)', wing: 'x_time', big: true };
    if (lv === 10 || lv === 25 || lv === 40) return { text: '💎 50', dia: 50, big: true };
    const k = lv % 4;
    return k === 1 ? { text: `💰 ${(600 + lv * 60).toLocaleString()}`, gold: 600 + lv * 60 } : k === 2 ? { text: 'ยาฟื้นพลังใหญ่ x3', items: [{ id: 'hp_potion_l', qty: 3 }] }
      : k === 3 ? { text: 'ยาปัญญา (EXP +10%) x1', items: [{ id: 'tonic_exp', qty: 1 }] } : { text: 'ยามานา x8', items: [{ id: 'mp_potion', qty: 8 }] };
  });
}
export const PASS_FREE = freeRow(), PASS_PREM = premRow();

type PS = { id: string; pts: number; day: string; dayPts: number; prem?: boolean; f: number[]; p: number[] };
type SP = GameState & { pass?: PS; wings?: string[]; pets?: string[]; plates?: string[]; plateOn?: string; titles?: string[] };
const dayOf = (now: number) => new Date(now + 7 * 3600000).toISOString().slice(0, 10);   // (a Bangkok day)
/** this hero's pass for the season (a new season starts it over) */
export function passOf(s: GameState, z: PassSeason): PS {
  const p = s as SP;
  if (!p.pass || p.pass.id !== z.id) p.pass = { id: z.id, pts: 0, day: '', dayPts: 0, f: [], p: [] };
  return p.pass;
}
export const passLevel = (pts: number) => Math.min(PASS_LEVELS, Math.floor(pts / PASS_PER_LV));
/** (server) points for something done; returns what was added (0 when no season / the day's cap is reached) */
export function passAdd(s: GameState, z: PassSeason | null | undefined, src: PassSource, now: number) {
  if (!PASS_FLAGS.open || !z || !passOn(z, now)) return 0;
  const p = passOf(s, z), d = dayOf(now); if (p.day !== d) { p.day = d; p.dayPts = 0; }
  const n = Math.max(0, Math.min(PASS_POINTS[src], PASS_DAY_CAP - p.dayPts)); p.dayPts += n; p.pts += n;
  return n;
}
/** (server) the premium row for this season, bought with real money */
export function passBuy(s: GameState, z: PassSeason) { const p = passOf(s, z); if (p.prem) return false; p.prem = true; return true; }
/** (server) claim one reward of a level reached */
export function passClaim(s: GameState, z: PassSeason | null | undefined, lv: number, row: 'f' | 'p', now: number): { ok: true; got: string } | { refused: string } {
  if (!PASS_FLAGS.open) return { refused: 'closed' };
  if (!z || !passOn(z, now)) return { refused: 'season' };
  const p = passOf(s, z), L = Math.floor(lv);
  if (L < 1 || L > PASS_LEVELS) return { refused: 'level' };
  if (passLevel(p.pts) < L) return { refused: 'locked' };
  if (row === 'p' && !p.prem) return { refused: 'premium' };
  const got = row === 'p' ? p.p : p.f; if (got.includes(L)) return { refused: 'claimed' };
  const r = (row === 'p' ? PASS_PREM : PASS_FREE)[L - 1], sp = s as SP;
  for (const it of r.items ?? []) if (!addItem(s, it.id, it.qty)) return { refused: 'bag' };
  if (r.gold) s.gold += r.gold;
  if (r.dia) grantDiamonds(s, r.dia);
  if (r.wing && !(sp.wings ??= []).includes(r.wing)) sp.wings.push(r.wing);
  if (r.pet && !(sp.pets ??= []).includes(r.pet)) sp.pets.push(r.pet);
  if (r.plate) { if (!(sp.plates ??= []).includes(r.plate)) sp.plates.push(r.plate); sp.plateOn = r.plate; }
  if (r.title && !(sp.titles ??= []).includes(r.title)) sp.titles.push(r.title);
  got.push(L);
  return { ok: true, got: r.text };
}
/** (server) wear / take off the season plate */
/** 🏷 the plate a hero shows round their name (0 = none): a world boss grand title worn brings its own grand plate
 *  (director 10 Dec), else the season plate when worn. 5 = season · 6 / 7 / 8 = world boss ranks 1 / 2 / 3 */
export const TITLE_PLATE: Record<string, number> = { wb2_1: 6, wb2_2: 7, wb2_3: 8 };
export const PLATE_MAX = 8;
export function plateLook(s: GameState) { const sp = s as SP & { title?: string }; return (sp.title && TITLE_PLATE[sp.title] && (sp.titles ?? []).includes(sp.title) ? TITLE_PLATE[sp.title] : 0) || (sp.plateOn === 's1' ? 5 : 0); }
export function passPlate(s: GameState, on: boolean) { const sp = s as SP; if (on && !(sp.plates ?? []).includes('s1')) return { refused: 'none' }; if (on) sp.plateOn = 's1'; else delete sp.plateOn; return { ok: true }; }
