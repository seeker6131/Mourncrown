// 🌑 The divine lands' windows (director 3 Dec): the map picker (each map's divine power against yours, what it does to
// your damage), the sky dungeon's tier picker and the divine forge. Numbers from systems/divine.ts — the same ones the
// server and the room use.
import { tr } from '../core/i18n';
import type { GameState } from '../core/state';
import { DIV_LANDS, DIV_MAPS, DIV_LV, DIV_REQ_LV, DIV_GOOD_LV } from '../world/stages';
import { paraView } from '../systems/paragon';
import { skyOf, skyMaxTier, skyReq, OLD_DIV, SKY_RUNS, SKY_TIERS, SKY_LV } from '../systems/divine';
import { divineParts, divK, takeK, DIV_MAP, FORGE_CROWN, CROWN_TITLE, AWAKE_COST, AWAKE_FODDER, slotFodder, AWAKE_LV, AWAKE_MAX, AWAKE_PCT, pieceDp, DP_SLOT } from '../systems/divine';
import { slotStage, dvAffects } from '../systems/dvSlots';
import { iconUrl } from '../core/gameRef';
import { GEAR_SLOTS } from '../data/items';
import dslotUrl from '../assets/ui/dslot.webp?url';
import { countItem } from '../systems/inventory';
import { itemDef, SLOT_TH, type EquipSlot } from '../data/items';
import { titlesOf, SPECIAL_TITLES } from '../data/achievements';
import { actServer, refused } from '../net/client';
import { sfx } from '../audio/sfx';
import { bus, EV } from '../core/events';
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
const dpLine = (s: GameState) => { const p = divineParts(s); return `⚜ ${tr('พลังเทพ')} <b style="color:#ffe680">${p.total}</b> <span style="opacity:.75;font-size:11px">(${tr('เลเวล')} ${p.lv} • ${tr('ร่างเทพ')} ${p.god} • ${tr('ดาว')} ${p.stars} • ${tr('อุปกรณ์')} ${p.gear}${p.full ? ` • ${tr('ครบเซ็ต 5 ชิ้น')} +${p.full}` : ''})</span>`; };

/** the three divine maps: tap one → the channel chooser → go */
export function divMapPick(s: GameState, go: (n: number) => void, all = false, goSky?: (t: number) => void) {
  const { o, b } = box('mc-divpick', 380), dp = divineParts(s).total;
  b.innerHTML = `<div style="font-size:15px;text-align:center;color:#ffe07a">🌑 ${tr('แดนเทพ')}</div><div style="text-align:center;margin:4px 0 8px">${dpLine(s)}</div>`;
  DIV_MAPS.forEach((n, i) => {
    const m = DIV_MAP[i], ok = s.level >= DIV_REQ_LV || all, k = divK(dp, m.req), tk = takeK(dp, m.req), good = dp >= m.req;
    const bt = document.createElement('button'); bt.disabled = !ok;
    bt.style.cssText = `display:block;width:100%;text-align:left;margin:5px 0;padding:8px 10px;border-radius:10px;border:1px solid ${good ? '#ffe07a' : '#8a5a3a'};background:${ok ? 'rgba(60,46,14,.92)' : '#221c16'};color:#fff4d0;font:600 12px system-ui;cursor:pointer`;
    bt.innerHTML = `<b style="font-size:13.5px">${['☁', '⚡', '✨', '🌌'][i]} ${tr(DIV_LANDS[i].name)}</b> <span style="opacity:.8">• ${tr('มอน')} Lv${DIV_LV[i]}</span><br>`
      + `<span>${tr('ต้องการพลังเทพ')} <b>${m.req}</b> • ${tr('ดาเมจ')} <b style="color:${good ? '#9aff9a' : '#ff8a6a'}">×${k.toFixed(2)}</b>${tk > 1 ? ` • ${tr('โดนแรงขึ้น')} ×${tk.toFixed(2)}` : ''}</span>`
      + (s.level >= DIV_GOOD_LV ? '' : `<br><span style="color:#ffb060">⚠ ${tr('แนะนำ')} Lv${DIV_GOOD_LV}+</span>`);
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
    const ok = t <= max && left > 0 && s.level >= SKY_LV, req = skyReq(t), k = divK(dp, req, OLD_DIV), q = document.createElement('button');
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

/** ⚜ the divine forge (director 3 Dec): awaken a Legend / SL piece (Lv100+, 5 stages: feathers + gold), the crown title */
export function openForge(s: GameState, done: () => void) {
  const { o, b } = box('mc-forge', 420);
  const draw = () => {
    const has = (id: string) => countItem(s, id), need = (id: string, n: number) => `<span style="color:${has(id) >= n ? '#9aff9a' : '#ff8a6a'}">${has(id)}/${n}</span>`;
    const g = (n: number) => `<span style="color:${s.gold >= n ? '#9aff9a' : '#ff8a6a'}">💰${n.toLocaleString()}</span>`;
    const lvOk = s.level >= AWAKE_LV;
    b.innerHTML = `<div style="font-size:15px;text-align:center;color:#ffe07a">⚜ ${tr('เตาหลอมเทพ')}</div><div style="text-align:center;margin:4px 0 8px">${dpLine(s)}</div>`
      + `<div style="border:1px solid #6a5a2a;border-radius:10px;padding:7px 9px;margin:6px 0"><b>✦ ${tr('ทำขั้นช่องตัวละคร')}</b> <span style="font-size:11px;opacity:.8">(Lv${AWAKE_LV}+)</span><br>`
      + `<span style="font-size:11px;opacity:.85">${tr('ขั้นติดที่ตัวละคร เปลี่ยนอุปกรณ์ไม่เสียขั้น')} • ${tr('ของ L / SL ที่ใส่ช่องนั้น')} +${AWAKE_PCT}% ${tr('ต่อขั้น')} • ⚜ ${tr('พลังเทพ')} +${DP_SLOT} ${tr('ต่อขั้น')} (${tr('ไม่ต้องใส่ของ')}) • 🔥 ${tr('เผา L / SL ช่องเดียวกัน')} ${AWAKE_FODDER.join('/')}</span>`
      + (lvOk ? '' : `<div style="color:#ff8a6a;font-size:11.5px;margin-top:3px">🔒 ${tr('ปลดล็อคที่')} Lv${AWAKE_LV}</div>`)
      + `<div data-sl style="display:flex;flex-direction:column;gap:4px;margin-top:5px"></div></div>`
      + `<div style="border:1px solid #6a5a2a;border-radius:10px;padding:7px 9px;margin:6px 0"><b>👑 ${tr('ฉายา')} ${SPECIAL_TITLES[CROWN_TITLE]}</b><br><span style="font-size:11.5px">👑 ${need('mat_crown', FORGE_CROWN.mat_crown)}</span> <button data-crown style="margin-left:6px;padding:3px 10px;border-radius:8px;border:1px solid #ffe07a;background:#4a3a10;color:#fff4d0;font:700 11px system-ui">${titlesOf(s).includes(CROWN_TITLE) ? '✅' : tr('แลก')}</button></div>`
      + `<button data-x style="display:block;margin:6px auto 0;padding:5px 18px;border-radius:9px;border:1px solid #8a7a4a;background:#2a2210;color:#ffe9b0;font:700 12px system-ui">${tr('ปิด')}</button>`;
    const run = (args: Record<string, unknown>, ok: string) => void actServer('forge', args).then(r => {
      if (refused(r)) { sfx.error(); bus.emit(EV.TOAST, ({ mats: tr('วัตถุดิบไม่พอ'), gold: tr('ทองไม่พอ'), stone: tr('หินไม่พอ — เก็บในป่าดงดิบ / เหมืองหิน'), owned: tr('มีอยู่แล้ว'), fodder: tr('ชิ้นที่ใช้เผาไม่พอ'), level: `Lv${AWAKE_LV}+` } as Record<string, string>)[r.refused] ?? tr('ไม่สำเร็จ'), '#ff8a8a'); return; }
      sfx.levelUp(); bus.emit(EV.TOAST, ok, '#ffe680'); bus.emit(EV.STATE_CHANGED); done(); draw();
    });
    const slb = b.querySelector('[data-sl]')! as HTMLElement;
    slb.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px;margin-top:6px';
    for (const k of GEAR_SLOTS) {
      const a = slotStage(s, k), uid = s.equip[k], it = uid != null ? s.inventory.find(i => i.uid === uid) : undefined, full = a >= AWAKE_MAX;
      const c = AWAKE_COST[Math.min(a, AWAKE_MAX - 1)], fn = AWAKE_FODDER[Math.min(a, AWAKE_MAX - 1)], fod = slotFodder(s, k), fh = fod.length;
      const dp = DP_SLOT + (it && dvAffects(it) && a === 0 ? pieceDp(it, 1) - pieceDp(it, 0) : 0);   // (option A: 6 a stage from the slot itself)
      const ic = it ? iconUrl(itemDef(it.id).icon ?? '') : '', stars = '✦'.repeat(a) + '<span style="opacity:.25">' + '✦'.repeat(AWAKE_MAX - a) + '</span>';
      const card = document.createElement('div');
      card.style.cssText = `padding:6px 6px 7px;border-radius:10px;border:1px solid ${full ? '#ffe680' : '#6a5a2a'};background:${full ? 'rgba(80,64,16,.85)' : 'rgba(30,22,8,.85)'};font-size:10.5px;text-align:center`;
      card.innerHTML = `<div style="position:relative;width:64px;height:64px;margin:0 auto">`
        + (ic ? `<img src="${ic}" style="position:absolute;left:14px;top:14px;width:36px;height:36px;image-rendering:pixelated;${it && !dvAffects(it) ? 'filter:grayscale(1);opacity:.5' : ''}">` : `<span style="position:absolute;left:0;right:0;top:22px;opacity:.5">${tr(SLOT_TH[k])}</span>`)
        + `<img src="${dslotUrl}" style="position:absolute;inset:0;width:64px;height:64px;image-rendering:pixelated;${a ? `filter:drop-shadow(0 0 ${2 + a * 2}px #ffe680)` : 'filter:saturate(.4) brightness(.8)'}"></div>`
        + `<b style="font-size:11.5px">${tr(SLOT_TH[k])}</b><div style="color:#ffe680;font-size:12px;letter-spacing:1px">${stars}</div>`
        + `<div style="color:#ffd88a">⚜ +${a * DP_SLOT}</div><div style="opacity:.85">+${a * AWAKE_PCT}%${it && !dvAffects(it) ? ` <span style="color:#ff9a7a">(${tr('ใส่ L / SL ถึงได้ผล')})</span>` : ''}</div>`
        + (full ? `<div style="color:#9aff9a;margin-top:3px">✔ ${tr('เต็มแล้ว')}</div>`
          : `<div style="margin-top:3px;line-height:1.45">🪶 ${need('mat_feather', c.mat_feather)}${c.mat_skylight ? ` ✨ ${need('mat_skylight', c.mat_skylight)}` : ''}${c.mat_godheart ? ` ❤ ${need('mat_godheart', c.mat_godheart)}` : ''}<br>${g(c.gold)}${c.stone ? ` <span style="color:${s.res.stone >= c.stone ? '#9aff9a' : '#ff8a6a'}">🪨${c.stone.toLocaleString()}</span>` : ''}<br>🔥 <span style="color:${fh >= fn ? '#9aff9a' : '#ff8a6a'}">${fh}/${fn}</span> L/SL</div>`);
      if (!full) {
        const bt = document.createElement('button'); bt.textContent = `✦${a} → ✦${a + 1}`; bt.disabled = !lvOk;
        bt.style.cssText = 'margin-top:4px;padding:3px 10px;border-radius:7px;border:1px solid #ffe07a;background:#4a3a10;color:#fff4d0;font:700 11px system-ui;cursor:pointer';
        bt.onclick = () => { if (confirm(`✦ ${tr('ทำขั้นช่อง')} ${tr(SLOT_TH[k])} ✦${a} → ✦${a + 1}?\n\n`
          + `${tr('เสีย')}: 🪶 ${tr('ขนนกเทวา')} ${c.mat_feather}${c.mat_skylight ? ` • ✨ ${tr('ผลึกแสงสวรรค์')} ${c.mat_skylight}` : ''}${c.mat_godheart ? ` • ❤ ${tr('หัวใจเทพ')} ${c.mat_godheart}` : ''} • 💰 ${c.gold.toLocaleString()}${c.stone ? ` • 🪨 ${c.stone.toLocaleString()}` : ''}\n`
          + `🔥 ${tr('เผาถาวร')}: ${fod.map(f => tr(itemDef(f.id).name) + ' +' + f.upg).join(', ') || '-'}\n`
          + `${tr('ได้รับ')}: ${tr('ของ L / SL ที่ใส่ช่องนี้')} +${AWAKE_PCT}% (${tr('รวม')} +${(a + 1) * AWAKE_PCT}%) • ⚜ ${tr('พลังเทพ')} +${dp}\n`
          + `✔ ${tr('ขั้นติดที่ตัวละครนี้ — เปลี่ยนอุปกรณ์ได้ ขั้นไม่หาย')}\n\n${tr('ยืนยัน?')}`)) run({ what: 'slot', slot: k }, `✦ ${tr(SLOT_TH[k])} ✦${a + 1}`); };
        card.appendChild(bt);
        if (fh < fn) { const h = document.createElement('div'); h.style.cssText = 'font-size:10px;color:#ffb0a0;margin-top:2px'; h.textContent = `🔥 ${tr('เผาได้: L / SL ช่องเดียวกัน ในกระเป๋า ไม่ได้ใส่ (ชิ้นเซ็ตก็ได้)')}`; card.appendChild(h); }
      }
      slb.appendChild(card);
    }
    (b.querySelector('[data-crown]') as HTMLButtonElement).onclick = () => run({ what: 'crown' }, `👑 ${SPECIAL_TITLES[CROWN_TITLE]}`);
    (b.querySelector('[data-x]') as HTMLButtonElement).onclick = () => o.remove();
  };
  draw();
}
