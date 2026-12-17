// 🪽 Wings (director 14 Nov): a look worn on the back — the hero floats (legs still, the shadow stays on the ground) and
// walks a little faster. Three tiers: Legend (no aura), SL (a thin aura), Limited (a full aura with its own effect — the
// best looking; kept for OBT). Only from the 🎰 wing slot machine (systems/wings.ts). No chances are ever shown.
// Pictures: art-source/pixellab/wings → tools/build_wings.py → src/assets/td/wings/<id>.webp + wings.json.
export type WingTier = 'L' | 'SL' | 'X';
export type WingFx = 'none' | 'thin' | 'storm' | 'cosmos' | 'fallen' | 'naga' | 'garuda' | 'cash';
export interface WingDef { /** ⚔ the team dungeon's shard shop / team box only */ td?: boolean; /** 🤝 the invite reward only (never a box / wheel / shop) */ invite?: boolean; /** 🌋 a world boss grand prize only (never a box / wheel / shop / deed) */ wb?: boolean; id: string; name: string; tier: WingTier; /** aura / glow colour */ col: number; /** a second colour for the effect */ col2: number; fx: WingFx; /** 🎟 a season pass wing: never in the slot machine */ season?: boolean; /** 🎁 only from the Secret Box (never in the slot machine): a strong aura */ box?: boolean; /** its own walking speed (beats the tier's) */ speed?: number; /** 🛍 a promo wing: never in the slot machine */ promo?: boolean; /** drawn wider than other wings (×) */ wide?: number }
export const WINGS: WingDef[] = [
  { id: 'legend', name: 'ปีกนางฟ้าขาว', tier: 'L', col: 0xfff2c8, col2: 0xffd27a, fx: 'none' },
  { id: 'l_hawk', name: 'ปีกเหยี่ยวทอง', tier: 'L', col: 0xd8a060, col2: 0x8a5a2a, fx: 'none' },
  { id: 'l_fairy', name: 'ปีกผีเสื้อมรกต', tier: 'L', col: 0x5ae07a, col2: 0xffe07a, fx: 'none' },
  { id: 'l_bat', name: 'ปีกค้างคาวรัตติกาล', tier: 'L', col: 0x6a5a7a, col2: 0x2a2030, fx: 'none' },
  { id: 'l_leaf', name: 'ปีกใบไม้ร่วง', tier: 'L', col: 0xffa040, col2: 0x7aa040, fx: 'none' },
  { id: 'sl', name: 'ปีกเพลิงชาด', tier: 'SL', col: 0xff5a2a, col2: 0xffd040, fx: 'thin' },
  { id: 's_ice', name: 'ปีกผลึกน้ำแข็ง', tier: 'SL', col: 0x9ae8ff, col2: 0xffffff, fx: 'thin' },
  { id: 's_dragon', name: 'ปีกมังกรมรกต', tier: 'SL', col: 0x3ac0a0, col2: 0xffd060, fx: 'thin' },
  { id: 's_moon', name: 'ปีกแสงจันทร์', tier: 'SL', col: 0xd8c8ff, col2: 0xffffff, fx: 'thin' },
  { id: 's_gold', name: 'ปีกเกราะทองศักดิ์สิทธิ์', tier: 'SL', col: 0xffd84a, col2: 0xfff8d0, fx: 'thin' },
  { id: 'ltd', name: 'ปีกพายุอสนี', tier: 'X', col: 0x6a8aff, col2: 0x8af0ff, fx: 'storm' },
  { id: 'x_cosmos', name: 'ปีกจักรวาล', tier: 'X', col: 0xb06aff, col2: 0xff8ad8, fx: 'cosmos' },
  { id: 'x_fallen', name: 'ปีกเทวาตกสวรรค์', tier: 'X', col: 0xffffff, col2: 0x1a1020, fx: 'fallen' },
  // 🎁 Secret Box only (director 23 Nov: "like nobody else's" — Thai mythology), each with its own strong aura
  { id: 's_naga', name: 'ปีกนาคราช', tier: 'SL', col: 0x3ad8a0, col2: 0xffd84a, fx: 'naga', box: true },
  { id: 'x_garuda', name: 'ปีกพญาครุฑ', tier: 'X', col: 0xff5a2a, col2: 0xffd84a, fx: 'garuda', box: true },
  { id: 'x_lantern', name: 'ปีกโคมลอย 12.12', tier: 'X', col: 0xffa040, col2: 0xffd84a, fx: 'cash', promo: true, wide: 1.5 },   // (🛍 director 8 Dec: free with ฿299+ paid on 12 Dec; wider than every wing, banknote scraps fluttering down)
  { id: 'x_star', name: 'ปีกดาราสหาย', tier: 'X', col: 0x5ae8d0, col2: 0xffd84a, fx: 'cosmos', invite: true },   // (🤝 director 9 Dec: the invite reward at 3 friends — "the old one repeats, a new one")
  // 🌋 world boss grand prizes (director 10 Dec: "wings generated, never a repeat"): rank 1 Limited, ranks 2 / 3 SL
  // ⚔ the team dungeon (director 11 Dec): only from its shard shop / the team box — three stages, three colours
  { id: 'x_trio', name: 'ปีกสามสายสัมพันธ์', tier: 'X', col: 0x5ae8d0, col2: 0xb06aff, fx: 'cosmos', td: true, wide: 1.2 },
  { id: 'x_conq', name: 'ปีกดาบจักรพรรดิ', tier: 'X', col: 0xffb040, col2: 0xff3a2a, fx: 'garuda', wb: true, wide: 1.25 },
  { id: 's_veil', name: 'ปีกม่านทมิฬ', tier: 'SL', col: 0xb07aff, col2: 0xd8d8ff, fx: 'thin', wb: true },
  { id: 's_bone', name: 'ปีกกระดูกวิญญาณ', tier: 'SL', col: 0x5ae8b0, col2: 0xe8e0c8, fx: 'thin', wb: true },
  { id: 'x_time', name: 'ปีกนาฬิกาทราย', tier: 'X', col: 0xffd27a, col2: 0x9ad8ff, fx: 'thin', season: true, speed: 1.15 },   // (🎟 season 1 pass, level 50 — director 22 Nov: faster than every other wing)
];
export const WING_BY_ID: Record<string, WingDef> = Object.fromEntries(WINGS.map(w => [w.id, w]));
/** walking faster with the wings out (not on a mount — a mount uses its own speed): Legend 3%, SL 5%, Limited 10% (director) */
export const WING_SPEED: Record<WingTier, number> = { L: 1.03, SL: 1.05, X: 1.1 };
/** a wing's walking speed (its own, else its tier's) */
export const wingSpeed = (w: Pick<WingDef, 'tier' | 'speed'>) => w.speed ?? WING_SPEED[w.tier];
export const TIER_NAME: Record<WingTier, string> = { L: 'Legend', SL: 'SL', X: 'Limited' };
export const TIER_COL: Record<WingTier, number> = { L: 0xffa53a, SL: 0xff4a5a, X: 0xb06aff };
/** how high a winged hero floats (px) */
export const WING_LIFT = 9;
