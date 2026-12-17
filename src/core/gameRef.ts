// The running game, for DOM windows that show a game picture (an item icon). Set once in main.ts.
type Tex = { exists(k: string): boolean; getBase64(k: string, frame?: string | number): string | HTMLImageElement };
export const gameRef: { g: { textures: Tex } | null } = { g: null };
const cache = new Map<string, string>();
/** the item icon's picture as a data URL ('' if not ready) */
export function iconUrl(icon: string) {
  const k = 'icon_' + icon; if (cache.has(k)) return cache.get(k)!;
  const t = gameRef.g?.textures; if (!t || !t.exists(k)) return '';
  try { const u = t.getBase64(k); if (typeof u === 'string' && u.startsWith('data:')) { cache.set(k, u); return u; } } catch { /* not ready */ }
  return '';
}
