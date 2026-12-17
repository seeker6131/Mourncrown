// 🏆 The weekly boards' window (director 27 Nov): three boards — monsters hunted, levels gained, team battles won — this
// week's top 10, my own number, the time left, what the top 3 get, and last week's winners. Menu → 🏆 อันดับประจำสัปดาห์.
import { weeklyBoard } from '../net/cloud';
import { openAllTime } from './allTimeDom';
import { runtime } from '../core/events';
import { WK_BOARDS, WK_TITLE_DAYS, wkGift, weekId, weekEnd, wkValue, type WkBoard } from '../systems/weekly';
import { itemDef } from '../data/items';
import { tr } from '../core/i18n';
import { sfx } from '../audio/sfx';
import { showPodium, stopPodium, POD_SPOT, POD_W, POD_TOP, POD_BOT } from '../scenes/PodiumScene';
import type { PLook } from '../systems/podium';

type Row = { name: string; lv?: number; cls?: string; v: number; look?: PLook };
export type View = { w: number; ends: number; boards: Record<string, Row[]>; last: Record<string, Row[]> };
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

function css() {
  if (document.getElementById('mc-wk-css')) return;
  const st = document.createElement('style'); st.id = 'mc-wk-css';
  st.textContent = `
#mc-wk{position:fixed;inset:0;z-index:60;display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:3vh 0;background:rgba(6,4,2,.82);font-family:system-ui,sans-serif;color:#fff3dc}
#mc-wk.pod-on{background:none}
#mc-wk.pod-on .box{background:none}
#mc-wk .pod{position:relative;z-index:-1;aspect-ratio:300/144;width:min(100%,calc(44vh * 300 / 144));margin:0 auto;border-radius:12px;box-shadow:0 0 0 4000px rgba(16,11,5,.94),inset 0 0 0 2px #d9b45a;container-type:inline-size;pointer-events:none}
#mc-wk .pl{position:absolute;transform:translate(-50%,0);text-align:center;white-space:nowrap;background:rgba(10,6,2,.72);border:1px solid #8a6a2a;border-radius:6px;padding:.2cqw 1.1cqw;font:800 2.1cqw system-ui;line-height:1.2;color:#fff3dc;max-width:30cqw;overflow:hidden;text-overflow:ellipsis}
#mc-wk .pl b{display:block;font-size:2.5cqw;color:#ffe08a;overflow:hidden;text-overflow:ellipsis}
#mc-wk .pl.p1{border-color:#ffd84a} #mc-wk .pl.p2 b{color:#e0e8ff} #mc-wk .pl.p3 b{color:#ffb88a}
#mc-wk .box{width:min(620px,94vw);margin:auto 0;padding:8px 10px 10px;background:linear-gradient(180deg,#2a1e0a,#120c04);border:2px solid #d9b45a;border-radius:16px;box-shadow:0 0 40px rgba(255,200,80,.25);display:grid;gap:7px}
#mc-wk .hd{display:flex;align-items:center;gap:8px}
#mc-wk .ttl{font:900 15px system-ui;color:#ffe08a}
#mc-wk .cd{font:800 10.5px system-ui;color:#ffd8a0;background:rgba(0,0,0,.4);border:1px solid #8a6a2a;border-radius:999px;padding:3px 9px;white-space:nowrap}
#mc-wk .at{border:1px solid #c8a24a;background:#3a2a10;color:#ffe08a;font:800 10.5px system-ui;border-radius:999px;padding:4px 9px;cursor:pointer;margin-left:auto;white-space:nowrap}
#mc-wk .at+.x{margin-left:0}
#mc-wk .x{border:0;background:#4a3a20;color:#fff;font:700 14px system-ui;width:28px;height:28px;border-radius:10px;cursor:pointer;margin-left:auto}
#mc-wk .tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
#mc-wk .tb{border:0;border-radius:9px;padding:6px 3px;font:800 11px system-ui;background:#3a2c14;color:#e0d0b0;cursor:pointer}
#mc-wk .tb.on{background:linear-gradient(180deg,#c09030,#7a5410);color:#fff;box-shadow:0 0 10px rgba(255,200,80,.45)}
#mc-wk table{width:100%;border-collapse:collapse;font:700 11.5px system-ui}
#mc-wk td{padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.06)}
#mc-wk td.n{text-align:right;white-space:nowrap;color:#ffe7a0}
#mc-wk tr.r1 td{color:#ffd84a;font-weight:900} #mc-wk tr.r2 td{color:#e0e8ff} #mc-wk tr.r3 td{color:#ffb88a}
#mc-wk .me{background:rgba(255,200,80,.12);border:1px solid #8a6a2a;border-radius:9px;padding:5px 8px;font:800 11.5px system-ui;color:#ffe7a0}
#mc-wk .rw{background:rgba(0,0,0,.3);border-radius:9px;padding:5px 8px;font:700 10.5px system-ui;display:grid;gap:3px}
#mc-wk .dim{font:600 10px system-ui;color:#b8a080}
#mc-wk .tt{color:#ff9cff;font-weight:900}
`;
  document.head.appendChild(st);
}

let tab: WkBoard = 'kills';
export async function openWeekly(pre?: View) {   // (pre: given data — the AI's screenshot check)
  css(); document.getElementById('mc-wk')?.remove();
  const el = document.createElement('div'); el.id = 'mc-wk';
  el.innerHTML = `<div class="box"><div class="hd"><span class="ttl">🏆 ${tr('อันดับประจำสัปดาห์')}</span><button class="x">✕</button></div><div class="dim">${tr('กำลังโหลด…')}</div></div>`;
  document.body.appendChild(el);
  const close = () => { stopPodium(); el.remove(); };
  el.addEventListener('pointerdown', e => { if (e.target === el) close(); });
  (el.querySelector('.x') as HTMLElement).onclick = () => { sfx.click(); close(); };
  const v = pre ?? await weeklyBoard() as View | null;
  if (!el.isConnected) return;
  const draw = () => {
    const s = runtime.state, w = v?.w ?? weekId(Date.now()), ends = v?.ends ?? weekEnd(w), ms = Math.max(0, ends - Date.now());
    const left = `${Math.floor(ms / 864e5)} ${tr('วัน')} ${Math.floor(ms % 864e5 / 36e5)} ${tr('ชม.')}`;
    const b = WK_BOARDS.find(q => q.k === tab)!, rows = v?.boards?.[tab] ?? [], last = v?.last?.[tab] ?? [];
    const mine = s ? wkValue(s, w, tab) : 0;
    const pod = rows.length > 0 && rows.slice(0, 3).some(r => r.look);   // 🏆 the podium: places 1-3 in what they wear (scenes/PodiumScene.ts)
    el.classList.toggle('pod-on', pod);
    const gift = (r: number) => { const g = wkGift(r); return `💰${(g.gold ?? 0).toLocaleString()} ${(g.items ?? []).map(i => `${esc(tr(itemDef(i.id)?.name ?? i.id))} x${i.qty}`).join(' ')}`; };
    (el.querySelector('.box') as HTMLElement).innerHTML = `
      <div class="hd"><span class="ttl">🏆 ${tr('อันดับประจำสัปดาห์')}</span><span class="cd">⏳ ${tr('ปิดอันดับใน')} ${left}</span><button class="at">🏛 ${tr('ทำเนียบตลอดกาล')}</button><button class="x">✕</button></div>
      <div class="tabs">${WK_BOARDS.map(q => `<button class="tb${q.k === tab ? ' on' : ''}" data-k="${q.k}">${esc(tr(q.name))}</button>`).join('')}</div>
      <div class="me">${tr('ของฉันสัปดาห์นี้')}: <b>${mine.toLocaleString()}</b> ${esc(tr(b.unit))}</div>
      ${pod ? `<div class="pod">${rows.slice(0, 3).map((r, i) => { const [x, y] = POD_SPOT[i]; return `<div class="pl p${i + 1}" style="left:${((x + POD_W / 2) / POD_W * 100).toFixed(1)}%;top:${((y + 4 - POD_TOP) / (POD_BOT - POD_TOP) * 100).toFixed(1)}%"><b>${['🥇', '🥈', '🥉'][i]} ${esc(r.name)}</b>Lv${esc(r.lv ?? '?')} · ${Number(r.v).toLocaleString()}</div>`; }).join('')}</div>` : ''}
      ${v ? (rows.length ? `<table>${rows.map((r, i) => pod && i < 3 ? '' : `<tr class="r${i + 1}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td>${esc(r.name)} <span class="dim">Lv${esc(r.lv ?? '?')}</span></td><td class="n">${Number(r.v).toLocaleString()} ${esc(tr(b.unit))}</td></tr>`).join('')}</table>` : `<div class="dim">${tr('ยังไม่มีใครติดอันดับ — เป็นคนแรกเลย!')}</div>`) : `<div class="dim">${tr('ต่อเซิร์ฟไม่ได้ — ดูอันดับได้เมื่อออนไลน์')}</div>`}
      <div class="rw"><div>🎁 ${tr('อันดับ 1-3 ได้ฉายา')} <span class="tt">「${esc(tr(b.tname))}」</span> ${WK_TITLE_DAYS} ${tr('วัน')} + ${tr('ของรางวัลทางจดหมาย')}</div>
        <div>🥇 ${gift(1)}</div><div>🥈 ${gift(2)}</div><div>🥉 ${gift(3)}</div>
        <div class="dim">${tr('นับใหม่ทุกวันจันทร์ 00:00 • นับจากเซิร์ฟเท่านั้น')}</div></div>
      ${last.length ? `<div class="rw"><div>👑 ${tr('ผู้ชนะสัปดาห์ที่แล้ว')}</div><div>${last.map((r, i) => `${['🥇', '🥈', '🥉'][i]} ${esc(r.name)} (${Number(r.v).toLocaleString()})`).join(' • ')}</div></div>` : ''}`;
    (el.querySelector('.x') as HTMLElement).onclick = () => { sfx.click(); close(); };
    (el.querySelector('.at') as HTMLElement).onclick = () => { sfx.click(); close(); void openAllTime(); };
    el.querySelectorAll<HTMLElement>('.tb').forEach(t => t.onclick = () => { sfx.click(); tab = t.dataset.k as WkBoard; draw(); });
    const pe = el.querySelector('.pod') as HTMLElement | null;
    if (pe) showPodium(pe, rows.slice(0, 3).map(r => r.look ?? null)); else stopPodium();
  };
  draw();
}
