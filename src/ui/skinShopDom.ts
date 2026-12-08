// 😈 The LIMITED skin page (director 7 Dec: real money, 199 baht, 3 days, never sold again — "a test room on the buy page: a
// small map with monsters to hit"). Shows the skin moving, the time left, the price; 🧪 try it on map 1 as a top-form hero of
// its class (core/trial.ts — a copy: nothing saved, nothing sent); buy = the bank QR → the slip (ui/topupDom.ts).
import { runtime, bus, EV } from '../core/events';
import { SKIN_BY_ID } from '../data/skins';
import { skinSaleNow, skinSalesNow, ownsSkinId, SKIN_SALES, type SkinSale } from '../systems/skinShop';
import type { ClassId } from '../data/classes';
import { openTopup } from './topupDom';
import { trial } from '../core/trial';
import { sfx } from '../audio/sfx';
import { tr } from '../core/i18n';

const urls = import.meta.glob('../assets/td/sk_*_walk.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const idles = import.meta.glob('../assets/td/sk_*_idle.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const left = (ms: number) => { const h = Math.max(0, Math.floor(ms / 3600000)); return h >= 24 ? `${Math.floor(h / 24)} ${tr('วัน')} ${h % 24} ${tr('ชม.')}` : `${h} ${tr('ชม.')} ${Math.floor(ms / 60000) % 60} ${tr('นาที')}`; };

/** the sale shown now (the admin sees it before it opens, to test) */
export function skinSaleShown(admin = false): SkinSale | null { return skinSaleNow() ?? (admin ? (SKIN_SALES[0] ?? null) : null); }

/** (director 8 Dec: "a button to pick the class — no UI off the screen") one small tab per class; the page opens on your own class */
const CLS: Partial<Record<ClassId, { ic: string; nm: string; line: string; wear: string }>> = {
  sword: { ic: '⚔', nm: 'ดาบ', line: 'สกินสายดาบ ถือดาบคู่ ร่างปีศาจทมิฬ', wear: 'สวมได้เมื่อเล่นสายดาบ' },
  archer: { ic: '🏹', nm: 'ธนู', line: 'สกินสายธนู ร่างปีศาจทมิฬ ยิงแล้วศรแสงพุ่งลงจากฟ้า', wear: 'สวมได้เมื่อเล่นสายธนู' },
  mage: { ic: '🔮', nm: 'เวท', line: 'สกินสายเวท คทาดวงตาปีศาจ ตีแล้วตาปีศาจลืมขึ้น', wear: 'สวมได้เมื่อเล่นสายเวท' },
  cleric: { ic: '🔨', nm: 'ค้อน', line: 'สกินสายค้อน ค้อนหัวกะโหลกปีศาจ ตีแล้วพื้นแตกร้าว', wear: 'สวมได้เมื่อเล่นสายค้อน' },
};

export function openSkinShop(sale0: SkinSale) {
  const s0 = runtime.state; if (!s0) return;
  const list = skinSalesNow().length ? skinSalesNow() : SKIN_SALES.filter(x => x.end === sale0.end);   // (the admin sees them before they open)
  const mine = list.find(x => SKIN_BY_ID[x.skin]?.cls === s0.cls);
  showSale(mine ?? sale0, list);
}

function showSale(sale: SkinSale, list: SkinSale[]) {
  const s = runtime.state, def = SKIN_BY_ID[sale.skin]; if (!s || !def) return;
  const cl = CLS[def.cls] ?? CLS.sword!;
  const tabs = list.length > 1 ? `<div style="display:flex;gap:4px;justify-content:center">${list.map(x => { const d = SKIN_BY_ID[x.skin]; if (!d) return ''; const on = x === sale;
    return `<button class="tab" data-p="${x.pack}" style="flex:1;min-width:0;font:800 12px system-ui;padding:7px 1px;border-radius:9px;overflow:hidden;text-overflow:ellipsis;border:1.5px solid ${on ? '#ff3a6a' : '#4a2040'};background:${on ? 'linear-gradient(180deg,#8a1a4a,#4a0a2a)' : '#1a0a16'};color:${on ? '#fff' : '#c8a8d8'};white-space:nowrap">${CLS[d.cls]?.ic ?? ''} ${tr(CLS[d.cls]?.nm ?? '')}</button>`; }).join('')}</div>` : '';
  document.getElementById('mc-skshop')?.remove();
  const owned = ownsSkinId(trial.real ?? s, sale.skin), walk = urls[`../assets/td/${def.id}_walk.webp`] ?? idles[`../assets/td/${def.id}_idle.webp`];
  const w = document.createElement('div'); w.id = 'mc-skshop';
  w.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,rgba(120,10,50,.55),rgba(4,2,8,.92) 70%);font-family:system-ui,sans-serif;overflow:auto;padding:10px 0';
  w.innerHTML = `<div style="position:relative;box-sizing:border-box;width:min(400px,94vw);padding:16px;background:linear-gradient(180deg,#1a0812,#0c0610);border:2px solid #d01a5a;border-radius:14px;box-shadow:0 0 50px rgba(208,26,90,.55),inset 0 0 30px rgba(176,48,255,.18);color:#f6e6ff;display:grid;gap:10px;text-align:center">
    <button class="x" aria-label="close" style="position:absolute;top:6px;right:10px;background:none;border:0;color:#c8a8d8;font-size:22px;cursor:pointer">✕</button>
    <div style="font:900 12px system-ui;letter-spacing:4px;background:linear-gradient(90deg,#ff3a5a,#b030ff,#ff3a5a);-webkit-background-clip:text;color:transparent">LIMITED • ${tr('ขายช่วงเวลาจำกัด')}</div>
    ${tabs}
    <b style="font-size:24px;color:#fff;text-shadow:0 0 12px #d01a5a" data-notr>😈 ${tr(def.name)}</b>
    <div class="pic" style="width:192px;height:192px;margin:0 auto;border-radius:50%;background:radial-gradient(circle,rgba(208,26,90,.45),rgba(176,48,255,.15) 55%,transparent 70%);display:grid;place-items:center">
      <div class="spr" style="width:160px;height:160px;background:url(${walk}) 0 0/1280px 1280px no-repeat;image-rendering:pixelated;filter:drop-shadow(0 0 8px #ff1a3a)"></div></div>
    <div style="font-size:13.5px;line-height:1.6;color:#e8d0f0">${cl.ic} ${tr(cl.line)}<br>✨ ${tr('เอฟเฟกต์ตี / สกิลทุกท่าใหม่หมด อลังการกว่าสกินอื่น 2 เท่า')}<br>🎨 ${tr('ความสวยอย่างเดียว ไม่เพิ่มพลัง')}</div>
    <div style="font-size:13px;color:#ffb0c8">⏳ ${tr('เหลือเวลาขาย')} <b>${left(sale.end - Date.now())}</b> — ${tr('หมดแล้วไม่กลับมาขายอีก')}</div>
    <button class="try" style="font:800 15px system-ui;padding:11px;border:0;border-radius:10px;background:linear-gradient(180deg,#5a2a8a,#2e1450);color:#fff;box-shadow:0 0 14px rgba(176,48,255,.5)">🧪 ${tr('ทดลองฟรี — แมพเล็ก มีมอนให้ตี')}</button>
    ${owned ? `<div style="font-size:15px;color:#9fffb0;font-weight:700">✔ ${tr('คุณมีสกินนี้แล้ว — สวมได้ที่ กระเป๋า → 💎 สกิน')}</div>`
      : `<button class="buy" style="font:900 18px system-ui;padding:12px;border:0;border-radius:10px;background:linear-gradient(180deg,#ff2a5a,#9a0a3a);color:#fff;box-shadow:0 0 22px rgba(255,42,90,.6)">${tr('ซื้อเลย')} ฿${sale.thb}</button>`}
    <div style="font-size:11.5px;color:#a890b8">${tr('จ่ายผ่าน QR ธนาคาร แล้วอัปโหลดสลิป — ได้สกินทันที')}${s.cls !== def.cls ? '<br>' + tr(cl.wear) : ''}</div>
  </div><style>#mc-skshop .spr{animation:mcSk 0.9s steps(8) infinite}@keyframes mcSk{to{background-position-x:-1280px}}</style>`;
  w.setAttribute('data-notr-skip', '');
  document.body.append(w);
  const close = () => w.remove();
  (w.querySelector('.x') as HTMLElement).onclick = close;
  w.addEventListener('click', e => { if (e.target === w) close(); });
  (w.querySelector('.try') as HTMLElement).onclick = () => { sfx.click(); close(); bus.emit('ui:closePanels'); bus.emit('td:trial', def.id); };
  w.querySelectorAll<HTMLElement>('.tab').forEach(b => b.onclick = () => { const x = list.find(k => k.pack === b.dataset.p); if (x && x !== sale) { sfx.click(); showSale(x, list); } });
  w.querySelector<HTMLElement>('.buy')?.addEventListener('click', () => { sfx.click(); close(); void openTopup(sale.pack, (t, col) => bus.emit(EV.TOAST, t, col ?? '#ffd84a')); });
}

/** 🧪 the bar on top during a trial: what it is + the way out */
export function trialBanner(on: boolean) {
  document.getElementById('mc-trial')?.remove(); if (!on) return;
  const b = document.createElement('div'); b.id = 'mc-trial';
  b.style.cssText = 'position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:45;display:flex;gap:8px;align-items:center;padding:6px 8px 6px 12px;background:rgba(26,8,18,.88);border:1.5px solid #d01a5a;border-radius:20px;color:#fff;font:700 13px system-ui;box-shadow:0 0 16px rgba(208,26,90,.5);white-space:nowrap';
  b.innerHTML = `<span>🧪 ${tr('ทดลองสกิน — ตีมอนได้ ไม่ได้ของ ไม่บันทึก')}</span><button style="font:800 13px system-ui;padding:5px 12px;border:0;border-radius:14px;background:#d01a5a;color:#fff">${tr('ออก')}</button>`;
  b.setAttribute('data-notr-skip', '');
  document.body.append(b);
  (b.querySelector('button') as HTMLElement).onclick = () => { sfx.click(); bus.emit('td:trialEnd'); };
}
