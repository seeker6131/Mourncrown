// 🎯 The round skill button's frame (director 22 Nov: "beautiful, round only, none alike — every form of every class").
// Each class has its own metal: wood (villager), silver-blue (sword), bronze-green (archer), violet (mage), gold (tank);
// the 5th form gets a double gold ring with small stars. A soft glow in the class colour breathes while the skill is ready.
import Phaser from 'phaser';

export interface RingLook { metal: number; dark: number; light: number; glow: number; f5: boolean }
const LOOK: Record<string, Omit<RingLook, 'f5'>> = {
  v: { metal: 0x9a7448, dark: 0x3a2610, light: 0xe0c090, glow: 0xd8b070 },
  s: { metal: 0xa8b8d8, dark: 0x28304a, light: 0xf0f6ff, glow: 0x9ad8ff },
  a: { metal: 0xb88a48, dark: 0x2a3a18, light: 0xd8f0a0, glow: 0x7aff6a },
  m: { metal: 0x9a6ad8, dark: 0x24123e, light: 0xe8d0ff, glow: 0xc08aff },
  t: { metal: 0xe0b040, dark: 0x4a3008, light: 0xfff0b0, glow: 0xffd060 },
  n: { metal: 0x6a5a78, dark: 0x140a1a, light: 0xd8c0e8, glow: 0xff4a6a },   // assassin: dark steel, crimson glow
};
/** the look of a skill's frame, from its id (`s4_judgment` → sword, form 4) */
export function ringLook(id: string): RingLook { const l = LOOK[id[0]] ?? LOOK.v; return { ...l, f5: id[1] === '5' }; }

/** draw the frame round a button of radius R (centre 0,0) */
export function drawRing(g: Phaser.GameObjects.Graphics, R: number, L: RingLook) {
  g.clear();
  g.fillStyle(0x07050a, 0.88).fillCircle(0, 0, R + 1);                       // the dark disc under the picture
  const w = Math.max(2, R * 0.16);
  g.lineStyle(w + 2, L.dark, 1).strokeCircle(0, 0, R + w / 2);               // outline
  g.lineStyle(w, L.metal, 1).strokeCircle(0, 0, R + w / 2);                  // the metal band
  g.lineStyle(Math.max(1, w * 0.35), L.light, 0.9).beginPath().arc(0, 0, R + w / 2, Math.PI * 1.05, Math.PI * 1.6).strokePath();   // light on the top-left
  g.lineStyle(Math.max(1, w * 0.3), L.dark, 0.6).beginPath().arc(0, 0, R + w / 2, Math.PI * 0.1, Math.PI * 0.6).strokePath();      // shade bottom-right
  for (let i = 0; i < 4; i++) {                                               // four small studs
    const a = -Math.PI / 2 + i * Math.PI / 2, x = Math.cos(a) * (R + w / 2), y = Math.sin(a) * (R + w / 2);
    g.fillStyle(L.dark, 1).fillCircle(x, y, w * 0.55); g.fillStyle(L.light, 1).fillCircle(x - w * 0.12, y - w * 0.12, w * 0.32);
  }
  if (L.f5) {                                                                 // ✨ form 5: a thin gold outer ring with stars
    const r2 = R + w + w * 0.7;
    g.lineStyle(Math.max(1, w * 0.45), 0xffe08a, 1).strokeCircle(0, 0, r2);
    for (let i = 0; i < 4; i++) { const a = -Math.PI / 4 + i * Math.PI / 2; star(g, Math.cos(a) * r2, Math.sin(a) * r2, w * 0.9, 0xfff6c8); }
  }
}
function star(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, c: number) {
  const p: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, q = i % 2 ? r * 0.4 : r; p.push(new Phaser.Math.Vector2(x + Math.cos(a) * q, y + Math.sin(a) * q)); }
  g.fillStyle(c, 1).fillPoints(p, true);
}
