// 💠 Abyss crystals (director 22 Nov): what awakens SL gear past +10 (src/data/items.ts maxUpgrade). Where they come from:
//  • the Fallen Heaven (one big room for the whole server) — only for heroes Lv100+: now and then from a monster, and from
//    its boss (the one who strikes it down always; helpers sometimes);
//  • the abyss tower (later — docs/ENDGAME.md B);
//  • the diamond shop: a little dear, a few a day (src/systems/premium.ts).
// Rates stay behind the scenes (never shown in the game).
import type { GameState } from '../core/state';
import { dayKey } from './daily';

export const ABYSS_LV = 100;
/** a Fallen Heaven monster drops one (Lv100+) */
export const ABYSS_KILL = 0.012;
/** a helper of the heaven boss (by share of the damage) */
export const ABYSS_BOSS_HELP = 0.35;
/** the diamond shop: price and how many a day */
export const ABYSS_DIA = 40, ABYSS_DIA_DAY = 20;   // (director 8 Dec: 5 → 20 a day — +11..+15 was stuck: Hizeds)

type AS = GameState & { abyssBuy?: { day: string; n: number } };
/** bought today from the diamond shop */
export function abyssBoughtToday(s: GameState, now: number) { const b = (s as AS).abyssBuy; return b && b.day === dayKey(now) ? b.n : 0; }
export function abyssBuyMark(s: GameState, now: number) { const d = dayKey(now), a = s as AS; a.abyssBuy = { day: d, n: abyssBoughtToday(s, now) + 1 }; }
