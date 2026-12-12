// 🔥 the server-wide EXP bonus of an event (the altar of the gods, systems/altar.ts) — set by the server before the rules run
// (server/worker.ts) and by the game from the event's info; derive() adds it to the hero's EXP bonus.
export const EV_EXP = { pct: 0, until: 0 };
export const evExpNow = (now = Date.now()) => (EV_EXP.until > now ? EV_EXP.pct : 0);
