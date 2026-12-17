import type { GameState } from '../core/state';
import { isTeamDng, tdDmgK, TD_STAGE_K, tdIdx, TD_BOSS, TD_MOB } from '../systems/teamDungeon';
import { tdHeroes, tdBuffLeft } from '../net/teamDng';
import { SKILL_ULT, SKILL_AT, SKILL_ROT } from './skillAt';
import { fontText, fontOk, pixNum } from './dmgFont';
/** how far above the hero's feet a kill's EXP / gold appears (over the name tag) */
const GAIN_Y = 66, GAIN_JOIN = 250;
import { WB_BOSS, WB_HIT, WB_SPECIAL_MS, WB_CHARGE_WIND } from '../systems/worldBoss';
import { MOUNTS } from '../data/mounts';
import { dailyToasts } from '../systems/daily';
import { raidAtk, raidFlag } from '../systems/townRaid';
import { isPvp, mobFor, stageOf, dungeonHpK, isHeaven, HEAVEN_MON, HEAVEN_BOSS, isFpk, isDivine, isSky, SKY_CUR, skyStage } from './stages';
import { divinePower, divMapOf, divK, takeK, OLD_DIV, DIV_DIV, skyReq, divMob, divBoss, SHIELD_BLAST, SKY_WAVES, SKY_WAVE_MOBS, SKY_ENRAGE_MS, SKY_ENRAGE_K, skyMob, skyBoss } from '../systems/divine';
import { FPK_MON, fpkMonHp } from '../systems/fpk';
import { PVP_MON_HP, PVP_MON_ATK } from '../systems/pvp';
import { TOWER_CUR, towerStage, towerBossFloor, towerWaves, towerHall, towerK } from '../systems/tower';
import { passiveBonus, formBonus } from '../systems/passives';
import { fx2, hasFx2, fx2Size, softFx } from './fx2';
import { skinBoom, SKIN_BIG } from './skinFx';
import { skinShown } from '../systems/skinGacha';
import { SKIN_BY_ID } from '../data/skins';
import { gfx, uiOpt } from '../core/uiOptions';
// Monsters, combat, loot and stage flow for the top-down world.
import { pxShadow } from './pxShadow';
import Phaser from 'phaser';
import { MONSTERS } from '../data/monsters';
import { monTarget, respawnMs, lowWater, SIGHT, SEEK_SPEED, SEEK_GIVEUP, packN, PACK_R, WANDER } from '../systems/spawnRate';
import { RARITY_COLORS, RARITY_NAMES, itemDef } from '../data/items';
import { S, bus, EV } from '../core/events';
import { gN } from '../core/godScale';
import { PHEAL_MAX } from '../systems/partyHeal';
import { lootSkip, pickArgs } from '../systems/lootOpt';
import type { FoxPet } from './petFox';
import { FOX_REACH } from '../systems/foxPet';
import { isGear } from '../systems/loot';
import { saveGame } from '../core/save';
import { derive, gainExp, calcDamage, activeTier, type Derived } from '../systems/stats';
import { ASN_BACK, ASN_BLEED, ASN_BLEED_TICKS, ASN_BLEED_MS, ASN_BLEED_LEECH, ASN_MARK, ASN_MARK_HITS, ASN_MARK_MS, ASN_MARK_R, ASN_MARK_SPLASH, ASN_EXEC, ASN_EXEC_HP, ASN_AMB_NEXT, UND_INV_MS, undCdMs } from '../systems/assassin';
import { addItem } from '../systems/inventory';
import { act, actServer, isOnline, refused, spawnNote, botKillNote } from '../net/client';
import { sfx, atkLine } from '../audio/sfx';
import { element } from '../audio/skillSfx';
import { SKILL_PFX, playPfx } from './pfx';
import { SETS } from '../data/sets';
import { Vfx } from './vfx';
import { strikeColor } from '../systems/premium';
import { sellJunk } from '../systems/inventory';
import { invSize } from '../core/state';
import { selfEffect, skillHit, castQ } from '../systems/skillCast';
import type { SkillDef } from '../data/skills';
import { CH, playAnim, setIdle, hasAnim, hitMs, animMs, preloadChars, createCharAnims, headH } from './chars';
import { WB } from '../server/mapSim';
import type { MonRow, RoomEvent } from '../net/room';
import { WB_LAND } from './stages';
import { STAGES, WILD, WILD_GAME, LANDS, wildStage, dungeonStage, DUNGEON_WAVES, DUNGEON_MINIONS, DUNGEON_WAVE_K, scaleStats, type Stage, type StageMon, isRaid } from './stages';
import { isGearType } from '../data/items';
/** ⚡ ธนูลูกโซ่: the strength of each bounce in a row (systems/passives.ts pa_chain) */
const CHAIN_K = [0.5, 0.35, 0.25];

/** 🌟 monster DEF after the armour-piercing passives; bosses, golden monsters and roaming bosses take the boss passives extra */
const isBossy = (m: { boss: boolean; elite?: boolean; wb?: unknown; wbg?: unknown }) => !!(m.boss || m.elite || m.wb || m.wbg);
const mdef = (m: { def: number }, d: Derived) => m.def * (1 - d.pierce);
const bossK = (m: { boss: boolean; elite?: boolean; wb?: unknown; wbg?: unknown }, d: Derived) => isBossy(m) ? 1 + d.bossDmg : 1;
export interface Mon { /** 🌑 a divine boss's shield is up until then */ shUntil?: number; /** 🗡 assassin bleed: damage a tick, ticks left, its timer */ bl?: { per: number; left: number }; blEv?: Phaser.Time.TimerEvent; /** 🗡 assassin shadow mark: hits counted, until, its power, the sigil */ mkN?: number; mkT?: number; mkK?: number; mkSp?: Phaser.GameObjects.Sprite | null;
  sp: Phaser.GameObjects.Sprite; m: StageMon; hp: number; max: number; atk: number; def: number; exp: number; gold: [number, number];
  x: number; y: number; hx: number; hy: number; dir: number; last: number; alive: boolean; bar: Phaser.GameObjects.Graphics; boss: boolean; hitT: number; atkT: number; spT?: number; animal?: boolean; /** 🌋 the world boss */ wbg?: boolean; /** rooted / stunned until (a 4th skill) */ ccT?: number; /** 🏃 its own pace (27 Nov): 0.7 slow · 0.85 normal · 1.05 a charger (flashes red as it comes) — plain monsters only */ spd?: number; flashT?: number; wanderT?: number; fleeT?: number; sid: number; elite: boolean; /** (shared map) the other player it is after */ tgt?: string; /** (mirror) where the host has it */ nx?: number; ny?: number; mvF?: number; atF?: number; goneT?: number; bounty?: boolean; /** (online) this game's own monster, not the room's: the bounty lord */ local?: boolean; /** a roaming boss (run by the room) */ wb?: boolean; chT?: number; chargeT?: number; px?: number; py?: number; leapT?: number; leapUntil?: number; packed?: boolean; stepT?: number; stepN?: number;
}

/** loot flies to the hero from this far (px) — the reach of a ranged skill */
export const LOOT_REACH = 150;
export interface Host extends Phaser.Scene {
  /** a spot the hero can stand on (loot never lands in a tree / wall) */
  canStand?(x: number, y: number): boolean;
  /** 🦊 the season fox, when it is out (src/world/petFox.ts) */
  fox?: FoxPet;
  hero: Phaser.GameObjects.Sprite; dir: number; isBlocked(x: number, y: number): boolean; /** where the hero can stand (hunted game keeps to it) */ heroBlocked(x: number, y: number): boolean; surfAt(x: number, y: number): string;
  burst(sp: Phaser.GameObjects.Sprite, soul: number): void; heroDie(): void; dead: boolean; stageN: number;
  /** an animal kicks back: push the hero away and stun for ms */
  stunHero(ms: number, fromX: number, fromY: number): void;
  /** forced moves: may the hero be put here / nearest good spot (never inside or wedged against obstacles) */
  canLand(x: number, y: number): boolean; landing(x: number, y: number): { x: number; y: number } | null;
  /** other players nearby who may grab loot left on the ground (Deepwild simulation; online: real players) */
  others?(): { x: number; y: number; name: string; grab(x: number, y: number): void }[];
}

/** 💎 skin effects turned toward the target (streaks, spears, beams) — the rest only face left / right */
/** how far a melee rush / leap reaches into a foe: as far as an arrow flies (director 3 Dec) */
export const GAP_REACH = 240;
const SKIN_ROT = new Set(['s3_charge', 't3_ram', 'a3_pierce', 'a4_spirit', 'a5_sky', 'm4_void', 'm5_galaxy', 'a2_double', 'm2_bolt']);
/** sprites drawn on a bigger canvas than the rest of their family (the remade dragon) */
const SPRITE_SCALE: Record<string, number> = { bs3: 0.62 };
/** boss special per land, monsters that hit heavily, projectile colours */
const BOSS_FX: Record<string, string> = { forest: 'earth-spike', haunt: 'grasping-hands', lava: 'flame-pillar', snow: 'ice-spikes', dung: 'necro-skulls' };
export const MONSTER_PFX = (land: string) => ['claw-swipe', 'blunt-hit', 'crit-hit', 'hit-spark', BOSS_FX[land] ?? 'earth-spike'];
const HEAVY = new Set(['jailer', 'golem', 'yeti', 'treant', 'stag', 'dragon', 'frostgiant', 'skking', 'skeleton']);
const RANGED_COL: Record<string, number> = { wisp: 0x9affd8, ghost: 0x9ad8ff, skarcher: 0xe8dcc0, goblin: 0xe8dcc0, imp: 0xff8a3a };
const dirOf = (dx: number, dy: number) => (Math.round((Math.PI / 2 - Math.atan2(dy, dx)) / (Math.PI / 4)) % 8 + 8) % 8;
/** wild game that wanders every map (meat and hides) */
const GAME: StageMon[] = WILD_GAME;
const RANGED = new Set(['hr4', 'hr5', 'hr6', 'hr7', 'hr8', 'hr9', 'hr14', 'hr15']);   // (hr14 / hr15: form 5 archer / mage — were missing)
/** shoots from afar: an archer / mage form — also in a skin (its key is the skin's, not the form's: 27 Nov, AUTO ran under the world boss's feet) */
export const isRangedHero = (s: GameState, formKey: string) => RANGED.has(formKey) || ((s.cls === 'archer' || s.cls === 'mage') && ((s as { useTier?: number }).useTier ?? s.tier ?? 0) >= 1);
/** how far a bow / staff hero stands to shoot (AUTO stops here; the world boss's sword reaches ~122) */
export const RANGED_REACH = 200;
const MAGIC = new Set(['hr7', 'hr8', 'hr9', 'hr15']);   // (the mage line's forms — hr15 = form 5: it hit with ATK, found 28 Nov)
/** damage number styles: physical / physical crit / magic / magic crit */
const DMG = {
  phys: { col: '#ffffff', stroke: '#2a1a10', size: 10 },
  physCrit: { col: '#ff2a2a', stroke: '#5a1a00', size: 16 },   // (red on the gold starburst: reads at once)
  magic: { col: '#8fe8ff', stroke: '#06203a', size: 10 },
  magicCrit: { col: '#ff7aff', stroke: '#2a0640', size: 16 },
  /** 🌑 divine content: gold numbers — the divine power at work (systems/divine.ts) */
  divine: { col: '#ffe680', stroke: '#5a3a00', size: 12 },
  divineCrit: { col: '#ff4020', stroke: '#7a3a00', size: 18 },   // (player feedback 10 Dec: a crit must not share the gold of a plain divine hit)
  /** 🗡 the assassin's bleed ticks: small, dark red */
  bleed: { col: '#c8202a', stroke: '#200406', size: 8 },
};

const AURA = [0.32, 0.42, 0.55, 0.75, 0.95, 1.25];
interface Loot { did: number; id: string; qty: number; rar: number; set?: string; /** 👑 left on the ground by the VIP loot setting */ skip?: boolean; x: number; y: number; im: Phaser.GameObjects.Image; aura: Phaser.GameObjects.Image; beam?: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite; born: number; landed: boolean; busy: boolean; retryT: number; lured?: boolean; /** (director 28 Nov) a roaming boss's / bounty lord's drop: flies to the hero from anywhere (each hitter's own loot — the server keeps it per player) */ magnet?: boolean }

/** the map room as the fight sees it (net/room.ts RoomLink) */
export interface NetLink { me: string; online: boolean; isHost: boolean; others: Map<string, { x: number; y: number }>; dmg(sid: number, n: number): void; mons(a: MonRow[]): void; matk(to: string, sid: number, k?: string): void }

export class Combat {
  mons: Mon[] = [];
  /** the one monster walking over to the hero (noticed, not hit yet) — director: only one at a time */
  seeker: Mon | null = null;
  /** shared map (online): the room keeps every monster's HP; the host's game moves them, the others mirror the host */
  net: NetLink | null = null; mirror = false; msT = 0;
  /** (director "C") the common monsters are this game's own, on this device — the room runs only roaming bosses
   *  (much less server time on the free plan). Other players are seen, but each fights their own monsters. */
  solo = false;
  /** this game spawns and moves the common monsters (offline, or online with its own monsters) */
  get ownMobs() { return !this.mirror || this.solo; }
  private get live() { return this.net?.online ? this.net : null; }
  stage: Stage | null = null;
  vfx: Vfx;
  constructor(public s: Host) { this.vfx = new Vfx(s); }

  /** where a respawning monster may appear (set by the scene: a free spot away from the hero and the gate) */
  pickSpot: (() => { x: number; y: number }) | null = null;
  /** players in this map's room (the hero + others): more players → more monsters, faster respawns (systems/spawnRate.ts) */
  pop = 1;
  baseCount = 0;
  pending: { m: Mon; at: number }[] = [];
  keepT = 0;
  /** (⚔ team round lobby) no monsters until the fight starts — none come back while held */
  hold = false;
  /** hold: clear the map's ordinary monsters now and keep it empty; release: they fill back in */
  setHold(on: boolean) { this.hold = on; if (on) for (const m of [...this.mons]) if (!m.boss) { if (m.alive) { m.alive = false; } this.dispose(m); } this.pending = []; }
  bossSpot: { x: number; y: number } | null = null;
  /** Farming map: lots of monsters spread over the map; every kill respawns after a while, the boss every 5 minutes. */
  spawnMap(n: number, pick: () => { x: number; y: number }, bossSpot: { x: number; y: number } | null) {
    if (n === WILD) {   // the Deepwild: herds of game only, at the hero's level
      this.stage = wildStage(S().level); this.pickSpot = pick; this.bossSpot = null;
      this.baseCount = 40; this.pending = [];
      if (!this.ownMobs) return;
      for (let i = 0; i < 40; i++) { const p = pick(); this.spawn(GAME[i % 3 === 0 ? 1 : 0], p.x, p.y, false); this.mons[this.mons.length - 1].animal = true; }
      return;
    }
    const st = stageOf(n, S().level); this.stage = st; this.pickSpot = pick; this.bossSpot = bossSpot; this.baseCount = st.count; this.pending = [];
    if (!this.ownMobs) { this.spawnBounty(n); return; }   // (the room runs this map's monsters)
    for (let i = 0; i < st.count; i++) { const p = pick(); this.spawn(mobFor(st, Math.random()), p.x, p.y, false); }
    // (no land bosses any more — director: roaming bosses come instead, online)
    this.spawnBounty(n);
  }
  // ---------- loot on the ground: the item itself with a rarity aura; flies into the hero when close ----------
  ground: Loot[] = [];
  hitSfxT = 0;
  bagWarnT = 0;
  dropLoot(x: number, y: number, drops: { did: number; id: string; qty: number; rar: number; set?: string }[], magnet = false) {
    const sc = this.s;
    drops.forEach((d, i) => {
      const def = itemDef(d.id), key = sc.textures.exists(`icon_${def.icon}`) ? `icon_${def.icon}` : 'td_glow', col = RARITY_COLORS[d.rar];
      let tx = x + (Math.random() - 0.5) * 50, ty = y + 4 + (Math.random() - 0.5) * 26;
      if (sc.canStand && !sc.canStand(tx, ty)) {   // (landed in a tree / wall: the nearest spot one can walk to — a player could not reach it)
        outer: for (let r = 6; r <= 120; r += 6) for (let a = 0; a < 12; a++) { const px = tx + Math.cos(a / 12 * Math.PI * 2) * r, py = ty + Math.sin(a / 12 * Math.PI * 2) * r; if (sc.canStand(px, py)) { tx = px; ty = py; break outer; } }
      }
      const aura = sc.add.image(x, y, 'td_glow').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setDepth(ty - 1).setScale(AURA[d.rar]);
      sc.tweens.add({ targets: aura, alpha: { from: 0.55, to: 1 }, scale: { from: AURA[d.rar] * 0.85, to: AURA[d.rar] * 1.15 }, duration: 600 - d.rar * 40, yoyo: true, repeat: -1 });
      let beam: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | undefined;
      const quiet = uiOpt(S()).quiet && d.rar >= 4;   // (✨ the player's "quiet rare drops" switch: a soft small beam only)
      const pillar = d.rar >= 3 && !quiet ? fx2(sc, d.rar >= 5 ? 'fx_drop_sl' : d.rar >= 4 ? 'fx_drop_legend' : 'fx_drop_epic', x, y + 2, ty - 1, 0.55 + d.rar * 0.06) : null;
      if (pillar) beam = pillar;   // PixelLab light pillar (looping) for Super Rare and better
      else if (d.rar >= 3) {   // a pillar of light for Super Rare and better
        beam = sc.add.image(x, y, 'td_glow').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setOrigin(0.5, 0.92).setDepth(ty - 1).setDisplaySize(6 + d.rar * 3, (40 + d.rar * 18) * (quiet ? 0.5 : 1)).setAlpha(quiet ? 0.45 : 0.7);
        sc.tweens.add({ targets: beam, alpha: { from: 0.35, to: 0.85 }, duration: 500, yoyo: true, repeat: -1 });
      }
      const im = sc.add.image(x, y - 8, key).setDepth(ty + 1); im.setScale(13 / Math.max(im.width, im.height, 1));
      const g: Loot = { ...d, x: tx, y: ty, im, aura, beam, born: sc.time.now, landed: false, busy: false, retryT: 0, magnet };
      this.ground.push(g);
      // pop out of the monster in a little arc, then land
      sc.tweens.addCounter({ from: 0, to: 1, duration: 380, delay: i * 70, ease: 'Linear',
        onUpdate: tw => { const t = tw.getValue() ?? 0, px = x + (tx - x) * t, py = y + (ty - y) * t - Math.sin(Math.PI * t) * 22; im.setPosition(px, py - 6); aura.setPosition(px, py); beam?.setPosition(px, py); },
        onComplete: () => { g.landed = true; im.setPosition(tx, ty - 6); sc.tweens.add({ targets: im, y: ty - 9, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); } });
    });
  }
  removeLoot(g: Loot, fade = false) {
    this.ground = this.ground.filter(q => q !== g);
    const objs = [g.im, g.aura, g.beam].filter(Boolean) as Phaser.GameObjects.Image[];
    if (fade) this.s.tweens.add({ targets: objs, alpha: 0, duration: 400, onComplete: () => objs.forEach(o => o.destroy()) }); else objs.forEach(o => { this.s.tweens.killTweensOf(o); o.destroy(); });
  }
  flyLoot(g: Loot) {
    g.busy = true; const sc = this.s, h = sc.hero, x0 = g.im.x, y0 = g.im.y;
    sc.tweens.killTweensOf(g.im);
    sc.tweens.addCounter({ from: 0, to: 1, duration: 230, ease: 'Quad.easeIn',
      onUpdate: tw => { const t = tw.getValue() ?? 0, px = x0 + (h.x - x0) * t, py = y0 + (h.y - 14 - y0) * t; g.im.setPosition(px, py).setDepth(h.y + 2); g.aura.setPosition(px, py + 6); g.beam?.setPosition(px, py + 6); },
      onComplete: () => this.pickLoot(g) });
  }
  /** 🐾 the fox runs to a drop, carries it in its mouth (glow and pillar stay hidden meanwhile) and brings it back */
  foxFetch(g: Loot) {
    const sc = this.s, fox = sc.fox!; g.busy = true;
    const home = () => { g.busy = false; g.retryT = sc.time.now + 3000; g.im.setPosition(g.x, g.y - 6); g.aura.setPosition(g.x, g.y).setVisible(true); g.beam?.setPosition(g.x, g.y).setVisible(true); };
    fox.errand(g.x, g.y, () => { if (!g.im.active) return undefined; sc.tweens.killTweensOf(g.im); g.aura.setVisible(false); g.beam?.setVisible(false); return g.im; },
      () => { if (!g.im.active) return; g.aura.setVisible(true); g.beam?.setVisible(true); this.pickLoot(g); }, () => { if (g.im.active) home(); });
  }
  /** a late drop (the hero left that map): taken from the server straight into the bag, told in a line */
  pickAway(d: { did: number; id: string; qty: number; rar: number; set?: string }) {
    const args = pickArgs(S(), d.did);
    const done = (r: ReturnType<typeof act<'pickup'>>) => { if (refused(r)) { if (r.refused === 'bag') bus.emit(EV.TOAST, `กระเป๋าเต็ม! ✕ ${itemDef(d.id).name}`, '#ff8a6a'); return; } const sold = (r as { sold?: number }).sold; if (sold) { bus.emit(EV.TOAST, `💰 ${itemDef(r.id).name} → +${sold.toLocaleString()} G`, '#ffd84a'); bus.emit(EV.STATE_CHANGED); return; } bus.emit(EV.TOAST, `🎒 +${itemDef(r.id).name}${r.qty > 1 ? ' x' + r.qty : ''}`, '#' + RARITY_COLORS[r.rar].toString(16).padStart(6, '0')); bus.emit(EV.STATE_CHANGED); };
    if (isOnline()) actServer('pickup', args).then(done); else done(act('pickup', args));
  }
  pickLoot(g: Loot) {
    const args = pickArgs(S(), g.did);   // (👑 VIP auto-dismantle / auto-sell)
    if (isOnline()) { actServer('pickup', args).then(r => this.picked(g, r)); return; }   // the loot is the server's
    this.picked(g, act('pickup', args));
  }
  picked(g: Loot, r: ReturnType<typeof act<'pickup'>>) {
    const sc = this.s;
    if (refused(r)) {
      if (r.refused === 'bag') {   // bag full: the item drops back and waits
        g.busy = false; g.retryT = sc.time.now + 4000; g.im.setPosition(g.x, g.y - 6); g.aura.setPosition(g.x, g.y); g.beam?.setPosition(g.x, g.y);
        if (sc.time.now > this.bagWarnT) { this.bagWarnT = sc.time.now + 5000; bus.emit(EV.TOAST, 'กระเป๋าเต็ม! ของยังตกอยู่บนพื้น', '#ff8a6a'); }
        return;
      }
      this.removeLoot(g); return;
    }
    this.removeLoot(g); sfx.pickup();
    const def = itemDef(r.id), col = '#' + RARITY_COLORS[r.rar].toString(16).padStart(6, '0');
    const dz = (r as { dis?: { shards: number; cores: number } }).dis;
    const sold = (r as { sold?: number }).sold;
    if (sold) { this.float(sc.hero.x, sc.hero.y - 52, `💰 ${def.name} → +${sold.toLocaleString()} G`, '#ffd84a', 7.5); bus.emit(EV.STATE_CHANGED); return; }   // (👑 sold on pickup)
    if (dz) { this.float(sc.hero.x, sc.hero.y - 52, `⚙ ${def.name} → ${itemDef('mana_shard').name} x${dz.shards}${dz.cores ? ` + ${itemDef('ancient_core').name} x${dz.cores}` : ''}`, '#b8a8ff', 7.5); bus.emit(EV.STATE_CHANGED); return; }   // (👑 dismantled on pickup)
    this.float(sc.hero.x, sc.hero.y - 52, `+${def.name}${r.qty > 1 ? ' x' + r.qty : ''}`, col, 8);
    const gear = isGearType(def.type);
    if ((gear && r.rar >= 2) || (!gear && r.rar >= 3)) bus.emit('loot:popup', { id: r.id, rar: r.rar, set: r.set });
    bus.emit(EV.STATE_CHANGED);
  }
  updateLoot(time: number) {
    const h = this.s.hero, others = this.s.others?.() ?? [];
    for (const g of [...this.ground]) {
      if (time - g.born > 60000) { this.removeLoot(g, true); continue; }
      if (!g.landed || g.busy) continue;
      const d = Math.hypot(g.x - h.x, g.y - h.y);
      if (g.skip === undefined) g.skip = lootSkip(S(), isGear(itemDef(g.id)), g.rar, undefined, !!g.set);   // 👑 VIP: gear below the chosen rarity stays on the ground
      if (!g.skip && !this.s.dead && time > g.retryT && (d < LOOT_REACH || g.magnet)) { this.flyLoot(g); continue; }   // (director: as far as a ranged skill reaches)
      if (!g.skip && !this.s.dead && time > g.retryT && d < FOX_REACH && this.s.fox?.idle) { this.foxFetch(g); continue; }   // (🦊 a little further: the fox runs and carries it back)
      // left on the ground: someone else may take it
      if (time - g.born > 3500 && d > 110 && others.length) {
        const o = others.find(q => Math.hypot(q.x - g.x, q.y - g.y) < 16);
        if (o) { act('dropLost', { did: g.did }); this.float(g.x, g.y - 20, `${o.name} เก็บไปแล้ว!`, '#ff9a7a', 8); this.removeLoot(g, true); continue; }
        if (!g.lured) { const n = others.filter(q => Math.hypot(q.x - g.x, q.y - g.y) < 260).sort((a, b) => Math.hypot(a.x - g.x, a.y - g.y) - Math.hypot(b.x - g.x, b.y - g.y))[0]; if (n) { n.grab(g.x, g.y); g.lured = true; } }
      }
    }
  }

  /** Daily dungeon: waves of the land's monsters, then its boss. They fight back (challenge mode) and never respawn. */
  dungeon: { wave: number; left: number; onWave: (w: number) => void; onClear: () => void; /** (cave) the scene starts each wave as the hero walks on */ onWaveDone?: () => void; /** 🗼 the tower floor (one wave) */ tower?: number; /** ☁ the sky dungeon's tier */ sky?: number; /** ☁ when its boss came */ skyBossT?: number } | null = null;
  startDungeon(li: number, level: number, pick: () => { x: number; y: number }, onWave: (w: number) => void, onClear: () => void, onWaveDone?: () => void) {
    this.stage = dungeonStage(li, level); this.pickSpot = pick; this.bossSpot = null;
    this.dungeon = { wave: 0, left: 0, onWave, onClear, onWaveDone }; if (!onWaveDone) this.nextWave();   // (cave: the first wave waits down the tunnel)
  }
  /** 🗼 one tower floor (systems/tower.ts): its monsters all at once in the hall when the hero walks in (onWaveDone: the cave's way) */
  startTower(f: number, pick: () => { x: number; y: number }, onWave: (w: number) => void, onClear: () => void) {
    TOWER_CUR.f = f; this.stage = towerStage(f); this.pickSpot = pick; this.bossSpot = null;
    this.dungeon = { wave: 0, left: 0, onWave, onClear, onWaveDone: () => undefined, tower: f };
  }
  /** ☁ the sky dungeon (systems/divine.ts): SKY_WAVES packs ahead along the lane, then the boss alone (enraged after 3 minutes) */
  startSky(t: number, pick: () => { x: number; y: number }, bossAt: () => { x: number; y: number }, onWave: (w: number) => void, onClear: () => void) {
    SKY_CUR.t = t; this.stage = skyStage(t); this.pickSpot = pick; this.bossSpot = null; this.skyBossAt = bossAt;
    this.dungeon = { wave: 0, left: 0, onWave, onClear, sky: t }; this.nextWave();
  }
  private skyBossAt: () => { x: number; y: number } = () => ({ x: 0, y: 0 });
  nextWave() {
    const d = this.dungeon!, L = this.stage!.land;
    if (d.sky) {
      if (d.wave < SKY_WAVES) { for (let i = 0; i < SKY_WAVE_MOBS; i++) { const p = this.pickSpot!(); this.spawn(L.mobs[(i + d.wave) % L.mobs.length], p.x, p.y, false); } d.left = SKY_WAVE_MOBS; }
      else {
        const p = this.skyBossAt(); this.spawn(L.boss!, p.x, p.y, true); d.left = 1; d.skyBossT = this.s.time.now;
        const m = this.mons[this.mons.length - 1], t0 = d.skyBossT;
        this.s.time.delayedCall(SKY_ENRAGE_MS, () => { if (!m.alive || this.dungeon?.skyBossT !== t0) return; m.atk = Math.round(m.atk * SKY_ENRAGE_K); m.sp.setTint(0xff9a7a); bus.emit(EV.TOAST, `🔥 ${m.m.name} คลั่ง! โจมตีแรงขึ้น 3 เท่า`, '#ff6a5a'); });
      }
      d.wave++; d.onWave(d.wave); return;
    }
    if (d.tower) {   // 🗼 (director 28 Nov) packs down the floor's tunnel one after another, then the hall: a boss floor's boss + 2 guards, else a big pack
      const W = towerWaves(d.tower);
      if (d.wave < W.length) { const n = W[d.wave]; for (let i = 0; i < n; i++) { const p = this.pickSpot!(); this.spawn(L.mobs[(i + d.wave) % L.mobs.length], p.x, p.y, false); } d.left = n; }
      else if (towerBossFloor(d.tower)) { const p = this.pickSpot!(); this.spawn(L.boss, p.x, p.y, true); for (let i = 0; i < 2; i++) { const q = this.pickSpot!(); this.spawn(L.mobs[i % L.mobs.length], q.x, q.y, false); } d.left = 3; }
      else { const n = towerHall(d.tower); for (let i = 0; i < n; i++) { const p = this.pickSpot!(); this.spawn(L.mobs[i % L.mobs.length], p.x, p.y, false); } d.left = n; }
      d.wave++; d.onWave(d.wave); return;
    }
    if (d.wave < DUNGEON_WAVES.length) { const n = DUNGEON_WAVES[d.wave]; for (let i = 0; i < n; i++) { const p = this.pickSpot!(); this.spawn(L.mobs[(i + d.wave) % L.mobs.length], p.x, p.y, false); } d.left = n; }
    else {   // the end: the boss and its guards (the first spot is the boss's, the next ones beside it)
      const p = this.pickSpot!(); this.spawn(L.boss, p.x, p.y, true);
      for (let i = 0; i < DUNGEON_MINIONS; i++) { const q = this.pickSpot!(); this.spawn(L.mobs[i % L.mobs.length], q.x, q.y, false); }
      d.left = 1 + DUNGEON_MINIONS;
    }
    d.wave++; d.onWave(d.wave);
  }
  /** bring a dead monster back somewhere else on the map */
  /** a bot player (test crowd) finished this monster: it dies and comes back, the player gets nothing */
  botKill(m: Mon) {
    if (!m.alive) return;
    m.alive = false; m.bar.clear();
    { const sh = m.sp.getData('sh') as Phaser.GameObjects.Image | undefined; if (sh) this.s.tweens.add({ targets: sh, alpha: 0, duration: 400 }); }
    (m.sp.getData('aura') as Phaser.GameObjects.Image | undefined)?.destroy(); (m.sp.getData('aura2') as Phaser.GameObjects.Sprite | undefined)?.destroy(); (m.sp.getData('ring') as Phaser.GameObjects.Sprite | undefined)?.destroy();
    this.s.burst(m.sp, 0xbfe8ff); m.sp.setVisible(false); fx2(this.s, 'fx_mon_death', m.x, m.y - 6, m.y + 1, 0.8);
    botKillNote(m.sid);
    if (!this.dungeon) this.respawn(m);
  }
  respawn(m: Mon) {
    if (!m.boss) { this.pending.push({ m, at: this.s.time.now + respawnMs(m.animal ? (this.stage?.n === WILD ? 12000 : 20000) : 8000 + Math.random() * 6000, this.solo ? 1 : this.pop) }); return; }
    this.s.time.delayedCall(300000, () => { if (this.s.sys.isActive() && this.s.stageN === this.stage?.n) this.revive(m); });
  }
  /** remove a dead monster's leftovers */
  dispose(m: Mon) {
    const i = this.mons.indexOf(m); if (i >= 0) this.mons.splice(i, 1);
    (m.sp.getData('sh') as Phaser.GameObjects.Image | undefined)?.destroy(); (m.sp.getData('aura') as Phaser.GameObjects.Image | undefined)?.destroy(); (m.sp.getData('aura2') as Phaser.GameObjects.Sprite | undefined)?.destroy(); (m.sp.getData('ring') as Phaser.GameObjects.Sprite | undefined)?.destroy(); m.sp.destroy(); m.bar.destroy();
  }
  private revive(m: Mon) {
    this.dispose(m);
    const p = m.boss && this.bossSpot ? this.bossSpot : this.pickSpot!();
    this.spawn(m.m, p.x, p.y, m.boss);
    const nm = this.mons[this.mons.length - 1]; nm.animal = m.animal;
    nm.sp.setAlpha(0); this.s.tweens.add({ targets: nm.sp, alpha: 1, duration: 600 });
    if (m.boss) bus.emit(EV.TOAST, `${m.m.name} ปรากฏตัวอีกครั้ง!`, '#ff8a6a');
  }
  /** monsters keep up with the crowd: respawn on time, bring dead ones back early when the map runs low, add more
   *  when more players arrive, let extras go when they leave (never in a dungeon) */
  private keepUp(time: number) {
    if (this.dungeon || !this.stage || !this.pickSpot || !this.ownMobs || this.hold) return;
    const wild = this.stage.n === WILD, target = monTarget(this.baseCount, this.solo ? 1 : this.pop);   // (own monsters: as many as for one player)
    const common = this.mons.filter(m => !m.boss && !m.bounty), alive = common.filter(m => m.alive).length;
    this.pending.sort((a, b) => a.at - b.at);
    let early = alive < lowWater(target) ? 3 : 0, n = 0;
    while (this.pending.length && n < 4 && (this.pending[0].at <= time || early-- > 0)) {
      const { m } = this.pending.shift()!; n++;
      if (common.length > target) { this.dispose(m); common.splice(common.indexOf(m), 1); } else this.revive(m);
    }
    for (let k = common.length; k < target && n < 4; k++, n++) {
      const p = this.pickSpot(), mob = wild ? GAME[k % 3 === 0 ? 1 : 0] : mobFor(this.stage, Math.random());
      this.spawn(mob, p.x, p.y, false); const nm = this.mons[this.mons.length - 1]; nm.animal = wild;
      nm.sp.setAlpha(0); this.s.tweens.add({ targets: nm.sp, alpha: 1, duration: 600 });
    }
  }

  /** the wandering bounty lord, when this map is the bounty's map (systems/bounty.ts) */
  spawnBounty(n: number) {
    // (player report 16 Nov: "the bounty pays sometimes, sometimes not") online the SERVER's number for the lord must be used —
    // the game's own count gave it another number, so the kill often did not match the server's bounty
    if (isOnline()) { const st = this.stage; actServer('bountySpawn', { n }).then(r => { if (!refused(r) && this.stage === st && this.s.sys.isActive() && !this.mons.some(m => m.bounty && m.alive)) this.placeBounty(r); }); return; }
    const r = act('bountySpawn', { n }); if (refused(r)) return;
    this.placeBounty(r);
  }
  private placeBounty(r: { sid: number; mob: StageMon; name: string; hp: number }) {
    if (!this.pickSpot) return;
    const p = this.pickSpot(), mob = { ...r.mob, name: `👑 ${r.name}`, size: Math.round(r.mob.size * 1.6) };
    this.spawn(mob, p.x, p.y, false, { sid: r.sid, hpMult: r.hp });
    const m = this.mons[this.mons.length - 1]; m.bounty = true; m.local = true;
    m.sp.setScale(m.sp.scaleX * 1.6);
    const ea = fx2(this.s, 'fx_elite_aura', p.x, p.y + 2, p.y + 1, mob.size / 40); ea?.setTint(0xff7a5a); if (ea) m.sp.setData('aura2', ea);
    fx2(this.s, 'fx_boss_spawn', p.x, p.y + 4, p.y - 1, 1.8);
    bus.emit(EV.TOAST, `👑 ${r.name} อยู่ในแผนที่นี้! (ค่าหัว)`, '#ffb04a');
  }
  spawn(m: StageMon, x: number, y: number, boss: boolean, forced?: { sid: number; hpMult: number }, mir?: { sid: number; elite: boolean }) {
    const base = MONSTERS[m.kind]; const st = scaleStats(base, this.stage?.level ?? 100, boss);   // (🕊 the arena keeps no stage: the room's boss sets its own numbers after)
    const online = isOnline() && !mir && !forced;
    const reg0 = mir ? (act('mirror', { sid: mir.sid, key: m.key, boss, elite: mir.elite }), mir) : forced ? { sid: forced.sid, elite: false } : spawnNote({ key: m.key, boss, animal: !!base.animal }, online ? r => { if (r.elite) this.makeGolden(r.sid); } : undefined);   // (📦 told to the server in a batch)
    const reg = { sid: reg0.sid, elite: online ? false : reg0.elite };   // online: the server says later whether it is golden   // the server names the spawn and decides golden monsters
    if (reg.elite) st.hp *= 5;
    if (this.dungeon && !boss && this.stage) st.hp = Math.round(st.hp * dungeonHpK(this.stage.level));   // (timed waves: less of the gear HP)
    if (this.dungeon?.sky) { const q = boss ? skyBoss(this.dungeon.sky) : skyMob(this.dungeon.sky); st.hp = q.hp; st.atk = q.atk; st.def = q.def; }   // (☁ the tier's numbers — the server checks the same)
    else if (this.dungeon?.tower) { const k = towerK(this.dungeon.tower) * (boss ? 1.15 : 1); st.hp = Math.round(st.hp * k); st.atk = Math.round(st.atk * k); }   // (🗼 the floor's own toughness)
    else if (this.dungeon) { const k = boss ? 1.15 : 1 + DUNGEON_WAVE_K * this.dungeon.wave; st.hp = Math.round(st.hp * k); st.atk = Math.round(st.atk * k); }   // (🕳 each wave down the tunnel is tougher — director 27 Nov)
    if (isPvp(this.stage?.n ?? 0)) { st.hp = Math.round(st.hp * PVP_MON_HP); st.atk = Math.round(st.atk * PVP_MON_ATK); }   // (⚔ battlefield: tough, soft-hitting)
    if (isFpk(this.stage?.n ?? 0)) { { const ek = reg.elite ? 5 : 1; st.hp = fpkMonHp(st.hp / ek, derive(S()), S().cls === 'mage', st.def) * ek; } st.atk = Math.round(st.atk * FPK_MON.atk); }   // (🩸 tough for the hero who fights here — systems/fpk.ts)   // (🩸 Free PK: tougher, harder hits — systems/fpk.ts)
    if (forced) { st.hp *= forced.hpMult; st.atk = Math.round(st.atk * 2.2); st.exp *= 20; }
    const sc = this.s;
    let sp: Phaser.GameObjects.Sprite;
    if (CH[m.key]) { sp = sc.add.sprite(x, y, `c_${m.key}_idle`); setIdle(sp, m.key, 0); sp.setScale(SPRITE_SCALE[m.key] ?? 1); }
    else { sp = sc.add.sprite(x, y, '__DEFAULT').setVisible(false); }
    const ph = CH[m.key] ? null : sc.add.ellipse(x, y - m.size * 0.3, m.size * 0.6, m.size * 0.5, 0x5a2a3a).setStrokeStyle(1, 0x140a10);
    if (ph) sp.setData('ph', ph);
    const bar = sc.add.graphics().setDepth(99960);
    const shw = m.size * (boss ? 0.75 : 0.62);
    const sh = pxShadow(sc, x, y, shw, shw * 0.34, 0.45);
    sp.setData('sh', sh);
    if (reg.elite) fx2(sc, 'fx_golden_spawn', x, y - 10, y + 1, 1.1);
    if (boss) fx2(sc, 'fx_boss_spawn', x, y + 4, y - 1, 1.6);
    if (reg.elite) {   // golden monster: gold aura, a bit bigger
      sp.setScale(1.2);
      const au = sc.add.image(x, y - m.size * 0.35, 'td_glow').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setDepth(y - 1).setScale(m.size / 40);
      sc.tweens.add({ targets: au, alpha: { from: 0.45, to: 1 }, scale: { from: m.size / 44, to: m.size / 34 }, duration: 700, yoyo: true, repeat: -1 });
      sp.setData('aura', au);
      const ea = fx2(sc, 'fx_elite_aura', x, y + 2, y + 1, m.size / 40); if (ea) sp.setData('aura2', ea);
    }
    // a circle on the ground: a faint red ring under monsters (brighter once they fight), a big dark rune circle with rising
    // flames under bosses so they stand out from everything else on the map
    if (!base.animal) {
      const rg = boss ? fx2(sc, 'fx_boss_aura', x, y + 1, y - 3, Math.max(0.8, m.size / 140))?.setOrigin(0.5, 0.64).setAlpha(0.95)
        : fx2(sc, 'fx_ring_mon', x, y, y - 3, Math.max(0.45, m.size / 70))?.setOrigin(0.5, 0.5).setAlpha(0.4);
      if (rg) { rg.anims.setProgress(Math.random()); sp.setData('ring', rg); }
    }
    this.mons.push({ sp, m, hp: st.hp, max: st.hp, atk: st.atk, def: st.def, exp: st.exp, gold: st.gold, x, y, hx: x, hy: y, dir: 0, last: 0, alive: true, bar, boss, hitT: 0, atkT: 0, sid: reg.sid, elite: reg.elite, ...(this.solo && !mir ? { local: true } : {}) });
  }

  // ---------- skills ----------
  shieldHp = 0; shieldUntil = 0; shieldEnd: (() => void) | null = null;
  /** shield soaks damage first */
  absorb(dmg: number) {
    if (this.shieldHp <= 0 || this.s.time.now > this.shieldUntil) { this.shieldHp = 0; return dmg; }
    const a = Math.min(this.shieldHp, dmg); this.shieldHp -= a;
    if (a > 0) this.float(this.s.hero.x, this.s.hero.y - 48, `🛡${gN(a)}`, '#ffe080', 8);
    if (this.shieldHp <= 0) { this.shieldEnd?.(); this.shieldEnd = null; }
    return dmg - a;
  }
  /** 🌟 one hit on the hero from monster `m` (null = no attacker): the skill shield, โล่มานา (MP pays a share), สะท้อนบาป
   *  (a share back at the attacker), then HP — and พรคุ้มภัย (a killing blow leaves the hero standing, once a minute) */
  guardT = -1e9; fightT = -1e9; thornT = 0; regenT = 0; wasLow = false;
  /** 🗡 เงาอมตะ: ready again at / untouchable until */
  undT = -1e9; invT = 0;
  takeHit(m: Mon | null, dmg: number) {
    const s = S(); if (dmg <= 0) return 0;
    if (this.s.time.now < this.invT) return 0;   // (🗡 เงาอมตะ: untouchable a moment)
    if (m && isFpk(this.stage?.n ?? 0)) dmg = Math.max(dmg, Math.round(derive(s).maxHp * (m.boss || m.wb ? FPK_MON.bossChip : FPK_MON.chip)));   // (🩸 Free PK: even the best armour feels every hit)
    const dr = derive(s).dr; if (dr > 0) dmg = Math.max(1, Math.round(dmg * (1 - dr)));   // (❄ the frost set: hits land softer)
    const fb = formBonus(s), now = this.s.time.now, h = this.s.hero; this.fightT = now;
    let left = this.absorb(dmg);
    if (fb.manaShield > 0 && left > 0 && !uiOpt(s).msOff) { const pay = Math.min(Math.round(left * fb.manaShield / 100), Math.floor(s.mp)); if (pay > 0) { s.mp -= pay; left -= pay; this.float(h.x - 12, h.y - 46, `🔵 โล่มานา -${gN(pay)}`, '#8ac8ff', 9); } }
    if (fb.thorns > 0 && m && m.alive && !isPvp(this.stage?.n ?? 0)) {
      const back = Math.max(1, Math.round(dmg * fb.thorns / 100));
      if (now > this.thornT) { this.thornT = now + 1200; this.float(m.x, m.y - m.m.size - 14, `🌵 สะท้อน ${gN(back)}`, '#ffd27a', 10); }
      this.hurtMon(m, back, false, false, true);
    }
    s.hp = Math.max(0, s.hp - left);
    if (s.hp <= 0 && fb.guard > 0 && !raidFlag.on && now - this.guardT > 60000) {
      this.guardT = now; const heal = Math.max(1, Math.round(derive(s).maxHp * fb.guard / 100)); s.hp = heal;
      this.float(h.x, h.y - 60, `👼 พรคุ้มภัย! +${gN(heal)}`, '#fff3a0', 11); this.ring(h.x, h.y - 6, 46, 0xfff3a0, 520); this.sparks(h.x, h.y - 18, 0xffffff, 16);
    }
    if (s.hp <= 0 && fb.undying > 0 && now >= this.undT) { this.undT = now + undCdMs(fb.undying); s.hp = 1; this.undying(); }   // (🗡 เงาอมตะ — director 16 Dec: dodge out, a cheat-death in)
    return left;
  }
  alive() { return this.mons.filter(m => m.alive); }
  /** 💎 the gacha skin this hero shows (worn, or the admin's try-on) */
  skinDef() { if ((this.s as unknown as { wild?: boolean }).wild) return undefined; const id = skinShown(S()); return id ? SKIN_BY_ID[id] : undefined; }   // (none in the Deepwild)
  /** an effect, by the skin when one is worn (director 25 Nov: "all new skill effects for whoever wears these skins — grand,
   *  a little see-through, shards flying, exploding"): its own art `fxk_<skin>_<skill | hit>` once made (tools/gen_skin_fx.py),
   *  else the usual one in the skin's colours — slightly see-through with a glowing copy behind — and the boom where it lands
   *  (power 0 = none: self buffs). Without a skin: the usual effect, unchanged. */
  fxS(key: string, what: string, x: number, y: number, depth: number, scale: number, power = 1, flip = false, o: { rot?: number; follow?: boolean; origin?: [number, number] } = {}) {
    const def = this.skinDef();
    if (!def) {
      const sp = fx2(this.s, key, x, y, depth, scale)?.setFlipX(flip);
      if (sp && o.origin) sp.setOrigin(o.origin[0], o.origin[1]);
      if (sp && o.rot !== undefined) sp.setRotation(o.rot).setFlipY(Math.cos(o.rot) < 0);   // (aimed exactly, never upside down)
      if (sp && o.follow) { const h = this.s.hero, dx = x - h.x, dy = y - h.y, upd = () => { if (!sp.active) { this.s.events.off('update', upd); return; } sp.setPosition(h.x + dx, h.y + dy); }; this.s.events.on('update', upd); }
      return softFx(this.s, sp ?? null, gfx.low);   // (✨ see-through and glowing, never a solid sticker)
    }
    const own = `fxk_${def.id}_${what}`, has = hasFx2(own), k = has ? own : key, f = def.fire;
    if (!has) {   // (no art of its own yet: only the boom — the old effect is never shown under a skin)
      if (power > 0) { this.s.time.delayedCall(what === 'hit' ? 0 : 110, () => skinBoom(this.s, def, x, y, power, gfx.low)); if (power >= 1 && !gfx.low) this.s.cameras.main.shake(110, 0.0028); }
      else skinBoom(this.s, def, x, y, 0.45, true);
      return null;
    }
    { const b = fx2Size(own);   // (the skin's art comes in any size: shown at a set size on screen — a hit, a skill, a finisher; LIMITED a bit bigger)
      const want = what === 'hit' ? 48 : SKIN_BIG.has(what) ? 150 : 100;
      if (b) scale = scale / 1.1 * want / Math.max(b.h, b.w * 0.85) * (def.tier === 'lt' ? 1.12 : 1); }
    const sp = fx2(this.s, k, x, y, depth, scale)?.setFlipX(flip).setAlpha(0.85);
    if (!sp) return sp;
    if (o.origin) sp.setOrigin(o.origin[0], o.origin[1]);
    if (o.rot !== undefined) sp.setRotation(o.rot).setFlipY(Math.cos(o.rot) < 0);   // (aimed: turned toward the target, never upside down)
    const gl = gfx.low ? null : fx2(this.s, k, x, y, depth - 0.5, scale * 1.06)?.setFlipX(flip).setFlipY(sp.flipY).setOrigin(sp.originX, sp.originY).setRotation(sp.rotation).setTint(def.glow).setAlpha(0.4).setBlendMode(Phaser.BlendModes.ADD);
    if (o.follow) {   // (around / in front of the hero: moves with the hero, never left behind)
      const h = this.s.hero, dx = x - h.x, dy = y - h.y, upd = () => { if (!sp.active) { this.s.events.off('update', upd); return; } sp.setPosition(h.x + dx, h.y + dy); gl?.active && gl.setPosition(h.x + dx, h.y + dy); };
      this.s.events.on('update', upd);
    }
    if (power > 0) { this.s.time.delayedCall(what === 'hit' ? 0 : 160, () => skinBoom(this.s, def, x, y, power * 0.7, gfx.low)); if (power >= 1 && !gfx.low) this.s.cameras.main.shake(110, 0.0028); }   // (its art explodes already: the boom adds the shards / flash, smaller)
    return sp;
  }
  /** where a skill's effect lands: the nearest monsters — or, in the Golden Temple (no monsters), the hero it was aimed at
   *  (director 29 Nov: "skills fire anywhere, never on the hero") — a picture only, the room decides the hit */
  visTargets(r: number): Mon[] {
    const n = this.pvpOnly ? [] : this.nearest(r); if (n.length) return n;
    const t = (this.s as unknown as { arenaTgt?: { x: number; y: number; at: number } }).arenaTgt;
    return t && this.s.time.now - t.at < 1200 ? [{ x: t.x, y: t.y, alive: true, m: { size: 44 } } as unknown as Mon] : [];
  }
  nearest(r: number) { const h = this.s.hero; return this.alive().filter(m => Math.hypot(m.x - h.x, m.y - h.y) < r).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y)); }
  hitSk(m: Mon, sk: SkillDef, knock = 0) {
    if (!m.alive || this.pvpOnly) return 0;   // (🩸 "hit people" mode: skills never touch monsters)
    const r = skillHit(S(), sk, m.def, Math.random, isBossy(m));
    this.passTags(m, derive(S()), r.crit);
    const asn = S().cls === 'assassin' && !m.animal;
    if (asn && ASN_EXEC[sk.id] && m.max > 0 && m.hp / m.max < ASN_EXEC_HP) {   // 🗡 ประหาร: a foe below 30% HP takes much more
      r.dmg = Math.round(r.dmg * ASN_EXEC[sk.id]); fx2(this.s, 'fx_asn_exec', m.x, m.y - m.m.size * 0.5, 99991, 1.1);
      this.tag('exec', 1500, m.x, m.y - m.m.size - 34, 'ประหาร!', '#ff4a4a', 12);
    }
    this.hurtMon(m, r.dmg, r.crit, sk.stat === 'matk');
    if (asn && r.dmg > 0 && m.alive && /^n[2-5]_/.test(sk.id)) this.bleed(m, Math.max(1, Math.round(r.dmg * ASN_BLEED / ASN_BLEED_TICKS)));
    if (asn && ASN_MARK[sk.id] && m.alive) this.mark(m, ASN_MARK[sk.id]);
    if (sk.cc && m.alive && !m.boss && !m.wb && !m.wbg && (m.local || !this.mirror)) this.stunMon(m, sk.cc, sk.color ?? 0x9ae8ff);
    if (knock && m.alive && !m.boss) { const h = this.s.hero, a = Math.atan2(m.y - h.y, m.x - h.x), nx = m.x + Math.cos(a) * knock, ny = m.y + Math.sin(a) * knock; if (!this.s.isBlocked(nx, ny)) { m.x = nx; m.y = ny; } }
    return r.dmg;
  }
  /** (4th skills) a monster held in place: a glowing bond under it and stars over its head for the time */
  stunMon(m: Mon, ms: number, col: number) {
    if (this.pvpOnly) return;
    const now = this.s.time.now; m.ccT = now + ms;
    const g = this.s.add.ellipse(m.x, m.y + 2, m.m.size * 0.9, m.m.size * 0.34).setStrokeStyle(2, col, 0.95).setFillStyle(col, 0.18).setDepth(m.y - 1).setBlendMode(Phaser.BlendModes.ADD);
    const st = this.s.add.text(m.x, m.y - m.m.size * 0.85, '✦ ✦', { fontFamily: 'sans-serif', fontSize: '8px', color: '#fff6b0', stroke: '#2a1a00', strokeThickness: 2, resolution: 4 }).setOrigin(0.5).setDepth(99990);
    this.s.tweens.add({ targets: g, alpha: { from: 1, to: 0.5 }, duration: 260, yoyo: true, repeat: Math.max(0, Math.floor(ms / 520) - 1) });
    const ev = this.s.time.addEvent({ delay: 50, loop: true, callback: () => { if (!m.alive || this.s.time.now > (m.ccT ?? 0)) { g.destroy(); st.destroy(); ev.remove(); return; } g.setPosition(m.x, m.y + 2); st.setPosition(m.x, m.y - m.m.size * 0.85).setAngle(Math.sin(this.s.time.now / 120) * 12); } });
  }
  ring(x: number, y: number, r: number, col: number, dur = 380) {
    this.vfx.wave(x, y, r, col, dur); this.vfx.glow(x, y - 6, col, r / 30, dur, 0.8);
  }

  /** Cast a skill (already paid for by systems/skillCast.beginCast). Returns the text to float over the hero. */
  private leapAim: { m: Mon; extra: number; id: string } | null = null;
  castSkill(sk: SkillDef) {
    if (sk.back) {   // (4th skill) a jump back first — away from the nearest foe — then the skill from there
      const h0 = this.s.hero, f = this.nearest(240)[0], a0 = f ? Math.atan2(h0.y - f.y, h0.x - f.x) : Math.atan2(-Math.cos(this.s.dir * Math.PI / 4), -Math.sin(this.s.dir * Math.PI / 4));
      // (player report 27 Nov: back against a wall = stuck) the way back blocked: jump out to the side that is free the farthest
      const reach = (a: number) => { let bx = h0.x, by = h0.y, got = 0; for (let d = 4; d <= sk.back!; d += 4) { const nx = h0.x + Math.cos(a) * d, ny = h0.y + Math.sin(a) * d; if (!this.s.canLand(nx, ny)) break; bx = nx; by = ny; got = d; } return { bx, by, got }; };
      // (director 27 Nov: "sure at the map edge?") look round 12 ways — never back toward the foe — and take the longest jump
      let best = reach(a0); if (best.got < sk.back * 0.5) for (const da of [Math.PI / 2, -Math.PI / 2, Math.PI / 3, -Math.PI / 3, Math.PI * 2 / 3, -Math.PI * 2 / 3, Math.PI / 6, -Math.PI / 6, Math.PI * 5 / 6, -Math.PI * 5 / 6]) { const r = reach(a0 + da); if (r.got > best.got + 4) best = r; }
      const { bx, by } = best;
      this.vfx.dust(h0.x, h0.y, 8, 26);
      this.s.tweens.add({ targets: h0, x: bx, y: by, duration: 170, ease: 'Quad.easeOut' }); this.s.tweens.add({ targets: h0, scale: h0.scale * 1.12, duration: 85, yoyo: true });
      // (player report 27 Nov: "after the jump the arrows land short of the monster") the jump took the hero out of the shot's
      //  reach: the arrows go for the foe aimed at before the jump, and fly that much further
      this.leapAim = f ? { m: f, extra: Math.hypot(bx - h0.x, by - h0.y), id: sk.id } : null;
      this.s.time.delayedCall(180, () => this.castSkill({ ...sk, back: undefined }));
      return;
    }
    const skin = this.skinDef();   // (💎 director 25 Nov: a skin's skills show ONLY its own effects — nothing old stacked on top)
    const h = this.s.hero, col = skin ? skin.fire[0] : sk.color ?? 0xffe8a0, s = S();
    const la = this.leapAim?.id === sk.id ? this.leapAim : null; this.leapAim = null;   // (🦘 a jump-back skill: its foe and the extra reach)
    const near = la && la.m.alive ? la.m : this.nearest(240)[0];
    const aim = near ? Math.atan2(near.y - near.m.size * 0.35 - (h.y - 18), near.x - h.x) :   // (aimed where the shot flies: from the hand to the monster's middle — 27 Nov, shots missed)
      Math.atan2(Math.cos(this.s.dir * Math.PI / 4), Math.sin(this.s.dir * Math.PI / 4));
    const fx = Math.cos(aim), fy = Math.sin(aim);
    if (near) this.s.dir = dirOf(fx, fy);
    // the 4th-form finishers get a big PixelLab effect on top (where the hero lands, or on each target hit)
    const ULT = SKILL_ULT;   // (form 5's finishers too)
    const u = ULT[sk.id];
    if (u && !skin) {
      if (u[1] === 'land') { if (sk.kind !== 'leap') this.s.time.delayedCall(u[2], () => this.fxS(u[0], sk.id + '_ult', h.x, h.y + 4, h.y + 2, 1.3, 1.4)); }   // (a leap's finisher starts in the leap, at the landing spot)
      else this.visTargets(230).slice(0, sk.count ?? 5).forEach((m, i) => this.s.time.delayedCall(u[2] + i * 90, () => this.fxS(u[0], sk.id + '_ult', m.x, m.y + 2, m.y + 2, 0.9, i ? 0.6 : 1)));
    }
    // one designed PixelLab effect per skill (tools/gen_vfx2.py fx_sk_*): the old pixelfx layer and the code-drawn
    // decorations stay quiet for this cast, so nothing stacks (projectiles still fly; they carry the hit)
    const SK_AT = SKILL_AT;
    const sfk = 'fx_sk_' + sk.id, designed = hasFx2(sfk);
    if (designed || u || skin) this.vfx.quietUntil = this.s.time.now + (skin ? 2600 : 1300);
    if (skin) {   // (💎 a skin: exactly one effect per skill — its own; director 25 Nov: "at the right angle, never drifting off the hero")
      const at = sk.atTarget ? 'target' : SK_AT[sk.id] ?? (sk.kind === 'rain' || sk.kind === 'shot' || sk.kind === 'pierce' ? 'target' : sk.kind === 'strike' ? 'front' : sk.kind === 'dash' || sk.kind === 'leap' ? 'land' : 'hero');
      const pw = sk.kind === 'heal' || sk.kind === 'shield' || sk.kind === 'buff' ? 0 : 1, rot = SKIN_ROT.has(sk.id), body = -20;   // (self buffs glow, never explode; body = the hero's middle)
      if (at === 'hero') this.s.time.delayedCall(40, () => this.fxS(sfk, sk.id, h.x, h.y + body, h.y + 1, 1.1, pw, false, { follow: true, origin: [0.5, 0.5] }));
      else if (at === 'front') this.fxS(sfk, sk.id, h.x + fx * 22, h.y + body + 4 + fy * 12, h.y + 2, 1, pw, !rot && fx < -0.2, { follow: true, origin: [0.5, 0.5], rot: rot ? aim : undefined });
      else if (at === 'land') this.s.time.delayedCall(sk.kind === 'leap' ? 340 : 210, () => this.fxS(sfk, sk.id, h.x, h.y + 4, h.y + 2, 1.1, pw, false, { origin: [0.5, 0.8] }));
      else this.visTargets(sk.kind === 'rain' ? 240 : 200).slice(0, Math.max(1, sk.count ?? 1)).forEach((m, i) => this.s.time.delayedCall((sk.kind === 'rain' ? 420 : 240) + i * 80, () => {
        if (!m.alive) return; const ty = m.y - m.m.size * 0.35, a = Math.atan2(ty - (h.y + body), m.x - h.x);
        this.fxS(sfk, sk.id, m.x, sk.kind === 'rain' ? m.y + 2 : ty, m.y + 2, 0.95, i ? 0.6 : pw, !rot && m.x < h.x, { origin: sk.kind === 'rain' ? [0.5, 0.8] : [0.5, 0.5], rot: rot ? a : undefined });
      }));
    } else if (designed) {
      const at = sk.atTarget ? 'target' : SK_AT[sk.id] ?? (sk.kind === 'rain' || sk.kind === 'shot' || sk.kind === 'pierce' ? 'target' : sk.kind === 'strike' ? 'front' : sk.kind === 'dash' || sk.kind === 'leap' ? 'land' : 'hero');
      const pw = sk.kind === 'heal' || sk.kind === 'shield' || sk.kind === 'buff' ? 0 : 1;   // (💎 skin: self buffs glow, never explode)
      const rot = SKILL_ROT.has(sk.id);   // (director 3 Dec "angles exact": line effects turn to the aim — up/down too, not only a left/right flip)
      if (at === 'hero') this.s.time.delayedCall(60, () => this.fxS(sfk, sk.id, h.x, h.y + 4, h.y + 1, 1.1, pw));
      else if (at === 'front') { if (rot) this.fxS(sfk, sk.id, h.x + fx * 26, h.y - 16 + fy * 18, h.y + 2, 1, pw, false, { follow: true, origin: [0.5, 0.5], rot: aim }); else this.fxS(sfk, sk.id, h.x + fx * 24, h.y - 4 + fy * 14, h.y + 2, 1, pw, fx < -0.2); }
      else if (at === 'land') this.s.time.delayedCall(sk.kind === 'leap' ? 340 : 210, () => this.fxS(sfk, sk.id, h.x, h.y + 2, h.y + 2, 1.1, pw));
      else this.visTargets(sk.kind === 'rain' ? 240 : 200).slice(0, Math.max(1, sk.count ?? 1)).forEach((m, i) => this.s.time.delayedCall((sk.kind === 'rain' ? 420 : 240) + i * 80, () => {
        if (!m.alive) return; const ty = m.y - m.m.size * 0.3;
        if (rot) this.fxS(sfk, sk.id, m.x, ty, m.y + 2, 0.95, i ? 0.6 : pw, false, { origin: [0.5, 0.5], rot: Math.atan2(ty - (h.y - 18), m.x - h.x) });
        else this.fxS(sfk, sk.id, m.x, ty, m.y + 2, 0.95, i ? 0.6 : pw);
      }));
    }
    this.float(h.x, h.y - 56, sk.name, '#' + col.toString(16).padStart(6, '0'), 10);
    const times = (n: number, gap: number, f: (i: number) => void) => { for (let i = 0; i < n; i++) this.s.time.delayedCall(i * gap, () => f(i)); };
    // PixelLab effect art layered over the procedural effects
    const el = element(sk), V = this.vfx;
    const pf = (SKILL_PFX[sk.id] ?? []).some(u => this.s.anims.exists('pfx_' + u.fx));
    const artOn = !pf && !designed && !skin;
    const blastKey = el === 'fire' ? 'px_fx_blast_fire' : el === 'dark' ? 'px_fx_blast_arcane' : 'px_fx_blast_w';
    const blastTint = el === 'fire' || el === 'dark' ? undefined : col;
    const circle = (x: number, y: number, size: number, dur = 600) => !artOn ? null : V.art('px_fx_circle_w', x, y, { s0: size * 0.35, s1: size, sy: 0.55, a0: 0.95, tint: col, dur, depth: y - 2, spin: 60 });
    const blast = (x: number, y: number, size: number, delay = 0) => !artOn ? null : V.art(blastKey, x, y, { s0: size * 0.3, s1: size, a0: 1, dur: 420, tint: blastTint, delay });
    const slashArt = (x: number, y: number, a: number, size: number, flip = false) => !artOn ? null : V.art('px_fx_slash', x, y, { rot: a - Math.PI / 2 + (flip ? Math.PI : 0), s0: size * 0.7, s1: size * 1.1, a0: 1, dur: 360, tint: col });
    switch (sk.kind) {
      case 'strike': {
        const n = sk.count ?? 1;
        times(n, 170, i => {
          const cx = h.x + fx * 20, cy = h.y - 10 + fy * 14;
          this.vfx.slash(cx, cy, aim, col, 1.5, i % 2 === 1); this.vfx.impact(cx + fx * 10, cy + fy * 6, col, true); slashArt(cx, cy, aim, 0.55, i % 2 === 1);
          if (sk.id === 't2_slam' || sk.id === 's2_cleave') { this.vfx.debris(cx, cy + 10, col, 10); this.vfx.dust(cx, cy + 10, 6); }
          for (const m of this.alive()) if (Math.hypot(m.x - cx, m.y - (cy + 10)) < 34 + m.m.size * 0.25) this.hitSk(m, sk, sk.id === 't2_slam' ? 22 : 6);
        }); break;
      }
      case 'spin': {
        const n = sk.count ?? 2, r = sk.radius ?? 48;
        times(n, 220, i => { this.ring(h.x, h.y, r, col, 300); circle(h.x, h.y, r / 70, 380); for (let k = 0; k < 2 && artOn; k++) V.art('px_fx_slash', h.x, h.y - 10, { rot: k * Math.PI + i, s0: r / 90, s1: r / 70, a0: 1, dur: 300, tint: col, spin: 200 }); for (let k = 0; k < 4; k++) this.vfx.slash(h.x, h.y - 10, k * Math.PI / 2 + i * 0.8, col, 1.25); this.vfx.burst(h.x, h.y - 10, col, 16, 160, 420); this.vfx.dust(h.x, h.y, 6, 40); for (const m of this.alive()) if (Math.hypot(m.x - h.x, m.y - h.y) < r + m.m.size * 0.25) this.hitSk(m, sk, 8); });
        break;
      }
      case 'dash': {
        // (director 3 Dec: "a melee hero's rush reaches as far as a shot") straight into the foe up to GAP_REACH, stopping
        //  just in front of it — never through it, never past a wall; with no foe in reach, the old short rush ahead
        let tx = h.x, ty = h.y;
        const far = near ? Math.hypot(near.x - h.x, near.y - h.y) : 0, len = near && far <= GAP_REACH ? Math.max(24, far - 18) : 110;
        const ux = near && far <= GAP_REACH ? (near.x - h.x) / Math.max(1, far) : fx, uy = near && far <= GAP_REACH ? (near.y - h.y) / Math.max(1, far) : fy;
        for (let d = 4; d <= len; d += 4) { const nx = h.x + ux * d, ny = h.y + uy * d; if (!this.s.canLand(nx, ny)) break; tx = nx; ty = ny; }
        const x0 = h.x, y0 = h.y, hitSet = new Set<Mon>();
        for (let k = 0; k < 6; k++) this.s.time.delayedCall(k * 30, () => { const gh = this.s.add.image(h.x, h.y, h.texture.key, h.frame.name).setOrigin(h.originX, h.originY).setTint(col).setAlpha(0.5).setDepth(h.depth - 1); this.s.tweens.add({ targets: gh, alpha: 0, duration: 260, onComplete: () => gh.destroy() }); });
        this.s.tweens.add({ targets: h, x: tx, y: ty, duration: 200 + Math.min(120, Math.hypot(tx - h.x, ty - h.y) * 0.5), ease: 'Quad.easeOut', onUpdate: () => {
          for (const m of this.alive()) if (!hitSet.has(m) && Math.hypot(m.x - h.x, m.y - h.y) < 22 + m.m.size * 0.25) { hitSet.add(m); this.hitSk(m, sk, 18); }
        } });
        this.vfx.dust(x0, y0, 10, 40); this.vfx.glow(x0, y0 - 10, col, 1.2, 300);
        this.s.time.delayedCall(200, () => { this.vfx.impact(h.x, h.y - 10, col, true); this.vfx.dust(h.x, h.y, 8, 30); blast(h.x, h.y - 8, 0.55); });
        slashArt(x0 + fx * 50, y0 - 10 + fy * 30, aim, 0.8);
        break;
      }
      case 'leap': {
        const r = sk.radius ?? 60, tgt = near && Math.hypot(near.x - h.x, near.y - h.y) <= GAP_REACH ? { x: near.x - fx * 16, y: near.y - fy * 10 } : { x: h.x + fx * 60, y: h.y + fy * 60 };
        { const ok = this.s.landing(tgt.x, tgt.y); tgt.x = ok ? ok.x : h.x; tgt.y = ok ? ok.y : h.y; }
        // the knight's finisher: a sword of light falls on the landing spot. Its point meets the ground at y 98 of the
        // 144-px picture, ~350 ms in — so it starts now, pinned at that point, and strikes as the hero lands (director:
        // it used to burst off to one side and late)
        if (u && !skin && u[0] === 'fx_ult_sword') { this.fxS(u[0], sk.id + '_ult', tgt.x, tgt.y + 2, tgt.y + 3, 1.3, 0)?.setOrigin(0.5, 98 / 144); if (this.skinDef()) this.s.time.delayedCall(340, () => skinBoom(this.s, this.skinDef()!, tgt.x, tgt.y, 1.5, gfx.low)); }
        else if (u && !skin && u[1] === 'land') this.s.time.delayedCall(u[2], () => this.fxS(u[0], sk.id + '_ult', tgt.x, tgt.y + 4, tgt.y + 2, 1.3, 1.4));   // (the titan's ring is centred: on the landing spot)
        this.s.tweens.add({ targets: h, x: tgt.x, y: tgt.y, duration: 320, ease: 'Sine.easeInOut' });
        this.s.tweens.add({ targets: h, scale: 1.25, duration: 160, yoyo: true });
        this.vfx.glow(h.x, h.y - 10, col, 1, 300);
        this.s.time.delayedCall(330, () => { circle(h.x, h.y, r / 55, 700); blast(h.x, h.y - 6, r / 60); this.vfx.pillar(h.x, h.y, col, 170, 650); this.vfx.wave(h.x, h.y, r * 1.2, col, 520); this.vfx.wave(h.x, h.y, r * 0.7, 0xffffff, 380); this.vfx.glow(h.x, h.y - 8, col, 2.4, 420); this.vfx.debris(h.x, h.y, col, 18); this.vfx.dust(h.x, h.y, 12, 50); this.vfx.burst(h.x, h.y - 8, col, 24, 200, 520);
          for (const m of this.alive()) if (Math.hypot(m.x - h.x, m.y - h.y) < r + m.m.size * 0.25) this.hitSk(m, sk, 16); });
        break;
      }
      case 'shot': case 'pierce': {
        const n = sk.count ?? 1, spr = sk.spread ?? (sk.kind === 'pierce' ? 0.12 : 0.18), pierce = sk.kind === 'pierce', len = (pierce ? 270 : 240) + (la?.extra ?? 0);
        const magic = sk.stat === 'matk';
        times(n, sk.id === 'a2_double' || sk.id === 'm3_volley' ? 110 : 0, i => {
          const a = sk.id === 'a2_double' || sk.id === 'm3_volley' ? aim + (i - (n - 1) / 2) * 0.05 : aim + (i - (n - 1) / 2) * spr;
          const sx = h.x, sy = h.y - 18, ex = sx + Math.cos(a) * len, ey = sy + Math.sin(a) * len;
          // who is on the line? (sorted by distance) — first one only unless piercing
          const on = this.alive().map(m => { const px = m.x - sx, py = m.y - m.m.size * 0.35 - sy, t = px * Math.cos(a) + py * Math.sin(a), dd = Math.abs(-px * Math.sin(a) + py * Math.cos(a)); return { m, t, dd }; })
            .filter(o => o.t > 0 && o.t < len && o.dd < 12 + o.m.m.size * 0.2).sort((p, q) => p.t - q.t);
          // 🎯 lock-on (director 27 Nov: "lock the target"): a single-target shot always flies into the nearest monster in reach
          const lk = !pierce && near && near.alive && Math.hypot(near.x - sx, near.y - near.m.size * 0.35 - sy) <= len + 20 ? near : null;
          const hits = pierce ? on : lk ? [{ m: lk, t: Math.hypot(lk.x - sx, lk.y - lk.m.size * 0.35 - sy), dd: 0 }] : on.slice(0, 1);
          const stopT = !pierce && hits[0] ? hits[0].t : len;
          const tx = lk ? lk.x : sx + Math.cos(a) * stopT, ty = lk ? lk.y - lk.m.size * 0.35 : sy + Math.sin(a) * stopT;
          const big = sk.proj === 'fire' || sk.id === 'm2_fire';
          if (i === 0) this.vfx.glow(sx, sy, col, magic ? 1 : 0.6, 220);
          const proj = skin ? undefined : el === 'fire' ? 'px_fx_fireball' : el === 'ice' ? 'px_fx_icespike' : undefined;
          if (magic && i === 0) circle(h.x, h.y, 0.5, 450);
          this.vfx.bolt(sx, sy, tx, ty, col, big ? 1.8 : pierce ? 1.3 : magic ? 1.1 : 1, pierce ? 700 : 560, () => {
            if (magic || big) blast(tx, ty, big ? 0.9 : 0.4);
            if (big) {
              this.vfx.impact(tx, ty, col, true); this.vfx.wave(tx, ty + 8, sk.radius ?? 40, col, 420); this.vfx.burst(tx, ty, 0xffb040, 26, 200, 600, 0.22, 120);
              for (const m of this.alive()) if (Math.hypot(m.x - tx, m.y - m.m.size * 0.35 - ty) < (sk.radius ?? 40)) this.hitSk(m, sk, 10);
            } else {
              this.vfx.impact(tx, ty, col, pierce);
              for (const o of hits) { this.hitSk(o.m, sk, pierce ? 4 : 6); if (pierce) this.vfx.impact(o.m.x, o.m.y - o.m.m.size * 0.35, col); }
            }
          }, !magic && sk.proj !== 'orb' && sk.proj !== 'dark' && !big, magic || big ? proj : undefined);
          if (pierce) { const ln = this.s.add.image(sx, sy, 'vfx_beam').setOrigin(0.5, 1).setRotation(a + Math.PI / 2).setTint(col).setBlendMode(Phaser.BlendModes.ADD).setDepth(99950).setScale(0.6, stopT / 128).setAlpha(0.8); this.s.tweens.add({ targets: ln, alpha: 0, scaleX: 0.1, duration: 380, onComplete: () => ln.destroy() }); }
        });
        break;
      }
      case 'rain': {
        const tg = this.nearest(260).slice(0, sk.count ?? 5);
        tg.forEach((m, i) => this.s.time.delayedCall(i * 90, () => {
          if (!m.alive) return;
          const tx = m.x, ty = m.y - m.m.size * 0.3;
          const fall = sk.fall ?? 'arrow';
          // finishers with a PixelLab effect (played by castSkill on these same targets): just the damage, nothing stacked
          if (skin) { this.s.time.delayedCall(440, () => { if (m.alive) this.hitSk(m, sk, 4); }); return; }   // (💎 no lines from the sky: the skin's own effect / boom only)
          if (designed) { this.s.time.delayedCall(440, () => { if (m.alive) this.hitSk(m, sk, 4); }); return; }   // its designed effect plays on this target
          if (['m4_meteor', 'a4_storm', 'm5_comet', 'a5_star'].includes(sk.id) && hasFx2('fx_ult_mage')) { this.s.time.delayedCall(sk.id === 'm4_meteor' || sk.id === 'm5_comet' ? 560 : 520, () => { if (m.alive) this.hitSk(m, sk, 4); }); return; }
          if (pf && (fall === 'meteor' || fall === 'bolt')) {
            const fxk = fall === 'meteor' ? 'meteor' : 'lightning-strike', u = SKILL_PFX[sk.id].find(q => q.fx === fxk);
            const t = playPfx(this.s, fxk, m.x, m.y + 2, { scale: u?.scale, flip: Math.random() < 0.5 });
            this.s.time.delayedCall(Math.max(0, t), () => { if (m.alive) { this.hitSk(m, sk, 4); this.vfx.impact(m.x, m.y - m.m.size * 0.3, col, true); } });
            return;
          }
          if (fall === 'bolt') {
            const g = this.s.add.graphics().setDepth(99951).setBlendMode(Phaser.BlendModes.ADD);
            for (const [w, a2] of [[5, 0.35], [2, 1]] as const) { g.lineStyle(w, w > 2 ? col : 0xffffff, a2).beginPath().moveTo(tx, ty - 160); let px = tx; for (let k = 1; k <= 8; k++) { px = tx + (Math.random() - 0.5) * 22; g.lineTo(px, ty - 160 + k * 20); } g.strokePath(); }
            this.s.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
            this.vfx.impact(tx, ty, col, true); this.vfx.glow(tx, ty - 40, col, 1.6, 260); artOn && V.art('px_fx_lightning', tx, ty + 10, { oy: 1, s0: 1.2, s1: 1.4, a0: 1, dur: 480 }); this.hitSk(m, sk, 4); return;
          }
          const meteor = fall === 'meteor';
          this.vfx.bolt(tx - 40, ty - 160, tx, ty, col, meteor ? 2.2 : fall === 'blade' ? 1.3 : 1, meteor ? 520 : 800, () => {
            if (meteor && artOn) V.art('px_fx_blast_fire', tx, ty, { s0: 0.4, s1: 1.1, dur: 460 });
            if (fall === 'blade') slashArt(tx, ty, Math.PI / 2, 0.45);
            if (meteor) { this.vfx.impact(tx, ty, col, true); this.vfx.wave(tx, ty + 8, 42, col, 460); this.vfx.debris(tx, ty + 6, col, 14); this.vfx.burst(tx, ty, 0xffa040, 22, 190, 560, 0.22, 140); }
            else { this.vfx.impact(tx, ty, col, fall === 'blade'); this.vfx.wave(tx, ty + 6, 16, col, 280); }
            this.hitSk(m, sk, 4);
          }, fall === 'arrow', meteor ? 'px_fx_fireball' : undefined);
        }));
        if (!tg.length) this.float(h.x, h.y - 40, 'ไม่มีเป้าหมาย', '#cfcfcf', 8);
        break;
      }
      case 'nova': {
        const r = sk.radius ?? 64, nt = sk.atTarget ? this.nearest(RANGED_REACH + 40)[0] : undefined, c = nt ? { x: nt.x, y: nt.y } : { x: h.x, y: h.y };   // (atTarget: the burst lands on the target)
        if (sk.pull && !this.pvpOnly) {   // (4th skills) monsters around are dragged into the middle first (never bosses / the room's own) — never in "hit people" mode
          for (const m of this.alive()) if (!m.boss && !m.wb && !m.wbg && (m.local || !this.mirror) && Math.hypot(m.x - c.x, m.y - c.y) < sk.pull) {
            const a2 = Math.atan2(m.y - c.y, m.x - c.x), to = { x: c.x + Math.cos(a2) * 18, y: c.y + Math.sin(a2) * 12 };
            if (this.s.isBlocked(to.x, to.y)) continue;
            this.s.tweens.add({ targets: m, x: to.x, y: to.y, duration: 220, ease: 'Quad.easeIn', onComplete: () => { m.hx = m.x; m.hy = m.y; } });
          }
          this.vfx.wave(c.x, c.y, sk.pull, col, 260);
        }
        const go = () => {
        circle(c.x, c.y, r / 45, 650); blast(c.x, c.y - 8, r / 55);
        this.vfx.wave(c.x, c.y, r * 1.15, col, 520); this.vfx.wave(c.x, c.y, r * 0.75, 0xffffff, 380); this.vfx.glow(c.x, c.y - 10, col, r / 22, 460); this.vfx.burst(c.x, c.y - 10, col, 34, r * 3.2, 600, 0.2);
        if (sk.id === 't3_quake') { this.vfx.debris(h.x, h.y, col, 20); this.vfx.dust(h.x, h.y, 14, 60); }
        if (sk.id === 'a3_trap') this.vfx.burst(h.x, h.y, 0x6ad86a, 20, 120, 700, 0.16, -60);
        let total = 0;
        for (const m of this.alive()) if (Math.hypot(m.x - c.x, m.y - c.y) < r + m.m.size * 0.25) total += this.hitSk(m, sk, nt ? 8 : 26);
        if (sk.id === 'm4_dread' && total > 0) { const d = derive(s), heal = Math.min(Math.round(total * 0.1), d.maxHp - s.hp); s.hp += heal; if (heal > 0) this.float(h.x, h.y - 40, `+${gN(heal)}`, '#7aff8a', 10); }
        };
        if (sk.pull) this.s.time.delayedCall(240, go); else go();
        break;
      }
      case 'stealth': {   // 🗡 vanish (its own PixelLab effect plays above, fx_sk_<id>)
        if (!designed) fx2(this.s, 'fx_mon_death', h.x, h.y - 6, h.y + 1, 1.2);
        this.hide(sk.stealth?.dur ?? 3000, sk.stealth?.amb ?? 0.5, sk.stealth?.next ?? 0); this.float(h.x, h.y - 44, 'หายตัว', '#c8a8ff', 11);
        break;
      }
      case 'buff': case 'heal': case 'shield': {
        if (!designed) fx2(this.s, sk.kind === 'heal' ? 'fx_heal' : sk.kind === 'shield' ? 'fx_shield_up' : 'fx_buff', h.x, h.y + 4, h.y + 1, 1);
        const r = selfEffect(s, sk);
        if (!pf) this.vfx.aura(h, col, sk.kind === 'buff' ? 1600 : 1100, sk.kind === 'heal');
        circle(h.x, h.y, 0.75, 900); if (artOn) V.art('px_fx_pillar', h.x, h.y + 4, { oy: 1, s0: 0.6, s1: 1.1, sy: 1.4, a0: 1, dur: 800, tint: sk.kind === 'shield' ? undefined : col });
        if (!pf) { this.vfx.pillar(h.x, h.y, col, sk.kind === 'buff' ? 150 : 110, 600); this.vfx.wave(h.x, h.y, 36, col, 500); }
        this.vfx.glow(h.x, h.y - 16, col, 1.4, 400);
        if (r.heal !== undefined) this.float(h.x, h.y - 40, `+${gN(r.heal)}`, '#7aff8a', 12);
        if (r.shield) {
          this.shieldHp = r.shield; this.shieldUntil = this.s.time.now + 12000;
          this.shieldEnd?.(); this.shieldEnd = this.vfx.bubble(h, col, 12000);
          this.float(h.x, h.y - 40, `🛡 ${gN(r.shield)}`, '#ffe080', 11);
        }
        break;
      }
    }
    this.skillPfx(sk, aim, fx, fy);
  }

  /** pixelfx layer for a skill: on the hero, in front, on the targets (same picks as the skill), or where a dash / leap lands */
  skillPfx(sk: SkillDef, aim: number, fx: number, fy: number) {
    const uses = SKILL_PFX[sk.id]; if (!uses || hasFx2('fx_sk_' + sk.id) || this.skinDef()) return;   // a designed PixelLab effect replaces the pixelfx layer
    if (['s4_judgment', 't4_titan', 'a4_storm', 'm4_meteor', 's5_heaven', 't5_wrath', 'a5_star', 'm5_comet'].includes(sk.id) && hasFx2('fx_ult_sword')) return;   // PixelLab finisher instead
    const h = this.s.hero, left = fx < -0.2;
    const targets = (): { x: number; y: number }[] => {
      if (sk.kind === 'rain') return this.nearest(230).slice(0, sk.count ?? 5);
      if (sk.kind === 'pierce') return this.alive().filter(m => { const px = m.x - h.x, py = m.y - h.y, t = px * fx + py * fy, d = Math.abs(-px * fy + py * fx); return t > 0 && t < 230 && d < 24; });
      return this.nearest(sk.kind === 'shot' ? 200 : 120).slice(0, Math.max(1, sk.count ?? 1));
    };
    for (const u of uses) {
      if (u.at === 'target' && sk.kind === 'rain' && (sk.fall === 'meteor' || sk.fall === 'bolt')) continue;   // played by the rain itself
      const depth = u.behind ? h.y - 1 : undefined, o = { scale: (u.scale ?? 1) * 0.9, flip: left, depth };
      if (u.at === 'hero') playPfx(this.s, u.fx, h.x, h.y, { ...o, delay: u.delay });
      else if (u.at === 'front') playPfx(this.s, u.fx, h.x + fx * 26, h.y + fy * 14 + 4, { ...o, delay: u.delay });
      else if (u.at === 'land') this.s.time.delayedCall(u.delay ?? 0, () => playPfx(this.s, u.fx, h.x, h.y, o));
      else targets().forEach((m, i) => playPfx(this.s, u.fx, m.x, m.y, { ...o, delay: (u.delay ?? 0) + i * 90 }));
    }
  }

  /** hero swing: hit monsters in front (melee) or the nearest in sight (ranged forms) */
  /** the foe AUTO wants hit by the next swing (used once) */
  prefer: Mon | null = null;
  /** 🩸 Free PK "hit people" mode with a hero to hit: swings and skills strike that hero only, never a monster */
  pvpOnly = false;
  heroAttack(formKey: string, mult = 1) {   // (mult: the swing's share when swings are paced by attack speed — TopDownScene.attack)
    const h = this.s.hero, d = derive(S()), ranged = isRangedHero(S(), formKey);
    const fx = Math.sin(this.s.dir * Math.PI / 4), fy = Math.cos(this.s.dir * Math.PI / 4);
    const targets = this.mons.filter(m => m.alive).filter(m => {
      const dx = m.x - h.x, dy = m.y - h.y, dist = Math.hypot(dx, dy);
      if (ranged) return dist < RANGED_REACH + 30;   // (players 26 Nov: a bow / staff must shoot from far — was 150)
      const reach = 30 + m.m.size * 0.25;
      return dist < reach && (dx * fx + dy * fy) > -6;
    }).filter(() => !this.pvpOnly).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    // (1 Dec — Prx / BaNaNa: "boss / elite first, yet it shoots the crab next to me") AUTO's chosen foe is hit first when in
    //  reach; a bow / staff used to shoot only the nearest monster, whatever AUTO had picked
    const pf = this.prefer; this.prefer = null;
    if (pf && targets.includes(pf)) { targets.splice(targets.indexOf(pf), 1); targets.unshift(pf); }
    const hits = ranged ? targets.slice(0, 1) : targets.slice(0, 3);
    const magic = MAGIC.has(formKey);
    // damage and the slash effect land on the frame where the weapon / bow / staff strikes
    mult *= d.hitMul;   // (attack speed past the cap: normal hits hit harder)
    this.s.time.delayedCall(hitMs(formKey, formKey === 'hg' ? (hasAnim('hg', 'hunt') ? 'hunt' : 'chop') : 'attack', ranged ? 260 : 120), () => {
      const sd = this.skinDef(), pl = hasFx2('fx_hit_sword'), wfx = sd ? sd.fire[0] : strikeColor(S());   // 💎 the weapon effect colour (diamond shop) — every class line (director)
      if (!sd && !ranged && (!pl || formKey === 'hg' || wfx !== null)) this.slash(h.x + fx * 10, h.y - 14 + fy * 6, this.s.dir, formKey);
      if (!hits.length && ranged) { const t = (this.s as unknown as { arenaTgt?: { x: number; y: number; at: number } }).arenaTgt;
        if (t && this.s.time.now - t.at < 1500) { const fake = { x: t.x, y: t.y + 18, alive: true, m: { size: 44 } } as unknown as Mon; if (magic) this.magicBolt(h.x, h.y - 20, fake, wfx ?? (formKey === 'hr9' ? 0xff3a5a : formKey === 'hr8' ? 0xc08aff : 0x6ad8ff)); else this.arrow(h.x, h.y - 18, fake, false, wfx ?? undefined); } }   // (🩸 shooting a hero: the arrow / bolt flies to them — players 1 Dec "can't see it")
      for (const m of hits) {
        if (!m.alive) continue;
        if (ranged) { if (magic) this.magicBolt(h.x, h.y - 20, m, wfx ?? (formKey === 'hr9' ? 0xff3a5a : formKey === 'hr8' ? 0xc08aff : 0x6ad8ff), pl); else this.arrow(h.x, h.y - 18, m, pl, wfx ?? undefined); }
        // (🐞 player report 11 Dec: a mage in the Deepwild's villager clothes ('hg') hit with its small ATK — the stronger of the two now)
        const r = calcDamage(magic ? d.matk : formKey === 'hg' ? Math.max(d.atk, d.matk) : d.atk, mdef(m, d), mult * bossK(m, d), d.crit, Math.random, 0, d.critMul);
        this.s.time.delayedCall(ranged ? 170 : 0, () => { if (m.alive) { this.hitFx(m, formKey, r.crit, magic, ranged, wfx); this.leech(r.dmg, d.leech, d.maxHp); this.passTags(m, d, r.crit); } this.hurtMon(m, r.dmg, r.crit, magic, pl); });
      }
      // 🏹 ยิงเบิ้ล (archer passive, director 27 Nov): a chance of a second arrow at the same target — normal shots only, not on the battlefield
      const dbl = passiveBonus(S()).dbl, m2 = hits[0];
      if (ranged && !magic && dbl > 0 && m2 && !isPvp(this.stage?.n ?? 0) && Math.random() < dbl / 100) this.s.time.delayedCall(120, () => {
        if (!m2.alive || this.s.dead) return;
        const h2 = this.s.hero; this.arrow(h2.x, h2.y - 18, m2, pl, wfx ?? undefined); this.tag('dbl', 1500, h2.x, h2.y - 50, '🏹 ยิงเบิ้ล!', '#bfffa0', 10);
        const r = calcDamage(d.atk, mdef(m2, d), mult * bossK(m2, d), d.crit, Math.random, 0, d.critMul);
        this.s.time.delayedCall(170, () => { if (m2.alive) { this.hitFx(m2, formKey, r.crit, false, true, wfx); this.leech(r.dmg, d.leech, d.maxHp); } this.hurtMon(m2, r.dmg, r.crit, false, pl); });
      });
      // 🌟 form passives that fire on a normal hit (never on the battlefield)
      const fb = formBonus(S()), pvp = isPvp(this.stage?.n ?? 0), m3 = hits[0];
      if (!pvp && m3 && ranged && !magic && fb.chain > 0 && Math.random() < fb.chain / 100) this.s.time.delayedCall(200, () => {   // ⚡ ธนูลูกโซ่
        // (director 4 Dec, players: "bounce to many") the arrow jumps on up to 3 monsters in a row, each weaker: 50% / 35% / 25%
        const seen = new Set([m3]); let from = m3;
        const hop = (i: number) => {
          if (this.s.dead || i >= CHAIN_K.length) return;
          const t = this.alive().filter(q => !seen.has(q) && Math.hypot(q.x - from.x, q.y - from.y) < 120).sort((p, q) => Math.hypot(p.x - from.x, p.y - from.y) - Math.hypot(q.x - from.x, q.y - from.y))[0]; if (!t) return;
          seen.add(t); this.arrow(from.x, from.y - 12, t, pl, 0x7ad8ff); from = t;
          const r = calcDamage(d.atk, mdef(t, d), mult * CHAIN_K[i] * bossK(t, d), d.crit, Math.random, 0, d.critMul);
          this.s.time.delayedCall(150, () => { if (t.alive) { this.float(t.x, t.y - t.m.size - 10, '⚡ ลูกโซ่!', '#9ae8ff', 10); this.hurtMon(t, r.dmg, r.crit, false); } hop(i + 1); });
        };
        hop(0);
      });
      if (!pvp && m3 && fb.judge > 0 && Math.random() < fb.judge / 100) this.s.time.delayedCall(60, () => {   // 🔨 ค้อนพิพากษา
        if (this.s.dead) return;
        const h3 = this.s.hero; this.ring(h3.x, h3.y - 4, 74, 0xfff0a0, 420); this.sparks(h3.x, h3.y - 14, 0xfff6c0, 14);
        this.float(h3.x, h3.y - 56, '🔨 พิพากษา!', '#fff0a0', 10);
        for (const q of this.alive()) if (Math.hypot(q.x - h3.x, q.y - h3.y) < 78) { const r = calcDamage(d.atk, mdef(q, d), mult * 1.5 * bossK(q, d), d.crit, Math.random, 0, d.critMul); this.hurtMon(q, r.dmg, r.crit, false, true); }
      });
    });
  }

  /** 🩸 life steal (gear "ดูดเลือด %", director 15 Nov: normal attacks only — skills never): heals that share of the damage
   *  dealt, at most 5% of max HP a second (a hit on a crowd cannot make the hero unkillable); off in the village raid
   *  (no healing there). It never worked before: the stat was shown but nothing used it. */
  /** a boss's red circle about to go off (AUTO walks out of it) */
  danger: { x: number; y: number; rx: number; ry: number; until: number } | null = null;
  leechT = 0; leechPool = 0; mleechT = -1e9; mleechPool = 0; mlK = 0; mlMax = 0;
  /** 🔮 mage (player request 13 Dec): damage dealt × mana steal → MP, at most 5% of max MP a second */
  mleech(dmg: number) {
    const s = S(); if (s.cls !== 'mage' || raidFlag.on || this.s.dead || dmg <= 0) return;
    const now = this.s.time.now; if (now - this.mleechT > 1000) { const d = derive(s); this.mleechT = now; this.mleechPool = d.maxMp * 0.05; this.mlK = d.mleech; this.mlMax = d.maxMp; }   // (derived once a second: a skill hits many)
    if (this.mlK <= 0) return;
    const add = Math.min(Math.round(dmg * this.mlK), Math.floor(this.mleechPool), this.mlMax - s.mp); if (add <= 0) return;
    this.mleechPool -= add; s.mp += add;
  }
  leech(dmg: number, pct: number, maxHp: number) {
    if (pct <= 0 || raidFlag.on || this.s.dead) return;
    const s = S(), now = this.s.time.now;
    if (now - this.leechT > 1000) { this.leechT = now; this.leechPool = maxHp * 0.05; }
    const heal = Math.min(Math.round(dmg * pct), Math.floor(this.leechPool), maxHp - s.hp); if (heal <= 0) return;
    this.leechPool -= heal; s.hp += heal;
    this.float(this.s.hero.x + 8, this.s.hero.y - 34, `+${gN(heal)}`, '#7aff8a', 8);
  }
  /** PixelLab hit effect on the monster, by the hero's class line (tools/gen_vfx2.py) */
  hitFx(m: Mon, form: string, crit: boolean, magic: boolean, ranged: boolean, wfx: number | null = null) {
    const n = +form.replace(/\D/g, '') || 0;
    const key = crit ? 'fx_hit_crit' : magic ? 'fx_hit_magic' : ranged ? 'fx_hit_arrow' : n >= 10 ? 'fx_hit_holy' : n >= 1 ? 'fx_hit_sword' : 'fx_hit_punch';
    const sp = this.fxS(key, 'hit', m.x + (Math.random() - 0.5) * 6, m.y - m.m.size * 0.4, 99952, crit ? 0.75 : 0.9, crit ? 0.7 : 0.4, this.skinDef() ? m.x < this.s.hero.x : Math.random() < 0.5, this.skinDef() ? { origin: [0.5, 0.5] } : {});
    if (this.skinDef()) return;   // (💎 a skin's hits: its own effect only)
    if (wfx !== null) { sp?.setTint(wfx); this.sparks(m.x, m.y - m.m.size * 0.4, wfx, crit ? 10 : 6); }   // (💎 the hit flash in the weapon effect colour too)
  }

  tex(key: string, draw: (k: CanvasRenderingContext2D) => void, w = 32, h = 32) {
    if (this.s.textures.exists(key)) return;
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); this.s.textures.addCanvas(key, c);
  }
  glowTex() { this.tex('fx_dot', k => { const g = k.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, 32, 32); }); }

  /** sword swing: big glowing crescent + sparks off the blade */
  slashN = 0;
  slash(x: number, y: number, dir: number, form: string) {
    const col = strikeColor(S()) ?? (form === 'hr3' ? 0x9ae8ff : form === 'hr12' || form === 'hr11' ? 0xffa040 : form === 'hr2' ? 0xc8e0ff : 0xfff2c8);
    const fx = Math.sin(dir * Math.PI / 4), fy = Math.cos(dir * Math.PI / 4);
    if (form === 'hg') { this.vfx.thrust(x + fx * 4, y + fy * 3, Math.atan2(fy, fx), col, 0.9); return; }   // hunting spear: a stab, not a sweep
    this.vfx.slash(x + fx * 6, y + fy * 4, Math.atan2(fy, fx), col, form === 'hero' ? 0.85 : 1.05, (this.slashN++ & 1) === 1);
  }

  sparks(x: number, y: number, col: number, n: number) { this.vfx.burst(x, y, col, n, 90 + n * 6, 360, 0.13); }

  arrow(x: number, y: number, m: Mon, quiet = false, col?: number) {
    const tx = m.x, ty = m.y - m.m.size * 0.35;
    this.vfx.bolt(x, y, tx, ty, col ?? 0xffe8a0, col ? 1.15 : 1, 900, () => { if (!quiet || col) this.vfx.impact(tx, ty, col ?? 0xffe0a0); }, true);
  }

  magicBolt(x: number, y: number, m: Mon, col: number, quiet = false) {
    const tx = m.x, ty = m.y - m.m.size * 0.35;
    this.vfx.glow(x, y, col, 0.6, 200);
    this.vfx.bolt(x, y, tx, ty, col, 1.1, 650, () => { if (!quiet) this.vfx.impact(tx, ty, col, true); });
  }

  /** director: ranged heroes (mages, archers) must not win before monsters even reach them. A monster shot from afar
   *  leaps at the hero (every 2.5 s), and the ones standing near it come along as a pack (the 5 nearest — director 15 Nov; was 2 on 14 Nov:
   *  hit one and 2-3 rush you; walking by, only one comes over slowly). */
  answer(m: Mon, far: boolean) {
    const now = this.s.time.now, h = this.s.hero;
    if (!m.packed) {
      m.packed = true;
      this.mons.filter(o => o !== m && o.alive && !o.animal && !o.boss && !o.bounty && now - o.hitT > 1600 && Math.hypot(o.x - m.x, o.y - m.y) < PACK_R)
        .sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y)).slice(0, packN(this.stage?.level ?? 99))
        .forEach((o, i) => this.s.time.delayedCall(120 + i * 140, () => { if (o.alive) { o.hitT = this.s.time.now; o.packed = true; } }));
    }
    if (!far || !m.elite || now - (m.leapT ?? 0) < 2500 || this.dungeon) return;   // (director 27 Nov: only a golden monster leaps at the hero — the rest walk in)
    m.leapT = now; m.leapUntil = now + 380;
    const ax = h.x - m.x, ay = h.y - m.y, ad = Math.max(1, Math.hypot(ax, ay)), go = Math.min(ad - 28, 150);
    if (go <= 10) return;
    let gx = m.x, gy = m.y;
    if (CH[m.m.key] && hasAnim(m.m.key, 'walk')) playAnim(m.sp, m.m.key, 'walk', dirOf(ax, ay));
    const tw = this.s.tweens.add({ targets: m, x: m.x + ax / ad * go, y: m.y + ay / ad * go, duration: 340, ease: 'Quad.easeOut',
      onUpdate: () => { if (this.s.isBlocked(m.x, m.y)) { m.x = gx; m.y = gy; tw.complete(); return; } gx = m.x; gy = m.y; },
      onComplete: () => { if (m.alive) this.vfx.dust(m.x, m.y, 4, 10); } });
    this.s.tweens.add({ targets: m.sp, scaleY: { from: m.sp.scaleY * 0.85, to: m.sp.scaleY }, duration: 340, ease: 'Back.easeOut' });   // a crouch, then the jump
  }
  /** 🌑 the divine power at work on this map: damage dealt (k) and taken (tk) — null off the divine maps / sky dungeon (read once a second) */
  private dvAt = -1e9; private dvC: { k: number; tk: number; dp: number; req: number } | null = null;
  divNow() {
    const n = this.stage?.n ?? 0, now = this.s.time.now;
    if (!isDivine(n) && !isSky(n)) return null;
    if (now - this.dvAt > 1000 || !this.dvC) { this.dvAt = now; const dp = divinePower(S()), req = isSky(n) ? skyReq(SKY_CUR.t) : divMapOf(n)!.req; this.dvC = { k: divK(dp, req, isSky(n) ? OLD_DIV : DIV_DIV), tk: takeK(dp, req), dp, req }; }
    return this.dvC;
  }
  hurtMon(m: Mon, dmg: number, crit: boolean, magic = false, fxDone = false, kind: '' | 'dot' | 'boom' = '') {
    if (this.pvpOnly) return;   // (🩸 director 2 Dec: in "hit people" mode nothing ever touches a monster — no damage, no thorns, no area skill)
    if (!m.alive) return;
    if (kind !== 'dot') this.mleech(dmg);   // (🔮 mage: mana steal on every hit, skills too)
    if (kind === 'dot') { this.dotHit(m, dmg); return; }   // (🗡 a bleed tick: its own small number, never breaks stealth)
    const asn = S().cls === 'assassin' && !m.animal;
    if (asn && kind === '' && this.behind(m)) {   // 🗡 แทงข้างหลัง: a blow from behind the monster hits harder
      dmg = Math.round(dmg * ASN_BACK);
      if (this.s.time.now > this.backFxT) { this.backFxT = this.s.time.now + 350; fx2(this.s, 'fx_asn_back', m.x, m.y - m.m.size * 0.45, 99989, 0.9); }
      this.tag('back', 1800, m.x, m.y - m.m.size - 30, 'แทงข้างหลัง!', '#c890ff', 10);
    }
    if (asn && kind === '' && (m.mkT ?? 0) > this.s.time.now && (m.mkN = (m.mkN ?? 0) + 1) >= ASN_MARK_HITS) this.s.time.delayedCall(90, () => this.markBoom(m));
    if (this.hideUntil) {   // 🗡 the first blow out of stealth: an ambush (a sure crit, harder) — then the hero shows again
      const amb = this.ambush; this.unhide();
      if (amb > 0) { const d0 = derive(S()); if (!crit) dmg *= d0.critMul; dmg = Math.round(dmg * (1 + amb)); crit = true; this.ambT = this.ambNext > 0 ? this.s.time.now + this.ambNext : 0;   /* (🗡 bug 15 Dec: the window was given by every vanish level — the desc and the director's choice say n5_vanish only) */ fx2(this.s, 'fx_shadow_ambush', m.x, m.y - m.m.size * 0.45, 99990, 1.2); this.float(m.x, m.y - m.m.size - 22, 'ซุ่มโจมตี!', '#d0a0ff', 11); }
    }
    else if (this.ambT > this.s.time.now) { if (!crit) dmg *= derive(S()).critMul; dmg = Math.round(dmg * (1 + ASN_AMB_NEXT)); crit = true; }   // (🗡 the 1.5 s after the ambush: sure crits, +40% — director 11 Dec)
    const dv = this.divNow(); if (dv) dmg = Math.max(1, Math.round(dmg * dv.k));   // (🌑 the one choke point: every hit, skill and auto alike)
    if (isTeamDng(this.stage?.n ?? 0)) dmg = Math.max(1, Math.round(dmg * tdDmgK(tdHeroes(), tdBuffLeft())));   // (⚔ the team dungeon: the fuller the party here, the harder — the room allows the same)
    const net = this.live;
    const viaRoom = !!net && !m.local;
    if (viaRoom) { net!.dmg(m.sid, dmg); m.tgt = undefined; } else m.hp -= dmg;   // online the room takes the HP off and says when it dies
    m.hitT = this.s.time.now; this.fightT = m.hitT;
    if (this.s.time.now > this.hitSfxT) { this.hitSfxT = this.s.time.now + 70; sfx.hitBy(atkLine(S().cls, this.s.hero.texture.key.startsWith('c_hg') ? 'hg' : ''), crit); }   // (the hit sound by class line)
    const st = dv ? (crit ? DMG.divineCrit : DMG.divine) : magic ? (crit ? DMG.magicCrit : DMG.magic) : (crit ? DMG.physCrit : DMG.phys);
    this.dmgText(m.x + (Math.random() - 0.5) * 10, m.y - m.m.size * 0.75, dmg, st, crit, magic);
    if (fxDone) { /* the PixelLab hit effect is the only one (no stacked effects) */ }
    else if (!magic) this.vfx.impact(m.x, m.y - m.m.size * 0.4, crit ? 0xffd040 : 0xfff4dc, crit);
    else if (crit) this.vfx.star(m.x, m.y - m.m.size * 0.4, 0xff9cff, 1.4);
    if (m.wbg) { m.sp.setTint(0xffb0a0); this.s.time.delayedCall(50, () => m.sp.clearTint()); }   // (🌋 a light flush: a white flash many times a second turned the huge boss into a white shape — a player's screenshot)
    else { m.sp.setTintFill(0xffffff); this.s.time.delayedCall(60, () => m.sp.clearTint()); }
    const h = this.s.hero, a = Math.atan2(m.y - h.y, m.x - h.x), far = Math.hypot(m.x - h.x, m.y - h.y) > 90, kb = m.boss ? 1 : far ? 0 : 6;   // shots from afar no longer push it back
    { const nx = m.x + Math.cos(a) * kb, ny = m.y + Math.sin(a) * kb;   // (1 Dec — ผัดไข่เค็ม: the push had no wall check — hit game was shoved off the map's edge, out of the hero's reach)
      if (kb && !this.s.isBlocked(nx, ny) && (!m.animal || !this.s.heroBlocked(nx, ny))) { m.x = nx; m.y = ny; } }
    if (!viaRoom && m.hp <= 0) { this.kill(m); return; }
    if (this.mirror && !m.local) return;   // (the host's game decides how it reacts)
    if (!m.animal && !m.boss) this.answer(m, far);
    if (m.animal) {   // game never fights: it bolts a short way, and now and then kicks the hunter back (short stun)
      m.fleeT = this.s.time.now + 1100;
      const base = MONSTERS[m.m.kind];
      if (Math.random() < (base.stun ?? 0.25) && Math.hypot(m.x - h.x, m.y - h.y) < 48 && this.s.time.now - m.last > 2500) {
        m.last = this.s.time.now; m.dir = dirOf(h.x - m.x, h.y - m.y); m.atkT = this.s.time.now;
        if (hasAnim(m.m.key, 'attack')) playAnim(m.sp, m.m.key, 'attack', m.dir, false);
        this.s.time.delayedCall(160, () => { if (m.alive && !this.s.dead) this.s.stunHero(700, m.x, m.y); });
      }
    }
  }

  kill(m: Mon, share = 1) {
    m.alive = false; m.bar.clear(); m.goneT = this.s.time.now + 1800;
    { const ks = formBonus(S()).killShield; if (ks > 0 && !this.s.dead && !raidFlag.on) {   // 🌟 โล่โลหิต: a kill gives a shield for 5 s (the bigger shield stays)
      const now = this.s.time.now, amt = Math.round(derive(S()).maxHp * ks / 100), had = this.shieldHp > 0 && now <= this.shieldUntil;
      if (!had || this.shieldHp < amt) { this.shieldHp = amt; this.shieldUntil = Math.max(now + 5000, had ? this.shieldUntil : 0); if (!had) this.float(this.s.hero.x, this.s.hero.y - 52, `🩸 โล่โลหิต ${gN(amt)}`, '#ff8a8a', 10); }
    } }
    { const sh = m.sp.getData('sh') as Phaser.GameObjects.Image | undefined; if (sh) this.s.tweens.add({ targets: sh, alpha: 0, duration: 400 }); }
    const ph = m.sp.getData('ph') as Phaser.GameObjects.Ellipse | undefined;
    if (ph) { this.s.tweens.add({ targets: ph, alpha: 0, scale: 1.4, duration: 300, onComplete: () => ph.destroy() }); m.sp.setVisible(false); }
    else if (m.boss && hasAnim(m.m.key, 'die')) {
      playAnim(m.sp, m.m.key, 'die', m.dir, false);
      m.sp.once('animationcomplete', () => this.s.tweens.add({ targets: m.sp, alpha: 0, delay: 600, duration: 900, onComplete: () => m.sp.setVisible(false) }));
    } else { this.s.burst(m.sp, m.boss ? 0xffd27a : 0xbfe8ff); m.sp.setVisible(false); if (!m.animal) fx2(this.s, 'fx_mon_death', m.x, m.y - 6, m.y + 1, 0.8); }
    if (m.boss || m.bounty) { fx2(this.s, 'fx_boss_death', m.x, m.y, m.y + 2, 1.5); this.s.cameras.main.flash(180, 255, 230, 200); }
    // rewards are decided by a pure system function (moves to the server when the game goes online)
    const s = S();
    (m.sp.getData('aura') as Phaser.GameObjects.Image | undefined)?.destroy();
    (m.sp.getData('aura2') as Phaser.GameObjects.Sprite | undefined)?.destroy();
    { const rg = m.sp.getData('ring') as Phaser.GameObjects.Sprite | undefined; if (rg) this.s.tweens.add({ targets: rg, alpha: 0, duration: 500, onComplete: () => rg.destroy() }); }
    if (!this.dungeon && !m.bounty && !m.wb && (!this.mirror || m.local)) this.respawn(m);   // (own monsters come back; the room's boss does not)
    this.shadowStep(m);   // (🗡 the assassin flits to the next foe — farms fast)
    if (share <= 0) return;   // (shared map: too little of the damage was mine — no reward)
    const at = { x: m.x, y: m.y, boss: m.boss, big: !!(m.wb || m.bounty) };
    if (this.live && !m.local) { this.deadAt.set(m.sid, at); return; }   // shared map: the server pays each player (net:pay → onPay)
    const args = { sid: m.sid, kind: m.m.kind, key: m.m.key, name: m.m.name, size: m.m.size, boss: m.boss, share, n: this.stage?.n ?? 0, c: castQ.n }; castQ.n = 0;   // (n: the server may have forgotten which map this is)
    if (isOnline()) {   // the server rolls the loot
      // (player report 19 Nov: kills unpaid) an answer lost to a slow / dropped connection is asked once more — the server
      // pays each monster number only once, so a repeat can never pay twice
      const lost = (r: unknown) => refused(r) && ['timeout', 'offline'].includes((r as { refused: string }).refused);
      // (player report 14 Dec, ผัดไข่เค็ม: "in dungeons the server often does not answer" — fast mage packs lost both tries)
      //  asked again up to 3 times, waiting longer each time; the "not taken" note only after the last try
      const WAIT = [2500, 6000, 12000];
      //  (the dungeon's wave counts the kill at once — the pay comes in the background, its loot straight into the bag)
      let counted = false;
      const send = (i: number) => actServer('kill', args).then(r => {
        if (!lost(r) || i >= WAIT.length) { this.reward(counted ? { ...at, away: true, noCount: true } : at, r); return; }
        if (!counted && this.dungeon) { counted = true; this.reward(at, { refused: 'quiet' } as ReturnType<typeof act<'kill'>>); }
        this.s.time.delayedCall(WAIT[i], () => { if (this.s.sys.isActive()) send(i + 1); else if (!counted) this.reward(at, r); });
      });
      send(0);
      return;
    }
    this.reward(at, act('kill', args));
  }
  /** the roaming boss on this map now (the guide arrow points there) */
  wbAt: { x: number; y: number; name: string; sid: number } | null = null;
  /** where monsters died recently (the server's payment comes a moment later) */
  deadAt = new Map<number, { x: number; y: number; boss: boolean; big?: boolean }>();
  /** the server paid this player for monster sid (shared map) */
  onPay(sid: number, r: ReturnType<typeof act<'kill'>>) { const at = this.deadAt.get(sid) ?? { x: this.s.hero.x, y: this.s.hero.y, boss: false, away: true }; this.deadAt.delete(sid); this.reward(at, r); }
  /** show a kill's reward: EXP / gold numbers, loot on the ground, level up, bounty / golden news */
  reward(at: { x: number; y: number; boss: boolean; big?: boolean; away?: boolean; noCount?: boolean }, r: ReturnType<typeof act<'kill'>>) {
    // (director 4 Dec: "why do items drop in the village?") the server's answer came after the hero left that map (home /
    // another map): the loot goes straight into the bag instead of landing here at the old spot, where nobody can pick it up
    const old = (this.s as unknown as { combat?: unknown }).combat !== this;
    if ((at.away || old) && !refused(r) && r.drops?.length) { const dr = r.drops; r = { ...r, drops: [] }; for (const d of dr) this.pickAway(d); }
    { const ss = (r as { ssl?: { id: string; set?: string } }).ssl; if (ss) bus.emit('loot:popup', { id: ss.id, rar: 6, qty: 1, set: ss.set }); }   // (🌈 SSL: the big popup — the piece is in the mailbox)
    if (old) return;   // (an old map's fight: nothing more to show on this map)
    const m = at, s = S();
    if (this.dungeon && !at.noCount) { const d = this.dungeon; if (--d.left <= 0) { if (d.sky ? d.wave > SKY_WAVES : d.tower ? d.wave > towerWaves(d.tower).length : d.wave > DUNGEON_WAVES.length) this.s.time.delayedCall(50, d.onClear); else if (d.onWaveDone) d.onWaveDone(); else this.s.time.delayedCall(1500, () => this.s.sys.isActive() && this.nextWave()); } }
    if (refused(r)) { if (r.refused !== 'paid' && r.refused !== 'quiet') this.float(m.x, m.y - 20, `⛔ เซิร์ฟไม่รับ (${r.refused})`, '#ff8a6a', 8); return; }   // ('paid': a resend of a kill already paid — nothing to show)   // (the reason: a player's screenshot tells us which check)
    const bty = (r as { bounty?: { gold: number; name: string; dragon?: boolean } }).bounty;
    if (bty?.dragon) { bus.emit(EV.TOAST, '🐉✦ ลิมิเต็ด! ได้ "มังกรเพลิงนิรันดร์" — สัตว์ขี่ในตำนาน! (เมนู → 🐎 สัตว์ขี่)', '#ff9a3a'); { const pil = fx2(this.s, 'fx_drop_sl', m.x, m.y, m.y + 2, 1.2); this.s.time.delayedCall(3000, () => pil?.destroy()); } this.s.cameras.main.flash(300, 255, 140, 40); }   // (player report 16 Nov: the pillar loops — it stayed on the ground for good, looking like loot nobody could pick up)
    { const md = (r as { mount?: { mount: string; tier: string; stars?: number } }).mount;   // 🐎 a mount from a golden monster / the roaming boss
      if (md) { const nm = MOUNTS[md.mount as keyof typeof MOUNTS]?.name ?? md.mount;
        bus.emit(EV.TOAST, md.stars ? `🐎 ได้ ${nm} อีกตัว (มีแล้ว → ⭐ ${md.stars})` : `🐎✦ ได้สัตว์ขี่ ${md.tier === 'SL' ? 'SL' : 'Legend'}! "${nm}" (เมนู → 🐎 สัตว์ขี่)`, md.tier === 'SL' ? '#ff9cff' : '#ffb04a');
        if (!md.stars && !uiOpt(S()).quiet) { const pil = fx2(this.s, md.tier === 'SL' ? 'fx_drop_sl' : 'fx_drop_legend', m.x, m.y, m.y + 2, 1.1); this.s.time.delayedCall(3000, () => pil?.destroy()); this.s.cameras.main.flash(250, 255, 200, 80); } } }
    if (bty) { bus.emit(EV.TOAST, `👑 ปราบ ${bty.name}! ได้ค่าหัว 💰${bty.gold} + แก่นโบราณ`, '#ffb04a'); fx2(this.s, 'fx_raid_victory', m.x, m.y - 30, 99995, 1.3); }
    if ((r as { skillPt?: number }).skillPt) bus.emit(EV.TOAST, '✨ ปราบบอสแผนที่นี้ครั้งแรก — ได้แต้มสกิล +1!', '#9fffb0');
    for (const t of dailyToasts((r as { daily?: unknown }).daily)) bus.emit(EV.TOAST, t, '#9fffb0');   // (☀ counted by the server)
    { const ne = (r as { eggs?: number }).eggs; if (ne) this.float(m.x, m.y - 34, `🥚+${ne}`, '#ffe8a0', 9); }   // (🥚 the egg event: systems/eggEvent.ts)
    { const nb = (r as { sbox?: number }).sbox; if (nb) { bus.emit(EV.TOAST, `🎁 ได้กล่องลับเทวา x${nb}! (เปิดที่กระเป๋า)`, '#e0c8ff'); this.vfx.star(m.x, m.y - 20, 0xc08aff, 2); } }   // (🎁 Secret Box)
    if (r.elite) { bus.emit(EV.TOAST, `✨ ปราบมอนทอง! ทอง x5 EXP x3`, '#ffd84a'); this.vfx.star(m.x, m.y - 20, 0xffd84a, 2); }
    if (r.drops?.length) this.dropLoot(m.x, m.y, r.drops, !!at.big);
    if (r.gold) sfx.coinSoft();
    { const ex = r.exp + ((r as { restExp?: number }).restExp ?? 0) + ((r as { partyExp?: number }).partyExp ?? 0);   // (🛏 rest + 👥 party EXP were paid but never shown — players thought they did nothing)
      this.gain(ex, r.gold); }
    if (r.levels > 0) this.float(this.s.hero.x, this.s.hero.y - 50, `LEVEL UP! Lv ${s.level}`, '#ffd24a', 14);
    if (r.food) this.float(m.x + 14, m.y - 8, `🍖${r.food}`, '#ffd8a0', 8);

    if (m.boss) bus.emit(EV.TOAST, 'ปราบบอสสำเร็จ! จะกลับมาอีกใน 5 นาที', '#ffd040');
    saveGame(s); bus.emit(EV.STATE_CHANGED);
  }

  /** (player ผัดไข่เค็ม + director 2 Dec: "EXP / gold must show at once, clearly, in a clear spot — never under the damage
   *  numbers, not big") a kill's EXP and gold: above the hero's name, following the hero; several in a row stack upward */
  private gains: Phaser.GameObjects.BitmapText[] = [];
  /** the newest line and what it holds: kills paid within GAIN_JOIN ms add up on one line (an area skill felling 10 at once
   *  = one line, not 10 flashing) */
  private gainLast: { t: Phaser.GameObjects.BitmapText; exp: number; gold: number; at: number } | null = null;
  gain(exp: number, gold: number) {
    if (exp <= 0 && gold <= 0) return;
    const now = this.s.time.now, L = this.gainLast;
    if (L && L.t.active && now - L.at < GAIN_JOIN) { L.exp += exp; L.gold += gold; this.gainText(L.t, L.exp, L.gold); return; }
    const h = this.s.hero, t = fontText(this.s, h.x, h.y - GAIN_Y, '', '#a8ff8a', 7.5).setDepth(99998);
    this.gainText(t, exp, gold); this.gainLast = { t, exp, gold, at: now };
    this.gains = this.gains.filter(g => g.active); this.gains.unshift(t);
    if (this.gains.length > 5) { const o = this.gains.pop()!; this.s.tweens.killTweensOf(o); o.destroy(); }
    const born = now, life = 1600;
    t.setScale(0.6); this.s.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' });
    const upd = () => {
      if (!t.active) { this.s.events.off('update', upd); return; }
      const age = this.s.time.now - born, lane = this.gains.indexOf(t);
      if (age > life || lane < 0) { this.s.events.off('update', upd); this.s.tweens.killTweensOf(t); t.destroy(); return; }
      t.setPosition(this.s.hero.x, this.s.hero.y - GAIN_Y - lane * 11 - age / life * 10).setAlpha(age > life - 400 ? (life - age) / 400 : 1);
    };
    this.s.events.on('update', upd);
  }
  /** one line: EXP green, gold yellow (one font picture, tinted per letter) */
  private gainText(t: Phaser.GameObjects.BitmapText, exp: number, gold: number) {
    const f = (n: number) => n.toLocaleString('en-US'), txt = [exp > 0 ? `+${f(exp)} EXP` : '', gold > 0 ? `+${f(gold)} G` : ''].filter(Boolean).join('   ');
    t.setText(txt).setCharacterTint(0, -1, false, exp > 0 ? 0xa8ff8a : 0xffd84a);
    if (gold > 0 && exp > 0) t.setCharacterTint(txt.indexOf('+', 1), -1, false, 0xffd84a);
  }
  /** big readable damage numbers: pop in, hang, drift up; crits get a label and a bigger punch.
   *  🫧 (director 10 Dec) the cute PixelLab digits pop in like a bubble (squash → overshoot), a soft pop sound, and a crit bursts
   *  into a little pastel firework (fx_pop_crit). The bursts are capped (phones: hundreds of numbers a minute with AUTO). */
  popFxT = 0;
  /** 🗡 เงาอมตะ fired (here, or the room said so in PvP): 1 HP, untouchable, hidden at once */
  undying() {
    const h = this.s.hero; if (!h) return; this.invT = this.s.time.now + UND_INV_MS; this.hide(UND_INV_MS, 0.5);
    fx2(this.s, 'fx_asn_undying', h.x, h.y - 22, 99993, 1.1); this.float(h.x, h.y - 62, 'เงาอมตะ!', '#d8b0ff', 13); this.ring(h.x, h.y - 6, 50, 0xb080ff, 600);
  }
  /** 🗡 (assassin stealth) hidden until this time; the next hit is an ambush: a sure crit, ×(1 + ambush) more */
  hideUntil = 0; ambush = 0;
  /** 🗡 the ambush window: hits until then are sure crits, a little harder (ASN_AMB_MS) */
  ambT = 0; ambNext = 0;
  /** 🗡 vanish: plain monsters forget the hero (bosses never), the hero goes see-through until the time runs out or it strikes */
  hide(ms: number, amb: number, next = 0) {
    const h = this.s.hero; this.hideUntil = this.s.time.now + ms; this.ambush = amb; this.ambNext = next; this.seeker = null;
    for (const m of this.mons) if (m.alive && !m.boss && !m.wb && !m.wbg && !m.tgt) m.hitT = 0;
    this.s.tweens.killTweensOf(h); h.setAlpha(0.32);
  }
  /** 🗡 (director 10 Dec: "farms fast, EXP fast") after a kill the assassin flits through the shadows to the next plain foe
   *  near (≤ STEP_R px, once every STEP_MS — well inside the room's walking rule, src/server/moveCheck.ts) */
  stepT = 0;
  shadowStep(dead: Mon) {
    const s = S(), h = this.s.hero, now = this.s.time.now;
    if (s.cls !== 'assassin' || activeTier(s) < 1 || this.s.dead || this.pvpOnly || now < this.stepT || !h) return;
    const STEP_R = 130, nx = this.alive().filter(q => q !== dead && !q.boss && !q.wb && !q.animal && Math.hypot(q.x - h.x, q.y - h.y) < STEP_R)
      .sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
    if (!nx) return;
    // (director 10 Dec: แทงข้างหลัง) lands BEHIND the next foe — the way it faces — so the first blows are backstabs; a wall there: the near side
    const bx = nx.x - Math.sin(nx.dir * Math.PI / 4) * 22, by = nx.y - Math.cos(nx.dir * Math.PI / 4) * 22;
    const dx = h.x - nx.x, dy = h.y - nx.y, dd = Math.max(1, Math.hypot(dx, dy));
    const back = this.s.canLand(bx, by), tx = back ? bx : nx.x + dx / dd * 22, ty = back ? by : nx.y + dy / dd * 22;
    if (Math.hypot(tx - h.x, ty - h.y) < 30 || !this.s.canLand(tx, ty)) return;
    this.s.dir = dirOf(nx.x - tx, nx.y - ty);
    this.stepT = now + 2000;
    fx2(this.s, 'fx_sk_n3_blink', (h.x + tx) / 2, (h.y + ty) / 2 - 10, 99950, 0.8)?.setFlipX(tx < h.x).setAlpha(0.8);
    h.setPosition(tx, ty);
  }
  /** 🗡 is the hero behind the monster (the way it faces, ±60° of straight behind)? */
  behind(m: Mon) {
    const h = this.s.hero; if (!h) return false;
    const fx = Math.sin(m.dir * Math.PI / 4), fy = Math.cos(m.dir * Math.PI / 4), dx = h.x - m.x, dy = h.y - m.y, dd = Math.hypot(dx, dy) || 1;
    return (fx * dx + fy * dy) / dd < -0.5;
  }
  backFxT = 0;
  /** 🗡 เลือดไหล: a few ticks of damage after an assassin skill (a new bleed takes the bigger tick and starts again — never stacks) */
  bleed(m: Mon, per: number) {
    m.bl = { per: Math.max(per, m.bl && m.bl.left > 0 ? m.bl.per : 0), left: ASN_BLEED_TICKS };
    if (m.blEv) return;
    const ev = this.s.time.addEvent({ delay: ASN_BLEED_MS, loop: true, callback: () => {
      if (!m.alive || !m.bl || m.bl.left <= 0 || this.pvpOnly) { ev.remove(); m.blEv = undefined; m.bl = undefined; return; }
      m.bl.left--; this.hurtMon(m, m.bl.per, false, false, true, 'dot');
    } });
    m.blEv = ev;
  }
  dotHit(m: Mon, dmg: number) {
    const dv = this.divNow(); if (dv) dmg = Math.max(1, Math.round(dmg * dv.k));
    if (isTeamDng(this.stage?.n ?? 0)) dmg = Math.max(1, Math.round(dmg * tdDmgK(tdHeroes(), tdBuffLeft())));
    const viaRoom = !!this.live && !m.local;
    if (viaRoom) this.live!.dmg(m.sid, dmg); else m.hp -= dmg;
    this.dmgText(m.x + (Math.random() - 0.5) * 14, m.y - m.m.size * 0.55, dmg, DMG.bleed, false, false);
    { const s = S(), mx = derive(s).maxHp; if (!this.s.dead && s.hp > 0 && s.hp < mx) s.hp = Math.min(mx, s.hp + Math.max(1, Math.round(dmg * ASN_BLEED_LEECH))); }   // (🩸 director: "more life steal" — the bleed drains life back)
    if (this.s.time.now > this.bleedFxT) { this.bleedFxT = this.s.time.now + 250; fx2(this.s, 'fx_asn_bleed', m.x, m.y - m.m.size * 0.35, 99985, 0.7); }
    if (!viaRoom && m.hp <= 0) this.kill(m);
  }
  bleedFxT = 0;
  /** 🗡 ตราประทับเงา: the next hits on the marked foe are counted; at ASN_MARK_HITS the mark bursts (one mark at a time) */
  markM: Mon | null = null;
  mark(m: Mon, k: number) {
    const o = this.markM; if (o && o !== m) this.unmark(o);
    m.mkN = 0; m.mkT = this.s.time.now + ASN_MARK_MS; m.mkK = k; this.markM = m;
    if (!m.mkSp || !m.mkSp.active) {
      const sp = fx2(this.s, 'fx_asn_mark', m.x, m.y - m.m.size - 14, 99984, 0.8); m.mkSp = sp;
      if (sp) { const upd = () => { if (!sp.active) { this.s.events.off('update', upd); return; } if (!m.alive || (m.mkT ?? 0) < this.s.time.now || m.mkSp !== sp) { this.s.events.off('update', upd); sp.destroy(); if (m.mkSp === sp) m.mkSp = null; return; } sp.setPosition(m.x, m.y - m.m.size - 14); }; this.s.events.on('update', upd); }
    }
    this.tag('mark', 1200, m.x, m.y - m.m.size - 30, 'ตราเงา!', '#b48aff', 9);
  }
  unmark(m: Mon) { m.mkT = 0; m.mkN = 0; m.mkSp?.destroy(); m.mkSp = null; if (this.markM === m) this.markM = null; }
  markBoom(m: Mon) {
    if (!m.alive || (m.mkT ?? 0) < this.s.time.now || (m.mkN ?? 0) < ASN_MARK_HITS) return;
    const k = m.mkK ?? 2.5, d = derive(S()); this.unmark(m);
    fx2(this.s, 'fx_asn_markboom', m.x, m.y - m.m.size * 0.45, 99992, 1.2);
    this.float(m.x, m.y - m.m.size - 30, 'ตราเงาระเบิด!', '#d0a0ff', 12);
    const r = calcDamage(d.atk, mdef(m, d), k * bossK(m, d), d.crit, Math.random, 0, d.critMul);
    this.hurtMon(m, r.dmg, r.crit, false, true, 'boom');
    for (const q of this.alive()) if (q !== m && !q.animal && Math.hypot(q.x - m.x, q.y - m.y) < ASN_MARK_R) {
      const r2 = calcDamage(d.atk, mdef(q, d), k * ASN_MARK_SPLASH * bossK(q, d), d.crit, Math.random, 0, d.critMul); this.hurtMon(q, r2.dmg, r2.crit, false, true, 'boom');
    }
  }
  unhide() { if (!this.hideUntil) return; this.hideUntil = 0; this.ambush = 0; this.s.hero?.setAlpha(1); }
  dmgText(x: number, y: number, dmg: number, st: { col: string; stroke: string; size: number }, crit: boolean, magic: boolean) {
    const god = crit && magic ? '✦' : '', v = gN(dmg);   // (✦ god form: ×10 — core/godScale.ts)
    const px = pixNum(this.s, x, y, v, st.col, st.size * (crit ? 1.05 : 1.15));
    const t = px ?? fontText(this.s, x, y, god + v.toLocaleString('en-US'), st.col, st.size);
    t.setDepth(99999);
    if (px) {   // (bubble pop: wide and flat → tall → settles)
      t.setScale(crit ? 1.9 : 1.35, crit ? 0.5 : 0.6);
      this.s.tweens.add({ targets: t, scaleX: 1, scaleY: 1, duration: crit ? 300 : 220, ease: 'Back.easeOut', easeParams: [3] });
    } else { t.setScale(crit ? 1.9 : 1.3); this.s.tweens.add({ targets: t, scale: 1, duration: crit ? 180 : 120, ease: 'Back.easeOut' }); }
    this.s.tweens.add({ targets: t, y: y - (crit ? 26 : 18), alpha: 0, delay: crit ? 560 : 400, duration: 600, ease: 'Quad.easeIn', onComplete: () => t.destroy() });
    const now = this.s.time.now;
    if (now > this.popFxT - (crit ? 80 : 0)) {   // (at most ~5 bursts a second, a crit may come a little sooner: phones with AUTO + area skills)
      this.popFxT = now + 200;
      fx2(this.s, crit ? 'fx_pop_crit' : 'fx_pop_small', x, y - (crit ? 4 : 2), 99998, crit ? 2.1 : 1.2)?.setBlendMode(Phaser.BlendModes.ADD);   // (bigger than the number so it sprays out around it; light = glows on dark maps)
    }
    sfx.pop(crit);
    if (crit && px && this.s.textures.exists('dmg_burst')) {   // 💥 (director 10 Dec: "a crit must look different at once — a spiky background") the starburst behind the number
      const bw = Phaser.Math.Clamp((px as Phaser.GameObjects.BitmapText).getTextBounds(true).local.width * 1.2, 40, 96), sc = bw / 61;   // (capped: a billion-long number must not cover the screen)
      const bg = this.s.add.image(x, y, 'dmg_burst').setDepth(99998.5).setScale(sc * 0.2).setAngle(Phaser.Math.Between(-25, 25));
      this.s.tweens.add({ targets: bg, scale: sc, angle: bg.angle + 18, duration: 260, ease: 'Back.easeOut', easeParams: [2.5] });
      this.s.tweens.add({ targets: bg, y: y - 26, alpha: 0, scale: sc * 1.15, delay: 560, duration: 600, ease: 'Quad.easeIn', onComplete: () => bg.destroy() });
    }
    if (crit) {
      const img = px && this.s.textures.exists('dmg_crit');
      const lb = img ? this.s.add.image(x, y - st.size * 1.25, 'dmg_crit').setScale(0.5).setDepth(99999) : fontText(this.s, x, y - st.size * 0.9, magic ? 'MAGIC CRIT!' : 'CRITICAL!', st.col, 7).setDepth(99999);
      if (img) this.s.tweens.add({ targets: lb, scale: { from: 0.2, to: 0.5 }, duration: 240, ease: 'Back.easeOut' });
      this.s.tweens.add({ targets: lb, y: lb.y - 24, alpha: 0, delay: 460, duration: 600, onComplete: () => lb.destroy() });
    }
  }

  /** (director 29 Nov: "make MISS / dodge and every passive clear — players must see they work") a dodged hit: a big word
   *  and the hero flickers aside */
  dodge() {
    const h = this.s.hero; this.float(h.x, h.y - 44, 'หลบ!', '#7ae8ff', 13);
    this.s.tweens.add({ targets: h, alpha: { from: 0.35, to: 1 }, duration: 240 });
    const side = Math.random() < 0.5 ? -5 : 5; if (!this.s.isBlocked(h.x + side, h.y)) this.s.tweens.add({ targets: h, x: h.x + side, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
  }
  /** a word that tells a passive is working, at most once per `ms` for each kind (no spam) */
  tagT: Record<string, number> = {};
  tag(k: string, ms: number, x: number, y: number, t: string, col: string, size = 9) {
    const now = this.s.time.now; if ((this.tagT[k] ?? 0) > now) return; this.tagT[k] = now + ms; this.float(x, y, t, col, size);
  }
  /** 🌟 the passives that only change numbers show now and then on a hit: armour pierced, the boss extra, the stronger crit */
  passTags(m: Mon, d: Derived, crit: boolean) {
    const y = m.y - m.m.size - 16;
    if (crit && d.critMul > 1.805) this.tag('crit', 2500, m.x, y - 10, `💥 คริแรง x${d.critMul.toFixed(2)}`, '#ffd040', 10);
    else if (isBossy(m) && d.bossDmg > 0) this.tag('boss', 3000, m.x, y, `🎯 ตีบอส +${Math.round(d.bossDmg * 100)}%`, '#ffb070', 9);
    else if (d.pierce > 0) this.tag('pierce', 4000, m.x, y, `🗡 ทะลวงเกราะ ${Math.round(d.pierce * 100)}%`, '#ffcf8a', 9);
  }
  /** ✚ a party friend's แสงอวยพรหมู่ reached me: heal this share of MY max HP (the room checked friend + near) */
  partyHealed(pct: number, name: string) {
    const s = S(), h = this.s.hero; if (!h || !(s.hp > 0)) return;
    const d = derive(s), heal = Math.max(0, Math.min(Math.round(d.maxHp * Math.max(0, Math.min(PHEAL_MAX, pct))), d.maxHp - s.hp));
    s.hp += heal; fx2(this.s, 'fx_heal', h.x, h.y + 4, h.y + 1, 1); this.vfx.glow(h.x, h.y - 16, 0x9affc0, 1.2, 400);
    this.float(h.x, h.y - 46, `+${gN(heal)} 💚 ${name}`.trim(), '#7aff8a', 10); bus.emit(EV.STATE_CHANGED);
  }
  float(x: number, y: number, t: string, col: string, size: number) {
    const z = this.s.cameras.main.zoom;
    const tx = fontOk(t) ? fontText(this.s, x, y, t, col, size).setDepth(99999)   // (⚡ numbers / MISS / EXP: the font picture)
      : this.s.add.text(x, y, t, { fontFamily: 'sans-serif', fontSize: size + 'px', color: col, stroke: '#0b0f0c', strokeThickness: 3, resolution: Math.min(4, Math.max(2, z * 2)) }).setOrigin(0.5).setDepth(99999);   // (Thai / emoji: a Text, its canvas capped at 4×)
    this.s.tweens.add({ targets: tx, y: y - 18, alpha: 0, duration: 1100, ease: 'Quad.easeOut', onComplete: () => tx.destroy() });
  }

  update(time: number, dt: number) {
    const h = this.s.hero, s = S(), d = derive(s);
    if (this.hideUntil && time > this.hideUntil) this.unhide();   // (🗡 the vanish ran out)
    this.updateLoot(time);
    if (time > this.regenT) {   // 🌟 ใจศรัทธา: while fighting (a hit given or taken in the last 5 s), HP back every second (not in the village raid)
      this.regenT = time + 1000; const rg = formBonus(s).regen;
      if (rg > 0 && !this.s.dead && !raidFlag.on && time - this.fightT < 5000 && s.hp > 0 && s.hp < d.maxHp) { const heal = Math.min(d.maxHp - s.hp, Math.max(1, Math.round(d.maxHp * rg / 100))); s.hp += heal; this.float(h.x + 10, h.y - 30, `✚ +${heal}`, '#9affb0', 9); }
      // 🔥 เลือดเดือด: a word when HP drops under half (the stronger attack is on)
      const la = formBonus(s).lowAtk, low = la > 0 && s.hp > 0 && s.hp < d.maxHp * 0.5;
      if (low && !this.wasLow) { this.float(h.x, h.y - 62, `🔥 เลือดเดือด! ATK +${Math.round(la)}%`, '#ff7a4a', 11); h.setTint(0xff9a7a); this.s.time.delayedCall(220, () => h.clearTint()); }
      this.wasLow = low;
    }
    if (time > this.keepT) { this.keepT = time + 400; this.keepUp(time); }
    if (this.mirror) this.updateMirror(time, dt);
    const net = this.live;
    for (const m of this.mons) {
      if (!m.alive || (this.mirror && !m.local)) continue;
      if ((m.ccT ?? 0) > time) { this.place(m, true); continue; }   // (rooted / stunned: no step, no swing)
      // shared map: a monster goes after whoever hit it last (another player's spot comes from the room)
      const peer = m.tgt && net ? net.others.get(m.tgt) ?? null : null; if (m.tgt && !peer) m.tgt = undefined;
      const hid = !peer && this.hideUntil > time && !m.boss && !m.wb && !m.wbg;   // (🗡 a hidden assassin: plain monsters do not see it)
      const fx0 = peer ? peer.x : h.x, fy0 = peer ? peer.y : h.y, me0 = !peer && !this.s.dead && !hid;
      const dx = fx0 - m.x, dy = fy0 - m.y, dist = Math.hypot(dx, dy);
      const base = MONSTERS[m.m.kind], reach = base.attackRange + m.m.size * 0.2;
      // every creature is peaceful until the hero hits it (fleeing game never fights); it calms down when the hero gets far away
      const dg = !!this.dungeon;
      // director (14 Nov): ONE monster — the nearest — notices the hero close by and walks over slowly; it fights when it
      // gets there; only the hero's hit makes it rush in (below). Bosses, roaming bosses and animals never come.
      let seekMove = false;
      // (it stays 'the one' while it fights the hero too: the next comes only when it is dead or the hero got away)
      if (this.seeker === m && (!me0 || dist > SEEK_GIVEUP)) this.seeker = null;
      if (!dg && !m.hitT && !m.animal && !m.boss && !m.wb && me0 && !peer && dist < SIGHT && (!this.seeker || !this.seeker.alive)) this.seeker = m;
      if (this.seeker === m && !m.hitT) {
        const reach0 = MONSTERS[m.m.kind].attackRange + m.m.size * 0.2;
        if (dist <= reach0 + 4) m.hitT = time - 2000;   // (there: it fights — no rush)
        else if (time - m.atkT >= 500) {
          const sp = MONSTERS[m.m.kind].speed * SEEK_SPEED * dt / 1000, nx = m.x + dx / dist * sp, ny = m.y + dy / dist * sp;
          if (!this.s.isBlocked(nx, m.y)) m.x = nx;
          if (!this.s.isBlocked(m.x, ny)) m.y = ny;
          m.dir = dirOf(dx, dy); seekMove = true;
        }
      }
      if (!dg && m.hitT > 0 && dist > 320) m.hitT = 0;
      const angry = (m.hitT > 0 || dg) && !m.animal && !hid;
      const aggro = !angry ? 0 : dg ? 420 : m.boss ? 260 : 130;
      let moving = seekMove;
      // stand still while swinging / casting (no sliding across the ground with an attack pose)
      const busy = time - m.atkT < (m.boss ? Math.max(750, animMs(m.m.key, 'attack')) : 500) || time - (m.spT ?? -1e9) < 1300 || (m.chargeT ?? 0) > time || (m.leapUntil ?? 0) > time;
      if (!angry && !busy && !seekMove) {
        let tx = 0, ty = 0;
        const fleeing = m.animal && (m.fleeT ?? 0) > time;
        if (fleeing) { tx = -dx / dist; ty = -dy / dist; }      // hit game bolts away for a moment (a bit slower than the hero)
        else { if (!m.wanderT || time > m.wanderT) { m.wanderT = time + 1500 + Math.random() * 2500; m.dir = Math.floor(Math.random() * 8); (m as Mon & { idle?: boolean }).idle = Math.random() < 0.5; }
          if (!(m as Mon & { idle?: boolean }).idle) { tx = Math.sin(m.dir * Math.PI / 4) * 0.35; ty = Math.cos(m.dir * Math.PI / 4) * 0.35; } }
        if (tx || ty) {
          const sp = (fleeing ? Math.min(base.speed * 1.4, 84) : base.speed * 1.25) * dt / 1000, nx = m.x + tx * sp, ny = m.y + ty * sp;
          // wander around their own spawn point (fleeing game may go a bit further)
          const lim = fleeing ? 220 : m.boss ? 60 : WANDER;
          // (player report 1 Dec — ผัดไข่เค็ม: a hunted animal ran into the map's edge / a tree's foot, and AUTO ran into the edge
          //  beside it, never in reach) game never steps where the hero cannot stand (12 px ahead kept clear); pinned = it stops
          const free = (x: number, y: number) => !this.s.isBlocked(x, y) && (!m.animal || !this.s.heroBlocked(x + tx * 12, y + ty * 12));
          const x0 = m.x, y0 = m.y;
          if (free(nx, m.y) && Math.abs(nx - m.hx) < lim) m.x = nx; else if (!fleeing) m.wanderT = 0;
          if (free(m.x, ny) && Math.abs(ny - m.hy) < lim * 0.75) m.y = ny; else if (!fleeing) m.wanderT = 0;
          if (fleeing && m.x === x0 && m.y === y0) m.fleeT = 0;
          m.dir = dirOf(tx, ty); moving = true;
        }
      }
      if (!busy && (peer || !this.s.dead) && dist < aggro && dist > reach * 0.8 && time - m.hitT > 120) {
        // director: a monster that gets hit charges straight in for a moment (faster than the hero), then chases a bit
        // slower than the hero (108 px/s) so the player can still get away
        const rush = time - m.hitT < 1600;   // (a boss is heavy: it charges, it does not sprint)
        // (director 27 Nov: "they charge in too fast to see the shots — a little slower, and a mix of slow and fast ones")
        if (m.spd === undefined) { const r = Math.random(); m.spd = m.boss || m.wb || m.wbg ? 1 : m.elite ? 1.05 : r < 0.3 ? 0.7 : r < 0.85 ? 0.85 : 0.95; }   // (never faster than the hero walks; only a golden one charges)
        if (rush && m.spd > 1 && (m.flashT ?? 0) < m.hitT - 1600) { m.flashT = time; m.sp.setTint(0xff6a5a); this.s.time.delayedCall(260, () => { if (m.alive) m.sp.clearTint(); }); }   // (⚡ a charger warns as it comes)
        // (director 27 Nov: "they zip in — half as fast, like other MMOs") no sprint any more: a hit monster runs at its own chase pace,
        //  slower than the hero (108 px/s) — slow ~60, normal ~75, a charger ~90 (it still flashes red)
        const sp = (rush && m.boss ? Math.min((base.speed + 20) * 1.4, 72) : Math.min((base.speed + 8) * 1.35, 96) * (m.boss ? 1 : m.spd)) * dt / 1000, nx = m.x + dx / dist * sp, ny = m.y + dy / dist * sp;
        if (!this.s.isBlocked(nx, m.y)) m.x = nx;
        if (!this.s.isBlocked(m.x, ny)) m.y = ny;
        m.dir = dirOf(dx, dy); moving = true;
      } else if (!busy && dist >= aggro && angry) {
        const bx = m.hx - m.x, by = m.hy - m.y, bd = Math.hypot(bx, by);
        if (bd > 6) { const sp = base.speed * 0.6 * dt / 1000; m.x += bx / bd * sp; m.y += by / bd * sp; m.dir = dirOf(bx, by); moving = true; }
      }
      if (angry && m.boss && me0 && dist < 200 && time - (m.spT ?? 0) > 6500 && hasAnim(m.m.key, 'special')) {
        m.spT = time; m.atkT = time + 600; m.dir = dirOf(dx, dy);
        playAnim(m.sp, m.m.key, 'special', m.dir, false);
        const cx = h.x, cy = h.y, R = 46;
        const warn = this.s.add.ellipse(cx, cy, R * 2, R * 1.2, 0xff2a2a, 0.18).setStrokeStyle(2, 0xff5a4a, 0.9).setDepth(2);
        this.s.tweens.add({ targets: warn, alpha: { from: 0.4, to: 1 }, duration: 200, yoyo: true, repeat: 2 });
        this.s.time.delayedCall(1100, () => {
          warn.destroy(); if (!m.alive) return;
          this.glowTex();
          if (hasFx2(`fx_${m.m.key}_special`)) fx2(this.s, `fx_${m.m.key}_special`, cx, cy + 6, 99953, m.m.key === 'bs3' ? 0.6 : 1);
          else playPfx(this.s, BOSS_FX[this.stage?.land.id ?? 'forest'], cx, cy + 6, { scale: 0.95, depth: 99953 });
          const boom = this.s.add.image(cx, cy - 6, 'fx_dot').setTint(0xff6a3a).setBlendMode(Phaser.BlendModes.ADD).setDepth(99954).setScale(1);
          this.s.tweens.add({ targets: boom, scale: 4, alpha: 0, duration: 450, onComplete: () => boom.destroy() });
          this.sparks(cx, cy - 6, 0xffa050, 14);
          if (!this.s.dead && Math.hypot((h.x - cx) / R, (h.y - cy) / (R * 0.6)) < 1) {
            const r = calcDamage(m.atk * 2.2, d.def, 1, 0, Math.random, 0); const lost = this.takeHit(m, r.dmg);
            if (lost > 0) this.float(h.x, h.y - 40, `-${gN(lost).toLocaleString('en-US')}`, '#ff4a3a', 13); if (s.hp <= 0) this.s.heroDie();
          }
        });
      }
      // a boss charges in when the hero keeps out of reach: it flares red for a moment, then rushes at where the hero stood
      if (angry && m.boss && me0 && !busy && time - (m.spT ?? -1e9) > 1500 && dist > reach + 40 && dist < 230 && time - (m.chT ?? 0) > 5500) {
        m.chT = time; m.chargeT = time + 900; const tx = h.x, ty = h.y; m.dir = dirOf(dx, dy);
        setIdle(m.sp, m.m.key, m.dir);
        m.sp.setTint(0xff5a4a); this.s.tweens.add({ targets: m.sp, alpha: { from: 1, to: 0.75 }, duration: 110, yoyo: true, repeat: 1 });
        this.s.time.delayedCall(380, () => {
          if (!m.alive) return; m.sp.clearTint();
          if (CH[m.m.key] && hasAnim(m.m.key, 'walk')) playAnim(m.sp, m.m.key, 'walk', m.dir);
          const ax = tx - m.x, ay = ty - m.y, ad = Math.max(1, Math.hypot(ax, ay)), go = Math.min(ad - reach * 0.6, 150);
          let gx = m.x, gy = m.y;   // last spot that was not inside a wall / tree
          const tw = this.s.tweens.add({ targets: m, x: m.x + ax / ad * go, y: m.y + ay / ad * go, duration: 420, ease: 'Quad.easeIn',
            onUpdate: () => { if (this.s.isBlocked(m.x, m.y)) { m.x = gx; m.y = gy; tw.complete(); return; } gx = m.x; gy = m.y; if (Math.random() < 0.35) this.vfx.dust(m.x, m.y, 2, 10); },
            onComplete: () => {
              if (!m.alive) return; this.vfx.dust(m.x, m.y, 8, 22);
              if (!this.s.dead && Math.hypot(h.x - m.x, h.y - m.y) < reach + 18) {
                const r = calcDamage(m.atk * 1.3, d.def, 1, 0, Math.random, d.evade); const lost = this.takeHit(m, r.dmg);
                if (r.miss) this.dodge(); else if (lost > 0) this.float(h.x, h.y - 40, `-${gN(lost).toLocaleString('en-US')}`, '#ff4a3a', 12);
                if (!r.miss) { sfx.hurt(); h.setTintFill(0xff8080); this.s.time.delayedCall(70, () => h.clearTint()); }
                if (s.hp <= 0) this.s.heroDie();
              }
            } });
        });
      }
      if (angry && (peer || !this.s.dead) && dist <= reach && time - m.last > base.attackCooldown && !((m.chargeT ?? 0) > time)) {
        m.last = time; m.atkT = time; m.dir = dirOf(dx, dy);
        if (CH[m.m.key] && hasAnim(m.m.key, 'attack')) playAnim(m.sp, m.m.key, 'attack', m.dir, false);
        if (m.boss) { const lx = dx / dist * 14, ly = dy / dist * 9; this.s.tweens.add({ targets: m, x: m.x + lx, y: m.y + ly, duration: 140, yoyo: true, ease: 'Quad.easeOut' }); }   // a heavy lunge at the hero
        const tgt = m.tgt;
        const land = () => {
          if (peer && tgt) { if (m.alive) net?.matk(tgt, m.sid); return; }   // it hits the other player: their game takes the damage
          if (!m.alive || this.s.dead || Math.hypot(h.x - m.x, h.y - m.y) > reach + 30) return;
          const r = calcDamage(m.atk, d.def, 1, 0.05, Math.random, d.evade);
          const lost = this.takeHit(m, r.dmg);
          if (!r.miss) {
            sfx.hurt();
            const heavy = m.boss || HEAVY.has(m.m.kind), left = h.x < m.x;
            if (m.boss && hasFx2(`fx_${m.m.key}_hit`)) fx2(this.s, `fx_${m.m.key}_hit`, h.x, h.y - 14, 99953, 0.9)?.setFlipX(left);
            else { playPfx(this.s, m.boss ? 'crit-hit' : heavy ? 'blunt-hit' : base.ranged ? 'hit-spark' : 'claw-swipe', h.x, h.y - (m.boss ? 4 : 6), { scale: m.boss ? 0.6 : heavy ? 0.6 : 0.7, flip: left }); if (m.boss) this.vfx.impact(h.x, h.y - 16, 0xff6a3a, true); }
          }
          if (r.miss) this.dodge(); else if (lost > 0) this.float(h.x, h.y - 40, `-${gN(lost).toLocaleString('en-US')}`, '#ff6a5a', 10);
          if (!r.miss) { h.setTintFill(0xff8080); this.s.time.delayedCall(70, () => h.clearTint()); }
          if (s.hp <= 0) this.s.heroDie();
        };
        if (base.ranged) {   // archers and spirits fire a projectile; the hit lands when it arrives
          const col = RANGED_COL[m.m.kind] ?? 0xc8a0ff;
          this.s.time.delayedCall(hitMs(m.m.key, 'attack', 260), () => { if (m.alive && (peer || !this.s.dead)) this.vfx.bolt(m.x, m.y - m.m.size * 0.45, fx0, fy0 - 16, col, 0.8, 300, land, m.m.kind === 'skarcher' || m.m.kind === 'goblin'); });
        } else this.s.time.delayedCall(hitMs(m.m.key, 'attack', 220), land);   // the hit lands on the frame the claw / weapon strikes
      }
      // legs keep up with the ground: the walk plays faster the faster the creature really moves (no sliding / floating)
      { const v = Math.hypot(m.x - (m.px ?? m.x), m.y - (m.py ?? m.y)) / Math.max(1, dt) * 1000; m.px = m.x; m.py = m.y;
        const walking = !!m.sp.anims.currentAnim?.key.includes('_walk_'); m.sp.anims.timeScale = walking ? Math.max(0.9, Math.min(2.6, v / 38)) : 1; }
      if (CH[m.m.key]) {
        const attacking = time - m.atkT < (m.boss ? animMs(m.m.key, 'attack') + 60 : 600) || (m.chargeT ?? 0) > time;
        if (!attacking) { if (moving) playAnim(m.sp, m.m.key, 'walk', m.dir); else if (m.sp.anims.isPlaying) setIdle(m.sp, m.m.key, m.dir); }
      }
      // a boss's steps raise a little dust (its legs move in its own walk; the picture is never rocked or tilted — director)
      if (m.boss && moving && !((m.chargeT ?? 0) > time)) {
        m.stepT = (m.stepT ?? 0) + dt; const ph = m.stepT / 300;
        if (Math.floor(ph) !== (m.stepN ?? -1)) { m.stepN = Math.floor(ph); this.vfx.dust(m.x + (m.stepN % 2 ? 10 : -10), m.y, 3, 8); }
      }
      m.mvF = moving ? 1 : 0; m.atF = time - m.atkT < 500 ? 1 : 0;
      this.place(m, angry);
    }
    // (host) tell the room where every monster is, 5 times a second
    if (net?.isHost && !this.mirror && time > this.msT) {
      this.msT = time + 200;
      net.mons(this.mons.filter(q => q.alive).map(q => [q.sid, q.m.key, q.m.kind, q.boss ? 1 : 0, q.elite ? 1 : 0, Math.round(q.x), Math.round(q.y), q.dir, q.mvF ?? 0, q.atF ?? 0, Math.round(q.max)] as MonRow));
    }
  }
  /** (mirror) the host's monsters glide to where the host has them; walk / swing as the host says */
  updateMirror(time: number, dt: number) {
    const k = Math.min(1, dt / 1000 * 10);
    for (const m of [...this.mons]) {
      if (m.local) { if (!m.alive && (m.goneT ?? 0) < time) this.dispose(m); continue; }   // (our own bounty lord moves in update())
      if (!m.alive) { if ((m.goneT ?? 0) < time) this.dispose(m); continue; }
      const tx = m.nx ?? m.x, ty = m.ny ?? m.y, far = Math.hypot(tx - m.x, ty - m.y);
      if (far > 160) { m.x = tx; m.y = ty; } else { m.x += (tx - m.x) * k; m.y += (ty - m.y) * k; }
      if (CH[m.m.key]) {
        if (m.atF && time - m.atkT > 600 && hasAnim(m.m.key, 'attack')) { m.atkT = time; playAnim(m.sp, m.m.key, 'attack', m.dir, false); }
        else if (time - m.atkT > 500) { if (m.mvF || far > 3) playAnim(m.sp, m.m.key, 'walk', m.dir); else if (m.sp.anims.isPlaying) setIdle(m.sp, m.m.key, m.dir); }
      }
      this.place(m, !!m.atF || time - m.hitT < 4000);
    }
  }
  /** the map's monster from its picture key (this land's monsters / boss, or the Deepwild's game) */
  private mobOf(key: string): { mob: StageMon; boss: boolean } | null {
    const L = this.stage?.land; if (L?.boss.key === key) return { mob: L.boss, boss: true };
    const rb = LANDS.find(l => l.boss.key === key); if (rb) return { mob: rb.boss, boss: true };   // (a roaming boss from any land)
    if (key === WB_LAND.boss.key) return { mob: WB_LAND.boss, boss: true };   // (🕊 the Relax room's practice boss: the world boss — the arena keeps no stage)
    const m = L?.mobs.find(q => q.key === key) ?? GAME.find(q => q.key === key); return m ? { mob: m, boss: false } : null;
  }
  /** (mirror) the host's list: new ones appear, gone ones go, the rest move */
  applyMs(rows: MonRow[]) {
    if (!this.mirror) return;
    const seen = new Set<number>();
    for (const r of rows) {
      const [sid, key, , boss, elite, x, y, d, mv, at, max, hp, lv, wb] = r; seen.add(sid);
      let m = this.mons.find(q => q.sid === sid);
      if (!m) {
        const f = this.mobOf(key); if (!f) continue;
        if (!this.charReady(key)) continue;   // (a boss from another land: its pictures load first, it shows on the next list)
        this.spawn(f.mob, x, y, !!boss, undefined, { sid, elite: !!elite }); m = this.mons[this.mons.length - 1];
        m.animal = !!MONSTERS[f.mob.kind]?.animal; m.sp.setAlpha(0); this.s.tweens.add({ targets: m.sp, alpha: 1, duration: 400 });
        if (isHeaven(this.stage?.n ?? 0) && lv && !wb) { const sc0 = scaleStats(MONSTERS[f.mob.kind], lv, !!boss); m.atk = Math.round(sc0.atk * HEAVEN_MON.atk); m.def = sc0.def; }   // (🪽 the room's level for this band)
        if (isDivine(this.stage?.n ?? 0)) { const dm = divMob(this.stage!.n, !!elite)!; m.atk = wb ? divBoss(this.stage!.n, 1)!.atk : dm.atk; m.def = dm.def; }   // (🌑 the room's numbers — systems/divine.ts)
        if (isTeamDng(this.stage?.n ?? 0) && lv) { const sc0 = scaleStats(MONSTERS[f.mob.kind], lv, !!boss), k = TD_STAGE_K[tdIdx(this.stage!.n)]; m.atk = Math.round(sc0.atk * (boss ? TD_BOSS.atk : TD_MOB.atk) * k); m.def = sc0.def; }   // (⚔ the room's level — the party's)
        if (isRaid(this.stage?.n ?? 0)) m.atk = raidAtk(lv || S().level, raidFlag.wave);   // (⚔ the raid: every raider hits as hard as a monster of the raid's level — the strongest hero's; the weak fall first)
        if (wb && isDivine(this.stage?.n ?? 0)) { m.wb = true; fx2(this.s, 'fx_boss_spawn', x, y, y + 1, 1.4); }
        else if (wb) { m.wb = true; m.wbg = key === WB_BOSS.key; m.atk = Math.round(scaleStats(MONSTERS[f.mob.kind], lv || this.stage?.level || 1, true).atk * WB.atk * (isHeaven(this.stage?.n ?? 0) ? HEAVEN_BOSS.atk : 1)); fx2(this.s, 'fx_boss_spawn', x, y, y + 1, 1.4); }
      }
      if (!m.alive) continue;
      m.nx = x; m.ny = y; m.dir = d; m.mvF = mv; m.atF = at; m.max = max; if (hp !== undefined) m.hp = hp;
    }
    for (const m of [...this.mons]) if (m.alive && !m.local && !seen.has(m.sid)) { m.alive = false; m.goneT = 0; }
  }
  /** a character's pictures are here (a roaming boss from another land loads on demand) */
  private charReady(key: string) {
    const sc = this.s; if (sc.textures.exists(`c_${key}_idle`)) return true;
    if (!this.loadingChars.has(key)) {
      this.loadingChars.add(key); preloadChars(sc, [key]);
      sc.load.once(Phaser.Loader.Events.COMPLETE, () => { createCharAnims(sc); this.loadingChars.delete(key); });
      if (!sc.load.isLoading()) sc.load.start();
    }
    return false;
  }
  private loadingChars = new Set<string>();
  /** news from the map room */
  netEvent(e: RoomEvent) {
    const net = this.live, find = (sid: number) => this.mons.find(q => q.sid === sid);
    if (e.t === 'ms') this.applyMs(e.a);
    else if (e.t === 'wb') {   // a roaming boss: a minute's warning, its arrival, its leaving
      if (e.k === 'warn') { bus.emit(EV.TOAST, '⚠ ลางร้าย... ฟ้าเริ่มมืด บอสเร่ร่อนกำลังจะมาที่แผนที่นี้ในอีก 1 นาที!', '#ff9a7a'); sfx.bossRoar(); this.s.cameras.main.flash(400, 60, 0, 20); }
      else if (e.k === 'spawn') { this.charReady(e.key); bus.emit(EV.TOAST, `👹 บอสเร่ร่อน "${e.name}" ปรากฏตัวแล้ว! รุมตีได้ — ทอง/EXP แบ่งตามดาเมจ ทุกคนที่ช่วยตีได้ลุ้นไอเท็ม`, '#ff6a5a'); sfx.bossRoar(); this.wbAt = { x: e.x, y: e.y, name: e.name, sid: e.sid }; }
      else if (e.k === 'shield') { bus.emit(EV.TOAST, `🛡 ${e.name} สร้างโล่ศักดิ์สิทธิ์! ทำลายให้ได้ใน 15 วินาที ไม่งั้นระเบิดใส่ทุกคน`, '#ffe680'); sfx.bossRoar(); const m = find(e.sid); if (m) { m.shUntil = this.s.time.now + 15000; m.sp.setTint(0xfff0a0); } }
      else if (e.k === 'broken') { bus.emit(EV.TOAST, `✨ โล่ของ ${e.name} แตกแล้ว!`, '#9aff9a'); const m = find(e.sid); if (m) { m.shUntil = 0; m.sp.clearTint(); } }
      else if (e.k === 'blast') { bus.emit(EV.TOAST, `💥 โล่ของ ${e.name} ระเบิด!`, '#ff6a5a'); this.s.cameras.main.flash(300, 255, 240, 160); const m = find(e.sid); if (m) { m.shUntil = 0; m.sp.clearTint(); } }
      else if (e.k === 'rage') { bus.emit(EV.TOAST, `🔥 ${e.name} คลั่ง! โจมตีเร็วขึ้น`, '#ff8a5a'); sfx.bossRoar(); }
      else if (e.k === 'leave') { bus.emit(EV.TOAST, `💨 ${e.name} หายไปแล้ว...`, '#c8b89a'); this.wbAt = null; }
    }
    else if (e.t === 'mhp') {
      const m = find(e.sid); if (!m || !m.alive) return;
      m.hp = e.hp;
      if (net && e.by !== net.me) { m.sp.setTintFill(0xffffff); this.s.time.delayedCall(60, () => m.sp.clearTint()); if (!this.mirror) { m.hitT = this.s.time.now; m.tgt = e.by; } }
    } else if (e.t === 'mdead') {
      const m = find(e.sid); if (!m || !m.alive) return;
      const mine = net ? e.sh[net.me] ?? 0 : 1, need = m.boss || m.bounty ? 0.03 : 0.1;   // a fair share of the damage = your own reward
      if (e.wb) { this.wbAt = null; bus.emit(EV.TOAST, e.killer === net?.me ? `👑 คุณปราบ ${m.m.name} ได้! ไอเท็มเป็นของคุณ` : `👑 ${e.kname ?? '?'} ปราบ ${m.m.name} สำเร็จ!${mine >= need ? ` (คุณได้ส่วนแบ่ง ${Math.round(mine * 100)}%)` : ''}`, '#ffd84a'); }
      m.hp = 0; this.kill(m, mine >= need ? mine : 0);
    } else if (e.t === 'matk') {   // a monster (run by the room) strikes me: a swing, a shot, a boss blast / charge, a kick
      const m = find(e.sid), h = this.s.hero, s = S(), d = derive(s); if (!m || !m.alive || this.s.dead) return;
      if (e.k === 'stun') { m.dir = dirOf(h.x - m.x, h.y - m.y); if (hasAnim(m.m.key, 'attack')) playAnim(m.sp, m.m.key, 'attack', m.dir, false); this.s.stunHero(700, m.x, m.y); return; }
      const land = () => {
        if (!m.alive || this.s.dead) return;
        if (e.k === 'blast') { const dmg = Math.round(d.maxHp * SHIELD_BLAST), lost = this.takeHit(m, dmg); sfx.hurt(); this.s.cameras.main.shake(300, 0.012); if (lost > 0) this.float(h.x, h.y - 40, `-${gN(lost).toLocaleString('en-US')}`, '#ff4a3a', 15); if (s.hp <= 0) this.s.heroDie(); return; }   // (🌑 the divine boss's shield was not broken in time)
        const tk = this.divNow()?.tk ?? 1;   // (🌑 below the map's divine power: up to ×2 damage taken)
        const mult = (e.k === 'special' ? 2.2 : e.k === 'charge' ? 1.3 : 1) * tk, crit = e.k === 'hit' || e.k === 'shot' ? 0.05 : 0;
        // 🌋 the world boss hits a share of the hero's max HP (director: potions and mana run out, heroes fall, go farm more)
        const r = m.wbg ? (e.k !== 'special' && Math.random() < d.evade * 0.5 ? { dmg: 0, crit: false, miss: true } : { dmg: Math.round(d.maxHp * (WB_HIT[e.k as keyof typeof WB_HIT] ?? 0.13) * (0.9 + Math.random() * 0.2)), crit: false, miss: false })
          : calcDamage(m.atk * mult, d.def, 1, crit, Math.random, e.k === 'special' ? 0 : d.evade);
        const lost = this.takeHit(m, r.dmg);
        if (!r.miss) {
          sfx.hurt(); h.setTintFill(0xff8080); this.s.time.delayedCall(70, () => h.clearTint());
          const heavy = m.boss || HEAVY.has(m.m.kind), left = h.x < m.x;
          if (m.boss && hasFx2(`fx_${m.m.key}_hit`)) fx2(this.s, `fx_${m.m.key}_hit`, h.x, h.y - 14, 99953, 0.9)?.setFlipX(left);
          else if (e.k !== 'special') playPfx(this.s, m.boss ? 'crit-hit' : heavy ? 'blunt-hit' : e.k === 'shot' ? 'hit-spark' : 'claw-swipe', h.x, h.y - (m.boss ? 4 : 6), { scale: m.boss || heavy ? 0.6 : 0.7, flip: left });
        }
        if (r.miss) this.dodge(); else if (lost > 0) this.float(h.x, h.y - 40, `-${gN(lost).toLocaleString('en-US')}`, '#ff6a5a', e.k === 'special' ? 13 : 10);
        if (s.hp <= 0) this.s.heroDie();
      };
      // a shot flies from the monster first (the room already waited for it to arrive: a quick bolt)
      if (e.k === 'shot') this.vfx.bolt(m.x, m.y - m.m.size * 0.45, h.x, h.y - 16, RANGED_COL[m.m.kind] ?? 0xc8a0ff, 0.8, 140, land, m.m.kind === 'skarcher' || m.m.kind === 'goblin');
      else land();
    } else if (e.t === 'mfx') {   // a boss's move everyone sees (the damage comes from the room as matk)
      const m = find(e.sid); if (!m || !m.alive) return;
      if (e.k === 'special') this.danger = { x: e.x, y: e.y, rx: 46 * 1.25, ry: 27.6 * 1.25, until: this.s.time.now + (m.wbg ? WB_SPECIAL_MS : 1100) };   // (🛡 AUTO steps out of the red circle — director 27 Nov)
      if (m.wbg) { this.wbFx(m, e); return; }   // (🌋 its own, bigger effects)
      if (e.k === 'special') {
        m.atkT = this.s.time.now + 600; if (hasAnim(m.m.key, 'special')) playAnim(m.sp, m.m.key, 'special', m.dir, false);
        const R = 46, warn = this.s.add.ellipse(e.x, e.y, R * 2, R * 1.2, 0xff2a2a, 0.18).setStrokeStyle(2, 0xff5a4a, 0.9).setDepth(2);
        this.s.tweens.add({ targets: warn, alpha: { from: 0.4, to: 1 }, duration: 200, yoyo: true, repeat: 2 });
        this.s.time.delayedCall(1100, () => {
          warn.destroy(); if (!m.alive) return; this.glowTex();
          if (hasFx2(`fx_${m.m.key}_special`)) fx2(this.s, `fx_${m.m.key}_special`, e.x, e.y + 6, 99953, m.m.key === 'bs3' ? 0.6 : 1);
          else playPfx(this.s, BOSS_FX[this.stage?.land.id ?? 'forest'], e.x, e.y + 6, { scale: 0.95, depth: 99953 });
          this.sparks(e.x, e.y - 6, 0xffa050, 14);
        });
      } else {   // the charge: it flares red, then rushes (the room moves it)
        setIdle(m.sp, m.m.key, m.dir); m.sp.setTint(0xff5a4a);
        this.s.tweens.add({ targets: m.sp, alpha: { from: 1, to: 0.75 }, duration: 110, yoyo: true, repeat: 1 });
        this.s.time.delayedCall(380, () => { if (m.alive) { m.sp.clearTint(); this.vfx.dust(m.x, m.y, 8, 22); } });
      }
    }
  }
  /** 🌋 the world boss's moves, drawn in code: the ground burst (a warning ring, then a violet-fire blast with a pillar of
   *  light and shock rings) and its run (a red flare, a roar, dust) */
  private wbFx(m: Mon, e: { k: string; x: number; y: number }) {
    const sc = this.s, h = sc.hero, low = gfx.low;
    if (e.k === 'special') {
      m.atkT = sc.time.now + 700; if (hasAnim(m.m.key, 'special')) playAnim(m.sp, m.m.key, 'special', m.dir, false);
      const R = 46, warn = sc.add.ellipse(e.x, e.y, R * 2, R * 1.2, 0xff2a2a, 0.16).setStrokeStyle(2, 0xff6a3a, 0.95).setDepth(2);
      const fill = sc.add.ellipse(e.x, e.y, 4, 2.4, 0xff4a2a, 0.35).setDepth(2.1);
      sc.tweens.add({ targets: fill, scaleX: R * 2 / 4, scaleY: R * 1.2 / 2.4, duration: WB_SPECIAL_MS - 50, ease: 'Quad.easeIn' });   // (fills up just as it goes off)
      sc.tweens.add({ targets: warn, alpha: { from: 0.45, to: 1 }, duration: 170, yoyo: true, repeat: 4 });
      sc.time.delayedCall(WB_SPECIAL_MS, () => {
        warn.destroy(); fill.destroy(); if (!m.alive) return; this.glowTex();
        const near = Math.hypot(h.x - e.x, h.y - e.y) < 260;
        if (near && !low) sc.cameras.main.shake(180, 0.006);
        sfx.bossRoar();
        const beam = sc.add.rectangle(e.x, e.y - 70, 26, 150, 0xc07aff, 0.55).setBlendMode(Phaser.BlendModes.ADD).setDepth(e.y + 2);
        const core = sc.add.rectangle(e.x, e.y - 70, 8, 150, 0xfff0d0, 0.9).setBlendMode(Phaser.BlendModes.ADD).setDepth(e.y + 3);
        sc.tweens.add({ targets: [beam, core], scaleX: { from: 1.6, to: 0 }, alpha: { from: 1, to: 0 }, duration: 520, ease: 'Quad.easeOut', onComplete: () => { beam.destroy(); core.destroy(); } });
        for (const [col, w, dl] of [[0xff6a3a, 3, 0], [0xc07aff, 2, 90], [0xffd08a, 1.5, 180]] as const) {
          const ring = sc.add.ellipse(e.x, e.y, 20, 12).setStrokeStyle(w, col, 1).setBlendMode(Phaser.BlendModes.ADD).setDepth(2.5);
          sc.tweens.add({ targets: ring, scaleX: 6.5, scaleY: 6.5, alpha: 0, duration: 650, delay: dl, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
        }
        const flash = sc.add.image(e.x, e.y - 8, 'fx_dot').setTint(0xff8a4a).setBlendMode(Phaser.BlendModes.ADD).setDepth(e.y + 4).setScale(5);
        sc.tweens.add({ targets: flash, scale: 9, alpha: 0, duration: 380, onComplete: () => flash.destroy() });
        this.sparks(e.x, e.y - 6, 0xffa050, low ? 10 : 22); if (!low) this.sparks(e.x, e.y - 10, 0xc07aff, 16);
        if (!low) for (let i = 0; i < 7; i++) {   // flying rocks
          const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 40, rk = sc.add.rectangle(e.x, e.y - 4, 3, 3, 0x3a2a3a).setDepth(e.y + 5);
          sc.tweens.add({ targets: rk, x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d * 0.6, duration: 420, ease: 'Quad.easeOut' });
          sc.tweens.add({ targets: rk, alpha: 0, delay: 300, duration: 200, onComplete: () => rk.destroy() });
        }
      });
    } else if (e.k === 'charge') {   // it runs off to a new spot
      setIdle(m.sp, m.m.key, m.dir); m.sp.setTint(0xff5a4a); sfx.bossRoar();
      if (!low) { const au = sc.add.image(m.x, m.y - 60, 'fx_dot').setTint(0xff3a2a).setBlendMode(Phaser.BlendModes.ADD).setDepth(m.y + 1).setScale(4); this.glowTex(); sc.tweens.add({ targets: au, scale: 8, alpha: 0, duration: 500, onComplete: () => au.destroy() }); }
      sc.tweens.add({ targets: m.sp, alpha: { from: 1, to: 0.75 }, duration: 110, yoyo: true, repeat: 1 });
      sc.time.delayedCall(WB_CHARGE_WIND, () => { if (m.alive) { m.sp.clearTint(); this.vfx.dust(m.x, m.y, 12, 30); } });
      if (Math.hypot(h.x - m.x, h.y - m.y) < 500) bus.emit(EV.TOAST, '🌋 ราชันย์กำลังย้ายจุด — ตามไป!', '#ffb08a');
    }
  }
  /** this game moves the monsters (host) or shows the host's (mirror) */
  setMirror(on: boolean) {
    if (on === this.mirror) return;
    this.mirror = on;
    if (on && this.solo) { for (const m of this.mons) if (!m.wb) m.local = true; }   // own monsters stay (the room sends only roaming bosses)
    else if (on) { for (const m of [...this.mons]) if (!m.local) this.dispose(m); this.pending = []; }   // the room's monsters come in its next list
    else for (const m of this.mons) { m.hx = m.x; m.hy = m.y; }                    // now mine to move; the map fills up as usual
  }
  /** the server made this monster golden: 5x HP, a gold aura, a little bigger */
  makeGolden(sid: number) {
    const m = this.mons.find(q => q.sid === sid); if (!m || !m.alive || m.elite) return;
    const sc = this.s, x = m.x, y = m.y; m.elite = true; m.hp *= 5; m.max *= 5;
    fx2(sc, 'fx_golden_spawn', x, y - 10, y + 1, 1.1); m.sp.setScale(1.2);
    const au = sc.add.image(x, y - m.m.size * 0.35, 'td_glow').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setDepth(y - 1).setScale(m.m.size / 40);
    sc.tweens.add({ targets: au, alpha: { from: 0.45, to: 1 }, scale: { from: m.m.size / 44, to: m.m.size / 34 }, duration: 700, yoyo: true, repeat: -1 });
    m.sp.setData('aura', au);
    const ea = fx2(sc, 'fx_elite_aura', x, y + 2, y + 1, m.m.size / 40); if (ea) m.sp.setData('aura2', ea);
  }
  /** sprite, shadow, aura, ring and HP bar where the monster is */
  place(m: Mon, angry: boolean) {
    {
      m.sp.setPosition(m.x, m.y).setDepth(m.y);
      (m.sp.getData('aura') as Phaser.GameObjects.Image | undefined)?.setPosition(m.x, m.y - m.m.size * 0.35).setDepth(m.y - 1);
      (m.sp.getData('aura2') as Phaser.GameObjects.Sprite | undefined)?.setPosition(m.x, m.y + 2).setDepth(m.y + 1);
      { const rg = m.sp.getData('ring') as Phaser.GameObjects.Sprite | undefined; if (rg) { rg.setPosition(m.x, m.y).setDepth(m.y - 3); if (!m.boss) rg.setAlpha(angry ? 0.95 : 0.4); } }
      (m.sp.getData('sh') as Phaser.GameObjects.Image | undefined)?.setPosition(m.x, m.y - 1);
      const ph = m.sp.getData('ph') as Phaser.GameObjects.Ellipse | undefined;
      if (ph) ph.setPosition(m.x, m.y - m.m.size * 0.3).setDepth(m.y);
      // (director 22 Nov: the bar sits just above the monster's real head — measured from its picture — never on it)
      const w = m.boss ? 60 : 22, top = (CH[m.m.key] ? m.y - headH(this.s, m.m.key) * m.sp.scaleY : m.y - m.m.size * (m.boss ? 0.95 : 0.85)) - 6;
      m.bar.clear().fillStyle(0x0b0f0c, 0.8).fillRect(m.x - w / 2 - 1, top - 1, w + 2, 4).fillStyle(m.boss ? 0xff4a3a : 0xd84a3a, 1).fillRect(m.x - w / 2, top, w * Math.max(0, m.hp / m.max), 2);
    }
  }
}
