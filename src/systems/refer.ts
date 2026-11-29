// 🤝 Invite a friend (director 15 Nov): every account has a code; a new player types a friend's code once (in their first
// 3 days, before Lv10). Rewards are paid by the server when the friend really plays: the friend gets diamonds at Lv10, the
// inviter gets diamonds when the friend reaches Lv30, and a Limited wing at 3 such friends. Same network (IP) as the
// inviter = refused (no alt-account farming); at most REF_MAX paid friends per inviter.
/** (director 26 Nov: "take it out — free diamonds everywhere") off: no button, no new codes, no more rewards (the ones paid stay) */
export const REF_ON = false;
export const REF_NEW_DIA = 30;        // the new friend, at Lv10
export const REF_INVITER_DIA = 50;    // the inviter, each friend at Lv30
export const REF_WING_AT = 3;         // friends at Lv30 for the Limited wing
export const REF_WING = 'ltd';        // ปีกพายุอสนี (Limited)
export const REF_MAX = 20;
export const REF_DAYS = 3;
/** the code a player shares: the start of the account id */
export const refCode = (id: string) => id.slice(0, 8).toUpperCase();
/** the link a player shares (director: a link, not a code to type) */
export const refLink = (code: string) => `https://mourncrown.pages.dev/?ref=${code}`;   // (🔗 24 Nov: the game's new address; the old one sends players on)
export const REF_KEY = 'mcRef';
/** (boot) a ?ref= in the address is remembered on this device until the server takes it */
export function catchRefLink() {
  try { const r = new URLSearchParams(location.search).get('ref'); if (r && /^[0-9a-fA-F]{8}$/.test(r)) localStorage.setItem(REF_KEY, r.toUpperCase()); } catch { /* storage blocked */ }
}

/** the inviter's Lv30 reward needs a real player: an account this old and this many monster kills (player report 15 Nov: alts) */
export const REF_AGE = 2 * 86400000, REF_KILLS = 1000;
