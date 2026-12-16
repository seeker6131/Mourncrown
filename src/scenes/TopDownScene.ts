// Prototype of the new art direction: top-down 3/4 pixel art, muted dark-forest tone.
// Ground is painted per pixel from distance fields (grass, dirt road, cobble plaza, river, pond); props are code-drawn
// placeholders until the PixelLab/ChatGPT art arrives. The hero is the PixelLab villager (8 directions).
// Open with ?td in the URL.
import { play } from '../net/play';
import { readableLabels } from '../world/labelSize';
import { formBonus } from '../systems/passives';
import { probeNote } from '../net/probe';
import { ensureDot, SkinFx, skinFxAt } from '../world/skinFx';
import { SKIN_BY_ID, SKINS, SKIN_SCALE } from '../data/skins';
import { skinShown, skinTry } from '../systems/skinGacha';
import { trial, trialBegin, trialEnd, TRIAL_STAGE } from '../core/trial';
import { adminForm } from '../systems/adminKit';
import { trialBanner } from '../ui/skinShopDom';
import { isTeamDng, tdRoom, tdDmgK } from '../systems/teamDungeon';
import { tdBuffLeft } from '../net/teamDng';
import { tdScrollBtn } from '../ui/teamDngDom';
import { tdNow } from '../net/teamDng';
import { tdRefuse } from '../ui/teamDngDom';
import Phaser from 'phaser';
import { Combat, MONSTER_PFX, RANGED_REACH, isRangedHero } from '../world/tdCombat';
import { makeCaveGeo, makeTowerGeo, caveWaveAt, type Cave } from '../world/cave';
import { isSpace, STAGES, WILD, PITS, DUNGEON, isDungeon, stageOf, DUNGEON_SECS, DUNGEON_WAVES, RAID, isRaid, raidStage, dungeonLand, dungeonPick, PVP, isPvp, isHeaven, heavenRoomOf, HEAVEN_CH, mapName, isWbMap, WBOSS_N, WB_ARENA, isDivine, divIdx, divRoomOf, DIV_REQ_LV, SKY, isSky, SKY_CUR } from '../world/stages';
import { divinePower, divMapOf, divK, OLD_DIV, skyReq, SKY_WAVES, SKY_SECS } from '../systems/divine';
import { wbFlag } from '../systems/worldBoss';
import { WarMusic } from '../audio/warMusic';
import { wbLive, wbShown, refreshWb } from '../ui/worldBossDom';
import { CLUSTER } from '../systems/spawnRate';
import { CHEST_OPEN_MS, CHEST_REACH } from '../systems/pvpChest';
import { brRound, brNext } from '../systems/br';
import { BrView } from '../world/brView';
import { PVP_REQ, PVP_FEE, PVP_HOURS, PVP_GATE, pvpOpen, pvpOutLeft } from '../systems/pvp';
import { isAdmin } from '../net/cloud';
import type { RoomEvent } from '../net/room';
import { RAID_W, RAID_H, RAID_BLD, raidFlag } from '../systems/townRaid';
import { tdQuest } from '../systems/tdQuests';
import { RaidView } from '../world/townRaidView';
import { raidAtLocal, setTownView } from '../net/townView';
import { itemDef as idef } from '../data/items';
import { SETS } from '../data/sets';
import { Crowd } from '../world/crowd';
import { sfx, atkLine } from '../audio/sfx';
import { playSkill } from '../audio/skillSfx';
import { PathGrid } from '../world/pathfind';
import { ensurePfx, pfxFor } from '../world/pfx';
import { act, actServer, claimServer, isOnline, refused, callServer, flushSpawns } from '../net/client';
import { TUT_STEPS, tutStep, tutActive } from '../systems/progress';
import { titleOf, SPECIAL_TITLES } from '../data/achievements';
import { energyLeft, huntLeft, resCap } from '../systems/economy';
import { type Vein } from '../systems/alchemy';
import { itemDef, RARITY_NAMES } from '../data/items';
import { tr } from '../core/i18n';
import { setGodMap } from '../core/godScale';
import { S } from '../core/events';
import { saveGame, loadGame, startNewGame } from '../core/save';
import { runtime } from '../core/events';
import { derive, skillCd } from '../systems/stats';
import { Village, populateVillage } from '../world/npcs';
import { activeTier, nextForm, currentSkills } from '../systems/stats';
import { beginCast, castQ } from '../systems/skillCast';
import { dailyToasts } from '../systems/daily';
import { SKILL_BY_ID } from '../data/skills';

import { vipActive, vipTier, VIP_AURA, VIP_WALK } from '../systems/premium';
import { uiOpt, setUiOpt, RANGES, gfx, applyGfx } from '../core/uiOptions';
import { resumeFrom } from '../core/resume';
import { showWait, hideWait } from '../core/wait';
import { stageFood, isHungry, heroHungry, supplyMinutes, SUPPLY_MINS } from '../systems/supplies';
import { invSize } from '../core/state';
import { activeWing } from '../systems/wings';
import { wingSpeed, WING_LIFT } from '../data/wings';
import { WingView, liftSprite } from '../world/wingView';
import { AuraView } from '../world/auraView';
import { HV_CH, hvPick, hvCounts } from '../world/heavenCh';
import { TOWER, isTower, TOWER_CUR, TOWER_TOP, TOWER_SECS, towerLandIdx, towerBossFloor, towerCount, towerWaves } from '../systems/tower';
import { activeFAura } from '../systems/fashionAura';
import { altarLiveC } from '../ui/altarClient';
import { xmasOpenDom } from '../ui/xmasDom';
import { xmasOpen } from '../systems/xmasTree';
import xmasBigPng from '../assets/td/xmas_tree_big.webp?url';
import { eggLiveC } from '../ui/eggClient';
import { potOf, pickPotion, POT_CD, potCdOf, autoOf, potCount, buffWant, setPotGodFirst } from '../systems/potions';
import { abNote, abDied, abClear, abTake } from '../systems/autoBack';
import { farmGoal, farmLeft, farmDone, farmAmt, FARM_KEYS, FARM_NAMES, type FarmGoal } from '../systems/farm';
import { accountName } from '../net/cloud';
import { RoomLink } from '../net/room';
import { partyRoom, friendShard, party, follow, setFollow, myRoom, roomStage, roomLabel } from '../net/party';
import { phealPct } from '../systems/partyHeal';
import { BotCrowd } from '../world/botCrowd';
import { botRoomOk } from '../systems/bots';
import { openMonument } from '../ui/monumentDom';
import { openMapSelect } from '../ui/mapSelectDom';
import monumentPng from '../assets/td/monument.png';
import templePng from '../assets/td/temple_god.png';
import { openTemple, openTablet, godIntroCheck, TEMPLE_LV } from '../ui/templeDom';
/** a normal swing's animation (9 frames at 18 a second) — the old pace of every hero's swings */
const SWING_MS = 500;
/** 🗿 the supporters' monument on the west side of the plaza (supporter tier 4: names carved on it) */
const MONUMENT = { x: 712, y: 622 };
const TEMPLE = { x: 410, y: 262 };   // (🏛 3 Dec: the god temple, north-west of the village — ui/templeDom.ts)   // (❄ 28 Nov: on the island plaza, west of the podium)
/** the market stalls along the main street and the island's well */
const VSTALLS: [number, number][] = [[290, 640], [470, 640], [1130, 640], [1330, 640]];
const VWELL = { x: 892, y: 624 };
/** 🔥 the smelter (director 7 Dec: a permanent building for fusion — across the road from the smithy) — ui/panels.ts 'smelt' */
const SMELTER = { x: 620, y: 1085 };
import { TEST_HOOKS } from '../core/testHooks';
import { winterOn } from '../systems/season';
import { towerIntro, towerBanner, towerTrack, towerTrackOff, towerClearCard, towerTime, towerFlash } from '../ui/towerFx';
import { VillagePodium } from '../world/villagePodium';
import { FashionPlaza, plazaLamps, plazaLamp, plazaProp, type FRow } from '../world/fashionPlaza';
import { Culler } from '../world/cull';
import { ARENA, isArena, RELAX, isRelax, RELAX_PVP, FPK, isFpk, FPK_LAND } from '../world/stages';
import { FPK_NO_PAY, FPK_GATE } from '../systems/fpk';
import { fpkFlag, FPK_SHIELD_MS } from '../systems/fpk';
import { fontText, preloadPixFont } from '../world/dmgFont';
import { arenaFlag, ARENA_RESPAWN_MS } from '../systems/arena';
/** ⚔ the Golden Temple's PixelLab pictures (art-source/pixellab/duel → src/assets/td/duel), loaded as duel_<name> there */
const DUEL_PNG = import.meta.glob('../assets/td/duel/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
import duelGround from '../assets/td/duel/ground.json';
/** 🚀 hide far-off map objects — off until its screenshots check passes (29 Nov: some pixels still differed) */
const CULL_ON = false;
import { weeklyBoard, fashionBoard, arenaStatus } from '../net/cloud';
/** 👑 the plazas' PixelLab pictures (art-source/pixellab/plaza → src/assets/td/plaza), loaded as plz_<name> in the village */
const PLZ_PNG = import.meta.glob('../assets/td/plaza/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
import { snowGround, snowTex, snowKindOf } from '../world/winter';
const WINTER_ART = import.meta.glob('../assets/td/winter/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
import { OtherPlayers } from '../world/others';
import { formName } from '../data/classes';
import { bus, EV } from '../core/events';
import { tick as settleTick, buildingAt, underConstruction, ensureNpcVillage, VILLAGE_PLOT_OF, VILLAGE_HOME_PLOT } from '../systems/settlement';
import { BUILDINGS, RES_NAMES, type BuildingId } from '../data/buildings';
import type { TdUIScene } from './TdUIScene';
import { CH, preloadChars, createCharAnims, setIdle, playAnim, hasAnim, hitMs, formKeyOf, headH, loadIdle, clsOfForm } from '../world/chars';
import objMeta from '../assets/td/obj/objs.json';
import { GuildTown, gvTerrain, gvBridges } from '../world/guildTown';
import { pxShadow } from '../world/pxShadow';
import * as GV from '../world/villageLayout';
import { ROOMS, RW, RH, DOOR, ROOM_SET, paintRoom, roomFloor, roomOf, type HotAct, type RoomKind } from '../world/interiors';
const ROOM_PNG = import.meta.glob('../assets/td/room/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const ROOM_META = import.meta.glob('../assets/td/room/*.json', { eager: true, import: 'default' }) as Record<string, { corners: string[] }>;
const baseName = (p: string) => p.split('/').pop()!.replace(/\.(png|json)$/, '');
import { guildOf, homeOf, meOf } from '../systems/guild';
import { GUILD_BLD, GUILD_UNLOCK_LV, type GuildBld } from '../data/guild';
import { preloadFx2, createFx2Anims, fx2, preloadSkinFx } from '../world/fx2';
import { RaidBattle, type RaidStart } from '../world/raid';
import { ambience } from '../world/ambience';
import { DefenseBattle } from '../world/defense';
import { Hunters } from '../world/hunters';
import { hpBar } from '../world/hpBar';
import { makeRuin } from '../world/ruin';
import { loadAtlas, unpackAtlas } from '../world/atlas';
import { preloadMounts, createMountAnims, Riding, mountReady } from '../world/mount';
import { StormCloud } from '../world/petCloud';
import { FoxPet } from '../world/petFox';
import { openRoomMenu } from '../ui/roomMenuDom';
import { foxHuntState, foxWait, FOX_HUNT_DAY } from '../systems/foxPet';
import { UpgRing, upgTier, weaponUpg } from '../world/upgRing';
import { nameStyle } from '../world/nameTag';
import { SupPlate, plateOver, loadPlates } from '../world/supPlate';
import { plateLook } from '../systems/seasonPass';
import { headStack } from '../world/headStack';
import { supTier, SUP_AURA_TIER } from '../systems/supporter';
import { activeSnake, activeFairy, activeSquidPet } from '../systems/cosmetics';
import { activePet, activeFox, nameColorCode, activeHorseSkin, auraOf, CLOUD_SPEED, rideSpeed } from '../systems/cosmetics';
import { SERVER } from '../net/cloud';
import { mountOn } from '../systems/mounts';
import { MOUNTS } from '../data/mounts';
import { WC, syncWar, newFeed, warLine } from '../world/warClient';
import { rivalStructs } from '../systems/guild';
import { testBots } from '../core/testBots';
/** the raid the guild window just started (the scene restarts into the rival village) */
let RAID_DATA: RaidStart | null = null;
/** the bounty slot already announced (survives scene restarts) */
let BOUNTY_SEEN = -1;
const VFX_FILES = import.meta.glob('../assets/vfx/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const OM = objMeta as unknown as Record<string, { w: number; h: number; foot: number; x0: number; x1: number; top: number; chim?: [number, number] }>;
import tl1Wang from '../assets/td/tl1_wang.png';
import tl2Wang from '../assets/td/tl2_wang.png';
import tl3Wang from '../assets/td/tl3_wang.png';
import ft2Wang from '../assets/td/ft2_wang.png';
import tl5Wang from '../assets/td/tl5_wang.png';
import tl6Wang from '../assets/td/tl6_wang.png';
import tl7Wang from '../assets/td/tl7_wang.png';
import tl8Wang from '../assets/td/tl8_wang.png';
import tl9Wang from '../assets/td/tl9b_wang.png';   // (🪽 director 8 Dec: the remade heaven ground)
import tl10Wang from '../assets/td/tl10_wang.png';
import tl11Wang from '../assets/td/tl11_wang.png';
import tl12Wang from '../assets/td/tl12_wang.png';
import tl13Wang from '../assets/td/tl13b_wang.png';
import tl5wWang from '../assets/td/tl5w_wang.png';   // (🌾 water for the haunted / snow lands' open fields)
import tl6wWang from '../assets/td/tl6w_wang.png';
import tl14Wang from '../assets/td/tl14_wang.png';   // (⚔ the team dungeon's three grounds)
import tl15Wang from '../assets/td/tl15_wang.png';
import tl16Wang from '../assets/td/tl16_wang.png';
import ft3Wang from '../assets/td/ft3_wang.png';

// hero forms (PixelLab characters listed in chars.json)
/** Village plots (index = save plot number). 0-8 are the NPCs' buildings, standing from the start; 9 is the player's home. */
// ❄ (director 28 Nov: "an all-new village — tidier rows of houses, a stream right through the middle, the podium in the middle of
//  the main street, wider, nicer roads") 1600×1280: a stream winds north → south through the middle and parts round an island
//  plaza (the podium, the monument, the well); the main street runs west → east across it on two bridges; a second street
//  further south; the north lane to the map gate, the south lane to the world boss plaza. Houses in rows facing the streets.
const PLOTS: { x: number; y: number }[] = [
  { x: 400, y: 860 },   // 0 forge
  { x: 400, y: 1170 },  // 1 barn
  { x: 200, y: 240 },   // 2 lumber
  { x: 200, y: 470 },   // 3 tavern
  { x: 1400, y: 470 },  // 4 kitchen
  { x: 1200, y: 470 },  // 5 market
  { x: 200, y: 860 },   // 6 warehouse
  { x: 1250, y: 1170 }, // 7 quarry
  { x: 1400, y: 860 },  // 8 tower
  { x: 1450, y: 1170 }, // 9 the player's home
];
/** NPC houses that are always there (not plots) */
const HOUSES: [string, number, number][] = [['townhall_1', 400, 470], ['house_1', 1200, 860], ['house_0', 1200, 240], ['house_2', 1400, 240]];
/** organic stone yard under / in front of every building (jagged edge from noise) */
function yardAt(x: number, y: number) {
  const n = fbm(x / 38, y / 38) - 0.5;
  for (const P of [...PLOTS, ...HOUSES.map(([, hx, hy]) => ({ x: hx, y: hy })), SMELTER]) { const d = Math.hypot((x - P.x) / 104, (y - P.y - 8) / 50); if (d + n * 0.9 < 1) return true; }
  return false;
}
const PLOT_OF = VILLAGE_PLOT_OF;   // (systems/settlement.ts — the server uses the same)
export const HOME_PLOT = VILLAGE_HOME_PLOT;
/** guild village plot -> its building */
const GUILD_BLD_AT: Record<number, GuildBld> = Object.fromEntries(Object.entries(GV.PLOT_OF).map(([t, p]) => [p, t as GuildBld]));
/** building art level: 3 art stages over 5 building levels */
const artLv = (lv: number) => lv >= 5 ? 2 : lv >= 3 ? 1 : 0;

let MW = 1280;                        // map size in game px (1 texel = 1 px): village 1280x1024, farming maps 2048x1408
let MH = 800;                         // village is taller (south district), stages 800
const CELL = 4;                       // collision grid
const DIRS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'];

type RGB = [number, number, number];
const PAL = {
  grass: [[31, 53, 23], [34, 57, 25], [37, 58, 26], [41, 62, 28]] as RGB[],   // matched to the PixelLab TL1 tileset
  weed: [[92, 116, 80], [104, 126, 84]] as RGB[],
  dirt: [[67, 50, 35], [69, 54, 35], [69, 55, 36]] as RGB[],
  pebble: [[150, 132, 108], [86, 70, 54]] as RGB[],
  stone: [[96, 102, 106], [106, 112, 116], [116, 121, 124]] as RGB[],
  gap: [[56, 62, 64], [62, 74, 62]] as RGB[],
  water: [[40, 80, 88], [46, 92, 98], [54, 104, 108]] as RGB[],
  foam: [[96, 140, 140]] as RGB[],
  mud: [[70, 62, 48], [80, 70, 54]] as RGB[],
  plank: [[112, 84, 58], [98, 72, 50], [126, 96, 66]] as RGB[],
};

function hash(x: number, y: number) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
}
const fbm = (x: number, y: number) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;
const pick = (p: RGB[], r: number) => p[Math.min(p.length - 1, Math.floor(r * p.length))];

// ---- layout (distance fields) ----
/** the stream's middle line (north → south) */
const riverX = (y: number) => 800 + Math.sin((y - 560) / 190) * 55 + Math.sin(y / 47) * 8;
/** the main street (west → east) and the second street */
const roadY = (_x: number) => 560;
const road2Y = (_x: number) => 940;
/** the island plaza the stream parts round (rx / ry = the island, w = the width of the two arms) */
const ISLE = { x: 800, y: 560, rx: 150, ry: 105, w: 36 };
const PLAZA = { x: ISLE.x, y: ISLE.y, r: 100 };
/** the north lane (to the map gate) and the south lane (to the world boss plaza) */
const NORTH_X = 560, SOUTH_X = 1040;
const southX = (_y: number) => SOUTH_X;
/** 🌋 the south plaza at the end of the south lane: paved, open, the world boss gate in the middle during the event */
const GATE_PLAZA = { x: SOUTH_X, y: 1180, rx: 84, ry: 60 };
const POND = { x: 190, y: 1140, r: 62 };
/** water: the stream, its two arms round the island, the pond */
function streamAt(x: number, y: number, wob: number) {
  const eo = Math.hypot((x - ISLE.x) / (ISLE.rx + ISLE.w), (y - ISLE.y) / (ISLE.ry + ISLE.w));
  if (eo < 1) return Math.hypot((x - ISLE.x) / ISLE.rx, (y - ISLE.y) / ISLE.ry) >= 1 + wob * 0.05;
  return Math.abs(x - riverX(y)) < 30 + wob * 14;
}
/** the bridges: the main street over both arms, the second street over the stream */
/** 👑 the two plazas just south of the spawn (director 29 Nov): A the fashion thrones (west bank), B the weekly podium
 *  (east bank, over the south lane) — paved with the village's own stone, everything on them is PixelLab art */
const FP_A = { x: 692, y: 812, rx: 104, ry: 104 };
const FP_B = { x: 988, y: 808, rx: 92, ry: 98 };
const inPlz = (x: number, y: number, m = 0) => [FP_A, FP_B].some(P => Math.hypot((x - P.x) / (P.rx + m), (y - P.y) / (P.ry + m)) < 1);
const VBRIDGES: { x0: number; x1: number; y0: number; y1: number; art?: string }[] = [
  { x0: ISLE.x - ISLE.rx - ISLE.w - 16, x1: ISLE.x - ISLE.rx + 14, y0: 532, y1: 588 },
  { x0: ISLE.x + ISLE.rx - 14, x1: ISLE.x + ISLE.rx + ISLE.w + 16, y0: 532, y1: 588 },
  { x0: riverX(940) - 56, x1: riverX(940) + 56, y0: 918, y1: 962 },
  { x0: 770, x1: 792, y0: 652, y1: 716, art: 'plz_bridge_v' },   // (👑 the spawn island → the fashion plaza)
  { x0: 792, x1: 900, y0: 797, y1: 819, art: 'plz_bridge_h' },   // (👑 the fashion plaza ↔ the weekly podium)
];
const BRIDGE = { y0: 532, y1: 588 };
/** ⚔ the Golden Temple (1280×896): the roundabout road's middle line is 1 (inside < 1 < outside), plus the two straight lanes */
const DUEL = { cx: 640, cy: 448, rx: 230, ry: 190, w: 0.3 };
const duelRing = (x: number, y: number) => Math.hypot((x - DUEL.cx) / DUEL.rx, (y - DUEL.cy) / DUEL.ry);
const duelRoad = (x: number, y: number) => Math.abs(duelRing(x, y) - 1) < DUEL.w || (Math.abs(y - DUEL.cy) < 44 && Math.abs(x - DUEL.cx) > DUEL.rx * 0.95);
const BRIDGE2 = { y0: 918, y1: 962 };
const onBridge = (y: number) => (y > BRIDGE.y0 && y < BRIDGE.y1) || (y > BRIDGE2.y0 && y < BRIDGE2.y1);

/** queue the files a TopDown scene waits for, on any scene's loader (textures are shared by the whole game, so the title
 *  screen can fetch the village while the player is still on it — director: 'please wait' after start was too long).
 *  form = the player's own hero form (null: every form — guild village, test bots, no state yet) */
/** the storm cloud's boss sense: when it last asked, which bosses it already told about (kept across map changes) */
const bossPoll = { next: 0, seen: new Set<string>() };
export function queueTd(sc: Phaser.Scene, o: { gv: boolean; room?: boolean; stageN: number; st: ReturnType<typeof stageOf> | null; boss: boolean; mount: boolean; form: string | null }) {
  for (const [p, u] of Object.entries(VFX_FILES)) { const k = 'px_' + p.split('/').pop()!.replace('.png', ''); if (!sc.textures.exists(k)) sc.load.image(k, u); }   // PixelLab skill effects
  loadAtlas(sc, 'obj');   // every map object in one page (tools/pack_atlas.py)
  loadPlates(sc);   // 👑 the four supporter plates
  preloadFx2(sc, o.stageN || o.gv ? 'first' : 'village'); preloadPixFont(sc);   // guild village: raids / defence fight at once
  if (o.mount) preloadMounts(sc);
  if (!o.gv && !o.room && !o.stageN && !sc.textures.exists('monument')) { sc.load.image('monument', monumentPng); sc.load.image('temple_god', templePng); }   // (🗿 🏛 the village only)
  if (isArena(o.stageN)) for (const [p, u] of Object.entries(DUEL_PNG)) { const k = 'duel_' + p.split('/').pop()!.replace('.webp', ''); if (!sc.textures.exists(k)) sc.load.image(k, u); }   // (⚔ the Golden Temple)
  if (!o.gv && !o.room && !o.stageN) for (const [p, u] of Object.entries(PLZ_PNG)) { const k = 'plz_' + p.split('/').pop()!.replace('.webp', ''); if (!sc.textures.exists(k)) sc.load.image(k, u); }   // (👑 the plazas)
  if (o.gv || o.room) for (const [p, u] of Object.entries(ROOM_PNG)) if (!sc.textures.exists(baseName(p))) sc.load.image(baseName(p), u);
  const tiles: [string, string][] = [['td_tl1', tl1Wang], ['td_tl2', tl2Wang], ['td_tl3', tl3Wang], ['td_ft2', ft2Wang], ['td_ft3', ft3Wang], ['td_tl5', tl5Wang], ['td_tl6', tl6Wang], ['td_tl7', tl7Wang], ['td_tl8', tl8Wang], ['td_tl9', tl9Wang], ['td_tl10', tl10Wang], ['td_tl11', tl11Wang], ['td_tl12', tl12Wang], ['td_tl13', tl13Wang], ['td_tl14', tl14Wang], ['td_tl15', tl15Wang], ['td_tl16', tl16Wang], ['td_tl5w', tl5wWang], ['td_tl6w', tl6wWang]];
  for (const [k, u] of tiles) if (!sc.textures.exists(k)) sc.load.image(k, u);
  // only the characters this scene shows: hero forms always; villagers + animals in the village;
  // the land's monsters, its boss (boss stages) and the wild game in a stage
  const all = ['hero', 'heroF', ...Array.from({ length: 16 }, (_, i) => 'hr' + (i + 1)), ...(runtime.state ? [skinShown(runtime.state) ?? ''] : [])];   // (hr13-16: form 5; 💎 the gacha skin worn)
  const heroes = o.form ? [...new Set(['hero', 'hg', o.form])] : all;
  const keys = o.stageN === WILD ? [...heroes, 'hg', 'mo16', 'mo17'] : o.st ? [...heroes, ...o.st.land.mobs.map(m => m.key), ...(o.boss ? [o.st.land.boss.key] : [])]
    : [...heroes, ...Array.from({ length: 10 }, (_, i) => 'np' + (i + 1)), ...Array.from({ length: 5 }, (_, i) => 'an' + (i + 1))];
  preloadChars(sc, keys);
}

/** 🧭 where a quest picked in the quest window is done: a map (fight there), the Deepwild (gather), the village (a hint) */
export interface NavSpec { map?: number; wild?: string; village?: string }
/** 🧭 the quest guide sent the hero to fight: AUTO goes on when the map is up */
const navAuto = { on: false };
/** rocks of every kind (rocks, ore, pebbles, boulders, rock piles, crystals) never block the way */
const ROCKY = /^(rock_|ore_|pebble_|pp_\w+_(boulder|rockpile|vinerock|skullrock|crystal))/;
/** ▶ AUTO: a roaming boss this close to the hero is fought first on the plain setting too (player report 27 Nov) */
const WB_NEAR = 320;
/** (Tom / BaNaNa 2 Dec) AUTO walks to loot this close — beyond a ranged hero's reach + the leap-back shot */
const AUTO_LOOT_R = 460;
/** 🛜 a dungeon / tower / sky result is sent again every NET_RETRY_MS while the net is down, up to ~12 minutes (server: CLAIM_GRACE) */
const NET_RETRY_MS = 3000, NET_RETRY_MAX = 240;
export class TopDownScene extends Phaser.Scene {
  hero!: Phaser.GameObjects.Sprite;
  shadow!: Phaser.GameObjects.Image;
  shLast = { x: 0, y: 0 };
  /** 🪽 the wings on the hero (systems/wings.ts) and how high the hero floats now */
  wingView?: WingView; wingLift = 0;
  /** 💫 the fashion aura worn (or being tried on in the shop) */
  fAura?: AuraView; fAuraTry: { id: string; until: number } | null = null;
  blocked!: Uint8Array;
  /** what blocks the HERO on a monster map: walls, water, the map's edge — not rocks, trees and the like (players 27 Nov: stuck
   *  on rocks all the time; director: walk straight through). Monsters and the server's room still go round them (`blocked`). */
  hard!: Uint8Array; softProps = false; hgrid?: PathGrid;
  keys?: Record<string, Phaser.Input.Keyboard.Key>;
  dir = 0;
  joy = { id: -1, x: 0, y: 0, dx: 0, dy: 0 };
  joyG!: Phaser.GameObjects.Graphics;
  lamps: Phaser.GameObjects.Image[] = [];
  reserved = new Set<string>();
  surf: string[] = [];

  /** Living water: drifting ripple glints that follow the current, plus foam flickering along the banks. */
  animateWater() {
    const S = this.surf;
    const mk = (key: string, rows: string[], cols: Record<string, string>) => {
      if (this.textures.exists(key)) return;
      const cv = document.createElement('canvas'); cv.width = rows[0].length; cv.height = rows.length; const ctx = cv.getContext('2d')!;
      rows.forEach((r, y) => [...r].forEach((c, x) => { if (cols[c]) { ctx.fillStyle = cols[c]; ctx.fillRect(x, y, 1, 1); } }));
      this.textures.addCanvas(key, cv);
    };
    const C = { a: '#7fc6c4', b: '#4f9a9c', w: '#d6f2ee' };
    mk('td_rip0', ['.aaa.', 'b...b'], C);
    mk('td_rip1', ['.aaaaa.', 'b.....b'], C);
    mk('td_rip2', ['aa'], C);
    mk('td_foam', ['.w.', 'www', '.w.'], C);
    const water: number[] = [], edge: number[] = [];
    const isW = (x: number, y: number) => x >= 0 && y >= 0 && x < MW && y < MH && S[y * MW + x] === 'water';
    for (let y = 2; y < MH - 2; y += 3) for (let x = 2; x < MW - 2; x += 3) {
      if (!isW(x, y)) continue;
      const nearEdge = !isW(x - 4, y) || !isW(x + 4, y) || !isW(x, y - 4) || !isW(x, y + 4);
      (nearEdge ? edge : water).push(x, y);
      if (!nearEdge && !isW(x - 8, y) || !isW(x + 8, y)) { /* keep ripples off the banks */ }
    }
    if (!water.length) return;
    const flow = (x: number, y: number) => {   // river runs south, pond is still
      const rx = this.gv ? GV.riverX : riverX;
      const inRiver = Math.abs(x - rx(y)) < 40;
      if (!inRiver) return { dx: 0, dy: 0 };
      const dy = 1, dx = (rx(y + 1) - rx(y));
      return { dx: dx * 14, dy: dy * 14 };
    };
    // 🚀 (29 Nov) a ripple / foam spot far outside the view is not animated: it waits a moment and picks a new spot — the
    //  water in sight looks the same, the phone stops running ~650 tweens a frame for water nobody sees
    const near = (x: number, y: number) => { const v = this.cameras.main.worldView; return x > v.x - 80 && x < v.right + 80 && y > v.y - 80 && y < v.bottom + 80; };
    const spawnRipple = (img: Phaser.GameObjects.Image, delay: number) => {
      const i = Math.floor(Math.random() * (water.length / 2)) * 2;
      const x = water[i], y = water[i + 1], f = flow(x, y);
      if (!near(x, y)) { img.setAlpha(0); this.time.delayedCall(delay + 1400 + Math.random() * 1600 + Math.random() * 400, () => { if (img.scene) spawnRipple(img, 0); }); return; }   // (waits as long as a ripple lasts: the same number in sight as before)
      img.setPosition(x, y).setAlpha(0).setTexture('td_rip' + Math.floor(Math.random() * 3));
      const dur = 1400 + Math.random() * 1600;
      this.tweens.add({ targets: img, x: x + f.dx + (Math.random() - 0.5) * 3, y: y + f.dy, duration: dur, delay, ease: 'Linear' });
      this.tweens.add({ targets: img, alpha: { from: 0, to: 0.85 }, duration: dur / 2, delay, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => spawnRipple(img, Math.random() * 400) });
    };
    const n = Math.min(260, Math.floor(water.length / 2 / 14));
    for (let k = 0; k < n; k++) spawnRipple(this.add.image(0, 0, 'td_rip0').setDepth(2).setOrigin(0.5), Math.random() * 3000);
    const spawnFoam = (img: Phaser.GameObjects.Image, delay: number) => {
      const i = Math.floor(Math.random() * (edge.length / 2)) * 2;
      if (!near(edge[i], edge[i + 1])) { img.setAlpha(0); this.time.delayedCall(delay + (600 + Math.random() * 700) * 2 + Math.random() * 600, () => { if (img.scene) spawnFoam(img, 0); }); return; }
      img.setPosition(edge[i], edge[i + 1]).setAlpha(0).setScale(0.6 + Math.random() * 0.6);
      this.tweens.add({ targets: img, alpha: { from: 0, to: 0.7 }, scale: img.scale * 1.4, duration: 600 + Math.random() * 700, delay, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => spawnFoam(img, Math.random() * 600) });
    };
    if (edge.length) for (let k = 0; k < Math.min(120, edge.length / 2 / 6); k++) spawnFoam(this.add.image(0, 0, 'td_foam').setDepth(2), Math.random() * 2500);
  }
  vignette!: Phaser.GameObjects.Image;
  label!: Phaser.GameObjects.Text;

  constructor() { super('TopDown'); }

  preload() {
    const st0 = runtime.state;   // (not there yet on the very first boot)
    queueTd(this, { gv: this.gv, room: this.inside >= 0, stageN: this.stageN, st: this.stageN && this.stageN !== WILD ? this.st : null, boss: !!(this.st?.boss || this.dungeon),
      mount: !!(st0 && mountOn(st0)), form: this.gv || testBots.n || !st0 ? null : this.F.key });
    // ❄ the winter village: the PixelLab snowy buildings (art-source/pixellab/winter); the rest get code snow (world/winter.ts)
    if (!this.stageN && !this.gv && this.inside < 0 && winterOn()) for (const [f, url] of Object.entries(WINTER_ART)) { const k = 'ow_' + f.split('/').pop()!.replace('.webp', ''); if (!this.textures.exists(k)) this.load.image(k, url); }
  }

  /** what the scene did not wait for: the other hero forms, the remaining effects, mounts and riding poses — loaded behind
   *  the running game (director: shorter 'please wait'); animations are made as soon as they arrive */
  loadLater() {
    if (!this.sys.isActive()) return;
    preloadFx2(this, 'all'); preloadMounts(this);   // ('all' skips what is already here)
    preloadChars(this, ['hero', 'heroF', ...Array.from({ length: 12 }, (_, i) => 'hr' + (i + 1)), 'hr17', 'hr18', 'hr19', ...SKINS.map(k => k.id)]);   // (💎 every gacha skin: others may wear one)
    if (!this.load.list.size) return;
    this.load.once(Phaser.Loader.Events.COMPLETE, () => { if (!this.sys.isActive()) return; createFx2Anims(this); createMountAnims(this); createCharAnims(this); });
    this.load.start();
  }
  stageN = 0;
  hudT = 0;
  regenT = 0;
  combat!: Combat;
  village?: Village;
  portals: { x: number; y: number; to: number | 'select' | 'starter' | 'guild' | 'out' | 'leave'; label: Phaser.GameObjects.Text }[] = [];
  get wild() { return this.stageN === WILD; }
  /** the dungeon's way of playing (one cave, timed, alone) — the daily dungeon and 🗼 the tower */
  get dungeon() { return isDungeon(this.stageN) || isTower(this.stageN); }
  get tower() { return isTower(this.stageN); }
  /** ⚔ the village raid's map (หมู่บ้านกลาง) */
  get townRaid() { return isRaid(this.stageN); }
  rv?: RaidView;
  /** the map's stage data (monster maps, the dungeon, the Deepwild) */
  get st() { return stageOf(this.stageN, runtime.state?.level ?? 1); }
  room = 1; roomPick?: number;
  /** the guild village (stage 0 once the player is in a guild; data.guild = false visits the starter village) */
  gv = false;
  /** inside a building of the guild village: its plot (-1 = outside) */
  inside = -1;
  arriveAt = -1;
  town?: GuildTown;
  raid?: RaidBattle;
  defense?: DefenseBattle;
  defendNext = false;
  hunters?: Hunters;
  heroBar?: Phaser.GameObjects.Graphics; heroTag?: Phaser.GameObjects.Text; heroPlate?: SupPlate;
  link?: RoomLink; peers?: OtherPlayers; heroBubble?: Phaser.GameObjects.Text; heroBubbleT = 0;
  /** which shared room this scene is (null = alone): village, guild village, monster map n, the Deepwild */
  /** the map's walls for the room (8 px cells: a cell is a wall if any part is blocked or water), its meadows and gate */
  wallGrid() {
    const c = 8, w = Math.floor(MW / c), h = Math.floor(MH / c), bits = new Uint8Array(Math.ceil(w * h / 8));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let wall = this.surfAt(i * c + 4, j * c + 4) === 'water';
      for (let y = 0; y < c && !wall; y += CELL) for (let x = 0; x < c && !wall; x += CELL) if (this.isBlocked(i * c + x, j * c + y)) wall = true;
      if (wall) { const k = j * w + i; bits[k >> 3] |= 1 << (k & 7); }
    }
    let b = ''; for (let i = 0; i < bits.length; i += 4096) b += String.fromCharCode(...bits.subarray(i, i + 4096));
    // hb: cells under a tree crown — the room never spawns a monster there (player feedback: they hid in the trees)
    const hide = new Uint8Array(bits.length);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.underCanopy(i * c + 4, j * c + 4)) { const k = j * w + i; hide[k >> 3] |= 1 << (k & 7); }
    let hb = ''; for (let i = 0; i < hide.length; i += 4096) hb += String.fromCharCode(...hide.subarray(i, i + 4096));
    const gate = this.portals.find(p => p.to === 0) ?? { x: 46, y: this.trailMain(24) };
    return { w, h, c, b: btoa(b), hb: btoa(hb), cl: this.clearings.map(q => ({ x: Math.round(q.x), y: Math.round(q.y), r: Math.round(q.r), boss: !!q.boss })), gate: { x: Math.round(gate.x), y: Math.round(gate.y) } };
  }
  /** a map with fighting (monster maps, the Deepwild, dungeons, raids, war): HP bars over heads show only here */
  fightMap() { return !!(this.stageN || this.wild || this.dungeon || this.raid || this.defense || this.raidMode || this.warSide); }
  roomId(): string | null {
    if (trial.on) return null;   // (🧪 the trial: alone, nobody sees the copy)
    if (this.dungeon || this.raid || this.defense || this.raidMode || this.warSide || this.inside >= 0) return null;
    if (this.wild) return 'w';
    if (isSky(this.stageN)) return null;   // (☁ the sky dungeon: one's own run)
    if (isPvp(this.stageN)) return 'm' + PVP + '-' + (brRound()?.id ?? 0);   // (⚔ one room per team round — systems/br.ts)
    if (isHeaven(this.stageN)) return heavenRoomOf(S().level, HV_CH.n);
    if (isTeamDng(this.stageN)) return tdNow.room || tdRoom(this.stageN, party.p?.id ?? 'none');   // (⚔ the party's own room)
    if (isDivine(this.stageN)) return divRoomOf(this.stageN, HV_CH.n);   // (🌑 channels too)   // (🪽 one room per level band — the whole server's heroes of my band)
    if (this.stageN) return 'm' + this.stageN;
    if (this.gv) { const g = guildOf(S()) as { id?: string } | null; return g?.id ? ('g-' + String(g.id).toLowerCase().replace(/[^a-z0-9]/g, '')).slice(0, 32) : 'gv'; }
    return 'v';
  }
  /** a chat bubble over my own hero */
  heroSay(text: string) {
    this.heroBubble?.destroy();
    this.heroBubble = this.add.text(0, 0, text, { fontFamily: 'sans-serif', fontSize: '7px', color: '#1a1410', backgroundColor: '#fff3c8', padding: { x: 3, y: 2 }, wordWrap: { width: 110 }, resolution: 6 }).setOrigin(0.5, 1).setDepth(99993);
    this.heroBubble.setData('noTr', true).setText(text);   // (what I typed, as typed)
    this.heroBubbleT = this.time.now + 4500;
  }
  /** VIP aura: flames behind the hero + a soft glow of the same flames over it */
  aura?: { key: string; on: Phaser.GameObjects.Sprite; glow: Phaser.FX.Glow; fire: Phaser.GameObjects.Particles.ParticleEmitter };
  heroRing?: Phaser.GameObjects.Sprite | null;
  supAura?: Phaser.GameObjects.Sprite | null;
  /** 🤖 the village's own heroes in this room */
  bots?: BotCrowd;
  /** riding a mount (world/mount.ts); fighting / gathering gets off for a moment */
  riding?: Riding; rideBlockT = 0; heroMoving = false;
  /** ⛈ the storm-cloud pet (systems/cosmetics.ts) and its lightning guide to the roaming boss */
  homeArr?: Phaser.GameObjects.Graphics; homeTx?: Phaser.GameObjects.Text; homeTag?: Phaser.GameObjects.Text; pet?: StormCloud; fox?: FoxPet; snake?: FoxPet; fairy?: FoxPet; squidPet?: FoxPet; foxHuntAt = 0; foxSniffT = 0; foxSniffed = new Set<number>(); foxPoint: { sid: number; until: number; what: string } | null = null; foxArrow?: Phaser.GameObjects.Graphics; foxArrowTx?: Phaser.GameObjects.Text; guide?: Phaser.GameObjects.Graphics; guideTx?: Phaser.GameObjects.Text; heroTagGold = 0;
  /** 🗺 tapped on the big map: walking there by itself (any move of the stick / AUTO cancels it) */
  walkGoal: { x: number; y: number; key: object } | null = null; walkMark?: Phaser.GameObjects.Graphics;
  /** ⚔ the +5 / +10 weapon circle under the feet (world/upgRing.ts) */
  upgRing?: UpgRing;
  raidMode = false;
  hot: { x: number; y: number; label: string; act: HotAct }[] = [];
  /** 🏠 (the home village, director 22 Nov: every building has an inside) inside >= 100 = plot inside-100, >= 200 = NPC house */
  get mainRoom(): { kind: RoomKind; plot: number; name: string } | null {
    if (this.gv || this.inside < 100) return null;
    if (this.inside >= 200) { const hn = HOUSES[this.inside - 200]?.[0] ?? ''; return hn.startsWith('townhall') ? { kind: 'hall', plot: -1, name: 'บ้านผู้เฒ่า' } : { kind: 'house', plot: -1, name: 'บ้านชาวบ้าน' }; }
    const plot = this.inside - 100, b = buildingAt(S(), plot); if (!b) return null;
    const t = b.type as BuildingId, kind = t === 'home' ? 'house' : t === 'tower' ? 'barracks' : roomOf(t);
    return kind ? { kind, plot, name: t === 'home' ? 'บ้านของฉัน' : `${BUILDINGS[t].name} Lv${b.level}` } : null;
  }
  get roomKind(): RoomKind | null { if (this.inside < 0) return null; if (!this.gv) return this.mainRoom?.kind ?? null; if (this.inside >= 10) return 'house'; const t = GUILD_BLD_AT[this.inside]; return t ? roomOf(t) : null; }
  warSide: null | 'home' | 'enemy' = null; warT = 0; warShown = false;
  /** after a reload for an update: put the hero back on the spot, the Deepwild farm back on (core/resume.ts) */
  resumePos: { x: number; y: number } | null = null; resumeFarm = false;
  init(data: { stage?: number; /** 🗼 the tower floor */ floor?: number; room?: number; guild?: boolean; inside?: number; at?: number; raid?: boolean; war?: 'home' | 'enemy'; pos?: { x: number; y: number }; farm?: boolean }) {
    // 🧪 a skin trial lives on map 1 only: any other way out (a portal, dying, home) puts the real hero back — in the village
    if (trial.on && (data?.stage !== TRIAL_STAGE || data.inside !== undefined || data.guild || data.raid || data.war || data.floor !== undefined)) { trialEnd(); skinTry(null); trialBanner(false); data = { stage: 0 }; play.resync(); }
    this.resumePos = data?.pos && data.pos.x >= 0 ? data.pos : null; this.resumeFarm = !!data?.farm;
    this.stageN = data?.stage ?? 0; this.roomPick = data?.room;
    setGodMap(isDivine(this.stageN) || isSky(this.stageN));   setPotGodFirst(isDivine(this.stageN) || isSky(this.stageN));   // (✦ divine potions first there)   // (✦ ×10 numbers: the divine lands only)
    if (isTower(this.stageN)) TOWER_CUR.f = Math.max(1, Math.min(TOWER_TOP, Math.floor(data?.floor ?? TOWER_CUR.f)));
    if (isSky(this.stageN)) SKY_CUR.t = Math.max(1, Math.min(20, Math.floor(data?.floor ?? SKY_CUR.t)));   // (☁ the sky tier)   // (🗼 the floor shown — before anything reads the stage)
 MW = isHeaven(this.stageN) || isDivine(this.stageN) ? 3072 : isFpk(this.stageN) ? 1920 : this.wild || isPvp(this.stageN) ? 2560 : this.stageN ? 2048 : 1600; MH = isHeaven(this.stageN) || isDivine(this.stageN) ? 2048 : isFpk(this.stageN) ? 1344 : this.wild || isPvp(this.stageN) ? 1792 : this.stageN ? 1408 : 1280;   // (⚔ the team battlefield is big: chests take finding)
    const st0 = runtime.state;
    // (players 17 Nov: guild members always landed in the guild village — on start, after a recall, a death, a map's "village"
    //  gate. Now the home village is home for everyone; the guild village only when asked for: its gate, the guild menu, a war)
    this.gv = !this.stageN && !!data?.guild && !!(st0 && guildOf(st0));
    this.inside = this.gv || !this.stageN ? data?.inside ?? -1 : -1; this.arriveAt = data?.at ?? -1;   // (🏠 the home village has insides too: >= 100)
    this.warSide = this.gv && data?.war && WC.war && !WC.war.over ? data.war : null; WC.side = this.warSide; this.warShown = false; this.warT = 0;
    if (this.warSide === 'enemy' && WC.war) RAID_DATA = { rival: WC.war.rival, structs: rivalStructs(WC.war.rival), secs: Math.max(1, Math.round((WC.war.end - Date.now()) / 1000)), war: true };
    this.raidMode = this.gv && (!!(data as { raid?: boolean })?.raid || this.warSide === 'enemy') && !!RAID_DATA;
    this.defendNext = this.gv && !!(data as { defend?: boolean })?.defend; this.defense = undefined;
    if (this.raidMode) this.inside = -1;
    if (this.gv) { MW = this.inside >= 0 ? RW : GV.VW; MH = this.inside >= 0 ? RH : GV.VH; }
    else if (!this.stageN && this.inside >= 100) { MW = RW; MH = RH; }
    if (this.dungeon) { MW = 1536; MH = 1024; }
    if (isWbMap(this.stageN)) { MW = 1600; MH = 1120; }
    if (isSky(this.stageN)) { MW = 3072; MH = 768; }
    if (isTeamDng(this.stageN)) { MW = 2560; MH = 1600; }   // (⚔ the team dungeon: the divine plans, smaller — the party stays together)   // (☁ one long lane to the right)
    if (isArena(this.stageN)) { MW = 1280; MH = 896; }   // (⚔ the Golden Temple: one roundabout, everyone close)   // (🌋 the world boss's arena: small — walk in and there it is)
    if (this.townRaid) { MW = RAID_W; MH = RAID_H; }
    this.cave = undefined; this.divSegs = [];
    this.openField = false; this.fieldWater = undefined; this.fieldBridges = []; this.fieldLakes = []; this.fieldRiver = undefined;   // (the scene survives a restart)
    if (this.wild) this.makeWild(); else if (this.dungeon) this.makeCave(this.tower ? towerLandIdx(TOWER_CUR.f) * 10 + 2 : (this.stageN - DUNGEON) * 10 + 2);
    else if (this.townRaid) { this.makeTrails(7); this.clearings = [...RAID_BLD.map(b => ({ x: b.x, y: b.y - 30, r: 150 })), { x: 768, y: 540, r: 300 }, { x: 768, y: 720, r: 220 }]; }   // (the five buildings stand in open ground)
    else if (isWbMap(this.stageN)) this.makeArena();
    else if (isArena(this.stageN)) { this.trailMain = () => MH / 2; this.trailOff = (x, y) => Math.abs(duelRing(x, y) - 1) * 100; this.clearings = []; this.ponds = []; }
    else if (isDivine(this.stageN) || isTeamDng(this.stageN)) this.makeDivine(this.stageN);
    else if (isSky(this.stageN)) this.makeSky();
    else if (this.stageN >= 1 && this.stageN <= 50 && !this.dungeon) this.makeFields(this.stageN);   // (🌾 the 50 monster maps)
    else if (this.stageN) this.makeTrails(this.stageN);
  }

  create() {
    readableLabels(this);   // (small names / signs grow on small phone screens)
    unpackAtlas(this, 'obj', 'o_');   // map objects back under their own keys before anything is placed
    this.pChest = null; this.pvpLoot = new Map(); this.bv = undefined; this.vpod = undefined; this.fplz = undefined; this.culler = undefined;   // (the scene instance survives a restart: its battlefield objects are gone)
    if (!runtime.state) runtime.state = loadGame() ?? startNewGame();
    applyGfx(this.game, uiOpt(S()));   // (FPS cap + low graphics from the settings)
    if (TEST_HOOKS) (window as unknown as { __tdS: typeof S }).__tdS = S;   // tests only (localhost)
    if (TEST_HOOKS) (window as unknown as { __town: typeof setTownView }).__town = setTownView;
    this.selectUi = null; this.atkReady = 0; this.portalCool = this.time.now + 1500; this.makingUi = false; this.portalArmed = false;
    this.crowd = undefined; this.farm = null; this.grid = undefined; this.hgrid = undefined; this.path = null; this.lamps = []; this.fires = []; this.nodes = []; this.casts = []; this.tall = []; this.faded.clear(); this.dayT = -1e9; this.reserved = new Set(); this.dead = false; this.attacking = false; this.portals = []; this.skillReady = {};
    this.autoHome = null; this.autoTarget = null; this.autoBoss = null; this.bossFight = null; this.autoBad.clear(); this.farmJob = null; this.swingOn = { t: null, hp: 0, at: 0 };   // (1 Dec: AUTO's circle and targets from the last visit of this map stayed — the circle sat on an old spot by a wall)
    this.combat = new Combat(this as never); this.rv = undefined; raidFlag.on = this.townRaid; raidFlag.wave = 0; this.events.once('shutdown', () => { raidFlag.on = false; });
    wbFlag.on = isWbMap(this.stageN); arenaFlag.on = isArena(this.stageN); fpkFlag.on = isFpk(this.stageN); this.fpkIn = this.time.now; if (fpkFlag.on && FPK_GATE.closed) this.time.delayedCall(300, () => { bus.emit(EV.TOAST, `🚫 ${tr('ดินแดนไร้กฎปิดอยู่')}`, '#ff8a6a'); this.scene.restart({ stage: 0 }); }); if (fpkFlag.on && !this.sys.game.device.input.touch) this.time.delayedCall(2500, () => bus.emit(EV.TOAST, `⌨ ${tr('คีย์ลัด: Space ตี • 1-4 สกิล • F1/F2 ยา • กด E ค้าง = ตีคน • R = ออโต้ตีคน • Q = ออโต้')}`, '#c8e8ff')); this.fpkLock = ''; this.pkOn = false; this.pkHold = false; this.pkAuto = false; this.fpkLockG = undefined; this.fpkLockT = undefined; document.getElementById('mc-fpk')?.remove(); if (fpkFlag.on) { const k = this.fpkHud().querySelector<HTMLDivElement>('#mc-fpk-k'); if (k) k.textContent = `👑 ${tr('บัลลังก์ว่าง — ล้มผู้เล่นเพื่อครอง')}`; } this.arenaOver = false; this.events.once('shutdown', () => { wbFlag.on = false; arenaFlag.on = false; fpkFlag.on = false; this.warMusic?.stop(); this.warMusic = undefined; document.getElementById('mc-arena')?.remove(); });
    if (wbFlag.on || arenaFlag.on) { this.warMusic = new WarMusic(); this.time.delayedCall(600, () => this.warMusic?.start()); }   // (🥁 director: war music in the boss room)
    this.blocked = new Uint8Array((MW / CELL) * (MH / CELL)); this.hard = new Uint8Array(this.blocked.length); this.softProps = this.stageN > 0 || this.villageOpen;
    this.paintGround();
    this.animateWater();
    this.makePropTextures();
    createCharAnims(this);
    this.shadowTex();
    const sp0 = this.spawnPoint();
    this.shadow = this.contact(sp0.x, sp0.y, 24, 9, 0.5);
    this.time.delayedCall(250, () => sfx.door());   // arriving on a map
    this.hero = this.add.sprite(sp0.x, sp0.y, 'c_hero_idle', 0); setIdle(this.hero, this.F.key, this.inside >= 0 ? 4 : 0);
    // the game reloads itself for an update: where to bring the player back (a dungeon run / raid / war cannot be resumed: it waits)
    resumeFrom(() => { saveGame(S()); return { busy: this.dungeon || this.raidMode || !!this.warSide, at: { stage: this.stageN, room: this.roomPick, guild: this.gv, inside: this.inside, x: Math.round(this.hero.x), y: Math.round(this.hero.y), farm: !!this.farm, at: Date.now() } }; });
    if (this.resumePos) { const rp = this.resumePos; this.resumePos = null; this.time.delayedCall(60, () => { if (!this.hero?.active) return; this.hero.setPosition(rp.x, rp.y); this.cameras.main.centerOn(rp.x, rp.y); }); }   // (a spot that is blocked now is fixed by the stuck rescue in update())
    this.abT = 0;
    if (this.stageN >= 1 && this.stageN <= 50) this.events.once('shutdown', () => { if (!this.dead) abClear(); });   // (▶ the map left by hand: AUTO doesn't come back here)
    if (!this.stageN && !this.gv && this.inside < 0) this.time.delayedCall(2200, () => this.autoBack());
    if (this.resumeFarm && this.wild) { this.resumeFarm = false; this.time.delayedCall(1500, () => { if (this.sys.isActive() && !this.farm) this.startFarm(); }); }
    createFx2Anims(this); createMountAnims(this);
    this.time.delayedCall(300, () => this.loadLater());
    this.town = this.gv && this.inside < 0 ? new GuildTown(this as never) : undefined; this.hot = [];
    { const s0 = S(), d0 = derive(s0); if (s0.hp <= 0) s0.hp = d0.maxHp; }
    this.titleTx = this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontSize: '7px', color: '#ffd84a', stroke: '#1a1208', strokeThickness: 3, resolution: 6 }).setOrigin(0.5).setDepth(99995);
    // register the map with the server BEFORE anything spawns (entering clears the server's spawn list)
    if (refused(act('enterMap', { n: this.stageN, ...(this.tower ? { f: TOWER_CUR.f } : {}), ...(isSky(this.stageN) ? { t: SKY_CUR.t } : {}) }))) { bus.emit(EV.TOAST, 'เซิร์ฟปฏิเสธการเข้าแผนที่', '#ff8a6a'); this.time.delayedCall(50, () => this.scene.restart({ stage: 0 })); }
    ensurePfx(this, pfxFor(currentSkills(S())));   // skill effects for the current form (loaded in the background)
    if (this.stageN && !this.wild) ensurePfx(this, MONSTER_PFX(this.st.land.id));   // monsters / boss attacking the hero
    this.placeProps();
    if (isArena(this.stageN)) { const p = this.arenaSpot(); this.hero.setPosition(p.x, p.y); this.cameras.main.centerOn(p.x, p.y); if (S().auto && !(isRelax(this.stageN) && !RELAX_PVP)) { S().auto = false; bus.emit(EV.STATE_CHANGED); } }   // (⚔ in at a random spot, away from the others; AUTO off — director: no AUTO here)
    // 🚀 (director 29 Nov: lighter on phones, nothing lost) map objects far outside the view are not drawn (world/cull.ts) —
    //  the map's static pictures and words, taken once it is built; the hero, labels on the minimap and the water's own ripples stay out
    this.culler = new Culler();
    if (CULL_ON) this.time.delayedCall(1200, () => { if (!this.sys.isActive()) return; for (const o of this.children.list) {
      if ((o.type !== 'Image' && o.type !== 'Text') || o === this.hero || o === this.shadow || (o as Phaser.GameObjects.Image).getData?.('mm') || (o.cameraFilter & this.cameras.main.id)) continue;   // (screen overlays drawn by the UI camera: never)
      const k = (o as Phaser.GameObjects.Image).texture?.key ?? ''; if (k === 'td_ground' || k.startsWith('td_rip') || k === 'td_foam') continue;
      this.culler!.add(o as Phaser.GameObjects.Image);
    } });
    // 🏳 (players 28 Nov: "there is no button to get out") a way out of the tower / the dungeon from anywhere in it
    if ((this.dungeon && this.inside < 0) || isArena(this.stageN) || isSky(this.stageN)) {
      document.getElementById('mc-exit')?.remove();
      const b = document.createElement('button'); b.id = 'mc-exit'; b.textContent = `🏳 ${tr(isRelax(this.stageN) ? 'ออกจากห้อง' : isArena(this.stageN) ? 'ออกจากวิหาร' : this.tower ? 'ออกจากหอคอย' : 'ออกจากดันเจี้ยน')}`;
      b.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 54px);transform:translateX(-50%);z-index:7;border:1px solid #c8a04a;border-radius:10px;background:rgba(40,24,10,.85);color:#ffe7a0;font:700 12px system-ui;padding:4px 12px;cursor:pointer';
      b.onclick = () => {
        if (!this.sys.isActive() || this.portalCool > this.time.now + 9000) return;
        if (!this.dDone && !isArena(this.stageN) && !confirm(tr(this.tower ? 'ออกจากหอคอย? ครั้งหน้าเริ่มที่ชั้นเช็คพอยต์' : 'ออกจากดันเจี้ยน? รอบนี้จะหายไป (นับเป็น 1 ครั้งของวันนี้)'))) return;
        b.remove(); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: 0 }));
      };
      document.body.appendChild(b); this.events.once('shutdown', () => b.remove());
    } else document.getElementById('mc-exit')?.remove();
    if (isHeaven(this.stageN) || isDivine(this.stageN)) {   // 🪽 channels (director 3 Dec): tap = the chooser (heroes in each); hidden while a window is open
      const b = document.createElement('button'); b.id = 'mc-ch'; let cnt = '';
      const label = () => { b.textContent = `📡 CH ${HV_CH.n}/${HEAVEN_CH}${cnt} ▾`; }; label();
      b.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 54px);transform:translateX(-50%);z-index:7;border:1px solid #9ad0ff;border-radius:10px;background:rgba(10,24,40,.85);color:#d8f0ff;font:700 12px system-ui;padding:4px 12px;cursor:pointer';
      b.onclick = () => {
        if (!this.sys.isActive() || this.dead || this.portalCool > this.time.now + 9000) return;
        const was = HV_CH.n;
        hvPick(S().level, ch => {
          if (ch === was || !this.sys.isActive()) return;
          bus.emit(EV.TOAST, `📡 ${tr('ย้ายไป')} CH ${ch}`, '#9ad0ff');
          b.remove(); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: this.stageN }));
        }, this.stageN);
      };
      document.body.appendChild(b); this.events.once('shutdown', () => { b.remove(); document.getElementById('mc-hvpick')?.remove(); });
      const ui = this.scene.get('TdUI') as unknown as { panels?: { isOpen: boolean } } | null;
      this.time.addEvent({ delay: 250, loop: true, callback: () => { b.style.display = ui?.panels?.isOpen ? 'none' : ''; } });
      const count = () => void hvCounts(S().level, this.stageN).then(n => { if (n) { cnt = ` • 👥${n[HV_CH.n - 1] ?? 0}`; label(); } });
      count(); this.time.addEvent({ delay: 30000, loop: true, callback: count });
    } else document.getElementById('mc-ch')?.remove();
    // return scroll: back to the village from any map
    const recall = () => { if (!this.stageN || this.dead) return; if (isPvp(this.stageN)) { bus.emit(EV.TOAST, '⚔ ในสมรภูมิใช้ม้วนกลับบ้านไม่ได้ — เดินไปที่ประตูทางออก', '#ff8a6a'); return; } if (isFpk(this.stageN)) { bus.emit(EV.TOAST, '🩸 ดินแดนไร้กฎใช้ม้วนกลับบ้านไม่ได้ — เดินไปที่ประตูกลับหมู่บ้าน', '#ff8a6a'); return; } this.portalCool = this.time.now + 99999; fx2(this, 'fx_recall', this.hero.x, this.hero.y + 6, this.hero.y + 1); sfx.cast(); this.time.delayedCall(650, () => this.cameras.main.fadeOut(250)); this.time.delayedCall(910, () => showWait()); this.time.delayedCall(950, () => this.scene.restart({ stage: 0 })); };
    bus.on('td:recall', recall); this.events.once('shutdown', () => bus.off('td:recall', recall));
    const goWb = () => { if (!this.dead && !isWbMap(this.stageN)) this.enterStage(WBOSS_N); };   // 🌋 the event window's "go fight" button
    bus.on('td:wboss', goWb); this.events.once('shutdown', () => bus.off('td:wboss', goWb));
    const wbEv = () => { if (!this.stageN && !this.gv && this.inside < 0 && wbShown() && !this.portals.some(p => p.to === WBOSS_N)) this.wbPortal(); };   // (the event opened while in the village)
    bus.on('wb:ev', wbEv); this.events.once('shutdown', () => bus.off('wb:ev', wbEv)); void refreshWb();
    // (23 Nov audit: the main quest's "use skills" counted here only — kills paid by the map room carry no casts) every 3 s
    //  the casts go to the server too, so its count and the quest's match
    this.time.addEvent({ delay: 3000, loop: true, callback: () => { if (castQ.n > 0 && isOnline()) { const n = castQ.n; castQ.n = 0; void callServer('casts', { n }); } } });
    const qNav = (spec?: NavSpec) => this.questNav(spec); bus.on('td:questNav', qNav); this.events.once('shutdown', () => bus.off('td:questNav', qNav));
    if (navAuto.on) { navAuto.on = false; if (this.stageN && !this.wild && !this.dungeon && !this.townRaid) this.time.delayedCall(1500, () => { if (this.sys.isActive() && !S().auto) this.toggleAuto(); }); }   // (🧭 quest guide: fight on arrival)
    const onFx = (k: string) => fx2(this, k, this.hero.x, this.hero.y - 18, 99993, 1);
    bus.on('td:fx', onFx); this.events.once('shutdown', () => bus.off('td:fx', onFx));
    { const onTry = (id: string) => { this.fAuraTry = { id, until: Date.now() + 10000 }; }; bus.on('aura:try', onTry); this.events.once('shutdown', () => { bus.off('aura:try', onTry); this.fAura?.destroy(); this.fAura = undefined; }); }   // 💫 the shop's 'try it on'
    this.village = this.stageN || this.gv || this.inside >= 0 ? undefined : new Village(this, MW, MH);   // (🏠 indoors: no village crowd)
    if (this.village && xmasOpen()) {   // 🎄 the Christmas tree days: a big decorated tree beside the elder (PixelLab art)
      const put = () => { if (!this.sys.isActive()) return; ensureDot(this); const im = this.add.image(478, 500, 'xmas_big').setOrigin(0.5, 1).setDepth(500).setScale(0.9);
        this.add.particles(478, 400, 'fx_skin_dot', { x: { min: -26, max: 26 }, y: { min: 0, max: 80 }, lifespan: 1200, scale: { start: 0.08, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xffe27a, 0xff6a5a, 0x7ad0ff], frequency: 220, blendMode: 'ADD' }).setDepth(501); void im; };
      if (this.textures.exists('xmas_big')) put(); else { this.load.image('xmas_big', xmasBigPng); this.load.once('complete', put); this.load.start(); }
    }
    const home = () => { this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: 0, guild: true })); };
    bus.on('td:guildHome', home); this.events.once('shutdown', () => bus.off('td:guildHome', home));
    this.events.once('shutdown', () => { if (this.stageN && !this.wild && !this.dungeon && !this.townRaid) act('supplyTick', {}); });   // the last minutes on the map are eaten too
    const goRaid = (r: RaidStart) => { RAID_DATA = r; this.portalCool = this.time.now + 99999; sfx.door(); this.cameras.main.fadeOut(300); this.time.delayedCall(310, () => showWait()); this.time.delayedCall(340, () => this.scene.restart({ stage: 0, guild: true, raid: true })); };
    bus.on('td:raid', goRaid); this.events.once('shutdown', () => bus.off('td:raid', goRaid));
    const goDefend = () => {
      if (this.town && this.inside < 0 && !this.raid) { if (!this.defense) { this.defense = new DefenseBattle(this as never, this.town); this.defense.start(); } return; }
      this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: 0, guild: true, defend: true }));
    };
    bus.on('td:defend', goDefend); this.events.once('shutdown', () => bus.off('td:defend', goDefend));
    // guild war: watch / fight on either side (the server runs the war; switching sides reloads the village)
    const goWar = (side?: 'home' | 'enemy') => {
      const w = WC.war ?? syncWar(); if (!w || w.over) return;
      const to = side ?? (this.warSide === 'enemy' ? 'home' : 'enemy');
      this.portalCool = this.time.now + 99999; sfx.door(); this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait());
      this.time.delayedCall(300, () => this.scene.restart({ stage: 0, guild: true, war: to }));
    };
    const swap = () => goWar(); bus.on('td:war', goWar); bus.on('td:warSwap', swap);
    this.events.once('shutdown', () => { bus.off('td:war', goWar); bus.off('td:warSwap', swap); });
    const goStage = (n: number) => { if (this.stageN === n) { bus.emit(EV.TOAST, 'คุณอยู่ในแผนที่นี้แล้ว — ตามหาบอส 👑', '#ffb04a'); return; } this.enterStage(n); };
    bus.on('td:goStage', goStage); this.events.once('shutdown', () => bus.off('td:goStage', goStage));
    // ⚔ (ui/teamLobbyDom.ts) the leader pressed start: every member's game goes in at once (not when already in it / dead)
    const lobbyGo = (n: number) => { if (!isTeamDng(n) || this.stageN === n || this.dead) return; this.enterStage(n); };
    bus.on('td:lobbyGo', lobbyGo); this.events.once('shutdown', () => bus.off('td:lobbyGo', lobbyGo));
    // 🧪 the skin trial (ui/skinShopDom.ts): from the village only — a top-form hero of the skin's class, on map 1
    const onTrial = (id: string) => {
      const def = SKIN_BY_ID[id]; if (!def || trial.on) return;
      if (this.stageN || this.dungeon || this.raid || this.gv || this.inside >= 0 || this.townRaid || this.defense || this.raidMode || this.warSide) { sfx.error(); bus.emit(EV.TOAST, tr('🧪 กลับหมู่บ้านก่อน แล้วค่อยกดทดลองสกิน'), '#ffb08a'); return; }
      flushSpawns();
      if (!trialBegin(id, c => { adminForm(c, def.cls, 4); c.level = Math.max(c.level, 100); if (c.outfit === 'gather') c.outfit = 'hunt'; const d = derive(c); c.hp = d.maxHp; c.mp = d.maxMp; })) return;
      skinTry(id); trialBanner(true); sfx.levelUp();
      this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(300, () => this.scene.restart({ stage: TRIAL_STAGE }));
    };
    const offTrial = () => { if (!trial.on) return; this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(300, () => this.scene.restart({ stage: 0 })); };
    bus.on('td:trial', onTrial); bus.on('td:trialEnd', offTrial); this.events.once('shutdown', () => { bus.off('td:trial', onTrial); bus.off('td:trialEnd', offTrial); });
    const onBots = () => {
      if (this.wild) { this.portalCool = this.time.now + 99999; this.scene.restart({ stage: WILD, room: this.room }); return; }
      if (!this.stageN || this.wild) { bus.emit(EV.TOAST, 'บอทใช้ได้ในแผนที่มอนและป่าดงดิบ', '#ffd8a0'); return; }
      this.joinRoom();
    };
    bus.on('td:bots', onBots); this.events.once('shutdown', () => bus.off('td:bots', onBots));
    this.hunters = undefined;
    this.heroBar = this.add.graphics().setDepth(99991);
    { const nm = accountName(); if (nm && S().name !== nm) { S().name = nm; saveGame(S()); } }   // the name chosen on the server
    // the map room: other real players in this map (not in the private dungeon, a building, raids or the war)
    this.bots?.destroy(); this.bots = undefined;
    this.peers?.destroy(); this.link?.close(); this.link = undefined; this.peers = undefined;
    this.tdEndT = 0; if (!isTeamDng(this.stageN)) { tdNow.s = null; tdNow.room = ''; }
    if (isTeamDng(this.stageN)) {   // ⚔ the run is over (the room says): home a little later — the result window comes from the server
      const onTd = () => { const t = tdNow.s; if (!t?.done || this.tdEndT || !this.sys.isActive()) return; this.tdEndT = Date.now();
        bus.emit(EV.TOAST, t.won ? `🏆 ${tr('ผ่านดันเจี้ยนทีม! กลับหมู่บ้านใน 10 วินาที')}` : `⌛ ${tr('หมดเวลา — ไม่ผ่าน กลับหมู่บ้านใน 10 วินาที')}`, t.won ? '#ffe680' : '#ff8a6a');
        this.time.delayedCall(10000, () => { if (this.sys.isActive() && isTeamDng(this.stageN)) this.scene.restart({ stage: 0 }); }); };
      bus.on('td:state', onTd); this.events.once('shutdown', () => bus.off('td:state', onTd));
      const onSc = () => tdScrollBtn(this.sys.isActive() ? S() : null); bus.on('td:state', onSc); bus.on(EV.STATE_CHANGED, onSc);   // (📜 the bond scroll button)
      this.events.once('shutdown', () => { bus.off('td:state', onSc); bus.off(EV.STATE_CHANGED, onSc); tdScrollBtn(null); });
    }
    { const offK = () => { this.peers?.destroy(); this.link?.close(); this.link = undefined; this.peers = undefined; };   // (📱 another device took the hero: this one leaves the map room — net/devices.ts)
      bus.on('net:kicked', offK); this.events.once('shutdown', () => bus.off('net:kicked', offK)); }
    { const rid = play.kicked ? '' : this.roomId(); if (!rid) partyRoom(this.dungeon ? 'dng' : ''); if (rid) {
      const shared = rid === 'w' || rid.startsWith('m');   // monster maps and the Deepwild: one set of monsters for the room
      const link = new RoomLink(rid, e => {
        // the room runs the map's monsters: this game sends the map's walls and shows what the room says
        if (e.t === 'srv' || e.t === 'grid?') { if (shared) { if (e.t === 'srv') this.combat.solo = !!e.solo; this.combat.setMirror(true); link.grid(this.wallGrid()); } return; }   // (solo: own monsters stay, the room sends roaming bosses)
        if (e.t === 'host') { if (shared) this.combat.setMirror(!!e.id && e.id !== link.me); return; }   // (an older server)
        if (e.t === 'ms' || e.t === 'mhp' || e.t === 'mdead' || e.t === 'matk' || e.t === 'mfx' || e.t === 'wb') { if (shared) this.combat.netEvent(e); return; }
        if (e.t === 'rs') { this.rv?.onState(e); return; }
        if (e.t === 'rend') { this.rv?.onEnd(e, link.me, () => this.raidBack()); return; }
        if ((e as { t: string }).t === 'fix') {   // 🏃 the map room cut a step back (moving faster than the game allows): stand where it says
          const f = e as unknown as { x: number; y: number }, h = this.hero; if (h && Math.hypot(h.x - f.x, h.y - f.y) > 6) h.setPosition(f.x, f.y); return; }   // (no tween is stopped: the respawn fade ends the death)
        if (e.t === 'bteams' || e.t === 'bstart' || e.t === 'bend') { this.brEvent(e, link); return; }
        if (e.t === 'ascore' || e.t === 'aend') { this.arenaEvent(e, link.me); return; }
        if (e.t === 'fking') { this.fpkThrone(e, link.me); return; }
        if (e.t === 'pheal') { if (!this.dead) this.combat?.partyHealed(e.pct, e.name); return; }   // (✚ a party friend's heal reached me)
        if (e.t === 'pkill' && isFpk(this.stageN)) this.fpkFeed(e, link.me);   // (🩸 the kill feed — then as on the battlefield)
        if (e.t === 'php' || e.t === 'pkill' || e.t === 'pdrop' || e.t === 'pgone') { if (e.t === 'pkill' && isArena(this.stageN)) { this.arenaKill(e, link.me); return; } this.pvpEvent(e, link.me); return; }
        if (e.t === 'pchint' || e.t === 'pchest' || e.t === 'pcopen' || e.t === 'pcstop' || e.t === 'pcgone') { this.chestEvent(e, link.me); return; }
        this.peers?.event(e, t => this.heroSay(t)); if (e.t === 'c') bus.emit('td:chat', e);
      }, isPvp(this.stageN) ? 1 : friendShard(rid));   // (👥 the same room of this map as a party friend)
      this.link = link; this.peers = new OtherPlayers(this, link);
      if (botRoomOk(rid)) {   // 🤖 the heroes who live here (world/botCrowd.ts) — the same for everyone in this room
        const sc = this, start = { x: this.hero.x, y: this.hero.y }, village = rid === 'v';
        this.bots = new BotCrowd({
          scene: this, village, mw: MW, mh: MH, mobs: this.st?.land.mobs.map(m => m.key) ?? [], peers: () => sc.peers,
          get entry() { const g = sc.portals.find(p => p.to === 0) ?? sc.portals.find(p => p.to === 'select'); return village ? { x: NORTH_X, y: 112 } : g ? { x: g.x, y: g.y + 30 } : start; },
          grid() { const g = (sc.grid ??= new PathGrid(MW, MH, (x, y) => sc.isBlocked(x, y))); if (!g.reach) { const e = this.entry; g.flood(e.x, e.y); } return g; },
          spots: village ? [...PLOTS.slice(0, 9).map(p => ({ x: p.x, y: p.y + 34, door: true })), ...HOUSES.map(([, x, y]) => ({ x, y: y + 32, door: true })), { x: SMELTER.x, y: SMELTER.y + 32, door: true },
            ...VSTALLS.map(([x, y]) => ({ x, y: y + 26 })), { x: MONUMENT.x, y: MONUMENT.y + 30 }, { x: PLAZA.x - 60, y: PLAZA.y + 70 }, { x: PLAZA.x + 60, y: PLAZA.y + 70 }, { x: VWELL.x, y: VWELL.y + 24 }]
            : this.clearings.filter(c => !c.boss).map(c => ({ x: c.x, y: c.y, r: c.r })),   // (maps: the open clearings)
        }, link, rid);
      }
      this.time.delayedCall(3000, () => { if (this.link === link) partyRoom(link.room); });   // (👥 friends see where I am — after a full room may have moved me on)
      if (shared) this.combat.net = link;
    } }
    this.events.once('shutdown', () => { this.peers?.destroy(); this.link?.close(); this.peers = undefined; this.link = undefined; });
    { const onPay = (e: { sid: number; r: ReturnType<typeof act<'kill'>> }) => this.combat.onPay(e.sid, e.r); bus.on('net:pay', onPay); this.events.once('shutdown', () => bus.off('net:pay', onPay)); }
    this.heroTag = this.add.text(0, 0, S().name ?? '', { fontFamily: 'sans-serif', fontSize: '7px', color: '#ffe7a0', stroke: '#1a1006', strokeThickness: 3, resolution: 6 }).setOrigin(0.5, 1).setDepth(99991); this.heroTag.setData('noTr', true).setText(S().name ?? '');
    this.riding = undefined; this.rideBlockT = 0; this.homeArr = undefined; this.homeTx = undefined; this.homeTag = undefined; this.pet = undefined; this.fox = undefined; this.snake = undefined; this.fairy = undefined; this.squidPet = undefined; this.foxHuntAt = 0; this.foxSniffT = 0; this.foxSniffed = new Set(); this.foxPoint = null; this.foxArrow = undefined; this.foxArrowTx = undefined; this.guide = undefined; this.guideTx = undefined; this.heroTagGold = 0; this.walkGoal = null; this.walkMark = undefined; this.upgRing = undefined; this.autoRing = undefined; this.navGo = null; this.wingView = undefined; this.wingLift = 0; this.heroPlate = undefined;   // (scene objects are made anew on restart)
    { const st = S() as { supHide?: boolean }; this.supAura = !isPvp(this.stageN) && !st.supHide && supTier(S()) >= SUP_AURA_TIER ? fx2(this, 'fx_sup_aura', this.hero.x, this.hero.y, this.hero.y - 4, 0.7) ?? null : null; }   // (👑 supporter tier 3+: the gold aura at the feet)
    this.heroRing = fx2(this, 'fx_ring_hero', this.hero.x, this.hero.y, this.hero.y - 3, 0.42)?.setOrigin(0.5, 0.5).setAlpha(0.7).setVisible(false);
    if (this.stageN && !this.wild && !this.dungeon && !this.townRaid) this.time.delayedCall(300, () => this.joinRoom());
    { const hm = homeOf(S()); if (hm.sleptAt && this.roomKind !== 'house') { const r = act('wake', {}); if (r.gained > 0) this.time.delayedCall(600, () => bus.emit(EV.TOAST, `🛏 ตื่นแล้ว! พลังพักผ่อน +${r.gained} (มี ${r.rest}) — ล่ามอนได้ EXP เพิ่ม • ⚡ แรงเก็บของ ${energyLeft(S())}/1200`, '#9ad8ff')); } }
    this.castShadow(this.hero, true);
    if (this.village) { populateVillage(this.village, roadY); for (const n of this.village.npcs) this.castShadow(n.sp, true); }
    this.plotViews = []; this.heroKeyNow = this.F.key;
    if (this.wild) { const r = act('wildRooms', { bots: testBots.n }); this.room = r.room; this.online = r.players; this.onlineT = this.time.now + 30000; }
    if (!this.stageN && !this.gv) { ensureNpcVillage(S(), PLOT_OF, HOME_PLOT); if (this.inside < 0) this.renderPlots(); }
    if (this.raidMode && RAID_DATA) {
      this.raid = new RaidBattle(this as never, RAID_DATA); RAID_DATA = null; this.raid.build();
      if (this.raid.data.war && WC.war) { this.raid.applyWar(WC.war, true); bus.emit(EV.TOAST, `⚔ หมู่บ้าน ${this.raid.data.rival.name}: กองทัพเรากำลังบุก! ลงไปช่วยตีอาคารได้เลย`, '#ffd84a'); }
      else bus.emit(EV.TOAST, `⚔ บุกหมู่บ้าน ${this.raid.data.rival.name}! ทำลายอาคาร/ป้อมใน ${this.raid.data.secs / 60} นาที`, '#ffd84a');
    }
    else {
      this.raid = undefined;
      if (this.town) { this.town.render(); this.town.sync(); if (this.defendNext) this.time.delayedCall(800, () => bus.emit('td:defend')); }
      if (this.town && this.warSide === 'home' && WC.war) { const w = WC.war; this.time.delayedCall(400, () => { if (this.town && !this.defense) { this.defense = new DefenseBattle(this as never, this.town, w); this.defense.start(); } }); }
    }
    const uiN0 = (this.scene.get('TdUI') as unknown as { madeN?: number }).madeN ?? 0;
    if (!this.scene.isActive('TdUI')) this.scene.launch('TdUI'); else this.scene.get('TdUI').scene.restart();
    // (players 26 Nov: stuck on "please wait" for good) when every file of this map was already loaded, Phaser runs this
    //  create inside its own scene queue and drops the HUD start / restart queued here — do it again if it never came
    this.time.delayedCall(120, () => {
      if (!this.sys.isActive()) return; const ui = this.scene.get('TdUI') as Phaser.Scene & { madeN?: number }; if (!ui) return;
      if (ui.sys.settings.status < Phaser.Scenes.START) this.scene.launch('TdUI');
      else if ((ui.madeN ?? 0) === uiN0 && ui.sys.settings.status === Phaser.Scenes.RUNNING) ui.scene.restart();
    });
    this.scene.bringToTop('TdUI');
    if (!this.stageN && !this.gv && this.inside < 0) {
      this.addPortal(NORTH_X, 72, 'select', 'ประตูแผนที่ ▲'); this.addPortal(70, roadY(70), WILD, '◀ ป่าดงดิบ');
      if (S().level >= GUILD_UNLOCK_LV || guildOf(S())) this.addPortal(MW - 40, roadY(MW - 40), 'guild', guildOf(S()) ? 'หมู่บ้านกิลด์ ▶' : '🏛 กิลด์ ▶');
      if (wbShown()) this.wbPortal();
    }
    if (this.raid) this.addPortal(GV.SOUTH_GATE.x, GV.VH - 40, 'leave', '🏳 ถอนทัพ ▼');
    else if (this.town) { this.addPortal(GV.NORTH_GATE.x, 64, 'select', 'ประตูแผนที่ ▲'); this.addPortal(GV.WEST_EXIT.x + 6, GV.WEST_EXIT.y, WILD, '◀ ป่าดงดิบ'); this.addPortal(GV.SOUTH_GATE.x, GV.VH - 40, 'starter', 'หมู่บ้านเริ่มต้น ▼'); }
    if (this.inside >= 0) this.addPortal(DOOR.x, DOOR.y, 'out', 'ออกไปข้างนอก ▼');

    const cam = this.cameras.main;
    cam.postFX?.clear(); this.dayFx = null;
    // (🪽 8 Dec: a bloom here dimmed the whole screen ~20% — players: "brighter" — removed; the glows are per object)
    cam.setBounds(0, 0, MW, MH).setBackgroundColor(this.inside >= 0 ? '#0b0d0c' : '#1b2420').startFollow(this.hero, true, 0.18, 0.18).setRoundPixels(true);
    // the screen's own zoom × the player's (director: some find the hero too small): pinch, mouse wheel or the settings
    // slider; kept in quarter steps so the pixel art stays crisp, never so far out that the map's edge shows
    const zoom = () => {
      const base = Math.max(1.5, Math.round(this.scale.height / 480 * 2) / 2), fit = this.inside >= 0 ? 0 : Math.max(this.scale.width / MW, this.scale.height / MH);
      cam.setZoom(Math.max(fit, Math.round(base * this.zoomMul * 4) / 4));
      if (this.inside >= 0) {   // a room smaller than the screen sits in the middle
        const vw = this.scale.width / cam.zoom, vh = this.scale.height / cam.zoom;
        cam.setBounds(Math.min(0, (MW - vw) / 2), Math.min(0, (MH - vh) / 2), Math.max(MW, vw), Math.max(MH, vh));
      }
    };
    this.zoomMul = uiOpt(S()).zoom;
    zoom(); this.scale.on('resize', zoom);
    const setZoom = (m: number, save = false) => { const [lo, hi] = RANGES.zoom; this.zoomMul = Math.max(lo, Math.min(hi, m)); zoom(); if (save) { setUiOpt(S(), { zoom: Math.round(this.zoomMul * 100) / 100 }); saveGame(S()); } };
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => { if (this.selectUi || this.ui?.panels.isOpen) return; setZoom(this.zoomMul * (dy > 0 ? 0.9 : 1.1), true); });
    const onZoom = (m: number, save: boolean) => setZoom(m, save); bus.on('td:zoom', onZoom); this.events.once('shutdown', () => bus.off('td:zoom', onZoom));
    // two fingers put down together = a pinch (not moving + attacking): spread to zoom in, close to zoom out
    { const downs = new Map<number, number>(); let pinch: { a: number; b: number; d0: number; m0: number } | null = null;
      const dist = () => { if (!pinch) return 0; const A = this.input.manager.pointers.find(q => q.id === pinch!.a), B = this.input.manager.pointers.find(q => q.id === pinch!.b); return A && B ? Math.hypot(A.x - B.x, A.y - B.y) : 0; };
      this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
        const now = this.time.now; for (const [id, t] of downs) if (now - t > 1500) downs.delete(id);
        const other = [...downs].find(([id, t]) => id !== p.id && now - t < 250);
        downs.set(p.id, now);
        if (other) { pinch = { a: other[0], b: p.id, d0: 0, m0: this.zoomMul }; pinch.d0 = Math.max(10, dist()); this.resetJoy(); }
      });
      this.input.on('pointermove', () => { if (!pinch) return; const d = dist(); if (d > 0) { setZoom(pinch.m0 * d / pinch.d0); this.resetJoy(); } });
      const end = (p: Phaser.Input.Pointer) => { downs.delete(p.id); if (pinch && (p.id === pinch.a || p.id === pinch.b)) { pinch = null; setZoom(this.zoomMul, true); } };
      this.input.on('pointerup', end); this.input.on('pointerupoutside', end); }

    this.addOverlay();
    ambience(this, this.inside >= 0 ? 'room' : this.stageN && !this.wild ? this.st.land.ground as 'forest' : this.wild ? 'forest' : this.winter ? 'snow' : 'village');   // (❄ the winter village: snow falling)
    // UI lives on its own unzoomed camera
    const ui = [this.vignette, this.label, this.joyG = this.add.graphics(), this.arrowG = this.add.graphics().setDepth(100003),
      ...(this.arrowTs = [0, 1, 2].map(() => this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontSize: Math.round(this.scale.height / 46) + 'px', color: '#fff4c8', stroke: '#0b0f0c', strokeThickness: 3 }).setOrigin(0.5).setDepth(100003)))];
    const uiCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
    uiCam.ignore(this.children.list.filter(o => !ui.includes(o as never)));
    this.uiCam = uiCam;
    this.events.once('shutdown', () => this.events.off('addedtoscene'));
    this.events.on('addedtoscene', (o: Phaser.GameObjects.GameObject) => { if (!this.makingUi) uiCam.ignore(o); });
    cam.ignore(ui);
    this.scale.on('resize', () => uiCam.setSize(this.scale.width, this.scale.height));
    if (this.input.keyboard) { this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>; this.input.keyboard.on('keydown-SPACE', () => this.attack()); ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].forEach((k, i) => this.input.keyboard!.on('keydown-' + k, () => this.castSkill(i))); this.input.keyboard.on('keydown-Q', () => this.toggleAuto());
      // ⌨ PC keys (player Hizeds 29 Nov, director 2 Dec): F1 / F2 = HP / MP potion; Free PK: hold E = hit players, R = AUTO hit players
      this.input.keyboard.addCapture('F1,F2');   // (the browser's own F1 help / F2 never opens over the game)
      this.input.keyboard.on('keydown-F1', () => this.usePotion('hp', true)); this.input.keyboard.on('keydown-F2', () => this.usePotion('mp', true));
      this.input.keyboard.on('keydown-E', (ev: KeyboardEvent) => { if (!ev.repeat) this.pkSetHold(true); }); this.input.keyboard.on('keyup-E', () => this.pkSetHold(false));
      this.input.keyboard.on('keydown-R', () => this.pkAutoToggle()); }
    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (this.ui?.blocks(p) || this.selectUi) return;
      if (isFpk(this.stageN) && this.fpkTapLock(p)) return;   // (🩸 tapped a hero: locked on — director 1 Dec)
      // 🖱 a mouse (PC — a player's report): click the ground to walk there, click a monster (or right-click) to attack
      if (!p.wasTouch && (p.event as PointerEvent | undefined)?.pointerType === 'mouse') {
        const w = this.cameras.main.getWorldPoint(p.x, p.y), m = this.combat.mons.find(q => q.alive && Math.hypot(q.x - w.x, q.y - (w.y + 10)) < 34);
        if (p.rightButtonDown()) { this.walkTo(w.x, w.y, true); this.mouseHold = this.time.now; return; }   // (like a MOBA: right-click = move there)
        this.mouseHold = this.time.now;
        if (m) { this.walkStop(); this.dir = (Math.round((Math.PI / 2 - Math.atan2(m.y - this.hero.y, m.x - this.hero.x)) / (Math.PI / 4)) % 8 + 8) % 8; this.attack(); return; }
        this.walkTo(w.x, w.y, true); return;
      }
      if (p.x > this.scale.width * 0.55) { this.attack(); return; } if (this.joy.id < 0) { this.joy.id = p.id; this.joy.x = p.x; this.joy.y = p.y; this.joy.dx = this.joy.dy = 0; } });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (this.mouseHold && p.isDown && !p.wasTouch && this.time.now - this.mouseHold > 120 && !this.ui?.blocks(p)) { this.mouseHold = this.time.now; const w = this.cameras.main.getWorldPoint(p.x, p.y); this.walkTo(w.x, w.y, true); return; }   // (🖱 hold and drag: keep walking toward the mouse)
      if (p.id === this.joy.id) { this.joy.dx = p.x - this.joy.x; this.joy.dy = p.y - this.joy.y; } });
    const up = (p: Phaser.Input.Pointer) => { this.mouseHold = 0; if (p.id === this.joy.id) { this.joy.id = -1; this.joy.dx = this.joy.dy = 0; } };
    this.input.on('pointerup', up); this.input.on('pointerupoutside', up);
  }

  /** where the hero appears: a room's door, the door of the building just left, the guild plaza, the starter plaza */
  spawnPoint() {
    if (this.inside >= 0) return { x: DOOR.x, y: DOOR.y - 26 };
    if (this.raidMode) return { x: GV.SOUTH_GATE.x, y: GV.SOUTH_GATE.y - 40 };
    if (this.gv) { if (this.arriveAt >= 0) { const d = GV.doorOf(this.arriveAt); return { x: d.x, y: d.y + 22 }; } return GV.VILLAGE_SPAWN; }
    return { x: PLAZA.x, y: PLAZA.y + 80 };
  }
  /** a room of the guild village: floor, walls and door drawn in code (src/world/interiors.ts) */
  paintRoom() {
    const set = ROOM_SET[this.roomKind ?? 'hall'], meta = Object.entries(ROOM_META).find(([p]) => baseName(p) === set)?.[1];
    const cv = document.createElement('canvas'); cv.width = MW; cv.height = MH;
    if (meta && this.textures.exists(set)) paintRoom(cv.getContext('2d')!, this.textures.get(set).getSourceImage() as HTMLImageElement, meta.corners, ROOMS[this.roomKind ?? 'hall'].win);
    this.surf = new Array(MW * MH);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const ok = roomFloor(x, y); this.surf[y * MW + x] = ok ? 'cobble' : 'edge'; if (!ok) this.block(x, y); }
    if (this.textures.exists('td_ground')) this.textures.remove('td_ground');
    this.textures.addCanvas('td_ground', cv);
    this.add.image(0, 0, 'td_ground').setOrigin(0).setDepth(0);
  }
  /** the furniture of the room; the pieces you can use become hotspots for the action button */
  placeRoom() {
    const kind = this.roomKind; if (!kind) return;
    const g = this.gv ? guildOf(S()) : null, mr = this.mainRoom;
    // 🏠 the home village uses the same rooms: the guild buttons become this building's own (its window, collect, the shop…)
    let managed = false;
    const mainAct = (f: { label?: string; act?: HotAct }): { label?: string; act?: HotAct } => {
      if (!mr || !f.act) return f;
      const a = f.act;
      if (mr.plot < 0 && !('tab' in a && a.tab === 'shop')) return {};   // (an NPC's house: to look at — no chest / wardrobe of yours in there)
      if ('tab' in a) { if (a.tab === 'shop') return { label: '🛒 ร้านค้า', act: { panel: 'shop' } }; if (mr.plot < 0 || managed) return {}; managed = true; return { label: `🏛 จัดการ${mr.name}`, act: { mplot: mr.plot } }; }
      if ('collect' in a) return mr.plot >= 0 ? { label: '📦 เก็บของที่ผลิตได้', act: { mcollect: mr.plot } } : {};
      if ('plot' in a) return mr.plot >= 0 ? { label: f.label, act: { mplot: mr.plot } } : {};
      if ('sleep' in a) return mr.plot >= 0 ? f : {};   // (the bed only in your own home)
      if ('panel' in a && a.panel === 'trophy') return {};   // (the trophy case is the guild's)
      return f;
    };
    for (const f0 of ROOMS[kind].furn) {
      const m = mainAct(f0), f: typeof f0 = mr && f0.act ? { ...f0, label: m.label, act: m.act } : f0;   // (once per piece: `managed` counts)
      const flat = f.k === 'fu_rug';
      const im = flat ? this.add.image(f.x, f.y, 'o_' + f.k).setOrigin(0.5, 0.5).setDepth(1.5).setScale(f.sc ?? 1) : this.obj(f.k, f.x, f.y, 0.8, 6, false, f.sc ?? 1);
      if (im && !flat) this.contact(f.x, f.y - 1, Math.max(12, im.displayWidth * 0.8), 7, 0.4);   // indoors: a soft contact shadow only (no sun)
      if (!im) continue;
      if (f.act && f.label) this.hot.push({ x: f.x, y: f.y + 10, label: f.label, act: f.act });
    }
    // warm light from the fireplaces / furnace, a brazier in the hall
    for (const f of ROOMS[kind].furn) if (['fu_fireplace', 'fu_furnace', 'fu_cauldron'].includes(f.k)) this.lamps.push(this.add.image(f.x, f.y - 20, 'td_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(1.6));
    if (kind === 'hall') for (const x of [40, MW - 40]) fx2(this, 'fx_brazier', x, 140, 140);
    if (kind === 'barn') for (const [k, x, y] of [['an3', 200, 200], ['an2', 270, 250], ['an5', 150, 270], ['an4', 320, 270]] as [string, number, number][]) if (this.textures.exists(`c_${k}_idle`)) { const a = this.add.sprite(x, y, `c_${k}_idle`).setDepth(y); setIdle(a, k, Math.floor(Math.random() * 8)); this.contact(x, y, 22, 8, 0.4); }
    if (mr && mr.plot >= 0 && !managed) this.hot.push({ x: DOOR.x + 60, y: DOOR.y - 40, label: `🏛 จัดการ${mr.name}`, act: { mplot: mr.plot } });   // (every building's window stays one step away)
    const t = this.add.text(MW / 2, 14, `${mr ? mr.name : ROOMS[kind].name}${g ? ` • ${g.name}` : ''}`, { fontFamily: 'sans-serif', fontSize: '8px', color: '#ffe7a0', stroke: '#0b0f0c', strokeThickness: 3, resolution: 8 }).setOrigin(0.5, 0).setDepth(99995);
    void t;
  }
  /** 🏠 go into a building / house of the home village (inside codes: 100 + plot, 200 + house) */
  enterMain(code: number) {
    this.portalCool = this.time.now + 99999; sfx.door(); this.cameras.main.fadeOut(200);
    this.time.delayedCall(210, () => showWait()); this.time.delayedCall(240, () => this.scene.restart({ stage: 0, guild: false, inside: code }));
  }
  /** where you come out of a home-village building: just below its door */
  mainDoor(code: number) {
    if (code >= 200) { const hs = HOUSES[code - 200]; return hs ? { x: hs[1], y: hs[2] + 34 } : { x: PLAZA.x, y: PLAZA.y + 40 }; }
    const P = PLOTS[code - 100]; return P ? { x: P.x, y: P.y + 36 } : { x: PLAZA.x, y: PLAZA.y + 40 };
  }
  /** use a piece of furniture */
  useHot(a: HotAct) {
    const ui = this.ui; if (!ui) return;
    if ('collect' in a) {
      const r = act('guildCollect', { type: a.collect });
      if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'cap' ? 'คลังหมู่บ้านเต็ม — อัปโกดังเพื่อขยาย' : 'ยังไม่มีของให้เก็บ', '#ff8a8a'); }
      else { this.collectPop(this.hero.x, this.hero.y - 60, r.res, r.amount); saveGame(S()); bus.emit(EV.STATE_CHANGED); }   // (🎉 the clear pop-up)
    }
    else if ('mplot' in a) ui.panels.openPlot(a.mplot);
    else if ('mcollect' in a) {
      const r = act('collect', { plot: a.mcollect });
      if (r && 'amount' in r) { this.collectPop(this.hero.x, this.hero.y - 60, r.res, r.amount); saveGame(S()); bus.emit(EV.STATE_CHANGED); }
      else { sfx.error(); bus.emit(EV.TOAST, 'ยังไม่มีของให้เก็บ', '#ff8a8a'); }
    }
    else if ('tab' in a) ui.panels.openGuild(a.tab);
    else if ('plot' in a) ui.panels.openPlot(PLOT_OF[a.plot]);
    else if ('sleep' in a) {
      const r = act('sleep', {});
      if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, 'ต้องสร้างบ้านก่อน', '#ff8a8a'); return; }
      sfx.heal(); saveGame(S()); bus.emit(EV.STATE_CHANGED);
      bus.emit(EV.TOAST, '🛏 นอนพักแล้ว — HP/MP เต็ม • ออกจากเกมได้เลย ยิ่งนอนนาน พลังพักผ่อนยิ่งสะสม (ล่ามอนได้ EXP เพิ่ม) + ⚡ แรงเก็บของคืนเร็วขึ้น', '#9ad8ff');
    }
    else ui.panels.open(a.panel);
  }
  /** guild village actions offered by the town: enter a building, open a guild tab, a defense slot */
  townAct(what: string, arg?: number) {
    const ui = this.ui; if (!ui) return;
    if (what === 'enter' && arg !== undefined) {   // (director 22 Nov: no insides — what the room's furniture offered, as a menu)
      const kind: RoomKind = arg >= 10 ? 'house' : roomOf(GUILD_BLD_AT[arg] ?? '') ?? 'hall', room = ROOMS[kind];
      openRoomMenu(`${kind === 'house' ? '🏠 บ้านของฉัน' : room.name}`, room.furn.filter(f => f.act && f.label).map(f => ({ label: f.label!, cb: () => this.useHot(f.act!) })));
    }
    else if (what === 'slot' && arg !== undefined) ui.panels.openGuild('defense', arg);
    else if (what.startsWith('tab:')) ui.panels.openGuild(what.slice(4) as never);
  }

  // ---------- ground ----------
  /** Ground = PixelLab Wang tiles only. Terrain is decided per 32px vertex, so every tile edge matches its neighbour;
   *  the per-pixel surface map (collision, prop placement, water fx) is derived from the same vertices. */
  paintGround() {
    if (this.inside >= 0) { this.paintRoom(); return; }
    if (isArena(this.stageN)) { this.paintDuel(); return; }
    // 16px PixelLab tilesets (FT2 plaza stone, FT3 river bank); roads are paved until a good flat dirt set (FT1) arrives
    const T = 16, VW = MW / T + 1, VH = MH / T + 1, NX = MW / T, NY = MH / T;
    type Ter = 'g' | 'd' | 'c' | 'w';
    const V: Ter[] = new Array(VW * VH);
    const vAt = (i: number, j: number): Ter => V[Math.max(0, Math.min(VH - 1, j)) * VW + Math.max(0, Math.min(VW - 1, i))];
    for (let j = 0; j < VH; j++) for (let i = 0; i < VW; i++) {
      const x = i * T, y = j * T;
      let t: Ter = 'g';
      if (this.wild) {   // the Deepwild: trails, open-pit mines (rock floor), ponds; everything else jungle floor
        const off = this.trailOff(x, y);
        if (this.ponds.some(c => Math.hypot(x - c.x, (y - c.y) * 1.3) < c.r)) t = 'w';
        else if (this.pits.some(c => Math.hypot(x - c.x, (y - c.y) * 1.25) < c.r)) t = 'c';
        else if (off < this.roadHalf(x, y)) t = 'd';
        else if (this.plaza(x, y)) t = 'd';
        V[j * VW + i] = t; continue;
      }
      if (this.stageN) {   // wild stage: one winding trail from the west gate to the east gate, clearings along it, a pond
        const off = this.trailOff(x, y), n = this.tower ? towerLandIdx(TOWER_CUR.f) * 10 + 2 : this.dungeon ? (this.stageN - DUNGEON) * 10 + 2 : this.stageN;
        const g0 = this.st.land.ground;
        const clr = this.clearings.find(c => Math.hypot(x - c.x, (y - c.y) * 1.2) < c.r);
        if (this.fieldWater) { if (this.fieldWater(x, y)) t = 'w'; else if (clr?.boss) t = 'c'; else if (g0 !== 'haunt' && (off < this.roadHalf(x, y) || this.plaza(x, y))) t = 'd'; V[j * VW + i] = t; continue; }   // (🌾 the open fields; the haunted trail art has raised root rims that read as walls: no paths there)
        if (off > 70 && this.ponds.some(c => Math.hypot(x - c.x, (y - c.y) * 1.3) < c.r)) t = 'w';
        else if (g0 === 'lava' && off > 80 && Math.abs(Math.sin(x / 130 + n) * Math.cos(y / 110 + n)) > 0.9) t = 'w';     // lava pools between the trails
        else if (g0 === 'dung' && off > 60 && (Math.abs(((x + n * 37) % 260) - 130) < 14 || Math.abs((y % 220) - 110) < 12)) t = 'w'; // sewer channels
        else if (clr && (clr.boss || g0 === 'dung' || g0.startsWith('div') || g0.startsWith('td'))) t = 'c';   // (🌑 divine plazas: clean round marble)
        else if (off < this.roadHalf(x, y) || this.plaza(x, y)) t = 'd';
        V[j * VW + i] = t; continue;
      }
      // organic layout: wobbly water edges with a rocky shore, stone yards under buildings, roads of uneven width,
      // grass islands left inside the larger stone areas
      const wob = fbm(x / 46, y / 46) - 0.5, isl = fbm(x / 24 + 9, y / 24 + 4);
      if (this.gv) { V[j * VW + i] = gvTerrain(x, y, wob, isl); continue; }
      const pd = Math.hypot(x - POND.x, (y - POND.y) * 1.3), isle = Math.hypot((x - ISLE.x) / ISLE.rx, (y - ISLE.y) / ISLE.ry);
      // (❄ 28 Nov: wide paved streets with a straight edge, a little wobble only)
      const street = Math.abs(y - 560) < 31 + wob * 6 || Math.abs(y - 940) < 25 + wob * 6
        || (Math.abs(x - NORTH_X) < 23 + wob * 6 && y < 940) || (Math.abs(x - SOUTH_X) < 25 + wob * 6 && y > 300 && y < GATE_PLAZA.y)
        || (Math.abs(y - 300) < 20 + wob * 5 && ((x > 90 && x < NORTH_X) || (x > SOUTH_X && x < MW - 90)));   // (the lanes: a tidy grid of streets)
      if (streamAt(x, y, wob) || pd < POND.r + wob * 22) t = 'w';
      else if (isle < 1) t = 'c';   // the island plaza
      else if (inPlz(x, y, wob * 10)) t = 'c';   // (👑 the fashion / podium plazas)
      else if (Math.hypot((x - GATE_PLAZA.x) / (GATE_PLAZA.rx + wob * 22), (y - GATE_PLAZA.y) / (GATE_PLAZA.ry + wob * 16)) < 1) t = 'c';   // (🌋 the south plaza)
      else if (street) t = 'c';
      else if (yardAt(x, y)) t = isl > 0.74 ? 'g' : 'c';
      V[j * VW + i] = t;
    }
    // roads touching the plaza become paved; roads never touch water (the bridge spans the gap)
    const V2 = V.slice();
    for (let j = 0; j < VH; j++) for (let i = 0; i < VW; i++) {
      if (V[j * VW + i] !== 'd') continue;
      let c = false, w = false;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const n = vAt(i + a, j + b); if (n === 'c') c = true; if (n === 'w') w = true; }
      if (w) V2[j * VW + i] = 'g'; else if (c) V2[j * VW + i] = 'c';
    }
    V.splice(0, V.length, ...V2);

    const cv = document.createElement('canvas'); cv.width = MW; cv.height = MH;
    const ctx = cv.getContext('2d')!;
    const LAYOUT = [['LLLU', 'LLUU', 'LLUL', 'UUUL', 'UULU'], ['LULU', 'UUUU', 'ULUL', 'ULUU', 'LUUU'], ['LULL', 'UULL', 'ULLL', 'ULLU', 'LUUL'], ['UUUU', 'LLLL']];
    const at: Record<string, [number, number]> = {};
    LAYOUT.forEach((row, ty) => row.forEach((k, tx) => { if (!at[k]) at[k] = [tx, ty]; }));
    const src = (k: string) => this.textures.get(k).getSourceImage() as HTMLImageElement;
    const draw = (img: HTMLImageElement, key: string, cx: number, cy: number) => {
      const t = at[key]; if (!t) return;
      if (key === 'UUUU' || key === 'LLLL') {
        const r = Math.floor(hash(cx * 7 + 3, cy * 13 + 1) * 8);
        ctx.save(); ctx.translate(cx * T + T / 2, cy * T + T / 2); ctx.rotate((r & 3) * Math.PI / 2); if (r & 4) ctx.scale(-1, 1);
        ctx.drawImage(img, t[0] * T, t[1] * T, T, T, -T / 2, -T / 2, T, T); ctx.restore();
      } else ctx.drawImage(img, t[0] * T, t[1] * T, T, T, cx * T, cy * T, T, T);
    };
    const tl1 = src('td_ft3'), tl2 = src('td_ft2'), tl3 = src('td_ft3');
    const land = this.stageN && !this.wild ? this.st.land.ground : 'forest';
    // other lands: 32px PixelLab sets — haunt TL5 (forest floor / leaf trail), snow TL6 (snow / ice path), lava TL7 (basalt / lava pools), dungeon TL8 (flagstones / water channel)
    const LAND: Record<string, { k: string; up: Ter[] } | undefined> = { heaven: { k: 'td_tl9', up: ['d', 'c'] }, div1: { k: 'td_tl10', up: ['d', 'c'] }, div2: { k: 'td_tl11', up: ['d', 'c'] }, div3: { k: 'td_tl12', up: ['d', 'c'] }, div4: { k: 'td_tl13', up: ['d', 'c'] }, td1: { k: 'td_tl14', up: ['d', 'c'] }, td2: { k: 'td_tl15', up: ['d', 'c'] }, td3: { k: 'td_tl16', up: ['d', 'c'] }, haunt: { k: 'td_tl5', up: ['d', 'c'] }, snow: { k: 'td_tl6', up: ['g', 'w'] }, lava: { k: 'td_tl7', up: ['w'] }, dung: { k: 'td_tl8', up: ['g', 'd', 'c'] } };
    const LS = LAND[land];
    let landWater = false;
    if (LS) {
      const img = src(LS.k), T2 = 32;
      const drawT = (key: string, cx: number, cy: number) => {
        const t = at[key]; if (!t) return;
        if (key === 'UUUU' || key === 'LLLL') {
          const r = Math.floor(hash(cx * 7 + 3, cy * 13 + 1) * 8);
          ctx.save(); ctx.translate(cx * T2 + T2 / 2, cy * T2 + T2 / 2); ctx.rotate((r & 3) * Math.PI / 2); if (r & 4) ctx.scale(-1, 1);
          ctx.drawImage(img, t[0] * T2, t[1] * T2, T2, T2, -T2 / 2, -T2 / 2, T2, T2); ctx.restore();
        } else ctx.drawImage(img, t[0] * T2, t[1] * T2, T2, T2, cx * T2, cy * T2, T2, T2);
      };
      for (let cy = 0; cy < MH / T2; cy++) for (let cx = 0; cx < MW / T2; cx++) {
        const c = [vAt(cx * 2, cy * 2), vAt(cx * 2 + 2, cy * 2), vAt(cx * 2, cy * 2 + 2), vAt(cx * 2 + 2, cy * 2 + 2)];
        drawT(c.map(t => LS.up.includes(t) ? 'U' : 'L').join(''), cx, cy);
      }
      // (🌾 the haunted / snow lands' own sets have no water: rivers and lakes come from a second PixelLab set over them)
      const WS = { haunt: 'td_tl5w', snow: 'td_tl6w' }[land as string];
      if (WS && this.textures.exists(WS)) {
        const wi = src(WS);
        for (let cy = 0; cy < MH / T2; cy++) for (let cx = 0; cx < MW / T2; cx++) {
          const c = [vAt(cx * 2, cy * 2), vAt(cx * 2 + 2, cy * 2), vAt(cx * 2, cy * 2 + 2), vAt(cx * 2 + 2, cy * 2 + 2)];
          if (!c.includes('w')) continue;
          const t = at[c.map(v => v === 'w' ? 'L' : 'U').join('')]; if (!t) continue;
          ctx.clearRect(cx * T2, cy * T2, T2, T2); ctx.drawImage(wi, t[0] * T2, t[1] * T2, T2, T2, cx * T2, cy * T2, T2, T2);
        }
        landWater = true;
      }
      // collision/surface on the same 32px vertices
      for (let j = 0; j < VH; j++) for (let i = 0; i < VW; i++) if (i % 2 || j % 2) {
        const a = vAt(i - (i % 2), j - (j % 2)), b = vAt(i + (i % 2), j + (j % 2)); V[j * VW + i] = a === b ? a : a;
      }
    }
    for (let cy = 0; cy < NY && !LS; cy++) for (let cx = 0; cx < NX; cx++) {
      const c = [vAt(cx, cy), vAt(cx + 1, cy), vAt(cx, cy + 1), vAt(cx + 1, cy + 1)];
      const key = (f: (t: Ter) => boolean) => c.map(t => f(t) ? 'U' : 'L').join('');
      draw(tl2, 'LLLL', cx, cy);                                            // grass everywhere first
      if (c.includes('w')) draw(tl3, key(t => t === 'w'), cx, cy);
      else if (c.includes('c') || c.includes('d')) draw(tl2, key(t => t === 'c' || t === 'd'), cx, cy);
      else if (c.includes('d')) draw(tl2, key(t => t === 'd'), cx, cy);
    }
    // per-pixel surface from the same vertices (bilinear, threshold 0.5)
    const S: string[] = new Array(MW * MH);
    this.surf = S;
    const BRS: { x0: number; x1: number; y0: number; y1: number; art?: string }[] = this.stageN ? this.fieldBridges.map(B => ({ ...B, art: '-' })) : this.gv ? gvBridges() : VBRIDGES;   // (🌾 the field bridges: PixelLab art put down with the map objects)
    // one 16px cell at a time: a cell whose four corners agree is one surface throughout (most of the map), only the
    // cells on an edge are worked out per pixel — same result as per-pixel everywhere, a fraction of the work (load time)
    const dryWater = !!LS && (land === 'haunt' || land === 'snow') && !landWater;
    const kind = (t: Ter) => t === 'w' ? 2 : t === 'c' || t === 'd' ? 1 : 0;
    const NAME = ['grass', 'cobble', dryWater ? 'grass' : 'water'];
    for (let cy = 0; cy < NY; cy++) for (let cx = 0; cx < NX; cx++) {
      const k0 = kind(vAt(cx, cy)), k1 = kind(vAt(cx + 1, cy)), k2 = kind(vAt(cx, cy + 1)), k3 = kind(vAt(cx + 1, cy + 1));
      const x0 = cx * T, y0 = cy * T;
      const brs = BRS.filter(BR => BR.x1 >= x0 && BR.x0 <= x0 + T - 1 && BR.y1 >= y0 && BR.y0 <= y0 + T - 1);
      if (k0 === k1 && k1 === k2 && k2 === k3 && !brs.length) {
        const v = NAME[k0], wet = v === 'water';
        for (let y = y0; y < y0 + T; y++) { const row = y * MW; for (let x = x0; x < x0 + T; x++) { S[row + x] = v; if (wet) this.block(x, y); } }
        continue;
      }
      const w0 = k0 === 2 ? 1 : 0, w1 = k1 === 2 ? 1 : 0, w2 = k2 === 2 ? 1 : 0, w3 = k3 === 2 ? 1 : 0;
      const p0 = k0 === 1 ? 1 : 0, p1 = k1 === 1 ? 1 : 0, p2 = k2 === 1 ? 1 : 0, p3 = k3 === 1 ? 1 : 0;
      for (let y = y0; y < y0 + T; y++) for (let x = x0; x < x0 + T; x++) {
        const fx = (x - x0 + 0.5) / T, fy = (y - y0 + 0.5) / T;
        const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
        let v = 'grass';
        if (brs.length && brs.some(BR => x >= BR.x0 && x <= BR.x1 && y >= BR.y0 && y <= BR.y1)) v = 'bridge';
        else if (w0 * a + w1 * b + w2 * c + w3 * d > 0.5) v = NAME[2];
        else if (p0 * a + p1 * b + p2 * c + p3 * d > 0.5) v = 'cobble';
        S[y * MW + x] = v;
        if (v === 'water') this.block(x, y);
      }
    }
    // wooden bridge over the river (drawn planks, walkable)
    for (const BR of BRS) {
    const art = 'art' in BR ? String(BR.art ?? '') : '';
    if (art) {   // (👑 a PixelLab bridge picture over the gap)
      if (art !== '-' && this.textures.exists(art)) this.add.image((BR.x0 + BR.x1) / 2, (BR.y0 + BR.y1) / 2, art).setDisplaySize(BR.x1 - BR.x0 + 6, BR.y1 - BR.y0 + 6).setDepth(1.25);
      continue;
    }
    for (let y = BR.y0; y <= BR.y1; y++) for (let x = Math.round(BR.x0); x <= BR.x1; x++) {
      const rail = y < BR.y0 + 3 || y > BR.y1 - 3, gap = (x - Math.round(BR.x0)) % 6 === 0;
      const col = rail ? [62, 44, 30] : gap ? [44, 31, 22] : pick(PAL.plank, hash(Math.floor((x - BR.x0) / 6), 7) * 0.6 + hash(x, y) * 0.4);
      ctx.fillStyle = `rgb(${col[0] * 0.8},${col[1] * 0.8},${col[2] * 0.8})`; ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = 'rgba(8,14,12,0.45)'; ctx.fillRect(Math.round(BR.x0), BR.y1 + 1, Math.round(BR.x1 - BR.x0), 3);
    }
    if (this.winter) snowGround(ctx, MW, MH, S);   // ❄ the winter village: snow on the ground, frost on the stones, cold water
    if (this.textures.exists('td_ground')) this.textures.remove('td_ground');
    this.textures.addCanvas('td_ground', cv);
    this.add.image(0, 0, 'td_ground').setOrigin(0).setDepth(0);
    for (let x = 0; x < MW; x += CELL) { this.block(x, 0); this.block(x, MH - 1); }
    for (let y = 0; y < MH; y += CELL) { this.block(0, y); this.block(MW - 1, y); }
  }
  campfire(x: number, y: number) {
    this.obj('fire_0', x, y, 0.6, 4, false);
    const g = this.add.image(x, y - 6, 'td_glow').setTint(0xff9a3c).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(1.6);
    const core = this.add.image(x, y - 5, 'td_glow').setTint(0xffd27a).setBlendMode(Phaser.BlendModes.ADD).setDepth(99991).setScale(0.55);
    this.fires.push({ g, core, x, y });
    if (!this.textures.exists('td_ember')) { const c = document.createElement('canvas'); c.width = 2; c.height = 2; const k = c.getContext('2d')!; k.fillStyle = '#ffcf6a'; k.fillRect(0, 0, 2, 2); this.textures.addCanvas('td_ember', c); }
    this.add.particles(x, y - 8, 'td_ember', { lifespan: { min: 700, max: 1300 }, speedY: { min: -26, max: -12 }, speedX: { min: -6, max: 6 }, scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 }, tint: [0xffe08a, 0xff9a3c, 0xff6a2a], frequency: 140, blendMode: 'ADD' }).setDepth(99992);
  }
  fires: { g: Phaser.GameObjects.Image; core: Phaser.GameObjects.Image; x: number; y: number }[] = [];
  /** 🏆 the village podium (world/villagePodium.ts) */
  vpod?: VillagePodium;
  /** 🚀 hides map objects far outside the view (world/cull.ts) */
  culler?: Culler;
  /** 👑 the fashion thrones (world/fashionPlaza.ts) */
  fplz?: FashionPlaza;
  /** ❄ the main village in its winter season (systems/season.ts) */
  get winter() { return !this.stageN && !this.gv && !this.wild && !this.town && this.inside < 0 && winterOn(); }
  surfAt(x: number, y: number) { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= MW || y >= MH ? 'edge' : this.surf[y * MW + x]; }

  block(x: number, y: number, soft = false) { const i = Math.floor(y / CELL) * (MW / CELL) + Math.floor(x / CELL); if (i >= 0 && i < this.blocked.length) { this.blocked[i] = 1; if (!soft) this.hard[i] = 1; } }
  /** the hero's own check: on a monster map props don't block (see `hard`) */
  heroBlocked(x: number, y: number) { if (x < 0 || y < 0 || x >= MW || y >= MH) return true; return (this.softProps ? this.hard : this.blocked)[Math.floor(y / CELL) * (MW / CELL) + Math.floor(x / CELL)] === 1; }
  heroCanStand(x: number, y: number) { return !this.heroBlocked(x - 5, y) && !this.heroBlocked(x + 5, y) && !this.heroBlocked(x, y - 2) && !this.heroBlocked(x, y + 1); }
  isBlocked(x: number, y: number) {
    if (x < 0 || y < 0 || x >= MW || y >= MH) return true;
    return this.blocked[Math.floor(y / CELL) * (MW / CELL) + Math.floor(x / CELL)] === 1;
  }

  // ---------- placeholder props (code-drawn in the same palette) ----------
  makePropTextures() {
    const tex = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, px: (x: number, y: number, c: string) => void) => void) => {
      if (this.textures.exists(key)) return;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d')!;
      draw(ctx, (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); });
      // 1px dark outline around opaque pixels
      const id = ctx.getImageData(0, 0, w, h), a = id.data, out = new Uint8ClampedArray(a);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4; if (a[o + 3]) continue;
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => { const X = x + i, Y = y + j; return X >= 0 && Y >= 0 && X < w && Y < h && a[(Y * w + X) * 4 + 3] > 0; });
        if (nb) { out[o] = 20; out[o + 1] = 26; out[o + 2] = 22; out[o + 3] = 255; }
      }
      ctx.putImageData(new ImageData(out, w, h), 0, 0);
      this.textures.addCanvas(key, cv);
    };
    const blob = (px: (x: number, y: number, c: string) => void, cx: number, cy: number, rx: number, ry: number, cols: string[], seed: number) => {
      for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
        const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (vnoise(x / 3 + seed, y / 3) - 0.5) * 0.5;
        if (e > 1) continue;
        const light = (-(x - cx) / rx - (y - cy) / ry) * 0.5 + (vnoise(x / 2 + seed, y / 2 + seed) - 0.5) * 0.8;
        px(x, y, cols[light > 0.45 ? 3 : light > 0.05 ? 2 : light > -0.4 ? 1 : 0]);
      }
    };
    const leaf = ['#2c4636', '#3a5a44', '#4a6c50', '#5e7e5c'];
    tex('td_tree', 44, 54, (_c, px) => {
      for (let y = 34; y < 52; y++) for (let x = 19; x < 25; x++) px(x, y, x < 21 ? '#4a3626' : x > 23 ? '#2e2218' : '#3c2c1e');
      blob(px, 22, 22, 19, 17, leaf, 1); blob(px, 15, 27, 9, 8, leaf, 2); blob(px, 30, 27, 9, 8, leaf, 3);
    });
    tex('td_pine', 28, 52, (_c, px) => {
      for (let y = 40; y < 50; y++) for (let x = 12; x < 16; x++) px(x, y, '#3c2c1e');
      for (let t = 0; t < 4; t++) {
        const top = 2 + t * 9, base = top + 14, half = 5 + t * 2.5;
        for (let y = top; y < base; y++) { const hw = (y - top) / (base - top) * half; for (let x = Math.round(14 - hw); x <= 14 + hw; x++) px(x, y, x < 14 - hw * 0.4 ? '#34523e' : x > 14 + hw * 0.5 ? '#22382c' : '#2c4636'); }
      }
    });
    tex('td_bush', 22, 16, (_c, px) => blob(px, 11, 9, 9, 6, leaf, 5));
    tex('td_rock', 20, 15, (_c, px) => blob(px, 10, 8, 8, 6, ['#4c5254', '#5e6466', '#72787a', '#868c8a'], 7));
    tex('td_fence', 32, 18, (_c, px) => {
      for (const fx of [2, 15, 28]) for (let y = 2; y < 17; y++) for (let x = fx; x < fx + 3; x++) px(x, y, x === fx ? '#5a4430' : '#46341f');
      for (const fy of [5, 11]) for (let x = 2; x < 31; x++) for (let y = fy; y < fy + 2; y++) px(x, y, y === fy ? '#6e5438' : '#4e3a26');
    });
    tex('td_lamp', 14, 40, (_c, px) => {
      for (let y = 8; y < 39; y++) for (let x = 6; x < 8; x++) px(x, y, '#3c2c1e');
      for (let x = 6; x < 12; x++) px(x, 8, '#3c2c1e');
      for (let y = 10; y < 17; y++) for (let x = 8; x < 13; x++) px(x, y, y === 10 || y === 16 ? '#2a2a26' : '#ffd77a');
    });
    tex('td_glow', 64, 64, (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,214,140,0.55)'); g.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    });
  }

  prop(key: string, x: number, y: number, foot: number, ox = 0.5) {
    const im = this.add.image(x, y, key).setOrigin(ox, 1).setDepth(y);
    this.contact(x, y - 1, Math.max(10, im.width * 0.8), Math.max(5, im.width * 0.22), 0.4);
    for (let j = -2; j <= 1; j++) for (let i = -foot; i <= foot; i += 2) this.block(x + i, y + j, true);
    return im;
  }

  // ---------- farming map layout: three winding east-west trails joined by two north-south ones ----------
  clearings: { x: number; y: number; r: number; boss?: boolean }[] = [];
  /** tree crowns on this map (x, y = top left): no monster appears under one (player feedback) */
  canopies: { x: number; y: number; w: number; h: number }[] = [];
  underCanopy(x: number, y: number) { return this.canopies.some(c => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h); }
  ponds: { x: number; y: number; r: number }[] = [];
  trailMain = (x: number) => x;
  trailOff = (_x: number, _y: number) => 1e9;
  /** director: roads wider, their width wandering and their edges ragged like a trodden path (half width, px) */
  roadHalf(x: number, y: number) { if (this.divSegs.length) return 44; return 34 + (fbm(x / 90, y / 90) - 0.5) * 44 + (fbm(x / 17 + 3, y / 17 + 7) - 0.5) * 14; }
  /** an open patch of trodden ground in the middle of a clearing, uneven in shape */
  plaza(x: number, y: number) {
    for (const c of this.clearings) { const k = Math.hypot(x - c.x, (y - c.y) * 1.25) / c.r; if (k < 0.66 + (fbm(x / 34 + 5, y / 34 + 1) - 0.5) * 0.5) return true; }
    return false;
  }
  /** soften the road edges: grass tufts and pebbles strewn along both sides (small, no collision) */
  roadEdges(rnd: () => number, tint = 0xffffff) {
    const keys = ['tuft_0', 'tuft_1', 'tuft_2', 'pebble_0', 'pebble_1', 'pebble_2'].filter(k => OM[k]); if (!keys.length) return;
    const area = (MW * MH) / (1280 * 800);
    for (let n = 0, k = 0; k < 4000 && n < 170 * area; k++) {
      const x = 10 + rnd() * (MW - 20), y = 20 + rnd() * (MH - 30), e = this.trailOff(x, y) - this.roadHalf(x, y);
      if (Math.abs(e) > 9 || this.isBlocked(x, y)) continue;
      const kk = keys[Math.floor(rnd() * keys.length)], m = OM[kk];
      this.add.image(Math.round(x), Math.round(y), 'o_' + kk).setOrigin(0.5, m.foot / m.h).setDepth(y).setScale(0.7 + rnd() * 0.4).setTint(tint); n++;
    }
  }
  /** 🕳 the dungeon cave (world/cave.ts): the floor is the tunnel, everything else black rock (director 27 Nov) */
  cave?: Cave;
  makeCave(n: number) {
    const c = this.cave = this.tower ? makeCaveGeo(MW, MH, n + TOWER_CUR.f * 7) : makeCaveGeo(MW, MH, n),   // (🗼 a tunnel of its own every floor)
      lane = c.pts.filter(p => p.s < c.L * 0.3);
    this.trailMain = x => lane.reduce((b, p) => Math.abs(p.x - x) < Math.abs(b.x - x) ? p : b, lane[0]).y;
    this.trailOff = (x, y) => Math.max(0, c.off(x, y));
    this.clearings = [{ x: c.hall.x, y: c.hall.y, r: c.hall.rx * 0.9, boss: true }];   // (the boss's hall: a stone floor)
    this.ponds = [];
  }
  /** after the land's props: only what stands in the tunnel stays; the rock round it is solid and black; torches, rubble,
   *  crystals and bones line the walls; braziers and pillars in the boss's hall */
  caveFinish(rnd: () => number) {
    const c = this.cave!, inside = (x: number, y: number, m = 0) => c.off(x, y) <= m;
    for (const o of [...this.children.list]) {
      const g = o as Phaser.GameObjects.Image & { x: number; y: number };
      // (only the map's own dressing: props 'o_*', their lights / contact shadows, fires — never pooled things like the water ripples)
      const key = o instanceof Phaser.GameObjects.Image ? o.texture.key : '';
      const prop = o instanceof Phaser.GameObjects.Image && (key.startsWith('o_') || key === 'td_glow' || key.startsWith('pxsh') || key === 'td_tree' || key === 'td_pine' || key === 'td_rock');
      if ((prop || o instanceof Phaser.GameObjects.Particles.ParticleEmitter) && !inside(g.x, g.y, 6)) o.destroy();
    }
    this.tall = this.tall.filter(o => o.active); this.lamps = this.lamps.filter(o => o.active); this.fires = this.fires.filter(f => f.g.active);
    // the rock: solid for everyone (hard — not a prop)
    for (let y = CELL / 2; y < MH; y += CELL) for (let x = CELL / 2; x < MW; x += CELL) if (!inside(x, y, 0)) this.block(x, y);
    // the drawing: black rock with a soft dark rim, a little dimmer inside (a cave), painted into the ground (the minimap shows it too)
    const tex = this.textures.get('td_ground'), cv = tex.getSourceImage() as HTMLCanvasElement, ctx = cv.getContext('2d')!;
    const img = ctx.getImageData(0, 0, MW, MH), d = img.data;
    for (let y = 0; y < MH; y += 2) for (let x = 0; x < MW; x += 2) {
      const o = c.off(x + 1, y + 1), k = o <= -1 ? 0.78 : o <= 10 ? 0.78 - (o + 1) / 11 * 0.78 : 0;   // (k: how much light reaches here)
      const rim = o > -12 && o <= 10 ? 1 - Math.abs(o + 1) / 11 : 0;   // (the wall face: a warm brown band)
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const i = ((y + dy) * MW + x + dx) * 4;
        d[i] = Math.round(d[i] * k + 34 * rim * (k > 0 ? 1 : 0.6)); d[i + 1] = Math.round(d[i + 1] * k + 24 * rim * (k > 0 ? 1 : 0.6)); d[i + 2] = Math.round(d[i + 2] * k + 16 * rim * (k > 0 ? 1 : 0.6));
      }
    }
    ctx.putImageData(img, 0, 0); (tex as Phaser.Textures.CanvasTexture).refresh();
    this.cameras.main.setBackgroundColor('#000000');
    // dressing along the walls (both sides, never in the middle of the way)
    const side = (s: number, sd: number, inset: number) => { const p = c.at(s), h = c.half(s) - inset; return { x: p.x + p.nx * h * sd, y: p.y + p.ny * h * sd }; };
    const has = (k: string) => !!OM[k];
    const WALL = ['pp_dung_rubble', 'pp_dung_bones', 'pp_dung_crystal', 'pp_dung_barrel', 'pp_dung_chains', 'pp_forest_shrooms', 'pp_haunt_glowshroom'].filter(has);
    for (let s = 70; s < c.L - 40; s += 46 + rnd() * 40) {
      const sd = rnd() < 0.5 ? -1 : 1, q = side(s, sd, 6 + rnd() * 6);
      if (rnd() < 0.55) this.obj(rnd() < 0.7 ? `rock_${Math.floor(rnd() * 8)}` : `ore_${Math.floor(rnd() * 7)}`, q.x, q.y, 0.6, 4)?.setTint(0x8a7a6a);
      else if (WALL.length) { const k = WALL[Math.floor(rnd() * WALL.length)]; this.obj(k, q.x, q.y, 0.4, 4)?.setScale(0.8);
        if (k.includes('crystal') || k.includes('glowshroom')) this.lamps.push(this.add.image(q.x, q.y - 10, 'td_glow').setTint(k.includes('crystal') ? 0x8ac8ff : 0x8affc8).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(0.5)); }
    }
    if (has('pp_dung_torch')) for (let s = 120, sd = 1; s < c.L - 60; s += 230, sd = -sd) {   // torches on alternate walls, flickering
      const q = side(s, sd, 4), im = this.obj('pp_dung_torch', q.x, q.y, 0.3, 3); if (!im) continue;
      const l = this.add.image(q.x, q.y - (OM.pp_dung_torch.foot - OM.pp_dung_torch.top) * 0.75, 'td_glow').setTint(0xffa04a).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(1.1);
      this.tweens.add({ targets: l, alpha: { from: 0.65, to: 1 }, scale: { from: 1.0, to: 1.2 }, duration: 260 + rnd() * 200, yoyo: true, repeat: -1 }); this.lamps.push(l);
    }
    const H = c.hall;   // the boss's hall: braziers round it, two pillars at the way in
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, x = H.x + Math.cos(a) * H.rx * 0.82, y = H.y + Math.sin(a) * H.ry * 0.8; if (!inside(x, y, -4)) continue;
      const k = i % 2 && has('pp_dung_pillar') ? 'pp_dung_pillar' : 'pp_dung_brazier'; if (!has(k)) continue; this.obj(k, x, y, 0.4, 5);
      if (k === 'pp_dung_brazier') { const l = this.add.image(x, y - 22, 'td_glow').setTint(0xff7a3a).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(1.2); this.tweens.add({ targets: l, alpha: { from: 0.7, to: 1 }, duration: 300, yoyo: true, repeat: -1 }); this.lamps.push(l); } }
  }
  // ---------- 🌑 the divine lands (maps 510 / 520 / 530 — director 3 Dec: plazas, not cluttered, beautiful) ----------
  /** marble avenues (straight segments) between round marble plazas over a floor of clouds */
  divSegs: [number, number, number, number][] = [];
  makeDivine(n: number) {
    const W = MW, H = MH, cy = H / 2, i = isTeamDng(n) ? n - 561 : divIdx(n);   // (⚔ the team dungeon: plans 1-3)
    type P = { x: number; y: number; r: number; boss?: boolean };
    // three plans: 510 a cross of five plazas · 520 a temple axis of three halls with two side courts · 530 a throne ringed by six plazas
    const P: P[] = i === 0 ? [{ x: W * 0.5, y: cy, r: 300 }, { x: W * 0.27, y: H * 0.24, r: 170 }, { x: W * 0.27, y: H * 0.76, r: 170 }, { x: W * 0.73, y: H * 0.24, r: 170 }, { x: W * 0.73, y: H * 0.76, r: 170 }, { x: W * 0.88, y: cy, r: 200, boss: true }]
      : i === 1 ? [{ x: W * 0.3, y: cy, r: 230 }, { x: W * 0.56, y: cy, r: 270 }, { x: W * 0.84, y: cy, r: 230, boss: true }, { x: W * 0.56, y: H * 0.17, r: 170 }, { x: W * 0.56, y: H * 0.83, r: 170 }, { x: W * 0.3, y: H * 0.2, r: 130 }, { x: W * 0.3, y: H * 0.8, r: 130 }]
      : i === 2 ? [{ x: W * 0.58, y: cy, r: 290, boss: true }, ...Array.from({ length: 6 }, (_, k) => { const a = k / 6 * Math.PI * 2 + Math.PI / 6; return { x: W * 0.58 + Math.cos(a) * 640, y: cy + Math.sin(a) * 560, r: 150 }; })]
      // 🌌 540 the space station: one long spine, two docking rings with an upper and a lower bay each, the overlord's deck at the end
      : [{ x: W * 0.2, y: cy, r: 200 }, { x: W * 0.43, y: cy, r: 250 }, { x: W * 0.43, y: H * 0.19, r: 160 }, { x: W * 0.43, y: H * 0.81, r: 160 }, { x: W * 0.66, y: cy, r: 230 }, { x: W * 0.66, y: H * 0.21, r: 150 }, { x: W * 0.66, y: H * 0.79, r: 150 }, { x: W * 0.87, y: cy, r: 230, boss: true }];
    const segs: [number, number, number, number][] = [[0, cy, P[0].x, cy]];   // the way in from the gate
    if (i === 0) { for (let k = 1; k <= 4; k++) segs.push([P[0].x, P[0].y, P[k].x, P[k].y]); segs.push([P[0].x, cy, P[5].x, cy], [P[1].x, P[1].y, P[2].x, P[2].y], [P[3].x, P[3].y, P[4].x, P[4].y]); }
    else if (i === 1) segs.push([P[0].x, cy, P[2].x, cy], [P[1].x, P[3].y, P[1].x, P[4].y], [P[0].x, P[5].y, P[0].x, P[6].y], [P[5].x, P[5].y, P[3].x, P[3].y], [P[6].x, P[6].y, P[4].x, P[4].y]);
    else if (i === 2) for (let k = 1; k <= 6; k++) { const q = P[k], nx = P[k % 6 + 1]; segs.push([P[0].x, P[0].y, q.x, q.y], [q.x, q.y, nx.x, nx.y]); }
    else segs.push([P[0].x, cy, P[7].x, cy], [P[1].x, P[2].y, P[1].x, P[3].y], [P[4].x, P[5].y, P[4].x, P[6].y], [P[2].x, P[2].y, P[5].x, P[5].y], [P[3].x, P[3].y, P[6].x, P[6].y]);
    this.divSegs = segs.map(([a, b, c, d]) => [Math.max(0, Math.min(W, a)), Math.max(0, Math.min(H, b)), Math.max(0, Math.min(W, c)), Math.max(0, Math.min(H, d))] as [number, number, number, number]);
    const dSeg = (x: number, y: number, [ax, ay, bx, by]: [number, number, number, number]) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };
    this.trailMain = () => cy;
    this.trailOff = (x, y) => this.divSegs.reduce((m, sg) => Math.min(m, dSeg(x, y, sg)), 1e9);
    this.clearings = P.map(p => ({ x: Math.round(p.x), y: Math.round(p.y), r: p.r, boss: p.boss }));
    this.ponds = [];
  }
  /** the dressing: columns along the avenues, statues and braziers round each plaza, a fountain / a tree of light / a harp in
   *  the middle, arches where an avenue enters the boss's plaza, clouds and crystals on the cloud floor — nothing on the paths */
  divDress(rnd: () => number, free: (x: number, y: number, r: number) => boolean) {
    // 🌌 the space station (540) dresses the same plan with its own pieces: lamps for columns, reactors for braziers, dishes for
    //  statues, a wreck / tank / pod in the middle of the bays, asteroid rocks and cargo drifting where the clouds drift
    const SPK: Record<string, string> = { pp_div_pillar: 'pp_sp_lamp', pp_div_brazier: 'pp_sp_reactor', pp_div_statue: 'pp_sp_dish', pp_div_crystal: 'pp_sp_crystal', pp_div_fountain: 'pp_sp_wreck', pp_div_tree: 'pp_sp_tank', pp_div_harp: 'pp_sp_pod', pp_div_arch: 'pp_sp_reactor', pp_div_gate: 'pp_sp_gate', pp_div_cloud1: 'pp_sp_rock', pp_div_cloud2: 'pp_sp_crate' };
    // ⚔ the team dungeon: each stage its own pieces (pp_tc_ coral palace / pp_tf_ forge / pp_tm_ mirror hall) and light
    const tdi = isTeamDng(this.stageN) ? this.stageN - 561 : -1, TDP = ['pp_tc_', 'pp_tf_', 'pp_tm_'][tdi] ?? '';
    const sp = isSpace(this.stageN), K = (k: string) => TDP ? k.replace('pp_div_', TDP) : sp ? SPK[k] ?? k : k, GOLD = tdi >= 0 ? [0x5ae8d0, 0xffa040, 0xb06aff][tdi] : sp ? 0x7ae8ff : 0;
    const has = (k: string) => !!OM[K(k)], C = this.clearings, inPlaza = (x: number, y: number, m = 0) => C.some(c => Math.hypot(x - c.x, (y - c.y) * 1.2) < c.r + m);
    const glow = (x: number, y: number, col: number, sc = 0.9) => { const l = this.add.image(x, y, 'td_glow').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(sc); this.tweens.add({ targets: l, alpha: { from: 0.6, to: 1 }, duration: 900 + rnd() * 500, yoyo: true, repeat: -1 }); this.lamps.push(l); };
    const put = (k: string, x: number, y: number, fw = 0.5, fd = 6, sc = 1) => { if (!has(k) || !free(x, y, 14 * sc)) return null; const kk = K(k), im = this.obj(kk, x, y, fw, fd, true, sc);
      if (im && (k === 'pp_div_brazier' || k === 'pp_div_crystal')) glow(x, y - (OM[kk].foot - OM[kk].top) * 0.7 * sc, GOLD || (k === 'pp_div_brazier' ? 0xffd27a : 0x9ad8ff), k === 'pp_div_brazier' ? 1 : 0.7);
      if (im && k === 'pp_div_pillar') glow(x, y - (OM[kk].foot - OM[kk].top) * 0.95 * sc, GOLD || 0xffe6a0, 0.45);
      return im; };
    // columns on both sides of every avenue (outside the plazas), every 170 px
    for (const [ax, ay, bx, by] of this.divSegs) {
      const L = Math.hypot(bx - ax, by - ay); if (L < 60) continue; const ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux;
      for (let d = 120; d < L - 40; d += 170) for (const sd of [-1, 1]) {
        const off = isSky(this.stageN) ? 104 : 66, x = ax + ux * d + nx * sd * off, y = ay + uy * d + ny * sd * off;
        if (x < 160 || inPlaza(x, y, 40) || this.trailOff(x, y) < 56) continue;
        put('pp_div_pillar', x, y, 0.4, 4, 0.85);
      }
    }
    // each plaza: a ring of statues and braziers on its rim (gaps where avenues come in), its centrepiece
    C.forEach((c, k) => {
      const N = Math.max(6, Math.round(c.r / 34));
      for (let j = 0; j < N; j++) {
        const a = j / N * Math.PI * 2, x = c.x + Math.cos(a) * (c.r + 26), y = c.y + Math.sin(a) * (c.r + 26) / 1.2;
        if (this.trailOff(x, y) < 70) continue;   // (an avenue comes in here)
        put(j % 2 ? 'pp_div_brazier' : (c.boss || c.r >= 250) && j % 4 === 0 ? 'pp_div_statue' : 'pp_div_crystal', x, y, 0.4, 5);
      }
      const mid = c.boss ? null : k === 0 || c.r >= 250 ? 'pp_div_fountain' : k % 3 === 1 ? 'pp_div_tree' : k % 3 === 2 ? 'pp_div_harp' : 'pp_div_statue';
      if (mid) { const im = put(mid, c.x, c.y + 10, 0.55, 8); if (im && mid !== 'pp_div_statue') glow(c.x, c.y - 20, mid === 'pp_div_tree' ? 0xfff0a0 : 0xbfe8ff, 1.3); }
      if (c.boss) for (const [ax, ay, bx, by] of this.divSegs) {   // a grand arch where each avenue enters the boss's plaza
        for (const [px, py, qx, qy] of [[ax, ay, bx, by], [bx, by, ax, ay]]) { if (Math.hypot(px - c.x, py - c.y) > 8) continue;
          const L = Math.hypot(qx - px, qy - py) || 1, x = px + (qx - px) / L * (c.r + 40), y = py + (qy - py) / L * (c.r + 40) / 1.2;
          if (has('pp_div_arch')) { const ak = K('pp_div_arch'), m = OM[ak]; this.add.image(Math.round(x), Math.round(y), this.okey(ak)).setOrigin(0.5, m.foot / m.h).setDepth(y).setScale(0.9); glow(x, y - 70, GOLD || 0xfff0a0, 1.1); } }
      }
    });
    // the gate of heaven behind the way home
    if (has('pp_div_gate')) { const gy = this.trailMain(24), gk = K('pp_div_gate'), m = OM[gk]; this.add.image(40, Math.round(gy - 40), this.okey(gk)).setOrigin(0.5, m.foot / m.h).setDepth(gy - 40).setScale(0.8).setAlpha(0.95); glow(40, gy - 70, GOLD || 0xfff4c0, 1.4); }
    // the cloud floor: soft cloud banks drifting a little, a few crystals — never on an avenue or a plaza
    const area = (MW * MH) / (1280 * 800), clouds = ['pp_div_cloud1', 'pp_div_cloud2'].filter(has);
    for (let n = 0, k = 0; clouds.length && k < 900 && n < 9 * area; k++) {
      const x = 40 + rnd() * (MW - 80), y = 60 + rnd() * (MH - 80);
      if (this.trailOff(x, y) < 150 || inPlaza(x, y, 90)) continue;
      const key = K(clouds[Math.floor(rnd() * clouds.length)]), m = OM[key], im = this.add.image(Math.round(x), Math.round(y), this.okey(key)).setOrigin(0.5, m.foot / m.h).setDepth(y).setScale(0.8 + rnd() * 0.5).setAlpha(0.85);
      this.tweens.add({ targets: im, x: im.x + (rnd() < 0.5 ? -1 : 1) * (16 + rnd() * 20), duration: 6000 + rnd() * 5000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); n++;
    }
    for (let n = 0, k = 0; k < 600 && n < 6 * area; k++) {
      const x = 40 + rnd() * (MW - 80), y = 60 + rnd() * (MH - 80);
      if (this.trailOff(x, y) < 110 || inPlaza(x, y, 70)) continue;
      if (put(rnd() < 0.6 ? 'pp_div_crystal' : 'pp_div_tree', x, y, 0.4, 4, 0.9)) n++;
    }
  }
  // ---------- ☁ the sky dungeon "บันไดสู่สรวง" (systems/divine.ts): one straight marble lane over the clouds, to the right ----------
  makeSky() {
    const W = MW, H = MH, cy = H / 2;
    this.divSegs = [[0, cy, W, cy]];
    this.trailMain = () => cy; this.trailOff = (x, y) => Math.abs(y - cy);
    this.clearings = [{ x: W * 0.3, y: cy, r: 110 }, { x: W * 0.55, y: cy, r: 110 }, { x: W - 300, y: cy, r: 210, boss: true }];
    this.ponds = [];
  }
  /** the lane's sides are the sky: nobody walks off it */
  skyWalls() { const cy = MH / 2, B = this.clearings.find(c => c.boss)!;
    for (let y = CELL / 2; y < MH; y += CELL) for (let x = CELL / 2; x < MW; x += CELL) if (Math.abs(y - cy) > 120 && Math.hypot(x - B.x, (y - B.y) * 1.2) > B.r + 6) this.block(x, y); }
  skyDone = false;
  startSky() {
    const t = SKY_CUR.t, cy = MH / 2; this.skyDone = false; this.dDone = false; this.dEnd = this.time.now + SKY_SECS * 1000;
    this.skyWalls();
    const ahead = () => { for (let i = 0; i < 40; i++) { const x = Math.min(MW - 520, this.hero.x + 260 + Math.random() * 360), y = cy + (Math.random() - 0.5) * 180; if (this.canStand(x, y)) return { x, y }; } return { x: Math.min(MW - 520, this.hero.x + 300), y: cy }; };
    const B = this.clearings.find(c => c.boss)!;
    this.combat.startSky(t, ahead, () => ({ x: B.x + 40, y: B.y }), w => {
      this.dWave = w; bus.emit(EV.TOAST, w > SKY_WAVES ? `👑 ${this.st.land.boss.name}! (${tr('คลั่งใน 3 นาที')})` : `☁ ${tr('คลื่นที่')} ${w}/${SKY_WAVES} ➜`, w > SKY_WAVES ? '#ff8a6a' : '#c8f0ff');
      if (w > SKY_WAVES) { sfx.bossRoar(); this.cameras.main.shake(500, 0.01); }
    }, () => this.clearSky());
    const dv = divinePower(S()), req = skyReq(t);
    bus.emit(EV.TOAST, `☁ ${tr('บันไดสู่สรวง ขั้น')} ${t} • ⚜ ${dv}/${req} ×${divK(dv, req, OLD_DIV).toFixed(2)} • ${tr('วิ่งไปทางขวา!')}`, dv >= req ? '#ffe680' : '#ff8a6a');
    this.time.addEvent({ delay: 1000, loop: true, callback: () => { if (!this.dDone && !this.dead && this.dEnd && this.time.now > this.dEnd) { this.dEnd = 0; this.dDone = true; bus.emit(EV.TOAST, '⏱ หมดเวลา! ดันเจี้ยนล้มเหลว', '#ff6a5a'); this.time.delayedCall(1500, () => { showWait(); this.scene.restart({ stage: 0 }); }); } } });
  }
  /** 🛜 waiting for the net to send a dungeon / tower / sky result: a toast now and then */
  netWait(tries: number) { if (tries % 5 === 0) bus.emit(EV.TOAST, `📡 ${tr('เน็ตหลุด — เกมจะส่งผลให้เองเมื่อเน็ตกลับมา ห้ามออกจากด่าน')}`, '#c8f0ff'); }
  clearSky(tries = 0) {
    if ((this.dDone && !tries) || this.dead) return; this.dDone = true;
    void claimServer('skyClear', {}).then(r => {
      if (refused(r)) {
        const why = (r as { refused: string }).refused;
        if (['timeout', 'offline'].includes(why) && tries < NET_RETRY_MAX && this.sys.isActive()) { this.netWait(tries); this.time.delayedCall(NET_RETRY_MS, () => { if (this.sys.isActive()) this.clearSky(tries + 1); }); return; }   // (🛜 director 10 Dec: sent again until the net is back)
        // (🐞 Methee 5 Dec: cleared faster than the server's minimum — wait it out and ask again, the run is kept)
        if (why === 'fast' && tries < 8 && this.sys.isActive()) { const w = Math.max(500, Number((r as { wait?: number }).wait) || 3000) + 600; bus.emit(EV.TOAST, `☁ ${tr('ผ่านเร็วมาก! รอเซิร์ฟตรวจผล')} ${Math.ceil(w / 1000)} ${tr('วิ')}`, '#c8f0ff'); this.time.delayedCall(w, () => { if (this.sys.isActive()) this.clearSky(tries + 1); }); return; }
        probeNote('dng', JSON.stringify({ ...(r as object), n: this.stageN })); bus.emit(EV.TOAST, `⚠ ${tr('เซิร์ฟไม่รับผล')} (${why})`, '#ff8a6a'); return;
      }
      const q = r as unknown as { t: number; first: boolean; gold: number; loot: Record<string, number>; mailed: boolean; left: number };
      sfx.chest(); this.levelUpFx(); this.combat.vfx.star(this.hero.x, this.hero.y - 30, 0xffd84a, 2.4);
      const items = Object.entries(q.loot).map(([id, n]) => `${tr(itemDef(id).name)} ×${n}`).join(' • ');
      bus.emit(EV.TOAST, `☁ ${tr('ผ่านขั้น')} ${q.t}${q.first ? ' 🆕' : ''}! 💰${q.gold.toLocaleString()} • ${items}${q.mailed ? ' 📬' : ''} • ${tr('เหลือวันนี้')} ${q.left}`, '#ffe680');
      for (const [id, n] of Object.entries(q.loot)) bus.emit('loot:popup', { id, rar: itemDef(id).rarity, qty: n });
      saveGame(S()); bus.emit(EV.STATE_CHANGED);
      this.time.delayedCall(5000, () => { if (!this.sys.isActive() || !isSky(this.stageN)) return; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => { showWait(); this.scene.restart({ stage: 0 }); }); });
    });
  }
  /** ☁ into the sky dungeon at tier t (the server checks the tier and the day's runs) */
  enterSky(t: number) {
    const s = S(); if (s.outfit === 'gather') s.outfit = 'hunt';
    saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: SKY, floor: t }));
  }
  makeTrails(n: number) {
    const W = MW, H = MH;
    const wave = (x: number, base: number, ph: number) => base + Math.sin(x / 190 + ph) * 90 + Math.sin(x / 67 + ph * 2) * 18;
    const y1 = (x: number) => wave(x, H * 0.24, n), y2 = (x: number) => wave(x, H * 0.5, n + 1.7), y3 = (x: number) => wave(x, H * 0.77, n + 3.1);
    const v1 = (y: number) => W * 0.3 + Math.sin(y / 150 + n) * 50, v2 = (y: number) => W * 0.68 + Math.sin(y / 140 + n * 2) * 50;
    this.trailMain = y2;
    this.trailOff = (x, y) => {
      let d = Math.min(Math.abs(y - y1(x)), Math.abs(y - y2(x)), Math.abs(y - y3(x)));
      if (y > y1(x) - 10 && y < y3(x) + 10) d = Math.min(d, Math.abs(x - v1(y)), Math.abs(x - v2(y)));
      return d;
    };
    let seed = n * 977 + 13; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lines = [y1, y2, y3];
    this.clearings = Array.from({ length: 9 }, (_, k) => { const x = W * (0.14 + 0.095 * k) + (r() - 0.5) * 60; return { x, y: lines[k % 3](x) + (r() - 0.5) * 40, r: 70 + r() * 30 }; });
    if (n % 10 === 0) this.clearings.push({ x: W * 0.88, y: y2(W * 0.88), r: 120, boss: true });
    this.ponds = [{ x: W * (0.2 + r() * 0.6), y: (y1(W * 0.5) + y2(W * 0.5)) / 2, r: 50 + r() * 20 }, { x: W * (0.2 + r() * 0.6), y: (y2(W * 0.5) + y3(W * 0.5)) / 2, r: 45 + r() * 20 }];
  }

  /** 🌾 director 11 Dec: "every map open like a classic MMO — no walls, only water". Open meadow everywhere; a river runs
   *  north to south with a bridge on each road over it, a couple of lakes off the roads; that water is the only thing that
   *  stops anyone (trees and props are walked through). Roads stay as trodden paths for the look and the way-finding. */
  openField = false;
  /** 🏘 the home village outdoors (not the guild village, not inside a house) */
  get villageOpen() { return !this.stageN && !this.gv && !this.wild && this.inside < 0; }
  fieldWater?: (x: number, y: number) => boolean;
  fieldBridges: { x0: number; x1: number; y0: number; y1: number; cx: number; cy: number }[] = [];
  fieldRiver?: { x: (y: number) => number; hw: (y: number) => number };
  fieldLakes: { x: number; y: number; r: number; ph: number }[] = [];
  makeFields(n: number) {
    const W = MW, H = MH;
    let seed = n * 7919 + 101; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const wave = (x: number, base: number, ph: number, a: number) => base + Math.sin(x / 260 + ph) * a + Math.sin(x / 97 + ph * 2) * a * 0.18;
    const north = n % 2 === 1;
    const ym = (x: number) => wave(x, H * 0.5, n + 1.7, 70), y2 = (x: number) => wave(x, north ? H * 0.2 : H * 0.8, n + 3.1, 46);
    const vx = (y: number) => W * (north ? 0.22 : 0.8) + Math.sin(y / 170 + n) * 40;
    const rc = W * (0.46 + r() * 0.1);
    const rx = (y: number) => rc + Math.sin(y / 210 + n * 1.3) * 80 + Math.sin(y / 71 + n) * 14;
    const hw = (y: number) => 31 + Math.sin(y / 120 + n * 2) * 6;
    this.openField = true;
    this.fieldRiver = { x: rx, hw };
    this.trailMain = ym;
    this.trailOff = (x, y) => Math.min(Math.abs(y - ym(x)), Math.abs(y - y2(x)), Math.abs(x - vx(y)));
    // a bridge wherever an east-west road meets the river (the crossing found by a few fixed-point steps)
    this.fieldBridges = [ym, y2].map(f => {
      let x = rc, y = f(rc); for (let k = 0; k < 8; k++) { x = rx(y); y = f(x); }
      const h = hw(y) + 30;
      return { x0: x - h, x1: x + h, y0: y - 17, y1: y + 17, cx: x, cy: y };
    });
    const riverD = (x: number, y: number) => Math.abs(x - rx(y)) - hw(y);
    // monster grounds: a 3×3 spread of open patches, pushed off the river
    this.clearings = [];
    for (let k = 0; k < 9; k++) {
      let x = W * (0.17 + 0.33 * (k % 3)) + (r() - 0.5) * 160, y = H * (0.2 + 0.3 * Math.floor(k / 3)) + (r() - 0.5) * 120;
      const rr = 80 + r() * 30;
      if (riverD(x, y) < rr + 40) x = rx(y) + Math.sign(x - rx(y) || 1) * (hw(y) + rr + 60);
      if (Math.hypot(x - 46, y - ym(46)) < 300) x += 220;
      this.clearings.push({ x: Math.max(rr + 30, Math.min(W - rr - 30, x)), y: Math.max(rr + 40, Math.min(H - rr - 30, y)), r: rr });
    }
    if (n % 10 === 0) this.clearings.push({ x: W * 0.86, y: ym(W * 0.86), r: 120, boss: true });
    // lakes: off the roads, the river, the edges and the monster grounds (so they never close a pocket of land)
    this.fieldLakes = [];
    for (let t = 0; t < 400 && this.fieldLakes.length < 2 + (n % 3 === 0 ? 1 : 0); t++) {
      const lr = 60 + r() * 55, x = 150 + r() * (W - 300), y = 150 + r() * (H - 300);
      if (x < lr + 140 || y < lr + 140 || x > W - lr - 140 || y > H - lr - 140) continue;
      if (this.trailOff(x, y) < lr + 70 || riverD(x, y) < lr + 150 || Math.hypot(x - 46, y - ym(46)) < 360) continue;
      if (this.clearings.some(c => Math.hypot(x - c.x, y - c.y) < c.r + lr + 50) || this.fieldLakes.some(l => Math.hypot(x - l.x, y - l.y) < l.r + lr + 160)) continue;
      this.fieldLakes.push({ x, y, r: lr, ph: r() * 6.28 });
    }
    this.ponds = this.fieldLakes.map(l => ({ x: l.x, y: l.y, r: l.r }));
    const lake = (x: number, y: number) => this.fieldLakes.some(l => { const a = Math.atan2(y - l.y, x - l.x); return Math.hypot(x - l.x, (y - l.y) * 1.25) < l.r * (1 + Math.sin(a * 3 + l.ph) * 0.12 + Math.sin(a * 5 + l.ph * 2) * 0.06); });
    this.fieldWater = (x, y) => riverD(x, y) < 0 || lake(x, y);
  }

  // ---------- 🌋 the world boss's arena (map WBOSS_N — systems/worldBoss.ts) ----------
  arena = { cx: 0, cy: 0, rx: 0, ry: 0 };
  warMusic?: WarMusic;
  /** a round arena in the middle (open ground — the boss runs around it), a short road in from the gate on the left */
  makeArena() {
    const W = MW, H = MH, A = this.arena = { cx: W * WB_ARENA.fx, cy: H * WB_ARENA.fy, rx: WB_ARENA.rx, ry: WB_ARENA.ry };
    const road = (x: number) => A.cy + Math.sin(x / 120) * 14;
    this.trailMain = x => (x < A.cx - A.rx * 0.7 ? road(x) : A.cy);
    this.trailOff = (x, y) => { const e = Math.hypot((x - A.cx) / A.rx, (y - A.cy) / A.ry); return Math.min(e <= 1 ? 0 : (e - 1) * Math.min(A.rx, A.ry), x < A.cx ? Math.abs(y - road(x)) : 999); };
    this.clearings = [{ x: A.cx, y: A.cy, r: 320 }, { x: A.cx - 300, y: A.cy - 140, r: 130 }, { x: A.cx + 300, y: A.cy + 140, r: 130 }, { x: A.cx + 280, y: A.cy - 160, r: 120 }, { x: A.cx - 280, y: A.cy + 160, r: 120 }];
    this.ponds = [];
  }
  /** the arena's dressing: a ring of statues, pillars and fire from every land around it (director: "things from every map"),
   *  battle debris on the outer ground, and a rune circle drawn on the floor */
  wbArena(rnd: () => number, pick: (k: string, n: number) => string, free: (x: number, y: number, r: number) => boolean) {
    const A = this.arena, has = (k: string) => !!OM[k];
    const ring = ['pp_heaven_statue', 'pp_dung_statue', 'pp_lava_obelisk', 'pp_haunt_angel', 'pp_snow_statue', 'pp_forest_shrine', 'pp_heaven_pillar', 'pp_dung_pillar', 'pp_lava_pillar', 'pp_heaven_arch'].filter(has);
    const fire = ['pp_dung_brazier', 'pp_war_brazier', 'pp_dung_torch'].filter(has);
    const N = 22;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2; if (Math.cos(a) < -0.9) continue;   // (the way in on the left stays open)
      const x = A.cx + Math.cos(a) * (A.rx + 34), y = A.cy + Math.sin(a) * (A.ry + 26), k = i % 2 ? fire[i % fire.length] : ring[(i >> 1) % ring.length];
      if (!k || this.isBlocked(x, y)) continue;
      const im = this.obj(k, x, y, 0.4, 10, true, k.includes('brazier') || k.includes('torch') ? 0.9 : 0.85);
      if (im && k.includes('snow')) im.setTint(0xa8c8ff); if (im && k.includes('heaven')) im.setTint(0xc4c4f0);
      if (im && fire.includes(k)) { const l = this.add.image(x, y - (OM[k].foot - OM[k].top) * 0.7, 'td_glow').setTint(0xff7a3a).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(0.9); this.tweens.add({ targets: l, alpha: { from: 0.55, to: 0.95 }, duration: 260 + Math.random() * 200, yoyo: true, repeat: -1 }); }
    }
    // battle debris of every land on the ground outside the arena (bones, weapons, rubble, crystals, banners)
    const debris = ['pp_war_weapons', 'pp_war_banner', 'pp_war_crater', 'pp_lava_bones', 'pp_lava_spike', 'pp_dung_rubble', 'pp_dung_chains', 'pp_haunt_skulls', 'pp_haunt_grave1', 'pp_snow_spike', 'pp_heaven_rubble', 'pp_heaven_crystal', 'pp_forest_rockpile'].filter(has);
    for (let n = 0, k = 0; k < 700 && n < 46; k++) {
      const x = 30 + rnd() * (MW - 60), y = 60 + rnd() * (MH - 80), e = Math.hypot((x - A.cx) / A.rx, (y - A.cy) / A.ry);
      if (e < 1.14 || this.trailOff(x, y) < 40 || !free(x, y, 16)) continue;
      const key = debris[Math.floor(rnd() * debris.length)]; if (!key) break;
      const im = this.obj(key, x, y, 0.5, 4, true, 0.85); if (im && key.includes('snow')) im.setTint(0xa8c8ff); n++;
    }
    for (let k = 0; k < 40; k++) { const a = rnd() * Math.PI * 2, d = 0.25 + rnd() * 0.7, x = A.cx + Math.cos(a) * A.rx * d, y = A.cy + Math.sin(a) * A.ry * d; this.add.image(Math.round(x), Math.round(y), 'o_' + pick('pebble', 6)).setOrigin(0.5, 0.85).setDepth(2).setTint(0x9a8ab8); }
    // the rune circle on the floor (drawn — it glows slowly)
    const g = this.add.graphics().setDepth(1.5).setBlendMode(Phaser.BlendModes.ADD);
    const ell = (r: number, w: number, col: number, al: number) => { g.lineStyle(w, col, al); g.strokeEllipse(A.cx, A.cy, A.rx * 2 * r, A.ry * 2 * r); };
    // a seal in the middle (not across the whole floor): two rings, rune ticks, a six-point star
    const R = 0.34;
    ell(R, 4, 0x9a3aff, 0.4); ell(R * 0.86, 2, 0xff7a3a, 0.4); ell(R * 0.4, 2, 0xc07aff, 0.35);
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, r1 = i % 3 ? R * 0.9 : R * 0.8; g.lineStyle(2, 0xc07aff, 0.38); g.lineBetween(A.cx + Math.cos(a) * A.rx * r1, A.cy + Math.sin(a) * A.ry * r1, A.cx + Math.cos(a) * A.rx * R * 0.97, A.cy + Math.sin(a) * A.ry * R * 0.97); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2, b = a + Math.PI * 2 / 3; g.lineStyle(2, 0xff8a4a, 0.3); g.lineBetween(A.cx + Math.cos(a) * A.rx * R * 0.84, A.cy + Math.sin(a) * A.ry * R * 0.84, A.cx + Math.cos(b) * A.rx * R * 0.84, A.cy + Math.sin(b) * A.ry * R * 0.84); }
    ell(0.97, 3, 0x7a2aff, 0.22);   // (the arena's edge)
    this.tweens.add({ targets: g, alpha: { from: 0.55, to: 1 }, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  /** 🌋 the village's world boss gate (PixelLab art pp_wb_gate): north side of the plaza, between the monument and the well —
   *  seen the moment the game opens (director 15 Dec: "a gate people see in the village as soon as they enter", "in proportion") */
  wbPortal() {
    const x = GV.PLAZA.x + 22, y = GV.PLAZA.y - 46, k = 'pp_wb_gate', m = OM[k], S = 0.78;   // (y = the foot of the steps: the warp point)
    if (m) this.add.image(x, y, this.okey(k)).setOrigin(0.5, m.foot / m.h).setScale(S).setDepth(y - 2);
    this.addPortal(x, y + 4, WBOSS_N, '');
    const p = this.portals[this.portals.length - 1]; p.label.setText('🌋 บอสโลก').setFontSize(10).setColor('#ffd0a0').setStroke('#3a0808', 4).setY(y - Math.round(((m?.foot ?? 116) - (m?.top ?? 2)) * S) - 8).setDepth(y + 30);   // (above the arch, like the monument's name)
    this.tweens.add({ targets: p.label, scale: { from: 1, to: 1.08 }, duration: 700, yoyo: true, repeat: -1 });
    const vort = fx2(this, 'fx_portal', x, y - 40, y - 1, 0.3); vort?.setBlendMode(Phaser.BlendModes.ADD).setTint(0xff5a6a).setAlpha(0.7);   // (the swirl inside the arch)
    if (this.textures.exists('td_glow')) this.add.particles(x, y - 30, 'td_glow', { lifespan: 1400, speedY: { min: -40, max: -18 }, speedX: { min: -8, max: 8 }, scale: { start: 0.22, end: 0 }, alpha: { start: 0.7, end: 0 }, tint: [0xff6a3a, 0xc07aff, 0xffd08a], blendMode: 'ADD', frequency: 140 }).setDepth(y + 1);
    for (let dy = -40; dy <= 0; dy += 4) for (let dx = -32; dx <= 32; dx += 4) this.reserved.add(Math.round((x + dx) / 4) + ',' + Math.round((y + dy) / 4));
  }

  // ---------- daily dungeon ----------
  dWave = 0; dEnd = 0; dDone = false; twWarn = 0;
  /** (cave) where the next wave waits / the hall: the point the hero walks to (AUTO, the guide arrow); null = nothing left */
  caveNext(): { x: number; y: number; s: number } | null {
    const c = this.cave, d = this.combat.dungeon; if (!c || !d || this.dDone) return null;
    const n = this.caveWaves(); if (d.wave > n) return null;
    if (d.wave === n) return { x: c.hall.x, y: c.hall.y, s: c.L };
    const s = Math.min(c.L, caveWaveAt(c, d.wave, n) + 60), p = c.at(s); return { x: p.x, y: p.y, s };
  }
  caveT = 0;
  /** (cave) the hero walked far enough down the tunnel and the last wave is dead: the next one comes out ahead */
  caveStep(time: number) {
    const c = this.cave, d = this.combat.dungeon; if (!c || !d || this.dDone || this.dead || time < this.caveT) return;
    this.caveT = time + 250;
    const n = this.caveWaves(); if (d.left > 0 || d.wave > n) return;
    const h = this.hero, s = c.near(h.x, h.y).s, inHall = Math.hypot((h.x - c.hall.x) / c.hall.rx, (h.y - c.hall.y) / c.hall.ry) < 1.25;
    if (d.wave < n ? s >= caveWaveAt(c, d.wave, n) - 30 : inHall || s >= c.L - 80) { this.cavePrep(d.wave); this.combat.nextWave(); }
  }
  cavePick: () => { x: number; y: number } = () => ({ x: 0, y: 0 });
  /** the packs met down the tunnel before the hall (🗼 the tower floor's own count) */
  caveWaves() { return this.tower ? towerWaves(TOWER_CUR.f).length : DUNGEON_WAVES.length; }
  /** spots for wave k: a stretch of tunnel ahead of where it is met (the boss: the hall's middle, its guards beside it) */
  cavePrep(k: number) {
    const c = this.cave!, n = this.caveWaves();
    if (this.tower && k >= n) k = -1;   // (🗼 the hall: the boss in the far middle, the pack spread over the far side)
    if (k < 0) {   // 🗼 the hall: the boss in the far middle, the rest spread over the far side (never on the hero)
      const H = c.hall, boss = { x: H.x + H.rx * 0.35, y: H.y }; let first = true;
      this.cavePick = () => {
        if (first && towerBossFloor(TOWER_CUR.f)) { first = false; return boss; } first = false;
        for (let i = 0; i < 40; i++) { const a = (Math.random() - 0.5) * Math.PI * 1.3, r = 0.35 + Math.random() * 0.5, x = H.x + Math.cos(a) * H.rx * r, y = H.y + Math.sin(a) * H.ry * r; if (this.canStand(x, y) && Math.hypot(x - this.hero.x, y - this.hero.y) > 140) return { x, y }; }
        return { x: H.x + 60, y: H.y };
      };
      return;
    }
    if (k >= n) { const H = c.hall, list = [{ x: H.x + 30, y: H.y }, { x: H.x - 40, y: H.y + 36 }, { x: H.x - 40, y: H.y - 36 }]; let i = 0; this.cavePick = () => list[Math.min(i++, list.length - 1)]; return; }
    const s0 = caveWaveAt(c, k, n) + 150, s1 = s0 + 170;
    this.cavePick = () => {
      for (let i = 0; i < 30; i++) { const s = s0 + Math.random() * (s1 - s0), p = c.at(s), w = c.half(s) * 0.62 * (Math.random() * 2 - 1), x = p.x + p.nx * w, y = p.y + p.ny * w; if (this.canStand(x, y)) return { x, y }; }
      const p = c.at(s0); return { x: p.x, y: p.y };
    };
  }
  startDungeon(spot: () => { x: number; y: number }) {
    this.dWave = 0; this.dDone = false; this.dEnd = this.time.now + (this.tower ? TOWER_SECS : DUNGEON_SECS) * 1000;
    if (this.tower && this.cave) {   // 🗼 one floor: walk into the hall, its monsters come out, kill them all → the stairs up
      const f = TOWER_CUR.f, W = towerWaves(f).length; this.caveT = 0;
      const boss = towerBossFloor(f); this.twWarn = 0;
      // 🎬 (director 28 Nov: "like a AAA game") the floor's title card, the stage track, a banner as each pack comes, the boss's entrance
      this.combat.startTower(f, () => this.cavePick(), w => {
        this.dWave = w; towerTrack(w - 1, W + 1, boss, f);
        if (w <= W) { towerBanner(`⚔ ${tr('ด่าน')} ${w} / ${W + 1}`, tr('มอนพุ่งออกมาแล้ว!')); this.cameras.main.shake(160, 0.004); sfx.hit?.(); }
        else if (boss) { towerBanner(`👑 ${this.st.land.boss.name}`, tr('บอสปรากฏตัว!'), true); towerFlash('rgba(255,60,40,.55)'); this.cameras.main.shake(700, 0.012); sfx.bossRoar(); }
        else { towerBanner(`⚔ ${tr('ด่านสุดท้าย')}`, tr('ห้องโถง — กวาดให้เกลี้ยง!')); this.cameras.main.shake(260, 0.006); }
      }, () => this.clearTower());
      towerIntro(f, this.st.land.name, W + 1, boss); towerTrack(0, W + 1, boss, f);
      this.events.once('shutdown', () => towerTrackOff());
      void spot; return;
    }
    if (this.cave) {   // 🕳 the cave: waves wait down the tunnel (caveStep starts each one), the boss + 2 guards in the hall at the end
      this.caveT = 0;
      this.combat.startDungeon(this.stageN - DUNGEON, S().level, () => this.cavePick(), w => {
        this.dWave = w; bus.emit(EV.TOAST, w > DUNGEON_WAVES.length ? `👑 ${this.st.land.boss.name} และลูกน้องในห้องโถงสุดถ้ำ!` : `⚔ คลื่นที่ ${w}/${DUNGEON_WAVES.length} โผล่ออกมาข้างหน้า!`, '#ffb080');
      }, () => this.clearDungeon(), () => bus.emit(EV.TOAST, '✔ เคลียร์แล้ว! เดินลึกเข้าไปในถ้ำต่อ ➜', '#9fffb0'));
      void spot; return;
    }
    const c = this.clearings.reduce((b, q) => Math.abs(q.x - MW * 0.55) < Math.abs(b.x - MW * 0.55) ? q : b, this.clearings[0]);
    const near = () => { for (let i = 0; i < 40; i++) { const x = c.x + (Math.random() - 0.5) * c.r * 2.4, y = c.y + (Math.random() - 0.5) * c.r * 1.8; if (!this.isBlocked(x, y) && this.surfAt(x, y) !== 'water') return { x, y }; } return spot(); };
    this.combat.startDungeon(this.stageN - DUNGEON, S().level, near, w => {
      this.dWave = w; bus.emit(EV.TOAST, w > DUNGEON_WAVES.length ? `👑 คลื่นสุดท้าย: ${this.st.land.boss.name}!` : `⚔ คลื่นที่ ${w}/${DUNGEON_WAVES.length + 1}`, '#ffb080');
    }, () => this.clearDungeon());
  }
  /** 🗼 the floor is clear: the server checks it and pays the first clear; then up the stairs to the next floor */
  clearTower(tries = 0) {
    if ((this.dDone && !tries) || this.dead) return; this.dDone = true;
    const done = (r: ReturnType<typeof act<'towerClear'>>) => this.towerCleared(r, tries);
    if (isOnline() || play.linked) claimServer('towerClear', {}).then(done); else done(act('towerClear', {}));   // (🛜 a retry always asks the server)
  }
  towerCleared(r: ReturnType<typeof act<'towerClear'>>, tries = 0) {
    // (players 28 Nov: "after floor 30 it did not move on", "no way out") an answer lost while the connection dropped is asked
    //  again (the server answers the same, paid once); any other refusal says why and opens the way home right by the hero
    if (refused(r)) {
      const why = (r as { refused: string }).refused;
      if (['timeout', 'offline'].includes(why) && tries < NET_RETRY_MAX && this.sys.isActive()) { this.netWait(tries); this.time.delayedCall(NET_RETRY_MS, () => { if (this.sys.isActive() && this.tower) this.clearTower(tries + 1); }); return; }
      probeNote('dng', JSON.stringify({ ...(r as object), n: this.stageN }));   // (BB 29 Nov: "killed them all, the floor did not pass" — the back office hears why)
      this.dDone = true; bus.emit(EV.TOAST, `⚠ เซิร์ฟไม่รับผลชั้นนี้ (${why}) — กด 🏳 ออกจากหอคอย แล้วเข้าใหม่ได้`, '#ff8a6a'); return;
    }
    if ((r as { short?: number }).short) probeNote('dng', JSON.stringify({ taken: 1, short: (r as { short?: number }).short, f: r.f, n: this.stageN }));   // (30 Nov: taken with kills the server never saw — how often, how many)
    sfx.chest(); this.levelUpFx(); this.combat.vfx.star(this.hero.x, this.hero.y - 30, 0xffd84a, 2.4);
    const parts = [r.gold ? `💰${r.gold.toLocaleString()}` : '', r.shards ? `💎ผลึก ${r.shards}` : '', (r as { boxes?: number }).boxes ? `🎁กล่องลับ ${(r as { boxes?: number }).boxes}` : '', ...r.gear.map(g => (g as { dis?: { shards: number } }).dis ? `⚙ ${itemDef(g.id).name} → 💎${(g as { dis: { shards: number } }).dis.shards}` : `🛡 ${itemDef(g.id).name}`), r.title ? `🏷 ฉายา「${SPECIAL_TITLES[r.title] ?? r.title}」` : ''].filter(Boolean).join(' • ');
    void parts;   // (the clear card shows the rewards — no toast on top of it)
    towerClearCard(r.f, r.first, r.gold, r.shards, (r as { boxes?: number }).boxes ?? 0, r.gear, r.title ? SPECIAL_TITLES[r.title] ?? r.title : ''); { const W1 = towerWaves(r.f).length + 1; towerTrack(W1, W1, towerBossFloor(r.f), r.f); }   // 🎬 the clear card
    // (director 28 Nov: "rewards must be clear and must arrive") the set piece pops up like any rare drop; a full bag → the mailbox
    for (const g of r.gear) if (!(g as { dis?: unknown }).dis) bus.emit('loot:popup', { id: g.id, rar: g.rar, set: g.set });   // (👑 dismantled by the VIP setting: no popup)
    if ((r as { mailed?: boolean }).mailed) bus.emit(EV.TOAST, '📬 กระเป๋าเต็ม — รางวัลหอคอยส่งไปที่จดหมายแล้ว (เมนู → จดหมาย)', '#ffd84a');
    saveGame(S()); bus.emit(EV.STATE_CHANGED);
    if (r.next) {   // up the stairs after a breath (the way out stays open: walk into it to go home)
      bus.emit(EV.TOAST, `⬆ วาปขึ้นชั้น ${r.next} ใน 4 วินาที… (จะพอแค่นี้ กด 🏳 ออกจากหอคอย)`, '#c8f0ff');
      this.time.delayedCall(4000, () => { if (!this.sys.isActive() || this.dead || !this.tower) return; towerFlash(); this.levelUpFx(); this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => { showWait(); this.scene.restart({ stage: TOWER, floor: r.next }); }); });
    } else bus.emit(EV.TOAST, '👑 พิชิตยอดหอคอยแล้ว! กด 🏳 ออกจากหอคอย', '#ffd84a');
  }
  /** 🗼 into the tower at floor f (the tower window): the server checks the floor may be entered */
  enterTower(f: number) {
    const s = S(); if (s.outfit === 'gather') s.outfit = 'hunt';
    saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: TOWER, floor: f }));
  }
  clearDungeon(tries = 0) {
    if ((this.dDone && !tries) || this.dead) return;
    if (isOnline() || play.linked) { this.dDone = true; claimServer('dungeonClear', {}).then(r => {
      // (🛜 director 10 Dec: an answer lost to a bad connection is sent again until the net is back — the server pays once)
      if (refused(r) && ['timeout', 'offline'].includes((r as { refused: string }).refused) && tries < NET_RETRY_MAX && this.sys.isActive()) { this.netWait(tries); this.time.delayedCall(NET_RETRY_MS, () => { if (this.sys.isActive()) this.clearDungeon(tries + 1); }); return; }
      this.dDone = false; this.dungeonCleared(r); }); return; }
    this.dungeonCleared(act('dungeonClear', {}));
  }
  dungeonCleared(r: ReturnType<typeof act<'dungeonClear'>>) {
    if (refused(r)) {   // (Hizeds 29 Nov) why, in plain words — and the back office hears it (probes 'dngNo')
      const q = r as { refused: string; got?: number; need?: number; secs?: number };
      const why = q.refused === 'waves' ? `${tr('เซิร์ฟนับมอนได้')} ${q.got ?? 0}/${q.need ?? 0} ${tr('ตัว')}` : q.refused === 'time' ? tr('เกินเวลาดันเจี้ยน') : q.refused === 'fast' ? tr('จบเร็วผิดปกติ') : q.refused === 'map' ? tr('เซิร์ฟไม่เห็นว่าอยู่ในดันเจี้ยน (เน็ตหลุด?)') : q.refused;
      bus.emit(EV.TOAST, `${tr('เซิร์ฟไม่รับผลดันเจี้ยน')}: ${why}`, '#ff8a6a');
      probeNote('dng', JSON.stringify({ ...q, n: this.stageN }));
      return;
    }
    if ((r as { short?: number }).short) probeNote('dng', JSON.stringify({ taken: 1, short: (r as { short?: number }).short, n: this.stageN }));   // (30 Nov: taken with kills the server never saw)
    this.dDone = true; sfx.chest(); this.levelUpFx(); this.combat.vfx.star(this.hero.x, this.hero.y - 30, 0xffd84a, 2.4);
    bus.emit(EV.TOAST, `🎁 ผ่านดันเจี้ยน! 💰${r.gold.toLocaleString()} + ผลึกมานา ${r.shards}`, '#ffd84a');
    for (const g of r.gear) { const dz = (g as { dis?: { shards: number; cores: number } }).dis; if (dz) { bus.emit(EV.TOAST, `⚙ ${idef(g.id).name} → ${idef('mana_shard').name} x${dz.shards}${dz.cores ? ` + ${idef('ancient_core').name} x${dz.cores}` : ''}`, '#b8a8ff'); continue; }   // (👑 dismantled by the VIP setting)
      bus.emit(EV.TOAST, g.set && SETS[g.set] ? `◆ ${SETS[g.set].name}: ${idef(g.id).name}` : `◆ ${idef(g.id).name}`, g.set && SETS[g.set] ? '#' + SETS[g.set].col.toString(16).padStart(6, '0') : '#ffe7a0'); bus.emit('loot:popup', { id: g.id, rar: g.rar, set: g.set }); }
    { const lk = (r as { lucky?: { set: string; rar: number } }).lucky; if (lk && SETS[lk.set]) { sfx.levelUp(); this.cameras.main.flash(500, 255, 230, 140); bus.emit(EV.TOAST, `🍀 โชคดีมาก! ได้ชิ้น ${SETS[lk.set].name} (${lk.rar >= 5 ? 'SL' : lk.rar >= 4 ? 'Legend' : 'Super Rare'}) — รับที่ 📬 จดหมาย`, '#9fffb0'); } }   // (🍀 the lucky set of the 3 days)
    { const pp = this.landing(this.hero.x + 40, this.hero.y) ?? { x: this.hero.x, y: this.hero.y }; this.addPortal(pp.x, pp.y, 0, 'กลับหมู่บ้าน'); } saveGame(S()); bus.emit(EV.STATE_CHANGED);
    this.dungeonAgain();
  }
  /** ⚔ (director 1 Dec — llSJllSJ) runs left today: a second circle "go again" beside the way home; a VIP on AUTO goes by itself.
   *  The runs a day stay the same (the server counts them on the way in: handlers enterMap) */
  dungeonAgain() {
    const n = this.stageN; if (!isDungeon(n)) return;
    const info = act('dungeonInfo', {}) as { used: number; max: number }, left = Math.max(0, (info?.max ?? 0) - (info?.used ?? 0));
    if (left <= 0) { bus.emit(EV.TOAST, tr('วันนี้ลงดันเจี้ยนครบแล้ว — ซื้อตั๋วเพิ่มได้ที่ ร้านค้า → 🎟'), '#c8b898'); return; }
    const pp = this.landing(this.hero.x - 40, this.hero.y) ?? { x: this.hero.x - 40, y: this.hero.y };
    this.addPortal(pp.x, pp.y, n, `⚔ ${tr('ลงอีกรอบ')} (${tr('เหลือ')} ${left})`);
    const s = S();
    if (vipActive(s) && s.auto) {   // 👑 VIP on AUTO: the next run by itself, unless the player moves away / leaves first
      bus.emit(EV.TOAST, `👑 ${tr('VIP ออโต้: ลงรอบต่อไปใน 6 วินาที')} (${tr('เหลือ')} ${left}) — ${tr('ปิด AUTO เพื่อหยุด')}`, '#ffd84a');
      this.time.delayedCall(6000, () => { const s2 = S(); if (this.sys.isActive() && !this.dead && this.stageN === n && this.dDone && s2.auto && vipActive(s2)) this.enterStage(n); });
    } else bus.emit(EV.TOAST, `⚔ ${tr('ลงอีกรอบได้ — เดินเข้าวงเวท "ลงอีกรอบ"')} (${tr('เหลือ')} ${left} ${tr('รอบวันนี้')})`, '#9fd4ff');
  }

  // ---------- the Deepwild: one big shared jungle for gathering (no monsters) ----------
  pits: { x: number; y: number; r: number; i: number }[] = [];
  crowd?: Crowd;
  online = 0; onlineT = 0;
  makeWild() {
    const W = MW, H = MH;
    const main = (x: number) => H * 0.5 + Math.sin(x / 230) * 140 + Math.sin(x / 71) * 16;
    this.trailMain = main;
    this.pits = [{ x: 620, y: 470 }, { x: 1080, y: 1360 }, { x: 1560, y: 400 }, { x: 2020, y: 1280 }, { x: 2280, y: 560 }].map((p, i) => ({ ...p, r: 150 + (i === 4 ? 20 : 0), i }));
    this.ponds = [{ x: 330, y: 1350, r: 90 }, { x: 1300, y: 860, r: 70 }, { x: 1800, y: 820, r: 60 }, { x: 2380, y: 1580, r: 80 }];
    this.clearings = [{ x: 420, y: 1050, r: 140 }, { x: 900, y: 760, r: 120 }, { x: 1420, y: 1200, r: 130 }, { x: 1750, y: 1550, r: 120 }, { x: 2150, y: 900, r: 120 }, { x: 1150, y: 300, r: 120 }];
    // a trail along the middle, plus a branch to every pit and meadow
    const segs: [number, number, number, number][] = [];
    for (const p of [...this.pits, ...this.clearings]) { const y0 = main(p.x); segs.push([p.x, y0, p.x, p.y]); }
    const seg = (x: number, y: number, [x0, y0, x1, y1]: [number, number, number, number]) => {
      const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / l2));
      const wob = Math.sin((y + x) / 60) * 8; return Math.hypot(x - (x0 + dx * t) - wob, y - (y0 + dy * t));
    };
    this.trailOff = (x, y) => Math.min(Math.abs(y - main(x)), ...segs.map(q => seg(x, y, q)));
  }
  wildProps?: () => void;
  /** village dressing: produce crates, pumpkins, flower barrels, haystacks, an apple tree... beside the roads, never on a plot */
  villageProps(rnd: () => number, free: (x: number, y: number, r: number) => boolean, roadOff: (x: number, y: number) => number) {
    const ks = ['produce', 'pumpkins', 'flowerbarrel', 'wheelbarrow', 'haystack', 'coop', 'sacks', 'firepit', 'bench', 'appletree', 'lanternpost', 'noticeboard', 'logstack', 'flowerbed', 'scarecrow', 'barrels', 'dogbowl'].map(k => 'pp_vil_' + k).filter(k => OM[k]);
    if (!ks.length) return;
    const near = (x: number, y: number) => this.reserved.has(Math.round(x / 4) + ',' + Math.round(y / 4));
    for (let n = 0, k = 0; k < 800 && n < 26; k++) {
      const x = 60 + rnd() * (MW - 120), y = 120 + rnd() * (MH - 180), o = roadOff(x, y);
      if (o < 30 || o > 110 || near(x, y) || !free(x, y, 22)) continue;
      const key = ks[Math.floor(rnd() * ks.length)];
      if (key === 'pp_vil_appletree' && (o < 60 || !free(x, y, 40))) continue;
      this.obj(key, x, y, key === 'pp_vil_appletree' ? 0.22 : 0.6, key === 'pp_vil_appletree' ? 14 : 5, true, key === 'pp_vil_appletree' ? 0.85 : 1);
      if (key === 'pp_vil_firepit') this.campfire(x, y - 4);
      n++;
    }
  }
  /** director: one tree kind per map, in one tone, many sizes — and grouped into groves (big trees in the middle, smaller
   *  ones at the edge, some lone trees between) instead of sprinkled evenly. `accept` places one and says if it fit. */
  groves(rnd: () => number, total: number, accept: (x: number, y: number, scale: number) => boolean) {
    let placed = 0;
    for (let g = 0; g < 900 && placed < total; g++) {
      const lone = rnd() < 0.18, cx = 20 + rnd() * (MW - 40), cy = 60 + rnd() * (MH - 70), R = lone ? 1 : 70 + rnd() * 120, n = lone ? 1 : 4 + Math.floor(rnd() * 9);
      for (let i = 0, got = 0; i < n * 3 && got < n && placed < total; i++) {
        const a = rnd() * Math.PI * 2, d = lone ? 0 : Math.sqrt(rnd()) * R, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.75;
        const sc = (lone ? 0.95 + rnd() * 0.2 : 1.18 - 0.42 * (d / R)) + (rnd() - 0.5) * 0.1;
        if (accept(x, y, sc)) { placed++; got++; }
      }
    }
    return placed;
  }
  /** themed props per land (tools/gen_props2.py, pp_<land>_*): big ones away from the paths, middle ones along them
   *  (so they are seen), small ones anywhere; lights get a warm glow */
  placeLandProps(land: string, rnd: () => number, free: (x: number, y: number, r: number) => boolean, pathOff: (x: number, y: number) => number, keepOut: (x: number, y: number) => boolean) {
    const L: Record<string, [string[], string[], string[]]> = {
      forest: [['ruin', 'well', 'shrine'], ['log', 'boulder', 'ruin', 'stumpshroom', 'berry', 'rockpile', 'shrine', 'beehive', 'well', 'cart'], ['shrooms', 'flowers', 'fern', 'lily']],
      haunt: [['angel', 'gallows', 'crypt'], ['grave1', 'grave2', 'grave3', 'crypt', 'skulls', 'lantern', 'fence', 'coffin', 'scarecrow', 'web', 'cauldron'], ['glowshroom', 'candles']],
      lava: [['pillar', 'obelisk', 'skullrock'], ['spike', 'vent', 'boulder', 'bones', 'geyser', 'cart'], ['crystal', 'ashbush']],   // (the beast ribcage reads like a monster: not scattered)
      snow: [['statue', 'frozenfall', 'tent'], ['boulder', 'snowman', 'bush', 'spike', 'log', 'tent', 'sled', 'icebear', 'signpost'], ['crystal']],
      dung: [['pillar', 'torch', 'statue'], ['chains', 'cage', 'rubble', 'bones', 'spike', 'barrel', 'rack', 'altar', 'coffin', 'irons', 'brazier', 'bookpile'], ['crystal']],
      war: [['catapult', 'tower', 'tent', 'ballista'], ['banner', 'barricade', 'weapons', 'cart', 'pike', 'palisade', 'brazier', 'crater', 'banner', 'barricade'], ['arrows', 'helmet', 'shield']],
      wild: [['totem', 'ruinhead', 'bigshroom'], ['vinerock', 'hollowlog', 'bush', 'flower', 'nest', 'pitcher'], ['shroomring', 'waterlily']],
      heaven: [['statue', 'arch', 'tree', 'altar'], ['pillar', 'rubble', 'crystal', 'pillar', 'altar', 'rubble'], ['feathers', 'crystal']],   // (🪽 Fallen Heaven)
    };
    const set = L[land]; if (!set) return;
    const pre = `pp_${land}_`, ok = (k: string) => !!OM[pre + k];
    const [big, mid, small] = set.map(a => a.filter(ok));
    const area = (MW * MH) / (1280 * 800), LIGHT = new Set(['pp_war_brazier', 'pp_haunt_lantern', 'pp_dung_torch', 'pp_lava_vent', 'pp_lava_crystal', 'pp_haunt_cauldron', 'pp_lava_geyser', 'pp_dung_brazier', 'pp_dung_crystal', 'pp_wild_bigshroom', 'pp_heaven_crystal', 'pp_heaven_altar']);
    const put = (k: string, x: number, y: number, fw: number, fd: number) => {
      const im = this.obj(k, x, y, fw, fd, true); if (!im) return;
      if (land === 'snow') im.setTint(0xa8c8ff);   // the colour reference warms whites to pink: cool the snow back down
      if (land === 'heaven') im.setTint(OM.hv_gate ? 0xe8e4ff : 0xc4c4f0);   // (players 8 Dec: "brighter")   // (🪽 same: the marble came out pinkish — cooled to pale violet-white)
      if (LIGHT.has(k)) { const l = this.add.image(x, y - (OM[k].foot - OM[k].top) * 0.7, 'td_glow').setTint(k.includes('haunt') ? 0x8affc8 : k.includes('heaven') ? 0xb89aff : 0xffa04a).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(0.8); this.lamps.push(l); }
    };
    const OF = this.openField ? 0.55 : 1;   // (🌾 the open fields: fewer, the meadow shows)
    for (let n = 0, k = 0; k < 400 && n < (land === 'dung' ? 26 : land === 'heaven' && OM.hv_gate ? 14 : 34) * area * OF; k++) {   // big (🪽 heaven: fewer — its landmarks lead)
      const x = 20 + rnd() * (MW - 40), y = 60 + rnd() * (MH - 70); if (!big.length || pathOff(x, y) < 96 || keepOut(x, y) || !free(x, y, 40)) continue;
      put(pre + big[Math.floor(rnd() * big.length)], x, y, 0.3, 12); n++;
    }
    for (let n = 0, k = 0; k < 900 && n < (land === 'wild' ? 24 : land === 'heaven' && OM.hv_gate ? 26 : 42) * area * OF; k++) {   // along the paths (calmer: fewer, director)
      const x = 20 + rnd() * (MW - 40), y = 40 + rnd() * (MH - 50), o = pathOff(x, y); if (!mid.length || o < 60 || o > 170 || keepOut(x, y) || !free(x, y, 18)) continue;
      put(pre + mid[Math.floor(rnd() * mid.length)], x, y, 0.6, 5); n++;
    }
    for (let n = 0, k = 0; k < 600 && n < (land === 'wild' ? 28 : 48) * area; k++) {   // small, no collision
      const x = 10 + rnd() * (MW - 20), y = 30 + rnd() * (MH - 40); if (!small.length || pathOff(x, y) < 50 || !free(x, y, 6)) continue;
      const kk = pre + small[Math.floor(rnd() * small.length)], m = OM[kk];
      const si = this.add.image(Math.round(x), Math.round(y), 'o_' + kk).setOrigin(0.5, m.foot / m.h).setDepth(y); if (land === 'snow') si.setTint(0xa8c8ff); n++;
    }
  }
  /** 🪽 Fallen Heaven take 2 (director 8 Dec: "make it look like an AAA game"): one big landmark in each sixth of the map
   *  (a fallen colossus, the gate of heaven, a light-fall, grand stairs, a broken throne, a fountain), floating islands that
   *  bob in the air, holy braziers and torn banners along the roads — with their own light, pulsing glows and mist */
  heavenSet(rnd: () => number, free: (x: number, y: number, r: number) => boolean, inClear: (x: number, y: number) => boolean) {
    const has = (k: string) => !!OM[k], ADD = Phaser.BlendModes.ADD;
    const glow = (x: number, y: number, col: number, sc: number, pulse = 0.25) => {
      const l = this.add.image(x, y, 'td_glow').setTint(col).setBlendMode(ADD).setDepth(99990).setScale(sc).setAlpha(0.85); this.lamps.push(l);
      if (!gfx.low) this.tweens.add({ targets: l, alpha: 0.85 - pulse, scale: sc * (1 + pulse * 0.4), duration: 1400 + rnd() * 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      return l;
    };
    const LIGHT: Record<string, [number, number, number]> = {   // key: glow colour, size, height (0..1 of the picture)
      hv_gate: [0xb89aff, 3.2, 0.45], hv_lightfall: [0xffe08a, 3.6, 0.35], hv_fountain: [0x9ad8ff, 2.4, 0.3], hv_throne: [0xffd27a, 2, 0.5],
      hv_colossus: [0xe8d8ff, 1.6, 0.4], hv_stairs: [0xffe8b0, 1.6, 0.5], hv_brazier: [0xc8a0ff, 1.1, 0.85],
    };
    const put = (k: string, x: number, y: number, fw: number, fd: number, sc = 1) => {
      const im = this.obj(k, x, y, fw, fd, true, sc); if (!im) return null;
      const L = LIGHT[k], m = OM[k]; if (L) glow(x, y - (m.foot - m.top) * sc * L[2], L[0], L[1] * sc);
      return im;
    };
    const road = (x: number, y: number) => this.trailOff(x, y);
    // ① the landmarks: one per sixth of the map, away from the roads and the monster clearings
    const big = ['hv_gate', 'hv_colossus', 'hv_lightfall', 'hv_stairs', 'hv_throne', 'hv_fountain'].filter(has).sort(() => rnd() - 0.5);
    const spots: [number, number][] = [];
    const tryPut = (x0: number, y0: number, w: number, h: number, tries: number, rd: number, fr: number) => {
      for (let t = 0; t < tries; t++) {
        const x = x0 + rnd() * w, y = y0 + rnd() * h;
        if (road(x, y) < rd || inClear(x, y) || !free(x, y, fr) || Math.hypot(x - 46, y - this.trailMain(46)) < 260 || spots.some(([a, b]) => Math.hypot(a - x, b - y) < 420)) continue;
        spots.push([x, y]); put(big.pop()!, x, y, 0.55, 14, 1.4); return true;   // (bigger than life: they are the landmarks)
      }
      return false;
    };
    for (let c = 0; c < 6 && big.length; c++) {   // (one per sixth; a cell too full of roads / packs gives its landmark to the open map)
      const cx = (c % 3) * MW / 3, cy = Math.floor(c / 3) * MH / 2;
      tryPut(cx + 110, cy + 170, MW / 3 - 220, MH / 2 - 200, 250, 110, 64);
    }
    for (let k = 0; k < 6 && big.length; k++) tryPut(120, 180, MW - 240, MH - 240, 400, 100, 56);
    // ② floating islands: drawn in the air, bobbing, a soft shadow far below (nothing to bump into)
    if (has('hv_island')) for (let n = 0, t = 0; n < 4 && t < 200; t++) {
      const x = 200 + rnd() * (MW - 400), y = 200 + rnd() * (MH - 300); if (road(x, y) < 120 || !free(x, y, 80) || spots.some(([a, b]) => Math.hypot(a - x, b - y) < 300)) continue;
      const m = OM.hv_island, sc = 0.8 + rnd() * 0.35, lift = 70 + rnd() * 40;
      const sh = this.add.ellipse(x, y, (m.x1 - m.x0) * sc * 0.8, 22 * sc, 0x000010, 0.22).setDepth(2);
      const im = this.add.image(x, y - lift, this.okey('hv_island')).setOrigin(0.5, m.foot / m.h).setDepth(y + lift).setScale(sc);
      if (!gfx.low) { this.tweens.add({ targets: im, y: y - lift - 8, duration: 2600 + rnd() * 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); this.tweens.add({ targets: sh, scaleX: 0.9, alpha: 0.16, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); }
      n++;
    }
    // ③ along the roads: holy braziers and torn banners, a few fallen bells off the road
    const along = (k: string, count: number, lo: number, hi: number, fw: number, fd: number, sc = 1) => { if (!has(k)) return;
      for (let n = 0, t = 0; n < count && t < 900; t++) { const x = 60 + rnd() * (MW - 120), y = 80 + rnd() * (MH - 120), o = road(x, y); if (o < lo || o > hi || inClear(x, y) || !free(x, y, 22)) continue; put(k, x, y, fw, fd, sc); n++; } };
    along('hv_brazier', 18, 52, 84, 0.5, 4); along('hv_banner', 12, 60, 110, 0.3, 3); along('hv_bell', 3, 130, 400, 0.6, 8, 1.3);
    // ⑤ (director 8 Dec: "dark — will players see themselves?") a soft light round your own hero, always on
    { const hl = this.add.image(0, 0, 'td_glow').setTint(0xfff4e0).setBlendMode(ADD).setAlpha(0.35).setScale(3.2).setDepth(4);
      const f = () => { if (this.hero) hl.setPosition(this.hero.x, this.hero.y - 8); }; this.events.on('update', f); this.events.once('shutdown', () => this.events.off('update', f)); }
    // ④ low mist rolling over the ground (above the floor, under everything standing)
    if (!gfx.low && this.textures.exists('td_puff')) this.add.particles(0, 0, 'td_puff', { x: { min: 0, max: MW }, y: { min: 0, max: MH }, lifespan: 9000, speedX: { min: 4, max: 12 }, speedY: { min: -2, max: 2 }, scale: { start: 2.6, end: 4 }, alpha: { values: [0, 0.16, 0] }, tint: [0xc8b8ff, 0xe8e0ff], frequency: 160, quantity: 1 }).setDepth(3);
  }
  placeWild(rnd: () => number, pick: (k: string, n: number) => string, free: (x: number, y: number, r: number) => boolean) {
    const has = (k: string) => !!OM[k];
    const jungle = ['jtree_0', 'jtree_1', 'jtree_2', 'palm_0'].filter(has);
    const area = (MW * MH) / (1280 * 800);
    const open = (x: number, y: number, pad: number) => this.pits.some(c => Math.hypot(x - c.x, (y - c.y) * 1.25) < c.r + pad) || this.clearings.some(c => Math.hypot(x - c.x, y - c.y) < c.r);
    this.wildProps = () => { this.placeLandProps('wild', rnd, free, (x, y) => this.trailOff(x, y), (x, y) => open(x, y, 30)); this.roadEdges(rnd); };
    // mine pits: quarry art at the rim, ore rocks across the floor, glowing rare veins and a gold vein in the middle
    const COL = [0xffffff, 0xf0f4ff, 0x9a7aaa, 0xb8e8ff, 0xa8ffe8];
    for (const p of this.pits) {
      const P = PITS[p.i];
      if (has('pit_' + (p.i % 2))) { const im = this.add.image(p.x, p.y, 'o_pit_' + (p.i % 2)).setDepth(1).setAlpha(0.95); im.setScale((p.r * 2.1) / Math.max(im.width, 1)); }
      if (has('mine_0')) this.obj('mine_0', p.x - p.r * 0.2, p.y - p.r * 0.78, 0.8, 10, true, 0.9);
      this.add.text(p.x, p.y - p.r * 0.78 - 96, `⛏ ${P.name} • Lv${P.req}`, { fontFamily: 'sans-serif', fontSize: '9px', color: '#ffe8a0', stroke: '#1a1208', strokeThickness: 3, resolution: 6 }).setOrigin(0.5).setDepth(99990);
      const vein = { ore: P.ore, gem: P.gem, req: P.req, pit: p.i };
      for (let k = 0; k < 40; k++) {
        const a = rnd() * Math.PI * 2, rr = p.r * (0.32 + rnd() * 0.5), x = p.x + Math.cos(a) * rr, y = p.y + Math.sin(a) * rr / 1.25;
        if (this.isBlocked(x, y) || this.nodes.some(n => Math.hypot(n.x - x, n.y - y) < 34)) continue;
        const o = this.obj(pick('ore', 7), x, y, 0.4, 3, true, 0.62); o?.setTint(COL[p.i]); this.addNode(o, x, y, 'stone', vein);
      }
      const veins = ['vein_0', 'vein_1', 'vein_3'].filter(has);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + 0.4, x = p.x + Math.cos(a) * 34, y = p.y + Math.sin(a) * 26;
        const key = veins.length ? veins[(p.i + k) % veins.length] : pick('ore', 7);
        const o = this.obj(key, x, y, 0.6, 4); if (!veins.length) o?.setTint(0xff9cff);
        const gl = this.add.image(x, y - 10, 'td_glow').setTint(0xd89cff).setBlendMode(Phaser.BlendModes.ADD).setDepth(y - 1).setScale(0.8);
        this.tweens.add({ targets: gl, alpha: { from: 0.35, to: 0.9 }, duration: 1100 + k * 200, yoyo: true, repeat: -1 });
        this.addNode(o, x, y, 'stone', { ...vein, rare: true }); if (o) this.nodes[this.nodes.length - 1].glow = gl;
      }
      { const x = p.x, y = p.y + 4; const o = this.obj(has('vein_2') ? 'vein_2' : pick('ore', 7), x, y, 0.6, 4); if (!has('vein_2')) o?.setTint(0xffd84a); this.addNode(o, x, y, 'stone', { ...vein, gold: true }); }
    }
    // jungle: big trees everywhere off the trails, ferns and flowers underneath
    const key = has('jtree_1') ? 'jtree_1' : jungle[0] ?? pick('oak', 3), hgt = (OM[key]?.foot ?? 120) - (OM[key]?.top ?? 0);
    this.groves(rnd, 48 * area, (x, y, sc) => {
      if (this.trailOff(x, y) < 82 || this.trailOff(x, y - hgt * 0.5 * sc) < 60 || open(x, y, 40) || !free(x, y, 52 * sc)) return false;
      // solid trunk + roots: jungle trees spread wide buttress roots, so their footprint is wider and deeper
      this.addNode(this.obj(key, x, y, 0.28, 40 * sc, true, sc), x, y, 'wood'); return true;
    });
    void pick;
    const ferns = ['fern_0', 'fern_1'].filter(has);
    for (let k = 0; k < 140 * area; k++) {
      const x = 20 + rnd() * (MW - 40), y = 30 + rnd() * (MH - 40);
      if (this.trailOff(x, y) < 50 || !free(x, y, 6)) continue;
      const r = rnd(), key = ferns.length && r < 0.4 ? ferns[Math.floor(rnd() * ferns.length)] : r < 0.6 ? pick('bush', 5) : r < 0.8 ? pick('flower', 5) : pick('tuft', 2);
      this.add.image(Math.round(x), Math.round(y), 'o_' + key).setOrigin(0.5, 0.85).setDepth(y).setScale(key.startsWith('fern') ? 0.55 : 1);
    }
    for (const c of this.ponds) for (let k = 0; k < 10; k++) { const a = rnd() * 6.28, x = c.x + Math.cos(a) * (c.r + 6), y = c.y + Math.sin(a) * (c.r / 1.3 + 4); if (free(x, y, 4)) this.add.image(x, y, 'o_' + pick('reed', 4)).setOrigin(0.5, 0.9).setDepth(y); }
    const gy = this.trailMain(30);
    this.addPortal(46, gy, 0, 'กลับหมู่บ้าน');
    this.hero.setPosition(64, this.trailMain(64));   // (the corner gates + a random arrival come after the jungle's props: placeProps)
    // herds of deer and boar graze the meadows and the jungle edges
    const spot = () => {
      for (let i = 0; i < 80; i++) {
        const c = rnd() < 0.7 ? this.clearings[Math.floor(rnd() * this.clearings.length)] : null;
        const x = c ? c.x + (rnd() - 0.5) * c.r * 1.6 : 60 + rnd() * (MW - 120), y = c ? c.y + (rnd() - 0.5) * c.r * 1.3 : 60 + rnd() * (MH - 120);
        if (this.isBlocked(x, y) || this.surfAt(x, y) === 'water' || Math.hypot(x - 30, y - gy) < 200) continue;
        if (Math.hypot(x - this.hero.x, y - this.hero.y) < 220 && i < 60) continue;
        return { x, y };
      }
      return { x: MW * 0.5, y: this.trailMain(MW * 0.5) };
    };
    this.combat.spawnMap(WILD, spot, null);
    // other players gathering here (simulated until the server exists)
    const work = this.nodes.filter(n => !n.vein || n.vein.req <= 20);
    if (testBots.n) this.crowd = new Crowd(this as never, CH.hg ? 'hg' : 'hero', () => work.filter(n => n.until <= this.time.now).map(n => ({ x: n.x, y: n.y, kind: n.kind })), testBots.n ? Math.min(testBots.n, 99) : 16, () => { const n = work[Math.floor(rnd() * work.length)]; return { x: n.x + 10, y: n.y + 16 }; });
  }

  /** Farming map: dense forest between the trails, clearings where monsters gather, the village gate in the west. */
  /** 🌾 the open fields' water dressing: a PixelLab plank bridge on every crossing, reeds and lily pads along the banks */
  fieldDress(rnd: () => number, pick: (k: string, n: number) => string, free: (x: number, y: number, r: number) => boolean, g: string, tint: number) {
    const m = OM.bridge_0;
    if (m) for (const B of this.fieldBridges) {
      const sc = (B.x1 - B.x0 + 14) / m.w;
      const im = this.add.image(Math.round(B.cx), Math.round(B.cy), this.okey('bridge_0')).setOrigin(0.5, 67 / m.h).setScale(sc, Math.max(1, sc * 0.95)).setDepth(1.25);
      if (g === 'lava') im.setTint(0x9a7a70); else if (g !== 'forest') im.setTint(tint);
      this.contact(B.cx, B.y1 + 4, B.x1 - B.x0, 8, 0.35);
    }
    if (g === 'lava' || g === 'dung') return;   // (no reeds in lava / a sewer)
    const reed = (x: number, y: number) => { if (!free(x, y, 3)) return; const k = pick('reed', 4); if (!OM[k]) return; const im = this.add.image(Math.round(x), Math.round(y), 'o_' + k).setOrigin(0.5, 0.9).setDepth(y); if (g !== 'forest') im.setTint(tint); };
    const R = this.fieldRiver;
    if (R) for (let y = 30; y < MH - 20; y += 26 + rnd() * 40) {
      if (this.fieldBridges.some(B => Math.abs(y - B.cy) < 50)) continue;
      const side = rnd() < 0.5 ? -1 : 1; reed(R.x(y) + side * (R.hw(y) + 6 + rnd() * 8), y);
    }
    for (const l of this.fieldLakes) for (let k = 0; k < 14; k++) { const a = rnd() * 6.28; reed(l.x + Math.cos(a) * (l.r + 8), l.y + Math.sin(a) * (l.r / 1.25 + 6)); }
  }
  placeStage(rnd: () => number, pick: (k: string, n: number) => string, free: (x: number, y: number, r: number) => boolean) {
    const st = this.st;
    const tint: Record<string, number> = { forest: 0xffffff, haunt: 0xb8a8d8, lava: 0x8a5a50, snow: 0xe8f4ff, dung: 0x9aa8b8, heaven: 0xc8c0e8 };

    const g = st.land.ground;
    const area = (MW * MH) / (1280 * 800);
    const inClear = (x: number, y: number) => this.clearings.some(c => Math.hypot(x - c.x, (y - c.y) * 1.2) < c.r + 20);
    const TREE: Record<string, string> = { forest: 'oak_1', haunt: 'dead_0', lava: 'dead_1', snow: 'pine_1' };
    const key = TREE[g], hgt = key ? (OM[key]?.foot ?? 120) - (OM[key]?.top ?? 0) : 0;
    // player feedback (14 Nov): monsters hid under the crowns — every crown is remembered so no monster appears under one
    // (director: keep the forest as it was, only stop the spawning there)
    this.canopies = [];
    const OF = this.openField;
    if (OF) this.fieldDress(rnd, pick, free, g, tint[g] ?? 0xffffff);
    // (🌾 the open fields: a few loose stands of trees on the meadow instead of the walls of forest)
    if (key) this.groves(rnd, (OF ? (g === 'lava' ? 10 : 24) : g === 'lava' ? 45 : 120) * area, (x, y, sc) => {
      if (OF && (this.trailOff(x, y) < 70 || inClear(x, y) || !free(x, y, 30 * sc) || this.fieldBridges.some(B => Math.hypot(x - B.cx, y - B.cy) < 110))) return false;
      // never hide a trail behind the crown, roots stay off it, clearings stay open
      if (this.trailOff(x, y) < 88 || this.trailOff(x, y - hgt * 0.5 * sc) < 62 || this.trailOff(x, y - hgt * sc) < 40 || inClear(x, y) || !free(x, y, 46 * sc)) return false;
      const t = this.obj(key, x, y, 0.22, 16, true, sc);
      if (t && g !== 'forest') t.setTint(tint[g]);
      if (t) this.canopies.push({ x: t.x - t.displayWidth * 0.42, y: t.y - t.displayHeight * t.originY, w: t.displayWidth * 0.84, h: t.displayHeight * t.originY * 0.82 });
      return true;
    });
    void pick;
    if (g === 'dung' || g === 'lava' || g === 'heaven') for (let k = 0; k < (g === 'heaven' ? (OM.hv_gate ? 10 : 36) : OF ? 60 : 260) * area; k++) {   // boulders and ore instead of a forest (🪽 heaven: scattered marble rocks)
      const x = 10 + rnd() * (MW - 20), y = 40 + rnd() * (MH - 50);
      if (this.trailOff(x, y) < 62 || inClear(x, y) || !free(x, y, 12)) continue;
      const o = this.obj(rnd() < 0.7 ? pick('rock', 8) : pick('ore', 7), x, y, 0.6, 4); o?.setTint(g === 'lava' ? 0xd09080 : g === 'heaven' ? 0xd8d0f4 : 0x9aa8b8);
      void o;
    }
    if (g.startsWith('div') || g.startsWith('td')) this.divDress(rnd, free);   // (🌑 its own calm, planned dressing — no scattered rocks or tufts)
    else this.placeLandProps(isPvp(this.stageN) || isFpk(this.stageN) ? 'war' : g, rnd, free, (x, y) => this.trailOff(x, y), inClear);
    if (g === 'heaven' && OM.hv_gate) this.heavenSet(rnd, free, inClear);   // (🪽 director 8 Dec: "AAA" — landmarks, light, mist)
    if (g !== 'dung' && !g.startsWith('div') && !g.startsWith('td') && !(OF && g === 'haunt')) this.roadEdges(rnd, g === 'snow' ? 0xc8dcff : g === 'lava' ? 0x9a7060 : g === 'haunt' || g === 'heaven' ? 0xa898c8 : 0xffffff);
    for (let k = 0; k < (g.startsWith('div') || g.startsWith('td') ? 0 : g === 'heaven' && OM.hv_gate ? 70 : OF ? 120 : 220) * area; k++) {   // (🪽 fewer loose stones: the landmarks carry the look)
      const x = 20 + rnd() * (MW - 40), y = 30 + rnd() * (MH - 40);
      if (!free(x, y, 8)) continue;
      const r = rnd(), im = this.add.image(Math.round(x), Math.round(y), 'o_' + (r < 0.5 ? pick('rock', 8) : r < 0.75 && g !== 'heaven' ? pick('tuft', 2) : pick('pebble', 6))).setOrigin(0.5, 0.85).setDepth(y);
      if (g === 'heaven') im.setTint(0xd8d0f4);   // (🪽 no green tufts in the fallen heaven; stones in its violet)
    }
    if (this.cave) this.caveFinish(rnd);
    const gy = this.trailMain(24);
    this.gateSpots = [];   // (player report 14 Nov: a dungeon has no corner gates — the last map's spots put heroes inside its walls)
    if (isWbMap(this.stageN)) this.wbArena(rnd, pick, free);
    this.addPortal(46, gy, 0, 'กลับหมู่บ้าน'); if (!this.dungeon && !this.townRaid && !isWbMap(this.stageN) && !isSky(this.stageN) && !isTeamDng(this.stageN)) this.cornerGates();
    { const ax = this.dungeon ? 130 : 56; this.arrive(ax, this.trailMain(ax)); }   // (player report 23 Nov: the dungeon started ON its way-out door — one step left and the day's run was gone)
    // monsters appear anywhere walkable, away from the gate and out of the hero's sight
    const spot = () => {
      // director 15 Nov: monsters come in packs (systems/spawnRate.ts CLUSTER) — and the packs spread over the whole map
      // (16 Nov: packs grew into each other and whole parts of a map stayed empty): a new one joins a pack that is still
      // small, else it starts a new pack as far as possible from every monster there is
      const live = this.dungeon || this.stageN === WILD ? [] : this.combat.mons.filter(m => m.alive && !m.boss && !m.animal && !m.bounty);
      const ok = (x: number, y: number) => !this.isBlocked(x, y) && this.surfAt(x, y) !== 'water' && !this.underCanopy(x, y) && this.openGrid().near(x, y) && Math.hypot(x - 24, y - gy) >= 260 && Math.hypot(x - this.hero.x, y - this.hero.y) >= 240;
      const packOf = (a: { hx: number; hy: number }) => live.filter(o => Math.hypot(o.hx - a.hx, o.hy - a.hy) < CLUSTER.r * 1.6).length;
      if (live.length) {
        const small = live.filter(a => packOf(a) < CLUSTER.max - 1);
        if (small.length && Math.random() < CLUSTER.share) for (let i = 0; i < 24; i++) {
          const a = small[Math.floor(Math.random() * small.length)];
          const ang = Math.random() * Math.PI * 2, d = 26 + Math.random() * CLUSTER.r, x = a.hx + Math.cos(ang) * d, y = a.hy + Math.sin(ang) * d * 0.75;
          if (ok(x, y)) return { x, y };
        }
        let best: { x: number; y: number } | null = null, bd = -1;   // a new pack: the emptiest place of a few tries
        for (let i = 0; i < 60 && (!best || i < 14); i++) {
          const x = 40 + rnd() * (MW - 80), y = 40 + rnd() * (MH - 80); if (!ok(x, y)) continue;
          const dn = Math.min(...live.map(o => Math.hypot(o.hx - x, o.hy - y))); if (dn > bd) { bd = dn; best = { x, y }; }
        }
        if (best) return best;
      }
      for (let i = 0; i < 80; i++) {
        const c = rnd() < 0.55 ? this.clearings[Math.floor(rnd() * this.clearings.length)] : null;
        const x = c ? c.x + (rnd() - 0.5) * c.r * 1.6 : 40 + rnd() * (MW - 80), y = c ? c.y + (rnd() - 0.5) * c.r * 1.2 : 40 + rnd() * (MH - 80);
        // (player report 16 Nov, maps 41+: monsters sat in closed pockets between the channels — AUTO stood still) only where the hero can walk to
        if (this.isBlocked(x, y) || this.surfAt(x, y) === 'water' || !this.openGrid().near(x, y) || Math.hypot(x - 24, y - gy) < 260 || (i < 70 && this.underCanopy(x, y))) continue;
        if (Math.hypot(x - this.hero.x, y - this.hero.y) < 240 && i < 60) continue;
        return { x, y };
      }
      return { x: MW * 0.5, y: this.trailMain(MW * 0.5) };
    };
    if (isSky(this.stageN)) { this.portals[this.portals.length - 1].label.setText('ออกจากดันเจี้ยน'); this.startSky(); void spot; return; }
    if (this.dungeon) { this.portals[this.portals.length - 1].label.setText(this.tower ? 'ออกจากหอคอย' : 'ออกจากดันเจี้ยน'); this.startDungeon(spot); return; }
    if (this.townRaid) {   // ⚔ the village raid: the room brings the monsters; the five central buildings stand here
      this.rv = new RaidView(this as never, raidAtLocal() ?? 0); this.combat.stage = raidStage(S().level);
      this.hero.setPosition(768, 590); this.cameras.main.centerOn(768, 590); void spot; return;
    }
    if (isWbMap(this.stageN)) { this.combat.stage = this.st; void spot; return; }   // (🌋 only the room's boss here — no monsters of one's own)
    const boss = this.clearings.find(c => c.boss) ?? null;
    this.combat.spawnMap(this.stageN, spot, boss ? { x: boss.x, y: boss.y } : null);
    if (isPvp(this.stageN) && brRound()?.phase !== 'fight') this.combat.setHold(true);   // (⚔ the lobby: nothing to farm while waiting — director 15 Nov)
  }

  /** 🌀 director: in every corner of a monster map / the Deepwild, a gate home and a gate to the map list (change map
   *  without walking back to the village) — each on the nearest open ground toward the middle */
  cornerGates() {
    this.gateSpots = [];
    // (director: right at the map's corners, the two gates well apart — and never behind water / a wall: a player found
    // corners walled off. The ground one can walk to from the entrance is flood-filled first; each gate goes on the spot
    // of that ground nearest its corner)
    const CW = MW / CELL, CH2 = MH / CELL, seen = new Uint8Array(CW * CH2), q: number[] = [];
    const st = this.portals[0] ? { x: this.portals[0].x + 20, y: this.portals[0].y } : { x: 60, y: MH / 2 };
    const s0 = this.landing(st.x, st.y) ?? st, i0 = Math.floor(s0.y / CELL) * CW + Math.floor(s0.x / CELL);
    if (i0 >= 0 && i0 < seen.length && !this.blocked[i0]) { seen[i0] = 1; q.push(i0); }
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % CW, y = (i - x) / CW;
      for (const n of [x > 0 ? i - 1 : -1, x < CW - 1 ? i + 1 : -1, y > 0 ? i - CW : -1, y < CH2 - 1 ? i + CW : -1]) if (n >= 0 && !seen[n] && !this.blocked[n]) { seen[n] = 1; q.push(n); }
    }
    const ok = (x: number, y: number) => { const i = Math.floor(y / CELL) * CW + Math.floor(x / CELL); return i >= 0 && i < seen.length && !!seen[i] && this.canStand(x, y); };
    const spot = (cx: number, cy: number) => {   // the reachable spot nearest (cx, cy), searched ring by ring
      if (ok(cx, cy)) return { x: cx, y: cy };
      for (let r = 8; r <= 700; r += 8) { let best: { x: number; y: number } | null = null, bd = 1e9;
        for (let a = 0; a < 64; a++) { const x = cx + Math.cos(a / 64 * Math.PI * 2) * r, y = cy + Math.sin(a / 64 * Math.PI * 2) * r; if (x < 20 || y < 30 || x > MW - 20 || y > MH - 20 || !ok(x, y)) continue; const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = { x, y }; } }
        if (best) return best; }
      return null;
    };
    for (const [cx, cy] of [[34, 100], [MW - 34, 100], [34, MH - 30], [MW - 34, MH - 30]]) {   // (the top row a little lower: clear of the top bar)
      const at = spot(cx, cy); if (!at) continue;
      const side = at.x < MW / 2 ? 1 : -1, b = spot(at.x + side * 300, at.y) ?? spot(at.x, at.y + (at.y < MH / 2 ? 300 : -300));   // (300 px apart: a player stepped out of one into the other)
      this.addPortal(at.x, at.y, 0, 'กลับหมู่บ้าน'); if (b && Math.hypot(b.x - at.x, b.y - at.y) > 150) this.addPortal(b.x, b.y, 'select', 'เลือกแผนที่');
      const ar = spot(at.x + side * 150, at.y + (at.y < MH / 2 ? 160 : -160)); if (ar) this.gateSpots.push(ar);   // (arrive between the two, a step in from the edge)
    }
  }
  gateSpots: { x: number; y: number }[] = [];
  mouseHold = 0;
  /** 🎲 director: arrive somewhere different each time (by the gate on the left edge, or by one of the corner gates) */
  arrive(x: number, y: number) {
    const all = [{ x, y }, ...this.gateSpots.filter(q => this.canStand(q.x, q.y))], p = all[Math.floor(Math.random() * all.length)];   // (never a spot one cannot stand on)
    this.hero.setPosition(p.x, p.y);
  }
  addPortal(x: number, y: number, to: number | 'select' | 'starter' | 'guild' | 'out' | 'leave', text: string) {
    // the warp point: a magic circle flat on the ground (PixelLab, fits the top-down view) — step on it and you go;
    // gates home / to the villages are tinted green
    const home = to === 0 || to === 'starter' || to === 'guild' || to === 'out';
    const gate = to === 'out' ? null : fx2(this, 'fx_warp2', x, y, 2, 0.8);
    if (gate) { gate.setBlendMode(Phaser.BlendModes.ADD); if (home) gate.setTint(0xb8ffd0); }
    const g = this.add.image(x, y - 2, 'td_glow').setTint(home ? 0x9affc8 : 0x9ad8ff).setBlendMode(Phaser.BlendModes.ADD).setDepth(1.9).setScale(gate ? 1.1 : 1.2, gate ? 0.45 : 1.2).setAlpha(0.5);
    this.tweens.add({ targets: g, alpha: { from: 0.3, to: 0.6 }, duration: 900, yoyo: true, repeat: -1 });
    if (!gate) { const ring = this.add.ellipse(x, y, 30, 12).setStrokeStyle(2, 0xbfeaff, 0.9).setDepth(2); this.tweens.add({ targets: ring, scaleX: 1.25, scaleY: 1.25, alpha: 0.4, duration: 900, yoyo: true, repeat: -1 }); }
    const label = this.add.text(x, y - 30, text, { fontFamily: 'sans-serif', fontSize: '8px', color: '#e8f8ff', stroke: '#06121a', strokeThickness: 3, resolution: 6 }).setOrigin(0.5).setDepth(99999);
    this.portals.push({ x, y, to, label });
  }

  /** going out costs supplies (food); stages 1-2 are free */
  enterStage(n: number, room?: number) {
    const s = S();
    if (isTeamDng(n)) {   // ⚔ the team dungeon: the server checks the party, the level and today's runs, then hands the party's room
      if (this.tdGoing) return; this.tdGoing = true;
      void claimServer('tdEnter', { n }).then(r0 => {
        this.tdGoing = false; const r = r0 as { refused?: string; room?: string; again?: boolean; left?: number };
        if (r?.refused) { sfx.error(); bus.emit(EV.TOAST, `⚔ ${tdRefuse(r.refused)}`, '#ff8a6a'); return; }
        if (!this.sys.isActive()) return;
        tdNow.room = r.room ?? ''; tdNow.s = null; if (s.outfit === 'gather') s.outfit = 'hunt';
        bus.emit(EV.TOAST, r.again ? `⚔ ${tr('กลับเข้าดันเจี้ยนทีม (ไม่เสียรอบ)')}` : `⚔ ${tr('เข้าดันเจี้ยนทีม • เหลือวันนี้')} ${r.left ?? 0}`, '#9affd8');
        saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: n }));
      });
      return;
    }
    if (isDivine(n)) {   // 🌑 the divine lands: Lv95+ (the server checks too); its divine power decides how hard it hits there
      if (s.level < DIV_REQ_LV) { sfx.error(); bus.emit(EV.TOAST, `🔒 ${tr('แดนเทพ')} Lv${DIV_REQ_LV}+`, '#ff8a6a'); return; }
      if (s.outfit === 'gather') s.outfit = 'hunt';
      const dp = divinePower(s), req = divMapOf(n)!.req;
      bus.emit(EV.TOAST, dp >= req ? `🌑 ${tr('พลังเทพ')} ${dp} • ${tr('ดาเมจ')} ×${divK(dp, req).toFixed(2)}` : `⚠ ${tr('พลังเทพ')} ${dp}/${req} — ${tr('ตีแทบไม่เข้า และโดนแรงขึ้น')}`, dp >= req ? '#ffe680' : '#ff8a6a');
      saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: n })); return;
    }
    if (isHeaven(n)) {   // 🪽 Fallen Heaven: anyone may come, any level (its monsters stay Lv110 — a warning, not a lock)
      if (s.outfit === 'gather') s.outfit = 'hunt';
      if (s.level < 100) bus.emit(EV.TOAST, '⚠ ดินแดนเทวาล่มสลาย: มอน Lv110 — แข็งแกร่งพอค่อยลุยลึก ระวังตัวด้วย!', '#ffb08a');
      saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: n })); return;
    }
    if (isWbMap(n)) {   // 🌋 the world boss: anyone, any level — only while the event is on
      if (!wbLive()) { sfx.error(); bus.emit(EV.TOAST, wbShown() ? '🌋 บอสโลกยังไม่เปิด / จบแล้ว' : '🌋 ตอนนี้ไม่มีอีเวนต์บอสโลก', '#ff8a6a'); return; }
      if (s.outfit === 'gather') s.outfit = 'hunt';
      saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: n })); return;
    }
    if (isFpk(n) && FPK_GATE.closed) { bus.emit(EV.TOAST, `🚫 ${tr('ดินแดนไร้กฎปิดอยู่')}`, '#ff8a6a'); return; }
    if (isFpk(n)) {   // 🩸 Free PK (systems/fpk.ts): anyone, any level, any time, free — the server checks too
      if (s.outfit === 'gather') s.outfit = 'hunt';
      bus.emit(EV.TOAST, `🩸 ${tr('ดินแดนไร้กฎ: โหมดทดสอบดาเมจ PvP • ตีกันได้ทุกคน (ไม่มีปาร์ตี้) • มอนและบอสไม่ให้รางวัล • ออกได้ทางประตูเท่านั้น')}`, '#ff8a6a');
      saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: FPK })); return;
    }
    if (isRelax(n)) {   // 🕊 the Relax room: open all the time, nothing drops
      if (s.outfit === 'gather') s.outfit = 'hunt';
      bus.emit(EV.TOAST, `🕊 ${tr('ห้องรีแลกซ์: ตีกันได้ทุกคน ตายแล้วไม่มีของตก เกิดใหม่ใน 5 วิ')}`, '#bfe8ff');
      saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: RELAX })); return;
    }
    if (isArena(n)) {   // 👑 the Golden Temple event: only while the back office has it open (the server checks too)
      void arenaStatus().then(st => {
        if (!st || st.phase === 'closed') { sfx.error(); bus.emit(EV.TOAST, '👑 อีเวนต์ PvP วิหารทองคำยังไม่เปิด — รอประกาศจากทีมงาน', '#ffb08a'); return; }
        if (!this.sys.isActive()) return;
        if (s.outfit === 'gather') s.outfit = 'hunt';
        bus.emit(EV.TOAST, `👑 ${tr('ศึกวิหารทองคำ: เตรียมตัว 5 นาที แล้วสู้ 5 นาที • ล้มมากสุดได้แชมป์ • ตายแล้วเกิดใหม่ใน 5 วิ')} • ${st.pot ? `${tr('รางวัลตามอันดับ รวม')} ${st.pot.toLocaleString()} ${tr('ทอง')}` : tr('รอบทดสอบ — ไม่มีรางวัล')}`, '#ffd84a');
        saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: ARENA }));
      });
      return;
    }
    if (isRaid(n)) {   // ⚔ the village raid: anyone may come, any level
      if (s.outfit === 'gather') s.outfit = 'hunt';
      saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: RAID })); return;
    }
    if (isPvp(n)) {   // ⚔ the PvP battlefield (systems/pvp.ts): Lv40+, open hours, an entry fee — checked again by the server
      const br = brRound(), paid = (s as { brPaid?: number }).brPaid === br?.id, nx = brNext();
      const why = PVP_GATE.closed ? 'สมรภูมิทีมปิดอยู่' : s.level < PVP_REQ ? `ต้องเลเวล ${PVP_REQ} ขึ้นไป` : (!br || br.phase !== 'lobby') ? (br ? `รอบนี้เริ่มสู้แล้ว — รอบหน้าเปิดรับในอีก ${Math.ceil(nx / 60000)} นาที` : `สมรภูมิทีมเปิด ${PVP_HOURS.map(([a, b]) => `${a}:00–${b}:00`).join(' และ ')} น. (รอบละ 20 นาที เข้าได้ช่วง 3 นาทีแรก)`) : !paid && s.gold < PVP_FEE ? `ค่าเข้า 💰${PVP_FEE.toLocaleString()} — ทองไม่พอ` : '';
      if (why) { sfx.error(); bus.emit(EV.TOAST, `⚔ ${why}`, '#ff8a6a'); return; }
      if (s.outfit === 'gather') s.outfit = 'hunt';
      bus.emit(EV.TOAST, `⚔ เข้าสมรภูมิทีม (ค่าเข้า 💰${PVP_FEE.toLocaleString()}) — ตั้งทีมก่อนเริ่ม • ทีมสุดท้ายที่รอดชนะ`, '#ff9a6a');
      saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: PVP })); return;
    }
    if (isDungeon(n)) {   // daily dungeon: free, the server counts the runs
      if (s.outfit === 'gather') s.outfit = 'hunt';
      saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: n })); return;
    }
    if (n === WILD) {   // free, any level; everyone goes in villager clothes
      if (s.outfit !== 'gather') { s.outfit = 'gather'; bus.emit(EV.TOAST, 'สวมชุดชาวบ้าน (ชุดหาทรัพยากร) แล้ว', '#ffd8a0'); }
      saveGame(s); this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: WILD, room })); return;
    }
    const st = STAGES[n - 1], sv = s as unknown as { tdUnlockAll?: boolean };
    if (s.level < st.req && !sv.tdUnlockAll) { bus.emit(EV.TOAST, `ต้องเลเวล ${st.req} ถึงจะเข้า ${mapName(n)} ได้`, '#ff8a6a'); return; }
    if (s.outfit === 'gather') { s.outfit = 'hunt'; bus.emit(EV.TOAST, 'สวมชุดนักรบแล้ว (แผนที่มอน)', '#ffd8a0'); }
    bus.emit(EV.TOAST, 'แผนที่มอน: ได้ EXP ทอง ไอเทม • ทรัพยากรอยู่ที่ 🌿 ป่าดงดิบ', '#c8e8ff');
    // supplies: eaten while on the map (not paid at the gate) — say how long the larder lasts
    if (stageFood(n)) { const m = supplyMinutes(s, n); bus.emit(EV.TOAST, m < 1 ? `⚠ ไม่มีเสบียง! เข้าได้ แต่ฮีโร่จะหิว (พลังตี −20% EXP −30%)` : `🍖 เสบียง ${stageFood(n)} ทุก ${SUPPLY_MINS} นาที • พอสำหรับ ~${Math.floor(m)} นาที`, m < 1 ? '#ff8a6a' : '#ffd8a0'); }
    saveGame(s);
    this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: n }));
  }
  hungryWarned = false;
  supT = 0; heroWarned = false; lowWarn = 0;
  /** supplies on a monster map: the server charges the time spent here; warn when the hero starts / stops starving */
  supplyStep() {
    const r = act('supplyTick', {}) as { ate: number; hungry: boolean; food: number };
    if (r.hungry && !this.heroWarned) { bus.emit(EV.TOAST, '😫 เสบียงหมด! ฮีโร่หิว พลังตี −20% EXP −30% — ล่าสัตว์ที่ 🌿 ป่าดงดิบ หรือกินอาหารจากครัว', '#ff8a6a'); sfx.error(); }
    if (!r.hungry && this.heroWarned) bus.emit(EV.TOAST, '🍖 อิ่มแล้ว! กลับมาแข็งแรงเหมือนเดิม', '#9fffb0');
    else if (!r.hungry) {   // running low: warn twice (10 and 3 minutes left), not on every bite
      const m = supplyMinutes(S(), this.stageN), lv = m < 3 ? 2 : m < 10 ? 1 : 0;
      if (lv > this.lowWarn) bus.emit(EV.TOAST, `🍖 เสบียงใกล้หมด (เหลือ ~${Math.floor(m)} นาที)`, '#ffd8a0');
      this.lowWarn = lv;
    }
    this.heroWarned = r.hungry;
    if (r.ate || r.hungry) { saveGame(S()); bus.emit(EV.STATE_CHANGED); }
  }
  /** a walkable point for a bot player */
  botSpot() { for (let i = 0; i < 60; i++) { const x = 40 + Math.random() * (MW - 80), y = 40 + Math.random() * (MH - 80); if (this.canStand(x, y)) return { x, y }; } return { x: this.hero.x, y: this.hero.y }; }
  bountyT = 0;

  /** the stage select is a TdUI panel (same skin as the other windows) */
  stageSelect(pick?: number) {   // 🗺 the new map window (ui/mapSelectDom.ts — director 22 Nov: beautiful, modern, easy to pick and read)
    const u = this.ui; this.portalCool = this.time.now + 600; if (!u) return;
    const faces = new Map<string, string>(), tex = u.textures;
    openMapSelect({ s: S(), dungeon: () => act('dungeonInfo', {}) as { used: number; max: number }, go: n => this.enterStage(n), goSky: t => this.enterSky(t), openDungeon: () => u.panels.open('dungeon'), openTower: () => u.panels.open('tower'), pick,
      load: (keys, done) => loadIdle(u, keys, done),
      face: key => { if (faces.has(key)) return faces.get(key)!; const k = `c_${key}_idle`; if (!tex.exists(k)) return ''; try { const d = tex.getBase64(k, 0) as string; faces.set(key, d); return d; } catch { return ''; } } });
  }
  selectUi: Phaser.GameObjects.GameObject[] | null = null;
  makingUi = false;
  uiCam!: Phaser.Cameras.Scene2D.Camera;
  /** the player's camera zoom (×, on top of the screen's own) */
  zoomMul = 1;
  portalCool = 0; private tdGoing = false; private tdEndT = 0;
  portalArmed = false;

  // ---------- shadows + day / night (village) ----------
  shadowTex() {
    if (this.textures.exists('td_shadow')) return;
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const k = c.getContext('2d')!;
    const g = k.createRadialGradient(32, 16, 0, 32, 16, 32); g.addColorStop(0, 'rgba(6,10,8,0.95)'); g.addColorStop(0.55, 'rgba(6,10,8,0.6)'); g.addColorStop(1, 'rgba(6,10,8,0)');
    k.save(); k.scale(1, 0.5); k.fillStyle = g; k.fillRect(0, 0, 64, 64); k.restore();
    this.textures.addCanvas('td_shadow', c);
  }
  /** pixel oval shadow under something (w × h px) — flat, crisp, the same for every map (src/world/pxShadow.ts) */
  contact(x: number, y: number, w: number, h: number, alpha = 0.45) {
    return pxShadow(this, x, y, w, h, alpha * 0.85);
  }
  casts: { src: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite; sh: Phaser.GameObjects.Image; live: boolean; cut?: number }[] = [];
  /** dark silhouette of the object laid on the ground, pointing away from the sun (updated by updateDayNight) */
  /** dark silhouette of the object laid on the ground to the south (fixed light, see placeShadow) */
  /** cut = source pixels above the foot left out of the shadow (trees: roots + trunk, so only the canopy throws a shadow) */
  /** director: pixel-game shadows, not realistic ones — the silhouettes laid on the ground are gone, every object keeps
   *  only its pixel oval (contact / pxShadow). Kept as a no-op so the callers stay simple. */
  castShadow(_src: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, _live = false, _cut = 0) { void _src; void _live; void _cut; }

  clock() { const h = this.dayHour(), hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return `${h >= 6 && h < 18 ? '☀' : '🌙'} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; }
  /** hour of the village day (0-24): one full day lasts 20 real minutes */
  dayHour() { return ((Date.now() / 1200000) % 1) * 24; }
  dayFx: Phaser.FX.ColorMatrix | null = null;
  dayT = -1e9; light = 0; sunAng = Math.PI / 2; sunLen = 0.95; shAlpha = 0.58;
  /** director: no day / night — the original moody tone, one fixed light so every shadow falls to the south (down the screen) */
  updateDayNight(time: number) {
    if (time - this.dayT > 400) { this.dayT = time; for (const c of this.casts) if (!c.live) this.placeShadow(c); }
    for (const c of this.casts) if (c.live) this.placeShadow(c);
  }
  /** black canopy silhouette of a tree with its cut edge faded out (made once per tree picture) */
  canopyShadow(src: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, cut: number) {
    const f = src.frame, key = `shd_${src.texture.key}_${cut}`;
    if (this.textures.exists(key)) return key;
    const h = Math.max(1, Math.round(src.originY * f.height - cut)), cv = document.createElement('canvas'); cv.width = f.width; cv.height = h;
    const k = cv.getContext('2d')!, img = f.source.image as CanvasImageSource;
    k.drawImage(img, f.cutX, f.cutY, f.width, h, 0, 0, f.width, h);
    k.globalCompositeOperation = 'source-in'; k.fillStyle = '#050a08'; k.fillRect(0, 0, f.width, h);
    const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    k.globalCompositeOperation = 'destination-in'; k.fillStyle = g; k.fillRect(0, 0, f.width, h);
    this.textures.addCanvas(key, cv);
    return key;
  }
  placeShadow(c: { src: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite; sh: Phaser.GameObjects.Image; cut?: number }) {
    const { src, sh } = c, cut = c.cut ?? 0;
    if (!src.active) { sh.setVisible(false); return; }
    if (!cut && (sh.texture.key !== src.texture.key || sh.frame.name !== src.frame.name)) sh.setTexture(src.texture.key, src.frame.name);
    // a short shadow lying flat to the south that starts a little UNDER the base, so it is glued to the object (no gap)
    sh.setPosition(src.x, src.y - 4 * src.scaleY).setOrigin(src.originX, src.originY).setFlipX(!src.flipX)
      .setRotation(this.sunAng + Math.PI / 2).setScale(src.scaleX, src.scaleY * this.sunLen * 0.4)
      .setAlpha(this.shAlpha * src.alpha).setVisible(src.visible && this.shAlpha > 0.01);
    if (cut) {
      // trees: the canopy silhouette only (no roots / trunk), fading in from the tree's foot, lying close to the south
      const tk = this.canopyShadow(src, cut);
      sh.setTexture(tk).setRotation(0).setFlipY(true).setFlipX(src.flipX).setOrigin(src.originX, 0).setScale(src.scaleX, src.scaleY * 0.34);
      sh.y = src.y - 3 * src.scaleY;
    }
  }

  /** Place a PixelLab object by its feet; blocks a footprint `fw` wide and `fd` deep above the feet. */
  /** the burnt ruin of an object (world/ruin.ts): same footprint as the building, made from its own picture */
  ruin(name: string, x: number, y: number, fw = 0.5, fd = 6, shadow = true, sc = 1) {
    const k = 'ruin_' + name;
    if (!OM[k]) { if (!OM[name] || !makeRuin(this, 'o_' + name, 'o_' + k)) return this.obj(name, x, y, fw, fd, shadow, sc); OM[k] = OM[name]; }
    return this.obj(k, x, y, fw, fd, shadow, sc);
  }
  /** a picture's key — in the winter village its snowy copy (world/winter.ts) */
  okey(name: string) { if (!this.winter) return 'o_' + name; if (this.textures.exists('ow_' + name)) return 'ow_' + name; const k = snowKindOf(name); return k ? snowTex(this, 'o_' + name, 'os_' + name, k) : 'o_' + name; }
  obj(name: string, x: number, y: number, fw = 0.5, fd = 6, shadow = true, sc = 1) {
    const m = OM[name]; if (!m) return null;
    const im = this.add.image(Math.round(x), Math.round(y), this.okey(name)).setOrigin(0.5, m.foot / m.h).setDepth(y).setScale(sc);
    if ((m.foot - m.top) * sc > 36) this.tall.push(im);   // tall things fade when the hero walks behind them
    const w = (m.x1 - m.x0) * fw * sc;
    if (shadow) {
      // soft contact shadow as wide as the object, and (village) a cast shadow that follows the sun / moon
      const ow = (m.x1 - m.x0) * sc;
      this.contact(x, y - 1, Math.max(10, ow * 0.95), Math.max(6, Math.min(ow * 0.32, (fd + 6) * 1.6)), 0.45);
      const tree = /^(oak|pine|dead|jtree|palm)_/.test(name);
      if ((m.foot - m.top) * sc > 24) this.castShadow(im, false, tree ? Math.round((m.foot - m.top) * 0.38) : 0);
    }
    // (🏘 director 11 Dec "the village MMO-style too": in the home village only the buildings stop the hero — trees, fences,
    //  crates and stalls are walked through, like a classic MMO town; the animals and the pathing still go round them)
    const hardObj = this.villageOpen && !/^(oak|pine|dead|jtree|palm)_/.test(name) && (m.x1 - m.x0) * sc >= 80 && (m.foot - m.top) * sc >= 70;
    if (!ROCKY.test(name) && !this.openField) for (let j = -fd; j <= 1; j += 2) for (let i = -w / 2; i <= w / 2; i += 2) this.block(x + i, y + j, !hardObj);   // (director: every kind of rock can be walked over — heroes kept getting stuck)
    if (m.chim) this.smoke(Math.round(x) - m.w / 2 * sc + m.chim[0] * sc, Math.round(y) - m.foot * sc + m.chim[1] * sc);
    return im;
  }

  /** Soft chimney smoke: puffs grow, drift with the wind and fade. */
  smoke(x: number, y: number) {
    if (gfx.low) return;   // (low graphics: no chimney smoke)
    if (!this.textures.exists('td_puff')) {
      const c = document.createElement('canvas'); c.width = 24; c.height = 24; const k = c.getContext('2d')!;
      const g = k.createRadialGradient(12, 12, 1, 12, 12, 12); g.addColorStop(0, 'rgba(200,204,198,0.9)'); g.addColorStop(0.6, 'rgba(170,176,172,0.45)'); g.addColorStop(1, 'rgba(160,166,162,0)');
      k.fillStyle = g; k.fillRect(0, 0, 24, 24); this.textures.addCanvas('td_puff', c);
    }
    this.add.particles(x, y, 'td_puff', { lifespan: { min: 2800, max: 4200 }, speedY: { min: -14, max: -8 }, speedX: { min: 2, max: 6 }, accelerationX: 1.5,
      scale: { start: 0.22, end: 1.15 }, alpha: { start: 0.55, end: 0 }, rotate: { min: 0, max: 360 }, frequency: 240, quantity: 1 }).setDepth(99980);
  }

  placeProps() {
    const occ = (x: number, y: number) => this.isBlocked(x, y);
    const free = (x: number, y: number, r: number) => {
      for (let j = -r; j <= r; j += 4) for (let i = -r; i <= r; i += 4) if (this.surfAt(x + i, y + j) !== 'grass' || occ(x + i, y + j)) return false;
      return true;
    };
    let seed = 1;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = (k: string, n: number) => `${k}_${Math.floor(rnd() * n)}`;
    if (this.wild) { this.placeWild(rnd, pick, free); this.wildProps?.(); this.cornerGates(); this.arrive(64, this.trailMain(64)); return; }
    if (isArena(this.stageN)) { this.placeDuel(rnd); return; }
    if (this.stageN) { this.placeStage(rnd, pick, free); return; }
    if (this.inside >= 0) { this.placeRoom(); return; }
    if (this.town) { this.town.place(rnd, pick, free); this.villageProps(rnd, free, (x, y) => GV.laneDist(x, y)); return; }
    // village buildings (level art from PixelLab Objects)
    for (const [n, x, y] of HOUSES) {
      const m = OM[n]; this.obj(n, x, y, 0.82, Math.round((m.foot - m.top) * 0.42));
      // keep the trees away from the building
      for (let j = -(m.foot - m.top) - 60; j <= 40; j += 4) for (let i = -(m.x1 - m.x0) * 0.75; i <= (m.x1 - m.x0) * 0.75; i += 4) if (!this.isBlocked(x + i, y + j)) this.reserved.add(Math.round((x + i) / 4) + ',' + Math.round((y + j) / 4));
    }
    for (let j = -150; j <= 30; j += 4) for (let i = -90; i <= 90; i += 4) this.reserved.add(Math.round((TEMPLE.x + i) / 4) + ',' + Math.round((TEMPLE.y + j) / 4));   // (🏛 the temple's ground)
    if (OM.smelter_0) {   // 🔥 the smelter: the building, a furnace glow, its name (the minimap's too)
      const m = OM.smelter_0, sc = 0.82, im = this.obj('smelter_0', SMELTER.x, SMELTER.y, 0.82, Math.round((m.foot - m.top) * 0.42), true, sc);
      for (let j = -(m.foot - m.top) - 60; j <= 80; j += 4) for (let i = -(m.x1 - m.x0) * 0.75; i <= (m.x1 - m.x0) * 0.75; i += 4) this.reserved.add(Math.round((SMELTER.x + i) / 4) + ',' + Math.round((SMELTER.y + j) / 4));
      const l = this.add.image(SMELTER.x, SMELTER.y - 22, 'td_glow').setTint(0xff8a3a).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(1.1);
      this.tweens.add({ targets: l, alpha: { from: 0.45, to: 0.85 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.add.text(SMELTER.x, SMELTER.y - (im?.displayHeight ?? 120) - 2, tr('🔥 โรงหลอมรวม'), { fontFamily: 'sans-serif', fontSize: '7px', color: '#ffb070', stroke: '#0b0f0c', strokeThickness: 3, resolution: 8 }).setOrigin(0.5, 1).setDepth(99980).setData('mm', tr('🔥 โรงหลอมรวม')).setData('mmAt', [SMELTER.x, SMELTER.y]);
    }
    for (const P of PLOTS) for (let j = -200; j <= 150; j += 4) for (let i = -96; i <= 96; i += 4) this.reserved.add(Math.round((P.x + i) / 4) + ',' + Math.round((P.y + j) / 4));
    // 🌋 the south plaza and its road stay clear (trees, crates, rocks); lantern posts line the road, braziers flank the plaza
    for (let j = -GATE_PLAZA.ry - 70; j <= GATE_PLAZA.ry + 40; j += 4) for (let i = -GATE_PLAZA.rx - 60; i <= GATE_PLAZA.rx + 60; i += 4) this.reserved.add(Math.round((GATE_PLAZA.x + i) / 4) + ',' + Math.round((GATE_PLAZA.y + j) / 4));
    for (let y = 600; y < GATE_PLAZA.y; y += 4) for (let i = -50; i <= 50; i += 4) this.reserved.add(Math.round((southX(y) + i) / 4) + ',' + Math.round(y / 4));
    // (👑 the two new plazas and their bridges stay clear)
    for (const P of [FP_A, FP_B]) for (let j = -P.ry - 24; j <= P.ry + 24; j += 4) for (let i = -P.rx - 24; i <= P.rx + 24; i += 4) this.reserved.add(Math.round((P.x + i) / 4) + ',' + Math.round((P.y + j) / 4));
    for (const B of VBRIDGES) if (B.art) for (let y = B.y0 - 24; y <= B.y1 + 24; y += 4) for (let x = B.x0 - 24; x <= B.x1 + 24; x += 4) this.reserved.add(Math.round(x / 4) + ',' + Math.round(y / 4));
    // (❄ the island plaza stays open: the monument, the well)
    for (let j = -ISLE.ry; j <= ISLE.ry; j += 4) for (let i = -ISLE.rx; i <= ISLE.rx; i += 4) this.reserved.add(Math.round((ISLE.x + i) / 4) + ',' + Math.round((ISLE.y + j) / 4));
    if (OM.pp_vil_lanternpost) for (const y of [660, 780, 860, 1040]) for (const s of [-1, 1]) { const x = southX(y) + s * 40; if (!this.isBlocked(x, y) && !inPlz(x, y, 16)) this.obj('pp_vil_lanternpost', x, y, 0.4, 4, true, 0.8); }
    for (const s of [-1, 1]) { const k = OM.pp_dung_brazier ? 'pp_dung_brazier' : OM.pp_war_brazier ? 'pp_war_brazier' : ''; const x = GATE_PLAZA.x + s * (GATE_PLAZA.rx + 18), y = GATE_PLAZA.y - 6;
      if (k && !this.isBlocked(x, y)) { this.obj(k, x, y, 0.4, 6, true, 0.8); const l = this.add.image(x, y - (OM[k].foot - OM[k].top) * 0.6, 'td_glow').setTint(0xffa04a).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(0.8); this.tweens.add({ targets: l, alpha: { from: 0.55, to: 0.95 }, duration: 300, yoyo: true, repeat: -1 }); } }
    const near = (x: number, y: number) => this.reserved.has(Math.round(x / 4) + ',' + Math.round(y / 4));
    // market stalls and village clutter around the plaza
    VSTALLS.forEach(([x, y], i) => this.obj(`stall_${i % 5}`, x, y, 0.8, 10));
    for (const [k, x, y] of [['well_0', VWELL.x, VWELL.y], ['sign_0', NORTH_X + 46, 150]] as [string, number, number][]) this.obj(k, x, y, 0.7, 4);
    if (this.textures.exists('temple_god')) {   // 🏛 the god temple (Lv100: forge, star tree, divine gate, tablet)
      const m = this.add.image(TEMPLE.x, TEMPLE.y, 'temple_god').setOrigin(0.5, 1).setScale(0.9).setDepth(TEMPLE.y);
      for (let dy = -Math.round(m.displayHeight * 0.55); dy <= -4; dy++) for (let dx = -Math.round(m.displayWidth * 0.42); dx <= Math.round(m.displayWidth * 0.42); dx++) this.block(TEMPLE.x + dx, TEMPLE.y + dy);
      this.contact(TEMPLE.x, TEMPLE.y - 1, m.displayWidth * 0.85, 8, 0.4);
      const g = this.add.image(TEMPLE.x, TEMPLE.y - m.displayHeight * 0.55, 'td_glow').setTint(0xffe08a).setBlendMode(Phaser.BlendModes.ADD).setDepth(TEMPLE.y + 1).setScale(1.6).setAlpha(0.35);
      this.tweens.add({ targets: g, alpha: 0.6, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.add.text(TEMPLE.x, TEMPLE.y - m.displayHeight - 4, tr('🏛 วิหารเทพ (Lv100)'), { fontFamily: 'sans-serif', fontSize: '8px', color: '#ffe9a0', stroke: '#1a1008', strokeThickness: 3, resolution: 3 }).setOrigin(0.5, 1).setDepth(99995);
    }
    if (this.textures.exists('monument')) {   // 🗿 the supporters' monument (its names: walk up to it)
      const m = this.add.image(MONUMENT.x, MONUMENT.y, 'monument').setOrigin(0.5, 1).setScale(0.7).setDepth(MONUMENT.y);
      for (let dy = -14; dy <= 2; dy++) for (let dx = -28; dx <= 28; dx++) this.block(MONUMENT.x + dx, MONUMENT.y + dy);
      this.contact(MONUMENT.x, MONUMENT.y - 1, m.displayWidth * 0.8, 7, 0.4);
      this.add.text(MONUMENT.x, MONUMENT.y - m.displayHeight - 4, '🗿 อนุสาวรีย์ผู้ร่วมสร้างตำนาน', { fontFamily: 'sans-serif', fontSize: '7px', color: '#ffd84a', stroke: '#1a1008', strokeThickness: 3, resolution: 8 }).setOrigin(0.5, 1).setDepth(99980).setData('mm', '🗿 อนุสาวรีย์').setData('mmAt', [MONUMENT.x, MONUMENT.y]);
    }
    // 🏆 the weekly podium on its own plaza (director 29 Nov: moved off the island, beside the fashion thrones)
    this.vpod = new VillagePodium(this, FP_B.x, FP_B.y + 6, (x, y) => this.block(x, y));
    for (const [x, y] of plazaLamps(FP_B.x, FP_B.y, FP_B.rx, FP_B.ry)) plazaLamp(this, x, y, (a, b) => this.block(a, b));
    for (const [k, x, y] of [['plz_gold_pile', FP_B.x - 54, FP_B.y + 24], ['plz_gold_bars', FP_B.x + 54, FP_B.y + 24]] as [string, number, number][]) plazaProp(this, k, x, y, 0.55, (a, b) => this.block(a, b));   // (💰 gold either side of the podium's steps)

    // 👑 the fashion thrones: the 3 richest wardrobes (systems/fashion.ts), their pets and mounts
    this.fplz = new FashionPlaza(this, FP_A.x, FP_A.y, FP_A.rx, FP_A.ry, (x, y) => this.block(x, y));
    // (director 29 Nov: "why no ranking?" — these asked only when the live room was already open, which right after a map change
    //  it often is not yet: they are plain web requests, so ask at once and again a few times if the answer did not come)
    const vp = this.vpod, fp = this.fplz, boards = (n: number, wantW: boolean, wantF: boolean) => {
      void Promise.all([wantW ? weeklyBoard() : null, wantF ? fashionBoard() : null]).then(([w, f]) => {
        if (!this.sys.isActive() || this.vpod !== vp || this.fplz !== fp) return;
        const b = (w as { boards?: Record<string, never[]> } | null)?.boards; if (b) vp.setBoards(b);
        if (f) fp.set(f.top as FRow[], f.guard);
        if (((wantW && !b) || (wantF && !f)) && n > 0) this.time.delayedCall(4000, () => boards(n - 1, wantW && !b, wantF && !f));
      });
    };
    boards(4, true, true);
    // each building gets its own working clutter at its sides (the front door stays clear)
    const DRESS: Record<string, [string, number, number][]> = {
      forge: [['ore_1', -86, -4], ['rock_2', -96, 10], ['barrel_2', 84, -2], ['crate_1', 96, 12], ['logs_1', 74, 22]],
      barn: [['hay_0', 84, -6], ['hay_1', 96, 8], ['hay_2', 78, 20], ['cart_0', -92, 6]],
      lumber: [['logs_2', 86, -2], ['logs_3', 98, 14], ['logs_4', 80, 26], ['stump_1', -84, 4], ['stump_2', -98, 18]],
      tavern: [['barrel_0', -86, -2], ['barrel_1', -96, 10], ['crate_2', 88, 6], ['sign_1', -54, 30]],
      kitchen: [['barrel_3', -84, 0], ['crate_3', -96, 14], ['well_1', 90, 10]],
      market: [['crate_0', -84, 2], ['barrel_1', -96, 14], ['cart_1', 92, 8]],
      warehouse: [['crate_0', -84, -4], ['crate_1', -96, 8], ['crate_2', -84, 18], ['barrel_2', 88, 4], ['barrel_3', 98, 16]],
      quarry: [['rock_0', -86, 0], ['rock_3', -98, 14], ['ore_2', 86, 2], ['ore_4', 98, 16]],
      tower: [['sign_2', -70, 26], ['crate_3', 86, 8]],
      house: [['barrel_0', -70, 6], ['crate_1', 72, 10]],
    };
    const typeOf = Object.fromEntries(Object.entries(PLOT_OF).map(([k, v]) => [v, k])) as Record<number, string>;
    PLOTS.forEach((P, i) => { for (const [k, dx, dy] of DRESS[typeOf[i]] ?? []) if (OM[k] && !this.isBlocked(P.x + dx, P.y + dy)) this.obj(k, P.x + dx, P.y + dy, 0.5, 3, true, 0.9); });
    for (const [n, x, y] of HOUSES) if (n.startsWith('house')) for (const [k, dx, dy] of DRESS.house) if (OM[k] && !this.isBlocked(x + dx, y + dy)) this.obj(k, x + dx, y + dy, 0.5, 3, true, 0.9);
    // rocky, reedy banks along the river and around the pond
    for (let y = 20; y < MH - 10; y += 14) for (const side of [-1, 1]) {
      const x = riverX(y) + side * (40 + rnd() * 10);
      if ((y > BRIDGE.y0 - 30 && y < BRIDGE.y1 + 30) || (y > BRIDGE2.y0 - 30 && y < BRIDGE2.y1 + 30) || inPlz(x, y, 30) || VBRIDGES.some(B => B.art && x > B.x0 - 30 && x < B.x1 + 30 && y > B.y0 - 30 && y < B.y1 + 30) || Math.hypot((x - ISLE.x) / (ISLE.rx + 70), (y - ISLE.y) / (ISLE.ry + 70)) < 1) continue;
      if (this.isBlocked(x, y) || this.surfAt(x, y) !== 'grass') continue;
      const r = rnd();
      if (r < 0.28) this.obj(pick('rock', 8), x, y, 0.5, 3, true, 0.75 + rnd() * 0.3);
      else if (r < 0.75) this.add.image(Math.round(x), Math.round(y), this.okey(pick('reed', 4))).setOrigin(0.5, 0.9).setDepth(y);
    }
    for (let a = 0; a < Math.PI * 2; a += 0.22) {
      const x = POND.x + Math.cos(a) * (POND.r + 14 + rnd() * 8), y = POND.y + Math.sin(a) * (POND.r / 1.3 + 12 + rnd() * 6);
      if (this.isBlocked(x, y) || this.surfAt(x, y) !== 'grass') continue;
      if (rnd() < 0.35) this.obj(pick('rock', 8), x, y, 0.5, 3, true, 0.7 + rnd() * 0.3); else this.add.image(Math.round(x), Math.round(y), this.okey(pick('reed', 4))).setOrigin(0.5, 0.9).setDepth(y);
    }
    // a few lone trees inside the village, beside the paths
    { let placed = 0; const roadAt = (x: number, y: number) => ['cobble', 'dirt'].includes(this.surfAt(x, y));
      for (let k = 0; k < 400 && placed < 8; k++) {
        const x = 110 + rnd() * (MW - 220), y = 250 + rnd() * (MH - 380);
        if (!free(x, y, 44) || near(x, y) || this.isBlocked(x, y) || !(roadAt(x + 40, y) || roadAt(x - 40, y) || roadAt(x, y + 36))) continue;
        if (Math.hypot((x - ISLE.x) / (ISLE.rx + 80), (y - ISLE.y) / (ISLE.ry + 80)) < 1) continue;
        this.obj(rnd() < 0.6 ? pick('oak', 3) : pick('pine', 3), x, y, 0.22, 16, true, 0.8); placed++;
      } }
    // forest edge and clusters
    for (let k = 0; k < 900; k++) {
      const x = 16 + rnd() * (MW - 32), y = 50 + rnd() * (MH - 60);
      const edge = Math.min(x, MW - x, y, MH - y);
      const dense = edge < 80 || fbm(x / 140, y / 140) > 0.62;
      const inVillage = edge > 70;   // (❄ the new village fills the map: trees only round its edge)
      if (!dense || inVillage || !free(x, y, 48) || near(x, y)) continue;   // roots stay off roads
      const r = rnd();
      this.obj(r < 0.45 ? pick('pine', 3) : r < 0.9 ? pick('oak', 3) : pick('dead', 2), x, y, 0.22, 16, true);
    }
    for (let k = 0; k < 170; k++) {
      const x = 20 + rnd() * (MW - 40), y = 30 + rnd() * (MH - 40);
      if (!free(x, y, 10) || near(x, y)) continue;
      const r = rnd();
      if (r < 0.5) this.add.image(Math.round(x), Math.round(y), this.okey(pick('bush', 5))).setOrigin(0.5, 0.85).setDepth(y);
      else if (r < 0.85) this.obj(pick('rock', 8), x, y, 0.6, 4);
      else this.obj(pick('stump', 5), x, y, 0.5, 3);
    }
    this.villageProps(rnd, free, (x, y) => Math.min(Math.abs(y - roadY(x)), Math.abs(y - road2Y(x))));
    // campfires: flickering warm light + rising embers
    for (const [x, y] of [[330, 1050]]) this.campfire(x, y);
    // ground decals: pebbles/leaves along the road edges, flowers and tufts in the grass, reeds on the banks
    const nearSurf = (x: number, y: number, t: string, r: number) => [[r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => this.surfAt(x + a, y + b) === t);
    for (let k = 0; k < 2600; k++) {
      const x = 8 + rnd() * (MW - 16), y = 8 + rnd() * (MH - 16);
      const sf = this.surfAt(x, y);
      if (sf === 'grass' && !this.isBlocked(x, y) && nearSurf(x, y, 'water', 6)) { if (rnd() < 0.5) this.add.image(Math.round(x), Math.round(y), this.okey(pick('reed', 4))).setOrigin(0.5, 0.9).setDepth(y); continue; }
      if (sf === 'dirt' || sf === 'cobble') { if (nearSurf(x, y, 'grass', 6) && rnd() < 0.35) this.add.image(Math.round(x), Math.round(y), 'o_' + (rnd() < 0.6 ? pick('pebble', 6) : pick('leaf', 3))).setDepth(1.2); continue; }
      if (sf !== 'grass' || this.isBlocked(x, y) || rnd() > 0.28) continue;
      if (this.winter) { if (rnd() < 0.25) this.add.image(Math.round(x), Math.round(y), 'o_' + pick('pebble', 6)).setOrigin(0.5, 0.8).setDepth(1.2).setTint(0xc8d4e4); continue; }   // (❄ under the snow: no flowers / green tufts)
      const r = rnd();
      this.add.image(Math.round(x), Math.round(y), 'o_' + (r < 0.4 ? pick('flower', 5) : r < 0.75 ? pick('tuft', 2) : r < 0.9 ? pick('leaf', 3) : pick('pebble', 6))).setOrigin(0.5, 0.8).setDepth(r < 0.75 ? y : 1.2);
    }
    // (❄ 28 Nov) lamps along the main street and round the island, a campfire by the pond
    for (let x = 120; x < MW - 100; x += 150) for (const y of [520, 604]) {
      if (Math.abs(x - ISLE.x) < ISLE.rx + ISLE.w + 40 || near(x, y) || this.isBlocked(x, y)) continue;
      this.obj('lamp_0', x, y, 0.2, 2); this.lamps.push(this.add.image(x + 6, y - 26, 'td_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(99990));
    }
    for (const a of [0.75, 2.39]) for (const s of [1, -1]) {
      const x = Math.round(ISLE.x + Math.cos(a) * ISLE.rx * 0.8), y = Math.round(ISLE.y + Math.sin(a) * s * ISLE.ry * 0.8);
      if (Math.abs(y - 560) < 40 || this.isBlocked(x, y)) continue;
      this.obj('lamp_0', x, y, 0.2, 2); this.lamps.push(this.add.image(x + 6, y - 26, 'td_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(99990));
    }
  }

  addOverlay() {
    // dusk vignette, fixed to the screen
    const key = 'td_vignette';
    if (!this.textures.exists(key)) {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const ctx = cv.getContext('2d')!;
      const g = ctx.createRadialGradient(128, 128, 60, 128, 128, 182);
      g.addColorStop(0, 'rgba(10,16,22,0)'); g.addColorStop(1, 'rgba(10,16,22,0.62)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      this.textures.addCanvas(key, cv);
    }
    this.vignette = this.add.image(0, 0, key).setOrigin(0).setDepth(100000);
    const fit = () => this.vignette.setDisplaySize(this.scale.width, this.scale.height);
    fit(); this.scale.on('resize', fit);
    const fs = Math.round(this.scale.height / 30);
    this.label = this.add.text(fs * 0.6, fs * 0.6, 'ทดลอง: มองจากบน • ร่าง ชาวบ้าน (แตะมุมขวาบน = เปลี่ยนร่าง • แตะข้อความนี้ = ทดสอบท่าตาย)', { fontFamily: 'sans-serif', fontSize: fs + 'px', color: '#e8e0c8', stroke: '#0b0f0c', strokeThickness: Math.max(2, fs / 5) })
      .setDepth(100002);
  }

  /** what the minimap shows */
  mapInfo() {
    if (!this.hero || !this.sys.isActive()) return null;
    const exits = this.portals.map(p => ({ x: p.x, y: p.y, label: p.to === 0 ? 'หมู่บ้าน' : p.to === 'select' ? 'แผนที่มอน' : p.to === WILD ? 'ป่าดงดิบ' : p.to === 'starter' ? 'หมู่บ้านเริ่มต้น' : p.to === 'guild' ? 'หมู่บ้านกิลด์' : p.to === 'out' ? 'ทางออก' : mapName(Number(p.to)) }));
    const marks = this.wild ? this.pits.map(p => ({ x: p.x, y: p.y, label: `⛏ ${PITS[p.i].name} Lv${PITS[p.i].req}`, col: S().level >= PITS[p.i].req ? '#ffe8a0' : '#a89878' })) : [];
    { const wb = this.stageN && activePet(S()) ? this.combat.wbAt : null, m = wb ? this.combat.mons.find(q => q.sid === wb.sid && q.alive) : undefined; if (wb) marks.push({ x: m?.x ?? wb.x, y: m?.y ?? wb.y, label: `⚡ ${wb.name}`, col: '#fff27a' }); }   // (⛈ storm cloud: the roaming boss on the minimap)
    const dots: { x: number; y: number; kind: 'mon' | 'boss' | 'animal' | 'player' | 'friend' }[] = [];
    if (this.stageN) for (const m of this.combat.mons) if (m.alive) dots.push({ x: m.x, y: m.y, kind: m.boss ? 'boss' : m.animal ? 'animal' : 'mon' });
    for (const c of this.crowd?.list ?? []) dots.push({ x: c.x, y: c.y, kind: 'player' });
    if (!isFpk(this.stageN)) for (const o of this.link?.others.values() ?? []) dots.push({ x: o.x, y: o.y, kind: party.has(o.id) ? 'friend' : 'player' });   // (👥 party friends in green; 🩸 Free PK: no hero dots — director 1 Dec)
    // names of the buildings and NPCs (director 16 Nov: tiny on the small map, readable when it is opened)
    const names: { x: number; y: number; label: string; npc: boolean }[] = [];
    if (this.inside < 0) for (const o of this.children.list) {
      if (!(o instanceof Phaser.GameObjects.Text)) continue;
      const lb = o.getData('mm') as string | null; if (!lb || !o.visible || o.alpha < 0.05) continue;
      const at = o.getData('mmAt') as [number, number] | undefined, npc = !!o.getData('npc');
      names.push({ x: at ? at[0] : o.x, y: at ? at[1] : o.y + 4, label: lb, npc });
    }
    return { key: this.inside >= 0 ? `room${this.inside}` : this.gv ? 'guild' : String(this.stageN), w: MW, h: MH, hero: { x: this.hero.x, y: this.hero.y, dir: this.dir }, exits, marks, dots, names };
  }
  /** in the Deepwild the gathering outfit is the empty-handed villager 'hg' (axe / pickaxe / spear only when working) */
  get F() { const s = S(); const t = activeTier(s); if (this.wild && s.outfit === 'gather' && CH.hg && s.look !== 'f') return { key: 'hg', name: formName(s.cls, 0) };
    const sk = this.wild ? null : skinShown(s); if (sk && CH[sk] && this.textures.exists(`c_${sk}_idle`) && this.anims.exists(`c_${sk}_walk_south`)) return { key: sk, name: formName(s.cls, t) };   // (💎 not in the Deepwild — director 25 Nov: back on by itself when leaving; gacha skin worn — once its pictures are here)
    return { key: formKeyOf(s.cls, t, s.look), name: formName(s.cls, t) }; }
  /** the swing used to hit: the gathering villager hunts with a spear (axe = trees, pickaxe = rocks, spear = animals) */
  get swing() { return this.F.key !== 'hg' ? 'attack' : hasAnim('hg', 'hunt') ? 'hunt' : 'chop'; }
  get ui() { const u = this.scene.get('TdUI') as TdUIScene; return u?.sys.isActive() && u.panels ? u : null; }
  heroKey() { return this.F.key; }
  resetJoy() { this.joy.id = -1; this.joy.dx = this.joy.dy = 0; }
  /** monster map: the system puts the hero in a room (MAP_ROOM_CAP); the others in it hunt here, monsters keep up with them */
  mapRoom = { players: 1, rooms: 1, total: 1, cap: 30 };
  joinRoom() {
    const r = act('mapRoom', { n: this.stageN, bots: testBots.n }); this.mapRoom = r; this.combat.pop = r.players;
    this.hunters?.destroy(); this.hunters = r.players > 1 ? new Hunters(this as never, this.combat, r.players - 1, () => this.botSpot()) : undefined;
  }
  stageTitle() {
    const t = this.stageTitle0() + (this.stageN && !this.wild && heroHungry(S()) ? ' • 😫 หิว' : ''); if (!testBots.n || !(this.stageN || this.wild)) return t;
    const mr = this.mapRoom, rm = this.wild ? '' : ` • ห้องนี้ ${mr.players}/${mr.cap} คน (ระบบแบ่ง ${mr.rooms} ห้อง)`;
    return `${t} • 🤖 บอท ${testBots.n}${rm} • มอน ${this.combat.mons.filter(m => m.alive && !m.boss).length} • FPS ${Math.round(this.game.loop.actualFps)}`;
  }
  /** one second of the guild war: the server's numbers into the view, the news feed, the end */
  warStep() {
    const w = syncWar(); if (!w) return;
    if (this.warSide === 'enemy') this.raid?.applyWar(w); else if (this.warSide === 'home') this.defense?.applyWar(w);
    for (const f of newFeed(w).slice(-2)) bus.emit(EV.TOAST, f.text, f.us ? '#9fffb0' : '#ff9a7a');
    if (w.over && !this.warShown) {
      this.warShown = true; const o = w.over;
      for (const m of o.got) bus.emit(EV.TOAST, m, m.startsWith('🏆') ? '#ffd84a' : m.startsWith('🏳') ? '#ffb080' : '#9fffb0');
      if (o.win) { fx2(this, 'fx_raid_victory', this.hero.x, this.hero.y - 20, 99995, 1.5); sfx.levelUp(); } else sfx.error();
      saveGame(S()); bus.emit(EV.STATE_CHANGED);
      this.time.delayedCall(4500, () => { if (!WC.foe) act('warDone', {}); WC.war = null; WC.side = null; WC.foe = false; saveGame(S()); if (this.warSide) { this.cameras.main.fadeOut(300); this.time.delayedCall(320, () => this.scene.restart({ stage: 0, guild: true })); } else this.town?.render(); });
    }
  }
  stageTitle0() {
    if (this.rv) return this.rv.title(Date.now());
    if (this.gv && WC.war && !WC.war.over) return warLine(WC.war) + (this.warSide === 'enemy' ? ' • 👁 หมู่บ้านศัตรู' : this.warSide === 'home' ? ' • 👁 หมู่บ้านเรา' : ' • กด ⚔ ดูสงคราม'); if (this.wild) return `🌿 ป่าดงดิบ • 👥 ${testBots.n ? this.online : (this.link?.others.size ?? 0) + 1}/100 • ⚡ แรง ${energyLeft(S())}`;   // (real players here — director: no bots)
    if (this.tower) { const left = Math.max(0, Math.ceil((this.dEnd - this.time.now) / 1000)); return this.dDone ? `🗼 หอคอยชั้น ${TOWER_CUR.f} • ผ่านแล้ว!` : `🗼 หอคอยชั้น ${TOWER_CUR.f}${towerBossFloor(TOWER_CUR.f) ? ' 👑' : ''} • มอน Lv${this.st.level} • ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; }
    if (this.dungeon) { const left = Math.max(0, Math.ceil((this.dEnd - this.time.now) / 1000)); return this.dDone ? '⚔ ดันเจี้ยน • ผ่านแล้ว! ออกทางประตู' : `⚔ ดันเจี้ยน ${this.st.land.name} • คลื่น ${Math.min(this.dWave, DUNGEON_WAVES.length + 1)}/${DUNGEON_WAVES.length + 1} • ⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; }
    if (isPvp(this.stageN)) return this.bv ? this.bv.title(Date.now()) : `⚔ สมรภูมิทีม • มอน Lv${this.st.level}`;
    if (isRelax(this.stageN)) return RELAX_PVP ? '🕊 ห้องรีแลกซ์ • PvP ไม่มีของตก' : '🕊 ห้องรีแลกซ์ • บอสซ้อมตี';
    if (isArena(this.stageN)) return '👑 วิหารทองคำ • อีเวนต์ PvP';
    if (isFpk(this.stageN)) return `🩸 ${FPK_LAND.name}${FPK_NO_PAY.on ? ` • 🧪 ${tr('สำหรับเทสดาเมจ ไม่มีรางวัลใดๆ')}` : ''} • Lv${this.st.level}${this.time.now - this.fpkIn < FPK_SHIELD_MS ? ` • 🛡 ${tr('โล่')} ${Math.ceil((FPK_SHIELD_MS - (this.time.now - this.fpkIn)) / 1000)}s` : ''}`;   // (was the village's name)
    if (isSky(this.stageN)) { const left = Math.max(0, Math.ceil((this.dEnd - this.time.now) / 1000)); return this.dDone ? `☁ ${tr('บันไดสู่สรวง ขั้น')} ${SKY_CUR.t} • ✔` : `☁ ${tr('บันไดสู่สรวง ขั้น')} ${SKY_CUR.t} • ${Math.min(this.dWave, SKY_WAVES)}/${SKY_WAVES}${this.dWave > SKY_WAVES ? ' 👑' : ''} • ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; }
    if (isTeamDng(this.stageN)) { const t = tdNow.s, L = tr(this.st.land.name);   // ⚔ the run as the room says
      if (!t || t.wait) return `⚔ ${L} • ${tr('รอเพื่อนในปาร์ตี้')} (${t?.n ?? 1}/2+)`;
      const left = Math.max(0, Math.ceil(((t.end ?? 0) - Date.now()) / 1000)), clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      if (t.done) return t.won ? `⚔ ${L} • 🏆 ${tr('ผ่านแล้ว!')}` : `⚔ ${L} • ⌛ ${tr('ไม่ผ่าน')}`;
      return `⚔ ${L} • ${t.boss ? `👹 ${tr('บอส!')}` : `${tr('คลื่น')} ${t.w}/${t.W} (${t.left})`} • ⏱ ${clock} • 👥 ${t.n} ${tr('ดาเมจ')} ×${tdDmgK(t.n, tdBuffLeft()).toFixed(2)}${tdBuffLeft() > 0 ? ` 📜${Math.ceil(tdBuffLeft() / 1000)}s` : ''}`;
    }
    if (isDivine(this.stageN)) { const dv = this.combat.divNow(); return `🌑 ${tr(this.st.land.name)} CH ${HV_CH.n} • ${tr('มอน')} Lv${this.st.level}${dv ? ` • ⚜ ${dv.dp}/${dv.req} ×${dv.k.toFixed(2)}` : ''}`; }   // (🌑 the divine power against the map's, and what it does)
    const st = this.stageN ? STAGES[this.stageN - 1] : null; if (st) return `${mapName(st.n)} (มอน Lv${st.level})`;
    if (this.raid) return this.raid.title();
    if (this.defense && !this.defense.over) return this.defense.title();
    const g = guildOf(S()); if (this.inside >= 0 && !this.gv) return `🏠 ${this.mainRoom?.name ?? ''} • หมู่บ้านเอลเดอร์โกรฟ`;
    if (this.inside >= 0) return `🏠 ${this.roomKind === 'house' ? 'บ้านของฉัน' : ROOMS[this.roomKind ?? 'hall'].name} • ${g?.name ?? ''}`;
    return this.gv && g ? `🏛 หมู่บ้านกิลด์ ${g.name}` : 'หมู่บ้านเอลเดอร์โกรฟ'; }
  /** golden burst when the hero levels up or changes form */
  levelUpFx(kind: 'level' | 'transform' = 'level') {
    const h = this.hero;
    fx2(this, kind === 'transform' ? 'fx_transform' : 'fx_levelup', h.x, h.y + 6, h.y + 1);
    const ring = this.add.ellipse(h.x, h.y, 20, 8).setStrokeStyle(2, 0xffd24a, 1).setDepth(h.y + 1);
    this.tweens.add({ targets: ring, scaleX: 3, scaleY: 3, alpha: 0, duration: 700, onComplete: () => ring.destroy() });
    const g = this.add.image(h.x, h.y - 20, 'td_glow').setTint(0xffd24a).setBlendMode(Phaser.BlendModes.ADD).setDepth(99991).setScale(0.3);
    this.tweens.add({ targets: g, scale: 1.2, alpha: 0, duration: 900, onComplete: () => g.destroy() });
    for (let i = 0; i < 14; i++) {
      const sp = this.add.rectangle(h.x + (Math.random() - 0.5) * 24, h.y - Math.random() * 30, 2, 2, 0xffe08a).setDepth(99992);
      this.tweens.add({ targets: sp, y: sp.y - 30 - Math.random() * 20, alpha: 0, duration: 800 + Math.random() * 500, onComplete: () => sp.destroy() });
    }
  }
  arrowG!: Phaser.GameObjects.Graphics; arrowTs: Phaser.GameObjects.Text[] = [];
  /** Guide arrows (director: smaller, and smarter): the tutorial / dungeon target alone; otherwise the nearest gate home
   *  (green) and the nearest map-select gate (gold) — whichever corner you run toward, its gates are the ones shown — and
   *  a roaming boss (red) while one is alive. On screen an arrow bobs above the target; off screen it sits on the screen
   *  edge pointing the way, with the distance. */
  updateGuide(time: number) {
    const g = this.arrowG; g.clear(); for (const t of this.arrowTs) t.setVisible(false);
    if (this.dead || this.selectUi || this.ui?.panels.isOpen) return;
    const h = this.hero, near = (to: number | 'select') => this.portals.filter(p => p.to === to).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
    const tut = this.tutTarget(), dm = this.dungeon && !this.dDone ? this.combat.nearest(9999)[0] : null;
    const list: { x: number; y: number; hy?: number; label: string; col: number }[] = [];
    if (tut) list.push({ x: tut.x, y: tut.y, label: tut.label, col: 0xffd24a });
    else if (dm) list.push({ x: dm.x, y: dm.y, hy: dm.y - headH(this, dm.m.key) * dm.sp.scaleY - 10, label: dm.boss ? `👑 ${dm.m.name}` : dm.m.name, col: 0xff8a5a });
    else if (this.cave && this.caveNext()) { const nx = this.caveNext()!; list.push({ x: nx.x, y: nx.y, label: this.tower ? tr('🗼 ห้องโถง') : nx.s >= this.cave.L ? tr('👑 ห้องบอส') : tr('⚔ ลึกเข้าไปในถ้ำ'), col: 0xffb04a }); }
    else if (!this.townRaid) {
      const sel = near('select'), home = this.stageN ? near(0) : undefined;
      if (home) list.push({ x: home.x, y: home.y, label: '🏠 กลับบ้าน', col: 0x7aff9a });
      if (sel) list.push({ x: sel.x, y: sel.y, label: this.stageN ? '🗺 เลือกแผนที่' : 'ประตูแผนที่', col: 0xffd24a });
      const boss = this.stageN ? this.combat.mons.find(m => m.boss && m.alive) : null;
      if (boss) list.push({ x: boss.x, y: boss.y, hy: boss.y - headH(this, boss.m.key) * boss.sp.scaleY - 10, label: `${boss.wb ? '👹' : '👑'} ${boss.m.name}`, col: 0xff6a5a });   // (hy: above its real head — director 22 Nov: never on the body)
    }
    const cam = this.cameras.main, z = cam.zoom, W = this.scale.width, H = this.scale.height;
    const sz = H / 36, m = sz * 2.4, top = H * 0.2;
    list.slice(0, 3).forEach((o, i) => {
      const t = this.arrowTs[i], sx = (o.x - cam.worldView.x) * z, sy = (((o as { hy?: number }).hy ?? o.y) - cam.worldView.y) * z;
      const dist = Math.round(Math.hypot(o.x - h.x, o.y - h.y) / 16), bob = Math.sin(time / 180 + i) * sz * 0.25;
      if (sx > m && sx < W - m && sy - sz * 4.5 > top && sy < H - m) {   // on screen (below the top bar): a small bouncing arrow over it
        const ax = sx, ay = sy - sz * 3 + bob;
        g.fillStyle(0x0b0f0c, 0.6).fillTriangle(ax - sz * 0.75, ay - sz * 0.5 + 2, ax + sz * 0.75, ay - sz * 0.5 + 2, ax, ay + sz * 0.7 + 2);
        g.fillStyle(o.col, 1).fillTriangle(ax - sz * 0.7, ay - sz * 0.5, ax + sz * 0.7, ay - sz * 0.5, ax, ay + sz * 0.6);
        t.setText(o.label).setPosition(ax, ay - sz * 1.3).setVisible(true); return;
      }
      // off screen: on the screen edge, pointing the way
      const cx = W / 2, cy = H / 2, a = Math.atan2(sy - cy, sx - cx);
      const k = Math.min((W / 2 - m) / Math.max(1e-6, Math.abs(Math.cos(a))), ((Math.sin(a) < 0 ? H / 2 - top : H / 2 - m)) / Math.max(1e-6, Math.abs(Math.sin(a))));
      const ax = cx + Math.cos(a) * (k + bob * 0.6), ay = cy + Math.sin(a) * (k + bob * 0.6);
      const pt = (r: number, da: number) => [ax + Math.cos(a + da) * r, ay + Math.sin(a + da) * r] as const;
      const [x1, y1] = pt(sz, 0), [x2, y2] = pt(sz * 0.8, 2.4), [x3, y3] = pt(sz * 0.8, -2.4);
      g.fillStyle(0x0b0f0c, 0.6).fillCircle(ax, ay, sz * 1.05);
      g.fillStyle(o.col, 1).fillTriangle(x1, y1, x2, y2, x3, y3);
      t.setText(`${o.label} ${dist} ก้าว`);
      const hw = t.width / 2 + 6;
      const lx = Phaser.Math.Clamp(ax - Math.cos(a) * (sz * 1.6 + hw * Math.abs(Math.cos(a))), hw, W - hw), ly = Phaser.Math.Clamp(ay - Math.sin(a) * sz * 1.9, top, H - sz * 1.5);
      t.setPosition(lx, ly).setVisible(true);
    });
  }
  heroKeyNow = '';
  lastLevel = 0;
  // ---------- see-through: trees and buildings in front of the hero turn translucent ----------
  tall: Phaser.GameObjects.Image[] = [];
  faded = new Set<Phaser.GameObjects.Image>();
  fadeT = 0;
  updateOcclusion(time: number) {
    if (time - this.fadeT < 90) return; this.fadeT = time;
    const h = this.hero, hx0 = h.x - 9, hx1 = h.x + 9, hy0 = h.y - 34, hy1 = h.y;
    const now = new Set<Phaser.GameObjects.Image>();
    for (const im of this.tall) {
      if (Math.abs(im.x - h.x) > 160 || im.y - h.y > 260 || im.y <= h.y + 2) continue;   // only things in front (lower on screen) and close
      const w = im.width * im.scaleX, ht = im.height * im.scaleY;
      const l = im.x - w * im.originX, r = l + w, t = im.y - ht * im.originY;
      if (hx1 > l + w * 0.12 && hx0 < r - w * 0.12 && hy1 > t + 4 && hy0 < im.y - 6) now.add(im);
    }
    for (const im of now) if (!this.faded.has(im)) this.tweens.add({ targets: im, alpha: 0.42, duration: 160 });
    for (const im of this.faded) if (!now.has(im) && im.active) this.tweens.add({ targets: im, alpha: 1, duration: 220 });
    this.faded = now;
  }

  // ---------- auto farm: hunt monsters (hunting outfit) or chop/mine (gathering outfit) ----------
  manualT = 0; potT = 0; mpT = 0; autoTipT = 0; potLen = POT_CD; lastHpPot = '';
  /** drink a potion (the button, or by itself): the kind's cooldown, the settings' order; VIP buys a small HP potion
   *  when out. Returns false when nothing was drunk. */
  usePotion(kind: 'hp' | 'mp', manual: boolean) {
    const s = S(), d = derive(s), now = this.time.now, h = this.hero;
    if (raidFlag.on) { if (manual) { sfx.error(); bus.emit(EV.TOAST, '🚫 อีเวนต์มอนบุก: งดใช้ยา (มานาไม่หมดตลอดอีเวนต์)', '#ffb08a'); } return false; }
    if (now < (kind === 'hp' ? this.potT : this.mpT)) return false;
    if (kind === 'hp' ? s.hp >= d.maxHp : s.mp >= d.maxMp) { if (manual) bus.emit(EV.TOAST, kind === 'hp' ? 'HP เต็มแล้ว' : 'MP เต็มแล้ว', '#c8d8c0'); return false; }
    let it = pickPotion(s, kind);
    if (!it && vipActive(s) && potOf(s).vipAuto) {   // VIP: buys one by itself (if chosen)
      // (⚡ director 10 Dec "the auto potions must cover the quick one": a hero drinking quick potions keeps getting them —
      //  past the shop's daily limit the big one instead)
      const want = kind === 'mp' ? [potOf(s).big ? 'mp_potion_l' : 'mp_potion'] : [...(this.lastHpPot === 'hp_potion_x' && potOf(s).big ? ['hp_potion_x'] : []), potOf(s).big ? 'hp_potion_l' : 'hp_potion'];
      if (want.some(id => !refused(act('autoPotion', { id })))) it = pickPotion(s, kind);
    }
    if (!it) { if (manual) { sfx.error(); bus.emit(EV.TOAST, kind === 'hp' ? 'ยา HP หมด — ซื้อที่ร้านค้า' : 'ยา MP หมด — ซื้อที่ร้านค้า', '#ff8a6a'); } return false; }
    const r = act('useItem', { uid: it.uid }) as { heal: number; mana: number } | null; if (!r) return false;
    if (kind === 'hp') { this.potLen = potCdOf(it.id); this.potT = now + this.potLen; this.lastHpPot = it.id; } else this.mpT = now + POT_CD;   // (⚡ the quick potion: a shorter wait)
    this.combat.float(h.x, h.y - 44, kind === 'hp' ? `+${r.heal}` : `+${r.mana} MP`, kind === 'hp' ? '#7aff8a' : '#8fc8ff', 11);
    sfx.click(); bus.emit(EV.STATE_CHANGED);
    return true;
  }
  /** the settings' automatic drinking (battle maps, guild battles) — with or without AUTO fighting */
  buffT = 0;
  potionStep() {
    const s = S(), p = potOf(s);
    if (!this.dead && this.time.now > this.buffT && (p.bBuff || p.bElix)) {   // 🧪 (Hizeds 3 Dec) the chosen tonic / elixir when its buff ran out
      this.buffT = this.time.now + 3000; const it = buffWant(s);
      if (it) { const r = act('useItem', { uid: it.uid }) as { buff?: string; full?: boolean } | null; if (r?.buff && !r.full) { bus.emit(EV.TOAST, `🧪 ${tr('ดื่มอัตโนมัติ')}: ${itemDef(it.id).name}`, '#9fffb0'); bus.emit(EV.STATE_CHANGED); } }
    }
    if (!p.auto || this.dead) return;
    const d = derive(s);
    if (s.hp < d.maxHp * p.hp / 100) this.usePotion('hp', false);
    if (p.mpAuto && (s.mp ?? 0) < d.maxMp * p.mp / 100) this.usePotion('mp', false);
  }
  autoStuck = { x: 0, y: 0, t: 0 };
  autoBad = new Map<object, number>();
  autoTarget: object | null = null;
  /** (player report 28 Nov: "someone else drags the boss away and AUTO turns to another monster") the roaming boss / bounty lord
   *  this hero is fighting: followed wherever it goes on the map until it falls or leaves — loot, golden monsters and the farm
   *  circle wait */
  autoBoss: object | null = null; bossStuck = 0;
  dodgeFor: object | null = null; dodgeSide = 1; kiteSide = 1;
  /** a step away along (ox, oy) turned `ang` radians to `side` (then the other side): the first way with open ground a few
   *  steps ahead — the hero curves round instead of backing into trees / the map edge. [x, y, side used] */
  weave(ox: number, oy: number, side: number, angs: number[]): [number, number, number] | null {
    const h = this.hero;
    for (const sd of [side, -side]) for (const a0 of angs) {
      const a = a0 * sd, c = Math.cos(a), sn = Math.sin(a), ax = ox * c - oy * sn, ay = ox * sn + oy * c;
      if (this.heroCanStand(h.x + ax * 8, h.y + ay * 8) && this.heroCanStand(h.x + ax * 22, h.y + ay * 22)) return [ax, ay, sd];
    }
    for (const sd of [side, -side]) for (const a0 of angs) { const a = a0 * sd, ax = ox * Math.cos(a) - oy * Math.sin(a), ay = ox * Math.sin(a) + oy * Math.cos(a); if (this.heroCanStand(h.x + ax * 8, h.y + ay * 8)) return [ax, ay, sd]; }
    return null;
  }
  /** where AUTO was switched on: the middle of the hunting circle (settings: range) */
  autoHome: { x: number; y: number; n: number } | null = null;
  /** the foe AUTO is swinging at and its HP when the swinging started (a ghost that never loses HP is let go) */
  swingOn: { t: object | null; hp: number; at: number } = { t: null, hp: 0, at: 0 };
  autoRing?: Phaser.GameObjects.Graphics;
  /** 🗺 walk to a spot picked on the big map (round walls by the same path finder AUTO uses) */
  walkTo(x: number, y: number, quiet = false) {
    if (this.dead || this.raid || this.defense || this.warSide) return;
    let gx = x, gy = y;
    if (!this.canStand(gx, gy)) {   // (a wall / water: the nearest spot one can stand on)
      let best: [number, number] | null = null;
      for (let r = 8; r <= 120 && !best; r += 8) for (let a = 0; a < 16 && !best; a++) { const px = x + Math.cos(a / 16 * Math.PI * 2) * r, py = y + Math.sin(a / 16 * Math.PI * 2) * r; if (px > 8 && py > 8 && px < MW - 8 && py < MH - 8 && this.canStand(px, py)) best = [px, py]; }
      if (!best) { bus.emit(EV.TOAST, 'ไปตรงนั้นไม่ได้', '#ff9a6a'); return; }
      [gx, gy] = best;
    }
    if (S().auto) { S().auto = false; abClear(); bus.emit(EV.STATE_CHANGED); }
    this.walkGoal = { x: gx, y: gy, key: {} }; this.path = null;
    this.walkMark ??= this.add.graphics();
    if (!quiet) bus.emit(EV.TOAST, '🚶 กำลังเดินไปจุดที่เลือก — ขยับจอยเพื่อยกเลิก', '#ffe7a0');
  }
  walkStop() { this.walkGoal = null; this.walkMark?.clear(); }
  walkStep(time: number): [number, number] {
    const g = this.walkGoal!, h = this.hero;
    if (Math.hypot(g.x - h.x, g.y - h.y) < 8) { this.walkStop(); return [0, 0]; }
    const st = this.steer(g.key, g.x, g.y, time);
    if (!st) { this.walkStop(); bus.emit(EV.TOAST, 'หาทางไปตรงนั้นไม่เจอ', '#ff9a6a'); return [0, 0]; }
    // the spot: a pulsing ring on the ground
    const p = 6 + Math.sin(time / 160) * 2;
    this.walkMark?.clear().lineStyle(2, 0xffe04a, 0.9).strokeEllipse(g.x, g.y, p * 2.4, p * 1.2).fillStyle(0xffe04a, 0.25).fillEllipse(g.x, g.y, p * 1.2, p * 0.6).setDepth(g.y - 2);
    return st;
  }
  /** ⛈ the storm cloud floating with the hero, the lightning arrow to this map's roaming boss, and a word when one
   *  appears on another map (polled once a minute, only for cloud owners) */
  updatePet(time: number) {
    const s = S(), h = this.hero, want = !!activePet(s) && !this.dead && !this.riding && !activeWing(s);   // (⛈ / 🪽 / mount: one at a time — director)
    if (want && !this.pet) this.pet = new StormCloud(this, h.x, h.y - 30);
    else if (!want && this.pet) { this.pet.destroy(); this.pet = undefined; }
    const vis = h.visible || !!this.riding, top = this.riding ? this.riding.headY() : h.y - headH(this, this.F.key) * h.scaleY;
    this.pet?.update(h.x, h.y, this.dir, time, vis, top - (this.fightMap() ? 6 : 1));   // (above the name tag)
    // 🦊 the season fox trotting behind (goes with wings / a mount / the cloud: it walks at the feet)
    { const fw = activeFox(s) && !this.dead;
      if (fw && !this.fox) this.fox = new FoxPet(this, h.x, h.y); else if (!fw && this.fox) { this.fox.destroy(); this.fox = undefined; }
      this.fox?.update(h.x, h.y, this.dir, vis);
      this.foxWork(time); }
    // 🐍 the gift snake slithering behind (one pet at the feet: the fox or the snake)
    { const sw = activeSnake(s) && !this.dead;
      if (sw && !this.snake) this.snake = new FoxPet(this, h.x, h.y, false, 'snake'); else if (!sw && this.snake) { this.snake.destroy(); this.snake = undefined; }
      this.snake?.update(h.x, h.y, this.dir, vis); }
    // 🧚 the invite fairy flying at the shoulder (goes with anything: it flies)
    { const fw = activeFairy(s) && !this.dead;
      if (fw && !this.fairy) this.fairy = new FoxPet(this, h.x, h.y, true, 'fairy'); else if (!fw && this.fairy) { this.fairy.destroy(); this.fairy = undefined; }
      this.fairy?.update(h.x, h.y, this.dir, vis); }
    // 🐙 the team shop's baby squid floating at the other shoulder
    { const sw = activeSquidPet(s) && !this.dead;
      if (sw && !this.squidPet) this.squidPet = new FoxPet(this, h.x, h.y, true, 'squid'); else if (!sw && this.squidPet) { this.squidPet.destroy(); this.squidPet = undefined; }
      this.squidPet?.update(h.x, h.y, this.dir, vis); }
    // the guide: an arrow of lightning round the hero pointing at the boss (hidden once it is on screen nearby)
    const wb = want && this.stageN ? this.combat.wbAt : null, boss = wb ? this.combat.mons.find(m => m.sid === wb.sid && m.alive) : undefined;
    const bx = boss?.x ?? wb?.x ?? 0, by = boss?.y ?? wb?.y ?? 0, dist = wb ? Math.hypot(bx - h.x, by - h.y) : 0;
    if (!wb || dist < 70) { this.guide?.clear(); this.guideTx?.setVisible(false); }
    else {
      this.guide ??= this.add.graphics().setDepth(99980);
      this.guideTx ??= this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontSize: '8px', color: '#fff27a', stroke: '#1a1430', strokeThickness: 3, resolution: 6 }).setOrigin(0.5).setDepth(99981);
      const a = Math.atan2(by - h.y, bx - h.x), r = 36, cx = h.x + Math.cos(a) * r, cy = h.y - 12 + Math.sin(a) * r, pulse = 0.65 + Math.sin(time / 120) * 0.35;
      const g = this.guide.clear(), Z = 1.7, px = (d: number, o: number) => [cx + Math.cos(a) * d * Z - Math.sin(a) * o * Z, cy + Math.sin(a) * d * Z + Math.cos(a) * o * Z] as const;   // (Z: the arrow's size)
      g.lineStyle(6, 0xfff27a, 0.3 * pulse); g.beginPath(); g.moveTo(...px(-9, 0)); g.lineTo(...px(-3, 3)); g.lineTo(...px(1, -2)); g.lineTo(...px(8, 0)); g.strokePath();
      g.lineStyle(2, 0xfff8c0, pulse); g.beginPath(); g.moveTo(...px(-9, 0)); g.lineTo(...px(-3, 3)); g.lineTo(...px(1, -2)); g.lineTo(...px(8, 0)); g.strokePath();
      g.fillStyle(0xfff27a, pulse); g.fillTriangle(...px(12, 0), ...px(6, -4), ...px(6, 4));
      this.guideTx.setText(`⚡ ${wb.name} ${Math.round(dist / 16)}m`).setPosition(Math.round(h.x + Math.cos(a) * (r + 26)), Math.round(h.y - 12 + Math.sin(a) * (r + 18))).setVisible(true);
    }
    if (want && time > bossPoll.next) {
      bossPoll.next = time + 60000;
      fetch(SERVER + '/bosses').then(r => r.json()).then((j: { list: { n: number; name: string; left: number }[] }) => {
        for (const b of j.list ?? []) {
          const k = `${b.n}:${b.name}:${Math.round((Date.now() + b.left) / 60000)}`; if (bossPoll.seen.has(k)) continue; bossPoll.seen.add(k);
          if (b.n !== this.stageN) bus.emit(EV.TOAST, `⚡ เมฆพายุสัมผัสได้! บอส ${b.name} อยู่ที่ ${mapName(b.n)} (อีก ~${Math.max(1, Math.round(b.left / 60000))} นาที)`, '#fff27a');
        }
      }).catch(() => undefined);
    }
  }
  /** 📦 what a building made, waiting on its roof: the resource's picture, big, in a glowing ring that pulses and bobs */
  readyBubble(x: number, y: number, res: string) {
    const icon = res === 'gold' ? 'ui_res0' : res === 'wood' ? 'ui_res1' : res === 'stone' ? 'ui_res2' : 'ui_res3';
    const bub = this.add.container(x, y).setDepth(99990), col = res === 'gold' ? 0xffd84a : res === 'wood' ? 0xd8a060 : res === 'stone' ? 0xc8d0e0 : 0xff9a7a;
    const glow = this.add.image(0, 0, 'td_glow').setTint(col).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7); glow.setScale(46 / Math.max(1, glow.width));
    const ring = this.add.circle(0, 0, 14, 0x1a120c, 0.85).setStrokeStyle(2, col);
    const im = this.textures.exists(icon) ? this.add.image(0, 0, icon) : null; if (im) im.setScale(20 / Math.max(im.width, im.height));
    const tx = im ? null : this.add.text(0, 0, res === 'gold' ? '💰' : res === 'wood' ? '🪵' : res === 'stone' ? '🪨' : '🍖', { fontSize: '14px', resolution: 8 }).setOrigin(0.5);
    const arrow = this.add.text(0, 19, '▼', { fontFamily: 'sans-serif', fontSize: '9px', color: '#ffffff', stroke: '#1a120c', strokeThickness: 3, resolution: 6 }).setOrigin(0.5, 0);
    bub.add([glow, ring, ...(im ? [im] : []), ...(tx ? [tx] : []), arrow]);
    this.tweens.add({ targets: bub, y: y - 5, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: glow, alpha: { from: 0.4, to: 0.9 }, scale: { from: glow.scale * 0.85, to: glow.scale * 1.15 }, duration: 700, yoyo: true, repeat: -1 });
    return bub;
  }
  /** 🎉 taken from a building: a clear pop-up — the picture and "+N" with its name, bouncing in, then floating away */
  collectPop(x: number, y: number, res: string, amount: number) {
    sfx.coin();
    const icon = res === 'gold' ? 'ui_res0' : res === 'wood' ? 'ui_res1' : res === 'stone' ? 'ui_res2' : 'ui_res3';
    const c = this.add.container(x, y).setDepth(99995).setScale(0.3);
    const bg = this.add.rectangle(0, 0, 120, 30, 0x1a120c, 0.88).setStrokeStyle(2, 0xffd84a);
    const im = this.textures.exists(icon) ? this.add.image(-40, 0, icon) : null; if (im) im.setScale(22 / Math.max(im.width, im.height));
    const t = this.add.text(im ? 8 : 0, 0, `รับแล้ว +${amount.toLocaleString()} ${RES_NAMES[res as keyof typeof RES_NAMES] ?? ''}`, { fontFamily: 'sans-serif', fontSize: '11px', fontStyle: 'bold', color: '#9fffb0', stroke: '#0b0f0c', strokeThickness: 3, resolution: 6 }).setOrigin(0.5);
    bg.width = Math.max(110, t.width + (im ? 52 : 24)); if (im) im.x = -bg.width / 2 + 16;
    c.add([bg, ...(im ? [im] : []), t]);
    this.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, y: y - 34, alpha: 0, delay: 1300, duration: 600, onComplete: () => c.destroy() });
    bus.emit(EV.TOAST, `📦 รับแล้ว +${amount.toLocaleString()} ${RES_NAMES[res as keyof typeof RES_NAMES] ?? ''}`, '#9fffb0');
  }
  /** 🏠 "my house" (director 22 Nov: some players can't find their own house): in the home village / the guild village a
   *  small arrow round the hero points at it with its distance while it is away, and a bobbing tag sits over it */
  updateHomeArrow(time: number) {
    const h = this.hero; let P: { x: number; y: number } | null = null, top = 0;
    if (this.inside < 0 && !this.stageN && !this.gv) { P = PLOTS[HOME_PLOT]; const b = buildingAt(S(), PLOT_OF[HOME_PLOT] ?? HOME_PLOT); top = b && b.level > 0 ? 118 : 70; }
    else if (this.inside < 0 && this.gv) { const m = meOf(S()); if (m && m.house >= 0) { P = GV.PLOTS[GV.housePlot(m.house)]; top = (m.houseLv ?? 0) > 0 ? 118 : 70; } }
    if (!P || this.dead) { this.homeArr?.clear(); this.homeTx?.setVisible(false); this.homeTag?.setVisible(false); return; }
    const st = { fontFamily: 'sans-serif', fontSize: '8px', color: '#9fffb0', stroke: '#0b1a10', strokeThickness: 3, resolution: 6 };
    this.homeTag ??= this.add.text(0, 0, '▼ 🏠 บ้านฉัน', st).setOrigin(0.5, 1);
    this.homeTag.setPosition(Math.round(P.x), Math.round(P.y - top + Math.sin(time / 260) * 2.5)).setDepth(P.y + 500).setVisible(true);
    const dist = Math.hypot(P.x - h.x, P.y - h.y), cam = this.cameras.main.worldView, onScreen = cam.contains(P.x, P.y - top / 2);
    if (onScreen || dist < 140) { this.homeArr?.clear(); this.homeTx?.setVisible(false); return; }
    this.homeArr ??= this.add.graphics().setDepth(99978);
    this.homeTx ??= this.add.text(0, 0, '', st).setOrigin(0.5).setDepth(99979);
    const a = Math.atan2(P.y - h.y, P.x - h.x), r = 26, cx = h.x + Math.cos(a) * r, cy = h.y - 12 + Math.sin(a) * r, pl = 0.7 + Math.sin(time / 150) * 0.3;
    const q = (d: number, o: number) => [cx + Math.cos(a) * d - Math.sin(a) * o, cy + Math.sin(a) * d + Math.cos(a) * o] as const;
    this.homeArr.clear().fillStyle(0x0b1a10, 0.5 * pl).fillTriangle(...q(9, 0), ...q(-2, -6), ...q(-2, 6)).fillStyle(0x9fffb0, pl).fillTriangle(...q(7, 0), ...q(-1, -4), ...q(-1, 4));
    this.homeTx.setText(`🏠 บ้านฉัน ${Math.round(dist / 16)}m`).setPosition(Math.round(h.x + Math.cos(a) * (r + 22)), Math.round(h.y - 12 + Math.sin(a) * (r + 12))).setVisible(true);
  }
  /** 🦊 the fox's work (systems/foxPet.ts): 🍖 brings back meat now and then on a monster map (the server counts it) and
   *  👃 yips and points at a golden monster / the roaming boss nearby. (🐾 fetching drops: tdCombat foxFetch) */
  foxWork(time: number) {
    const f = this.fox, h = this.hero, s = S();
    // 🍖 hunt
    if (f?.idle && !this.dead && ((this.stageN >= 1 && this.stageN <= STAGES.length) || this.wild) && time > this.foxHuntAt) {   // (🌿 the Deepwild too: better there)
      const st = foxHuntState(s, Date.now()), wait = st.t + foxWait(this.stageN) - Date.now();
      if (st.n >= FOX_HUNT_DAY) this.foxHuntAt = time + 600000;
      else if (wait > 0) this.foxHuntAt = time + Math.min(wait, 60000);
      else {
        this.foxHuntAt = time + 30000;
        let px = h.x, py = h.y;
        for (let k = 0; k < 10; k++) { const a = Math.random() * Math.PI * 2, x = h.x + Math.cos(a) * 140, y = h.y + Math.sin(a) * 100; if (!this.canStand || this.canStand(x, y)) { px = x; py = y; break; } }
        let meat: Phaser.GameObjects.Text | undefined;
        f.errand(px, py, () => (meat = this.add.text(px, py, '🍖', { fontSize: '10px', resolution: 4 }).setOrigin(0.5)), () => {
          meat?.destroy();
          const done = (r: ReturnType<typeof act<'foxHunt'>>) => {
            if (refused(r)) { this.foxHuntAt = this.time.now + (r.refused === 'day' ? 600000 : 20000); return; }
            this.foxHuntAt = this.time.now + foxWait(this.stageN); sfx.pickup();
            this.combat.float(h.x, h.y - 52, `🦊 คาบเนื้อมาให้ +${r.food} 🍖`, '#ffc48a', 8); bus.emit(EV.STATE_CHANGED);
          };
          if (isOnline()) actServer('foxHunt', {}).then(done); else done(act('foxHunt', {}));
        }, () => meat?.destroy());
      }
    }
    // 👃 sniff: once per golden monster / roaming boss, when it is near but not right here
    if (f && this.fightMap() && time > this.foxSniffT) {
      this.foxSniffT = time + 1000;
      const m = this.combat.mons.find(q => q.alive && (q.elite || q.wb) && !this.foxSniffed.has(q.sid) && Math.hypot(q.x - h.x, q.y - h.y) < 700 && Math.hypot(q.x - h.x, q.y - h.y) > 120);
      if (m) {
        this.foxSniffed.add(m.sid); f.yip('!'); sfx.pickup();
        const what = m.wb ? `บอส ${m.m.name}` : 'มอนทอง';
        this.foxPoint = { sid: m.sid, until: time + 6000, what };
        bus.emit(EV.TOAST, `🦊 จิ้งจอกได้กลิ่น${what}อยู่ใกล้ ๆ!`, '#ffe27a');
      }
    }
    // the paw arrow round the hero, pointing at what it smelled
    const p = this.foxPoint, tg = p && time < p.until ? this.combat.mons.find(q => q.sid === p.sid && q.alive) : undefined;
    if (!tg || !f) { this.foxPoint = tg ? p : null; this.foxArrow?.clear(); this.foxArrowTx?.setVisible(false); return; }
    this.foxArrow ??= this.add.graphics().setDepth(99979);
    this.foxArrowTx ??= this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontSize: '8px', color: '#ffe27a', stroke: '#1a1430', strokeThickness: 3, resolution: 6 }).setOrigin(0.5).setDepth(99981);
    const a = Math.atan2(tg.y - h.y, tg.x - h.x), r = 30, cx = h.x + Math.cos(a) * r, cy = h.y - 10 + Math.sin(a) * r, pl = 0.6 + Math.sin(time / 110) * 0.4;
    const g = this.foxArrow.clear(), q = (d: number, o: number) => [cx + Math.cos(a) * d - Math.sin(a) * o, cy + Math.sin(a) * d + Math.cos(a) * o] as const;
    g.fillStyle(0x8fd8ff, 0.35 * pl).fillCircle(cx, cy, 7); g.fillStyle(0xffe27a, pl).fillTriangle(...q(9, 0), ...q(1, -5), ...q(1, 5));
    this.foxArrowTx.setText(`🐾 ${p!.what} ${Math.round(Math.hypot(tg.x - h.x, tg.y - h.y) / 16)}m`).setPosition(Math.round(h.x + Math.cos(a) * (r + 24)), Math.round(h.y - 10 + Math.sin(a) * (r + 14))).setVisible(true);
  }
  /** the VIP aura (director: a thin aura hugging the hero's outline, not a bonfire): a glow traced around the hero's own
   *  picture that pulses like breathing energy, and thin flame streaks rising off the body. Colour by VIP card (premium.ts). */
  /** 💎 the worn gacha skin's look (src/world/skinFx.ts): outline glow, flames, smoke, footprints, the plate */
  skinFx?: SkinFx; skinFxLoaded = '';
  updateSkinFx() {
    const h = this.hero, key = this.F.key, def = key.startsWith('sk_') ? SKIN_BY_ID[key] : undefined, on = (this.riding ? this.riding.rider : h) as Phaser.GameObjects.Sprite;
    if (this.skinFx && (this.skinFx.def !== def || this.skinFx.sp !== on)) { this.skinFx.destroy(); this.skinFx = undefined; }
    on.setScale(def ? SKIN_SCALE : 1);   // (a skin's bigger canvas shown at hero height)
    if (!def) return;
    if (this.skinFxLoaded !== def.id) { this.skinFxLoaded = def.id; preloadSkinFx(this, def.id); }   // (💎 its skill effects, only now)
    if (!this.skinFx) { this.aura && (this.aura.on.preFX?.remove(this.aura.glow), this.aura.fire.destroy(), this.aura = undefined); this.skinFx = new SkinFx(this, def, on, 40); }
    this.skinFx.update(h.x, h.y, h.depth, h.visible && !this.dead);
  }
  updateAura() {
    const s = S(), tier = this.fAura || this.skinFx ? 0 : auraOf(s, vipTier(s)), want = tier ? String(tier) : undefined;   // (💎 a skin's own outline replaces the VIP one)   // colour by VIP card (or the 30-day storm aura) — none under a fashion aura (💫 one look at a time)
    const target = (this.riding ? this.riding.rider : this.hero) as Phaser.GameObjects.Sprite;
    if (this.aura && (this.aura.key !== want || this.aura.on !== target)) { this.aura.on.preFX?.remove(this.aura.glow); this.aura.fire.destroy(); this.aura = undefined; }
    if (!want || !VIP_AURA[tier]) return;
    if (!this.aura) {
      if (!target.preFX) return;   // (canvas renderer: no glow)
      if (!this.textures.exists('aura_streak')) {   // a thin flame streak: bright core fading up
        const c = document.createElement('canvas'); c.width = 3; c.height = 10; const k = c.getContext('2d')!;
        const gr = k.createLinearGradient(0, 10, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        k.fillStyle = gr; k.fillRect(1, 0, 1, 10); k.globalAlpha = 0.5; k.fillRect(0, 3, 3, 7); this.textures.addCanvas('aura_streak', c);
      }
      const { col, tints } = VIP_AURA[tier];
      const glow = target.preFX.addGlow(col, 1.6, 0, false, 0.1, 4);
      // thin streaks leave the body's outline (an ellipse edge round the hero), not the whole body
      const fire = this.add.particles(0, 0, 'aura_streak', {
        emitZone: { type: 'edge', source: new Phaser.Geom.Ellipse(0, -15, 20, 30), quantity: 36 } as never,
        speedY: { min: -38, max: -20 }, speedX: { min: -3, max: 3 },
        lifespan: { min: 180, max: 320 }, scaleX: { start: 0.8, end: 0.4 }, scaleY: { start: 1, end: 0.2 }, alpha: { start: 0.7, end: 0 },
        tint: tints, frequency: 40, blendMode: Phaser.BlendModes.ADD,
      });
      this.aura = { key: want, on: target, glow, fire };
    }
    const h = this.hero, t = this.time.now;
    this.aura.glow.outerStrength = 1.5 + Math.sin(t / 90) * 0.5 + Math.sin(t / 37) * 0.3;   // flickering, like living energy
    const vis = h.visible || !!this.riding;
    this.aura.fire.setPosition(Math.round(target.x), Math.round(this.riding ? target.y : h.y)).setDepth((this.riding ? target.depth : h.y) + 0.5).setVisible(vis);
    this.aura.fire.emitting = vis;
  }
  /** Deepwild auto farm session: the order and what has come in since it started */
  farmJob: object | null = null;
  farm: { goal: FarmGoal; got: FarmGoal; base: { wood: number; stone: number; food: number } } | null = null;
  startFarm() {
    const s = S(), goal = farmGoal(s);
    if (!vipActive(s)) return;
    if (farmDone(goal)) { bus.emit(EV.TOAST, 'เลือกของที่จะฟาร์มอย่างน้อย 1 อย่าง', '#ff8a6a'); return; }
    this.farm = { goal, got: { wood: 0, stone: 0, ore: 0, food: 0 }, base: { wood: s.res.wood, stone: s.res.stone, food: s.res.food } };
    s.auto = true; this.autoBad.clear(); saveGame(s);
    bus.emit(EV.TOAST, `🌿 เริ่มฟาร์มออโต้: ${FARM_KEYS.filter(k => goal[k]).map(k => `${FARM_NAMES[k]} ${farmAmt(goal[k])}`).join(' • ')}`, '#9fffb0');
    bus.emit(EV.STATE_CHANGED);
  }
  stopFarm(why: string) {
    const s = S(), f = this.farm; s.auto = false; this.farm = null; this.autoBad.clear(); saveGame(s);
    const got = f ? FARM_KEYS.filter(k => f.got[k] > 0).map(k => `${FARM_NAMES[k]} +${f.got[k]}`).join(' • ') : '';
    bus.emit(EV.TOAST, got ? `${why} — ได้ ${got}` : why, '#ffd8a0'); bus.emit(EV.STATE_CHANGED);
  }
  /** the farm's next job in the Deepwild: the nearest tree / rock / ore vein / animal still wanted */
  farmStep(time: number): [number, number] {
    const s = S(), f = this.farm!, h = this.hero;
    f.got.wood = Math.max(f.got.wood, s.res.wood - f.base.wood); f.got.stone = Math.max(f.got.stone, s.res.stone - f.base.stone); f.got.food = Math.max(f.got.food, s.res.food - f.base.food);
    // ⚡ out of energy: that part is done (a dead animal gives no meat once the hunting energy is gone — it hunted forever;
    //  ∞ runs until here — llSJllSJ 30 Nov)
    const why: string[] = [];
    if (energyLeft(s) <= 0 && (['wood', 'stone', 'ore'] as const).some(k => f.goal[k] > f.got[k])) { for (const k of ['wood', 'stone', 'ore'] as const) f.goal[k] = f.got[k]; why.push('⚡ แรงเก็บของหมด'); }
    if (huntLeft(s) <= 0 && f.goal.food > f.got.food) { f.goal.food = f.got.food; why.push('⚡ แรงล่าหมด'); }
    const left = farmLeft(f.goal, f.got);
    if (farmDone(left)) { sfx.levelUp(); this.stopFarm(why.length ? `${why.join(' • ')} — หยุดฟาร์มออโต้ (ฟื้นแรง: นอนเตียงบ้าน / ยาฟื้นแรง)` : '✔ ฟาร์มครบตามที่สั่งแล้ว'); return [0, 0]; }
    if (why.length) bus.emit(EV.TOAST, `${why.join(' • ')} — ฟาร์มอย่างอื่นต่อ`, '#ffd8a0');
    const cap = resCap(s), now = this.time.now, bad = (o: object) => (this.autoBad.get(o) ?? 0) > time;
    for (const k of ['wood', 'stone', 'food'] as const) if (left[k] > 0 && s.res[k] >= cap) { f.goal[k] = f.got[k]; bus.emit(EV.TOAST, `📦 คลัง${FARM_NAMES[k]}เต็ม — ข้ามไป`, '#ffd8a0'); }
    type T = { x: number; y: number; reach: number; obj: object };
    const cands: T[] = [];
    for (const n of this.nodes) {
      if (n.until > now || bad(n)) continue;
      // (player report 16 Nov: "stone only" did nothing — in the Deepwild every rock is an ore vein, and a vein gives stone too)
      const want = n.kind === 'wood' ? left.wood > 0 : n.vein ? (left.ore > 0 || (left.stone > 0 && !n.vein.rare && !n.vein.gold)) && s.level >= n.vein.req : left.stone > 0;
      if (want) cands.push({ x: n.x, y: n.y, reach: 26, obj: n });
    }
    if (left.food > 0) for (const m of this.combat.alive()) if (m.animal && !bad(m)) cands.push({ x: m.x, y: m.y, reach: 26 + m.m.size * 0.25, obj: m });   // (1 Dec: the swing lands within 30 + size/4 — AUTO stopped 10 px short and ran on into walls)
    // player report: hunting an animal, the hero walked past a tree and went to chop it, leaving the animal half dead —
    // keep the job picked until it is done (felled / mined out / killed) or no longer wanted
    const t = cands.find(q => q.obj === this.farmJob) ?? cands.reduce<T | null>((b, q) => !b || Math.hypot(q.x - h.x, q.y - h.y) < Math.hypot(b.x - h.x, b.y - h.y) ? q : b, null);
    this.farmJob = t?.obj ?? null;
    if (!t) return [0, 0];
    const isAnimal = !(this.nodes as object[]).includes(t.obj);
    if (s.outfit !== 'gather' && !isAnimal) s.outfit = 'gather';
    const dx = t.x - h.x, dy = t.y - h.y, dist = Math.hypot(dx, dy * (isAnimal ? 1 : 1.3));
    if (dist <= t.reach) { this.dir = (Math.round((Math.PI / 2 - Math.atan2(dy, dx)) / (Math.PI / 4)) % 8 + 8) % 8; this.path = null; this.attack(isAnimal); return [0, 0]; }
    return this.steer(t.obj, t.x, t.y, time) ?? [0, 0];
  }
  toggleAuto() {
    if (this.pkAuto) { this.pkAuto = false; bus.emit('fpk:pkauto', false); }   // (🩸 one AUTO at a time)
    const s = S();
    if (isArena(this.stageN) && !(isRelax(this.stageN) && !RELAX_PVP) && !s.auto) { sfx.error(); bus.emit(EV.TOAST, '👑 วิหารทองคำห้ามใช้ออโต้ — สู้ด้วยมือเท่านั้น', '#ffb08a'); return; }   // (director 29 Nov: no AUTO in the PvP event)
    if (this.wild && !s.auto) {   // the Deepwild: VIP only (director) — choose what to gather first
      if (!vipActive(s)) { sfx.error(); bus.emit(EV.TOAST, '👑 ฟาร์มทรัพยากรออโต้ เฉพาะ VIP — ผู้เล่นทั่วไปเก็บเองด้วยมือ', '#ffd84a'); return; }
      this.ui?.panels.open('farm'); return;
    }
    if (this.wild && s.auto) { this.stopFarm('⏹ หยุดฟาร์มออโต้'); return; }
    s.auto = !s.auto; this.autoBad.clear(); saveGame(s); if (!s.auto) abClear();
    this.autoHome = s.auto ? { x: this.hero.x, y: this.hero.y, n: this.stageN } : null;   // (the hunting circle's middle — AUTO settings)
    this.autoTarget = null; this.autoBoss = null; this.bossFight = null; this.path = null;   // (player report 14 Dec: AUTO off → walk to a new spot → on: it ran back across the map to the old target — start fresh from here)
    // director: auto fights monsters and guild battles (each player chooses: watch their hero fight, or play by hand);
    // gathering in the Deepwild is always by hand
    const battle = !!this.raid || !!this.defense;
    bus.emit(EV.TOAST, s.auto ? (battle ? 'ออโต้: ฮีโร่สู้เอง — นั่งดูได้เลย (กดเดิน/ตีเมื่อไหร่ก็ควบคุมเองทันที)' : !this.stageN || this.wild ? 'ออโต้เปิดแล้ว — ทำงานในแผนที่มอน/ดันเจี้ยน และสงคราม/ปล้น/ป้องกันหมู่บ้าน (ป่าดงดิบต้องเก็บเอง)' : 'ออโต้: ตีมอนเอง') : 'ปิดออโต้ — ควบคุมเอง', s.auto ? '#9fffb0' : '#e8c872');
    bus.emit(EV.STATE_CHANGED);
  }
  /** returns the direction to walk this frame (or 0,0) and attacks / casts / gathers when in reach */
  followMapT = 0; followNoteT = 0;
  /** 👣 following a party friend (net/party.ts follow): on another map — go there (if the level allows); here — walk after them,
   *  a little behind; close enough — null (AUTO fights around them, or the hero stands) */
  followStep(time: number): [number, number] | null {
    const m = party.p?.members.find(q => q.id === follow.id), s = S();
    if (!m) { setFollow(''); bus.emit(EV.TOAST, '👣 เลิกเดินตาม — เพื่อนไม่อยู่ในปาร์ตี้แล้ว', '#ffd8a0'); return null; }
    const base = (r: string) => r.replace(/-\d+$/, '');
    if (base(m.room) !== base(myRoom())) {
      if (time < this.followMapT) return null;
      this.followMapT = time + 4000;
      const st = roomStage(m.room), busy = this.dungeon || this.raid || this.defense || this.townRaid || this.warSide || isPvp(this.stageN);
      if (st && st <= STAGES.length && st !== this.stageN && !busy) {
        const all = !!(s as unknown as { tdUnlockAll?: boolean }).tdUnlockAll;
        if (!all && s.level < STAGES[st - 1].req) { setFollow(''); bus.emit(EV.TOAST, `👣 ${m.name} ไป ${mapName(st)} — เลเวลยังไม่ถึง (ต้อง Lv${STAGES[st - 1].req}) เลิกเดินตาม`, '#ff8a6a'); return null; }
        bus.emit(EV.TOAST, `👣 ตาม ${m.name} ไป ${mapName(st)}`, '#9fffb0'); this.enterStage(st); return null;
      }
      if (time > this.followNoteT) { this.followNoteT = time + 30000; bus.emit(EV.TOAST, `👣 ${m.name} อยู่ที่ ${roomLabel(m.room)} — รอเพื่อนกลับมาแผนที่มอน`, '#ffd8a0'); }
      return null;
    }
    const o = this.link?.others.get(follow.id); if (!o) return null;
    const h = this.hero, d = Math.hypot(o.x - h.x, o.y - h.y);
    if (d > (s.auto ? 170 : 46)) { const st = this.steer(o, o.x, o.y + 14, time); this.autoBad.delete(o); return st; }   // (a friend is never "unreachable" for long: plan again next time)
    if (!s.auto && this.autoTarget === o) this.autoTarget = null;
    if (s.auto) this.autoHome = { x: o.x, y: o.y, n: this.stageN };   // (AUTO's farm circle goes with the friend)
    return null;
  }
  autoStep(time: number): [number, number] {   // (AUTO_LOOT_R: how far AUTO walks for loot)
    const s = S(), h = this.hero, d = derive(s);
    const bad = (o: object) => (this.autoBad.get(o) ?? 0) > time;
    const near = <T extends { x: number; y: number }>(list: T[]) => list.reduce<T | null>((b, q) => !b || Math.hypot(q.x - h.x, q.y - h.y) < Math.hypot(b.x - h.x, b.y - h.y) ? q : b, null);
    let tx: number, ty: number, reach: number, target: object;
    const ranged = isRangedHero(S(), this.F.key);
    if (this.raid || this.defense) {   // guild battles: guards near the hero first, then the nearest building (enemy village) / raider (home)
      const f = this.battleFoe(ranged, bad); if (!f) return [0, 0];
      if (f.d < 150) for (let i = 0; i < 4; i++) {
        const id = currentSkills(s)[i], sk = id ? SKILL_BY_ID[id] : null;
        if (!sk || (this.skillReady[id] ?? 0) > this.time.now || (s.mp ?? 0) < sk.mp) continue;
        if (sk.kind === 'heal' && s.hp > d.maxHp * 0.6) continue;
        if (sk.kind === 'shield' && s.hp > d.maxHp * 0.85) continue;
        if (sk.kind !== 'heal' && sk.kind !== 'shield' && sk.kind !== 'buff' && f.d > (sk.kind === 'shot' || sk.kind === 'pierce' || sk.kind === 'rain' ? 150 : 60)) continue;
        this.byAuto = true; try { this.castSkill(i); } finally { this.byAuto = false; } return [0, 0];
      }
      tx = f.x; ty = f.y; reach = f.reach; target = f.obj;
    } else {
      if (this.wild) { if (this.farm && vipActive(s)) return this.farmStep(time); if (this.farm) this.stopFarm('👑 VIP หมดอายุ — หยุดฟาร์มออโต้'); s.auto = false; return [0, 0]; }
      if (!this.stageN || this.wild) { if (time > this.autoTipT) { this.autoTipT = time + 15000; bus.emit(EV.TOAST, 'ออโต้ทำงานเฉพาะแผนที่มอน/ดันเจี้ยน — ป่าดงดิบต้องเก็บเอง', '#e8c872'); } return [0, 0]; }
      if (this.stageN <= 50 && time > this.abT) { this.abT = time + 15000; abNote(this.stageN, s.name ?? ''); }   // (▶ the comeback note: systems/autoBack.ts)
      // ⚔ MMO-style AUTO (player feedback 14 Nov) — the player's own settings for a VIP, the plain defaults for others (director)
      if (!this.autoHome || this.autoHome.n !== this.stageN) this.autoHome = { x: h.x, y: h.y, n: this.stageN };   // (AUTO already on when the map was entered)
      // (Baby 2 Dec: "every tower boss floor, AUTO won't hit the boss — I hit it by hand") the tower / dungeon must be cleared:
      //  "don't hit bosses / golden ones", the farm circle and "don't steal" do not count there
      const ao0 = autoOf(s, vipActive(s)), ao = this.combat.dungeon ? { ...ao0, aBoss: ao0.aBoss === 'skip' ? 'all' as const : ao0.aBoss, aElite: ao0.aElite === 'skip' ? 'all' as const : ao0.aElite, aRange: 0, aKs: false } : ao0, home = this.autoHome, inR = (q: { x: number; y: number }) => !ao.aRange || !home || Math.hypot(q.x - home.x, q.y - home.y) <= ao.aRange;
      // bag full / out of HP potions: as chosen (fight on, stop, or walk home)
      const full = s.inventory.length >= invSize(s), noPot = potCount(s, 'hp') === 0 && !(potOf(s).vipAuto && vipActive(s));
      const quit = (why: string, how: 'stop' | 'home') => { s.auto = false; abClear(); saveGame(s); bus.emit(EV.STATE_CHANGED); bus.emit(EV.TOAST, why, '#ffd8a0'); if (how === 'home') this.navHome(); return [0, 0] as [number, number]; };
      if (full && ao.aBag !== 'fight') return quit(ao.aBag === 'home' ? '🎒 กระเป๋าเต็ม — ออโต้พาเดินกลับหมู่บ้าน' : '🎒 กระเป๋าเต็ม — หยุดออโต้', ao.aBag);
      if (noPot && ao.aNoPot === 'home') return quit('🧪 ยา HP หมด — ออโต้พาเดินกลับหมู่บ้าน', 'home');
      // pick up loot lying close by before the next fight
      const all0 = this.combat.alive(); if (this.autoBoss && (!all0.includes(this.autoBoss as never) || ao.aBoss === 'skip')) this.autoBoss = null;
      const lt = !ao.aLoot || full || this.autoBoss ? null : near(this.combat.ground.filter(g => g.landed && !g.busy && !g.skip && g.retryT <= this.time.now && !bad(g) && Math.hypot(g.x - h.x, g.y - h.y) < AUTO_LOOT_R && inR(g)));   // (never walk to loot the VIP setting leaves on the ground: it went back and forth)   // (Tom / BaNaNa 2 Dec: "drops left on the ground" — a ranged hero kills from ~150 away, the leap-back shot takes it further: 260 left them behind)
      if (lt) { const st = this.steer(lt, lt.x, lt.y, time); if (st) return st; }
      const big = (q: { boss: boolean; elite: boolean; wb?: boolean }) => q.boss || q.elite || !!q.wb;
      // (player report 24 Nov: "hitting the roaming boss, auto turns to a golden monster") a roaming boss is everyone's fight:
      //  "don't steal" never counts there (others hitting it made it drop out of the list), and the hero stays on it while it
      //  lives even when it wanders out of the farm circle
      // (player report 26 Nov: "boss first, yet it hits normal monsters with the boss right there") a roaming / world boss close by
      //  counts even outside the farm circle when bosses come first
      const ok = (q: (typeof all)[number]) => q === this.autoBoss || !bad(q) && (inR(q) || (q === this.autoTarget && !!q.wb) || ((!!q.wb || !!q.bounty) && ao.aBoss !== 'skip' && Math.hypot(q.x - h.x, q.y - h.y) < (ao.aBoss === 'first' ? 500 : WB_NEAR))) && !(ao.aBoss === 'skip' && (q.boss || !!q.wb)) && !(ao.aElite === 'skip' && q.elite && !q.boss && !q.wb) && !(ao.aKs && q.tgt && !q.wb);   // (tgt: another player is fighting it)
      const all = this.combat.alive(), alive = all.filter(ok);
      // (players 27 Nov: "AUTO leaves the boss for a golden monster until the boss runs off") a roaming / world boss comes
      //  before golden monsters, and once the hero fights it, it stays on it
      // (BaNaNa 1 Dec: "elite + boss first: hitting the boss, it runs off to a far elite now and then") a boss still alive close by
      //  keeps AUTO here: when the boss is let go for a moment (a dodge / its charge got in the way) only monsters close by count
      if (this.autoBoss) this.bossFight = { m: this.autoBoss, t: time };   // (the boss being fought, and when last)
      const bf = this.bossFight, bossHere = ao.aBoss !== 'skip' && !!bf && time - bf.t < 15000 && all.includes(bf.m as never) && Math.hypot((bf.m as { x: number }).x - h.x, (bf.m as { y: number }).y - h.y) < 420;   // (only a boss AUTO was fighting a moment ago — a boss merely standing by never holds AUTO back)
      const foes = alive.filter(q => !q.animal && (!bossHere || q.boss || !!q.wb || !!q.bounty || Math.hypot(q.x - h.x, q.y - h.y) < 180)), bossy = foes.filter(q => q.boss || !!q.wb || !!q.bounty), nearB = bossy.filter(q => q === this.autoTarget || q === this.autoBoss || ((!!q.wb || !!q.bounty) && Math.hypot(q.x - h.x, q.y - h.y) < WB_NEAR)), elites = foes.filter(q => q.elite && !q.boss && !q.wb),
        bosses = ao.aBoss === 'first' && bossy.length ? bossy : nearB.length ? nearB : ao.aElite === 'first' ? elites : [];   // (Hizeds 29 Nov: bosses and elites each have their own setting)   // (players 27 Nov: the 👑 bounty lord too — timed and worth the most)
      // (player report 27 Nov: "AUTO walks right past the roaming boss, 10 times, I must walk up and hit it myself") on the plain
      //  setting the boss was just one more monster: the nearest small one always won. A roaming boss close by now comes first
      //  on every setting but "don't hit" (non-VIP heroes can't change the setting)
      const pool = bosses.length ? bosses : foes.length ? foes : bossHere ? [] : alive;   // (a boss close by: wait for it rather than run off)
      // stay on the one being fought until it falls (no hopping between targets); else the next one by the chosen rule
      const cur = pool.find(q => q === this.autoBoss) ?? pool.find(q => q === this.autoTarget);
      // (player report 14 Dec: "AUTO heroes all jam on the same monster") a new target: the nearest one no other hero is standing
      //  at, when it is not much further than the nearest of all — heroes spread over the packs instead of piling up
      const others = this.combat.solo ? [] : [...(this.link?.others.values() ?? [])].filter(o => o.x !== undefined), busy = (q: { x: number; y: number }) => others.some(o => Math.hypot(o.x - q.x, o.y - q.y) < 110);
      const near2 = <T extends { x: number; y: number; boss?: boolean; wb?: boolean }>(list: T[]) => { const n0 = near(list); if (!n0 || !others.length || n0.boss || n0.wb) return n0; const fr = near(list.filter(q => !busy(q))); return fr && Math.hypot(fr.x - h.x, fr.y - h.y) <= Math.hypot(n0.x - h.x, n0.y - h.y) + 320 ? fr : n0; };
      const m = cur ?? (ao.aPick === 'near' ? near2(pool) : pool.reduce<(typeof pool)[number] | null>((b, q) => !b ? q : ao.aPick === 'weak' ? (q.hp < b.hp ? q : b) : (q.max > b.max ? q : b), null));
      if (!m && this.cave) { const nx = this.caveNext(); if (nx && Math.hypot(nx.x - h.x, nx.y - h.y) > 20) return this.steer(nx, nx.x, nx.y, time) ?? [0, 0]; }   // (🕳 the cave: walk on to the next wave / the hall)
      if (!m) {   // nothing left in the circle: walk back to its middle and wait for the next spawn
        if (home && ao.aRange && Math.hypot(home.x - h.x, home.y - h.y) > 24) return this.steer(home, home.x, home.y, time) ?? [0, 0];
        return [0, 0];
      }
      if ((m.wb || m.bounty || m.boss) && this.autoBoss !== m) { this.autoBoss = m; this.bossStuck = 0; }   // (followed from now on — see autoBoss; llSJllSJ 29 Nov: the map's own boss too — after a dodge / a loot pickup AUTO went to small monsters)
      const dist = Math.hypot(m.x - h.x, m.y - h.y);
      // skills: the slots allowed; attacks only when the rule says so and MP stays above the reserve; heal / shield when hurt
      const pack = all.filter(q => !q.animal && Math.hypot(q.x - h.x, q.y - h.y) < 90).length >= 3;
      const atkOk = (ao.aSkWhen === 'always' || (ao.aSkWhen === 'boss' && big(m)) || (ao.aSkWhen === 'pack' && pack)) && (s.mp ?? 0) >= d.maxMp * ao.aMp / 100;
      if (dist < 230) for (let i = 0; i < 5; i++) {
        const id = currentSkills(s)[i], sk = id ? SKILL_BY_ID[id] : null;
        if (!sk || ao.aSk[i] === false || (this.skillReady[id] ?? 0) > this.time.now || (s.mp ?? 0) < sk.mp) continue;
        if (sk.kind === 'heal' && s.hp > d.maxHp * 0.6 && !(sk.party && party.nearNow() > 0)) continue;   // (✚ the party heal: also whenever party friends are near)
        if (sk.kind === 'shield' && s.hp > d.maxHp * 0.85) continue;
        if (sk.kind !== 'heal' && sk.kind !== 'shield' && !atkOk) continue;
        if (sk.kind !== 'heal' && sk.kind !== 'shield' && sk.kind !== 'buff' && dist > (sk.kind === 'shot' || sk.kind === 'pierce' || sk.kind === 'rain' || sk.atTarget ? 220 : sk.pull ? sk.pull : sk.kind === 'spin' ? 24 + m.m.size * 0.3 : 60)) continue;   // (a spin hits round the hero: wait until the monster is right there — a player saw it wasted)
        this.byAuto = true; try { this.castSkill(i); } finally { this.byAuto = false; } return [0, 0];
      }
      tx = m.x; ty = m.y; reach = ranged ? RANGED_REACH : 20 + m.m.size * 0.25; target = m;
    }
    const dx = tx - h.x, dy = ty - h.y, dist = Math.hypot(dx, dy);
    // 🛡 a boss's red circle about to go off under the hero: walk out of it first (every class — director 27 Nov)
    { const z = this.combat.danger; if (z && time < z.until) { const ex = (h.x - z.x) / z.rx, ey = (h.y - z.y) / z.ry, e = Math.hypot(ex, ey);
      if (e < 1.05) {   // (director 29 Nov: "dodge smoothly, round about — not only backwards into the forest") out of the circle on a curve: outward and to one side, the open side; blocked = the other side
        const ox = e > 0.05 ? ex / e : (dx ? -Math.sign(dx) : 1), oy = e > 0.05 ? ey / e : 0;
        if (this.dodgeFor !== z) { this.dodgeFor = z; this.dodgeSide = Math.random() < 0.5 ? 1 : -1; }
        const w = this.weave(ox, oy, this.dodgeSide, [0.9, 0.5, 0, 1.4]); if (w) { this.dodgeSide = w[2]; return [w[0], w[1]]; } } } }
    // 🏹 ranged: shoot from afar — a monster / boss that comes too close: step back a little, then stand and shoot again
    //  (director 27 Nov: "shoot, back off, dodge, keep a good distance, stand still at times")
    if (ranged && target && 'm' in (target as object)) {
      const q = target as { boss?: boolean; wb?: boolean; m: { size: number } }, big = !!q.boss || !!q.wb, near0 = big ? 120 + q.m.size * 0.35 : 64;
      if (dist < near0 && time > this.kiteRest) {
        if (!this.kiteT) this.kiteT = time;
        if (time - this.kiteT < (big ? 900 : 550)) { const bx = -dx / Math.max(1, dist), by = -dy / Math.max(1, dist);
          // (director 29 Nov) back off on a curve round the foe (one side, the other when blocked) — straight back ran into the forest
          const w = this.weave(bx, by, this.kiteSide, [1.0, 0.6, 0.2, 1.5]); if (w) { this.kiteSide = w[2]; return [w[0], w[1]]; } }
        this.kiteT = 0; this.kiteRest = time + (big ? 1400 : 1000);   // (then a moment standing still, shooting)
      } else if (dist >= near0) this.kiteT = 0;
    }
    // (player report 27 Nov: "AUTO walks past the roaming boss") a big boss standing half on a rock: the path ends a step short
    //  of `reach`, the hero stood there, AUTO called it unreachable and walked off for 10 s. The swing itself reaches further
    //  (tdCombat heroAttack: 30 + size / 4) — stopped that close for a moment, just swing
    const swingR = !ranged && target && 'm' in (target as object) ? 28 + (target as { m: { size: number } }).m.size * 0.25 : 0;
    if (dist <= reach || (dist <= swingR && target === this.autoTarget && time - this.autoStuck.t > 500)) {
      this.dir = (Math.round((Math.PI / 2 - Math.atan2(dy, dx)) / (Math.PI / 4)) % 8 + 8) % 8;
      // (1 Dec — ผัดไข่เค็ม / Baby, Fallen Heaven: "AUTO stays on one spot though monsters are elsewhere") a room monster whose
      //  death never reached this game stays as a ghost: it takes no damage, so AUTO swung at it for ever (standing still, the
      //  stuck check never ran). No HP lost in 6 s of swinging = let it go for a while and pick another
      const hpNow = (target as { hp?: number }).hp, big0 = !!(target as { boss?: boolean; wb?: boolean; bounty?: unknown }).boss || !!(target as { wb?: boolean }).wb || !!(target as { bounty?: unknown }).bounty;
      if ('m' in (target as object)) this.combat.prefer = target as never;   // (this swing goes to the chosen foe, not the nearest — tdCombat heroAttack)
      if (typeof hpNow === 'number' && !big0) {   // (never a boss: its HP comes from the room and may lag — it was dropped for a crab)
        if (this.swingOn.t !== target || hpNow < this.swingOn.hp) this.swingOn = { t: target, hp: hpNow, at: time };
        else if (time - this.swingOn.at > 6000) { this.autoBad.set(target, time + 20000); if (this.autoBoss === target) this.autoBoss = null; this.autoTarget = null; this.swingOn = { t: null, hp: 0, at: 0 }; return [0, 0]; }
      }
      this.path = null; this.byAuto = true; try { this.attack(); } finally { this.byAuto = false; } return [0, 0];
    }
    return this.steer(target, tx, ty, time) ?? [0, 0];
  }
  /** the auto hero's next foe in a guild battle: where to stand, how close is close enough */
  battleFoe(ranged: boolean, bad: (o: object) => boolean): { x: number; y: number; reach: number; d: number; obj: object } | null {
    const h = this.hero, dd = (x: number, y: number) => Math.hypot(x - h.x, y - h.y);
    if (this.defense) {
      const u = this.defense.units.filter(q => q.side === 'atk' && q.alive && !bad(q)).sort((a, b) => dd(a.x, a.y) - dd(b.x, b.y))[0];
      return u ? { x: u.x, y: u.y, reach: ranged ? 120 : 34, d: dd(u.x, u.y), obj: u } : null;
    }
    const r = this.raid!;
    const g = r.guards.filter(q => q.alive && !bad(q) && dd(q.x, q.y) < 200).sort((a, b) => dd(a.x, a.y) - dd(b.x, b.y))[0];
    if (g) return { x: g.x, y: g.y, reach: ranged ? 120 : 34, d: dd(g.x, g.y), obj: g };
    const t = r.targets.filter(q => q.alive && !bad(q)).sort((a, b) => r.dist(a, h.x, h.y) - r.dist(b, h.x, h.y))[0];
    if (!t) return null;
    const x = t.x + Math.max(-t.rx * 0.6, Math.min(t.rx * 0.6, h.x - t.x)), y = t.y + 16;
    return { x, y, reach: ranged ? 110 : 12, d: r.dist(t, h.x, h.y), obj: t };
  }
  // ---------- path following (A* around trees, rocks and water) ----------
  grid?: PathGrid;
  path: { x: number; y: number }[] | null = null; pathFor: object | null = null; pathT = 0; pathGoal = { x: 0, y: 0 };
  steer(target: object, tx: number, ty: number, time: number): [number, number] | null {
    const h = this.hero;
    this.hgrid ??= new PathGrid(MW, MH, (x, y) => this.heroBlocked(x, y));   // (AUTO walks the hero's way: straight through props on a monster map — its own grid; `grid` stays the monsters' / the room's)
    if (target !== this.autoTarget) { this.autoTarget = target; this.autoStuck = { x: h.x, y: h.y, t: time }; this.path = null; }
    // stuck for a moment: plan again; still stuck after a while: give up on this target
    if (Math.hypot(h.x - this.autoStuck.x, h.y - this.autoStuck.y) > 6) this.autoStuck = { x: h.x, y: h.y, t: time };
    else if (time - this.autoStuck.t > 3500) {
      this.autoStuck.t = time; this.path = null;
      // (player report 29 Nov: "AUTO stuck at a wall") a followed boss gets two tries, then it is let go for a moment
      const boss = target === this.autoBoss;
      if (!boss || ++this.bossStuck >= 2) { if (boss) { this.autoBoss = null; this.bossStuck = 0; } this.autoBad.set(target, time + (boss ? 4000 : 10000)); return null; }
    }
    else if (time - this.autoStuck.t > 1200 && time - this.pathT > 600) this.path = null;
    const moved = Math.hypot(tx - this.pathGoal.x, ty - this.pathGoal.y) > 24;
    if (!this.path || this.pathFor !== target || (moved && time - this.pathT > 300) || time - this.pathT > 3000) {
      this.path = this.hgrid.find(h.x, h.y, tx, ty); this.pathFor = target; this.pathT = time; this.pathGoal = { x: tx, y: ty };
      if (!this.path && target === this.autoBoss) {   // (a followed boss with no way to it — across a trench / water: a spot within reach of it instead; 29 Nov: walking straight at it pushed the hero into the wall)
        const R = isRangedHero(S(), this.F.key) ? RANGED_REACH * 0.85 : 34;
        for (let k = 0; k < 12 && !this.path; k++) { const a = k * Math.PI / 6; this.path = this.hgrid.find(h.x, h.y, tx + Math.cos(a) * R, ty + Math.sin(a) * R); }
        if (!this.path) { this.autoBoss = null; this.bossStuck = 0; this.autoBad.set(target, time + 4000); return null; }
      }
      if (!this.path) { this.autoBad.set(target, time + 10000); return null; }   // no way there (across water, walled in)
    }
    while (this.path.length > 1 && Math.hypot(this.path[0].x - h.x, this.path[0].y - h.y) < 7) this.path.shift();
    const wp = this.path[0], dx = wp.x - h.x, dy = wp.y - h.y, d = Math.hypot(dx, dy) || 1;
    return [dx / d, dy / d];
  }
  /** the boss AUTO fought last and when (a boss let go for a moment keeps AUTO near it) */
  bossFight: { m: object; t: number } | null = null;
  skillReady: Record<string, number> = {};
  /** skill button i (0-2): pay MP / check cooldown in systems, then play it */
  /** a window is open: the hero waits — unless AUTO is on (players: open the bag / shop while auto keeps fighting) */
  get panelBlocks() { return !!this.ui?.panels.isOpen && !S().auto; }
  castSkill(i: number) {
    if (this.dead || this.panelBlocks || this.selectUi) return;
    this.rideBlockT = this.time.now + 2500;
    const s = S(), id = currentSkills(s)[i]; if (!id) return;
    const r = beginCast(s, id, this.time.now, this.skillReady);
    if (typeof r === 'string') { if (r === 'mp') bus.emit(EV.TOAST, 'MP ไม่พอ', '#8fc8ff'); return; }
    if (this.warSide || isPvp(this.stageN)) this.skillReady[id] = this.time.now + skillCd(s, r) * 1.5;   // (⚔ guild war / battlefield: skills come back slower, the fights last — director 15 Nov)
    castQ.n = Math.min(50, castQ.n + 1);
    this.arenaAim();   // (⚔ the temple: face the nearest hero, the effect lands on them)
    // (director 29 Nov: "I stood watching them hit the roaming boss — no effects, no sound") the skill's name goes to the others
    //  (director 1 Dec: "everyone sees every skill of everyone, like ROV") — on every fighting map now
    //  on a map where a roaming boss / bounty lord is out too (their game shows its effect + sound: world/others.ts bossOut)
    const loud = this.townRaid || this.stageN > 0 || isWbMap(this.stageN) || isArena(this.stageN) || isFpk(this.stageN) || this.combat.mons.some(m => m.alive && (m.wb || m.bounty));
    { const sk = SKILL_BY_ID[id]; if (sk && sk.kind !== 'heal' && sk.kind !== 'shield' && sk.kind !== 'buff') this.pvpStrike('sk'); }   // (⚔ battlefield: an attack skill can strike a hero)
    if (hasAnim(this.F.key, this.swing)) {
      this.attacking = true; playAnim(this.hero, this.F.key, this.swing, this.dir, false); if (!loud && (this.wild || !skinShown(s))) this.link?.hit(this.swing, this.dir);
      this.hero.once('animationcomplete', () => { this.attacking = false; setIdle(this.hero, this.F.key, this.dir); });
    }
    if (loud || (!this.wild && skinShown(s))) this.link?.hit(this.swing, this.dir, r.id);   // (⚔ the raid: the others see + hear this skill; 💎 a skin's skill: everyone sees its effect)
    sfx.cast(r.stat === 'matk'); playSkill(r);
    this.combat.castSkill(r);
    if (r.party && !this.warSide && !isPvp(this.stageN) && !isFpk(this.stageN) && !isArena(this.stageN) && !this.townRaid) this.link?.pheal(phealPct(s));   // (✚ the party friends near heal too — the map room checks who)
    { const cd = formBonus(s).cdr; if (cd > 0) this.combat.tag('cdr', 9000, this.hero.x, this.hero.y - 66, `⏳ คูลดาวน์ -${Math.round(cd)}%`, '#9ad8ff', 9); }   // (🌟 วงจรมานา: seen now and then)
    { const ec = formBonus(s).echo;   // 🌟 เวทสะท้อน: an attack skill may go off once more, free (never in a war / battlefield / village raid)
      if (ec > 0 && r.kind !== 'heal' && r.kind !== 'shield' && r.kind !== 'buff' && !this.warSide && !isPvp(this.stageN) && !this.townRaid && Math.random() < ec / 100)
        this.time.delayedCall(450, () => { if (this.dead || !this.combat) return; playSkill(r); this.combat.castSkill({ ...r, back: undefined }); this.combat.float(this.hero.x, this.hero.y - 58, '🔁 เวทสะท้อน!', '#d6a8ff', 10); }); }
    this.raid?.skill(r);
    this.defense?.skill(r);
    bus.emit(EV.STATE_CHANGED);
  }

  // ---------- building plots ----------
  plotViews: { key: string; objs: Phaser.GameObjects.GameObject[]; bubble?: Phaser.GameObjects.Container }[] = [];
  settleT = 0; actT = 0;
  plotKey(i: number) {
    const s = S();
    const b = buildingAt(s, i);
    return b ? `${b.type}_${underConstruction(b) ? 'site' : artLv(b.level)}` : 'empty';
  }
  renderPlots() { PLOTS.forEach((_, i) => this.renderPlot(i)); }
  renderPlot(i: number) {
    const P = PLOTS[i], key = this.plotKey(i), old = this.plotViews[i];
    old?.objs.forEach(o => o.destroy()); old?.bubble?.destroy();
    const objs: Phaser.GameObjects.GameObject[] = [];
    const txt = (y: number, t: string, col = '#ffe7a0') => { const o = this.add.text(P.x, y, t, { fontFamily: 'sans-serif', fontSize: '7px', color: col, stroke: '#0b0f0c', strokeThickness: 3, resolution: 8, align: 'center' }).setOrigin(0.5, 1).setDepth(99980); objs.push(o); return o; };
    if (key === 'locked' || key === 'empty') {
      // a staked-out lot: dark soil patch, corner stakes, a sign
      const g = this.add.graphics().setDepth(1.1);
      g.fillStyle(0x2a2016, 0.35).fillRoundedRect(P.x - 62, P.y - 46, 124, 52, 10);
      g.lineStyle(1, 0xc8a878, 0.5).strokeRoundedRect(P.x - 62, P.y - 46, 124, 52, 10);
      objs.push(g);
      for (const [dx, dy] of [[-62, -46], [62, -46], [-62, 6], [62, 6]]) objs.push(this.add.rectangle(P.x + dx, P.y + dy, 2, 7, 0x6a4a2a).setOrigin(0.5, 1).setDepth(P.y + dy));
      const sg = this.add.image(P.x, P.y - 14, 'o_sign_0').setOrigin(0.5, OM.sign_0.foot / OM.sign_0.h).setDepth(P.y - 14); objs.push(sg);
      txt(P.y - 58, i === HOME_PLOT ? '🏠 ที่ดินของคุณ — สร้างบ้าน' : '🔨 ที่ดินว่าง', '#9fffb0');
    } else {
      const [type, lvl] = key.split('_');
      const art = lvl === 'site' ? 'site_0' : `${type === 'home' ? 'house' : type}_${lvl}`;
      const m = OM[art];
      if (m) {
        const im = this.obj(art, P.x, P.y, 0.82, Math.round((m.foot - m.top) * 0.42));
        if (im) objs.push(im);
        // the new walls must not trap the hero
        const h = this.hero;
        if (h && this.isBlocked(h.x, h.y)) h.setPosition(P.x, P.y + 14);
      }
      const b = buildingAt(S(), i)!;
      const t = txt(P.y - (m ? m.foot - m.top : 120) - 2, `${type === 'home' ? '🏠 ' : ''}${BUILDINGS[type as BuildingId].name} Lv${b.level}`, type === 'home' ? '#9fffb0' : '#ffe7a0');
      t.setData('mm', type === 'home' ? '🏠 บ้านคุณ' : BUILDINGS[type as BuildingId].name).setData('mmAt', [P.x, P.y]);   // (the minimap's names)
      if (lvl === 'site') t.setData('timer', true);
    }
    this.plotViews[i] = { key, objs };
  }
  saveT = 0;
  updatePlots(time: number) {
    if (time - this.saveT > 10000) { this.saveT = time; const s0 = S(); s0.playTime = (s0.playTime ?? 0) + 10; saveGame(s0); }
    if (this.stageN || time - this.settleT < 1000) return;
    this.settleT = time;
    const s = S();
    settleTick(s);
    if (this.gv) return;
    PLOTS.forEach((P, i) => {
      const v = this.plotViews[i]; if (!v) return;
      if (this.plotKey(i) !== v.key) { this.renderPlot(i); bus.emit(EV.STATE_CHANGED); return; }
      const b = buildingAt(s, i);
      if (b && underConstruction(b)) (v.objs.find(o => o.getData?.('timer')) as Phaser.GameObjects.Text | undefined)?.setText(`🔨 ${BUILDINGS[b.type as BuildingId].name} Lv${b.level} • ${Math.ceil((b.done! - Date.now()) / 1000)} วิ`);
      const res = b && !underConstruction(b) ? BUILDINGS[b.type as BuildingId].produces : undefined;
      const show = !!res && b!.stored >= 1;
      if (show && !v.bubble) {
        const m = OM[`${b!.type === 'home' ? 'house' : b!.type}_${artLv(b!.level)}`], top = P.y - (m ? m.foot - m.top : 120) - 14;
        v.bubble = this.readyBubble(P.x, top - 16, res!);   // (director 22 Nov: big, clear, a little aura — people see they should go and take it)
      } else if (!show && v.bubble) { v.bubble.destroy(); v.bubble = undefined; }
      // walk up to a building to collect what it made
      if (show && Math.hypot(P.x - this.hero.x, P.y + 10 - this.hero.y) < 46) {
        const r = act('collect', { plot: i });
        if (r && 'amount' in r) { this.collectPop(P.x, P.y - 70, r.res, r.amount); saveGame(s); bus.emit(EV.STATE_CHANGED); }
      }
    });
  }
  /** what the action button offers: talk to the elder / merchant / blacksmith, or open a plot */
  updateAction(time: number) {
    if (time - this.actT < 200) return;
    this.actT = time;
    const ui = this.ui; if (!ui) return;
    if (this.dead || ui.panels.isOpen) { ui.setAction(null); return; }
    const h = this.hero;
    let best: { d: number; label: string; cb: () => void } | null = null;
    const offer = (d: number, label: string, cb: () => void) => { if (!best || d < best.d) best = { d, label, cb }; };
    if (this.gathering()) { const nd = this.nearNode(); if (nd) offer(30, nd.kind === 'wood' ? '🪓 ตัดไม้' : '⛏ ขุดหิน', () => this.attack()); }
    if (this.stageN) { const b0 = best as { label: string; cb: () => void } | null; ui.setAction(b0?.label ?? null, b0?.cb); return; }
    if (this.gv || this.inside >= 0) {   // (🏠 a home-village room: its furniture only)
      for (const p of this.hot) { const d = Math.hypot(p.x - h.x, (p.y - h.y) * 1.3); if (d < 44) offer(d, p.label, () => this.useHot(p.act)); }
      if (!this.raid) this.town?.offers(h, offer, (what, arg) => this.townAct(what, arg));
      const b1 = best as { label: string; cb: () => void } | null; ui.setAction(b1?.label ?? null, b1?.cb); return;
    }
    for (const n of this.village?.npcs ?? []) {
      if (n.hidden) continue;
      const d = Math.hypot(n.sp.x - h.x, n.sp.y - h.y); if (d > 48) continue;
      if (n.key === 'np1') {
        const talk = () => {
        const s = S();
        if (nextForm(s) !== null) ui.panels.open('job');
        else ui.panels.openDialog('elder', s.tier === 0 ? `เจ้าเลเวล ${s.level} แล้ว ถึงเลเวล 10 กลับมาหาข้า จะได้เลือกสายอาชีพ — ดาบ ธนู เวท หรือแทงค์` : `เจ้าแกร่งขึ้นมากแล้ว ร่างต่อไปจะปลดล็อกที่เลเวล ${[0, 10, 40, 80][Math.min(3, s.tier + 1)]}`);
        };
        if (xmasOpen()) offer(d, '🎄 บริจาคต้นคริสต์มาส (ผู้เฒ่า)', () => xmasOpenDom(talk));   // (🎄 the Christmas tree days: systems/xmasTree.ts)
        if (eggLiveC()) offer(d, '🥚 งานไข่ปาฏิหาริย์ (แลกของ / หลอม L SL)', () => { (ui.panels as unknown as { altarElder?: () => void }).altarElder = talk; ui.panels.open('egg'); });   // (🥚 the 5-day egg event: systems/eggEvent.ts)
        if (altarLiveC()) offer(d, '🔥 บูชาเทพ (ผู้เฒ่า)', () => { (ui.panels as unknown as { altarElder?: () => void }).altarElder = talk; ui.panels.open('altar'); });   // (🔥 the 3-day event: the elder's altar first)
        else offer(d, '💬 ผู้เฒ่า', talk);
      }
      else if (n.key === 'np2') offer(d, '💬 ร้านค้า', () => ui.panels.open('shop'));
      else if (n.key === 'np3') offer(d, '💬 ช่างตีเหล็ก', () => ui.panels.open('smith'));
      else if (n.key === 'np7') offer(d, '📜 กระดานค่าหัว', () => ui.panels.open('bounty'));
    }
    if (OM.smelter_0) { const d = Math.hypot(SMELTER.x - h.x, (SMELTER.y + 12 - h.y) * 1.4); if (d < 60) offer(d + 10, '🔥 โรงหลอมรวม (หลอม R / SR / L / SL)', () => ui.panels.open('smelt')); }
    PLOTS.forEach((P, i) => {
      const d = Math.hypot(P.x - h.x, (P.y + 12 - h.y) * 1.4); if (d > 60) return;
      const k = this.plotViews[i]?.key, b = buildingAt(S(), i);
      if (b && !underConstruction(b) && k !== 'empty') { const bd = BUILDINGS[b.type as BuildingId]; offer(d + 20, i === HOME_PLOT ? '🏠 บ้านของฉัน' : `${bd.icon} ${bd.name}`, () => ui.panels.openPlot(i)); return; }   // (director 22 Nov: no insides — the window opens right here)
      offer(d + 20, k === 'empty' ? '🔨 สร้างบ้าน' : i === HOME_PLOT ? '🏠 บ้านของฉัน' : '🏛 อาคาร', () => ui.panels.openPlot(i));
    });
    { const d = Math.hypot(MONUMENT.x - h.x, (MONUMENT.y + 14 - h.y) * 1.4); if (d < 50) offer(d, '🗿 ดูชื่อบนอนุสาวรีย์', () => openMonument()); }
    if (this.textures.exists('temple_god')) { const d = Math.hypot(TEMPLE.x - h.x, (TEMPLE.y + 14 - h.y) * 1.4); if (d < 60) offer(d, S().level >= TEMPLE_LV ? '🏛 เข้าวิหารเทพ' : '🏛 วิหารเทพ (Lv100)', () => openTemple({ gate: () => this.stageSelect(), tablet: () => openTablet() })); }
    const b = best as { d: number; label: string; cb: () => void } | null;
    ui.setAction(b?.label ?? null, b?.cb);
  }
  dead = false;
  /** Demo: the hero dies with the code-made death effect, then respawns. */
  /** 🧭 take the hero where the main quest is done (a player: "the guidance is hard") — a monster map of the right level,
   *  the Deepwild, the dungeon, the land of the roaming boss, or the village with a hint of whom / what to visit */
  /** 🧭 the quest guide walks to a gate instead of jumping (player feedback 14 Nov: warping was too easy) —
   *  to a gate that leads straight there, else the map-select gate (stepping on it then enters map n) */
  navGo: { at: object; then: () => void; until: number } | null = null;
  abT = 0; kiteT = 0; kiteRest = 0;
  /** ▶ back in the village after a death on a monster map / a dropped game: AUTO walks back to farm (systems/autoBack.ts) */
  autoBack() {
    if (!this.sys.isActive() || this.stageN || this.gv || this.dead || this.inside >= 0 || !this.hero?.active) return;
    const s = S(), r = abTake(s.name ?? '', autoOf(s, vipActive(s)).aRes);
    if (!r) return;
    if (r === 'tired') { s.auto = false; saveGame(s); bus.emit(EV.STATE_CHANGED); bus.emit(EV.TOAST, '▶ ล้ม 3 ครั้งใน 15 นาที — ออโต้หยุดพากลับไปฟาร์ม ลองเสริมของ หรือเลือกแผนที่ง่ายลง', '#ffb08a'); return; }
    const st = STAGES[r.stage - 1]; if (!st || (s.level < st.req && !(s as unknown as { tdUnlockAll?: boolean }).tdUnlockAll)) return;
    bus.emit(EV.TOAST, tr('▶ ออโต้พากลับไปฟาร์มต่อ: แผนที่') + ` ${r.stage}`, '#9fe8ff');
    this.navTo(r.stage);
    if (this.navGo) { const go = this.navGo.then; this.navGo.then = () => { const s1 = S(); s1.auto = true; saveGame(s1); bus.emit(EV.STATE_CHANGED); go(); }; }
  }
  navTo(n: number) {
    const h = this.hero, d = (p: { x: number; y: number }) => Math.hypot(p.x - h.x, p.y - h.y);
    const p = this.portals.filter(q => q.to === n).sort((a, b) => d(a) - d(b))[0] ?? this.portals.filter(q => q.to === 'select').sort((a, b) => d(a) - d(b))[0];
    if (!p || this.inside >= 0) { this.enterStage(n); return; }   // (no gate here: as before)
    this.navGo = { at: p, then: () => this.enterStage(n), until: this.time.now + 180000 };
    this.walkTo(p.x, p.y, true); bus.emit(EV.TOAST, '🚶 กำลังเดินไปที่ประตู — ขยับจอยเพื่อยกเลิก', '#ffe7a0');
  }
  navHome() {
    const h = this.hero, d = (p: { x: number; y: number }) => Math.hypot(p.x - h.x, p.y - h.y);
    const p = this.portals.filter(q => q.to === 0).sort((a, b) => d(a) - d(b))[0];
    const go = () => { this.portalCool = this.time.now + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: 0 })); };
    if (!p) { go(); return; }
    this.navGo = { at: p, then: go, until: this.time.now + 180000 };
    this.walkTo(p.x, p.y, true); bus.emit(EV.TOAST, '🚶 กำลังเดินกลับประตูหมู่บ้าน — ขยับจอยเพื่อยกเลิก', '#ffe7a0');
  }
  questNav(spec?: NavSpec) {   // (navAuto: AUTO goes on when the hero arrives on the map; spec: a quest picked in the quest window)
    const s = S();
    if (this.dungeon || this.townRaid || this.raidMode || this.warSide || this.dead) { bus.emit(EV.TOAST, 'ตอนนี้นำทางไม่ได้ — จบกิจกรรมที่ทำอยู่ก่อน', '#ffb08a'); return; }
    const best = STAGES.filter(st => st.req <= s.level).pop()?.n ?? 1;
    if (spec) {
      if (spec.village) { bus.emit(EV.TOAST, `🧭 ${spec.village}`, '#c8e8ff'); if (!this.stageN && !this.gv) return; this.navHome(); return; }
      const n = spec.wild ? WILD : spec.map ?? best, why = spec.wild ?? (n === best ? `ไป ${mapName(n)} (เหมาะกับเลเวลคุณ) — กด AUTO เพื่อสู้เอง` : `ไป ${mapName(n)}`);
      bus.emit(EV.TOAST, `🧭 ${why}`, '#c8e8ff');
      if (this.stageN === n) { if (!spec.wild && !s.auto) this.toggleAuto(); return; }
      navAuto.on = !spec.wild; this.navTo(n); return;
    }
    const t = tdQuest(s); if (!t) return;
    if (t.done) { bus.emit(EV.TOAST, '✔ เควสต์นี้ครบแล้ว — แตะแถบเควสต์มุมซ้ายบนเพื่อรับรางวัล', '#9fffb0'); return; }
    const q = t.q;
    const fight = !['animals', 'ore', 'home', 'tier', 'brews', 'dungeons'].includes(q.metric);
    const go = (n: number, why: string) => { bus.emit(EV.TOAST, `🧭 ${why}`, '#c8e8ff'); if (this.stageN === n) { if (fight && !s.auto) this.toggleAuto(); return; } navAuto.on = fight; this.navTo(n); };
    const village = (why: string) => { bus.emit(EV.TOAST, `🧭 ${why}`, '#c8e8ff'); if (!this.stageN && !this.gv) return; this.navHome(); };
    switch (q.metric) {
      case 'animals': case 'ore': go(WILD, q.metric === 'ore' ? 'ไปป่าดงดิบ — ขุดแร่ที่เหมือง (กด AUTO ในชุดชาวบ้านได้)' : 'ไปป่าดงดิบ — ล่ากวาง / หมูป่า'); break;
      case 'map': { const n = Math.min(q.need, best); go(n, n < q.need ? `ไป ${mapName(n)} (${mapName(q.need)} ต้องเลเวลสูงกว่านี้)` : `ไป ${mapName(n)}`); break; }
      case 'dungeons': go(DUNGEON + dungeonPick(s.level), 'ไปดันเจี้ยนรายวัน — ล้มทุกคลื่นในเวลา'); break;
      case 'wbLand': { const L = q.land ?? 1, lo = (L - 1) * 10 + 1, n = Math.min(L * 10, best);
        if (best < lo) { bus.emit(EV.TOAST, `🧭 บอสนี้อยู่ ${STAGES[lo - 1].land.name} — ต้องเลเวล ${STAGES[lo - 1].req} ก่อน`, '#ffb08a'); break; }
        go(n, `ไป ${mapName(n)} — รอบอสเร่ร่อนโผล่ (เมฆพายุช่วยนำทางไปหาบอสได้)`); break; }
      case 'home': village('กลับหมู่บ้าน — แตะที่ดินบ้านของคุณเพื่อสร้าง / อัปเกรด'); break;
      case 'tier': village('กลับหมู่บ้าน — คุยกับผู้เฒ่าเพื่อเปลี่ยนร่าง'); break;
      case 'brews': village('กลับหมู่บ้าน — เข้าครัวแล้วกดปรุงยา'); break;
      default: go(best, `ไป ${mapName(best)} (เหมาะกับเลเวลคุณ) — กด AUTO เพื่อสู้เอง`);
    }
  }
  // ---------------------------------------------------------------- ⚔ PvP battlefield (systems/pvp.ts; the room decides every hit)
  pvpLoot = new Map<number, { x: number; y: number; im: Phaser.GameObjects.Image; tx: Phaser.GameObjects.Text }>();
  pvpPickT = 0;
  /** my swing / skill: the nearest other hero in reach (in front for melee) is struck — the room checks and works it out */
  pvpStrike(k: 'atk' | 'sk') {
    if ((!isPvp(this.stageN) && !isArena(this.stageN) && !isFpk(this.stageN)) || !this.link) return;
    if (isRelax(this.stageN) && !RELAX_PVP) return;   // (🕊 PvP off in the Relax room — director 15 Dec)
    if (isFpk(this.stageN) && this.time.now - this.fpkIn < FPK_SHIELD_MS) return;   // (🩸 just arrived: the room refuses it anyway)
    if (isFpk(this.stageN)) {   // 🩸 (director 1 Dec) heroes are struck only in "hit people" mode (the ⚔ button / a tap on a hero), and then only the locked one
      if (!this.pkActive()) return;
      const o = this.pkTarget(); if (!o) return;
      const ranged = isRangedHero(S(), this.F.key) || k === 'sk', d = Math.hypot(o.x - this.hero.x, o.y - this.hero.y);
      if (d <= (ranged ? 170 : 58)) this.link.pa(o.id, k);
      return;
    }
    const h = this.hero, ranged = isRangedHero(S(), this.F.key) || k === 'sk', reach = ranged ? 170 : 58;
    let best: { id: string; d: number } | null = null;
    for (const o of this.link.others.values()) {
      const d = Math.hypot(o.x - h.x, o.y - h.y); if (d > reach || o.hp <= 0 || this.bv?.mate(o.id)) continue;
      if (!ranged) { const a = Math.atan2(o.y - h.y, o.x - h.x), f = Math.PI / 2 - this.dir * Math.PI / 4; if (Math.cos(a - f) < 0.2 && d > 22) continue; }   // (melee: in front)
      if (!best || d < best.d) best = { id: o.id, d };
    }
    if (best) this.link.pa(best.id, k);
  }
  /** ⚔ a hit between heroes, shown so nobody wonders whether it landed (director 2 Dec: "clear damage numbers, the skill seen
   *  landing — like ROV"): a big number (mine: gold, a skill: orange, a critical: red and bigger, on me: red), the impact of the
   *  attacker's class on the one struck (a skill: bigger), a white flash on them, a little shake when a heavy blow lands on me */
  pvpShow(x: number, y: number, e: { id: string; by: string; dmg: number; k?: number; c?: number }, me: string, onMe: boolean) {
    const mine = e.by === me, big = !!e.k || !!e.c;
    const col = onMe ? '#ff4a3a' : mine ? (e.c ? '#ff3a3a' : e.k ? '#ffa030' : '#ffe04a') : '#ffffff';
    const size = onMe ? (big ? 16 : 14) : mine ? (e.c ? 18 : e.k ? 16 : 14) : (big ? 13 : 11);
    { const tx = fontText(this, x + (Math.random() - 0.5) * 14, y - 46, String(e.dmg), col, size * 1.35).setDepth(99999).setScale(1.5);   // (big, pops in, stays a moment)
      this.tweens.add({ targets: tx, scale: 1, duration: 140, ease: 'Back.easeOut' });
      this.tweens.add({ targets: tx, y: y - 74, duration: 1400, ease: 'Quad.easeOut' });
      this.tweens.add({ targets: tx, alpha: 0, delay: 950, duration: 450, onComplete: () => tx.destroy() }); }
    if (e.c) { const cr = this.add.text(x, y - 80, '💥', { fontFamily: 'sans-serif', fontSize: '16px', resolution: 4 }).setOrigin(0.5).setDepth(99999); this.tweens.add({ targets: cr, y: y - 96, alpha: 0, delay: 600, duration: 700, onComplete: () => cr.destroy() }); }
    const f = this.peers?.views.get(e.by)?.form ?? (mine ? this.F.key : ''), cls = mine ? (S().cls ?? 'novice') : clsOfForm(f);
    const hit = e.k ? 'fx_hit_crit' : cls === 'archer' ? 'fx_hit_arrow' : cls === 'mage' ? 'fx_hit_magic' : cls === 'cleric' ? 'fx_hit_holy' : cls === 'assassin' ? 'fx_hit_dagger' : 'fx_hit_sword';
    fx2(this, hit, x, y - 18, y + 2, e.k ? 1.35 : e.c ? 1.15 : 0.95);
    if (e.k && mine) fx2(this, 'fx_hit_crit', x, y - 8, y + 3, 0.8);   // (my skill landing: a second burst)
    const sp = onMe ? this.hero : this.peers?.views.get(e.id)?.sp;
    if (sp?.active) { sp.setTintFill(onMe ? 0xff8a7a : 0xffffff); this.time.delayedCall(80, () => { if (sp.active) sp.clearTint(); }); }
    if (onMe && big) this.cameras.main.shake(110, 0.004);
  }
  pvpEvent(e: Extract<RoomEvent, { t: 'php' | 'pkill' | 'pdrop' | 'pgone' }>, me: string) {
    const s = S(), h = this.hero;
    if (e.t === 'php') {
      if (e.m) { const p = e.id === me ? h : this.link?.others.get(e.id); if (p) this.combat.float(p.x, p.y - 44, tr('หลบ!'), '#9ad8ff', 12); return; }   // (🌀 PvP dodge — director 15 Dec)
      if (e.id === me) {   // I was hit: the room's count is the truth (never more HP than it says)
        if (isFpk(this.stageN) && !this.pkAuto && e.by && this.link?.others.has(e.by) && (S().auto || this.pkOn || this.time.now - this.combat.fightT < 6000)) { this.fpkLock = e.by; this.pkAutoToggle(); bus.emit(EV.TOAST, `⚔ ${tr('โดนตี! ออโต้สวนกลับ')}`, '#ff8a6a'); }   // (🩸 director 2 Dec: farming (AUTO or by hand) and a hero strikes = AUTO vs players takes over at once, on the one who struck)
        if (e.u) { s.hp = 1; this.pvpShow(h.x, h.y, e, me, true); this.combat.undying(); return; }   // (🗡 เงาอมตะ: the room kept me at 1 HP)
        const d = derive(s), cap = e.hp <= 0 ? 0 : Math.round(d.maxHp * (e.hp + 0.5) / 100), hp = Math.min(s.hp - e.dmg, cap); if (hp < s.hp) s.hp = Math.max(0, hp);   // (bug 15 Dec: the HP lost = the number shown exactly — the room's whole % was rounded and its max HP can miss a buff; the room's count stays the ceiling)
        this.pvpShow(h.x, h.y, e, me, true);
        { const by = this.link?.others.get(e.by), f = by ? (this.peers?.views.get(e.by)?.form ?? '') : ''; if (by) sfx.hitBy(atkLine(clsOfForm(f), f)); } sfx.hurt?.();   // (the blow landing on me, by their class, then my grunt)
      } else { const o = this.link?.others.get(e.id); if (o) { o.hp = e.hp; this.pvpShow(o.x, o.y, e, me, false); if (e.u) this.combat.float(o.x, o.y - 62, tr('เงาอมตะ!'), '#d8b0ff', 13); if (e.by === me) sfx.hit(); } }
      return;
    }
    if (e.t === 'pkill') {
      this.bv?.fell(e.id);
      bus.emit(EV.TOAST, e.id === me ? (e.kname ? `💀 คุณถูก ${e.kname} ล้ม` : '💀 คุณตกรอบ') : e.by === me ? `⚔ คุณล้ม ${e.name}!` : e.kname ? `⚔ ${e.kname} ล้ม ${e.name}` : `💀 ${e.name} ตกรอบ`, e.id === me ? '#ff6a5a' : '#ffd84a');
      if (e.id === me) { s.hp = 0; this.heroDie(); }
      return;
    }
    if (e.t === 'pgone') { const l = this.pvpLoot.get(e.did); if (l) { l.im.destroy(); l.tx.destroy(); this.pvpLoot.delete(e.did); } return; }
    for (const d of e.a) {   // a fallen hero's war bag on the ground: walk onto it to take it
      const key = d.gold ? 'icon_gold' : 'icon_' + (d.id ? itemDef(d.id).icon : 'gold');
      const im = this.add.image(d.x, d.y, this.textures.exists(key) ? key : 'icon_gold').setDepth(d.y).setScale(0.45);
      this.tweens.add({ targets: im, y: d.y - 4, duration: 600, yoyo: true, repeat: -1 });
      const tx = this.add.text(d.x, d.y - 14, d.gold ? `💰${d.gold.toLocaleString()}` : `${d.id ? itemDef(d.id).name : ''}${(d.qty ?? 1) > 1 ? ' x' + d.qty : ''}`, { fontFamily: 'sans-serif', fontSize: '6px', color: '#ffe7a0', stroke: '#1a1006', strokeThickness: 2, resolution: 6 }).setOrigin(0.5).setDepth(99990);
      this.pvpLoot.set(d.did, { x: d.x, y: d.y, im, tx });
    }
  }
  // ---------------------------------------------------------------- ⚔ team round (systems/br.ts, world/brView.ts; the room decides)
  bv?: BrView; brZoneT = 0;
  brEvent(e: Extract<RoomEvent, { t: 'bteams' | 'bstart' | 'bend' }>, link: RoomLink) {
    if (!isPvp(this.stageN)) return;
    if (!this.bv) { const id = Number((this.roomId() ?? '').split('-')[1]) || 0; this.bv = new BrView(this, id, () => link.me, (t, tid) => link.team(t, tid), MW, MH); }
    if (e.t === 'bteams') { if (e.started && !e.done) this.combat.setHold(false); this.bv.setTeams(e.teams, e.started); if (e.done) this.bv.done = true; if (e.started && e.alive && !e.alive.includes(link.me)) this.bv.fallen(() => this.brHome()); return; }
    if (e.t === 'bstart') { this.combat.setHold(false); this.bv.setTeams(e.teams, true); bus.emit(EV.TOAST, '⚔ เริ่มแล้ว! ทีมสุดท้ายที่รอดชนะ • วงจะหดทุก 3 นาที — อยู่ในวง!', '#ff9a6a'); sfx.cast?.(); return; }
    this.combat.setHold(true); this.bv.onEnd(e, () => this.brHome());
  }
  /** back to the village, healed (the round is over for me) */
  brHome() { if (!this.sys.isActive()) return; const s0 = S(); s0.hp = derive(s0).maxHp; saveGame(s0); showWait(); this.time.delayedCall(30, () => this.scene.restart({ stage: 0 })); }
  // ---------------------------------------------------------------- 📦 battlefield treasure chest (systems/pvpChest.ts; the room rolls)
  pChest: { id: number; x: number; y: number; im: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; fx: Phaser.GameObjects.GameObject[]; tx: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics; start: number; sent: boolean } | null = null;
  chestEvent(e: Extract<RoomEvent, { t: 'pchint' | 'pchest' | 'pcopen' | 'pcstop' | 'pcgone' }>, me: string) {
    const c = this.pChest;
    if (e.t === 'pchint') { bus.emit(EV.TOAST, '📦 สมรภูมินี้มีกล่องสมบัติซ่อนอยู่! ออกตามหา — ระวังโดนแย่งไป', '#ffd84a'); return; }
    if (e.t === 'pchest') {
      if (c?.id === e.id) return; this.chestGone();
      const key = this.textures.exists('o_fu_chest') ? 'o_fu_chest' : 'icon_gold';
      const glow = this.add.image(e.x, e.y - 6, 'td_glow').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setDepth(e.y - 1).setAlpha(0.7);
      this.tweens.add({ targets: glow, alpha: { from: 0.45, to: 0.95 }, scale: { from: 0.9, to: 1.25 }, duration: 700, yoyo: true, repeat: -1 });
      const im = this.add.image(e.x, e.y, key).setOrigin(0.5, 0.8).setDepth(e.y).setScale(key === 'icon_gold' ? 0.6 : 0.75);
      const tx = this.add.text(e.x, e.y - 46, tr('📦 กล่องสมบัติ'), { fontFamily: 'sans-serif', fontSize: '7px', color: '#ffe7a0', stroke: '#1a1006', strokeThickness: 2, resolution: 6 }).setOrigin(0.5).setDepth(99990);
      // ✨ the aura (director): a golden light pillar, a ring of light on the ground, sparks rising
      const fx: Phaser.GameObjects.GameObject[] = [];
      const pil = fx2(this, 'fx_drop_legend', e.x, e.y + 2, e.y - 2, 0.85); if (pil) fx.push(pil);
      const ring = this.add.ellipse(e.x, e.y + 1, 46, 18).setStrokeStyle(2, 0xffe07a, 0.9).setFillStyle(0xffd84a, 0.12).setDepth(e.y - 3); fx.push(ring);
      this.tweens.add({ targets: ring, scale: { from: 0.8, to: 1.25 }, alpha: { from: 1, to: 0.35 }, duration: 900, yoyo: true, repeat: -1 });
      if (this.textures.exists('fx_dot')) fx.push(this.add.particles(e.x, e.y - 6, 'fx_dot', { speedY: { min: -40, max: -16 }, speedX: { min: -10, max: 10 }, lifespan: 1200, alpha: { start: 1, end: 0 }, scale: { start: 0.5, end: 0.1 }, tint: [0xffe07a, 0xffffff, 0xffb040], frequency: 70, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-16, -6, 32, 10) } as never }).setDepth(e.y + 1));
      im.preFX?.addGlow(0xffd84a, 3, 0, false, 0.1, 8);
      this.pChest = { id: e.id, x: e.x, y: e.y, im, glow, fx, tx, bar: this.add.graphics().setDepth(99991), start: 0, sent: false };
      bus.emit(EV.TOAST, '📦 เจอกล่องสมบัติ! ยืนเปิด 5 วินาที — โดนตีจะหยุด', '#ffd84a'); sfx.chest?.();
      return;
    }
    if (!c || c.id !== e.id) return;
    if (e.t === 'pcopen') { if (e.by !== me) { c.tx.setText(tr(`📦 ${e.name} กำลังเปิด!`)); c.start = 0; c.sent = false; } return; }
    if (e.t === 'pcstop') { c.tx.setText(tr('📦 กล่องสมบัติ')); if (e.by === me) { c.start = 0; c.sent = false; bus.emit(EV.TOAST, '⛔ โดนตี! การเปิดกล่องหยุด', '#ff8a6a'); } return; }
    // gone: opened (by someone) or nobody came
    if (e.team !== undefined) {   // (⚔ team round: the chest is the team's — a prize roll each, paid if the team still has someone alive at the end)
      const ours = this.bv?.myTeam() === e.team;
      bus.emit(EV.TOAST, ours ? '📦 ทีมคุณได้กล่อง! ทุกคนในทีมได้สิทธิ์สุ่ม — ต้องมีคนรอดถึงจบรอบ' : `📦 ทีมของ ${e.name} แย่งกล่องไปแล้ว!`, ours ? '#9fffb0' : '#ffb04a');
      if (ours) { this.combat.vfx.star(c.x, c.y - 20, 0xffd84a, 2); this.cameras.main.flash(200, 255, 220, 120); }
      this.chestGone(); return;
    }
    const pr = e.prize, mine = e.by === me;
    const what = !pr ? '' : pr.kind === 'ltd' ? (pr.mount ? '🐉 มังกรทองคำ (Limited)' : `⭐ ${pr.stars ?? 0}`) : pr.kind === 'gear' && pr.id ? `${RARITY_NAMES[pr.rar ?? 0]} ${itemDef(pr.id).name}` : pr.kind === 'gold' ? `💰${(pr.gold ?? 0).toLocaleString()}` : '';
    if (mine && what) { bus.emit(EV.TOAST, `📦 เปิดได้ ${what}!${pr?.kind !== 'ltd' ? ' (อยู่ในกระเป๋าสงคราม — ออกจากสมรภูมิให้รอดนะ)' : ''}`, '#ffd84a'); this.combat.vfx.star(c.x, c.y - 20, 0xffd84a, 2); this.cameras.main.flash(200, 255, 220, 120); }
    else if (e.name && what && (pr?.kind === 'ltd' || (pr?.rar ?? 0) >= 4)) bus.emit(EV.TOAST, `🎉 ${e.name} เปิดกล่องได้ ${what}!`, '#ffb04a');
    this.chestGone();
  }
  chestGone() { const c = this.pChest; if (!c) return; c.fx.forEach(o => o.destroy()); c.im.destroy(); c.glow.destroy(); c.tx.destroy(); c.bar.destroy(); this.pChest = null; }
  /** stand by the chest: start opening, fill the bar, report when held long enough (moving away stops it) */
  chestTick(time: number) {
    const c = this.pChest; if (!c || !this.link) return;
    const h = this.hero, near = !this.dead && Math.hypot(h.x - c.x, h.y - c.y) < CHEST_REACH;
    c.bar.clear();
    if (!near) { if (c.start) { c.start = 0; c.sent = false; c.tx.setText(tr('📦 กล่องสมบัติ')); } return; }
    if (!c.start) { c.start = time; c.sent = false; this.link.pcopen(c.id); c.tx.setText(tr('📦 กำลังเปิด...')); }
    const k = Math.min(1, (time - c.start) / CHEST_OPEN_MS);
    c.bar.fillStyle(0x000000, 0.6).fillRect(c.x - 16, c.y - 28, 32, 4).fillStyle(0xffd84a, 1).fillRect(c.x - 15, c.y - 27, 30 * k, 2);
    if (k >= 1 && !c.sent) { c.sent = true; this.link.pcdone(c.id); }
  }
  /** ⚔ the raid is over: home, healed (a fallen hero loses nothing) */
  raidBack() {
    if (!this.sys.isActive() || !this.townRaid) return;
    const s0 = S(); s0.hp = derive(s0).maxHp; saveGame(s0); this.portalCool = this.time.now + 99999;
    this.cameras.main.fadeOut(300); this.time.delayedCall(320, () => { showWait(); this.scene.restart({ stage: 0 }); });
  }
  // ---------------------------------------------------------------- ⚔ the Golden Temple free-for-all (systems/arena.ts; the room keeps the score)
  /** the floor: PixelLab Wang tiles (32 px) — white-gold marble roundabout on bright sand (no trees: ruins only) */
  paintDuel() {
    const T = 32, VW = MW / T + 1, VH = MH / T + 1, cv = document.createElement('canvas'); cv.width = MW; cv.height = MH; const ctx = cv.getContext('2d')!;
    const g = duelGround as { tile: number; cols: number; corners: string[]; road: string }, img = this.textures.get('duel_ground').getSourceImage() as HTMLImageElement;
    const lut: Record<string, number[]> = {}; g.corners.forEach((c, i) => (lut[c] ??= []).push(i));
    const V = (i: number, j: number) => duelRoad(Math.min(MW, i * T), Math.min(MH, j * T)) ? g.road : g.road === 'l' ? 'u' : 'l';
    for (let j = 0; j < VH - 1; j++) for (let i = 0; i < VW - 1; i++) {
      const k = V(i, j) + V(i + 1, j) + V(i, j + 1) + V(i + 1, j + 1), list = lut[k] ?? lut[g.road === 'l' ? 'uuuu' : 'llll'] ?? [0], n = list[Math.floor(hash(i * 7 + 3, j * 13 + 1) * list.length)];
      ctx.drawImage(img, (n % g.cols) * T, Math.floor(n / g.cols) * T, T, T, i * T, j * T, T, T);
    }
    const S: string[] = new Array(MW * MH); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) S[y * MW + x] = duelRoad(x, y) ? 'cobble' : 'grass';
    this.surf = S;
    if (this.textures.exists('td_ground')) this.textures.remove('td_ground');
    this.textures.addCanvas('td_ground', cv); this.add.image(0, 0, 'td_ground').setOrigin(0).setDepth(0);
    for (let x = 0; x < MW; x += CELL) { this.block(x, 0); this.block(x, MH - 1); }
    for (let y = 0; y < MH; y += CELL) { this.block(0, y); this.block(MW - 1, y); }
  }
  /** the ruins: a collapsed temple front over the north road, broken pillars and an altar in the island, statues, braziers,
   *  banners and fallen columns round the edge (all PixelLab) — the roads stay clear */
  placeDuel(rnd: () => number) {
    const put = (k: string, x: number, y: number, sc: number, solid = true) => {
      if (!this.textures.exists('duel_' + k)) return null;
      const im = this.add.image(Math.round(x), Math.round(y), 'duel_' + k).setOrigin(0.5, 1).setScale(sc).setDepth(y);
      if (solid) { const w = im.displayWidth * 0.36; for (let i = -w; i <= w; i += 2) for (let j = -8; j <= 0; j += 2) this.block(x + i, y + j); }
      return im;
    };
    const glow = (x: number, y: number, s = 0.9) => { const l = this.add.image(x, y, 'td_glow').setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setDepth(99990).setScale(s); this.tweens.add({ targets: l, alpha: { from: 0.5, to: 0.9 }, duration: 380, yoyo: true, repeat: -1 }); };
    const { cx, cy, rx, ry } = DUEL;
    put('ruin_arch', cx, cy - ry - 70, 1.3); put('r_fountain', cx, cy + 22, 1.1); put('r_altar', cx, cy - 46, 1.0);
    put('r_pillar_snap', cx - 92, cy - 10, 0.95); put('r_pillar_snap', cx + 92, cy - 4, 0.9); put('r_rubble', cx - 60, cy + 70, 0.9); put('r_rubble', cx + 70, cy + 76, 0.8);
    for (const sx of [-1, 1]) {
      put('r_angel', cx + sx * (rx + 150), cy - 150, 1.1); put('r_angel', cx + sx * (rx + 150), cy + 210, 1.1);
      const bx = cx + sx * (rx + 70), by = cy - 70; if (put('r_brazier', bx, by, 1.0)) glow(bx, by - 46);
      const bx2 = cx + sx * (rx + 70), by2 = cy + 120; if (put('r_brazier', bx2, by2, 1.0)) glow(bx2, by2 - 46);
      put('r_banner', cx + sx * 150, cy - ry - 40, 1.0); put('r_banner', cx + sx * 150, cy + ry + 70, 1.0);
      put('r_wall', cx + sx * (rx + 320), cy - 260, 1.1); put('r_wall', cx + sx * (rx + 300), cy + 300, 1.1);
      put('r_column_fallen', cx + sx * 330, cy + ry + 150, 1.1); put('r_column_fallen', cx + sx * 360, cy - ry - 120, 1.0);
    }
    // broken pillars and rubble scattered on the sand (never on the roads)
    for (let n = 0, k = 0; k < 300 && n < 18; k++) {
      const x = 60 + rnd() * (MW - 120), y = 90 + rnd() * (MH - 140);
      if (duelRoad(x, y) || Math.abs(duelRing(x, y) - 1) < DUEL.w + 0.15 || this.isBlocked(x, y) || this.isBlocked(x + 20, y) || this.isBlocked(x - 20, y)) continue;
      if (n % 3) put('r_rubble', x, y, 0.55 + rnd() * 0.25, false);
      else put('r_pillar_snap', x, y, 0.75 + rnd() * 0.2);
      n++;
    }
  }
  /** a random spot on the field, as far as it can find from the other heroes (director: "spawn away from the fight") */
  arenaSpot() {
    let best = { x: DUEL.cx, y: DUEL.cy + DUEL.ry, d: -1 };
    const others = [...(this.link?.others.values() ?? [])];
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, r = 0.7 + Math.random() * 0.6, x = DUEL.cx + Math.cos(a) * DUEL.rx * r, y = DUEL.cy + Math.sin(a) * DUEL.ry * r;
      if (x < 40 || y < 60 || x > MW - 40 || y > MH - 40 || !this.heroCanStand(x, y)) continue;
      const d = others.length ? Math.min(...others.map(o => Math.hypot(o.x - x, o.y - y))) : Math.random() * 100;
      if (d > best.d) best = { x, y, d };
    }
    return best;
  }
  /** I fell: back in 5 s at a random spot, full HP (the room lets me be hit again 3 s later) */
  arenaDie() {
    if (this.dead) return;
    this.dead = true; this.attacking = false; const h = this.hero;
    this.deathFx(h, 0xffe08a, () => {
      bus.emit(EV.TOAST, `💀 ${tr('เกิดใหม่ใน')} ${Math.round(ARENA_RESPAWN_MS / 1000)} ${tr('วินาที')}`, '#ffd07a');
      this.time.delayedCall(Math.max(500, ARENA_RESPAWN_MS - 900), () => {
        if (!this.sys.isActive()) return;
        const s0 = S(); s0.hp = derive(s0).maxHp; s0.mp = derive(s0).maxMp;
        const p = this.arenaSpot(); h.setPosition(p.x, p.y).setAngle(0).setAlpha(0).setVisible(true).clearTint(); setIdle(h, this.F.key, 0);
        this.cameras.main.centerOn(p.x, p.y); this.link?.ares();
        fx2(this, 'fx_warp2', p.x, p.y + 2, p.y + 1, 1); this.tweens.add({ targets: h, alpha: 1, duration: 400, onComplete: () => { this.dead = false; } }); this.shadow.setAlpha(0.5);
      });
    });
  }
  /** a knock-out in the temple: the feed (and my own fall) */
  arenaKill(e: { id: string; name: string; by: string; kname: string }, me: string) {
    const o = this.link?.others.get(e.id); if (o) o.hp = 0;
    bus.emit(EV.TOAST, e.id === me ? `💀 ${e.kname} ${tr('ล้มคุณ')}` : e.by === me ? `⚔ ${tr('คุณล้ม')} ${e.name}!` : `⚔ ${e.kname} ${tr('ล้ม')} ${e.name}`, e.id === me ? '#ff6a5a' : e.by === me ? '#ffd84a' : '#ffffff');
    if (e.by === me) { sfx.levelUp?.(); this.combat.float(this.hero.x, this.hero.y - 56, '⚔ KO!', '#ffd84a', 14); }
    if (e.id === me) { S().hp = 0; this.heroDie(); }
    else if (o) this.time.delayedCall(ARENA_RESPAWN_MS, () => { if (o) o.hp = 100; });
  }
  /** the score at the top + the end of a round */
  arenaEvent(e: Extract<RoomEvent, { t: 'ascore' | 'aend' }>, me: string) {
    let box = document.getElementById('mc-arena');
    if (!box) {
      box = document.createElement('div'); box.id = 'mc-arena';
      box.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 80px);transform:translateX(-50%);z-index:7;background:rgba(30,20,6,.82);border:1px solid #d9b45a;border-radius:10px;color:#ffe7a0;font:600 11px system-ui;padding:4px 10px;text-align:center;pointer-events:none;min-width:180px';
      document.body.appendChild(box);
    }
    const esc = (t: string) => t.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]!));
    if (e.t === 'ascore') {
      const mine = e.rows.find(r => r.id === me), top = e.rows.slice(0, 3).map((r, i) => `${['🥇', '🥈', '🥉'][i]} ${esc(r.name)} ${r.k}/${r.d}`).join(' · ');
      const tick = () => { const now = Date.now(), prep = now < e.fightAt, left = Math.max(0, (prep ? e.fightAt : e.ends) - now), mm = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`; if (box) box.innerHTML = `${prep ? `⏳ ${tr('เตรียมตัว — เริ่มสู้ใน')} ${mm}` : `⚔ ${tr('สู้!')} ${tr('เหลือ')} ${mm}`} • ${tr('คน')} ${e.n} • ${tr('คุณ')} ${mine ? `${mine.k} ${tr('ล้ม')} / ${mine.d} ${tr('ตาย')}` : '0 / 0'}<br><span style="font-weight:500">${top || tr('ยังไม่มีใครล้มใคร')}</span>`; };
      tick(); clearInterval(this.arenaT); this.arenaT = window.setInterval(() => { if (!document.getElementById('mc-arena')) { clearInterval(this.arenaT); return; } tick(); }, 1000);
      return;
    }
    // the event is over: the crown and everyone's share, then everyone home (it is closed until the next opening)
    if (this.arenaOver) return; this.arenaOver = true;   // (said once: the room repeats it to anyone still here)
    const home = () => { if (this.sys.isActive() && isArena(this.stageN)) this.brHome(); };
    if (!e.r) { bus.emit(EV.TOAST, '👑 อีเวนต์ PvP วิหารทองคำปิดแล้ว — กลับหมู่บ้าน', '#ffb08a'); this.time.delayedCall(1500, home); return; }
    this.time.delayedCall(7000, home);
    const p = document.createElement('div');
    p.style.cssText = 'position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55)';
    p.innerHTML = `<div style="background:linear-gradient(180deg,#3a2a0a,#1a1206);border:2px solid #ffd84a;border-radius:14px;padding:14px 22px;color:#fff3d0;font:600 13px system-ui;text-align:center;max-width:90vw">
      <div style="font-size:18px;color:#ffd84a">👑 ${tr('จบรอบศึกวิหารทองคำ')}</div>
      <div style="margin:8px 0;font-size:15px">${e.champ ? `${tr('แชมป์')}: <b style="color:#ffd84a">${esc(e.champ.name)}</b> (${e.champ.k} ${tr('ล้ม')} / ${e.champ.d} ${tr('ตาย')})` : tr('รอบนี้ไม่มีใครล้มใคร')}</div>
      <div>${e.rows.map((r, i) => `${i + 1}. ${esc(r.name)} — ${r.k}/${r.d}${r.g ? ` • 💰${r.g.toLocaleString()}` : ''}`).join('<br>')}</div>
      <div style="margin-top:8px;color:#9ad8ff">💰 ${e.pot === 0 ? tr('รอบทดสอบ — ไม่มีรางวัล') : `${tr('รางวัลตามอันดับ รวม')} ${(e.pot ?? 1_000_000).toLocaleString()} ${tr('ทอง')}`}${e.pays?.[me] ? ` • ${tr('คุณได้')} ${e.pays[me].toLocaleString()} ${tr('ทอง (ส่งเข้าจดหมาย)')}` : ''}</div>
      <div style="margin-top:6px;font-size:11px;opacity:.8">${tr('กำลังพากลับหมู่บ้าน...')}</div></div>`;
    p.onclick = () => p.remove(); document.body.appendChild(p); setTimeout(() => p.remove(), 9000);
    sfx.levelUp?.();
  }
  arenaT = 0; arenaOver = false;
  /** ⚔ the hero my skill / swing goes at in the temple (for its picture; tdCombat.visTargets) */
  arenaTgt?: { x: number; y: number; at: number };
  /** 🩸 when this hero came into Free PK (the arrival shield) */
  fpkIn = 0;
  /** 🎯 the hero locked on (tap a hero — director 1 Dec: "tap anyone's character and it locks; no AUTO for hitting people") */
  /** set while AUTO itself swings / casts (a hand press is never this) */
  byAuto = false;
  /** 🩸 "hit people" mode (the ⚔ button — director 1 Dec: "AUTO switches to hunting people"): chase the locked / nearest hero
   *  and strike heroes only (no monster is touched); with no hero in reach AUTO farms monsters as usual */
  pkOn = false;
  /** the ⚔ hit-players button held down (director 1 Dec: "press it and it hits people at once — no lock needed") */
  pkHold = false;
  /** heroes there is no way to reach right now (id → until) */
  pkBad = new Map<string, number>();
  /** the hero being chased: how close we got and when (no progress for 5 s = let go) */
  pkChase: { id: string; d: number; t: number } | null = null;
  /** when "nobody to hit" may be said again */
  pkNoneT = 0;
  /** 🤖 AUTO hit players (director 1 Dec: "an AUTO for people beside the normal AUTO: it runs to find players and fires every skill itself") */
  pkAuto = false;
  /** hitting heroes now: the button held, AUTO hit players, or a tapped hero */
  pkActive() { return isFpk(this.stageN) && (this.pkHold || this.pkAuto || this.pkOn); }
  pkSetHold(on: boolean) { if (!isFpk(this.stageN)) return; this.pkHold = on; if (on) this.pkTarget(); else if (!this.pkAuto && !this.pkOn) this.fpkLock = ''; }
  pkAutoToggle() {
    if (!isFpk(this.stageN)) return;
    this.pkAuto = !this.pkAuto; sfx.click();
    if (this.pkAuto && S().auto) { S().auto = false; bus.emit(EV.STATE_CHANGED); }   // (one AUTO at a time: this one farms monsters too when nobody is around)
    if (!this.pkAuto && !this.pkOn) this.fpkLock = '';
    bus.emit(EV.TOAST, this.pkAuto ? `🤖 ${tr('ออโต้ตีคน: วิ่งหาคนทั่วแมพ ใส่สกิลเอง (ไม่มีคนก็ฟาร์มมอน)')}` : `🤖 ${tr('ปิดออโต้ตีคน')}`, this.pkAuto ? '#ff8a6a' : '#c8c8c8');
    bus.emit('fpk:pkauto', this.pkAuto);
  }
  pkToggle(on = !this.pkOn, quiet = false) {
    if (!isFpk(this.stageN)) return;
    this.pkOn = on; if (!on) this.fpkLock = '';
    if (!quiet) { sfx.click(); bus.emit(EV.TOAST, on ? `⚔ ${tr('โหมดตีคน: ไล่ตีคนที่ใกล้ที่สุด / คนที่จิ้ม (ไม่ตีมอน)')}` : `🐺 ${tr('กลับมาตีมอน')}`, on ? '#ff8a6a' : '#c8e8a0'); }
    bus.emit('fpk:pk', on);
  }
  /** the hero to hit now: the locked one, else the nearest in sight (which then is locked) */
  pkTarget() {
    const o0 = this.fpkLockOn(); if (o0 || !this.link) return o0;
    const h = this.hero; let best: { o: ReturnType<TopDownScene['fpkLockOn']>; d: number } | null = null;
    const far = this.pkAuto ? 1e9 : 320;   // (🤖 AUTO hit players: anyone on the map)
    for (const o of this.link.others.values()) { const d = Math.hypot(o.x - h.x, o.y - h.y); if (o.hp > 0 && d < far && (this.pkBad.get(o.id) ?? 0) < this.time.now && (!best || d < best.d)) best = { o, d }; }
    if (!best?.o) return null;
    this.fpkLock = best.o.id; return best.o;
  }
  /** "hit people" mode with a hero to go for: walk to them, swing when in reach (AUTO's own step waits) */
  pkStep(time: number): [number, number] | null {
    const o = this.pkTarget(); if (!o) return null;
    const h = this.hero, ranged = isRangedHero(S(), this.F.key), d = Math.hypot(o.x - h.x, o.y - h.y);
    let want = ranged ? 150 : 44;
    if (this.pkAuto) { const s0 = S(); for (const id of currentSkills(s0).slice(0, 4)) { const sk = id ? SKILL_BY_ID[id] : null; if (!sk || sk.kind === 'heal' || sk.kind === 'shield' || sk.kind === 'buff' || (this.skillReady[id] ?? 0) > this.time.now || (s0.mp ?? 0) < sk.mp) continue; want = Math.min(want, ((sk as { range?: number }).range ?? (sk.kind === 'shot' || sk.kind === 'pierce' || sk.kind === 'rain' ? 160 : 70)) - 10); } }   // (🤖 close enough for every skill that is ready)
    if (d > want) {
      // (BaNaNa 2 Dec: "AUTO vs players sometimes lets go and runs to hit monsters mid-fight") a hero standing where the path
      //  finder sees no way (on a prop, by the water) is still chased straight on; only no progress at all for 5 s lets them go
      //  (director 2 Dec: "hunt them until they fall") never let go: no way found = straight at them, the path is planned again
      const ch = this.pkChase; if (!ch || ch.id !== o.id || d < ch.d - 16) this.pkChase = { id: o.id, d, t: time };
      if (time - this.pkChase!.t > 4000) { this.path = null; this.autoTarget = null; this.pkChase = { id: o.id, d, t: time }; }
      const st = this.steer(o, o.x, o.y, time); this.autoBad.delete(o);
      return st ?? [(o.x - h.x) / d, (o.y - h.y) / d];
    }
    this.pkChase = null;
    this.dir = (Math.round((Math.PI / 2 - Math.atan2(o.y - h.y, o.x - h.x)) / (Math.PI / 4)) % 8 + 8) % 8;
    if (this.pkAuto) {   // 🤖 every skill that is ready (heals / shields when they help), then the swing
      const s = S(), dd = derive(s);
      for (let i = 0; i < 4; i++) {
        const id = currentSkills(s)[i], sk = id ? SKILL_BY_ID[id] : null;
        if (!sk || (this.skillReady[id] ?? 0) > this.time.now || (s.mp ?? 0) < sk.mp) continue;
        if (sk.kind === 'heal' && s.hp > dd.maxHp * 0.6) continue;
        if (sk.kind === 'shield' && s.hp > dd.maxHp * 0.85) continue;
        if (sk.kind !== 'heal' && sk.kind !== 'shield' && sk.kind !== 'buff' && d > ((sk as { range?: number }).range ?? (sk.kind === 'shot' || sk.kind === 'pierce' || sk.kind === 'rain' ? 160 : 70))) continue;   // (the skill's own reach — every one that is ready goes off, one after another)
        this.castSkill(i); return [0, 0];
      }
    }
    this.attack();
    return [0, 0];
  }
  fpkLock = ''; fpkLockG?: Phaser.GameObjects.Graphics; fpkLockT?: Phaser.GameObjects.Text;
  /** the locked hero, if still here, standing and in sight (else the lock ends) */
  fpkLockOn() {
    if (!this.fpkLock || !this.link) return null;
    const o = this.link.others.get(this.fpkLock);
    if (!o || o.hp <= 0 || (!this.pkAuto && Math.hypot(o.x - this.hero.x, o.y - this.hero.y) > 520)) { this.fpkLock = ''; return null; }
    return o;
  }
  /** a tap on a hero locks on (on the locked one: lets go); true = the tap was used */
  fpkTapLock(p: Phaser.Input.Pointer) {
    if (!this.link || this.dead) return false;
    const w = this.cameras.main.getWorldPoint(p.x, p.y); let best: { id: string; name: string; d: number } | null = null;
    for (const o of this.link.others.values()) { const d = Math.hypot(o.x - w.x, o.y - 16 - w.y); if (d < 24 && o.hp > 0 && (!best || d < best.d)) best = { id: o.id, name: (o as { name?: string }).name ?? '', d }; }
    if (!best) return false;
    sfx.click();
    if (this.fpkLock === best.id && this.pkOn) { this.pkToggle(false, true); bus.emit(EV.TOAST, `🎯 ${tr('ปลดล็อคเป้า')}`, '#c8c8c8'); return true; }
    this.fpkLock = best.id; this.pkToggle(true, true); bus.emit(EV.TOAST, `🎯 ${tr('ล็อคเป้า')}: ${best.name}`, '#ff8a6a');
    return true;
  }
  /** the red ring under the locked hero, every frame */
  fpkLockDraw() {
    const o = this.pkActive() ? this.fpkLockOn() : null;
    this.combat.pvpOnly = this.pkActive();   // (🩸 director 2 Dec: hitting people is apart from monsters, 100% — in this mode no swing / skill ever touches a monster, target or not)
    if (!o) { this.fpkLockG?.clear(); this.fpkLockT?.setVisible(false); return; }
    if (!this.fpkLockG?.active) this.fpkLockG = this.add.graphics();
    if (!this.fpkLockT?.active) this.fpkLockT = this.add.text(0, 0, '🎯', { fontFamily: 'sans-serif', fontSize: '10px', resolution: 6 }).setOrigin(0.5, 1);
    const t = this.time.now / 1000, pul = 1 + Math.sin(t * 6) * 0.08;
    this.fpkLockG.clear().setDepth(o.y - 1).lineStyle(2, 0xff2a2a, 0.95).strokeEllipse(o.x, o.y + 2, 30 * pul, 12 * pul).lineStyle(1, 0xffd07a, 0.8).strokeEllipse(o.x, o.y + 2, 38 * pul, 16 * pul);
    this.fpkLockT.setVisible(true).setPosition(o.x, o.y - 52 + Math.sin(t * 4) * 2).setDepth(99996);
  }
  /** 🩸 the throne banner + the kill feed (DOM, top of the screen, small — director 1 Dec: "who rules the map, live; a feed
   *  beside: who felled whom") */
  fpkHud() {
    let box = document.getElementById('mc-fpk');
    if (!box) {
      box = document.createElement('div'); box.id = 'mc-fpk';
      box.style.cssText = 'position:fixed;left:calc(env(safe-area-inset-left,0px) + 52px);top:calc(env(safe-area-inset-top,0px) + 96px);z-index:6;pointer-events:none;font:700 11px system-ui;display:flex;flex-direction:column;gap:3px;max-width:270px';
      box.innerHTML = '<div id="mc-fpk-k" style="padding:3px 8px;border-radius:8px;background:rgba(50,8,8,.82);border:1px solid #d9a03a;color:#ffe07a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div><div id="mc-fpk-f" style="display:flex;flex-direction:column;gap:2px"></div>';
      document.body.appendChild(box); this.events.once('shutdown', () => document.getElementById('mc-fpk')?.remove());
    }
    return box;
  }
  fpkThrone(e: { id: string; name: string; n: number }, me: string) {
    if (!isFpk(this.stageN)) return;
    const el = this.fpkHud().querySelector<HTMLDivElement>('#mc-fpk-k'); if (!el) return;
    const nm = (t: string) => t.replace(/[<>&"]/g, '');
    el.innerHTML = e.id ? `👑 ${tr('ผู้ครองบัลลังก์')}: <span style="color:${e.id === me ? '#7aff9a' : '#ffffff'}">${nm(e.name)}</span> 🔥${e.n}` : `👑 ${tr('บัลลังก์ว่าง — ล้มผู้เล่นเพื่อครอง')}`;
    if (e.id === me) { bus.emit(EV.TOAST, `👑 ${tr('คุณครองบัลลังก์ดินแดนไร้กฎ!')}`, '#ffe07a'); }
  }
  fpkFeed(e: { id: string; name: string; by: string; kname: string }, me: string) {
    const f = this.fpkHud().querySelector<HTMLDivElement>('#mc-fpk-f'); if (!f) return;
    const nm = (t: string) => t.replace(/[<>&"]/g, ''), row = document.createElement('div');
    const mine = e.by === me || e.id === me;
    row.style.cssText = `padding:2px 7px;border-radius:6px;background:rgba(0,0,0,${mine ? 0.75 : 0.55});color:#f3e6c4;font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .6s`;
    row.innerHTML = `⚔ <span style="color:${e.by === me ? '#7aff9a' : '#ffb08a'}">${nm(e.kname || '?')}</span> ${tr('ล้ม')} <span style="color:${e.id === me ? '#ff6a5a' : '#ffffff'}">${nm(e.name)}</span>`;
    f.prepend(row); while (f.children.length > 4) f.lastElementChild?.remove();
    window.setTimeout(() => { row.style.opacity = '0'; window.setTimeout(() => row.remove(), 700); }, 9000);
  }
  /** turn to the nearest standing hero in reach and remember it (the room still decides whether it hits) */
  arenaAim(reach = 260) {
    if ((!isArena(this.stageN) && !isFpk(this.stageN)) || !this.link) return;
    if (isRelax(this.stageN) && !RELAX_PVP) return;   // (🕊 no aiming at heroes: PvP off)
    const h = this.hero; let best: { x: number; y: number; d: number } | null = null;
    for (const o of this.link.others.values()) { const d = Math.hypot(o.x - h.x, o.y - h.y); if (d <= reach && o.hp > 0 && (!best || d < best.d)) best = { x: o.x, y: o.y, d }; }
    if (!best) return;
    if (isFpk(this.stageN)) { const o = this.pkActive() ? this.pkTarget() : null; if (!o || Math.hypot(o.x - h.x, o.y - h.y) > reach) return; best = { x: o.x, y: o.y, d: 0 }; }   // (🩸 "hit people" mode: the locked hero only)
    this.dir = (Math.round(Math.atan2(best.x - h.x, best.y - h.y) / (Math.PI / 4)) + 8) % 8;
    this.arenaTgt = { x: best.x, y: best.y - 18, at: this.time.now };
  }
  heroDie() {
    if (isArena(this.stageN)) { this.arenaDie(); return; }
    if (this.dead) return;
    this.dead = true; this.attacking = false;
    const h = this.hero;
    this.deathFx(h, 0xbfe8ff, () => {
      if (this.bv && this.bv.started && !this.bv.done) { bus.emit(EV.TOAST, '💀 คุณตกรอบ — ดูทีมสู้ต่อ หรือกด 🏠 กลับบ้าน (ของที่ฟาร์มได้ไม่หาย)', '#ffb08a'); this.bv.fallen(() => this.brHome()); return; }   // (⚔ team round: out — watch your team)
      if (this.rv?.started && !this.rv.done) { bus.emit(EV.TOAST, '💀 คุณล้มแล้ว — ดูเพื่อนป้องกันต่อ หรือกด 🏠 กลับบ้าน (กลับมาช่วยรอบนี้ไม่ได้แล้ว • ไม่เสียของ)', '#ffb08a'); this.rv.fallen(() => this.raidBack()); return; }   // (⚔ the raid: watch until the end)
      if (this.stageN) { if (this.stageN <= 50 && S().auto) abDied(S().name ?? ''); this.time.delayedCall(1200, () => { const s0 = S(); s0.hp = derive(s0).maxHp; saveGame(s0); showWait(); this.time.delayedCall(30, () => this.scene.restart({ stage: 0 })); }); return; }
      this.time.delayedCall(900, () => {
        const sp = this.spawnPoint(); h.setPosition(sp.x, sp.y).setAngle(0).setAlpha(0).setVisible(true).clearTint();
        setIdle(h, this.F.key, 0);
        this.tweens.add({ targets: h, alpha: 1, duration: 500, onComplete: () => { this.dead = false; } });
        this.shadow.setAlpha(0.5);
      });
    });
  }

  /** Code-made death: white flash → knock back and topple → burst into the sprite's own pixels → a soul rises. */
  deathFx(sp: Phaser.GameObjects.Sprite, soul: number, done?: () => void) {
    sp.anims.stop();
    const back = this.dir >= 1 && this.dir <= 3 ? -1 : this.dir >= 5 && this.dir <= 7 ? 1 : (Math.random() < 0.5 ? -1 : 1);
    sp.setTintFill(0xffffff);
    this.time.delayedCall(70, () => sp.clearTint());
    this.tweens.add({ targets: sp, x: sp.x + back * 7, duration: 180, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: sp, y: sp.y - 5, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: sp, angle: back * 82, duration: 260, delay: 60, ease: 'Quad.easeIn', onComplete: () => {
      this.burst(sp, soul);
      sp.setVisible(false);
      this.tweens.add({ targets: this.shadow, alpha: 0, duration: 400 });
      done?.();
    } });
  }

  burst(sp: Phaser.GameObjects.Sprite, soul: number) {
    const fr = sp.frame, src = fr.source.image as HTMLImageElement | HTMLCanvasElement;
    const cv = document.createElement('canvas'); cv.width = fr.cutWidth; cv.height = fr.cutHeight;
    const ctx = cv.getContext('2d')!; ctx.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    const ox = sp.originX * cv.width, oy = sp.originY * cv.height;
    const a = Phaser.Math.DegToRad(sp.angle), ca = Math.cos(a), sa = Math.sin(a);
    for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) {
      const o = (y * cv.width + x) * 4;
      if (d[o + 3] < 128) continue;
      const lx = x - ox, ly = y - oy;
      const wx = sp.x + lx * ca - ly * sa, wy = sp.y + lx * sa + ly * ca;
      const r = this.add.rectangle(wx, wy, 2, 2, (d[o] << 16) | (d[o + 1] << 8) | d[o + 2]).setDepth(sp.y + 1);
      const ang = Math.atan2(wy - (sp.y - 12), wx - sp.x) + (Math.random() - 0.5) * 0.8, spd = 10 + Math.random() * 26;
      this.tweens.add({ targets: r, x: wx + Math.cos(ang) * spd, y: wy + Math.sin(ang) * spd * 0.6 + 6 + Math.random() * 8,
        alpha: 0, angle: (Math.random() - 0.5) * 180, duration: 500 + Math.random() * 500, ease: 'Quad.easeOut', onComplete: () => r.destroy() });
    }
    const g = this.add.image(sp.x, sp.y - 14, 'td_glow').setScale(0.28).setTint(soul).setBlendMode(Phaser.BlendModes.ADD).setDepth(99991);
    const core = this.add.circle(sp.x, sp.y - 14, 2, soul).setDepth(99992);
    this.tweens.add({ targets: [g, core], y: sp.y - 48, alpha: 0, duration: 1300, ease: 'Sine.easeOut', onComplete: () => { g.destroy(); core.destroy(); } });
    this.tweens.add({ targets: g, scale: 0.45, duration: 1300 });
  }

  attacking = false;
  // ---------- gathering (gathering outfit + axe / pickaxe) ----------
  nodes: { x: number; y: number; kind: 'wood' | 'stone'; im: Phaser.GameObjects.Image; hp: number; until: number; vein?: Vein; sc: number; glow?: Phaser.GameObjects.Image; stump?: Phaser.GameObjects.Image; timer?: Phaser.GameObjects.Text }[] = [];
  gatherTipT = 0;
  addNode(im: Phaser.GameObjects.Image | null, x: number, y: number, kind: 'wood' | 'stone', vein?: Vein) { if (im) this.nodes.push({ x, y, kind, im, hp: vein?.rare ? 6 : 4, until: 0, vein, sc: im.scaleX }); }
  nearNode(r = 40) {
    const h = this.hero, now = this.time.now;
    let best: (typeof this.nodes)[number] | null = null, bd = r;
    for (const n of this.nodes) { if (n.until > now) continue; const d = Math.hypot(n.x - h.x, (n.y - h.y) * 1.3); if (d < bd) { bd = d; best = n; } }
    return best;
  }
  gathering() { return S().outfit === 'gather'; }
  gather(n: (typeof this.nodes)[number]) {
    if (n.vein && S().level < n.vein.req) { if (this.time.now > this.gatherTipT) { this.gatherTipT = this.time.now + 3000; bus.emit(EV.TOAST, `ต้องเลเวล ${n.vein.req} ถึงจะขุดแร่ที่นี่ได้`, '#ff8a6a'); } return; }
    const h = this.hero, anim = n.kind === 'wood' ? 'chop' : 'mine', key = this.F.key;
    this.dir = (Math.round((Math.PI / 2 - Math.atan2(n.y - h.y, n.x - h.x)) / (Math.PI / 4)) % 8 + 8) % 8;
    this.attacking = true;
    const done = () => {
      this.attacking = false; setIdle(h, key, this.dir);
      const ga = { node: this.nodes.indexOf(n), kind: n.kind, pit: n.vein?.pit ?? -1, rare: n.vein?.rare, gold: n.vein?.gold, w: 1 };   // (w: in the Deepwild — the server may have forgotten)
      if (isOnline()) { actServer('gather', ga).then(r => gathered(r)); return; }   // the server rolls the ore / gems
      gathered(act('gather', ga));
    };
    const gathered = (r: ReturnType<typeof act<'gather'>>) => {
      const s = S(), h = this.hero;
      if (!refused(r)) this.tutGathered = true;
      if (!refused(r)) for (const t of dailyToasts((r as { daily?: unknown }).daily)) bus.emit(EV.TOAST, t, '#9fffb0');   // (☀ counted by the server)
      if (refused(r) && r.refused === 'tired' && this.farm) this.stopFarm('⚡ หมดแรง — หยุดฟาร์มออโต้ (ฟื้นแรง: นอนเตียงบ้าน / ยาฟื้นแรงที่ร้านค้า / รอฟื้นเองชั่วโมงละ 60)');
      if (refused(r) && r.refused === 'tired') { if (this.time.now > this.gatherTipT) { this.gatherTipT = this.time.now + 6000; bus.emit(EV.TOAST, '⚡ หมดแรงเก็บของ — ฟื้นแรงได้: นอนเตียงในบ้าน • ยาฟื้นแรง (ร้านค้า) • รอฟื้นเองชั่วโมงละ 60 • รีเซ็ตเที่ยงคืน', '#ffb080'); } return; }
      if (refused(r)) { if (r.refused === 'level') bus.emit(EV.TOAST, `ต้องเลเวล ${n.vein?.req} ถึงจะขุดแร่ที่นี่ได้`, '#ff8a6a'); return; }
      fx2(this, n.kind === 'wood' ? 'fx_chop' : 'fx_mine', n.x + (h.x < n.x ? -8 : 8), n.y - 14, 99952, 0.9);
      if (r.amt) this.combat.float(n.x, n.y - 30, `${n.kind === 'wood' ? '🪵' : '🪨'}+${r.amt}`, '#ffd8a0', 10);
      if (s.res[n.kind] >= resCap(s) && this.time.now > this.gatherTipT) { this.gatherTipT = this.time.now + 8000; bus.emit(EV.TOAST, '📦 คลังเต็ม! ของล้นทิ้ง — อัปเกรดโกดังหรือใช้ทรัพยากรก่อน', '#ff8a6a'); }
      if (r.ore) this.combat.float(n.x + 10, n.y - 42, `+${r.oreQty} ${itemDef(r.ore).name}`, '#c8e8ff', 9);
      if (this.farm && n.vein) this.farm.got.ore += r.oreQty ?? 0;
      if (r.gold) this.combat.float(n.x - 10, n.y - 52, `💰 +${r.gold}G`, '#ffd84a', 10);
      if (r.gem) { fx2(this, 'fx_ore_rare', n.x, n.y - 24, 99953, 1.1); this.combat.vfx.star(n.x, n.y - 20, 0xff9cff, 1.6); this.combat.float(n.x, n.y - 62, `💎 ${itemDef(r.gem).name}!`, '#ff9cff', 12); bus.emit(EV.TOAST, `พบแร่หายาก! ${itemDef(r.gem).name}`, '#ff9cff'); bus.emit('loot:popup', { id: r.gem, rar: itemDef(r.gem).rarity }); saveGame(s); }
      this.tweens.add({ targets: n.im, x: n.im.x + 2, duration: 40, yoyo: true, repeat: 2 });
      n.hp--;
      if (n.hp <= 0) this.depleteNode(n, n.vein?.rare ? 240000 : this.wild ? 45000 : 90000);
      bus.emit(EV.STATE_CHANGED);
    };
    this.time.delayedCall(hitMs(key, anim, 380), () => (n.kind === 'wood' ? sfx.chop() : sfx.mine()));   // the thud on the frame the tool lands
    if (playAnim(h, key, anim, this.dir, false) || playAnim(h, key, 'attack', this.dir, false)) h.once('animationcomplete', done);
    else this.time.delayedCall(500, done);
  }

  // ---------- tutorial: first five minutes ----------
  tutDist = 0; tutLast = { x: 0, y: 0 }; tutAttacked = false; tutGathered = false; tutT = 0;
  updateTutorial(time: number) {
    const s = S() as ReturnType<typeof S> & { tut?: number; tutBase?: number; tdKills?: number; tdq?: { i: number } };
    if (!tutActive(s) || time - this.tutT < 300) return; this.tutT = time;
    const h = this.hero; this.tutDist += Math.hypot(h.x - this.tutLast.x, h.y - this.tutLast.y); this.tutLast = { x: h.x, y: h.y };
    const st = tutStep(s), mon = this.stageN >= 1 && this.stageN <= 50;
    const done = [this.tutDist > 120, this.tutAttacked, mon, mon && (s.tdKills ?? 0) - (s.tutBase ?? 0) >= 3, (s.tdq?.i ?? 0) >= 1, !!s.auto, !this.stageN, this.wild, this.tutGathered][st];
    if (!done) return;
    s.tut = st + 1;
    if (s.tut === 3) s.tutBase = s.tdKills ?? 0;
    this.tutDist = 0; this.tutAttacked = false;
    if (s.tut >= TUT_STEPS.length) { if (!refused(act('tutorialDone', {}))) bus.emit(EV.TOAST, '🎓 จบการสอนเล่น! ได้รับ 💰300 + ยา 5 + ม้วนกลับ 2', '#ffd84a'); this.levelUpFx(); }
    else { sfx.pickup(); bus.emit(EV.TOAST, '✔ ' + TUT_STEPS[st], '#9fffb0'); }
    saveGame(s); bus.emit(EV.STATE_CHANGED);
  }
  /** where the tutorial wants the hero to go (the guide arrow points there) */
  tutTarget(): { x: number; y: number; label: string } | null {
    const s = S(); if (!tutActive(s)) return null;
    const st = tutStep(s), por = (to: number | 'select') => this.portals.find(p => p.to === to);
    const p = st === 2 ? por('select') : st === 6 ? por(0) : st === 7 ? por(WILD) : null;
    if (p) return { x: p.x, y: p.y, label: st === 2 ? 'ประตูแผนที่' : st === 6 ? 'กลับหมู่บ้าน' : 'ป่าดงดิบ' };
    if (st === 3) { const m = this.combat.nearest(2000).find(q => !q.animal); if (m) return { x: m.x, y: m.y, label: m.m.name }; }
    if (st === 8) { const n = this.nearNode(3000); if (n) return { x: n.x, y: n.y, label: n.kind === 'wood' ? 'ต้นไม้' : 'ก้อนหิน' }; }
    return null;
  }
  tutText() { const s = S(); return tutActive(s) ? `🎓 ${tutStep(s) + 1}/${TUT_STEPS.length}  ${TUT_STEPS[tutStep(s)]}` : ''; }
  titleTx!: Phaser.GameObjects.Text;
  stepT = 0; unstuckT = 0; pocketX = 0; pocketY = 0; pocketT = 0;
  /** the hero's feet fit here (the same test walking uses) */
  canStand(x: number, y: number) { return !this.isBlocked(x - 5, y) && !this.isBlocked(x + 5, y) && !this.isBlocked(x, y - 2) && !this.isBlocked(x, y + 1); }
  /** path grid with the area reachable from the map's entrance marked */
  openGrid() {
    this.grid ??= new PathGrid(MW, MH, (x, y) => this.isBlocked(x, y));
    if (!this.grid.reach) { const e = this.portals[0] ?? { x: this.hero.x, y: this.hero.y }; this.grid.flood(e.x, e.y); }
    return this.grid;
  }
  /** a skill / knockback may put the hero here: feet fit and it is part of the walkable map (not a closed pocket) */
  canLand(x: number, y: number) { return this.heroCanStand(x, y) && this.heroGrid().near(x, y); }   // (the hero's own test: props don't stop a dash / leap on a monster map)
  /** the hero's path grid (props walkable on a monster map), the area reachable from the entrance marked */
  heroGrid() {
    this.hgrid ??= new PathGrid(MW, MH, (x, y) => this.heroBlocked(x, y));
    if (!this.hgrid.reach) { const e = this.portals[0] ?? { x: this.hero.x, y: this.hero.y }; this.hgrid.flood(e.x, e.y); }
    return this.hgrid;
  }
  /** nearest good landing spot to (x, y) within ~30 px, or null */
  landing(x: number, y: number) { if (this.canLand(x, y)) return { x, y }; return this.heroGrid().rescue(x, y, 5); }
  /** other players who may grab loot (simulated crowd in the Deepwild) */
  others() { const c = this.crowd; return c ? c.list.map(p => ({ x: p.x, y: p.y, name: p.name, grab: (x: number, y: number) => c.grab(p, x, y, this.time.now) })) : []; }
  stunUntil = 0;
  /** animal kick: pushed back a little and dazed (can't move or swing) */
  stunHero(ms: number, fx: number, fy: number) {
    const h = this.hero, a = Math.atan2(h.y - fy, h.x - fx);
    for (let i = 0; i < 18; i += 2) { const nx = h.x + Math.cos(a) * 2, ny = h.y + Math.sin(a) * 2; if (!this.heroCanStand(nx, ny)) break; h.x = nx; h.y = ny; }
    this.stunUntil = this.time.now + ms; this.attacking = false; setIdle(h, this.F.key, this.dir);
    h.setTintFill(0xfff0a0); this.time.delayedCall(90, () => h.clearTint());
    this.combat.float(h.x, h.y - 46, '💫 มึน!', '#ffe080', 10);
    this.combat.vfx.dust?.(h.x, h.y);
  }
  /** a tree cut down leaves a stump, a mined rock leaves rubble; a countdown shows when it grows back */
  depleteNode(n: (typeof this.nodes)[number], ms: number) {
    n.until = this.time.now + ms; n.hp = n.vein?.rare ? 6 : 4;
    this.tweens.killTweensOf(n.im); n.im.setVisible(false); n.glow?.setVisible(false);
    this.faded.delete(n.im);
    const wood = n.kind === 'wood', key = wood ? `o_stump_${Math.floor(Math.random() * 5)}` : `o_pebble_${Math.floor(Math.random() * 6)}`;
    n.stump = this.add.image(n.x, n.y, key).setOrigin(0.5, 0.85).setDepth(n.y).setScale(wood ? (n.im.width > 150 ? 1.5 : 1.15) : 1.3);
    this.combat.vfx.dust(n.x, n.y - 4, 10, wood ? 34 : 24);
    n.timer = this.add.text(n.x, n.y - (wood ? 44 : 22), '', { fontFamily: 'sans-serif', fontSize: '7px', color: '#e8dcc0', stroke: '#0b0f0c', strokeThickness: 3, resolution: 6 }).setOrigin(0.5).setDepth(99990);
    this.time.delayedCall(ms, () => {
      if (!n.im.active) return;
      n.stump?.destroy(); n.stump = undefined; n.timer?.destroy(); n.timer = undefined;
      n.im.setVisible(true).setAlpha(0).setScale(n.sc * 0.25); n.glow?.setVisible(true);
      this.tweens.add({ targets: n.im, alpha: 1, scale: n.sc, duration: 700, ease: 'Back.easeOut' });
    });
  }
  nodeT = 0;
  /** countdown text over stumps / rubble near the hero */
  updateNodeTimers(time: number) {
    if (time - this.nodeT < 250) return; this.nodeT = time;
    const h = this.hero;
    for (const n of this.nodes) {
      if (!n.timer) continue;
      const near = Math.abs(n.x - h.x) < 320 && Math.abs(n.y - h.y) < 220, left = Math.max(0, Math.ceil((n.until - time) / 1000));
      n.timer.setVisible(near).setText(near ? `⏳ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '');
    }
  }
  attack(noGather = false) {   // (noGather: AUTO is after an animal — do not chop the tree it happens to stand by)
    if (this.time.now < this.stunUntil) return;
    this.rideBlockT = this.time.now + 2500;   // off the mount to fight / gather
    this.tutAttacked = true;
    if (this.dead || this.attacking || this.panelBlocks || this.selectUi) return;
    const node = this.nearNode();
    if (node && this.gathering() && !noGather) { this.gather(node); return; }
    if (node && this.time.now > this.gatherTipT && !this.combat.nearest(90).length) { this.gatherTipT = this.time.now + 20000; bus.emit(EV.TOAST, 'อยากตัดไม้/ขุดหิน? สวมชุดหาทรัพยากรที่ปุ่ม 👕 ชุด ด้านบน', '#ffd8a0'); }
    if (!hasAnim(this.F.key, this.swing)) return;
    // (director 22 Nov: "the god forms swing so fast, on AUTO it never stops") swings used to follow the swing animation
    // only (one every 0.5 s for every hero); now they follow the hero's attack speed. Each hit carries its share, so the
    // damage per second is what it was — fewer, heavier hits for the slow, faster swings for the quick (monster maps only)
    const paced = !!this.stageN && !isPvp(this.stageN), gap = paced ? derive(S()).attackInterval : 0;
    if (paced && this.time.now < this.atkReady) return;
    if (paced) this.atkReady = this.time.now + gap;
    this.attacking = true;
    const h = this.hero;
    const F = this.F;
    playAnim(h, F.key, this.swing, this.dir, false); this.link?.hit(this.swing, this.dir);
    h.anims.timeScale = paced && gap < SWING_MS ? SWING_MS / gap : 1;   // (very fast heroes: the swing plays quicker)
    this.time.delayedCall(Math.max(60, hitMs(F.key, this.swing, 210) - 90), () => sfx.atk(atkLine(S().cls, F.key)));   // the whoosh / twang / shimmer just before the weapon lands — by class (director 25 Nov)
    { const sd = this.wild ? null : skinShown(S()), def = sd ? SKIN_BY_ID[sd] : undefined;   // (💎 director 25 Nov: a skin's normal hit shows even with nothing to hit — the village too)
      if (def && (!this.stageN || !this.combat.nearest(40).length)) this.time.delayedCall(Math.max(60, hitMs(F.key, this.swing, 210)), () => { const fx = Math.sin(this.dir * Math.PI / 4), fy = Math.cos(this.dir * Math.PI / 4); skinFxAt(this, def, 'hit', this.hero.x + fx * 22, this.hero.y - 18 + fy * 10, this.hero.y + 3, { flip: fx < -0.2 }); }); }
    if (this.stageN) { this.arenaAim(180); this.combat.heroAttack(F.key, paced ? gap / SWING_MS : 1); this.pvpStrike('atk'); }
    else if (this.defense) this.defense.heroAttack(F.key);
    else if (this.raid) this.raid.heroAttack(F.key);
    h.once('animationcomplete', () => { this.attacking = false; h.anims.timeScale = 1; setIdle(h, F.key, this.dir); });
  }
  /** the next normal swing may start at (monster maps: paced by attack speed) */
  atkReady = 0;

  update(time: number, dt: number) {
    let mx = 0, my = 0;
    this.culler?.update(this.cameras.main, time);
    this.label.setVisible(false);
    const s1 = S();
    if (this.F.key !== this.heroKeyNow) { this.heroKeyNow = this.F.key; ensurePfx(this, pfxFor(currentSkills(S()))); if (!this.attacking && !this.dead) setIdle(this.hero, this.F.key, this.dir); this.levelUpFx('transform'); }
    if (this.lastLevel && s1.level > this.lastLevel) { this.levelUpFx(); if (nextForm(s1) !== null) bus.emit(EV.TOAST, s1.tier === 0 ? 'ถึงเลเวล 10! กลับหมู่บ้านไปหาผู้เฒ่าเพื่อเลือกสายอาชีพ' : 'เปลี่ยนร่างได้แล้ว! แตะปุ่ม ✨ ด้านบน', '#ffd84a'); bus.emit(EV.STATE_CHANGED); }
    this.lastLevel = s1.level;
    this.updateTutorial(time);
    if (this.wild) this.updateNodeTimers(time);
    this.updatePlots(time); this.updateAction(time); this.updateGuide(time); this.updateOcclusion(time);
    if (this.stageN && !this.wild && !this.dungeon && time > this.supT) { this.supT = time + 15000; this.supplyStep(); }
    if ((this.stageN && !this.wild) || this.raid || this.defense) this.potionStep();
    if (!this.stageN && !this.gv) { const h = isHungry(s1); if (h && !this.hungryWarned) bus.emit(EV.TOAST, 'ชาวบ้านหิว! อาหารหมดคลัง อาคารผลิตได้แค่ครึ่งเดียว — ไปล่าสัตว์ที่ป่าดงดิบ', '#ff8a6a'); this.hungryWarned = h; }
    if (this.ui?.panels.isOpen) { this.resetJoy(); }
    const k = this.keys;
    if (k && !this.ui?.panels.isOpen) { mx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0); my = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0); }
    const R = this.scale.height / 9 * uiOpt(S()).btn;
    if (this.joy.id >= 0) {
      const l = Math.hypot(this.joy.dx, this.joy.dy);
      if (l > 6) { mx = this.joy.dx / l; my = this.joy.dy / l; }
    }
    if (mx || my) this.manualT = time;
    if ((mx || my || S().auto) && this.walkGoal) { this.walkStop(); this.navGo = null; }   // (the stick or AUTO takes over — and the quest walk is called off)
    if (follow.id && (mx || my)) { setFollow(''); bus.emit(EV.TOAST, '👣 เลิกเดินตามแล้ว (ขยับเอง)', '#ffd8a0'); }   // (👣 the stick takes over)
    else if (follow.id && !this.dead && !this.attacking && !this.panelBlocks && !this.selectUi) { const f = this.followStep(time); if (f) [mx, my] = f; }
    let pkMoved = false;
    if (this.pkActive() && !mx && !my && !this.dead && !this.attacking && !this.panelBlocks && !this.selectUi) { const r = this.pkStep(time); if (r) { [mx, my] = r; pkMoved = true; } }   // (🩸 hitting heroes: a hero to go for comes first)
    if (pkMoved) { /* the hunt for a hero */ }
    else if (this.pkActive() && !mx && !my && !this.dead) { [mx, my] = [0, 0]; if (time > this.pkNoneT) { this.pkNoneT = time + 8000; bus.emit(EV.TOAST, `⚔ ${tr(this.pkAuto ? 'ไม่มีผู้เล่นอื่นในแมพ — ออโต้ตีคนรออยู่' : 'ไม่มีผู้เล่นในระยะ')}`, '#ffb08a'); } }   // (🤖 nobody to hit: stand still and say so — never monsters, director 2 Dec)
    else if (S().auto && !mx && !my && !this.dead && !this.attacking && !this.panelBlocks && !this.selectUi) [mx, my] = this.autoStep(time);
    else if (this.walkGoal && !this.dead && !this.attacking && !this.panelBlocks && !this.selectUi) [mx, my] = this.walkStep(time);
    const len = Math.hypot(mx, my);
    const h = this.hero; this.heroMoving = false;
    if (this.dead) { /* dying */ } else if (time < this.stunUntil) { /* dazed */ } else if (this.attacking) { /* finish the swing first */ } else if (len > 0) {
      mx /= len; my /= len;
      const wg = isPvp(this.stageN) ? null : activeWing(S());   // (⚔ battlefield: no speed bought with diamonds)
      // (director 27 Nov: wings stay on while riding — the faster of the two counts, they never add up)
      const walkK = (vipActive(S()) && !isPvp(this.stageN) ? VIP_WALK : 1) * (isPvp(this.stageN) ? 1 : wg ? wingSpeed(wg) : activePet(S()) ? CLOUD_SPEED : 1);
      const sp = 108 * (this.riding ? Math.max(rideSpeed(MOUNTS[this.riding.id].speed, this.riding.skin), wg ? walkK : 1) : walkK) * dt / 1000;   // (⛈ storm cloud +5%)   // VIP walks x1.15 (mounts faster)   // director: a little faster (was 92); a mount faster still (dragon > horse)
      this.heroMoving = true;
      const nx = h.x + mx * sp, ny = h.y + my * sp;
      const ok = (x: number, y: number) => this.heroCanStand(x, y), x0 = h.x, y0 = h.y;
      if (ok(nx, h.y)) h.x = nx;
      if (ok(h.x, ny)) h.y = ny;
      if (h.x === x0 && h.y === y0) {   // (head-on into a rock / tree corner: slide round it — turn a little either way first)
        for (const da of [0.6, -0.6, 1.2, -1.2]) { const a = Math.atan2(my, mx) + da * (S().auto ? (Math.floor(time / 1500) % 2 ? 1 : -1) : 1), px = h.x + Math.cos(a) * sp, py = h.y + Math.sin(a) * sp; if (ok(px, py)) { h.x = px; h.y = py; break; } }
      }
      const ang = Math.atan2(my, mx);                       // 0 = east
      this.dir = (Math.round(((Math.PI / 2 - ang) / (Math.PI / 4))) % 8 + 8) % 8;   // 0 = south
      if (this.wingLift > 0) setIdle(h, this.F.key, this.dir); else playAnim(h, this.F.key, 'walk', this.dir);   // (🪽 flying: the legs stay still)
      if (time > this.stepT && !this.wingLift) { this.stepT = time + 310; sfx.step(); }
    } else if (h.anims.isPlaying && !this.attacking && !this.dead) {
      setIdle(h, this.F.key, this.dir);
    }
    h.setDepth(h.y);
    if (this.stageN) this.combat.update(time, dt);
    this.crowd?.update(time, dt);
    this.hunters?.update(time, dt);
    { // ⚔ the upgrade circle (+5 gold runes, +10 red fire) — it takes the place of the plain fight ring
      const t = upgTier(weaponUpg(S()));
      if (this.upgRing && this.upgRing.tier !== t) { this.upgRing.destroy(); this.upgRing = undefined; }
      if (t && !this.upgRing) this.upgRing = new UpgRing(this, t);
      this.upgRing?.update(Math.round(h.x), Math.round(h.y), time, (h.visible || !!this.riding) && !this.dead);
    }
    {   // ⚔ AUTO's hunting circle on the ground (settings: range)
      const ar = autoOf(S(), vipActive(S())).aRange, hm = this.autoHome, on = !!ar && !!hm && S().auto && !!this.stageN && !this.wild && hm.n === this.stageN;
      if (on) { this.autoRing ??= this.add.graphics().setDepth(2); this.autoRing.clear().lineStyle(1.5, 0xffe07a, 0.28 + Math.sin(time / 400) * 0.08).strokeCircle(hm!.x, hm!.y, ar).setVisible(true); }
      else this.autoRing?.setVisible(false);
    }
    if (this.supAura) this.supAura.setVisible(h.visible && !this.dead && !this.fAura).setPosition(h.x, h.y + 2).setDepth(h.y - 4);
    if (this.heroRing) { const fight = (!!this.stageN && !this.wild) || !!this.raid || !!this.defense; this.heroRing.setVisible(fight && h.visible && !this.dead && !this.upgRing).setPosition(h.x, h.y - 1).setDepth(h.y - 3); }   // (centred on the feet — 2px lower read as floating, director)
    { // riding: on when a mount is chosen, outdoors, not in a fight / at work (attacks and gathering get off for 2.5 s)
      const want = isPvp(this.stageN) ? null : mountOn(S()), can = !!want && this.inside < 0 && !this.dead && time > this.rideBlockT && mountReady(this, want);
      const skin = want === 'horse' ? activeHorseSkin(S()) : null;
      if (can && (!this.riding || this.riding.id !== want || this.riding.skin !== skin)) { this.riding?.destroy(); this.riding = new Riding(this, want!, h.x, h.y, skin); this.combat.vfx.dust(h.x, h.y, 6, 16); }
      else if (!can && this.riding) { this.riding.destroy(); this.riding = undefined; this.combat.vfx.dust(h.x, h.y, 6, 16); if (h.alpha === 0) h.setAlpha(1); }
      if (this.riding) { this.riding.update(h.x, h.y, this.dir, this.heroMoving, this.F.key, h.scaleX, time); h.setAlpha(0); }
    }
    {   // 🪽 the wings: float (legs still, the shadow stays on the ground), flap; on the ground while gathering in the Deepwild
      const w = this.dead || this.inside >= 0 || isPvp(this.stageN) ? null : activeWing(S()), id = w?.id ?? '';
      if (this.wingView && this.wingView.id !== id) { this.wingView.destroy(); this.wingView = undefined; }
      if (id && !this.wingView) this.wingView = new WingView(this, id);
      const grounded = !w || !!this.riding || (this.wild && S().outfit === 'gather');   // (on a mount: the mount carries the hero, no floating)
      this.wingLift = grounded ? 0 : WING_LIFT + Math.sin(time / 230) * 1.5;
      liftSprite(h, this.wingLift);
      const body = headH(this, this.F.key) * h.scaleY;
      if (this.riding) this.wingView?.ride(this.riding, body, this.dir, this.heroMoving, time, !this.dead);   // (🪽 on the rider's back — director 27 Nov)
      else this.wingView?.update(h.x, h.y, this.wingLift, body, this.dir, this.heroMoving, time, h.visible && !this.dead);
    }
    {   // 💫 the fashion aura (or one tried on in the shop): not in PvP, not indoors, not when dead
      const tr = this.fAuraTry && this.fAuraTry.until > Date.now() ? this.fAuraTry.id : null, id = isPvp(this.stageN) || this.inside >= 0 ? '' : tr ?? activeFAura(S()) ?? '';
      if (this.fAura && (this.fAura.id !== id || this.fAura.low !== gfx.low || this.fAura.stale())) { this.fAura.destroy(); this.fAura = undefined; }
      if (id && !this.fAura) this.fAura = new AuraView(this, id, gfx.low);
      this.fAura?.update(h.x, h.y, headH(this, this.F.key) * h.scaleY, this.dir, h.visible && !this.dead, time);
    }
    if (this.pChest) this.chestTick(time);
    if (this.bv) { const now = Date.now(); this.bv.update(now); if (!this.dead && time > this.brZoneT && this.bv.outside(this.hero.x, this.hero.y, now)) { this.brZoneT = time + 3000; bus.emit(EV.TOAST, '⚠ คุณอยู่นอกวง! เลือดลดทุกวินาที — กลับเข้าวงสีแดง', '#ff6a5a'); } }
    if (isFpk(this.stageN)) this.fpkLockDraw();
    if (this.pvpLoot.size && time > this.pvpPickT && !this.dead) { this.pvpPickT = time + 250; for (const [did, l] of this.pvpLoot) if (Math.hypot(l.x - h.x, l.y - h.y) < 30) this.link?.ppick(did); }
    this.updateSkinFx(); this.updateAura();
    this.updatePet(time); this.updateHomeArrow(time);
    if (this.link) {
      const s0 = S(), d0 = derive(s0);
      this.link.pos({ x: Math.round(h.x), y: Math.round(h.y), d: this.dir, f: this.F.key, mv: this.heroMoving ? 1 : 0, hp: Math.round(100 * s0.hp / Math.max(1, d0.maxHp)), a: auraOf(s0, vipTier(s0)), r: this.riding?.id ?? '', lv: s0.level, pe: this.pet ? 1 : 0, fo: this.fox ? 1 : 0, nc: nameColorCode(s0), sk: this.riding?.skin ? 1 : 0, wu: upgTier(weaponUpg(s0)), wg: this.wingView?.id ?? '', au: isPvp(this.stageN) ? '' : activeFAura(s0) ?? '', sn: activeSnake(s0) ? 1 : 0, fy: activeFairy(s0) ? 1 : 0, sq: activeSquidPet(s0) ? 1 : 0 });
      this.bots?.update();
      this.peers?.update(dt);
    }
    this.vpod?.update(time); this.fplz?.update(time);
    // the top of the head (director: the name sits ON the head, never over the face); the HP bar only where there is fighting
    const head = this.riding ? this.riding.headY() : h.y - headH(this, this.F.key) * h.scaleY - this.wingLift, fight = this.fightMap();
    const ttl0 = titleOf(S()), hs = headStack(head, fight, !!ttl0);   // (bar → name → title → bubble, none on another — director 22 Nov)
    this.titleTx.setText(ttl0 ? `「${ttl0}」` : '').setOrigin(0.5, 1).setPosition(Math.round(h.x), Math.round(hs.title)).setVisible(!this.dead && (h.visible || !!this.riding));
    if (this.heroBubble) { if (this.time.now > this.heroBubbleT) { this.heroBubble.destroy(); this.heroBubble = undefined; } else this.heroBubble.setPosition(Math.round(h.x), Math.round(hs.bubble)); }
    if (this.heroBar) {   // the name over the head, the HP bar between them (monster maps only)
      const s0 = S(); this.heroBar.clear();
      if (h.visible && fight) hpBar(this.heroBar, h.x, hs.bar, s0.hp / Math.max(1, derive(s0).maxHp), 24);
      const nm = accountName(); if (nm && s0.name !== nm) s0.name = nm;   // the server's name (it can arrive after the scene opened)
      if (this.heroTag) { if (this.heroTag.text !== s0.name) this.heroTag.setText(s0.name ?? ''); const gold = nameColorCode(s0); if (gold !== this.heroTagGold) { this.heroTagGold = gold; nameStyle(this.heroTag, gold, '#ffe7a0', '#1a1006'); } this.heroTag.setPosition(Math.round(h.x), Math.round(hs.name)).setVisible(h.visible || !!this.riding);
        // 👑 my supporter plate (not on the battlefield — director; hidden when I chose to hide it)
        const st = isPvp(this.stageN) || (s0 as { supHide?: boolean }).supHide ? 0 : supTier(s0), pl = isPvp(this.stageN) ? 0 : plateLook(s0);   // (🎟 the season plate / 🌋 a world boss grand title's plate, when worn)
        if ((st || pl) && !this.heroPlate) this.heroPlate = new SupPlate(this);
        this.heroPlate?.update(this.heroTag, st, !!(st || pl) && !!this.link && plateOver(this.heroTag.x, this.heroTag.y, this.link.others.values()), this.time.now, pl); }
    }
    if (this.raid) this.raid.update(time, dt); else this.town?.update(time, dt);
    this.defense?.update(time, dt);
    if (this.gv && this.inside < 0 && time > this.warT && (this.warSide || WC.war || guildOf(S())?.war)) { this.warT = time + 1000; this.warStep(); }
// never embedded: a forced move (skill, knockback) must not leave the hero where the collision test fails in every direction
    if (!this.dead && time > this.unstuckT && !this.tweens.isTweening(this.hero)) {
      this.unstuckT = time + 300;
      if (!this.heroCanStand(this.hero.x, this.hero.y)) { const p = this.heroGrid().rescue(this.hero.x, this.hero.y); if (p) { this.hero.setPosition(p.x, p.y); this.combat.vfx.dust(p.x, p.y, 6, 20); } }
      // (Zenty 30 Nov, the tower on a panther: "stuck walking, freed only after a while") standing on a good spot that is cut off
      //  from the way in (a pocket between walls / rocks): pushing to move for 1.5 s without moving → out to the nearest spot
      //  that is joined to the entrance. A hero just pushing against a wall on open ground is never moved.
      else {
        const h = this.hero, moved = Math.hypot(h.x - this.pocketX, h.y - this.pocketY) > 3;
        if (moved || !this.heroMoving) { this.pocketX = h.x; this.pocketY = h.y; this.pocketT = time; }
        else if (time - this.pocketT > 1500 && !this.heroGrid().near(h.x, h.y)) {
          const p = this.heroGrid().rescue(h.x, h.y); this.pocketT = time;
          if (p) { h.setPosition(p.x, p.y); this.path = null; this.combat.vfx.dust(p.x, p.y, 6, 20); }
        }
      }
    }
    if (this.cave) this.caveStep(time);
    if (this.tower && !this.dDone && !this.dead && this.dEnd) { const left = Math.ceil((this.dEnd - time) / 1000); for (const w of [60, 30, 10]) if (left <= w && left > 0 && !(this.twWarn & w)) { this.twWarn |= w; towerTime(left); } }   // 🎬 the time running out
    if (this.dungeon && !this.dDone && !this.dead && this.dEnd && time > this.dEnd) { this.dEnd = 0; bus.emit(EV.TOAST, this.tower ? '⏱ หมดเวลา! ออกจากหอคอย' : '⏱ หมดเวลา! ดันเจี้ยนล้มเหลว', '#ff6a5a'); this.time.delayedCall(1500, () => { showWait(); this.scene.restart({ stage: 0 }); }); }
    if (time > this.bountyT) {   // a new wandering lord: announce it once (server-wide in the online game)
      this.bountyT = time + 30000;
      const b = act('bountyInfo', {});
      if (b.slot !== BOUNTY_SEEN && !b.killed && S().level >= STAGES[b.n - 1].req) { BOUNTY_SEEN = b.slot; bus.emit(EV.TOAST, `📢 ค่าหัว! 👑 ${b.name} ปรากฏที่ ${mapName(b.n)} — ดูที่กระดานค่าหัว`, '#ffb04a'); }
    }
    if (this.wild && time > this.onlineT) { this.onlineT = time + 30000; const r = act('wildRooms', { bots: testBots.n }); this.room = r.room; this.online = r.players; }
    else this.village?.update(time, dt);
    // a portal only fires when the hero walks onto it: after closing the stage select (or arriving) they must step off first
    // (the circle lies flat: a wide, low ellipse — touching any of it is enough, no hunting for the middle)
    const onGate = (p: { x: number; y: number }, k: number) => Math.hypot((p.x - h.x) / 32, (p.y - h.y) / 18) < k;
    if (!this.portalArmed && this.portals.every(p => !onGate(p, 1.5))) this.portalArmed = true;
    for (const p of this.portals) if (!this.dead && this.portalArmed && (!S().auto || time - this.manualT < 500) && onGate(p, 1) && time > this.portalCool) {
      this.portalArmed = false;
      if (this.navGo && this.navGo.at === p && time < this.navGo.until) { const f = this.navGo.then; this.navGo = null; this.walkStop(); f(); }   // (🧭 the quest guide walked here)
      else if (p.to === 'select') this.stageSelect();
      else if (p.to === WILD) this.enterStage(WILD);
      else if (p.to === 0 && this.dungeon && !this.dDone && !confirm(tr(this.tower ? 'ออกจากหอคอย? ครั้งหน้าเริ่มที่ชั้นเช็คพอยต์' : 'ออกจากดันเจี้ยน? รอบนี้จะหายไป (นับเป็น 1 ครั้งของวันนี้)'))) this.walkStop();
      else if (p.to === 0) { this.portalCool = time + 99999; this.cameras.main.fadeOut(250); this.time.delayedCall(260, () => showWait()); this.time.delayedCall(300, () => this.scene.restart({ stage: 0 })); }
      else if (p.to === 'leave') { this.portalCool = time + 99999; this.raid?.finish('leave'); }
      else if (p.to === 'starter' || p.to === 'out' || (p.to === 'guild' && guildOf(S()))) {
        const data = p.to === 'starter' ? { stage: 0, guild: false } : p.to === 'out' ? (this.gv ? { stage: 0, guild: true, at: this.inside } : { stage: 0, guild: false, pos: this.mainDoor(this.inside) }) : { stage: 0, guild: true };
        this.portalCool = time + 99999; this.cameras.main.fadeOut(200); this.time.delayedCall(210, () => showWait()); this.time.delayedCall(240, () => this.scene.restart(data));
      }
      else if (p.to === 'guild') { this.ui?.panels.openGuild('home'); this.portalCool = time + 600; }
      else { this.portalCool = time + 2500; this.enterStage(p.to as number); }
    }
    if (time - this.hudT > 250) {
      this.hudT = time; const s0 = S(), d0 = derive(s0);
      if (time - this.regenT > 2000 && !this.dead) { this.regenT = time; s0.hp = Math.min(d0.maxHp, s0.hp + Math.ceil(d0.maxHp * (this.wild ? 0.03 : this.stageN || this.raid || this.defense ? 0.01 : 0.05 * (1 + (s0.buildings.find(b => b.type === 'home')?.level ?? 0) * 0.5)))); s0.mp = Math.min(d0.maxMp, (s0.mp ?? 0) + Math.ceil(d0.maxMp * (this.stageN ? 0.04 : 0.1))); }
      const st = this.stageN && !this.wild && !this.dungeon ? STAGES[this.stageN - 1] ?? (isDivine(this.stageN) ? this.st : null) : null;
      this.label.setText(`${st ? `ด่าน ${st.n} ${st.land.name} (Lv${st.level})` : 'หมู่บ้าน'} • Lv${s0.level} • HP ${Math.round(s0.hp)}/${d0.maxHp} • ${s0.gold}G • ร่าง ${this.F.name}`);
    }
    if (!this.dead) {   // the shadow breathes with the steps while walking (a foot lifts = a touch smaller), still when standing
      const mv = Math.hypot(h.x - this.shLast.x, h.y - this.shLast.y) > 0.2; this.shLast = { x: h.x, y: h.y };
      const k = mv && !this.riding ? 1 - 0.07 * Math.abs(Math.sin(time / 95)) : 1;
      const fl = this.wingLift > 0 ? 0.82 : 1;   // (🪽 floating: a smaller shadow left on the ground)
      this.shadow.setPosition(h.x, h.y - 1).setScale(k * fl, (1 - (1 - k) * 0.5) * fl);
    }
    for (const [i, l] of this.lamps.entries()) l.setAlpha((0.75 + Math.sin(time / 180 + i * 1.7) * 0.12) * (l.getData('base') ?? 1));
    this.updateDayNight(time);
    for (const [i, f] of this.fires.entries()) {
      const fl = 0.7 + Math.sin(time / 70 + i) * 0.12 + Math.sin(time / 33 + i * 3) * 0.08 + (Math.random() - 0.5) * 0.12;
      f.g.setAlpha(fl).setScale(1.5 + fl * 0.25); f.core.setAlpha(0.6 + fl * 0.4).setScale(0.5 + fl * 0.1);
    }
    // joystick (screen space)
    const g = this.joyG; g.clear();
    const bx2 = this.scale.width - R * 1.3, by2 = this.scale.height - R * 1.3;
    if (!this.ui) { g.fillStyle(0x0b0f0c, 0.35).fillCircle(bx2, by2, R * 0.75).lineStyle(3, 0xe8e0c8, this.attacking ? 0.9 : 0.5).strokeCircle(bx2, by2, R * 0.75); }   // (⚔ the round attack button is drawn by the UI scene — TdUIScene.buildAttack)
    if (this.joy.id >= 0) {
      const bx = this.joy.x, by = this.joy.y;
      const l = Math.min(R, Math.hypot(this.joy.dx, this.joy.dy)), a = Math.atan2(this.joy.dy, this.joy.dx);
      g.lineStyle(3, 0xe8e0c8, 0.5).strokeCircle(bx, by, R);
      g.fillStyle(0xe8e0c8, 0.55).fillCircle(bx + Math.cos(a) * l, by + Math.sin(a) * l, R * 0.42);
    }
  }
}
