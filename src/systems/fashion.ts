// 👑 The fashion throne (director 29 Nov): the three heroes with the richest wardrobe stand at the thrones on the village plaza
// (world/fashionPlaza.ts). The score counts what a hero OWNS (not just wears): gacha skins, wings, fashion auras, mounts, pets,
// the gold name, mount skins — rarer = more. The weights stay on the server side of the game (players only see the total).
import { WING_BY_ID } from '../data/wings';
import { SKIN_BY_ID } from '../data/skins';
import { MOUNTS, type MountId } from '../data/mounts';
import { FAURA_BY_ID } from './fashionAura';

/** the parts of a save the score reads (small: the server reads only these for every player) */
export interface FParts { skins?: string[] | null; wings?: string[] | null; fauras?: Record<string, number> | null; mounts?: string[] | null; pets?: string[] | null; nameColors?: string[] | null }

const WING_PT = { X: 80, SL: 40, L: 12 } as const;
const PET_PT: Record<string, number> = { cloud: 25, fox: 25, snake: 3 };
const mountPt = (id: string) => { const m = MOUNTS[id as MountId]; return !m ? 0 : m.limited ? 40 : id === 'horse' ? 4 : 12; };

/** the fashion score of one hero (0 = nothing to show) */
export function fashionScore(p: FParts, now = Date.now()) {
  let v = 0;
  for (const id of p.skins ?? []) { const s = SKIN_BY_ID[id]; v += s ? (s.tier === 'lt' ? 120 : 60) : 10; }   // (anything else in the list: a mount skin)
  for (const id of p.wings ?? []) { const w = WING_BY_ID[id]; if (w) v += WING_PT[w.tier]; }
  for (const [id, until] of Object.entries(p.fauras ?? {})) { const a = FAURA_BY_ID[id]; if (!a) continue; if (a.gift) v += 3; else if (until === 0) v += 30; else if (until > now) v += 10; }
  for (const id of p.mounts ?? []) v += mountPt(id);
  for (const id of p.pets ?? []) v += PET_PT[id] ?? 0;
  if (p.nameColors?.includes('gold')) v += 15;
  return v;
}

/** what the plaza shows beside a throne: the rarest mounts (first = rarest) and the rarest pet */
export function fashionShow(p: FParts) {
  const mounts = [...new Set(p.mounts ?? [])].filter(id => MOUNTS[id as MountId]).sort((a, b) => mountPt(b) - mountPt(a));
  const pet = (p.pets ?? []).filter(id => PET_PT[id]).sort((a, b) => PET_PT[b] - PET_PT[a])[0];
  return { mounts: mounts.slice(0, 3), ...(pet ? { pet } : {}) };
}

/** the honour guard along the red carpet: up to 4 different mounts, each top hero's rarest first */
export function honourGuard(top: { name: string; mounts?: string[] }[]) {
  const out: { id: string; owner: string }[] = [], used = new Set<string>();
  for (let round = 0; round < 3 && out.length < 4; round++) for (const t of top) {
    const id = (t.mounts ?? []).find(m => !used.has(m));
    if (id && out.length < 4) { used.add(id); out.push({ id, owner: t.name }); }
  }
  return out;
}
