// Village life: NPCs with daily routines. They leave their house (fade in at the door), walk real paths (A* on the
// collision grid) to their workplace or out to the woods, work there for a while (playing their work/attack animation),
// walk back and go inside (fade out at the door), rest, and repeat. Animals wander near home.
import Phaser from 'phaser';
import { pxShadow } from './pxShadow';
import { CH, playAnim, setIdle, hasAnim } from './chars';

export interface Pt { x: number; y: number }
export interface Step { kind: 'go' | 'work' | 'inside' | 'wander'; to?: Pt; ms?: number; face?: number }
interface Npc { key: string; name: string; sp: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Image; tag: Phaser.GameObjects.Text;
  plan: Step[]; i: number; path: Pt[]; until: number; dir: number; speed: number; home: Pt; back: Pt; hidden: boolean; anim: string; bob?: Phaser.Tweens.Tween }

export interface NpcHost extends Phaser.Scene { isBlocked(x: number, y: number): boolean }

const dirOf = (dx: number, dy: number) => (Math.round((Math.PI / 2 - Math.atan2(dy, dx)) / (Math.PI / 4)) % 8 + 8) % 8;

export class Village {
  npcs: Npc[] = [];
  /** guards and the like: not named on the minimap (too many) */
  noMap = false;
  constructor(public s: NpcHost, public W: number, public H: number) {}

  /** A* on an 8px grid over the scene's collision map */
  path(a: Pt, b: Pt): Pt[] {
    const G = 8, gw = Math.ceil(this.W / G), gh = Math.ceil(this.H / G);
    const free = (i: number, j: number) => i >= 0 && j >= 0 && i < gw && j < gh && !this.s.isBlocked(i * G + 4, j * G + 4);
    const si = Math.floor(a.x / G), sj = Math.floor(a.y / G), ti = Math.floor(b.x / G), tj = Math.floor(b.y / G);
    const key = (i: number, j: number) => j * gw + i;
    const open: [number, number, number][] = [[0, si, sj]], g = new Map<number, number>([[key(si, sj), 0]]), from = new Map<number, number>();
    let found = false, n = 0;
    while (open.length && n++ < 6000) {
      open.sort((p, q) => p[0] - q[0]); const [, i, j] = open.shift()!;
      if (Math.abs(i - ti) <= 1 && Math.abs(j - tj) <= 1) { from.set(key(ti, tj), key(i, j)); found = true; break; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + di, nj = j + dj;
        if (!free(ni, nj) || (di && dj && (!free(i + di, j) || !free(i, j + dj)))) continue;
        const ng = g.get(key(i, j))! + (di && dj ? 1.414 : 1);
        if (ng < (g.get(key(ni, nj)) ?? 1e9)) { g.set(key(ni, nj), ng); from.set(key(ni, nj), key(i, j)); open.push([ng + Math.hypot(ti - ni, tj - nj), ni, nj]); }
      }
    }
    if (!found) return [b];
    const out: Pt[] = []; let k = key(ti, tj);
    while (k !== key(si, sj) && from.has(k)) { out.push({ x: (k % gw) * G + 4, y: Math.floor(k / gw) * G + 4 }); k = from.get(k)!; }
    out.reverse(); out.push(b);
    // (director 28 Nov: "villagers should walk smoothly") no zig-zag along the grid: from each point go straight to the farthest
    //  point still in clear sight (a few px of room either side), so they walk in long straight lines and turn only at corners
    const clear = (p: Pt, q: Pt) => { const d = Math.hypot(q.x - p.x, q.y - p.y), n = Math.ceil(d / 4); for (let k = 1; k < n; k++) { const x = p.x + (q.x - p.x) * k / n, y = p.y + (q.y - p.y) * k / n; if (this.s.isBlocked(x, y) || this.s.isBlocked(x + 4, y) || this.s.isBlocked(x - 4, y)) return false; } return true; };
    const smooth: Pt[] = []; let cur = a, k0 = 0;
    while (k0 < out.length) { let far = k0; for (let j = out.length - 1; j > k0; j--) if (clear(cur, out[j])) { far = j; break; } smooth.push(out[far]); cur = out[far]; k0 = far + 1; }
    return smooth;
  }

  /** nearest walkable point to p (so routine targets never sit inside a building footprint) */
  free(p: Pt): Pt {
    if (!this.s.isBlocked(p.x, p.y)) return p;
    for (let r = 4; r < 80; r += 4) for (let a = 0; a < 16; a++) {
      const x = p.x + Math.cos(a * Math.PI / 8) * r, y = p.y + Math.sin(a * Math.PI / 8) * r;
      if (!this.s.isBlocked(x, y)) return { x: Math.round(x), y: Math.round(y) };
    }
    return p;
  }

  /** `anim`: what they play while working (default: their chop / mine / attack animation); 'walk' = stand and look around */
  add(key: string, name: string, home: Pt, plan: Step[], speed = 26, visible = false, anim?: string) {
    if (!CH[key]) return;
    home = this.free(home);
    plan = plan.map(st => st.to ? { ...st, to: this.free(st.to) } : st);
    const sc = this.s;
    const a0 = visible ? 1 : 0;
    const sp = sc.add.sprite(home.x, home.y, `c_${key}_idle`).setAlpha(a0).setDepth(home.y); setIdle(sp, key, 0);
    const fw = (CH[key]?.idleFs ?? 48) * 0.5;
    const shadow = pxShadow(sc, home.x, home.y, fw, fw * 0.34, 1).setAlpha(a0 * 0.5);
    const tag = sc.add.text(home.x, home.y, name, { fontFamily: 'sans-serif', fontSize: '6px', color: '#e8e0c8', stroke: '#0b0f0c', strokeThickness: 2, resolution: 8 }).setOrigin(0.5, 1).setDepth(99990).setAlpha(a0 * 0.85);
    if (key.startsWith('np') && !this.noMap) tag.setData('mm', name).setData('npc', true);   // (the minimap's names — not the animals)
    this.npcs.push({ key, name, sp, shadow, tag, plan, i: -1, path: [], until: sc.time.now + Math.random() * 3000, dir: 0, speed, home, back: home, hidden: !visible, anim: anim ?? (hasAnim(key, 'chop') ? 'chop' : hasAnim(key, 'mine') ? 'mine' : 'walk') });   // (director 28 Nov: "the guard swings at nothing" — the attack swing only when asked: the smith's hammer)
  }

  next(n: Npc, now: number) {
    n.i = (n.i + 1) % n.plan.length;
    const st = n.plan[n.i];
    if (st.kind === 'go' && st.to) { n.path = this.path({ x: n.sp.x, y: n.sp.y }, st.to); if (n.hidden) this.show(n, true); }
    else if (st.kind === 'work') {
      n.until = now + (st.ms ?? 5000);
      if (st.face !== undefined) n.dir = st.face;
      if (n.anim !== 'walk') { playAnim(n.sp, n.key, n.anim, n.dir, false); n.sp.on('animationcomplete', () => { if (n.plan[n.i]?.kind === 'work') n.sp.play(n.sp.anims.currentAnim!.key); }); }
      else {   // no work animation: stand facing the job and bob as if busy, glancing around now and then
        setIdle(n.sp, n.key, n.dir);
        n.bob = this.s.tweens.add({ targets: n.sp, scaleY: 0.94, duration: 260, yoyo: true, repeat: -1, repeatDelay: 500 + Math.random() * 900,
          onRepeat: () => { if (Math.random() < 0.25) setIdle(n.sp, n.key, (n.dir + (Math.random() < 0.5 ? 1 : 7)) % 8); } });
      }
    }
    else if (st.kind === 'inside') { this.show(n, false); n.until = now + (st.ms ?? 6000); }
    else if (st.kind === 'wander') { const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 40; n.path = this.path({ x: n.sp.x, y: n.sp.y }, this.free({ x: n.home.x + Math.cos(a) * r, y: n.home.y + Math.sin(a) * r * 0.6 })); }
  }

  show(n: Npc, on: boolean) {
    n.hidden = !on;
    if (on) n.sp.setPosition(n.back.x, n.back.y);      // reappear where they went in (their door, or the edge of the map)
    else n.back = { x: n.sp.x, y: n.sp.y };
    this.s.tweens.add({ targets: n.sp, alpha: on ? 1 : 0, duration: 450 }); this.s.tweens.add({ targets: n.shadow, alpha: on ? 0.5 : 0, duration: 450 });
    this.s.tweens.add({ targets: n.tag, alpha: on ? 0.85 : 0, duration: 450 });
  }

  update(now: number, dt: number) {
    for (const n of this.npcs) {
      const st = n.plan[n.i];
      if (n.i < 0) { if (now > n.until) this.next(n, now); continue; }
      if ((st.kind === 'go' || st.kind === 'wander') ) {
        const p = n.path[0];
        if (!p) { n.sp.off('animationcomplete'); setIdle(n.sp, n.key, n.dir); this.next(n, now); }
        else {
          const dx = p.x - n.sp.x, dy = p.y - n.sp.y, d = Math.hypot(dx, dy), sp = n.speed * 1.6 * Math.min(dt, 50) / 1000;
          if (d <= sp) { n.sp.setPosition(p.x, p.y); n.path.shift(); }
          else { n.sp.x += dx / d * sp; n.sp.y += dy / d * sp; if (d > 3) n.dir = dirOf(dx, dy); playAnim(n.sp, n.key, 'walk', n.dir); }
        }
      } else if (now > n.until) { n.sp.off('animationcomplete'); n.bob?.remove(); n.bob = undefined; n.sp.setScale(1); setIdle(n.sp, n.key, n.dir); this.next(n, now); }
      n.sp.setDepth(n.sp.y); n.shadow.setPosition(n.sp.x, n.sp.y - 1); n.tag.setPosition(n.sp.x, n.sp.y - n.sp.displayHeight * n.sp.originY - 2);
    }
  }
}

/** The village's daily life. Positions match the building layout in TopDownScene.placeProps (door = building foot). */
export function populateVillage(v: Village, roadY: (x: number) => number) {
  const go = (x: number, y: number): Step => ({ kind: 'go', to: { x, y } });
  const work = (ms: number, face?: number): Step => ({ kind: 'work', ms, face });
  const inside = (ms: number): Step => ({ kind: 'inside', ms });
  const N = 4, S = 0, E = 2, W = 6;
  // (❄ 28 Nov: the new village — stream through the middle, island plaza, rows of houses; doors = building foot + 14)
  const door = { townhall: { x: 400, y: 484 }, tavern: { x: 200, y: 484 }, house1: { x: 1200, y: 874 }, house0: { x: 1200, y: 254 },
    house2: { x: 1400, y: 254 }, kitchen: { x: 1400, y: 484 }, lumber: { x: 200, y: 254 }, barn: { x: 400, y: 1184 }, quarry: { x: 1250, y: 1184 } };
  // shopkeepers stay at their posts so the player never has to chase them (they only turn around now and then)
  v.add('np3', 'ช่างเหล็ก', { x: 400, y: 900 }, [go(400, 900), work(600000, S)], 26, true, hasAnim('np3', 'attack') ? 'attack' : undefined);   // (hammering)
  // elder: stands before the town hall
  v.add('np1', 'ผู้เฒ่า', { x: 430, y: 508 }, [go(430, 508), work(600000, S)], 16, true);
  // merchant: minds the market stalls on the main street
  v.add('np2', 'พ่อค้า', { x: 1130, y: 668 }, [go(1130, 668), work(600000, S)], 26, true);
  // lumberjack: chops at the western woods, carries logs to the lumber yard
  v.add('np4', 'คนตัดไม้', door.lumber, [go(60, 230), work(9000, W), go(270, 272), work(4000, N), go(door.lumber.x, door.lumber.y), inside(6000)]);
  // miner: off to the quarry's rocks in the south-east
  v.add('np5', 'คนขุดแร่', door.quarry, [go(1330, 1205), work(10000, E), go(door.quarry.x, door.quarry.y), inside(8000)]);
  // cook: kitchen yard, fetches water at the island's well
  v.add('np6', 'แม่ครัว', door.kitchen, [go(1370, 504), work(9000, S), go(892, 650), work(4000, N), go(door.kitchen.x, door.kitchen.y), inside(7000)]);
  // barmaid: in front of the tavern, serving on the island plaza
  v.add('np7', 'สาวโรงเตี๊ยม', door.tavern, [go(232, 504), work(8000, S), go(760, 640), work(5000, W), go(door.tavern.x, door.tavern.y), inside(6000)]);
  // guard: patrols the north lane ↔ the bridges, never goes home
  v.add('np8', 'ยาม', { x: 560, y: 300 }, [go(560, 300), work(5000, S), go(1000, roadY(1000)), work(5000, E), go(600, roadY(600)), work(3000, S)], 22, true);
  // kid: runs laps around the island plaza
  v.add('np9', 'เด็ก', { x: 800, y: 600 }, [0, 1, 2, 3, 4, 5].map(a => go(800 + Math.cos(a * Math.PI / 3) * 95, 604 + Math.sin(a * Math.PI / 3) * 28)).concat([work(3000)]), 44, true);
  // elf: leaves west to hunt, comes back hours later
  v.add('np10', 'เอลฟ์', door.house1, [go(14, roadY(14)), inside(25000), go(door.house1.x, door.house1.y), inside(9000)], 30);
  // animals wander near the barn and rest
  const wander = (ms: number): Step[] => [{ kind: 'wander' }, work(ms), { kind: 'wander' }, work(ms * 1.5)];
  v.add('an1', 'แมว', { x: 262, y: 506 }, wander(4000), 18, true);
  v.add('an2', 'แกะ', { x: 280, y: 1050 }, wander(6000), 10, true);
  v.add('an3', 'วัว', { x: 300, y: 1000 }, wander(8000), 8, true);
  v.add('an4', 'หมู', { x: 260, y: 1020 }, wander(5000), 10, true);
  v.add('an5', 'ไก่', { x: 520, y: 1010 }, wander(2500), 14, true);
}
