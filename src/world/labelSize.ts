// Readable world text on small phones (director 11 Dec: unreadable when zoomed out): the world is drawn at a
// low zoom on a small screen, so a 7px name / sign came out ~5 px tall. Every small text made in the world scene is grown
// (setScale) just enough to stay about 10-11 px on the real screen; big screens are untouched (factor 1).
import Phaser from 'phaser';

type T = Phaser.GameObjects.Text;
const MAX_FS = 11;            // only small labels (names, signs, timers); big texts already read fine
const MIN_CSS = 10.5;         // the smallest a label may look on the real screen (CSS px)

export function readableLabels(scene: Phaser.Scene) {
  const add = scene.add as Phaser.GameObjects.GameObjectFactory & { __text0?: Phaser.GameObjects.GameObjectFactory['text'] };
  const orig = (add.__text0 ??= add.text);   // (the scene instance survives a restart: wrap the original only once)
  const live = new Set<T>(); let fresh: T[] = []; let k = 0;
  const zoomOf = () => Math.round(scene.cameras.main.zoom * scene.scale.zoom * 20) / 20;   // (world px → CSS px)
  const factor = (fs: number) => Math.min(2.6, Math.max(1, Math.round(MIN_CSS / (fs * Math.max(0.2, k)) * 8) / 8));   // (each label only as much as it needs)
  const fit = (o: T) => {
    if (!o.active || o.scrollFactorX === 0) { live.delete(o); return; }   // (fixed on the screen = already screen-sized)
    const was = (o.getData('lsK') as number | undefined) ?? 1;
    if (Math.abs(o.scaleX - was) > 0.01 || Math.abs(o.scaleY - was) > 0.01) return;   // (the game animates its scale: leave it)
    const f = factor(o.getData('lsFs') as number); o.setScale(f).setData('lsK', f);
  };
  add.text = function (this: unknown, x: number, y: number, t: string | string[], st?: Phaser.Types.GameObjects.Text.TextStyle) {
    const o = orig.call(add, x, y, t, st) as T;
    const fs = parseFloat(String(st?.fontSize ?? ''));
    if (fs > 0 && fs <= MAX_FS) { o.setData('lsFs', fs); live.add(o); fresh.push(o); o.once('destroy', () => live.delete(o)); }
    return o;
  } as typeof add.text;
  const tick = () => {
    const nk = zoomOf();
    if (nk !== k) { k = nk; live.forEach(fit); fresh = []; return; }
    if (fresh.length) { const f = fresh; fresh = []; f.forEach(fit); }   // (next frame: the maker has set its scroll factor)
  };
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => { scene.events.off('update', tick); live.clear(); fresh = []; });
}
