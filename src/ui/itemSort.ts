// ↕ (player request 24 Nov: "a button to sort the items in the chest by value or colour") the bag and the shared chest
// can be shown in another order: as they came / by rarity (the colour) / by shop value / by kind. Only the view changes —
// the items stay where they are on the server, every tap still acts on the real item. The choice is kept on this device.
import type { InvItem } from '../core/state';
import { itemDef } from '../data/items';
import { sellPrice } from '../systems/inventory';

export type SortMode = 'none' | 'rar' | 'value' | 'type';
const ORDER: SortMode[] = ['none', 'rar', 'value', 'type'];
const LABEL: Record<SortMode, string> = { none: '↕ เรียง: ปกติ', rar: '↕ เรียง: ระดับ (สี)', value: '↕ เรียง: มูลค่า', type: '↕ เรียง: ประเภท' };
const KIND = ['weapon', 'armor', 'helmet', 'boots', 'accessory', 'consumable', 'material'];
let mode: SortMode = 'none';
try { const v = localStorage.getItem('itemSort') as SortMode | null; if (v && ORDER.includes(v)) mode = v; } catch { /* storage blocked */ }

export const sortLabel = () => LABEL[mode];
export function cycleSort() { mode = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length]; try { localStorage.setItem('itemSort', mode); } catch { /* storage blocked */ } }
const rar = (it: InvItem) => it.rar ?? itemDef(it.id).rarity;
/** the items in the chosen order, each with its real place (i) in the list */
export function sortItems<T extends InvItem>(list: T[]): { it: T; i: number }[] {
  const v = list.map((it, i) => ({ it, i }));
  if (mode === 'none') return v;
  const val = (it: InvItem) => sellPrice(it) * it.qty;
  const kind = (it: InvItem) => { const k = KIND.indexOf(itemDef(it.id).type); return k < 0 ? KIND.length : k; };
  return v.sort((a, b) => (
    mode === 'rar' ? rar(b.it) - rar(a.it) || (b.it.upg ?? 0) - (a.it.upg ?? 0) || val(b.it) - val(a.it) :
    mode === 'value' ? val(b.it) - val(a.it) || rar(b.it) - rar(a.it) :
    kind(a.it) - kind(b.it) || rar(b.it) - rar(a.it) || (b.it.upg ?? 0) - (a.it.upg ?? 0)
  ) || a.i - b.i);
}
