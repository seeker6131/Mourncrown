// 🕳 The daily dungeon as a cave (director 27 Nov): one winding tunnel from the way in to the boss's hall, black rock all
// round it. Walk on, a wave of monsters waits further down the tunnel, each stronger than the last; at the very end the
// land's boss and two guards. Pure geometry here (the scene draws it, the combat spawns along it) — no Phaser.

export interface CavePt { x: number; y: number; s: number }
export interface Cave {
  pts: CavePt[];
  /** tunnel length (px along the middle) */
  L: number;
  /** the boss's hall at the end */
  hall: { x: number; y: number; rx: number; ry: number };
  /** half the tunnel's width at s */
  half(s: number): number;
  /** how far (x, y) is outside the floor (signed: 0 or less = on it, -20 = 20 px in from the wall) */
  off(x: number, y: number): number;
  /** the nearest point of the middle line: its s and how far away */
  near(x: number, y: number): { s: number; d: number };
  /** the middle line at s, and the way across it (unit normal) */
  at(s: number): { x: number; y: number; nx: number; ny: number };
}

/** a smooth line through the waypoints (Catmull-Rom), points about `step` px apart */
function spline(wp: [number, number][], step: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < wp.length - 1; i++) {
    const p0 = wp[Math.max(0, i - 1)], p1 = wp[i], p2 = wp[i + 1], p3 = wp[Math.min(wp.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(wp[wp.length - 1]);
  return out;
}

export const CAVE_CELL = 8;

/** the tunnel for a map of W x H (seed: the land — each land's cave bends its own way) */
export function makeCaveGeo(W: number, H: number, seed: number): Cave {
  const y1 = H * 0.16, y2 = H * 0.5, y3 = H * 0.84, j = (k: number) => Math.sin(seed * 1.7 + k * 2.3) * 26;
  // three long halls joined at the ends (a snake), the boss's hall at the end of the last one
  const wp: [number, number][] = [
    [24, y1], [W * 0.3, y1 + j(1)], [W * 0.6, y1 - j(2)], [W - 150, y1 + j(3)], [W - 92, (y1 + y2) / 2], [W - 160, y2 + j(4)],
    [W * 0.6, y2 - j(5)], [W * 0.32, y2 + j(6)], [150, y2 - j(7)], [96, (y2 + y3) / 2], [170, y3 + j(8)], [W * 0.42, y3 - j(9)], [W * 0.7, y3],
  ];
  const raw = spline(wp, 6), pts: CavePt[] = [];
  let s = 0;
  raw.forEach((p, i) => { if (i) s += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]); pts.push({ x: p[0], y: p[1], s }); });
  const L = s, hall = { x: W * 0.84, y: y3, rx: 175, ry: 120 };
  const half = (q: number) => 60 + Math.sin(q / 95 + seed) * 12 + Math.sin(q / 37 + seed * 3) * 5;
  // distance field (one value per 8 px cell): how far outside the floor
  const CW = Math.ceil(W / CAVE_CELL), CH = Math.ceil(H / CAVE_CELL), field = new Float32Array(CW * CH);
  const nearRaw = (x: number, y: number) => {
    let bd = Infinity, bi = 0;
    for (let i = 0; i < pts.length; i += 2) { const dx = pts[i].x - x, dy = pts[i].y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
    for (let i = Math.max(0, bi - 2); i <= Math.min(pts.length - 1, bi + 2); i++) { const dx = pts[i].x - x, dy = pts[i].y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
    return { s: pts[bi].s, d: Math.sqrt(bd) };
  };
  const offRaw = (x: number, y: number) => {
    const n = nearRaw(x, y), tun = n.d - half(n.s);   // (signed: below 0 = that deep inside)
    const e = Math.hypot((x - hall.x) / hall.rx, (y - hall.y) / hall.ry), hl = (e - 1) * Math.min(hall.rx, hall.ry);
    return Math.min(tun, hl);
  };
  for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) field[cy * CW + cx] = offRaw(cx * CAVE_CELL + CAVE_CELL / 2, cy * CAVE_CELL + CAVE_CELL / 2);
  const off = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return 999;
    // (bilinear between cell centres: smooth edges for the drawing; the walls use the same numbers)
    const fx = x / CAVE_CELL - 0.5, fy = y / CAVE_CELL - 0.5, x0 = Math.max(0, Math.min(CW - 1, Math.floor(fx))), y0 = Math.max(0, Math.min(CH - 1, Math.floor(fy)));
    const x1 = Math.min(CW - 1, x0 + 1), y1_ = Math.min(CH - 1, y0 + 1), tx = Math.max(0, Math.min(1, fx - x0)), ty = Math.max(0, Math.min(1, fy - y0));
    const a = field[y0 * CW + x0], b = field[y0 * CW + x1], c = field[y1_ * CW + x0], d = field[y1_ * CW + x1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
  const at = (q: number) => {
    const v = Math.max(0, Math.min(L, q));
    let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid].s <= v) lo = mid; else hi = mid; }
    const a = pts[lo], b = pts[hi], k = b.s > a.s ? (v - a.s) / (b.s - a.s) : 0, tx = b.x - a.x, ty = b.y - a.y, tl = Math.max(1e-6, Math.hypot(tx, ty));
    return { x: a.x + tx * k, y: a.y + ty * k, nx: -ty / tl, ny: tx / tl };
  };
  return { pts, L, hall, half, off, near: nearRaw, at };
}

/** where the waves wait: wave k is met at about this far down the tunnel (the boss's hall is the end) */
export const caveWaveAt = (c: Cave, k: number, n: number) => c.L * (0.08 + (k / Math.max(1, n)) * 0.78);

/** 🗼 a tower floor: a short corridor from the stairs you came up by into one round hall where the floor's monsters wait
 *  (same shape rules as the cave, so the scene draws and walls it the same way) */
export function makeTowerGeo(W: number, H: number, seed: number): Cave {
  const cy = H * 0.5, wp: [number, number][] = [[24, cy], [W * 0.2, cy + Math.sin(seed) * 18], [W * 0.46, cy]];   // (the corridor runs well into the hall: a gap of a few px left them apart)
  const raw = spline(wp, 6), pts: CavePt[] = [];
  let s = 0;
  raw.forEach((p, i) => { if (i) s += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]); pts.push({ x: p[0], y: p[1], s }); });
  const L = s, hall = { x: W * 0.6, y: cy, rx: 340, ry: 250 };
  const half = (q: number) => 56 + Math.sin(q / 60 + seed) * 6;
  const CW = Math.ceil(W / CAVE_CELL), CH = Math.ceil(H / CAVE_CELL), field = new Float32Array(CW * CH);
  const nearRaw = (x: number, y: number) => {
    let bd = Infinity, bi = 0;
    for (let i = 0; i < pts.length; i++) { const dx = pts[i].x - x, dy = pts[i].y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
    return { s: pts[bi].s, d: Math.sqrt(bd) };
  };
  const offRaw = (x: number, y: number) => {
    const n = nearRaw(x, y), tun = n.d - half(n.s);
    const e = Math.hypot((x - hall.x) / hall.rx, (y - hall.y) / hall.ry), hl = (e - 1) * Math.min(hall.rx, hall.ry);
    return Math.min(tun, hl);
  };
  for (let gy = 0; gy < CH; gy++) for (let gx = 0; gx < CW; gx++) field[gy * CW + gx] = offRaw(gx * CAVE_CELL + CAVE_CELL / 2, gy * CAVE_CELL + CAVE_CELL / 2);
  const off = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return 999;
    const fx = x / CAVE_CELL - 0.5, fy = y / CAVE_CELL - 0.5, x0 = Math.max(0, Math.min(CW - 1, Math.floor(fx))), y0 = Math.max(0, Math.min(CH - 1, Math.floor(fy)));
    const x1 = Math.min(CW - 1, x0 + 1), y1 = Math.min(CH - 1, y0 + 1), tx = Math.max(0, Math.min(1, fx - x0)), ty = Math.max(0, Math.min(1, fy - y0));
    const a = field[y0 * CW + x0], b = field[y0 * CW + x1], c = field[y1 * CW + x0], d = field[y1 * CW + x1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
  const at = (q: number) => {
    const v = Math.max(0, Math.min(L, q));
    let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid].s <= v) lo = mid; else hi = mid; }
    const a = pts[lo], b = pts[hi], k = b.s > a.s ? (v - a.s) / (b.s - a.s) : 0, tx = b.x - a.x, ty = b.y - a.y, tl = Math.max(1e-6, Math.hypot(tx, ty));
    return { x: a.x + tx * k, y: a.y + ty * k, nx: -ty / tl, ny: tx / tl };
  };
  return { pts, L, hall, half, off, near: nearRaw, at };
}
