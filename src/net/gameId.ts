// 📱 This game's own id, made once when the page opens: the server pays a map room's rewards only to the game that holds the
// hero now (6 Dec: a second device stopped the first, but the first one's map room kept earning — server/worker.ts payb).
export const GAME_ID = Math.random().toString(36).slice(2, 12).padEnd(8, '0');
