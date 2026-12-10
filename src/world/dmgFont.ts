// ⚡ Damage numbers and short floating texts from ONE pre-drawn font picture (director 26 Nov: "smooth, no stutter" — a
// Ryzen 9 + RTX 3060 Ti player saw stutters). Before, every hit made a new Text: a canvas drawn at camera zoom × 3 (≈18× on
// a 1440p screen) and uploaded to the graphics card, twice for a crit — dozens a second with AUTO and area skills. Now the
// glyphs are drawn once (white, black outline) and every number is a BitmapText tinted to its colour: nothing is drawn or
// uploaded per hit. Texts with Thai / emoji still use a normal Text (they are rare).
import Phaser from 'phaser';

export const DMG_FONT = 'mc_dmg';
const S = 44, PAD = 6, LW = 7;
const CHARS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + '✦';
const SET = new Set(CHARS);
/** this text can be drawn with the font picture */
export const fontOk = (t: string) => { for (const c of t) if (!SET.has(c)) return false; return true; };

export function ensureDmgFont(scene: Phaser.Scene) {
  if (scene.cache.bitmapFont.exists(DMG_FONT)) return;
  const font = `900 ${S}px "Arial Black", Impact, "Segoe UI", sans-serif`;
  const probe = document.createElement('canvas').getContext('2d')!; probe.font = font;
  const H = Math.ceil(S * 1.25) + PAD * 2, MAXW = 1024;
  const cells: { c: string; x: number; y: number; w: number; adv: number }[] = [];
  let x = 0, y = 0;
  for (const c of CHARS) {
    const adv = Math.ceil(probe.measureText(c).width), w = adv + PAD * 2;
    if (x + w > MAXW) { x = 0; y += H; }
    cells.push({ c, x, y, w, adv }); x += w;
  }
  const cv = document.createElement('canvas'); cv.width = MAXW; cv.height = y + H;
  const k = cv.getContext('2d')!; k.font = font; k.textBaseline = 'middle'; k.lineJoin = 'round'; k.lineWidth = LW; k.strokeStyle = '#0b0b10'; k.fillStyle = '#ffffff';
  for (const q of cells) { if (q.c === ' ') continue; k.strokeText(q.c, q.x + PAD, q.y + H / 2); k.fillText(q.c, q.x + PAD, q.y + H / 2); }
  const tex = scene.textures.addCanvas(DMG_FONT, cv); tex?.setFilter(Phaser.Textures.FilterMode.LINEAR);   // (smooth when the camera zooms in)
  const chars: Record<number, unknown> = {};
  for (const q of cells) chars[q.c.charCodeAt(0)] = { x: q.x, y: q.y, width: q.w, height: H, centerX: q.w / 2, centerY: H / 2, xOffset: 0, yOffset: 0, xAdvance: q.adv + 1, data: {}, kerning: {},
    u0: q.x / cv.width, v0: q.y / cv.height, u1: (q.x + q.w) / cv.width, v1: (q.y + H) / cv.height };
  scene.cache.bitmapFont.add(DMG_FONT, { data: { font: DMG_FONT, size: S, lineHeight: H, chars }, texture: DMG_FONT, frame: null });
}
const hex = (c: string) => parseInt(c.replace('#', '').slice(0, 6), 16) || 0xffffff;
/** a floating text from the font picture: `size` in world px like the old Text, tinted to `col` */
export function fontText(scene: Phaser.Scene, x: number, y: number, t: string, col: string, size: number) {
  ensureDmgFont(scene);
  return scene.add.bitmapText(x, y, DMG_FONT, t, size * 1.25).setOrigin(0.5).setTint(hex(col));
}

// 🫧 (director 10 Dec: "prettier, cute damage numbers that pop like a bubble") the digits are PixelLab pictures
// (tools/gen_dmgfx.py → tools/import_dmg.py: grey, one height) packed in one strip; numbers become a BitmapText of that strip,
// tinted per hit type — still nothing drawn per hit. Thousands are split by a small gap (the strip has no comma).
import DIG_URL from '../assets/dmg/digits.png';
import DIG from '../assets/dmg/digits.json';
import CRIT_URL from '../assets/dmg/crit.png';
import BURST_URL from '../assets/dmg/burst.png';   // (director 10 Dec: a bold spiky starburst behind every crit number)
export const PIX_FONT = 'mc_dmgpx';
export function preloadPixFont(scene: Phaser.Scene) {
  if (!scene.textures.exists(PIX_FONT)) scene.load.image(PIX_FONT, DIG_URL);
  if (!scene.textures.exists('dmg_crit')) scene.load.image('dmg_crit', CRIT_URL);
  if (!scene.textures.exists('dmg_burst')) scene.load.image('dmg_burst', BURST_URL);
}
function ensurePixFont(scene: Phaser.Scene): boolean {
  if (scene.cache.bitmapFont.exists(PIX_FONT)) return true;
  if (!scene.textures.exists(PIX_FONT)) return false;
  const tex = scene.textures.get(PIX_FONT), src = tex.getSourceImage() as HTMLImageElement, W = src.width, H = DIG.h;
  const chars: Record<number, unknown> = {};
  const add = (code: number, x: number, w: number, adv: number) => { chars[code] = { x, y: 0, width: w, height: H, centerX: w / 2, centerY: H / 2, xOffset: 0, yOffset: 0, xAdvance: adv, data: {}, kerning: {}, u0: x / W, v0: 0, u1: (x + w) / W, v1: 1 }; };
  for (const [c, [x, w]] of Object.entries(DIG.c as unknown as Record<string, [number, number]>)) add(c.charCodeAt(0), x, w, w - 1);
  add(32, 0, 0, 5);   // (space = the gap between thousands)
  scene.cache.bitmapFont.add(PIX_FONT, { data: { font: PIX_FONT, size: H, lineHeight: H, chars }, texture: PIX_FONT, frame: null });
  return true;
}
/** a number in the cute digit pictures (`size` ≈ the old font size); null when the picture is not loaded yet */
export function pixNum(scene: Phaser.Scene, x: number, y: number, n: number, col: string, size: number) {
  if (!ensurePixFont(scene)) return null;
  const t = Math.max(0, Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return scene.add.bitmapText(x, y, PIX_FONT, t, size * 1.25).setOrigin(0.5).setTint(hex(col));
}
