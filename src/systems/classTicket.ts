// 📜 Class change ticket (director 30 Nov: "different from what exists, worth paying for, but no balance break").
// Not a new character (that starts at Lv1): the same hero — level, form, bag, skins — takes another class line.
//  • every skill / passive point of the old class comes back, free
//  • the form passives unlocked with gold are unlocked for the new class too (up to the same form)
//  • the weapons are the player's choice: nothing is put on, given or changed
// Adds no power (only moves what the hero has); one ticket a week a character; only in the village. Diamonds are real
// money: the server alone takes them (server/handlers.ts classTicket). (Director 30 Nov: no weapon conversion, no undo, no weapon handling — "we only change the class".)
import type { GameState } from '../core/state';
import { derive } from './stats';
import { asnWelcome } from './assassin';
import { FORM_PASSIVES, FORM_PASSIVE_BY_ID, pointsSpent, splitPassives, clearOwnPassives } from './passives';

export const CT_PRICE = 300, CT_WEEK = 7 * 864e5;
export type ClassLine = 'sword' | 'archer' | 'mage' | 'cleric' | 'assassin';
export const CT_LINES: ClassLine[] = ['sword', 'archer', 'mage', 'cleric', 'assassin'];
export interface ClsT { at: number; from: ClassLine; to: ClassLine }
type CS = GameState & { diamonds?: number; pUnl?: string[]; clsT?: ClsT | null; freeCt?: number; /** 🗡 the one-time week pass used (when) */ ctPass?: number };
/** 🗡 (director 10 Dec: "lift the week limit — this once only, tell the whole server") until this time every character may
 *  skip the one-a-week wait ONCE (the ticket still costs its diamonds) — 17 Dec 23:59 Bangkok */
export const CT_PASS_UNTIL = Date.UTC(2026, 11, 17, 16, 59, 59);
/** 🔄 (director 16 Dec 22:00: "reset the class change cooldown") a change made before this time no longer makes anyone wait —
 *  everyone may change now (the ticket still costs its diamonds); a change after it waits the usual week */
export const CT_RESET_AT = Date.parse('2026-12-16T21:57:00+07:00');
const passOpen = (p: CS, now: number) => now < CT_PASS_UNTIL && !p.ctPass;
/** (director 4 Dec: one free class change for everyone — systems/compGift.ts) a free ticket skips the diamonds and the week wait */
export const ctFree = (s: GameState) => ((s as CS).freeCt ?? 0) > 0;

export interface CtView { price: number; can: boolean; why?: string; nextAt: number; /** 🗡 the one-time week pass lets this one through */ pass?: boolean }
/** what the window shows: can a ticket be used now, and when the next one */
export function ctView(s: GameState, now = Date.now()): CtView {
  const p = s as CS, t = p.clsT, nextAt = t && t.at >= CT_RESET_AT ? t.at + CT_WEEK : 0;
  const free = ctFree(s), pass = nextAt > now && passOpen(p, now), why = (s.tier ?? 0) < 1 || !CT_LINES.includes(s.cls as ClassLine) ? 'novice' : free ? undefined : nextAt > now && !pass ? 'week' : (p.diamonds ?? 0) < CT_PRICE ? 'diamonds' : undefined;
  return { price: free ? 0 : CT_PRICE, can: !why, why, nextAt: free || pass ? 0 : nextAt, ...(pass ? { pass: true } : {}) };
}

/** (server) use a ticket: `to` = the new class line */
export function useClassTicket(s: GameState, to: string, now = Date.now()) {
  const p = s as CS;
  if (!CT_LINES.includes(to as ClassLine)) return { refused: 'bad' };
  if (to === s.cls) return { refused: 'same' };
  const v = ctView(s, now); if (!v.can) return { refused: v.why! };
  splitPassives(s);
  const from = s.cls as ClassLine, spent = pointsSpent(s);
  // every point back
  s.skillLv = {}; clearOwnPassives(s); s.skillPts = (s.skillPts ?? 0) + spent;
  // the form passives bought with gold: the new class's of the same forms
  const unl = (p.pUnl ??= []);
  for (const id of [...unl]) { const f = FORM_PASSIVE_BY_ID[id]; if (f?.cls !== from) continue; const nw = FORM_PASSIVES.find(q => q.cls === to && q.tier === f.tier); if (nw && !unl.includes(nw.id)) unl.push(nw.id); }
  s.cls = to as ClassLine;
  if (v.pass && v.price > 0) p.ctPass = now;   // (🗡 the one-time pass is spent only when it was needed)
  if (v.price === 0) p.freeCt = Math.max(0, (p.freeCt ?? 1) - 1); else p.diamonds = (p.diamonds ?? 0) - CT_PRICE;
  p.clsT = { at: now, from, to: to as ClassLine };
  const gift = asnWelcome(s, now);   // (🗡 the free welcome skin for a hero moving to the assassin)
  const d = derive(s); s.hp = Math.min(s.hp, d.maxHp) || d.maxHp; s.mp = Math.min(s.mp, d.maxMp);
  return { ok: true as const, refund: spent, gift };
}
