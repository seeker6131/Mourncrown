// 🏛 The all-time boards' window "ทำเนียบตลอดกาล" (director 4 Dec): five boards that never reset — gold, level, combat power,
// divine power, the highest tower floor — the top 20 at most a minute old, my own place, the growth in 24 hours with a red 🔺
// when it jumped far past normal play, and 🚩 to tell the back office. Rules: src/systems/allTime.ts. Menu → 👥 → ทำเนียบ.
import { allTimeBoard, atReport } from '../net/cloud';
import { AT_BOARDS, type AtBoard } from '../systems/allTime';
import { tr } from '../core/i18n';
import { sfx } from '../audio/sfx';

type Row = { name: string; cls?: string; lv?: number; v: number; up?: number; hot?: 1 };
export type AtView = { at: number; has24: boolean; boards: Record<string, Row[]>; mine: Record<string, { rank: number; v: number }> };
const esc = (v: unknown) => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const CLS: Record<string, string> = { sword: '⚔', archer: '🏹', mage: '🔮', cleric: '✚', assassin: '🗡', novice: '🌱' };

function css() {
  if (document.getElementById('mc-at-css')) return;
  const st = document.createElement('style'); st.id = 'mc-at-css';
  st.textContent = `
#mc-at{position:fixed;inset:0;z-index:60;display:flex;justify-content:center;align-items:flex-start;overflow:auto;padding:3vh 0;background:rgba(6,4,2,.82);font-family:system-ui,sans-serif;color:#fff3dc}
#mc-at .box{width:min(620px,94vw);margin:auto 0;padding:8px 10px 10px;background:linear-gradient(180deg,#22180a,#0e0a04);border:2px solid #c8a24a;border-radius:16px;box-shadow:0 0 40px rgba(255,200,80,.22);display:grid;gap:7px}
#mc-at .hd{display:flex;align-items:center;gap:8px}
#mc-at .ttl{font:900 15px system-ui;color:#ffe08a}
#mc-at .cd{font:800 10px system-ui;color:#ffd8a0;background:rgba(0,0,0,.4);border:1px solid #8a6a2a;border-radius:999px;padding:3px 9px;white-space:nowrap}
#mc-at .x{border:0;background:#4a3a20;color:#fff;font:700 14px system-ui;width:28px;height:28px;border-radius:10px;cursor:pointer;margin-left:auto}
#mc-at .tabs{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
#mc-at .tb{border:0;border-radius:9px;padding:6px 2px;font:800 10.5px system-ui;background:#3a2c14;color:#e0d0b0;cursor:pointer}
#mc-at .tb.on{background:linear-gradient(180deg,#c09030,#7a5410);color:#fff;box-shadow:0 0 10px rgba(255,200,80,.45)}
#mc-at table{width:100%;border-collapse:collapse;font:700 11.5px system-ui}
#mc-at td{padding:4px 5px;border-bottom:1px solid rgba(255,255,255,.06);vertical-align:middle}
#mc-at td.n{text-align:right;white-space:nowrap;color:#ffe7a0}
#mc-at td.u{text-align:right;white-space:nowrap;font:700 10px system-ui;color:#9fd89f;width:1%}
#mc-at td.u.hot{color:#ff6b6b;font-weight:900}
#mc-at td.f{width:1%}
#mc-at .rp{border:0;background:none;cursor:pointer;font-size:13px;opacity:.55;padding:0 2px}
#mc-at .rp:hover{opacity:1}
#mc-at tr.r1 td{color:#ffd84a;font-weight:900} #mc-at tr.r2 td{color:#e0e8ff} #mc-at tr.r3 td{color:#ffb88a}
#mc-at tr.hot td:not(.u){background:rgba(255,60,60,.08)}
#mc-at .me{background:rgba(255,200,80,.12);border:1px solid #8a6a2a;border-radius:9px;padding:5px 8px;font:800 11.5px system-ui;color:#ffe7a0}
#mc-at .dim{font:600 10px system-ui;color:#b8a080}
#mc-at .msg{font:800 11px system-ui;color:#ffe08a;min-height:14px}
`;
  document.head.appendChild(st);
}

let tab: AtBoard = 'gold';
export async function openAllTime(pre?: AtView) {   // (pre: given data — the AI's screenshot check)
  css(); document.getElementById('mc-at')?.remove();
  const el = document.createElement('div'); el.id = 'mc-at';
  el.innerHTML = `<div class="box"><div class="hd"><span class="ttl">🏛 ${tr('ทำเนียบตลอดกาล')}</span><button class="x">✕</button></div><div class="dim">${tr('กำลังโหลด…')}</div></div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.addEventListener('pointerdown', e => { if (e.target === el) close(); });
  (el.querySelector('.x') as HTMLElement).onclick = () => { sfx.click(); close(); };
  const v = pre ?? await allTimeBoard() as AtView | null;
  if (!el.isConnected) return;
  let msg = '';
  const draw = () => {
    const b = AT_BOARDS.find(q => q.k === tab)!, rows = v?.boards?.[tab] ?? [], me = v?.mine?.[tab];
    const mins = v ? Math.max(0, Math.round((Date.now() - v.at) / 60000)) : 0;
    const up = (r: Row) => r.hot ? `🔺 +${Number(r.up ?? 0).toLocaleString()}` : r.up && r.up > 0 ? `+${r.up.toLocaleString()}` : '';
    (el.querySelector('.box') as HTMLElement).innerHTML = `
      <div class="hd"><span class="ttl">🏛 ${tr('ทำเนียบตลอดกาล')}</span><span class="cd">⏱ ${mins < 1 ? tr('อัปเดตล่าสุด: เมื่อครู่') : `${tr('อัปเดตล่าสุด')} ${mins} ${tr('นาทีก่อน')}`}</span><button class="x">✕</button></div>
      <div class="tabs">${AT_BOARDS.map(q => `<button class="tb${q.k === tab ? ' on' : ''}" data-k="${q.k}">${esc(tr(q.name))}</button>`).join('')}</div>
      ${v ? `<div class="me">${tr('อันดับของฉัน')}: <b>${me && me.rank ? `#${me.rank}` : tr('ยังไม่ติดอันดับ')}</b>${me && me.rank ? ` • ${Number(me.v).toLocaleString()} ${esc(tr(b.unit))}` : ''}</div>` : ''}
      ${v ? (rows.length ? `<table>${rows.map((r, i) => `<tr class="r${i + 1}${r.hot ? ' hot' : ''}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td>${CLS[r.cls ?? ''] ?? ''} ${esc(r.name)} <span class="dim">Lv${esc(r.lv ?? '?')}</span></td><td class="n">${Number(r.v).toLocaleString()} ${esc(tr(b.unit))}</td><td class="u${r.hot ? ' hot' : ''}">${up(r)}</td><td class="f"><button class="rp" data-r="${i + 1}" title="${esc(tr('แจ้งสงสัย'))}">🚩</button></td></tr>`).join('')}</table>` : `<div class="dim">${tr('ยังไม่มีใครติดอันดับ — เป็นคนแรกเลย!')}</div>`) : `<div class="dim">${tr('ต่อเซิร์ฟไม่ได้ — ดูอันดับได้เมื่อออนไลน์')}</div>`}
      <div class="msg">${esc(msg)}</div>
      <div class="dim">${tr('ไม่มีวันรีเซ็ต • นับจากเซิร์ฟเท่านั้น • ตัวเลขสีเขียว = เพิ่มขึ้นใน 24 ชม.')}${v && !v.has24 ? ` (${tr('เริ่มนับการเติบโตหลังเปิดครบ 24 ชม.')})` : ''}<br>🔺 ${tr('= เพิ่มเร็วผิดปกติ • เห็นอะไรแปลก กด 🚩 แจ้งทีมงาน (ทีมงานตรวจเอง ไม่มีการแบนอัตโนมัติ)')}</div>`;
    (el.querySelector('.x') as HTMLElement).onclick = () => { sfx.click(); close(); };
    el.querySelectorAll<HTMLElement>('.tb').forEach(t => t.onclick = () => { sfx.click(); tab = t.dataset.k as AtBoard; msg = ''; draw(); });
    el.querySelectorAll<HTMLElement>('.rp').forEach(t => t.onclick = async () => {
      sfx.click(); const rank = Number(t.dataset.r), name = rows[rank - 1]?.name ?? '';
      if (!confirm(`${tr('แจ้งทีมงานว่า')} "${name}" ${tr('น่าสงสัย?')}`)) return;
      const r = await atReport(tab, rank);
      msg = r === 'ok' ? tr('✅ ส่งเรื่องถึงทีมงานแล้ว ขอบคุณที่ช่วยดูแลเกม') : r === 'again' ? tr('วันนี้แจ้งคนนี้ไปแล้ว') : r === 'limit' ? tr('วันนี้แจ้งครบ 10 ครั้งแล้ว') : tr('ส่งไม่ได้ (แจ้งตัวเองไม่ได้ / ต่อเซิร์ฟไม่ได้)');
      if (el.isConnected) draw();
    });
  };
  draw();
}
