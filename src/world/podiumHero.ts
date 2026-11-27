// 🏆 A hero standing on a podium, facing the viewer, in what they really wear (systems/podium.ts PLook): the form or gacha skin,
// wings, fashion aura, VIP glow, the +5 / +10 weapon ring — the same pieces the world draws. Used by the ranking window's
// podium (scenes/PodiumScene.ts) and the village's podium on the island plaza (world/villagePodium.ts).
import Phaser from 'phaser';
import { CH, formKeyOf, setIdle, headH } from './chars';
import { WingView, liftSprite } from './wingView';
import { WING_LIFT, WING_BY_ID } from '../data/wings';
import { AuraView } from './auraView';
import { FAURA_BY_ID } from '../systems/fashionAura';
import { SKIN_BY_ID, SKIN_SCALE } from '../data/skins';
import { SkinFx } from './skinFx';
import { UpgRing } from './upgRing';
import { VIP_AURA } from '../systems/premium';
import { pxShadow } from './pxShadow';
import { gfx } from '../core/uiOptions';
import type { PLook } from '../systems/podium';

/** the picture a look stands in: the gacha skin worn (if its pictures exist), else the form */
export function keyOf(l: PLook) { return l.sk && CH[l.sk] && SKIN_BY_ID[l.sk] ? l.sk : formKeyOf(l.cls, l.t, l.lk); }

export class PodiumHero {
  sp: Phaser.GameObjects.Sprite; sh: Phaser.GameObjects.Image; key: string; wing?: WingView; fa?: AuraView; ring?: UpgRing; sk?: SkinFx; glow?: Phaser.FX.Glow;
  constructor(public sc: Phaser.Scene, l: PLook, public x: number, public y: number, depth = y) {
    const key = this.key = keyOf(l), skin = l.sk && SKIN_BY_ID[l.sk] && key === l.sk ? SKIN_BY_ID[l.sk] : undefined;
    this.sp = sc.add.sprite(x, y, `c_${key}_idle`, 0).setDepth(depth);
    setIdle(this.sp, key, 0);   // (facing the viewer)
    if (skin) this.sp.setScale(SKIN_SCALE);
    this.sh = pxShadow(sc, x, y, 18, 6, 0.5);
    if (l.wg && WING_BY_ID[l.wg]) this.wing = new WingView(sc, l.wg, !gfx.low);
    if (l.fa && FAURA_BY_ID[l.fa]) this.fa = new AuraView(sc, l.fa, gfx.low);
    if (l.wu) this.ring = new UpgRing(sc, l.wu);
    if (skin) this.sk = new SkinFx(sc, skin, gfx.low ? undefined : this.sp, 40, gfx.low);
    else if (l.a && !l.fa && VIP_AURA[l.a] && this.sp.preFX && !gfx.low) this.glow = this.sp.preFX.addGlow(VIP_AURA[l.a].col, 1.6, 0, false, 0.1, 4);
  }
  /** the top of the head (for a name over it) */
  head() { return this.y - headH(this.sc, this.key) * this.sp.scaleY - (this.wing ? WING_LIFT : 0); }
  update(time: number) {
    const body = headH(this.sc, this.key) * this.sp.scaleY, lift = this.wing ? WING_LIFT + Math.sin(time / 230 + this.x) * 1.5 : 0;
    liftSprite(this.sp, lift);
    this.wing?.update(this.x, this.y, lift, body, 0, false, time, true);
    this.fa?.update(this.x, this.y, body, 0, true, time);
    this.ring?.update(this.x, this.y, time, true);
    this.sk?.update(this.x, this.y, this.sp.depth, true);
    if (this.glow) this.glow.outerStrength = 1.5 + Math.sin(time / 90 + this.x) * 0.5;
  }
  destroy() { this.sp.destroy(); this.sh.destroy(); this.wing?.destroy(); this.fa?.destroy(); this.ring?.destroy(); this.sk?.destroy(); }
}
