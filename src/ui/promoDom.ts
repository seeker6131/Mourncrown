// 📣 The post-to-promote event window (director 30 Nov: "a glowing sign button: event — come get SL"). How to take part, the
// odds exactly as the server uses them (systems/promoBox.ts PROMO_RATES), the boxes the hero has, open 1 / 10 / all. The
// server opens the boxes (server/worker.ts promoOpen); gear arrives in the mailbox. The back office turns the event on / off.
import { runtime, bus, EV } from '../core/events';
import { callServer, isOnline, refused } from '../net/client';
import { promoPost, promoMine } from '../net/cloud';
import { countItem } from '../systems/inventory';
import { PROMO, PROMO_MAX, PROMO_PER_POST, PROMO_RATES, type PromoResult } from '../systems/promoBox';
import { itemDef } from '../data/items';
import { SETS } from '../data/sets';
import { iconUrl } from '../core/gameRef';
import { saveGame } from '../core/save';
import { sfx } from '../audio/sfx';
import { tr } from '../core/i18n';

/** is the event on (asked from the server on start and every few minutes) */
export const promoEv = { on: false };
export async function refreshPromo() {
  if (!isOnline()) return;
  try { const r = await callServer('promoInfo', {}) as { on?: boolean } | { refused: string }; if (!r || refused(r)) return; const was = promoEv.on; promoEv.on = !!(r as { on?: boolean }).on; if (was !== promoEv.on) bus.emit('promoev'); } catch { /* next time */ }
}

const CSS = `
#mc-promo{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(6,4,10,.82);font-family:system-ui,sans-serif}
#mc-promo .bx{width:min(520px,94vw);max-height:96vh;overflow:auto;padding:8px 12px;background:linear-gradient(180deg,#2a1218,#160a10);border:2px solid #ffb347;border-radius:14px;box-shadow:0 0 34px rgba(255,120,60,.4);color:#f3e6c4;display:grid;gap:6px;font-size:12.5px;line-height:1.3}
#mc-promo .hd{display:flex;align-items:center;gap:8px}
#mc-promo .hd b{font-size:16px;background:linear-gradient(90deg,#ffe07a,#ff7a4a,#ffe07a);-webkit-background-clip:text;background-clip:text;color:transparent;animation:mcPrSh 2.4s linear infinite;background-size:200% 100%}
@keyframes mcPrSh{to{background-position:200% 0}}
@keyframes mcPrHot{50%{transform:scale(1.07);box-shadow:0 0 14px rgba(255,90,40,.8)}}
#mc-promo .hot{animation:mcPrHot 1s ease-in-out infinite}
#mc-promo .pill{padding:2px 8px;border-radius:99px;background:rgba(255,80,60,.2);border:1px solid #ff7a4a;color:#ffd0a0;font-weight:800;font-size:11.5px;white-space:nowrap}
#mc-promo .tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
#mc-promo .tabs button{background:#3a1e22;color:#d8c0a0;padding:7px 4px;font-size:13px}
#mc-promo .tabs button.on{background:linear-gradient(180deg,#ff8a3a,#b03a1a);color:#fff}
#mc-promo .card{background:rgba(255,255,255,.05);border:1px solid rgba(255,190,110,.3);border-radius:10px;padding:6px 9px;display:grid;gap:5px}
#mc-promo .steps{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;text-align:center;font-size:11.5px;color:#e8d8b8}
#mc-promo .steps div{background:rgba(0,0,0,.25);border-radius:8px;padding:5px 3px}
#mc-promo .steps b{display:block;color:#ffe07a;font-size:13px}
#mc-promo .plats{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
#mc-promo .plats button{background:#2a2228;border:2px solid transparent;font-size:13px;padding:7px 4px}
#mc-promo .plats button.on{border-color:#ffe07a;box-shadow:0 0 10px rgba(255,220,120,.4)}
#mc-promo input.lk{width:100%;box-sizing:border-box;padding:7px 9px;border-radius:8px;border:1px solid #6a4a3a;background:#120a0c;color:#f3e6c4;font-size:12.5px}
#mc-promo .links{display:grid;grid-template-columns:1fr 1fr;gap:4px}#mc-promo .links div{display:flex;align-items:center;gap:6px;background:rgba(0,0,0,.25);border-radius:8px;padding:4px 6px;font-size:12px}#mc-promo .links b{flex:1;color:#9fd4ff;word-break:break-all;font-size:11px}#mc-promo .links button{padding:3px 7px;font-size:11.5px;background:#2a4a6a}
#mc-promo .att{display:flex;gap:8px;align-items:center}
#mc-promo .att label{flex:1;text-align:center;padding:8px;border-radius:9px;background:#2a3a5a;color:#fff;font-weight:700;cursor:pointer}
#mc-promo .att img{height:46px;border-radius:6px;border:1px solid #ffb347}
#mc-promo .mine{display:grid;gap:3px;font-size:11.5px}
#mc-promo .mine div{display:flex;justify-content:space-between;gap:6px;padding:3px 6px;background:rgba(0,0,0,.22);border-radius:6px}
#mc-promo table{width:100%;border-collapse:collapse;font-size:12.5px}#mc-promo td{padding:2px 4px;border-bottom:1px solid rgba(255,255,255,.07)}
#mc-promo td.p{text-align:right;font-weight:800;color:#ffe07a}
#mc-promo .ic{width:18px;height:18px;image-rendering:pixelated;vertical-align:middle;margin-right:4px}
#mc-promo button{font:700 14px system-ui;padding:8px 10px;border:0;border-radius:9px;color:#fff;cursor:pointer}
#mc-promo button:disabled{opacity:.4}
#mc-promo .go{background:linear-gradient(180deg,#ff8a3a,#b03a1a);font-size:15px}
#mc-promo .e{min-height:15px;font-size:12px;color:#ff8a6a;text-align:center}
#mc-promo .win{padding:8px;border-radius:10px;background:linear-gradient(135deg,rgba(255,215,90,.2),rgba(255,74,90,.2));border:2px solid #ff4a5a;font-size:16px;font-weight:900;color:#ff6a7a;text-align:center}`;
const NAME: Record<string, string> = { sl: 'อุปกรณ์ระดับ SL (ตรงอาชีพ)', set: 'เซ็ต Legend ครบชุด 3 ชิ้น', gold: 'ทอง 20,000-50,000' };
const COL: Record<string, string> = { sl: '#ff4a5a', set: '#ffa53a' };
const icon = (id: string) => { const u = iconUrl(itemDef(id).icon ?? ''); return u ? `<img class="ic" src="${u}">` : ''; };
const ICON_OF: Record<string, string> = { sl: 'sword5', set: 'armor4', gold: '' };
const rowName = (k: string, qty?: number) => NAME[k] ? tr(NAME[k]) : `${itemDef(k).name}${qty && qty > 1 ? ' x' + qty : ''}`;
const rowIcon = (k: string) => { if (k in ICON_OF) { const u = ICON_OF[k] ? iconUrl(ICON_OF[k]) : ''; return u ? `<img class="ic" src="${u}">` : k === 'gold' ? '💰 ' : ''; } return icon(k); };
/** (director 1 Dec) the links a post should carry — copied with one tap */
const LINKS: [string, string][] = [[tr('🎮 เกม'), 'https://mourncrown.com'], ['💬 Discord', 'https://discord.gg/VVhnEKBAe']];
const PLAT: Record<string, [string, string]> = { fb: ['Facebook', '#1877f2'], tt: ['TikTok', '#111'], yt: ['YouTube', '#e62117'] };
const ST: Record<string, [string, string]> = { wait: ['⏳ รอตรวจ', '#ffd84a'], ok: ['✅ ผ่าน', '#7aff8a'], no: ['❌ ไม่ผ่าน', '#ff7a6a'] };
const ERR: Record<string, string> = { closed: 'อีเวนต์ปิดแล้ว', wait: 'รอแอดมินตรวจโพสต์ก่อนหน้าก่อน (รอได้ 5 โพสต์)', day: 'ส่งครบ 20 โพสต์ในวันนี้แล้ว', big: 'รูปใหญ่เกิน', image: 'รูปไม่ถูกต้อง', plat: 'เลือกช่องทางก่อน', login: 'ต้องต่อเซิร์ฟก่อน', net: 'ส่งไม่สำเร็จ ลองใหม่' };

function shell(html: string) {
  if (!document.getElementById('mc-promo-css')) { const st = document.createElement('style'); st.id = 'mc-promo-css'; st.textContent = CSS; document.head.append(st); }
  document.getElementById('mc-promo')?.remove();
  const w = document.createElement('div'); w.id = 'mc-promo'; w.innerHTML = `<div class="bx">${html}</div>`;
  w.addEventListener('pointerdown', e => { if (e.target === w) w.remove(); });
  document.body.append(w); return w;
}
/** the post picture made smaller → base64 JPEG (under ~650 KB of text) */
async function shrink(f: File): Promise<string> {
  const url = URL.createObjectURL(f);
  try {
    const im = new Image(); await new Promise<void>((ok, bad) => { im.onload = () => ok(); im.onerror = () => bad(new Error('img')); im.src = url; });
    for (const [side, q] of [[1280, 0.75], [1000, 0.65], [800, 0.55], [640, 0.5]] as const) {
      const k = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/jpeg', q); if (d.length < 650_000) return d;
    }
    return '';
  } finally { URL.revokeObjectURL(url); }
}

let tab: 'send' | 'open' | 'rate' = 'send';
/** open n boxes now (the bag's buttons and the window's) → the result card */
export async function openPromoN(n: number, e?: HTMLElement) {
  if (!isOnline() || n < 1) { bus.emit(EV.TOAST, tr('ต้องต่อเซิร์ฟก่อน'), '#ff8a6a'); return; }
  if (e) e.textContent = tr('กำลังเปิด...');
  const r = await callServer('promoOpen', { n }) as ({ ok: true } & PromoResult) | { refused: string };
  if (refused(r)) { const m = r.refused === 'box' ? tr('กล่องไม่พอ') : tr('เปิดไม่สำเร็จ ลองใหม่'); if (e) e.textContent = m; else bus.emit(EV.TOAST, m, '#ff8a6a'); return; }
  if (runtime.state) saveGame(runtime.state); bus.emit(EV.STATE_CHANGED); result(r as PromoResult);
}

export function openPromo(start?: 'send' | 'open' | 'rate') {
  const s = runtime.state; if (!s) return;
  if (start) tab = start;
  const have = countItem(s, PROMO);
  const w = shell(`<div class="hd">${icon(PROMO)}<b>📣 ${tr('อีเวนต์โพสต์ชวนเพื่อน • เชิญรับ SL')}</b><span class="pill hot" style="margin-left:auto">🔥 ${tr('รีบเลย! จำนวนจำกัด')}</span><button class="x" style="padding:2px 9px;background:#4a3a2a">✕</button></div>
    <div class="tabs"><button data-t="send">📤 ${tr('ส่งโพสต์')}</button><button data-t="open">🎁 ${tr('เปิดกล่อง')} (${have})</button><button data-t="rate">📊 ${tr('โอกาส')}</button></div>
    <div class="body"></div>`);
  const body = w.querySelector('.body') as HTMLElement;
  (w.querySelector('.x') as HTMLElement).onclick = () => w.remove();
  w.querySelectorAll<HTMLButtonElement>('.tabs button').forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.onclick = () => { sfx.click(); tab = b.dataset.t as typeof tab; openPromo(); }; });
  let mine: Awaited<ReturnType<typeof promoMine>> = null;
  void promoMine().then(m => { mine = m; if (body.isConnected && tab === 'send') drawMine(); });
  const drawMine = () => { const el = body.querySelector('.mine') as HTMLElement | null; if (!el) return;
    el.innerHTML = mine?.rows.length ? mine.rows.slice(0, 5).map(r => { const [st, c] = ST[r.status] ?? ST.wait; return `<div><span>${new Date(r.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} • ${PLAT[r.plat]?.[0] ?? r.plat}</span><b style="color:${c}">${tr(st)}${r.status === 'ok' && r.posts ? ` +${r.posts * PROMO_PER_POST} ${tr('กล่อง')}` : ''}</b></div>`; }).join('') : `<span style="color:#a89878">${tr('ยังไม่เคยส่งโพสต์')}</span>`; };
  if (tab === 'send') {
    let plat = '', img = '';
    body.innerHTML = `<div class="card"><div class="steps"><div><b>1</b>${tr('โพสต์ชวนเพื่อน + รูปในเกม + ลิงก์ mourncrown.com')}</div><div><b>2</b>${tr('แคปให้เห็นทั้งโพสต์ แคปชั่น และลิงก์')}</div><div><b>3</b>${tr(`แอดมินตรวจ ได้ ${PROMO_PER_POST} กล่องทางจดหมาย`)}</div></div>
      <div class="plats">${Object.entries(PLAT).map(([k, [n, c]]) => `<button data-p="${k}" style="background:${c}">${n}</button>`).join('')}</div>
      <input class="lk" placeholder="${tr('ลิงก์โพสต์ (ไม่ใส่ก็ได้)')}" maxlength="300">
      <div style="font-size:11.5px;color:#ffd0a0;background:rgba(255,120,60,.12);border:1px dashed #ff9a5a;border-radius:8px;padding:5px 8px">📸 ${tr('รูปที่แคปต้องเห็น: ① โพสต์ของคุณ ② แคปชั่นชวนเล่น ③ ลิงก์ mourncrown.com ในโพสต์ — ไม่ครบแอดมินไม่ผ่านนะ')}</div>
      <div class="links">${LINKS.map(([n, u]) => `<div><span>${n}</span><b>${u.replace('https://', '')}</b><button data-cp="${u}">📋 ${tr('คัดลอก')}</button></div>`).join('')}</div>
      <div class="att"><label>📎 ${tr('แนบรูปโพสต์')}<input type="file" accept="image/*" style="display:none"></label><img class="pv" style="display:none"></div>
      <button class="go send">📤 ${tr('ส่งให้แอดมินตรวจ')}</button><div class="e">${isOnline() ? '' : tr('ต้องต่อเซิร์ฟก่อน')}</div></div>
      <div class="card"><b style="color:#ffe07a">${tr('โพสต์ของฉัน')}</b><div class="mine"></div></div>`;
    const e = body.querySelector('.e') as HTMLElement, pv = body.querySelector('.pv') as HTMLImageElement, go = body.querySelector('.send') as HTMLButtonElement;
    body.querySelectorAll<HTMLButtonElement>('.links button').forEach(b => b.onclick = () => { const u = b.dataset.cp!; const done = () => { sfx.click(); bus.emit(EV.TOAST, `📋 ${tr('คัดลอกแล้ว')}: ${u}`, '#9fffb0'); }; navigator.clipboard?.writeText(u).then(done, () => window.prompt(tr('คัดลอกลิงก์นี้'), u)) ?? window.prompt(tr('คัดลอกลิงก์นี้'), u); });
    body.querySelectorAll<HTMLButtonElement>('.plats button').forEach(b => b.onclick = () => { sfx.click(); plat = b.dataset.p!; body.querySelectorAll('.plats button').forEach(x => x.classList.toggle('on', x === b)); });
    (body.querySelector('input[type=file]') as HTMLInputElement).onchange = async ev => {
      const f = (ev.target as HTMLInputElement).files?.[0]; if (!f) return; e.textContent = tr('กำลังย่อรูป...');
      try { img = await shrink(f); } catch { img = ''; }
      e.textContent = img ? '' : tr('รูปนี้ใช้ไม่ได้ ลองรูปอื่น'); if (img) { pv.src = img; pv.style.display = ''; }
    };
    go.onclick = async () => {
      if (!plat) { e.textContent = tr('เลือกช่องทางก่อน'); return; }
      if (!img) { e.textContent = tr('แนบรูปโพสต์ก่อน'); return; }
      go.disabled = true; e.textContent = tr('กำลังส่ง...');
      const r = await promoPost(plat, (body.querySelector('.lk') as HTMLInputElement).value.trim(), img);
      if ('error' in r) { e.textContent = tr(ERR[r.error] ?? 'ส่งไม่สำเร็จ ลองใหม่'); go.disabled = false; return; }
      sfx.coin(); bus.emit(EV.TOAST, tr('📤 ส่งแล้ว! รอแอดมินตรวจ — ผ่านแล้วกล่องจะเข้าจดหมาย'), '#9fffb0'); openPromo('send');
    };
    drawMine();
  } else if (tab === 'open') {
    body.innerHTML = `<div class="card" style="text-align:center"><div>${tr('มีกล่อง')} <b style="font-size:24px;color:#ffe07a">${have}</b> ${tr('กล่อง')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
        <button class="o1" style="background:#8a2a2a" ${have < 1 ? 'disabled' : ''}>🎁 ${tr('เปิด 1')}</button>
        <button class="o10" style="background:#a0402a" ${have < 10 ? 'disabled' : ''}>🎁 ${tr('เปิด 10')}</button>
        <button class="oa go" ${have < 1 ? 'disabled' : ''}>🎁 ${tr('เปิดทั้งหมด')}</button></div>
      <div class="e">${isOnline() ? '' : tr('ต้องต่อเซิร์ฟก่อน')}</div>
      <span style="font-size:11.5px;color:#c8b898">${tr('เปิดจากกระเป๋าได้เลย • อุปกรณ์ส่งเข้ากล่องจดหมาย • กล่องซื้อขาย/แลกไม่ได้')}</span></div>`;
    const e = body.querySelector('.e') as HTMLElement, all = body.querySelectorAll('button');
    const open = (n: number) => { all.forEach(b => (b as HTMLButtonElement).disabled = true); void openPromoN(n, e).then(() => { if (w.isConnected && e.textContent && !e.textContent.includes('...')) all.forEach(b => (b as HTMLButtonElement).disabled = false); }); };
    (body.querySelector('.o1') as HTMLElement).onclick = () => open(1);
    (body.querySelector('.o10') as HTMLElement).onclick = () => open(10);
    (body.querySelector('.oa') as HTMLElement).onclick = () => open(Math.min(PROMO_MAX, have));
  } else {
    body.innerHTML = `<div class="card"><table>${PROMO_RATES.map(x => `<tr><td style="color:${COL[x.k] ?? '#f3e6c4'}">${rowIcon(x.k)}${rowName(x.k, x.qty)}</td><td class="p">${x.pct}%</td></tr>`).join('')}</table>
      <span style="font-size:11.5px;color:#c8b898">${tr('อัตราจริงที่เซิร์ฟใช้ทุกกล่อง')}</span></div>`;
  }
}

function result(r: PromoResult) {
  const big = [...r.sl.map(x => `<div class="win">${icon(x.id)}${tr('อุปกรณ์ SL')}: ${itemDef(x.id).name}</div>`),
    ...r.sets.map(x => `<div class="win" style="border-color:#ffa53a;color:#ffb85a">🛡 ${tr('เซ็ต Legend ครบชุด')}: ${SETS[x.set]?.name ?? x.set}</div>`)].join('');
  const items = r.items.map(i => `<span style="display:inline-block;margin:2px 8px">${icon(i.id)}${itemDef(i.id).name} x${i.qty}</span>`).join('');
  const w = shell(`<div class="hd">${icon(PROMO)}<b>🎁 ${tr('เปิด')} ${r.n} ${tr('กล่อง')}</b></div>${big}
    <div style="text-align:center">${items}${r.gold ? `<span style="display:inline-block;margin:2px 8px;color:#ffd84a">💰 ${r.gold.toLocaleString()} ${tr('ทอง')}</span>` : ''}</div>
    ${r.mailed ? `<div style="text-align:center;color:#9fffb0">📬 ${tr('อุปกรณ์อยู่ในกล่องจดหมาย — เมนู → จดหมาย กดรับได้เลย')}</div>` : ''}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><button class="again" style="background:#8a2a2a">🎁 ${tr('เปิดต่อ')}</button><button class="close" style="background:#4a3a2a">✔ ${tr('รับทราบ')}</button></div>`);
  if (r.sl.length || r.sets.length) { sfx.levelUp(); bus.emit('td:fx', 'fx_upgrade_ok'); } else sfx.chest();
  (w.querySelector('.close') as HTMLElement).onclick = () => w.remove();
  (w.querySelector('.again') as HTMLElement).onclick = () => openPromo('open');
}
