// 🗺 Choose a map (director 22 Nov: "make it new — beautiful, modern, easy to pick, easy to read"). An HTML window over the
// game (sharp text on phones, lays itself out at any width):
//   top    — the special places as big tiles: the Deepwild, the daily dungeon, the battlefield, Fallen Heaven
//   tabs   — the five lands with their monster levels (a lock on lands not reached yet)
//   cards  — the land's ten maps: number, a monster, its level; ★ recommended, 👹 a roaming boss now, ✓ boss beaten, 🔒 level
//   footer — the chosen map: its monsters, food per 5 minutes, and one big button to go (a second tap on a card goes too)
import { teamDngPick } from './teamDngDom';
import { TD_LV, TD_RUNS, tdOf } from '../systems/teamDungeon';
import { tr } from '../core/i18n';
import { hvPick } from '../world/heavenCh';
import { STAGES, LANDS, WILD, PVP, HEAVEN, HEAVEN_REQ, ARENA, RELAX, RELAX_PVP, FPK, DIV_REQ_LV, DIV_GOOD_LV } from '../world/stages';
import { divMapPick } from './divineDom';
import { stageFood, supplyMinutes } from '../systems/supplies';
import { brRound, brNext } from '../systems/br';
import { PVP_HOURS, PVP_REQ, PVP_GATE } from '../systems/pvp';
import { FPK_GATE } from '../systems/fpk';
import { SERVER } from '../net/cloud';
import { towerOf, TOWER_TOP } from '../systems/tower';
import type { GameState } from '../core/state';

const ID = 'mc-maps';
const LAND_COL = ['#3f7a4a', '#6a4f96', '#a8542a', '#4a7aa0', '#5a5a66'], LAND_HI = ['#a8f0b0', '#d0b8ff', '#ffb890', '#b0e0ff', '#d0d0dc'];
const esc = (t: string) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
let bossCache: { at: number; list: { n: number; name: string; left: number }[] } = { at: 0, list: [] };
let lastLand = -1;

export interface MapSelectOpts {
  s: GameState;
  /** a monster's picture (data URL) or '' while it loads */
  face: (key: string) => string;
  /** load these monsters' pictures, then call back */
  load: (keys: string[], done: () => void) => void;
  dungeon: () => { used: number; max: number };
  go: (n: number) => void;
  /** ☁ into the sky dungeon at this tier */
  goSky?: (t: number) => void;
  openDungeon: () => void;
  /** 🗼 the tower window (director 28 Nov: "I don't see the button" — it was only in the old map list) */
  openTower?: () => void;
  /** open on this map (👹 the boss list — ui/bossListDom.ts) */
  pick?: number;
}

export function openMapSelect(o: MapSelectOpts) {
  if (document.getElementById(ID)) { closeMapSelect(); return; }
  const s = o.s, all = !!(s as unknown as { tdUnlockAll?: boolean }).tdUnlockAll;
  const can = (n: number) => all || s.level >= STAGES[n - 1].req;
  const best = [...STAGES].reverse().find(st => can(st.n))?.n ?? 1;
  const beaten = new Set((s as { bossFirst?: number[] }).bossFirst ?? []);
  let land = lastLand >= 0 && can(lastLand * 10 + 1) ? lastLand : Math.floor((best - 1) / 10), sel = land === Math.floor((best - 1) / 10) ? best : land * 10 + 1;
  if (o.pick && o.pick <= STAGES.length && can(o.pick)) { sel = o.pick; land = Math.floor((o.pick - 1) / 10); }
  const p = document.createElement('div'); p.id = ID;
  p.style.cssText = 'position:fixed;inset:0;z-index:31;display:grid;place-items:center;background:rgba(6,4,10,.66);font-family:system-ui,sans-serif;color:#f3e6c4;padding:8px';
  p.addEventListener('click', e => { if (e.target === p) closeMapSelect(); });
  document.body.append(p);
  if (Date.now() - bossCache.at > 20000) { bossCache.at = Date.now(); fetch(SERVER + '/bosses').then(r => r.json()).then((j: { list: typeof bossCache.list }) => { bossCache.list = j.list ?? []; draw(); }).catch(() => undefined); }

  const draw = () => {
    if (!document.getElementById(ID)) return;
    const wb = new Map(bossCache.list.map(b => [b.n, b])), L = LANDS[land], st = STAGES[sel - 1], open = can(sel), food = stageFood(sel), dg = o.dungeon();
    const br = brRound(), lobby = br?.phase === 'lobby', cp = innerHeight < 640, xs = innerHeight < 420, cols = innerWidth >= 560 ? 'repeat(5,1fr)' : 'repeat(auto-fill,minmax(96px,1fr))', ch = xs ? 72 : cp ? 86 : 108;   // (cp: a short screen — phones held sideways)
    const tile = (k: string, icon: string, name: string, sub: string, bg: string, on = true) =>
      `<button data-t="${k}" ${on ? '' : 'disabled'} style="flex:1;min-width:130px;display:flex;align-items:center;gap:10px;padding:${cp ? '5px 10px' : '9px 12px'};border-radius:12px;border:1px solid rgba(255,255,255,.14);background:${bg};color:#fff;text-align:left;cursor:${on ? 'pointer' : 'default'};opacity:${on ? 1 : .5};box-shadow:inset 0 1px 0 rgba(255,255,255,.12)">
        <span style="font-size:${cp ? 20 : 26}px;line-height:1">${icon}</span><span style="display:flex;flex-direction:column;gap:2px;min-width:0"><b style="font-size:14px;white-space:nowrap">${tr(name)}</b>${xs ? '' : `<span style="font-size:11.5px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sub}</span>`}</span></button>`;
    const pvpSub = lobby ? tr('เปิดรับทีมอยู่ตอนนี้!') : br ? `${tr('รอบหน้าอีก')} ${Math.ceil(brNext() / 60000)} ${tr('นาที')}` : `${PVP_HOURS.map(([a]) => a + ':00').join(' / ')}`;
    const tabs = LANDS.map((l, i) => {
      const lo = can(i * 10 + 1), on = i === land;
      return `<button data-land="${i}" ${lo ? '' : 'disabled'} style="flex:1;min-width:92px;padding:${cp ? '4px 8px' : '7px 8px'};border-radius:10px;border:2px solid ${on ? '#ffd84a' : 'transparent'};background:${lo ? LAND_COL[i] : '#221c26'};color:${lo ? '#fff' : '#7a7080'};cursor:${lo ? 'pointer' : 'default'};text-align:left;box-shadow:${on ? '0 0 12px rgba(255,216,74,.35)' : 'none'}">
        ${cp ? '' : `<div style="font-size:11px;opacity:.8">${lo ? `${tr('ดินแดน')} ${i + 1}` : '🔒 ' + tr('ดินแดน') + ' ' + (i + 1)}</div>`}<div style="font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(tr(l.name))}</div><div style="font-size:11px;opacity:.85">Lv ${STAGES[i * 10].level}–${STAGES[i * 10 + 9].level}</div></button>`;
    }).join('');
    const cards = Array.from({ length: 10 }, (_, j) => {
      const n = land * 10 + j + 1, S0 = STAGES[n - 1], ok = can(n), on = n === sel, rb = wb.get(n), mob = L.mobs[(n - 1) % L.mobs.length], img = o.face(mob.key);
      return `<button data-n="${n}" style="position:relative;height:${ch}px;border-radius:12px;border:2px solid ${on ? '#ffd84a' : rb ? '#ff7a4a' : ok ? 'rgba(255,255,255,.12)' : 'transparent'};background:${ok ? `linear-gradient(180deg,${LAND_COL[land]}cc,#1a1420 85%)` : '#17131b'};color:#fff;cursor:pointer;padding:0;overflow:hidden;box-shadow:${on ? '0 0 16px rgba(255,216,74,.45)' : '0 2px 6px rgba(0,0,0,.4)'};transform:${on ? 'translateY(-2px)' : 'none'};transition:transform .12s">
        <div style="position:absolute;left:8px;top:${xs ? 2 : 5}px;font-size:${xs ? 16 : 20}px;font-weight:800;color:${ok ? '#fff' : '#6a6070'};text-shadow:0 2px 4px rgba(0,0,0,.6)">${n}</div>
        <div style="position:absolute;right:6px;top:6px;display:flex;gap:2px;font-size:13px">${rb ? '<span title="boss">👹</span>' : ''}${n === best && ok ? '<span style="color:#ffd84a">★</span>' : ''}${beaten.has(n) ? '<span>✅</span>' : ''}</div>
        ${img ? `<img src="${img}" style="position:absolute;left:50%;bottom:${xs ? 18 : 24}px;transform:translateX(-50%);height:${xs ? 40 : cp ? 50 : 64}px;image-rendering:pixelated;${ok ? '' : 'filter:brightness(0) opacity(.55)'}">` : ''}
        <div style="position:absolute;left:0;right:0;bottom:0;padding:${xs ? '2px 0' : '4px 0'};font-size:${xs ? 11 : 12}px;font-weight:700;background:rgba(0,0,0,.45);color:${ok ? '#ffe9b0' : '#9a8a9a'}">${ok ? `Lv ${S0.level}` : `🔒 ${tr('ต้อง')} Lv${S0.req}`}</div></button>`;
    }).join('');
    const rb = wb.get(sel), foodOk = !food || supplyMinutes(s, sel) >= 10;
    const faces = L.mobs.slice(0, 6).map(m => { const im = o.face(m.key); return im ? `<img src="${im}" style="height:34px;image-rendering:pixelated">` : ''; }).join('');
    p.innerHTML = `<div style="width:min(860px,98vw);max-height:96vh;display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(180deg,#1d1626,#120e18);border:2px solid #d9b45a;border-radius:16px;box-shadow:0 12px 44px rgba(0,0,0,.65)">
      <div style="flex:none;display:flex;align-items:center;padding:${cp ? '6px 14px 2px' : '10px 14px 4px'}"><b style="flex:1;font-size:19px;color:#ffd84a;letter-spacing:.5px">🗺 ${tr('เลือกแผนที่')}</b><span style="font-size:12px;opacity:.7;margin-right:10px">${tr('เลเวลของคุณ')} <b style="color:#fff">Lv${s.level}</b></span><button class="x" style="border:0;border-radius:8px;background:#3a3046;color:#fff;padding:6px 11px;font-size:14px;cursor:pointer">✕</button></div>
      <div style="flex:1;min-height:0;overflow-y:auto">
      <div style="display:flex;flex-wrap:wrap;gap:8px;padding:${cp ? '2px 14px' : '6px 14px'}">
        ${tile('wild', '🌿', 'ป่าดงดิบ', tr('ตัดไม้ ขุดแร่ ล่าสัตว์'), 'linear-gradient(135deg,#2f6a3a,#1c3f24)')}
        ${tile('tower', '🗼', 'หอคอยต้องสาป', `${tr('ชั้นสูงสุดสัปดาห์นี้')} ${towerOf(s).best}/${TOWER_TOP}`, 'linear-gradient(135deg,#6a3ab0,#2a1450)')}
        ${tile('dng', '🏰', 'ดันเจี้ยนรายวัน', `${tr('เหลือ')} ${dg.max - dg.used}/${dg.max} ${tr('รอบวันนี้')}`, 'linear-gradient(135deg,#8a3a14,#4a1e0c)')}
        ${PVP_GATE.closed ? '' : tile('pvp', '⚔', 'สมรภูมิ PvP', `${tr('Lv')}${PVP_REQ}+ • ${pvpSub}`, lobby ? 'linear-gradient(135deg,#b02a2a,#5a1414)' : 'linear-gradient(135deg,#5a2a3a,#2a141c)', s.level >= PVP_REQ || all)}
        ${tile('relax', '🕊', 'ห้องรีแลกซ์', tr(RELAX_PVP ? 'ตีกันได้ทุกคน • ตายแล้วไม่มีของตก • เปิดตลอด' : 'บอสซ้อมตี เหมือนบอสโลก • ไม่ตาย ไม่มีแต้ม ไม่มีรางวัล • เปิดตลอด'), 'linear-gradient(135deg,#3a7ab8,#0e2440)')}
        ${FPK_GATE.closed ? '' : tile('fpk', '🩸', 'ดินแดนไร้กฎ', tr('ตีกันได้ทุกคน • โหมดทดสอบดาเมจ ไม่มีรางวัล'), 'linear-gradient(135deg,#a01e1e,#3a0a0a)')}
        ${tile('heaven', '🪽', 'สวรรค์ที่ล่มสลาย', `${tr('Lv')}${HEAVEN_REQ}+ • ${tr('มอนโหด • บอสทุก 10 นาที')} • 🎁`, 'linear-gradient(135deg,#5a3aa0,#241a4a)', s.level >= HEAVEN_REQ || all)}
        ${tile('divine', '🌑', 'แดนเทพ', `${tr('แนะนำ')} Lv${DIV_GOOD_LV}+ • ${tr('พลังเทพ • บอสทุก 15 นาที')} • 🪶❤⚜`, 'linear-gradient(135deg,#8a6a1a,#3a2a08)', s.level >= DIV_REQ_LV || all)}
        ${tile('team', '⚔', 'ดันเจี้ยนพิเศษ (ทีม)', `${tr('ปาร์ตี้ 2-4 คน')} • Lv${TD_LV}+ • ${tr('เหลือ')} ${Math.max(0, TD_RUNS - tdOf(s, Date.now()).done.length)}/${TD_RUNS} • 🔷`, 'linear-gradient(135deg,#1a6a6a,#2a1450)', s.level >= TD_LV || all)}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;padding:6px 14px 2px">${tabs}</div>
      <div style="display:grid;grid-template-columns:${cols};gap:${xs ? 5 : 8}px;padding:${xs ? '4px 14px' : '8px 14px'}">${cards}</div>
      </div>
      <div style="flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin:${cp ? '2px 14px 8px' : '2px 14px 14px'};padding:${cp ? '6px 10px' : '10px 12px'};border-radius:12px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.08)">
        <div style="flex:1;min-width:220px">
          <div style="font-size:16px;font-weight:800;color:${LAND_HI[land]}">${tr('แผนที่')} ${sel} <span style="font-weight:600;color:#f3e6c4;font-size:13px">• ${esc(tr(L.name))}</span></div>
          <div style="font-size:12.5px;margin-top:3px;opacity:.9">${tr('มอน')} Lv${st.level} • ${food ? `<span style="color:${foodOk ? '#ffe7a0' : '#ff8a6a'}">🍖 ${tr('เสบียง')} ${food}/5 ${tr('นาที')}${foodOk ? '' : ' — ' + tr('อาหารใกล้หมด')}</span>` : tr('ไม่ใช้เสบียง')}${rb ? ` • <span style="color:#ff9a6a">👹 ${esc(rb.name)} ${tr('อยู่ตอนนี้!')}</span>` : ''}</div>
          ${cp ? '' : `<div style="margin-top:4px;display:flex;gap:4px;align-items:flex-end">${faces}</div>`}
        </div>
        <button class="go" ${open ? '' : 'disabled'} style="min-width:190px;padding:${cp ? '9px 16px' : '13px 20px'};border:0;border-radius:12px;font-size:17px;font-weight:800;color:#fff;cursor:${open ? 'pointer' : 'default'};background:${open ? (rb ? 'linear-gradient(180deg,#d0502a,#8a2a10)' : 'linear-gradient(180deg,#3aa04a,#1f6a2a)') : '#3a3440'};box-shadow:${open ? '0 4px 14px rgba(0,0,0,.4)' : 'none'}">${open ? `▶ ${tr('เข้าแผนที่')} ${sel}` : `🔒 ${tr('ต้อง')} Lv${st.req}`}</button>
      </div></div>`;
    p.querySelector<HTMLButtonElement>('.x')!.onclick = closeMapSelect;
    p.querySelectorAll<HTMLButtonElement>('button[data-t]').forEach(b => b.onclick = () => {
      const t = b.dataset.t; closeMapSelect();
      if (t === 'wild') o.go(WILD); else if (t === 'fpk') o.go(FPK); else if (t === 'pvp') o.go(PVP); else if (t === 'arena') o.go(ARENA); else if (t === 'relax') o.go(RELAX); else if (t === 'heaven') hvPick(s.level, () => o.go(HEAVEN)); else if (t === 'divine') divMapPick(s, o.go, all, o.goSky); else if (t === 'team') teamDngPick(s, o.go); else if (t === 'tower') o.openTower?.(); else o.openDungeon();
    });
    p.querySelectorAll<HTMLButtonElement>('button[data-land]').forEach(b => b.onclick = () => { land = Number(b.dataset.land); lastLand = land; sel = land === Math.floor((best - 1) / 10) ? best : land * 10 + 1; loadLand(); draw(); });
    p.querySelectorAll<HTMLButtonElement>('button[data-n]').forEach(b => b.onclick = () => { const n = Number(b.dataset.n); if (n === sel && can(n)) { closeMapSelect(); o.go(n); return; } sel = n; draw(); });   // (a second tap goes)
    p.querySelector<HTMLButtonElement>('.go')!.onclick = () => { if (!can(sel)) return; closeMapSelect(); o.go(sel); };
  };
  const loadLand = () => o.load([...new Set(LANDS[land].mobs.map(m => m.key))], draw);
  draw(); loadLand();
}
export function closeMapSelect() { document.getElementById(ID)?.remove(); }
export const mapSelectOpen = () => !!document.getElementById(ID);
