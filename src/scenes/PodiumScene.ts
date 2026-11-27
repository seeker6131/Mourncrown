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

/** the world the camera looks at: 300 wide, the podium's middle at x 0; feet of place 1 at y 0 */
export const POD_W = 300, POD_TOP = -84, POD_BOT = 60;
/** where each place stands (x, feet y) — 1st in the middle, 2nd left, 3rd right */
export const POD_SPOT: [number, number][] = [[0, 0], [-96, 10], [96, 14]];
const COL = [0xffd84a, 0xd8e4f4, 0xe0946a];

interface Hero { sp: Phaser.GameObjects.Sprite; sh: Phaser.GameObjects.Image; key: string; wing?: WingView; fa?: AuraView; ring?: UpgRing; sk?: SkinFx; glow?: Phaser.FX.Glow; x: number; y: number }

let inst: PodiumScene | null = null;
let want: { el: HTMLElement; looks: (PLook | null)[] } | null = null;

export class PodiumScene extends Phaser.Scene {
  heroes: Hero[] = []; bg?: Phaser.GameObjects.Graphics; spots: Phaser.GameObjects.Image[] = []; el?: HTMLElement; looks: (PLook | null)[] = [];
  constructor() { super('Podium'); }
  create() {
    inst = this; this.heroes = []; this.spots = [];
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    this.events.once('shutdown', () => { this.clear(); inst = null; });
    if (want) this.set(want.el, want.looks);
  }
  private clear() {
    for (const h of this.heroes) { h.sp.destroy(); h.sh.destroy(); h.wing?.destroy(); h.fa?.destroy(); h.ring?.destroy(); h.sk?.destroy(); }
    this.heroes = []; this.bg?.destroy(); this.bg = undefined; this.spots.forEach(l => l.destroy()); this.spots = [];
    this.children.removeAll(true);
  }
  set(el: HTMLElement, looks: (PLook | null)[]) {
    this.clear(); this.el = el; this.looks = looks;
    this.drawStage();
    const keys = looks.map(l => l ? keyOf(l) : '').filter(k => k && !this.textures.exists(`c_${k}_idle`));
    // (a form never seen on this device yet: its standing picture loads first; one load at a time)
    if (keys.length) { const again = () => { if (this.looks === looks && this.sys.isActive()) this.set(el, looks); };
      if (this.load.isLoading()) this.load.once('complete', again); else loadIdle(this, keys, again); return; }
    looks.forEach((l, i) => { if (l) this.heroes.push(this.makeHero(l, i)); });
  }
  private drawStage() {
    const g = this.bg = this.add.graphics().setDepth(-100);
    // the back wall: a dark night gradient, a few stars, the floor
    g.fillGradientStyle(0x1a1030, 0x1a1030, 0x3a2414, 0x3a2414, 1); g.fillRect(-POD_W / 2 - 40, POD_TOP - 20, POD_W + 80, POD_BOT - POD_TOP + 40);
    for (let i = 0; i < 26; i++) { const x = -170 + ((i * 97) % 340), y = POD_TOP - 10 + ((i * 53) % 60); g.fillStyle(0xfff4c0, 0.25 + (i % 3) * 0.2); g.fillRect(x, y, 1, 1); }
    g.fillStyle(0x24160a, 1); g.fillRect(-POD_W / 2 - 40, 34, POD_W + 80, 40);
    // the blocks: 1st the tallest, gold / silver / bronze edges and their number
    POD_SPOT.forEach(([x, y], i) => {
      const w = i === 0 ? 74 : 66, top = y, bot = POD_BOT + 4, c = COL[i];
      // a spotlight from above
      const L = this.add.image(x, top - 36, 'td_glow').setTint(c).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.32).setScale(1.5, 2.2).setDepth(-90); this.spots.push(L);
      g.fillStyle(0x000000, 0.35); g.fillEllipse(x, bot - 2, w + 14, 10);
      g.fillStyle(0x4a3a2a, 1); g.fillRect(x - w / 2, top, w, bot - top);
      g.fillStyle(0x6a5440, 1); g.fillRect(x - w / 2, top, w, 5);
      g.fillStyle(c, 1); g.fillRect(x - w / 2, top + 5, w, 2); g.fillRect(x - w / 2, top, 2, bot - top); g.fillRect(x + w / 2 - 2, top, 2, bot - top);
      g.fillStyle(0x2a1e14, 1); g.fillRect(x - w / 2 + 2, top + 7, w - 4, bot - top - 7);
      g.fillStyle(c, 1); g.fillCircle(x, POD_BOT - 7, 6); g.fillStyle(0x2a1e14, 1); g.fillCircle(x, POD_BOT - 7, 4.5);
      this.add.text(x, POD_BOT - 7, String(i + 1), { fontFamily: 'system-ui, sans-serif', fontSize: '7px', fontStyle: 'bold', color: '#' + c.toString(16).padStart(6, '0'), resolution: 8 }).setOrigin(0.5).setDepth(-80);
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
