// Guild war, the mixed way (director's choice): the SYSTEM fights the whole war — our members' squad storms the enemy
// village while the enemy squad storms ours, both at once — and everyone can watch either side live. Players may jump in:
// a hero's hits on enemy buildings add damage, a hero's kills among the raiders thin the enemy squad. When time runs out
// (or a village falls) the side with more of its village left standing wins.
// The server owns the numbers (this file); the two battle views (world/raid.ts, world/defense.ts) only show them.
import type { GameState } from '../core/state';
import { activeTier } from './stats';
import {
  guildOf, meOf, hallLv, barracksLv, isRuin, bldHp, defensePower, guardsTotal, canRaid, rivalStructs, raidResult, raidOutcome, seasonAdd, guildLog,
  type Rival, type Wreck,
} from './guild';
import { DEFENSES, defStat, GUILD_BLD, type DefenseId, type GuildBld } from '../data/guild';

export const WAR_SECS = 240;
/** share of a village an even, untouched squad wrecks over the whole war (with losses on the way it ends near half) */
const PUSH = 0.6;
export interface WarBld { id: string; kind: 'hall' | 'building' | 'defense' | 'house'; name: string; hp: number; max: number }
export interface WarSide { blds: WarBld[]; troops: number; troops0: number; atk: number; def: number; /** the defence at the start (the attackers' guard pressure wears it down to half) */ def0?: number }
export interface War {
  rival: Rival; start: number; end: number; last: number; ours: WarSide; theirs: WarSide;
  hero: { dmg: number; kills: number }; feed: { t: number; text: string; us: boolean; /** the same line as the other guild reads it */ o?: string }[];
  /** the member who declared it (the points of a win go to them) */ by?: string;
  over?: { win: boolean; ours: number; theirs: number; stars: number; got: string[] };
}
type R = { refused: string };
const no = (why: string): R => ({ refused: why });

export const pctLeft = (side: WarSide) => { const m = side.blds.reduce((a, b) => a + b.max, 0); return m ? side.blds.reduce((a, b) => a + Math.max(0, b.hp), 0) / m : 1; };
const total = (side: WarSide) => side.blds.reduce((a, b) => a + b.max, 0);
/** what gets hit first: defenses (the weakest first), then buildings, the hall last */
const ORDER = { defense: 0, house: 1, building: 1, hall: 2 } as const;
const nextTarget = (side: WarSide) => side.blds.filter(b => b.hp > 0).sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.hp - b.hp)[0];
/** the war's front: what the squad is spread over now (the outer defenses / houses / buildings first, the hall last) */
const front = (side: WarSide, n: number) => side.blds.filter(b => b.hp > 0).sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.hp - b.hp).slice(0, n);

/** 🧱 how tough each thing is in a war (director 15 Nov: by its size — fences break fast, a house slower, a big building
 *  slower still, the hall the slowest) */
export function warHp(kind: WarBld['kind'], type: string, level: number) {
  if (kind === 'defense') { const d = DEFENSES[type as DefenseId], hp = defStat(d, level).hp; return Math.round(hp * (type === 'spikes' || type === 'palisade' ? 0.35 : 0.8)); }
  if (kind === 'house') return 900 + 500 * level;
  if (kind === 'hall') return 4000 + 2500 * level;
  return 1800 + 900 * level;
}

function rivalDefense(r: Rival) {
  let p = r.hall * 100 + r.guards * 160 * (1 + 0.15 * (r.barracks - 1));
  for (const q of r.defenses) { const d = DEFENSES[q.type], st = defStat(d, q.level); p += st.dmg * 6 + st.hp * 0.08 + (d.spawn ?? 0) * 80 + (d.buff ?? 0) * 6; }
  return p;
}

/** declare war on one of today's matched rivals (uses one of the day's raids; leader / deputy) */
export function startWar(s: GameState, id: string, now = Date.now(), force?: Rival): R | { war: War } {
  const g = guildOf(s); if (!g) return no('guild');
  if (g.war && !g.war.over) return no('war');
  // (force: the admin's test — a bot guild attacks this rival now: no daily limit / role / strength checks)
  const c = force ? { rival: force } : canRaid(s, id, now); if ('refused' in c) return c;
  const rv = c.rival;
  const ours: WarSide = { blds: [], troops: 0, troops0: 0, atk: 0, def: 0 };
  for (const b of g.buildings) { if (isRuin(b)) continue; const max = warHp(b.type === 'hall' ? 'hall' : 'building', b.type, b.level); ours.blds.push({ id: 'b:' + b.type, kind: b.type === 'hall' ? 'hall' : 'building', name: `${GUILD_BLD[b.type].icon} ${GUILD_BLD[b.type].name}`, hp: max * (1 - (b.dmg ?? 0)), max }); }
  for (const q of g.defenses) { const d = DEFENSES[q.type], max = warHp('defense', q.type, q.level); ours.blds.push({ id: 'd:' + q.slot, kind: 'defense', name: d.name, hp: Math.min(max, q.hp * max / defStat(d, q.level).hp), max }); }
  for (const m of g.members) if (m.houseLv > 0 && (m.houseDmg ?? 0) < 1) { const max = warHp('house', '', m.houseLv); ours.blds.push({ id: 'h:' + m.house, kind: 'house', name: `🏠 บ้าน ${m.name}`, hp: max * (1 - (m.houseDmg ?? 0)), max }); }
  const theirs: WarSide = { blds: rivalStructs(rv).map(q => ({ id: q.id, kind: q.kind, name: q.kind === 'defense' ? DEFENSES[q.type as DefenseId].name : `${GUILD_BLD[q.type as GuildBld].icon} ${GUILD_BLD[q.type as GuildBld].name}`, hp: warHp(q.kind, q.type, q.level), max: warHp(q.kind, q.type, q.level) })), troops: 0, troops0: 0, atk: 0, def: 0 };
  rv.houses.forEach((lv, i) => { if (lv > 0) { const max = warHp('house', '', lv); theirs.blds.push({ id: 'h:' + i, kind: 'house', name: '🏠 บ้านสมาชิก', hp: max, max }); } });
  // squads: our members + hired guards; theirs from their hall, guards and houses (bot guild)
  ours.troops = ours.troops0 = 10;   // squads are counted in tenths: their strength is in atk / def
  ours.atk = hallLv(s, now) * 120 + guardsTotal(g) * 160 * (1 + 0.15 * (Math.max(1, barracksLv(s, now)) - 1)) + g.members.reduce((a, m) => a + m.lv * 3, 0);
  ours.def = ours.def0 = defensePower(s);
  const homes = rv.houses.filter(h => h > 0).length;
  theirs.troops = theirs.troops0 = 10;
  theirs.atk = rv.hall * 120 + rv.guards * 160 + homes * 90;
  theirs.def = theirs.def0 = rivalDefense(rv);
  g.raids.used++;   // a war is one of the day's raids
  g.war = { rival: rv, start: now, end: now + WAR_SECS * 1000, last: now, ours, theirs, hero: { dmg: 0, kills: 0 }, feed: [], by: meOf(s)!.id };
  guildLog(g, 'raid', `⚔ ${meOf(s)!.name} ประกาศสงครามกับ ${rv.name}`, now);
  return { war: g.war };
}

/** one side's squad hits the other side's village for `dt` seconds; the defenders thin the squad meanwhile */
function push(a: WarSide, b: WarSide, dt: number, feed: War['feed'], now: number, us: boolean) {
  if (a.troops <= 0) return;
  const ratio = Math.max(0.75, Math.min(1.3, Math.sqrt(a.atk / Math.max(1, b.def))));   // stronger squads hit harder, but no war is decided before it starts
  const base = (a.troops / a.troops0) * ratio * (total(b) * PUSH / WAR_SECS) * dt;
  // (director 15 Nov) the squad spreads out: ~70% of the effort on what stands at the front (up to 4 things at once — fences
  // and houses fall first, the hall last), ~25% on the defenders (their guard power wears down to half), ~5% on heroes
  let dmg = base * 0.7 / 0.75;   // (the structures' share, scaled so a war takes about as long as before)
  for (let round = 0; dmg > 0.01 && round < 6; round++) {
    const fr = front(b, 4); if (!fr.length) break;
    const each = dmg / fr.length; dmg = 0;
    for (const t of fr) { const d = Math.min(each, t.hp); t.hp -= d; dmg += each - d; if (t.hp <= 0) { t.hp = 0; feed.unshift({ t: now, us, text: us ? `🔥 กองทัพเราทำลาย ${t.name} ของศัตรู!` : `💥 ศัตรูทำลาย ${t.name} ของเรา!` }); } }
  }
  if (b.def0) b.def = Math.max(b.def0 * 0.5, b.def - b.def0 * 0.25 * (a.troops / a.troops0) * ratio * dt / WAR_SECS);
  void nextTarget;
  // the defenders (towers, guards) kill attackers; standing defenses matter
  const defLeft = b.blds.filter(q => q.kind === 'defense').length ? b.blds.filter(q => q.kind === 'defense' && q.hp > 0).length / b.blds.filter(q => q.kind === 'defense').length : 0.5;
  a.troops = Math.max(0, a.troops - dt * Math.max(0.35, b.def * (0.5 + defLeft) / (b.def + a.atk)) * a.troops0 / (WAR_SECS * 1.1));   // every squad wears down
}

/** catch the war up to `now` (one-second steps); ends it when time is up or a village has fallen */
export function warTick(s: GameState, now = Date.now()): War | null {
  const w = guildOf(s)?.war; if (!w) return null;
  if (w.over) return w;
  const to = Math.min(now, w.end);
  while (w.last + 1000 <= to) { w.last += 1000; push(w.ours, w.theirs, 1, w.feed, w.last, true); push(w.theirs, w.ours, 1, w.feed, w.last, false); }
  if (w.feed.length > 30) w.feed.length = 30;
  if (now >= w.end || pctLeft(w.ours) <= 0 || pctLeft(w.theirs) <= 0) settle(s, now);
  return w;
}

/** a hero's share of a structure's HP a second in a guild war, and the god form's edge (director 3 Dec, "as recommended") */
export const WAR_HERO_RATE = 0.03, WAR_GOD_K = 1.2;
/** a hero's hit on an enemy building (the server checks how hard the hero can hit before calling this) */
export function warHit(s: GameState, id: string, dmg: number, now = Date.now()): R | { hp: number } {
  const w = warTick(s, now); if (!w || w.over) return no('war');
  const t = w.theirs.blds.find(b => b.id === id); if (!t) return no('target');
  if (t.hp <= 0) return { hp: 0 };
  // (director 3 Dec: guild war is won by the whole guild — one god-form hero must never flatten a village alone) every hero
  //  breaks at most WAR_HERO_RATE of a structure's HP a second (a 3 s burst), however strong; the god form a little more
  const hb = ((s as GameState & { warBud?: { f: number; t: number } }).warBud ??= { f: WAR_HERO_RATE * 3, t: now });
  const rate = WAR_HERO_RATE * (activeTier(s) >= 4 ? WAR_GOD_K : 1);
  hb.f = Math.min(rate * 3, hb.f + Math.max(0, now - hb.t) / 1000 * rate); hb.t = now;
  dmg = Math.min(Math.max(0, dmg), hb.f * t.max); hb.f = Math.max(0, hb.f - dmg / t.max);
  t.hp = Math.max(0, t.hp - dmg); w.hero.dmg += dmg;
  if (t.hp <= 0) w.feed.unshift({ t: now, us: true, text: `🗡 ${meOf(s)!.name} ทำลาย ${t.name} ด้วยมือตัวเอง!` });
  if (pctLeft(w.theirs) <= 0) settle(s, now);
  return { hp: t.hp };
}
/** a hero struck down one of the raiders in our village: their squad gets thinner */
export function warKill(s: GameState, now = Date.now()): R | { troops: number } {
  const w = warTick(s, now); if (!w || w.over) return no('war');
  w.theirs.troops = Math.max(0, w.theirs.troops - w.theirs.troops0 / 24); w.hero.kills++;
  return { troops: w.theirs.troops };
}
/** walk away: the war ends now with what stands */
export function warEnd(s: GameState, now = Date.now()) { const w = warTick(s, now); if (w && !w.over) settle(s, now, true); return w; }

const starsOf = (side: WarSide) => {
  const all = side.blds.length, down = side.blds.filter(b => b.hp <= 0).length, hall = side.blds.some(b => b.kind === 'hall' && b.hp <= 0), p = down / Math.max(1, all);
  return p >= 1 ? 3 : hall && p >= 0.5 ? 2 : hall || p >= 0.5 ? 1 : 0;
};
/** the result: more of the village left standing wins. Loot and losses go through the usual raid rules. */
function settle(s: GameState, now: number, quit = false) {
  const g = guildOf(s)!, w = g.war!; if (w.over) return;
  // walking away before the end is a loss (no locking in an early lead)
  const ours = pctLeft(w.ours), theirs = pctLeft(w.theirs), win = !quit && ours > theirs;
  const before = g.unread.length;
  // what our squad wrecked: loot from their treasury (raid rules, no new resources made)
  const r = raidResult(s, w.rival, w.theirs.blds.filter(b => b.hp <= 0).map(b => b.id), now); g.raids.used--;   // the war already counted its raid
  // what they wrecked at home: fire damage + losses (raid rules), our defenses keep the HP they have left
  const wreck: Wreck = { b: {} };
  for (const b of w.ours.blds) if (b.id.startsWith('h:')) { const lost = 1 - b.hp / b.max; if (lost > 0.04) (wreck.homes ??= {})[Number(b.id.slice(2))] = b.hp <= 0 ? 1 : lost; }
  for (const b of w.ours.blds) if (b.id.startsWith('b:')) { const t = b.id.slice(2) as GuildBld, gb = g.buildings.find(q => q.type === t)!, lost = Math.max(0, 1 - b.hp / b.max - (gb.dmg ?? 0)); if (lost > 0.04) wreck.b![t] = b.hp <= 0 ? 1 : lost; }
  const stars = starsOf(w.ours);
  raidOutcome(s, stars, w.rival.name, now, wreck);
  for (const b of w.ours.blds) if (b.id.startsWith('d:')) { const q = g.defenses.find(x => 'd:' + x.slot === b.id); if (q) q.hp = Math.max(1, Math.round(defStat(DEFENSES[q.type], q.level).hp * b.hp / b.max)); }   // (war HP is by size: back to the defense's own scale)
  seasonAdd(s, win ? 40 : 10, now);
  if (win) { const m = meOf(s) ?? g.members.find(x => x.id === w.by); if (m) m.pts += 60; }
  const got = [`${win ? '🏆 ชนะสงคราม!' : quit ? '🏳 ถอยทัพ (นับว่าแพ้)' : '🏳 แพ้สงคราม'} หมู่บ้านเราเหลือ ${Math.round(ours * 100)}% • ${w.rival.name} เหลือ ${Math.round(theirs * 100)}%`,
    `ของเข้าคลัง 💰${r.gain.gold} 🪵${r.gain.wood} 🪨${r.gain.stone} 🍖${r.gain.food} • ฤดูกาล +${win ? 40 : 10}${win ? ' • แต้มบุญ +60' : ''}`, ...g.unread.splice(before)];
  w.over = { win, ours, theirs, stars, got };
  guildLog(g, 'raid', `${win ? '🏆 ชนะ' : '🏳 แพ้'}สงครามกับ ${w.rival.name} (${Math.round(ours * 100)}% ต่อ ${Math.round(theirs * 100)}%)`, now);
}
/** the result has been shown: clear the war */
export function warDone(s: GameState) { const g = guildOf(s); if (g?.war?.over) { const o = g.war.over; g.war = undefined; return o; } return null; }

// ---------------------------------------------------------------- 🛡 B1 (director 2 Dec): the guild under attack joins in
// The war lives with the guild that declared it. The guild it hits is told at once (server/worker.ts /attacked) and its
// members can fight back live: kill the raiders in their own village (the attackers' squad gets thinner) or strike the
// attackers' village (its buildings fall). They see the same war with the sides swapped (foeView).
const swapLine = (s: string) => s.startsWith('🔥 กองทัพเราทำลาย ') ? s.replace('🔥 กองทัพเราทำลาย ', '💥 ศัตรูทำลาย ').replace(/ ของศัตรู!$/, ' ของเรา!')
  : s.startsWith('💥 ศัตรูทำลาย ') ? s.replace('💥 ศัตรูทำลาย ', '🔥 กองทัพเราทำลาย ').replace(/ ของเรา!$/, ' ของศัตรู!') : s;
/** the war as the defending guild sees it (`atk` = the attackers' village as a target) */
export function foeView(w: War, atk: Rival): War {
  const o = w.over;
  return {
    rival: atk, start: w.start, end: w.end, last: w.last, ours: w.theirs, theirs: w.ours, hero: { dmg: 0, kills: 0 },
    feed: w.feed.map(f => ({ t: f.t, us: !f.us, text: f.o ?? swapLine(f.text) })),
    ...(o ? { over: { win: !o.win, ours: o.theirs, theirs: o.ours, stars: 0, got: [`${o.win ? '💥 ป้องกันไม่สำเร็จ' : '🛡 ป้องกันสำเร็จ!'} หมู่บ้านเราเหลือ ${Math.round(o.theirs * 100)}% • ${atk.name} เหลือ ${Math.round(o.ours * 100)}%`, 'ความเสียหาย / ของที่เสีย ดูในบันทึกกิลด์'] } } : {}),
  };
}
/** a defender (`who`) hit one of the attackers' buildings */
export function foeHit(s: GameState, id: string, dmg: number, who: string, now = Date.now()): R | { hp: number } {
  const w = warTick(s, now); if (!w || w.over) return no('war');
  const t = w.ours.blds.find(b => b.id === id); if (!t) return no('target');
  if (t.hp <= 0) return { hp: 0 };
  t.hp = Math.max(0, t.hp - Math.max(0, dmg));
  if (t.hp <= 0) w.feed.unshift({ t: now, us: false, text: `🛡 ${who} (ฝ่ายป้องกัน) ทำลาย ${t.name} ของเรา!`, o: `🗡 ${who} ทำลาย ${t.name} ของศัตรูด้วยมือตัวเอง!` });
  if (pctLeft(w.ours) <= 0) settle(s, now);
  return { hp: t.hp };
}
/** a defender struck down one of the raiders: the attackers' squad gets thinner */
export function foeKill(s: GameState, now = Date.now()): R | { troops: number } {
  const w = warTick(s, now); if (!w || w.over) return no('war');
  w.ours.troops = Math.max(0, w.ours.troops - w.ours.troops0 / 24);
  return { troops: w.ours.troops };
}
