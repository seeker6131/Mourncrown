// 🔥 the altar event as the game knows it (server/worker.ts altarInfo): asked now and then; sets the server-wide EXP bonus here
// too so the numbers on screen match the server's.
import { callServer, refused } from '../net/client';
import { EV_EXP } from '../systems/evExp';
import { altarOpen, ALTAR_END, ALTAR_START } from '../systems/altar';

export interface AltarInfo { live: boolean; end: number; off: boolean; total: number; steps: { at: number; pct: number; hrs: number }[]; when: (number | null)[]; exp: { pct: number; until: number }; me: { pts: number; given: number; buys: Record<string, number>; ever: Record<string, number> } | null }
export const AC = { info: null as AltarInfo | null, at: 0, busy: false, post: false };
/** the event is on (by the clock, until the server says otherwise) */
export const altarLiveC = (now = Date.now()) => altarOpen(now) && !(AC.info && (AC.info.off || !AC.info.live));
export function altarFetch(then?: () => void, force = false) {
  if (AC.busy || (!force && Date.now() - AC.at < 25000)) return;
  if (Date.now() < ALTAR_START || Date.now() > ALTAR_END + 14 * 864e5) return;
  if (!altarOpen()) { if (AC.post) return; AC.post = true; }   // (after the event: asked once a visit — the server gives the Top 10 title then)
  AC.busy = true;
  void callServer('altarInfo', {}).then(r => {
    AC.busy = false; AC.at = Date.now(); if (!r || refused(r as never)) return;
    AC.info = r as AltarInfo; EV_EXP.pct = AC.info.exp?.pct ?? 0; EV_EXP.until = AC.info.exp?.until ?? 0; then?.();
  });
}
/** take the bar / bonus from an offer's answer */
export function altarTake(r: { total?: number; when?: (number | null)[]; exp?: { pct: number; until: number } }) {
  if (!AC.info) return;
  if (r.total !== undefined) AC.info.total = r.total;
  if (r.when) AC.info.when = r.when;
  if (r.exp) { AC.info.exp = r.exp; EV_EXP.pct = r.exp.pct; EV_EXP.until = r.exp.until; }
}
export const altarLeft = (now = Date.now()) => { const l = Math.max(0, (AC.info?.end ?? ALTAR_END) - now), h = Math.floor(l / 3600000), m = Math.floor(l / 60000) % 60; return h >= 24 ? `${Math.floor(h / 24)} วัน ${h % 24} ชม.` : `${h} ชม. ${m} นาที`; };
/** the next step of the bar (or the last) */
export const altarNext = (i: AltarInfo) => i.steps.find(st => i.total < st.at) ?? i.steps[i.steps.length - 1];
