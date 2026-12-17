// 📖 The in-game Wiki (director 25 Nov: "a wiki — what each thing is, where to find it, where it is used, what it does, its
// features; a Wiki button on the game screen; everything a player should know: potions, heroes, forms, items, materials,
// boxes, wings, everything"). Built from the game's own tables (items, classes, skills, monsters, maps, wings, mounts, sets,
// skins, buildings), so it stays right when they change; the guide pages are short hand-written notes.
import { S } from '../core/events';
import { ITEMS, RARITY_NAMES, RARITY_COLORS, SLOT_TH, isGearType, type ItemDef } from '../data/items';
import { CLASSES, classBonusAt, FORM_LEVEL, type ClassId } from '../data/classes';
import { SKILL_BY_ID } from '../data/skills';
import { MONSTERS } from '../data/monsters';
import { LANDS, STAGES } from '../world/stages';
import { WINGS, TIER_NAME, wingSpeed } from '../data/wings';
import { MOUNTS, MOUNT_ORDER } from '../data/mounts';
import { SETS, fxText } from '../data/sets';
import { SKINS, SKIN_PLATE } from '../data/skins';
import { isAdmin } from '../net/cloud';   // (🎄 event skins: the admin sees them before the players)
import { BUILDINGS } from '../data/buildings';
import { classPassives, PASSIVE_MAX } from '../systems/passives';
import { VIP_PERKS } from '../systems/premium';
import { OFF_HOURS, OFF_LV } from '../systems/offFarm';
import { SG_RATE } from '../systems/skinGacha';
import { itemSources, itemUses } from '../systems/itemGuide';
import { iconUrl, gameRef } from '../core/gameRef';
import { tr } from '../core/i18n';
import { formKeyOf } from '../world/chars';
import { sfx } from '../audio/sfx';
import { openSkinChest, skinEventShown } from './skinChest';
import CH from '../assets/td/chars.json';
import MJ from '../assets/td/mounts.json';
import WJ from '../assets/td/wings/wings.json';
import foxUrl from '../assets/td/pet_fox.webp?url';
import snakeUrl from '../assets/td/pet_snake.webp?url';
import cloudUrl from '../assets/td/pet_cloud.png?url';
import chestUrl from '../assets/event/chest.png?url';

type Row = [string, string];
interface Sheet { u: string; fw: number; fh: number; sx?: number; sy?: number }
interface Entry { cat: string; id: string; name: string; sub?: string; emoji?: string; icon?: () => string; sheet?: Sheet; col?: string; rows: Row[] }

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
// (director 25 Nov: "the pictures must be the real ones in the game, every one") the game's own picture files, first frame
const IDLE = import.meta.glob('../assets/td/*_idle.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const WINGP = import.meta.glob('../assets/td/wings/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const OBJ = import.meta.glob('../assets/td/obj/*_0.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const charSheet = (key: string): Sheet | undefined => { const u = IDLE[`../assets/td/${key}_idle.webp`], m = (CH as Record<string, { idleFs?: number }>)[key]; return u && m?.idleFs ? { u, fw: m.idleFs, fh: m.idleFs } : undefined; };
const mountSheet = (key: string): Sheet | undefined => { const u = IDLE[`../assets/td/${key}_idle.webp`], m = (MJ as Record<string, { fs: number }>)[key]; return u && m ? { u, fw: m.fs, fh: m.fs } : undefined; };
const wingSheet = (id: string): Sheet | undefined => { const u = WINGP[`../assets/td/wings/${id}.webp`], m = (WJ as Record<string, { cw: number; ch: number }>)[id]; return u && m ? { u, fw: m.cw, fh: m.ch } : undefined; };
const objSheet = (name: string, w = 0, h = 0): Sheet | undefined => { const u = OBJ[`../assets/td/obj/${name}_0.png`]; return u ? { u, fw: w, fh: h } : undefined; };
const pics = new Map<string, string>();
/** a game picture (one frame of a loaded texture) as a data URL, '' until the game has it */
function tex(key: string, frame: string | number = 0) {
  const k = key + ':' + frame; if (pics.has(k)) return pics.get(k)!;
  const t = gameRef.g?.textures; if (!t || !t.exists(key)) return '';
  try { const u = t.getBase64(key, frame); if (typeof u === 'string' && u.startsWith('data:')) { pics.set(k, u); return u; } } catch { /* not ready */ }
  return '';
}
const CLS_TH: Record<string, string> = { sword: 'สายดาบ', archer: 'สายธนู', mage: 'สายเวท', cleric: 'สายแทงค์', assassin: 'สายนักฆ่า', novice: 'ชาวบ้าน' };
const CATS: [string, string][] = [
  ['guide', '🧭 คู่มือ'], ['hero', '🦸 อาชีพ & ร่าง'], ['skin', '💎 สกิน'], ['gear', '⚔ อุปกรณ์'], ['set', '🛡 ชุดเซ็ต'],
  ['use', '🧪 ยา & อาหาร'], ['mat', '🪨 วัตถุดิบ'], ['box', '🎁 กล่อง & หีบ'], ['wing', '🪽 ปีก'], ['mount', '🐎 พาหนะ'],
  ['pet', '🐾 ผู้ติดตาม'], ['mon', '👹 มอนสเตอร์'], ['map', '🗺 แผนที่'], ['town', '🏘 หมู่บ้าน'],
];

// ---------------------------------------------------------------- the guide pages (hand-written, short)
const GUIDE: { id: string; emoji: string; name: string; rows: Row[] }[] = [
  { id: 'start', emoji: '🌱', name: 'เริ่มเล่น', rows: [
    ['เป้าหมาย', 'ล่ามอน เก็บเลเวล เปลี่ยนร่าง หาของดี ตีบวก แล้วไปลุยแผนที่ที่ยากขึ้น'],
    ['ทำอะไรก่อน', 'ทำเควสต์หลัก (มุมซ้ายบน แตะเพื่อเดินไปเอง) • Lv10 เปลี่ยนเป็นอาชีพแรก • สวมของที่ดีกว่าเสมอ'],
    ['ปุ่มที่ควรรู้', 'AUTO = ตีมอนเอง • ปุ่มยาข้างสกิล • แผนที่เล็ก แตะแล้วเดินไปเอง • เมนู = ทุกอย่าง'],
  ] },
  { id: 'forms', emoji: '⬆', name: 'เลเวล & เปลี่ยนร่าง', rows: [
    ['ร่าง', `ร่าง 2 ที่ Lv${FORM_LEVEL[1]} • ร่าง 3 ที่ Lv${FORM_LEVEL[2]} • ร่าง 4 ที่ Lv${FORM_LEVEL[3]} • ร่าง 5 ที่ Lv${FORM_LEVEL[4]}`],
    ['ได้อะไร', 'ทุกร่างได้ชุดใหม่ สกิลใหม่ 3 อย่าง (แทนของเดิม) และค่าพลังเพิ่ม'],
    ['เปลี่ยนยังไง', 'ถึงเลเวลแล้ว ปุ่ม "ร่างใหม่พร้อม" จะขึ้น — แตะเพื่อเปลี่ยน'],
  ] },
  { id: 'passive', emoji: '⭐', name: 'สกิลติดตัว & แต้มสกิล', rows: [
    ['คืออะไร', `อาชีพละ 4 อย่าง อัปได้อย่างละ ${PASSIVE_MAX} ขั้น ด้วยแต้มสกิลจากการขึ้นเลเวล`],
    ['อยู่ที่ไหน', 'หน้าต่างตัวละคร → แท็บสกิลติดตัว'],
    ['รีเซ็ต', 'รีเซ็ตแต้มได้ (ครั้งแรกฟรี) — ลองจัดใหม่ได้ไม่ต้องกลัว'],
  ] },
  { id: 'upgrade', emoji: '⚒', name: 'ตีบวกอุปกรณ์', rows: [
    ['ที่ไหน', '⚒ โรงหลอมในหมู่บ้าน'],
    ['ใช้อะไร', 'ผลึกมานา + ทอง (ยิ่งบวกสูงยิ่งใช้มาก)'],
    ['โอกาส', 'บอก % สำเร็จก่อนกด • พลาดแล้วครั้งหน้าโอกาสเพิ่มขึ้น • สูงสุด +10 (SL ที่ Lv100 ปลุกพลังได้ถึง +15)'],
    ['ย่อย', 'อุปกรณ์ที่ไม่ใช้ ย่อยเป็นผลึกมานาได้ (ของแรร์ได้แก่นโบราณ)'],
  ] },
  { id: 'rarity', emoji: '🌈', name: 'ระดับของ (สี)', rows: [
    ['ระดับ', RARITY_NAMES.join(' → ')],
    ['สุ่มค่าพิเศษ', 'อุปกรณ์แต่ละชิ้นสุ่มระดับและค่าพิเศษเอง ชื่อเดียวกันอาจเก่งไม่เท่ากัน'],
    ['ชุดเซ็ต', 'ของเซ็ตจากแต่ละดินแดน ใส่ 2 / 3 ชิ้นได้โบนัส (ดูหมวดชุดเซ็ต)'],
  ] },
  { id: 'food', emoji: '🍖', name: 'เสบียง & ความหิว', rows: [
    ['คืออะไร', 'อยู่บนแผนที่มอน ตัวละครกินเสบียงจากคลังหมู่บ้านไปเรื่อยๆ'],
    ['หมดแล้ว', 'หิว: พลังโจมตีและ EXP ลดลง — กลับไปเติมอาหาร'],
    ['หาอาหาร', 'คอกสัตว์ในหมู่บ้าน • ล่าสัตว์ในป่าดงดิบ • ถุงเสบียงจากร้าน'],
  ] },
  { id: 'wild', emoji: '🌿', name: 'ป่าดงดิบ (เก็บทรัพยากร)', rows: [
    ['ทำอะไร', 'ตัดไม้ ขุดหิน/แร่/อัญมณี ล่าสัตว์ — ไม่มีมอนทั่วไป'],
    ['แรง', 'มีหลอดแรงเก็บของ ฟื้นเองตามเวลา • ยาฟื้นแรงช่วยได้'],
    ['หมายเหตุ', 'ในป่าใช้ชุดเก็บของ สกินจะใส่คืนให้เองเมื่อออกจากป่า'],
  ] },
  { id: 'auto', emoji: '⚔', name: 'AUTO & ฟาร์มออฟไลน์', rows: [
    ['AUTO', 'ตีมอนรอบตัวเองอัตโนมัติ ใช้ฟรีทุกคน'],
    ['ฟาร์มออฟไลน์', `Lv${OFF_LV}+ เปิดแล้วออกจากเกม ตัวละครฟาร์มต่อเอง สูงสุด ${OFF_HOURS.free} ชม. (VIP ไม่จำกัดเวลา) กลับมากดรับรางวัล`],
    ['กระเป๋าเต็ม', 'ของที่เกินส่งเข้าจดหมาย ไม่หาย'],
  ] },
  { id: 'boss', emoji: '👑', name: 'บอส & บอสเร่ร่อน', rows: [
    ['บอสประจำแผนที่', 'อยู่แผนที่ 10 / 20 / 30 / 40 / 50 ดรอปของดีกว่าปกติ'],
    ['บอสเร่ร่อน', 'โผล่สุ่มตามแผนที่ ตีด้วยกันหลายคน ทุกคนที่ช่วยตีได้ลุ้นของ • บอสค่าหัวได้ทองก้อนใหญ่'],
  ] },
  { id: 'dungeon', emoji: '🏰', name: 'ดันเจี้ยนรายวัน', rows: [
    ['คืออะไร', 'ด่านพิเศษวันละ 2 รอบ (VIP 3) ได้ทองและผลึกมานาเยอะ'],
    ['เข้ายังไง', 'เมนู → ดันเจี้ยน'],
  ] },
  { id: 'pvp', emoji: '🛡', name: 'PvP & สมรภูมิ', rows: [
    ['สมรภูมิทีม', 'เปิดตามเวลา (ปุ่ม PvP บนแถบบนมีนับถอยหลัง) ตั้งทีมได้'],
    ['สงครามกิลด์', 'กิลด์บุกหมู่บ้านกิลด์อื่น ปล้นทรัพยากร'],
  ] },
  { id: 'guild', emoji: '🏯', name: 'กิลด์', rows: [
    ['ได้อะไร', 'หมู่บ้านกิลด์ อาคารกิลด์ ร้านแต้มกิลด์ แชทกิลด์ สงครามกิลด์'],
    ['เข้ายังไง', 'เมนู → กิลด์ สร้างเองหรือขอเข้า'],
  ] },
  { id: 'market', emoji: '💰', name: 'ตลาดผู้เล่น & ซื้อขาย', rows: [
    ['ตลาด', 'ลงขายของให้ผู้เล่นคนอื่น ได้ราคาดีกว่าขายร้าน • ดูประวัติราคาจริงได้'],
    ['ร้านค้า', 'ยา ม้วนกลับบ้าน เสบียง ยาบัพ ผลึกมานา (จำนวนจำกัดต่อวัน)'],
  ] },
  { id: 'vip', emoji: '👑', name: 'VIP', rows: [
    ['ได้อะไร', VIP_PERKS.join(' • ')],
    ['หมายเหตุ', 'VIP ไม่เพิ่มพลังโจมตี — เน้นสะดวกสบาย'],
  ] },
  { id: 'loot', emoji: '⚙', name: 'ตั้งค่าเก็บของ (VIP)', rows: [
    ['เก็บตามระดับ', 'เลือกระดับอุปกรณ์ที่จะเก็บ ที่เหลือทิ้งไว้บนพื้น'],
    ['ย่อยอัตโนมัติ', 'ระดับที่ติ๊กกลายเป็นผลึกมานาทันที • ชุดเซ็ตย่อยเฉพาะเมื่อติ๊ก "รวมของเซ็ต" • ไม่ย่อย Legend/SL'],
    ['อยู่ที่ไหน', 'กระเป๋า → 👑 ตั้งค่าเก็บของ • ใช้กับฟาร์มออฟไลน์ด้วย'],
  ] },
  { id: 'event', emoji: '🎁', name: 'อีเวนต์กล่องสมบัติสกิน', rows: [
    ['คืออะไร', 'อีเวนต์จำกัดเวลา เปิดกล่องลุ้นสกิน SUPERLEGEND / LIMITED ของสายตัวเอง'],
    ['การันตี', `SL ภายใน ${SG_RATE.sl.hard} กล่อง • LIMITED ภายใน ${SG_RATE.lt.hard} กล่อง • ทุกกล่องได้ตั๋ว แลกสกินตรงได้`],
    ['หมายเหตุ', 'ตั๋วและตัวนับหายเมื่อจบอีเวนต์ • สกินที่ได้อยู่ถาวร'],
  ] },
];

// ---------------------------------------------------------------- the entries, from the game's tables
let ALL: Entry[] | null = null;
function build(): Entry[] {
  const out: Entry[] = [];
  const GI: Record<string, string> = { upgrade: 'mana_shard', food: 'ration', wild: 'ore_iron', rarity: 'pick_legend', market: 'gem_emerald', loot: 'iron_sword', dungeon: 'ancient_core' };   // (a real game picture where there is one)
  for (const g of GUIDE) { const it = GI[g.id] && ITEMS[GI[g.id]];
    out.push({ cat: 'guide', id: 'g_' + g.id, name: g.name, emoji: g.emoji, rows: g.rows, ...(it ? { icon: () => iconUrl(it.icon) } : {}), ...(g.id === 'event' ? { sheet: { u: chestUrl, fw: 0, fh: 0 } } : {}) }); }
  // heroes & forms
  for (const id of ['sword', 'archer', 'mage', 'cleric', 'assassin'] as ClassId[]) {
    const c = CLASSES[id], rows: Row[] = [['คืออะไร', c.desc], ['สไตล์', c.ranged ? (c.ranged === 'orb' ? 'ยิงเวทระยะไกล' : 'ยิงธนูระยะไกล') : 'ประชิดตัว']];
    for (let t = 1; t < c.forms.length; t++) rows.push([`ร่าง ${t + 1} • Lv${FORM_LEVEL[t]}`, `${c.forms[t]} — ${tr('สกิล')}: ${c.skills[t].map(k => SKILL_BY_ID[k]?.name ?? k).join(' / ')}`]);
    rows.push(['สกิลติดตัว', classPassives(id).map(p => `${p.icon} ${p.name}`).join(' • ')]);
    out.push({ cat: 'hero', id: 'c_' + id, name: CLS_TH[id], sub: c.forms.slice(1).join(' → '), emoji: { sword: '⚔', archer: '🏹', mage: '🔮', cleric: '🛡', assassin: '🗡' }[id as string], sheet: charSheet(formKeyOf(id, 4)) ?? charSheet(formKeyOf(id, 3)), rows: rows.filter(r => r[1]) });
    for (let t = 1; t < c.forms.length; t++) out.push({ cat: 'hero', id: `f_${id}_${t}`, name: c.forms[t], sub: `${tr('ร่าง')} ${t + 1} • ${CLS_TH[id]} • Lv${FORM_LEVEL[t]}`, sheet: charSheet(formKeyOf(id, t)),
      rows: [['ได้ตอน', `Lv${FORM_LEVEL[t]}`], ['สกิล', c.skills[t].map(k => SKILL_BY_ID[k]?.name ?? k).join(' / ')], ['โบนัสอาชีพ (ร่างนี้)', Object.entries(classBonusAt(id, t)).filter(([k]) => id === 'mage' ? k !== 'atk' : k !== 'matk').map(([k, v]) => `${k.toUpperCase()} ${v > 0 ? '+' : ''}${v}%`).join(' • ') || '-']] });
    for (let t = 1; t < c.forms.length; t++) for (const k of c.skills[t]) {
      const s = SKILL_BY_ID[k]; if (!s) continue;
      out.push({ cat: 'hero', id: 'sk_' + k, name: s.name, sub: `${c.forms[t]} • ${CLS_TH[id]}`, icon: () => tex('icon_' + s.icon), emoji: '✨',
        rows: [['ทำอะไร', s.desc], ['ได้ตอน', `ร่าง ${t + 1} (${c.forms[t]}) Lv${FORM_LEVEL[t]}`], ['ใช้ MP / คูลดาวน์', `${s.mp} MP • ${(s.cooldown / 1000).toFixed(1)} วิ`]] });
    }
  }
  // skins
  for (const d of SKINS.filter(k => !k.ev || isAdmin())) out.push({ cat: 'skin', id: d.id, name: d.name, sub: `${SKIN_PLATE[d.tier]} • ${CLS_TH[d.cls]}`, col: d.tier === 'lt' ? '#ff9cff' : '#ffb84a', sheet: charSheet(d.id),
    rows: [['คืออะไร', 'ชุดสวยหายากของอาชีพ ใส่แล้วเปลี่ยนหน้าตาทุกร่าง (สวยอย่างเดียว ไม่เพิ่มพลัง)'],
      ['ได้มาจาก', 'อีเวนต์กล่องสมบัติสกิน (เปิดกล่อง / แลกตั๋ว)'],
      ['คุณสมบัติ', 'ออร่า ไฟ ควันรอบตัว • ป้ายใต้เท้า • รอยเท้าเรืองแสง • เอฟเฟกต์สกิลใหม่ทั้งชุด 13 แบบ • คนอื่นเห็น'],
      ['สวมที่ไหน', 'กระเป๋า → 💎 สกิน (ทุกที่ ยกเว้นป่าดงดิบ)']] });
  // items
  const kind = (d: ItemDef) => isGearType(d.type) ? 'gear' : d.pick !== undefined || /box|chest/.test(d.id) ? 'box' : d.type === 'consumable' ? 'use' : 'mat';
  for (const d of Object.values(ITEMS)) {
    const rows: Row[] = [['คืออะไร', d.desc]];
    const at = (d.atk ?? 0) + (d.matk ?? 0), st = [at ? `${S().cls === 'mage' ? 'MATK' : 'ATK'} +${at}` : '', d.def ? `DEF +${d.def}` : ''].filter(Boolean).join(' • ');
    if (st) rows.push(['ค่าพลังพื้นฐาน', st]);
    const src = itemSources(d), use = itemUses(d);
    if (src.length) rows.push(['หาได้จาก', src.join(' • ')]);
    if (use.length) rows.push(['ใช้ทำอะไร', use.join(' • ')]);
    if (d.price) rows.push(['ราคาร้าน', `${d.price.toLocaleString()} G (${tr('ขายคืน')} ~40%)`]);
    out.push({ cat: kind(d), id: 'i_' + d.id, name: d.name, sub: isGearType(d.type) ? `${SLOT_TH[d.type]} • ${RARITY_NAMES[d.rarity]}` : RARITY_NAMES[d.rarity], col: hex(RARITY_COLORS[d.rarity] ?? 0xffffff), icon: () => iconUrl(d.icon), rows });
  }
  out.push({ cat: 'box', id: 'b_skinchest', name: 'กล่องสมบัติสกิน', sub: 'อีเวนต์', emoji: '🎁', sheet: { u: chestUrl, fw: 0, fh: 0 }, rows: [['คืออะไร', 'กล่องของอีเวนต์สกิน กล่องละ 💎30 (10 กล่อง 💎270)'], ['ได้อะไร', 'สกิน SL / LIMITED ของสายที่เลือก • ดาว ผลึกมานา ยา ทอง ยาปัญญา กล่องลับเทวา'], ['การันตี', `SL ภายใน ${SG_RATE.sl.hard} • LIMITED ภายใน ${SG_RATE.lt.hard} กล่อง`]] });
  out.push({ cat: 'box', id: 'b_wheel', name: 'กงล้อนำโชค / ตู้สุ่ม', sub: 'แถบบน', emoji: '🎡', rows: [['กงล้อทอง', 'หมุนด้วยทอง ลุ้นอุปกรณ์และหีบเลือกอุปกรณ์'], ['ตู้สุ่ม', 'ปีก / พาหนะ ด้วยทอง'], ['กงล้อเพชร', 'ลุ้นของหายาก ทุกครั้งได้ดาว ⭐ สะสมแลกของ']] });
  // sets
  for (const z of Object.values(SETS)) { const land = LANDS.find(l => l.id === z.land);
    out.push({ cat: 'set', id: 'set_' + z.id, name: z.name, sub: land?.name ?? (z.id === 'divine' ? 'แดนเทพ' : ''), col: hex(z.col), emoji: '🛡', rows: [['ได้จาก', z.id === 'divine' ? 'หลอมที่ ⚜ เตาหลอมเทพ (ขนนกเทวา + ผลึกแสงสวรรค์) • ร่างเทพได้พลังเทพเพิ่ม' : `ดรอปในดินแดน ${land?.name ?? z.land}`], ['ใส่ 2 ชิ้น', fxText(z.b2)], ['ใส่ 3 ชิ้น', fxText(z.b3)], ['เคล็ดลับ', 'ระดับไม่สำคัญ นับชิ้นของเซ็ตเดียวกัน']] }); }
  // wings
  for (const w of WINGS) out.push({ cat: 'wing', id: 'w_' + w.id, name: w.name, sub: TIER_NAME[w.tier], col: hex(w.col), sheet: wingSheet(w.id), emoji: '🪽',
    rows: [['คุณสมบัติ', `ตัวลอย ปีกกระพือ คนอื่นเห็น • วิ่งเร็วขึ้น ${Math.round((wingSpeed(w) - 1) * 100)}%`],
      ['ได้มาจาก', w.wb ? 'บอสโลก (อันดับ 1-3 ทั้งเซิร์ฟ)' : w.td ? 'ร้านเศษตราทีม (ดันเจี้ยนพิเศษ)' : w.invite ? 'ชวนเพื่อน' : w.promo ? 'โปรโมชั่น' : w.season ? 'Season Pass (ขั้น 50)' : w.box ? 'กล่องลับเทวา' : 'ตู้สุ่ม 🎰 (แท็บปีก)'], ['ใส่ที่ไหน', 'กระเป๋า → ⛈ ผู้ติดตาม / ปีก (ใส่ได้ทีละอย่าง: ปีก / พาหนะ / เมฆ)']] });
  // mounts
  for (const id of MOUNT_ORDER) { const m = MOUNTS[id];
    out.push({ cat: 'mount', id: 'm_' + id, name: m.name, sub: `+${Math.round((m.speed - 1) * 100)}% ${tr('ความเร็ว')}`, sheet: mountSheet(m.key), emoji: '🐎',
      rows: [['คืออะไร', (m as { desc?: string }).desc ?? ''], ['ความเร็ว', `วิ่งเร็วขึ้น ${Math.round((m.speed - 1) * 100)}%`], ['ได้มาจาก', id === 'horse' ? 'ร้าน / ภารกิจ' : id === 'dragon' ? 'บอสค่าหัว (หายากมาก) / กงล้อเพชร' : 'ตู้สุ่ม 🎰 (แท็บพาหนะ)'], ['ขี่ยังไง', 'ปุ่มม้าข้าง AUTO หรือกระเป๋า → 🐎 พาหนะ']] }); }
  // pets
  out.push({ cat: 'pet', id: 'p_cloud', name: 'เมฆพายุ', emoji: '⛈', sheet: { u: cloudUrl, fw: 0, fh: 0 }, sub: 'ผู้ติดตาม', rows: [['คุณสมบัติ', 'ลอยเหนือหัว มีฟ้าแลบ • วิ่งเร็วขึ้น 5% • ลูกศรชี้ทางไปบอส'], ['ได้มาจาก', 'กงล้อเพชร / แลกดาว ⭐']] });
  out.push({ cat: 'pet', id: 'p_fox', name: 'จิ้งจอกวิญญาณ', emoji: '🦊', sheet: { u: foxUrl, fw: 64, fh: 64 }, sub: 'Season Pass', rows: [['คุณสมบัติ', 'เดินตามหลัง • วิ่งไปเก็บของที่ไกลมาให้ • ไปล่าเนื้อมาให้เป็นระยะ'], ['ได้มาจาก', 'Season Pass']] });
  out.push({ cat: 'pet', id: 'p_snake', name: 'งูน้อยนาคราช', emoji: '🐍', sheet: { u: snakeUrl, fw: 64, fh: 64 }, sub: 'ของขวัญเปิดเซิร์ฟ', rows: [['คุณสมบัติ', 'เลื้อยตามหลัง • ช่วยแบกของ กระเป๋าเพิ่มตอนพาออกมา'], ['ได้มาจาก', 'ของขวัญเปิดเซิร์ฟ (จดหมาย)']] });
  // monsters & bosses (per land)
  for (const land of LANDS) {
    const st = STAGES.filter(s => s.land === land); const lv = st.length ? `Lv${st[0].level}-${st[st.length - 1].level}` : '';
    for (const mm of [...land.mobs, land.boss]) {
      const m = MONSTERS[mm.kind]; if (!m) continue; const boss = mm === land.boss;
      const drops = m.drops.filter(q => ITEMS[q.id]).map(q => ITEMS[q.id].name), setName = Object.values(SETS).find(z => z.land === land.id)?.name;
      out.push({ cat: 'mon', id: 'mo_' + mm.key, name: mm.name, sub: `${boss ? '👑 ' + tr('บอส') + ' • ' : ''}${land.name}`, sheet: charSheet(mm.key), emoji: boss ? '👑' : '👹', col: boss ? '#ffb84a' : undefined,
        rows: [['อยู่ที่', `${land.name} (${tr('แผนที่')} ${st[0]?.n ?? ''}-${st[st.length - 1]?.n ?? ''}) ${lv}`], ['ลักษณะ', `${m.ranged ? 'โจมตีระยะไกล' : 'โจมตีประชิด'}${m.stun ? ' • ตีติดมึน' : ''}`],
          ['ดรอป', [...drops, boss ? 'อุปกรณ์ระดับสูง' : 'อุปกรณ์สุ่ม', setName ? `${tr('ชุดเซ็ต')} ${setName}` : ''].filter(Boolean).join(' • ')]] });
    }
  }
  // maps
  for (const land of LANDS) { const st = STAGES.filter(s => s.land === land); if (!st.length) continue; const set = Object.values(SETS).find(z => z.land === land.id);
    out.push({ cat: 'map', id: 'map_' + land.id, name: land.name, sub: `${tr('แผนที่')} ${st[0].n}-${st[st.length - 1].n}`, emoji: '🗺', sheet: charSheet(land.boss.key),
      rows: [['เลเวลมอน', `Lv${st[0].level} - Lv${st[st.length - 1].level} (${tr('เข้าได้ตั้งแต่')} Lv${st[0].req})`], ['มอน', land.mobs.map(m => m.name).join(' • ')], ['บอส', `${land.boss.name} (${tr('แผนที่')} ${st.filter(s => s.boss).map(s => s.n).join(', ')})`], ['ชุดเซ็ต', set ? set.name : '-']] }); }
  // the village
  for (const b of Object.values(BUILDINGS)) out.push({ cat: 'town', id: 'bd_' + b.id, name: b.name, emoji: b.icon, sheet: objSheet(b.id === 'home' ? 'house' : b.id), rows: [['ทำอะไร', b.desc], ['อัปเกรด', 'แตะอาคารในหมู่บ้าน ใช้ทอง ไม้ หิน (ขั้นสูงใช้แก่นโบราณ)']] });
  return out;
}

// ---------------------------------------------------------------- the window
let cat = 'guide', q = '', sel: string | null = null;
function css() {
  if (document.getElementById('mc-wiki-css')) return;
  const st = document.createElement('style'); st.id = 'mc-wiki-css';
  st.textContent = `
#mc-wiki{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(6,4,10,.84);font-family:system-ui,sans-serif;color:#efe6d8}
#mc-wiki .box{width:min(760px,94vw);height:min(88vh,560px);display:grid;grid-template-rows:auto auto 1fr;gap:6px;padding:8px 10px;background:linear-gradient(180deg,#221a12,#15100b);border:2px solid #b8904a;border-radius:14px;box-shadow:0 0 40px rgba(184,144,74,.3)}
#mc-wiki .hd{display:flex;gap:6px;align-items:center}
#mc-wiki .ttl{font:900 16px system-ui;color:#ffe7a0;white-space:nowrap}
#mc-wiki input{flex:1;min-width:0;border:1px solid #6a5a3a;background:#120d08;color:#fff;border-radius:8px;padding:6px 9px;font:600 13px system-ui}
#mc-wiki .x{border:0;background:#3a2c1c;color:#fff;font:700 14px system-ui;width:28px;height:28px;border-radius:8px;cursor:pointer}
#mc-wiki .cats{display:flex;gap:4px;overflow-x:auto;padding-bottom:2px;scrollbar-width:thin}
#mc-wiki .ct{flex:0 0 auto;border:1px solid #5a4a2a;border-radius:999px;padding:4px 9px;font:700 11.5px system-ui;background:#1e160e;color:#d8c8a8;cursor:pointer;white-space:nowrap}
#mc-wiki .ct.on{background:#7a5a20;border-color:#ffd27a;color:#fff}
#mc-wiki .body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:8px;min-height:0}
#mc-wiki .list{overflow:auto;display:grid;align-content:start;gap:4px;padding-right:2px}
#mc-wiki .it{display:flex;gap:7px;align-items:center;padding:5px 6px;border-radius:9px;background:rgba(0,0,0,.28);border:1px solid transparent;cursor:pointer}
#mc-wiki .it.on{border-color:#ffd27a;background:rgba(120,90,30,.35)}
#mc-wiki .ic{width:30px;height:30px;flex:0 0 30px;display:grid;place-items:center;font-size:19px;border-radius:7px;background:#0e0a06;overflow:hidden}
#mc-wiki .ic img,#mc-wiki .ic canvas{width:100%;height:100%;object-fit:contain;image-rendering:pixelated}
#mc-wiki .nm{font:800 12.5px system-ui;line-height:1.2}
#mc-wiki .sb{font-size:10.5px;color:#a89878}
#mc-wiki .det{overflow:auto;background:rgba(0,0,0,.28);border-radius:10px;padding:8px 10px}
#mc-wiki .det h3{margin:0 0 6px;font:900 16px system-ui;display:flex;gap:8px;align-items:center}
#mc-wiki .det .big{width:56px;height:56px;flex:0 0 56px;font-size:34px}
#mc-wiki .row{display:grid;grid-template-columns:96px 1fr;gap:6px;padding:5px 0;border-top:1px solid rgba(184,144,74,.18);font-size:12px;line-height:1.5}
#mc-wiki .row b{color:#ffd27a;font-size:11.5px}
#mc-wiki .empty{color:#a89878;font-size:12px;text-align:center;padding:20px}
#mc-wiki .go{margin-top:8px;border:0;border-radius:9px;padding:8px;font:800 13px system-ui;color:#fff;background:linear-gradient(180deg,#ff9a3a,#c0451a);cursor:pointer;width:100%}
@media (max-width:560px){#mc-wiki .body{grid-template-columns:1fr}#mc-wiki .det{display:none}#mc-wiki .det.show{display:block;position:absolute;inset:8% 4%;z-index:2;background:#1a130c;border:2px solid #b8904a}}`;
  document.head.append(st);
}
const icon = (e: Entry) => {
  if (e.sheet) return `<canvas class="spc" width="64" height="64" data-u="${e.sheet.u}" data-fw="${e.sheet.fw}" data-fh="${e.sheet.fh}" data-e="${e.emoji ?? ''}"></canvas>`;
  const u = e.icon?.(); return u ? `<img src="${u}">` : (e.emoji ?? '•');
};
const imgs = new Map<string, HTMLImageElement>();
/** draw each game picture's first frame (fw / fh 0 = the whole picture), fitted and centred, pixel-sharp */
function drawSheets(root: Element) {
  root.querySelectorAll<HTMLCanvasElement>('canvas.spc').forEach(cv => {
    const u = cv.dataset.u!; let im = imgs.get(u); if (!im) { im = new Image(); im.src = u; imgs.set(u, im); }
    const draw = () => { const c = cv.getContext('2d')!; c.imageSmoothingEnabled = false; const fw = Number(cv.dataset.fw) || im!.naturalWidth, fh = Number(cv.dataset.fh) || im!.naturalHeight, k = Math.min(cv.width / fw, cv.height / fh); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(im!, 0, 0, fw, fh, (cv.width - fw * k) / 2, (cv.height - fh * k) / 2, fw * k, fh * k); };
    if (im.complete && im.naturalWidth) draw(); else im.addEventListener('load', draw, { once: true });
  });
}
const norm = (s: string) => s.toLowerCase();

/** open the Wiki (the HUD button / the menu); `find` jumps to an entry by text */
export function openWiki(find?: string) {
  css(); ALL ??= build(); if (find) { q = find; cat = ''; sel = null; }
  document.getElementById('mc-wiki')?.remove();
  const w = document.createElement('div'); w.id = 'mc-wiki'; w.setAttribute('data-notr-skip', '');
  w.innerHTML = `<div class="box"><div class="hd"><span class="ttl">📖 Wiki</span><input class="q" placeholder="${tr('ค้นหา เช่น ผลึกมานา, หมาป่า, ปีก...')}" value="${q.replace(/"/g, '&quot;')}"><button class="x">✕</button></div>
    <div class="cats">${CATS.map(([k, n]) => `<button class="ct${cat === k && !q ? ' on' : ''}" data-c="${k}">${tr(n)}</button>`).join('')}</div>
    <div class="body"><div class="list"></div><div class="det"></div></div></div>`;
  document.body.append(w);
  const list = w.querySelector('.list') as HTMLElement, det = w.querySelector('.det') as HTMLElement, inp = w.querySelector('.q') as HTMLInputElement;
  const shown = () => {
    const s = norm(q.trim());
    if (!s) return ALL!.filter(e => e.cat === cat);
    const score = (e: Entry) => { const n = norm(tr(e.name) + ' ' + e.name); return n.includes(s) ? (n.startsWith(s) ? 0 : 1) : norm((e.sub ?? '') + ' ' + e.rows.map(r => r[1]).join(' ')).includes(s) ? 2 : 9; };
    return ALL!.map(e => [score(e), e] as const).filter(([k]) => k < 9).sort((a, b) => a[0] - b[0]).map(([, e]) => e);   // (the name first, then where it is mentioned)
  };
  const detail = (e: Entry | undefined) => {
    if (!e) { det.innerHTML = `<div class="empty">${tr('แตะรายการทางซ้ายเพื่อดูรายละเอียด')}</div>`; det.classList.remove('show'); return; }
    det.innerHTML = `<h3><span class="ic big">${icon(e)}</span><span><span style="color:${e.col ?? '#fff'}" data-notr>${tr(e.name)}</span>${e.sub ? `<div class="sb">${tr(e.sub)}</div>` : ''}</span></h3>
      ${e.rows.filter(r => r[1]).map(([k, v]) => `<div class="row"><b>${tr(k)}</b><span>${tr(v)}</span></div>`).join('')}
      ${e.cat === 'skin' || e.id === 'b_skinchest' || e.id === 'g_event' ? (skinEventShown() ? `<button class="go ev">🎁 ${tr('ไปเปิดกล่อง')}</button>` : '') : ''}
      <button class="go back" style="background:#3a2c1c;display:none">← ${tr('กลับ')}</button>`;
    drawSheets(det);
    det.classList.add('show');
    if (window.innerWidth <= 560) (det.querySelector('.back') as HTMLElement).style.display = '';
    det.querySelector<HTMLButtonElement>('.back')?.addEventListener('click', () => det.classList.remove('show'));
    det.querySelector<HTMLButtonElement>('.ev')?.addEventListener('click', () => { w.remove(); openSkinChest(); });
  };
  const paint = () => {
    const l = shown();
    list.innerHTML = l.length ? l.map(e => `<div class="it${e.id === sel ? ' on' : ''}" data-id="${e.id}"><span class="ic">${icon(e)}</span><span><div class="nm" style="color:${e.col ?? '#fff'}" data-notr>${tr(e.name)}</div>${e.sub ? `<div class="sb">${tr(e.sub)}</div>` : ''}</span></div>`).join('') : `<div class="empty">${tr('ไม่พบ')}</div>`;
    drawSheets(list);
    list.querySelectorAll<HTMLElement>('.it').forEach(el => el.onclick = () => { sfx.click(); sel = el.dataset.id!; list.querySelectorAll('.it').forEach(x => x.classList.toggle('on', x === el)); detail(ALL!.find(e => e.id === sel)); });
    detail(window.innerWidth > 560 ? ALL!.find(e => e.id === sel) ?? (l[0] && !sel ? l[0] : undefined) : undefined);
    if (window.innerWidth <= 560 && sel) detail(ALL!.find(e => e.id === sel));
  };
  w.querySelectorAll<HTMLElement>('.ct').forEach(b => b.onclick = () => { sfx.click(); cat = b.dataset.c!; q = ''; inp.value = ''; sel = null; w.querySelectorAll('.ct').forEach(x => x.classList.toggle('on', x === b)); paint(); });
  inp.oninput = () => { q = inp.value; sel = null; w.querySelectorAll('.ct').forEach(x => x.classList.toggle('on', !q && (x as HTMLElement).dataset.c === cat)); paint(); };
  (w.querySelector('.x') as HTMLButtonElement).onclick = () => w.remove();
  paint();
}
