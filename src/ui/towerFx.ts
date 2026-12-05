// 🗼 The tower's show (director 28 Nov: "make it like a AAA game — put in all you can"): a big title card on each floor, a
// stage track at the top (tunnel packs → the hall), a banner as each pack comes, a boss warning, the clear card with the
// rewards in the middle of the screen, the time running out. Page overlays over the game (crisp text on every screen); taps
// pass through to the game.
import { tr } from '../core/i18n';
import { itemDef, RARITY_COLORS } from '../data/items';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const esc = (t: string) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
function css() {
  if (document.getElementById('mc-tw-css')) return;
  const st = document.createElement('style'); st.id = 'mc-tw-css';
  st.textContent = `
.mctw{position:fixed;left:50%;transform:translateX(-50%);z-index:8;pointer-events:none;font-family:system-ui,sans-serif;text-align:center;white-space:nowrap}
.mctw-intro{top:24%;animation:mctwIn 2.6s ease forwards}
.mctw-intro .t{font:900 clamp(34px,7vw,64px) system-ui;letter-spacing:.06em;background:linear-gradient(180deg,#fff6c8,#ffc23a 55%,#b0700a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #2a1600) drop-shadow(0 0 18px rgba(255,190,60,.6))}
.mctw-intro.boss .t{background:linear-gradient(180deg,#ffe0e0,#ff5a4a 55%,#7a0a0a);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 3px 0 #2a0000) drop-shadow(0 0 22px rgba(255,60,40,.75))}
.mctw-intro .s{margin-top:4px;font:800 clamp(13px,2.4vw,18px) system-ui;color:#ffe9b8;text-shadow:0 2px 4px #000}
.mctw-intro .ln{margin:8px auto 0;height:2px;width:min(60vw,420px);background:linear-gradient(90deg,transparent,#ffd84a,transparent)}
@keyframes mctwIn{0%{opacity:0;transform:translateX(-50%) scale(1.6);letter-spacing:.4em}14%{opacity:1;transform:translateX(-50%) scale(1)}78%{opacity:1}100%{opacity:0;transform:translateX(-50%) translateY(-18px) scale(.96)}}
.mctw-ban{top:30%;font:900 clamp(20px,4vw,34px) system-ui;color:#fff;text-shadow:0 0 12px rgba(255,140,60,.9),0 3px 0 #2a0c00;animation:mctwBan 1.7s ease forwards}
.mctw-ban.boss{color:#ffdada;font-size:clamp(24px,5vw,42px);text-shadow:0 0 18px rgba(255,40,30,1),0 3px 0 #300}
.mctw-ban small{display:block;font:800 clamp(12px,2.2vw,16px) system-ui;color:#ffd8a0;margin-top:2px}
@keyframes mctwBan{0%{opacity:0;transform:translateX(-30%) skewX(-12deg)}15%{opacity:1;transform:translateX(-50%) skewX(0)}75%{opacity:1;transform:translateX(-50%)}100%{opacity:0;transform:translateX(-70%) skewX(12deg)}}
.mctw-track{top:calc(env(safe-area-inset-top,0px) + 82px);display:flex;gap:4px;align-items:center;background:rgba(10,6,2,.6);border:1px solid #8a6a2a;border-radius:999px;padding:4px 8px}
.mctw-track i{display:block;width:26px;height:7px;border-radius:4px;background:#3a2c18;box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}
.mctw-track i.on{background:linear-gradient(90deg,#ffb030,#ffe08a);box-shadow:0 0 6px rgba(255,190,60,.8)}
.mctw-track i.cur{background:#7a5a20;animation:mctwCur 0.9s ease-in-out infinite alternate}
.mctw-track b{font:800 11px system-ui;color:#ffe08a;margin-left:4px}
.mctw-track .bk{font-size:12px}
@keyframes mctwCur{to{background:#c89030;box-shadow:0 0 8px rgba(255,180,60,.7)}}
.mctw-clear{top:20%;animation:mctwClr 3.6s ease forwards}
.mctw-clear .t{font:900 clamp(28px,6vw,54px) system-ui;color:#fff7d0;text-shadow:0 0 22px rgba(255,210,80,.95),0 4px 0 #3a2000;letter-spacing:.08em}
.mctw-clear .f{font:800 clamp(14px,2.6vw,19px) system-ui;color:#ffd84a;text-shadow:0 2px 3px #000;margin-top:2px}
.mctw-clear .rw{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px;max-width:min(92vw,620px)}
.mctw-clear .c{background:rgba(20,12,4,.88);border:1px solid #c89a3a;border-radius:10px;padding:6px 12px;font:800 clamp(12px,2.2vw,15px) system-ui;color:#fff3dc;box-shadow:0 0 14px rgba(255,190,60,.35);animation:mctwPop .5s cubic-bezier(.2,1.6,.4,1) both}
@keyframes mctwPop{from{opacity:0;transform:scale(.4) translateY(10px)}to{opacity:1;transform:none}}
@keyframes mctwClr{0%{opacity:0;transform:translateX(-50%) scale(.6)}10%{opacity:1;transform:translateX(-50%) scale(1.08)}16%{transform:translateX(-50%) scale(1)}85%{opacity:1}100%{opacity:0}}
.mctw-time{top:calc(env(safe-area-inset-top,0px) + 106px);font:900 clamp(16px,3vw,24px) system-ui;color:#ff6a5a;text-shadow:0 0 10px rgba(255,40,30,.9),0 2px 0 #300;animation:mctwT 1.4s ease forwards}
@keyframes mctwT{0%{opacity:0;transform:translateX(-50%) scale(1.8)}20%{opacity:1;transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0}}
.mctw-flash{position:fixed;inset:0;z-index:7;pointer-events:none;animation:mctwF .7s ease-out forwards}
@keyframes mctwF{from{opacity:.75}to{opacity:0}}
`;
  document.head.appendChild(st);
}
function put(cls: string, html: string, ms: number) {
  css(); const el = document.createElement('div'); el.className = `mctw ${cls}`; el.innerHTML = html; document.body.appendChild(el);
  setTimeout(() => el.remove(), ms); return el;
}
/** the floor's title card */
export function towerIntro(f: number, land: string, stages: number, boss: boolean) {
  document.querySelectorAll('.mctw-intro').forEach(e => e.remove());
  put(`mctw-intro${boss ? ' boss' : ''}`, `<div class="t">${tr('ชั้น')} ${f}</div><div class="ln"></div><div class="s">${boss ? '👑 ' + tr('ชั้นบอส') + ' • ' : ''}${esc(tr(land))} • ${stages} ${tr('ด่าน')}</div>`, 2700);
}
/** a pack comes out (the hall's boss: its name, red) */
export function towerBanner(text: string, sub = '', boss = false) {
  document.querySelectorAll('.mctw-ban').forEach(e => e.remove());
  put(`mctw-ban${boss ? ' boss' : ''}`, `${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}`, 1800);
}
/** the stage track at the top: done / now / ahead; the last one is the hall (👑 on a boss floor) */
export function towerTrack(done: number, total: number, boss: boolean, f: number) {
  css(); let el = document.getElementById('mc-tw-track');
  if (!el) { el = document.createElement('div'); el.id = 'mc-tw-track'; el.className = 'mctw mctw-track'; document.body.appendChild(el); }
  el.innerHTML = Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'on' : i === done ? 'cur' : ''}"></i>`).join('') + `<span class="bk">${boss ? '👑' : '🚪'}</span><b>${tr('ชั้น')} ${f}</b>`;
}
export function towerTrackOff() { document.getElementById('mc-tw-track')?.remove(); document.querySelectorAll('.mctw').forEach(e => e.remove()); }
/** the clear card: the floor, then each reward popping in */
export function towerClearCard(f: number, first: boolean, gold: number, shards: number, boxes: number, gear: { id: string; rar: number; dis?: { shards: number } }[], title: string) {
  document.querySelectorAll('.mctw-clear').forEach(e => e.remove());
  const chips = [gold ? `💰 ${gold.toLocaleString()}` : '', shards ? `💎 ${tr('ผลึกมานา')} ×${shards}` : '', boxes ? `🎁 ${tr('กล่องลับ')} ×${boxes}` : '', ...gear.map(g => `<span style="color:${hex(RARITY_COLORS[g.rar] ?? 0xffffff)}">${g.dis ? '⚙' : '🛡'} ${esc(tr(itemDef(g.id).name))}</span>${g.dis ? ` → 💎 ×${g.dis.shards}` : ''}`), title ? `🏷 ${esc(title)}` : '']
    .filter(Boolean).map((c, i) => `<div class="c" style="animation-delay:${0.35 + i * 0.18}s">${c}</div>`).join('');
  put('mctw-clear', `<div class="t">✦ ${tr('ผ่านชั้น')} ${f} ✦</div><div class="f">${first ? tr('ครั้งแรกสัปดาห์นี้!') : tr('รับรางวัลชั้นนี้ไปแล้วสัปดาห์นี้')}</div><div class="rw">${chips}</div>`, 3700);
}
/** time running out */
export function towerTime(sec: number) { put('mctw-time', `⏱ ${tr('เหลือ')} ${sec} ${tr('วินาที')}!`, 1500); }
/** a full-screen flash of light (the warp, the boss's arrival) */
export function towerFlash(col = 'rgba(255,240,200,1)') { css(); const el = document.createElement('div'); el.className = 'mctw-flash'; el.style.background = col; document.body.appendChild(el); setTimeout(() => el.remove(), 750); }
