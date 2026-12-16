import { townBroken } from './town';
import { hamOn, HAM_DEF, HAM_BOSS, HAM_EXP } from './party';
/** 🗡+🛡 (director 10 Dec: "in a party with a tank the assassin gets sturdier") HP / DEF % for an assassin while a tank of its party is near (the room says so — systems/party.ts hamAura) */
export const ASN_TANK = { hp: 30, def: 35 };
import { itemDv } from './dvSlots';
import { evExpNow } from './evExp';
import { weekEvExp } from './weekEv';
import { passiveBonus, formBonus, fpLevels } from './passives';
import { TROPHY_BONUS } from '../data/guild';
import { setBonus } from '../data/sets';
// Character / Stats / Progression — pure functions over GameState.
import type { GameState, InvItem } from '../core/state';
import { itemDef, upgradeMult, OFF_CLASS_MULT, awakeK } from '../data/items';
import { rarMult } from './loot';
import { CLASSES, FORM_LEVEL, CLS_DMG_K, classSkills, type ClassId } from '../data/classes';
import { GEAR_SLOTS } from '../data/items';
import { paraBonus, paraGain, treeBonus } from './paragon';
import { wkAdd } from './weekCount';
import { fwK } from './farewell';

export interface Derived {
  maxHp: number; maxMp: number;
  atk: number; matk: number; def: number;
  crit: number; // 0..1
  evade: number; // 0..1
  attackInterval: number; // ms
  moveSpeed: number; // px/s
  leech: number; // 0..1 of damage dealt healed
  /** 🔮 mage (player request 13 Dec): life steal becomes mana steal (0..1 of damage dealt → MP), attack speed becomes cooldown cut (%) */
  mleech: number; aspdCdr: number;
  mf: number; // magic find %
  expBonus: number; // multiplier
  goldBonus: number; // multiplier (🌳 the star tree's farm branch)
  power: number; // combat power score
  /** 🌟 form passives (systems/passives.ts): crit damage multiplier, share of a monster's DEF ignored, extra damage on
   *  bosses / golden monsters (fraction) */
  critMul: number; pierce: number; bossDmg: number; /** damage taken −(0-1): the frost set, ฝีเท้าลม, the star tree */ dr: number; /** 🗡 เงาอมตะ level (0 = none) */ undying: number;
  /** normal hits only: attack speed past the cap, as damage (1 = none) */
  hitMul: number; critCap: boolean; aspdCap: boolean;
}

export const MAX_LEVEL = 100;

/** the reference curve: what one kill's EXP is measured against (stages.ts) — kill rewards never change with the bar below */
export function expBase(level: number): number {
  // early levels stay quick; from Lv20 the curve steepens so Lv100 is a long-term goal
  const base = 25 * Math.pow(level, 1.65);
  return Math.round(level > 20 ? base * Math.pow(level / 20, 1.25) : base);
}
/** EXP to the next level: from Lv60 the bar grows longer (x3 by Lv100) — a long late game without smaller numbers per kill
 *  (director 2026-11-14: players notice a smaller EXP per kill, not a longer bar) */
/** (23 Nov balance, OBT data: 85% of heroes stopped below Lv10, half below Lv3) the first levels need less: x0.6 up to
 *  Lv10 (the class choice comes sooner), back to full by Lv16 */
export const earlyExpK = (level: number) => level <= 10 ? 0.6 : Math.min(1, 0.6 + (level - 10) * 0.07);
export function expToNext(level: number): number {
  return Math.max(1, Math.round(expBase(level) * earlyExpK(level) * (1 + 2 * Math.max(0, Math.min(1, (level - 60) / 40)))));
}

export function equippedItems(s: GameState) {
  const out = [] as InvItem[];
  for (const slot of GEAR_SLOTS) {
    const uid = s.equip[slot];
    if (uid == null) continue;
    const it = s.inventory.find(i => i.uid === uid);
    if (it) out.push(it);
  }
  return out;
}

/** Character power = small level growth + equipment (rarity, upgrades, affixes). paraK: how much of the ⭐ glory stars
 *  counts (PvP: half — server/worker.ts /pvpstat) */
/** which stat a rolled line really gives this class: MATK ↔ ATK — only the mage hits with MATK, everyone else with ATK */
/** (director 15 Dec: a staff rolls both ATK and MATK lines — with both counting the mage had twice the attack lines of a sword,
 *  which never rolls MATK. Only lines on gear for every class (rings, armour…) turn ATK into MATK for the mage) */
export const affKey = (k: string, cls?: string, _itemCls?: string) => k === 'matk' || k === 'atk' ? mainAtk(cls) : k;
/** (director 15 Dec: "everything in the game must really work — a player never wonders") the one attack stat a class hits
 *  with: MATK for the mage, ATK for everyone else. Every ATK / MATK number on gear (the item's own, the rolled lines) goes into
 *  it — nothing shown on an item is wasted */
export const mainAtk = (cls?: string): 'atk' | 'matk' => cls === 'mage' ? 'matk' : 'atk';
/** what one piece of gear adds, exactly as derive() counts it (the item window shows these same numbers) */
export function gearAdds(s: GameState, it: InvItem): Record<string, number> {
  const d = itemDef(it.id);
  const off = d.cls && s.cls && s.cls !== 'novice' && d.cls !== s.cls ? OFF_CLASS_MULT : 1;   // wrong class line: wearable, weaker
  const m = upgradeMult(it.upg) * rarMult(it) * off * awakeK(itemDv(s, it));   // (✦ divine awakening — the character's slot, 4 Dec: on top of the upgrades)
  const rk = rarMult(it), rr = (v?: number) => Math.round((v ?? 0) * rk);   // (🌈 SSL ×1.2 on its own MP / crit / speed / luck too — upgrades still don't raise these)
  const o: Record<string, number> = { atk: 0, matk: 0, def: (d.def ?? 0) * m, hp: (d.hp ?? 0) * m, mp: rr(d.mp), crit: rr(d.crit), aspd: rr(d.aspd), mf: rr(d.mf) };
  o[mainAtk(s.cls)] += ((d.atk ?? 0) + (d.matk ?? 0)) * m;
  for (const a of it.aff ?? []) { const k = affKey(a.k, s.cls); o[k] = (o[k] ?? 0) + a.v; }
  return o;
}
export function derive(s: GameState, paraK = 1): Derived {
  const L = s.level;
  const g = { atk: 0, matk: 0, def: 0, hp: 0, mp: 0, crit: 0, aspd: 0, move: 0, leech: 0, mf: 0, exp: 0 } as Record<string, number>;
  for (const it of equippedItems(s)) for (const [k, v] of Object.entries(gearAdds(s, it))) g[k] = (g[k] ?? 0) + v;
  const bl = (t: string) => { const b = s.buildings?.find(q => q.type === t); return b ? (b.done && Date.now() < b.done ? b.level - 1 : b.level) : 0; };
  // trophies displayed in the player's house: small permanent bonuses by rarity (docs/GUILD_WAR.md 5)
  const tro = { atk: 0, def: 0, hp: 0 };
  for (const it of (s as GameState & { home?: { trophies?: { id: string; rar?: number }[] } }).home?.trophies ?? []) { const b = TROPHY_BONUS[Math.min(5, it.rar ?? itemDef(it.id).rarity)]; if (b) { tro.atk += b.atk; tro.def += b.def; tro.hp += b.hp; } }
  const tav = townBroken.has('tavern') ? 0 : bl('tavern'), tow = bl('tower');   // (🏘 the shared tavern broken: no bonus)
  g.exp += tav * 4;
  const buff = s.buff && s.buff.until > Date.now() ? s.buff : null;
  const starve = (s as { heroHungry?: boolean }).heroHungry ? 0.8 : 1;   // out of supplies on a monster map (supplies.ts)
  if (buff?.stat === 'exp') g.exp += buff.pct;
  const ex = (s as GameState & { elixir?: { atk?: number; def?: number; hp?: number; crit?: number; aspd?: number; exp?: number; until: number } }).elixir;
  const el = ex && ex.until > Date.now() ? ex : null;
  if (el) { g.exp += el.exp ?? 0; g.crit += el.crit ?? 0; g.aspd += el.aspd ?? 0; }
  const sf = setBonus(equippedItems(s).map(i => i.set));   // gear set bonuses
  g.exp += sf.exp ?? 0; g.crit += sf.crit ?? 0; g.aspd += sf.aspd ?? 0; g.mf += sf.mf ?? 0;
  if (((s as GameState & { vipUntil?: number }).vipUntil ?? 0) > Date.now()) g.exp += 50;   // VIP: EXP x1.5
  g.exp += evExpNow();   // (🔥 the altar event: the whole server's EXP bonus)
  g.exp += weekEvExp();   // (🎉 the weekend event — systems/weekEv.ts)
  const cb = CLASSES[s.cls ?? 'novice'].bonus, tf = Math.max(0, activeTier(s));
  g.crit += (cb.crit ?? 0) * tf; g.aspd += (cb.aspd ?? 0) * tf; g.move += (cb.move ?? 0) * tf; g.exp += (cb.exp ?? 0) * tf; g.leech += (cb.leech ?? 0) * tf;   // (🗡 the assassin: its own EXP and life steal)
  const sb = (s as GameState & { skillBuff?: { atk?: number; def?: number; aspd?: number; until: number } }).skillBuff;
  const sbOn = sb && sb.until > Date.now() ? sb : null;
  g.aspd += sbOn?.aspd ?? 0;
  const ab = starve * (buff && buff.stat === 'atk' ? 1 + buff.pct / 100 : 1) * (1 + (sbOn?.atk ?? 0) / 100) * (1 + (el?.atk ?? 0) / 100) * (1 + (sf.atk ?? 0) / 100) * (1 + tro.atk / 100), hb = buff?.stat === 'hp' ? 1 + buff.pct / 100 : 1;
  const pa = paraBonus(s, paraK);   // (⭐ glory stars after Lv100)
  const tb = treeBonus(s, paraK);   // (🌳 the star tree's other nodes — never in PvP)
  g.aspd += tb.aspd; g.leech += tb.leech; g.move += tb.move; g.mf += tb.mf; g.exp += tb.exp + tb.exp2;
  const pb = passiveBonus(s);   // (⭐ class passives — systems/passives.ts)
  const ham = hamOn();   // (🔨 a hammer in the party near — systems/party.ts)
  if (ham) g.exp += HAM_EXP;
  const tank = ham && s.cls === 'assassin' && tf > 0 ? ASN_TANK : null;   // (🗡+🛡 a tank near in the party: the assassin gets sturdier)
  g.crit += pb.crit; g.aspd += pb.aspd; g.leech += pb.leech;
  const ck = CLS_DMG_K[s.cls ?? '']?.[tf] ?? 1;   // (⚖ classes even out — director 15 Dec)
  const atk = Math.round(ck * (8 + L * 2.5 + g.atk) * ab * (1 + (cb.atk ?? 0) * tf / 100) * (1 + pa.atk / 100) * (1 + tb.atk2 / 100) * (1 + pb.atk / 100));
  const matk = Math.round(ck * (6 + L * 2.5 + g.matk) * ab * (1 + (cb.matk ?? 0) * tf / 100) * (1 + pa.atk / 100) * (1 + tb.atk2 / 100) * (1 + pb.matk / 100));
  const def = Math.round((L * 1 + g.def) * hb * (1 + ((cb.def ?? 0) * tf + (sbOn?.def ?? 0) + tow * 3 + (buff?.stat === 'def' ? buff.pct : 0) + (el?.def ?? 0) + (sf.def ?? 0) + tro.def + pa.def + pb.def + (ham ? HAM_DEF : 0) + (tank?.def ?? 0)) / 100));
  const maxHp = Math.round((140 + L * 22 + g.hp) * hb * (1 + (el?.hp ?? 0) / 100) * (1 + (sf.hp ?? 0) / 100) * (1 + ((cb.hp ?? 0) * tf + tow * 2 + tro.hp + pa.hp + pb.hp + (tank?.hp ?? 0)) / 100));
  const fb = formBonus(s), rawCrit = 0.05 + (g.crit + pa.crit) / 100;
  const crit = Math.min(0.75, rawCrit);
  // (KXZ's idea, director 29 Nov "nobody is form 5 yet — it is wasted": for EVERYONE now) crit past the 75% cap turns into
  //  crit damage, point for point; เพชฌฆาต / จุดตาย add their own crit damage on top
  const critMul = 1.8 + (fb.critDmg + tb.critDmg + pb.critDmg + (cb.critDmg ?? 0) * tf) / 100 + Math.max(0, rawCrit - 0.75);
  // (🌟 เลือดเดือด: below half HP the hero hits harder — shown in the stats too)
  const low = fb.lowAtk > 0 && (s.hp ?? maxHp) > 0 && (s.hp ?? maxHp) < maxHp * 0.5 ? 1 + fb.lowAtk / 100 : 1;
  const rawInt = 700 / (1 + g.aspd / 100), attackInterval = Math.max(300, Math.round(rawInt));
  // (director 29 Nov: "like the crit — tell them when it is capped and what the rest becomes") attack speed past the cap
  //  (300 ms, 3.33 hits a second) turns into normal-hit damage, point for point
  const hitMul = rawInt < 300 ? 300 / rawInt : 1;
  const fw = fwK();   // (🌅 the farewell: ATK / MATK / HP / DEF x10 — systems/farewell.ts)
  return {
    maxHp: maxHp * fw, maxMp: Math.round((60 + L * 5 + g.mp) * (1 + pb.mp / 100)), atk: Math.round(atk * low) * fw, matk: Math.round(matk * low) * fw, def: def * fw, crit,
    evade: (fb.evade + (cb.evade ?? 0) * tf) / 100,   // (director 16 Dec evening: dodge only for the assassin — class 2%/form + ก้าวเงา; nobody else dodges)
    critMul, pierce: Math.min(0.6, fb.pierce / 100), bossDmg: (fb.bossDmg + tb.boss + (ham ? HAM_BOSS : 0)) / 100, dr: Math.min(0.5, ((sf.dr ?? 0) + fb.dr + tb.dr) / 100), undying: fb.undying, hitMul, critCap: rawCrit >= 0.75, aspdCap: rawInt <= 300,
    attackInterval,
    moveSpeed: Math.min(140, 92 * (1 + g.move / 100)),
    leech: s.cls === 'mage' ? 0 : Math.min(0.3, g.leech / 100), mleech: s.cls === 'mage' ? Math.min(0.3, g.leech / 100) : 0,
    aspdCdr: s.cls === 'mage' ? Math.min(30, Math.max(0, g.aspd)) : 0,
    mf: g.mf,
    goldBonus: (1 + (tb.gold + tb.gold2) / 100) * fw,
    expBonus: (1 + g.exp / 100) * (starve < 1 ? 0.7 : 1) * fw,
    // (🌟 the form passives count in the power: each of their levels +0.25%, 40 levels = +10%)
    power: Math.round(((s.cls === 'mage' ? matk : atk) / ck * 2 +   /* (⚖ 15 Dec: the damage factor CLS_DMG_K makes up for weaker skills — it is no extra power: the hammer's bare ATK counted ×1.8 made its power +50% over the sword) */ def * 3 + maxHp / 5 + crit * 400 + (1000 / attackInterval) * 40) * (1 + fpLevels(s) / 400)),
  };
}

/** Adds exp; returns number of levels gained. */
export function gainExp(s: GameState, amount: number): number {
  let gained = 0;
  if (s.level >= MAX_LEVEL) {   // ⭐ at the top the EXP turns into glory stars (what was saved up before them counts too)
    const was = s.exp; s.exp = 0; paraGain(s, was + Math.round(amount)); return 0;
  }
  s.exp += Math.round(amount);
  while (s.level < MAX_LEVEL && s.exp >= expToNext(s.level)) {
    s.exp -= expToNext(s.level);
    s.level++;
    s.skillPts = (s.skillPts ?? 0) + 1;
    gained++;
  }
  if (gained) extraPts(s);
  if (gained) wkAdd(s, 'lv', gained);   // (🏆 the weekly board)
  if (gained) {
    const d = derive(s);
    s.hp = d.maxHp; s.mp = d.maxMp;
  }
  return gained;
}

/** 🌟 (director 29 Nov: "spread the points any way — everything full at Lv100") one more skill point for every level
 *  past 1, on top of the old one, and 5 more on reaching Lv100; heroes already past Lv1 get theirs at once (server on
 *  connect + every level up). Lv100: 99 + 99 + 5 + bosses 5 + quests 6 (+ 1 per 7 login days) ≈ 214 ≥ 212 = form 5's
 *  skills (36) + the class passives (88) + the form passives (88); Lv99 ≈ 207 — not yet. */
export const LV100_PTS = 5;
export function extraPts(s: GameState) {
  const v = s as GameState & { spX?: number }, want = Math.max(0, (s.level ?? 1) - 1) + ((s.level ?? 1) >= MAX_LEVEL ? LV100_PTS : 0), had = v.spX ?? 0;
  if (had >= want) return 0;
  s.skillPts = (s.skillPts ?? 0) + (want - had); v.spX = want; return want - had;
}

export interface DamageResult { dmg: number; crit: boolean; miss: boolean }

export function calcDamage(atk: number, def: number, mult: number, critChance: number, rnd: () => number = Math.random, evade = 0, critMul = 1.8): DamageResult {
  if (rnd() < evade) return { dmg: 0, crit: false, miss: true };
  const crit = rnd() < critChance;
  const base = atk * mult * (0.9 + rnd() * 0.2);
  // diminishing defence formula
  let dmg = base * (100 / (100 + def * 3));
  if (crit) dmg *= critMul;   // (🌟 the hero's: derive().critMul — 1.8, more with เพชฌฆาต / จุดตาย)
  return { dmg: Math.max(1, Math.round(dmg)), crit, miss: false };
}

export const SKILL_MAX = 10;
/** Skill damage/heal multiplier from its level (1 + SKILL_GROWTH per level above 1). */
/** (23 Nov balance, player report: "skills at Lv10 are far too strong, attack speed hardly matters") a skill level adds 10%
 *  (was 15%: Lv10 = x1.9, was x2.35), and attack speed now shortens skill cooldowns (half of its bonus) */
export const SKILL_GROWTH = 0.10;
/** a skill's cooldown for this hero: faster attacks bring skills back sooner (half the attack-speed bonus, at most -30%) */
let cdMemo: { s: GameState | null; t: number; k: number; m: number } = { s: null, t: 0, k: 1, m: 0 };   // (the HUD asks every frame: derive at most 4 times a second)
export function skillCd(s: GameState, sk: { cooldown: number }) {
  const now = Date.now(); if (cdMemo.s !== s || now - cdMemo.t > 250) { const d = derive(s), sp = 700 / d.attackInterval; cdMemo = { s, t: now, k: Math.min(1.43, 1 + Math.max(0, sp - 1) * 0.5), m: d.aspdCdr }; }
  if (s.cls === 'mage') return Math.round(sk.cooldown * (1 - Math.min(40, cdMemo.m + Math.min(30, formBonus(s).cdr)) / 100));   // (🔮 mage: attack speed % = cooldown cut %, at most 30; with วงจรมานา at most 40 — player request 13 Dec)
  return Math.round(sk.cooldown / cdMemo.k * (1 - Math.min(30, formBonus(s).cdr) / 100));   // (🌟 วงจรมานา)
}
/** form 5 uses form 4's skills this much harder (the skill panel shows it too) */
export const FORM5_SK = 1.25;
export function skillMult(s: GameState, id: string) { return (1 + SKILL_GROWTH * ((s.skillLv?.[id] ?? 1) - 1)) * (activeTier(s) >= 4 ? FORM5_SK : 1); }   // (form 5 uses form 4's skills, 25% harder — director 22 Nov, until its own skills are made)
/** ✚ the Tank's party heal (systems/partyHeal.ts) stays at Lv 1 — no points go in (everything stays full at Lv100) */
export const skillCap = (id: string) => id === 't_pheal' ? 1 : SKILL_MAX;
export function upSkill(s: GameState, id: string): boolean {
  const lv = s.skillLv[id] ?? 1;
  if (s.skillPts < 1 || lv >= skillCap(id)) return false;
  s.skillPts--; s.skillLv[id] = lv + 1;
  return true;
}

/** Next form the character can take (or null). */
export function nextForm(s: GameState): number | null {
  const t = s.tier ?? 0;
  if (t >= FORM_LEVEL.length - 1) return null;
  return s.level >= FORM_LEVEL[t + 1] ? t + 1 : null;
}

/** Change class (from villager) or advance to the next form. */
export function advanceClass(s: GameState, cls?: ClassId): boolean {
  const nt = nextForm(s);
  if (nt === null) return false;
  if ((s.tier ?? 0) === 0) { if (!cls || cls === 'novice') return false; s.cls = cls; }
  s.tier = nt; s.useTier = nt;
  // a new form brings new skills: every point spent on the old ones comes back (director: nobody loses points)
  const back = Object.values(s.skillLv ?? {}).reduce((a, lv) => a + Math.max(0, lv - 1), 0);
  s.skillLv = {}; s.skillPts = (s.skillPts ?? 0) + back; lastRefund = back;
  return true;
}
/** skill points given back by the last form change */
export let lastRefund = 0;
/** extra skill points besides levels (director: something to aim for): the first kill of each map's boss, the main
 *  quest chain every 4 quests, every 7th daily login */
export function bonusSkillPt(s: GameState, n = 1) { s.skillPts = (s.skillPts ?? 0) + n; }

/** Form currently worn (chosen in the changing room; can be any unlocked form). */
export function activeTier(s: GameState) { if (s.outfit === 'gather') return 0; return Math.max(0, Math.min(s.useTier ?? s.tier ?? 0, s.tier ?? 0)); }
export function currentSkills(s: GameState) { return classSkills(s.cls ?? 'novice', activeTier(s)); }
