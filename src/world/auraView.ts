// 💫 Fashion auras (systems/fashionAura.ts; art tools/gen_auras.py): layers so the hero stays clear and the aura has depth —
//   halo    a soft coloured light behind the body, breathing slowly
//   ground  a flat seal under the feet (glowing light, drawn under the hero), pulsing
//   back    flames / light rising BEHIND the hero, the middle left open
//   motes   the theme's own particles round the body (embers, snow, leaves, sparks, petals) — some behind, some in front,
//           never across the face (they start at the edge of the body, not on it)
//   glints  a few bright stars twinkling on the flames
// Low graphics keep only the ground seal; a hero someone stands on top of shows it softer.
import Phaser from 'phaser';
import { fx2, hasFx2 } from './fx2';

type Mote = 'ember' | 'snow' | 'leaf' | 'spark' | 'petal';
interface Look { col: number; col2: number; life: number[]; mote: Mote; /** more motes (x) */ rate?: number; /** bigger motes (x) */ size?: number; /** the halo's strength */ halo?: number; /** ⚡ dark things (black lightning): the layers drawn as they are, not as light (black vanishes in light mode) */ solid?: boolean; /** the back layer flickers like lightning */ flicker?: boolean; /** the back layer drawn bigger (x) */ big?: number }
const LOOK: Record<string, Look> = {
  phoenix: { col: 0xffc83a, col2: 0xff6a1a, life: [0xffffff, 0xffe27a, 0xffa030, 0xc83a10], mote: 'ember' },
  frost: { col: 0x8fd8ff, col2: 0xdff6ff, life: [0xffffff, 0xd8f4ff, 0x8fd8ff, 0x5a9adf], mote: 'snow' },
  forest: { col: 0x5adf7a, col2: 0xc8ff8a, life: [0xf0ffd0, 0xa8ff7a, 0x4ad86a, 0x1f8a4a], mote: 'leaf' },
  storm: { col: 0xb06aff, col2: 0x7ad8ff, life: [0xffffff, 0xd8b8ff, 0xa06aff, 0x5a3adf], mote: 'spark', flicker: true, halo: 0.3 },
  xmas: { col: 0xffd86a, col2: 0xff5a5a, life: [0xffffff, 0xffffff, 0xff6a6a, 0x5adf7a, 0xffd86a], mote: 'snow', rate: 1.1, halo: 0.3 },   // 🎄 (director 27 Nov) snow with red / green / gold twinkles
  darkbolt: { col: 0x6a2aa8, col2: 0xd05aff, life: [0xffffff, 0xe0a0ff, 0xa040ff, 0x5a1a8a], mote: 'spark', flicker: true, halo: 0.22, solid: true },   // ⚡ (director 7 Dec) the egg event's black-purple lightning (drawn as it is: black would vanish as light)
  blossom: { col: 0xff8ac8, col2: 0xffd8ec, life: [0xffffff, 0xffd8ec, 0xff9ad0, 0xd85aa0], mote: 'petal', rate: 2.6, size: 1.45, halo: 0.36, big: 1.25 },
};
/** little particle pictures, drawn once */
function tex(sc: Phaser.Scene) {
  const mk = (k: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { if (sc.textures.exists(k)) return; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); sc.textures.addCanvas(k, cv); };
  mk('fa_ember', 4, 4, c => { c.fillStyle = '#fff'; c.fillRect(1, 0, 2, 4); c.fillRect(0, 1, 4, 2); });
  mk('fa_glint', 9, 9, c => { c.fillStyle = '#fff'; c.fillRect(4, 0, 1, 9); c.fillRect(0, 4, 9, 1); c.globalAlpha = 0.6; c.fillRect(3, 3, 3, 3); c.globalAlpha = 0.35; c.fillRect(2, 2, 5, 5); });
  mk('fa_snow', 7, 7, c => { c.fillStyle = '#fff'; c.fillRect(3, 0, 1, 7); c.fillRect(0, 3, 7, 1); c.fillRect(1, 1, 1, 1); c.fillRect(5, 1, 1, 1); c.fillRect(1, 5, 1, 1); c.fillRect(5, 5, 1, 1); });
  mk('fa_leaf', 6, 4, c => { c.fillStyle = '#fff'; c.fillRect(1, 1, 4, 2); c.fillRect(0, 2, 1, 1); c.fillRect(5, 1, 1, 1); c.globalAlpha = 0.5; c.fillRect(2, 0, 2, 1); c.fillRect(2, 3, 2, 1); });
  mk('fa_spark', 2, 7, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 2, 7); });
  mk('fa_petal', 5, 4, c => { c.fillStyle = '#fff'; c.fillRect(1, 0, 3, 4); c.fillRect(0, 1, 5, 2); c.globalAlpha = 0.5; c.fillRect(2, 1, 1, 2); });
  mk('fa_halo', 64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.45, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
}
type Em = Phaser.GameObjects.Particles.ParticleEmitter;
export class AuraView {
  ground?: Phaser.GameObjects.Sprite | null; back?: Phaser.GameObjects.Sprite | null; halo?: Phaser.GameObjects.Image;
  behind?: Em; front?: Em; glint?: Em; seed = Math.random() * 1000; look?: Look; flick = 1; flickT = 0;
  constructor(public sc: Phaser.Scene, public id: string, public low = false) {
    const L = LOOK[id]; if (!L) return;
    if (hasFx2(`fxa_${id}_ground`)) this.ground = fx2(sc, `fxa_${id}_ground`, 0, 0, 0)?.setBlendMode(L.solid ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD) ?? null;
    if (low) return;
    tex(sc);
    this.halo = sc.add.image(0, 0, 'fa_halo').setTint(L.col).setBlendMode(Phaser.BlendModes.ADD);
    if (hasFx2(`fxa_${id}_back`)) this.back = fx2(sc, `fxa_${id}_back`, 0, 0, 0)?.setBlendMode(L.solid ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD) ?? null;
    const zone = (w: number, h: number, q: number) => ({ type: 'edge', source: new Phaser.Geom.Ellipse(0, 0, w, h), quantity: q }) as never;
    const base = { blendMode: Phaser.BlendModes.ADD, color: L.life, colorEase: 'quad.out' };
    // the theme's motes: how each one moves
    const M: Record<Mote, Phaser.Types.GameObjects.Particles.ParticleEmitterConfig> = {
      ember: { ...base, speedY: { min: -34, max: -16 }, speedX: { min: -8, max: 8 }, accelerationY: -18, lifespan: { min: 600, max: 1100 }, scale: { start: 0.6, end: 0.15 }, alpha: { start: 1, end: 0 } },
      snow: { ...base, speedY: { min: -6, max: 10 }, speedX: { min: -10, max: 10 }, lifespan: { min: 1200, max: 1800 }, scale: { start: 0.45, end: 0.2 }, alpha: { start: 0.95, end: 0 }, rotate: { min: 0, max: 360 } },
      leaf: { ...base, speedY: { min: -26, max: -10 }, speedX: { min: -14, max: 14 }, lifespan: { min: 1000, max: 1500 }, scale: { start: 0.65, end: 0.35 }, alpha: { start: 0.95, end: 0 }, rotate: { start: 0, end: 540 } },
      spark: { ...base, speed: { min: 30, max: 70 }, lifespan: { min: 120, max: 260 }, scaleX: 0.5, scaleY: { start: 0.7, end: 0.15 }, alpha: { start: 1, end: 0 }, rotate: { min: 0, max: 360 } },
      petal: { ...base, speedY: { min: -20, max: -6 }, speedX: { min: -16, max: 16 }, lifespan: { min: 1300, max: 1900 }, scale: { start: 0.65, end: 0.4 }, alpha: { start: 0.95, end: 0 }, rotate: { start: 0, end: 360 } },
    };
    const key = `fa_${L.mote}`, f = (L.mote === 'spark' ? 70 : L.mote === 'ember' ? 55 : 95) / (L.rate ?? 1), z = L.size ?? 1;
    const sized = (c: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) => z === 1 ? c : { ...c, scale: { start: ((c.scale as { start: number }).start) * z, end: ((c.scale as { end: number }).end) * z } };
    this.look = L;
    this.behind = sc.add.particles(0, 0, key, { ...sized(M[L.mote]), frequency: f * 1.6, emitZone: zone(38, 44, 26) });   // (round the body, behind it)
    this.front = sc.add.particles(0, 0, key, { ...sized(M[L.mote]), frequency: f * 2.6, emitZone: zone(44, 12, 20) });    // (low, in front of the legs — never on the face)
    this.glint = sc.add.particles(0, 0, 'fa_glint', { blendMode: Phaser.BlendModes.ADD, tint: [0xffffff, L.col2], lifespan: 420, frequency: 260, scale: { start: 0.15, end: 0.7, ease: 'sine.out' }, alpha: { start: 1, end: 0, ease: 'quad.in' },
      emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-24, -48, 48, 30) } as never });
  }
  /** x, feet = where the hero stands; body = the hero's height (px); dir 0-7 (0 = facing the viewer); dim = someone stands on top of this hero */
  update(x: number, feet: number, body: number, dir: number, visible: boolean, time: number, dim = false) {
    // (director 23 Nov) the wing-like flames sit on the hero's back: facing away (north-east, north, north-west) the back is
    // toward the viewer, so they are drawn IN FRONT of the hero — like the wings — and behind when the hero faces us
    const away = [3, 4, 5].includes(((dir % 8) + 8) % 8);
    if (this.look?.flicker && time > this.flickT) { this.flickT = time + 40 + Math.random() * 90; this.flick = Math.random() < 0.18 ? 1.6 : 0.75 + Math.random() * 0.35; }   // (⚡ lightning: flashes now and then)
    const a = dim ? 0.45 : 1, w = Math.max(26, body * 1.4), pulse = Math.sin((time + this.seed) / 420), X = Math.round(x), F = Math.round(feet);
    this.ground?.setPosition(X, F + 1).setScale(w / (this.ground.frame.width || 124)).setDepth(feet - 3).setVisible(visible).setAlpha((0.62 + pulse * 0.1) * a);
    this.halo?.setPosition(X, F - body * 0.45).setScale(body / 40, body / 30).setDepth(feet - 0.7).setVisible(visible).setAlpha(((this.look?.halo ?? 0.22) + pulse * 0.06) * a);
    this.back?.setOrigin(0.5, 0.97).setPosition(X, F + 2).setScale((body * 1.55 * (this.look?.big ?? 1)) / (this.back.frame.height || 124)).setDepth(away ? feet + 0.55 : feet - 0.5).setVisible(visible).setAlpha(0.95 * a * this.flick);   // (each frame carries its own pivot: put the base back at the feet)
    for (const [em, dy, dep] of [[this.behind, -body * 0.5, feet - 0.6], [this.front, -2, feet + 0.5], [this.glint, -body * 0.15, feet - 0.4]] as [Em | undefined, number, number][]) {
      if (!em) continue; em.setPosition(X, F + dy).setDepth(dep).setVisible(visible);   // (never scaled: a scaled emitter grows its sparks too) em.emitting = visible && !dim;
    }
  }
  /** (the shop's preview) the layers in drawing order, facing the viewer: under the hero, then over it */
  layers() { const ok = <T>(l: (T | null | undefined)[]) => l.filter(Boolean) as T[]; return { under: ok<Phaser.GameObjects.GameObject>([this.ground, this.halo, this.behind, this.glint, this.back]), over: ok<Phaser.GameObjects.GameObject>([this.front]) }; }
  /** made before its pictures had loaded (they load behind the game): the caller makes it again once they are in */
  stale() { return !this.ground && this.sc.anims.exists(`fx2_fxa_${this.id}_ground`); }
  destroy() { this.ground?.destroy(); this.back?.destroy(); this.halo?.destroy(); this.behind?.destroy(); this.front?.destroy(); this.glint?.destroy(); }
}
