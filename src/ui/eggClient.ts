// 🥚 the egg event as the game knows it (server/worker.ts eggInfo): asked now and then; the hero's own eggs come with every
// action's state too (s.eggEv), so the count on screen follows the kills.
import { callServer, refused } from '../net/client';
import { EGG_START, EGG_END, EGG_ID } from '../systems/eggEvent';
import type { GameState } from '../core/state';

export interface EggInfo { live: boolean; start: number; end: number; /** 🌈 SSL left in the egg shop for the whole server */ sslLeft?: number; /** why the SSL cannot be bought right now: today's round is out / this hero had one this week */ sslWait?: 'today' | 'week'; me: { n: number; got: number; melted: number; buys: Record<string, number>; ever: Record<string, number> } | null }
export const EC = { info: null as EggInfo | null, at: 0, busy: false };
/** the event is on (by the clock, until the server says otherwise) */
export const eggLiveC = (now = Date.now()) => now >= EGG_START && now < EGG_END && !(EC.info && !EC.info.live && now - EC.at < 120000);
export function eggFetch(then?: () => void, force = false) {
  if (EC.busy || (!force && Date.now() - EC.at < 25000)) return;
  if (Date.now() < EGG_START || Date.now() > EGG_END + 3 * 864e5) return;
  EC.busy = true;
  void callServer('eggInfo', {}).then(r => { EC.busy = false; EC.at = Date.now(); if (!r || refused(r as never)) return; EC.info = r as EggInfo; then?.(); });
}
/** this hero's eggs now (the state the server keeps sending) */
export const eggsOf = (s: GameState) => { const e = (s as GameState & { eggEv?: { ev: number; n: number } }).eggEv; return e && e.ev === EGG_ID ? e.n : 0; };
export const eggLeft = (now = Date.now()) => { const l = Math.max(0, (EC.info?.end ?? EGG_END) - now), h = Math.floor(l / 3600000), m = Math.floor(l / 60000) % 60; return h >= 24 ? `${Math.floor(h / 24)} วัน ${h % 24} ชม.` : `${h} ชม. ${m} นาที`; };
