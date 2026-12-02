// The war as the client sees it: the latest state from the server (systems/war.ts via act 'warSync'), which side the
// player is watching, and the feed lines already shown. Lives across scene restarts (switching sides restarts the scene).
import { act, actServer, refused } from '../net/client';
import { S, bus, EV } from '../core/events';
import { guildOf } from '../systems/guild';
import { pctLeft, type War } from '../systems/war';

export const WC = { war: null as War | null, side: null as null | 'home' | 'enemy', seen: 0, t: 0, /** 🛡 (B1) we are the guild under attack: the war is the other guild's, seen with the sides swapped */ foe: false, foeBusy: false, /** the attack whose alert was shown */ incSeen: 0 };

/** 🛡 (B1) join the defence: fetch the war (sides swapped), then go to our village ('home') or theirs ('enemy') */
export function joinFoe(side: 'home' | 'enemy') {
  actServer('foeSync', {}).then(r => {
    const w = (r as { war?: War | null }).war;
    if (refused(r) || !w || w.over) { bus.emit(EV.TOAST, 'สงครามจบไปแล้ว', '#ff9a6a'); return; }
    WC.war = w; WC.foe = true; WC.seen = w.feed[0]?.t ?? 0; bus.emit('td:war', side);
  });
}
/** ask the server for the war as it stands now */
export function syncWar(): War | null {
  if (WC.foe) {   // (B1) asked of the server only — the answer comes a moment later
    if (!WC.foeBusy) { WC.foeBusy = true; actServer('foeSync', {}).then(r => { WC.foeBusy = false; if (!WC.foe) return; const w = (r as { war?: War | null }).war; if (refused(r) || !w) { WC.war = WC.war?.over ? WC.war : null; if (!WC.war) { WC.foe = false; WC.side = null; bus.emit(EV.TOAST, 'สงครามจบแล้ว — ดูผลในบันทึกกิลด์', '#ffd84a'); } } else WC.war = w; }); }
    return WC.war;
  }
  const r = act('warSync', {});
  WC.war = refused(r) ? null : r.war;
  return WC.war;
}
/** a war is going on (or just ended and its result has not been cleared yet) */
export const warOn = () => !!(WC.war ?? guildOf(S())?.war);
/** new feed lines since the last call (oldest first) */
export function newFeed(w: War) {
  const fresh = w.feed.filter(f => f.t > WC.seen).reverse();
  if (w.feed.length) WC.seen = Math.max(WC.seen, w.feed[0].t);
  return fresh;
}
export const warLine = (w: War, now = Date.now()) => {
  const l = Math.max(0, Math.ceil((w.end - now) / 1000));
  return `⚔ สงคราม vs ${w.rival.name} • ⏱ ${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')} • 🏠 เรา ${Math.round(pctLeft(w.ours) * 100)}% | ศัตรู ${Math.round(pctLeft(w.theirs) * 100)}%`;
};
