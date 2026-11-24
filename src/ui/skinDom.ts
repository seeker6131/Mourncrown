// 💎 The skin gacha window (rules: src/systems/skinGacha.ts — the server rolls). Class buttons on top (your own class first),
// the two skins of that class side by side (SUPERLEGEND / LIMITED), the guarantee counters, roll 1 / 10, the ℹ chances, the 🎟
// tickets with "buy outright", wear / take off for skins you own, and the last rolls. A result card after each roll.
import { runtime, bus, EV } from '../core/events';
import { act, callServer, isOnline, refused } from '../net/client';
import { skinsOf, SKIN_BY_ID, SKIN_PLATE, type SkinDef } from '../data/skins';
import { SG_PRICE, SG_PRICE10, SG_RATE, SG_SPARK, SG_TICKET_DUP, sgView, ownsSkin, type SGPrize } from '../systems/skinGacha';
import { itemDef } from '../data/items';
import { saveGame } from '../core/save';
import { sfx } from '../audio/sfx';
import { tr } from '../core/i18n';
import type { ClassId } from '../data/classes';

const CLS: [ClassId, string][] = [['sword', '⚔ ดาบ'], ['archer', '🏹 ธนู'], ['mage', '🔮 เวท'], ['cleric', '🛡 แทงค์']];
const urls = import.meta.glob('../assets/td/sk_*_idle.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const idleUrl = (id: string) => urls[`../assets/td/${id}_idle.webp`];
const pct = (x: number) => (Math.round(x * 1000) / 10).toLocaleString() + '%';
let cls: ClassId | null = null, busy = false, showRates = false;

function card(def: SkinDef, owned: boolean, worn: boolean, tickets: number) {
  const lt = def.tier === 'lt', u = idleUrl(def.id), col = lt ? '#ff9cff' : '#ffb84a';
  const pic = u ? `<div style="width:128px;height:128px;margin:0 auto;background:url(${u}) 0 0/1024px 128px no-repeat;image-rendering:pixelated;filter:drop-shadow(0 0 6px ${col})"></div>` : `<div style="width:128px;height:128px;margin:0 auto;display:grid;place-items:center;color:#888;font-size:12px">${tr('กำลังวาด...')}</div>`;
  const plate = `<div style="font:900 11px system-ui;letter-spacing:2px;${lt ? 'background:linear-gradient(90deg,#ff6a6a,#ffd84a,#6aff9a,#6ab8ff,#c08aff);-webkit-background-clip:text;color:transparent' : 'color:#ffc24a;text-shadow:0 0 6px #ff7a1a'}">${SKIN_PLATE[def.tier]}</div>`;
  const act2 = owned ? `<button class="wear" data-id="${def.id}" style="font:700 13px system-ui;padding:6px 10px;border:0;border-radius:8px;background:${worn ? '#4a3a2a' : '#2a6a3a'};color:#fff">${worn ? tr('ถอดสกิน') : tr('สวมสกิน')}</button>`
    : `<button class="spark" data-id="${def.id}" ${tickets < SG_SPARK[def.tier] ? 'disabled' : ''} style="font:700 12px system-ui;padding:6px 10px;border:0;border-radius:8px;background:${tickets < SG_SPARK[def.tier] ? '#3a3440' : '#6a4a10'};color:#fff">🎟 ${tr('แลกเลย')} (${SG_SPARK[def.tier]})</button>`;
  return `<div style="flex:1;min-width:150px;padding:8px;border:1px solid ${col};border-radius:10px;background:rgba(0,0,0,.35);display:grid;gap:4px;justify-items:center">
    ${pic}${plate}<b style="color:#fff;font-size:14px" data-notr>${tr(def.name)}</b>${owned ? `<span style="color:#9fffb0;font-size:12px">✔ ${tr('มีแล้ว')}${worn ? ' • ' + tr('สวมอยู่') : ''}</span>` : ''}${act2}</div>`;
}

function render() {
  const s = runtime.state; if (!s || !cls) return;
  const v = sgView(s, cls), dia = (s as { diamonds?: number }).diamonds ?? 0, on = (s as { skinOn?: Partial<Record<ClassId, string>> }).skinOn?.[cls];
  document.getElementById('mc-skin')?.remove();
  const w = document.createElement('div'); w.id = 'mc-skin';
  w.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(6,4,10,.82);font-family:system-ui,sans-serif';
  const tabs = CLS.map(([c, n]) => `<button class="tab" data-c="${c}" style="flex:1;font:700 13px system-ui;padding:7px 4px;border:0;border-radius:8px;background:${c === cls ? '#8a3aaa' : '#2a2238'};color:#fff">${tr(n)}${c === s.cls ? ' ★' : ''}</button>`).join('');
  const sk = skinsOf(cls);
  const rates = `<div style="font-size:12px;line-height:1.6;color:#d8c8f0;background:rgba(0,0,0,.3);border-radius:8px;padding:8px">
    <b>${tr('โอกาสต่อครั้ง')}</b><br>🌈 LIMITED: ${pct(SG_RATE.lt.base)} • ${tr('การันตีภายใน')} ${SG_RATE.lt.hard} ${tr('ครั้ง')} (${tr('โอกาสเพิ่มขึ้นทุกครั้งหลังครั้งที่')} ${SG_RATE.lt.soft})<br>
    🟧 SUPERLEGEND: ${pct(SG_RATE.sl.base)} • ${tr('การันตีภายใน')} ${SG_RATE.sl.hard} ${tr('ครั้ง')} (${tr('โอกาสเพิ่มขึ้นทุกครั้งหลังครั้งที่')} ${SG_RATE.sl.soft})<br>
    ${tr('ที่เหลือ: ดาว ⭐ / ผลึกมานา / ยาฟื้นพลังใหญ่ / ทอง')}<br>${tr('ทุกครั้งได้ 🎟 1 ใบ • สกินซ้ำได้ 🎟')} ${SG_TICKET_DUP.sl}/${SG_TICKET_DUP.lt} • ${tr('ตัวนับแยกตามอาชีพ ไม่รีเซ็ตเมื่อเปลี่ยนรอบ')}</div>`;
  const hist = v.hist.length ? v.hist.slice(0, 8).map(h => `<span data-notr>${new Date(h.t).toLocaleDateString()} • ${tr(SKIN_BY_ID[h.id]?.name ?? h.id)}</span>`).join('<br>') : tr('ยังไม่มี');
  w.innerHTML = `<div style="width:min(440px,94vw);max-height:90vh;overflow:auto;padding:14px 16px;background:#160f22;border:2px solid #c08aff;border-radius:12px;box-shadow:0 0 40px rgba(192,138,255,.45);color:#f3e6ff;display:grid;gap:9px">
    <b style="font-size:19px;color:#e0c8ff;text-align:center">💎 ${tr('ตู้สุ่มสกิน')}</b>
    <div style="display:flex;gap:6px">${tabs}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${sk.map(d => card(d, ownsSkin(s, d.id), on === d.id, v.tickets)).join('')}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:13px;text-align:center">
      <div style="background:rgba(255,156,255,.12);border-radius:8px;padding:6px">🌈 LIMITED<br><b style="font-size:16px;color:#ff9cff">${tr('อีก')} ${v.lt.left} ${tr('ครั้ง')}</b><br><span style="font-size:11px">${tr('ได้แน่นอน')}</span></div>
      <div style="background:rgba(255,184,74,.12);border-radius:8px;padding:6px">🟧 SUPERLEGEND<br><b style="font-size:16px;color:#ffb84a">${tr('อีก')} ${v.sl.left} ${tr('ครั้ง')}</b><br><span style="font-size:11px">${tr('ได้แน่นอน')}</span></div></div>
    <div style="text-align:center;font-size:13px">🎟 ${tr('ตั๋วสกิน')}: <b>${v.tickets}</b> • 💎 ${dia.toLocaleString()}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
      <button class="r1" ${busy || dia < SG_PRICE ? 'disabled' : ''} style="font:800 15px system-ui;padding:11px;border:0;border-radius:9px;background:${dia < SG_PRICE ? '#3a3440' : '#6a3a9a'};color:#fff">${tr('สุ่ม 1 ครั้ง')}<br>💎${SG_PRICE}</button>
      <button class="r10" ${busy || dia < SG_PRICE10 ? 'disabled' : ''} style="font:800 15px system-ui;padding:11px;border:0;border-radius:9px;background:${dia < SG_PRICE10 ? '#3a3440' : '#a03ab0'};color:#fff">${tr('สุ่ม 10 ครั้ง')}<br>💎${SG_PRICE10}</button></div>
    <button class="rates" style="font:600 13px system-ui;padding:6px;border:0;border-radius:8px;background:#2a2238;color:#d8c8f0">ℹ ${tr('รายละเอียดโอกาส')}</button>${showRates ? rates : ''}
    <div style="font-size:12px;color:#c8b8d8"><b>${tr('ประวัติล่าสุด')}</b><br>${hist}</div>
    <span class="e" style="min-height:16px;font-size:13px;color:#ff8a6a;text-align:center"></span>
    <button class="close" style="font:700 14px system-ui;padding:9px;border:0;border-radius:9px;background:#4a3a2a;color:#fff">${tr('ปิด')}</button></div>`;
  w.setAttribute('data-notr-skip', '');
  document.body.append(w);
  const e = w.querySelector('.e') as HTMLElement;
  w.querySelectorAll<HTMLButtonElement>('.tab').forEach(b => b.onclick = () => { sfx.click(); cls = b.dataset.c as ClassId; render(); });
  (w.querySelector('.rates') as HTMLButtonElement).onclick = () => { showRates = !showRates; render(); };
  (w.querySelector('.close') as HTMLButtonElement).onclick = () => { w.remove(); cls = null; };
  w.querySelectorAll<HTMLButtonElement>('.wear').forEach(b => b.onclick = () => {
    const id = b.dataset.id!, r = act('skinWear', { cls: cls!, id: on === id ? null : id });
    if (refused(r)) { e.textContent = tr('สวมไม่ได้'); return; }
    sfx.click(); saveGame(s); bus.emit(EV.STATE_CHANGED); render();
  });
  w.querySelectorAll<HTMLButtonElement>('.spark').forEach(b => b.onclick = async () => {
    const id = b.dataset.id!, def = SKIN_BY_ID[id];
    if (!confirm(`${tr('แลก')} ${tr(def.name)} ${tr('ด้วยตั๋ว')} 🎟 ${SG_SPARK[def.tier]}?`)) return;
    const r = (isOnline() ? await callServer('sgSpark', { id }) : act('sgSpark', { id })) as { ok?: boolean } | { refused: string };
    if (refused(r)) { e.textContent = tr('แลกไม่สำเร็จ'); return; }
    sfx.levelUp(); saveGame(s); bus.emit(EV.STATE_CHANGED); result([{ skin: id, tier: def.tier }]);
  });
  const roll = async (n: number) => {
    if (busy) return; busy = true; e.textContent = tr('กำลังสุ่ม...');
    const r = (isOnline() ? await callServer('sgRoll', { cls, n }) : act('sgRoll', { cls: cls!, n })) as { prizes: SGPrize[] } | { refused: string };
    busy = false;
    if (refused(r)) { e.textContent = r.refused === 'diamonds' ? tr('เพชรไม่พอ') : tr('สุ่มไม่สำเร็จ ลองใหม่อีกครั้ง'); render(); return; }
    saveGame(s); bus.emit(EV.STATE_CHANGED); result(r.prizes);
  };
  (w.querySelector('.r1') as HTMLButtonElement).onclick = () => roll(1);
  (w.querySelector('.r10') as HTMLButtonElement).onclick = () => roll(10);
}

/** the card after a roll: a skin in big letters with its plate, the small prizes listed */
function result(prizes: SGPrize[]) {
  const big = prizes.filter(p => p.skin), small = prizes.filter(p => !p.skin);
  if (big.length) sfx.levelUp(); else sfx.coin();
  // (the small prizes added up: ⭐ 18 • 💰 4,500 • … — easier to read than ten lines)
  let st = 0, gold = 0; const items = new Map<string, number>();
  for (const p of small) { st += p.stars ?? 0; gold += p.gold ?? 0; if (p.item) items.set(p.item.id, (items.get(p.item.id) ?? 0) + p.item.qty); }
  const sum = [st ? `⭐ ${st}` : '', gold ? `💰 ${gold.toLocaleString()}` : '', ...[...items].map(([id, q]) => `${tr(itemDef(id).name)} x${q}`)].filter(Boolean);
  const s = runtime.state, v = s && cls ? sgView(s, cls) : null;
  const left = !big.length && v ? `<div style="font-size:13px;color:#e0c8ff">${tr('ยังไม่ได้สกิน')} — 🟧 ${tr('อีก')} ${v.sl.left} • 🌈 ${tr('อีก')} ${v.lt.left} ${tr('ครั้ง')} ${tr('ได้แน่นอน')}<br>🎟 +${prizes.length} (${tr('รวม')} ${v.tickets})</div>` : '';
  const w = document.createElement('div'); w.id = 'mc-skinres';
  w.style.cssText = 'position:fixed;inset:0;z-index:61;display:grid;place-items:center;background:rgba(0,0,0,.7);font-family:system-ui,sans-serif';
  w.innerHTML = `<div style="width:min(380px,92vw);padding:16px;background:#1a1028;border:2px solid ${big.length ? '#ffd84a' : '#8a7aa8'};border-radius:12px;color:#fff;display:grid;gap:8px;text-align:center">
    ${big.map(p => { const d = SKIN_BY_ID[p.skin!], u = idleUrl(d.id); return `<div>${u ? `<div style="width:160px;height:160px;margin:0 auto;background:url(${u}) 0 0/1280px 160px no-repeat;image-rendering:pixelated;filter:drop-shadow(0 0 10px ${d.tier === 'lt' ? '#ff9cff' : '#ffb84a'})"></div>` : ''}
      <b style="font-size:22px;color:${d.tier === 'lt' ? '#ff9cff' : '#ffb84a'}">${SKIN_PLATE[d.tier]}!</b><br><b style="font-size:17px" data-notr>${tr(d.name)}</b>${p.dup ? `<br><span style="color:#c8b8d8">${tr('มีแล้ว → ได้ตั๋ว')} 🎟 ${p.dup}</span>` : ''}</div>`; }).join('')}
    ${left}${sum.length ? `<div style="font-size:14px;color:#d8c8f0;line-height:1.7">${sum.join(' • ')}</div>` : ''}
    <button class="ok" style="font:700 15px system-ui;padding:10px;border:0;border-radius:9px;background:#6a3a9a;color:#fff">${tr('ตกลง')}</button></div>`;
  document.body.append(w);
  (w.querySelector('.ok') as HTMLButtonElement).onclick = () => { w.remove(); render(); };
}

export function openSkinGacha(c?: ClassId) {
  const s = runtime.state; if (!s) return;
  cls = c ?? (s.cls !== 'novice' ? s.cls : 'sword'); showRates = false; render();
}
