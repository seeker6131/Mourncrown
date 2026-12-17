// 🎄 The Christmas tree event's window at the village elder (director 13 Dec): give the trees, see the whole server's ladder
// (x1.2 → x2.2) and the top givers. Numbers from systems/xmasTree.ts — the same the server uses; the drop chance is never shown.
import { tr } from '../core/i18n';
import { callServer, refused } from '../net/client';
import { countItem } from '../systems/inventory';
import { XMAS, XMAS_ITEM, XMAS_STEPS, XMAS_UNTIL, xmasOpen, xmasPct, xmasStep } from '../systems/xmasTree';
import { sfx } from '../audio/sfx';
import { bus, EV, S } from '../core/events';
import { iconUrl } from '../core/gameRef';

interface XInfo { live: boolean; end: number; total: number; pct: number; given: number; top: { name: string; n: number }[] }
let info: XInfo | null = null, at = 0, busy = false;
/** the server's count, asked now and then (the HUD sign shows it; the EXP shown on screen follows it) */
export function xmasFetch(then?: () => void, force = false) {
  if (busy || !xmasOpen() || (!force && Date.now() - at < 60000)) return;
  busy = true;
  void callServer('xmasInfo', {}).then(r => {
    busy = false; at = Date.now(); if (!r || refused(r as never)) return;
    info = r as XInfo; XMAS.total = info.total; then?.();
  });
}
const mult = (pct: number) => `x${(1 + pct / 100).toFixed(1)}`;
const left = () => { const l = Math.max(0, XMAS_UNTIL - Date.now()), h = Math.floor(l / 3600000); return h >= 24 ? `${Math.floor(h / 24)} ${tr('วัน')} ${h % 24} ${tr('ชม.')}` : `${h} ${tr('ชม.')} ${Math.floor(l / 60000) % 60} ${tr('นาที')}`; };

/** the elder's window; `talk` = the elder's usual words (forms, class) */
export function xmasOpenDom(talk: () => void) {
  document.getElementById('mc-xmas')?.remove();
  const o = document.createElement('div'); o.id = 'mc-xmas';
  o.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font:600 13px system-ui;padding:8px';
  const b = document.createElement('div');
  b.style.cssText = 'background:linear-gradient(180deg,#1a3a22,#0c1a10);border:2px solid #e8c45a;border-radius:14px;padding:10px 12px;width:min(390px,96vw);max-height:94vh;overflow-y:auto;color:#fff6e0';
  o.onclick = e => { if (e.target === o) o.remove(); };
  o.appendChild(b); document.body.appendChild(o);
  const draw = () => {
    if (!o.isConnected) return;
    const have = countItem(S(), XMAS_ITEM), total = info?.total ?? XMAS.total, step = xmasStep(total), next = XMAS_STEPS[step + 1];
    const prev = step >= 0 ? XMAS_STEPS[step].at : 0, frac = next ? Math.min(1, (total - prev) / (next.at - prev)) : 1;
    b.innerHTML = `<div style="display:flex;align-items:center;gap:8px"><img src="${iconUrl('xmas_tree')}" style="width:40px;height:40px;image-rendering:pixelated">
      <div><div style="font:800 15px system-ui;color:#ffe27a">🎄 ${tr('ต้นคริสต์มาสของผู้เฒ่า')}</div><div style="opacity:.8;font:500 11px system-ui">${tr('เหลือ')} ${left()}</div></div></div>
      <div style="margin:8px 0 4px;font:500 12px system-ui;line-height:1.45">${tr('ฟาร์มมอนทุกแมพ เก็บต้นคริสต์มาส แล้วนำมาบริจาคที่นี่ — ได้ EXP ทันที และยิ่งทั้งเซิร์ฟบริจาคมาก EXP ทั้งเซิร์ฟยิ่งสูง')}</div>
      <div style="margin:6px 0 2px">${tr('ทั้งเซิร์ฟบริจาคแล้ว')} <b style="color:#ffe27a">${total.toLocaleString()}</b> ${tr('ต้น')} • ${tr('ตอนนี้')} <b style="color:#9affb0">EXP ${mult(xmasPct(total))}</b></div>
      <div style="height:10px;border-radius:6px;background:#0a120c;border:1px solid #4a6a40;overflow:hidden"><div style="height:100%;width:${Math.round(frac * 100)}%;background:linear-gradient(90deg,#3ac46a,#ffe27a)"></div></div>
      <div style="display:flex;justify-content:space-between;margin:4px 0 8px;font:600 10.5px system-ui">${XMAS_STEPS.map((s2, i) => `<span style="color:${i <= step ? '#9affb0' : '#a8a088'}">${i <= step ? '✔' : ''}${mult(s2.pct)}<br><span style="opacity:.75">${s2.at.toLocaleString()}</span></span>`).join('')}</div>
      <div style="margin:4px 0">${tr('คุณมี')} <b>${have.toLocaleString()}</b> ${tr('ต้น')} • ${tr('บริจาคแล้ว')} <b>${(info?.given ?? 0).toLocaleString()}</b> ${tr('ต้น')}</div>`;
    const mk = (label: string, n: number, bg: string) => {
      const q = document.createElement('button'); q.textContent = label; q.disabled = have < 1 || n < 1;
      q.style.cssText = `display:block;width:100%;margin:5px 0;padding:9px 10px;border-radius:10px;border:1px solid #e8c45a;background:${q.disabled ? '#1a1a14' : bg};color:#fff6e0;font:700 13px system-ui;cursor:pointer`;
      q.onclick = () => {
        q.disabled = true;
        void callServer('xmasGive', { n }).then(r0 => {
          const r = r0 as { refused?: string; n?: number; exp?: number; levels?: number; given?: number; total?: number };
          if (!r || r.refused) { sfx.error(); bus.emit(EV.TOAST, tr(r?.refused === 'closed' ? 'กิจกรรมจบแล้ว' : r?.refused === 'none' ? 'ไม่มีต้นคริสต์มาส' : 'ทำไม่ได้ตอนนี้'), '#ff8a6a'); draw(); return; }
          sfx.levelUp(); bus.emit(EV.TOAST, `🎄 ${tr('บริจาคต้นคริสต์มาส')} ×${r.n} — ⭐ EXP +${(r.exp ?? 0).toLocaleString()}${r.levels ? ` (+${r.levels} ${tr('เลเวล')})` : ''}`, '#9affb0');
          if (info) { info.given = r.given ?? info.given; info.total = r.total ?? info.total; } XMAS.total = r.total ?? XMAS.total;
          bus.emit(EV.STATE_CHANGED); draw();
        });
      };
      b.appendChild(q);
    };
    mk(`🎄 ${tr('บริจาคทั้งหมด')} (${have.toLocaleString()})`, have, 'linear-gradient(135deg,#2a7a3a,#123a1a)');
    if (have > 10) mk(`🎄 ${tr('บริจาค 10 ต้น')}`, 10, 'linear-gradient(135deg,#3a5a2a,#1a2a12)');
    if (info?.top?.length) { const t = document.createElement('div'); t.style.cssText = 'margin-top:6px;font:500 11.5px system-ui;opacity:.9'; t.innerHTML = `🏆 ${tr('บริจาคมากสุด')}: ` + info.top.map((x, i) => `${i + 1}. ${x.name.replace(/[<>&]/g, '')} (${x.n.toLocaleString()})`).join(' • '); b.appendChild(t); }
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;margin-top:8px';
    const talkB = document.createElement('button'); talkB.textContent = `💬 ${tr('คุยกับผู้เฒ่า')}`;
    const x = document.createElement('button'); x.textContent = tr('ปิดหน้าต่าง');
    for (const q of [talkB, x]) q.style.cssText = 'flex:1;padding:6px 10px;border-radius:9px;border:1px solid #6a7a50;background:#16200f;color:#fff6e0;font:700 12px system-ui;cursor:pointer';
    talkB.onclick = () => { o.remove(); talk(); }; x.onclick = () => o.remove();
    row.append(talkB, x); b.appendChild(row);
  };
  draw(); xmasFetch(draw, true);
}
