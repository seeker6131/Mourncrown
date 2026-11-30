// The director's own account (server/cf.json admins): everything in the game, given once by the server when the account
// connects (no test buttons in the game any more — director). Nobody else can get this: the server checks the account.
import type { GameState } from '../core/state';
import { ITEMS } from '../data/items';
import { addItem } from './inventory';
import { makeGear, isGear } from './loot';
import { grantMount } from './mounts';
import { grantVip, grantDiamonds } from './premium';
import { FORM_LEVEL, type ClassId } from '../data/classes';
import { derive } from './stats';
import { GEAR_SLOTS } from '../data/items';
import { wipeSave, KEEP_OPTS } from './obtWipe';

/** raise when the kit grows: the next connection tops the account up again */
export const ADMIN_KIT_V = 1;
type AS = GameState & { pets?: string[]; adminKit?: number; tdUnlockAll?: boolean; bagPlus?: number };

export function grantAdminKit(s: GameState, now = Date.now(), rnd: () => number = Math.random) {
  const a = s as AS; let fox = false;
  if (!(a.pets ??= []).includes('fox')) { a.pets.push('fox'); fox = true; }   // (🦊 the season fox, to look at — director 22 Nov)
  if ((a.adminKit ?? 0) >= ADMIN_KIT_V) return fox;
  if (s.cls === 'novice') s.cls = 'sword';
  s.level = 100; s.exp = 0; s.tier = 3; s.useTier = 3; s.skillPts = Math.max(s.skillPts ?? 0, 120);
  s.gold = Math.max(s.gold, 99_000_000); s.res.wood = Math.max(s.res.wood, 99_999); s.res.stone = Math.max(s.res.stone, 99_999); s.res.food = Math.max(s.res.food, 99_999);
  grantDiamonds(s, 99_999); grantVip(s, 365, now); grantMount(s, 'horse'); grantMount(s, 'dragon');
  a.tdUnlockAll = true; a.bagPlus = Math.max(a.bagPlus ?? 0, 260);   // every map open; a bag for one of everything
  const have = new Set(s.inventory.map(i => i.id));
  for (const d of Object.values(ITEMS)) {
    if (have.has(d.id)) continue;
    if (isGear(d)) addItem(s, d.id, 1, 0, makeGear(rnd, d.id, d.rarity));
    else addItem(s, d.id, d.stack ? 99 : 1);
  }
  // wear the best of each for this class
  const best = (t: string) => s.inventory.filter(i => { const d = ITEMS[i.id]; return d?.type === t && (t !== 'weapon' || d.cls === s.cls); }).sort((x, y) => (ITEMS[y.id].rarity - ITEMS[x.id].rarity) || (ITEMS[y.id].price - ITEMS[x.id].price))[0];
  for (const t of GEAR_SLOTS) { const it = best(t); if (it) s.equip[t] = it.uid; }
  const d = derive(s); s.hp = d.maxHp; s.mp = d.maxMp;
  a.adminKit = ADMIN_KIT_V;
  return true;
}
/** 👤 (director 22 Nov, after the OBT wipe: "make my account like a real player — 10,000 diamonds, 10,000 gold, a normal
 *  level; I am one of the players") the kit above is no longer given. Once: the admin's hero starts over like everyone after
 *  the wipe (name, look and the kept things stay) with 💎10,000 and 💰10,000. Returns the new character, or null if done. */
export const ADMIN_PLAIN_V = 1;
export function adminPlain(s: GameState, now = Date.now()): GameState | null {
  if (((s as { adminPlain?: number }).adminPlain ?? 0) >= ADMIN_PLAIN_V) return null;
  const n = wipeSave(s as unknown as Record<string, unknown>, KEEP_OPTS.filter(o => o.def).map(o => o.id), now) as unknown as GameState & { diamonds?: number; adminPlain?: number };
  n.diamonds = 10000; n.gold = 10000; n.adminPlain = ADMIN_PLAIN_V;
  return n;
}
/** (admin) wear any class and form — to look at skills and moves; the level stays as it is (director 22 Nov) */
export function adminForm(s: GameState, cls: ClassId, tier: number) {
  s.cls = cls; s.tier = Math.max(0, Math.min(FORM_LEVEL.length - 1, tier)); s.useTier = s.tier;
  const best = s.inventory.filter(i => ITEMS[i.id]?.type === 'weapon' && ITEMS[i.id].cls === cls).sort((x, y) => ITEMS[y.id].rarity - ITEMS[x.id].rarity)[0];
  if (best) s.equip.weapon = best.uid;
  const d = derive(s); s.hp = d.maxHp; s.mp = d.maxMp;
  return { ok: true as const };
}

/** 🎄🚀 (director 30 Nov: "the rocket is the admin's alone; the Santa skins will be given free later — the admin account has
 *  them all now to test") on every load of the director's account: the rocket and the 4 Christmas skins, worn nothing changed.
 *  Returns true when something was added. */
export const ADMIN_TEST_SKINS = ['sk_s_xm', 'sk_a_xm', 'sk_m_xm', 'sk_t_xm'];
export function adminTestGifts(s: GameState): boolean {
  const p = s as GameState & { skins?: string[]; mounts?: string[] }; let n = 0;
  for (const id of ADMIN_TEST_SKINS) if (!(p.skins ??= []).includes(id)) { p.skins.push(id); n++; }
  if (!(p.mounts ??= []).includes('rocket')) { p.mounts.push('rocket'); n++; }
  return n > 0;
}
