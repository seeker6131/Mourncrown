// 🏆 The podium (director 28 Nov: "places 1-3 on a podium so people can show off — wings, skins, forms — standing facing the
// viewer"). A small scene drawn over the game, in the window's empty podium area (ui/weeklyDom.ts leaves it see-through):
// its camera's viewport follows that area every frame. The heroes are drawn by the same pieces as in the world (form /
// skin picture, wings, fashion aura, VIP glow, +5/+10 weapon ring), so what they wear shows exactly as in the game.
import Phaser from 'phaser';
import { gameRef } from '../core/gameRef';
import { CH, formKeyOf, setIdle, headH, loadIdle } from '../world/chars';
import { WingView, liftSprite } from '../world/wingView';
import { WING_LIFT, WING_BY_ID } from '../data/wings';
import { AuraView } from '../world/auraView';
import { FAURA_BY_ID } from '../systems/fashionAura';
import { SKIN_BY_ID, SKIN_SCALE } from '../data/skins';
import { SkinFx } from '../world/skinFx';
import { UpgRing } from '../world/upgRing';
import { VIP_AURA } from '../systems/premium';
import { pxShadow } from '../world/pxShadow';
import { gfx } from '../core/uiOptions';
import type { PLook } from '../systems/podium';
import podiumBg from '../assets/ui/podium_bg.webp';

/** the world the camera looks at: 300 wide, the podium's middle at x 0; feet of place 1 at y 0 */
export const POD_W = 300, POD_TOP = -84, POD_BOT = 60;
/** where each place stands (x, feet y) — 1st in the middle, 2nd left, 3rd right */
export const POD_SPOT: [number, number][] = [[0, 3], [-94, 18], [92, 31]];   // (the tops in podium_bg.webp)
const COL = [0xffd84a, 0xd8e4f4, 0xe0946a];

interface Hero { sp: Phaser.GameObjects.Sprite; sh: Phaser.GameObjects.Image; key: string; wing?: WingView; fa?: AuraView; ring?: UpgRing; sk?: SkinFx; glow?: Phaser.FX.Glow; x: number; y: number }

let inst: PodiumScene | null = null;
let want: { el: HTMLElement; looks: (PLook | null)[] } | null = null;

export class PodiumScene extends Phaser.Scene {
  heroes: Hero[] = []; spots: Phaser.GameObjects.Image[] = []; el?: HTMLElement; looks: (PLook | null)[] = [];
  constructor() { super('Podium'); }
  create() {
    inst = this; this.heroes = []; this.spots = [];
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    this.events.once('shutdown', () => { this.clear(); inst = null; });
    if (want) this.set(want.el, want.looks);
  }
  private clear() {
    for (const h of this.heroes) { h.sp.destroy(); h.sh.destroy(); h.wing?.destroy(); h.fa?.destroy(); h.ring?.destroy(); h.sk?.destroy(); }
    this.heroes = []; this.spots.forEach(l => l.destroy()); this.spots = [];
    this.children.removeAll(true);
  }
  set(el: HTMLElement, looks: (PLook | null)[]) {
    this.clear(); this.el = el; this.looks = looks;
    const keys = looks.map(l => l ? keyOf(l) : '').filter(k => k && !this.textures.exists(`c_${k}_idle`));
    // (the stage picture and any form never seen on this device yet load first; one load at a time)
    if (keys.length || !this.textures.exists('podium_bg')) {
      const again = () => { if (this.looks === looks && this.sys.isActive()) this.set(el, looks); };
      if (this.load.isLoading()) { this.load.once('complete', again); return; }
      if (!this.textures.exists('podium_bg')) this.load.image('podium_bg', podiumBg);
      if (!loadIdle(this, keys, again)) { this.load.once('complete', again); this.load.start(); }
      return;
    }
    this.drawStage();
    looks.forEach((l, i) => { if (l) this.heroes.push(this.makeHero(l, i)); });
  }
  private drawStage() {
    // (director 28 Nov: "a beautiful podium, a background, a radiant aura") the PixelLab stage — a night throne hall, gold
    //  rays behind the 1st place (art-source/pixellab/podium) — its three tops are where POD_SPOT stands the heroes
    this.add.image(0, POD_TOP, 'podium_bg').setOrigin(0.5, 0).setDisplaySize(POD_W, POD_BOT - POD_TOP).setDepth(-100);
    if (!this.textures.exists('pod_spark')) { const g = this.make.graphics({ x: 0, y: 0 }, false); g.fillStyle(0xffffff, 1); g.fillRect(1, 0, 1, 3); g.fillRect(0, 1, 3, 1); g.generateTexture('pod_spark', 3, 3); g.destroy(); }
    POD_SPOT.forEach(([x, y], i) => {
      const c = COL[i], big = i === 0;
      // a light rising from each top (the 1st one bright and breathing), sparks drifting up
      const L = this.add.image(x, y - 22, 'td_glow').setTint(c).setBlendMode(Phaser.BlendModes.ADD).setAlpha(big ? 0.55 : 0.3).setScale(big ? 2.2 : 1.4, big ? 2.8 : 1.8).setDepth(-90); this.spots.push(L);
      this.tweens.add({ targets: L, alpha: big ? 0.85 : 0.42, scaleX: L.scaleX * 1.08, duration: big ? 1300 : 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      if (gfx.low) return;
      this.add.particles(x, y, 'pod_spark', { x: { min: -26, max: 26 }, speedY: { min: -26, max: -10 }, speedX: { min: -4, max: 4 }, lifespan: { min: 900, max: 1600 }, alpha: { start: 1, end: 0 }, scale: { start: big ? 1.1 : 0.8, end: 0.3 }, tint: [c, 0xffffff], frequency: big ? 90 : 220, blendMode: Phaser.BlendModes.ADD }).setDepth(-85);
    });
  }
  private makeHero(l: PLook, i: number): Hero {
    const [x, y] = POD_SPOT[i], key = keyOf(l), skin = l.sk && SKIN_BY_ID[l.sk] && key === l.sk ? SKIN_BY_ID[l.sk] : undefined;
    const sp = this.add.sprite(x, y, `c_${key}_idle`, 0).setDepth(y);
    setIdle(sp, key, 0);   // (facing the viewer)
    if (skin) sp.setScale(SKIN_SCALE);
    const h: Hero = { sp, sh: pxShadow(this, x, y, 18, 6, 0.5), key, x, y };
    if (l.wg && WING_BY_ID[l.wg]) h.wing = new WingView(this, l.wg, !gfx.low);
    if (l.fa && FAURA_BY_ID[l.fa]) h.fa = new AuraView(this, l.fa, gfx.low);
    if (l.wu) h.ring = new UpgRing(this, l.wu);
    if (skin) h.sk = new SkinFx(this, skin, gfx.low ? undefined : sp, 40, gfx.low);
    else if (l.a && !l.fa && VIP_AURA[l.a] && sp.preFX && !gfx.low) h.glow = sp.preFX.addGlow(VIP_AURA[l.a].col, 1.6, 0, false, 0.1, 4);
    return h;
  }
  update(time: number) {
    const el = this.el, cam = this.cameras.main;
    if (!el || !el.isConnected) { stopPodium(); return; }
    const r = el.getBoundingClientRect(), v = r.width > 20 && r.height > 20 && r.bottom > 0 && r.top < window.innerHeight;
    cam.setVisible(v); if (!v) return;
    const DPR = this.scale.width / Math.max(1, window.innerWidth);   // (game pixels per page pixel)
    // (the whole screen, the world placed so the podium lands in the area: a camera viewport away from the corner put the
    //  glowing sprites — skins, VIP glow — in the wrong place. What falls outside is under the window's dark cover.)
    const W = this.scale.width, H = this.scale.height, z = Math.min(r.width * DPR / POD_W, r.height * DPR / (POD_BOT - POD_TOP));
    if (cam.width !== W || cam.height !== H || cam.x || cam.y) cam.setViewport(0, 0, W, H);
    cam.setZoom(z);
    cam.centerOn((W / 2 - (r.left + r.width / 2) * DPR) / z, (POD_TOP + POD_BOT) / 2 + (H / 2 - (r.top + r.height / 2) * DPR) / z);
    for (const h of this.heroes) {
      const body = headH(this, h.key) * h.sp.scaleY, lift = h.wing ? WING_LIFT + Math.sin(time / 230 + h.x) * 1.5 : 0;
      liftSprite(h.sp, lift);
      h.wing?.update(h.x, h.y, lift, body, 0, false, time, true);
      h.fa?.update(h.x, h.y, body, 0, true, time);
      h.ring?.update(h.x, h.y, time, true);
      h.sk?.update(h.x, h.y, h.sp.depth, true);
      if (h.glow) h.glow.outerStrength = 1.5 + Math.sin(time / 90 + h.x) * 0.5;
    }
  }
}
/** the picture a look stands in: the gacha skin worn (if its pictures exist), else the form */
export function keyOf(l: PLook) { return l.sk && CH[l.sk] && SKIN_BY_ID[l.sk] ? l.sk : formKeyOf(l.cls, l.t, l.lk); }

const mgr = () => (gameRef.g as unknown as Phaser.Game | null)?.scene;
/** show places 1-3 (null = an empty place) in this see-through area */
export function showPodium(el: HTMLElement, looks: (PLook | null)[]) {
  want = { el, looks };
  if (inst) { inst.set(el, looks); return; }
  const m = mgr(); if (!m) return;
  if (!m.getScene('Podium')) m.add('Podium', PodiumScene, false);
  m.run('Podium'); m.bringToTop('Podium');
}
export function stopPodium() { want = null; const m = mgr(); if (m?.getScene('Podium') && m.isActive('Podium')) m.stop('Podium'); }
