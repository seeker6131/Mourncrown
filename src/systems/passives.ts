// ⭐ Passive skills (director 23 Nov: "add passive skills to spend skill points on — points pile up"). Four for each class,
// always on, 10 levels each; a level costs more points the higher it goes (1,1,1,2,2,2,3,3,3,4 = 22 a passive, 88 for all
// four) — a real use for the points the active skills (max 10) leave over. They stay through a form change (the active
// skills' points come back then, these do not need to). Only fighting stats: no gold / EXP / drop bonus (no inflation).
import type { GameState } from '../core/state';
import type { ClassId } from '../data/classes';
import { UND_INV_MS, undCdMs } from './assassin';

export type PStat = 'atk' | 'matk' | 'def' | 'hp' | 'mp' | 'crit' | 'aspd' | 'leech' | 'dbl' | 'critDmg';
export interface PassiveDef { id: string; cls: ClassId; icon: string; name: string; stat: PStat; /** per level: % (atk/matk/def/hp/mp/aspd), points of % (crit/leech/evade/dbl) */ per: number; desc: string }
export const PASSIVE_MAX = 10;
/** points for the level after `lv` (lv 0 → 1 costs 1 … lv 9 → 10 costs 4) */
export const passiveCost = (lv: number) => lv < 3 ? 1 : lv < 6 ? 2 : lv < 9 ? 3 : 4;

export const PASSIVES: PassiveDef[] = [
  { id: 'ps_might', cls: 'sword', icon: '⚔', name: 'พลังดาบ', stat: 'atk', per: 1.5, desc: 'พลังโจมตี' },
  { id: 'ps_edge', cls: 'sword', icon: '🗡', name: 'คมดาบ', stat: 'crit', per: 0.8, desc: 'โอกาสคริติคอล' },
  { id: 'ps_blood', cls: 'sword', icon: '🩸', name: 'กระหายเลือด', stat: 'leech', per: 0.6, desc: 'ดูดเลือด' },
  { id: 'ps_body', cls: 'sword', icon: '💪', name: 'ร่างเหล็ก', stat: 'hp', per: 2, desc: 'เลือดสูงสุด' },
  { id: 'pa_eye', cls: 'archer', icon: '🎯', name: 'ตาเหยี่ยว', stat: 'crit', per: 1, desc: 'โอกาสคริติคอล' },
  { id: 'pa_quick', cls: 'archer', icon: '🏹', name: 'ปล่อยลูกไว', stat: 'aspd', per: 1.5, desc: 'ความเร็วโจมตี' },
  { id: 'pa_draw', cls: 'archer', icon: '💥', name: 'แรงน้าว', stat: 'atk', per: 1.2, desc: 'พลังโจมตี' },
  { id: 'pa_wind', cls: 'archer', icon: '🏹', name: 'ยิงเบิ้ล', stat: 'dbl', per: 1.5, desc: 'โอกาสยิงเบิ้ล' },   // (director 27 Nov: was ฝีเท้าลม / dodge — a second arrow on a normal shot; same id so the points stay)
  { id: 'pm_arcane', cls: 'mage', icon: '🔮', name: 'พลังเวท', stat: 'matk', per: 1.5, desc: 'พลังเวท' },
  { id: 'pm_focus', cls: 'mage', icon: '✨', name: 'สมาธิ', stat: 'crit', per: 0.8, desc: 'โอกาสคริติคอล' },
  { id: 'pm_mana', cls: 'mage', icon: '💧', name: 'ธารมานา', stat: 'mp', per: 4, desc: 'มานาสูงสุด' },
  { id: 'pm_ward', cls: 'mage', icon: '🛡', name: 'เกราะเวท', stat: 'def', per: 1.5, desc: 'พลังป้องกัน' },
  // 🗡 the assassin (director 10 Dec)
  { id: 'pn_blade', cls: 'assassin', icon: '🗡', name: 'คมมีดเงา', stat: 'atk', per: 1.4, desc: 'พลังโจมตี' },
  { id: 'pn_vital', cls: 'assassin', icon: '🎯', name: 'จุดตาย', stat: 'crit', per: 0.9, desc: 'โอกาสคริติคอล' },
  { id: 'pn_swift', cls: 'assassin', icon: '💨', name: 'ฝีมือว่องไว', stat: 'aspd', per: 1.5, desc: 'ความเร็วโจมตี' },
  { id: 'pn_shadow', cls: 'assassin', icon: '👤', name: 'กายเงา', stat: 'critDmg', per: 1, desc: 'ติดคริแล้วแรงขึ้น' },   // (director 16 Dec: damage only — players: HP on a damage class is useless vs the world boss / PvP (% of max HP))
  { id: 'pt_iron', cls: 'cleric', icon: '🛡', name: 'ผิวเหล็ก', stat: 'def', per: 2, desc: 'พลังป้องกัน' },
  { id: 'pt_vital', cls: 'cleric', icon: '❤', name: 'พลังชีวิต', stat: 'hp', per: 2.5, desc: 'เลือดสูงสุด' },
  { id: 'pt_wrath', cls: 'cleric', icon: '🔨', name: 'โทสะ', stat: 'atk', per: 1.5, desc: 'พลังโจมตี' },
  { id: 'pt_drain', cls: 'cleric', icon: '🩸', name: 'เลือดลม', stat: 'leech', per: 0.5, desc: 'ดูดเลือด' },
];
// 🌟 Form passives (director 29 Nov: "skills for every class line and every form — players must feel stronger for real, see
// the numbers, but the levels must not come fast"). One per form 2-5 (tier 1-4): unlocked with gold once the hero has
// reached that form, then 10 levels with skill points. Each shows its numbers and a word over the hero when it fires.
// Points: one extra point a level (stats.ts EXTRA_PTS) so every skill and passive can be full at Lv100, not before.
export type FStat = 'lowAtk' | 'pierce' | 'killShield' | 'critDmg' | 'dr' | 'undying' | 'bossDmg' | 'chain' | 'cdr' | 'echo' | 'manaShield' | 'regen' | 'thorns' | 'guard' | 'judge';
export interface FormPassiveDef { id: string; cls: ClassId; tier: 1 | 2 | 3 | 4; icon: string; name: string; eff: [FStat, number][]; desc: (lv: number) => string; /** the key number at a level (the short next-level line) */ val: (lv: number) => string }
const r1 = (v: number) => Math.round(v * 10) / 10;
export const FORM_PASSIVES: FormPassiveDef[] = [
  { id: 'ps_fury', cls: 'sword', tier: 1, icon: '🔥', name: 'เลือดเดือด', eff: [['lowAtk', 2]], desc: lv => `เลือดเหลือไม่ถึงครึ่ง: ตีแรงขึ้น ${r1(lv * 2)}% ทั้งตีธรรมดาและสกิล`, val: lv => `${r1(lv * 2)}%` },
  { id: 'ps_pierce', cls: 'sword', tier: 2, icon: '🗡', name: 'ทะลวงเกราะ', eff: [['pierce', 3]], desc: lv => `ทุกการโจมตีทะลุเกราะมอน ${r1(lv * 3)}% (มอนเกราะหนา บอส ยิ่งเห็นผล)`, val: lv => `${r1(lv * 3)}%` },
  { id: 'ps_bshield', cls: 'sword', tier: 3, icon: '🩸', name: 'โล่โลหิต', eff: [['killShield', 1]], desc: lv => `ฆ่ามอน 1 ตัว ได้โล่กันดาเมจ ${r1(lv)}% ของเลือดสูงสุด อยู่ 5 วินาที`, val: lv => `${r1(lv)}%` },
  { id: 'ps_exec', cls: 'sword', tier: 4, icon: '💀', name: 'เพชฌฆาต', eff: [['critDmg', 4]], desc: lv => `ติดคริแล้วแรงขึ้นอีก ${r1(lv * 4)}%`, val: lv => `${r1(lv * 4)}%` },
  { id: 'pa_windstep', cls: 'archer', tier: 1, icon: '🪶', name: 'ฝีเท้าลม', eff: [['dr', 1]], desc: lv => `โดนตีเบาลง ${r1(lv)}% ทุกการโจมตี (มอน บอส PvP)`, val: lv => `${r1(lv)}%` },   // (director 16 Dec: dodge out of the game — every hit lands softer instead)
  { id: 'pa_lock', cls: 'archer', tier: 2, icon: '🎯', name: 'ล็อกเป้า', eff: [['bossDmg', 3]], desc: lv => `ตีบอส บอสเร่ร่อน และมอนทอง แรงขึ้น ${r1(lv * 3)}%`, val: lv => `${r1(lv * 3)}%` },
  { id: 'pa_chain', cls: 'archer', tier: 3, icon: '⚡', name: 'ธนูลูกโซ่', eff: [['chain', 3]], desc: lv => `ยิงธรรมดา มีโอกาส ${r1(lv * 3)}% ที่ลูกธนูเด้งต่อไปโดนมอนข้างๆ ได้ถึง 3 ตัว (แรง 50% / 35% / 25%)`, val: lv => `${r1(lv * 3)}%` },   // (director 2 Dec: 20% → 30% at Lv10)
  { id: 'pa_deadly', cls: 'archer', tier: 4, icon: '☠', name: 'จุดตาย', eff: [['critDmg', 4]], desc: lv => `ติดคริแล้วแรงขึ้นอีก ${r1(lv * 4)}%`, val: lv => `${r1(lv * 4)}%` },
  // 🗡 the assassin (director 10 Dec): dodge → crit damage → armour piercing → the boss killer
  { id: 'pn_step', cls: 'assassin', tier: 1, icon: '👣', name: 'เงาอมตะ', eff: [['undying', 1]], desc: lv => `โดนตีจนเลือดจะหมด: ไม่ตาย เหลือเลือด 1 อมตะ ${UND_INV_MS / 1000} วินาที แล้วหายตัวทันที • ใช้ได้ทุก ${undCdMs(lv) / 1000} วินาที (PvP นานเป็น 2 เท่า)`, val: lv => `${undCdMs(lv) / 1000} วิ` },   // (director 16 Dec: dodge out — a cheat-death that really saves)
  { id: 'pn_vein', cls: 'assassin', tier: 2, icon: '🩸', name: 'กรีดเส้นเลือด', eff: [['critDmg', 3]], desc: lv => `ติดคริแล้วแรงขึ้นอีก ${r1(lv * 3)}%`, val: lv => `${r1(lv * 3)}%` },
  { id: 'pn_pierce', cls: 'assassin', tier: 3, icon: '🔪', name: 'แทงทะลุเกราะ', eff: [['pierce', 3]], desc: lv => `ทุกการโจมตีทะลุเกราะมอน ${r1(lv * 3)}%`, val: lv => `${r1(lv * 3)}%` },
  { id: 'pn_reaper', cls: 'assassin', tier: 4, icon: '☠', name: 'นักล่าเทพ', eff: [['bossDmg', 3], ['critDmg', 2]], desc: lv => `ตีบอสแรงขึ้น ${r1(lv * 3)}% และติดคริแรงขึ้นอีก ${r1(lv * 2)}%`, val: lv => `${r1(lv * 3)}%` },
  { id: 'pm_flow', cls: 'mage', tier: 1, icon: '⏳', name: 'วงจรมานา', eff: [['cdr', 1.5]], desc: lv => `สกิลกดใช้ทุกอัน คูลดาวน์สั้นลง ${r1(lv * 1.5)}% (กดได้ถี่ขึ้น)`, val: lv => `${r1(lv * 1.5)}%` },
  { id: 'pm_echo', cls: 'mage', tier: 2, icon: '🔁', name: 'เวทสะท้อน', eff: [['echo', 2]], desc: lv => `ใช้สกิลโจมตี มีโอกาส ${r1(lv * 2)}% ที่สกิลออกซ้ำอีกรอบทันที ไม่เสีย MP`, val: lv => `${r1(lv * 2)}%` },
  // (director 7 Dec — players: "the mana shield eats the mana, everyone turns it off"; the mage gets the crit damage the sword /
  //  archer have at this form — the same id, so the levels put in stay)
  { id: 'pm_mshield', cls: 'mage', tier: 3, icon: '💥', name: 'มนตร์ทำลายล้าง', eff: [['critDmg', 4]], desc: lv => `ติดคริแล้วแรงขึ้นอีก ${r1(lv * 4)}%`, val: lv => `${r1(lv * 4)}%` },
  { id: 'pm_rift', cls: 'mage', tier: 4, icon: '🌀', name: 'ทะลวงมิติ', eff: [['pierce', 3], ['bossDmg', 1]], desc: lv => `ทุกการโจมตีทะลุเกราะมอน ${r1(lv * 3)}% และตีบอส / มอนทองแรงขึ้น ${r1(lv * 1)}%`, val: lv => `${r1(lv * 3)}% / ${r1(lv * 1)}%` },   // (director 15 Dec "the mage is too strong at the boss": boss extra 30% → 10% — it already pierces 30%)   // (director 7 Dec: as the archer's ล็อกเป้า — 30% at Lv10)
  { id: 'pt_faith', cls: 'cleric', tier: 1, icon: '✚', name: 'ใจศรัทธา', eff: [['regen', 0.2]], desc: lv => `ระหว่างสู้ ฟื้นเลือด ${r1(lv * 0.2)}% ของเลือดสูงสุด ทุก 1 วินาที`, val: lv => `${r1(lv * 0.2)}%/วิ` },
  { id: 'pt_thorns', cls: 'cleric', tier: 2, icon: '🌵', name: 'สะท้อนบาป', eff: [['thorns', 4]], desc: lv => `โดนมอนตี: สะท้อนดาเมจกลับใส่มอนตัวนั้น ${r1(lv * 4)}% ของดาเมจที่โดน`, val: lv => `${r1(lv * 4)}%` },
  { id: 'pt_guard', cls: 'cleric', tier: 3, icon: '👼', name: 'พรคุ้มภัย', eff: [['guard', 2]], desc: lv => `โดนตีจนเลือดหมด: ไม่ตาย ฟื้นเลือดทันที ${r1(lv * 2)}% (1 ครั้ง ทุก 60 วินาที)`, val: lv => `${r1(lv * 2)}%` },
  { id: 'pt_judge', cls: 'cleric', tier: 4, icon: '🔨', name: 'ค้อนพิพากษา', eff: [['judge', 1.5], ['bossDmg', 5]], desc: lv => `ตีธรรมดา มีโอกาส ${r1(lv * 1.5)}% ระเบิดแสงรอบตัว โดนมอนทุกตัวรอบๆ แรง 150% ของ ATK และตีบอส / มอนทองแรงขึ้น ${r1(lv * 5)}%`, val: lv => `${r1(lv * 1.5)}% / ${r1(lv * 5)}%` },   // (15 Dec: boss extra 30% → 50% — the hammer was the weakest at the boss)   // (director 7 Dec: the hammer smashes bosses — the same boss damage as the archer / mage form 5)
];
export const FORM_PASSIVE_BY_ID: Record<string, FormPassiveDef> = Object.fromEntries(FORM_PASSIVES.map(p => [p.id, p]));
/** the gold that unlocks the passive of form 2 / 3 / 4 / 5 (tier 1-4) */
export const FORM_PASSIVE_GOLD = [0, 500, 1000, 1500, 2000];
/** points for the level after `lv` (22 a passive, the same as the class passives — all of it full right at Lv100) */
export const fpCost = (lv: number) => [1, 1, 1, 2, 2, 2, 3, 3, 3, 4][lv] ?? 99;
type FS = GameState & { passive?: Record<string, number>; pUnl?: string[] };
export const fpUnlocked = (s: GameState, id: string) => !!(s as FS).pUnl?.includes(id);
/** the level that works now: its class, the form reached, unlocked */
export function fpLv(s: GameState, id: string) {
  const p = FORM_PASSIVE_BY_ID[id]; if (!p || p.cls !== s.cls || (s.tier ?? 0) < p.tier || !fpUnlocked(s, id)) return 0;
  return Math.max(0, Math.min(PASSIVE_MAX, Math.floor((s as FS).passive?.[id] ?? 0)));
}
/** all the form passive levels that work now (the power score) */
export const fpLevels = (s: GameState) => FORM_PASSIVES.reduce((a, p) => a + fpLv(s, p.id), 0);
export const classFormPassives = (cls: ClassId) => FORM_PASSIVES.filter(p => p.cls === cls);
/** what the form passives add (per FStat: % / points of %) */
export function formBonus(s: GameState): Record<FStat, number> {
  const out = { lowAtk: 0, pierce: 0, killShield: 0, critDmg: 0, dr: 0, undying: 0, bossDmg: 0, chain: 0, cdr: 0, echo: 0, manaShield: 0, regen: 0, thorns: 0, guard: 0, judge: 0 } as Record<FStat, number>;
  for (const p of classFormPassives(s.cls)) { const lv = fpLv(s, p.id); if (lv) for (const [k, v] of p.eff) out[k] += lv * v; }
  return out;
}
/** (server) unlock with gold: own class, form reached */
export function unlockFormPassive(s: GameState, id: string): { ok: true; gold: number } | { refused: string } {
  const p = FORM_PASSIVE_BY_ID[id]; if (!p || p.cls !== s.cls) return { refused: 'bad' };
  if ((s.tier ?? 0) < p.tier) return { refused: 'form' };
  if (fpUnlocked(s, id)) return { refused: 'have' };
  const gold = FORM_PASSIVE_GOLD[p.tier]; if (s.gold < gold) return { refused: 'gold' };
  s.gold -= gold; ((s as FS).pUnl ??= []).push(id);
  return { ok: true, gold };
}
export const PASSIVE_BY_ID: Record<string, PassiveDef> = Object.fromEntries(PASSIVES.map(p => [p.id, p]));
export const classPassives = (cls: ClassId) => PASSIVES.filter(p => p.cls === cls);

type PS = GameState & { passive?: Record<string, number> };
export const passiveLv = (s: GameState, id: string) => Math.max(0, Math.min(PASSIVE_MAX, Math.floor((s as PS).passive?.[id] ?? 0)));
/** what the hero's passives add (only its own class's count) */
export function passiveBonus(s: GameState): Record<PStat, number> {
  const out: Record<PStat, number> = { atk: 0, matk: 0, def: 0, hp: 0, mp: 0, crit: 0, aspd: 0, leech: 0, dbl: 0, critDmg: 0 };
  for (const p of classPassives(s.cls)) out[p.stat] += passiveLv(s, p.id) * p.per;
  return out;
}
/** (server) one level up: its own class, below the top, enough points */
export function upPassive(s: GameState, id: string): boolean {
  const fp = FORM_PASSIVE_BY_ID[id];
  if (fp) {   // (🌟 a form passive: unlocked and its form reached)
    if (fp.cls !== s.cls || (s.tier ?? 0) < fp.tier || !fpUnlocked(s, id)) return false;
    const lv = fpLv(s, id), cost = fpCost(lv);
    if (lv >= PASSIVE_MAX || (s.skillPts ?? 0) < cost) return false;
    s.skillPts -= cost; ((s as PS).passive ??= {})[id] = lv + 1;
    return true;
  }
  const p = PASSIVE_BY_ID[id]; if (!p || p.cls !== s.cls) return false;
  const lv = passiveLv(s, id), cost = passiveCost(lv);
  if (lv >= PASSIVE_MAX || (s.skillPts ?? 0) < cost) return false;
  s.skillPts -= cost; ((s as PS).passive ??= {})[id] = lv + 1;
  return true;
}
/** 🔄 (director 23 Nov) every point back — the form's skills and the passives: the first time free (the skill balance
 *  change of 23 Nov), then gold by level (a gold sink, never diamonds) */
export const RESET_GOLD_PER_LV = 300;
/** (director 29 Nov: "one free reset for everyone after the update" — the form passives came) */
export const FREE_RESET_V = 3;   // (director 4 Dec: one more free reset for everyone)
export const resetCost = (s: GameState) => { const r = s as PS & { spReset?: number; spFreeV?: number }; return (r.spReset ?? 0) > 0 && (r.spFreeV ?? 0) >= FREE_RESET_V ? s.level * RESET_GOLD_PER_LV : 0; };
/** the class a passive id belongs to (a class passive or a form passive) */
export const passiveCls = (id: string): string | undefined => PASSIVE_BY_ID[id]?.cls ?? FORM_PASSIVE_BY_ID[id]?.cls;
/** 🐞 (30 Nov) the passive levels were one map for the whole account (not in chars.ts CHAR_KEYS): a points reset on one
 *  character took back the points another character (another class) had put in. Once per account: each class's levels go
 *  to the character of that class (no account had two of one class — checked in D1), the rest stay with the one played. */
export function splitPassives(s: GameState) {
  const p = s as PS & { pSplit?: number; alts?: Record<string, Record<string, unknown>> };
  if (p.pSplit) return;
  p.pSplit = 1;
  const all = p.passive ?? {}, alts = Object.values(p.alts ?? {}); if (!alts.length) return;
  const mine: Record<string, number> = {};
  for (const [id, lv] of Object.entries(all)) {
    const c = passiveCls(id), alt = c && c !== s.cls ? alts.find(a => a.cls === c) : undefined;
    if (alt) ((alt.passive ??= {}) as Record<string, number>)[id] = lv; else mine[id] = lv;
  }
  p.passive = mine;
}
/** points this character put in: its active skills and its own class's passives */
export function pointsSpent(s: GameState) {
  const act = Object.values(s.skillLv ?? {}).reduce((a, lv) => a + Math.max(0, (Number(lv) || 1) - 1), 0);
  let pas = 0; for (const [id, lv0] of Object.entries((s as PS).passive ?? {})) { const f = !!FORM_PASSIVE_BY_ID[id]; if (!PASSIVE_BY_ID[id] && !f) continue; if (passiveCls(id) !== s.cls) continue; for (let l = 0; l < Math.min(PASSIVE_MAX, Number(lv0) || 0); l++) pas += f ? fpCost(l) : passiveCost(l); }
  return act + pas;
}
/** take back this character's own class passives (others' stay — see splitPassives) */
export function clearOwnPassives(s: GameState) { (s as PS).passive = Object.fromEntries(Object.entries((s as PS).passive ?? {}).filter(([id]) => passiveCls(id) !== s.cls)); }
export function resetPoints(s: GameState): { ok: true; back: number; gold: number } | { refused: string } {
  splitPassives(s);
  const back = pointsSpent(s); if (!back) return { refused: 'none' };
  const gold = resetCost(s); if (s.gold < gold) return { refused: 'gold' };
  s.gold -= gold; s.skillLv = {}; clearOwnPassives(s); /* (an empty field, not a deleted one: a deleted field never reached the game, which kept showing MAX — 24 Nov) */ s.skillPts = (s.skillPts ?? 0) + back;
  const r = s as PS & { spReset?: number; spFreeV?: number }; r.spReset = (r.spReset ?? 0) + 1; r.spFreeV = FREE_RESET_V;   // (the unlocks with gold stay)
  return { ok: true, back, gold };
}
/** the text of one passive's effect at a level */
export const passiveText = (p: PassiveDef, lv: number) => `${p.desc} +${Math.round(lv * p.per * 10) / 10}%`;
