import { describe, it, expect } from 'vitest';
import { bot, botsIn, botRoom, botLevel, botTier, BOT_N, BLOCK_MS, BOT_EPOCH, botRoomOk, isBotId, botById } from '../src/systems/bots';
import { STAGES } from '../src/world/stages';

describe('🤖 village life: the heroes who live in the world', () => {
  it('a fixed roster: unique names and ids, the same on every device', () => {
    const names = new Set<string>(), ids = new Set<string>();
    for (let i = 0; i < BOT_N; i++) { const b = bot(i); names.add(b.name); ids.add(b.id); expect(b.name.length).toBeGreaterThan(1); expect(isBotId(b.id)).toBe(true); }
    expect(names.size).toBe(BOT_N); expect(ids.size).toBe(BOT_N);
    expect(botById(bot(7).id)?.name).toBe(bot(7).name);
  });
  it('levels grow day by day; forms follow the level', () => {
    const b = bot(3); expect(botLevel(b, BOT_EPOCH + 30 * 86400000)).toBeGreaterThanOrEqual(botLevel(b, BOT_EPOCH));
    expect(botTier(5)).toBe(0); expect(botTier(10)).toBe(1); expect(botTier(85)).toBe(3);
  });
  it('each block a hero is offline, in the village or on a map it may enter — the same answer every time', () => {
    const t = BOT_EPOCH + 5 * 86400000 + 13 * 3600000, block = Math.floor(t / BLOCK_MS);
    for (let i = 0; i < BOT_N; i++) {
      const b = bot(i), r = botRoom(b, block); expect(botRoom(b, block)).toBe(r);
      if (r && r !== 'v') { const n = Number(r.slice(1)); expect(STAGES[n - 1].req).toBeLessThanOrEqual(botLevel(b, block * BLOCK_MS)); }
    }
  });
  it('a room never holds more than asked; only the village and the monster maps', () => {
    let any = 0;
    for (let h = 0; h < 48; h++) { const t = BOT_EPOCH + h * 1800000; for (const room of ['v', 'm1', 'm5', 'm12', 'm30']) { const l = botsIn(room, t, 4); expect(l.length).toBeLessThanOrEqual(4); any += l.length; } }
    expect(any).toBeGreaterThan(0);
    expect(['v', 'm1', 'm50'].every(botRoomOk)).toBe(true); expect(['m500', 'm400', 'm300', 'w', 'gv', 'm400-3'].some(botRoomOk)).toBe(false);
  });
});
