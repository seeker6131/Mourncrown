// 🌙 Power-save screen (player feedback 9 Dec: "leave the game open and do something else"): a dark cover over the game,
// the loop slowed to a few frames a second, the hero keeps playing (AUTO) underneath. A tap / any key brings it back.
// It only lowers what the device draws; the game itself runs exactly as before (nothing is sent or paid differently).
import type Phaser from 'phaser';
import { runtime } from '../core/events';
import { tr } from '../core/i18n';
import { uiOpt, applyGfx, setFpsCap } from '../core/uiOptions';
import { expToNext } from '../systems/stats';
import { paraExp } from '../systems/paragon';
/** ⭐ (player Hizeds 15 Dec: "EXP shows 0 at Lv100") all the EXP that went into glory stars so far */
const paraTot = (st: GameState) => { const p = (st as GameState & { para?: { lv?: number; exp?: number } }).para; return (p?.lv ?? 0) * paraExp() + (p?.exp ?? 0); };
import { diamonds } from '../systems/premium';
import { itemDef, RARITY_COLORS } from '../data/items';
import type { GameState } from '../core/state';

const SAVE_FPS = 12;
let box: HTMLDivElement | null = null, tick = 0;

const num = (n: number) => Math.round(n).toLocaleString();
export const saverOn = () => !!box;

export function enterSaver(game: Phaser.Game) {
  if (box) return;
  const s = runtime.state; if (!s) return;
  const kills = (st: GameState) => Object.values(st.kills ?? {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const start = { para: paraTot(s), gold: s.gold, exp: s.exp, lv: s.level, at: Date.now(), dia: diamonds(s), kills: kills(s), res: { ...s.res }, inv: new Map(s.inventory.map(i => [i.uid, i.qty])) };
  box = document.createElement('div');
  box.id = 'mc-saver';
  box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#050403;color:#c8b898;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font:500 14px system-ui;cursor:pointer;user-select:none;text-align:center;padding:16px';
  const body = document.createElement('div');
  box.appendChild(body);
  const draw = () => {
    const st = runtime.state; if (!st || !box) return;
    const min = Math.floor((Date.now() - start.at) / 60000);
    const t = new Date();
    // (director 9 Dec: "show everything gained") — what changed since the screen went dark
    let exp = st.exp - start.exp; for (let l = start.lv; l < st.level; l++) exp += expToNext(l);
    exp += paraTot(st) - start.para;   // (⭐ Lv100: the EXP goes into glory stars)
    const hrs = (Date.now() - start.at) / 3600000, perH = hrs >= 1 / 30 ? exp / hrs : 0;   // (✨ per hour — players compare maps / buffs; after 2 minutes)
    const plus = (n: number) => n > 0 ? `<b style="color:#9fffb0">+${num(n)}</b>` : '<span style="opacity:.5">0</span>';
    const got = new Map<string, { qty: number; rar: number }>();
    for (const it of st.inventory) { const d = it.qty - (start.inv.get(it.uid) ?? 0); if (d <= 0) continue;
      const def = itemDef(it.id), rar = it.rar ?? def.rarity ?? 0, key = `${it.id}|${rar}`, g = got.get(key) ?? { qty: 0, rar }; g.qty += d; got.set(key, g); }
    const items = [...got.entries()].sort((a, b) => b[1].rar - a[1].rar || b[1].qty - a[1].qty);
    const chip = ([key, g]: [string, { qty: number; rar: number }]) => { const id = key.split('|')[0], c = '#' + (RARITY_COLORS[g.rar] ?? 0xd8d4c8).toString(16).padStart(6, '0');
      return `<span style="display:inline-block;margin:2px 3px;padding:2px 7px;border:1px solid ${c}88;border-radius:6px;color:${c};font-size:12px">${tr(itemDef(id).name)}${g.qty > 1 ? ' ×' + num(g.qty) : ''}</span>`; };
    const res = (['wood', 'stone', 'food'] as const).map((k, i) => ({ k, ic: ['🪵', '🪨', '🍖'][i], n: st.res[k] - start.res[k] })).filter(r => r.n > 0);
    body.innerHTML = `<div style="font-size:38px;color:#e8dcb8;letter-spacing:2px">${t.getHours().toString().padStart(2, '0')}:${t.getMinutes().toString().padStart(2, '0')}</div>`
      + `<div style="color:#ffd84a">🌙 ${tr('โหมดพักหน้าจอ')} • ${tr('พักมาแล้ว')} ${min} ${tr('นาที')}</div>`
      + `<div>Lv ${st.level}${st.level > start.lv ? ` <b style="color:#9fffb0">(+${st.level - start.lv})</b>` : ''} • ❤ ${num(st.hp)}</div>`
      + `<div style="margin-top:6px;line-height:1.7">⚔ ${tr('ฆ่ามอน')} ${plus(kills(st) - start.kills)} • ✨ EXP ${plus(exp)}${perH > 0 ? ` <span style="opacity:.75;font-size:12px">(≈${num(perH)}/${tr('ชม.')})</span>` : ''} • 💰 ${plus(st.gold - start.gold)}`
      + `${diamonds(st) - start.dia > 0 ? ` • 💎 ${plus(diamonds(st) - start.dia)}` : ''}${res.map(r => ` • ${r.ic} ${plus(r.n)}`).join('')}</div>`
      + `<div style="max-width:620px;max-height:38vh;overflow:auto;margin-top:4px">${items.length ? items.map(chip).join('') : `<span style="opacity:.5;font-size:12px">${tr('ยังไม่ได้ของ')}</span>`}</div>`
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
  const s = runtime.state; if (s) applyGfx(game, uiOpt(s)); else setFpsCap(game, 60);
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
