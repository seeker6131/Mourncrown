// 😈 The GRAND look of a premium skin (director 7 Dec: "the demon skin — attack effects twice as grand, see-through like an AAA
// game / ROV, light and colour to match the skin"). Added on top of the usual skin look (skinFx.ts) when the skin has `grand`:
// a slow rune circle under the feet, embers and shadow wisps round the body, and on every hit a crossed double slash (two
// swords); on skills a rune seal on the ground, two shock rings, a pillar and a burst — all ADD-blended (see-through light).
import Phaser from 'phaser';
import type { SkinDef } from '../data/skins';
import { ensureDot } from './skinFx';
import { playDemon } from '../audio/skillSfx';

const DOT = 'fx_skin_dot', RUNE = 'fx_dm_rune', CRES = 'fx_dm_cres', P = Phaser.BlendModes;

/** the two pictures drawn once by the game (soft edges: they glow, never a solid sticker) */
export function ensureDemonTex(sc: Phaser.Scene) {
  ensureDot(sc);
  if (!sc.textures.exists(RUNE)) {   // ⭕ the rune circle: two rings, rune ticks, a five-point star (white: tinted in the game)
    const c = sc.textures.createCanvas(RUNE, 128, 128); if (c) {
      const k = c.getContext(); k.translate(64, 64); k.strokeStyle = '#fff'; k.shadowColor = '#fff'; k.shadowBlur = 6;
      k.lineWidth = 2.5; k.beginPath(); k.arc(0, 0, 58, 0, Math.PI * 2); k.stroke();
      k.lineWidth = 1.5; k.beginPath(); k.arc(0, 0, 49, 0, Math.PI * 2); k.stroke();
      k.beginPath(); k.arc(0, 0, 24, 0, Math.PI * 2); k.stroke();
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r1 = 50.5, r2 = i % 3 ? 54 : 57; k.lineWidth = i % 3 ? 1.2 : 2.2; k.beginPath(); k.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); k.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); k.stroke(); }
      k.lineWidth = 1.6; k.beginPath();
      for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * 2 * (Math.PI * 2 / 5), x = Math.cos(a) * 48, y = Math.sin(a) * 48; if (i) k.lineTo(x, y); else k.moveTo(x, y); }
      k.stroke(); c.refresh();
    }
  }
  if (!sc.textures.exists(CRES)) {   // 🌙 a sword crescent: bright thin edge, fading tail, see-through
    const c = sc.textures.createCanvas(CRES, 128, 64); if (c) {
      const k = c.getContext();
      for (let i = 0; i < 14; i++) {
        const t = i / 13; k.strokeStyle = `rgba(255,255,255,${(0.08 + 0.92 * t * t).toFixed(3)})`; k.lineWidth = 1 + (1 - t) * 9;
        k.beginPath(); k.ellipse(64, 64, 60 - (1 - t) * 6, 54 - (1 - t) * 10, 0, Math.PI * 1.08, Math.PI * 1.92); k.stroke();
      }
      const g = k.globalCompositeOperation; k.globalCompositeOperation = 'destination-in';   // (the two tips fade out)
      const m = k.createLinearGradient(0, 0, 128, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.25, 'rgba(0,0,0,1)'); m.addColorStop(0.75, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
      k.fillStyle = m; k.fillRect(0, 0, 128, 64); k.globalCompositeOperation = g; c.refresh();
    }
  }
}

/** 😈 the body's aura: the rune circle turning under the feet, embers and shadow wisps rising round the body */
export class DemonAura {
  rune: Phaser.GameObjects.Image; rune2: Phaser.GameObjects.Image; ember: Phaser.GameObjects.Particles.ParticleEmitter; wisp: Phaser.GameObjects.Particles.ParticleEmitter; t0: number;
  constructor(public sc: Phaser.Scene, public def: SkinDef, public h = 40, public low = false) {
    ensureDemonTex(sc); this.t0 = sc.time.now;
    const f = def.fire, lo = low ? 4 : 1;
    this.rune = sc.add.image(0, 0, RUNE).setTint(f[0]).setBlendMode(P.ADD).setScale(0.42, 0.42 * 0.45).setAlpha(0.55);
    this.rune2 = sc.add.image(0, 0, RUNE).setTint(f[1] ?? f[0]).setBlendMode(P.ADD).setScale(0.3, 0.3 * 0.45).setAlpha(0.35);
    this.ember = sc.add.particles(0, 0, DOT, {   // 🔥 crimson / violet embers floating up from the circle
      x: { min: -h * 0.5, max: h * 0.5 }, y: { min: -4, max: 4 }, speedY: { min: -40, max: -16 }, speedX: { min: -6, max: 6 },
      lifespan: { min: 700, max: 1300 }, scale: { start: 0.12, end: 0 }, alpha: { start: 1, end: 0 }, tint: f, frequency: 45 * lo, blendMode: P.ADD,
    });
    this.wisp = sc.add.particles(0, 0, DOT, {   // 🌫 black shadow wisps curling off the shoulders
      x: { min: -h * 0.4, max: h * 0.4 }, y: { min: -h * 0.9, max: -h * 0.4 }, speedY: { min: -18, max: -8 }, speedX: { min: -8, max: 8 },
      lifespan: { min: 900, max: 1500 }, scale: { start: 0.25, end: 0.7 }, alpha: { start: 0.55, end: 0 }, tint: def.smoke, frequency: 110 * lo, blendMode: P.NORMAL,
    });
  }
  update(x: number, y: number, depth: number, visible = true) {
    const t = (this.sc.time.now - this.t0) / 1000, p = (Math.sin(t * 2.4) + 1) / 2;
    this.rune.setPosition(x, y).setRotation(t * 0.5).setDepth(depth - 0.9).setAlpha(0.35 + p * 0.3).setVisible(visible);
    this.rune2.setPosition(x, y).setRotation(-t * 0.8).setDepth(depth - 0.85).setAlpha(0.2 + (1 - p) * 0.25).setVisible(visible);
    this.ember.setPosition(x, y).setDepth(depth + 0.3).setVisible(visible);
    this.wisp.setPosition(x, y).setDepth(depth - 0.5).setVisible(visible);
  }
  destroy() { this.rune.destroy(); this.rune2.destroy(); this.ember.destroy(); this.wisp.destroy(); }
}

/** ⚔ two crescents crossing in an X where the hit lands (the two swords), crimson then violet, a white-hot core */
function crossSlash(sc: Phaser.Scene, def: SkinDef, x: number, y: number, size: number, d: number) {
  const f = def.fire, base = Math.random() * 0.6 - 0.3;
  [[base + 0.75, f[0], 0], [base - 0.75 + Math.PI, f[1] ?? f[0], 70]].forEach(([rot, col, delay]) => {
    const s0 = size / 128;
    const glow = sc.add.image(x, y, CRES).setRotation(rot).setTint(col).setBlendMode(P.ADD).setDepth(d).setScale(s0 * 0.6, s0 * 0.9).setAlpha(0);
    const core = sc.add.image(x, y, CRES).setRotation(rot).setTint(0xffe8f0).setBlendMode(P.ADD).setDepth(d + 0.1).setScale(s0 * 0.55, s0 * 0.4).setAlpha(0);
    sc.tweens.add({ targets: glow, delay, alpha: { from: 0.95, to: 0 }, scaleX: s0 * 1.25, scaleY: s0 * 1.1, duration: 300, ease: 'Cubic.easeOut', onComplete: () => glow.destroy() });
    sc.tweens.add({ targets: core, delay, alpha: { from: 0.9, to: 0 }, scaleX: s0 * 1.1, duration: 200, ease: 'Cubic.easeOut', onComplete: () => core.destroy() });
  });
}

/** 💥 the grand burst (on top of skinBoom): power 0.5 = a hit, 1+ = a skill. grand = how much grander than other skins */
export function demonBurst(sc: Phaser.Scene, def: SkinDef, x: number, y: number, power = 1, low = false, vol = 1) {
  ensureDemonTex(sc); if (vol > 0) playDemon(power, vol);   // (🔊 its own sound: two blades; a demonic growl on skills)
  const f = def.fire, g = def.grand ?? 1, d = 99962;
  crossSlash(sc, def, x, y - 4, (power >= 1 ? 90 : 56) * Math.min(1.6, power) * (low ? 0.8 : 1), d);
  if (low) return;
  const embers = sc.add.particles(x, y, DOT, {   // 🔥 crimson / violet embers bursting out, then floating up
    speed: { min: 40, max: 170 * power }, angle: { min: 0, max: 360 }, gravityY: -60, lifespan: { min: 500, max: 1000 },
    scale: { start: 0.18, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffffff, ...f], blendMode: P.ADD, emitting: false,
  }).setDepth(d + 1);
  embers.explode(Math.round(18 * g * power));
  sc.time.delayedCall(1100, () => embers.destroy());
  if (power < 0.9) return;
  // ⭕ a rune seal flashes on the ground and spins out
  const seal = sc.add.image(x, y + 6, RUNE).setTint(f[0]).setBlendMode(P.ADD).setDepth(d - 2).setScale(0.2, 0.09).setAlpha(1);
  sc.tweens.add({ targets: seal, scaleX: 0.95 * power, scaleY: 0.95 * power * 0.45, rotation: 1.4, alpha: 0, duration: 650, ease: 'Cubic.easeOut', onComplete: () => seal.destroy() });
  // 🌊 two shock rings, crimson then violet
  [[f[0], 0, 64], [f[1] ?? f[0], 140, 84]].forEach(([col, delay, r]) => {
    const gr = sc.add.graphics().setDepth(d - 1).setBlendMode(P.ADD), st = { r: 6 };
    sc.tweens.add({ targets: st, r: r * power, delay, duration: 480, ease: 'Cubic.easeOut', onUpdate: tw => { gr.clear(); gr.lineStyle(5 * (1 - tw.progress) + 1, col, 0.9 * (1 - tw.progress)); gr.strokeEllipse(x, y + 6, st.r * 2, st.r * 0.9); }, onComplete: () => gr.destroy() });
  });
  // 🟣 a violet pillar of light and a dark core
  const pil = sc.add.image(x, y + 6, DOT).setOrigin(0.5, 1).setBlendMode(P.ADD).setDepth(d + 1).setTint(f[1] ?? def.glow).setScale(0.9 * power, 0.3).setAlpha(0.95);
  sc.tweens.add({ targets: pil, scaleY: 5.5 * power, scaleX: 0.2, alpha: 0, duration: 620, ease: 'Quad.easeOut', onComplete: () => pil.destroy() });
  const dark = sc.add.particles(x, y, DOT, {   // 🌫 a ring of black smoke rolling out along the ground
    speed: { min: 40, max: 90 * power }, angle: { min: 0, max: 360 }, lifespan: { min: 600, max: 1000 }, scaleX: { start: 0.5, end: 1.6 }, scaleY: { start: 0.3, end: 0.9 },
    alpha: { start: 0.55, end: 0 }, tint: def.smoke, emitting: false,
  }).setDepth(d - 3);
  dark.explode(Math.round(10 * power));
  sc.time.delayedCall(1200, () => dark.destroy());
  if (power >= 1.2) sc.cameras.main.flash(90, 120, 10, 50, false);   // (a crimson blink on the finishers)
}
