// 📖 What every item is for (director 22 Nov: "every item, when tapped in the bag, must say clearly what it is for, where,
// and how much it sells for"). Worked out from the game's own tables, so it stays right when they change: who drops it,
// which recipes / buildings / quests use it, where to use it, and the shop's buying price.
import { ITEMS, itemDef, SHOP_STOCK, type ItemDef } from '../data/items';
import { isGear } from './loot';
import { MONSTERS } from '../data/monsters';
import { RECIPES } from '../data/alchemy';
import { BUILDINGS } from '../data/buildings';
import { QUESTS } from '../data/quests';
import { GUILD_SHOP } from '../data/guild';
import type { InvItem } from '../core/state';
import { sellPrice } from './inventory';

const list = (a: string[], n = 3) => a.length > n ? `${a.slice(0, n).join(', ')} ฯลฯ` : a.join(', ');
const nm = (id: string) => ITEMS[id]?.name ?? id;
const SLOT: Record<string, string> = { weapon: 'อาวุธ', armor: 'เสื้อ', helmet: 'หมวก', boots: 'รองเท้า', accessory: 'ประดับ' };

/** 📍 where it comes from */
export function itemSources(d: ItemDef): string[] {
  const out: string[] = [];
  const mons = Object.values(MONSTERS).filter(m => m.drops?.some(q => q.id === d.id)).map(m => m.name);
  if (mons.length) out.push(`ดรอปจาก ${list(mons)}`);
  if (SHOP_STOCK.includes(d.id)) out.push('ร้านค้าในหมู่บ้าน');
  if (RECIPES.some(r => r.out === d.id)) out.push('ปรุงที่ 🍲 ครัว');
  if (GUILD_SHOP.some(g => g.id === d.id)) out.push('ร้านแต้มกิลด์');
  if (d.id === 'mana_shard') out.push('ย่อยอุปกรณ์ / มอนทุกแมพ');
  if (d.id === 'ancient_core') out.push('ย่อยของแรร์ / บอส / บอสค่าหัว');
  if (d.id === 'wolf_pelt') out.push('ล่าสัตว์ในป่าดงดิบ');
  if (['slime_gel', 'wolf_pelt', 'spore_cap', 'wisp_essence'].includes(d.id)) out.push('มอนทุกแมพ (บางครั้ง)');
  if (d.id === 'abyss_shard') out.push('ด่านเทวาล่มสลาย (Lv100+) / ร้านเพชร 💎');
  if (d.id === 'mat_feather') out.push('มอนแดนเทพ: ลานเมฆทอง / วิหารสายฟ้า / บัลลังก์ดวงดาว');
  if (d.id === 'mat_skylight') out.push('ดันเจี้ยนบันไดสู่สรวง (ขั้นสูงได้เยอะ)');
  if (d.id === 'xmas_tree') out.push('มอนทุกแมพ (กิจกรรมต้นคริสต์มาส 14–16 ธ.ค.)');
  if (d.id === 'td_shard') out.push('ดันเจี้ยนพิเศษ (ทีม) / กล่องดันทีม');
  if (d.id === 'td_box') out.push('ดันเจี้ยนพิเศษ (ทีม) / ร้านเศษตราทีม');
  if (d.id === 'td_scroll') out.push('ร้านเศษตราทีม (ดันเจี้ยนพิเศษ)');
  if (d.id === 'mat_godheart') out.push('บอสแดนเทพ / บอสดันเจี้ยนบันไดสู่สรวงขั้น 10+');
  if (d.id === 'mat_crown') out.push('บอสดันเจี้ยนบันไดสู่สรวงขั้น 15+');
  if (d.id === 'dng_ticket') out.push('🎄 กล่องสกินคริสต์มาส');
  if (d.id === 'tonic_exp_god') out.push('🔥 อีเวนต์บูชาเทพ (แลกแต้มที่ผู้เฒ่า)');
  if (d.id === 'hp_potion_g' || d.id === 'mp_potion_g') out.push('✦ อัปจากยาเก่าในกระเป๋า (ยาใหญ่ 3 / ยาเล็ก 8 / ผสมกันได้ + ทองส่วนที่เหลือของราคาร้าน)');
  if (d.id === 'promo_box') out.push('📣 อีเวนต์โพสต์ชวนเพื่อน (แอดมินส่งให้ โพสต์ละ 10 กล่อง)');
  if (d.id === 'secret_box') out.push('มอนทุกแผนที่ (เทวาล่มสลายบ่อยสุด) / บอส / ซื้อ 💎10 (เมนู → 🎁 กล่องลับเทวา) / ตลาดกลาง');
  if (d.id.startsWith('ore_')) out.push('ขุดเหมืองในป่าดงดิบ 🌿');
  if (d.id.startsWith('gem_')) out.push('ผลึกเรืองแสงในเหมืองป่าดงดิบ (หายาก)');
  if (d.pick !== undefined) out.push('🎡 กงล้อทอง / ตู้สุ่มปีก');
  if (d.tok) out.push('ทำจากปีก / พาหนะของตัวเอง (กระเป๋า → 📜 ทำใบโอน) / เทรด / ตลาดผู้เล่น');
  if (isGear(d)) out.push(d.god ? 'ฟาร์มในแดนเทพ (มอน / มอนทอง / บอส — ยาก) • เทรด / ตลาดผู้เล่นได้ • พลังเทพชิ้นละ 160 (+20 ต่อขั้นถึง +10, +40 ต่อขั้น +11~+15) • ครบ 5 ชิ้น ×1.5' : 'ดรอปจากมอน / บอส / ตู้สุ่ม / ตลาดผู้เล่น');   // (⚜ GOD Set: farmed only)
  return out;
}
/** 🔧 what it is used for and where */
export function itemUses(d: ItemDef): string[] {
  const out: string[] = [];
  if (isGear(d)) {
    out.push(`สวมที่ช่อง ${SLOT[d.type] ?? d.type} (กระเป๋า → สวมใส่)`);
    out.push('ตีบวกได้ที่ ⚒ โรงหลอม • ย่อยเป็นผลึกมานาได้');
    return out;
  }
  const rec = RECIPES.filter(r => r.need[d.id]).map(r => nm(r.out));
  if (rec.length) out.push(`ใช้ปรุง ${list(rec)} ที่ 🍲 ครัว`);
  const blds = Object.values(BUILDINGS).filter(b => b.costs?.some(c => c.items && c.items[d.id])).map(b => `${b.icon} ${b.name}`);
  if (blds.length) out.push(`ใช้อัปเกรด ${list(blds)}`);
  const qs = QUESTS.filter(q => q.kind === 'collect' && q.target === d.id).map(q => `"${q.title}"`);
  if (qs.length) out.push(`ใช้ส่งเควสต์ ${list(qs, 2)}`);
  if (d.id === 'mana_shard') out.push('ใช้ตีบวกอุปกรณ์ที่ ⚒ โรงหลอม');
  if (d.id === 'abyss_shard') out.push('ใช้ปลุกพลังอุปกรณ์ SL เกิน +10 ที่ ⚒ โรงหลอม (Lv100)');
  if (d.id === 'mat_feather' || d.id === 'mat_skylight') out.push('ปลุกพลังเทพอุปกรณ์ L/SL (Lv100+) ที่ ⚜ เตาหลอมเทพ');
  if (d.id === 'mat_godheart') out.push('ปลุกพลังเทพขั้น 4–5 ที่ ⚜ เตาหลอมเทพ');
  if (d.id === 'mat_crown') out.push('ครบ 10 ชิ้น แลกฉายา ที่ ⚜ เตาหลอมเทพ');
  if (d.id === 'ancient_core') out.push('ใช้อัปเกรดอาคารขั้นสูง (หมู่บ้าน / กิลด์)');
  if (d.type === 'consumable') {
    if (d.pick !== undefined) out.push('กด "เปิดหีบ" ในกระเป๋า แล้วเลือก 1 ชิ้น');
    else if (d.id === 'scroll_return') out.push('กด "ใช้" ในกระเป๋า — ใช้ได้ทุกแมพ (ยกเว้นสมรภูมิ)');
    else if (d.id === 'ration') out.push('กด "ใช้" — อาหารเข้าคลังหมู่บ้าน (ใช้กินตอนออกล่า)');
    else if (/potion/.test(d.id)) out.push('กด "ใช้" หรือปุ่มยาข้างสกิล / ตั้งยาออโต้ได้');
    else out.push('กด "ใช้" ในกระเป๋า — บัพทำงานทันที');
  }
  if (!out.length && d.type === 'material') out.push('ของสะสม / ขายร้านหรือขายในตลาดผู้เล่น');
  return out;
}
/** the lines under an item in the bag */
export function itemGuide(it: InvItem): string[] {
  const d = itemDef(it.id), out: string[] = [];
  const use = itemUses(d), src = itemSources(d);
  if (use.length) out.push(`🔧 ${use.join(' • ')}`);
  if (src.length) out.push(`📍 ได้จาก: ${src.join(' • ')}`);
  out.push(`💰 ขายร้าน ${sellPrice(it).toLocaleString()} G${it.qty > 1 ? ' ต่อชิ้น' : ''} • ตลาดผู้เล่นได้ราคาดีกว่า`);
  return out;
}
