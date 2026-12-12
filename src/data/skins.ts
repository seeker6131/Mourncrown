// 💎 Gacha hero skins (director 24 Nov: two per class — a Superlegend and a Limited; "very beautiful, burning fire, aura,
// dark black smoke, looks rare, a Superlegend / Limited plate under the feet"). A skin replaces how the hero looks in every
// form of its class; it gives no power (looks only). Art: tools/gen_skins.py → tools/reimport_chars.py <key>.
// Effects are drawn by the game on top (src/world/skinFx.ts), never inside the frames.
import type { ClassId } from './classes';

export type SkinTier = 'sl' | 'lt';
export interface SkinDef { id: string; cls: ClassId; tier: SkinTier; name: string; /** fire / spark colours */ fire: number[]; /** smoke colour */ smoke: number; /** glow under the feet */ glow: number; /** 🎄 an event's own skin: in the box only while that event runs (its tier's usual skin steps aside) */ ev?: string; /** 😈 a sold skin's effects are this many times grander (src/world/demonFx.ts) */ grand?: number }
export const SKINS: SkinDef[] = [   // (take 2, director 24 Nov: SL grand fantasy, Limited demon forms)
  { id: 'sk_s_sl2', cls: 'sword', tier: 'sl', name: 'อัศวินมังกรเพลิง', fire: [0xff6a1a, 0xffc04a, 0xff3a10], smoke: 0x2e2026, glow: 0xff5a1a },
  { id: 'sk_s_lt2', cls: 'sword', tier: 'lt', name: 'จอมมารเงา', fire: [0xff2a2a, 0xff7a3a, 0x9a0a1a], smoke: 0x1e1018, glow: 0xff2a3a },
  { id: 'sk_a_sl2', cls: 'archer', tier: 'sl', name: 'พรานจันทร์เงิน', fire: [0xbfe8ff, 0xffffff, 0x7ac8ff], smoke: 0x1e2a34, glow: 0x9ad8ff },
  { id: 'sk_a_lt2', cls: 'archer', tier: 'lt', name: 'นักล่าวิญญาณ', fire: [0xb070ff, 0xe0b0ff, 0x7030ff], smoke: 0x261c36, glow: 0x9a50ff },
  { id: 'sk_m_sl2', cls: 'mage', tier: 'sl', name: 'จอมเวทน้ำแข็ง', fire: [0x9ae8ff, 0xe8fbff, 0x5ac0ff], smoke: 0x1c2a36, glow: 0x8ae0ff },
  { id: 'sk_m_lt2', cls: 'mage', tier: 'lt', name: 'จอมเวทนรก', fire: [0xff8a2a, 0xffd04a, 0xff3a1a], smoke: 0x241a1a, glow: 0xff7a2a },
  { id: 'sk_t_sl2', cls: 'cleric', tier: 'sl', name: 'ป้อมศิลา', fire: [0xff8a3a, 0xffc070, 0xd05a20], smoke: 0x2e2a22, glow: 0xff9040 },
  { id: 'sk_t_lt2', cls: 'cleric', tier: 'lt', name: 'อสูรเกราะลาวา', fire: [0xff5a1a, 0xffb03a, 0xc02a0a], smoke: 0x2a1a14, glow: 0xff6a1a },
  // 🎄 (director 30 Nov) the Christmas LIMITED skins: the Limited of the Christmas box until 25 Dec (tools/gen_skins.py *_xm)
  { id: 'sk_s_xm', cls: 'sword', tier: 'lt', ev: 'xmas', name: 'อัศวินซานต้า', fire: [0xff3a3a, 0xffe07a, 0xffffff], smoke: 0x2a1a1e, glow: 0xff5a5a },
  { id: 'sk_a_xm', cls: 'archer', tier: 'lt', ev: 'xmas', name: 'เอลฟ์ธนูคริสต์มาส', fire: [0x5aff7a, 0xffe07a, 0xffffff], smoke: 0x1a2a1e, glow: 0x6aff8a },
  { id: 'sk_m_xm', cls: 'mage', tier: 'lt', ev: 'xmas', name: 'จอมเวทซานต้า', fire: [0xffe07a, 0xffffff, 0x9ad8ff], smoke: 0x22222e, glow: 0xffd84a },
  { id: 'sk_t_xm', cls: 'cleric', tier: 'lt', ev: 'xmas', name: 'ทหารนัทแครกเกอร์', fire: [0xff4a3a, 0x5ae07a, 0xffd84a], smoke: 0x2a1a1a, glow: 0xff6a4a },
  // 😈 (director 7 Dec) sold for real money, 3 days only (systems/skinShop.ts) — never in the box: ev 'shop' is no box theme
  { id: 'sk_s_dm', cls: 'sword', tier: 'lt', ev: 'shop', grand: 2, name: 'ปีศาจทมิฬ', fire: [0xff1a3a, 0xb030ff, 0xff6a8a], smoke: 0x0a0410, glow: 0xd01a5a },
  // 😈 (director 8 Dec: "the other classes the same as the sword, new effects too") — one family: same colours, each its own hit mark (world/demonFx.ts)
  { id: 'sk_a_dm', cls: 'archer', tier: 'lt', ev: 'shop', grand: 2, name: 'พรานปีศาจทมิฬ', fire: [0xff1a3a, 0xb030ff, 0xff6a8a], smoke: 0x0a0410, glow: 0xd01a5a },
  { id: 'sk_m_dm', cls: 'mage', tier: 'lt', ev: 'shop', grand: 2, name: 'จอมเวทปีศาจทมิฬ', fire: [0xff1a3a, 0xb030ff, 0xff6a8a], smoke: 0x0a0410, glow: 0xd01a5a },
  { id: 'sk_t_dm', cls: 'cleric', tier: 'lt', ev: 'shop', grand: 2, name: 'ขุนพลปีศาจทมิฬ', fire: [0xff1a3a, 0xb030ff, 0xff6a8a], smoke: 0x0a0410, glow: 0xd01a5a },
  // 🤝 (director 9 Dec) the invite-a-friend reward, every class at 5 real friends (systems/refer.ts) — never in a box or a shop
  { id: 'sk_s_fr', cls: 'sword', tier: 'lt', ev: 'invite', name: 'ผู้พิทักษ์ดวงดาว', fire: [0x5ae8d0, 0xfff2b0, 0xffffff], smoke: 0x0a2a2a, glow: 0x5ae8d0 },
  { id: 'sk_a_fr', cls: 'archer', tier: 'lt', ev: 'invite', name: 'พรานดวงดาว', fire: [0x5ae8d0, 0xfff2b0, 0xffffff], smoke: 0x0a2a2a, glow: 0x5ae8d0 },
  { id: 'sk_m_fr', cls: 'mage', tier: 'lt', ev: 'invite', name: 'จอมเวทดวงดาว', fire: [0x5ae8d0, 0xfff2b0, 0xffffff], smoke: 0x0a2a2a, glow: 0x5ae8d0 },
  { id: 'sk_t_fr', cls: 'cleric', tier: 'lt', ev: 'invite', name: 'ขุนพลดวงดาว', fire: [0x5ae8d0, 0xfff2b0, 0xffffff], smoke: 0x0a2a2a, glow: 0x5ae8d0 },
  // 🗡 (director 10 Dec) the assassin's free welcome skin (systems/assassin.ts) — never in a box
  { id: 'sk_n_wel', cls: 'assassin', tier: 'lt', ev: 'asn', name: 'นินจาจันทร์แดง', fire: [0xff2a3a, 0xffd0d8, 0xff7a3a], smoke: 0x1a0a10, glow: 0xff3a4a },
];
export const SKIN_BY_ID: Record<string, SkinDef> = Object.fromEntries(SKINS.map(s => [s.id, s]));
export const skinsOf = (cls: ClassId) => SKINS.filter(s => s.cls === cls);
/** what the skin box holds for a class during an event (theme): the event's own skins take their tier's place (🎄 Christmas:
 *  the usual Superlegend + the Christmas Limited); no theme = the usual skins only */
export function boxSkins(cls: ClassId, theme?: string | null): SkinDef[] {
  const own = skinsOf(cls), th = theme ? own.filter(k => k.ev === theme) : [];
  if (theme === 'xmas' && th.length) return th;   // (🎄 director 2 Dec: "only the Christmas skin in the box")
  return [...own.filter(k => !k.ev && !th.some(q => q.tier === k.tier)), ...th];
}
/** (director 24 Nov: "bigger than everyone else would not look good") skins are drawn on a 64 px canvas: shown at this scale the
 *  body is about 10% taller than a hero form (44 px) — it stands out a little, never towers */
export const SKIN_SCALE = 0.78;
export const SKIN_PLATE: Record<SkinTier, string> = { sl: 'SUPERLEGEND', lt: 'LIMITED' };
