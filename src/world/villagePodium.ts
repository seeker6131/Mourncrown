// 🏆 The village podium (director 28 Nov: "the podium in the middle of the main street, in the middle of the village"): on the
// island plaza, this week's top 3 stand on a stone dais in what they wear (world/podiumHero.ts), facing the viewer; the four
// weekly boards take turns. The names come from the server (net/cloud.ts weeklyBoard — the same as the 🏅 window).
import Phaser from 'phaser';
import { loadIdle } from './chars';
import { PodiumHero, keyOf } from './podiumHero';
import { WK_BOARDS } from '../systems/weekly';
import { tr } from '../core/i18n';
import { gfx } from '../core/uiOptions';
import type { PLook } from '../systems/podium';

type Row = { name: string; lv?: number; v: number; look?: PLook };
const COL = [0xffd84a, 0xd8e4f4, 0xe0946a];
/** the three tops, from the dais's foot (x, height) — 1st in the middle */
const TOPS: [number, number][] = [[0, 24], [-54, 16], [54, 10]];
const W = [54, 46, 46];
/** how long one board stays (ms) */
const TURN = 12000;

export class VillagePodium {
  heroes: PodiumHero[] = []; tags: Phaser.GameObjects.Text[] = []; title: Phaser.GameObjects.Text; glows: Phaser.GameObjects.Image[] = [];
  boards: Record<string, Row[]> = {}; idx = -1; turnT = 0; wait = -1;
  constructor(public sc: Phaser.Scene, public x: number, public y: number, block: (x: number, y: number) => void) {
    const g = sc.add.graphics().setDepth(y);
    // the stone dais: three blocks, gold / silver / bronze trim, a number on each front
    TOPS.forEach(([dx, hgt], i) => {
      const w = W[i], x0 = x + dx - w / 2, top = y - hgt, c = COL[i];
      g.fillStyle(0x000000, 0.3).fillEllipse(x + dx, y + 1, w + 10, 7);
      g.fillStyle(0x5a6270, 1).fillRect(x0, top, w, hgt);
      g.fillStyle(0xdde6f0, 1).fillRect(x0, top - 3, w, 4);   // (snow on the top)
      g.fillStyle(c, 1).fillRect(x0, top + 1, w, 1).fillRect(x0, top, 1, hgt).fillRect(x0 + w - 1, top, 1, hgt);
      g.fillStyle(0x3a404a, 1).fillRect(x0 + 2, top + 3, w - 4, hgt - 4);
      sc.add.text(x + dx, top + hgt / 2 + 1, String(i + 1), { fontFamily: 'system-ui, sans-serif', fontSize: '8px', fontStyle: 'bold', color: '#' + c.toString(16).padStart(6, '0'), resolution: 8 }).setOrigin(0.5).setDepth(y + 0.1);
      const L = sc.add.image(x + dx, top - 18, 'td_glow').setTint(c).setBlendMode(Phaser.BlendModes.ADD).setAlpha(i ? 0.25 : 0.4).setScale(i ? 1 : 1.4, i ? 1.4 : 1.9).setDepth(y - 1);
      sc.tweens.add({ targets: L, alpha: i ? 0.38 : 0.62, duration: i ? 1700 : 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); this.glows.push(L);
    });
    for (let j = -14; j <= 2; j += 2) for (let i = -78; i <= 78; i += 2) block(x + i, y + j);
    this.title = sc.add.text(x, y - 86, '', { fontFamily: 'sans-serif', fontSize: '7px', fontStyle: 'bold', color: '#ffe08a', stroke: '#1a1008', strokeThickness: 3, resolution: 8 }).setOrigin(0.5, 1).setDepth(99980);
    this.title.setData('mm', '🏆 แท่นอันดับ').setData('mmAt', [x, y]);
    this.title.setText(`🏆 ${tr('อันดับประจำสัปดาห์')}`);
  }
  /** this week's boards (top 3 each, with looks) */
  setBoards(boards: Record<string, Row[]>) { this.boards = boards; this.idx = -1; this.turnT = 0; }
  private show(i: number) {
    for (const h of this.heroes) h.destroy(); this.heroes = []; this.tags.forEach(t => t.destroy()); this.tags = [];
    const b = WK_BOARDS[i], rows = (this.boards[b.k] ?? []).slice(0, 3);
    this.title.setText(`🏆 ${tr(b.name)}`);
    const keys = rows.map(r => r.look ? keyOf(r.look) : '').filter(k => k && !this.sc.textures.exists(`c_${k}_idle`));
    // (a form not on this device yet: its picture loads first — after whatever the scene is loading now)
    if (keys.length) { if (this.sc.load.isLoading()) this.wait = i; else loadIdle(this.sc, keys, () => { if (this.idx === i && this.sc.sys.isActive()) this.show(i); }); return; }
    rows.forEach((r, k) => {
      if (!r.look) return;
      const [dx, hgt] = TOPS[k], h = new PodiumHero(this.sc, r.look, this.x + dx, this.y - hgt, this.y + 1 + k * 0.01);
      this.heroes.push(h);
      const tg = this.sc.add.text(this.x + dx, h.head() - 3, '', { fontFamily: 'sans-serif', fontSize: '6px', color: '#fff3dc', stroke: '#0b0f0c', strokeThickness: 3, resolution: 8 }).setOrigin(0.5, 1).setDepth(99979);
      tg.setData('noTr', true).setText(`${['🥇', '🥈', '🥉'][k]} ${r.name}`); this.tags.push(tg);   // (a player's name is never translated)
    });
  }
  update(time: number) {
    const has = WK_BOARDS.map((b, i) => (this.boards[b.k] ?? []).some(r => r.look) ? i : -1).filter(i => i >= 0);
    if (this.wait >= 0 && !this.sc.load.isLoading()) { const w = this.wait; this.wait = -1; if (w === this.idx) this.show(w); }
    if (has.length && time > this.turnT) { this.turnT = time + TURN; this.idx = has[(has.indexOf(this.idx) + 1) % has.length]; this.show(this.idx); }
    if (gfx.low && this.heroes.length > 3) return;
    for (const h of this.heroes) h.update(time);
  }
  destroy() { for (const h of this.heroes) h.destroy(); this.tags.forEach(t => t.destroy()); this.title.destroy(); this.glows.forEach(g => g.destroy()); }
}
