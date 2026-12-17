// ✚ (director 4 Dec: "few play the Tank — give it a party heal") the Tank line's แสงอวยพรหมู่: heals the hero and every
// party friend near (the map room checks who is a friend and how near — never strangers, never on a PvP map). Each friend
// heals the same share of THEIR OWN max HP. Both sides use these numbers.
import type { GameState } from '../core/state';
import { SKILL_BY_ID } from '../data/skills';
import { skillMult } from './stats';

export const PHEAL_ID = 't_pheal';
/** how near (px) a friend must stand */
export const PHEAL_R = 300;
/** the most of a friend's max HP one heal gives */
export const PHEAL_MAX = 0.5;
/** the room takes one party heal per hero this often (the skill's cooldown is 20 s; this stops a forged flood) */
export const PHEAL_MIN_MS = 12000;
/** the share of max HP this hero's party heal gives a friend now */
export function phealPct(s: GameState) {
  const sk = SKILL_BY_ID[PHEAL_ID]; if (!sk) return 0;
  return Math.min(PHEAL_MAX, Math.round(sk.power * skillMult(s, PHEAL_ID) * 1000) / 1000);
}
