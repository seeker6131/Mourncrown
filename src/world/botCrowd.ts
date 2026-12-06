// 🤖 The heroes who live in the world (src/systems/bots.ts) shown in this room. Everything they do comes from seeds and the
// server's clock, so every player here sees them at the same spots doing the same things:
//  village: walk between the buildings, go in (gone a while — shopping, eating, resting), stand at the stalls / the monument;
//  maps:    walk from the gate, fight a monster of their own (a look-alike only they fight — never one of yours), rest and
//           drink when hurt, now and then fall in a fight; near the end of their block they walk back out of the gate.
// They are shown like any other hero (others.ts) but never talk, trade, party (an invite is politely turned down), pick up
// loot or touch a real monster, and the server does not count them.
import Phaser from 'phaser';
import { botsIn, botLevel, botTier, rng, hash, BLOCK_MS, type BotInfo } from '../systems/bots';
import { formKeyOf, playAnim, setIdle, hasAnim } from './chars';
import { fx2 } from './fx2';
import type { PathGrid } from './pathfind';
import { Track } from '../net/interp';
import type { RoomLink, Other, RoomEvent } from '../net/room';
import { WINGS } from '../data/wings';
/** 🎄 when the Christmas letter went live (27 Nov 19:45 Bangkok): the bots start wearing the aura from here, a few more each hour */
const BOT_XMAS_FROM = Date.parse('2026-11-27T19:45:00+07:00');

type P = { x: number; y: number };
interface Leg { k: 'walk' | 'fight' | 'idle' | 'enter' | 'gone'; t0: number; t1: number; x: number; y: number; path?: P[]; len?: number; d: number; seed: number; hp0: number; hp1: number }
interface Sim { b: BotInfo; block: number; r: () => number; legs: Leg[]; key: string; lv: number; speed: number; done: boolean; mon?: Phaser.GameObjects.Sprite; monLeg?: Leg; hitN: number }
export interface BotHost {
  scene: Phaser.Scene; village: boolean; mw: number; mh: number;
  grid(): PathGrid;
  /** where they come in / go out (the gate) */
  entry: P;
  /** (village) places to visit: building doors (they go in) and spots to stand · (maps) the open clearings where monsters live */
  spots: (P & { door?: boolean; r?: number })[];
  /** (maps) this map's monsters to fight */
  mobs: string[];
  peers(): { event(e: RoomEvent, f: (t: string) => void): void } | undefined;
}
const dirOf = (dx: number, dy: number) => (Math.round((Math.PI / 2 - Math.atan2(dy, dx)) / (Math.PI / 4)) % 8 + 8) % 8;

/** 🤖 (director 26 Nov: "bots should look real") what a bot has, from its own seed so it never changes: about a third keep
 *  the free snake pet, some Lv15+ fly a Legend wing from the machine (never an SL / Limited — the rare ones stay rare) */
const BOT_WINGS = WINGS.filter(w => w.tier === 'L' && !w.box && !w.season).map(w => w.id);
function botLooks(i: number, lv: number, now = Date.now()): { sn?: number; wg?: string; au?: string } {
  const r = rng(hash('looks' + i)), o: { sn?: number; wg?: string; au?: string } = {};
  if (r() < 0.34) o.sn = 1;
  if (lv >= 15 && r() < 0.2 && BOT_WINGS.length) o.wg = BOT_WINGS[Math.floor(r() * BOT_WINGS.length)];
  // 🎄 (director 27 Nov: "give the bots the Christmas aura too, or it shows") most of them wear it, each from its own moment in
  //  the first day (as real players come in and claim the letter) — and keep it after 5 Dec, like everyone who claimed it
  const xr = rng(hash('xmas' + i)); if (xr() < 0.7 && now >= BOT_XMAS_FROM + xr() * 86400000) o.au = 'xmas';
  return o;
}
export class BotCrowd {
  private sims = new Map<string, Sim>(); private checkT = 0;
  constructor(private h: BotHost, private link: RoomLink, private room: string) {}
  private now() { return Date.now() + this.link.botOff; }
  destroy() { for (const s of this.sims.values()) this.dropSim(s); this.sims.clear(); }
  private dropSim(s: Sim) { s.mon?.destroy(); this.link.others.delete(s.b.id); }

  // ---------------------------------------------------------------- the plan of one hero's block
  private target(s: Sim, from: P): (P & { door?: boolean }) {
    const r = s.r, g = this.h.grid();
    if (this.h.village) {   // (director 23 Nov: never into a building — stand outside its door like a real player) the spot moved to open ground
      for (let k = 0; k < 6; k++) {
        const c = this.h.spots[Math.floor(r() * this.h.spots.length)]; if (!c) break;
        const q = g.rescue(c.x + (r() - 0.5) * 24, c.y + 10 + r() * 14, 30); if (q && Math.hypot(q.x - from.x, q.y - from.y) > 40) return { ...q, door: c.door };
      }
      return from;
    }
    for (let k = 0; k < 8; k++) {   // a clearing where monsters live (out in the open, not under the trees), else somewhere nearby
      const c = this.h.spots.length && r() < 0.85 ? this.h.spots[Math.floor(r() * this.h.spots.length)] : null;
      if (c) { const a0 = r() * Math.PI * 2, d0 = r() * (c.r ?? 60) * 0.55, q0 = g.rescue(c.x + Math.cos(a0) * d0, c.y + Math.sin(a0) * d0, 12); if (q0 && Math.hypot(q0.x - from.x, q0.y - from.y) > 60) return q0; continue; }
      const a = r() * Math.PI * 2, d = 120 + r() * 320, x = Math.max(40, Math.min(this.h.mw - 40, from.x + Math.cos(a) * d)), y = Math.max(40, Math.min(this.h.mh - 40, from.y + Math.sin(a) * d));
      const q = g.rescue(x, y, 20); if (q && Math.hypot(q.x - from.x, q.y - from.y) > 60) return q;
    }
    return from;
  }
  private walkLeg(s: Sim, from: P, to: P, t0: number, hp: number): Leg {
    const raw = this.h.grid().find(from.x, from.y, to.x, to.y, 6000);
    // (no way round the walls: stay put a moment — never a straight line through a building)
    if (!raw || !raw.length) return { k: 'idle', t0, t1: t0 + 2000 + s.r() * 3000, x: from.x, y: from.y, d: Math.floor(s.r() * 8), seed: s.r(), hp0: hp, hp1: hp };
    const path = [from, ...raw];
    let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    const end = path[path.length - 1];
    return { k: 'walk', t0, t1: t0 + Math.max(400, len / s.speed * 1000), x: end.x, y: end.y, path, len, d: 0, seed: s.r(), hp0: hp, hp1: hp };
  }
  /** make the plan up to `until` (each piece follows the last, all from the hero's own seed) */
  private plan(s: Sim, until: number) {
    const end = (s.block + 1) * BLOCK_MS, out = end - 55000;
    if (!s.legs.length) s.legs.push({ k: 'idle', t0: s.block * BLOCK_MS, t1: s.block * BLOCK_MS + 1500 + s.r() * 6000, x: this.h.entry.x, y: this.h.entry.y, d: 0, seed: 0, hp0: 100, hp1: 100 });
    while (!s.done) {
      const last = s.legs[s.legs.length - 1]; if (last.t1 > until) return;
      const at = { x: last.x, y: last.y }, hp = last.hp1, r = s.r;
      if (last.t1 >= out) {   // time to go: back out of the gate
        const w = this.walkLeg(s, at, this.h.entry, last.t1, hp); s.legs.push(w, { k: 'gone', t0: w.t1, t1: end + 1, x: w.x, y: w.y, d: 0, seed: 0, hp0: hp, hp1: hp }); s.done = true; return;
      }
      if (last.k === 'walk') {
        if (this.h.village) {
          const door = (last as Leg & { door?: boolean }).door;
          // at a building: stand at its door facing it a while (shopping / talking), like a real player — no going inside
          s.legs.push(door ? { k: 'idle', t0: last.t1, t1: last.t1 + 15000 + r() * 45000, x: at.x, y: at.y, d: 4, seed: r(), hp0: hp, hp1: 100 }
            : { k: 'idle', t0: last.t1, t1: last.t1 + 4000 + r() * 16000, x: at.x, y: at.y, d: Math.floor(r() * 8), seed: r(), hp0: hp, hp1: hp });
        } else if (hp < 40 || r() < 0.18) s.legs.push({ k: 'idle', t0: last.t1, t1: last.t1 + 3000 + r() * 5000, x: at.x, y: at.y, d: Math.floor(r() * 8), seed: r(), hp0: hp, hp1: 100 });   // (rest / drink)
        else {
          const dmg = 12 + r() * 30, die = r() < 0.035 && s.lv < 90, t1 = last.t1 + 5000 + r() * 9000;
          s.legs.push({ k: 'fight', t0: last.t1, t1, x: at.x, y: at.y, d: Math.floor(r() * 8), seed: r(), hp0: hp, hp1: die ? 0 : Math.max(8, hp - dmg) });
          if (die) { s.legs.push({ k: 'gone', t0: t1, t1: end + 1, x: at.x, y: at.y, d: 0, seed: 0, hp0: 0, hp1: 0 }); s.done = true; return; }   // (fell — back in the village later)
        }
      } else {
        const to = this.target(s, at), w = this.walkLeg(s, at, to, last.t1, hp) as Leg & { door?: boolean };
        if (to.door) w.door = true;
        s.legs.push(w);
      }
    }
  }
  /** where the hero is at time t */
  private at(s: Sim, t: number) {
    this.plan(s, t + 1000);
    let leg = s.legs[0]; for (const l of s.legs) { if (l.t0 <= t) leg = l; else break; }
    const f = Math.max(0, Math.min(1, (t - leg.t0) / Math.max(1, leg.t1 - leg.t0))), hp = Math.round(leg.hp0 + (leg.hp1 - leg.hp0) * f);
    if (leg.k === 'walk' && leg.path) {
      let d = f * (leg.len ?? 0), p = leg.path;
      for (let i = 1; i < p.length; i++) {
        const sl = Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
        if (d <= sl || i === p.length - 1) { const k = sl ? Math.min(1, d / sl) : 1; return { leg, x: p[i - 1].x + (p[i].x - p[i - 1].x) * k, y: p[i - 1].y + (p[i].y - p[i - 1].y) * k, d: dirOf(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y), mv: 1, hp }; }
        d -= sl;
      }
    }
    return { leg, x: leg.x, y: leg.y, d: leg.d, mv: 0, hp };
  }

  // ---------------------------------------------------------------- every frame
  update() {
    const n = this.link.botN; if (!n || !this.link.online) { if (this.sims.size) this.destroy(); return; }
    const now = this.now(), pnow = performance.now();
    if (pnow - this.checkT > 1000) {   // who is here now
      this.checkT = pnow;
      const want = botsIn(this.room, now, n), ids = new Set(want.map(w => w.b.id));
      for (const [id, s] of this.sims) if (!ids.has(id) || s.block !== want.find(w => w.b.id === id)?.block) { this.dropSim(s); this.sims.delete(id); }
      for (const { b, block } of want) if (!this.sims.has(b.id)) {
        const lv = botLevel(b, now), r = rng(hash(`${b.id}/${block}/${this.room}`));
        this.sims.set(b.id, { b, block, r, legs: [], key: formKeyOf(b.cls, botTier(lv), b.look), lv, speed: 78 + r() * 22, done: false, hitN: -1 });
      }
    }
    for (const s of this.sims.values()) {
      const p = this.at(s, now), leg = p.leg, show = leg.k !== 'enter' && leg.k !== 'gone';
      // the look-alike monster of a fight (only this hero fights it; it falls when the fight ends)
      if (leg.k === 'fight' && s.monLeg !== leg) this.monStart(s, leg);
      if (leg.k !== 'fight' && s.mon) this.monEnd(s, s.monLeg?.hp1 === 0);
      if (!show) { this.link.others.delete(s.b.id); continue; }
      let o = this.link.others.get(s.b.id) as (Other & { bot?: number }) | undefined;
      if (!o) { o = { id: s.b.id, name: s.b.name, x: p.x, y: p.y, tx: p.x, ty: p.y, d: p.d, f: s.key, mv: p.mv, hp: p.hp, a: 0, r: '', lv: s.lv, seen: pnow, tr: new Track(), bot: 1, ...botLooks(s.b.i, s.lv, this.now()) } as Other & { bot: number }; this.link.others.set(s.b.id, o); }
      const fd = leg.k === 'fight' && s.mon ? dirOf(s.mon.x - p.x, s.mon.y - p.y) : p.d;
      Object.assign(o, { tx: p.x, ty: p.y, x: p.x, y: p.y, d: fd, mv: p.mv, hp: p.hp, seen: pnow });
      if (leg.k === 'fight') {   // a swing every ~0.85 s, shown like anyone's
        const i = Math.floor((now - leg.t0) / 850);
        if (i !== s.hitN) { s.hitN = i; this.h.peers()?.event({ t: 'hit', id: s.b.id, k: 'attack', d: fd } as RoomEvent, () => undefined); if (s.mon && i % 3 === 2 && hasAnim(String(s.mon.getData('k')), 'attack')) playAnim(s.mon, String(s.mon.getData('k')), 'attack', dirOf(p.x - s.mon.x, p.y - s.mon.y), false); }
      }
    }
  }
  private monStart(s: Sim, leg: Leg) {
    s.mon?.destroy(); s.mon = undefined; s.monLeg = leg;
    const mobs = this.h.mobs.filter(k => this.h.scene.textures.exists(`c_${k}_idle`)); if (!mobs.length) return;
    const k = mobs[Math.floor(leg.seed * mobs.length)], side = leg.seed < 0.5 ? -1 : 1, x = leg.x + side * 30, y = leg.y + (leg.seed * 16 - 8);
    const m = this.h.scene.add.sprite(x, y, `c_${k}_idle`, 0).setDepth(y).setData('k', k); setIdle(m, k, dirOf(leg.x - x, leg.y - y)); s.mon = m;
  }
  private monEnd(s: Sim, heroFell: boolean) {
    const m = s.mon; s.mon = undefined; if (!m) return;
    if (heroFell) { this.h.scene.tweens.add({ targets: m, alpha: 0, duration: 900, delay: 600, onComplete: () => m.destroy() }); return; }   // (the hero fell: the monster walks off)
    fx2(this.h.scene, 'fx_mon_death', m.x, m.y, m.y + 1, 0.8);
    this.h.scene.tweens.add({ targets: m, alpha: 0, duration: 300, onComplete: () => m.destroy() });
  }
}
