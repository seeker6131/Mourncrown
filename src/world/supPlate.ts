// 👑 The supporter name plate behind a hero's name (src/systems/supporter.ts plateOf). Director (19-22 Nov): small — just a
// frame round the name, the name exactly in its middle, see-through when it covers another hero, never on the battlefield.
// Four generated plates (art-source/pixellab/plates): copper (tiers 1-2), silver (3-4), gold (5-6), the top one with wings
// and a crown (7). A plate stretches to the name: its end caps and middle ornament keep their size, the plain band between
// them stretches (the picture is cut into L / C / R / one plain column F). Drawn at half size.
import Phaser from 'phaser';
import { plateOf } from '../systems/supporter';
import p1 from '../assets/plates/plate1.png';
import p2 from '../assets/plates/plate2.png';
import p3 from '../assets/plates/plate3.png';
import p4 from '../assets/plates/plate4.png';
import p5 from '../assets/plates/plate5.png';
import p6 from '../assets/plates/plate6.png';
import p7 from '../assets/plates/plate7.png';
import p8 from '../assets/plates/plate8.png';

const URL: Record<number, string> = { 1: p1, 2: p2, 3: p3, 4: p4, 5: p5, 6: p6, 7: p7, 8: p8 };   // (5: 🎟 the season 1 pass plate · 6-8: 🌋 world boss ranks 1-3)
/** the cut of each 96x32 picture: end cap width, middle ornament (start, width), a plain column to stretch */
const CUT = { cap: 20, c0: 36, cw: 24, f: 28, h: 32 } as const;
const K0 = 0.5, KG = 0.68;   // (drawn at half size: the plate is ~16 px tall round a 12 px name · 🌋 the world boss grand plates bigger — director: "grand")

/** queue the plate pictures (cheap: 4 small files) */
export function loadPlates(sc: Phaser.Scene) { for (const [n, u] of Object.entries(URL)) if (!sc.textures.exists('plate' + n)) sc.load.image('plate' + n, u); }
function frames(sc: Phaser.Scene, key: string) {
  const t = sc.textures.get(key); if (t.has('L')) return;
  t.add('L', 0, 0, 0, CUT.cap, CUT.h); t.add('R', 0, 96 - CUT.cap, 0, CUT.cap, CUT.h); t.add('C', 0, CUT.c0, 0, CUT.cw, CUT.h); t.add('F', 0, CUT.f, 0, 1, CUT.h);
}

export class SupPlate {
  c: Phaser.GameObjects.Container; look = 0; w = 0; h = 0;
  constructor(private sc: Phaser.Scene) { this.c = sc.add.container(0, 0).setDepth(99989); }
  /** tier 0 = no plate; `faint` = it covers another hero right now */
  update(tag: Phaser.GameObjects.Text, tier: number, faint: boolean, now: number, lookOver = 0) {   // (lookOver: a plate worn instead of the tier's — 5 = the season plate)
    // the name's own box runs from -height to 0 under its anchor (bottom centre): the plate is centred on its middle
    const look = tag.visible ? lookOver || plateOf(tier) : 0, K = look >= 6 ? KG : K0, th = Math.ceil(tag.height), w = Math.max((CUT.cap * 2 + CUT.cw) * K, Math.ceil(tag.width) + (look >= 6 ? 26 : 12));
    if (look !== this.look || w !== this.w || th !== this.h) {
      this.look = look; this.w = w; this.h = th; this.c.removeAll(true);
      const key = 'plate' + look;
      if (look && this.sc.textures.exists(key)) {
        frames(this.sc, key);
        const cap = CUT.cap * K, cw = CUT.cw * K, fill = Math.max(0, (w - cap * 2 - cw) / 2), y = -th / 2;
        const im = (f: string, x: number, sx = K) => this.sc.add.image(x, y, key, f).setOrigin(0, 0.5).setScale(sx, K);
        let x = -w / 2;
        this.c.add(im('L', x)); x += cap;
        if (fill > 0) this.c.add(im('F', x, fill)); x += fill;   // (one plain column stretched to fill)
        this.c.add(im('C', x)); x += cw;
        if (fill > 0) this.c.add(im('F', x, fill)); x += fill;
        this.c.add(im('R', x));
      }
    }
    if (!look) { this.c.setVisible(false); return; }
    const glow = look >= 6 ? 0.1 * Math.sin(now / 260) : look >= 3 ? 0.06 * Math.sin(now / 320) : 0;   // (gold / top plates breathe a little)
    this.c.setVisible(true).setPosition(Math.round(tag.x), Math.round(tag.y)).setAlpha((faint ? 0.35 : 1) * (0.94 + glow));
    tag.setAlpha(faint ? 0.55 : 1);
  }
  destroy() { this.c.destroy(); }
}

/** is the name at (x, y) over another hero (any of these spots) — then the plate goes see-through */
export const plateOver = (x: number, y: number, spots: Iterable<{ x: number; y: number }>, self?: { x: number; y: number }) => {
  for (const p of spots) { if (p === self) continue; if (Math.abs(p.x - x) < 26 && y - p.y > -8 && y - p.y < 46) return true; }
  return false;
};
