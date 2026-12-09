// 🌙 Power-save screen (player feedback 9 Dec: "leave the game open and do something else"): a dark cover over the game,
// the loop slowed to a few frames a second, the hero keeps playing (AUTO) underneath. A tap / any key brings it back.
// It only lowers what the device draws; the game itself runs exactly as before (nothing is sent or paid differently).
import type Phaser from 'phaser';
import { runtime } from '../core/events';
import { tr } from '../core/i18n';
import { uiOpt, applyGfx, setFpsCap } from '../core/uiOptions';

const SAVE_FPS = 12;
let box: HTMLDivElement | null = null, tick = 0;

const num = (n: number) => Math.round(n).toLocaleString();
export const saverOn = () => !!box;

export function enterSaver(game: Phaser.Game) {
  if (box) return;
  const s = runtime.state; if (!s) return;
  const start = { gold: s.gold, exp: s.exp, lv: s.level, at: Date.now() };
  box = document.createElement('div');
  box.id = 'mc-saver';
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#050403;color:#c8b898;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font:500 14px system-ui;cursor:pointer;user-select:none;text-align:center;padding:16px';
  const body = document.createElement('div');
  box.appendChild(body);
  const draw = () => {
    const st = runtime.state; if (!st || !box) return;
    const min = Math.floor((Date.now() - start.at) / 60000);
    const t = new Date();
    body.innerHTML = `<div style="font-size:38px;color:#e8dcb8;letter-spacing:2px">${t.getHours().toString().padStart(2, '0')}:${t.getMinutes().toString().padStart(2, '0')}</div>`
      + `<div style="color:#ffd84a">🌙 ${tr('โหมดพักหน้าจอ')}</div>`
      + `<div>Lv ${st.level}${st.level > start.lv ? ` <b style="color:#9fffb0">(+${st.level - start.lv})</b>` : ''} • 💰 ${num(st.gold)}${st.gold > start.gold ? ` <b style="color:#9fffb0">(+${num(st.gold - start.gold)})</b>` : ''}</div>`
      + `<div>❤ ${num(st.hp)} • ${tr('พักมาแล้ว')} ${min} ${tr('นาที')}</div>`
      + `<div style="font-size:12px;opacity:.7;margin-top:10px">${tr('ตัวละครยังเล่นต่อ (เปิด AUTO ไว้) • แตะหรือกดปุ่มใดก็ได้เพื่อกลับ')}<br>${tr('อย่าย่อหน้าต่างเกม — ถ้าย่อ เกมจะหยุด')}</div>`;
  };
  draw(); tick = window.setInterval(draw, 5000);
  const leave = (e: Event) => { e.preventDefault(); e.stopPropagation(); exitSaver(game); };
  box.addEventListener('pointerdown', leave);
  window.addEventListener('keydown', onKey, true);
  function onKey(e: KeyboardEvent) { window.removeEventListener('keydown', onKey, true); leave(e); }
  document.body.appendChild(box);
  setFpsCap(game, SAVE_FPS);
}

export function exitSaver(game: Phaser.Game) {
  if (!box) return;
  window.clearInterval(tick); box.remove(); box = null;
  const s = runtime.state; if (s) applyGfx(game, uiOpt(s)); else setFpsCap(game, 0);
}

// 📲 Install as an app (a window of its own on a computer / an icon on the phone): the browser's own install prompt
let installEv: (Event & { prompt(): Promise<void> }) | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e as Event & { prompt(): Promise<void> }; });
  window.addEventListener('appinstalled', () => { installEv = null; });
}
export const isInstalled = () => typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.matchMedia?.('(display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true);
/** 'prompt' (the browser asked), 'done' (already an app) or 'manual' (tell the player the menu steps) */
export async function installApp(): Promise<'prompt' | 'done' | 'manual'> {
  if (isInstalled()) return 'done';
  if (installEv) { const ev = installEv; installEv = null; await ev.prompt().catch(() => {}); return 'prompt'; }
  return 'manual';
}
