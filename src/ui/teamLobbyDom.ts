// ⚔ The team room (director 11 Dec, "like a hero pick screen"): a room with a number, up to 4 slots with each hero's
// portrait, the stage the leader picks, the form each hero shows, a chat — and the leader's start sends everyone in at
// once (no waiting for each one to press). Invites are a 30 s card (interested / not now); anyone can also join by the number.
// Rules: systems/party.ts lobby*; the book lives in the chat-world room (server/worker.ts partyOp).
import { tr } from '../core/i18n';
import { bus, EV } from '../core/events';
import type { GameState } from '../core/state';
import CH from '../assets/td/chars.json';
import { TD_LANDS } from '../world/stages';
import { TD_MAPS } from '../systems/teamDungeon';
import { formKeyOf } from '../world/chars';
import { activeTier } from '../systems/stats';
import { formName } from '../data/classes';
import { party, partyAnswer, partyLeave, partySay, lobbyMake, lobbyJoin, lobbySet, lobbyStart, lobbyInvite } from '../net/party';
import { PARTY_MAX } from '../systems/party';
import { sfx } from '../audio/sfx';

const IDLE = import.meta.glob('../assets/td/*_idle.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const ICON = ['🐚', '⚙', '🪞'];
const CLS: Record<string, string> = { sword: '⚔ ดาบ', archer: '🏹 ธนู', mage: '✦ เวท', cleric: '🔨 ค้อน', assassin: '🗡 นักฆ่า', novice: 'ชาวบ้าน' };
const BTN = 'border:0;border-radius:8px;color:#fff;font:700 12px system-ui;padding:7px 10px;cursor:pointer';

/** who I am and who is around (set by the UI scene: the map room's heroes) */
export const lobbyEnv = { me: () => '', nearby: () => [] as { id: string; name: string; lv: number }[] };

/** a hero's portrait: the first frame of the form's standing sheet */
function portrait(fk: string | undefined, cls: string | undefined) {
  const k = fk && (CH as Record<string, unknown>)[fk] ? fk : formKeyOf(cls || 'novice', cls && cls !== 'novice' ? 1 : 0);   // (not told yet: the class's first form)
  const u = IDLE[`../assets/td/${k}_idle.webp`], fs = (CH as Record<string, { idleFs?: number }>)[k]?.idleFs ?? 0;
  if (!u || !fs) return '<div style="width:64px;height:64px;display:flex;align-items:center;justify-content:center;font-size:30px">🧙</div>';
  const sc = 64 / fs;   // (the container clips the sheet to its first frame)
  return `<div style="width:64px;height:64px;overflow:hidden;position:relative"><img src="${u}" style="position:absolute;left:0;top:0;transform-origin:0 0;transform:scale(${sc});image-rendering:pixelated;max-width:none"></div>`;
}

const chatLines: { name: string; text: string }[] = [];
bus.on('chat:line', (l: { ch?: string; name: string; text: string }) => { if (l.ch !== 'party') return; chatLines.push({ name: l.name, text: l.text }); if (chatLines.length > 40) chatLines.shift(); bus.emit('lobby:chat'); });

/** open the room window (makes a room first when I have none) */
export async function openLobby(s: GameState, n: number = TD_MAPS[0]) {
  if (!party.p?.lobby) { const r = await lobbyMake(n); if (!r) return; }
  showLobby(s);
}
/** join a room by its number */
export async function joinLobby(s: GameState, code: string) {
  const r = await lobbyJoin(code); if (!r) return;
  showLobby(s);
}

export function closeLobby() { const o = document.getElementById('mc-lobby'); if (!o) return; (o as unknown as { off?: () => void }).off?.(); o.remove(); }

export function showLobby(s: GameState) {
  closeLobby();
  const o = document.createElement('div'); o.id = 'mc-lobby';
  o.style.cssText = 'position:fixed;inset:0;z-index:61;background:rgba(2,6,10,.78);display:flex;align-items:center;justify-content:center;padding:6px;font:600 12.5px system-ui;color:#e8fff8';
  const b = document.createElement('div');
  b.style.cssText = 'width:min(560px,98vw);max-height:96vh;overflow-y:auto;background:linear-gradient(180deg,#132a3a,#08101a);border:2px solid #7ae8d0;border-radius:14px;padding:10px 12px;box-shadow:0 10px 40px rgba(0,0,0,.7)';
  o.appendChild(b); document.body.appendChild(o);
  // my form: the one I wear; tell the room once
  const myFk = () => formKeyOf(s.cls, activeTier(s), s.look);
  let sentFk = '';
  const syncFk = () => { const k = myFk(); if (k !== sentFk && party.p?.lobby) { sentFk = k; void lobbySet({ fk: k }); } };
  let draft = '';
  const draw = () => {
    const pv = party.p, L = pv?.lobby;
    if (!pv || !L) { closeLobby(); return; }
    const me = lobbyEnv.me(), lead = pv.leader === me, idx = Math.max(0, TD_MAPS.indexOf(L.n as never));
    const slots = Array.from({ length: PARTY_MAX }, (_, i) => {
      const m = pv.members[i];
      if (!m) return `<div style="flex:1;min-width:110px;border:1px dashed #3a5a62;border-radius:10px;padding:8px;text-align:center;opacity:.6"><div style="height:64px;display:flex;align-items:center;justify-content:center;font-size:26px">＋</div>${tr('ว่าง')}</div>`;
      const fk = m.id === me ? myFk() : L.fk[m.id];
      return `<div style="flex:1;min-width:110px;border:2px solid ${m.id === pv.leader ? '#ffd84a' : '#7ae8d0'};border-radius:10px;padding:6px;text-align:center;background:rgba(122,232,208,.07)">
        <div style="display:flex;justify-content:center">${portrait(fk, m.cls)}</div>
        <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.id === pv.leader ? '👑 ' : ''}<b style="color:${m.id === me ? '#ffe7a0' : '#9affd8'}"><span data-notr>${esc(m.name)}</span></b></div>
        <div style="opacity:.8;font-size:11px">Lv${m.lv} • ${tr(CLS[m.cls ?? ''] ?? '—')}</div>
        ${lead && m.id !== me ? `<button data-kick="${m.id}" style="${BTN};background:#6a2a2a;padding:3px 8px;margin-top:3px;font-size:11px">${tr('เชิญออก')}</button>` : ''}
      </div>`;
    }).join('');
    const stages = TD_MAPS.map((n, i) => `<button data-st="${n}" ${lead ? '' : 'disabled'} style="${BTN};flex:1;background:${n === L.n ? 'linear-gradient(135deg,#2a8a7a,#10403a)' : '#16242a'};border:1px solid ${n === L.n ? '#9affd8' : '#2a4a52'};opacity:${lead || n === L.n ? 1 : .55}">${ICON[i]} ${tr('ด่าน')} ${i + 1}<br><span style="font:500 10.5px system-ui">${tr(TD_LANDS[i].name)}</span></button>`).join('');
    const tiers = Array.from({ length: (s.tier ?? 0) + 1 }, (_, t) => t).filter(t => s.cls !== 'novice' || t === 0);
    const near = lobbyEnv.nearby().filter(n => !party.has(n.id)).slice(0, 8);
    b.innerHTML = `<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:16px;color:#7ae8d0">⚔ ${tr('ห้องทีม')} <span style="color:#ffe680">#${esc(L.code)}</span></b>
        <button class="x" style="${BTN};background:#3a3040">✕</button></div>
      <div style="font:500 11px system-ui;opacity:.85;margin:2px 0 8px">${tr('บอกเลขห้องให้เพื่อน แล้วกด "เข้าห้องด้วยเลข" ที่ประตูดันทีม')} • ${pv.members.length}/${PARTY_MAX}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${slots}</div>
      <div style="margin:10px 0 4px;color:#9affd8">${tr('ด่าน')} ${lead ? '' : `<span style="opacity:.7;font:500 11px system-ui">(${tr('หัวหน้าเลือก')})</span>`}</div>
      <div style="display:flex;gap:6px">${stages}</div>
      <div style="margin:10px 0 4px;color:#9affd8">${tr('ร่างที่ใช้')}</div>
      <div style="display:flex;gap:5px;flex-wrap:wrap">${tiers.map(t => `<button data-tier="${t}" style="${BTN};background:${t === activeTier(s) ? '#2a6a8a' : '#1a2a32'};border:1px solid ${t === activeTier(s) ? '#9ad8ff' : '#2a4a52'}">${esc(tr(formName(s.cls as never, t)))}</button>`).join('')}</div>
      ${lead ? `<div style="margin:10px 0 4px;color:#9affd8">${tr('ชวนผู้เล่นในแมพนี้')}</div>
      <div>${near.length ? near.map(n => `<div style="display:flex;align-items:center;gap:6px;padding:3px 0"><span style="flex:1"><span data-notr>${esc(n.name)}</span> <span style="opacity:.7">Lv${n.lv}</span></span><button data-inv="${n.id}" style="${BTN};background:#2f6a3a;padding:4px 10px">${tr('เชิญ')}</button></div>`).join('') : `<div style="opacity:.65;font:500 11.5px system-ui">${tr('ไม่มีผู้เล่นอื่นในแมพนี้ — ส่งเลขห้องให้เพื่อนแทน')}</div>`}</div>` : ''}
      <div style="margin:10px 0 4px;color:#9affd8">💬 ${tr('แชทในห้อง')}</div>
      <div class="log" style="height:84px;overflow-y:auto;background:#0a141a;border:1px solid #23404a;border-radius:8px;padding:5px 7px;font:500 12px system-ui;line-height:1.45">${chatLines.slice(-30).map(l => `<div><b style="color:#9affd8"><span data-notr>${esc(l.name)}</span>:</b> <span data-notr>${esc(l.text)}</span></div>`).join('')}</div>
      <div style="display:flex;gap:6px;margin-top:5px"><input class="say" maxlength="90" placeholder="${tr('พิมพ์ข้อความ...')}" style="flex:1;min-width:0;padding:7px 9px;border-radius:8px;border:1px solid #2a4a52;background:#0c1a20;color:#e8fff8;font:500 13px system-ui"><button class="send" style="${BTN};background:#2a5a7a">${tr('ส่ง')}</button></div>
      <div style="display:flex;gap:8px;margin-top:10px">
        <button class="leave" style="${BTN};background:#5a2a2a;flex:1">${tr('ออกจากห้อง')}</button>
        ${lead ? `<button class="go" ${pv.members.length >= 2 ? '' : 'disabled'} style="${BTN};flex:2;font-size:14px;background:${pv.members.length >= 2 ? 'linear-gradient(135deg,#e0a020,#8a4a08)' : '#3a3a3a'}">⚔ ${tr('เริ่ม!')}${pv.members.length >= 2 ? '' : ` (${tr('ต้องมี 2 คนขึ้นไป')})`}</button>`
          : `<div style="flex:2;text-align:center;align-self:center;opacity:.85">⏳ ${tr('รอหัวหน้ากดเริ่ม')}</div>`}
      </div>`;
    const log = b.querySelector<HTMLDivElement>('.log')!; log.scrollTop = log.scrollHeight;
    const inp = b.querySelector<HTMLInputElement>('.say')!; inp.value = draft; inp.oninput = () => { draft = inp.value; };
    const send = () => { const t = inp.value.trim(); if (!t) return; draft = ''; inp.value = ''; void partySay(t); };
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') send(); };
    b.querySelector<HTMLButtonElement>('.send')!.onclick = send;
    b.querySelector<HTMLButtonElement>('.x')!.onclick = closeLobby;
    b.querySelector<HTMLButtonElement>('.leave')!.onclick = () => { closeLobby(); void partyLeave(); };
    b.querySelector<HTMLButtonElement>('.go')?.addEventListener('click', async e => { (e.currentTarget as HTMLButtonElement).disabled = true; const r = await lobbyStart(); if (!r) draw(); });
    b.querySelectorAll<HTMLButtonElement>('button[data-st]').forEach(q => q.onclick = () => { void lobbySet({ n: Number(q.dataset.st) }); });
    b.querySelectorAll<HTMLButtonElement>('button[data-tier]').forEach(q => q.onclick = () => { s.useTier = Number(q.dataset.tier); bus.emit(EV.STATE_CHANGED); syncFk(); draw(); });
    b.querySelectorAll<HTMLButtonElement>('button[data-inv]').forEach(q => q.onclick = async () => { q.disabled = true; const r = await lobbyInvite(q.dataset.inv!); q.textContent = r ? tr('ส่งแล้ว') : tr('เชิญ'); if (!r) q.disabled = false; });
    b.querySelectorAll<HTMLButtonElement>('button[data-kick]').forEach(q => q.onclick = () => { void import('../net/party').then(m => m.partyKick(q.dataset.kick!)); });
  };
  const onCh = () => draw();
  const go = () => closeLobby();
  bus.on('party:changed', onCh); bus.on('lobby:chat', onCh); bus.on('td:lobbyGo', go);
  (o as unknown as { off: () => void }).off = () => { bus.off('party:changed', onCh); bus.off('lobby:chat', onCh); bus.off('td:lobbyGo', go); };
  syncFk(); draw();
}

/** the 30 s room invite card: "X invites you to team room #1234" — interested / not now */
export function lobbyInviteCard(s: GameState) {
  document.getElementById('mc-pinv')?.remove();
  const inv = party.inv; if (!inv?.lobby) return false;
  const c = document.createElement('div'); c.id = 'mc-pinv';
  c.style.cssText = 'position:fixed;left:50%;top:12vh;transform:translateX(-50%);z-index:62;width:min(330px,92vw);padding:12px;background:linear-gradient(180deg,#14303a,#0a1418);border:2px solid #7ae8d0;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.7);font-family:system-ui,sans-serif;color:#e8fff8';
  const i = Math.max(0, TD_MAPS.indexOf(inv.lobby.n as never));
  c.innerHTML = `<div style="font-size:14.5px;margin-bottom:6px">⚔ <b style="color:#9affd8"><span data-notr>${esc(inv.name)}</span></b> <span style="opacity:.7">Lv${inv.lv}</span><br>${tr('ชวนคุณเข้าห้องดันทีม')} <b style="color:#ffe680">#${esc(inv.lobby.code)}</b></div>
    <div style="font:500 11.5px system-ui;opacity:.85;margin-bottom:8px">${ICON[i]} ${tr('ด่าน')} ${i + 1}: ${tr(TD_LANDS[i]?.name ?? '')}</div>
    <div style="height:4px;background:#23404a;border-radius:3px;overflow:hidden;margin-bottom:8px"><div class="bar" style="height:100%;background:#7ae8d0;width:100%"></div></div>
    <div style="display:flex;gap:8px"><button class="y" style="${BTN};flex:1;background:#2f6a3a;font-size:13px">${tr('สนใจ')} <span class="t"></span></button><button class="n" style="${BTN};flex:1;background:#5a2a2a;font-size:13px">${tr('ยังก่อน')}</button></div>`;
  document.body.append(c);
  const t = c.querySelector<HTMLSpanElement>('.t')!, bar = c.querySelector<HTMLDivElement>('.bar')!, total = Math.max(1000, inv.until - Date.now());
  const tick = setInterval(() => { const left = inv.until - Date.now(); if (left <= 0 || party.inv !== inv) { clearInterval(tick); c.remove(); if (party.inv === inv) party.inv = null; return; } t.textContent = `(${Math.ceil(left / 1000)})`; bar.style.width = `${Math.max(0, left / total * 100)}%`; }, 200);
  sfx.click?.();
  c.querySelector<HTMLButtonElement>('.y')!.onclick = async () => { clearInterval(tick); c.remove(); const r = await partyAnswer(true); if (r && party.p?.lobby) showLobby(s); };
  c.querySelector<HTMLButtonElement>('.n')!.onclick = () => { clearInterval(tick); c.remove(); void partyAnswer(false); };
  return true;
}
