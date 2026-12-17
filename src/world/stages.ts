// 50 stages in 5 lands. Monster level, numbers and loot rarity scale with the stage; every 10th stage is a boss.
import type { MonsterKind } from '../data/monsters';
import { expBase } from '../systems/stats';
/** 🐺 (director 26 Nov: "monsters x3, players walk too long") monsters on a farming map, times the old count (at most 120 — phones) */
export const MON_DENSITY = 3;

export interface StageMon { key: string; kind: MonsterKind; name: string; size: number }
export interface Land { id: string; name: string; ground: 'forest' | 'haunt' | 'lava' | 'snow' | 'dung' | 'heaven' | 'div1' | 'div2' | 'div3' | 'div4' | 'td1' | 'td2' | 'td3'; mobs: StageMon[]; boss: StageMon }
/** a farming map: monsters respawn forever; `req` = hero level needed to enter (unlock by level, not by clearing) */
export interface Stage { n: number; land: Land; level: number; req: number; count: number; boss: boolean; minRar: number; mf: number }

const M = (key: string, kind: MonsterKind, name: string, size = 48): StageMon => ({ key, kind, name, size });
export const LANDS: Land[] = [
  { id: 'forest', name: 'ป่าเอลเดอร์โกรฟ', ground: 'forest', boss: M('bs1', 'treant', 'มารดารากเน่า', 128),
    mobs: [M('mo1', 'slime', 'ก้อนโคลนกลืนกิน', 32), M('mo2', 'shroom', 'ซากเห็ดเน่า'), M('mo3', 'wolf', 'หมาป่ากลวงโหว่'), M('mo4', 'goblin', 'ภูตหนามสวมหน้ากาก'), M('mo5', 'wisp', 'ผีเสื้อกลางคืนหน้ากะโหลก')] },
  { id: 'haunt', name: 'ป่าผีสิง', ground: 'haunt', boss: M('bs2', 'stag', 'ราชากวางโครงกระดูก', 128),
    mobs: [M('mo6', 'rat', 'หนูแทะซาก', 32), M('mo7', 'skeleton', 'อัศวินเปลือกกลวง'), M('mo8', 'skarcher', 'นักธนูกระดูกเขากวาง'), M('mo9', 'ghost', 'วิญญาณผ้าคลุมหน้า'), M('mo10', 'spider', 'แมงมุมปากคน')] },
  { id: 'lava', name: 'ดินแดนลาวา', ground: 'lava', boss: M('bs3', 'dragon', 'อสรพิษแก้วดำ', 128),
    mobs: [M('mo11', 'imp', 'ปีศาจเถ้าถ่าน', 32), M('mo12', 'golem', 'ยักษ์ตะกรันโซ่ตรวน', 64), M('mo13', 'salamander', 'กิ้งก่าแมกมาหกขา')] },
  { id: 'snow', name: 'ภูเขาหิมะนิรันดร์', ground: 'snow', boss: M('bs4', 'frostgiant', 'ผู้คุมเหมันต์', 128),
    mobs: [M('mo14', 'icewolf', 'นักล่าเหมันต์'), M('mo15', 'yeti', 'ยักษ์หน้ากากน้ำแข็ง', 64)] },
  { id: 'dung', name: 'คุกใต้ดินเหวลึก', ground: 'dung', boss: M('bs5', 'skking', 'มงกุฎกลวง', 128),
    mobs: [M('mo6', 'rat', 'หนูแทะซาก', 32), M('mo7', 'skeleton', 'อัศวินเปลือกกลวง'), M('mo9', 'ghost', 'วิญญาณผ้าคลุมหน้า'), M('mo10', 'spider', 'แมงมุมปากคน'), M('mo18', 'jailer', 'ผู้คุมคุกโซ่ตรวน')] },
];
export const STAGES: Stage[] = Array.from({ length: 50 }, (_, i) => {
  const n = i + 1, land = LANDS[Math.floor(i / 10)], boss = n % 10 === 0;
  const level = Math.round(1 + (n - 1) * 2.05);
  return { n, land, level, req: Math.max(1, level - 2), count: Math.min(120, Math.round((34 + Math.floor(n / 2)) * MON_DENSITY)), boss,   // (director 15 Nov: more monsters, less walking; 26 Nov: x3 — players asked, the pay per kill follows: systems/rewards.ts KILL_PAY)
           minRar: n >= 41 ? 2 : n >= 21 ? 1 : 0, mf: n * 3 + (boss ? 60 : 0) };
});
/** 🐾 (director 24 Nov, player report: "map 6 shows a slime, but slimes are few") the monster on a map's card is that map's own:
 *  about FEATURED_SHARE of its monsters; the land's others share the rest evenly. r = a roll in [0, 1). */
export const FEATURED_SHARE = 0.4;
export const featuredMob = (st: Stage) => st.land.mobs[(st.n - 1) % st.land.mobs.length];
export function mobFor(st: Stage, r: number): StageMon {
  const f = featuredMob(st), rest = st.land.mobs.filter(m => m !== f);
  if (r < FEATURED_SHARE || !rest.length) return f;
  return rest[Math.min(rest.length - 1, Math.floor((r - FEATURED_SHARE) / (1 - FEATURED_SHARE) * rest.length))];
}
/** The Deepwild (ป่าดงดิบ): one big shared jungle for the whole server — no monsters, only game animals, trees,
 *  mine pits and rare ore veins. Animals scale to the hero's level. Entered from the map select (free, any level). */
export const WILD = 100;
/** the Deepwild's game (deer, boar) */
export const WILD_GAME: StageMon[] = [{ key: 'mo16', kind: 'deer', name: 'กวางป่า', size: 48 }, { key: 'mo17', kind: 'boar', name: 'หมูป่า', size: 48 }];
export const wildStage = (level: number): Stage => ({ n: WILD, land: LANDS[0], level: Math.max(1, level), req: 1, count: 0, boss: false, minRar: 0, mf: 0 });
/** Daily dungeon (ถ้ำเงา): map id DUNGEON + land index. Waves of the land's monsters at the hero's level, then its boss. */
export const DUNGEON = 200;
export const isDungeon = (n: number) => n >= DUNGEON && n < DUNGEON + LANDS.length;
// 🕳 (director 27 Nov) the dungeon is a cave: waves wait along the tunnel, each stronger; at the end the boss + 2 guards
export const DUNGEON_WAVES = [4, 5, 6, 7, 8];
export const DUNGEON_MINIONS = 2;
/** each wave is this much tougher than the one before (HP and hits) */
export const DUNGEON_WAVE_K = 0.18;
export const DUNGEON_NEED = DUNGEON_WAVES.reduce((a, b) => a + b, 0) + DUNGEON_MINIONS + 1;
export const DUNGEON_SECS = 480;   // (8 min: the walk down the tunnel takes time — was 300)
/** the best land a hero of this level may enter */
export const dungeonLand = (level: number) => { let li = 0; LANDS.forEach((_, i) => { if (level >= STAGES[i * 10].req) li = i; }); return li; };
/** (director 28 Nov, players: "bosses by day — anyone may go, sets easier to find") the dungeon's land by the day of the week
 *  (Bangkok): Monday land 1 … Friday land 5; Saturday / Sunday: any land, the player chooses. -1 = choose */
export const dungeonToday = (now = Date.now()) => { const d = new Date(now + 7 * 3600000).getUTCDay(); return d >= 1 && d <= 5 ? (d - 1) % LANDS.length : -1; };
/** may this hero enter land `li`'s dungeon today */
export const dungeonOpen = (li: number, now = Date.now()) => li >= 0 && li < LANDS.length && (dungeonToday(now) < 0 || dungeonToday(now) === li);
/** the land offered first: today's, or (the weekend) the hero's own */
export const dungeonPick = (level: number, now = Date.now()) => { const t = dungeonToday(now); return t >= 0 ? t : dungeonLand(level); };
/** any level may go to any land's dungeon now: the monsters are at the hero's own level and the luck is the hero's own land's
 *  (not the land's) — the land picks the monsters, the boss and the set */
export const dungeonStage = (li: number, level: number): Stage => { const own = dungeonLand(level), f = STAGES[own * 10]; return { n: DUNGEON + li, land: LANDS[li], level: Math.max(f.level, level), req: 1, count: 0, boss: false, minRar: Math.max(1, f.minRar), mf: 40 + own * 20 }; };
/** ⚔ the village raid's map (หมู่บ้านกลาง, docs/VILLAGE_RAID.md): every small monster of every land comes (no bosses) */
export const RAID = 300;
export const isRaid = (n: number) => n === RAID;
const RAID_MOBS: StageMon[] = (() => { const seen = new Set<string>(), out: StageMon[] = []; for (const L of LANDS) for (const m of L.mobs) if (!seen.has(m.key)) { seen.add(m.key); out.push(m); } return out; })();
export const RAID_LAND: Land = { id: 'forest', name: 'หมู่บ้านกลาง', ground: 'forest', mobs: RAID_MOBS, boss: LANDS[0].boss };
export const raidStage = (level: number): Stage => ({ n: RAID, land: RAID_LAND, level: Math.max(1, Math.min(100, level)), req: 1, count: 0, boss: false, minRar: 0, mf: 0 });
/** ⚔ the PvP battlefield (director 15 Nov, docs/PVP.md): Lv20+ (was 40), open at set hours, an entry fee; heroes fight each other.
 *  Monsters of the later lands at the hero's level drop better; dying to a player drops only what was farmed here. */
export const PVP = 400;
export const isPvp = (n: number) => n === PVP;
export const PVP_LAND: Land = { id: 'war', name: 'สมรภูมิเลือด', ground: 'lava', boss: LANDS[2].boss,
  mobs: [LANDS[1].mobs[1], LANDS[1].mobs[2], LANDS[2].mobs[0], LANDS[2].mobs[1], LANDS[3].mobs[0]] };
export const pvpStage = (level: number): Stage => ({ n: PVP, land: PVP_LAND, level: Math.max(20, Math.min(100, level)), req: 20, count: 60, boss: false, minRar: 2, mf: 60 });   // (the team battlefield is a big map)
/** 🪽 Fallen Heaven (ดินแดนเทวาล่มสลาย — director 22 Nov): ONE big map for the whole server, any level may enter, the
 *  monsters stay Lv110 (how much you farm is down to how strong you are), a boss every 10 minutes. The room runs the monsters
 *  so everyone fights the same ones — the point is to meet each other. */
export const HEAVEN = 500;
export const isHeaven = (n: number) => n === HEAVEN;
export const HEAVEN_LV = 110;
export const HEAVEN_BOSS_MS = 10 * 60000;
export const HEAVEN_LAND: Land = { id: 'heaven', name: 'ดินแดนเทวาล่มสลาย', ground: 'heaven', boss: M('bs6', 'seraph', 'เทวาผู้ร่วงหล่น', 128),
  mobs: [M('mo19', 'seraphknight', 'อัศวินฟ้าร่วง'), M('mo20', 'lightwraith', 'ภูตแสงแตกสลาย'), M('mo21', 'stonelion', 'สิงโตหินเฝ้าวิหาร', 64)] };
export const heavenStage = (lv = HEAVEN_LV): Stage => ({ n: HEAVEN, land: HEAVEN_LAND, level: lv, req: HEAVEN_REQ, count: 90, boss: false, minRar: lv >= 100 ? 2 : lv >= 40 ? 1 : 0, mf: Math.round(150 * Math.min(1, lv / HEAVEN_LV)) });
/** 🪽 Fallen Heaven by level bands (director 22 Nov): each band is its own room, the whole server's heroes of that band
 *  together; the room sets its monsters' level from the heroes in it (kept inside the band) — nobody meets monsters far
 *  above them. The top band (Lv100) keeps the Lv110 monsters. */
export const HEAVEN_BANDS: [number, number][] = [[30, 45], [46, 60], [61, 75], [76, 90], [91, 999]];   // (director 23 Nov: Lv30+, five bands)
/** 🔒 the level to enter (director 23 Nov) */
export const HEAVEN_REQ = 30;
/** 🌑 the divine lands (director 3 Dec — systems/divine.ts has the numbers): three maps above heaven, by divine power. Run by
 *  the server's room like the Fallen Heaven (everyone fights the same monsters), channels CH 1-3, Lv95+ may enter any —
 *  a hero whose divine power is short of the map's barely scratches its monsters */
/** (director 10 Dec: "players say the three are too easy — one more") 540 = the 4th divine land, a space station, the hardest */
export const DIV_MAPS = [510, 520, 530, 540];
export const SPACE = 540;
export const isSpace = (n: number) => n === SPACE;
export const isDivine = (n: number) => n === 510 || n === 520 || n === 530 || n === SPACE;
/** 0 / 1 / 2 / 3 for maps 510 / 520 / 530 / 540 */
export const divIdx = (n: number) => Math.max(0, Math.min(3, Math.round((n - 510) / 10)));
/** (director 3 Dec: "not a locked map — every level may enter and has a drop chance; Lv90+ fights well") */
export const DIV_REQ_LV = 1, DIV_GOOD_LV = 90;
export const DIV_LANDS: Land[] = [
  { id: 'div1', name: 'ลานเมฆทอง', ground: 'div1', boss: M('bs9', 'archangel', 'อัครเทวดาหกปีก', 128),
    mobs: [M('mo22', 'skyguard', 'ทหารเทวา'), M('mo23', 'fallenarcher', 'เทวดาธนูตกสวรรค์'), M('mo25', 'wingedlion', 'สิงห์ปีกทอง', 64), M('mo26', 'cherub', 'เทวดาน้อยถือคัมภีร์', 32), M('mo27', 'pegasus', 'เพกาซัสทองคำ', 64)] },
  { id: 'div2', name: 'วิหารสายฟ้า', ground: 'div2', boss: M('bs10', 'thundergod', 'เทพอสนี', 128),
    mobs: [M('mo24', 'cloudgolem', 'โกเลมเมฆสายฟ้า', 64), M('mo28', 'valkyrie', 'วาลคิรีสายฟ้า'), M('mo29', 'garuda', 'ครุฑนักรบ'), M('mo30', 'thundernaga', 'นาคสายฟ้า', 64), M('mo31', 'stormram', 'แกะวิญญาณพายุ')] },
  { id: 'div3', name: 'บัลลังก์ดวงดาว', ground: 'div3', boss: M('bs11', 'starking', 'ราชันย์ดวงดาว', 128),
    mobs: [M('mo32', 'starknight', 'อัศวินดวงดาว'), M('mo33', 'nebula', 'ภูตเนบิวลา'), M('mo34', 'starstag', 'กวางกลุ่มดาว', 64), M('mo35', 'ophanim', 'โอฟานิมวงล้อดวงตา'), M('mo36', 'cometdog', 'สุนัขดาวหาง')] },
  { id: 'div4', name: 'สถานีห้วงอวกาศ', ground: 'div4', boss: M('bs20', 'alienlord', 'จอมทัพต่างดาว', 128),
    mobs: [M('mo40', 'voidcrab', 'ปูผลึกอวกาศ'), M('mo41', 'sentinel', 'หุ่นยนต์ทหารตาแดง'), M('mo42', 'alienraider', 'ทหารต่างดาว'), M('mo43', 'sandworm', 'หนอนดาวเคราะห์น้อย', 64), M('mo44', 'voidsquid', 'ปลาหมึกห้วงอวกาศ')] },
];
export const DIV_LV = [115, 125, 135, 145];
export const divStage = (n: number): Stage => { const i = divIdx(n); return { n: DIV_MAPS[i], land: DIV_LANDS[i], level: DIV_LV[i], req: DIV_REQ_LV, count: i === 3 ? 90 : 70, boss: false, minRar: i === 3 ? 3 : 2, mf: i === 3 ? 340 : 230 + 20 * i }; };   // (🌌 space: more monsters, nothing below Rare, the best magic find)   // (director 3 Dec: the old SL / SL set pieces drop by their rarity, but better here than anywhere)
/** ⚔ the team dungeon "ดันเจี้ยนพิเศษ (ทีม)" (director 11 Dec — systems/teamDungeon.ts): 561 the sunken coral palace, 562 the
 *  clockwork forge, 563 the hall of nightmare mirrors. Their monsters' level and HP come from the party (the room sets them). */
export const TD_LANDS: Land[] = [
  { id: 'td1', name: 'วังปะการังจมสมุทร', ground: 'td1', boss: M('bs21', 'krakenqueen', 'ราชินีคราเคน', 128),
    mobs: [M('mo45', 'coralgolem', 'โกเลมปะการัง'), M('mo46', 'merfolk', 'นักรบเงือกตรีศูล'), M('mo47', 'angler', 'ปลาตะเกียงใต้สมุทร')] },
  { id: 'td2', name: 'โรงหลอมจักรกล', ground: 'td2', boss: M('bs22', 'colossus', 'ยักษ์เหล็กกล้าไอน้ำ', 128),
    mobs: [M('mo48', 'automaton', 'หุ่นกลไกทองเหลือง'), M('mo49', 'forgeimp', 'ภูตช่างตีเหล็ก', 32), M('mo50', 'ironslime', 'สไลม์เหล็กหลอมเหลว')] },
  { id: 'td3', name: 'โถงกระจกฝันร้าย', ground: 'td3', boss: M('bs23', 'mirrorqueen', 'ราชินีกระจกฝันร้าย', 128),
    mobs: [M('mo51', 'mirrorghost', 'ปีศาจเศษกระจก'), M('mo52', 'jester', 'ตัวตลกเงา'), M('mo53', 'glassspider', 'แมงมุมแก้วฝันร้าย')] },
];
export const isTeamMap = (n: number) => n === 561 || n === 562 || n === 563;
export const tdStage = (n: number, level = 30): Stage => ({ n, land: TD_LANDS[Math.max(0, Math.min(2, n - 561))], level, req: 30, count: 0, boss: false, minRar: 2, mf: 260 });
/** a map's room for a channel ('m510', 'm510-c2') */
export const divRoomOf = (n: number, ch = 1) => `m${n}` + (ch > 1 && ch <= 3 ? `-c${ch}` : '');
/** ☁ the sky dungeon "บันไดสู่สรวง" (systems/divine.ts SKY_*): one straight lane to the right over the clouds; 20 tiers */
export const SKY = 550;
export const isSky = (n: number) => n === SKY;
export const SKY_CUR = { t: 1 };
export const SKY_BOSSES = [M('bs8', 'skytitan', 'ไททันแห่งสรวง', 128), M('bs12', 'garudaking', 'พญาครุฑทองคำ', 128), M('bs13', 'yaksha', 'ยักษ์ทวารบาล', 128)];
/** a tier's land: its ground and monsters from the divine map of its band (7 / 7 / 6 tiers), 3 kinds turning each tier; the boss turns too */
export function skyLand(t: number): Land {
  const tt = Math.max(1, Math.min(20, Math.floor(t) || 1)), band = tt <= 7 ? 0 : tt <= 14 ? 1 : 2, L = DIV_LANDS[band], P = L.mobs, k = tt % P.length;
  return { id: 'sky', name: 'บันไดสู่สรวง', ground: L.ground, boss: SKY_BOSSES[tt % 3], mobs: [P[k], P[(k + 1) % P.length], P[(k + 3) % P.length]] };
}
export const skyStage = (t: number): Stage => ({ n: SKY, land: skyLand(t), level: Math.min(140, 108 + Math.max(1, Math.min(20, t)) * 2), req: 90, count: 0, boss: true, minRar: 2, mf: 100 + t * 3 });
/** 🌋 the world boss's arena (director 26 Nov — systems/worldBoss.ts): one small map, the boss only (no other monsters),
 *  every hero of any level fights the same boss in one room */
export const WBOSS_N = 600;
/** the round arena of the world boss's map (its middle as a share of the map, its radii in px) — the map draws it, the room keeps the boss inside it (director: "never out of the round arena") */
export const WB_ARENA = { fx: 0.57, fy: 0.53, rx: 560, ry: 380 };
export const inWbArena = (x: number, y: number, W: number, H: number, k = 1) => Math.hypot((x - W * WB_ARENA.fx) / (WB_ARENA.rx * k), (y - H * WB_ARENA.fy) / (WB_ARENA.ry * k)) <= 1;
export const isWbMap = (n: number) => n === WBOSS_N;
/** ⚔ the Golden Temple free-for-all (systems/arena.ts): open all the time, any level, no monsters */
export const ARENA = 800;
/** 🕊 the Relax room (director 15 Dec: "kill each other freely, nothing drops"): the temple's free-for-all, open all the time — no
 *  event, no score, no prizes, back in 5 s; nothing is lost */
export const RELAX = 810;
export const isRelax = (n: number) => n === RELAX;
/** 🕊 (director 15 Dec: "turn PvP off in the Relax room for now") heroes cannot strike each other there — its practice boss only */
export const RELAX_PVP = false;
export const isArena = (n: number) => n === ARENA || n === RELAX;
export const WB_LAND: Land = { id: 'wboss', name: 'บัลลังก์ราชันย์', ground: 'heaven', boss: M('bs7', 'mourncrown', 'ราชันย์มงกุฎไว้ทุกข์', 192), mobs: [] };
export const ARENA_LAND: Land = { id: 'arena', name: 'วิหารทองคำ', ground: 'heaven', boss: M('bs7', 'mourncrown', 'ราชันย์มงกุฎไว้ทุกข์', 192), mobs: [] };
export const RELAX_LAND: Land = { ...ARENA_LAND, id: 'relax', name: 'ห้องรีแลกซ์' };
export const arenaStage = (level: number, n = ARENA): Stage => ({ n, land: n === RELAX ? RELAX_LAND : ARENA_LAND, level: Math.max(1, Math.min(100, level)), req: 1, count: 0, boss: false, minRar: 0, mf: 0 });
export const wbossStage = (level: number): Stage => ({ n: WBOSS_N, land: WB_LAND, level: Math.max(1, Math.min(100, level)), req: 1, count: 0, boss: false, minRar: 0, mf: 0 });
/** 🩸 Free PK (ดินแดนไร้กฎ — director 1 Dec, players Hizeds / BaNaNa: "a special map, better EXP / gold / drops, but free PK"):
 *  any level, open all the time, everyone may strike everyone (no party, no teams). The monsters are at the hero's own level
 *  (each game runs its own, like the farming maps) — tougher, and they pay more (systems/fpk.ts). Falling to a hero drops
 *  what was farmed here this visit (the war bag, systems/pvp.ts) on the ground; worn / brought gear never drops. */
export const FPK = 900;
export const isFpk = (n: number) => n === FPK;
export const FPK_LAND: Land = { id: 'war', name: 'ดินแดนไร้กฎ', ground: 'lava', boss: LANDS[2].boss, mobs: PVP_LAND.mobs };
/** the farming map a hero of this level would hunt on (loot tier, set, magic find follow it) */
export const fpkTier = (level: number) => Math.max(1, Math.min(50, Math.round((Math.max(1, level) - 1) / 2.05) + 1));
export const fpkStage = (level: number): Stage => { const t = STAGES[fpkTier(level) - 1]; return { n: FPK, land: FPK_LAND, level: Math.max(1, Math.min(100, level)), req: 1, count: 90, boss: false, minRar: t.minRar, mf: t.n * 3 }; };   // (the map's own magic find, without a boss map's +60)
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
/** a map as players read it (25 Nov: world chat said "map 500" for the Fallen Heaven; director 3 Dec: "a map name is never a
 *  number") — the special maps by name, a farming map by its land + I–X ("ป่าหมอก IV"), never "แผนที่ 500" */
export function mapName(n: number) {
  return isTeamMap(n) ? '⚔ ' + TD_LANDS[n - 561].name : isDivine(n) ? '🌑 ' + DIV_LANDS[divIdx(n)].name : isSky(n) ? `☁ บันไดสู่สรวง ขั้น ${SKY_CUR.t}` : n === HEAVEN ? HEAVEN_LAND.name : n === WILD ? 'ป่าดงดิบ' : n === 400 ? 'สนามรบ' : n === WBOSS_N ? '🌋 บอสโลก' : n === RELAX ? '🕊 ห้องรีแลกซ์' : n === ARENA ? '⚔ วิหารทองคำ' : n === FPK ? '🩸 ดินแดนไร้กฎ' : n === TOWER ? `🗼 หอคอยชั้น ${TOWER_CUR.f}` : n === 300 ? 'ป้องกันหมู่บ้าน' : n >= 1 && n <= STAGES.length ? `${STAGES[n - 1].land.name} ${ROMAN[(n - 1) % 10]}` : 'ดินแดนลึกลับ';
}
/** 💪 harder than a normal map of the same level (director 23 Nov: "monsters strong"); its boss far harder */
export const HEAVEN_MON = { hp: 1.35, atk: 1.25 }, HEAVEN_BOSS = { hp: 3, atk: 1.6 };
export const heavenBand = (level: number) => Math.max(0, HEAVEN_BANDS.findIndex(([lo, hi]) => level >= lo && level <= hi));
/** (director 3 Dec: the end-game band was crowded) channels of the Fallen Heaven: each one its own room — own monsters, own boss */
export const HEAVEN_CH = 3;
export const heavenRoomOf = (level: number, ch = 1) => `m${HEAVEN}-b${heavenBand(level) + 1}` + (ch > 1 && ch <= HEAVEN_CH ? `-c${ch}` : '');
/** the band of a room name ('m500-b3', 'm500-b3-2'), 0-based; the top band for an old plain 'm500' */
export const bandOfRoom = (room: string) => { const m = /-b(\d)/.exec(room); return m ? Math.max(0, Math.min(HEAVEN_BANDS.length - 1, Number(m[1]) - 1)) : HEAVEN_BANDS.length - 1; };
/** the monsters' level for these heroes in this band: their middle level, kept inside the band (the top band: Lv110) */
export function heavenLevel(band: number, lvs: number[]) {
  const [lo, hi] = HEAVEN_BANDS[band] ?? HEAVEN_BANDS[HEAVEN_BANDS.length - 1];
  if (band >= HEAVEN_BANDS.length - 1) { if (!lvs.length) return HEAVEN_LV - 10; const s0 = [...lvs].sort((a, b) => a - b); return Math.max(lo, Math.min(HEAVEN_LV, s0[Math.floor(s0.length / 2)] + 10)); }   // (Lv91+: a little above the heroes, up to Lv110)
  if (!lvs.length) return Math.round((lo + hi) / 2);
  const s = [...lvs].sort((a, b) => a - b), med = s[Math.floor(s.length / 2)];
  return Math.max(lo, Math.min(hi, med));
}
/** 🗼 the Cursed Tower (systems/tower.ts has its rules): one map id for all 100 floors; the floor being shown / checked now */
export const TOWER = 700;
export const isTower = (n: number) => n === TOWER;
export const TOWER_CUR = { f: 1 };
export const towerBossFloor = (f: number) => f % 10 === 0;
/** (director 28 Nov: "floors must not repeat — maps and monsters") the ground turns every floor (forest → haunted → lava → snow →
 *  dungeon → …); the floor's 3 monster kinds come from every land's monsters, shifted each floor; a boss floor's boss turns too */
export const towerLandIdx = (f: number) => ((Math.max(1, f) - 1) % LANDS.length + LANDS.length) % LANDS.length;
const TOWER_POOL = (): StageMon[] => LANDS.flatMap(l => l.mobs);
/** (28 Nov) the land a floor had before the update (20 floors each) — for games not refreshed yet (systems/tower.ts TOWER_OLD_UNTIL) */
export const towerLandOld = (f: number): Land => LANDS[Math.max(0, Math.min(LANDS.length - 1, Math.floor((f - 1) / 20)))];
export function towerLand(f: number): Land {
  const base = LANDS[towerLandIdx(f)], P = TOWER_POOL(), k = (f * 5) % P.length;
  const mobs = [P[k], P[(k + 4) % P.length], P[(k + 9) % P.length]].filter((m, i, a) => a.findIndex(q => q.key === m.key) === i);
  const boss = LANDS[(Math.max(1, Math.floor(f / 10)) - 1 + LANDS.length) % LANDS.length].boss;
  return { ...base, mobs, boss };
}
/** the monsters' level on a floor (1 → Lv4, 50 → Lv57, 100 → Lv110) */
export const towerLevel = (f: number) => Math.round(3 + f * 1.07);
export const towerStage = (f: number): Stage => ({ n: TOWER, land: towerLand(f), level: towerLevel(f), req: 1, count: 0, boss: towerBossFloor(f), minRar: f >= 60 ? 2 : f >= 30 ? 1 : 0, mf: 20 + f });
export const stageOf = (n: number, level: number): Stage => isTeamMap(n) ? tdStage(n, level) : isDivine(n) ? divStage(n) : isSky(n) ? skyStage(SKY_CUR.t) : n === WILD ? wildStage(level) : isTower(n) ? towerStage(TOWER_CUR.f) : isDungeon(n) ? dungeonStage(n - DUNGEON, level) : isRaid(n) ? raidStage(level) : isPvp(n) ? pvpStage(level) : isWbMap(n) ? wbossStage(level) : isArena(n) ? arenaStage(level, n) : isFpk(n) ? fpkStage(level) : isHeaven(n) ? heavenStage(heavenLevel(heavenBand(level), [level])) : STAGES[n - 1];
/** mine pits of the Deepwild: each pit has its own ore, rare gem and the level needed to dig there */
export const PITS = [
  { ore: 'ore_iron', gem: 'gem_emerald', req: 1, name: 'เหมืองเหล็ก' },
  { ore: 'ore_silver', gem: 'gem_soul', req: 20, name: 'เหมืองเงิน' },
  { ore: 'ore_obsidian', gem: 'gem_magma', req: 40, name: 'เหมืองออบซิเดียน' },
  { ore: 'ore_frost', gem: 'gem_frosttear', req: 60, name: 'เหมืองคริสตัล' },
  { ore: 'ore_mithril', gem: 'gem_crown', req: 80, name: 'เหมืองมิธริล' },
];
/** Monster stats for a stage level, tuned against a reference hero of the same level (typical gear):
 *  ATK ≈ 10+5L, HP ≈ 150+43L, DEF ≈ 1.7L (checked with tests/sim). Targets: a normal monster dies in ~3 hits and
 *  alone would kill the hero in ~55 s; a boss takes ~120 hits (about a minute with skills) and kills in ~28 s.
 *  Each monster keeps its own character via kind factors (tougher / harder-hitting than average). */
/** 0 below monster level 65, rising to 1 at level 84 and up (the late-game toughness — scaleStats) */
export const lateGame = (L: number) => Math.max(0, Math.min(1, (L - 64) / 20));
/** director 15 Nov: every monster hits 5% harder (balance — not announced) */
export const MON_ATK_UP = 1.05;
/** director 15 Nov: ordinary farming pays closer to roaming-boss hunting */
export const NORMAL_EXP = 1.3;
/** director 15 Nov: "a monster of your own level must not fall in one hit". The live saves (15 Nov, 120 heroes) hit
 *  ~1.8x the reference hero under Lv10, ~2.9x at Lv10-19, ~3.5x at Lv20-29 and ~4x from Lv30 (rarer gear + upgrades), so
 *  ordinary monsters get this much more HP → a typical hero needs ~3 hits again (the starter floor stays below). */
export const gearHp = (L: number) => Math.min(3.8, 1 + 0.11 * Math.max(0, L - 1));
/** dungeon waves are timed: their monsters take only part of the gear HP (about 2x the old HP, not ~4x) */
export const dungeonHpK = (L: number) => Math.min(1, 2 / gearHp(L));
export function scaleStats(base: { level: number; hp: number; atk: number; def: number; exp: number; gold: [number, number]; attackCooldown?: number }, level: number, boss: boolean) {
  const L = level, refAtk = 10 + 5 * L, refHp = 150 + 43 * L, refDef = 1.7 * L;
  const kf = Math.min(1.6, Math.max(0.6, base.hp / (60 * Math.pow(Math.max(1, base.level), 1.35))));
  const ka = Math.min(1.4, Math.max(0.7, base.atk / (7 + base.level * 2.6)));
  const def = Math.round(2 + L * 0.9);
  const heroHit = refAtk * 100 / (100 + def * 3) * 1.08;
  // director: a brand-new hero (first form, starter sword: ATK ≈ 18.5 + 2.5L) needs 3-4 hits per monster, never 1-2 —
  // a floor on normal monsters' HP (only binds at low levels, where the real hero out-hits the reference)
  const newHit = (18.5 + 2.5 * L) * 100 / (100 + def * 3);
  const late = 1 + 3 * lateGame(L), gk = Math.max(gearHp(L), late * 1.6) / late;   // (real gear, see gearHp; from Lv65 the late-game step below takes over)
  const hp = Math.round(boss ? heroHit * 120 : Math.max(heroHit * 3 * kf * gk, newHit * 3.5));
  const cd = (base.attackCooldown ?? 1400) / 1000;
  const want = refHp * cd / (boss ? 28 : 55) * ka;
  const atk = Math.round(want * (100 + refDef * 3) / 100);
  // MMO pace (target: Lv100 in about one month of 24 h auto farming, ~1300 kills/h):
  // a level takes about 12 + 1.2·L^2.2 kills on a map of your level → Lv10 ≈ 200 kills (10 min), Lv50 ≈ 6 500 (5 h), Lv90 ≈ 24 000 (18 h)
  const killsPerLevel = 12 + 1.2 * Math.pow(L, 2.2);
  const one = expBase(L) * (0.8 + 0.4 * kf) / (1.2 * killsPerLevel);   // (the reference curve: a longer bar from Lv60 does not raise kill EXP)
  const exp = Math.max(1, Math.round(boss ? one * 60 : one * NORMAL_EXP));
  const g = (k: number) => Math.round(k * (boss ? 15 : 1));
  // gold is scarce (director: no inflation) — and only ~40% of kills drop any (rewards.ts)
  // ⚔ the late game (director 2026-11-14): from monster level 65 normal monsters get tougher step by step (HP up to x4,
  // attack up to x3 at level 84+) so gear upgrades (+1..+10) clearly matter. EXP stays the same: the late levels take
  // longer on purpose (director: a game that lasts — Lv100 should not come in 2–3 days).
  // (bosses — roaming and dungeon — too, a little less: HP up to x2.5, attack up to x2 — director: the roaming boss on a
  //  high-level map must hit harder)
  const f = lateGame(L), hm = boss ? 1 + 1.5 * f : 1 + 3 * f, am = boss ? 1 + f : 1 + 2 * f;
  return { hp: Math.round(hp * hm), atk: Math.round(atk * am * MON_ATK_UP), def, exp, gold: [g(1 + L * 0.2), g(2 + L * 0.4)] as [number, number] };
}
