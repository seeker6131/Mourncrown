// 🧪 The skin test room (director 25 Nov: "make me a test room — I will test every skin's moves and effects"). The admin only:
// tap a skin → the hero switches to its class (top form, all skills) and wears it on this device only (try-on: not owned, not
// saved, others do not see it). Then walk every way, hit and cast every skill to see the moves and the skin's effects.
import { runtime, bus, EV } from '../core/events';
import { act, refused } from '../net/client';
import { isAdmin } from '../net/cloud';
import { SKINS, SKIN_PLATE } from '../data/skins';
import { skinTry, skinTrying } from '../systems/skinGacha';
import { sfx } from '../audio/sfx';
import { tr } from '../core/i18n';

const urls = import.meta.glob('../assets/td/sk_*_idle.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const CLS_NAME: Record<string, string> = { sword: '⚔ ดาบ', archer: '🏹 ธนู', mage: '🔮 เวท', cleric: '🛡 แทงค์' };

export function openSkinTest() {
  const s = runtime.state; if (!s || !isAdmin()) return;
  document.getElementById('mc-sktest')?.remove();
  const w = document.createElement('div'); w.id = 'mc-sktest';
  w.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(6,4,10,.82);font-family:system-ui,sans-serif';
  const cur = skinTrying();
  const cards = SKINS.map(d => { const u = urls[`../assets/td/${d.id}_idle.webp`], lt = d.tier === 'lt', on = cur === d.id;
    return `<button class="sk" data-id="${d.id}" style="display:grid;justify-items:center;gap:2px;padding:6px 4px;border:2px solid ${on ? '#9fffb0' : lt ? '#ff9cff' : '#ffb84a'};border-radius:10px;background:${on ? '#1e3a26' : 'rgba(0,0,0,.4)'};color:#fff;cursor:pointer">
      <div style="width:80px;height:80px;background:url(${u}) 0 0/640px 80px no-repeat;image-rendering:pixelated"></div>
      <b style="font:900 9px system-ui;letter-spacing:1px;color:${lt ? '#ff9cff' : '#ffc24a'}">${SKIN_PLATE[d.tier]}</b>
      <span style="font-size:12px" data-notr>${tr(d.name)}</span><span style="font-size:11px;color:#c8b898">${tr(CLS_NAME[d.cls])}</span></button>`; }).join('');
  w.innerHTML = `<div style="width:min(560px,94vw);max-height:92vh;overflow:auto;background:#17121f;border:1px solid #8a3aaa;border-radius:14px;padding:12px;display:grid;gap:10px;color:#e8dcf8">
    <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">🧪 ${tr('ห้องเทสสกิน (แอดมิน)')}</b><button class="x" style="font:700 16px system-ui;border:0;background:none;color:#fff;cursor:pointer">✕</button></div>
    <span style="font-size:12px;color:#c8b898">${tr('แตะสกิน → เปลี่ยนเป็นอาชีพนั้น (ร่างสูงสุด สกิลครบ) และใส่สกินบนเครื่องนี้เท่านั้น (คนอื่นไม่เห็น ไม่บันทึก)')}<br>${tr('ทดสอบ: เดินครบ 8 ทิศ • ตีธรรมดา • กดสกิลทุกช่องใส่มอน')}</span>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px">${cards}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="off" style="flex:1;font:700 13px system-ui;padding:8px;border:0;border-radius:8px;background:#4a3a2a;color:#fff">${tr('ถอดชุดทดลอง')}</button>
      <button class="go" style="flex:1;font:700 13px system-ui;padding:8px;border:0;border-radius:8px;background:#7a3a10;color:#fff">🗺 ${tr('ไปแผนที่ 1 (มอนอ่อน)')}</button>
    </div></div>`;
  document.body.appendChild(w);
  const close = () => w.remove();
  w.querySelector('.x')!.addEventListener('click', close);
  w.querySelector('.off')!.addEventListener('click', () => { skinTry(null); bus.emit(EV.STATE_CHANGED); sfx.click(); openSkinTest(); });
  w.querySelector('.go')!.addEventListener('click', () => { close(); bus.emit('td:goStage', 1); });
  w.querySelectorAll<HTMLButtonElement>('.sk').forEach(b => b.addEventListener('click', () => {
    const d = SKINS.find(k => k.id === b.dataset.id); if (!d) return;
    if (s.cls !== d.cls || s.tier < 4) { if (refused(act('adminForm', { cls: d.cls, tier: 4 }))) { sfx.error(); bus.emit(EV.TOAST, tr('เปลี่ยนอาชีพไม่ได้'), '#ff8a6a'); return; } }
    skinTry(d.id); sfx.levelUp(); bus.emit(EV.STATE_CHANGED);
    bus.emit(EV.TOAST, `🧪 ${tr('ทดลอง')}: ${tr(d.name)}`, '#9fffb0'); openSkinTest();
  }));
}
