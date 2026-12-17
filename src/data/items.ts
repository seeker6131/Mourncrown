// Item database. Icons are generated in art/iconArt.ts using `icon` keys.

import { WINGS } from './wings';
import { MOUNTS, type MountId } from './mounts';
export type ItemType = 'weapon' | 'armor' | 'helmet' | 'boots' | 'accessory' | 'consumable' | 'material';
export type EquipSlot = 'weapon' | 'armor' | 'helmet' | 'boots' | 'accessory';
/** 🛡 the gear slots (director 22 Nov: 3 → 5, + helmet + boots) — every list of slots in the game reads this one */
export const GEAR_SLOTS: EquipSlot[] = ['weapon', 'armor', 'helmet', 'boots', 'accessory'];
export const isGearType = (t: string): t is EquipSlot => (GEAR_SLOTS as string[]).includes(t);
/** the slot names players see */
export const SLOT_TH: Record<EquipSlot, string> = { weapon: 'อาวุธ', armor: 'เกราะ', helmet: 'หมวก', boots: 'รองเท้า', accessory: 'เครื่องประดับ' };

export interface ItemDef {
  /** ⚜ a GOD Set piece: made at the divine forge only (never in drops, the wheel, fusing or weapon swaps) */
  god?: true;
  id: string;
  name: string;
  type: ItemType;
  icon: string;
  desc: string;
  price: number; // buy price (sell = 40%)
  rarity: number; // shop/base rarity (instances roll their own)
  /** 🎡 a selector chest: open it to choose one piece of gear of this rarity */
  pick?: number;
  atk?: number;
  matk?: number;
  def?: number;
  hp?: number;
  mp?: number;
  crit?: number; // percent
  aspd?: number; // attack speed %
  mf?: number; // magic find % (better drop rarity)
  /** equipment base tier 1..5 (drop level band) */
  tier?: number;
  heal?: number; // consumable HP
  /** ⚡ gives daily gathering / hunting energy back (systems/economy.ts) */ stamina?: boolean;
  /** 🎁 a Secret Box: opened by the server (systems/secretBox.ts), never by useItem */ sbox?: boolean;
  /** 📣 the post event's box: opened by the server (systems/promoBox.ts), never by useItem */ promo?: boolean;
  /** cannot be traded or put on the market */ bound?: boolean;
  /** 📜 a transfer deed for a wing / mount (systems/petTrade.ts): used = the owner gets it */ tok?: { k: 'w' | 'm'; id: string };
  /** + this % of max HP / MP on top (director 15 Nov: potions must matter at every level) */ healPct?: number; manaPct?: number;
  mana?: number; // consumable MP
  /** visual tier for hero sprite (weapon/armor look) */
  look?: number;
  stack?: boolean;
  /** consumables: timed buff, food added to the village store, or teleport home */
  buff?: { stat: 'atk' | 'def' | 'exp'; pct: number; mins: number };
  food?: number;
  recall?: boolean;
  /** alchemy elixir: strong timed bonuses in % (one elixir active at a time, separate from food/tonic buffs) */
  elixir?: { atk?: number; def?: number; hp?: number; crit?: number; aspd?: number; exp?: number; mins: number };
  /** class line this gear is made for (sword / archer / mage / cleric); unset = any class */
  cls?: 'sword' | 'archer' | 'mage' | 'cleric' | 'assassin';
}

// Rarity drives power: Common, Uncommon, Rare, Super Rare, Legend, SL (Supreme Legend)
export const RARITY_COLORS = [0xd8d4c8, 0x6fe07a, 0x5aa8ff, 0xc77dff, 0xffa53a, 0xff4a5a, 0xfff2b8];   // (6 = SSL: pearl white, the frame itself is a rainbow — ui/kit.ts)
export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Super Rare', 'Legend', 'SL', 'SSL'];
/** SL (index 5) is by far the strongest: ~2x Legend, 6 affixes rolled at the top of their range */
export const RARITY_MULT = [1, 1.35, 1.8, 2.5, 3.6, 7.0];
/** Gear made for one class line; other classes can wear it at reduced power. */
export const OFF_CLASS_MULT = 0.6;
/** Gear power comes only from the item's fixed rarity (no level requirement — anyone can wear anything;
 *  gear of another class line gives OFF_CLASS_MULT). T = weapon power, D / H = armour defence / HP per rarity. */
export const GEAR_T = [10, 45, 110, 200, 320, 520], GEAR_D = [3, 15, 35, 60, 95, 160], GEAR_H = [15, 80, 200, 380, 600, 1000];
type Prof = (r: number) => Partial<Record<'atk' | 'matk' | 'def' | 'hp' | 'mp' | 'crit' | 'aspd' | 'mf', number>>;
const T = (r: number, k: number) => Math.round(GEAR_T[r] * k);
const LINE: Record<string, Prof> = {
  sword: r => ({ atk: T(r, 1), crit: r ? 2 + r : 0 }),
  mage: r => ({ matk: T(r, 1), mp: 20 + r * 20 }),   // (director 15 Dec: 1.15 → 1 as the sword's ATK, and no ATK — the mage never used it)   // (director 15 Dec: 1.15 → 1, the same as the sword's ATK — the staff was the strongest weapon)
  archer: r => ({ atk: T(r, 0.95), crit: 3 + r * 2, aspd: r >= 2 ? r * 2 : 0 }),
  cleric: r => ({ atk: T(r, 1), def: Math.round(GEAR_D[r] * 0.6), hp: Math.round(GEAR_H[r] * 0.5) }),   // (director 15 Dec: ATK 0.8 → 1 — with real gear the hammer hit the boss at 0.6x the sword)
  assassin: r => ({ atk: T(r, 0.9), crit: 3 + r * 2, aspd: r >= 1 ? r + 1 : 0 }),   // (🗡 twin daggers: a little less ATK than the sword, more crit and speed)
  // (22 Nov rebalance: the body armour's defence is shared with the new helmet and boots — all three together give 15%
  //  more than the armour alone did, so the monsters' numbers stay right)
  armor: r => ({ def: Math.round(GEAR_D[r] * 0.6), hp: Math.round(GEAR_H[r] * 0.6), aspd: r >= 3 ? r : 0 }),
  helmet: r => ({ def: Math.round(GEAR_D[r] * 0.3), hp: Math.round(GEAR_H[r] * 0.35), crit: r >= 2 ? r : 0 }),
  boots: r => ({ def: Math.round(GEAR_D[r] * 0.25), hp: Math.round(GEAR_H[r] * 0.2), aspd: r >= 1 ? r + 1 : 0 }),
  // (15 Dec: one attack number — it counts as ATK, or MATK for the mage: stats.ts mainAtk; it was ATK + MATK, half always wasted)
  accessory: r => ({ atk: T(r, 0.25), hp: Math.round(GEAR_H[r] * 0.5), crit: 2 + r, mf: 5 + r * 5 }),
};
/** accessories with their own flavour */
const ACC: Record<string, Prof> = {
  ruby_amulet: r => ({ atk: T(r, 0.4), hp: GEAR_H[r] }),
  sage_pendant: r => ({ matk: T(r, 0.4), mp: 30 + r * 20 }),
};

/** ⚜ (director 3 Dec: "GOD must be truly godly, clearly above SL") a GOD Set piece = the SL numbers ×GOD_K (crit / attack speed ×GOD_K2) */
export const GOD_K = 1.5, GOD_K2 = 1.25;
/** ✦ a piece's divine awakening (systems/divine.ts AWAKE_*): +10% of its numbers per stage, 5 stages, on top of the upgrades */
export const awakeK = (dv?: number) => 1 + 0.10 * Math.max(0, Math.min(5, Math.floor(dv ?? 0)));
export const ITEMS: Record<string, ItemDef> = {
  // Weapons
  wood_sword: { id: 'wood_sword', cls: 'sword', name: 'ดาบไม้ฝึกหัด', type: 'weapon', icon: 'sword0', desc: 'ดาบไม้สำหรับนักผจญภัยมือใหม่', price: 20, rarity: 0, atk: 4, look: 0 },
  iron_sword: { id: 'iron_sword', cls: 'sword', name: 'ดาบเหล็กกล้า', type: 'weapon', icon: 'sword1', desc: 'ดาบเหล็กคมกริบจากช่างตีเหล็ก', price: 180, rarity: 1, atk: 12, look: 1 },
  knight_blade: { id: 'knight_blade', cls: 'sword', name: 'ดาบอัศวินเงิน', type: 'weapon', icon: 'sword2', desc: 'ดาบเงินของอัศวินแห่งเอลเดอร์โกรฟ', price: 650, rarity: 2, atk: 24, crit: 3, look: 2 },
  flame_saber: { id: 'flame_saber', cls: 'sword', name: 'ดาบเพลิงอัคคี', type: 'weapon', icon: 'sword3', desc: 'ดาบที่ลุกโชนด้วยไฟนิรันดร์ คมดาบร้อนแรง', price: 2400, rarity: 3, atk: 40, crit: 5, look: 3 },
  oak_staff: { id: 'oak_staff', cls: 'mage', name: 'คทาไม้โอ๊ค', type: 'weapon', icon: 'staff0', desc: 'คทาเวทที่ขยายพลังเวทมนตร์', price: 220, rarity: 1, matk: 18, look: 4 },
  apprentice_wand: { id: 'apprentice_wand', cls: 'mage', name: 'ไม้กายสิทธิ์ฝึกหัด', type: 'weapon', icon: 'wand0', desc: 'ไม้กายสิทธิ์อันแรกของจอมเวท', price: 50, rarity: 0, matk: 8, look: 4 },
  moon_staff: { id: 'moon_staff', cls: 'mage', name: 'คทาจันทราปราชญ์', type: 'weapon', icon: 'staff2', desc: 'คทาประดับจันทร์เสี้ยว เพิ่มพลังเวทและมานา', price: 720, rarity: 2, matk: 34, mp: 40, look: 4 },
  void_staff: { id: 'void_staff', cls: 'mage', name: 'คทาหัวกะโหลกทมิฬ', type: 'weapon', icon: 'staff3', desc: 'คทาอัญมณีม่วงจากเหวลึก พลังเวทมหาศาล', price: 2600, rarity: 3, matk: 58, crit: 4, look: 4 },
  short_bow: { id: 'short_bow', cls: 'archer', name: 'ธนูสั้นไม้ยู', type: 'weapon', icon: 'bow0', desc: 'ธนูเบาสำหรับนักธนูมือใหม่', price: 60, rarity: 0, atk: 5, crit: 3, look: 0 },
  hunter_bow: { id: 'hunter_bow', cls: 'archer', name: 'ธนูพรานโค้งกลับ', type: 'weapon', icon: 'bow1', desc: 'ธนูโค้งกลับของพรานป่า ยิงแรงและแม่น', price: 200, rarity: 1, atk: 13, crit: 5, look: 1 },
  elven_bow: { id: 'elven_bow', cls: 'archer', name: 'ธนูยาวเอลฟ์เงิน', type: 'weapon', icon: 'bow2', desc: 'ธนูยาวสีเงินของเอลฟ์ ยิงเร็วขึ้น', price: 700, rarity: 2, atk: 25, crit: 8, aspd: 6, look: 2 },
  emerald_bow: { id: 'emerald_bow', cls: 'archer', name: 'ธนูวิญญาณมรกต', type: 'weapon', icon: 'bow3', desc: 'ธนูที่วิญญาณพงไพรสถิต คริติคอลสูงมาก', price: 2500, rarity: 3, atk: 42, crit: 12, aspd: 8, look: 3 },
  iron_mace: { id: 'iron_mace', cls: 'cleric', name: 'กระบองเหล็ก', type: 'weapon', icon: 'mace0', desc: 'กระบองหนักของผู้พิทักษ์ เพิ่มความทนทาน', price: 70, rarity: 0, atk: 4, def: 3, hp: 20, look: 0 },
  war_hammer: { id: 'war_hammer', cls: 'cleric', name: 'ค้อนศึก', type: 'weapon', icon: 'hammer1', desc: 'ค้อนศึกหัวเหล็ก ทุบแรงและป้องกันดี', price: 210, rarity: 1, atk: 10, def: 6, hp: 60, look: 1 },
  bulwark_hammer: { id: 'bulwark_hammer', cls: 'cleric', name: 'ค้อนป้อมเหล็กกล้า', type: 'weapon', icon: 'hammer2', desc: 'ค้อนหนักของอัศวินเหล็กกล้า เกราะหนาขึ้นมาก', price: 680, rarity: 2, atk: 20, def: 12, hp: 140, look: 2 },
  titan_maul: { id: 'titan_maul', cls: 'cleric', name: 'ค้อนยักษ์ไททัน', type: 'weapon', icon: 'hammer3', desc: 'ค้อนยักษ์จารึกอักษรรูน ทั้งแรงทั้งทน', price: 2500, rarity: 3, atk: 34, def: 20, hp: 260, look: 3 },
  // 🗡 the assassin's twin daggers (director 10 Dec): fast and sharp — crit and speed over raw ATK
  twin_shiv: { id: 'twin_shiv', cls: 'assassin', name: 'มีดคู่ฝึกหัด', type: 'weapon', icon: 'dagger0', desc: 'มีดเหล็กคู่สำหรับนักฆ่ามือใหม่', price: 60, rarity: 0, atk: 4, crit: 3, look: 0 },
  steel_fangs: { id: 'steel_fangs', cls: 'assassin', name: 'มีดคู่เขี้ยวเหล็ก', type: 'weapon', icon: 'dagger1', desc: 'มีดเหล็กกล้าคู่ คมกริบ ตีไว', price: 200, rarity: 1, atk: 11, crit: 5, aspd: 3, look: 1 },
  moon_kris: { id: 'moon_kris', cls: 'assassin', name: 'มีดคู่จันทร์เงิน', type: 'weapon', icon: 'dagger2', desc: 'มีดโค้งสีเงินคู่ คมแสงจันทร์', price: 700, rarity: 2, atk: 22, crit: 9, aspd: 5, look: 2 },
  shade_fangs: { id: 'shade_fangs', cls: 'assassin', name: 'มีดคู่เขี้ยวเงา', type: 'weapon', icon: 'dagger3', desc: 'มีดดำคู่สลักอักษรเงา ติดคริบ่อย', price: 2500, rarity: 3, atk: 38, crit: 13, aspd: 7, look: 3 },
  blood_moon: { id: 'blood_moon', cls: 'assassin', name: 'มีดคู่จันทร์โลหิต', type: 'weapon', icon: 'dagger4', desc: 'ใบมีดโค้งสีชาดคู่ ประหารใต้แสงจันทร์แดง', price: 9000, rarity: 4, look: 3 },
  void_kris: { id: 'void_kris', cls: 'assassin', name: 'กริชคู่เงามรณะ', type: 'weapon', icon: 'dagger5', desc: 'กริชในตำนานที่กลืนแสง ไม่มีใครเห็นมันมา', price: 40000, rarity: 5, look: 3 },
  // Armors
  cloth_tunic: { id: 'cloth_tunic', name: 'เสื้อผ้าป่าน', type: 'armor', icon: 'armor0', desc: 'เสื้อผ้าธรรมดา', price: 20, rarity: 0, def: 2, hp: 10, look: 0 },
  leather_armor: { id: 'leather_armor', name: 'เกราะหนังพราน', type: 'armor', icon: 'armor1', desc: 'เกราะหนังเบา คล่องตัว', price: 200, rarity: 1, def: 7, hp: 40, aspd: 4, look: 1 },
  chain_mail: { id: 'chain_mail', name: 'เกราะโซ่ถัก', type: 'armor', icon: 'armor2', desc: 'เกราะโซ่ที่แข็งแรง', price: 700, rarity: 2, def: 15, hp: 90, look: 2 },
  knight_plate: { id: 'knight_plate', name: 'เกราะอัศวินทองคำ', type: 'armor', icon: 'armor3', desc: 'เกราะเต็มตัวประดับทอง พร้อมผ้าคลุมแดง', price: 2600, rarity: 3, def: 28, hp: 240, look: 3 },
  // Helmets (22 Nov)
  straw_hood: { id: 'straw_hood', name: 'ผ้าคลุมหัวป่าน', type: 'helmet', icon: 'helm0', desc: 'ผ้าคลุมหัวกันแดดของชาวบ้าน', price: 20, rarity: 0 },
  leather_cap: { id: 'leather_cap', name: 'หมวกหนังพราน', type: 'helmet', icon: 'helm1', desc: 'หมวกหนังเบา ไม่บังสายตา', price: 200, rarity: 1 },
  iron_helm: { id: 'iron_helm', name: 'หมวกเหล็กทหาร', type: 'helmet', icon: 'helm2', desc: 'หมวกเหล็กกันคมดาบ', price: 700, rarity: 2 },
  knight_helm: { id: 'knight_helm', name: 'หมวกอัศวินขนนก', type: 'helmet', icon: 'helm3', desc: 'หมวกเกราะอัศวินประดับขนนกแดง', price: 2600, rarity: 3 },
  dragon_helm: { id: 'dragon_helm', name: 'หมวกเขามังกร', type: 'helmet', icon: 'helm4', desc: 'หมวกเกล็ดมังกรทองมีเขาคู่', price: 9000, rarity: 4 },
  celestial_crown: { id: 'celestial_crown', name: 'มงกุฎเทพสวรรค์', type: 'helmet', icon: 'helm5', desc: 'มงกุฎปีกแห่งสวรรค์ ส่องแสงศักดิ์สิทธิ์', price: 40000, rarity: 5 },
  // Boots (22 Nov)
  straw_sandals: { id: 'straw_sandals', name: 'รองเท้าฟางสาน', type: 'boots', icon: 'boots0', desc: 'รองเท้าฟางของชาวบ้าน', price: 20, rarity: 0 },
  leather_boots: { id: 'leather_boots', name: 'รองเท้าหนังเดินป่า', type: 'boots', icon: 'boots1', desc: 'รองเท้าหนังเบา เดินไกลไม่เมื่อย', price: 200, rarity: 1 },
  iron_greaves: { id: 'iron_greaves', name: 'รองเท้าเหล็กทหาร', type: 'boots', icon: 'boots2', desc: 'รองเท้าเหล็กหุ้มแข้ง', price: 700, rarity: 2 },
  knight_sabatons: { id: 'knight_sabatons', name: 'รองเท้าอัศวินทอง', type: 'boots', icon: 'boots3', desc: 'รองเท้าเกราะอัศวินขอบทอง', price: 2600, rarity: 3 },
  dragon_boots: { id: 'dragon_boots', name: 'รองเท้าเกล็ดมังกร', type: 'boots', icon: 'boots4', desc: 'รองเท้าเกล็ดมังกรทอง เดินบนลาวาได้', price: 9000, rarity: 4 },
  celestial_boots: { id: 'celestial_boots', name: 'รองเท้าปีกสวรรค์', type: 'boots', icon: 'boots5', desc: 'รองเท้ามีปีกเล็กๆ เบาดั่งขนนก', price: 40000, rarity: 5 },
  // Accessories
  copper_ring: { id: 'copper_ring', name: 'แหวนทองแดง', type: 'accessory', icon: 'ring0', desc: 'เพิ่มโชคเล็กน้อย', price: 120, rarity: 1, crit: 4, mf: 10 },
  ruby_amulet: { id: 'ruby_amulet', name: 'สร้อยทับทิม', type: 'accessory', icon: 'amulet0', desc: 'เพิ่มพลังโจมตีและพลังชีวิต', price: 600, rarity: 2, atk: 10, hp: 60 },
  sage_pendant: { id: 'sage_pendant', name: 'จี้ปราชญ์', type: 'accessory', icon: 'amulet1', desc: 'เพิ่มมานาและพลังเวท', price: 650, rarity: 2, matk: 16, mp: 40 },
  heart_of_forest: { id: 'heart_of_forest', name: 'หัวใจแห่งพงไพร', type: 'accessory', icon: 'gem0', desc: 'อัญมณีจากผู้พิทักษ์ป่า', price: 3000, rarity: 3, atk: 12, hp: 190, crit: 4 },
  // ---- Legend / SL gear (one fixed rarity per item — the item IS its rarity) ----
  dawn_blade: { id: 'dawn_blade', cls: 'sword', name: 'ดาบรุ่งอรุณราชันย์', type: 'weapon', icon: 'sword4', desc: 'ดาบทองแห่งราชันย์ ส่องแสงอรุณไม่มีวันดับ', price: 9000, rarity: 4, look: 3 },
  oblivion_blade: { id: 'oblivion_blade', cls: 'sword', name: 'ดาบอวสานคำสาป', type: 'weapon', icon: 'sword5', desc: 'ดาบในตำนานที่ฟันคำสาปให้สิ้นสูญ', price: 40000, rarity: 5, look: 3 },
  astral_staff: { id: 'astral_staff', cls: 'mage', name: 'คทาดาราจักร', type: 'weapon', icon: 'staff4', desc: 'คทาที่บรรจุแสงดาวทั้งจักรวาล', price: 9000, rarity: 4, look: 4 },
  abyss_staff: { id: 'abyss_staff', cls: 'mage', name: 'คทาเหวนิรันดร์', type: 'weapon', icon: 'staff5', desc: 'คทาจากก้นเหวลึก พลังเวทไร้ขีดจำกัด', price: 40000, rarity: 5, look: 4 },
  phoenix_bow: { id: 'phoenix_bow', cls: 'archer', name: 'ธนูวิหคเพลิง', type: 'weapon', icon: 'bow4', desc: 'ธนูขนนกฟีนิกซ์ ลูกศรลุกเป็นไฟ', price: 9000, rarity: 4, look: 0 },
  tempest_bow: { id: 'tempest_bow', cls: 'archer', name: 'ธนูพายุสวรรค์', type: 'weapon', icon: 'bow5', desc: 'ธนูที่เรียกพายุจากฟ้า ยิงเร็วดั่งสายฟ้า', price: 40000, rarity: 5, look: 0 },
  sun_hammer: { id: 'sun_hammer', cls: 'cleric', name: 'ค้อนสุริยะ', type: 'weapon', icon: 'hammer4', desc: 'ค้อนทองคำที่ร้อนดั่งดวงอาทิตย์', price: 9000, rarity: 4, look: 0 },
  worldbreaker: { id: 'worldbreaker', cls: 'cleric', name: 'ค้อนพสุธาแหลก', type: 'weapon', icon: 'hammer5', desc: 'ค้อนในตำนานที่ทุบแผ่นดินให้แยก', price: 40000, rarity: 5, look: 0 },
  dragonscale: { id: 'dragonscale', name: 'เกราะเกล็ดมังกร', type: 'armor', icon: 'armor4', desc: 'เกราะเกล็ดมังกรทองคำ ทนทานไฟ', price: 9000, rarity: 4, look: 3 },
  celestial_plate: { id: 'celestial_plate', name: 'เกราะเทพสวรรค์', type: 'armor', icon: 'armor5', desc: 'เกราะของเทพผู้พิทักษ์ ไม่มีสิ่งใดทะลุได้', price: 40000, rarity: 5, look: 3 },
  // ⚜ GOD Set pieces (director 3 Dec: their own pictures) — dropped only in the divine maps, rarely (systems/divine.ts GOD_DROP)
  god_sword: { id: 'god_sword', cls: 'sword', name: 'ดาบเทพ GOD', type: 'weapon', icon: 'god_sword', desc: 'ดาบทองขาวแห่งสรวงสวรรค์ ร่วงจากแดนเทพ', price: 60000, rarity: 5, look: 3, god: true },
  god_staff: { id: 'god_staff', cls: 'mage', name: 'คทาเทพ GOD', type: 'weapon', icon: 'god_staff', desc: 'คทาที่มีดวงอาทิตย์ลอยอยู่ที่ปลาย', price: 60000, rarity: 5, look: 4, god: true },
  god_bow: { id: 'god_bow', cls: 'archer', name: 'ธนูเทพ GOD', type: 'weapon', icon: 'god_bow', desc: 'ธนูปีกทอง สายธนูเป็นแสงสวรรค์', price: 60000, rarity: 5, look: 0, god: true },
  god_hammer: { id: 'god_hammer', cls: 'cleric', name: 'ค้อนเทพ GOD', type: 'weapon', icon: 'god_hammer', desc: 'ค้อนทองขาวฝังอัญมณีสุริยะ', price: 60000, rarity: 5, look: 0, god: true },
  god_dagger: { id: 'god_dagger', cls: 'assassin', name: 'กริชคู่เทพ GOD', type: 'weapon', icon: 'god_dagger', desc: 'กริชทองขาวคู่ ฝังอัญมณีสุริยะ', price: 60000, rarity: 5, look: 3, god: true },
  god_armor: { id: 'god_armor', name: 'เกราะเทพ GOD', type: 'armor', icon: 'god_armor', desc: 'เกราะทองขาว ตราอาทิตย์กลางอก', price: 60000, rarity: 5, look: 3, god: true },
  god_helm: { id: 'god_helm', name: 'หมวกเทพ GOD', type: 'helmet', icon: 'god_helm', desc: 'หมวกปีกทองมีรัศมีเหนือศีรษะ', price: 60000, rarity: 5, god: true },
  god_boots: { id: 'god_boots', name: 'รองเท้าเทพ GOD', type: 'boots', icon: 'god_boots', desc: 'รองเท้าปีกทอง ก้าวเบาดั่งเมฆ', price: 60000, rarity: 5, god: true },
  god_amulet: { id: 'god_amulet', name: 'สร้อยเทพ GOD', type: 'accessory', icon: 'god_amulet', desc: 'สร้อยปีกทองโอบอัญมณีสุริยะ', price: 60000, rarity: 5, god: true },
  bead_charm: { id: 'bead_charm', name: 'สร้อยลูกปัดไม้', type: 'accessory', icon: 'ring_c', desc: 'เครื่องรางลูกปัดไม้ธรรมดา', price: 20, rarity: 0 },
  phoenix_feather: { id: 'phoenix_feather', name: 'ขนนกฟีนิกซ์', type: 'accessory', icon: 'gem4', desc: 'ขนนกอมตะที่ยังอุ่นอยู่เสมอ', price: 9000, rarity: 4 },
  eye_of_dawn: { id: 'eye_of_dawn', name: 'ดวงตาอรุณ', type: 'accessory', icon: 'gem5', desc: 'อัญมณีที่มองเห็นทุกสิ่ง หายากที่สุดในโลก', price: 40000, rarity: 5 },
  // Consumables
  hp_potion: { id: 'hp_potion', name: 'ยาฟื้นพลัง', type: 'consumable', icon: 'potion_hp', desc: 'ฟื้นฟู HP 120 + 8% ของ HP สูงสุด', price: 40, rarity: 0, heal: 120, healPct: 8, stack: true },
  hp_potion_l: { id: 'hp_potion_l', name: 'ยาฟื้นพลังใหญ่', type: 'consumable', icon: 'potion_hp_l', desc: 'ฟื้นฟู HP 400 + 20% ของ HP สูงสุด', price: 150, rarity: 1, heal: 400, healPct: 20, stack: true },
  hp_potion_x: { id: 'hp_potion_x', name: 'ยาฟื้นพลังเร่งด่วน', type: 'consumable', icon: 'potion_hp_x', desc: 'ฟื้นฟู HP 800 + 35% ของ HP สูงสุด • ดื่มขวดต่อไปได้ใน 1.2 วินาที', price: 600, rarity: 2, heal: 800, healPct: 35, stack: true },   // (player feedback + director 10 Dec: heals a lot, and fast)
  scroll_return: { id: 'scroll_return', name: 'ม้วนกลับหมู่บ้าน', type: 'consumable', icon: 'scroll_return', desc: 'วาร์ปกลับหมู่บ้านทันทีจากทุกแผนที่', price: 60, rarity: 0, recall: true, stack: true },
  ration: { id: 'ration', name: 'ถุงเสบียง', type: 'consumable', icon: 'ration', desc: 'เติมอาหารเข้าคลังหมู่บ้าน +20 (แพงกว่าล่าเอง)', price: 90, rarity: 0, food: 20, stack: true },
  tonic_atk: { id: 'tonic_atk', name: 'ยาเพิ่มพลัง', type: 'consumable', icon: 'tonic_atk', desc: 'ATK +10% นาน 30 นาที', price: 150, rarity: 1, buff: { stat: 'atk', pct: 10, mins: 30 }, stack: true },
  tonic_def: { id: 'tonic_def', name: 'ยาเกราะเหล็ก', type: 'consumable', icon: 'tonic_def', desc: 'DEF +15% นาน 30 นาที', price: 150, rarity: 1, buff: { stat: 'def', pct: 15, mins: 30 }, stack: true },
  tonic_stamina: { id: 'tonic_stamina', name: 'ยาฟื้นแรง', type: 'consumable', icon: 'tonic_sta', desc: 'ฟื้นแรงเก็บของ 300 ครั้ง + แรงล่าสัตว์ 100 ตัว • ใช้ได้วันละ 3 ขวด • ได้จาก: ปรุงที่ครัว / ร้านค้า / ดรอปจากมอน • ขายในตลาดได้', price: 5000, rarity: 2, stamina: true, stack: true },
  tonic_exp_god: { id: 'tonic_exp_god', name: 'ยาปัญญาเทพ', type: 'consumable', icon: 'tonic_exp', desc: 'EXP +30% นาน 1 ชม. (ของอีเวนต์บูชาเทพ)', price: 1, rarity: 3, buff: { stat: 'exp', pct: 30, mins: 60 }, stack: true },
  tonic_exp: { id: 'tonic_exp', name: 'ยาปัญญา', type: 'consumable', icon: 'tonic_exp', desc: 'EXP +10% นาน 30 นาที', price: 250, rarity: 1, buff: { stat: 'exp', pct: 10, mins: 30 }, stack: true },
  // ---- ores (mining) — common ore per land + a rare gem; used by alchemy ----
  ore_iron: { id: 'ore_iron', name: 'แร่เหล็ก', type: 'material', icon: 'ore_iron', desc: 'แร่จากเหมืองเหล็กในป่าดงดิบ ใช้ปรุงยาเหล็กกล้า', price: 8, rarity: 0, stack: true },
  ore_silver: { id: 'ore_silver', name: 'แร่เงิน', type: 'material', icon: 'ore_silver', desc: 'แร่จากเหมืองเงินในป่าดงดิบ ใช้ปรุงยาเงินบริสุทธิ์', price: 14, rarity: 0, stack: true },
  ore_obsidian: { id: 'ore_obsidian', name: 'ออบซิเดียน', type: 'material', icon: 'ore_obsidian', desc: 'แก้วภูเขาไฟจากเหมืองออบซิเดียนในป่าดงดิบ ใช้ปรุงยาหินดำ', price: 22, rarity: 0, stack: true },
  ore_frost: { id: 'ore_frost', name: 'คริสตัลน้ำแข็ง', type: 'material', icon: 'ore_frost', desc: 'ผลึกจากเหมืองคริสตัลในป่าดงดิบ ใช้ปรุงยาลมหนาว', price: 30, rarity: 0, stack: true },
  ore_mithril: { id: 'ore_mithril', name: 'แร่มิธริล', type: 'material', icon: 'ore_mithril', desc: 'แร่เรืองแสงจากเหมืองมิธริลในป่าดงดิบ ใช้ปรุงยามิธริล', price: 40, rarity: 1, stack: true },
  gem_emerald: { id: 'gem_emerald', name: 'มรกตพงไพร', type: 'material', icon: 'gem_emerald', desc: 'แร่หายากจากผลึกเรืองแสงในเหมืองเหล็ก (โอกาสต่ำ) ปรุงยาเทพได้', price: 400, rarity: 3, stack: true },
  gem_soul: { id: 'gem_soul', name: 'ผลึกวิญญาณ', type: 'material', icon: 'gem_soul', desc: 'แร่หายากจากผลึกเรืองแสงในเหมืองเงิน (โอกาสต่ำ) ปรุงยาเทพได้', price: 600, rarity: 3, stack: true },
  gem_magma: { id: 'gem_magma', name: 'หัวใจลาวา', type: 'material', icon: 'gem_magma', desc: 'แร่หายากจากผลึกเรืองแสงในเหมืองออบซิเดียน (โอกาสต่ำ) ปรุงยาเทพได้', price: 800, rarity: 3, stack: true },
  gem_frosttear: { id: 'gem_frosttear', name: 'น้ำตาเหมันต์', type: 'material', icon: 'gem_frosttear', desc: 'แร่หายากจากผลึกเรืองแสงในเหมืองคริสตัล (โอกาสต่ำ) ปรุงยาเทพได้', price: 1000, rarity: 3, stack: true },
  gem_crown: { id: 'gem_crown', name: 'เศษมงกุฎกลวง', type: 'material', icon: 'gem_crown', desc: 'แร่หายากที่สุดจากผลึกเรืองแสงในเหมืองมิธริล ปรุงยาสุดยอดได้', price: 1500, rarity: 4, stack: true },
  // ---- elixirs (alchemy at the kitchen) ----
  elix_iron: { id: 'elix_iron', name: 'ยาเหล็กกล้า', type: 'consumable', icon: 'elix_iron', desc: 'ATK/MATK +15% นาน 20 นาที', price: 60, rarity: 1, elixir: { atk: 15, mins: 20 }, stack: true },
  elix_silver: { id: 'elix_silver', name: 'ยาเงินบริสุทธิ์', type: 'consumable', icon: 'elix_silver', desc: 'คริติคอล +10% นาน 20 นาที', price: 90, rarity: 1, elixir: { crit: 10, mins: 20 }, stack: true },
  elix_obsidian: { id: 'elix_obsidian', name: 'ยาหินดำ', type: 'consumable', icon: 'elix_obsidian', desc: 'DEF +30% นาน 20 นาที', price: 120, rarity: 1, elixir: { def: 30, mins: 20 }, stack: true },
  elix_frost: { id: 'elix_frost', name: 'ยาลมหนาว', type: 'consumable', icon: 'elix_frost', desc: 'ความเร็วโจมตี +20% นาน 20 นาที', price: 150, rarity: 2, elixir: { aspd: 20, mins: 20 }, stack: true },
  elix_mithril: { id: 'elix_mithril', name: 'ยามิธริล', type: 'consumable', icon: 'elix_mithril', desc: 'HP +30% DEF +15% นาน 20 นาที', price: 200, rarity: 2, elixir: { hp: 30, def: 15, mins: 20 }, stack: true },
  elix_emerald: { id: 'elix_emerald', name: 'ยาเทพพงไพร', type: 'consumable', icon: 'elix_emerald', desc: 'ATK/MATK +45% นาน 10 นาที', price: 900, rarity: 3, elixir: { atk: 45, mins: 10 }, stack: true },
  elix_soul: { id: 'elix_soul', name: 'ยาเทพวิญญาณ', type: 'consumable', icon: 'elix_soul', desc: 'คริติคอล +30% ATK +20% นาน 10 นาที', price: 1200, rarity: 3, elixir: { crit: 30, atk: 20, mins: 10 }, stack: true },
  elix_magma: { id: 'elix_magma', name: 'ยาเทพเพลิงลาวา', type: 'consumable', icon: 'elix_magma', desc: 'ATK/MATK +35% ความเร็วโจมตี +35% นาน 10 นาที', price: 1600, rarity: 3, elixir: { atk: 35, aspd: 35, mins: 10 }, stack: true },
  elix_frosttear: { id: 'elix_frosttear', name: 'ยาเทพเหมันต์', type: 'consumable', icon: 'elix_frosttear', desc: 'DEF +70% HP +40% นาน 10 นาที', price: 2000, rarity: 3, elixir: { def: 70, hp: 40, mins: 10 }, stack: true },
  elix_god: { id: 'elix_god', name: 'ยาสุดยอดมงกุฎกลวง', type: 'consumable', icon: 'elix_god', desc: 'ทุกค่าพลัง +40% คริ +20% ตีเร็ว +25% EXP +100% นาน 15 นาที', price: 6000, rarity: 4, elixir: { atk: 40, def: 40, hp: 40, crit: 20, aspd: 25, exp: 100, mins: 15 }, stack: true },
  mp_potion: { id: 'mp_potion', name: 'ยามานา', type: 'consumable', icon: 'potion_mp', desc: 'ฟื้นฟู MP 60 + 10% ของ MP สูงสุด', price: 45, rarity: 0, mana: 60, manaPct: 10, stack: true },
  dng_ticket: { id: 'dng_ticket', name: 'ตั๋วดันเจี้ยน', type: 'consumable', icon: 'dng_ticket', desc: 'ใช้แล้วเข้าดันเจี้ยนรายวันได้เพิ่ม 1 รอบ (นับเฉพาะวันที่ใช้)', price: 500, rarity: 2, stack: true },   // (🎄 the Christmas box, director 2 Dec)
  mp_potion_l: { id: 'mp_potion_l', name: 'ยามานาใหญ่', type: 'consumable', icon: 'potion_mp_l', desc: 'ฟื้นฟู MP 150 + 25% ของ MP สูงสุด', price: 120, rarity: 1, mana: 150, manaPct: 25, stack: true },   // (player Prx 2 Dec: the mages' mana shield empties MP — a big one like the big HP potion)
  // ✦ (director 4 Dec: "divine potions for the divine lands — old potions from the small forms can be turned into them, not
  //  expensive") a big share of max HP / MP — made from old potions at the potion shelf (systems/potions.ts GOD_POT)
  hp_potion_g: { id: 'hp_potion_g', name: 'ยาฟื้นพลังเทพ', type: 'consumable', icon: 'potion_hp_g', desc: 'ฟื้นฟู HP 45% ของ HP สูงสุด • ยาสำหรับแดนเทพ (ร้านค้า หรืออัปจากยาเก่า)', price: 2000, rarity: 3, heal: 0, healPct: 45, stack: true },
  mp_potion_g: { id: 'mp_potion_g', name: 'ยามานาเทพ', type: 'consumable', icon: 'potion_mp_g', desc: 'ฟื้นฟู MP 60% ของ MP สูงสุด • ยาสำหรับแดนเทพ (ร้านค้า หรืออัปจากยาเก่า)', price: 2000, rarity: 3, mana: 0, manaPct: 60, stack: true },
  // Materials
  slime_gel: { id: 'slime_gel', name: 'เจลสไลม์', type: 'material', icon: 'gel', desc: 'เจลเหนียวหนืด ขายได้', price: 8, rarity: 0, stack: true },
  spore_cap: { id: 'spore_cap', name: 'หมวกเห็ดสปอร์', type: 'material', icon: 'spore', desc: 'วัตถุดิบเควสต์และยา', price: 12, rarity: 0, stack: true },
  wolf_pelt: { id: 'wolf_pelt', name: 'หนังหมาป่า', type: 'material', icon: 'pelt', desc: 'หนังนุ่มคุณภาพดี', price: 20, rarity: 0, stack: true },
  goblin_fang: { id: 'goblin_fang', name: 'เขี้ยวก็อบลิน', type: 'material', icon: 'fang', desc: 'ของสะสมจากก็อบลิน', price: 22, rarity: 0, stack: true },
  wisp_essence: { id: 'wisp_essence', name: 'แก่นวิญญาณ', type: 'material', icon: 'essence', desc: 'พลังงานเวทบริสุทธิ์', price: 35, rarity: 1, stack: true },
  ancient_core: { id: 'ancient_core', name: 'แก่นโบราณ', type: 'material', icon: 'gem0', desc: 'แกนพลังจากของแรร์/บอส ใช้อัปเกรดอาคารขั้นสูง', price: 300, rarity: 3, stack: true },
  pick_rare: { id: 'pick_rare', name: 'หีบเลือกอุปกรณ์ Rare', type: 'consumable', icon: 'pick_rare', desc: 'เปิดแล้วเลือกอุปกรณ์ระดับ Rare ได้ 1 ชิ้น (อาวุธ/เกราะ/เครื่องประดับ ตรงอาชีพตัวเอง)', price: 0, rarity: 2, pick: 2, stack: true },
  pick_sr: { id: 'pick_sr', name: 'หีบเลือกอุปกรณ์ Super Rare', type: 'consumable', icon: 'pick_sr', desc: 'เปิดแล้วเลือกอุปกรณ์ระดับ Super Rare ได้ 1 ชิ้น (อาวุธ/เกราะ/เครื่องประดับ ตรงอาชีพตัวเอง)', price: 0, rarity: 3, pick: 3, stack: true },
  pick_legend: { id: 'pick_legend', name: 'หีบเลือกอุปกรณ์ Legend', type: 'consumable', icon: 'pick_legend', desc: 'เปิดแล้วเลือกอุปกรณ์ระดับ Legend ได้ 1 ชิ้น (อาวุธ/เกราะ/เครื่องประดับ ตรงอาชีพตัวเอง)', price: 0, rarity: 4, pick: 4, stack: true },
  promo_box: { id: 'promo_box', name: 'กล่องอีเวนต์โพสต์', type: 'consumable', icon: 'promo_box', desc: 'ได้จากอีเวนต์โพสต์ชวนเพื่อน (โพสต์ละ 10 กล่อง) • เปิดลุ้นเซ็ต Legend ครบชุด 8% / อุปกรณ์ SL 3% / ทอง / ของรางวัล • ซื้อขาย/แลกเปลี่ยนไม่ได้', price: 0, rarity: 5, stack: true, promo: true, bound: true },
  secret_box: { id: 'secret_box', name: 'กล่องลับเทวา', type: 'consumable', icon: 'secret_box', desc: 'กล่องปริศนา ดรอปจากมอนทุกแผนที่ (เทวาล่มสลายบ่อยสุด) หรือซื้อ 💎10 • เปิดลุ้นปีก SL / Limited หรือของรางวัล • เก็บไว้เปิดพร้อมกันหลายใบได้ • ขายในตลาดได้', price: 1500, rarity: 4, stack: true, sbox: true },
  abyss_shard: { id: 'abyss_shard', name: 'ผลึกอเวจี', type: 'material', icon: 'abyss', desc: 'ใช้ปลุกพลังอุปกรณ์ SL เกิน +10 (ต้อง Lv100) • ได้จากด่านเทวาล่มสลาย (Lv100+) และร้านเพชร', price: 600, rarity: 4, stack: true },
  // 🌑 divine materials (director 3 Dec — systems/divine.ts): crafted at the divine forge, never sold for much
  mat_feather: { id: 'mat_feather', name: 'ขนนกเทวา', type: 'material', icon: 'mat_feather', desc: 'เศษปีกจากมอนแดนเทพ 3 แมพ • ใช้ปลุกพลังเทพอุปกรณ์ L/SL', price: 200, rarity: 3, stack: true },
  mat_skylight: { id: 'mat_skylight', name: 'ผลึกแสงสวรรค์', type: 'material', icon: 'mat_skylight', desc: 'ได้จากดันเจี้ยนบันไดสู่สรวง • ใช้ปลุกพลังเทพขั้น 3–5', price: 300, rarity: 4, stack: true },
  mat_godheart: { id: 'mat_godheart', name: 'หัวใจเทพร่วงหล่น', type: 'material', icon: 'mat_godheart', desc: 'ดรอปจากบอสแดนเทพ / บอสดันเจี้ยนขั้น 10+ • ใช้ปลุกพลังเทพขั้น 4–5', price: 1000, rarity: 5, stack: true },
  mat_crown: { id: 'mat_crown', name: 'เศษมงกุฎสรวง', type: 'material', icon: 'mat_crown', desc: 'ดรอปจากบอสดันเจี้ยนขั้น 15+ • ครบ 10 ชิ้นแลกฉายาที่เตาหลอมเทพ', price: 1000, rarity: 5, stack: true },
  // ⚔ the team dungeon (director 11 Dec — systems/teamDungeon.ts): its own currency and box, never traded
  xmas_tree: { id: 'xmas_tree', name: 'ต้นคริสต์มาส', type: 'material', icon: 'xmas_tree', desc: 'ดรอปจากมอนทุกแมพ ช่วงกิจกรรม 14–16 ธ.ค. • นำไปบริจาคที่ผู้เฒ่าในหมู่บ้าน ได้ EXP + ช่วยทั้งเซิร์ฟไต่ระดับ EXP x1.2 → x2.2 • ซื้อขาย/แลกเปลี่ยนไม่ได้', price: 0, rarity: 2, stack: true, bound: true },
  td_shard: { id: 'td_shard', name: 'เศษตราทีม', type: 'material', icon: 'td_shard', desc: 'ได้จากดันเจี้ยนพิเศษ (ทีม) • แลกของที่ร้านเศษตราทีม (ปีกพิเศษ วัตถุดิบหายาก กล่องดันทีม) • ซื้อขาย/แลกเปลี่ยนไม่ได้', price: 0, rarity: 4, stack: true, bound: true },
  td_box: { id: 'td_box', name: 'กล่องดันทีม', type: 'material', icon: 'td_box', desc: 'ได้จากดันเจี้ยนพิเศษ (ทีม) และร้านเศษตราทีม • เปิดที่ร้านเศษตราทีม ลุ้นปีกสามสายสัมพันธ์ / หัวใจเทพ / ของหายาก • ซื้อขาย/แลกเปลี่ยนไม่ได้', price: 0, rarity: 4, stack: true, bound: true },
  td_scroll: { id: 'td_scroll', name: 'ม้วนพลังสายสัมพันธ์', type: 'material', icon: 'td_scroll', desc: 'ใช้ระหว่างลุยดันเจี้ยนพิเศษ (ทีม) • ทั้งทีมโจมตีแรงขึ้น 25% นาน 60 วินาที (ใช้ซ้อนกันไม่ได้) • ได้จากร้านเศษตราทีม • ซื้อขาย/แลกเปลี่ยนไม่ได้', price: 0, rarity: 4, stack: true, bound: true },
  mana_shard: { id: 'mana_shard', name: 'ผลึกมานา', type: 'material', icon: 'shard', desc: 'ใช้ในการตีบวกอุปกรณ์', price: 40, rarity: 1, stack: true },
};
// apply the rarity stat tables to every piece of gear (stats written in the item list above are replaced)
for (const d of Object.values(ITEMS)) {
  if (!isGearType(d.type)) continue;
  const prof = d.type === 'weapon' ? LINE[d.cls ?? 'sword'] : d.type === 'armor' || d.type === 'helmet' || d.type === 'boots' ? LINE[d.type] : ACC[d.id] ?? LINE.accessory;
  for (const k of ['atk', 'matk', 'def', 'hp', 'mp', 'crit', 'aspd', 'mf'] as const) delete (d as unknown as Record<string, unknown>)[k];
  for (const [k, v] of Object.entries(prof(d.rarity))) if (v) (d as unknown as Record<string, number>)[k] = d.god ? Math.round(v * (k === 'crit' || k === 'aspd' ? GOD_K2 : GOD_K)) : v;   // (⚜ GOD Set: far above SL)
  d.tier = d.rarity + 1;
}

// 📜 transfer deeds (director 26 Nov: "let players trade wings and mounts — Legend / SL from the slot machine; never Limited"):
// a wing / mount turned into a bag item can go through the trade window and the market; using it gives it to its owner
export const TOK_WINGS = WINGS.filter(w => (w.tier === 'L' || w.tier === 'SL') && !w.box && !w.season && !w.invite && !w.wb && !w.td).map(w => w.id);
export const TOK_MOUNTS: MountId[] = ['wolf', 'bear', 'stag', 'panther'];
for (const id of TOK_WINGS) { const w = WINGS.find(q => q.id === id)!;
  ITEMS['tok_w_' + id] = { id: 'tok_w_' + id, name: `📜 ใบโอน ${w.name}`, type: 'consumable', icon: 'deed', desc: `ใบโอนปีก ${w.name} [${w.tier === 'SL' ? 'SL' : 'Legend'}] — ใช้เพื่อรับปีก • เทรด / ขายในตลาดได้`, price: w.tier === 'SL' ? 40000 : 20000, rarity: w.tier === 'SL' ? 5 : 4, tok: { k: 'w', id } }; }
for (const id of TOK_MOUNTS) { const m = MOUNTS[id];
  ITEMS['tok_m_' + id] = { id: 'tok_m_' + id, name: `📜 ใบโอน ${m.name}`, type: 'consumable', icon: 'deed', desc: `ใบโอนพาหนะ ${m.name} — ใช้เพื่อรับพาหนะ • เทรด / ขายในตลาดได้`, price: m.speed >= 1.45 ? 30000 : 15000, rarity: m.speed >= 1.45 ? 5 : 4, tok: { k: 'm', id } }; }

export function itemDef(id: string): ItemDef {
  const d = ITEMS[id];
  if (!d) throw new Error('Unknown item ' + id);
  return d;
}

/** the NPC shop sells supplies, not gear (gear comes from drops, the forge and the player market) */
export const SHOP_STOCK = ['hp_potion', 'hp_potion_l', 'hp_potion_x', 'mp_potion', 'mp_potion_l', 'hp_potion_g', 'mp_potion_g', 'scroll_return', 'ration', 'tonic_atk', 'tonic_def', 'tonic_exp', 'tonic_stamina', 'mana_shard'];
/** mana crystals the shop sells per day */
export const SHOP_SHARD_DAILY = 5;

export const MAX_UPGRADE = 10;
/** 💠 awakening (docs/ENDGAME.md C — director 22 Nov): SL gear of a Lv100 hero goes on to +15 with abyss crystals */
export const AWAKE_MAX = 15;
/** the highest + this item can reach for this hero */
export const maxUpgrade = (rarity: number, level: number) => rarity >= 5 && level >= 100 ? AWAKE_MAX : MAX_UPGRADE;
/** Success chance for upgrading from +n to +n+1 (director 23 Nov: shown at the forge now, with the bonus from failures) */
export function upgradeChance(n: number): number {
  return [1, 1, 1, 0.85, 0.7, 0.55, 0.45, 0.35, 0.25, 0.15, 0.3, 0.25, 0.2, 0.15, 0.1][n] ?? 0;
}
/** ⚒ (director 23 Nov: "nobody gives up, nobody gets stuck") each failure at the same + adds this many points to the next
 *  try, until it succeeds (awakening past +10 gains less) */
export const UPG_PITY = 5, UPG_PITY_AWAKE = 2;
/** the chance this item has now: the step's own, its failures' bonus, and fusion luck (points) */
export function upgradeChanceOf(it: { upg: number; fl?: number }, fuse = 0): number {
  const awake = it.upg >= MAX_UPGRADE;
  return Math.min(1, upgradeChance(it.upg) + (it.fl ?? 0) * (awake ? UPG_PITY_AWAKE : UPG_PITY) / 100 + (awake ? 0 : fuse / 100));
}
/** how fast the gold price grows a step (director 29 Nov: "too expensive, players complain" — was 1.65: the high steps
 *  now cost about half, +0..+2 almost the same) */
export const UPG_GROW = 1.5;
export function upgradeCost(n: number, def: ItemDef): { gold: number; shards: number; abyss: number } {
  // grows fast: the main gold sink for high upgrades; past +10 abyss crystals instead of mana crystals
  if (n >= MAX_UPGRADE) return { gold: Math.round((def.price * 0.4 + 40) * Math.pow(UPG_GROW, MAX_UPGRADE) * (1 + (n - MAX_UPGRADE) * 0.25)), shards: 0, abyss: n - MAX_UPGRADE + 1 };
  return { gold: Math.round((def.price * 0.4 + 40) * Math.pow(UPG_GROW, n)), shards: 1 + Math.floor(n / 2) + Math.floor(n / 6) * 2, abyss: 0 };
}
/** Upgrade multiplier applied to main stat of the item (+12% a step to +10, then +10% a step — director + Hizeds 4 Dec: "4% past +10 is
 *  too little, make it like an awakening stage"; then Hizeds 8 Dec: "4% a step is too little, make each step +10%" — each step past +10
 *  adds 10% of the +10 power: 0.22; +15 = ×3.30) */
export const UPG_PAST10 = 0.22;
export function upgradeMult(n: number): number { return 1 + Math.min(n, MAX_UPGRADE) * 0.12 + Math.max(0, n - MAX_UPGRADE) * UPG_PAST10; }
