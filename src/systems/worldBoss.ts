// 🌋 The world boss event (director 26 Nov): ONE giant boss for the whole server, 2,000,000,000 HP, open all the time for
// 5 days (no set hours — whoever is free goes), on its own map reached by a big portal south of the village. Every hit of
// every hero counts toward their total damage; the board shows the ranking and what each rank gets. It ends when the boss
// falls (or the time runs out): the rewards go out by mail at once. As big games do it, four kinds of rewards:
//  1. by rank of total damage  2. personal damage goals (each paid the moment it is crossed)  3. the last hit  4. the kill
//     (everyone who took part, only if it fell). No diamonds (they only come from real money).
// The room of map WBOSS (server/worker.ts Room) keeps the HP and the totals; the Player DO pays (giveWb).
import type { GameState } from '../core/state';
import type { Gift } from './mail';
import { addMail, addLootMail } from './mail';
import { pickBase, makeGear } from './loot';
import { titlesOf } from '../data/achievements';

export { WBOSS_N as WBOSS, isWbMap as isWBoss } from '../world/stages';
export interface WbEv { id: string; from: number; to: number; hp: number }
export const WB_DAYS = 5, WB_HP = 2_000_000_000;
/** the first event: from 18:00 on the day it goes live, 5 days (the back office can move / stop it: kv 'wboss') */
export const WB_EV_FIRST: WbEv = { id: 'wb1', from: Date.parse('2026-11-26T18:00:00+07:00'), to: Date.parse('2026-12-01T18:00:00+07:00'), hp: WB_HP };
/** (the game) on the world boss's map now: everyone's skills / sounds are shown, the HUD is trimmed, war music plays */
export const wbFlag = { on: false };
export const wbOpen = (e: WbEv | null | undefined, now = Date.now()) => !!e && now >= e.from && now < e.to;
/** the boss (art bs7, 192 px) */
export const WB_BOSS = { key: 'bs7', kind: 'mourncrown', name: 'ราชันย์มงกุฎไว้ทุกข์', size: 192 } as const;
/** damage needed for the rank / kill rewards (no reward for one stray hit) */
export const WB_MIN = 200_000;
/** 💥 the boss hits hard — a share of the hero's max HP (director: potions and mana run out, heroes fall and go farm) */
export const WB_HIT = { hit: 0.10, shot: 0.10, charge: 0.17, special: 0.26, stun: 0 } as const;   // (27 Nov, director: "a bit less — heroes die too fast"; was 0.13 / 0.13 / 0.22 / 0.34)
/** 🌋 its ground blast goes off this long after the red circle shows (other bosses: 1100) — time to step out (director 27 Nov) */
export const WB_SPECIAL_MS = 1700;
/** its charge: the wind-up before it moves (other bosses: 380) and when the hit lands (820) */
export const WB_CHARGE_WIND = 650, WB_CHARGE_HIT = 1100;

/** 🏆 the boards by level (director 26 Nov: "high levels win everything — drama"): each band has its own ranks 1-100 and
 *  rewards; a hero's band = their level at their latest hit. The board of the whole server is to look at only (director) */
export const WB_BANDS: { lo: number; hi: number; label: string }[] = [{ lo: 1, hi: 29, label: 'Lv1-29' }, { lo: 30, hi: 59, label: 'Lv30-59' }, { lo: 60, hi: 9999, label: 'Lv60+' }];
export const wbBand = (lv: number) => Math.max(0, WB_BANDS.findIndex(b => lv >= b.lo && lv <= b.hi));
export interface WbReward { label: string; gift: Gift; /** random SL gear pieces for the hero's class */ sl?: number; /** a title id (SPECIAL_TITLES) */ title?: string }
const I = (id: string, qty: number) => ({ id, qty });
export const WB_RANKS: { lo: number; hi: number; r: WbReward }[] = [
  { lo: 1, hi: 1, r: { label: 'อันดับ 1', title: 'wb1_1', sl: 1, gift: { gold: 100000, items: [I('pick_legend', 2), I('abyss_shard', 5), I('secret_box', 10)] } } },
  { lo: 2, hi: 2, r: { label: 'อันดับ 2', title: 'wb1_3', gift: { gold: 70000, items: [I('pick_legend', 2), I('abyss_shard', 3), I('secret_box', 7)] } } },
  { lo: 3, hi: 3, r: { label: 'อันดับ 3', title: 'wb1_3', gift: { gold: 50000, items: [I('pick_legend', 1), I('abyss_shard', 2), I('secret_box', 5)] } } },
  { lo: 4, hi: 10, r: { label: 'อันดับ 4-10', title: 'wb1_10', gift: { gold: 30000, items: [I('pick_legend', 1), I('secret_box', 3)] } } },
  { lo: 11, hi: 30, r: { label: 'อันดับ 11-30', gift: { gold: 15000, items: [I('pick_sr', 2), I('secret_box', 2)] } } },
  { lo: 31, hi: 100, r: { label: 'อันดับ 31-100', gift: { gold: 8000, items: [I('pick_sr', 1), I('secret_box', 1)] } } },
];
/** everyone with WB_MIN damage, only if the boss fell */
export const WB_KILL: WbReward = { label: 'ปราบบอสสำเร็จ (ทุกคนที่ร่วมตี)', gift: { gold: 10000, items: [I('pick_sr', 1), I('secret_box', 2)] } };
/** the hero whose hit brought it down */
export const WB_LAST: WbReward = { label: 'ตีปิดบอส', title: 'wb1_last', gift: { items: [I('pick_legend', 1), I('secret_box', 3)] } };
/** personal goals: paid by mail the moment the total crosses them */
export const WB_MILES: { dmg: number; gift: Gift }[] = [
  { dmg: 200_000, gift: { items: [I('hp_potion_l', 10), I('mp_potion', 10)] } },
  { dmg: 1_000_000, gift: { gold: 5000, items: [I('tonic_exp', 2)] } },
  { dmg: 5_000_000, gift: { items: [I('secret_box', 1), I('mana_shard', 10)] } },
  { dmg: 20_000_000, gift: { items: [I('pick_rare', 1), I('ancient_core', 3)] } },
  { dmg: 50_000_000, gift: { items: [I('pick_sr', 1)] } },
  { dmg: 100_000_000, gift: { items: [I('secret_box', 3), I('abyss_shard', 1)] } },
  { dmg: 250_000_000, gift: { items: [I('pick_legend', 1)] } },
];
export const rankReward = (rank: number) => WB_RANKS.find(x => rank >= x.lo && rank <= x.hi)?.r ?? null;
/** the goals crossed going from total `a` to total `b` (their indexes) */
export const milesCrossed = (a: number, b: number) => WB_MILES.map((m, i) => (a < m.dmg && b >= m.dmg ? i : -1)).filter(i => i >= 0);
/** 1.2K / 3.4M / 1.25B */
export function fmtDmg(n: number) {
  const a = Math.abs(n);
  return a >= 1e9 ? (n / 1e9).toFixed(a >= 1e10 ? 1 : 2).replace(/\.?0+$/, '') + 'B' : a >= 1e6 ? (n / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace(/\.0$/, '') + 'M' : a >= 1e4 ? Math.round(n / 1e3) + 'K' : String(Math.round(n));
}

/** (server, Player DO) pay one world-boss reward into the mailbox — once per event (the letter id is the guard) */
export function giveWb(s: GameState, evId: string, kind: 'rank' | 'mile' | 'kill' | 'last', arg: number, now = Date.now()): boolean {
  const id = `${evId}-${kind}${kind === 'rank' ? '' : arg}`;   // ('rank': arg = band × 1000 + the rank in that band)
  if (((s as GameState & { mail?: { id: string }[] }).mail ?? []).some(m => m.id === id)) return false;
  let r: WbReward | null, title: string, text: string;
  if (kind === 'mile') { const m = WB_MILES[arg]; if (!m) return false; r = { label: '', gift: m.gift }; title = `🌋 ดาเมจสะสมครบ ${fmtDmg(m.dmg)}!`; text = `รางวัลเป้าดาเมจบอสโลก: ${fmtDmg(m.dmg)}`; }
  else if (kind === 'rank') { const rank = arg % 1000, band = WB_BANDS[Math.floor(arg / 1000)] ?? WB_BANDS[0]; r = rankReward(rank); if (!r) return false; title = `🏆 บอสโลก ${band.label} อันดับ ${rank}`; text = `อีเวนต์บอสโลกจบแล้ว — คุณได้อันดับ ${rank} ของตาราง ${band.label}`; }
  else if (kind === 'kill') { r = WB_KILL; title = '👑 ปราบบอสโลกสำเร็จ!'; text = 'ทั้งเซิร์ฟช่วยกันโค่นราชันย์มงกุฎไว้ทุกข์ได้แล้ว — รางวัลสำหรับทุกคนที่ร่วมตี'; }
  else { r = WB_LAST; title = '⚔ ตีปิดบอสโลก!'; text = 'คุณคือคนที่ปิดฉากราชันย์มงกุฎไว้ทุกข์!'; }
  if (!addMail(s, { id, from: 'บอสโลก', title, text, ...r.gift }, now)) return false;
  if (r.sl) {   // SL gear for the hero's own class (a loot letter: gear keeps its rolls)
    const rnd = Math.random, loot = Array.from({ length: r.sl }, () => { const b = pickBase(rnd, 5, (s as GameState & { cls?: string }).cls); return { ...makeGear(rnd, b.id, 5), qty: 1 }; });
    addLootMail(s, { from: 'บอสโลก', title: '🌟 อุปกรณ์ SL — อันดับ 1 บอสโลก', text: 'ของรางวัลอันดับ 1 จากราชันย์มงกุฎไว้ทุกข์' }, loot as never, now);
  }
  if (r.title) { const ts = titlesOf(s); if (!ts.includes(r.title)) ts.push(r.title); }
  return true;
}
