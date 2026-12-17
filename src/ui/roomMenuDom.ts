// 📋 A building's actions in one small menu (director 22 Nov: "no more going inside buildings") — what the furniture of its
// room used to offer (src/world/interiors.ts ROOMS), one tap each, without walking in.
import { tr } from '../core/i18n';

const ID = 'mc-roommenu';
export function openRoomMenu(title: string, items: { label: string; cb: () => void }[]) {
  closeRoomMenu();
  const p = document.createElement('div'); p.id = ID;
  p.style.cssText = 'position:fixed;inset:0;z-index:30;display:grid;place-items:center;background:rgba(6,4,10,.55);font-family:system-ui,sans-serif;color:#f3e6c4';
  p.innerHTML = `<div style="width:min(340px,92vw);max-height:86vh;overflow-y:auto;background:#1a120c;border:2px solid #d9b45a;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.6)">
    <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid #5a4020;background:linear-gradient(180deg,#3a2810,#22160c)">
      <b style="font-size:15px;color:#ffe7a0">${title}</b><button class="x" style="border:0;border-radius:6px;background:rgba(0,0,0,.4);color:#fff;padding:4px 9px;cursor:pointer">✕</button></div>
    <div class="list" style="padding:10px;display:flex;flex-direction:column;gap:7px"></div></div>`;
  document.body.append(p);
  const list = p.querySelector<HTMLDivElement>('.list')!;
  for (const it of items) {
    const b = document.createElement('button');
    b.textContent = tr(it.label);
    b.style.cssText = 'text-align:left;border:1px solid #6a4a20;border-radius:8px;background:#2e2010;color:#fff3cf;padding:10px 12px;font-size:14px;font-weight:600;cursor:pointer';
    b.onclick = () => { closeRoomMenu(); it.cb(); };
    list.append(b);
  }
  p.querySelector<HTMLButtonElement>('.x')!.onclick = closeRoomMenu;
  p.addEventListener('click', e => { if (e.target === p) closeRoomMenu(); });
}
export function closeRoomMenu() { document.getElementById(ID)?.remove(); }
