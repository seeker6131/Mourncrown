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
  if (tab === 'reports') await loadReports();
  if (tab === 'logs') await loadLogs();
  if (tab === 'chat') await loadChat();
  if (tab === 'wl') await loadWl();
  if (tab === 'topup') await loadThunder();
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
  const free = Math.max(0, d.max - d.used), all = $('#wl-approve-all');
  all.hidden = !d.apps.length;
  all.disabled = !free;
  all.textContent = !free ? 'ที่นั่งเต็มแล้ว' : d.apps.length <= free ? `อนุมัติทั้งหมด (${d.apps.length} คน)` : `อนุมัติ ${free} คนแรก (ที่นั่งเหลือ ${free})`;
  all.dataset.n = Math.min(free, d.apps.length);
  all.dataset.rest = Math.max(0, d.apps.length - free);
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
  $('#rep-badge').hidden = !d.reports_new; $('#rep-badge').textContent = d.reports_new;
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
    tile(d.reports_new || 0, 'แจ้งปัญหาใหม่ รอทีมงานดู', 'look', d.reports_new),
    tile(d.reports24 || 0, 'ผู้เล่นแจ้งปัญหา 24 ชม.', '', 0),
    tile(d.reports_fixing || 0, 'แจ้งปัญหาที่กำลังแก้', '', 0),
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

// ---------------------------------------------------------------- player bug reports
// what a player sent from the game (the kind, their words, up to 3 pictures, what the game knew about itself), what
// the server logged for that player around then, and the team's status and note. Everything the player wrote or the
// game sent is shown through esc() (it is the player's text, never markup)
const CAT_TH = { bug: 'เกมทำงานผิด', stuck: 'ค้าง / หลุด / เข้าไม่ได้', display: 'ภาพ / ปุ่ม / ตัวหนังสือ', money: 'เงิน / ของหาย', other: 'อื่นๆ / แนะนำ' };
const ST_TH = { new: ['ใหม่', 'pink'], fixing: ['กำลังแก้', 'warn'], done: ['แก้แล้ว', ''], wontfix: ['ปิดเรื่อง', 'gray'] };
const INSTALL_TH = { app: 'เปิดจากแอปที่ติดตั้ง', prompt: 'เบราว์เซอร์ (ติดตั้งได้)', ios: 'Safari บน iPhone', ios_inapp: 'เปิดในแอปอื่น (iPhone)',
  android: 'Chrome บน Android', android_inapp: 'เปิดในแอปอื่น (Android)', none: 'เบราว์เซอร์' };
let repSt = '', repId = 0, repUrls = [];
const stTag = st => { const [t, c] = ST_TH[st] || [st, 'gray']; return `<span class="tag ${c}">${esc(t)}</span>`; };
// a short name for the browser and system from its user agent
function uaShort(ua) {
  ua = String(ua || '');
  const os = /iPhone|iPad|iPod/.test(ua) ? 'iOS ' + ((ua.match(/OS (\d+)[._](\d+)/) || []).slice(1, 3).join('.') || '')
    : /Android/.test(ua) ? 'Android ' + ((ua.match(/Android (\d+(\.\d+)?)/) || [])[1] || '')
    : /Windows NT 10/.test(ua) ? 'Windows 10/11' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  const app = /\bLine\//.test(ua) ? 'LINE' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /Instagram/.test(ua) ? 'Instagram' : /TikTok|musical_ly|BytedanceWebview/.test(ua) ? 'TikTok'
    : /EdgA?\/(\d+)/.test(ua) ? 'Edge ' + ua.match(/EdgA?\/(\d+)/)[1] : /SamsungBrowser\/(\d+)/.test(ua) ? 'Samsung Internet ' + ua.match(/SamsungBrowser\/(\d+)/)[1]
    : /CriOS\/(\d+)/.test(ua) ? 'Chrome ' + ua.match(/CriOS\/(\d+)/)[1] : /Chrome\/(\d+)/.test(ua) ? 'Chrome ' + ua.match(/Chrome\/(\d+)/)[1]
    : /Firefox\/(\d+)/.test(ua) ? 'Firefox ' + ua.match(/Firefox\/(\d+)/)[1] : /Safari\//.test(ua) ? 'Safari' : '';
  return [os.trim(), app].filter(Boolean).join(' · ') || 'ไม่ทราบ';
}
const yes = v => v ? 'ใช่' : 'ไม่';
const secsAgo = s => { s = Number(s) || 0; return s < 60 ? s + ' วิก่อน' : s < 3600 ? Math.floor(s / 60) + ' นาทีก่อน' : Math.floor(s / 3600) + ' ชม.ก่อน'; };
const rel = ms => { const m = Math.round(ms / 60000); return m === 0 ? 'เวลาเดียวกัน' : m < 0 ? (-m) + ' นาทีก่อนแจ้ง' : m + ' นาทีหลังแจ้ง'; };

async function loadReports() {
  const q = $('#rep-q').value.trim();
  const d = await api('/api/admin/reports?status=' + repSt + '&q=' + encodeURIComponent(q));
  const c = d.counts || {};
  const all = Object.values(c).reduce((a, b) => a + b, 0);
  document.querySelectorAll('#rep-status [data-st]').forEach(b => { b.querySelector('i').textContent = b.dataset.st ? (c[b.dataset.st] || 0) : all; });
  $('#rep-list').innerHTML = d.reports.map(r => `<div class="rep${r.id === repId ? ' on' : ''}" data-rep="${r.id}">
      <div class="h"><b>#${r.id}</b> ${stTag(r.status)} <span class="tag pink">${esc(CAT_TH[r.cat] || r.cat)}</span>
        ${r.imgs ? `<span class="tag">รูป ${Number(r.imgs)}</span>` : ''}${r.near ? `<span class="tag gray">log ${Number(r.near)}</span>` : ''}
        <span class="when" title="${stamp(r.at)}">${ago(r.at)}</span></div>
      <div class="by">${r.account ? `${esc(r.name || '(ยังไม่ตั้งชื่อ)')} <span class="small">#${Number(r.account)}</span>` : '<span class="small">ไม่ได้เข้าสู่ระบบ</span>'}
        · ${r.started === 0 ? 'หน้าแรก (ยังไม่เข้าเกม)' : esc(ZONE_TH[r.zone] || r.zone || '-')} · ${esc(uaShort(r.ua))}${r.ver ? ` · <span class="small">${esc(String(r.ver).slice(0, 16))}</span>` : ''}</div>
      <div class="msg">${esc(r.msg)}</div></div>`).join('') || `<p class="small">${q || repSt ? 'ไม่พบรายการที่ตรงกับที่เลือก' : 'ยังไม่มีใครแจ้งปัญหา'}</p>`;
}

async function openReport(id) {
  repId = id;
  document.querySelectorAll('#rep-list .rep').forEach(x => x.classList.toggle('on', Number(x.dataset.rep) === id));
  const d = await api('/api/admin/report?id=' + id);
  if (!d.report) { toast('ไม่พบรายการนี้ (อาจถูกลบไปแล้ว)'); $('#rep-detail').hidden = true; return; }
  const r = d.report;
  let ctx = {};
  try { ctx = JSON.parse(r.ctx || '{}') || {}; } catch (e) { ctx = { cut: String(r.ctx || '') }; }
  const g = ctx.game || {}, sc = ctx.screen || {}, pg = ctx.page || {}, nt = ctx.net || {};
  const row = (k, v) => v === undefined || v === null || v === '' ? '' : `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`;
  const xy = a => Array.isArray(a) && a.length === 2 ? `${Number(a[0])} x ${Number(a[1])}` : '';
  const list = (a, f) => Array.isArray(a) && a.length ? `<ol class="trail">${a.slice().reverse().map(f).join('')}</ol>` : '<p class="small">ไม่มี</p>';
  const ns = d.now_state;
  $('#rep-detail').hidden = false;
  $('#rep-detail').innerHTML = `
    <div class="row"><h3 style="margin:0">#${r.id} ${esc(CAT_TH[r.cat] || r.cat)}</h3>${stTag(r.status)}<span class="spacer"></span>
      <button class="btn ghost tiny" id="rep-close">ปิด</button></div>
    <p class="small">แจ้งเมื่อ ${stamp(r.at)} (${ago(r.at)}) · ${r.account ? `โดย <b>${esc(r.name || '(ยังไม่ตั้งชื่อ)')}</b> #${Number(r.account)}
      <button class="btn ghost tiny" data-player="${Number(r.account)}">ดูผู้เล่น</button>` : 'ผู้เล่นยังไม่ได้เข้าสู่ระบบ'}</p>
    <pre class="repmsg">${esc(r.msg)}</pre>
    ${d.pics.length ? `<div class="pics">${d.pics.map(p => `<button class="pic" data-n="${Number(p.n)}"><span class="small">กำลังโหลดรูป ${Number(p.n) + 1}...</span></button>`).join('')}</div>
      <p class="small">กดที่รูปเพื่อดูเต็มจอ</p>` : '<p class="small">ไม่ได้แนบรูป</p>'}
    <div class="row st">สถานะ: ${Object.keys(ST_TH).map(k => `<button class="btn ${k === r.status ? '' : 'ghost'} tiny" data-setst="${k}">${ST_TH[k][0]}</button>`).join('')}</div>
    <div class="note"><textarea id="rep-note" rows="2" maxlength="2000" placeholder="บันทึกของทีมงาน เช่น สาเหตุ แก้ในเวอร์ชันไหน ชดเชยอะไรไปแล้ว">${esc(r.note || '')}</textarea>
      <div class="row"><span class="small">${r.handler ? `แก้ล่าสุดโดย ${esc(r.handler)} ${ago(r.updated)}` : ''}</span><span class="spacer"></span>
      <button class="btn tiny" id="rep-note-save">บันทึกโน้ต</button></div></div>
    <div class="grid2">
      <div><h4>เครื่องและหน้าจอ</h4><table class="kv">
        ${row('เวอร์ชันเกม', ctx.ver)}${row('อุปกรณ์', uaShort(ctx.ua) === 'ไม่ทราบ' ? (ctx.platform || 'ไม่ทราบ') : uaShort(ctx.ua))}${row('เปิดเกมแบบ', INSTALL_TH[sc.install] || sc.install)}
        ${row('หน้าต่างเกม (px)', xy(sc.window))}${row('ขนาดเกม (base)', xy(sc.base))}${row('แนว', sc.portrait === undefined ? '' : sc.portrait ? 'แนวตั้ง' : 'แนวนอน')}
        ${row('เต็มจอ', sc.full === undefined ? '' : yes(sc.full))}${row('จอสัมผัส', sc.touch === undefined ? '' : yes(sc.touch))}
        ${row('หน้าเว็บ (CSS px)', xy(pg.css))}${row('ความละเอียดจอ', pg.dpr ? pg.dpr + 'x · จอ ' + xy(pg.screen) : '')}
        ${row('ตั้งค่า', sc.ui === undefined ? '' : `UI ${['ปกติ', 'ใหญ่', 'ใหญ่มาก'][sc.ui] || sc.ui} · ตัวอักษร ${['ปกติ', 'ใหญ่', 'ใหญ่มาก'][sc.font] || sc.font} · ซูม ${['อัตโนมัติ', '1x', '2x', '3x'][sc.zoom] || sc.zoom} · จอ ${sc.orient || ''}`)}
        ${row('ภาษา / แรม', pg.lang ? pg.lang + (pg.mem ? ' · แรม ' + pg.mem + ' GB' : '') : '')}${row('เน็ต', nt.online === undefined ? '' : (nt.online ? 'ออนไลน์' : 'ออฟไลน์') + (nt.guest ? ' · บัญชีแขก' : '') + (pg.online === false ? ' · เบราว์เซอร์บอกว่าไม่มีเน็ต' : ''))}
        ${row('เกมเดินที่', g.fps ? g.fps + ' fps' : '')}${row('เปิดฟอร์มแจ้งนาน', ctx.form_s ? ctx.form_s + ' วินาที' : '')}
        ${row('เบราว์เซอร์เต็ม', ctx.ua)}</table></div>
      <div><h4>ในเกมตอนแจ้ง</h4><table class="kv">
        ${row('อยู่ที่', (g.started === false ? 'หน้าแรก (ยังไม่เข้าเกม)' + (g.zone ? ' · ตัวละครเซฟไว้ที่ ' : '') : '') + (g.zone ? (ZONE_TH[g.zone] || g.zone) + (Array.isArray(g.pos) && g.pos.length ? ` (x ${Number(g.pos[0])}, y ${Number(g.pos[1])})` : '') : ''))}
        ${row('ชื่อตัวละคร', g.name)}${row('เข้าเกมแล้ว', g.started === undefined ? '' : yes(g.started))}${row('วันในเกม', g.clock ? String(g.clock).replace(/\s+/g, ' ') : g.day ? 'วันที่ ' + g.day : '')}
        ${row('เงิน', g.coins === undefined ? '' : num(g.coins) + ' เหรียญ' + (g.gold ? ' · ' + num(g.gold) + ' ทอง' : '') + (Array.isArray(g.bank) ? ' · ธนาคาร ' + num(g.bank[0]) : ''))}
        ${row('อิ่ม / ก้าวร้าว', g.hunger === undefined ? '' : g.hunger + '% / ' + g.aggro)}
        ${row('สถานะ', [g.jailed && 'ติดคุก', g.serving && 'บำเพ็ญประโยชน์', g.fainted && 'สลบ', g.fishing && 'ตกปลาอยู่', g.fight && 'ต่อยกันอยู่', g.onboarded === false && 'ยังไม่ผ่าน ตม.'].filter(Boolean).join(', ') || (g.zone ? 'ปกติ' : ''))}
        ${row('คนอื่นในโซน', g.peers === undefined ? '' : g.peers + ' คน')}</table>
        ${ns ? `<h4>ตัวละครตอนนี้ (จากเซิร์ฟเวอร์)</h4><div class="row chips-s">${[['เหรียญ', num(ns.coins)], ['ธนาคาร', num(ns.bank_coins)], ['อิ่ม', ns.hunger + '%'], ['ของ', num(ns.items)], ['ชุด', num(ns.clothes)],
          ['วันในเกม', ns.day], ns.jailed ? ['สถานะ', 'ติดคุก'] : null, ns.fainted ? ['สถานะ', 'สลบ'] : null].filter(Boolean).map(([k, v]) => `<span class="pill">${esc(k)} <i>${esc(v)}</i></span>`).join('')}</div>` : ''}</div>
    </div>
    <div class="grid2">
      <div><h4>ทำอะไรมาก่อนแจ้ง (ล่าสุดอยู่บน)</h4>${list(ctx.trail, t => `<li><span class="small">${secsAgo(t[0])}</span> ${esc(t[1])}</li>`)}
        <h4>ข้อความที่เด้งในเกม</h4>${list(ctx.toasts, t => `<li><span class="small">${secsAgo(t[0])}</span> ${esc(t[1])}</li>`)}</div>
      <div><h4>error ในหน้าเว็บของผู้เล่น</h4>${list(pg.errs, t => `<li><span class="small">${secsAgo(t[0])}</span> <code>${esc(t[1])}</code></li>`)}
        <h4>log ของผู้เล่นช่วงนั้น (1 ชม.ก่อน ถึง 10 นาทีหลัง)</h4>${d.near.length ? d.near.map(l => { const [kn, kc] = KIND_TH[l.kind] || [l.kind, 'gray'];
          return `<div class="log"><div class="h"><span class="tag ${kc}">${esc(kn)}</span><span class="when" title="${stamp(l.at)}">${rel(l.at - r.at)}</span></div><pre>${esc(l.msg)}</pre>${l.ctx ? `<div class="ctx">${esc(l.ctx)}</div>` : ''}</div>`; }).join('') : '<p class="small">ไม่มี</p>'}</div>
    </div>
    ${d.others.length ? `<h4>เรื่องอื่นที่ผู้เล่นคนนี้แจ้ง</h4>${d.others.map(o => `<div class="rep mini" data-rep="${o.id}"><b>#${o.id}</b> ${stTag(o.status)} <span class="tag pink">${esc(CAT_TH[o.cat] || o.cat)}</span>
      <span class="when">${ago(o.at)}</span><div class="msg">${esc(o.msg)}</div></div>`).join('')}` : ''}
    <details><summary class="small">ข้อมูลทั้งหมดที่เกมส่งมา (JSON)</summary><pre class="raw">${esc(JSON.stringify(ctx, null, 2))}</pre></details>
    <div class="row"><span class="spacer"></span><button class="btn ghost tiny" id="rep-del">ลบรายการนี้</button></div>`;
  // the pictures come with the team's sign-in, so they are fetched and shown from memory
  for (const u of repUrls) URL.revokeObjectURL(u);
  repUrls = [];
  for (const p of d.pics) {
    const el = $(`#rep-detail .pic[data-n="${Number(p.n)}"]`);
    try {
      const res = await fetch(`/api/admin/report_img?id=${r.id}&n=${Number(p.n)}`, { headers: { authorization: 'Bearer ' + token } });
      if (!res.ok) throw new Error(res.status);
      const u = URL.createObjectURL(await res.blob());
      repUrls.push(u);
      if (repId !== r.id || !el) continue;
      el.innerHTML = `<img src="${u}" alt="รูปที่ ${Number(p.n) + 1}">`;
      el.dataset.url = u;
    } catch (e) { if (el) el.innerHTML = '<span class="small">โหลดรูปไม่ได้</span>'; }
  }
}
async function repPost(body, okMsg) {
  const d = await api('/api/admin/report', { method: 'POST', body: JSON.stringify(body) });
  if (d.ok) toast(okMsg); else toast('ทำไม่สำเร็จ');
  return !!d.ok;
}
$('#rep-list').onclick = e => { const c = e.target.closest('[data-rep]'); if (c) openReport(Number(c.dataset.rep)).then(() => { if (innerWidth < 900) $('#rep-detail').scrollIntoView({ behavior: 'smooth' }); }).catch(() => {}); };
$('#rep-detail').onclick = async e => {
  const t = e.target;
  const pic = t.closest('.pic');
  if (pic && pic.dataset.url) { $('#lb-img').src = pic.dataset.url; $('#lightbox').hidden = false; return; }
  const other = t.closest('[data-rep]');
  if (other) return openReport(Number(other.dataset.rep)).then(() => $('#rep-detail').scrollIntoView({ behavior: 'smooth' })).catch(() => {});
  if (t.id === 'rep-close') { $('#rep-detail').hidden = true; repId = 0; document.querySelectorAll('#rep-list .rep').forEach(x => x.classList.remove('on')); return; }
  if (t.dataset.player) {
    document.querySelector('.tabs [data-tab="players"]').click();
    return loadPlayer(Number(t.dataset.player)).then(() => $('#pd').scrollIntoView({ behavior: 'smooth' })).catch(() => {});
  }
  if (t.dataset.setst) {
    if (await repPost({ id: repId, status: t.dataset.setst }, 'เปลี่ยนเป็น "' + ST_TH[t.dataset.setst][0] + '" แล้ว')) { openReport(repId).catch(() => {}); loadReports().catch(() => {}); loadOverview().catch(() => {}); }
    return;
  }
  if (t.id === 'rep-note-save') {
    if (await repPost({ id: repId, note: $('#rep-note').value }, 'บันทึกโน้ตแล้ว')) openReport(repId).catch(() => {});
    return;
  }
  if (t.id === 'rep-del') {
    if (!confirm(`ลบรายการแจ้ง #${repId} และรูปของมันเลยไหม? ลบแล้วเอาคืนไม่ได้`)) return;
    if (await repPost({ id: repId, delete: true }, 'ลบแล้ว')) { $('#rep-detail').hidden = true; repId = 0; loadReports().catch(() => {}); loadOverview().catch(() => {}); }
  }
};
document.querySelectorAll('#rep-status [data-st]').forEach(b => b.onclick = () => {
  repSt = b.dataset.st;
  document.querySelectorAll('#rep-status [data-st]').forEach(x => x.classList.toggle('on', x === b));
  loadReports().catch(() => {});
});
$('#rep-go').onclick = () => loadReports().catch(() => {});
$('#rep-q').onkeydown = e => { if (e.key === 'Enter') loadReports().catch(() => {}); };
$('#lightbox').onclick = () => { $('#lightbox').hidden = true; };
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#lightbox').hidden = true; });

async function loadChat() {
  const d = await api('/api/admin/chat');
  $('#chat').innerHTML = d.zones.map(z => `<div class="zone"><div class="head" style="${thumb(z.zone) ? `background-image:url(${thumb(z.zone)})` : 'background:#4a3d55'}">
      <span>${esc(ZONE_TH[z.zone])}</span><b>${z.chat.length} ข้อความ</b></div>
      ${z.chat.length ? `<ul>${z.chat.slice().reverse().map(c => `<li><b>${esc(c.name)}</b> ${esc(c.text)}<span class="when">${ago(c.at)}</span></li>`).join('')}</ul>` : '<div class="empty">ยังไม่มีใครคุย</div>'}</div>`).join('');
}

// ---------------------------------------------------------------- top-up: the Thunder slip-check key
// the key goes to the server once and never comes back: the page only hears whether one is set and its last 4 characters
function showThunder(th) {
  const s = $('#th-state');
  s.className = 'pill ' + (th && th.set ? 'good' : 'warn');
  s.innerHTML = th && th.set ? `มีคีย์แล้ว <i>ลงท้าย ${esc(th.tail)}</i>` : '<i>ยังไม่ได้ใส่คีย์</i>';
  s.title = th && th.set && th.at ? 'ตั้งเมื่อ ' + stamp(th.at) + (th.by ? ' โดยผู้เล่น #' + th.by : '') : '';
  $('#th-remove').hidden = !(th && th.set);
  $('#th-save').textContent = th && th.set ? 'เปลี่ยนคีย์' : 'บันทึกคีย์';
}
function thunderMsg(text, good) { const m = $('#th-msg'); m.textContent = text; m.className = 'small ' + (good ? 'good' : 'bad'); }
function thunderInfoRows(i) {
  const box = $('#th-info');
  if (!i) { box.hidden = true; return; }
  const q = i.max === null ? (i.used === null ? '-' : num(i.used) + ' ครั้ง (ไม่จำกัด)') : `${num(i.used)} / ${num(i.max)} ครั้ง` + (i.remaining === null ? '' : ` · เหลือ ${num(i.remaining)}`);
  const end = Date.parse(i.expires), days = Math.ceil((end - Date.now()) / 864e5);
  const exp = Number.isFinite(end) ? new Date(end).toLocaleDateString('th-TH-u-ca-gregory', { day: 'numeric', month: 'short', year: 'numeric' })
    + (i.expired || days <= 0 ? ' (หมดอายุแล้ว)' : ` (อีก ${days} วัน)`) : '-';
  const rows = [['แอป', i.app || '-'], ['สาขา (branch)', (i.branch || '-') + (i.active ? '' : ' (ปิดอยู่)')], ['แพ็กเกจ', i.product || '-'],
    ['ใช้ตรวจไปเดือนนี้', q], ['หมดอายุ', exp]];
  if (i.credit !== null) rows.push(['เครดิต', num(i.credit)]);
  box.querySelector('tbody').innerHTML = rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
  box.hidden = false;
}
async function loadThunder() { showThunder((await api('/api/admin/thunder')).thunder); }
async function thunderPost(body, busy) {
  const btn = busy; const was = btn.textContent;
  btn.disabled = true; btn.textContent = 'กำลังถาม Thunder...';
  try { return await api('/api/admin/thunder', { method: 'POST', body: JSON.stringify(body) }); }
  catch (e) { return { ok: false, msg: e.message === 'auth' ? '' : 'ส่งไม่สำเร็จ ลองใหม่อีกครั้ง' }; }
  finally { btn.disabled = false; btn.textContent = was; }
}
$('#th-form').onsubmit = async e => {
  e.preventDefault();
  const key = $('#th-key').value.trim();
  if (!key) { thunderMsg('วางคีย์จากหน้า Thunder ลงในช่องก่อน', false); $('#th-key').focus(); return; }
  const d = await thunderPost({ key }, $('#th-save'));
  if (d.thunder) showThunder(d.thunder);
  if (d.ok) {
    $('#th-key').value = ''; $('#th-key').type = 'password'; $('#th-eye').textContent = 'แสดง';
    thunderMsg('บันทึกแล้ว คีย์ใช้ได้', true); thunderInfoRows(d.info); toast('บันทึกคีย์ Thunder แล้ว');
  } else { thunderMsg('ยังไม่ได้บันทึก: ' + (d.msg || 'คีย์ใช้ไม่ได้'), false); thunderInfoRows(null); }
};
$('#th-eye').onclick = () => {
  const k = $('#th-key'); const show = k.type === 'password';
  k.type = show ? 'text' : 'password'; $('#th-eye').textContent = show ? 'ซ่อน' : 'แสดง';
};
$('#th-test').onclick = async () => {
  const d = await thunderPost({ test: true }, $('#th-test'));
  if (d.thunder) showThunder(d.thunder);
  if (d.ok) { thunderMsg('เชื่อมต่อ Thunder ได้ คีย์ใช้งานได้', true); thunderInfoRows(d.info); }
  else { thunderMsg(d.msg || 'ทดสอบไม่สำเร็จ', false); thunderInfoRows(null); }
};
$('#th-remove').onclick = async () => {
  if (!confirm('ลบคีย์ Thunder ออกจากเซิร์ฟเวอร์เกมไหม?\nหลังลบ ระบบจะตรวจสลิปอัตโนมัติไม่ได้จนกว่าจะใส่คีย์ใหม่')) return;
  const d = await thunderPost({ remove: true }, $('#th-remove'));
  if (d.thunder) showThunder(d.thunder);
  if (d.ok) { thunderMsg('ลบคีย์แล้ว', true); thunderInfoRows(null); }
};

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
$('#wl-approve-all').onclick = async e => {
  const { n, rest } = e.target.dataset;
  if (!confirm(`อนุมัติ ${n} คน ตามลำดับคนที่สมัครก่อนเลยไหม?` + (+rest ? `\nที่นั่งไม่พอ อีก ${rest} คนจะยังรออยู่` : ''))) return;
  e.target.disabled = true;
  const r = await fetch('/api/admin/whitelist', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify({ approve_all: true }) });
  const d = await r.json().catch(() => ({}));
  toast(d.ok ? `อนุมัติแล้ว ${d.approved} คน` + (d.waiting ? ` · ยังรออีก ${d.waiting} คน` : '') : d.error === 'full' ? 'ที่นั่งเต็มแล้ว' : 'ทำไม่สำเร็จ');
  loadWl();
};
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
