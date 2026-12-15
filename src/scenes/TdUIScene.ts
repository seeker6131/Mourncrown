import { openWeekly } from '../ui/weeklyDom';
import { openAllTime } from '../ui/allTimeDom';
import { gN } from '../core/godScale';
import { brRound, brNext } from '../systems/br';
import { SKIN_BY_ID } from '../data/skins';
import { claimMainQuest } from '../ui/questClaim';
import { PVP, STAGES, ARENA, RELAX, isArena, isFpk, FPK, mapName } from '../world/stages';
import { fpkFlag, FPK_GATE } from '../systems/fpk';
import { PVP_REQ, PVP_GATE } from '../systems/pvp';
import { energyLeft, GATHER_FULL, GATHER_TAIL } from '../systems/economy';
// HUD + menus for the top-down game. Runs on top of TopDownScene and reuses the shared Panels
// (bag, character, shop, blacksmith, building plots, class choice, menu).
import { REF_KEY, REF_ON } from '../systems/refer';
import { MOUNTS } from '../data/mounts';
import { WING_BY_ID } from '../data/wings';
import { openLinkGoogle } from '../net/linkGoogle';
import { RAID } from '../world/stages';
import { RAID_SECS, RAID_WARN_MS, RAID_FALLEN_KEY } from '../systems/townRaid';
import { townBroken } from '../systems/town';
import { raidAtLocal } from '../net/townView';
import { openTown } from '../ui/townDom';
import Phaser from 'phaser';
import { showNews } from '../core/changelog';
import { mailWaiting } from '../systems/mail';
import { activeElixir } from '../systems/alchemy';
import { toggleFullscreen } from '../core/fullscreen';
import { lang } from '../core/i18n';
import { act, callServer, isOnline, refused } from '../net/client';
import { resCap } from '../systems/economy';
import { tutActive, loginInfo } from '../systems/progress';
import { Minimap, type MapInfo } from '../ui/minimap';
import { LootPopup, NewsTicker } from '../ui/lootPopup';
import { itemDef as idef, RARITY_NAMES as RN } from '../data/items';
import { UIKit } from '../ui/kit';
import { panelFrame } from '../ui/skin';
import { bus, EV, S } from '../core/events';
import { activeBuffs, clock } from '../systems/buffs';
import { tr } from '../core/i18n';
import { guildOf } from '../systems/guild';
import { ringLook, drawRing } from '../ui/skillRing';
import { derive, expToNext, nextForm, activeTier, currentSkills, MAX_LEVEL, skillCd } from '../systems/stats';
import { paraView, paraExp, PARA_MAX } from '../systems/paragon';
import { SKILL_BY_ID, skillInfo } from '../data/skills';
import { tdQuest, rewardText } from '../systems/tdQuests';
import { itemDef } from '../data/items';
import { saveGame } from '../core/save';
import { potCount, POT_CD, pickPotion, potN } from '../systems/potions';
import { openReport } from '../net/report';
import { openChat } from '../ui/chatDom';
import { chatHub, WORLD_LV } from '../net/chatHub';
import { party, partySay, roomLabel, follow } from '../net/party';
import { openParty, inviteCard } from '../ui/partyDom';
import { lobbyEnv, lobbyInviteCard } from '../ui/teamLobbyDom';
import { setTradeGuard } from '../ui/tradeDom';
import { isPvp } from '../world/stages';
import { openPass } from '../ui/passDom';
import { openOffFarm } from '../ui/offFarmDom';
import '../ui/paidDom';   // (💳 the 'top-up arrived' popup listens for the server)
import { PASS_FLAGS } from '../systems/seasonPass';
import { accountId, isAdmin, arenaStatus } from '../net/cloud';
import { partyExpBonus, HAM_DEF, HAM_BOSS, HAM_EXP } from '../systems/party';
import { play } from '../net/play';
import { accountToken, SERVER, googleLinked, accountName } from '../net/cloud';
import { askName } from '../net/namePrompt';
import { uiOpt } from '../core/uiOptions';
import { enterSaver } from '../ui/powerSave';
import { hideWait } from '../core/wait';
import { WC, joinFoe } from '../world/warClient';
import { AC, altarFetch, altarLiveC, altarNext } from '../ui/altarClient';
import { eggLiveC, eggsOf, eggLeft } from '../ui/eggClient';
import eggSignPng from '../assets/event/egg_sign.png';
import inviteGiftPng from '../assets/invite/gift.png';
import weekBannerPng from '../assets/invite/weekend_banner.png?url';   // 🎉 (the weekend event sign — PixelLab)
import { weekEvNow, weekEvNext, WEEK_EV_NAME } from '../systems/weekEv';
import { XMAS, xmasExpNow } from '../systems/xmasTree';
import { xmasFetch } from '../ui/xmasDom';
import inviteBannerPng from '../assets/invite/banner.png?url';   // 🤝 (director 9 Dec: a nice banner button — PixelLab)
import { invitePics } from '../ui/invitePics';
import { loadAtlas, unpackAtlas } from '../world/atlas';
/** the PixelLab item icons have been loaded and swapped in (they stay for the whole session) */
let ICONS_SWAPPED = false;
import { mountOn, mountsOf, nextRide } from '../systems/mounts';
import { vipActive, diamonds } from '../systems/premium';
import { dayKey } from '../systems/daily';
import { skillIconKey } from '../ui/skin';
import { formName } from '../data/classes';
import { Panels } from '../ui/panels';
import { sfx } from '../audio/sfx';
import { openPromo, promoEv, refreshPromo } from '../ui/promoDom';
import { refreshSkinEvent, skinEventShown, skinEventLeft, openSkinChest, skinEventOn, skinEventPopup } from '../ui/skinChest';
import { ensureDot } from '../world/skinFx';
import { openWiki } from '../ui/wiki';
import { openBossList, bossesNow } from '../ui/bossListDom';
import { chestOf } from '../ui/skinChest';
import { wbFlag, fmtDmg, WB_BANDS } from '../systems/worldBoss';
import { wb, wbShown, wbLive, wbLeft, refreshWb, openWorldBoss, wbToast } from '../ui/worldBossDom';
import wbBossUrl from '../assets/td/bs7_idle.webp?url';
const WB_STRIP_KEY = 'mcWbStripOff';
/** 📣 the world boss call-to-arms hidden by its × (30 min, this device) */
const wbStripOff = () => { try { return Date.now() < (Number(localStorage.getItem(WB_STRIP_KEY)) || 0); } catch { return false; } };
import type { UIScene } from '../ui/panels';
import { godIntroCheck } from '../ui/templeDom';
import { MenuDrop, type DropRow } from '../ui/menuDrop';
import { openPara } from '../ui/paraDom';
import { openForge } from '../ui/divineDom';

const VH = 400;
export interface TdHost extends Phaser.Scene {
  heroKey(): string; levelUpFx(): void; resetJoy(): void; stageTitle(): string;
  castSkill(i: number): void; skillReady: Record<string, number>; stageN: number; toggleAuto(): void;
  usePotion(kind: 'hp' | 'mp', manual: boolean): boolean; potT: number; mpT: number; potLen?: number;
}

/** ⭐ the glory stars last seen (a new one = a line in the corner; kept while the HUD restarts between maps) */
let starSeen = -1;
/** the online counter's last answer (kept while the HUD restarts between maps) */
const onlineNow = { n: 0, at: 0 };
/** (🔗) a guest was asked to link Google this time the game opened */
let guestAsked = false;
export class TdUIScene extends Phaser.Scene {
  kit!: UIKit;
  u = 1; VW = 640; VH = 400;
  panels!: Panels;
  root!: Phaser.GameObjects.Container;
  hud!: Phaser.GameObjects.Graphics;
  portrait!: Phaser.GameObjects.Image;
  lvText!: Phaser.GameObjects.Text; hpText!: Phaser.GameObjects.Text; expText!: Phaser.GameObjects.Text;
  resText!: Phaser.GameObjects.Text; stageText!: Phaser.GameObjects.Text; resTexts: Phaser.GameObjects.Text[] = [];
  formBtn!: Phaser.GameObjects.Container;
  actBtn!: Phaser.GameObjects.Container; actLabel = ''; actCb: (() => void) | null = null;
  toasts: Phaser.GameObjects.Text[] = [];
  lastKey = ''; refreshT = 0;
  mpText!: Phaser.GameObjects.Text;
  rideBtn?: Phaser.GameObjects.Container; rideBg?: Phaser.GameObjects.Graphics; rideTx?: Phaser.GameObjects.Text; rideOn?: boolean;
  warBtn?: Phaser.GameObjects.Container; warBg?: Phaser.GameObjects.Graphics; warTx?: Phaser.GameObjects.Text;
  autoBtn!: Phaser.GameObjects.Container; autoBg!: Phaser.GameObjects.Graphics; autoTx!: Phaser.GameObjects.Text;
  questG!: Phaser.GameObjects.Graphics; questText!: Phaser.GameObjects.Text; questZone!: Phaser.GameObjects.Zone;
  offText?: Phaser.GameObjects.Text; offSince = 0; offShown = false; chatLog: { id: string; name: string; text: string }[] = [];
  chatLines: { line: string; t: number }[] = []; chatText?: Phaser.GameObjects.Text;
  /** the last chat lines (fade 15 s after the newest) */
  /** a left-side button shows its picture (art-source/pixellab/hudbtn → ui_hb_<key>) instead of the emoji — director 22 Nov */
  hudIcon(b: Phaser.GameObjects.Container, key: string) {
    if (!this.textures.exists('ui_hb_' + key)) return b;
    (b.getData('label') as Phaser.GameObjects.Text | undefined)?.setText('');
    const im = this.add.image(b.width / 2, b.height / 2, 'ui_hb_' + key); im.setScale(Math.min(17 / im.width, (b.height - 4) / im.height));
    b.addAt(im, Math.max(0, b.length - 1));   // (under the touch zone)
    return b;
  }
  drawChat() { if (!this.chatText) return; const live = this.chatLines.filter(l => this.time.now - l.t < 15000); this.chatText.setText(live.map(l => l.line).join('\n')).setAlpha(live.length ? 1 : 0); }
  potBtns: { kind: 'hp' | 'mp'; c: Phaser.GameObjects.Container; n: Phaser.GameObjects.Text; cd: Phaser.GameObjects.Graphics; r: number; ic?: Phaser.GameObjects.Image; bg?: Phaser.GameObjects.Arc; key?: string }[] = [];
  skillBtns: { id: string; icon: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Arc; cd: Phaser.GameObjects.Graphics; cdText: Phaser.GameObjects.Text; mp: Phaser.GameObjects.Text; c: Phaser.GameObjects.Container; x: number; y: number; r: number }[] = [];
  skillSet = '';

  preload() {
    // skill and item icons come in one atlas page each (tools/pack_atlas.py)
    // PixelLab item icons replace the code-drawn fallback icons made at boot
    // (once per session: after the swap the 'pl_' keys are gone, so without this every scene change downloaded them all again)
    if (!ICONS_SWAPPED) {
      loadAtlas(this, 'skill'); loadAtlas(this, 'icon');
      this.load.once('complete', () => { unpackAtlas(this, 'skill', 'sk_'); unpackAtlas(this, 'icon', 'icon_', true); ICONS_SWAPPED = true; });
    }
  }

  /** ⚔ the attack button (director 22 Nov: "make it pretty"): round, the class's own metal ring like the skills, the
   *  weapon in your hand painted inside; it glows while you swing. The touch itself is still read by TopDownScene. */
  atkBtn: { c: Phaser.GameObjects.Container; glow: Phaser.GameObjects.Arc; key: string } | null = null;
  buildAttack() {
    this.atkBtn?.c.destroy(); this.atkBtn = null;
    const s = S(), bs = uiOpt(s).btn, R9 = this.VH / 9 * bs, ax = this.VW - R9 * 1.3, ay = this.VH - R9 * 1.3, R = R9 * 0.7;
    const cls = s.cls ?? 'novice', letter = cls === 'cleric' ? 't' : cls === 'assassin' ? 'n' : cls === 'novice' || !s.tier ? 'v' : cls[0];
    const tierNow = (s as { useTier?: number }).useTier ?? s.tier ?? 0, look = ringLook(letter + (tierNow >= 4 ? '5' : '1'));   // (form 5: the gold ring with stars)
    const c = this.add.container(ax, ay), glow = this.add.circle(0, 0, R * 1.4, look.glow, 0).setBlendMode(Phaser.BlendModes.ADD);
    const g = this.add.graphics(); drawRing(g, R, look);
    g.fillStyle(look.glow, 0.1).fillCircle(0, 0, R); g.fillStyle(look.glow, 0.14).fillCircle(0, 0, R * 0.62); g.fillStyle(0xffffff, 0.08).fillCircle(-R * 0.18, -R * 0.2, R * 0.38);   // (lit from the top-left, the class colour inside)
    const wu = s.equip?.weapon, w = wu != null ? s.inventory.find(i => i.uid === wu) : null, tex = w ? 'icon_' + itemDef(w.id).icon : '';
    c.add([glow, g]);
    if (tex && this.textures.exists(tex)) { const im = this.add.image(0, 0, tex); im.setScale(R * 1.7 / Math.max(im.width, im.height)); c.add(im); }
    else { const t = this.add.graphics(); t.lineStyle(Math.max(3, R * 0.12), look.light, 0.95).lineBetween(-R * 0.4, R * 0.4, R * 0.4, -R * 0.4).lineBetween(-R * 0.48, R * 0.16, -R * 0.16, R * 0.48); c.add(t); }
    c.setDepth(-1); this.root.add(c);
    this.atkBtn = { c, glow, key: `${tex}|${letter}|${look.f5}|${bs}` };
  }
  /** 🩸 Free PK: the "hit people" button — the attack button's twin, beside it on the bottom row (director 1 Dec: "a pair with
   *  the normal attack button, only the name differs"); a switch: lit = chase and strike heroes only (no monster is touched) */
  pkBtn?: Phaser.GameObjects.Container;
  buildPkBtn() {
    this.pkBtn?.destroy(true); this.pkBtn = undefined;
    if (!fpkFlag.on) return;
    const s = S(), bs = uiOpt(s).btn, u = bs * this.VH / 400, R9 = this.VH / 9 * bs, ax = this.VW - R9 * 1.3, ay = this.VH - R9 * 1.3, R = R9 * 0.7 * 0.78;
    const cls = s.cls ?? 'novice', letter = cls === 'cleric' ? 't' : cls === 'assassin' ? 'n' : cls === 'novice' || !s.tier ? 'v' : cls[0];
    const tierNow = (s as { useTier?: number }).useTier ?? s.tier ?? 0, look = ringLook(letter + (tierNow >= 4 ? '5' : '1'));
    const c = this.add.container(ax - 180 * u, ay + 6 * u), glow = this.add.circle(0, 0, R * 1.45, 0xff2a2a, 0).setBlendMode(Phaser.BlendModes.ADD);
    const g = this.add.graphics(); drawRing(g, R, look);
    const fill = this.add.graphics();
    const wu = s.equip?.weapon, w = wu != null ? s.inventory.find(i => i.uid === wu) : null, tex = w ? 'icon_' + itemDef(w.id).icon : '';
    c.add([glow, fill, g]);
    if (tex && this.textures.exists(tex)) { const im = this.add.image(0, 0, tex); im.setScale(R * 1.6 / Math.max(im.width, im.height)); c.add(im); }
    const lb = this.kit.text(0, R + 1, tr('ตีคน'), 8, '#ffffff', { fontStyle: 'bold', backgroundColor: 'rgba(60,6,8,0.85)', padding: { x: 4, y: 0 } }).setOrigin(0.5, 0);
    const z = this.add.zone(0, 0, R * 2 + 8, R * 2 + 8).setInteractive();
    const td = this.td as unknown as { pkSetHold(on: boolean): void };
    z.on('pointerdown', () => { c.setScale(0.92); td.pkSetHold(true); draw(true); });   // (held = go for the nearest hero and hit — no lock needed)
    const up = () => { c.setScale(1); td.pkSetHold(false); draw(false); };
    z.on('pointerup', up); z.on('pointerout', up); z.on('pointerupoutside', up);
    c.add([lb, z]); c.setDepth(-1); this.root.add(c); this.pkBtn = c;
    function draw(on: boolean) { if (!fill.active) return; fill.clear().fillStyle(on ? 0xb01818 : 0x3a1010, on ? 0.75 : 0.45).fillCircle(0, 0, R); glow.setFillStyle(0xff2a2a, on ? 0.35 : 0); lb.setColor(on ? '#ffe07a' : '#ffffff'); }
    draw(false);
    this.tweens.add({ targets: glow, scale: 1.15, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  /** the skill buttons (3, forms 3-5: 4) around the attack button (stages only) */
  buildSkills() {
    this.skillBtns.forEach(b => b.c.destroy()); this.skillBtns = [];
    this.potBtns.forEach(b => b.c.destroy()); this.potBtns = [];
    const ids = currentSkills(S()); this.skillSet = ids.join(',');
    if (!this.td.stageN) return;
    this.buildPotions();
    const bs = uiOpt(S()).btn, R9 = this.VH / 9 * bs, ax = this.VW - R9 * 1.3, ay = this.VH - R9 * 1.3;
    const pos = [[-78, 10], [-64, -50], [-20, -82], [26, -92], [-70, -108]].map(([a, b]) => [a * bs * this.VH / 400, b * bs * this.VH / 400]);
    ids.slice(0, 5).forEach((id, i) => {   // (the 4th for forms 3-5 — director 26 Nov; ✚ the 5th: the Tank's party heal)
      const sk = SKILL_BY_ID[id]; if (!sk) return;
      const x = ax + pos[i][0], y = ay + pos[i][1], R = 17 * bs * this.VH / 400;
      const c = this.add.container(x, y);
      // 🎯 the round frame in the class's own metal (ui/skillRing.ts); the picture fills the circle inside it (its own
      // painted rim is cut off by the mask), a glow in the class colour breathes behind it while the skill is ready
      const look = ringLook(id), glow = this.add.circle(0, 0, R * 1.45, look.glow, 0).setBlendMode(Phaser.BlendModes.ADD);
      const bg = this.add.graphics(); drawRing(bg, R, look);
      const key = this.textures.exists('sk_' + id) ? 'sk_' + id : skillIconKey(this, sk);
      const icon = this.add.image(0, 0, key); icon.setScale((R * 2) * 1.12 / Math.max(icon.width, icon.height));
      const mask = this.add.graphics().fillCircle(x, y, R).setVisible(false); icon.setMask(mask.createGeometryMask());
      const cd = this.add.graphics();
      const cdText = this.kit.text(0, 0, '', 9, '#ffffff').setOrigin(0.5);
      const mp = this.kit.text(0, R - 2, String(sk.mp), 6.5, '#8fc8ff').setOrigin(0.5, 0);
      const z = this.add.zone(0, 0, R * 2 + 6, R * 2 + 6).setInteractive();
      let holdT: Phaser.Time.TimerEvent | null = null;   // (📖 hold the button: what the skill does)
      z.on('pointerdown', () => { c.setScale(0.92); this.td.castSkill(i); holdT = this.time.delayedCall(550, () => this.toast(`📖 ${tr(sk.name)}: ${tr(skillInfo(sk))} • MP ${sk.mp} • ${sk.cooldown / 1000}s`, '#ffe7a0')); });
      const up = () => { c.setScale(1); holdT?.remove(); holdT = null; };
      z.on('pointerup', up); z.on('pointerout', up);
      c.add([glow, bg, icon, cd, cdText, mp, z]);
      this.root.add(c);
      this.skillBtns.push({ id, icon, glow, cd, cdText, mp, c, x, y, r: R });
    });
  }
  /** two potion buttons left of the skills (HP, MP) with the count; tap = drink, the small ⚙ = potion settings */
  buildPotions() {
    const bs = uiOpt(S()).btn, u = bs * this.VH / 400, R9 = this.VH / 9 * bs, ax = this.VW - R9 * 1.3, ay = this.VH - R9 * 1.3, R = 14 * u;
    ([['hp', -124, 26, 'icon_potion_hp', 0xc83a3a], ['mp', -112, -30, 'icon_potion_mp', 0x3a6ac8]] as const).forEach(([kind, dx, dy, key, col]) => {
      const c = this.add.container(ax + dx * u, ay + dy * u);
      const bg = this.add.circle(0, 0, R + 2, 0x0b0806, 0.8).setStrokeStyle(2, col, 1);
      const ic = this.textures.exists(key) ? this.add.image(0, 0, key) : this.add.text(0, 0, kind === 'hp' ? '❤' : '💧', { fontSize: R + 'px' }).setOrigin(0.5);
      if (ic instanceof Phaser.GameObjects.Image) ic.setScale((R * 1.7) / Math.max(ic.width, ic.height));
      const cd = this.add.graphics();
      const n = this.kit.text(R * 0.7, R * 0.45, '', 7, '#ffffff', { stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5);
      const z = this.add.zone(0, 0, R * 2 + 6, R * 2 + 6).setInteractive();
      z.on('pointerdown', () => { c.setScale(0.9); this.td.usePotion(kind, true); });
      z.on('pointerup', () => c.setScale(1)); z.on('pointerout', () => c.setScale(1));
      c.add([bg, ic, cd, n, z]); this.root.add(c);
      this.potBtns.push({ kind, c, n, cd, r: R, ic: ic instanceof Phaser.GameObjects.Image ? ic : undefined, bg, key });
    });
    // settings
    const gc = this.add.container(ax - 140 * u, ay - 4 * u);
    const gb = this.add.circle(0, 0, 9 * u, 0x0b0806, 0.75).setStrokeStyle(1.5, 0x8a6a40, 1);
    const gt = this.kit.text(0, 0, '⚙', 9, '#e8dcc0').setOrigin(0.5);
    const gz = this.add.zone(0, 0, 22 * u, 22 * u).setInteractive(); gz.on('pointerup', () => this.panels.open('potion'));
    gc.add([gb, gt, gz]); this.root.add(gc);
    this.potBtns.push({ kind: 'hp', c: gc, n: gt, cd: this.add.graphics(), r: 0 });   // (kept with the buttons so it is rebuilt with them)
  }
  updateSkills(now: number) {
    const s = S();
    { // the server restarts for an update / the network drops: first "reconnecting" (it comes back by itself), after a while the plain warning
      const off = !!accountToken() && !(play.ws && play.ws.readyState === WebSocket.OPEN);   // (connected but a brand-new save still seeding: not 'offline')
      if (!off) { if (this.offSince && this.offShown) this.toast('✔ เชื่อมต่อเซิร์ฟแล้ว', '#9fffb0'); this.offSince = 0; this.offShown = false; }
      else if (!this.offSince) this.offSince = now;
      const long = now - this.offSince > 12000, show = off && now - this.offSince > 1500;
      const cap = play.full && Date.now() - play.full.at < 90000 ? play.full : null;   // the server's cap (director's money limit)
      maintScreen(off && cap?.why === 'maint' ? cap.msg ?? '' : null);   // 🔧 maintenance: the whole screen says so (nothing is saved meanwhile)
      if (show && cap) { this.offShown = true; this.offText?.setText(cap.why === 'day' ? '🚧 วันนี้เซิร์ฟเปิดครบเวลาแล้ว — เปิดใหม่ 07:00 น. (ตอนนี้ของที่ได้จะไม่ถูกบันทึก)' : `🚧 เซิร์ฟเต็ม (${cap.n}/${cap.max} คน) — รอสักครู่ ระบบจะพาเข้าเองเมื่อมีที่ว่าง`).setBackgroundColor('rgba(90,50,10,0.85)'); }
      else if (show) { this.offShown = true; this.offText?.setText(long ? '⚠ ออฟไลน์ — กำลังเชื่อมต่อเซิร์ฟ... ของที่ได้ตอนนี้จะไม่ถูกบันทึก' : '🔄 กำลังเชื่อมต่อเซิร์ฟใหม่... รอสักครู่').setBackgroundColor(long ? 'rgba(110,20,20,0.85)' : 'rgba(20,60,110,0.85)'); }
      this.offText?.setVisible(show);
    }
    if (this.chatLines.length && (Math.floor(now / 500) % 2 === 0)) this.drawChat();
    for (const b of this.potBtns) {
      if (!b.r) continue;
      const left = (b.kind === 'hp' ? this.td.potT : this.td.mpT) - this.td.time.now, n = potCount(s, b.kind);
      { // ✦ the button shows the potion it drinks next (the divine one in the god form) and how many of THAT kind are left
        const it = pickPotion(s, b.kind), key = it ? 'icon_' + itemDef(it.id).icon : b.kind === 'hp' ? 'icon_potion_hp' : 'icon_potion_mp', god = !!it && it.id.endsWith('_g');
        if (b.ic && b.key !== key && this.textures.exists(key)) { b.key = key; b.ic.setTexture(key).setScale((b.r * 1.7) / Math.max(b.ic.width, b.ic.height)); b.bg?.setStrokeStyle(god ? 3 : 2, god ? 0xffd84a : b.kind === 'hp' ? 0xc83a3a : 0x3a6ac8, 1); }
        if (it) { const m = potN(s, it.id); b.n.setText(m > 99 ? '99+' : String(m)).setColor(god ? '#ffe680' : '#ffffff'); }
        else b.n.setText('0').setColor('#ff8a6a');
        b.cd.clear(); if (left > 0) b.cd.fillStyle(0x000000, 0.6).slice(0, 0, b.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, left / (b.kind === 'hp' ? this.td.potLen ?? POT_CD : POT_CD)), false).fillPath();
        b.c.setAlpha(n ? 1 : 0.55);
      }
    }
    if (currentSkills(s).join(',') !== this.skillSet) this.buildSkills();
    if (this.atkBtn) {   // ⚔ the attack button: rebuilt when the weapon / class changes; glows and dips while swinging
      const wu = s.equip?.weapon, w = wu != null ? s.inventory.find(i => i.uid === wu) : null, tex = w ? 'icon_' + itemDef(w.id).icon : '';
      if (!this.atkBtn.key.startsWith(tex + '|') || this.atkBtn.key.split('|')[1] !== ((s.cls ?? 'novice') === 'cleric' ? 't' : (s.cls ?? 'novice') === 'novice' || !s.tier ? 'v' : (s.cls ?? 'v')[0])) this.buildAttack();
      const on = !!(this.td as unknown as { attacking?: boolean }).attacking;
      this.atkBtn.glow.setFillStyle(this.atkBtn.glow.fillColor, on ? 0.32 : 0.1 + 0.05 * Math.sin(now / 400)); this.atkBtn.c.setScale(on ? 0.94 : 1);
    }
    for (const b of this.skillBtns) {
      const sk = SKILL_BY_ID[b.id], left = (this.td.skillReady[b.id] ?? 0) - now, R = b.r;
      b.cd.clear();
      if (left > 0) {
        const f = Math.min(1, left / skillCd(s, sk));
        b.cd.fillStyle(0x000000, 0.6).slice(0, 0, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f, false).fillPath();
        b.cdText.setText(String(Math.ceil(left / 1000)));   // (⚡ whole seconds: the text is redrawn once a second, not ten times)
      } else b.cdText.setText('');
      const mpOk = (s.mp ?? 0) >= sk.mp; b.icon.setAlpha(mpOk ? 1 : 0.4);
      b.glow.setFillStyle(b.glow.fillColor, left <= 0 && mpOk ? 0.16 + 0.1 * Math.sin(now / 260) : 0);   // (ready: the class colour breathes)
    }
  }

  constructor() { super('TdUI'); }

  get td() { return this.scene.get('TopDown') as TdHost; }
  /** what Panels expects from the old WorldScene */
  get world() {
    const key = this.td.heroKey();
    return { hero: { ai: true, portrait: () => ({ key: `c_${key}_idle`, frame: 0 }) }, levelUpFx: () => this.td.levelUpFx() };
  }
  controlsReset() { this.td.resetJoy(); }
  enterStage(n: number, room?: number) { (this.td as unknown as { enterStage(n: number, room?: number): void }).enterStage(n, room); }
  enterTower(f: number) { (this.td as unknown as { enterTower(f: number): void }).enterTower(f); }   // 🗼
  /** which buildings a plot may hold: the home plot only takes the player's home */
  plotChoices(plot: number): string[] { return plot === 9 ? ['home'] : []; }
  reloadWorld() { this.scene.get('TopDown').scene.restart({ stage: 0 }); }
  toggleFullscreen() {
    sfx.click();
    const r = toggleFullscreen();
    if (r === 'ios') this.toast(lang() === 'en' ? 'iPhone: tap Share ⬆ → "Add to Home Screen", then open Mourncrown from the home screen for full screen' : 'iPhone: แตะปุ่มแชร์ ⬆ → "เพิ่มไปยังหน้าจอโฮม" แล้วเปิด Mourncrown จากหน้าโฮม จะเล่นเต็มจอ', '#ffd84a');
  }

  // 🎁 the skin chest event's button (director 25 Nov: "a menu of its own, a moving game-like button; gone when the event ends"):
  // the treasure chest floating with a breathing glow and sparkles, the time left under it — left of the minimap
  evChest?: Phaser.GameObjects.Container; evLoading = false;
  evChestInit() {
    this.evLoading = false; this.evChest = undefined;   // (the scene object outlives a restart)
    const build = () => {
      if (!this.sys.isActive() || !this.root?.active) return;
      this.evChest?.destroy(true); this.evChest = undefined;
      if (!skinEventShown() || wbFlag.on) return;
      const ck = chestOf(), ek = ck.includes('xmas') ? 'ev_chest_x' : 'ev_chest';   // (🎄 the Christmas box has its own chest)
      if (!this.textures.exists(ek)) { if (!this.evLoading) { this.evLoading = true; this.load.image(ek, ck); this.load.once('filecomplete-image-' + ek, () => { this.evLoading = false; build(); }); this.load.start(); } return; }
      ensureDot(this);
      const k = this.kit, x = this.VW - 172, y = 92, c = this.add.container(x, y);
      const glow = this.add.image(0, 0, 'fx_skin_dot').setTint(0xffc24a).setBlendMode(Phaser.BlendModes.ADD).setScale(2.6).setAlpha(0.55);
      const glow2 = this.add.image(0, 0, 'fx_skin_dot').setTint(0xc08aff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.8).setAlpha(0.4);
      const ch = this.add.image(0, -2, ek); ch.setScale(40 / ch.height);
      const sp = this.add.particles(0, 0, 'fx_skin_dot', { x: { min: -20, max: 20 }, y: { min: -4, max: 14 }, speedY: { min: -26, max: -12 }, lifespan: 900, scale: { start: 0.14, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffe7a0, 0xffc24a, 0xd8a8ff], frequency: 120, blendMode: Phaser.BlendModes.ADD });
      const lb = k.text(0, 24, '', 7.5, '#ffe7a0', { backgroundColor: 'rgba(30,14,40,0.75)', padding: { x: 4, y: 1 }, fontStyle: 'bold', align: 'center' }).setOrigin(0.5, 0);
      const z = this.add.zone(0, 4, 56, 62).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { sfx.click(); openSkinChest(); });
      c.add([glow, glow2, sp, ch, lb, z]); this.root.add(c); this.evChest = c;
      this.tweens.add({ targets: ch, y: -7, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.time.addEvent({ delay: 2800, loop: true, callback: () => { if (ch.active) this.tweens.add({ targets: ch, angle: { from: -6, to: 6 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => ch.setAngle(0) }); } });   // (a little shake now and then: "open me")
      this.tweens.add({ targets: [glow, glow2], alpha: { from: 0.25, to: 0.7 }, scale: '+=0.4', duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const upd = () => { lb.setText(`${ek === 'ev_chest_x' ? '🎄 ' + tr('อีเวนต์คริสต์มาส') : '🎁 ' + tr('อีเวนต์สกิน')}\n${skinEventLeft(true)}`); lb.x = Math.max(-30, Math.min(0, this.VW - 148 - lb.width / 2 - x)); };   // (30 Nov: a long label ran under the minimap — only the label steps left, never onto the world boss button)
      if (skinEventOn()) this.time.delayedCall(2500, () => skinEventPopup());   // (📣 once per event on this device)
      upd(); this.time.addEvent({ delay: 1000, loop: true, callback: () => { if (!skinEventShown()) { build(); return; } if (lb.active) upd(); } });
    };
    void refreshSkinEvent().then(build);
    bus.on('skinev', build); const iv = window.setInterval(() => void refreshSkinEvent(), 5 * 60000);
    this.events.once('shutdown', () => { bus.off('skinev', build); clearInterval(iv); });
  }
  // 📣 the post event's glowing sign (director 30 Nov: "a glowing sign button: event — come get SL"): the red event box
  // floating in a warm glow, its label blinking; shown while the back office has the event on
  promoBtn?: Phaser.GameObjects.Container;
  promoBtnInit() {
    this.promoBtn = undefined;
    const build = () => {
      if (!this.sys.isActive() || !this.root?.active) return;
      this.promoBtn?.destroy(true); this.promoBtn = undefined;
      if (!promoEv.on || wbFlag.on || fpkFlag.on) return;
      ensureDot(this);
      const k = this.kit, x = 80, y = 122, c = this.add.container(x, y);   // (left, under the quest tracker: top right is full and the tutorial bar sits there)
      const glow = this.add.image(0, 0, 'fx_skin_dot').setTint(0xff6a3a).setBlendMode(Phaser.BlendModes.ADD).setScale(2.8).setAlpha(0.6);
      const glow2 = this.add.image(0, 0, 'fx_skin_dot').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setScale(1.8).setAlpha(0.45);
      const ic = this.add.image(0, -4, this.textures.exists('icon_promo_box') ? 'icon_promo_box' : 'icon_secret_box').setScale(1.05);
      const sp = this.add.particles(0, 0, 'fx_skin_dot', { x: { min: -18, max: 18 }, y: { min: -4, max: 12 }, speedY: { min: -30, max: -12 }, lifespan: 850, scale: { start: 0.15, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffe07a, 0xff7a4a, 0xff4a5a], frequency: 110, blendMode: Phaser.BlendModes.ADD });
      const lb = k.text(0, 22, `📣 ${tr('เชิญรับ SL')}\n🔥 ${tr('จำนวนจำกัด')}`, 7.5, '#ffe07a', { backgroundColor: 'rgba(60,12,10,0.85)', padding: { x: 4, y: 1 }, fontStyle: 'bold', align: 'center' }).setOrigin(0.5, 0);
      const z = this.add.zone(0, 4, 56, 62).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { sfx.click(); openPromo(); });
      c.add([glow, glow2, sp, ic, lb, z]); this.root.add(c); this.promoBtn = c;
      this.tweens.add({ targets: ic, y: -9, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: [glow, glow2], alpha: { from: 0.25, to: 0.75 }, scale: '+=0.45', duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: lb, alpha: { from: 1, to: 0.55 }, duration: 700, yoyo: true, repeat: -1 });
    };
    const first = () => void refreshPromo().then(build);
    first(); bus.on('promoev', build); bus.on('net:ready', first);
    const iv = window.setInterval(() => void refreshPromo(), 5 * 60000);
    this.events.once('shutdown', () => { bus.off('promoev', build); bus.off('net:ready', first); clearInterval(iv); });
  }
  // 🩸 Free PK's button on the game screen (director 1 Dec: "put the Free PK button on the game screen — with an aura"): the
  // game's own crossed-swords icon in a blood-red pulsing glow with rising embers, under the post event's sign (or in its
  // place when that is off); tap = into the Lawless Land. Hidden while there.
  // 🥚 the egg event's sign (director 7 Dec: "a banner like the altar event's", new PixelLab art): the golden egg in its nest
  // floating in a warm glow under the left signs; my eggs + the time left under it; tap = the egg window. Only while the event is on.
  eggBtn?: Phaser.GameObjects.Container;
  eggBtnInit() {
    this.eggBtn = undefined;
    const build = () => {
      if (!this.sys.isActive() || !this.root?.active || this.eggBtn) return;
      if (!this.textures.exists('ev_eggsign')) { this.load.image('ev_eggsign', eggSignPng); this.load.once('filecomplete-image-ev_eggsign', build); this.load.start(); return; }
      ensureDot(this);
      const k = this.kit, c = this.add.container(72, 122);
      const glow = this.add.image(0, 0, 'fx_skin_dot').setTint(0xffc24a).setBlendMode(Phaser.BlendModes.ADD).setScale(2.8).setAlpha(0.6);
      const glow2 = this.add.image(0, 0, 'fx_skin_dot').setTint(0xfff0a0).setBlendMode(Phaser.BlendModes.ADD).setScale(1.8).setAlpha(0.45);
      const ic = this.add.image(0, -4, 'ev_eggsign'); ic.setScale(46 / ic.height);
      const sp = this.add.particles(0, 0, 'fx_skin_dot', { x: { min: -18, max: 18 }, y: { min: -6, max: 10 }, speedY: { min: -30, max: -12 }, lifespan: 900, scale: { start: 0.15, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffe07a, 0xffffff, 0x9fe8ff, 0xffa0d0], frequency: 110, blendMode: Phaser.BlendModes.ADD });
      const lb = k.text(0, 22, '', 7.5, '#ffe8a0', { backgroundColor: 'rgba(50,30,6,0.85)', padding: { x: 4, y: 1 }, fontStyle: 'bold', align: 'center' }).setOrigin(0.5, 0);
      const z = this.add.zone(0, 4, 56, 62).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { sfx.click(); this.panels.open('egg'); });
      c.add([glow, glow2, sp, ic, lb, z]); this.root.add(c); this.eggBtn = c;
      this.tweens.add({ targets: ic, y: -9, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.time.addEvent({ delay: 3200, loop: true, callback: () => { if (ic.active) this.tweens.add({ targets: ic, angle: { from: -5, to: 5 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => ic.setAngle(0) }); } });   // (a little wobble now and then: the egg is about to hatch)
      this.tweens.add({ targets: [glow, glow2], alpha: { from: 0.25, to: 0.75 }, scale: '+=0.45', duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const upd = () => {
        if (!c.active) return;
        const on = eggLiveC() && !wbFlag.on && !fpkFlag.on; c.setVisible(on); if (!on) return;
        c.y = 122 + (this.promoBtn?.active ? 70 : 0) + (this.fpkBtn?.active ? 70 : 0);   // (under the post event's sign / Free PK when they show)
        lb.setText(`🥚 ${tr('งานไข่ปาฏิหาริย์')}\n${tr('ไข่')} ${eggsOf(S()).toLocaleString()} • ${eggLeft()}`);
      };
      upd(); this.time.addEvent({ delay: 1000, loop: true, callback: upd });
    };
    this.time.delayedCall(400, build);   // (after create: the scene's loader is free then)
  }
  // 🤝 the invite-a-friend sign (director 9 Dec: "the game is dying — invite event"): the PixelLab gift box with a teal star,
  //  glowing, under the other left signs; tap = the invite window (fairy / wing / skins to earn)
  inviteBtn?: Phaser.GameObjects.Container;
  inviteBtnInit() {
    this.inviteBtn = undefined;
    const build = () => {
      if (!this.sys.isActive() || !this.root?.active || this.inviteBtn || !REF_ON) return;
      if (!this.textures.exists('inv_gift') || !this.textures.exists('inv_banner')) {   // (the window's pictures come with it: loaded once here, never while the window opens)
        this.load.image('inv_gift', inviteGiftPng); this.load.image('inv_banner', inviteBannerPng); for (const [k2, u2] of invitePics()) if (!this.textures.exists(k2)) this.load.image(k2, u2);
        this.load.once('complete', build); this.load.start(); return; }
      ensureDot(this);
      const k = this.kit, c = this.add.container(80, 122);
      const glow = this.add.image(0, 0, 'fx_skin_dot').setTint(0x5ae8d0).setBlendMode(Phaser.BlendModes.ADD).setScale(3.4, 1.8).setAlpha(0.55);
      const bn = this.add.image(0, 0, 'inv_banner'); bn.setScale(124 / bn.width);
      const ic = this.add.image(-38, -2, 'inv_gift'); ic.setScale(26 / ic.height);
      const sp = this.add.particles(0, 0, 'fx_skin_dot', { x: { min: -54, max: 54 }, y: { min: -10, max: 10 }, speedY: { min: -22, max: -8 }, lifespan: 900, scale: { start: 0.12, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0x8af0e0, 0xfff2b0, 0xffffff], frequency: 140, blendMode: 'ADD' });
      const lb = k.text(8, -1, `🤝 ${tr('ชวนเพื่อน')}\n${tr('ปีก + สกิน + 💎')}`, 7.5, '#fff2c0', { fontStyle: 'bold', align: 'center', stroke: '#06282a', strokeThickness: 2 }).setOrigin(0.5);
      const z = this.add.zone(0, 0, 124, 50).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { sfx.click(); this.panels.open('refer'); });
      c.add([glow, bn, sp, ic, lb, z]); this.root.add(c); this.inviteBtn = c;
      this.tweens.add({ targets: ic, y: -6, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: glow, alpha: { from: 0.25, to: 0.7 }, scale: '+=0.4', duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const upd = () => {
        if (!c.active) return;
        const on = !wbFlag.on && !fpkFlag.on; c.setVisible(on); if (!on) return;
        c.y = 122 + (this.promoBtn?.active ? 70 : 0) + (this.fpkBtn?.active ? 70 : 0) + (this.eggBtn?.active && this.eggBtn.visible ? 70 : 0);   // (under the other signs)
      };
      upd(); this.time.addEvent({ delay: 1000, loop: true, callback: upd });
    };
    this.time.delayedCall(500, build);
  }
  /** 🎉 the weekend event sign (systems/weekEv.ts): under the invite banner, from Friday to the end of Sunday (Thai time) */
  weekEvBtnInit() {
    const build = () => {
      if (!this.sys.isActive() || !this.root?.active) return;
      if (!this.textures.exists('wk_banner')) { this.load.image('wk_banner', weekBannerPng); this.load.once('complete', build); this.load.start(); return; }
      ensureDot(this);
      const k = this.kit, c = this.add.container(72, 180);
      const bn = this.add.image(0, 0, 'wk_banner'); bn.setScale(124 / bn.width);
      const sp = this.add.particles(0, 0, 'fx_skin_dot', { x: { min: -54, max: 54 }, y: { min: -10, max: 10 }, speedY: { min: -20, max: -6 }, lifespan: 900, scale: { start: 0.1, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffd84a, 0xff9a3a, 0xffffff], frequency: 160, blendMode: 'ADD' });
      const lb = k.text(0, -1, '', 7.2, '#fff2c0', { fontStyle: 'bold', align: 'center', stroke: '#3a0a10', strokeThickness: 2 }).setOrigin(0.5);
      const z = this.add.zone(0, 0, 124, 50).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { sfx.click(); const e = weekEvNow(), nx = weekEvNext();
        bus.emit(EV.TOAST, e?.kind === 'xmas' ? `🎄 ${tr('ฟาร์มมอนเก็บต้นคริสต์มาส แล้วนำไปบริจาคที่ผู้เฒ่าในหมู่บ้าน — ยิ่งทั้งเซิร์ฟบริจาคมาก EXP ทั้งเซิร์ฟยิ่งสูง (สูงสุด x2.2)')}` : e ? `🎉 ${tr('กิจกรรมสุดสัปดาห์')}: ${tr(WEEK_EV_NAME[e.kind])} — ${tr('ทั้งเซิร์ฟ ถึงคืนวันอาทิตย์')}` : `🎉 ${tr('สุดสัปดาห์นี้')}: ${tr(WEEK_EV_NAME[nx.kind])} (${tr('เสาร์–อาทิตย์')})`, '#ffe7a0'); });
      c.add([bn, sp, lb, z]); this.root.add(c);
      const fmt = (ms: number) => { const m = Math.max(0, Math.floor(ms / 60000)), h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)} ${tr('วัน')} ${h % 24} ${tr('ชม.')}` : `${h} ${tr('ชม.')} ${m % 60} ${tr('นาที')}`; };
      const upd = () => {
        if (!c.active) return;
        const now = Date.now(), e = weekEvNow(now), nx = weekEvNext(now), soon = !e && nx.at - now < 86400000;
        if (e?.kind === 'xmas') xmasFetch();   // (🎄 the server's tree count, every minute)
        const on = (!!e || soon) && !wbFlag.on && !fpkFlag.on; c.setVisible(on); if (!on) return;
        lb.setText(e?.kind === 'xmas' ? `🎄 EXP x${(1 + xmasExpNow(now) / 100).toFixed(1)} • ${XMAS.total.toLocaleString()} ${tr('ต้น')}\n${tr('เหลือ')} ${fmt(e.end - now)}` : e ? `🎉 ${tr(WEEK_EV_NAME[e.kind])}\n${tr('เหลือ')} ${fmt(e.end - now)}` : `🎉 ${tr('พรุ่งนี้')}: ${tr(WEEK_EV_NAME[nx.kind])}\n${tr('เริ่มใน')} ${fmt(nx.at - now)}`);
        const ib = this.inviteBtn; c.y = ib?.active && ib.visible ? ib.y + 56 : 122 + (this.promoBtn?.active ? 70 : 0) + (this.eggBtn?.active && this.eggBtn.visible ? 70 : 0);
      };
      upd(); this.time.addEvent({ delay: 1000, loop: true, callback: upd });
    };
    this.time.delayedCall(700, build);
  }
  fpkBtn?: Phaser.GameObjects.Container;
  fpkBtnInit() {
    this.fpkBtn = undefined;
    const build = () => {
      if (!this.sys.isActive() || !this.root?.active) return;
      this.fpkBtn?.destroy(true); this.fpkBtn = undefined;
      if (fpkFlag.on || wbFlag.on || FPK_GATE.closed) return;
      ensureDot(this);
      const k = this.kit, x = 80, y = promoEv.on ? 192 : 122, c = this.add.container(x, y);
      const glow = this.add.image(0, 0, 'fx_skin_dot').setTint(0xff1a1a).setBlendMode(Phaser.BlendModes.ADD).setScale(2.8).setAlpha(0.6);
      const glow2 = this.add.image(0, 0, 'fx_skin_dot').setTint(0xff7a3a).setBlendMode(Phaser.BlendModes.ADD).setScale(1.8).setAlpha(0.45);
      const ic = this.add.image(0, -4, this.textures.exists('icon_sword3') ? 'icon_sword3' : 'ui_fs').setScale(1.05);
      const sp = this.add.particles(0, 0, 'fx_skin_dot', { x: { min: -18, max: 18 }, y: { min: -4, max: 12 }, speedY: { min: -34, max: -12 }, lifespan: 850, scale: { start: 0.16, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xff3a2a, 0xff8a4a, 0xffd07a], frequency: 90, blendMode: Phaser.BlendModes.ADD });
      const lb = k.text(0, 22, `🩸 Free PK
${tr('ตีกันได้ทุกคน')}`, 7.5, '#ffb0a0', { backgroundColor: 'rgba(60,6,8,0.85)', padding: { x: 4, y: 1 }, fontStyle: 'bold', align: 'center' }).setOrigin(0.5, 0);
      const z = this.add.zone(0, 4, 56, 62).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { sfx.click(); (this.td as unknown as { enterStage(n: number): void }).enterStage(FPK); });
      c.add([glow, glow2, sp, ic, lb, z]); this.root.add(c); this.fpkBtn = c;
      this.tweens.add({ targets: ic, y: -9, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: [glow, glow2], alpha: { from: 0.25, to: 0.8 }, scale: '+=0.45', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: lb, alpha: { from: 1, to: 0.6 }, duration: 750, yoyo: true, repeat: -1 });
    };
    this.time.delayedCall(60, build); bus.on('promoev', build); bus.on('net:ready', build);   // (a moment later: the HUD's root is not up yet while create runs)
    this.events.once('shutdown', () => { bus.off('promoev', build); bus.off('net:ready', build); });
  }
  // 🌋 the world boss event's button (director 26 Nov: "beside the skin chest, blinking, wiggling"): a burning crown with a
  // pulsing fire glow and embers; tap = the board / rewards / go fight. Shown from the event's announcement to its end
  wbBtn?: Phaser.GameObjects.Container;
  wbBtnInit() {
    this.wbBtn = undefined;
    const build = () => {
      if (!this.sys.isActive() || !this.root?.active) return;
      this.wbBtn?.destroy(true); this.wbBtn = undefined;
      if (wbFlag.on) return;
      const soon = !wbShown();   // (director 30 Nov: keep the button between events — "เร็วๆนี้")
      ensureDot(this);
      const k = this.kit, x = this.VW - 256, y = 92, c = this.add.container(x, y);   // (30 Nov: 10 px further from the skin chest — the two labels touched)
      const glow = this.add.image(0, 0, 'fx_skin_dot').setTint(0xff4a2a).setBlendMode(Phaser.BlendModes.ADD).setScale(2.8).setAlpha(0.6);
      const glow2 = this.add.image(0, 0, 'fx_skin_dot').setTint(0xb05aff).setBlendMode(Phaser.BlendModes.ADD).setScale(1.9).setAlpha(0.45);
      if (!this.textures.exists('wb_face')) {   // (director 27 Nov: the boss's own picture on the button, not the 🌋 — loaded once, then built again)
        this.load.spritesheet('wb_face', wbBossUrl, { frameWidth: 256, frameHeight: 256 }); this.load.once('complete', () => build()); if (!this.load.isLoading()) this.load.start();
        return;
      }
      const ic = this.add.image(0, -4, 'wb_face', 0).setScale(0.3);
      const sp = this.add.particles(0, 0, 'fx_skin_dot', { x: { min: -16, max: 16 }, y: { min: -2, max: 12 }, speedY: { min: -34, max: -14 }, lifespan: 800, scale: { start: 0.16, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xff7a3a, 0xffd08a, 0xc07aff], frequency: 70 });
      const lb = k.text(0, 22, '', 7.5, '#ffd0a0', { backgroundColor: 'rgba(40,8,10,0.8)', padding: { x: 4, y: 1 }, fontStyle: 'bold', align: 'center' }).setOrigin(0.5, 0);
      const z = this.add.zone(0, 4, 56, 62).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => { sfx.click(); if (soon) bus.emit(EV.TOAST, tr('🌋 บอสโลก — เร็วๆนี้! รอประกาศนะ'), '#ffd0a0'); else openWorldBoss(); });
      c.add([glow, glow2, sp, ic, lb, z]); this.root.add(c); this.wbBtn = c;
      this.tweens.add({ targets: ic, y: -8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.time.addEvent({ delay: 2200, loop: true, callback: () => { if (ic.active) this.tweens.add({ targets: ic, angle: { from: -10, to: 10 }, duration: 80, yoyo: true, repeat: 3, onComplete: () => ic.setAngle(0) }); } });   // (a wiggle now and then)
      this.tweens.add({ targets: [glow, glow2], alpha: { from: 0.2, to: 0.85 }, scale: '+=0.5', duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });   // (it blinks)
      // 📣 (director 27 Nov) the call to arms under the button while the boss can be fought: small, a wiggle now and then, × hides it 30 min
      let st1: Phaser.GameObjects.Text | undefined;
      if (!soon && wbLive() && !wbStripOff()) {
        const sc = this.add.container(0, 48), sg = this.add.graphics();
        st1 = k.text(-8, 4, '', 7.5, '#ffe0b0', { fontStyle: 'bold', align: 'center' }).setOrigin(0.5, 0);
        const st2 = k.text(-8, 16, `${tr('ไม่ล้ม = ไม่มีรางวัลปราบบอส')} · ${tr('แตะเพื่อไปตี ›')}`, 6.5, '#ffb08a', { align: 'center' }).setOrigin(0.5, 0);
        const w = Math.max(st2.width, 150) + 34, h = 28;   // (room on the right for the ×)
        const draw = (a: number) => sg.clear().fillStyle(0x2a0a08, 0.9).fillRoundedRect(-w / 2, 0, w, h, 6).lineStyle(1, 0xff7a3a, a).strokeRoundedRect(-w / 2, 0, w, h, 6);
        draw(0.9);
        const tz = this.add.zone(0, h / 2, w, h).setInteractive({ useHandCursor: true }); tz.on('pointerup', () => { sfx.click(); openWorldBoss(); });
        const xb = k.text(w / 2 - 10, h / 2, 'x', 8, '#ffe0c0', { backgroundColor: '#6a2214', padding: { x: 4, y: 1 }, fontStyle: 'bold' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        xb.on('pointerup', () => { sfx.click(); try { localStorage.setItem(WB_STRIP_KEY, String(Date.now() + 30 * 60000)); } catch { /* storage blocked: hidden until the next screen */ } sc.destroy(true); st1 = undefined; });
        sc.add([sg, st1, st2, tz, xb]); c.add(sc);
        const glowT = { a: 0.9 }; this.tweens.add({ targets: glowT, a: 0.3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onUpdate: () => { if (sg.active) draw(glowT.a); } });
        this.time.addEvent({ delay: 6000, loop: true, callback: () => { if (sc.active) this.tweens.add({ targets: sc, angle: { from: -3, to: 3 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => sc.setAngle(0) }); } });
      }
      const upd = () => { const left = fmtDmg(Math.max(0, wb.max - wb.sum)); lb.setText(`${tr('บอสโลก')}\n${soon ? tr('เร็วๆนี้') : wbLive() ? `${left} HP\n⏳ ${wbLeft(true)}` : wbLeft(true)}`); if (st1?.active) st1.setText(`🔥 ${tr('ช่วยกันโค่นบอสโลก!')} (${left} HP)`); };
      upd(); this.time.addEvent({ delay: 1000, loop: true, callback: () => { if (wbShown() === soon) { build(); return; } if (lb.active) upd(); } });
    };
    this.time.delayedCall(50, build);   // (the scene is not active yet inside create)
    let was = wbLive();
    const onEv = () => { build(); if (wbLive() && !was) wbToast(); was = wbLive(); };
    bus.on('wb:ev', onEv); const iv = window.setInterval(() => void refreshWb(), wbFlag.on ? 15000 : 120000);
    this.events.once('shutdown', () => { bus.off('wb:ev', onEv); clearInterval(iv); });
    void refreshWb();
  }
  /** 🌋 the world boss's room (director: "a clean screen for good clips"): only HP / MP, skills, potions, the stick and AUTO
   *  stay; the boss's big HP bar on top with my place; 🏠 out; 👁 shows everything again */
  wbBar?: (time: number) => void;
  wbHud() {
    const k = this.kit, list = [...this.root.list], hi = list.indexOf(this.hud), keep = new Set<unknown>([list[0], ...list.slice(hi, hi + 7), this.autoBtn]);
    const hide = list.filter(o => !keep.has(o)) as unknown as Phaser.GameObjects.Components.Visible[];
    let clean = true;
    const apply = () => { hide.forEach(o => o.setVisible(!clean)); if (this.minimap) this.minimap.hidden = clean; };
    apply();
    const eye = k.button(this.VW - 40, 6, 32, 20, '👁', () => { clean = !clean; apply(); sfx.click(); }, { size: 10, color: 0x2a2a3a });
    const out = k.button(this.VW - 104, 6, 60, 20, '🏠 ' + tr('ออก'), () => { sfx.click(); this.reloadWorld(); }, { size: 8.5, color: 0x3a2a2a });
    const g = this.add.graphics(), W = Math.min(360, this.VW - 440), X = (this.VW - W) / 2, Y = 8;
    const name = k.text(this.VW / 2, Y - 1, `🌋 ${tr('ราชันย์มงกุฎไว้ทุกข์')}`, 9, '#ffd8a0', { fontStyle: 'bold' }).setOrigin(0.5, 0);
    const hp = k.text(this.VW / 2, Y + 13, '', 7.5, '#ffffff').setOrigin(0.5, 0);
    const me = k.text(this.VW / 2, Y + 27, '', 7.5, '#ffe7a0', { backgroundColor: 'rgba(0,0,0,0.45)', padding: { x: 5, y: 1 } }).setOrigin(0.5, 0);
    this.root.add([g, name, hp, me, eye, out]);
    let shown = -1;
    this.wbBar = () => {
      if (!g.active || !hp.active || !me.active) { this.wbBar = undefined; return; }   // (left the boss room)
      if (clean) (this as unknown as { formBtn?: Phaser.GameObjects.Components.Visible }).formBtn?.setVisible(false);   // (it shows itself again when a form is ready)
      const b = (this.td as unknown as { combat?: { mons: { wbg?: boolean; alive: boolean; hp: number; max: number }[] } }).combat?.mons.find(m => m.wbg && m.alive);
      const max = b?.max || wb.max || 1, cur = b ? Math.max(0, b.hp) : Math.max(0, wb.max - wb.sum), f = Math.max(0, Math.min(1, cur / max));
      if (Math.abs(f - shown) > 0.0002) {
        shown = f; g.clear();
        g.fillStyle(0x140406, 0.85).fillRoundedRect(X - 2, Y + 11, W + 4, 14, 5).lineStyle(1, 0x9a3a2a, 1).strokeRoundedRect(X - 2, Y + 11, W + 4, 14, 5);
        g.fillStyle(0x8a1020, 1).fillRoundedRect(X, Y + 13, Math.max(2, W * f), 10, 4).fillStyle(0xff5a3a, 0.9).fillRect(X + 2, Y + 14, Math.max(0, W * f - 4), 3);
        hp.setText(`${fmtDmg(cur)} / ${fmtDmg(max)} (${(f * 100).toFixed(2)}%)`);
      }
      me.setText(wb.me ? `${tr('อันดับของคุณ')} #${wb.me.rank} (${WB_BANDS[wb.me.band]?.label ?? ''}) • ${fmtDmg(wb.me.d)} • ⏳ ${wbLeft(true)}` : `⏳ ${wbLeft(true)}`);
    };
  }
  /** how many times create ran (TopDownScene checks its HUD start / restart was not dropped) */
  madeN = 0;
  create() {
    this.madeN++;
    this.VH = VH / uiOpt(S()).scale;
    this.u = this.scale.height / this.VH;
    this.VW = this.scale.width / this.u;
    this.cameras.main.setOrigin(0, 0).setZoom(this.u);
    this.kit = new UIKit(this, () => Math.max(1, this.u));
    this.buffTx = []; this.buffT = 0;   // (the scene object is reused on every map change: the old texts are destroyed)
    this.toasts = []; this.lastKey = ''; this.actLabel = ''; this.actCb = null; this.skillBtns = []; this.skillSet = '';
    this.root = this.add.container(0, 0);
    this.panels = new Panels(this as unknown as UIScene);
    const k = this.kit;

    // top-left: portrait, level, HP / EXP bars, gold + materials
    // top-left: wooden frame, portrait in the carved ring, HP/EXP bars, resources with icons
    this.root.add(panelFrame(this, 6, 6, 206, 50));
    this.hud = this.add.graphics();
    this.portrait = this.add.image(28, 30, '__DEFAULT');
    const ring = this.add.image(28, 30, 'ui_ring0'); ring.setScale(44 / ring.width);
    this.lvText = k.text(28, 52, 'Lv1', 8, '#ffe7a0').setOrigin(0.5);
    this.hpText = k.text(128, 9.5, '', 7, '#ffffff').setOrigin(0.5, 0);
    this.expText = k.text(128, 29, '', 6, '#e0d0ff').setOrigin(0.5, 0);
    this.mpText = k.text(128, 20.5, '', 6, '#d8ecff').setOrigin(0.5, 0);
    const topL = 216, topR = this.VW - 332, midR = this.VW - 152;   // (topR: left of the 9 top-bar buttons)
    this.stageText = k.text((topL + topR) / 2, 8, '', topR - topL < 300 ? 8 : 10, '#ffe7a0', { wordWrap: { width: Math.max(120, topR - topL - 6) }, align: 'center' }).setOrigin(0.5, 0);
    { // 🔥 the altar event's bar (director 3 Dec: small, at the top, easy to see) — only while the event is on; tap = where to go
      const cx = (topL + topR) / 2, bw = 220, by = topR - topL < 300 ? 30 : 34, g = this.add.graphics(), t = k.text(cx, by - 0.5, '', 7.5, '#ffffff', { stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5, 0);
      const z = this.add.zone(cx - bw / 2, by - 1, bw, 14).setOrigin(0).setInteractive(); this.root.add([g, t, z]);
      z.on('pointerup', () => { sfx.click(); bus.emit(EV.TOAST, '🔥 อีเวนต์บูชาเทพ: เดินไปหาผู้เฒ่าในหมู่บ้าน (หน้าศาลากลาง) — ถวายของ Rare~SL รับแต้มแลก EXP', '#ffd84a'); });
      const draw = () => {
        if (!t.active) return; altarFetch();
        const i = AC.info, on = altarLiveC(); g.clear(); g.setVisible(on); t.setVisible(on); z.setVisible(on); if (!on) return;
        const last = i?.steps[i.steps.length - 1].at ?? 35000, f = Math.min(1, (i?.total ?? 0) / last), nx = i ? altarNext(i) : null, live = i && i.exp.until > Date.now();
        g.fillStyle(0x1a0a04, 0.85).fillRoundedRect(cx - bw / 2, by - 1, bw, 13, 4).fillStyle(0xff7a2a, 0.95).fillRoundedRect(cx - bw / 2, by - 1, Math.max(4, bw * f), 13, 4).lineStyle(1, 0xffd84a, 0.9).strokeRoundedRect(cx - bw / 2, by - 1, bw, 13, 4);
        for (const st of i?.steps ?? []) g.fillStyle(0xffe7a0, 1).fillRect(cx - bw / 2 + bw * st.at / last - 0.5, by - 1, 1, 12);
        t.setText(`🔥 ${tr('บูชาเทพ')} ${(i?.total ?? 0).toLocaleString()}/${(nx?.at ?? last).toLocaleString()}${live ? ` • EXP+${i!.exp.pct}%` : nx ? ` → EXP+${nx.pct}%` : ''}`);
      };
      this.time.addEvent({ delay: 1000, loop: true, callback: draw }); draw();
    }
    { // 🥚 the egg event (director 7 Dec): a small chip at the top while it is on — my eggs; tap = where to go
      const cx = (topL + topR) / 2, bw = 200, by = topR - topL < 300 ? 30 : 34, g = this.add.graphics(), t = k.text(cx, by - 0.5, '', 7.5, '#ffffff', { stroke: '#000000', strokeThickness: 2 }).setOrigin(0.5, 0);
      const z = this.add.zone(cx - bw / 2, by - 1, bw, 14).setOrigin(0).setInteractive(); this.root.add([g, t, z]);
      z.on('pointerup', () => { sfx.click(); bus.emit(EV.TOAST, '🥚 งานไข่: ฟาร์มมอนทุกแมพเก็บไข่ แล้วไปหาผู้เฒ่าในหมู่บ้าน — แลก SSL / SL / ออร่า / ยา EXP / ทอง หรือหลอม L / SL เป็นไข่', '#ffe8a0'); });
      const draw = () => {
        if (!t.active) return; const on = eggLiveC() && !altarLiveC(); g.clear(); g.setVisible(on); t.setVisible(on); z.setVisible(on); if (!on) return;
        g.fillStyle(0x2a1a08, 0.85).fillRoundedRect(cx - bw / 2, by - 1, bw, 13, 4).lineStyle(1, 0xffe8a0, 0.9).strokeRoundedRect(cx - bw / 2, by - 1, bw, 13, 4);
        t.setText(`🥚 ${tr('งานไข่')} • ${tr('ไข่ของฉัน')} ${eggsOf(S()).toLocaleString()} • ${eggLeft()}`);
      };
      this.time.addEvent({ delay: 1000, loop: true, callback: draw }); draw();
    }
    // 🟢 how many are playing now (director: small, at the top) — kept across map changes
    { const t = k.text((topL + topR) / 2, topR - topL < 300 ? 19 : 22, '', 6.5, '#9fffb0').setOrigin(0.5, 0).setAlpha(0.85); this.root.add(t);
      const show = () => t.active && t.setText(onlineNow.n > 0 ? `🟢 ออนไลน์ ${onlineNow.n.toLocaleString()} คน` : '');
      const ask = () => { if (!accountToken()) return; onlineNow.at = Date.now(); fetch(SERVER + '/online').then(r => r.json()).then((j: { n: number; shown?: number }) => { onlineNow.n = Number(j.shown ?? j.n) || 0; show(); }).catch(() => undefined); };
      // the server sends the count with every heartbeat (2 min) and on connect; asked here only when it has not come for a while
      const onN = (n: number) => { onlineNow.n = n; onlineNow.at = Date.now(); show(); };
      bus.on('net:online', onN); this.events.once('shutdown', () => bus.off('net:online', onN));
      // 📢 the admin's megaphone (back office): a small gold banner under the title — readable, never in the way; tap to hide
      const onAnn = (m: { id: number; text: string; until: number }) => { let seen = 0; try { seen = Number(localStorage.getItem('mcAnn')) || 0; } catch { /* storage blocked */ }
        if (m.id <= seen || m.until < Date.now()) return; try { localStorage.setItem('mcAnn', String(m.id)); } catch { /* storage blocked */ } this.megaphone(m.text); };
      bus.on('net:ann', onAnn); this.events.once('shutdown', () => bus.off('net:ann', onAnn));
      this.raidBar(); this.guestWarn(); this.energyBar();
      show(); if (Date.now() - onlineNow.at > 180000) ask();
      this.time.addEvent({ delay: 60000, loop: true, callback: () => { if (Date.now() - onlineNow.at > 180000) ask(); } }); }
    // 🧪 active buffs under the minimap (players: which buff is on and how long is left) — systems/buffs.ts
    for (let i = 0; i < 4; i++) { const t = k.text(this.VW - 10, 145 + i * 16, '', 9, '#fff4c8', { backgroundColor: 'rgba(0,0,0,0.6)', padding: { x: 4, y: 2 }, fontStyle: 'bold' }).setOrigin(1, 0); this.buffTx.push(t); this.root.add(t); }   // (director: bigger, clearer)
    this.bandX = (topL + midR) / 2; this.bandW = Math.max(150, midR - topL - 52);
    // tutorial banner under the title
    this.tutG = this.add.graphics(); this.tutTx = k.text(this.bandX, 60, '', 8.5, '#fff4c8', { wordWrap: { width: Math.min(360, this.bandW - 16) }, align: 'center' }).setOrigin(0.5, 0);
    this.tutSkip = k.button(this.VW / 2 + 190, 28, 40, 16, 'ข้าม', () => { const st = S() as ReturnType<typeof S> & { tut?: number }; st.tut = 99; if (!('refused' in act('tutorialDone', {}))) this.toast('🎓 ข้ามการสอน — ได้รับของเริ่มต้นแล้ว', '#ffd84a'); saveGame(st); this.refresh(); }, { size: 7.5, color: 0x3a2a1a });
    this.root.add([this.tutG, this.tutTx, this.tutSkip]);
    this.root.add([this.hud, this.portrait, ring, this.lvText, this.hpText, this.expText, this.mpText, this.stageText]);
    // tap the portrait for the profile
    { const pz = this.add.zone(6, 6, 46, 48).setOrigin(0).setInteractive({ useHandCursor: true }); pz.on('pointerup', () => this.panels.open('profile')); this.root.add(pz); }
    if (!this.textures.exists('ui_diamond')) {   // 💎 icon drawn once
      const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const q = cv.getContext('2d')!;
      const gr = q.createLinearGradient(0, 4, 0, 36); gr.addColorStop(0, '#d8fbff'); gr.addColorStop(0.5, '#5ad2f0'); gr.addColorStop(1, '#1a6aa8');
      q.fillStyle = gr; q.beginPath(); q.moveTo(8, 14); q.lineTo(14, 5); q.lineTo(26, 5); q.lineTo(32, 14); q.lineTo(20, 36); q.closePath(); q.fill();
      q.strokeStyle = '#0b2a40'; q.lineWidth = 2; q.stroke(); q.strokeStyle = 'rgba(255,255,255,0.6)'; q.lineWidth = 1; q.beginPath(); q.moveTo(8, 14); q.lineTo(32, 14); q.moveTo(14, 5); q.lineTo(18, 14); q.lineTo(20, 36); q.moveTo(26, 5); q.lineTo(22, 14); q.stroke();
      this.textures.addCanvas('ui_diamond', cv);
    }
    this.resTexts = (['res0', 'res1', 'res2', 'res3', 'diamond'] as const).map((ic, i) => {   // (💎 too — director)
      const x = 54 + i * 31, im = this.add.image(x, 44, 'ui_' + ic); im.setScale(11 / im.height);
      const t = k.text(x + 7, 44, '0', 7, i === 4 ? '#8fe8ff' : '#ffe7a0').setOrigin(0, 0.5);
      this.root.add([im, t]); return t;
    });
    this.resText = this.resTexts[0];
    this.wbBar = undefined;   // (🌋 the scene object outlives a restart: the boss room's bar must not follow the hero out — it drew on destroyed texts every frame and froze the game: players 26 Nov)
    this.evChestInit();   // (🎁 the skin chest event's button)
    this.wbBtnInit();   // (🌋 the world boss event's button, beside it)
    this.promoBtnInit();   // (📣 the post event's glowing sign)
    this.fpkBtnInit();   // (🩸 Free PK, under it)
    this.eggBtnInit();   // (🥚 the egg event's sign, under them)
    this.inviteBtnInit();   // (🤝 the invite sign, under them all)
    this.weekEvBtnInit();   // (🎉 the weekend event, under the invite sign)

    // AUTO toggle (above the attack button)
    {
      const bs = uiOpt(S()).btn, R9 = this.VH / 9 * bs, ax = this.VW - R9 * 1.3, ay = this.VH - R9 * 1.3;
      const x = Math.min(this.VW - 30, ax + 22 * bs), y = ay - 122 * bs * this.VH / 400;
      this.autoBtn = this.add.container(x, y);
      this.autoBg = this.add.graphics(); this.autoTx = k.text(0, 0, 'AUTO', 9, '#ffffff').setOrigin(0.5);
      const z = this.add.zone(0, 0, 54, 26).setInteractive();
      z.on('pointerup', () => { sfx.click(); this.td.toggleAuto(); });
      this.autoBtn.add([this.autoBg, this.autoTx, z]); this.root.add(this.autoBtn);
      // 🩸 Free PK: AUTO hit players, beside the normal AUTO (above the offline button — the mount button keeps its place)
      if (fpkFlag.on) {
        const pb = this.add.container(x, y - 62), pg = this.add.graphics(), pt = k.text(0, 0, `🤖 ${tr('ออโต้ตีคน')}`, 8, '#ffffff').setOrigin(0.5);
        const pdraw = (on: boolean) => { if (!pg.active) return; pg.clear().fillStyle(on ? 0x9a1414 : 0x2a1414, 0.92).fillRoundedRect(-30, -13, 60, 26, 7).lineStyle(1.5, on ? 0xffd07a : 0xb05a4a, 1).strokeRoundedRect(-30, -13, 60, 26, 7); pt.setColor(on ? '#ffe07a' : '#ffd0c0'); };
        const pz = this.add.zone(0, 0, 60, 26).setInteractive();
        pz.on('pointerup', () => (this.td as unknown as { pkAutoToggle(): void }).pkAutoToggle());
        pb.add([pg, pt, pz]); this.root.add(pb); pdraw(false);
        const onPa = (on: boolean) => pdraw(on); bus.on('fpk:pkauto', onPa); this.events.once('shutdown', () => bus.off('fpk:pkauto', onPa));
      }

      // 🌙 offline farming on the game screen (director 22 Nov: "clear on the screen; VIP has an aura") — next to AUTO
      { const ob = this.add.container(x, y - 31), og = this.add.graphics(), vip = vipActive(S());   // (above AUTO: the mount button sits on its left)
        const glow = vip && this.textures.exists('fx_glow') ? this.add.image(0, 0, 'fx_glow').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6) : null;
        if (glow) { glow.setScale(90 / Math.max(1, glow.width), 46 / Math.max(1, glow.height)); this.tweens.add({ targets: glow, alpha: { from: 0.3, to: 0.8 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); }
        og.fillStyle(0x2a1d4a, 0.92).fillRoundedRect(-30, -13, 60, 26, 7).lineStyle(1.5, vip ? 0xffd84a : 0x9a8ad8, 1).strokeRoundedRect(-30, -13, 60, 26, 7);
        const on = !!(S() as { off?: unknown }).off, ot = k.text(0, 0, on ? '🌙 เปิดอยู่' : '🌙 ออฟไลน์', 8, vip ? '#ffe7a0' : '#e0d8ff').setOrigin(0.5);
        const oz = this.add.zone(0, 0, 60, 26).setInteractive();
        oz.on('pointerup', () => { sfx.click(); saveGame(S()); openOffFarm((this.td as unknown as { stageN?: number }).stageN ?? 0); });
        ob.add([...(glow ? [glow] : []), og, ot, oz]); this.root.add(ob);
        const offT = () => { const o = (S() as { off?: { end?: number } }).off; ot.setText(o?.end ? '🎁 รับรางวัล' : o ? '🌙 เปิดอยู่' : '🌙 ออฟไลน์'); };   // (24 Nov: was set once — stayed 'on' after claiming)
        offT(); bus.on(EV.STATE_CHANGED, offT); this.events.once('shutdown', () => bus.off(EV.STATE_CHANGED, offT)); }
      // 💤 power-save screen on the game screen (director 9 Dec: free and VIP alike) — left of the offline button
      { const sb = this.add.container(x - 66, y - 31), sg = this.add.graphics(), st2 = k.text(0, 0, '💤 พักจอ', 8, '#d8e0ff').setOrigin(0.5);
        sg.fillStyle(0x1a2040, 0.92).fillRoundedRect(-28, -13, 56, 26, 7).lineStyle(1.5, 0x7a8ad8, 1).strokeRoundedRect(-28, -13, 56, 26, 7);
        const sz = this.add.zone(0, 0, 56, 26).setInteractive();
        sz.on('pointerup', () => { sfx.click(); saveGame(S()); enterSaver(this.game); });
        sb.add([sg, st2, sz]); this.root.add(sb); }
      // guild war: switch between watching / fighting in our village and the enemy's (shown only while a war is on)
      this.warBtn = this.add.container(x - 28, y - 34); this.warBg = this.add.graphics(); this.warTx = k.text(0, 0, '', 8.5, '#ffffff').setOrigin(0.5);
      const wz = this.add.zone(0, 0, 110, 26).setInteractive(); wz.on('pointerup', () => { sfx.click(); bus.emit('td:warSwap'); });
      this.warBtn.add([this.warBg, this.warTx, wz]); this.root.add(this.warBtn); this.warBtn.setVisible(false);
      // ride / get off (or open the mounts window when you have none yet)
      this.rideBtn = this.add.container(x - 64, y); this.rideBg = this.add.graphics(); this.rideTx = k.text(0, 0, '🐎', 12, '#ffffff').setOrigin(0.5);
      const rz = this.add.zone(0, 0, 40, 26).setInteractive();
      rz.on('pointerup', () => { sfx.click(); const st = S(); if (!mountsOf(st).length) { this.panels.open('mounts'); return; } act('mountSelect', { id: nextRide(st) }); saveGame(st); });
      this.rideBtn.add([this.rideBg, this.rideTx, rz]); this.root.add(this.rideBtn);
    }

    // quest tracker under the status box: tap to claim when done
    this.questG = this.add.graphics();
    this.questText = k.text(14, 66, '', 7.5, '#f3e6c4', { wordWrap: { width: 186 }, lineSpacing: 1 });
    this.questZone = this.add.zone(8, 60, 200, 30).setOrigin(0).setInteractive();
    this.questZone.on('pointerup', () => {
      { const t0 = tdQuest(S()); if (t0 && !t0.done) { sfx.click(); bus.emit('td:questNav'); return; } }   // (not done yet: tap = go and do it — players)
      claimMainQuest(q => {
        const s = S();
        if (q && (q as { skillPt?: number }).skillPt) this.time.delayedCall(900, () => this.toast('✨ เควสต์สายหลักครบ 4 เควสต์ — ได้แต้มสกิล +1!', '#9fffb0'));
        if (q) { bus.emit('td:fx', 'fx_quest'); sfx.levelUp(); this.toast(`✔ ${q.title} — ได้รับ ${rewardText(q.reward, id => itemDef(id).name)}`, '#9fffb0'); saveGame(s); bus.emit(EV.STATE_CHANGED); this.td.levelUpFx(); }
      });
    });
    this.root.add([this.questG, this.questText, this.questZone]);
    // offline (signed up but not connected): what is won now is not kept — say so plainly
    this.offText = k.text(this.VW / 2, 34, '⚠ ออฟไลน์ — กำลังเชื่อมต่อเซิร์ฟ... ของที่ได้ตอนนี้จะไม่ถูกบันทึก', 8, '#ffd0c0', { backgroundColor: 'rgba(110,20,20,0.85)', padding: { x: 6, y: 3 } }).setOrigin(0.5, 0).setVisible(false);
    this.root.add(this.offText); this.offSince = 0;
    // chat with the players in this map (net/room.ts): 💬 opens the typing box, the last lines show under it
    this.chatLines = [];
    { const cb = this.hudIcon(k.button(8, 94, 34, 20, '💬', () => {
        // 📜 the chat window: live, scrolls back, channels this map / the whole world (Lv5+) / my guild (director)
        const link = () => (this.td as unknown as { link?: { chat(t: string): void; online: boolean; me: string } }).link, s = S() as { level: number; guildId?: string };
        openChat({ send: (t, ch) => { if (ch === 'map') link()?.chat(t); else if (ch === 'party') void partySay(t); else chatHub.send(ch, t); }, me: () => link()?.me ?? chatHub.world?.me ?? '',
          open: () => ({ map: !!link()?.online, world: chatHub.online('world'), guild: chatHub.online('guild'), party: !!party.p }),
          why: { map: 'ที่นี่ไม่มีแชตแมพ (ในอาคาร / ดันเจี้ยน)', world: s.level < WORLD_LV ? `แชตโลกเปิดที่เลเวล ${WORLD_LV}` : 'กำลังเชื่อมต่อแชตโลก...', guild: s.guildId ? 'กำลังเชื่อมต่อแชตกิลด์...' : 'ยังไม่มีกิลด์', party: 'ยังไม่มีปาร์ตี้ — กด 🤝 เพื่อชวนเพื่อน' } });
      }, { size: 10, color: 0x2a4a5a }), 'chat'); this.root.add(cb); }
    this.chatText = k.text(44, 96, '', 7, '#e8f4ff', { lineSpacing: 2, backgroundColor: 'rgba(0,0,0,0.35)', padding: { x: 3, y: 2 }, wordWrap: { width: 230 } }).setAlpha(0);
    this.root.add(this.chatText);
    const onChat = (e: { id: string; name: string; text: string; ch?: 'map' | 'world' | 'guild' | 'party'; old?: boolean }) => {
      const tag = e.ch === 'world' ? '[โลก] ' : e.ch === 'guild' ? '[กิลด์] ' : e.ch === 'party' ? '[ปาร์ตี้] ' : '';
      if (!e.old) { this.chatLines = [...this.chatLines, { line: `${tag}${e.name}: ${e.text}`, t: this.time.now }].slice(-4); this.drawChat(); }
      const link = (this.td as unknown as { link?: { me: string } }).link;
      if (e.id && e.id !== link?.me) this.chatLog = [...this.chatLog, { id: e.id, name: e.name, text: e.text }].slice(-10);   // (for 🚩 reports)
    };
    // 👥 my characters (switch / new / send items) — on the game screen, not hidden in a menu (director)
    // (☰ director 3 Dec: 👥 characters, 🗺 map, 🤝 party, 🎟 pass, 🏅 weekly moved — the map to the top row, the rest into the ☰ dropdown)
    // 🗺 choose a map from anywhere — no walking back to a gate or the village (player feedback 14 Nov)
    // 👹 where the roaming bosses are now (player 28 Nov) — a row opens the map window on that map (ui/bossListDom.ts)
    this.root.add(k.button(8, 140, 34, 20, '👹', () => {
      const td = this.td as unknown as { dungeon?: unknown; raid?: unknown; defense?: unknown; townRaid?: boolean; warSide?: unknown; dead?: boolean; stageSelect(n?: number): void };
      const busy = td.dungeon || td.raid || td.defense || td.townRaid || td.warSide || td.dead;
      openBossList(S(), busy ? undefined : n => td.stageSelect(n));
    }, { size: 10, color: 0x6a2414 }));
    { // (player 28 Nov: "hard to tell when a boss comes") a red count on 👹 that blinks while bosses are out; a line when one comes
      const dot = this.add.circle(40, 140, 6, 0xd03020).setStrokeStyle(1, 0xffffff), dn = k.text(40, 135, '', 7, '#ffffff').setOrigin(0.5, 0);
      const glow = this.add.rectangle(25, 150, 38, 24).setStrokeStyle(2, 0xff5a3a).setFillStyle(0xff3a1a, 0.18);
      this.root.add([glow, dot, dn]);
      this.tweens.add({ targets: glow, alpha: { from: 1, to: 0.15 }, duration: 520, yoyo: true, repeat: -1 });
      const show = () => { if (!dot.active) return; const n = bossesNow().length; dot.setVisible(n > 0); dn.setVisible(n > 0).setText(String(n)); glow.setVisible(n > 0); };
      const onRb = (m: { k: string; n: number; name: string }) => {
        show();
        if (m.k === 'spawn' && m.n >= 1 && m.n <= STAGES.length) { sfx.bossRoar(); bus.emit(EV.TOAST, `👹 บอสเร่ร่อน "${m.name}" โผล่ที่ ${mapName(m.n)}! — กด 👹 ทางซ้ายเพื่อดู`, '#ff9a6a'); }
      };
      bus.on('rb:note', onRb); bus.on('rb:list', show); this.events.once('shutdown', () => { bus.off('rb:note', onRb); bus.off('rb:list', show); });
      this.time.addEvent({ delay: 5000, loop: true, callback: show }); show(); }
    // 🤝 trading: not in a fight, PvP or a dungeon (ui/tradeDom.ts)
    setTradeGuard(() => { const td = this.td as unknown as { dungeon?: unknown; raid?: unknown; defense?: unknown; townRaid?: boolean; warSide?: unknown; dead?: boolean; stageN?: number }; return td.dungeon || td.raid || td.defense || td.townRaid || td.warSide || td.dead || isPvp(td.stageN ?? 0) || isFpk(td.stageN ?? 0) ? 'fight' : null; });
    // 🤝 the party (net/party.ts): the window, an invite card, and the members under the buttons (where each one is)
    { const link = () => (this.td as unknown as { link?: { online: boolean; me: string; others: Map<string, { name: string; lv: number }> } }).link, myId = () => accountId() || link()?.me || '';
      const open = () => openParty({ me: myId, online: () => !!link()?.online, nearby: () => [...(link()?.others ?? new Map()).entries()].map(([id, o]) => ({ id, name: o.name, lv: o.lv })) });
      this.partyOpen = open;   // (☰ 🤝 party / 🎟 pass / 🏅 weekly: in the dropdown)
      const pt = k.text(8, 166, '', 7, '#8fffa8', { lineSpacing: 2, backgroundColor: 'rgba(0,0,0,0.4)', padding: { x: 4, y: 3 } }).setInteractive({ useHandCursor: true }); this.root.add(pt);
      pt.on('pointerup', open);
      const draw = () => {
        const p = party.p, me = myId(); if (!p) { pt.setText('').setVisible(false); return; }
        const n = party.nearNow(), rows = p.members.filter(m => m.id !== me).map(m => `${m.id === p.leader ? '👑' : '•'} ${m.name} Lv${m.lv} · ${tr(roomLabel(m.room))}`);
        pt.setData('noTr', true).setText([...rows, n ? `✨ EXP +${partyExpBonus(n) + (party.hamNow() ? HAM_EXP : 0)}%` : '', n && party.hamNow() ? `🔨 ${tr('ออร่าค้อน')} DEF +${HAM_DEF}% ${tr('ตีบอส')} +${HAM_BOSS}%` : '', follow.id ? `👣 ${tr('กำลังเดินตาม')} ${follow.name} (${tr('ขยับเพื่อเลิก')})` : ''].filter(Boolean).join('\n') || tr('รอเพื่อนตอบรับ...')).setVisible(true);
      };
      lobbyEnv.me = myId; lobbyEnv.nearby = () => [...(link()?.others ?? new Map()).entries()].map(([id, o]) => ({ id, name: o.name, lv: o.lv }));   // (⚔ the team room)
      const onInv = () => { if (!lobbyInviteCard(S())) inviteCard(); };
      bus.on('party:changed', draw); bus.on('party:inv', onInv); this.events.once('shutdown', () => { bus.off('party:changed', draw); bus.off('party:inv', onInv); });
      this.time.addEvent({ delay: 5000, loop: true, callback: draw }); draw(); }
    // 🚩 report a chat line (net/report.ts)
    { const rb = this.hudIcon(k.button(8, 118, 34, 18, '🚩', () => { const link = (this.td as unknown as { link?: { room: string } }).link; openReport([...this.chatLog].reverse(), link?.room ?? '', (t, c) => this.toast(t, c)); }, { size: 9, color: 0x4a2a2a }), 'report'); this.root.add(rb); }
    bus.on('td:chat', onChat); bus.on('chat:line', onChat); this.events.once('shutdown', () => { bus.off('td:chat', onChat); bus.off('chat:line', onChat); });

    // top-right menu: icon buttons
    if (!this.textures.exists('ui_shop')) {   // 🏪 the shop button: a little market stall with a striped awning (drawn here)
      const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const q = cv.getContext('2d')!;
      q.fillStyle = '#7a4a22'; q.fillRect(7, 18, 26, 18); q.fillStyle = '#4a2a10'; q.fillRect(7, 34, 26, 3);
      q.fillStyle = '#f3e6c4'; q.fillRect(11, 22, 18, 9); q.fillStyle = '#d8a030'; q.fillRect(13, 26, 4, 4); q.fillStyle = '#c0392b'; q.fillRect(19, 25, 4, 5); q.fillStyle = '#5ab04a'; q.fillRect(24, 26, 3, 4);
      for (let i = 0; i < 5; i++) { q.fillStyle = i % 2 ? '#f3e6c4' : '#c0392b'; q.beginPath(); q.moveTo(4 + i * 6.4, 8); q.lineTo(10.4 + i * 6.4, 8); q.lineTo(10.4 + i * 6.4, 16); q.arc(7.2 + i * 6.4, 16, 3.2, 0, Math.PI); q.closePath(); q.fill(); }
      q.strokeStyle = '#3a1a08'; q.lineWidth = 1.5; q.strokeRect(4, 8, 32, 8); q.strokeRect(7, 18, 26, 19);
      this.textures.addCanvas('ui_shop', cv);
    }
    if (!this.textures.exists('ui_wheel')) {   // 🎡 the lucky wheel button: a coloured wheel with a pointer (drawn here)
      const cv = document.createElement('canvas'); cv.width = 40; cv.height = 40; const q = cv.getContext('2d')!, cols = ['#e04a3a', '#f0c040', '#4aa0e0', '#9a5ad8', '#5ab04a', '#f08a30'];
      for (let i = 0; i < 6; i++) { q.fillStyle = cols[i]; q.beginPath(); q.moveTo(20, 22); q.arc(20, 22, 15, i * Math.PI / 3, (i + 1) * Math.PI / 3); q.closePath(); q.fill(); }
      q.strokeStyle = '#ffe7a0'; q.lineWidth = 2.5; q.beginPath(); q.arc(20, 22, 15, 0, Math.PI * 2); q.stroke();
      q.fillStyle = '#ffe7a0'; q.beginPath(); q.arc(20, 22, 3.5, 0, Math.PI * 2); q.fill();
      q.fillStyle = '#ffffff'; q.strokeStyle = '#3a1a08'; q.lineWidth = 1.5; q.beginPath(); q.moveTo(15, 2); q.lineTo(25, 2); q.lineTo(20, 10); q.closePath(); q.fill(); q.stroke();
      this.textures.addCanvas('ui_wheel', cv);
    }
    if (!this.textures.exists('ui_mail')) {   // the mailbox button's envelope (drawn here: no picture file needed)
      const g = this.add.graphics();
      g.fillStyle(0xf3e6c4, 1).fillRect(1, 2, 22, 15).lineStyle(1.5, 0x5a3a1a, 1).strokeRect(1, 2, 22, 15);
      g.lineBetween(1, 2, 12, 11).lineBetween(23, 2, 12, 11).lineBetween(1, 17, 9, 9).lineBetween(23, 17, 15, 9);
      g.fillStyle(0xc0392b, 1).fillCircle(12, 11, 3);
      g.generateTexture('ui_mail', 24, 19); g.destroy();
    }
    if (!this.textures.exists('ui_fs')) {   // the full-screen button: four corners (drawn here)
      const g = this.add.graphics(); g.lineStyle(3, 0xf3e6c4, 1);
      for (const [x, y, dx, dy] of [[2, 2, 1, 1], [20, 2, -1, 1], [2, 20, 1, -1], [20, 20, -1, -1]]) g.lineBetween(x, y, x + 7 * dx, y).lineBetween(x, y, x, y + 7 * dy);
      g.generateTexture('ui_fs', 22, 22); g.destroy();
    }
    if (!this.textures.exists('ui_wiki')) {   // 📖 a little open book for the Wiki button
      const g = this.add.graphics(); g.fillStyle(0x6a3a1a).fillRoundedRect(1, 4, 20, 15, 2); g.fillStyle(0xf4e6c0).fillRect(3, 5, 7.5, 12).fillRect(11.5, 5, 7.5, 12);
      g.lineStyle(1, 0x8a6a40).lineBetween(4.5, 8, 9, 8).lineBetween(4.5, 11, 9, 11).lineBetween(4.5, 14, 9, 14).lineBetween(13, 8, 17.5, 8).lineBetween(13, 11, 17.5, 11).lineBetween(13, 14, 17.5, 14);
      g.lineStyle(1.5, 0x3a1a08).lineBetween(11, 4.5, 11, 18.5); g.generateTexture('ui_wiki', 22, 22); g.destroy();
    }
    // ☰ (director 3 Dec: "the screen is a mess — the most used buttons outside, the rest in one dropdown menu") the top row
    const mi = (key: string, fb: string) => this.textures.exists('ui_mi_' + key) ? 'ui_mi_' + key : fb;
    const pvpItem: [string, string, () => void] = PVP_GATE.closed ? [mi('pvp', this.textures.exists('icon_sword3') ? 'icon_sword3' : 'ui_fs'), 'Event PvP', () => this.arenaTap()] : [mi('pvp', this.textures.exists('icon_sword3') ? 'icon_sword3' : 'ui_fs'), 'PvP', () => this.pvpTap()];
    this.drop = new MenuDrop(this, () => this.dropRows(), () => ({ x: this.VW - 4, y: 44 }), k);
    this.events.once('shutdown', () => this.drop?.close());
    this.time.addEvent({ delay: 4000, loop: true, callback: () => { if (!this.panels.isOpen) godIntroCheck(S().name ?? ''); } });   // (📜 once per hero at Lv100: the god path in 3 pages)
    const menu: [string, string, () => void][] = [[mi('full', 'ui_fs'), 'เต็มจอ', () => this.toggleFullscreen()], [mi('map', 'ui_hud5'), 'แผนที่', () => this.mapTap()], pvpItem, ['ui_mail', 'จดหมาย', () => this.panels.open('mail')], [mi('bag', 'ui_hud0'), 'กระเป๋า', () => this.panels.open('bag')], [mi('char', 'ui_hud1'), 'ตัวละคร', () => this.panels.open('stats')], [mi('shop', 'ui_shop'), 'ร้านค้า', () => this.panels.open('premium')], ...(S().level >= 100 ? [[mi('tree', 'ui_hud3'), 'ต้นไม้ดาว', () => { this.drop?.close(); openPara(); }] as [string, string, () => void]] : []), [mi('menu', 'ui_hud3'), 'เมนู', () => { if (!this.drop?.open) this.panels.close(); this.drop?.toggle(); }]];
    menu.forEach(([ic, label, cb], i) => {
      const x = this.VW - 22 - (menu.length - 1 - i) * 36, y = 20;
      const sl = this.add.image(x, y, 'ui_slot0'); sl.setScale(30 / sl.width);
      const im = this.add.image(x, y - 1, ic); im.setScale(20 / Math.max(im.width, im.height));
      const t = k.text(x, y + 17, label, 6.5, '#ffe7a0').setOrigin(0.5, 0);
      const z = this.add.zone(x, y + 4, 34, 40).setInteractive();
      z.on('pointerdown', () => im.setScale(18 / Math.max(im.width, im.height)));
      z.on('pointerout', () => im.setScale(20 / Math.max(im.width, im.height)));
      z.on('pointerup', () => { im.setScale(20 / Math.max(im.width, im.height)); cb(); });
      this.root.add([sl, im, t, z]);
      if (label === 'Event PvP') this.arenaBtn(im, t);   // (⚔ the Golden Temple event: a golden aura, brighter while it is open)
      if (label === 'PvP') { this.pvpTx = t; this.pvpIm = im; this.pvpCount(); this.time.addEvent({ delay: 1000, loop: true, callback: () => this.pvpCount() }); }
      if (ic === 'ui_mail') {   // letters waiting: a red count on the envelope
        this.mailDot = this.add.circle(x + 11, y - 10, 6, 0xd03020).setStrokeStyle(1, 0xffffff); this.mailTxt = k.text(x + 11, y - 15, '', 7, '#ffffff').setOrigin(0.5, 0);
        this.root.add([this.mailDot, this.mailTxt]);
      }
    });
    // class change ready
    this.loot = new LootPopup(this as never); this.news = new NewsTicker(this as never);
    const onLoot = (p: { id: string; rar: number; set?: string }) => this.loot?.push(p);
    bus.on('loot:popup', onLoot); this.events.once('shutdown', () => bus.off('loot:popup', onLoot));
    this.minimap = new Minimap(this as never, () => (this.td as unknown as { mapInfo(): MapInfo | null }).mapInfo(), (x, y) => (this.td as unknown as { walkTo(x: number, y: number): void }).walkTo(x, y));
    this.formBtn = k.button(this.bandX - 97, 58, 194, 22, '✨ เปลี่ยนร่างได้! (แตะ)', () => this.panels.open('job'), { size: 9, color: 0x6a3a8a });
    this.formBtn.setVisible(false);
    this.root.add(this.formBtn);
    this.tweens.add({ targets: this.formBtn, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });

    bus.on(EV.TOAST, this.toast, this);
    bus.on(EV.STATE_CHANGED, this.refresh, this);
    this.events.once('shutdown', () => { bus.off(EV.TOAST, this.toast, this); bus.off(EV.STATE_CHANGED, this.refresh, this); });
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));
    this.refresh();
    if (wbFlag.on) this.wbHud();   // (🌋 the clean screen of the world boss's room — before the skills / potions are made)
    this.buildSkills(); this.buildAttack(); this.buildPkBtn();
    this.time.delayedCall(60, hideWait);
    this.time.delayedCall(6000, () => {   // 🤝 came through a friend's link: the server takes the code once (it checks the rules)
      let code = ''; try { code = localStorage.getItem(REF_KEY) ?? ''; if (!REF_ON && code) { localStorage.removeItem(REF_KEY); code = ''; } } catch { /* storage blocked */ }
      if (!code || !isOnline()) return;
      void callServer('refUse', { code }).then(r => {
        const why = refused(r) ? (r as { refused: string }).refused : '';
        if (why === 'nostate') return;   // (no hero yet: try next time)
        try { localStorage.removeItem(REF_KEY); } catch { /* ignore */ }
        if (!why) bus.emit(EV.TOAST, `🤝 เข้าเกมด้วยลิงก์ของ ${(r as { name?: string }).name || 'เพื่อน'}! ถึง Lv15 รับปีก Limited ฟรี`, '#9fffb0');
      });
    });   // the game is on screen: drop the 'please wait' overlay
    if (this.reopen) { const r = this.reopen; this.reopen = null; this.panels.open(r as 'uiopt'); }

    const st = S();
    // daily login calendar pops up in the village once a day (after the tutorial)
    if (st.introSeen && !tutActive(st)) this.time.delayedCall(1500, () => showNews(S().playTime ?? 0));   // 📢 what's new since this device last looked (core/changelog.ts)
    // 📅 the daily login calendar pops up once a day (any map but a dungeon / war, also when the day turns while playing);
    // asked at most once per day on this device (a wrong phone clock or a refused claim never makes it pop up again and again)
    { const ask = () => { const s1 = S(), day = dayKey(), td = this.td as unknown as { dungeon?: unknown; raid?: unknown; defense?: unknown }; let asked = ''; try { asked = localStorage.getItem('mcLoginAsk') ?? ''; } catch { /* storage blocked */ }
        if (asked === day || !s1.introSeen || tutActive(s1) || !loginInfo(s1).ready || td.dungeon || td.raid || td.defense || WC.side || this.panels.isOpen) return;
        try { localStorage.setItem('mcLoginAsk', day); } catch { /* storage blocked */ } this.panels.open('login'); };
      this.time.delayedCall(1500, ask); this.time.addEvent({ delay: 60000, loop: true, callback: ask }); }
    if (!st.introSeen) {
      st.introSeen = true;
      this.time.delayedCall(800, () => this.panels.openDialog('elder', 'คำสาปดำกำลังกลืนแผ่นดินเอลเดอร์โกรฟ... เจ้าเป็นแค่ชาวบ้านถือดาบไม้ ออกไปทางประตูแผนที่ทางเหนือ ล่ามอนสเตอร์ เก็บเหรียญและไอเทม ส่วนไม้ หิน แร่ อาหาร ไปหาที่ป่าดงดิบทางประตูซ้าย ยิ่งเลเวลสูงยิ่งไปแผนที่ที่ไกลขึ้นได้ ถึงเลเวล 10 แล้วมาหาข้า จะได้เลือกเส้นทางนักรบของเจ้า!'));
    }
  }

  onResize() { this.scene.restart(); }
  /** settings changed in the 'ปรับ UI' panel */
  reopen: string | null = null;
  applyUiOpt() { this.reopen = 'uiopt'; this.time.delayedCall(10, () => this.scene.restart()); }

  /** TopDownScene tells us what the action button does (talk / build / collect), or null to hide it. */
  setAction(label: string | null, cb?: () => void) {
    if ((label ?? '') === this.actLabel) { this.actCb = cb ?? null; return; }
    this.actLabel = label ?? ''; this.actCb = cb ?? null;
    this.actBtn?.destroy();
    if (!label) return;
    const w = Math.max(90, label.length * 7 + 20);
    this.actBtn = this.kit.button(this.VW - w - 96, this.VH - 140, w, 30, label, () => this.actCb?.(), { size: 11, color: 0x2a4a2a });
    this.root.add(this.actBtn);
  }

  /** true when a tap at this pointer belongs to the UI (open panel or a button) */
  blocks(p: Phaser.Input.Pointer) {
    return this.panels.isOpen || this.input.hitTestPointer(p).length > 0;
  }

  bandX = 0; bandW = 300;
  tutG!: Phaser.GameObjects.Graphics; tutTx!: Phaser.GameObjects.Text; tutSkip!: Phaser.GameObjects.Container;
  /** letters waiting last time (a new one: a note) */
  buffTx: Phaser.GameObjects.Text[] = []; buffT = 0;
  /** the buff chips: time left, blinking in the last minute (twice a second) */
  drawBuffs(time: number) {
    if (time - this.buffT < 500) return; this.buffT = time;
    const list = activeBuffs(S());
    this.buffTx.forEach((t, i) => {
      const b = list[i]; if (!t.active) return; if (!b) { t.setVisible(false); return; }
      t.setVisible(true).setText(b.left < 0 ? tr(b.text) : `${tr(b.text)}  ${clock(b.left)}`).setColor(b.key === 'hungry' ? '#ff9a8a' : '#fff4c8')
        .setAlpha(b.left >= 0 && b.left < 60000 && Math.floor(time / 500) % 2 ? 0.35 : 1);
    });
  }
  mailN = -1; mailDot?: Phaser.GameObjects.Arc; mailTxt?: Phaser.GameObjects.Text;
  refresh() {
    { const n = mailWaiting(S()); if (this.mailN >= 0 && n > this.mailN) this.toast(`📬 มีจดหมายใหม่ ${n - this.mailN} ฉบับ — กดซองจดหมายด้านบน`, '#ffd84a'); this.mailN = n; this.mailDot?.setVisible(n > 0); this.mailTxt?.setText(n > 9 ? '9+' : n ? String(n) : '').setVisible(n > 0); }
    if (!this.hud) return;
    const s = S(), d = derive(s), k = this.kit, g = this.hud;
    { const t = (this.td as unknown as { tutText(): string }).tutText?.() ?? ''; this.tutTx.setText(t); this.tutG.clear(); this.tutSkip.setVisible(!!t);
      if (t) { const w = Math.min(this.bandW, this.tutTx.width + 24), h = this.tutTx.height + 8, bx = this.bandX; this.tutG.fillStyle(0x1a1208, 0.85).fillRoundedRect(bx - w / 2, 57, w, h, 5).lineStyle(1, 0xffd84a, 0.9).strokeRoundedRect(bx - w / 2, 57, w, h, 5); this.tutSkip.setPosition(bx + w / 2 + 4, 57); }
      this.formBtn?.setPosition(this.bandX - 97, t ? 62 + this.tutTx.height + 10 : 58); }
    g.clear();
    g.fillStyle(0x140d08, 1).fillCircle(28, 30, 17);
    const need = expToNext(s.level);
    const bar = (x: number, y: number, w: number, h: number, f: number, col: number, hi: number) => {
      g.fillStyle(0x0b0806, 1).fillRect(x - 1, y - 1, w + 2, h + 2).fillStyle(0x2a1d14, 1).fillRect(x, y, w, h);
      const fw = Math.round(w * Phaser.Math.Clamp(f, 0, 1));
      g.fillStyle(col, 1).fillRect(x, y, fw, h).fillStyle(hi, 1).fillRect(x, y, fw, Math.max(1, Math.floor(h / 3)));
      g.lineStyle(1, 0x5a4a3a, 1).strokeRect(x - 1.5, y - 1.5, w + 3, h + 3);
    };
    bar(52, 10, 152, 9, s.hp / d.maxHp, 0xb8332c, 0xe0645a);
    bar(52, 21, 152, 6, (s.mp ?? 0) / d.maxMp, 0x2a6ac8, 0x6aa8f0);
    const pv = s.level >= MAX_LEVEL ? paraView(s) : null, pn = paraExp();   // (⭐ Lv100: the bar fills glory stars)
    // (director 4 Dec: "the dark star bar is confusing — the EXP bar should be the measure: full = 1 star") the same EXP bar as
    // below Lv100, with the numbers; full → the next ⭐ (a line in the corner when it comes)
    bar(52, 30, 152, 5, pv ? (pv.lv >= PARA_MAX ? 1 : pv.exp / pn) : need > 0 ? s.exp / need : 1, 0x6a4ab8, 0x9a7ae0);
    if (pv) { if (starSeen >= 0 && pv.lv > starSeen) bus.emit(EV.TOAST, `⭐ ${tr('ได้ดาวเทพใหม่!')} (${pv.lv}) — ${tr('ใส่ดาวที่ 🌳 ต้นไม้ดาว')}`, '#ffd84a'); starSeen = pv.lv; }
    this.hpText.setText(`HP ${gN(s.hp).toLocaleString('en-US')}/${gN(d.maxHp).toLocaleString('en-US')}`);   // (✦ god form ×10)
    this.expText.setText(pv ? (pv.lv >= PARA_MAX ? `⭐ ${pv.lv} MAX` : `EXP ${Math.floor(pv.exp).toLocaleString('en-US')}/${pn.toLocaleString('en-US')} → ⭐${pv.lv + 1}`) : `EXP ${Math.floor(s.exp)}/${need}`);
    this.mpText.setText(`MP ${Math.round(s.mp ?? 0)}/${d.maxMp}`);
    this.lvText.setText(`Lv${s.level}${pv?.lv ? ` ⭐${pv.lv}` : ''}${vipActive(s) ? ' 👑' : ''}`).setColor(vipActive(s) ? '#ffd84a' : '#ffe7a0');
    [s.gold, s.res.wood, s.res.stone, s.res.food, diamonds(s)].forEach((v, i) => this.resTexts[i]?.setText(v >= 10000 ? Math.floor(v / 1000) + 'k' : String(v)));
    { const cap = resCap(s); [1, 2].forEach(i => this.resTexts[i]?.setColor([0, s.res.wood, s.res.stone][i] >= cap ? '#ff6a5a' : '#ffe7a0'));   // warehouse full = red
      this.resTexts[3]?.setColor((s as unknown as { hungry?: boolean }).hungry || s.res.food >= cap ? '#ff6a5a' : '#ffe7a0'); }
    const key = this.td.heroKey();
    if (key !== this.lastKey && this.textures.exists(`c_${key}_idle`)) {
      this.lastKey = key;
      this.portrait.setTexture(`c_${key}_idle`, 0);
      const f = this.portrait.frame, ch = Math.round(f.height * 0.55);
      this.portrait.setCrop(0, Math.round(f.height * 0.12), f.width, ch).setScale(32 / ch).setOrigin(0.5, 0.36);
    }
    { const el = activeElixir(s); this.stageText.setText(`${this.td.stageTitle()} • ร่าง ${formName(s.cls, activeTier(s))}` + (el ? `  ✨${el.name} ${Math.ceil((el.until - Date.now()) / 60000)} นาที` : '')); }
    this.formBtn.setVisible(nextForm(s) !== null && !this.panels.isOpen);
    if (this.rideBtn && this.rideBg) {
      const on = !!mountOn(s);
      this.rideBtn.setVisible(s.level >= 10 && !this.panels.isOpen);
      if (on !== this.rideOn) { this.rideOn = on; this.rideBg.clear().fillStyle(on ? 0x6a4a10 : 0x1a140e, 0.92).fillRoundedRect(-20, -11, 40, 22, 6).lineStyle(1.5, on ? 0xffd84a : 0x8a6a40, 1).strokeRoundedRect(-20, -11, 40, 22, 6); }
    }
    if (this.warBtn && this.warBg && this.warTx) {
      const on = !!WC.war && !WC.war.over && !this.panels.isOpen;
      this.warBtn.setVisible(on);
      if (on) { const lb = WC.side === 'enemy' ? '🏠 กลับป้องกันบ้าน' : WC.side === 'home' ? '⚔ ไปบุกศัตรู' : '⚔ ดูสงคราม'; if (this.warTx.text !== lb) { this.warTx.setText(lb); this.warBg.clear().fillStyle(0x7a1a10, 0.95).fillRoundedRect(-55, -12, 110, 24, 6).lineStyle(1.5, 0xffb080, 1).strokeRoundedRect(-55, -12, 110, 24, 6); } }
    }
    if (this.autoBg) {
      const on = !!s.auto, w = 54, h2 = 22;
      this.autoBg.clear().fillStyle(on ? 0x1f6a2a : 0x1a140e, 0.92).fillRoundedRect(-w / 2, -h2 / 2, w, h2, 6).lineStyle(1.5, on ? 0x9fffb0 : 0x8a6a40, 1).strokeRoundedRect(-w / 2, -h2 / 2, w, h2, 6);
      this.autoTx.setText(on ? '⚔ AUTO' : 'AUTO').setColor(on ? '#ffffff' : '#c8b898');
    }
    const t = tdQuest(s), qg = this.questG; qg.clear();
    if (t) {
      this.questText.setText(t.done ? `✔ ${t.q.title}\nแตะเพื่อรับรางวัล!` : `📜 ${t.q.title}  ${t.cur}/${t.q.need}\n🧭 แตะเพื่อไปทำ`).setColor(t.done ? '#9fffb0' : '#f3e6c4');
      const h = this.questText.height + 8;
      qg.fillStyle(t.done ? 0x1f4a2a : 0x0b0806, t.done ? 0.85 : 0.6).fillRoundedRect(8, 62, 200, h, 4).lineStyle(1, t.done ? 0x9fffb0 : 0x6a5a40, 0.9).strokeRoundedRect(8, 62, 200, h, 4);
      this.questZone.setSize(200, h);
    } else this.questText.setText('');
  }

  village(names: boolean) { for (const n of (this.td as unknown as { village?: { npcs: { tag: Phaser.GameObjects.Text; hidden: boolean }[] } }).village?.npcs ?? []) n.tag.setVisible(names); }

  toast(text: string, color = '#ffe7a0') {
    // (above every window — director 23 Nov: inside a window, e.g. the diamond shop, a buy looked like it did nothing: the message was drawn under it)
    const t = this.kit.text(this.VW / 2, 92, text, 10, color, { stroke: '#120a04', strokeThickness: 3, backgroundColor: 'rgba(14,8,4,0.82)', padding: { x: 8, y: 3 } }).setOrigin(0.5).setAlpha(0).setDepth(10500);
    this.toasts.push(t);
    this.toasts.forEach((o, i) => { if (o !== t) this.tweens.add({ targets: o, y: 92 - (this.toasts.length - 1 - i) * 13, duration: 150 }); });
    this.tweens.add({ targets: t, alpha: 1, duration: 150 });
    this.tweens.add({ targets: t, alpha: 0, delay: 2000, duration: 400, onComplete: () => { t.destroy(); this.toasts = this.toasts.filter(x => x !== t); } });
    if (this.toasts.length > 4) this.toasts.shift()?.destroy();
  }

  minimap?: Minimap; loot?: LootPopup; news?: NewsTicker; newsT = 0;
  /** 🔗 a guest's hero lives only on this device (a player changed phones and "lost" theirs): a red pill under the quest
   *  bar while not linked to Google — tap to link; from level 10 also a box once a day. Gone once linked. */
  guestWarn() {
    if (!accountToken() || googleLinked()) return;
    const k = this.kit, s = S(); if ((s.level ?? 1) < 3) return;
    const b = k.button(8, 164, 200, 18, tr('⚠ ยังไม่ผูก Google — เปลี่ยนเครื่องตัวละครจะหาย • แตะ'), () => link(), { size: 7.5, color: 0x7a1a1a });
    this.root.add(b);
    const link = (force = false) => openLinkGoogle(r => { if (r === 'switched') { location.reload(); return; } b.destroy(); this.toast('✔ ผูก Google แล้ว — เข้าเครื่องไหนก็เล่นตัวละครนี้ต่อได้', '#9fffb0'); if (!accountName()) askName(n => this.toast(`✔ ยินดีต้อนรับ ${n}!`, '#ffd84a')); }, force);
    // (director 29 Nov: "a guest must sign in") every time the game opens, a guest is asked to link Google before playing on
    if (!guestAsked) { guestAsked = true; this.time.delayedCall(2500, () => { if (!googleLinked()) link(true); }); }
  }
  /** ⚔ the village raid's bar under the title: 5 minutes before (countdown + join), during it (join), and while a central
   *  building is broken (tap: the 🏘 window to help repair) — hidden on the raid map itself and when nothing is going on */
  raidBar() {
    const k = this.kit, x = this.VW / 2, y = 84, w = Math.min(this.VW * 0.6, 440), h = 20;
    const bg = this.add.graphics().setDepth(9095), t = k.text(x, y + 3, '', 8.5, '#fff3d0', { stroke: '#1a0806', strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(9096);
    const z = this.add.zone(x - w / 2, y, w, h).setOrigin(0).setInteractive().setDepth(9097);
    let mode: '' | 'join' | 'town' = '';
    const td = this.td as unknown as { townRaid: boolean; dungeon: boolean; enterStage(n: number): void };
    const join = () => { if (td.townRaid) return;
      { let f = ''; try { f = localStorage.getItem(RAID_FALLEN_KEY) ?? ''; } catch { /* storage blocked */ } if (Date.now() < Number(f || 0)) { sfx.error(); bus.emit(EV.TOAST, '💀 คุณตายแล้ว — กลับเข้าไปช่วยรอบนี้ไม่ได้', '#ffb08a'); return; } } if (td.dungeon && !confirm(tr('ออกจากดันเจี้ยนไปป้องกันหมู่บ้าน? (รอบดันนี้จะหายไป)'))) return; td.enterStage(RAID); };
    z.on('pointerup', () => { sfx.click(); if (mode === 'join') join(); else if (mode === 'town') openTown(join); });
    const tick = () => {
      if (!t.active) return;
      const now = Date.now(), at = raidAtLocal(), broken = townBroken.size;
      let text = '', col = 0xffd84a; mode = '';
      if (at && now >= at - RAID_WARN_MS && now < at + RAID_SECS * 1000 && !td.townRaid) {
        const sec = Math.max(0, Math.ceil(((now < at ? at : at + RAID_SECS * 1000) - now) / 1000)), mm = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        text = now < at ? `⚔ ${tr('มอนจะบุกหมู่บ้านกลางในอีก')} ${mm} — ${tr('แตะเพื่อไปป้องกัน')}` : `⚔ ${tr('มอนกำลังบุกหมู่บ้านกลาง! เหลือ')} ${mm} — ${tr('แตะเพื่อไปช่วย')}`;
        col = 0xff6a4a; mode = 'join';
      } else if (broken && !td.townRaid) { text = `🏘 ${tr('อาคารกลางพัง')} ${broken} ${tr('หลัง — แตะเพื่อช่วยซ่อม')}`; mode = 'town'; }
      t.setText(text); const on = !!text; bg.clear(); z.input!.enabled = on;
      if (on) { const ww = Math.max(w, t.width + 20); bg.fillStyle(0x1a0806, 0.85).fillRoundedRect(x - ww / 2, y, ww, h, 6).lineStyle(1.5, col, 0.95).strokeRoundedRect(x - ww / 2, y, ww, h, 6); }
    };
    this.time.addEvent({ delay: 500, loop: true, callback: tick }); tick();
    // director: the bar covered other windows' tabs — hidden while any window is open (checked every frame)
    this.raidBarHide = () => { if (!t.active) return; const open = this.covered(); bg.setVisible(!open); t.setVisible(!open); if (open && z.input) z.input.enabled = false; else if (z.input && t.text) z.input.enabled = true; };
  }
  raidBarHide?: () => void;
  /** a window is open (a game window or a page-style one): the bars / clocks / boxes on the map step aside */
  covered() { return this.panels.isOpen || ['mc-town', 'mc-char', 'mc-qty', 'mc-report', 'mc-name', 'mc-news', 'mc-update', 'mc-link'].some(id => document.getElementById(id)); }
  energyHide?: (open: boolean) => void;
  // ⚔ the team battlefield on the top bar (director 15 Nov): a clear countdown, tap to go in while a lobby is open
  pvpTx?: Phaser.GameObjects.Text; pvpIm?: Phaser.GameObjects.Image;
  pvpCount() {
    const t = this.pvpTx; if (!t?.active) return;
    const now = Date.now(), r = brRound(now), mm = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600); return h ? `${h}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    if (r?.phase === 'lobby') { t.setText(`${tr('🟢 เข้าได้')} ${mm(r.fightAt - now)}`).setColor(Math.floor(now / 500) % 2 ? '#ff6a5a' : '#ffe07a'); this.pvpIm?.setTint(Math.floor(now / 500) % 2 ? 0xffffff : 0xffb0a0); return; }
    this.pvpIm?.clearTint();
    if (r) { t.setText(`${tr('⚔ สู้อยู่')} ${mm(r.end - now)}`).setColor('#ffb08a'); return; }
    t.setText(`PvP ${mm(brNext(now))}`).setColor('#ffe7a0');
  }
  /** ⚔ the Golden Temple event button: a soft golden aura always (an event lives here), pulsing hard + "OPEN" while it is open */
  arenaBtn(im: Phaser.GameObjects.Image, t: Phaser.GameObjects.Text) {
    const g = this.add.image(im.x, im.y, 'td_glow').setTint(0xffd84a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9).setAlpha(0.5);
    im.parentContainer?.addAt(g, Math.max(0, im.parentContainer.getIndex(im))); if (!im.parentContainer) g.setDepth(im.depth - 1).setScrollFactor(0);
    const tw = this.tweens.add({ targets: g, alpha: { from: 0.35, to: 0.75 }, scale: { from: 0.8, to: 1.05 }, duration: 900, yoyo: true, repeat: -1 });
    let open = false;
    // (29 Nov: the HUD is rebuilt on a resize / map change — the old button's poll must stop, or it writes to a destroyed text)
    const gone = () => !t.scene || !t.active || !im.scene;
    const poll = async () => { if (gone()) { ev.remove(); tw.remove(); g.destroy(); return; } const st = await arenaStatus(); if (gone()) return; const was = open; open = !!st && st.phase !== 'closed'; this.arenaOpen = open; if (open && !was && !isArena((this.td as unknown as { stageN: number }).stageN)) this.arenaPopup(st?.pot ?? 0); t.setText(open ? (st!.phase === 'prep' ? tr('🟢 เข้าได้') : tr('⚔ สู้อยู่')) : tr('🕊 PvP รีแลกซ์')).setColor(open ? '#7aff8a' : '#bfe8ff'); tw.timeScale = open ? 2.2 : 1; g.setTint(open ? 0xffe07a : 0xffc84a); };
    const ev = this.time.addEvent({ delay: 20000, loop: true, callback: () => void poll() }); void poll();
    t.once('destroy', () => { ev.remove(); tw.remove(); g.destroy(); });
  }
  /** 👑 the event just opened: a big notice in the middle of the screen with a join button (director 29 Nov) */
  arenaPopup(pot = 0) {
    if (document.getElementById('mc-arena-pop')) return;
    const p = document.createElement('div'); p.id = 'mc-arena-pop';
    p.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:40;background:linear-gradient(180deg,#5a3a08,#2a1a04);border:2px solid #ffd84a;border-radius:16px;padding:14px 22px;color:#fff3d0;font:700 15px system-ui;text-align:center;box-shadow:0 0 30px rgba(255,200,60,.6);max-width:92vw';
    p.innerHTML = `<div style="font-size:20px;color:#ffd84a">👑 ${tr('อีเวนต์ PvP วิหารทองคำมาแล้ว!')}</div><div style="margin:6px 0 10px;font-weight:500;font-size:13px">${tr('เตรียมตัว 5 นาที สู้ 5 นาที • มาช้าก็ยังเข้าได้')} • ${pot ? `${tr('รางวัลตามอันดับ รวม')} ${pot.toLocaleString()} ${tr('ทอง')}` : tr('รอบทดสอบ — ไม่มีรางวัล')}</div>
      <button id="mc-arena-go" style="background:#ffd84a;color:#2a1a04;border:0;border-radius:10px;padding:8px 18px;font:800 15px system-ui;margin-right:8px">⚔ ${tr('เข้าร่วมเลย')}</button><button id="mc-arena-x" style="background:transparent;color:#ffe7a0;border:1px solid #ffd84a;border-radius:10px;padding:8px 14px;font:600 13px system-ui">${tr('ไว้ก่อน')}</button>`;
    document.body.appendChild(p); sfx.levelUp?.();
    const close = () => p.remove();
    (document.getElementById('mc-arena-go') as HTMLButtonElement).onclick = () => { close(); this.arenaTap(); };
    (document.getElementById('mc-arena-x') as HTMLButtonElement).onclick = close;
    setTimeout(close, 25000);
  }
  drop?: MenuDrop; partyOpen?: () => void;
  /** 🗺 the map window — not while a dungeon / raid / war / death is going on */
  mapTap() {
    const td = this.td as unknown as { dungeon?: unknown; raid?: unknown; defense?: unknown; townRaid?: boolean; warSide?: unknown; dead?: boolean; stageSelect(): void };
    if (td.dungeon || td.raid || td.defense || td.townRaid || td.warSide || td.dead) { sfx.error(); bus.emit(EV.TOAST, 'ตอนนี้เลือกแผนที่ไม่ได้ — จบกิจกรรมที่ทำอยู่ก่อน', '#ffb08a'); return; }
    td.stageSelect();
  }
  /** ☰ the dropdown's rows (ui/menuDrop.ts) — what is not on the top row */
  dropRows(): DropRow[] {
    const s = S(), god = s.level >= 100, P = this.panels;
    return [
      { title: '⚔ ต่อสู้', items: [{ key: 'tower', label: 'หอคอย', go: () => P.open('tower') }, { key: 'dungeon', label: 'ดันเจี้ยน', go: () => P.open('dungeon') }, { key: 'quest', label: 'ค่าหัว', go: () => P.open('bounty') }] },
      { title: '💰 ของ', items: [{ key: 'market', label: 'ตลาด', go: () => P.open('market') }, { key: 'wheel', label: 'กงล้อ', go: () => P.open(P.lastWheel) }, { key: 'slot', label: 'ตู้สุ่ม', go: () => P.open('wslot') }, { key: 'outfit', label: 'ชุด', go: () => P.open('wardrobe') }, { key: 'mount', label: 'สัตว์ขี่', go: () => P.open('mounts') }] },
      { title: '✨ เทพ', items: [{ key: 'tree', label: 'ต้นไม้ดาว', go: () => openPara(), show: () => god }, { key: 'forge', label: 'เตาหลอม', go: () => openForge(S(), () => undefined), show: () => god }] },
      { title: '👥 สังคม', items: [{ key: 'chars', label: 'ตัวละคร', go: () => P.open('chars'), fb: 'ui_hb_chars' }, { key: 'party', label: 'ปาร์ตี้', go: () => this.partyOpen?.(), fb: 'ui_hb_party' }, { key: 'guild', label: 'กิลด์', go: () => P.openGuild('home'), fb: 'ui_hud7' }, { key: 'pass', label: 'พาส', go: () => { void openPass(); }, show: () => PASS_FLAGS.open, fb: 'ui_hb_pass' }, { key: 'weekly', label: 'อันดับ', go: () => { void openWeekly(); }, fb: 'ui_hb_pass' }, { key: 'alltime', label: 'ทำเนียบ', go: () => { void openAllTime(); }, fb: 'ui_mi_weekly' }] },
      { title: '⚙ ระบบ', items: [{ key: 'wiki', label: 'Wiki', go: () => openWiki(), fb: 'ui_wiki' }, { key: 'full', label: 'เต็มจอ', go: () => this.toggleFullscreen(), fb: 'ui_fs' }, { key: 'gear', label: 'อื่นๆ', go: () => P.open('menu'), fb: 'ui_hud3' }] },
    ];
  }
  /** (🕊 director 15 Dec) the event closed: the button takes the hero to the Relax room instead (open all the time) */
  arenaOpen = false;
  arenaTap() { sfx.click(); (this.td as unknown as { enterStage(n: number): void }).enterStage(this.arenaOpen ? ARENA : RELAX); }
  pvpTap() {
    const r = brRound(), td = this.td as unknown as { enterStage(n: number): void; stageN: number };
    if (r?.phase === 'lobby') { if (td.stageN !== PVP) td.enterStage(PVP); return; }
    sfx.error();
    this.toast(r ? `⚔ ${tr('รอบนี้เริ่มสู้แล้ว — รอบหน้าเปิดรับในอีก')} ${Math.ceil(brNext() / 60000)} ${tr('นาที')}` : `⚔ ${tr('สมรภูมิทีมเปิด')} 13:00–14:00 ${tr('และ')} 20:00–22:00 (${tr('รอบละ 20 นาที เข้าได้ช่วง 3 นาทีแรก')}) • Lv${PVP_REQ}+`, '#ffb08a');
  }
  /** ⚡ the daily gathering energy, as a bar in the Deepwild (player feedback 15 Nov: "it stopped by itself — tired?").
   *  Green = full yield left, orange = the tired part (a quarter of the yield); it comes back slowly by itself, faster
   *  in your own bed, or with a stamina tonic (systems/economy.ts). */
  energyBar() {
    const k = this.kit, w = 150, h = 8, x = this.VW / 2 - w / 2 - 60, y = 34;   // (left of the top-bar buttons)
    const g = this.add.graphics().setDepth(9090), t = k.text(this.VW / 2 - 60, y + h + 1, '', 7, '#fff3d0', { stroke: '#1a0806', strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(9091);
    const tick = () => {
      if (!t.active) return;
      const td = this.td as unknown as { wild: boolean }, on = !!td.wild && !this.covered();
      g.clear(); t.setVisible(on); if (!on) return;
      const left = energyLeft(S()), full = Math.max(0, left - GATHER_TAIL), tail = Math.min(left, GATHER_TAIL), W0 = w * GATHER_TAIL / (GATHER_FULL + GATHER_TAIL);
      g.fillStyle(0x1a0806, 0.85).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, 4);
      g.fillStyle(0xff9a3a, 1).fillRect(x, y, W0 * tail / GATHER_TAIL, h);
      g.fillStyle(0x6ad86a, 1).fillRect(x + W0, y, (w - W0) * full / GATHER_FULL, h);
      g.lineStyle(1, 0xffe7a0, 0.6).strokeRect(x + W0, y, 0.5, h);
      t.setText(left <= 0 ? `⚡ ${tr('หมดแรง — พักที่เตียงบ้าน / ยาฟื้นแรง / รอฟื้นเอง')}` : `⚡ ${tr('แรงเก็บของ')} ${left}/${GATHER_FULL + GATHER_TAIL}${full <= 0 ? ' • ' + tr('เหนื่อย: ได้ของ 25%') : ''}`).setColor(left <= 0 ? '#ff8a6a' : full <= 0 ? '#ffc07a' : '#fff3d0');
    };
    this.energyHide = open => { if (!t.active) return; if (open) { g.setVisible(false); t.setVisible(false); } else { g.setVisible(true); } };   // (every frame: never on top of a window)
    this.time.addEvent({ delay: 500, loop: true, callback: tick }); tick();
  }
  /** 📢 show the admin's announcement: under the map title, gold on dark, a soft pulse; 30 s, or tap it away */
  megaphone(text: string) {
    const k = this.kit, w = Math.min(this.VW * 0.56, 420), x = this.VW / 2, y = 62;   // (below the top-bar buttons)
    const t = k.text(x, y + 2, text, 8.5, '#ffe7a0', { wordWrap: { width: w - 16 }, align: 'center', stroke: '#1a1006', strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(9100);
    const h = t.height + 8, bg = this.add.graphics().setDepth(9099);
    bg.fillStyle(0x1a1006, 0.82).fillRoundedRect(x - w / 2, y - 4, w, h, 6).lineStyle(1.5, 0xffd84a, 0.95).strokeRoundedRect(x - w / 2, y - 4, w, h, 6);
    const tag = k.text(x - w / 2 + 6, y - 9, '📢 ประกาศจากแอดมิน', 7, '#ffd84a', { backgroundColor: '#3a2408', padding: { x: 3, y: 1 }, stroke: '#000000', strokeThickness: 2 }).setDepth(9101);
    const z = this.add.zone(x - w / 2, y - 4, w, h).setOrigin(0).setInteractive().setDepth(9102);
    const parts = [bg, t, tag, z];   // (drawn in this order: the box first) this.root.add(parts as never[]);
    const done = () => { if (!t.active) return; this.tweens.add({ targets: [t, bg, tag], alpha: 0, duration: 400, onComplete: () => parts.forEach(o => o.destroy()) }); };
    z.on('pointerup', done);
    this.tweens.add({ targets: bg, alpha: 0.75, duration: 900, yoyo: true, repeat: 15 });
    sfx.click(); this.time.delayedCall(30000, done);
  }
  /** 🚨 (B1, director 2 Dec) our guild is under attack: a big red alert for 5 s — who attacks, tap = go defend */
  raidAlert(name: string) {
    const k = this.kit, w = Math.min(this.VW * 0.7, 460), x = this.VW / 2, y = this.VH * 0.26;
    const t1 = k.text(x, y + 8, `🚨 ${tr('กิลด์โดนบุก!!!')}`, 16, '#ff5a3a', { stroke: '#1a0604', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(9101);
    const t2 = k.text(x, y + 36, `${tr('กิลด์')} ${name} ${tr('บุกหมู่บ้านเรา — เข้าไปป้องกัน!!')}`, 9.5, '#ffe7a0', { wordWrap: { width: w - 20 }, align: 'center', stroke: '#1a0604', strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(9101);
    const t3 = k.text(x, t2.y + t2.height + 6, `👆 ${tr('แตะเพื่อไปป้องกัน')}`, 8, '#9fffb0').setOrigin(0.5, 0).setDepth(9101);
    const h = t3.y + t3.height + 8 - y, bg = this.add.graphics().setDepth(9100);
    bg.fillStyle(0x2a0806, 0.9).fillRoundedRect(x - w / 2, y, w, h, 8).lineStyle(2.5, 0xff4a2a, 1).strokeRoundedRect(x - w / 2, y, w, h, 8);
    const z = this.add.zone(x - w / 2, y, w, h).setOrigin(0).setInteractive().setDepth(9102), parts = [bg, t1, t2, t3, z];
    let gone = false; const done = () => { if (gone) return; gone = true; this.tweens.add({ targets: [bg, t1, t2, t3], alpha: 0, duration: 350, onComplete: () => parts.forEach(o => o.destroy()) }); };
    z.on('pointerup', () => { sfx.click(); done(); joinFoe('home'); });
    this.tweens.add({ targets: t1, scale: 1.12, duration: 380, yoyo: true, repeat: 6 });
    this.cameras.main.shake(250, 0.004); sfx.error(); this.time.delayedCall(5000, done);
  }
  incT = 0;
  update(time: number) {
    if (time > this.incT) {   // (🚨 B1) a war on our guild just started: the alert, once per war
      this.incT = time + 1000; const inc = guildOf(S())?.inc;
      if (inc && inc.end > Date.now() && WC.incSeen !== inc.end && !WC.foe) { WC.incSeen = inc.end; this.raidAlert(inc.name); }
    }
    if (this.news && time > this.newsT) { this.newsT = time + 2000; for (const n of act('news', { since: this.news.since })) { this.news.since = Math.max(this.news.since, n.t); this.news.push(`📢 ประกาศทั้งเซิร์ฟ: ${n.name} ได้รับ ${n.item === 'mount_dragon' ? '🐉 มังกรเพลิงนิรันดร์ จากกงล้อเพชร' : n.item === 'pet_cloud' ? '⛈ เมฆพายุ จากกงล้อเพชร' : n.item.startsWith('mount_') && n.item !== 'mount_dragon' ? `🐎 ${MOUNTS[n.item.slice(6) as keyof typeof MOUNTS]?.name ?? 'สัตว์ขี่'} จากตู้สุ่ม` : n.item.startsWith('skin_') ? `💎 สกิน ${SKIN_BY_ID[n.item.slice(5)]?.name ?? ''} [${n.rar >= 6 ? 'LIMITED' : 'SUPERLEGEND'}] จากตู้สุ่มสกิน`: n.item.startsWith('wing_') ? `🪽 ${WING_BY_ID[n.item.slice(5)]?.name ?? 'ปีก'} จากตู้สุ่มปีก` : `[${RN[n.rar]}] ${idef(n.item).name}`}!!`); } }
    this.minimap?.update(time); this.drawBuffs(time); this.raidBarHide?.();
    { const open = this.covered(); for (const id of ['mc-brteams', 'mc-brclock']) { const el = document.getElementById(id); if (el) el.style.visibility = open ? 'hidden' : 'visible'; } this.energyHide?.(open); }   // (⚔ the battlefield's boxes never cover a window)
    if (time - this.refreshT > 300) { this.refreshT = time; this.refresh(); }
    const sel = !!(this.td as unknown as { selectUi: unknown }).selectUi;
    this.root.setVisible(!sel).setAlpha(uiOpt(S()).alpha);
    this.village(uiOpt(S()).names);
    this.updateSkills(this.td.time.now);
    this.wbBar?.(time);   // (🌋 last: the clean screen wins over what refresh() showed this frame)
  }
}

/** 🔧 the maintenance screen (the admin closed the server — back office → 🧹 OBT); null hides it */
function maintScreen(msg: string | null) {
  let d = document.getElementById('mc-maint');
  if (msg === null) { d?.remove(); return; }
  if (!d) {
    d = document.createElement('div'); d.id = 'mc-maint';
    d.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(10,7,4,.92);color:#fff3d0;font:16px/1.6 system-ui,sans-serif;text-align:center;padding:24px';
    document.body.append(d);
  }
  const t = `<div style="max-width:520px"><div style="font-size:44px">🔧</div><div style="font-size:22px;font-weight:800;color:#ffd84a;margin:6px 0">${tr('ปิดปรับปรุงเซิร์ฟเวอร์')}</div>`
    + `<div>${(msg || tr('กำลังอัปเดตเกม กลับมาเร็ว ๆ นี้')).replace(/[<>&]/g, '')}</div><div style="opacity:.6;font-size:13px;margin-top:14px">${tr('เกมจะเชื่อมต่อใหม่เองเมื่อเซิร์ฟเปิด')}</div></div>`;
  if (d.innerHTML !== t) d.innerHTML = t;
}
