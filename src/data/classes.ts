// Character classes: villager (form 1) -> class (form 2, Lv5) -> advanced (form 3, Lv20) -> master (form 4, Lv35).
// Each form has its own unique 3 skills (they REPLACE the previous form's skills).
export type ClassId = 'novice' | 'sword' | 'archer' | 'mage' | 'cleric' | 'assassin';

export interface ClassDef {
  id: ClassId;
  forms: string[];       // names per tier (index 1..3 used for classes, 0 for villager)
  codes: string[];       // art codes per tier (src/assets/forms)
  desc: string;
  ranged: false | 'arrow' | 'orb';
  bonus: { atk?: number; matk?: number; hp?: number; def?: number; crit?: number; aspd?: number; /** 🗡 % crit damage */ critDmg?: number; /** points of % dodge */ evade?: number; /** points of % life steal */ leech?: number; /** % move speed */ move?: number; /** % EXP */ exp?: number }; // % per tier (a minus = less)
  skills: string[][];    // skills per tier
  cloth: { h: number; s: number; v: number } | null; // fallback tunic recolour (HSV)
}

/** Level needed for each form. */
/** Level needed for each form (long-term game: level cap 100, then endless 'transcend' stars). */
export const FORM_LEVEL = [1, 10, 40, 80, 100];
/** ⚖ (director 15 Dec: "buff every hero to hit the same — no one better than anyone; the assassin hits hardest but is the
 *  thinnest") ×ATK/MATK by form (index = tier): sword / archer / mage / hammer even out on (one target + a pack of 5) / 2 to the
 *  best of them, never above 92% of the assassin's — measured in tests/classBalance.test.ts */
export const CLS_DMG_K: Partial<Record<string, number[]>> = {
  archer: [1, 1.1, 1.2, 1.18, 1],
  mage: [1, 1.2, 1.31, 1.23, 1.15],   // (15 Dec: the class bonus 25 → 14 a form — forms 2-4 kept where they were, form 5 measured with real gear: tests/gearBalance.test.ts)
  cleric: [1, 1.58, 1.45, 1.25, 1.8],
};   // (form 5, the god-like set, at Lv100 — director 22 Nov)
/** ⚖ (director 15 Dec: "the numbers shown must be 100% true") a class's real bonus at a form (tf 1-4 = forms 2-5), as % — the
 *  per-form bonus × the class's damage factor (CLS_DMG_K), so the picker / wiki show what derive() really gives */
export function classBonusAt(cls: string, tf: number): Record<string, number> {
  const b = (CLASSES as Record<string, { bonus: Record<string, number | undefined> }>)[cls]?.bonus ?? {}, ck = CLS_DMG_K[cls]?.[tf] ?? 1, o: Record<string, number> = {};
  for (const [k, v] of Object.entries(b)) if (v) o[k] = k === 'atk' || k === 'matk' ? Math.round((ck * (1 + v * tf / 100) - 1) * 100) : Math.round(v * tf * 10) / 10;
  for (const k of ['atk', 'matk']) if (o[k] === undefined && ck !== 1) o[k] = Math.round((ck - 1) * 100);
  return o;
}

export const CLASSES: Record<ClassId, ClassDef> = {
  novice: { id: 'novice', forms: ['ชาวบ้าน'], codes: ['V0'], desc: 'ชาวบ้านธรรมดากับดาบไม้', ranged: false, bonus: {}, skills: [['v_bash']], cloth: { h: 0.08, s: 0.45, v: 0.85 } },
  sword: { id: 'sword', forms: ['', 'นักดาบ', 'อัศวิน', 'ลอร์ดอัศวิน', 'เทพสงครามสวรรค์'], codes: ['V0', 'S2', 'S3', 'S4', 'S5'], desc: 'สายประชิดล้วน ฟันหนัก พุ่งชน ไม่มีเวท', ranged: false, bonus: { atk: 14, hp: 12 },
    skills: [[], ['s2_cleave', 's2_whirl', 's2_guard'], ['s3_charge', 's3_crusade', 's3_valor', 's3_pounce'], ['s4_judgment', 's4_blades', 's4_aegis', 's4_execute'], ['s5_heaven', 's5_storm', 's5_wings', 's5_blades']], cloth: null },
  archer: { id: 'archer', forms: ['', 'นักธนู', 'พรานป่า', 'เรนเจอร์ราชันย์', 'เทพธนูนภา'], codes: ['V0', 'A2', 'A3', 'A4', 'A5'], desc: 'สายระยะไกล ยิงไว คริติคอลสูง', ranged: 'arrow', bonus: { atk: 10, crit: 6, aspd: 12 },
    skills: [[], ['a2_double', 'a2_fan', 'a2_focus'], ['a3_pierce', 'a3_rain', 'a3_trap', 'a3_snare'], ['a4_spirit', 'a4_storm', 'a4_wind', 'a4_leap'], ['a5_sky', 'a5_star', 'a5_gale', 'a5_hunt']], cloth: { h: 0.3, s: 0.6, v: 0.8 } },
  mage: { id: 'mage', forms: ['', 'จอมเวท', 'ปราชญ์เวท', 'อาร์คเมจทมิฬ', 'เทพแห่งดวงดาว'], codes: ['V0', 'M2', 'M3', 'M4', 'M5'], desc: 'สายเวท ระเบิดวงกว้าง พลังเวทสูงมาก แต่ตัวบาง', ranged: 'orb', bonus: { matk: 14 },   // (director 15 Dec: 25 → 14 a form, as the sword's ATK — +100% at form 5 against the sword's +56%)
    skills: [[], ['m2_bolt', 'm2_fire', 'm2_heal'], ['m3_chain', 'm3_arcane', 'm3_volley', 'm3_frost'], ['m4_meteor', 'm4_void', 'm4_dread', 'm4_hole'], ['m5_comet', 'm5_galaxy', 'm5_nova', 'm5_freeze']], cloth: { h: 0.76, s: 0.55, v: 0.75 } },
  // id kept as 'cleric' for save compatibility; the class is the Tank line.
  cleric: { id: 'cleric', forms: ['', 'ผู้พิทักษ์', 'อัศวินเหล็กกล้า', 'ป้อมปราการมนุษย์', 'เทพผู้พิทักษ์'], codes: ['V0', 'T2', 'T3', 'T4', 'T5'], desc: 'สายแทงค์ เลือดหนามาก เกราะหนา ฟื้นตัวเองได้', ranged: false, bonus: { atk: 6, hp: 30, def: 20 },
    skills: [[], ['t2_slam', 't2_wall', 't2_recover'], ['t3_quake', 't3_ram', 't3_bulwark', 't3_chain', 't_pheal'], ['t4_titan', 't4_fortress', 't4_lion', 't4_stun', 't_pheal'], ['t5_wrath', 't5_sanct', 't5_judge', 't5_pull', 't_pheal']], cloth: { h: 0.0, s: 0.05, v: 0.7 } },
  // 🗡 (director 10 Dec: "very strong, the hardest hits, fast, vanishes, dodges, brutal crits — paper thin; with a tank in the party
  //  it gets sturdier; farms fast, EXP fast") the single-target damage line: high ATK / crit / crit damage / speed / dodge, the least HP
  //  and DEF of all (minus per form), its own EXP bonus. Stealth skills (kind 'stealth'), the shadow step after a kill (tdCombat),
  //  a tank near in the party = sturdier (stats.ts ASN_TANK).
  assassin: { id: 'assassin', forms: ['', 'นักฆ่า', 'เงาสังหาร', 'จอมนักฆ่าราตรี', 'เทพเงามรณะ'], codes: ['V0', 'N2', 'N3', 'N4', 'N5'], desc: 'สายนักฆ่า ดาเมจเป้าเดียวแรงที่สุด คริโหด หายตัวได้ ไม่ตายง่าย (เงาอมตะ) ฟาร์มไว EXP ไว • แทงข้างหลังแรงขึ้น เลือดไหลดูดเลือดกลับ ตราเงาระเบิด ประหารศัตรูเลือดต่ำ แต่ตัวบางที่สุด (ปาร์ตี้กับสายแทงค์จะถึกขึ้น)', ranged: false,
    bonus: { atk: 15, crit: 7, aspd: 12, hp: -6, def: -6, critDmg: 8, leech: 1.5, exp: 5 },   // (director 16 Dec: dodge out of the game — the 2% a form went; เงาอมตะ / กายเงา keep it alive, still the thinnest)   // (director 10 Dec: "more life steal"; move dropped — the walk never used it, the stats window showed a false number)
    skills: [[], ['n2_stab', 'n2_flurry', 'n2_vanish'], ['n3_blink', 'n3_lotus', 'n3_mark', 'n3_vanish'], ['n4_rend', 'n4_storm', 'n4_execute', 'n4_vanish'], ['n5_reaper', 'n5_lotus', 'n5_doom', 'n5_vanish']], cloth: { h: 0.75, s: 0.3, v: 0.35 } },
};

/** Skills of the current form only (each form has its own set). */
export function classSkills(cls: ClassId, tier: number): string[] {
  if (tier <= 0) return [...CLASSES.novice.skills[0]];
  const c = CLASSES[cls];
  return [...(c.skills[Math.min(tier, c.skills.length - 1)] ?? c.skills[0])];
}

export function formName(cls: ClassId, tier: number) { return cls === 'novice' || tier === 0 ? 'ชาวบ้าน' : CLASSES[cls].forms[tier]; }
export function formCode(cls: ClassId, tier: number) { return tier === 0 ? 'V0' : CLASSES[cls].codes[tier]; }

/** Every playable form for the test switcher. */
export const ALL_FORMS: { cls: ClassId; tier: number }[] = [
  { cls: 'novice', tier: 0 },
  ...(['sword', 'archer', 'mage', 'cleric', 'assassin'] as ClassId[]).flatMap(cls => [1, 2, 3, 4].map(tier => ({ cls, tier }))),
];
