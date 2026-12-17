// ❄ (director 28 Nov: "the village all new — winter, falling snow") the winter look of the main village: snow on the ground,
// trees and roofs, snow falling. On by itself in its season, back to the green village after it (nothing else changes).
const BKK = 7 * 3600000;
/** from 28 Nov 2026 to the end of January 2027 (Bangkok) */
export const WINTER_FROM = Date.UTC(2026, 10, 28) - BKK, WINTER_TO = Date.UTC(2027, 1, 1) - BKK;
export const winterOn = (now = Date.now()) => now >= WINTER_FROM && now < WINTER_TO;
