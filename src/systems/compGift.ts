// 🎁 (director 4 Dec, after the GOD Set was pulled back — Discord) for everyone once: a free class change ticket, a free weapon
// line change, a free skill-tree reset and VIP +1 day (passives.ts FREE_RESET_V). Given by the server when the save loads; a letter says so.
import type { GameState } from '../core/state';
import { addMail } from './mail';
import { grantVip } from './premium';

export const COMP_V = 1;
type CG = GameState & { compV?: number; freeCt?: number; freeCv?: number };
export function grantComp(s: GameState, now = Date.now()): boolean {
  const p = s as CG; if ((p.compV ?? 0) >= COMP_V) return false;
  p.compV = COMP_V;
  // 👑 (director 4 Dec: "VIP 1 day for every account — 3 days left becomes 4, 11 h becomes 1 day 11 h") everyone, any level
  const vt = (p as { vipTier?: number; vipUntil?: number }); const tier = (vt.vipUntil ?? 0) > now ? vt.vipTier : undefined;
  grantVip(s, 1, now); if (tier) vt.vipTier = tier;   // (keeps the card colour of a VIP run already going)
  const alts = Object.values(((s as unknown as { alts?: Record<string, { level?: number }> }).alts) ?? {});
  const lv = Math.max(s.level ?? 1, ...alts.map(a => a?.level ?? 1));
  if (lv >= 10) { p.freeCt = (p.freeCt ?? 0) + 1; p.freeCv = (p.freeCv ?? 0) + 1; }   // (a new hero has nothing to change yet)
  addMail(s, { title: 'ของขวัญจากทีมงาน', text: lv >= 10 ? '👑 VIP +1 วัน • 📜 ใบเปลี่ยนอาชีพฟรี 1 ครั้ง • 🗡 เปลี่ยนสายอาวุธฟรี 1 ครั้ง • 🌳 รีเซ็ตสกิลฟรี 1 ครั้ง — ใช้ได้เลย ไม่ต้องกดรับ' : '👑 VIP +1 วัน — เริ่มนับแล้ว ไม่ต้องกดรับ', from: 'ทีมงาน' } as never, now);
  return true;
}
