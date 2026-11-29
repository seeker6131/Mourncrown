// 📜 Trading wings and mounts (director 26 Nov: "players asked to trade pets + wings" → "the recommended way, Limited never"):
// a Legend / SL wing or a slot-machine mount (wolf / bear / stag / panther) is turned into a transfer deed — a bag item that
// goes through the trade window and the market like any item; using the deed gives the wing / mount to whoever holds it.
// Guards against farming accounts: hero Lv PT_LV+, and a wing / mount got in the last PT_WAIT_DAYS cannot be turned into a
// deed yet. Never: Limited wings / mounts, the Secret Box and season pass wings, the storm cloud, the fox, the snake, skins, the
// fire dragon, the horse. The server does all of it (handlers ptPack / useItem).
import type { GameState } from '../core/state';
import { ITEMS, TOK_WINGS, TOK_MOUNTS } from '../data/items';
import type { MountId } from '../data/mounts';
import { addItem, removeUid } from './inventory';
import { invSize } from '../core/state';

export const PT_LV = 30, PT_WAIT_DAYS = 3;
type PS = GameState & { wings?: string[]; wingOn?: string; mounts?: MountId[]; mount?: MountId | null; ownAt?: Record<string, number> };
const key = (k: 'w' | 'm', id: string) => `${k}:${id}`;
/** (server) remember when a wing / mount was got (the deed waits PT_WAIT_DAYS) */
export function ptMark(s: GameState, k: 'w' | 'm', id: string, now = Date.now()) { ((s as PS).ownAt ??= {})[key(k, id)] = now; }
/** can this wing / mount ever be traded */
export const ptTradable = (k: 'w' | 'm', id: string) => (k === 'w' ? TOK_WINGS.includes(id) : (TOK_MOUNTS as string[]).includes(id));
/** ms left before it may become a deed (0 = now) */
export function ptWait(s: GameState, k: 'w' | 'm', id: string, now = Date.now()) { const at = (s as PS).ownAt?.[key(k, id)] ?? 0; return Math.max(0, at + PT_WAIT_DAYS * 864e5 - now); }

/** (server) turn an owned wing / mount into a deed in the bag */
export function ptPack(s: GameState, k: 'w' | 'm', id: string, now = Date.now()): 'kind' | 'lv' | 'own' | 'new' | 'bag' | { ok: true; item: string } {
  if (!ptTradable(k, id)) return 'kind';
  if (s.level < PT_LV) return 'lv';
  const p = s as PS, list = k === 'w' ? (p.wings ??= []) : (p.mounts ??= []);
  if (!(list as string[]).includes(id)) return 'own';
  if (ptWait(s, k, id, now) > 0) return 'new';
  if (s.inventory.length >= invSize(s)) return 'bag';
  const item = `tok_${k}_${id}`; if (!ITEMS[item] || !addItem(s, item, 1)) return 'bag';
  list.splice((list as string[]).indexOf(id), 1);
  if (k === 'w' && p.wingOn === id) p.wingOn = 'none';
  if (k === 'm' && p.mount === id) p.mount = null;
  if (p.ownAt) delete p.ownAt[key(k, id)];
  return { ok: true, item };
}
/** (server) use a deed: the wing / mount is the holder's (a fresh wait starts) */
export function ptUse(s: GameState, uid: number, now = Date.now()): 'item' | 'owned' | { ok: true; k: 'w' | 'm'; id: string } {
  const it = s.inventory.find(i => i.uid === uid), d = it ? ITEMS[it.id] : undefined; if (!it || !d?.tok) return 'item';
  const { k, id } = d.tok, p = s as PS, list = k === 'w' ? (p.wings ??= []) : (p.mounts ??= []);
  if ((list as string[]).includes(id)) return 'owned';
  (list as string[]).push(id); removeUid(s, uid, 1); ptMark(s, k, id, now);
  return { ok: true, k, id };
}
