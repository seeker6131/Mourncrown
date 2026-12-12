// 👥 The party window and the invite card (net/party.ts; rules src/systems/party.ts). DOM like the chat window: works the
// same on phones. The window lists the members (where each one is, go to their map), the heroes around me to invite, and
// what a party gives: EXP for friends farming near each other — gold and items stay with whoever earned them.
import { tr } from '../core/i18n';
import { bus } from '../core/events';
import { askTrade } from './tradeDom';
import { party, partyInvite, partyAnswer, partyLeave, partyKick, roomLabel, roomStage, myRoom, follow, setFollow } from '../net/party';
import { PARTY_MAX, partyExpBonus, HAM_DEF, HAM_BOSS, HAM_EXP } from '../systems/party';

const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const BTN = 'border:0;border-radius:7px;color:#fff;font-size:13px;padding:6px 10px;cursor:pointer';

export interface Nearby { id: string; name: string; lv: number }
export function openParty(o: { me: () => string; nearby: () => Nearby[]; online: () => boolean }) {
  if (document.getElementById('mc-party')) { closeParty(); return; }
  const p = document.createElement('div'); p.id = 'mc-party';
  p.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(400px,92vw);max-height:84vh;z-index:31;display:flex;flex-direction:column;background:rgba(14,10,18,.95);border:1px solid #d9b45a;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.6);font-family:system-ui,sans-serif;color:#f3e6c4';
  document.body.append(p);
  const draw = () => {
    const me = o.me(), pv = party.p, lead = pv?.leader === me, near = party.nearNow();
    const mem = (pv?.members ?? []).map(m => {
      const st = roomStage(m.room), self = m.id === me;
      return `<div style="display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:8px;background:#211a26;margin-bottom:4px">
        <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${m.id === pv!.leader ? '👑 ' : ''}<b style="color:${self ? '#ffe7a0' : '#8fffa8'}"><span data-notr>${esc(m.name)}</span></b> <span style="opacity:.7">Lv${m.lv}</span><br><span style="font-size:12px;opacity:.7">📍 ${esc(tr(roomLabel(m.room)))}</span></span>
        ${!self && st && st !== roomStage(myRoom()) ? `<button data-go="${st}" style="${BTN};background:#2f5a8a">${tr('ไปหา')}</button>` : ''}
        ${!self ? `<button data-follow="${m.id}" data-name="${esc(m.name)}" style="${BTN};background:${follow.id === m.id ? '#7a3a6a' : '#3a6a4a'}">${follow.id === m.id ? tr('⏹ เลิกตาม') : tr('👣 ตาม')}</button>` : ''}
        ${!self ? `<button data-trade="${m.id}" data-name="${esc(m.name)}" style="${BTN};background:#8a6a10">${tr('เทรด')}</button>` : ''}
        ${lead && !self ? `<button data-kick="${m.id}" style="${BTN};background:#6a2a2a">${tr('เชิญออก')}</button>` : ''}
      </div>`;
    }).join('');
    const can = !pv || (lead && pv.members.length < PARTY_MAX);
    const list = o.nearby().filter(n => !party.has(n.id)).slice(0, 12);
    const near0 = !o.online() ? tr('ออฟไลน์ — ใช้ปาร์ตี้ไม่ได้') : !list.length ? tr('ไม่มีผู้เล่นอื่นในแมพนี้') : '';
    p.innerHTML = `<div style="display:flex;align-items:center;padding:10px 12px 6px"><b style="flex:1;font-size:16px;color:#ffd84a">🤝 ${tr('ปาร์ตี้')} ${pv ? `(${pv.members.length}/${PARTY_MAX})` : ''}</b><button class="x" style="${BTN};background:#3a3040">✕</button></div>
      <div style="overflow-y:auto;padding:0 12px 10px">
        ${pv ? mem : `<div style="padding:8px 0;opacity:.8">${tr('ยังไม่มีปาร์ตี้ — ชวนผู้เล่นในแมพนี้ได้เลย')}</div>`}
        ${pv && near ? `<div style="margin:4px 0 8px;color:#9fffb0">✨ ${tr('เพื่อนอยู่ใกล้')}: ${near} — EXP +${partyExpBonus(near)}%</div>` : ''}
        ${pv && near && party.hamNow() ? `<div style="margin:-4px 0 8px;color:#ffd08a">🔨 ${tr('ออร่าค้อน')}: DEF +${HAM_DEF}% • ${tr('ตีบอส')} +${HAM_BOSS}% • EXP +${HAM_EXP}%</div>` : ''}
        <div style="margin:10px 0 4px;font-size:13px;color:#d9b45a">${tr('ผู้เล่นในแมพนี้')}</div>
        ${near0 ? `<div style="font-size:13px;opacity:.7">${near0}</div>` : list.map(n => `<div style="display:flex;align-items:center;gap:6px;padding:4px 8px"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><span data-notr>${esc(n.name)}</span> <span style="opacity:.7">Lv${n.lv}</span></span><button data-trade="${n.id}" data-name="${esc(n.name)}" style="${BTN};background:#8a6a10">${tr('เทรด')}</button><button data-inv="${n.id}" ${can ? '' : 'disabled'} style="${BTN};background:${can ? '#2f6a3a' : '#444'}">${tr('เชิญ')}</button></div>`).join('')}
        <div style="margin-top:10px;padding:8px;border-radius:8px;background:#1a1520;font-size:12px;line-height:1.5;opacity:.85">${tr('อยู่ใกล้กันในแมพเดียวกัน ได้ EXP เพิ่มจากมอนที่ตัวเองฆ่า')}: ${tr('เพื่อน 1 คน +10% • 2 คน +15% • 3 คน +20%')}<br>🔨 ${tr('มีสายค้อนอยู่ใกล้ (รวมตัวค้อนเอง): ทั้งปาร์ตี้ได้')} DEF +${HAM_DEF}% • ${tr('ตีบอส')} +${HAM_BOSS}% • EXP +${HAM_EXP}%<br>${tr('ทองและไอเท็มเป็นของคนที่ได้ ไม่มีการแบ่ง')}</div>
        ${pv ? `<button class="leave" style="${BTN};background:#6a2a2a;width:100%;margin-top:10px">${tr('ออกจากปาร์ตี้')}</button>` : ''}
      </div>`;
    p.querySelector<HTMLButtonElement>('.x')!.onclick = closeParty;
    p.querySelector<HTMLButtonElement>('.leave')?.addEventListener('click', () => { void partyLeave(); });
    p.querySelectorAll<HTMLButtonElement>('button[data-inv]').forEach(b => b.onclick = async () => { b.disabled = true; const r = await partyInvite(b.dataset.inv!); b.textContent = r ? tr('ส่งแล้ว') : tr('เชิญ'); if (!r) b.disabled = false; });
    p.querySelectorAll<HTMLButtonElement>('button[data-trade]').forEach(b => b.onclick = () => { closeParty(); void askTrade(b.dataset.trade!, b.dataset.name ?? ''); });   // 🤝 trade (ui/tradeDom.ts)
    p.querySelectorAll<HTMLButtonElement>('button[data-follow]').forEach(b => b.onclick = () => { const id = b.dataset.follow!; if (follow.id === id) setFollow(''); else { setFollow(id, b.dataset.name ?? ''); closeParty(); } });   // 👣 (TopDownScene.followStep)
    p.querySelectorAll<HTMLButtonElement>('button[data-kick]').forEach(b => b.onclick = () => { void partyKick(b.dataset.kick!); });
    p.querySelectorAll<HTMLButtonElement>('button[data-go]').forEach(b => b.onclick = () => { closeParty(); bus.emit('td:goStage', Number(b.dataset.go)); });
  };
  const on = () => draw(); bus.on('party:changed', on); (p as unknown as { off: () => void }).off = () => bus.off('party:changed', on);
  draw();
}
export function closeParty() { const p = document.getElementById('mc-party'); if (!p) return; (p as unknown as { off?: () => void }).off?.(); p.remove(); }

/** the invite card: "X invites you" with join / no, and a countdown */
export function inviteCard() {
  document.getElementById('mc-pinv')?.remove();
  const inv = party.inv; if (!inv) return;
  const c = document.createElement('div'); c.id = 'mc-pinv';
  c.style.cssText = 'position:fixed;left:50%;top:12vh;transform:translateX(-50%);z-index:32;width:min(320px,90vw);padding:12px;background:rgba(14,10,18,.95);border:1px solid #8fffa8;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.6);font-family:system-ui,sans-serif;color:#f3e6c4;text-align:center';
  c.innerHTML = `<div style="font-size:15px;margin-bottom:8px">🤝 <b style="color:#8fffa8"><span data-notr>${esc(inv.name)}</span></b> <span style="opacity:.7">Lv${inv.lv}</span><br>${tr('ชวนคุณเข้าปาร์ตี้')}</div>
    <div style="display:flex;gap:8px"><button class="y" style="${BTN};flex:1;background:#2f6a3a">${tr('เข้าร่วม')} <span class="t"></span></button><button class="n" style="${BTN};flex:1;background:#5a2a2a">${tr('ปฏิเสธ')}</button></div>`;
  document.body.append(c);
  const t = c.querySelector<HTMLSpanElement>('.t')!;
  const tick = setInterval(() => { const left = Math.ceil((inv.until - Date.now()) / 1000); if (left <= 0 || party.inv !== inv) { clearInterval(tick); c.remove(); if (party.inv === inv) party.inv = null; return; } t.textContent = `(${left})`; }, 250);
  c.querySelector<HTMLButtonElement>('.y')!.onclick = () => { clearInterval(tick); c.remove(); void partyAnswer(true); };
  c.querySelector<HTMLButtonElement>('.n')!.onclick = () => { clearInterval(tick); c.remove(); void partyAnswer(false); };
}
