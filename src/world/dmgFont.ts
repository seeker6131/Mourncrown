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
