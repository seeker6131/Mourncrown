// ✦ "การทำขั้น" on the CHARACTER (director + Hizeds, Discord 4 Dec: "put the awakening on character slots instead of on the
// items — change gear without losing it, a hero built up is worth something"). Each character has 5 slots (the gear slots);
// a slot's stage (0-5) awakens whatever Legend / SL piece is worn there: +10% of its numbers a stage and its divine power,
// exactly what the old per-item awakening gave. Kept apart from divine.ts so stats.ts can read it (no import loop).
import type { GameState, InvItem } from '../core/state';
import { itemDef, GEAR_SLOTS, type EquipSlot } from '../data/items';

export const DV_MAX = 5;
type DS = GameState & { dvs?: Partial<Record<EquipSlot, number>> };
/** the stage of one slot of the character being played */
export const slotStage = (s: GameState, k: EquipSlot) => Math.max(0, Math.min(DV_MAX, Math.floor((s as DS).dvs?.[k] ?? 0)));
export function setSlotStage(s: GameState, k: EquipSlot, v: number) { const d = s as DS; d.dvs = { ...(d.dvs ?? {}), [k]: Math.max(0, Math.min(DV_MAX, Math.floor(v))) }; }
/** which slot a piece is worn in (undefined: not worn) */
export const slotOfUid = (s: GameState, uid: number) => GEAR_SLOTS.find(k => s.equip?.[k] === uid);
/** only Legend / SL pieces take the slot's awakening (as before: the awakening was L / SL only) */
export const dvAffects = (it: InvItem) => { const d = itemDef(it.id); return (it.rar ?? d.rarity) >= 4 && !d.god; };
/** the awakening a piece gets right now: its slot's stage while it is worn there, else 0 */
export function itemDv(s: GameState, it: InvItem): number {
  if (!dvAffects(it)) return 0;
  const k = slotOfUid(s, it.uid); return k ? slotStage(s, k) : 0;
}
