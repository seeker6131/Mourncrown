// 🌅 The farewell (director 16 Dec night: "the game closes for good — 3 days free, everything x10, let the players play as they
// like, then close"). Shared by the game and the server (both read the same clock window).
// - From FW_START to FW_END: hero ATK / MATK / HP / DEF x10, EXP / gold x10, drop chances x10, enhancing always succeeds and
//   costs nothing, the smelter always makes the set (and SL sets → SSL), gold and diamonds refilled on every action, VIP for all.
// - Real-money top-ups are closed from FW_START (a slip for a QR already paid is still honoured — server/worker.ts /pay/slip).
// - From FW_END the server turns every player away and the game shows the goodbye screen.
/** the farewell starts (Bangkok) — the deploy of 17 Dec, just after midnight */
export const FW_START = Date.parse('2026-12-17T00:00:00+07:00');
/** the game closes for good — (director 17 Dec 07:30: "close the server now", the 3 days cut short; was 20 Dec 00:00) */
export const FW_END = Date.parse('2026-12-17T07:30:00+07:00');
/** everything x10 (director: everything x10) */
export const FW_K = 10;
/** what every hero holds while the farewell lasts — refilled after every action (director: everything free) */
export const FW_GOLD = 999_999_999, FW_DIA = 999_999;
/** a gear drop is SSL (set or plain, half and half) this often (director: SSL everywhere, 99.99%, set and plain) */
export const FW_SSL = 0.9999;
/** the goodbye (director's own words) — the closed screen and the server's answer after FW_END */
export const FW_BYE = 'ขอบคุณที่ร่วมเดินทางกันมา อาจได้พบกันใหม่ในเวอร์ชันหน้า กราบขอบคุณ 🙏';
/** (the tests run with the farewell off — their numbers are the normal game's; tests/farewell.test.ts turns it on) */
export const FW_SW = { off: !!(globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.VITEST };
/** the farewell is on now */
export const fwOn = (now = Date.now()) => !FW_SW.off && now >= FW_START && now < FW_END;
/** the game has closed for good */
export const fwClosed = (now = Date.now()) => !FW_SW.off && now >= FW_END;
/** the x10 while it is on, else 1 */
export const fwK = (now = Date.now()) => (fwOn(now) ? FW_K : 1);
type FS = { gold?: number; diamonds?: number; vipUntil?: number; vipTier?: number };
/** (server) the free gold / diamonds / VIP: true = something changed */
export function fwGift(s: FS, now = Date.now()): boolean {
  if (!fwOn(now)) return false;
  let ch = false;
  if (!((s.gold ?? 0) >= FW_GOLD)) { s.gold = FW_GOLD; ch = true; }
  if (!((s.diamonds ?? 0) >= FW_DIA)) { s.diamonds = FW_DIA; ch = true; }
  if (!((s.vipUntil ?? 0) >= FW_END)) { s.vipUntil = FW_END; s.vipTier = 3; ch = true; }
  return ch;
}
