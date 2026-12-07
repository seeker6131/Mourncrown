// ❄ The winter village (director 28 Nov): snow on the ground and on what stands on it, drawn from the green pictures by code —
// the season comes and goes without new ground art. systems/season.ts says when.
type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** the ground canvas: grass → snow (its texture kept as soft blue shadows), stones frosted, water cold and dark */
export function snowGround(ctx: CanvasRenderingContext2D, w: number, h: number, surf: string[]) {
  const id = ctx.getImageData(0, 0, w, h), a = id.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4, s = surf[y * w + x], c: RGB = [a[o], a[o + 1], a[o + 2]], L = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
    let out: RGB;
    if (s === 'water') out = mix(c, [96, 140, 164], 0.45);
    else if (s === 'cobble' || s === 'dirt') out = mix(c, [200, 212, 226], 0.42);
    else if (s === 'bridge') out = mix(c, [210, 220, 232], 0.25);
    else { const v = Math.max(-40, Math.min(30, (L - 44) * 2.2)); out = [176 + v, 190 + v, 210 + v * 0.7]; }   // (snow: 0-1 noise of the grass → its shading)
    a[o] = out[0]; a[o + 1] = out[1]; a[o + 2] = out[2];
  }
  ctx.putImageData(id, 0, 0);
}

const hsh = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** the snow colour for a pixel of brightness L (keeps the picture's own light and shade) */
const snowOf = (L: number): [number, number, number] => { const v = Math.max(-46, Math.min(26, (L - 90) * 0.55)); return [222 + v, 232 + v, 244 + v * 0.6]; };
export type SnowKind = 'tree' | 'roof' | 'low';
/** a snowy copy of a picture: snow lying on every top edge (a cap 2-4 px deep), a dusting on lit leaves; buildings: the roof
 *  (the top part of the picture) under snow. Made once a session, under its own key. */
export function snowTex(scene: Phaser.Scene, src: string, dst: string, kind: SnowKind, roofEnd = 0.5): string {
  if (scene.textures.exists(dst)) return dst;
  if (!scene.textures.exists(src)) return src;
  const fr = scene.textures.getFrame(src), img = fr.source.image as HTMLImageElement | HTMLCanvasElement;
  const w = fr.cutWidth, h = fr.cutHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!; ctx.drawImage(img, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
  const id = ctx.getImageData(0, 0, w, h), a = id.data, al = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= h ? 0 : a[(y * w + x) * 4 + 3];
  let top = h; for (let y = 0; y < h && top === h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 40) { top = y; break; }
  const roofY = top + (h - top) * roofEnd, out = new Uint8ClampedArray(a);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4; if (a[o + 3] < 40) continue;
    const r = a[o], g = a[o + 1], b = a[o + 2], L = r * 0.3 + g * 0.59 + b * 0.11;
    if (L < 26) continue;   // (outlines stay dark)
    const depth = 2 + Math.floor(hsh(x, 7) * 3);
    let open = false; for (let k = 1; k <= depth; k++) if (al(x, y - k) < 40) { open = true; break; }
    let k = 0;
    if (open) k = kind === 'low' ? 0.8 : 0.92;   // the cap on every top edge
    else if (kind === 'roof' && y < roofY) k = 0.82;   // the roof under snow
    else if (kind !== 'tree' && g > r * 1.12 && g > b * 1.05) k = 0.72;   // (grass tufts painted at a lamp's / a sign's foot: under the snow)
    else if (kind === 'tree' && g >= r && hsh(x >> 2, (y + (x & 3)) >> 2) < 0.38 + Math.min(0.3, (L - 30) / 160)) k = 0.78;   // clumps of snow lying on the leaves (more on the lit ones)
    else if (kind === 'tree' && g >= r && hsh(x, y) < 0.14) k = 0.45;
    if (!k) continue;
    const s = snowOf(L);
    out[o] = r + (s[0] - r) * k; out[o + 1] = g + (s[1] - g) * k; out[o + 2] = b + (s[2] - b) * k;
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
  scene.textures.addCanvas(dst, cv);
  return dst;
}
/** which snow a village picture gets (null: none) */
export function snowKindOf(name: string): SnowKind | null {
  if (/^(oak|pine|dead|bush|pp_vil_appletree|stump|reed)/.test(name)) return 'tree';
  if (/^(townhall|house|barn|tavern|tower|forge|kitchen|market|warehouse|quarry|lumber|home|stall|well|smelter)_/.test(name)) return 'roof';
  if (/^(rock|logs|crate|barrel|hay|cart|fence|sign|ore|lamp|pp_vil_)/.test(name)) return 'low';
  return null;
}
