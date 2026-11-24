// 💎 Gacha hero skins (director 24 Nov: two per class — a Superlegend and a Limited; "very beautiful, burning fire, aura,
// dark black smoke, looks rare, a Superlegend / Limited plate under the feet"). A skin replaces how the hero looks in every
// form of its class; it gives no power (looks only). Art: tools/gen_skins.py → tools/reimport_chars.py <key>.
// Effects are drawn by the game on top (src/world/skinFx.ts), never inside the frames.
import type { ClassId } from './classes';

export type SkinTier = 'sl' | 'lt';
export interface SkinDef { id: string; cls: ClassId; tier: SkinTier; name: string; /** fire / spark colours */ fire: number[]; /** smoke colour */ smoke: number; /** glow under the feet */ glow: number }
export const SKINS: SkinDef[] = [
  { id: 'sk_s_sl', cls: 'sword', tier: 'sl', name: 'อัศวินมังกรเพลิง', fire: [0xff6a1a, 0xffc04a, 0xff3a10], smoke: 0x2e2026, glow: 0xff5a1a },
  { id: 'sk_s_lt', cls: 'sword', tier: 'lt', name: 'จักรพรรดิราตรี', fire: [0xb070ff, 0xe0b0ff, 0x7030ff], smoke: 0x261c36, glow: 0x9a50ff },
  { id: 'sk_a_sl', cls: 'archer', tier: 'sl', name: 'พรานจันทร์เงิน', fire: [0xbfe8ff, 0xffffff, 0x7ac8ff], smoke: 0x1e2a34, glow: 0x9ad8ff },
  { id: 'sk_a_lt', cls: 'archer', tier: 'lt', name: 'ธนูอสนีบาต', fire: [0x6ab8ff, 0xffe27a, 0x3a7aff], smoke: 0x1c2236, glow: 0x5aa8ff },
  { id: 'sk_m_sl', cls: 'mage', tier: 'sl', name: 'จอมเวทน้ำแข็ง', fire: [0x9ae8ff, 0xe8fbff, 0x5ac0ff], smoke: 0x1c2a36, glow: 0x8ae0ff },
  { id: 'sk_m_lt', cls: 'mage', tier: 'lt', name: 'ปราชญ์ดาราทอง', fire: [0xffd84a, 0xfff0b0, 0xc080ff], smoke: 0x2a1e36, glow: 0xffd060 },
  { id: 'sk_t_sl', cls: 'cleric', tier: 'sl', name: 'ป้อมศิลา', fire: [0xff8a3a, 0xffc070, 0xd05a20], smoke: 0x2e2a22, glow: 0xff9040 },
  { id: 'sk_t_lt', cls: 'cleric', tier: 'lt', name: 'เทพเกราะทอง', fire: [0xffe27a, 0xffffff, 0xffb030], smoke: 0x2e2a20, glow: 0xffe08a },
];
export const SKIN_BY_ID: Record<string, SkinDef> = Object.fromEntries(SKINS.map(s => [s.id, s]));
export const skinsOf = (cls: ClassId) => SKINS.filter(s => s.cls === cls);
/** (director 24 Nov: "bigger than everyone else would not look good") skins are drawn on a 64 px canvas: shown at this scale the
 *  body is about 10% taller than a hero form (44 px) — it stands out a little, never towers */
export const SKIN_SCALE = 0.78;
export const SKIN_PLATE: Record<SkinTier, string> = { sl: 'SUPERLEGEND', lt: 'LIMITED' };
