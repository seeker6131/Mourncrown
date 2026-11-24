// 🌙 Offline farming, the game's side (rules: systems/offFarm.ts, run by the server). A window to start a trip (which map,
// how long it counts, the food it eats), a small badge while a trip runs (with "stop and collect"), and the results card
// when the player comes back — the server pays the trip on ⏹ (a game opened again presses it once by itself) or as soon as the hero plays again.
import { runtime, bus, EV } from '../core/events';
import { actServer, isOnline, refused } from '../net/client';
import { play } from '../net/play';
import { OFF_LV, OFF_HOURS, offMapFor } from '../systems/offFarm';
import { energyLeft, huntLeft, energy, TONIC_DAY } from '../systems/economy';
import { STAGES } from '../world/stages';
import { vipActive } from '../systems/premium';
import { supplyPerHour } from '../systems/supplies';
import { itemDef, RARITY_COLORS } from '../data/items';
import { saveGame } from '../core/save';

type Off = { at: number; n: number };
const offOf = () => (runtime.state as { off?: Off | null } | null)?.off ?? null;
const esc = (s: string) => s.replace(/[<>&"]/g, '');
const num = (v: number) => Math.round(v).toLocaleString('th-TH');
function box(id: string, html: string) {
  document.getElementById(id)?.remove();
  const w = document.createElement('div'); w.id = id;
  w.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(6,4,10,.78);font-family:system-ui,sans-serif';
  w.innerHTML = `<div style="width:min(420px,92vw);max-height:86vh;overflow:auto;padding:16px 18px;background:#1c1520;border:2px solid #9a8aff;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.6);color:#f3e6c4;display:grid;gap:9px;font-size:14px;line-height:1.5">${html}</div>`;
  document.body.append(w); return w;
}
const btn = (cls: string, label: string, bg = '#4a3a2a', dis = false) => `<button class="${cls}" ${dis ? 'disabled' : ''} style="font:600 15px system-ui;padding:9px;border:0;border-radius:8px;background:${bg};color:#fff;opacity:${dis ? 0.45 : 1}">${label}</button>`;

/** the start window; `here` = the monster map the hero is on now (0 = the village) */
export function openOffFarm(here: number) {
  const s = runtime.state; if (!s) return;
  const vip = vipActive(s), hours = vip ? OFF_HOURS.vip : OFF_HOURS.free, cur = offOf();
  if (cur) { offBadge(); return; }
  const low = s.level < OFF_LV, n = low ? 0 : offMapFor(s, here || (s as { tdMaxMap?: number }).tdMaxMap || 999);
  const st = n ? STAGES[n - 1] : null, food = n ? supplyPerHour(s, n) : 0, tonics = s.inventory.filter(i => i.id === 'tonic_stamina').reduce((a, i) => a + i.qty, 0);
  const w = box('mc-off', `<b style="font-size:18px;color:#c8c0ff">🌙 ฟาร์มออฟไลน์</b>
    <span>ปิดเกมได้เลย ฮีโร่จะล่ามอนต่อเอง กลับมาเปิดเกมเมื่อไหร่ ได้ EXP ทอง ของดรอป และไม้/หิน/เนื้อ ตามเวลาที่หายไป</span>
    ${low ? `<b style="color:#ff8a6a">🔒 ต้อง Lv${OFF_LV} ขึ้นไป</b>` : `
    <div style="background:#120e18;border-radius:8px;padding:8px 10px;font-size:13px">
      📍 แผนที่: <b>${n} ${esc(st?.land.name ?? '')}</b>${here && here !== n ? ' (แผนที่สูงสุดที่เข้าได้)' : ''}<br>
      ⏱ นับเวลาได้สูงสุด <b>${hours} ชั่วโมง</b>${vip ? ' 👑 VIP' : ` (VIP ${OFF_HOURS.vip} ชม. + ล่าได้มากกว่า)`}<br>
      ${food > 0 ? `🍖 กินเสบียงราว <b>${num(food)}</b> ต่อชั่วโมง (มี ${num(s.res.food)})${vip ? ' — 👑 ไม่พอ ระบบซื้อให้เองด้วยทอง' : ' — ไม่พอ = ล่าได้น้อยลง (👑 VIP ระบบซื้อให้เอง)'}` : '🍖 แผนที่นี้ไม่ต้องใช้เสบียง'}<br>
      ⚡ แรงเก็บของ ${num(energyLeft(s))} • แรงล่า ${num(huntLeft(s))} — ไม้/หิน/เนื้อที่ได้ระหว่างฟาร์มใช้แรง หมดแรง = ได้น้อยลง (แรงฟื้นเองระหว่างที่หายไป)
    </div>
    <label style="display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer"><input type="checkbox" class="tonic" checked style="width:18px;height:18px">
      <span>🧪 ดื่มยาฟื้นแรงอัตโนมัติเมื่อหมดแรง (มี ${num(tonics)} ขวด • ใช้ได้อีก ${Math.max(0, TONIC_DAY - (energy(s).tonic ?? 0))} ขวดวันนี้) — ฟื้นเยอะกว่าพักหลายชั่วโมง</span></label>
    <span style="font-size:12px;color:#c8b898">• ได้น้อยกว่าเล่นเองเปิดจอ แต่ของทุกระดับยังดรอปได้ • กระเป๋าเต็ม = ของที่เกินขายให้ร้านเป็นทอง<br>• กลับมาตีมอน เก็บของ หรือเข้าแผนที่มอนเมื่อไหร่ = จบรอบฟาร์มและรับของทันที</span>`}
    ${btn('go', '🌙 เริ่มฟาร์มออฟไลน์', '#3a2a7a', low || !isOnline())}${btn('close', 'ปิด')}
    <span class="e" style="min-height:16px;font-size:13px;color:#ff8a6a">${isOnline() ? '' : 'ต้องต่อเซิร์ฟก่อน'}</span>`);
  (w.querySelector('.close') as HTMLElement).onclick = () => w.remove();
  const go = w.querySelector('.go') as HTMLButtonElement, e = w.querySelector('.e') as HTMLElement;
  go.onclick = async () => {
    go.disabled = true; e.textContent = 'กำลังเริ่ม...';
    const r = await actServer('offStart', { n, tonic: !!(w.querySelector('.tonic') as HTMLInputElement | null)?.checked }) as unknown;
    if (refused(r as never)) { go.disabled = false; const why = (r as { refused: string }).refused; e.textContent = why === 'level' ? `ต้อง Lv${OFF_LV}` : why === 'on' ? 'กำลังฟาร์มอยู่แล้ว' : 'เริ่มไม่ได้ ลองใหม่'; return; }
    const ok = r as { n: number; hours: number };
    (s as { off?: Off }).off = { at: Date.now(), n: ok.n }; saveGame(s);
    w.remove(); bus.emit(EV.TOAST, `🌙 เริ่มฟาร์มออฟไลน์ที่แผนที่ ${ok.n} — ปิดเกมได้เลย (นับสูงสุด ${ok.hours} ชม.)`, '#c8c0ff');
    if (here) bus.emit('td:recall');   // (on a monster map: home first — hunting by hand would end the trip at once)
    backSeen = true; offBadge();
  };
}

/** while a trip runs: a small badge on top with the time and "stop and collect" */
let badgeT: ReturnType<typeof setInterval> | null = null;
export function offBadge() {
  const draw = () => {
    const o = offOf(); let b = document.getElementById('mc-offbadge');
    if (!o) { b?.remove(); if (badgeT) { clearInterval(badgeT); badgeT = null; } return; }
    if (!b) {
      b = document.createElement('div'); b.id = 'mc-offbadge';
      b.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:38;padding:5px 12px;background:rgba(28,20,48,.92);border:1px solid #9a8aff;border-radius:10px;color:#e8e2ff;font:600 13px system-ui;display:flex;gap:8px;align-items:center';
      document.body.append(b);
    }
    const m = Math.max(0, Math.floor((Date.now() - o.at) / 60000));
    b.innerHTML = `🌙 ฟาร์มออฟไลน์ แผนที่ ${o.n} • ${Math.floor(m / 60)} ชม. ${m % 60} นาที <button style="font:600 12px system-ui;padding:3px 8px;border:0;border-radius:6px;background:#5a4aa8;color:#fff">⏹ หยุดและรับของ</button>`;
    (b.querySelector('button') as HTMLButtonElement).onclick = () => { void stopTrip(); };
  };
  draw(); if (!badgeT) badgeT = setInterval(() => { draw(); backCheck(); }, 5000);
}

/** ⏹ end the trip and collect (the badge's button; also once when the game is opened again — see below) */
async function stopTrip(back = false) {
      const r = await actServer('offStop', back ? { back: 1 } : {}) as unknown;
      if (refused(r as never)) {
        if ((r as { refused?: string }).refused === 'off') {   // (the server had already paid the trip — on connect: the badge was left over)
          delete (runtime.state as { off?: Off }).off; document.getElementById('mc-offbadge')?.remove(); play.resync();
          bus.emit(EV.TOAST, '🌙 รอบฟาร์มออฟไลน์จบไปแล้ว — ของและ EXP เข้าตอนกลับเข้าเกม (ดูในกระเป๋า)', '#c8c0ff'); return;
        }
        bus.emit(EV.TOAST, 'หยุดไม่สำเร็จ ลองใหม่', '#ff8a6a'); return;
      }
      delete (runtime.state as { off?: Off }).off; offBadge(); offResult(r as OffRes);
      if (runtime.state) saveGame(runtime.state); bus.emit(EV.STATE_CHANGED);
}

type OffRes = { mins: number; kills: number; n: number; vip: boolean; exp: number; gold: number; levels: number; wood: number; stone: number; meat: number; food: number; hungry: boolean; bought?: number; boughtGold?: number; tonics?: number; tired?: boolean; items: { id: string; qty: number; rar: number }[]; sold: number; soldGold: number };
/** the results card (also when the server paid the trip on connect / when the hero played again) */
export function offResult(r: OffRes) {
  document.getElementById('mc-offbadge')?.remove();
  if (!r || r.mins < 1) { bus.emit(EV.TOAST, '🌙 จบรอบฟาร์มออฟไลน์ (ยังไม่ถึง 1 นาที)', '#c8c0ff'); return; }
  const h = Math.floor(r.mins / 60), mm = r.mins % 60;
  const items = r.items.slice(0, 24).map(i => { const d = itemDef(i.id), c = '#' + (RARITY_COLORS[i.rar >= 0 ? i.rar : d.rarity] ?? 0xffffff).toString(16).padStart(6, '0'); return `<span style="display:inline-block;margin:2px 6px 2px 0;color:${c}">${esc(d.name)}${i.qty > 1 ? ' x' + i.qty : ''}</span>`; }).join('');
  const w = box('mc-offres', `<b style="font-size:18px;color:#c8c0ff">🌙 กลับมาแล้ว! ผลฟาร์มออฟไลน์</b>
    <span style="font-size:13px;color:#c8b898">แผนที่ ${r.n} • ${h ? h + ' ชม. ' : ''}${mm} นาที • ล่ามอน ${num(r.kills)} ตัว${r.vip ? ' • 👑 VIP' : ''}</span>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:14px">
      <span>✨ EXP <b>+${num(r.exp)}</b></span><span>💰 ทอง <b>+${num(r.gold + r.soldGold)}</b></span>
      ${r.levels ? `<span style="color:#ffd84a">⬆ เลเวลขึ้น <b>${r.levels}</b></span>` : ''}
      <span>🪵 +${num(r.wood)} • 🪨 +${num(r.stone)}</span><span>🍖 +${num(r.meat)} (กินไป ${num(r.food)})</span>
    </div>
    ${r.bought ? `<span style="font-size:13px;color:#c8e8ff">👑 VIP ซื้อเสบียงให้ ${num(r.bought)} (−${num(r.boughtGold ?? 0)} ทอง)</span>` : ''}
    ${r.tonics ? `<span style="font-size:13px;color:#c8e8ff">🧪 ดื่มยาฟื้นแรงไป ${r.tonics} ขวด</span>` : ''}
    ${r.tired ? '<span style="color:#ffb080;font-size:13px">⚡ หมดแรงระหว่างทาง — ไม้/หิน/เนื้อได้น้อยลง (พกยาฟื้นแรงรอบหน้า)</span>' : ''}
    ${r.hungry ? '<span style="color:#ffb080;font-size:13px">😫 เสบียงไม่พอทั้งรอบ — ล่าได้น้อยลง (เติมเนื้อก่อนออกฟาร์มรอบหน้า)</span>' : ''}
    ${items ? `<div style="font-size:13px"><b>🎁 ของที่ได้</b><br>${items}${r.items.length > 24 ? ` <span style="color:#c8b898">และอีก ${r.items.length - 24} อย่าง</span>` : ''}</div>` : ''}
    ${r.sold ? `<span style="font-size:12px;color:#c8b898">🎒 กระเป๋าเต็ม — ขายของที่เกิน ${num(r.sold)} ชิ้น ได้ ${num(r.soldGold)} ทอง (รวมในทองด้านบนแล้ว)</span>` : ''}
    ${btn('close', '✔ รับทราบ', '#3a2a7a')}`);
  (w.querySelector('.close') as HTMLElement).onclick = () => w.remove();
  bus.emit(EV.STATE_CHANGED);
}
bus.on('net:offres', (r: OffRes) => { if (runtime.state) delete (runtime.state as { off?: Off }).off; offResult(r); });   // (the trip is over: no badge comes back)
// 🌙 24 Nov: the trip is no longer ended by the server when the game reconnects (a phone asleep / a blip / an update ended a
// night's trip after minutes: 'no EXP'). A game opened again collects a trip left from before once, on its own (as it used
// to); a game left open keeps the trip going until ⏹ or playing again (the server ends it then).
let backSeen = false;
export const OFF_BACK_MS = 10 * 60000;
function backCheck() { const o = offOf(); if (o && !backSeen && play.online) { backSeen = true; if (Date.now() - o.at >= OFF_BACK_MS) void stopTrip(true); } }
bus.on(EV.STATE_CHANGED, () => { if (offOf() && !document.getElementById('mc-offbadge')) offBadge(); backCheck(); });
