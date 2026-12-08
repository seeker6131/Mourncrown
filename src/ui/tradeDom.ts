// 🤝 The trade window (rules: systems/trade.ts, run by the server — server/worker.ts Player.trade). Started from the party
// window (🤝 → a player in this map → เทรด). Both sides put items and gold on the table, lock, then confirm; the server swaps.
import { runtime, bus, EV } from '../core/events';
import { callServer, isOnline } from '../net/client';
import { saveGame } from '../core/save';
import { itemDef, RARITY_COLORS } from '../data/items';
import { sfx } from '../audio/sfx';
import { tr } from '../core/i18n';
import { isBotId, botById } from '../systems/bots';
import { TRADE_LV, TRADE_AGE_DAYS, TRADE_DAILY, TRADE_SLOTS, TRADE_FEE_ITEM, TRADE_FEE_PCT, tradeFee, tradable, type Offer } from '../systems/trade';

const esc = (t: string) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const BTN = 'border:0;border-radius:8px;color:#fff;font:700 14px system-ui;padding:9px 12px;cursor:pointer';
const WHY: Record<string, string> = {
  self: 'เทรดกับตัวเองไม่ได้', lv: `ต้องเลเวล ${TRADE_LV} ขึ้นไปถึงจะเทรดได้`, tlv: `ผู้เล่นนี้เลเวลยังไม่ถึง ${TRADE_LV}`,
  new: `บัญชีต้องเล่นมาแล้ว ${TRADE_AGE_DAYS} วันขึ้นไปถึงจะเทรดได้`, tnew: `บัญชีของผู้เล่นนี้ยังใหม่เกินไป (ต้อง ${TRADE_AGE_DAYS} วัน)`,
  offline: 'ผู้เล่นนี้ไม่ได้ออนไลน์', busy: 'คุณหรือผู้เล่นนี้กำลังเทรดอยู่', daily: `วันนี้คุณเทรดครบ ${TRADE_DAILY} ครั้งแล้ว`, tdaily: 'วันนี้ผู้เล่นนี้เทรดครบแล้ว',
  gone: 'การเทรดนี้จบไปแล้ว', locked: 'ล็อกแล้ว แก้ของไม่ได้', item: 'ของบางชิ้นไม่อยู่ในกระเป๋าแล้ว หรือเทรดไม่ได้', slots: `ใส่ของได้ไม่เกิน ${TRADE_SLOTS} ชิ้น`,
  gold: 'ทองไม่พอ (รวมค่าธรรมเนียม)', lock: 'ต้องล็อกทั้งสองฝ่ายก่อน', bag: 'กระเป๋าไม่พอรับของ — เคลียร์ช่องว่างก่อน', fight: 'เทรดไม่ได้ระหว่างต่อสู้ / PvP / ดันเจี้ยน',
  timeout: 'เชื่อมต่อช้า ลองใหม่', nostate: 'ลองใหม่อีกครั้ง',
};
/** the most gold this hero can put on the table with these items (the fee comes on top: 5% of the gold + 20 an item) */
const goldMax = (s: { gold: number }, items: Offer['items']) => { const pct = (tradeFee({ items, gold: 1e6 }) - tradeFee({ items, gold: 0 })) / 1e6; let g = Math.max(0, Math.floor((s.gold - tradeFee({ items, gold: 0 })) / (1 + pct))); while (g > 0 && g + tradeFee({ items, gold: g }) > s.gold) g--; return g; };
const why = (r: string) => tr(WHY[r] ?? 'ทำไม่ได้ตอนนี้');
interface Side { offer: Offer; lock: boolean; ok: boolean; name?: string }
interface View { id: string; state: string; until: number; me: Side; them: Side & { name: string }; note?: string }
type Ans = { refused?: string } & Partial<View> & { ok?: boolean };

/** (set by the HUD) why trading is not possible right now — in a fight, PvP, a dungeon */
let guard: () => string | null = () => null;
export const setTradeGuard = (f: () => string | null) => { guard = f; };
/** is trading closed here now (a fight, PvP, a dungeon…)? — the 🤝 button over a head hides then */
export const tradeBlocked = () => !!guard();

async function call(name: string, args: Record<string, unknown>): Promise<Ans> {
  if (!isOnline()) return { refused: 'offline' };
  const r = await callServer(name, args) as Ans;
  if (runtime.state && !r?.refused) saveGame(runtime.state);
  bus.emit(EV.STATE_CHANGED);
  if (r?.note) bus.emit(EV.TOAST, r.note, '#ffd84a');
  return r ?? { refused: 'timeout' };
}

/** ask a hero to trade (from the party window) */
export async function askTrade(id: string, name: string) {
  const g = guard(); if (g) { bus.emit(EV.TOAST, why(g), '#ff9a6a'); return; }
  if (isBotId(id)) { const b = botById(id); setTimeout(() => bus.emit(EV.TOAST, `${b?.name ?? name} ${tr('ปฏิเสธการเทรด')}`, '#ffd8a0'), 2500 + Math.random() * 5000); return; }   // (🤖 a village hero: busy)
  const r = await call('tradeAsk', { to: id });
  if (r.refused) { sfx.error(); bus.emit(EV.TOAST, why(r.refused), '#ff9a6a'); return; }
  bus.emit(EV.TOAST, `🤝 ${tr('ส่งคำขอเทรดถึง')} ${name} ${tr('แล้ว — รอตอบรับ')}`, '#9fffb0');
  open(r.id!, name);
}

// ---- the invite card ("X wants to trade")
bus.on('net:tinv', (m: { id: string; name: string; lv: number; until: number }) => {
  document.getElementById('mc-tinv')?.remove();
  if (guard()) { void call('tradeAnswer', { id: m.id, yes: false }); return; }
  const c = document.createElement('div'); c.id = 'mc-tinv';
  c.style.cssText = 'position:fixed;left:50%;top:12vh;transform:translateX(-50%);z-index:33;width:min(320px,90vw);padding:12px;background:rgba(14,10,18,.96);border:1px solid #ffd84a;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.6);font-family:system-ui,sans-serif;color:#f3e6c4';
  c.innerHTML = `<div style="font-size:15px;margin-bottom:8px">🤝 <b style="color:#ffd84a"><span data-notr>${esc(m.name)}</span></b> <span style="opacity:.7">Lv${m.lv}</span><br>${tr('ขอเทรดกับคุณ')}</div>
    <div style="display:flex;gap:8px"><button class="y" style="${BTN};flex:1;background:#2f6a3a">${tr('ตกลง')} <span class="t"></span></button><button class="n" style="${BTN};flex:1;background:#5a2a2a">${tr('ปฏิเสธ')}</button></div>`;
  document.body.append(c); sfx.click();
  const t = c.querySelector<HTMLSpanElement>('.t')!, until = Math.min(m.until || Date.now() + 60000, Date.now() + 60000);
  const tick = setInterval(() => { const left = Math.ceil((until - Date.now()) / 1000); if (left <= 0 || !c.isConnected) { clearInterval(tick); c.remove(); return; } t.textContent = `(${left})`; }, 250);
  c.querySelector<HTMLButtonElement>('.y')!.onclick = async () => { clearInterval(tick); c.remove(); const r = await call('tradeAnswer', { id: m.id, yes: true }); if (r.refused) bus.emit(EV.TOAST, why(r.refused), '#ff9a6a'); else open(m.id, m.name); };
  c.querySelector<HTMLButtonElement>('.n')!.onclick = () => { clearInterval(tick); c.remove(); void call('tradeAnswer', { id: m.id, yes: false }); };
});

// ---- the window
// (🐞 player 5 Dec "gold can't be traded, items jump off the table": the 2.5 s redraw wiped the gold being typed and an
//  answer from before a change put the old offer back — `edit` counts the hero's own changes, an older answer never overwrites them)
let cur: { id: string; name: string; v: View | null; draft: Map<number, number>; gold: number; timer: number; busy: boolean; edit: number; sent: number; pend: Promise<void> | null; gdT: number } | null = null;
bus.on('net:tupd', (m: { id: string; no?: number; cancel?: number; done?: number }) => {
  if (!cur || cur.id !== m.id) return;
  if (m.no) { bus.emit(EV.TOAST, `${cur.name} ${tr('ปฏิเสธการเทรด')}`, '#ffd8a0'); close(); return; }
  void refresh();
});
function close() { if (cur) { clearInterval(cur.timer); clearTimeout(cur.gdT); } cur = null; document.getElementById('mc-trade')?.remove(); }
function open(id: string, name: string) {
  close();
  cur = { id, name, v: null, draft: new Map(), gold: 0, timer: 0, busy: false, edit: 0, sent: 0, pend: null, gdT: 0 };
  const w = document.createElement('div'); w.id = 'mc-trade';
  w.style.cssText = 'position:fixed;inset:0;z-index:34;display:grid;place-items:center;background:rgba(6,4,10,.75);font-family:system-ui,sans-serif';
  document.body.append(w);
  cur.timer = window.setInterval(() => void refresh(), 2500);
  void refresh();
}
async function refresh() {
  if (!cur || cur.busy) return;
  const id = cur.id, e0 = cur.edit, r = await call('tradeGet', { id });
  if (!cur || cur.id !== id) return;
  if (r.refused) { if (r.refused !== 'timeout') { bus.emit(EV.TOAST, why(r.refused), '#ff9a6a'); close(); } return; }
  const v = r as View; cur.v = v;
  if (v.state === 'done') { sfx.levelUp(); bus.emit(EV.TOAST, `🤝 ${tr('เทรดกับ')} ${v.them.name} ${tr('สำเร็จ!')}`, '#9fffb0'); close(); return; }
  if (v.state === 'cancel') { bus.emit(EV.TOAST, `🤝 ${tr('การเทรดถูกยกเลิก')}`, '#ffd8a0'); close(); return; }
  if (!v.me.lock && cur.edit === e0 && cur.sent === cur.edit && !cur.busy) {   // (🐞 6 Dec "typing 0 does nothing, 1M became 1": a change not sent yet is never overwritten either)
    cur.draft = new Map(v.me.offer.items.map(t => [t.uid, t.qty])); cur.gold = v.me.offer.gold; }   // (only an answer newer than the hero's last change)
  if (document.activeElement?.classList.contains('gd')) return;   // (typing gold: don't redraw under the finger)
  draw();
}
const nameOf = (t: { id: string; upg: number; rar?: number; qty: number }) => { const d = itemDef(t.id), c = '#' + (RARITY_COLORS[t.rar ?? d.rarity] ?? 0xffffff).toString(16).padStart(6, '0');
  return `<span style="color:${c}">${esc(d.name)}${t.upg ? ` +${t.upg}` : ''}</span>${t.qty > 1 ? ` <b>x${t.qty}</b>` : ''}`; };
function box(title: string, s: Side, mine: boolean) {
  const badge = s.ok ? `<span style="color:#9fffb0">✅ ${tr('ยืนยันแล้ว')}</span>` : s.lock ? `<span style="color:#ffd84a">🔒 ${tr('ล็อกแล้ว')}</span>` : `<span style="opacity:.6">${tr('กำลังเลือก...')}</span>`;
  const items = s.offer.items.map(t => `<div style="padding:4px 6px;border-radius:6px;background:#241a2c;margin-top:4px;display:flex;align-items:center;gap:6px"><span style="flex:1">${nameOf(t)}</span>${mine && !s.lock ? `<button data-rm="${t.uid}" style="${BTN};padding:2px 8px;background:#5a2a2a;font-size:12px">✕</button>` : ''}</div>`).join('');
  return `<div style="flex:1;min-width:150px;padding:8px;border-radius:10px;background:#18121e;border:1.5px solid ${s.ok ? '#6adf8a' : s.lock ? '#ffd84a' : '#4a3a5a'}">
    <div style="display:flex;gap:6px;align-items:center;font-size:14px"><b style="flex:1;color:#e0c8ff">${esc(title)}</b>${badge}</div>
    ${items || `<div style="opacity:.5;font-size:13px;margin-top:6px">${tr('ยังไม่มีของ')}</div>`}
    <div style="margin-top:6px;color:#ffd84a;font-size:14px">💰 ${s.offer.gold.toLocaleString()}</div></div>`;
}
function draw() {
  const w = document.getElementById('mc-trade'), s = runtime.state; if (!w || !cur || !s) return;
  const v = cur.v;
  if (!v || v.state === 'ask') {
    w.innerHTML = `<div style="width:min(360px,92vw);padding:16px;background:#1a1226;border:2px solid #ffd84a;border-radius:12px;color:#f3e6c4;text-align:center;display:grid;gap:10px">
      <b style="font-size:17px;color:#ffd84a">🤝 ${tr('เทรดกับ')} <span data-notr>${esc(cur.name)}</span></b><span>${tr('รออีกฝ่ายตอบรับ...')}</span>
      <button class="cx" style="${BTN};background:#5a2a2a">${tr('ยกเลิก')}</button></div>`;
    w.querySelector<HTMLButtonElement>('.cx')!.onclick = () => void cancel();
    return;
  }
  const me = v.me, draftItems = [...cur.draft.entries()].map(([uid, qty]) => { const it = s.inventory.find(i => i.uid === uid); return it ? { uid, id: it.id, qty, upg: it.upg, rar: it.rar } : null; }).filter(Boolean) as Offer['items'];
  const myOffer: Offer = me.lock ? me.offer : { items: draftItems, gold: cur.gold }, fee = tradeFee(myOffer);
  const bag = me.lock ? [] : s.inventory.filter(i => tradable(s, i) && !cur!.draft.has(i.uid));
  const left = Math.max(0, Math.ceil((v.until - Date.now()) / 60000));
  w.innerHTML = `<div style="width:min(560px,95vw);max-height:92vh;overflow:auto;padding:12px 14px;background:#1a1226;border:2px solid #ffd84a;border-radius:12px;color:#f3e6c4;display:grid;gap:10px;font-size:14px">
    <div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px;color:#ffd84a">🤝 ${tr('เทรดกับ')} <span data-notr>${esc(v.them.name)}</span></b><span style="font-size:12px;opacity:.7">⏱ ${left} ${tr('นาที')}</span></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${box(tr('ของคุณ'), { ...me, offer: myOffer }, true)}${box(v.them.name, v.them, false)}</div>
    ${me.lock ? '' : `<div style="display:grid;gap:6px">
      <div style="display:flex;gap:6px;align-items:center">💰 <input class="gd" type="number" inputmode="numeric" min="0" step="1" placeholder="0" value="${cur.gold || ''}" style="flex:1;min-width:0;padding:7px;border-radius:7px;border:1px solid #6a5a7a;background:#120c18;color:#fff;font-size:15px"><button class="gmax" style="${BTN};padding:5px 8px;font-size:12px;background:#5a4a10">${tr('สูงสุด')}</button><span style="font-size:12px;opacity:.7">${tr('มี')} ${s.gold.toLocaleString()}</span></div>
      <div style="font-size:12px;color:#c8b898">${tr('แตะของในกระเป๋าเพื่อใส่ลงโต๊ะ')} (${cur.draft.size}/${TRADE_SLOTS})</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;max-height:28vh;overflow:auto">${bag.map(i => `<button data-add="${i.uid}" style="${BTN};padding:5px 8px;font-size:12px;font-weight:600;background:#2a2036">${nameOf(i)}</button>`).join('') || `<span style="opacity:.5;font-size:12px">${tr('ไม่มีของที่เทรดได้')}</span>`}</div></div>`}
    <div style="font-size:12px;color:#ffb070">${tr('ค่าธรรมเนียมของคุณ')}: 💰${fee.toLocaleString()} (${Math.round(TRADE_FEE_PCT * 100)}% ${tr('ของทองที่ให้')} + ${TRADE_FEE_ITEM} ${tr('ต่อชิ้น')}) • ${tr('ยกเลิกได้คืน')}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      ${!me.lock ? `<button class="lk" style="${BTN};flex:1;background:#8a6a10">🔒 ${tr('ล็อกของ')}</button>` : !me.ok ? `<button class="okb" ${v.them.lock ? '' : 'disabled'} style="${BTN};flex:1;background:${v.them.lock ? '#2f7a3a' : '#444'}">✅ ${v.them.lock ? tr('ยืนยันเทรด') : tr('รออีกฝ่ายล็อก')}</button>` : `<span style="flex:1;align-self:center;color:#9fffb0">${tr('รออีกฝ่ายยืนยัน...')}</span>`}
      <button class="cx" style="${BTN};background:#5a2a2a">${tr('ยกเลิก')}</button></div>
    <div style="font-size:11px;opacity:.6">${tr('ล็อกแล้ว ของจะถูกพักไว้ที่เซิร์ฟ • ทั้งสองฝ่ายยืนยัน = แลกทันที • ตรวจของอีกฝ่ายให้ดีก่อนยืนยัน')}</div></div>`;
  const gd = w.querySelector<HTMLInputElement>('.gd');
  if (gd) {
    const take = () => { if (!cur) return; cur.gold = Math.max(0, Math.floor(Number(gd.value) || 0)); cur.edit++; };
    gd.oninput = () => { take(); if (!cur) return; clearTimeout(cur.gdT); cur.gdT = window.setTimeout(() => void push(), 800); };
    gd.onchange = () => { take(); if (cur) clearTimeout(cur.gdT); void push(); };
    w.querySelector<HTMLButtonElement>('.gmax')!.onclick = () => {   // (player 8 Dec "gold in a trade never goes past 100": the most this hero can give with the fee)
      if (!cur) return; gd.value = String(goldMax(s, myOffer.items)); take(); clearTimeout(cur.gdT); void push(); };
  }
  w.querySelectorAll<HTMLButtonElement>('button[data-add]').forEach(b => b.onclick = () => {
    const uid = Number(b.dataset.add), it = s.inventory.find(i => i.uid === uid); if (!it || !cur) return;
    if (cur.draft.size >= TRADE_SLOTS) { bus.emit(EV.TOAST, why('slots'), '#ff9a6a'); return; }
    let q = 1; if (it.qty > 1) { const a = Number(window.prompt(`${tr('จำนวน')} (1-${it.qty})`, String(it.qty))); if (!a) return; q = Math.max(1, Math.min(it.qty, Math.floor(a))); }
    cur.draft.set(uid, q); cur.edit++; void push();
  });
  w.querySelectorAll<HTMLButtonElement>('button[data-rm]').forEach(b => b.onclick = () => { if (!cur) return; cur.draft.delete(Number(b.dataset.rm)); cur.edit++; void push(); });
  w.querySelector<HTMLButtonElement>('.lk')?.addEventListener('click', () => void step('tradeLock'));
  w.querySelector<HTMLButtonElement>('.okb')?.addEventListener('click', () => void step('tradeOk'));
  w.querySelector<HTMLButtonElement>('.cx')!.onclick = () => void cancel();
}
/** send the table as the hero has it now (one at a time: a change made meanwhile goes in the next send) */
async function send(): Promise<boolean> {
  if (!cur) return false;
  while (cur?.pend) await cur.pend;
  if (!cur) return false;
  let ok = true, fin = () => {};
  cur.pend = new Promise<void>(res => { fin = res; }); cur.busy = true; cur.sent = cur.edit;
  const r = await call('tradeSet', { id: cur.id, items: [...cur.draft.entries()].map(([uid, qty]) => ({ uid, qty })), gold: cur.gold });
  if (cur) { cur.busy = false; cur.pend = null; }
  fin();
  if (r.refused) {
    ok = false; sfx.error();
    const s = runtime.state, items = [...cur?.draft.entries() ?? []].map(([uid, qty]) => { const it = s?.inventory.find(i => i.uid === uid); return { uid, id: it?.id ?? '', qty, upg: 0 }; });
    bus.emit(EV.TOAST, r.refused === 'gold' && s ? `${why('gold')} — ${tr('ใส่ได้สูงสุด')} 💰${goldMax(s, items).toLocaleString()}` : why(r.refused), '#ff9a6a');
    if (r.refused === 'gold' && cur) cur.sent = -1;   // (the amount typed stays in the box — never silently put back to the last one that worked)
  }
  return ok;
}
async function push() {
  if (!cur) return; if (!document.activeElement?.classList.contains('gd')) draw();
  await send();
  await refresh();
}
async function step(name: 'tradeLock' | 'tradeOk') {
  if (!cur) return;
  if (name === 'tradeLock') {   // (the gold typed and the items on the table reach the server first — then the lock)
    const gd = document.querySelector<HTMLInputElement>('#mc-trade .gd'); if (gd) { cur.gold = Math.max(0, Math.floor(Number(gd.value) || 0)); clearTimeout(cur.gdT); }
    if (!(await send()) || !cur) { await refresh(); return; }
  }
  while (cur?.pend) await cur.pend;
  if (!cur || cur.busy) return; cur.busy = true;
  const r = await call(name, { id: cur.id });
  if (!cur) return; cur.busy = false;
  if (r.refused) { sfx.error(); bus.emit(EV.TOAST, why(r.refused), '#ff9a6a'); } else sfx.click();
  await refresh();
}
async function cancel() {
  if (!cur) return; const id = cur.id; close();
  await call('tradeCancel', { id });
}
