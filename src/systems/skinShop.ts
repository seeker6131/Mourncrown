// 😈 A LIMITED skin sold for real money (director 7 Dec: "a sword skin for real money — dual swords, a black demon form, attack
// effects twice as grand; 199 baht, 3 days, never sold again"). Bought like the season pass: the bank QR → the slip → the
// server gives the skin (server/worker.ts /pay/qr refuses outside the window or when owned; /topup gives it). Looks only.
import type { GameState } from '../core/state';
import { SKIN_BY_ID } from '../data/skins';

export interface SkinSale { pack: string; skin: string; thb: number; start: number; end: number }
/** the window: 3 days from the start (the start is set on the day it goes up) */
export const SKIN_SALES: SkinSale[] = [
  { pack: 'skin_dm', skin: 'sk_s_dm', thb: 199, start: Date.UTC(2026, 11, 7, 16, 55), end: Date.UTC(2026, 11, 7, 16, 55) + 3 * 864e5 },   // (director 7 Dec 23:55 Bangkok: "open now" → 10 Dec 23:55)
];
export const skinSaleOf = (pack: string) => SKIN_SALES.find(x => x.pack === pack);
export const skinSaleOpen = (x: SkinSale, now = Date.now()) => now >= x.start && now < x.end;
/** the sale shown in the shop now (or null) */
export const skinSaleNow = (now = Date.now()) => SKIN_SALES.find(x => skinSaleOpen(x, now)) ?? null;
export const ownsSkinId = (s: GameState, id: string) => !!(s as GameState & { skins?: string[] }).skins?.includes(id);
/** (server) a paid sale: the skin is the hero's and worn at once — false = already owned (the payment goes to the admin) */
export function grantSaleSkin(s: GameState, pack: string): string | false {
  const x = skinSaleOf(pack); if (!x || !SKIN_BY_ID[x.skin]) return false;
  if (ownsSkinId(s, x.skin)) return false;
  const p = s as GameState & { skins?: string[]; skinOn?: Partial<Record<string, string>> };
  (p.skins ??= []).push(x.skin);
  if (s.cls === SKIN_BY_ID[x.skin].cls) (p.skinOn ??= {})[s.cls] = x.skin;   // (wearing it right away when the class fits)
  return x.skin;
}
