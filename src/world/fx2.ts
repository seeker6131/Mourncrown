// Animated effects made by PixelLab's VFX artist (tools/gen_vfx2.py): spritesheet + JSON per effect in src/assets/td/fx.
// Loaded as atlases; each becomes one animation 'fx2_<key>' (looping effects repeat forever).
import Phaser from 'phaser';

const PNG = import.meta.glob('../assets/td/fx/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const JSON_ = import.meta.glob('../assets/td/fx/*.json', { eager: true, import: 'default' }) as Record<string, FxSheet>;
interface FxSheet { frames: { filename: string; duration: number; frame: { w: number; h: number } }[]; meta: { anchor?: { x: number; y: number } } }
/** effects that loop (the others play once) */
const LOOP = new Set(['fx_asn_mark', 'fx_sup_aura', 'fx_brazier', 'fx_fountain', 'fx_shield', 'fx_build', 'fx_warp2', 'fx_drop_epic', 'fx_drop_legend', 'fx_drop_sl', 'fx_elite_aura', 'fx_bld_fire', 'fx_smoke', 'fx_ruin_fire', 'fx_ring_hero', 'fx_ring_mon', 'fx_boss_aura']);
const name = (p: string) => p.split('/').pop()!.replace(/\.(png|json)$/, '');
const sheets: Record<string, FxSheet> = Object.fromEntries(Object.entries(JSON_).map(([p, j]) => [name(p), j]));

/** effects placed while a scene is being built (they must exist before it shows); everything else loads behind the game */
const FIRST = new Set(['fx_sup_aura', 'fx_warp2', 'fx_ring_hero', 'fx_ring_mon', 'fx_boss_aura', 'fx_brazier', 'fx_fountain', 'fx_elite_aura', 'fx_golden_spawn', 'fx_boss_spawn',
  'fx_bld_fire', 'fx_smoke', 'fx_ruin_fire', 'fx_build', 'fx_hit_sword', 'fx_hit_arrow', 'fx_hit_magic', 'fx_hit_punch', 'fx_hit_holy', 'fx_hit_crit', 'fx_mon_death', 'fx_pop_crit', 'fx_pop_small']);
/** the village (and guild village) shows no monsters at first: only these must be there before it opens */
const VILLAGE = new Set(['fx_sup_aura', 'fx_warp2', 'fx_ring_hero', 'fx_brazier', 'fx_fountain', 'fx_bld_fire', 'fx_smoke', 'fx_ruin_fire', 'fx_build']);
/** first = only the effects a scene needs at once; village = the village's few; later = the rest (call after the scene is up) */
export function preloadFx2(scene: Phaser.Scene, part: 'first' | 'village' | 'later' | 'all' = 'all') {
  for (const [p, url] of Object.entries(PNG)) {
    const k = name(p); if (!sheets[k] || scene.textures.exists('fx2_' + k)) continue;
    if (k.startsWith('fxk_')) continue;   // (💎 a skin's own effects: loaded only for the skin worn — preloadSkinFx)
    if (part === 'first' && !FIRST.has(k)) continue; if (part === 'village' && !VILLAGE.has(k)) continue; if (part === 'later' && FIRST.has(k)) continue;
    scene.load.atlas('fx2_' + k, url, sheets[k] as never);
    scene.load.once(`filecomplete-atlasjson-fx2_${k}`, () => animOf(scene, k));   // (23 Nov: the effects loaded behind the game got no animation when another load was running — level-up, drop pillars, auras never played)
  }
}
/** 💎 the effects of one gacha skin (fxk_<skin>_*), loaded when the hero shows it — about 1 MB a skin, never for everyone */
export function preloadSkinFx(scene: Phaser.Scene, skin: string) {
  let n = 0;
  for (const [p, url] of Object.entries(PNG)) {
    const k = name(p); if (!k.startsWith(`fxk_${skin}_`) || !sheets[k] || scene.textures.exists('fx2_' + k)) continue;
    scene.load.atlas('fx2_' + k, url, sheets[k] as never); scene.load.once(`filecomplete-atlasjson-fx2_${k}`, () => animOf(scene, k)); n++;
  }
  if (n && !scene.load.isLoading()) scene.load.start();
}
/** one effect's animation, once its picture is in */
function animOf(scene: Phaser.Scene, k: string) {
  const j = sheets[k]; if (!j || !scene.textures.exists('fx2_' + k) || scene.anims.exists('fx2_' + k)) return;
  const ms = j.frames.reduce((a, f) => a + (f.duration || 83), 0) / Math.max(1, j.frames.length);
  scene.anims.create({ key: 'fx2_' + k, frames: j.frames.map(f => ({ key: 'fx2_' + k, frame: f.filename })), frameRate: 1000 / ms, repeat: LOOP.has(k) || k.startsWith('fxa_') ? -1 : 0 });
}
export function createFx2Anims(scene: Phaser.Scene) { for (const k of Object.keys(sheets)) animOf(scene, k); }
/** a sprite playing the effect, its anchor (feet / centre from the artist) at (x, y); one-shot effects remove themselves */
export function fx2(scene: Phaser.Scene, key: string, x: number, y: number, depth?: number, scale = 1) {
  const j = sheets[key]; if (j) animOf(scene, key); if (!j || !scene.anims.exists('fx2_' + key)) return null;
  const f = j.frames[0].frame, a = j.meta.anchor ?? { x: f.w / 2, y: f.h / 2 };
  const sp = scene.add.sprite(Math.round(x), Math.round(y), 'fx2_' + key, j.frames[0].filename).setOrigin(a.x / f.w, a.y / f.h).setDepth(depth ?? y).setScale(scale);
  sp.play('fx2_' + key);
  if (!LOOP.has(key) && !key.startsWith('fxa_')) sp.once('animationcomplete', () => sp.destroy());   // (💫 fxa_* = fashion aura layers: loop)
  return sp;
}
export const hasFx2 = (key: string) => !!sheets[key];
/** ✨ (director 3 Dec: "effects see-through, not solid — too stiff") a skill effect made soft: the art itself a little
 *  see-through, a glowing copy on top (light, so the dark outline melts away), and both fade out over the last frames */
export function softFx(scene: Phaser.Scene, sp: Phaser.GameObjects.Sprite | null, low = false) {
  if (!sp) return sp;
  sp.setAlpha(0.72);
  const glow = low ? null : scene.add.sprite(sp.x, sp.y, sp.texture.key, sp.frame.name).setOrigin(sp.originX, sp.originY).setScale(sp.scaleX, sp.scaleY)
    .setFlip(sp.flipX, sp.flipY).setRotation(sp.rotation).setDepth(sp.depth + 0.1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55);
  const n = sp.anims.getTotalFrames(), ms = sp.anims.currentAnim ? sp.anims.currentAnim.duration : n * 50;
  const sync = () => { if (!glow) return; if (!sp.active) { glow.destroy(); scene.events.off('update', sync); return; } glow.setPosition(sp.x, sp.y).setFrame(sp.frame.name).setRotation(sp.rotation).setFlip(sp.flipX, sp.flipY).setAlpha(sp.alpha * 0.76); };
  if (glow) scene.events.on('update', sync);
  scene.tweens.add({ targets: sp, alpha: 0, delay: ms * 0.6, duration: ms * 0.4 });
  return sp;
}
/** 📖 an effect's picture + frames for a DOM window (the skin catalogue plays them on a canvas) */
export const fx2Sheet = (key: string) => { const j = sheets[key], u = Object.entries(PNG).find(([p]) => name(p) === key)?.[1]; return j && u ? { url: u, frames: j.frames.map(f => (f as unknown as { frame: { x: number; y: number; w: number; h: number } }).frame), ms: j.frames.reduce((a, f) => a + (f.duration || 83), 0) / Math.max(1, j.frames.length) } : null; };
/** an effect's frame size (px) */
export const fx2Size = (key: string) => { const f = sheets[key]?.frames[0]?.frame; return f ? { w: f.w, h: f.h } : null; };
