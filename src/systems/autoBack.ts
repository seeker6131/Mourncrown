// ▶ AUTO comes back (player feedback 26 Nov: "after I die / the game drops, AUTO should go on farming").
// While AUTO hunts a monster map (1-50) the game keeps a small note on this device. Leaving the map by hand clears it;
// a death or a closed / killed game leaves it. Back in the village the note sends the hero to the map again with AUTO on:
// the same map after a drop, the same or one map lower after a death (the player's AUTO setting, one map lower by default).
// Dying 3 times in 15 minutes stops it (no endless die → walk back loop: the hero needs better gear or an easier map).
export interface AutoBack { st: number; at: number; who: string; died?: boolean; deaths: number[] }
export type AutoBackMode = 'down' | 'same' | 'off';
export const AB_KEY = 'mcAutoBack', AB_FRESH = 10 * 60000, AB_TIRED = 3, AB_TIRED_MS = 15 * 60000;

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
const store = (): Store | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
export function abRead(st: Store | null = store()): AutoBack | null {
  try { const raw = st?.getItem(AB_KEY); return raw ? JSON.parse(raw) as AutoBack : null; } catch { return null; }
}
const write = (n: AutoBack, st: Store | null) => { try { st?.setItem(AB_KEY, JSON.stringify(n)); } catch { /* private mode: no comeback */ } };
/** AUTO is hunting map `stage` now (called every few seconds) */
export function abNote(stage: number, who: string, now = Date.now(), st = store()) {
  const o = abRead(st), deaths = o && o.who === who ? o.deaths.filter(t => now - t < AB_TIRED_MS) : [];
  write({ st: stage, at: now, who, deaths }, st);
}
/** the hero fell on the map in the note */
export function abDied(who: string, now = Date.now(), st = store()) {
  const o = abRead(st); if (!o || o.who !== who) return;
  write({ ...o, at: now, died: true, deaths: [...o.deaths.filter(t => now - t < AB_TIRED_MS), now] }, st);
}
/** AUTO switched off / the map left by hand: no comeback */
export function abClear(st = store()) {
  const o = abRead(st); if (!o) return;
  if (o.deaths.length) write({ ...o, st: 0, died: false }, st); else { try { st?.removeItem(AB_KEY); } catch { /* */ } }   // (the deaths stay counted)
}
/** in the village: where AUTO should go back to (taken once), or why not */
export function abTake(who: string, mode: AutoBackMode, now = Date.now(), st = store()): { stage: number; died: boolean } | 'tired' | null {
  const o = abRead(st); if (!o || o.who !== who || !o.st || now - o.at > AB_FRESH) return null;
  write({ ...o, st: 0, died: false }, st);
  if (mode === 'off') return null;
  if (o.died && o.deaths.filter(t => now - t < AB_TIRED_MS).length >= AB_TIRED) return 'tired';
  return { stage: o.died && mode === 'down' ? Math.max(1, o.st - 1) : o.st, died: !!o.died };
}
