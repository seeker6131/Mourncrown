// 🔗 (24 Nov) the game moved from seeker6131.github.io/Mourncrown to mourncrown.pages.dev. The old page sends the player
// here with this device's account in the link's #fragment (never sent to any server, removed from the address bar at once),
// so a guest hero (no Google link) is not lost with the old site's storage. Runs before anything reads the account.
const ACC = 'mc_cloud', PREV = 'mc_cloud_prev', SAVE = 'eldergrove_save_v1';
type Acc = { id: string; token: string; rev: number; google?: boolean; name?: string };
type Prev = { acc: Acc; hero: { name: string; level: number }; at: number };
export function takeMove(hash: string, store: Pick<Storage, 'getItem' | 'setItem'>): 'none' | 'took' | 'kept' | 'same' {
  const m = /[#&]mig=([^&]+)/.exec(hash); if (!m) return 'none';
  let p: { a?: Acc; p?: Prev[]; h?: { name: string; level: number }; lang?: string } = {};
  try { p = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1]))))); } catch { return 'none'; }
  const a = p.a; if (!a || typeof a.id !== 'string' || typeof a.token !== 'string') return 'none';
  const get = <T>(k: string): T | null => { try { return JSON.parse(store.getItem(k) ?? 'null') as T; } catch { return null; } };
  const cur = get<Acc>(ACC), prev = (get<Prev[]>(PREV) ?? []).filter(q => q && q.acc);
  const keepPrev = (list: Prev[]) => { const seen = new Set<string>(); store.setItem(PREV, JSON.stringify(list.filter(q => q.acc.id !== (get<Acc>(ACC)?.id) && !seen.has(q.acc.id) && (seen.add(q.acc.id), true)).slice(0, 4))); };
  if (p.lang && !store.getItem('lang')) store.setItem('lang', p.lang);
  if (cur && cur.id === a.id) { keepPrev([...prev, ...(p.p ?? [])]); return 'same'; }
  // a device that already has its own hero here keeps it; the moved one waits in "heroes played before" (switch any time)
  if (cur && (cur.google || store.getItem(SAVE))) { keepPrev([...prev, { acc: { ...a, rev: 0 }, hero: p.h ?? { name: a.name ?? '?', level: 1 }, at: Date.now() }, ...(p.p ?? [])]); return 'kept'; }
  store.setItem(ACC, JSON.stringify({ ...a, rev: 0 }));   // (rev 0: the server's save is taken on the first sync)
  keepPrev([...(p.p ?? []), ...prev]);
  return 'took';
}
if (typeof location !== 'undefined' && typeof localStorage !== 'undefined' && location.hash.includes('mig=')) {
  try { takeMove(location.hash, localStorage); } catch { /* private mode */ }
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* old browser */ }
}
