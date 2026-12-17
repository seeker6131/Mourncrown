// 💎 My skins: the skins this hero owns, per class line, wear / take off. The chests themselves are the 7-day event's window
// (src/ui/skinChest.ts — director 25 Nov); the skins stay after the event.
import { runtime, bus, EV } from '../core/events';
import { act, refused } from '../net/client';
import { skinsOf, SKIN_PLATE, type SkinDef } from '../data/skins';
import { SG_SPARK } from '../systems/skinGacha';
import { saveGame } from '../core/save';
import { openSkinChest, skinEventShown } from './skinChest';
import { sfx } from '../audio/sfx';
import { tr } from '../core/i18n';
import type { ClassId } from '../data/classes';

const CLS: [ClassId, string][] = [['sword', '⚔ ดาบ'], ['archer', '🏹 ธนู'], ['mage', '🔮 เวท'], ['cleric', '🛡 แทงค์'], ['assassin', '🗡 นักฆ่า']];
const urls = import.meta.glob('../assets/td/sk_*_idle.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const idleUrl = (id: string) => urls[`../assets/td/${id}_idle.webp`];
let cls: ClassId | null = null;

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
  const on = (s as { skinOn?: Partial<Record<ClassId, string>> }).skinOn?.[cls], owned = (s as { skins?: string[] }).skins ?? [];
  document.getElementById('mc-skin')?.remove();
  const w = document.createElement('div'); w.id = 'mc-skin';
  w.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(6,4,10,.82);font-family:system-ui,sans-serif';
  const tabs = CLS.map(([c, n]) => `<button class="tab" data-c="${c}" style="flex:1;font:700 13px system-ui;padding:7px 4px;border:0;border-radius:8px;background:${c === cls ? '#8a3aaa' : '#2a2238'};color:#fff">${tr(n)}${c === s.cls ? ' ★' : ''}</button>`).join('');
  const mine = skinsOf(cls).filter(d => owned.includes(d.id));
  w.innerHTML = `<div style="width:min(440px,94vw);max-height:90vh;overflow:auto;padding:14px 16px;background:#160f22;border:2px solid #c08aff;border-radius:12px;box-shadow:0 0 40px rgba(192,138,255,.45);color:#f3e6ff;display:grid;gap:9px">
    <b style="font-size:19px;color:#e0c8ff;text-align:center">💎 ${tr('สกินของฉัน')}</b>
    <div style="display:flex;gap:6px">${tabs}</div>
    ${mine.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${mine.map(d => card(d, true, on === d.id, 0)).join('')}</div>` : `<div style="text-align:center;color:#c8b8d8;font-size:13px">${tr('ยังไม่มีสกินของสายนี้')}</div>`}
    <div style="text-align:center;color:#a898c0;font-size:11px">${tr('สวมได้ทุกที่ ยกเว้นป่าดงดิบ (ออกจากป่าจะใส่ให้อัตโนมัติ)')}</div>
    ${cls !== s.cls && mine.length ? `<div style="text-align:center;color:#c8b8d8;font-size:12px">${tr('สวมได้เมื่อเล่นอาชีพนี้')}</div>` : ''}
    ${skinEventShown() ? `<button class="ev" style="font:800 14px system-ui;padding:10px;border:0;border-radius:9px;background:linear-gradient(180deg,#ff9a3a,#c0451a);color:#fff">🎁 ${tr('อีเวนต์กล่องสมบัติสกิน')}</button>` : ''}
    <span class="e" style="min-height:16px;font-size:13px;color:#ff8a6a;text-align:center"></span>
    <button class="close" style="font:700 14px system-ui;padding:9px;border:0;border-radius:9px;background:#4a3a2a;color:#fff">${tr('ปิด')}</button></div>`;
  w.setAttribute('data-notr-skip', '');
  document.body.append(w);
  const e = w.querySelector('.e') as HTMLElement;
  w.querySelectorAll<HTMLButtonElement>('.tab').forEach(b => b.onclick = () => { sfx.click(); cls = b.dataset.c as ClassId; render(); });
  (w.querySelector('.close') as HTMLButtonElement).onclick = () => { w.remove(); cls = null; };
  w.querySelector<HTMLButtonElement>('.ev')?.addEventListener('click', () => { w.remove(); openSkinChest(cls ?? undefined); cls = null; });
  w.querySelectorAll<HTMLButtonElement>('.wear').forEach(b => b.onclick = () => {
    const id = b.dataset.id!; if (cls !== s.cls) { e.textContent = tr('สวมได้เมื่อเล่นอาชีพนี้'); return; }
    const r = act('skinWear', { cls: cls!, id: on === id ? null : id });
    if (refused(r)) { e.textContent = tr('สวมไม่ได้'); return; }
    sfx.equip(); saveGame(s); bus.emit(EV.STATE_CHANGED); render();
  });
}

export function openSkinGacha(c?: ClassId) {
  const s = runtime.state; if (!s) return;
  cls = c ?? (s.cls !== 'novice' ? s.cls : 'sword'); render();
}
