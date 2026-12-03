// ☰ The dropdown menu (director 3 Dec: "the screen is a mess — put the menus in one Menu button, a dropdown like the big
// games; the buttons used most stay outside"). Opens under the ☰ button: rows by kind, each a medallion icon
// (tools/gen_menu_icons.py → ui_mi_<key>) with its name; a red dot where something waits. Tap outside / ☰ again = close.
import Phaser from 'phaser';
import { tr } from '../core/i18n';
import { sfx } from '../audio/sfx';

export interface DropItem { key: string; label: string; go: () => void; dot?: () => boolean; show?: () => boolean; fb?: string }
export interface DropRow { title: string; items: DropItem[] }

export class MenuDrop {
  c: Phaser.GameObjects.Container | null = null;
  constructor(private sc: Phaser.Scene, private rows: () => DropRow[], private at: () => { x: number; y: number }, private kit: { text: (x: number, y: number, s: string, size: number, col: string, st?: object) => Phaser.GameObjects.Text }) {}
  get open() { return !!this.c; }
  toggle() { if (this.c) this.close(); else this.show(); }
  close() { this.c?.destroy(); this.c = null; }
  show() {
    sfx.click(); this.close();
    const rows = this.rows().map(r => ({ ...r, items: r.items.filter(i => !i.show || i.show()) })).filter(r => r.items.length);
    const IC = 30, GAP = 52, TW = 64, PAD = 8, RH = 50;
    const cols = Math.max(...rows.map(r => r.items.length)), W = TW + cols * GAP + PAD, H = rows.length * RH + PAD * 2 - 6;
    const { x: ax, y: ay } = this.at(), vw = this.sc.scale.width / (this.sc.cameras.main.zoom || 1);
    const x0 = Math.max(4, Math.min(ax - W, vw - W - 4)), y0 = ay;
    const c = this.sc.add.container(0, 0).setDepth(100000); this.c = c;
    const shade = this.sc.add.zone(0, 0, 4000, 4000).setOrigin(0).setInteractive(); shade.on('pointerup', () => this.close()); c.add(shade);
    const g = this.sc.add.graphics();
    g.fillStyle(0x0c0f1c, 0.94).fillRoundedRect(x0, y0, W, H, 10).lineStyle(2, 0xc8a040, 1).strokeRoundedRect(x0, y0, W, H, 10).lineStyle(1, 0x5a4420, 1).strokeRoundedRect(x0 + 3, y0 + 3, W - 6, H - 6, 8);
    c.add(g); c.add(this.sc.add.zone(x0, y0, W, H).setOrigin(0).setInteractive());   // (taps on the panel itself never close it)
    rows.forEach((r, ri) => {
      const ry = y0 + PAD + ri * RH;
      if (ri) { const ln = this.sc.add.graphics(); ln.lineStyle(1, 0x3a3020, 1).lineBetween(x0 + 8, ry - 3, x0 + W - 8, ry - 3); c.add(ln); }
      c.add(this.kit.text(x0 + 8, ry + 14, tr(r.title), 9, '#ffd884', { fontStyle: 'bold' }));
      r.items.forEach((it, i) => {
        const cx = x0 + TW + i * GAP + GAP / 2, cy = ry + IC / 2 + 2;
        const key = this.sc.textures.exists('ui_mi_' + it.key) ? 'ui_mi_' + it.key : it.fb && this.sc.textures.exists(it.fb) ? it.fb : 'ui_hud3';
        const im = this.sc.add.image(cx, cy, key); const sc0 = IC / Math.max(im.width, im.height); im.setScale(sc0); c.add(im);
        c.add(this.kit.text(cx, cy + IC / 2 + 1, tr(it.label), 7.5, '#f3e6c4').setOrigin(0.5, 0));
        if (it.dot?.()) c.add(this.sc.add.circle(cx + IC / 2 - 3, cy - IC / 2 + 3, 4.5, 0xd03020).setStrokeStyle(1, 0xffffff));
        const z = this.sc.add.zone(cx, cy + 4, GAP - 2, RH - 4).setInteractive({ useHandCursor: true });
        z.on('pointerdown', () => im.setScale(sc0 * 0.9)); z.on('pointerout', () => im.setScale(sc0));
        z.on('pointerup', () => { im.setScale(sc0); sfx.click(); this.close(); it.go(); });
        c.add(z);
      });
    });
    c.setAlpha(0).setY(-8); this.sc.tweens.add({ targets: c, alpha: 1, y: 0, duration: 140, ease: 'Quad.easeOut' });
  }
}
