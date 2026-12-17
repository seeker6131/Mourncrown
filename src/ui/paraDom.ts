// 🌳 The star tree window (rules: src/systems/paragon.ts). At Lv100 the EXP fills a star bar; every star goes into one of
// three branches (⚔ attack / 🛡 survival / 🌾 farm). Deeper nodes open when the branch has enough stars in it. The first
// reset is free, then 💎. Never counts in PvP. Under Lv100 it says how it opens. (❓ = what it is, in plain words)
import { tr } from '../core/i18n';
import { S, bus, EV } from '../core/events';
import { act, refused } from '../net/client';
import { MAX_LEVEL, derive } from '../systems/stats';
import { paraView, paraExp, PARA_MAX, TREE, BRANCHES, rankOf, branchUsed, treeResetCost, type Branch } from '../systems/paragon';

const ID = 'mc-para';
const BTN = 'border:0;border-radius:7px;color:#fff;font-weight:700;cursor:pointer;touch-action:manipulation';
const COL: Record<Branch, string> = { atk: '#ff9a6a', sur: '#8ac8ff', farm: '#9fe07a' };

export function openPara() {
  if (document.getElementById(ID)) { closePara(); return; }
  const p = document.createElement('div'); p.id = ID;
  p.style.cssText = 'position:fixed;inset:0;z-index:31;display:grid;place-items:center;background:rgba(6,4,10,.72);font-family:system-ui,sans-serif;color:#f3e6c4';
  p.innerHTML = '<div class="box" style="width:min(860px,96vw);max-height:94vh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#140f1c;border:2px solid #d9b45a;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.6)"></div>';
  document.body.append(p);
  p.addEventListener('click', e => { if (e.target === p) closePara(); });
  draw(p);
}
export function closePara() { document.getElementById(ID)?.remove(); }

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

function draw(p: HTMLElement) {
  const box = p.querySelector<HTMLDivElement>('.box')!, s = S(), v = paraView(s), open = s.level >= MAX_LEVEL, need = paraExp();
  const full = v.lv >= PARA_MAX, pct = full ? 100 : Math.min(100, v.exp / need * 100), cost = treeResetCost(s);
  const head = `<div style="position:relative;padding:10px 14px 8px;background:radial-gradient(ellipse at 80% 30%,#4a3410 0%,#22162e 60%,#140f1c 100%);border-bottom:2px solid #d9b45a">
      <div style="font-size:18px;font-weight:800;color:#fff3c8">🌳 ${tr('ต้นไม้ดาวเทพ')} <span style="color:#ffd84a">⭐ ${v.lv}</span><span style="font-size:13px;opacity:.7"> / ${PARA_MAX}</span>
        <span style="font-size:14px;margin-left:8px;color:${v.free ? '#9fffb0' : '#a89878'}">✨ ${tr('ดาวว่าง')} ${v.free}</span></div>
      <div style="font-size:11.5px;opacity:.8;margin-top:2px">${tr('เลเวล 100 แล้ว EXP กลายเป็นดาว — ใส่ดาวในสายที่ชอบ ครบสายเดียวใช้ ~200 ดาว จึงเก่งได้ไม่ครบทุกทาง')}</div>
      <button class="help" style="${BTN};position:absolute;top:8px;right:52px;background:rgba(0,0,0,.5);padding:5px 10px">❓</button>
      <button class="x" style="${BTN};position:absolute;top:8px;right:10px;background:rgba(0,0,0,.5);padding:5px 10px">✕</button></div>`;
  if (!open) {
    box.innerHTML = head + `<div style="padding:26px 18px;text-align:center;font-size:15px">🔒 ${tr('ปลดล็อกเมื่อถึงเลเวล 100')}<div style="font-size:12px;opacity:.7;margin-top:6px">${tr('ตอนนี้')} Lv ${s.level}</div></div>`;
    wire(p, box); return;
  }
  const col = (br: Branch) => {
    const b = BRANCHES.find(x => x.id === br)!, used = branchUsed(s, br);
    const nodes = TREE.filter(n => n.br === br).map(n => {
      const r = rankOf(s, n.id), lock = used < n.req, max = r >= n.max, can = !lock && !max && v.free > 0, can10 = can && v.free >= 1;
      return `<div style="display:flex;align-items:center;gap:7px;padding:5px 7px;border-radius:9px;background:${lock ? '#17131e' : '#1e1828'};border:1px solid ${max ? '#d9b45a' : '#3a3048'};opacity:${lock ? 0.55 : 1}">
        <div style="font-size:18px;width:22px;text-align:center">${lock ? '🔒' : n.icon}</div>
        <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:12.5px;color:${COL[br]};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${tr(n.name)}</div>
          <div style="font-size:11px;opacity:.8">${lock ? `${tr('ต้องใส่สายนี้')} ${n.req} ${tr('ดาว')}` : `${r}/${n.max} • +${fmt(r * n.per)}${n.unit}`}</div></div>
        <button data-id="${n.id}" data-n="1" ${can ? '' : 'disabled'} style="${BTN};padding:6px 9px;background:${can ? '#2f6a3a' : '#333'}">+1</button>
        <button data-id="${n.id}" data-n="10" ${can10 ? '' : 'disabled'} style="${BTN};padding:6px 7px;background:${can10 ? '#2f6a3a' : '#333'}">+10</button></div>`;
    }).join('');
    return `<div style="display:flex;flex-direction:column;gap:5px;min-width:0"><div style="font-weight:800;color:${COL[br]};font-size:14px">${b.icon} ${tr(b.name)} <span style="font-size:11.5px;color:#f3e6c4;opacity:.75">⭐ ${used}</span></div>${nodes}</div>`;
  };
  box.innerHTML = head + `<div style="padding:8px 12px 10px;display:flex;flex-direction:column;gap:8px">
      <div><div style="display:flex;justify-content:space-between;font-size:11.5px"><b style="color:#ffd84a">${full ? tr('ครบทุกดาวแล้ว!') : tr('ดาวถัดไป')}</b><span style="opacity:.7">${full ? '' : `${Math.floor(pct)}%`}</span></div>
        <div style="height:8px;border-radius:6px;background:#2a2236;overflow:hidden;margin-top:3px"><div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#d9b45a,#ffe9a0)"></div></div></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px">${col('atk')}${col('sur')}${col('farm')}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;opacity:.9">
        <span>${tr('พลังรบตอนนี้')} <b style="color:#ffd84a">${derive(s).power.toLocaleString()}</b> • ${tr('ไม่มีผลใน PvP')}</span>
        <button class="reset" ${v.used ? '' : 'disabled'} style="${BTN};padding:6px 11px;background:${v.used ? '#5a3a1a' : '#333'}">↺ ${tr('รีเซ็ตดาว')} ${cost ? `💎${cost}` : tr('(ฟรีครั้งแรก)')}</button></div></div>`;
  wire(p, box);
  box.querySelectorAll<HTMLButtonElement>('button[data-id]').forEach(b => b.onclick = () => {
    const id = b.dataset.id!, n = TREE.find(x => x.id === id)!, want = Math.min(Number(b.dataset.n), n.max - rankOf(S(), id), paraView(S()).free);
    if (want < 1) return;
    const r = act('treeSpend', { id, n: want });
    if (refused(r)) bus.emit(EV.TOAST, tr('ดาวไม่พอ'), '#ff9a6a'); else bus.emit(EV.STATE_CHANGED);
    draw(p);
  });
  box.querySelector<HTMLButtonElement>('.reset')?.addEventListener('click', () => {
    if (!confirm(`${tr('รีเซ็ตดาวทั้งหมด')} (${cost ? `💎${cost}` : tr('ฟรีครั้งแรก')})?`)) return;
    const r = act('treeReset', {});
    if (refused(r)) bus.emit(EV.TOAST, r.refused === 'diamonds' ? tr('เพชรไม่พอ') : tr('ยังไม่มีดาวให้รีเซ็ต'), '#ff9a6a'); else { bus.emit(EV.STATE_CHANGED); bus.emit(EV.TOAST, tr('↺ คืนดาวทั้งหมดแล้ว'), '#9fffb0'); }
    draw(p);
  });
}

function wire(p: HTMLElement, box: HTMLElement) {
  box.querySelector<HTMLButtonElement>('.x')!.onclick = closePara;
  box.querySelector<HTMLButtonElement>('.help')!.onclick = () => alert(tr('🌳 ต้นไม้ดาวเทพ\n• ถึง Lv100 แล้ว EXP จะเติมแถบดาว ครบแถบ = 1 ดาว (สูงสุด 300)\n• ใส่ดาวใน 3 สาย: ⚔ โจมตี / 🛡 อึด / 🌾 ฟาร์ม — ช่องล่างเปิดเมื่อใส่สายนั้นถึงจำนวนดาว\n• รีเซ็ตครั้งแรกฟรี ครั้งต่อไป 💎300\n• ไม่มีผลใน PvP'));
}
