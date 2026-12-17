// 🪽 Fallen Heaven channels (director 3 Dec): each channel is its own room (own monsters, own boss). The hero picks one when
// entering (with how many heroes stand in each) and can switch on the map; the choice is kept between visits.
import { HEAVEN_CH, heavenBand, isDivine } from './stages';
import { hvChCount } from '../net/cloud';
import { tr } from '../core/i18n';

export const HV_CH = { n: (() => { try { const v = Number(localStorage.getItem('mc-hvch')); return v >= 1 && v <= HEAVEN_CH ? v : 1; } catch { return 1; } })() };
export function hvSet(n: number) { HV_CH.n = Math.max(1, Math.min(HEAVEN_CH, Math.floor(n) || 1)); try { localStorage.setItem('mc-hvch', String(HV_CH.n)); } catch { /* private window */ } }
/** heroes in each channel of this level's band (null: unknown) */
export const hvCounts = (level: number, map = 0) => isDivine(map) ? hvChCount(1, map) : hvChCount(heavenBand(level) + 1);   // (🌑 a divine map: its own channels, one room each)

/** the channel chooser: tap one → `go(ch)` */
export function hvPick(level: number, go: (ch: number) => void, map = 0) {
  document.getElementById('mc-hvpick')?.remove();
  const w = document.createElement('div'); w.id = 'mc-hvpick';
  w.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:700 13px system-ui';
  const box = document.createElement('div');
  box.style.cssText = 'background:linear-gradient(180deg,#241a4a,#120c26);border:2px solid #9ad0ff;border-radius:14px;padding:12px 14px;min-width:240px;max-width:92vw;color:#e8f4ff;text-align:center';
  box.innerHTML = `<div style="font-size:15px;margin-bottom:4px">${isDivine(map) ? '🌑' : '🪽'} ${tr('เลือก CH')}</div><div style="font:500 11px system-ui;color:#b8c8e8;margin-bottom:8px">${tr('แต่ละ CH มีมอนและบอสของตัวเอง')}</div>`;
  const btns: HTMLButtonElement[] = [];
  for (let c = 1; c <= HEAVEN_CH; c++) {
    const b = document.createElement('button');
    b.style.cssText = `display:flex;justify-content:space-between;gap:16px;width:100%;margin:5px 0;padding:8px 12px;border-radius:10px;border:1px solid ${c === HV_CH.n ? '#ffe07a' : '#5a7ab0'};background:rgba(20,40,80,.9);color:#e8f4ff;font:700 13px system-ui;cursor:pointer`;
    b.innerHTML = `<span>📡 CH ${c}${c === HV_CH.n ? ' ✓' : ''}</span><span class="n" style="color:#9ad0ff">…</span>`;
    b.onclick = () => { w.remove(); hvSet(c); go(c); };
    btns.push(b); box.appendChild(b);
  }
  const x = document.createElement('button'); x.textContent = tr('ยกเลิก');
  x.style.cssText = 'margin-top:6px;padding:5px 16px;border-radius:9px;border:1px solid #6a5a8a;background:#2a2040;color:#d8c8f0;font:700 12px system-ui;cursor:pointer';
  x.onclick = () => w.remove(); box.appendChild(x);
  w.onclick = e => { if (e.target === w) w.remove(); };
  w.appendChild(box); document.body.appendChild(w);
  void hvCounts(level, map).then(n => btns.forEach((b, i) => { const el = b.querySelector('.n'); if (el) el.textContent = n ? `👥 ${n[i] ?? 0} ${tr('คน')}` : '—'; }));
}
