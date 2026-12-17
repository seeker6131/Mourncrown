// The map's monsters, run by the game server (server/worker.ts Room) — director: nobody's game may steer them.
// The room spawns them, walks them, decides who they chase and when they strike; every player's game only shows them.
// Same behaviour as the old single-player code (world/tdCombat.ts): peaceful until hit, a charge then a chase after the
// one who hit them last, home again when that player gets away; bosses add a ground blast and a charge; game animals
// bolt and now and then kick back. The map's walls come from the players' games (Grid, checked by the room).
import { WB_SPECIAL_MS, WB_CHARGE_WIND, WB_CHARGE_HIT } from '../systems/worldBoss';
import { isFpk, fpkStage, isDivine, divStage, DIV_LANDS, divIdx, isRelax } from '../world/stages';
import { divMob, divBoss, DIV_BOSS_EVERY, DIV_SHIELD_AT, DIV_ENRAGE_AT, DIV_SHIELD_SECS, DIV_SHIELD_FRAC } from '../systems/divine';
import { FPK_BOSS } from '../systems/fpk';
import { STAGES, WILD, WILD_GAME, LANDS, wildStage, scaleStats, gearHp, isHeaven, heavenStage, HEAVEN_LAND, HEAVEN_MON, HEAVEN_BOSS, HEAVEN_BOSS_MS, bandOfRoom, heavenLevel, type Stage, type StageMon } from '../world/stages';
import { MONSTERS } from '../data/monsters';
import { monTarget, respawnMs, lowWater, SIGHT, SEEK_SPEED, SEEK_GIVEUP, packN, PACK_R, WANDER, CLUSTER } from '../systems/spawnRate';
import { RAID_LAND, isRaid, mobFor, isWbMap, wbossStage, WB_LAND, inWbArena } from '../world/stages';
import { RAID_SECS, RAID_BLD, RAID_GATES, raidTotal, raidHp, raidBldHp, RAID_WAVES, RAID_WAVE_SIZE, RAID_WAVE_GAP, RAID_BLD_SHARE, RAID_ALIVE_MAX, raidSpeed, RAID_GROUP, RAID_GROUP_GAP } from '../systems/townRaid';
import type { TownBld } from '../systems/town';
import { isTeamDng, tdIdx, tdLevel, TD_MIN, TD_MAX, TD_SECS, TD_WAVES, TD_START_MS, TD_STAGE_K, TD_MOB, TD_BOSS, tdMobHpK, tdBossHpK } from '../systems/teamDungeon';
import { tdStage } from '../world/stages';

/** the map's walls (1 bit a cell, row by row), meadows, gate and boss meadow — sent by the players' games */
export interface Grid { w: number; h: number; c: number; bits: Uint8Array; /** cells under a tree crown: walkable, but no monster appears there */ hide?: Uint8Array; clear: { x: number; y: number; r: number; boss?: boolean }[]; gate: { x: number; y: number } }
export interface SimPlayer { id: string; x: number; y: number; hp: number; lv: number }
/** 💾 the roaming boss as kept in the room's storage (bossSnap / bossRestore) */
export interface BossSnap { key: string; hp: number; max: number; until: number; x: number; y: number; lv: number; sh: number; shDone: boolean; rage: boolean; dmg: Record<string, number> }
export interface SMon { /** 🕊 the Relax room's practice boss: the world boss in every way, but it never falls and pays / ranks nothing */ dummy?: boolean; /** 🌋 the world boss (systems/worldBoss.ts): its HP is the event's; it runs to a new spot now and then */ wbg?: boolean; runTo?: { x: number; y: number }; qT?: number;
  /** ⚔ (roaming boss) each hitter's damage a second, from their gear — it toughens to who fights it */ hd?: Record<string, number>;
  sid: number; mob: StageMon; boss: boolean; elite: boolean; animal: boolean; hp: number; max: number; dmg: Record<string, number>; alive: boolean;
  x: number; y: number; hx: number; hy: number; dir: number; mv: boolean; atT: number; last: number; hitT: number; tgt?: string;
  wanderT: number; idle: boolean; fleeT: number; spT: number; chT: number; chargeEnd: number; cvx: number; cvy: number; join: number; /** seconds it has tried to move and not got anywhere */ stuck: number;
  /** a roaming boss (wb): its level and when it leaves */ wb?: boolean; /** the last time any hero hit it (a roaming boss stays while it is fought) */ lastHit?: number; /** gave up a chase: does not notice heroes again until then */ calmT?: number; /** walking over slowly to this hero (noticed, not hit yet) */ seek?: string; lv?: number; until?: number; /** (roaming boss) next time it drifts toward the crowd */ driftT?: number;
  /** 🌑 a divine boss: shield HP left and until when; the shield was raised; enraged (attacks 30% faster) */ sh?: number; shT?: number; shDone?: boolean; rage?: boolean;
  /** (village raid) what it goes for: a building or the heroes; its wave */ role?: 'bld' | 'hero'; wave?: number;
}
/** ⚔ the village raid as the room runs it */
export interface RaidRun {
  at: number; end: number; wave: number; lv: number; defenders: number; total: number; spawned: number; /** waiting at the edges: their wave, when they may come in, from which edge */ queue: { wave: number; at: number; gate: number }[];
  blds: { bid: TownBld; x: number; y: number; hp: number; max: number }[];
  kills: Record<string, number>; done: boolean; won: boolean; told: boolean; /** heroes who fell: out until the end (director: no coming back to help) */ fallen: Set<string>;
}
/** ⚔ the team dungeon's run as the room runs it (systems/teamDungeon.ts) */
export interface TeamRun { /** 📜 the bond scroll runs until (ms) */ bf?: number; at: number; end: number; k: number; lv: number; wave: number; boss: boolean; bossSid: number; done: boolean; won: boolean; told: boolean; /** heroes who hit anything this run (the pay goes to them) */ hit: Set<string>; endT: number }
/** what a tick wants told: a swing that lands on one player, an effect everyone sees */
export interface SimEvents { atk: { to: string; sid: number; k: 'hit' | 'shot' | 'special' | 'charge' | 'stun' | 'blast' }[]; fx: { sid: number; k: 'special' | 'charge'; x: number; y: number }[]; wb: { k: 'warn' | 'spawn' | 'leave' | 'shield' | 'broken' | 'rage' | 'blast'; sid: number; key: string; name: string; x: number; y: number }[] }
/** one monster for the players' games: sid, key, kind, boss, elite, x, y, dir, moving, attacking, max HP, HP, level, roaming boss */
export type Row = [number, string, string, number, number, number, number, number, number, number, number, number, number, number];

const dirOf = (dx: number, dy: number) => (Math.round((Math.PI / 2 - Math.atan2(dy, dx)) / (Math.PI / 4)) % 8 + 8) % 8;
export const BOSS_RESPAWN = 300000;
/** 🌋 the world boss's running speed (px/s) */
export const WB_RUN = 150;
/** roaming bosses (director): any of the five land bosses wanders into any monster map now and then — first one 3-6
 *  minutes after players arrive, then 8-14 minutes after the last one died or left; it stays 8 minutes. HP and level
 *  follow the players farming there: level = their median (never under the map's, at most 10 above), HP 1.5x a land
 *  boss of that level for one player and +70% for each more player (a strong player can win alone, others band
 *  together); it hits 1.3x as hard as a land boss. */
// (15 Nov balance check: real players hit 3-5x the reference hero, so a roaming boss fell in ~25 s and paid as much EXP as
//  ~480 kills — hp 1.5 → 2.5 makes the hunt a real fight; its rewards per kill stay the same)
// (23 Nov, director: "roaming bosses come too often and die too easily — people farm them") gap 8-14 → 25-40 min ("fewer, no farming"), HP x2.5 → x3.5
export const WB = { first: [180000, 360000], gap: [1500000, 2400000], life: 480000, idle: 180000, near: 420, hp: 3.5, perPlayer: 0.7, atk: 1.3, maxPlayers: 8 } as const;   // (idle: nobody hit it for 3 min = it leaves; near: a player this close wakes the room)
/** strong gear from Lv20 up made the roaming boss a 15-30 s fight: part of the gear HP (see gearHp) — solo stays a close fight */
export const wbGear = (lv: number) => Math.max(1, gearHp(lv) / 2.5);
export const WB_KEYS = LANDS.map(l => l.boss.key);
/** roaming boss level and HP for these players on this map */
export function wbStats(stageLv: number, lvs: number[], mob: StageMon, maxPlayers: number = WB.maxPlayers) {
  const sorted = [...lvs].sort((a, b) => a - b), med = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : stageLv;
  const lv = Math.max(stageLv, Math.min(100, stageLv + 10, med)), n = Math.max(1, Math.min(maxPlayers, lvs.length));   // (🪽 the heaven boss grows with up to 40 heroes)
  const st = scaleStats(MONSTERS[mob.kind], lv, true);
  return { lv, hp: Math.round(st.hp * WB.hp * wbGear(lv) * (1 + WB.perPlayer * (n - 1))), atk: Math.round(st.atk * WB.atk) };
}

/** the room's map number from its name: m12 / m12-3 → 12, w / w-2 → the Deepwild, anything else 0 */
export const mapOfRoom = (room: string) => room.startsWith('w') ? WILD : room.startsWith('m') ? parseInt(room.slice(1), 10) || 0 : 0;
export function gridOk(g: Grid) { return g.w > 0 && g.h > 0 && g.w <= 400 && g.h <= 300 && g.c >= 4 && g.c <= 16 && g.bits.length === Math.ceil(g.w * g.h / 8) && g.clear.length <= 30; }

/** 🕊 the practice boss's HP (the daily world boss's) and when it is full again (a share of its HP left) */
export const DUMMY_HP = 1_000_000_000, DUMMY_REFILL = 0.02;

export class MapSim {
  mons = new Map<number, SMon>(); n: number; wild: boolean; stage: Stage | null; last = 0; sid: number;
  pending: { m: SMon; at: number }[] = []; bossAt = 0; later: { at: number; f: () => void }[] = []; wbAt = 0; warned = false;
  /** false = the room runs only the roaming boss; the common monsters are each player's own, on their device (director:
   *  "C" — much less server time on the free plan). true = the room runs every monster (tests / an earlier design) */
  regular = true;
  private ev: SimEvents = { atk: [], fx: [], wb: [] };
  /** each hero's one monster walking over to them (hero id → monster sid) */
  private seekers = new Map<string, number>();
  constructor(room: string, public grid: Grid, private rnd: () => number = Math.random) {
    this.n = mapOfRoom(room); this.wild = this.n === WILD; this.band = isHeaven(this.n) ? bandOfRoom(room) : -1;
    this.stage = this.wild ? wildStage(1) : isWbMap(this.n) ? wbossStage(1) : isFpk(this.n) ? fpkStage(FPK_BOSS.lv) : isHeaven(this.n) ? heavenStage(heavenLevel(this.band, [])) : isDivine(this.n) ? divStage(this.n) : STAGES[this.n - 1] ?? null;
    if (isRaid(this.n) || isWbMap(this.n) || isTeamDng(this.n)) this.regular = false;   // (⚔ the team dungeon: only its waves)   // (the raid's monsters come only from startRaid; the world boss's map has only the boss)
    this.sid = 1_000_000 + Math.floor(rnd() * 100_000_000);
  }
  get W() { return this.grid.w * this.grid.c; }
  get H() { return this.grid.h * this.grid.c; }
  free(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return false;
    const i = Math.floor(y / this.grid.c) * this.grid.w + Math.floor(x / this.grid.c);
    return !(this.grid.bits[i >> 3] & (1 << (i & 7)));
  }
  /** cells reachable on foot from the map's gate (closed pockets between walls / channels are not) — worked out once per grid */
  private reachOf: { g: Grid; r: Uint8Array } | null = null;
  reachable(x: number, y: number) {
    const g = this.grid;
    if (this.reachOf?.g !== g) {
      const r = new Uint8Array(g.w * g.h), q: number[] = [], cell = (cx: number, cy: number) => cy * g.w + cx, isFree = (i: number) => !(g.bits[i >> 3] & (1 << (i & 7)));
      let sx = Math.floor(g.gate.x / g.c), sy = Math.floor(g.gate.y / g.c);
      search: for (let d = 0; d < 40; d++) for (let a = -d; a <= d; a++) for (const [px, py] of [[sx + a, sy - d], [sx + a, sy + d], [sx - d, sy + a], [sx + d, sy + a]]) if (px >= 0 && py >= 0 && px < g.w && py < g.h && isFree(cell(px, py))) { sx = px; sy = py; break search; }
      if (sx >= 0 && sy >= 0 && sx < g.w && sy < g.h && isFree(cell(sx, sy))) { r[cell(sx, sy)] = 1; q.push(cell(sx, sy)); }
      while (q.length) { const i = q.pop()!, cx = i % g.w, cy = (i - cx) / g.w; for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) { if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h) continue; const j = cell(nx, ny); if (!r[j] && isFree(j)) { r[j] = 1; q.push(j); } } }
      this.reachOf = { g, r: r.some(v => v) ? r : new Uint8Array(g.w * g.h).fill(1) };   // (no gate found: do not block anything)
    }
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return false;
    return !!this.reachOf.r[Math.floor(y / g.c) * g.w + Math.floor(x / g.c)];
  }
  hidden(x: number, y: number) {
    const hd = this.grid.hide; if (!hd || x < 0 || y < 0 || x >= this.W || y >= this.H) return false;
    const i = Math.floor(y / this.grid.c) * this.grid.w + Math.floor(x / this.grid.c);
    return !!(hd[i >> 3] & (1 << (i & 7)));
  }
  /** a free spot: often in a meadow, never by the gate, out of the players' sight when possible */
  spot(players: SimPlayer[]) {
    const r = this.rnd, C = this.grid.clear.filter(c => !c.boss), g = this.grid.gate;
    // director 15 Nov: monsters come in packs (next to a living one), not scattered one by one far apart
    const live = this.wild ? [] : [...this.mons.values()].filter(m => m.alive && !m.boss && !m.wb && !m.animal);
    if (live.length && r() < CLUSTER.share) for (let i = 0; i < 24; i++) {
      const a = live[Math.floor(r() * live.length)];
      if (live.filter(o => Math.hypot(o.hx - a.hx, o.hy - a.hy) < CLUSTER.r * 1.6).length >= CLUSTER.max) continue;
      const ang = r() * Math.PI * 2, d = 26 + r() * CLUSTER.r, x = a.hx + Math.cos(ang) * d, y = a.hy + Math.sin(ang) * d * 0.75;
      if (!this.free(x, y) || !this.reachable(x, y) || this.hidden(x, y) || Math.hypot(x - g.x, y - g.y) < 260 || players.some(p => Math.hypot(x - p.x, y - p.y) < 240)) continue;
      return { x, y };
    }
    for (let i = 0; i < 80; i++) {
      const c = C.length && r() < (this.wild ? 0.7 : 0.55) ? C[Math.floor(r() * C.length)] : null;
      const x = c ? c.x + (r() - 0.5) * c.r * 1.6 : 40 + r() * (this.W - 80), y = c ? c.y + (r() - 0.5) * c.r * (this.wild ? 1.3 : 1.2) : 40 + r() * (this.H - 80);
      if (!this.free(x, y) || !this.reachable(x, y) || Math.hypot(x - g.x, y - g.y) < (this.wild ? 200 : 260) || (i < 70 && this.hidden(x, y))) continue;
      if (i < 60 && players.some(p => Math.hypot(x - p.x, y - p.y) < 240)) continue;
      return { x, y };
    }
    for (let i = 0; i < 400; i++) { const x = r() * this.W, y = r() * this.H; if (this.free(x, y) && (i < 300 ? this.reachable(x, y) : true)) return { x, y }; }
    return { x: this.W / 2, y: this.H / 2 };
  }
  private make(mob: StageMon, boss: boolean, at: { x: number; y: number }, lv: number, now: number) {
    const base = MONSTERS[mob.kind], st = this.wild ? wildStage(lv) : this.stage!;
    const elite = !boss && !base.animal && !this.wild && this.rnd() < 0.03;   // golden: the server's roll
    const max = isDivine(this.n) ? divMob(this.n, elite)!.hp : Math.max(1, Math.round(scaleStats(base, st.level, boss).hp * (elite ? 5 : 1) * (isHeaven(this.n) ? gearHp(st.level) * HEAVEN_MON.hp : 1)));   // (🌑 divine: fixed, systems/divine.ts)   // (💪 Fallen Heaven: tougher — director 23 Nov)   // (🪽 as tough as a Lv110 map's monsters on the players' own games)
    const m: SMon = { sid: this.sid++, mob, boss, elite, animal: !!base.animal, hp: max, max, dmg: {}, alive: true, x: at.x, y: at.y, hx: at.x, hy: at.y, dir: 0, mv: false,
      atT: -1e9, last: -1e9, hitT: 0, wanderT: 0, idle: false, fleeT: 0, spT: -1e9, chT: -1e9, chargeEnd: 0, cvx: 0, cvy: 0, join: now, stuck: 0 };
    if (isHeaven(this.n) || isDivine(this.n)) m.lv = st.level;   // (🪽 each game shows / is hit at this level; the pay uses it too)
    this.mons.set(m.sid, m); return m;
  }
  /** a player hit it: it turns on that player (game bolts away, and now and then kicks back) */
  hit(sid: number, by: string, now: number, players: SimPlayer[]) {
    const m = this.mons.get(sid); if (!m || !m.alive) return;
    if (this.raid?.fallen.has(by)) return;   // (director: a hero who fell in the raid is out — back on another device or not)
    const fresh = !m.hitT;
    m.hitT = now; m.tgt = by; m.lastHit = now;
    // director 15 Nov: hit one and its pack (the 5 nearest close by) rushes the player at once
    if (fresh && !m.animal && !m.boss && !m.wb) {
      [...this.mons.values()].filter(o => o !== m && o.alive && !o.animal && !o.boss && !o.wb && !o.hitT && Math.hypot(o.x - m.x, o.y - m.y) < PACK_R)
        .sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y)).slice(0, packN(this.stage?.level ?? 99))
        .forEach((o, i) => { const at = now + 100 + i * 90; this.later.push({ at, f: () => { if (o.alive && !o.hitT) { o.hitT = at; o.tgt = by; if (o.seek) { if (this.seekers.get(o.seek) === o.sid) this.seekers.delete(o.seek); o.seek = undefined; } } } }); });
    }
    if (m.seek) { if (this.seekers.get(m.seek) === m.sid) this.seekers.delete(m.seek); m.seek = undefined; }   // (hit: the old rush, no more slow walk)
    if (m.animal) {
      m.fleeT = now + 1100;
      const p = players.find(q => q.id === by), base = MONSTERS[m.mob.kind];
      if (p && this.rnd() < (base.stun ?? 0.25) && Math.hypot(m.x - p.x, m.y - p.y) < 48 && now - m.last > 2500) {
        m.last = now; m.atT = now; m.dir = dirOf(p.x - m.x, p.y - m.y);
        this.later.push({ at: now + 160, f: () => { if (m.alive) this.ev.atk.push({ to: by, sid, k: 'stun' }); } });
      }
    }
  }
  /** it died: gone from the list, back after a while somewhere else (a boss after 5 minutes at its meadow) */
  died(sid: number, now: number, players: number) {
    const m = this.mons.get(sid); if (!m) return; m.alive = false; this.mons.delete(sid);
    if (m.wb) { this.wbAt = isDivine(this.n) ? this.nextDiv(now) : isHeaven(this.n) || isFpk(this.n) ? Math.ceil((now + 1) / HEAVEN_BOSS_MS) * HEAVEN_BOSS_MS : now + this.between(WB.gap); return; }   // (🩸 Free PK too — director 2 Dec: "not every 10 minutes": after a death it waited 25-40)   // (🪽 the next on the next 10th minute)
    if (m.boss) { this.bossAt = now + BOSS_RESPAWN; return; }
    this.pending.push({ m, at: now + respawnMs(m.animal ? 12000 : 8000 + this.rnd() * 6000, players) });
  }
  /** the map fills up with the crowd: respawns on time, early ones when it runs low, more monsters for more players */
  private keepUp(now: number, players: SimPlayer[]) {
    const st = this.stage; if (!st) return;
    const lv = Math.max(1, ...players.map(p => p.lv)), base = this.wild ? 40 : st.count, target = monTarget(base, players.length);
    this.roaming(now, players);
    if (!this.regular) return;
    const common = [...this.mons.values()].filter(m => !m.boss), alive = common.length;
    this.pending.sort((a, b) => a.at - b.at);
    let early = alive < lowWater(target) ? 3 : 0, k = 0;
    while (this.pending.length && k < 4 && (this.pending[0].at <= now || early-- > 0)) {
      const { m } = this.pending.shift()!; k++;
      if (common.length + 1 <= target) common.push(this.make(m.mob, false, this.spot(players), lv, now));
    }
    for (let i = common.length + this.pending.length; i < target && k < 4; i++, k++) {
      const mob = this.wild ? WILD_GAME[i % 3 === 0 ? 1 : 0] : mobFor(st, this.rnd());
      common.push(this.make(mob, false, this.spot(players), lv, now));
    }
    const bm = this.grid.clear.find(c => c.boss);
    void bm;   // (land bosses are gone — director: the roaming boss took their place)
  }
  private between(r: readonly [number, number]) { return r[0] + this.rnd() * (r[1] - r[0]); }
  /** the roaming boss: comes, stays a while, goes (only on monster maps, only while somebody is there) */
  private roaming(now: number, players: SimPlayer[]) {
    if (this.wild || !this.stage || !players.length) return;
    const dv = isDivine(this.n), hv = isHeaven(this.n), fp = isFpk(this.n), next10 = (t: number) => dv ? this.nextDiv(t) : Math.ceil((t + 1) / HEAVEN_BOSS_MS) * HEAVEN_BOSS_MS;   // (🌑 divine: every 15th minute)   // (🪽 Fallen Heaven: its boss on every 10th minute of the clock — director 22 Nov)
    if (!this.wbAt) { this.wbAt = hv || fp || dv ? next10(now) : now + this.between(WB.first); return; }   // (🩸 Free PK: on every 10th minute too)
    if ((hv || fp || dv) && this.wbAt % (dv ? DIV_BOSS_EVERY : HEAVEN_BOSS_MS) !== 0 && ![...this.mons.values()].some(m => m.wb)) this.wbAt = next10(now);   // (a time kept from the old 25-40 min rule, or restored after a restart: back on the 10th minute)
    const cur = [...this.mons.values()].find(m => m.wb);
    // director 15 Nov: the roaming boss drifts toward where most players are (its home moves ~100 px every 15 s, it walks there)
    if (cur && !cur.hitT && now > (cur.driftT ?? 0)) {
      cur.driftT = now + 15000; const c = this.crowd(players);
      if (c) { const dx = c.x - cur.hx, dy = c.y - cur.hy, dd = Math.hypot(dx, dy);
        if (dd > 260) { const k = Math.min(100, dd - 220) / dd, nx = cur.hx + dx * k, ny = cur.hy + dy * k; if (this.free(nx, ny)) { cur.hx = nx; cur.hy = ny; } } }
    }
    // (player report 27 Nov: "we were all hitting it and it left the map") it leaves only when nobody has hit it for a while —
    //  nobody since it came (WB.idle), or its time is up and the fight has stopped (a minute without a hit). Before, a boss
    //  older than 3 min left the moment its fight flag dropped for a beat (its charge, a hero backing off)
    if (cur) { const since = now - (cur.lastHit ?? cur.join); if (since > WB.idle || (now > (cur.until ?? 0) && since > 60000 && !cur.hitT)) { this.mons.delete(cur.sid); this.ev.wb.push({ k: 'leave', sid: cur.sid, key: cur.mob.key, name: cur.mob.name, x: Math.round(cur.x), y: Math.round(cur.y) }); this.wbAt = hv || fp || dv ? next10(now) : now + this.between(WB.gap); } return; }
    if (!this.warned && now >= this.wbAt - 60000) { this.warned = true; this.ev.wb.push({ k: 'warn', sid: 0, key: '', name: '', x: 0, y: 0 }); }   // a minute's warning
    if (now < this.wbAt) return;
    this.warned = false;
    if (dv) { this.divSpawn(now, players); return; }
    const mob = hv ? HEAVEN_LAND.boss : fp ? LANDS[Math.floor(this.rnd() * LANDS.length)].boss : LANDS[Math.floor(this.rnd() * LANDS.length)].boss, w0 = fp ? wbStats(FPK_BOSS.lv, [], mob, 1) : wbStats(this.stage.level, players.map(p => p.lv), mob, hv ? 40 : WB.maxPlayers), w = hv ? { ...w0, hp: Math.round(w0.hp * HEAVEN_BOSS.hp) } : fp ? { ...w0, hp: Math.round(w0.hp * FPK_BOSS.hp), atk: Math.round(w0.atk * FPK_BOSS.atk) } : w0, at = this.nearCrowd(players) ?? this.spot(players);   // (🩸 Free PK: one fixed HP — never by who is here)
    const m: SMon = { sid: this.sid++, mob, boss: true, elite: false, animal: false, hp: w.hp, max: w.hp, dmg: {}, alive: true, x: at.x, y: at.y, hx: at.x, hy: at.y, dir: 0, mv: false,
      atT: -1e9, last: -1e9, hitT: 0, wanderT: 0, idle: false, fleeT: 0, spT: -1e9, chT: -1e9, chargeEnd: 0, cvx: 0, cvy: 0, join: now, stuck: 0, wb: true, lv: w.lv, until: now + WB.life };
    this.mons.set(m.sid, m);
    this.ev.wb.push({ k: 'spawn', sid: m.sid, key: mob.key, name: mob.name, x: Math.round(at.x), y: Math.round(at.y) });
  }
  /** the middle of the biggest group of living players on the map (null: nobody) */
  private crowd(players: SimPlayer[]) {
    const live = players.filter(p => p.hp > 0); if (!live.length) return null;
    let best = live[0], bn = 0;
    for (const p of live) { const n = live.filter(q => Math.hypot(q.x - p.x, q.y - p.y) < 450).length; if (n > bn) { bn = n; best = p; } }
    const g = live.filter(q => Math.hypot(q.x - best.x, q.y - best.y) < 450);
    return { x: g.reduce((a, q) => a + q.x, 0) / g.length, y: g.reduce((a, q) => a + q.y, 0) / g.length, n: g.length };
  }
  /** a free spot 280-420 px from the crowd (close enough to be seen coming, not on top of anybody) */
  private nearCrowd(players: SimPlayer[]) {
    const c = this.crowd(players); if (!c) return null; const g = this.grid.gate;
    for (let i = 0; i < 40; i++) {
      const a = this.rnd() * Math.PI * 2, d = 280 + this.rnd() * 140, x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d * 0.8;
      if (x < 40 || y < 40 || x > this.W - 40 || y > this.H - 40 || !this.free(x, y) || !this.reachable(x, y) || this.hidden(x, y) || Math.hypot(x - g.x, y - g.y) < 260 || players.some(p => Math.hypot(x - p.x, y - p.y) < 220)) continue;
      return { x, y };
    }
    return null;
  }
  private step(m: SMon, x: number, y: number) {
    if (m.wbg) { if (!inWbArena(x, m.y, this.W, this.H, 0.9)) x = m.x; if (!inWbArena(x, y, this.W, this.H, 0.9)) y = m.y; }   // (🌋 the world boss never leaves the round arena — it stops at its edge)
    let moved = false;
    if (this.free(x, m.y)) { m.x = x; moved = true; }
    if (this.free(m.x, y)) { m.y = y; moved = true; }
    return moved;
  }
  /** one beat of the map (5 a second): who moves where, who strikes whom */
  tick(now: number, players: SimPlayer[]): SimEvents {
    this.ev = { atk: [], fx: [], wb: [] };
    const dt = Math.min(0.5, Math.max(0, (now - (this.last || now)) / 1000)); this.last = now;
    const due = this.later.filter(l => l.at <= now); this.later = this.later.filter(l => l.at > now); for (const l of due) l.f();
    if (this.raid) { this.raidTick(now, dt, players); return this.ev; }
    if (isRaid(this.n)) return this.ev;   // (the raid map between raids: empty)
    if (isTeamDng(this.n)) { this.teamTick(now, players); for (const m of this.mons.values()) this.think(m, now, dt, players); return this.ev; }
    if (isWbMap(this.n)) { this.wbossTick(now, players); for (const m of this.mons.values()) this.think(m, now, dt, players); return this.ev; }
    if (isRelax(this.n)) { this.dummyTick(now, players); for (const m of this.mons.values()) this.think(m, now, dt, players); return this.ev; }   // (🕊 only the practice boss)
    this.keepUp(now, players);
    if (isDivine(this.n)) this.divTick(now);
    for (const m of this.mons.values()) this.think(m, now, dt, players);
    return this.ev;
  }
  private think(m: SMon, now: number, dt: number, players: SimPlayer[]) {
    const base = MONSTERS[m.mob.kind], reach = base.attackRange + m.mob.size * 0.2;
    if (m.wbg && m.runTo) {   // 🌋 the world boss runs to its new spot (nothing stops it on the way)
      const dx = m.runTo.x - m.x, dy = m.runTo.y - m.y, d = Math.hypot(dx, dy);
      if (d < 10) { m.runTo = undefined; m.mv = false; m.stuck = 0; return; }
      const ox = m.x, oy = m.y, sp = Math.min(d, WB_RUN * dt); this.step(m, m.x + dx / d * sp, m.y + dy / d * sp); m.dir = dirOf(dx, dy); m.mv = true;
      if (Math.hypot(m.x - ox, m.y - oy) < 0.3) { m.stuck += dt; if (m.stuck > 2) { m.runTo = undefined; m.stuck = 0; m.hx = m.x; m.hy = m.y; } } else m.stuck = 0;
      return;
    }
    let p = m.tgt ? players.find(q => q.id === m.tgt && q.hp > 0) : undefined;
    if (m.tgt && !p) { m.tgt = undefined; m.hitT = 0; }
    const tm = !!this.team && !this.team.done;
    if (tm && !p) {   // ⚔ (team dungeon) the waves come for the heroes: each one after the nearest living hero
      const q = players.filter(x => x.hp > 0).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
      if (q) { p = q; m.tgt = q.id; m.hitT = now - 2000; }
    }
    // director (14 Nov): ONE monster — the nearest — notices a hero walking close by and walks over slowly; it fights when
    // it gets there, and only a hero's hit makes it rush in (as before). Bosses, roaming bosses and animals never come.
    if (!p && !m.animal && !m.boss && !m.wb && !this.raid && now > (m.calmT ?? 0)) {   // (calmT: it just gave up a chase it could not finish)
      const dd = (q: SimPlayer) => Math.hypot(q.x - m.x, q.y - m.y);
      let q = m.seek ? players.find(x => x.id === m.seek && x.hp > 0) : undefined;
      if (m.seek && (!q || dd(q) > SEEK_GIVEUP)) { if (this.seekers.get(m.seek) === m.sid) this.seekers.delete(m.seek); m.seek = undefined; q = undefined; }
      if (!m.seek) {
        const taken = (id: string) => { const sid = this.seekers.get(id), o = sid != null ? this.mons.get(sid) : undefined; return !!o && o.alive && (o.seek === id || o.tgt === id); };   // (still walking over, or fighting that hero: the next waits)
        q = players.filter(x => x.hp > 0 && dd(x) < SIGHT && !taken(x.id)).sort((a, b) => dd(a) - dd(b))[0];
        if (q) { m.seek = q.id; this.seekers.set(q.id, m.sid); }
      }
      if (m.seek && q) {
        const base0 = MONSTERS[m.mob.kind], reach0 = base0.attackRange + m.mob.size * 0.2, d0 = dd(q);
        if (d0 <= reach0 + 4) { m.seek = undefined; p = q; m.tgt = q.id; m.hitT = now - 2000; }   // (there: it fights — no rush)
        else if (now - m.atT >= 500) {
          const sp = base0.speed * SEEK_SPEED * dt; this.step(m, m.x + (q.x - m.x) / d0 * sp, m.y + (q.y - m.y) / d0 * sp);
          m.dir = dirOf(q.x - m.x, q.y - m.y); m.mv = true; return;
        }
      }
    }
    const dx = p ? p.x - m.x : 0, dy = p ? p.y - m.y : 0, dist = p ? Math.hypot(dx, dy) : Infinity;
    if (m.hitT > 0 && dist > 320 && !tm) { m.hitT = 0; m.tgt = undefined; p = undefined; }
    const angry = m.hitT > 0 && !m.animal && !!p, aggro = !angry ? 0 : tm ? 1e9 : m.boss ? 260 : 130;
    m.mv = false;
    // a boss's charge in flight: it rushes on, stopping at a wall
    if (m.chargeEnd > now && (m.cvx || m.cvy)) {
      const ox = m.x, oy = m.y; this.step(m, m.x + m.cvx * dt, m.y + m.cvy * dt);
      if (m.x === ox && m.y === oy) { m.cvx = m.cvy = 0; } m.mv = true; return;
    }
    const busy = now - m.atT < (m.boss ? 750 : 500) || now - m.spT < 1300 || m.chargeEnd > now;
    if (!angry && !busy) {
      let tx = 0, ty = 0; const fleeing = m.animal && m.fleeT > now && !!p;
      if (fleeing) { tx = -dx / Math.max(1, dist); ty = -dy / Math.max(1, dist); }
      else {
        if (!m.wanderT || now > m.wanderT) { m.wanderT = now + 1500 + this.rnd() * 2500; m.dir = Math.floor(this.rnd() * 8); m.idle = this.rnd() < 0.5; }
        if (!m.idle) { tx = Math.sin(m.dir * Math.PI / 4) * 0.35; ty = Math.cos(m.dir * Math.PI / 4) * 0.35; }
      }
      if (tx || ty) {
        const sp = (fleeing ? Math.min(base.speed * 1.4, 84) : base.speed * 1.25) * dt, nx = m.x + tx * sp, ny = m.y + ty * sp, lim = fleeing ? 220 : m.boss ? 60 : WANDER;
        if (this.free(nx, m.y) && Math.abs(nx - m.hx) < lim) m.x = nx; else if (!fleeing) m.wanderT = 0;
        if (this.free(m.x, ny) && Math.abs(ny - m.hy) < lim * 0.75) m.y = ny; else if (!fleeing) m.wanderT = 0;
        m.dir = dirOf(tx, ty); m.mv = true;
      }
    }
    const ox = m.x, oy = m.y; let want: 'chase' | 'home' | '' = '';
    const homeD = Math.hypot(m.hx - m.x, m.hy - m.y), wanderLim = m.boss ? 60 : WANDER;
    if (angry && p && !busy && dist < aggro && dist > reach * 0.8 && now - m.hitT > 120) {
      want = 'chase';
      const rush = now - m.hitT < 1600;
      const sp = Math.min(dist - reach * 0.7, (rush && m.boss ? Math.min((base.speed + 20) * 1.4, 72) : Math.min((base.speed + 8) * 1.35, 96) * (m.boss ? 1 : 0.85)) * dt);   // (stops at arm's length, never on top of the player; 27 Nov: no sprint for plain monsters — their chase pace)
      this.step(m, m.x + dx / dist * sp, m.y + dy / dist * sp); m.dir = dirOf(dx, dy); m.mv = true;
    } else if (!busy && ((m.hitT > 0 && !m.animal && dist >= aggro) || (!angry && !(m.animal && m.fleeT > now) && homeD > wanderLim + 30))) {
      // back home: after a chase, or a calm one that strayed (a fleeing animal, a charge) far from its spot
      const bx = m.hx - m.x, by = m.hy - m.y, bd = Math.hypot(bx, by);
      if (bd > 6) { want = 'home'; const sp = base.speed * 0.6 * dt; this.step(m, m.x + bx / bd * sp, m.y + by / bd * sp); m.dir = dirOf(bx, by); m.mv = true; }
    }
    // stuck on a corner (tried for 3 s, went nowhere): a chase is given up; on the way home it is simply back home
    if (want && Math.hypot(m.x - ox, m.y - oy) < 0.3) m.stuck += dt; else m.stuck = 0;
    if (m.stuck > 3) {
      m.stuck = 0;
      if (want === 'chase') { if (tm) { const ox2 = m.x, oy2 = m.y, a = this.rnd() * Math.PI * 2; this.step(m, m.x + Math.cos(a) * 24, m.y + Math.sin(a) * 24); if (m.x === ox2 && m.y === oy2) { m.tgt = undefined; } return; } m.hitT = 0; m.tgt = undefined; m.calmT = now + 8000; return; }   // (⚔ a wave never gives up: a sidestep round the corner)
      m.x = m.hx; m.y = m.hy; m.hitT = 0; m.tgt = undefined; m.calmT = now + 8000; m.mv = false; return;
    }
    if (!angry || !p) return;
    const who = p.id, sid = m.sid;
    // boss: a blast on the ground where the player stands (everyone inside when it goes off is hit)
    const fpB = m.wb && isFpk(this.n);   // (🩸 Free PK's boss — director 1 Dec: "skills all out, spectacular": blasts twice as often, on up to 3 heroes at once)
    if (m.boss && dist < 200 && now - m.spT > (fpB ? 3500 : 6500)) {
      m.spT = now; m.atT = now + 600; m.dir = dirOf(dx, dy);
      const spots = fpB ? [p, ...this.lastPlayers.filter(q => q.id !== p.id && q.hp > 0 && Math.hypot(q.x - m.x, q.y - m.y) < 260).slice(0, 2)].map(q => ({ x: q.x, y: q.y })) : [{ x: p.x, y: p.y }];
      for (const sp of spots) {
        const cx = sp.x, cy = sp.y;
        this.ev.fx.push({ sid, k: 'special', x: Math.round(cx), y: Math.round(cy) });
        this.later.push({ at: now + (m.wbg ? WB_SPECIAL_MS : 1100), f: () => { if (!m.alive) return; for (const q of this.lastPlayers) if (q.hp > 0 && Math.hypot((q.x - cx) / 46, (q.y - cy) / 27.6) < 1) this.ev.atk.push({ to: q.id, sid, k: 'special' }); } });
      }
    }
    // boss: kept at a distance, it flares and charges at where the player stood
    if (m.boss && !busy && now - m.spT > 1500 && dist > reach + 40 && dist < 230 && now - m.chT > (fpB ? 3000 : 5500)) {
      m.chT = now; m.chargeEnd = now + (m.wbg ? WB_CHARGE_HIT + 80 : 900); m.dir = dirOf(dx, dy); const tx = p.x, ty = p.y;
      this.ev.fx.push({ sid, k: 'charge', x: Math.round(tx), y: Math.round(ty) });
      this.later.push({ at: now + (m.wbg ? WB_CHARGE_WIND : 380), f: () => { if (!m.alive) return; const ax = tx - m.x, ay = ty - m.y, ad = Math.max(1, Math.hypot(ax, ay)), go = Math.max(0, Math.min(ad - reach * 0.6, 150)); m.cvx = ax / ad * go / 0.42; m.cvy = ay / ad * go / 0.42; m.chargeEnd = now + 800; } });
      this.later.push({ at: now + (m.wbg ? WB_CHARGE_HIT : 820), f: () => { m.cvx = m.cvy = 0; const q = this.lastPlayers.find(o => o.id === who); if (m.alive && q && q.hp > 0 && Math.hypot(q.x - m.x, q.y - m.y) < reach + 18) this.ev.atk.push({ to: who, sid, k: 'charge' }); } });
      return;
    }
    // a swing (or a shot) at the one it chases; the hit lands a moment later if they are still in reach
    if (dist <= reach && now - m.last > base.attackCooldown / (m.rage ? 1.3 : 1) && !(m.chargeEnd > now)) {
      m.last = now; m.atT = now; m.dir = dirOf(dx, dy);
      this.later.push({ at: now + (base.ranged ? 560 : 220), f: () => {
        const q = this.lastPlayers.find(o => o.id === who);
        if (m.alive && q && q.hp > 0 && Math.hypot(q.x - m.x, q.y - m.y) <= reach + (base.ranged ? 80 : 30)) this.ev.atk.push({ to: who, sid, k: base.ranged ? 'shot' : 'hit' });
      } });
    }
  }
  // ---------------------------------------------------------------- ⚔ the village raid
  raid: RaidRun | null = null;
  /** the raid begins (the room calls it once at the planned time): sized by the heroes here now */
  startRaid(at: number, players: SimPlayer[]) {
    const alive = players.filter(p => p.hp > 0), n = Math.max(1, alive.length), lvs = alive.map(p => p.lv).sort((a, b) => a - b);
    const lv = Math.min(100, lvs.length ? lvs[lvs.length - 1] : 1),   // (the band's strongest hero)
      total = raidTotal(), hp = raidBldHp(total);
    this.mons.clear(); this.pending = [];
    this.raid = { at, end: at + RAID_SECS * 1000, wave: 0, lv, defenders: n, total, spawned: 0, blds: RAID_BLD.map(b => ({ ...b, hp, max: hp })), kills: {}, done: false, won: false, told: false, queue: [], fallen: new Set() };
  }
  /** who killed a raider: each player with a fair share of its damage counts one kill */
  raidKill(sh: Record<string, number>) { const r = this.raid; if (!r) return; for (const [k, v] of Object.entries(sh)) if (v >= 0.1 && !r.fallen.has(k)) r.kills[k] = (r.kills[k] ?? 0) + 1; }
  /** a wave arrives at the edges (it walks in as the map has room: RAID_ALIVE_MAX at once) */
  private raidWave(players: SimPlayer[]) {
    const r = this.raid!, n = Math.max(1, players.filter(p => p.hp > 0).length);
    if (n > r.defenders) r.defenders = n;   // (later waves: HP follows the heroes who came since)
    r.lv = Math.min(100, Math.max(r.lv, ...players.filter(p => p.hp > 0).map(p => p.lv)));
    // director: not all 100 at once — groups of 25, 2 seconds apart, each from one edge
    const t0 = r.at + r.wave * RAID_WAVE_GAP;
    for (let i = 0; i < RAID_WAVE_SIZE; i++) { const g = Math.floor(i / RAID_GROUP); r.queue.push({ wave: r.wave, at: t0 + g * RAID_GROUP_GAP, gate: (g + r.wave) % RAID_GATES.length }); }
    r.wave++;
  }
  private raidSpawnOne(now: number, players: SimPlayer[], wave: number, gate: number) {
    const r = this.raid!, i = r.spawned, mobs = RAID_LAND.mobs;
    const g = RAID_GATES[gate], mob = mobs[Math.floor(this.rnd() * mobs.length)];
    let at = { x: g.x + (this.rnd() - 0.5) * 120, y: g.y + (this.rnd() - 0.5) * 120 };
    for (let k = 0; k < 20 && !this.free(at.x, at.y); k++) at = { x: g.x + (this.rnd() - 0.5) * 200, y: g.y + (this.rnd() - 0.5) * 200 };
    if (!this.free(at.x, at.y)) at = this.spot(players);
    const max = raidHp(mob.kind, r.lv, r.defenders, wave);
    const m: SMon = { sid: this.sid++, mob, boss: false, elite: false, animal: false, hp: max, max, dmg: {}, alive: true, x: at.x, y: at.y, hx: at.x, hy: at.y, dir: 0, mv: false,
      atT: -1e9, last: -1e9, hitT: 0, wanderT: 0, idle: false, fleeT: 0, spT: -1e9, chT: -1e9, chargeEnd: 0, cvx: 0, cvy: 0, join: now, stuck: 0, lv: r.lv, wave,
      role: (i * RAID_BLD_SHARE) % 1 < RAID_BLD_SHARE ? 'bld' : 'hero' };   // (an even mix: 55% go for the buildings)
    this.mons.set(m.sid, m); r.spawned++;
  }
  private raidTick(now: number, dt: number, players: SimPlayer[]) {
    const r = this.raid!; if (r.done) return;
    if (now < r.at) return;
    while (r.wave < RAID_WAVES && now >= r.at + r.wave * RAID_WAVE_GAP) this.raidWave(players);
    let alive = [...this.mons.values()].filter(m => m.alive).length;
    while (r.queue.length && r.queue[0].at <= now && alive < RAID_ALIVE_MAX) { const q = r.queue.shift()!; this.raidSpawnOne(now, players, q.wave, q.gate); alive++; }
    for (const m of this.mons.values()) this.raidThink(m, now, dt, players);
    const standing = r.blds.some(b => b.hp > 0), cleared = r.wave >= RAID_WAVES && !r.queue.length && alive === 0;
    if (now - r.at > 3000) for (const p of players) if (p.hp <= 0) r.fallen.add(p.id);
    const wiped = now - r.at > 5000 && players.every(p => p.hp <= 0 || r.fallen.has(p.id));   // (director: every defender has fallen — or left — the raid ends, all go home)
    if (now >= r.end || cleared || !standing || wiped) { r.done = true; r.won = cleared; this.mons.clear(); r.queue = []; }
  }
  private raidThink(m: SMon, now: number, dt: number, players: SimPlayer[]) {
    const r = this.raid!, base = MONSTERS[m.mob.kind], reach = base.attackRange + m.mob.size * 0.2;
    m.mv = false;
    if (now - m.atT < 500) return;
    // a hero-hunter: the nearest standing hero (or the one who hit it); none left = it goes for the buildings
    let p: SimPlayer | undefined;
    if (m.role === 'hero' || (m.hitT && now - m.hitT < 4000)) {
      const live = players.filter(q => q.hp > 0 && !r.fallen.has(q.id));
      p = (m.tgt ? live.find(q => q.id === m.tgt) : undefined) ?? live.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
      if (p && m.role === 'bld' && Math.hypot(p.x - m.x, p.y - m.y) > 140) p = undefined;   // (a building-breaker turns on a hero only close by)
    }
    let tx: number, ty: number, stop: number, hitB: RaidRun['blds'][number] | null = null;
    if (p) { tx = p.x; ty = p.y; stop = reach; }
    else {
      const bs = r.blds.filter(b => b.hp > 0); if (!bs.length) return;
      const b = bs.sort((a, c) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(c.x - m.x, c.y - m.y))[0];
      tx = b.x; ty = b.y + 18; stop = reach + 46; hitB = b;
    }
    const dx = tx - m.x, dy = ty - m.y, dist = Math.hypot(dx, dy);
    if (dist > stop) {
      const sp = Math.min(dist - stop * 0.8, raidSpeed(base.speed, m.wave ?? 0) * dt), ox = m.x, oy = m.y;
      this.step(m, m.x + dx / dist * sp, m.y + dy / dist * sp); m.dir = dirOf(dx, dy); m.mv = true;
      if (Math.hypot(m.x - ox, m.y - oy) < 0.3) { m.stuck += dt; if (m.stuck > 1.5) { m.stuck = 0; const a = this.rnd() * Math.PI * 2; this.step(m, m.x + Math.cos(a) * 24, m.y + Math.sin(a) * 24); } } else m.stuck = 0;
      return;
    }
    if (now - m.last < base.attackCooldown) return;
    m.last = now; m.atT = now; m.dir = dirOf(dx, dy);
    const sid = m.sid;
    if (hitB) { const b = hitB; this.later.push({ at: now + 260, f: () => { if (m.alive && b.hp > 0) b.hp = Math.max(0, b.hp - 1); } }); return; }
    const who = p!.id;
    this.later.push({ at: now + (base.ranged ? 560 : 220), f: () => {
      const q = this.lastPlayers.find(o => o.id === who);
      if (m.alive && q && q.hp > 0 && Math.hypot(q.x - m.x, q.y - m.y) <= reach + (base.ranged ? 80 : 30)) this.ev.atk.push({ to: who, sid, k: base.ranged ? 'shot' : 'hit' });
    } });
  }
  // ---------------------------------------------------------------- ⚔ the team dungeon (maps 561-563)
  team: TeamRun | null = null; private tdWait = 0;
  /** heroes here: the run starts TD_START_MS after the second one arrives; waves one after another, then the boss; the clock */
  private teamTick(now: number, players: SimPlayer[]) {
    if (!this.team) {
      if (players.length < TD_MIN) { this.tdWait = 0; return; }
      if (!this.tdWait) { this.tdWait = now + TD_START_MS; return; }
      if (now < this.tdWait) return;
      const k = Math.min(TD_MAX, players.length), lv = tdLevel(players.map(p => p.lv), this.n);
      this.stage = tdStage(this.n, lv);
      this.team = { at: now, end: now + TD_SECS * 1000, k, lv, wave: 0, boss: false, bossSid: 0, done: false, won: false, told: false, hit: new Set(), endT: 0 };
      this.teamWave(now, players); return;
    }
    const t = this.team;
    if (t.done) { if (!players.length) { this.team = null; this.tdWait = 0; this.mons.clear(); } return; }   // (everyone gone: the room is fresh for the next run)
    if (!players.length || now >= t.end) { this.teamOver(now, false); return; }   // (time up — or every hero left)
    const alive = [...this.mons.values()].filter(m => m.alive).length;
    if (!alive && !t.boss) { if (t.wave < TD_WAVES.length) this.teamWave(now, players); else this.teamBoss(now, players); }
  }
  private teamOver(now: number, won: boolean) { const t = this.team!; t.done = true; t.won = won; t.endT = now; if (!won) this.mons.clear(); }
  /** the next wave: around the heroes (out of reach for a moment), every one coming at once */
  private teamWave(now: number, players: SimPlayer[]) {
    const t = this.team!, st = this.stage!, k = TD_STAGE_K[tdIdx(this.n)];
    for (let i = 0; i < TD_WAVES[t.wave]; i++) {
      const mob = st.land.mobs[Math.floor(this.rnd() * st.land.mobs.length)], at = this.nearCrowd(players) ?? this.spot(players), m = this.make(mob, false, at, t.lv, now);
      const sc = scaleStats(MONSTERS[mob.kind], t.lv, false); m.max = m.hp = Math.max(1, Math.round(sc.hp * gearHp(t.lv) * TD_MOB.hp * k * tdMobHpK(t.k) * (m.elite ? 3 : 1) * (1 + 0.15 * t.wave)));
      m.lv = t.lv;
    }
    t.wave++;
  }
  private teamBoss(now: number, players: SimPlayer[]) {
    const t = this.team!, mob = this.stage!.land.boss, at = this.nearCrowd(players) ?? this.spot(players), m = this.make(mob, true, at, t.lv, now);
    const sc = scaleStats(MONSTERS[mob.kind], t.lv, true); m.max = m.hp = Math.max(1, Math.round(sc.hp * wbGear(t.lv) * TD_BOSS.hp * TD_STAGE_K[tdIdx(this.n)] * tdBossHpK(t.k)));
    m.lv = t.lv; t.boss = true; t.bossSid = m.sid;
    this.ev.wb.push({ k: 'spawn', sid: m.sid, key: mob.key, name: mob.name, x: Math.round(at.x), y: Math.round(at.y) });
  }
  /** (the room, on a kill) the boss fell: the run is won */
  teamKill(sid: number, now: number) { const t = this.team; if (t && !t.done && t.boss && sid === t.bossSid) { this.teamOver(now, true); this.mons.clear(); } }
  // ---------------------------------------------------------------- 🌋 the world boss (map WBOSS_N)
  /** set by the room: the event is open and the boss alive; its HP left and full HP (the room keeps the real totals) */
  wbOn = false; wbHp = 0; wbMax = 0; private wbMoveAt = 0;
  /** the world boss: comes when the event is open, runs to a new spot now and then, slams the ground under several heroes at
   *  once — faster and on more heroes as its HP drops (half: x1.3, a quarter: x1.8) */
  private wbossTick(now: number, players: SimPlayer[]) {
    let b = [...this.mons.values()].find(m => m.wbg);
    if (!this.wbOn || this.wbHp <= 0) { if (b) this.mons.delete(b.sid); return; }
    if (!b) {
      if (!players.length) return;
      const at = this.wbSpot(null) ?? { x: this.W / 2, y: this.H / 2 };
      b = { sid: this.sid++, mob: WB_LAND.boss, boss: true, elite: false, animal: false, hp: this.wbHp, max: this.wbMax, dmg: {}, alive: true, x: at.x, y: at.y, hx: at.x, hy: at.y, dir: 0, mv: false,
        atT: -1e9, last: -1e9, hitT: 0, wanderT: 0, idle: false, fleeT: 0, spT: -1e9, chT: -1e9, chargeEnd: 0, cvx: 0, cvy: 0, join: now, stuck: 0, wb: true, wbg: true, lv: 100 };
      this.mons.set(b.sid, b); this.wbMoveAt = now + 20000; return;
    }
    b.max = this.wbMax;   // (the back office may change the full HP)
    const frac = b.hp / Math.max(1, b.max), rage = frac < 0.25 ? 2 : frac < 0.5 ? 1 : 0;
    // 🏃 off to another spot (director: "it runs and moves, it doesn't stand still") — a red flare first, then it runs
    if (!b.runTo && now >= this.wbMoveAt && players.some(p => p.hp > 0)) {
      const to = this.wbSpot(b);
      if (to) { b.runTo = to; b.hx = to.x; b.hy = to.y; b.hitT = 0; b.tgt = undefined; this.ev.fx.push({ sid: b.sid, k: 'charge', x: Math.round(to.x), y: Math.round(to.y) }); }
      this.wbMoveAt = now + (rage === 2 ? 13000 : rage ? 17000 : 22000) + this.rnd() * 8000;
    }
    // 💥 the ground bursts under several heroes at once
    const near = players.filter(p => p.hp > 0 && Math.hypot(p.x - b!.x, p.y - b!.y) < 420);
    if (!b.runTo && near.length && now - (b.qT ?? 0) > (rage === 2 ? 4500 : rage ? 6000 : 8000)) {
      b.qT = now; b.atT = now + 600; const sid = b.sid, boss = b;
      const pick = [...near].sort(() => this.rnd() - 0.5).slice(0, rage === 2 ? 6 : rage ? 4 : 3);
      for (const p of pick) {
        const cx = p.x, cy = p.y; this.ev.fx.push({ sid, k: 'special', x: Math.round(cx), y: Math.round(cy) });
        this.later.push({ at: now + 1100, f: () => { if (!boss.alive) return; for (const q of this.lastPlayers) if (q.hp > 0 && Math.hypot((q.x - cx) / 46, (q.y - cy) / 27.6) < 1) this.ev.atk.push({ to: q.id, sid, k: 'special' }); } });
      }
    }
  }
  /** 🕊 (director 15 Dec: "a boss in the Relax room so players can really test — the same as the world boss, it just never dies,
   *  no points, no rewards") the world boss's own moves and blows; here only while someone is in, and it is full again when nearly down */
  private dummyTick(now: number, players: SimPlayer[]) {
    const b = [...this.mons.values()].find(m => m.dummy);
    this.wbOn = players.length > 0; this.wbMax = DUMMY_HP; this.wbHp = b ? Math.max(1, b.hp) : DUMMY_HP;
    this.wbossTick(now, players);
    const nb = [...this.mons.values()].find(m => m.wbg); if (nb) { nb.dummy = true; if (nb.hp < nb.max * DUMMY_REFILL) nb.hp = nb.max; }
  }
  /** a free open spot 260-650 px from the boss (or anywhere for the first one), away from the edges and the way in */
  private wbSpot(b: SMon | null) {
    const g = this.grid.gate;
    for (let i = 0; i < 80; i++) {
      const x = 140 + this.rnd() * (this.W - 280), y = 140 + this.rnd() * (this.H - 280);
      if (!inWbArena(x, y, this.W, this.H, 0.8) || !this.free(x, y) || !this.reachable(x, y) || Math.hypot(x - g.x, y - g.y) < 240) continue;   // (inside the arena only)
      if (b) { const d = Math.hypot(x - b.x, y - b.y); if (d < 260 || d > 650) continue; }
      return { x, y };
    }
    return null;
  }
  /** the players as of the last beat (for hits that land later) */
  lastPlayers: SimPlayer[] = [];
  /** 🪽 (Fallen Heaven) this room's level band (0-based); -1 elsewhere */
  band = -1;
  run(now: number, players: SimPlayer[]) {
    if (this.band >= 0 && players.length) { const lv = heavenLevel(this.band, players.map(p => p.lv)); if (lv !== this.stage?.level) this.stage = heavenStage(lv); }   // (🪽 the monsters follow the heroes here, inside the band)
    this.lastPlayers = players; return this.tick(now, players);
  }
  /** the roaming boss here, alive (or null) */
  boss() { return [...this.mons.values()].find(m => m.alive && m.wb) ?? null; }
  /** someone is near the roaming boss or fighting it: the room must move it; nobody = it stands still and the room sleeps */
  bossNear(now: number, players: SimPlayer[]) {
    const b = this.boss(); if (!b) return false;
    return (b.hitT > 0 && now - b.hitT < 8000) || players.some(p => Math.hypot(p.x - b.x, p.y - b.y) < WB.near);
  }
  /** (only the roaming boss here) nothing to move until this time: the room can sleep and wake a minute before the
   *  boss's warning. 0 = keep ticking now; Infinity = nothing will ever come (the Deepwild) */
  quietUntil(now: number) {
    if (isRaid(this.n)) return this.raid && !this.raid.done ? 0 : Infinity;
    if (isWbMap(this.n)) return this.wbOn ? 0 : Infinity;
    if (isRelax(this.n)) return [...this.mons.values()].some(m => m.alive) ? 0 : Infinity;   // (🕊 the practice boss moves while someone is in; a hero's step wakes the room)
    if (isTeamDng(this.n)) return 0;   // (⚔ the run's clock and the start count need every beat)   // (🌋 the world boss: always moving while the event is on)
    if (this.regular || [...this.mons.values()].some(m => m.alive)) return 0;
    if (this.warned) return now < this.wbAt ? this.wbAt : 0;   // (warned: nothing to do until it arrives)
    if (this.wild || !this.stage) return Infinity;
    if (!this.wbAt) return 0;   // (the next boss is set on the next tick with a player here)
    const wake = this.wbAt - 61000; return now < wake ? wake : 0;
  }
  // ---------------------------------------------------------------- 💾 the roaming boss across a server restart
  /** (Tom / ผัดไข่เค็ม 4 Dec: "the boss's HP jumps back to full when the game updates") the boss being fought, as kept in
   *  the room's storage: an update restarts the room, and the boss comes back with the HP it had (Fallen Heaven + divine maps) */
  bossSnap(): BossSnap | null {
    if (!(isDivine(this.n) || isHeaven(this.n))) return null;
    const m = [...this.mons.values()].find(q => q.wb && q.alive && !q.wbg); if (!m) return null;
    return { key: m.mob.key, hp: Math.round(m.hp), max: m.max, until: m.until ?? 0, x: Math.round(m.x), y: Math.round(m.y), lv: m.lv ?? 0, sh: m.sh ?? 0, shDone: !!m.shDone, rage: !!m.rage, dmg: m.dmg };
  }
  /** put a kept boss back (only if none is here, it has not left yet, and it is this map's boss) */
  bossRestore(b: BossSnap | null | undefined, now: number) {
    if (!b || !b.hp || b.hp <= 0 || (b.until && b.until < now) || [...this.mons.values()].some(q => q.wb)) return false;
    const mob = isDivine(this.n) ? DIV_LANDS[divIdx(this.n)].boss : isHeaven(this.n) ? HEAVEN_LAND.boss : null;
    if (!mob || mob.key !== b.key) return false;
    const m: SMon = { sid: this.sid++, mob, boss: true, elite: false, animal: false, hp: Math.min(b.hp, b.max), max: b.max, dmg: b.dmg ?? {}, alive: true, x: b.x, y: b.y, hx: b.x, hy: b.y, dir: 0, mv: false,
      atT: -1e9, last: -1e9, hitT: 0, wanderT: 0, idle: false, fleeT: 0, spT: -1e9, chT: -1e9, chargeEnd: 0, cvx: 0, cvy: 0, join: now, stuck: 0, wb: true, lv: b.lv || undefined, until: b.until || now + WB.life };
    if (b.shDone) m.shDone = true; if (b.rage) m.rage = true;
    this.mons.set(m.sid, m); this.wbAt = this.wbAt || now;
    return true;
  }
  // ---------------------------------------------------------------- 🌑 the divine maps' boss (systems/divine.ts)
  private nextDiv(t: number) { return Math.ceil((t + 1) / DIV_BOSS_EVERY) * DIV_BOSS_EVERY; }
  /** the boss appears with its HP fixed for the heroes here now (never grows mid-fight) */
  private divSpawn(now: number, players: SimPlayer[]) {
    const mob = DIV_LANDS[divIdx(this.n)].boss!, b = divBoss(this.n, players.length)!, at = this.nearCrowd(players) ?? this.spot(players);
    const m: SMon = { sid: this.sid++, mob, boss: true, elite: false, animal: false, hp: b.hp, max: b.hp, dmg: {}, alive: true, x: at.x, y: at.y, hx: at.x, hy: at.y, dir: 0, mv: false,
      atT: -1e9, last: -1e9, hitT: 0, wanderT: 0, idle: false, fleeT: 0, spT: -1e9, chT: -1e9, chargeEnd: 0, cvx: 0, cvy: 0, join: now, stuck: 0, wb: true, lv: b.lv, until: now + WB.life };
    this.mons.set(m.sid, m);
    this.ev.wb.push({ k: 'spawn', sid: m.sid, key: mob.key, name: mob.name, x: Math.round(at.x), y: Math.round(at.y) });
  }
  /** a hit on a divine boss: the shield takes it first; returns the HP damage and the phase it entered ('' none) */
  divHit(m: SMon, n: number, now: number): { hp: number; phase: '' | 'shield' | 'broken' | 'rage' } {
    let phase: '' | 'shield' | 'broken' | 'rage' = '';
    if (m.sh && m.sh > 0) { const a = Math.min(m.sh, n); m.sh -= a; n -= a; if (m.sh <= 0) { m.sh = 0; m.shT = 0; phase = 'broken'; } if (n <= 0) return { hp: 0, phase }; }
    const was = m.hp; m.hp -= n;
    if (!m.shDone && m.hp > 0 && m.hp <= m.max * DIV_SHIELD_AT) { m.shDone = true; m.hp = Math.max(m.hp, Math.min(was, m.max * DIV_SHIELD_AT)); m.sh = Math.round(m.max * DIV_SHIELD_FRAC); m.shT = now + DIV_SHIELD_SECS * 1000; phase = 'shield'; }
    else if (!m.rage && m.hp > 0 && m.hp <= m.max * DIV_ENRAGE_AT) { m.rage = true; phase = 'rage'; }
    return { hp: was - m.hp, phase };
  }
  /** (tick) a shield not broken in time: the blast hits every hero on the map */
  private divTick(now: number) {
    for (const m of this.mons.values()) if (m.wb && m.sh && m.shT && now >= m.shT) {
      m.sh = 0; m.shT = 0; this.ev.wb.push({ k: 'blast', sid: m.sid, key: m.mob.key, name: m.mob.name, x: Math.round(m.x), y: Math.round(m.y) });
      for (const q of this.lastPlayers) if (q.hp > 0) this.ev.atk.push({ to: q.id, sid: m.sid, k: 'blast' });
    }
  }
  rows(now: number): Row[] {
    return [...this.mons.values()].filter(m => m.alive).map(m => [m.sid, m.mob.key, m.mob.kind, m.boss ? 1 : 0, m.elite ? 1 : 0, Math.round(m.x), Math.round(m.y), m.dir, m.mv ? 1 : 0, now - m.atT < 500 && now >= m.atT ? 1 : 0, m.max, Math.max(0, Math.round(m.hp)), m.lv ?? 0, m.wb ? 1 : 0]);
  }
}
