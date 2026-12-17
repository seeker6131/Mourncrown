// 🚀 Draw only what the camera can see (director 29 Nov: "lighten the players' phones, keep the frame rate, lose nothing").
// On a phone the camera shows ~6% of a map, yet Phaser batches every object every frame (the village: ~1,100). Static map
// objects are registered once; a cheap check a few times a second hides the ones far outside the view and shows them again
// before they come in (a margin round the view). The game's own setVisible calls keep working: they are remembered and
// applied when the object is back in view, so nothing that should show is ever lost.
import Phaser from 'phaser';

type Obj = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | Phaser.GameObjects.Text;
type Culled = Obj & { __cw?: boolean; __cut?: boolean; __setV?: (v: boolean) => Obj };

export class Culler {
  private list: Culled[] = []; private next = 0;
  /** how far outside the view (world px) things still count as seen */
  constructor(private margin = 96, private every = 120) {}
  /** take over the visibility of these objects (moving ones are fine: their bounds are read each check) */
  add(o: Culled) {
    if (o.__setV || o.scrollFactorX !== 1 || o.scrollFactorY !== 1 || o.parentContainer) return;
    const orig = o.setVisible.bind(o) as (v: boolean) => Obj;
    o.__cw = o.visible; o.__setV = orig;
    o.setVisible = ((v: boolean) => { o.__cw = v; if (!o.__cut) orig(v); return o; }) as never;
    this.list.push(o);
  }
  update(cam: Phaser.Cameras.Scene2D.Camera, time: number) {
    if (time < this.next) return; this.next = time + this.every;
    const v = cam.worldView, m = this.margin, x0 = v.x - m, x1 = v.right + m, y0 = v.y - m, y1 = v.bottom + m;
    let dead = 0;
    for (const o of this.list) {
      if (!o.scene) { dead++; continue; }
      const w = o.displayWidth, h = o.displayHeight, l = o.x - w * o.originX, t = o.y - h * o.originY;
      const seen = l < x1 && l + w > x0 && t < y1 && t + h > y0;
      if (seen) { if (o.__cut) { o.__cut = false; o.__setV!(o.__cw ?? true); } }
      else if (!o.__cut) { o.__cut = true; o.__setV!(false); }
    }
    if (dead > 50) this.list = this.list.filter(o => o.scene);
  }
  /** everything back as the game wants it (before the scene is reused) */
  clear() { for (const o of this.list) if (o.scene && o.__cut) { o.__cut = false; o.__setV!(o.__cw ?? true); } this.list = []; }
}
