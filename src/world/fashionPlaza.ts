// 👑 The fashion thrones (director 29 Nov): a plaza just south of the spawn where the three heroes with the richest wardrobe
// (systems/fashion.ts, scored by the server) stand before gold / silver / bronze thrones in what they wear, their rarest pet
// beside them; their rarest mounts line the red carpet as an honour guard. All pictures are PixelLab (art-source/pixellab/plaza).
import Phaser from 'phaser';
import { loadIdle } from './chars';
import { PodiumHero, keyOf } from './podiumHero';
import { loadMountIdle, mountFoot } from './mount';
import { FoxPet } from './petFox';
import { StormCloud } from './petCloud';
import { MOUNTS, type MountId } from '../data/mounts';
import { tr } from '../core/i18n';
import { gfx } from '../core/uiOptions';
import type { PLook } from '../systems/podium';

export type FRow = { name: string; v: number; look?: PLook; mounts?: string[]; pet?: string };
export type FGuard = { id: string; owner: string };
const COL = [0xffd84a, 0xd8e4f4, 0xe0946a];
const THRONE = ['plz_throne_gold', 'plz_throne_silver', 'plz_throne_bronze'];
/** the thrones' size (1st bigger: its back shows over the hero's head) */
const TS = [1.2, 1, 1];

/** the four lamps of a plaza (the same spots on both plazas: they match across the river) */
export const plazaLamps = (x: number, y: number, rx: number, ry: number): [number, number][] => [[x - rx + 10, y + 22], [x + rx - 10, y + 22], [x - rx * 0.7, y + ry * 0.68], [x + rx * 0.7, y + ry * 0.68]];
/** one PixelLab lamp with its warm glow (blocks its post) */
export function plazaLamp(sc: Phaser.Scene, X: number, Y: number, block: (x: number, y: number) => void) {
  if (!sc.textures.exists('plz_lamp')) return [];
  const o = sc.add.image(Math.round(X), Math.round(Y), 'plz_lamp').setOrigin(0.5, 1).setScale(0.7).setDepth(Y);
  const g = sc.add.image(X, Y - 38, 'td_glow').setTint(0xffe8a0).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55).setScale(0.6).setDepth(99990);
  for (let i = -3; i <= 3; i++) block(X + i, Y);
  return [o, g];
}

/** one PixelLab decoration standing on its foot (treasure, pots); blocks its base */
export function plazaProp(sc: Phaser.Scene, key: string, X: number, Y: number, scale: number, block: (x: number, y: number) => void) {
  if (!sc.textures.exists(key)) return [];
  const o = sc.add.image(Math.round(X), Math.round(Y), key).setOrigin(0.5, 1).setScale(scale).setDepth(Y);
  const w = o.displayWidth * 0.4; for (let i = -w; i <= w; i += 2) block(X + i, Y - 1);
  return [o];
}

export class FashionPlaza {
  heroes: PodiumHero[] = []; tags: Phaser.GameObjects.Text[] = []; pets: { p: FoxPet | StormCloud; x: number; y: number; h?: PodiumHero }[] = []; guard: Phaser.GameObjects.GameObject[] = [];
  keep: Phaser.GameObjects.GameObject[] = []; rows: FRow[] = []; dead = false;
  /** the three thrones' feet (1st in the middle, set back a little) */
  tx: number[]; ty: number[];
  /** x, y = the middle of the plaza; rx, ry = its size */
  constructor(public sc: Phaser.Scene, public x: number, public y: number, public rx: number, public ry: number, block: (x: number, y: number) => void) {
    const row = y - 46;
    this.tx = [x, x - 66, x + 66]; this.ty = [row - 6, row, row];
    const img = (k: string, X: number, Y: number, s: number, d: number) => { if (!sc.textures.exists(k)) return undefined; const o = sc.add.image(Math.round(X), Math.round(Y), k).setOrigin(0.5, 1).setScale(s).setDepth(d); this.keep.push(o); return o; };
    // the red carpet from the plaza's front edge up to the 1st throne
    if (sc.textures.exists('plz_carpet')) { const H = sc.textures.get('plz_carpet').getSourceImage().height; for (let cy = row + 2; cy < y + ry - 8; cy += H) { const o = sc.add.image(x, cy, 'plz_carpet').setOrigin(0.5, 0).setDepth(1.3); o.setCrop(0, 0, 24, Math.min(H, y + ry - 8 - cy)); this.keep.push(o); } }
    // thrones + a soft glow of their metal behind each
    this.tx.forEach((X, k) => {
      const Y = this.ty[k], t = img(THRONE[k], X, Y, TS[k], Y - 30);
      const L = sc.add.image(X, Y - 42 * TS[k], 'td_glow').setTint(COL[k]).setBlendMode(Phaser.BlendModes.ADD).setAlpha(k ? 0.25 : 0.4).setScale(k ? 1.2 : 1.6, k ? 1.6 : 2).setDepth(Y - 31);
      sc.tweens.add({ targets: L, alpha: k ? 0.4 : 0.65, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); this.keep.push(L);
      const w = (t ? t.displayWidth : 60) * 0.42; for (let j = -12; j <= 0; j += 2) for (let i = -w; i <= w; i += 2) block(X + i, Y + j);
    });
    // lamps at the four corners, flower pots at the carpet's start
    for (const [X, Y] of plazaLamps(x, y, rx, ry)) this.keep.push(...plazaLamp(sc, X, Y, block));
    // 💰 treasure at the thrones' feet: chests by the 1st, gold by the outer two
    for (const [k, X, Y, sc2] of [['plz_chest_open', x - 34, row + 16, 0.6], ['plz_chest_closed', x + 34, row + 16, 0.6], ['plz_gold_pile', x - 96, row + 14, 0.55], ['plz_gold_bars', x + 96, row + 14, 0.55]] as [string, number, number, number][]) this.keep.push(...plazaProp(sc, k, X, Y, sc2, block));
    for (const s of [-1, 1]) { const X = x + s * 22, Y = y + ry - 4; if (img('plz_flowerpot', X, Y, 0.7, Y)) for (let i = -6; i <= 6; i += 2) block(X + i, Y - 1); }
    const title = sc.add.text(x, row - 128, `👑 ${tr('บัลลังก์แฟชั่น')}`, { fontFamily: 'sans-serif', fontSize: '8px', fontStyle: 'bold', color: '#ffd84a', stroke: '#2a0a1a', strokeThickness: 3, resolution: 8 }).setOrigin(0.5, 1).setDepth(99980);
    title.setData('mm', '👑 บัลลังก์แฟชั่น').setData('mmAt', [x, y]); this.keep.push(title);
  }
  /** the server's top 3 (net/cloud.ts fashionBoard) and the honour guard */
  set(rows: FRow[], guard: FGuard[]) {
    if (this.dead) return;
    this.rows = rows.slice(0, 3);
    const keys = this.rows.map(r => r.look ? keyOf(r.look) : '').filter(k => k && !this.sc.textures.exists(`c_${k}_idle`));
    const mounts = gfx.low ? [] : guard.map(g => g.id as MountId).filter(id => MOUNTS[id]);
    let n = 2; const go = () => { if (--n === 0 && !this.dead && this.sc.sys.isActive()) this.show(guard); };
    if (keys.length) loadIdle(this.sc, keys, go); else go();
    loadMountIdle(this.sc, mounts, go);
  }
  private clear() { for (const h of this.heroes) h.destroy(); this.heroes = []; this.tags.forEach(t => t.destroy()); this.tags = []; this.pets.forEach(p => p.p.destroy()); this.pets = []; this.guard.forEach(g => g.destroy()); this.guard = []; }
  private show(guard: FGuard[]) {
    this.clear();
    const sc = this.sc, txt = (X: number, Y: number, s: string, st: Phaser.Types.GameObjects.Text.TextStyle, oy = 1, noTr = false) => {
      const t = sc.add.text(Math.round(X), Math.round(Y), '', { fontFamily: 'sans-serif', resolution: 8, ...st }).setOrigin(0.5, oy); if (noTr) t.setData('noTr', true); t.setText(s); this.tags.push(t); return t; };
    this.rows.forEach((r, k) => {
      if (!r.look) return;
      const X = this.tx[k], Y = this.ty[k], h = new PodiumHero(sc, r.look, X, Y - 6 * TS[k], Y + 0.5);
      this.heroes.push(h);
      txt(X, h.head() - (r.pet === 'cloud' && !gfx.low ? 30 : 4), `${['🥇', '🥈', '🥉'][k]} ${r.name}`, { fontSize: '6px', color: k ? '#fff3dc' : '#ffd84a', stroke: '#0b0f0c', strokeThickness: 3 }, 1, true).setDepth(99979);
      txt(X, Y + 3, `✨ ${r.v.toLocaleString('en-US')}`, { fontSize: '5.5px', fontStyle: 'bold', color: '#ffe08a', backgroundColor: '#2a1a10dd', padding: { x: 2, y: 1 } }, 0).setDepth(Y + 5);
      if (gfx.low || !r.pet) return;
      const px = X + (k === 2 ? -20 : 20), py = Y + 2;
      if (r.pet === 'cloud') this.pets.push({ p: new StormCloud(sc, X, h.head()), x: X, y: h.y, h });
      else if (r.pet === 'fox' || r.pet === 'snake') this.pets.push({ p: new FoxPet(sc, px, py, true, r.pet), x: px, y: py });
    });
    // 🐎 the honour guard: up to 4 real mounts of the top 3, facing the viewer, two on each side of the carpet
    const SPOT = [[-38, 22], [38, 22], [-46, 66], [46, 66]];
    guard.slice(0, 4).forEach((g, i) => {
      const def = MOUNTS[g.id as MountId], key = def ? `m_${def.key}_idle` : ''; if (!def || !sc.textures.exists(key)) return;
      const X = this.x + SPOT[i][0], Y = this.y + SPOT[i][1];
      const s = sc.add.sprite(X, Y, key, 0).setOrigin(0.5, mountFoot(g.id as MountId)).setScale(def.scale * 0.62).setDepth(Y);
      if (sc.anims.exists(`m_${def.key}_idlea_0`)) s.play(`m_${def.key}_idlea_0`);
      this.guard.push(s);
      const t = sc.add.text(X, Y + 3, '', { fontFamily: 'sans-serif', fontSize: '4.5px', color: '#ffe8b0', backgroundColor: '#00000088', padding: { x: 2, y: 1 }, resolution: 8 }).setOrigin(0.5, 0).setDepth(Y + 1);
      t.setData('noTr', true).setText(`${tr(def.name)} · ${g.owner}`); this.guard.push(t);
    });
  }
  update(time: number) {
    if (this.dead) return;
    for (const h of this.heroes) h.update(time);
    for (const { p, x, y, h } of this.pets) { if (p instanceof StormCloud) p.update(x, y, 0, time, true, h ? h.head() : y - 30); else p.update(x, y, 0, true); }
  }
  destroy() { this.dead = true; this.clear(); this.keep.forEach(o => o.destroy()); this.keep = []; }
}
