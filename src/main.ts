import './core/moveIn';   // (🔗 FIRST: an account moved from the old address)
import { gameRef } from './core/gameRef';
import Phaser from 'phaser';
import { catchRefLink } from './systems/refer';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { TopDownScene } from './scenes/TopDownScene';
import { TdUIScene } from './scenes/TdUIScene';
import { installDebug } from './core/debug';
import { TEST_HOOKS } from './core/testHooks';
import { tr, lang } from './core/i18n';
import { byeWatch } from './ui/farewellDom';
byeWatch();   // (🌅 the game closed for good after the farewell — systems/farewell.ts)
catchRefLink();   // (🤝 opened through a friend's invite link)

// ⚡ (26 Nov, stutter on a strong PC) Phaser redraws a Text — a new canvas picture uploaded to the graphics card — on EVERY
// setColor / setFill / setShadow / setBackgroundColor, even when nothing changes; the HUD set the same colours several times a
// frame (~4 uploads a frame, standing still). Unchanged = nothing to do.
{
  const P = (Phaser.GameObjects as unknown as { TextStyle: { prototype: Record<string, unknown> } }).TextStyle.prototype as unknown as Record<string, (...a: unknown[]) => unknown> & { parent: unknown };
  const same = (k: string, read: (s: Record<string, unknown>, a: unknown[]) => boolean) => { const f = P[k]; P[k] = function (this: Record<string, unknown>, ...a: unknown[]) { return read(this, a) ? this.parent : f.apply(this, a); }; };
  same('setColor', (s, a) => s.color === a[0]);
  same('setFill', (s, a) => s.color === a[0]);
  same('setBackgroundColor', (s, a) => s.backgroundColor === a[0]);
  same('setShadow', (s, a) => s.shadowOffsetX === (a[0] ?? 0) && s.shadowOffsetY === (a[1] ?? 0) && s.shadowColor === (a[2] ?? '#000') && s.shadowBlur === (a[3] ?? 0) && s.shadowStroke === (a[4] ?? false) && s.shadowFill === (a[5] ?? true));
}

// Language: every text object goes through tr() (English by default, Thai when chosen)
{
  const T = Phaser.GameObjects.Text.prototype as unknown as { setText(v: string | string[]): unknown };
  const orig = T.setText;
  // (a player's name is never translated — 22 Nov: "ไก่ทอด" showed as "Henทอด"): name tags carry data noTr
  T.setText = function (this: unknown, v: string | string[]) { if ((this as { getData?: (k: string) => unknown }).getData?.('noTr')) return orig.call(this, v); return orig.call(this, Array.isArray(v) ? v.map(tr) : typeof v === 'string' ? tr(v) : v); };
  document.title = tr(document.title);
  document.documentElement.lang = lang();
  // 🌐 the HTML windows (offline farm, secret box, trade, pass...) are translated as they appear too — every text and
  //  title / placeholder, except what players wrote (chat lines, names: anything inside [data-notr]) — player report 23 Nov
  if (lang() !== 'th') {
    const TH = /[\u0E00-\u0E7F]/, skip = (n: Node | null) => { for (let e = n instanceof Element ? n : n?.parentElement; e; e = e.parentElement) if (e.hasAttribute('data-notr') || e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.tagName === 'TEXTAREA') return true; return false; };
    const fixText = (t: Text) => { const v = t.nodeValue ?? ''; if (!TH.test(v) || skip(t)) return; const o = tr(v); if (o !== v) t.nodeValue = o; };
    const fixEl = (e: Element) => { if (skip(e)) return; for (const a of ['title', 'placeholder', 'aria-label']) { const v = e.getAttribute(a); if (v && TH.test(v)) { const o = tr(v); if (o !== v) e.setAttribute(a, o); } } if (e instanceof HTMLInputElement && (e.type === 'button' || e.type === 'submit') && TH.test(e.value)) e.value = tr(e.value); };
    const walk = (n: Node) => {
      if (n.nodeType === 3) { fixText(n as Text); return; }
      if (n.nodeType !== 1) return; const el = n as Element; if (skip(el)) return; fixEl(el);
      const it = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); for (let c = it.nextNode(); c; c = it.nextNode()) { if (c.nodeType === 3) fixText(c as Text); else fixEl(c as Element); }
    };
    const start = () => { walk(document.body); new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fixText(m.target as Text); else if (m.type === 'attributes') fixEl(m.target as Element); else m.addedNodes.forEach(walk); } }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder'] }); };
    if (document.body) start(); else addEventListener('DOMContentLoaded', start);
  }
}

// Render at device resolution (capped) for crisp text; CSS scales the canvas down.
// (player report 26 Nov: a big PC screen drew up to 3840×2160 every frame — no more pixels than 2560×1440; text stays sharp)
export const DPR = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2560 * 1440 / Math.max(1, window.innerWidth * window.innerHeight))));

const parent = document.getElementById('game')!;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent,
  backgroundColor: '#0b0906',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.NONE,
    width: Math.round(window.innerWidth * DPR),
    height: Math.round(window.innerHeight * DPR),
    zoom: 1 / DPR,
  },
  input: { activePointers: 4, windowEvents: false },   // (director 25 Nov: closing a window with ✕ also pressed the game button under it — the game listened to taps released anywhere on the page; now only taps on the game itself)
  scene: [BootScene, TitleScene, TopDownScene, TdUIScene],
  fps: { target: 60 },
});
gameRef.g = game as unknown as typeof gameRef.g;
setFpsCap(game, 60);   // (🐞 15 Dec: a 120 Hz phone drew 120 frames a second from the title on — capped at 60 from the start)
// 🖥 GPU memory (player report 26 Nov: on a PC the whole screen kept flashing white, text / icons vanished, even outside the
// browser = the graphics driver reset). Phaser makes ~105 square buffers for the sprite glows (skins, wings, VIP auras), up
// to the screen's height: ~270 MB at 1080p, over 1 GB on a 2K / 4K screen. The glowing sprites are far under 512 px, so keep
// the small buffers + the 3 full-screen ones (bigger sprites still use those, as Phaser does past its largest size).
function trimFxTargets() {
  type RT = { width: number; destroy(): void };
  const pm = (game.renderer as unknown as { pipelines?: { renderTargets: RT[]; frameInc: number; maxDimension: number; pipelines: { values(): Iterable<{ renderTargets?: RT[] }> } } }).pipelines;
  if (!pm?.renderTargets?.length || !pm.frameInc) return;
  const t = pm.renderTargets, sq = t.length - 3, n = Math.floor(512 / pm.frameInc);
  if (n * 3 >= sq) return;
  const drop = new Set(t.slice(n * 3, sq)); drop.forEach(x => x.destroy());
  pm.renderTargets = t.slice(0, n * 3).concat(t.slice(sq)); pm.maxDimension = n * pm.frameInc;
  for (const p of Array.from(pm.pipelines.values())) if (Array.isArray(p.renderTargets)) p.renderTargets = p.renderTargets.filter(x => !drop.has(x));
}
game.events.once(Phaser.Core.Events.READY, () => { try { trimFxTargets(); } catch { /* (never stop the game for this) */ } });   // (DOM windows draw item icons from the game's pictures)

function resize() {
  game.scale.resize(Math.round(window.innerWidth * DPR), Math.round(window.innerHeight * DPR));
  game.scale.setZoom(1 / DPR);
}
window.addEventListener('resize', () => setTimeout(resize, 50));
window.addEventListener('orientationchange', () => setTimeout(resize, 300));

// typing in a text box (chat, names, amounts): the game lets go of the keyboard — W/A/S/D (Thai ไ ฟ ห ก …), Q, 1-3 and
// the arrows were walk / skill / AUTO keys and their letters could not be typed (a player's report)
{ const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  const kb = () => (game.input as unknown as { keyboard?: { enabled: boolean } }).keyboard;
  document.addEventListener('focusin', e => { const k = kb(); if (k && typing(e.target)) k.enabled = false; });
  document.addEventListener('focusout', () => { setTimeout(() => { const k = kb(); if (k && !typing(document.activeElement)) k.enabled = true; }, 0); }); }
if (TEST_HOOKS) { (window as unknown as { __game: Phaser.Game }).__game = game; installDebug(game); }   // tests only (localhost) — never on the public site

import { setFpsCap } from './core/uiOptions';
import './ui/powerSave';   // (📲 listens for the browser's install offer from the first moment)
// keep the built pictures / code on the phone between visits (public/sw.js): later starts skip the downloads
if (import.meta.env.PROD && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));

// the save on the game server: an account for this device, the newer save taken before the player presses start
// (no server at first — no signal, or the server restarting: it keeps trying; once through, the title shows 'continue')
const titleIdle = () => { const t = game.scene.getScene('Title') as (Phaser.Scene & { busy?: boolean }) | null; return t && t.sys.isActive() && !t.busy ? t : null; };   // (not while it is starting the game — e.g. back to the map after an update)
const lateCloud = () => { titleIdle()?.scene.restart(); };
// 🛟 problems on this device (errors, a "please wait" left up, low frame rate) go to the back office by themselves
import('./net/probe').then(p => p.probeInit(game, () => { const td = game.scene.getScene('TopDown') as (Phaser.Scene & { stageN?: number }) | null; return `${game.scene.getScenes(true).map(s => s.scene.key).join(',')} map ${td?.sys.isActive() ? td.stageN : '-'}`; }));
import('./net/cloud').then(m => m.cloudBoot(() => !!game.scene.getScene('TopDown')?.sys.isActive(), lateCloud).then(took => {
  import('./net/play').then(p => p.play.start());   // the character on the server (every valuable action runs there)
  import('./core/update').then(u => u.watchUpdates());   // a new version: reload at the next map change
  import('./net/chatHub').then(c => c.chatHub.start());   // world chat + guild chat
  if (took || m.relogin) titleIdle()?.scene.restart();   // a save from another device: show 'continue' / signed out: show the Google button
}));
