// 🔥 The look that makes a gacha skin rare (director 24 Nov: "burning fire, aura, dark black smoke … a Superlegend / Limited
// plate under the feet" — then "only round the edges"): a glowing outline, small flames and dark smoke just outside the body, the plate.
// Drawn by the game around the hero's sprite (never inside the frames), for the hero and for other players wearing a skin.
import Phaser from 'phaser';
import { SKIN_PLATE, type SkinDef } from '../data/skins';
import { fx2, hasFx2, fx2Size } from './fx2';
import { DemonAura, demonBurst } from './demonFx';

const DOT = 'fx_skin_dot';   // (its own 32 px soft dot: the game's 'fx_dot' is 3 px in some scenes)
export function ensureDot(sc: Phaser.Scene) {
  if (sc.textures.exists(DOT)) return;
  const c = sc.textures.createCanvas(DOT, 32, 32); if (!c) return;
  const k = c.getContext(), g = k.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  k.fillStyle = g; k.fillRect(0, 0, 32, 32); c.refresh();
}

/** a number on one side of the body: -max..-min or min..max (flames and smoke only round the outline) */
const side = (min: number, max: number) => ({ onEmit: () => (Math.random() < 0.5 ? -1 : 1) * (min + Math.random() * (max - min)) });

export class SkinFx {
  fire: Phaser.GameObjects.Particles.ParticleEmitter; spark: Phaser.GameObjects.Particles.ParticleEmitter; smoke: Phaser.GameObjects.Particles.ParticleEmitter;
  pool: Phaser.GameObjects.Image; plate: Phaser.GameObjects.Text; t0: number; edge?: Phaser.FX.Glow; /** 😈 a grand skin's extra aura */ grand?: DemonAura;
  /** 👣 the last footprint: where, which foot */ px = NaN; py = NaN; foot = 1;
  /** (director 24 Nov: "only round the edges of the character") a glowing outline on the sprite itself, small flames and thin
   *  dark smoke just outside the silhouette — the body stays clear. sp = the hero's sprite, h = its height on screen */
  constructor(public sc: Phaser.Scene, public def: SkinDef, public sp?: Phaser.GameObjects.Sprite, public h = 40, public low = false) {
    ensureDot(sc); this.t0 = sc.time.now;
    const lt = def.tier === 'lt', P = Phaser.BlendModes, w = h * 0.3, lo = low ? 4 : 1;   // (low graphics: a quarter of the particles)
    if (sp?.preFX) this.edge = sp.preFX.addGlow(def.glow, 3, 0, false, 0.1, 6);   // (✨ the outline glow — WebGL; nothing on canvas)
    this.smoke = sc.add.particles(0, 0, DOT, {   // 🌫 thin dark smoke curling up from the edges, behind
      x: side(w * 0.6, w * 1.1), y: { min: -h * 0.8, max: -h * 0.1 }, speedY: { min: -14, max: -6 }, speedX: { min: -3, max: 3 },
      lifespan: { min: 1000, max: 1600 }, scale: { start: 0.3, end: 0.8 }, alpha: { start: 0.7, end: 0 }, tint: def.smoke,
      frequency: (lt ? 90 : 120) * lo, blendMode: P.NORMAL,
    });
    this.fire = sc.add.particles(0, 0, DOT, {   // 🔥 small flames licking up the outline, behind the body (only the edges show)
      x: side(w * 0.45, w * 0.95), y: { min: -h * 0.85, max: -h * 0.05 }, speedY: { min: -24, max: -10 }, speedX: { min: -2, max: 2 },
      lifespan: { min: 300, max: 550 }, scale: { start: 0.17, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: def.fire,
      frequency: (lt ? 30 : 40) * lo, blendMode: P.ADD,
    });
    this.spark = sc.add.particles(0, 0, DOT, {   // ✨ a few tiny sparks drifting up off the edges
      x: side(w * 0.5, w * 1.2), y: { min: -h * 0.9, max: -h * 0.3 }, speedY: { min: -32, max: -14 }, speedX: { min: -6, max: 6 },
      lifespan: { min: 500, max: 900 }, scale: { start: 0.08, end: 0 }, alpha: { start: 1, end: 0 }, tint: def.fire,
      frequency: (lt ? 110 : 150) * lo, blendMode: P.ADD,
    });
    this.pool = sc.add.image(0, 0, DOT).setTint(def.glow).setBlendMode(P.ADD).setScale(1.1, 0.35).setAlpha(0.6);   // (a soft light under the feet)
    this.plate = sc.add.text(0, 0, SKIN_PLATE[def.tier], { fontFamily: 'sans-serif', fontSize: '6.5px', fontStyle: 'bold', color: lt ? '#ffffff' : '#ffc24a', stroke: '#1a0c04', strokeThickness: 2, resolution: 8 })
      .setOrigin(0.5, 0).setLetterSpacing(1).setData('noTr', true);
    if (def.grand) this.grand = new DemonAura(sc, def, h, low);
  }
  /** 👣 (director 24 Nov: "when running, burning footprints left behind") a small flame where a foot lands, left / right in turn;
   *  it flickers and dies away in under a second */
  private footprint(x: number, y: number, dx: number, dy: number) {
    const sc = this.sc, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, s = (this.foot = -this.foot) * 2.5;
    const fx = x + nx * s, fy = y + ny * s * 0.5;
    const mark = sc.add.image(fx, fy, DOT).setTint(this.def.glow).setBlendMode(Phaser.BlendModes.ADD).setScale(0.5, 0.2).setDepth(fy - 1).setAlpha(1);
    const flame = sc.add.image(fx, fy - 2, DOT).setTint(this.def.fire[0]).setBlendMode(Phaser.BlendModes.ADD).setScale(0.2, 0.36).setDepth(fy).setAlpha(1);
    sc.tweens.add({ targets: mark, alpha: 0, scaleX: 0.3, duration: 1000, ease: 'Sine.easeIn', onComplete: () => mark.destroy() });
    sc.tweens.add({ targets: flame, alpha: 0, y: fy - 9, scaleY: 0.5, scaleX: 0.08, duration: 700, ease: 'Sine.easeOut', onComplete: () => flame.destroy() });
  }
  /** x, y = the hero's feet; depth = the hero's depth */
  update(x: number, y: number, depth: number, visible = true) {
    const now = this.sc.time.now, p = (Math.sin((now - this.t0) / 380) + 1) / 2;
    if (Number.isNaN(this.px) || !visible) { this.px = x; this.py = y; }
    else { const dx = x - this.px, dy = y - this.py, d = Math.hypot(dx, dy); if (d > 40) { this.px = x; this.py = y; } else if (d >= (this.low ? 14 : 7)) { this.footprint(x, y, dx, dy); this.px = x; this.py = y; } }   // (a stride every 7 px; a jump / map change leaves none)
    this.smoke.setPosition(x, y).setDepth(depth - 0.6).setVisible(visible);
    this.fire.setPosition(x, y).setDepth(depth - 0.4).setVisible(visible);
    this.spark.setPosition(x, y).setDepth(depth + 0.4).setVisible(visible);
    this.pool.setPosition(x, y).setDepth(depth - 0.8).setAlpha(0.35 + p * 0.35).setVisible(visible);
    this.plate.setPosition(x, y + 3).setDepth(depth + 0.5).setVisible(visible);
    this.grand?.update(x, y, depth, visible);
    if (this.edge) this.edge.outerStrength = 2 + p * 2.2;   // (the outline breathes)
    if (this.def.tier === 'lt') this.plate.setColor('#' + Phaser.Display.Color.HSVToRGB(((now / 1600) % 1), 0.55, 1).color.toString(16).padStart(6, '0'));   // (🌈 the Limited plate cycles through the rainbow)
    else this.plate.setAlpha(0.8 + p * 0.2);
  }
  destroy() { this.grand?.destroy(); if (this.edge && this.sp?.preFX) this.sp.preFX.remove(this.edge); this.fire.destroy(); this.spark.destroy(); this.smoke.destroy(); this.pool.destroy(); this.plate.destroy(); }
}

/** 💥 (director 25 Nov: "all new skill effects for whoever wears these skins — grand, shards flying, exploding boom") the burst a
 *  skin adds where a skill or hit lands: a white-hot flash, a shock ring, sparks and burning shards flung out and falling, in the
 *  skin's colours. power 1 = a skill, 0.5 = a normal hit. Low graphics: a small flash and a few sparks only. */
export function skinBoom(sc: Phaser.Scene, def: SkinDef, x: number, y: number, power = 1, low = false) {
  ensureDot(sc);
  const lt = def.tier === 'lt';   // (director 25 Nov: "LIMITED must be grander" — bigger, a second ring, a pillar of light, more sparks)
  if (lt) power *= 1.35;
  if (def.grand) demonBurst(sc, def, x, y, power, low);   // (😈 a grand skin: the crossed slash, rune seal, rings, pillar on top)
  const P = Phaser.BlendModes, d = 99960, col = def.fire;
  const flash = sc.add.image(x, y, DOT).setBlendMode(P.ADD).setDepth(d + 1).setScale(0.8 * power).setTint(0xffffff).setAlpha(0.95);
  sc.tweens.add({ targets: flash, scale: 3.2 * power, alpha: 0, duration: 220, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
  const glow = sc.add.image(x, y, DOT).setBlendMode(P.ADD).setDepth(d).setScale(1.5 * power).setTint(def.glow).setAlpha(0.7);
  sc.tweens.add({ targets: glow, scale: 4.5 * power, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => glow.destroy() });
  if (!low) {   // the shock ring: a flat ellipse on the ground, growing and fading
    const g = sc.add.graphics().setDepth(d).setBlendMode(P.ADD); const st = { r: 4 };
    sc.tweens.add({ targets: st, r: 38 * power, duration: 360, ease: 'Cubic.easeOut', onUpdate: tw => { g.clear(); g.lineStyle(3 * (1 - tw.progress) + 1, col[0], 0.85 * (1 - tw.progress)); g.strokeEllipse(x, y + 6, st.r * 2, st.r * 1.1); }, onComplete: () => g.destroy() });
  }
  if (lt && !low && power >= 0.8) {   // 🌈 LIMITED: a second ring a beat later and a column of light shooting up
    const g2 = sc.add.graphics().setDepth(d).setBlendMode(P.ADD); const st2 = { r: 4 };
    sc.tweens.add({ targets: st2, r: 56 * power, delay: 120, duration: 420, ease: 'Cubic.easeOut', onUpdate: tw => { g2.clear(); g2.lineStyle(2 * (1 - tw.progress) + 1, col[1] ?? col[0], 0.8 * (1 - tw.progress)); g2.strokeEllipse(x, y + 6, st2.r * 2, st2.r * 1.1); }, onComplete: () => g2.destroy() });
    const pil = sc.add.image(x, y + 6, DOT).setOrigin(0.5, 1).setBlendMode(P.ADD).setDepth(d + 1).setTint(def.glow).setScale(0.5 * power, 0.2).setAlpha(0.9);
    sc.tweens.add({ targets: pil, scaleY: 3.6 * power, scaleX: 0.15, alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => pil.destroy() });
  }
  const sparks = sc.add.particles(x, y, DOT, {   // ✨ sparks flung out in every direction, arcing down
    speed: { min: 70 * power, max: 230 * power }, angle: { min: 0, max: 360 }, gravityY: 260, lifespan: { min: 350, max: 750 },
    scale: { start: 0.22, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffffff, ...col], blendMode: P.ADD, emitting: false,
  }).setDepth(d + 1);
  sparks.explode(Math.round((low ? 6 : 26) * power));
  if (!low) {   // 🪨 burning shards: small hot chips that spin out and drop, glowing at first
    const shards = sc.add.particles(x, y, DOT, {
      speed: { min: 50 * power, max: 160 * power }, angle: { min: 200, max: 340 }, gravityY: 420, lifespan: { min: 500, max: 900 },
      scaleX: { start: 0.16, end: 0.05 }, scaleY: { start: 0.09, end: 0.03 }, rotate: { start: 0, end: 540 }, alpha: { start: 1, end: 0.2 },
      tint: [col[0], col[2] ?? col[0], def.smoke], emitting: false,
    }).setDepth(d + 1);
    shards.explode(Math.round(14 * power));
    const smoke = sc.add.particles(x, y, DOT, {   // 🌫 a puff of dark smoke left behind
      speed: { min: 8, max: 30 }, angle: { min: 200, max: 340 }, lifespan: { min: 600, max: 1000 }, scale: { start: 0.4 * power, end: 1.3 * power },
      alpha: { start: 0.5, end: 0 }, tint: def.smoke, emitting: false,
    }).setDepth(d - 1);
    smoke.explode(Math.round(6 * power));
    sc.time.delayedCall(1100, () => { shards.destroy(); smoke.destroy(); });
  }
  sc.time.delayedCall(900, () => sparks.destroy());
}

/** 💎 skin finishers: their own effect is shown bigger */
export const SKIN_BIG = new Set(['s4_judgment', 's5_heaven', 't4_titan', 't5_wrath', 'a4_storm', 'a5_star', 'a5_sky', 'm4_meteor', 'm5_comet', 'm5_nova', 's5_storm', 't5_judge']);
/** 💎 one of a skin's own effects (fxk_<skin>_<skill | hit>) at a set size on screen, a little see-through with a soft glow
 *  copy behind; false when its picture is not loaded yet. Used for other players' skins (src/world/others.ts) — the hero's own
 *  go through tdCombat.fxS (aim, follow). */
export function skinFxAt(sc: Phaser.Scene, def: SkinDef, what: string, x: number, y: number, depth: number, o: { flip?: boolean; rot?: number; alpha?: number; glow?: boolean } = {}) {
  if (def.grand) demonBurst(sc, def, x, y, what === 'hit' ? 0.5 : SKIN_BIG.has(what) ? 1.3 : 1, false, 0.45);   // (😈 other players see the grand burst too)
  const k = `fxk_${def.id}_${what}`; if (!hasFx2(k) || !sc.anims.exists('fx2_' + k)) return false;
  const b = fx2Size(k), want = what === 'hit' ? 48 : SKIN_BIG.has(what) ? 150 : 100, s = b ? want / Math.max(b.h, b.w * 0.85) * (def.tier === 'lt' ? 1.12 : 1) : 1;
  const sp = fx2(sc, k, x, y, depth, s); if (!sp) return false;
  sp.setOrigin(0.5, 0.5).setFlipX(!!o.flip).setAlpha(o.alpha ?? 0.85);
  if (o.rot !== undefined) sp.setRotation(o.rot).setFlipY(Math.cos(o.rot) < 0);
  if (o.glow !== false) fx2(sc, k, x, y, depth - 0.5, s * 1.06)?.setOrigin(0.5, 0.5).setFlipX(!!o.flip).setFlipY(sp.flipY).setRotation(sp.rotation).setTint(def.glow).setAlpha((o.alpha ?? 0.85) * 0.45).setBlendMode(Phaser.BlendModes.ADD);
  return true;
}
