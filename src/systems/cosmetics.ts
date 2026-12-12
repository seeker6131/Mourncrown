// Special looks (the diamond wheel's 🔒 prizes, src/systems/diamondWheel.ts): the storm-cloud pet, the black horse skin,
// the gold name and the 30-day storm aura. Owned lists are server-written; each can be turned off (on by default once owned).
// The storm cloud: floats behind the hero, +5% walking speed, and a lightning guide to the roaming boss (no pay-to-win:
// the boss is not moved, the owner only learns where it is sooner — director 2026-11-14).
import type { GameState } from '../core/state';

type CS = GameState & { foxOff?: boolean; snakeOff?: boolean; fairyOff?: boolean; squidOff?: boolean; pets?: string[]; skins?: string[]; nameColors?: string[]; petOn?: string; nameColor?: string; horseSkin?: string; auraLtd?: number };
export type CosKind = 'pet' | 'name' | 'horse' | 'sea';
/** walking speed with the storm cloud out */
export const CLOUD_SPEED = 1.05;
/** the black horse skin runs a little faster than the plain horse (still slower than the dragon) — director */
export const BLACK_HORSE_BONUS = 0.05;
/** a mount's speed with its skin */
export const rideSpeed = (base: number, skin: string | null) => base + (skin === 'horse_black' ? BLACK_HORSE_BONUS : 0);
/** the storm aura's colour index in VIP_AURA (premium.ts) */
export const STORM_AURA = 4;

const own = (l: string[] | undefined, id: string) => (l ?? []).includes(id);
/** the pet floating with the hero ('cloud' or null) */
export const activePet = (s: GameState): string | null => { const p = s as CS; return own(p.pets, 'cloud') && p.petOn !== 'none' ? 'cloud' : null; };
/** 🐙 the team shop's baby squid (director 11 Dec): floats at the hero's side — looks only */
export const activeSquidPet = (s: GameState) => own((s as CS).pets, 'squid') && !(s as CS).squidOff;
/** (server) take it out / put it away (only an owned one) */
export function setSquidPet(s: GameState, on: boolean): { ok: true } | { refused: string } {
  const p = s as CS; if (!own(p.pets, 'squid')) return { refused: 'owned' };
  if (on) delete p.squidOff; else p.squidOff = true;
  return { ok: true };
}
/** 🧚 the invite-a-friend fairy (director 9 Dec): flies at the hero's shoulder — looks only; goes with anything (it flies) */
export const activeFairy = (s: GameState) => own((s as CS).pets, 'fairy') && !(s as CS).fairyOff;
/** (server) take the fairy out / put it away (only an owned one) */
export function setFairy(s: GameState, on: boolean): { ok: true } | { refused: string } {
  const p = s as CS; if (!own(p.pets, 'fairy')) return { refused: 'owned' };
  if (on) delete p.fairyOff; else p.fairyOff = true;
  return { ok: true };
}
/** 🦊 the season fox walking behind the hero (looks only; goes with wings / a mount / the cloud) */
export const activeFox = (s: GameState) => own((s as CS).pets, 'fox') && !(s as CS).foxOff;
/** (server) take the fox out / put it away (only an owned one) */
export function setFox(s: GameState, on: boolean): { ok: true } | { refused: string } {
  const p = s as CS; if (!own(p.pets, 'fox')) return { refused: 'owned' };
  if (on) { delete p.foxOff; if (own(p.pets, 'snake')) p.snakeOff = true; } else p.foxOff = true;   // (one pet at the feet at a time)
  return { ok: true };
}
/** 🐍 the OBT gift snake (director 23 Nov): slithers behind the hero; while it is out the bag holds SNAKE_BAG more (it carries a
 *  little). One pet at the feet at a time: taking it out puts the fox away. Looks + a small bag only. */
export const SNAKE_BAG = 5;
export const activeSnake = (s: GameState) => own((s as CS).pets, 'snake') && !(s as CS).snakeOff && !activeFox(s);
export function setSnake(s: GameState, on: boolean): { ok: true } | { refused: string } {
  const p = s as CS; if (!own(p.pets, 'snake')) return { refused: 'owned' };
  if (on) { delete p.snakeOff; if (own(p.pets, 'fox')) p.foxOff = true; } else p.snakeOff = true;
  return { ok: true };
}
/** (server) the gift: every hero who plays before the end of 30 Nov 2026 (Thai time) gets one, once — a letter tells them */
export const SNAKE_GIFT_UNTIL = Date.parse('2026-12-01T00:00:00+07:00');
export function snakeGift(s: GameState, now: number): boolean {
  const p = s as CS & { snakeGot?: number }; if (now >= SNAKE_GIFT_UNTIL || p.snakeGot || own(p.pets, 'snake')) return false;
  p.pets = [...(p.pets ?? []), 'snake']; p.snakeGot = now; if (own(p.pets, 'fox') && !p.foxOff) p.snakeOff = true;   // (the fox out stays out)
  return true;
}
/** the name colour ('gold' / 'sea' or null) — 🌊 the deep-sea name from the team shard shop (director 11 Dec) */
export const activeNameColor = (s: GameState): 'gold' | 'sea' | null => { const p = s as CS; if (p.nameColor === 'none') return null;
  if (own(p.nameColors, 'sea') && (p.nameColor === 'sea' || !own(p.nameColors, 'gold'))) return 'sea';
  return own(p.nameColors, 'gold') ? 'gold' : null; };
/** the name colour as sent to the room: 0 none · 1 gold · 2 deep sea */
export const nameColorCode = (s: GameState) => { const c = activeNameColor(s); return c === 'gold' ? 1 : c === 'sea' ? 2 : 0; };
/** (server) the team shop's deep-sea name: owned and worn at once */
export function grantSeaName(s: GameState) { const p = s as CS; if (own(p.nameColors, 'sea')) return false; p.nameColors = [...(p.nameColors ?? []), 'sea']; p.nameColor = 'sea'; return true; }
/** the horse's skin ('horse_black' or null) */
export const activeHorseSkin = (s: GameState): string | null => { const p = s as CS; return own(p.skins, 'horse_black') && p.horseSkin !== 'none' ? 'horse_black' : null; };
/** the 30-day storm aura still running */
export const stormAuraLeft = (s: GameState, now = Date.now()) => Math.max(0, ((s as CS).auraLtd ?? 0) - now);
/** what each looks like on/off, for the settings rows */
export const cosOwned = (s: GameState, k: CosKind) => { const p = s as CS; return k === 'pet' ? own(p.pets, 'cloud') : k === 'name' ? own(p.nameColors, 'gold') : k === 'sea' ? own(p.nameColors, 'sea') : own(p.skins, 'horse_black'); };
export const cosOn = (s: GameState, k: CosKind) => k === 'name' ? activeNameColor(s) === 'gold' : k === 'sea' ? activeNameColor(s) === 'sea' : (k === 'pet' ? activePet(s) : activeHorseSkin(s)) !== null;
/** turn one on / off (only an owned one) */
export function setCosmetic(s: GameState, k: CosKind, on: boolean): { ok: true } | { refused: string } {
  if (k !== 'pet' && k !== 'name' && k !== 'horse' && k !== 'sea') return { refused: 'kind' };
  if (!cosOwned(s, k)) return { refused: 'owned' };
  const p = s as CS, v = on ? undefined : 'none';
  if (k === 'sea') { if (on) p.nameColor = 'sea'; else if (own(p.nameColors, 'gold')) delete p.nameColor; else p.nameColor = 'none'; return { ok: true }; }   // (off = back to gold when owned)
  if (k === 'pet') p.petOn = v; else if (k === 'name') p.nameColor = v; else p.horseSkin = v;
  if (v === undefined) { if (k === 'pet') delete p.petOn; else if (k === 'name') delete p.nameColor; else delete p.horseSkin; }
  return { ok: true };
}
/** the aura to show: the storm aura while it lasts (0 = none / turned off). (director 22 Nov: VIP no longer gives an aura) */
export function auraOf(s: GameState, _vipTier: number, now = Date.now()) {
  if ((s as { auraOff?: boolean }).auraOff) return 0;
  return stormAuraLeft(s, now) > 0 ? STORM_AURA : 0;
}
