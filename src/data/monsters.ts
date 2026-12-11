export type MonsterKind = 'slime' | 'shroom' | 'wolf' | 'goblin' | 'wisp' | 'treant' | 'deer' | 'boar'
  | 'rat' | 'skeleton' | 'skarcher' | 'ghost' | 'spider' | 'imp' | 'golem' | 'salamander' | 'icewolf' | 'yeti'
  | 'stag' | 'dragon' | 'frostgiant' | 'skking' | 'jailer'
  | 'seraphknight' | 'lightwraith' | 'stonelion' | 'seraph'   // (Fallen Heaven, director 22 Nov)
  | 'mourncrown'   // (🌋 the world boss, director 26 Nov — systems/worldBoss.ts)
  // 🌑 the divine lands + the sky dungeon (director 3 Dec — systems/divine.ts sets their real numbers)
  | 'skyguard' | 'fallenarcher' | 'wingedlion' | 'cherub' | 'pegasus' | 'archangel'
  | 'cloudgolem' | 'valkyrie' | 'garuda' | 'thundernaga' | 'stormram' | 'thundergod'
  | 'starknight' | 'nebula' | 'starstag' | 'ophanim' | 'cometdog' | 'starking'
  | 'skytitan' | 'garudaking' | 'yaksha'
  | 'voidcrab' | 'sentinel' | 'alienraider' | 'sandworm' | 'voidsquid' | 'alienlord'
  | 'coralgolem' | 'merfolk' | 'angler' | 'krakenqueen' | 'automaton' | 'forgeimp' | 'ironslime' | 'colossus' | 'mirrorghost' | 'jester' | 'glassspider' | 'mirrorqueen';   // (⚔ the team dungeon, director 11 Dec — its level comes from the party: systems/teamDungeon.ts)   // (🌌 the space map, director 10 Dec)

export interface Drop { id: string; chance: number; min?: number; max?: number }

export interface MonsterDef {
  kind: MonsterKind;
  name: string;
  level: number;
  hp: number;
  atk: number;
  def: number;
  exp: number;
  gold: [number, number];
  speed: number;
  aggro: number; // px
  attackRange: number;
  attackCooldown: number; // ms
  ranged?: boolean;
  boss?: boolean;
  bodyRadius: number;
  drops: Drop[];
  /** wild animal (resource map): no gear/gold, meat instead */
  animal?: boolean;
  /** runs away when hit instead of fighting */
  flee?: boolean;
  /** chance that a landed hit stuns the hero */
  stun?: number;
  /** meat (food) dropped, random amount */
  meat?: [number, number];
}

export const MONSTERS = <Record<MonsterKind, MonsterDef>><unknown>{
  slime: {
    kind: 'slime', name: 'สไลม์เขียว', level: 1, hp: 40, atk: 7, def: 1, exp: 9, gold: [2, 6], speed: 34, aggro: 70,
    attackRange: 18, attackCooldown: 1400, bodyRadius: 7,
    drops: [{ id: 'slime_gel', chance: 0.6 }, { id: 'hp_potion', chance: 0.03 }, { id: 'mana_shard', chance: 0.03 }],
  },
  shroom: {
    kind: 'shroom', name: 'เห็ดพิษ', level: 3, hp: 75, atk: 12, def: 3, exp: 17, gold: [4, 10], speed: 38, aggro: 80,
    attackRange: 18, attackCooldown: 1300, bodyRadius: 7,
    drops: [{ id: 'spore_cap', chance: 0.55 }, { id: 'mp_potion', chance: 0.03 }, { id: 'mana_shard', chance: 0.05 }],
  },
  wolf: {
    kind: 'wolf', name: 'หมาป่าเงา', level: 6, hp: 150, atk: 22, def: 6, exp: 34, gold: [8, 18], speed: 70, aggro: 110,
    attackRange: 22, attackCooldown: 1100, bodyRadius: 9,
    drops: [{ id: 'wolf_pelt', chance: 0.5 }, { id: 'hp_potion', chance: 0.03 }, { id: 'mana_shard', chance: 0.07 }, { id: 'leather_armor', chance: 0.02 }],
  },
  goblin: {
    kind: 'goblin', name: 'ก็อบลินพราน', level: 8, hp: 190, atk: 26, def: 8, exp: 46, gold: [12, 26], speed: 46, aggro: 140,
    attackRange: 110, attackCooldown: 1800, ranged: true, bodyRadius: 7,
    drops: [{ id: 'goblin_fang', chance: 0.5 }, { id: 'mana_shard', chance: 0.09 }, { id: 'copper_ring', chance: 0.03 }, { id: 'iron_sword', chance: 0.03 }],
  },
  wisp: {
    kind: 'wisp', name: 'วิญญาณพงไพร', level: 11, hp: 240, atk: 34, def: 10, exp: 70, gold: [18, 34], speed: 40, aggro: 130,
    attackRange: 100, attackCooldown: 2000, ranged: true, bodyRadius: 7,
    drops: [{ id: 'wisp_essence', chance: 0.5 }, { id: 'mp_potion', chance: 0.03 }, { id: 'mana_shard', chance: 0.12 }, { id: 'sage_pendant', chance: 0.02 }],
  },
  treant: {
    kind: 'treant', name: 'ผู้พิทักษ์ธอร์นวูด', level: 15, hp: 4200, atk: 48, def: 16, exp: 900, gold: [400, 600], speed: 34, aggro: 170,
    attackRange: 40, attackCooldown: 1600, boss: true, bodyRadius: 20,
    drops: [{ id: 'heart_of_forest', chance: 1 }, { id: 'ancient_core', chance: 1, min: 2, max: 3 }, { id: 'flame_saber', chance: 0.5 }, { id: 'knight_plate', chance: 0.5 }, { id: 'mana_shard', chance: 1, min: 3, max: 6 }, { id: 'hp_potion_l', chance: 1, min: 2, max: 3 }],
  },
  deer: {
    kind: 'deer', name: 'กวางป่า', level: 2, hp: 95, atk: 9, def: 2, exp: 7, gold: [0, 0], speed: 64, aggro: 0,
    attackRange: 22, attackCooldown: 1400, bodyRadius: 8, drops: [],
    animal: true, flee: true, stun: 0.25, meat: [2, 6],
  },
  boar: {
    kind: 'boar', name: 'หมูป่าเขี้ยวตัน', level: 5, hp: 190, atk: 15, def: 5, exp: 13, gold: [0, 0], speed: 56, aggro: 0,
    attackRange: 22, attackCooldown: 1300, bodyRadius: 9, drops: [],
    animal: true, stun: 0.3, meat: [4, 11],
  },
};

// ---- later regions (art imported; regions are built step by step) ----
const R = (kind: MonsterKind, name: string, level: number, o: Partial<MonsterDef> = {}): MonsterDef => ({
  kind, name, level, hp: Math.round(60 * Math.pow(level, 1.35)), atk: Math.round(7 + level * 2.6), def: Math.round(level * 0.9),
  exp: Math.round(9 * Math.pow(level, 1.25)), gold: [level * 2, level * 4], speed: 44, aggro: 0, attackRange: 20, attackCooldown: 1300,
  bodyRadius: 8, drops: [{ id: 'mana_shard', chance: 0.1 }, { id: 'hp_potion', chance: 0.006 }, { id: 'mp_potion', chance: 0.004 }], ...o,   // (15 Nov: 10% → 5%; 23 Nov: → 0.6% + 0.4% mana — CBT heroes held up to 10,846; potions now come from the shop's daily limit, the kitchen and the market)
});
Object.assign(MONSTERS, {
  rat: R('rat', 'หนูยักษ์ตาแดง', 4, { speed: 60, bodyRadius: 6 }),
  skeleton: R('skeleton', 'โครงกระดูกนักรบ', 22),
  skarcher: R('skarcher', 'โครงกระดูกพลธนู', 24, { ranged: true, attackRange: 110, attackCooldown: 1900 }),
  ghost: R('ghost', 'วิญญาณถือตะเกียง', 27, { ranged: true, attackRange: 100, attackCooldown: 2000 }),
  spider: R('spider', 'แมงมุมพิษ', 33, { speed: 58, bodyRadius: 10 }),
  imp: R('imp', 'อิมป์ไฟ', 52, { ranged: true, attackRange: 105, bodyRadius: 6 }),
  salamander: R('salamander', 'ซาลาแมนเดอร์ไฟ', 55, { bodyRadius: 11 }),
  golem: R('golem', 'โกเลมลาวา', 58, { speed: 30, bodyRadius: 14 }),
  icewolf: R('icewolf', 'หมาป่าน้ำแข็ง', 63, { speed: 72, bodyRadius: 11 }),
  yeti: R('yeti', 'เยติ', 67, { speed: 36, bodyRadius: 13 }),
  jailer: R('jailer', 'ผู้คุมคุกโซ่ตรวน', 85, { speed: 34, bodyRadius: 12 }),
  // 🪽 Fallen Heaven (the big shared map for everyone, Lv100+ — director 22 Nov)
  seraphknight: R('seraphknight', 'อัศวินฟ้าร่วง', 105, { speed: 40, bodyRadius: 11, attackRange: 30 }),
  lightwraith: R('lightwraith', 'ภูตแสงแตกสลาย', 108, { speed: 52, bodyRadius: 10, ranged: true, attackRange: 95, attackCooldown: 1800 }),
  stonelion: R('stonelion', 'สิงโตหินเฝ้าวิหาร', 112, { speed: 34, bodyRadius: 16, attackRange: 34 }),
  stag: R('stag', 'กวางยักษ์คำสาป', 30, { boss: true, hp: 26000, speed: 40, attackRange: 50, bodyRadius: 26, exp: 6000, gold: [1500, 2500] }),
  dragon: R('dragon', 'มังกรลาวา', 60, { boss: true, hp: 160000, speed: 34, attackRange: 70, bodyRadius: 40, exp: 40000, gold: [8000, 12000] }),
  frostgiant: R('frostgiant', 'ยักษ์น้ำแข็ง', 70, { boss: true, hp: 240000, speed: 30, attackRange: 60, bodyRadius: 30, exp: 60000, gold: [10000, 15000] }),
  skking: R('skking', 'ราชาโครงกระดูก', 90, { boss: true, hp: 520000, speed: 36, attackRange: 56, bodyRadius: 26, exp: 150000, gold: [20000, 30000] }),
  seraph: R('seraph', 'เทวาผู้ร่วงหล่น', 120, { boss: true, hp: 900000, speed: 34, attackRange: 64, bodyRadius: 30, exp: 260000, gold: [35000, 50000] }),
  // 🌋 the world boss: its HP is the event's (2,000,000,000), its hits a share of the hero's max HP (worldBoss.ts WB_HIT)
  // 🌑 divine lands (Lv115 / 125 / 135) and the sky dungeon's bosses — HP / ATK / pay come from systems/divine.ts (these
  //  base numbers are only the fallback a game shows before the room's list arrives)
  skyguard: R('skyguard', 'ทหารเทวา', 115, { speed: 46, bodyRadius: 11, attackRange: 32 }),
  fallenarcher: R('fallenarcher', 'เทวดาธนูตกสวรรค์', 115, { speed: 44, bodyRadius: 10, ranged: true, attackRange: 115, attackCooldown: 1700 }),
  wingedlion: R('wingedlion', 'สิงห์ปีกทอง', 116, { speed: 58, bodyRadius: 16, attackRange: 36 }),
  cherub: R('cherub', 'เทวดาน้อยถือคัมภีร์', 114, { speed: 50, bodyRadius: 8, ranged: true, attackRange: 105, attackCooldown: 1500 }),
  pegasus: R('pegasus', 'เพกาซัสทองคำ', 117, { speed: 64, bodyRadius: 16, attackRange: 38 }),
  archangel: R('archangel', 'อัครเทวดาหกปีก', 120, { boss: true, hp: 5000000, speed: 38, attackRange: 70, bodyRadius: 32, exp: 400000, gold: [60000, 90000] }),
  cloudgolem: R('cloudgolem', 'โกเลมเมฆสายฟ้า', 126, { speed: 34, bodyRadius: 17, attackRange: 40, attackCooldown: 1700 }),
  valkyrie: R('valkyrie', 'วาลคิรีสายฟ้า', 125, { speed: 50, bodyRadius: 11, ranged: true, attackRange: 120, attackCooldown: 1600 }),
  garuda: R('garuda', 'ครุฑนักรบ', 125, { speed: 56, bodyRadius: 12, attackRange: 34, attackCooldown: 1100 }),
  thundernaga: R('thundernaga', 'นาคสายฟ้า', 127, { speed: 42, bodyRadius: 16, ranged: true, attackRange: 110, attackCooldown: 1800 }),
  stormram: R('stormram', 'แกะวิญญาณพายุ', 124, { speed: 66, bodyRadius: 12, attackRange: 34 }),
  thundergod: R('thundergod', 'เทพอสนี', 130, { boss: true, hp: 9000000, speed: 38, attackRange: 74, bodyRadius: 32, exp: 700000, gold: [90000, 130000] }),
  starknight: R('starknight', 'อัศวินดวงดาว', 135, { speed: 46, bodyRadius: 11, attackRange: 34 }),
  nebula: R('nebula', 'ภูตเนบิวลา', 135, { speed: 48, bodyRadius: 10, ranged: true, attackRange: 115, attackCooldown: 1600 }),
  starstag: R('starstag', 'กวางกลุ่มดาว', 136, { speed: 60, bodyRadius: 16, attackRange: 38 }),
  ophanim: R('ophanim', 'โอฟานิมวงล้อดวงตา', 137, { speed: 40, bodyRadius: 12, ranged: true, attackRange: 125, attackCooldown: 1900 }),
  cometdog: R('cometdog', 'สุนัขดาวหาง', 134, { speed: 74, bodyRadius: 11, attackRange: 32, attackCooldown: 1100 }),
  starking: R('starking', 'ราชันย์ดวงดาว', 140, { boss: true, hp: 18000000, speed: 36, attackRange: 80, bodyRadius: 34, exp: 1200000, gold: [130000, 180000] }),
  skytitan: R('skytitan', 'ไททันแห่งสรวง', 120, { boss: true, hp: 1200000, speed: 34, attackRange: 76, bodyRadius: 34, exp: 0, gold: [0, 0], attackCooldown: 1500 }),
  garudaking: R('garudaking', 'พญาครุฑทองคำ', 120, { boss: true, hp: 1200000, speed: 44, attackRange: 70, bodyRadius: 32, exp: 0, gold: [0, 0], attackCooldown: 1300 }),
  yaksha: R('yaksha', 'ยักษ์ทวารบาล', 120, { boss: true, hp: 1200000, speed: 32, attackRange: 78, bodyRadius: 34, exp: 0, gold: [0, 0], attackCooldown: 1600 }),
  // 🌌 the space map (Lv145 — systems/divine.ts DIV_MAP[3] sets the real numbers)
  voidcrab: R('voidcrab', 'ปูผลึกอวกาศ', 145, { speed: 44, bodyRadius: 14, attackRange: 34 }),
  sentinel: R('sentinel', 'หุ่นยนต์ทหารตาแดง', 145, { speed: 48, bodyRadius: 12, ranged: true, attackRange: 125, attackCooldown: 1600 }),
  alienraider: R('alienraider', 'ทหารต่างดาว', 146, { speed: 50, bodyRadius: 11, ranged: true, attackRange: 115, attackCooldown: 1500 }),
  sandworm: R('sandworm', 'หนอนดาวเคราะห์น้อย', 147, { speed: 38, bodyRadius: 18, attackRange: 42, attackCooldown: 1700 }),
  voidsquid: R('voidsquid', 'ปลาหมึกห้วงอวกาศ', 144, { speed: 56, bodyRadius: 12, attackRange: 40, attackCooldown: 1200 }),
  // ⚔ the team dungeon (maps 561-563): the room sets each one's level and HP from the party (systems/teamDungeon.ts)
  coralgolem: R('coralgolem', 'โกเลมปะการัง', 60, { speed: 34, bodyRadius: 15, attackRange: 40, attackCooldown: 1600 }),
  merfolk: R('merfolk', 'นักรบเงือกตรีศูล', 60, { speed: 50, bodyRadius: 11, attackRange: 46, attackCooldown: 1300 }),
  angler: R('angler', 'ปลาตะเกียงใต้สมุทร', 60, { speed: 54, bodyRadius: 12, attackRange: 36, attackCooldown: 1200 }),
  krakenqueen: R('krakenqueen', 'ราชินีคราเคน', 62, { boss: true, speed: 34, attackRange: 82, bodyRadius: 34 }),
  automaton: R('automaton', 'หุ่นกลไกทองเหลือง', 62, { speed: 40, bodyRadius: 13, attackRange: 40, attackCooldown: 1500 }),
  forgeimp: R('forgeimp', 'ภูตช่างตีเหล็ก', 62, { speed: 64, bodyRadius: 7, ranged: true, attackRange: 105, attackCooldown: 1600 }),
  ironslime: R('ironslime', 'สไลม์เหล็กหลอมเหลว', 62, { speed: 36, bodyRadius: 13, attackRange: 38, attackCooldown: 1400 }),
  colossus: R('colossus', 'ยักษ์เหล็กกล้าไอน้ำ', 64, { boss: true, speed: 30, attackRange: 86, bodyRadius: 36 }),
  mirrorghost: R('mirrorghost', 'ปีศาจเศษกระจก', 64, { speed: 56, bodyRadius: 11, attackRange: 42, attackCooldown: 1200 }),
  jester: R('jester', 'ตัวตลกเงา', 64, { speed: 66, bodyRadius: 10, attackRange: 36, attackCooldown: 1000 }),
  glassspider: R('glassspider', 'แมงมุมแก้วฝันร้าย', 64, { speed: 58, bodyRadius: 13, ranged: true, attackRange: 110, attackCooldown: 1700 }),
  mirrorqueen: R('mirrorqueen', 'ราชินีกระจกฝันร้าย', 66, { boss: true, speed: 38, attackRange: 84, bodyRadius: 32 }),
  alienlord: R('alienlord', 'จอมทัพต่างดาว', 150, { boss: true, hp: 30000000, speed: 36, attackRange: 80, bodyRadius: 34, exp: 1800000, gold: [180000, 250000] }),
  mourncrown: R('mourncrown', 'ราชันย์มงกุฎไว้ทุกข์', 100, { boss: true, hp: 2000000000, speed: 46, attackRange: 84, bodyRadius: 40, exp: 0, gold: [0, 0], attackCooldown: 1500 }),
});
