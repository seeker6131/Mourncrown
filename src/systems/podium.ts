// 🏆 (director 28 Nov: "a podium for places 1-3 so people can show off their fashion — wings, skins, forms — standing
// facing the viewer") what a hero on the podium wears: worked out by the server from the save (server/worker.ts wkBoards),
// drawn by the game (src/scenes/PodiumScene.ts). Only what the hero really wears / owns now.
import type { GameState } from '../core/state';
import { activeWing } from './wings';
import { activeFAura } from './fashionAura';
import { skinOn } from './skinGacha';
import { auraOf } from './cosmetics';
import { vipTier } from './premium';

export interface PLook { cls: string; t: number; lk?: 'm' | 'f'; sk?: string; wg?: string; fa?: string; a?: number; wu?: number }
export function podiumLook(s: GameState, now = Date.now()): PLook {
  const t = Math.max(0, Math.min(s.useTier ?? s.tier ?? 0, s.tier ?? 0));   // (the fighting form, even when out gathering)
  const w = s.equip?.weapon != null ? s.inventory.find(i => i.uid === s.equip.weapon)?.upg ?? 0 : 0;
  const o: PLook = { cls: s.cls, t };
  const lk = (s as { look?: 'm' | 'f' }).look; if (lk === 'f') o.lk = 'f';
  const sk = skinOn(s); if (sk) o.sk = sk;
  const wg = activeWing(s)?.id; if (wg) o.wg = wg;
  const fa = activeFAura(s, now); if (fa) o.fa = fa;
  const a = auraOf(s, vipTier(s, now), now); if (a) o.a = a;
  const wu = w >= 10 ? 2 : w >= 5 ? 1 : 0; if (wu) o.wu = wu;
  return o;
}
