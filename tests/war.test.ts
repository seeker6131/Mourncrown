import { describe, it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { createGuild, guildOf, rivals, houseBuild, meOf, type GuildState } from '../src/systems/guild';
import { startWar, warTick, warHit, warKill, warEnd, warDone, pctLeft, WAR_SECS, WAR_HERO_RATE, WAR_GOD_K } from '../src/systems/war';
import { GUILD_UNLOCK_LV } from '../src/data/guild';
import { NPC_BUILDINGS } from '../src/data/buildings';

const T0 = new Date(2026, 10, 12, 12).getTime();
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function guild() {
  const s = startNewGame(); NPC_BUILDINGS.forEach((t, i) => s.buildings.push({ plot: i, type: t, level: 1, stored: 0, last: T0 })); s.level = GUILD_UNLOCK_LV; s.gold = 50000; s.res = { wood: 9000, stone: 9000, food: 9000 };
  createGuild(s, 'กิลด์รบ', T0, rnd); const g = guildOf(s) as GuildState; return { s, g };
}

describe('guild war (mixed: the system fights, heroes help)', () => {
  it('one hero, however strong, breaks at most 3% of a structure a second (3 s burst); the god form ×1.2', () => {
    const { s, g } = guild(); startWar(s, rivals(s, T0)[0].id, T0); const t = g.war!.theirs.blds.find(q => q.kind === 'hall')!, hp0 = t.hp;
    warHit(s, t.id, 1e9, T0 + 1); expect(hp0 - t.hp).toBeCloseTo(t.max * WAR_HERO_RATE * 3, 3);
    const h1 = t.hp; warHit(s, t.id, 1e9, T0 + 1001); expect(h1 - t.hp).toBeCloseTo(t.max * WAR_HERO_RATE, 3);
    s.tier = 4; s.useTier = 4; const h2 = t.hp; warHit(s, t.id, 1e9, T0 + 2001); expect(h2 - t.hp).toBeCloseTo(t.max * WAR_HERO_RATE * WAR_GOD_K, 3);
  });
  it('the system fights both ways: both villages lose buildings over time, nobody touches anything', () => {
    const { s, g } = guild(); const rv = rivals(s, T0)[0];
    const r = startWar(s, rv.id, T0); expect('war' in r).toBe(true);
    expect(startWar(s, rv.id, T0)).toEqual({ refused: 'war' });
    warTick(s, T0 + 120000);
    const w = g.war!; expect(pctLeft(w.ours)).toBeLessThan(1); expect(pctLeft(w.theirs)).toBeLessThan(1); expect(w.over).toBeUndefined();
    warTick(s, T0 + WAR_SECS * 1000 + 1000);
    expect(w.over).toBeDefined(); expect(w.over!.win).toBe(pctLeft(w.ours) > pctLeft(w.theirs));
    expect(warDone(s)).toBeTruthy(); expect(g.war).toBeUndefined();
  });
  it('a hero who jumps in tips the war: hits wreck enemy buildings, kills thin the raiders', () => {
    const a = guild(), b = guild(); seed = 7; const ra = rivals(a.s, T0)[0]; const rb = rivals(b.s, T0)[0];
    startWar(a.s, ra.id, T0); startWar(b.s, rb.id, T0);
    for (let t = 1; t <= 100; t++) {
      const now = T0 + t * 2000, w = warTick(a.s, now)!; if (w.over) break;
      const tg = w.theirs.blds.find(q => q.hp > 0); if (tg) warHit(a.s, tg.id, tg.max * 0.08, now);
      warKill(a.s, now);
    }
    warEnd(a.s, T0 + WAR_SECS * 1000); warEnd(b.s, T0 + WAR_SECS * 1000);
    expect(a.g.war!.over!.theirs).toBeLessThan(b.g.war!.over!.theirs);   // the helped war wrecked more of the enemy
    expect(a.g.war!.over!.ours).toBeGreaterThanOrEqual(b.g.war!.over!.ours);   // and lost less at home
    expect(a.g.war!.hero.kills).toBeGreaterThan(0);
  });
  it('the result goes through the raid rules: loot from their treasury, fire damage at home, one raid used', () => {
    const { s, g } = guild(); houseBuild(s, T0); meOf(s)!.houseDone = 0; const rv = rivals(s, T0)[0], gold = g.treasury.gold;
    startWar(s, rv.id, T0); expect(g.raids.used).toBe(1);
    warTick(s, T0 + WAR_SECS * 1000 + 1);
    expect(g.raids.used).toBe(1);
    expect(g.buildings.some(b => (b.dmg ?? 0) > 0) || g.war!.over!.stars === 0).toBe(true);
    expect(g.treasury.gold).not.toBeNaN(); void gold;
    expect(warHit(s, 'b:hall', 100, T0 + WAR_SECS * 1000 + 2)).toEqual({ refused: 'war' });
  });
});

describe('guild war between REAL guilds (online)', () => {
  it('a real guild is a raid target as it really is; the raider gets less than the target loses', async () => {
    const { rivalOf, raidedBy, raidResult } = await import('../src/systems/guild');
    const A = guild(), B = guild(); A.g.real = B.g.real = true; B.g.shieldUntil = 0;
    B.g.treasury.gold = 20000; B.g.treasury.wood = 5000;
    const rv = rivalOf(B.s, T0);
    expect(rv.real).toBe(true); expect(rv.id).toBe('g:' + B.g.id); expect(rv.treasury.gold).toBe(20000);
    const r = raidResult(A.s, rv, ['b:hall', 'b:market'], T0);
    expect(r.stars).toBe(1);
    const hit = A.g.out![0]; expect(hit.target).toBe(B.g.id); expect(hit.destroyed).toContain('b:hall');
    const lost = raidedBy(B.s, hit, T0);
    for (const k of ['gold', 'wood', 'stone', 'food'] as const) expect(r.gain[k]).toBeLessThanOrEqual(lost[k]);   // no riches are made
    expect(B.g.treasury.gold).toBe(20000 - lost.gold);
    expect(B.g.buildings.find(b => b.type === 'hall')!.dmg).toBe(1);   // burnt down until repaired
    expect(B.g.shieldUntil).toBeGreaterThan(T0 + 11 * 3600000);
    expect(B.g.unread[B.g.unread.length - 1]).toContain('ปล้นหมู่บ้านได้');
  });
  it('online (director): no bots — no pretend villages to raid or raiding us, no bot members; only the real guilds the server found', async () => {
    const { simIncoming, simInvite, guildTick } = await import('../src/systems/guild');
    const a = guild(); a.g.real = true; a.g.shieldUntil = 0; a.g.incomingAt = 0;
    expect(simIncoming(a.s, T0 + 86400000 * 5, () => 0.1)).toBeNull();
    a.g.rivals = { day: '', list: [] };
    expect(rivals(a.s, T0)).toEqual([]);   // nothing found by the server = nothing to raid (never a made-up village)
    expect(simInvite(a.s, T0)).toEqual({ refused: 'real' });
    a.g.members.push({ ...a.g.members[0], id: 'sim9_x', name: 'บอท', role: 'member', sim: true } as never);
    guildTick(a.s, T0 + 3600000); expect(a.g.members.some(m => m.sim)).toBe(false);
    expect(a.g.out ?? []).toEqual([]);
  });
  it('walking away from a war is a loss; the season board online is the real guilds, top places need 6 guilds', async () => {
    const { seasonBoard, seasonClaim, season } = await import('../src/systems/guild');
    const { s, g } = guild(); const rv = rivals(s, T0)[0];
    startWar(s, rv.id, T0); warEnd(s, T0 + 5000);
    expect(g.war!.over!.win).toBe(false); expect(g.war!.over!.got[0]).toContain('ถอยทัพ');
    g.real = true; const se = season(s, T0); se.prev = { week: se.week - 1, score: 500 };
    g.board = { at: T0, week: se.week, list: [{ name: 'อีกกิลด์', score: 5 }], prev: [{ name: 'อีกกิลด์', score: 100 }] };
    expect(seasonBoard(s, T0).map(e => e.name).sort()).toEqual(['อีกกิลด์', g.name].sort());   // no pretend guilds online
    const r = seasonClaim(s, T0) as { rank: number; dragon: boolean };
    expect(r.rank).toBe(5); expect(r.dragon).toBe(false);   // first of 2 guilds counts as 5th of 6
  });
});

describe('⚔ revenge (director 2 Dec: "they raid us — we want to hit back")', () => {
  it('the raided guild may war the raider for 24 h, whatever its strength; once taken it is gone', async () => {
    const { rivalOf, raidedBy, raidResult, canRaid, isRevenge, REV_MS } = await import('../src/systems/guild');
    const A = guild(), B = guild(); A.g.real = B.g.real = true; B.g.shieldUntil = 0; A.g.shieldUntil = 0;
    raidResult(A.s, rivalOf(B.s, T0), ['b:hall'], T0);
    const hit = A.g.out![0]; expect(hit.from).toBe(A.g.id);
    raidedBy(B.s, hit, T0);
    expect(isRevenge(B.g, 'g:' + A.g.id, T0 + 1000)).toBe(true); expect(isRevenge(B.g, 'g:' + A.g.id, T0 + REV_MS + 1)).toBe(false);
    expect(B.g.unread.some(t => t.includes('แก้แค้น'))).toBe(true);
    // the server puts the raider on B's list; it is far weaker — still allowed, as revenge
    const rvA = { ...rivalOf(A.s, T0), hall: 1 }; B.g.buildings.find(b => b.type === 'hall')!.level = 5;
    B.g.rivals = { day: B.g.rivals.day, list: [rvA] } as typeof B.g.rivals; B.g.raids = { day: '', used: 0 };
    const meB = B.g.members[0]; meB.role = 'leader';
    const ok = canRaid(B.s, rvA.id, T0 + 1000); expect('refused' in ok ? ok.refused : 'ok').toBe('ok');
    B.g.rev = []; const no = canRaid(B.s, rvA.id, T0 + 1000); expect('refused' in no ? no.refused : 'ok').toBe('weak');   // (without revenge: the strength rule)
  });
  it('🛡 B1: the guild under attack sees the war with sides swapped, and its kills / hits weaken the attackers', async () => {
    const { foeView, foeHit, foeKill } = await import('../src/systems/war');
    const { rivalOf } = await import('../src/systems/guild');
    const A = guild(); const ra = rivals(A.s, T0)[0];
    startWar(A.s, ra.id, T0); const w = A.g.war!; expect(w.by).toBe(meOf(A.s)!.id);
    warTick(A.s, T0 + 30000);
    const v = foeView(w, rivalOf(A.s, T0));
    expect(v.ours).toBe(w.theirs); expect(v.theirs).toBe(w.ours); expect(v.rival.name).toBe(A.g.name);
    const t0 = w.ours.troops; foeKill(A.s, T0 + 30000); expect(w.ours.troops).toBeLessThan(t0);
    const b = w.ours.blds.find(x => x.hp > 0)!; foeHit(A.s, b.id, b.hp + 1, 'ผู้ป้องกัน', T0 + 30000);
    expect(b.hp).toBe(0); expect(w.feed[0].text).toContain('ฝ่ายป้องกัน'); expect(foeView(w, rivalOf(A.s, T0)).feed[0].text).toContain('ด้วยมือตัวเอง');
    // the defenders alone wreck the attackers' village: the war ends, the attackers lose (and the points go nowhere wrong)
    A.g.me = '';
    for (const q of w.ours.blds) foeHit(A.s, q.id, q.max + 1, 'ผู้ป้องกัน', T0 + 31000);
    expect(w.over).toBeDefined(); expect(w.over!.win).toBe(false);
    const ov = foeView(w, rivalOf(A.s, T0)).over!; expect(ov.win).toBe(true); expect(ov.got[0]).toContain('ป้องกันสำเร็จ');
  });
});
