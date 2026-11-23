// 💫 Fashion auras sold for diamonds (director 23 Nov): looks only, no power. Bought forever (💎120); one worn at a time; others see it (the map room passes it on only if the hero really owns it).
// Hidden in PvP (no showing off where people fight — the same rule as the supporter plates). Art: tools/gen_auras.py.
import type { GameState } from '../core/state';

export interface FAura { id: string; name: string; desc: string }
export const FAURAS: FAura[] = [
  { id: 'phoenix', name: 'เพลิงหงส์ทอง', desc: 'วงไฟทอง เปลวหงส์ลุกโชน ประกายถ่านไฟ' },
  { id: 'frost', name: 'จันทราเหมันต์', desc: 'วงจันทร์น้ำแข็ง ละอองหิมะโปรย' },
  { id: 'forest', name: 'ป่าวิญญาณ', desc: 'วงรากไม้เรือง ใบไม้หมุนลอย' },
  { id: 'storm', name: 'อัสนีม่วง', desc: 'วงสายฟ้า ประกายไฟฟ้าแตกปะทุ' },
  { id: 'blossom', name: 'บุปผาราตรี', desc: 'วงดอกไม้ กลีบชมพูปลิวว่อน' },
];
export const FAURA_BY_ID: Record<string, FAura> = Object.fromEntries(FAURAS.map(a => [a.id, a]));
/** 💎 the price (director 23 Nov: 120 diamonds, forever — no 30-day kind) */
export const FAURA_PRICE = 120;

type FS = GameState & { diamonds?: number; fauras?: Record<string, number>; fauraOn?: string };
/** until when an aura is owned: 0 = forever, a time = until then, undefined = not owned */
export const fauraUntil = (s: GameState, id: string) => (s as FS).fauras?.[id];
export const fauraOwned = (s: GameState, id: string, now = Date.now()) => { const u = fauraUntil(s, id); return u !== undefined && (u === 0 || u > now); };
/** the aura worn now (owned and switched on), or null */
export const activeFAura = (s: GameState, now = Date.now()): string | null => { const on = (s as FS).fauraOn; return on && FAURA_BY_ID[on] && fauraOwned(s, on, now) ? on : null; };

/** (server) buy an aura (forever) — it is worn at once */
export function buyFAura(s: GameState, id: string): 'ok' | 'diamonds' | 'owned' | 'item' {
  const p = s as FS; if (!FAURA_BY_ID[id]) return 'item';
  if (fauraUntil(s, id) === 0) return 'owned';
  if ((p.diamonds ?? 0) < FAURA_PRICE) return 'diamonds';
  p.diamonds = (p.diamonds ?? 0) - FAURA_PRICE;
  p.fauras = { ...(p.fauras ?? {}), [id]: 0 };
  p.fauraOn = id;
  return 'ok';
}
/** wear an owned aura, or take it off (null) */
export function setFAura(s: GameState, id: string | null, now = Date.now()): 'ok' | 'own' {
  const p = s as FS;
  if (id === null || id === '') { p.fauraOn = ''; return 'ok'; }
  if (!fauraOwned(s, id, now)) return 'own';
  p.fauraOn = id; return 'ok';
}
