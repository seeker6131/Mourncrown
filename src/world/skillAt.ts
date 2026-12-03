// Where each skill's designed PixelLab effect (fx_sk_<id>) plays, and the 4th / 5th-form finishers' big effects — shared by
// the hero's own casts (world/tdCombat.ts) and other players' casts seen on a boss map (world/others.ts, director 29 Nov).
/** hero = on the caster · front = just ahead of them · land = where a dash / leap ends · target = on the foe */
export const SKILL_AT: Record<string, 'hero' | 'front' | 'land' | 'target'> = { v_bash: 'front', s2_cleave: 'front', s2_whirl: 'hero', s2_guard: 'hero', s3_charge: 'land', s3_crusade: 'front', s3_valor: 'hero', s4_blades: 'hero', s4_aegis: 'hero', a2_double: 'target', a2_fan: 'target', a2_focus: 'hero', a3_pierce: 'target', a3_rain: 'target', a3_trap: 'hero', a4_spirit: 'target', a4_wind: 'hero', m2_bolt: 'target', m2_fire: 'target', m2_heal: 'hero', m3_chain: 'target', m3_arcane: 'hero', m3_volley: 'target', m4_void: 'target', m4_dread: 'hero', t2_slam: 'front', t2_wall: 'hero', t2_recover: 'hero', t3_quake: 'hero', t3_ram: 'land', t3_bulwark: 'hero', t4_fortress: 'hero', t4_lion: 'hero', a4_leap: 'front' };
/** designed effects drawn pointing RIGHT (tools/gen_skill_fx3.py): turned to the exact aim, never just flipped (director 3 Dec: "angles exact") */
export const SKILL_ROT = new Set(['s4_execute', 'a5_sky', 'a4_leap', 'a5_hunt', 'm5_galaxy']);
/** finisher: [effect, on the landing spot or on each target, delay ms] */
export const SKILL_ULT: Record<string, [string, 'land' | 'targets', number]> = { s4_judgment: ['fx_ult_sword', 'land', 360], t4_titan: ['fx_ult_tank', 'land', 340], a4_storm: ['fx_ult_bow', 'targets', 600], m4_meteor: ['fx_ult_mage', 'targets', 650], s5_heaven: ['fx_ult_sword', 'land', 360], t5_wrath: ['fx_ult_tank', 'land', 340], a5_star: ['fx_ult_bow', 'targets', 600], m5_comet: ['fx_ult_mage', 'targets', 650] };
/** skills with no designed effect of their own: the nearest designed one of the same class, for OTHER players' screens (the
 *  caster draws these with code-made effects that other screens cannot replay) — director 29 Nov: "others' skills at the boss" */
export const SKILL_FX_LIKE: Record<string, string> = {
  s3_pounce: 's3_charge', s4_execute: 's3_crusade', s5_blades: 's4_blades',
  a3_snare: 'a3_trap', a4_leap: 'a2_double', a5_hunt: 'a4_spirit',
  m3_frost: 'm3_volley', m4_hole: 'm4_void', m5_freeze: 'm4_dread',
  t3_chain: 't3_quake', t4_stun: 't2_slam', t5_pull: 't4_lion',
};
