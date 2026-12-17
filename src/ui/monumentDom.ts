// 🗿 The supporters' monument in the village (supporter tier 4: "ชื่อสลักบนอนุสาวรีย์ในหมู่บ้าน"). Walking up to it shows the
// names carved on it: everyone of tier 4 and up who chose to be on the wall (server /supporters, the same list as the wall page).
import { tr } from '../core/i18n';
import { SERVER } from '../net/cloud';

const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
export const MONUMENT_TIER = 4;
const COL: Record<number, string> = { 4: '#eef4ff', 5: '#fff0a0', 6: '#ffe070', 7: '#ffd84a' };

export function openMonument() {
  if (document.getElementById('mc-monu')) { closeMonument(); return; }
  const p = document.createElement('div'); p.id = 'mc-monu';
  p.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(380px,92vw);max-height:80vh;z-index:31;display:flex;flex-direction:column;background:rgba(20,16,12,.96);border:1px solid #d9b45a;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.6);font-family:system-ui,sans-serif;color:#f3e6c4';
  p.innerHTML = `<div style="display:flex;align-items:center;padding:10px 12px 4px"><b style="flex:1;font-size:16px;color:#ffd84a">🗿 ${tr('อนุสาวรีย์ผู้ร่วมสร้างตำนาน')}</b><button class="x" style="border:0;border-radius:7px;background:#3a3040;color:#fff;padding:6px 10px">✕</button></div>
    <div style="padding:0 12px 6px;font-size:12px;opacity:.75">${tr('ชื่อผู้สนับสนุนขั้น 4 ขึ้นไป สลักไว้ที่นี่ตลอดไป')}</div>
    <div class="list" style="overflow-y:auto;padding:4px 12px 12px;font-size:14px;line-height:1.7">${tr('กำลังโหลด…')}</div>`;
  document.body.append(p);
  p.querySelector<HTMLButtonElement>('.x')!.onclick = closeMonument;
  const list = p.querySelector<HTMLDivElement>('.list')!;
  fetch(SERVER + '/supporters').then(r => r.json()).then((d: { list?: { name: string; tier: number }[] }) => {
    const rows = (d.list ?? []).filter(x => x.tier >= MONUMENT_TIER).sort((a, b) => b.tier - a.tier);
    if (!rows.length) { list.innerHTML = `<div style="opacity:.7;text-align:center;padding:20px 0">${tr('ยังไม่มีชื่อบนอนุสาวรีย์ — เป็นคนแรกที่ได้สลักชื่อ!')}</div>`; return; }
    list.innerHTML = rows.map(x => `<div><span style="opacity:.6;font-size:12px">${tr('ขั้น')} ${x.tier}</span> <b style="color:${COL[x.tier] ?? '#fff'}"><span data-notr>${esc(x.name)}</span></b></div>`).join('');
  }).catch(() => { list.textContent = tr('โหลดไม่ได้ ลองใหม่อีกครั้ง'); });
}
export function closeMonument() { document.getElementById('mc-monu')?.remove(); }
