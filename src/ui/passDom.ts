// 🎟 The season pass window (rules: src/systems/seasonPass.ts). A banner with the season's prizes (the hourglass wing, the
// spirit fox, the season plate), the level bar, then the 50 levels side by side: the free reward on top, the premium one
// under it. Reached + not claimed = glowing, tap to take. The premium row opens with real money (the QR slip top-up).
import { tr } from '../core/i18n';
import { bus, EV } from '../core/events';
import { play } from '../net/play';
import { openTopup } from './topupDom';
import { PASS_FREE, PASS_PREM, PASS_LEVELS, PASS_PER_LV, PASS_DAY_CAP, PASS_THB, PASS_POINTS, passLevel, type PassSeason, type PassReward } from '../systems/seasonPass';
import wingPng from '../assets/pass/wing.png';
import foxPng from '../assets/pass/fox.png';
import platePng from '../assets/plates/plate5.png';

type Info = { season: PassSeason | null; pts?: number; dayPts?: number; prem?: boolean; f?: number[]; p?: number[]; /** the admin looking before it opens: nothing can be taken */ preview?: boolean };
const ID = 'mc-pass';
const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const PREVIEW = { on: false };
const BTN = 'border:0;border-radius:8px;color:#fff;font-weight:700;cursor:pointer';
/** the levels the big prizes sit at (shown on the banner — director 22 Nov: "say which level the wing and the fox are at") */
const WING_LV = PASS_PREM.findIndex(r => r.wing) + 1, FOX_LV = PASS_PREM.findIndex(r => r.pet) + 1;
/** the glowing aura behind the wing and the fox (director 22 Nov), and the prize pictures in their level boxes */
const CSS = `<style>
  #${ID} .aura{position:absolute;border-radius:50%;pointer-events:none}
  #${ID} .aura .glow{position:absolute;inset:0;border-radius:50%;animation:mcpPulse 2.4s ease-in-out infinite}
  #${ID} .aura .rays{position:absolute;inset:-12%;border-radius:50%;opacity:.55;animation:mcpSpin 14s linear infinite;-webkit-mask:radial-gradient(circle,#000 18%,transparent 68%);mask:radial-gradient(circle,#000 18%,transparent 68%)}
  #${ID} .aura .dot{position:absolute;width:4px;height:4px;border-radius:50%;animation:mcpRise 2.8s ease-out infinite}
  #${ID} .prize{position:absolute;cursor:pointer}
  #${ID} .tag{position:absolute;left:50%;transform:translateX(-50%);bottom:-2px;white-space:nowrap;font-size:11px;font-weight:800;padding:2px 8px;border-radius:10px;background:rgba(20,12,28,.85);border:1px solid #ffd84a;color:#ffd84a;box-shadow:0 0 8px rgba(255,216,74,.45)}
  #${ID} .cellimg{height:36px;image-rendering:pixelated}
  @keyframes mcpPulse{0%,100%{transform:scale(.88);opacity:.7}50%{transform:scale(1.08);opacity:1}}
  @keyframes mcpSpin{to{transform:rotate(360deg)}}
  @keyframes mcpRise{0%{transform:translateY(0) scale(1);opacity:0}15%{opacity:1}100%{transform:translateY(-46px) scale(.3);opacity:0}}
</style>`;
/** a prize on the banner: its aura (glow + turning rays + rising sparks), the picture, and "level N" under it */
function prize(src: string, lv: number, right: number, top: number, h: number, col: string, col2: string) {
  const sz = h * 1.05, dots = Array.from({ length: 6 }, (_, i) => `<span class="dot" style="left:${18 + i * 12}%;bottom:${20 + (i % 3) * 8}%;background:${i % 2 ? col2 : '#fff'};box-shadow:0 0 6px ${col};animation-delay:${(i * 0.47).toFixed(2)}s"></span>`).join('');
  return `<div class="prize" data-go="${lv}" style="right:${right}px;top:${top}px;width:${sz}px;height:${h + 14}px">
    <div class="aura" style="left:${(sz - sz * 0.95) / 2}px;top:${h * 0.04}px;width:${sz * 0.95}px;height:${sz * 0.95}px">
      <div class="rays" style="background:repeating-conic-gradient(from 0deg,${col} 0 7deg,transparent 7deg 22deg)"></div>
      <div class="glow" style="background:radial-gradient(circle,${col2} 0%,${col} 30%,transparent 68%)"></div>${dots}</div>
    <img src="${src}" style="position:absolute;left:50%;top:0;transform:translateX(-50%);height:${h}px;image-rendering:pixelated;filter:drop-shadow(0 0 8px ${col})">
    <div class="tag">👑 ${tr('ขั้น')} ${lv}</div></div>`;
}

async function info(): Promise<Info> { const o = await play.send('passInfo', {}); return (o.r as Info) ?? { season: null }; }

export async function openPass() {
  if (document.getElementById(ID)) { closePass(); return; }
  const p = document.createElement('div'); p.id = ID;
  p.style.cssText = 'position:fixed;inset:0;z-index:31;display:grid;place-items:center;background:rgba(6,4,10,.72);font-family:system-ui,sans-serif;color:#f3e6c4';
  p.innerHTML = `<div class="box" style="width:min(760px,96vw);max-height:92vh;display:flex;flex-direction:column;background:#140f1c;border:2px solid #d9b45a;border-radius:14px;overflow-x:hidden;overflow-y:auto;box-shadow:0 10px 40px rgba(0,0,0,.6)"><div style="padding:30px;text-align:center">${tr('กำลังโหลด…')}</div></div>`;
  document.body.append(p);
  p.addEventListener('click', e => { if (e.target === p) closePass(); });
  if (!play.online) { draw(p, { season: null }, true); return; }
  draw(p, await info());
}
export function closePass() { document.getElementById(ID)?.remove(); }

function cell(r: PassReward, lv: number, reached: boolean, got: boolean, open: boolean, row: 'f' | 'p') {
  const can = reached && !got && open && !PREVIEW.on, bg = got ? '#1a2a1a' : can ? (row === 'p' ? '#4a2a10' : '#2a3a1a') : '#1e1828';
  const border = can ? (row === 'p' ? '#ffd84a' : '#9fffb0') : r.big ? (row === 'p' ? '#b8862a' : '#5a8a4a') : '#3a3048';
  const icon = r.wing ? '🪽' : r.pet ? '🦊' : r.plate ? '🏷' : r.title ? '📜' : r.dia ? '💎' : r.gold && !r.items ? '💰' : r.items?.[0]?.id.includes('mp') ? '🔷' : r.items?.[0]?.id.includes('scroll') ? '📜' : r.items?.[0]?.id.includes('shard') ? '🔮' : r.items?.[0]?.id.includes('tonic') ? '✨' : '🧪';
  return `<button data-lv="${lv}" data-row="${row}" ${can ? '' : 'disabled'} title="${esc(tr(r.text))}" style="width:100%;height:74px;border-radius:9px;border:2px solid ${border};background:${bg};color:#f3e6c4;padding:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:${can ? 'pointer' : 'default'};${can ? `box-shadow:0 0 10px ${row === 'p' ? 'rgba(255,216,74,.55)' : 'rgba(159,255,176,.45)'};` : ''}position:relative">
    ${r.wing ? `<img class="cellimg" src="${wingPng}" style="filter:drop-shadow(0 0 5px rgba(255,200,80,.8))">` : r.pet ? `<img class="cellimg" src="${foxPng}" style="filter:drop-shadow(0 0 5px rgba(140,210,255,.9))">` : r.plate ? `<img src="${platePng}" style="height:18px;image-rendering:pixelated">` : `<span style="font-size:${r.big ? 22 : 18}px">${icon}</span>`}<span style="font-size:9.5px;line-height:1.15;max-height:22px;overflow:hidden">${esc(tr(r.text))}</span>
    ${got ? '<span style="position:absolute;top:2px;right:4px;font-size:12px">✅</span>' : !open ? '<span style="position:absolute;top:2px;right:4px;font-size:11px">🔒</span>' : ''}</button>`;
}

function draw(p: HTMLElement, d: Info, offline = false) {
  const box = p.querySelector<HTMLDivElement>('.box')!;
  const banner = CSS + `<div style="position:relative;height:150px;flex:none;background:radial-gradient(ellipse at 70% 40%,#5a3a10 0%,#2a1838 55%,#140f1c 100%);overflow:hidden;border-bottom:2px solid #d9b45a">
      <div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,216,74,.05) 0 2px,transparent 2px 14px)"></div>
      ${prize(wingPng, WING_LV, 116, 4, 122, 'rgba(255,196,70,.55)', 'rgba(255,240,190,.95)')}
      ${prize(foxPng, FOX_LV, 18, 32, 96, 'rgba(110,200,255,.85)', 'rgba(235,250,255,1)')}
      <div style="position:absolute;left:18px;top:14px;max-width:58%">
        <div style="font-size:12px;letter-spacing:3px;color:#ffd84a;opacity:.9">SEASON PASS</div>
        <div style="font-size:24px;font-weight:800;color:#fff3c8;text-shadow:0 2px 8px rgba(0,0,0,.7)">⏳ ${esc(d.season?.name || tr('นาฬิกาทรายแห่งกาลเวลา'))}</div>
        <div style="font-size:12.5px;margin-top:4px;opacity:.85">${tr('เล่นเกมเก็บแต้ม ปลดรางวัลทุกขั้น — ปีกนาฬิกาทราย จิ้งจอกวิญญาณ ป้ายชื่อซีซั่น')}</div>
        <img src="${platePng}" style="height:26px;margin-top:8px;image-rendering:pixelated">
      </div>
      <button class="x" style="${BTN};position:absolute;top:8px;right:8px;background:rgba(0,0,0,.5);padding:5px 10px">✕</button>
    </div>`;
  if (!d.season) {
    box.innerHTML = banner + `<div style="padding:28px 18px;text-align:center;font-size:15px">${offline ? tr('ออฟไลน์ — ต่อเซิร์ฟก่อนนะ') : tr('ซีซั่นยังไม่เปิด — รอประกาศเร็วๆ นี้!')}</div>`;
    box.querySelector<HTMLButtonElement>('.x')!.onclick = closePass; return;
  }
  PREVIEW.on = !!d.preview;
  const pts = d.pts ?? 0, lv = passLevel(pts), into = pts - lv * PASS_PER_LV, prem = !!d.prem, f = d.f ?? [], pr = d.p ?? [];
  const left = Math.max(0, d.season.to - Date.now()), days = Math.floor(left / 86400000), hrs = Math.floor(left / 3600000) % 24;
  const canAny = !d.preview && Array.from({ length: lv }, (_, i) => i + 1).some(L => !f.includes(L) || (prem && !pr.includes(L)));
  box.innerHTML = banner + `
    <div style="padding:10px 14px 6px;display:flex;flex-wrap:wrap;align-items:center;gap:10px">
      <div style="flex:1;min-width:220px">
        <div style="display:flex;justify-content:space-between;font-size:13px"><b style="color:#ffd84a">${tr('ขั้น')} ${lv} / ${PASS_LEVELS}</b><span style="opacity:.75">⏳ ${tr('เหลือ')} ${days} ${tr('วัน')} ${hrs} ${tr('ชม.')}</span></div>
        <div style="height:10px;border-radius:6px;background:#2a2236;overflow:hidden;margin-top:4px"><div style="height:100%;width:${lv >= PASS_LEVELS ? 100 : into / PASS_PER_LV * 100}%;background:linear-gradient(90deg,#d9b45a,#ffe9a0)"></div></div>
        <div style="font-size:11.5px;opacity:.7;margin-top:3px">${lv >= PASS_LEVELS ? tr('ครบทุกขั้นแล้ว!') : `${into} / ${PASS_PER_LV} ${tr('แต้มสู่ขั้นถัดไป')}`} • ${tr('วันนี้')} ${d.dayPts ?? 0} / ${PASS_DAY_CAP}</div>
      </div>
      ${d.preview ? `<div style="padding:8px 12px;border-radius:8px;background:#2a2238;border:1px solid #9a8ad8;color:#d8ccff;font-weight:700">👁 ${tr('ดูตัวอย่าง (แอดมิน) — ยังรับของ / ซื้อไม่ได้')}</div>` : prem ? `<div style="padding:8px 12px;border-radius:8px;background:#3a2a08;border:1px solid #ffd84a;color:#ffd84a;font-weight:700">👑 ${tr('Premium แล้ว')}</div>` : `<button class="buy" style="${BTN};padding:10px 16px;background:linear-gradient(180deg,#f0b030,#b06a10);font-size:15px;box-shadow:0 0 12px rgba(255,190,60,.5)">👑 ${tr('ปลดล็อก Premium')} ฿${PASS_THB}</button>`}
      <button class="all" ${canAny ? '' : 'disabled'} style="${BTN};padding:10px 14px;background:${canAny ? '#2f6a3a' : '#333'}">${tr('รับทั้งหมด')}</button>
    </div>
    <div class="track" style="flex:none;overflow-x:auto;padding:4px 14px 10px;display:grid;grid-template-columns:62px repeat(${PASS_LEVELS},84px);grid-template-rows:20px 78px 78px;gap:4px;align-items:center">
      <div></div>${Array.from({ length: PASS_LEVELS }, (_, i) => `<div style="text-align:center;font-size:12px;font-weight:700;color:${i + 1 <= lv ? '#ffd84a' : '#776a88'}">${i + 1}</div>`).join('')}
      <div style="font-size:11px;font-weight:700;color:#9fffb0">${tr('ฟรี')}</div>${PASS_FREE.map((r, i) => cell(r, i + 1, i + 1 <= lv, f.includes(i + 1), true, 'f')).join('')}
      <div style="font-size:11px;font-weight:700;color:#ffd84a">👑 Premium</div>${PASS_PREM.map((r, i) => cell(r, i + 1, i + 1 <= lv, pr.includes(i + 1), prem, 'p')).join('')}
    </div>
    <div style="padding:0 14px 12px;font-size:11.5px;line-height:1.5;opacity:.75">${tr('แต้ม')}: ${tr('มอน')} +${PASS_POINTS.kill} • ${tr('บอสเร่ร่อน')} +${PASS_POINTS.wb} • ${tr('ดันเจี้ยน')} +${PASS_POINTS.dungeon} • ${tr('ล็อกอินรายวัน')} +${PASS_POINTS.login} • ${tr('ป้องกันหมู่บ้าน')} +${PASS_POINTS.raid} (${tr('สูงสุดวันละ')} ${PASS_DAY_CAP}) • ${tr('ของแต่งตัวอย่างเดียว ไม่เพิ่มพลัง ไม่มีการสุ่ม')}</div>`;
  box.querySelector<HTMLButtonElement>('.x')!.onclick = closePass;
  box.querySelectorAll<HTMLDivElement>('.prize').forEach(e => e.onclick = () => { const t = box.querySelector<HTMLDivElement>('.track'); t?.scrollTo({ left: Math.max(0, (Number(e.dataset.go) - 3) * 88), behavior: 'smooth' }); });
  const track = box.querySelector<HTMLDivElement>('.track')!; track.scrollLeft = Math.max(0, (lv - 2) * 88);
  const refresh = async () => draw(p, await info());
  const claim = async (L: number, row: 'f' | 'p', quiet = false) => {
    const o = await play.send('passClaim', { lv: L, row }), r = o.r as { ok?: boolean; got?: string; refused?: string };
    if (r?.ok) { if (!quiet) bus.emit(EV.TOAST, `🎟 ${tr('ได้รับ')} ${tr(r.got ?? '')}`, '#ffd84a'); return true; }
    if (!quiet) bus.emit(EV.TOAST, r?.refused === 'bag' ? tr('กระเป๋าเต็ม') : tr('รับไม่ได้ตอนนี้'), '#ff9a6a');
    return false;
  };
  box.querySelectorAll<HTMLButtonElement>('button[data-lv]').forEach(b => b.onclick = async () => { b.disabled = true; await claim(Number(b.dataset.lv), b.dataset.row as 'f' | 'p'); void refresh(); });
  box.querySelector<HTMLButtonElement>('.all')?.addEventListener('click', async e => {
    (e.currentTarget as HTMLButtonElement).disabled = true; let n = 0;
    for (let L = 1; L <= lv; L++) { if (!f.includes(L) && await claim(L, 'f', true)) n++; if (prem && !pr.includes(L) && await claim(L, 'p', true)) n++; }
    bus.emit(EV.TOAST, `🎟 ${tr('รับรางวัลแล้ว')} ${n} ${tr('ชิ้น')}`, '#ffd84a'); void refresh();
  });
  box.querySelector<HTMLButtonElement>('.buy')?.addEventListener('click', () => { void openTopup('pass', (t, col) => bus.emit(EV.TOAST, t, col ?? '#ffd84a'), () => { void refresh(); }); });
}
