// 🤝 Invite a friend (director 15 Nov): every account has a code; a new player types a friend's code once (in their first
// 3 days, before Lv10). Rewards are paid by the server when the friend really plays: the friend gets diamonds at Lv10, the
// inviter gets diamonds when the friend reaches Lv30, and a Limited wing at 3 such friends. Same network (IP) as the
// inviter = refused (no alt-account farming); at most REF_MAX paid friends per inviter.
/** (director 26 Nov: "take it out — free diamonds everywhere") off: no button, no new codes, no more rewards (the ones paid stay) */
export const REF_ON = true;   // (director 9 Dec: "the game is dying — do the invite event now": back on, with looks to earn)
/** 🤝 (director 9 Dec, second plan: "Lv35 then — 15 wings, 25 skin, 35 100 diamonds, the inviter AND the invited") each invited
 *  friend pays both of them at three of the FRIEND's levels. Looks come once per account; the diamonds come for every friend.
 *  (the fairy of the first plan is out — director 9 Dec: "take the fairy out"; the ones given stay) */
export const REF_STEPS = [{ lv: 15, give: 'wing' }, { lv: 25, give: 'skin' }, { lv: 35, give: 'dia' }] as const;
export const REF_STEP_DIA = 100;
export const REF_SKINS = ['sk_s_fr', 'sk_a_fr', 'sk_m_fr', 'sk_t_fr'];
export const REF_WING = 'x_star';     // ปีกดาราสหาย (Limited, invite only — director 9 Dec picked the white-teal / gold feathered take)
/** the steps already paid are bits 2 / 4 / 8 of referrals.lv10 (the invited) and referrals.lv30 (the inviter) — the old 1 = the old plan */
export const stepBit = (i: number) => 2 << i;
export const REF_MAX = 1e9;   // (director 11 Dec: "no conditions, pumping allowed" — no cap)
export const REF_DAYS = 3;
/** the code a player shares: the start of the account id */
export const refCode = (id: string) => id.slice(0, 8).toUpperCase();
/** the link a player shares (director: a link, not a code to type) */
export const refLink = (code: string) => `https://mourncrown.com/?ref=${code}`;   // (9 Dec: the game's own address)   // (🔗 24 Nov: the game's new address; the old one sends players on)
export const REF_KEY = 'mcRef';
/** (boot) a ?ref= in the address is remembered on this device until the server takes it */
export function catchRefLink() {
  try { const r = new URLSearchParams(location.search).get('ref'); if (r && /^[0-9a-fA-F]{8}$/.test(r)) localStorage.setItem(REF_KEY, r.toUpperCase()); } catch { /* storage blocked */ }
}

/** the inviter's Lv30 reward needs a real player: an account this old and this many monster kills (player report 15 Nov: alts) */
export const REF_AGE = 0, REF_KILLS = 0;   // (director 11 Dec: no conditions — was 2 days / 1000 kills)

/** (server) give one step's reward to one hero; returns what was given (looks never twice) */
export function refStep(s: { diamonds?: number; pets?: string[]; wings?: string[]; skins?: string[]; skinOn?: Partial<Record<string, string>>; cls?: string }, i: number): string[] {
  const got: string[] = [], st = REF_STEPS[i]; if (!st) return got;
  if (st.give === 'wing') {
    if (!(s.wings ?? []).includes(REF_WING)) { (s.wings ??= []).push(REF_WING); got.push('wing'); }
  }
  if (st.give === 'skin') for (const id of REF_SKINS) if (!(s.skins ?? []).includes(id)) {
    (s.skins ??= []).push(id); got.push(id);
    if (s.cls && id === REF_SKINS[['sword', 'archer', 'mage', 'cleric'].indexOf(s.cls)]) (s.skinOn ??= {})[s.cls] = id;   // (worn at once: the hero's own class)
  }
  if (st.give === 'dia') { s.diamonds = (s.diamonds ?? 0) + REF_STEP_DIA; got.push('dia'); }
  return got;
}
/** the note a hero gets for a step */
export function refStepText(i: number, got: string[]): string {
  const p: string[] = [];
  if (got.includes('wing')) p.push('🪽 ปีกดาราสหาย (Limited)'); if (got.includes('fairy')) p.push('🧚 นางฟ้าดวงดาว');
  if (got.some(g => g.startsWith('sk_'))) p.push('✨ สกินผู้พิทักษ์ดวงดาว (ทุกอาชีพ)'); if (got.includes('dia')) p.push(`💎${REF_STEP_DIA}`);
  return p.join(' + ') || (REF_STEPS[i]?.give === 'wing' ? '🪽 (มีปีกนี้แล้ว)' : '✨ (มีสกินนี้แล้ว)');
}
