// 🦊 The spirit fox (season pass 1, premium row Lv20 — systems/seasonPass.ts): a small white fox with blue spirit fire
// that trots behind its owner on the ground, walks in all 8 directions and sits still facing the same way when the owner
// stops. Looks only (no speed, no help in fights). Goes with wings or a mount (it walks at the feet). Used for the hero and
// for other players who have it out. Art: art-source/pixellab/season1/pet_fox.zip → tools/build_pet_fox.py.
import Phaser from 'phaser';
import foxUrl from '../assets/td/pet_fox.webp?url';
import snakeUrl from '../assets/td/pet_snake.webp?url';
import fairyUrl from '../assets/td/pet_fairy.webp?url';
import squidUrl from '../assets/td/pet_squid.webp?url';
/** 🐍 the ground pets that use this walker: the season fox, the OBT gift snake (the same sheet layout) */
export type GroundPet = 'fox' | 'snake' | 'fairy' | 'squid';   // (🧚 the fairy uses the same walker, flying a little above the ground)
const SHEET: Record<GroundPet, { key: string; url: string; scale: number; fps: number }> = { fox: { key: 'pet_fox', url: foxUrl, scale: 0.5, fps: 14 }, snake: { key: 'pet_snake', url: snakeUrl, scale: 0.46, fps: 11 }, fairy: { key: 'pet_fairy', url: fairyUrl, scale: 0.56, fps: 12 },
  squid: { key: 'pet_squid', url: squidUrl, scale: 0.5, fps: 9 } };   // (🐙 the team shop's baby squid, director 11 Dec: floats like the fairy)

export const FOX_KEY = 'pet_fox';
const FS = 64;
/** load the fox sheet once and make its walk animations (the sprite appears when it is ready) */
export function ensureFox(sc: Phaser.Scene, done: () => void = () => undefined, kind: GroundPet = 'fox') {
  const S = SHEET[kind];
  const mk = () => {
    for (let d = 0; d < 8; d++) if (!sc.anims.exists(`${kind}_w${d}`)) sc.anims.create({ key: `${kind}_w${d}`, frames: sc.anims.generateFrameNumbers(S.key, { start: d * 10 + 1, end: d * 10 + 9 }), frameRate: S.fps, repeat: -1 });
    done();
  };
  if (sc.textures.exists(S.key)) { mk(); return; }
  sc.load.spritesheet(S.key, S.url, { frameWidth: FS, frameHeight: FS }); sc.load.once(`filecomplete-spritesheet-${S.key}`, mk); if (!sc.load.isLoading()) sc.load.start();
}
export const SNAKE_KEY = SHEET.snake.key;
export const FAIRY_KEY = SHEET.fairy.key;
export const SQUID_KEY = SHEET.squid.key;
/** screen direction (0 = south … clockwise, the game's order) of a move */
const dirOf = (dx: number, dy: number) => (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8;

/** an errand: run to a spot, pick something up (it rides in the fox's mouth), bring it back to the owner */
export interface FoxJob { x: number; y: number; pick: () => Phaser.GameObjects.Components.Transform | undefined; back: () => void; cancel?: () => void; carry?: Phaser.GameObjects.Components.Transform; going: boolean; t0: number }

export class FoxPet {
  sp?: Phaser.GameObjects.Sprite; sh: Phaser.GameObjects.Ellipse; wisp?: Phaser.GameObjects.Particles.ParticleEmitter;
  x: number; y: number; d = 0; dead = false; side = Math.random() < 0.5 ? -1 : 1;
  job?: FoxJob; mark?: Phaser.GameObjects.Text; markT = 0;
  /** free for an errand */
  get idle() { return !this.job && !!this.sp; }
  /** send it on an errand (false = busy) */
  errand(x: number, y: number, pick: FoxJob['pick'], back: () => void, cancel?: () => void) {
    if (!this.idle) return false;
    this.job = { x, y, pick, back, cancel, going: true, t0: this.sc.time.now }; return true;
  }
  /** a little "!" over its head and a hop (👃 it smelled something) */
  yip(text = '!') {
    this.mark?.destroy();
    this.mark = this.sc.add.text(this.x, this.y - 30, text, { fontFamily: 'sans-serif', fontSize: '11px', fontStyle: 'bold', color: '#ffe27a', stroke: '#1a1430', strokeThickness: 3, resolution: 6 }).setOrigin(0.5);
    this.markT = this.sc.time.now + 1800;
  }
  constructor(public sc: Phaser.Scene, x: number, y: number, fancy = true, public kind: GroundPet = 'fox') {
    this.x = x; this.y = y;
    if (kind === 'fairy') this.side = 1; else if (kind === 'squid') this.side = -1;   // (both out: one each side)
    this.sh = sc.add.ellipse(x, y, 16, 5, 0x000000, 0.22);
    ensureFox(sc, () => {
      if (this.dead) return;
      this.sp = sc.add.sprite(x, y, SHEET[kind].key, 0).setOrigin(0.5, 0.84).setScale(SHEET[kind].scale);
      if (fancy && (kind === 'fairy' || kind === 'squid') && sc.textures.exists('fx_dot')) this.wisp = sc.add.particles(0, 0, 'fx_dot', { speedY: { min: 4, max: 12 }, speedX: { min: -5, max: 5 }, lifespan: 600, alpha: { start: 0.8, end: 0 }, scale: { start: 0.2, end: 0 }, tint: [0x8af0e0, 0xfff2b0], frequency: 140, blendMode: 'ADD' });   // (🧚 a little starlight falling from its wings)
      if (fancy && kind === 'fox' && sc.textures.exists('fx_dot')) this.wisp = sc.add.particles(0, 0, 'fx_dot', { speedY: { min: -14, max: -6 }, speedX: { min: -4, max: 4 }, lifespan: 700, alpha: { start: 0.7, end: 0 }, scale: { start: 0.28, end: 0.05 }, tint: [0x8fd8ff, 0xffffff], frequency: 240, blendMode: Phaser.BlendModes.ADD });
    }, kind);
  }
  /** follow the owner: hx, hy = their feet, dir = where they face (0-7, the game's order) */
  update(hx: number, hy: number, dir: number, visible = true) {
    // the spot: a step behind the owner and a little to one side (so it never hides under their feet)
    const a = (dir * Math.PI) / 4, bx = -Math.sin(a), by = -Math.cos(a);   // (dir 0 = south: behind = north)
    let tx = hx + bx * 22 + by * this.side * 10, ty = hy + by * 14 - bx * this.side * 6;
    const j = this.job, now = this.sc.time.now, dt = this.sc.game.loop.delta;
    if (j) {   // 🐾 an errand: there and back at a run
      if (now - j.t0 > 8000) { this.endJob(true); }   // (stuck: give up, the thing stays where it was)
      else {
        if (j.going) { tx = j.x; ty = j.y; } else { tx = hx; ty = hy - 2; }
        const ddx = tx - this.x, ddy = ty - this.y, dd = Math.hypot(ddx, ddy), st = Math.min(dd, 0.2 * dt);
        if (dd > 1) { this.x += (ddx / dd) * st; this.y += (ddy / dd) * st; this.d = dirOf(ddx, ddy); }
        if (j.going && dd < 6) { j.going = false; j.carry = j.pick() as FoxJob['carry']; }
        else if (!j.going && dd < 14) { const b = j.back; this.endJob(false); b(); }
        return this.draw(visible, true);
      }
    }
    const dx = tx - this.x, dy = ty - this.y, dist = Math.hypot(dx, dy);
    if (dist > 260) { this.x = tx; this.y = ty; }   // (a map change / teleport: jump to the owner)
    let moving = false;
    if (dist > 3) {
      const sp = Math.min(dist, Math.max(0.09, dist / 260) * dt * (dist > 40 ? 2.2 : 1.1));   // (runs to catch up, trots when close)
      this.x += (dx / dist) * sp; this.y += (dy / dist) * sp; moving = dist > 6; if (moving) this.d = dirOf(dx, dy);
    } else this.d = dir;
    this.draw(visible, moving);
  }
  private endJob(cancel: boolean) { const j = this.job; this.job = undefined; if (cancel) j?.cancel?.(); }   // (what it carried belongs to whoever sent it: they tidy it in back / cancel)
  private draw(visible: boolean, moving: boolean) {
    if (this.sp && !this.sp.active) { this.sp = undefined; return; }   // (🛡 its sprite went with an old scene: never touch it)
    const x = Math.round(this.x), y = Math.round(this.y), now = this.sc.time.now;
    if (this.job?.carry) this.job.carry.setPosition(x + (this.d >= 1 && this.d <= 3 ? 7 : this.d >= 5 ? -7 : 0), y - 10); if (this.job?.carry && 'setDepth' in this.job.carry) (this.job.carry as unknown as Phaser.GameObjects.Components.Depth).setDepth(y + 1);   // (in its mouth)
    if (this.mark) { if (now > this.markT) { this.mark.destroy(); this.mark = undefined; } else this.mark.setPosition(x, y - 26 - Math.abs(Math.sin(now / 90)) * 4).setDepth(y + 2); }
    this.sh.setPosition(x, y + 1).setDepth(y - 1).setVisible(visible);
    if (!this.sp) return;
    if (this.kind === 'fairy' || this.kind === 'squid') {   // 🧚🐙 flies: above its shadow, bobbing, wings always beating (the 'walk' is its hover loop)
      const fy = y - 16 + Math.round(Math.sin(now / 320) * 3);
      this.sh.setScale(0.6).setAlpha(0.6);
      this.sp.setPosition(x, fy).setDepth(y + 30).setVisible(visible);
      const k = `${this.kind}_w${this.d}`; if (this.sp.anims.currentAnim?.key !== k || !this.sp.anims.isPlaying) this.sp.play(k, true);
      this.wisp?.setPosition(x, fy - 6).setDepth(y + 29).setVisible(visible);
      return;
    }
    this.sp.setPosition(x, y).setDepth(y).setVisible(visible);
    if (moving) { const k = `${this.kind}_w${this.d}`; if (this.sp.anims.currentAnim?.key !== k || !this.sp.anims.isPlaying) this.sp.play(k, true); }
    else { this.sp.anims.stop(); this.sp.setFrame(this.d * 10); }
    this.wisp?.setPosition(x, y - 10).setDepth(y + 0.5).setVisible(visible);
  }
  destroy() { this.dead = true; this.endJob(true); this.mark?.destroy(); this.sp?.destroy(); this.sh.destroy(); this.wisp?.destroy(); }
}
