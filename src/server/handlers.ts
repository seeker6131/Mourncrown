// ===== SERVER-SIDE GAME LOGIC =====
// Every action that changes something valuable (EXP, gold, items, diamonds, buildings, quests) is decided HERE.
// The client only sends a request ("I hit node 42", "buy hp_potion") and shows the answer.
// Today this module runs inside the game (net/client.ts calls it directly); when the server exists it runs there
// unchanged (no Phaser, pure rules) with the player's state loaded from the database, and the client copy is deleted.
// Rules here: never trust numbers from the client — only ids; check everything; random rolls happen here.
import { asnWelcome } from '../systems/assassin';
import { isTeamDng, tdIdx, tdOf, tdOpen, tdEnter, tdLeft, tdLoot, giveOrMail, tdBuy, tdBoxOpen, tdClear, tdScrollCheck, TD_SCROLL, tdBoughtThisWeek, TD_SHOP, TD_SHARD, TD_LV, type TdParty } from '../systems/teamDungeon';
import { eggDrop, eggKillWant, eggWbWant } from '../systems/eggEvent';
import { potUpgrade } from '../systems/potions';
import { sgRoll, sgSpark, sgView, skinWear, SKIN_OPEN, SKIN_EV, skinEvOn, sgSync } from '../systems/skinGacha';
import { ptPack, ptUse } from '../systems/petTrade';
import { upPassive, resetPoints, unlockFormPassive } from '../systems/passives';
import { useClassTicket } from '../systems/classTicket';
import { xmasOpen, XMAS_DROP, XMAS_ITEM, xmasQty } from '../systems/xmasTree';
import { upgMove } from '../systems/upgMove';
import { wpnConvert } from '../systems/wpnConvert';
import { gearFuse } from '../systems/gearFuse';
import { PVP, isPvp, PVP_LAND, dungeonHpK, HEAVEN, isHeaven, HEAVEN_LAND, heavenStage, HEAVEN_REQ, HEAVEN_MON, FPK, isFpk, FPK_LAND, fpkTier, isDivine, divIdx, DIV_LANDS, DIV_REQ_LV, SKY, isSky, SKY_CUR, skyLand } from '../world/stages';
import { paraView } from '../systems/paragon';
import { divMob, divK, OLD_DIV, divinePower, divMapOf, divPayK, divUp, DIV_PAY_MIN, DIV_HEART_K, GOD_DROP, GOD_OFF, sslWant, sslMobWant, godWeekTake, godPiece, godGear, forgeSlot, forgeCrown, skyOf, skyMaxTier, skyMob, skyBoss, skyReq, skyLoot, skyGold, SKY_LV, SKY_RUNS, SKY_NEED, SKY_MIN_MS, SKY_SECS } from '../systems/divine';
import { FPK_MON, FPK_BOSS_LOOT, FPK_NO_PAY, FPK_GATE } from '../systems/fpk';
import { PVP_REQ, PVP_FEE, PVP_GOLD, PVP_MON_HP, PVP_GATE, clearWarBag, warBag } from '../systems/pvp';
import { brRound } from '../systems/br';
import type { GameState, InvItem } from '../core/state';
import { DEV_TOOLS, WILD_ROOM_CAP, MAP_ROOM_CAP } from './config';
import { fillRooms, pickRoom } from '../systems/rooms';
import { startWar, warTick, warHit, warKill, warEnd, warDone } from '../systems/war';
import { buyMount, selectMount, grantMount, hasMount } from '../systems/mounts';
import { setCosmetic, setFox, setSnake, setFairy, setSquidPet, type CosKind } from '../systems/cosmetics';
import { foxHunt } from '../systems/foxPet';
import { paraSpend, paraReset, treeSpend, treeReset, type ParaKey } from '../systems/paragon';
import { offStart, offSettle, offCancel } from '../systems/offFarm';
import { SBOX_DROP, SBOX_DROP_HEAVEN, SBOX_BOSS_KILLER, SBOX_BOSS_HELP } from '../systems/secretBox';
import { ABYSS_LV, ABYSS_KILL, ABYSS_BOSS_HELP } from '../systems/abyss';
import { createChar, switchChar, buySlot, nameOk, giveToChar } from '../systems/chars';
import { fodderList, fuseBonus } from '../systems/fusion';
import { townBroken, plotTown } from '../systems/town';
import { raidFlag } from '../systems/townRaid';
import { DRAGON_BOUNTY, type MountId } from '../data/mounts';
import { bountyOf, markBounty, BOUNTY_HP, BOUNTY_SLOT } from '../systems/bounty';
import { MONSTERS, type MonsterKind } from '../data/monsters';
import { TOWER, TOWER_CUR, isTower, towerOf, towerMay, towerStage, towerLand, towerLandOld, towerLevel, towerBossFloor, towerCount, towerMinMs, TOWER_SECS, TOWER_TOP, towerGold, towerShards, towerBoxes, TOWER_OLD_UNTIL, towerOldCount, TOWER_TITLES, towerStart, towerMonthEnd } from '../systems/tower';
import { STAGES, WILD, PITS, stageOf, scaleStats, LANDS, DUNGEON, isDungeon, dungeonOpen, dungeonPick, dungeonToday, DUNGEON_NEED, DUNGEON_SECS, RAID, isRaid, RAID_LAND, isWbMap, isArena, type Land } from '../world/stages';
import { pickBase, makeGear, rollRarity, rollSetRarity, isGear } from '../systems/loot';
import { WB } from './mapSim';
import { LAND_SET } from '../data/sets';
import { titlesOf } from '../data/achievements';
import { wkMax } from '../systems/weekCount';
import { dayKey, dailyProgress, type DailyTask } from '../systems/daily';
import { potLeft, potBought } from '../systems/shopCap';
import { buyFAura, setFAura } from '../systems/fashionAura';
import { energy, gatherMult, huntMult, clampRes } from '../systems/economy';
import { applyKill, payOf } from '../systems/rewards';
import { gatherReward, brew, type Vein, brewMany } from '../systems/alchemy';
import { derive } from '../systems/stats';
import { addItem, countItem, removeItem, sellUid, sellJunk, tryUpgrade, dismantle, disBag, sellBag, sellPrice, equip, unequipUid, useItem } from '../systems/inventory';
import { dismantleYield, disMatch, autoDis, sellMatch, lootOptFrom } from '../systems/lootOpt';
import { luckyReady, setBlocked, LUCKY_TRY } from '../systems/luckySet';
import { spinWheel, openPick, WHEEL_OPEN } from '../systems/wheel';
import { spinDiamond, starTrade, DWHEEL_OPEN } from '../systems/diamondWheel';
import { spinWings, spinMounts, WSLOT_OPEN } from '../systems/wings';
import { rollMountDrop, GOLDEN_MOUNT, WB_MOUNT } from '../systems/mountDrop';
import { itemDef, SHOP_STOCK, SHOP_SHARD_DAILY, MAX_UPGRADE } from '../data/items';
import { build, upgrade, collect, craft, cook, tick as settleTick } from '../systems/settlement';
import {
  guildOf, homeOf, donate, upgradeVillage, collectVillage, setRole, simInvite, kick, defBuild, defUpgrade, defRepair, defRemove, createGuild, joinGuild,
  houseBuild, hireGuard, dismissGuard, sleep, wake, trophyPut, trophyTake, stashPut, stashTake, shopBuy as guildShopBuy, goals, goalProgress, guildTick, rivals,
  rivalStructs, canRaid, raidResult, devGuild, seasonClaim, bldRepair, houseRepair, setFlag, type Rival, type Wreck,
} from '../systems/guild';
import { RAID_SECS, REST_EXP, GUILD_BLD, type DefenseId, type GuildBld, type GuardType } from '../data/guild';
import { gainExp, expToNext } from '../systems/stats';
import { partyExpBonus, PNEAR_MS, HAM_EXP } from '../systems/party';
import { PASS_SEASON, PASS_FLAGS, passAdd, passClaim, passPlate, passOf, passOn } from '../systems/seasonPass';
import { upSkill, advanceClass, lastRefund, bonusSkillPt } from '../systems/stats';
import { adminForm } from '../systems/adminKit';
import { listItem, cancelListing } from '../systems/market';
import { buyDiamondItem, claimVipGift, grantVip, grantDiamonds, vipActive } from '../systems/premium';
import { claimTdQuest } from '../systems/tdQuests';
import { acceptQuest, completeQuest, onKill as questKill } from '../systems/quests';
import { eatSupplies, heroFed } from '../systems/supplies';
import { giveTestKit, testLevelUp } from '../systems/testKit';
import { invSize } from '../core/state';
import { tutPay, claimLogin } from '../systems/progress';
import { pstats, claimAch, setTitle } from '../data/achievements';
import { claimMail, readMail, deleteMail, addLootMail, type MailLoot } from '../systems/mail';
import type { BuildingId, MealId } from '../data/buildings';
import type { ClassId } from '../data/classes';
import { GEAR_SLOTS, type EquipSlot } from '../data/items';

/** admin: the director's test accounts (server/cf.json) skip the speed / damage checks — nobody else ever does */
export interface Ctx { now: number; rnd: () => number; admin?: boolean }
/** 🗼🕳 (llSJllSJ / BB 30 Nov: "the tower is still bugged" — probes: got 13 of 15, 8 of 15, dungeon 31 of 33) a kill made while
 *  the phone's connection was down never reaches the server, and neither did a monster that appeared then — the game only
 *  asks for the clear once every monster on ITS screen died. So the server takes the clear when it saw at least half of
 *  them; the time checks still hold, and the shortfall goes back with the answer (the game reports it: probes 'dng' with taken: 1). */
export const clearFloor = (need: number) => Math.ceil(need / 2);
/** potions a VIP can buy away from the shop */
const VIP_POTIONS = ['hp_potion', 'hp_potion_l', 'hp_potion_x', 'mp_potion', 'mp_potion_l', 'hp_potion_g', 'mp_potion_g'];
export type Refused = { refused: string };
const no = (why: string): Refused => ({ refused: why });

// ---- per-player anti-cheat memory (on the server this lives in the player's session) ----
interface Drop { id: string; qty: number; gear?: { rar?: number; aff?: { k: string; v: number }[]; set?: string }; until: number }
/** server-wide news (SL drops) — on the real server this goes to every connected player */
const news: { t: number; name: string; item: string; rar: number }[] = [];
/** the defense battle reports what burned (test op only — online the server runs the battle itself) */
const cleanWreck = (w?: Wreck): Wreck | undefined => {
  if (!w) return undefined;
  const b: Wreck['b'] = {}, k = (x: unknown) => Math.max(0, Math.min(1, Number(x) || 0));
  for (const t of Object.keys(w.b ?? {})) if (GUILD_BLD[t as GuildBld]) b[t as GuildBld] = k(w.b![t as GuildBld]);
  return { b, house: k(w.house) };
};
/** one player's server memory (spawns, drops, damage budget, map...): the game server keeps one per player and swaps it
 *  in before each action (useMem); handlers run synchronously, so this is safe even with many players in one process */
/** 👑 bounty lords' monster numbers start here (the game's own count never gets this far) */
export const BOUNTY_SID = 1_000_000_000;
/** 🛜 (director 10 Dec: "the game sends the result again until the net is back") a dungeon / tower / sky claim may come this
 *  late after its run (the server memory lost too); a lost answer is kept this long and given again, paid once */
export const CLAIM_GRACE = 10 * 60_000, LC_KEEP = 15 * 60_000;
export function newMem() { return { /** the map the game last ENTERED (a late kill pay can move `map` away while the hero already stands in the village) */ at: 0, /** monsters paid that this memory never saw (UNKNOWN_OK of them are fine: a map holds at most ~120) */ unk: 0, /** the first monster number registered since this memory began (older ones were spawned before a restart) */ sidLow: 0, /** forgotten monsters already paid (each counts once) */ forgot: new Map<number, number>(), /** the last kills' answers (a resend after a lost answer gets the same one back — shown, never paid twice) */ paidR: new Map<number, unknown>(), raid: null as null | { rival: Rival; start: number; hp: number }, drops: new Map<number, Drop>(), did: 1, /** 🗼 the tower floor being climbed */ sky: null as null | { t: number; start: number; sids: Set<number>; boss: boolean; /** rebuilt after the server's memory was lost mid-run: its kills are taken on trust */ trust?: boolean; /** the last kill the server saw (the clear's time: a claim sent late over a bad connection is not "over time") */ endT?: number }, tower: null as null | { f: number; start: number; kills: number; endT?: number; /** the floor's monsters seen dying (counted even when a kill's pay is refused) */ sids?: Set<number> }, dungeon: null as null | { li: number; start: number; kills: number; endT?: number; /** the dungeon monsters seen dying (counted even when a kill's pay is refused) */ sids?: Set<number> }, spawns: new Map<number, { key: string; elite: boolean; boss: boolean; bounty?: number; /** rolled by this server (not copied from the room) */ srv?: boolean }>(), sid: 1, dmg: 0, dmgT: 0, /** 🛡 (B1) when this hero first fought back as a defender */ foeT: 0, map: 0, /** when the game last said which map it entered (0 = not since this memory began) */ mapAt: 0, supAt: 0, nodes: new Map<number, { hits: number; until: number }>(), rate: new Map<string, number[]>(), /** 👥 party friends near (from the map room) and when it was said */ pnear: 0, pnearT: 0, /** 🔨 a hammer among the party near (the map room) */ pham: false, /** 🪽 the heaven room's level of the monster being paid (set only by the room's pay) */ roomLv: 0 }; }
export type Mem = ReturnType<typeof newMem>;
let mem: Mem = newMem();
export function useMem(m: Mem) { mem = m; }
/** too many requests of one kind per second = bot / speed hack */
function rateOk(key: string, perSec: number, now: number) {
  const q = (mem.rate.get(key) ?? []).filter(t => now - t < 1000); q.push(now); mem.rate.set(key, q); return q.length <= perSec;
}
/** damage budget: the hero can only deal so much damage per second (generous: crits, skills, area hits) */
function dpsOf(s: GameState) { const d = derive(s); return Math.max(d.atk, d.matk) * (1 + d.crit) * (1000 / d.attackInterval) * 2.5; }

/** 🎟 extra dungeon tickets a day: the 1st, 2nd, 3rd cost this much gold */
export const TICKET_PRICES = [3000, 6000, 10000];
function dungeonRuns(s: GameState, now: number) {
  const t = s as GameState & { dng?: { day: string; used: number; extra?: number } }, day = dayKey(now);
  if (t.dng?.day !== day) t.dng = { day, used: 0 };
  return Object.assign(t.dng, { max: (vipActive(s, now) ? 3 : 2) + (t.dng.extra ?? 0) + ((t.dng as { bonus?: number }).bonus ?? 0) }) as { day: string; used: number; max: number; extra?: number };   // (bonus: 🎟 dungeon tickets used today)
}

/** one roaming boss pays at most this share of the hero's level bar (no carrying new accounts up) */
/** 🕳 (director 9 Dec, player report: "the daily dungeon drops are poor") the dungeon chest's lowest rarity by the hero's level
 *  (secret, never shown): under Lv30 Super Rare · Lv30-59 SR, often Legend · Lv60+ Legend, rarely SL; the clear gold ×5 */
export const dngFloor = (lv: number, rnd: () => number) => lv >= 60 ? (rnd() < 0.01 ? 5 : 4) : lv >= 30 ? (rnd() < 0.35 ? 4 : 3) : 3;
export const DNG_GOLD_K = 5;
export const WB_EXP_CAP = 0.3;
/** a hero this many levels above a roaming boss is 'far above' it: what it pays then (never shown in the game) */
export const WB_OVER = 15, WB_DAY = 15, WB_HELP = 0.05, WB_HELP_MOUNT = 0.5, WB_LOW = { gold: 0.3, item: 0.4, mount: 0.15 };
/** 🩸 in Free PK this item was farmed here this visit (it is at stake: no selling / dismantling it away before walking out) */
const atStake = (s: GameState, uid: number) => mem.map === FPK && warBag(s).items.some(it => it.uid === uid || (it.uid === undefined && s.inventory.find(q => q.uid === uid)?.id === it.id));
/** monsters a fresh memory pays without having seen them spawn */
export const UNKNOWN_OK = 200;
/** (player report 13 Dec: "can't fuse — village only" while standing at the smelter) in the village: the server's map, or the
 *  last map the game entered (a roaming boss / room kill paid after walking home moves `mem.map` back to the farming map) */
const atHome = () => mem.map === 0 || mem.at === 0;
export const handlers = {
  /** entering a map (server remembers where the player is) */
  enterMap(s: GameState, a: { n: number; f?: number }, c: Ctx) {
    mem.spawns.clear(); mem.drops.clear(); mem.mapAt = c.now;
    { const t = s as { dng?: { run?: unknown } }; if (t.dng) delete t.dng.run; }   // (left the dungeon: its run is over)
    if (!isTower(a.n)) { const tw = (s as { tw?: { run?: unknown } }).tw; if (tw) delete tw.run; mem.tower = null; }
    if (!isSky(a.n)) { mem.sky = null; const sk = (s as { sky?: { run?: unknown } }).sky; if (sk) delete sk.run; }   // (☁ left the sky dungeon: its run is over)   // (🗼 left the tower: the floor's run is over)
    if (mem.map === FPK && a.n !== FPK) clearWarBag(s);   // (🩸 left Free PK alive — or fell to a monster: what was farmed there is safe now)
    if (a.n === 0) { mem.map = 0; heroFed(s); return { ok: true }; }   // home: the hero has eaten
    if (mem.map === PVP && a.n !== PVP) clearWarBag(s);   // (left the battlefield alive: what was farmed there is safe now)
    if (a.n === WILD) { mem.map = WILD; mem.nodes.clear(); return { ok: true }; }
    if (isPvp(a.n)) {   // ⚔ the battlefield: Lv40+, open hours, not right after a fall, an entry fee
      if (s.level < PVP_REQ) return no('level');
      // (⚔ team rounds — systems/br.ts: only in a round's lobby; the fee once per round, paid back if the round is called off)
      const r = brRound(c.now); if (PVP_GATE.closed || !r || r.phase !== 'lobby') return no('closed');   // (🚫 29 Nov: the battlefield is closed)   // (the admin too — director: the rules for everyone)
      const sv = s as GameState & { brPaid?: number }, rid = r.id;
      if (sv.brPaid === -rid) return no('out');   // (fell / called off in this round: not again)
      if (sv.brPaid !== rid) { if (s.gold < PVP_FEE) return no('gold'); s.gold -= PVP_FEE; sv.brPaid = rid; }
      if (mem.map !== PVP) clearWarBag(s);
      mem.map = PVP; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; return { ok: true };
    }
    if (isRaid(a.n)) { mem.map = RAID; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; return { ok: true }; }
    if (isFpk(a.n) && FPK_GATE.closed) return no('closed');   // (🚫 director 2 Dec: Free PK closed)
    if (isFpk(a.n)) { if (mem.map !== FPK) clearWarBag(s); mem.map = FPK; mem.supAt = c.now; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; return { ok: true }; }   // 🩸 Free PK (systems/fpk.ts): anyone, any level, any time, free
    if (isArena(a.n)) { mem.map = a.n; return { ok: true }; }   // ⚔ the Golden Temple free-for-all: anyone, any level, any time (no monsters: the room keeps the score)
    if (isWbMap(a.n)) { mem.map = a.n; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; return { ok: true }; }   // 🌋 the world boss's arena: anyone, any level (the room runs the boss; it is open only during the event)
    if (isSky(a.n)) {   // ☁ the sky dungeon (systems/divine.ts): Lv90+, a tier the stars have opened, 3 runs a day
      const t = Math.floor(Number((a as { t?: number }).t) || 0), sk = skyOf(s, c.now);
      if (s.level < SKY_LV && !c.admin) return no('level');
      if (t < 1 || t > skyMaxTier(paraView(s).lv)) return no('tier');
      // (🐞 Tom 4 Dec: a reconnect sends this again mid-run — it used a 2nd run and forgot the kills: the run goes on instead)
      const run0 = (sk as { run?: { t: number; at: number } }).run;
      if (run0 && run0.t === t && c.now - run0.at < (SKY_SECS + 30) * 1000) {
        if (!(mem.sky && mem.sky.t === t)) mem.sky = { t, start: run0.at, sids: new Set(), boss: false, trust: true };
        mem.map = SKY; mem.dmg = Math.max(mem.dmg, dpsOf(s) * 5); mem.dmgT = c.now;
        return { ok: true, t, left: SKY_RUNS - sk.used, again: true };
      }
      if (sk.used >= SKY_RUNS && !c.admin) return no('runs');
      sk.used++; sk.run = { t, at: c.now }; mem.map = SKY; mem.sky = { t, start: c.now, sids: new Set(), boss: false }; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now;
      return { ok: true, t, left: SKY_RUNS - sk.used };
    }
    if (isTeamDng(a.n)) {   // ⚔ the team dungeon: only through tdEnter (the party checked by the server), its run still open
      const t = tdOf(s, c.now); if (!t.cur || t.cur.n !== a.n || !tdOpen(t.cur, c.now)) return no('td');
      mem.map = a.n; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; return { ok: true };
    }
    if (isDivine(a.n)) { if (s.level < DIV_REQ_LV && !c.admin) return no('level'); mem.map = a.n; mem.supAt = c.now; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; return { ok: true }; }   // 🌑 the divine lands (Lv95+, the room runs the monsters)
    if (isHeaven(a.n) && s.level < HEAVEN_REQ && !c.admin) return no('level');   // (🔒 Lv30+ — director 23 Nov)
    if (isHeaven(a.n)) { mem.map = HEAVEN; mem.supAt = c.now; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; return { ok: true }; }   // 🪽 Fallen Heaven: any level (the room runs its monsters)   // ⚔ the village raid (the room runs it; anyone may come)
    if (isTower(a.n)) {   // 🗼 the tower (systems/tower.ts): the checkpoint or below, or the next floor right after a clear — any number of times
      const f = Math.floor(Number((a as { f?: number }).f) || 0); if (!towerMay(s, f, c.now)) return no('floor');
      const tw = towerOf(s, c.now); tw.run = { f, at: c.now }; delete tw.next;
      mem.map = TOWER; mem.tower = { f, start: c.now, kills: 0, sids: new Set() }; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now;
      return { ok: true, f };
    }
    if (isDungeon(a.n)) {   // daily dungeon: 2 runs a day (VIP 3), land by level
      const li = a.n - DUNGEON; if (!dungeonOpen(li, c.now)) return no('day');   // (📅 the land of the day — Saturday / Sunday any)
      const d = dungeonRuns(s, c.now); if (d.used >= d.max) return no('runs');
      d.used++; mem.map = a.n; mem.dungeon = { li, start: c.now, kills: 0, sids: new Set() }; (d as { run?: { li: number; at: number } }).run = { li, at: c.now }; delete (d as { lc?: unknown }).lc; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now;
      return { ok: true };
    }
    const st = STAGES[a.n - 1]; if (!st) return no('map');
    if (s.level < st.req && !(c.admin && (s as { tdUnlockAll?: boolean }).tdUnlockAll)) return no('level');
    mem.map = a.n; mem.supAt = c.now; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now;   // supplies are eaten while here (supplyTick), not paid at the gate
    const sv = s as unknown as { tdMaxMap?: number }; sv.tdMaxMap = Math.max(sv.tdMaxMap ?? 0, a.n);
    return { ok: true };
  },
  /** time on a monster map eats supplies (server clock; a long pause counts as at most 2 minutes) */
  supplyTick(s: GameState, _a: object, c: Ctx) {
    const n = mem.map; if (!n || n === WILD || isDungeon(n) || (!STAGES[n - 1] && !isHeaven(n) && !isDivine(n))) return { ate: 0, hungry: false, food: s.res.food };
    const ms = Math.min(120_000, c.now - (mem.supAt || c.now)); mem.supAt = c.now;
    return { ...eatSupplies(s, n, ms, c.now), food: s.res.food };
  },
  /** the server owns every spawn: it hands out an id and decides golden monsters (3%, never bosses / animals / the Deepwild) */
  /** today's wandering bounty boss for this player (board + announcements) */
  bountyInfo: (s: GameState, _a: object, c: Ctx) => bountyOf(s, c.now),
  /** on entering the bounty's map the server registers the lord (once per slot, while it is not dead) */
  bountySpawn(s: GameState, a: { n: number }, c: Ctx) {
    const b = bountyOf(s, c.now); if (b.killed || b.n !== a.n || mem.map !== a.n) return no('none');
    // (still registered — the game reloaded / came back to the map: hand back the same lord, same number)
    for (const [sid0, v] of mem.spawns) if (v.bounty === b.slot) return { sid: sid0, mob: b.mob, name: b.name, hp: BOUNTY_HP };
    // (player report 23 Nov: "no EXP from kills") its number is far from the game's own count: taken from that count it
    //  pushed every later monster's number one step on the server, and kills were refused as "another monster" until the map changed
    const sid = BOUNTY_SID + (b.slot % 1e8); mem.spawns.set(sid, { key: b.mob.key, elite: false, boss: false, bounty: b.slot, srv: true });
    (s as { bountySid?: { slot: number; sid: number; key: string } }).bountySid = { slot: b.slot, sid, key: b.mob.key };   // (kept in the save: the server's memory is wiped by a restart / sleep — a player lost a bounty that way)
    return { sid, mob: b.mob, name: b.name, hp: BOUNTY_HP };
  },
  /** (test crowd) another player took this monster: the spawn is gone, nobody here is paid */
  botKill: (_s: GameState, a: { sid: number }) => { mem.spawns.delete(a.sid); return { ok: true }; },
  /** (28 Nov — the server quota) many spawns / bot kills in one message: the game sends them as a batch about once a second
   *  (always before any other action, so a kill never arrives before its spawn) */
  spawns(s: GameState, a: { list?: { key: string; boss: boolean; animal?: boolean; sid?: number }[]; gone?: number[] }, c: Ctx) {
    for (const sid of (Array.isArray(a?.gone) ? a.gone : []).slice(0, 200)) mem.spawns.delete(Number(sid));
    const out: { sid: number; elite: boolean }[] = [];
    for (const x of (Array.isArray(a?.list) ? a.list : []).slice(0, 120)) { if (!x || typeof x.key !== 'string') continue; out.push(handlers.spawn(s, { key: x.key, boss: !!x.boss, animal: !!x.animal, sid: Number(x.sid) || undefined }, c)); }
    return { list: out };
  },
  spawn(_s: GameState, a: { key: string; boss: boolean; animal?: boolean; sid?: number }, c: Ctx) {
    if (mem.spawns.size > 400) mem.spawns.delete(mem.spawns.keys().next().value!);
    // (online the game names the number it already uses; the server keeps its count past it)
    // (the game's number is used even when the server holds it already — a number moved here never matched the game's again)
    const elite = !a.boss && !a.animal && mem.map !== WILD && !isTower(mem.map) && !(FPK_NO_PAY.on && isFpk(mem.map)) && c.rnd() < 0.03, sid = a.sid && a.sid > 0 && a.sid < BOUNTY_SID && mem.spawns.get(a.sid)?.bounty === undefined ? a.sid : mem.sid++;
    mem.sid = Math.max(mem.sid, sid + 1); if (!mem.sidLow) mem.sidLow = sid;
    mem.spawns.set(sid, { key: a.key, elite, boss: !!a.boss, srv: true }); mem.forgot.delete(sid); mem.paidR.delete(sid);   // (a new monster under a number used before — the game restarted its count)
    return { sid, elite };
  },
  /** (map room) a roaming boss died: gold / EXP by your share of the damage; items only for the one who struck it down —
   *  Rare and up (Super Rare sometimes, Legend / SL rarely; never Common / Uncommon). Rates are never shown in the game. */
  wbKill(s: GameState, a: { sid: number; key: string; kind: MonsterKind; lv: number; share: number; killer: boolean }, c: Ctx) {
    const n = mem.map; if (!n || n === WILD || isDungeon(n) || (!STAGES[n - 1] && !isHeaven(n) && !isFpk(n) && !isDivine(n))) return no('map');
    const L = isDivine(n) ? (DIV_LANDS[divIdx(n)].boss!.key === a.key && DIV_LANDS[divIdx(n)].boss!.kind === a.kind ? DIV_LANDS[divIdx(n)] : null) : isHeaven(n) ? (HEAVEN_LAND.boss.key === a.key && HEAVEN_LAND.boss.kind === a.kind ? HEAVEN_LAND : null) : LANDS.find(l => l.boss.key === a.key && l.boss.kind === a.kind), base = MONSTERS[a.kind]; if (!L || !base) return no('kind');   // (🪽 Fallen Heaven: its own boss every 10 minutes)
    if (!rateOk('wb', 3, c.now)) return no('rate');
    const lv = Math.max(1, Math.min(isDivine(n) ? 140 : 100, Math.round(Number(a.lv) || 1))), share = Math.max(0, Math.min(1, Number(a.share) || 0)), st = scaleStats(base, lv, true), dps = dpsOf(s) * (isDivine(n) ? divK(divinePower(s), divMapOf(n)!.req) : isSky(n) ? divK(divinePower(s), skyReq(SKY_CUR.t), OLD_DIV) : 1);   // (🌑 divine power multiplies the damage there — the same K the game and the room use)
    mem.dmg = Math.min(dps * 20 * 8, mem.dmg + (c.now - mem.dmgT) / 1000 * dps * 8); mem.dmgT = c.now;
    const part = isFpk(n) || isDivine(n) ? 0 : st.hp * WB.hp * share * 0.5;   // (🌑 divine boss: the room capped every hit by the hero's divine power)   // (lenient: the room already capped every hit — 🩸 Free PK's boss is a fixed Lv90 whatever the heroes' level: the room's cap alone)
    if (!c.admin && mem.dmg < part) return no('dps');
    mem.dmg = Math.max(0, mem.dmg - part);
    if (FPK_NO_PAY.on && isFpk(n)) return { sboxWant: 0, daily: [], skillPt: 0, elite: false, gold: 0, exp: 0, levels: 0, wood: 0, stone: 0, food: 0, mats: [] as { id: string; qty: number }[], gear: [] as { id: string; rar: number }[], cleared: false, drops: [] as { did: number; id: string; qty: number; rar: number; set?: string }[], restExp: 0, wb: { killer: !!a.killer, share }, mount: null as ReturnType<typeof rollMountDrop> };   // (🧪 Free PK: damage tests only — systems/fpk.ts FPK_NO_PAY)
    const d = derive(s), vip = ((s as GameState & { vipUntil?: number }).vipUntil ?? 0) > c.now;
    // (player report 15 Nov: new accounts carried to Lv30 in half an hour by a high-level friend's roaming bosses) the pay is
    //  worked out at the level of the boss or of the hero +5, whichever is lower, and one boss gives at most 30% of a level
    const est = s.level + 5 < lv ? scaleStats(base, s.level + 5, true) : st;
    // (23 Nov: a Lv38 hopped from map to map taking every low map's roaming boss — players thought it a cheat, and the new
    //  players there never got one) a hero far above the boss gets little from it: less gold, plain gear, rarely a mount
    // (and a hero who already had today's share of roaming bosses: the same small pay — never shown in the game)
    const wd = s as GameState & { wbDay?: { day: string; n: number } }, today = dayKey(c.now); if (wd.wbDay?.day !== today) wd.wbDay = { day: today, n: 0 }; wd.wbDay.n++;
    const low = !isHeaven(n) && !isDivine(n) && (s.level - lv >= WB_OVER || wd.wbDay.n > WB_DAY);
    const gold = Math.round((est.gold[0] + est.gold[1]) / 2 * 10 * share * (vip ? 1.3 : 1) * (low ? WB_LOW.gold : 1)), exp = Math.min(Math.round(est.exp * 8 * d.expBonus * share), Math.round(expToNext(s.level) * WB_EXP_CAP));
    s.gold += gold; const levels = gainExp(s, exp); if (isFpk(n) && gold) warBag(s).gold += gold;   // (🩸 Free PK: at stake like any gold farmed there)
    const drops: { did: number; id: string; qty: number; rar: number; set?: string }[] = [], gear: { id: string; rar: number }[] = [];
    // (director 23 Nov: "everyone may hit it") not only the one who strikes it down: every hero who did 5%+ rolls an item
    const dvb = isDivine(n), killer = !!a.killer && !dvb;   // (🌑 a divine boss: the last hit counts for nothing — everything by the share, director 4 Dec)
    const helper = !killer && share >= WB_HELP;
    if ((killer || helper) && (!low || c.rnd() < WB_LOW.item)) for (let k = 0, cnt = killer && !low && c.rnd() < 0.35 ? 2 : 1; k < cnt; k++) {
      const r = c.rnd(), fp = isFpk(n), rar = low ? 2 : r < (fp ? FPK_BOSS_LOOT.sl : 0.02) ? 5 : r < (fp ? FPK_BOSS_LOOT.l : 0.06) ? 4 : r < 0.3 ? 3 : 2, slot = GEAR_SLOTS[Math.floor(c.rnd() * GEAR_SLOTS.length)];   // (🩸 Free PK's boss: better odds)
      const b = pickBase(c.rnd, rar, s.cls, slot), g = makeGear(c.rnd, b.id), did = mem.did++;
      mem.drops.set(did, { id: b.id, qty: 1, gear: g, until: c.now + 120000 }); drops.push({ did, id: b.id, qty: 1, rar: g.rar ?? b.rarity }); gear.push({ id: b.id, rar: g.rar ?? b.rarity });
    }
    // 🩸 Free PK's boss: a set piece — for sure to the one who strikes it down, now and then to a helper (5%+); the set of the land
    //  of the hero's own level (systems/fpk.ts FPK_BOSS_LOOT)
    if (isFpk(n) && !low && ((a.killer && c.rnd() < FPK_BOSS_LOOT.setKill) || (helper && c.rnd() < FPK_BOSS_LOOT.setHelp))) {
      const t = fpkTier(s.level), setId = setBlocked(s, c.now) ? undefined : LAND_SET[L.id];   // (director 2 Dec: "whichever boss, its own set" — the boss of each land comes in turn)
      if (setId) { const rar = Math.max(3, Math.min(5, rollSetRarity(c.rnd, t * 3, 3))), b = pickBase(c.rnd, rar, s.cls), g = { ...makeGear(c.rnd, b.id, rar), set: setId }, did = mem.did++;
        mem.drops.set(did, { id: b.id, qty: 1, gear: g, until: c.now + 120000 }); drops.push({ did, id: b.id, qty: 1, rar: g.rar ?? b.rarity, set: setId }); gear.push({ id: b.id, rar: g.rar ?? b.rarity }); }
    }
    // 💠 the Fallen Heaven's boss: an abyss crystal for a Lv100+ hero (always the one who strikes it down; helpers sometimes)
    if (isHeaven(n) && s.level >= ABYSS_LV && (a.killer || (share >= 0.05 && c.rnd() < ABYSS_BOSS_HELP))) { const did = mem.did++; mem.drops.set(did, { id: 'abyss_shard', qty: 1, until: c.now + 120000 }); drops.push({ did, id: 'abyss_shard', qty: 1, rar: itemDef('abyss_shard').rarity }); }
    // ❤ a divine boss: a god heart for the one who strikes it down, a quarter chance for a helper with 5%+ (systems/divine.ts)
    if (dvb && share >= DIV_PAY_MIN && c.rnd() < share * DIV_HEART_K) { const did = mem.did++; mem.drops.set(did, { id: 'mat_godheart', qty: 1, until: c.now + 120000 }); drops.push({ did, id: 'mat_godheart', qty: 1, rar: itemDef('mat_godheart').rarity }); }
    // ⚜ a GOD Set piece: now and then for the one who strikes the divine boss down, rarely for a helper with 5%+ (systems/divine.ts GOD_DROP)
    if (!GOD_OFF && dvb && share >= DIV_PAY_MIN && c.rnd() < GOD_DROP.boss * share && godWeekTake(s, c.now)) { const id = godPiece(s, c.rnd), g = godGear(c.rnd, id), did = mem.did++; mem.drops.set(did, { id, qty: 1, gear: g, until: c.now + 120000 }); drops.push({ did, id, qty: 1, rar: 5, set: 'divine' }); gear.push({ id, rar: 5 }); }
    // 🌈 SSL: a small chance for a hero with a real share — D1 then hands out one of the week's few (server/worker.ts sslGrant)
    const sslTry = dvb && share >= DIV_PAY_MIN && sslWant(s, n, share, c.rnd, c.now) ? n : 0;
    if (isDivine(n) && share >= 0.02) { const q = 2 + Math.floor(share * 10), did = mem.did++; mem.drops.set(did, { id: 'mat_feather', qty: q, until: c.now + 120000 }); drops.push({ did, id: 'mat_feather', qty: q, rar: itemDef('mat_feather').rarity }); }
    // 🎁 Secret Boxes from the Fallen Heaven's boss: the one who strikes it down a few, helpers maybe one (systems/secretBox.ts)
    const sboxWant = dvb ? (share >= DIV_PAY_MIN ? Math.floor(SBOX_BOSS_KILLER * share) + (c.rnd() < SBOX_BOSS_KILLER * share % 1 ? 1 : 0) : 0) : isHeaven(n) ? (a.killer ? SBOX_BOSS_KILLER : share >= 0.05 && c.rnd() < SBOX_BOSS_HELP ? 1 : 0) : (a.killer && !low && c.rnd() < (isFpk(n) ? FPK_BOSS_LOOT.sbox : 0.25) ? 1 : 0);   // (other maps' roaming bosses: now and then one)   // (the daily allowance decides: Player.sboxGrant)
    // 🐎 a mount now and then (director 16 Nov: a fair rate) — the one who strikes it down, helpers by their share
    const mount = rollMountDrop(s, c.rnd, isFpk(n) ? FPK_BOSS_LOOT.mount : WB_MOUNT, (killer ? 1 : dvb ? share : helper ? WB_HELP_MOUNT : share) * (low ? WB_LOW.mount : 1));
    pstats(s).kills++;
    // the first roaming boss you help beat on each map: +1 skill point (took over from the land bosses)
    let skillPt = 0; { const bf = ((s as { bossFirst?: number[] }).bossFirst ??= []); if (!bf.includes(n)) { bf.push(n); bonusSkillPt(s); skillPt = 1; } }
    passAdd(s, PASS_SEASON, 'wb', c.now);   // (🎟)
    const eggs = eggDrop(s, eggWbWant(!!a.killer, share), c.now);   // (🥚 systems/eggEvent.ts)
    const daily = [...dailyProgress(s, 'kill', 1, c.now), ...dailyProgress(s, 'boss', 1, c.now)];
    return { eggs, sboxWant, sslTry, daily, skillPt, elite: false, gold, exp, levels, wood: 0, stone: 0, food: 0, mats: [] as { id: string; qty: number }[], gear, cleared: false, drops, restExp: 0, wb: { killer: !!a.killer, share }, mount };
  },
  /** a monster / animal died — the server checks it can live on this map and that the hero could deal that much damage */
  /** (shared map) a monster the room's host spawned: known here too, so its kill can be paid */
  // (18 Nov audit) the game cannot say a monster is golden: only the server's own roll (spawn) makes one — a faked golden
  // monster paid 5x gold, 3x EXP, a sure gear drop and now and then a mount
  mirror(_s: GameState, a: { sid: number; key: string; boss: boolean; elite: boolean }) { if (mem.spawns.has(a.sid)) return { ok: true }; mem.spawns.set(a.sid, { key: a.key, elite: false, boss: !!a.boss }); mem.sid = Math.max(mem.sid, a.sid + 1); return { ok: true }; },   // (new spawns never reuse a mirrored number)
  kill(s: GameState, a: { sid: number; kind: MonsterKind; key: string; name: string; size: number; boss: boolean; share?: number; n?: number; c?: number }, c: Ctx) {
    // the server's memory of this player (map, spawned monsters) is lost whenever its object sleeps or the server restarts:
    // the game names the map it is on — taken when the hero's level may be there (a farming map or the Deepwild; never a dungeon)
    if (!mem.map && a.n && (a.n === WILD || isHeaven(a.n) || isFpk(a.n) || (isDivine(a.n) && s.level >= DIV_REQ_LV) || (STAGES[a.n - 1] && s.level >= STAGES[a.n - 1].req))) { mem.map = a.n; mem.dmg = dpsOf(s) * 20; mem.dmgT = c.now; }   // (a fresh memory: 20 s of the hero's damage — the kill in progress when it was lost is paid)
    // (30 Nov) …and the tower / a dungeon the save says is being run right now (its floor / run then counts on trust at the clear)
    if (!mem.map && a.n && ((isTower(a.n) && (() => { const r = towerOf(s, c.now).run; return !!r && c.now - r.at < (TOWER_SECS + 30) * 1000; })()) || (isDungeon(a.n) && (() => { const r = (s as { dng?: { run?: { li: number; at: number } } }).dng?.run; return !!r && r.li === a.n - DUNGEON && c.now - r.at < (DUNGEON_SECS + 30) * 1000; })()))) { mem.map = a.n; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; }
    // (director 2 Dec: "no 'server refused' for normal play — 100%") the game is on another map than the server remembers (an
    //  entry whose answer was lost, a restart): the map the game names is taken when the hero may be there (the damage budget still caps the pay)
    if (a.n && mem.map !== a.n && !isDungeon(a.n) && !isTower(a.n) && !isPvp(a.n) && (a.n === WILD || isHeaven(a.n) || isFpk(a.n) || (isDivine(a.n) && s.level >= DIV_REQ_LV) || (STAGES[a.n - 1] && s.level >= STAGES[a.n - 1].req))) { if (!mem.map) { mem.dmg = dpsOf(s) * 20; mem.dmgT = c.now; } mem.map = a.n; }
    const n = mem.map, base = MONSTERS[a.kind]; if (!n || !base) return no('map');
    // a monster spawned before this memory began (forgotten in a restart) counts as a plain one, once — never golden or a
    // boss; numbers from after the restart must have been registered (an invented / replayed kill is refused)
    // (player report 19 Nov: "kills not paid, about 70%") the server's list of this hero's monsters is lost more often than
    // thought (its object restarts, the same account open on a second device clears it on map entry): a plain monster the
    // server does not know is paid as a plain one, ONCE (every paid number is remembered) — never golden, never a boss;
    // the damage budget and the kill rate below still cap what can be earned
    // (player report 28 Nov: "some monsters give no EXP / gold" — 10-15% of kills refused 'paid') a number paid before is a
    //  resend only when it comes back within a minute (the game asks again 8-11 s after a lost answer): that gets the same
    //  answer back (shown once, paid once). Later it is a NEW monster under an old number — the game restarts its count on a
    //  reload, and the monsters made before the connection opened never reached the server — paid as a plain one
    const paidAt = !mem.spawns.has(a.sid) ? mem.forgot.get(a.sid) : undefined;
    if (paidAt !== undefined && c.now - paidAt < 60000) { const r0 = mem.paidR.get(a.sid); return r0 ? Object.assign({}, r0 as object, { again: true }) as never : no('paid'); }
    // (a number near the newest the server saw: spawns made while the connection was down never reached it — 20 Nov logs)
    const old = !mem.spawns.has(a.sid) && !a.boss && !isDungeon(n) && !isTower(n) && !isSky(n) && a.sid > 0 && a.sid < BOUNTY_SID && (mem.unk < UNKNOWN_OK || !mem.sidLow || a.sid < mem.sidLow || a.sid < mem.sid + 200);   // (director 2 Dec: no refusal in normal play — the server's list is lost on every deploy: the first UNKNOWN_OK numbers it never saw are paid as plain ones, once; then only numbers near its own)
    // the bounty lord registered before a restart: the save remembers it (player report 14 Nov: killed it, got nothing)
    const bs = (s as { bountySid?: { slot: number; sid: number; key: string } }).bountySid;
    const savedBounty = !mem.spawns.has(a.sid) && bs && bs.sid === a.sid && bs.key === a.key && !a.boss && Math.floor(c.now / BOUNTY_SLOT) - bs.slot <= 1 && (s as { bounty?: { slot: number } }).bounty?.slot !== bs.slot
      ? { key: a.key, elite: false, boss: false, bounty: bs.slot } : undefined;
    let sp = mem.spawns.get(a.sid) ?? savedBounty ?? (old ? { key: a.key, elite: false, boss: false } as { key: string; elite: boolean; boss: boolean; bounty?: number } : undefined);
    if (!sp) {   // (🐞 Methee 5 Dec: a strong hero kills before the spawn reaches the server — the sky run still counts the kill, its pay refused)
      if (isSky(n) && mem.sky) { const L = skyLand(mem.sky.t); if (!base.animal && [...L.mobs, L.boss].some(m => m.kind === a.kind && m.key === a.key && (m === L.boss) === a.boss)) { mem.sky.sids.add(a.sid); mem.sky.endT = c.now; if (a.boss) mem.sky.boss = true; } }
      return no('spawn');
    }
    if (old && !mem.spawns.has(a.sid)) mem.unk++;
    // (registered as another monster) — a plain one left over from before a reload (its number reused by a monster that
    //  never reached the server: 28 Nov, 69 of 300 kills refused) is taken as a plain one of the kind named (checked below)
    if (sp.key !== a.key || sp.boss !== a.boss) { if (a.boss || sp.boss || sp.bounty !== undefined || isDungeon(n) || isTower(n) || isSky(n)) return no('spawnkey'); sp = { key: a.key, elite: false, boss: false }; }
    if (n === WILD) { if (!base.animal) return no('kind'); }
    else if (isTower(n)) {   // 🗼 the floor's own monsters (a boss only on a boss floor); the floor counts its kills
      const tf = mem.tower?.f ?? towerOf(s, c.now).run?.f; if (!tf) return no('map');
      const ok = (L: Land) => [...L.mobs, ...(towerBossFloor(tf) ? [L.boss] : [])].some(m => m.kind === a.kind && m.key === a.key && (m.key === L.boss.key) === a.boss);
      if (base.animal || !(ok(towerLand(tf)) || (c.now < TOWER_OLD_UNTIL && ok(towerLandOld(tf))))) return no('kind');
      TOWER_CUR.f = tf; if (mem.tower) { mem.tower.endT = c.now; (mem.tower.sids ??= new Set()).add(a.sid); mem.tower.kills = Math.max(mem.tower.kills, mem.tower.sids.size); }   // (StormWizard 29 Nov: one kill short — a floor counts every monster that really died, its pay checked after)
    }
    else if (isDungeon(n)) { const L = LANDS[n - DUNGEON]; if (base.animal || ![...L.mobs, L.boss].some(m => m.kind === a.kind && m.key === a.key && (m === L.boss) === a.boss)) return no('kind'); mem.dungeon?.sids?.add(a.sid); if (mem.dungeon) mem.dungeon.endT = c.now; }   // (the wave counts even when this kill's pay is refused below: area skills drop a whole wave at once)
    else if (isRaid(n)) { if (base.animal || !RAID_LAND.mobs.some(m => m.kind === a.kind && m.key === a.key) || a.boss) return no('kind'); }
    else if (isHeaven(n)) { if (base.animal || ![...HEAVEN_LAND.mobs, HEAVEN_LAND.boss].some(m => m.kind === a.kind && m.key === a.key && (m === HEAVEN_LAND.boss) === a.boss)) return no('kind'); }
    else if (isSky(n)) {   // ☁ the tier's own monsters and boss; the run counts them
      if (!mem.sky) return no('map'); SKY_CUR.t = mem.sky.t; const L = skyLand(mem.sky.t);
      if (base.animal || ![...L.mobs, L.boss].some(m => m.kind === a.kind && m.key === a.key && (m === L.boss) === a.boss)) return no('kind');
      mem.sky.sids.add(a.sid); mem.sky.endT = c.now; if (a.boss) mem.sky.boss = true;
    }
    else if (isDivine(n)) { const L = DIV_LANDS[divIdx(n)]; if (base.animal || a.boss || !L.mobs.some(m => m.kind === a.kind && m.key === a.key)) return no('kind'); }   // 🌑 (its boss is paid through wbKill)
    else if (isFpk(n)) { if (base.animal || a.boss || !FPK_LAND.mobs.some(m => m.kind === a.kind && m.key === a.key)) return no('kind'); }   // 🩸 Free PK: its own monsters, no boss
    else if (isPvp(n)) {
      if (base.animal || !PVP_LAND.mobs.some(m => m.kind === a.kind && m.key === a.key) || a.boss) return no('kind');
      // (⚔ team round: monsters pay only during the fight, and only to a hero still in it — not in the lobby, not after a
      //  fall / a called-off round / the end: director 15 Nov, people left and came back to farm)
      const r = brRound(c.now); if (!r || r.phase !== 'fight' || (s as GameState & { brPaid?: number }).brPaid !== r.id) return no('round');
    }
    else { const L = STAGES[n - 1].land; if (base.animal || ![...L.mobs, ...(STAGES[n - 1].boss ? [L.boss] : [])].some(m => m.kind === a.kind && m.key === a.key && (m === L.boss) === a.boss)) return no('kind'); }
    if (!rateOk('kill', 25, c.now)) return no('rate');   // area skills can drop a whole pack at once (pay only: the tower floor / dungeon count above already has it)
    const st = isHeaven(n) && mem.roomLv ? heavenStage(mem.roomLv) : stageOf(n, s.level), hp = isSky(n) ? (a.boss ? skyBoss(SKY_CUR.t) : skyMob(SKY_CUR.t)).hp : isDivine(n) ? divMob(n, sp.elite)!.hp : (isHeaven(n) ? HEAVEN_MON.hp : 1) * scaleStats(base, st.level, a.boss).hp * (sp.elite ? 5 : sp.bounty !== undefined ? BOUNTY_HP : 1) * (isPvp(n) ? PVP_MON_HP : isFpk(n) ? FPK_MON.hp : 1) * (isDungeon(n) && !a.boss ? dungeonHpK(st.level) : 1), dps = dpsOf(s) * (isDivine(n) ? divK(divinePower(s), divMapOf(n)!.req) : isSky(n) ? divK(divinePower(s), skyReq(SKY_CUR.t), OLD_DIV) : 1);   // (⚜ 4 Dec: divine power multiplies the damage there — the budget too)
    mem.dmg = Math.min(dps * 20 * 8, mem.dmg + (c.now - mem.dmgT) / 1000 * dps * 8); mem.dmgT = c.now;
    const part = hp * Math.max(0.5, Math.min(1, Number(a.share) || 1));   // (18 Nov audit: the game names its share — it was a way to pay a whole kill for 3% of the damage; the room's shared kills are paid by the room)
    if (!c.admin && mem.dmg < part) return no('dps');
    { const sv = s as GameState & { tdCasts?: number }, nc = Math.max(0, Math.min(10, Math.floor(Number(a.c) || 0))); if (nc) sv.tdCasts = (sv.tdCasts ?? 0) + nc; }   // skills cast since the last kill (the quest counts them; casting runs on the device)
    mem.dmg = Math.max(0, mem.dmg - part); mem.spawns.delete(a.sid); mem.forgot.delete(a.sid); mem.forgot.set(a.sid, c.now); if (mem.forgot.size > 5000) mem.forgot.delete(mem.forgot.keys().next().value!);   // (every paid number: a resent / replayed kill pays nothing)
    if (FPK_NO_PAY.on && isFpk(n)) { const z = { elite: false, gold: 0, exp: 0, levels: 0, wood: 0, stone: 0, food: 0, mats: [] as { id: string; qty: number }[], gear: [] as { id: string; rar: number; set?: string }[], cleared: false } as ReturnType<typeof applyKill>, out = { ...z, drops: [] as { did: number; id: string; qty: number; rar: number; set?: string }[], restExp: 0, partyExp: 0, daily: [] as DailyTask[] }; mem.paidR.set(a.sid, out); if (mem.paidR.size > 40) mem.paidR.delete(mem.paidR.keys().next().value!); return out; }   // (🧪 Free PK: damage tests only — nothing paid, nothing counted: systems/fpk.ts FPK_NO_PAY)
    // loot falls on the ground (server keeps it): the first player to reach it picks it up
    const drops: { did: number; id: string; qty: number; rar: number; set?: string }[] = [];
    const give = (id: string, qty: number, gear?: Drop['gear']) => { const did = mem.did++; mem.drops.set(did, { id, qty, gear, until: c.now + 60000 }); drops.push({ did, id, qty, rar: gear?.rar ?? itemDef(id).rarity, set: gear?.set }); return true; };
    // (the slot of the spawn, not of now: a fight that runs past the 20-minute mark still pays — once per slot)
    const bounty = sp.bounty !== undefined && Math.floor(c.now / BOUNTY_SLOT) - sp.bounty <= 1 && (s as { bounty?: { slot: number } }).bounty?.slot !== sp.bounty;
    // 🗼 (director 28 Nov: "the tower is for racing up the boards — not a place to farm levels") its monsters give no EXP, no
    //  gold, no drops; the tower pays with its floor rewards and the weekly board
    const r = isTower(n) ? (() => { const g = 0; return { elite: false, gold: g, exp: 0, levels: 0, wood: 0, stone: 0, food: 0, mats: [] as { id: string; qty: number }[], gear: [] as { id: string; rar: number; set?: string }[], cleared: false } as ReturnType<typeof applyKill>; })()
      : applyKill(s, n, { key: a.key, kind: a.kind, name: a.name, size: a.size }, a.boss || bounty, a.boss && !isDungeon(n) && !isTower(n), c.rnd, sp.elite, give, isHeaven(n) || isTower(n) || isDivine(n) || isSky(n) ? st.level : 0);   // (🗼 the tower pays at the floor's level)   // (🪽 heaven: paid at the room's level)
    // the first time you beat a map's boss: +1 skill point (once per map)
    if (a.boss && n !== WILD && !isDungeon(n) && !isTower(n)) { const bf = ((s as { bossFirst?: number[] }).bossFirst ??= []); if (!bf.includes(n)) { bf.push(n); bonusSkillPt(s); (r as { skillPt?: number }).skillPt = 1; } }
    if (bounty) {
      const b = bountyOf(s, sp.bounty! * BOUNTY_SLOT + 1); s.gold += b.gold; give('ancient_core', 1); markBounty(s, sp.bounty!); delete (s as { bountySid?: unknown }).bountySid;
      const dragon = !hasMount(s, 'dragon') && c.rnd() < DRAGON_BOUNTY && grantMount(s, 'dragon');   // the limited dragon: very rare, never shown as a rate
      (r as { bounty?: { gold: number; name: string; dragon?: boolean } }).bounty = { gold: b.gold, name: b.name, dragon };
    }
    // 🐎 a golden monster may carry a mount (director 16 Nov)
    if (sp.elite && !isPvp(n)) { const md = rollMountDrop(s, c.rnd, GOLDEN_MOUNT); if (md) (r as { mount?: unknown }).mount = md; }
    if (isPvp(n) && r.gold) { const extra = r.gold * (PVP_GOLD - 1); s.gold += extra; r.gold += extra; warBag(s).gold += r.gold; }   // (⚔ gold x2 here — and it is at stake until you leave)
    if (isFpk(n) && r.gold) warBag(s).gold += r.gold;   // (🩸 Free PK: the gold farmed here is at stake until you leave)
    if (isDungeon(n) && mem.dungeon) mem.dungeon.kills++;
    if (base.animal) {   // meat and hides follow the daily hunting energy
      const hm = huntMult(s, c.now); energy(s, c.now).hunt++;
      const cut = r.food - Math.round(r.food * hm); s.res.food -= cut; r.food -= cut;
      if (hm < 1) for (let i = drops.length - 1; i >= 0; i--) if (c.rnd() > hm) { mem.drops.delete(drops[i].did); drops.splice(i, 1); }
    }
    const ps = pstats(s); if (base.animal) ps.animals++; else { ps.kills++; ps.kinds[a.kind] = (ps.kinds[a.kind] ?? 0) + 1; if (sp.elite) ps.golden++; }
    // rested in your own bed: extra EXP for a number of kills (docs/GUILD_WAR.md 5)
    let restExp = 0; const hm0 = homeOf(s);
    if (!base.animal && hm0.rest > 0 && r.exp > 0) { restExp = Math.round(r.exp * REST_EXP / 100); hm0.rest--; r.levels += gainExp(s, restExp); }
    // 👥 party friends near (the map room counts them from real positions): extra EXP on your own kill — nobody else's loot
    let partyExp = 0;
    if (!base.animal && r.exp > 0 && mem.pnear > 0 && !isFpk(n) && c.now - mem.pnearT < PNEAR_MS) { partyExp = Math.round(r.exp * (partyExpBonus(mem.pnear) + (mem.pham ? HAM_EXP : 0)) / 100); r.levels += gainExp(s, partyExp); }
    goalProgress(s, base.animal ? 'animal' : 'kill', 1, c.now);
    if (!base.animal) passAdd(s, PASS_SEASON, 'kill', c.now);   // (🎟 season pass points)
    if (isHeaven(n) && s.level >= ABYSS_LV && c.rnd() < ABYSS_KILL) give('abyss_shard', 1);
    if (isDivine(n) && !base.animal && c.rnd() < divMapOf(n)!.feather * (sp.elite ? 5 : 1) * divPayK(divinePower(s), n) * divUp(n)) { give('mat_feather', 1); r.mats.push({ id: 'mat_feather', qty: 1 }); }   // 🪶 (systems/divine.ts)   // (💠 Fallen Heaven, Lv100+)
    if (!base.animal && !isPvp(n) && !isTower(n) && c.rnd() < (isHeaven(n) ? SBOX_DROP_HEAVEN : SBOX_DROP) * payOf(n, !!a.boss)) (r as { sboxWant?: number }).sboxWant = 1;   // (🎁 a Secret Box now and then on any monster map — the server's daily total decides: Player.sboxGrant)
    if (!base.animal && !isPvp(n) && !isTower(n)) { const e = eggDrop(s, eggKillWant(c.rnd, !!a.boss, !!sp.elite), c.now); if (e) (r as { eggs?: number }).eggs = e; }   // (🥚 the egg event: systems/eggEvent.ts)
    if (!base.animal && !isPvp(n) && !isTower(n) && xmasOpen(c.now) && c.rnd() < XMAS_DROP) give(XMAS_ITEM, xmasQty(c.rnd, !!sp.elite || !!a.boss));   // (🎄 the Christmas tree days: a tree on any monster map — systems/xmasTree.ts)
    if (!base.animal && !isPvp(n) && !isTower(n) && sslMobWant(s, c.rnd, c.now)) (r as { sslTry?: number }).sslTry = n;   // (🌈 director 11 Dec: SSL from common monsters too — D1's weekly count decides: Player.sslGrant)
    if (!base.animal) questKill(s, a.kind);   // (23 Nov audit: the elder's "kill N" quests were never counted — nothing called this)
    // ☀ daily tasks count HERE, on the server (23 Nov audit: they were only counted on the device, so they never finished)
    const daily: DailyTask[] = base.animal ? [] : [...dailyProgress(s, 'kill', 1, c.now), ...(a.boss || bounty ? dailyProgress(s, 'boss', 1, c.now) : [])];
    const out = { ...r, drops, restExp, partyExp, daily };   // (VIP auto-sell removed — director 2026-11-12)
    mem.paidR.set(a.sid, out); if (mem.paidR.size > 40) mem.paidR.delete(mem.paidR.keys().next().value!);   // (kept for a resend after a lost answer)
    return out;
  },
  /** pick up a drop from the ground (first come, first served) */
  pickup(s: GameState, a: { did: number; dis?: number | number[]; sell?: number[]; dset?: boolean }, c: Ctx) {
    const d = mem.drops.get(a.did); if (!d || d.until < c.now) { mem.drops.delete(a.did); return no('gone'); }
    if (!rateOk('pickup', 30, c.now)) return no('rate');
    { // 👑 VIP auto-dismantle (systems/lootOpt.ts): gear of the chosen rarity or lower turns into mana shards right away (no bag slot needed)
      const def = itemDef(d.id), rar = d.gear?.rar ?? def.rarity;
      if (a.dis !== undefined && vipActive(s, c.now) && isGear(def) && (!d.gear?.set || !!a.dset) && disMatch(a.dis, rar)) {
        const y = dismantleYield(def.rarity), shards = y.shards * d.qty, cores = y.cores * d.qty;
        if (!addItem(s, 'mana_shard', shards)) return no('bag');
        if (cores) addItem(s, 'ancient_core', cores);
        mem.drops.delete(a.did);
        return { id: d.id, qty: d.qty, rar, dis: { shards, cores } };
      }
      if (a.sell !== undefined && vipActive(s, c.now) && isGear(def) && (!d.gear?.set || !!a.dset) && sellMatch(a.sell, rar)) {   // 💰 VIP auto-sell (director 13 Dec): the shop price, no bag slot needed
        const gold = sellPrice({ id: d.id, qty: d.qty, uid: 0, upg: 0 } as InvItem) * d.qty;
        s.gold += gold; mem.drops.delete(a.did);
        return { id: d.id, qty: d.qty, rar, sold: gold };
      }
    }
    if (!addItem(s, d.id, d.qty, 0, d.gear)) return no('bag');
    mem.drops.delete(a.did);
    if (mem.map === PVP || mem.map === FPK) { const last = s.inventory[s.inventory.length - 1], gear = !itemDef(d.id).stack; warBag(s).items.push(gear && last?.id === d.id ? { id: d.id, qty: 1, uid: last.uid } : { id: d.id, qty: d.qty }); }   // (⚔ farmed on the battlefield: at stake)
    const rar = d.gear?.rar ?? itemDef(d.id).rarity;
    if (rar >= 5) { news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: d.id, rar }); if (news.length > 50) news.shift(); }
    return { id: d.id, qty: d.qty, rar, set: d.gear?.set };
  },
  /** (offline simulation only) another player took a drop — online this is just their own pickup */
  dropLost(_s: GameState, a: { did: number }) { return { ok: mem.drops.delete(a.did) }; },
  /** server-wide announcements newer than `since` */
  news: (_s: GameState, a: { since: number }) => news.filter(q => q.t > a.since),
  /** one hit on a tree / rock in the Deepwild: the client sends only the node id and which pit; the ore is decided here */
  gather(s: GameState, a: { node: number; kind: 'wood' | 'stone'; pit: number; rare?: boolean; gold?: boolean; w?: number }, c: Ctx) {
    if (!mem.map && a.w === 1) { mem.map = WILD; mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; }   // (the server forgot this player — its object slept / restarted: the game is in the Deepwild; the daily energy still limits)
    if (mem.map !== WILD) return no('map');
    if (!rateOk('gather', 3, c.now)) return no('rate');
    const nd = mem.nodes.get(a.node) ?? { hits: 0, until: 0 };
    if (nd.until > c.now) return no('empty');
    const P = a.pit >= 0 ? PITS[a.pit] : null; if (a.pit >= 0 && !P) return no('pit');
    const vein: Vein | null = P ? { ore: P.ore, gem: P.gem, req: P.req, rare: !!a.rare, gold: !!a.gold } : null;
    const m = gatherMult(s, c.now); if (m === 0) return no('tired');   // daily energy used up
    const r = gatherReward(s, a.kind, WILD, vein, c.rnd, m);
    if (r.low) return { ...r, refused: 'level' };
    energy(s, c.now).gather += a.rare ? 3 : 1;
    { const ps = pstats(s); ps.ore += r.oreQty; if (r.gem) ps.gems++; }
    goalProgress(s, a.kind, r.amt ?? 0, c.now); if (r.oreQty) goalProgress(s, 'ore', r.oreQty, c.now);
    nd.hits++; const max = a.rare ? 6 : 4;
    if (nd.hits >= max) { nd.hits = 0; nd.until = c.now + (a.rare ? 240000 : 45000) - 1500; }
    mem.nodes.set(a.node, nd);
    if (r.amt) (r as typeof r & { daily?: DailyTask[] }).daily = dailyProgress(s, a.kind === 'wood' ? 'wood' : 'stone', r.amt, c.now);   // (☀ daily: on the server)
    return r;
  },
  /** Deepwild rooms: 100 players each; until online the counts are simulated */
  /** the Deepwild: the system puts the player in the fullest room with space (no picking). `bots` = test players */
  wildRooms(s: GameState, a: { bots?: number }, c: Ctx) {
    const hour = Math.floor(c.now / 600000);
    const counts = a.bots ? fillRooms(a.bots + 1, WILD_ROOM_CAP) : Array.from({ length: 6 }, (_, i) => Math.min(WILD_ROOM_CAP - 1, Math.round(((Math.sin(hour * 1.7 + i * 2.3) + 1) / 2) * 90 + (i === 0 ? 10 : 0))));
    const sv = s as unknown as { wildRoom?: number };
    const room = a.bots ? 1 : (sv.wildRoom && counts[sv.wildRoom - 1] < WILD_ROOM_CAP ? sv.wildRoom : pickRoom(counts, WILD_ROOM_CAP) + 1);
    if (!a.bots && room > counts.length) counts.push(0);
    if (!a.bots) counts[room - 1]++;
    sv.wildRoom = room;
    return { rooms: counts.map((count, i) => ({ id: i + 1, count })), room, cap: WILD_ROOM_CAP, players: counts[room - 1] };
  },
  /** monster map rooms (cap MAP_ROOM_CAP): the hero arrives first, test bots fill rooms after */
  mapRoom(_s: GameState, a: { n: number; bots?: number }) {
    const counts = fillRooms((a.bots ?? 0) + 1, MAP_ROOM_CAP);
    return { room: 1, rooms: counts.length, players: counts[0], cap: MAP_ROOM_CAP, total: (a.bots ?? 0) + 1 };
  },
  brew(s: GameState, a: { out: string; n?: number }) {
    if (townBroken.has('kitchen')) return no('broken');
    if (a?.n === undefined) { const r = brew(s, String(a?.out ?? '')); if (r === 'ok') pstats(s).brews++; return r; }   // (a game not refreshed: one at a time, the old answer)
    const r = brewMany(s, String(a.out ?? ''), Number(a.n)); pstats(s).brews += r.made; return r;   // (⚗ many at once)
  },
  achClaim: (s: GameState, a: { id: string }) => claimAch(s, a.id),
  setTitle: (s: GameState, a: { id: string | null }) => setTitle(s, a.id),
  shopBuy(s: GameState, a: { id: string; qty?: number }, c: Ctx) {
    if (!SHOP_STOCK.includes(a.id)) return no('item');
    // (28 Nov VIP audit) the village shop is in the village: on a monster map / the Deepwild / a dungeon only a VIP may buy,
    //  and only potions (the VIP perk "buy potions anywhere"). Not known where (the server's memory was lost) = let it through
    if (!atHome() && !(VIP_POTIONS.includes(a.id) && vipActive(s, c.now))) return no('away');
    const def = itemDef(a.id), sd = s as unknown as { shopDay?: { d: string; shards: number } }, today = dayKey(c.now);
    if (sd.shopDay?.d !== today) sd.shopDay = { d: today, shards: 0 };
    let n = Math.max(1, Math.min(def.stack ? 99 : 1, Math.floor(Number(a.qty) || 1)));   // (how many at once: stacks only)
    if (a.id === 'mana_shard') { if (sd.shopDay.shards >= SHOP_SHARD_DAILY) return no('cap'); n = Math.min(n, SHOP_SHARD_DAILY - sd.shopDay.shards); }
    { const left = potLeft(s, a.id, c.now); if (left < 1) return no('cap'); n = Math.min(n, left); }   // (🧪 potions: a daily limit)
    if (s.gold < def.price * n) return no('gold');
    if (!addItem(s, a.id, n)) return no('bag');
    s.gold -= def.price * n; if (a.id === 'mana_shard') sd.shopDay.shards += n; potBought(s, a.id, n, c.now);
    return { ok: true, qty: n };
  },
  /** VIP perk: buy a potion when out, by itself (the player's choice in the potion settings) */
  autoPotion(s: GameState, a: { id?: string }, c: Ctx) {
    const id = VIP_POTIONS.includes(a?.id ?? '') ? a.id! : 'hp_potion', price = itemDef(id).price;
    if (!vipActive(s, c.now) || s.gold < price || potLeft(s, id, c.now) < 1 || !addItem(s, id, 1)) return no('vip'); s.gold -= price; potBought(s, id, 1, c.now); return { ok: true };
  },
  /** VIP perk: buy potions anywhere (no trip home) — shop price, up to 20 at a time */
  vipBuyPotion(s: GameState, a: { id: string; qty: number }, c: Ctx) {
    if (!vipActive(s, c.now)) return no('vip');
    if (!VIP_POTIONS.includes(a.id)) return no('item');
    const qty = Math.max(1, Math.min(20, Math.floor(a.qty) || 1, potLeft(s, a.id, c.now))), cost = itemDef(a.id).price * qty;
    if (potLeft(s, a.id, c.now) < 1) return no('cap');
    if (s.gold < cost) return no('gold');
    if (!addItem(s, a.id, qty)) return no('bag');
    s.gold -= cost; potBought(s, a.id, qty, c.now); return { ok: true, qty, cost };
  },
  sell: (s: GameState, a: { uid: number; qty: number }) => (atStake(s, a.uid) ? no('fight') : sellUid(s, a.uid, Math.max(1, Math.floor(a.qty)))),
  sellJunk: (s: GameState, a: { maxRar: number }) => (mem.map === FPK ? { count: 0, gold: 0 } : sellJunk(s, Math.min(2, a.maxRar))),
  /** ⚒ +1 at the forge; fodder = spare gear sacrificed for a better chance (systems/fusion.ts) — gone whatever the result */
  /** ⭐ a passive skill up a level (skill points; systems/passives.ts) */
  upPassive: (s: GameState, a: { id: string }) => upPassive(s, String(a?.id ?? '')),
  /** 🌟 a form passive unlocked with gold (systems/passives.ts) */
  unlockPassive: (s: GameState, a: { id: string }) => unlockFormPassive(s, String(a?.id ?? '')),
  /** ⚒ move the + of one piece to another (systems/upgMove.ts): diamonds — the server alone; in the village only */
  upgMove: (s: GameState, a: { from: number; to: number }, c: Ctx) => (!atHome() ? no('away') : upgMove(s, Number(a?.from), Number(a?.to), c.now)),
  /** 🗡 change a weapon to another class line (systems/wpnConvert.ts): diamonds — the server alone; in the village only */
  /** 🔥 many spare pieces → one of the next rarity (systems/gearFuse.ts) — the server alone; in the village only */
  gearFuse: (s: GameState, a: { uids: number[]; slot: string }, c: Ctx) => { if (!atHome()) return no('away'); const r = gearFuse(s, a?.uids, a?.slot, c.rnd); if (!('refused' in r) && r.rar >= 5) { news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: r.id, rar: r.rar }); if (news.length > 50) news.shift(); } return r; },
  wpnConvert: (s: GameState, a: { uid: number; to: string }) => (!atHome() ? no('away') : wpnConvert(s, Number(a?.uid), String(a?.to ?? ''))),
  upgradeItem: (s: GameState, a: { uid: number; fodder?: number[] }, c: Ctx) => {
    if (townBroken.has('forge')) return 'broken' as const;   // (🏘 the shared forge is broken: docs/VILLAGE_RAID.md)
    const awake = (s.inventory.find(i => i.uid === a.uid)?.upg ?? 0) >= MAX_UPGRADE;   // (💠 awakening: no fusion, nothing sacrificed)
    const list = awake ? [] : fodderList(s, a.fodder, a.uid); if (!list) return 'invalid' as const;
    const bonus = fuseBonus(s, list, a.uid), r = tryUpgrade(s, a.uid, c.rnd, bonus);
    if ((r === 'ok' || r === 'fail') && bonus > 0) for (const u of list) { const it = s.inventory.find(i => i.uid === u); if (it) s.inventory.splice(s.inventory.indexOf(it), 1); }
    return r;
  },
  dismantle: (s: GameState, a: { uid: number }) => (atStake(s, a.uid) ? null : dismantle(s, a.uid)),
  /** 👑 (VIP) dismantle every bag item the loot settings say to dismantle (systems/inventory.ts disBag) */
  disBag: (s: GameState, a: { lo?: unknown } | undefined, c: Ctx) => { if (!vipActive(s, c.now)) return no('vip'); lootOptFrom(s, a?.lo); return disBag(s, c.now); },
  /** 📦 the loot settings changed: the server has them now, not with the next save a minute later (player ผัดไข่เค็ม 15 Dec) */
  lootSet: (s: GameState, a: { lo?: unknown } | undefined) => { lootOptFrom(s, a?.lo); return { ok: true }; },
  sellBag: (s: GameState, a: { lo?: unknown } | undefined, c: Ctx) => { if (!vipActive(s, c.now)) return no('vip'); lootOptFrom(s, a?.lo); return sellBag(s, c.now); },   // (💰 VIP: sell the bag by the settings)
  equip: (s: GameState, a: { uid: number }) => equip(s, a.uid),
  unequip: (s: GameState, a: { uid: number }) => unequipUid(s, a.uid),
  useItem: (s: GameState, a: { uid: number }, c: Ctx) => {
    { const it = s.inventory.find(i => i.uid === a.uid); if (it?.id === 'dng_ticket') { const d = dungeonRuns(s, c.now) as { bonus?: number }; d.bonus = (d.bonus ?? 0) + 1; it.qty -= 1; if (it.qty <= 0) s.inventory.splice(s.inventory.indexOf(it), 1); const r = dungeonRuns(s, c.now); return { heal: 0, mana: 0, buff: 'ตั๋วดันเจี้ยน', dng: { used: r.used, max: r.max } } as unknown as ReturnType<typeof useItem>; } }   // (🎟 a dungeon ticket: one more run today)
    { const it = s.inventory.find(i => i.uid === a.uid); if (it && itemDef(it.id).tok) { const r = ptUse(s, a.uid, c.now); return (typeof r === 'string' ? no(r) : r) as unknown as ReturnType<typeof useItem>; } }   // (📜 a transfer deed: the wing / mount is yours)
    if (isRaid(mem.map) || raidFlag.on) { const it = s.inventory.find(i => i.uid === a.uid); if (it && itemDef(it.id).heal) return null; } return useItem(s, a.uid, c.now); },
  /** 📜 turn a Legend / SL wing or a slot-machine mount into a transfer deed (Lv30+, not got in the last 3 days) */
  ptPack: (s: GameState, a: { k: 'w' | 'm'; id: string }, c: Ctx) => { const r = ptPack(s, a?.k === 'm' ? 'm' : 'w', String(a?.id ?? ''), c.now); return typeof r === 'string' ? no(r) : r; },   // (⚔ the village raid: no healing potions)
  craft: (s: GameState, a: { slot: EquipSlot }, c: Ctx) => { if (townBroken.has('forge')) return no('broken'); const r = craft(s, a.slot, c.rnd); return r && typeof r === 'object' && 'ok' in r && r.ok ? Object.assign(r, { daily: dailyProgress(s, 'craft', 1, c.now) }) : r; },
  cook: (s: GameState, a: { meal: MealId }, c: Ctx) => townBroken.has('kitchen') ? no('broken') : cook(s, a.meal, c.now),
  build: (s: GameState, a: { plot: number; id: BuildingId }, c: Ctx) => build(s, a.plot, a.id, c.now),
  // production runs here too (it used to run on the device only: the server's buildings never filled, so collecting was
  // refused — and before the resync, the device kept wood the server never had): catch up to now first
  upgradeBuilding: (s: GameState, a: { plot: number }, c: Ctx) => { settleTick(s, c.now); return upgrade(s, a.plot); },
  collect: (s: GameState, a: { plot: number }, c: Ctx) => { const t = plotTown(s.buildings.find(b => b.plot === a.plot)?.type); if (t && townBroken.has(t)) return no('broken'); settleTick(s, c.now); return collect(s, a.plot); },
  // ---------------- guild (docs/GUILD_WAR.md) ----------------
  /** entering the village: catch up the simulated members / incoming raids, then the guild data for the UI */
  guildSync(s: GameState, _a: object, c: Ctx) {
    const g = guildOf(s); if (!g) return no('guild');
    guildTick(s, c.now, c.rnd); goals(s, c.now); rivals(s, c.now);
    return { unread: g.unread.splice(0) };
  },
  guildCreate: (s: GameState, a: { name: string }, c: Ctx) => createGuild(s, a.name, c.now, c.rnd),
  guildJoin: (s: GameState, a: { id: string }, c: Ctx) => joinGuild(s, a.id, c.now, c.rnd),
  /** real guilds live on the game server (server/worker.ts Guild): offline there is no list to browse / join */
  guildBrowse: (_s: GameState, _a: object) => no('offline') as Refused | { list: { id: string; name: string; leader: string; members: number; hall: number }[] },
  guildJoinReal: (_s: GameState, _a: { id: string }) => no('offline') as Refused | { ok: true },
  /** leave the guild (offline: the pretend guild is simply left) */
  guildLeave: (s: GameState, _a: object) => { const g = guildOf(s); if (!g) return no('guild'); delete (s as { guild?: unknown }).guild; return { ok: true } as const; },
  guildUpgrade: (s: GameState, a: { type: GuildBld }, c: Ctx) => upgradeVillage(s, a.type, c.now),
  guildCollect: (s: GameState, a: { type: GuildBld }, c: Ctx) => collectVillage(s, a.type, c.now),
  /** mounts: buy the horse with gold, choose what you ride (the dragon only comes from playing) */
  mountBuy: (s: GameState, a: { id: MountId }) => buyMount(s, a.id),
  mountSelect: (s: GameState, a: { id: MountId | null }) => selectMount(s, a.id),
  cosmetic: (s: GameState, a: { k: CosKind; on: boolean }) => setCosmetic(s, a.k, !!a.on),
  fox: (s: GameState, a: { on: boolean }) => setFox(s, !!a.on),
  snake: (s: GameState, a: { on: boolean }) => setSnake(s, !!a.on),
  fairy: (s: GameState, a: { on: boolean }) => setFairy(s, !!a.on),
  squidPet: (s: GameState, a: { on: boolean }) => setSquidPet(s, !!a.on),
  foxHunt: (s: GameState, _a: Record<string, never>, c: Ctx) => foxHunt(s, mem.map, c.now),
  paraSpend: (s: GameState, a: { k: ParaKey; n?: number }) => paraSpend(s, a.k, a.n),   // (⭐ glory stars)
  offStart: (s: GameState, a: { n: number; tonic?: boolean }, c: Ctx) => offStart(s, a.n, c.now, a.tonic !== false),   // (🌙 offline farming)
  offStop: (s: GameState, _a: { back?: number }, c: Ctx) => offSettle(s, c.now, c.rnd) ?? { refused: 'off' },
  offCancel: (s: GameState, _a: Record<string, never>) => offCancel(s),
  paraReset: (s: GameState, _a: Record<string, never>) => paraReset(s),
  treeSpend: (s: GameState, a: { id: string; n?: number }) => treeSpend(s, a.id, a.n),   // (🌳 the star tree)
  treeReset: (s: GameState, _a: Record<string, never>) => treeReset(s),
  /** skills cast (the main quest counts them): the game sends them every few seconds — kills paid by the map room carry none (23 Nov audit) */
  casts(s: GameState, a: { n: number }, c: Ctx) { if (!rateOk('casts', 1, c.now)) return no('rate'); const n = Math.max(0, Math.min(20, Math.floor(Number(a.n) || 0))); const sv = s as GameState & { tdCasts?: number }; sv.tdCasts = (sv.tdCasts ?? 0) + n; return { ok: true }; },   // (🦊 the server knows the map)
  // 👥 characters on the account (systems/chars.ts) — online the server's own checks (unique names, the shown name) run first
  charCreate: (s: GameState, a: { name: string }) => { const n = String(a.name ?? '').trim(); if (!nameOk(n)) return no('name'); return createChar(s, n); },
  charSwitch: (s: GameState, a: { slot: number }) => { if (mem.map === FPK) return no('fight'); const r = switchChar(s, Number(a.slot)); return 'refused' in r ? r : { ok: true as const, st: s }; },
  charSlotBuy: (s: GameState) => buySlot(s),
  charGive: (s: GameState, a: { uid: number; slot: number; qty?: number }) => giveToChar(s, Number(a.uid), Number(a.slot), Number(a.qty) || 0),   // (the diamond wheel's looks: on / off)
  /** guild war (mixed): the server runs the whole war; heroes add hits / kills (systems/war.ts) */
  warStart(s: GameState, a: { id: string }, c: Ctx) { const r = startWar(s, a.id, c.now); if (!('refused' in r)) { mem.dmg = dpsOf(s) * 5; mem.dmgT = c.now; } return r; },
  warSync: (s: GameState, _a: object, c: Ctx) => ({ war: warTick(s, c.now) }),
  warHit(s: GameState, a: { id: string; dmg: number }, c: Ctx) {
    const dps = dpsOf(s), dmg = Math.max(0, Number(a.dmg) || 0);
    mem.dmg = Math.min(dps * 20 * 8, mem.dmg + (c.now - mem.dmgT) / 1000 * dps * 8); mem.dmgT = c.now;   // a hero can only hit so hard per second
    if (!c.admin && mem.dmg < dmg) return no('dps');
    mem.dmg = Math.max(0, mem.dmg - dmg);
    return warHit(s, String(a.id), dmg, c.now);
  },
  warKill(s: GameState, _a: object, c: Ctx) { if (!rateOk('warKill', 6, c.now)) return no('rate'); return warKill(s, c.now); },
  warEnd: (s: GameState, _a: object, c: Ctx) => ({ war: warEnd(s, c.now) }),
  warDone: (s: GameState, _a: object) => ({ over: warDone(s) }),
  /** 🛡 (B1) the guild under attack fights back: these only check the hero (how hard it can hit, how fast it kills) — the guild
   *  object (server/worker.ts) then passes the hit to the war, which lives with the attackers. Offline there is none. */
  foeSync: (s: GameState, _a: object) => (guildOf(s)?.inc ? { go: true as const } : no('war')),
  foeHit(s: GameState, a: { id: string; dmg: number }, c: Ctx) {
    if (!guildOf(s)?.inc) return no('war');
    const dps = dpsOf(s), dmg = Math.max(0, Number(a?.dmg) || 0);
    if (!mem.foeT) { mem.dmg = dps * 5; mem.dmgT = c.now; mem.foeT = c.now; }
    mem.dmg = Math.min(dps * 20 * 8, mem.dmg + (c.now - mem.dmgT) / 1000 * dps * 8); mem.dmgT = c.now;
    if (!c.admin && mem.dmg < dmg) return no('dps');
    mem.dmg = Math.max(0, mem.dmg - dmg);
    return { go: true as const, id: String(a?.id ?? ''), dmg: Math.round(dmg) };
  },
  foeKill(s: GameState, _a: object, c: Ctx) { if (!guildOf(s)?.inc) return no('war'); if (!rateOk('foeKill', 6, c.now)) return no('rate'); return { go: true as const }; },
  /** repair a burnt guild building from the treasury (any member) / your own house from your own stock */
  bldRepair: (s: GameState, a: { t: GuildBld }, c: Ctx) => GUILD_BLD[a.t] ? bldRepair(s, a.t, c.now) : no('building'),
  houseRepair: (s: GameState, _a: object) => houseRepair(s),
  guildFlag: (s: GameState, a: { px: string }, c: Ctx) => setFlag(s, a.px, c.now),
  houseBuild: (s: GameState, _a: object, c: Ctx) => houseBuild(s, c.now),
  seasonClaim: (s: GameState, _a: object, c: Ctx) => seasonClaim(s, c.now),
  hireGuard: (s: GameState, a: { type: GuardType }, c: Ctx) => hireGuard(s, a.type, c.now),
  dismissGuard: (s: GameState, a: { type: GuardType }) => dismissGuard(s, a.type),
  donate: (s: GameState, a: { gold?: number; wood?: number; stone?: number; food?: number; item?: string; qty?: number }, c: Ctx) => (rateOk('donate', 4, c.now) ? donate(s, a, c.now) : no('rate')),
  guildRole: (s: GameState, a: { id: string; role: 'leader' | 'deputy' | 'member' }, c: Ctx) => setRole(s, a.id, a.role, c.now),
  guildInvite: (s: GameState, _a: object, c: Ctx) => simInvite(s, c.now, c.rnd),
  guildKick: (s: GameState, a: { id: string }, c: Ctx) => kick(s, a.id, c.now),
  guildShop: (s: GameState, a: { id: string }, c: Ctx) => guildShopBuy(s, a.id, c.now),
  defBuild: (s: GameState, a: { slot: number; type: DefenseId }, c: Ctx) => defBuild(s, a.slot, a.type, c.now),
  defUpgrade: (s: GameState, a: { slot: number }, c: Ctx) => defUpgrade(s, a.slot, c.now),
  defRepair: (s: GameState, a: { slot: number }) => defRepair(s, a.slot),
  defRemove: (s: GameState, a: { slot: number }) => defRemove(s, a.slot),
  /** your bed: HP / MP full now, rest builds up while you are away */
  sleep(s: GameState, _a: object, c: Ctx) { const r = sleep(s, c.now); if (!('refused' in r)) { const d = derive(s); s.hp = d.maxHp; s.mp = d.maxMp; } return r; },
  wake: (s: GameState, _a: object, c: Ctx) => wake(s, c.now),
  trophyPut: (s: GameState, a: { uid: number }) => trophyPut(s, a.uid),
  trophyTake: (s: GameState, a: { i: number }) => trophyTake(s, a.i),
  stashPut: (s: GameState, a: { uid: number }) => stashPut(s, a.uid),
  stashTake: (s: GameState, a: { i: number }) => stashTake(s, a.i),
  /** start a raid on one of today's matched villages: the server keeps the village and its HP; the client gets the layout */
  raidStart(s: GameState, a: { id: string }, c: Ctx) {
    const r = canRaid(s, a.id, c.now); if ('refused' in r) return r;
    const structs = rivalStructs(r.rival);
    mem.raid = { rival: r.rival, start: c.now, hp: structs.reduce((x, q) => x + q.hp, 0) };
    mem.map = -1; mem.dmg = 0; mem.dmgT = c.now;
    return { rival: r.rival, structs, secs: RAID_SECS };
  },
  /** raid over: the server checks the time and that the hero could deal that much damage, then pays out */
  raidEnd(s: GameState, a: { destroyed: string[] }, c: Ctx) {
    const R = mem.raid; if (!R) return no('raid');
    mem.raid = null; mem.map = 0;
    const secs = (c.now - R.start) / 1000; if (secs > RAID_SECS + 20) return no('time');
    const structs = rivalStructs(R.rival), ids = [...new Set(a.destroyed ?? [])].filter(id => structs.some(q => q.id === id));
    const hp = structs.filter(q => ids.includes(q.id)).reduce((x, q) => x + q.hp, 0);
    if (!c.admin && hp > dpsOf(s) * secs * 8 + 500) return no('dps');
    return raidResult(s, R.rival, ids, c.now);
  },
  upSkill: (s: GameState, a: { id: string }) => upSkill(s, a.id),
  /** 🔄 every skill point back (systems/passives.ts resetPoints) */
  resetPoints: (s: GameState, _a?: object) => resetPoints(s),
  /** (the director's account only) wear any class and form */
  adminForm: (s: GameState, a: { cls: ClassId; tier: number }, c: Ctx) => (c.admin && ['sword', 'archer', 'mage', 'cleric', 'assassin', 'novice'].includes(a.cls) ? adminForm(s, a.cls, Number(a.tier) || 0) : no('admin')),
  /** class change; from villager the new line gets a free starter weapon (equipped) */
  advanceClass(s: GameState, a: { cls?: ClassId }) {
    const wasVillager = (s.tier ?? 0) === 0;
    if (!advanceClass(s, a.cls)) return { ok: false, weapon: null as string | null, refund: 0 };
    let weapon: string | null = null;
    if (wasVillager) { const w = ({ sword: 'wood_sword', archer: 'short_bow', mage: 'apprentice_wand', cleric: 'iron_mace', assassin: 'twin_shiv' } as Record<string, string>)[s.cls]; if (w && addItem(s, w, 1)) { equip(s, s.inventory[s.inventory.length - 1].uid); weapon = w; } }
    const gift = asnWelcome(s);   // (🗡 the assassin's free welcome skin)
    return { ok: true, weapon, refund: lastRefund, gift };
  },
  /** 📜 the class change ticket (systems/classTicket.ts): diamonds — the server alone; in the village only (never mid-fight,
   *  in the Golden Temple, a dungeon or the tower) */
  classTicket: (s: GameState, a: { cls: string }, c: Ctx) => (!atHome() ? no('away') : useClassTicket(s, String(a?.cls ?? ''), c.now)),
  /** list an item on the market: in the village — VIP anywhere (director) */
  marketList: (s: GameState, a: { uid: number; qty: number; price: number }, c: Ctx) => (!atHome() && !vipActive(s, c.now) ? 'away' as const : atStake(s, a.uid) ? 'stake' as const : listItem(s, a.uid, a.qty, a.price, c.now)),   // (🩸 player Baby 2 Dec: a VIP may list in Free PK too — only what was farmed there this visit waits until walking out)
  marketCancel: (s: GameState, a: { id: string }) => cancelListing(s, a.id),
  /** the players' market lives on the game server (server/worker.ts Player): offline there is nothing to browse or buy */
  marketBrowse: (_s: GameState, _a: { type: number; rar: number; page: number; rx?: number; sort?: string }) => no('offline') as Refused | { list: import('../systems/market').Listing[]; total: number },
  /** 🎡 the gold wheel (systems/wheel.ts): the server rolls; a Legend is announced to the whole server */
  wheelSpin(s: GameState, a: { n: number }, c: Ctx) {
    if (!WHEEL_OPEN && !c.admin) return no('closed');
    const r = spinWheel(s, Math.floor(Number(a.n) || 0), c.rnd); if (typeof r === 'string') return no(r);
    for (const p of r.prizes) if ((p.rar ?? 0) >= 4 && p.id) { news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: p.id, rar: p.rar! }); if (news.length > 50) news.shift(); }
    return r;
  },
  /** 💎 the diamond wheel (systems/diamondWheel.ts): diamonds are real money — the server alone spends them */
  dwheelSpin(s: GameState, a: { n: number }, c: Ctx) {
    if (!DWHEEL_OPEN && !c.admin) return no('closed');
    const r = spinDiamond(s, Math.floor(Number(a.n) || 0), c.rnd, c.now); if (typeof r === 'string') return no(r);
    for (const p of r.prizes) if (p.key === 'dragon' || p.key === 'cloud') { news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: p.key === 'dragon' ? 'mount_dragon' : 'pet_cloud', rar: 5 }); if (news.length > 50) news.shift(); }
    return r;
  },
  /** 🎰 the wing slot machine (systems/wings.ts): diamonds are real money — the server alone spends them and rolls */
  wingSlot(s: GameState, a: { n: number }, c: Ctx) {
    if (!WSLOT_OPEN && !c.admin) return no('closed');
    const r = spinWings(s, Math.floor(Number(a.n) || 0), c.rnd); if (typeof r === 'string') return no(r);
    for (const p of r.prizes) if (p.wing && !p.stars) { news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: 'wing_' + p.wing, rar: 5 }); if (news.length > 50) news.shift(); }
    return r;
  },
  /** 💎 the skin gacha (systems/skinGacha.ts): the server spends the diamonds and rolls; a new skin is told to the server */
  sgRoll(s: GameState, a: { cls: string; n: number }, c: Ctx) {
    if (!SKIN_OPEN && !skinEvOn(SKIN_EV, c.now) && !c.admin) return no('closed');   // (🎁 only during the event; the admin tests any time)
    sgSync(s, skinEvOn(SKIN_EV, c.now) ? SKIN_EV!.id : 'admin');
    const r = sgRoll(s, String(a?.cls ?? '') as ClassId, Math.floor(Number(a?.n) || 0), c.rnd); if (typeof r === 'string') return no(r);
    for (const p of r.prizes) if (p.skin && !p.dup) { news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: 'skin_' + p.skin, rar: p.tier === 'lt' ? 6 : 5 }); if (news.length > 50) news.shift(); }
    return r;
  },
  sgSpark: (s: GameState, a: { id: string }, c: Ctx) => { if (!SKIN_OPEN && !skinEvOn(SKIN_EV, c.now) && !c.admin) return no('closed'); sgSync(s, skinEvOn(SKIN_EV, c.now) ? SKIN_EV!.id : 'admin'); const r = sgSpark(s, String(a?.id ?? '')); return typeof r === 'string' ? no(r) : r; },
  sgView: (s: GameState, a: { cls: string }, c: Ctx) => { if (skinEvOn(SKIN_EV, c.now) || c.admin) sgSync(s, skinEvOn(SKIN_EV, c.now) ? SKIN_EV!.id : 'admin'); return sgView(s, (String(a?.cls ?? '') || s.cls) as ClassId); },
  /** 🎁 the skin chest event now (the game shows its button / menu only then; the admin always) */
  sgEvent: (_s: GameState, _a: object, c: Ctx) => ({ ev: skinEvOn(SKIN_EV, c.now) ? SKIN_EV : null, admin: !!c.admin, now: c.now }),
  skinWear: (s: GameState, a: { cls: string; id: string | null }) => { const r = skinWear(s, String(a?.cls ?? '') as ClassId, a?.id ? String(a.id) : null); return r === true ? { ok: true } : no(r); },
  mountSlot(s: GameState, a: { n: number }, c: Ctx) {
    if (!WSLOT_OPEN && !c.admin) return no('closed');
    const r = spinMounts(s, Math.floor(Number(a.n) || 0), c.rnd); if (typeof r === 'string') return no(r);
    for (const p of r.prizes) if (p.mount && !p.stars) { news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: 'mount_' + p.mount, rar: 5 }); if (news.length > 50) news.shift(); }
    return r;
  },
  /** ⚜ the divine forge (systems/divine.ts): awaken a Legend / SL piece one stage / the crown title */
  forge(s: GameState, a: { what?: string; slot?: string; uid?: number }, c: Ctx) {
    if (!rateOk('forge', 2, c.now)) return no('rate');
    const r = a.what === 'slot' ? forgeSlot(s, String(a.slot ?? '')) : a.what === 'crown' ? forgeCrown(s) : { refused: 'what' };
    return 'refused' in r ? no(r.refused) : r;
  },
  starTrade(s: GameState, a: { what: 'dragon' | 'cloud' }, c: Ctx) { if (!DWHEEL_OPEN && !c.admin) return no('closed'); const r = starTrade(s, a.what === 'cloud' ? 'cloud' : 'dragon'); return r === true ? { ok: true } : no(r); },
  /** 🎡 open a selector chest: the chosen gear of its rarity (systems/wheel.ts) */
  openPick(s: GameState, a: { uid: number; id: string }, c: Ctx) { const r = openPick(s, Number(a.uid), String(a.id), c.rnd); return typeof r === 'string' ? no(r) : r; },
  /** 🧾 my own market history (sold / expired / called off — never the buyer's name; player hyaii 13 Dec) — the server's (worker.ts) */
  marketMine: (_s: GameState, _a: { page?: number }) => no('offline') as Refused | { list: { item: import('../systems/market').Listing['item']; price: number; status: string; at: number; until: number; got: number }[]; total: number; sum: number },
  marketHistory: (_s: GameState, _a: { type?: number; rar?: number; page?: number; id?: string; rx?: number }) => no('offline') as Refused | { list: { item: import('../systems/market').Listing['item']; price: number; at: number }[]; total: number; week?: { n: number; avg: number; lo: number; hi: number } },
  marketBuy: (_s: GameState, _a: { id: string }) => no('offline') as Refused | { ok: true; id: string; qty: number; price: number },
  /** the CBT gift is handed out by the game server only (server/worker.ts Player.cbt): offline there is nothing */
  cbtClaim: (_s: GameState, _a: object) => no('offline') as Refused | { ok: true },
  /** 📬 the mailbox: claim a letter's gift (all or nothing), mark read, throw away a finished letter */
  mailClaim: (s: GameState, a: { id: string }, c: Ctx) => claimMail(s, String(a.id), c.now),
  mailRead: (s: GameState, a: { id: string }) => readMail(s, String(a.id)),
  mailDelete: (s: GameState, a: { id: string }) => deleteMail(s, String(a.id)),
  buyDiamond: (s: GameState, a: { id: string }, c: Ctx) => buyDiamondItem(s, a.id, c.now),
  /** 💫 fashion auras (systems/fashionAura.ts): buy (forever), wear one or none */
  fauraBuy: (s: GameState, a: { id: string }) => { const r = buyFAura(s, String(a?.id ?? '')); return r === 'ok' ? { ok: true } : no(r); },
  fauraSet: (s: GameState, a: { id: string | null }, c: Ctx) => { const r = setFAura(s, a?.id ? String(a.id) : null, c.now); return r === 'ok' ? { ok: true } : no(r); },
  vipGift: (s: GameState, _a: object, c: Ctx) => claimVipGift(s, c.now),
  /** the main quest chain: every 4th quest also gives a skill point */
  claimTdQuest: (s: GameState, _a: object) => { const q = claimTdQuest(s); if (!q) return q; const i = ((s as { tdq?: { i: number } }).tdq?.i ?? 0); const pt = i > 0 && i % 4 === 0; if (pt) bonusSkillPt(s); return Object.assign({}, q, { skillPt: pt ? 1 : 0 }); },
  acceptQuest: (s: GameState, a: { id: string }) => acceptQuest(s, a.id),
  completeQuest: (s: GameState, a: { id: string }) => completeQuest(s, a.id),
  /** dungeon cleared: the server checks every wave died in a believable time, then opens the chest */
  /** ✦ old potions → divine potions (systems/potions.ts potUpgrade) */
  potUpgrade: (s: GameState, a: { id: string; src: string; n?: number }) => potUpgrade(s, String(a?.id ?? ''), String(a?.src ?? ''), Number(a?.n) || 1),
  /** ⚔ the team dungeon (systems/teamDungeon.ts): today's runs, the shop's week */
  tdInfo: (s: GameState, _a: object, c: Ctx) => { const t = tdOf(s, c.now); return { left: tdLeft(s, c.now), done: [...t.done], cur: tdOpen(t.cur, c.now) ? t.cur : null, lv: TD_LV, bought: Object.fromEntries(TD_SHOP.map(g => [g.id, tdBoughtThisWeek(s, g.id, c.now)])) }; },
  /** ⚔ go in: the party comes from the server's own book (server/worker.ts Player.tdEnter) — never from the game */
  tdEnter(s: GameState, a: { n: number; party?: TdParty | null; me?: string }, c: Ctx) {
    const r = tdEnter(s, Math.floor(Number(a?.n) || 0), a?.party ?? null, String(a?.me ?? ''), c.now);
    return 'refused' in r ? no(r.refused) : r;
  },
  /** ⚔ (the room only) the boss fell: this hero's pay, once per run */
  tdPay(s: GameState, a: { n: number; k: number; secs: number; lv: number }, c: Ctx) {
    const n = Math.floor(Number(a?.n) || 0), t = tdOf(s, c.now), cur = t.cur;
    if (!isTeamDng(n) || !cur || cur.n !== n || !tdOpen(cur, c.now)) return no('run');
    cur.paid = true;
    const title = tdClear(s, c.now, titlesOf(s));   // (🎖 10 / 50 / 100 runs won)
    const lv = Math.max(TD_LV, Math.min(160, Math.floor(Number(a.lv) || s.level))), L = tdLoot(n, Number(a.k) || 2, Number(a.secs) || 600, lv, c.rnd), i = tdIdx(n);
    const exp = Math.round(expToNext(Math.min(s.level, 99)) * 0.05 * (1 + 0.3 * i));
    s.gold += L.gold; gainExp(s, exp);
    const toMail: MailLoot[] = [], gear: { id: string; rar: number; set?: string; dis?: { shards: number; cores: number } }[] = [];
    for (let g = 0; g < L.gear; g++) {   // set pieces of any land, the floor one step above the daily dungeon's (never shown)
      const sets = Object.values(LAND_SET), set = setBlocked(s, c.now) ? undefined : sets[Math.floor(c.rnd() * sets.length) % sets.length];
      const rar = Math.min(5, Math.max(dngFloor(s.level, c.rnd) + (c.rnd() < 0.3 ? 1 : 0), rollSetRarity(c.rnd, 260, 2))), b = pickBase(c.rnd, rar, s.cls);
      const y = autoDis(s, itemDef(b.id).rarity, rar, !!set, c.now);
      if (y) { L.items.mana_shard = (L.items.mana_shard ?? 0) + y.shards; if (y.cores) L.items.ancient_core = (L.items.ancient_core ?? 0) + y.cores; gear.push({ id: b.id, rar, set, dis: y }); continue; }
      const gr = { ...makeGear(c.rnd, b.id, rar), ...(set ? { set } : {}) };
      if (!addItem(s, b.id, 1, 0, gr)) toMail.push({ id: b.id, qty: 1, rar, aff: gr.aff, set });
      gear.push({ id: b.id, rar, set }); if (rar >= 5) { news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: b.id, rar }); if (news.length > 50) news.shift(); }
    }
    const m1 = toMail.length > 0 && !!addLootMail(s, { from: '⚔ ดันเจี้ยนพิเศษ (ทีม)', title: 'รางวัลดันทีม', text: 'กระเป๋าเต็ม — รางวัลมาอยู่ที่นี่' }, toMail, c.now);
    const m2 = giveOrMail(s, L.items, '⚔ ดันเจี้ยนพิเศษ (ทีม)', 'รางวัลดันทีม', c.now);
    return { ok: true, n, gold: L.gold, exp, items: L.items, gear, mailed: m1 || m2, left: tdLeft(s, c.now), title, cl: t.cl ?? 0 };
  },
  /** 📜 the bond scroll: may it be read now (nothing taken: the Player asks the room first) / take it (after the room said yes) */
  /** (the Player object answers this one itself: it asks the run's room — offline it cannot) */
  tdScroll(_s: GameState, _a: object) { return no('offline'); },
  tdScrollCheck(s: GameState, _a: object, c: Ctx) { const r = tdScrollCheck(s, c.now); return 'refused' in r ? no(r.refused) : { ok: true, ...r }; },
  tdScrollUse(s: GameState) { if (countItem(s, TD_SCROLL) < 1) return no('scroll'); removeItem(s, TD_SCROLL, 1); return { ok: true, left: countItem(s, TD_SCROLL) }; },
  /** ⚔ the team shop: shards → a good (checked before anything is taken) */
  tdBuy(s: GameState, a: { id: string }, c: Ctx) { if (!rateOk('tdBuy', 4, c.now)) return no('rate'); const r = tdBuy(s, String(a?.id ?? ''), c.now); return 'refused' in r ? no(r.refused) : { ok: true, id: r.good.id }; },
  tdBox(s: GameState, _a: object, c: Ctx) { if (!rateOk('tdBox', 4, c.now)) return no('rate'); const r = tdBoxOpen(s, c.rnd, c.now); return 'refused' in r ? no(r.refused) : r; },
  dungeonClear(s: GameState, _a: object, c: Ctx) {
    // (🕳 the chest's floor by level: see dngFloor)
    // (the server's memory is lost when it restarts mid-run: the run kept on the character still counts, its waves taken on trust)
    const run = (s as { dng?: { run?: { li: number; at: number } } }).dng?.run;
    const d: { li: number; start: number; kills: number; sids?: Set<number>; endT?: number; trust?: boolean } | null = mem.dungeon && isDungeon(mem.map) ? mem.dungeon : run && c.now - run.at < (DUNGEON_SECS + 30) * 1000 + CLAIM_GRACE ? { li: run.li, start: run.at, kills: DUNGEON_NEED, sids: undefined, trust: true } : null;
    // (🛜 a lost answer: asked again after the net came back — the same answer, paid once)
    const dlc = (s as { dng?: { lc?: { at: number; r: object } } }).dng?.lc;
    if (!d && dlc && c.now - dlc.at < LC_KEEP) return Object.assign({}, dlc.r, { again: true }) as never;
    if (!d) return no('map');
    const secs = (c.now - d.start) / 1000;
    // (Hizeds 29 Nov: "the server would not take my dungeon, 4 times" — nobody could tell why) every refusal says why, with numbers
    const got = Math.max(d.kills, d.sids?.size ?? 0);
    if (got < clearFloor(DUNGEON_NEED)) return Object.assign(no('waves'), { got, need: DUNGEON_NEED, secs: Math.round(secs) });   // (see clearFloor; the time checks below still hold)
    if (!c.admin && secs < 20) return Object.assign(no('fast'), { secs: Math.round(secs) });
    const endSecs = ((d.endT ?? c.now) - d.start - (d.endT || !d.trust ? 0 : CLAIM_GRACE)) / 1000;   // (🛜 the last kill's time, not the claim's)
    if (endSecs > DUNGEON_SECS + 30) return Object.assign(no('time'), { secs: Math.round(endSecs), max: DUNGEON_SECS });
    const short = Math.max(0, DUNGEON_NEED - got);
    mem.dungeon = null; if (run) delete (s as { dng?: { run?: unknown } }).dng!.run; pstats(s).dungeons++;
    const st = stageOf(DUNGEON + d.li, s.level), set = setBlocked(s, c.now) ? undefined : LAND_SET[LANDS[d.li].id], gear: { id: string; rar: number; set?: string; dis?: { shards: number; cores: number } }[] = [];
    for (let i = 0; i < 2; i++) {   // set pieces (director 9 Dec, player report "the dungeon drops are poor": always 2, the floor by the hero's level — never shown)
      const rar = Math.max(dngFloor(s.level, c.rnd), Math.min(5, rollSetRarity(c.rnd, st.mf, 2))), b = pickBase(c.rnd, rar, s.cls);
      const y = autoDis(s, itemDef(b.id).rarity, rar, !!set, c.now);   // (👑 VIP auto-dismantle holds for the chest too)
      if (y && addItem(s, 'mana_shard', y.shards)) { if (y.cores) addItem(s, 'ancient_core', y.cores); gear.push({ id: b.id, rar, set, dis: y }); continue; }
      if (addItem(s, b.id, 1, 0, { ...makeGear(c.rnd, b.id, rar), ...(set ? { set } : {}) })) { gear.push({ id: b.id, rar, set }); if (rar >= 5) news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: b.id, rar }); }
    }
    const gold = Math.round((200 + st.level * 40) * DNG_GOLD_K), shards = 3 + Math.floor(c.rnd() * 3);
    s.gold += gold; addItem(s, 'mana_shard', shards); passAdd(s, PASS_SEASON, 'dungeon', c.now);
    const luckyWant = set && luckyReady(s, c.now) && c.rnd() < LUCKY_TRY ? set : undefined;   // (🍀 the lucky set of the 3 days — the Player object asks D1 who is first: server/worker.ts luckyGrant)
    const dr = { gold, shards, gear, ...(luckyWant ? { luckyWant } : {}), ...(short > 1 ? { short } : {}) };
    { const dg = (s as { dng?: { lc?: { at: number; r: object } } }).dng; if (dg) dg.lc = { at: c.now, r: { ...dr, luckyWant: undefined } }; }   // (🛜 kept a while for a lost answer)
    return dr;
  },
  /** 🎟 the season pass: the season, this hero's points / level / what was claimed */
  passInfo: (s: GameState, _a: object, c: Ctx) => {
    if (!PASS_FLAGS.open && !c.admin) return { season: null };   // (not open yet: only the admin looks — director 22 Nov)
    const z = PASS_SEASON && passOn(PASS_SEASON, c.now) ? PASS_SEASON : !PASS_FLAGS.open ? { id: 'preview', name: 'นาฬิกาทรายแห่งกาลเวลา', from: c.now - 1, to: c.now + 30 * 86400000 } : null;
    if (!z) return { season: null };
    const p = passOf(s, z); return { season: z, pts: p.pts, dayPts: p.dayPts, prem: !!p.prem, f: p.f, p: p.p, preview: !PASS_FLAGS.open };
  },
  passClaim: (s: GameState, a: { lv: number; row: 'f' | 'p' }, c: Ctx) => passClaim(s, PASS_SEASON, Number(a.lv), a.row === 'p' ? 'p' : 'f', c.now),
  passPlate: (s: GameState, a: { on: boolean }) => passPlate(s, !!a.on),
  dungeonInfo: (s: GameState, _a: object, c: Ctx) => ({ ...dungeonRuns(s, c.now), li: dungeonPick(s.level, c.now), today: dungeonToday(c.now) }),
  /** 🗼 the tower this month: best floor, where a climb starts, when the month ends */
  towerInfo: (s: GameState, _a: object, c: Ctx) => { const t = towerOf(s, c.now); return { best: t.best, start: towerStart(t.best), next: t.next && c.now - t.next.at < 10 * 60000 ? t.next.f : 0, ends: towerMonthEnd(c.now) }; },
  /** 🗼 a floor cleared: every monster of it died, in a believable time — the first clear this month pays (systems/tower.ts) */
  /** ☁ a sky tier cleared: the server saw its monsters and boss die, in a fair time → skylight (and hearts / crowns high up) */
  skyClear(s: GameState, _a: object, c: Ctx) {
    const sk = skyOf(s, c.now), lc = (sk as { lc?: { at: number; r: object } }).lc;
    if (!mem.sky && !(sk as { run?: unknown }).run && lc && c.now - lc.at < LC_KEEP) return Object.assign({}, lc.r, { again: true }) as never;   // (a lost answer: asked again, paid once)
    // (🐞 Tom 4 Dec "server doesn't take the map" after the boss: the server's memory was lost mid-run — the run kept on the
    //  character still counts, its kills on trust, as the tower does)
    const run = (sk as { run?: { t: number; at: number } }).run;
    const d = mem.sky && isSky(mem.map) ? mem.sky : run && c.now - run.at < (SKY_SECS + 30) * 1000 + CLAIM_GRACE ? { t: run.t, start: run.at, sids: new Set<number>(), boss: false, trust: true } : null;
    if (!d) return no('map');
    const ms = c.now - d.start, msEnd = (d.endT ?? c.now) - d.start - (d.endT || !d.trust ? 0 : CLAIM_GRACE);   // (🛜 director 10 Dec: the game sends the result again until the net is back — the time is the last kill's, not the claim's)
    if (!d.boss && !d.trust) return no('boss');
    if (!d.trust && d.sids.size < SKY_NEED - 3) return Object.assign(no('kills'), { got: d.sids.size, need: SKY_NEED });   // (3 short are let through: area skills' last kills may race the clear — Methee 5 Dec)
    if (!c.admin && ms < SKY_MIN_MS) return Object.assign(no('fast'), { wait: SKY_MIN_MS - ms });   // (the game waits and asks again — the run is kept: Methee 5 Dec lost 3 runs to this)
    if (msEnd > (SKY_SECS + 30) * 1000) return no('time');
    const t = d.t, first = t > sk.best; mem.sky = null; delete sk.run; if (first) sk.best = t;
    const loot = skyLoot(t, c.rnd), gold = skyGold(t), toMail: MailLoot[] = [];
    s.gold += gold;
    for (const [id, q] of Object.entries(loot)) if (!addItem(s, id, q)) toMail.push({ id, qty: q, rar: itemDef(id).rarity });
    const mailed = toMail.length > 0 && !!addLootMail(s, { from: '☁ บันไดสู่สรวง', title: `รางวัลขั้น ${t}`, text: 'กระเป๋าเต็ม — รางวัลมาอยู่ที่นี่' }, toMail, c.now);
    const r = { ok: true, t, first, gold, loot, mailed, best: sk.best, left: Math.max(0, SKY_RUNS - sk.used) };
    (sk as { lc?: { at: number; r: object } }).lc = { at: c.now, r }; return r;
  },
  towerClear(s: GameState, _a: object, c: Ctx) {
    const t = towerOf(s, c.now), run = t.run;
    // (the server's memory is lost when it restarts mid-floor: the floor kept on the character still counts, its kills on trust)
    const d: { f: number; start: number; kills: number; endT?: number; trust?: boolean } | null = mem.tower && isTower(mem.map) ? mem.tower : run && c.now - run.at < (TOWER_SECS + 30) * 1000 + CLAIM_GRACE ? { f: run.f, start: run.at, kills: towerCount(run.f), trust: true } : null;
    // (players 28 Nov: "the floor did not move on" — the answer to a clear was lost while the connection dropped: the game asks
    //  again and gets the same answer, paid once)
    const lc = (t as { lc?: { at: number; r: object } }).lc;
    if (!d && lc && c.now - lc.at < LC_KEEP) return Object.assign({}, lc.r, { again: true }) as never;
    if (!d) return no('map');
    const ms = c.now - d.start;
    if (d.kills < clearFloor(towerCount(d.f)) && !(c.now < TOWER_OLD_UNTIL && d.kills >= towerOldCount(d.f) - 1)) return Object.assign(no('kills'), { got: d.kills, need: towerCount(d.f) });   // (one short is let through, with numbers when refused — StormWizard 29 Nov)   // (a game not refreshed since the update: its old floor, for a day)
    if (!c.admin && ms < towerMinMs(d.f)) return no('fast');
    if ((d.endT ?? c.now) - d.start - (d.endT || !d.trust ? 0 : CLAIM_GRACE) > (TOWER_SECS + 30) * 1000) return no('time');   // (🛜 the last kill's time, not the claim's)
    const f = d.f, first = f > t.best, short = Math.max(0, towerCount(f) - d.kills); mem.tower = null; delete t.run;
    TOWER_CUR.f = f;
    const gold = towerGold(f, first), shards = towerShards(f, first), gear: { id: string; rar: number; set?: string; dis?: { shards: number; cores: number } }[] = [];
    // (players 28 Nov: "the shards never came") a full bag lost them — what does not fit goes to the mailbox, always received
    const toMail: MailLoot[] = [];
    s.gold += gold; if (shards && !addItem(s, 'mana_shard', shards)) toMail.push({ id: 'mana_shard', qty: shards, rar: itemDef('mana_shard').rarity });
    if (first && towerBossFloor(f)) {   // a boss floor the first time: a set piece of its land, Rare or better
      const st = towerStage(f), set = setBlocked(s, c.now) ? undefined : LAND_SET[st.land.id], rar = Math.max(2, Math.min(5, rollSetRarity(c.rnd, st.mf, 2))), b = pickBase(c.rnd, rar, s.cls), gr = { ...makeGear(c.rnd, b.id, rar), ...(set ? { set } : {}) };
      const y = autoDis(s, itemDef(b.id).rarity, rar, !!set, c.now);   // (👑 VIP auto-dismantle holds here too)
      if (y) { if (!addItem(s, 'mana_shard', y.shards)) toMail.push({ id: 'mana_shard', qty: y.shards, rar: itemDef('mana_shard').rarity }); if (y.cores && !addItem(s, 'ancient_core', y.cores)) toMail.push({ id: 'ancient_core', qty: y.cores, rar: itemDef('ancient_core').rarity }); }
      else if (!addItem(s, b.id, 1, 0, gr)) toMail.push({ id: b.id, qty: 1, rar, aff: gr.aff, set });
      gear.push(y ? { id: b.id, rar, set, dis: y } : { id: b.id, rar, set }); if (rar >= 5) news.push({ t: c.now, name: s.name || 'ผู้เล่น', item: b.id, rar });
    }
    const boxes = towerBoxes(f, first); if (boxes && !addItem(s, 'secret_box', boxes)) toMail.push({ id: 'secret_box', qty: boxes, rar: itemDef('secret_box').rarity });   // 🎁 (director 28 Nov)
    const mailed = toMail.length > 0 && !!addLootMail(s, { from: '🗼 หอคอยต้องสาป', title: `รางวัลชั้น ${f}`, text: 'กระเป๋าเต็ม — รางวัลจากหอคอยมาอยู่ที่นี่' }, toMail, c.now);
    let title = '';
    if (first && TOWER_TITLES[f]) { const ts = titlesOf(s); if (!ts.includes(TOWER_TITLES[f])) { ts.push(TOWER_TITLES[f]); title = TOWER_TITLES[f]; } }
    if (first) t.best = f;
    { const q = s as { twTop?: number }; if (f > (q.twTop ?? 0)) q.twTop = f; }   // (🏛 the all-time board: the highest floor ever, never reset — systems/allTime.ts)
    wkMax(s, 'tower', f, c.now);   // (🏆 the weekly tower board: the highest floor cleared this week)
    if (f < TOWER_TOP) t.next = { f: f + 1, at: c.now };
    const out = { f, first, gold, shards, boxes, gear, title, best: t.best, next: f < TOWER_TOP ? f + 1 : 0, mailed, ...(short > 1 ? { short } : {}) };
    (t as { lc?: { at: number; r: object } }).lc = { at: c.now, r: out };
    return out;
  },
  /** 🎟 an extra dungeon ticket for gold (director): up to 3 a day, dearer each time — a gold sink, never for diamonds */
  dungeonTicket: (s: GameState, _a: object, c: Ctx) => {
    const d = dungeonRuns(s, c.now), n = d.extra ?? 0, price = TICKET_PRICES[n];
    if (price === undefined) return no('max');
    if (s.gold < price) return no('gold');
    s.gold -= price; (s as GameState & { dng: { extra?: number } }).dng.extra = n + 1;
    return { ok: true, price, bought: n + 1, ...dungeonRuns(s, c.now) };
  },
  /** tutorial finished (or skipped): one-time starter reward */
  tutorialDone: (s: GameState, _a: object) => (tutPay(s) ? { ok: true } : no('paid')),
  /** daily login calendar: one claim per day */
  /** daily login: every 7th day also gives a skill point */
  loginClaim: (s: GameState, _a: object, c: Ctx) => { const r = claimLogin(s, c.now); if (!r) return no('claimed'); if (r === 'bag') return no('bag'); passAdd(s, PASS_SEASON, 'login', c.now); const n = (s as { login?: { n: number } }).login?.n ?? 0, pt = n > 0 && n % 7 === 0; if (pt) bonusSkillPt(s); return Object.assign({}, r, { skillPt: pt ? 1 : 0 }); },
  /** test buttons — refused when DEV_TOOLS is off (must be off for OBT) */
  dev(s: GameState, a: { op: 'kit' | 'level' | 'vip' | 'diamonds' | 'guildFill' | 'guildTime' | 'guildAttack' | 'guildDefend' | 'mountDragon'; n?: number; name?: string; wreck?: Wreck }, c: Ctx): Refused | { got: string[] } {
    if (!DEV_TOOLS) return no('dev');
    if (a.op === 'mountDragon') { grantMount(s, 'dragon'); return { got: ['🐉 ได้มังกรเพลิง (ทดสอบ)'] }; }
    if (a.op === 'guildFill' || a.op === 'guildTime' || a.op === 'guildAttack' || a.op === 'guildDefend') return { got: devGuild(s, a.op, c.now, c.rnd, a.n, a.name, a.op === 'guildDefend' ? cleanWreck(a.wreck) : undefined) };
    if (a.op === 'kit') return { got: giveTestKit(s, 5, c.rnd) };
    if (a.op === 'level') testLevelUp(s, a.n ?? 10);
    else if (a.op === 'vip') grantVip(s, a.n ?? 3, c.now);
    else grantDiamonds(s, a.n ?? 1000);
    return { got: [] };
  },
};
// every handler ends with the warehouse cap (wood / stone / food never pile up past it)
for (const k of Object.keys(handlers) as (keyof typeof handlers)[]) {
  const fn = handlers[k] as unknown as (s: GameState, a: unknown, c: Ctx) => unknown;
  (handlers as Record<string, unknown>)[k] = (s: GameState, a: unknown, c: Ctx) => { const r = fn(s, a, c); clampRes(s); if (k === 'enterMap' && r && typeof r === 'object' && !('refused' in r)) mem.at = Number((a as { n?: number })?.n) || 0; return r; };   // (🏠 atHome: the map entered)
}
export type Handlers = typeof handlers;
