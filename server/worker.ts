// Mourncrown game server — Cloudflare Worker + D1 + Durable Objects (free plan). Deployed by tools/deploy_server.py.
import { packK, budAfter, heroDps, DPS_K } from '../src/server/hitCap';
import { comeback } from '../src/systems/comeback';
import { weekId, weekEnd, wkPay, wkExpire, WK_BOARDS, type WkBoard } from '../src/systems/weekly';
import { AT_BOARDS, AT_SHOW, AT_ADMIN, atBuild, atSnap, atRows, atMine, type AtLists, type AtSnap, type AtBoard } from '../src/systems/allTime';
import { fashionScore, fashionShow, honourGuard, type FParts } from '../src/systems/fashion';
import { podiumLook, type PLook } from '../src/systems/podium';
import { skinOn, setSkinEv, skinEvOn, SG_EVENT_DAYS, SKIN_EV_FIRST, SKIN_EV_XMAS, XMAS_END, type SkinEv } from '../src/systems/skinGacha';
import { SBOX, SBOX_MAX, SBOX_PRICE, sboxMilestones, sboxGive, sboxCapNow } from '../src/systems/secretBox';
import { PROMO, PROMO_MAX, PROMO_PER_POST, PROMO_WAIT_MAX, PROMO_DAY_MAX, promoGive } from '../src/systems/promoBox';
const NEW_VIP_MS = 86400000;   // 👑 (director 9 Dec) a new player's free VIP
const NEW_VIP_FROM = Date.UTC(2026, 11, 8, 17, 0);   // (9 Dec 00:00 Bangkok: the accounts made from then on)
import { REF_ON, REF_STEPS, stepBit, refStep, refStepText, REF_WING, REF_MAX, REF_DAYS, REF_AGE, REF_KILLS, refCode } from '../src/systems/refer';
import { loseWarBag, warBag, PVP_SHIELD_MS, pvpDamage, pvpEvade } from '../src/systems/pvp';
import { CHEST_LIFE, CHEST_OPEN_MS, CHEST_REACH, CHEST_SIGHT } from '../src/systems/pvpChest';
import { brRoundById, brZone, brResult, brPay, brRoll, BR_CHESTS, BR_DC_MS, BR_MIN_TEAMS, BR_TEAM_MAX, BR_ZONE_DMG, type BrPrize } from '../src/systems/br';
import { PVP_FEE } from '../src/systems/pvp';
import { isPvp, mapName, isFpk, FPK } from '../src/world/stages';
import { FPK_SHIELD_MS, FPK_DROP_MS, fpkRepeatOk, FPK_GATE } from '../src/systems/fpk';
import { blackHorseFix } from '../src/systems/diamondWheel';
import { handlers, useMem, newMem, type Mem } from '../src/server/handlers';
import { fwOn, fwClosed, fwGift, FW_BYE, FW_END } from '../src/systems/farewell';
import { moveCheck } from '../src/server/moveCheck';
import { ASN_EXTRA_DPS, UND_INV_MS, UND_PVP_K, undCdMs } from '../src/systems/assassin';
import { STAGES, WILD, stageOf, scaleStats } from '../src/world/stages';
import { MONSTERS, type MonsterKind } from '../src/data/monsters';
import { MapSim, mapOfRoom, gridOk, WB, DUMMY_REFILL, type Grid, type SimPlayer, type BossSnap } from '../src/server/mapSim';
import { itemDef, ITEMS, maxUpgrade, GEAR_SLOTS } from '../src/data/items';
import { isGear, makeGearFor, pickBase, makeGear, SSL } from '../src/systems/loot';
import { cvTarget } from '../src/systems/wpnConvert';
import { luckyReady, luckySlot, luckyRar, luckyPieces, luckyRestEnd } from '../src/systems/luckySet';
import { SETS } from '../src/data/sets';
import { invSize, newGameState, type GameState } from '../src/core/state';
import { addItem, countItem, removeItem } from '../src/systems/inventory';
import { activeFAura } from '../src/systems/fashionAura';
import { TRADE_LV, TRADE_AGE_DAYS, TRADE_DAILY, TRADE_TTL, EMPTY as T_EMPTY, checkOffer, takeOffer, giveOffer, roomFor, tradeDayStart, type Offer } from '../src/systems/trade';
import { MARKET_FEE, type Listing } from '../src/systems/market';
import { startNewGame } from '../src/core/save';
import { adminPlain, adminTestGifts } from '../src/systems/adminKit';
import { offSettle, offAway, offBack, type OffResult } from '../src/systems/offFarm';
import { goalProgress, rivals, type GuildState, rivalOf, raidedBy, weekOf, hallLv, type RaidHit, type Rival, botGuild, maxGuild } from '../src/systems/guild';
import { startWar, warTick, warDone, WAR_SECS, foeView, foeHit, foeKill } from '../src/systems/war';
import { dayKey } from '../src/systems/daily';
import { grantCbt } from '../src/systems/cbtGift';
import { ensureHomeVillage, homeFix } from '../src/systems/settlement';
import { ALTAR_ID, ALTAR_END, ALTAR_STEPS, altarOpen, altarExp, altarMe, altarOffer, altarBuy, ALTAR_START, ALTAR_TITLE, ALTAR_TOP_N } from '../src/systems/altar';
import { titlesOf } from '../src/data/achievements';
import { EV_EXP } from '../src/systems/evExp';
import { addMail, addLootMail, takeMailAll, cleanGift, giftText, mailOf, type Gift } from '../src/systems/mail';
import { CBT_ACTIVE, cbtGot } from '../src/systems/cbtGift';
import { GUILD_MAX } from '../src/data/guild';
import { packOf, packDiamonds, promoVip, promoWing, slipTime, qrCheck, qrWithAmount, slipVerdict, OWNER_TAILS, SLIP_PER_HOUR, SLIP_MAX_AGE_MS, type SlipData } from '../src/systems/topup';
import { skinSaleOf, skinSaleOpen, grantSaleSkin } from '../src/systems/skinShop';
import { grantDiamonds, grantVip, vipTier } from '../src/systems/premium';
import { activePet, activeFox, nameColorCode, cosOwned, auraOf } from '../src/systems/cosmetics';
import { activeSnake, activeFairy, activeSquidPet, snakeGift } from '../src/systems/cosmetics';
import { charList, createChar, switchChar } from '../src/systems/chars';
import { supCount, supSeasonOn, supSet, supTier, type SupSeason } from '../src/systems/supporter';
import { KEEP_OPTS, ALWAYS_KEEP, wipeSave, wipeSummary } from '../src/systems/obtWipe';
import { WING_BY_ID } from '../src/data/wings';
import { xmasGift } from '../src/systems/xmas';
import { XMAS, XMAS_ID, XMAS_STEPS, XMAS_UNTIL, xmasOpen, xmasGive, xmasMe, xmasPct } from '../src/systems/xmasTree';
import { towerMonth } from '../src/systems/tower';
import { MOUNTS } from '../src/data/mounts';
import { isTeamDng, tdTeamK, tdDmgK, TD_BUFF, tdPartyOfRoom, TD_WAVES, TD_SECS } from '../src/systems/teamDungeon';
import { isRaid, isHeaven, heavenStage, isWbMap, isArena, isRelax, RELAX_PVP, HEAVEN, HEAVEN_BANDS, HEAVEN_CH, isDivine, divStage } from '../src/world/stages';
import { divinePower, divMapOf, divK, GOD_WEAPON, GOD_PIECE, pullGodPay, pullGod, dvToSlots, SSL_SERVER_WEEK, SSL_SET, sslAllowed, sslWeekLeft, sslTake } from '../src/systems/divine';
import { LAND_SET } from '../src/data/sets';
import { setBlocked } from '../src/systems/luckySet';
import { EGG_ID, EGG_START, EGG_END, EGG_SW, EGG_SHOP, EGG_SSL_MAX, eggOpen, eggMe, eggMelt, eggBuyCheck, eggPay, eggGive, eggSlPiece } from '../src/systems/eggEvent';
import { grantComp, COMP_V } from '../src/systems/compGift';
import { arenaEnds, arenaFightAt, arenaPhase, arenaRows, arenaResult, ARENA_RESPAWN_MS, ARENA_SHIELD_MS, type ArenaScore, type ArenaSession } from '../src/systems/arena';
import { WB_EV_FIRST, WB_CHAIN, WB_DAYS, WB_HP, WB_MIN, WB_BANDS, wbBand, wbOpen, milesCrossed, giveWb, rankReward, topReward, fmtDmg, pickWbEv, isDaily, type WbEv } from '../src/systems/worldBoss';
import { TOWN_BLDS, TOWN_NAME, setTown, repairNeed, repairPoints, repairProgress, isRepaired, type TownRow, type TownBld } from '../src/systems/town';
import { RAID_SECS, RAID_MIN_KILLS, RAID_ON, raidChest, nextRaid, type RaidPlan } from '../src/systems/townRaid';
import { gainExp, derive, extraPts } from '../src/systems/stats';
import { formBonus, passiveBonus } from '../src/systems/passives';
import { disNet, sellBag, DIS_NET_SKIP } from '../src/systems/inventory';
import type { RaidRun } from '../src/server/mapSim';
import { BOT_ROOM_MAX, botRoomOk, botsIn } from '../src/systems/bots';
import { setPassSeason, passOn, passBuy, passAdd, PASS_SEASON, PASS_FLAGS, type PassSeason, plateLook, PLATE_MAX } from '../src/systems/seasonPass';
import { PHEAL_R, PHEAL_MAX, PHEAL_MIN_MS } from '../src/systems/partyHeal';
import { newBook, invite as pInvite, answer as pAnswer, leave as pLeave, lobbyMake, lobbyJoin, lobbySet, lobbyStart, LOBBY_INVITE_MS, partyOf, sweep as pSweep, view as pView, bookJson, bookFrom, PARTY_NEAR, PNEAR_MS, HAM_BOSS, type PartyBook } from '../src/systems/party';
// Step 1 (now): accounts (a guest account per device, Google login links it so any device loads the same hero) and the
// save kept on the server. ⚠️ The save is still WRITTEN by the game on the player's device — the server stores it but does
// not yet decide the rules; step 2 moves src/server/handlers.ts here (docs/ONLINE_RISKS.md).
interface D1Result<T> { results: T[] }
interface D1Stmt { bind(...v: unknown[]): D1Stmt; first<T>(): Promise<T | null>; run(): Promise<unknown>; all<T>(): Promise<D1Result<T>> }
interface DOState { acceptWebSocket(ws: WebSocket, tags?: string[]): void; getWebSockets(tag?: string): WebSocket[]; waitUntil?(p: Promise<unknown>): void; setWebSocketAutoResponse?(pair: unknown): void; getWebSocketAutoResponseTimestamp?(ws: WebSocket): Date | null }
declare const WebSocketRequestResponsePair: (new (req: string, res: string) => unknown) | undefined;
/** 📶 (director 1 Dec: "make the connection solid") the games ping every 15 s; Cloudflare answers "pong" itself — the object is
 *  not woken, nothing billed for time — so a dead link (phone switching Wi-Fi / 4G) is seen and remade in seconds */
function autoPong(state: DOState) { try { if (typeof WebSocketRequestResponsePair !== 'undefined' && WebSocketRequestResponsePair) state.setWebSocketAutoResponse?.(new WebSocketRequestResponsePair('ping', 'pong')); } catch { /* older runtime: the games fall back to their own timer */ } }
interface DONamespace { idFromName(n: string): unknown; get(id: unknown): { fetch(r: Request): Promise<Response> } }
interface Env { DB: { prepare(sql: string): D1Stmt; batch(list: D1Stmt[]): Promise<unknown> }; GOOGLE_CLIENT_ID?: string; ADMINS?: string; MAX_ONLINE?: string; DAY_HOURS?: string; THUNDER_API_KEY?: string; THUNDER_URL?: string; ROOM: DONamespace; PLAYER: DONamespace; GUILD: DONamespace }
declare const WebSocketPair: { new(): { 0: WebSocket; 1: WebSocket } };
type WSX = WebSocket & { serializeAttachment(v: unknown): void; deserializeAttachment(): unknown; accept?: () => void };

/** small settings kept in D1 (the top-up QR, open / closed) */
async function kvGet(env: Env, k: string) { return (await env.DB.prepare('SELECT v FROM kv WHERE k = ?').bind(k).first<{ v: string }>())?.v ?? ''; }
/** 🎟 the season pass's season (back office → kv 'pass_season'), kept a minute; the rules read it (src/systems/seasonPass.ts) */
let passC: { at: number; z: PassSeason | null } | null = null;
async function passSeason(env: Env) {
  if (!passC || Date.now() - passC.at > 60000) { let z: PassSeason | null = null; try { const v = await kvGet(env, 'pass_season'); z = v ? JSON.parse(v) : null; } catch { z = null; } passC = { at: Date.now(), z }; }
  setPassSeason(passC.z); return passC.z;
}
/** 🎁 the skin chest event (back office → kv 'skin_ev'), kept a minute; the rules read it (src/systems/skinGacha.ts) */
let skinEvC: { at: number; z: SkinEv | null } | null = null;
/** 📣 the post event on / off (back office, D1 kv 'promo_on'; nothing set = on) — read at most once a minute */
let promoC: { at: number; on: boolean } | null = null;
/** 🔥 gear fusion on / off (director 2 Dec: "take it out of the game, a switch in the back office"; D1 kv 'fuse_on'; nothing set = OFF) */
let fuseC: { at: number; on: boolean } | null = null;
async function fuseOn(env: Env) { if (!fuseC || Date.now() - fuseC.at > 60000) { let on = false; try { on = (await kvGet(env, 'fuse_on')) === 'on'; } catch { /* keep off */ } fuseC = { at: Date.now(), on }; } return fuseC.on; }
async function promoOn(env: Env) { if (!promoC || Date.now() - promoC.at > 60000) { let on = true; try { on = (await kvGet(env, 'promo_on')) !== 'off'; } catch { /* keep on */ } promoC = { at: Date.now(), on }; } return promoC.on; }
async function skinEvent(env: Env) {
  if (!skinEvC || Date.now() - skinEvC.at > 60000) { let z: SkinEv | null = null; try { const v = await kvGet(env, 'skin_ev'); z = v === 'off' ? null : v ? JSON.parse(v) : SKIN_EV_FIRST; if (z && Date.now() >= z.to && Date.now() < XMAS_END) z = SKIN_EV_XMAS; /* (🎄 nothing running / the last one over: the Christmas box until 25 Dec — director 2 Dec) */ /* (nothing set: the first event) */ } catch { z = null; } skinEvC = { at: Date.now(), z }; }
  setSkinEv(skinEvC.z); return skinEvC.z;
}
/** 🌋 the world boss event (back office → kv 'wboss': 'off' / a JSON event; nothing set = the first event), kept a minute */
let wbEvC: { at: number; z: WbEv | null; big: WbEv | null } | null = null;
async function wbossEvent(env: Env) {
  if (!wbEvC || Date.now() - wbEvC.at > 60000) { let z: WbEv | null = null; try { const v = await kvGet(env, 'wboss'); z = v === 'off' ? null : v ? JSON.parse(v) : WB_EV_FIRST; } catch { z = WB_EV_FIRST; } for (const nx of WB_CHAIN) if (z && z.to <= nx.from && Date.now() >= Math.max(nx.from - 3 * 864e5, z.to + 3600000)) z = nx; /* (an hour after the last one ended: its end-of-event rewards are paid first — the room starts over on a new id) */ let dz = pickWbEv(z); if (dz?.daily) { const h = Number(await kvGet(env, 'wbd_hp').catch(() => null)); if (h > 0) dz = { ...dz, hp: Math.min(1e12, Math.floor(h)) }; } /* (back office kv 'wbd_hp' sizes the daily boss) */ wbEvC = { at: Date.now(), z: dz, big: z };   /* (🌅 the daily boss between the big rounds — director 15 Dec) */ }   // (🌋 the next event takes over 3 days before it starts, once the old one is over — the back office can still move / stop it)
  return wbEvC.z;
}
/** the big round only (the back office edits it — never the daily boss) */
async function wbossBig(env: Env) { await wbossEvent(env); return wbEvC?.big ?? null;
}
/** 🛡 what a hero really owns / wears, for the map rooms (a hacked game can't show others wings, mounts, auras... it hasn't got) */
type Looks = { /** 💎 the gacha skin worn (src/systems/skinGacha.ts) */ sko?: string; w: string[]; m: string[]; pe: number; fo: number; sn: number; fy: number; sq: number; nc: number; sk: number; wu: number; a: number; au: string };
function ownLooks(s: GameState): Looks {
  const p = s as GameState & { wings?: string[]; mounts?: string[] }, wpn = s.equip?.weapon != null ? s.inventory.find(i => i.uid === s.equip.weapon)?.upg ?? 0 : 0;
  return { w: p.wings ?? [], m: p.mounts ?? [], pe: activePet(s) ? 1 : 0, fo: activeFox(s) ? 1 : 0, sn: activeSnake(s) ? 1 : 0, fy: activeFairy(s) ? 1 : 0, sq: activeSquidPet(s) ? 1 : 0, nc: nameColorCode(s), sk: cosOwned(s, 'horse') ? 1 : 0, wu: wpn >= 10 ? 2 : wpn >= 5 ? 1 : 0, a: auraOf(s, vipTier(s)), au: activeFAura(s) ?? '', sko: skinOn(s) ?? '' };
}
/** 🤖 how many of the village's own heroes may live in one room (src/systems/bots.ts) — D1 kv 'bots' ('0' = none), kept a minute */
let botsC: { at: number; n: number } | null = null;
/** 🤖 the village heroes out now in all rooms, as many as the back office sets — added to the online number players see
 *  (director 23 Nov: the number follows the bots really walking about); never in the money cap or the admin's real count */
async function botsNow(env: Env, now = Date.now()) {
  const n = await botsPerRoom(env); if (!n) return 0;
  let k = botsIn('v', now, n).length; for (let i = 1; i <= 50; i++) k += botsIn('m' + i, now, n).length;
  return k;
}
async function botsPerRoom(env: Env) {
  if (botsC && Date.now() - botsC.at < 60000) return botsC.n;
  let n = BOT_ROOM_MAX; try { const v = await kvGet(env, 'bots'); if (v !== '') n = Math.max(0, Math.min(12, Number(v) || 0)); } catch { /* the default */ }
  botsC = { at: Date.now(), n }; return n;
}
/** 🏘 the central buildings + the next raid (D1), read at most every 20 s per server copy (shared by its objects) */
let townC: { at: number; rows: TownRow[]; plan: RaidPlan | null } = { at: 0, rows: [], plan: null };
async function townInfo(env: Env, fresh = false) {
  const now = Date.now();
  if (fresh || now - townC.at > 20000) {
    try {
      const rows = (await env.DB.prepare('SELECT bid, broken, at, donated, need, donors FROM town').all<TownRow & { donors: string | null }>()).results;
      const pv = await kvGet(env, 'raid_plan'); let set: RaidPlan | null = null; try { set = pv ? JSON.parse(pv) : null; } catch { set = null; }
      const plan = RAID_ON ? nextRaid(now, set) : null;   // (the daily 12:00 / 18:00 / 21:00 raid, or a time the admin set — none while paused)
      townC = { at: now, rows, plan };
    } catch { townC.at = now - 10000; }   // (the database is busy: try again in 10 s)
    setTown(townC.rows, now);
  }
  return townC;
}
/** 🔥 the altar event (src/systems/altar.ts): the server's bar, when each step was reached, the back office's stop — cached 20 s
 *  in this worker; sets the server-wide EXP bonus the rules read (systems/evExp.ts) */
let altarC: { at: number; off: boolean; total: number; when: (number | undefined)[] } = { at: 0, off: false, total: 0, when: [] };
async function altarState(env: Env, fresh = false) {
  const now = Date.now();
  if (fresh || now - altarC.at > 20000) {
    try {
      const rows = (await env.DB.prepare("SELECT k, v FROM kv WHERE k = 'altar_off' OR k = ?1 OR k LIKE ?2").bind('altar_tot:' + ALTAR_ID, 'altar_t:' + ALTAR_ID + ':%').all<{ k: string; v: string }>()).results;
      const when: (number | undefined)[] = []; let total = 0, off = false;
      for (const r of rows) { if (r.k === 'altar_off') off = r.v === 'on'; else if (r.k.startsWith('altar_tot:')) total = Number(r.v) || 0; else when[Number(r.k.split(':')[2])] = Number(r.v) || undefined; }
      altarC = { at: now, off, total, when };
    } catch { altarC.at = now - 10000; }
  }
  const x = altarC.off ? { pct: 0, until: 0 } : altarExp(altarC.when, now); EV_EXP.pct = x.pct; EV_EXP.until = x.until;
  return altarC;
}
const altarLive = (now = Date.now()) => altarOpen(now) && !altarC.off;
/** 🎄 the Christmas trees given by the whole server (src/systems/xmasTree.ts), cached 20 s in this worker — the rules read XMAS.total */
let xmasC = 0;
async function xmasState(env: Env, fresh = false) {
  const now = Date.now(); if (!fresh && now - xmasC < 20000) return XMAS.total; xmasC = now;
  try { const r = await env.DB.prepare('SELECT CAST(v AS INTEGER) AS v FROM kv WHERE k = ?').bind('xmas_tot:' + XMAS_ID).first<{ v: number }>(); XMAS.total = Number(r?.v) || 0; } catch { xmasC = now - 10000; }
  return XMAS.total;
}
const hvChC = new Map<number, { at: number; n: number[] }>();   // (🪽 the channels' head counts, cached in this worker)
let altarTopC: { at: number; v: { name: string; pts: number }[] } | null = null;
async function altarTop(env: Env) {
  if (!altarTopC || Date.now() - altarTopC.at > 30000) {
    const rows = (await env.DB.prepare("SELECT a.name AS name, CAST(k.v AS INTEGER) AS pts FROM kv k LEFT JOIN accounts a ON a.id = substr(k.k, ?2) WHERE k.k LIKE ?1 ORDER BY CAST(k.v AS INTEGER) DESC LIMIT 10").bind(`altar_p:${ALTAR_ID}:%`, `altar_p:${ALTAR_ID}:`.length + 1).all<{ name: string | null; pts: number }>().catch(() => ({ results: [] as { name: string | null; pts: number }[] }))).results;
    altarTopC = { at: Date.now(), v: rows.map(r => ({ name: r.name || 'ผู้เล่น', pts: r.pts })) };
  }
  return { top: altarTopC.v };
}
let wallC: { at: number; v: { name: string; tier: number }[] } | null = null;   // (👑 the supporters' wall, cached in this worker)
/** 🥚 the egg event's back-office switch (kv 'egg_off'), read at most every 30 s — EGG_SW tells the rules (src/systems/eggEvent.ts) */
let eggSwT = 0;
async function eggState(env: Env, fresh = false) {
  if (!fresh && Date.now() - eggSwT < 30000) return;
  eggSwT = Date.now();
  try { const r = await env.DB.prepare("SELECT v FROM kv WHERE k = 'egg_off'").first<{ v: string }>(); EGG_SW.off = r?.v === 'on'; } catch { eggSwT -= 20000; }
}
async function kvSet(env: Env, k: string, v: string) { await env.DB.prepare('INSERT INTO kv (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at').bind(k, v, Date.now()).run(); }
// 🏆 the weekly boards (src/systems/weekly.ts): read from the saves (the server writes `wk` / `wkPrev`); real players only —
//  not the admin, not banned, not the AI's test heroes (the same rule as the back office)
const WK_REAL = "a.banned = 0 AND NOT (a.google_sub IS NULL AND (json_extract(s.data,'$.tut') = 99 OR json_extract(s.data,'$.tut') IS NULL OR (CAST(json_extract(s.data,'$.level') AS INTEGER) >= 9 AND COALESCE(json_extract(s.data,'$.playTime'),0) < 120)))";
async function wkTop(env: Env, w: number, k: WkBoard, n: number) {
  if (!WK_BOARDS.some(b => b.k === k)) return [];
  const admins = (env.ADMINS ?? '').split(',').filter(Boolean), notAdmin = admins.length ? `AND a.id NOT IN (${admins.map((_, i) => `?${i + 2}`).join(',')})` : '';   // (numbered like ?1 — never mixed with plain ?)
  const v = `CASE WHEN json_extract(s.data,'$.wk.w') = ?1 THEN json_extract(s.data,'$.wk.${k}') WHEN json_extract(s.data,'$.wkPrev.w') = ?1 THEN json_extract(s.data,'$.wkPrev.${k}') ELSE 0 END`;
  // (a tie: whoever got there first — the time the number last went up; the tower's older saves: their last clear's time)
  const at = `COALESCE(CASE WHEN json_extract(s.data,'$.wk.w') = ?1 THEN json_extract(s.data,'$.wk.${k}At') WHEN json_extract(s.data,'$.wkPrev.w') = ?1 THEN json_extract(s.data,'$.wkPrev.${k}At') END${k === 'tower' ? ", json_extract(s.data,'$.tw.lc.at')" : ''}, 9e15)`;
  return (await env.DB.prepare(`SELECT s.id, COALESCE(a.name, json_extract(s.data,'$.name')) AS name, json_extract(s.data,'$.level') AS lv, json_extract(s.data,'$.cls') AS cls, ${v} AS v FROM saves s JOIN accounts a ON a.id = s.id WHERE ${WK_REAL} ${notAdmin.replace(/\?/g, () => '?')} AND ${v} > 0 ORDER BY v DESC, ${at} ASC LIMIT ${Math.max(1, Math.min(50, n))}`)
    .bind(w, ...admins).all<{ id: string; name: string | null; lv: number; cls: string; v: number }>()).results;
}
let towerC: { at: number; m: string; out: unknown } | null = null;
/** 🗼 the tower: this month's highest floors (real players only, as the weekly boards) — kept a minute */
async function towerTop(env: Env) {
  const now = Date.now(), m = towerMonth(now);
  if (towerC && towerC.m === m && now - towerC.at < 60000) return towerC.out;
  const admins = (env.ADMINS ?? '').split(',').filter(Boolean), notAdmin = admins.length ? `AND a.id NOT IN (${admins.map((_, i) => `?${i + 2}`).join(',')})` : '';
  const rows = (await env.DB.prepare(`SELECT COALESCE(a.name, json_extract(s.data,'$.name')) AS name, json_extract(s.data,'$.level') AS lv, json_extract(s.data,'$.cls') AS cls, json_extract(s.data,'$.tw.best') AS v FROM saves s JOIN accounts a ON a.id = s.id WHERE json_extract(s.data,'$.tw.m') = ?1 AND json_extract(s.data,'$.tw.best') > 0 AND ${WK_REAL} ${notAdmin} ORDER BY v DESC LIMIT 10`)
    .bind(m, ...admins).all<{ name: string | null; lv: number; cls: string; v: number }>()).results;
  const out = { m, top: rows.map(r => ({ name: r.name ?? '?', lv: r.lv, cls: r.cls, v: r.v })) };
  towerC = { at: now, m, out }; return out;
}
let wkBoardC: { at: number; w: number; out: unknown } | null = null;
/** this week's boards (top 10 each) + last week's winners — kept a minute */
async function wkBoards(env: Env) {
  const now = Date.now(), w = weekId(now);
  if (wkBoardC && wkBoardC.w === w && now - wkBoardC.at < 60000) return wkBoardC.out;
  const out: Record<string, unknown> = { w, ends: weekEnd(w), boards: {}, last: {} };
  const top3 = new Set<string>(), rowsOf: Record<string, Awaited<ReturnType<typeof wkTop>>> = {};
  for (const b of WK_BOARDS) { rowsOf[b.k] = await wkTop(env, w, b.k, 10); rowsOf[b.k].slice(0, 3).forEach(r => top3.add(r.id)); }
  // 🏆 the podium (src/systems/podium.ts): what places 1-3 wear, from their saves
  const looks = new Map<string, PLook>();
  if (top3.size) { const ids = [...top3]; for (const r of (await env.DB.prepare(`SELECT id, data FROM saves WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all<{ id: string; data: string }>()).results) { try { looks.set(r.id, podiumLook(JSON.parse(r.data) as GameState, now)); } catch { /* a broken save: no look */ } } }
  for (const b of WK_BOARDS) {
    (out.boards as Record<string, unknown>)[b.k] = rowsOf[b.k].map((r, i) => ({ name: r.name ?? '?', lv: r.lv, cls: r.cls, v: r.v, ...(i < 3 && looks.has(r.id) ? { look: looks.get(r.id) } : {}) }));
    (out.last as Record<string, unknown>)[b.k] = (await wkTop(env, w - 1, b.k, 3)).map(r => ({ name: r.name ?? '?', v: r.v }));
  }
  wkBoardC = { at: now, w, out }; return out;
}
// 🏛 the all-time boards (src/systems/allTime.ts): every real player's save at most a minute old (a save reaches the database
// within 30 s), worked out here and kept a minute; an hourly snapshot of the top 200 in kv 'atS:<hour>' gives the 24-hour growth
let atC: { at: number; L: AtLists; old: AtSnap | null } | null = null;
async function atLists(env: Env) {
  const now = Date.now();
  if (atC && now - atC.at < 60000) return atC;
  const admins = (env.ADMINS ?? '').split(',').filter(Boolean), notAdmin = admins.length ? `AND a.id NOT IN (${admins.map((_, i) => `?${i + 1}`).join(',')})` : '';
  // (only saves that can reach a board: the rest of the server's 1,500+ saves are never read)
  const maybe = "(CAST(json_extract(s.data,'$.level') AS INTEGER) >= 30 OR json_extract(s.data,'$.alts') IS NOT NULL OR CAST(json_extract(s.data,'$.gold') AS INTEGER) >= 50000 OR json_extract(s.data,'$.twTop') > 0 OR CAST(json_extract(s.data,'$.tw.best') AS INTEGER) >= 10)";
  const rows = (await env.DB.prepare(`SELECT s.id, a.name AS name, s.data FROM saves s JOIN accounts a ON a.id = s.id WHERE ${WK_REAL} ${notAdmin} AND ${maybe}`).bind(...admins).all<{ id: string; name: string | null; data: string }>()).results;
  const saves: { id: string; name: string | null; s: GameState }[] = [];
  // (a save not loaded since GOD was taken back still holds it: read it as it will be — the parsed copy is thrown away after)
  for (const r of rows) { try { const s = JSON.parse(r.data) as GameState; if (r.data.includes('"god_')) pullGod(s); saves.push({ id: r.id, name: r.name, s }); } catch { /* a broken save: not on the boards */ } }
  const L = atBuild(saves), hour = Math.floor(now / 3600000), hk = 'atS:' + hour;
  try {
    if (!(await env.DB.prepare('SELECT 1 AS x FROM kv WHERE k = ?').bind(hk).first())) {
      await kvSet(env, hk, JSON.stringify(atSnap(L)));
      await env.DB.prepare("DELETE FROM kv WHERE k LIKE 'atS:%' AND at < ?").bind(now - 50 * 3600000).run();
    }
  } catch { /* the snapshot waits for the next minute */ }
  let old: AtSnap | null = null;
  try { const o = await env.DB.prepare("SELECT v FROM kv WHERE k LIKE 'atS:%' AND at <= ? AND at >= ? ORDER BY at DESC LIMIT 1").bind(now - 24 * 3600000, now - 48 * 3600000).first<{ v: string }>(); if (o?.v) old = JSON.parse(o.v) as AtSnap; } catch { old = null; }
  atC = { at: now, L, old }; return atC;
}
async function atView(env: Env, meId: string) {
  const c = await atLists(env), boards: Record<string, unknown> = {}, mine: Record<string, unknown> = {};
  for (const b of AT_BOARDS) { boards[b.k] = atRows(c.L, b.k, c.old, AT_SHOW).map(({ key: _k, ...r }) => r); mine[b.k] = atMine(c.L, b.k, meId); }
  return { at: c.at, has24: !!c.old, boards, mine };
}
let fashionC: { at: number; out: unknown } | null = null;
/** 👑 the fashion thrones (src/systems/fashion.ts): the 3 richest wardrobes among real players, with their looks, rarest pet and
 *  mounts, and the honour guard — worked out from small parts of every save, kept 10 minutes */
async function fashionTop(env: Env) {
  const now = Date.now();
  if (fashionC && now - fashionC.at < 600000) return fashionC.out;
  const admins = (env.ADMINS ?? '').split(',').filter(Boolean), notAdmin = admins.length ? `AND a.id NOT IN (${admins.map((_, i) => `?${i + 1}`).join(',')})` : '';
  const j = (k: string) => `json_extract(s.data,'$.${k}') AS ${k}`;
  const rows = (await env.DB.prepare(`SELECT s.id, COALESCE(a.name, json_extract(s.data,'$.name')) AS name, ${['skins', 'wings', 'fauras', 'mounts', 'pets', 'nameColors'].map(j).join(', ')} FROM saves s JOIN accounts a ON a.id = s.id WHERE ${WK_REAL} ${notAdmin}`)
    .bind(...admins).all<{ id: string; name: string | null; skins: string | null; wings: string | null; fauras: string | null; mounts: string | null; pets: string | null; nameColors: string | null }>()).results;
  const P = (v: string | null) => { try { return v ? JSON.parse(v) : null; } catch { return null; } };
  const scored = rows.map(r => { const parts: FParts = { skins: P(r.skins), wings: P(r.wings), fauras: P(r.fauras), mounts: P(r.mounts), pets: P(r.pets), nameColors: P(r.nameColors) }; return { id: r.id, name: r.name ?? '?', parts, v: fashionScore(parts, now) }; })
    .filter(r => r.v > 0).sort((a, b) => b.v - a.v).slice(0, 3);
  const looks = new Map<string, PLook>();
  if (scored.length) for (const r of (await env.DB.prepare(`SELECT id, data FROM saves WHERE id IN (${scored.map(() => '?').join(',')})`).bind(...scored.map(r => r.id)).all<{ id: string; data: string }>()).results) { try { looks.set(r.id, podiumLook(JSON.parse(r.data) as GameState, now)); } catch { /* a broken save: no look */ } }
  const top = scored.map(r => ({ name: r.name, v: r.v, ...(looks.has(r.id) ? { look: looks.get(r.id) } : {}), ...fashionShow(r.parts) }));
  const out = { top, guard: honourGuard(top) };
  fashionC = { at: now, out }; return out;
}
let wkPaidW = 0;
/** last week's top 3 of each board get their title + gift (once: a kv row claims the week; each letter also pays once) */
async function wkPayout(env: Env) {
  const now = Date.now(), last = weekId(now) - 1; if (wkPaidW >= last) return;
  wkPaidW = last;
  if (await kvGet(env, 'wk_paid:' + last)) return;
  await kvSet(env, 'wk_paid:' + last, String(now));
  for (const b of WK_BOARDS) {
    const top = await wkTop(env, last, b.k, 3);
    await Promise.allSettled(top.map((r, i) => env.PLAYER.get(env.PLAYER.idFromName(r.id)).fetch(new Request('https://p/wkpay?id=' + r.id, { method: 'POST', body: JSON.stringify({ w: last, k: b.k, rank: i + 1 }) }))));
  }
}
/** a paid slip → the player's diamonds (the Player object skips a ref it already has) → the record says 'ok' */
async function payCredit(env: Env, id: string, ref: string, dia: number, thb: number, pack: string, at = Date.now()) {   // (at = when it was paid: the 🛍 12.12 VIP day)
  try {
    let zn: SupSeason | null = null; try { const v = await kvGet(env, 'sup_season'); zn = v ? JSON.parse(v) : null; } catch { zn = null; }   // (👑 supporter tiers count only inside the season the admin set)
    const r = await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/topup?id=' + id, { method: 'POST', body: JSON.stringify({ ref, dia, thb, pack, at, sup: supSeasonOn(zn, Date.now()) ? 1 : 0 }) }));
    if (!(await r.json() as { ok?: boolean }).ok) throw new Error('credit');
    await env.DB.prepare("UPDATE payments SET status = 'ok' WHERE ref = ?").bind(ref).run(); return true;
  } catch { await flag(env, id, 'pay:credit', `${ref} ${pack} ${dia}💎 — not given yet (back office → 💳 → ส่งเพชรอีกครั้ง)`); return false; }
}

const ORIGINS = ['https://seeker6131.github.io', 'https://mourncrown.pages.dev', 'https://mourncrown.com', 'https://www.mourncrown.com', 'http://localhost:5174', 'http://localhost:5180', 'http://localhost:4173', 'http://localhost:5173'];
const MAX_SAVE = 900_000;          // bytes of save JSON
const SAVE_GAP = 3000;             // ms between two saves of one account
const NEW_PER_HOUR = 20;           // new guest accounts per IP per hour

const enc = new TextEncoder();
async function sha(s: string) { const d = await crypto.subtle.digest('SHA-256', enc.encode(s)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }
function rand(n = 32) { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); }

function cors(req: Request) {
  const o = req.headers.get('Origin') ?? '';
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS', 'Access-Control-Allow-Headers': 'content-type,x-mc-token', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
}
const json = (req: Request, body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...cors(req) } });

/** the account a device's token belongs to: the account's first device (accounts.token_hash) or any device that signed
 *  in with Google later (sessions) — several devices stay signed in at once (a new sign-in no longer logs the others out) */
async function byToken(env: Env, t: string) {
  if (!t || t.length < 32 || t.length > 128) return null;
  return env.DB.prepare('SELECT id, google_sub, name FROM accounts WHERE banned = 0 AND (token_hash = ?1 OR id = (SELECT id FROM sessions WHERE token_hash = ?1))').bind(await sha(t)).first<{ id: string; google_sub: string | null; name: string | null }>();
}
/** the money cap (director, server/cf.json limits): at most MAX_ONLINE players at once and DAY_HOURS player-hours a day
 *  (Cloudflare has no spending limit of its own). Someone already playing always gets back in; the admin always does. */
// 🔧 maintenance (back office → 🧹 OBT): players cannot come online, the admin can · 🧹 the time of the last wipe (a server
// object holding an older copy in memory drops it). Both read from D1 kv, kept 10 s in this worker.
let maintC: { at: number; v: { on: boolean; msg: string; since: number } | null } = { at: 0, v: null };
let arenaC: { at: number; v: ArenaSession | null } = { at: 0, v: null };
/** ⚔ the Golden Temple's opening (the back office's button) — kept 5 s */
/** (tests only) set the opening without the database */
export function __arenaSet(v: ArenaSession | null) { arenaC = { at: Number.MAX_SAFE_INTEGER, v }; }
async function arenaOf(env: Env): Promise<ArenaSession | null> { if (Date.now() - arenaC.at > 5000) { try { const v = await kvGet(env, 'arena'); arenaC = { at: Date.now(), v: v ? JSON.parse(v) : null }; } catch { arenaC.at = Date.now() - 3000; } } return arenaC.v; }
async function maintOf(env: Env) { if (fwClosed()) return { on: true, msg: FW_BYE, since: FW_END };   /* (🌅 the game closed for good — systems/farewell.ts) */ if (Date.now() - maintC.at > 10000) { try { const v = await kvGet(env, 'maint'); maintC = { at: Date.now(), v: v ? JSON.parse(v) : null }; } catch { maintC.at = Date.now() - 5000; } } return maintC.v?.on ? maintC.v : null; }
let wipeC = { at: 0, v: 0 };
/** the Thai day of the OBT wipe ('' before any) */
const obtDayOf = (t: number) => (t ? new Date(t + 7 * 3600000).toISOString().slice(0, 10) : '');
async function wipeAt(env: Env) { if (Date.now() - wipeC.at > 10000) { try { wipeC = { at: Date.now(), v: Number(await kvGet(env, 'wipe_at')) || 0 }; } catch { wipeC.at = Date.now() - 5000; } } return wipeC.v; }
const isAdminId = (env: Env, id: string) => (env.ADMINS ?? '').split(',').includes(id);
async function gate(env: Env, id: string): Promise<{ ok: boolean; why?: string; n?: number; max?: number; msg?: string }> {
  if ((env.ADMINS ?? '').split(',').includes(id)) return { ok: true };
  { const m = await maintOf(env); if (m) return { ok: false, why: 'maint', msg: m.msg }; }
  const max = Number(env.MAX_ONLINE) || 0, hours = Number(env.DAY_HOURS) || 0; if (!max && !hours) return { ok: true };
  try { return await (await env.ROOM.get(env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/gate', { method: 'POST', body: JSON.stringify({ id, max, hours }) }))).json() as { ok: boolean; why?: string }; }
  catch { return { ok: true }; }   // (the counter cannot answer: let them in)
}
/** a refused game socket: it opens, says why, and closes (4002 = the cap; the game waits a minute before trying again) */
function refuseWs(g: { why?: string; n?: number; max?: number; msg?: string }) {
  const pair = new WebSocketPair(), client = pair[0], server = pair[1] as WSX;
  server.accept?.(); server.send(JSON.stringify({ t: 'full', why: g.why ?? 'full', n: g.n ?? 0, max: g.max ?? 0, ...(g.msg ? { msg: g.msg } : {}) })); server.close(4002, 'cap');
  return new Response(null, { status: 101, webSocket: client } as ResponseInit);
}
async function who(req: Request, env: Env) {
  const a = await byToken(env, req.headers.get('x-mc-token') ?? '');
  if (a) await env.DB.prepare('UPDATE accounts SET seen = ? WHERE id = ?').bind(Date.now(), a.id).run();
  return a;
}
/** a device-move code lasts this long */
const XFER_MS = 10 * 60000;
/** (29 Nov: the game moved to mourncrown.com — GitHub locked, the old Pages site cannot be updated) a game opened on the OLD
 *  site is not let in: its whole screen says where to go (the maintenance screen it already has), and a guest (no Google)
 *  sees a move code of its own hero to type on the new site (📱 ใส่โค้ดย้ายเครื่อง). The admin still plays anywhere. */
const OLD_SITES = ['https://mourncrown.pages.dev', 'https://seeker6131.github.io'];
async function oldSite(req: Request, env: Env, a: { id: string }) {
  if (!OLD_SITES.includes(req.headers.get('Origin') ?? '') || isAdminId(env, a.id)) return null;
  const acc = await env.DB.prepare('SELECT google_sub FROM accounts WHERE id = ?').bind(a.id).first<{ google_sub: string | null }>();
  let msg = 'เกมย้ายบ้านแล้ว! เล่นต่อที่ mourncrown.com — เปิดลิงก์นี้ แล้วกด ลงชื่อเข้าใช้ด้วย Google บัญชีเดิม ตัวละครมาครบ' + ' | The game moved to mourncrown.com — open it and sign in with the same Google account.';
  {   // its own move code (kept 8 minutes, then a fresh one — the screen asks again every minute). (Mol2ez 30 Nov: "I never linked Google — nothing to tap": a hero linked to a Google account the player forgot gets the code too)
    const now = Date.now(), old = await env.DB.prepare('SELECT v, at FROM kv WHERE k = ?').bind('xferid:' + a.id).first<{ v: string; at: number }>();
    let code = old && now - old.at < XFER_MS - 2 * 60000 ? old.v : '';
    if (!code) {
      const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = new Uint8Array(8); crypto.getRandomValues(r); for (const x of r) code += A[x % A.length];
      if (old) await env.DB.prepare('DELETE FROM kv WHERE k = ?').bind('xfer:' + old.v).run();
      await env.DB.prepare('INSERT OR REPLACE INTO kv (k, v, at) VALUES (?, ?, ?), (?, ?, ?)').bind('xfer:' + code, a.id, now, 'xferid:' + a.id, code, now).run();
    }
    msg = acc?.google_sub ? `เกมย้ายบ้านแล้ว! เล่นต่อที่ mourncrown.com — กด ลงชื่อเข้าใช้ด้วย Google บัญชีเดิม หรือ (จำบัญชีไม่ได้) หน้าแรกกด 📱 ใส่โค้ดย้ายเครื่อง แล้วพิมพ์โค้ด ${code} (โค้ดเปลี่ยนเองทุกไม่กี่นาที ใช้โค้ดล่าสุดบนจอนี้) | The game moved to mourncrown.com — sign in with the same Google account, or tap 📱 (top left) and type ${code}` : `เกมย้ายบ้านแล้ว! เล่นต่อที่ mourncrown.com — ตัวละครนี้ยังไม่ผูก Google: ที่เว็บใหม่ หน้าแรกกด 📱 ใส่โค้ดย้ายเครื่อง แล้วพิมพ์โค้ด ${code} (โค้ดเปลี่ยนเองทุกไม่กี่นาที ใช้โค้ดล่าสุดบนจอนี้) | The game moved to mourncrown.com — on the new site tap 📱 (top left) and type ${code} (it changes every few minutes: use the newest one here).`;
  }
  return refuseWs({ why: 'maint', msg });
}
async function newAccount(env: Env, ipHash: string, sub: string | null) {
  const id = rand(12), token = rand(32), now = Date.now();
  await env.DB.prepare('INSERT INTO accounts (id, token_hash, google_sub, ip_hash, created, seen) VALUES (?, ?, ?, ?, ?, ?)').bind(id, await sha(token), sub, ipHash, now, now).run();
  return { id, token };
}
/** something looked wrong in a save: kept for the admin to look at (step 2 makes it impossible instead) */
async function flag(env: Env, id: string, what: string, detail: string) {
  await env.DB.prepare('INSERT INTO flags (id, at, what, detail) VALUES (?, ?, ?, ?)').bind(id, Date.now(), what, detail.slice(0, 200)).run();
}
/** player names: Thai / English letters, digits, _ — 2 to 16 characters; no staff look-alikes or rude words */
const BAD = ['admin', 'gm', 'moderator', 'mourncrown', 'support', 'ทีมงาน', 'แอดมิน', 'ผู้ดูแล', 'fuck', 'shit', 'bitch', 'dick', 'เหี้ย', 'ควย', 'สัส', 'เย็ด', 'ระยำ', 'ชาติหมา'];
function cleanName(raw: unknown) {
  const n = String(raw ?? '').normalize('NFC').trim();
  if (!/^[\u0E00-\u0E7FA-Za-z0-9_]{2,16}$/.test(n)) return null;
  const k = n.toLowerCase(); return BAD.some(b => k.includes(b)) ? null : n;
}
/** a Google sign-in credential (ID token) checked with Google: right app, not expired, e-mail verified */
async function googleSub(env: Env, credential: string) {
  if (!env.GOOGLE_CLIENT_ID || !credential || credential.length > 4096) return null;
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential)); if (!r.ok) return null;
  const p = await r.json() as { aud?: string; iss?: string; exp?: string; sub?: string };
  if (p.aud !== env.GOOGLE_CLIENT_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(p.iss ?? '') || Number(p.exp) * 1000 < Date.now() || !p.sub) return null;
  return p.sub;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    const url = new URL(req.url), path = url.pathname;
    try {
      if (path === '/' || path === '/health') return json(req, { ok: true, game: 'mourncrown', google: !!env.GOOGLE_CLIENT_ID });

      if (path === '/auth/guest' && req.method === 'POST') {
        if (fwClosed()) return json(req, { error: 'maint', msg: FW_BYE }, 503);   // (🌅 closed for good: no new accounts — the players' data was deleted)
        const ip = req.headers.get('CF-Connecting-IP') ?? '', ipHash = await sha('mc:' + ip);
        const n = ip ? await env.DB.prepare('SELECT COUNT(*) AS n FROM accounts WHERE ip_hash = ? AND created > ?').bind(ipHash, Date.now() - 3600_000).first<{ n: number }>() : null;   // (Cloudflare always names the IP; only a local test copy has none)
        if ((n?.n ?? 0) >= NEW_PER_HOUR) return json(req, { error: 'rate' }, 429);
        return json(req, await newAccount(env, ipHash, null));
      }

      if (path === '/auth/google' && req.method === 'POST') {
        const body = await req.json().catch(() => ({})) as { credential?: string };
        const sub = await googleSub(env, body.credential ?? ''); if (!sub) return json(req, { error: 'google' }, 401);
        const linked = await env.DB.prepare('SELECT id, banned FROM accounts WHERE google_sub = ?').bind(sub).first<{ id: string; banned: number }>();
        if (linked?.banned) return json(req, { error: 'banned' }, 403);
        if (linked) {   // this Google account already has a hero: this device signs in to it (a new session token for this device)
          const token = rand(32);
          const now = Date.now();
          await env.DB.prepare('INSERT INTO sessions (token_hash, id, at) VALUES (?, ?, ?)').bind(await sha(token), linked.id, now).run();
          await env.DB.prepare('DELETE FROM sessions WHERE id = ?1 AND token_hash NOT IN (SELECT token_hash FROM sessions WHERE id = ?1 ORDER BY at DESC LIMIT 5)').bind(linked.id).run();   // (the 5 newest devices)
          await env.DB.prepare('UPDATE accounts SET seen = ? WHERE id = ?').bind(now, linked.id).run();
          return json(req, { id: linked.id, token, switched: true });
        }
        if (fwClosed()) return json(req, { error: 'maint', msg: FW_BYE }, 503);   // (🌅 closed for good: no new accounts)
        const me = await who(req, env);
        if (me && !me.google_sub) {   // first Google login: the guest hero on this device becomes this Google account's hero
          await env.DB.prepare('UPDATE accounts SET google_sub = ? WHERE id = ?').bind(sub, me.id).run();
          return json(req, { id: me.id, linked: true });
        }
        const ipHash = await sha('mc:' + (req.headers.get('CF-Connecting-IP') ?? ''));
        return json(req, { ...(await newAccount(env, ipHash, sub)), switched: true });
      }

      // 📱 move to another device without Google (director 16 Nov): a signed-in device asks for a short code (10 minutes,
      // once); the other device types it and is signed in to the same hero (both stay signed in — one plays at a time)
      if (path === '/auth/code' && req.method === 'POST') {
        const me = await who(req, env); if (!me) return json(req, { error: 'auth' }, 401);
        const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let code = ''; const r = new Uint8Array(8); crypto.getRandomValues(r); for (const b of r) code += A[b % A.length];
        const now = Date.now(), old = await env.DB.prepare('SELECT v FROM kv WHERE k = ?').bind('xferid:' + me.id).first<{ v: string }>();
        if (old) await env.DB.prepare('DELETE FROM kv WHERE k = ?').bind('xfer:' + old.v).run();   // (one live code per hero)
        await env.DB.prepare('INSERT OR REPLACE INTO kv (k, v, at) VALUES (?, ?, ?), (?, ?, ?)').bind('xfer:' + code, me.id, now, 'xferid:' + me.id, code, now).run();
        return json(req, { code, ttl: XFER_MS });
      }
      if (path === '/auth/code/use' && req.method === 'POST') {
        const body = await req.json().catch(() => ({})) as { code?: string };
        const code = String(body.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const ipHash = await sha('mc:' + (req.headers.get('CF-Connecting-IP') ?? '')), now = Date.now(), tk = 'xfertry:' + ipHash;
        const tries = await env.DB.prepare('SELECT v, at FROM kv WHERE k = ?').bind(tk).first<{ v: string; at: number }>();
        const n = tries && now - tries.at < 600_000 ? Number(tries.v) || 0 : 0;
        if (n >= 10) return json(req, { error: 'rate' }, 429);   // (10 wrong codes in 10 minutes: wait — no guessing)
        const row = code.length === 8 ? await env.DB.prepare('SELECT v, at FROM kv WHERE k = ?').bind('xfer:' + code).first<{ v: string; at: number }>() : null;
        if (!row || now - row.at > XFER_MS) {
          await env.DB.prepare('INSERT OR REPLACE INTO kv (k, v, at) VALUES (?, ?, ?)').bind(tk, String(n + 1), n ? tries!.at : now).run();
          return json(req, { error: 'code' }, 404);
        }
        const acc = await env.DB.prepare('SELECT id, banned FROM accounts WHERE id = ?').bind(row.v).first<{ id: string; banned: number }>();
        if (!acc) return json(req, { error: 'code' }, 404);
        if (acc.banned) return json(req, { error: 'banned' }, 403);
        await env.DB.prepare('DELETE FROM kv WHERE k IN (?, ?)').bind('xfer:' + code, 'xferid:' + acc.id).run();   // (once)
        const token = rand(32);
        await env.DB.prepare('INSERT INTO sessions (token_hash, id, at) VALUES (?, ?, ?)').bind(await sha(token), acc.id, now).run();
        await env.DB.prepare('DELETE FROM sessions WHERE id = ?1 AND token_hash NOT IN (SELECT token_hash FROM sessions WHERE id = ?1 ORDER BY at DESC LIMIT 5)').bind(acc.id).run();
        return json(req, { id: acc.id, token, switched: true });
      }

      // sign out on this device: its key stops working (the hero stays with the account; the other devices stay signed in)
      if (path === '/auth/logout' && req.method === 'POST') {
        const t = req.headers.get('x-mc-token') ?? '', me = await who(req, env); if (!me) return json(req, { ok: true });
        const h = await sha(t);
        await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(h).run();
        await env.DB.prepare('UPDATE accounts SET token_hash = ? WHERE id = ? AND token_hash = ?').bind(await sha(rand(32)), me.id, h).run();   // (the first device's key: replaced by one nobody has)
        return json(req, { ok: true });
      }
      // the player's own game on the server (Durable Object): every valuable action runs here
      if (path === '/play') {
        if (req.headers.get('Upgrade') !== 'websocket') return json(req, { error: 'play' }, 400);
        const t = url.searchParams.get('t') ?? '';
        const a = await byToken(env, t);
        if (!a) return new Response('auth', { status: 401 });
        { const o = await oldSite(req, env, a); if (o) return o; }   // (🏰 the old site: sent to mourncrown.com)
        const g = await gate(env, a.id); if (!g.ok) return refuseWs(g);
        const u = new URL(req.url); u.pathname = '/ws'; u.search = ''; u.searchParams.set('id', a.id); u.searchParams.set('g', gameIdOf(url));
        return env.PLAYER.get(env.PLAYER.idFromName(a.id)).fetch(new Request(u.toString(), req));
      }
      // a map room (Durable Object): see the other players in this map and talk (WebSocket; the token rides in the URL
      // because a browser cannot set headers on a WebSocket)
      if (path.startsWith('/room/')) {
        const room = path.slice(6).replace(/^m300b\d/, 'm300');   // (⚔ the raid is ONE room for every level — a game still on the level-band version joins it too)
        if (!/^[a-z0-9-]{1,32}$/.test(room) || room.startsWith('chat') || req.headers.get('Upgrade') !== 'websocket') return json(req, { error: 'room' }, 400);   // (chat channels: /chat only)
        const t = url.searchParams.get('t') ?? '';
        const a = await byToken(env, t);
        if (!a) return new Response('auth', { status: 401 });
        const g = await gate(env, a.id); if (!g.ok) return refuseWs(g);
        const u = new URL(req.url); u.search = ''; u.searchParams.set('id', a.id); u.searchParams.set('name', a.name ?? ''); u.searchParams.set('room', room); u.searchParams.set('g', gameIdOf(url));
        return env.ROOM.get(env.ROOM.idFromName(room)).fetch(new Request(u.toString(), req));
      }
      // 🟢 how many are playing now (the small counter at the top of the screen)
      if (path === '/online') return json(req, await (await env.ROOM.get(env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/count'))).json());
      // 👑 the supporters' wall (no login): names of supporters who chose to be shown, by tier — kept 10 minutes
      if (path === '/supporters') {
        if (!wallC || Date.now() - wallC.at > 600000) {
          const r = await env.DB.prepare("SELECT a.name AS name, CAST(json_extract(s.data, '$.supTier') AS INTEGER) AS tier FROM saves s JOIN accounts a ON a.id = s.id WHERE json_extract(s.data, '$.supTier') > 0 AND json_extract(s.data, '$.supWall') = 1 AND a.name IS NOT NULL ORDER BY tier DESC, s.at ASC LIMIT 500").all<{ name: string; tier: number }>();
          wallC = { at: Date.now(), v: (r.results ?? []).map(x => ({ name: String(x.name).slice(0, 24), tier: Math.max(1, Math.min(7, Number(x.tier) || 1)) })) };
        }
        return json(req, { list: wallC.v });
      }
      // 👹 roaming bosses alive now (map-select screen; no login needed)
      if (path === '/bosses') return json(req, { list: await (await env.ROOM.get(env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/bosslist'))).json() });
      // 💬 world chat / guild chat (WebSocket): the world from Lv5 (keeps throwaway spam accounts out), a guild only for its members
      if (path === '/chat/world' || path === '/chat/guild') {
        if (req.headers.get('Upgrade') !== 'websocket') return json(req, { error: 'chat' }, 400);
        const t = url.searchParams.get('t') ?? '';
        const a = await byToken(env, t);
        if (!a) return new Response('auth', { status: 401 });
        const info = await (await env.PLAYER.get(env.PLAYER.idFromName(a.id)).fetch(new Request('https://p/gid?id=' + a.id))).json() as { gid: string | null; lv: number };
        let room = 'chat-world';
        if (path === '/chat/guild') { if (!info.gid) return new Response('guild', { status: 403 }); room = 'chat-g-' + String(info.gid).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24); }
        else if (info.lv < 5) return new Response('level', { status: 403 });
        const u = new URL(req.url); u.search = ''; u.searchParams.set('id', a.id); u.searchParams.set('name', a.name ?? ''); u.searchParams.set('room', room);
        return env.ROOM.get(env.ROOM.idFromName(room)).fetch(new Request(u.toString(), req));
      }

      const me = await who(req, env);
      if (!me) return json(req, { error: 'auth' }, 401);
      // 🔧 maintenance: only the admin's requests go through (top-ups, saves, market, guilds wait) — '/me' still answers
      if (path !== '/me' && !path.startsWith('/admin/') && !isAdminId(env, me.id)) { const mt = await maintOf(env); if (mt) return json(req, { error: 'maint', msg: mt.msg }, 503); }

      // 🌋 the world boss board (the event window: HP, the top 100, my place)
      if (path === '/weekly') return json(req, await wkBoards(env));
      if (path === '/alltime') return json(req, await atView(env, me.id));   // 🏛 the all-time boards: top 20 + my place
      // 🚩 "this one grew too fast" from the all-time boards → the back office's reports (never mutes or bans anyone by itself)
      if (path === '/atReport' && req.method === 'POST') {
        const b = await req.json().catch(() => ({})) as { board?: string; rank?: number };
        const c = await atLists(env), k = String(b.board ?? '') as AtBoard, i = Math.floor(Number(b.rank)) - 1;
        const e = AT_BOARDS.some(q => q.k === k) && i >= 0 && i < AT_SHOW ? c.L[k][i] : undefined;
        if (!e || e.id === me.id) return json(req, { error: 'target' }, 400);
        const now = Date.now(), day = now - 86400000;
        const mine = await env.DB.prepare("SELECT COUNT(*) AS n, SUM(target = ?) AS same FROM reports WHERE by_id = ? AND at > ? AND room = 'alltime'").bind(e.id, me.id, day).first<{ n: number; same: number }>();
        if ((mine?.same ?? 0) > 0) return json(req, { ok: true, again: true });
        if ((mine?.n ?? 0) >= 10) return json(req, { error: 'limit' }, 429);
        const prev = c.old?.[k]?.[e.key];
        await env.DB.prepare('INSERT INTO reports (at, by_id, target, room, text) VALUES (?, ?, ?, ?, ?)').bind(now, me.id, e.id, 'alltime', `🏛 ${k} #${i + 1} ${e.name}: ${e.v}${prev !== undefined ? ` (24 ชม.ก่อน ${prev})` : ''}`.slice(0, 120)).run();
        return json(req, { ok: true });
      }
      if (path === '/fashion') return json(req, await fashionTop(env));
      if (path === '/arena') { const a = await arenaOf(env), now = Date.now(); return json(req, { phase: arenaPhase(a, now), ...(a && arenaPhase(a, now) !== 'closed' ? { start: a.start, fightAt: arenaFightAt(a), ends: arenaEnds(a), pot: a.pot ?? 0 } : {}) }); }   // ⚔ the Golden Temple event: open or not   // 👑 the fashion thrones (src/systems/fashion.ts)
      // 📣 the post event: a player sends the screenshot of a post (Facebook / TikTok / YouTube) → the admins' queue; their own list
      if (path === '/promo/post' && req.method === 'POST') {
        if (!(await promoOn(env))) return json(req, { error: 'closed' }, 403);
        const b = await req.json().catch(() => ({})) as { plat?: string; link?: string; img?: string };
        const plat = ['fb', 'tt', 'yt'].includes(String(b.plat)) ? String(b.plat) : '', img = String(b.img ?? '');
        if (!plat) return json(req, { error: 'plat' }, 400);
        if (!/^data:image\/jpeg;base64,/.test(img)) return json(req, { error: 'image' }, 400); if (img.length > 700_000) return json(req, { error: 'big' }, 400);
        const now = Date.now(), c = await env.DB.prepare("SELECT SUM(CASE WHEN status = 'wait' THEN 1 ELSE 0 END) AS w, SUM(CASE WHEN at >= ? THEN 1 ELSE 0 END) AS d FROM promo_posts WHERE id = ?").bind(now - 864e5, me.id).first<{ w?: number; d?: number }>();
        if ((c?.w ?? 0) >= PROMO_WAIT_MAX) return json(req, { error: 'wait' }, 429);
        if ((c?.d ?? 0) >= PROMO_DAY_MAX) return json(req, { error: 'day' }, 429);
        const nm = await env.DB.prepare('SELECT name FROM accounts WHERE id = ?').bind(me.id).first<{ name?: string }>();
        await env.DB.prepare("INSERT INTO promo_posts (id, name, plat, link, img, at, status) VALUES (?, ?, ?, ?, ?, ?, 'wait')").bind(me.id, String(nm?.name ?? ''), plat, (/^https?:\/\/[^\s<>"']+$/i.test(String(b.link ?? '').trim()) ? String(b.link).trim().slice(0, 300) : ''), img, now).run();   // (only a real web link — never a script link in the back office)
        return json(req, { ok: true });
      }
      if (path === '/promo/mine') return json(req, { on: await promoOn(env), rows: (await env.DB.prepare("SELECT pid, plat, at, status, posts FROM promo_posts WHERE id = ? ORDER BY at DESC LIMIT 10").bind(me.id).all()).results });
      if (path === '/tower') return json(req, await towerTop(env));   // 🗼 this month's tower board (src/systems/tower.ts)   // 🏆 the weekly boards (src/systems/weekly.ts)
      if (path === '/hvch') {   // 🪽 (director 3 Dec) how many heroes stand in each Fallen Heaven channel of this level band
        const dm = Number(url.searchParams.get('m')) || 0, dv = isDivine(dm);   // (🌑 or a divine map's channels: m510 / m510-c2 / m510-c3)
        const b = dv ? dm : Math.max(1, Math.min(HEAVEN_BANDS.length, Math.floor(Number(url.searchParams.get('b')) || 1))), hit = hvChC.get(b);
        if (hit && Date.now() - hit.at < 15000) return json(req, { n: hit.n });
        const n = await Promise.all(Array.from({ length: HEAVEN_CH }, (_, i) => { const room = (dv ? `m${dm}` : `m${HEAVEN}-b${b}`) + (i ? `-c${i + 1}` : ''); return env.ROOM.get(env.ROOM.idFromName(room)).fetch(new Request('https://r/n')).then(r => r.json() as Promise<{ n: number }>).then(o => Number(o.n) || 0).catch(() => 0); }));
        hvChC.set(b, { at: Date.now(), n }); return json(req, { n });
      }
      if (path === '/wboss') return json(req, await (await env.ROOM.get(env.ROOM.idFromName('m600')).fetch(new Request('https://r/wbview?id=' + me.id))).json());
      if (path === '/me') return json(req, { id: me.id, google: !!me.google_sub, name: me.name, admin: (env.ADMINS ?? '').split(',').includes(me.id) });

      // 💳 top-up (src/systems/topup.ts): the director's bank QR with the price written in → the player pays and uploads the slip →
      // Thunder checks it (to the registered account, the amount, not used before) → diamonds. Admin-only until opened in the back office.
      if (path === '/pay/qr' || path === '/pay/slip') {
        const admin = (env.ADMINS ?? '').split(',').includes(me.id);
        if (!admin && (await kvGet(env, 'pay_open')) !== '1') return json(req, { error: 'closed' }, 403);
        const qr = await kvGet(env, 'pay_qr'); if (!qr || !env.THUNDER_API_KEY) return json(req, { error: 'noqr' }, 503);
        const first = !(await env.DB.prepare("SELECT 1 AS x FROM payments WHERE id = ? AND status = 'ok' AND pack LIKE 'd%' LIMIT 1").bind(me.id).first());   // (the first diamond top-up doubles; a VIP card does not use it up)
        if (path === '/pay/qr') {
          if (!admin && (fwOn() || fwClosed())) return json(req, { error: 'closed' }, 403);   // (🌅 the farewell: no new real-money top-ups — a slip for a QR already paid is still honoured below)
          const p = packOf(String(url.searchParams.get('pack') ?? '')); if (!p) return json(req, { error: 'pack' }, 400);
          { const k = skinSaleOf(p.id); if (k) {   // (😈 a LIMITED skin: only in its window; never twice — server/worker.ts /topup gives it)
            if (!admin && !skinSaleOpen(k)) return json(req, { error: 'saleOff' }, 400);
            const sv = await env.DB.prepare('SELECT data FROM saves WHERE id = ?').bind(me.id).first<{ data: string }>().catch(() => null);
            try { if (sv && (JSON.parse(sv.data) as { skins?: string[] }).skins?.includes(k.skin)) return json(req, { error: 'owned' }, 400); } catch { /* a broken save: the topup checks again */ }
          } }
          if (p.id === 'pass' && (!PASS_FLAGS.open || !passOn(await passSeason(env), Date.now()))) return json(req, { error: 'season' }, 400);   // (🎟 not open yet / no season: nothing to buy)   // (🎟 no season open: nothing to buy)
          return json(req, { qr: qrWithAmount(qr, p.thb), thb: p.thb, dia: p.days ? 0 : packDiamonds(p, first), days: p.days, first: first && !p.days });
        }
        if (req.method !== 'POST') return json(req, { error: 'method' }, 405);
        const b = await req.json().catch(() => ({})) as { pack?: string; img?: string };
        const p = packOf(String(b.pack ?? '')); if (!p) return json(req, { error: 'pack' }, 400);
        const img = String(b.img ?? '').replace(/^data:image\/[a-z]+;base64,/, '');
        if (!img) return json(req, { error: 'image' }, 400); if (img.length > 4_000_000) return json(req, { error: 'big' }, 400);
        const now = Date.now(), tries = (await env.DB.prepare("SELECT COUNT(*) AS n FROM pay_try WHERE id = ? AND at > ? AND why <> 'service'").bind(me.id, now - 3600000).first<{ n: number }>())?.n ?? 0;
        if (tries >= (admin ? 30 : SLIP_PER_HOUR)) return json(req, { error: 'limit' }, 429);
        let d: SlipData | null = null, code = '';
        try {
          const r = await fetch((env.THUNDER_URL || 'https://api.thunder.in.th') + '/v2/verify/bank',   // (THUNDER_URL: a local test stand-in only)
             { method: 'POST', headers: { authorization: 'Bearer ' + env.THUNDER_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ base64: img, matchAccount: true, matchAmount: p.thb, checkDuplicate: true }) });
          const j = await r.json().catch(() => ({})) as { data?: SlipData; error?: { code?: string }; code?: string; message?: string };
          if (r.ok) d = j.data ?? null;
          else { code = String(j.error?.code ?? j.code ?? j.message ?? 'http' + r.status).slice(0, 60); if (/duplicate/i.test(code)) d = { isDuplicate: true, rawSlip: { transRef: 'dup' } }; }
        } catch { code = 'network'; }
        // (23 Nov: a slip refused once — "not to the game's account" — was then called "already used" on the second try: the
        //  slip checker remembers every slip it has seen. Only OUR payments table says a slip was really used: a slip it marks as
        //  seen but we never paid is checked again on its own merits; with no slip details at all, the player is told to send it
        //  to the admin instead of the scary "used")
        let seen = false;
        if (d?.isDuplicate) {
          const ref = String(d.rawSlip?.transRef ?? '');
          const had = ref && ref !== 'dup' ? await env.DB.prepare('SELECT status FROM payments WHERE ref = ?').bind(ref).first<{ status: string }>() : null;
          if (had?.status === 'review') return json(req, { error: 'review' }, 400);   // (already waiting for the admin)
          if (ref && ref !== 'dup' && !had) d = { ...d, isDuplicate: false };
          else if (ref === 'dup' && !(await env.DB.prepare("SELECT 1 AS x FROM payments WHERE id = ? AND at > ? LIMIT 1").bind(me.id, now - 86400000).first())) seen = true;
        }
        const IMG = /IMAGE|SLIP_NOT_FOUND|SLIP_PENDING|invalid_payload|VALIDATION/i;
        const v = d ? (seen ? { ok: false as const, why: 'checked' } : slipVerdict(d, p.thb, now, [...OWNER_TAILS, qrCheck(qr).tail ?? ''].filter(Boolean))) : { ok: false as const, why: IMG.test(code) ? 'image' : 'service' };
        const why = v.ok ? 'ok' : v.why;
        // (23 Nov: KXZ paid ฿79 into the game's account but the checker said "another account" — the money came, the VIP did not)
        // the receiver the slip shows is kept with every refusal, and a slip refused ONLY for the account (right amount, recent,
        // never used) waits for the admin instead of being thrown away: the back office shows it with approve / reject
        const rcv = (() => { try { const r = (d?.rawSlip as { receiver?: { account?: { name?: { th?: string; en?: string }; bank?: { account?: string }; proxy?: { type?: string; account?: string } }; bank?: { short?: string; name?: string } } } | undefined)?.receiver;
          return r ? [r.bank?.short ?? r.bank?.name ?? '', r.account?.name?.th ?? r.account?.name?.en ?? '', r.account?.bank?.account ?? '', r.account?.proxy ? `${r.account.proxy.type ?? ''}:${r.account.proxy.account ?? ''}` : ''].filter(Boolean).join(' ').slice(0, 120) : ''; } catch { return ''; } })();
        await env.DB.prepare('INSERT INTO pay_try (id, at, pack, why, code) VALUES (?, ?, ?, ?, ?)').bind(me.id, now, p.id, why, (code || rcv) ? [code, rcv && 'ปลายทาง: ' + rcv].filter(Boolean).join(' • ').slice(0, 160) : null).run();
        if (!v.ok && v.why === 'account' && d && !d.isDuplicate) {
          const ref = String(d.rawSlip?.transRef ?? ''), amt = Number(d.rawSlip?.amount?.amount ?? d.amountInSlip), at = Date.parse(String(d.rawSlip?.date ?? ''));
          if (ref && ref !== 'dup' && Math.abs(amt - p.thb) < 0.005 && !(Number.isFinite(at) && now - at > SLIP_MAX_AGE_MS)) {
            const ins = await env.DB.prepare("INSERT OR IGNORE INTO payments (ref, id, pack, thb, dia, at, status) VALUES (?, ?, ?, ?, ?, ?, 'review')").bind(ref, me.id, p.id, amt, p.days ? 0 : packDiamonds(p, first, slipTime(d.rawSlip?.date, now)), now).run() as { meta?: { changes?: number } };
            if (ins.meta?.changes) { await flag(env, me.id, 'pay:review', `${p.id} ฿${amt} ${rcv}`); return json(req, { error: 'review' }, 400); }
          }
        }
        if (why === 'service') await flag(env, me.id, 'pay:service', code);
        if (!v.ok) return json(req, { error: v.why }, 400);
        const paidAt = slipTime(d?.rawSlip?.date, now);   // (🛍 12.12: the bonus goes by when it was PAID — a slip sent after midnight still counts)
        const dia = p.days ? 0 : packDiamonds(p, first, paidAt);
        const ins = await env.DB.prepare("INSERT OR IGNORE INTO payments (ref, id, pack, thb, dia, at, status) VALUES (?, ?, ?, ?, ?, ?, 'paid')").bind(v.ref, me.id, p.id, v.thb, dia, now).run() as { meta?: { changes?: number } };
        if (!ins.meta?.changes) return json(req, { error: 'dup' }, 400);   // (our own record: the same slip twice, even if Thunder missed it)
        const out = await payCredit(env, me.id, v.ref, dia, v.thb, p.id, paidAt);
        return out ? json(req, { ok: true, dia, days: p.days, first: first && !p.days }) : json(req, { error: 'credit' }, 500);
      }

      // the player's name: set once (changing it later is a support / shop matter), unique ignoring case
      // 🚩 a player reports someone's chat line: kept for the admin; 3 different players in a day = a day without chat
      if (path === '/probe' && req.method === 'POST') {   // 🛟 problem reports from this player's device (src/net/probe.ts) — at most 12 an hour each
        const b = await req.json().catch(() => ({})) as { list?: unknown[] }, now = Date.now();
        const list = (Array.isArray(b.list) ? b.list : []).slice(0, 10).filter((p): p is Record<string, unknown> => !!p && typeof p === 'object' && ['err', 'stuck', 'fps', 'dng', 'net'].includes(String((p as { k?: unknown }).k)));
        const had = (await env.DB.prepare('SELECT COUNT(*) AS n FROM probes WHERE id = ? AND at > ?').bind(me.id, now - 3600000).first<{ n: number }>())?.n ?? 0;
        for (const p of list.slice(0, Math.max(0, 12 - had))) {
          const d = JSON.stringify({ m: p.m, s: p.s, ms: p.ms, fps: p.fps, dev: p.dev, where: p.where, b: p.b, t: p.at }).slice(0, 700);
          await env.DB.prepare('INSERT INTO probes (at, id, kind, detail) VALUES (?, ?, ?, ?)').bind(now, me.id, String(p.k), d).run();
        }
        return json(req, { ok: true });
      }
      if (path === '/report' && req.method === 'POST') {
        const b = await req.json().catch(() => ({})) as { target?: string; text?: string; room?: string };
        const target = String(b.target ?? '').slice(0, 40), now = Date.now(), day = now - 86400000;
        if (!target || target === me.id) return json(req, { error: 'target' }, 400);
        if (!(await env.DB.prepare('SELECT 1 FROM accounts WHERE id = ?').bind(target).first())) return json(req, { error: 'target' }, 400);
        const mine = await env.DB.prepare('SELECT COUNT(*) AS n, SUM(target = ?) AS same FROM reports WHERE by_id = ? AND at > ?').bind(target, me.id, day).first<{ n: number; same: number }>();
        if ((mine?.same ?? 0) > 0) return json(req, { ok: true, again: true });   // (already reported today)
        if ((mine?.n ?? 0) >= 10) return json(req, { error: 'limit' }, 429);
        await env.DB.prepare('INSERT INTO reports (at, by_id, target, room, text) VALUES (?, ?, ?, ?, ?)').bind(now, me.id, target, String(b.room ?? '').slice(0, 32), String(b.text ?? '').slice(0, 120)).run();
        const by = await env.DB.prepare('SELECT COUNT(DISTINCT by_id) AS n FROM reports WHERE target = ? AND at > ?').bind(target, day).first<{ n: number }>();
        const muted = (by?.n ?? 0) >= 3;
        if (muted) await env.DB.prepare('UPDATE accounts SET muted_until = ? WHERE id = ? AND muted_until < ?').bind(now + 86400000, target, now + 86400000).run();
        return json(req, { ok: true });
      }
      // (admin) the latest reports: who, about whom, what was said
      // 👑 the back office (public/admin.html): everything about the game, for the admin accounts only (server/cf.json admins)
      // 🏛 (admin) the all-time boards, top 100 each, the 🔺 ones first, with the account id to look them up
      if (path === '/admin/alltime' && isAdminId(env, me.id)) {
        const c = await atLists(env), out: Record<string, unknown> = {};
        for (const b of AT_BOARDS) out[b.k] = atRows(c.L, b.k, c.old, AT_ADMIN).map((r, i) => ({ rank: i + 1, id: r.key.split('#')[0], name: r.name, lv: r.lv, v: r.v, up: r.up, hot: r.hot })).sort((x, y) => (y.hot ?? 0) - (x.hot ?? 0) || x.rank - y.rank);
        const rep = (await env.DB.prepare("SELECT target, COUNT(DISTINCT by_id) AS n FROM reports WHERE room = 'alltime' AND at > ? GROUP BY target").bind(Date.now() - 7 * 86400000).all<{ target: string; n: number }>()).results;
        return json(req, { at: c.at, has24: !!c.old, boards: out, reports: Object.fromEntries(rep.map(r => [r.target, r.n])) });
      }
      if (path.startsWith('/admin/') && path === '/admin/arena' && isAdminId(env, me.id)) {   // ⚔ the Golden Temple event: open now / stop now / status
        if (req.method === 'POST') { const b = await req.json() as { action?: string; pot?: number }; const v = b.action === 'open' ? { start: Date.now(), pot: Math.max(0, Math.min(100_000_000, Math.floor(Number(b.pot) || 0))) } : null; await kvSet(env, 'arena', v ? JSON.stringify(v) : ''); arenaC = { at: Date.now(), v }; await flag(env, me.id, 'admin:arena', b.action === 'open' ? 'open' : 'stop');
          if (v) {   // (director 29 Nov: "a big notice to everyone that the event is on") world chat at once + the in-game banner for its 10 minutes
            const cw = env.ROOM.get(env.ROOM.idFromName('chat-world')), text = `👑 อีเวนต์ PvP วิหารทองคำเปิดแล้ว! กดปุ่ม Event PvP ที่แถบบนเพื่อเข้าร่วม • เตรียมตัว 5 นาที สู้ 5 นาที • มาช้าก็ยังเข้าได้ • ${v.pot ? `รางวัลรวม ${v.pot.toLocaleString()} ทอง` : 'รอบทดสอบ (ไม่มีรางวัล)'}`;
            await cw.fetch(new Request('https://r/say', { method: 'POST', body: JSON.stringify({ text }) })).catch(() => undefined);
            await cw.fetch(new Request('https://r/ann', { method: 'POST', body: JSON.stringify({ text, mins: 10 }) })).catch(() => undefined);
          } }
        const a = await arenaOf(env), now = Date.now(); return json(req, { phase: arenaPhase(a, now), ...(a ? { start: a.start, fightAt: arenaFightAt(a), ends: arenaEnds(a), pot: a.pot ?? 0 } : {}) });
      }
      if (path.startsWith('/admin/')) {
        if (!(env.ADMINS ?? '').split(',').includes(me.id)) return json(req, { error: 'admin' }, 403);
        const DB = env.DB, now = Date.now(), day = now - 86400000, cw = env.ROOM.get(env.ROOM.idFromName('chat-world'));
        const one = async <T>(sql: string, ...a: unknown[]) => (await DB.prepare(sql).bind(...a).first<T>()) as T;
        const all = async <T>(sql: string, ...a: unknown[]) => (await DB.prepare(sql).bind(...a).all<T>()).results;
        // test accounts (the AI's checks — tutorial skipped with tut 99, made by a script, or a level set by a test button with no play
        // time; never a Google account): hidden from the counts and lists so the numbers are real players
        const TEST = "(a.google_sub IS NULL AND (json_extract(s.data,'$.tut') = 99 OR json_extract(s.data,'$.tut') IS NULL OR (CAST(json_extract(s.data,'$.level') AS INTEGER) >= 9 AND COALESCE(json_extract(s.data,'$.playTime'),0) < 120)))";
        const REAL = `s.id IS NOT NULL AND NOT ${TEST}`, PLAYED = `${REAL} AND (a.google_sub IS NOT NULL OR COALESCE(json_extract(s.data,'$.playTime'),0) >= 120)`;
        const pick = "a.id, a.name, a.google_sub IS NOT NULL AS google, a.created, a.seen, a.banned, a.muted_until, json_extract(s.data,'$.level') AS lv, json_extract(s.data,'$.cls') AS cls, json_extract(s.data,'$.tier') AS tier, json_extract(s.data,'$.gold') AS gold, json_extract(s.data,'$.diamonds') AS diamonds, json_extract(s.data,'$.vipUntil') AS vip, s.size";
        if (path === '/admin/overview') {
          const on = await (await cw.fetch(new Request('https://r/onlinelist'))).json() as { ids: string[]; h: number };
          const ids = on.ids.slice(0, 200), who = ids.length ? await all<Record<string, unknown>>(`SELECT ${pick} FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE a.id IN (${ids.map(() => '?').join(',')})`, ...ids) : [];
          const bosses = await (await cw.fetch(new Request('https://r/bosslist'))).json();
          const n = async (sql: string, ...a: unknown[]) => Number((await one<{ n: number }>(sql, ...a))?.n ?? 0);
          return json(req, {
            now, online: on.ids.length, hoursToday: on.h, limits: { maxOnline: Number(env.MAX_ONLINE) || 0, dayHours: Number(env.DAY_HOURS) || 0 }, who, bosses,
            accounts: await n(`SELECT COUNT(*) AS n FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE ${REAL}`), played: await n(`SELECT COUNT(*) AS n FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE ${PLAYED}`),
            google: await n('SELECT COUNT(*) AS n FROM accounts WHERE google_sub IS NOT NULL'),
            tests: await n(`SELECT COUNT(*) AS n FROM accounts a JOIN saves s ON s.id = a.id WHERE ${TEST}`), nosave: await n('SELECT COUNT(*) AS n FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE s.id IS NULL'),
            newToday: await n(`SELECT COUNT(*) AS n FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE a.created > ? AND ${REAL}`, day), activeToday: await n(`SELECT COUNT(*) AS n FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE a.seen > ? AND ${PLAYED}`, day),
            banned: await n('SELECT COUNT(*) AS n FROM accounts WHERE banned = 1'), guilds: await n('SELECT COUNT(*) AS n FROM guilds'),
            market: await n("SELECT COUNT(*) AS n FROM market WHERE status = 'open' AND until > ?", now), reports: await n('SELECT COUNT(*) AS n FROM reports WHERE at > ?', day),
            flags: await n('SELECT COUNT(*) AS n FROM flags WHERE at > ?', day),
          });
        }
        if (path === '/admin/growth') {   // 📈 (25 Nov) the new back office's charts: by Thai day — new players, players who played, money, gold, flags; levels, classes, returning players, online by hour
          const days = Math.max(7, Math.min(90, Number(url.searchParams.get('days')) || 30)), from = now - days * 86400000;
          const D = (col: string) => `date(${col} / 1000, 'unixepoch', '+7 hours')`, admins = (env.ADMINS ?? '').split(',').filter(Boolean), notAdm = admins.length ? `AND id NOT IN (${admins.map(() => '?').join(',')})` : '';
          const fromDay = new Date(from + 7 * 3600000).toISOString().slice(0, 10), seen7 = now - 7 * 86400000;
          return json(req, {
            now, days,
            newPlayers: await all(`SELECT ${D('a.created')} AS day, COUNT(*) AS n FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE a.created > ? AND ${REAL} GROUP BY day ORDER BY day`, from),
            played: await all(`SELECT day, COUNT(DISTINCT id) AS n FROM econ WHERE day >= ? ${notAdm} GROUP BY day ORDER BY day`, fromDay, ...admins),
            money: await all(`SELECT ${D('at')} AS day, SUM(thb) AS thb, COUNT(*) AS n, COUNT(DISTINCT id) AS payers FROM payments WHERE status = 'ok' AND at > ? ${notAdm} GROUP BY day ORDER BY day`, from, ...admins),
            packs: await all(`SELECT pack, SUM(thb) AS thb, COUNT(*) AS n FROM payments WHERE status = 'ok' ${notAdm} GROUP BY pack ORDER BY thb DESC`, ...admins),
            moneyAll: await one(`SELECT SUM(thb) AS thb, COUNT(*) AS n, COUNT(DISTINCT id) AS payers FROM payments WHERE status = 'ok' ${notAdm}`, ...admins),
            gold: await all(`SELECT day, SUM(g_in) AS gin, SUM(g_out) AS gout FROM econ WHERE day >= ? AND src NOT IN ('marketSold', 'marketBuy', 'trade') ${notAdm} GROUP BY day ORDER BY day`, fromDay, ...admins),
            flags: await all(`SELECT ${D('at')} AS day, what, COUNT(*) AS n FROM flags WHERE at > ? AND what NOT LIKE 'admin:%' AND what NOT LIKE 'pay:%' GROUP BY day, what ORDER BY day`, from),
            levels: await all(`SELECT MIN(9, CAST(json_extract(s.data, '$.level') AS INTEGER) / 10) AS b, COUNT(*) AS n FROM accounts a JOIN saves s ON s.id = a.id WHERE a.seen > ? AND ${REAL} GROUP BY b ORDER BY b`, seen7),
            classes: await all(`SELECT COALESCE(json_extract(s.data, '$.cls'), 'none') AS cls, COUNT(*) AS n FROM accounts a JOIN saves s ON s.id = a.id WHERE a.seen > ? AND ${REAL} GROUP BY cls ORDER BY n DESC`, seen7),
            back: await all(`WITH c AS (SELECT a.id, ${D('a.created')} AS day FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE a.created > ? AND ${PLAYED})
              SELECT c.day, COUNT(*) AS n, SUM(EXISTS(SELECT 1 FROM econ e WHERE e.id = c.id AND e.day = date(c.day, '+1 day'))) AS d1, SUM(EXISTS(SELECT 1 FROM econ e WHERE e.id = c.id AND e.day = date(c.day, '+7 day'))) AS d7 FROM c GROUP BY c.day ORDER BY c.day`, from),
            online: await all('SELECT hour, online FROM stats_hourly WHERE hour > ? ORDER BY hour', Math.floor(now / 3600000) - 72),
          });
        }
        if (path === '/admin/econ') {   // 💰 the economy: what there is now, where gold comes from / goes, who earns, market prices
          const days = Math.max(1, Math.min(30, Number(url.searchParams.get('days')) || 7)), thai = (t: number) => new Date(t + 7 * 3600000).toISOString().slice(0, 10);
          const obt = await wipeAt(env), obtDay = obt ? thai(obt) : '';   // (📊 the back office shows the OBT only — director 22 Nov: everything from before the wipe is CBT)
          const mx = (d: string) => (d > obtDay ? d : obtDay), today = thai(now), since = mx(thai(now - (days - 1) * 86400000)), prevSince = mx(thai(now - (2 * days - 1) * 86400000));
          const adm = (env.ADMINS ?? '').split(',').filter(Boolean), noAdm = adm.length ? ` AND a.id NOT IN (${adm.map(() => '?').join(',')})` : '';
          const W = `a.id = e.id ${noAdm} AND NOT ${TEST}`, J = 'FROM econ e JOIN accounts a ON a.id = e.id LEFT JOIN saves s ON s.id = e.id';
          // what the real players hold now → today's snapshot (the trend: does gold pile up?)
          const held = await all<{ id: string; name: string; gold: number; dia: number; wood: number; stone: number; food: number; items: number }>(`SELECT a.id, a.name, COALESCE(json_extract(s.data,'$.gold'),0) AS gold, COALESCE(json_extract(s.data,'$.diamonds'),0) AS dia, COALESCE(json_extract(s.data,'$.res.wood'),0) AS wood, COALESCE(json_extract(s.data,'$.res.stone'),0) AS stone, COALESCE(json_extract(s.data,'$.res.food'),0) AS food, COALESCE(json_array_length(s.data,'$.inventory'),0) AS items FROM accounts a JOIN saves s ON s.id = a.id WHERE ${PLAYED}${noAdm}`, ...adm);
          const sum = (k: 'gold' | 'dia' | 'wood' | 'stone' | 'food' | 'items') => held.reduce((t, r) => t + (Number(r[k]) || 0), 0);
          const golds = held.map(r => Number(r.gold) || 0).sort((x, y) => x - y), med = golds.length ? golds[Math.floor(golds.length / 2)] : 0;
          await DB.prepare('INSERT INTO econ_snap (day, at, players, gold, dia, wood, stone, food, med_gold, items) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(day) DO UPDATE SET at = excluded.at, players = excluded.players, gold = excluded.gold, dia = excluded.dia, wood = excluded.wood, stone = excluded.stone, food = excluded.food, med_gold = excluded.med_gold, items = excluded.items')
            .bind(today, now, held.length, sum('gold'), sum('dia'), sum('wood'), sum('stone'), sum('food'), med, sum('items')).run();
          const F = 'SUM(e.g_in) AS g_in, SUM(e.g_out) AS g_out, SUM(e.d_in) AS d_in, SUM(e.d_out) AS d_out, SUM(e.wood) AS wood, SUM(e.stone) AS stone, SUM(e.food) AS food, SUM(e.n) AS n, COUNT(DISTINCT e.id) AS who';
          const bySrc = await all(`SELECT e.src, ${F} ${J} WHERE e.day >= ? AND ${W} GROUP BY e.src ORDER BY SUM(e.g_in) + SUM(e.g_out) DESC`, since, ...adm);
          const byDay = await all(`SELECT e.day, ${F} ${J} WHERE e.day >= ? AND ${W} GROUP BY e.day ORDER BY e.day`, mx(thai(now - 29 * 86400000)), ...adm);
          const top = await all<{ id: string; name: string; g_in: number; g_out: number; n: number; pt: number; lv: number }>(`SELECT e.id, a.name, SUM(e.g_in) AS g_in, SUM(e.g_out) AS g_out, SUM(e.n) AS n, json_extract(s.data,'$.playTime') AS pt, json_extract(s.data,'$.level') AS lv ${J} WHERE e.day >= ? AND ${W} GROUP BY e.id ORDER BY SUM(e.g_in) DESC LIMIT 30`, since, ...adm);
          const ids = top.map(t => t.id), mains = ids.length ? await all<{ id: string; src: string; g: number }>(`SELECT id, src, SUM(g_in) AS g FROM econ WHERE day >= ? AND id IN (${ids.map(() => '?').join(',')}) GROUP BY id, src`, since, ...ids) : [];
          const rich = held.slice().sort((x, y) => (Number(y.gold) || 0) - (Number(x.gold) || 0)).slice(0, 10).map(r => ({ id: r.id, name: r.name, gold: r.gold, dia: r.dia }));
          // market prices: this period against the one before (what costs more = inflation on items)
          const sold = await all<{ item: string; price: number; at: number }>("SELECT item, price, at FROM market WHERE status = 'sold' AND at > ?", Math.max(obt, now - 2 * days * 86400000));
          const mk: Record<string, { n: number; sum: number; pn: number; psum: number }> = {};
          for (const r of sold) { let id = '?'; try { id = JSON.parse(r.item).id; } catch { /* bad row */ } const m = (mk[id] ??= { n: 0, sum: 0, pn: 0, psum: 0 }); if (thai(r.at) >= since) { m.n++; m.sum += r.price; } else { m.pn++; m.psum += r.price; } }
          return json(req, { days, since, today, now: { players: held.length, gold: sum('gold'), dia: sum('dia'), wood: sum('wood'), stone: sum('stone'), food: sum('food'), items: sum('items'), med },
            snaps: await all('SELECT * FROM econ_snap WHERE day >= ? ORDER BY day DESC LIMIT 30', obtDay), bySrc, byDay, top: top.map(t => ({ ...t, main: mains.filter(m => m.id === t.id).sort((x, y) => y.g - x.g)[0]?.src ?? '' })), rich,
            market: Object.entries(mk).map(([id, m]) => ({ id, name: ITEMS[id]?.name ?? id, n: m.n, avg: m.n ? Math.round(m.sum / m.n) : 0, pn: m.pn, pavg: m.pn ? Math.round(m.psum / m.pn) : 0 })).sort((x, y) => y.n - x.n).slice(0, 30), prevSince });
        }
        if (path === '/admin/players') {
          const sk = url.searchParams.get('sort'), q = (url.searchParams.get('q') ?? '').trim().toLowerCase().slice(0, 32);
          const sort = sk === 'lv' ? "CAST(json_extract(s.data,'$.level') AS INTEGER) DESC" : sk === 'vip' ? "CAST(json_extract(s.data,'$.vipUntil') AS INTEGER) ASC" : 'a.seen DESC';   // (👑 VIP: who has it now, ending soonest first — director 27 Nov)
          const page = Math.max(0, Number(url.searchParams.get('page')) || 0), only = (url.searchParams.get('all') === '1' ? 's.id IS NOT NULL' : REAL) + (sk === 'vip' ? ` AND CAST(json_extract(s.data,'$.vipUntil') AS INTEGER) > ${Date.now()}` : '');   // (all=1: the test accounts too)
          const rows = q ? await all(`SELECT ${pick}, ${TEST} AS test FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE a.name_key LIKE ? OR a.id = ? ORDER BY ${sort} LIMIT 50 OFFSET ?`, `%${q}%`, q, page * 50)
            : await all(`SELECT ${pick}, ${TEST} AS test FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE ${only} ORDER BY ${sort} LIMIT 50 OFFSET ?`, page * 50);
          return json(req, { rows });
        }
        if (path === '/admin/player') {
          const id = url.searchParams.get('id') ?? ''; await wipeAt(env);
          const acc = await one(`SELECT ${pick} FROM accounts a LEFT JOIN saves s ON s.id = a.id WHERE a.id = ?`, id);
          const save = await one<{ data: string; at: number; rev: number }>('SELECT data, at, rev FROM saves WHERE id = ?', id);
          return json(req, { acc, save: save ? { at: save.at, rev: save.rev, data: JSON.parse(save.data) } : null,
            flags: await all('SELECT at, what, detail FROM flags WHERE id = ? AND at >= ? ORDER BY at DESC LIMIT 50', id, await wipeAt(env)),
            econ: await all("SELECT src, SUM(g_in) AS g_in, SUM(g_out) AS g_out, SUM(d_in) AS d_in, SUM(d_out) AS d_out, SUM(wood) AS wood, SUM(stone) AS stone, SUM(food) AS food, SUM(n) AS n FROM econ WHERE id = ? AND day >= ? GROUP BY src ORDER BY SUM(g_in) + SUM(g_out) DESC", id, (() => { const d7 = new Date(now + 7 * 3600000 - 6 * 86400000).toISOString().slice(0, 10), o = obtDayOf(wipeC.v); return d7 > o ? d7 : o; })()),   // (OBT only)
            reports: await all('SELECT r.at, r.room, r.text, b.name AS by_name FROM reports r LEFT JOIN accounts b ON b.id = r.by_id WHERE r.target = ? AND r.at >= ? ORDER BY r.at DESC LIMIT 50', id, await wipeAt(env)),
            market: await all('SELECT id, item, price, status, until, at FROM market WHERE seller = ? AND at >= ? ORDER BY at DESC LIMIT 30', id, await wipeAt(env)),
            off: await all('SELECT at, start, how, res FROM off_log WHERE id = ? ORDER BY at DESC LIMIT 20', id).catch(() => []),
            refs: await all("SELECT r.invitee, r.at, r.lv10, r.lv30, a.name, CAST(json_extract(s.data, '$.level') AS INTEGER) AS lv FROM referrals r LEFT JOIN accounts a ON a.id = r.invitee LEFT JOIN saves s ON s.id = r.invitee WHERE r.inviter = ? ORDER BY r.at", id) });
        }
        if (path === '/admin/guilds') return json(req, { rows: await all('SELECT g.id, g.name, g.members, g.hall, g.score, g.week, g.shield, g.at, a.name AS leader_name FROM guilds g LEFT JOIN accounts a ON a.id = g.leader ORDER BY g.score DESC, g.members DESC LIMIT 200') });
        if (path === '/admin/market') return json(req, { rows: await all("SELECT id, seller_name, item, type, rar, price, until, status, buyer, at FROM market WHERE at >= ? ORDER BY at DESC LIMIT 200", await wipeAt(env)) });   // (OBT only)
        if (path === '/admin/cheat') {   // 🛡 (23 Nov) the anti-cheat summary: who the checks caught in the last day, and today's biggest earners from fights
          const since = Math.max(await wipeAt(env), now - 86400000), day = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
          const caught = await all("SELECT f.id, a.name, a.banned, json_extract(s.data,'$.level') AS lv, f.what, COUNT(*) AS n, MAX(f.at) AS at, (SELECT detail FROM flags g WHERE g.id = f.id AND g.what = f.what ORDER BY g.at DESC LIMIT 1) AS last FROM flags f LEFT JOIN accounts a ON a.id = f.id LEFT JOIN saves s ON s.id = f.id WHERE f.at >= ? AND f.what NOT LIKE 'admin:%' AND f.what NOT LIKE 'pay:%' GROUP BY f.id, f.what ORDER BY at DESC LIMIT 150", since);
          const top = await all("SELECT e.id, a.name, a.banned, json_extract(s.data,'$.level') AS lv, SUM(CASE WHEN e.src IN ('kill','roomKill','wbKill') THEN e.g_in ELSE 0 END) AS gold, SUM(CASE WHEN e.src IN ('kill','roomKill') THEN e.n ELSE 0 END) AS kills, SUM(CASE WHEN e.src = 'wbKill' THEN e.n ELSE 0 END) AS wb FROM econ e LEFT JOIN accounts a ON a.id = e.id LEFT JOIN saves s ON s.id = e.id WHERE e.day = ? GROUP BY e.id ORDER BY gold DESC LIMIT 20", day);
          return json(req, { caught, top, day });
        }
        if (path === '/admin/probes') {   // 🛟 problems from players' devices: the last 2 days, newest first, + counts by kind / by device for 24 h
          const since = now - 2 * 86400000;
          return json(req, { rows: await all('SELECT p.at, p.kind, p.detail, p.id, a.name FROM probes p LEFT JOIN accounts a ON a.id = p.id WHERE p.at > ? ORDER BY p.at DESC LIMIT 300', since),
            day: await all('SELECT kind, COUNT(*) AS n, COUNT(DISTINCT id) AS who FROM probes WHERE at > ? GROUP BY kind', day) });
        }
        if (path === '/admin/refs') {   // 🤝 (director 9 Dec) every invite: who invited whom, the friend's level, the steps paid, the same-network / quick-signup warnings
          const rows = await all(`SELECT r.inviter, r.invitee, r.at, r.lv10, r.lv30, ai.name AS iname, af.name AS fname, af.created AS fcreated, ai.created AS icreated, af.banned AS fban, ai.banned AS iban,
            (ai.ip_hash IS NOT NULL AND ai.ip_hash = af.ip_hash) AS sameNet, CAST(json_extract(s.data, '$.level') AS INTEGER) AS lv, af.seen AS fseen
            FROM referrals r LEFT JOIN accounts ai ON ai.id = r.inviter LEFT JOIN accounts af ON af.id = r.invitee LEFT JOIN saves s ON s.id = r.invitee ORDER BY r.at DESC LIMIT 500`);
          return json(req, { now, rows });
        }
        if (path === '/admin/flags') return json(req, { rows: await all('SELECT f.at, f.what, f.detail, f.id, a.name FROM flags f LEFT JOIN accounts a ON a.id = f.id WHERE f.at >= ? ORDER BY f.at DESC LIMIT 200', await wipeAt(env)) });   // (OBT only)
        if (path === '/admin/reports') return json(req, { rows: await all('SELECT r.at, r.room, r.text, r.target, t.name AS target_name, t.muted_until, b.name AS by_name FROM reports r LEFT JOIN accounts t ON t.id = r.target LEFT JOIN accounts b ON b.id = r.by_id WHERE r.at >= ? ORDER BY r.at DESC LIMIT 200', await wipeAt(env)) });   // (OBT only)
        if (path === '/admin/items') return json(req, { items: Object.values(ITEMS).map(i => ({ id: i.id, name: i.name, type: i.type, rarity: i.rarity, stack: !!i.stack, cls: i.cls ?? '' })) });
        // 💳 top-ups: the record, the QR to receive money (uploaded once, kept in D1 — never in the code), open / closed for players
        if (path === '/admin/movehero' && req.method === 'POST') {   // 🔁 a player changed devices without Google: their old hero moves to their new account
          const b = await req.json() as { from?: string; to?: string }, from = String(b.from ?? '').trim(), to = String(b.to ?? '').trim();
          if (!/^[0-9a-f]{24}$/.test(from) || !/^[0-9a-f]{24}$/.test(to) || from === to) return json(req, { error: 'id' }, 400);
          const src = await DB.prepare('SELECT data FROM saves WHERE id = ?').bind(from).first<{ data: string }>(), dst = await DB.prepare('SELECT id FROM accounts WHERE id = ?').bind(to).first<{ id: string }>();
          if (!src || !dst) return json(req, { error: 'missing' }, 404);
          const r = await env.PLAYER.get(env.PLAYER.idFromName(to)).fetch(new Request('https://p/adopt?id=' + to, { method: 'POST', body: src.data }));
          if (!r.ok) return json(req, { error: 'adopt' }, 500);
          await DB.prepare('UPDATE accounts SET banned = 1 WHERE id = ?').bind(from).run();   // (the old copy can never play again: no duplicate hero / items)
          await flag(env, me.id, 'admin:movehero', `${from} -> ${to}`);
          return json(req, { ok: true });
        }
        if (path === '/admin/raid') {   // ⚔ the village raid: plan one (in N minutes) / cancel; the central buildings (fix / break for tests)
          if (req.method === 'POST') {
            const b = await req.json() as { mins?: number; clear?: boolean; bid?: string; act?: string };
            if (b.bid) {
              const bid = String(b.bid); if (!(TOWN_BLDS as readonly string[]).includes(bid)) return json(req, { error: 'bid' }, 400);
              if (b.act === 'break') await DB.prepare('INSERT INTO town (bid, broken, at, donated, need) VALUES (?, 1, ?, 0, ?) ON CONFLICT(bid) DO UPDATE SET broken = 1, at = excluded.at, donated = 0, need = excluded.need, donors = NULL').bind(bid, now, repairNeed(5)).run();
              else await DB.prepare('UPDATE town SET broken = 0 WHERE bid = ?').bind(bid).run();
              await flag(env, me.id, 'admin:town', bid + ' ' + (b.act ?? 'fix'));
            } else if (b.clear) { await kvSet(env, 'raid_plan', ''); await flag(env, me.id, 'admin:raid', 'cancel'); }
            else { const mins = Math.max(0, Math.min(1440, Number(b.mins) || 0)), at = now + Math.max(15000, mins * 60000); await kvSet(env, 'raid_plan', JSON.stringify({ at })); await flag(env, me.id, 'admin:raid', new Date(at).toISOString()); }
          }
          const t = await townInfo(env, true);
          return json(req, { plan: t.plan, rows: t.rows, now });
        }
        if (path === '/admin/gw') {   // 🧪 guild-war test kit (director 15 Nov): bot guilds + the admin's own guild only — never a player's guild
          const G = (id: string) => env.GUILD.get(env.GUILD.idFromName(id)), gcall = async (id: string, p: string, b: unknown = {}) => (await G(id).fetch(new Request('https://g' + p, { method: 'POST', body: JSON.stringify(b) }))).json() as Promise<Record<string, unknown>>;
          const kv = async () => { const r = await one<{ v: string }>("SELECT v FROM kv WHERE k = 'gwbots'"); try { return JSON.parse(r?.v ?? '[]') as { id: string; name: string; tier: number }[]; } catch { return []; } };
          const setKv = (v: unknown) => DB.prepare("INSERT INTO kv (k, v, at) VALUES ('gwbots', ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at").bind(JSON.stringify(v), now).run();
          const mine = ((await (await env.PLAYER.get(env.PLAYER.idFromName(me.id)).fetch(new Request('https://p/gid?id=' + me.id))).json()) as { gid: string | null }).gid;
          const bots = await kv(), ok = (gid: string) => gid === mine || bots.some(b => b.id === gid);
          if (req.method !== 'POST') {
            const info = async (id: string) => { try { return await (await G(id).fetch(new Request('https://g/gwinfo', { method: 'POST', body: '{}' }))).json(); } catch { return null; } };
            return json(req, { mine: mine ? await info(mine) : null, bots: await Promise.all(bots.map(async b => ({ ...b, info: await info(b.id) }))) });
          }
          const b = await req.json() as { op: string; tier?: number; gid?: string; bot?: string };
          if (b.op === 'bot') {
            const tier = Math.max(1, Math.min(5, Number(b.tier) || 3)), id = 'bot-' + Math.random().toString(36).slice(2, 9), name = `[BOT] ${['กิลด์ทดสอบอ่อน', 'กิลด์ทดสอบ', 'กิลด์ทดสอบกลาง', 'กิลด์ทดสอบแกร่ง', 'กิลด์ทดสอบเทพ'][tier - 1]} ${id.slice(4, 7)}`;
            await gcall(id, '/gwbot', { id, name, tier }); bots.push({ id, name, tier }); await setKv(bots.slice(-10));
            return json(req, { ok: true, id });
          }
          if (b.op === 'delbot') { if (!bots.some(q => q.id === b.gid)) return json(req, { error: 'bot' }, 400); await gcall(b.gid!, '/gwdel'); await setKv(bots.filter(q => q.id !== b.gid)); return json(req, { ok: true }); }
          if (!mine && b.op !== 'max' && b.op !== 'restore') return json(req, { error: 'ตัวแอดมินยังไม่มีกิลด์ — ตั้งกิลด์ในเกมก่อน' }, 400);
          if (b.op === 'max' || b.op === 'restore' || b.op === 'open') { if (!b.gid || !ok(b.gid)) return json(req, { error: 'ใช้ได้เฉพาะกิลด์แอดมินกับกิลด์บอท' }, 400); return json(req, await gcall(b.gid, b.op === 'max' ? '/gwmax' : b.op === 'restore' ? '/gwrestore' : '/gwopen')); }
          if (b.op === 'rival' || b.op === 'attack') {
            if (!b.bot || !bots.some(q => q.id === b.bot)) return json(req, { error: 'bot' }, 400);
            await gcall(b.bot, '/gwopen');
            if (b.op === 'rival') { const rv = await (await G(b.bot).fetch(new Request('https://g/snap'))).json(); return json(req, await gcall(mine!, '/gwrival', { rival: rv })); }
            await gcall(mine!, '/gwopen');   // (the admin's guild: no shield for the test)
            return json(req, await gcall(b.bot, '/gwattack', { target: mine }));
          }
          return json(req, { error: 'op' }, 400);
        }
        if (path === '/admin/ann') {   // 📢 the megaphone: a short line shown in every game (sent with the next heartbeat, ≤ 2 min)
          const r = await cw.fetch(new Request('https://r/ann', req.method === 'POST' ? { method: 'POST', body: await req.text() } : {})); const out = await r.json() as { ann: unknown };
          if (req.method === 'POST') await flag(env, me.id, 'admin:ann', JSON.stringify(out.ann ?? 'cleared').slice(0, 200));
          return json(req, out);
        }
        if (path === '/admin/pay') {
          const q = await kvGet(env, 'pay_qr'), info = q ? qrCheck(q) : null;
          const sum = await one<{ n: number; thb: number }>("SELECT COUNT(*) AS n, COALESCE(SUM(thb),0) AS thb FROM payments WHERE status = 'ok'");
          const today = await one<{ n: number; thb: number }>("SELECT COUNT(*) AS n, COALESCE(SUM(thb),0) AS thb FROM payments WHERE status = 'ok' AND at > ?", day);
          return json(req, { open: (await kvGet(env, 'pay_open')) === '1', key: !!env.THUNDER_API_KEY, qr: info, sum, today,
            rows: await all('SELECT p.ref, p.id, p.pack, p.thb, p.dia, p.at, p.status, a.name FROM payments p LEFT JOIN accounts a ON a.id = p.id ORDER BY p.at DESC LIMIT 200'),
            tries: await all('SELECT t.id, t.at, t.pack, t.why, t.code, a.name FROM pay_try t LEFT JOIN accounts a ON a.id = t.id ORDER BY t.at DESC LIMIT 100') });
        }
        if (path === '/admin/payqr' && req.method === 'POST') {
          const b = await req.json().catch(() => ({})) as { qr?: string }; const q = String(b.qr ?? '').trim().slice(0, 512), info = qrCheck(q);
          if (!info.ok) return json(req, { error: info.why ?? 'format' }, 400);
          await kvSet(env, 'pay_qr', q); await flag(env, me.id, 'admin:payqr', `${info.kind} ...${info.tail}`);
          return json(req, { ok: true, qr: info });
        }
        if (path === '/admin/payopen' && req.method === 'POST') {
          const b = await req.json().catch(() => ({})) as { open?: boolean }; await kvSet(env, 'pay_open', b.open ? '1' : '0');
          await flag(env, me.id, 'admin:payopen', b.open ? 'open' : 'closed'); return json(req, { ok: true, open: !!b.open });
        }
        // 💳 a paid pack given by hand (the money is in the bank but the slip check refused it): recorded like a real slip (ref
        // 'hand-…'), so VIP / diamonds / the supporter count all work as usual; the admin names the pack and the bank's time
        if (path === '/admin/payhand' && req.method === 'POST') {
          const b = await req.json().catch(() => ({})) as { id?: string; pack?: string; note?: string };
          const p = packOf(String(b.pack ?? '')); if (!p) return json(req, { error: 'pack' }, 400);
          const id = String(b.id ?? ''), save = await one<{ id: string }>('SELECT id FROM saves WHERE id = ?', id); if (!save) return json(req, { error: 'target' }, 400);
          const first = !(await one("SELECT 1 AS x FROM payments WHERE id = ? AND status = 'ok' AND pack LIKE 'd%' LIMIT 1", id));
          const dia = p.days ? 0 : packDiamonds(p, first), ref = 'hand-' + now.toString(36) + '-' + id.slice(0, 6);
          await DB.prepare("INSERT INTO payments (ref, id, pack, thb, dia, at, status) VALUES (?, ?, ?, ?, ?, ?, 'paid')").bind(ref, id, p.id, p.thb, dia, now).run();
          await flag(env, me.id, 'admin:payhand', `${id} ${p.id} ฿${p.thb} ${String(b.note ?? '').slice(0, 80)}`);
          return (await payCredit(env, id, ref, dia, p.thb, p.id)) ? json(req, { ok: true, dia, days: p.days }) : json(req, { error: 'credit' }, 500);
        }
        // 💳 a slip waiting for review (refused only for the receiver account): the admin checked the bank — pay it, or reject it
        if (path === '/admin/payreview' && req.method === 'POST') {
          const b = await req.json().catch(() => ({})) as { ref?: string; ok?: boolean };
          const r = await one<{ ref: string; id: string; pack: string; thb: number; dia: number; at: number }>("SELECT ref, id, pack, thb, dia, at FROM payments WHERE ref = ? AND status = 'review'", String(b.ref ?? ''));
          if (!r) return json(req, { error: 'ref' }, 400);
          const u = await DB.prepare(`UPDATE payments SET status = ? WHERE ref = ? AND status = 'review'`).bind(b.ok ? 'paid' : 'rejected', r.ref).run() as { meta?: { changes?: number } };
          if (!u.meta?.changes) return json(req, { error: 'ref' }, 400);
          await flag(env, me.id, b.ok ? 'admin:payok' : 'admin:payno', `${r.id} ${r.pack} ฿${r.thb} ${r.ref}`);
          if (!b.ok) return json(req, { ok: true });
          return (await payCredit(env, r.id, r.ref, r.dia, r.thb, r.pack, Number(r.at) || now)) ? json(req, { ok: true }) : json(req, { error: 'credit' }, 500);
        }
        if (path === '/admin/paycredit' && req.method === 'POST') {   // a checked slip whose diamonds did not arrive: send them again
          const b = await req.json().catch(() => ({})) as { ref?: string };
          const r = await one<{ ref: string; id: string; pack: string; thb: number; dia: number; at: number }>("SELECT ref, id, pack, thb, dia, at FROM payments WHERE ref = ? AND status = 'paid'", String(b.ref ?? ''));
          if (!r) return json(req, { error: 'ref' }, 400);
          return (await payCredit(env, r.id, r.ref, r.dia, r.thb, r.pack, Number(r.at) || now)) ? json(req, { ok: true }) : json(req, { error: 'credit' }, 500);
        }
        // 🧹 OBT day (src/systems/obtWipe.ts): maintenance on/off (kicks everyone online), a dry-run count, the wipe (backup
        // tables first, then every save made fresh + what is ticked to keep), and a way back from a backup
        if (path === '/admin/obt') {
          const b = req.method === 'POST' ? await req.json().catch(() => ({})) as { action?: string; on?: boolean; msg?: string; keep?: string[]; confirm?: string; table?: string } : {} as { action?: string; table?: string; on?: boolean; msg?: string; keep?: string[]; confirm?: string };
          const keep = (Array.isArray(b.keep) ? b.keep : []).map(String).filter(k => KEEP_OPTS.some(o => o.id === k));
          const mraw = await kvGet(env, 'maint'); let mt: { on: boolean; msg: string; since: number } | null = null; try { mt = mraw ? JSON.parse(mraw) : null; } catch { mt = null; }
          const backups = async () => ((await DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'bak_%' ORDER BY name DESC").all<{ name: string }>()).results ?? []).map(r => r.name);
          if (b.action === 'maint') {
            const v = { on: !!b.on, msg: String(b.msg ?? '').slice(0, 200), since: b.on ? (mt?.on ? mt.since : now) : 0 };
            await kvSet(env, 'maint', JSON.stringify(v)); maintC = { at: Date.now(), v }; await flag(env, me.id, 'admin:maint', v.on ? 'on: ' + v.msg : 'off');
            if (v.on) {   // everyone online now: saved and sent away with the message
              const on = await (await cw.fetch(new Request('https://r/onlinelist'))).json() as { ids: string[] };
              await Promise.all(on.ids.filter(id => !isAdminId(env, id)).slice(0, 300).map(id => env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/kick?id=' + id, { method: 'POST', body: JSON.stringify({ msg: v.msg }) })).catch(() => null)));
            }
            return json(req, { ok: true, maint: v });
          }
          if (b.action === 'list') {   // 📋 who holds what (mounts / wings / diamonds / wheel looks) — now, or in a backup made before a wipe
            const t = String(b.table ?? ''), src = t && /^bak_\d{12,14}_saves$/.test(t) && (await backups()).includes(t) ? t : 'saves';
            const rows = (await DB.prepare(`SELECT s.id, a.name, s.data FROM ${src} s LEFT JOIN accounts a ON a.id = s.id`).all<{ id: string; name: string | null; data: string }>()).results ?? [];
            const out = [];
            for (const r of rows) {
              let d: Record<string, unknown> = {}; try { d = JSON.parse(r.data); } catch { continue; }
              const arr = (k: string) => Array.isArray(d[k]) ? (d[k] as string[]) : [];
              const x = { id: r.id, name: String(d.name ?? r.name ?? ''), lv: Number(d.level) || 1, dia: Number(d.diamonds) || 0, wings: arr('wings'), mounts: arr('mounts'), pets: arr('pets'), skins: arr('skins'), names: arr('nameColors'), titles: arr('titles').filter(q => ['cbt', 'storm', 'sup1', 'sup7'].includes(q)), vip: Number(d.vipUntil) > now ? Number(d.vipUntil) : 0, paid: Number(d.topupThb) || 0 };
              if (x.dia > 0 || x.wings.length || x.mounts.some(m => m !== 'horse') || x.pets.length || x.skins.length) out.push(x);
            }
            out.sort((p, q) => q.dia - p.dia || q.wings.length - p.wings.length || q.mounts.length - p.mounts.length);
            const wn = (id: string) => (WING_BY_ID[id] ? `${WING_BY_ID[id].name} (${WING_BY_ID[id].tier === 'X' ? 'Limited' : WING_BY_ID[id].tier})` : id), mn = (id: string) => (MOUNTS as Record<string, { name: string }>)[id]?.name ?? id;
            return json(req, { ok: true, src, rows: out.map(x => ({ ...x, wings: x.wings.map(wn), mounts: x.mounts.map(mn) })) });
          }
          if (b.action === 'preview') {
            const rows = ((await DB.prepare('SELECT data FROM saves').all<{ data: string }>()).results ?? []).map(r => { try { return JSON.parse(r.data); } catch { return {}; } });
            return json(req, { ok: true, sum: wipeSummary(rows, keep) });
          }
          if (b.action === 'wipe') {
            if (b.confirm !== 'ล้างข้อมูล') return json(req, { error: 'confirm' }, 400);
            if (!mt?.on || now - mt.since < 60000) return json(req, { error: 'maint' }, 400);   // (maintenance on for a minute first: every game has saved and left)
            const stamp = new Date(now + 7 * 3600000).toISOString().slice(0, 19).replace(/[-T:]/g, '');   // (Thai time to the second, e.g. 20261120193005)
            for (const t of ['saves', 'guilds', 'char_names', 'market', 'market_pay', 'town', 'accounts']) await DB.prepare(`CREATE TABLE bak_${stamp}_${t} AS SELECT * FROM ${t}`).run();
            await kvSet(env, 'wipe_at', String(now)); wipeC = { at: Date.now(), v: now };
            const rows = (await DB.prepare('SELECT id, data FROM saves').all<{ id: string; data: string }>()).results ?? [];
            const names = new Set<string>(); let n = 0;
            for (let i = 0; i < rows.length; i += 50) {
              const st = rows.slice(i, i + 50).map(r => { let o: Record<string, unknown> = {}; try { o = JSON.parse(r.data); } catch { /* broken row: fresh */ } const w = wipeSave(o, keep, now); if (typeof w.name === 'string') names.add(w.name.toLowerCase()); const d = JSON.stringify(w); return DB.prepare('UPDATE saves SET data = ?, size = ?, rev = rev + 1, at = ? WHERE id = ?').bind(d, d.length, now, r.id); });
              await DB.batch(st); n += st.length;
            }
            await DB.prepare("DELETE FROM market WHERE status = 'open'").run();
            await DB.prepare('DELETE FROM market_pay WHERE done = 0').run();
            await DB.prepare('DELETE FROM mail_all').run();
            await DB.prepare('UPDATE town SET broken = 0, at = 0, donated = 0, donors = NULL').run();
            if (!keep.includes('guild')) await DB.prepare('DELETE FROM guilds').run();
            if (keep.includes('name')) { const all2 = ((await DB.prepare('SELECT name_key FROM char_names').all<{ name_key: string }>()).results ?? []); for (const r of all2) if (!names.has(r.name_key)) await DB.prepare('DELETE FROM char_names WHERE name_key = ?').bind(r.name_key).run(); }
            else { await DB.prepare('DELETE FROM char_names').run(); await DB.prepare('UPDATE accounts SET name = NULL, name_key = NULL').run(); }
            await flag(env, me.id, 'admin:obtwipe', `${n} saves, keep ${keep.join(',')} (+${ALWAYS_KEEP.join(',')}), backup bak_${stamp}_*`);
            return json(req, { ok: true, n, backup: 'bak_' + stamp });
          }
          if (b.action === 'restore') {   // the saves (characters) back from a backup — guilds / market / names stay as they are now
            const t = String(b.table ?? ''); if (b.confirm !== 'กู้คืน' || !/^bak_\d{12,14}_saves$/.test(t) || !(await backups()).includes(t)) return json(req, { error: 'confirm' }, 400);
            if (!mt?.on) return json(req, { error: 'maint' }, 400);
            await DB.batch([DB.prepare('DELETE FROM saves'), DB.prepare(`INSERT INTO saves SELECT * FROM ${t}`)]);
            await kvSet(env, 'wipe_at', String(now)); wipeC = { at: Date.now(), v: now };
            await flag(env, me.id, 'admin:obtrestore', t);
            return json(req, { ok: true });
          }
          return json(req, { maint: mt, wipeAt: Number(await kvGet(env, 'wipe_at')) || 0, backups: await backups(), opts: KEEP_OPTS.map(o => ({ id: o.id, label: o.label, def: o.def })), always: ALWAYS_KEEP,
            counts: await one('SELECT (SELECT COUNT(*) FROM saves) saves, (SELECT COUNT(*) FROM guilds) guilds, (SELECT COUNT(*) FROM market WHERE status = \'open\') market, (SELECT COUNT(*) FROM char_names) names') });
        }
        // 👑 supporter tiers (src/systems/supporter.ts): the season the payments count in + who paid how much in it
        if (path === '/admin/sup') {
          if (req.method === 'POST') {
            const b = await req.json().catch(() => ({})) as { from?: number; to?: number };
            const from = Math.max(0, Number(b.from) || 0), to = Math.max(from, Number(b.to) || 0);
            await kvSet(env, 'sup_season', from ? JSON.stringify({ from, to }) : ''); await flag(env, me.id, 'admin:supseason', from ? `${new Date(from).toISOString()} → ${new Date(to).toISOString()}` : 'off');
          }
          let zn: SupSeason | null = null; try { const v = await kvGet(env, 'sup_season'); zn = v ? JSON.parse(v) : null; } catch { zn = null; }
          return json(req, { season: zn, on: supSeasonOn(zn, now),
            rows: await all("SELECT s.id, a.name, CAST(json_extract(s.data, '$.supPaid') AS REAL) AS paid, CAST(json_extract(s.data, '$.supTier') AS INTEGER) AS tier, json_extract(s.data, '$.supWall') AS wall FROM saves s LEFT JOIN accounts a ON a.id = s.id WHERE json_extract(s.data, '$.supPaid') > 0 ORDER BY paid DESC LIMIT 300") });
        }
        // 🤖 how many village heroes (bots) one room may have (src/systems/bots.ts); 0 = none. Games read it when they enter a room.
        if (path === '/admin/bots') {
          if (req.method === 'POST') {
            const b = await req.json().catch(() => ({})) as { n?: number }, n = Math.max(0, Math.min(12, Math.round(Number(b.n) || 0)));
            await kvSet(env, 'bots', String(n)); botsC = null; await flag(env, me.id, 'admin:bots', String(n));
          }
          const n = await botsPerRoom(env), rooms = ['v', ...Array.from({ length: 50 }, (_, i) => 'm' + (i + 1))];
          const per = rooms.map(r => ({ r, k: n ? botsIn(r, now, n).length : 0 })).filter(q => q.k);
          return json(req, { n, max: 12, def: BOT_ROOM_MAX, now: per.reduce((a, q) => a + q.k, 0), rooms: per });
        }
        // 🎁 the skin chest event (src/systems/skinGacha.ts): start now for N days (default 7) / stop
        if (path === '/admin/egg') {   // 🥚 the egg event: status, stop / resume (the window is in src/systems/eggEvent.ts)
          if (req.method === 'POST') { const b = await req.json().catch(() => ({})) as { off?: boolean }; if (b.off !== undefined) { await kvSet(env, 'egg_off', b.off ? 'on' : 'off'); await flag(env, me.id, 'admin:egg', b.off ? 'stop' : 'resume'); } }
          await eggState(env, true);
          const rows = (await env.DB.prepare('SELECT k, v FROM kv WHERE k LIKE ?').bind(`egg_%:${EGG_ID}:%`).all<{ k: string; v: string }>().catch(() => ({ results: [] }))).results ?? [];
          return json(req, { open: eggOpen(), off: EGG_SW.off, start: EGG_START, end: EGG_END, counts: Object.fromEntries(rows.map(r => [r.k.replace(`:${EGG_ID}`, ''), Number(r.v) || 0])) });
        }
        if (path === '/admin/altar') {   // 🔥 the altar event: status, stop / resume (the event's window is in src/systems/altar.ts)
          if (req.method === 'POST') { const b = await req.json().catch(() => ({})) as { off?: boolean }; if (b.off !== undefined) { await kvSet(env, 'altar_off', b.off ? 'on' : 'off'); await flag(env, me.id, 'admin:altar', b.off ? 'stop' : 'resume'); } }
          const c = await altarState(env, true);
          const byR = Object.fromEntries(((await env.DB.prepare('SELECT k, v FROM kv WHERE k LIKE ?').bind(`altar_r:${ALTAR_ID}:%`).all<{ k: string; v: string }>().catch(() => ({ results: [] }))).results ?? []).map(x => [x.k.split(':')[2], Number(x.v) || 0]));
          return json(req, { byR, open: altarOpen(), off: c.off, start: ALTAR_ID, end: ALTAR_END, total: c.total, steps: ALTAR_STEPS, when: c.when, exp: { ...EV_EXP }, ...(await altarTop(env)) });
        }
        if (path === '/admin/fuse') {   // 🔥 gear fusion: open / close (the button in every game follows within a few minutes)
          if (req.method === 'POST') { const b = await req.json().catch(() => ({})) as { on?: boolean }; if (b.on !== undefined) { await kvSet(env, 'fuse_on', b.on ? 'on' : 'off'); fuseC = null; await flag(env, me.id, 'admin:fuse', b.on ? 'on' : 'off'); } }
          return json(req, { on: await fuseOn(env) });
        }
        if (path === '/admin/promo') {   // 📣 the post event: on / off (the glowing button in every game follows within a minute or two)
          if (req.method === 'POST') {
            const b = await req.json().catch(() => ({})) as { on?: boolean };
            if (b.on !== undefined) { await kvSet(env, 'promo_on', b.on ? 'on' : 'off'); promoC = null; await flag(env, me.id, 'admin:promo', b.on ? 'on' : 'off'); }
          }
          const sent = await one("SELECT COUNT(*) AS n, COALESCE(SUM(CAST(substr(detail, 1, instr(detail, ' ') - 1) AS INTEGER)), 0) AS posts FROM flags WHERE what = 'admin:promogive'").catch(() => null) as { n?: number; posts?: number } | null;
          const wait = await one("SELECT COUNT(*) AS n FROM promo_posts WHERE status = 'wait'").catch(() => null) as { n?: number } | null;
          return json(req, { on: await promoOn(env), sends: sent?.n ?? 0, posts: sent?.posts ?? 0, wait: wait?.n ?? 0 });
        }
        if (path === '/admin/promoq') {   // 📣 the posts waiting (newest last = first come first served) or recently decided — without the pictures
          const st = url.searchParams.get('st') === 'done' ? 'done' : 'wait';
          return json(req, { rows: await all(st === 'wait' ? "SELECT pid, id, name, plat, link, at, status FROM promo_posts WHERE status = 'wait' ORDER BY at LIMIT 100" : "SELECT pid, id, name, plat, link, at, status, by_id, done_at, posts FROM promo_posts WHERE status != 'wait' ORDER BY done_at DESC LIMIT 100") });
        }
        if (path === '/admin/promoimg') { const r = await one('SELECT img FROM promo_posts WHERE pid = ?', Number(url.searchParams.get('pid'))) as { img?: string } | null; return json(req, { img: r?.img ?? '' }); }
        if (path === '/admin/promodo' && req.method === 'POST') {   // 📣 approve (boxes into the mailbox) or turn down one post
          const b = await req.json().catch(() => ({})) as { pid?: number; ok?: boolean; posts?: number };
          const row = await one("SELECT pid, id FROM promo_posts WHERE pid = ? AND status = 'wait'", Number(b.pid)) as { pid: number; id: string } | null;
          if (!row) return json(req, { error: 'gone' }, 400);
          const posts = Math.max(1, Math.min(20, Math.floor(Number(b.posts) || 1)));
          // (claim the row first: two admins pressing at once never pay twice)
          const claim = await env.DB.prepare("UPDATE promo_posts SET status = ?, by_id = ?, done_at = ?, posts = ?, img = '' WHERE pid = ? AND status = 'wait'").bind(b.ok ? 'ok' : 'no', me.id, Date.now(), b.ok ? posts : 0, row.pid).run() as { meta?: { changes?: number } };
          if (!claim.meta?.changes) return json(req, { error: 'gone' }, 400);
          if (!b.ok) { await flag(env, row.id, 'admin:promono', `post #${row.pid} — by ${me.id}`); return json(req, { ok: true }); }
          const qty = posts * PROMO_PER_POST;
          const r = await env.PLAYER.get(env.PLAYER.idFromName(row.id)).fetch(new Request('https://p/gift?id=' + row.id, { method: 'POST', body: JSON.stringify({ items: [{ id: PROMO, qty }], note: `ขอบคุณที่โพสต์ชวนเพื่อน! โพสต์ผ่านแล้ว ได้กล่องอีเวนต์ ${qty} กล่อง • กดรับแล้วเปิดได้ที่กระเป๋า หรือปุ่มเรืองแสง 📣 อีเวนต์` }) }));
          const out = await r.json() as { ok?: boolean; error?: string };
          if (!out.ok) { await env.DB.prepare("UPDATE promo_posts SET status = 'wait', by_id = NULL, done_at = NULL, posts = NULL WHERE pid = ?").bind(row.pid).run(); return json(req, { error: out.error ?? 'gift' }, 400); }   // (not sent: back in the queue — the picture is gone, the admin decides from the row)
          await flag(env, row.id, 'admin:promogive', `${posts} posts (${qty} boxes) #${row.pid} — by ${me.id}`);
          return json(req, { ok: true, qty });
        }
        if (path === '/admin/promogive' && req.method === 'POST') {   // 📣 a checked post (or several): 10 event boxes each, into the mailbox
          const b = await req.json().catch(() => ({})) as { id?: string; posts?: number; note?: string };
          const id = String(b.id ?? ''); if (!id || !(await one('SELECT 1 AS x FROM saves WHERE id = ?', id))) return json(req, { error: 'target' }, 400);
          const posts = Math.max(1, Math.min(20, Math.floor(Number(b.posts) || 1))), qty = posts * PROMO_PER_POST;
          const note = `ขอบคุณที่โพสต์ชวนเพื่อน! ${posts} โพสต์ = กล่องอีเวนต์ ${qty} กล่อง • กดรับแล้วเปิดที่ปุ่มเรืองแสง 📣 อีเวนต์ หรือ กระเป๋า` + (String(b.note ?? '').trim() ? '\n' + String(b.note).trim().slice(0, 120) : '');
          const r = await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/gift?id=' + id, { method: 'POST', body: JSON.stringify({ items: [{ id: PROMO, qty }], note }) }));
          const out = await r.json() as { ok?: boolean; text?: string; error?: string };
          if (out.ok) await flag(env, id, 'admin:promogive', `${posts} posts (${qty} boxes) — by ${me.id}`);
          return json(req, { ...out, qty }, out.ok ? 200 : 400);
        }
        if (path === '/admin/skinev') {
          if (req.method === 'POST') {
            const b = await req.json().catch(() => ({})) as { days?: number; off?: boolean; theme?: string };
            const days = Math.max(1, Math.min(30, Number(b.days) || SG_EVENT_DAYS)), xmas = b.theme === 'xmas';   // (🎄 the Christmas box: to the end of 25 Dec)
            await kvSet(env, 'skin_ev', b.off ? 'off' : JSON.stringify(xmas ? { id: 'x' + now.toString(36), from: now, to: XMAS_END, theme: 'xmas' } : { id: 'e' + now.toString(36), from: now, to: now + days * 86400000 })); skinEvC = null;
            await flag(env, me.id, 'admin:skinev', b.off ? 'off' : xmas ? 'xmas' : `${days} days`);
          }
          const z = await skinEvent(env);
          return json(req, { ev: z, on: skinEvOn(z, now) });
        }
        // 🌋 the world boss event (src/systems/worldBoss.ts): start (now / today 18:00) for N days, change its HP, stop
        if (path === '/admin/wboss') {
          if (req.method === 'POST') {
            const b = await req.json().catch(() => ({})) as { off?: boolean; hp?: number; days?: number; start?: string }, cur = await wbossBig(env);
            const days = Math.max(1, Math.min(30, Number(b.days) || WB_DAYS)), hp = Math.max(0, Math.min(1e13, Math.floor(Number(b.hp) || 0)));
            const bkk = new Date(now + 7 * 3600000), six = Date.UTC(bkk.getUTCFullYear(), bkk.getUTCMonth(), bkk.getUTCDate(), 11);
            const z = b.off ? 'off' : b.start ? JSON.stringify({ id: 'wb' + now.toString(36), from: b.start === 'now' ? now : six, to: (b.start === 'now' ? now : six) + days * 86400000, hp: hp || WB_HP })
              : cur ? JSON.stringify({ ...cur, ...(hp ? { hp } : {}), ...(b.days ? { to: cur.from + days * 86400000 } : {}) }) : null;
            if (z) { await kvSet(env, 'wboss', z); wbEvC = null; await flag(env, me.id, 'admin:wboss', b.off ? 'off' : z.slice(0, 200)); }
          }
          const board = await (await env.ROOM.get(env.ROOM.idFromName('m600')).fetch(new Request('https://r/wbview?id=' + me.id))).json().catch(() => null);
          return json(req, { ev: await wbossEvent(env), board });
        }
        // 🎟 the season pass's season (src/systems/seasonPass.ts) + who bought it
        if (path === '/admin/pass') {
          if (req.method === 'POST') {
            const b = await req.json().catch(() => ({})) as { id?: string; name?: string; from?: number; to?: number };
            const from = Math.max(0, Number(b.from) || 0), to = Math.max(from, Number(b.to) || 0), id = String(b.id ?? '').replace(/[^a-z0-9_-]/gi, '').slice(0, 16);
            await kvSet(env, 'pass_season', from && id ? JSON.stringify({ id, name: String(b.name ?? '').slice(0, 40), from, to }) : ''); passC = null;
            await flag(env, me.id, 'admin:pass', from && id ? `${id} ${new Date(from).toISOString()} → ${new Date(to).toISOString()}` : 'off');
          }
          const z = await passSeason(env);
          return json(req, { season: z, on: passOn(z, now), bought: await all("SELECT p.id, a.name, p.thb, p.at FROM payments p LEFT JOIN accounts a ON a.id = p.id WHERE p.pack = 'pass' AND p.status = 'ok' ORDER BY p.at DESC LIMIT 200") });
        }
        if (path === '/admin/supset' && req.method === 'POST') {   // a reversed payment: the admin lowers the total by hand (the tier follows)
          const b = await req.json().catch(() => ({})) as { id?: string; paid?: number };
          const id = String(b.id ?? ''); if (!id || !(await one('SELECT 1 AS x FROM saves WHERE id = ?', id))) return json(req, { error: 'target' }, 400);
          const out = await (await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/supset?id=' + id, { method: 'POST', body: JSON.stringify({ paid: Number(b.paid) || 0 }) }))).json() as { ok?: boolean; tier?: number };
          if (out.ok) await flag(env, id, 'admin:supset', `${b.paid}฿ → tier ${out.tier} — by ${me.id}`);
          return json(req, out, out.ok ? 200 : 400);
        }
        // ✉️ a letter to one player (a warning, a thank-you) — no gift; written at once, the game is told
        if (path === '/admin/letter' && req.method === 'POST') {
          const b = await req.json().catch(() => ({})) as { id?: string; title?: string; text?: string };
          const id = String(b.id ?? ''), title = String(b.title ?? '').trim().slice(0, 40), text = String(b.text ?? '').trim().slice(0, 300);
          if (!title || !text) return json(req, { error: 'empty' }, 400);
          if (!id || !(await one('SELECT 1 AS x FROM saves WHERE id = ?', id))) return json(req, { error: 'target' }, 400);
          const r = await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/letter?id=' + id, { method: 'POST', body: JSON.stringify({ title, text }) }));
          const out = await r.json() as { ok?: boolean; error?: string };
          if (out.ok) await flag(env, id, 'admin:letter', `${title} — by ${me.id}`);
          return json(req, out, out.ok ? 200 : 400);
        }
        if (path === '/admin/grantpet' && req.method === 'POST') {   // 🐉 (director 27 Nov) a mount / wing put straight into what the hero owns — no letter, no popup (a quiet thank-you)
          const b = await req.json().catch(() => ({})) as { id?: string; mount?: string; wing?: string; pet?: string };
          const id = String(b.id ?? ''), mount = b.mount && b.mount in MOUNTS ? b.mount : '', wing = b.wing && WING_BY_ID[b.wing] ? b.wing : '', pet = b.pet === 'cloud' ? 'cloud' : '';   // (⛈ director 30 Nov: "a button to send the cloud")
          if (!id || !(await one('SELECT 1 AS x FROM saves WHERE id = ?', id))) return json(req, { error: 'target' }, 400);
          if (!mount && !wing && !pet) return json(req, { error: 'what' }, 400);
          const out = await (await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/grantpet?id=' + id, { method: 'POST', body: JSON.stringify({ mount, wing, pet }) }))).json() as { ok?: boolean; got?: string[]; pets?: string[]; error?: string };
          if (!out.ok) return json(req, { error: out.error ?? 'grant' }, 500);
          await flag(env, id, 'admin:grantpet', `${(out.got ?? []).join(', ') || 'มีอยู่แล้ว'} (pets: ${(out.pets ?? []).join('/') || '-'}) — by ${me.id}`);
          return json(req, { ok: true, got: out.got ?? [], pets: out.pets ?? [] });
        }
        if (path === '/admin/give' && req.method === 'POST') {   // send gold / wood / stone / food / items / 💎 diamonds (director 4 Dec, ≤ DIA_GIFT_MAX a letter) to a player — into the mailbox, logged in flags
          const b = await req.json().catch(() => ({})) as { id?: string; diamonds?: number; exp?: number; gold?: number; wood?: number; stone?: number; food?: number; items?: { id: string; qty: number }[]; note?: string };
          const id = String(b.id ?? ''); if (!id || !(await one('SELECT 1 AS x FROM saves WHERE id = ?', id))) return json(req, { error: 'target' }, 400);
          const r = await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/gift?id=' + id, { method: 'POST', body: JSON.stringify(b) }));
          const out = await r.json() as { ok?: boolean; text?: string; error?: string };
          if (out.ok) await flag(env, id, 'admin:give', `${out.text} — by ${me.id}`);
          return json(req, out, out.ok ? 200 : 400);
        }
        if (path === '/admin/giveset' && req.method === 'POST') {   // 🛡 (director 1 Dec) set pieces into the player's mailbox
          const b = await req.json().catch(() => ({})) as { id?: string };
          const id = String(b.id ?? ''); if (!id || !(await one('SELECT 1 AS x FROM saves WHERE id = ?', id))) return json(req, { error: 'target' }, 400);
          const r = await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/giveset?id=' + id, { method: 'POST', body: JSON.stringify(b) }));
          const out = await r.json() as { ok?: boolean; text?: string; error?: string };
          if (out.ok) await flag(env, id, 'admin:giveset', `${out.text} — by ${me.id}`);
          return json(req, out, out.ok ? 200 : 400);
        }
        if (path === '/admin/givegear' && req.method === 'POST') {   // ⚔ (24 Nov) gear with real affixes (as a drop could roll, or every roll at its top) + upgrade, into the player's mailbox
          const b = await req.json().catch(() => ({})) as { id?: string; item?: string; qty?: number; upg?: number; max?: boolean; note?: string };
          const id = String(b.id ?? ''); if (!id || !(await one('SELECT 1 AS x FROM saves WHERE id = ?', id))) return json(req, { error: 'target' }, 400);
          const d = ITEMS[String(b.item ?? '')]; if (!d || !isGear(d)) return json(req, { error: 'item' }, 400);
          const r = await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/givegear?id=' + id, { method: 'POST', body: JSON.stringify({ item: d.id, qty: b.qty, upg: b.upg, max: !!b.max, note: b.note }) }));
          const out = await r.json() as { ok?: boolean; text?: string; error?: string };
          if (out.ok) await flag(env, id, 'admin:givegear', `${out.text} — by ${me.id}`);
          return json(req, out, out.ok ? 200 : 400);
        }
        if (path === '/admin/mailall') {   // letters to everyone: the list, or a new one (POST) — each player gets it on their next visit
          if (req.method === 'POST') {
            const b = await req.json().catch(() => ({})) as Gift & { title?: string; text?: string; days?: number };
            const title = String(b.title ?? '').trim().slice(0, 40); if (!title) return json(req, { error: 'title' }, 400);
            const days = Math.max(0, Math.min(90, Number(b.days) || 0)), gift = cleanGift(b); delete gift.diamonds;   // (💎 never to everyone at once — one player at a time from the gift form)
            await DB.prepare('INSERT INTO mail_all (at, title, text, gift, until, by_id) VALUES (?, ?, ?, ?, ?, ?)').bind(now, title, String(b.text ?? '').slice(0, 300), JSON.stringify(gift), days ? now + days * 86400000 : 0, me.id).run();
            return json(req, { ok: true, text: `${title}${giftText(gift) ? ' — ' + giftText(gift) : ''}` });
          }
          return json(req, { rows: await all('SELECT id, at, title, text, gift, until FROM mail_all ORDER BY id DESC LIMIT 100') });
        }
        if (path === '/admin/act' && req.method === 'POST') {   // ban / unban, mute / unmute (the admin's own account is never touched)
          const b = await req.json().catch(() => ({})) as { id?: string; what?: string; hours?: number };
          const id = String(b.id ?? ''); if (!id || (env.ADMINS ?? '').split(',').includes(id)) return json(req, { error: 'target' }, 400);
          if (b.what === 'ban') { await DB.prepare('UPDATE accounts SET banned = 1 WHERE id = ?').bind(id).run(); await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/kick?id=' + id, { method: 'POST', body: JSON.stringify({ msg: 'This account has been suspended.' }) })).catch(() => null); }   // (⛔ out of the game now, not at the next login)
          else if (b.what === 'unban') await DB.prepare('UPDATE accounts SET banned = 0 WHERE id = ?').bind(id).run();
          else if (b.what === 'mute') await DB.prepare('UPDATE accounts SET muted_until = ? WHERE id = ?').bind(now + Math.max(1, Math.min(720, Number(b.hours) || 24)) * 3600000, id).run();
          else if (b.what === 'unmute') await DB.prepare('UPDATE accounts SET muted_until = 0 WHERE id = ?').bind(id).run();
          else if (b.what === 'refadd') {   // 🤝 count a friend for this inviter by hand (the director checked them: e.g. students sharing one dorm's internet)
            const fr = await one<{ id: string }>('SELECT id FROM accounts WHERE id = ? OR name = ? LIMIT 1', String((b as { friend?: string }).friend ?? ''), String((b as { friend?: string }).friend ?? ''));
            if (!fr || fr.id === id) return json(req, { error: 'ไม่พบเพื่อนคนนี้' }, 400);
            const had = await one<{ inviter: string }>('SELECT inviter FROM referrals WHERE invitee = ?', fr.id);
            if (had) return json(req, { error: had.inviter === id ? 'นับให้แล้ว' : 'เพื่อนคนนี้ถูกนับให้คนอื่นแล้ว' }, 400);
            await DB.prepare('INSERT INTO referrals (invitee, inviter, at) VALUES (?, ?, ?)').bind(fr.id, id, now).run();
          }
          else if (b.what === 'wipe') {   // 🧹 a cheater's account starts over (Lv1, no gold / items / mounts / wings); their open listings come off the market
            await DB.prepare("UPDATE market SET status = 'cancel' WHERE seller = ? AND status = 'open'").bind(id).run();
            await DB.prepare('UPDATE market_pay SET done = 1 WHERE seller = ? AND done = 0').bind(id).run();
            await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/wipe?id=' + id, { method: 'POST' }));
          }
          else if (b.what === 'vip1') {   // 👑 (director 12 Dec) VIP 1 day, given by hand — added on top of any VIP left
            const r = await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/grantvip?id=' + id, { method: 'POST', body: JSON.stringify({ days: 1 }) }));
            if (!r.ok) return json(req, { error: 'ไม่พบตัวละคร' }, 400);
            await flag(env, id, 'admin:vip', '1 day');
          }
          else if (b.what === 'refwing') {   // 🪽 the invite reward wing, given by hand
            await env.PLAYER.get(env.PLAYER.idFromName(id)).fetch(new Request('https://p/grantwing?id=' + id, { method: 'POST', body: JSON.stringify({ wing: REF_WING }) }));
          }
          else return json(req, { error: 'what' }, 400);
          await flag(env, id, 'admin:' + b.what, `by ${me.id}`);
          return json(req, { ok: true });
        }
        return json(req, { error: 'not found' }, 404);
      }
      if (path === '/reports' && (env.ADMINS ?? '').split(',').includes(me.id)) {
        const rows = (await env.DB.prepare('SELECT r.at, r.room, r.text, r.target, t.name AS target_name, t.muted_until, b.name AS by_name FROM reports r LEFT JOIN accounts t ON t.id = r.target LEFT JOIN accounts b ON b.id = r.by_id ORDER BY r.at DESC LIMIT 100').all()).results;
        return json(req, { reports: rows });
      }
      if (path === '/name' && req.method === 'POST') {
        if (me.name) return json(req, { error: 'set', name: me.name }, 409);
        const body = await req.json().catch(() => ({})) as { name?: string };
        const n = cleanName(body.name); if (!n) return json(req, { error: 'bad' }, 400);
        if (await env.DB.prepare('SELECT 1 AS x FROM char_names WHERE name_key = ? AND id <> ?').bind(n.toLowerCase(), me.id).first()) return json(req, { error: 'taken' }, 409);   // (another account's other character)
        try { await env.DB.prepare('UPDATE accounts SET name = ?, name_key = ? WHERE id = ? AND name IS NULL').bind(n, n.toLowerCase(), me.id).run(); }
        catch { return json(req, { error: 'taken' }, 409); }
        return json(req, { name: n });
      }

      // the save lives in the player's object (it writes the database); the game's copy only brings what is not valuable
      if (path === '/save') {
        const stub = env.PLAYER.get(env.PLAYER.idFromName(me.id));
        if (req.method === 'GET') return json(req, await (await stub.fetch(new Request('https://p/save?id=' + me.id))).json());
        if (req.method === 'PUT') {
          const raw = await req.text(); if (raw.length > MAX_SAVE + 200) return json(req, { error: 'size' }, 413);
          const r = await stub.fetch(new Request('https://p/merge?id=' + me.id, { method: 'PUT', body: raw }));
          return json(req, await r.json(), r.status);
        }
      }
      if (path === '/save' && req.method === 'PUT') {
        const raw = await req.text(); if (raw.length > MAX_SAVE + 200) return json(req, { error: 'size' }, 413);
        const body = JSON.parse(raw) as { rev?: number; data?: { version?: number } };
        if (!body.data || typeof body.data !== 'object' || typeof body.data.version !== 'number') return json(req, { error: 'data' }, 400);
        const data = JSON.stringify(body.data), now = Date.now();
        const cur = await env.DB.prepare('SELECT rev, at FROM saves WHERE id = ?').bind(me.id).first<{ rev: number; at: number }>();
        if (cur && now - cur.at < SAVE_GAP) return json(req, { error: 'rate', rev: cur.rev }, 429);
        if ((cur?.rev ?? 0) !== (body.rev ?? 0)) return json(req, { error: 'stale', rev: cur?.rev ?? 0, at: cur?.at ?? 0 }, 409);
        // anti-cheat until the rules run here: what only real money / the server gives can never go up through a save
        // (diamonds, VIP) — it is put back to the stored value; big jumps in gold / level are logged for review
        if (cur) {
          const old = await env.DB.prepare('SELECT data FROM saves WHERE id = ?').bind(me.id).first<{ data: string }>();
          const o = JSON.parse(old?.data ?? '{}') as Record<string, number>, n = body.data as Record<string, number>, mins = Math.max(1, (now - cur.at) / 60000);
          for (const k of ['diamonds', 'vipUntil', 'vipTier']) if ((Number(n[k]) || 0) > (Number(o[k]) || 0)) { n[k] = o[k]; await flag(env, me.id, k, `${o[k]} -> raised`); }
          if ((Number(n.gold) || 0) - (Number(o.gold) || 0) > 50000 + 20000 * mins) await flag(env, me.id, 'gold', `${o.gold} -> ${n.gold} in ${Math.round(mins)} min`);
          if ((Number(n.level) || 0) - (Number(o.level) || 0) > 3 + mins / 10) await flag(env, me.id, 'level', `${o.level} -> ${n.level} in ${Math.round(mins)} min`);
        }
        const data2 = JSON.stringify(body.data);
        const rev = (cur?.rev ?? 0) + 1;
        await env.DB.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET rev = excluded.rev, at = excluded.at, size = excluded.size, data = excluded.data')
          .bind(me.id, rev, now, data2.length, data2).run();
        return json(req, { rev, at: now });
      }
      return json(req, { error: 'not found' }, 404);
    } catch (e) {
      return json(req, { error: 'server', detail: String(e).slice(0, 200) }, 500);
    }
  },
};

// ===== a map room: the players in one map see each other and talk =====
/** players a room (the system picks the room — the next one when full): monster maps 30, the Deepwild 100 (director), villages 50 */
/** (director "C") the common monsters are each player's own, on their device; the room runs only roaming bosses */
const SOLO_MONSTERS = true;
/** 🏃 walking faster than this for 6 s in a row is flagged (the game's fastest, the dragon, is ~162 px/s) */
/** 🏃 the map room's walking rule: px a second, a store for skills / late spots, a long jump allowed now and then, the flag */
const WB_STAY = 10000;   // 👹 on the boss's map at least this long before its fall pays
const MOVE_FLAG_N = 15;   // (the rule itself: src/server/moveCheck.ts)
/** 📱 (6 Dec: one hero, two devices, a roaming boss each in two channels) the game's own id, made once per page (net/gameId.ts) */
const gameIdOf = (u: URL) => { const g = u.searchParams.get('g') ?? ''; return /^[a-z0-9]{6,16}$/.test(g) ? g : ''; };
const GHOST_MS = 75000;   // (👻 Room.ghosts: a live game pings every 15 s; a background tab may only every 60 s)
/** ⚔ the hero's real damage a second from its gear (basic swings with crits, x2.5 for skills) — the room's hits are held to
 *  DPS_K times this (23 Nov: the cap went by level only, so a damage hack with weak gear got 5x through on roaming bosses) */
/** 🙏 one-off compensation letters for one player each (key = letter id, given once — remembered in compGot even after the
 *  letter is claimed and gone). 29 Nov: a market sale's gold lost in a server restart (fixed in claim()). */
const COMP: { id: string; key: string; gold: number; title: string; text: string; runs?: number }[] = [
  { id: 'ee8752795ceb7bd550f1f6ea', key: 'comp_mp29', gold: 1357401, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขาย eye_of_dawn (29 พ.ย. ตี 2:45) หายไปตอนเซิร์ฟเวอร์รีสตาร์ท — ทีมงานแก้ระบบแล้วและคืนทองให้ครบ ขออภัยในความไม่สะดวกครับ' },
  { id: 'ee8752795ceb7bd550f1f6ea', key: 'comp_mp27', gold: 647343, title: '🏪 คืนเงินขายของในตลาด (เพิ่มเติม)', text: 'เงินจากการขาย oblivion_blade, dragon_helm (27 พ.ย.) และของอีก 1 ชิ้น (28 พ.ย.) หายไปตอนเซิร์ฟเวอร์รีสตาร์ท — ทีมงานเช็คย้อนหลังแล้วคืนให้ครบ ขออภัยครับ' },
  { id: '4ffff54f65e3633142d8e0fa', key: 'comp_dng29', gold: 0, runs: 3, title: '🕳 คืนรอบดันเจี้ยน', text: 'รอบดันเจี้ยนที่เซิร์ฟไม่รับผล (29 พ.ย.) — ทีมงานคืนรอบให้ 3 รอบ เข้าได้เลยวันนี้ ขออภัยครับ' },   // AdamHumto (Hizeds)
  { id: 'b81c81c8a9dec14cf740fc97', key: 'comp_dng29', gold: 0, runs: 3, title: '🕳 คืนรอบดันเจี้ยน', text: 'รอบดันเจี้ยนที่เซิร์ฟไม่รับผล (29 พ.ย.) — ทีมงานคืนรอบให้ 3 รอบ เข้าได้เลยวันนี้ ขออภัยครับ' },   // Methee (Hizeds)
  { id: '51b20ae1810ec763e9ea7c8e', key: 'comp_mpA', gold: 352129, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // Mc
  { id: 'e771a0d7ac28edcc1c21f75c', key: 'comp_mpA', gold: 154395, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // ตะบันรูเธอ
  { id: '4ffff54f65e3633142d8e0fa', key: 'comp_mpA', gold: 120981, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // AdamHumto
  { id: 'b5b8b9b9c8d87021efda6089', key: 'comp_mpA', gold: 119190, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // ABCD
  { id: '414b121461af9d763276f50d', key: 'comp_mpA', gold: 110484, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // Topper
  { id: '02c527eed5b1674854ea92d0', key: 'comp_mpA', gold: 76276, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // archer007
  { id: '01843b18f32de932e261dd8e', key: 'comp_mpA', gold: 42882, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // Magekey
  { id: 'da02fcc6e638df37374f2c89', key: 'comp_mpA', gold: 40396, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // ์ฉันผิดเอง
  { id: '0453c0da8a338d5d8598cce1', key: 'comp_mpA', gold: 19366, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // Xiaoyao
  { id: '4473c83c0e83dbe360e7ee54', key: 'comp_mpA', gold: 10887, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // Sigxheart
  { id: 'c485f1fc51d0988a21605a0a', key: 'comp_mpA', gold: 8659, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // Aren
  { id: 'b21bba59de134f3dc60f79aa', key: 'comp_mpA', gold: 7539, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // ทศกัณฐ์
  { id: '7ae41f2f37caac93264be216', key: 'comp_mpA', gold: 6488, title: '🏪 คืนเงินขายของในตลาด', text: 'เงินจากการขายของในตลาดบางส่วนหายไปตอนเซิร์ฟเวอร์รีสตาร์ท (27-29 พ.ย.) — ทีมงานเช็คย้อนหลังแล้วคืนให้ ขออภัยในความไม่สะดวกครับ' },   // JCN
];
function compMail(st: GameState, id: string) {
  const got = ((st as { compGot?: string[] }).compGot ??= []); let any = false;
  for (const c of COMP) if (c.id === id && !got.includes(c.key)) {
    addMail(st, { id: c.key, from: 'ทีมงาน Mourncrown', title: c.title, text: c.text, ...(c.gold ? { gold: c.gold } : {}) });
    if (c.runs) { const day = dayKey(Date.now()), t = st as GameState & { dng?: { day: string; used: number; extra?: number } };   // (🕳 dungeon runs back: extra runs for the day of the visit)
      if (t.dng?.day !== day) t.dng = { day, used: 0 }; t.dng.extra = (t.dng.extra ?? 0) + c.runs; }
    got.push(c.key); any = true; }
  return any;
}

/** ⚔ a roaming boss lasts at least this many seconds of its hitters' damage (director: 1-2 minutes) */
const roomCap = (room: string) => room === 'chat-world' ? 5000 : room.startsWith('m300') ? 50 : room.startsWith('m500') ? 200 : room.startsWith('m600') ? 300 : room.startsWith('chat') ? 60 : room.startsWith('w') ? 100 : room.startsWith('m') ? 30 : 50;
// Positions are relayed as they come (the sender is rate-limited), chat is filtered. Uses the hibernation WebSocket
// API so an idle room costs nothing. Monsters are still each player's own (step 3 moves combat here).
interface Who { /** 🔨 the hero's class (Player /lv — the hammer's party aura) */ cls?: string; /** 📱 the game (page) this socket belongs to */ g?: string; /** 🌑 divine power (Player /lv) */ dp?: number; /** ⚔ the monsters hit lately [sid, ms] (src/server/hitCap.ts) */ tg?: [number, number][]; /** 🩸 Free PK: told who holds the throne; the last skill that struck a hero */ fkSeen?: boolean; psT?: number; /** 🏃 where the room trusts the hero to be, when, its store of distance, the last long jump, odd steps, held until, corrections (src/server/moveCheck.ts) */ tx?: number; ty?: number; tT?: number; bk?: number; jT?: number; sk?: number[]; hold?: number; fixN?: number; fixT0?: number; /** ⚔ real damage a second (Player /lv) and the hits held back by the cap in this minute */ dps?: number; wbud?: number; wbudT?: number; hitN?: number; clip?: number; clipT?: number; clipFlagT?: number; /** 🏃 speed watch: the last spot / when, the distance and time walked in this window, windows too fast in a row, last flag */ sx?: number; sy?: number; sT?: number; sD?: number; sMs?: number; sBad?: number; sFlagT?: number; id: string; room: string; name: string; lv?: number; lvT?: number; /** 👑 supporter tier (from the Player, every 10 min) */ sup?: number; supT?: number; /** 🎟 the season plate worn (5) */ pl?: number; /** 🛡 what the hero really owns (Player /lv) */ own?: Looks | null; p?: Record<string, unknown>; n: number; win: number; chatT: number; join: number; bud: number; budT: number;
  /** ⚔ PvP: the hero's fighting numbers (from its Player), server-side HP, last hit sent, fallen at */ pv?: { pw: number; atk: number; matk: number; def: number; hp: number; crit: number; iv: number; cls: string; lv: number; dr?: number; /** 🗡 เงาอมตะ level */ und?: number; /** 🌀 dodge 0-1 (assassin) */ ev?: number; t: number }; /** 🗡 เงาอมตะ: ready again at / untouchable until */ undT?: number; invT?: number; php?: number; phT?: number; paT?: number; dead?: number; /** 📦 the chest this game was shown / hinted about */ pcs?: number; pch?: number; /** ⚔ the round this game was sent the teams of */ brSeen?: number }
const RUDE = ['fuck', 'shit', 'bitch', 'dick', 'เหี้ย', 'ควย', 'สัส', 'เย็ด', 'ระยำ', 'ชาติหมา', 'หี', 'แตด'];
const cleanChat = (t: string) => { let o = t.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 90); for (const w of RUDE) o = o.split(w).join('*'.repeat(w.length)); return o; };
type WbDone = { at: number; killed: boolean; last?: string; lastName?: string; paid?: boolean };
/** one hero on the world boss board: name, total damage, level at the latest hit (→ the board by level) */
type WbRow = [string, number, number?];
/** a shared map's kill pay leaves the room this long after the monster falls (kills in that window go in one call) */
const PAY_SOON_MS = 250;
export class Room {
  /** the map's monsters: the room runs them (src/server/mapSim.ts) — no player's game steers them. In memory: a room
   *  that sleeps forgets, and the map fills up again when the players' games send its walls. */
  sim: MapSim | null = null; timer: ReturnType<typeof setInterval> | null = null;
  /** the map's walls as each player's game sent them (hash → grid + who sent it): the most players agree = used */
  grids = new Map<string, { g: Grid; ids: Set<string> }>(); used = ''; askT = new Map<string, number>();
  /** (chat channels) the last lines, for whoever joins */
  hist: { id: string; name: string; text: string; at: number }[] = [];
  constructor(private state: DOState, private env: Env) { autoPong(state); }
  // 👻 (director 6 Dec: "a hero seen in 2 maps") a phone that switches Wi-Fi ⇄ 4G, or a game left in the background, leaves its
  //  socket here looking open: the game itself has long moved on (net/netWatch.ts makes a new one, maybe in another map), but
  //  this room never heard a goodbye, so the hero stood frozen on its last spot for everyone — and every newcomer was shown it
  //  too. A live game speaks at least every 15 s (its spot every 3 s, a ping every 15 s that Cloudflare answers for us): a socket
  //  silent for GHOST_MS is closed and the others are told the hero left.
  private heard = new Map<WebSocket, number>(); private ghostT = 0;
  private async ghosts(now: number) {
    if (now - this.ghostT < 10000 || !this.state.getWebSocketAutoResponseTimestamp) return; this.ghostT = now;   // (no ping times to go by: never guess)
    for (const w of this.state.getWebSockets()) {
      const me = (w as WSX).deserializeAttachment() as Who; if (!me || (me.room ?? '').startsWith('chat')) continue;   // (chat channels send no pings — never theirs)
      const pong = this.state.getWebSocketAutoResponseTimestamp?.(w)?.getTime() ?? 0, last = Math.max(this.heard.get(w) ?? 0, pong);
      if (!last) { this.heard.set(w, now); continue; }   // (just woken: everyone gets a fresh start)
      if (now - last < GHOST_MS) continue;
      this.heard.delete(w); try { w.close(4100, 'silent'); } catch { /* gone */ }
      await this.webSocketClose(w);   // (the same goodbye as a real one: 'bye' to the others, a new monster host if it was this one)
    }
  }
  private all(skip?: WebSocket) { return this.state.getWebSockets().filter(w => w !== skip).map(w => ({ w, a: (w as WSX).deserializeAttachment() as Who })).filter(x => x.a); }
  private async lvOf(ws: WebSocket, me: Who, now: number) {
    if (!me.lv || !me.dps || now - (me.lvT ?? 0) > (isDivine(mapOfRoom(me.room)) ? 15000 : 60000)) {   // (🌑 divine maps: every 15 s — the god form changes the divine power)   // the level (and real damage) from the player's character on the server (not what the game says), once a minute
      try { const r = (await (await this.env.PLAYER.get(this.env.PLAYER.idFromName(me.id)).fetch(new Request('https://p/lv?id=' + me.id))).json()) as { lv: number; dps?: number; dp?: number }; me.lv = r.lv; me.dps = Number(r.dps) || 0; me.dp = Number(r.dp) || 0; } catch { me.lv = me.lv ?? 1; }
      me.lvT = now; (ws as WSX).serializeAttachment(me);
    }
    return Math.max(1, Math.min(999, me.lv ?? 1));
  }
  /** 👑 the supporter tier others see on this hero's name plate — from the server's character, never from the game */
  // (dps too: this resets the level clock — 23 Nov, without it the room never knew a hero's real damage, so the roaming
  //  boss never toughened and no hit was held back)
  private async supOf(ws: WebSocket, me: Who, now: number) {
    if (me.supT === undefined || now - me.supT > 120000) {
      try { const r = (await (await this.env.PLAYER.get(this.env.PLAYER.idFromName(me.id)).fetch(new Request('https://p/lv?id=' + me.id))).json()) as { lv: number; dps?: number; dp?: number; sup?: number; pl?: number; own?: Looks | null; cls?: string }; me.dp = Number(r.dp) || 0; me.sup = Math.max(0, Math.min(7, Number(r.sup) || 0)); me.pl = Number(r.pl) >= 5 && Number(r.pl) <= PLATE_MAX ? Number(r.pl) : 0; me.own = r.own ?? null; me.cls = String(r.cls ?? ''); me.lv = r.lv; me.dps = Number(r.dps) || 0; me.lvT = now; } catch { me.sup = me.sup ?? 0; }
      me.supT = now; (ws as WSX).serializeAttachment(me);
    }
    return me.sup ?? 0;
  }
  private players(): SimPlayer[] {
    return this.all().filter(x => x.a.p).map(x => { const p = x.a.p as { x: number; y: number; hp: number; lv: number }; return { id: x.a.id, x: p.x, y: p.y, hp: p.hp, lv: Math.min(p.lv, x.a.lv ?? p.lv) }; });
  }
  /** the walls most of the players here agree on (a game that sends other walls changes nothing while others disagree) */
  private choose(room: string) {
    const here = new Set(this.all().map(x => x.a.id)); let best = '', n = -1;
    for (const [h, v] of this.grids) { for (const id of [...v.ids]) if (!here.has(id)) v.ids.delete(id); if (!v.ids.size) { if (h !== this.used) this.grids.delete(h); continue; } if (v.ids.size > n || (v.ids.size === n && h === this.used)) { best = h; n = v.ids.size; } }
    if (!best || best === this.used) return;
    this.used = best; const g = this.grids.get(best)!.g;
    if (this.sim) this.sim.grid = g; else {
      this.sim = new MapSim(room, g); this.sim.regular = (!SOLO_MONSTERS || isHeaven(this.sim.n) || isDivine(this.sim.n)) && !isRaid(this.sim.n);   // (🌑 divine maps too)   // (🪽 Fallen Heaven: the room runs every monster — everyone fights the same ones)
      if (isRaid(this.sim.n)) this.refreshPlan();
      if (isWbMap(this.sim.n)) this.state.waitUntil?.(this.wbLoad().then(() => this.wbSync(Date.now())).catch(() => undefined));   // (🌋)
      if (this.wbKeep > Date.now() - WB.life) this.sim.wbAt = this.wbKeep;   // (the room slept: the boss keeps its time)
      if (this.bossKeep) this.sim.bossRestore(this.bossKeep, Date.now());   // (💾 an update restarted the room: the boss comes back with the HP it had)
      this.start();
    }
  }
  private start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.beat(), 200);
  }
  /** tell the whole game (world chat + the boss list on the map-select screen) that a roaming boss came / left / fell */
  private announce(k: 'spawn' | 'leave' | 'dead', name: string, by = '') {
    const n = this.sim?.n ?? 0; if (!n) return;
    this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/wbnote', { method: 'POST', body: JSON.stringify({ n, k, name, by }) })).catch(() => undefined));
  }
  /** the next roaming boss time, kept in storage so a room that slept still brings the boss on time */
  wbKeep = 0;
  /** 💾 the roaming boss being fought, kept in storage (undefined = not read yet) — written at most every 3 s */
  bossKeep: BossSnap | null | undefined = undefined; bossKeepT = 0; bossKeepJ = '';
  /** monster rewards waiting to be sent, per player: sent PAY_SOON_MS after a kill — the kills of an area skill that fall
   *  together still go in one call (the request quota), and the EXP / gold show at once (it was every 3 s) */
  payQ = new Map<string, unknown[]>(); payT = 0; paySoon: ReturnType<typeof setTimeout> | null = null;
  /** 📱 the game this player hits from in this room ('' = not here any more / an old game) */
  private gOf(pid: string) { const w = this.state.getWebSockets(pid)[0]; return w ? ((w as WSX).deserializeAttachment() as Who | null)?.g ?? '' : ''; }
  private payNow(pid: string, p: unknown) { return this.env.PLAYER.get(this.env.PLAYER.idFromName(pid)).fetch(new Request('https://p/pay?id=' + pid + '&g=' + this.gOf(pid), { method: 'POST', body: JSON.stringify(p) })); }
  /** the pay for one kill, for one player: out within PAY_SOON_MS (a player, 2 Dec: on the Fallen Heaven the EXP / gold came up to
   *  3 s after the monster fell), at once when 10 are waiting */
  queuePay(pid: string, p: unknown) {
    const q = this.payQ.get(pid) ?? []; q.push(p); this.payQ.set(pid, q);
    if (q.length >= 10) { this.flushPay(); return; }
    if (!this.paySoon) this.paySoon = setTimeout(() => { this.paySoon = null; this.flushPay(); }, PAY_SOON_MS);
  }
  private flushPay() {
    if (this.paySoon) { clearTimeout(this.paySoon); this.paySoon = null; }
    this.payT = Date.now(); if (!this.payQ.size) return;
    const all = [...this.payQ]; this.payQ.clear();
    const go = Promise.allSettled(all.map(([pid, list]) => this.env.PLAYER.get(this.env.PLAYER.idFromName(pid)).fetch(new Request('https://p/payb?id=' + pid + '&g=' + this.gOf(pid), { method: 'POST', body: JSON.stringify({ list }) }))));
    this.state.waitUntil?.(go);
  }
  private beat() {
    const socks = this.state.getWebSockets(); if (!socks.length || !this.sim) { this.flushPay(); if (this.timer) clearInterval(this.timer); this.timer = null; return; }
    const now = Date.now(), ev = this.sim.run(now, this.players());
    if (now - this.payT >= 3000) this.flushPay();
    if (isRaid(this.sim.n)) this.raidBeat(now);
    if (isWbMap(this.sim.n)) this.wbBeat(now);
    if (isTeamDng(this.sim.n)) this.teamBeat(now);
    if (this.sim.wbAt !== this.wbKeep) { this.wbKeep = this.sim.wbAt; this.store.put('wbAt', this.wbKeep).catch(() => undefined); }
    if (now - this.bossKeepT > 3000) { this.bossKeepT = now; const b = this.sim.bossSnap(), j = b ? JSON.stringify(b) : '';
      if (j !== this.bossKeepJ) { this.bossKeepJ = j; this.bossKeep = b; this.store.put('wbBoss', b ?? null).catch(() => undefined); } }
    const ms = JSON.stringify({ t: 'ms', a: this.sim.rows(now) });
    for (const w of socks) { try { w.send(ms); } catch { /* closing */ } }
    for (const f of ev.fx) { const t = JSON.stringify({ t: 'mfx', ...f }); for (const w of socks) { try { w.send(t); } catch { /* closing */ } } }
    for (const a of ev.atk) { const t = JSON.stringify({ t: 'matk', sid: a.sid, k: a.k }); for (const w of this.state.getWebSockets(a.to)) { try { w.send(t); } catch { /* closing */ } } }
    for (const b of ev.wb) { const t = JSON.stringify({ t: 'wb', ...b }); for (const w of socks) { try { w.send(t); } catch { /* closing */ } } if (b.k === 'spawn' || b.k === 'leave') this.announce(b.k, b.name); }   // a roaming boss came / left
    // nothing to move (the common monsters are on the players' devices): stop ticking, wake a minute before the next boss
    let q = this.sim.quietUntil(now);
    const b = this.sim.boss();   // a roaming boss nobody is near: it stands still; wake when someone comes close (a position / a hit) or when it is due to leave
    if (!q && SOLO_MONSTERS && b && !b.wbg && !this.sim.bossNear(now, this.players())) q = Math.min(b.join + WB.idle + 500, now + 60000);
    if (q) { this.flushPay(); if (this.timer) clearInterval(this.timer); this.timer = null; if (q !== Infinity) this.store.setAlarm(Math.max(now + 1000, q)).catch(() => undefined); }
  }
  // ---------------------------------------------------------------- 🌋 the world boss's room (map m600 — src/systems/worldBoss.ts)
  /** the event, the damage of every hero (id → [name, damage]), the sum, and how it ended — kept in storage (days long) */
  wb: { ev: WbEv | null; sum: number; d: Record<string, WbRow>; done: WbDone | null; dirty: boolean; savedT: number; evT: number; /** the latest hitter with WB_MIN damage (the last hit counts only for a real fighter) */ lastOk?: [string, string] } | null = null;
  private wbLoading: Promise<NonNullable<Room['wb']>> | null = null;
  private wbLoad() {
    if (this.wb) return Promise.resolve(this.wb);
    return this.wbLoading ??= (async () => {
      const ev = await wbossEvent(this.env), s = await this.store.get('wb').catch(() => null) as { id: string; sum: number; d: Record<string, WbRow>; done: WbDone | null } | null;
      const same = !!ev && s?.id === ev.id;
      this.wb = { ev, sum: same ? s!.sum : 0, d: same ? s!.d : {}, done: same ? s!.done : null, dirty: false, savedT: Date.now(), evT: Date.now() };
      await this.store.put('wbroom', 1).catch(() => undefined);
      if (ev && !this.wb.done && ev.to > Date.now()) await this.store.setAlarm(ev.to + 1500).catch(() => undefined);
      if (this.wb.done && !this.wb.done.paid) this.wbPayAll();   // (it ended while the payouts were cut off: again — each reward pays once)
      return this.wb;
    })();
  }
  private wbSave() { const w = this.wb; if (!w?.ev || !w.dirty) return; w.dirty = false; w.savedT = Date.now(); this.store.put('wb', { id: w.ev.id, sum: w.sum, d: w.d, done: w.done }).catch(() => undefined); }
  /** the room's boss follows the event: open or not, HP left */
  private wbSync(now: number) {
    const w = this.wb, sim = this.sim; if (!w || !sim) return;
    const max = w.ev?.hp ?? 0; sim.wbMax = max; sim.wbHp = Math.max(0, max - w.sum); sim.wbOn = wbOpen(w.ev, now) && !w.done && sim.wbHp > 0;
    const b = sim.boss(); if (b?.wbg) { b.max = max; b.hp = sim.wbHp; }
  }
  private wbBeat(now: number) {
    const w = this.wb; if (!w) { this.wbLoad().catch(() => undefined); return; }
    if (now - w.evT > 60000) { w.evT = now; this.state.waitUntil?.(wbossEvent(this.env).then(ev => {   // (the back office may move / stop / re-size it)
      if (ev?.id !== w.ev?.id) { this.wb = null; this.wbLoading = null; return; }   // (a new event: start over from storage)
      w.ev = ev; if (ev && !w.done && ev.to > Date.now()) this.store.setAlarm(ev.to + 1500).catch(() => undefined);
    }).catch(() => undefined)); }
    if (w.ev && !w.done && now >= w.ev.to) { this.state.waitUntil?.(this.wbEnd(now, false)); return; }
    this.wbSync(now);
    if (w.dirty && now - w.savedT > 3000) this.wbSave();
  }
  private async wbHit(me: Who, n: number, sid: number, now: number, lv: number) {
    const w = await this.wbLoad(); if (!w.ev || w.done || !wbOpen(w.ev, now) || !this.sim) return;
    const cur: WbRow = w.d[me.id] ?? [me.name, 0, lv], prev = cur[1]; cur[0] = me.name || cur[0]; cur[1] = prev + n; cur[2] = lv; w.d[me.id] = cur; w.sum += n; w.dirty = true;
    this.sim.hit(sid, me.id, now, this.players()); if (!this.timer) this.start();
    if (cur[1] >= WB_MIN) w.lastOk = [me.id, me.name];
    const goals = isDaily(w.ev.id) ? [] : milesCrossed(prev, cur[1]).map(arg => ({ kind: 'mile', arg }));   // (🌅 the daily boss: no damage goals)
    if (goals.length) this.wbPay(me.id, goals);
    this.wbSync(now);
    if (w.sum >= w.ev.hp) { const ok = cur[1] >= WB_MIN ? [me.id, me.name] : w.lastOk; await this.wbEnd(now, true, ok?.[0], ok?.[1]); }   // (director: one stray hit never takes the last-hit reward — the latest real fighter gets it)
  }
  private wbPay(pid: string, list: { kind: string; arg: number }[]) {
    const ev = this.wb?.ev?.id; if (!ev) return Promise.resolve();
    const go = this.env.PLAYER.get(this.env.PLAYER.idFromName(pid)).fetch(new Request('https://p/wbpay?id=' + pid, { method: 'POST', body: JSON.stringify({ ev, list }) })).then(() => undefined).catch(() => undefined);
    this.state.waitUntil?.(go); return go;
  }
  /** the boss fell (or the time ran out): the board is final, the rewards go out by mail, the whole game hears it */
  private async wbEnd(now: number, killed: boolean, last?: string, lastName?: string) {
    const w = await this.wbLoad(); if (w.done || !w.ev) return;
    w.done = { at: now, killed, last, lastName }; w.dirty = true; this.wbSave(); this.wbSync(now);
    const top = Object.values(w.d).sort((a, b) => b[1] - a[1]).slice(0, 3).map(v => v[0]);   // (the whole server's top 3)
    const msg = JSON.stringify({ t: 'wbend', killed: killed ? 1 : 0, last: lastName ?? '', top });
    for (const s of this.state.getWebSockets()) { try { s.send(msg); } catch { /* closing */ } }
    const dn = isDaily(w.ev.id) ? 'บอสโลกประจำวัน' : 'บอสโลก', text = killed ? `👑🌋 ${dn}: ราชันย์มงกุฎไว้ทุกข์ล้มแล้ว! ${lastName ?? ''} ตีปิดฉาก • อันดับ 1-3: ${top.join(', ')} — รางวัลส่งเข้าจดหมายแล้ว` : `🌋 ${dn}จบแล้ว • อันดับ 1-3: ${top.join(', ')} — รางวัลส่งเข้าจดหมายแล้ว`;
    this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/say', { method: 'POST', body: JSON.stringify({ text }) })).catch(() => undefined));
    if (killed && lastName) this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/wbkill', { method: 'POST', body: JSON.stringify({ name: lastName }) })).catch(() => undefined));   // (a big banner on every screen)
    this.wbPayAll();
  }
  /** every reward of the ended event (each one pays once: the letter id is the guard) */
  private wbPayAll() {
    const w = this.wb; if (!w?.done || !w.ev) return;
    const ranked = Object.entries(w.d).filter(([, v]) => v[1] >= WB_MIN).sort((a, b) => b[1][1] - a[1][1]), pays = new Map<string, { kind: string; arg: number }[]>(), seen = [0, 0, 0];
    ranked.forEach(([pid, v], oi) => {   // (🏆 rewards by the rank inside the hero's level band + 👑 the grand prizes by the rank on the whole server — director 10 Dec)
      const band = wbBand(v[2] ?? 1), rank = ++seen[band], l: { kind: string; arg: number }[] = [], dl = isDaily(w.ev!.id);
      if (rankReward(rank, dl)) l.push({ kind: 'rank', arg: band * 1000 + rank });
      if (!dl && topReward(oi + 1)) l.push({ kind: 'top', arg: oi + 1 }); if (w.done!.killed) l.push({ kind: 'kill', arg: 0 }); if (l.length) pays.set(pid, l);
    });
    if (w.done.killed && w.done.last) { const l = pays.get(w.done.last) ?? []; l.push({ kind: 'last', arg: 0 }); pays.set(w.done.last, l); }
    const all = [...pays];
    this.state.waitUntil?.((async () => {
      for (let i = 0; i < all.length; i += 20) await Promise.allSettled(all.slice(i, i + 20).map(([pid, l]) => this.wbPay(pid, l)));
      if (this.wb?.done) { this.wb.done.paid = true; this.wb.dirty = true; this.wbSave(); }
    })());
  }
  private async wbAlarm() {
    const w = await this.wbLoad(), now = Date.now();
    if (w.ev && !w.done && now >= w.ev.to) await this.wbEnd(now, false);
    else if (w.ev && !w.done) await this.store.setAlarm(w.ev.to + 1500).catch(() => undefined);
    else if (w.done && !w.done.paid) this.wbPayAll();
  }
  /** the board: HP, the top 100 with their damage, my place */
  private async wbView(id: string) {
    const w = await this.wbLoad(), now = Date.now();
    if (w.ev && !w.done && now >= w.ev.to) await this.wbEnd(now, false);
    const ranked = Object.entries(w.d).sort((a, b) => b[1][1] - a[1][1]), mi = ranked.findIndex(([pid]) => pid === id);
    const bands = WB_BANDS.map((_, bi) => ranked.filter(([, v]) => wbBand(v[2] ?? 1) === bi));
    const mine = mi >= 0 ? wbBand(ranked[mi][1][2] ?? 1) : -1, row = (v: WbRow) => [v[0], Math.round(v[1]), v[2] ?? 0];
    return { ev: w.ev, max: w.ev?.hp ?? 0, sum: w.sum, done: w.done ? { at: w.done.at, killed: w.done.killed, last: w.done.lastName ?? '' } : null, n: this.state.getWebSockets().length, hitters: ranked.length,
      top: ranked.slice(0, 100).map(([, v]) => row(v)), bands: bands.map(b => b.slice(0, 100).map(([, v]) => row(v))),
      me: mi >= 0 ? { rank: bands[mine].findIndex(([pid]) => pid === id) + 1, band: mine, orank: mi + 1, d: Math.round(ranked[mi][1][1]) } : null, now };
  }
  // ---------------------------------------------------------------- ⚔ the village raid's room (map m300)
  plan: RaidPlan | null = null; planT = 0; rsT = 0;
  /** the planned raid from the database (every 15 s at most); a raid due later wakes the room at its time */
  private refreshPlan() {
    this.planT = Date.now();
    this.state.waitUntil?.(townInfo(this.env).then(t => {
      this.plan = t.plan; const now = Date.now();
      if (this.plan && this.plan.at > now) this.store.setAlarm(this.plan.at).catch(() => undefined);
      else if (this.plan && now < this.plan.at + RAID_SECS * 1000 && this.sim && !this.timer) this.start();
    }).catch(() => undefined));
  }
  /** ⚔ the team dungeon: the run's state for every game here (wave, boss, clock); at the end, each fighter's pay (Player /tdpay) */
  private tdsT = 0; private tdRoomName = '';
  private teamBeat(now: number) {
    const sim = this.sim!, t = sim.team, socks = this.state.getWebSockets(), send = (o: unknown) => { const j = JSON.stringify(o); for (const w of socks) { try { w.send(j); } catch { /* closing */ } } };
    if (!t) { if (now - this.tdsT >= 1000) { this.tdsT = now; send({ t: 'tds', wait: 1, n: this.players().length }); } return; }
    if (now - this.tdsT >= 500 || (t.done && !t.told)) {
      this.tdsT = now; const left = [...sim.mons.values()].filter(m => m.alive).length;
      send({ t: 'tds', at: t.at, end: t.end, w: t.wave, W: TD_WAVES.length, boss: t.boss ? 1 : 0, left, k: t.k, n: this.players().length, done: t.done ? 1 : 0, won: t.won ? 1 : 0, bf: Math.max(0, (t.bf ?? 0) - now) });
    }
    if (!t.done || t.told) return;
    t.told = true;
    if (!t.won) return;
    const n = sim.n, party = tdPartyOfRoom(this.tdRoomName || (this.all().find(x => (x.a.room ?? '').startsWith('m56'))?.a.room ?? '')), secs = Math.round((t.endT - t.at) / 1000);
    const pay = [...t.hit];   // (every hero who fought in the run — one whose connection dropped as the boss fell too; the hero's own run and party are checked there)
    this.state.waitUntil?.(Promise.allSettled(pay.map(pid => this.env.PLAYER.get(this.env.PLAYER.idFromName(pid)).fetch(new Request('https://p/tdpay?id=' + pid, { method: 'POST', body: JSON.stringify({ n, k: t.k, secs, lv: t.lv, party }) })))).then(() => undefined));
  }
  private raidBeat(now: number) {
    const sim = this.sim!; if (now - this.planT > 15000) this.refreshPlan();
    const p = this.plan;
    if (p && now >= p.at && now < p.at + RAID_SECS * 1000 && (!sim.raid || sim.raid.at !== p.at)) sim.startRaid(p.at, this.players());
    const r = sim.raid; if (!r) return;
    if (r.done && r.told) return;
    if (now - this.rsT >= 400 || r.done) {   // the buildings' HP and the clock, for every game here
      this.rsT = now; const left = [...sim.mons.values()].filter(m => m.alive).length;
      const t = JSON.stringify({ t: 'rs', at: r.at, end: r.end, b: r.blds.map(b => [b.bid, b.hp, b.max]), n: left, tot: r.total, sp: r.spawned, w: r.wave, done: r.done ? 1 : 0 });
      for (const w of this.state.getWebSockets()) { try { w.send(t); } catch { /* closing */ } }
    }
    if (r.done && !r.told) { r.told = true; this.raidEnd(r); }
  }
  /** the raid is over: tell everyone, break the fallen buildings (server-wide), the defenders' chests, the world chat */
  private raidEnd(r: RaidRun) {
    const names = new Map(this.all().map(x => [x.a.id, x.a.name] as const)), now = Date.now();
    const rank = Object.entries(r.kills).sort((a, b) => b[1] - a[1]), mvp = rank.filter(([, k]) => k >= RAID_MIN_KILLS).slice(0, 3).map(([id]) => id);
    const broken = r.blds.filter(b => b.hp <= 0).map(b => b.bid);
    const t = JSON.stringify({ t: 'rend', won: r.won ? 1 : 0, broken, mvp: mvp.map(id => names.get(id) ?? '?'), kills: r.kills, min: RAID_MIN_KILLS });
    for (const w of this.state.getWebSockets()) { try { w.send(t); } catch { /* closing */ } }
    const DB = this.env.DB, cw = this.env.ROOM.get(this.env.ROOM.idFromName('chat-world'));
    this.state.waitUntil?.((async () => {
      let online = 5; try { online = Number(((await (await cw.fetch(new Request('https://r/count'))).json()) as { n: number }).n) || 5; } catch { /* a guess */ }
      for (const bid of broken) await DB.prepare('INSERT INTO town (bid, broken, at, donated, need) VALUES (?, 1, ?, 0, ?) ON CONFLICT(bid) DO UPDATE SET broken = 1, at = excluded.at, donated = 0, need = excluded.need, donors = NULL').bind(bid, now, repairNeed(online)).run().catch(() => undefined);
      await townInfo(this.env, true).catch(() => undefined);
      await Promise.allSettled(rank.filter(([, k]) => k >= RAID_MIN_KILLS).map(([pid]) => this.env.PLAYER.get(this.env.PLAYER.idFromName(pid)).fetch(new Request('https://p/raidpay?id=' + pid, { method: 'POST', body: JSON.stringify({ mvp: mvp.includes(pid), won: r.won }) }))));
      const top = mvp.map(id => names.get(id) ?? '?').join(', ');
      const text = (r.won ? '🛡 หมู่บ้านกลางต้านมอนบุกได้สำเร็จ!' : '⚔ มอนบุกหมู่บ้านกลางจบแล้ว') + (broken.length ? ` อาคารพัง: ${broken.map(b => TOWN_NAME[b]).join(' ')} — ช่วยกันบริจาคซ่อมได้ที่ 🏘` : ' ไม่มีอาคารพัง!') + (top ? ` • MVP: ${top}` : '');
      await cw.fetch(new Request('https://r/say', { method: 'POST', body: JSON.stringify({ text }) })).catch(() => undefined);
    })());
  }
  /** the boss's time is near: tick again (after a sleep the room has forgotten the map: the games send it again) */
  async alarm() {
    if (await this.store.get('wbroom').catch(() => null)) await this.wbAlarm();   // (🌋 the world boss's room: the event's end)
    if (!this.state.getWebSockets().length) return;
    if (!this.wbKeep) this.wbKeep = Number(await this.store.get('wbAt').catch(() => 0)) || 0;
    if (this.bossKeep === undefined) this.bossKeep = (await this.store.get('wbBoss').catch(() => null)) as BossSnap | null ?? null;
    if (this.sim) { if (this.sim.wbAt !== this.wbKeep && this.wbKeep) this.sim.wbAt = this.wbKeep; this.start(); return; }
    const ask = JSON.stringify({ t: 'grid?' }); for (const w of this.state.getWebSockets()) { try { w.send(ask); } catch { /* closing */ } }
  }
  /** (chat-world) roaming bosses alive now, by map — for the map-select screen */
  bosses = new Map<number, { name: string; until: number }>();
  bossList() { const now = Date.now(); return [...this.bosses].filter(([, v]) => v.until > now).map(([n, v]) => ({ n, name: v.name, left: v.until - now })); }
  /** (chat-world) who is playing now: account → last sign of life (15 min without one = gone) */
  online = new Map<string, number>(); onlineT = 0;
  /** (chat-world) player-minutes played today (UTC day — Cloudflare's day), kept in storage across restarts */
  use = { day: '', mins: 0 }; useT = 0; useLoaded = false;
  /** 📢 the admin's megaphone (back office): one announcement, shown in every game (handed out with the online count) */
  ann: { id: number; text: string; until: number } | null = null;
  private get store() { return (this.state as unknown as { storage: { get(k: string): Promise<unknown>; put(k: string, v: unknown): Promise<void>; setAlarm(t: number): Promise<void> } }).storage; }
  private async useLoad(now: number) {
    if (!this.useLoaded) {
      this.useLoaded = true; const v = await this.store.get('use').catch(() => null) as { day: string; mins: number } | null; if (v) this.use = v;
      this.ann = await this.store.get('ann').catch(() => null) as typeof this.ann;
      // who is online survives this object going to sleep / a deploy (it lived in memory only: the 🟢 count and the back office
      // showed only those who had said hello since — "online 1" while others walked around)
      const o = await this.store.get('online').catch(() => null) as Record<string, number> | null;
      if (o) for (const [k, t] of Object.entries(o)) if (now - t < 5 * 60000 && !this.online.has(k)) this.online.set(k, t);
    }
    const day = new Date(now).toISOString().slice(0, 10); if (this.use.day !== day) this.use = { day, mins: 0 };
  }
  /** write who is online: at once when someone came / left, else at most once a minute (the storage quota) */
  statT = 0;
  private saveOnline(now: number, changed: boolean) {
    if (!changed && now - this.onlineT < 60000) return; this.onlineT = now;
    this.store.put('online', Object.fromEntries(this.online)).catch(() => undefined);
  }
  private credit(ms: number, now: number) {
    this.use.mins += ms / 60000;
    if (now - this.useT > 60000) { this.useT = now; this.store.put('use', this.use).catch(() => undefined); }   // (written once a minute at most)
  }
  // ---------------------------------------------------------------- 👥 parties (src/systems/party.ts), in the chat-world room
  pbook: PartyBook | null = null; pchatT = new Map<string, number>();
  private async pLoad() { if (!this.pbook) this.pbook = bookFrom(await this.store.get('party').catch(() => null)); return this.pbook; }
  private pSave() { if (this.pbook) this.store.put('party', bookJson(this.pbook)).catch(() => undefined); }
  /** a note to a hero's game (through its Player object: the game's own socket) */
  private pNote(ids: string[], o: unknown) {
    const body = JSON.stringify(o);
    for (const id of ids) this.state.waitUntil?.(this.env.PLAYER.get(this.env.PLAYER.idFromName(id)).fetch(new Request('https://p/pnote?id=' + id, { method: 'POST', body })).catch(() => undefined));
  }
  /** every member's game gets the party as it is now */
  private pTell(p: { members: string[] } | null | undefined, extra: Record<string, unknown> = {}) { if (p && this.pbook) this.pNote(p.members, { t: 'party', p: pView(this.pbook, p as never), ...extra }); }
  private async partyOp(a: Record<string, unknown>) {
    const now = Date.now(), bk = await this.pLoad(), id = String(a.id ?? ''), op = String(a.op ?? '');
    if (!id) return { refused: 'id' };
    const me = bk.info.get(id) ?? { name: '', lv: 1, room: '', seen: now };
    me.name = String(a.name ?? me.name ?? '').slice(0, 16) || 'ผู้กล้า#' + id.slice(0, 4); me.lv = Math.max(1, Math.min(999, Number(a.lv) || me.lv)); me.seen = now; if (typeof a.cls === 'string' && /^[a-z]{1,12}$/.test(a.cls)) me.cls = a.cls; bk.info.set(id, me);
    let changed = false;
    for (const g of pSweep(bk, now)) { changed = true; this.pTell(g.broke ? null : g.party); if (g.broke) this.pNote(g.party.members, { t: 'party', p: null }); }
    const out = await (async () => {
      if (op === 'info') return { ok: true, p: pView(bk, partyOf(bk, id)) };
      if (op === 'where') {   // (the game says which room it is in — shown to friends only; the EXP bonus uses the map room's own count)
        const room = String(a.room ?? ''); if (!/^[a-z0-9-]{0,32}$/.test(room)) return { refused: 'room' };
        const p = partyOf(bk, id); if (me.room !== room) { me.room = room; if (p) this.pTell(p, { quiet: 1 }); } return { ok: true };
      }
      if (op === 'invite') {
        const to = String(a.to ?? '').slice(0, 40);
        await this.useLoad(now); for (const [k, t] of this.online) if (now - t > 5 * 60000) this.online.delete(k);
        if (!this.online.has(to)) return { refused: 'offline' };
        const r = pInvite(bk, id, to, now); if ('refused' in r) return r;
        changed = true; this.pNote([to], { t: 'pinv', from: id, name: me.name, lv: me.lv, until: now + 60000 });
        this.pTell(r.party); return { ok: true, p: pView(bk, r.party) };
      }
      if (op === 'answer') {
        const inv = bk.invites.get(id), r = pAnswer(bk, id, !!a.yes, now); if ('refused' in r) return r;
        changed = true;
        if (!a.yes) { if (inv) this.pNote([inv.from], { t: 'pno', name: me.name }); const p = inv ? bk.parties.get(inv.party) : null; if (inv && !p) this.pNote([inv.from], { t: 'party', p: null }); return { ok: true, p: null }; }
        this.pTell(r.party, { joined: me.name }); return { ok: true, p: pView(bk, r.party) };
      }
      if (op === 'leave' || op === 'kick') {
        const who = op === 'kick' ? String(a.to ?? '') : id, before = partyOf(bk, who)?.members ?? [];
        const r = pLeave(bk, who, id); if ('refused' in r) return r;
        changed = true;
        if (r.left) this.pTell(r.left, { gone: bk.info.get(who)?.name ?? '?', kicked: op === 'kick' });
        else this.pNote(before.filter(m => m !== who), { t: 'party', p: null, broke: 1 });
        if (who !== id) this.pNote([who], { t: 'party', p: null, kicked: 1 });
        return { ok: true, p: op === 'kick' ? pView(bk, r.left) : null };
      }
      // ⚔ the team-dungeon room (systems/party.ts lobby*): make / join by number / stage & form / start / invite (a 30 s card)
      if (op === 'lmake') { const r = lobbyMake(bk, id, Number(a.n) || 0, now); if ('refused' in r) return r; changed = true; this.pTell(r.party, { quiet: 1 }); return { ok: true, p: pView(bk, r.party) }; }
      if (op === 'ljoin') {
        const r = lobbyJoin(bk, id, String(a.code ?? '').replace(/\D/g, '').slice(0, 4)); if ('refused' in r) return r;
        changed = true; this.pTell(r.party, { joined: me.name }); return { ok: true, p: pView(bk, r.party) };
      }
      if (op === 'lset') {
        const r = lobbySet(bk, id, { ...(a.n !== undefined ? { n: Number(a.n) || 0 } : {}), ...(a.ready !== undefined ? { ready: !!a.ready } : {}), ...(typeof a.fk === 'string' ? { fk: a.fk } : {}) });
        if ('refused' in r) return r; changed = true; this.pTell(r.party, { quiet: 1 }); return { ok: true, p: pView(bk, r.party) };
      }
      if (op === 'lstart') {
        const r = lobbyStart(bk, id); if ('refused' in r) return r;
        changed = true; this.pNote(r.party.members, { t: 'lgo', n: r.n }); this.pTell(r.party, { quiet: 1 }); return { ok: true, p: pView(bk, r.party), n: r.n };
      }
      if (op === 'linvite') {
        const to = String(a.to ?? '').slice(0, 40), p0 = partyOf(bk, id); if (!p0?.lobby) return { refused: 'nolobby' };
        await this.useLoad(now); for (const [k, t] of this.online) if (now - t > 5 * 60000) this.online.delete(k);
        if (!this.online.has(to)) return { refused: 'offline' };
        const r = pInvite(bk, id, to, now); if ('refused' in r) return r;
        const iv = bk.invites.get(to); if (iv) iv.until = now + LOBBY_INVITE_MS;
        changed = true; this.pNote([to], { t: 'pinv', from: id, name: me.name, lv: me.lv, until: now + LOBBY_INVITE_MS, lobby: { code: p0.lobby.code, n: p0.lobby.n } });
        this.pTell(r.party, { quiet: 1 }); return { ok: true, p: pView(bk, r.party) };
      }
      if (op === 'say') {
        const p = partyOf(bk, id); if (!p) return { refused: 'none' };
        if (now - (this.pchatT.get(id) ?? 0) < 1500) return { refused: 'rate' }; this.pchatT.set(id, now); if (this.pchatT.size > 5000) this.pchatT.clear();
        const text = cleanChat(String(a.text ?? '')); if (!text) return { refused: 'text' };
        this.pNote(p.members, { t: 'pchat', id, name: me.name, text, at: now }); return { ok: true };
      }
      return { refused: 'op' };
    })();
    if (changed) this.pSave();
    return out;
  }
  // 👥 (a map room) party friends near each other: every 5 s the room counts, for each hero in a party, the friends within
  // PARTY_NEAR here (alive) and tells that hero's Player (the EXP bonus on its kills) — only when it changed, or again every
  // ~20 s while it lasts. Which heroes are in a party comes from the chat-world room (asked at most every 15 s).
  pT = 0; pg: { t: number; g: Record<string, string[]> } | null = null; pn = new Map<string, { n: number; ham?: boolean; t: number }>();
  /** ✚ the last party heal each hero sent (one per PHEAL_MIN_MS) */
  phealT = new Map<string, number>();
  private partyTick(room: string, now: number) {
    if (now - this.pT < 5000) return; this.pT = now;
    const ps = this.players(), cls = new Map(this.all().map(x => [x.a.id, x.a.cls ?? ''] as [string, string]));
    this.state.waitUntil?.((async () => {
      if (ps.length >= 2 && (!this.pg || now - this.pg.t > 15000)) {
        try { const j = await (await this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/pgroups', { method: 'POST', body: JSON.stringify({ room, ps: ps.map(p => ({ id: p.id, lv: p.lv })) }) }))).json() as { g: Record<string, string[]> }; this.pg = { t: now, g: j.g ?? {} }; }
        catch { this.pg = { t: now, g: {} }; }
      }
      const g = ps.length >= 2 ? this.pg?.g ?? {} : {};
      const ids = new Set([...ps.map(p => p.id), ...this.pn.keys()]);
      for (const id of ids) {
        const p = ps.find(q => q.id === id), mem = g[id] ?? [];
        const near = !p || p.hp <= 0 ? [] : ps.filter(q => q.id !== id && q.hp > 0 && mem.includes(q.id) && Math.hypot(q.x - p.x, q.y - p.y) <= PARTY_NEAR), n = near.length;
        const ham = n > 0 && [id, ...near.map(q => q.id)].some(k => cls.get(k) === 'cleric');   // (🔨 a hammer among us — the hammer itself too)
        const last = this.pn.get(id);
        if ((last?.n ?? 0) === n && (last?.ham ?? false) === ham && (n === 0 || now - (last?.t ?? 0) < 20000)) continue;
        if (n) this.pn.set(id, { n, ham, t: now }); else this.pn.delete(id);
        await this.env.PLAYER.get(this.env.PLAYER.idFromName(id)).fetch(new Request('https://p/pnear?id=' + id, { method: 'POST', body: JSON.stringify({ n, ham }) })).catch(() => undefined);
      }
    })());
  }
  async fetch(req: Request) {
    const u = new URL(req.url), id = u.searchParams.get('id') ?? '', name = (u.searchParams.get('name') || 'ผู้กล้า#' + id.slice(0, 4)).slice(0, 16);
    if (u.pathname === '/n') return new Response(JSON.stringify({ n: new Set(this.state.getWebSockets().map(w => ((w as WSX).deserializeAttachment() as Who | null)?.id).filter(Boolean)).size }));   // 🪽 (worker /hvch) heroes here now
    if (u.pathname === '/tdbuff') {   // 📜 (a Player, after checking the hero holds a bond scroll in this run) the whole team hits harder for a while
      const t = this.sim?.team, now = Date.now();
      if (!this.sim || !isTeamDng(this.sim.n) || !t) return new Response(JSON.stringify({ refused: 'wait' }));
      if (t.done) return new Response(JSON.stringify({ refused: 'run' }));
      if ((t.bf ?? 0) > now) return new Response(JSON.stringify({ refused: 'active' }));
      t.bf = now + TD_BUFF.ms; this.tdsT = 0;   // (told at the next beat)
      return new Response(JSON.stringify({ ok: true, ms: TD_BUFF.ms }));
    }
    if (u.pathname === '/wbview') return new Response(JSON.stringify(await this.wbView(id)));   // 🌋 the world boss board (worker /wboss)
    if (u.pathname === '/party') return new Response(JSON.stringify(await this.partyOp(await req.json() as Record<string, unknown>)));   // 👥 (a Player) invite / answer / leave / kick / say / info
    if (u.pathname === '/pgroups') {   // 👥 (a map room) which of these heroes are in a party, with whom — and where they are now
      const b = await req.json() as { room?: string; ps?: { id: string; lv: number }[] }, now = Date.now(), bk = await this.pLoad(), g: Record<string, string[]> = {};
      for (const q of (b.ps ?? []).slice(0, 300)) { const p = partyOf(bk, String(q.id)); if (!p) continue; g[q.id] = p.members; const i = bk.info.get(q.id); if (i) { i.room = String(b.room ?? '').slice(0, 32); i.lv = Math.max(1, Math.min(999, Number(q.lv) || i.lv)); i.seen = now; } }
      return new Response(JSON.stringify({ g }));
    }
    if (u.pathname === '/wbkill') {   // 🌋 (from the world boss's room) the boss fell: a big banner on every screen online
      const b = await req.json() as { name?: string }, m = JSON.stringify({ t: 'wbk', name: String(b.name ?? '').slice(0, 16) });
      for (const ws of this.state.getWebSockets()) { try { ws.send(m); } catch { /* closing */ } }
      return new Response('{}');
    }
    if (u.pathname === '/sboxnote') {   // (from a player) 🎁 someone opened a wing: world chat + a big banner with an aura for everyone online
      const b = await req.json() as { name: string; wing: string; tier: string }, now = Date.now(), tn = b.tier === 'X' ? 'Limited' : b.tier;
      const text = `🎁🪽 ${b.name} เปิดกล่องลับเทวาได้ "${b.wing}" [${tn}]!`, line = { id: '', name: '📢 ประกาศ', text, at: now };
      this.hist = [...this.hist, line].slice(-100);
      const c = JSON.stringify({ t: 'c', id: '', name: line.name, text }), w = JSON.stringify({ t: 'sbw', name: b.name, wing: b.wing, tier: b.tier });
      for (const ws of this.state.getWebSockets()) { try { ws.send(c); ws.send(w); } catch { /* closing */ } }
      return new Response('{}');
    }
    if (u.pathname === '/wbnote') {   // (from a map room) a roaming boss came / left / fell: everyone in world chat hears it
      const b = await req.json() as { n: number; k: string; name: string; by?: string }, now = Date.now();
      if (b.k === 'spawn') this.bosses.set(b.n, { name: b.name, until: now + 8 * 60000 }); else this.bosses.delete(b.n);
      const text = b.k === 'spawn' ? `👹 บอสเร่ร่อน "${b.name}" ปรากฏตัวที่ ${mapName(b.n)}! ไปรุมกันเร็ว` : b.k === 'dead' ? `👑 ${b.by} ปราบ "${b.name}" ที่ ${mapName(b.n)} สำเร็จ!` : `💨 "${b.name}" หายไปจาก ${mapName(b.n)} แล้ว`;
      const line = { id: '', name: '📢 ประกาศ', text, at: now };
      this.hist = [...this.hist, line].slice(-100);
      const msg = JSON.stringify({ t: 'c', id: '', name: line.name, text }), rb = JSON.stringify({ t: 'rb', k: b.k, n: b.n, name: b.name, left: 8 * 60000 });   // (👹 the games' boss button blinks / counts — ui/bossListDom.ts)
      for (const w of this.state.getWebSockets()) { try { w.send(msg); w.send(rb); } catch { /* closing */ } }
      return new Response('{}');
    }
    if (u.pathname === '/say') {   // (the raid room) a line for everyone in world chat
      const b = await req.json() as { text: string }, now = Date.now(), text = String(b.text ?? '').slice(0, 240);
      this.hist = [...this.hist, { id: '', name: '📢 ประกาศ', text, at: now }].slice(-100);
      const msg = JSON.stringify({ t: 'c', id: '', name: '📢 ประกาศ', text }); for (const w of this.state.getWebSockets()) { try { w.send(msg); } catch { /* closing */ } }
      return new Response('{}');
    }
    if (u.pathname === '/gate') {   // (the worker) may this player come online now — the money cap
      const b = await req.json() as { id: string; max: number; hours: number }, now = Date.now(); await this.useLoad(now);
      for (const [k, t] of this.online) if (now - t > 5 * 60000) this.online.delete(k);
      if (this.online.has(String(b.id))) return new Response(JSON.stringify({ ok: true }));   // already playing (a reconnect / another map)
      if (b.max && this.online.size >= b.max) return new Response(JSON.stringify({ ok: false, why: 'full', n: this.online.size, max: b.max }));
      if (b.hours && this.use.mins / 60 >= b.hours) return new Response(JSON.stringify({ ok: false, why: 'day' }));
      return new Response(JSON.stringify({ ok: true }));
    }
    if (u.pathname === '/hello' || u.pathname === '/bye') {   // (from a player's object) online / gone
      const b = await req.json() as { id: string }, now = Date.now(); await this.useLoad(now);
      const prev = this.online.get(String(b.id)); if (prev && now - prev < 15 * 60000) this.credit(now - prev, now);   // player-minutes today (the cap)
      const had = this.online.has(String(b.id));
      if (u.pathname === '/hello') this.online.set(String(b.id), now); else this.online.delete(String(b.id));
      if (this.online.size > 20000) this.online.clear();
      let gone = false; for (const [k, t] of this.online) if (now - t > 5 * 60000) { this.online.delete(k); gone = true; }   // (a game says hello every 2 minutes: 5 without one = gone)
      this.saveOnline(now, gone || had !== this.online.has(String(b.id)));
      if (now - this.statT > 300000) { this.statT = now; this.env.DB.prepare('INSERT INTO stats_hourly (hour, online) VALUES (?1, ?2) ON CONFLICT(hour) DO UPDATE SET online = MAX(online, ?2)').bind(Math.floor(now / 3600000), this.online.size).run().catch(() => null); }   // (📈 the hour's most online, at most every 5 minutes)
      let party: unknown;   // 👥 still here (a member who closes the game leaves the party after PARTY_IDLE_MS); the party for the game's screen
      if (u.pathname === '/hello') { const bk = await this.pLoad(), i = bk.info.get(String(b.id)); if (i) { i.seen = now; party = pView(bk, partyOf(bk, String(b.id))); } }
      return new Response(JSON.stringify({ n: this.online.size, shown: this.online.size + await botsNow(this.env, now), ...(this.ann && this.ann.until > now ? { ann: this.ann } : {}), ...(party ? { party } : {}) }));
    }
    if (u.pathname === '/ann') {   // (the back office) set / clear the announcement, or read it
      const now = Date.now(); await this.useLoad(now);
      if (req.method === 'POST') { const b = await req.json() as { text?: string; mins?: number }, text = String(b.text ?? '').trim().slice(0, 160), mins = Math.max(0, Math.min(1440, Number(b.mins) || 0));
        this.ann = text && mins ? { id: now, text, until: now + mins * 60000 } : null; await this.store.put('ann', this.ann); }
      return new Response(JSON.stringify({ ann: this.ann && this.ann.until > now ? this.ann : null }));
    }
    if (u.pathname === '/onlinelist') { const now = Date.now(); await this.useLoad(now); for (const [k, t] of this.online) if (now - t > 5 * 60000) this.online.delete(k); return new Response(JSON.stringify({ ids: [...this.online.keys()], h: Math.round(this.use.mins / 6) / 10 })); }   // (the back office)
    if (u.pathname === '/count') { const now = Date.now(); await this.useLoad(now); for (const [k, t] of this.online) if (now - t > 5 * 60000) this.online.delete(k); return new Response(JSON.stringify({ n: this.online.size, shown: this.online.size + await botsNow(this.env, now), h: Math.round(this.use.mins / 6) / 10 })); }
    if (u.pathname === '/bosslist') return new Response(JSON.stringify(this.bossList()));
    for (const old of this.state.getWebSockets(id)) { try { old.close(4000, 'again'); } catch { /* gone */ } }   // one connection per player
    const pair = new WebSocketPair(), client = pair[0], server = pair[1] as WSX;
    if (this.all().filter(x => x.a.id !== id).length >= roomCap(u.searchParams.get('room') ?? '')) {   // full: the game moves on to the next room of this map
      (server as unknown as { accept(): void }).accept(); server.close(4001, 'full');
      return new Response(null, { status: 101, webSocket: client } as ResponseInit);
    }
    this.state.acceptWebSocket(server, [id]);
    server.serializeAttachment({ id, g: u.searchParams.get('g') ?? '', room: u.searchParams.get('room') ?? '', name, n: 0, win: Date.now(), chatT: 0, join: Date.now(), bud: 0, budT: Date.now() - 4000 } as Who);   // (⚔ 3 Dec: a full 4 s store on arrival — a reconnect mid-fight used to drop its first hits)
    if ((u.searchParams.get('room') ?? '').startsWith('chat')) { server.send(JSON.stringify({ t: 'hi', you: id, name, hist: this.hist, ...(u.searchParams.get('room') === 'chat-world' ? { rb: this.bossList() } : {}) })); return new Response(null, { status: 101, webSocket: client } as ResponseInit); }
    this.heard.set(server, Date.now()); this.ghostT = 0; await this.ghosts(Date.now());   // (👻 a newcomer is never shown a frozen hero)
    const others = this.state.getWebSockets().filter(w => w !== server).map(w => (w as WSX).deserializeAttachment() as Who).filter(o => o && o.id !== id && o.p);
    // srv: the room runs this map's monsters (the game sends the map's walls and only shows them)
    const bn = botRoomOk(u.searchParams.get('room') ?? '') ? await botsPerRoom(this.env) : 0;   // (🤖 + the server's clock: every game shows them alike)
    server.send(JSON.stringify({ t: 'hi', bots: bn, bt: Date.now(), you: id, name, host: '', srv: 1, solo: SOLO_MONSTERS && !isRaid(mapOfRoom(u.searchParams.get('room') ?? '')) && !isHeaven(mapOfRoom(u.searchParams.get('room') ?? '')) && !isDivine(mapOfRoom(u.searchParams.get('room') ?? '')) && !isTeamDng(mapOfRoom(u.searchParams.get('room') ?? '')) ? 1 : 0, players: others.map(o => ({ id: o.id, name: o.name, ...o.p })) }));
    if (this.sim) { const ms = JSON.stringify({ t: 'ms', a: this.sim.rows(Date.now()) }); try { server.send(ms); } catch { /* closing */ } this.start(); }
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }
  // ---------------------------------------------------------------- ⚔ PvP battlefield (src/systems/pvp.ts)
  /** loot of fallen heroes lying on the battlefield */
  private pdrops = new Map<number, { x: number; y: number; gold?: number; item?: { id: string; qty: number; gear?: Record<string, unknown> }; until: number }>();
  private pdid = 1;
  /** 🗡 เงาอมตะ in PvP (the room decides): a killing blow leaves the hero at 1 HP, untouchable UND_INV_MS; ready again after
   *  the passive's own wait ×UND_PVP_K */
  private undying(tg: Who, bb: { und?: number }, cur: number, now: number) {
    if (cur > 0 || !((bb.und ?? 0) > 0) || now < (tg.undT ?? 0)) return { cur, u: false };
    tg.undT = now + undCdMs(bb.und ?? 1) * UND_PVP_K; tg.invT = now + UND_INV_MS; return { cur: 1, u: true };
  }
  private async pvStat(ws: WebSocket, me: Who, now: number) {
    if (!me.pv || now - me.pv.t > 60000) {
      try { const j = await (await this.env.PLAYER.get(this.env.PLAYER.idFromName(me.id)).fetch(new Request('https://p/pvpstat?id=' + me.id))).json() as Who['pv']; if (j && j.hp) me.pv = { ...j, t: now }; } catch { /* keep the old */ }
      (ws as WSX).serializeAttachment(me);
    }
    return me.pv;
  }
  // 📦 battlefield treasure chests (src/systems/pvpChest.ts): 3 a round (BR_CHESTS), hidden — everyone is told one is
  // somewhere, a hero sees it only close by; the team that opens it earns a prize roll for every member (paid at the end)
  private chest: { id: number; x: number; y: number; until: number; opener?: string; start?: number } | null = null;
  private chestN = 1;
  private pvpChestTick(ws: WebSocket, me: Who, now: number) {
    const b = this.br; if (!b || !b.roster || b.done) return;
    const R = brRoundById(b.id), into = now - R.fightAt;
    const c = this.chest;
    if (c && now > c.until && !c.opener) { this.send({ t: 'pcgone', id: c.id }); this.chest = null; }
    if (!this.chest && b.chests < BR_CHESTS.length && into >= BR_CHESTS[b.chests]) {
      b.chests++; this.brSave(true);
      const ps = this.players(); let at: { x: number; y: number } | null = this.sim ? this.sim.spot(ps) : null;
      if (!at && ps.length) { const q = ps[Math.floor(Math.random() * ps.length)], a = Math.random() * Math.PI * 2; at = { x: Math.max(60, q.x + Math.cos(a) * 400), y: Math.max(60, q.y + Math.sin(a) * 300) }; }
      if (at) this.chest = { id: this.chestN++ + b.id * 10, x: Math.round(at.x), y: Math.round(at.y), until: now + CHEST_LIFE };
    }
    const c2 = this.chest, mp = me.p as { x: number; y: number } | undefined; if (!c2 || !mp) return;
    if (me.pch !== c2.id) { me.pch = c2.id; (ws as WSX).serializeAttachment(me); try { ws.send(JSON.stringify({ t: 'pchint', id: c2.id })); } catch { /* closing */ } }
    if (me.pcs !== c2.id && Math.hypot(c2.x - mp.x, c2.y - mp.y) < CHEST_SIGHT) { me.pcs = c2.id; (ws as WSX).serializeAttachment(me); try { ws.send(JSON.stringify({ t: 'pchest', id: c2.id, x: c2.x, y: c2.y, until: c2.until })); } catch { /* closing */ } }
  }
  // ---------------------------------------------------------------- ⚔ team round, last team standing (src/systems/br.ts)
  // Kept in storage too (a room that sleeps / restarts mid-round keeps its teams, the alive list and the score).
  br: { id: number; teams: Record<string, string[]>; names: Record<string, string>; roster: string[] | null; alive: string[]; kills: Record<string, number>; dmg: Record<string, number>; chest: Record<string, number>; dc: Record<string, number>; chests: number; done: boolean; zT: number } | null = null;
  brLoaded = false; brSaveT = 0; brTimer: ReturnType<typeof setInterval> | null = null;
  private async brGet(room: string) {
    const id = Number(room.split('-')[1]) || 0;
    if (!this.brLoaded) { this.brLoaded = true; const v = await this.store.get('br').catch(() => null) as typeof this.br; if (v && v.id === id) this.br = v; }
    if (!this.br || this.br.id !== id) this.br = { id, teams: {}, names: {}, roster: null, alive: [], kills: {}, dmg: {}, chest: {}, dc: {}, chests: 0, done: false, zT: 0 };
    if (!this.brTimer) this.brTimer = setInterval(() => { if (!this.state.getWebSockets().length) { if (this.brTimer) clearInterval(this.brTimer); this.brTimer = null; return; } this.brTick(Date.now()); }, 1000);
    return this.br;
  }
  private brSave(force = false) { const now = Date.now(); if (!force && now - this.brSaveT < 2000) return; this.brSaveT = now; this.store.put('br', this.br).catch(() => undefined); }
  private teamOf(pid: string) { const b = this.br; if (!b) return null; for (const [tid, m] of Object.entries(b.teams)) if (m.includes(pid)) return tid; return null; }
  private brTeamsOut() { const b = this.br!; return Object.entries(b.teams).map(([tid, m]) => ({ tid, m: m.map(id => ({ id, name: b.names[id] ?? '?', alive: !b.roster || b.alive.includes(id) })) })); }
  private brSendTeams() { this.send({ t: 'bteams', teams: this.brTeamsOut() }); }
  /** lobby: make a team / join one (up to BR_TEAM_MAX) / leave it */
  private brTeamMsg(me: Who, m: Record<string, unknown>, now: number) {
    const b = this.br; if (!b || b.roster || now >= brRoundById(b.id).fightAt) return;
    b.names[me.id] = me.name;
    const leave = () => { const tid = this.teamOf(me.id); if (!tid) return; b.teams[tid] = b.teams[tid].filter(x => x !== me.id); if (!b.teams[tid].length) delete b.teams[tid]; };
    if (m.t === 'tcreate') { leave(); b.teams['t' + me.id.slice(0, 8)] = [me.id]; }
    else if (m.t === 'tjoin') { const tid = String(m.tid ?? ''), tm = b.teams[tid]; if (!tm || tm.length >= BR_TEAM_MAX || tm.includes(me.id)) return; leave(); tm.push(me.id); }
    else if (m.t === 'tleave') leave();
    this.brSave(true); this.brSendTeams();
  }
  /** once a second: lock the teams when the fight starts, the safe zone, heroes who dropped off, the end */
  private async brTick(now: number) {
    const b = this.br; if (!b || b.done) return;
    const R = brRoundById(b.id); if (now < R.fightAt) return;
    const here = this.all().filter(x => x.a.p);
    if (!b.roster) {   // the fight starts: whoever is here plays; a hero without a team plays alone
      const ids = [...new Set(here.map(x => x.a.id))];
      for (const x of here) b.names[x.a.id] = x.a.name;
      for (const tid of Object.keys(b.teams)) { b.teams[tid] = b.teams[tid].filter(id => ids.includes(id)); if (!b.teams[tid].length) delete b.teams[tid]; }
      for (const id of ids) if (!this.teamOf(id)) b.teams['s' + id.slice(0, 8)] = [id];
      b.roster = ids; b.alive = [...ids];
      if (Object.keys(b.teams).length < BR_MIN_TEAMS) {   // not enough teams: called off, the fee back
        b.done = true; this.brSave(true); this.send({ t: 'bend', cancelled: true });
        for (const id of ids) this.state.waitUntil?.(this.env.PLAYER.get(this.env.PLAYER.idFromName(id)).fetch(new Request('https://p/brrefund?id=' + id, { method: 'POST', body: JSON.stringify({ id: b.id }) })).catch(() => undefined));
        return;
      }
      this.brSave(true); this.send({ t: 'bstart', id: b.id, fightAt: R.fightAt, fightEnd: R.fightEnd, teams: this.brTeamsOut() });
    }
    // heroes who dropped off / left the map: out after BR_DC_MS
    const on = new Set(here.map(x => x.a.id));
    for (const id of [...b.alive]) { if (on.has(id)) { delete b.dc[id]; continue; } b.dc[id] ??= now; if (now - b.dc[id] > BR_DC_MS) this.brOut(id, null); }
    // the safe zone: outside it, HP goes every second (the room keeps the count, as for hits)
    if (this.sim && now - b.zT >= 1000) {
      b.zT = now; const z = brZone(now - R.fightAt, this.sim.W, this.sim.H, b.id);
      for (const x of here) {
        if (!b.alive.includes(x.a.id)) continue;
        const p = x.a.p as { x: number; y: number; hp: number }; if (Math.hypot(p.x - z.x, p.y - z.y) <= z.r) continue;
        const st = await this.pvStat(x.w, x.a, now); if (!st) continue;
        const back = x.a.php === undefined ? st.hp : Math.min(st.hp, x.a.php + (now - (x.a.phT ?? now)) / 1000 * st.hp * 0.04);
        const cur = Math.min(back, st.hp * Math.max(1, p.hp) / 100) - st.hp * BR_ZONE_DMG; x.a.phT = now; x.a.php = Math.max(0, cur); (x.w as WSX).serializeAttachment(x.a);
        this.send({ t: 'php', id: x.a.id, by: '', dmg: Math.round(st.hp * BR_ZONE_DMG), hp: Math.max(0, Math.round(100 * cur / st.hp)), zone: 1 });
        if (cur <= 0) this.brOut(x.a.id, null);
      }
    }
    const teamsAlive = Object.values(b.teams).filter(m => m.some(id => b.alive.includes(id))).length;
    if (teamsAlive <= 1 || now >= R.fightEnd) await this.brFinish();
    else this.brSave();
  }
  /** a hero is out of the round (fell to a hero / to the zone / dropped off) */
  private brOut(id: string, by: Who | null) {
    const b = this.br; if (!b || !b.alive.includes(id)) return;
    b.alive = b.alive.filter(x => x !== id); if (by) b.kills[by.id] = (b.kills[by.id] ?? 0) + 1;
    const w = this.all().find(x => x.a.id === id); if (w) { w.a.dead = Date.now(); w.a.php = undefined; (w.w as WSX).serializeAttachment(w.a); }
    if (this.chest?.opener === id) this.chest.opener = undefined;
    this.state.waitUntil?.(this.env.PLAYER.get(this.env.PLAYER.idFromName(id)).fetch(new Request('https://p/brout?id=' + id, { method: 'POST', body: JSON.stringify({ id: b.id }) })).catch(() => undefined));   // (out: no more farming here this round)
    this.send({ t: 'pkill', id, name: b.names[id] ?? '?', by: by?.id ?? '', kname: by?.name ?? '' });
    this.brSave(true);
  }
  /** the round is over: the winners, the MVP, the chest rolls of teams with someone alive */
  private async brFinish() {
    const b = this.br; if (!b || b.done) return; b.done = true; this.brSave(true);
    const res = brResult(b.teams, new Set(b.alive), b.kills, b.dmg), out: Record<string, unknown> = {};
    await Promise.allSettled((b.roster ?? []).map(async id => {
      const tid = this.teamOf(id), win = !!tid && tid === res.win, mvp = id === res.mvp;
      const rolls = tid && b.teams[tid].some(x => b.alive.includes(x)) ? Math.min(BR_CHESTS.length, b.chest[tid] ?? 0) : 0;
      if (!win && !mvp && !rolls) return;
      try { out[id] = await (await this.env.PLAYER.get(this.env.PLAYER.idFromName(id)).fetch(new Request('https://p/brreward?id=' + id, { method: 'POST', body: JSON.stringify({ win, mvp, rolls }) }))).json(); } catch { /* lost */ }
    }));
    for (const id of b.roster ?? []) if (b.alive.includes(id)) this.state.waitUntil?.(this.env.PLAYER.get(this.env.PLAYER.idFromName(id)).fetch(new Request('https://p/brout?id=' + id, { method: 'POST', body: JSON.stringify({ id: b.id }) })).catch(() => undefined));
    this.send({ t: 'bend', win: res.win, winners: res.win ? (b.teams[res.win] ?? []).map(id => b.names[id] ?? '?') : [], mvp: res.mvp ? b.names[res.mvp] ?? '?' : '', mvpKills: res.mvp ? b.kills[res.mvp] ?? 0 : 0, rows: res.rows.map(r => ({ ...r, names: (b.teams[r.tid] ?? []).map(id => b.names[id] ?? '?') })) });
  }
  private async pvpMsg(ws: WebSocket, me: Who, m: Record<string, unknown>, now: number) {
    const all = this.all(), meP = me.p as { x: number; y: number; hp: number } | undefined; if (!meP || (me.dead && now - me.dead < 4000)) return;
    const b = this.br, inRound = !!b && !!b.roster && !b.done && b.alive.includes(me.id);
    if (m.t === 'pcopen' || m.t === 'pcdone') {
      const c = this.chest; if (!inRound || !c || Number(m.id) !== c.id || Math.hypot(c.x - meP.x, c.y - meP.y) > CHEST_REACH + 12) return;
      if (m.t === 'pcopen') {
        if (c.opener && c.opener !== me.id && now - (c.start ?? 0) < CHEST_OPEN_MS + 3000) return;   // (somebody else is at it)
        c.opener = me.id; c.start = now; this.send({ t: 'pcopen', id: c.id, by: me.id, name: me.name }); return;
      }
      if (c.opener !== me.id || now - (c.start ?? now) < CHEST_OPEN_MS - 400) return;
      const tid = this.teamOf(me.id); if (!tid) return;
      this.chest = null; b!.chest[tid] = (b!.chest[tid] ?? 0) + 1; this.brSave(true);
      this.send({ t: 'pcgone', id: c.id, by: me.id, name: me.name, team: tid });
      return;
    }
    if (m.t === 'ppick') return;   // (team rounds: nothing is dropped on the ground)
    const tgtId = String(m.to ?? ''), tw = all.find(x => x.a.id === tgtId); if (!tw || tgtId === me.id) return;
    const tg = tw.a, tp = tg.p as { x: number; y: number; hp: number } | undefined; if (!tp || (tg.dead && now - tg.dead < 6000)) return;
    if (!inRound || !b!.alive.includes(tgtId) || this.teamOf(tgtId) === this.teamOf(me.id)) return;   // (⚔ only in the fight, both still in, never a teammate)
    if (now - (tg.join ?? 0) < PVP_SHIELD_MS || now - (me.join ?? 0) < PVP_SHIELD_MS) return;   // (just arrived: shielded — and the arriving hero cannot strike yet)
    const a = await this.pvStat(ws, me, now), bb = await this.pvStat(tw.w, tg, now); if (!a || !bb) return;
    const skill = m.k === 'sk', ranged = a.cls === 'archer' || a.cls === 'mage';
    if (now - (me.paT ?? 0) < Math.max(450, a.iv * 0.8) * (skill ? 0.5 : 1)) return;   // (as fast as the hero really swings)
    const dist = Math.hypot(tp.x - meP.x, tp.y - meP.y); if (dist > (ranged || skill ? 180 : 64)) return;
    me.paT = now;
    if (now < (tg.invT ?? 0)) return;   // (🗡 เงาอมตะ: untouchable a moment)
    if (Math.random() < pvpEvade(bb, skill)) { this.send({ t: 'php', id: tg.id, by: me.id, dmg: 0, hp: Math.max(0, Math.round(tp.hp)), m: 1 }); return; }   // (🌀 the assassin dodged)
    const crit = Math.random() < Math.min(0.5, a.crit), dmg = pvpDamage(a, bb, { skill, dist, crit }); b!.dmg[me.id] = (b!.dmg[me.id] ?? 0) + dmg;
    // (the server's count, never above what the game says; it climbs back by regen / potions / life steal at most 4% of max HP a second)
    const back = tg.php === undefined ? bb.hp : Math.min(bb.hp, tg.php + (now - (tg.phT ?? now)) / 1000 * bb.hp * 0.04);
    let cur = Math.min(back, bb.hp * Math.max(1, tp.hp) / 100) - dmg; tg.phT = now; const und = this.undying(tg, bb, cur, now); cur = und.cur;
    tg.php = Math.max(0, cur); (tw.w as WSX).serializeAttachment(tg);
    if (this.chest?.opener === tg.id) { this.chest.opener = undefined; this.send({ t: 'pcstop', id: this.chest.id, by: tg.id }); }   // (📦 a hit stops the opening)
    this.send({ t: 'php', id: tg.id, by: me.id, dmg, hp: Math.max(und.u ? 1 : 0, Math.round(100 * cur / bb.hp)), ...(und.u ? { u: 1 } : {}), ...(skill ? { k: 1 } : {}), ...(crit ? { c: 1 } : {}) });   // (team rounds too: skill / critical colours like the other fights)
    if (cur > 0) return;
    this.brOut(tg.id, me);   // (out of the round — nothing farmed is lost)
  }
  // ---------------------------------------------------------------- 🩸 Free PK (src/systems/fpk.ts): everyone may strike everyone
  /** who felled whom lately (a hero felled again and again by the same hero drops nothing after FPK_REPEAT times) */
  private fpkLog = new Map<string, number[]>();
  private fpkSweepT = 0;
  /** heroes whose bag was full a moment ago */
  private fpkFull = new Map<string, number>();
  /** 👑 the throne (director 1 Dec: "who rules the map, live"): heroes felled in a row without falling, per hero here; the
   *  one with the most holds the throne (a tie keeps the holder); a fall or leaving the map ends the run */
  private fpkRun = new Map<string, { n: number; name: string }>();
  private fpkKing = { id: '', n: 0 };
  private fpkKingOut(force = false) {
    const here = new Set(this.all().map(x => x.a.id));
    for (const id of [...this.fpkRun.keys()]) if (!here.has(id)) this.fpkRun.delete(id);
    let best = { id: '', n: 0 }; const cur = this.fpkRun.get(this.fpkKing.id);
    if (cur) best = { id: this.fpkKing.id, n: cur.n };
    for (const [id, r] of this.fpkRun) if (r.n > best.n) best = { id, n: r.n };
    if (!force && best.id === this.fpkKing.id && best.n === this.fpkKing.n) return;
    this.fpkKing = best;
    this.send({ t: 'fking', id: best.id, name: best.id ? this.fpkRun.get(best.id)?.name ?? '' : '', n: best.n });
  }
  /** loot left too long on the ground: gone (everyone's screen too) */
  private fpkSweep(now: number) {
    if (now - this.fpkSweepT < 5000) return; this.fpkSweepT = now;
    for (const [did, d] of this.pdrops) if (now > d.until) { this.pdrops.delete(did); this.send({ t: 'pgone', did }); }
  }
  private async fpkMsg(ws: WebSocket, me: Who, m: Record<string, unknown>, now: number) {
    this.fpkSweep(now); if (FPK_GATE.closed) return;   // (🚫 director 2 Dec: Free PK closed — no hero hurts another there)
    const meP = me.p as { x: number; y: number; hp: number } | undefined; if (!meP || (me.dead && now - me.dead < 6000)) return;
    if (m.t === 'ppick') {   // walked onto a fallen hero's loot: the first to reach it takes it
      const did = Number(m.did), d = this.pdrops.get(did); if (!d) return;
      if (now > d.until) { this.pdrops.delete(did); this.send({ t: 'pgone', did }); return; }
      if (Math.hypot(d.x - meP.x, d.y - meP.y) > 44 || now - (this.fpkFull.get(me.id) ?? 0) < 4000) return;   // (a full bag: not asked again every step)
      this.pdrops.delete(did);   // (taken now: nobody else can claim it while the hero's own object answers)
      let ok = false;
      try { const r = await (await this.env.PLAYER.get(this.env.PLAYER.idFromName(me.id)).fetch(new Request('https://p/pvpgain?id=' + me.id, { method: 'POST', body: JSON.stringify({ gold: d.gold ?? 0, item: d.item }) }))).json() as { ok?: boolean; error?: string }; ok = !!r.ok; if (r.error === 'bag') this.fpkFull.set(me.id, now); } catch { ok = false; }
      if (ok) this.send({ t: 'pgone', did }); else this.pdrops.set(did, d);   // (the bag was full / no answer: it stays on the ground)
      return;
    }
    if (m.t !== 'pa') return;
    const tgtId = String(m.to ?? ''), tw = this.all().find(x => x.a.id === tgtId); if (!tw || tgtId === me.id) return;
    const tg = tw.a, tp = tg.p as { x: number; y: number; hp: number } | undefined; if (!tp || (tg.dead && now - tg.dead < 6000)) return;
    if (now - (tg.join ?? 0) < FPK_SHIELD_MS || now - (me.join ?? 0) < FPK_SHIELD_MS) return;   // (just arrived: shielded — and cannot strike yet)
    const a = await this.pvStat(ws, me, now), bb = await this.pvStat(tw.w, tg, now); if (!a || !bb) return;
    const skill = m.k === 'sk', ranged = a.cls === 'archer' || a.cls === 'mage';
    // (player KXZ 1 Dec: "shots often miss — no damage") swings and skills have their own clocks (a skill right after a swing was
    //  dropped), a swing as fast as the hero's own speed (the game's floor is 300 ms — 450 here dropped a third of a fast archer's
    //  shots), and the reach allows for the target shown 330 ms in the past on the shooter's screen (net/interp.ts DELAY)
    if (skill ? now - (me.psT ?? 0) < 300 : now - (me.paT ?? 0) < Math.max(270, a.iv * 0.85)) return;
    const dist = Math.hypot(tp.x - meP.x, tp.y - meP.y); if (dist > (ranged || skill ? 240 : 100)) return;
    if (skill) me.psT = now; else me.paT = now; (ws as WSX).serializeAttachment(me);
    if (now < (tg.invT ?? 0)) return;   // (🗡 เงาอมตะ: untouchable a moment)
    if (Math.random() < pvpEvade(bb, skill)) { this.send({ t: 'php', id: tg.id, by: me.id, dmg: 0, hp: Math.max(0, Math.round(tp.hp)), m: 1 }); return; }   // (🌀 the assassin dodged)
    const crit = Math.random() < Math.min(0.5, a.crit), dmg = pvpDamage(a, bb, { skill, dist, crit });
    // (the server's count, never above what the game says; it climbs back by regen / potions / life steal at most 4% of max HP a second)
    const back = tg.php === undefined ? bb.hp : Math.min(bb.hp, tg.php + (now - (tg.phT ?? now)) / 1000 * bb.hp * 0.04);
    let cur = Math.min(back, bb.hp * Math.max(1, tp.hp) / 100) - dmg; tg.phT = now; const und = this.undying(tg, bb, cur, now); cur = und.cur; tg.php = Math.max(0, cur);
    this.send({ t: 'php', id: tg.id, by: me.id, dmg, hp: Math.max(und.u ? 1 : 0, Math.round(100 * cur / bb.hp)), ...(und.u ? { u: 1 } : {}), ...(skill ? { k: 1 } : {}), ...(crit ? { c: 1 } : {}) });   // (a skill / a critical: the games show it bigger — director 2 Dec "like ROV")
    if (cur > 0) { (tw.w as WSX).serializeAttachment(tg); return; }
    tg.dead = now; tg.php = undefined; (tw.w as WSX).serializeAttachment(tg);
    this.send({ t: 'pkill', id: tg.id, name: tg.name, by: me.id, kname: me.name });
    { const r = this.fpkRun.get(me.id) ?? { n: 0, name: me.name }; r.n++; r.name = me.name; this.fpkRun.set(me.id, r); this.fpkRun.delete(tg.id); this.fpkKingOut(); }   // (👑 the run goes on / ends)
    if (!fpkRepeatOk(this.fpkLog, me.id, tg.id, now)) return;   // (the same pair again and again: nothing drops)
    // what the fallen hero farmed here this visit leaves them (their own object decides) and falls around them
    type Lost = { gold: number; items: { id: string; qty: number; gear?: Record<string, unknown> }[] };
    const out = await this.env.PLAYER.get(this.env.PLAYER.idFromName(tg.id)).fetch(new Request('https://p/pvpdie?fpk=1&id=' + tg.id, { method: 'POST' })).then(r => r.json() as Promise<Lost>).catch(() => null);
    if (!out || !Array.isArray(out.items)) return;
    const at = (i: number, n: number) => { const ang = (i / Math.max(1, n)) * Math.PI * 2, r = n > 1 ? 18 + (i % 3) * 8 : 0; return { x: Math.round(tp.x + Math.cos(ang) * r), y: Math.round(tp.y + Math.sin(ang) * r * 0.7) }; };
    const items: Lost['items'] = [];   // (the same stackable picked up many times: one pile)
    for (const it of out.items) { const same = !it.gear && items.find(q => !q.gear && q.id === it.id); if (same) same.qty += it.qty; else items.push({ ...it }); }
    const list: { did: number; x: number; y: number; id?: string; qty?: number; gold?: number }[] = [], n = (out.gold > 0 ? 1 : 0) + items.length;
    let i = 0;
    if (out.gold > 0) { const p = at(i++, n), did = this.pdid++; this.pdrops.set(did, { ...p, gold: out.gold, until: now + FPK_DROP_MS }); list.push({ did, ...p, gold: out.gold }); }
    for (const it of items) { const p = at(i++, n), did = this.pdid++; this.pdrops.set(did, { ...p, item: { id: it.id, qty: it.qty, ...(it.gear ? { gear: it.gear } : {}) }, until: now + FPK_DROP_MS }); list.push({ did, ...p, id: it.id, qty: it.qty }); }
    if (list.length) this.send({ t: 'pdrop', a: list });
  }
  // ---------------------------------------------------------------- ⚔ the Golden Temple event (src/systems/arena.ts): opened from the back office
  arena: (ArenaScore & { r: number; sp: Record<string, number>; paid?: boolean; pot?: number }) | null = null; arenaLoaded = false; arenaSaveT = 0; arenaOutT = 0;
  /** this opening's score (its id = the opening's start) — null while it is closed */
  private async arenaGet(now: number) {
    if (!this.arenaLoaded) { this.arenaLoaded = true; this.arena = await this.store.get('arena').catch(() => null) as typeof this.arena; }
    const ses = await arenaOf(this.env);
    if (this.arena && !this.arena.paid && (!ses || ses.start !== this.arena.r || now >= arenaEnds(ses))) { await this.arenaFinish(this.arena); }   // (over: the score, the pay, everyone home)
    if (!ses || arenaPhase(ses, now) === 'closed') return null;
    if (!this.arena || this.arena.r !== ses.start) this.arena = { r: ses.start, kills: {}, deaths: {}, names: {}, first: {}, last: {}, sp: {}, pot: ses.pot ?? 0 };
    return this.arena;
  }
  private arenaSave(force = false) { const now = Date.now(); if (!force && now - this.arenaSaveT < 3000) return; this.arenaSaveT = now; this.store.put('arena', this.arena).catch(() => undefined); }
  /** the score to everyone (a second apart at most) */
  private async arenaOut(a: NonNullable<typeof this.arena>, now: number, force = false) {
    if (!force && now - this.arenaOutT < 1000) return; this.arenaOutT = now;
    const ses = { start: a.r };
    this.send({ t: 'ascore', r: a.r, pot: a.pot ?? 0, fightAt: arenaFightAt(ses), ends: arenaEnds(ses), rows: arenaRows(a).slice(0, 10).map(x => ({ id: x.id, name: x.name, k: x.k, d: x.d })), n: Object.keys(a.names).length });
  }
  /** a hero is here (every position): in the list, its time counted; after the end: sent home */
  private async arenaSeen(ws: WebSocket, me: Who, now: number) {
    if (isRelax(mapOfRoom(me.room))) { const a = this.relaxS; if (!a.names[me.id]) { a.names[me.id] = me.name; a.sp[me.id] = now; } return; }   // (🕊 the Relax room: no event, no score sent)
    const a = await this.arenaGet(now);
    if (!a) { try { ws.send(JSON.stringify({ t: 'aend', r: 0, champ: null, share: 0, n: 0, rows: [], home: 1 })); } catch { /* closing */ } return; }   // (closed: nobody stays)
    if (!a.names[me.id]) { a.names[me.id] = me.name; a.first[me.id] = now; a.sp[me.id] = now; await this.arenaOut(a, now, true); this.arenaSave(true); }
    a.last[me.id] = now; this.arenaSave(); await this.arenaOut(a, now);
  }
  /** 🕊 the Relax room's own bookkeeping (in memory: nothing to pay, nothing to keep) */
  relaxS: ArenaScore & { r: number; sp: Record<string, number> } = { r: -1, kills: {}, deaths: {}, names: {}, first: {}, last: {}, sp: {} };
  private async arenaMsg(ws: WebSocket, me: Who, m: Record<string, unknown>, now: number) {
    const relax = isRelax(mapOfRoom(me.room)), a = relax ? this.relaxS : await this.arenaGet(now); if (!a) return;
    // (a fall is over after the respawn time even if the game's 'back in' was lost — never stuck unable to hit / be hit)
    if (me.dead && now - me.dead >= ARENA_RESPAWN_MS + 3000) { me.dead = 0; me.php = undefined; a.sp[me.id] = now - ARENA_SHIELD_MS + 1000; (ws as WSX).serializeAttachment(me); }
    if (m.t === 'ares') { if (me.dead && now - me.dead >= ARENA_RESPAWN_MS - 2000) { me.dead = 0; me.php = undefined; (ws as WSX).serializeAttachment(me); a.sp[me.id] = now; } return; }   // (back in after a fall)
    if (relax && !RELAX_PVP) return;   // (🕊 PvP off in the Relax room — director 15 Dec)
    if (!relax && arenaPhase({ start: a.r }, now) !== 'fight') return;   // (the 5 minutes to get ready: no hits)
    const meP = me.p as { x: number; y: number; hp: number } | undefined; if (!meP || me.dead || now - (a.sp[me.id] ?? 0) < ARENA_SHIELD_MS) return;
    const tgtId = String(m.to ?? ''), tw = this.all().find(x => x.a.id === tgtId); if (!tw || tgtId === me.id) return;
    const tg = tw.a, tp = tg.p as { x: number; y: number; hp: number } | undefined;
    if (tg.dead && now - tg.dead >= ARENA_RESPAWN_MS + 3000) { tg.dead = 0; tg.php = undefined; a.sp[tgtId] = now - ARENA_SHIELD_MS + 1000; (tw.w as WSX).serializeAttachment(tg); }
    if (!tp || tg.dead || now - (a.sp[tgtId] ?? 0) < ARENA_SHIELD_MS) return;
    const st = await this.pvStat(ws, me, now), bb = await this.pvStat(tw.w, tg, now); if (!st || !bb) return;
    const skill = m.k === 'sk', ranged = st.cls === 'archer' || st.cls === 'mage';
    if (now - (me.paT ?? 0) < Math.max(450, st.iv * 0.8) * (skill ? 0.5 : 1)) return;
    const dist = Math.hypot(tp.x - meP.x, tp.y - meP.y); if (dist > (ranged || skill ? 180 : 64)) return;
    me.paT = now; (ws as WSX).serializeAttachment(me);
    if (now < (tg.invT ?? 0)) return;   // (🗡 เงาอมตะ: untouchable a moment)
    if (Math.random() < pvpEvade(bb, skill)) { this.send({ t: 'php', id: tg.id, by: me.id, dmg: 0, hp: Math.max(0, Math.round(tp.hp)), m: 1 }); return; }   // (🌀 the assassin dodged)
    const crit = Math.random() < Math.min(0.5, st.crit), dmg = pvpDamage(st, bb, { skill, dist, crit });
    const back = tg.php === undefined ? bb.hp : Math.min(bb.hp, tg.php + (now - (tg.phT ?? now)) / 1000 * bb.hp * 0.04);
    let cur = Math.min(back, bb.hp * Math.max(1, tp.hp) / 100) - dmg; tg.phT = now; const und = this.undying(tg, bb, cur, now); cur = und.cur; tg.php = Math.max(0, cur);
    this.send({ t: 'php', id: tg.id, by: me.id, dmg, hp: Math.max(und.u ? 1 : 0, Math.round(100 * cur / bb.hp)), ...(und.u ? { u: 1 } : {}), ...(skill ? { k: 1 } : {}), ...(crit ? { c: 1 } : {}) });
    if (cur > 0) { (tw.w as WSX).serializeAttachment(tg); return; }
    tg.dead = now; tg.php = undefined; (tw.w as WSX).serializeAttachment(tg);
    a.kills[me.id] = (a.kills[me.id] ?? 0) + 1; a.deaths[tg.id] = (a.deaths[tg.id] ?? 0) + 1; a.names[me.id] ??= me.name; a.names[tg.id] ??= tg.name;
    this.send({ t: 'pkill', id: tg.id, name: tg.name, by: me.id, kname: me.name, arena: 1 });
    if (relax) return;   // (🕊 nothing kept, nothing paid)
    this.arenaSave(true); await this.arenaOut(a, now, true);
  }
  /** the opening is over: the crown, the pot by mail (once each), everyone sent home */
  private async arenaFinish(a: NonNullable<typeof this.arena>) {
    if (a.paid) return; a.paid = true; this.store.put('arena', a).catch(() => undefined);
    const res = arenaResult(a, a.pot ?? 0);   // (0 = the admin's test round: the score, no prizes)
    this.send({ t: 'aend', r: a.r, pot: res.pot, champ: res.champ ? { name: res.champ.name, k: res.champ.k, d: res.champ.d } : null, share: res.share, n: res.payees.length, rows: res.rows.slice(0, 10).map(x => ({ id: x.id, name: x.name, k: x.k, d: x.d, g: res.pay[x.id] ?? 0 })), pays: res.pay, home: 1 });
    await Promise.allSettled(res.payees.map(id => this.env.PLAYER.get(this.env.PLAYER.idFromName(id)).fetch(new Request('https://p/arenapay?id=' + id, { method: 'POST', body: JSON.stringify({ r: a.r, gold: res.pay[id] ?? 0, rank: res.payees.indexOf(id) + 1, champ: res.champ?.id === id, k: a.kills[id] ?? 0, d: a.deaths[id] ?? 0, n: res.payees.length, cname: res.champ?.name ?? '' }) }))));
  }
  /** to everyone in this room */
  private send(o: unknown) { const t = JSON.stringify(o); for (const w of this.state.getWebSockets()) { try { w.send(t); } catch { /* closing */ } } }
  private others(ws: WebSocket, msg: string) { for (const w of this.state.getWebSockets()) if (w !== ws) { try { w.send(msg); } catch { /* closing */ } } }
  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    { const t = Date.now(); this.heard.set(ws, t); await this.ghosts(t); }   // (👻 alive — and drop the silent ones)
    if (data === 'ping') { try { ws.send('pong'); } catch { /* closing */ } return; }   // (📶 normally Cloudflare answers this itself — autoPong)
    const me = (ws as WSX).deserializeAttachment() as Who; if (!me || typeof data !== 'string' || data.length > 48000) return;   // (🪽 the Fallen Heaven's walls are a big map: ~33k characters)
    const now = Date.now(); if (now - me.win > 1000) { me.win = now; me.n = 0; }
    if (++me.n > 20) return;   // at most 20 messages a second
    let m: Record<string, unknown>; try { m = JSON.parse(data); } catch { return; }
    const room = me.room ?? '', shared = mapOfRoom(room) > 0, chat = room.startsWith('chat');
    if (chat && m.t !== 'c') return;   // a chat channel carries chat only
    // (woke from sleep: memory was cleared) ask this game for the map's walls again
    if (shared && !this.sim && m.t !== 'grid' && now - (this.askT.get(me.id) ?? 0) > 3000) { this.askT.set(me.id, now); try { ws.send(JSON.stringify({ t: 'grid?' })); } catch { /* closing */ } }
    if (m.t === 'p') {   // where I am / what I look like
      const num = (v: unknown, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
      const p = { x: num(m.x, 0, 4000), y: num(m.y, 0, 4000), d: num(m.d, 0, 7), f: String(m.f ?? 'hero').slice(0, 8), mv: m.mv ? 1 : 0, hp: num(m.hp, 0, 100), a: num(m.a, 0, 4), r: String(m.r ?? '').slice(0, 8), lv: num(m.lv, 1, 999), pe: m.pe ? 1 : 0, fo: m.fo ? 1 : 0, nc: num(m.nc, 0, 2), sk: m.sk ? 1 : 0, wu: num(m.wu, 0, 2), wg: String(m.wg ?? '').replace(/[^a-z_]/g, '').slice(0, 12), au: String(m.au ?? '').replace(/[^a-z]/g, '').slice(0, 12), sn: m.sn ? 1 : 0, fy: m.fy ? 1 : 0, sq: m.sq ? 1 : 0, ...(m.ts !== undefined ? { ts: num(m.ts, 0, 4e9) } : {}) };   // (ts: the sender's clock, for smooth movement)
      if (me.supT === undefined) await this.supOf(ws, me, now);   // (🛡 know what the hero owns before passing its looks on)
      if (p.au && me.own && p.au !== me.own.au && now - (me.supT ?? 0) > 10000) { me.supT = undefined; await this.supOf(ws, me, now); }   // (💫 an aura just bought: check again now, not in 2 minutes)
      if (isPvp(mapOfRoom(room))) p.au = '';   // (💫 no fashion auras on the battlefield)
      { const o = me.own; if (o) {   // 🛡 only what the hero really has (the game may show less — never more)
        if (p.f.startsWith('sk_') && p.f !== o.sko) p.f = 'hero';   // (💎 a gacha skin only when the hero really wears it)
        if (p.wg && !o.w.includes(p.wg)) p.wg = ''; if (p.au && p.au !== o.au) p.au = ''; if (p.r && !o.m.includes(p.r)) p.r = '';
        if (!o.pe) p.pe = 0; if (!o.fo) p.fo = 0; if (!o.sn) p.sn = 0; if (!o.fy) p.fy = 0; if (!o.sq) p.sq = 0; if (p.nc && p.nc !== o.nc) p.nc = 0; if (!o.sk) p.sk = 0; p.wu = Math.min(p.wu, o.wu); if (p.a && p.a !== o.a) p.a = 0;
      } }
      // 🏃 (24 Nov: speed hacks — lnwza ran at 270-360 px/s) the map room's walking rule, src/server/moveCheck.ts: a normal
      //  player is never pulled back (a single odd step — lag, respawn, warp — is accepted); only a hero who keeps going faster
      //  than the game allows is held to it for a minute: a step too far is cut and the game put there. Many cuts = a flag.
      if (shared) {
        const mv = moveCheck(me, p.x, p.y, now); p.x = mv.x; p.y = mv.y;
        if (mv.cut) {
          try { ws.send(JSON.stringify({ t: 'fix', x: p.x, y: p.y })); } catch { /* closing */ }
          if (now - (me.fixT0 ?? 0) > 600000) { me.fixT0 = now; me.fixN = 0; }
          me.fixN = (me.fixN ?? 0) + 1;
          if (me.fixN === MOVE_FLAG_N && now - (me.sFlagT ?? 0) > 600000) { me.sFlagT = now; (ws as WSX).serializeAttachment(me); await flag(this.env, me.id, 'speed', `${me.name} • pulled back ${MOVE_FLAG_N} times in 10 min (too fast) • map ${mapOfRoom(room)}`); }
        }
      }
      me.p = p; (ws as WSX).serializeAttachment(me);
      if (isArena(mapOfRoom(room))) await this.arenaSeen(ws, me, now);
      if (isPvp(mapOfRoom(room))) {
        const b = await this.brGet(room); b.names[me.id] = me.name;
        if (me.brSeen !== b.id) { me.brSeen = b.id; (ws as WSX).serializeAttachment(me); try { ws.send(JSON.stringify({ t: 'bteams', teams: this.brTeamsOut(), started: !!b.roster, done: b.done, alive: b.alive })); } catch { /* closing */ } }
        this.pvpChestTick(ws, me, now);
      }
      const sp = isPvp(mapOfRoom(room)) || chat ? 0 : await this.supOf(ws, me, now);   // (no plates on the battlefield — director)
      const pl = isPvp(mapOfRoom(room)) || chat ? 0 : me.pl ?? 0;   // (🎟 the season plate — not on the battlefield)
      this.others(ws, JSON.stringify({ t: 'p', id: me.id, name: me.name, ...p, ...(sp ? { sp } : {}), ...(pl ? { pl } : {}) }));
      if (isFpk(mapOfRoom(room))) { this.fpkSweep(now); if (!me.fkSeen) { me.fkSeen = true; (ws as WSX).serializeAttachment(me); const k = this.fpkKing; try { ws.send(JSON.stringify({ t: 'fking', id: k.id, name: k.id ? this.fpkRun.get(k.id)?.name ?? '' : '', n: k.n })); } catch { /* closing */ } } }   // (👑 who holds the throne, on arrival)
      if (shared && !isPvp(mapOfRoom(room)) && !isFpk(mapOfRoom(room))) this.partyTick(room, now);   // (🩸 Free PK: no party here)   // (👥 the party EXP bonus: friends near each other)
      // a sleeping room wakes only for a reason: a boss is due (a missed alarm) or someone came near the standing boss
      // (not on every position — that kept the room awake all the time)
      if (this.sim && !this.timer && ((!SOLO_MONSTERS) || isRelax(this.sim.n) || (this.sim.quietUntil(now) === 0 && !this.sim.boss()) || this.sim.bossNear(now, this.players()))) this.start();
    } else if (m.t === 'hit') {   // swing / skill (for the animation others see)
      const sk = typeof m.s === 'string' && /^[a-z0-9_]{1,16}$/.test(m.s) ? m.s : undefined;   // (⚔ the raid: the skill, for its effect + a softer sound on the others' screens)
      this.others(ws, JSON.stringify({ t: 'hit', id: me.id, k: String(m.k ?? 'attack').slice(0, 12), d: Math.max(0, Math.min(7, Number(m.d) || 0)), ...(sk ? { s: sk } : {}) }));
    } else if (m.t === 'pheal' && !isPvp(mapOfRoom(room)) && !isFpk(mapOfRoom(room)) && !isArena(mapOfRoom(room))) {   // ✚ (director 4 Dec: the Tank line's party heal) heal my party friends near me
      const last = this.phealT.get(me.id) ?? 0; if (now - last < PHEAL_MIN_MS) return; this.phealT.set(me.id, now);
      const pct = Math.max(0, Math.min(PHEAL_MAX, Number(m.pct) || 0)), mp = me.p as { x?: number; y?: number; hp?: number } | undefined; if (!pct || !mp || !(Number(mp.hp) > 0)) return;
      const mem = this.pg?.g[me.id] ?? []; if (mem.length < 2) return;   // (a party only — never strangers)
      const msg = JSON.stringify({ t: 'pheal', pct, name: me.name });
      for (const w of this.state.getWebSockets()) {
        if (w === ws) continue; const a = (w as WSX).deserializeAttachment() as Who | null, q = a?.p as { x?: number; y?: number; hp?: number } | undefined;
        if (!a || !q || !mem.includes(a.id) || !(Number(q.hp) > 0) || Math.hypot(Number(q.x) - Number(mp.x), Number(q.y) - Number(mp.y)) > PHEAL_R) continue;
        try { w.send(msg); } catch { /* closing */ }
      }
    } else if (m.t === 'grid' && shared) {   // the map's walls from this player's game
      const w = Number(m.w), h = Number(m.h), c = Number(m.c); let bits: Uint8Array;
      try { const bin = atob(String(m.b ?? '')); bits = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bits[i] = bin.charCodeAt(i); } catch { return; }
      let hide: Uint8Array | undefined;   // (cells under tree crowns: no spawning there — older games do not send it)
      try { if (m.hb) { const hb = atob(String(m.hb)); if (hb.length === bits.length) { hide = new Uint8Array(hb.length); for (let i = 0; i < hb.length; i++) hide[i] = hb.charCodeAt(i); } } } catch { hide = undefined; }
      const cl = (Array.isArray(m.cl) ? m.cl : []).slice(0, 30).map((q: { x: number; y: number; r: number; boss?: boolean }) => ({ x: Number(q.x) || 0, y: Number(q.y) || 0, r: Math.max(10, Math.min(300, Number(q.r) || 60)), boss: !!q.boss }));
      const gt = m.gate as { x: number; y: number } | undefined, g: Grid = { w, h, c, bits, hide, clear: cl, gate: { x: Number(gt?.x) || 0, y: Number(gt?.y) || 0 } };
      if (!gridOk(g)) return;
      let hs = 2166136261; const key = `${w},${h},${c},${m.b},${hide ? m.hb : ''},${JSON.stringify(cl)},${g.gate.x},${g.gate.y}`; for (let i = 0; i < key.length; i++) { hs ^= key.charCodeAt(i); hs = Math.imul(hs, 16777619); }
      const hk = (hs >>> 0).toString(36); for (const v of this.grids.values()) v.ids.delete(me.id);
      const e = this.grids.get(hk) ?? { g, ids: new Set<string>() }; e.ids.add(me.id); this.grids.set(hk, e);
      if (!this.sim && !this.wbKeep) this.wbKeep = Number(await this.store.get('wbAt').catch(() => 0)) || 0;
      if (!this.sim && this.bossKeep === undefined) this.bossKeep = (await this.store.get('wbBoss').catch(() => null)) as BossSnap | null ?? null;
      this.choose(room);
    } else if ((m.t === 'tcreate' || m.t === 'tjoin' || m.t === 'tleave') && isPvp(mapOfRoom(room))) {
      await this.brGet(room); this.brTeamMsg(me, m, now);
    } else if ((m.t === 'pa' || m.t === 'ppick') && isFpk(mapOfRoom(room))) {   // 🩸 Free PK: I hit a hero / I pick up a fallen hero's loot
      await this.fpkMsg(ws, me, m, now);
    } else if ((m.t === 'pa' || m.t === 'ares') && isArena(mapOfRoom(room))) {   // ⚔ the Golden Temple free-for-all
      await this.arenaMsg(ws, me, m, now);
    } else if ((m.t === 'pa' || m.t === 'ppick' || m.t === 'pcopen' || m.t === 'pcdone') && isPvp(mapOfRoom(room))) {   // ⚔ PvP: I hit a hero / I pick up battlefield loot
      await this.pvpMsg(ws, me, m, now);
    } else if (m.t === 'dmg' && this.sim) {   // I hit a monster: the room takes the HP off (no more than this hero could deal)
      const sid = Number(m.sid), r = this.sim.mons.get(sid); if (!r || !r.alive) return;
      if (this.sim.raid && !this.sim.raid.done && this.sim.raid.fallen.has(me.id)) return;   // (⚔ fell in this raid: out until it ends)
      const lv = await this.lvOf(ws, me, now), dvm = divMapOf(mapOfRoom(room)), dvk = (dvm ? divK(me.dp ?? 0, dvm.req) : 1) * (isTeamDng(mapOfRoom(room)) ? tdDmgK(this.players().length, (this.sim?.team?.bf ?? 0) - now) : 1);   // (⚔ the team dungeon: the fuller the party here, the harder each hero hits — the game adds the same bonus)   // (🌑 divine maps: the hero's divine power multiplies the damage — systems/divine.ts; read after the level fetch)
      const cap = Math.max((lv * 30 + 100) * 10, (me.dps ?? 0) * DPS_K) * dvk;   // damage per second, generous (by level — or the hero's own gear: 2 Dec, an SL hero really dealing ~88k/s had 30-40% of the hits shown on screen never taken off the monster)
      me.bud = budAfter(me.bud, me.budT, now, cap, packK((me.tg ??= []), sid, now)); me.budT = now;   // (⚔ 3 Dec: an area skill on a pack — the budget grows with the monsters hit, src/server/hitCap.ts)
      // ⚔ a roaming boss is one target: there the hits are also held to the hero's own gear (area skills on packs are not)
      const wcap = me.dps ? Math.max(600, me.dps * DPS_K) * dvk : Infinity;
      if (r.wb && wcap < Infinity) { me.wbud = Math.min(wcap * 4, (me.wbud ?? wcap * 2) + (now - (me.wbudT ?? now)) / 1000 * wcap); me.wbudT = now; }
      const pool = r.wb && wcap < Infinity ? Math.min(me.bud, me.wbud ?? 0) : me.bud;
      const want = Math.round(Number(m.n) || 0), n = Math.max(0, Math.min(want, pool));
      // 🛡 hits the cap held back: many in a minute = a game hitting harder than its hero can (back office flag 'dmgCap')
      if (now - (me.clipT ?? 0) > 60000) { if ((me.clip ?? 0) >= 15 && (me.clip ?? 0) > (me.hitN ?? 0) * 0.3 && now - (me.clipFlagT ?? 0) > 600000) { me.clipFlagT = now; (ws as WSX).serializeAttachment(me); await flag(this.env, me.id, 'dmgCap', `${me.name} • ${me.clip}/${me.hitN} hits over the cap • real ~${me.dps ?? 0}/s • map ${mapOfRoom(room)}`); } me.clipT = now; me.clip = 0; me.hitN = 0; }
      me.hitN = (me.hitN ?? 0) + 1; if (want > pool + 1) me.clip = (me.clip ?? 0) + 1;
      if (!n) { (ws as WSX).serializeAttachment(me); return; }
      me.bud -= n; if (r.wb && me.wbud !== undefined) me.wbud -= n; (ws as WSX).serializeAttachment(me);
      if (r.dummy) {   // 🕊 the Relax room's practice boss: held to the same caps as the world boss — it never falls, nothing is counted or paid
        r.hp -= n; if (r.hp < r.max * DUMMY_REFILL) r.hp = r.max;
        this.sim.hit(sid, me.id, now, this.players()); if (!this.timer) this.start();
        const t = JSON.stringify({ t: 'mhp', sid, hp: Math.round(r.hp), by: me.id }); for (const w of this.state.getWebSockets()) { try { w.send(t); } catch { /* closing */ } }
        return;
      }
      if (r.wbg) { await this.wbHit(me, n, r.sid, now, lv); return; }   // 🌋 the world boss: its own totals (the room keeps them across days)
      // (director 3 Dec: a roaming boss no longer grows when more heroes join the fight — its HP jumped back up mid-fight)
      const all = this.state.getWebSockets();
      const send = (o: unknown) => { const t = JSON.stringify(o); for (const w of all) { try { w.send(t); } catch { /* closing */ } } };
      if (r.wb && dvm) {   // 🌑 the divine boss: its shield takes the hits first; 50% = a shield, 25% = enraged
        const d = this.sim.divHit(r, n, now); r.dmg[me.id] = (r.dmg[me.id] ?? 0) + n;
        if (d.phase) send({ t: 'wb', k: d.phase, sid, key: r.mob.key, name: r.mob.name, x: Math.round(r.x), y: Math.round(r.y), sh: r.sh ?? 0 });
      } else { r.hp -= n; r.dmg[me.id] = (r.dmg[me.id] ?? 0) + n; }
      this.sim.hit(sid, me.id, now, this.players()); if (this.sim.team && !this.sim.team.done) { this.sim.team.hit.add(me.id); this.tdRoomName = room; }   // (⚔ who fought in this run)
      if (!this.timer) this.start();
      send({ t: 'mhp', sid, hp: Math.max(0, Math.round(r.hp)), by: me.id });
      if (r.hp <= 0) {   // dead: everyone's share of the damage (each one's reward is their own)
        const sh: Record<string, number> = {};
        for (const [k, v] of Object.entries(r.dmg)) sh[k] = Math.round(v / r.max * 1000) / 1000;
        this.sim.died(sid, now, all.length); this.sim.raidKill(sh); this.sim.teamKill(sid, now);
        send({ t: 'mdead', sid, sh, ...(r.wb ? { wb: 1, killer: me.id, kname: me.name } : {}) });
        if (r.wb) this.announce('dead', r.mob.name, me.name);
        // the server pays: each player with a fair share gets their own reward in their own game on the server
        const n = mapOfRoom(room), need = r.boss ? 0.03 : 0.1;
        if (n && !isTeamDng(n)) {   // (⚔ the team dungeon pays once, for the whole run, when its boss falls: teamBeat)
          const pays = Object.entries(sh).filter(([, v]) => v >= need).map(([pid, v]) => ({ pid, p: { n, sid, key: r.mob.key, kind: r.mob.kind, boss: r.boss, elite: r.elite, share: v, ...(r.wb ? { wb: true, lv: r.lv, killer: pid === me.id } : (isHeaven(n) || isDivine(n)) && r.lv ? { lv: r.lv } : {}) } }));   // (🪽 heaven: the room's level for this monster)
          if (r.wb) await Promise.allSettled(pays.map(({ pid, p }) => this.payNow(pid, p)));   // (a roaming boss: at once — the killer's item)
          else for (const { pid, p } of pays) this.queuePay(pid, p);
        }
      }
    } else if (m.t === 'c') {   // chat: one line every 2 seconds (the world: every 5), filtered
      if (now - me.chatT < (room === 'chat-world' ? 5000 : 2000)) return; me.chatT = now; (ws as WSX).serializeAttachment(me);
      const text = cleanChat(String(m.text ?? '')); if (!text) return;
      // reported by several players today: no chat for a while (checked on the server, line by line)
      const mu = await this.env.DB.prepare('SELECT muted_until FROM accounts WHERE id = ?').bind(me.id).first<{ muted_until: number }>().catch(() => null);
      if ((mu?.muted_until ?? 0) > now) { try { ws.send(JSON.stringify({ t: 'c', id: '', name: '⚠ ระบบ', text: `คุณถูกปิดแชตชั่วคราว (ถูกรายงานหลายครั้ง) อีก ${Math.ceil(((mu?.muted_until ?? 0) - now) / 3600000)} ชม.` })); } catch { /* closing */ } return; }
      const msg = JSON.stringify({ t: 'c', id: me.id, name: me.name, text });
      if (chat) this.hist = [...this.hist, { id: me.id, name: me.name, text, at: now }].slice(-100);   // (the last 100: the chat window scrolls back through them)
      for (const w of this.state.getWebSockets()) { try { w.send(msg); } catch { /* closing */ } }
    }
  }
  async webSocketClose(ws: WebSocket) {
    const me = (ws as WSX).deserializeAttachment() as Who; if (me) this.others(ws, JSON.stringify({ t: 'bye', id: me.id }));
    try { ws.close(); } catch { /* already */ }
    if (me) { for (const v of this.grids.values()) v.ids.delete(me.id); if (mapOfRoom(me.room ?? '')) this.choose(me.room ?? ''); }
    if (me && isFpk(mapOfRoom(me.room ?? '')) && !this.state.getWebSockets().some(w => w !== ws && ((w as WSX).deserializeAttachment() as Who)?.id === me.id)) { this.fpkRun.delete(me.id); this.fpkKingOut(); }   // (👑 left the map: off the throne)
    if (me && this.br && !this.br.roster && isPvp(mapOfRoom(me.room ?? '')) && !this.state.getWebSockets().some(w => w !== ws && ((w as WSX).deserializeAttachment() as Who)?.id === me.id)) this.brTeamMsg(me, { t: 'tleave' }, Date.now());   // (left in the lobby: off the team)
  }
  async webSocketError(ws: WebSocket) { await this.webSocketClose(ws); }
}

// ===== the player's game on the server =====
// Holds the real character: every action the game sends runs the same rules (src/server/handlers.ts) here with the
// server's dice and clock, and the answer carries what changed. What is valuable (level, gold, items, resources,
// buildings, diamonds, VIP...) is written ONLY here; the game's own save can only bring the harmless fields below.
/** actions only the server itself may run (the map room's pay) — refused when a game sends them */
const ROOM_ONLY = new Set(['wbKill', 'tdPay', 'tdScrollUse']);
/** 🌙 actions that mean the hero is playing again (they end an offline trip first) */
const OFF_STOP = new Set(['kill', 'spawn', 'spawns', 'pickup', 'enterMap', 'gather', 'collect', 'foxHunt', 'dungeonStart', 'dungeonClear', 'mirror']);
const MARKET = new Set(['marketList', 'marketCancel', 'marketBrowse', 'marketBuy', 'marketHistory', 'marketMine']);
/** actions that change the guild itself: run by the guild's own object on the one shared copy (all members see it) */
const GUILD_ACTS = new Set(['guildSync', 'guildUpgrade', 'guildCollect', 'guildFlag', 'guildRole', 'guildKick', 'guildShop', 'guildInvite', 'donate', 'houseBuild', 'houseRepair', 'bldRepair', 'hireGuard', 'dismissGuard', 'defBuild', 'defUpgrade', 'defRepair', 'defRemove', 'seasonClaim', 'raidStart', 'raidEnd', 'warStart', 'warSync', 'warHit', 'warKill', 'warEnd', 'warDone', 'foeSync', 'foeHit', 'foeKill']);
const GUILD_CAP = GUILD_MAX;   // members of a real guild (the village has GUILD_MAX house plots)
/** the CBT gift (src/systems/cbtGift.ts): only the server hands it out */
const CBT = new Set(['cbtClaim']);
/** the costly, rarely repeated actions saved the moment they are done (not 30 s later): a server update in between cannot undo them */
const SAVE_NOW = new Set(['xmasGive', 'tdEnter', 'tdBuy', 'tdBox', 'tdScroll', 'forge', 'upgradeItem', 'upgMove', 'gearFuse', 'wpnConvert', 'classTicket', 'mailClaim', 'mailClaimAll', 'buyDiamond', 'fuse', 'dismantle', 'sell']);
const CLIENT_KEYS = new Set(['pos', 'hp', 'mp', 'auto', 'music', 'sfx', 'mapPos', 'map', 'dayTime', 'playTime', 'introSeen', 'outfit', 'prevOutfit', 'look', 'pot', 'farm', 'aura', 'auraOff', 'tut', 'tutBase', 'useTier', 'uiOpt', 'name', 'lootOpt', 'wingOn', 'supHide', 'supWall']);   // (👑 supporter opt-ins: looks only)
type St = Record<string, unknown>;
interface DOStore { setAlarm(t: number): Promise<void>; getAlarm(): Promise<number | null> }
export class Player {
  /** ⚔ (set just before an enterMap into the Golden Temple) the back office has it closed */
  arenaClosed = false;
  st: St | null = null; mem: Mem = newMem(); goalSend: { kind: string; n: number }[] = []; rev = 0; at = 0; dirty = false; loaded = false; id = '';
  constructor(private state: DOState & { storage: DOStore }, private env: Env) { autoPong(state); }
  loadT = 0;
  private async load(id: string) {
    if (this.loaded && (await wipeAt(this.env)) > this.loadT) { this.loaded = false; this.st = null; this.dirty = false; this.mem = newMem(); }   // (🧹 wiped since this copy was read: read the new one)
    if (this.loaded) return; this.id = id; this.loadT = Date.now();
    const row = await this.env.DB.prepare('SELECT rev, at, data FROM saves WHERE id = ?').bind(id).first<{ rev: number; at: number; data: string }>();
    if (row) { this.st = JSON.parse(row.data); this.rev = row.rev; this.at = row.at; }
    // ⚜ (director 4 Dec: GOD pulled back from everyone but the admin) — every load, so a piece can never come back in
    if (this.st && !(this.env.ADMINS ?? '').split(',').includes(id)) {
      const { gone, gold } = pullGodPay(this.st as unknown as GameState);
      if (gone.length) { this.dirty = true; try { await flag(this.env, id, 'godPull', `${gone.join(', ')} → ${gold.toLocaleString()} gold`); } catch { /* the note only */ } }
      if (grantComp(this.st as unknown as GameState)) this.dirty = true;
    }
    // ✦ (4 Dec) the old per-item awakenings → the character's slots (once: no piece keeps a stage after it)
    if (this.st) { const n = dvToSlots(this.st as unknown as GameState); if (n) { this.dirty = true; try { await flag(this.env, id, 'dvSlots', `refunded ${n} stages`); } catch { /* the note only */ } } }
    this.loaded = true;
  }
  private async persist() {
    if (!this.dirty || !this.st) return;
    if ((await wipeAt(this.env)) > this.loadT) { this.loaded = false; this.st = null; this.dirty = false; return; }   // (🧹 never write a copy from before the wipe over it)
    if (this.state.getWebSockets().length) (this.st as { lastOn?: number }).lastOn = Date.now();   // (💌 when this hero last PLAYED — a save merged with no game open doesn't count)
    const data = JSON.stringify(this.st), now = Date.now(); this.rev++; this.at = now; this.dirty = false;
    await this.env.DB.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET rev = excluded.rev, at = excluded.at, size = excluded.size, data = excluded.data').bind(this.id, this.rev, now, data.length, data).run();
  }
  // ---- the money ledger (back office 💰): what each action changed in gold / diamonds / resources, added up by source in
  // memory and written to D1 `econ` (one row per day × player × source) at most every 5 minutes and when the game closes ----
  econQ = new Map<string, number[]>(); econT = Date.now();
  private eSnap(): number[] | null { const s = this.st as { gold?: number; diamonds?: number; res?: { wood?: number; stone?: number; food?: number } } | null; return s ? [Number(s.gold) || 0, Number(s.diamonds) || 0, Number(s.res?.wood) || 0, Number(s.res?.stone) || 0, Number(s.res?.food) || 0] : null; }
  private eAdd(src: string, b: number[] | null) {
    const a = this.eSnap(); if (!a || !b) return;
    const dg = a[0] - b[0], dd = a[1] - b[1], dw = a[2] - b[2], ds = a[3] - b[3], df = a[4] - b[4];
    if (!dg && !dd && !dw && !ds && !df) return;
    const k = src.slice(0, 24), q = this.econQ.get(k) ?? [0, 0, 0, 0, 0, 0, 0, 0];   // gold in, gold out, 💎 in, 💎 out, wood, stone, food (net), times
    if (dg > 0) q[0] += dg; else q[1] -= dg; if (dd > 0) q[2] += dd; else q[3] -= dd; q[4] += dw; q[5] += ds; q[6] += df; q[7]++;
    this.econQ.set(k, q);
  }
  private async eFlush(force = false) {
    if (!this.econQ.size || !this.id || (!force && Date.now() - this.econT < 300000)) return;
    const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10), rows = [...this.econQ]; this.econQ.clear(); this.econT = Date.now();   // (the day in Thailand)
    try {
      await this.env.DB.batch(rows.map(([src, q]) => this.env.DB.prepare('INSERT INTO econ (day, id, src, g_in, g_out, d_in, d_out, wood, stone, food, n) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(day, id, src) DO UPDATE SET g_in = g_in + excluded.g_in, g_out = g_out + excluded.g_out, d_in = d_in + excluded.d_in, d_out = d_out + excluded.d_out, wood = wood + excluded.wood, stone = stone + excluded.stone, food = food + excluded.food, n = n + excluded.n').bind(day, this.id, src, ...q.map(Math.round))));
    } catch { /* the database is busy: these minutes are not in the ledger */ }
  }
  /** (player report 19 Nov: kills unpaid) refused kills by reason — a back-office flag when one hero gets many (10 min apart) */
  kr: Record<string, number> = {}; krN = 0; krT = 0;
  private async killNote(why?: string) {
    this.krN++; if (why) this.kr[why] = (this.kr[why] ?? 0) + 1;
    const bad = Object.values(this.kr).reduce((a, b) => a + b, 0), now = Date.now();
    if (now - this.krT < 600000 || this.krN < 20) return;
    const line = `${bad}/${this.krN} ${JSON.stringify(this.kr)}`; this.kr = {}; this.krN = 0; this.krT = now;   // (reset BEFORE writing: other kills run while the database answers — 20 Nov: one report became ten lines)
    if (bad >= 10) await flag(this.env, this.id, 'killRefused', line);
  }
  /** 🌙 a trip that ended → one row in off_log (the back office shows it on the player's page) */
  private offLog(o: { at?: number } | undefined, r: OffResult, how: string) {
    const lv = Number(this.st?.level) || 0, { items, ...rest } = r;
    const res = JSON.stringify({ ...rest, lv, items: (items ?? []).slice(0, 12).map(i => ({ id: i.id, qty: i.qty, rar: i.rar })) });
    void this.env.DB.prepare('INSERT INTO off_log (id, at, start, how, res) VALUES (?1, ?2, ?3, ?4, ?5)').bind(this.id, Date.now(), Number(o?.at) || 0, how, res).run().catch(() => null);
  }
  private async later() { this.dirty = true; if (!(await this.state.storage.getAlarm())) await this.state.storage.setAlarm(Date.now() + 30000); }   // (written at most every 30 s, and when the game closes)
  async alarm() { await this.persist(); await this.eFlush(); }
  /** run one action with the server's dice and clock; the answer + the top-level fields it changed */
  private run(name: string, args: unknown) {
    const st = this.st!, fn = (handlers as unknown as Record<string, (s: unknown, a: unknown, c: unknown) => unknown>)[name];
    if (!fn) return { r: { refused: 'action' }, own: {} };
    // the test buttons (free VIP / diamonds / levels / kits / unlock-all) work only for the admin accounts (server/cf.json)
    if ((name === 'dev' || name === 'devTest') && !(this.env.ADMINS ?? '').split(',').includes(this.id)) return { r: { refused: 'dev' }, own: {} };
    if (name === 'enterMap' && isArena(Number((args as { n?: number })?.n)) && !isRelax(Number((args as { n?: number })?.n)) && this.arenaClosed) return { r: { refused: 'closed' }, own: {} };   // (⚔ the Golden Temple: only while the admin has it open — checked just before, run() is not async)
    if (!(this.env.ADMINS ?? '').split(',').includes(this.id)) delete st.tdUnlockAll;
    // (going home — enterMap 0, also sent when the trip starts on a monster map and the hero recalls — is not playing again)
    if ((st as { off?: { end?: number } }).off?.end && OFF_STOP.has(name) && !(name === 'enterMap' && !Number((args as { n?: number } | null)?.n))) {
      const o0 = (st as { off?: { at?: number } }).off, res = offSettle(st as unknown as GameState, Date.now());
      if (res) this.offLog(o0, res, name);
      if (res) { const own: St = { off: null }; for (const k of Object.keys(st)) if (!CLIENT_KEYS.has(k)) own[k] = st[k]; this.dirty = true; this.send({ t: 'offres', res, own }); }   // (the whole valuable state: the trip changed gold / EXP / bag / resources before this action's own diff)
    }   // (🌙 playing again ends the offline trip: never both at once)
    const before = new Map<string, string>(); for (const k of Object.keys(st)) if (!CLIENT_KEYS.has(k)) before.set(k, JSON.stringify(st[k]));
    useMem(this.mem);
    const realG = (st as { guildId?: string }).guildId ? st.guild : undefined;
    const admin = (this.env.ADMINS ?? '').split(',').includes(this.id);
    const off0 = name === 'offStop' ? (st as { off?: { at?: number } }).off : undefined;
    const uid0 = Number((st as { nextUid?: number }).nextUid) || 0;
    let r: unknown; try { r = fn(st, args ?? {}, { now: Date.now(), rnd: Math.random, admin }); } catch (e) { r = { refused: 'error', detail: String(e).slice(0, 120) }; }
    // 🛡 the VIP dismantle setting, whatever brought the gear in (src/systems/inventory.ts disNet — Prx 29 Nov)
    if (!DIS_NET_SKIP.has(name) && r && typeof r === 'object' && !('refused' in r)) { const dn = disNet(st as unknown as GameState, uid0); if (dn.n) (r as { disNet?: unknown }).disNet = dn; const sn = sellBag(st as unknown as GameState, Date.now(), uid0); if (sn.n) (r as { sellNet?: unknown }).sellNet = sn; }   // (💰 the VIP sell setting too — director 13 Dec)
    { // 🛡 a safety net: an action that leaves gold / diamonds / resources / level broken (junk numbers from a hacked game) is undone
      const v = st as { gold?: unknown; diamonds?: unknown; level?: unknown; res?: Record<string, unknown> }, ok = (x: unknown, opt = false) => (opt && x === undefined) || (typeof x === 'number' && Number.isFinite(x) && x >= 0);
      if (!ok(v.gold) || !ok(v.diamonds, true) || !ok(v.level) || !['wood', 'stone', 'food'].every(k => ok(v.res?.[k]))) {
        for (const [k, j] of before) st[k] = JSON.parse(j); for (const k of Object.keys(st)) if (!CLIENT_KEYS.has(k) && !before.has(k)) delete st[k];
        void flag(this.env, this.id, 'badNumbers', `${name} ${JSON.stringify(args ?? {}).slice(0, 160)}`);
        r = { refused: 'bad' };
      }
    }
    if (off0 && r && typeof r === 'object' && !('refused' in r)) this.offLog(off0, r as OffResult, (args as { back?: unknown } | null)?.back ? 'back' : 'stop');
    if (realG !== undefined) {   // a real guild changes only through its own object — but goal progress (kills, ore...) is sent there
      const nowG = st.guild as { goals?: { list?: { kind: string; have: number }[] } } | undefined, oldL = (realG as typeof nowG)?.goals?.list ?? [];
      const ups = (nowG?.goals?.list ?? []).map(q => ({ kind: q.kind, n: q.have - (oldL.find(o => o.kind === q.kind)?.have ?? q.have) })).filter(d => d.n > 0);
      st.guild = realG;
      if (ups.length) this.goalSend = [...this.goalSend, ...ups];
    }
    const own: St = {}; for (const k of Object.keys(st)) if (!CLIENT_KEYS.has(k) && before.get(k) !== JSON.stringify(st[k])) own[k] = st[k];
    return { r, own };
  }
  private send(o: unknown) { const t = JSON.stringify(o); for (const w of this.state.getWebSockets()) { try { w.send(t); } catch { /* closing */ } } }
  private snap() { const b = new Map<string, string>(); for (const k of Object.keys(this.st!)) if (!CLIENT_KEYS.has(k)) b.set(k, JSON.stringify(this.st![k])); return b; }
  private diff(b: Map<string, string>) { const own: St = {}; for (const k of Object.keys(this.st!)) if (!CLIENT_KEYS.has(k) && b.get(k) !== JSON.stringify(this.st![k])) own[k] = this.st![k]; return own; }
  private gstub(gid: string) { return this.env.GUILD.get(this.env.GUILD.idFromName(gid)); }
  /** an action on the shared guild: the guild's object runs it with this character, sends back both */
  private async guildAct(gid: string, name: string, args: unknown): Promise<{ r: unknown; own: St }> {
    const b = this.snap(), player: St = { ...this.st! }; delete player.guild;
    const res = await (await this.gstub(gid).fetch(new Request('https://g/act', { method: 'POST', body: JSON.stringify({ pid: this.id, name, args, player }) }))).json() as { r: unknown; player?: St; guild?: St | null };
    if (res.player) for (const [k, v] of Object.entries(res.player)) if (!CLIENT_KEYS.has(k) && k !== 'guild' && k !== 'guildId') this.st![k] = v;
    if (res.guild === null) { delete this.st!.guild; delete this.st!.guildId; } else if (res.guild) this.st!.guild = res.guild;
    return { r: res.r, own: this.diff(b) };
  }
  /** 🏘 the central buildings and the next raid, for the game */
  private async townView(fresh = false) {
    const t = await townInfo(this.env, fresh), now = Date.now();
    return { now, plan: t.plan, rows: t.rows.map(r => { let d: Record<string, { n: string; p: number }> = {}; try { d = JSON.parse((r as { donors?: string | null }).donors || '{}'); } catch { d = {}; }
      return { bid: r.bid, broken: r.broken && !isRepaired(r, now) ? 1 : 0, at: r.at, need: r.need, prog: repairProgress(r, now), top: Object.values(d).sort((a, b) => b.p - a.p).slice(0, 10) }; }) };
  }
  /** 🙏 give resources / gold to repair a broken central building (anyone, any amount; full bar = usable again) */
  // ---------------------------------------------------------------- 🤝 invite a friend (src/systems/refer.ts)
  private async refer(name: string, a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const DB = this.env.DB, st = this.st as unknown as GameState;
    if (name === 'refUse') {
      if (!REF_ON) return { r: { refused: 'closed' }, own: {} };   // (🤝 switched off — director 26 Nov)
      const code = String(a.code ?? '').trim().toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 8); if (code.length !== 8) return { r: { refused: 'code' }, own: {} };
      if (await DB.prepare('SELECT 1 AS x FROM referrals WHERE invitee = ?').bind(this.id).first()) return { r: { refused: 'used' }, own: {} };
      const me = await DB.prepare('SELECT created, ip_hash FROM accounts WHERE id = ?').bind(this.id).first<{ created: number; ip_hash: string | null }>();
      if (!me || Date.now() - me.created > REF_DAYS * 86400000 || st.level >= 10) return { r: { refused: 'late' }, own: {} };
      const inv = await DB.prepare("SELECT id, ip_hash, name FROM accounts WHERE id LIKE ? AND banned = 0 LIMIT 2").bind(code.toLowerCase() + '%').all<{ id: string; ip_hash: string | null; name: string | null }>();
      const f = inv.results?.length === 1 ? inv.results[0] : null;
      if (!f || f.id === this.id) return { r: { refused: 'code' }, own: {} };
      // (director 11 Dec: "same Wi-Fi is fine, no conditions — pumping is allowed": the same-network checks are gone)
      await DB.prepare('INSERT INTO referrals (invitee, inviter, at) VALUES (?, ?, ?)').bind(this.id, f.id, Date.now()).run();
      await this.refCheck();
      return { r: { ok: true, name: f.name ?? '' }, own: {} };
    }
    const mine = await DB.prepare("SELECT r.lv10, r.lv30, a.name, CAST(json_extract(s.data, '$.level') AS INTEGER) AS lv FROM referrals r LEFT JOIN accounts a ON a.id = r.invitee LEFT JOIN saves s ON s.id = r.invitee WHERE r.inviter = ? ORDER BY r.at DESC LIMIT 50").bind(this.id).all<{ lv10: number; lv30: number; name: string | null; lv: number | null }>();
    const used = await DB.prepare('SELECT inviter FROM referrals WHERE invitee = ?').bind(this.id).first<{ inviter: string }>();
    const me = await DB.prepare('SELECT created FROM accounts WHERE id = ?').bind(this.id).first<{ created: number }>();
    return { r: { code: refCode(this.id), friends: mine.results ?? [], used: !!used, canUse: !used && !!me && Date.now() - me.created < REF_DAYS * 86400000 && st.level < 10 }, own: {} };
  }
  /** (every couple of minutes) pay what this player's referral has earned — 🤝 (director 9 Dec) at the friend's Lv15 / 25 / 35
   *  both the friend and the inviter get the step's reward (bits in referrals.lv10 = the friend paid, lv30 = the inviter paid) */
  private async refCheck() {
    const st = this.st as unknown as GameState | null; if (!REF_ON || !st || st.level < REF_STEPS[0].lv) return;   // (🤝 switched off: no more rewards)
    const DB = this.env.DB, r = await DB.prepare('SELECT inviter, lv10, lv30 FROM referrals WHERE invitee = ?').bind(this.id).first<{ inviter: string; lv10: number; lv30: number }>(); if (!r) return;
    const due = REF_STEPS.map((x, i) => i).filter(i => st.level >= REF_STEPS[i].lv && (!(r.lv10 & stepBit(i)) || !(r.lv30 & stepBit(i)))); if (!due.length) return;
    // a real player only: REF_KILLS monster kills counted by the server; the diamonds step also an account REF_AGE old
    // (alts carried up by a high-level friend in half an hour do not pass)
    const acc = await DB.prepare('SELECT created FROM accounts WHERE id = ?').bind(this.id).first<{ created: number }>();
    const kills = (await DB.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM econ WHERE id = ? AND src = 'kill'").bind(this.id).first<{ n: number }>())?.n ?? 0;
    if (!acc || kills < REF_KILLS) return;   // (REF_KILLS = 0 since 11 Dec: no conditions)
    for (const i of due) {
      if (REF_STEPS[i].give === 'dia' && Date.now() - acc.created < REF_AGE) continue;
      if (!(r.lv10 & stepBit(i))) {   // the friend (this hero)
        const b = this.snap(), got = refStep(st as unknown as Parameters<typeof refStep>[0], i);
        r.lv10 |= stepBit(i); await DB.prepare('UPDATE referrals SET lv10 = ? WHERE invitee = ?').bind(r.lv10, this.id).run();
        this.dirty = true; await this.persist();
        await flag(this.env, this.id, 'refer', `invited, step Lv${REF_STEPS[i].lv}: ${got.join(',') || 'owned'}`);
        this.send({ t: 'note', own: this.diff(b), text: `🤝 ถึง Lv${REF_STEPS[i].lv} (เข้าเกมด้วยลิงก์เพื่อน) ได้ ${refStepText(i, got)}` });
      }
      if (!(r.lv30 & stepBit(i))) {   // the inviter (another hero's object; at most REF_MAX friends pay diamonds)
        if (REF_STEPS[i].give === 'dia') {
          const n = (await DB.prepare('SELECT COUNT(*) AS n FROM referrals WHERE inviter = ? AND (lv30 & ?) > 0').bind(r.inviter, stepBit(i)).first<{ n: number }>())?.n ?? 0;
          if (n >= REF_MAX) continue;   // (REF_MAX = no limit since 11 Dec)
        }
        try {
          const res = await this.env.PLAYER.get(this.env.PLAYER.idFromName(r.inviter)).fetch(new Request('https://p/refpay?id=' + r.inviter, { method: 'POST', body: JSON.stringify({ name: st.name ?? '', step: i }) }));
          if (!res.ok) continue;
          r.lv30 |= stepBit(i); await DB.prepare('UPDATE referrals SET lv30 = ? WHERE invitee = ?').bind(r.lv30, this.id).run();
        } catch { /* next time */ }
      }
    }
  }
  private async townDonate(a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const bid = String(a.bid ?? '') as TownBld, st = this.st as unknown as GameState, now = Date.now();
    if (!(TOWN_BLDS as readonly string[]).includes(bid)) return { r: { refused: 'bld' }, own: {} };
    const t = await townInfo(this.env, true), row = t.rows.find(r => r.bid === bid);
    if (!row || isRepaired(row, now)) return { r: { refused: 'fine' }, own: {} };
    const want = (k: 'wood' | 'stone' | 'food') => Math.max(0, Math.min(Math.floor(Number(a[k]) || 0), Math.floor(st.res[k] ?? 0)));
    const g = { wood: want('wood'), stone: want('stone'), food: want('food'), gold: Math.max(0, Math.min(Math.floor(Number(a.gold) || 0), Math.floor(st.gold))) };
    const pts = repairPoints(g); if (!pts) return { r: { refused: 'none' }, own: {} };
    const b = this.snap(); st.res.wood -= g.wood; st.res.stone -= g.stone; st.res.food -= g.food; st.gold -= g.gold;
    let d: Record<string, { n: string; p: number }> = {}; try { d = JSON.parse((row as { donors?: string | null }).donors || '{}'); } catch { d = {}; }
    d[this.id] = { n: st.name || 'ผู้เล่น', p: (d[this.id]?.p ?? 0) + pts };
    const keep = Object.fromEntries(Object.entries(d).sort((x, y) => y[1].p - x[1].p).slice(0, 30));
    await this.env.DB.prepare('UPDATE town SET donated = donated + ?, donors = ? WHERE bid = ?').bind(pts, JSON.stringify(keep), bid).run();
    const after = { ...row, donated: row.donated + pts }, fixed = isRepaired(after, now);
    if (fixed) {
      await this.env.DB.prepare('UPDATE town SET broken = 0 WHERE bid = ?').bind(bid).run();
      const text = `🙏 ${st.name || 'ผู้เล่น'} เติมหลอดซ่อมจนเต็ม — ${TOWN_NAME[bid]} กลับมาใช้ได้แล้ว!`;
      this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/say', { method: 'POST', body: JSON.stringify({ text }) })).catch(() => undefined));
    }
    await townInfo(this.env, true);
    return { r: { ok: true, pts, fixed, view: await this.townView() }, own: this.diff(b) };
  }
  /** 👥 a new character (its name unique across the whole server) / play another one (the name others see follows it) */
  private async chars(name: string, a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const DB = this.env.DB, st = this.st as unknown as GameState, b = this.snap();
    { const acc = await DB.prepare('SELECT name FROM accounts WHERE id = ?').bind(this.id).first<{ name: string | null }>(); if (acc?.name) st.name = acc.name; else return { r: { refused: 'noname' }, own: {} }; }   // (the account's name is the truth for the character being played; a guest without a name sets one first)
    if (name === 'charCreate') {
      const n = cleanName(a.name); if (!n) return { r: { refused: 'name' }, own: {} };
      const k = n.toLowerCase();
      if (charList(st).some(c => c.name.toLowerCase() === k) || await DB.prepare('SELECT 1 AS x FROM accounts WHERE name_key = ? AND id <> ? UNION ALL SELECT 1 AS x FROM char_names WHERE name_key = ? AND id <> ?').bind(k, this.id, k, this.id).first()) return { r: { refused: 'taken' }, own: {} };
      // (every character's name is kept for this account — nobody can take one while another character is being played)
      for (const c of charList(st)) if (c.name) await DB.prepare('INSERT OR IGNORE INTO char_names (name_key, id, slot, name) VALUES (?, ?, ?, ?)').bind(c.name.toLowerCase(), this.id, c.slot, c.name).run();
      const r = createChar(st, n); if ('refused' in r) return { r, own: {} };
      try { await DB.prepare('INSERT INTO char_names (name_key, id, slot, name) VALUES (?, ?, ?, ?)').bind(k, this.id, r.slot, n).run(); }
      catch { delete (st as unknown as { alts: Record<string, unknown> }).alts[String(r.slot)]; return { r: { refused: 'taken' }, own: {} }; }
      return { r: { ok: true, slot: r.slot }, own: this.diff(b) };
    }
    const r = switchChar(st, Number(a.slot)); if ('refused' in r) return { r, own: {} };
    try { await DB.prepare('UPDATE accounts SET name = ?, name_key = ? WHERE id = ?').bind(st.name || null, st.name ? st.name.toLowerCase() : null, this.id).run(); } catch { /* (a clash: the old name stays shown until the next switch) */ }
    return { r: { ok: true, st: this.st }, own: this.diff(b) };   // (the game takes the whole state and starts over in the village)
  }
  /** found / find / join / leave a real guild */
  private async guildMeta(name: string, a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const DB = this.env.DB, now = Date.now(), b = this.snap(), st = this.st as St & { guild?: St & { id: string; name: string; members: { id: string; name: string }[] }; guildId?: string; name?: string };
    if (name === 'guildBrowse') {
      const rows = (await DB.prepare('SELECT id, name, leader, members, hall FROM guilds WHERE members < ? ORDER BY members DESC, at DESC LIMIT 20').bind(GUILD_CAP).all<{ id: string; name: string; leader: string; members: number; hall: number }>()).results;
      return { r: { list: rows }, own: {} };
    }
    if (name === 'guildCreate') {
      if (st.guild) return { r: { refused: 'member' }, own: {} };
      if (!cleanName(String(a.name ?? '').replace(/\s+/g, '_'))) return { r: { refused: 'name' }, own: {} };   // (the player-name filter)
      const out = this.run('guildCreate', a); const g = st.guild as unknown as { id: string; name: string; members: { id: string }[] } | undefined; if (!g || (out.r as { refused?: string })?.refused) return out;
      for (const mm of g.members) if (mm.id === 'me') mm.id = this.id;
      try { await DB.prepare('INSERT INTO guilds (id, name, name_key, leader, members, hall, at) VALUES (?, ?, ?, ?, 1, 1, ?)').bind(g.id, g.name, g.name.toLowerCase(), String(st.name ?? ''), now).run(); }
      catch { delete st.guild; return { r: { refused: 'taken' }, own: this.diff(b) }; }   // (another guild has that name)
      const view = await (await this.gstub(g.id).fetch(new Request('https://g/init', { method: 'POST', body: JSON.stringify({ g, pid: this.id }) }))).json() as St;
      st.guild = view as never; st.guildId = g.id;
      return { r: out.r, own: this.diff(b) };
    }
    if (name === 'guildJoinReal') {
      if (st.guild) return { r: { refused: 'member' }, own: {} };
      if (Number(st.level) < 20) return { r: { refused: 'level' }, own: {} };
      const id = String(a.id ?? ''); if (!/^[a-z0-9]{1,24}$/.test(id)) return { r: { refused: 'target' }, own: {} };
      const res = await (await this.gstub(id).fetch(new Request('https://g/join', { method: 'POST', body: JSON.stringify({ pid: this.id, name: st.name ?? 'ผู้เล่น', cls: st.cls, lv: st.level }) }))).json() as { refused?: string; guild?: St };
      if (res.refused || !res.guild) return { r: { refused: res.refused ?? 'target' }, own: {} };
      st.guild = res.guild as never; st.guildId = id;
      return { r: { ok: true }, own: this.diff(b) };
    }
    if (name === 'guildLeave') {
      if (!st.guild) return { r: { refused: 'guild' }, own: {} };
      if (st.guildId) await this.gstub(st.guildId).fetch(new Request('https://g/leave', { method: 'POST', body: JSON.stringify({ pid: this.id }) }));
      delete st.guild; delete st.guildId;
      return { r: { ok: true }, own: this.diff(b) };
    }
    return { r: { refused: 'action' }, own: {} };
  }
  /** what the market owes this player: gold for sold listings, items back from expired ones */
  private async claim(): Promise<{ own: St; text: string }> {
    if (!this.st) return { own: {}, text: '' };
    const DB = this.env.DB, now = Date.now(), b = this.snap(), st = this.st as St & { myListings?: Listing[]; gold: number };
    const paid = (await DB.prepare('SELECT listing, gold FROM market_pay WHERE seller = ? AND done = 0').bind(this.id).all<{ listing: string; gold: number }>()).results;
    // (Hyaii 29 Nov: a 1.36M sale marked paid, the gold never seen) the gold is SAVED first, then the market marks it paid — it
    //  used to mark first and save up to 30 s later, so a server restart (an update) in between lost the sale. Paid listings
    //  are remembered on the hero (mpPaid), so a restart between the two steps can never pay the same sale twice.
    let gold = 0; const sold: string[] = [], had = new Set((st as { mpPaid?: string[] }).mpPaid ?? []);
    for (const p of paid) { sold.push(p.listing); if (!had.has(p.listing)) { gold += p.gold; had.add(p.listing); } }
    if (gold) { const eb = this.eSnap(); st.gold += gold; st.myListings = (st.myListings ?? []).filter(l => !sold.includes(l.id)); this.eAdd('marketSold', eb); }
    if (sold.length) {
      (st as { mpPaid?: string[] }).mpPaid = [...had].slice(-300);
      this.dirty = true; await this.persist(); await this.eFlush(true);
      for (const id of sold) await DB.prepare('UPDATE market_pay SET done = 1 WHERE listing = ?').bind(id).run();
    }
    // (player report 17 Nov: two listings shown as "expired" forever, "cancel" did nothing — they had been sold and paid long
    //  ago, but the entries stayed in the player's list) anything of mine the market no longer holds as open leaves the list
    { const mine = st.myListings ?? [];
      if (mine.length) {
        const rows = (await DB.prepare("SELECT id, status FROM market WHERE seller = ? AND id IN (SELECT value FROM json_each(?))").bind(this.id, JSON.stringify(mine.map(l => l.id))).all<{ id: string; status: string }>()).results;
        const gone = new Set(rows.filter(r => r.status !== 'open').map(r => r.id));
        if (gone.size) st.myListings = mine.filter(l => !gone.has(l.id));
      } }
    const late = (await DB.prepare("SELECT id FROM market WHERE seller = ? AND status = 'open' AND until < ?").bind(this.id, now).all<{ id: string }>()).results;
    let back = 0;
    for (const l of late) {
      useMem(this.mem); const ok = (handlers as unknown as { marketCancel(s: unknown, a: { id: string }): boolean }).marketCancel(st, { id: l.id });
      if (ok) { back++; await DB.prepare("UPDATE market SET status = 'expired' WHERE id = ?").bind(l.id).run(); }
    }
    const tt = await this.tLock(() => this.tCollect());   // 🤝 finished / called-off trades
    const own = this.diff(b); if (Object.keys(own).length) await this.later();
    return { own, text: [...tt, gold ? `🏪 ขายของในตลาดได้ ${sold.length} ชิ้น +${gold.toLocaleString()} 💰` : '', back ? `🏪 ของหมดเวลาขาย ${back} ชิ้น คืนเข้ากระเป๋าแล้ว` : ''].filter(Boolean).join(' • ') };
  }
  /** the players' market (shared by everyone, in the database) */
  /** 🎁 a kill that would find Secret Boxes gets them only while the whole server's allowance for today lasts (100-200 a day,
   *  director 23 Nov) — one atomic step in D1, so two players can never go past it */
  /** 🍀 the lucky set of the 3 days (systems/luckySet.ts): a dungeon clear drew it — the first in D1 for this 3-day slot wins a
   *  full 3-piece set (mailed), rests 15 days; everyone hears it in world chat */
  private async luckyGrant(out: { r: unknown; own: St }) {
    const r = out.r as { luckyWant?: string; lucky?: { set: string; rar: number } } | null, set = r?.luckyWant; if (!r || !set) return;
    delete r.luckyWant;
    const st = this.st as unknown as GameState & { luckyAt?: number; mail?: unknown[] }, now = Date.now();
    if (!st || !SETS[set] || !luckyReady(st, now)) return;
    const row = await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO NOTHING RETURNING v").bind('lucky_set:' + luckySlot(now), this.id, now).first<{ v: string }>().catch(() => null);
    if (!row) return;   // (someone has it already this time)
    const rar = luckyRar(Math.random), loot = luckyPieces(Math.random, rar, (st as { cls?: string }).cls, set);
    if (!addLootMail(st, { from: '🍀 โชคดีจากดันเจี้ยน', title: `${SETS[set].name} 1 ชิ้น!`, text: 'โชคดีมาก! คุณได้ชิ้นเซ็ตจากดันเจี้ยน — รับของได้เลย' }, loot, now)) return;
    st.luckyAt = now; (st as { luckyUntil?: number }).luckyUntil = luckyRestEnd(now, Math.random); r.lucky = { set, rar }; out.own.mail = st.mail as never; this.dirty = true;
    await flag(this.env, this.id, 'lucky:' + rar, `${set} x1 (slot ${luckySlot(now)})`);
    const name = String((st as { name?: string }).name ?? 'ผู้เล่น'), tier = rar >= 5 ? 'SL' : rar >= 4 ? 'Legend' : 'Super Rare';
    this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/say', { method: 'POST', body: JSON.stringify({ text: `🍀 ${name} โชคดี! ได้ชิ้น ${SETS[set].name} ระดับ ${tier} จากดันเจี้ยน` }) })).catch(() => undefined));
    await this.later();
  }
  /** 🌈 SSL (systems/divine.ts): a divine boss drew one — D1 hands out one of the whole server's few this week (spread over
   *  the week: sslAllowed); the piece goes to the mailbox (a full bag never loses it); everyone hears it in world chat */
  private async sslGrant(out: { r: unknown; own: St }) {
    const r = out.r as { sslTry?: number; ssl?: { id: string; set?: string } } | null, n = Number(r?.sslTry) || 0; if (r) delete r.sslTry;
    const st = this.st as unknown as GameState | null, now = Date.now(); if (!r || !n || !st || sslWeekLeft(st, now) <= 0) return;
    const k = 'ssl_week:' + weekId(now), cap = Math.min(SSL_SERVER_WEEK, sslAllowed(now));   // (12 a week since 9 Dec — divine.ts sslWeekCap)
    const row = await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, '1', ?2) ON CONFLICT(k) DO UPDATE SET v = CAST(kv.v AS INTEGER) + 1, at = ?2 WHERE CAST(kv.v AS INTEGER) + 1 <= ?3 RETURNING v").bind(k, now, cap).first<{ v: string }>().catch(() => null);
    if (!row || Number(row.v) > cap) return;   // (the week's pieces so far are all out)
    const lsets = Object.values(LAND_SET), set = !setBlocked(st, now) && Math.random() < SSL_SET ? lsets[Math.floor(Math.random() * lsets.length) % lsets.length] : undefined;
    const slot = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length) % GEAR_SLOTS.length], b = pickBase(Math.random, 5, st.cls, slot), g = makeGear(Math.random, b.id, SSL);
    const mob = n < 510 || n > 540;   // (🌈 director 11 Dec: a common monster's SSL — Player.act 'kill')
    if (!addLootMail(st, { from: mob ? '🌈 มอนสเตอร์' : '🌈 แดนเทพ', title: `SSL! ${b.name}`, text: 'ของระดับ SSL — หายากที่สุดในเกม ทั้งเซิร์ฟออกเพียงไม่กี่ชิ้นต่อสัปดาห์' }, [{ id: b.id, qty: 1, rar: g.rar, aff: g.aff, ...(set ? { set } : {}) }], now)) { await this.env.DB.prepare('UPDATE kv SET v = CAST(v AS INTEGER) - 1, at = ?2 WHERE k = ?1 AND CAST(v AS INTEGER) > 0').bind(k, now).run().catch(() => null); return; }   // (no letter: the week's count back)
    sslTake(st, now); r.ssl = { id: b.id, ...(set ? { set } : {}) }; out.own.mail = (st as { mail?: unknown }).mail as never; this.dirty = true;
    await flag(this.env, this.id, 'ssl', `${b.id}${set ? ' set ' + set : ''} map ${n} (week ${row.v}/${cap})`);
    const name = String((st as { name?: string }).name ?? 'ผู้เล่น');
    this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/say', { method: 'POST', body: JSON.stringify({ text: `🌈 ${name} ได้ของระดับ SSL — ${b.name}${set ? ' (' + SETS[set].name + ')' : ''}! หายากที่สุดในเกม` }) })).catch(() => undefined));
    await this.later();
  }
  private async sboxGrant(out: { r: unknown; own: St }) {
    const r = out.r as { sboxWant?: number; sbox?: number } | null, want = Math.max(0, Math.min(5, Math.floor(r?.sboxWant ?? 0))); if (!r || !want || !this.st) return;
    delete r.sboxWant;
    { const st = this.st as unknown as GameState; if (!countItem(st, SBOX) && st.inventory.length >= invSize(st)) return; }   // (no room: not counted against today)
    const day = dayKey(Date.now()), cap = sboxCapNow(day, Date.now()), k = 'sbox_day:' + day;   // (so far today: spread hour by hour)
    const row = await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = CAST(kv.v AS INTEGER) + ?2, at = ?3 WHERE CAST(kv.v AS INTEGER) + ?2 <= ?4 RETURNING v").bind(k, String(want), Date.now(), cap).first<{ v: string }>().catch(() => null);
    if (!row || Number(row.v) > cap) return;   // (today's boxes are all found)
    if (!addItem(this.st as unknown as GameState, SBOX, want)) return;
    r.sbox = want; out.own.inventory = (this.st as { inventory?: unknown }).inventory; this.dirty = true; await this.later();
  }
  /** 💎 buy Secret Boxes, 10 diamonds each, no limit; they count toward the day's total (fewer drop that day) */
  private async sboxBuy(a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const st = this.st as unknown as GameState & { diamonds?: number }, n = Math.max(1, Math.min(SBOX_MAX, Math.floor(Number(a.n) || 1))), cost = n * SBOX_PRICE;
    if ((st.diamonds ?? 0) < cost) return { r: { refused: 'diamonds' }, own: {} };
    if (!countItem(st, SBOX) && st.inventory.length >= invSize(st)) return { r: { refused: 'bag' }, own: {} };
    const b = this.snap(), eb = this.eSnap(), now = Date.now();
    st.diamonds = (st.diamonds ?? 0) - cost; addItem(st, SBOX, n);
    await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = CAST(kv.v AS INTEGER) + ?2, at = ?3").bind('sbox_day:' + dayKey(now), String(n), now).run().catch(() => null);
    this.eAdd('sboxBuy', eb); await this.later();
    return { r: { ok: true, n, cost }, own: this.diff(b) };
  }
  /** 🎁 open Secret Boxes (systems/secretBox.ts): the server-wide count decides which hold a wing — one atomic step in D1 */
  private async sboxOpen(a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const st = this.st as unknown as GameState, n = Math.max(1, Math.min(SBOX_MAX, Math.floor(Number(a.n) || 1)));
    if (countItem(st, SBOX) < n) return { r: { refused: 'box' }, own: {} };
    if (st.inventory.length + 10 > invSize(st)) return { r: { refused: 'bag' }, own: {} };
    const b = this.snap(), eb = this.eSnap(), now = Date.now();
    removeItem(st, SBOX, n);
    const row = await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES ('sbox_n', ?1, ?2) ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + ?1, at = ?2 RETURNING v").bind(String(n), now).first<{ v: string }>();
    const total = Number(row?.v) || n, tiers = sboxMilestones(total - n, total), res = sboxGive(st, n, tiers, Math.random);
    for (const w of res.wings) {
      await flag(this.env, this.id, 'sbox:' + w.tier, `${w.id} at box #${total}`);
      const name = String((st as { name?: string }).name ?? 'ผู้เล่น'), wing = WING_BY_ID[w.id]?.name ?? w.id;   // (📢 announced to everyone at once, with an aura — director 23 Nov)
      this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/sboxnote', { method: 'POST', body: JSON.stringify({ name, wing, tier: w.tier }) })).catch(() => undefined));
    }
    this.eAdd('sboxOpen', eb); await this.later();
    return { r: { ok: true, ...res }, own: this.diff(b) };
  }
  /** 📣 open post-event boxes (systems/promoBox.ts): the server rolls; gear goes to the mailbox; an SL / a set is told to everyone */
  /** 🥚 (7 Dec bug: a refused buy left the server's egg SSL count one too high) the count = the egg-shop SSL really given (flags
   *  'ssl' … 'egg shop'); a count above that, untouched for 2 minutes (never a buy in progress), is put back */
  private async eggSslHeal() {
    const ek = `egg_ssl:${EGG_ID}`, now = Date.now();
    const c = await this.env.DB.prepare('SELECT CAST(v AS INTEGER) AS v, at FROM kv WHERE k = ?').bind(ek).first<{ v: number; at: number }>().catch(() => null);
    if (!c || c.v <= 0 || now - Number(c.at) < 120_000) return;
    const g = await this.env.DB.prepare("SELECT COUNT(*) AS n FROM flags WHERE what = 'ssl' AND detail LIKE '% egg shop %' AND at >= ?").bind(EGG_START).first<{ n: number }>().catch(() => null);
    if (g && c.v > g.n) { await this.env.DB.prepare('UPDATE kv SET v = ?, at = ? WHERE k = ? AND at = ?').bind(String(g.n), now, ek, c.at).run().catch(() => null); await flag(this.env, this.id, 'egg:sslHeal', `${c.v} → ${g.n}`); }
  }
  /** 🥚 the egg event as this hero sees it (systems/eggEvent.ts) */
  private async eggInfo(): Promise<{ r: unknown; own: St }> {
    await eggState(this.env); await this.eggSslHeal(); const st = this.st as unknown as GameState, now = Date.now(), b = this.snap();
    const me = eggOpen(now) || (st as { eggEv?: { ev: number } }).eggEv?.ev === EGG_ID ? eggMe(st, now) : null;
    const sl = await this.env.DB.prepare('SELECT CAST(v AS INTEGER) AS v FROM kv WHERE k = ?').bind(`egg_ssl:${EGG_ID}`).first<{ v: number }>().catch(() => null);
    const sslWait = sslWeekLeft(st, now) <= 0 ? 'week' : undefined;   // (director 9 Dec: the event's SSL no longer share the bosses' weekly count)   // (director 7 Dec: "say clearly why it cannot be bought" — told before the tap, no numbers)
    return { r: { live: eggOpen(now), start: EGG_START, end: EGG_END, sslLeft: Math.max(0, EGG_SSL_MAX - (sl?.v ?? 0)), sslWait, me: me ? { n: me.n, got: me.got, melted: me.melted, buys: me.buys, ever: me.ever } : null }, own: this.diff(b) };
  }
  /** 🥚 melt Legend / SL pieces into eggs, or buy at the egg shop — the SSL comes out of the server's weekly SSL total
   *  (the same D1 count as the divine bosses' — sslGrant), the SL / SSL go to the mailbox (a full bag never loses them) */
  private async eggDo(op: 'melt' | 'buy', a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    await eggState(this.env); const st = this.st as unknown as GameState, now = Date.now();
    if (!eggOpen(now)) return { r: { refused: 'closed' }, own: {} };
    const b = this.snap(), eb = this.eSnap(), bump = (k: string, n: number) => this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = CAST(CAST(kv.v AS INTEGER) + ?2 AS TEXT), at = ?3").bind(k, String(n), now).run().catch(() => null);
    if (op === 'melt') {
      const r = eggMelt(st, a.uids, now); if ('refused' in r) return { r, own: {} };
      for (const [rar, k] of Object.entries(r.by)) await bump(`egg_melt${rar}:${EGG_ID}:n`, k);
      if (r.eggs >= 2000) await flag(this.env, this.id, 'egg:melt', `${r.n} pieces → ${r.eggs} eggs`);
      this.eAdd('eggMelt', eb); this.dirty = true; await this.later();
      return { r, own: this.diff(b) };
    }
    const id = String(a.id ?? ''), f = eggBuyCheck(st, id, now); if (f) return { r: { refused: f }, own: {} };
    let got: Record<string, unknown>;
    const name = String((st as { name?: string }).name ?? 'ผู้เล่น'), say = (text: string) => this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/say', { method: 'POST', body: JSON.stringify({ text }) })));
    if (id === 'ssl') {
      if (sslWeekLeft(st, now) <= 0) return { r: { refused: 'week' }, own: {} };   // (one SSL a character a week — the same rule as the drops)
      const take = (k: string, cap: number) => this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, '1', ?2) ON CONFLICT(k) DO UPDATE SET v = CAST(kv.v AS INTEGER) + 1, at = ?2 WHERE CAST(kv.v AS INTEGER) + 1 <= ?3 RETURNING v").bind(k, now, cap).first<{ v: string }>().catch(() => null);
      const back = (k: string) => this.env.DB.prepare("UPDATE kv SET v = CAST(CAST(v AS INTEGER) - 1 AS TEXT) WHERE k = ?").bind(k).run().catch(() => null);
      const ek = `egg_ssl:${EGG_ID}`; await this.eggSslHeal();
      const left = await this.env.DB.prepare('SELECT CAST(v AS INTEGER) AS v FROM kv WHERE k = ?').bind(ek).first<{ v: number }>().catch(() => null);
      if ((left?.v ?? 0) >= EGG_SSL_MAX) return { r: { refused: 'sslGone' }, own: {} };   // (looked at first, taken last: 7 Dec bug — taking it first and giving it back left it stuck)
      // (director 9 Dec: "better SSL drops even during an event" — the event's own 2 only; the divine bosses' weekly count is left alone)
      const er = await take(ek, EGG_SSL_MAX);   // (🌈 the event's own 2 for the whole server)
      if (!er || Number(er.v) > EGG_SSL_MAX) return { r: { refused: 'sslGone' }, own: {} };
      const lsets = Object.values(LAND_SET), set = !setBlocked(st, now) && Math.random() < SSL_SET ? lsets[Math.floor(Math.random() * lsets.length) % lsets.length] : undefined;
      const slot = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length) % GEAR_SLOTS.length], pb = pickBase(Math.random, 5, st.cls, slot), g = makeGear(Math.random, pb.id, SSL);
      if (!addLootMail(st, { from: '🥚 งานไข่', title: `SSL! ${pb.name}`, text: 'แลกด้วยไข่ 10,000 ฟอง — ของระดับ SSL หายากที่สุดในเกม' }, [{ id: pb.id, qty: 1, rar: g.rar, aff: g.aff, ...(set ? { set } : {}) }], now)) { await back(ek); return { r: { refused: 'mail' }, own: {} }; }   // (a full mailbox: both SSL counts go back — the server's 2 are not lost)
      sslTake(st, now); got = { ssl: { id: pb.id, ...(set ? { set } : {}) } };
      await flag(this.env, this.id, 'ssl', `${pb.id}${set ? ' set ' + set : ''} egg shop (event ${er.v}/${EGG_SSL_MAX})`);
      say(`🌈 ${name} แลกไข่ได้ของระดับ SSL — ${pb.name}${set ? ' (' + SETS[set].name + ')' : ''}!`);
    } else if (id === 'sl') {
      const p = eggSlPiece(st, Math.random);
      if (!addLootMail(st, { from: '🥚 งานไข่', title: `SL! ${p.base.name}`, text: `แลกด้วยไข่ — ชิ้นเซ็ต ${SETS[p.loot.set]?.name ?? ''}` }, [p.loot], now)) return { r: { refused: 'mail' }, own: {} };
      got = { sl: { id: p.base.id, set: p.loot.set } };
    } else { const g = eggGive(st, id); if (!g) return { r: { refused: 'bag' }, own: {} }; got = g; }
    const mine = eggPay(st, id, now); await bump(`egg_buy_${id}:${EGG_ID}:n`, 1);
    this.eAdd('eggBuy', eb); this.dirty = true; await this.later();
    return { r: { ok: true, id, ...got, mine }, own: this.diff(b) };
  }
  /** 🔥 the altar event as this hero sees it (and the box of the bar's last step, once, to those who offered) */
  private async altarInfo(): Promise<{ r: unknown; own: St }> {
    const st = this.st as unknown as GameState, now = Date.now(), c = await altarState(this.env), b = this.snap();
    const live = altarLive(now), me = altarOpen(now) || (st as { altar?: { ev: number } }).altar?.ev === ALTAR_ID ? altarMe(st, now) : null;
    if (me && c.when[2] && me.given > 0 && !me.box) {   // (the last step reached: a gift box in the mail)
      me.box = true; addLootMail(st, { from: '🔥 ผู้เฒ่า', title: 'ของขวัญบูชาเทพ — เซิร์ฟถึงเป้าสุดท้าย!', text: 'ขอบคุณที่ร่วมถวายของ ทั้งเซิร์ฟได้ EXP +30% และนี่คือของขวัญจากเทพ' }, [{ id: 'tonic_exp_god', qty: 2 }, { id: 'elix_god', qty: 1 }, { id: 'mana_shard', qty: 20 }], now);
      this.dirty = true; await this.later();
    }
    // 🏆 (director 3 Dec) the event is over: the Top 10 offerers get the title "ผู้ศรัทธา" — checked once, by the board in D1
    if (me && me.given > 0 && !me.tt && now >= ALTAR_START && (now >= ALTAR_END || c.off)) {
      const mine = await this.env.DB.prepare('SELECT CAST(v AS INTEGER) AS v FROM kv WHERE k = ?').bind(`altar_p:${ALTAR_ID}:${this.id}`).first<{ v: number }>().catch(() => null);
      const above = mine ? await this.env.DB.prepare("SELECT COUNT(*) AS n FROM kv WHERE k LIKE ? AND CAST(v AS INTEGER) > ?").bind(`altar_p:${ALTAR_ID}:%`, mine.v).first<{ n: number }>().catch(() => null) : null;
      if (mine && above) {
        me.tt = true;
        if (above.n < ALTAR_TOP_N) {
          const ts = titlesOf(st); if (!ts.includes(ALTAR_TITLE)) ts.push(ALTAR_TITLE);
          addMail(st, { from: '🔥 ผู้เฒ่า', title: 'ฉายา ผู้ศรัทธา', text: `ขอบคุณที่ถวายของ คุณติด Top ${above.n + 1} ของบูชาเทพ ได้ฉายา "🔥 ผู้ศรัทธา" (ใส่ได้ที่หน้าฉายา)`, gold: 0 }, now);
        }
        this.dirty = true; await this.later();
      }
    }
    return { r: { live, end: ALTAR_END, off: c.off, total: c.total, steps: ALTAR_STEPS, when: c.when, exp: { ...EV_EXP }, me: me ? { pts: me.pts, given: me.given, buys: me.buys, ever: me.ever } : null }, own: this.diff(b) };
  }
  /** 🔥 offer pieces / buy at the elder's shop (systems/altar.ts) — the bar and the board live in D1 kv */
  private async altarDo(op: 'offer' | 'buy', a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const st = this.st as unknown as GameState, now = Date.now(); await altarState(this.env);
    if (!altarLive(now)) return { r: { refused: 'closed' }, own: {} };
    const b = this.snap(), eb = this.eSnap();
    const r = op === 'offer' ? altarOffer(st, a.uids, now) : altarBuy(st, String(a.id ?? ''), a.set, Math.random, now);
    if ('refused' in r) return { r, own: {} };
    if (op === 'offer') {
      const pts = (r as { pts: number }).pts;
      const row = await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = CAST(CAST(kv.v AS INTEGER) + ?2 AS TEXT), at = ?3 RETURNING v").bind('altar_tot:' + ALTAR_ID, String(pts), now).first<{ v: string }>().catch(() => null);
      await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = CAST(CAST(kv.v AS INTEGER) + ?2 AS TEXT), at = ?3").bind(`altar_p:${ALTAR_ID}:${this.id}`, String(pts), now).run().catch(() => null);
      for (const [rar, k] of Object.entries((r as { by?: Record<string, number> }).by ?? {})) await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = CAST(CAST(kv.v AS INTEGER) + ?2 AS TEXT), at = ?3").bind(`altar_r:${ALTAR_ID}:${rar}`, String(k), now).run().catch(() => null);   // (📊 back office: pieces by rarity)
      const total = Number(row?.v) || 0;
      for (let i = 0; i < ALTAR_STEPS.length; i++) if (total >= ALTAR_STEPS[i].at) await this.env.DB.prepare('INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO NOTHING').bind(`altar_t:${ALTAR_ID}:${i}`, String(now), now).run().catch(() => null);
      const c = await altarState(this.env, true); Object.assign(r, { total: c.total, when: c.when, exp: { ...EV_EXP } });
      if ((r as { n: number }).n >= 1 && pts >= 200) await flag(this.env, this.id, 'altar:big', `${pts} pts`);
    }
    this.eAdd(op === 'offer' ? 'altarOffer' : 'altarBuy', eb); this.dirty = true; await this.later();
    return { r, own: this.diff(b) };
  }
  /** 🎄 the Christmas tree event (src/systems/xmasTree.ts): the server's count and this hero's trees / give them to the elder */
  private async xmasDo(op: 'info' | 'give', a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const st = this.st as unknown as GameState, now = Date.now(), b = this.snap(), eb = this.eSnap();
    if (op === 'give') {
      const r = xmasGive(st, a.n, now); if ('refused' in r) return { r, own: {} };
      const row = await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = CAST(CAST(kv.v AS INTEGER) + ?2 AS TEXT), at = ?3 RETURNING v").bind('xmas_tot:' + XMAS_ID, String(r.n), now).first<{ v: string }>().catch(() => null);
      await this.env.DB.prepare("INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = CAST(CAST(kv.v AS INTEGER) + ?2 AS TEXT), at = ?3").bind(`xmas_p:${XMAS_ID}:${this.id}`, String(r.n), now).run().catch(() => null);
      if (row) { const before = XMAS.total; XMAS.total = Number(row.v) || XMAS.total; xmasC = now;
        if (xmasPct(XMAS.total) > xmasPct(before)) this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/say', { method: 'POST', body: JSON.stringify({ text: `🎄 ต้นคริสต์มาสทั้งเซิร์ฟครบ ${XMAS.total.toLocaleString()} ต้น! EXP ทั้งเซิร์ฟขึ้นเป็น x${(1 + xmasPct(XMAS.total) / 100).toFixed(1)} 🎉` }) })).catch(() => undefined)); }
      this.eAdd('xmasGive', eb); this.dirty = true; await this.later();
      return { r: { ...r, total: XMAS.total, pct: xmasPct(XMAS.total) }, own: this.diff(b) };
    }
    await xmasState(this.env, true);
    const top = (await this.env.DB.prepare("SELECT a.name AS name, CAST(k.v AS INTEGER) AS n FROM kv k LEFT JOIN accounts a ON a.id = substr(k.k, ?2) WHERE k.k LIKE ?1 ORDER BY CAST(k.v AS INTEGER) DESC LIMIT 5").bind(`xmas_p:${XMAS_ID}:%`, `xmas_p:${XMAS_ID}:`.length + 1).all<{ name: string | null; n: number }>().catch(() => null))?.results ?? [];
    return { r: { live: xmasOpen(now), end: XMAS_UNTIL, total: XMAS.total, steps: XMAS_STEPS, pct: xmasPct(XMAS.total), given: xmasMe(st).given, top: top.map(t => ({ name: t.name || 'ผู้เล่น', n: t.n })) }, own: {} };
  }
  private async promoOpen(a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const st = this.st as unknown as GameState, n = Math.max(1, Math.min(PROMO_MAX, Math.floor(Number(a.n) || 1)));
    if (countItem(st, PROMO) < n) return { r: { refused: 'box' }, own: {} };
    const b = this.snap(), eb = this.eSnap(), now = Date.now();
    removeItem(st, PROMO, n);
    const res = promoGive(st, n, Math.random, now);
    if (res.sl.length || res.sets.length) {
      await flag(this.env, this.id, 'promo:win', `SL ${res.sl.length} · set ${res.sets.length} of ${n}`);
      const name = String((st as { name?: string }).name ?? 'ผู้เล่น'), what = [res.sl.length ? `อุปกรณ์ SL x${res.sl.length}` : '', res.sets.length ? `เซ็ต Legend ครบชุด x${res.sets.length}` : ''].filter(Boolean).join(' + ');
      this.state.waitUntil?.(this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/say', { method: 'POST', body: JSON.stringify({ text: `📣 ${name} เปิดกล่องอีเวนต์โพสต์ ได้ ${what}!` }) })).catch(() => undefined));
    }
    this.eAdd('promoOpen', eb); this.dirty = true; await this.later();
    return { r: { ok: true, ...res }, own: this.diff(b) };
  }
  // ---------------------------------------------------------------- 🤝 trade (src/systems/trade.ts) — the table lives in D1 `trades`
  // Each step of this hero's trades runs one at a time; every change of the bag goes to the database in the SAME step as the
  // trade's change (D1 batch = one transaction), so an item is never both in the bag and on the table, nor in neither.
  private tq: Promise<unknown> = Promise.resolve();
  private tLock<T>(f: () => Promise<T>): Promise<T> { const p = this.tq.then(f, f); this.tq = p.catch(() => undefined); return p; }
  private saveStmt() {
    const data = JSON.stringify(this.st), now = Date.now(); this.rev++; this.at = now; this.dirty = false;
    return this.env.DB.prepare('INSERT INTO saves (id, rev, at, size, data) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET rev = excluded.rev, at = excluded.at, size = excluded.size, data = excluded.data').bind(this.id, this.rev, now, data.length, data);
  }
  private tNote(id: string, o: unknown) { this.state.waitUntil?.(this.env.PLAYER.get(this.env.PLAYER.idFromName(id)).fetch(new Request('https://p/pnote?id=' + id, { method: 'POST', body: JSON.stringify(o) })).catch(() => undefined)); }
  private tPoke(id: string) { this.state.waitUntil?.(this.env.PLAYER.get(this.env.PLAYER.idFromName(id)).fetch(new Request('https://p/claim?id=' + id)).catch(() => undefined)); }
  /** what this hero gets from finished / called-off trades: the other side's offer (done) or its own back (cancelled after locking) */
  private async tCollect(): Promise<string[]> {
    if (!this.st) return [];
    const DB = this.env.DB, me = this.id, now = Date.now(), out: string[] = [];
    await DB.prepare("UPDATE trades SET state = 'cancel', upd = ?1 WHERE state IN ('ask', 'open') AND upd < ?2 AND (a = ?3 OR b = ?3)").bind(now, now - TRADE_TTL, me).run();
    const rows = (await DB.prepare("SELECT * FROM trades WHERE ((a = ?1 AND a_got = 0) OR (b = ?1 AND b_got = 0)) AND state IN ('done', 'cancel')").bind(me).all<Record<string, unknown>>()).results ?? [];
    for (const r of rows) {
      const x = r.a === me ? 'a' : 'b', y = x === 'a' ? 'b' : 'a', st = this.st as unknown as GameState;
      const o: Offer | null = r.state === 'done' ? (r[y + '_offer'] ? JSON.parse(String(r[y + '_offer'])) : T_EMPTY) : r[x + '_lock'] ? JSON.parse(String(r[x + '_offer'])) : null;
      if (o && !roomFor(st, o)) { out.push('🤝 กระเป๋าเต็ม — เคลียร์ช่องว่างแล้วเข้าเกมใหม่ เพื่อรับของจากการเทรด'); continue; }
      const back = JSON.stringify(this.st);
      if (o) giveOffer(st, o, r.state !== 'done');
      const res = await DB.batch([DB.prepare(`UPDATE trades SET ${x}_got = 1 WHERE id = ? AND ${x}_got = 0`).bind(String(r.id)), this.saveStmt()]) as { meta?: { changes?: number } }[];
      if (!res[0]?.meta?.changes) { this.st = JSON.parse(back); this.dirty = true; await this.persist(); continue; }
      if (o && r.state === 'done') out.push(`🤝 เทรดกับ ${String(r[y + '_name'] ?? '')} สำเร็จ`);
      else if (o) out.push('🤝 การเทรดถูกยกเลิก — คืนของและค่าธรรมเนียมแล้ว');
    }
    return out;
  }
  private async trade(name: string, a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    return this.tLock(async () => {
      if (!this.st) return { r: { refused: 'nostate' }, own: {} };
      const DB = this.env.DB, now = Date.now(), me = this.id, st = this.st as unknown as GameState, no = (why: string) => ({ r: { refused: why }, own: {} as St });
      if (this.mem.map === FPK && name !== 'tradeList' && name !== 'tradeGet' && name !== 'tradeCancel') return no('fight');   // (🩸 Free PK: no trading away what is at stake — walk out first)
      const b0 = this.snap(), pre = await this.tCollect();
      type Row = Record<string, unknown> & { id: string; a: string; b: string; state: string; upd: number };
      const get = async (id: unknown) => { const r = await DB.prepare('SELECT * FROM trades WHERE id = ?').bind(String(id ?? '').slice(0, 40)).first<Row>(); return r && (r.a === me || r.b === me) ? r : null; };
      const off = (r: Row, k: string) => (r[k + '_offer'] ? JSON.parse(String(r[k + '_offer'])) : T_EMPTY) as Offer;
      const view = (r: Row) => { const x = r.a === me ? 'a' : 'b', y = x === 'a' ? 'b' : 'a';
        return { id: r.id, state: r.state, until: Number(r.upd) + TRADE_TTL, me: { offer: off(r, x), lock: !!r[x + '_lock'], ok: !!r[x + '_ok'] }, them: { name: String(r[y + '_name'] ?? ''), offer: off(r, y), lock: !!r[y + '_lock'], ok: !!r[y + '_ok'] } }; };
      const sideOf = (r: Row) => r.a === me ? 'a' : 'b', otherOf = (r: Row) => r.a === me ? r.b : r.a;
      const done = (r: Row | null, extra: Record<string, unknown> = {}) => ({ r: r ? { ok: true, ...view(r), ...extra, ...(pre.length ? { note: pre.join(' • ') } : {}) } : { refused: 'gone' }, own: this.diff(b0) });
      if (name === 'tradeAsk') {
        const to = String(a.to ?? '').slice(0, 40);
        if (!to || to === me) return no('self');
        if ((Number(st.level) || 1) < TRADE_LV) return no('lv');
        const acc = (await DB.prepare('SELECT id, created FROM accounts WHERE id IN (?, ?)').bind(me, to).all<{ id: string; created: number }>()).results ?? [];
        const young = (id: string) => (acc.find(q => q.id === id)?.created ?? now) > now - TRADE_AGE_DAYS * 86400000;
        if (young(me)) return no('new');
        if (young(to)) return no('tnew');
        let p: { on?: boolean; lv?: number; name?: string } = {};
        try { p = await (await this.env.PLAYER.get(this.env.PLAYER.idFromName(to)).fetch(new Request('https://p/tping?id=' + to))).json(); } catch { return no('offline'); }
        if (!p.on) return no('offline');
        if ((p.lv ?? 1) < TRADE_LV) return no('tlv');
        const busy = await DB.prepare("SELECT COUNT(*) AS n FROM trades WHERE state IN ('ask', 'open') AND (a IN (?1, ?2) OR b IN (?1, ?2))").bind(me, to).first<{ n: number }>();
        if ((busy?.n ?? 0) > 0) return no('busy');
        const day = tradeDayStart(now), cnt = async (id: string) => (await DB.prepare("SELECT COUNT(*) AS n FROM trades WHERE state = 'done' AND at >= ?2 AND (a = ?1 OR b = ?1)").bind(id, day).first<{ n: number }>())?.n ?? 0;
        if (await cnt(me) >= TRADE_DAILY) return no('daily');
        if (await cnt(to) >= TRADE_DAILY) return no('tdaily');
        const id = 'T' + now.toString(36) + Math.floor(Math.random() * 1e6).toString(36), myName = String((st as { name?: string }).name ?? 'ผู้เล่น');
        await DB.prepare("INSERT INTO trades (id, a, b, a_name, b_name, state, at, upd) VALUES (?, ?, ?, ?, ?, 'ask', ?, ?)").bind(id, me, to, myName, String(p.name ?? ''), now, now).run();
        this.tNote(to, { t: 'tinv', id, name: myName, lv: Number(st.level) || 1, until: now + 60000 });
        return { r: { ok: true, id }, own: {} };
      }
      const r = await get(a.id); if (!r) return no('gone');
      const x = sideOf(r), y = x === 'a' ? 'b' : 'a', them = otherOf(r);
      if (name === 'tradeGet') return done(r);
      if (name === 'tradeAnswer') {
        if (r.b !== me || r.state !== 'ask') return no('gone');
        await DB.prepare(`UPDATE trades SET state = ?, upd = ? WHERE id = ? AND state = 'ask'`).bind(a.yes ? 'open' : 'cancel', now, r.id).run();
        this.tNote(them, { t: 'tupd', id: r.id, ...(a.yes ? { open: 1 } : { no: 1 }) });
        return done(await get(r.id));
      }
      if (name === 'tradeCancel') {
        await DB.prepare("UPDATE trades SET state = 'cancel', upd = ? WHERE id = ? AND state IN ('ask', 'open')").bind(now, r.id).run();
        const got = await this.tCollect(); this.tNote(them, { t: 'tupd', id: r.id, cancel: 1 }); this.tPoke(them);
        return done(await get(r.id), got.length ? { note: got.join(' • ') } : {});
      }
      if (r.state !== 'open') return no('gone');
      if (name === 'tradeSet') {
        if (r[x + '_lock']) return no('locked');
        const o = checkOffer(st, a as never); if (typeof o === 'string') return no(o);
        await DB.prepare(`UPDATE trades SET ${x}_offer = ?, a_ok = 0, b_ok = 0, upd = ? WHERE id = ? AND state = 'open' AND ${x}_lock = 0`).bind(JSON.stringify(o), now, r.id).run();
        this.tNote(them, { t: 'tupd', id: r.id });
        return done(await get(r.id));
      }
      if (name === 'tradeLock') {   // the offer (and its fee) leaves the bag, in the same database step as the lock
        if (r[x + '_lock']) return done(r);
        const o = off(r, x), back = JSON.stringify(this.st);
        if (!takeOffer(st, o)) return no('item');
        const res = await DB.batch([DB.prepare(`UPDATE trades SET ${x}_lock = 1, a_ok = 0, b_ok = 0, upd = ? WHERE id = ? AND state = 'open' AND ${x}_lock = 0 AND ${x}_got = 0`).bind(now, r.id), this.saveStmt()]) as { meta?: { changes?: number } }[];
        if (!res[0]?.meta?.changes) { this.st = JSON.parse(back); this.dirty = true; await this.persist(); return no('gone'); }
        this.tNote(them, { t: 'tupd', id: r.id });
        return done(await get(r.id));
      }
      if (name === 'tradeOk') {
        if (!r.a_lock || !r.b_lock) return no('lock');
        if (!roomFor(st, off(r, y))) return no('bag');
        await DB.prepare(`UPDATE trades SET ${x}_ok = 1, upd = ? WHERE id = ? AND state = 'open' AND a_lock = 1 AND b_lock = 1`).bind(now, r.id).run();
        const fin = await DB.prepare("UPDATE trades SET state = 'done', at = ?1, upd = ?1 WHERE id = ?2 AND state = 'open' AND a_ok = 1 AND b_ok = 1 AND a_lock = 1 AND b_lock = 1").bind(now, r.id).run() as { meta?: { changes?: number } };
        let got: string[] = [];
        if (fin.meta?.changes) { got = await this.tCollect(); await flag(this.env, me, 'trade', `${r.id} ${r.a}↔${r.b}`); this.tNote(them, { t: 'tupd', id: r.id, done: 1 }); this.tPoke(them); }
        else this.tNote(them, { t: 'tupd', id: r.id });
        return done(await get(r.id), got.length ? { note: got.join(' • ') } : {});
      }
      return no('action');
    });
  }
  /** CBT gift: VIP 7 days + a small pack, once per account (marked in the account's character) */
  private async cbt(_name: string): Promise<{ r: unknown; own: St }> {
    const b = this.snap(), r = grantCbt(this.st as unknown as GameState, Date.now());
    if (r !== true) return { r: { refused: r }, own: {} };
    await this.later();
    return { r: { ok: true }, own: this.diff(b) };
  }
  private async market(name: string, a: Record<string, unknown>): Promise<{ r: unknown; own: St }> {
    const DB = this.env.DB, now = Date.now(), st = this.st as St & GameState;
    if (name === 'marketList') {
      // the daily listing limit counts what was really listed today and not taken back (a player hit it by re-listing)
      { const day = Math.floor((now + 7 * 3600000) / 86400000), from = day * 86400000 - 7 * 3600000;
        const n = (await DB.prepare("SELECT COUNT(*) AS n FROM market WHERE seller = ? AND CAST(substr(id, 2, 13) AS INTEGER) >= ? AND status != 'cancel'").bind(this.id, from).first<{ n: number }>().catch(() => null))?.n;
        if (typeof n === 'number') (st as { mkDay?: { d: number; n: number } }).mkDay = { d: day, n }; }
      const out = this.run('marketList', a), l = out.r as Listing;
      if (l && typeof l === 'object' && l.id) { const d = itemDef(l.item.id);
        await DB.prepare('INSERT INTO market (id, seller, seller_name, item, type, rar, price, until, status, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(l.id, this.id, String(st.name ?? ''), JSON.stringify(l.item), d.type, l.item.rar ?? d.rarity, l.price, l.until, 'open', now).run(); }
      return out;
    }
    if (name === 'marketCancel') {   // only while nobody has bought it
      const u = await DB.prepare("UPDATE market SET status = 'cancel' WHERE id = ? AND seller = ? AND status = 'open'").bind(String(a.id), this.id).run() as { meta?: { changes?: number } };
      if (!u.meta?.changes) { const c = await this.claim(); return { r: false, own: c.own }; }
      const out = this.run('marketCancel', a);
      if (out.r !== true) await DB.prepare("UPDATE market SET status = 'open' WHERE id = ?").bind(String(a.id)).run();   // (bag full: still for sale)
      return out;
    }
    if (name === 'marketBrowse') {
      // (24 Nov, director: easier market) type 7 = potions / usables, 8 = materials; rx = this rarity only (not "and up"); sort
      const type = Number(a.type) || 0, rar = Number(a.rar ?? -1), page = Math.max(0, Number(a.page) || 0), T = ['', 'weapon', 'armor', 'accessory', '', 'helmet', 'boots', 'consumable', 'material'];
      let where = "status = 'open' AND until > ? AND seller != ?"; const bind: unknown[] = [now, this.id];
      if ((type >= 1 && type <= 3) || (type >= 5 && type <= 8)) { where += ' AND type = ?'; bind.push(T[type]); } else if (type === 4) where += " AND type NOT IN ('weapon', 'armor', 'accessory', 'helmet', 'boots')";
      if (rar >= 0) { where += a.rx ? ' AND rar = ?' : ' AND rar >= ?'; bind.push(rar); }
      const order = a.sort === 'new' ? 'at DESC' : a.sort === 'dear' ? 'price DESC' : 'price ASC';
      const total = (await DB.prepare(`SELECT COUNT(*) AS n FROM market WHERE ${where}`).bind(...bind).first<{ n: number }>())?.n ?? 0;
      const rows = (await DB.prepare(`SELECT id, seller_name, item, price, until FROM market WHERE ${where} ORDER BY ${order} LIMIT 7 OFFSET ?`).bind(...bind, page * 7).all<{ id: string; seller_name: string; item: string; price: number; until: number }>()).results;
      return { r: { list: rows.map(r => ({ id: r.id, seller: r.seller_name || 'ผู้เล่น', item: JSON.parse(r.item), price: r.price, until: r.until })), total }, own: {} };
    }
    if (name === 'marketMine') {   // 🧾 this player's own history: sold (what came in), expired (back in the bag), called off — never who bought (director 13 Dec)
      const page = Math.max(0, Math.min(50, Number(a.page) || 0)), from = await wipeAt(this.env);
      const tot = await DB.prepare("SELECT COUNT(*) AS n, SUM(CASE WHEN m.status = 'sold' THEN COALESCE(p.gold, 0) ELSE 0 END) AS g FROM market m LEFT JOIN market_pay p ON p.listing = m.id WHERE m.seller = ? AND m.status != 'open' AND m.at >= ?").bind(this.id, from).first<{ n: number; g: number }>();
      const rows = (await DB.prepare("SELECT m.item, m.price, m.status, m.at, m.until, COALESCE(p.gold, 0) AS got FROM market m LEFT JOIN market_pay p ON p.listing = m.id WHERE m.seller = ? AND m.status != 'open' AND m.at >= ? ORDER BY m.at DESC LIMIT 7 OFFSET ?").bind(this.id, from, page * 7).all<{ item: string; price: number; status: string; at: number; until: number; got: number }>()).results;
      return { r: { list: rows.map(r => ({ item: JSON.parse(r.item), price: r.price, status: r.status, at: r.at, until: r.until, got: r.got })), total: tot?.n ?? 0, sum: tot?.g ?? 0 }, own: {} };
    }
    if (name === 'marketHistory') {   // 📜 what sold on the whole server, newest first (everyone sees it — no buyer / seller names), or one item's recent prices
      const type = Number(a.type) || 0, rar = Number(a.rar ?? -1), page = Math.max(0, Math.min(50, Number(a.page) || 0)), T = ['', 'weapon', 'armor', 'accessory', '', 'helmet', 'boots', 'consumable', 'material'], id = typeof a.id === 'string' ? a.id.slice(0, 40) : '';
      let where = "status = 'sold'"; const bind: unknown[] = [];
      if (id) { where += " AND json_extract(item, '$.id') = ?"; bind.push(id); }
      else { if ((type >= 1 && type <= 3) || (type >= 5 && type <= 8)) { where += ' AND type = ?'; bind.push(T[type]); } else if (type === 4) where += " AND type NOT IN ('weapon', 'armor', 'accessory', 'helmet', 'boots')"; if (rar >= 0) { where += a.rx ? ' AND rar = ?' : ' AND rar >= ?'; bind.push(rar); } }
      const total = (await DB.prepare(`SELECT COUNT(*) AS n FROM market WHERE ${where}`).bind(...bind).first<{ n: number }>())?.n ?? 0;
      const rows = (await DB.prepare(`SELECT item, price, at FROM market WHERE ${where} ORDER BY at DESC LIMIT 7 OFFSET ?`).bind(...bind, page * 7).all<{ item: string; price: number; at: number }>()).results;
      const week = id ? await DB.prepare(`SELECT COUNT(*) AS n, AVG(price * 1.0 / MAX(1, COALESCE(json_extract(item, '$.qty'), 1))) AS avg, MIN(price * 1.0 / MAX(1, COALESCE(json_extract(item, '$.qty'), 1))) AS lo, MAX(price * 1.0 / MAX(1, COALESCE(json_extract(item, '$.qty'), 1))) AS hi FROM market WHERE ${where} AND at > ?`).bind(...bind, now - 7 * 86400000).first<{ n: number; avg: number; lo: number; hi: number }>() : null;
      return { r: { list: rows.map(r => ({ item: JSON.parse(r.item), price: r.price, at: r.at })), total, ...(week ? { week: { n: week.n, avg: Math.round(week.avg ?? 0), lo: Math.round(week.lo ?? 0), hi: Math.round(week.hi ?? 0) } } : {}) }, own: {} };
    }
    if (name === 'marketBuy') {   // checked, then taken off the market in one step (two buyers can never get the same piece)
      const row = await DB.prepare("SELECT * FROM market WHERE id = ? AND status = 'open' AND until > ?").bind(String(a.id), now).first<{ id: string; seller: string; item: string; price: number }>();
      if (!row) return { r: { refused: 'gone' }, own: {} };
      if (row.seller === this.id) return { r: { refused: 'own' }, own: {} };
      if (st.gold < row.price) return { r: { refused: 'gold' }, own: {} };
      const it = JSON.parse(row.item) as { id: string; qty: number; upg: number; rar?: number; aff?: unknown; set?: string };
      const stack = !!ITEMS[it.id]?.stack && st.inventory.some(i => i.id === it.id);
      if (st.inventory.length >= invSize(st) && !stack) return { r: { refused: 'bag' }, own: {} };
      const u = await DB.prepare("UPDATE market SET status = 'sold', buyer = ?, at = ? WHERE id = ? AND status = 'open'").bind(this.id, now, row.id).run() as { meta?: { changes?: number } };
      if (!u.meta?.changes) return { r: { refused: 'gone' }, own: {} };
      const b = this.snap();
      st.gold -= row.price; addItem(st, it.id, it.qty, it.upg, { rar: it.rar, aff: it.aff as never, set: it.set } as never);
      const pay = row.price - Math.ceil(row.price * MARKET_FEE);   // 8% market tax (a gold sink)
      await DB.prepare('INSERT INTO market_pay (listing, seller, gold, at) VALUES (?, ?, ?, ?)').bind(row.id, row.seller, pay, now).run();
      try { await this.env.PLAYER.get(this.env.PLAYER.idFromName(row.seller)).fetch(new Request('https://p/claim?id=' + row.seller)); } catch { /* paid when they come back */ }
      await this.later();
      return { r: { ok: true, id: it.id, qty: it.qty, price: row.price }, own: this.diff(b) };
    }
    return { r: { refused: 'action' }, own: {} };
  }
  async fetch(req: Request) {
    const u = new URL(req.url), id = u.searchParams.get('id') ?? ''; await this.load(id);
    if (u.pathname === '/ws') {
      for (const old of this.state.getWebSockets()) { try { old.close(4000, 'again'); } catch { /* gone */ } }   // one game per player
      const pair = new WebSocketPair(), client = pair[0], server = pair[1] as WSX;
      this.state.acceptWebSocket(server, [id]); server.serializeAttachment({ id, g: u.searchParams.get('g') ?? '' });
      // the director's account plays like everyone (director 22 Nov): once, a fresh hero with 💎10,000 💰10,000 (src/systems/adminKit.ts)
      if (this.st && (this.env.ADMINS ?? '').split(',').includes(id)) { const eb = this.eSnap(), n = adminPlain(this.st as unknown as GameState); if (n) { this.st = n as unknown as typeof this.st; this.eAdd('adminPlain', eb); await this.later(); } }
      if (this.st && (this.env.ADMINS ?? '').split(',').includes(id) && adminTestGifts(this.st as unknown as GameState)) await this.later();   // (🎄🚀 the director's test pieces: the rocket + the Christmas skins — players get nothing)
      // 👑 (director 9 Dec: "VIP 1 day for the new players who signed up today") the accounts made on 9 Dec before the new-player VIP
      //  went live never had it: once, on their next game (only a hero that never had any VIP)
      if (this.st && !(this.st as { vipUntil?: number }).vipUntil && !(this.st as { vipNew?: number }).vipNew) {
        const acc = await this.env.DB.prepare('SELECT created FROM accounts WHERE id = ?').bind(id).first<{ created: number }>().catch(() => null);
        if (acc && acc.created >= NEW_VIP_FROM) { const v = this.st as { vipUntil?: number; vipTier?: number; vipNew?: number }; v.vipUntil = Date.now() + NEW_VIP_MS; v.vipTier = 1; v.vipNew = 1; await this.later();
          this.state.waitUntil?.(flag(this.env, id, 'newVip', 'VIP 1 day (signed up 9 Dec, before it went live)').catch(() => undefined)); }
      }
      if (this.st && wkExpire(this.st as unknown as GameState, Date.now())) await this.later();   // 🏆 a 7-day weekly title ran out
      this.state.waitUntil?.(wkPayout(this.env).catch(() => undefined));   // 🏆 last week's top 3 paid (once — the first game to connect in a new week does it)
      if (this.st && comeback(this.st as unknown as GameState, Number((this.st as { lastOn?: number }).lastOn ?? this.at) || 0, Date.now())) await this.later();   // 💌 back after 3+ days: a gift letter (src/systems/comeback.ts)
      if (this.st && xmasGift(this.st as unknown as GameState, Date.now())) await this.later();   // 🎄 the Christmas aura letter, 27 Nov – 5 Dec (src/systems/xmas.ts)
      if (this.st && ensureHomeVillage(this.st as unknown as GameState)) await this.later();
      if (this.st && blackHorseFix(this.st as unknown as GameState)) await this.later();
      if (this.st && extraPts(this.st as unknown as GameState)) await this.later();   // 🌟 the extra skill point of every level already reached (src/systems/stats.ts)
      if (this.st && snakeGift(this.st as unknown as GameState, Date.now())) { addMail(this.st as unknown as GameState, { id: 'snake', from: 'ทีมงาน Mourncrown', title: '🐍 ของขวัญเปิดเซิร์ฟ: งูน้อยนาคราช', text: 'ขอบคุณที่มาเล่นช่วงเปิดเซิร์ฟ! งูน้อยนาคราชเป็นของคุณแล้ว (ถาวร) — เลื้อยตามตัว และช่วยแบกของ: กระเป๋า +5 ช่องตอนพาออกมา • เปิดได้ที่ กระเป๋า → ⛈ ผู้ติดตาม' }); await this.later(); }   // (🐍 the OBT gift, until 30 Nov)   // (the black horse prize without the horse — 18 Nov)
      if (this.st) { const hf = homeFix(this.st as unknown as GameState); if (hf) await this.later(); if (hf === 2) addMail(this.st as unknown as GameState, { id: 'homefix', from: 'ทีมงาน Mourncrown', title: '🏠 ขออภัยเรื่องบ้านหาย', text: 'บ้านที่สร้างไว้หายหลังอัปเดตเพราะบั๊กของเรา — ทีมงานสร้างบ้าน Lv1 คืนให้แล้ว (เควสต่อจากนี้ทำต่อได้เลย) ขออภัยในความไม่สะดวกครับ 🙏' }); }   // (the lost-house bug: src/systems/settlement.ts homeFix)   // the home village's NPC buildings live here too (they used to exist on the device only)
      if (this.st && compMail(this.st as unknown as GameState, this.id)) await this.later();   // 🙏 one-off compensation letters (COMP below)
      const mailNew = !!this.st && await this.mailAll(); if (mailNew) await this.later();   // letters to everyone from the back office, not had yet
      if (this.cbtLetter()) await this.later();
      // 🌙 (24 Nov, director) back in the game: a trip that counted stops and waits to be claimed (the game shows a popup); away for
      //  less than a minute (a blip, an update) = it goes back to waiting for the player to leave
      if (this.st && offBack(this.st as unknown as GameState, Date.now())) await this.later();
      if (this.st && fwGift(this.st as never)) await this.later();   // 🌅 the farewell: gold / diamonds / VIP for everyone (systems/farewell.ts)
      // on (re)connect the game gets the server's whole valuable state (anything edited on the device is put back)
      const own: St = {}; if (this.st) for (const k of Object.keys(this.st)) if (!CLIENT_KEYS.has(k)) own[k] = this.st[k];
      if (!(this.st as { off?: unknown } | null)?.off) own.off = null;   // (🌙 a trip already over is not left 'on' in the game)
      server.send(JSON.stringify({ t: 'hi', rev: this.rev, has: !!this.st, own }));
      if (mailNew) server.send(JSON.stringify({ t: 'note', own: { mail: (this.st as { mail?: unknown }).mail }, text: '📬 มีจดหมายใหม่ (ของรางวัล/ของชดเชย)! เปิดที่ปุ่ม ✉ จดหมาย ด้านบน' }));   // (🎁 the letter shows the moment you come in — director 23 Nov)
      await this.hello('/hello');
      if (this.st) { const c = await this.claim(); if (c.text) server.send(JSON.stringify({ t: 'note', own: c.own, text: c.text })); }   // sold while away
      const gid = (this.st as { guildId?: string } | null)?.guildId;
      if (gid) { const v = await (await this.gstub(gid).fetch(new Request('https://g/view?pid=' + this.id))).json() as St | null; if (v) this.st!.guild = v; else { delete this.st!.guild; delete this.st!.guildId; } this.dirty = true; server.send(JSON.stringify({ t: 'note', own: { guild: this.st!.guild ?? null }, text: '' })); }
      return new Response(null, { status: 101, webSocket: client } as ResponseInit);
    }
    if (u.pathname === '/save') return new Response(JSON.stringify(this.st ? { rev: this.rev, at: this.at, data: this.st } : { rev: 0, at: 0, data: null }));
    if (u.pathname === '/gnote') {   // the guild changed (another member did something): the game gets the new guild
      const v = JSON.parse(await req.text()) as St | null;
      if (this.st) { if (v) this.st.guild = v; else { delete this.st.guild; delete this.st.guildId; } this.dirty = true; this.send({ t: 'note', own: { guild: v }, text: '' }); }
      return new Response('{}');
    }
    if (u.pathname === '/topup' && req.method === 'POST') {   // (the worker, after Thunder said the slip is good) diamonds — once per slip
      if (!this.st) return new Response(JSON.stringify({ error: 'nosave' }), { status: 400 });
      const t = JSON.parse(await req.text()) as { ref: string; dia: number; thb: number; pack: string; sup?: number; at?: number };
      const st = this.st as St & { payRefs?: string[]; topups?: number; topupThb?: number };
      if ((st.payRefs ?? []).includes(t.ref)) return new Response(JSON.stringify({ ok: true, again: true }));
      const eb = this.eSnap(), b = this.snap();
      const card = packOf(String(t.pack)), isPass = t.pack === 'pass';
      if (isPass) { const z = await passSeason(this.env); if (!z || !passBuy(st as unknown as GameState, z)) await flag(this.env, this.id, 'pay:pass', `${t.ref} — no season open / already owned: refund or give by hand`); }   // 🎟 the season pass (real money)
      else if (skinSaleOf(String(t.pack))) { const got = grantSaleSkin(st as unknown as GameState, String(t.pack)); if (!got) await flag(this.env, this.id, 'pay:skin', `${t.ref} ${t.pack} — already owned: refund by hand`); }   // (😈 systems/skinShop.ts)
      else if (card?.days) grantVip(st as unknown as GameState, card.days); else grantDiamonds(st as unknown as GameState, Math.max(0, Math.floor(Number(t.dia) || 0)));
      const pv = promoVip(card, Number(t.at) || Date.now()); if (pv) grantVip(st as unknown as GameState, pv);   // (🛍 12.12: VIP +1 day — systems/topup.ts)
      const pw = promoWing(st as unknown as { promo1212Thb?: number; wings?: string[] }, Math.max(0, Number(t.thb) || 0), Number(t.at) || Date.now());   // (🏮 12.12: ฿299+ in the day → the lantern wing)
      st.payRefs = [...(st.payRefs ?? []), String(t.ref)].slice(-50); st.topups = (st.topups ?? 0) + 1; st.topupThb = (st.topupThb ?? 0) + (Number(t.thb) || 0);
      // 👑 supporter tiers (src/systems/supporter.ts): a real payment inside the season counts; a diamond pack gets the tier's bonus
      const sc = t.sup ? supCount(st as unknown as GameState, Math.max(0, Number(t.thb) || 0), card?.days ? 0 : Math.max(0, Math.floor(Number(t.dia) || 0))) : null;
      if (sc?.bonus) grantDiamonds(st as unknown as GameState, sc.bonus);
      this.eAdd('topup', eb); this.dirty = true; await this.persist(); await this.eFlush(true);
      this.send({ t: 'note', own: this.diff(b), paid: { pass: isPass, wing: pw || undefined, skin: skinSaleOf(String(t.pack))?.skin, days: (card?.days ?? 0) + pv, dia: card?.days || isPass ? 0 : Math.max(0, Math.floor(Number(t.dia) || 0)), bonus: sc?.bonus ?? 0, thb: Number(t.thb) || 0 }, text: (isPass ? '🎟 ซื้อ Season Pass สำเร็จ! เปิดรางวัลแถวพรีเมียมแล้ว — ขอบคุณที่สนับสนุนเกม' : (card?.days ? `👑 ซื้อ VIP ${card.days} วัน สำเร็จ! — ขอบคุณที่สนับสนุนเกม` : `💎 เติมเงินสำเร็จ! ได้รับ ${t.dia.toLocaleString()} เพชร — ขอบคุณที่สนับสนุนเกม`) + (sc?.bonus ? ` • 👑 โบนัสผู้สนับสนุน +${sc.bonus.toLocaleString()} เพชร` : '') + (sc?.got.length ? ` • 👑 ปลดล็อกผู้สนับสนุนขั้น ${sc.after}!` : '')) + (pw ? ' • 🏮 ได้รับปีกโคมลอย 12.12 (Limited)! ใส่ได้ที่ กระเป๋า → ผู้ติดตาม' : '') });
      return new Response(JSON.stringify({ ok: true }));
    }
    if (u.pathname === '/supset' && req.method === 'POST') {   // (the back office) 👑 a reversed payment: the total set by hand
      if (!this.st) return new Response(JSON.stringify({ error: 'nosave' }), { status: 400 });
      const b = this.snap(); supSet(this.st as unknown as GameState, Number((JSON.parse(await req.text()) as { paid?: number }).paid) || 0);
      this.dirty = true; await this.persist(); this.send({ t: 'note', own: this.diff(b), text: '' });
      return new Response(JSON.stringify({ ok: true, tier: supTier(this.st as unknown as GameState) }));
    }
    if (u.pathname === '/letter') {   // (the back office) a letter from the admin, no gift
      if (!this.st) return new Response(JSON.stringify({ error: 'nosave' }), { status: 400 });
      const g = JSON.parse(await req.text()) as { title: string; text: string }, b = this.snap();
      addMail(this.st as unknown as GameState, { from: 'แอดมิน', title: String(g.title).slice(0, 40), text: String(g.text).slice(0, 300) });
      this.dirty = true; await this.persist();
      this.send({ t: 'note', own: this.diff(b), text: '📬 มีจดหมายใหม่! เปิดที่ เมนู → 📬 จดหมาย' });
      return new Response(JSON.stringify({ ok: true }));
    }
    if (u.pathname === '/gift') {   // (the back office) the admin sends resources / items — written at once, the game is told
      if (!this.st) return new Response(JSON.stringify({ error: 'nosave' }), { status: 400 });
      const g = JSON.parse(await req.text()) as { diamonds?: number; exp?: number; gold?: number; wood?: number; stone?: number; food?: number; items?: { id: string; qty: number }[]; note?: string };
      const gift = cleanGift(g as Gift), got = giftText(gift); if (!got) return new Response(JSON.stringify({ error: 'empty' }), { status: 400 });
      const b = this.snap();
      addMail(this.st as unknown as GameState, { from: 'แอดมิน', title: String(g.note || '').trim() ? '🎁 ของจากแอดมิน' : '🎁 ของขวัญจากแอดมิน', text: String(g.note ?? '').slice(0, 300), ...gift });   // (into the mailbox: the player claims it)
      this.dirty = true; await this.persist();
      this.send({ t: 'note', own: this.diff(b), text: '📬 มีจดหมายใหม่! เปิดที่ เมนู → 📬 จดหมาย' });
      return new Response(JSON.stringify({ ok: true, text: `ส่งเข้ากล่องจดหมายแล้ว: ${got}` }));
    }
    if (u.pathname === '/giveset') {   // (the back office) 🛡 set pieces (director 1 Dec): chosen set / rarity / slots, rolled like real drops, into the mailbox
      if (!this.st) return new Response(JSON.stringify({ error: 'nosave' }), { status: 400 });
      const g = JSON.parse(await req.text()) as { set: string; rar: number; slots: string[]; cls?: string; upg?: number; max?: boolean; note?: string };
      if (!SETS[g.set]) return new Response(JSON.stringify({ error: 'set' }), { status: 400 });
      const rar = Math.max(2, Math.min(5, Math.floor(Number(g.rar) || 4))), slots = [...new Set((g.slots ?? []).filter(x => (GEAR_SLOTS as string[]).includes(x)))];
      if (!slots.length) return new Response(JSON.stringify({ error: 'slots' }), { status: 400 });
      const cls = ['sword', 'archer', 'mage', 'cleric', 'assassin'].includes(String(g.cls)) ? String(g.cls) : String((this.st as { cls?: string }).cls ?? 'sword');
      const god = g.set === 'divine';   // (⚜ director 4 Dec: the GOD Set from the back office — the real GOD pieces, the hero's class weapon)
      const loot = slots.map(slot => {
        const base = god ? itemDef(slot === 'weapon' ? GOD_WEAPON[cls] : GOD_PIECE[slot]) : slot === 'weapon' ? cvTarget(rar, cls) : pickBase(Math.random, rar, undefined, slot);
        if (!base) return null;
        const upg = Math.max(0, Math.min(maxUpgrade(base.rarity, 100), Math.floor(Number(g.upg) || 0)));
        return { ...makeGearFor(base.id, !!g.max), qty: 1, set: g.set, ...(upg ? { upg } : {}) };
      }).filter(Boolean);
      const b = this.snap();
      if (!loot.length) return new Response(JSON.stringify({ error: 'item' }), { status: 400 });
      const m = addLootMail(this.st as unknown as GameState, { from: 'แอดมิน', title: `🛡 ${SETS[g.set].name} จากแอดมิน`, text: String(g.note ?? '').slice(0, 300) || 'ของขวัญจากแอดมิน' }, loot as never);
      if (!m) return new Response(JSON.stringify({ error: 'mail' }), { status: 400 });
      this.dirty = true; await this.persist();
      this.send({ t: 'note', own: this.diff(b), text: '📬 มีจดหมายใหม่! เปิดที่ เมนู → 📬 จดหมาย' });
      return new Response(JSON.stringify({ ok: true, text: `${SETS[g.set].name} x${loot.length} (${(loot as { id: string }[]).map(l => l.id).join(', ')})` }));
    }
    if (u.pathname === '/givegear') {   // (the back office) ⚔ gear with real affixes into the mailbox (a loot letter: gear keeps its rolls)
      if (!this.st) return new Response(JSON.stringify({ error: 'nosave' }), { status: 400 });
      const g = JSON.parse(await req.text()) as { item: string; qty?: number; upg?: number; max?: boolean; note?: string };
      const d = ITEMS[g.item]; if (!d || !isGear(d)) return new Response(JSON.stringify({ error: 'item' }), { status: 400 });
      const qty = Math.max(1, Math.min(10, Math.floor(Number(g.qty) || 1))), upg = Math.max(0, Math.min(maxUpgrade(d.rarity, 100), Math.floor(Number(g.upg) || 0)));
      const loot = Array.from({ length: qty }, () => ({ ...makeGearFor(d.id, !!g.max), qty: 1, ...(upg ? { upg } : {}) }));
      const b = this.snap();
      const m = addLootMail(this.st as unknown as GameState, { from: 'แอดมิน', title: '🎁 อุปกรณ์จากแอดมิน', text: String(g.note ?? '').slice(0, 300) || 'ของขวัญจากแอดมิน' }, loot as never);
      if (!m) return new Response(JSON.stringify({ error: 'mail' }), { status: 400 });
      this.dirty = true; await this.persist();
      this.send({ t: 'note', own: this.diff(b), text: '📬 มีจดหมายใหม่! เปิดที่ เมนู → 📬 จดหมาย' });
      return new Response(JSON.stringify({ ok: true, text: `${d.name}${upg ? ' +' + upg : ''} x${qty}${g.max ? ' (ค่าสูงสุด)' : ''}` }));
    }
    if (u.pathname === '/tping') return new Response(JSON.stringify({ on: this.state.getWebSockets().length > 0, lv: Number(this.st?.level) || 1, name: String((this.st as { name?: string } | null)?.name ?? '') }));   // 🤝 (another hero asks to trade)
    if (u.pathname === '/claim') { const c = await this.claim(); if (c.text) this.send({ t: 'note', own: c.own, text: c.text }); return new Response('{}'); }
    if (u.pathname === '/gid') return new Response(JSON.stringify({ gid: (this.st as { guildId?: string } | null)?.guildId ?? null, lv: Number(this.st?.level) || 1 }));
    // ⚔ PvP (src/systems/pvp.ts): the map room asks for the hero's fighting numbers, takes the war bag of a fallen hero,
    // and hands loot picked up from the battlefield ground to whoever reached it
    if (u.pathname === '/pvpstat') { const st = this.st as unknown as GameState | null; if (!st) return new Response('{}'); const d = derive(st, 0.5); return new Response(JSON.stringify({ pw: d.power, atk: d.atk, matk: d.matk, def: d.def, hp: d.maxHp, crit: d.crit, iv: d.attackInterval, cls: (st as { cls?: string }).cls ?? 'novice', lv: st.level, dr: d.dr, und: d.undying, ev: d.evade })); }
    if (u.pathname === '/pvpdie' && this.st) {
      const b = this.snap(), out = loseWarBag(this.st as unknown as GameState);
      this.dirty = true; await this.persist();
      const fp = u.searchParams.get('fpk') === '1';
      this.send({ t: 'note', own: this.diff(b), text: out.gold || out.items.length ? (fp ? '💀 ถูกล้มในดินแดนไร้กฎ — ของที่ฟาร์มได้รอบนี้ตกอยู่ที่พื้น' : '💀 ล้มในสมรภูมิ — ของที่ได้จากสมรภูมิรอบนี้ตกอยู่ที่พื้น') : fp ? '💀 ถูกล้มในดินแดนไร้กฎ' : '💀 ล้มในสมรภูมิ' });
      return new Response(JSON.stringify(out));
    }
    if (u.pathname === '/brrefund' && this.st) {   // ⚔ the round was called off (too few teams): the entry fee back, once
      const j = JSON.parse(await req.text()) as { id: number }, st = this.st as unknown as GameState & { brPaid?: number }, b = this.snap();
      if (st.brPaid !== j.id) return new Response('{}');
      st.gold += PVP_FEE; st.brPaid = -j.id; this.dirty = true; await this.persist();
      this.send({ t: 'note', own: this.diff(b), text: `⚔ รอบนี้ทีมไม่ครบ ${BR_MIN_TEAMS} ทีม — ยกเลิก คืนค่าเข้า 💰${PVP_FEE.toLocaleString()}` });
      return new Response('{}');
    }
    if (u.pathname === '/brout' && this.st) {   // ⚔ out of the round: the battlefield's monsters stop paying this hero
      const j = JSON.parse(await req.text()) as { id: number }, st = this.st as unknown as GameState & { brPaid?: number };
      if (st.brPaid === j.id) { st.brPaid = -j.id; this.dirty = true; await this.persist(); }
      return new Response('{}');
    }
    if (u.pathname === '/brreward' && this.st) {   // ⚔ the round's pay: winners / MVP gold + EXP, the team's chest rolls
      const j = JSON.parse(await req.text()) as { win: boolean; mvp: boolean; rolls: number }, st = this.st as unknown as GameState, b = this.snap();
      const pay = brPay(st, { win: !!j.win, mvp: !!j.mvp }), prizes: BrPrize[] = [];
      for (let i = 0; i < Math.max(0, Math.min(BR_CHESTS.length, Number(j.rolls) || 0)); i++) prizes.push(brRoll(st, Math.random));
      this.dirty = true; await this.persist();
      const txt = [j.win ? '🏆 ทีมคุณชนะ!' : '', j.mvp ? '⭐ MVP!' : '', pay.gold ? `💰${pay.gold.toLocaleString()} +${pay.exp.toLocaleString()} EXP` : '', prizes.length ? `📦 สุ่มจากกล่อง ${prizes.length} ครั้ง` : ''].filter(Boolean).join(' • ');
      this.send({ t: 'note', own: this.diff(b), text: txt });
      return new Response(JSON.stringify({ ...pay, prizes }));
    }
    if (u.pathname === '/pvpgain' && this.st) {
      const g = JSON.parse(await req.text()) as { gold?: number; item?: { id: string; qty: number; gear?: Record<string, unknown> } }, st = this.st as unknown as GameState, b = this.snap(), bag = warBag(st);
      if (g.gold) { st.gold += Math.max(0, Math.floor(g.gold)); bag.gold += Math.max(0, Math.floor(g.gold)); }
      if (g.item) {
        const full = () => { this.send({ t: 'note', text: '🎒 กระเป๋าเต็ม — เก็บของที่พื้นไม่ได้' }); return new Response(JSON.stringify({ error: 'bag' })); };
        if (g.item.gear) { if (st.inventory.length >= invSize(st)) return full(); const it = { ...(g.item.gear as object), uid: st.nextUid++ } as GameState['inventory'][number]; st.inventory.push(it); bag.items.push({ id: it.id, qty: 1, uid: it.uid }); }
        else { if (!addItem(st, g.item.id, g.item.qty)) return full(); bag.items.push({ id: g.item.id, qty: g.item.qty }); }
      }
      this.dirty = true; await this.persist(); this.send({ t: 'note', own: this.diff(b), text: '' });
      return new Response(JSON.stringify({ ok: true }));
    }
    if (u.pathname === '/kick') {   // (🔧 maintenance began) save, then send the game away with the message
      const b = JSON.parse(await req.text().catch(() => '{}') || '{}') as { msg?: string };
      await this.persist();
      for (const w of this.state.getWebSockets()) { try { w.send(JSON.stringify({ t: 'full', why: 'maint', n: 0, max: 0, msg: String(b.msg ?? '') })); w.close(4002, 'maint'); } catch { /* gone */ } }
      return new Response('{}');
    }
    if (u.pathname === '/wipe') {   // (the back office, 18 Nov: a cheater's account) the hero starts over: Lv1, nothing — the name stays
      const name = (this.st as { name?: string } | null)?.name ?? 'Aren';
      const fresh = newGameState() as unknown as St & { name?: string; compV?: number }; fresh.name = name; fresh.compV = COMP_V;
      this.st = fresh; this.mem = newMem(); this.dirty = true; await this.persist();
      for (const w of this.state.getWebSockets()) { try { w.close(1012, 'wiped'); } catch { /* gone */ } }   // (the game reconnects and takes the server's copy)
      return new Response('{}');
    }
    if (u.pathname === '/grantpet' && this.st) {   // (the back office, /admin/grantpet) quietly: the game only sees what it owns change (a 'note' with no text = no popup)
      const j = JSON.parse(await req.text()) as { mount?: string; wing?: string; pet?: string }, st = this.st as unknown as GameState & { wings?: string[]; mounts?: string[]; pets?: string[] }, b = this.snap(), got: string[] = [];
      if (j.pet === 'cloud' && !(st.pets ??= []).includes('cloud')) { st.pets.push('cloud'); got.push('pet:cloud'); }
      if (j.mount && j.mount in MOUNTS && !(st.mounts ??= []).includes(j.mount)) { st.mounts.push(j.mount); got.push('mount:' + j.mount); }
      if (j.wing && WING_BY_ID[j.wing] && !(st.wings ??= []).includes(j.wing)) { st.wings.push(j.wing); got.push('wing:' + j.wing); }
      if (got.length) { this.dirty = true; await this.persist(); this.send({ t: 'note', own: this.diff(b) }); }
      return new Response(JSON.stringify({ ok: true, got, pets: st.pets ?? [] }));   // (what the server sees — 30 Nov: "already has it" with no cloud in the save)
    }
    if (u.pathname === '/grantpet') return new Response(JSON.stringify({ ok: false, error: 'nostate' }));   // (the hero did not load: say so, never "already has it")
    if (u.pathname === '/grantvip') {   // 👑 (the back office) VIP days given by hand
      if (!this.st) return new Response('{}', { status: 404 });
      const j = JSON.parse(await req.text()) as { days: number }, days = Math.max(1, Math.min(30, Math.floor(Number(j.days) || 1))), b = this.snap();
      grantVip(this.st as unknown as GameState, days);
      this.dirty = true; await this.persist(); this.send({ t: 'note', own: this.diff(b), text: `👑 ได้รับ VIP ${days} วัน จากทีมงาน!` });
      return new Response('{}');
    }
    if (u.pathname === '/grantwing' && this.st) {   // (the back office) a wing given by hand — the invite reward for a checked case
      const j = JSON.parse(await req.text()) as { wing: string }, st = this.st as unknown as GameState & { wings?: string[] }, b = this.snap();
      if (!(st.wings ?? []).includes(j.wing)) (st.wings ??= []).push(j.wing);
      this.dirty = true; await this.persist(); this.send({ t: 'note', own: this.diff(b), text: '🪽 ได้รับปีกดาราสหาย (Limited) — รางวัลชวนเพื่อนครบ! ใส่ได้ที่ กระเป๋า → ⛈ ผู้ติดตาม' });
      return new Response('{}');
    }
    if (u.pathname === '/refpay') {   // 🤝 a friend I invited reached a step (Lv15 / 25 / 35): the same reward as the friend
      if (!this.st) return new Response('{}', { status: 503 });   // (the hero did not load: the friend's object tries again later)
      const j = JSON.parse(await req.text()) as { name: string; step: number }, i = Math.floor(Number(j.step)), b = this.snap();
      if (!REF_STEPS[i]) return new Response('{}', { status: 400 });
      const got = refStep(this.st as unknown as Parameters<typeof refStep>[0], i);
      this.dirty = true; await this.persist();
      await flag(this.env, this.id, 'refer', `inviter, friend step Lv${REF_STEPS[i].lv}: ${got.join(',') || 'owned'}`);
      this.send({ t: 'note', own: this.diff(b), text: `🤝 เพื่อน ${String(j.name).slice(0, 16)} ถึง Lv${REF_STEPS[i].lv}! ได้ ${refStepText(i, got)}` });
      return new Response('{}');
    }
    if (u.pathname === '/pnote') { this.send(JSON.parse(await req.text())); return new Response('{}'); }   // 👥 (the chat-world room) a party note for the game
    if (u.pathname === '/pnear') {   // 👥 (the map room) this many party friends are near right now
      const j = JSON.parse(await req.text()) as { n?: number; ham?: boolean }, n = Math.max(0, Math.min(3, Math.floor(Number(j.n) || 0))), ham = n > 0 && j.ham === true;
      this.mem.pnear = n; this.mem.pham = ham; this.mem.pnearT = Date.now(); this.send({ t: 'pnear', n, ham, until: Date.now() + PNEAR_MS }); return new Response('{}');
    }
    if (u.pathname === '/lv') return new Response(JSON.stringify({ dp: this.st ? divinePower(this.st as unknown as GameState) : 0, dps: this.st ? heroDps(this.st as unknown as GameState) : 0, own: this.st ? ownLooks(this.st as unknown as GameState) : null, lv: Number(this.st?.level) || 1, sup: this.st && !(this.st as { supHide?: boolean }).supHide ? supTier(this.st as unknown as GameState) : 0, pl: this.st ? plateLook(this.st as unknown as GameState) : 0, cls: String(this.st?.cls ?? '') }));   // (🎟 pl: the season plate worn)   // (rooms ask: the damage cap uses the server's level)
    if (u.pathname === '/merge') {   // the game's save: only the harmless fields are taken (the first save of a new account seeds it)
      const body = JSON.parse(await req.text()) as { data?: St };
      if (!body.data || typeof body.data !== 'object' || typeof body.data.version !== 'number') return new Response(JSON.stringify({ error: 'data' }), { status: 400 });
      let newVip = false;
      if (!this.st) {   // a new account's first save: a fresh character (a save edited before going online brings nothing)
        this.st = startNewGame() as unknown as St; ensureHomeVillage(this.st as unknown as GameState);
        for (const k of CLIENT_KEYS) if (k in body.data) this.st[k] = body.data[k];
        (this.st as { compV?: number }).compV = COMP_V;   // (🎁 the 4 Dec gift is for the heroes who were there, not new accounts)
        { const v = this.st as { vipUntil?: number; vipTier?: number }; v.vipUntil = Date.now() + NEW_VIP_MS; v.vipTier = 1; (v as { vipNew?: number }).vipNew = 1; newVip = true; }   // 👑 (director 9 Dec) every new player: VIP 1 day
      }
      else {
        const was = this.st.name;
        for (const k of CLIENT_KEYS) if (k in body.data) this.st[k] = body.data[k];
        // 🛡 the name: only a name this account owns (its account name / one of its characters) — never someone else's
        if (this.st.name !== was) { const n = String(this.st.name ?? '').slice(0, 16), key = n.toLowerCase(); let ok = false;
          try { ok = !!(await this.env.DB.prepare('SELECT 1 AS x FROM accounts WHERE id = ? AND name_key = ? UNION SELECT 1 AS x FROM char_names WHERE id = ? AND name_key = ?').bind(this.id, key, this.id, key).first()); } catch { ok = false; }
          if (!ok) this.st.name = was; }
      }
      { const g = this.st as unknown as GameState, d = derive(g); g.hp = Math.max(0, Math.min(Number(g.hp) || 0, d.maxHp)); g.mp = Math.max(0, Math.min(Number(g.mp) || 0, d.maxMp)); }   // (🛡 HP / MP never above the max)
      const cbtNew = this.cbtLetter();   // (a game that only saves — idle, or its socket never came back — gets the CBT letter too)
      this.dirty = true; await this.persist();
      if (cbtNew) this.send({ t: 'note', own: { mail: (this.st as { mail?: unknown }).mail }, text: '📬 ของขวัญ CBT (VIP 7 วัน) รออยู่ในกล่องจดหมาย — กดซองจดหมายด้านบน' });
      if (newVip) this.send({ t: 'note', own: { vipUntil: (this.st as { vipUntil?: number }).vipUntil, vipTier: 1 }, text: '👑 ยินดีต้อนรับ! ผู้เล่นใหม่ได้ VIP ฟรี 1 วัน — EXP x1.5 เดินเร็ว กระเป๋า +20 ช่อง' });
      return new Response(JSON.stringify({ rev: this.rev, at: this.at }));
    }
    if ((u.pathname === '/pay' || u.pathname === '/payb' || u.pathname === '/raidpay') && this.st) await passSeason(this.env);   // (🎟)
    // 📱 (6 Dec, player report: "one hero split in two, a roaming boss each in two channels") a second device opens the hero and
    //  the first is told to stop (net/devices.ts) — but its map room stayed open, and the room pays by account: two channels,
    //  two bosses, one hero paid twice. A room's pay now comes with the game it was earned from; only the game holding the
    //  hero now is paid (an old game sends none: paid as before; no game connected at all: paid — a network blip)
    if ((u.pathname === '/pay' || u.pathname === '/payb') && this.st) {
      const g = u.searchParams.get('g') ?? '', live = this.state.getWebSockets().map(w => ((w as WSX).deserializeAttachment() as { g?: string } | null)?.g ?? '').filter(Boolean);
      if (g && live.length && !live.includes(g)) {
        const now = Date.now(); if (now - ((this as { twoG?: number }).twoG ?? 0) > 600000) { (this as { twoG?: number }).twoG = now; await flag(this.env, this.id, 'twoGames', `paid from a game stopped by another device • ${u.pathname}`); }
        return new Response('{}');
      }
    }
    if (u.pathname === '/pay' && this.st) {   // the map room: a monster died and this player did a fair share
      await this.payOne(JSON.parse(await req.text())); await this.later();
      return new Response('{}');
    }
    if (u.pathname === '/adopt') {   // (the back office) this account takes over a hero moved from another account
      await this.load(u.searchParams.get('id') ?? ''); const data = JSON.parse(await req.text()) as St;
      if (!data || typeof data !== 'object' || typeof data.version !== 'number') return new Response('{}', { status: 400 });
      this.st = data; this.dirty = true; await this.persist();
      const own: St = {}; for (const k of Object.keys(this.st)) if (!CLIENT_KEYS.has(k)) own[k] = this.st[k];
      this.send({ t: 'note', own, text: '🔁 ทีมงานย้ายตัวละครเดิมของคุณมาที่บัญชีนี้แล้ว — แนะนำ: เมนู → 🔗 ผูกบัญชี Google เพื่อไม่ให้หายอีก' });
      return new Response(JSON.stringify({ ok: true }));
    }
    if (u.pathname === '/raidpay' && this.st) {   // ⚔ the village raid's chest for a defender (from the raid room)
      const b = JSON.parse(await req.text()) as { mvp?: boolean; won?: boolean }, sn = this.snap(), eb = this.eSnap();
      // the chest comes by mail (a full bag loses nothing; director: players look for it in the mailbox) — EXP at once
      const st = this.st as unknown as GameState, c = raidChest(st.level, !!b.mvp, !!b.won); gainExp(st, c.exp); passAdd(st, PASS_SEASON, 'raid', Date.now()); this.eAdd('raidChest', eb);
      addMail(st, { from: 'หมู่บ้านกลาง', title: `🎁 หีบผู้พิทักษ์${b.mvp ? ' 🏅 MVP x2' : ''}`, text: `ขอบคุณที่ช่วยป้องกันหมู่บ้านกลาง${b.won ? ' — ป้องกันสำเร็จ!' : ''} (ได้ EXP +${c.exp.toLocaleString()} แล้ว)`, gold: c.gold, items: c.items, until: Date.now() + 7 * 86400000 });
      await this.later();
      this.send({ t: 'note', own: this.diff(sn), text: `📬 หีบผู้พิทักษ์${b.mvp ? ' (MVP x2)' : ''} ส่งเข้ากล่องจดหมายแล้ว — 💰${c.gold.toLocaleString()} + ผลึกมานา x${c.items[0].qty} + ยาฟื้นพลังใหญ่ x${c.items[1].qty} • EXP +${c.exp.toLocaleString()}` });
      return new Response('{}');
    }
    if (u.pathname === '/tdpay' && this.st) {   // ⚔ the team dungeon's boss fell (from its room): this hero's pay, once per run
      const b = JSON.parse(await req.text()) as { n?: number; k?: number; secs?: number; lv?: number; party?: string }, sn = this.snap(), eb = this.eSnap();
      const cur = (this.st as { tdg?: { cur?: { party?: string } } }).tdg?.cur;
      if (!cur || cur.party !== String(b.party ?? '')) return new Response('{}');   // (another party's room: nothing)
      const out = this.run('tdPay', { n: b.n, k: b.k, secs: b.secs, lv: b.lv }); this.eAdd('tdPay', eb);
      if (!(out.r as { refused?: string } | null)?.refused) { await this.later(); await this.persist(); this.send({ t: 'tdres', r: out.r, own: this.diff(sn) }); }
      return new Response('{}');
    }
    if (u.pathname === '/wkpay' && this.st) {   // 🏆 a weekly-board place (from wkPayout): the 7-day title + the gift letter, once
      const b = JSON.parse(await req.text()) as { w?: number; k?: string; rank?: number }, sn = this.snap();
      if (WK_BOARDS.some(q => q.k === b.k) && wkPay(this.st as unknown as GameState, Number(b.w) || 0, b.k as WkBoard, Number(b.rank) || 0, Date.now())) { await this.later(); this.send({ t: 'note', own: this.diff(sn), text: '🏆 คุณติดอันดับประจำสัปดาห์! รางวัลอยู่ใน 📬 จดหมาย' }); }
      return new Response('{}');
    }
    if (u.pathname === '/arenapay' && this.st) {   // ⚔ the Golden Temple round's share of the pot (from its room): a letter with the gold, once a round
      const b = JSON.parse(await req.text()) as { r?: number; gold?: number; rank?: number; champ?: boolean; k?: number; d?: number; n?: number; cname?: string }, sn = this.snap();
      const r = Number(b.r) || 0, gold = Math.max(0, Math.min(1_000_000, Math.floor(Number(b.gold) || 0)));
      if (r && gold) {
        addMail(this.st as unknown as GameState, { id: 'arena-' + r, from: 'วิหารทองคำ', title: b.champ ? '👑 แชมป์ศึกวิหารทองคำ!' : '⚔ ส่วนแบ่งศึกวิหารทองคำ', text: `${b.champ ? 'คุณคือแชมป์รอบนี้! ' : b.cname ? `แชมป์รอบนี้: ${String(b.cname).slice(0, 24)} • ` : ''}คุณได้อันดับ ${Number(b.rank) || 0} จาก ${Number(b.n) || 1} คน • ล้ม ${Number(b.k) || 0} ตาย ${Number(b.d) || 0} • รางวัลตามอันดับ`, gold });
        await this.later(); this.send({ t: 'note', own: this.diff(sn), text: `📬 ส่วนแบ่งศึกวิหารทองคำ 💰${gold.toLocaleString()} — เปิดที่ เมนู → 📬 จดหมาย` });
      }
      return new Response('{}');
    }
    if (u.pathname === '/wbpay' && this.st) {   // 🌋 world boss rewards (from its room): into the mailbox, each one once
      const b = JSON.parse(await req.text()) as { ev?: string; list?: { kind: string; arg: number }[] }, sn = this.snap(); let any = false;
      for (const x of (b.list ?? []).slice(0, 6)) if ((x.kind === 'rank' || x.kind === 'mile' || x.kind === 'kill' || x.kind === 'last' || x.kind === 'top') && giveWb(this.st as unknown as GameState, String(b.ev ?? ''), x.kind, Number(x.arg) || 0)) any = true;
      if (any) { await this.later(); this.send({ t: 'note', own: this.diff(sn), text: '📬 รางวัลบอสโลกมาแล้ว! เปิดที่ เมนู → 📬 จดหมาย' }); }
      return new Response('{}');
    }
    if (u.pathname === '/payb' && this.st) {   // the map room: the kills of the last few seconds in one call (saves the daily quota)
      const b = JSON.parse(await req.text()) as { list?: unknown[] };
      for (const p of (b.list ?? []).slice(0, 60)) await this.payOne(p as never);
      await this.later(); return new Response('{}');
    }
    return new Response('{}', { status: 404 });
  }
  /** the CBT gift not claimed yet: a letter in the mailbox (director) — checked on connect and on every action (a game that
   *  stayed on the old server through a deploy gets it as soon as it does anything); true = the letter was just added */
  private cbtLetter() {
    const st = this.st as unknown as GameState | null;
    if (!st || !CBT_ACTIVE || cbtGot(st) || mailOf(st).some(m => m.id === 'cbt')) return false;
    addMail(st, { id: 'cbt', kind: 'cbt', from: 'ทีมงาน Mourncrown', title: '🎁 ของขวัญผู้ทดสอบ CBT', text: 'ขอบคุณที่มาช่วยทดสอบเกมนะครับ! กดรับ VIP 7 วัน + ฉายา「ผู้บุกเบิก」+ ของใช้ ได้เลย (ตอนเปิด OBT ข้อมูล CBT จะถูกล้าง ยกเว้นของ limited ที่จะประกาศภายหลัง)' });
    return true;
  }
  /** letters to everyone (D1 mail_all) this hero has not had yet go into the mailbox; true = some came */
  private async mailAll() {
    const st = this.st as unknown as GameState & { mailAll?: number }, since = st.mailAll ?? 0;
    try {
      const rows = (await this.env.DB.prepare('SELECT id, at, title, text, gift, until FROM mail_all WHERE id > ? ORDER BY id LIMIT 20').bind(since).all<{ id: number; at: number; title: string; text: string; gift: string; until: number }>()).results;
      if (!rows.length) return false;
      return takeMailAll(st, rows) > 0 || st.mailAll !== since;
    } catch { return false; }
  }
  /** one monster's reward for this player (the game gets a 'pay' note with the loot) */
  private async payOne(p: { n: number; sid: number; key: string; kind: string; boss: boolean; elite: boolean; share: number; wb?: boolean; lv?: number; killer?: boolean }) {
    await xmasState(this.env);   // (🎄 the room's kills pay EXP with the Christmas ladder too)
    if (p.wb) {
      // (23 Nov: one account struck down roaming bosses on maps 20 and 6 in the same minute — two devices / a game in two map
      //  rooms) a boss pays only on the map this hero's game last entered; a room for another map is refused and flagged
      const here = this.mem.map, same = here === p.n || (isHeaven(here) && isHeaven(p.n)) || (isDivine(here) && isDivine(p.n));
      if (this.mem.mapAt && !same) { const now = Date.now(); if (now - ((this as { twoT?: number }).twoT ?? 0) > 600000) { (this as { twoT?: number }).twoT = now; await flag(this.env, this.id, 'twoMaps', `boss on map ${p.n} while in map ${here}`); } if (!(Number(p.share) >= 0.02)) { this.send({ t: 'pay', sid: p.sid, r: { refused: 'quiet' }, own: {} }); return; } }   // (only noted: a hero who really fought it — 2%+ of its damage, the room counts it — is paid; the server's map was stale)
      // (24 Nov) …and only after being on that map WB_STAY ms: jumping in from another map as it falls pays nothing
      if (this.mem.mapAt && Date.now() - this.mem.mapAt < WB_STAY && !(Number(p.share) >= 0.05)) { this.send({ t: 'pay', sid: p.sid, r: { refused: 'quiet' }, own: {} }); return; }   // (jumped in as it fell, barely hit: no pay, no message)
      // (🐞 4 Dec: a boss paid after the hero went home left the server thinking he was still on the boss's map — the village-only
      //  class ticket / weapon change said 'go home first' in the village; the boss's map is used for this pay only)
      const wbBack = this.mem.mapAt && this.mem.map !== p.n ? this.mem.map : null;
      if (this.mem.map !== p.n) { this.mem.map = p.n; if (wbBack === null) this.mem.dmgT = Date.now() - 10000; }
      const eb = this.eSnap(), out = this.run('wbKill', { sid: p.sid, key: p.key, kind: p.kind, lv: p.lv, share: p.share, killer: !!p.killer });
      if (wbBack !== null) this.mem.map = wbBack;
      this.eAdd('wbKill', eb); await this.sboxGrant(out); await this.sslGrant(out); this.send({ t: 'pay', sid: p.sid, ...out }); return;
    }
    const st = p.n === WILD ? null : isHeaven(p.n) ? heavenStage() : isDivine(p.n) ? divStage(p.n) : STAGES[p.n - 1], L = st?.land, mob = L ? [...L.mobs, L.boss].find(m => m.key === p.key) : null;
    // (24 Nov: kxkxkx had 137 of 143 kills refused 'kind') a room's late pay for the map the hero has just LEFT used to make
    //  that old map "where the hero is" — every kill on the real map was then refused until the next map change. Now the old
    //  map is used for this one pay only; only a hero whose memory was lost (no map entered since) is placed by the room.
    const keepMap = this.mem.mapAt && this.mem.map !== p.n ? this.mem.map : null;
    this.mem.spawns.set(p.sid, { key: p.key, elite: p.elite, boss: p.boss }); if (this.mem.map !== p.n) { this.mem.map = p.n; if (keepMap === null) this.mem.dmgT = Date.now() - 10000; }   // (memory lost / just arrived: a fresh 10 s of damage, never zero)
    this.mem.roomLv = isHeaven(p.n) ? Math.max(1, Math.min(120, Number(p.lv) || 0)) : 0;   // (🪽 the room says the monster's level — only on its own pay, never from a game)
    const eb = this.eSnap(), out = this.run('kill', { sid: p.sid, kind: p.kind, key: p.key, name: mob?.name ?? p.key, size: mob?.size ?? 40, boss: p.boss, share: p.share }); this.mem.roomLv = 0;
    if (keepMap !== null) this.mem.map = keepMap;   // (back to the map the hero is really on)
    this.eAdd('roomKill', eb); await this.sboxGrant(out); await this.sslGrant(out); this.send({ t: 'pay', sid: p.sid, ...out });   // (🐞 12 Dec: the common monsters' SSL chance was only granted on the game's own kills, never the room's)
  }
  /** (🐞 15 Dec: "killed it, server refused (spawn)" — 13 heroes, up to 10-15% of their dungeon / tower kills) every message
   *  waits on the database (maintenance, town, events…) before its turn: a 'kill' could overtake the 'spawns' sent just before
   *  it and was refused. One message at a time, in the order the game sent them. */
  private mq: Promise<void> = Promise.resolve();
  webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (data === 'ping') { try { ws.send('pong'); } catch { /* closing */ } return Promise.resolve(); }
    const p = this.mq.then(() => this.onMsg(ws, data));
    this.mq = Promise.race([p.catch(() => undefined), new Promise<void>(r => setTimeout(r, 15000))]);   // (a stuck message never holds the rest more than 15 s)
    return p;
  }
  private async onMsg(ws: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string' || data.length > 20000) return;
    const me = (ws as WSX).deserializeAttachment() as { id: string };
    { const mt = await maintOf(this.env); if (mt && !isAdminId(this.env, me.id)) { try { ws.send(JSON.stringify({ t: 'full', why: 'maint', n: 0, max: 0, msg: mt.msg })); ws.close(4002, 'maint'); } catch { /* gone */ } return; } }   // (🔧 maintenance)
    await this.load(me.id);
    let m: { t?: string; q?: number; name?: string; args?: unknown }; try { m = JSON.parse(data); } catch { return; }
    if (m.t === 'hb') { if (Date.now() - this.helloT > 60000) await this.hello('/hello'); if (this.st) { const b = this.snap(); if (await this.mailAll()) { await this.later(); this.send({ t: 'note', own: this.diff(b), text: '📬 มีจดหมายใหม่! เปิดที่ เมนู → 📬 จดหมาย' }); } if (this.cbtLetter()) { await this.later(); this.send({ t: 'note', own: { mail: (this.st as { mail?: unknown }).mail }, text: '📬 ของขวัญ CBT (VIP 7 วัน) รออยู่ในกล่องจดหมาย — กดซองจดหมายด้านบน' }); } } return; }   // (the game: still here — counts the minutes played for the money cap)
    if (m.t === 'sync' && this.st) { const own: St = {}; for (const k of Object.keys(this.st)) if (!CLIENT_KEYS.has(k)) own[k] = this.st[k]; ws.send(JSON.stringify({ t: 'note', own })); return; }   // (the game did something the server refused: its whole copy)
    if ((m.t === 'away' || m.t === 'back') && this.st) {   // 🌙 the game was hidden / shown (screen off, app in the background): the offline trip counts only while away
      const now = Date.now(), ch = m.t === 'away' ? offAway(this.st as unknown as GameState, now) : offBack(this.st as unknown as GameState, now);
      if (ch) { await this.later(); ws.send(JSON.stringify({ t: 'note', own: { off: (this.st as { off?: unknown }).off ?? null } })); }
      return;
    }
    if (m.t !== 'act' || typeof m.name !== 'string') return;
    if (this.st && OFF_STOP.has(m.name) && offBack(this.st as unknown as GameState, Date.now())) await this.later();   // (🌙 playing = back: a trip still counting stops here)
    // (18 Nov: an account sent 'wbKill' itself 6,281 times in a day — 38M gold, Lv1→100) the roaming boss's pay comes ONLY
    //  from the map room (payOne), never from the game
    if (ROOM_ONLY.has(m.name)) { ws.send(JSON.stringify({ t: 'r', q: m.q, r: { refused: 'action' }, own: {} })); if (!(this as { roFlag?: boolean }).roFlag) { (this as { roFlag?: boolean }).roFlag = true; await flag(this.env, this.id, 'roomOnly', m.name); } return; }
    if (Date.now() - this.helloT > 300000) this.hello('/hello');
    if (this.cbtLetter()) { await this.later(); ws.send(JSON.stringify({ t: 'note', own: { mail: (this.st as { mail?: unknown }).mail }, text: '📬 ของขวัญ CBT (VIP 7 วัน) รออยู่ในกล่องจดหมาย — กดซองจดหมายด้านบน' })); }   // (still playing: keep counting me online)
    if (!this.st) { ws.send(JSON.stringify({ t: 'r', q: m.q, r: { refused: 'nostate' }, own: {} })); return; }
    if (snakeGift(this.st as unknown as GameState, Date.now())) {   // (🐍 a game that stayed connected through the update: the gift on its next action, not only on connect)
      const b0 = this.snap(); addMail(this.st as unknown as GameState, { id: 'snake', from: 'ทีมงาน Mourncrown', title: '🐍 ของขวัญเปิดเซิร์ฟ: งูน้อยนาคราช', text: 'ขอบคุณที่มาเล่นช่วงเปิดเซิร์ฟ! งูน้อยนาคราชเป็นของคุณแล้ว (ถาวร) — เลื้อยตามตัว และช่วยแบกของ: กระเป๋า +5 ช่องตอนพาออกมา • เปิดได้ที่ กระเป๋า → ⛈ ผู้ติดตาม' });
      await this.later(); ws.send(JSON.stringify({ t: 'note', own: { ...this.diff(b0), pets: (this.st as { pets?: string[] }).pets, snakeGot: (this.st as { snakeGot?: number }).snakeGot, snakeOff: (this.st as { snakeOff?: boolean }).snakeOff ?? null, mail: (this.st as { mail?: unknown }).mail }, text: '🐍 ได้รับของขวัญเปิดเซิร์ฟ: งูน้อยนาคราช! (กระเป๋า → ผู้ติดตาม)' }));
    }
    const gid = (this.st as { guildId?: string }).guildId;
    if (this.goalSend.length && gid) { const g = this.goalSend; this.goalSend = []; try { await this.gstub(gid).fetch(new Request('https://g/goal', { method: 'POST', body: JSON.stringify({ pid: this.id, ups: g }) })); } catch { /* next time */ } }
    await townInfo(this.env);   // (the broken central buildings: the rules read them)
    await altarState(this.env);   // (🔥 the altar event's EXP bonus: the rules read it)
    await xmasState(this.env);   // (🎄 the Christmas trees' EXP ladder: the rules read it)
    await passSeason(this.env);   // (🎟 the season pass's season: the rules read it)
    await skinEvent(this.env);   // (🎁 the skin chest event)
    const fw0 = !!this.st && fwGift(this.st as never);   // (🌅 the farewell: gold / diamonds / VIP full before the action — systems/farewell.ts)
    if (fw0) this.dirty = true;
    const eb = this.eSnap();
    const out = MARKET.has(m.name) ? await this.market(m.name, (m.args ?? {}) as Record<string, unknown>)
      : CBT.has(m.name) ? await this.cbt(m.name)
      : ['guildCreate', 'guildBrowse', 'guildJoinReal', 'guildLeave'].includes(m.name) ? await this.guildMeta(m.name, (m.args ?? {}) as Record<string, unknown>)
      : ['charCreate', 'charSwitch'].includes(m.name) ? await this.chars(m.name, (m.args ?? {}) as Record<string, unknown>)
      : m.name === 'refInfo' || m.name === 'refUse' ? await this.refer(m.name, (m.args ?? {}) as Record<string, unknown>)
      : m.name.startsWith('trade') ? await this.trade(m.name, (m.args ?? {}) as Record<string, unknown>)
      : m.name === 'sboxOpen' ? await this.sboxOpen((m.args ?? {}) as Record<string, unknown>)
      : m.name === 'sboxBuy' ? await this.sboxBuy((m.args ?? {}) as Record<string, unknown>)
      : m.name === 'promoOpen' ? await this.promoOpen((m.args ?? {}) as Record<string, unknown>)
      : m.name === 'promoInfo' ? { r: { on: await promoOn(this.env) }, own: {} }
      : m.name === 'fuseInfo' ? { r: { on: await fuseOn(this.env) }, own: {} }
      : m.name === 'eggInfo' ? await this.eggInfo()
      : m.name === 'eggMelt' ? await this.eggDo('melt', (m.args ?? {}) as Record<string, unknown>)
      : m.name === 'eggBuy' ? await this.eggDo('buy', (m.args ?? {}) as Record<string, unknown>)
      : m.name === 'xmasInfo' ? await this.xmasDo('info', {})
      : m.name === 'xmasGive' ? await this.xmasDo('give', (m.args ?? {}) as Record<string, unknown>)
      : m.name === 'altarInfo' ? await this.altarInfo()
      : m.name === 'altarOffer' ? await this.altarDo('offer', (m.args ?? {}) as Record<string, unknown>)
      : m.name === 'altarBuy' ? await this.altarDo('buy', (m.args ?? {}) as Record<string, unknown>)
      : m.name === 'altarTop' ? { r: await altarTop(this.env), own: {} }
      : m.name === 'gearFuse' && !fwOn() && !(await fuseOn(this.env)) ? { r: { refused: 'closed' }, own: {} }
      : m.name === 'townDonate' ? await this.townDonate((m.args ?? {}) as Record<string, unknown>)
      : m.name === 'townInfo' ? { r: await this.townView(), own: {} }
      : m.name.startsWith('party') ? { r: await this.party(m.name, (m.args ?? {}) as Record<string, unknown>), own: {} }
      : m.name === 'tdEnter' ? await this.tdEnter((m.args ?? {}) as Record<string, unknown>)
      : m.name === 'tdScroll' ? await this.tdScroll()
      : gid && GUILD_ACTS.has(m.name) ? await this.guildAct(gid, m.name, m.args) : (this.arenaClosed = m.name === 'enterMap' && isArena(Number((m.args as { n?: number })?.n)) && !isRelax(Number((m.args as { n?: number })?.n)) && !isAdminId(this.env, this.id) ? arenaPhase(await arenaOf(this.env), Date.now()) === 'closed' : false, this.run(m.name, m.args));
    this.eAdd(m.name, eb);
    if (this.st && (fwGift(this.st as never) || fw0)) { const v = this.st as { gold?: number; diamonds?: number; vipUntil?: number; vipTier?: number }; Object.assign(out.own, { gold: v.gold, diamonds: v.diamonds, vipUntil: v.vipUntil, vipTier: v.vipTier }); this.dirty = true; }   // (🌅 refilled after it too)
    if (m.name === 'kill') { await this.sboxGrant(out); await this.sslGrant(out); }
    if (m.name === 'dungeonClear') await this.luckyGrant(out);
    if (Object.keys(out.own).length) { await this.later(); await this.eFlush(); if (SAVE_NOW.has(m.name)) await this.persist(); }   // (🐞 4 Dec: costly actions are written at once — a restart within 30 s lost nothing else, but could lose these)
    ws.send(JSON.stringify({ t: 'r', q: m.q, ...out }));
    if (m.name === 'kill') await this.killNote((out.r as { refused?: string } | null)?.refused);
  }
  async webSocketClose(ws: WebSocket) { try { ws.close(); } catch { /* already */ } { const me = (() => { try { return (ws as WSX).deserializeAttachment() as { id?: string } | null; } catch { return null; } })(); if (!this.st && me?.id) await this.load(me.id).catch(() => null); }   // (🌙 woken from hibernation by the close: read the hero so an armed offline trip starts)
    if (this.st && !this.state.getWebSockets().filter(w => w !== ws).length && offAway(this.st as unknown as GameState, Date.now())) this.dirty = true; await this.persist(); await this.eFlush(true); if (!this.state.getWebSockets().filter(w => w !== ws).length) await this.hello('/bye'); }
  /** ⚔ the team dungeon's door: the party (members, levels) from the server's own book — never what the game says */
  private async tdEnter(a: Record<string, unknown>) {
    const r = await this.party('partyInfo', {}) as { p?: { id: string; members: { id: string; lv: number }[] } | null; refused?: string };
    if (r.refused) return { r: { refused: r.refused }, own: {} };
    const p = r.p ? { id: r.p.id, members: r.p.members.map(m => ({ id: m.id, lv: m.lv })) } : null;
    return this.run('tdEnter', { n: Number(a.n) || 0, party: p, me: this.id });
  }
  /** 📜 the bond scroll: checked here, the room says yes (its run is on, no scroll running), then the scroll is taken */
  private async tdScroll() {
    const c = this.run('tdScrollCheck', {}) as { r: { refused?: string; room?: string } }; if (c.r?.refused || !c.r?.room) return { r: c.r, own: {} };
    let j: { ok?: boolean; refused?: string; ms?: number };
    try { j = await (await this.env.ROOM.get(this.env.ROOM.idFromName(c.r.room)).fetch(new Request('https://r/tdbuff', { method: 'POST', body: '{}' }))).json(); } catch { return { r: { refused: 'offline' }, own: {} }; }
    if (!j.ok) return { r: { refused: j.refused ?? 'wait' }, own: {} };
    const u = this.run('tdScrollUse', {}) as { r: Record<string, unknown>; own: Record<string, unknown> };
    return { r: { ...u.r, ms: j.ms }, own: u.own };
  }
  /** 👥 party actions go to the parties' book in the chat-world room, with this hero's own name and level (never the game's) */
  private async party(name: string, a: Record<string, unknown>) {
    const op = ({ partyInvite: 'invite', partyAnswer: 'answer', partyLeave: 'leave', partyKick: 'kick', partySay: 'say', partyInfo: 'info', partyWhere: 'where', partyLMake: 'lmake', partyLJoin: 'ljoin', partyLSet: 'lset', partyLStart: 'lstart', partyLInvite: 'linvite' } as Record<string, string>)[name];
    if (!op || !this.st) return { refused: 'action' };
    const body = { op, id: this.id, name: String(this.st.name ?? ''), lv: Number(this.st.level) || 1, to: typeof a.to === 'string' ? a.to.slice(0, 40) : undefined, yes: !!a.yes, text: typeof a.text === 'string' ? a.text.slice(0, 90) : undefined, room: typeof a.room === 'string' ? a.room.slice(0, 32) : undefined,
      cls: String(this.st.cls ?? ''), n: a.n !== undefined ? Number(a.n) || 0 : undefined, code: typeof a.code === 'string' ? a.code.slice(0, 4) : undefined, ready: a.ready !== undefined ? !!a.ready : undefined, fk: typeof a.fk === 'string' ? a.fk.slice(0, 12) : undefined };
    try { return await (await this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r/party', { method: 'POST', body: JSON.stringify(body) }))).json(); } catch { return { refused: 'offline' }; }
  }
  /** the online counter (a map in the chat-world room): hello on connect and now and then while playing, bye on leaving */
  helloT = 0;
  private async hello(path: '/hello' | '/bye') {
    this.helloT = Date.now();
    try {
      const j = await (await this.env.ROOM.get(this.env.ROOM.idFromName('chat-world')).fetch(new Request('https://r' + path, { method: 'POST', body: JSON.stringify({ id: this.id }) }))).json() as { n?: number; ann?: { id: number; text: string; until: number } };
      if (path === '/hello' && typeof j.n === 'number') this.send({ t: 'on', n: typeof (j as { shown?: number }).shown === 'number' ? (j as { shown: number }).shown : j.n });   // (🤖 the number shown counts the village heroes too)
      if (path === '/hello') this.send({ t: 'party', p: (j as { party?: unknown }).party ?? null, quiet: 1 });   // (👥 the party, fresh on connect and every 2 minutes)
      if (path === '/hello') this.send({ t: 'town', ...(await this.townView()) });
      if (path === '/hello') await this.refCheck().catch(() => undefined);   // (🤝 referral rewards, when earned)   // (🏘 the central buildings + the next raid: the game's warning bar)
      if (path === '/hello' && j.ann) this.send({ t: 'ann', id: j.ann.id, text: j.ann.text, until: j.ann.until });   // (📢 the admin's announcement: the game shows it once)   // (the 🟢 online count on the game's screen: fresh every 2 minutes, no extra request)
    } catch { /* not counted this time */ }
  }
}

// ===== a real guild: one shared copy for every member =====
// The same guild rules (src/systems/guild.ts through the handlers) run here on the one copy, with the acting member's
// character alongside; the answer carries both. Other online members are told so their games show the change.
type G = Omit<GuildState, 'me'> & { me?: string };
export class Guild {
  g: G | null = null; loaded = false; mems = new Map<string, Mem>();
  constructor(private state: DOState & { storage: { get(k: string): Promise<unknown>; put(k: string, v: unknown): Promise<void> } }, private env: Env) {}
  private async load() { if (!this.loaded) { this.g = (await this.state.storage.get('g') as G | undefined) ?? null; if (this.g) this.g.real = true; this.loaded = true; } }
  private gs(gid: string) { return this.env.GUILD.get(this.env.GUILD.idFromName(gid)); }
  /** this guild as GameState for the rules (no member acting) */
  private asSt(): GameState { return { guild: { ...this.g!, me: '' } } as unknown as GameState; }
  /** a real guild's village as a raid target, or null (shielded / gone) */
  private async snapOf(gid: string): Promise<Rival | null> {
    try { return await (await this.gs(gid).fetch(new Request('https://g/snap'))).json() as Rival | null; } catch { return null; }
  }
  /** today's 3 targets: real guilds of about the same strength without a shield; pretend villages fill the gaps */
  private async match(now: number) {
    // real guilds only (director: no bot villages) — hall ±1 first, then any hall; while fewer than 3, looked up again every 30 min
    const g = this.g!, day = dayKey(now), rv = g.rivals as { day: string; list: Rival[]; at?: number } | undefined;
    if (rv?.day === day && rv.list.every(r => r.real) && (rv.list.length >= 3 || now - (rv.at ?? 0) < 1800000)) return;   // (a list from before, with made-up villages: replaced now)
    const my = hallLv(this.asSt(), now);
    let rows = (await this.env.DB.prepare('SELECT id FROM guilds WHERE id != ? AND hall BETWEEN ? AND ? AND shield < ? ORDER BY RANDOM() LIMIT 3').bind(g.id, my - 1, my + 1, now).all<{ id: string }>()).results;
    if (rows.length < 3) { const more = (await this.env.DB.prepare('SELECT id FROM guilds WHERE id != ? AND shield < ? ORDER BY RANDOM() LIMIT 6').bind(g.id, now).all<{ id: string }>()).results; rows = [...rows, ...more.filter(r => !rows.some(q => q.id === r.id))].slice(0, 3); }
    const real = (await Promise.all(rows.map(r => this.snapOf(r.id)))).filter((r): r is Rival => !!r);
    const bots = (rv?.list ?? []).filter(r => r.id.startsWith('g:bot-'));   // (🧪 the admin's test rivals stay on the admin's own list)
    g.rivals = { day, list: [...real, ...bots], at: now } as typeof g.rivals;
  }
  /** the real guilds' season board (this week + last week), refreshed every 5 minutes */
  private async board(now: number) {
    const g = this.g!; if (g.board && now - g.board.at < 300000) return;
    const w = weekOf(now);
    const rows = (await this.env.DB.prepare('SELECT name, week, score, pweek, pscore FROM guilds WHERE week >= ? OR pweek >= ? ORDER BY score DESC LIMIT 300').bind(w - 1, w - 1).all<{ name: string; week: number; score: number; pweek: number; pscore: number }>()).results;
    const at = (wk: number) => rows.map(r => ({ name: r.name, score: r.week === wk ? r.score : r.pweek === wk ? r.pscore : 0 })).filter(e => e.score > 0).sort((a, b) => b.score - a.score).slice(0, 50);
    g.board = { at: now, week: w, list: at(w), prev: at(w - 1) };
  }
  /** raids this guild won against real guilds: the loss goes to them; we keep no more than they lost */
  private async deal() {
    const g = this.g!, out = g.out ?? []; delete g.out;
    for (const hit of out) {
      let lost: Record<string, number> = { gold: 0, wood: 0, stone: 0, food: 0 };
      try { lost = await (await this.gs(hit.target).fetch(new Request('https://g/raided', { method: 'POST', body: JSON.stringify({ hit }) }))).json() as Record<string, number>; } catch { /* they are gone: nothing to take */ }
      for (const k of ['gold', 'wood', 'stone', 'food'] as const) { const over = Math.max(0, (hit.gain[k] ?? 0) - (lost[k] ?? 0)); g.treasury[k] = Math.max(0, g.treasury[k] - over); }
    }
  }
  private view(pid: string) { return this.g ? { ...this.g, me: pid } : null; }
  private async save(except?: string) {
    if (!this.g) return;
    await this.state.storage.put('g', this.g);
    const hall = this.g.buildings.find(b => b.type === 'hall')?.level ?? 1, lead = this.g.members.find(m => m.role === 'leader')?.name ?? '';
    const se = this.g.season, w = weekOf(Date.now());
    const score = se?.week === w ? se.score : 0, prev = se?.week === w - 1 ? { week: se.week, score: se.score } : se?.prev;
    await this.env.DB.prepare('UPDATE guilds SET members = ?, hall = ?, leader = ?, shield = ?, week = ?, score = ?, pweek = ?, pscore = ? WHERE id = ?')
      .bind(this.g.members.length, hall, lead, this.g.shieldUntil ?? 0, w, score, prev?.week ?? 0, prev?.score ?? 0, this.g.id).run();
    await Promise.allSettled(this.g.members.filter(m => m.id !== except && !m.sim).map(m =>   // the others' games show the change
      this.env.PLAYER.get(this.env.PLAYER.idFromName(m.id)).fetch(new Request('https://p/gnote?id=' + m.id, { method: 'POST', body: JSON.stringify(this.view(m.id)) }))));
  }
  async fetch(req: Request) {
    await this.load(); const u = new URL(req.url), body = req.method === 'POST' ? JSON.parse(await req.text()) : {};
    if (u.pathname === '/init') { if (!this.g) { this.g = body.g as G; delete this.g.me; this.g.real = true; await this.state.storage.put('g', this.g); } return new Response(JSON.stringify(this.view(body.pid))); }
    if (u.pathname === '/gwbot') { if (!this.g) { this.g = botGuild(String(body.id), String(body.name), Number(body.tier) || 3) as unknown as G; this.g.real = true; await this.state.storage.put('g', this.g); } return new Response('{"ok":true}'); }
    if (u.pathname === '/gwdel') { this.g = null; await this.state.storage.put('g', null); await this.state.storage.put('gbak', null); return new Response('{"ok":true}'); }
    if (u.pathname === '/view') { const pid = u.searchParams.get('pid') ?? ''; return new Response(JSON.stringify(this.g?.members.some(m => m.id === pid) ? this.view(pid) : null)); }
    if (!this.g) return new Response(JSON.stringify({ refused: 'target' }));
    if (u.pathname === '/join') {
      if (this.g.members.some(m => m.id === body.pid)) return new Response(JSON.stringify({ guild: this.view(body.pid) }));
      if (this.g.members.length >= GUILD_CAP) return new Response(JSON.stringify({ refused: 'full' }));
      const house = [...Array(GUILD_CAP).keys()].find(i => !this.g!.members.some(m => m.house === i)) ?? this.g.members.length;
      this.g.members.push({ id: body.pid, name: String(body.name ?? 'ผู้เล่น').slice(0, 16), role: 'member', pts: 0, house, houseLv: 0, cls: body.cls, lv: body.lv, joined: Date.now() });
      this.g.log.unshift({ t: Date.now(), kind: 'join', text: `${body.name} เข้าร่วมกิลด์` }); this.g.log = this.g.log.slice(0, 60);
      await this.save(body.pid); return new Response(JSON.stringify({ guild: this.view(body.pid) }));
    }
    if (u.pathname === '/leave') {
      const me = this.g.members.find(m => m.id === body.pid); if (!me) return new Response('{}');
      this.g.members = this.g.members.filter(m => m.id !== body.pid);
      this.g.log.unshift({ t: Date.now(), kind: 'join', text: `${me.name} ออกจากกิลด์` });
      if (!this.g.members.length) { await this.env.DB.prepare('DELETE FROM guilds WHERE id = ?').bind(this.g.id).run(); this.g = null; await this.state.storage.put('g', null); return new Response('{}'); }
      if (me.role === 'leader') { const next = this.g.members.find(m => m.role === 'deputy') ?? [...this.g.members].sort((a, b) => a.joined - b.joined)[0]; next.role = 'leader'; }   // the guild goes on
      await this.save(body.pid); return new Response('{}');
    }
    // ---- 🧪 the admin's guild-war test kit (only the worker's /admin/gw routes call these; bot guilds never reach players)
    if (u.pathname === '/gwmax' || u.pathname === '/gwrestore' || u.pathname === '/gwopen' || u.pathname === '/gwrival' || u.pathname === '/gwattack' || u.pathname === '/gwinfo') {
      const g = this.g, now = Date.now();
      if (u.pathname === '/gwinfo') return new Response(JSON.stringify({ id: g.id, name: g.name, hall: g.buildings.find(b => b.type === 'hall')?.level ?? 1, members: g.members.length, shield: g.shieldUntil, treasury: g.treasury, defenses: g.defenses.length, guards: g.guards, backup: !!(await this.state.storage.get('gbak')) }));
      if (u.pathname === '/gwmax') { if (!(await this.state.storage.get('gbak'))) await this.state.storage.put('gbak', JSON.parse(JSON.stringify(g))); maxGuild(g as never, now); await this.save(); return new Response('{"ok":true}'); }
      if (u.pathname === '/gwrestore') { const b = await this.state.storage.get('gbak') as G | undefined; if (!b) return new Response('{"refused":"none"}'); b.members = g.members; this.g = b; this.g.real = true; await this.state.storage.put('gbak', null); await this.save(); return new Response('{"ok":true}'); }
      if (u.pathname === '/gwopen') { g.shieldUntil = 0; g.raids = { day: dayKey(now), used: 0 }; if (g.war?.over) delete g.war; await this.save(); return new Response('{"ok":true}'); }
      if (u.pathname === '/gwrival') {   // put a bot guild on this guild's target list for today (the admin declares war on it in the game)
        const rv = body.rival as Rival, day = dayKey(now), cur = g.rivals as { day: string; list: Rival[]; at?: number };
        const list = (cur.day === day ? cur.list : []).filter(r => r.id !== rv.id); list.unshift(rv);
        g.rivals = { day, list, at: cur.day === day ? cur.at ?? now : now } as typeof g.rivals; g.raids = { day, used: 0 };
        await this.save(); return new Response('{"ok":true}');
      }
      // /gwattack: THIS (bot) guild wars the target guild now — the whole 4 minutes worked out at once on the server; the
      // target takes the loss like any war on it (/raided) and its members are told
      const target = await this.snapOf(String(body.target)); if (!target) return new Response('{"refused":"target"}');
      const lead = g.members.find(m => m.role === 'leader') ?? g.members[0], st = { guild: { ...g, me: lead.id, war: undefined } } as unknown as GameState;
      const r = startWar(st, target.id, now, target); if ('refused' in r) return new Response(JSON.stringify(r));
      warTick(st, now + (WAR_SECS + 2) * 1000); const over = warDone(st);
      const ng = (st as unknown as { guild: G }).guild; delete ng.me; this.g = ng; await this.deal(); await this.save();
      return new Response(JSON.stringify({ ok: true, over }));
    }
    if (u.pathname === '/snap') {   // another guild was matched with us: our village as they will see it (none while shielded)
      return new Response(JSON.stringify(this.g.shieldUntil > Date.now() || !this.g.members.length ? null : rivalOf(this.asSt())));
    }
    if (u.pathname === '/raided') {   // another guild's raid / war on us is over: take the loss
      const st = this.asSt(), lost = raidedBy(st, body.hit as RaidHit);
      const ng = (st as unknown as { guild: G }).guild; delete ng.me; this.g = ng; await this.save();
      return new Response(JSON.stringify(lost));
    }
    if (u.pathname === '/attacked') {   // 🛡 (B1) a guild declared war on us: every member is told now (their games put up the alert)
      const now = Date.now(), end = Math.min(now + (WAR_SECS + 5) * 1000, Number(body.end) || 0);
      this.g.inc = { id: String(body.id), name: String(body.name ?? '').slice(0, 24), end };
      this.g.log.unshift({ t: now, kind: 'raid', text: `⚔ กิลด์ ${this.g.inc.name} บุกหมู่บ้านเรา! สมาชิกเข้าไปป้องกันได้` }); this.g.log = this.g.log.slice(0, 60);
      await this.save(); return new Response('{"ok":true}');
    }
    if (u.pathname === '/foe') {   // 🛡 (B1) a member of the guild we are at war with fights back (they see the war with the sides swapped)
      const w = this.g.war; if (!w || w.rival.id !== 'g:' + String(body.gid)) return new Response('{"refused":"war"}');
      const now = Date.now(), wasOver = !!w.over, by = w.by ?? this.g.members.find(m => m.role === 'leader')?.id ?? this.g.members[0]?.id ?? '';
      const st = { guild: { ...this.g, me: by } } as unknown as GameState, who = String(body.who ?? 'ผู้เล่น').slice(0, 16);
      let res: unknown = {};
      if (body.op === 'hit') res = foeHit(st, String(body.id), Math.max(0, Number(body.dmg) || 0), who, now);
      else if (body.op === 'kill') res = foeKill(st, now);
      else warTick(st, now);
      const ng = (st as unknown as { guild: G }).guild; delete ng.me; this.g = ng;
      if (this.g.out?.length) await this.deal();
      if (this.g.war?.over && !wasOver) await this.save(); else await this.state.storage.put('g', this.g);
      if (body.op !== 'sync') return new Response(JSON.stringify(res));
      // the attackers' village as a target (houses by plot, as their war counts them)
      const rv = rivalOf(this.asSt(), now), hs = rv.houses.map(() => 0);
      for (const m of this.g.members) if (m.house < hs.length && m.houseLv > 0 && (m.houseDmg ?? 0) < 1) hs[m.house] = m.houseLv;
      return new Response(JSON.stringify({ war: this.g.war ? foeView(this.g.war, { ...rv, houses: hs }) : null }));
    }
    if (u.pathname === '/goal') {   // a member's kills / ore / animals count toward the guild's daily goals
      const pid = String(body.pid); if (!this.g.members.some(m => m.id === pid)) return new Response('{}');
      const st = { guild: { ...this.g, me: pid } } as unknown as GameState, before = JSON.stringify(this.g);
      for (const d of (body.ups as { kind: string; n: number }[]).slice(0, 10)) goalProgress(st, d.kind as never, Math.min(500, Math.max(0, Math.round(d.n))));
      const ng = (st as unknown as { guild: G }).guild; delete ng.me; this.g = ng; if (JSON.stringify(this.g) !== before) await this.save();
      return new Response('{}');
    }
    if (u.pathname === '/act') {
      const pid = String(body.pid); if (!this.g.members.some(m => m.id === pid)) return new Response(JSON.stringify({ r: { refused: 'guild' }, guild: null }));
      const fn = (handlers as unknown as Record<string, (s: unknown, a: unknown, c: unknown) => unknown>)[body.name]; if (!fn) return new Response(JSON.stringify({ r: { refused: 'action' } }));
      const st: St = { ...(body.player as St), guild: { ...this.g, me: pid } };
      let m = this.mems.get(pid); if (!m) { m = newMem(); this.mems.set(pid, m); } useMem(m);
      const now = Date.now(), before0 = JSON.stringify(this.g);
      { // the member as they are now (class / level / form were only taken when they joined: a villager forever in the war scene)
        const p = body.player as { cls?: string; level?: number; tier?: number; useTier?: number; look?: string } | undefined, me = this.g.members.find(m => m.id === pid);
        if (p && me) { const tier = Math.max(0, Number(p.tier) || 0); me.cls = String(p.cls ?? me.cls); me.lv = Number(p.level) || me.lv; me.t = Math.max(0, Math.min(Number(p.useTier ?? tier) || 0, tier)); if (p.look === 'f' || p.look === 'm') me.lk = p.look; }
      }
      try { await this.match(now); await this.board(now); } catch { /* the database is busy: keep yesterday's list */ }
      // ⚔ (director 2 Dec) guilds that raided us lately: on the target list for revenge (outside the daily match) while not shielded
      if (body.name === 'guildSync' || body.name === 'warStart' || body.name === 'raidStart') {
        const L = this.g.rivals?.list ?? [], want = (this.g.rev ?? []).filter(x => x.until > now && !L.some(r => r.id === x.id));
        if (want.length) { const got = (await Promise.all(want.map(x => this.snapOf(x.id.slice(2))))).filter((r): r is Rival => !!r); if (got.length) this.g.rivals = { ...(this.g.rivals ?? { day: dayKey(now) }), list: [...got, ...L] } as typeof this.g.rivals; }
      }
      // going to war with a real guild: look at their village as it is now (they may have a shield by now)
      const aid = String((body.args as { id?: string } | undefined)?.id ?? '');
      if ((body.name === 'raidStart' || body.name === 'warStart') && aid.startsWith('g:')) {
        const fresh = await this.snapOf(aid.slice(2)), L = this.g.rivals.list;
        if (!fresh) { this.g.rivals.list = L.filter(r => r.id !== aid); await this.save(); return new Response(JSON.stringify({ r: { refused: 'shield' }, player: body.player, guild: this.view(pid) })); }
        this.g.rivals.list = L.map(r => (r.id === aid ? fresh : r));
      }
      st.guild = { ...this.g, me: pid };
      const before = before0;
      let r: unknown; try { r = fn(st, body.args ?? {}, { now: Date.now(), rnd: Math.random, admin: (this.env.ADMINS ?? '').split(',').includes(pid) }); } catch (e) { r = { refused: 'error', detail: String(e).slice(0, 120) }; }
      const ng = st.guild as G | undefined; delete st.guild;
      if (ng) { delete ng.me; this.g = ng; if (this.g.out?.length) await this.deal(); if (JSON.stringify(this.g) !== before) await this.save(pid); }
      // 🛡 (B1) a war on a real guild: they are told now, so their members can come and defend
      if (body.name === 'warStart' && aid.startsWith('g:') && r && typeof r === 'object' && 'war' in r && this.g) {
        const w = (r as { war: { end: number } }).war;
        try { await this.gs(aid.slice(2)).fetch(new Request('https://g/attacked', { method: 'POST', body: JSON.stringify({ id: this.g.id, name: this.g.name, end: w.end }) })); } catch { /* they will learn at the end, as before */ }
      }
      // 🛡 (B1) fighting back: the hero was checked here; the war itself is with the attackers (after our own state is saved —
      //  the war may end on this hit, and its loss comes back to this object while we wait)
      if ((body.name === 'foeSync' || body.name === 'foeHit' || body.name === 'foeKill') && r && typeof r === 'object' && 'go' in r && this.g) {
        const inc = this.g.inc, now2 = Date.now(), a = r as { id?: string; dmg?: number };
        if (!inc || now2 > inc.end + 120000) r = { refused: 'war' };
        else {
          const op = body.name === 'foeHit' ? 'hit' : body.name === 'foeKill' ? 'kill' : 'sync', who = this.g.members.find(m => m.id === pid)?.name ?? 'ผู้เล่น';
          try { r = await (await this.gs(inc.id).fetch(new Request('https://g/foe', { method: 'POST', body: JSON.stringify({ op, id: a.id, dmg: a.dmg, who, gid: this.g.id }) }))).json(); } catch { r = { refused: 'timeout' }; }
          if (this.g && op === 'sync' && (r as { refused?: string }).refused === 'war' && now2 > inc.end) { delete this.g.inc; await this.save(); }
        }
      }
      return new Response(JSON.stringify({ r, player: st, guild: this.view(pid) }));
    }
    return new Response('{}', { status: 404 });
  }
}
