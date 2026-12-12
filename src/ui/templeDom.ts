// 🏛 The god temple in the start village (director 3 Dec: "a building for the Lv100 systems"). Walk up to it: under Lv100 it
// says when it opens; at Lv100 a small hall opens with its four corners — ⚜ the divine forge (awakening), 🌳 the star
// tree, 🌑 the divine gate (the divine lands / the sky stairs) and 📜 the tablet (how the god path works, in plain words).
import { trial } from '../core/trialFlag';
import { tr } from '../core/i18n';
import { S } from '../core/events';
import { sfx } from '../audio/sfx';
import { openForge } from './divineDom';
import { openPara } from './paraDom';
import { MAX_LEVEL } from '../systems/stats';

const ID = 'mc-temple';
export const TEMPLE_LV = MAX_LEVEL;

export function closeTemple() { document.getElementById(ID)?.remove(); }
export function openTemple(o: { gate: () => void; tablet: () => void }) {
  closeTemple(); sfx.open();
  const s = S(), open = s.level >= TEMPLE_LV;
  const p = document.createElement('div'); p.id = ID;
  p.style.cssText = 'position:fixed;inset:0;z-index:31;display:grid;place-items:center;background:rgba(6,4,10,.7);font-family:system-ui,sans-serif;color:#f3e6c4';
  const card = (k: string, icon: string, name: string, sub: string) => `<button data-k="${k}" style="border:1px solid #d9b45a;border-radius:12px;background:linear-gradient(180deg,#2a2236,#17121f);color:#f3e6c4;padding:10px 8px;cursor:pointer;touch-action:manipulation;text-align:center">
      <div style="font-size:26px">${icon}</div><div style="font-weight:800;color:#ffe9a0;font-size:13.5px">${tr(name)}</div><div style="font-size:11px;opacity:.75;margin-top:2px">${tr(sub)}</div></button>`;
  p.innerHTML = `<div style="width:min(520px,96vw);max-height:94vh;overflow-y:auto;background:#140f1c;border:2px solid #d9b45a;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.6)">
    <div style="position:relative;padding:10px 14px;background:radial-gradient(ellipse at 50% 0%,#5a4414 0%,#22162e 70%);border-bottom:2px solid #d9b45a">
      <div style="font-size:18px;font-weight:800;color:#fff3c8">🏛 ${tr('วิหารเทพ')}</div>
      <div style="font-size:11.5px;opacity:.8">${open ? tr('ที่รวมระบบของผู้ถึงเลเวล 100 — เลือกมุมที่จะไป') : tr('ประตูวิหารเปิดให้ผู้ถึงเลเวล 100 เท่านั้น')}</div>
      <button class="x" style="position:absolute;top:8px;right:10px;border:0;border-radius:7px;background:rgba(0,0,0,.5);color:#fff;padding:5px 10px;cursor:pointer">✕</button></div>
    ${open ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px">
      ${card('forge', '⚜', 'เตาหลอมเทพ', 'ปลุกพลังเทพ L / SL')}${card('tree', '🌳', 'ต้นไม้ดาวเทพ', 'ใส่ดาว 3 สาย')}
      ${card('gate', '🌑', 'ประตูแดนเทพ', 'แดนเทพ / บันไดสู่สรวง')}${card('tablet', '📜', 'ศิลาจารึก', 'วิธีเป็นเทพ ทีละขั้น')}</div>`
    : `<div style="padding:22px;text-align:center;font-size:15px">🔒 ${tr('ปลดล็อกเมื่อถึงเลเวล 100')}<div style="font-size:12px;opacity:.7;margin-top:6px">${tr('ตอนนี้')} Lv ${s.level}</div></div>`}</div>`;
  document.body.append(p);
  p.addEventListener('click', e => { if (e.target === p) closeTemple(); });
  p.querySelector<HTMLButtonElement>('.x')!.onclick = closeTemple;
  p.querySelectorAll<HTMLButtonElement>('button[data-k]').forEach(b => b.onclick = () => {
    sfx.click(); closeTemple();
    const k = b.dataset.k;
    if (k === 'forge') openForge(S(), () => undefined); else if (k === 'tree') openPara(); else if (k === 'gate') o.gate(); else o.tablet();
  });
}

/** 📜 the tablet: how the god path works, 3 short pages (also shown once when a hero first reaches Lv100) */
const PAGES: [string, string][] = [
  ['⚡ ยินดีด้วย! ถึงเลเวล 100 แล้ว', 'จากนี้ EXP จะกลายเป็น ⭐ ดาว (สูงสุด 300)\nในแดนเทพ ตัวเลขร่างเทพโต ×10 — เหมือนจุติใหม่\nไปที่ 🏛 วิหารเทพ ทางเหนือ-ตะวันตกของหมู่บ้าน'],
  ['🌳 ต้นไม้ดาว + ⚜ ปลุกเทพ', 'ใส่ดาวใน 3 สาย: ⚔ โจมตี / 🛡 อึด / 🌾 ฟาร์ม (ไม่มีผลใน PvP)\nปลุกพลังเทพชิ้น L / SL ได้ 5 ขั้น ขั้นละ +10%\nใช้ขนนกเทวา + ทอง + เผาชิ้นแรร์เดียวกัน'],
  ['🌑 แดนเทพ', 'ฟาร์มในแดนเทพ: ขนนกเทวา, GOD Set (หายากมาก ฟาร์มได้ที่นี่เท่านั้น)\nSL และเซ็ตเดิมดรอปดีกว่าที่อื่น\nบันไดสู่สรวง 20 ขั้น — ยิ่งมีดาว ยิ่งขึ้นได้สูง'],
];
export function openTablet() {
  document.getElementById('mc-tablet')?.remove();
  const p = document.createElement('div'); p.id = 'mc-tablet';
  p.style.cssText = 'position:fixed;inset:0;z-index:32;display:grid;place-items:center;background:rgba(6,4,10,.72);font-family:system-ui,sans-serif;color:#f3e6c4';
  document.body.append(p);
  let i = 0;
  const draw = () => {
    const [t, b] = PAGES[i];
    p.innerHTML = `<div style="width:min(440px,94vw);max-height:92vh;overflow-y:auto;background:#140f1c;border:2px solid #d9b45a;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.6);padding:14px 16px">
      <div style="font-size:11px;letter-spacing:2px;color:#ffd84a">📜 ${tr('ศิลาจารึก')} ${i + 1}/${PAGES.length}</div>
      <div style="font-size:17px;font-weight:800;color:#fff3c8;margin:4px 0 8px">${tr(t)}</div>
      ${b.split('\n').map(l => `<div style="font-size:13px;line-height:1.5">• ${tr(l)}</div>`).join('')}
      <div style="display:flex;justify-content:space-between;margin-top:12px;gap:8px">
        <button class="pv" ${i ? '' : 'disabled'} style="border:0;border-radius:8px;padding:7px 14px;background:${i ? '#3a3048' : '#222'};color:#fff;cursor:pointer">◀</button>
        <button class="nx" style="border:0;border-radius:8px;padding:7px 18px;background:#2f6a3a;color:#fff;font-weight:700;cursor:pointer">${i < PAGES.length - 1 ? '▶' : tr('เข้าใจแล้ว')}</button></div></div>`;
    p.querySelector<HTMLButtonElement>('.pv')!.onclick = () => { if (i) { i--; draw(); } };
    p.querySelector<HTMLButtonElement>('.nx')!.onclick = () => { if (i < PAGES.length - 1) { i++; draw(); } else p.remove(); };
  };
  draw();
}
/** once per hero (per device) when Lv100 is first seen */
export function godIntroCheck(name: string) {
  if (S().level < TEMPLE_LV || trial.on) return;   // (🧪 not for the skin trial's borrowed Lv100 hero)
  const key = 'mc-godintro-' + name;
  try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { /* (private mode: show it anyway) */ }
  openTablet();
}
