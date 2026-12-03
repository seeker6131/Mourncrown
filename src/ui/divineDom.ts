// 🌑 The divine lands' windows (director 3 Dec): the map picker (each map's divine power against yours, what it does to
// your damage), the sky dungeon's tier picker and the divine forge. Numbers from systems/divine.ts — the same ones the
// server and the room use.
import { tr } from '../core/i18n';
import type { GameState } from '../core/state';
import { DIV_LANDS, DIV_MAPS, DIV_LV, DIV_REQ_LV } from '../world/stages';
import { paraView } from '../systems/paragon';
import { skyOf, skyMaxTier, skyReq, SKY_RUNS, SKY_TIERS, SKY_LV } from '../systems/divine';
import { divineParts, divK, takeK, DIV_MAP, canBless, FORGE_SET, FORGE_BLESS, FORGE_CROWN, CROWN_TITLE, DP_SET2, DP_SET3, DP_BLESS, DP_BLESS_UPG } from '../systems/divine';
import { countItem } from '../systems/inventory';
import { SETS, fxText } from '../data/sets';
import { itemDef, GEAR_SLOTS } from '../data/items';
import { titlesOf, SPECIAL_TITLES } from '../data/achievements';
import { actServer, refused } from '../net/client';
import { sfx } from '../audio/sfx';
import { bus, EV } from '../core/events';
const SLOT_TH: Record<string, string> = { weapon: 'อาวุธ', armor: 'เกราะ', helmet: 'หมวก', boots: 'รองเท้า', accessory: 'เครื่องประดับ' };
import { hvPick } from '../world/heavenCh';

const box = (id: string, w = 360) => {
  document.getElementById(id)?.remove();
  const o = document.createElement('div'); o.id = id;
  o.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font:600 13px system-ui;padding:8px';
  const b = document.createElement('div');
  b.style.cssText = `background:linear-gradient(180deg,#2a2210,#140f06);border:2px solid #ffe07a;border-radius:14px;padding:10px 12px;width:min(${w}px,96vw);max-height:94vh;overflow-y:auto;color:#fff4d0`;
  o.onclick = e => { if (e.target === o) o.remove(); };
  o.appendChild(b); document.body.appendChild(o); return { o, b };
};
const dpLine = (s: GameState) => { const p = divineParts(s); return `⚜ ${tr('พลังเทพ')} <b style="color:#ffe680">${p.total}</b> <span style="opacity:.75;font-size:11px">(${tr('ร่างเทพ')} ${p.god} • ${tr('ดาว')} ${p.stars} • ${tr('เซ็ต')} ${p.set} • ${tr('ปลุกเทพ')} ${p.bless})</span>`; };

/** the three divine maps: tap one → the channel chooser → go */
export function divMapPick(s: GameState, go: (n: number) => void, all = false, goSky?: (t: number) => void) {
  const { o, b } = box('mc-divpick', 380), dp = divineParts(s).total;
  b.innerHTML = `<div style="font-size:15px;text-align:center;color:#ffe07a">🌑 ${tr('แดนเทพ')}</div><div style="text-align:center;margin:4px 0 8px">${dpLine(s)}</div>`;
  DIV_MAPS.forEach((n, i) => {
    const m = DIV_MAP[i], ok = s.level >= DIV_REQ_LV || all, k = divK(dp, m.req), tk = takeK(dp, m.req), good = dp >= m.req;
    const bt = document.createElement('button'); bt.disabled = !ok;
    bt.style.cssText = `display:block;width:100%;text-align:left;margin:5px 0;padding:8px 10px;border-radius:10px;border:1px solid ${good ? '#ffe07a' : '#8a5a3a'};background:${ok ? 'rgba(60,46,14,.92)' : '#221c16'};color:#fff4d0;font:600 12px system-ui;cursor:pointer`;
    bt.innerHTML = `<b style="font-size:13.5px">${['☁', '⚡', '✨'][i]} ${tr(DIV_LANDS[i].name)}</b> <span style="opacity:.8">• ${tr('มอน')} Lv${DIV_LV[i]}</span><br>`
      + `<span>${tr('ต้องการพลังเทพ')} <b>${m.req}</b> • ${tr('ดาเมจ')} <b style="color:${good ? '#9aff9a' : '#ff8a6a'}">×${k.toFixed(2)}</b>${tk > 1 ? ` • ${tr('โดนแรงขึ้น')} ×${tk.toFixed(2)}` : ''}</span>`
      + (ok ? '' : `<br><span style="color:#ff8a6a">🔒 Lv${DIV_REQ_LV}+</span>`);
    bt.onclick = () => { o.remove(); hvPick(s.level, () => go(n), n); };
    b.appendChild(bt);
  });
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;margin-top:6px';
  const big = (t: string, bg: string, f: () => void) => { const q = document.createElement('button'); q.innerHTML = t; q.style.cssText = `flex:1;padding:8px 6px;border-radius:10px;border:1px solid #ffe07a;background:${bg};color:#fff4d0;font:700 12px system-ui;cursor:pointer`; q.onclick = f; row.appendChild(q); };
  const sk = skyOf(s, Date.now());
  if (goSky) big(`☁ ${tr('บันไดสู่สรวง')}<br><span style="font:500 10.5px system-ui;opacity:.85">${tr('เหลือวันนี้')} ${Math.max(0, SKY_RUNS - sk.used)}/${SKY_RUNS}</span>`, 'linear-gradient(135deg,#3a6a9a,#16283a)', () => { o.remove(); skyPick(s, goSky); });
  big(`⚜ ${tr('เตาหลอมเทพ')}<br><span style="font:500 10.5px system-ui;opacity:.85">🪶 ${countItem(s, 'mat_feather')} ✨ ${countItem(s, 'mat_skylight')} ❤ ${countItem(s, 'mat_godheart')}</span>`, 'linear-gradient(135deg,#7a5a10,#2a1e06)', () => { o.remove(); openForge(s, () => undefined); });
  b.appendChild(row);
  const x = document.createElement('button'); x.textContent = tr('ปิด');
  x.style.cssText = 'display:block;margin:6px auto 0;padding:5px 18px;border-radius:9px;border:1px solid #8a7a4a;background:#2a2210;color:#ffe9b0;font:700 12px system-ui;cursor:pointer';
  x.onclick = () => o.remove(); b.appendChild(x);
}

/** ☁ the sky dungeon's tiers: open ones by stars (one more every 10), each with its divine power and what it gives */
export function skyPick(s: GameState, go: (t: number) => void) {
  const { o, b } = box('mc-skypick', 400), dp = divineParts(s).total, stars = paraView(s).lv, max = skyMaxTier(stars), sk = skyOf(s, Date.now()), left = Math.max(0, SKY_RUNS - sk.used);
  b.innerHTML = `<div style="font-size:15px;text-align:center;color:#bfe8ff">☁ ${tr('บันไดสู่สรวง')}</div>`
    + `<div style="text-align:center;margin:3px 0 6px;font-size:11.5px">${dpLine(s)}<br>⭐ ${stars} → ${tr('ขั้นสูงสุด')} ${max}/${SKY_TIERS} • ${tr('ผ่านสูงสุด')} ${sk.best} • ${tr('เหลือวันนี้')} <b style="color:${left ? '#9aff9a' : '#ff8a6a'}">${left}/${SKY_RUNS}</b></div>`
    + `<div style="font-size:11px;opacity:.8;text-align:center;margin-bottom:6px">${tr('วิ่งไปทางขวา 3 คลื่น แล้วบอส • 5 นาที • บอสคลั่งใน 3 นาที')}</div><div data-g style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px"></div>`;
  const g = b.querySelector('[data-g]')!;
  for (let t = 1; t <= SKY_TIERS; t++) {
    const ok = t <= max && left > 0 && s.level >= SKY_LV, req = skyReq(t), k = divK(dp, req), q = document.createElement('button');
    q.disabled = !ok;
    q.style.cssText = `padding:5px 2px;border-radius:9px;border:1px solid ${t <= sk.best ? '#9aff9a' : ok ? '#bfe8ff' : '#3a3a4a'};background:${ok ? 'rgba(30,60,100,.9)' : '#1a1a22'};color:${ok ? '#e8f6ff' : '#6a6a7a'};font:700 11px system-ui;cursor:pointer;line-height:1.25`;
    q.innerHTML = `${t <= max ? '' : '🔒'}${tr('ขั้น')} ${t}<br><span style="font:500 10px system-ui;color:${dp >= req ? '#9aff9a' : '#ffb08a'}">⚜${req} ×${k.toFixed(1)}</span>${t >= 15 ? '<br>👑' : t >= 10 ? '<br>❤' : ''}`;
    q.onclick = () => { o.remove(); go(t); };
    g.appendChild(q);
  }
  const x = document.createElement('button'); x.textContent = tr('ปิด');
  x.style.cssText = 'display:block;margin:8px auto 0;padding:5px 18px;border-radius:9px;border:1px solid #6a8aaa;background:#16283a;color:#d8f0ff;font:700 12px system-ui;cursor:pointer';
  x.onclick = () => o.remove(); b.appendChild(x);
}

/** ⚜ the divine forge: a set piece (feathers + skylight + gold), bless an SL piece (god hearts + gold), the crown title */
export function openForge(s: GameState, done: () => void) {
  const { o, b } = box('mc-forge', 420);
  const draw = () => {
    const has = (id: string) => countItem(s, id), need = (id: string, n: number) => `<span style="color:${has(id) >= n ? '#9aff9a' : '#ff8a6a'}">${has(id)}/${n}</span>`;
    const g = (n: number) => `<span style="color:${s.gold >= n ? '#9aff9a' : '#ff8a6a'}">💰${n.toLocaleString()}</span>`;
    const sl = s.inventory.filter(canBless), blessed = s.inventory.filter(i => i.dv);
    b.innerHTML = `<div style="font-size:15px;text-align:center;color:#ffe07a">⚜ ${tr('เตาหลอมเทพ')}</div><div style="text-align:center;margin:4px 0 8px">${dpLine(s)}</div>`
      + `<div style="border:1px solid #6a5a2a;border-radius:10px;padding:7px 9px;margin:6px 0"><b>🛡 ${tr('หลอมชิ้นเซ็ตเทพบรรพกาล')}</b> <span style="font-size:11px;opacity:.8">(Legend)</span><br>`
      + `<span style="font-size:11.5px">🪶 ${need('mat_feather', FORGE_SET.mat_feather)} • ✨ ${need('mat_skylight', FORGE_SET.mat_skylight)} • ${g(FORGE_SET.gold)}</span><br>`
      + `<span style="font-size:11px;opacity:.85">${tr('ใส่ 2 ชิ้น')}: ${fxText(SETS.divine.b2)} • ${tr('ใส่ 3 ชิ้น')}: ${fxText(SETS.divine.b3)} • ⚜ +${DP_SET2}/+${DP_SET3} (${tr('ร่างเทพ')} ×2)</span>`
      + `<div data-slots style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px"></div></div>`
      + `<div style="border:1px solid #6a5a2a;border-radius:10px;padding:7px 9px;margin:6px 0"><b>❤ ${tr('ปลุกเทพอุปกรณ์ SL')}</b><br>`
      + `<span style="font-size:11.5px">❤ ${need('mat_godheart', FORGE_BLESS.mat_godheart)} • ${g(FORGE_BLESS.gold)} • ⚜ +${DP_BLESS} (+${DP_BLESS_UPG} ${tr('ต่อขั้นเกิน +10')})</span>`
      + `<div data-sl style="display:flex;flex-direction:column;gap:4px;margin-top:5px"></div>${blessed.length ? `<div style="font-size:11px;opacity:.8;margin-top:4px">✅ ${tr('ปลุกแล้ว')} ${blessed.length}</div>` : ''}</div>`
      + `<div style="border:1px solid #6a5a2a;border-radius:10px;padding:7px 9px;margin:6px 0"><b>👑 ${tr('ฉายา')} ${SPECIAL_TITLES[CROWN_TITLE]}</b><br><span style="font-size:11.5px">👑 ${need('mat_crown', FORGE_CROWN.mat_crown)}</span> <button data-crown style="margin-left:6px;padding:3px 10px;border-radius:8px;border:1px solid #ffe07a;background:#4a3a10;color:#fff4d0;font:700 11px system-ui">${titlesOf(s).includes(CROWN_TITLE) ? '✅' : tr('แลก')}</button></div>`
      + `<button data-x style="display:block;margin:6px auto 0;padding:5px 18px;border-radius:9px;border:1px solid #8a7a4a;background:#2a2210;color:#ffe9b0;font:700 12px system-ui">${tr('ปิด')}</button>`;
    const run = (args: Record<string, unknown>, ok: string) => void actServer('forge', args).then(r => {
      if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, ({ mats: tr('วัตถุดิบไม่พอ'), gold: tr('ทองไม่พอ'), full: tr('กระเป๋าเต็ม'), owned: tr('มีอยู่แล้ว'), level: 'Lv90+' } as Record<string, string>)[r.refused] ?? tr('ไม่สำเร็จ'), '#ff8a8a'); return; }
      sfx.levelUp(); bus.emit(EV.TOAST, ok, '#ffe680'); bus.emit(EV.STATE_CHANGED); done(); draw();
    });
    const slots = b.querySelector('[data-slots]')!;
    for (const sl of GEAR_SLOTS) { const bt = document.createElement('button'); bt.textContent = ({ weapon: '⚔', armor: '🛡', helmet: '⛑', boots: '👢', accessory: '💍' } as Record<string, string>)[sl] + ' ' + tr(SLOT_TH[sl]);
      bt.style.cssText = 'flex:1;min-width:70px;padding:5px 4px;border-radius:8px;border:1px solid #ffe07a;background:#4a3a10;color:#fff4d0;font:700 11px system-ui;cursor:pointer';
      bt.onclick = () => { if (confirm(tr('หลอมชิ้นเซ็ตเทพบรรพกาล') + ` (${tr(SLOT_TH[sl])})?`)) run({ what: 'set', slot: sl }, `🛡 ${tr('ได้ชิ้นเซ็ตเทพบรรพกาล!')}`); }; slots.appendChild(bt); }
    const slb = b.querySelector('[data-sl]')!;
    if (!sl.length) slb.innerHTML = `<span style="font-size:11px;opacity:.7">${tr('ไม่มีอุปกรณ์ SL ที่ปลุกได้')}</span>`;
    for (const it of sl.slice(0, 12)) { const bt = document.createElement('button'); bt.textContent = `✦ ${tr(itemDef(it.id).name)} +${it.upg} → ⚜ +${DP_BLESS + DP_BLESS_UPG * Math.max(0, it.upg - 10)}`;
      bt.style.cssText = 'text-align:left;padding:5px 8px;border-radius:8px;border:1px solid #ff6a7a;background:#3a1418;color:#ffd8d8;font:700 11px system-ui;cursor:pointer';
      bt.onclick = () => { if (confirm(tr('ปลุกเทพ') + ` ${tr(itemDef(it.id).name)}?`)) run({ what: 'bless', uid: it.uid }, `❤ ${tr('ปลุกเทพสำเร็จ!')}`); }; slb.appendChild(bt); }
    (b.querySelector('[data-crown]') as HTMLButtonElement).onclick = () => run({ what: 'crown' }, `👑 ${SPECIAL_TITLES[CROWN_TITLE]}`);
    (b.querySelector('[data-x]') as HTMLButtonElement).onclick = () => o.remove();
  };
  draw();
}
