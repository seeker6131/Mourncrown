// Life City back office: developer accounts only (the server checks every /api/admin call)
'use strict';
const ZONE_TH = { downtown: 'ใจกลางเมือง', park: 'สวนสาธารณะ', fishing: 'เขตตกปลา', farm: 'ฟาร์ม', vip: 'ย่านหรู VIP', suburb: 'ชานเมือง', jail: 'ห้องกรง', immigration: 'ด่าน ตม.', plaza: 'ลานกลางเมือง' };
const KIND_TH = { error: ['บัคในเกม', 'red'], report: ['ผู้เล่นแจ้ง', 'pink'], server: ['เซิร์ฟเวอร์พัง', 'red'], news: ['ประกาศ', ''] };
const TOKEN_KEY = 'cl_admin_token';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n || 0).toLocaleString('th-TH');
const thumb = z => z === 'jail' ? '' : `img/zone_${z}.png`;
let token = localStorage.getItem(TOKEN_KEY) || '';
let tab = 'home', logKind = '', last = null, timer = null, online = {};

function ago(t) {
  if (!t) return '-';
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'เมื่อกี้';
  if (s < 3600) return Math.floor(s / 60) + ' นาทีก่อน';
  if (s < 86400) return Math.floor(s / 3600) + ' ชม.ก่อน';
  return Math.floor(s / 86400) + ' วันก่อน';
}
const stamp = t => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2600); }

async function api(path, opt = {}) {
  const r = await fetch(path, { ...opt, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token, ...(opt.headers || {}) } });
  if (r.status === 401 || r.status === 403) { showLogin(r.status === 403 ? 'บัญชีนี้ไม่ใช่ทีมงาน ใช้เมลทีมงานเข้าสู่ระบบนะ' : ''); throw new Error('auth'); }
  return r.json();
}

// ---------------------------------------------------------------- login
async function showLogin(err = '') {
  $('#app').hidden = true; $('#login').hidden = false; $('#logout').hidden = true; $('#refresh').hidden = true; $('.auto').hidden = true;
  $('#login-err').textContent = err;
  if (err) { token = ''; localStorage.removeItem(TOKEN_KEY); }
  const cfg = await fetch('/api/config').then(r => r.json()).catch(() => ({}));
  // the back office added to an iPhone's Home Screen: Google's pop-up opens apart from the app and cannot hand
  // the sign-in back, so the app goes to Google and comes back signed in (once the server says it can)
  let away = false;
  if (navigator.standalone === true) away = !!(await fetch('/api/auth/redirect_ok').then(r => r.json()).catch(() => ({}))).ok;
  const go = () => {
    if (!window.google || !google.accounts) return setTimeout(go, 200);
    const opt = { client_id: cfg.google_client_id, callback: async r => {
      const res = await fetch('/api/auth/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ credential: r.credential }) });
      const d = await res.json().catch(() => ({}));
      if (!d.token) { $('#login-err').textContent = 'เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง'; return; }
      token = d.token; localStorage.setItem(TOKEN_KEY, token); start();
    } };
    if (away) {
      document.cookie = 'cl_back=admin; Path=/api/auth/; Max-Age=900; Secure; SameSite=None';
      opt.ux_mode = 'redirect';
      opt.login_uri = location.origin + '/api/auth/google/redirect';
    }
    google.accounts.id.initialize(opt);
    google.accounts.id.renderButton($('#gbtn'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill' });
    $('#login-ios').hidden = away || navigator.standalone !== true;
  };
  go();
}

async function start() {
  if (!token) return showLogin();
  try { await load(); } catch (e) { return; }
  $('#login').hidden = true; $('#app').hidden = false; $('#logout').hidden = false; $('#refresh').hidden = false; $('.auto').hidden = false;
  clearInterval(timer);
  timer = setInterval(() => { if ($('#auto').checked && !document.hidden) load().catch(() => {}); }, 10000);
}

// ---------------------------------------------------------------- pages
async function load() {
  if (tab === 'home' || tab === 'online' || !last) await loadOverview();
  if (tab === 'players') await loadPlayers();
  if (tab === 'logs') await loadLogs();
  if (tab === 'chat') await loadChat();
  if (tab === 'wl') await loadWl();
}

async function loadWl() {
  const d = await api('/api/admin/whitelist');
  $('#wl-used').innerHTML = `ใช้ไป <i>${d.used} / ${d.max}</i>`;
  $('#wl-gate').className = 'pill ' + (d.gate ? 'warn' : 'good');
  $('#wl-gate').innerHTML = d.gate ? 'สถานะ <i>🔒 ล็อก เฉพาะ Whitelist</i>' : 'สถานะ <i>🔓 เปิดให้ทุกคน</i>';
  $('#wl-toggle').textContent = d.gate ? 'ปลดล็อก เปิดให้ทุกคน' : 'ล็อก เฉพาะ Whitelist';
  $('#wl-toggle').dataset.to = d.gate ? 'off' : 'on';
  $('#wl-table tbody').innerHTML = d.list.map(w => `<tr><td class="num">${w.account}</td><td><b>${esc(w.name || '-')}</b></td><td>${esc(w.note || '')}</td>
    <td>${w.google ? '<span class="tag">Google</span>' : '<span class="tag gray">บัญชีทดลอง</span>'}</td><td>${ago(w.seen)}</td><td title="${stamp(w.added)}">${ago(w.added)}</td>
    <td><button class="btn ghost tiny" data-wl-del="${w.account}">เอาออก</button></td></tr>`).join('') || '<tr><td colspan="7" class="small">ยังไม่มีใคร</td></tr>';
  $('#wl-apply').className = 'pill ' + (d.apply ? 'good' : 'warn');
  $('#wl-apply').innerHTML = d.apply ? 'รับสมัคร <i>✔ เปิดรับ</i>' : 'รับสมัคร <i>✖ ปิดรับแล้ว</i>';
  $('#wl-apply-toggle').textContent = d.apply ? 'ปิดรับสมัคร' : 'เปิดรับสมัคร';
  $('#wl-apply-toggle').dataset.to = d.apply ? 'off' : 'on';
  $('#wl-apps-n').textContent = d.apps.length + ' คน';
  $('#wl-apps tbody').innerHTML = d.apps.map(a => `<tr><td class="num">${a.account}</td><td>${esc(a.hint || '-')}</td><td>${esc(a.platform || '-')}</td><td title="${stamp(a.at)}">${ago(a.at)}</td>
    <td><button class="btn tiny" data-app-ok="${a.account}">อนุมัติ</button> <button class="btn ghost tiny" data-app-no="${a.account}">ไม่อนุมัติ</button></td></tr>`).join('') || '<tr><td colspan="5" class="small">ยังไม่มีผู้สมัครใหม่</td></tr>';
  $('#wl-inv').innerHTML = d.invites.map(i => `<span class="tag pink">${esc(i.note || 'ไม่มีบันทึก')} · ${ago(i.added)} <button class="btn ghost tiny" data-inv-del="${i.id}">ยกเลิก</button></span>`).join(' ') || 'ไม่มี';
}
async function wlPost(body, okMsg) {
  const r = await fetch('/api/admin/whitelist', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (d.ok) toast(okMsg);
  else toast({ full: 'ครบ 100 คนแล้ว', no_account: 'ไม่มีรหัสผู้เล่นนี้', email: 'อีเมลไม่ถูกต้อง' }[d.error] || 'ทำไม่สำเร็จ');
  loadWl();
  return !!d.ok;
}

async function loadOverview() {
  const d = await api('/api/admin/overview');
  last = d;
  online = {};
  for (const z of d.zones) for (const p of z.players) online[p.uid] = z.zone;
  const total = d.zones.reduce((s, z) => s + z.players.length, 0);
  const l = d.logs24 || {};
  const bugs = (l.error || 0) + (l.server || 0) + (l.report || 0);
  $('#bug-badge').hidden = !bugs; $('#bug-badge').textContent = bugs;
  const badZones = d.zones.filter(z => z.error).length;
  const pill = (cls, label, val) => `<span class="pill ${cls}">${label} <i>${val}</i></span>`;
  $('#status').innerHTML = [
    pill('good', 'เซิร์ฟเวอร์', '✔ ทำงาน'),
    pill(d.db_ms < 300 ? 'good' : 'warn', 'ฐานข้อมูล', (d.db_ms < 300 ? '✔ ' : '▲ ') + d.db_ms + ' ms'),
    pill(d.kv_ok ? 'good' : 'bad', 'ไฟล์เกม', d.kv_ok ? '✔ พร้อม ' + d.kv_ms + ' ms' : '✖ หาไม่เจอ'),
    pill(d.google ? 'good' : 'bad', 'Google ล็อกอิน', d.google ? '✔ เปิด' : '✖ ปิด'),
    pill(badZones ? 'bad' : 'good', 'ห้องโซน', badZones ? `✖ เสีย ${badZones}` : '✔ ครบ 9 โซน'),
    d.colo ? pill('', 'ศูนย์ข้อมูล', d.colo) : '',
    `<span class="pill">อัปเดต <i>${new Date(d.now).toLocaleTimeString('th-TH')}</i></span>`,
  ].join('');
  const tile = (n, label, icon, hot) => `<div class="tile${hot ? ' hot' : ''}">${icon ? `<img src="img/${icon}.png" alt="">` : ''}<div class="n">${num(n)}</div><div class="l">${label}</div></div>`;
  $('#tiles').innerHTML = [
    tile(total, 'ออนไลน์ตอนนี้', 'friends'),
    tile(d.active24, 'เข้าเล่นใน 24 ชม.', 'emote'),
    tile(d.active7, 'เข้าเล่นใน 7 วัน', 'map'),
    tile(d.new24, 'บัญชีใหม่วันนี้ (24 ชม.)', 'id'),
    tile(d.accounts, `บัญชีทั้งหมด (ตั้งชื่อแล้ว ${num(d.named)})`, 'bag'),
    tile(d.sessions, 'ล็อกอินที่ยังไม่หมดอายุ', 'settings'),
    tile(l.error || 0, 'บัคในเกม 24 ชม.', '', l.error),
    tile(l.report || 0, 'ผู้เล่นแจ้งปัญหา 24 ชม.', '', l.report),
    tile(l.server || 0, 'เซิร์ฟเวอร์พัง 24 ชม.', '', l.server),
    tile(d.coins_all, 'เหรียญทั้งเกม (กระเป๋า+ธนาคาร ไม่นับทีมงาน)', 'coin'),
    tile(d.jailed, 'ติดคุกอยู่', '', d.jailed),
    tile(d.saves, `ตัวละครในระบบ (${(d.save_bytes / 1024).toFixed(0)} KB)`, 'bag'),
    tile(d.devs, 'บัญชีทีมงาน', 'gold'),
  ].join('');
  // online per zone: one hue, bars against the busiest zone
  const max = Math.max(1, ...d.zones.map(z => z.players.length));
  $('#zone-bars').innerHTML = d.zones.slice().sort((a, b) => b.players.length - a.players.length).map(z =>
    `<div class="hbar" data-tip="${esc(ZONE_TH[z.zone])}: ${z.players.length} คน">${thumb(z.zone) ? `<img src="${thumb(z.zone)}" alt="">` : '<span></span>'}<span>${esc(ZONE_TH[z.zone])}</span>
     <div class="track"><div class="fill" style="width:${z.players.length / max * 100}%"></div></div><span class="v">${z.players.length}</span></div>`).join('');
  // sign-ups per day (oldest left)
  const days = Array(14).fill(0);
  for (const r of d.signups14 || []) if (r.d >= 0 && r.d < 14) days[r.d] = r.n;
  const dmax = Math.max(1, ...days);
  $('#signups').innerHTML = days.map((n, i) => {
    const day = new Date(d.now - (13 - i) * 864e5);
    const lab = day.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
    return `<div class="vbar" data-tip="${lab}: ${n} บัญชี"><span class="v">${n || ''}</span><div class="b" style="height:${n / dmax * 100}%"></div>${i % 2 === 1 ? `<span class="t">${day.getDate()}</span>` : ''}</div>`;
  }).join('');
  $('#signups-note').textContent = `รวม 14 วัน ${num(days.reduce((a, b) => a + b, 0))} บัญชี (นับทั้ง Google และบัญชีทดลอง)`;
  // online page
  $('#zones').innerHTML = d.zones.map(z => `<div class="zone"><div class="head" style="${thumb(z.zone) ? `background-image:url(${thumb(z.zone)})` : 'background:#4a3d55'}">
      <span>${esc(ZONE_TH[z.zone])}</span><b>${z.players.length} คน</b></div>
      ${z.error ? `<div class="empty">ห้องนี้มีปัญหา: ${esc(z.error)}</div>` : z.players.length ? `<ul>${z.players.map(p => `<li>${esc(p.name)}
        ${p.dev ? '<span class="tag">ทีมงาน</span>' : ''}${p.faint ? '<span class="tag red">สลบ</span>' : ''}
        <span class="when">#${esc(p.uid)} · x ${p.x} · ${p.sex === 'female' ? 'ญ' : 'ช'}</span></li>`).join('')}</ul>` : '<div class="empty">ยังไม่มีใครอยู่</div>'}</div>`).join('');
}

async function loadPlayers() {
  const q = $('#q').value.trim();
  const d = await api('/api/admin/players?q=' + encodeURIComponent(q));
  $('#p-count').textContent = `${d.players.length} บัญชี${d.players.length >= 200 ? ' (แสดง 200 คนล่าสุด)' : ''}`;
  $('#players tbody').innerHTML = d.players.map(p => {
    const s = p.stats || {};
    const st = [p.dev ? '<span class="tag">ทีมงาน</span>' : '', s.vip ? '<span class="tag pink">VIP</span>' : '', s.jailed ? '<span class="tag red">ติดคุก</span>' : '',
      s.fainted ? '<span class="tag red">สลบ</span>' : '', !p.name ? '<span class="tag gray">ยังไม่ตั้งชื่อ</span>' : '', p.stats && !s.onboarded ? '<span class="tag gray">ยังไม่ผ่าน ตม.</span>' : ''].join(' ');
    const where = online[p.id] ? `<span class="tag">${esc(ZONE_TH[online[p.id]])}</span>` : '<span class="small">ออฟไลน์</span>';
    const c = v => p.stats ? num(v) : '-';
    return `<tr><td class="num">${p.id}</td><td><b>${esc(p.name || '-')}</b></td><td>${where}</td><td class="num">${c(s.coins)}</td>
      <td class="num">${p.stats ? num(s.bank_coins) : '-'}</td>
      <td class="num">${p.stats ? s.hunger + '%' : '-'}</td><td class="num">${c(s.charm)}</td><td class="num">${c(s.items)}</td><td class="num">${c(s.clothes)}</td><td class="num">${p.stats ? s.plots + ' แปลง ' + s.animals + ' ตัว' : '-'}</td>
      <td>${st}</td><td title="${p.seen ? stamp(p.seen) : ''}">${ago(p.seen)}</td><td title="${stamp(p.created)}">${ago(p.created)}</td>
      <td>${p.stats ? `<button class="btn ghost tiny" data-pd="${p.id}">ดู</button>` : ''}</td></tr>`;
  }).join('') || '<tr><td colspan="14" class="small">ไม่พบผู้เล่น</td></tr>';
}
let pdId = 0;
async function loadPlayer(id) {
  pdId = id;
  const d = await api('/api/admin/player?id=' + id);
  const s = d.state, m = d.summary, n = d.names;
  $('#pd').hidden = false;
  $('#pd-title').textContent = `#${d.account.id} ${d.account.name || '(ยังไม่ตั้งชื่อ)'}`;
  if (!s) { $('#pd-pills').innerHTML = '<span class="small">ยังไม่เคยเข้าเกม</span>'; return; }
  const pill = (l, v, cls = '') => `<span class="pill ${cls}">${l} <i>${v}</i></span>`;
  $('#pd-pills').innerHTML = [pill('เหรียญ', num(s.coins)), pill('ธนาคาร', num(s.bank_c)),
    pill('อิ่ม', m.hunger + '%', m.hunger <= 25 ? 'warn' : ''), pill('ก้าวร้าว', m.aggro, m.aggro >= 70 ? 'warn' : ''), pill('เสน่ห์', m.charm), pill('วันในเกม', m.day),
    s.jailed ? pill('สถานะ', 'ติดคุก', 'bad') : '', s.fainted ? pill('สถานะ', 'สลบ', 'bad') : '', s.vip ? pill('บัตร', 'VIP', 'good') : '',
    s.lotto.length ? pill('หวยงวดนี้', s.lotto.map(x => String(x).padStart(2, '0')).join(', ')) : ''].join('');
  $('#pd-bag').innerHTML = Object.entries(s.storage).map(([k, v]) => `<span class="tag">${esc(n.items[k] || k)} × ${num(v)}</span>`).join(' ') || 'ว่าง';
  $('#pd-farm').innerHTML = s.plots.map((p, i) => p.crop ? `<span class="tag ${p.growth >= 100 ? 'pink' : ''}">${i + 1}: ${esc(n.crops[p.crop] || p.crop)} ${Math.floor(p.growth)}%${p.pests ? ' แมลง' : ''}${p.toxin ? ' พิษ' : ''}</span>` : '').join(' ')
    + ` <span class="small">(${s.plots.length} แปลง)</span><br>` + (s.animals.map(a => `<span class="tag">${esc(n.animals[a.kind] || a.kind)} ${Math.round(a.health)}%${a.sick ? ' ป่วย' : ''}</span>`).join(' ') || 'ไม่มีสัตว์')
    + ` <span class="small">คอกสกปรก ${Math.round(s.pen_dirt)}%</span>`;
  $('#pd-clothes').innerHTML = s.owned.length + ' ชิ้น: ' + s.owned.map(esc).join(', ');
  if (!$('#pd-item').options.length) $('#pd-item').innerHTML = '<option value="">— ของ —</option>' + Object.entries(n.items).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
  $('#pd-bank').innerHTML = d.bank.map(b => `${stamp(b.at)} ${b.kind === 'in' ? 'ฝาก' : 'ถอน'} ${num(b.coins)}${b.gold ? ' + ' + num(b.gold) + 'G' : ''}${b.fee_coins || b.fee_gold ? ' (ค่าธรรมเนียม ' + num(b.fee_coins) + (b.fee_gold ? ' + ' + b.fee_gold + 'G' : '') + ')' : ''}`).join('<br>') || 'ไม่มี';
  $('#pd-audit').innerHTML = d.audit.map(a => `${stamp(a.at)} <b>${esc(a.by || '?')}</b>: ${esc(a.what)}`).join('<br>') || 'ไม่มี';
}
$('#players').onclick = e => { const id = e.target.dataset && e.target.dataset.pd; if (id) loadPlayer(Number(id)).then(() => $('#pd').scrollIntoView({ behavior: 'smooth' })); };
$('#pd-close').onclick = () => { $('#pd').hidden = true; };
$('#pd-save').onclick = async () => {
  const body = { id: pdId, coins: Number($('#pd-c').value) || 0, item: $('#pd-item').value, n: Number($('#pd-n').value) || 0,
    clothes: $('#pd-cl').value.trim(), release: $('#pd-rel').checked, wake: $('#pd-wake').checked, feed: $('#pd-feed').checked, reason: $('#pd-why').value.trim() };
  if (!body.reason) return toast('ใส่เหตุผลก่อน');
  if (!confirm('บันทึกการแก้ไขให้ผู้เล่น #' + pdId + '?')) return;
  const r = await fetch('/api/admin/player', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (d.ok) { toast('แก้แล้ว: ' + d.what.join(', ')); for (const k of ['#pd-c', '#pd-n', '#pd-cl', '#pd-why']) $(k).value = ''; for (const k of ['#pd-rel', '#pd-wake', '#pd-feed']) $(k).checked = false; }
  else toast(d.error === 'nothing' ? 'ไม่มีอะไรเปลี่ยน' : 'แก้ไม่สำเร็จ');
  loadPlayer(pdId); loadPlayers();
};

async function loadLogs() {
  const d = await api('/api/admin/logs?kind=' + logKind);
  // the same message many times shows once, with a count
  const groups = new Map();
  for (const l of d.logs) {
    const k = l.kind + '|' + l.msg;
    const g = groups.get(k);
    if (g) { g.count++; g.ids.push(l.id); } else groups.set(k, { ...l, count: 1, ids: [l.id] });
  }
  const rows = [...groups.values()];
  $('#logs').innerHTML = rows.map(l => {
    const [kname, kcls] = KIND_TH[l.kind] || [l.kind, 'gray'];
    return `<div class="log"><div class="h"><span class="tag ${kcls}">${esc(kname)}</span>${l.count > 1 ? `<span class="count">x${l.count}</span>` : ''}
      <span>${l.name ? esc(l.name) + ` (#${l.account})` : l.account ? '#' + l.account : 'ไม่ได้ล็อกอิน'}</span>
      <span class="when" title="${stamp(l.at)}">${ago(l.at)}</span>
      <button class="btn ghost tiny" data-del="${l.ids.join(',')}">ลบ</button></div>
      <pre>${esc(l.msg)}</pre>${l.ctx ? `<div class="ctx">${esc(l.ctx)}</div>` : ''}</div>`;
  }).join('') || '<p class="small">ไม่มีรายการ เยี่ยมเลย</p>';
}

async function loadChat() {
  const d = await api('/api/admin/chat');
  $('#chat').innerHTML = d.zones.map(z => `<div class="zone"><div class="head" style="${thumb(z.zone) ? `background-image:url(${thumb(z.zone)})` : 'background:#4a3d55'}">
      <span>${esc(ZONE_TH[z.zone])}</span><b>${z.chat.length} ข้อความ</b></div>
      ${z.chat.length ? `<ul>${z.chat.slice().reverse().map(c => `<li><b>${esc(c.name)}</b> ${esc(c.text)}<span class="when">${ago(c.at)}</span></li>`).join('')}</ul>` : '<div class="empty">ยังไม่มีใครคุย</div>'}</div>`).join('');
}

// ---------------------------------------------------------------- events
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  tab = b.dataset.tab;
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('[data-page]').forEach(p => p.hidden = p.dataset.page !== tab);
  load().catch(() => {});
});
document.querySelectorAll('#log-kinds [data-kind]').forEach(b => b.onclick = () => {
  logKind = b.dataset.kind;
  document.querySelectorAll('#log-kinds [data-kind]').forEach(x => x.classList.toggle('on', x === b));
  loadLogs().catch(() => {});
});
$('#logs').onclick = async e => {
  const ids = e.target.dataset && e.target.dataset.del;
  if (!ids) return;
  for (const id of ids.split(',')) await api('/api/admin/logs/delete', { method: 'POST', body: JSON.stringify({ id: Number(id) }) });
  loadLogs();
};
$('#log-clear').onclick = async () => {
  const name = logKind ? KIND_TH[logKind][0] : 'ทุกประเภท';
  if (!confirm(`ลบรายการ "${name}" ทั้งหมดเลยไหม? ลบแล้วเอาคืนไม่ได้`)) return;
  await api('/api/admin/logs/delete', { method: 'POST', body: JSON.stringify({ all: true, kind: logKind }) });
  toast('ลบแล้ว'); loadLogs(); loadOverview();
};
$('#q-go').onclick = () => loadPlayers();
$('#q').onkeydown = e => { if (e.key === 'Enter') loadPlayers(); };
$('#news-text').oninput = e => $('#news-len').textContent = e.target.value.length + '/120';
$('#news-send').onclick = async () => {
  const text = $('#news-text').value.trim();
  if (!text) return toast('พิมพ์ข้อความก่อนนะ');
  if (!confirm('ส่งประกาศนี้ถึงทุกคนที่ออนไลน์?\n\n' + text)) return;
  const d = await api('/api/admin/announce', { method: 'POST', body: JSON.stringify({ text }) });
  $('#news-ok').textContent = d.ok ? 'ส่งแล้ว ' + new Date().toLocaleTimeString('th-TH') : 'ส่งไม่ได้';
  if (d.ok) $('#news-text').value = '';
};
$('#wl-id-add').onclick = async () => {
  const id = $('#wl-id').value.trim().replace('#', '');
  if (!/^\d+$/.test(id)) return toast('ใส่รหัสผู้เล่นเป็นตัวเลข');
  if (await wlPost({ add_id: id, note: $('#wl-id-note').value }, 'เพิ่ม #' + id + ' แล้ว')) { $('#wl-id').value = ''; $('#wl-id-note').value = ''; }
};
$('#wl-mail-add').onclick = async () => {
  const m = $('#wl-mail').value.trim();
  if (!m) return toast('ใส่อีเมลก่อน');
  if (await wlPost({ add_email: m, note: $('#wl-mail-note').value }, 'เชิญแล้ว')) { $('#wl-mail').value = ''; $('#wl-mail-note').value = ''; }
};
$('#wl-toggle').onclick = async e => {
  const to = e.target.dataset.to;
  if (!confirm(to === 'off' ? 'ปลดล็อกให้ทุกคนเข้าเล่นได้เลยไหม?' : 'ล็อกให้เข้าได้เฉพาะ Whitelist ไหม? คนที่ไม่มีสิทธิ์จะเข้าเกมไม่ได้ทันที')) return;
  wlPost({ gate: to }, to === 'off' ? 'ปลดล็อกแล้ว' : 'ล็อกแล้ว');
};
$('#wl-apply-toggle').onclick = e => { const to = e.target.dataset.to; wlPost({ apply: to }, to === 'off' ? 'ปิดรับสมัครแล้ว' : 'เปิดรับสมัครแล้ว'); };
$('#wl-apps').onclick = e => {
  const ds = e.target.dataset || {};
  if (ds.appOk) wlPost({ approve_id: ds.appOk }, 'อนุมัติ #' + ds.appOk + ' แล้ว');
  else if (ds.appNo && confirm('ไม่อนุมัติ #' + ds.appNo + '?')) wlPost({ reject_id: ds.appNo }, 'ไม่อนุมัติแล้ว');
};
$('#wl-table').onclick = e => { const id = e.target.dataset && e.target.dataset.wlDel; if (id && confirm('เอา #' + id + ' ออกจาก Whitelist?')) wlPost({ remove_id: id }, 'เอาออกแล้ว'); };
$('#wl-inv').onclick = e => { const id = e.target.dataset && e.target.dataset.invDel; if (id) wlPost({ remove_invite: id }, 'ยกเลิกคำเชิญแล้ว'); };
$('#refresh').onclick = () => load().then(() => toast('อัปเดตแล้ว')).catch(() => {});
// ---------------------------------------------------------------- install as an app
// Android / PC Chrome and Edge: the browser's own install box (kept from its event for the button);
// iPhone: Share > Add to Home Screen, shown as steps; already running as the app: no button
const install = (() => {
  let saved = null;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inApp = /\bLine\/|FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|; wv\)/.test(ua);
  const isApp = () => navigator.standalone === true || /[?&]app=1(&|$)/.test(location.search) ||
    matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  const show = () => { $('#install').hidden = isApp() || !(saved || ios || /Android/.test(ua)); };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); saved = e; show(); });
  addEventListener('appinstalled', () => { saved = null; $('#install-help').hidden = true; show(); toast('ติดตั้งแล้ว เปิดจากไอคอน LC หลังบ้าน ได้เลย'); });
  $('#install').onclick = () => {
    if (saved) { const e = saved; saved = null; e.prompt(); show(); return; }
    $('#install-steps').textContent = inApp
      ? 'แอปนี้ (เช่น LINE หรือ Facebook) ติดตั้งไม่ได้ กดเมนูของแอปแล้วเลือกเปิดในเบราว์เซอร์ (' + (ios ? 'Safari' : 'Chrome') + ') ก่อน แล้วกดปุ่มนี้อีกครั้ง'
      : ios
        ? 'ใน Safari กดปุ่มแชร์ (สี่เหลี่ยมมีลูกศรชี้ขึ้น) แล้วเลือก "เพิ่มไปยังหน้าจอโฮม"'
        : 'กดเมนูของ Chrome (จุดสามจุดมุมขวาบน) แล้วเลือก "ติดตั้งแอป" หรือ "เพิ่มลงในหน้าจอหลัก"';
    $('#install-help').hidden = false;
  };
  $('#install-close').onclick = () => { $('#install-help').hidden = true; };
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  show();
  return { show };
})();

$('#logout').onclick = () => { token = ''; localStorage.removeItem(TOKEN_KEY); clearInterval(timer); showLogin(); };
// hover tips for the bars
document.addEventListener('mousemove', e => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  const tip = $('#tip');
  if (!t) { tip.hidden = true; return; }
  tip.textContent = t.dataset.tip; tip.hidden = false;
  tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 12) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
});
start();
