// ⚔ The team dungeon's windows (director 11 Dec): the door (three stages, today's runs, the party), the team shop (shards →
// the team wing, rare materials, the team box) and the result of a cleared run. Numbers from systems/teamDungeon.ts — the
// same the server uses; chances are never shown.
import { tr } from '../core/i18n';
import type { GameState } from '../core/state';
import { TD_LANDS } from '../world/stages';
import { TD_MAPS, TD_LV, TD_MIN, TD_MAX, TD_RUNS, TD_SHOP, TD_SHARD, TD_BOX, tdOf, tdBoughtThisWeek } from '../systems/teamDungeon';
import { countItem } from '../systems/inventory';
import { itemDef } from '../data/items';
import { iconUrl } from '../core/gameRef';
import { actServer } from '../net/client';
import { party } from '../net/party';
import { sfx } from '../audio/sfx';
import { bus, EV } from '../core/events';
import { WING_BY_ID } from '../data/wings';

const box = (id: string, w = 380) => {
  document.getElementById(id)?.remove();
  const o = document.createElement('div'); o.id = id;
  o.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;font:600 13px system-ui;padding:8px';
  const b = document.createElement('div');
  b.style.cssText = `background:linear-gradient(180deg,#14283a,#0a1018);border:2px solid #7ae8d0;border-radius:14px;padding:10px 12px;width:min(${w}px,96vw);max-height:94vh;overflow-y:auto;color:#e8fff8`;
  o.onclick = e => { if (e.target === o) o.remove(); };
  o.appendChild(b); document.body.appendChild(o); return { o, b };
};
const btn = (html: string, bg: string, f: () => void, on = true) => {
  const q = document.createElement('button'); q.innerHTML = html; q.disabled = !on;
  q.style.cssText = `display:block;width:100%;text-align:left;margin:5px 0;padding:8px 10px;border-radius:10px;border:1px solid ${on ? '#7ae8d0' : '#3a4a52'};background:${on ? bg : '#161c22'};color:#e8fff8;font:600 12px system-ui;cursor:${on ? 'pointer' : 'default'};opacity:${on ? 1 : 0.6}`;
  q.onclick = f; return q;
};
const ICON = ['🐚', '⚙', '🪞'], COL = ['linear-gradient(135deg,#1a5a5a,#0c2a2e)', 'linear-gradient(135deg,#7a3a10,#2e1406)', 'linear-gradient(135deg,#4a2a7a,#1a0e2e)'];
const REF: Record<string, string> = { level: `ต้องเลเวล ${TD_LV}+`, party: 'ต้องอยู่ในปาร์ตี้ (2-4 คน)', few: 'ปาร์ตี้ต้องมีอย่างน้อย 2 คน', done: 'ด่านนี้ลงไปแล้ววันนี้', left: 'วันนี้ลงครบ 3 ครั้งแล้ว', map: 'ไม่มีด่านนี้', offline: 'ต้องออนไลน์', shards: 'เศษตราทีมไม่พอ', week: 'ซื้อครบสัปดาห์นี้แล้ว', owned: 'มีปีกนี้แล้ว', bag: 'กระเป๋าเต็ม', none: 'ไม่มีกล่องดันทีม', rate: 'ช้าลงหน่อย', td: 'ต้องเข้าผ่านประตูดันเจี้ยนทีม' };
export const tdRefuse = (r: string) => tr(REF[r] ?? 'ทำไม่ได้ตอนนี้');

/** the door: three stages, each once a day; only a party of 2-4 (every member goes in on their own run) */
export function teamDngPick(s: GameState, go: (n: number) => void) {
  const { o, b } = box('mc-tdpick', 400), t = tdOf(s, Date.now()), left = Math.max(0, TD_RUNS - t.done.length), pn = party.p?.members.length ?? 0;
  b.innerHTML = `<div style="font-size:15px;text-align:center;color:#7ae8d0">⚔ ${tr('ดันเจี้ยนพิเศษ (ทีม)')}</div>`
    + `<div style="text-align:center;font:500 11.5px system-ui;opacity:.9;margin:3px 0 6px">${tr('ปาร์ตี้')} ${TD_MIN}-${TD_MAX} ${tr('คน')} • Lv${TD_LV}+ • ${tr('วันละ')} ${TD_RUNS} ${tr('ครั้ง (ด่านละ 1 ครั้ง)')}<br>${tr('ยิ่งทีมครบ ยิ่งตีแรง ผ่านง่าย • รางวัลดีที่สุดในเกม + เศษตราทีม')}</div>`
    + `<div style="text-align:center;margin-bottom:4px">${tr('เหลือวันนี้')} <b style="color:#9affd8">${left}/${TD_RUNS}</b> • 👥 ${pn ? `${tr('ปาร์ตี้')} ${pn}/${TD_MAX}` : `<span style="color:#ff9a7a">${tr('ยังไม่มีปาร์ตี้')}</span>`}</div>`;
  TD_MAPS.forEach((n, i) => {
    const done = t.done.includes(n), ok = !done && left > 0 && s.level >= TD_LV && pn >= TD_MIN;
    b.appendChild(btn(`<b style="font-size:13.5px">${ICON[i]} ${tr('ด่าน')} ${i + 1}: ${tr(TD_LANDS[i].name)}</b> ${done ? '✅' : ''}<br><span style="opacity:.85">${tr('บอส')}: ${tr(TD_LANDS[i].boss.name)} • ${['★', '★★', '★★★'][i]}</span>`, COL[i], () => { o.remove(); go(n); }, ok));
  });
  if (pn < TD_MIN) { const w = document.createElement('div'); w.style.cssText = 'text-align:center;color:#ffb08a;font:500 11.5px system-ui;margin:4px 0'; w.textContent = tr('ชวนเพื่อนเข้าปาร์ตี้ก่อน (👥 ปาร์ตี้) — ทุกคนกดเข้าด่านเดียวกันเอง'); b.appendChild(w); }
  b.appendChild(btn(`🛒 <b>${tr('ร้านเศษตราทีม')}</b> <span style="opacity:.85">• ${tr('มี')} ${countItem(s, TD_SHARD)} ${tr('เศษ')} • 🎁 ${countItem(s, TD_BOX)}</span>`, 'linear-gradient(135deg,#2a6a5a,#10302a)', () => { o.remove(); teamShop(s); }));
  const x = document.createElement('button'); x.textContent = tr('ปิด');
  x.style.cssText = 'display:block;margin:6px auto 0;padding:5px 18px;border-radius:9px;border:1px solid #4a7a72;background:#10201e;color:#c8fff0;font:700 12px system-ui;cursor:pointer';
  x.onclick = () => o.remove(); b.appendChild(x);
}

const lootLine = (items: Record<string, number>) => Object.entries(items).filter(([, q]) => q > 0).map(([id, q]) => { const d = itemDef(id), ic = iconUrl(d.icon); return `<span style="display:inline-flex;align-items:center;gap:2px;margin:2px 6px 2px 0">${ic ? `<img src="${ic}" style="width:20px;height:20px;image-rendering:pixelated">` : ''}${tr(d.name)} ×${q}</span>`; }).join('');

/** the team shop: what the shards buy (a week's limit on the materials) and the team box */
export function teamShop(s: GameState) {
  const { o, b } = box('mc-tdshop', 420), now = Date.now();
  const draw = () => {
    b.innerHTML = `<div style="font-size:15px;text-align:center;color:#7ae8d0">🛒 ${tr('ร้านเศษตราทีม')}</div><div style="text-align:center;margin:3px 0 6px">${iconUrl('td_shard') ? `<img src="${iconUrl('td_shard')}" style="width:20px;height:20px;vertical-align:middle;image-rendering:pixelated">` : '🔷'} ${tr('เศษตราทีม')} <b style="color:#9affd8">${countItem(s, TD_SHARD)}</b></div>`;
    for (const g of TD_SHOP) {
      const have = countItem(s, TD_SHARD), used = tdBoughtThisWeek(s, g.id, now), owned = (!!g.wing && ((s as { wings?: string[] }).wings ?? []).includes(g.wing)) || (!!g.mount && ((s as { mounts?: string[] }).mounts ?? []).includes(g.mount));
      const ok = have >= g.cost && !owned && !(g.wk && used >= g.wk), w = g.wing ? WING_BY_ID[g.wing] : null;
      const ic = g.item ? iconUrl(itemDef(g.item).icon) : '';
      b.appendChild(btn(`${ic ? `<img src="${ic}" style="width:22px;height:22px;vertical-align:middle;image-rendering:pixelated"> ` : w ? '🪽 ' : g.mount ? '🐙 ' : ''}<b>${tr(g.name)}</b>${w || g.mount ? ` <span style="color:#ff9aff">[Limited]</span>` : ''}${g.mount ? ` <span style="color:#9affd8">${tr('1 ไอดี / 1 ตัว')}</span>` : ''} <span style="float:right">🔷 ${g.cost}</span><br><span style="opacity:.8;font:500 11px system-ui">${owned ? tr('มีแล้ว') : g.wk ? `${tr('สัปดาห์นี้')} ${used}/${g.wk}` : w ? tr('มีเฉพาะร้านนี้เท่านั้น') : ''}</span>`,
        'linear-gradient(135deg,#1a4a44,#0c201e)', async () => {
          const r = await actServer('tdBuy', { id: g.id }) as { refused?: string };
          if (r?.refused) { sfx.error(); bus.emit(EV.TOAST, tdRefuse(r.refused), '#ff8a6a'); return; }
          sfx.coin?.(); bus.emit(EV.TOAST, `✅ ${tr('ได้รับ')} ${tr(g.name)}`, '#9affd8'); bus.emit(EV.STATE_CHANGED); draw();
        }, ok));
    }
    const nb = countItem(s, TD_BOX);
    b.appendChild(btn(`🎁 <b>${tr('เปิดกล่องดันทีม')}</b> <span style="float:right">${tr('มี')} ${nb}</span><br><span style="opacity:.8;font:500 11px system-ui">${tr('ลุ้นปีกสามสายสัมพันธ์ / หัวใจเทพ / ของหายาก')}</span>`, 'linear-gradient(135deg,#5a2a7a,#1e0e2e)', async () => {
      const r = await actServer('tdBox', {}) as { refused?: string; gold?: number; items?: Record<string, number>; wing?: string; mailed?: boolean };
      if (r?.refused) { sfx.error(); bus.emit(EV.TOAST, tdRefuse(r.refused), '#ff8a6a'); return; }
      const parts = [r.wing ? `🪽 ${tr(WING_BY_ID[r.wing]?.name ?? r.wing)}!` : '', r.gold ? `💰 ${r.gold.toLocaleString()}` : '', ...Object.entries(r.items ?? {}).map(([id, q]) => `${tr(itemDef(id).name)} ×${q}`)].filter(Boolean);
      bus.emit(EV.TOAST, `🎁 ${parts.join(' • ')}${r.mailed ? ` (${tr('ส่งเข้ากล่องจดหมาย')})` : ''}`, r.wing ? '#ff9aff' : '#ffe680'); bus.emit(EV.STATE_CHANGED); draw();
    }, nb > 0));
    const x = document.createElement('button'); x.textContent = tr('ปิด');
    x.style.cssText = 'display:block;margin:6px auto 0;padding:5px 18px;border-radius:9px;border:1px solid #4a7a72;background:#10201e;color:#c8fff0;font:700 12px system-ui;cursor:pointer';
    x.onclick = () => o.remove(); b.appendChild(x);
  };
  draw();
}

/** a cleared run: what this hero got (from the Player object — the room paid it) */
bus.on('net:tdres', (r: { n?: number; gold?: number; exp?: number; items?: Record<string, number>; gear?: { id: string; rar: number }[]; mailed?: boolean } | null) => {
  if (!r || !r.n) return;
  const { o, b } = box('mc-tdres', 380), i = Math.max(0, Math.min(2, r.n - 561));
  b.innerHTML = `<div style="font-size:17px;text-align:center;color:#ffe680">🏆 ${tr('ผ่านดันเจี้ยนทีม!')}</div><div style="text-align:center;opacity:.9;margin:2px 0 8px">${ICON[i]} ${tr(TD_LANDS[i].name)}</div>`
    + `<div style="margin:4px 0">💰 ${(r.gold ?? 0).toLocaleString()} ${tr('ทอง')} • ✨ ${(r.exp ?? 0).toLocaleString()} EXP</div>`
    + `<div style="margin:4px 0">${lootLine(r.items ?? {})}</div>`
    + `<div style="margin:4px 0">${(r.gear ?? []).map(g => `<span style="margin-right:6px">⚔ ${tr(itemDef(g.id).name)}</span>`).join('')}</div>`
    + (r.mailed ? `<div style="color:#ffd08a;font:500 11.5px system-ui">📬 ${tr('กระเป๋าเต็ม — บางส่วนส่งเข้ากล่องจดหมาย')}</div>` : '');
  const x = document.createElement('button'); x.textContent = tr('ตกลง');
  x.style.cssText = 'display:block;margin:8px auto 0;padding:6px 22px;border-radius:9px;border:1px solid #7ae8d0;background:#10302a;color:#e8fff8;font:700 13px system-ui;cursor:pointer';
  x.onclick = () => o.remove(); b.appendChild(x); sfx.levelUp?.();
});
