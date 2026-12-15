// ⚔ The map room's hit budget for packs (director 3 Dec: "the server and the web must agree exactly").
// One area skill (rain / nova / spin) lands on 6-10 monsters at once: a single budget for all of them was spent by one cast
// and the room dropped the rest — the screen showed damage the monsters never took (2 Dec: an SL hero on map 500 had 30-40%
// of the hits held back). Now the budget grows with the number of different monsters the hero hit in the last PACK_MS
// (up to PACK_MAX): a damage hack still gets no more than the cap into any one monster.
export const PACK_MS = 1500, PACK_MAX = 10;
/** the monsters hit lately [sid, ms] → how many count now (≥ 1) and whether this one is new to the pack (it brings one
 *  second of budget with it: a rain on a fresh pack lands all at once); `tg` is updated in place (kept short: the socket attachment) */
export function packK(tg: [number, number][], sid: number, now: number): { k: number; fresh: boolean } {
  let fresh = true;
  for (let i = tg.length - 1; i >= 0; i--) { const old = now - tg[i][1] > PACK_MS; if (tg[i][0] === sid) { if (!old) fresh = false; tg.splice(i, 1); } else if (old) tg.splice(i, 1); }
  tg.push([sid, now]); if (tg.length > PACK_MAX) { tg.splice(0, tg.length - PACK_MAX); }
  return { k: tg.length, fresh: fresh && tg.length > 1 };
}
/** the room's budget after a hit's time has passed: `cap` a second for each monster in the pack, a store of 4 s */
export function budAfter(bud: number, budT: number, now: number, cap: number, p: { k: number; fresh: boolean }) {
  return Math.min(cap * 4 * p.k, bud + (now - budT) / 1000 * cap * p.k + (p.fresh ? cap : 0));
}
import type { GameState } from '../core/state';
import { derive } from '../systems/stats';
import { formBonus, passiveBonus } from '../systems/passives';
import { ASN_EXTRA_DPS } from '../systems/assassin';
import { HAM_BOSS } from '../systems/party';
/** the cap is this many times the hero's estimated damage a second */
export const DPS_K = 3;
/** ⚔ (moved here from server/worker.ts — 15 Dec, so a test checks the very rule the room uses) a hero's damage a second as
 *  the room reckons it from the hero's own gear: the room lets through DPS_K × this */
export function heroDps(s: GameState) { try { const d = derive(s), fb = formBonus(s);
  // (🌟 the form passives: the cap allows what they can add — crit damage, DEF ignored, the boss extra (+ the 🔨 hammer's party aura), เลือดเดือด, the echo / chain / blast)
  const fk = (1 + d.crit * (d.critMul - 1.8) / 1.8) * (1 + d.bossDmg + HAM_BOSS / 100) / (1 - d.pierce * 0.5) * (1 + fb.lowAtk / 100) * (1 + (fb.echo + fb.chain * 0.5 + fb.judge * 1.5) / 100) * (1 + (passiveBonus(s).dbl ?? 0) / 100);   // (🏹 ยิงเบิ้ล: a second arrow — 3 Dec, it was missing)
  const ak = s.cls === 'assassin' ? 1 + ASN_EXTRA_DPS : 1;   // (🗡 backstab / bleed / mark burst / execute — src/systems/assassin.ts)
  return Math.round(Math.max(d.atk, d.matk) * (1 + d.crit) * (1000 / d.attackInterval) * 2.5 * fk * d.hitMul * ak); } catch { return 0; } }
