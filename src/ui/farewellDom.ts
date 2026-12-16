// 🌅 The goodbye screen (director 17 Dec: the game closes for good after the 3-day farewell — systems/farewell.ts).
// Over everything, for good: the server turns every player away from FW_END too.
import { fwClosed, FW_BYE } from '../systems/farewell';
import { tr } from '../core/i18n';

const ID = 'mc-bye';
export function byeScreen() {
  if (!fwClosed() || document.getElementById(ID)) return;
  const d = document.createElement('div'); d.id = ID;
  d.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(10,7,4,.96);color:#fff3d0;font:16px/1.6 system-ui,sans-serif;text-align:center;padding:16px;box-sizing:border-box;overflow:auto';
  d.innerHTML = `<div style="max-width:520px;width:100%"><div style="font-size:44px">🌅</div>`
    + `<div style="font-size:22px;font-weight:800;color:#ffd84a;margin:6px 0">${tr('Mourncrown ปิดให้บริการแล้ว')}</div>`
    + `<div>${tr(FW_BYE).replace(/[<>&]/g, '')}</div></div>`;
  document.body.append(d);
}
/** shown at once when the game opens after the end, and the moment the end comes while playing */
export function byeWatch() { byeScreen(); setInterval(byeScreen, 5000); }
