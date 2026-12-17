// ⚔ The team dungeon on this game's side (rules: systems/teamDungeon.ts; the room runs the run: server/worker.ts teamBeat).
// The room's state ('tds': wave, boss, clock, heroes here) and this hero's result ('tdres', from the Player object).
import { bus } from '../core/events';
export interface TdS { wait?: number; at?: number; end?: number; w?: number; W?: number; boss?: number; left?: number; k?: number; n: number; done?: number; won?: number; /** 📜 the bond scroll: ms left */ bf?: number }
export const tdNow = { s: null as TdS | null, room: '', bfUntil: 0 };
/** heroes in the room right now (the team bonus; the room counts them) */
export const tdHeroes = () => Math.max(1, Math.min(4, tdNow.s?.n ?? 1));
bus.on('net:tds', (m: TdS) => { tdNow.s = m; tdNow.bfUntil = m.bf ? Date.now() + m.bf : 0; bus.emit('td:state'); });
/** 📜 the bond scroll's time left (ms) */
export const tdBuffLeft = () => Math.max(0, tdNow.bfUntil - Date.now());
