// Potions in battle (director: a potion button beside the skills, and a settings menu — when to drink, or automatic).
// Settings are the player's own preference (not valuable); drinking still goes through act('useItem') on the server.
import type { GameState } from '../core/state';
import { addItem, removeItem } from './inventory';

export interface PotSet {
  /** drink by itself when low (works with or without AUTO fighting) */
  auto: boolean;
  /** drink an HP potion below this % of max HP */
  hp: number;
  /** also drink MP potions by itself */
  mpAuto: boolean;
  /** drink an MP potion below this % of max MP */
  mp: number;
  /** big HP potions first (else small first) */
  big: boolean;
  /** VIP: buy a potion by itself when out (else buy by hand with the VIP buttons) */
  vipAuto: boolean;
  // ⚔ AUTO fighting, MMO style (player feedback 14 Nov; director: VIP only — others fight with AUTO_DEFAULT).
  // Kept here so it rides the same synced 'pot' save field.
  /** hunt only this far (px) from where AUTO was switched on; 0 = the whole map */
  aRange: number;
  /** which monster next: the nearest, the one with the least HP left, or the toughest */
  aPick: 'near' | 'weak' | 'strong';
  /** bosses / elites: 'all' = like any monster, 'skip' = leave them alone, 'first' = go for them first */
  aBoss: 'all' | 'skip' | 'first';
  /** elite monsters, apart from bosses (player Hizeds 29 Nov: "boss and elite separate, so I can choose"); an old save follows aBoss */
  aElite: 'all' | 'skip' | 'first';
  /** leave monsters another player is fighting alone (no stealing) */
  aKs: boolean;
  /** which of the three skill slots AUTO may cast */
  aSk: boolean[];   // (4 slots since 26 Nov — an old save's missing 4th counts as on)
  /** attack skills: always, only on a boss / elite, or only when 3+ monsters are close */
  aSkWhen: 'always' | 'boss' | 'pack';
  /** keep this much MP (%) — no attack skills below it (heal / shield still allowed) */
  aMp: number;
  /** walk to loot on the ground */
  aLoot: boolean;
  /** out of HP potions: fight on, or walk home */
  aNoPot: 'fight' | 'home';
  /** bag full: fight on, stop AUTO, or walk home */
  aBag: 'fight' | 'stop' | 'home';
  /** ▶ after a death on a monster map: walk back and farm one map lower, the same map, or stay home (systems/autoBack.ts) */
  aRes: 'down' | 'same' | 'off';
  /** 🧪 (Hizeds 3 Dec: "a box to tick — use buff potions by itself") the tonic drunk by itself when the buff slot is empty ('' = off) */
  bBuff: string;
  /** ⚗ the elixir drunk by itself when the elixir slot is empty ('' = off) */
  bElix: string;
}
export const POT_DEFAULT: PotSet = { auto: true, hp: 35, mpAuto: false, mp: 20, big: true, vipAuto: true, aRange: 0, aPick: 'near', aBoss: 'all', aElite: 'all', aKs: false, aSk: [true, true, true, true], aSkWhen: 'always', aMp: 0, bBuff: '', bElix: '', aLoot: true, aNoPot: 'fight', aBag: 'fight', aRes: 'down' };
export const RANGE_STEPS = [0, 150, 300, 500], MP_KEEP = [0, 20, 40, 60];
/** the AUTO settings in force: the player's own for a VIP, the plain defaults for everyone else (director) */
export const autoOf = (s: GameState, vip: boolean): PotSet => (vip ? potOf(s) : { ...potOf(s), ...Object.fromEntries(Object.entries(POT_DEFAULT).filter(([k]) => k.startsWith('a') && k !== 'auto')) } as PotSet);
export const HP_STEPS = [20, 35, 50, 70], MP_STEPS = [10, 20, 35, 50];
export const POT_CD = 2500;   // ms between two potions of one kind

type PS = GameState & { pot?: Partial<PotSet> };
export const potOf = (s: GameState): PotSet => { const p = (s as PS).pot ?? {}; return { ...POT_DEFAULT, ...p, aElite: p.aElite ?? p.aBoss ?? POT_DEFAULT.aElite }; };
export function setPot(s: GameState, ch: Partial<PotSet>) { (s as PS).pot = { ...potOf(s), ...ch }; }

const HP_IDS = ['hp_potion_l', 'hp_potion', 'hp_potion_g'], MP_IDS = ['mp_potion_l', 'mp_potion', 'mp_potion_g'];
/** ✦ the divine potions first in the divine lands / sky stairs (anywhere else: only when nothing else is left) */
let godFirst = false;
export const setPotGodFirst = (on: boolean) => { godFirst = on; };
const GOD_POTS = new Set(['hp_potion_g', 'mp_potion_g']);
/** ✦ (director 4 Dec) a divine potion from old ones: either kind of the old potion (big or small) + a little gold */
export const GOD_POT: Record<string, { from: Record<string, number>; gold: number }> = {
  hp_potion_g: { from: { hp_potion_l: 3, hp_potion: 8 }, gold: 1500 },
  mp_potion_g: { from: { mp_potion_l: 3, mp_potion: 8 }, gold: 1500 },
};
/** (server) make `n` divine potions `id` from the old potion `src` */
export function potUpgrade(s: GameState, id: string, src: string, n = 1): { ok: true; n: number } | { refused: string } {
  const r = GOD_POT[id], need = r?.from[src], k = Math.max(1, Math.min(99, Math.floor(Number(n) || 1)));
  if (!r || !need) return { refused: 'bad' };
  const have = s.inventory.filter(i => i.id === src).reduce((a, i) => a + (i.qty ?? 1), 0);
  if (have < need * k) return { refused: 'pots' };
  if (s.gold < r.gold * k) return { refused: 'gold' };
  if (!addItem(s, id, k)) return { refused: 'bag' };
  removeItem(s, src, need * k); s.gold -= r.gold * k;
  return { ok: true, n: k };
}
/** the potion this hero would drink now (by the setting's order), or null */
/** 🧪 the tonics / elixirs that can be drunk by themselves (the settings' buttons) */
export const AUTO_TONICS = ['tonic_atk', 'tonic_def', 'tonic_exp', 'tonic_exp_god'];
export const AUTO_ELIXIRS = ['elix_iron', 'elix_silver', 'elix_obsidian', 'elix_frost', 'elix_mithril', 'elix_emerald', 'elix_soul', 'elix_magma', 'elix_frosttear', 'elix_god'];
/** 🧪 the bag piece to drink now by the settings: the chosen tonic / elixir when its slot is empty and one is in the bag (only
 *  ever into an empty slot — never replaces a meal or another buff); null = nothing to drink */
export function buffWant(s: GameState, now = Date.now()) {
  const p = potOf(s), b = s as GameState & { buff?: { until: number } | null; elixir?: { until: number } | null };
  if (p.bBuff && AUTO_TONICS.includes(p.bBuff) && !(b.buff && b.buff.until > now)) { const it = s.inventory.find(i => i.id === p.bBuff); if (it) return it; }
  if (p.bElix && AUTO_ELIXIRS.includes(p.bElix) && !(b.elixir && b.elixir.until > now)) { const it = s.inventory.find(i => i.id === p.bElix); if (it) return it; }
  return null;
}
export function pickPotion(s: GameState, kind: 'hp' | 'mp') {
  const ids0 = (kind === 'mp' ? MP_IDS : HP_IDS).filter(i => !GOD_POTS.has(i)), god = kind === 'mp' ? 'mp_potion_g' : 'hp_potion_g';
  const ord = [...(godFirst ? [god] : []), ...(potOf(s).big ? ids0 : [...ids0].reverse()), ...(godFirst ? [] : [god])];   // (the "big first" setting: both kinds; ✦ divine first in the divine lands)
  for (const id of ord) { const it = s.inventory.find(i => i.id === id); if (it) return it; }
  return null;
}
/** how many potions of a kind the bag holds */
export const potCount = (s: GameState, kind: 'hp' | 'mp') => s.inventory.filter(i => (kind === 'mp' ? MP_IDS : HP_IDS).includes(i.id)).reduce((a, i) => a + (i.qty ?? 1), 0);
