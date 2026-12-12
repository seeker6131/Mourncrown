// 🪽 Wings on a hero (data/wings.ts): the sheet from tools/build_wings.py (5 directions x 4 flap poses; the west side is
// the east side mirrored), drawn behind the body (facing the viewer / the side) or in front of it (seen from behind),
// flapping faster while moving. Legend: the wings only. SL: a thin glow and a few sparks. Limited (the best looking):
// a strong glow plus its own effect — storm: lightning along the wings + blue sparks · cosmos: twinkling stars drifting
// round the hero · fallen: black and white feathers falling, a pale halo. Used for the hero and for other players.
import Phaser from 'phaser';
import { WING_BY_ID, type WingDef } from '../data/wings';
import { gfx } from '../core/uiOptions';

const URL = import.meta.glob('../assets/td/wings/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
import META_ from '../assets/td/wings/wings.json';
interface Meta { cw: number; ch: number; w: number; frames: number; dirs: string[]; a: Record<string, { front: boolean; mid: [number, number][] }> }
const META = META_ as unknown as Record<string, Meta>;
const NOTES = URL['../assets/td/wings/notes.webp'], NOTE_K = 0.75;   // (a banknote picture 14 px → ~10 px on a hero)
const url = (id: string) => Object.entries(URL).find(([p]) => p.endsWith(`/${id}.webp`))?.[1];
/** game direction (0 = south … clockwise to 7 = south-west) → sheet row, mirrored? */
const ROW: [string, boolean][] = [['s', false], ['se', false], ['e', false], ['ne', false], ['n', false], ['ne', true], ['e', true], ['se', true]];

function ensure(sc: Phaser.Scene, id: string, done: () => void) {
  const key = 'wing_' + id, m = META[id], u = url(id);
  if (sc.textures.exists(key)) { done(); return; }
  if (!m || !u) return;
  sc.load.spritesheet(key, u, { frameWidth: m.cw, frameHeight: m.ch }); sc.load.once(`filecomplete-spritesheet-${key}`, done); if (!sc.load.isLoading()) sc.load.start();
}
/** tiny particle pictures (made once): a dot, a star, a feather */
function px(sc: Phaser.Scene) {
  const mk = (k: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => { if (sc.textures.exists(k)) return; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); sc.textures.addCanvas(k, cv); };
  mk('wpx_dot', 2, 2, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 2, 2); });
  mk('wpx_star', 5, 5, c => { c.fillStyle = '#fff'; c.fillRect(2, 0, 1, 5); c.fillRect(0, 2, 5, 1); c.globalAlpha = 0.6; c.fillRect(1, 1, 3, 3); });
  mk('wpx_feather', 3, 6, c => { c.fillStyle = '#fff'; c.fillRect(1, 0, 1, 6); c.fillRect(0, 1, 3, 3); c.globalAlpha = 0.5; c.fillRect(0, 4, 3, 1); });
}

/** wings on a rider: a little smaller than on foot (they sit over the animal) */
export const WING_RIDE_K = 0.9;
export class WingView {
  sp?: Phaser.GameObjects.Sprite; glow?: Phaser.FX.Glow; em?: Phaser.GameObjects.Particles.ParticleEmitter; em2?: Phaser.GameObjects.Particles.ParticleEmitter;
  bolt?: Phaser.GameObjects.Graphics; cash?: Phaser.GameObjects.Particles.ParticleEmitter; cashT = 0; halo?: Phaser.GameObjects.Image; def: WingDef; dead = false; seed = Math.random() * 1000; boltT = 0; boltEnd = 0;
  constructor(public sc: Phaser.Scene, public id: string, private effects = true) {
    this.def = WING_BY_ID[id];
    ensure(sc, id, () => { if (!this.dead) this.make(); });
  }
  private make() {
    const sc = this.sc, d = this.def;
    this.sp = sc.add.sprite(0, 0, 'wing_' + this.id, 0);
    if (!this.effects || gfx.low || d.fx === 'none') return;
    px(sc);
    const strong = d.tier === 'X' || !!d.box;
    if (this.sp.preFX) this.glow = this.sp.preFX.addGlow(d.col, strong ? 2.2 : 1.1, 0, false, 0.1, strong ? 6 : 3);
    if (d.fx === 'thin') {   // SL: a few sparks drifting up from the wings
      this.em = sc.add.particles(0, 0, 'wpx_dot', { speedY: { min: -18, max: -8 }, speedX: { min: -6, max: 6 }, lifespan: 900, alpha: { start: 0.8, end: 0 }, scale: { start: 1, end: 0.3 }, tint: [d.col, d.col2], frequency: 260, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-16, -12, 32, 18) } as never });
    } else if (d.fx === 'storm') {   // lightning running along the wings, blue sparks
      this.bolt = sc.add.graphics();
      this.em = sc.add.particles(0, 0, 'wpx_dot', { speed: { min: 10, max: 30 }, lifespan: 500, alpha: { start: 1, end: 0 }, tint: [d.col2, 0xffffff, d.col], frequency: 90, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-22, -16, 44, 26) } as never });
    } else if (d.fx === 'cosmos') {   // twinkling stars drifting round the hero, a soft nebula behind
      this.halo = sc.add.image(0, 0, 'td_glow').setTint(d.col).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35);
      this.em = sc.add.particles(0, 0, 'wpx_star', { speed: { min: 2, max: 10 }, lifespan: 1600, alpha: { start: 0, end: 1, ease: 'Sine.easeInOut' }, scale: { start: 0.4, end: 1 }, tint: [0xffffff, d.col2, 0xc8b8ff], frequency: 140, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-26, -22, 52, 34) } as never });
      this.em.addParticleProcessor?.({ update: (p: Phaser.GameObjects.Particles.Particle) => { p.alpha = Math.min(1, Math.sin(Math.PI * (1 - p.lifeCurrent / p.life)) * 1.2); } } as never);
    } else if (d.fx === 'naga') {   // 🎁 naga: an emerald-gold glow behind, gold and emerald sparkles coiling up, a gold ring of dots
      this.halo = sc.add.image(0, 0, 'td_glow').setTint(d.col).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.45);
      this.em = sc.add.particles(0, 0, 'wpx_star', { speedY: { min: -26, max: -12 }, speedX: { min: -12, max: 12 }, lifespan: 1300, alpha: { start: 1, end: 0 }, scale: { start: 0.9, end: 0.3 }, tint: [d.col, d.col2, 0xffffff], frequency: 70, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-26, -18, 52, 28) } as never });
      this.em2 = sc.add.particles(0, 0, 'wpx_dot', { speed: { min: 4, max: 14 }, lifespan: 900, alpha: { start: 0.9, end: 0 }, tint: d.col2, frequency: 110, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'edge', source: new Phaser.Geom.Ellipse(0, -4, 56, 34), quantity: 24 } as never });
    } else if (d.fx === 'garuda') {   // 🎁 garuda: a blazing red-gold glow, flames licking up off the wings, gold embers
      this.halo = sc.add.image(0, 0, 'td_glow').setTint(d.col).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
      this.em = sc.add.particles(0, 0, 'wpx_dot', { speedY: { min: -40, max: -18 }, speedX: { min: -8, max: 8 }, lifespan: 700, alpha: { start: 1, end: 0 }, scale: { start: 2.2, end: 0.4 }, tint: [0xffffff, d.col2, d.col, 0xff2a10], frequency: 35, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-28, -14, 56, 22) } as never });
      this.em2 = sc.add.particles(0, 0, 'wpx_star', { speedY: { min: -20, max: -6 }, speedX: { min: -16, max: 16 }, lifespan: 1400, alpha: { start: 1, end: 0 }, scale: { start: 0.8, end: 0.2 }, tint: d.col2, frequency: 160, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-30, -20, 60, 30) } as never });
    } else if (d.fx === 'cash') {   // 🛍 12.12 lanterns: a warm glow, gold sparks, banknote scraps flying off the wing tips and fluttering down to the ground
      this.halo = sc.add.image(0, 0, 'td_glow').setTint(d.col).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.4).setScale(1.3, 0.8);
      this.em = sc.add.particles(0, 0, 'wpx_star', { speedY: { min: -22, max: -8 }, speedX: { min: -14, max: 14 }, lifespan: 1100, alpha: { start: 1, end: 0 }, scale: { start: 0.8, end: 0.2 }, tint: [d.col2, 0xffffff, 0xff6a3a], frequency: 120, blendMode: Phaser.BlendModes.ADD, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-40, -16, 80, 22) } as never });
      const notes = () => { if (this.dead) return;   // (🖼 PixelLab banknotes, director 8 Dec: "generate it, so it looks real" — red, violet, green)
      this.cash = sc.add.particles(0, 0, 'wpx_notes', { lifespan: 2800, emitting: false, frame: [0, 1, 2] });   // (world space: the notes stay where they land)
      this.cash.addParticleProcessor({ active: true, update: (p: Phaser.GameObjects.Particles.Particle, delta: number) => {
        const q = p as Phaser.GameObjects.Particles.Particle & { __g: number; __ph: number; __l?: boolean }, age = p.life - p.lifeCurrent, step = delta / 1000;
        if (!q.__l && p.y < q.__g) {   // (fluttering: a slow fall, swaying, flipping over and back)
          p.velocityY = Math.min(26, p.velocityY + 45 * step); p.velocityX *= 0.985; p.x += Math.sin(age / 170 + q.__ph) * 0.35;
          p.scaleX = Math.cos(age / 120 + q.__ph) * NOTE_K; p.scaleY = NOTE_K; p.angle = Math.sin(age / 260 + q.__ph) * 40; p.alpha = Math.min(1, age / 120);
        } else {   // (on the ground: lies flat, then fades)
          if (!q.__l) { q.__l = true; p.y = q.__g; p.angle = Math.round(p.angle / 30) * 30; }
          p.velocityX = p.velocityY = 0; p.scaleX = NOTE_K; p.scaleY = NOTE_K * 0.6; p.alpha = Math.min(1, p.lifeCurrent / 700);
        }
      } } as never); };
      if (sc.textures.exists('wpx_notes')) notes(); else { sc.load.spritesheet('wpx_notes', NOTES, { frameWidth: 16, frameHeight: 16 }); sc.load.once('filecomplete-spritesheet-wpx_notes', notes); if (!sc.load.isLoading()) sc.load.start(); }
    } else if (d.fx === 'fallen') {   // black and white feathers drifting down, a pale halo over the head
      this.halo = sc.add.image(0, 0, 'td_glow').setTint(0xfff8e0).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.3).setScale(0.5, 0.25);
      this.em = sc.add.particles(0, 0, 'wpx_feather', { speedY: { min: 6, max: 14 }, speedX: { min: -10, max: 10 }, rotate: { min: -40, max: 40 }, lifespan: 1800, alpha: { start: 0.95, end: 0 }, tint: 0xffffff, frequency: 300, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-22, -18, 18, 20) } as never });
      this.em2 = sc.add.particles(0, 0, 'wpx_feather', { speedY: { min: 6, max: 14 }, speedX: { min: -10, max: 10 }, rotate: { min: -40, max: 40 }, lifespan: 1800, alpha: { start: 0.95, end: 0 }, tint: 0x2a2030, frequency: 300, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(4, -18, 18, 20) } as never });
    }
  }
  /** 🪽 on a mount (director 27 Nov): on the rider's back — the rider sprite stands at the hips (the seat), so the wings sit a
   *  little above it; layered between the animal's body and the rider (seen from behind: over the rider, under the rump band) */
  ride(r: { rider: Phaser.GameObjects.Sprite; back: Phaser.GameObjects.Sprite }, body: number, dir: number, moving: boolean, time: number, visible: boolean) {
    const hips = r.rider.y, base = r.back.depth + 0.3;   // (the rider's depth: the mount's back layer is 0.3 under it)
    this.update(r.rider.x, hips + body * 0.45, 0, body * WING_RIDE_K, dir, moving, time, visible && r.rider.visible, base);
  }
  /** x, feet = where the hero stands; lift = how high it floats; body = the hero's height (px); dir 0-7; moving flaps faster;
   *  at = the depth to layer round (a rider: its own depth, not its feet's) */
  update(x: number, feet: number, lift: number, body: number, dir: number, moving: boolean, time: number, visible: boolean, at?: number) {
    const sp = this.sp, m = META[this.id]; if (!sp || !m) return;
    const [row, mir] = ROW[((dir % 8) + 8) % 8], ri = m.dirs.indexOf(row), info = m.a[row];
    const f = Math.floor((time + this.seed) / (moving ? 120 : 230)) % m.frames, mid = info.mid[f];
    const sc = (body * 1.25 * (this.def.wide ?? 1)) / m.w, y = feet - lift - body * 0.58;
    sp.setFrame(ri * m.frames + f).setScale(mir ? -sc : sc, sc).setOrigin(mid[0] / m.cw, mid[1] / m.ch)
      .setPosition(Math.round(x), Math.round(y)).setDepth(at !== undefined ? at + (info.front ? 0.15 : -0.15) : feet + (info.front ? 0.6 : -0.6)).setVisible(visible);
    if (this.glow) { const big = this.def.box || this.def.tier === 'X'; this.glow.outerStrength = (this.def.box ? 2.6 : big ? 2 : 1) + Math.sin((time + this.seed) / 260) * (big ? 0.9 : 0.3); }
    const ex = Math.round(x), ey = Math.round(y), dep = at !== undefined ? at + 0.4 : feet + 1;
    this.em?.setPosition(ex, ey).setDepth(dep).setVisible(visible); if (this.em) this.em.emitting = visible;
    this.em2?.setPosition(ex, ey).setDepth(dep).setVisible(visible); if (this.em2) this.em2.emitting = visible;
    if (this.halo) {
      if (this.def.fx === 'fallen') this.halo.setPosition(ex, feet - lift - body - 2).setDepth(dep);
      else this.halo.setPosition(ex, ey).setDepth(at !== undefined ? at - 0.25 : feet - 1).setScale(0.9 + Math.sin(time / 500) * 0.08);
      this.halo.setVisible(visible);
    }
    if (this.cash) {   // 🛍 a banknote off a wing tip every ~0.2 s (two while moving), falling to the hero's feet
      this.cash.setDepth(dep);
      if (visible && time > this.cashT) {
        this.cashT = time + (moving ? 110 : 200);
        const side = Math.random() < 0.5 ? -1 : 1, hw = body * 0.62 * (this.def.wide ?? 1);
        const p = this.cash.emitParticleAt(ex + side * hw * (0.55 + Math.random() * 0.45), ey - 4 + Math.random() * 8) as (Phaser.GameObjects.Particles.Particle & { __g: number; __ph: number; __l?: boolean }) | undefined;
        if (p) { p.__g = feet - lift + Math.random() * 8 - 2; p.__ph = Math.random() * 6.3; p.__l = false; p.velocityX = side * (10 + Math.random() * 22); p.velocityY = -(6 + Math.random() * 14); }
      }
    }
    if (this.bolt) {   // storm: a zig-zag bolt along one wing every 0.6-1.6 s, flickering twice
      if (time > this.boltT) { this.boltT = time + 600 + Math.random() * 1000; this.boltEnd = time + 200; }
      this.bolt.clear().setDepth(dep);
      if (visible && time < this.boltEnd && Math.floor((this.boltEnd - time) / 50) % 2 === 0) {
        const side = Math.random() < 0.5 ? -1 : 1, w = body * 0.6;
        let bx = ex + side * 3, by = ey - 4; this.bolt.lineStyle(1, 0xe8ffff, 1).beginPath().moveTo(bx, by);
        for (let i = 0; i < 4; i++) { bx += side * (w / 4); by += (Math.random() - 0.3) * 6; this.bolt.lineTo(bx, by); }
        this.bolt.strokePath().lineStyle(3, this.def.col2, 0.3).strokePath();
      }
    }
  }
  destroy() { this.dead = true; this.sp?.destroy(); this.em?.destroy(); this.em2?.destroy(); this.bolt?.destroy(); this.halo?.destroy(); this.cash?.destroy(); }
}
/** lift a hero sprite off the ground without moving it (its position stays the feet: depth, collision, shadow unchanged) */
export function liftSprite(sp: Phaser.GameObjects.Sprite, lift: number) {
  const s = sp as Phaser.GameObjects.Sprite & { __oy?: number; __base?: number };
  if (s.__oy === undefined || Math.abs(sp.originY - s.__oy) > 1e-6) s.__base = sp.originY;   // (a new animation set its own origin)
  const oy = (s.__base ?? sp.originY) + (sp.displayHeight ? lift / sp.displayHeight : 0);
  if (Math.abs(oy - sp.originY) > 1e-6) sp.setOrigin(sp.originX, oy);
  s.__oy = sp.originY;
}
/** load every wing sheet into a scene (the slot machine's reels, the bag); done() once all are in */
export function ensureAllWings(sc: Phaser.Scene, ids: string[], done: () => void) {
  let left = ids.filter(id => !sc.textures.exists('wing_' + id)).length;
  if (!left) { done(); return; }
  for (const id of ids) if (!sc.textures.exists('wing_' + id)) ensure(sc, id, () => { if (--left === 0) done(); });
}
/** the wing's first picture (facing the viewer, wings open) */
export const WING_ICON_FRAME = 0;
