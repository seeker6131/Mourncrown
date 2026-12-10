// 🗡 The assassin class (director 10 Dec: "a free skin for whoever moves to this class"). The welcome skin sk_n_wel is given
// once a hero becomes an assassin — from the villager (advanceClass) or with the class ticket — and worn at once.
// The server alone gives it (server/handlers.ts advanceClass / classTicket); owning it once is enough (never a second copy).
import type { GameState } from '../core/state';
export const ASN_SKIN = 'sk_n_wel';
type SS = GameState & { skins?: string[]; skinOn?: Record<string, string>; asnGift?: number };
/** give the welcome skin if this hero is an assassin and never had it; true = given now */
export function asnWelcome(s: GameState, now = Date.now()): boolean {
  const p = s as SS;
  if (s.cls !== 'assassin' || p.asnGift || (p.skins ?? []).includes(ASN_SKIN)) return false;
  (p.skins ??= []).push(ASN_SKIN); (p.skinOn ??= {}).assassin = ASN_SKIN; p.asnGift = now;
  return true;
}
