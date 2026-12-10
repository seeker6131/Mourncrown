// PixelLab characters (heroes, monsters, NPCs) for the top-down world, driven by src/assets/td/chars.json
// (written by tools/import_chars.py). Every character has an idle sheet (one frame per direction) and
// animation sheets (rows = directions, cols = frames). Missing directions fall back to the nearest one.
import Phaser from 'phaser';
import manifest from '../assets/td/chars.json';

export const DIRS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'];
interface AnimInfo { fs: number; n: number; dirs: string[]; foot: number; hit?: number }
interface CharInfo { dirs: string[]; idleFs: number; idleFoot: number; anims: Record<string, AnimInfo> }
export const CH = manifest as unknown as Record<string, CharInfo>;
const FILES = import.meta.glob('../assets/td/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const url = (name: string) => FILES[`../assets/td/${name}.webp`];

/** Load character sheets — only `keys` when given (each scene loads what it shows), skipping ones already loaded. */
export function preloadChars(scene: Phaser.Scene, keys?: string[]) {
  for (const [k, c] of Object.entries(CH)) {
    if (keys && !keys.includes(k)) continue;
    if (!scene.textures.exists(`c_${k}_idle`)) scene.load.spritesheet(`c_${k}_idle`, url(`${k}_idle`), { frameWidth: c.idleFs, frameHeight: c.idleFs });
    for (const [a, i] of Object.entries(c.anims)) if (url(`${k}_${a}`) && !scene.textures.exists(`c_${k}_${a}`)) scene.load.spritesheet(`c_${k}_${a}`, url(`${k}_${a}`), { frameWidth: i.fs, frameHeight: i.fs });
  }
}

const RATE: Record<string, number> = { walk: 10, attack: 18, special: 12, die: 10, chop: 14, mine: 14, hunt: 16 };
/** bosses swing slower: a heavy wind-up and a strike you can see (director: the attack must read, not blink) */
export const rateOf = (k: string, a: string) => k.startsWith('bs') && a === 'attack' ? 9 : RATE[a] ?? 10;
/** how long one play of an animation takes (ms) */
export const animMs = (k: string, a: string) => { const i = CH[k]?.anims[a]; return i ? Math.round(i.n * 1000 / rateOf(k, a)) : 0; };
export function createCharAnims(scene: Phaser.Scene) {
  for (const [k, c] of Object.entries(CH)) for (const [a, i] of Object.entries(c.anims)) {
    if (!scene.textures.exists(`c_${k}_${a}`)) continue;
    i.dirs.forEach((d, r) => {
      const key = `c_${k}_${a}_${d}`;
      if (!scene.anims.exists(key)) scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(`c_${k}_${a}`, { start: r * i.n, end: r * i.n + i.n - 1 }), frameRate: rateOf(k, a), repeat: a === 'walk' ? -1 : 0 });
    });
  }
}

/** nearest available direction to dir index (0 = south, clockwise via east) */
function near(dirs: string[], d: number) {
  for (let k = 0; k < 8; k++) for (const s of [d + k, d - k]) { const n = DIRS[(s % 8 + 8) % 8]; if (dirs.includes(n)) return n; }
  return dirs[0];
}
export const hasAnim = (k: string, a: string) => !!CH[k]?.anims[a];
/** ms from the start of an attack / work animation to the frame where the weapon lands (found by tools/import_chars.py) */
export function hitMs(k: string, a: string, fallback: number) {
  const h = CH[k]?.anims[a]?.hit;
  return h ? Math.round(h * 1000 / rateOf(k, a)) : fallback;
}
/** how far above the feet the top of the head is, in sprite pixels (top opaque row of the front-facing idle frame, cached per form) */
const HEAD = new Map<string, number>();
export function headH(sc: Phaser.Scene, k: string): number {
  const hit = HEAD.get(k); if (hit !== undefined) return hit;
  const c = CH[k]; if (!c || !sc.textures.exists(`c_${k}_idle`)) return 34;
  try {
    const tex = sc.textures.get(`c_${k}_idle`), fr = tex.get(Math.max(0, c.dirs.indexOf('south'))), src = tex.getSourceImage() as HTMLImageElement;
    const cv = document.createElement('canvas'); cv.width = fr.cutWidth; cv.height = fr.cutHeight; const x = cv.getContext('2d', { willReadFrequently: true })!;
    x.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
    const p = x.getImageData(0, 0, cv.width, cv.height).data; let top = -1;
    outer: for (let y = 0; y < cv.height; y++) for (let i = 0; i < cv.width; i++) if (p[(y * cv.width + i) * 4 + 3] > 60) { top = y; break outer; }
    const h = top < 0 ? 34 : Math.max(8, c.idleFoot - top); HEAD.set(k, h); return h;
  } catch { return 34; }
}
export function setIdle(sp: Phaser.GameObjects.Sprite, k: string, d: number) {
  const c = CH[k]; sp.anims.stop();
  if (!c || !sp.scene?.textures.exists(`c_${k}_idle`)) return;   // (not loaded yet: keep what it shows)
  sp.setTexture(`c_${k}_idle`, c.dirs.indexOf(near(c.dirs, d))).setOrigin(0.5, c.idleFoot / c.idleFs);
}
export function playAnim(sp: Phaser.GameObjects.Sprite, k: string, a: string, d: number, ignoreIfPlaying = true) {
  const i = CH[k]?.anims[a]; if (!i) return false;
  const key = `c_${k}_${a}_${near(i.dirs, d)}`;
  // (player report 27 Nov: a roaming boss showed as a black box with a green line) its idle picture was in but this move's
  //  sheet still loading — no missing-texture box: keep the current picture until the sheet and its animation are there
  if (!sp.scene?.textures.exists(`c_${k}_${a}`) || !sp.scene.anims.exists(key)) return false;
  if (sp.texture.key !== `c_${k}_${a}`) sp.setTexture(`c_${k}_${a}`);
  sp.setOrigin(0.5, i.foot / i.fs).play(key, ignoreIfPlaying);
  return true;
}

/** PixelLab character per class line and form tier (0 = villager) */
export const FORM_KEYS: Record<string, string[]> = {
  novice: ['hero'], sword: ['hero', 'hr1', 'hr2', 'hr3', 'hr13'], archer: ['hero', 'hr4', 'hr5', 'hr6', 'hr14'],
  mage: ['hero', 'hr7', 'hr8', 'hr9', 'hr15'], cleric: ['hero', 'hr10', 'hr11', 'hr12', 'hr16'], assassin: ['hero', 'hr17', 'hr18', 'hr19', 'hr20'],   // (form 5 = tier 4, the god-like set — director 19 Nov; not reachable until its level / skills are set)
};
export function formKeyOf(cls: string, tier: number, look?: 'm' | 'f') {
  if (look === 'f' && (FORM_KEYS[cls]?.[tier] ?? 'hero') === 'hero' && CH.heroF) return 'heroF';
  const k = FORM_KEYS[cls]?.[tier] ?? 'hero';
  return CH[k] ? k : 'hero';
}

/** idle sheets only (for portraits / previews); returns true when something had to be loaded */
export function loadIdle(scene: Phaser.Scene, keys: string[], done: () => void) {
  let n = 0;
  for (const k of keys) { const c = CH[k]; if (!c || scene.textures.exists(`c_${k}_idle`)) continue; scene.load.spritesheet(`c_${k}_idle`, url(`${k}_idle`), { frameWidth: c.idleFs, frameHeight: c.idleFs }); n++; }
  if (n) { scene.load.once('complete', done); scene.load.start(); }
  return n > 0;
}

/** the class a picture belongs to (a form or a gacha skin) — for the sound of another hero's swing */
export function clsOfForm(f: string) { if (f.startsWith('sk_')) return ({ s: 'sword', a: 'archer', m: 'mage', t: 'cleric', n: 'assassin' } as Record<string, string>)[f[3]] ?? ''; for (const [c, l] of Object.entries(FORM_KEYS)) if (l.includes(f)) return c; return ''; }
