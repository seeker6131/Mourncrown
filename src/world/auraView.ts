// 💫 Fashion auras (tools/gen_auras.py): three layers so the hero stays clear and the aura has depth —
//   ground  a flat seal under the feet (glowing light, drawn under the hero)
//   back    flames / light rising behind the hero, the middle left open
//   front   a few small sparkles in front (code), fading fast
// Others standing on top of the hero see it softer; low graphics keep only the ground seal.
import Phaser from 'phaser';
import { fx2, hasFx2 } from './fx2';

export interface AuraDef { id: string; name: string; col: number; col2: number }
export const AURAS: Record<string, AuraDef> = {
  phoenix: { id: 'phoenix', name: 'เพลิงหงส์ทอง', col: 0xffc83a, col2: 0xff6a1a },
};
function spark(sc: Phaser.Scene) {
  if (sc.textures.exists('aura_spark')) return;
  const c = document.createElement('canvas'); c.width = 5; c.height = 5; const k = c.getContext('2d')!;
  k.fillStyle = '#fff'; k.fillRect(2, 0, 1, 5); k.fillRect(0, 2, 5, 1); k.globalAlpha = 0.5; k.fillRect(1, 1, 3, 3);
  sc.textures.addCanvas('aura_spark', c);
}
export class AuraView {
  ground?: Phaser.GameObjects.Sprite | null; back?: Phaser.GameObjects.Sprite | null; front?: Phaser.GameObjects.Particles.ParticleEmitter;
  constructor(public sc: Phaser.Scene, public id: string, low = false) {
    const d = AURAS[id]; if (!d) return;
    if (hasFx2(`fxa_${id}_ground`)) this.ground = fx2(sc, `fxa_${id}_ground`, 0, 0, 0)?.setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6) ?? null;
    if (low) return;
    if (hasFx2(`fxa_${id}_back`)) { this.back = fx2(sc, `fxa_${id}_back`, 0, 0, 0)?.setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.95) ?? null; this.back?.setOrigin(0.5, 0.97); }
    spark(sc);
    this.front = sc.add.particles(0, 0, 'aura_spark', { speedY: { min: -30, max: -14 }, speedX: { min: -6, max: 6 }, lifespan: 700, alpha: { start: 0.9, end: 0 }, scale: { start: 0.8, end: 0.2 },
      tint: [0xffffff, d.col, d.col2], frequency: 140, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'edge', source: new Phaser.Geom.Ellipse(0, 0, 30, 14), quantity: 20 } as never });
  }
  /** x, feet = where the hero stands; body = the hero's height (px); dim = someone stands on top of this hero */
  update(x: number, feet: number, body: number, visible: boolean, dim = false) {
    const a = dim ? 0.45 : 1, w = Math.max(24, body * 1.35);
    this.ground?.setPosition(Math.round(x), Math.round(feet + 1)).setScale(w / 124).setDepth(feet - 3).setVisible(visible).setAlpha(0.6 * a);
    this.back?.setOrigin(0.5, 0.97).setPosition(Math.round(x), Math.round(feet + 2)).setScale((body * 1.55) / 124).setDepth(feet - 0.5).setVisible(visible).setAlpha(0.95 * a);
    if (this.front) { this.front.setPosition(Math.round(x), Math.round(feet - body * 0.25)).setDepth(feet + 0.5).setVisible(visible); this.front.emitting = visible && !dim; }
  }
  destroy() { this.ground?.destroy(); this.back?.destroy(); this.front?.destroy(); }
}
