// 👹 Where the roaming bosses are now (player 28 Nov: "a way to see the bosses"; director: show them — no warp next to the boss).
// The 👹 button beside 🗺 on the game screen opens this list: each boss, its map, the monsters' level, the minutes left. A row
// opens the map window with that map chosen (the same as picking it there — you land at the map's entrance and look for it).
// Asked from the server only when opened (no polling: the server quota).
import { tr } from '../core/i18n';
import { STAGES, HEAVEN, HEAVEN_REQ } from '../world/stages';
/** the maps whose roaming bosses are shown: the monster maps and 🪽 Fallen Heaven (players 28 Nov: "no warning for the Fallen Heaven boss") */
export const rbMap = (n: number) => (n >= 1 && n <= STAGES.length) || n === HEAVEN;
import { SERVER } from '../net/cloud';
import type { GameState } from '../core/state';
import { bus } from '../core/events';

const ID = 'mc-boss';
type B = { n: number; name: string; left: number };
let cache: { at: number; list: B[] } = { at: 0, list: [] };
// (player 28 Nov: "hard to tell when a boss comes") the world chat tells every game when a roaming boss comes / leaves / falls
//  (server/worker.ts /wbnote → { t: 'rb' }; the list on connect) — the 👹 button blinks with the count, a line pops up
const live = new Map<number, { name: string; until: number }>(); let known = false;
bus.on('rb:list', (l: B[]) => { live.clear(); for (const b of l) live.set(Number(b.n), { name: String(b.name), until: Date.now() + Number(b.left) }); known = true; });
bus.on('rb:note', (m: { k: string; n: number; name: string; left?: number }) => { if (m.k === 'spawn') live.set(Number(m.n), { name: String(m.name), until: Date.now() + (Number(m.left) || 8 * 60000) }); else if (m.k !== 'warn') live.delete(Number(m.n)); });
/** roaming bosses alive now on the monster maps (from the world chat) */
export const bossesNow = (): B[] => { const now = Date.now(); return [...live].filter(([n, v]) => v.until > now && rbMap(n)).map(([n, v]) => ({ n, name: v.name, left: v.until - now })); };
const esc = (t: string) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export function closeBossList() { document.getElementById(ID)?.remove(); }
/** open the list; `pick(n)` = open the map window on map n (undefined = choosing a map is not possible now) */
let openedAt = 0;
export function openBossList(s: GameState, pick?: (n: number) => void) {
  if (document.getElementById(ID)) { if (Date.now() - openedAt > 400) closeBossList(); return; }   // (the same tap's late events must not close it again)
  openedAt = Date.now();
  const p = document.createElement('div'); p.id = ID;
  p.style.cssText = 'position:fixed;inset:0;z-index:32;display:grid;place-items:center;background:rgba(6,4,10,.6);font-family:system-ui,sans-serif;color:#f3e6c4;padding:10px';
  p.addEventListener('click', e => { if (e.target === p && Date.now() - openedAt > 400) closeBossList(); });
  document.body.append(p);
  const all = !!(s as unknown as { tdUnlockAll?: boolean }).tdUnlockAll;
  const draw = (loading: boolean, failed = false) => {
    if (!p.isConnected) return;
    const list = cache.list.filter(b => rbMap(b.n)).sort((a, b) => a.n - b.n);
    const rows = list.map(b => {
      const hv = b.n === HEAVEN, st = hv ? { level: 0, req: HEAVEN_REQ } : STAGES[b.n - 1], can = all || s.level >= st.req, min = Math.max(1, Math.ceil(b.left / 60000));
      return `<button data-n="${b.n}" ${can && pick ? '' : 'disabled'} style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:9px 12px;border-radius:10px;border:1px solid ${can ? '#a8442a' : '#4a3a30'};background:${can ? 'linear-gradient(180deg,#4a1a10,#2a0c08)' : '#1a1410'};color:inherit;font:inherit;cursor:${can && pick ? 'pointer' : 'default'};opacity:${can ? 1 : 0.6}">
        <span style="font-size:22px">👹</span>
        <span style="flex:1;min-width:0"><b style="display:block;font-size:14px;color:#ffd0a0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(tr(b.name))}</b>
        <span style="font-size:12px;opacity:.85">${hv ? `🪽 ${tr('สวรรค์ที่ล่มสลาย')} • Lv${HEAVEN_REQ}+` : `${tr('แผนที่')} ${b.n} • ${tr('มอน')} Lv${st.level}`} • ${tr('อีก')} ~${min} ${tr('นาที')}</span></span>
        <span style="font-size:12px;font-weight:800;color:${can ? '#ffe08a' : '#a89070'};white-space:nowrap">${can ? (pick ? tr('เลือกแผนที่ ›') : '') : `🔒 Lv${st.req}`}</span></button>`;
    }).join('');
    const body = loading && !list.length ? `<div style="opacity:.7;padding:10px 0">${tr('กำลังโหลด…')}</div>`
      : failed && !list.length ? `<div style="opacity:.7;padding:10px 0">${tr('ต่อเซิร์ฟไม่ได้ — ลองใหม่อีกครั้ง')}</div>`
      : list.length ? rows : `<div style="opacity:.75;padding:10px 0;line-height:1.5">${tr('ตอนนี้ยังไม่มีบอสเร่ร่อน')}<br>${tr('บอสสุ่มโผล่ตามแผนที่ — มีประกาศในแชตโลก')}</div>`;
    p.innerHTML = `<div style="width:min(440px,94vw);max-height:86vh;overflow:auto;display:grid;gap:7px;padding:12px;border-radius:16px;border:2px solid #b0502a;background:linear-gradient(180deg,#2a120a,#140806);box-shadow:0 0 30px rgba(255,90,40,.25)">
      <div style="display:flex;align-items:center;gap:8px"><b style="font-size:16px;color:#ffb08a">👹 ${tr('บอสเร่ร่อนตอนนี้')}</b>
        <button class="x" style="margin-left:auto;border:0;background:#4a2a20;color:#fff;font:700 14px system-ui;width:30px;height:30px;border-radius:10px;cursor:pointer">✕</button></div>
      ${body}
      <div style="font-size:11px;opacity:.65;line-height:1.45">${tr('เข้าแผนที่แล้วต้องเดินหาบอสเอง • ตีด้วยกันได้หลายคน ทุกคนที่ช่วยตีได้รางวัล')}</div></div>`;
    (p.querySelector('.x') as HTMLElement).onclick = closeBossList;
    p.querySelectorAll<HTMLButtonElement>('button[data-n]').forEach(b => b.onclick = () => { if (b.disabled || !pick) return; closeBossList(); pick(Number(b.dataset.n)); });
  };
  if (known) { cache = { at: Date.now(), list: bossesNow() }; draw(false); return; }   // (known from the world chat: no request)
  draw(true);
  if (Date.now() - cache.at < 20000) { draw(false); return; }
  fetch(SERVER + '/bosses').then(r => r.json()).then((j: { list?: B[] }) => { cache = { at: Date.now(), list: j.list ?? [] }; draw(false); }).catch(() => draw(false, true));
}
