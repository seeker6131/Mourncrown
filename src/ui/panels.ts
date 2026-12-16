import { openWeekly } from './weeklyDom';
import { itemDv } from '../systems/dvSlots';
import { probeNote } from '../net/probe';
import { TOWER_TOP, TOWER_SECS, towerStage, towerBossFloor, towerCount, towerWaves } from '../systems/tower';
import { towerBoard } from '../net/cloud';
import { buffAt } from '../systems/skillCast';
import { openSkinGacha } from './skinDom';
import { openSkinTest } from './skinTest';
import { openSkinChest, skinEventShown } from './skinChest';
import { openPromoN } from './promoDom';
import { cvCostOf, cvTarget, cvCheck, CV_LINES } from '../systems/wpnConvert';
import { weekEvFuseK } from '../systems/weekEv';
import { FUSE_NEED, fuseGold, fuseMax, fuseOut, fuseOk, fuseCheck, fuseLuck, fuseSetChance, fuseKind, FUSE_SLSET, FUSE_SSL } from '../systems/gearFuse';
import { altarOk, altarPtsOf, ALTAR_SHOP } from '../systems/altar';
import { AC, altarFetch, altarTake, altarLiveC, altarLeft } from './altarClient';
import { EC, eggFetch, eggLiveC, eggsOf, eggLeft } from './eggClient';
import { EGG_SHOP, EGG_MELT, eggMeltOk, eggMeltOf } from '../systems/eggEvent';
/** 🔥 is fusion open (the back office switch — server/worker.ts fuseOn); asked at most once a minute while the smelter is open */
export const fuseGate = { on: false, t: 0 };
import { openWiki } from './wiki';
import { ptTradable, ptWait, PT_LV } from '../systems/petTrade';
import { tdQuest, rewardText } from '../systems/tdQuests';
import { sortItems, sortLabel, cycleSort } from './itemSort';
import { classPassives, passiveLv, passiveCost, passiveText, PASSIVE_MAX, resetCost, pointsSpent, classFormPassives, fpLv, fpCost, fpUnlocked, FORM_PASSIVE_GOLD, splitPassives, clearOwnPassives } from '../systems/passives';
import { REF_ON, REF_STEPS, REF_STEP_DIA, REF_WING, REF_SKINS, REF_DAYS, refLink } from '../systems/refer';
import { invitePics } from './invitePics';
import { PVP, isPvp, HEAVEN, isFpk, mapName } from '../world/stages';
import { PVP_HOURS, PVP_GATE } from '../systems/pvp';
import { brRound, brNext } from '../systems/br';
import { WINGS, WING_BY_ID, wingSpeed, TIER_NAME, TIER_COL } from '../data/wings';
import { activeWing, ownsWing, setWing, wingsOf, WSLOT_OPEN, WSLOT_LTD, WSLOT_PRICE, WSLOT_PRICE10, SLOT_SHARD, SLOT_SHARDS, SLOT_ELIXIR, SLOT_MOUNTS, SLOT_FILL, GOOD_IDS, type WPrize, type MPrize } from '../systems/wings';
import { ensureAllWings } from '../world/wingView';
import { ensureFox, FOX_KEY, SNAKE_KEY, FAIRY_KEY, SQUID_KEY } from '../world/petFox';
import { openPara } from './paraDom';
import { itemGuide } from '../systems/itemGuide';
import { paraView } from '../systems/paragon';
import { divinePower, pieceDp } from '../systems/divine';
import { hasSkin, panelFrame, skillIconKey } from './skin';
// Modal panels: Bag/Equipment, Stats/Skills, Quests, Menu, NPC dialog, Shop, Blacksmith.
import Phaser from 'phaser';
import type { UIKit } from './kit';
/** the scene hosting the panels (TdUIScene) */
export interface UIScene extends Phaser.Scene {
  kit: UIKit; VW: number; VH?: number;
  world: { hero: { ai: boolean; portrait(): { key: string; frame?: string | number } }; levelUpFx(): void };
  controlsReset(): void; reloadWorld(): void; toggleFullscreen(): void;
}
import { GOLD, GOLD_D } from './kit';
import { S, bus, EV, runtime } from '../core/events';
import { gN, godK } from '../core/godScale';
import { invSize, type InvItem } from '../core/state';
import { GOD_BLD_LV, GOD_BLD_REQ, BUILDINGS, RES_NAMES, levelCost, forgeRecipe, unlockedPlots, MEALS, mealPower, type BuildingId, type Cost, type MealId } from '../data/buildings';
import { buildingAt, canAfford, levelOf, underConstruction } from '../systems/settlement';
import { buffClash, clock, type Incoming } from '../systems/buffs';
import { lootOpt, lootState, setLootState, toggleDisSet, dismantleYield, type LootSt } from '../systems/lootOpt';
import { disBagList, sellBagList } from '../systems/inventory';
import { WHEEL_SEGS, WHEEL_PRICE, WHEEL_OPEN, pickChoices, type WheelPrize } from '../systems/wheel';
import { DWHEEL_SEGS, DWHEEL_PRICE, DWHEEL_PRICE10, DWHEEL_OPEN, DIAMOND_ODDS_SHOWN, STAR_TRADE, dChance } from '../systems/diamondWheel';
import { SKILL_MAX, skillCap, currentSkills, nextForm, activeTier, SKILL_GROWTH, skillCd, FORM5_SK } from '../systems/stats';
import { formKeyOf, loadIdle, setIdle, headH } from '../world/chars';
import { ensureDaily, DAILY_NAMES, dayKey, dailyToasts } from '../systems/daily';
import { derive, expToNext, MAX_LEVEL, affKey } from '../systems/stats';
import { rarOf, rarMult, affixText, isGear, GEAR_BASES } from '../systems/loot';
import { fwOn } from '../systems/farewell';
import { SHOP_SHARD_DAILY, itemDef, RARITY_COLORS, RARITY_NAMES, SHOP_STOCK, upgradeCost, upgradeChance, upgradeChanceOf, upgradeMult, awakeK, MAX_UPGRADE, maxUpgrade, type ItemDef } from '../data/items';
import { clampVitals, isEquipped, sellPrice, countItem } from '../systems/inventory';
import { QUESTS, QUEST_BY_ID } from '../data/quests';
import { activeQuest, nextAvailable, refreshCollect, questExp } from '../systems/quests';
import { SKILL_BY_ID, skillInfo } from '../data/skills';
import { CLASSES, classBonusAt, FORM_LEVEL, formName, formCode, classSkills, ALL_FORMS, type ClassId } from '../data/classes';
import { saveGame, loadGame, deleteSave } from '../core/save';
import { MOUNTS, MOUNT_ORDER, type MountId } from '../data/mounts';
import { DEV_TOOLS } from '../server/config';
import { TEST_HOOKS } from '../core/testHooks';
import { mountOn, hasMount } from '../systems/mounts';

import { STAGES, LANDS, WILD, DUNGEON, DUNGEON_WAVES, DUNGEON_SECS, dungeonStage } from '../world/stages';
import { FAURAS, FAURA_PRICE, activeFAura, fauraOwned } from '../systems/fashionAura';
import { AuraView } from '../world/auraView';
import { RECIPES } from '../data/alchemy';
import { potLeft, SHOP_POT_DAILY } from '../systems/shopCap';
import { act, actServer, callServer, isOnline, refused } from '../net/client';
import { isAdmin, SERVER, accountToken, googleLinked, accountName, signOut, accountId, prevHeroes } from '../net/cloud';
import { openLinkGoogle } from '../net/linkGoogle';
import { openShowCode, openEnterCode, openPrev } from '../net/devices';
import { openOffFarm } from './offFarmDom';
import { openSbox } from './sboxDom';
import { claimMainQuest } from './questClaim';
import { showWait } from '../core/wait';
import { askName } from '../net/namePrompt';
import { canBrew, activeElixir, brewMax } from '../systems/alchemy';
import { LOGIN_REWARDS, loginInfo } from '../systems/progress';
import { DROP_SETS, SETS, LAND_SET, fxText, setBonus } from '../data/sets';
import { vipActive, vipLeftMs as vipLeft2 } from '../systems/premium';
import { CBT_ACTIVE, CBT_VIP_DAYS, CBT_TITLE, CBT_PACK, cbtGot, cbtReady } from '../systems/cbtGift';
import { mailOf, mailWaiting, hasGift, mailLive, giftText } from '../systems/mail';
import { SUP_TIERS, SUP_OPEN, supTier, supPaid, supNext } from '../systems/supporter';
import { ACHS, CODEX, achProgress, titlesOf, titleOf, pstats, achDone, SPECIAL_TITLES } from '../data/achievements';
import { MARKET_FEE, MAX_LISTINGS, LISTING_HOURS, feeOf, suggestPrice, myListings, sampleListings, priceRange, DAILY_LISTINGS, listedToday } from '../systems/market';
import { skinSaleShown, openSkinShop } from './skinShopDom';
import { promoBonus, promoOn, PROMO_PCT } from '../systems/topup';
import { openTopup } from './topupDom';
import { ctView, ctFree } from '../systems/classTicket';
import { moveCheck, moveCost } from '../systems/upgMove';
import { askCharName } from './charDom';
import { askQty } from './qtyDom';
import { fuseSlots, fodderOk, fuseBonus, FUSE_CAP } from '../systems/fusion';
import { charList, slotCount, MAX_SLOTS, SLOT_PRICE } from '../systems/chars';
import { TICKET_PRICES } from '../server/handlers';
import { activeSnake, SNAKE_BAG } from '../systems/cosmetics';
import { cosOwned, cosOn, activeFox, stormAuraLeft, activeHorseSkin, rideSpeed, type CosKind } from '../systems/cosmetics';
import { SKIN_TINT } from '../world/mount';
import { DIAMOND_PACKS, VIP_CARDS, VIP_PERKS, DIAMOND_SHOP, FX_COLOR, diamonds, vipLeftMs, vipGiftReady } from '../systems/premium';
import { stageFood, supplyMinutes } from '../systems/supplies';
import { potOf, setPot, potCount, HP_STEPS, MP_STEPS, RANGE_STEPS, MP_KEEP, AUTO_TONICS, AUTO_ELIXIRS, GOD_POT, potPlan, potGodForm, potN, type PotSet } from '../systems/potions';
import { farmGoal, setFarmGoal, farmDone, farmAmt, FARM_KEYS, FARM_NAMES, FARM_STEPS } from '../systems/farm';
import { energyLeft, BED_REGEN, GATHER_REGEN, GATHER_FULL, GATHER_TAIL } from '../systems/economy';
import { homeOf } from '../systems/guild';
import { lang, setLang, tr } from '../core/i18n';
import { uiOpt, setUiOpt, RANGES, applyGfx, type UiOpt } from '../core/uiOptions';
import { enterSaver, installApp } from './powerSave';
import { sfx, audioState, setVolume } from '../audio/sfx';
import { testBots, BOT_STEPS } from '../core/testBots';
import { buildGuild, buildStash, buildTrophy, type GuildTab, type GuildHost } from './guildPanels';
import type { DefenseId } from '../data/guild';
import { GEAR_SLOTS, isGearType, SLOT_TH, type EquipSlot } from '../data/items';

type PanelId = 'smelt' | 'egg' | 'altar' | 'clsTicket' | 'chars' | 'charsend' | 'wardrobe' | 'bag' | 'stats' | 'quest' | 'menu' | 'shop' | 'smith' | 'dialog' | 'plot' | 'job' | 'forms' | 'uiopt' | 'stages' | 'premium' | 'market' | 'alchemy' | 'login' | 'collection' | 'dungeon' | 'profile' | 'guild' | 'stash' | 'trophy' | 'bounty' | 'mounts' | 'potion' | 'farm' | 'cbt' | 'mail' | 'lootopt' | 'wheel' | 'pick' | 'dwheel' | 'wslot' | 'refer' | 'sup' | 'tower';

const NPC_INFO: Record<string, { name: string; tex: string }> = {
  elder: { name: 'ผู้เฒ่าอัลดริค', tex: 'npc_elder' },
  merchant: { name: 'พ่อค้ามิร่า', tex: 'npc_merchant' },
  smith: { name: 'ช่างตีเหล็กบรอม', tex: 'npc_smith' },
};

/** roaming bosses alive now (server /bosses), refreshed every 20 s while the map select is open */
const stageBosses: { at: number; list: { n: number; name: string; left: number }[] } = { at: 0, list: [] };
/** (player report 17 Nov: "can't buy — or is my net slow?") a market action that never reached the server */
const NET_TRY = '⚠ เน็ตหลุด — ยังไม่ได้ส่งถึงเซิร์ฟ ลองกดใหม่อีกครั้ง (ทองและของไม่ถูกหัก)';
/** (no answer in time: the server may still have done it — look before pressing again) */
const NET_SLOW = '⚠ เน็ตช้า — รอสักครู่ แล้วเช็คกระเป๋า/ทองก่อนกดใหม่';
/** (director 3 Dec) gear's kind for the top of its details: a normal item, or a piece of which set */
const gearKind = (it: InvItem) => { if (!isGear(itemDef(it.id))) return ''; const st = it.set ? SETS[it.set] : undefined; const aw = itemDv(S(), it); return (st ? `◆ ${tr('ชิ้นเซ็ต')}: ${tr(st.name)}` : `○ ${tr('ไอเทมธรรมดา')}`) + (aw ? `  ✦ ${tr('ขั้นช่องตัวละคร')} ${aw}/5 (+${aw * 10}%)` : ''); };
export class Panels implements GuildHost {
  cur: PanelId | null = null;
  guildTab: GuildTab = 'home'; guildSlot = -1; guildPick: DefenseId | null = null;
  get scene() { return this.ui; }
  c: Phaser.GameObjects.Container | null = null;
  selUid: number | null = null;
  plot = 0;
  shopTab: 'buy' | 'sell' = 'buy';
  potTab: 'pot' | 'buff' | 'auto' = 'pot';
  shopPage = 0;
  junkRar = 0; junkConfirm = false;
  multiSell = false; multiPick = new Set<number>(); multiConfirm = false;   // (player feedback: tick several items, sell them at once)
  dialogNpc = '';
  dialogText = '';
  confirmNew = false;
  /** the buff that asked "replace?" once (a second tap uses it) — 'i'+uid (bag) or 'm'+meal (kitchen) */
  buffAsk = '';

  constructor(private ui: UIScene) {}

  get isOpen() { return this.cur !== null; }
  /** item icon fitted inside a slot of `box` px (keeps a margin so it sits inside the frame) */
  ico(x: number, y: number, key: string, box: number) {
    const im = this.ui.add.image(x, y, key);
    const f = (box * 0.66) / Math.max(im.width, im.height); im.setScale(f);
    return im;
  }
  get k() { return this.ui.kit; }

  open(id: PanelId) {
    if (this.cur) sfx.page(); else sfx.open();
    this.cur = id;
    (this.ui as unknown as { drop?: { close(): void } }).drop?.close();   // (one window at a time: a panel never opens under the ☰ dropdown)
    this.selUid = null;
    this.confirmNew = false;
    if (id === 'market') { this.mhItem = {}; this.mhKey = ''; }   // (fresh sales history each time the market opens)
    this.ui.controlsReset();
    this.rebuild();
  }

  close() {
    this.infoCard?.destroy(); this.infoCard = undefined;
    if (this.cur) { saveGame(S()); sfx.close(); }
    this.cur = null;
    this.c?.destroy(); this.c = null;
  }

  openDialog(npc: string, text?: string) {
    if (npc === 'wardrobe') { this.open('wardrobe'); return; }
    this.dialogNpc = npc;
    const s = S();
    if (text) { this.dialogText = text; this.open('dialog'); return; }
    if (npc === 'elder') {
      const a = activeQuest(s);
      if (a?.status === 'ready') this.dialogText = 'เจ้ากลับมาแล้ว! ภารกิจสำเร็จหรือยัง?';
      else if (a) this.dialogText = `ภารกิจ "${QUEST_BY_ID[a.id].title}" ยังไม่เสร็จ\n${QUEST_BY_ID[a.id].intro}`;
      else {
        const n = nextAvailable(s, 'elder');
        if (!n) this.dialogText = s.quests.length >= QUESTS.length ? 'เจ้าคือวีรบุรุษแห่งเอลเดอร์โกรฟ ขอบคุณสำหรับทุกสิ่ง' : 'พักผ่อนก่อนเถิด แล้วค่อยกลับมาหาข้า';
        else if (s.level < n.minLevel) this.dialogText = `ข้ามีภารกิจใหม่ แต่เจ้ายังอ่อนเกินไป กลับมาเมื่อถึงเลเวล ${n.minLevel}`;
        else this.dialogText = n.intro;
      }
    } else if (npc === 'merchant') this.dialogText = 'ยินดีต้อนรับสู่ร้านของมิร่า! มียา อาวุธ และเครื่องประดับชั้นดี จะซื้อหรือขายดีล่ะ?';
    else this.dialogText = 'อยากให้อาวุธคมขึ้นหรือเกราะแกร่งขึ้นหรือ? เอาผลึกมานากับทองมา ข้าจะตีบวกให้!';
    this.open('dialog');
  }

  rebuild() {
    this.c?.destroy();
    if (!this.cur) return;
    const ui = this.ui;
    // windows are laid out for a 360-high screen: a bigger UI size (fewer units on screen) shrinks them to fit, never off
    // the screen (director: windows ran off the bottom); a smaller one centres them
    const VH = (ui as unknown as { VH?: number }).VH ?? 360, f = Math.min(1, (VH - 4) / 360);
    const c = ui.add.container(ui.VW * (1 - f) / 2, (VH - 360 * f) / 2).setScale(f);
    this.c = c;
    // backdrop (the whole screen, whatever the shrink)
    const bd = ui.add.rectangle(-c.x / f, -c.y / f, ui.VW / f, VH / f, 0x000000, this.cur === 'dialog' ? 0.25 : 0.55).setOrigin(0).setInteractive();
    bd.on('pointerup', () => { if (this.cur === 'dialog') this.close(); });
    c.add(bd);
    switch (this.cur) {
      case 'bag': this.buildBag(c); break;
      case 'stats': this.buildStats(c); break;
      case 'quest': this.buildQuest(c); break;
      case 'menu': this.buildMenu(c); break;
      case 'plot': this.buildPlot(c); break;
      case 'job': this.buildJob(c); break;
      case 'forms': this.buildForms(c); break;
      case 'wardrobe': this.buildWardrobe(c); break;
      case 'lootopt': this.buildLootOpt(c); break;
      case 'wheel': this.buildWheel(c); break;
      case 'dwheel': this.buildDWheel(c); break;
      case 'wslot': this.buildWSlot(c); break;
      case 'pick': this.buildPick(c); break;
      case 'dialog': this.buildDialog(c); break;
      case 'shop': this.buildShop(c); break;
      case 'smith': this.buildSmith(c); break;
      case 'smelt': this.smithMode = 'fuse'; this.buildSmith(c, true); break;
      case 'egg': this.buildEgg(c); break;
      case 'altar': this.buildAltar(c); break;
      case 'uiopt': this.buildUiOpt(c); break;
      case 'stages': this.buildStages(c); break;
      case 'potion': this.buildPotion(c); break;
      case 'farm': this.buildFarm(c); break;
      case 'premium': this.buildPremium(c); break;
      case 'clsTicket': this.buildClsTicket(c); break;
      case 'market': this.buildMarket(c); break;
      case 'alchemy': this.buildAlchemy(c); break;
      case 'login': this.buildLogin(c); break;
      case 'collection': this.buildCollection(c); break;
      case 'dungeon': this.buildDungeon(c); break;
      case 'tower': this.buildTower(c); break;
      case 'profile': this.buildProfile(c); break;
      case 'guild': buildGuild(this, c); break;
      case 'stash': buildStash(this, c); break;
      case 'trophy': buildTrophy(this, c); break;
      case 'bounty': this.buildBounty(c); break;
      case 'mounts': this.buildMounts(c); break;
      case 'chars': this.buildChars(c); break;
      case 'charsend': this.buildCharSend(c); break;
      case 'cbt': this.buildCbt(c); break;
      case 'mail': this.buildMail(c); break;
      case 'refer': this.buildRefer(c); break;
      case 'sup': this.buildSup(c); break;
    }
  }

  /** Standard window, returns content origin. */
  window(c: Phaser.GameObjects.Container, w: number, h: number, title: string) {
    const ui = this.ui, VH = (ui as unknown as { VH?: number }).VH ?? 360, f0 = c.scaleX || 1;
    // (director 15 Dec: "no window bigger than the screen") a window taller / wider than the screen leaves: the whole
    // window shrinks to fit, centred (the settings window was 390 high — its last row of buttons hung under the screen)
    const big = (h + 8) * f0 > VH || (w + 8) * f0 > ui.VW;
    if (big) {
      const f2 = Math.min((VH - 6) / (h + 8), (ui.VW - 6) / (w + 8)), bd = c.list[0] as Phaser.GameObjects.Rectangle | undefined;
      c.setScale(f2).setPosition(ui.VW / 2 * (1 - f2), VH / 2 - 180 * f2);
      if (bd) bd.setPosition(-c.x / f2, -c.y / f2).setScale(f0 / f2 * (bd.scaleX || 1));
    }
    const x = Math.round(ui.VW / 2 - w / 2), y = big ? Math.round(180 - h / 2) : Math.max(Math.min(10, Math.round(-c.y / f0 + 4)), Math.round(180 - h / 2));   // never above the screen top (a tall window uses the room above the 360-high layout: centred)
    const g = ui.add.graphics();
    const blocker = ui.add.zone(x, y, w, h).setOrigin(0).setInteractive();
    if (hasSkin(ui)) {
      c.add([blocker, ...panelFrame(ui, x, y, w, h), g]);
      if (ui.textures.exists('ui_banner0')) { const bn = ui.add.image(x + w / 2, y + 6, 'ui_banner0'); bn.setScale(Math.min(w * 0.62, 30 + title.length * 7.5) / bn.width); c.add(bn); }
    } else { this.k.frame(g, x, y, w, h, 0.97, true); c.add([blocker, g]); }
    c.add(this.k.text(x + w / 2, y + 6, title, 12, '#ffe7a0').setOrigin(0.5));
    const close = this.k.button(x + w - 26, y - 4, 22, 18, '✕', () => this.close(), { size: 10, color: 0x5a1a1a });
    c.add(close);
    return { x, y, w, h, g };
  }

  bagPage = 0;
  /** a second tap on the same item within a moment */
  private lastTap = { uid: -1, t: 0 };
  dbl(uid: number) { const now = Date.now(), d = this.lastTap.uid === uid && now - this.lastTap.t < 380; this.lastTap = d ? { uid: -1, t: 0 } : { uid, t: now }; return d; }
  /** wear a piece of gear, or take it off if it is worn — at once */
  toggleWear(uid: number) {
    const s = S(), it = s.inventory.find(i => i.uid === uid); if (!it) return;
    const on = isEquipped(s, uid); act(on ? 'unequip' : 'equip', { uid }); sfx.equip();
    bus.emit(EV.TOAST, `${on ? 'ถอด' : 'สวมใส่'} ${itemDef(it.id).name}`, '#ffe7a0');
    this.selUid = uid; saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
  }
  // ---------------- BAG ----------------
  buildBag(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(640, ui.VW - 20), H = 344;
    const { x, y, g } = this.window(c, W, H, 'กระเป๋า & อุปกรณ์');
    // equipment column
    const ex = x + 14, ey = y + 32;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(ex, ey, 112, H - 44, 4);
    c.add(k.text(ex + 56, ey + 4, 'สวมใส่', 9, '#d9b45a').setOrigin(0.5, 0));
    const pr = this.ui.world.hero.portrait();
    const heroImg = ui.add.image(ex + 56, ey + 74, pr.key, pr.frame).setScale(this.ui.world.hero.ai ? 0.8 : 2);   // (the hero in the middle — nothing covers it, director)
    c.add(heroImg);
    // 🛡 (director 22 Nov) the hero in the middle, uncovered; weapon + accessory on the left; helmet / armour / boots top to bottom on the right
    const slots: [keyof typeof s.equip, string, number, number][] = [['weapon', 'อาวุธ', ex + 4, ey + 34], ['accessory', 'ประดับ', ex + 4, ey + 80], ['helmet', 'หมวก', ex + 80, ey + 18], ['armor', 'เกราะ', ex + 80, ey + 62], ['boots', 'รองเท้า', ex + 80, ey + 106]];
    for (const [slot, label, sx, sy] of slots) {
      const uid = s.equip[slot];
      const it = uid != null ? s.inventory.find(i => i.uid === uid) : undefined;
      k.iconSlot(g, sx, sy, 28, it ? RARITY_COLORS[rarOf(it)] : undefined, it?.uid === this.selUid && !!it, it?.set === 'divine');
      c.add(k.text(sx + 14, sy + 30, label, 6.5, '#b8a078').setOrigin(0.5, 0));
      if (it) {
        c.add(this.ico(sx + 14, sy + 14, `icon_${itemDef(it.id).icon}`, 28));
        if (it.upg && !k.glyphs(c, sx + 27, sy + 1, '+' + it.upg, 6, 1)) c.add(k.text(sx + 27, sy + 1, '+' + it.upg, 7, '#9fffb0').setOrigin(1, 0));
        const z = ui.add.zone(sx, sy, 28, 28).setOrigin(0).setInteractive();
        z.on('pointerup', () => { if (this.dbl(it.uid)) { this.toggleWear(it.uid); return; } sfx.click(); this.selUid = it.uid; this.rebuild(); });   // double tap = take off
        c.add(z);
      }
    }
    const d = derive(s);
    c.add(k.text(ex + 6, ey + 146, `${noMatk() ? `ATK ${gN(d.atk).toLocaleString('en-US')}` : `MATK ${gN(d.matk).toLocaleString('en-US')}`}\nDEF ${gN(d.def).toLocaleString('en-US')}   HP ${gN(d.maxHp).toLocaleString('en-US')}\nคริ ${(d.crit * 100).toFixed(1)}%`, 8, '#f3e6c4', { lineSpacing: 3 }));
    c.add(k.button(ex + 4, ey + 204, 104, 20, '📦 ตั้งค่าเก็บของ', () => this.open('lootopt'), { size: 8, color: 0x4a2a6a }));   // (everyone: pick-up filter · VIP: auto-dismantle / sell)
    c.add(k.button(ex + 4, ey + 228, 104, 20, '📦 คลังเก็บของ', () => this.open('stash'), { size: 8, color: 0x4a3a10 }));
    c.add(k.button(ex + 4, ey + 251, 104, 18, sortLabel(), () => { cycleSort(); sfx.click(); this.rebuild(); }, { size: 7.5, color: 0x2a3a4a }));   // (↕ player request 24 Nov: sort by colour / value)   // (player feedback: the shared chest was hidden in the characters window)
    c.add(ui.add.image(ex + 10, ey + H - 66, 'icon_gold').setScale(0.4));
    c.add(k.text(ex + 20, ey + H - 72, s.gold.toLocaleString() + ' G', 10, '#ffd84a'));

    // grid
    // director: bigger items, 6 to a row; pages of 6 rows when the bag holds more
    const N = invSize(s), cols = 6, cs = 38, gap = 4, rows = 6, per = cols * rows, pages = Math.ceil(N / per);
    this.bagPage = Math.min(this.bagPage, pages - 1);
    const gx = ex + 122, gy = ey + 24;
    // tabs: items / mounts / followers (director: use and take off right from the bag)
    // (director 28 Nov: "an aura tab in the bag — wear and take off like the rest")
    ([['items', '🎒 ไอเทม'], ['mounts', '🐎 พาหนะ'], ['pets', '⛈ ผู้ติดตาม'], ['auras', '💫 ออร่า']] as const).forEach(([id, label], i) => c.add(k.button(gx + i * 50, ey - 2, 48, 20, label, () => { this.bagTab = id; this.rideSel = ''; this.rebuild(); }, { size: 6.5, color: this.bagTab === id ? 0x6a4a10 : 0x2a1d12 })));
    c.add(k.button(gx + 4 * 50, ey - 2, 48, 20, '💎 สกิน', () => { sfx.click(); this.close(); openSkinGacha(); }, { size: 6.5, color: 0x5a2a6a }));   // (5 tabs = the grid's width: the 5th ran under the item card — director 15 Dec)   // (💎 director 25 Nov: a skin tab by the bag — wear / take off)
    if (this.bagTab !== 'items') { this.bagRides(c, g, gx, gy, x + W - 14 - gx, H - 44 - 24); return; }
    const view = sortItems(s.inventory);   // (↕ the chosen order — only how it is shown)
    for (let j = 0; j < Math.min(per, N - this.bagPage * per); j++) {
      const i = this.bagPage * per + j;
      const cx = gx + (j % cols) * (cs + gap), cy = gy + Math.floor(j / cols) * (cs + gap);
      const it = view[i]?.it;
      const def = it ? itemDef(it.id) : null;
      k.iconSlot(g, cx, cy, cs, it ? RARITY_COLORS[rarOf(it)] : undefined, !!it && it.uid === this.selUid, it?.set === 'divine');
      if (it && def) {
        c.add(this.ico(cx + cs / 2, cy + cs / 2, `icon_${def.icon}`, cs));
        if (it.qty > 1) c.add(k.text(cx + cs - 2, cy + cs - 1, String(it.qty), 8.5, '#ffffff').setOrigin(1, 1));
        if (it.upg && !k.glyphs(c, cx + cs - 2, cy + 1.5, '+' + it.upg, 7, 1)) c.add(k.text(cx + cs - 2, cy + 1, '+' + it.upg, 8, '#9fffb0').setOrigin(1, 0));   // (✦ the generated font, small in the corner)
        if (isEquipped(s, it.uid)) c.add(k.text(cx + 2, cy + 1, 'E', 8, '#ffd84a'));
        { const dv = itemDv(s, it); if (dv && !k.glyphs(c, cx + 2, cy + cs - (it.set ? 17 : 9), '*' + dv, 7, 0)) c.add(k.text(cx + 2, cy + cs - (it.set ? 8 : 1), '✦' + dv, 7.5, '#ffe680').setOrigin(0, 1)); }   // (✦ the divine awakening's stage)
        if (it.set && SETS[it.set] && !k.glyphs(c, cx + cs / 2, cy + cs - 9, it.set === 'divine' ? 'GODSET' : 'SET', 8, 0.5)) c.add(k.text(cx + cs / 2, cy + cs - 1, it.set === 'divine' ? 'GODSET' : 'SET', 6.5, '#140c04', { backgroundColor: '#' + SETS[it.set].col.toString(16).padStart(6, '0'), padding: { x: 2, y: 0 }, fontStyle: 'bold', strokeThickness: 0 }).setOrigin(0.5, 1));   // (a SET tag in the set's colour — director 27 Nov: easy to see)
        const z = ui.add.zone(cx, cy, cs, cs).setOrigin(0).setInteractive();
        z.on('pointerup', () => { if (this.dbl(it.uid) && isGearType(def.type)) { this.toggleWear(it.uid); return; } sfx.click(); this.selUid = it.uid; this.rebuild(); });   // double tap = wear / take off
        c.add(z);
      }
    }
    if (pages > 1) {   // more than one page: ▲ ▼ under the grid
      const py = gy + rows * (cs + gap) + 2, pw = cols * (cs + gap) - gap;
      c.add(k.button(gx, py, 60, 18, '◀', () => { this.bagPage = Math.max(0, this.bagPage - 1); this.rebuild(); }, { size: 9, disabled: this.bagPage === 0 }));
      c.add(k.text(gx + pw / 2, py + 4, `หน้า ${this.bagPage + 1}/${pages}`, 8.5, '#d9b45a').setOrigin(0.5, 0));
      c.add(k.button(gx + pw - 60, py, 60, 18, '▶', () => { this.bagPage = Math.min(pages - 1, this.bagPage + 1); this.rebuild(); }, { size: 9, disabled: this.bagPage >= pages - 1 }));
    }
    // detail
    const dx = gx + cols * (cs + gap) + 6, dw = x + W - 14 - dx;
    if (dw > 80) this.itemDetail(c, g, dx, ey, dw, H - 44, 'bag');
  }

  /** the bag's 🐎 mounts / ⛈ followers tabs: what you own, tap one, ride / take off — use / put away */
  bagRides(c: Phaser.GameObjects.Container, g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number) {
    const s = S(), ui = this.ui, k = this.k, pets = this.bagTab === 'pets';
    type E = { id: string; name: string; desc: string; tex: string; frame: number; tint?: number; on: boolean; use: () => void; off: () => void; emoji?: string };
    const list: E[] = [];
    if (this.bagTab === 'auras') {   // 💫 the fashion auras owned (one at a time), and the 30-day storm glow
      const now = Date.now(), on = activeFAura(s, now);
      for (const a of FAURAS) if (fauraOwned(s, a.id, now)) list.push({ id: 'fa:' + a.id, name: `💫 ${a.name}`, desc: `${a.desc}\nผู้เล่นคนอื่นเห็น (ใส่ได้ทีละอัน)`, tex: '', frame: 0, emoji: '💫', on: on === a.id,
        use: () => act('fauraSet', { id: a.id }), off: () => act('fauraSet', { id: null }) });
      if (stormAuraLeft(s, now) > 0) { const ps = s as { auraOff?: boolean };
        list.push({ id: 'storm', name: '⚡ แสงพายุ', desc: `เรืองแสงรอบตัว (จากกงล้อเพชร)\nเหลือ ${Math.ceil(stormAuraLeft(s, now) / 864e5)} วัน`, tex: '', frame: 0, emoji: '⚡', on: !ps.auraOff,
          use: () => { ps.auraOff = false; }, off: () => { ps.auraOff = true; } }); }
    } else if (pets) {
      if (cosOwned(s, 'pet')) list.push({ id: 'cloud', name: '⛈ เมฆพายุ', desc: 'ลอยเหนือหัว มีฟ้าแลบ ผู้เล่นคนอื่นเห็น\n💨 วิ่งเร็วขึ้น 5%\n⚡ ลูกศรชี้ทางไปบอสเร่ร่อน + จุดบนแผนที่เล็ก\n⚡ บอกเมื่อบอสโผล่แผนที่อื่น', tex: 'pet_cloud', frame: 0, emoji: '⛈', on: cosOn(s, 'pet'),
        use: () => { setWing(s, null); if (mountOn(s)) act('mountSelect', { id: null }); act('cosmetic', { k: 'pet', on: true }); }, off: () => act('cosmetic', { k: 'pet', on: false }) });   // (one at a time: mount / wings / cloud — director)
      // 🦊 the season fox (season pass): looks only, goes with anything (it walks at the feet)
      if (((s as { pets?: string[] }).pets ?? []).includes('fox')) {
        if (!ui.textures.exists(FOX_KEY)) ensureFox(ui, () => { if (this.cur === 'bag') this.rebuild(); });
        list.push({ id: 'fox', name: '🦊 จิ้งจอกวิญญาณ', desc: 'เดินตามหลังตัวละคร ผู้เล่นคนอื่นเห็น\n🍖 วิ่งไปล่าเนื้อมาให้เป็นระยะ (เก่งสุดในป่าดงดิบ)\n🐾 วิ่งไปคาบของที่ตกไกล ๆ มาให้\n👃 ได้กลิ่นมอนทอง / บอส แล้วชี้ทาง\nใส่คู่กับปีก / พาหนะ / เมฆพายุได้\n🎟 ของรางวัลซีซั่นพาส 1', tex: FOX_KEY, frame: 0, emoji: '🦊', on: activeFox(s),
          use: () => act('fox', { on: true }), off: () => act('fox', { on: false }) });
      }
      // 🐍 the OBT gift snake: slithers behind, the bag +5 while it is out (one pet at the feet: the fox or the snake)
      if (((s as { pets?: string[] }).pets ?? []).includes('snake')) {
        if (!ui.textures.exists(SNAKE_KEY)) ensureFox(ui, () => { if (this.cur === 'bag') this.rebuild(); }, 'snake');
        list.push({ id: 'snake', name: '🐍 งูน้อยนาคราช', desc: `เลื้อยตามหลังตัวละคร ผู้เล่นคนอื่นเห็น\n🎒 ช่วยแบกของ: กระเป๋า +${SNAKE_BAG} ช่องตอนพาออกมา\nใส่คู่กับปีก / พาหนะ / เมฆพายุได้ (จิ้งจอกจะถูกเก็บ)\n🎁 ของขวัญเปิดเซิร์ฟ OBT`, tex: SNAKE_KEY, frame: 0, emoji: '🐍', on: activeSnake(s),
          use: () => act('snake', { on: true }), off: () => act('snake', { on: false }) });
      }
      // 🧚 the invite fairy: flies at the shoulder (goes with anything)
      if (((s as { pets?: string[] }).pets ?? []).includes('fairy')) {
        if (!ui.textures.exists(FAIRY_KEY)) ensureFox(ui, () => { if (this.cur === 'bag') this.rebuild(); }, 'fairy');
        list.push({ id: 'fairy', name: '🧚 นางฟ้าดวงดาว', desc: 'บินตามตัวละคร โปรยแสงดาว ผู้เล่นคนอื่นเห็น\n🤝 รางวัลชวนเพื่อน', tex: FAIRY_KEY, frame: 0, emoji: '🧚', on: !(s as { fairyOff?: boolean }).fairyOff,
          use: () => act('fairy', { on: true }), off: () => act('fairy', { on: false }) });
      }
      // 🐙 the team shop's baby squid: floats at the other shoulder
      if (((s as { pets?: string[] }).pets ?? []).includes('squid')) {
        if (!ui.textures.exists(SQUID_KEY)) ensureFox(ui, () => { if (this.cur === 'bag') this.rebuild(); }, 'squid');
        list.push({ id: 'squidpet', name: '🐙 หมึกจิ๋ว', desc: 'ลอยตามตัวละคร ผู้เล่นคนอื่นเห็น\n⚔ ร้านเศษตราทีม (ดันเจี้ยนพิเศษ)', tex: SQUID_KEY, frame: 0, emoji: '🐙', on: !(s as { squidOff?: boolean }).squidOff,
          use: () => act('squidPet', { on: true }), off: () => act('squidPet', { on: false }) });
      }
      // 🪽 wings (the slot machine): float, flap, walk faster
      const owned = WINGS.filter(w => ownsWing(s, w.id));
      if (owned.length && owned.some(w => !ui.textures.exists('wing_' + w.id))) ensureAllWings(ui, owned.map(w => w.id), () => { if (this.cur === 'bag') this.rebuild(); });
      for (const w of owned) list.push({ id: 'wing:' + w.id, name: `🪽 ${w.name}`, desc: `[${TIER_NAME[w.tier]}] ใส่แล้วตัวลอย ปีกกระพือ ผู้เล่นคนอื่นเห็น\n💨 วิ่งเร็วขึ้น ${Math.round((wingSpeed(w) - 1) * 100)}%${w.tier === 'X' ? '\n✨ ออร่าพิเศษ' : w.tier === 'SL' ? '\n✨ ออร่าบาง' : ''}\nใส่ได้ทีละอย่าง: พาหนะ / ปีก / เมฆพายุ`, tex: 'wing_' + w.id, frame: 0, emoji: '🪽', on: activeWing(s)?.id === w.id,
        use: () => { setWing(s, w.id); if (cosOn(s, 'pet')) act('cosmetic', { k: 'pet', on: false }); }, off: () => { setWing(s, null); } });
    } else {
      const ride = mountOn(s), black = !!activeHorseSkin(s);
      for (const id of [...MOUNT_ORDER, 'rocket' as MountId, 'squid' as MountId]) {   // (🚀 the rocket: listed only for whoever owns it — the admin; never tradable: not in MOUNT_ORDER below)
        if (!hasMount(s, id)) continue;
        const d = MOUNTS[id], vs: (string | null)[] = id === 'horse' && cosOwned(s, 'horse') ? [null, 'horse_black'] : [null];
        for (const skin of vs) list.push({ id: id + (skin ?? ''), name: skin ? '🐴 ม้าดำนิล' : d.name, desc: `💨 วิ่งเร็วขึ้น ${Math.round((rideSpeed(d.speed, skin) - 1) * 100)}%\n${skin ? 'ม้าศึกสีดำนิล — เร็วกว่าม้าปกติ' : d.desc}`, tex: `m_${d.key}_idle`, frame: 1, tint: skin ? SKIN_TINT[skin] : undefined,
          on: ride === id && (id !== 'horse' || black === !!skin),
          use: () => { if (cosOn(s, 'pet')) act('cosmetic', { k: 'pet', on: false }); if (id === 'horse' && cosOwned(s, 'horse')) act('cosmetic', { k: 'horse', on: !!skin }); act('mountSelect', { id }); },
          off: () => act('mountSelect', { id: null }) });
      }
    }
    if (!list.length && this.bagTab === 'auras') { c.add(k.text(x + w / 2, y + h / 2, 'ยังไม่มีออร่า\nได้จาก 💎 ร้านเพชร → ออร่า / อีเวนต์', 9, '#c8b898', { align: 'center' }).setOrigin(0.5)); return; }
    if (!list.length) { c.add(k.text(x + w / 2, y + h / 2, pets ? 'ยังไม่มีผู้ติดตาม\nได้จาก 💎 กงล้อเพชร (หรือแลกดาว ⭐)' : 'ยังไม่มีพาหนะ\nซื้อม้าได้ที่ เมนู → 🐎 สัตว์ขี่', 9, '#8a7a60', { align: 'center' }).setOrigin(0.5)); return; }
    const sel = list.find(q => q.id === this.rideSel) ?? list[0], cs = 56, gap = 6, gw = Math.min(3, list.length) * (cs + gap);
    list.forEach((q, i) => {
      const cx = x + (i % 3) * (cs + gap), cy = y + Math.floor(i / 3) * (cs + gap + 12);
      k.iconSlot(g, cx, cy, cs, q.on ? 0xffd84a : 0x8a6a40, q === sel);
      if (ui.textures.exists(q.tex)) { const im = ui.add.image(cx + cs / 2, cy + cs / 2 + (pets ? 0 : 6), q.tex, ui.textures.get(q.tex).has(String(q.frame)) || pets ? (pets && !q.tex.startsWith('wing_') && q.tex !== FOX_KEY ? undefined : q.frame) : undefined); im.setScale(Math.min((cs - 6) / im.width, (cs - 6) / im.height) * (pets ? 1.3 : 1.25)); if (q.tint) im.setTint(q.tint); c.add(im); }
      else c.add(k.text(cx + cs / 2, cy + cs / 2, q.emoji ?? '🐎', 22).setOrigin(0.5));
      if (q.on) c.add(k.text(cx + 3, cy + 2, 'E', 9, '#ffd84a'));
      c.add(k.text(cx + cs / 2, cy + cs + 1, q.name.replace(/^[^\s]+ /, ''), 7, q.on ? '#ffd84a' : '#d9c8a0').setOrigin(0.5, 0));
      const z = ui.add.zone(cx, cy, cs, cs).setOrigin(0).setInteractive();
      z.on('pointerup', () => { if (this.dbl(i + 9000)) { (q.on ? q.off : q.use)(); this.rideDone(); return; } sfx.click(); this.rideSel = q.id; this.rebuild(); });   // double tap = use / take off
      c.add(z);
    });
    // the detail on the right
    const dx = x + gw + 6, dw = x + w - dx;
    if (dw < 90) return;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(dx, y, dw, h, 4).lineStyle(1, GOLD_D, 1).strokeRoundedRect(dx, y, dw, h, 4);
    c.add(k.text(dx + 8, y + 8, sel.name, 11, '#ffe7a0'));
    const useLike = pets || this.bagTab === 'auras';
    c.add(k.text(dx + 8, y + 28, sel.on ? (useLike ? '✅ กำลังใช้อยู่' : '✅ กำลังขี่อยู่') : '✔ เป็นของคุณ', 8, '#9fffb0'));
    c.add(k.text(dx + 8, y + 46, sel.desc, 8, '#e8dcc0', { wordWrap: { width: dw - 16 }, lineSpacing: 3 }));
    c.add(k.button(dx + 8, y + h - 32, dw - 16, 24, sel.on ? (useLike ? '📦 เลิกใช้' : '🚶 ลงจากหลัง') : (useLike ? '✨ ใช้' : '🐎 ขี่'), () => { (sel.on ? sel.off : sel.use)(); this.rideDone(); }, { size: 9.5, color: sel.on ? 0x3a2a2a : 0x1f4a2a }));
    { // 📜 trade (director 26 Nov): Legend / SL wings + slot-machine mounts become a transfer deed; the rest are bound
      const wid = sel.id.startsWith('wing:') ? sel.id.slice(5) : null, mid = !pets && (MOUNT_ORDER as string[]).includes(sel.id) ? sel.id : null, kk: 'w' | 'm' | null = wid ? 'w' : mid ? 'm' : null, tid = wid ?? mid;
      if (kk && tid && ptTradable(kk, tid)) {
        const wait = ptWait(s, kk, tid), lvOk = s.level >= PT_LV;
        c.add(k.button(dx + 8, y + h - 60, dw - 16, 22, !lvOk ? `📜 ทำใบโอนได้ที่ Lv${PT_LV}` : wait > 0 ? `📜 ทำใบโอนได้อีก ${Math.ceil(wait / 864e5)} วัน` : '📜 ทำใบโอน (เทรด / ขาย)', async () => {
          if (!confirm(tr('ทำใบโอนแล้วของนี้จะออกจากตัว กลายเป็นไอเทมในกระเป๋า (เทรด / ขายในตลาดได้ • ใช้ใบโอนเพื่อรับคืน) — ทำเลยไหม?'))) return;
          const r = (isOnline() ? await actServer('ptPack', { k: kk, id: tid }) : act('ptPack', { k: kk, id: tid })) as { ok?: boolean; refused?: string };
          if (!r || r.refused) { sfx.error(); bus.emit(EV.TOAST, r?.refused === 'bag' ? 'กระเป๋าเต็ม' : r?.refused === 'new' ? 'เพิ่งได้มา — รอให้ครบ 3 วันก่อน' : r?.refused === 'lv' ? `ต้อง Lv${PT_LV} ขึ้นไป` : 'ทำใบโอนไม่ได้', '#ff8a6a'); return; }
          sfx.page(); bus.emit(EV.TOAST, '📜 ได้ใบโอนแล้ว อยู่ในกระเป๋า — เทรด / ขายในตลาดได้', '#9fffb0'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
        }, { size: 8, color: 0x5a4a20, disabled: !lvOk || wait > 0 }));
      } else c.add(k.text(dx + 8, y + h - 52, '🔒 ผูกตัวละคร (เทรดไม่ได้)', 8, '#a89878'));
    }
  }
  rideDone() { sfx.click(); bus.emit(EV.STATE_CHANGED); saveGame(S()); this.rebuild(); }
  bagTab: 'items' | 'mounts' | 'pets' | 'auras' = 'items'; rideSel = '';

  /** 🔍 an item's details as text (stats, special lines, set, wrong class) — the market's look-inside (player report 23 Nov) */
  itemInfoText(it: InvItem) {
    const s = S(), def = itemDef(it.id), rr = rarOf(it);
    const CLS_TH: Record<string, string> = { sword: '⚔ สายดาบ', archer: '🏹 สายธนู', mage: '✦ สายเวท', cleric: '🔨 สายค้อน', assassin: '🗡 สายนักฆ่า' };   // (player report 11 Dec: the assassin's gear read "SSL undefined")
    const out = [(isGear(def) ? `★ ${RARITY_NAMES[rr]}` : RARITY_NAMES[def.rarity]) + (def.cls ? `  ${CLS_TH[def.cls]}` : isGear(def) ? '  ทุกสาย' : ''), gearKind(it), ...statLines(def, it)];
    if (def.cls && s.cls && s.cls !== 'novice' && def.cls !== s.cls) out.push('⚠ ไม่ตรงสายคุณ: ค่าพลังเหลือ 60%');
    for (const a of it.aff ?? []) out.push('✦ ' + affixText(affShown(a, itemDef(it.id).cls) as never));
    if (it.set) { const st = SETS[it.set]; if (st) out.push(`◆ ${st.name}`, `  2 ชิ้น: ${fxText(st.b2)}`, `  3 ชิ้น: ${fxText(st.b3)}`); }
    out.push(def.desc);
    return out.filter(Boolean).join('\n');
  }
  /** the look-inside card over the window (tap anywhere to close) */
  showItemInfo(it: InvItem) {
    const ui = this.ui, k = this.k, def = itemDef(it.id), rr = rarOf(it), col = '#' + RARITY_COLORS[rr].toString(16).padStart(6, '0'), VH = ui.VH ?? 360;
    const w = Math.min(300, ui.VW - 30), cont = ui.add.container(0, 0).setDepth(10300);
    const dim = ui.add.rectangle(0, 0, ui.VW, VH, 0x000000, 0.55).setOrigin(0).setInteractive();
    const txt = k.text(0, 0, this.itemInfoText(it), 8.5, '#e8dcc0', { wordWrap: { width: w - 24 }, lineSpacing: 3 });
    const h = Math.min(VH - 30, txt.height + 66), x = (ui.VW - w) / 2, y = (VH - h) / 2, g = ui.add.graphics();
    g.fillStyle(0x16100a, 0.98).fillRoundedRect(x, y, w, h, 8).lineStyle(2, RARITY_COLORS[rr], 1).strokeRoundedRect(x, y, w, h, 8);
    cont.add([dim, g, this.ico(x + 24, y + 24, `icon_${def.icon}`, 32), k.text(x + 46, y + 10, `${def.name}${it.upg ? ' +' + it.upg : ''}${it.qty > 1 ? ' x' + it.qty : ''}`, 10.5, col, { wordWrap: { width: w - 56 } }), txt.setPosition(x + 12, y + 46), k.text(x + w / 2, y + h - 14, 'แตะเพื่อปิด', 7, '#8a7a60').setOrigin(0.5)]);
    this.fitScroll(cont, txt, x + 12, y + 46, w - 24, y + h - 18);   // (a long card: scrolls inside, never past the screen — director 15 Dec)
    dim.on('pointerup', () => cont.destroy()); this.infoCard?.destroy(); this.infoCard = cont;
  }
  itemDetail(c: Phaser.GameObjects.Container, g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, mode: 'bag' | 'sell' | 'smith') {
    const s = S(), k = this.k, ui = this.ui;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(x, y, w, h, 4);
    g.lineStyle(1, GOLD_D, 1).strokeRoundedRect(x, y, w, h, 4);
    const it = s.inventory.find(i => i.uid === this.selUid);
    if (!it) { c.add(k.text(x + w / 2, y + h / 2, 'แตะไอเทม\nเพื่อดูรายละเอียด', 9, '#8a7a60', { align: 'center' }).setOrigin(0.5)); return; }
    const def = itemDef(it.id);
    const rr = rarOf(it), rcol = '#' + RARITY_COLORS[rr].toString(16).padStart(6, '0');
    k.iconSlot(g, x + 6, y + 6, 30, RARITY_COLORS[rr], false, it.set === 'divine');
    if (rr >= 2) g.fillStyle(RARITY_COLORS[rr], 0.18).fillRoundedRect(x + 7, y + 7, 28, 28, 3);
    c.add(this.ico(x + 21, y + 21, `icon_${def.icon}`, 30));
    c.add(k.text(x + 42, y + 6, def.name + (it.upg ? ` +${it.upg}` : ''), 9.5, rcol, { wordWrap: { width: w - 46 } }));
    const CLS_TH: Record<string, string> = { sword: '⚔ สายดาบ', archer: '🏹 สายธนู', mage: '✦ สายเวท', cleric: '🔨 สายค้อน', assassin: '🗡 สายนักฆ่า' };   // (player report 11 Dec: the assassin's gear read "SSL undefined")
    const offCls = !!def.cls && !!s.cls && s.cls !== 'novice' && def.cls !== s.cls;
    c.add(k.text(x + 42, y + 24, (isGear(def) ? `★ ${RARITY_NAMES[rr]}` : RARITY_NAMES[def.rarity]) + (def.cls ? `  ${CLS_TH[def.cls]}` : isGear(def) ? '  ทุกสาย' : ''), 7.5, rcol));
    { const gk = gearKind(it); if (gk) c.add(k.text(x + 42, y + 34, gk, 7.5, it.set && SETS[it.set] ? '#' + SETS[it.set].col.toString(16).padStart(6, '0') : '#b8ad98')); }   // (director 3 Dec: say at the top whether it is a normal item or a set piece, and which set)
    const lines = statLines(def, it);
    let info = lines.join('\n');
    if (offCls) info += '\n⚠ ไม่ตรงสาย: ค่าพลังเหลือ 60%';
    const aff = (it.aff ?? []).map(a => '✦ ' + affixText(affShown(a, itemDef(it.id).cls) as never)).join('\n');
    if (aff) info += '\n' + aff;
    if (it.set) { const st = SETS[it.set], worn = GEAR_SLOTS.filter(sl => { const u = s.equip[sl]; return u != null && s.inventory.find(q => q.uid === u)?.set === it.set; }).length;
      info += `\n◆ ${st.name} (สวม ${worn}/5)\n  2 ชิ้น: ${fxText(st.b2)}\n  3 ชิ้น: ${fxText(st.b3)}\n  5 ชิ้น: พลังเทพจากอุปกรณ์ ×1.5 (Lv100+)`; }
    if (isGear(def)) { const dp = pieceDp(it, itemDv(S(), it)); if (dp > 0) info += `\n⚜ พลังเทพชิ้นนี้ +${dp} (Lv100+ • แดนเทพ / บันไดสู่สรวง)`; }   // (player KXZ 4 Dec: the piece's divine power was nowhere)
    if (def.god) info += '\n⚜ GOD ปลุกพลังเทพไม่ได้ (เก่งอยู่แล้ว) • ตีบวกได้ถึง +15 (Lv100) • ย้าย + ได้ถึง +15';
    if (isGear(def) && mode === 'bag' && !isEquipped(s, it.uid)) {
      const cur = derive(s).power;
      const slot = def.type as EquipSlot;
      const old = s.equip[slot];
      const d0 = derive(s); s.equip[slot] = it.uid; const d1 = derive(s), nxt = d1.power; s.equip[slot] = old;
      const diff = nxt - cur;
      info += `\n${diff >= 0 ? '▲' : '▼'} พลังรบ ${diff >= 0 ? '+' : ''}${diff}`;
      {   // ⇄ (player Qoo 5 Dec: "compare the worn piece with the new one") every stat that changes if this one is worn instead
        const ow = old != null ? s.inventory.find(q => q.uid === old) : undefined;
        const ST: [keyof typeof d0, string, number, boolean][] = [['atk', 'ATK', 1, false], ['matk', 'MATK', 1, false], ['def', 'DEF', 1, false], ['maxHp', 'HP', 1, false], ['maxMp', 'MP', 1, false], ['crit', 'คริ', 100, false], ['dr', 'ลดดาเมจที่ได้รับ', 100, false], ['attackInterval', 'ความเร็วตี', 1, true], ['moveSpeed', 'ความเร็วเดิน', 1, false], ['leech', 'ดูดเลือด', 100, false], ['mf', 'ดรอป', 1, false]];
        const parts = ST.flatMap(([key, nm, mul, low]) => { const v = ((d1[key] as number) - (d0[key] as number)) * mul; if (Math.abs(v) < (mul > 1 ? 0.05 : 0.5)) return []; const up = low ? v < 0 : v > 0, n = mul > 1 ? `${Math.abs(v).toFixed(1)}%` : low ? `${Math.round(Math.abs(v))}ms` : Math.round(Math.abs(v)).toLocaleString(); return [`${up ? '▲' : '▼'}${nm} ${low ? (v < 0 ? '-' : '+') : v > 0 ? '+' : '-'}${n}`]; });
        info += `\n⇄ ${tr('เทียบกับที่ใส่อยู่')}: ${ow ? `${tr(itemDef(ow.id).name)}${ow.upg ? ` +${ow.upg}` : ''}` : tr('ช่องนี้ว่าง')}\n   ${parts.length ? parts.join('  ') : tr('ค่าเท่าเดิม')}`;
      }
    }
    info += (info ? '\n' : '') + def.desc;
    if (mode === 'bag') info += '\n\n' + itemGuide(it).join('\n');   // (📖 what it is for / where it comes from / what the shop pays — director 22 Nov)
    const infoY = y + (gearKind(it) ? 46 : 42), infoT = k.text(x + 6, infoY, info, 8, '#e8dcc0', { wordWrap: { width: w - 12 }, lineSpacing: 2 }); c.add(infoT);
    let by = y + h - 26, capY = 0;   // (capY: where the text must stop — the buttons / the forge's parts below)
    const bw = w - 12;
    const btn = (label: string, cb: () => void, color?: number, disabled = false) => {
      c.add(k.button(x + 6, by, bw, 22, label, cb, { size: 9, color, disabled }));
      by -= 26;
    };
    if (mode === 'bag') {
      const inc: Incoming | null = def.buff ? { slot: 'buff', stat: def.buff.stat, pct: def.buff.pct } : def.elixir ? { slot: 'elixir', name: def.name } : null, clash = inc ? buffClash(s, inc) : null, ask = !!clash && this.buffAsk !== `i${it.uid}`;
      { // ✦ (director 4 Dec) old potions → a divine potion for the divine lands (the server makes it)
        const gid = /^hp_potion(_l)?$/.test(it.id) ? 'hp_potion_g' : /^mp_potion(_l)?$/.test(it.id) ? 'mp_potion_g' : '', plan = gid && GOD_POT[gid] ? potPlan(s, gid, it.id) : null;
        if (gid) btn(plan ? `✦ ${tr('อัปเป็น')} ${tr(itemDef(gid).name)} (${[plan.big ? `${tr('ใหญ่')} ${plan.big}` : '', plan.small ? `${tr('เล็ก')} ${plan.small}` : ''].filter(Boolean).join(' + ')} + 💰${plan.gold.toLocaleString()})` : `✦ ${tr('อัปเป็นยาเทพ: ต้องมียาใหญ่ 3 หรือยาเล็ก 8 (ผสมได้)')}`, () => {
          if (!plan) return;
          const fin = (r: unknown) => { const q = r as { ok?: boolean; refused?: string }; if (!q?.ok) { sfx.error(); bus.emit(EV.TOAST, q?.refused === 'gold' ? tr('ทองไม่พอ') : q?.refused === 'bag' ? tr('กระเป๋าเต็ม') : q?.refused === 'pots' ? tr('ยาเก่าไม่พอ — ต้องมียาใหญ่ 3 หรือยาเล็ก 8 (ผสมได้)') : `${tr('อัปไม่สำเร็จ ลองอีกครั้ง')} (${q?.refused ?? '?'})`, '#ffb080'); if (q?.refused && !['gold', 'bag', 'pots'].includes(q.refused)) probeNote('dng', JSON.stringify({ pot: gid, ...q })); return; }
            sfx.levelUp(); bus.emit(EV.TOAST, `✦ ${tr('ได้')} ${tr(itemDef(gid).name)} x1`, '#ffd84a'); if (!s.inventory.find(i => i.uid === it.uid)) this.selUid = null; bus.emit(EV.STATE_CHANGED); this.rebuild(); };
          if (isOnline()) actServer('potUpgrade', { id: gid, src: it.id, n: 1 }).then(fin); else fin(act('potUpgrade', { id: gid, src: it.id, n: 1 }));
        }, 0x6a4a10, !plan || s.gold < plan.gold);
      }
      if (def.sbox) btn('🎁 เปิดกล่องลับ', () => { sfx.click(); this.close(); openSbox(); }, 0x6a3a9a);
      else if (def.promo) { btn('🎁 เปิด 1 กล่อง', () => { sfx.click(); this.close(); void openPromoN(1); }, 0x8a2a2a); if (it.qty > 1) btn(`🎁 เปิดทั้งหมด (${Math.min(100, it.qty)})`, () => { sfx.click(); this.close(); void openPromoN(Math.min(100, it.qty)); }, 0xb03a1a); }
      else if (def.tok) btn('📜 ใช้ใบโอน (รับเข้าตัว)', () => {
        const r = act('useItem', { uid: it.uid }) as unknown as { ok?: boolean; refused?: string } | null;
        if (!r || r.refused) { sfx.error(); bus.emit(EV.TOAST, r?.refused === 'owned' ? 'มีอันนี้อยู่แล้ว — เทรด / ขายใบโอนต่อได้' : 'ใช้ใบโอนไม่ได้', '#ff8a6a'); return; }
        sfx.levelUp(); bus.emit(EV.TOAST, `✨ ได้รับ ${def.name.replace('📜 ใบโอน ', '')} แล้ว! (กระเป๋า → ${def.tok!.k === 'w' ? '⛈ ผู้ติดตาม' : '🐎 พาหนะ'})`, '#9fffb0');
        this.selUid = null; saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
      }, 0x6a4a10);
      else if (def.pick !== undefined) btn('🎁 เปิดหีบ เลือกอุปกรณ์', () => { sfx.click(); this.pickUid = it.uid; this.open('pick'); }, 0x6a4a10);
      else if (def.type === 'consumable') btn(ask || !clash ? 'ใช้' : '⚠ ยืนยัน ใช้ทับบัพเดิม', () => {
        if (ask) { sfx.click(); this.buffAsk = `i${it.uid}`; bus.emit(EV.TOAST, `⚠ จะทับบัพ ${clash} — คนละบัพจะทับกัน (บัพเดียวกันจะบวกเวลา) • แตะอีกครั้งเพื่อยืนยัน`, '#ffd84a'); this.rebuild(); return; }
        this.buffAsk = '';
        if (it.id === 'scroll_return' && isFpk(((this.ui as unknown as { td?: { stageN?: number } }).td?.stageN) ?? 0)) { sfx.error(); bus.emit(EV.TOAST, '🩸 ดินแดนไร้กฎใช้ม้วนกลับบ้านไม่ได้ — เดินไปที่ประตูกลับหมู่บ้าน', '#ff8a6a'); return; }
        if (it.id === 'scroll_return' && isPvp(((this.ui as unknown as { td?: { stageN?: number } }).td?.stageN) ?? 0)) { sfx.error(); bus.emit(EV.TOAST, '⚔ ในสมรภูมิใช้ม้วนกลับบ้านไม่ได้ — เดินไปที่ประตูทางออก', '#ff8a6a'); return; }   // (the war bag must be walked out)
        const r = act('useItem', { uid: it.uid }); if (!r) return;
        if (r.tired) { sfx.error(); bus.emit(EV.TOAST, r.tired === 'day' ? '🧪 ยาฟื้นแรงใช้ได้วันละ 3 ขวด — พรุ่งนี้ใช้ใหม่ได้' : '⚡ แรงยังเต็มอยู่ — เก็บไว้ใช้ตอนเหนื่อย', '#ffd84a'); return; }
        if (r.stamina !== undefined) { sfx.potion(); bus.emit(EV.TOAST, `⚡ ฟื้นแรงแล้ว! แรงเก็บของ ${r.stamina}/${GATHER_FULL + GATHER_TAIL}`, '#9fffb0'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); return; }
        { const dg = (r as { dng?: { used: number; max: number } }).dng; if (dg) { sfx.potion(); bus.emit(EV.TOAST, `🎟 ${tr('ดันเจี้ยนวันนี้ได้เพิ่ม 1 รอบ')} (${dg.used}/${dg.max})`, '#9fffb0'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); return; } }
        if (r.full) { sfx.error(); bus.emit(EV.TOAST, `⏳ ${r.buff} สะสมเวลาเต็มแล้ว (สูงสุด ${vipActive(s) ? '3 ชม. • VIP' : '1 ชม. • VIP ได้ 3 ชม.'})`, '#ffd84a'); return; }
        sfx.potion();
        bus.emit(EV.TOAST, r.recall ? 'วาร์ปกลับหมู่บ้าน...' : r.buff && r.stacked && r.left ? `⏳ ${r.buff} ต่อเวลา → เหลือ ${clock(r.left)}` : r.buff ? `${r.buff} ทำงานแล้ว` : r.food ? `อาหารในคลัง +${r.food}` : `ฟื้นฟู ${r.heal ? 'HP +' + r.heal : 'MP +' + r.mana}`, '#9fffb0');
        if (!s.inventory.find(i => i.uid === it.uid)) this.selUid = null; saveGame(s); bus.emit(EV.STATE_CHANGED);
        if (r.recall) { this.close(); bus.emit('td:recall'); } else this.rebuild();
      }, 0x1f4a2a);
      if (isGearType(def.type)) {
        if (isEquipped(s, it.uid)) btn('ถอดออก', () => { act('unequip', { uid: it.uid }); sfx.equip(); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); });
        else {
          btn('สวมใส่', () => { act('equip', { uid: it.uid }); sfx.equip(); bus.emit(EV.TOAST, `สวมใส่ ${def.name}`, '#ffe7a0'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); }, 0x1f3a5a);   // the item jumps into its slot at once
          btn('ย่อยเป็นวัตถุดิบ', () => { if ((def.rarity >= 4 || it.upg > 0 || it.dv) && !confirm(`${tr('ย่อย')} ${tr(def.name)} (${RARITY_NAMES[def.rarity]}${it.upg ? ` +${it.upg}` : ''}${it.dv ? ` ✦${it.dv}` : ''})?\n${tr('ย่อยแล้วเอาคืนไม่ได้')}${it.upg || it.dv ? `\n⚠ ${tr('+ และขั้นปลุกพลังเทพจะหายไปด้วย')}` : ''}`)) return; const r = act('dismantle', { uid: it.uid }); if (r) { sfx.upgradeOk(); bus.emit(EV.TOAST, `ได้ผลึกมานา x${r.shards}${r.cores ? ` แก่นโบราณ x${r.cores}` : ''}`, '#c89aff'); this.selUid = null; saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); } }, 0x4a2a5a);
        }
      }
    } else if (mode === 'sell') {
      const price = sellPrice(it), eq = isEquipped(s, it.uid);
      const sell = (n: number) => {
        const name = def.name, got = act('sell', { uid: it.uid, qty: n });
        if (!got) { sfx.error(); return; }
        sfx.coin(); bus.emit(EV.TOAST, `ขาย ${name} x${n} ได้ ${got.toLocaleString()} G`, '#ffd84a');
        if (!s.inventory.find(i => i.uid === it.uid)) this.selUid = null;
        refreshCollect(s); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
      };
      if (it.qty > 1) {
        btn(`ขายทั้งหมด x${it.qty}  (+${(price * it.qty).toLocaleString()} G)`, () => sell(it.qty), 0x6a4a10, eq);
        if (it.qty > 10) btn(`ขาย 10 ชิ้น  (+${(price * 10).toLocaleString()} G)`, () => sell(10), 0x5a3a10, eq);
        btn(`ขาย 1 ชิ้น  (+${price.toLocaleString()} G)`, () => sell(1), 0x5a3a10, eq);
      } else btn(`ขาย  (+${price.toLocaleString()} G)`, () => { if (isGearType(def.type) && (def.rarity >= 4 || it.upg > 0 || it.dv) && !confirm(`${tr('ขาย')} ${tr(def.name)}${it.upg ? ` +${it.upg}` : ''}${it.dv ? ` ✦${it.dv}` : ''} ${tr('ให้ร้าน')} ${price.toLocaleString()} G?\n${tr('ขายแล้วเอาคืนไม่ได้')}${it.upg || it.dv ? ` • ${tr('+ และขั้นปลุกพลังเทพจะหายไปด้วย')}` : ''}\n${tr('ของดีขายในตลาดผู้เล่นได้ราคากว่า')}`)) return; sell(1); }, 0x6a4a10, eq);
      c.add(k.text(x + 6, by + 4, eq ? '⚠ ใส่อยู่ — ถอดก่อนจึงจะขายได้' : `ราคาขายชิ้นละ ${price.toLocaleString()} G • มี ${it.qty} ชิ้น`, 7.5, eq ? '#ff9a8a' : '#ffe7a0'));
    } else if (mode === 'smith') {
      if (isGearType(def.type)) {
        if (it.upg >= maxUpgrade(def.rarity, s.level)) btn(it.upg >= MAX_UPGRADE && def.rarity >= 5 && s.level < 100 ? '💠 ปลุกพลังเกิน +10 ได้เมื่อ Lv100' : 'ระดับสูงสุดแล้ว', () => undefined, undefined, true);
        else {
          const fwU = fwOn(), cost = fwU ? { gold: 0, shards: 0, abyss: 0 } : upgradeCost(it.upg, def);   // (🌅 the farewell: free, 100%)
          // 🔥 fusion: spare gear sacrificed for luck (systems/fusion.ts) — slots by the forge's level; luck shown as a meter, never a number
          const awake = it.upg >= MAX_UPGRADE, slots = awake ? 0 : fuseSlots(s), sure = fwU || upgradeChance(it.upg) >= 1;   // (💠 awakening: no fusion)
          if (slots && !sure) {
            const fy = y + h - 150; capY = fy - 2; const bonus = fuseBonus(s, this.fodder, it.uid), fz = 24;
            c.add(k.text(x + 6, fy, '🔥 สังเวยของ (เพิ่มโชค)', 8.5, '#ffb070'));
            for (let i = 0; i < slots; i++) {
              const sx = x + 6 + i * (fz + 4), sy = fy + 14, u = this.fodder[i], f = u !== undefined ? s.inventory.find(q => q.uid === u) : undefined;
              k.iconSlot(g, sx, sy, fz, f ? RARITY_COLORS[rarOf(f)] : 0x5a3a2a, false);
              if (f) c.add(this.ico(sx + fz / 2, sy + fz / 2, `icon_${itemDef(f.id).icon}`, fz)); else c.add(k.text(sx + fz / 2, sy + fz / 2, '+', 12, '#ffb070').setOrigin(0.5));
              const z = ui.add.zone(sx, sy, fz, fz).setOrigin(0).setInteractive(); z.on('pointerup', () => { sfx.click(); if (f) this.fodder = this.fodder.filter(q => q !== u); else this.fusePick = true; this.fuseConfirm = false; this.rebuild(); }); c.add(z);
            }
            c.add(k.button(x + 10 + slots * (fz + 4), fy + 15, 64, 22, this.fusePick ? '✔ เลือกเสร็จ' : '🔥 เลือก', () => { this.fusePick = !this.fusePick; this.rebuild(); }, { size: 8, color: this.fusePick ? 0x1f4a2a : 0x6a3010 }));
            // the luck meter (no numbers)
            const mw = w - 12, my = fy + 44, r = bonus / FUSE_CAP;
            g.fillStyle(0x0a0705, 1).fillRoundedRect(x + 6, my, mw, 8, 3).fillStyle(r >= 1 ? 0xffd84a : 0x9fffb0, 1).fillRoundedRect(x + 6, my, Math.max(0, mw * r), 8, 3);
            c.add(k.text(x + 6, my + 10, `🍀 โชค: ${r <= 0 ? 'ปกติ' : r < 0.4 ? 'เพิ่มขึ้นเล็กน้อย' : r < 0.8 ? 'เพิ่มขึ้นมาก' : 'เต็มที่!'}`, 7.5, r > 0 ? '#9fffb0' : '#a89878'));
          } else if ((capY = y + h - 122) && awake) c.add(k.text(x + 6, y + h - 120, '💠 ปลุกพลัง SL (+11 ถึง +15): ยากมาก — ล้มเหลวไม่ลดระดับ เสียแค่วัตถุดิบ', 7.5, '#c8a8ff', { wordWrap: { width: w - 12 } }));
          else if (!slots) c.add(k.text(x + 6, y + h - 120, '🔥 สร้างโรงหลอมเพื่อสังเวยของเพิ่มโชค', 7.5, '#a89878', { wordWrap: { width: w - 12 } }));
          // (director 23 Nov) the chance is shown: the step's own + what earlier failures added + the fusion luck
          { const pc = fwU ? 100 : Math.round(upgradeChanceOf(it, awake ? 0 : fuseBonus(s, this.fodder, it.uid)) * 100), extra = Math.round(upgradeChanceOf(it) * 100) - Math.round(upgradeChance(it.upg) * 100);
            c.add(k.text(x + w - 6, y + h - 74, `🎯 โอกาสสำเร็จ ${pc}%${extra > 0 ? `\n(+${extra}% จากที่พลาดมา)` : ''}`, 9, pc >= 100 ? '#9fffb0' : pc >= 50 ? '#ffe7a0' : '#ffb08a', { align: 'right' }).setOrigin(1, 0)); }
          c.add(k.text(x + 6, y + h - 74, awake ? `ค่าใช้จ่าย: ${cost.gold} G\n💠 ผลึกอเวจี: ${cost.abyss} (มี ${countItem(s, 'abyss_shard')})` : `ค่าใช้จ่าย: ${cost.gold} G\nผลึกมานา: ${cost.shards} (มี ${countItem(s, 'mana_shard')})\n${it.upg >= 3 ? 'พลาดไม่แตก ไม่ลดขั้น • พลาดแล้วครั้งหน้าง่ายขึ้น' : ''}`, 8, '#ffe7a0', { lineSpacing: 2 }));
          const nf = sure ? 0 : this.fodder.length;
          if (nf && !this.fuseConfirm) btn(`ตีบวก +${it.upg + 1} (สังเวย ${nf} ชิ้น)`, () => { this.fuseConfirm = true; this.rebuild(); }, 0x6a3a10);
          else if (nf) btn(`⚠ ยืนยัน — ของที่สังเวยจะหายเสมอ`, () => { this.fuseConfirm = false; this.doUpgrade(it.uid); }, 0x8a2a10);
          else btn(awake ? `💠 ปลุกพลัง → +${it.upg + 1}` : `ตีบวก → +${it.upg + 1}`, () => this.doUpgrade(it.uid), awake ? 0x4a2a7a : 0x6a3a10);
        }
      }
    }
    this.fitScroll(c, infoT, x + 6, infoY, w - 12, Math.min(capY || Infinity, mode === 'sell' ? by + 1 : by + 23));   // (🐞 director 15 Dec: a long item's text ran under the buttons and out of the window)
  }

  fodder: number[] = []; fusePick = false; fuseConfirm = false;
  /** (director 15 Dec: "no text out of any window") a text taller than its room: a size smaller, then it scrolls — drag or
   *  the wheel, ▲▼ shows there is more */
  fitScroll(c: Phaser.GameObjects.Container, t: Phaser.GameObjects.Text, x: number, top: number, w: number, limit: number) {
    const avail = limit - top; if (!(avail > 10) || t.height <= avail) return;
    t.setFontSize('7.5px'); if (t.height <= avail) return;
    const lines = t.getWrappedText(), lh = t.height / Math.max(1, lines.length), n = Math.max(1, Math.floor((avail - 10) / lh)), max = Math.max(0, lines.length - n);
    t.setWordWrapWidth(null as unknown as number);
    let off = 0;
    const more = this.k.text(x + w, limit, '', 7, '#ffd84a').setOrigin(1, 1); c.add(more);
    const show = () => { t.setText(lines.slice(off, off + n).join('\n')); more.setText(`${off > 0 ? '▲' : ''}${off < max ? '▼' : ''} ${tr('เลื่อนดูต่อ')}`); };
    const z = this.ui.add.zone(x, top, w, avail).setOrigin(0).setInteractive(); c.add(z);
    let y0: number | null = null, o0 = 0;
    const go = (v: number) => { const nv = Math.max(0, Math.min(max, v)); if (nv !== off) { off = nv; show(); } };
    z.on('pointerdown', (p: Phaser.Input.Pointer) => { y0 = p.y; o0 = off; });
    z.on('pointermove', (p: Phaser.Input.Pointer) => { if (y0 !== null && p.isDown) go(o0 + Math.round((y0 - p.y) / 12)); });
    z.on('pointerup', () => { y0 = null; }); z.on('pointerout', () => { y0 = null; });
    z.on('wheel', (_p: unknown, _dx: number, dy: number) => go(off + Math.sign(dy) * 2));
    show();
  }
  doUpgrade(uid: number) {
    const it = S().inventory.find(i => i.uid === uid), fodder = it && !fwOn() && upgradeChance(it.upg) < 1 ? [...this.fodder] : [];
    if (it && it.upg >= MAX_UPGRADE && !fwOn()) {   // (director 4 Dec: every step past +10 says what it costs and gives)
      const d = itemDef(it.id), c = upgradeCost(it.upg, d);
      if (!confirm(`💠 ${tr('ตีบวก')} ${tr(d.name)} +${it.upg} → +${it.upg + 1}\n\n${tr('ย้าย + ไปชิ้น SL / GOD ชิ้นไหนก็ได้ถึง +15 (Lv100)')}\n\n`
        + `${tr('เสีย')}: 💰 ${c.gold.toLocaleString()} + 💠 ${tr('ผลึกอเวจี')} ${c.abyss}\n${tr('ได้รับ')}: ${tr('ค่าพลังชิ้นนี้')} +4% • ⚜ ${tr('พลังเทพ')} +${d.god ? 40 : 2}\n`
        + `${tr('ถ้าล้มเหลว')}: ${tr('เสียวัตถุดิบ แต่ + ไม่ลด')}\n\n${tr('ยืนยัน?')}`)) return;
    }
    const after = (r: ReturnType<typeof act<'upgradeItem'>>) => { if (fodder.length && (r === 'ok' || r === 'fail')) { this.fodder = []; this.fusePick = false; } this.upgradeDone(uid, r); };
    if (isOnline()) { if (this.busyAct) return; this.busyAct = true; actServer('upgradeItem', { uid, fodder }).then(r => { this.busyAct = false; after(r); }); return; }   // the server rolls the dice
    after(act('upgradeItem', { uid, fodder }));
  }
  busyAct = false;
  upgradeDone(uid: number, r: ReturnType<typeof act<'upgradeItem'>>) {
    const s = S();
    const msg: Record<string, [string, string]> = {
      ok: ['ตีบวกสำเร็จ!', '#9fffb0'], fail: ['ตีบวกล้มเหลว... (เสียวัตถุดิบ)', '#ff8a8a'], max: ['ระดับสูงสุดแล้ว', '#ffe7a0'],
      no_gold: ['ทองไม่พอ', '#ff8a8a'], no_shard: ['ผลึกมานาไม่พอ (ดรอปจากมอนสเตอร์/ซื้อที่ร้าน)', '#ff8a8a'], no_abyss: ['💠 ผลึกอเวจีไม่พอ (ด่านเทวาล่มสลาย Lv100+ / ร้านเพชร)', '#ff8a8a'], invalid: ['ตีบวกไม่ได้', '#ff8a8a'],
    };
    // (back-office report 3 Dec: "undefined is not iterable" — an answer lost while the connection dropped came back as
    //  { refused: 'timeout' }, not a word of this list) any other answer: a plain message, the window stays
    let [t, col] = msg[typeof r === 'string' ? r : ''] ?? ['เซิร์ฟไม่ตอบ — ลองกดตีบวกอีกครั้ง', '#ff8a8a'];
    // (player report 15 Nov: "it does not show what level it is now — I have to leave and look") the result says the level
    if (r === 'ok' || r === 'fail') { const it = s.inventory.find(i => i.uid === uid); if (it) t = r === 'ok' ? `✨ ตีบวกสำเร็จ! ${itemDef(it.id).name} → +${it.upg}` : `💥 ตีบวกล้มเหลว... ${itemDef(it.id).name} ตอนนี้ +${it.upg} (เสียวัตถุดิบ) • ครั้งหน้าโอกาส ${Math.round(upgradeChanceOf(it) * 100)}%`; else if (r === 'fail') t = '💥 ตีบวกล้มเหลว... ของแตกหายไป'; }
    if (r === 'ok') { sfx.upgradeOk(); bus.emit('td:fx', 'fx_upgrade_ok'); } else if (r === 'fail') { sfx.upgradeFail(); bus.emit('td:fx', 'fx_upgrade_fail'); } else sfx.error();
    bus.emit(EV.TOAST, t, col);
    if (r === 'ok' || r === 'fail') {
      const ui = this.ui;
      const fl = ui.add.rectangle(0, 0, ui.VW, 360, r === 'ok' ? 0xfff0a0 : 0xff2020, 0.35).setOrigin(0);
      ui.tweens.add({ targets: fl, alpha: 0, duration: 400, onComplete: () => fl.destroy() });
      const it = s.inventory.find(i => i.uid === uid);
      this.upgradeCard(it ?? null, r === 'ok');
    }
    bus.emit(EV.STATE_CHANGED); if (this.isOpen) this.rebuild();
  }

  /** ⚒ the upgrade result card (director 15 Nov: show the level, and make it look good): the item's icon glowing in its
   *  rarity colour, a big +N; success = gold rays turning, sparks bursting out, the number pops; failure = red, a shake,
   *  the number greys (or "broken" when the item is gone). Tap or wait ~1.8 s. */
  upgradeCard(it: InvItem | null, ok: boolean) {
    const ui = this.ui, k = this.k, VH = ui.VH ?? 360, cx = ui.VW / 2, cy = VH / 2 - 10, D = 10050;
    const rar = it ? rarOf(it) : 0, rc = RARITY_COLORS[rar], col = ok ? 0xffd84a : 0xff5a4a;
    const parts: Phaser.GameObjects.GameObject[] = [];
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { parts.push(o); return o; };
    const dim = add(ui.add.rectangle(0, 0, ui.VW, VH, 0x000000, 0.45).setOrigin(0).setDepth(D).setInteractive());
    const c = add(ui.add.container(cx, cy).setDepth(D + 1)) as Phaser.GameObjects.Container;
    if (!ui.textures.exists('ui_glow')) {   // a soft round glow (made once)
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x2 = cv.getContext('2d')!, gr = x2.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 128, 128); ui.textures.addCanvas('ui_glow', cv);
    }
    if (!ui.textures.exists('ui_ray')) {   // light rays (made once)
      const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x2 = cv.getContext('2d')!; x2.translate(128, 128);
      for (let i = 0; i < 12; i++) { x2.rotate(Math.PI / 6); const gr = x2.createLinearGradient(0, 0, 0, -128); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.beginPath(); x2.moveTo(-6, 0); x2.lineTo(-18, -128); x2.lineTo(18, -128); x2.lineTo(6, 0); x2.fill(); }
      ui.textures.addCanvas('ui_ray', cv);
    }
    const glowKey = 'ui_glow';
    if (ok) {   // turning rays behind the card
      for (let i = 0; i < 2; i++) { const ray = ui.add.image(0, 0, 'ui_ray').setTint(i ? 0xfff2b0 : col).setBlendMode(Phaser.BlendModes.ADD).setScale(i ? 1.3 : 1.8).setAlpha(i ? 0.5 : 0.7); c.add(ray); ui.tweens.add({ targets: ray, angle: i ? -360 : 360, duration: i ? 9000 : 6000, repeat: -1 }); ui.tweens.add({ targets: ray, alpha: { from: 0.35, to: 0.8 }, duration: 700, yoyo: true, repeat: -1 }); }
      const back = ui.add.image(0, 0, glowKey).setTint(col).setBlendMode(Phaser.BlendModes.ADD).setScale(2.6, 1.8).setAlpha(0.55); c.add(back);
    }
    const W = 220, H = 150, g = ui.add.graphics();
    g.fillStyle(0x140c08, 0.96).fillRoundedRect(-W / 2, -H / 2, W, H, 10).lineStyle(3, col, 1).strokeRoundedRect(-W / 2, -H / 2, W, H, 10).lineStyle(1, 0x000000, 0.6).strokeRoundedRect(-W / 2 + 4, -H / 2 + 4, W - 8, H - 8, 8);
    c.add(g);
    c.add(k.text(0, -H / 2 + 10, ok ? tr('✨ ตีบวกสำเร็จ! ✨') : it ? tr('💥 ตีบวกล้มเหลว') : tr('💥 ของแตกหายไป'), 12, ok ? '#ffe07a' : '#ff8a7a').setOrigin(0.5, 0));
    // the item: rarity halo + icon
    { const halo = ui.add.image(-56, 4, glowKey).setTint(ok ? (rar >= 2 ? rc : 0xffd84a) : 0xff4a3a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9).setAlpha(0.8); c.add(halo); ui.tweens.add({ targets: halo, scale: { from: 0.75, to: 1 }, alpha: { from: 0.5, to: 0.9 }, duration: 700, yoyo: true, repeat: -1 }); }
    const slot = ui.add.graphics(); k.iconSlot(slot, -56 - 22, 4 - 22, 44, rc, false); c.add(slot);
    if (it) { const ic = this.ico(-56, 4, `icon_${itemDef(it.id).icon}`, 40); if (!ok) (ic as Phaser.GameObjects.Image).setTint?.(0x8a6a6a); c.add(ic); }
    // the number
    const num = k.text(30, -2, it ? `+${it.upg}` : '✖', 38, ok ? '#ffe07a' : '#9a8a8a', { stroke: ok ? '#6a3a00' : '#200a0a', strokeThickness: 6 }).setOrigin(0.5);
    c.add(num);
    if (it) c.add(k.text(30, 30, itemDef(it.id).name, 8.5, '#' + rc.toString(16).padStart(6, '0'), { wordWrap: { width: 110 }, align: 'center' }).setOrigin(0.5, 0));
    c.add(k.text(0, H / 2 - 16, ok ? tr('แตะเพื่อปิด') : tr('เสียวัตถุดิบ • แตะเพื่อปิด'), 7, '#a89878').setOrigin(0.5, 0));
    // motion
    c.setScale(0.3).setAlpha(0); ui.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 260, ease: 'Back.easeOut' });
    num.setScale(ok ? 2.4 : 1); ui.tweens.add({ targets: num, scale: 1, duration: ok ? 420 : 1, delay: 180, ease: 'Bounce.easeOut' });
    if (ok) {
      {
        const em = ui.add.particles(cx + 30, cy - 4, 'ui_glow', { speed: { min: 70, max: 200 }, lifespan: 1000, scale: { start: 0.14, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffe07a, 0xffffff, rc], blendMode: Phaser.BlendModes.ADD, emitting: false }).setDepth(D + 2);
        em.explode(36); add(em);
      }
      ui.cameras.main.flash(180, 255, 236, 160);
    } else { ui.tweens.add({ targets: c, x: { from: cx - 7, to: cx + 7 }, duration: 50, yoyo: true, repeat: 4, delay: 260, onComplete: () => c.setX(cx) }); ui.cameras.main.shake(160, 0.006); }
    let gone = false;
    const close = () => { if (gone) return; gone = true; ui.tweens.add({ targets: [c, dim], alpha: 0, duration: 220, onComplete: () => parts.forEach(o => o.destroy()) }); };
    dim.on('pointerup', close); ui.time.delayedCall(1900, close);
  }

  // ---------------- CHARACTER ----------------
  buildStats(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(560, ui.VW - 20), H = 320;
    const { x, y, g } = this.window(c, W, H, 'ตัวละคร & สกิล');
    const d = derive(s);
    const lx = x + 14, ly = y + 32;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(lx, ly, 250, H - 44, 4);
    c.add(k.text(lx + 8, ly + 6, `${s.name} • ${formName(s.cls, activeTier(s))} (ร่าง ${activeTier(s) + 1})   Lv ${s.level}   ${s.level >= MAX_LEVEL ? `⭐ ${paraView(s).lv}` : `EXP ${s.exp}/${expToNext(s.level)}`}`, 9, '#ffe7a0'));
    g.fillStyle(0x2a1d12, 1).fillRoundedRect(lx + 6, ly + 22, 238, 34, 4);
    g.lineStyle(1, GOLD, 1).strokeRoundedRect(lx + 6, ly + 22, 238, 34, 4);
    { const dp = s.level >= 90 ? divinePower(s) : 0;   // (🌑 divine power: shown from Lv90 — it works only in the divine lands and the sky dungeon)
      c.add(k.text(lx + 125, ly + 27, dp ? `พลังรบ ${d.power.toLocaleString()}  •  ⚜ พลังเทพ ${dp}` : `พลังรบ  ${d.power.toLocaleString()}`, dp ? 12 : 15, '#ffd84a').setOrigin(0.5, 0)); }
    const rows: [string, string][] = [
      ['HP', String(d.maxHp)], ['MP', String(d.maxMp)], ...(noMatk() ? [['ATK', String(d.atk)]] : [['MATK', String(d.matk)]]) as [string, string][], ['DEF', String(d.def)],
      ['คริติคอล', (d.crit * 100).toFixed(1) + '%' + (d.critCap ? ' ' + tr('ตัน') : '') + ' (' + tr('คริแรง') + ' x' + d.critMul.toFixed(2) + ')'], ['ความเร็วโจมตี', (1000 / d.attackInterval).toFixed(2) + '/วิ' + (d.aspdCap ? ' ' + tr('ตัน') + (d.hitMul > 1.001 ? ' (' + tr('ตีแรง') + ' +' + Math.round((d.hitMul - 1) * 100) + '%)' : '') : '')],
      ['ความเร็วเดิน', String(Math.round(d.moveSpeed))], ...(S().cls === 'mage' ? [['🔮 ดูดMP / CD', (d.mleech * 100).toFixed(0) + '% / -' + d.aspdCdr.toFixed(0) + '%']] as [string, string][] : [['ดูดเลือด', (d.leech * 100).toFixed(0) + '%'] as [string, string]]), ['ลดดาเมจที่ได้รับ', (d.dr * 100).toFixed(0) + '%'], ...(d.evade > 0 ? [['หลบ', (d.evade * 100).toFixed(1) + '%'] as [string, string]] : []),
      ['🍀 โชค', '+' + Math.round(d.mf)], ['EXP', '+' + Math.round((d.expBonus - 1) * 100) + '%'],
    ];
    rows.forEach(([a, v], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      c.add(k.text(lx + 12 + col * 120, ly + 64 + row * 20, a, 8, '#b8a078'));
      c.add(k.text(lx + 118 + col * 120, ly + 64 + row * 20, v, 9, '#ffffff').setOrigin(1, 0));
    });
    { const spent = pointsSpent(s), cost = resetCost(s);   // 🔄 every skill point back (director 23 Nov)
      c.add(k.button(lx + 8, ly + 216, 234, 20, spent ? `🔄 รีเซ็ตแต้มสกิล (คืน ${spent} แต้ม) • ${cost ? `💰${cost.toLocaleString()}` : 'ฟรี 1 ครั้ง!'}` : '🔄 รีเซ็ตแต้มสกิล (ยังไม่ได้ใช้แต้ม)', () => {
        if (!spent) { sfx.error(); return; }
        if (!confirm(tr(`รีเซ็ตแต้มสกิลทั้งหมด? สกิลและสกิลติดตัวจะกลับเป็นเลเวลเริ่มต้น แล้วได้แต้มคืน`) + ` (${spent}) ${cost ? `💰${cost.toLocaleString()}` : tr('ฟรี 1 ครั้ง!')}`)) return;
        const done = (r: unknown) => { const q = r as { ok?: boolean; back?: number; refused?: string }; if (q?.ok) { splitPassives(s); s.skillLv = {}; clearOwnPassives(s); sfx.levelUp(); bus.emit(EV.STATE_CHANGED); bus.emit(EV.TOAST, `🔄 คืนแต้มสกิล ${q.back} แต้มแล้ว — อัปใหม่ได้เลย`, '#9fffb0'); } else { sfx.error(); bus.emit(EV.TOAST, q?.refused === 'gold' ? 'ทองไม่พอ' : 'รีเซ็ตไม่ได้', '#ff8a8a'); } this.rebuild(); };
        if (isOnline()) actServer('resetPoints', {}).then(done); else done(act('resetPoints', {}));
      }, { size: 8, color: spent ? 0x3a2a5a : 0x2a1d12, disabled: !spent })); }
    { const pv = paraView(s), on = s.level >= MAX_LEVEL;   // ⭐ glory stars (src/ui/paraDom.ts)
      c.add(k.button(lx + 8, ly + 190, 234, 22, on ? `🌳 ต้นไม้ดาวเทพ ⭐${pv.lv}${pv.free ? `  •  ดาวว่าง ${pv.free}` : ''}` : '🌳 ต้นไม้ดาวเทพ (ปลดล็อก Lv100)', () => { this.close(); openPara(); }, { size: 9, color: on && pv.free ? 0x6a4a10 : 0x2a1d12 })); }
    c.add(k.text(lx + 8, ly + H - 70, 'พลังมาจาก เลเวล (ปลดล็อกอุปกรณ์ขั้นสูง + แต้มสกิล) และอุปกรณ์ (ยิ่งแรร์ ขาว→เขียว→ฟ้า→ม่วง→ส้ม ยิ่งแรง)' + (s.buff && s.buff.until > Date.now() ? `\n🍲 บัฟอาหาร +${s.buff.pct}% เหลือ ${Math.ceil((s.buff.until - Date.now()) / 60000)} นาที` : ''), 7.5, '#d8ccb0', { wordWrap: { width: 232 } }));
    const rx = lx + 260, rw = x + W - 14 - rx;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(rx, ly, rw, H - 44, 4);
    // skill points: big and clear; every + shows what it gives, uses a point, and greys out with no points / at the top
    g.fillStyle(s.skillPts ? 0x1f3a1f : 0x2a1d12, 1).fillRoundedRect(rx + 6, ly + 4, rw - 12, 20, 4);
    c.add(k.text(rx + 12, ly + 7, `✨ แต้มสกิล: ${s.skillPts}`, 10, s.skillPts ? '#9fffb0' : '#a89878'));
    // ⭐ (director 23 Nov) two tabs: the form's active skills / the class's passives (systems/passives.ts)
    const pas = s.cls !== 'novice' && this.skTab === 'passive', fpTab = s.cls !== 'novice' && this.skTab === 'form';
    if (s.cls !== 'novice') (['active', 'passive', 'form'] as const).forEach((tb, i) => c.add(k.button(rx + rw - 176 + i * 58, ly + 5, 55, 18, tb === 'active' ? '🔥 สกิล' : tb === 'passive' ? '⭐ ติดตัว' : '🌟 ร่าง', () => { this.skTab = tb; this.rebuild(); }, { size: 8, color: this.skTab === tb ? 0x6a4a10 : 0x2a1d12 })));
    else c.add(k.text(rx + rw - 12, ly + 9, s.skillPts ? 'กด + เพื่ออัปสกิล' : 'แต้มได้จาก: เลเวลอัป • บอสครั้งแรก • เควสต์หลัก • ล็อกอิน 7 วัน', 7.5, s.skillPts ? '#c8f0c0' : '#8a7a60').setOrigin(1, 0));
    if (pas) classPassives(s.cls).forEach((p, i) => {
      const sy = ly + 30 + i * 58, lv = passiveLv(s, p.id), max = lv >= PASSIVE_MAX, cost = passiveCost(lv), can = !max && s.skillPts >= cost;
      g.fillStyle(0x1a120c, 1).fillRoundedRect(rx + 6, sy - 2, rw - 12, 54, 4);
      c.add(k.text(rx + 20, sy + 14, p.icon, 18).setOrigin(0.5));
      c.add(k.text(rx + 38, sy, `${p.name}  Lv ${lv}${max ? ' (MAX)' : `/${PASSIVE_MAX}`}`, 9, '#ffd84a'));
      c.add(k.text(rx + 38, sy + 13, `ติดตัวตลอด • ตอนนี้: ${lv ? passiveText(p, lv) : 'ยังไม่ได้อัป'}`, 7.5, '#ffe7a0', { wordWrap: { width: rw - 100 } }));
      c.add(k.text(rx + 38, sy + 26, max ? '✔ อัปเต็มแล้ว' : `อัป Lv ${lv + 1}: ${passiveText(p, lv + 1)} • ใช้ ${cost} แต้ม`, 7.5, max ? '#ffd84a' : can ? '#9fffb0' : '#8a7a60', { wordWrap: { width: rw - 100 } }));
      c.add(k.button(x + W - 54, sy + 8, 34, 24, max ? 'MAX' : '+', () => {
        if (!can) { sfx.error(); bus.emit(EV.TOAST, max ? 'อัปเต็มแล้ว' : `แต้มสกิลไม่พอ (ต้องใช้ ${cost} แต้ม)`, '#ffb080'); return; }
        this.passAct('upPassive', p.id, () => { sfx.levelUp(); bus.emit(EV.STATE_CHANGED); bus.emit(EV.TOAST, `⭐ ${p.name} Lv ${lv + 1}! ${passiveText(p, lv + 1)}`, '#ffd84a'); this.rebuild(); });
      }, { size: max ? 8 : 12, disabled: !can, color: 0x6a4a10 }));
    });
    // 🌟 (director 29 Nov) the form passives: one per form 2-5 — unlock with gold once the form is reached, then skill points
    if (fpTab) classFormPassives(s.cls).forEach((p, i) => {
      const sy = ly + 30 + i * 58, reached = (s.tier ?? 0) >= p.tier, unl = fpUnlocked(s, p.id), lv = fpLv(s, p.id), max = lv >= PASSIVE_MAX, cost = fpCost(lv), gold = FORM_PASSIVE_GOLD[p.tier];
      const can = reached && unl && !max && s.skillPts >= cost;
      g.fillStyle(reached ? 0x1a120c : 0x120d0a, 1).fillRoundedRect(rx + 6, sy - 2, rw - 12, 54, 4);
      const tex = 'icon_pas_' + p.id;
      if (ui.textures.exists(tex)) c.add(ui.add.image(rx + 20, sy + 16, tex).setDisplaySize(28, 28).setAlpha(reached && unl ? 1 : 0.45));
      else c.add(k.text(rx + 20, sy + 14, p.icon, 18).setOrigin(0.5).setAlpha(reached && unl ? 1 : 0.45));
      c.add(k.text(rx + 38, sy, `${p.name}  ${tr('ร่าง')} ${p.tier + 1}  •  Lv ${lv}${max ? ' (MAX)' : `/${PASSIVE_MAX}`}`, 9, reached ? '#ffd84a' : '#8a7a60'));
      // (director 29 Nov: "so clear nobody has to ask") what it does — with this level's numbers (Lv1's before it is learnt) — then one short line for the next step
      c.add(k.text(rx + 38, sy + 12, p.desc(Math.max(1, lv)), 7.5, lv ? '#ffe7a0' : '#c8b898', { wordWrap: { width: rw - 110 } }));
      c.add(k.text(rx + 38, sy + 38, !reached ? `🔒 ${tr('ต้องเปลี่ยนเป็นร่าง')} ${p.tier + 1} ${tr('ก่อน')} (Lv ${FORM_LEVEL[p.tier]})` : !unl ? `${tr('ปลดล็อกด้วย')} 💰${gold.toLocaleString()}` : max ? tr('✔ อัปเต็มแล้ว') : `${tr('อัป')} Lv ${lv + 1}: ${lv ? p.val(lv) + ' → ' : ''}${p.val(lv + 1)} • ${tr('ใช้')} ${cost} ${tr('แต้ม')}`, 7.5, !reached ? '#8a7a60' : !unl ? '#ffd27a' : max ? '#ffd84a' : can ? '#9fffb0' : '#8a7a60'));
      if (reached && !unl) c.add(k.button(x + W - 74, sy + 8, 54, 24, `💰${gold >= 1000 ? gold / 1000 + 'k' : gold}`, () => {
        if (s.gold < gold) { sfx.error(); bus.emit(EV.TOAST, tr('ทองไม่พอ'), '#ffb080'); return; }
        this.passAct('unlockPassive', p.id, () => { sfx.levelUp(); bus.emit(EV.STATE_CHANGED); bus.emit(EV.TOAST, `🌟 ${p.name} ${tr('ปลดล็อกแล้ว! อัปด้วยแต้มสกิลได้เลย')}`, '#ffd84a'); this.rebuild(); });
      }, { size: 8, color: 0x6a4a10 }));
      else c.add(k.button(x + W - 54, sy + 8, 34, 24, max ? 'MAX' : reached ? '+' : '🔒', () => {
        if (!can) { sfx.error(); bus.emit(EV.TOAST, !reached ? `${tr('ต้องเปลี่ยนเป็นร่าง')} ${p.tier + 1} ${tr('ก่อน')}` : max ? tr('อัปเต็มแล้ว') : `${tr('แต้มสกิลไม่พอ')} (${tr('ต้องใช้')} ${cost} ${tr('แต้ม')})`, '#ffb080'); return; }
        this.passAct('upPassive', p.id, () => { sfx.levelUp(); bus.emit(EV.STATE_CHANGED); bus.emit(EV.TOAST, `🌟 ${p.name} Lv ${lv + 1}! ${p.desc(lv + 1)}`, '#ffd84a'); this.rebuild(); });
      }, { size: max ? 8 : 12, disabled: !can, color: 0x6a4a10 }));
    });
    if (!pas && !fpTab) currentSkills(s).map(id => SKILL_BY_ID[id]).forEach((sk, i, all) => {
      const sy = ly + 30 + i * (all.length > 4 ? 51 : 62);   // (✚ 5 skills for the Tank: closer rows, all inside the window)
      c.add(ui.add.image(rx + 20, sy + 16, ui.textures.exists('sk_' + sk.id) ? 'sk_' + sk.id : skillIconKey(ui, sk)).setDisplaySize(30, 30));   // (the same picture as the skill button — a player saw different ones)
      const slv = s.skillLv[sk.id] ?? 1, max = slv >= skillCap(sk.id), can = !max && s.skillPts >= 1;
      const pct = (lv: number) => Math.round(sk.power * (1 + SKILL_GROWTH * (lv - 1)) * (activeTier(s) >= 4 ? FORM5_SK : 1) * 100), st = sk.kind === 'heal' ? 'ของ HP สูงสุด (ฟื้นฟู)' : sk.kind === 'shield' ? 'ของ HP สูงสุด (โล่)' : sk.stat === 'matk' ? 'MATK' : 'ATK';   // (heal / shield: a share of max HP, not of ATK — 24 Nov)
      c.add(k.text(rx + 38, sy, `${sk.name}  Lv ${slv}${max ? ' (MAX)' : `/${skillCap(sk.id)}`}`, 9, '#9ad8ff'));
      const info = k.text(rx + 38, sy + 11, skillInfo(sk), 7, '#ffe7a0', { wordWrap: { width: rw - 90 } }); c.add(info);   // (📖 what the skill does — director 15 Nov)
      const ny = Math.max(sy + 22, info.y + info.height + 1);
      // (buff skills: what the buff gives at this level and the next — they used to show "0% → 0%")
      const bt = (lv: number) => { const b = buffAt(sk, lv); return [b.atk ? `ATK +${b.atk}%` : '', b.def ? `DEF +${b.def}%` : '', b.aspd ? `ตีเร็ว +${b.aspd}%` : ''].filter(Boolean).join(' ') + ` นาน ${b.dur / 1000} วิ`; };
      const isBuff = sk.kind === 'buff';
      c.add(k.text(rx + 38, ny, `ตอนนี้: ${isBuff ? bt(slv) + '  •  ' : sk.power ? pct(slv) + '% ' + st + '  •  ' : ''}MP ${sk.mp}  •  คูลดาวน์ ${Math.round(skillCd(s, sk) / 100) / 10} วิ`, 7, '#d8ccb0', { wordWrap: { width: rw - 90 } }));
      if (skillCap(sk.id) > 1) c.add(k.text(rx + 38, ny + 10, max ? '✔ อัปเต็มแล้ว' : isBuff ? `อัป Lv ${slv + 1}: ${bt(slv + 1)}` : `อัป Lv ${slv + 1}: ${pct(slv)}% → ${pct(slv + 1)}% ${st} (แรงขึ้น +${pct(slv + 1) - pct(slv)}%)`, 7.5, max ? '#ffd84a' : can ? '#9fffb0' : '#8a7a60', { wordWrap: { width: rw - 90 } }));
      c.add(k.button(x + W - 54, sy + 4, 34, 24, max ? 'MAX' : '+', () => {
        if (!can) { sfx.error(); bus.emit(EV.TOAST, max ? 'สกิลนี้อัปเต็มแล้ว' : 'แต้มสกิลไม่พอ — เลเวลอัปเพื่อรับแต้มเพิ่ม', '#ffb080'); return; }
        const before = s.skillPts;
        if (act('upSkill', { id: sk.id })) {
          sfx.levelUp(); bus.emit(EV.STATE_CHANGED);
          bus.emit(EV.TOAST, `✨ ${sk.name} Lv ${slv + 1}! ${pct(slv)}% → ${pct(slv + 1)}% ${st} • แต้มสกิล ${before} → ${s.skillPts}`, '#9fffb0');
          this.rebuild();   // the points and the button change at once
        }
      }, { size: max ? 8 : 12, disabled: !can, color: 0x1f4a2a }));
    });
  }

  skTab: 'active' | 'passive' | 'form' = 'active';
  /** (KXZ 29 Nov: "upgrading one form passive resets the other") passives go up only when the SERVER says so — the game
   *  used to raise them here first, and when the server saw other numbers (gold / points) it put the whole state back,
   *  so a passive just raised seemed to vanish */
  passBusy = false;
  passAct(name: 'upPassive' | 'unlockPassive', id: string, ok: () => void) {
    if (this.passBusy) return;
    const fin = (r: unknown) => { this.passBusy = false; if (r && !refused(r)) ok(); else { sfx.error(); bus.emit(EV.TOAST, tr('เซิร์ฟเวอร์ไม่รับ — ทองหรือแต้มไม่พอ'), '#ffb080'); this.rebuild(); } };
    if (isOnline()) { this.passBusy = true; actServer(name, { id }).then(fin, () => { this.passBusy = false; }); } else fin(act(name, { id }));
  }
  // ---------------- VILLAGE PLOT ----------------
  openPlot(i: number) { this.plot = i; this.open('plot'); }
  /** the bounty board: this slot's wandering lord, where, how long, what it pays */
  buildBounty(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, b = act('bountyInfo', {});
    const W = Math.min(480, ui.VW - 16), H = 250, { x, y, g } = this.window(c, W, H, '📜 กระดานค่าหัว');
    const st = STAGES[b.n - 1], left = Math.max(0, b.until - Date.now()), mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60;
    g.fillStyle(0x2a1d12, 0.95).fillRoundedRect(x + 14, y + 32, W - 28, 150, 6).lineStyle(1, GOLD_D, 1).strokeRoundedRect(x + 14, y + 32, W - 28, 150, 6);
    const pk = `c_${b.mob.key}_idle`;
    if (ui.textures.exists(pk)) { const im = ui.add.image(x + 70, y + 100, pk, 0); im.setScale(96 / Math.max(im.width, im.height)); c.add(im); }
    else loadIdle(ui, [b.mob.key], () => { if (this.cur === 'bounty') this.rebuild(); });
    c.add(k.text(x + 130, y + 42, `👑 ${b.name}`, 13, '#ffb04a'));
    c.add(k.text(x + 130, y + 66, `📍 ${mapName(b.n)} (มอน Lv${st.level})`, 9.5, '#e8dcc0'));
    c.add(k.text(x + 130, y + 84, b.killed ? '✅ คุณปราบไปแล้วในรอบนี้ — รอค่าหัวรอบถัดไป' : `⏱ เร่ร่อนอยู่อีก ${mm}:${String(ss).padStart(2, '0')} นาที`, 9.5, b.killed ? '#9fffb0' : '#ffe7a0'));
    c.add(k.text(x + 130, y + 104, `ค่าหัว: 💰${b.gold.toLocaleString()} + แก่นโบราณ 1 + ของดรอประดับบอส (Rare ขึ้นไป + ชิ้นส่วนเซ็ต)`, 8, '#9ad8ff', { wordWrap: { width: W - 160 } }));
    c.add(k.text(x + 130, y + 140, 'ตัวใหญ่ เลือดเยอะ ตีแรง — ชวนเพื่อนไปด้วยได้ • ค่าหัวใหม่ทุก 20 นาที', 7.5, '#a89878', { wordWrap: { width: W - 160 } }));
    c.add(k.button(x + W / 2 - 90, y + H - 50, 180, 26, b.killed ? 'รอรอบถัดไป' : `⚔ ไป ${mapName(b.n)}`, () => { this.close(); bus.emit('td:goStage', b.n); }, { size: 10, color: 0x7a3a10, disabled: b.killed || s.level < st.req }));
  }
  /** mounts: the horse for gold, the limited fire dragon from playing; choose what you ride */
  buildMounts(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, on = mountOn(s);
    const kinds = (['pet', 'horse', 'name', 'sea'] as CosKind[]).filter(q => cosOwned(s, q)), aura = stormAuraLeft(s), extra = kinds.length || aura ? 40 : 0;
    const W = Math.min(560, ui.VW - 16), H = 270 + extra, { x, y, g } = this.window(c, W, H, '🐎 สัตว์ขี่');
    c.add(k.text(x + 16, y + 30, 'ขี่แล้ววิ่งเร็วขึ้น • ฮีโร่ทุกร่างขึ้นขี่ได้ • ตี/ใช้สกิล/เก็บของ = ลงจากหลังชั่วครู่ แล้วขึ้นขี่ต่อเอง • ในอาคารลงเดิน', 8, '#9ad8ff', { wordWrap: { width: W - 32 } }));
    const cw = (W - 44) / 2;
    (['horse', 'dragon'] as MountId[]).forEach((id, i) => {   // (the shop window: the two to buy / earn — slot-machine mounts are ridden from the bag)
      const d = MOUNTS[id], cx = x + 16 + i * (cw + 12), cy = y + 54, ch = H - 70 - extra, own = hasMount(s, id), riding = on === id;
      g.fillStyle(d.limited ? 0x2a1210 : 0x2a1d12, 0.95).fillRoundedRect(cx, cy, cw, ch, 6).lineStyle(d.limited ? 2 : 1, d.limited ? 0xff7a3a : GOLD_D, 1).strokeRoundedRect(cx, cy, cw, ch, 6);
      const tk = `m_${d.key}_idle`;
      const skin = id === 'horse' ? activeHorseSkin(s) : null;
      if (ui.textures.exists(tk)) { const im = ui.add.image(cx + cw / 2, cy + 74, tk, 1).setOrigin(0.5, 0.75); im.setScale(Math.min(1.25, 110 / im.width)); if (skin && SKIN_TINT[skin]) im.setTint(SKIN_TINT[skin]); c.add(im); }
      if (d.limited) c.add(k.text(cx + cw - 8, cy + 6, '✦ LIMITED ✦', 8, '#ffb04a').setOrigin(1, 0));
      c.add(k.text(cx + 10, cy + 96, `${d.name}${skin ? ' (ดำนิล)' : ''}`, 11, d.limited ? '#ffb04a' : '#ffe7a0'));
      c.add(k.text(cx + 10, cy + 114, `💨 วิ่งเร็วขึ้น ${Math.round((rideSpeed(d.speed, skin) - 1) * 100)}%`, 9, '#9fffb0'));
      c.add(k.text(cx + 10, cy + 130, own ? (riding ? '✅ กำลังใช้อยู่' : '✔ เป็นของคุณแล้ว') : d.price ? `ราคา 💰${d.price.gold.toLocaleString()} • ต้อง Lv${d.price.lv}` : `ได้จาก: ${d.limited}`, 8, own ? '#9fffb0' : '#e8dcc0', { wordWrap: { width: cw - 20 } }));
      const bx = cx + 10, by = cy + ch - 34, bw = cw - 20;
      if (own) c.add(k.button(bx, by, bw, 24, riding ? '🚶 ลงเดิน' : '🐎 ขี่ตัวนี้', () => { act('mountSelect', { id: riding ? null : id }); sfx.click(); bus.emit(EV.STATE_CHANGED); saveGame(s); this.rebuild(); }, { size: 9.5, color: riding ? 0x3a2a2a : 0x1f4a2a }));
      else if (d.price) c.add(k.button(bx, by, bw, 24, `🛒 ซื้อ 💰${d.price.gold.toLocaleString()}`, () => { const r = act('mountBuy', { id }); if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'gold' ? 'ทองไม่พอ' : r.refused === 'level' ? `ต้องเลเวล ${d.price!.lv}` : 'ซื้อไม่ได้', '#ff8a8a'); return; } sfx.levelUp(); bus.emit(EV.TOAST, `🐎 ได้ ${d.name} แล้ว! ขึ้นขี่เลย`, '#9fffb0'); bus.emit(EV.STATE_CHANGED); saveGame(s); this.rebuild(); }, { size: 9.5, color: 0x4a3a10, disabled: s.gold < d.price.gold || s.level < d.price.lv }));
      else c.add(k.text(cx + cw / 2, by + 6, DWHEEL_OPEN ? '🔒 ยังไม่ได้รับ' : '🔒 ยังไม่ได้รับ — ซื้อด้วยเงินจริงไม่ได้', 8, '#a89878').setOrigin(0.5, 0));
    });
    // ✨ the diamond wheel's looks (systems/cosmetics.ts): each on / off
    if (extra) {
      const ry = y + H - 46, NAMES: Record<CosKind, string> = { pet: '⛈ เมฆพายุ', horse: '🐴 สกินม้าดำนิล', name: '🏷 ชื่อสีทอง', sea: '🌊 ชื่อฟ้าทะเลลึก' };
      c.add(k.text(x + 16, ry, '✨ ของพิเศษ', 9, '#ffe7a0'));
      const bw = Math.min(150, (W - 110) / Math.max(1, kinds.length));
      kinds.forEach((q, i) => { const isOn = cosOn(s, q); c.add(k.button(x + 92 + i * (bw + 6), ry - 4, bw, 22, `${NAMES[q]}: ${isOn ? 'เปิด' : 'ปิด'}`, () => { act('cosmetic', { k: q, on: !isOn }); sfx.click(); bus.emit(EV.STATE_CHANGED); saveGame(s); this.rebuild(); }, { size: 8.5, color: isOn ? 0x1f4a2a : 0x3a2a2a })); });
      c.add(k.text(x + 16, ry + 22, (aura ? `🌩 ออร่าพายุ เหลือ ${Math.floor(aura / 86400000)} วัน ${Math.floor(aura / 3600000) % 24} ชม. • ` : '') + (kinds.includes('pet') ? 'เมฆพายุ: วิ่งเร็วขึ้น 5% + ⚡ ลูกศรชี้ทางไปบอสเร่ร่อน และบอกเมื่อบอสโผล่แผนที่อื่น' : '') + (kinds.includes('horse') ? ' • ม้าดำนิล: วิ่งเร็วขึ้น 35% (ม้าปกติ 30%)' : ''), 7.5, '#c8b898', { wordWrap: { width: W - 32 } }));
    }
  }
  /** 👥 the account's characters (systems/chars.ts): play another, make a new one, buy a slot; the shared house chest */
  buildChars(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, list = charList(s), slots = slotCount(s);
    const W = Math.min(560, ui.VW - 16), H = 300, { x, y, g } = this.window(c, W, H, '👥 ตัวละครของฉัน');
    const td = (ui as unknown as { td?: { stageN?: number; dungeon?: unknown; raid?: unknown; defense?: unknown; warSide?: unknown; inside?: number } }).td;
    const canSwitch = !!td && !td.stageN && !td.dungeon && !td.raid && !td.defense && !td.warSide;
    const CLS: Record<string, string> = { novice: 'ชาวบ้าน', sword: 'สายดาบ', archer: 'สายธนู', mage: 'สายเวท', cleric: 'สายผู้พิทักษ์', assassin: 'สายนักฆ่า' };
    const rh = 40;
    for (let i = 1; i <= MAX_SLOTS; i++) {
      const ch = list.find(q => q.slot === i), cy = y + 32 + (i - 1) * (rh + 6), rx = x + 14, rw = W - 28;
      g.fillStyle(ch?.active ? 0x2a3a1a : 0x22180f, 0.95).fillRoundedRect(rx, cy, rw, rh, 5).lineStyle(1, ch?.active ? 0x9fffb0 : 0x5a4a3a, 1).strokeRoundedRect(rx, cy, rw, rh, 5);
      c.add(k.text(rx + 10, cy + 6, `ช่อง ${i}`, 8, '#a89878'));
      if (ch) {
        c.add(k.text(rx + 54, cy + 5, ch.name || '(ไม่มีชื่อ)', 11, '#ffe7a0'));
        c.add(k.text(rx + 54, cy + 22, `${CLS[ch.cls] ?? ch.cls}${ch.cls !== 'novice' ? ` • ${formName(ch.cls as ClassId, ch.tier)}` : ''} • Lv ${ch.level}`, 8, '#c8b898'));
        if (ch.active) c.add(k.text(rx + rw - 10, cy + 13, '✅ กำลังเล่น', 9, '#9fffb0').setOrigin(1, 0));
        else c.add(k.button(rx + rw - 130, cy + 8, 120, 24, '▶ เล่นตัวนี้', () => {
          if (!canSwitch) { bus.emit(EV.TOAST, 'สลับตัวละครได้เฉพาะในหมู่บ้าน', '#ff9a6a'); return; }
          if (this.busyAct) return; this.busyAct = true;
          actServer('charSwitch', { slot: ch.slot }).then(r => {
            this.busyAct = false;
            if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, 'สลับตัวละครไม่สำเร็จ ลองใหม่', '#ff9a6a'); return; }
            const st = (r as unknown as { st: Record<string, unknown> }).st, cur = S() as unknown as Record<string, unknown>;   // (the whole state of the chosen character: start over with it)
            for (const key of Object.keys(cur)) delete cur[key]; Object.assign(cur, st); saveGame(S());
            bus.emit(EV.TOAST, `👥 กำลังสลับเป็น ${ch.name}...`, '#ffe7a0'); setTimeout(() => location.reload(), 400);
          });
        }, { size: 9.5, color: 0x1f4a2a }));
      } else if (i <= slots) {
        c.add(k.button(rx + 54, cy + 8, rw - 64, 24, '➕ สร้างตัวละครใหม่ (ฟรี)', () => askCharName(() => { sfx.levelUp(); bus.emit(EV.TOAST, 'สร้างตัวละครแล้ว — กด ▶ เล่นตัวนี้ เพื่อสลับไปเล่น', '#9fffb0'); this.rebuild(); }), { size: 9.5, color: 0x2a4a6a }));
      } else {
        c.add(k.button(rx + 54, cy + 8, rw - 64, 24, i === slots + 1 ? `🔒 ซื้อช่องตัวละคร 💎${SLOT_PRICE}` : '🔒 ปลดช่องก่อนหน้าก่อน', () => {
          if (i !== slots + 1 || this.busyAct) return; this.busyAct = true;
          actServer('charSlotBuy', undefined).then(r => { this.busyAct = false;
            if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'diamonds' ? `เพชรไม่พอ (ต้องใช้ 💎${SLOT_PRICE})` : 'ซื้อไม่ได้', '#ff9a6a'); }
            else { sfx.coin(); bus.emit(EV.TOAST, 'ปลดช่องตัวละครแล้ว!', '#9fffb0'); saveGame(S()); bus.emit(EV.STATE_CHANGED); }
            this.rebuild(); });
        }, { size: 9.5, color: 0x3a2a4a, disabled: i !== slots + 1 }));
      }
    }
    const fy = y + 32 + MAX_SLOTS * (rh + 6) + 2;
    c.add(k.text(x + 16, fy, '🤝 ใช้ร่วมกัน: ทอง เพชร VIP หมู่บ้าน หีบเก็บของ พาหนะ ของพิเศษ • แยกกัน: อาชีพ เลเวล อุปกรณ์ กระเป๋า สกิล เควส', 7.5, '#c8b898', { wordWrap: { width: W - 180 } }));
    c.add(k.button(x + W - 160, fy - 2, 146, 24, '📤 ส่งของให้ตัวละคร', () => this.open('charsend'), { size: 9, color: 0x1f4a5a }));
    c.add(k.button(x + W - 160, fy + 24, 146, 22, '📦 หีบเก็บของรวม', () => this.open('stash'), { size: 8.5, color: 0x4a3a10 }));
  }
  /** 📤 send items to another of the account's characters: pick who, tap an item, send (straight into their bag) */
  sendTo = 0; sendUid = -1; sendQty = 1;
  buildCharSend(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, others = charList(s).filter(q => !q.active);
    const W = Math.min(640, ui.VW - 16), H = 320, { x, y, g } = this.window(c, W, H, '📤 ส่งของให้ตัวละคร');
    if (!others.length) {
      c.add(k.text(x + W / 2, y + H / 2 - 16, 'ยังไม่มีตัวละครอื่นในไอดีนี้', 11, '#e8dcc0').setOrigin(0.5));
      c.add(k.button(x + W / 2 - 100, y + H / 2 + 6, 200, 26, '👥 สร้างตัวละครใหม่', () => this.open('chars'), { size: 10, color: 0x2a4a6a })); return;
    }
    if (!others.some(q => q.slot === this.sendTo)) this.sendTo = others[0].slot;
    const to = others.find(q => q.slot === this.sendTo)!, CLS: Record<string, string> = { novice: 'ชาวบ้าน', sword: 'ดาบ', archer: 'ธนู', mage: 'เวท', cleric: 'ผู้พิทักษ์', assassin: 'นักฆ่า' };
    // who receives: one big button per character
    c.add(k.text(x + 16, y + 34, 'ส่งให้:', 10, '#ffe7a0'));
    others.forEach((q, i) => c.add(k.button(x + 66 + i * 168, y + 28, 160, 26, `${q.name} • ${CLS[q.cls] ?? q.cls} Lv${q.level}`, () => { this.sendTo = q.slot; this.rebuild(); }, { size: 9, color: q.slot === this.sendTo ? 0x6a4a10 : 0x2a1d12 })));
    // my bag (equipped pieces cannot be sent)
    const cols = 6, cs = 36, gap = 4, gx = x + 14, gy = y + 66, rows = 6, items = s.inventory.slice(0, cols * rows);
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(gx - 4, gy - 4, cols * (cs + gap) + 4, rows * (cs + gap) + 4, 4);
    if (!s.inventory.some(i => i.uid === this.sendUid)) { this.sendUid = -1; this.sendQty = 1; }
    items.forEach((it, j) => {
      const cx = gx + (j % cols) * (cs + gap), cy = gy + Math.floor(j / cols) * (cs + gap), def = itemDef(it.id), eq = isEquipped(s, it.uid);
      k.iconSlot(g, cx, cy, cs, RARITY_COLORS[rarOf(it)], it.uid === this.sendUid, it.set === 'divine');
      c.add(this.ico(cx + cs / 2, cy + cs / 2, `icon_${def.icon}`, cs).setAlpha(eq ? 0.35 : 1));
      if (it.qty > 1) c.add(k.text(cx + cs - 2, cy + cs - 1, String(it.qty), 8, '#ffffff').setOrigin(1, 1));
      if (it.upg && !k.glyphs(c, cx + cs - 2, cy + 1.5, '+' + it.upg, 7, 1)) c.add(k.text(cx + cs - 2, cy + 1, '+' + it.upg, 7.5, '#9fffb0').setOrigin(1, 0));
      if (eq) c.add(k.text(cx + 2, cy + 1, 'E', 8, '#ffd84a'));
      const z = ui.add.zone(cx, cy, cs, cs).setOrigin(0).setInteractive();
      z.on('pointerup', () => { if (eq) { bus.emit(EV.TOAST, 'ถอดอุปกรณ์ออกก่อนส่ง', '#ff9a6a'); return; } sfx.click(); this.sendUid = it.uid; this.sendQty = it.qty; this.rebuild(); });
      c.add(z);
    });
    // the card on the right: what, how many, to whom, the send button
    const dx = gx + cols * (cs + gap) + 8, dw = x + W - 14 - dx, dy = gy - 4, dh = rows * (cs + gap) + 4;
    g.fillStyle(0x1a140e, 0.95).fillRoundedRect(dx, dy, dw, dh, 6).lineStyle(1.5, 0xd9b45a, 1).strokeRoundedRect(dx, dy, dw, dh, 6);
    const it = s.inventory.find(i => i.uid === this.sendUid);
    if (!it) { c.add(k.text(dx + dw / 2, dy + dh / 2, `แตะไอเทมในกระเป๋า\nเพื่อส่งให้ ${to.name}`, 10, '#a89878', { align: 'center' }).setOrigin(0.5)); return; }
    const def = itemDef(it.id), rr = rarOf(it), col = '#' + RARITY_COLORS[rr].toString(16).padStart(6, '0'), stack = !!def.stack;
    k.iconSlot(g, dx + dw / 2 - 26, dy + 12, 52, RARITY_COLORS[rr]); c.add(this.ico(dx + dw / 2, dy + 38, `icon_${def.icon}`, 52));
    c.add(k.text(dx + dw / 2, dy + 70, def.name + (it.upg ? ` +${it.upg}` : ''), 10.5, col, { align: 'center', wordWrap: { width: dw - 16 } }).setOrigin(0.5, 0));
    c.add(k.text(dx + dw / 2, dy + 90, isGear(def) ? `★ ${RARITY_NAMES[rr]}` : `มี ${it.qty} ชิ้น`, 8.5, col).setOrigin(0.5, 0));
    if (stack && it.qty > 1) {   // how many
      const q = Math.max(1, Math.min(it.qty, this.sendQty)), set = (n: number) => { this.sendQty = Math.max(1, Math.min(it.qty, n)); this.rebuild(); };
      c.add(k.button(dx + 12, dy + 110, 30, 22, '−', () => set(q - 1), { size: 11 }));
      c.add(k.text(dx + dw / 2, dy + 114, `${q} / ${it.qty}`, 11, '#ffffff').setOrigin(0.5, 0));
      c.add(k.button(dx + dw - 42, dy + 110, 30, 22, '+', () => set(q + 1), { size: 11 }));
      c.add(k.button(dx + dw / 2 - 40, dy + 138, 80, 18, 'ทั้งหมด', () => set(it.qty), { size: 8 }));
    }
    const n = stack ? Math.max(1, Math.min(it.qty, this.sendQty)) : it.qty;
    c.add(k.text(dx + dw / 2, dy + dh - 66, `➜ ${to.name}`, 11, '#9fffb0').setOrigin(0.5, 0));
    c.add(k.button(dx + 10, dy + dh - 42, dw - 20, 30, `📤 ส่ง${n > 1 ? ` x${n}` : ''} ให้ ${to.name}`, () => {
      if (this.busyAct) return; this.busyAct = true;
      actServer('charGive', { uid: it.uid, slot: to.slot, qty: n }).then(r => {
        this.busyAct = false;
        if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, ({ full: `กระเป๋าของ ${to.name} เต็ม`, equipped: 'ถอดอุปกรณ์ออกก่อนส่ง' } as Record<string, string>)[r.refused] ?? 'ส่งไม่สำเร็จ ลองใหม่', '#ff9a6a'); }
        else { sfx.coin(); bus.emit(EV.TOAST, `📤 ส่ง ${def.name}${n > 1 ? ' x' + n : ''} ให้ ${to.name} แล้ว — อยู่ในกระเป๋าของเขา`, '#9fffb0'); saveGame(S()); bus.emit(EV.STATE_CHANGED); }
        this.rebuild();
      });
    }, { size: 10, color: 0x1f4a5a }));
  }
  /** the guild window on a tab (and a defense slot picked) */
  openGuild(tab: GuildTab, slot = -1) { this.guildTab = tab; if (slot >= 0) this.guildSlot = slot; this.guildPick = null; this.open('guild'); }

  costText(c: Cost) {
    const s = S();
    const parts: [string, boolean][] = [];
    if (c.gold) parts.push([`ทอง ${c.gold}`, s.gold >= c.gold]);
    for (const k of ['wood', 'stone', 'food'] as const) if (c[k]) parts.push([`${RES_NAMES[k]} ${c[k]}`, s.res[k] >= c[k]!]);
    for (const [id, n] of Object.entries(c.items ?? {})) parts.push([`${itemDef(id).name} ${n}`, countItem(s, id) >= n]);
    return parts;
  }

  addCost(c: Phaser.GameObjects.Container, x: number, y: number, w: number, cost: Cost) {
    let cx = x, cy = y;
    for (const [t, ok] of this.costText(cost)) {
      const tx = this.k.text(cx, cy, t, 7.5, ok ? '#c8e8b0' : '#ff8a7a');
      if (cx + tx.width > x + w) { cx = x; cy += 11; tx.setPosition(cx, cy); }
      c.add(tx); cx += tx.width + 8;
    }
    return cy + 12;
  }

  buildPlot(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const b = buildingAt(s, this.plot);
    const only = (ui as unknown as { plotChoices?: (p: number) => string[] }).plotChoices?.(this.plot) ?? [];
    const single = !b && only.length === 1;
    const W = single ? 240 : Math.min(560, ui.VW - 20), H = single ? 230 : 300;
    const { x, y, g } = this.window(c, W, H, b ? `${BUILDINGS[b.type as BuildingId].name}  Lv ${b.level}` : single ? `สร้าง${BUILDINGS[only[0] as BuildingId].name}` : `ที่ดินแปลง ${this.plot + 1} — เลือกสิ่งก่อสร้าง`);
    const top = y + 34;
    if (!b) {
      const ids = (only.length ? only : Object.keys(BUILDINGS).filter(i => i !== 'home')) as BuildingId[];
      const cols = single ? 1 : 5, rows = Math.ceil(ids.length / cols);
      const cw = (W - 28 - (cols - 1) * 5) / cols, ch = (H - 44 - (rows - 1) * 5) / rows;
      ids.forEach((id, i) => {
        const d = BUILDINGS[id], cx = x + 14 + (i % cols) * (cw + 5), cy = top + Math.floor(i / cols) * (ch + 5);
        const have = s.buildings.some(q => q.type === id);
        g.fillStyle(have ? 0x1a140e : 0x2a1d12, 0.92).fillRoundedRect(cx, cy, cw, ch, 4).lineStyle(1, GOLD_D, 1).strokeRoundedRect(cx, cy, cw, ch, 4);
        const tk = `o_${id === 'home' ? 'house' : id}_0`, art = ui.textures.exists(tk) ? tk : `ai_bld_${id}_1`;   // top-down art when available
        if (ui.textures.exists(art)) { const im = ui.add.image(cx + cw - 4, cy + 4, art).setOrigin(1, 0); const sc = Math.min(40 / im.width, 34 / im.height); im.setScale(sc).setAlpha(have ? 0.4 : 1); c.add(im); }
        c.add(k.text(cx + 5, cy + 4, `${d.icon} ${d.name}`, 9.5, have ? '#8a7a60' : '#ffd84a'));
        c.add(k.text(cx + 5, cy + 20, d.effect(1), 7, '#9ad8ff', { wordWrap: { width: cw - 50 } }));
        this.addCost(c, cx + 5, cy + 42, cw - 10, levelCost(d, 1));
        const ok = !have && canAfford(s, levelCost(d, 1));
        c.add(k.button(cx + 5, cy + ch - 24, cw - 10, 19, have ? 'สร้างแล้ว' : 'สร้าง', () => {
          if (act('build', { plot: this.plot, id })) { sfx.levelUp(); bus.emit(EV.TOAST, `เริ่มก่อสร้าง${d.name}!`, '#9fffb0'); bus.emit(EV.STATE_CHANGED); this.close(); }
          else { sfx.error(); bus.emit(EV.TOAST, 'วัตถุดิบไม่พอ', '#ff8a8a'); }
        }, { size: 9, disabled: !ok, color: 0x1f4a2a }));
      });
      return;
    }
    const d = BUILDINGS[b.type as BuildingId];
    const lx = x + 14, lw = 230;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(lx, top, lw, H - 48, 4);
    const dsc = k.text(lx + 8, top + 6, d.desc, 8.5, '#e8dcc0', { wordWrap: { width: lw - 16 }, lineSpacing: 2 }); c.add(dsc);
    c.add(k.text(lx + 8, Math.max(top + 50, dsc.y + dsc.height + 4), `ตอนนี้: ${d.effect(b.level)}`, 8.5, '#9ad8ff', { wordWrap: { width: lw - 16 } }));
    if (underConstruction(b)) {
      c.add(k.text(lx + 8, top + 90, `🔨 กำลังก่อสร้าง Lv ${b.level}… เสร็จใน ${Math.ceil((b.done! - Date.now()) / 1000)} วินาที`, 9, '#ffd84a', { wordWrap: { width: lw - 16 } }));
    } else if (b.level < d.maxLevel && b.level >= GOD_BLD_LV && s.level < GOD_BLD_REQ) {
      c.add(k.text(lx + 8, top + 86, `✨ Lv ${b.level + 1}–${d.maxLevel} = ขั้นเทพ ต้องเลเวลตัวละคร ${GOD_BLD_REQ}`, 9, '#ffd84a', { wordWrap: { width: lw - 16 } }));
    } else if (b.level < d.maxLevel) {
      c.add(k.text(lx + 8, top + 86, `${b.level >= GOD_BLD_LV ? '✨ ' : ''}อัปเกรดเป็น Lv ${b.level + 1}: ${d.effect(b.level + 1)}`, 8.5, '#9fffb0', { wordWrap: { width: lw - 16 } }));
      const ey = this.addCost(c, lx + 8, top + 122, lw - 16, levelCost(d, b.level + 1));
      c.add(k.button(lx + 8, Math.max(ey + 4, top + H - 82), lw - 16, 26, `⬆ อัปเกรด Lv ${b.level + 1}`, () => {
        if (act('upgradeBuilding', { plot: this.plot })) { sfx.levelUp(); bus.emit(EV.TOAST, `เริ่มอัปเกรด ${d.name} → Lv ${b.level}`, '#9fffb0'); bus.emit(EV.STATE_CHANGED); this.close(); }
        else { sfx.error(); bus.emit(EV.TOAST, 'วัตถุดิบไม่พอ — ไปเก็บที่ 🌿 ป่าดงดิบ', '#ff8a8a'); }
      }, { size: 10, color: 0x1f4a2a, disabled: !canAfford(s, levelCost(d, b.level + 1)) }));
    } else c.add(k.text(lx + 8, top + 90, 'เลเวลสูงสุดแล้ว', 9, '#ffd84a'));
    const rx = lx + lw + 8, rw = x + W - 14 - rx;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(rx, top, rw, H - 48, 4);
    if (b.type === 'home' && !underConstruction(b)) {   // 🛏 sleep from the house's front (player feedback 15 Nov: no need to walk in to the bed)
      c.add(k.text(rx + 8, top + 6, '🛏 นอนพัก', 11, '#9ad8ff'));
      c.add(k.text(rx + 8, top + 26, `นอนแล้วออกจากเกมได้เลย ระหว่างนอน:\n• พลังพักผ่อน ชั่วโมงละ 10 ตัว (ล่ามอนได้ EXP +50%) — มีอยู่ ${homeOf(s).rest}\n• ⚡ แรงเก็บของคืนเร็วขึ้น ชั่วโมงละ ${BED_REGEN} (+${GATHER_REGEN} ที่ฟื้นเอง)\n• HP / MP เต็มทันที\nกลับเข้าเกมแล้วตื่นเอง`, 8, '#e8dcc0', { wordWrap: { width: rw - 16 }, lineSpacing: 3 }));
      c.add(k.button(rx + 8, top + H - 90, rw - 16, 30, homeOf(s).sleptAt ? '😴 กำลังนอนอยู่' : '🛏 นอนพักเลย', () => { ((this.ui as unknown as { td: { useHot(a: { sleep: true }): void } }).td).useHot({ sleep: true }); this.close(); }, { size: 11, color: 0x1f3a5a, disabled: !!homeOf(s).sleptAt }));
    }
    if (b.type === 'forge') {
      c.add(k.text(rx + 8, top + 6, `หลอมของ (ใช้ผลึกมานา ${b.level} ชิ้น • มี ${countItem(s, 'mana_shard')})`, 9, '#ffe7a0'));
      GEAR_SLOTS.forEach((slot, i) => {
        const r = forgeRecipe(b.level, slot), yy = top + 22 + i * 50;   // (5 slots — 22 Nov)
        g.fillStyle(0x2a1d12, 0.9).fillRoundedRect(rx + 6, yy, rw - 12, 46, 3);
        c.add(k.text(rx + 12, yy + 3, `${SLOT_TH[slot]}  • ขั้นต่ำ ${RARITY_NAMES[r.minRarity]}`, 9, '#' + RARITY_COLORS[r.minRarity].toString(16).padStart(6, '0')));
        this.addCost(c, rx + 12, yy + 18, rw - 110, r.cost);
        c.add(k.button(rx + rw - 90, yy + 12, 78, 24, 'หลอม', () => {
          if (isOnline()) { if (this.busyAct) return; this.busyAct = true; actServer('craft', { slot }).then(res => { this.busyAct = false; crafted(res); }); return; }   // the server rolls the dice
          crafted(act('craft', { slot }));
        }, { size: 10, color: 0x6a3a10 }));
        const crafted = (res: ReturnType<typeof act<'craft'>>) => {
          if (refused(res)) { sfx.error(); bus.emit(EV.TOAST, '🔥 โรงหลอมกลางถูกทำลาย — ช่วยกันซ่อมที่หมู่บ้านกลางก่อน', '#ff9a6a'); return; }
          if (res.ok) {
            for (const t of dailyToasts((res as { daily?: unknown }).daily)) bus.emit(EV.TOAST, t, '#9fffb0');   // (☀ counted by the server — 23 Nov audit)
            sfx.upgradeOk(); bus.emit('td:fx', res.rar >= 4 ? 'fx_ore_rare' : 'fx_upgrade_ok'); const col = '#' + RARITY_COLORS[res.rar].toString(16).padStart(6, '0');
            bus.emit(EV.TOAST, `หลอมได้ [${RARITY_NAMES[res.rar]}] ${itemDef(res.id).name}!`, col);
            const fl = ui.add.rectangle(0, 0, ui.VW, 360, RARITY_COLORS[res.rar], 0.35).setOrigin(0);
            ui.tweens.add({ targets: fl, alpha: 0, duration: 500, onComplete: () => fl.destroy() });
            bus.emit(EV.STATE_CHANGED); this.rebuild();
          } else { sfx.error(); bus.emit(EV.TOAST, { no_res: 'วัตถุดิบไม่พอ', no_shard: 'ผลึกมานาไม่พอ', bag_full: 'กระเป๋าเต็ม', no_forge: 'ยังไม่มีโรงหลอม' }[res.reason], '#ff8a8a'); }
        };
      });
    } else if (b.type === 'kitchen') {
      const p = mealPower(b.level);
      c.add(k.text(rx + 8, top + 6, `ทำอาหาร (ใช้อาหาร ${p.food} • มี ${s.res.food})`, 9, '#ffe7a0'));
      c.add(k.button(rx + rw - 96, top + 2, 88, 20, '⚗ ปรุงยาจากแร่', () => this.open('alchemy'), { size: 8.5, color: 0x4a1a6a }));
      (Object.keys(MEALS) as MealId[]).forEach((m, i) => {
        const md = MEALS[m], yy = top + 26 + i * 72, lockd = b.level < md.minLv;
        g.fillStyle(0x2a1d12, 0.9).fillRoundedRect(rx + 6, yy, rw - 12, 66, 3);
        c.add(k.text(rx + 12, yy + 4, md.name + (lockd ? `  🔒 ครัว Lv${md.minLv}` : ''), 10, lockd ? '#8a7a60' : '#ffd84a'));
        c.add(k.text(rx + 12, yy + 22, `${md.desc} +${p.pct}% นาน ${p.mins} นาที`, 8, '#e8dcc0', { wordWrap: { width: rw - 110 } }));
        const clash = buffClash(s, { slot: 'buff', stat: md.stat, pct: p.pct, meal: true }), ask = !!clash && this.buffAsk !== `m${m}`;
        c.add(k.button(rx + rw - 90, yy + 20, 78, 26, ask || !clash ? 'ทำ' : '⚠ ยืนยัน', () => {
          if (ask) { sfx.click(); this.buffAsk = `m${m}`; bus.emit(EV.TOAST, `⚠ จะทับบัพ ${clash} — คนละบัพจะทับกัน (บัพเดียวกันจะบวกเวลา) • แตะอีกครั้งเพื่อยืนยัน`, '#ffd84a'); this.rebuild(); return; }
          this.buffAsk = '';
          const r = act('cook', { meal: m });
          if (r === 'ok') { sfx.heal(); const left = (s.buff?.until ?? 0) - Date.now(); bus.emit(EV.TOAST, `กิน${md.name}! +${p.pct}% • เหลือ ${clock(left)}`, '#9fffb0'); bus.emit(EV.STATE_CHANGED); this.rebuild(); }
          else { sfx.error(); bus.emit(EV.TOAST, r === 'full' ? `⏳ สะสมเวลาเต็มแล้ว (สูงสุด ${vipActive(s) ? '3 ชม. • VIP' : '1 ชม. • VIP ได้ 3 ชม.'})` : r === 'no_food' ? 'อาหารไม่พอ — ล่าสัตว์ใน 🌿 ป่าดงดิบ' : 'ยังทำไม่ได้', '#ff8a8a'); }
        }, { size: 10, color: 0x5a3a10, disabled: lockd }));
      });
    } else if (d.produces) {
      const nm = d.produces === 'gold' ? 'ทอง' : RES_NAMES[d.produces];
      c.add(k.text(rx + 8, top + 6, `ผลผลิตสะสม: ${Math.floor(b.stored)} ${nm}`, 11, '#ffe7a0'));
      c.add(k.text(rx + 8, top + 30, `ผลิตต่อเนื่องแม้ไม่ได้เล่น (เก็บได้สูงสุด 2 ชั่วโมง) • เดินเข้าใกล้อาคารเพื่อเก็บ`, 8.5, '#e8dcc0', { wordWrap: { width: rw - 16 } }));
    } else if (b.type === 'warehouse') {
      c.add(k.text(rx + 8, top + 6, `กระเป๋าตอนนี้ ${invSize(s)} ช่อง`, 11, '#ffe7a0'));
      c.add(k.text(rx + 8, top + 30, 'ยิ่งกระเป๋าใหญ่ ยิ่งเก็บของดรอปได้มากก่อนต้องกลับเมือง', 8.5, '#e8dcc0', { wordWrap: { width: rw - 16 } }));
    }
  }

  // ---------------- CLASS / FORMS ----------------
  buildJob(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(580, ui.VW - 16), H = 310;
    const nf = nextForm(s);
    const { x, y, g } = this.window(c, W, H, s.tier === 0 ? 'เลือกสายอาชีพ — ร่างที่ 2' : `เปลี่ยนร่างที่ ${(nf ?? s.tier) + 1}`);
    const top = y + 32;
    const doIt = (cls?: ClassId) => {
      const wasVillager = (s.tier ?? 0) === 0;
      const ar = act('advanceClass', { cls });
      if (ar.ok) {
        // a starter weapon for the new class line (given by the server; the NPC shop no longer sells gear)
        if (wasVillager && ar.weapon) bus.emit(EV.TOAST, `ได้รับอาวุธเริ่มต้น: ${itemDef(ar.weapon).name}`, '#9fffb0');
        sfx.levelUp();
        const nm = formName(s.cls, s.tier);
        bus.emit(EV.TOAST, `กลายเป็น ${nm}!`, '#ffd84a');
        if (ar.refund) bus.emit(EV.TOAST, `✨ คืนแต้มสกิล ${ar.refund} แต้ม — ไปอัปสกิลชุดใหม่ได้เลย (หน้าตัวละคร)`, '#9fffb0');
        this.close();
        bus.emit(EV.STATE_CHANGED);
        (ui.world as unknown as { levelUpFx(): void }).levelUpFx();
      }
    };
    if (s.tier === 0) {
      const ids: ClassId[] = ['sword', 'archer', 'mage', 'cleric', 'assassin'];
      const cw = (W - 28 - 24) / 5;
      ids.forEach((id, i) => {
        const d = CLASSES[id], cx = x + 14 + i * (cw + 6);
        g.fillStyle(0x2a1d12, 0.9).fillRoundedRect(cx, top, cw, H - 46, 4).lineStyle(1, GOLD_D, 1).strokeRoundedRect(cx, top, cw, H - 46, 4);
        c.add(k.text(cx + cw / 2, top + 6, d.forms[1], 12, '#ffd84a').setOrigin(0.5, 0));
        const b2 = classBonusAt(id, 1), b5 = classBonusAt(id, 4);   // (⚖ 15 Dec: the real bonus — the class's damage factor included)
        const sg = (v: number) => (v > 0 ? '+' : '') + v;   // (🗡 the assassin has minus HP / DEF)
        const L: [string, string][] = [['atk', 'ATK'], ['matk', 'MATK'], ['hp', 'HP'], ['def', 'DEF'], ['crit', 'คริ'], ['critDmg', 'คริแรง'], ['aspd', 'ตีเร็ว'], ['evade', 'หลบ'], ['leech', 'ดูดเลือด'], ['exp', 'EXP']];
        const bt = L.filter(([q]) => b5[q] && (id === 'mage' ? q !== 'atk' : q !== 'matk')).map(([q, n]) => `${n} ${sg(b2[q])}→${sg(b5[q])}%`).join('  ');
        // (🧾 15 Dec: the texts follow each other and shrink together until they fit above the button — the assassin's long text overlapped)
        const parts: [string, string, number][] = [[tr(d.desc).split(' • ')[0], '#e8dcc0', 0],   /* (the first part: the rest is in the wiki) */ [`โบนัสอาชีพ ร่าง2→ร่าง5: ${bt}`, '#9fffb0', 5], ['สกิล: ' + classSkills(id, 1).map(q => SKILL_BY_ID[q].name).join(', '), '#9ad8ff', 5], ['ร่างถัดไป:\n' + d.forms.slice(2).map((f, j) => `Lv${FORM_LEVEL[j + 2]} ${f}`).join('\n'), '#c8b898', 5]];
        const ts = parts.map(([t, col]) => k.text(cx + 6, 0, t, 7.5, col, { wordWrap: { width: cw - 12 }, lineSpacing: 1 }));
        const lay = () => { let y = top + 26; ts.forEach((t, i) => { y += parts[i][2]; t.setY(y); y += t.height; }); return y; };
        for (let f = 7.5; lay() > top + H - 86 && f > 5; f -= 0.5) for (const t of ts) t.setFontSize(f);
        for (const t of ts) c.add(t);
        c.add(k.button(cx + 6, top + H - 80, cw - 12, 24, 'เลือกสายนี้', () => doIt(id), { size: 9.5, color: 0x1f4a2a }));
      });
      return;
    }
    const d = CLASSES[s.cls];
    const t = nf ?? s.tier;
    c.add(k.text(x + W / 2, top + 10, `${d.forms[s.tier]}  ➜  ${d.forms[t]}`, 16, '#ffd84a').setOrigin(0.5, 0));
    const ns = CLASSES[s.cls].skills[t] ?? [];
    c.add(k.text(x + W / 2, top + 50, `โบนัสสายเพิ่มอีกขั้น • ชุดใหม่${ns.length ? ` • สกิลใหม่: ${ns.map(q => SKILL_BY_ID[q].name).join(', ')}` : ''}`, 9, '#9fffb0', { align: 'center', wordWrap: { width: W - 40 } }).setOrigin(0.5, 0));
    c.add(k.button(x + W / 2 - 80, top + H - 90, 160, 30, '✨ เปลี่ยนร่าง', () => doIt(), { size: 12, color: 0x6a3a8a, disabled: nf === null }));
  }

  // ---------------- CHANGING ROOM ----------------
  // ---------------- 🎡 the gold lucky wheel (systems/wheel.ts) ----------------
  // ---------------- 🎁 selector chest: choose one piece of gear of its rarity ----------------
  pickUid = -1; pickSel = ''; pickPage = 0;
  buildPick(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, ch = s.inventory.find(i => i.uid === this.pickUid), cd = ch ? itemDef(ch.id) : null;
    const W = Math.min(620, ui.VW - 16), H = 330;
    const { x, y, g } = this.window(c, W, H, cd ? `🎁 ${cd.name}` : '🎁 หีบเลือกอุปกรณ์');
    if (!ch || !cd || cd.pick === undefined) { c.add(k.text(x + W / 2, y + 140, 'ไม่พบหีบ', 11, '#8a7a60').setOrigin(0.5)); return; }
    const list = pickChoices(cd.pick, s.cls), per = 12, pages = Math.max(1, Math.ceil(list.length / per)); this.pickPage = Math.min(this.pickPage, pages - 1);
    const col = '#' + RARITY_COLORS[cd.pick].toString(16).padStart(6, '0');
    c.add(k.text(x + 16, y + 34, `เลือกอุปกรณ์ ${RARITY_NAMES[cd.pick]} ได้ 1 ชิ้น (มีหีบ ${ch.qty}) • ของตรงอาชีพคุณขึ้นก่อน • ค่าพิเศษสุ่มเหมือนของดรอป`, 8, '#c8b898'));
    const T: Record<string, string> = { weapon: 'อาวุธ', armor: 'เกราะ', accessory: 'เครื่องประดับ' };
    list.slice(this.pickPage * per, this.pickPage * per + per).forEach((d, i) => {
      const cx = x + 14 + (i % 2) * ((W - 28) / 2 + 0), cy = y + 52 + Math.floor(i / 2) * 36, cw = (W - 34) / 2, on = this.pickSel === d.id, other = !!d.cls && d.cls !== s.cls && s.cls !== 'novice';
      g.fillStyle(on ? 0x3a2a10 : 0x1a140e, 0.92).fillRoundedRect(cx, cy, cw, 32, 3).lineStyle(on ? 2 : 1, on ? GOLD : RARITY_COLORS[cd.pick!], on ? 1 : 0.5).strokeRoundedRect(cx, cy, cw, 32, 3);
      c.add(this.ico(cx + 16, cy + 16, `icon_${d.icon}`, 26));
      c.add(k.text(cx + 34, cy + 3, `${d.name}${other ? '  (อาชีพอื่น)' : ''}`, 8.5, other ? '#8a7a60' : col));
      c.add(k.text(cx + 34, cy + 17, [T[d.type] ?? d.type, ...statLines(d, { uid: -1, id: d.id, qty: 1, upg: 0 } as InvItem).slice(0, 2)].join('  •  '), 6.8, '#c8b898'));
      const z = ui.add.zone(cx, cy, cw, 32).setOrigin(0).setInteractive(); z.on('pointerup', () => { sfx.click(); this.pickSel = d.id; this.rebuild(); }); c.add(z);
    });
    if (pages > 1) {
      c.add(k.button(x + 14, y + H - 30, 30, 18, '◀', () => { this.pickPage = (this.pickPage + pages - 1) % pages; this.rebuild(); }, { size: 8 }));
      c.add(k.text(x + 54, y + H - 27, `${this.pickPage + 1}/${pages}`, 8, '#c8b898'));
      c.add(k.button(x + 90, y + H - 30, 30, 18, '▶', () => { this.pickPage = (this.pickPage + 1) % pages; this.rebuild(); }, { size: 8 }));
    }
    const sel = list.find(d => d.id === this.pickSel);
    c.add(k.button(x + W - 214, y + H - 32, 200, 24, sel ? `✔ รับ ${sel.name}` : 'แตะเลือกอุปกรณ์ก่อน', () => {
      if (!sel) return;
      actServer('openPick', { uid: ch.uid, id: sel.id }).then(r => {
        if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'bag' ? 'กระเป๋าเต็ม' : 'เปิดไม่สำเร็จ ลองใหม่', '#ff8a8a'); return; }
        sfx.levelUp(); bus.emit('loot:popup', { id: r.id, rar: r.rar }); bus.emit(EV.STATE_CHANGED); this.pickSel = '';
        if (S().inventory.some(i => i.uid === ch.uid)) this.rebuild(); else this.open('bag');
      });
    }, { size: 9, color: 0x1f4a2a, disabled: !sel }));
  }
  wheelRot = 0; wheelBusy = false; wheelLast: string[] = [];
  /** one lucky-wheel window for both wheels (gold 🎡 and diamond 💎) */
  wheelPanel(c: Phaser.GameObjects.Container, o: {
    title: string; segs: readonly { key: string; label: string; item: string; color: number; keep?: boolean }[];
    line1: string; line2: string; btn1: string; btn10: string; can: (n: number) => string | null;
    spin: (n: number) => Promise<unknown>; text: (p: { seg: number; rar?: number }) => string; odds?: (i: number) => number;
    gearRar?: (key: string) => number; extra?: (c: Phaser.GameObjects.Container, x: number, y: number, w: number) => void; note?: string;
  }) {
    const ui = this.ui, k = this.k;
    const W = Math.min(620, ui.VW - 16), H = 330;
    const { x, y } = this.window(c, W, H, o.title);
    { // switch between the two wheels (both reachable from the top bar's 🎡 button)
      const gold = this.cur === 'wheel', other = gold ? 'dwheel' : 'wheel'; this.lastWheel = this.cur as 'wheel' | 'dwheel';
      if (gold ? DWHEEL_OPEN : WHEEL_OPEN) c.add(k.button(x + W - 140, y + 6, 104, 20, gold ? '💎 กงล้อเพชร ▸' : '🎡 กงล้อทอง ▸', () => this.open(other), { size: 8.5, color: gold ? 0x3a2a6a : 0x6a4a10 }));
    }
    // 🎡 painted rim, pointer and centre cap (art-source/pixellab/wheel — director 22 Nov: no more drawn wheels); the rim's
    //  hole is 40 of its 128 px, the outside 57 — the coloured slices sit just under the hole
    const art = ui.textures.exists('ui_wheel_rim'), R = art ? 92 : 112, RK = (R + 3) / 40, RO = art ? Math.round(57 * RK) : R;
    const cx = art ? x + 14 + RO : x + 20 + R, cy = art ? y + 32 + RO : y + 40 + R + 6, N = o.segs.length, step = Math.PI * 2 / N;
    // the wheel: a container turned by the spin (segment i is centred at angle i*step from the top, clockwise)
    const wh = ui.add.container(cx, cy); c.add(wh); wh.rotation = this.wheelRot;
    const wg = ui.add.graphics(); wh.add(wg);
    o.segs.forEach((sg, i) => {
      const a0 = -Math.PI / 2 + i * step - step / 2, a1 = a0 + step;
      wg.fillStyle(sg.color, 1).slice(0, 0, R, a0, a1, false).fillPath();
      wg.lineStyle(2, 0x1a120c, 1).beginPath().moveTo(0, 0).lineTo(Math.cos(a0) * R, Math.sin(a0) * R).strokePath();
      const am = a0 + step / 2, ir = R * 0.66, gr = o.gearRar?.(sg.key) ?? -1;
      const icon = sg.item ? `icon_${itemDef(sg.item).icon}` : '';
      if (icon && ui.textures.exists(icon)) { const im = this.ico(Math.cos(am) * ir, Math.sin(am) * ir, icon, 26); im.setRotation(am + Math.PI / 2); wh.add(im); }
      else { const em = sg.label.match(/^\p{Extended_Pictographic}/u)?.[0] ?? '🪵'; const t = k.text(Math.cos(am) * ir, Math.sin(am) * ir, em, 15, '#ffffff').setOrigin(0.5).setRotation(am + Math.PI / 2); wh.add(t); }
      const tag = gr >= 0 ? (gr >= 4 ? 'L' : gr >= 3 ? 'SR' : 'R') : sg.keep ? '🔒' : '';
      if (tag) { const t = k.text(Math.cos(am) * R * 0.38, Math.sin(am) * R * 0.38, tag, 9, '#ffffff', { fontStyle: 'bold', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5).setRotation(am + Math.PI / 2); wh.add(t); }
    });
    if (art) {
      const hub = ui.add.image(0, 0, 'ui_wheel_hub'); hub.setScale(34 / hub.width); wh.add(hub);
      c.add(ui.add.image(cx, cy, 'ui_wheel_rim').setScale(RK));
      const pt = ui.add.image(cx, cy - R + 12, 'ui_wheel_pointer').setOrigin(0.5, 1); pt.setScale(42 / pt.height); c.add(pt);
    } else {
    wg.lineStyle(4, 0xd9b45a, 1).strokeCircle(0, 0, R).fillStyle(0x2a1d12, 1).fillCircle(0, 0, 16).lineStyle(2, 0xd9b45a, 1).strokeCircle(0, 0, 16);
    for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + i * step - step / 2; wg.fillStyle(0xffe7a0, 1).fillCircle(Math.cos(a) * (R - 5), Math.sin(a) * (R - 5), 2.5); }
    { const pg = ui.add.graphics(); c.add(pg);   // (the pointer on top of the wheel — director: it was covered)
      pg.fillStyle(0x000000, 0.35).fillTriangle(cx - 12, cy - R - 13, cx + 12, cy - R - 13, cx + 1, cy - R + 13);
      pg.fillStyle(0xffd84a, 1).fillTriangle(cx - 12, cy - R - 16, cx + 12, cy - R - 16, cx, cy - R + 12).lineStyle(2.5, 0x5a3a10, 1).strokeTriangle(cx - 12, cy - R - 16, cx + 12, cy - R - 16, cx, cy - R + 12);
      pg.fillStyle(0xfff4c8, 1).fillCircle(cx, cy - R - 10, 3); }
    }
    const rx = cx + (art ? RO + 8 : R + 24), rw = x + W - 14 - rx;
    c.add(k.text(rx, y + 36, o.line1, 10, '#ffe7a0'));
    c.add(k.text(rx, y + 52, o.line2, 8, '#c8b898'));
    const spin = (n: number) => {
      if (this.wheelBusy) return;
      const why = o.can(n); if (why) { sfx.error(); bus.emit(EV.TOAST, why, '#ff8a8a'); return; }
      this.wheelBusy = true; sfx.click();
      o.spin(n).then(r0 => {
        const r = r0 as { prizes: { seg: number; rar?: number; id?: string; set?: string }[] } | { refused: string };
        if (refused(r)) { this.wheelBusy = false; sfx.error(); bus.emit(EV.TOAST, r.refused === 'bag' ? `กระเป๋าต้องว่างอย่างน้อย ${n} ช่อง` : r.refused === 'gold' ? 'ทองไม่พอ' : r.refused === 'diamonds' ? 'เพชรไม่พอ' : r.refused === 'closed' ? 'กงล้อยังไม่เปิด' : 'หมุนไม่สำเร็จ ลองใหม่', '#ff8a8a'); if (this.cur) this.rebuild(); return; }
        // land on the rarest prize of the spin (the smallest weight = the rarest)
        const wOf = (p: { seg: number }) => (o.segs[p.seg] as { w?: number }).w ?? 999;
        const best = r.prizes.reduce((b, p) => wOf(p) < wOf(b) ? p : b, r.prizes[r.prizes.length - 1]);
        const target = -best.seg * step, turns = Math.PI * 2 * (5 + Math.floor(Math.random() * 2));
        const from = this.wheelRot % (Math.PI * 2), to = target - turns + (Math.random() - 0.5) * step * 0.6;
        wh.rotation = from;
        ui.tweens.add({ targets: wh, rotation: to, duration: 3200, ease: 'Cubic.easeOut', onComplete: () => {
          this.wheelRot = to; this.wheelBusy = false; this.wheelLast = r.prizes.map(p => o.text(p)); sfx.levelUp();
          for (const p of r.prizes) if (p.id && (p.rar ?? 0) >= 2) bus.emit('loot:popup', { id: p.id, rar: p.rar, set: p.set });
          bus.emit(EV.TOAST, `🎡 ได้: ${this.wheelLast.slice(0, 3).join(' • ')}${this.wheelLast.length > 3 ? ` และอีก ${this.wheelLast.length - 3}` : ''}`, '#ffd84a');
          bus.emit(EV.STATE_CHANGED); if (this.cur) this.rebuild();
        } });
      });
    };
    c.add(k.button(rx, y + 70, rw, 26, o.btn1, () => spin(1), { size: 9.5, color: 0x6a4a10, disabled: this.wheelBusy }));
    c.add(k.button(rx, y + 100, rw, 26, o.btn10, () => spin(10), { size: 9, color: 0x8a5a10, disabled: this.wheelBusy }));
    c.add(k.text(rx, y + 134, 'รางวัลในกงล้อ', 9, '#ffd84a'));
    c.add(k.text(rx, y + 150, o.segs.map((q, i) => `${q.keep ? '🔒' : ''}${q.label}${o.odds ? ` ${o.odds(i).toFixed(1)}%` : ''}`).join(' • '), 7.2, '#c8b898', { wordWrap: { width: rw } }));
    if (o.note) c.add(k.text(rx, y + 192, o.note, 7, '#9ad8ff', { wordWrap: { width: rw } }));
    const ly = o.note ? y + 214 : y + 196;
    c.add(k.text(rx, ly, this.wheelLast.length ? 'รอบล่าสุดได้:' : 'กระเป๋าต้องว่างเท่าจำนวนครั้งที่หมุน', 9, this.wheelLast.length ? '#9fffb0' : '#8a7a60'));
    if (this.wheelLast.length) c.add(k.text(rx, ly + 16, this.wheelLast.join(' • '), 7.5, '#f3e6c4', { wordWrap: { width: rw } }));
    o.extra?.(c, rx, y + H - 40, rw);
  }
  buildWheel(c: Phaser.GameObjects.Container) {
    const s = S();
    this.wheelPanel(c, { title: '🎡 กงล้อนำโชค', segs: WHEEL_SEGS,
      line1: `หมุนด้วยทอง • ครั้งละ 💰 ${WHEEL_PRICE.toLocaleString()}`, line2: `มี 💰 ${s.gold.toLocaleString()}  •  รางวัลใหญ่สุด: อุปกรณ์ Legend`,
      btn1: `หมุน 1 ครั้ง  •  💰 ${WHEEL_PRICE.toLocaleString()}`, btn10: `หมุน 10 ครั้ง  •  💰 ${(WHEEL_PRICE * 10).toLocaleString()}`,
      can: n => S().gold < WHEEL_PRICE * n ? 'ทองไม่พอ' : null, spin: n => actServer('wheelSpin', { n }),
      text: p => this.wheelName(p as WheelPrize), gearRar: key => key === 'legend' ? 4 : key === 'sr' ? 3 : key === 'rare' ? 2 : -1 });
  }
  buildDWheel(c: Phaser.GameObjects.Container) {
    const s = S() as ReturnType<typeof S> & { diamonds?: number; stars?: number };
    this.wheelPanel(c, { title: '💎 กงล้อเพชร', segs: DWHEEL_SEGS,
      line1: `หมุนด้วยเพชร • ครั้งละ 💎 ${DWHEEL_PRICE} • 10 ครั้ง 💎 ${DWHEEL_PRICE10}`, line2: `มี 💎 ${(s.diamonds ?? 0).toLocaleString()}  •  ⭐ ${s.stars ?? 0}/${STAR_TRADE}`,
      btn1: `หมุน 1 ครั้ง  •  💎 ${DWHEEL_PRICE}`, btn10: `หมุน 10 ครั้ง  •  💎 ${DWHEEL_PRICE10} (ลด 10%)`,
      can: n => ((S() as typeof s).diamonds ?? 0) < (n === 10 ? DWHEEL_PRICE10 : DWHEEL_PRICE) ? 'เพชรไม่พอ — เติมเพชรที่ร้าน 💎' : null, spin: n => actServer('dwheelSpin', { n }),
      text: p => (p as unknown as { text: string }).text, odds: DIAMOND_ODDS_SHOWN ? dChance : undefined,
      note: '🔒 = ได้ไปต่อ OBT • ของอื่นจะหายตอนเปิด OBT • หมุนทุกครั้งได้ ⭐ 1 เหรียญ (ไปต่อ OBT)',
      extra: (cc, ex, ey, ew) => {
        const k = this.k, st = s.stars ?? 0, ok = st >= STAR_TRADE, half = (ew - 6) / 2;
        const trade = (what: 'dragon' | 'cloud') => actServer('starTrade', { what }).then(r => { if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'owned' ? 'มีอยู่แล้ว' : r.refused === 'stars' ? `ต้องมี ⭐ ${STAR_TRADE}` : 'แลกไม่สำเร็จ', '#ff8a8a'); return; } sfx.levelUp(); bus.emit(EV.TOAST, what === 'dragon' ? '🐉 ได้มังกรเพลิงนิรันดร์!' : '⛈ ได้เมฆพายุ!', '#ffd84a'); bus.emit(EV.STATE_CHANGED); this.rebuild(); });
        cc.add(k.button(ex, ey, half, 24, `⭐${STAR_TRADE} → 🐉 มังกร`, () => trade('dragon'), { size: 8, color: 0x6a1a1a, disabled: !ok }));
        cc.add(k.button(ex + half + 6, ey, half, 24, `⭐${STAR_TRADE} → ⛈ เมฆ`, () => trade('cloud'), { size: 8, color: 0x3a2a6a, disabled: !ok }));
      } });
  }
  // ---------------- 🎰 the wing slot machine (systems/wings.ts — director: the only way to get wings, no chances shown) ----------------
  slot = { spinning: false, sym: 'legend' as string, hit: false, lines: [] as string[], tab: 'wing' as 'wing' | 'mount' };
  buildWSlot(c: Phaser.GameObjects.Container) {
    const s = S() as ReturnType<typeof S> & { diamonds?: number }, ui = this.ui, k = this.k;
    const W = Math.min(580, ui.VW - 16), H = 320;
    const { x, y } = this.window(c, W, H, WSLOT_OPEN ? '🎰 ตู้สุ่ม' : '🎰 ตู้สุ่ม (แอดมินทดสอบ — ผู้เล่นยังไม่เห็น)');
    // director 15 Nov: one machine, two sides — 🪽 wings / 🐎 mounts (the tab changes what is inside)
    const mt = this.slot.tab === 'mount';
    if (skinEventShown() || ((s as { skins?: string[] }).skins ?? []).length) c.add(k.button(x + 14 + 2 * 96, y + 30, 92, 20, '💎 สกิน', () => { if (this.slot.spinning) return; sfx.click(); this.close(); openSkinGacha(); }, { size: 8.5, color: 0x7a2a8a }));   // (💎 the skin gacha — its own window)
    ([['wing', '🪽 ปีก'], ['mount', '🐎 พาหนะ']] as const).forEach(([t, nm], j) => c.add(k.button(x + 14 + j * 96, y + 30, 92, 20, nm, () => { if (this.slot.spinning) return; sfx.click(); this.slot.tab = t; this.slot.lines = []; this.slot.sym = t === 'mount' ? 'm:wolf' : 'legend'; this.rebuild(); }, { size: 9, color: this.slot.tab === t ? 0x6a2a6a : 0x2a1d12 })));
    const mtex = (id: string) => `m_${MOUNTS[id as MountId].key}_idle`;
    if (mt !== this.slot.sym.startsWith('m:') && this.slot.sym !== 'shard' && this.slot.sym !== 'elixir') this.slot.sym = mt ? 'm:wolf' : 'legend';
    const wingsIn = WINGS.filter(w => !w.season && (w.tier !== 'X' || WSLOT_LTD)).map(w => w.id);   // (🎟 the season wing is never in the machine)
    if (wingsIn.some(id => !ui.textures.exists('wing_' + id))) { c.add(k.text(x + W / 2, y + H / 2, 'กำลังโหลด...', 10, '#ffe7a0').setOrigin(0.5)); ensureAllWings(ui, WINGS.map(w => w.id), () => { if (this.cur === 'wslot') this.rebuild(); }); return; }
    // one window, one picture (director): what stops in front of the machine is what you get — wings, the god elixir or mana crystals
    const syms = [...(mt ? SLOT_MOUNTS.map(m => 'm:' + m.id) : wingsIn), ...SLOT_FILL.map(f => 'i:' + f.id), 'i:' + SLOT_ELIXIR, 'i:pick_sr'];   // (16 Nov: many kinds of small prizes)
    const isIt = (sym: string) => sym === 'shard' || sym === 'elixir' || sym.startsWith('i:'), itOf = (sym: string) => sym === 'shard' ? SLOT_SHARD : sym === 'elixir' ? SLOT_ELIXIR : sym.slice(2);
    const mh = H - 60, sc = mh / 118, mx = x + 14, my = y + 52;
    if (ui.textures.exists('ui_slot_machine')) c.add(ui.add.image(mx, my - 6 * sc, 'ui_slot_machine').setOrigin(0).setScale(sc));
    const cx0 = mx + 64.5 * sc, cy0 = my + 41.5 * sc, ww = 45 * sc * 1.04, wh = 31 * sc * 1.04, wx = cx0 - ww / 2, wy = cy0 - wh / 2;   // (the front-facing cabinet — director: 2D like the game)
    const scr = ui.add.graphics(); scr.fillStyle(0x1a0e24, 1).fillRoundedRect(wx - 4, wy - 4, ww + 8, wh + 8, 5).lineStyle(3, 0xd9a83a, 1).strokeRoundedRect(wx - 4, wy - 4, ww + 8, wh + 8, 5)
      .fillStyle(0x2a1838, 1).fillRect(wx, wy, ww, wh).fillStyle(0xffffff, 0.06).fillRect(wx, wy, ww, wh * 0.35); c.add(scr);
    const show = (im: Phaser.GameObjects.Image, sym: string) => {
      const tex = isIt(sym) ? 'icon_' + itemDef(itOf(sym)).icon : sym.startsWith('m:') ? mtex(sym.slice(2)) : 'wing_' + sym;
      if (ui.textures.exists(tex)) { im.setTexture(tex, isIt(sym) ? undefined : 0); if (sym.startsWith('m:')) im.setCrop(); }
      const big = isIt(sym) ? 0.62 : sym.startsWith('m:') ? 1.5 : 0.94;   // (a mount sits small in its big canvas) im.setScale(Math.min(ww * big / im.width, wh * big / im.height));
    };
    const pic = ui.add.image(cx0, cy0, 'icon_gold'); show(pic, this.slot.sym); c.add(pic);
    const label = (sym: string) => sym.startsWith('m:') ? `🐎 ${MOUNTS[sym.slice(2) as MountId].name} [${TIER_NAME[SLOT_MOUNTS.find(m => m.id === sym.slice(2))!.tier]}]` : isIt(sym) ? `🎁 ${itemDef(itOf(sym)).name}` : `🪽 ${WING_BY_ID[sym].name} [${TIER_NAME[WING_BY_ID[sym].tier]}]`;
    const symCol = (sym: string) => sym.startsWith('m:') ? TIER_COL[SLOT_MOUNTS.find(m => m.id === sym.slice(2))!.tier] : WING_BY_ID[sym] ? TIER_COL[WING_BY_ID[sym].tier] : isIt(sym) && GOOD_IDS.has(itOf(sym)) ? 0xffa53a : 0xffd84a;
    if (!this.slot.spinning && this.slot.lines.length) { scr.lineStyle(3, symCol(this.slot.sym), 1).strokeRoundedRect(wx - 7, wy - 7, ww + 14, wh + 14, 7); c.add(k.text(cx0, wy + wh + 10, label(this.slot.sym), 8, '#' + symCol(this.slot.sym).toString(16).padStart(6, '0')).setOrigin(0.5, 0)); }
    // the right side: price, what is inside, buttons, what came out
    const rx = mx + 128 * sc * 0.82, rwid = x + W - 14 - rx;
    c.add(k.text(rx, y + 58, `หมุนครั้งละ 💎 ${WSLOT_PRICE.toLocaleString()}  •  10 ครั้ง 💎 ${WSLOT_PRICE10.toLocaleString()}`, 9, '#ffe7a0'));
    c.add(k.text(rx, y + 74, `มี 💎 ${((s as { diamonds?: number }).diamonds ?? 0).toLocaleString()}  •  ${mt ? `พาหนะของฉัน ${SLOT_MOUNTS.filter(m => hasMount(s, m.id)).length}/${SLOT_MOUNTS.length}` : `ปีกของฉัน ${wingsOf(s).length}/${WINGS.length}`}`, 9, '#c8e8ff'));
    c.add(k.text(rx, y + 90, mt ? `ในตู้: 🐎 หมาป่า / หมี (Legend +40%) • กวาง / เสือดำ (SL +45%) • มังกรทอง (Limited +50%) • 🎁 หีบเลือกอุปกรณ์ • ยาเทพ • แก่นโบราณ • ยาบัพ • ยา • ผลึกมานา ฯลฯ • หมุน 10 ครั้ง ได้ของดีอย่างน้อย 1 ชิ้น` : `ในตู้: 🪽 ปีก Legend / SL${WSLOT_LTD ? ' / Limited' : ''} • 🎁 หีบเลือกอุปกรณ์ • ยาเทพ • แก่นโบราณ • ยาบัพ • ยา • ผลึกมานา ฯลฯ • หมุน 10 ครั้ง ได้ของดีอย่างน้อย 1 ชิ้น\n🪽 ใส่แล้วตัวลอย วิ่งเร็วขึ้น: Legend +3% • SL +5% • Limited +10%`, 7.5, '#c8b898', { wordWrap: { width: rwid } }));
    const spin = (n: number) => {
      if (this.slot.spinning) return;
      const cost = n === 10 ? WSLOT_PRICE10 : WSLOT_PRICE;
      if (((s as { diamonds?: number }).diamonds ?? 0) < cost) { sfx.error(); bus.emit(EV.TOAST, `เพชรไม่พอ (ต้องใช้ 💎${cost.toLocaleString()})`, '#ff8a6a'); return; }
      this.slot.spinning = true; sfx.click();   // (no rebuild while it spins: the picture below keeps turning)
      const t0 = ui.time.now; let res: { prizes: WPrize[] } | null = null, err = '', step = 70;
      actServer(mt ? 'mountSlot' : 'wingSlot', { n }).then(r => { if (refused(r)) err = r.refused; else res = (mt ? { prizes: (r as unknown as { prizes: MPrize[] }).prizes.map(q => ({ ...q, mount: undefined, wing: q.mount ? 'm:' + q.mount : undefined, text: '' })) } : r) as unknown as { prizes: WPrize[] }; });
      const tick = () => {
        const el = ui.time.now - t0, done = res || err, img = pic;
        if (!done || el < 1500) { if (img.active) { show(img, syms[Math.floor(Math.random() * syms.length)]); sfx.click(); } if (done) step = Math.min(260, step * 1.18); ui.time.delayedCall(step, tick); return; }
        this.slot.spinning = false;
        if (err) { sfx.error(); bus.emit(EV.TOAST, err === 'gold' || err === 'diamonds' ? 'เพชรไม่พอ' : err === 'bag' ? 'กระเป๋าเต็ม — เว้นช่องว่าง 2 ช่อง (หมุน 10 ครั้ง: 8 ช่อง)' : err === 'closed' ? 'ตู้ยังไม่เปิด' : 'หมุนไม่สำเร็จ ลองใหม่', '#ff8a6a'); this.rebuild(); return; }
        const tierOf = (w: string) => w.startsWith('m:') ? SLOT_MOUNTS.find(m => m.id === w.slice(2))!.tier : WING_BY_ID[w].tier, nameOf = (w: string) => w.startsWith('m:') ? MOUNTS[w.slice(2) as MountId].name : WING_BY_ID[w].name, ico = (w: string) => w.startsWith('m:') ? '🐎' : '🪽';
        const ps = res!.prizes, rank = (p: WPrize) => p.wing ? (p.stars ? 3 : 10) + 'L SL X'.split(' ').indexOf(tierOf(p.wing)) : p.item && GOOD_IDS.has(p.item.id) ? 2 : p.item?.id === 'pick_rare' ? 1.5 : 1;
        const best = [...ps].sort((a, b) => rank(b) - rank(a))[0];
        this.slot.sym = best.wing ?? 'i:' + (best.item?.id ?? SLOT_SHARD);
        if (best.wing) sfx.levelUp(); else if (best.item && GOOD_IDS.has(best.item.id)) sfx.chest(); else sfx.coin();
        this.slot.lines = ps.map(p => p.wing ? (p.stars ? `${ico(p.wing)} ${nameOf(p.wing)} (มีแล้ว → ⭐ ${p.stars})` : `${ico(p.wing)} ${nameOf(p.wing)} [${TIER_NAME[tierOf(p.wing)]}]!`) : p.item ? `${GOOD_IDS.has(p.item.id) ? '✨' : '🎁'} ${itemDef(p.item.id).name}${p.item.qty > 1 ? ' x' + p.item.qty : ''}` : '');
        for (const p of ps) if (p.wing && !p.stars) bus.emit(EV.TOAST, `${ico(p.wing)} ได้ ${nameOf(p.wing)}! ${p.wing.startsWith('m:') ? 'ขี่ได้ที่ กระเป๋า → 🐎 พาหนะ' : 'ใส่ได้ที่ กระเป๋า → ⛈ ผู้ติดตาม'}`, '#ffd84a');
        saveGame(S()); bus.emit(EV.STATE_CHANGED); this.rebuild();
      };
      ui.time.delayedCall(step, tick);
    };
    const busy = this.slot.spinning;
    c.add(k.button(rx, y + 124, rwid, 26, `🎰 หมุน 1 ครั้ง  •  💎 ${WSLOT_PRICE.toLocaleString()}`, () => spin(1), { size: 9, color: 0x6a2a6a, disabled: busy }));
    c.add(k.button(rx, y + 154, rwid, 26, `🎰 หมุน 10 ครั้ง  •  💎 ${WSLOT_PRICE10.toLocaleString()}`, () => spin(10), { size: 9, color: 0x8a3a1a, disabled: busy }));
    this.slot.lines.slice(0, 10).forEach((l, i) => c.add(k.text(rx + (i >= 5 ? rwid / 2 : 0), y + 188 + (i % 5) * 13, l, 7.5, l.startsWith('🪽') || l.startsWith('🐎') ? '#ffd84a' : l.startsWith('🧪') ? '#ffb86a' : '#d9c8a0', { wordWrap: { width: rwid / (this.slot.lines.length > 5 ? 2 : 1) - 4 } })));
    c.add(k.button(rx, y + H - 36, rwid, 22, mt ? '🐎 พาหนะของฉัน (ขี่ / ลง)' : '🪽 ปีกของฉัน (ใส่ / ถอด)', () => { this.bagTab = mt ? 'mounts' : 'pets'; this.open('bag'); }, { size: 8.5, color: 0x2a4a5a }));
  }
  wheelName(p: WheelPrize) { return p.res ? `${p.res === 'wood' ? '🪵 ไม้' : p.res === 'stone' ? '🪨 หิน' : '🍖 อาหาร'} ${p.qty}` : `${itemDef(p.id!).name}${p.qty > 1 ? ' x' + p.qty : ''}${p.rar !== undefined && p.rar >= 2 ? ` [${RARITY_NAMES[p.rar]}]` : ''}`; }
  // ---------------- 👑 VIP loot settings (systems/lootOpt.ts) ----------------
  buildLootOpt(c: Phaser.GameObjects.Container) {
    // (director 29 Nov: "detailed, easy to understand, with explanations" — one row per rarity, three clear choices; players
    //  woke to a bag full of SR they had never set to dismantle, and gear already in the bag is never dismantled afterwards)
    const s = S(), ui = this.ui, k = this.k, vip = vipActive(s);
    const W = Math.min(580, ui.VW - 16), H = 338;
    const { x, y, g } = this.window(c, W, H, '📦 ตั้งค่าเก็บของ');   // (player request 15 Dec: keep / leave for everyone — ♻ dismantle / 💰 sell stay VIP)
    const top = y + 30, names = RARITY_NAMES, col = (r: number) => '#' + RARITY_COLORS[r].toString(16).padStart(6, '0');
    c.add(k.text(x + 14, top, 'เลือกว่าอุปกรณ์ (อาวุธ / ชุด / เครื่องประดับ) ที่ดรอปแต่ละระดับ จะให้ทำอะไร', 8.5, '#f3e6c4', { wordWrap: { width: W - 28 } }));
    c.add(k.text(x + 14, top + 13, 'ใช้ทุกที่: เล่นเอง • ออโต้ • ฟาร์มออฟไลน์ • หีบดันเจี้ยน / หอคอย  —  วัตถุดิบ ยา และของอื่นเก็บเสมอ', 7.5, '#c8b898', { wordWrap: { width: W - 28 } }));
    // the table: rarity | 📦 keep | ♻ dismantle | 🚫 leave | what one dismantle gives
    const nameW = 74, yieldW = 84, gap = 4, bw = (W - 28 - nameW - yieldW - gap * 4) / 4, bx0 = x + 14 + nameW;
    const CH: [LootSt, string, number, string][] = [['keep', '📦 เก็บเข้ากระเป๋า', 0x2a5a3a, '📦 เก็บ'], ['dis', '♻ ย่อยเป็นเศษมานา', 0x5a3a7a, '♻ ย่อย'], ['sell', '💰 ขายเป็นทอง', 0x6a5a1a, '💰 ขาย'], ['skip', '🚫 ไม่เก็บ (ทิ้งไว้)', 0x5a2a2a, '🚫 ไม่เก็บ']];   // (💰 sell: director 13 Dec)
    const hy = top + 30;
    CH.forEach(([, t], i) => c.add(k.text(bx0 + i * (bw + gap) + bw / 2, hy, t, 7.5, '#ffd84a').setOrigin(0.5, 0)));
    c.add(k.text(x + W - 14 - yieldW / 2, hy, 'ย่อย 1 ชิ้นได้', 8, '#ffd84a').setOrigin(0.5, 0));
    const shardN = itemDef('mana_shard').name, coreN = itemDef('ancient_core').name;
    const RH = 23;
    for (let r = 0; r <= 5; r++) {
      const ry = hy + 14 + r * RH, st0 = lootState(s, r), st = !vip && (st0 === 'dis' || st0 === 'sell') ? 'keep' : st0;   // (VIP over: a dismantle / sell choice works as keep)
      g.fillStyle(r % 2 ? 0x241a10 : 0x2c2014, 0.9).fillRoundedRect(x + 10, ry - 1, W - 20, RH - 2, 3);
      c.add(k.text(x + 16, ry + 5, names[r], 9, r ? col(r) : '#f3e6c4'));
      if (r === 5) { c.add(k.text(bx0 + 4, ry + 5, '📦 เก็บเสมอ — SL ไม่มีวันถูกย่อย ขาย หรือทิ้ง', 8, '#9ad8ff')); continue; }
      CH.forEach(([v, , tint, short], i) => {
        const bx = bx0 + i * (bw + gap), on = st === v, lock = !vip && (v === 'dis' || v === 'sell'), off = (r === 4 && v === 'skip') || lock;
        g.fillStyle(on ? tint : 0x1a120b, off ? 0.35 : 0.95).fillRoundedRect(bx, ry + 1, bw, RH - 6, 4).lineStyle(on ? 2 : 1, on ? GOLD : GOLD_D, off ? 0.4 : 1).strokeRoundedRect(bx, ry + 1, bw, RH - 6, 4);
        c.add(k.text(bx + bw / 2, ry + 4, lock ? `🔒 ${short} (VIP)` : off ? '— (Legend เก็บเสมอ)' : `${on ? '● ' : ''}${short}`, 8.5, off ? '#7a6a58' : on ? '#ffffff' : '#bfae8a').setOrigin(0.5, 0));
        if (lock) { const z = ui.add.zone(bx, ry + 1, bw, RH - 6).setOrigin(0).setInteractive(); z.on('pointerup', () => { sfx.click(); this.open('premium'); }); c.add(z); return; }
        if (off || on) return;
        const z = ui.add.zone(bx, ry + 1, bw, RH - 6).setOrigin(0).setInteractive();
        z.on('pointerup', () => {
          if (r === 4 && v === 'dis' && !confirm(tr('ย่อย Legend อัตโนมัติ? ของ Legend ที่เก็บได้จะกลายเป็นเศษมานาทันที เอาคืนไม่ได้ • SL ไม่ย่อยเสมอ'))) return;
          if (r === 4 && v === 'sell' && !confirm(tr('ขาย Legend อัตโนมัติ? ของ Legend ที่เก็บได้จะถูกขายร้านเป็นทองทันที เอาคืนไม่ได้ • SL ไม่ขายเสมอ'))) return;
          if (!setLootState(s, r, v)) { sfx.error(); return; }
          sfx.click(); saveGame(s); act('lootSet', { lo: (s as { lootOpt?: unknown }).lootOpt }); this.rebuild();
        });
        c.add(z);
      });
      const yd = dismantleYield(r);
      c.add(k.text(x + W - 14 - yieldW / 2, ry + (yd.cores ? 1 : 5), `${shardN} ×${yd.shards}${yd.cores ? `\n+ ${coreN} ×${yd.cores}` : ''}`, 6.5, '#c89aff', { align: 'center', lineSpacing: -1 }).setOrigin(0.5, 0));
    }
    if (!vip) {   // (not VIP: keep / leave only — what VIP adds)
      const sy = hy + 14 + 6 * RH + 10;
      c.add(k.text(x + W / 2, sy, '👑 VIP เพิ่ม: ♻ ย่อยเป็นเศษมานา / 💰 ขายเป็นทอง อัตโนมัติ ตอนเก็บของ • ย่อย / ขายของในกระเป๋าทีเดียว', 8.5, '#ffe7a0', { align: 'center', wordWrap: { width: W - 40 } }).setOrigin(0.5, 0));
      c.add(k.button(x + W / 2 - 70, sy + 34, 140, 24, '👑 ดู VIP', () => this.open('premium'), { size: 9.5, color: 0x4a2a6a }));
      return;
    }
    // set pieces of a "dismantle" rarity: dismantle them too, or keep them to finish a set
    const sy = hy + 14 + 6 * RH + 4, o = lootOpt(s), sw = (W - 28 - 150 - gap) / 2;
    c.add(k.text(x + 14, sy + 4, 'ของเซ็ต (ระดับที่ตั้ง ♻ ย่อย / 💰 ขาย):', 8.5, '#f3e6c4'));
    ([[true, '♻💰 ย่อย / ขายด้วย'], [false, '📦 เก็บไว้ใส่ครบเซ็ต']] as [boolean, string][]).forEach(([v, t], i) => {
      const bx = x + 14 + 150 + i * (sw + gap), on = o.disSet === v;
      g.fillStyle(on ? (v ? 0x5a3a7a : 0x2a5a3a) : 0x1a120b, 0.95).fillRoundedRect(bx, sy, sw, 18, 4).lineStyle(on ? 2 : 1, on ? GOLD : GOLD_D, 1).strokeRoundedRect(bx, sy, sw, 18, 4);
      c.add(k.text(bx + sw / 2, sy + 3, `${on ? '● ' : ''}${t}`, 8.5, on ? '#ffffff' : '#bfae8a').setOrigin(0.5, 0));
      if (on) return;
      const z = ui.add.zone(bx, sy, sw, 18).setOrigin(0).setInteractive(); z.on('pointerup', () => { toggleDisSet(s); sfx.click(); saveGame(s); act('lootSet', { lo: (s as { lootOpt?: unknown }).lootOpt }); this.rebuild(); }); c.add(z);
    });
    // the bag now: how full, what fills it, and one button to dismantle what the settings say (gear picked up earlier stays otherwise)
    const by = sy + 26, used = s.inventory.length, cap = invSize(s), full = used >= cap * 0.85;
    g.fillStyle(full ? 0x3a1a14 : 0x14202a, 0.95).fillRoundedRect(x + 10, by, W - 20, 50, 4).lineStyle(1, full ? 0xff8a6a : 0x5a8aaa, 1).strokeRoundedRect(x + 10, by, W - 20, 50, 4);
    const kept = [0, 1, 2, 3, 4].map(r => s.inventory.filter(it => isGear(itemDef(it.id)) && (it.rar ?? itemDef(it.id).rarity) === r && lootState(s, r) === 'keep').length);
    const most = kept.indexOf(Math.max(...kept));
    c.add(k.text(x + 18, by + 5, `🎒 กระเป๋า ${used}/${cap} ช่อง`, 9, full ? '#ff9a7a' : '#9ad8ff'));
    c.add(k.text(x + 18, by + 19, kept[most] >= 5 ? `💡 ในกระเป๋ามีอุปกรณ์ ${names[most]} ${kept[most]} ชิ้นที่ตั้งเป็น 📦 เก็บ — ถ้าไม่ใช้ ลองเปลี่ยนเป็น ♻ ย่อย` : 'ของที่อยู่ในกระเป๋าแล้วจะไม่ถูกย่อยย้อนหลังเอง — กดปุ่มขวาเพื่อย่อยตามที่ตั้งไว้', 7.5, kept[most] >= 5 ? '#ffd84a' : '#c8b898', { wordWrap: { width: W - 340 } }));
    const list = disBagList(s), bwid = 128, sl = sellBagList(s);
    c.add(k.button(x + W - 18 - bwid * 2 - 6, by + 8, bwid, 34, sl.length ? `💰 ขายในกระเป๋า ${sl.length} ชิ้น` : '💰 ไม่มีของให้ขาย', () => {   // (💰 director 13 Dec)
      const gold = sl.reduce((a, it) => a + sellPrice(it) * it.qty, 0);
      if (!confirm(tr(`ขายอุปกรณ์ในกระเป๋า ${sl.length} ชิ้น ตามที่ตั้งไว้? (ไม่รวมของที่ใส่อยู่ / ตีบวกแล้ว / SL) ได้ทอง ${gold.toLocaleString()} • ขายแล้วเอาคืนไม่ได้`))) return;
      const r = act('sellBag', { lo: (s as { lootOpt?: unknown }).lootOpt }) as { n?: number; gold?: number } | null;
      if (r && r.n) { sfx.upgradeOk(); bus.emit(EV.TOAST, `💰 ขายแล้ว ${r.n} ชิ้น ได้ทอง ${(r.gold ?? 0).toLocaleString()}`, '#ffd84a'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); }
      else { sfx.error(); }
    }, { size: 8.5, color: sl.length ? 0x6a5a1a : 0x3a3a3a, disabled: !sl.length }));
    c.add(k.button(x + W - 18 - bwid, by + 8, bwid, 34, list.length ? `♻ ย่อยในกระเป๋า ${list.length} ชิ้น` : '♻ ไม่มีของให้ย่อย', () => {
      const yd = list.reduce((a, it) => { const d = dismantleYield(itemDef(it.id).rarity); return { n: a.n + d.shards, c: a.c + d.cores }; }, { n: 0, c: 0 });
      if (!confirm(tr(`ย่อยอุปกรณ์ในกระเป๋า ${list.length} ชิ้น ตามที่ตั้งไว้? (ไม่รวมของที่ใส่อยู่ / ตีบวกแล้ว / SL) ได้เศษมานา ${yd.n}${yd.c ? ` แก่นโบราณ ${yd.c}` : ''} • ย่อยแล้วเอาคืนไม่ได้`))) return;
      const r = act('disBag', { lo: (s as { lootOpt?: unknown }).lootOpt }) as { n?: number; shards?: number; cores?: number } | null;
      if (r && r.n) { sfx.upgradeOk(); bus.emit(EV.TOAST, `♻ ย่อยแล้ว ${r.n} ชิ้น ได้เศษมานา x${r.shards}${r.cores ? ` แก่นโบราณ x${r.cores}` : ''}`, '#c89aff'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); }
      else { sfx.error(); }
    }, { size: 9, color: list.length ? 0x5a3a7a : 0x3a3a3a, disabled: !list.length }));
  }
  buildWardrobe(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(600, ui.VW - 16), H = 330;
    const { x, y, g } = this.window(c, W, H, '👕 ห้องแต่งตัว — เตรียมตัวก่อนออกเดินทาง');
    const top = y + 32;
    c.add(k.text(x + 16, top, 'ชุดสำหรับการออกเดินทาง', 10, '#ffe7a0'));
    const opts: ['hunt' | 'gather', string, string][] = [
      ['hunt', '⚔ ชุดล่ามอนสเตอร์', 'สวมชุดนักรบ พลังโจมตีเต็มที่\nเหมาะกับการล่ามอนและหาไอเทม'],
      ['gather', '⛏ ชุดหาทรัพยากร', 'ชุดชาวบ้าน ใช้ใน 🌿 ป่าดงดิบ\nตัดไม้ ขุดแร่ ล่าสัตว์'],
    ];
    const cw = (W - 38) / 2;
    opts.forEach(([id, t, d], i) => {
      const cx = x + 14 + i * (cw + 10), on = s.outfit === id;
      g.fillStyle(on ? 0x3a2a10 : 0x2a1d12, 0.95).fillRoundedRect(cx, top + 16, cw, 74, 4).lineStyle(on ? 2 : 1, on ? GOLD : GOLD_D, 1).strokeRoundedRect(cx, top + 16, cw, 74, 4);
      c.add(k.text(cx + 10, top + 22, t + (on ? '  ✔' : ''), 11, on ? '#ffd84a' : '#f3e6c4'));
      c.add(k.text(cx + 10, top + 42, d, 8, '#d8ccb0', { lineSpacing: 2 }));
      const z = ui.add.zone(cx, top + 16, cw, 74).setOrigin(0).setInteractive();
      z.on('pointerup', () => { s.outfit = id; sfx.cloth(); bus.emit(EV.STATE_CHANGED); this.rebuild(); });
      c.add(z);
    });
    c.add(k.text(x + 16, top + 102, 'เลือกร่างที่จะสวม (แต่ละร่างมีสกิลของตัวเอง)', 10, '#ffe7a0'));
    const tiers = s.cls === 'novice' ? [0] : Array.from({ length: s.tier }, (_, i) => i + 1);
    const bw = Math.min(150, (W - 28 - (tiers.length - 1) * 8) / Math.max(1, tiers.length));
    tiers.forEach((t, i) => {
      const bx = x + 14 + i * (bw + 8), by = top + 120, on = activeTier(s) === t;
      g.fillStyle(on ? 0x3a2a10 : 0x2a1d12, 0.95).fillRoundedRect(bx, by, bw, 128, 4).lineStyle(on ? 2 : 1, on ? GOLD : GOLD_D, 1).strokeRoundedRect(bx, by, bw, 128, 4);
      const pk = `c_${formKeyOf(s.cls, t, s.look)}_idle`;
      if (ui.textures.exists(pk)) { const im = ui.add.image(bx + bw / 2, by + 44, pk, 0); im.setScale(70 / Math.max(im.width, im.height)); c.add(im); }
      c.add(k.text(bx + bw / 2, by + 84, formName(s.cls, t) + (on ? ' ✔' : ''), 9.5, on ? '#ffd84a' : '#f3e6c4').setOrigin(0.5, 0));
      c.add(k.text(bx + bw / 2, by + 100, classSkills(s.cls, t).map(q => SKILL_BY_ID[q].name).join(' • '), 6.5, '#9ad8ff', { align: 'center', wordWrap: { width: bw - 8 } }).setOrigin(0.5, 0));
      const z = ui.add.zone(bx, by, bw, 128).setOrigin(0).setInteractive();
      z.on('pointerup', () => { s.useTier = t; sfx.levelUp(); bus.emit(EV.TOAST, `สวมร่าง ${formName(s.cls, t)}`, '#ffd84a'); this.close(); bus.emit(EV.STATE_CHANGED); });
      c.add(z);
    });
    // the first form's look (free to change any time)
    c.add(k.text(x + 16, y + H - 46, 'รูปลักษณ์ร่างแรก (ชาวบ้าน)', 9, '#ffe7a0'));
    ([['m', '👨 ชาวบ้านชาย'], ['f', '👩 ชาวบ้านหญิง']] as const).forEach(([lk, label], i) => c.add(k.button(x + 16 + i * 128, y + H - 30, 120, 20, label + ((s.look ?? 'm') === lk ? ' ✔' : ''), () => {
      s.look = lk; sfx.cloth(); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
    }, { size: 8.5, color: (s.look ?? 'm') === lk ? 0x6a4a10 : 0x2a1d12 })));
    if (s.cls === 'novice') c.add(k.text(x + 180, top + 170, `ถึง Lv${FORM_LEVEL[1]} แล้วไปคุยกับผู้เฒ่าเพื่อเลือกสายอาชีพ`, 9, '#a89878'));
  }

  // ---------------- TEST: FORM SWITCHER ----------------
  buildForms(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(600, ui.VW - 16), H = 350;
    const { x, y } = this.window(c, W, H, '👑 แอดมิน: เปลี่ยนอาชีพ / ร่าง');
    c.add(k.button(x + W - 14 - 190, y + 32, 190, 44, '🧪 ห้องเทสสกิน', () => { this.close(); openSkinTest(); }, { size: 10, color: 0x2a6a3a }));
    const cols = Math.ceil((ALL_FORMS.length - 1) / 4), bw = (W - 28 - (cols - 1) * 6) / cols;   // (a column per class — the assassin's 5th column ran off the window)
    ALL_FORMS.forEach((f, i) => {
      const col = i === 0 ? 0 : Math.floor((i - 1) / 4), row = i === 0 ? 0 : 1 + ((i - 1) % 4);   // (a column per class, a row per form — 4 forms since form 5; it was laid out for 3 and the grid broke)
      const bx = x + 14 + col * (bw + 6), by = y + 32 + row * 52;
      const cur = s.cls === f.cls && s.tier === f.tier;
      c.add(k.button(bx, by, bw, 44, `${formName(f.cls, f.tier)}\nร่าง ${f.tier + 1} • Lv${FORM_LEVEL[f.tier]}+`, () => {
        if (refused(act('adminForm', { cls: f.cls, tier: f.tier }))) { sfx.error(); return; }   // (the server checks it is the director's account)
        sfx.levelUp(); bus.emit(EV.TOAST, `สลับเป็น ${formName(f.cls, f.tier)}`, '#9ad8ff');
        this.close(); bus.emit(EV.STATE_CHANGED);
      }, { size: 8.5, color: cur ? 0x6a4a10 : 0x2a1d12 }));
    });
    c.add(k.text(x + 14, y + H - 22, 'เฉพาะบัญชีแอดมิน (ผู้กำกับ) — คนอื่นไม่เห็นปุ่มนี้', 8, '#ffd84a'));
  }

  // ---------------- QUEST ----------------
  buildQuest(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(500, ui.VW - 20), H = 360;
    const { x, y, g } = this.window(c, W, H, 'บันทึกภารกิจ');
    // ⭐ the main quest first (a player: "the quest window is hard to use") — what to do, how far, the prize, and 🧭 take me there;
    // every row below can be tapped too: the hero is taken where it is done (players: "tap a quest and go do it")
    const nav = (spec?: { map?: number; wild?: string; village?: string }) => { sfx.click(); this.close(); bus.emit('td:questNav', spec); };
    const tap = (yy0: number, h: number, f: () => void) => { const z = ui.add.zone(x + 12, yy0, W - 24, h).setOrigin(0).setInteractive({ useHandCursor: true }); z.on('pointerup', f); c.add(z); };
    const best = STAGES.filter(st => st.req <= s.level).pop()?.n ?? 1;
    const mapOfKind = (kind: string) => STAGES.filter(st => st.req <= s.level && st.land.mobs.some(m => m.kind === kind)).pop()?.n ?? best;
    const t = tdQuest(s);
    if (t && !t.done) tap(y + 30, 60, () => nav());
    g.fillStyle(0x1e2a14, 0.95).fillRoundedRect(x + 12, y + 30, W - 24, 92, 5).lineStyle(1.5, 0xffd84a, 1).strokeRoundedRect(x + 12, y + 30, W - 24, 92, 5);
    if (t) {
      c.add(k.text(x + 22, y + 36, `⭐ เควสต์หลัก ${t.index + 1}/${t.total}`, 9, '#ffd84a'));
      c.add(k.text(x + 22, y + 50, t.q.title, 11, t.done ? '#9fffb0' : '#fff3d0', { wordWrap: { width: W - 60 } }));
      const bw = W - 150, f = Math.max(0, Math.min(1, t.cur / t.q.need));
      g.fillStyle(0x000000, 0.7).fillRoundedRect(x + 22, y + 72, bw, 9, 4).fillStyle(t.done ? 0x5ad86a : 0xffc83a, 1).fillRoundedRect(x + 22, y + 72, Math.max(4, bw * f), 9, 4);
      c.add(k.text(x + 28 + bw, y + 70, `${t.cur}/${t.q.need}`, 9, '#f3e6c4'));
      c.add(k.text(x + 22, y + 86, `รางวัล: ${rewardText(t.q.reward, id => itemDef(id).name)}`, 8.5, '#e8d8b0', { wordWrap: { width: W - 170 } }));
      if (t.done) c.add(k.button(x + W - 136, y + 92, 112, 24, '🎁 รับรางวัล', () => {
        claimMainQuest(q => { if (!q) return;
        bus.emit('td:fx', 'fx_quest'); sfx.levelUp(); bus.emit(EV.TOAST, `✔ ${q.title} — ได้รับ ${rewardText(q.reward, id => itemDef(id).name)}`, '#9fffb0'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); });
      }, { size: 9, color: 0x2f6a3a }));
      else c.add(k.button(x + W - 136, y + 92, 112, 24, '🧭 นำทาง', () => { this.close(); bus.emit('td:questNav'); }, { size: 9, color: 0x2a4a7a }));
    } else c.add(k.text(x + 22, y + 60, '🏆 ทำเควสต์หลักครบทุกข้อแล้ว!', 11, '#9fffb0'));
    // ☀ daily tasks
    const dl = ensureDaily(s);
    c.add(this.k.text(x + 16, y + 130, '☀ ภารกิจประจำวัน (รีเซ็ตทุกวัน)', 9.5, '#ffd84a'));
    const dailyGo: Record<string, { map?: number; wild?: string; village?: string }> = { kill: { map: best }, boss: { map: best }, wood: { wild: 'ไปป่าดงดิบ — ตัดไม้ (ชุดชาวบ้าน)' }, stone: { wild: 'ไปป่าดงดิบ — ขุดหิน / แร่' }, craft: { village: 'กลับหมู่บ้าน — เข้าโรงหลอมแล้วหลอมอุปกรณ์ 1 ชิ้น' } };
    dl.tasks.forEach((d, i) => {
      const tx = x + 16 + i * ((W - 32) / 3);
      if (!d.done) { const z = ui.add.zone(tx - 4, y + 144, (W - 32) / 3 - 4, 30).setOrigin(0).setInteractive({ useHandCursor: true }); z.on('pointerup', () => nav(dailyGo[d.kind])); c.add(z); }
      c.add(this.k.text(tx, y + 146, `${d.done ? '✔' : '🧭'} ${DAILY_NAMES[d.kind]} ${d.got}/${d.need}\n   +${d.gold} G  ผลึก ${d.shards}`, 8, d.done ? '#9fffb0' : '#f3e6c4', { lineSpacing: 2 }));
    });
    // 📜 village quests: only the ones going on or open now (the finished ones are counted, not listed)
    const live = QUESTS.filter(q => { const p = s.quests.find(z => z.id === q.id); return p ? p.status !== 'done' : q.minLevel <= s.level; }).slice(0, 4);
    const doneN = QUESTS.filter(q => s.quests.find(z => z.id === q.id)?.status === 'done').length;
    c.add(this.k.text(x + 16, y + 180, `📜 ภารกิจจากชาวบ้าน (สำเร็จแล้ว ${doneN}/${QUESTS.length}) — รับ / ส่งที่ผู้เฒ่า`, 9.5, '#ffd84a'));
    let yy = y + 196;
    for (const q of live) {
      const p = s.quests.find(z => z.id === q.id);
      const status = !p ? 'ยังไม่ได้รับ' : p.status === 'ready' ? '✔ พร้อมส่ง' : 'กำลังทำ';
      const col = !p ? '#c8b89a' : p.status === 'ready' ? '#9fffb0' : '#ffe7a0';
      g.fillStyle(0x2a1d12, 0.9).fillRoundedRect(x + 12, yy, W - 24, 36, 3);
      tap(yy, 36, () => nav(!p ? { village: `กลับหมู่บ้าน — รับภารกิจ "${q.title}" ที่ผู้เฒ่า` } : p.status === 'ready' ? { village: `กลับหมู่บ้าน — ส่งภารกิจ "${q.title}" ที่ผู้เฒ่า` } : q.kind === 'kill' ? { map: mapOfKind(q.target) } : { map: Math.min(10, best) }));
      c.add(k.text(x + 20, yy + 3, `◆ ${q.title}`, 9.5, col));
      c.add(k.text(x + W - 20, yy + 4, status + '  🧭', 9, col).setOrigin(1, 0));
      const tgt = q.kind === 'kill' ? `กำจัด ${q.count} ตัว` : `เก็บ ${itemDef(q.target).name} ${q.count} ชิ้น`;
      c.add(k.text(x + 20, yy + 19, `${tgt}  •  รางวัล ${q.reward.exp} EXP, ${q.reward.gold} G`, 8, '#c8b89a'));
      yy += 39;
    }
    if (!live.length) c.add(k.text(x + 20, yy + 4, 'ตอนนี้ไม่มีภารกิจชาวบ้านใหม่ — เลเวลสูงขึ้นจะมีเพิ่ม', 8.5, '#c8b89a'));
  }

  // ---------------- MENU ----------------
  confirmOut = false;
  buildMenu(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    // two columns so the window fits short phone screens (the close button must stay visible)
    const W = Math.min(520, ui.VW - 16), H = 302, colW = (W - 46) / 2;
    const { x, y } = this.window(c, W, H, 'เมนู');
    let n = 0;
    const b = (label: string, cb: () => void, color?: number) => { const col = n % 2, row = Math.floor(n / 2); c.add(k.button(x + 16 + col * (colW + 14), y + 34 + row * 26, colW, 22, label, cb, { size: 8.5, color })); n++; };
    if (charList(s).length > 1) b('📤 ส่งของให้ตัวละคร', () => this.open('charsend'), 0x1f4a5a);
    b(`📅 ล็อกอินรายวัน${loginInfo(s).ready ? ' (รับได้!)' : ''}`, () => this.open('login'), 0x4a3a10);
    b('🏛 กิลด์ & หมู่บ้านกิลด์', () => this.openGuild('home'), 0x4a3a10);
    b('📜 กระดานค่าหัว (บอสเร่ร่อน)', () => this.open('bounty'), 0x4a3a10);
    b('🐎 สัตว์ขี่', () => this.open('mounts'), 0x4a3a10);
    b('📖 คลังของสะสม (ปีก / สัตว์ / ออร่า)', () => { try { window.open('./collection.html', '_blank', 'noopener'); } catch { /* blocked */ } }, 0x3a2a5a);   // (public/collection.html)
    if (SUP_OPEN) b('👑 ผู้ร่วมสร้างตำนาน', () => this.open('sup'), 0x6a4a10);
    if (CBT_ACTIVE) b(`🎁 ของขวัญ CBT${cbtReady(s) ? ' (รับได้!)' : ''}`, () => this.open('cbt'), 0x5a2a6a);
    b(`🏆 สะสม & ฉายา${ACHS.some(a => !titlesOf(s).includes(a.id) && achProgress(s, a) >= a.need) ? ' (รับได้!)' : ''}`, () => this.open('collection'), 0x4a3a10);
    // a guest links a Google account here and keeps everything (director)
    if (accountToken() && !googleLinked()) b('🔗 ผูกบัญชี Google (ของไม่หาย)', () => {
      this.close(); saveGame(s);
      openLinkGoogle(r => {
        if (r === 'switched') { location.reload(); return; }   // that Google account had a hero: load it
        bus.emit(EV.TOAST, '✔ ผูก Google แล้ว — เข้าเครื่องไหนก็เล่นตัวละครนี้ต่อได้', '#9fffb0');
        if (!accountName()) askName(n => bus.emit(EV.TOAST, `✔ ยินดีต้อนรับ ${n}!`, '#ffd84a'));
      });
    }, 0x1f4a6a);
    // (director 27 Nov: what has a button on the game screen — Wiki, the skin chest, offline farming, the weekly boards — is not repeated here)
    // 📱 several devices (director 16 Nov): a code for the other device, a code from it, heroes played here before
    b('🎁 กล่องลับเทวา (ซื้อ / เปิด)', () => { this.close(); openSbox(); }, 0x5a2a7a);
    if (((s as { skins?: string[] }).skins ?? []).length) b('💎 สกินของฉัน (สวม / ถอด)', () => { this.close(); openSkinGacha(); }, 0x7a2a8a);
    if (accountToken()) b('📱 เล่นบนอีกเครื่อง (รับโค้ด)', () => { saveGame(s); this.close(); openShowCode(); }, 0x1f4a6a);
    b('📱 ใส่โค้ดจากอีกเครื่อง', () => { saveGame(s); this.close(); openEnterCode(() => location.reload()); }, 0x2a4a5a);
    if (prevHeroes().length) b('↩ ตัวละครเดิมบนเครื่องนี้', () => { saveGame(s); this.close(); openPrev(() => location.reload()); }, 0x3a3a5a);
    if (!isOnline()) b('💾 บันทึกเกม', () => { const ok = saveGame(s); bus.emit(EV.TOAST, ok ? 'บันทึกเกมแล้ว' : 'บันทึกไม่สำเร็จ', ok ? '#9fffb0' : '#ff8a8a'); this.close(); }, 0x1f4a2a);
    if (!isOnline()) b('📂 โหลดเกมล่าสุด', () => {
      const st = loadGame();
      if (!st) { bus.emit(EV.TOAST, 'ไม่พบเซฟ', '#ff8a8a'); return; }
      runtime.state = st;
      this.close();
      ui.reloadWorld();
    });
    b('🖥 ปรับ UI & เสียง (แถบเลื่อน)', () => this.open('uiopt'), 0x2a4a5a);
    b(lang() === 'en' ? '🌐 ภาษาไทย' : '🌐 Language: English', () => { saveGame(s); setLang(lang() === 'en' ? 'th' : 'en'); location.reload(); }, 0x2a4a5a);
    if (REF_ON) b('🤝 ชวนเพื่อน รับปีก + สกิน + 💎', () => this.open('refer'), 0x1f5a2a);
    if (isAdmin()) b('👑 เปลี่ยนอาชีพ / ร่าง (เทสสกิล)', () => this.open('forms'), 0x5a4a10);
    if (isAdmin()) b('🧪 ห้องเทสสกิน (ท่าทาง + เอฟเฟกต์)', () => { this.close(); openSkinTest(); }, 0x2a6a3a);   // (the director's account only — to test skills and moves)
    // sign out (Google accounts only — a guest who signs out could never come back to that hero)
    if (googleLinked()) {
      if (!this.confirmOut) b('🚪 ออกจากระบบ', () => { this.confirmOut = true; this.rebuild(); }, 0x4a2a2a);
      else b('⚠ ยืนยันออกจากระบบ (ตัวละครอยู่กับ Google)', () => { saveGame(s); showWait(); signOut().then(() => location.reload()); }, 0x8a1a1a);
    }
    if (isOnline()) { /* (online: new heroes come from 👥 my characters) */ } else if (!this.confirmNew) b('🆕 เริ่มเกมใหม่', () => { this.confirmNew = true; this.rebuild(); }, 0x5a1a1a);
    else b('⚠ ยืนยัน! ลบเซฟและเริ่มใหม่', () => { deleteSave(); location.reload(); }, 0x8a1a1a);
    c.add(k.text(x + W / 2, y + H - 16, `เวลาเล่น ${Math.floor(s.playTime / 60)} นาที  •  v0.3`, 7.5, '#8a7a60').setOrigin(0.5));
  }

  // ---------------- 💎 PREMIUM: top-up / VIP / diamond shop ----------------
  premTab: 'topup' | 'vip' | 'shop' | 'ticket' | 'aura' = 'vip';
  buildPremium(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(620, ui.VW - 16), H = 330;
    const { x, y, g } = this.window(c, W, H, '🏪 ร้านค้า');
    const tabs: [typeof this.premTab, string][] = [['vip', '👑 บัตร VIP'], ['shop', '💎 ร้านเพชร'], ['topup', '💳 เติมเพชร'], ['ticket', '🎟 ตั๋วดันเจี้ยน'], ['aura', '💫 ออร่า']];
    const sale = skinSaleShown(isAdmin()), tw = sale ? 82 : 94;   // (😈 a LIMITED skin on sale: its own button opens its page — ui/skinShopDom.ts)
    tabs.forEach(([id, label], i) => c.add(k.button(x + 14 + i * tw, y + 30, tw - 4, 22, label, () => { this.premTab = id; this.rebuild(); }, { size: sale ? 8.5 : 9, color: this.premTab === id ? 0x6a4a10 : 0x2a1d12 })));
    if (sale) c.add(k.button(x + 14 + tabs.length * tw, y + 30, tw - 4, 22, '😈 LIMITED', () => { sfx.click(); this.close(); openSkinShop(sale); }, { size: 8.5, color: 0x8a1a3a }));
    c.add(k.text(x + W - 16, y + 34, `💎 ${diamonds(s).toLocaleString()}`, 11, '#8fe8ff').setOrigin(1, 0));
    const top = y + 60;
    if (this.premTab === 'ticket') {   // 🎟 extra daily-dungeon tickets for gold (handlers dungeonTicket)
      const d = act('dungeonInfo', {}) as unknown as { used: number; max: number; extra?: number }, n = d.extra ?? 0, price = TICKET_PRICES[n];
      g.fillStyle(0x22180f, 0.95).fillRoundedRect(x + 14, top, W - 28, H - 76, 6).lineStyle(1.5, 0xd9b45a, 1).strokeRoundedRect(x + 14, top, W - 28, H - 76, 6);
      c.add(this.ico(x + W / 2, top + 28, 'icon_shop_ticket', 40));
      c.add(k.text(x + W / 2, top + 54, 'ตั๋วดันเจี้ยนรายวัน (เพิ่ม 1 รอบ)', 12, '#ffe7a0').setOrigin(0.5, 0));
      c.add(k.text(x + W / 2, top + 76, `วันนี้เข้าแล้ว ${d.used}/${d.max} รอบ • ซื้อตั๋วเพิ่มแล้ว ${n}/${TICKET_PRICES.length} ใบ`, 9, '#c8b898').setOrigin(0.5, 0));
      c.add(k.text(x + W / 2, top + 96, TICKET_PRICES.map((p, i) => `ใบที่ ${i + 1}: 💰${p.toLocaleString()}`).join('   •   '), 9, '#9fe8ff').setOrigin(0.5, 0));
      c.add(k.button(x + W / 2 - 110, top + 124, 220, 28, price === undefined ? 'ซื้อครบ 3 ใบแล้ววันนี้' : `🎟 ซื้อตั๋ว 💰${price.toLocaleString()}`, () => {
        if (this.busyAct) return; this.busyAct = true;
        actServer('dungeonTicket', {}).then(r => { this.busyAct = false;
          if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'gold' ? 'ทองไม่พอ' : 'ซื้อครบแล้ววันนี้', '#ff9a6a'); }
          else { sfx.coin(); bus.emit(EV.TOAST, '🎟 ได้ตั๋วดันเจี้ยนเพิ่ม 1 รอบ — ไปที่ประตูดันเจี้ยนได้เลย', '#9fffb0'); saveGame(S()); bus.emit(EV.STATE_CHANGED); }
          if (this.cur === 'premium') this.rebuild(); });
      }, { size: 10, color: 0x1f4a2a, disabled: price === undefined }));
      c.add(k.text(x + W / 2, top + 164, 'ซื้อได้วันละ 3 ใบ ราคาเพิ่มทุกใบ • นับใหม่ทุกวัน 07:00 น. • ใช้ทองเท่านั้น (ไม่ขายด้วยเพชร)', 8, '#a89878', { wordWrap: { width: W - 60 }, align: 'center' }).setOrigin(0.5, 0));
    } else if (this.premTab === 'aura') {   // 💫 fashion auras (systems/fashionAura.ts): each card shows YOUR hero wearing it, exactly as in the game; try on, buy (forever), wear / take off
      const cols = 3, cw = (W - 28 - (cols - 1) * 6) / cols, ch = 118, worn = activeFAura(s), fk = formKeyOf(s.cls, activeTier(s), s.look), tk = `c_${fk}_idle`;
      FAURAS.forEach((a, i) => {
        const cx = x + 14 + (i % cols) * (cw + 6), cy = top + Math.floor(i / cols) * (ch + 6), own = fauraOwned(s, a.id), on = worn === a.id;
        g.fillStyle(0x140e1c, 0.96).fillRoundedRect(cx, cy, cw, ch, 6).lineStyle(on ? 2 : 1, on ? 0xffd84a : 0x5a4a6a, 1).strokeRoundedRect(cx, cy, cw, ch, 6);
        {   // the preview: the hero standing in the aura (all its layers: ground seal, halo, flames, sparkles, twinkles)
          const px = cx + 34, feet = cy + ch - 16, av = new AuraView(ui, a.id), hero = ui.textures.exists(tk) ? ui.add.sprite(px, feet, tk, 0) : null;
          if (hero) setIdle(hero, fk, 0);
          const body = (hero ? headH(ui, fk) : 34), ly = av.layers();
          c.add(ly.under); if (hero) c.add(hero); c.add(ly.over);
          const tick = ui.time.addEvent({ loop: true, delay: 16, callback: () => av.update(px, feet, body, 0, true, ui.time.now) });
          av.update(px, feet, body, 0, true, ui.time.now);
          c.once('destroy', () => { tick.remove(); av.destroy(); });
        }
        c.add(k.text(cx + 68, cy + 8, a.name, 10, '#ffe7a0', { fontStyle: 'bold' }));
        c.add(k.text(cx + 68, cy + 24, a.desc, 7, '#c8b898', { wordWrap: { width: cw - 74 } }));
        c.add(k.text(cx + 68, cy + 52, own ? '✔ มีแล้ว (ถาวร)' : a.gift ? '🎁 ของแจก • รับที่ 📬 จดหมาย' : `💎${FAURA_PRICE} • ถาวร`, 8, own ? '#9fffb0' : a.gift ? '#ffd84a' : '#8fe8ff'));
        const by = cy + ch - 48;
        if (own) c.add(k.button(cx + 68, by + 12, cw - 74, 22, on ? '✔ ใส่อยู่ (กดถอด)' : '💫 ใส่ออร่านี้', () => {
          const r = act('fauraSet', { id: on ? null : a.id }); if (refused(r)) { sfx.error(); return; }
          sfx.click(); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
        }, { size: 8.5, color: on ? 0x4a3a10 : 0x1f4a2a }));
        else {
          c.add(k.button(cx + 68, by, cw - 74, 20, '👁 ลองใส่ 10 วินาที', () => { sfx.click(); bus.emit('aura:try', a.id); bus.emit(EV.TOAST, `👁 ลองใส่ ${a.name} — ดูที่ตัวละครของคุณ`, '#ffd84a'); this.close(); }, { size: 8, color: 0x2a3a5a }));
          if (!a.gift) c.add(k.button(cx + 68, by + 24, cw - 74, 20, `ซื้อ 💎${FAURA_PRICE}`, () => {
            if (diamonds(s) < FAURA_PRICE) { sfx.error(); bus.emit(EV.TOAST, 'เพชรไม่พอ — เติมเพชรได้ที่แท็บ 💳 เติมเพชร', '#ff9a6a'); return; }
            if (!window.confirm(tr(`ซื้อออร่า ${a.name} (ถาวร) ราคา 💎${FAURA_PRICE}?`))) return;
            const r = act('fauraBuy', { id: a.id });
            if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'diamonds' ? 'เพชรไม่พอ' : r.refused === 'owned' ? 'มีแล้ว' : 'ซื้อไม่ได้', '#ff9a6a'); return; }
            sfx.levelUp(); bus.emit(EV.TOAST, `💫 ได้ออร่า ${a.name} แล้ว — ใส่ให้เลย`, '#ffd84a'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
          }, { size: 8.5, color: 0x6a3a8a }));
        }
      });
      if (FAURAS.some(a => !ui.anims.exists(`fx2_fxa_${a.id}_back`))) this.ui.time.delayedCall(1500, () => { if (this.cur === 'premium' && this.premTab === 'aura') this.rebuild(); });   // (the pictures load behind the game: draw again once they are in)
      c.add(k.text(x + W / 2, y + H - 18, 'ความสวยอย่างเดียว ไม่เพิ่มพลัง • ซื้อครั้งเดียวได้ถาวร • ใส่ได้ทีละแบบ • ผู้เล่นอื่นเห็น • ไม่แสดงในสนาม PvP', 7.5, '#a89878').setOrigin(0.5, 0));
    } else if (this.premTab === 'vip') {
      const left = vipLeftMs(s), on = left > 0;
      g.fillStyle(on ? 0x3a2a08 : 0x1a140e, 0.9).fillRoundedRect(x + 14, top, 236, H - 76, 5).lineStyle(1.5, on ? 0xffd84a : 0x6a5a40, 1).strokeRoundedRect(x + 14, top, 236, H - 76, 5);
      c.add(k.text(x + 24, top + 8, on ? `👑 VIP เหลือ ${Math.floor(left / 86400000)} วัน ${Math.floor(left / 3600000) % 24} ชม.` : '👑 สิทธิ์ VIP', 10, '#ffd84a'));
      c.add(k.text(x + 24, top + 28, VIP_PERKS.map(p => '✔ ' + p).join('\n'), 7.8, '#f3e6c4', { lineSpacing: 3, wordWrap: { width: 220 } }));
      // (director 22 Nov: the free daily VIP gift button is gone)
      const cx0 = x + 262, cw = (W - 276 - 6 * (VIP_CARDS.length - 1)) / VIP_CARDS.length;   // (4 cards since the 30-day one — director 4 Dec)
      VIP_CARDS.forEach((v, i) => {
        const cx = cx0 + i * (cw + 6), per = (v.thb / v.days).toFixed(1);
        g.fillStyle(0x2a1d12, 0.95).fillRoundedRect(cx, top, cw, 150, 6).lineStyle(2, [0xc0a060, 0xffd84a, 0xff8a3a, 0xf0f4ff][i] ?? 0xffd84a, 1).strokeRoundedRect(cx, top, cw, 150, 6);
        c.add(k.text(cx + cw / 2, top + 10, `VIP ${v.days} วัน`, 12, '#ffd84a').setOrigin(0.5, 0));
        c.add(this.ico(cx + cw / 2, top + 54, `icon_shop_vip${i + 1}`, 38));
        c.add(k.text(cx + cw / 2, top + 78, `฿${v.thb}`, 16, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5, 0));
        if (promoOn()) c.add(k.text(cx + cw / 2, top + 30, '🛍 12.12 +1d', 7.5, '#ffd84a', { fontStyle: 'bold' }).setOrigin(0.5, 0));   // (director 8 Dec: VIP +1 day on 12 Dec)
        c.add(k.text(cx + cw / 2, top + 100, `ตกวันละ ฿${per}`, 7.5, i ? '#9fffb0' : '#c8b898').setOrigin(0.5, 0));
        if (i) c.add(k.text(cx + cw / 2, top + 112, `ประหยัด ${Math.round((1 - v.thb / v.days / (VIP_CARDS[0].thb / 3)) * 100)}%`, 7.5, '#ffb070').setOrigin(0.5, 0));
        c.add(k.button(cx + 6, top + 124, cw - 12, 20, 'ซื้อ', () => { void openTopup(v.id, (t, col) => bus.emit(EV.TOAST, t, col ?? '#ffd84a'), () => { if (this.cur === 'premium') this.rebuild(); }); }, { size: 9, color: 0x1f4a2a }));
      });
      c.add(k.text(cx0, top + 160, 'บัตรใหม่ต่อเวลาจากที่เหลือได้ • ไม่ขายของแรงหรือเพิ่มโอกาสดรอปของแรร์ (ไม่ pay to win)', 7.5, '#c8b898', { wordWrap: { width: W - 276 } }));
      c.add(k.text(cx0, top + 196, 'กดซื้อ → สแกน QR ด้วยแอปธนาคาร → อัปโหลดสลิป → ได้ VIP อัตโนมัติ', 7.5, '#9fe8ff', { wordWrap: { width: W - 276 } }));
    } else if (this.premTab === 'topup') {
      const cw = (W - 28 - 4 * 6) / 5;
      DIAMOND_PACKS.forEach((p, i) => {
        const cx = x + 14 + i * (cw + 6);
        g.fillStyle(0x16222a, 0.95).fillRoundedRect(cx, top, cw, 170, 6).lineStyle(1.5, 0x5ac8e8, 1).strokeRoundedRect(cx, top, cw, 170, 6);
        c.add(this.ico(cx + cw / 2, top + 28, `icon_shop_dia${Math.min(5, i + 1)}`, 40));
        c.add(k.text(cx + cw / 2, top + 50, p.diamonds.toLocaleString(), 15, '#8fe8ff', { fontStyle: 'bold' }).setOrigin(0.5, 0));
        if (p.bonus) c.add(k.text(cx + cw / 2, top + 72, `+${p.bonus} โบนัส`, 8, '#9fffb0').setOrigin(0.5, 0));
        { const pb = promoBonus({ ...p, days: 0 }); if (pb) c.add(k.text(cx + cw / 2, top + 84, `🛍 12.12 +${pb} +VIP 1d`, 7.5, '#ffd84a', { fontStyle: 'bold' }).setOrigin(0.5, 0)); }   // (director 8 Dec: +12% on 12 Dec)
        c.add(k.text(cx + cw / 2, top + 100, `฿${p.thb.toLocaleString()}`, 13, '#ffffff').setOrigin(0.5, 0));
        c.add(k.button(cx + 6, top + 138, cw - 12, 22, 'เติม', () => { void openTopup(p.id, (t, col) => bus.emit(EV.TOAST, t, col ?? '#ffd84a'), () => { if (this.cur === 'premium') this.rebuild(); }); }, { size: 9, color: 0x1f4a5a }));
      });
      if (promoOn()) c.add(k.text(x + 14, top + 236, `🛍 ${tr('โปร 12.12 ถึง 12 ธ.ค. — เติมเพชรได้โบนัส')} +${PROMO_PCT}% + 👑 VIP 1 ${tr('วัน')}`, 10, '#ffd84a', { fontStyle: 'bold' }));
      c.add(k.text(x + 14, top + 184, 'เพชรได้จากการเติมเงินจริงเท่านั้น • เติมครั้งแรก (ครั้งเดียวต่อไอดี) ได้เพชรหลัก x2 • ใช้ซื้อของในร้านเพชร (ความสะดวก / ความสวย)', 8, '#c8b898', { wordWrap: { width: W - 28 } }));
      c.add(k.text(x + 14, top + 214, 'กดเติม → สแกน QR ด้วยแอปธนาคาร (ยอดขึ้นเอง) → อัปโหลดสลิป → ระบบตรวจและส่งเพชรให้อัตโนมัติ', 8, '#9fe8ff', { wordWrap: { width: W - 28 } }));
    } else {
      const cols = 3, cw = (W - 28 - (cols - 1) * 6) / cols, ch = 56;
      const fxHave = (s as unknown as { fxOwned?: string[] }).fxOwned ?? [], shelf = DIAMOND_SHOP.filter(it => !it.soon || (it.id.startsWith('fx_') && fxHave.includes(it.id)));   // (no 'coming soon' cards)
      const pageN = Math.ceil(shelf.length / 12); this.premPage = Math.min(this.premPage, pageN - 1);
      shelf.slice(this.premPage * 12, this.premPage * 12 + 12).forEach((it, i) => {
        const cx = x + 14 + (i % cols) * (cw + 6), cy = top + Math.floor(i / cols) * (ch + 4);
        const owned = it.id.startsWith('fx_') && ((s as unknown as { fxOwned?: string[] }).fxOwned ?? []).includes(it.id), worn = (s as unknown as { fx?: string }).fx === it.id;
        g.fillStyle(it.soon ? 0x15120e : 0x22301f, 0.95).fillRoundedRect(cx, cy, cw, ch, 4).lineStyle(1, worn ? 0xffd84a : 0x5a4a3a, 1).strokeRoundedRect(cx, cy, cw, ch, 4);
        if (it.id.startsWith('fx_')) g.fillStyle(FX_COLOR[it.id], 1).fillCircle(cx + 22, cy + ch / 2, 9).lineStyle(2, 0xffffff, 0.5).strokeCircle(cx + 22, cy + ch / 2, 9);
        else if (it.icon) c.add(this.ico(cx + 22, cy + ch / 2, `icon_${it.icon}`, 34));
        c.add(k.text(cx + 44, cy + 5, it.name, 8.5, '#ffe7a0', { wordWrap: { width: cw - 50 } }));
        c.add(k.text(cx + 44, cy + 24, it.desc, 6.8, '#c8b898', { wordWrap: { width: cw - 120 } }));
        const label = owned ? (worn ? 'ใช้อยู่' : 'ใช้') : it.soon ? 'เร็วๆ นี้' : it.id === 'cls_ticket' && ctFree(s) ? '🎁 ฟรี' : `💎 ${it.price}`;   // (a free ticket from the team says so on the card)
        c.add(k.button(cx + cw - 72, cy + ch - 26, 66, 20, label, () => {
          if (it.id === 'cls_ticket') { this.ctSel = null; this.open('clsTicket'); return; }   // (📜 its own window)
          const r = act('buyDiamond', { id: it.id });
          if (r === 'ok' || r === 'owned') { sfx.coin(); bus.emit(EV.TOAST, r === 'ok' ? `ซื้อ ${it.name} แล้ว` : `ใช้ ${it.name}`, '#9fffb0'); saveGame(s); bus.emit(EV.STATE_CHANGED); }
          else bus.emit(EV.TOAST, r === 'diamonds' ? 'เพชรไม่พอ — เติมเพชรได้ที่แท็บ 💳 เติมเพชร' : r === 'max' ? (it.id === 'abyss1' ? 'วันนี้ซื้อครบแล้ว — พรุ่งนี้มาใหม่' : 'ขยายครบแล้ว') : r === 'bag' ? 'กระเป๋าเต็ม' : 'เร็วๆ นี้', '#ff9a6a');
          this.rebuild();
        }, { size: 8.5, color: it.soon && !owned ? 0x2a2420 : 0x1f4a5a, disabled: worn }));   // (a closed shelf: tapping says 'coming soon' — director)
      });
    }
  }
  // ---------------- 📜 CLASS CHANGE TICKET (systems/classTicket.ts) ----------------
  ctSel: ClassId | null = null; ctBusy = false;
  buildClsTicket(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, now = Date.now(), v = ctView(s, now), tier = Math.max(1, s.tier ?? 1);
    const W = Math.min(600, ui.VW - 16), H = 286;
    const { x, y, g } = this.window(c, W, H, '📜 ใบเปลี่ยนอาชีพ');
    const td = (ui as unknown as { td?: { stageN?: number; dungeon?: unknown; raid?: unknown; defense?: unknown; warSide?: unknown } }).td;
    const home = !!td && !td.stageN && !td.dungeon && !td.raid && !td.defense && !td.warSide;
    const dia = (s as unknown as { diamonds?: number }).diamonds ?? 0;
    c.add(k.text(x + 14, y + 30, `อาชีพตอนนี้: ${formName(s.cls, tier)} (ร่าง ${tier + 1}) • Lv ${s.level}`, 9, '#ffe7a0'));
    c.add(k.text(x + W - 14, y + 30, `💎 ${dia.toLocaleString()}`, 9.5, '#8fe8ff').setOrigin(1, 0));
    let top = y + 50;
    // the three other class lines: their own picture in this form
    const lines = (['sword', 'archer', 'mage', 'cleric', 'assassin'] as ClassId[]).filter(q => q !== s.cls);
    if (this.ctSel && !lines.includes(this.ctSel)) this.ctSel = null;
    const keys = lines.map(q => formKeyOf(q, tier));
    loadIdle(ui, keys, () => { if (this.cur === 'clsTicket') this.rebuild(); });
    const cw = (W - 28 - 6) / 2, ch = 60;   // (🗡 4 other lines since the assassin: a 2 × 2 grid)
    lines.forEach((q, i) => {
      const cx = x + 14 + (i % 2) * (cw + 6), on = this.ctSel === q, d = CLASSES[q], top0 = top; { const top = top0 + Math.floor(i / 2) * (ch + 6);
      g.fillStyle(on ? 0x2a3a1a : 0x1a140e, 0.95).fillRoundedRect(cx, top, cw, ch, 5).lineStyle(on ? 2 : 1, on ? 0xffd84a : 0x4a3a2a, 1).strokeRoundedRect(cx, top, cw, ch, 5);
      const pk = `c_${keys[i]}_idle`;
      if (ui.textures.exists(pk)) { const im = ui.add.image(cx + 28, top + ch / 2 + 2, pk, 0); im.setScale(58 / Math.max(im.width, im.height)); c.add(im); }
      c.add(k.text(cx + 56, top + 5, formName(q, tier) + (q === 'assassin' ? '  🎁 ' + tr('สกินฟรี') : ''), 10, on ? '#ffd84a' : '#ffe7a0'));
      c.add(k.text(cx + 56, top + 21, d.desc, 7, '#c8b898', { wordWrap: { width: cw - 62, useAdvancedWrap: true }, lineSpacing: 1, maxLines: 3 }));
      const z = ui.add.zone(cx, top, cw, ch).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { sfx.click(); this.ctSel = q; this.rebuild(); }); c.add(z);
      if (on) c.add(k.text(cx + cw - 8, top + 6, '✔', 11, '#ffd84a').setOrigin(1, 0));
    } });
    top += Math.ceil(lines.length / 2) * (ch + 6) + 4;
    // what happens
    const spent = pointsSpent(s), to = this.ctSel;
    c.add(k.text(x + 14, top, [
      `✨ คืนแต้มสกิล + สกิลติดตัว ${spent} แต้ม (ฟรี) • 🌟 สกิลติดตัวร่างที่เคยปลดด้วยทอง ปลดให้ฟรี`,
      '📦 เลเวล ร่าง ของ สกิน คงเดิม • ใช้ได้สัปดาห์ละครั้ง ในหมู่บ้าน',
      '🗡 อาวุธเลือกใส่เองในกระเป๋า (อาวุธต่างสายใส่ได้ แต่แรงแค่ 60%)',
    ].join('\n'), 7.5, '#c8b898', { lineSpacing: 3, wordWrap: { width: W - 28 } }));
    // the button: every reason it cannot be used, said on it
    const why = v.why === 'week' ? `ใช้ใบถัดไปได้อีก ${Math.max(1, Math.ceil((v.nextAt - now) / 864e5))} วัน` : v.why === 'novice' ? 'ต้องเลือกอาชีพแรกก่อน (Lv10)' : !to ? 'เลือกอาชีพก่อน' : !home ? 'ใช้ได้ในหมู่บ้านเท่านั้น' : '';   // (the week first: no need to pick a class to learn it is locked)
    const by = y + H - 38;
    if (v.pass) c.add(k.text(x + W / 2, by - 14, tr('🎉 ครั้งพิเศษ: เปลี่ยนได้ทันที 1 ครั้ง ไม่ต้องรอ (ถึง 17 ธ.ค.) จากนั้นรอ 7 วันตามปกติ'), 8, '#9fffb0').setOrigin(0.5, 0.5));
    if (v.why === 'diamonds' && !why) { c.add(k.button(x + W / 2 - 120, by, 240, 26, `💎 เพชรไม่พอ (ต้องการ ${v.price}) — เติมเพชร`, () => { this.premTab = 'topup'; this.open('premium'); }, { size: 9, color: 0x1f4a5a })); return; }
    c.add(k.button(x + W / 2 - 130, by, 260, 26, why || `📜 เปลี่ยนเป็น ${formName(to!, tier)} • ${v.price ? '💎 ' + v.price : '🎁 ฟรี'}`, () => {
      if (this.ctBusy || !to) return;
      if (!confirm(tr(`เปลี่ยนอาชีพเป็น ${formName(to, tier)}? ${v.price ? 'ใช้เพชร ' + v.price : 'ฟรี (ของขวัญจากทีมงาน)'} • แต้มสกิลคืนทั้งหมด`))) return;
      this.ctBusy = true;
      const done = (r: unknown) => {
        this.ctBusy = false;
        if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, ({ away: 'ใช้ได้ในหมู่บ้านเท่านั้น — กลับหมู่บ้านก่อน', week: 'ใช้ใบเปลี่ยนอาชีพได้สัปดาห์ละครั้ง', diamonds: 'เพชรไม่พอ', same: 'เป็นอาชีพนี้อยู่แล้ว', offline: 'ต่อเน็ตก่อน แล้วลองใหม่', timeout: 'เซิร์ฟเวอร์ไม่ตอบ — ลองใหม่อีกครั้ง' } as Record<string, string>)[(r as { refused: string }).refused] ?? 'ทำไม่ได้ตอนนี้', '#ff8a6a'); if (this.cur === 'clsTicket') this.rebuild(); return; }
        const q = r as { refund?: number };
        sfx.levelUp(); saveGame(s); this.close(); bus.emit(EV.STATE_CHANGED);
        (ui.world as unknown as { levelUpFx(): void }).levelUpFx();
        bus.emit(EV.TOAST, `📜 กลายเป็น ${formName(to, tier)}!`, '#ffd84a');
        if (q.refund) bus.emit(EV.TOAST, `✨ คืนแต้มสกิล ${q.refund} แต้ม — ไปอัปสกิลชุดใหม่ได้เลย (หน้าตัวละคร)`, '#9fffb0');
      };
      if (isOnline()) actServer('classTicket', { cls: to }).then(done); else done(act('classTicket', { cls: to }));
    }, { size: 10, color: 0x6a3a8a, disabled: !!why }));
  }
  /** ⚗ how many a brew press makes: 1, 10, or 0 = as many as possible */
  brewN: 1 | 10 | 0 = 1;
  premPage = 0; mkSellPage = 0; infoCard?: Phaser.GameObjects.Container;
  /** the wheel the top bar's 🎡 opens (the one looked at last) */
  lastWheel: 'wheel' | 'dwheel' = DWHEEL_OPEN ? 'dwheel' : 'wheel';

  // ---------------- 🏪 PLAYER MARKET ----------------
  mkKey = ''; mkLoaded: { list: import('../systems/market').Listing[]; total: number } | null = null;
  /** buy a real player's listing (the server checks and takes it off the market in one step) */
  marketBuy(id: string) {
    if (this.busyAct) return; this.busyAct = true;
    actServer('marketBuy', { id }).then(r => {
      this.busyAct = false;
      if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, ({ gone: 'มีคนซื้อไปแล้ว / หมดเวลา', gold: 'ทองไม่พอ', bag: 'กระเป๋าเต็ม — เคลียร์ช่องว่างก่อน', own: 'เป็นของที่คุณลงขายเอง', offline: NET_TRY, timeout: NET_SLOW } as Record<string, string>)[r.refused] ?? 'ซื้อไม่ได้ ลองใหม่อีกครั้ง', '#ff8a6a'); }
      else { sfx.coin(); bus.emit(EV.TOAST, `ซื้อ ${itemDef(r.id).name}${r.qty > 1 ? ' x' + r.qty : ''} แล้ว (-${r.price.toLocaleString()} 💰)`, '#9fffb0'); saveGame(S()); bus.emit(EV.STATE_CHANGED); }
      this.mkKey = ''; if (this.cur === 'market') this.rebuild();
    });
  }
  /** 📜 the server's sales history (everyone sees it; no names) and one item's recent real prices (sell tab) */
  mhKey = ''; mhLoaded: { list: { item: import('../systems/market').Listing['item']; price: number; at: number }[]; total: number } | null = null;
  mhItem: Record<string, { n: number; avg: number; lo: number; hi: number } | null | 'loading'> = {};
  mkTab: 'buy' | 'sell' | 'mine' | 'hist' | 'my' = 'buy'; myKey = ''; myLoaded: { list: { item: import('../systems/market').Listing['item']; price: number; status: string; at: number; until: number; got: number }[]; total: number; sum: number } | null = null; mkType = 0; mkRar = -1; mkPage = 0; mkPrice = 0; mkSel: string | null = null;
  /** the listing whose buy button was tapped once (a 2nd tap within 5 s buys) */
  mkSure: { id: string; t: number } | null = null;
  mkSort: 'cheap' | 'new' | 'dear' = 'cheap'; mkDrop: '' | 'type' | 'rar' | 'sort' = '';
  /** 🏪 (director 24 Nov: "easier, pick the rarity, potions / others clearly apart, drop-downs, modern") the filter bar: three
   *  drop-downs — category (the server's market type), rarity (exactly this one), order. Returns the open list's drawer, to call
   *  after the rows so it sits on top. */
  mkFilters(c: Phaser.GameObjects.Container, x: number, top: number, W: number, withSort: boolean) {
    const k = this.k, ui = this.ui, rcol = (r: number) => '#' + RARITY_COLORS[r].toString(16).padStart(6, '0');
    const CATS: [number, string][] = [[0, '📦 ทั้งหมด'], [1, '⚔ อาวุธ'], [2, '🛡 เกราะ'], [5, '⛑ หมวก'], [6, '👢 รองเท้า'], [3, '💍 เครื่องประดับ'], [7, '🧪 ยา / ของใช้'], [8, '🪨 วัตถุดิบ']];
    const RARS: [number, string][] = [[-1, '✨ ทุกระดับ'], ...RARITY_NAMES.map((n, i) => [i, n] as [number, string])];
    const SORTS: [typeof this.mkSort, string][] = [['cheap', '💰 ถูกสุดก่อน'], ['new', '🆕 ลงขายล่าสุด'], ['dear', '💎 แพงสุดก่อน']];
    const bw = Math.min(170, Math.floor((W - 28 - 16) / 3)), at = (i: number) => x + 14 + i * (bw + 8);
    const cat = CATS.find(q => q[0] === this.mkType) ?? CATS[0], rar = RARS.find(q => q[0] === this.mkRar) ?? RARS[0], so = SORTS.find(q => q[0] === this.mkSort)!;
    const dd = (i: number, id: typeof this.mkDrop, label: string, color?: string) => {
      const open = this.mkDrop === id, bx = at(i), by = top - 3, gb = ui.add.graphics();   // (a flat rounded pill — not the wooden plate)
      gb.fillStyle(open ? 0x2e2448 : 0x1c1626, 0.98).fillRoundedRect(bx, by, bw, 22, 7).lineStyle(1.5, open ? 0xffd84a : 0x6a5a9a, 1).strokeRoundedRect(bx, by, bw, 22, 7); c.add(gb);
      c.add(k.text(bx + 10, by + 5, label, 8.5, color ?? '#f3e6c4'));
      c.add(k.text(bx + bw - 10, by + 5, open ? '▴' : '▾', 8.5, '#c8c0ff').setOrigin(1, 0));
      const z = ui.add.zone(bx, by, bw, 22).setOrigin(0).setInteractive({ useHandCursor: true }); z.on('pointerup', () => { sfx.click(); this.mkDrop = open ? '' : id; this.rebuild(); }); c.add(z);
    };
    dd(0, 'type', cat[1]); dd(1, 'rar', rar[0] < 0 ? rar[1] : `● ${rar[1]}`, rar[0] < 0 ? undefined : rcol(rar[0])); if (withSort) dd(2, 'sort', so[1]);
    return () => {
      if (!this.mkDrop) return;
      const opts: { label: string; on: boolean; color?: string; pick: () => void }[] =
        this.mkDrop === 'type' ? CATS.map(([v, n]) => ({ label: n, on: v === this.mkType, pick: () => { this.mkType = v; } }))
        : this.mkDrop === 'rar' ? RARS.map(([v, n]) => ({ label: v < 0 ? n : `● ${n}`, on: v === this.mkRar, color: v < 0 ? undefined : rcol(v), pick: () => { this.mkRar = v; } }))
        : SORTS.map(([v, n]) => ({ label: n, on: v === this.mkSort, pick: () => { this.mkSort = v; } }));
      const i = this.mkDrop === 'type' ? 0 : this.mkDrop === 'rar' ? 1 : 2, ox = at(i), oy = top + 22, oh = 22;
      const shut = ui.add.zone(0, 0, ui.VW * 2, (ui.VH ?? 900) * 2).setOrigin(0).setInteractive(); shut.on('pointerup', () => { this.mkDrop = ''; this.rebuild(); }); c.add(shut);   // (tap outside: close)
      const g2 = ui.add.graphics(); g2.fillStyle(0x000000, 0.35).fillRoundedRect(ox + 3, oy + 4, bw, opts.length * oh + 8, 8).fillStyle(0x15101c, 0.98).fillRoundedRect(ox, oy, bw, opts.length * oh + 8, 8).lineStyle(1.5, 0x9a8aff, 0.9).strokeRoundedRect(ox, oy, bw, opts.length * oh + 8, 8); c.add(g2);
      opts.forEach((o, j) => {
        const yy = oy + 4 + j * oh;
        if (o.on) { g2.fillStyle(0x3a2e5a, 1).fillRoundedRect(ox + 4, yy, bw - 8, oh - 2, 5); }
        c.add(k.text(ox + 12, yy + 4, o.label, 8.5, o.color ?? (o.on ? '#ffffff' : '#e8dcc0')));
        if (o.on) c.add(k.text(ox + bw - 12, yy + 4, '✓', 8.5, '#9fffb0').setOrigin(1, 0));
        const z = ui.add.zone(ox, yy, bw, oh).setOrigin(0).setInteractive({ useHandCursor: true }); z.on('pointerup', () => { sfx.click(); o.pick(); this.mkDrop = ''; this.mkPage = 0; this.rebuild(); }); c.add(z);
      });
    };
  }
  buildMarket(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(620, ui.VW - 16), H = 330;
    const { x, y, g } = this.window(c, W, H, '🏪 ตลาดกลาง');
    const tabs: [typeof this.mkTab, string][] = [['buy', 'ซื้อ'], ['sell', 'ลงขาย'], ['mine', `ของที่ลงขาย (${myListings(s).length}/${MAX_LISTINGS})`]];
    tabs.push(['hist', '📜 ขายแล้ว'], ['my', '🧾 ประวัติของฉัน']);   // (🧾 player hyaii 13 Dec: what I sold, when, for how much — never the buyer)
    tabs.forEach(([id, label], i) => c.add(k.button(x + 14 + i * 90 + (i >= 3 ? 46 : 0), y + 30, i === 2 ? 130 : 84, 22, label, () => { this.mkTab = id; this.mkPage = 0; this.selUid = null; this.mkSel = null; this.mkDrop = ''; this.rebuild(); }, { size: 9, color: this.mkTab === id ? 0x6a4a10 : 0x2a1d12 })));
    c.add(k.text(x + W - 16, y + 34, `💰 ${s.gold.toLocaleString()}`, 10, '#ffd84a').setOrigin(1, 0));
    const top = y + 60;
    const rcol = (r: number) => '#' + RARITY_COLORS[r].toString(16).padStart(6, '0');
    const fakeInv = (it: Omit<InvItem, 'uid'>) => ({ ...it, uid: -1 }) as InvItem;
    if (this.mkTab === 'buy') {
      const TYPE_OK: Record<number, (t: string) => boolean> = { 0: () => true, 1: t => t === 'weapon', 2: t => t === 'armor', 3: t => t === 'accessory', 4: t => t === 'consumable' || t === 'material', 5: t => t === 'helmet', 6: t => t === 'boots', 7: t => t === 'consumable', 8: t => t === 'material' };
      const drop = this.mkFilters(c, x, top, W, true);
      // online: real players' listings from the server (one page at a time); offline: the sample market
      const online = isOnline(), key = `${this.mkType}/${this.mkRar}/${this.mkSort}/${this.mkPage}`;
      if (online && this.mkKey !== key) { this.mkKey = key; this.mkLoaded = null; actServer('marketBrowse', { type: this.mkType, rar: this.mkRar, rx: 1, sort: this.mkSort, page: this.mkPage }).then(r => { if (this.mkKey !== key) return; this.mkLoaded = refused(r) ? { list: [], total: 0 } : r; if (this.cur === 'market') this.rebuild(); }); }
      const sample = (TEST_HOOKS ? sampleListings() : []).filter(l => (TYPE_OK[this.mkType] ?? TYPE_OK[0])(itemDef(l.item.id).type) && (this.mkRar < 0 || (l.item.rar ?? itemDef(l.item.id).rarity) === this.mkRar)).sort((a, b) => this.mkSort === 'dear' ? b.price - a.price : a.price - b.price);
      const per = 7, total = online ? this.mkLoaded?.total ?? 0 : sample.length, pages = Math.max(1, Math.ceil(total / per)); if (!online) this.mkPage = Math.min(this.mkPage, pages - 1);
      const shown = online ? this.mkLoaded?.list ?? [] : sample.slice(this.mkPage * per, this.mkPage * per + per);
      if (online && !this.mkLoaded) c.add(k.text(x + W / 2, top + 110, 'กำลังโหลดตลาด...', 10, '#c8b898').setOrigin(0.5));
      else if (online && !shown.length) c.add(k.text(x + W / 2, top + 110, 'ยังไม่มีใครลงขายของประเภทนี้', 10, '#8a7a60').setOrigin(0.5));
      else if (!online && !shown.length) c.add(k.text(x + W / 2, top + 110, 'ตลาดผู้เล่นใช้ได้เมื่อออนไลน์เท่านั้น', 10, '#8a7a60').setOrigin(0.5));
      shown.forEach((l, i) => {
        const ry = top + 24 + i * 30, d = itemDef(l.item.id), rr = l.item.rar ?? d.rarity;
        g.fillStyle(this.mkSel === l.id ? 0x3a2a10 : 0x1a140e, 0.9).fillRoundedRect(x + 14, ry, W - 28, 27, 3).lineStyle(1, RARITY_COLORS[rr], 0.5).strokeRoundedRect(x + 14, ry, W - 28, 27, 3);
        c.add(this.ico(x + 28, ry + 13, `icon_${d.icon}`, 26));
        { const nt = k.text(x + 44, ry + 3, `${d.name}${l.item.upg ? ' +' + l.item.upg : ''}${l.item.qty > 1 ? ' x' + l.item.qty : ''}`, 8.5, rcol(rr)); k.fit(nt, W - 250); c.add(nt); const st = l.item.set ? SETS[l.item.set] : undefined; if (st) { const hx = '#' + st.col.toString(16).padStart(6, '0'); c.add(k.text(x + 50 + nt.displayWidth, ry + 2, `🛡 เซ็ต ${st.name}`, 8, '#140c04', { backgroundColor: hx, padding: { x: 4, y: 1 }, fontStyle: 'bold', strokeThickness: 0 })); c.add(k.text(x + 28, ry + 26, 'SET', 7, '#140c04', { backgroundColor: hx, padding: { x: 2, y: 0 }, fontStyle: 'bold', strokeThickness: 0 }).setOrigin(0.5, 1)); } }   // (director 27 Nov: the set must be easy to see — a coloured tag + SET on the icon)   // (◆ the set, in its colour — player request 26 Nov)
        c.add(k.fit(k.text(x + 44, ry + 15, [isGear(d) ? RARITY_NAMES[rr] : '', ...statLines(d, fakeInv(l.item)).slice(0, 2), (l.item.aff?.length ? `✦${l.item.aff.length} ค่าพิเศษ` : '')].filter(Boolean).join('  •  '), 6.8, '#c8b898'), W - 250));
        { const z = ui.add.zone(x + 14, ry, W - 230, 27).setOrigin(0).setInteractive({ useHandCursor: true }); z.on('pointerup', () => { sfx.click(); this.showItemInfo(fakeInv(l.item)); }); c.add(z); }   // (🔍 tap to look inside)
        c.add(k.fit(k.text(x + W - 200, ry + 8, l.seller, 7.5, '#9ad8ff'), 40, 0.8));   // (a long name ran into the price — director 15 Dec)
        c.add(k.text(x + W - 110, ry + 7, `💰 ${l.price.toLocaleString()}`, 9, '#ffd84a').setOrigin(1, 0));
        { const sure = this.mkSure?.id === l.id && Date.now() - this.mkSure.t < 5000;   // (player BaNaNa 2 Dec: "150k taken — I never pressed buy": one tap bought at once; now a 2nd tap confirms)
          c.add(k.button(x + W - 98, ry + 3, 78, 21, sure ? `ยืนยัน ${l.price.toLocaleString()}?` : 'ซื้อ', () => {
            if (!online) { bus.emit(EV.TOAST, 'ตัวอย่างตลาด — ซื้อขายกับผู้เล่นจริงได้เมื่อเชื่อมต่อเซิร์ฟ', '#ffd84a'); return; }
            if (this.mkSure?.id !== l.id || Date.now() - this.mkSure.t > 5000 || Date.now() - this.mkSure.t < 350) { this.mkSure = { id: l.id, t: Date.now() }; sfx.click(); bus.emit(EV.TOAST, `แตะอีกครั้งเพื่อยืนยันซื้อ ${itemDef(l.item.id).name} 💰${l.price.toLocaleString()}`, '#ffd84a'); this.rebuild(); return; }
            this.mkSure = null; this.marketBuy(l.id);
          }, { size: sure ? 7 : 8.5, color: sure ? 0x8a2a10 : 0x1f4a2a })); }
      });
      c.add(k.button(x + 14, y + H - 30, 30, 18, '◀', () => { this.mkPage = (this.mkPage + pages - 1) % pages; this.rebuild(); }, { size: 8 }));
      c.add(k.text(x + 60, y + H - 27, `${this.mkPage + 1}/${pages}  •  ${total} รายการ  •  ${online ? 'จากผู้เล่นจริง' : 'ตัวอย่างจากผู้เล่นจำลอง (ออฟไลน์)'}`, 7.5, online ? '#9fffb0' : '#c8b898'));
      c.add(k.button(x + 290, y + H - 30, 30, 18, '▶', () => { this.mkPage = (this.mkPage + 1) % pages; this.rebuild(); }, { size: 8 }));
      drop();
    } else if (this.mkTab === 'my') {
      // 🧾 my own history: sold (gold received), expired (back in the bag), called off — never who bought (director 13 Dec)
      const online = isOnline(), key = `m${this.mkPage}`;
      if (online && this.myKey !== key) { this.myKey = key; this.myLoaded = null; actServer('marketMine', { page: this.mkPage }).then(r => { if (this.myKey !== key) return; this.myLoaded = refused(r) ? { list: [], total: 0, sum: 0 } : r; if (this.cur === 'market') this.rebuild(); }); }
      const shown = this.myLoaded?.list ?? [], total = this.myLoaded?.total ?? 0, pages = Math.max(1, Math.ceil(total / 7));
      if (!online) c.add(k.text(x + W / 2, top + 110, 'ประวัติการขายดูได้เมื่อออนไลน์เท่านั้น', 10, '#8a7a60').setOrigin(0.5));
      else if (!this.myLoaded) c.add(k.text(x + W / 2, top + 110, 'กำลังโหลด...', 10, '#c8b898').setOrigin(0.5));
      else if (!shown.length) c.add(k.text(x + W / 2, top + 110, 'ยังไม่มีประวัติการขาย', 10, '#8a7a60').setOrigin(0.5));
      c.add(k.text(x + 16, top + 2, `💰 ได้จากตลาดรวม ${(this.myLoaded?.sum ?? 0).toLocaleString()}  •  ไม่แสดงชื่อคนซื้อ`, 8.5, '#ffd84a'));
      const when = (t: number) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
      shown.forEach((l, i) => {
        const ry = top + 24 + i * 30, d = itemDef(l.item.id), rr = l.item.rar ?? d.rarity;
        g.fillStyle(0x1a140e, 0.9).fillRoundedRect(x + 14, ry, W - 28, 27, 3).lineStyle(1, RARITY_COLORS[rr], 0.5).strokeRoundedRect(x + 14, ry, W - 28, 27, 3);
        c.add(this.ico(x + 28, ry + 13, `icon_${d.icon}`, 26));
        c.add(k.text(x + 44, ry + 3, `${d.name}${l.item.upg ? ' +' + l.item.upg : ''}${l.item.qty > 1 ? ' x' + l.item.qty : ''}`, 8.5, rcol(rr)));
        c.add(k.text(x + 44, ry + 15, `${tr('ตั้งราคา')} 💰 ${l.price.toLocaleString()}`, 7, '#c8b898'));
        const [lab, col] = l.status === 'sold' ? [`✅ ${tr('ขายได้')} ${when(l.at)}`, '#9fffb0'] : l.status === 'expired' ? [`⏰ ${tr('หมดเวลา — คืนเข้ากระเป๋า')} ${when(l.until)}`, '#ffb080'] : [`↩ ${tr('ยกเลิก — คืนเข้ากระเป๋า')}`, '#c8b898'];
        c.add(k.text(x + W - 150, ry + 8, lab, 7.5, col).setOrigin(1, 0));
        c.add(k.text(x + W - 22, ry + 7, l.status === 'sold' ? `+💰 ${l.got.toLocaleString()}` : '—', 9, l.status === 'sold' ? '#ffd84a' : '#8a7a60').setOrigin(1, 0));
      });
      c.add(k.button(x + 14, y + H - 30, 30, 18, '◀', () => { this.mkPage = (this.mkPage + pages - 1) % pages; this.rebuild(); }, { size: 8 }));
      c.add(k.text(x + 60, y + H - 27, `${this.mkPage + 1}/${pages}  •  ${total} ${tr('รายการ')}`, 8, '#c8b898'));
      c.add(k.button(x + 290, y + H - 30, 30, 18, '▶', () => { this.mkPage = (this.mkPage + 1) % pages; this.rebuild(); }, { size: 8 }));
    } else if (this.mkTab === 'hist') {
      // 📜 everything sold on the server, newest first — what sold, for how much, when (no buyer / seller names)
      const drop = this.mkFilters(c, x, top, W, false);
      const online = isOnline(), key = `h${this.mkType}/${this.mkRar}/${this.mkPage}`;
      if (online && this.mhKey !== key) { this.mhKey = key; this.mhLoaded = null; actServer('marketHistory', { type: this.mkType, rar: this.mkRar, rx: 1, page: this.mkPage }).then(r => { if (this.mhKey !== key) return; this.mhLoaded = refused(r) ? { list: [], total: 0 } : r; if (this.cur === 'market') this.rebuild(); }); }
      const shown = this.mhLoaded?.list ?? [], total = this.mhLoaded?.total ?? 0, pages = Math.max(1, Math.ceil(total / 7));
      if (!online) c.add(k.text(x + W / 2, top + 110, 'ประวัติการขายดูได้เมื่อออนไลน์เท่านั้น', 10, '#8a7a60').setOrigin(0.5));
      else if (!this.mhLoaded) c.add(k.text(x + W / 2, top + 110, 'กำลังโหลด...', 10, '#c8b898').setOrigin(0.5));
      else if (!shown.length) c.add(k.text(x + W / 2, top + 110, 'ยังไม่มีการซื้อขายประเภทนี้', 10, '#8a7a60').setOrigin(0.5));
      const ago = (t: number) => { const m = Math.max(0, Math.floor((Date.now() - t) / 60000)); return m < 1 ? 'เมื่อกี้' : m < 60 ? `${m} นาทีที่แล้ว` : m < 1440 ? `${Math.floor(m / 60)} ชม.ที่แล้ว` : `${Math.floor(m / 1440)} วันที่แล้ว`; };
      shown.forEach((l, i) => {
        const ry = top + 24 + i * 30, d = itemDef(l.item.id), rr = l.item.rar ?? d.rarity;
        g.fillStyle(0x1a140e, 0.9).fillRoundedRect(x + 14, ry, W - 28, 27, 3).lineStyle(1, RARITY_COLORS[rr], 0.5).strokeRoundedRect(x + 14, ry, W - 28, 27, 3);
        c.add(this.ico(x + 28, ry + 13, `icon_${d.icon}`, 26));
        { const nt = k.text(x + 44, ry + 3, `${d.name}${l.item.upg ? ' +' + l.item.upg : ''}${l.item.qty > 1 ? ' x' + l.item.qty : ''}`, 8.5, rcol(rr)); k.fit(nt, W - 250); c.add(nt); const st = l.item.set ? SETS[l.item.set] : undefined; if (st) { const hx = '#' + st.col.toString(16).padStart(6, '0'); c.add(k.text(x + 50 + nt.displayWidth, ry + 2, `🛡 เซ็ต ${st.name}`, 8, '#140c04', { backgroundColor: hx, padding: { x: 4, y: 1 }, fontStyle: 'bold', strokeThickness: 0 })); c.add(k.text(x + 28, ry + 26, 'SET', 7, '#140c04', { backgroundColor: hx, padding: { x: 2, y: 0 }, fontStyle: 'bold', strokeThickness: 0 }).setOrigin(0.5, 1)); } }   // (director 27 Nov: the set must be easy to see — a coloured tag + SET on the icon)   // (◆ the set, in its colour — player request 26 Nov)
        c.add(k.fit(k.text(x + 44, ry + 15, [isGear(d) ? RARITY_NAMES[rr] : '', ...statLines(d, fakeInv(l.item)).slice(0, 2), (l.item.aff?.length ? `✦${l.item.aff.length} ค่าพิเศษ` : '')].filter(Boolean).join('  •  '), 6.8, '#c8b898'), W - 250));
        c.add(k.text(x + W - 150, ry + 8, ago(l.at), 7.5, '#9ad8ff').setOrigin(1, 0));
        c.add(k.text(x + W - 22, ry + 3, `💰 ${l.price.toLocaleString()}`, 9, '#ffd84a').setOrigin(1, 0));
        if (l.item.qty > 1) c.add(k.text(x + W - 22, ry + 15, `(${Math.round(l.price / l.item.qty).toLocaleString()}/ชิ้น)`, 6.8, '#c8b898').setOrigin(1, 0));
      });
      c.add(k.button(x + 14, y + H - 30, 30, 18, '◀', () => { this.mkPage = (this.mkPage + pages - 1) % pages; this.rebuild(); }, { size: 8 }));
      c.add(k.text(x + 60, y + H - 27, `${this.mkPage + 1}/${pages}  •  ขายไปแล้ว ${total} รายการ (ทั้งเซิร์ฟ)`, 8, '#c8b898'));
      c.add(k.button(x + 290, y + H - 30, 30, 18, '▶', () => { this.mkPage = (this.mkPage + 1) % pages; this.rebuild(); }, { size: 8 }));
      drop();
    } else if (this.mkTab === 'sell') {
      const cols = 7, cs = 30;
      // (player report 23 Nov: a dropped staff could not be listed — only the first 35 bag items were shown, with no pages)
      const sellable = s.inventory.filter(it => !isEquipped(s, it.uid) && itemDef(it.id).pick === undefined && !itemDef(it.id).bound), per = 35, pages = Math.max(1, Math.ceil(sellable.length / per));
      this.mkSellPage = Math.min(this.mkSellPage, pages - 1);
      if (pages > 1) {
        const py = top + 5 * (cs + 3) + 4, pw = cols * (cs + 3) - 3;
        c.add(k.button(x + 14, py, 40, 20, '◀', () => { this.mkSellPage = (this.mkSellPage + pages - 1) % pages; this.rebuild(); }, { size: 9 }));
        c.add(k.text(x + 14 + pw / 2, py + 10, `หน้า ${this.mkSellPage + 1}/${pages}`, 8.5, '#e8dcc0').setOrigin(0.5));
        c.add(k.button(x + 14 + pw - 40, py, 40, 20, '▶', () => { this.mkSellPage = (this.mkSellPage + 1) % pages; this.rebuild(); }, { size: 9 }));
      }
      sellable.slice(this.mkSellPage * per, this.mkSellPage * per + per).forEach((it, i) => {
        const d = itemDef(it.id), cx = x + 14 + (i % cols) * (cs + 3), cy = top + Math.floor(i / cols) * (cs + 3);
        k.iconSlot(g, cx, cy, cs, RARITY_COLORS[rarOf(it)], it.uid === this.selUid, it.set === 'divine');
        c.add(this.ico(cx + cs / 2, cy + cs / 2, `icon_${d.icon}`, cs));
        if (it.qty > 1) c.add(k.text(cx + cs - 2, cy + cs - 1, String(it.qty), 7.5, '#ffffff').setOrigin(1, 1));
        const z = ui.add.zone(cx, cy, cs, cs).setOrigin(0).setInteractive();
        z.on('pointerup', () => { sfx.click(); this.selUid = it.uid; this.mkPrice = suggestPrice(it) * it.qty; this.rebuild(); });
        c.add(z);
      });
      const dx = x + 14 + cols * (cs + 3) + 8, dw = x + W - 14 - dx;
      g.fillStyle(0x0a0705, 0.6).fillRoundedRect(dx, top, dw, H - 76, 4);
      const it = s.inventory.find(i => i.uid === this.selUid);
      if (!it) c.add(k.text(dx + dw / 2, top + 100, 'เลือกของที่จะลงขาย\n(ของที่ใส่อยู่ลงขายไม่ได้)', 9, '#8a7a60', { align: 'center' }).setOrigin(0.5));
      else {
        const d = itemDef(it.id), rr = rarOf(it);
        c.add(this.ico(dx + 22, top + 22, `icon_${d.icon}`, 32));
        c.add(k.text(dx + 44, top + 8, `${d.name}${it.upg ? ' +' + it.upg : ''} x${it.qty}`, 9.5, rcol(rr)));
        c.add(k.text(dx + 44, top + 24, isGear(d) ? RARITY_NAMES[rr] : d.desc, 7.5, rcol(rr), { wordWrap: { width: dw - 130 } }));
        c.add(k.button(dx + dw - 80, top + 6, 74, 20, '🔍 ดูค่า', () => { sfx.click(); this.showItemInfo(it); }, { size: 8, color: 0x2a3a5a }));
        { // 📜 what this item really sold for on the server this week (helps setting a price)
          const h = this.mhItem[it.id];
          if (h === undefined && isOnline()) { this.mhItem[it.id] = 'loading'; actServer('marketHistory', { id: it.id }).then(r => { this.mhItem[it.id] = refused(r) || !r.week ? null : r.week; if (this.cur === 'market') this.rebuild(); }); }
          const txt = h === 'loading' || h === undefined ? (isOnline() ? 'ราคาขายจริง: กำลังโหลด...' : '') : !h || !h.n ? 'ราคาขายจริง 7 วัน: ยังไม่มีคนขาย' : `ราคาขายจริง 7 วัน: เฉลี่ย ${h.avg.toLocaleString()}/ชิ้น (${h.lo.toLocaleString()}–${h.hi.toLocaleString()}, ${h.n} ครั้ง)`;
          if (txt) c.add(k.text(dx + 10, top + 46, txt, 7, '#9ad8ff', { wordWrap: { width: dw - 20 } }));
        }
        const fee = feeOf(this.mkPrice);
        c.add(k.text(dx + dw / 2, top + 62, `ราคาตั้งขาย`, 8, '#c8b898').setOrigin(0.5, 0));
        c.add(k.text(dx + dw / 2, top + 76, `💰 ${this.mkPrice.toLocaleString()}`, 16, '#ffd84a', { fontStyle: 'bold' }).setOrigin(0.5, 0));
        const pr = priceRange(it, it.qty);   // (30% .. 5x the fair price — anti gold-laundering)
        const step = (f: number) => () => { this.mkPrice = Math.max(pr.min, Math.min(pr.max, Math.round(this.mkPrice * f))); this.rebuild(); };
        [['-50%', 0.5], ['-10%', 0.9], ['+10%', 1.1], ['x2', 2]].forEach(([l, f], i) => c.add(k.button(dx + 8 + i * ((dw - 16) / 4), top + 104, (dw - 16) / 4 - 4, 20, l as string, step(f as number), { size: 8.5 })));
        c.add(k.text(dx + 10, top + 134, `ราคาแนะนำ ${(suggestPrice(it) * it.qty).toLocaleString()}  •  NPC รับซื้อ ${(sellPrice(it) * it.qty).toLocaleString()}\nภาษีตลาด 8%: -${fee.toLocaleString()}  →  ได้รับ ${(this.mkPrice - fee).toLocaleString()} 💰\nขึ้นขาย ${LISTING_HOURS} ชม. ไม่มีคนซื้อ = คืนของ\nราคา ${pr.min.toLocaleString()}–${pr.max.toLocaleString()} • วันนี้ลงแล้ว ${listedToday(s)}/${DAILY_LISTINGS}`, 7.5, '#e8dcc0', { lineSpacing: 3 }));
        const away = !!(this.ui as unknown as { td?: { stageN: number } }).td?.stageN && !vipActive(s);   // out of the village: VIP only
        if (away) c.add(k.text(dx + dw / 2, top + H - 124, '👑 ลงขายนอกหมู่บ้านได้เฉพาะ VIP', 8, '#ffd84a').setOrigin(0.5, 0));
        c.add(k.button(dx + 8, top + H - 108, dw - 16, 24, away ? 'กลับหมู่บ้านเพื่อลงขาย' : `ลงขาย (${myListings(s).length}/${MAX_LISTINGS})`, () => {
          const r = act('marketList', { uid: it.uid, qty: it.qty, price: this.mkPrice });
          if (r === 'away') { sfx.error(); bus.emit(EV.TOAST, '👑 ลงขายนอกหมู่บ้านได้เฉพาะ VIP — กลับหมู่บ้านก่อน', '#ffd84a'); return; }
          if (r === 'stake') { sfx.error(); bus.emit(EV.TOAST, '🩸 ของที่ได้จากดินแดนไร้กฎรอบนี้ ลงขายได้หลังเดินออกจากแมพ', '#ff8a6a'); return; }
          if (typeof r === 'string') { sfx.error(); bus.emit(EV.TOAST, { equipped: 'ถอดก่อนจึงจะลงขายได้', missing: 'ไม่พบของ', full: 'ลงขายได้สูงสุด 10 รายการ', price: 'ราคาต้องอยู่ระหว่าง 30% ถึง 5 เท่าของราคาแนะนำ', daily: `วันนี้ลงขายครบ ${DAILY_LISTINGS} ชิ้นแล้ว` }[r], '#ff8a6a'); return; }
          sfx.coin(); bus.emit(EV.TOAST, `ลงขาย ${d.name} ราคา ${this.mkPrice.toLocaleString()} 💰 แล้ว`, '#9fffb0'); this.selUid = null; saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
        }, { size: 9.5, color: 0x1f4a2a, disabled: away }));
      }
    } else {
      const mine = myListings(s);
      if (!mine.length) c.add(k.text(x + W / 2, top + 100, 'ยังไม่มีของที่ลงขาย', 10, '#8a7a60').setOrigin(0.5));
      mine.forEach((l, i) => {
        const ry = top + i * 26, d = itemDef(l.item.id), rr = l.item.rar ?? d.rarity, left = l.until - Date.now();
        g.fillStyle(0x1a140e, 0.9).fillRoundedRect(x + 14, ry, W - 28, 23, 3);
        c.add(this.ico(x + 26, ry + 11, `icon_${d.icon}`, 22));
        c.add(k.text(x + 42, ry + 6, `${d.name}${l.item.upg ? ' +' + l.item.upg : ''}${l.item.qty > 1 ? ' x' + l.item.qty : ''}`, 8.5, rcol(rr)));
        c.add(k.text(x + W - 260, ry + 6, left > 0 ? `เหลือ ${Math.floor(left / 3600000)} ชม. • รอผู้ซื้อ (เมื่อออนไลน์)` : 'หมดเวลา', 7.5, '#c8b898'));
        c.add(k.text(x + W - 100, ry + 5, `💰 ${l.price.toLocaleString()}`, 9, '#ffd84a').setOrigin(1, 0));
        c.add(k.button(x + W - 90, ry + 2, 70, 19, 'ยกเลิก', () => { const done = (ok: boolean) => { if (ok) bus.emit(EV.TOAST, 'คืนของเข้ากระเป๋าแล้ว', '#9fffb0'); else bus.emit(EV.TOAST, isOnline() ? 'ขายไปแล้ว / กระเป๋าเต็ม' : 'กระเป๋าเต็ม', '#ff8a6a'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); }; if (isOnline()) actServer('marketCancel', { id: l.id }).then(r => { if (refused(r) && (r.refused === 'offline' || r.refused === 'timeout')) { bus.emit(EV.TOAST, r.refused === 'offline' ? NET_TRY : NET_SLOW, '#ff8a6a'); return; } done(r === true); }); else done(act('marketCancel', { id: l.id }) === true); }, { size: 8, color: 0x5a1a1a }));
      });
    }
  }

  // ---------------- POTION SETTINGS (the ⚙ beside the potion buttons) ----------------
  buildPotion(c: Phaser.GameObjects.Container) {
    const s = S(), k = this.k, p = potOf(s);
    const W = Math.min(460, this.ui.VW - 20), H = this.potTab === 'auto' ? 356 : this.potTab === 'buff' ? 300 : 372, vip = vipActive(s);
    const { x, y, g } = this.window(c, W, H, this.potTab === 'auto' ? '⚔ ตั้งค่าออโต้' : this.potTab === 'buff' ? '🧪 ยาบัฟอัตโนมัติ' : '⚗ ตั้งค่าการใช้ยา');
    const set = (ch: Partial<PotSet>) => { sfx.click(); setPot(s, ch); saveGame(s); this.rebuild(); };
    const lx = x + 16, bx = x + 176, bw = (W - 176 - 16 - 3 * 4) / 4;
    ([['pot', '⚗ ยา'], ['buff', '🧪 ยาบัฟ'], ['auto', '⚔ ออโต้']] as const).forEach(([t, nm], j) => c.add(k.button(x + 14 + j * 94, y + 28, 90, 20, nm, () => { sfx.click(); this.potTab = t; this.rebuild(); }, { size: 9, color: this.potTab === t ? 0x6a4a10 : 0x2a1d12 })));
    const row = (i: number, label: string, opts: [string, boolean, () => void][], dim = false) => {
      const ry = y + 58 + i * 30;
      g.fillStyle(0x0a0705, 0.45).fillRoundedRect(x + 10, ry - 3, W - 20, 26, 4);
      c.add(k.text(lx, ry + 4, label, 9, dim ? '#7a6a58' : '#f3e6c4'));
      const w = opts.length === 2 ? bw * 2 + 4 : bw;
      opts.forEach(([t, on, cb], j) => c.add(k.button(bx + j * (w + 4), ry, w, 20, t, cb, { size: 8.5, color: on ? 0x1f5a2a : 0x3a3a3a, disabled: dim })));
    };
    if (this.potTab === 'buff') {   // 🧪 (Hizeds 3 Dec) a tonic and an elixir drunk by themselves when their buff runs out
      const grid = (y0: number, title: string, ids: string[], cur: string, key: 'bBuff' | 'bElix') => {
        c.add(k.text(lx, y0, title, 9, '#ffe7a0'));
        const all = ['', ...ids], cols = 4, bw2 = (W - 32 - (cols - 1) * 4) / cols;
        all.forEach((id, j) => {
          const n = id ? countItem(s, id) : 0, bxx = x + 16 + (j % cols) * (bw2 + 4), byy = y0 + 16 + Math.floor(j / cols) * 24;
          c.add(k.button(bxx, byy, bw2, 20, id ? `${itemDef(id).name} x${n}` : '❌ ปิด', () => set({ [key]: id } as Partial<PotSet>), { size: 7, color: cur === id ? 0x1f5a2a : n ? 0x3a3a3a : 0x241c16 }));
        });
        return y0 + 16 + Math.ceil(all.length / cols) * 24;
      };
      const y1 = grid(y + 56, '🧪 ยาบัฟ (ช่องยา / อาหาร)', AUTO_TONICS, p.bBuff, 'bBuff');
      grid(y1 + 8, '⚗ ยาแปรธาตุ (ช่องยาเทพ)', AUTO_ELIXIRS, p.bElix, 'bElix');
      c.add(k.text(x + W / 2, y + H - 46, 'บัฟในช่องหมดเมื่อไหร่ ดื่มให้เองทันที • เฉพาะตอนอยู่ในแมพ • ใช้ยาที่มีในกระเป๋าเท่านั้น (ไม่ซื้อให้)\n⚠ ไม่ทับบัฟ / อาหารที่ยังไม่หมด • ยาเทพแพง หมดเร็ว — เลือกให้ดี', 7.5, '#c8b898', { align: 'center', wordWrap: { width: W - 24 } }).setOrigin(0.5, 0));
      return;
    }
    if (this.potTab === 'auto') {   // ⚔ MMO-style AUTO (player feedback 14 Nov) — VIP only (director)
      type O = [string, boolean, () => void];
      const rowA = (i: number, label: string, opts: O[]) => {
        const ry = y + 56 + i * 21, n = opts.length, ow = (W - 176 - 16 - (n - 1) * 4) / n;   // (21 a row: 12 rows since the elite one — the window stays the same height)
        g.fillStyle(0x0a0705, 0.45).fillRoundedRect(x + 10, ry - 2, W - 20, 20, 4);
        c.add(k.text(lx, ry + 3, label, 8.5, vip ? '#f3e6c4' : '#7a6a58'));
        opts.forEach(([t, on, cb], j) => c.add(k.button(bx + j * (ow + 4), ry, ow, 18, t, cb, { size: 8, color: on ? 0x1f5a2a : 0x3a3a3a, disabled: !vip })));
      };
      const pick = <V,>(key: keyof PotSet, list: [V, string][]): O[] => list.map(([v, t]) => [t, (p as unknown as Record<string, unknown>)[key] === v, () => set({ [key]: v } as Partial<PotSet>)]);
      rowA(0, '📏 รัศมีล่ามอน', RANGE_STEPS.map(v => [v ? `${v}` : 'ทั้งแมพ', p.aRange === v, () => set({ aRange: v })] as O));
      rowA(1, '🎯 เลือกเป้าหมาย', pick('aPick', [['near', 'ใกล้สุด'], ['weak', 'เลือดน้อยสุด'], ['strong', 'ตัวถึกสุด']]));
      rowA(2, '👹 บอส', pick('aBoss', [['all', 'ตีปกติ'], ['first', 'ตีก่อน'], ['skip', 'ไม่ตี']]));
      rowA(3, '⭐ มอนเอลีท', pick('aElite', [['all', 'ตีปกติ'], ['first', 'ตีก่อน'], ['skip', 'ไม่ตี']]));   // (Hizeds 29 Nov: apart from bosses)
      rowA(4, '🤝 มอนที่คนอื่นตีอยู่', pick('aKs', [[true, 'ไม่แย่ง'], [false, 'ตีด้วย']]));
      rowA(5, '✨ สกิลที่ให้ใช้', [0, 1, 2, 3].map(i => [`${p.aSk[i] !== false ? '☑' : '☐'} ช่อง ${i + 1}`, p.aSk[i] !== false, () => { const a = [0, 1, 2, 3].map(k => p.aSk[k] !== false); a[i] = !a[i]; set({ aSk: a }); }] as O));
      rowA(6, '⏱ ใช้สกิลโจมตีเมื่อ', pick('aSkWhen', [['always', 'ตลอด'], ['boss', 'เจอบอส'], ['pack', 'มอน ≥3']]));
      rowA(7, '💧 เก็บ MP ไว้อย่างน้อย', MP_KEEP.map(v => [v ? `${v}%` : 'ไม่เก็บ', p.aMp === v, () => set({ aMp: v })] as O));
      rowA(8, '💰 เดินไปเก็บของที่ตก', pick('aLoot', [[true, 'เก็บ'], [false, 'ไม่เก็บ']]));
      rowA(9, '🧪 ยา HP หมด', pick('aNoPot', [['fight', 'สู้ต่อ'], ['home', 'เดินกลับบ้าน']]));
      rowA(10, '🎒 กระเป๋าเต็ม', pick('aBag', [['fight', 'สู้ต่อ'], ['stop', 'หยุดออโต้'], ['home', 'เดินกลับบ้าน']]));
      rowA(11, '▶ ตายแล้วกลับไปฟาร์ม', pick('aRes', [['down', 'แมพต่ำลง 1'], ['same', 'แมพเดิม'], ['off', 'ไม่กลับ']]));
      c.add(k.text(x + W / 2, y + 308, vip ? 'รัศมีนับจากจุดที่กดเปิด AUTO (มีวงบนพื้น) • มอนในวงหมด ฮีโร่กลับไปรอกลางวง • มีผลทันที' : '🔒 ตั้งค่าออโต้ละเอียด เฉพาะ VIP — ผู้เล่นทั่วไปใช้ออโต้แบบพื้นฐาน', 7.5, vip ? '#c8b898' : '#ffd84a', { align: 'center' }).setOrigin(0.5, 0));
      c.add(k.button(x + W / 2 - 90, y + 324, 180, 22, '📦 ตั้งค่าเลือกเก็บของ', () => { sfx.click(); this.open('lootopt'); }, { size: 8.5, color: 0x3a2a08 }));
      return;
    }
    row(0, '❤ ดื่มยา HP อัตโนมัติ', [['เปิด', p.auto, () => set({ auto: true })], ['ปิด', !p.auto, () => set({ auto: false })]]);
    row(1, 'ดื่มเมื่อ HP ต่ำกว่า', HP_STEPS.map(v => [`${v}%`, p.hp === v, () => set({ hp: v })] as [string, boolean, () => void]), !p.auto);
    row(2, 'ใช้ยาขวดไหนก่อน (HP + MP)', [['ยาใหญ่ก่อน', p.big, () => set({ big: true })], ['ยาเล็กก่อน', !p.big, () => set({ big: false })]]);
    row(3, '💧 ดื่มยา MP อัตโนมัติ', [['เปิด', p.mpAuto, () => set({ mpAuto: true })], ['ปิด', !p.mpAuto, () => set({ mpAuto: false })]], !p.auto);
    row(4, 'ดื่มเมื่อ MP ต่ำกว่า', MP_STEPS.map(v => [`${v}%`, p.mp === v, () => set({ mp: v })] as [string, boolean, () => void]), !p.auto || !p.mpAuto);
    // VIP: buy potions here, away from the shop — and whether the system buys one by itself when out
    const vy = y + 210;
    g.fillStyle(vip ? 0x3a2a08 : 0x1a1612, 0.6).fillRoundedRect(x + 10, vy - 4, W - 20, 64, 5).lineStyle(1, vip ? 0xd9b45a : 0x4a3a2a, 1).strokeRoundedRect(x + 10, vy - 4, W - 20, 64, 5);
    c.add(k.text(lx, vy + 2, vip ? '👑 VIP: ยาหมดให้ระบบซื้อให้เอง' : '👑 VIP เท่านั้น: ซื้อยาได้ทุกที่ ไม่ต้องกลับบ้าน', 9, vip ? '#ffe7a0' : '#8a7a60'));
    if (vip) [['ซื้อให้เอง', p.vipAuto, () => set({ vipAuto: true })], ['ฉันซื้อเอง', !p.vipAuto, () => set({ vipAuto: false })]].forEach(([t, on, cb], j) =>
      c.add(k.button(bx + j * (bw * 2 + 8), vy - 1, bw * 2 + 4, 20, t as string, cb as () => void, { size: 8.5, color: on ? 0x1f5a2a : 0x3a3a3a })));
    const buys: [string, string, number][] = [['hp_potion', '❤ เล็ก', 5], ['hp_potion', '❤ เล็ก', 20], ['hp_potion_l', '❤ ใหญ่', 5], ['hp_potion_x', '❤ ด่วน', 3], ['mp_potion', '💧 MP', 5], ['mp_potion_l', '💧 ใหญ่', 5]];
    const pw = (W - 32 - 5 * 6) / 6;
    buys.forEach(([id, nm, q], j) => {
      const cost = itemDef(id).price * q;
      c.add(k.button(x + 16 + j * (pw + 6), vy + 26, pw, 26, `${nm} x${q}  💰${cost}`, () => {
        const r = act('vipBuyPotion', { id, qty: q });
        if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'gold' ? 'ทองไม่พอ' : r.refused === 'bag' ? 'กระเป๋าเต็ม' : r.refused === 'cap' ? 'วันนี้ร้านขายยานี้ครบแล้ว — หาซื้อในตลาด หรือปรุงที่ครัว' : 'เฉพาะ VIP', '#ff8a6a'); return; }
        sfx.coin(); bus.emit(EV.TOAST, `ซื้อ ${itemDef(id).name} x${q} แล้ว (-${cost}💰)`, '#9fffb0'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
      }, { size: 8, color: 0x2a4a5a, disabled: !vip || s.gold < cost }));
    });
    { // ✦ (director 4 Dec "how do I know which potion it uses?") what each form drinks, with how many are in the bag
      const god = potGodForm(s), py = y + 280;
      g.fillStyle(0x1a1410, 0.7).fillRoundedRect(x + 10, py - 3, W - 20, 40, 5);
      g.lineStyle(1.5, god ? 0x5a4a30 : 0x9fd89f, 1).strokeRoundedRect(x + 12, py - 1, W - 24, 17, 4);
      g.lineStyle(1.5, god ? 0xffd84a : 0x5a4a30, 1).strokeRoundedRect(x + 12, py + 18, W - 24, 17, 4);
      c.add(k.text(x + 18, py + 2, `${god ? '' : '▶ '}${tr('ร่างปกติ ใช้ยาปกติ')}:  ❤ ${tr('ด่วน')} ${potN(s, 'hp_potion_x')} • ${tr('ใหญ่')} ${potN(s, 'hp_potion_l')} • ${tr('เล็ก')} ${potN(s, 'hp_potion')}   💧 ${tr('ใหญ่')} ${potN(s, 'mp_potion_l')} • ${tr('เล็ก')} ${potN(s, 'mp_potion')}`, 8, god ? '#a09070' : '#c8ffc8'));
      c.add(k.text(x + 18, py + 21, `${god ? '▶ ' : ''}${tr('✦ ร่างเทพ ใช้ยาเทพก่อน')}:  ❤ ${potN(s, 'hp_potion_g')}   💧 ${potN(s, 'mp_potion_g')}   ${tr('(หมดแล้วใช้ยาปกติ • ซื้อที่ร้านค้า หรืออัปจากยาเก่า)')}`, 8, god ? '#ffe680' : '#a09070'));
    }
    c.add(k.text(x + W / 2, y + H - 44, `💰 ${s.gold.toLocaleString()}`, 8, '#ffd8a0').setOrigin(0.5, 0));
    c.add(k.text(x + W / 2, y + H - 30, 'ใช้ได้ทั้งตอนเปิดและปิด AUTO • กดปุ่มยาข้างสกิลเพื่อดื่มเองได้ทุกเมื่อ', 7.5, '#c8b898').setOrigin(0.5, 0));
  }

  // ---------------- DEEPWILD AUTO FARM (AUTO in the Deepwild) ----------------
  buildFarm(c: Phaser.GameObjects.Container) {
    const s = S(), k = this.k, goal = farmGoal(s);
    const W = Math.min(460, this.ui.VW - 20), H = 238;
    const { x, y, g } = this.window(c, W, H, '👑 ฟาร์มทรัพยากรออโต้ (VIP)');
    c.add(k.text(x + W / 2, y + 30, 'เลือกว่าจะเก็บอะไร เท่าไร แล้วกดเริ่ม — ครบแล้วหยุดเอง • ∞ = เก็บจนแรงหมด / คลังเต็ม', 8.5, '#c8b898').setOrigin(0.5, 0));
    const bx = x + 118, bw = (W - 118 - 16 - (FARM_STEPS.length - 1) * 4) / FARM_STEPS.length;
    FARM_KEYS.forEach((key, i) => {
      const ry = y + 50 + i * 30, have = key === 'ore' ? '' : `มี ${s.res[key].toLocaleString()}`;
      g.fillStyle(0x0a0705, 0.45).fillRoundedRect(x + 10, ry - 3, W - 20, 26, 4);
      c.add(k.text(x + 18, ry + 1, FARM_NAMES[key], 10, '#f3e6c4'));
      if (have) c.add(k.text(x + 18, ry + 13, have, 7, '#9a8a70'));
      FARM_STEPS.forEach((v, j) => c.add(k.button(bx + j * (bw + 4), ry, bw, 20, v ? farmAmt(v) : 'ไม่เอา', () => { sfx.click(); setFarmGoal(s, { [key]: v }); saveGame(s); this.rebuild(); }, { size: 8.5, color: goal[key] === v ? 0x1f5a2a : 0x3a3a3a })));
    });
    const en = energyLeft(s);
    c.add(k.text(x + W / 2, y + H - 52, `⚡ แรงวันนี้เหลือ ${en}  •  แร่ต้องมีเลเวลถึงเหมืองนั้น  •  ขยับเองเมื่อไหร่ก็ควบคุมได้ทันที`, 7.5, '#ffd8a0').setOrigin(0.5, 0));
    c.add(k.button(x + W / 2 - 90, y + H - 34, 180, 26, '▶ เริ่มฟาร์มออโต้', () => { this.close(); (this.ui as unknown as { td: { startFarm(): void } }).td.startFarm(); }, { size: 11, color: 0x1f4a2a, disabled: farmDone(goal) || en <= 0 || !vipActive(s) }));
  }

  // ---------------- STAGE SELECT ----------------
  // A compact card carousel (director: the old full-screen grid was too big): the chosen map sits in the middle, larger
  // and lit, its neighbours shrink and fade to the sides. ◀ ▶ or a swipe moves one map; the land pills jump between lands.
  stSel = 0; stDir = 0;
  buildStages(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    // maps unlock by hero level; the 'recommended' map is the highest one the hero can enter
    const all = !!(s as unknown as { tdUnlockAll?: boolean }).tdUnlockAll;
    const canEnter = (st: (typeof STAGES)[number]) => all || s.level >= st.req;
    const best = [...STAGES].reverse().find(canEnter)?.n ?? 1;
    // roaming bosses alive now (the server's list; no boss pictures any more — director: they come at random)
    const wb = new Map((stageBosses.list ?? []).map(b => [b.n, b]));
    if (Date.now() - stageBosses.at > 20000) { stageBosses.at = Date.now(); fetch(SERVER + '/bosses').then(r => r.json()).then((j: { list: { n: number; name: string; left: number }[] }) => { stageBosses.list = j.list; if (this.cur === 'stages') this.rebuild(); }).catch(() => undefined); }
    if (this.stSel < 1 || this.stSel > STAGES.length) this.stSel = best;
    const COL = [0x2e5a3a, 0x4a3a6a, 0x7a3a1a, 0x3a5a7a, 0x3a3a40], HI = ['#9fe0a0', '#c8a8ff', '#ffb080', '#a8d8ff', '#c8c8d0'];
    const sel = STAGES[this.stSel - 1], li = Math.floor((sel.n - 1) / 10), L = LANDS[li];
    const W = Math.min(600, ui.VW - 20), H = 236;
    const { x, y, g } = this.window(c, W, H, 'เลือกแผนที่');
    // this land's monsters + boss, and the next land's, load on demand (card portraits)
    const near = [li, Math.min(LANDS.length - 1, li + 1), Math.max(0, li - 1)].flatMap(i => LANDS[i].mobs.map(m => m.key));
    loadIdle(ui, [...new Set(near)], () => { if (this.cur === 'stages') this.rebuild(); });
    const go = (n: number) => { sfx.click(); this.close(); (ui as unknown as { enterStage?: (n: number) => void }).enterStage?.(n); };
    const step = (d: number) => { const n = Math.max(1, Math.min(STAGES.length, this.stSel + d)); if (n === this.stSel) return; sfx.click(); this.stDir = d; this.stSel = n; this.rebuild(); };

    // top row: the Deepwild and the daily dungeon on the left, the five lands as pills on the right
    const ty = y + 28;
    // (director 15 Dec: buttons laid one after another — the tower and Fallen Heaven were drawn on the same spot)
    const pw = 22, px0 = x + W - 14 - LANDS.length * (pw + 5);
    let cx = x + 12; const nx = (w: number) => { const at = cx; cx += w + 4; return at; };
    c.add(k.button(nx(92), ty, 92, 20, '🌿 ป่าดงดิบ', () => go(WILD), { size: 8.5, color: 0x1f5a2a }));
    { const di = act('dungeonInfo', {}); c.add(k.button(nx(104), ty, 104, 20, `⚔ ดันเจี้ยน ${di.max - di.used}/${di.max}`, () => this.open('dungeon'), { size: 8.5, color: 0x6a2a10 })); }
    if (!PVP_GATE.closed) { const br = brRound(), lob = br?.phase === 'lobby'; c.add(k.button(nx(96), ty, 96, 20, lob ? '⚔ สมรภูมิทีม' : br ? `⚔ รอบหน้า ${Math.ceil(brNext() / 60000)} น.` : `⚔ PvP ${PVP_HOURS.map(([a]) => a + ':00').join('/')}`, () => go(PVP), { size: 8.5, color: lob ? 0x8a1a1a : 0x3a2a2a })); }   // (⚔ the battlefield: Lv40+, open hours, entry fee — systems/pvp.ts)
    c.add(k.button(nx(84), ty, 84, 20, '🗼 หอคอย', () => { sfx.click(); this.open('tower'); }, { size: 8.5, color: 0x3a2a6a }));   // 🗼 (director 27 Nov)
    // 🪽 Fallen Heaven (director 22 Nov): one big map for the whole server, any level, Lv110 monsters, a boss every 10 minutes
    { const row = cx + 110 <= px0 - 4, hx = row ? nx(110) : x + W - 14 - 110; c.add(k.button(hx, row ? ty : y + 50, 110, 20, '🪽 เทวาล่มสลาย', () => go(HEAVEN), { size: 8.5, color: 0x4a2a7a })); }
    LANDS.forEach((_, i) => {
      const open = canEnter(STAGES[i * 10]), on = i === li, px = px0 + i * (pw + 5);
      g.fillStyle(open ? COL[i] : 0x1a1612, on ? 1 : 0.6).fillRoundedRect(px, ty + 2, pw, 16, 8);
      if (on) g.lineStyle(2, 0xffd84a, 1).strokeRoundedRect(px, ty + 2, pw, 16, 8);
      c.add(k.text(px + pw / 2, ty + 4, open ? String(i + 1) : '🔒', 8, open ? '#ffffff' : '#6a6050').setOrigin(0.5, 0));
      const z = ui.add.zone(px, ty, pw, 20).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { const target = i === Math.floor((best - 1) / 10) ? best : i * 10 + 1; step(target - this.stSel); });
      c.add(z);
    });
    // the land's name over the cards
    c.add(k.text(x + W / 2, y + 54, `${L.name}`, 11, HI[li], { fontStyle: 'bold' }).setOrigin(0.5, 0));
    c.add(k.text(x + W / 2, y + 69, `มอน Lv${STAGES[li * 10].level}-${STAGES[li * 10 + 9].level}  •  I – X`, 7.5, '#c8b898').setOrigin(0.5, 0));

    // the carousel
    const cy = y + 140, slots = W >= 520 ? 2 : 1, gap = 8;
    const card = (st: (typeof STAGES)[number], off: number) => {
      const big = off === 0, cw = big ? 92 : 74 - (Math.abs(off) - 1) * 8, ch = big ? 104 : 84 - (Math.abs(off) - 1) * 10;
      const open = canEnter(st), stL = LANDS[Math.floor((st.n - 1) / 10)], lc = COL[Math.floor((st.n - 1) / 10)];
      const ox = off === 0 ? 0 : Math.sign(off) * (46 + gap + 37 + (Math.abs(off) - 1) * (74 + gap - 4));
      const box = ui.add.container(x + W / 2 + ox, cy); box.setAlpha(big ? 1 : Math.abs(off) === 1 ? 0.78 : 0.45);
      const cg = ui.add.graphics();
      cg.fillStyle(0x000000, 0.35).fillRoundedRect(-cw / 2 + 3, -ch / 2 + 4, cw, ch, 8);                    // drop shadow
      const rb = wb.get(st.n);   // a roaming boss is on this map right now
      cg.fillStyle(open ? (rb ? 0x4a1a14 : lc) : 0x15120e, 1).fillRoundedRect(-cw / 2, -ch / 2, cw, ch, 8);
      cg.fillStyle(0xffffff, open ? 0.08 : 0.03).fillRoundedRect(-cw / 2 + 3, -ch / 2 + 3, cw - 6, ch * 0.42, 6);   // glassy top
      cg.lineStyle(big ? 2.5 : 1.5, !open ? 0x3a3228 : rb ? 0xff6a3a : big ? 0xffd84a : 0x8a7a5a, 1).strokeRoundedRect(-cw / 2, -ch / 2, cw, ch, 8);
      box.add(cg);
      const who = stL.mobs[(st.n - 1) % stL.mobs.length].key;
      if (ui.textures.exists(`c_${who}_idle`)) {
        const im = ui.add.image(0, ch / 2 - 18, `c_${who}_idle`, 0).setOrigin(0.5, 1); im.setScale((big ? 58 : 44) / im.height);
        if (!open) im.setTint(0x101010); box.add(im);
      }
      box.add(k.text(-cw / 2 + 7, -ch / 2 + 4, String(st.n), big ? 17 : 13, open ? '#ffffff' : '#5a5040', { fontStyle: 'bold' }));
      if (rb) { const t = k.text(cw / 2 - 5, -ch / 2 + 4, '👹', big ? 14 : 10).setOrigin(1, 0); box.add(t); ui.tweens.add({ targets: t, scale: { from: 1, to: 1.25 }, duration: 450, yoyo: true, repeat: -1 }); }
      if (st.n === best && open && !big) box.add(k.text(cw / 2 - 6, -ch / 2 + 5, '★', 10, '#ffd84a').setOrigin(1, 0));
      box.add(k.text(0, ch / 2 - 15, open ? `Lv${st.level}` : `🔒 Lv${st.req}`, big ? 8.5 : 7.5, open ? '#e8dcc0' : '#8a7a60').setOrigin(0.5, 0));
      c.add(box);
      if (this.stDir) { box.x += this.stDir * 40; box.alpha *= 0.4; ui.tweens.add({ targets: box, x: box.x - this.stDir * 40, alpha: box.alpha / 0.4, duration: 170, ease: 'Cubic.easeOut' }); }
      return { ox, cw };
    };
    const shown: { n: number; ox: number; cw: number }[] = [];
    for (const off of [-slots, ...(slots > 1 ? [-1] : []), 1, ...(slots > 1 ? [slots] : []), 0]) {   // the middle card last = on top
      const n = this.stSel + off; if (n < 1 || n > STAGES.length) continue;
      shown.push({ n, ...card(STAGES[n - 1], off) });
    }
    this.stDir = 0;
    // arrows
    const ah = 44, aw = 30;
    c.add(k.button(x + 10, cy - ah / 2, aw, ah, '◀', () => step(-1), { size: 14, color: 0x2a2018, disabled: this.stSel <= 1 }));
    c.add(k.button(x + W - 10 - aw, cy - ah / 2, aw, ah, '▶', () => step(1), { size: 14, color: 0x2a2018, disabled: this.stSel >= STAGES.length }));
    // swipe / tap over the cards: a swipe moves, a tap on a side card picks it, a tap on the middle card goes
    {
      const zx = x + 10 + aw + 4, zw = W - 2 * (10 + aw + 4), z = ui.add.zone(zx, cy - 56, zw, 112).setOrigin(0).setInteractive();
      let downX = 0;
      z.on('pointerdown', (p: Phaser.Input.Pointer) => { downX = p.x; });
      z.on('pointerup', (p: Phaser.Input.Pointer) => {
        const dx = p.x - downX;
        if (Math.abs(dx) > 26) { step(dx < 0 ? 1 : -1); return; }
        const hit = shown.find(h => Math.abs(p.x - (x + W / 2 + h.ox)) <= h.cw / 2);
        if (!hit) return;
        if (hit.n === this.stSel) { if (canEnter(sel)) go(sel.n); else { sfx.error(); bus.emit(EV.TOAST, `ต้องเลเวล ${sel.req} ขึ้นไป`, '#ff8a6a'); } }
        else step(hit.n - this.stSel);
      });
      c.add(z);
    }

    // the chosen map: what lives there, the food it costs, and the go button
    const by = y + H - 36, open = canEnter(sel), food = stageFood(sel.n);
    g.fillStyle(0x0a0705, 0.55).fillRoundedRect(x + 12, by - 4, W - 24, 30, 6);
    L.mobs.slice(0, 5).forEach((m, i) => {
      const key = `c_${m.key}_idle`; if (!ui.textures.exists(key)) return;
      const im = ui.add.image(x + 30 + i * 26, by + 24, key, 0).setOrigin(0.5, 1); im.setScale(Math.min(24 / im.height, 1)); c.add(im);
    });
    const sb = wb.get(sel.n);
    const info = `${mapName(sel.n)}${sb ? `  👹 ${sb.name} อยู่ตอนนี้! (อีก ~${Math.max(1, Math.ceil(sb.left / 60000))} นาที)` : ''}  •  มอน Lv${sel.level}  •  ${food ? `เสบียง 🍖${food}/5 นาที` : 'เสบียงฟรี'}`;
    c.add(k.text(x + 30 + Math.min(5, L.mobs.length) * 26, by + 5, info, 8.5, open ? (!food || supplyMinutes(s, sel.n) >= 10 ? '#ffe7a0' : '#ff8a6a') : '#8a7a60'));
    c.add(k.button(x + W - 12 - 118, by - 2, 114, 26, open ? '▶ เข้าแผนที่' : `🔒 ต้อง Lv${sel.req}`, () => go(sel.n), { size: 10, color: sb ? 0x7a2a14 : 0x1f4a2a, disabled: !open }));
    // where the roaming bosses are now: in the free space of the top row (between the dungeon button and the land pills),
    // clear of the cards — tap one to jump to that map (they come at random — nobody knows ahead)
    const now = [...wb.values()].filter(b => b.n <= STAGES.length).sort((a, b2) => a.n - b2.n), mx0 = x + 12, mx1 = x + W / 2 - 84, mw = mx1 - mx0, ry = y + 50;   // (the second row, left of the map's name — the top row is full)
    if (!now.length) c.add(k.text(mx0, ry + 5, '👹 บอสเร่ร่อนสุ่มโผล่ — มีประกาศในแชตโลก', 7, '#c8a090', { wordWrap: { width: mw } }));
    const fit = Math.max(1, Math.min(now.length, Math.floor((mw + 4) / 64)));
    now.slice(0, fit).forEach((b, i, arr) => {
      const bw = Math.min(84, (mw - (arr.length - 1) * 4) / arr.length), bx0 = mx0 + (mw - (arr.length * (bw + 4) - 4)) / 2;
      c.add(k.button(bx0 + i * (bw + 4), ry + 1, bw, 18, `👹 ${mapName(b.n)}`, () => step(b.n - this.stSel), { size: 7.5, color: 0x7a2a14 }));
    });
  }

  // ---------------- PROFILE (tap the portrait) ----------------
  buildProfile(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, d = derive(s), ps = pstats(s);
    const W = Math.min(640, ui.VW - 12), H = 340;
    const { x, y, g } = this.window(c, W, H, '👤 โปรไฟล์');
    // the form being WORN (the same picture as on the map / the top-left portrait) — not the highest one unlocked
    const t = activeTier(s), pk = this.ui.world.hero.portrait().key, sx = x + 14, sy = y + 32, cw = 190;
    // left: the hero
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(sx, sy, cw, H - 44, 5);
    if (ui.textures.exists(pk)) { const im = ui.add.image(sx + cw / 2, sy + 116, pk, 0).setOrigin(0.5, 1); im.setScale(104 / im.height); c.add(im); }
    const title = titleOf(s);
    c.add(k.text(sx + cw / 2, sy + 6, s.name || 'ผู้กล้า', 12, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5, 0));
    if (title) c.add(k.text(sx + cw / 2, sy + 22, `「${title}」`, 8.5, '#ffd84a').setOrigin(0.5, 0));
    const cls = s.cls && s.cls !== 'novice' ? ({ sword: '⚔ สายดาบ', archer: '🏹 สายธนู', mage: '✦ สายเวท', cleric: '🔨 สายค้อน' } as Record<string, string>)[s.cls] : 'ชาวบ้าน (ยังไม่เลือกสาย)';
    c.add(k.text(sx + cw / 2, sy + 122, `${formName(s.cls, t)} • ร่างที่ ${t + 1}` + ((s.tier ?? 0) > t ? ` (ปลดล็อกถึงร่าง ${(s.tier ?? 0) + 1})` : ''), (s.tier ?? 0) > t ? 8.5 : 10, '#ffe7a0').setOrigin(0.5, 0));
    c.add(k.text(sx + cw / 2, sy + 138, cls, 8.5, '#c8b898').setOrigin(0.5, 0));
    c.add(k.text(sx + cw / 2, sy + 156, `Lv ${s.level}`, 16, '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5, 0));
    const need = expToNext(s.level), f = Math.min(1, s.exp / need);
    g.fillStyle(0x1a120c, 1).fillRoundedRect(sx + 12, sy + 180, cw - 24, 8, 3).fillStyle(0x8a6aff, 1).fillRoundedRect(sx + 12, sy + 180, (cw - 24) * f, 8, 3);
    c.add(k.text(sx + cw / 2, sy + 190, `EXP ${Math.floor(f * 1000) / 10}%`, 7.5, '#c8b8ff').setOrigin(0.5, 0));
    g.fillStyle(0x2a1d12, 1).fillRoundedRect(sx + 12, sy + 206, cw - 24, 30, 4).lineStyle(1, GOLD, 1).strokeRoundedRect(sx + 12, sy + 206, cw - 24, 30, 4);
    c.add(k.text(sx + cw / 2, sy + 212, `พลังรบ ${d.power.toLocaleString()}`, 12, '#ffd84a').setOrigin(0.5, 0));
    const vip = vipActive(s);
    c.add(k.text(sx + cw / 2, sy + 244, vip ? `👑 VIP เหลือ ${Math.ceil(vipLeft2(s) / 86400000)} วัน` : 'ยังไม่ใช่ VIP', 8.5, vip ? '#ffd84a' : '#8a7a60').setOrigin(0.5, 0));
    c.add(k.button(sx + 20, sy + H - 76, cw - 40, 20, '🏆 เปลี่ยนฉายา', () => this.open('collection'), { size: 8.5, color: 0x4a3a10 }));
    // the player's code: copied and sent to the admin (bug reports, compensation from the back office)
    { const id = accountId();
      c.add(k.text(sx + 10, sy + H - 50, id ? `🆔 ${id}` : '🆔 (ออฟไลน์ — ยังไม่มีรหัส)', 7, '#9fd4ff'));
      if (id) c.add(k.button(sx + cw - 48, sy + H - 53, 40, 16, '📋 คัดลอก', () => {
        const done = () => bus.emit(EV.TOAST, '📋 คัดลอกรหัสผู้เล่นแล้ว — ส่งให้แอดมินได้เลย', '#9fffb0');
        navigator.clipboard?.writeText(id).then(done, () => window.prompt('รหัสผู้เล่นของคุณ (คัดลอกได้)', id)) ?? window.prompt('รหัสผู้เล่นของคุณ (คัดลอกได้)', id);
      }, { size: 6.5, color: 0x1f4a6a })); }
    // middle: stats
    const mx = sx + cw + 8, mw = 196;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(mx, sy, mw, H - 44, 5);
    c.add(k.text(mx + 8, sy + 6, '📊 ค่าพลัง', 10, '#ffe7a0'));
    const rows: [string, string][] = [['HP', d.maxHp.toLocaleString()], ['MP', d.maxMp.toLocaleString()], ...(noMatk() ? [['ATK', d.atk.toLocaleString()]] : [['MATK', d.matk.toLocaleString()]]) as [string, string][], ['DEF', d.def.toLocaleString()],
      ['คริ', (d.crit * 100).toFixed(1) + '%' + (d.critCap ? ' ' + tr('ตัน') : '') + ' (' + tr('คริแรง') + ' x' + d.critMul.toFixed(2) + ')'], ['ตีเร็ว', (1000 / d.attackInterval).toFixed(2) + '/วิ' + (d.aspdCap ? ' ' + tr('ตัน') + (d.hitMul > 1.001 ? ' (' + tr('ตีแรง') + ' +' + Math.round((d.hitMul - 1) * 100) + '%)' : '') : '')], ...(S().cls === 'mage' ? [['🔮 ดูดMP / CD', Math.round(d.mleech * 100) + '% / -' + Math.round(d.aspdCdr) + '%']] as [string, string][] : [['ดูดเลือด', Math.round(d.leech * 100) + '%'] as [string, string]]), ['🍀 โชค', '+' + Math.round(d.mf)], ['EXP', '+' + Math.round((d.expBonus - 1) * 100) + '%']];
    rows.forEach(([a, b], i) => { const ry = sy + 26 + i * 18; c.add(k.text(mx + 12, ry, a, 9, '#c8b898')); c.add(k.text(mx + mw - 12, ry, b, 9, '#ffffff').setOrigin(1, 0)); });
    const sf = setBonus(GEAR_SLOTS.map(sl => s.inventory.find(q => q.uid === s.equip[sl])?.set));
    c.add(k.text(mx + 12, sy + 214, Object.keys(sf).length ? `◆ โบนัสเซ็ต: ${fxText(sf)}` : '◆ ยังไม่มีโบนัสเซ็ต', 8, Object.keys(sf).length ? '#7ad88a' : '#8a7a60', { wordWrap: { width: mw - 20 } }));
    // right: records
    const rx = mx + mw + 8, rw = x + W - 14 - rx;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(rx, sy, rw, H - 44, 5);
    c.add(k.text(rx + 8, sy + 6, '📜 บันทึกการผจญภัย', 10, '#ffe7a0'));
    const sv = s as unknown as { tdMaxMap?: number; login?: { n: number } };
    const rec: [string, string][] = [['ปราบมอน', ps.kills.toLocaleString()], ['มอนทอง', ps.golden.toLocaleString()], ['ปราบบอส', String(s.bossDefeated ?? 0)], ['ผ่านดันเจี้ยน', String(ps.dungeons)],
      ['ล่าสัตว์', ps.animals.toLocaleString()], ['ขุดแร่', ps.ore.toLocaleString()], ['แร่หายาก', String(ps.gems)], ['ปรุงยา', String(ps.brews)], ['แผนที่ไกลสุด', String(sv.tdMaxMap ?? 0)],
      ['ความสำเร็จ', `${achDone(s)}/${ACHS.length}`], ['สมุดมอน', `${CODEX.filter(m => (ps.kinds[m.kind] ?? 0) > 0).length}/${CODEX.length}`], ['ล็อกอิน', `${sv.login?.n ?? 0} วัน`], ['เวลาเล่น', `${Math.floor(s.playTime / 3600)} ชม. ${Math.floor(s.playTime / 60) % 60} นาที`]];
    rec.forEach(([a, b], i) => { const ry = sy + 26 + i * 17; c.add(k.text(rx + 12, ry, a, 8.5, '#c8b898')); c.add(k.text(rx + rw - 12, ry, b, 8.5, '#ffffff').setOrigin(1, 0)); });
  }

  // ---------------- DAILY DUNGEON ----------------
  /** 📅 the land chosen in the dungeon window on a Saturday / Sunday (-1 = the hero's own) */
  dgPick = -1;
  buildDungeon(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, di = act('dungeonInfo', {}) as ReturnType<typeof act<'dungeonInfo'>> & { today?: number };
    // 📅 (director 28 Nov) the land by the day: Monday land 1 … Friday land 5; the weekend — choose (the buttons below)
    const today = di.today ?? -1, li = today >= 0 ? today : (this.dgPick >= 0 && this.dgPick < LANDS.length ? this.dgPick : di.li);
    const st = dungeonStage(li, s.level), set = SETS[LAND_SET[st.land.id]];
    const W = Math.min(480, ui.VW - 20), H = 300, left = di.max - di.used;
    const { x, y, g } = this.window(c, W, H, '⚔ ดันเจี้ยนรายวัน — ถ้ำเงา');
    loadIdle(ui, [st.land.boss.key], () => { if (this.cur === 'dungeon') this.rebuild(); });
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(x + 14, y + 32, W - 28, H - 80, 4);
    if (ui.textures.exists(`c_${st.land.boss.key}_idle`)) { const im = ui.add.image(x + W - 70, y + 150, `c_${st.land.boss.key}_idle`, 0).setOrigin(0.5, 1); im.setScale(96 / im.height); c.add(im); }
    c.add(k.text(x + 24, y + 40, [
      `${today >= 0 ? '📅 วันนี้' : '📅 เสาร์-อาทิตย์ เลือกเองได้'}: ${st.land.name} • มอน Lv${st.level} (ตามเลเวลคุณ)`,
      `🕳 ถ้ำ: เดินลึกเข้าไป เจอมอน ${DUNGEON_WAVES.length} คลื่น (${DUNGEON_WAVES.join(' → ')} ตัว แกร่งขึ้นทุกคลื่น)`,
      `สุดถ้ำ: บอส ${st.land.boss.name} + ลูกน้อง 2 ตัว`,
      `เวลา ${DUNGEON_SECS / 60} นาที • ในดันเจี้ยนมอนจะไล่ตีคุณ!`,
      '',
      '🎁 รางวัล: ชิ้นส่วน ' + set.name + ' (Rare ขึ้นไป) 1-2 ชิ้น',
      '   + ทอง + ผลึกมานา 3-5 • มอนทองก็มีโอกาสเกิด',
      '',
      `เข้าได้วันละ ${di.max} ครั้ง (VIP 3) • วันนี้เหลือ ${left} ครั้ง`,
      `🗓 จ. ${LANDS[0].name} • อ. ${LANDS[1].name} • พ. ${LANDS[2].name} • พฤ. ${LANDS[3].name} • ศ. ${LANDS[4].name} • ส.-อา. เลือกเอง`,
    ].join('\n'), 8.5, '#e8dcc0', { lineSpacing: 3, wordWrap: { width: W - 150 } }));
    if (today < 0) LANDS.forEach((L, i) => c.add(k.button(x + 16 + i * ((W - 32) / LANDS.length), y + H - 74, (W - 32) / LANDS.length - 4, 22, `${i === li ? '✔ ' : ''}${SETS[LAND_SET[L.id]].name}`, () => { this.dgPick = i; this.rebuild(); }, { size: 8, color: i === li ? 0x7a5a10 : 0x3a2c14 })));
    c.add(k.button(x + W / 2 - 80, y + H - 40, 160, 28, left > 0 ? '⚔ เข้าดันเจี้ยน' : 'วันนี้ครบแล้ว', () => {
      this.close(); (ui as unknown as { enterStage?: (n: number) => void }).enterStage?.(DUNGEON + li);
    }, { size: 11, color: 0x7a2a10, disabled: left <= 0 }));
  }

  // ---------------- 🗼 THE TOWER (systems/tower.ts) ----------------
  towerTop: { m: string; top: { name: string; lv: number; cls: string; v: number }[] } | null = null; towerTopT = 0;
  buildTower(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, ti = act('towerInfo', {}) as { best: number; start: number; next: number; ends: number };
    const W = Math.min(560, ui.VW - 16), H = 300, f = ti.next || ti.start, st = towerStage(f), days = Math.max(0, Math.ceil((ti.ends - Date.now()) / 86400000));
    const { x, y, g } = this.window(c, W, H, '🗼 หอคอยต้องสาป 100 ชั้น');
    loadIdle(ui, [st.land.boss.key], () => { if (this.cur === 'tower') this.rebuild(); });
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(x + 14, y + 32, W * 0.6 - 18, H - 80, 4).fillRoundedRect(x + W * 0.6 + 4, y + 32, W * 0.4 - 18, H - 80, 4);
    c.add(k.text(x + 24, y + 40, [
      `ชั้นสูงสุดสัปดาห์นี้: ${ti.best} / ${TOWER_TOP}`,
      `เข้าแล้วเริ่มที่ชั้น ${ti.start} (เซฟทุกชั้น)`,
      `ชั้น ${f}: ${towerWaves(f).length + 1} ด่าน • มอน ${towerCount(f)} ตัว${towerBossFloor(f) ? ` • 👑 ${st.land.boss.name}` : ''} • Lv${st.level}`,
      `เวลาชั้นละ ${TOWER_SECS / 60} นาที • ชั้นบอสทุก 10 ชั้น`,
      '⚔ มอนในหอคอยไม่ให้ EXP — ปีนเพื่อรางวัลชั้นและอันดับ',
      '',
      '🎁 ผ่านชั้นครั้งแรกของสัปดาห์: ทอง + ผลึกมานา',
      '   ชั้นบอส: ชิ้นส่วนเซ็ต (Rare ขึ้นไป)',
      '🏷 ชั้น 50 / 100: ฉายาถาวร • 🎁 ชั้นบอสได้กล่องลับ (ลุ้นปีก)',
      '🔁 รางวัลชั้นได้ครั้งเดียวต่อสัปดาห์ (ผ่านซ้ำไม่ได้อะไร)',
      '♾ เข้าได้ไม่จำกัด • ตาย / ออก = กลับไปเช็คพอยต์',
      `🔄 รีเซ็ตทุกวันจันทร์ (อีก ${days} วัน)`,
    ].join('\n'), 8.5, '#e8dcc0', { lineSpacing: 3 }));
    // this month's board
    c.add(k.text(x + W * 0.6 + 14, y + 40, '🏆 อันดับสัปดาห์นี้', 9.5, '#ffd84a', { fontStyle: 'bold' }));
    const rows = this.towerTop?.top ?? [];
    if (!rows.length) c.add(k.text(x + W * 0.6 + 14, y + 60, isOnline() ? (this.towerTop ? 'ยังไม่มีใครปีน — เป็นคนแรกเลย!' : 'กำลังโหลด…') : 'ต่อเน็ตเพื่อดูอันดับ', 8, '#a89878', { wordWrap: { width: W * 0.4 - 36 } }));
    rows.slice(0, 10).forEach((r, i) => { c.add(k.text(x + W * 0.6 + 14, y + 58 + i * 17, `${i + 1}. ${r.name}`, 8, i < 3 ? '#ffe7a0' : '#e8dcc0')); c.add(k.text(x + W - 22, y + 58 + i * 17, `ชั้น ${r.v}`, 8, '#9fe8ff').setOrigin(1, 0)); });
    if (isOnline() && Date.now() - this.towerTopT > 60000) { this.towerTopT = Date.now(); void towerBoard().then(b => { if (b) this.towerTop = b; if (this.cur === 'tower') this.rebuild(); }); }
    c.add(k.button(x + W / 2 - 90, y + H - 40, 180, 28, ti.next ? `⬆ ไปต่อชั้น ${ti.next}` : `🗼 เข้าหอคอย ชั้น ${ti.start}`, () => {
      this.close(); (ui as unknown as { enterTower?: (f: number) => void }).enterTower?.(f);
    }, { size: 11, color: 0x3a2a6a }));
  }

  // ---------------- COLLECTION: achievements / titles / monster codex ----------------
  colTab: 'ach' | 'special' | 'codex' = 'ach'; colPage = 0;
  buildCollection(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(640, ui.VW - 12), H = 340;
    const { x, y, g } = this.window(c, W, H, '🏆 สะสม & ฉายา');
    ([['ach', '🏆 ความสำเร็จ / ฉายา'], ['special', '🏅 ฉายาพิเศษ'], ['codex', '📖 สมุดมอน']] as const).forEach(([id, label], i) => c.add(k.button(x + 14 + i * 138, y + 28, 132, 20, label, () => { this.colTab = id; this.colPage = 0; this.rebuild(); }, { size: 9, color: this.colTab === id ? 0x6a4a10 : 0x2a1d12 })));
    const cur = titleOf(s);
    c.add(k.text(x + W - 16, y + 32, `ฉายาตอนนี้: ${cur ?? '-'}`, 8.5, '#ffd84a').setOrigin(1, 0));
    const top = y + 56;
    if (this.colTab === 'special') {
      // event titles (tower, testers, world boss, season…) are not goals — their own tab (ผัดไข่เค็ม 30 Nov: they were one row of
      //  buttons on the top bar, past the 2nd they ran off the window: "how do I see the rest?")
      const all = Object.entries(SPECIAL_TITLES), mine = new Set(titlesOf(s)), cols = 3, cw = (W - 28 - (cols - 1) * 6) / cols, ch = 30;
      c.add(k.text(x + 14, top - 2, `มีแล้ว ${all.filter(([id]) => mine.has(id)).length}/${all.length} • ได้จากหอคอย บอสโลก ซีซั่น และอีเวนต์`, 8, '#9fe0a0'));
      all.forEach(([id, name], i) => {
        const cx = x + 14 + (i % cols) * (cw + 6), cy = top + 14 + Math.floor(i / cols) * (ch + 4), own = mine.has(id), using = (s as unknown as { title?: string }).title === id;
        g.fillStyle(own ? 0x1f2a14 : 0x15120e, 0.95).fillRoundedRect(cx, cy, cw, ch, 4).lineStyle(1, using ? 0xffd84a : own ? 0x7ad88a : 0x3a3228, 1).strokeRoundedRect(cx, cy, cw, ch, 4);
        c.add(k.text(cx + 6, cy + ch / 2, `「${name}」`, 8, own ? '#ffd84a' : '#5a5040', { wordWrap: { width: cw - 76 } }).setOrigin(0, 0.5));
        c.add(k.button(cx + cw - 64, cy + 5, 58, 20, own ? (using ? 'ใช้อยู่' : 'ใช้ฉายา') : '🔒', () => { act('setTitle', { id: using ? null : id }); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); }, { size: 8, color: using ? 0x3a5a2a : 0x2a3a5a, disabled: !own }));
      });
    } else if (this.colTab === 'ach') {
      const per = 10, pages = Math.ceil(ACHS.length / per), list = ACHS.slice(this.colPage * per, this.colPage * per + per);
      const cw = (W - 34) / 2, ch = 46;
      list.forEach((a, i) => {
        const cx = x + 14 + (i % 2) * (cw + 6), cy = top + Math.floor(i / 2) * (ch + 4), p = achProgress(s, a), done = p >= a.need, own = titlesOf(s).includes(a.id), using = (s as unknown as { title?: string }).title === a.id;
        g.fillStyle(own ? 0x1f2a14 : done ? 0x4a3a10 : 0x1a140e, 0.95).fillRoundedRect(cx, cy, cw, ch, 4).lineStyle(1, using ? 0xffd84a : own ? 0x7ad88a : 0x4a3a2a, 1).strokeRoundedRect(cx, cy, cw, ch, 4);
        c.add(k.text(cx + 6, cy + 3, `「${a.title}」`, 9, own ? '#ffd84a' : done ? '#ffffff' : '#a89878'));
        c.add(k.text(cx + 6, cy + 17, `${a.desc} • 💰${a.gold.toLocaleString()}`, 7, '#c8b898'));
        g.fillStyle(0x0b0805, 1).fillRect(cx + 6, cy + 32, cw - 100, 6).fillStyle(done ? 0x7ad88a : 0xc89a4a, 1).fillRect(cx + 6, cy + 32, (cw - 100) * p / a.need, 6);
        c.add(k.text(cx + cw - 90, cy + 29, `${p.toLocaleString()}/${a.need.toLocaleString()}`, 7, '#e8dcc0').setOrigin(1, 0));
        const btn = own ? (using ? 'ใช้อยู่' : 'ใช้ฉายา') : done ? 'รับ!' : '🔒';
        c.add(k.button(cx + cw - 80, cy + 10, 72, 22, btn, () => {
          if (!own) { const r = act('achClaim', { id: a.id }); if (typeof r === 'object') { sfx.levelUp(); bus.emit(EV.TOAST, `🏆 ได้ฉายา「${a.title}」 + 💰${a.gold.toLocaleString()}`, '#ffd84a'); } }
          else act('setTitle', { id: using ? null : a.id });
          saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
        }, { size: 8.5, color: own ? (using ? 0x3a5a2a : 0x2a3a5a) : 0x6a4a10, disabled: !own && !done }));
      });
      if (pages > 1) for (let i = 0; i < pages; i++) c.add(k.button(x + W / 2 - pages * 18 + i * 36, y + H - 30, 30, 18, String(i + 1), () => { this.colPage = i; this.rebuild(); }, { size: 8, color: i === this.colPage ? 0x6a4a10 : 0x2a1d12 }));
    } else {
      const ps = pstats(s), keys = CODEX.map(m => m.key);
      if (loadIdle(ui, keys, () => { if (this.cur === 'collection') this.rebuild(); })) { /* rebuilt when the sheets arrive */ }
      const cols = 8, cw = (W - 28 - (cols - 1) * 5) / cols, ch = 64, seen = CODEX.filter(m => (ps.kinds[m.kind] ?? 0) > 0).length;
      c.add(k.text(x + 14, top - 2, `พบแล้ว ${seen}/${CODEX.length} ชนิด — ปราบครบทุกชนิดได้ฉายา「นักสะสมมอน」`, 8, '#9fe0a0'));
      CODEX.forEach((m, i) => {
        const cx = x + 14 + (i % cols) * (cw + 5), cy = top + 14 + Math.floor(i / cols) * (ch + 5), n = ps.kinds[m.kind] ?? 0;
        g.fillStyle(n ? 0x22301f : 0x15120e, 0.95).fillRoundedRect(cx, cy, cw, ch, 4).lineStyle(1, n ? 0x5a8a5a : 0x3a3228, 1).strokeRoundedRect(cx, cy, cw, ch, 4);
        const key = `c_${m.key}_idle`;
        if (ui.textures.exists(key)) { const im = ui.add.image(cx + cw / 2, cy + ch - 16, key, 0).setOrigin(0.5, 1); im.setScale(Math.min(40 / im.height, (cw - 6) / im.width)); if (!n) im.setTintFill(0x0a0806); c.add(im); }
        c.add(k.text(cx + cw / 2, cy + ch - 13, n ? `x${n.toLocaleString()}` : '???', 7, n ? '#e8dcc0' : '#5a5040').setOrigin(0.5, 0));
      });
    }
  }

  // ---------------- DAILY LOGIN (7-day calendar) ----------------
  buildLogin(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, info = loginInfo(s);
    const W = Math.min(560, ui.VW - 20), H = 220;
    const { x, y, g } = this.window(c, W, H, '📅 ล็อกอินรายวัน');
    c.add(k.text(x + 16, y + 32, `เข้าเกมทุกวัน รับของทุกวัน • ครบ 7 วันได้แร่หายาก • ล็อกอินแล้วทั้งหมด ${info.total} วัน`, 8, '#e8dcc0'));
    const cw = (W - 32 - 6 * 6) / 7, ch = 104;
    LOGIN_REWARDS.forEach((r, i) => {
      const cx = x + 16 + i * (cw + 6), cy = y + 52, got = info.ready ? i < info.day : i <= (info.total - 1) % 7, today = i === info.day && info.ready, big = i === 6;   // (director 23 Nov: after taking day 1 the next day showed ✔ too — looked like two)
      g.fillStyle(got ? 0x1a2a1a : today ? 0x4a3a10 : big ? 0x2a1236 : 0x22180f, 0.95).fillRoundedRect(cx, cy, cw, ch, 5).lineStyle(today ? 2 : 1, today ? 0xffd84a : big ? 0xc89cff : 0x5a4a3a, 1).strokeRoundedRect(cx, cy, cw, ch, 5);
      c.add(k.text(cx + cw / 2, cy + 6, `วันที่ ${i + 1}`, 9, today ? '#ffd84a' : '#e8dcc0').setOrigin(0.5, 0));
      const icon = Object.keys(r.items ?? {})[0], d = icon ? itemDef(icon) : null;
      if (d && ui.textures.exists(`icon_${d.icon}`)) c.add(this.ico(cx + cw / 2, cy + 44, `icon_${d.icon}`, 40).setAlpha(got ? 0.4 : 1));
      c.add(k.text(cx + cw / 2, cy + 68, r.label, 7, got ? '#7a8a70' : '#ffe7a0', { align: 'center', wordWrap: { width: cw - 6 } }).setOrigin(0.5, 0));
      if (got) c.add(k.text(cx + cw - 5, cy + 4, '✔', 11, '#9fffb0').setOrigin(1, 0));
    });
    c.add(k.button(x + W / 2 - 70, y + H - 40, 140, 26, info.ready ? '🎁 รับของวันนี้' : 'รับแล้ว พรุ่งนี้มาใหม่', () => {
      const r = act('loginClaim', {});
      if (!refused(r) && (r as { skillPt?: number }).skillPt) bus.emit(EV.TOAST, '✨ ล็อกอินครบ 7 วัน — ได้แต้มสกิล +1!', '#9fffb0');
      if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'bag' ? 'กระเป๋าเต็ม — เคลียร์ช่องว่างก่อนแล้วกดรับใหม่ (ของไม่หาย)' : 'รับไปแล้ววันนี้', '#ff9a6a'); return; }
      sfx.levelUp(); bus.emit(EV.TOAST, `รับของล็อกอินวันที่ ${info.day + 1}: ${r.label}`, '#ffd84a'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
    }, { size: 10, color: 0x6a4a10, disabled: !info.ready }));
  }

  // ---------------- MAILBOX ----------------
  mailSel = ''; mailPage = 0;
  // ---------------- 🤝 invite a friend (src/systems/refer.ts; the server pays every reward) ----------------
  refData: { code: string; friends: { lv10: number; lv30: number; name: string | null; lv?: number }[]; used: boolean; canUse: boolean } | null = null; refAsk = 0;
  buildRefer(c: Phaser.GameObjects.Container) {
    // 🤝 (director 9 Dec: "invite event — generated art only"; second plan: the FRIEND's Lv15 / 25 / 35 pay BOTH players;
    //  "the rules clear"; "alts = a permanent ban on every account") the emblem + link, the three steps as pictures, the rules,
    //  the friends, the code box for a new player
    const ui = this.ui, k = this.k, W = Math.min(600, ui.VW - 12), H = Math.min(392, (ui.VH ?? 400) - 8), { x, y, g } = this.window(c, W, H, '🤝 ชวนเพื่อน — ได้ทั้งคนชวนและเพื่อน');
    if (!isOnline()) { c.add(k.text(x + W / 2, y + H / 2, 'ต้องออนไลน์', 10, '#ff9a8a').setOrigin(0.5)); return; }
    const s = S() as ReturnType<typeof S> & { wings?: string[]; skins?: string[] }, cls = (['sword', 'archer', 'mage', 'cleric', 'assassin'].includes(s.cls) ? s.cls : 'sword') as string;
    const miss = invitePics().filter(([key]) => !ui.textures.exists(key));
    if (miss.length) { for (const [key, url] of miss) ui.load.image(key, url); ui.load.once('complete', () => { if (this.cur === 'refer') this.rebuild(); }); if (!ui.load.isLoading()) ui.load.start(); }
    if (!this.refData || Date.now() - this.refAsk > 15000) { this.refAsk = Date.now(); callServer('refInfo', {}).then(r => { if (r && !refused(r)) { this.refData = r as typeof this.refData; if (this.cur === 'refer') this.rebuild(); } }); }
    const d = this.refData; if (!d) { c.add(k.text(x + W / 2, y + H / 2, 'กำลังโหลด...', 10, '#ffe7a0').setOrigin(0.5)); return; }
    const L = x + 14, link = refLink(d.code), pics2: Phaser.GameObjects.Image[] = [];   // (pictures: raised over the window's graphics at the end)
    // the emblem + the link
    if (ui.textures.exists('inv_emblem')) { const im = this.ico(L + 30, y + 60, 'inv_emblem', 70); c.add(im); pics2.push(im); }
    c.add(k.text(L + 70, y + 28, 'ส่งลิงก์ให้เพื่อน — เพื่อนกดลิงก์แล้วเริ่มเล่น = นับให้อัตโนมัติ', 8.5, '#ffe7a0', { fontStyle: 'bold' }));
    g.fillStyle(0x0a0705, 0.7).fillRoundedRect(L + 68, y + 43, W - 96, 17, 4);
    c.add(k.text(L + 74, y + 45, link.replace('https://', ''), 8.5, '#ffd84a'));
    c.add(k.button(L + 68, y + 64, 116, 22, '📋 คัดลอกลิงก์', () => { try { void navigator.clipboard?.writeText(link); } catch { /* ignore */ } sfx.click(); bus.emit(EV.TOAST, 'คัดลอกลิงก์แล้ว — ส่งให้เพื่อนได้เลย', '#9fffb0'); }, { size: 9, color: 0x1f5a4a }));
    c.add(k.button(L + 190, y + 64, 116, 22, '📤 แชร์', () => { sfx.click(); const nv = navigator as Navigator & { share?: (d: { title: string; text: string; url: string }) => Promise<void> }; if (nv.share) void nv.share({ title: 'Mourncrown', text: tr('มาเล่น Mourncrown ด้วยกัน! กดลิงก์นี้แล้วเริ่มเล่น ถึง Lv15 รับปีก Limited ฟรี'), url: link }).catch(() => undefined); else { try { void navigator.clipboard?.writeText(link); } catch { /* ignore */ } bus.emit(EV.TOAST, 'คัดลอกลิงก์แล้ว — ส่งให้เพื่อนได้เลย', '#9fffb0'); } }, { size: 9, color: 0x1f3a5a }));
    c.add(k.text(L + 314, y + 68, `รหัสของฉัน: ${d.code}`, 8.5, '#c8b898'));
    // the three steps: the FRIEND's level → both get it
    const lvOf = (f: { lv?: number }) => Number(f.lv) || 0, cw = (W - 28 - 16) / 3, cy = y + 94, ch = 104;
    const owned = [(s.wings ?? []).includes(REF_WING), REF_SKINS.every(id => (s.skins ?? []).includes(id)), false];
    const cards: [string, string, string][] = [['inv_wing', '🪽 ปีกดาราสหาย', 'ปีก Limited วิ่งเร็วขึ้น'], ['inv_skin_' + (['sword', 'archer', 'mage', 'cleric'].includes(cls) ? cls : 'sword'), '✨ สกินผู้พิทักษ์ดวงดาว', 'ได้ครบทุกอาชีพ'], ['', `💎 เพชร ${REF_STEP_DIA}`, 'ได้ทุกครั้ง ทุกเพื่อนที่ถึง']];
    REF_STEPS.forEach((st, i) => {
      const cx = L + i * (cw + 8), n = d.friends.filter(f => lvOf(f) >= st.lv).length, got = owned[i] || (i === 2 && n > 0);
      const [key, name, line] = cards[i];
      g.fillStyle(got ? 0x123a32 : 0x1a1410, 0.95).fillRoundedRect(cx, cy, cw, ch, 6).lineStyle(1.5, got ? 0x5ae8d0 : 0x6a5a3a, 1).strokeRoundedRect(cx, cy, cw, ch, 6);
      c.add(k.text(cx + cw / 2, cy + 5, `เพื่อนถึง Lv${st.lv} → ได้ทั้งคู่`, 8, got ? '#9fffb0' : '#ffd84a', { fontStyle: 'bold' }).setOrigin(0.5, 0));
      if (key && ui.textures.exists(key)) { const im = this.ico(cx + cw / 2, cy + 42, key, 62); c.add(im); pics2.push(im); }
      else c.add(k.text(cx + cw / 2, cy + 44, '💎', 30).setOrigin(0.5));
      c.add(k.text(cx + cw / 2, cy + 72, name, 8, '#f3e6c4', { fontStyle: 'bold' }).setOrigin(0.5, 0));
      c.add(k.text(cx + cw / 2, cy + 86, `${line} • ${got && i < 2 ? '✅ มีแล้ว' : `เพื่อนถึงแล้ว ${n} คน`}`, 6.8, got ? '#9fffb0' : '#c8b898').setOrigin(0.5, 0));
    });
    // the rules (director: clear) — left; my friends — right
    const ry = cy + ch + 8, rw = (W - 28) * 0.62;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(L, ry, rw, H - (ry - y) - 36, 5);
    const rules = [
      '📜 กติกา',
      `• เพื่อนต้องกดลิงก์ หรือใส่รหัส ภายใน ${REF_DAYS} วันแรก และก่อน Lv10`,
      '• เพื่อนถึง Lv15 / Lv25 / Lv35 → คุณและเพื่อนได้รางวัลพร้อมกัน',
      `• ปีกและสกิน ได้ครั้งเดียวต่อไอดี • 💎${REF_STEP_DIA} ได้ทุกเพื่อน ไม่จำกัดจำนวน`,
      '• รางวัลส่งให้อัตโนมัติเมื่อเพื่อนออนไลน์',
    ];
    rules.forEach((t, i) => c.add(k.text(L + 8, ry + 5 + i * 12.5, t, i ? 7.3 : 8.5, i ? '#e8dcc0' : '#ffe7a0', { fontStyle: i ? undefined : 'bold' })));
    const fx = L + rw + 10;
    c.add(k.text(fx, ry + 2, `เพื่อนที่ชวน ${d.friends.length} คน`, 8.5, '#ffe7a0', { fontStyle: 'bold' }));
    d.friends.slice(0, 6).forEach((f, i) => c.add(k.text(fx, ry + 18 + i * 13, `${(f.name ?? '(ยังไม่ตั้งชื่อ)').slice(0, 14)} • Lv${lvOf(f) || '?'}`, 7.5, lvOf(f) >= REF_STEPS[2].lv ? '#9fffb0' : '#c8b898')));
    if (!d.friends.length) c.add(k.text(fx, ry + 18, 'ยังไม่มีเพื่อน —\nกดแชร์ลิงก์ด้านบน', 7.5, '#8a7a60'));
    // a new player: a friend's code (first days, before Lv10)
    const by = y + H - 28;
    if (d.used) c.add(k.text(L, by + 6, '✔ คุณเข้าเกมด้วยลิงก์เพื่อนแล้ว — ถึง Lv15 / 25 / 35 รับรางวัลพร้อมเพื่อน', 8, '#9fffb0'));
    else if (d.canUse) c.add(k.button(L, by, 230, 22, '✍ ใส่รหัสเพื่อน (ถ้าไม่ได้มาจากลิงก์)', () => {
      const code = (window.prompt(tr('ใส่รหัสเชิญของเพื่อน (8 ตัว)')) ?? '').trim(); if (!code) return;
      callServer('refUse', { code }).then(r => {
        if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, ({ code: 'รหัสไม่ถูกต้อง', used: 'ใส่รหัสไปแล้ว', late: 'ใส่รหัสได้เฉพาะผู้เล่นใหม่ (3 วันแรก ก่อน Lv10)', same: 'เครือข่ายเดียวกับคนชวน — นับไม่ได้', closed: 'ปิดอยู่' } as Record<string, string>)[r.refused] ?? 'ใส่รหัสไม่สำเร็จ', '#ff8a6a'); return; }
        sfx.levelUp(); bus.emit(EV.TOAST, `🤝 ใส่รหัสของ ${(r as { name?: string }).name ?? 'เพื่อน'} แล้ว! ถึง Lv15 รับปีก Limited ฟรี`, '#9fffb0'); this.refAsk = 0; this.rebuild();
      });
    }, { size: 8.5, color: 0x1f5a2a }));
    for (const im of pics2) c.bringToTop(im);
  }
  // 👑 supporter tiers (src/systems/supporter.ts): what you paid in the season, the next tier, every tier's looks, the opt-ins
  buildSup(c: Phaser.GameObjects.Container) {
    const s = S() as ReturnType<typeof S> & { supHide?: boolean; supWall?: boolean }, ui = this.ui, k = this.k;
    const W = Math.min(620, ui.VW - 12), H = 330, tier = supTier(s), paid = supPaid(s), nx = supNext(s);
    const { x, y, g } = this.window(c, W, H, '👑 ผู้ร่วมสร้างตำนาน');
    c.add(k.text(x + 14, y + 28, `ยอดสนับสนุนของคุณ ${paid.toLocaleString()} ฿ • ขั้น ${tier}/7`, 10, '#ffe7a0', { fontStyle: 'bold' }));
    const bw = W - 28, f = nx ? Math.min(1, paid / nx.tier.thb) : 1;
    g.fillStyle(0x000000, 0.6).fillRoundedRect(x + 14, y + 46, bw, 8, 3).fillStyle(0xffc83a, 1).fillRoundedRect(x + 14, y + 46, Math.max(2, bw * f), 8, 3);
    c.add(k.text(x + 14, y + 58, nx ? `ต้องสนับสนุนเพิ่ม ${nx.more.toLocaleString()} ฿ ถึงขั้น ${nx.tier.n}` : 'ถึงขั้นสูงสุดแล้ว — ขอบคุณที่ร่วมสร้างตำนานกับเรา!', 8, '#c8b898'));
    SUP_TIERS.forEach((t, i) => {
      const ry = y + 76 + i * 28, got = tier >= t.n;
      g.fillStyle(got ? 0x3a2a10 : 0x1a140e, 0.95).fillRoundedRect(x + 14, ry, bw, 25, 4).lineStyle(1, got ? 0xffd84a : 0x4a3a2a, 1).strokeRoundedRect(x + 14, ry, bw, 25, 4);
      c.add(k.text(x + 22, ry + 3, `${got ? '✅' : '🔒'} ขั้น ${t.n} • ${t.thb.toLocaleString()} ฿`, 8.5, got ? '#ffe07a' : '#e8dcc0', { fontStyle: 'bold' }));
      c.add(k.text(x + 22, ry + 14, `💎 โบนัสเพชร +${t.bonus}% • ${t.rewards.join(' • ')}`, 6.8, '#c8b898', { wordWrap: { width: bw - 20 } }));
    });
    const oy = y + H - 34;
    c.add(k.button(x + 14, oy, 190, 22, `${s.supWall ? '☑' : '☐'} แสดงชื่อบนกำแพงผู้สนับสนุน`, () => { s.supWall = !s.supWall; saveGame(s); sfx.click(); this.rebuild(); }, { size: 8, color: 0x2a3a5a }));
    c.add(k.button(x + 212, oy, 150, 22, `${s.supHide ? '☑' : '☐'} ซ่อนป้ายชื่อบนหัว`, () => { s.supHide = !s.supHide; saveGame(s); sfx.click(); this.rebuild(); }, { size: 8, color: 0x2a3a5a }));
    c.add(k.text(x + W - 14, oy + 3, 'นับเฉพาะเงินที่จ่ายจริงในช่วง OBT\nของตกแต่งเท่านั้น ไม่เพิ่มพลัง', 6.5, '#8a7a60', { align: 'right' }).setOrigin(1, 0));
  }
  buildMail(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, now = Date.now(), box = mailOf(s);
    const W = Math.min(620, ui.VW - 12), H = 320;
    const { x, y, g } = this.window(c, W, H, '📬 จดหมาย');
    if (!box.length) { c.add(k.text(x + W / 2, y + H / 2 - 10, 'ยังไม่มีจดหมาย — ของขวัญและรางวัลจากทีมงานจะส่งมาที่นี่', 9, '#a89878').setOrigin(0.5)); return; }
    if (!box.some(m => m.id === this.mailSel)) this.mailSel = box[0].id;
    // left: the letters
    const lw = Math.min(230, W * 0.42), per = 7, pages = Math.ceil(box.length / per); this.mailPage = Math.min(this.mailPage, pages - 1);
    box.slice(this.mailPage * per, this.mailPage * per + per).forEach((m, i) => {
      const ry = y + 30 + i * 36, on = m.id === this.mailSel, live = mailLive(m, now), gift = hasGift(m) && !m.claimed && live;
      g.fillStyle(on ? 0x4a3a10 : 0x1a140e, 0.95).fillRoundedRect(x + 10, ry, lw, 32, 4).lineStyle(1, on ? 0xffd84a : gift ? 0xc89a4a : 0x4a3a2a, 1).strokeRoundedRect(x + 10, ry, lw, 32, 4);
      c.add(k.text(x + 18, ry + 7, gift ? '🎁' : !m.read ? '✉' : '📭', 12));
      c.add(k.text(x + 40, ry + 3, m.title.length > 22 ? m.title.slice(0, 21) + '…' : m.title, 8.5, gift || !m.read ? '#ffffff' : '#a89878'));
      c.add(k.text(x + 40, ry + 18, `${m.from} • ${new Date(m.at).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}${!live ? ' • หมดอายุ' : ''}`, 6.5, '#8a7a60'));
      const z = ui.add.zone(x + 10, ry, lw, 32).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { this.mailSel = m.id; if (!m.read) act('mailRead', { id: m.id }); sfx.click(); this.rebuild(); }); c.add(z);
    });
    if (pages > 1) for (let i = 0; i < pages; i++) c.add(k.button(x + 10 + i * 30, y + H - 30, 26, 18, String(i + 1), () => { this.mailPage = i; this.rebuild(); }, { size: 8, color: i === this.mailPage ? 0x6a4a10 : 0x2a1d12 }));
    // right: the letter
    const m = box.find(q => q.id === this.mailSel)!, rx = x + lw + 20, rw = W - lw - 30, live = mailLive(m, now);
    if (!m.read) act('mailRead', { id: m.id });
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(rx, y + 30, rw, H - 44, 5);
    c.add(k.text(rx + 10, y + 38, m.title, 11, '#ffd84a', { fontStyle: 'bold', wordWrap: { width: rw - 20 } }));
    c.add(k.text(rx + 10, y + 58, `จาก ${m.from} • ${new Date(m.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}`, 7.5, '#a89878'));
    const bodyT = k.text(rx + 10, y + 76, m.text || '—', 8.5, '#e8dcc0', { wordWrap: { width: rw - 20 } }); c.add(bodyT);
    if (m.loot?.length && !m.claimed) {   // 🌙 items from an offline trip that did not fit: their real icons, how many of each
      const gy = Math.max(y + 112, Math.ceil(bodyT.y + bodyT.height + 6)), gh = Math.max(60, y + H - 50 - gy), cs = 30, per = Math.max(1, Math.floor((rw - 24) / (cs + 4))), rows = Math.max(1, Math.floor((gh - 22) / (cs + 4)));
      g.fillStyle(0x3a2a10, 0.95).fillRoundedRect(rx + 8, gy, rw - 16, gh, 5).lineStyle(1, 0xffd84a, 1).strokeRoundedRect(rx + 8, gy, rw - 16, gh, 5);
      c.add(k.text(rx + 16, gy + 5, `🎁 ของในจดหมาย ${m.loot.reduce((a, i) => a + i.qty, 0)} ชิ้น`, 8, '#ffd84a'));
      const view: { id: string; qty: number; rar?: number }[] = [];   // (the same item and rarity shown once, with how many)
      for (const it of m.loot) { const v = view.find(q => q.id === it.id && q.rar === it.rar); if (v) v.qty += it.qty; else view.push({ id: it.id, qty: it.qty, rar: it.rar }); }
      view.sort((a, b) => (b.rar ?? -1) - (a.rar ?? -1));
      view.slice(0, per * rows).forEach((it, i) => {
        const def = itemDef(it.id), ix = rx + 14 + (i % per) * (cs + 4), iy = gy + 20 + Math.floor(i / per) * (cs + 4);
        k.iconSlot(g, ix, iy, cs, RARITY_COLORS[it.rar ?? def.rarity] ?? 0xffffff); c.add(this.ico(ix + cs / 2, iy + cs / 2, `icon_${def.icon}`, cs - 6));
        if (it.qty > 1) c.add(k.text(ix + cs - 1, iy + cs + 1, it.qty > 999 ? '999+' : String(it.qty), 7, '#ffffff', { stroke: '#000000', strokeThickness: 2 }).setOrigin(1, 1));
        const z = ui.add.zone(ix, iy, cs, cs).setOrigin(0).setInteractive({ useHandCursor: true }); z.on('pointerup', () => bus.emit(EV.TOAST, `${def.name}${it.qty > 1 ? ' x' + it.qty : ''}`, '#ffe7a0')); c.add(z);
      });
      if (view.length > per * rows && rw > 300) c.add(k.text(rx + rw - 16, gy + 5, `(แสดง ${per * rows}/${view.length} อย่าง)`, 7, '#c8b898').setOrigin(1, 0));
    } else if (hasGift(m)) {
      const gy = y + H - 104;
      g.fillStyle(m.claimed ? 0x1a2a1a : 0x3a2a10, 0.95).fillRoundedRect(rx + 8, gy, rw - 16, 50, 5).lineStyle(1, m.claimed ? 0x7ad88a : 0xffd84a, 1).strokeRoundedRect(rx + 8, gy, rw - 16, 50, 5);
      c.add(k.text(rx + 16, gy + 5, m.claimed ? '✔ รับแล้ว' : '🎁 ของในจดหมาย', 8, m.claimed ? '#9fffb0' : '#ffd84a'));
      c.add(k.text(rx + 16, gy + 20, giftText(m), 8.5, '#ffffff', { wordWrap: { width: rw - 32 } }));
      if (m.until) c.add(k.text(rx + rw - 14, gy + 5, live ? `หมดอายุ ${new Date(m.until).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}` : 'หมดอายุแล้ว', 7, live ? '#c8b898' : '#ff8a6a').setOrigin(1, 0));
    }
    const canClaim = hasGift(m) && !m.claimed && live, canDel = !canClaim;
    if (canClaim) c.add(k.button(rx + rw / 2 - 70, y + H - 44, 140, 24, '🎁 รับของ', () => {
      const r = act('mailClaim', { id: m.id });
      if (r === 'bag') { sfx.error(); bus.emit(EV.TOAST, m.loot?.length ? '🎒 กระเป๋าเต็มนะ — ของจะได้ตามจำนวนช่องว่าง เคลียร์กระเป๋าแล้วกลับมารับต่อ' : 'กระเป๋าเต็ม — ทิ้งหรือขายของก่อนแล้วกลับมารับ', '#ff8a8a'); return; }
      if (typeof r === 'object' && r.left) { sfx.click(); bus.emit(EV.TOAST, `🎁 ได้รับ ${r.got.length > 70 ? r.got.split(' • ').length + ' อย่าง' : r.got} — 🎒 กระเป๋าเต็มนะ เหลืออีก ${r.left} ชิ้นในจดหมาย กดรับต่อได้เมื่อมีช่องว่าง`, '#ffd84a'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild(); return; }
      if (typeof r !== 'object') { sfx.error(); bus.emit(EV.TOAST, 'รับไม่ได้', '#ff8a8a'); this.rebuild(); return; }
      sfx.levelUp(); bus.emit(EV.TOAST, `🎁 ได้รับ ${r.got.length > 70 ? r.got.split(' • ').length + ' อย่าง' : r.got}`, '#ffd84a'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
    }, { size: 10, color: 0x6a4a10 }));
    else c.add(k.button(rx + rw - 84, y + H - 40, 76, 20, '🗑 ลบจดหมาย', () => { act('mailDelete', { id: m.id }); this.mailSel = ''; this.rebuild(); }, { size: 8, color: 0x3a2a2a, disabled: !canDel }));
  }

  // ---------------- CBT GIFT ----------------
  buildCbt(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, online = isOnline(), got = cbtGot(s);
    const W = Math.min(460, ui.VW - 16), H = 270;
    const { x, y, g } = this.window(c, W, H, '🎁 ของขวัญผู้ทดสอบ CBT');
    c.add(k.text(x + W / 2, y + 30, 'ขอบคุณที่มาช่วยทดสอบเกม! รับได้บัญชีละ 1 ครั้ง', 9, '#ffe7a0').setOrigin(0.5, 0));
    const bx = x + 40, bw = W - 80, by = y + 52;
    g.fillStyle(got ? 0x1a2a1a : 0x3a2a10, 0.95).fillRoundedRect(bx, by, bw, 116, 6).lineStyle(2, got ? 0x7ad88a : 0xffd84a, 1).strokeRoundedRect(bx, by, bw, 116, 6);
    ([['👑', `VIP ${CBT_VIP_DAYS} วัน`], ['🏷', `ฉายา「${CBT_TITLE.title}」`], ['💰', `${CBT_PACK.gold.toLocaleString()} ทอง`], ['🧪', `ยาฟื้นพลังใหญ่ x${CBT_PACK.potL}`], ['📜', `ม้วนกลับหมู่บ้าน x${CBT_PACK.scroll}`]] as const)
      .forEach(([ic, line], j) => { c.add(k.text(bx + 20, by + 10 + j * 20, ic, 9)); c.add(k.text(bx + 42, by + 10 + j * 20, line, 9, got ? '#9fb89a' : '#ffffff')); });   // (an emoji in front makes the line measure short and lose its end)
    c.add(k.text(x + W / 2, by + 124, '⚠ ตอนเปิด OBT ข้อมูลทั้งหมดจาก CBT จะถูกล้าง\n(ยกเว้นของ limited ที่จะประกาศภายหลัง)', 8, '#ff9a8a', { align: 'center', padding: { right: 6 } }).setOrigin(0.5, 0));
    const label = got ? '✔ รับแล้ว' : !online ? 'ต้องเล่นแบบออนไลน์' : '🎁 รับของขวัญ';
    c.add(k.button(x + W / 2 - 80, y + H - 38, 160, 26, label, () => {
      if (this.busyAct) return; this.busyAct = true;
      actServer('cbtClaim', {}).then(r => {
        this.busyAct = false;
        if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, r.refused === 'claimed' ? 'รับไปแล้ว' : 'รับไม่ได้', '#ff8a8a'); }
        else { sfx.levelUp(); bus.emit(EV.TOAST, `🎁 ได้ VIP ${CBT_VIP_DAYS} วัน + ฉายา「${CBT_TITLE.title}」!`, '#ffd84a'); }
        saveGame(s); bus.emit(EV.STATE_CHANGED); if (this.cur === 'cbt') this.rebuild();
      });
    }, { size: 10, color: 0x6a4a10, disabled: got || !online }));
  }

  // ---------------- ALCHEMY (kitchen) ----------------
  buildAlchemy(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(640, ui.VW - 12), H = 340;
    const { x, y, g } = this.window(c, W, H, '⚗ ปรุงยาจากแร่');
    const kl = levelOf(s, 'kitchen'), el = activeElixir(s);
    c.add(k.text(x + 14, y + 30, `ครัว Lv${kl} • 💰${s.gold.toLocaleString()} • 🍖${s.res.food}` + (el ? `   ✨ ${el.name} เหลือ ${Math.ceil((el.until - Date.now()) / 60000)} นาที` : '   แร่หาได้จาก 🌿 ป่าดงดิบ (เหมือง)'), 8.5, el ? '#ff9cff' : '#ffe7a0'));
    // ⚗ (ผัดไข่เค็ม 30 Nov: "brew 10 at a time — I pressed a thousand times") how many each press: 1 / 10 / as many as possible
    ([[1, '×1'], [10, '×10'], [0, 'ทั้งหมด']] as const).forEach(([n, lb], j) => c.add(k.button(x + W - 14 - (3 - j) * 44, y + 26, 42, 17, lb, () => { this.brewN = n; this.rebuild(); }, { size: 8, color: this.brewN === n ? 0x1f5a2a : 0x2a1d12 })));
    c.add(k.text(x + W - 14 - 3 * 44 - 6, y + 30, 'ยาใหม่แทนยาเก่า', 7, '#a89878').setOrigin(1, 0));
    const cols = 2, rows = Math.ceil(RECIPES.length / cols), top = y + 46, cw = (W - 28 - 6) / cols, ch = (H - 56 - 4 * (rows - 1)) / rows;   // (the stamina tonic made it 11 recipes)
    RECIPES.forEach((r, i) => {
      const d = itemDef(r.out), cx = x + 14 + (i % cols) * (cw + 6), cy = top + Math.floor(i / cols) * (ch + 4);
      const f = canBrew(s, r), rc = '#' + RARITY_COLORS[d.rarity].toString(16).padStart(6, '0');
      g.fillStyle(d.rarity >= 3 ? 0x2a1236 : 0x22180f, 0.95).fillRoundedRect(cx, cy, cw, ch, 4).lineStyle(1, RARITY_COLORS[d.rarity], d.rarity >= 3 ? 1 : 0.5).strokeRoundedRect(cx, cy, cw, ch, 4);
      k.iconSlot(g, cx + 4, cy + (ch - 34) / 2, 34, RARITY_COLORS[d.rarity], false);
      if (ui.textures.exists(`icon_${d.icon}`)) c.add(this.ico(cx + 21, cy + ch / 2, `icon_${d.icon}`, 34));
      const have = countItem(s, r.out);
      c.add(k.text(cx + 44, cy + 1, d.name + (have ? ` (มี ${have})` : ''), 9, rc));
      c.add(k.fit(k.text(cx + 44, cy + 13, d.stamina ? 'ฟื้นแรงเก็บของ 300 + แรงล่า 100 • วันละ 3 ขวด' : d.desc, 7, '#e8dcc0'), cw - 100));   // (one line: a 2nd line ran under the ore icons)
      let nx = cx + 44; const ny = cy + ch - 13;
      for (const [id, n] of Object.entries(r.need)) {
        const ok = countItem(s, id) >= n, dd = itemDef(id);
        if (ui.textures.exists(`icon_${dd.icon}`)) { const im = ui.add.image(nx + 6, ny + 6, `icon_${dd.icon}`); im.setScale(11 / Math.max(im.width, im.height)); c.add(im); }   // (11 px: 13 covered the line above)
        const t = k.text(nx + 13, ny, `${countItem(s, id)}/${n}`, 7, ok ? '#9fffb0' : '#ff8a6a'); c.add(t); nx += 16 + t.width;
      }
      c.add(k.text(nx + 2, ny, `💰${r.gold} 🍖${r.food}`, 7, s.gold >= r.gold && s.res.food >= r.food ? '#ffe7a0' : '#ff8a6a'));
      const lock = kl < r.kitchen;
      const want = this.brewN || brewMax(s, r), many = this.brewN !== 1;
      c.add(k.button(cx + cw - 52, cy + 6, 46, 22, lock ? `🔒ครัว${r.kitchen}` : many ? `ปรุง×${Math.max(1, want)}` : 'ปรุง', () => {
        const res0 = act('brew', { out: r.out, n: Math.max(1, want) });
        const res = typeof res0 === 'object' && res0 && 'made' in res0 ? (res0.made ? 'ok' : res0.stop ?? 'items') : res0, made = typeof res0 === 'object' && res0 && 'made' in res0 ? res0.made : 1;
        if (res === 'ok') {
          sfx.upgradeOk(); bus.emit(EV.TOAST, `ปรุงสำเร็จ! ${d.name}${made > 1 ? ` ×${made}` : ''} — ดื่มได้ในกระเป๋า`, rc);
          const st = typeof res0 === 'object' && res0 && 'stop' in res0 ? res0.stop : null;
          if (st && made < want) bus.emit(EV.TOAST, `หยุดที่ ×${made}: ${({ items: 'แร่หมด', gold: 'ทองหมด', food: 'อาหารหมด', bag: 'กระเป๋าเต็ม', kitchen: 'ครัวเลเวลไม่ถึง' } as Record<string, string>)[st] ?? ''}`, '#ffd8a0');
          bus.emit(EV.STATE_CHANGED); saveGame(s); this.rebuild();
        }
        else if (refused(res)) { sfx.error(); bus.emit(EV.TOAST, '🍲 โรงครัวกลางพัง — ช่วยกันซ่อมก่อนถึงจะปรุงได้', '#ff8a8a'); }
        else { sfx.error(); bus.emit(EV.TOAST, { kitchen: `ต้องอัปเกรดครัวเป็น Lv${r.kitchen}`, items: 'แร่ไม่พอ — ไปขุดที่เหมืองใน 🌿 ป่าดงดิบ', gold: 'ทองไม่พอ', food: 'อาหารไม่พอ — ล่าสัตว์ใน 🌿 ป่าดงดิบ', bag: 'กระเป๋าเต็ม' }[res], '#ff8a8a'); }
      }, { size: lock ? 7 : 9.5, color: d.rarity >= 3 ? 0x6a1a8a : 0x5a3a10, disabled: lock || !!f }));
    });
  }

  // ---------------- UI SETTINGS ----------------
  /** a slider the player drags (not just taps): track, gold fill, knob, live value; onDone when let go */
  slider(c: Phaser.GameObjects.Container, x: number, y: number, w: number, v: number, lo: number, hi: number, fmt: (v: number) => string, onMove: (v: number) => void, onDone: (v: number) => void) {
    const ui = this.ui, k = this.k, g = ui.add.graphics(), lab = k.text(x + w + 10, y - 7, fmt(v), 10, '#ffe7a0');
    let cur = v;
    const draw = () => {
      const f = (cur - lo) / (hi - lo), kx = x + f * w;
      g.clear().fillStyle(0x0b0805, 0.9).fillRoundedRect(x - 2, y - 5, w + 4, 10, 5).fillStyle(0x3a2a18, 1).fillRoundedRect(x, y - 3, w, 6, 3)
        .fillStyle(0xd9b45a, 1).fillRoundedRect(x, y - 3, Math.max(6, f * w), 6, 3)
        .fillStyle(0x1a1006, 1).fillCircle(kx, y, 9).fillStyle(0xffe7a0, 1).fillCircle(kx, y, 7).fillStyle(0xd9b45a, 1).fillCircle(kx, y, 4);
      lab.setText(fmt(cur));
    };
    const zone = ui.add.zone(x - 12, y - 14, w + 24, 28).setOrigin(0).setInteractive({ useHandCursor: true });
    let drag = false;
    const at = (p: Phaser.Input.Pointer) => {
      const pt = zone.getWorldTransformMatrix().applyInverse(p.worldX, p.worldY);   // (the window may be scaled: use the zone's own space)
      const f = Math.max(0, Math.min(1, (pt.x - 12) / w)); cur = Math.round((lo + f * (hi - lo)) * 100) / 100; draw(); onMove(cur);
    };
    zone.on('pointerdown', (p: Phaser.Input.Pointer) => { drag = true; at(p); });
    const move = (p: Phaser.Input.Pointer) => { if (drag && p.isDown) at(p); };
    const up = () => { if (drag) { drag = false; onDone(cur); } };
    ui.input.on('pointermove', move); ui.input.on('pointerup', up); ui.input.on('pointerupoutside', up);
    zone.once('destroy', () => { ui.input.off('pointermove', move); ui.input.off('pointerup', up); ui.input.off('pointerupoutside', up); });
    draw(); c.add([g, zone, lab]);
  }
  buildUiOpt(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k, o = uiOpt(s);
    const W = 340, H = 390;
    const { x, y } = this.window(c, W, H, 'ตั้งค่าเสียง & UI');
    const apply = () => { saveGame(s); bus.emit(EV.STATE_CHANGED); (ui as unknown as { applyUiOpt?: () => void }).applyUiOpt?.(); };
    const pct = (v: number) => Math.round(v * 100) + '%';
    let yy = y + 48;
    const row = (label: string, key: 'vol' | 'scale' | 'btn' | 'alpha' | 'zoom', live?: (v: number) => void) => {
      c.add(k.text(x + 18, yy - 7, label, 9.5, '#f3e6c4'));
      const [lo, hi] = RANGES[key];
      this.slider(c, x + 130, yy, 140, o[key], lo, hi, pct, v => live?.(v), v => {
        setUiOpt(s, { [key]: v } as Partial<UiOpt>);
        if (key === 'vol') { s.sfx = v > 0; audioState.sfx = s.sfx; saveGame(s); sfx.coinSoft(); return; }   // (sound: no need to redraw the screen)
        if (key === 'zoom') { saveGame(s); bus.emit('td:zoom', v, false); return; }
        apply();
      });
      yy += 40;
    };
    row('🔊 เสียงเอฟเฟกต์', 'vol', v => { setVolume(v); audioState.sfx = v > 0; });
    row('🔍 ซูมกล้อง', 'zoom', v => bus.emit('td:zoom', v, false));
    row('🖥 ขนาด UI', 'scale');
    row('⚔ ขนาดปุ่มต่อสู้', 'btn');
    row('🌫 ความชัดแถบบน', 'alpha');
    c.add(k.text(x + 18, yy - 6, 'ลากปุ่มกลมเพื่อปรับ • ขนาด UI เปลี่ยนเมื่อปล่อยนิ้ว • ซูมในเกม: สองนิ้วถ่าง/หุบ หรือหมุนลูกกลิ้งเมาส์', 7.5, '#a89878', { wordWrap: { width: W - 36 } }));
    yy += 8;
    yy += 12;
    // director: for weak phones — a frame cap and low graphics
    const gfxNow = () => applyGfx(ui.game, uiOpt(s));
    c.add(k.button(x + 18, yy, 130, 22, `🎞 FPS: ${o.fps === 30 ? '30 (ประหยัดเครื่อง)' : '60'}`, () => { setUiOpt(s, { fps: o.fps === 30 ? 60 : 30 }); gfxNow(); apply(); }, { size: 8.5 }));
    c.add(k.button(x + 156, yy, 166, 22, `🖼 กราฟิก: ${o.low ? 'ต่ำ (ลื่นขึ้น)' : 'สูง'}`, () => { setUiOpt(s, { low: !o.low }); gfxNow(); apply(); bus.emit(EV.TOAST, 'เปลี่ยนกราฟิกแล้ว — บางส่วนมีผลเมื่อเปลี่ยนแผนที่', '#c8e8ff'); }, { size: 8.5 }));
    yy += 30;
    // (players 9 Dec) quiet rare drops · a power-save screen to leave the game running · install as an app
    c.add(k.button(x + 18, yy, 130, 22, `✨ ของหายาก: ${o.quiet ? 'แสงเบา' : 'แสงเต็ม'}`, () => { setUiOpt(s, { quiet: !o.quiet }); apply(); }, { size: 8.5 }));
    c.add(k.button(x + 156, yy, 166, 22, '🌙 พักหน้าจอ (ประหยัดเครื่อง)', () => { this.close(); enterSaver(ui.game); }, { size: 8.5, color: 0x2a2a5a }));
    yy += 30;
    c.add(k.button(x + 18, yy, 304, 22, '📲 ติดตั้งเป็นแอป (หน้าต่างของตัวเอง)', () => { void installApp().then(r => bus.emit(EV.TOAST, r === 'done' ? 'เปิดเป็นแอปอยู่แล้ว' : r === 'prompt' ? 'กด "ติดตั้ง" ที่หน้าต่างที่ขึ้นมา' : 'คอม: Chrome/Edge เมนู ⋮ → ติดตั้ง Mourncrown • iPhone: ปุ่มแชร์ → เพิ่มลงหน้าจอโฮม', '#ffe7a0')); }, { size: 8.5, color: 0x1f3a5a }));
    yy += 30;
    c.add(k.button(x + 18, yy, 130, 22, `ชื่อบนหัวชาวบ้าน: ${o.names ? 'แสดง' : 'ซ่อน'}`, () => { setUiOpt(s, { names: !o.names }); apply(); }, { size: 8.5 }));
    c.add(k.button(x + 156, yy, 80, 22, 'ค่าเริ่มต้น', () => { setUiOpt(s, { scale: 0.9, btn: 1, alpha: 1, names: true, vol: 0.8, zoom: 1, fps: 60, low: false, quiet: false }); applyGfx(ui.game, uiOpt(s)); setVolume(0.8); bus.emit('td:zoom', 1, false); s.sfx = true; audioState.sfx = true; apply(); }, { size: 8.5, color: 0x5a3a1a }));
    c.add(k.button(x + W - 96, yy, 80, 22, '◀ กลับเมนู', () => this.open('menu'), { size: 8.5 }));
  }

  // ---------------- DIALOG ----------------
  buildDialog(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const info = NPC_INFO[this.dialogNpc];
    const W = Math.min(520, ui.VW - 20), H = 110;
    const x = ui.VW / 2 - W / 2, y = 360 - H - 8;
    const g = ui.add.graphics();
    k.frame(g, x, y, W, H, 0.96);
    const blocker = ui.add.zone(x, y, W, H).setOrigin(0).setInteractive();
    c.add([blocker, g]);
    g.fillStyle(0x0a0705, 1).fillRoundedRect(x + 10, y + 10, 64, 64, 4);
    g.lineStyle(1.5, GOLD, 1).strokeRoundedRect(x + 10, y + 10, 64, 64, 4);
    // portrait: the villager's PixelLab character (elder np1, merchant np2, smith np3)
    const pk = `c_${({ elder: 'np1', merchant: 'np2', smith: 'np3' } as Record<string, string>)[this.dialogNpc] ?? 'np1'}_idle`;
    const por = ui.add.image(x + 42, y + 72, ui.textures.exists(pk) ? pk : '__DEFAULT', 0).setOrigin(0.5, 1);
    por.setScale(58 / por.height);
    c.add(por);
    c.add(k.text(x + 42, y + 78, info.name, 8.5, '#ffd84a').setOrigin(0.5, 0));
    c.add(k.text(x + 84, y + 10, this.dialogText, 9.5, '#f3e6c4', { wordWrap: { width: W - 96 }, lineSpacing: 3 }));
    const btns: [string, () => void, number?][] = [];
    if (this.dialogNpc === 'elder') {
      if (nextForm(s) !== null) btns.push(['✨ เปลี่ยนร่าง', () => this.open('job'), 0x6a3a8a]);
      const a = activeQuest(s);
      if (a?.status === 'ready') btns.push(['✔ ส่งภารกิจ', () => {
        const def = QUEST_BY_ID[a.id], qx = questExp(s, a.id);
        const lv = act('completeQuest', { id: a.id });
        if (lv < 0) { bus.emit(EV.TOAST, 'ของไม่ครบ', '#ff8a8a'); return; }
        sfx.levelUp();
        bus.emit(EV.TOAST, `สำเร็จ! +${qx} EXP +${def.reward.gold} G`, '#9fffb0');
        for (const it of def.reward.items ?? []) bus.emit(EV.TOAST, `ได้รับ ${itemDef(it.id).name} x${it.qty}`, '#6fb6ff');
        if (lv > 0) bus.emit(EV.LEVEL_UP, s.level);
        this.dialogText = def.done;
        saveGame(s);
        bus.emit(EV.STATE_CHANGED);
      }, 0x1f4a2a]);
      else if (!a) {
        const n = nextAvailable(s, 'elder');
        if (n && s.level >= n.minLevel) btns.push(['📜 รับภารกิจ', () => { act('acceptQuest', { id: n.id }); sfx.pickup(); bus.emit(EV.TOAST, `รับภารกิจ: ${n.title}`, '#ffe7a0'); this.close(); bus.emit(EV.STATE_CHANGED); }, 0x1f3a5a]);
      }
    } else if (this.dialogNpc === 'merchant') btns.push(['🛒 ร้านค้า', () => { this.shopTab = 'buy'; this.open('shop'); }, 0x1f3a5a]);
    else {
      btns.push(['⚒ ตีบวก', () => this.open('smith'), 0x6a3a10]);
      const fp = s.buildings.find(b => b.type === 'forge');
      if (fp) btns.push(['🔥 หลอมของ', () => { this.plot = fp.plot; this.open('plot'); }, 0x7a2a10]);
    }
    btns.push(['ลาก่อน', () => this.close()]);
    btns.forEach(([label, cb, col], i) => c.add(k.button(x + W - 10 - (btns.length - i) * 104, y + H - 32, 98, 24, label, cb, { size: 9.5, color: col })));
  }

  // ---------------- SHOP ----------------
  buildShop(c: Phaser.GameObjects.Container) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(560, ui.VW - 20), H = 320;
    const { x, y, g } = this.window(c, W, H, 'ร้านค้าของมิร่า');
    c.add(k.button(x + 14, y + 28, 70, 20, 'ซื้อ', () => { this.shopTab = 'buy'; this.selUid = null; this.rebuild(); }, { size: 9.5, color: this.shopTab === 'buy' ? 0x6a4a10 : 0x2a1d12 }));
    c.add(k.button(x + 88, y + 28, 70, 20, 'ขาย', () => { this.shopTab = 'sell'; this.selUid = null; this.rebuild(); }, { size: 9.5, color: this.shopTab === 'sell' ? 0x6a4a10 : 0x2a1d12 }));
    if (this.shopTab === 'sell') c.add(k.button(x + 170, y + 28, 92, 20, this.multiSell ? '☑ เลือกหลายชิ้น' : '☐ เลือกหลายชิ้น', () => { this.multiSell = !this.multiSell; this.multiPick.clear(); this.multiConfirm = false; this.selUid = null; this.rebuild(); }, { size: 8.5, color: this.multiSell ? 0x6a4a10 : 0x2a1d12 }));
    c.add(ui.add.image(x + W - 90, y + 38, 'icon_gold').setScale(0.4));
    c.add(k.text(x + W - 80, y + 31, s.gold.toLocaleString() + ' G', 10, '#ffd84a'));
    const top = y + 54;
    if (this.shopTab === 'buy') {
      const cols = 2, cw = (W - 34) / cols, ch = 40, per = 10, pages = Math.ceil(SHOP_STOCK.length / per);
      this.shopPage = Math.min(this.shopPage, pages - 1);
      if (pages > 1) {
        c.add(k.button(x + 170, y + 28, 30, 20, '◀', () => { this.shopPage = (this.shopPage + pages - 1) % pages; this.rebuild(); }, { size: 9.5 }));
        c.add(k.text(x + 216, y + 31, `${this.shopPage + 1}/${pages}`, 9, '#ffe7a0').setOrigin(0.5, 0));
        c.add(k.button(x + 232, y + 28, 30, 20, '▶', () => { this.shopPage = (this.shopPage + 1) % pages; this.rebuild(); }, { size: 9.5 }));
      }
      SHOP_STOCK.slice(this.shopPage * per, this.shopPage * per + per).forEach((id, i) => {
        const def = itemDef(id);
        const cx = x + 14 + (i % cols) * (cw + 6), cy = top + Math.floor(i / cols) * (ch + 4);
        g.fillStyle(0x2a1d12, 0.85).fillRoundedRect(cx, cy, cw, ch, 3);
        g.lineStyle(1, RARITY_COLORS[def.rarity], 0.6).strokeRoundedRect(cx, cy, cw, ch, 3);
        c.add(this.ico(cx + 20, cy + ch / 2, `icon_${def.icon}`, 30));
        c.add(k.text(cx + 38, cy + 4, def.name, 9, '#' + RARITY_COLORS[def.rarity].toString(16).padStart(6, '0')));
        c.add(k.text(cx + 38, cy + 20, statLines(def).join('  ') || def.desc, 7, '#c8b898', { wordWrap: { width: cw - 110 } }));
        const sd = (s as unknown as { shopDay?: { d: string; shards: number } }), today = dayKey();
        if (sd.shopDay?.d !== today) sd.shopDay = { d: today, shards: 0 };
        const pl = potLeft(s, id), capped = (id === 'mana_shard' && sd.shopDay.shards >= SHOP_SHARD_DAILY) || pl < 1;
        const can = s.gold >= def.price && !capped;
        if (id === 'mana_shard') c.add(k.text(cx + cw - 70, cy + ch - 9, `วันนี้ ${sd.shopDay.shards}/${SHOP_SHARD_DAILY}`, 6.5, capped ? '#ff8a6a' : '#c8b898').setOrigin(1, 0.5));
        else if (SHOP_POT_DAILY[id]) c.add(k.text(cx + cw - 70, cy + ch - 9, `วันนี้เหลือ ${pl}/${SHOP_POT_DAILY[id]}`, 6.5, capped ? '#ff8a6a' : '#c8b898').setOrigin(1, 0.5));
        c.add(k.button(cx + cw - 66, cy + 9, 60, 22, `${def.price} G`, () => {
          const most = Math.min(def.stack ? 99 : 1, Math.floor(s.gold / Math.max(1, def.price)), id === 'mana_shard' ? SHOP_SHARD_DAILY - sd.shopDay!.shards : Math.min(99, pl));
          const buy = (n: number) => {
          const br = act('shopBuy', { id, qty: n });
          if (refused(br)) { sfx.error(); bus.emit(EV.TOAST, ({ gold: 'ทองไม่พอ', bag: 'กระเป๋าเต็ม', cap: SHOP_POT_DAILY[id] ? 'วันนี้ร้านขายยานี้ครบแล้ว — หาซื้อในตลาด หรือปรุงที่ครัว' : 'วันนี้ซื้อครบแล้ว' } as Record<string, string>)[br.refused] ?? 'ซื้อไม่ได้', '#ff8a8a'); return; }
          sfx.coin(); bus.emit(EV.TOAST, `ซื้อ ${def.name}${n > 1 ? ' x' + n : ''}`, '#9fffb0'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
          };
          if (most > 1) askQty({ title: `ซื้อ ${def.name} (ชิ้นละ ${def.price} G)`, price: def.price, max: most }, buy); else buy(1);   // (stacks: how many — director)
        }, { size: 9, disabled: !can, color: 0x5a3a10 }));
      });
    } else {
      // sell grid + detail
      const cols = 7, cs = 30;
      s.inventory.forEach((it, i) => {
        const def = itemDef(it.id);
        const cx = x + 14 + (i % cols) * (cs + 3), cy = top + Math.floor(i / cols) * (cs + 3);
        k.iconSlot(g, cx, cy, cs, RARITY_COLORS[def.rarity], it.uid === this.selUid);
        c.add(this.ico(cx + cs / 2, cy + cs / 2, `icon_${def.icon}`, cs));
        if (it.qty > 1) c.add(k.text(cx + cs - 2, cy + cs - 1, String(it.qty), 7.5, '#ffffff').setOrigin(1, 1));
        if (isEquipped(s, it.uid)) c.add(k.text(cx + 2, cy + 1, 'E', 7, '#ffd84a'));
        if (this.multiSell && this.multiPick.has(it.uid)) { g.lineStyle(2, 0x7aff8a, 1).strokeRect(cx + 1, cy + 1, cs - 2, cs - 2); c.add(k.text(cx + cs - 2, cy + 1, '✔', 9, '#7aff8a').setOrigin(1, 0)); }
        const z = ui.add.zone(cx, cy, cs, cs).setOrigin(0).setInteractive();
        z.on('pointerup', () => {
          sfx.click(); this.selUid = it.uid;
          if (this.multiSell) {
            this.multiConfirm = false;
            if (isEquipped(s, it.uid)) bus.emit(EV.TOAST, '⚠ ใส่อยู่ — ถอดก่อนจึงจะขายได้', '#ff9a8a');
            else if (this.multiPick.has(it.uid)) this.multiPick.delete(it.uid); else this.multiPick.add(it.uid);
          }
          this.rebuild();
        });
        c.add(z);
      });
      const dx = x + 14 + cols * (cs + 3) + 6;
      this.itemDetail(c, g, dx, top, x + W - 14 - dx, H - 66, 'sell');
      // quick bulk sale of unequipped gear up to a rarity (tap twice to confirm)
      const junk = s.inventory.filter(it => { const d = itemDef(it.id); return isGearType(d.type) && !isEquipped(s, it.uid) && d.rarity <= this.junkRar; });   // (the same rule as the server's sellJunk: the item's own rarity)
      const jg = junk.reduce((a, it) => a + sellPrice(it) * it.qty, 0);
      if (this.multiSell) {   // the ticked items: whole stacks, never what is worn
        const picked = s.inventory.filter(it => this.multiPick.has(it.uid) && !isEquipped(s, it.uid));
        const pg = picked.reduce((a, it) => a + sellPrice(it) * it.qty, 0);
        c.add(k.button(x + 14, y + H - 34, 96, 22, picked.length ? 'ล้างที่เลือก' : 'แตะช่องเพื่อติ๊ก', () => { this.multiPick.clear(); this.multiConfirm = false; this.rebuild(); }, { size: 8, disabled: !picked.length }));
        c.add(k.button(x + 114, y + H - 34, cols * (cs + 3) - 100, 22, this.multiConfirm ? `ยืนยัน! ขาย ${picked.length} รายการ (+${pg.toLocaleString()} G)` : `ขายที่ติ๊ก ${picked.length} รายการ (+${pg.toLocaleString()} G)`, () => {
          if (!this.multiConfirm) { this.multiConfirm = true; this.rebuild(); return; }
          let n = 0, gold = 0;
          for (const it of picked) { const got = act('sell', { uid: it.uid, qty: it.qty }) as number; if (got) { n++; gold += got; } }
          this.multiPick.clear(); this.multiConfirm = false; this.selUid = null;
          if (n) { sfx.coin(); bus.emit(EV.TOAST, `ขาย ${n} รายการ ได้ ${gold.toLocaleString()} G`, '#ffd84a'); refreshCollect(s); saveGame(s); bus.emit(EV.STATE_CHANGED); } else sfx.error();
          this.rebuild();
        }, { size: 8.5, color: this.multiConfirm ? 0x8a2a1a : 0x5a3a10, disabled: !picked.length }));
        return;
      }
      c.add(k.button(x + 14, y + H - 34, 96, 22, `ระดับ: ${['Common', '≤ Uncommon', '≤ Rare'][this.junkRar]}`, () => { this.junkRar = (this.junkRar + 1) % 3; this.junkConfirm = false; this.rebuild(); }, { size: 8 }));
      c.add(k.button(x + 114, y + H - 34, cols * (cs + 3) - 100, 22, this.junkConfirm ? `ยืนยัน! ขาย ${junk.length} ชิ้น (+${jg.toLocaleString()} G)` : `ขายอุปกรณ์ที่ไม่ได้ใส่ ${junk.length} ชิ้น`, () => {
        if (!this.junkConfirm) { this.junkConfirm = true; this.rebuild(); return; }
        const r = act('sellJunk', { maxRar: this.junkRar }); this.junkConfirm = false; this.selUid = null;
        if (r.count) { sfx.coin(); bus.emit(EV.TOAST, `ขาย ${r.count} ชิ้น ได้ ${r.gold.toLocaleString()} G`, '#ffd84a'); saveGame(s); bus.emit(EV.STATE_CHANGED); }
        this.rebuild();
      }, { size: 8.5, color: this.junkConfirm ? 0x8a2a1a : 0x5a3a10, disabled: !junk.length }));
    }
  }

  // ---------------- SMITH ----------------
  /** smelt = 🔥 the smelter building (director 7 Dec: fusion moved out of the forge into its own permanent building) */
  buildSmith(c: Phaser.GameObjects.Container, smelt = false) {
    const s = S(), ui = this.ui, k = this.k;
    const W = Math.min(520, ui.VW - 20), H = 300;
    const { x, y, g } = this.window(c, W, H, smelt ? '🔥 โรงหลอมรวม' : 'โรงตีเหล็กของบรอม');
    if (!smelt && this.smithMode === 'fuse') this.smithMode = 'up';
    if (smelt && Date.now() - fuseGate.t > 60000) { fuseGate.t = Date.now(); void callServer('fuseInfo', {}).then(r => { const on = !refused(r as never) && !!(r as { on?: boolean })?.on; if (on !== fuseGate.on) { fuseGate.on = on; if (this.cur === 'smelt') this.rebuild(); } }); }
    const cv = this.smithMode === 'cv', fz = this.smithMode === 'fuse';
    if (fz) this.fzSel = this.fzSel.filter(u => !fuseOk(s, u));
    const gear = s.inventory.filter(i => isGearType(itemDef(i.id).type) && (!cv || (itemDef(i.id).type === 'weapon' && !!itemDef(i.id).cls)));   // (🗡 change mode: weapons only)
    if (fz) gear.sort((a, b) => Number(!!fuseOk(s, a.uid)) - Number(!!fuseOk(s, b.uid)) || rarOf(a) - rarOf(b) || Number(!!a.set) - Number(!!b.set));   // (🔥 what can go in first, by rarity)
    const mv = this.smithMode === 'move';
    c.add(k.text(x + 14, y + 30, mv || cv || fz ? `💎 ${((s as unknown as { diamonds?: number }).diamonds ?? 0).toLocaleString()}   ทอง: ${s.gold.toLocaleString()} G` : `ผลึกมานา: ${countItem(s, 'mana_shard')}   ทอง: ${s.gold.toLocaleString()} G`, 9, '#ffe7a0'));
    // ⚒ (director 30 Nov — llSJllSJ / BaNaNa) two modes: upgrade / move the + to another piece (systems/upgMove.ts)
    if (!smelt) ([['up', '⚒ ตีบวก'], ['move', '🔀 ย้าย +'], ['cv', '🗡 เปลี่ยนอาวุธ']] as const).forEach(([m, lb], j) => c.add(k.button(x + 14 + j * 72, y + H - 30, 68, 20, lb, () => { this.smithMode = m; this.fzSel = []; this.fzSlot = null; this.mvTo = null; this.cvTo = null; this.fusePick = false; this.fodder = []; this.rebuild(); }, { size: 8, color: this.smithMode === m ? 0x6a4a10 : 0x2a1d12 })));
    const cols = 6, cs = 32, top = y + 48, per = cols * 6, pages = Math.max(1, Math.ceil(gear.length / per));   // (6 rows: the mode buttons stay clear — more pieces turn the page)
    this.smPage = Math.min(this.smPage, pages - 1);
    if (pages > 1) { const px = x + 14 + cols * (cs + 4) - 4; c.add(k.button(px - 74, y + 26, 22, 16, '◀', () => { this.smPage = (this.smPage + pages - 1) % pages; this.rebuild(); }, { size: 8 })); c.add(k.text(px - 37, y + 34, `${this.smPage + 1}/${pages}`, 8, '#ffe7a0').setOrigin(0.5)); c.add(k.button(px - 22, y + 26, 22, 16, '▶', () => { this.smPage = (this.smPage + 1) % pages; this.rebuild(); }, { size: 8 })); }
    gear.slice(this.smPage * per, this.smPage * per + per).forEach((it, i) => {
      const def = itemDef(it.id);
      const cx = x + 14 + (i % cols) * (cs + 4), cy = top + Math.floor(i / cols) * (cs + 4);
      k.iconSlot(g, cx, cy, cs, RARITY_COLORS[def.rarity], it.uid === this.selUid);
      c.add(this.ico(cx + cs / 2, cy + cs / 2, `icon_${def.icon}`, cs));
      if (it.upg && !k.glyphs(c, cx + cs - 2, cy + 1.5, '+' + it.upg, 7, 1)) c.add(k.text(cx + cs - 2, cy + 1, '+' + it.upg, 7.5, '#9fffb0').setOrigin(1, 0));
      if (isEquipped(s, it.uid)) c.add(k.text(cx + 2, cy + 1, 'E', 7, '#ffd84a'));
      const picking = !mv && this.fusePick && this.selUid !== null, ok = picking && fodderOk(s, it.uid, this.selUid!), chosen = this.fodder.includes(it.uid);
      if (mv && this.selUid !== null && it.uid !== this.selUid) {   // 🔀 where the + can go: green; the chosen target: gold
        const f = moveCheck(s, this.selUid, it.uid);
        if (it.uid === this.mvTo) g.lineStyle(2.5, 0xffd84a, 1).strokeRoundedRect(cx - 1, cy - 1, cs + 2, cs + 2, 4);
        else if (!f || ['today', 'diamonds', 'gold'].includes(f)) g.lineStyle(1.5, 0x9fffb0, 0.9).strokeRoundedRect(cx - 1, cy - 1, cs + 2, cs + 2, 4);
        else g.fillStyle(0x000000, 0.55).fillRoundedRect(cx, cy, cs, cs, 4);
      }
      if (picking) { if (chosen) g.lineStyle(2.5, 0xff7a3a, 1).strokeRoundedRect(cx - 1, cy - 1, cs + 2, cs + 2, 4); else if (ok) g.lineStyle(1.5, 0x9fffb0, 0.9).strokeRoundedRect(cx - 1, cy - 1, cs + 2, cs + 2, 4); else g.fillStyle(0x000000, 0.55).fillRect(cx, cy, cs, cs); }
      if (chosen) c.add(k.text(cx + cs / 2, cy + cs / 2, '🔥', 14).setOrigin(0.5));
      if (fz && it.set) c.add(k.text(cx + 2, cy + cs - 10, '⚜', 8, '#9fffb0'));
      if (fz) { if (this.fzSel.includes(it.uid)) { g.lineStyle(2.5, 0xff7a3a, 1).strokeRoundedRect(cx - 1, cy - 1, cs + 2, cs + 2, 4); c.add(k.text(cx + cs / 2, cy + cs / 2, '🔥', 14).setOrigin(0.5)); } else if (fuseOk(s, it.uid)) g.fillStyle(0x000000, 0.55).fillRect(cx, cy, cs, cs); }
      const z = ui.add.zone(cx, cy, cs, cs).setOrigin(0).setInteractive();
      z.on('pointerup', () => {
        sfx.click(); this.fuseConfirm = false;
        if (cv) { this.selUid = it.uid; this.cvTo = null; this.rebuild(); return; }   // 🗡 the weapon to change
        if (fz) {   // 🔥 tap = in / out of the fusion
          const f = fuseOk(s, it.uid), r = fuseKind(it), f0 = this.fzSel.length ? s.inventory.find(q => q.uid === this.fzSel[0]) : undefined, r0 = f0 ? fuseKind(f0) : r;
          if (this.fzSel.includes(it.uid)) this.fzSel = this.fzSel.filter(u => u !== it.uid);
          else if (f) bus.emit(EV.TOAST, f === 'equipped' ? 'ถอดออกก่อน (สวมอยู่)' : f === 'blessed' ? 'ชิ้นที่ผนึกหัวใจเทพใส่ไม่ได้' : 'ใส่ได้เฉพาะ Rare / Super Rare / Legend / SL / SSL (ไม่ใช่เซ็ต)', '#ff9a6a');
          else if (r !== r0) bus.emit(EV.TOAST, r === FUSE_SLSET || r0 === FUSE_SLSET ? 'SL ชิ้นเซ็ต หลอมแยกกับ SL ธรรมดา' : r === FUSE_SSL || r0 === FUSE_SSL ? 'SSL หลอมกับ SSL เท่านั้น' : 'ต้องเป็นระดับเดียวกันทั้งหมด', '#ff9a6a');
          else if (this.fzSel.length >= fuseMax(r0)) bus.emit(EV.TOAST, `ใส่ได้สูงสุด ${fuseMax(r0)} ชิ้น`, '#ff9a6a');
          else this.fzSel = [...this.fzSel, it.uid];
          this.rebuild(); return;
        }
        if (mv) {   // 🔀 first the piece whose + moves, then where it goes
          if (this.selUid === null || it.uid === this.selUid || (!it.upg && this.mvTo === null && !s.inventory.find(q => q.uid === this.selUid)?.upg)) { this.selUid = it.uid; this.mvTo = null; }
          else { const f = moveCheck(s, this.selUid, it.uid); if (f && !['today', 'diamonds', 'gold'].includes(f)) { if (it.upg) { this.selUid = it.uid; this.mvTo = null; } else bus.emit(EV.TOAST, ({ rarity: 'ต้องเป็นระดับเดียวกัน', slot: 'ต้องเป็นช่องเดียวกัน (อาวุธ→อาวุธ, หมวก→หมวก)', lower: 'ชิ้นปลายทางต้อง + ต่ำกว่า', max: 'ย้ายได้ถึง +10 เท่านั้น', none: 'ชิ้นนี้ยังไม่มี +', down: 'ย้าย + จาก SSL ลง SL ไม่ได้' } as Record<string, string>)[f] ?? 'ย้ายไปชิ้นนี้ไม่ได้', '#ff9a6a'); } else this.mvTo = it.uid; }
          this.rebuild(); return;
        }
        if (picking) {   // 🔥 choosing what to sacrifice
          if (chosen) this.fodder = this.fodder.filter(u => u !== it.uid);
          else if (!ok) bus.emit(EV.TOAST, it.uid === this.selUid ? 'นี่คือของที่จะตีบวก' : 'สังเวยได้เฉพาะ Rare / Super Rare / Legend ที่ไม่ได้สวมและไม่ใช่ชุดเซ็ต', '#ff9a6a');
          else if (this.fodder.length >= fuseSlots(s)) bus.emit(EV.TOAST, 'ช่องสังเวยเต็ม — อัปเลเวลโรงหลอมเพื่อเพิ่มช่อง', '#ff9a6a');
          else this.fodder = [...this.fodder, it.uid];
        } else { if (this.selUid !== it.uid) this.fodder = []; this.selUid = it.uid; }
        this.rebuild();
      });
      c.add(z);
    });
    if (!gear.length) c.add(k.text(x + 14, top, 'ไม่มีอุปกรณ์', 9, '#8a7a60'));
    this.fodder = this.fodder.filter(u => this.selUid !== null && fodderOk(s, u, this.selUid));
    const dx = x + 14 + cols * (cs + 4) + 6;
    if (fz) this.fusePanel(c, g, dx, top - 18, x + W - 14 - dx, H - 48); else if (cv) this.cvPanel(c, g, dx, top - 18, x + W - 14 - dx, H - 48); else if (mv) this.movePanel(c, g, dx, top - 18, x + W - 14 - dx, H - 48); else this.itemDetail(c, g, dx, top - 18, x + W - 14 - dx, H - 48, 'smith');
  }
  fzSel: number[] = []; fzSlot: EquipSlot | null = null; smPage = 0;
  /** 🔥 the fusion panel (systems/gearFuse.ts): fill with one rarity → more pieces = better set luck → pick the slot → fuse */
  fusePanel(c: Phaser.GameObjects.Container, g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number) {
    const s = S(), k = this.k;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(x, y, w, h, 6);
    c.add(k.text(x + w / 2, y + 6, '🔥 หลอมรวมอุปกรณ์', 11, '#ffe7a0').setOrigin(0.5, 0));
    if (!fuseGate.on) { c.add(k.text(x + w / 2, y + h / 2, '🔥 โรงหลอมรวมยังไม่เปิด\nรอประกาศจากทีมงาน', 10, '#ff9a6a', { align: 'center' }).setOrigin(0.5)); return; }   // (the back office switch)
    const hex = (r: number) => '#' + RARITY_COLORS[r].toString(16).padStart(6, '0');
    { const ht = k.text(x + 10, y + 24, `ใส่ ${FUSE_NEED[2]}-${fuseMax(2)} ชิ้นระดับเดียวกัน ➜ ขั้นถัดไป 1 ชิ้น • ชิ้นเซ็ตใส่ได้ • 💠 SL ${FUSE_NEED[5]} ➜ SL⚜ • 🌈 SSL ${FUSE_NEED[FUSE_SSL]} ➜ SSL⚜ (100%)`, 7.5, '#c8b898', { wordWrap: { width: w - 20 } }); c.add(ht);
      for (let fs = 7; ht.height > 19 && fs >= 5.5; fs -= 0.5) ht.setFontSize(fs); }   // (16 Dec: never under the fill buttons — two lines at most)
    // fill buttons: the spare pieces of that rarity — plain ones before set pieces, those with the lowest + first
    const bw = (w - 20 - 20) / 6, spare = (r: number) => s.inventory.filter(i => fuseKind(i) === r && !fuseOk(s, i.uid)).sort((a, b) => Number(!!a.set) - Number(!!b.set) || a.upg - b.upg || (a.aff ?? []).reduce((p, q) => p + q.v, 0) - (b.aff ?? []).reduce((p, q) => p + q.v, 0));
    ([2, 3, 4, 5, FUSE_SLSET, FUSE_SSL] as const).forEach((r, j) => {
      const have = spare(r).length;
      c.add(k.button(x + 10 + j * (bw + 4), y + 44, bw, 20, `${['Rare', 'SR', 'Leg', 'SL', 'SL⚜', 'SSL'][j]} ${have}/${FUSE_NEED[r]}`, () => {
        sfx.click(); this.fzSel = spare(r).slice(0, FUSE_NEED[r]).map(i => i.uid); this.rebuild();
      }, { size: 8, color: 0x2a1d12 }));
    });
    const first = this.fzSel.length ? s.inventory.find(i => i.uid === this.fzSel[0]) : undefined, r = first ? fuseKind(first) : 0, rn = (q: number) => q === FUSE_SLSET ? 'SL ⚜' : RARITY_NAMES[q], need = r ? FUSE_NEED[r] : 0, n = this.fzSel.length;
    const sets = this.fzSel.filter(u => s.inventory.find(i => i.uid === u)?.set).length;
    g.fillStyle(0x1e1628, 1).fillRoundedRect(x + 10, y + 68, w - 20, 26, 6);
    c.add(k.text(x + w / 2, y + 81, r ? `🔥 ${rn(r)} ${n} ชิ้น${sets && r !== FUSE_SLSET ? ` (เซ็ต ${sets})` : ''}  ➜  ${r === FUSE_SLSET ? 'SL ⚜ สุ่มเซ็ต สุ่มชิ้น (ลุ้น 🌈 SSL)' : `${RARITY_NAMES[fuseOut(r)]}${r === 5 || r === FUSE_SSL ? ' ⚜ ชิ้นเซ็ต' : ''}`} 1 ชิ้น` : 'แตะปุ่มด้านบน หรือแตะของทางซ้าย', 8.5, r ? hex(fuseOut(r)) : '#a89878').setOrigin(0.5));
    // ⚜ the set luck (director 7 Dec: "the more you put in, the higher the %" — then: "show the %")
    { const by = y + 100, bx = x + 10, bwid = w - 20 - 64, f = r ? fuseLuck(r, n) : 0;
      c.add(k.text(bx, by, r === FUSE_SLSET ? 'ได้ชิ้นเซ็ต ⚜ 100% • ลุ้น 🌈 SSL' : r === 5 ? 'โอกาสได้ชิ้นเซ็ต ⚜ (SL: ต้องใส่ครบ 6 ชิ้น = ได้เซ็ต 100%)' : r === FUSE_SSL ? 'ได้ SSL ชิ้นเซ็ต ⚜ 100% (สุ่มเซ็ต)' : 'โอกาสได้ชิ้นเซ็ต ⚜ (ใส่เกิน 10 ชิ้น ยิ่งเยอะยิ่งสูง)', 7, '#9fffb0'));
      if (r) c.add(k.text(bx + bwid / 2, by + 11.5, `${Math.round(fuseSetChance(r, Math.max(n, need)) * 100)}%${n < fuseMax(r) ? ` (${fuseMax(r)} ${tr('ชิ้น')} = ${Math.round(fuseSetChance(r, fuseMax(r)) * 100)}%)` : ''}`, 7, '#ffffff', { stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5, 0));
      g.fillStyle(0x0b0805, 1).fillRoundedRect(bx, by + 12, bwid, 9, 3).fillStyle(0x4ade80, 1).fillRoundedRect(bx, by + 12, Math.max(4, bwid * (0.08 + 0.92 * f)), 9, 3);
      const more = r ? spare(r).filter(i => !this.fzSel.includes(i.uid)) : [];
      c.add(k.button(bx + bwid + 4, by + 6, 60, 18, '+ เติมเต็ม', () => { sfx.click(); this.fzSel = [...this.fzSel, ...more.slice(0, fuseMax(r) - n).map(i => i.uid)]; this.rebuild(); }, { size: 7, color: 0x1f4a2a, disabled: !r || n >= fuseMax(r) || !more.length })); }
    // the slot of the new piece
    const sw = (w - 20 - 16) / 5;
    if (r === FUSE_SLSET) c.add(k.text(x + w / 2, y + 132, '🎲 ช่องของใหม่: สุ่ม', 8.5, '#ffd84a').setOrigin(0.5, 0));   // (players: "random set, random piece")
    else GEAR_SLOTS.forEach((sl, j) => c.add(k.button(x + 10 + j * (sw + 4), y + 128, sw, 20, SLOT_TH[sl], () => { sfx.click(); this.fzSlot = sl; this.rebuild(); }, { size: 7, color: this.fzSlot === sl ? 0x6a4a10 : 0x2a1d12 })));
    const slotOk = r === FUSE_SLSET ? 'weapon' as EquipSlot : this.fzSlot;
    c.add(k.text(x + 10, y + 154, `ราคา: 💰 ${(r ? fuseGold(r) : 0).toLocaleString()}${weekEvFuseK() < 1 ? ` (🎉 ${tr("ลด 50% สุดสัปดาห์")})` : ""}\n${r === FUSE_SLSET ? tr('ได้ของอาชีพตัวเอง ช่องสุ่ม ออฟสุ่มใหม่ +0') : tr('ได้ของอาชีพตัวเอง ช่องที่เลือก ออฟสุ่มใหม่ +0')}\n⚠ ของที่ใส่หายถาวร (รวม + ของชิ้นนั้น) • ของที่สวมใส่ไม่ได้`, 7.5, '#a89878', { lineSpacing: 3, wordWrap: { width: w - 20 } }));
    const f = slotOk ? fuseCheck(s, this.fzSel, slotOk) : null;
    const td = (this.ui as unknown as { td?: { stageN?: number; dungeon?: unknown } }).td, home = !!td && !td.stageN && !td.dungeon;
    const why = !r ? 'เลือกของก่อน' : n < need ? `ต้องอย่างน้อย ${need} ชิ้น` : !slotOk ? 'เลือกช่องของใหม่' : f === 'gold' ? 'ทองไม่พอ' : f ? 'หลอมไม่ได้' : !home ? 'ใช้ได้ในหมู่บ้านเท่านั้น' : '';
    c.add(k.button(x + 10, y + h - 34, w - 20, 26, why || `🔥 หลอมรวม → ${r === FUSE_SLSET ? 'SL ⚜ / 🌈 SSL' : RARITY_NAMES[fuseOut(r)]}`, () => {
      if (why || this.busyAct || !slotOk) return;
      if (!confirm(tr(`🔥 ใส่ ${rn(r)} ${n} ชิ้น${sets && r !== FUSE_SLSET ? ` (ชิ้นเซ็ต ${sets})` : ''} + 💰 ${fuseGold(r).toLocaleString()}\nได้ ${r === FUSE_SLSET ? 'SL ⚜ ชิ้นเซ็ต (สุ่มเซ็ต สุ่มชิ้น ลุ้น 🌈 SSL)' : `${RARITY_NAMES[fuseOut(r)]} (${SLOT_TH[slotOk]})`} 1 ชิ้น\nของที่ใส่จะหายถาวร (รวม + และขั้นปลุกพลังเทพของชิ้นนั้น) — ยืนยัน?`))) return;
      this.busyAct = true; const a = { uids: [...this.fzSel], slot: slotOk };
      const done = (res: unknown) => {
        this.busyAct = false;
        if (refused(res)) { sfx.error(); bus.emit(EV.TOAST, ({ away: 'ใช้ได้ในหมู่บ้านเท่านั้น', gold: 'ทองไม่พอ', equipped: 'ถอดออกก่อน (สวมอยู่)', blessed: 'ชิ้นที่ผนึกหัวใจเทพใส่ไม่ได้', closed: 'โรงหลอมรวมยังไม่เปิด', offline: 'ต่อเน็ตก่อน แล้วลองใหม่', timeout: 'เซิร์ฟเวอร์ไม่ตอบ — ลองใหม่อีกครั้ง' } as Record<string, string>)[(res as { refused: string }).refused] ?? 'หลอมไม่ได้', '#ff8a6a'); this.rebuild(); return; }
        const o = res as { id: string; uid: number; set?: string; rar?: number }, or = o.rar ?? fuseOut(r);
        sfx.upgradeOk(); bus.emit(EV.TOAST, `${or >= 6 ? '🌈 ' : ''}🔥 หลอมสำเร็จ! ได้ ${itemDef(o.id).name} [${RARITY_NAMES[or] ?? 'SSL'}]${o.set ? ` ⚜ ${SETS[o.set]?.name ?? ''}` : ''}`, hex(Math.min(or, RARITY_COLORS.length - 1)));
        this.fzSel = []; saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
      };
      if (isOnline()) actServer('gearFuse', a).then(done); else done(act('gearFuse', a));
    }, { size: 10, color: 0x6a3a1a, disabled: !!why }));
  }
  // ---------------- 🥚 THE EGG EVENT (systems/eggEvent.ts; the village elder, 5 days) ----------------
  eggTab: 'shop' | 'melt' = 'shop'; eggSel = new Set<number>(); eggOk2 = false; eggBuyOk = '';
  buildEgg(c: Phaser.GameObjects.Container) {
    const s = S(), k = this.k, ui = this.ui, me = EC.info?.me, live = eggLiveC(), eggs = eggsOf(s);
    eggFetch(() => { if (this.cur === 'egg') this.rebuild(); });
    const W = Math.min(560, ui.VW - 20), H = 334;
    const { x, y, g } = this.window(c, W, H, '🥚 งานไข่ปาฏิหาริย์ • ผู้เฒ่า');
    ([['shop', '🛒 แลกของ'], ['melt', '🔥 หลอม L / SL']] as const).forEach(([tb, nm], j) => c.add(k.button(x + 14 + j * 100, y + 26, 96, 20, nm, () => { sfx.click(); this.eggTab = tb; this.eggOk2 = false; this.eggBuyOk = ''; this.rebuild(); }, { size: 8.5, color: this.eggTab === tb ? 0x6a4a10 : 0x2a1d12 })));
    { const talk = (this as unknown as { altarElder?: () => void }).altarElder; if (talk) c.add(k.button(x + 14 + 2 * 100, y + 26, 92, 20, '💬 คุยเรื่องอื่น', () => { sfx.click(); this.close(); talk(); }, { size: 8, color: 0x2a2a3a })); }
    c.add(this.ico(x + W - 26, y + 36, 'icon_ev_egg', 22)); c.add(k.text(x + W - 40, y + 29, `ไข่ของฉัน ${eggs.toLocaleString()}`, 10, '#ffe8a0').setOrigin(1, 0));
    const top = y + 56;
    c.add(k.text(x + W / 2, y + H - 18, live ? `⏳ งานเหลือ ${eggLeft()} • ไข่ดรอปจากมอนทุกแมพ (บอสได้เยอะกว่า)` : '⏹ งานไข่ปิดแล้ว', 8, live ? '#c8b898' : '#ff9a6a').setOrigin(0.5));
    const err = (r: unknown, def: string) => { sfx.error(); bus.emit(EV.TOAST, ({ closed: 'งานปิดแล้ว', offline: 'ต่อเน็ตก่อน แล้วลองใหม่', equipped: 'ถอดของที่ใส่อยู่ก่อน', blessed: 'ชิ้นที่ผนึกหัวใจเทพหลอมไม่ได้', rarity: 'หลอมได้แค่ Legend / SL', bag: 'กระเป๋าเต็ม', eggs: 'ไข่ไม่พอ', day: 'วันนี้ครบแล้ว', ever: 'ครบแล้ว', owned: 'มีออร่านี้แล้ว', week: 'ตัวละครนี้ได้ SSL ไปแล้วสัปดาห์นี้ (1 ตัวละคร / 1 ชิ้น / สัปดาห์) — ไข่ไม่ถูกหัก • แลกได้อีกทีวันจันทร์หน้า', sslOut: 'SSL ของวันนี้ถูกแจกไปแล้ว (จากบอส / ร้านไข่) — ไข่ไม่ถูกหัก • มาแลกใหม่ได้หลังเที่ยงคืน', sslGone: 'SSL ของงานไข่ถูกแลกครบ 2 ชิ้นแล้ว — ไข่ไม่หาย', mail: 'จดหมายเต็ม — ลบจดหมายเก่าก่อน' } as Record<string, string>)[(r as { refused?: string })?.refused ?? ''] ?? def, '#ff8a6a'); };
    if (this.eggTab === 'shop') {
      EGG_SHOP.forEach((e, n) => {
        const ry = top + n * 46, used = e.day ? me?.buys[e.id] ?? 0 : e.ever ? me?.ever[e.id] ?? 0 : 0, lim = e.day ?? e.ever, gone = e.id === 'ssl' && EC.info?.sslLeft === 0, wait = e.id === 'ssl' && !gone ? EC.info?.sslWait : undefined, full = (!!lim && used >= lim) || gone || !!wait, ask = this.eggBuyOk === e.id;
        g.fillStyle(0x0a0705, 0.5).fillRoundedRect(x + 12, ry, W - 24, 42, 4);
        c.add(k.text(x + 20, ry + 5, e.name, 10, e.id === 'ssl' ? '#ffb0ff' : e.id === 'sl' ? '#ff9cff' : '#ffe7a0'));
        if (e.id === 'ssl' && EC.info?.sslLeft !== undefined) c.add(k.text(x + W - 126, ry + 5, `${tr('เหลือทั้งเซิร์ฟ')} ${EC.info.sslLeft}/2` + (wait ? ' • ' + tr(wait === 'today' ? '⏳ SSL วันนี้แจกไปแล้ว — แลกได้หลังเที่ยงคืน' : '⏳ ตัวนี้ได้ SSL แล้วสัปดาห์นี้ — แลกได้จันทร์หน้า') : ''), 8, wait ? '#ffb070' : EC.info.sslLeft ? '#9fffb0' : '#ff9a6a').setOrigin(1, 0));
        c.add(k.text(x + 20, ry + 22, `${e.desc}${lim ? ` • ${e.day ? 'วันนี้' : 'ทั้งงาน'} ${used}/${lim}` : ''}`, 7.5, '#c8b898', { wordWrap: { width: W - (e.id === 'aura' ? 210 : 150) } }));
        if (e.id === 'aura') {   // (director 7 Dec: "the prize needs a picture of the effect") your own hero standing in it; tap = wear it 10 s in the world
          const px = x + W - 160, feet = ry + 40, fk = formKeyOf(s.cls, activeTier(s), s.look), tk = `c_${fk}_idle`, av = new AuraView(ui, 'darkbolt'), hero = ui.textures.exists(tk) ? ui.add.sprite(px, feet, tk, 0) : null;
          if (hero) setIdle(hero, fk, 0);
          const body = hero ? headH(ui, fk) : 34, ly = av.layers();
          c.add(ly.under); if (hero) c.add(hero); c.add(ly.over);
          const tick = ui.time.addEvent({ loop: true, delay: 16, callback: () => av.update(px, feet, body, 0, true, ui.time.now) });
          av.update(px, feet, body, 0, true, ui.time.now); c.once('destroy', () => { tick.remove(); av.destroy(); });
          c.add(k.text(px, ry + 41, '👁 แตะลองใส่', 6.5, '#9fe8ff', { stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5, 1));
          const z = ui.add.zone(px - 24, ry - 4, 48, 46).setOrigin(0).setInteractive(); z.on('pointerup', () => { sfx.click(); bus.emit('aura:try', 'darkbolt'); bus.emit(EV.TOAST, '👁 ลองใส่ ออร่าอัสนีทมิฬ 10 วินาที — ดูที่ตัวละครของคุณ', '#ffd84a'); this.close(); }); c.add(z);
        }
        c.add(k.button(x + W - 118, ry + 9, 102, 24, gone ? 'หมดแล้ว' : wait ? 'รอรอบใหม่' : full ? 'ครบแล้ว' : ask ? 'ยืนยันแลก!' : `🥚 ${e.cost.toLocaleString()}`, () => {
          if (this.busyAct || full || !live) return;
          if (eggs < e.cost) { sfx.error(); bus.emit(EV.TOAST, 'ไข่ไม่พอ — ฟาร์มมอน หรือหลอม L / SL', '#ff9a6a'); return; }
          if (e.cost >= 3000 && !ask) { sfx.click(); this.eggBuyOk = e.id; this.rebuild(); return; }   // (big ones: tap twice)
          this.busyAct = true; this.eggBuyOk = '';
          void callServer('eggBuy', { id: e.id }).then(r => {
            this.busyAct = false;
            if (!r || refused(r as never)) { err(r, 'แลกไม่สำเร็จ'); eggFetch(() => { if (this.cur === 'egg') this.rebuild(); }, true); this.rebuild(); return; }
            const o = r as { mine: number; gold?: number; item?: string; aura?: string; sl?: { id: string; set: string }; ssl?: { id: string; set?: string } };
            if (o.ssl && EC.info?.sslLeft) EC.info.sslLeft--;
            if (me) { me.n = o.mine; if (e.day) me.buys[e.id] = (me.buys[e.id] ?? 0) + 1; if (e.ever) me.ever[e.id] = (me.ever[e.id] ?? 0) + 1; }
            sfx.levelUp();
            bus.emit(EV.TOAST, o.ssl ? `🌈 ได้ SSL ${itemDef(o.ssl.id).name}! เปิดที่ 📬 จดหมาย` : o.sl ? `✦ ได้ SL ${itemDef(o.sl.id).name} (${SETS[o.sl.set]?.name ?? ''})! เปิดที่ 📬 จดหมาย` : o.aura ? '⚡ ได้ออร่าอัสนีทมิฬ! ใส่ให้แล้ว (ถอดได้ที่หน้าออร่า)' : o.gold ? `💰 ได้ทอง ${o.gold.toLocaleString()}` : `ได้ ${o.item ? itemDef(o.item).name : e.name}`, '#9fffb0');
            saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
          });
        }, { size: 8.5, color: ask ? 0x8a2a1a : 0x5a3a10, disabled: full || !live || eggs < e.cost }));
      });
    } else {
      this.eggSel.forEach(u => { if (eggMeltOk(s, u)) this.eggSel.delete(u); });
      const cand = s.inventory.filter(it => !eggMeltOk(s, it.uid)).sort((a, b) => rarOf(a) - rarOf(b));
      const cols = 8, cs = 28, per = cols * 7, list = cand.slice(0, per);
      if (!cand.length) c.add(k.text(x + 14 + cols * (cs + 3) / 2, top + 60, 'ไม่มีของที่หลอมได้\n(Legend / SL ที่ไม่ได้ใส่)', 8.5, '#a89878', { align: 'center' }).setOrigin(0.5));
      list.forEach((it, n) => {
        const cx = x + 14 + (n % cols) * (cs + 3), cy = top + Math.floor(n / cols) * (cs + 3), on = this.eggSel.has(it.uid);
        k.iconSlot(g, cx, cy, cs, RARITY_COLORS[rarOf(it)], false); c.add(this.ico(cx + cs / 2, cy + cs / 2, `icon_${itemDef(it.id).icon}`, cs));
        if (it.upg && !k.glyphs(c, cx + cs - 2, cy + 1.5, '+' + it.upg, 7, 1)) c.add(k.text(cx + cs - 2, cy + 1, `+${it.upg}`, 7, '#ffd84a').setOrigin(1, 0));
        if (it.set) c.add(k.text(cx + 2, cy + cs - 9, '⚜', 7, '#9fffb0'));
        if (on) { g.lineStyle(2, 0xffd84a, 1).strokeRect(cx + 1, cy + 1, cs - 2, cs - 2); c.add(k.text(cx + cs / 2, cy + cs / 2, '🥚', 12).setOrigin(0.5)); }
        const z = ui.add.zone(cx, cy, cs, cs).setOrigin(0).setInteractive(); z.on('pointerup', () => { sfx.click(); this.eggOk2 = false; if (on) this.eggSel.delete(it.uid); else this.eggSel.add(it.uid); this.rebuild(); }); c.add(z);
      });
      const dx = x + 14 + cols * (cs + 3) + 8, dw = x + W - 14 - dx;
      c.add(k.text(dx, top, `Legend ${EGG_MELT[4]} • SL ${EGG_MELT[5]} ไข่\nตีบวกแล้ว +10% ต่อ +1 • ชิ้นเซ็ตหลอมได้`, 7.5, '#ffe7a0', { lineSpacing: 2 }));
      const third = (dw - 8) / 3, fill = (set: boolean) => { sfx.click(); this.eggOk2 = false; for (const it of cand) if (rarOf(it) === 4 && !!it.set === set) this.eggSel.add(it.uid); this.rebuild(); };   // (director 7 Dec: set pieces must melt as easily — Legend sets get their own fill button)
      c.add(k.button(dx, top + 30, third, 20, '+ L ธรรมดา', () => fill(false), { size: 7, color: 0x5a3a10 }));
      c.add(k.button(dx + third + 4, top + 30, third, 20, '+ L เซ็ต ⚜', () => fill(true), { size: 7, color: 0x2a5a2a }));
      c.add(k.button(dx + 2 * (third + 4), top + 30, third, 20, 'ล้าง', () => { this.eggSel.clear(); this.eggOk2 = false; this.rebuild(); }, { size: 7.5 }));
      const sel = [...this.eggSel], tot = sel.reduce((a, u) => a + eggMeltOf(s.inventory.find(q => q.uid === u)!), 0), big = sel.some(u => { const q = s.inventory.find(v => v.uid === u)!; return rarOf(q) >= 5 || !!q.set; });
      c.add(k.text(dx, top + 58, `เลือก ${sel.length} ชิ้น = 🥚 ${tot.toLocaleString()}${big ? '\n⚠ มี SL / ชิ้นเซ็ต — หลอมแล้วหายถาวร' : ''}`, 8.5, big ? '#ffb080' : '#e8dcc0', { lineSpacing: 2, wordWrap: { width: dw } }));
      c.add(k.text(dx, top + 92, 'SL ต้องแตะเลือกเองทีละชิ้น (กันกดพลาด)', 7, '#a89878', { wordWrap: { width: dw } }));
      c.add(k.button(dx, top + 116, dw, 28, !sel.length ? 'แตะของทางซ้ายเพื่อเลือก' : this.eggOk2 ? `ยืนยัน! หลอม ${sel.length} ชิ้น` : `🔥 หลอม ${sel.length} ชิ้น (+${tot.toLocaleString()} ไข่)`, () => {
        if (!sel.length || !live || this.busyAct) return;
        if (!this.eggOk2) { this.eggOk2 = true; this.rebuild(); return; }
        this.busyAct = true;
        void callServer('eggMelt', { uids: sel }).then(r => {
          this.busyAct = false; this.eggOk2 = false;
          if (!r || refused(r as never)) { err(r, 'หลอมไม่สำเร็จ — ลองใหม่'); eggFetch(undefined, true); this.rebuild(); return; }
          const o = r as { eggs: number; n: number; mine: number };
          if (EC.info?.me) EC.info.me.n = o.mine;
          s.inventory = s.inventory.filter(q => !sel.includes(q.uid));
          this.eggSel.clear(); sfx.levelUp(); bus.emit(EV.TOAST, `🔥 หลอม ${o.n} ชิ้น ได้ 🥚 ${o.eggs.toLocaleString()} ไข่!`, '#ffe8a0'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
        });
      }, { size: 9, color: this.eggOk2 ? 0x8a2a1a : 0x7a3a10, disabled: !sel.length || !live }));
      if (cand.length > per) c.add(k.text(x + 14, top + 7 * (cs + 3) + 2, `แสดง ${per} จาก ${cand.length} ชิ้น — หลอมแล้วจะเห็นที่เหลือ`, 7, '#a89878'));
    }
  }
  // ---------------- 🔥 THE ALTAR OF THE GODS (systems/altar.ts; the village elder, 3-day event) ----------------
  altarTab: 'give' | 'shop' | 'top' = 'give'; altarSel = new Set<number>(); altarOk2 = false; altarSet = 'root'; altarTopL: { name: string; pts: number }[] | null = null; altarTopAt = 0;
  buildAltar(c: Phaser.GameObjects.Container) {
    const s = S(), k = this.k, ui = this.ui, i = AC.info, me = i?.me;
    altarFetch(() => { if (this.cur === 'altar') this.rebuild(); });
    const W = Math.min(560, ui.VW - 20), H = 334;
    const { x, y, g } = this.window(c, W, H, '🔥 บูชาเทพ • ผู้เฒ่า');
    ([['give', '🔥 ถวายของ'], ['shop', '🛒 แลกของ'], ['top', '🏆 อันดับ']] as const).forEach(([tb, nm], j) => c.add(k.button(x + 14 + j * 84, y + 26, 80, 20, nm, () => { sfx.click(); this.altarTab = tb; this.altarOk2 = false; this.rebuild(); }, { size: 8.5, color: this.altarTab === tb ? 0x6a4a10 : 0x2a1d12 })));
    c.add(k.text(x + W - 16, y + 29, `✨ แต้มของฉัน ${(me?.pts ?? 0).toLocaleString()}`, 10, '#ffd84a').setOrigin(1, 0));
    // the whole server's bar
    { const bx = x + 14, by = y + 52, bw = W - 28, last = i?.steps[i.steps.length - 1].at ?? 35000, f = Math.min(1, (i?.total ?? 0) / last);
      g.fillStyle(0x0b0805, 1).fillRoundedRect(bx, by, bw, 12, 4).fillStyle(0xff7a2a, 1).fillRoundedRect(bx, by, Math.max(4, bw * f), 12, 4);
      for (const st of i?.steps ?? []) { const mx = bx + bw * st.at / last; g.fillStyle(0xffe7a0, 1).fillRect(mx - 1, by - 2, 2, 16); c.add(k.text(Math.min(mx, bx + bw - 30), by + 14, `${(st.at / 1000).toFixed(0)}k EXP+${st.pct}%`, 6.5, (i?.total ?? 0) >= st.at ? '#9fffb0' : '#c8b898').setOrigin(0.5, 0)); }
      const ex = i && i.exp.until > Date.now() ? ` • 🎉 ตอนนี้ทั้งเซิร์ฟ EXP +${i.exp.pct}%` : '';
      c.add(k.text(bx + bw / 2, by + 1, `แต้มรวมทั้งเซิร์ฟ ${(i?.total ?? 0).toLocaleString()}${ex}`, 7.5, '#ffffff', { stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5, 0)); }
    const top = y + 84, live = altarLiveC();
    { const talk = (this as unknown as { altarElder?: () => void }).altarElder; if (talk) c.add(k.button(x + 14 + 3 * 84, y + 26, 92, 20, '💬 คุยเรื่องอื่น', () => { sfx.click(); this.close(); talk(); }, { size: 8, color: 0x2a2a3a })); }
    if (!live) c.add(k.text(x + W / 2, y + H - 22, '⏹ อีเวนต์ปิดแล้ว', 9, '#ff9a6a').setOrigin(0.5));
    else c.add(k.text(x + W / 2, y + H - 18, `⏳ อีเวนต์เหลือ ${altarLeft()}`, 8, '#c8b898').setOrigin(0.5));
    if (this.altarTab === 'give') {
      this.altarSel.forEach(u => { if (altarOk(s, u)) this.altarSel.delete(u); });
      const cand = s.inventory.filter(it => !altarOk(s, it.uid)).sort((a, b) => itemDef(a.id).rarity - itemDef(b.id).rarity);
      const cols = 8, cs = 28, per = cols * 6, list = cand.slice(0, per);
      if (!cand.length) c.add(k.text(x + 14 + cols * (cs + 3) / 2, top + 60, 'ไม่มีของที่ถวายได้\n(Rare ขึ้นไป ไม่ได้ใส่ ไม่ใช่ชิ้นเซ็ต)', 8.5, '#a89878', { align: 'center' }).setOrigin(0.5));
      list.forEach((it, n) => {
        const d = itemDef(it.id), cx = x + 14 + (n % cols) * (cs + 3), cy = top + Math.floor(n / cols) * (cs + 3), on = this.altarSel.has(it.uid);
        k.iconSlot(g, cx, cy, cs, RARITY_COLORS[d.rarity], false); c.add(this.ico(cx + cs / 2, cy + cs / 2, `icon_${d.icon}`, cs));
        if (it.upg && !k.glyphs(c, cx + cs - 2, cy + 1.5, '+' + it.upg, 7, 1)) c.add(k.text(cx + cs - 2, cy + 1, `+${it.upg}`, 7, '#ffd84a').setOrigin(1, 0));
        if (on) { g.lineStyle(2, 0xff7a2a, 1).strokeRect(cx + 1, cy + 1, cs - 2, cs - 2); c.add(k.text(cx + cs / 2, cy + cs / 2, '🔥', 12).setOrigin(0.5)); }
        const z = ui.add.zone(cx, cy, cs, cs).setOrigin(0).setInteractive(); z.on('pointerup', () => { sfx.click(); this.altarOk2 = false; if (on) this.altarSel.delete(it.uid); else this.altarSel.add(it.uid); this.rebuild(); }); c.add(z);
      });
      const dx = x + 14 + cols * (cs + 3) + 8, dw = x + W - 14 - dx;
      c.add(k.text(dx, top, 'Rare 1 • SR 5 • Legend 30 • SL 200 แต้ม\nตีบวกแล้ว +10% ต่อ +1', 7.5, '#ffe7a0', { lineSpacing: 2 }));
      const fill = (r: number) => { sfx.click(); this.altarOk2 = false; for (const it of cand) if (itemDef(it.id).rarity === r) this.altarSel.add(it.uid); this.rebuild(); };
      c.add(k.button(dx, top + 30, (dw - 8) / 3, 20, 'Rare ทั้งหมด', () => fill(2), { size: 7.5, color: 0x2a3a5a }));
      c.add(k.button(dx + (dw - 8) / 3 + 4, top + 30, (dw - 8) / 3, 20, 'SR ทั้งหมด', () => fill(3), { size: 7.5, color: 0x4a2a5a }));
      c.add(k.button(dx + 2 * ((dw - 8) / 3 + 4), top + 30, (dw - 8) / 3, 20, 'ล้าง', () => { this.altarSel.clear(); this.altarOk2 = false; this.rebuild(); }, { size: 7.5 }));
      const sel = [...this.altarSel], pts = sel.reduce((a, u) => a + altarPtsOf(s, u), 0), big = sel.some(u => itemDef(s.inventory.find(q => q.uid === u)!.id).rarity >= 4);
      c.add(k.text(dx, top + 58, `เลือก ${sel.length} ชิ้น = ✨ ${pts.toLocaleString()} แต้ม${big ? '\n⚠ มี Legend / SL — ถวายแล้วหายถาวร' : ''}`, 8.5, big ? '#ffb080' : '#e8dcc0', { lineSpacing: 2, wordWrap: { width: dw } }));
      c.add(k.text(dx, top + 92, 'Legend / SL ต้องแตะเลือกเองทีละชิ้น (กันกดพลาด)', 7, '#a89878', { wordWrap: { width: dw } }));
      c.add(k.button(dx, top + 116, dw, 28, !sel.length ? 'แตะของทางซ้ายเพื่อเลือก' : this.altarOk2 ? `ยืนยัน! ถวาย ${sel.length} ชิ้น` : `🔥 ถวาย ${sel.length} ชิ้น (+${pts.toLocaleString()} แต้ม)`, () => {
        if (!sel.length || !live || this.busyAct) return;
        if (!this.altarOk2) { this.altarOk2 = true; this.rebuild(); return; }
        this.busyAct = true;
        void callServer('altarOffer', { uids: sel }).then(r => {
          this.busyAct = false; this.altarOk2 = false;
          if (!r || refused(r as never)) { sfx.error(); bus.emit(EV.TOAST, ({ closed: 'อีเวนต์ปิดแล้ว', offline: 'ต่อเน็ตก่อน แล้วลองใหม่', set: 'ชิ้นเซ็ตถวายไม่ได้', equipped: 'ถอดของที่ใส่อยู่ก่อน' } as Record<string, string>)[(r as { refused?: string })?.refused ?? ''] ?? 'ถวายไม่สำเร็จ — ลองใหม่', '#ff8a6a'); altarFetch(undefined, true); this.rebuild(); return; }
          const o = r as { pts: number; n: number; mine: number; given: number; total?: number };
          altarTake(o as never); if (AC.info?.me) { AC.info.me.pts = o.mine; AC.info.me.given = o.given; }
          s.inventory = s.inventory.filter(q => !sel.includes(q.uid)); const a0 = (s as unknown as { altar?: { pts: number; given: number } }).altar; if (a0) { a0.pts = o.mine; a0.given = o.given; }
          this.altarSel.clear(); sfx.levelUp(); bus.emit(EV.TOAST, `🔥 ถวาย ${o.n} ชิ้น ได้ ✨ ${o.pts.toLocaleString()} แต้ม!`, '#ffd84a'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
        });
      }, { size: 9, color: this.altarOk2 ? 0x8a2a1a : 0x7a3a10, disabled: !sel.length || !live }));
      if (cand.length > per) c.add(k.text(x + 14, top + 6 * (cs + 3) + 2, `แสดง ${per} จาก ${cand.length} ชิ้น — ถวายแล้วจะเห็นที่เหลือ`, 7, '#a89878'));
    } else if (this.altarTab === 'shop') {
      ALTAR_SHOP.forEach((e, n) => {
        const ry = top + n * 34, used = e.day ? me?.buys[e.id] ?? 0 : e.ever ? me?.ever[e.id] ?? 0 : 0, lim = e.day ?? e.ever, full = !!lim && used >= lim;
        g.fillStyle(0x0a0705, 0.5).fillRoundedRect(x + 12, ry, W - 24, 30, 4);
        c.add(k.text(x + 20, ry + 3, e.name, 9, '#ffe7a0')); c.add(k.text(x + 20, ry + 17, `${e.desc}${lim ? ` • ${e.day ? 'วันนี้' : 'ทั้งอีเวนต์'} ${used}/${lim}` : ''}`, 7.5, '#c8b898'));
        if (e.id === 'setbox') { const ids = [...DROP_SETS]; c.add(k.button(x + W - 210, ry + 5, 96, 20, SETS[this.altarSet]?.name ?? '', () => { sfx.click(); this.altarSet = ids[(ids.indexOf(this.altarSet) + 1) % ids.length]; this.rebuild(); }, { size: 7, color: 0x3a2a4a })); }
        c.add(k.button(x + W - 106, ry + 5, 90, 20, full ? 'ครบแล้ว' : `✨ ${e.cost}`, () => {
          if (this.busyAct || full || !live) return;
          if ((me?.pts ?? 0) < e.cost) { sfx.error(); bus.emit(EV.TOAST, 'แต้มไม่พอ — ไปถวายของเพิ่ม', '#ff9a6a'); return; }
          this.busyAct = true;
          void callServer('altarBuy', { id: e.id, set: this.altarSet }).then(r => {
            this.busyAct = false;
            if (!r || refused(r as never)) { sfx.error(); bus.emit(EV.TOAST, ({ bag: 'กระเป๋าเต็ม', pts: 'แต้มไม่พอ', day: 'วันนี้ครบแล้ว', ever: 'ครบแล้ว', closed: 'อีเวนต์ปิดแล้ว', offline: 'ต่อเน็ตก่อน' } as Record<string, string>)[(r as { refused?: string })?.refused ?? ''] ?? 'แลกไม่สำเร็จ', '#ff8a6a'); return; }
            const o = r as { mine: number; exp?: number; levels?: number; item?: string; set?: string };
            if (me) { me.pts = o.mine; if (e.day) me.buys[e.id] = (me.buys[e.id] ?? 0) + 1; if (e.ever) me.ever[e.id] = (me.ever[e.id] ?? 0) + 1; }
            sfx.coin(); bus.emit(EV.TOAST, o.exp ? `📜 ได้ EXP +${o.exp.toLocaleString()}${o.levels ? ` • เลเวลอัป!` : ''}` : `ได้ ${o.item ? itemDef(o.item).name : e.name}${o.set ? ` (${SETS[o.set]?.name})` : ''}`, '#9fffb0');
            saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
          });
        }, { size: 8.5, color: 0x5a3a10, disabled: full || !live || (me?.pts ?? 0) < e.cost }));
      });
    } else {
      if (Date.now() - this.altarTopAt > 30000) { this.altarTopAt = Date.now(); void callServer('altarTop', {}).then(r => { if (r && !refused(r as never)) { this.altarTopL = (r as { top: { name: string; pts: number }[] }).top; if (this.cur === 'altar') this.rebuild(); } }); }
      c.add(k.text(x + 20, top, '🏆 ผู้ถวายสูงสุด — Top 10 ได้ฉายา "ผู้ศรัทธา" • อันดับ 1 ได้ออร่า (แจกหลังจบอีเวนต์)', 8, '#ffe7a0', { wordWrap: { width: W - 40 } }));
      (this.altarTopL ?? []).forEach((r, n) => c.add(k.text(x + 30 + (n >= 5 ? (W - 40) / 2 : 0), top + 24 + (n % 5) * 22, `${['🥇', '🥈', '🥉'][n] ?? `${n + 1}.`} ${r.name} — ✨ ${r.pts.toLocaleString()}`, 9, n < 3 ? '#ffd84a' : '#e8dcc0')));
      if (!this.altarTopL) c.add(k.text(x + W / 2, top + 60, 'กำลังโหลด...', 9, '#a89878').setOrigin(0.5));
      c.add(k.text(x + 20, top + 140, `ของฉัน: ถวายไปแล้ว ✨ ${(me?.given ?? 0).toLocaleString()} แต้ม`, 9, '#9fffb0'));
    }
  }
  smithMode: 'up' | 'move' | 'cv' | 'fuse' = 'up'; mvTo: number | null = null; cvTo: string | null = null;
  /** 🗡 the change-weapon panel: the weapon → the class line → the price, the button */
  cvPanel(c: Phaser.GameObjects.Container, g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number) {
    const s = S(), k = this.k;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(x, y, w, h, 6);
    c.add(k.text(x + w / 2, y + 6, '🗡 เปลี่ยนอาวุธเป็นอาชีพอื่น', 11, '#ffe7a0').setOrigin(0.5, 0));
    const a = this.selUid !== null ? s.inventory.find(i => i.uid === this.selUid) : undefined, da = a ? itemDef(a.id) : undefined;
    if (!a || !da || da.type !== 'weapon' || !da.cls) { c.add(k.text(x + 10, y + 34, 'แตะอาวุธทางซ้ายก่อน\nได้อาวุธอาชีพใหม่ ระดับเดิม + เดิม ออฟเดิม\n(ATK ⇄ MATK สลับให้เองเมื่อเป็น/เลิกเป็นคทา)', 8.5, '#c8b898', { lineSpacing: 4, wordWrap: { width: w - 20 } })); return; }
    const LN: Record<string, string> = { sword: '⚔ ดาบ', archer: '🏹 ธนู', mage: '🔮 คทา', cleric: '🔨 ค้อน' };
    const lines = CV_LINES.filter(l => l !== da.cls), bw = (w - 20 - 8) / 3;
    lines.forEach((l, j) => c.add(k.button(x + 10 + j * (bw + 4), y + 28, bw, 22, LN[l], () => { sfx.click(); this.cvTo = l; this.rebuild(); }, { size: 8.5, color: this.cvTo === l ? 0x6a4a10 : 0x2a1d12 })));
    const nd = this.cvTo ? cvTarget(da.rarity, this.cvTo) : undefined;
    const col = '#' + RARITY_COLORS[da.rarity].toString(16).padStart(6, '0');
    g.fillStyle(0x1e1628, 1).fillRoundedRect(x + 10, y + 56, w - 20, 50, 6);
    c.add(this.ico(x + 32, y + 81, `icon_${da.icon}`, 26));
    c.add(k.text(x + w / 2, y + 74, '➜', 14, '#d9b45a').setOrigin(0.5));
    if (nd) c.add(this.ico(x + w - 32, y + 81, `icon_${nd.icon}`, 26));
    c.add(k.fit(k.text(x + w / 2, y + 88, nd ? `${nd.name} +${a.upg}` : 'เลือกอาชีพปลายทาง', 8, nd ? col : '#a89878').setOrigin(0.5, 0), w - 90));
    const cost = cvCostOf(s, da.rarity);
    c.add(k.text(x + 10, y + 112, cost.dia || cost.gold ? `ราคา: 💎 ${cost.dia} + 💰 ${cost.gold.toLocaleString()}` : '🎁 ฟรี 1 ครั้ง (ของขวัญจากทีมงาน)', 8.5, '#8fe8ff'));
    c.add(k.text(x + 10, y + 130, '+ / ออฟ / เซ็ต ติดไปครบ · ซื้อขายต่อได้\nใช้ได้ในหมู่บ้าน · ที่สวมอยู่เปลี่ยนได้เฉพาะเป็นอาชีพตัวเอง', 7.5, '#a89878', { lineSpacing: 3, wordWrap: { width: w - 20 } }));
    const f = this.cvTo ? cvCheck(s, a.uid, this.cvTo) : null;
    const td = (this.ui as unknown as { td?: { stageN?: number; dungeon?: unknown } }).td, home = !!td && !td.stageN && !td.dungeon;
    const why = !this.cvTo ? 'เลือกอาชีพปลายทาง' : f === 'diamonds' ? 'เพชรไม่พอ' : f === 'gold' ? 'ทองไม่พอ' : f === 'equipped' ? 'ถอดอาวุธก่อน (สวมอยู่)' : f ? 'เปลี่ยนไม่ได้' : !home ? 'ใช้ได้ในหมู่บ้านเท่านั้น' : '';
    c.add(k.button(x + 10, y + h - 34, w - 20, 26, why || `🗡 เปลี่ยนเป็น ${nd!.name}`, () => {
      if (!this.cvTo || !nd || this.busyAct) return;
      if (!confirm(`🗡 ${tr(da.name)} +${a.upg} → ${tr(nd.name)} +${a.upg}?\n\n${tr('เสีย')}: 💎 ${cost.dia} + 💰 ${cost.gold.toLocaleString()}\n${tr('ติดไปครบ')}: + • ${tr('ค่าออฟ')} • ${tr('เซ็ต')} • ${tr('ขั้นปลุกพลังเทพ')}\n\n${tr('ยืนยัน?')}`)) return;
      this.busyAct = true; const to = this.cvTo;
      const done = (r: unknown) => {
        this.busyAct = false;
        if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, ({ away: 'ใช้ได้ในหมู่บ้านเท่านั้น', diamonds: 'เพชรไม่พอ', gold: 'ทองไม่พอ', equipped: 'ถอดอาวุธก่อน (สวมอยู่)', offline: 'ต่อเน็ตก่อน แล้วลองใหม่', timeout: 'เซิร์ฟเวอร์ไม่ตอบ — ลองใหม่อีกครั้ง' } as Record<string, string>)[(r as { refused: string }).refused] ?? 'เปลี่ยนไม่ได้', '#ff8a6a'); this.rebuild(); return; }
        sfx.upgradeOk(); bus.emit(EV.TOAST, `🗡 เปลี่ยนแล้ว! ได้ ${nd.name} +${a.upg}`, '#ffd84a');
        this.cvTo = null; saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
      };
      if (isOnline()) actServer('wpnConvert', { uid: a.uid, to }).then(done); else done(act('wpnConvert', { uid: a.uid, to }));
    }, { size: 10, color: 0x6a3a1a, disabled: !!why }));
  }
  /** 🔀 the move-the-+ panel: from → to, the price, the button */
  movePanel(c: Phaser.GameObjects.Container, g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number) {
    const s = S(), k = this.k;
    g.fillStyle(0x0a0705, 0.6).fillRoundedRect(x, y, w, h, 6);
    const a = this.selUid !== null ? s.inventory.find(i => i.uid === this.selUid) : undefined, b = this.mvTo !== null ? s.inventory.find(i => i.uid === this.mvTo) : undefined;
    c.add(this.ico(x + 16, y + 13, 'icon_upg_move', 20)); c.add(k.text(x + w / 2 + 8, y + 6, '🔀 ย้าย + ไปชิ้นใหม่', 11, '#ffe7a0').setOrigin(0.5, 0));
    const box = (bx: number, it: InvItem | undefined, label: string, after: number | null) => {
      g.fillStyle(0x1e1628, 1).fillRoundedRect(bx, y + 30, (w - 40) / 2, 74, 6);
      c.add(k.text(bx + (w - 40) / 4, y + 34, label, 7.5, '#a89878').setOrigin(0.5, 0));
      if (!it) { c.add(k.text(bx + (w - 40) / 4, y + 62, '—', 12, '#5a5040').setOrigin(0.5)); return; }
      const d = itemDef(it.id);
      c.add(this.ico(bx + (w - 40) / 4, y + 62, `icon_${d.icon}`, 26));
      c.add(k.fit(k.text(bx + (w - 40) / 4, y + 78, d.name, 7.5, '#' + RARITY_COLORS[d.rarity].toString(16).padStart(6, '0')).setOrigin(0.5, 0), (w - 40) / 2 - 6));
      c.add(k.text(bx + (w - 40) / 4, y + 89, after === null ? `+${it.upg}` : `+${it.upg} → +${after}`, 8, after === null ? '#ffd84a' : '#9fffb0').setOrigin(0.5, 0));
    };
    box(x + 10, a, 'ชิ้นที่มี +', b && a ? 0 : null);
    c.add(k.text(x + w / 2, y + 60, '➜', 14, '#d9b45a').setOrigin(0.5));
    box(x + 30 + (w - 40) / 2, b, 'ย้ายไปชิ้นนี้', b && a ? a.upg : null);
    const f = a && b ? moveCheck(s, a.uid, b.uid) : null, cost = a ? moveCost(Math.max(1, a.upg), itemDef(a.id).rarity) : null;
    c.add(k.text(x + 10, y + 112, cost ? `ราคา: 💎 ${cost.dia} + 💰 ${cost.gold.toLocaleString()}` : 'แตะของที่มี + ก่อน แล้วแตะชิ้นที่จะย้ายไป (กรอบเขียว)', 8.5, cost ? '#8fe8ff' : '#c8b898', { wordWrap: { width: w - 20 } }));
    c.add(k.text(x + 10, y + 132, 'ระดับเดียวกัน · ข้ามชนิดได้ (อาวุธ↔เสื้อ/หมวก/ประดับ…)\nถึง +15 (เกิน +10: SL / GOD, Lv100) · วันละ 1 ครั้ง · ในหมู่บ้าน', 7.5, '#a89878', { lineSpacing: 3 }));
    const td = (this.ui as unknown as { td?: { stageN?: number; dungeon?: unknown } }).td, home = !!td && !td.stageN && !td.dungeon;
    const why = !a ? 'เลือกของที่มี +' : !b ? 'เลือกชิ้นปลายทาง' : f === 'today' ? 'วันนี้ย้ายแล้ว — พรุ่งนี้ใหม่' : f === 'diamonds' ? 'เพชรไม่พอ' : f === 'gold' ? 'ทองไม่พอ' : f ? 'ย้ายไม่ได้' : !home ? 'ใช้ได้ในหมู่บ้านเท่านั้น' : '';
    c.add(k.button(x + 10, y + h - 34, w - 20, 26, why || `🔀 ย้าย +${a!.upg}`, () => {
      if (!a || !b || this.busyAct) return;
      if (!confirm(`🔀 +${a.upg}: ${tr(itemDef(a.id).name)} → ${tr(itemDef(b.id).name)}?\n\n${tr('เสีย')}: 💎 ${cost!.dia} + 💰 ${cost!.gold.toLocaleString()} • ${tr('ชิ้นเดิมจะกลับเป็น +0')}\n${tr('ได้รับ')}: ${tr(itemDef(b.id).name)} +${a.upg}\n`
        + `${tr('ย้ายได้วันละ 1 ครั้ง')}\n\n${tr('ยืนยัน?')}`)) return;
      this.busyAct = true;
      const done = (r: unknown) => {
        this.busyAct = false;
        if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, ({ away: 'ใช้ได้ในหมู่บ้านเท่านั้น', today: 'วันนี้ย้ายแล้ว', diamonds: 'เพชรไม่พอ', gold: 'ทองไม่พอ', offline: 'ต่อเน็ตก่อน แล้วลองใหม่', timeout: 'เซิร์ฟเวอร์ไม่ตอบ — ลองใหม่อีกครั้ง' } as Record<string, string>)[(r as { refused: string }).refused] ?? 'ย้ายไม่ได้', '#ff8a6a'); this.rebuild(); return; }
        sfx.upgradeOk(); bus.emit(EV.TOAST, `🔀 ย้ายแล้ว! ${itemDef(b.id).name} เป็น +${(r as { upg: number }).upg}`, '#ffd84a');
        this.selUid = this.mvTo; this.mvTo = null; saveGame(s); bus.emit(EV.STATE_CHANGED); this.rebuild();
      };
      if (isOnline()) actServer('upgMove', { from: a.uid, to: b.uid }).then(done); else done(act('upgMove', { from: a.uid, to: b.uid }));
    }, { size: 10, color: 0x6a3a8a, disabled: !!why }));
  }
}

/** (director 29 Nov: "take MATK off — it does nothing") only the mage line uses MATK: other heroes don't see it on items or in their stats */
const noMatk = () => S().cls !== 'mage';
/** (director 5 Dec, option ข) a rolled MATK line counts as ATK for every class but the mage — shown that way too (stats.ts derive) */
const affShown = (a: { k: string; v: number }, ic?: string) => ({ ...a, k: affKey(a.k, S().cls, ic) });   // (and ATK → MATK for the mage — player Prx 15 Dec)
function statLines(def: ItemDef, it?: InvItem): string[] {
  const m = (it ? upgradeMult(it.upg) * rarMult(it) * awakeK(itemDv(S(), it)) : 1) * godK();   // (✦ the divine awakening, as the stats count it; ×10 in the god form)
  const out: string[] = [];
  { const a = (def.atk ?? 0) + (def.matk ?? 0); if (a) out.push(`${noMatk() ? 'ATK' : 'MATK'} +${Math.round(a * m)}`); }   // (15 Dec: one attack number — exactly what stats.ts gearAdds counts for this class)
  if (def.def) out.push(`DEF +${Math.round(def.def * m)}`);
  if (def.hp) out.push(`HP +${Math.round(def.hp * m)}`);
  const rk = it ? rarMult(it) : 1, rr = (v: number) => Math.round(v * rk);   // (🌈 SSL ×1.2, as stats.ts counts it)
  if (def.mp) out.push(`MP +${rr(def.mp)}`);
  if (def.crit) out.push(`คริ +${rr(def.crit)}%`);
  if (def.aspd) out.push(`ความเร็วโจมตี +${rr(def.aspd)}%`);
  if (def.mf) out.push(`🍀 โชค +${rr(def.mf)}`);
  if (def.heal) out.push(`ฟื้น HP ${def.heal}${def.healPct ? ` +${def.healPct}%` : ''}`);
  if (def.mana) out.push(`ฟื้น MP ${def.mana}`);
  if (it && isGear(def) && (it.upg || itemDv(S(), it))) {   // (director 4 Dec: "explain the stats in full")
    out.push(`📈 ${tr('ตีบวก')} +${it.upg}: ATK/MATK/DEF/HP ×${upgradeMult(it.upg).toFixed(2)}${itemDv(S(), it) ? ` • ✦ ${tr('ขั้นช่องตัวละคร')} ${itemDv(S(), it)}/5: ×${awakeK(itemDv(S(), it)).toFixed(1)}` : ''}`);
    out.push(tr('(คริ / ตีเร็ว / โชค / MP ไม่เพิ่มตามตีบวกและปลุกเทพ)'));
  }
  return out;
}

export type { InvItem };
void GOLD;
