import { it, expect } from 'vitest';
import { startNewGame } from '../src/core/save';
import { comeback, CB_AWAY, CB_EVERY } from '../src/systems/comeback';
import { mailOf } from '../src/systems/mail';
const DAY = 86400000;
it('away 3+ days at Lv10+: one gift letter; not again within 30 days; not for short breaks or fresh accounts', () => {
  const s = startNewGame(); s.level = 40; const t0 = 1_800_000_000_000;
  expect(comeback(s, t0, t0 + 2 * DAY)).toBe(false);
  expect(comeback(s, t0, t0 + CB_AWAY)).toBe(true);
  const m = mailOf(s)[0]; expect(m.title).toContain('ยินดีต้อนรับกลับ'); expect(m.gold).toBe(80000); expect(m.items?.length).toBeGreaterThan(0);
  expect(comeback(s, t0 + 10 * DAY, t0 + 14 * DAY)).toBe(false);   // (given 11 days ago)
  expect(comeback(s, t0 + 30 * DAY, t0 + CB_AWAY + CB_EVERY + DAY)).toBe(true);
  const n = startNewGame(); n.level = 5; expect(comeback(n, t0, t0 + 10 * DAY)).toBe(false);
  expect(comeback(s, 0, t0 + 400 * DAY)).toBe(false);   // (no save time known)
});
