// 🎄 The Christmas aura for everyone (director 27 Nov: "only the aura — give it, a popup says claim it in the mail and how to
// wear it", "from today to 5 Dec"). Whoever's game connects in the window finds one letter with the aura (forever once claimed).
// The server puts the letter in (server/worker.ts Player, on connect); claiming it is the normal mail claim (mail.ts → grantFAura).
import type { GameState } from '../core/state';
import { addMail, mailOf } from './mail';
import { XMAS_FROM, XMAS_TO, XMAS_MAIL_ID } from './fashionAura';

/** (server, on connect) in the window and no letter yet: put it in; true = given */
export function xmasGift(s: GameState, now = Date.now()): boolean {
  if (now < XMAS_FROM || now >= XMAS_TO) return false;
  const x = s as GameState & { xmasGot?: number };
  if (x.xmasGot || mailOf(s).some(m => m.id === XMAS_MAIL_ID)) return false;
  x.xmasGot = now;
  return !!addMail(s, { id: XMAS_MAIL_ID, from: 'ทีมงาน Mourncrown', title: '🎄 ของขวัญคริสต์มาส: ออร่า「ค่ำคืนคริสต์มาส」',
    text: 'สุขสันต์เทศกาลนะ! ออร่าพวงหรีดฮอลลี่ + หิมะโปรย เป็นของคุณถาวร (แจกถึง 5 ธ.ค.)\nกดรับแล้วจะใส่ให้เลย • เปลี่ยน/ถอดได้ที่ปุ่ม ร้านค้า (แถบบน) → แท็บ 💫 ออร่า',
    until: XMAS_TO + 7 * 86400000, faura: 'xmas' }, now);   // (a week to claim after the last day)
}
