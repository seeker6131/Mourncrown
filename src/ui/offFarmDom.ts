// 🌙 Offline farming, the game's side (rules: systems/offFarm.ts, run by the server). Director 24 Nov: the button switches it
// ON; it starts only when the player LEAVES the game (screen off, app closed, device off) and hunts the highest map open;
// back in the game a small popup says it stopped → 🎁 claim → the rewards card (EXP, gold, resources, items) → close.
import { runtime, bus, EV } from '../core/events';
import { actServer, isOnline, refused } from '../net/client';
import { play } from '../net/play';
import { OFF_LV, OFF_HOURS, offMapFor, offMapSafe, type OffTrip } from '../systems/offFarm';
import { invSize } from '../core/state';
import { energyLeft, huntLeft, energy, TONIC_DAY } from '../systems/economy';
import { STAGES, mapName } from '../world/stages';
import { vipActive } from '../systems/premium';
import { supplyPerHour } from '../systems/supplies';
import { itemDef, RARITY_COLORS } from '../data/items';
import { saveGame } from '../core/save';
import { iconUrl } from '../core/gameRef';

type Off = OffTrip;
const offOf = () => (runtime.state as { off?: Off | null } | null)?.off ?? null;
const esc = (s: string) => s.replace(/[<>&"]/g, '');
const num = (v: number) => Math.round(v).toLocaleString('th-TH');
function box(id: string, html: string, wide = 380) {
  document.getElementById(id)?.remove();
  const w = document.createElement('div'); w.id = id;
  w.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(6,4,10,.6);font-family:system-ui,sans-serif';
  w.innerHTML = `<div style="width:min(${wide}px,90vw);max-height:80vh;overflow:auto;padding:14px 16px;background:#1c1520;border:2px solid #9a8aff;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.6);color:#f3e6c4;display:grid;gap:8px;font-size:14px;line-height:1.5">${html}</div>`;
  document.body.append(w); return w;
}
const btn = (cls: string, label: string, bg = '#4a3a2a', dis = false) => `<button class="${cls}" ${dis ? 'disabled' : ''} style="font:600 15px system-ui;padding:9px;border:0;border-radius:8px;background:${bg};color:#fff;opacity:${dis ? 0.45 : 1}">${label}</button>`;
const setOff = (o: Off | null) => { const s = runtime.state as { off?: Off } | null; if (!s) return; if (o) s.off = o; else delete s.off; saveGame(s as never); offBadge(); };

/** the menu button: switch on (or, when on: its state / switch off; stopped: claim) */
export function openOffFarm(_here = 0) {
  const s = runtime.state; if (!s) return;
  const vip = vipActive(s), hours = vip ? OFF_HOURS.vip : OFF_HOURS.free, cur = offOf();
  if (cur?.end) { claimBox(); return; }
  if (cur) {
    const w = box('mc-off', `<b style="font-size:17px;color:#c8c0ff">🌙 ฟาร์มออฟไลน์: เปิดอยู่</b>
      <span>ระบบจะเริ่มฟาร์มให้เมื่อคุณ<b>ออกจากเกม</b> (ปิดจอ ปิดเครื่อง หรือปิดแอป) — กลับเข้าเกมเมื่อไหร่ กดรับรางวัลได้ทันที</span>
      ${btn('cancel', 'ปิดฟาร์มออฟไลน์')}${btn('close', 'ตกลง', '#3a2a7a')}<span class="e" style="min-height:16px;font-size:13px;color:#ff8a6a"></span>`);
    (w.querySelector('.close') as HTMLElement).onclick = () => w.remove();
    (w.querySelector('.cancel') as HTMLElement).onclick = async () => {
      const r = await actServer('offCancel', {}) as unknown;
      if (refused(r as never) && (r as { refused: string }).refused !== 'off') { (w.querySelector('.e') as HTMLElement).textContent = 'ปิดไม่สำเร็จ ลองใหม่'; return; }
      setOff(null); w.remove(); bus.emit(EV.TOAST, '🌙 ปิดฟาร์มออฟไลน์แล้ว', '#c8c0ff');
    };
    return;
  }
  const low = s.level < OFF_LV, top = low ? 0 : offMapFor(s, 999), n = top ? offMapSafe(s, 0) : 0;
  const food = n ? supplyPerHour(s, n) : 0, free = Math.max(0, invSize(s) - s.inventory.length), tonics = s.inventory.filter(i => i.id === 'tonic_stamina').reduce((a, i) => a + i.qty, 0);
  const w = box('mc-off', `<b style="font-size:17px;color:#c8c0ff">🌙 ฟาร์มออฟไลน์</b>
    <span>ฟาร์มออฟไลน์จะมีผล<b>เมื่อคุณออกจากเกม</b> (ปิดจอ ปิดเครื่อง หรือปิดแอป อะไรก็ได้) — ระบบจะฟาร์มแผนที่ที่คุณเลือกให้เอง
    กลับเข้าเกมเมื่อไหร่ จะมีป๊อปอัปให้กดรับรางวัลทันที</span>
    ${low ? `<b style="color:#ff8a6a">🔒 ต้อง Lv${OFF_LV} ขึ้นไป</b>` : `
    <div style="background:#120e18;border-radius:8px;padding:7px 10px;font-size:13px">
      📍 แผนที่ <select class="map" style="font:600 13px system-ui;padding:3px;border-radius:6px;background:#2a2036;color:#f3e6c4;border:1px solid #9a8aff;max-width:100%">
        <option value="0">⬆ สูงสุดที่ปลดล็อค (อัตโนมัติ)</option>${Array.from({ length: top }, (_, i) => top - i).map(m => `<option value="${m}">${m} • ${esc(STAGES[m - 1].land.name)}</option>`).join('')}</select><br>
      <span class="mapnote" style="color:#c8e8ff"></span><br>
      🛡 ถ้าฮีโร่สู้แผนที่ที่เลือกไม่ไหว ระบบลดแผนที่ให้เอง<br>
      ⏱ ${vip ? '<b>👑 VIP ไม่จำกัดเวลา</b>' : `นับสูงสุด <b>${hours} ชั่วโมง</b> (👑 VIP ไม่จำกัดเวลา)`}<br>
      ${food > 0 ? `🍖 ใช้เสบียงราว <b>${num(food)}</b>/ชม. (มี ${num(s.res.food)})${vip ? ' — 👑 ไม่พอ ระบบซื้อให้ด้วยทอง' : ' — ไม่พอ = ได้น้อยลง'}` : '🍖 ไม่ต้องใช้เสบียง'}<br>
      ⚡ แรงเก็บของ ${num(energyLeft(s))} • แรงล่า ${num(huntLeft(s))}<br>
      🎒 กระเป๋าว่าง <b${free < 10 ? ' style="color:#ffb080"' : ''}>${free} ช่อง</b>${free < 10 ? ' — เต็มแล้วของที่เกินจะขายเป็นทอง (เคลียร์กระเป๋าก่อนออก)' : ''}
    </div>
    <label style="display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer"><input type="checkbox" class="tonic" checked style="width:18px;height:18px">
      <span>🧪 ดื่มยาฟื้นแรงเองเมื่อหมดแรง (มี ${num(tonics)} ขวด • วันนี้ได้อีก ${Math.max(0, TONIC_DAY - (energy(s).tonic ?? 0))})</span></label>`}
    ${btn('go', '🌙 เปิดฟาร์มออฟไลน์', '#3a2a7a', low || !isOnline())}${btn('close', 'ปิด')}
    <span class="e" style="min-height:16px;font-size:13px;color:#ff8a6a">${isOnline() ? '' : 'ต้องต่อเซิร์ฟก่อน'}</span>`);
  (w.querySelector('.close') as HTMLElement).onclick = () => w.remove();
  const go = w.querySelector('.go') as HTMLButtonElement, e = w.querySelector('.e') as HTMLElement, sel = w.querySelector('.map') as HTMLSelectElement | null;
  const pickOf = () => Number(sel?.value) || 0;
  const showPick = () => { const note = w.querySelector('.mapnote') as HTMLElement | null; if (!note) return; const p = pickOf(), want = offMapFor(s, p || 999), safe = offMapSafe(s, p);
    note.textContent = safe < want ? `ตอนนี้จะฟาร์มที่ ${mapName(safe)} (${mapName(want)} ยังสู้ไม่ไหว)` : `ตอนนี้จะฟาร์มที่ ${mapName(safe)}`; };
  if (sel) { sel.onchange = showPick; showPick(); }
  go.onclick = async () => {
    go.disabled = true; e.textContent = 'กำลังเปิด...';
    const r = await actServer('offStart', { n: pickOf(), tonic: !!(w.querySelector('.tonic') as HTMLInputElement | null)?.checked }) as unknown;
    if (refused(r as never)) { go.disabled = false; const why = (r as { refused: string }).refused; e.textContent = why === 'level' ? `ต้อง Lv${OFF_LV}` : why === 'on' ? 'เปิดอยู่แล้ว' : 'เปิดไม่สำเร็จ ลองใหม่'; return; }
    setOff({ armed: true }); w.remove();
    bus.emit(EV.TOAST, '🌙 เปิดฟาร์มออฟไลน์แล้ว — ออกจากเกมเมื่อไหร่ ระบบฟาร์มให้ทันที', '#c8c0ff');
  };
}

/** a small badge while it is on: waiting for the player to leave / stopped (claim) */
export function offBadge() {
  const o = offOf(); let b = document.getElementById('mc-offbadge');
  if (!o) { b?.remove(); return; }
  if (!b) {
    b = document.createElement('div'); b.id = 'mc-offbadge';
    b.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:38;padding:4px 10px;background:rgba(28,20,48,.88);border:1px solid #9a8aff;border-radius:10px;color:#e8e2ff;font:600 12px system-ui;white-space:nowrap;display:flex;gap:8px;align-items:center;cursor:pointer';
    document.body.append(b);
  }
  b.innerHTML = o.end ? '🎁 รับรางวัลฟาร์มออฟไลน์' : '🌙 ฟาร์มออฟไลน์: เปิดอยู่';
  b.onclick = () => openOffFarm();
}

/** back in the game: "it stopped — claim" (small) */
function claimBox() {
  const o = offOf(); if (!o?.end || document.getElementById('mc-offclaim') || document.getElementById('mc-offres')) return;
  const mins = Math.max(0, Math.floor((o.end - (o.at ?? o.end)) / 60000)), h = Math.floor(mins / 60);
  const w = box('mc-offclaim', `<b style="font-size:17px;color:#c8c0ff">🌙 ฟาร์มออฟไลน์หยุดทำงานแล้ว</b>
    <span style="font-size:13px">ฮีโร่ฟาร์มให้ระหว่างที่คุณไม่อยู่ ${h ? h + ' ชม. ' : ''}${mins % 60} นาที${o.n ? ` ที่ ${mapName(o.n)}` : ''}</span>
    ${btn('get', '🎁 กดรับรางวัล', '#3a2a7a')}<span class="e" style="min-height:14px;font-size:13px;color:#ff8a6a"></span>`, 320);
  const get = w.querySelector('.get') as HTMLButtonElement, e = w.querySelector('.e') as HTMLElement;
  get.onclick = async () => {
    if (!play.online) { e.textContent = 'กำลังต่อเซิร์ฟ... ลองอีกครั้ง'; return; }
    get.disabled = true; e.textContent = '';
    const r = await actServer('offStop', { back: 1 }) as unknown;
    if (refused(r as never)) {
      if ((r as { refused?: string }).refused === 'off') { w.remove(); setOff(null); play.resync(); return; }   // (already paid — playing again pays it too)
      get.disabled = false; e.textContent = 'รับไม่สำเร็จ ลองใหม่'; return;
    }
    w.remove(); setOff(null); offResult(r as OffRes); if (runtime.state) saveGame(runtime.state); bus.emit(EV.STATE_CHANGED);
  };
}

type OffRes = { want?: number; mailItems?: { id: string; qty: number; rar: number }[]; mins: number; kills: number; n: number; vip: boolean; exp: number; gold: number; levels: number; wood: number; stone: number; meat: number; food: number; hungry: boolean; bought?: number; boughtGold?: number; tonics?: number; tired?: boolean; items: { id: string; qty: number; rar: number }[]; sold: number; soldGold: number; dis?: number; left?: number };
/** the results card (also when the server paid the trip on connect / when the hero played again) */
export function offResult(r: OffRes) {
  document.getElementById('mc-offbadge')?.remove();
  if (!r || r.mins < 1) { bus.emit(EV.TOAST, '🌙 จบรอบฟาร์มออฟไลน์ (ยังไม่ถึง 1 นาที)', '#c8c0ff'); return; }
  const h = Math.floor(r.mins / 60), mm = r.mins % 60;
  // the items as their real icons (small tiles, rarity border, count) — tap one for its name
  const tiles = (l: { id: string; qty: number; rar: number }[]) => l.slice(0, 48).map(i => { const d = itemDef(i.id), c = '#' + (RARITY_COLORS[i.rar >= 0 ? i.rar : d.rarity] ?? 0xffffff).toString(16).padStart(6, '0'), u = iconUrl(d.icon);
    return `<span class="it" data-n="${esc(d.name)}" title="${esc(d.name)}" style="position:relative;display:inline-grid;place-items:center;width:34px;height:34px;margin:0 4px 4px 0;background:#120e18;border:2px solid ${c};border-radius:6px;cursor:pointer">${u ? `<img src="${u}" style="width:26px;height:26px;image-rendering:pixelated">` : `<span style="font-size:10px;color:${c}">${esc(d.name.slice(0, 3))}</span>`}${i.qty > 1 ? `<b style="position:absolute;right:1px;bottom:-1px;font-size:10px;color:#fff;text-shadow:0 0 2px #000,0 0 2px #000">${i.qty > 999 ? '999+' : i.qty}</b>` : ''}</span>`; }).join('') + (l.length > 48 ? ` <span style="color:#c8b898;font-size:12px">+${l.length - 48}</span>` : '');
  const items = tiles(r.items), mailed = tiles(r.mailItems ?? []), mailedN = (r.mailItems ?? []).reduce((a, i) => a + i.qty, 0);
  const w = box('mc-offres', `<b style="font-size:17px;color:#c8c0ff">🎁 รางวัลฟาร์มออฟไลน์</b>
    <span style="font-size:13px;color:#c8b898">${mapName(r.n)}${r.want ? ` (ลดจาก ${mapName(r.want)} — ยังสู้ไม่ไหว)` : ''} • ${h ? h + ' ชม. ' : ''}${mm} นาที • ล่ามอน ${num(r.kills)} ตัว${r.vip ? ' • 👑 VIP' : ''}</span>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:14px">
      <span>✨ EXP <b>+${num(r.exp)}</b></span><span>💰 ทอง <b>+${num(r.gold + r.soldGold)}</b></span>
      ${r.levels ? `<span style="color:#ffd84a">⬆ เลเวลขึ้น <b>${r.levels}</b></span>` : ''}
      <span>🪵 +${num(r.wood)} • 🪨 +${num(r.stone)}</span><span>🍖 +${num(r.meat)} (กินไป ${num(r.food)})</span>
    </div>
    ${r.bought ? `<span style="font-size:13px;color:#c8e8ff">👑 VIP ซื้อเสบียงให้ ${num(r.bought)} (−${num(r.boughtGold ?? 0)} ทอง)</span>` : ''}
    ${r.tonics ? `<span style="font-size:13px;color:#c8e8ff">🧪 ดื่มยาฟื้นแรงไป ${r.tonics} ขวด</span>` : ''}
    ${r.dis ? `<span style="font-size:13px;color:#b8a8ff">⚙ ย่อยอัตโนมัติ ${num(r.dis)} ชิ้น → เศษมานา (ตามที่ตั้งไว้)</span>` : ''}
    ${r.sold ? `<span style="font-size:13px;color:#ffd84a">💰 ขายอัตโนมัติ ${num(r.sold)} ชิ้น → ทอง ${num(r.soldGold)} (ตามที่ตั้งไว้)</span>` : ''}
    ${r.left ? `<span style="font-size:13px;color:#a89878">⛏ ไม่เก็บ ${num(r.left)} ชิ้น (ระดับที่ไม่ได้ติ๊กเก็บ)</span>` : ''}
    ${r.tired ? '<span style="color:#ffb080;font-size:13px">⚡ หมดแรงระหว่างทาง — ไม้/หิน/เนื้อได้น้อยลง (พกยาฟื้นแรงรอบหน้า)</span>' : ''}
    ${r.hungry ? '<span style="color:#ffb080;font-size:13px">😫 เสบียงไม่พอทั้งรอบ — ล่าได้น้อยลง (เติมเนื้อก่อนออกฟาร์มรอบหน้า)</span>' : ''}
    ${items ? `<div style="font-size:13px"><b>🎁 ของที่ได้ (เข้ากระเป๋าแล้ว)</b><br>${items}</div>` : ''}
    ${mailedN ? `<div style="font-size:13px"><b style="color:#ffb080">📬 กระเป๋าเต็ม — ส่งเข้าจดหมายแล้ว ${num(mailedN)} ชิ้น</b> <span style="font-size:12px;color:#c8b898">(ไม่ได้ขาย • กดรับที่ ✉ จดหมาย ได้เรื่อยๆ ตามช่องว่าง)</span><br>${mailed}</div>` : ''}
    ${btn('close', 'ปิด', '#3a2a7a')}`);
  (w.querySelector('.close') as HTMLElement).onclick = () => w.remove();
  w.querySelectorAll<HTMLElement>('.it').forEach(t => { t.onclick = () => bus.emit(EV.TOAST, t.dataset.n ?? '', '#e8e2ff'); });
  bus.emit(EV.STATE_CHANGED);
}
bus.on('net:offres', (r: OffRes) => { document.getElementById('mc-offclaim')?.remove(); if (runtime.state) delete (runtime.state as { off?: Off }).off; offResult(r); });   // (paid because the hero played again)
bus.on(EV.STATE_CHANGED, () => { const o = offOf(); if (!!o !== !!document.getElementById('mc-offbadge')) offBadge(); if (o?.end) { offBadge(); claimBox(); } });
// the game hidden / shown (screen off, app in the background, another tab): the server counts the trip only while away
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (offOf()) play.poke(document.hidden ? 'away' : 'back'); });
