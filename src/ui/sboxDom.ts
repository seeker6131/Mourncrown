// 🎁 Opening Secret Boxes (rules: systems/secretBox.ts, run by the server): open 1 / 10 / all (up to 100 a press); a card
// with what came out — a wing in big gold letters, the small prizes listed. Odds are never shown.
import { runtime, bus, EV } from '../core/events';
import { callServer, isOnline, refused } from '../net/client';
import { countItem } from '../systems/inventory';
import { SBOX, SBOX_MAX, SBOX_PRICE } from '../systems/secretBox';
import { itemDef, RARITY_COLORS } from '../data/items';
import { WING_BY_ID } from '../data/wings';
import { saveGame } from '../core/save';
import { sfx } from '../audio/sfx';

const TIER: Record<string, [string, string]> = { L: ['Legend', '#ffa53a'], SL: ['SL', '#ff4a5a'], X: ['Limited', '#ff9cff'] };
function box(html: string) {
  document.getElementById('mc-sbox')?.remove();
  const w = document.createElement('div'); w.id = 'mc-sbox';
  w.style.cssText = 'position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(6,4,10,.8);font-family:system-ui,sans-serif';
  w.innerHTML = `<div style="width:min(400px,92vw);max-height:86vh;overflow:auto;padding:16px 18px;background:#1a1226;border:2px solid #c08aff;border-radius:12px;box-shadow:0 0 40px rgba(192,138,255,.35);color:#f3e6c4;display:grid;gap:10px;font-size:14px;line-height:1.5;text-align:center">${html}</div>`;
  document.body.append(w); return w;
}
const btn = (cls: string, label: string, bg: string, dis = false) => `<button class="${cls}" ${dis ? 'disabled' : ''} style="font:700 15px system-ui;padding:10px;border:0;border-radius:9px;background:${bg};color:#fff;opacity:${dis ? 0.4 : 1}">${label}</button>`;

export function openSbox() {
  const s = runtime.state; if (!s) return;
  const have = countItem(s, SBOX), max = Math.min(SBOX_MAX, have), dia = (s as { diamonds?: number }).diamonds ?? 0;
  let n = Math.min(1, max);
  const sq = (cls: string, label: string) => `<button class="${cls}" style="width:46px;height:42px;font:800 20px system-ui;border:0;border-radius:9px;background:#3a2a5a;color:#fff">${label}</button>`;
  const w = box(`<b style="font-size:19px;color:#e0c8ff">🎁 ${itemDef(SBOX).name}</b>
    <span>มี <b>${have}</b> กล่อง • เปิดลุ้น <b style="color:#ff4a5a">ปีก SL</b> / <b style="color:#ff9cff">Limited</b> หรือของรางวัล</span>
    <div style="display:flex;gap:8px;align-items:center;justify-content:center">${sq('dn', '−')}<div class="cnt" style="min-width:70px;font:900 26px system-ui;color:#ffe7a0"></div>${sq('up', '+')}
      <button class="all" style="height:42px;padding:0 14px;font:800 15px system-ui;border:0;border-radius:9px;background:#8a3aaa;color:#fff">ALL</button></div>
    <span style="font-size:12px;color:#c8b898">เปิดได้ครั้งละไม่เกิน ${SBOX_MAX} กล่อง • ขายในตลาดได้ • ย่อยไม่ได้</span>
    ${btn('go', '', '#6a3a9a', max < 1)}
    <div style="border-top:1px solid rgba(255,255,255,.12);padding-top:8px;display:grid;gap:6px"><span style="font-size:13px">💎 ซื้อกล่อง <b>${SBOX_PRICE} เพชร</b> ต่อกล่อง (มี 💎${dia}) • ซื้อได้ไม่จำกัด</span>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">${btn('b1', `ซื้อ 1 (💎${SBOX_PRICE})`, '#1f4a6a', dia < SBOX_PRICE)}${btn('b10', `ซื้อ 10 (💎${SBOX_PRICE * 10})`, '#1f4a6a', dia < SBOX_PRICE * 10)}${btn('b50', `ซื้อ 50 (💎${SBOX_PRICE * 50})`, '#1f4a6a', dia < SBOX_PRICE * 50)}</div></div>
    <span class="e" style="min-height:16px;font-size:13px;color:#ff8a6a">${isOnline() ? '' : 'ต้องต่อเซิร์ฟก่อน'}</span>${btn('close', 'ปิด', '#4a3a2a')}`);
  const buy = async (k: number) => {
    if (!isOnline()) return; e.textContent = 'กำลังซื้อ...';
    const r = await callServer('sboxBuy', { n: k }) as { ok?: boolean } | { refused: string };
    if (refused(r)) { e.textContent = r.refused === 'diamonds' ? 'เพชรไม่พอ' : r.refused === 'bag' ? 'กระเป๋าเต็ม' : 'ซื้อไม่สำเร็จ ลองใหม่'; return; }
    sfx.coin(); if (runtime.state) saveGame(runtime.state); bus.emit(EV.STATE_CHANGED); bus.emit(EV.TOAST, `🎁 ซื้อกล่องลับเทวา ${k} กล่อง (−💎${k * SBOX_PRICE})`, '#e0c8ff'); openSbox();
  };
  ([['b1', 1], ['b10', 10], ['b50', 50]] as const).forEach(([c, k]) => { (w.querySelector('.' + c) as HTMLElement).onclick = () => buy(k); });
  const cnt = w.querySelector('.cnt') as HTMLElement, goB = w.querySelector('.go') as HTMLButtonElement, e = w.querySelector('.e') as HTMLElement;
  const draw = () => { cnt.textContent = String(n); goB.textContent = `🎁 เปิด ${n} กล่อง`; goB.disabled = n < 1 || !isOnline(); goB.style.opacity = goB.disabled ? '0.4' : '1'; };
  const set = (v: number) => { n = Math.max(max ? 1 : 0, Math.min(max, v)); draw(); };
  (w.querySelector('.dn') as HTMLElement).onclick = () => { sfx.click(); set(n - 1); };
  (w.querySelector('.up') as HTMLElement).onclick = () => { sfx.click(); set(n + 1); };
  (w.querySelector('.all') as HTMLElement).onclick = () => { sfx.click(); set(max); };
  (w.querySelector('.close') as HTMLElement).onclick = () => w.remove();
  draw();
  goB.onclick = async () => {
    if (!isOnline() || n < 1) return; w.querySelectorAll('button').forEach(b => (b as HTMLButtonElement).disabled = true); e.textContent = 'กำลังเปิด...';
    const r = await callServer('sboxOpen', { n }) as { ok?: boolean; n: number; wings: { id: string; tier: string; stars?: number }[]; items: { id: string; qty: number }[]; gold: number } | { refused: string };
    if (refused(r)) { e.textContent = r.refused === 'bag' ? 'กระเป๋าต้องว่างอย่างน้อย 10 ช่อง' : r.refused === 'box' ? 'กล่องไม่พอ' : 'เปิดไม่สำเร็จ ลองใหม่'; w.querySelectorAll('button').forEach(b => (b as HTMLButtonElement).disabled = false); draw(); return; }
    if (runtime.state) saveGame(runtime.state); bus.emit(EV.STATE_CHANGED); result(r as never);
  };
}

function result(r: { n: number; wings: { id: string; tier: string; stars?: number }[]; items: { id: string; qty: number }[]; gold: number }) {
  const wings = r.wings.map(x => { const [tn, c] = TIER[x.tier] ?? ['', '#fff'], nm = WING_BY_ID[x.id]?.name ?? x.id;
    return `<div style="padding:10px;border-radius:10px;background:linear-gradient(135deg,rgba(255,215,90,.18),rgba(192,138,255,.18));border:2px solid ${c}"><div style="font-size:22px;font-weight:900;color:${c}">🪽 ${nm}</div><div style="font-size:13px">[${tn}]${x.stars ? ` — มีแล้ว → ⭐ ${x.stars}` : ' — ใส่ได้ที่ กระเป๋า → ⛈ ผู้ติดตาม'}</div></div>`; }).join('');
  const items = r.items.map(i => { const d = itemDef(i.id), c = '#' + (RARITY_COLORS[d.rarity] ?? 0xffffff).toString(16).padStart(6, '0'); return `<span style="display:inline-block;margin:2px 8px;color:${c}">${d.name} x${i.qty}</span>`; }).join('');
  const w = box(`<b style="font-size:18px;color:#e0c8ff">🎁 เปิด ${r.n} กล่อง</b>${wings}
    <div style="font-size:14px">${items}${r.gold ? `<span style="display:inline-block;margin:2px 8px;color:#ffd84a">💰 ${r.gold.toLocaleString()} ทอง</span>` : ''}</div>
    ${btn('again', '🎁 เปิดต่อ', '#6a3a9a')}${btn('close', '✔ รับทราบ', '#4a3a2a')}`);
  if (r.wings.length) { sfx.levelUp(); bus.emit('td:fx', 'fx_upgrade_ok'); } else sfx.chest();
  (w.querySelector('.close') as HTMLElement).onclick = () => w.remove();
  (w.querySelector('.again') as HTMLElement).onclick = () => openSbox();
}

/** 📢 someone in the server opened a wing: a big banner on everyone's screen with a glowing aura (director 23 Nov) */
function winBanner(m: { name?: string; wing?: string; tier?: string }) {
  const [tn, c] = TIER[m.tier ?? 'L'] ?? TIER.L;
  if (!document.getElementById('mc-sbw-css')) {
    const st = document.createElement('style'); st.id = 'mc-sbw-css';
    st.textContent = '@keyframes mcSbwIn{0%{transform:translate(-50%,-30px) scale(.8);opacity:0}15%{transform:translate(-50%,0) scale(1.05);opacity:1}25%{transform:translate(-50%,0) scale(1)}88%{opacity:1}100%{opacity:0;transform:translate(-50%,-10px)}}'
      + '@keyframes mcSbwGlow{0%,100%{box-shadow:0 0 18px 4px var(--c),0 0 60px 10px var(--c)}50%{box-shadow:0 0 30px 10px var(--c),0 0 110px 30px var(--c)}}'
      + '@keyframes mcSbwRays{to{transform:translate(-50%,-50%) rotate(360deg)}}';
    document.head.append(st);
  }
  document.getElementById('mc-sbw')?.remove();
  const b = document.createElement('div'); b.id = 'mc-sbw';
  b.style.cssText = `--c:${c}88;position:fixed;left:50%;top:70px;z-index:58;pointer-events:none;animation:mcSbwIn 7s ease forwards;transform:translateX(-50%)`;
  b.innerHTML = `<div style="position:absolute;left:50%;top:50%;width:420px;height:420px;transform:translate(-50%,-50%);background:repeating-conic-gradient(${c}33 0 10deg,transparent 10deg 20deg);border-radius:50%;animation:mcSbwRays 6s linear infinite;mask:radial-gradient(circle,#000 20%,transparent 65%);-webkit-mask:radial-gradient(circle,#000 20%,transparent 65%)"></div>
    <div style="position:relative;padding:12px 26px;border-radius:14px;background:linear-gradient(135deg,rgba(40,20,60,.95),rgba(20,10,30,.95));border:2px solid ${c};animation:mcSbwGlow 1.4s ease-in-out infinite;text-align:center;font-family:system-ui,sans-serif;white-space:nowrap">
      <div style="font:800 13px system-ui;color:#e0c8ff">🎁 กล่องลับเทวา</div>
      <div style="font:900 20px system-ui;color:#fff;text-shadow:0 2px 0 #000">${(m.name ?? '').replace(/[<>&"]/g, '')} ได้ <span style="color:${c}">🪽 ${(m.wing ?? '').replace(/[<>&"]/g, '')}</span></div>
      <div style="font:800 13px system-ui;color:${c}">[${tn}]</div></div>`;
  document.body.append(b);
  sfx.levelUp(); setTimeout(() => b.remove(), 7200);
}
bus.on('sbox:win', winBanner);
