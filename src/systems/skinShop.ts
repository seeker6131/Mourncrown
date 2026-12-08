// 😈 A LIMITED skin sold for real money (director 7 Dec: "a sword skin for real money — dual swords, a black demon form, attack
// effects twice as grand; 199 baht, 3 days, never sold again"). Bought like the season pass: the bank QR → the slip → the
// server gives the skin (server/worker.ts /pay/qr refuses outside the window or when owned; /topup gives it). Looks only.
import type { GameState } from '../core/state';
import { SKIN_BY_ID } from '../data/skins';

export interface SkinSale { pack: string; skin: string; thb: number; start: number; end: number }
/** the window: the demon set ends with the 12.12 promo — 12 Dec 23:55 Bangkok */
export const DM_END = Date.UTC(2026, 11, 12, 16, 55);
export const SKIN_SALES: SkinSale[] = [
  { pack: 'skin_dm', skin: 'sk_s_dm', thb: 199, start: Date.UTC(2026, 11, 7, 16, 55), end: DM_END },   // (director 7 Dec 23:55 Bangkok: "open now" — 8 Dec: "+ more days" → with the other classes)
  // 😈 (director 8 Dec: "the other classes too, the same price as the sword — sell it, + more days")
  { pack: 'skin_dm_a', skin: 'sk_a_dm', thb: 199, start: Date.UTC(2026, 11, 8, 0, 0), end: DM_END },
  { pack: 'skin_dm_m', skin: 'sk_m_dm', thb: 199, start: Date.UTC(2026, 11, 8, 0, 0), end: DM_END },
  { pack: 'skin_dm_t', skin: 'sk_t_dm', thb: 199, start: Date.UTC(2026, 11, 8, 0, 0), end: DM_END },
];
export const skinSaleOf = (pack: string) => SKIN_SALES.find(x => x.pack === pack);
export const skinSaleOpen = (x: SkinSale, now = Date.now()) => now >= x.start && now < x.end;
/** the sale shown in the shop now (or null) */
export const skinSaleNow = (now = Date.now()) => SKIN_SALES.find(x => skinSaleOpen(x, now)) ?? null;
/** every sale open now (the LIMITED page shows one class tab per sale) */
export const skinSalesNow = (now = Date.now()) => SKIN_SALES.filter(x => skinSaleOpen(x, now));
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
