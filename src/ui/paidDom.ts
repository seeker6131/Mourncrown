// 💳 (director 24 Nov) a top-up arrived: a small popup saying what came in (VIP / diamonds / the season pass), with the
// 'ka-ching' sound and a close button. The server sends it with the top-up (server/worker.ts /topup → a 'note' with 'paid'):
// the slip checked at once, a slip the admin approved later, or a pack given by hand — all the same popup.
import { runtime, bus } from '../core/events';
import { sfx } from '../audio/sfx';
import { tr } from '../core/i18n';
import { SKIN_BY_ID } from '../data/skins';

type Paid = { pass?: boolean; wing?: boolean; skin?: string; days?: number; dia?: number; bonus?: number };
const num = (v: number) => Math.round(v).toLocaleString('th-TH');
export function paidPopup(p: Paid) {
  document.getElementById('mc-paid')?.remove();
  const s = runtime.state as { vipUntil?: number; diamonds?: number } | null;
  const lines: string[] = [];
  if (p.skin) lines.push(`😈 ${tr('สกิน')} ${tr(SKIN_BY_ID[p.skin]?.name ?? '')} ${tr('เข้าแล้ว — สวมได้ที่ กระเป๋า → 💎 สกิน (สายดาบ)')}`);
  if (p.pass) lines.push(`🎟 ${tr('Season Pass เปิดแล้ว — รับรางวัลแถวพรีเมียมได้เลย')}`);
  if (p.wing) lines.push(`🏮 ${tr('ปีกโคมลอย 12.12 (Limited) เข้าแล้ว — ใส่ได้ที่ กระเป๋า → ผู้ติดตาม')}`);   // (🛍 ฿299+ on 12 Dec)
  if (p.days) lines.push(`👑 VIP ${p.days} ${tr('วัน เข้าแล้ว')}${s?.vipUntil ? ` <span style="color:#c8b898;font-size:12px">(${tr('ใช้ได้ถึง')} ${new Date(s.vipUntil).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })})</span>` : ''}`);
  if (p.dia) lines.push(`💎 ${num(p.dia)} ${tr('เพชร เข้าแล้ว')}`);
  if (p.bonus) lines.push(`👑 ${tr('โบนัสผู้สนับสนุน')} +💎 ${num(p.bonus)}`);
  if (!lines.length) lines.push(tr('ได้รับของแล้ว'));
  const w = document.createElement('div'); w.id = 'mc-paid';
  w.style.cssText = 'position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:rgba(6,4,10,.45);font-family:system-ui,sans-serif';
  w.innerHTML = `<div style="width:min(300px,86vw);padding:14px 16px;background:#1c1520;border:2px solid #ffd84a;border-radius:12px;box-shadow:0 0 30px rgba(255,216,74,.35);color:#f3e6c4;display:grid;gap:8px;text-align:center;font-size:15px;line-height:1.5;animation:mcPaid .35s ease-out">
    <div style="font-size:30px;line-height:1">✅</div>
    <b style="font-size:17px;color:#ffd84a">${tr('เติมเงินสำเร็จ!')}</b>
    ${lines.map(l => `<div>${l}</div>`).join('')}
    ${s?.diamonds !== undefined && (p.dia || p.bonus) ? `<div style="font-size:12px;color:#c8b898">${tr('เพชรตอนนี้')} 💎 ${num(s.diamonds)}</div>` : ''}
    <div style="font-size:12px;color:#c8b898">${tr('ขอบคุณที่สนับสนุนเกม')} 🙏</div>
    <button style="font:600 15px system-ui;padding:8px;border:0;border-radius:8px;background:#3a2a7a;color:#fff">${tr('ปิด')}</button>
  </div><style>@keyframes mcPaid{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}</style>`;
  document.body.append(w);
  (w.querySelector('button') as HTMLElement).onclick = () => w.remove();
  w.addEventListener('click', e => { if (e.target === w) w.remove(); });
  sfx.paid();
}
bus.on('net:paid', (p: Paid) => paidPopup(p));
