// ⭐ The glory stars window (rules: src/systems/paragon.ts). At Lv100 the EXP fills a star bar; every star is a point to put
// into ATK / HP / DEF / critical. Shows the stars, the bar, free points, what each stat has and gives, +1 / +10, and the
// gold reset. Under Lv100 it says how it opens.
import { tr } from '../core/i18n';
import { S, bus, EV } from '../core/events';
import { act, refused } from '../net/client';
import { MAX_LEVEL, derive } from '../systems/stats';
import { paraView, paraExp, PARA_MAX, PARA_PER, PARA_KEYS, PARA_RESET_GOLD, type ParaKey } from '../systems/paragon';

const ID = 'mc-para';
const BTN = 'border:0;border-radius:8px;color:#fff;font-weight:700;cursor:pointer';
const LOOK: Record<ParaKey, { icon: string; name: string; unit: string; col: string }> = {
  atk: { icon: '⚔', name: 'พลังโจมตี (ATK + MATK)', unit: '%', col: '#ff9a6a' },
  hp: { icon: '❤', name: 'พลังชีวิต (HP)', unit: '%', col: '#ff6a8a' },
  def: { icon: '🛡', name: 'ป้องกัน (DEF)', unit: '%', col: '#8ac8ff' },
  crit: { icon: '💥', name: 'คริติคอล', unit: '', col: '#ffd84a' },
};

export function openPara() {
  if (document.getElementById(ID)) { closePara(); return; }
  const p = document.createElement('div'); p.id = ID;
  p.style.cssText = 'position:fixed;inset:0;z-index:31;display:grid;place-items:center;background:rgba(6,4,10,.72);font-family:system-ui,sans-serif;color:#f3e6c4';
  p.innerHTML = '<div class="box" style="width:min(520px,96vw);max-height:92vh;overflow-y:auto;background:#140f1c;border:2px solid #d9b45a;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.6)"></div>';
  document.body.append(p);
  p.addEventListener('click', e => { if (e.target === p) closePara(); });
  draw(p);
}
export function closePara() { document.getElementById(ID)?.remove(); }

function draw(p: HTMLElement) {
  const box = p.querySelector<HTMLDivElement>('.box')!, s = S(), v = paraView(s), open = s.level >= MAX_LEVEL, need = paraExp(), d = derive(s);
  const full = v.lv >= PARA_MAX, pct = full ? 100 : Math.min(100, v.exp / need * 100);
  const head = `<div style="position:relative;padding:16px 18px 12px;background:radial-gradient(ellipse at 80% 30%,#4a3410 0%,#22162e 60%,#140f1c 100%);border-bottom:2px solid #d9b45a">
      <div style="font-size:11px;letter-spacing:3px;color:#ffd84a">GLORY STARS</div>
      <div style="font-size:22px;font-weight:800;color:#fff3c8">⭐ ${tr('ดาวเกียรติยศ')} <span style="color:#ffd84a">${v.lv}</span><span style="font-size:14px;opacity:.7"> / ${PARA_MAX}</span></div>
      <div style="font-size:12px;opacity:.8;margin-top:2px">${tr('เลเวล 100 แล้ว EXP ไม่หายไปไหน — ทุกดาว = 1 แต้ม ใส่เพิ่มพลังได้')}</div>
      <button class="x" style="${BTN};position:absolute;top:10px;right:10px;background:rgba(0,0,0,.5);padding:5px 10px">✕</button></div>`;
  if (!open) {
    box.innerHTML = head + `<div style="padding:26px 18px;text-align:center;font-size:15px">🔒 ${tr('ปลดล็อกเมื่อถึงเลเวล 100')}<div style="font-size:12px;opacity:.7;margin-top:6px">${tr('ตอนนี้')} Lv ${s.level}</div></div>`;
    box.querySelector<HTMLButtonElement>('.x')!.onclick = closePara; return;
  }
  const rows = PARA_KEYS.map(k => {
    const L = LOOK[k], n = v.pts[k], give = (n * PARA_PER[k]).toFixed(1).replace(/\.0$/, '');
    return `<div style="display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;background:#1e1828;border:1px solid #3a3048">
      <div style="font-size:22px;width:28px;text-align:center">${L.icon}</div>
      <div style="flex:1;min-width:0"><div style="font-weight:700;color:${L.col}">${tr(L.name)}</div>
        <div style="font-size:11.5px;opacity:.75">${n} ${tr('แต้ม')} • +${give}${L.unit} (${tr('แต้มละ')} +${PARA_PER[k]}${L.unit})</div></div>
      <button data-k="${k}" data-n="1" ${v.free ? '' : 'disabled'} style="${BTN};padding:7px 11px;background:${v.free ? '#2f6a3a' : '#333'}">+1</button>
      <button data-k="${k}" data-n="10" ${v.free >= 10 ? '' : 'disabled'} style="${BTN};padding:7px 9px;background:${v.free >= 10 ? '#2f6a3a' : '#333'}">+10</button></div>`;
  }).join('');
  box.innerHTML = head + `<div style="padding:12px 16px 14px;display:flex;flex-direction:column;gap:9px">
      <div><div style="display:flex;justify-content:space-between;font-size:12.5px"><b style="color:#ffd84a">${full ? tr('ครบทุกดาวแล้ว!') : tr('ดาวถัดไป')}</b><span style="opacity:.7">${full ? '' : `${v.exp.toLocaleString()} / ${need.toLocaleString()} EXP`}</span></div>
        <div style="height:10px;border-radius:6px;background:#2a2236;overflow:hidden;margin-top:4px"><div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#d9b45a,#ffe9a0)"></div></div></div>
      <div style="font-size:15px;font-weight:800;color:${v.free ? '#9fffb0' : '#a89878'}">✨ ${tr('แต้มว่าง')}: ${v.free}</div>
      ${rows}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;opacity:.85">
        <span>${tr('พลังรบตอนนี้')} <b style="color:#ffd84a">${d.power.toLocaleString()}</b> • ${tr('ในสมรภูมิ PvP นับครึ่งเดียว')}</span>
        <button class="reset" ${v.used ? '' : 'disabled'} style="${BTN};padding:7px 11px;background:${v.used ? '#5a3a1a' : '#333'}">↺ ${tr('รีเซ็ตแต้ม')} 💰${PARA_RESET_GOLD.toLocaleString()}</button></div></div>`;
  box.querySelector<HTMLButtonElement>('.x')!.onclick = closePara;
  box.querySelectorAll<HTMLButtonElement>('button[data-k]').forEach(b => b.onclick = () => {
    const r = act('paraSpend', { k: b.dataset.k as ParaKey, n: Number(b.dataset.n) });
    if (refused(r)) bus.emit(EV.TOAST, tr('แต้มไม่พอ'), '#ff9a6a'); else bus.emit(EV.STATE_CHANGED);
    draw(p);
  });
  box.querySelector<HTMLButtonElement>('.reset')?.addEventListener('click', () => {
    if (!confirm(tr('รีเซ็ตแต้มดาวทั้งหมด (ใช้ทอง') + ` ${PARA_RESET_GOLD.toLocaleString()})?`)) return;
    const r = act('paraReset', {});
    if (refused(r)) bus.emit(EV.TOAST, r.refused === 'gold' ? tr('ทองไม่พอ') : tr('ยังไม่มีแต้มให้รีเซ็ต'), '#ff9a6a'); else { bus.emit(EV.STATE_CHANGED); bus.emit(EV.TOAST, tr('↺ คืนแต้มดาวแล้ว'), '#ffd84a'); }
    draw(p);
  });
}
