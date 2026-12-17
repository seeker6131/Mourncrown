// 🌋 The world boss event's window (director 26 Nov): the board (rank, total damage), what every rank / goal gives, the
// boss's HP and the time left — and the button to go fight. The HUD button beside the skin chest opens it; the board comes
// from the boss's room on the server (/wboss) every 20 s while the event is shown.
import { bus, EV, runtime } from '../core/events';
import { wbBoard } from '../net/cloud';
import { isOnline } from '../net/client';
import { WB_TOP, type WbTop } from '../systems/worldBoss';
import { WING_BY_ID } from '../data/wings';
import { MOUNTS } from '../data/mounts';
import wConq from '../assets/wb/x_conq.png';
import wVeil from '../assets/wb/s_veil.png';
import wBone from '../assets/wb/s_bone.png';
import pl6 from '../assets/plates/plate6.png';
import pl7 from '../assets/plates/plate7.png';
import pl8 from '../assets/plates/plate8.png';
import { WB_BANDS, WB_EV_FIRST, WB_RANKS, WB_MILES, WB_KILL, WB_LAST, WB_MIN, WBD_RANKS, WBD_KILL, WBD_LAST, isDaily, fmtDmg, type WbEv, type WbReward } from '../systems/worldBoss';
import type { Gift } from '../systems/mail';
import { itemDef } from '../data/items';
import { iconUrl } from '../core/gameRef';
import { SPECIAL_TITLES } from '../data/achievements';
import { tr } from '../core/i18n';
import { sfx } from '../audio/sfx';
import bossUrl from '../assets/td/bs7_idle.webp?url';

export interface WbState { ev: WbEv | null; max: number; sum: number; done: { at: number; killed: boolean; last: string } | null; n: number; hitters: number; top: [string, number, number][]; bands: [string, number, number][][]; me: { rank: number; band: number; orank: number; d: number } | null; skew: number; at: number }
export const wb: WbState = { ev: WB_EV_FIRST, max: WB_EV_FIRST.hp, sum: 0, done: null, n: 0, hitters: 0, top: [], bands: [[], [], []], me: null, skew: 0, at: 0 };
const now = () => Date.now() + wb.skew;
/** the event's button / portal show from now until it ends (and the day after an early end, for the results) */
export const wbShown = () => !!wb.ev && now() < (wb.done ? Math.min(wb.ev.to, wb.done.at + 3 * 3600000) : wb.ev.to);
/** the boss can be fought now */
export const wbLive = () => !!wb.ev && !wb.done && now() >= wb.ev.from && now() < wb.ev.to && wb.sum < wb.max;
export const wbHpLeft = () => Math.max(0, wb.max - wb.sum);
let busy = false;
export async function refreshWb() {
  if (busy || !isOnline()) return; busy = true;
  try {
    const r = await wbBoard() as (Partial<WbState> & { now?: number }) | null; if (!r) return;
    const was = JSON.stringify([wb.ev, wb.done]);
    wb.ev = r.ev ?? null; wb.max = Number(r.max) || 0; wb.sum = Number(r.sum) || 0; wb.done = r.done ?? null; wb.n = Number(r.n) || 0; wb.hitters = Number(r.hitters) || 0;
    wb.top = (r.top ?? []) as WbState['top']; wb.bands = (r.bands ?? [[], [], []]) as WbState['bands']; wb.me = r.me ?? null; wb.skew = (Number(r.now) || Date.now()) - Date.now(); wb.at = Date.now();
    if (JSON.stringify([wb.ev, wb.done]) !== was) bus.emit('wb:ev');
    bus.emit('wb:state');
  } finally { busy = false; }
}
/** "2 วัน 4 ชม." / "3:12:05" until the end (or the start) */
export function wbLeft(short = false) {
  if (!wb.ev) return '';
  const t = now(), to = t < wb.ev.from ? wb.ev.from : wb.ev.to, ms = Math.max(0, to - t), d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
  const txt = d > 0 ? `${d} ${tr('วัน')} ${h} ${tr('ชม.')}${short ? '' : ` ${m} ${tr('นาที')}`}` : `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return t < wb.ev.from ? `${tr('เริ่มใน')} ${txt}` : txt;
}

function css() {
  if (document.getElementById('mc-wb-css')) return;
  const st = document.createElement('style'); st.id = 'mc-wb-css';
  st.textContent = `
#mc-wb{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(circle at 50% 25%,rgba(90,20,40,.88),rgba(8,2,6,.95));font-family:system-ui,sans-serif;color:#ffeede}
#mc-wb .box{width:min(700px,92vw);max-height:92vh;overflow:auto;padding:6px 10px 8px;background:linear-gradient(180deg,#2a0f18,#12060a);border:2px solid #e0603a;border-radius:16px;box-shadow:0 0 0 2px #4a1420 inset,0 0 60px rgba(255,80,40,.35);display:grid;gap:6px}
#mc-wb .hd{display:flex;align-items:center;gap:8px}
#mc-wb .boss{width:58px;height:58px;flex:none;background-repeat:no-repeat;image-rendering:pixelated;filter:drop-shadow(0 0 8px rgba(190,90,255,.7))}
#mc-wb .ttl{font:900 15px system-ui;background:linear-gradient(90deg,#ffe0a0,#ff7a4a,#d080ff);-webkit-background-clip:text;color:transparent}
#mc-wb .sub{font:700 10.5px system-ui;color:#e8c8b8}
#mc-wb .cd{font:800 10.5px system-ui;color:#ffd8a0;background:rgba(0,0,0,.4);border:1px solid #8a3a2a;border-radius:999px;padding:3px 9px;white-space:nowrap}
#mc-wb .x{border:0;background:#4a2030;color:#fff;font:700 14px system-ui;width:28px;height:28px;border-radius:10px;cursor:pointer;margin-left:auto}
#mc-wb .hp{position:relative;height:16px;border-radius:8px;background:#1a0608;border:1px solid #7a2a2a;overflow:hidden}
#mc-wb .hp b{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#8a1020,#ff4a3a,#ffb04a);box-shadow:0 0 12px #ff4a3a}
#mc-wb .hp span{position:absolute;inset:0;display:grid;place-items:center;font:800 10px system-ui;color:#fff;text-shadow:0 1px 2px #000}
#mc-wb .tabs{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
#mc-wb .tb{border:0;border-radius:9px;padding:5px 4px;font:800 12px system-ui;background:#3a1a24;color:#e0c0c0;cursor:pointer}
#mc-wb .tb.on{background:linear-gradient(180deg,#c0502a,#7a2a10);color:#fff;box-shadow:0 0 12px rgba(255,120,60,.5)}
#mc-wb .bd{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
#mc-wb .bc{border:1px solid #5a2a2a;border-radius:8px;padding:4px 2px;font:800 10.5px system-ui;background:#200a10;color:#e0c0c0;cursor:pointer}
#mc-wb .bc.on{border-color:#ffb04a;background:#5a2010;color:#fff}
#mc-wb table{width:100%;border-collapse:collapse;font:700 11px system-ui}
#mc-wb td{padding:3px 6px;border-bottom:1px solid rgba(255,255,255,.06)}
#mc-wb tr.me td{background:rgba(255,200,80,.16);color:#ffe7a0}
#mc-wb tr.r1 td{color:#ffd84a;font-weight:900} #mc-wb tr.r2 td{color:#e0e8ff} #mc-wb tr.r3 td{color:#ffb88a}
#mc-wb .rw{display:grid;grid-template-columns:96px 1fr;gap:6px;align-items:center;background:rgba(0,0,0,.28);border-radius:9px;padding:5px 7px}
#mc-wb .rw .k{font:900 11px system-ui;color:#ffd8a0}
#mc-wb .gift{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font:700 10.5px system-ui}
#mc-wb .gift i{display:inline-flex;align-items:center;gap:2px;background:rgba(255,255,255,.06);border-radius:6px;padding:1px 5px;font-style:normal}
#mc-wb .gift img{width:16px;height:16px;image-rendering:pixelated}
#mc-wb .tt{color:#ff9cff;font-weight:900}
#mc-wb .sl{color:#ffb84a;font-weight:900;text-shadow:0 0 6px #ff7a1a}
#mc-wb .ok{color:#9fffb0}
#mc-wb .gift i.big{background:rgba(255,200,80,.12);border:1px solid #8a5a2a;padding:2px 6px;font-weight:900}
#mc-wb .gift i.big img{width:auto;height:auto;max-height:30px}
#mc-wb .lt{background:linear-gradient(90deg,#ff6a6a,#ffd84a,#6aff9a,#6ab8ff,#c08aff);-webkit-background-clip:text;color:transparent}
#mc-wb .rw.top{grid-template-columns:96px 1fr;border:1px solid #c0802a;background:linear-gradient(90deg,rgba(90,40,10,.55),rgba(0,0,0,.3))}
#mc-wb .rw.top1{border-color:#ffd84a;box-shadow:0 0 14px rgba(255,200,80,.35)}
#mc-wb .dim{font:600 10px system-ui;color:#b89a90}
#mc-wb .go{border:0;border-radius:12px;padding:9px;font:900 14px system-ui;color:#fff;background:linear-gradient(180deg,#e0502a,#8a1a10);box-shadow:0 0 18px rgba(255,90,40,.55);cursor:pointer;animation:mcWbP 1.2s ease-in-out infinite}
#mc-wb .go:disabled{filter:grayscale(1);opacity:.6;animation:none;cursor:default}
@keyframes mcWbP{50%{box-shadow:0 0 30px rgba(255,140,60,.9)}}
@media (max-height:440px){#mc-wb .box{padding:4px 8px 6px;gap:4px}#mc-wb .boss{width:44px;height:44px}}`;
  document.head.appendChild(st);
}
const giftHtml = (g: Gift, r?: WbReward) => {
  const items = (g.items ?? []).map(it => { const d = itemDef(it.id); return `<i><img src="${iconUrl(d.icon)}" alt="">${tr(d.name)} ×${it.qty}</i>`; }).join('');
  return `<div class="gift">${r?.title ? `<span class="tt">🏷 ${tr(SPECIAL_TITLES[r.title] ?? '')}</span>` : ''}${r?.sl ? `<span class="sl">🌟 ${tr('อุปกรณ์ SL ตามอาชีพ')} ×${r.sl}</span>` : ''}${items}${g.gold ? `<i>💰${g.gold.toLocaleString()}</i>` : ''}</div>`;
};
const WING_IMG: Record<string, string> = { x_conq: wConq, s_veil: wVeil, s_bone: wBone }, PLATE_IMG: Record<string, string> = { wb1: pl6, wb2: pl7, wb3: pl8 };
/** 👑 a grand prize row: the wing, the plate, the rocket, diamonds — pictures first */
const topHtml = (r: WbTop) => {
  const w = r.wing ? WING_BY_ID[r.wing] : null, m = r.mount ? MOUNTS[r.mount as keyof typeof MOUNTS] : null;
  const pics = `${w ? `<i class="big"><img src="${WING_IMG[w.id]}" style="width:44px;height:auto">🪽 ${tr(w.name)} <b class="${w.tier === 'X' ? 'lt' : 'sl'}">${w.tier === 'X' ? 'Limited' : 'SL'}</b></i>` : ''}${r.plate ? `<i class="big"><img src="${PLATE_IMG[r.plate]}" style="width:60px;height:auto">🏷 ${tr('ป้ายชื่ออลังการ')}</i>` : ''}${m ? `<i class="big">🚀 ${tr(m.name)}</i>` : ''}${r.gift.diamonds ? `<i class="big">💎 ${r.gift.diamonds}</i>` : ''}${r.sl && !r.plate ? `<span class="sl">🎁 ${tr('กล่องสุ่ม SL')} ×${r.sl}</span>` : ''}`;
  return `<div class="gift">${pics}</div>` + giftHtml({ ...r.gift, diamonds: 0 }, r.plate ? { ...r, sl: 0 } : { ...r, sl: 0 }) + (r.plate && r.sl ? `<div class="gift"><span class="sl">🎁 ${tr('กล่องสุ่ม SL')} ×${r.sl}</span></div>` : '');
};
let tab: 'rank' | 'gift' = 'rank', timer = 0, board = -1;   // (board: -1 = the whole server, else a level band)
export function openWorldBoss() {
  css(); tab = 'rank'; board = wb.me ? wb.me.band : bandOfMe(); render(); void refreshWb().then(() => { if (document.getElementById('mc-wb')) render(); });
}
function render() {
  document.getElementById('mc-wb')?.remove(); clearInterval(timer);
  const w = document.createElement('div'); w.id = 'mc-wb'; w.setAttribute('data-notr-skip', '');
  const left = wbHpLeft(), pct = wb.max ? left / wb.max * 100 : 0, me = wb.me, myName = String((runtime.state as { name?: string } | null)?.name ?? '');
  const status = wb.done ? (wb.done.killed ? `👑 ${tr('ราชันย์ล้มแล้ว!')} ${wb.done.last ? `${tr('ปิดฉากโดย')} ${wb.done.last}` : ''}` : `⌛ ${tr('อีเวนต์จบแล้ว')}`) : '';
  let body = ''; const dly = !!wb.ev && isDaily(wb.ev.id);
  if (tab === 'rank') {
    const list = board < 0 ? wb.top : wb.bands[board] ?? [], mineHere = !!me && (board < 0 || board === me.band), myRank = me ? (board < 0 ? me.orank : me.rank) : 0;
    const rows = list.map(([n, d, lv], i) => `<tr class="${i < 3 ? 'r' + (i + 1) : ''}${mineHere && myRank === i + 1 ? ' me' : ''}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td data-notr>${esc(n)}</td><td class="dim">Lv${lv || '?'}</td><td style="text-align:right">${fmtDmg(d)}</td></tr>`).join('');
    const chips = `<div class="bd"><button class="bc${board < 0 ? ' on' : ''}" data-b="-1">🌐 ${tr('ทั้งเซิร์ฟ')}</button>${WB_BANDS.map((b, i) => `<button class="bc${board === i ? ' on' : ''}" data-b="${i}">🏆 ${b.label}${me?.band === i ? ' ★' : ''}</button>`).join('')}</div>`;
    body = `${chips}<div class="dim">${board < 0 ? (dly ? `🌐 ${tr('ตารางทั้งเซิร์ฟ (ดูเฉยๆ) — รางวัลบอสประจำวันแจกตามตารางช่วงเลเวล')}` : `👑 ${tr('ตารางทั้งเซิร์ฟ — อันดับ 1-30 ได้รางวัลใหญ่ (ปีก ฉายา ป้าย จรวด เพชร) เพิ่มจากรางวัลตารางช่วงเลเวล')}`) : `🏆 ${tr('ตารางนี้ได้รางวัลจริง — ช่วงเลเวลนับจากเลเวลตอนตีครั้งล่าสุด')}`} • ⚔ ${tr('ผู้ร่วมตี')} ${wb.hitters.toLocaleString()} ${tr('คน')} • ${tr('ในห้องบอสตอนนี้')} ${wb.n} ${tr('คน')}</div>
      ${me ? `<div class="rw"><span class="k">${tr('อันดับของคุณ')}</span><span><b style="font-size:15px;color:#ffe7a0">#${me.rank}</b> ${tr('ในตาราง')} ${WB_BANDS[me.band]?.label ?? ''} • ${tr('ทั้งเซิร์ฟ')} #${me.orank} • ${tr('ดาเมจรวม')} <b>${fmtDmg(me.d)}</b>${me.d < WB_MIN ? ` <span class="dim">(${tr('ตีให้ถึง')} ${fmtDmg(WB_MIN)} ${tr('เพื่อรับรางวัลอันดับ')})</span>` : ''}</span></div>` : `<div class="dim">${tr('คุณยังไม่ได้ตีบอส — เข้าไปตีเลย!')}</div>`}
      <table>${rows || `<tr><td class="dim">${tr('ยังไม่มีใครตี — เป็นคนแรกสิ!')}</td></tr>`}</table>`;
  } else {
    const myD = me?.d ?? 0;
    body = dly ? `<div class="dim">🌅 ${tr('บอสโลกประจำวัน — ทุกวัน 20:00-00:00 • แต่ละตารางช่วงเลเวล (Lv1-29 / Lv30-59 / Lv60+) ได้รางวัลแยกกัน • ส่งเข้าจดหมายเมื่อจบ')}</div>
      ${WBD_RANKS.map(x => `<div class="rw"><span class="k">🏆 ${tr(x.r.label)}</span>${giftHtml(x.r.gift, x.r)}</div>`).join('')}
      <div class="rw"><span class="k">👑 ${tr(WBD_KILL.label)}</span>${giftHtml(WBD_KILL.gift)}</div>
      <div class="rw"><span class="k">⚔ ${tr(WBD_LAST.label)}</span>${giftHtml(WBD_LAST.gift, WBD_LAST)}</div>` : `<div class="dim">👑 ${tr('รางวัลใหญ่ตามอันดับทั้งเซิร์ฟ (ปีก ป้าย ฉายา ไม่ซ้ำใคร ได้จากที่นี่เท่านั้น)')}</div>
      ${WB_TOP.map((x, i) => `<div class="rw top${i === 0 ? ' top1' : ''}"><span class="k">${['🥇', '🥈', '🥉'][i] ?? '👑'} ${tr(x.r.label)}</span><div>${topHtml(x.r)}</div></div>`).join('')}
      <div class="dim" style="margin-top:4px">🏆 ${tr('แต่ละตารางช่วงเลเวล (Lv1-29 / Lv30-59 / Lv60+) ได้รางวัลชุดนี้แยกกัน • อันดับตามดาเมจรวมตลอดอีเวนต์ • ส่งเข้าจดหมายทันทีเมื่อจบ')}</div>
      ${WB_RANKS.map(x => `<div class="rw"><span class="k">🏆 ${tr(x.r.label)}</span>${giftHtml(x.r.gift, x.r)}</div>`).join('')}
      <div class="rw"><span class="k">👑 ${tr(WB_KILL.label)}</span>${giftHtml(WB_KILL.gift)}</div>
      <div class="rw"><span class="k">⚔ ${tr(WB_LAST.label)}</span>${giftHtml(WB_LAST.gift, WB_LAST)}</div>
      <div class="dim" style="margin-top:4px">🎯 ${tr('เป้าดาเมจส่วนตัว — ตีถึงเมื่อไหร่ ได้ทันที (ส่งเข้าจดหมาย)')}</div>
      ${WB_MILES.map(m => `<div class="rw"><span class="k">${myD >= m.dmg ? '<span class="ok">✔</span> ' : ''}${fmtDmg(m.dmg)}</span>${giftHtml(m.gift)}</div>`).join('')}`;
  }
  w.innerHTML = `<div class="box">
    <div class="hd"><div class="boss" style="background-image:url(${bossUrl});background-size:${58 * 8}px 58px;background-position:0 0"></div>
      <div style="flex:1;min-width:0"><div class="ttl">${dly ? '🌅' : '🌋'} ${tr(dly ? 'บอสโลกประจำวัน' : 'บอสโลก')} — ${tr('ราชันย์มงกุฎไว้ทุกข์')}</div><div class="sub">${status || tr(dly ? 'บอสตัวเดียวทั้งเซิร์ฟ ทุกวัน 20:00-00:00 มาตีพร้อมกัน!' : 'บอสตัวเดียวทั้งเซิร์ฟ เปิดตลอดอีเวนต์ ใครว่างก็เข้าไปตี!')}</div></div>
      <span class="cd">⏳ <span class="left">${wbLeft()}</span></span><button class="x">✕</button></div>
    <div class="hp"><b style="width:${pct.toFixed(3)}%"></b><span>${Math.round(left).toLocaleString()} / ${Math.round(wb.max).toLocaleString()} (${pct.toFixed(2)}%)</span></div>
    <div class="tabs"><button class="tb${tab === 'rank' ? ' on' : ''}" data-t="rank">🏆 ${tr('อันดับ')}</button><button class="tb${tab === 'gift' ? ' on' : ''}" data-t="gift">🎁 ${tr('รางวัล')}</button></div>
    ${body}
    <button class="go" ${wbLive() ? '' : 'disabled'}>⚔ ${wbLive() ? tr('ไปตีบอสโลก!') : wb.done ? tr('อีเวนต์จบแล้ว') : tr('ยังไม่เปิด')}</button></div>`;
  document.body.appendChild(w);
  const close = () => { w.remove(); clearInterval(timer); };
  w.querySelector<HTMLButtonElement>('.x')!.onclick = () => { sfx.click(); close(); };
  w.addEventListener('pointerdown', e => { if (e.target === w) close(); });
  w.querySelectorAll<HTMLButtonElement>('.tb').forEach(b => b.onclick = () => { sfx.click(); tab = b.dataset.t as typeof tab; render(); });
  w.querySelectorAll<HTMLButtonElement>('.bc').forEach(b => b.onclick = () => { sfx.click(); board = Number(b.dataset.b); render(); });
  w.querySelector<HTMLButtonElement>('.go')!.onclick = () => { if (!wbLive()) return; sfx.click(); close(); bus.emit('td:wboss'); };
  const lf = w.querySelector('.left')!;
  timer = window.setInterval(() => { if (!document.body.contains(w)) { clearInterval(timer); return; } lf.textContent = wbLeft(); }, 1000);
}
const bandOfMe = () => { const lv = Number(runtime.state?.level) || 1; return Math.max(0, WB_BANDS.findIndex(b => lv >= b.lo && lv <= b.hi)); };
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
/** 🌋 the world boss fell: a big banner on every screen (director: the last hit should be seen by everyone) */
function killBanner(m: { name?: string }) {
  if (!document.getElementById('mc-wbk-css')) {
    const st = document.createElement('style'); st.id = 'mc-wbk-css';
    st.textContent = '@keyframes mcWbkIn{0%{transform:translate(-50%,-30px) scale(.7);opacity:0}12%{transform:translate(-50%,0) scale(1.08);opacity:1}22%{transform:translate(-50%,0) scale(1)}90%{opacity:1}100%{opacity:0}}@keyframes mcWbkRays{to{transform:translate(-50%,-50%) rotate(360deg)}}@keyframes mcWbkGlow{50%{box-shadow:0 0 40px 14px #ff6a3a99,0 0 120px 40px #b05aff66}}';
    document.head.append(st);
  }
  document.getElementById('mc-wbk')?.remove();
  const b = document.createElement('div'); b.id = 'mc-wbk';
  b.style.cssText = 'position:fixed;left:50%;top:64px;z-index:58;pointer-events:none;animation:mcWbkIn 8s ease forwards;transform:translateX(-50%)';
  b.innerHTML = `<div style="position:absolute;left:50%;top:50%;width:460px;height:460px;transform:translate(-50%,-50%);background:repeating-conic-gradient(#ff7a3a33 0 9deg,transparent 9deg 18deg);border-radius:50%;animation:mcWbkRays 6s linear infinite;-webkit-mask:radial-gradient(circle,#000 30%,transparent 70%);mask:radial-gradient(circle,#000 30%,transparent 70%)"></div>
    <div style="position:relative;padding:12px 28px;border-radius:14px;background:linear-gradient(135deg,rgba(70,16,20,.96),rgba(30,8,30,.96));border:2px solid #ffb04a;box-shadow:0 0 24px 6px #ff6a3a88;animation:mcWbkGlow 1.3s ease-in-out infinite;text-align:center;font-family:system-ui,sans-serif">
      <div style="font:800 13px system-ui;color:#ffd8a0">🌋 ${tr('ราชันย์มงกุฎไว้ทุกข์ล้มแล้ว!')}</div>
      <div style="font:900 21px system-ui;color:#fff;text-shadow:0 2px 0 #000">⚔ ${esc(String(m.name ?? ''))} ${tr('ปิดฉากราชันย์!')}</div>
      <div style="font:800 12px system-ui;color:#ff9cff">${tr('รางวัลส่งเข้าจดหมายทุกคนที่ร่วมตีแล้ว')}</div></div>`;
  b.setAttribute('data-notr-skip', '');
  document.body.append(b); sfx.levelUp(); setTimeout(() => b.remove(), 8200);
}
bus.on('wb:kill', killBanner);
/** the event starting / ending: a toast once */
export function wbToast() { if (wbLive()) bus.emit(EV.TOAST, `🌋 ${tr('บอสโลกเปิดแล้ว! ประตูมิติอยู่ทางใต้ของหมู่บ้าน')}`, '#ff9a6a'); }
