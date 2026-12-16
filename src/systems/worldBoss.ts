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
export interface WbEv { id: string; from: number; to: number; hp: number; /** 🌅 the daily boss (smaller rewards) */ daily?: boolean }
export const WB_DAYS = 5, WB_HP = 2_000_000_000;
/** the first event: from 18:00 on the day it goes live, 5 days (the back office can move / stop it: kv 'wboss') */
export const WB_EV_FIRST: WbEv = { id: 'wb1', from: Date.parse('2026-11-26T18:00:00+07:00'), to: Date.parse('2026-12-01T18:00:00+07:00'), hp: WB_HP };
/** 🌋 the second event (director 10 Dec: "the world boss, new look — up now, 5-day countdown, HP from today's damage"): 10 Dec
 *  19:00 (after the 18:00 raid) for 5 days. HP: the 86 heroes seen in 3 days hit ~0.7M/s together at best (top ones ~30-70K/s
 *  each); about an hour a day on the boss → ~1.2B a day → 5B falls near the end. The back office can re-size it. */
export const WB_EV_NEXT: WbEv = { id: 'wb2', from: Date.parse('2026-12-10T19:00:00+07:00'), to: Date.parse('2026-12-15T19:00:00+07:00'), hp: 5_000_000_000 };
/** 🌋 the third (director 14 Dec: "after round 2, count down straight on — 3 days, then round 3, harder HP"): 18 Dec 19:00 for
 *  5 days; the countdown shows from the moment round 2 ends. HP 8B (round 2: 5B). The back office can re-size it. */
export const WB_EV_3: WbEv = { id: 'wb3', from: Date.parse('2026-12-18T19:00:00+07:00'), to: Date.parse('2026-12-23T19:00:00+07:00'), hp: 8_000_000_000 };
/** the events in order: each takes over (countdown shown) 3 days before it starts, once the one before is over */
export const WB_CHAIN: WbEv[] = [WB_EV_NEXT, WB_EV_3];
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
/** 👑 (director 10 Dec: "rewards that hit hard") the grand prizes by the rank on the WHOLE server's board — paid on top of the
 *  band boards. 1: 💎100 + the Limited wing + the title with its grand plate + the rocket · 2: 💎50 + wing + title · 3: wing +
 *  title · 4: an SL random box · 5-10 / 11-30 (director: "yours to choose, make it pull"). Wings / plates never repeat. */
export interface WbTop extends WbReward { wing?: string; plate?: string; mount?: string }
export const WB_TOP: { lo: number; hi: number; r: WbTop }[] = [
  { lo: 1, hi: 1, r: { label: 'อันดับ 1 ทั้งเซิร์ฟ', title: 'wb2_1', wing: 'x_conq', plate: 'wb1', mount: 'rocket', sl: 1, gift: { diamonds: 100, items: [I('pick_legend', 3), I('secret_box', 10)] } } },
  { lo: 2, hi: 2, r: { label: 'อันดับ 2 ทั้งเซิร์ฟ', title: 'wb2_2', wing: 's_veil', plate: 'wb2', sl: 1, gift: { diamonds: 50, items: [I('pick_legend', 2), I('secret_box', 7)] } } },
  { lo: 3, hi: 3, r: { label: 'อันดับ 3 ทั้งเซิร์ฟ', title: 'wb2_3', wing: 's_bone', plate: 'wb3', sl: 1, gift: { items: [I('pick_legend', 2), I('secret_box', 5)] } } },
  { lo: 4, hi: 4, r: { label: 'อันดับ 4 ทั้งเซิร์ฟ', sl: 1, gift: { items: [I('pick_legend', 1), I('secret_box', 4)] } } },
  { lo: 5, hi: 10, r: { label: 'อันดับ 5-10 ทั้งเซิร์ฟ', title: 'wb2_10', gift: { gold: 50000, items: [I('pick_legend', 1), I('secret_box', 3)] } } },
  { lo: 11, hi: 30, r: { label: 'อันดับ 11-30 ทั้งเซิร์ฟ', gift: { gold: 20000, items: [I('secret_box', 2), I('abyss_shard', 2)] } } },
];
export const topReward = (rank: number) => WB_TOP.find(x => rank >= x.lo && rank <= x.hi)?.r ?? null;
export const rankReward = (rank: number, daily = false) => (daily ? WBD_RANKS : WB_RANKS).find(x => rank >= x.lo && rank <= x.hi)?.r ?? null;

// 🌅 THE DAILY WORLD BOSS (director 15 Dec, player Hizeds: "a boss at a fixed time every day — makes people log in — with a
// board"): the same boss, map and room, every day 20:00-00:00 Bangkok, when no big round is open or ending (or would overlap).
// Its board by level band like the big rounds; smaller rewards (no wings / titles / diamonds / SL), paid by mail at the end.
export const WBD = { h: 20, mins: 240, hp: 1_000_000_000 } as const;   // (director 15 Dec: every day 20:00-00:00)
export const isDaily = (id?: string | null) => !!id && id.startsWith('wbd');
/** today's daily boss (Bangkok) until an hour after it ends (its rewards go out first), then tomorrow's */
/** 🔄 (director 16 Dec 22:00: "reset today's boss, it ends at 3 a.m.") a day's daily boss started over: a new id (full HP, an
 *  empty board — the room starts a new event when the id changes) and a later end */
export const WBD_REDO: Record<number, { id: string; to: number }> = { 20803: { id: 'wbd20803r', to: Date.parse('2026-12-17T03:00:00+07:00') } };
export function dailyEv(now = Date.now()): WbEv {
  const day = Math.floor((now + 7 * 36e5) / 864e5);
  let ev: WbEv | null = null;
  for (const d of [day - 1, day, day + 1]) { const from = d * 864e5 - 7 * 36e5 + WBD.h * 36e5, re = WBD_REDO[d], to = re?.to ?? from + WBD.mins * 6e4; if (now < to + 36e5) { ev = { id: re?.id ?? 'wbd' + d, from, to, hp: WBD.hp, daily: true }; break; } }
  return ev!;
}
/** which event the world boss's map runs: a big round while it is open (or in its hour of payouts, or when the daily would
 *  overlap it), else the daily boss */
export function pickWbEv(big: WbEv | null, now = Date.now()): WbEv | null {
  if (!big) return null;   // (the back office switched the world boss off)
  if (now >= big.from && now < big.to + 36e5) return big;
  const d = dailyEv(now);
  return d.from < big.to + 36e5 && d.to + 36e5 > big.from ? big : d;
}
const J = (id: string, qty: number) => ({ id, qty });
// (director 15 Dec: "the daily boss's rewards should be very good — but still below the weekly boss") every rank just under
// the weekly table (WB_RANKS) — still no wings / titles / diamonds / SL, those stay the weekly round's
export const WBD_RANKS: { lo: number; hi: number; r: WbReward }[] = [
  { lo: 1, hi: 1, r: { label: 'อันดับ 1', gift: { gold: 80000, items: [J('pick_legend', 2), J('abyss_shard', 4), J('secret_box', 7)] } } },
  { lo: 2, hi: 3, r: { label: 'อันดับ 2-3', gift: { gold: 45000, items: [J('pick_legend', 1), J('abyss_shard', 2), J('secret_box', 4)] } } },
  { lo: 4, hi: 10, r: { label: 'อันดับ 4-10', gift: { gold: 25000, items: [J('pick_sr', 2), J('abyss_shard', 1), J('secret_box', 2)] } } },
  { lo: 11, hi: 30, r: { label: 'อันดับ 11-30', gift: { gold: 12000, items: [J('pick_sr', 1), J('secret_box', 2)] } } },
  { lo: 31, hi: 100, r: { label: 'อันดับ 31-100', gift: { gold: 6000, items: [J('secret_box', 1), J('mana_shard', 10)] } } },
];
export const WBD_KILL: WbReward = { label: 'ปราบบอสสำเร็จ (ทุกคนที่ร่วมตี)', gift: { gold: 8000, items: [J('secret_box', 1), J('mana_shard', 10)] } };
export const WBD_LAST: WbReward = { label: 'ตีปิดบอส', gift: { items: [J('pick_legend', 1), J('secret_box', 2)] } };
/** the goals crossed going from total `a` to total `b` (their indexes) */
export const milesCrossed = (a: number, b: number) => WB_MILES.map((m, i) => (a < m.dmg && b >= m.dmg ? i : -1)).filter(i => i >= 0);
/** 1.2K / 3.4M / 1.25B */
export function fmtDmg(n: number) {
  const a = Math.abs(n);
  return a >= 1e9 ? (n / 1e9).toFixed(a >= 1e10 ? 1 : 2).replace(/\.?0+$/, '') + 'B' : a >= 1e6 ? (n / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace(/\.0$/, '') + 'M' : a >= 1e4 ? Math.round(n / 1e3) + 'K' : String(Math.round(n));
}

/** (server, Player DO) pay one world-boss reward into the mailbox — once per event (the letter id is the guard) */
export function giveWb(s: GameState, evId: string, kind: 'rank' | 'mile' | 'kill' | 'last' | 'top', arg: number, now = Date.now()): boolean {
  const id = `${evId}-${kind}${kind === 'rank' ? '' : arg}`;   // ('rank': arg = band × 1000 + the rank in that band)
  if (((s as GameState & { mail?: { id: string }[] }).mail ?? []).some(m => m.id === id)) return false;
  let r: WbTop | null, title: string, text: string;
  const daily = isDaily(evId), nm = daily ? 'บอสโลกประจำวัน' : 'บอสโลก';
  if (daily && (kind === 'top' || kind === 'mile')) return false;   // (🌅 the daily boss: band ranks, the kill, the last hit only)
  if (kind === 'top') { r = topReward(arg); if (!r) return false; title = `👑 บอสโลก ${r.label}`; text = `อีเวนต์บอสโลกจบแล้ว — คุณได้อันดับ ${arg} ของทั้งเซิร์ฟ!${r.wing ? ' ปีก ฉายา และป้ายชื่อ ใส่ให้แล้ว' : ''}${r.mount ? ' + 🚀 จรวดซิ่งอวกาศ' : ''}`; }
  else if (kind === 'mile') { const m = WB_MILES[arg]; if (!m) return false; r = { label: '', gift: m.gift }; title = `🌋 ดาเมจสะสมครบ ${fmtDmg(m.dmg)}!`; text = `รางวัลเป้าดาเมจบอสโลก: ${fmtDmg(m.dmg)}`; }
  else if (kind === 'rank') { const rank = arg % 1000, band = WB_BANDS[Math.floor(arg / 1000)] ?? WB_BANDS[0]; r = rankReward(rank, daily); if (!r) return false; title = `🏆 ${nm} ${band.label} อันดับ ${rank}`; text = `${nm}จบแล้ว — คุณได้อันดับ ${rank} ของตาราง ${band.label}`; }
  else if (kind === 'kill') { r = daily ? WBD_KILL : WB_KILL; title = `👑 ปราบ${nm}สำเร็จ!`; text = 'ทั้งเซิร์ฟช่วยกันโค่นราชันย์มงกุฎไว้ทุกข์ได้แล้ว — รางวัลสำหรับทุกคนที่ร่วมตี'; }
  else { r = daily ? WBD_LAST : WB_LAST; title = `⚔ ตีปิด${nm}!`; text = 'คุณคือคนที่ปิดฉากราชันย์มงกุฎไว้ทุกข์!'; }
  if (!addMail(s, { id, from: nm, title, text, ...r.gift }, now)) return false;
  if (r.sl) {   // SL gear for the hero's own class (a loot letter: gear keeps its rolls)
    const rnd = Math.random, loot = Array.from({ length: r.sl }, () => { const b = pickBase(rnd, 5, (s as GameState & { cls?: string }).cls); return { ...makeGear(rnd, b.id, 5), qty: 1 }; });
    addLootMail(s, kind === 'top' ? { from: 'บอสโลก', title: '🎁 กล่องสุ่ม SL — บอสโลก', text: `เปิดกล่องสุ่ม SL ได้อุปกรณ์ SL ตามอาชีพ (อันดับ ${arg} ทั้งเซิร์ฟ)` } : { from: 'บอสโลก', title: '🌟 อุปกรณ์ SL — อันดับ 1 บอสโลก', text: 'ของรางวัลอันดับ 1 จากราชันย์มงกุฎไว้ทุกข์' }, loot as never, now);
  }
  if (r.title) { const ts = titlesOf(s); if (!ts.includes(r.title)) ts.push(r.title); if (r.plate) (s as GameState & { title?: string }).title = r.title; }   // (the grand prizes wear their title at once — its plate shows with it)
  const o = s as GameState & { wings?: string[]; wingOn?: string; mounts?: string[] };
  if (r.wing && !(o.wings ??= []).includes(r.wing)) { o.wings.push(r.wing); o.wingOn = r.wing; }   // (earned: never a deed — wings.ts wb)
  if (r.mount && !(o.mounts ??= []).includes(r.mount)) o.mounts.push(r.mount);
  return true;
}
