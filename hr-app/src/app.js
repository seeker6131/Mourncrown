import * as A from './analysis.js';
import { isNative, bleSupported, pickStrap, speak as say, saveFile, keepAwake, vibrate } from './platform.js';

const $ = id => document.getElementById(id);
const COLORS = ['var(--z1)', 'var(--z2)', 'var(--z3)', 'var(--z4)', 'var(--z5)'];
const cssVar = v => getComputedStyle(document.body).getPropertyValue(v.slice(4, -1)).trim();
const fmtT = sec => { sec = Math.max(0, Math.round(sec)); const h = sec / 3600 | 0, m = (sec % 3600) / 60 | 0, s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s).padStart(2, '0'); };
const today = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD ตามเวลาเครื่อง

// ================= ข้อมูลที่เก็บถาวร =================
const KEY = 'hrSmart.v2';
const store = Object.assign({ settings: {}, thresholds: null, hrv: [], sessions: [] }, JSON.parse(localStorage.getItem(KEY) || '{}'));
// โหมดทดลองไม่บันทึกอะไรลงเครื่อง เพื่อไม่ให้ข้อมูลจำลองปนกับข้อมูลจริง
const persist = () => { if (!demoTimer) localStorage.setItem(KEY, JSON.stringify(store)); };
const reloadStore = () => { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.keys(store).forEach(k => delete store[k]); Object.assign(store, { settings: {}, thresholds: null, hrv: [], sessions: [] }, d); };

const SET_FIELDS = ['age', 'weight', 'sex', 'restHr', 'maxHr', 'alertHr', 'voice', 'voiceTest'];
function bindInputs() {
  const val = el => el.type === 'checkbox' ? el.checked : el.value === '' ? '' : (el.type === 'number' ? +el.value : el.value);
  const put = (el, v) => { if (v === undefined) return; el.type === 'checkbox' ? el.checked = v : el.value = v; };
  SET_FIELDS.forEach(k => { put($(k), store.settings[k]); $(k).addEventListener('change', () => { store.settings[k] = val($(k)); persist(); refreshAll(); }); });
}

// ================= ค่าส่วนตัวที่ใช้คำนวณ =================
const S = () => store.settings;
const num = v => (typeof v === 'number' && !isNaN(v) ? v : null);
const P = {
  age: () => num(S().age) ?? 30,
  weight: () => num(S().weight) ?? 65,
  sex: () => S().sex || 'm',
  // HR สูงสุด: ค่าที่ใส่เอง > ค่าสูงสุดที่สายรัดเคยวัดได้จริง (ถ้าเกินสูตร) > สูตร Tanaka
  seenMax: () => Math.max(0, ...store.sessions.map(s => s.max)),
  hrMax: () => num(S().maxHr) ?? Math.max(Math.round(208 - 0.7 * P.age()), P.seenMax()),
  hrMaxSrc: () => num(S().maxHr) ? 'ที่ใส่เอง' : P.seenMax() > Math.round(208 - 0.7 * P.age()) ? 'สูงสุดที่วัดได้จริง' : 'สูตร Tanaka (±10) — ใส่ค่าจริงในตั้งค่าจะแม่นกว่า',
  hrRest() {
    if (num(S().restHr)) return { v: S().restHr, src: 'ที่ใส่เอง' };
    const h = store.hrv.slice(-7);
    if (h.length) return { v: Math.round(h.reduce((a, b) => a + b.hr, 0) / h.length), src: `เฉลี่ย HRV เช้า ${h.length} วัน` };
    return { v: 60, src: 'ค่าเริ่มต้น (ยังไม่ได้วัด)' };
  },
  thr() {
    if (store.thresholds) return { ...store.thresholds, src: `ทดสอบ DFA-a1 (${store.thresholds.date})` };
    return null;
  },
  vo2() {
    const r = P.hrRest(); if (r.src.startsWith('ค่าเริ่ม')) return null;
    return { v: A.vo2maxUth(P.hrMax(), r.v), src: 'ประมาณ (Uth ±10%)' };
  },
  zones() { const t = P.thr(); return A.buildZones({ aet: t?.aet, ant: t?.ant, max: P.hrMax() }); },
  // แบ่ง 3 โซน (Seiler): ต่ำกว่า AeT / ระหว่าง / เหนือ AnT
  band(hr) { const t = P.thr(); const aet = t?.aet ?? P.hrMax() * 0.77, ant = t?.ant ?? P.hrMax() * 0.88;
    return hr < aet ? 'easy' : hr < ant ? 'mid' : 'hard'; },
};
function zoneOf(hr) { let z = -1; P.zones().forEach((Z, i) => { if (hr >= Z.lo) z = i; }); return z; }

// ================= สถานะระหว่างใช้งาน =================
let strap = null, manualClose = false, demoTimer = null;
let live = [], beats = [], lastHr = null, lastZone = -2, lastAlert = 0, lastA1 = null, lastA1At = 0;
let firstDataAt = 0, rrSeen = false;
let session = null, test = null, hrvRun = null;

const speak = (t, kind = 'voice') => { if (S()[kind] !== false) say(t); };
function setStatus(t, on) { $('status').textContent = t; if (on !== undefined) $('dot').classList.toggle('on', on); }
function setConnected(on) {
  ['btnStart', 'btnTest', 'btnHrv'].forEach(id => $(id).disabled = !on || (id === 'btnStart' && session?.running) || (id === 'btnTest' && !!test) || (id === 'btnHrv' && !!hrvRun));
  $('btnConnect').textContent = strap ? 'ตัดการเชื่อมต่อ' : 'เชื่อมต่อ';
}

// ================= Bluetooth =================
function parseHeartRate(dv) {
  const f = dv.getUint8(0); let i = 1;
  const hr = f & 1 ? dv.getUint16(i, true) : dv.getUint8(i); i += f & 1 ? 2 : 1;
  const contact = f & 4 ? !!(f & 2) : null;
  if (f & 8) i += 2; // energy expended (ไม่ใช้)
  const rr = [];
  if (f & 16) for (; i + 1 < dv.byteLength; i += 2) rr.push(dv.getUint16(i, true) * 1000 / 1024);
  return { hr, contact, rr };
}
const handlers = {
  onData: dv => onData(parseHeartRate(dv)),
  onBattery: dv => $('sBatt').textContent = dv ? dv.getUint8(0) + '%' : 'n/a',
  onDisconnect: () => reconnect(),
};
async function connect() {
  if (!bleSupported) { $('noBle').style.display = 'block'; return; }
  stopDemo();
  try {
    setStatus('กำลังค้นหา… (สวมสายรัดให้ขั้วแนบผิว)');
    strap = await pickStrap();
    manualClose = false;
    setStatus('กำลังเชื่อมต่อ ' + strap.name + '…');
    await strap.open(handlers);
    setStatus('เชื่อมต่อแล้ว: ' + strap.name, true);
    firstDataAt = 0; rrSeen = false;
    keepAwake(); setConnected(true);
  } catch (e) {
    strap = null; setConnected(false);
    setStatus(/cancel|NotFound/i.test(e.name + e.message) ? 'ยกเลิกการเลือกอุปกรณ์' : 'เชื่อมต่อไม่สำเร็จ: ' + e.message, false);
  }
}
async function reconnect() {
  setStatus('หลุดการเชื่อมต่อ', false);
  if (manualClose || !strap) return;
  for (let n = 1; n <= 6 && strap && !manualClose; n++) {
    setStatus(`กำลังเชื่อมต่อใหม่ (${n}/6)…`);
    await new Promise(r => setTimeout(r, 1500 * n));
    try { await strap.open(handlers); setStatus('เชื่อมต่อแล้ว: ' + strap.name, true); return; } catch {}
  }
  setStatus('เชื่อมต่อใหม่ไม่สำเร็จ — กดเชื่อมต่ออีกครั้ง', false);
}
function disconnect() { manualClose = true; strap?.close(); strap = null; setStatus('ตัดการเชื่อมต่อแล้ว', false); setConnected(false); }

// ================= โหมดทดลอง (จำลอง ramp test 25 นาที) =================
function startDemo() {
  if (demoTimer) return stopDemo();
  if (strap) disconnect();
  let t = 0, x = 0, acc = 0;
  demoTimer = setInterval(() => {
    t++;
    const u = Math.min(1, Math.max(0, (t - 120) / 1500)); // ความหนัก 0→1
    const hr = 70 + 115 * u;
    const target = 1.25 - 1.0 * u;                        // a1 จำลองลดลงตามความหนัก
    const phi = Math.max(-0.6, Math.min(0.93, (target - 0.5) * 1.35));
    const sd = 45 * (1 - u) + 6, base = 60000 / hr, rr = [];
    acc += 1000;
    while (acc > base) {
      const g = (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.73;
      x = phi * x + Math.sqrt(1 - phi * phi) * g;
      rr.push(base + sd * x); acc -= base;
    }
    onData({ hr: Math.round(hr + (Math.random() - .5) * 2), contact: true, rr });
  }, 1000);
  $('btnDemo').textContent = 'ปิดทดลอง'; $('sBatt').textContent = 'demo';
  setStatus('โหมดทดลอง (ข้อมูลจำลอง — ไม่บันทึกลงเครื่อง)', true); setConnected(true);
}
function stopDemo() {
  if (!demoTimer) return;
  clearInterval(demoTimer); demoTimer = null;
  test = null; hrvRun = null; if (session) session.running = false;
  reloadStore(); live = []; beats = []; lastHr = null; refreshAll();
  $('btnDemo').textContent = 'ทดลอง'; setStatus('ยังไม่เชื่อมต่อ', false); setConnected(false);
}

// ================= รับข้อมูล =================
function onData({ hr, contact, rr }) {
  const now = Date.now();
  if (!firstDataAt) firstDataAt = now;
  if (contact === false || hr === 0) {
    $('sContact').textContent = '⚠ ไม่แนบ';
    $('zoneName').textContent = 'สายรัดไม่สัมผัสผิว — ทำขั้วให้ชื้นแล้วรัดให้แน่น';
    return;
  }
  $('sContact').textContent = contact === null ? 'ไม่รายงาน' : '✓ ดี';
  if (rr.length) rrSeen = true;
  $('noRr').style.display = !rrSeen && now - firstDataAt > 15000 ? 'block' : 'none';

  lastHr = hr;
  $('bpm').textContent = hr;
  const h = $('heart'); h.classList.remove('beat'); void h.offsetWidth; h.classList.add('beat');

  for (const v of rr) {
    beats.push({ t: now, rr: v });
    session?.running && session.rr.push(v);
    test && test.rr.push(v);
    hrvRun && hrvRun.rr.push({ t: now, rr: v });
  }
  beats = beats.filter(b => now - b.t < 180000);
  live.push({ t: now, hr }); live = live.filter(x => now - x.t < 300000);

  const z = zoneOf(hr);
  updateZoneUi(z, hr);
  checkAlert(hr, now);

  // HRV RMSSD 60 วินาทีล่าสุด (แก้ artifact แล้ว)
  const w = beats.filter(b => now - b.t < 60000).map(b => b.rr);
  if (w.length >= 30) { const c = A.correctArtifacts(w); $('sHrv').textContent = c.artifactPct <= 5 ? A.rmssd(c.rr).toFixed(0) : '—'; }

  if (now - lastA1At >= 5000) { lastA1At = now; updateA1(now); }
  if (session?.running) recordSample(now, hr, z, rr);
  if (test) testTick(now, hr);
  if (hrvRun) hrvTick(now);
  drawLiveChart();
}

function updateZoneUi(z, hr) {
  const zs = P.zones();
  [...$('zonebar').children].forEach((d, i) => d.classList.toggle('active', i === z));
  $('zoneName').textContent = z < 0 ? 'ต่ำกว่าโซน 1 · พัก' : zs[z].name;
  $('zoneName').style.color = z < 0 ? 'var(--mute)' : COLORS[z];
  const t = P.thr();
  $('zoneBasis').textContent = t ? `โซนจาก AeT ${t.aet} / AnT ${t.ant} bpm — ${t.src}` : `โซนจาก %HRmax ${P.hrMax()} (${P.hrMaxSrc()}) — ทำทดสอบ AeT/AnT เพื่อให้แม่นขึ้น`;
  if (z !== lastZone) { if (lastZone !== -2 && !test && !hrvRun) speak(z < 0 ? `พัก ${hr}` : `โซน ${z + 1}, ${hr}`); lastZone = z; }
}

function updateA1(now) {
  const r = A.windowAlpha1(beats, now);
  if (!r) { $('sA1').textContent = '--'; $('qA1').textContent = rrSeen ? 'กำลังเก็บ RR (2 นาที)' : 'ไม่มี RR'; $('sQual').textContent = '--'; lastA1 = null; return; }
  lastA1 = r;
  const good = r.artifactPct <= A.MAX_ARTIFACT;
  $('sA1').textContent = good ? r.a1.toFixed(2) : '—';
  $('qA1').textContent = good ? 'หน้าต่าง 2 นาที' : 'สัญญาณรบกวนเกิน — ไม่แสดง';
  $('sQual').innerHTML = `<span class="pill ${r.artifactPct <= 1 ? 'ok' : good ? 'warn' : 'bad'}">${r.artifactPct <= 1 ? 'ดีมาก' : good ? 'พอใช้' : 'แย่'}</span>`;
  $('qQual').textContent = `artifact ${r.artifactPct.toFixed(1)}%`;
  if (good) {
    const st = r.a1 > A.AET_A1 ? ['ต่ำกว่า AeT', 'var(--z2)'] : r.a1 > A.ANT_A1 ? ['AeT–AnT', 'var(--z4)'] : ['เหนือ AnT', 'var(--z5)'];
    $('sState').textContent = st[0]; $('sState').style.color = st[1];
    $('qState').textContent = 'จาก a1 (หน่วง ~1–2 นาที)';
  } else { $('sState').textContent = '--'; $('qState').textContent = ''; }
  updateInsight(now);
}

function checkAlert(hr, now) {
  const lim = num(S().alertHr), el = $('alert');
  if (lim && hr > lim) {
    el.textContent = `⚠ ชีพจร ${hr} เกิน ${lim} bpm`; el.style.display = 'block';
    if (now - lastAlert > 30000) { lastAlert = now; speak('ชีพจรสูงเกินกำหนด ลดความหนักลง'); vibrate([200, 100, 200]); }
  } else el.style.display = 'none';
}

// ================= บันทึกการซ้อม =================
function startSession() {
  session = { running: true, start: Date.now(), last: Date.now(), samples: [], rr: [], kcal: 0, trimp: 0,
              zoneSec: [0, 0, 0, 0, 0, 0], band: { easy: 0, mid: 0, hard: 0 }, sum: 0, n: 0, max: 0 };
  $('btnStart').disabled = true; $('btnStop').disabled = false; $('btnCsv').disabled = true;
  speak('เริ่มบันทึก');
}
function recordSample(now, hr, z, rr) {
  const s = session, dt = Math.min(5, (now - s.last) / 1000); s.last = now;
  s.samples.push([new Date(now).toISOString(), hr, z + 1, rr.map(v => v.toFixed(0)).join(' '), lastA1 && lastA1.artifactPct <= A.MAX_ARTIFACT ? lastA1.a1.toFixed(3) : '']);
  s.sum += hr; s.n++; s.max = Math.max(s.max, hr);
  s.zoneSec[z + 1] += dt; s.band[P.band(hr)] += dt;
  s.kcal += A.kcalPerMin(hr, { age: P.age(), weight: P.weight(), sex: P.sex() }) * dt / 60;
  s.trimp += A.trimp(hr, dt, { rest: P.hrRest().v, max: P.hrMax(), sex: P.sex() });
  $('sAvg').textContent = `${Math.round(s.sum / s.n)} / ${s.max}`;
  $('sKcal').textContent = Math.round(s.kcal);
  $('sTrimp').textContent = s.trimp.toFixed(0);
  const tot = s.zoneSec.reduce((a, b) => a + b, 0) || 1;
  $('zoneTimes').innerHTML = s.zoneSec.map((sec, i) =>
    `<div class="zt"><span>${i ? 'โซน ' + i : 'พัก'}</span><div class="bar"><i style="width:${sec / tot * 100}%;background:${i ? COLORS[i - 1] : '#444'}"></i></div><span>${fmtT(sec)}</span></div>`).join('');
}
function stopSession() {
  if (!session?.running) return;
  const s = session; s.running = false; s.end = Date.now();
  $('btnStart').disabled = false; $('btnStop').disabled = true; $('btnCsv').disabled = !s.samples.length;
  if (s.n > 30) {
    store.sessions.push({ date: new Date(s.start).toISOString(), dur: (s.end - s.start) / 1000, avg: Math.round(s.sum / s.n), max: s.max,
      kcal: Math.round(s.kcal), trimp: Math.round(s.trimp), band: s.band });
    store.sessions = store.sessions.slice(-300); persist(); renderLab();
  }
  const peak = lastHr; speak('หยุดบันทึก ยืนพักหนึ่งนาทีเพื่อวัดการฟื้นตัว');
  $('insight').innerHTML = '⏱ กำลังวัด <b>Heart Rate Recovery</b> — หยุดนิ่ง 60 วินาที…';
  s.hrrPending = true;
  setTimeout(() => {
    s.hrrPending = false;
    if (lastHr == null || peak == null) return;
    const d = peak - lastHr;
    const m = d >= 25 ? 'ดีมาก' : d >= 12 ? 'ปกติ' : 'ต่ำ (≤12 bpm สัมพันธ์กับความฟิตต่ำ/ล้า — Cole et al. 1999)';
    $('insight').innerHTML = `❤️ HR Recovery 1 นาที: <b>${d} bpm</b> (${peak} → ${lastHr}) · ${m}`;
    const last = store.sessions[store.sessions.length - 1]; if (last && s.n > 30) { last.hrr = d; persist(); renderLab(); }
    speak(`ชีพจรลดลง ${d} ครั้ง ในหนึ่งนาที`);
  }, 60000);
}
function exportCsv() {
  const rows = [['time', 'hr_bpm', 'zone', 'rr_ms', 'dfa_a1'], ...session.samples];
  saveFile('hr-' + new Date(session.start).toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.csv', rows.map(r => r.join(',')).join('\n'));
}
setInterval(() => {
  if (!session) return;
  $('timer').textContent = fmtT(((session.running ? Date.now() : session.end) - session.start) / 1000).padStart(8, '00:');
}, 500);

// ================= คำแนะนำสด =================
function updateInsight(now) {
  if (session?.hrrPending) return;
  const tips = [], recent = live.filter(x => now - x.t < 30000).map(x => x.hr);
  if (recent.length > 5) { const d = recent[recent.length - 1] - recent[0];
    tips.push(d > 8 ? `📈 ชีพจรกำลังขึ้น (+${d} ใน 30 วิ)` : d < -8 ? `📉 ชีพจรกำลังลง (${d} ใน 30 วิ)` : '➖ ชีพจรคงที่'); }
  const t = P.thr();
  if (t && lastHr) {
    const b = P.band(lastHr);
    tips.push(b === 'easy' ? `🟦 ต่ำกว่า AeT (${t.aet}) — โซนสร้างฐานแอโรบิก: ควรเป็น ~80% ของเวลาซ้อม`
      : b === 'mid' ? `🟨 ระหว่าง AeT–AnT — "โซนกลาง" เหนื่อยแต่ได้ผลน้อยกว่า ถ้าตั้งใจซ้อมเบาให้ลดลงต่ำกว่า ${t.aet}`
      : `🟥 เหนือ AnT (${t.ant}) — ใช้สำหรับ interval สั้น ๆ เท่านั้น`);
  } else tips.push('🧪 ยังไม่มี AeT/AnT ส่วนตัว — ไปที่แท็บ AeT/AnT เพื่อทดสอบ');
  if (lastA1 && lastA1.artifactPct <= A.MAX_ARTIFACT && t && lastHr && Math.abs(lastHr - t.aet) < 6 && session?.running) {
    const drift = lastA1.a1 < A.AET_A1 ? 'a1 ต่ำกว่า 0.75 แล้ว — ร่างกายเริ่มล้า (cardiac drift) แนะนำลดความหนักเล็กน้อย' : 'a1 ยังอยู่เหนือ 0.75 — ยังอยู่ใต้ AeT จริง';
    tips.push('🧠 ' + drift);
  }
  $('insight').innerHTML = tips.join('<br>');
}

// ================= ทดสอบ AeT / AnT =================
const WARM = 600, STAGE = 120;
function startTest() {
  if (!rrSeen && !demoTimer) { alert('ยังไม่ได้รับค่า RR จากสายรัด — รอสักครู่หลังเชื่อมต่อแล้วลองใหม่'); return; }
  test = { start: Date.now(), points: [], rr: [], stage: -1, belowAnt: 0, notified: false };
  $('btnTest').disabled = true; $('btnTestStop').disabled = false; $('btnRr').disabled = true;
  $('testResult').innerHTML = 'กำลังทดสอบ… วอร์มอัพเบา ๆ 10 นาที';
  speak('เริ่มทดสอบ วอร์มอัพเบาๆ สิบนาที', 'voiceTest');
  if (!session?.running) startSession();
}
function testTick(now, hr) {
  const el = (now - test.start) / 1000;
  $('tTime').textContent = fmtT(el); $('tHr').textContent = hr;
  if (el < WARM) { $('tStage').textContent = 'วอร์มอัพ ' + fmtT(WARM - el); }
  else {
    const st = Math.floor((el - WARM) / STAGE) + 1;
    $('tStage').textContent = 'ระดับ ' + st;
    if (st !== test.stage) { test.stage = st; speak(st === 1 ? 'เริ่มเพิ่มความหนัก ระดับหนึ่ง' : `เพิ่มความหนัก ระดับ ${st}`, 'voiceTest'); }
  }
  if (!lastA1 || now - lastA1At > 100) return; // เก็บจุดเฉพาะตอนเพิ่งคำนวณ a1 (ทุก 5 วิ)
  $('tA1').textContent = lastA1.a1.toFixed(2); $('tArt').textContent = lastA1.artifactPct.toFixed(1) + '%';
  $('tArt').style.color = lastA1.artifactPct <= A.MAX_ARTIFACT ? '' : 'var(--z5)';
  if (el >= WARM - 120) test.points.push({ t: el, hr: lastA1.hr, a1: lastA1.a1, artifactPct: lastA1.artifactPct });
  // ผ่าน AnT ต่อเนื่อง 1 นาที → บอกให้หยุดได้
  test.belowAnt = el > WARM && lastA1.artifactPct <= A.MAX_ARTIFACT && lastA1.a1 < A.ANT_A1 ? test.belowAnt + 1 : 0;
  if (test.belowAnt >= 12 && !test.notified) { test.notified = true; speak('ผ่านเกณฑ์ไร้ออกซิเจนแล้ว หยุดทดสอบได้', 'voiceTest'); vibrate([300, 100, 300]); }
  drawA1Chart(test.points);
}
function stopTest() {
  if (!test) return;
  const t = test; test = null;
  $('btnTest').disabled = !(strap || demoTimer); $('btnTestStop').disabled = true; $('btnRr').disabled = !t.rr.length;
  lastTestRr = t.rr;
  stopSession();
  const pts = t.points.filter(p => p.t >= WARM - 120);
  const r = A.detectThresholds(pts);
  drawA1Chart(pts, r.ok ? r : null);
  if (!r.ok) { $('testResult').innerHTML = '❌ วิเคราะห์ไม่ได้: ' + r.reason; return; }
  const dropped = pts.filter(p => p.artifactPct > A.MAX_ARTIFACT).length;
  const notes = [];
  if (!r.aetReached) notes.push('⚠ a1 ไม่เคยสูงกว่า 0.75 — เริ่ม ramp หนักเกินไป, AeT ได้จากการต่อเส้น (extrapolate) ความแม่นต่ำลง');
  if (!r.antReached) notes.push('⚠ a1 ยังไม่ถึง 0.5 — AnT ได้จากการต่อเส้น ควรทดสอบให้หนักขึ้นอีก');
  if (dropped) notes.push(`ตัดจุดที่สัญญาณรบกวนเกิน ${A.MAX_ARTIFACT}% ออก ${dropped} จุด`);
  pendingResult = { aet: r.aet, ant: r.ant, r2: +r.r2.toFixed(2), confidence: r.confidence, n: r.n, date: today(), hrMaxSeen: r.hrMax };
  $('testResult').innerHTML = `<h2>ผลการทดสอบ</h2>
    <div class="grid"><div class="stat"><div class="k">AeT (VT1)</div><div class="v">${r.aet} bpm</div></div>
    <div class="stat"><div class="k">AnT (VT2)</div><div class="v">${r.ant} bpm</div></div>
    <div class="stat"><div class="k">ความเชื่อมั่น</div><div class="v" style="font-size:16px">${r.confidence}</div><div class="q">R² = ${r.r2.toFixed(2)}, ${r.n} จุด</div></div></div>
    <div class="muted" style="margin-top:8px">${notes.join('<br>') || 'ข้อมูลครอบคลุมทั้งสองเกณฑ์ ✓'}<br>
    แนะนำทดสอบซ้ำอีกครั้งในสัปดาห์ถัดไปเพื่อยืนยัน (ผลซ้ำควรต่างกัน ≤ 5 bpm) · ส่งออก RR ไปตรวจใน Kubios ได้</div>
    <div class="row" style="margin-top:10px"><button class="primary" id="btnSaveThr">ใช้ค่านี้กำหนดโซน</button></div>`;
  $('btnSaveThr').onclick = () => {
    store.thresholds = pendingResult; store.thrHistory = [...(store.thrHistory || []), pendingResult].slice(-20);
    persist(); refreshAll(); $('btnSaveThr').disabled = true; $('btnSaveThr').textContent = 'บันทึกแล้ว ✓';
  };
  speak(`ผลทดสอบ เกณฑ์แอโรบิก ${r.aet} เกณฑ์ไร้ออกซิเจน ${r.ant}`, 'voiceTest');
}
let pendingResult = null, lastTestRr = [];

// ================= HRV ตอนเช้า =================
const HRV_SETTLE = 60, HRV_MEASURE = 120;
function startHrv() {
  if (!rrSeen && !demoTimer) { alert('ยังไม่ได้รับค่า RR จากสายรัด'); return; }
  hrvRun = { start: Date.now(), rr: [] };
  $('btnHrv').disabled = true; $('hrvResult').textContent = 'นอนนิ่ง ๆ หายใจปกติ…';
  speak('เริ่มวัด นอนนิ่งๆ หายใจปกติ', 'voiceTest');
}
function hrvTick(now) {
  const el = (now - hrvRun.start) / 1000;
  $('hrvTime').textContent = fmtT(HRV_SETTLE + HRV_MEASURE - el);
  if (el < HRV_SETTLE + HRV_MEASURE) return;
  const run = hrvRun; hrvRun = null; $('btnHrv').disabled = false; $('hrvTime').textContent = '';
  const w = run.rr.filter(b => (b.t - run.start) / 1000 >= HRV_SETTLE).map(b => b.rr);
  const c = A.correctArtifacts(w);
  if (w.length < 60 || c.artifactPct > 5) {
    $('hrvResult').innerHTML = `❌ สัญญาณรบกวนมาก (artifact ${c.artifactPct.toFixed(1)}%, ${w.length} beats) — ทำขั้วให้ชื้น อยู่นิ่ง แล้ววัดใหม่`;
    speak('วัดไม่สำเร็จ กรุณาวัดใหม่', 'voiceTest'); return;
  }
  const rm = A.rmssd(c.rr), hr = Math.round(60000 / (c.rr.reduce((a, b) => a + b, 0) / c.rr.length));
  if (hr > 100) { $('hrvResult').innerHTML = `❌ HR ${hr} bpm สูงเกินกว่าจะเป็นค่าขณะพัก — นอนพักให้นิ่งแล้ววัดใหม่ (ไม่บันทึก)`; return; }
  const hist = store.hrv.filter(h => h.date !== today());
  const rd = A.readiness(hist, rm);
  store.hrv = [...hist, { date: today(), rmssd: +rm.toFixed(1), hr, art: +c.artifactPct.toFixed(1) }].slice(-365);
  persist(); refreshAll();
  const color = { low: 'bad', normal: 'ok', high: 'ok', baseline: 'warn' }[rd.level];
  $('hrvResult').innerHTML = `<div class="grid"><div class="stat"><div class="k">RMSSD</div><div class="v">${rm.toFixed(0)} ms</div><div class="q">ln = ${rd.ln.toFixed(2)}</div></div>
    <div class="stat"><div class="k">HR พัก</div><div class="v">${hr}</div></div>
    <div class="stat"><div class="k">คุณภาพ</div><div class="v" style="font-size:16px">${c.artifactPct.toFixed(1)}%</div><div class="q">artifact</div></div></div>
    <p><span class="pill ${color}">${{ low: 'ควรเบา/พัก', normal: 'ปกติ', high: 'พร้อมมาก', baseline: 'สร้าง baseline' }[rd.level]}</span> ${rd.msg}</p>`;
  speak(rd.msg.split('—')[0], 'voiceTest');
}

// ================= กราฟ =================
function prep(c) {
  const dpr = devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
  if (c.width !== Math.round(W * dpr)) { c.width = W * dpr; c.height = H * dpr; }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  g.font = '11px system-ui'; return { g, W, H };
}
function hline(g, W, y, color, dash = [5, 4]) { g.save(); g.strokeStyle = color; g.setLineDash(dash); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.restore(); }
function drawLiveChart() {
  const c = $('chart'); if (!c.offsetParent) return;
  const { g, W, H } = prep(c), mx = P.hrMax(), lo = Math.round(mx * 0.35), hi = mx + 5;
  const y = v => H - 4 - (v - lo) / (hi - lo) * (H - 8);
  const zs = P.zones();
  zs.forEach((Z, i) => { const top = i === 4 ? hi : zs[i + 1].lo; g.globalAlpha = .1; g.fillStyle = cssVar(COLORS[i]); g.fillRect(0, y(top), W, y(Z.lo) - y(top)); });
  g.globalAlpha = 1;
  const t = P.thr();
  if (t) { hline(g, W, y(t.aet), cssVar('var(--z2)')); hline(g, W, y(t.ant), cssVar('var(--z5)')); }
  g.fillStyle = '#8a90a0'; [lo + 10, Math.round((lo + hi) / 2), mx].forEach(v => g.fillText(v, 4, y(v) - 2));
  if (live.length < 2) return;
  const now = Date.now(), x = tt => W - (now - tt) / 300000 * W;
  g.strokeStyle = '#ef4444'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath();
  live.forEach((p, i) => i ? g.lineTo(x(p.t), y(p.hr)) : g.moveTo(x(p.t), y(p.hr))); g.stroke();
}
function drawA1Chart(pts, fit) {
  const c = $('a1chart'); if (!c.offsetParent) return;
  const { g, W, H } = prep(c);
  const hrs = pts.map(p => p.hr), lo = Math.min(90, ...hrs) - 5, hi = Math.max(170, ...hrs) + 5;
  const x = v => 28 + (v - lo) / (hi - lo) * (W - 36), y = a => H - 18 - (a - 0.2) / 1.3 * (H - 26);
  g.fillStyle = '#8a90a0';
  [0.5, 0.75, 1.0, 1.25].forEach(a => g.fillText(a.toFixed(2), 0, y(a) + 4));
  for (let v = Math.ceil(lo / 20) * 20; v <= hi; v += 20) g.fillText(v, x(v) - 8, H - 4);
  hline(g, W, y(A.AET_A1), cssVar('var(--z2)')); hline(g, W, y(A.ANT_A1), cssVar('var(--z5)'));
  pts.forEach(p => { g.fillStyle = p.artifactPct > A.MAX_ARTIFACT ? '#555' : '#e8eaf0'; g.beginPath(); g.arc(x(p.hr), y(Math.max(0.2, Math.min(1.5, p.a1))), 2.5, 0, 7); g.fill(); });
  if (fit) {
    g.strokeStyle = '#ef4444'; g.lineWidth = 2; g.beginPath();
    g.moveTo(x(lo), y(fit.intercept + fit.slope * lo)); g.lineTo(x(hi), y(fit.intercept + fit.slope * hi)); g.stroke();
    [[fit.aet, 'AeT', '--z2'], [fit.ant, 'AnT', '--z5']].forEach(([hr, n, col]) => {
      g.save(); g.strokeStyle = cssVar(`var(${col})`); g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x(hr), 0); g.lineTo(x(hr), H - 16); g.stroke(); g.restore();
      g.fillStyle = cssVar(`var(${col})`); g.fillText(`${n} ${hr}`, x(hr) + 3, 12);
    });
  }
}
function drawHrvChart() {
  const c = $('hrvchart'); if (!c.offsetParent) return;
  const { g, W, H } = prep(c), h = store.hrv.slice(-60);
  if (h.length < 2) { g.fillStyle = '#8a90a0'; g.fillText('ต้องมีข้อมูลอย่างน้อย 2 วัน', 8, 20); return; }
  const ln = h.map(e => Math.log(e.rmssd)), lo = Math.min(...ln) - 0.2, hi = Math.max(...ln) + 0.2;
  const x = i => 30 + i / (h.length - 1) * (W - 38), y = v => H - 8 - (v - lo) / (hi - lo) * (H - 16);
  const m = ln.reduce((a, b) => a + b) / ln.length, sd = Math.sqrt(ln.reduce((a, b) => a + (b - m) ** 2, 0) / ln.length);
  g.fillStyle = 'rgba(34,197,94,.12)'; g.fillRect(30, y(m + 0.5 * sd), W - 38, y(m - 0.5 * sd) - y(m + 0.5 * sd));
  g.fillStyle = '#8a90a0'; [lo + 0.2, hi - 0.2].forEach(v => g.fillText(v.toFixed(1), 0, y(v) + 4));
  g.strokeStyle = '#3b82f6'; g.lineWidth = 2; g.beginPath();
  ln.forEach((_, i) => { const s = ln.slice(Math.max(0, i - 6), i + 1), a = s.reduce((p, q) => p + q) / s.length; i ? g.lineTo(x(i), y(a)) : g.moveTo(x(i), y(a)); }); g.stroke();
  g.fillStyle = '#e8eaf0'; ln.forEach((v, i) => { g.beginPath(); g.arc(x(i), y(v), 3, 0, 7); g.fill(); });
}

// ================= แท็บพัฒนาการ / ประวัติ =================
function renderLab() {
  const t = P.thr(), r = P.hrRest(), v = P.vo2(), dt = store.thresholds;
  const rows = [
    ['AeT (VT1)', t ? `${t.aet} bpm` : '—', t?.src || 'ยังไม่ได้ทดสอบ'],
    ['AnT (VT2)', t ? `${t.ant} bpm` : '—', t?.src || ''],
    ['HR สูงสุด', `${P.hrMax()} bpm`, P.hrMaxSrc()],
    ['HR พัก', `${r.v} bpm`, r.src],
    ['VO2max', v ? `${v.v.toFixed(1)} ml/kg/min` : '—', v?.src || 'ต้องมี HR พักจาก HRV เช้า'],
    ['AnT เป็น % ของ HRmax', t ? Math.round(t.ant / P.hrMax() * 100) + '%' : '—', 'ยิ่งสูงยิ่งทนทาน (นักกีฬาฝึกดี ~88–92%)'],
  ];
  $('profileTable').innerHTML = '<tr><th>ค่า</th><th>ผล</th><th>ที่มา / ความแม่น</th></tr>' + rows.map(r => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td><td class="muted">${r[2]}</td></tr>`).join('');
  const hist = store.thrHistory || [];
  if (hist.length > 1) $('profileTable').innerHTML += `<tr><td colspan=3 class="muted">ผลทดสอบย้อนหลัง: ${hist.slice(-5).map(h => `${h.date}: ${h.aet}/${h.ant}`).join(' · ')}</td></tr>`;

  // พัฒนาการจากการทดสอบซ้ำ
  const th = store.thrHistory || [];
  if (th.length) {
    const f = th[0], l = th[th.length - 1], sign = d => (d > 0 ? '+' : '') + d;
    let html = `<table><tr><th>วันที่</th><th>AeT</th><th>AnT</th><th>ความเชื่อมั่น</th></tr>${th.slice(-10).reverse().map(h => `<tr><td>${h.date}</td><td>${h.aet}</td><td>${h.ant}</td><td>${h.confidence}</td></tr>`).join('')}</table>`;
    if (th.length > 1) {
      html += `<p>เทียบครั้งแรก: AeT <b>${sign(l.aet - f.aet)}</b> bpm, AnT <b>${sign(l.ant - f.ant)}</b> bpm</p>`;
      const prev = th[th.length - 2], gap = (new Date(l.date) - new Date(prev.date)) / 864e5;
      if (gap <= 14) {
        const d = Math.max(Math.abs(l.aet - prev.aet), Math.abs(l.ant - prev.ant));
        html += `<p><span class="pill ${d <= 5 ? 'ok' : d <= 10 ? 'warn' : 'bad'}">ทดสอบซ้ำต่างกัน ${d} bpm</span> ${d <= 5 ? 'ผลสม่ำเสมอ เชื่อถือได้' : 'ผลยังไม่นิ่ง — ตรวจการรัดสาย/โปรโตคอลให้เหมือนเดิม แล้วทดสอบอีกครั้ง'}</p>`;
      } else if (Math.abs(l.ant - f.ant) <= 2) html += '<p class="muted">ยังไม่เห็นการเปลี่ยนแปลงชัดเจน (การเปลี่ยน ≤ 2–3 bpm อยู่ในความคลาดเคลื่อนของการวัด)</p>';
    }
    $('progress').innerHTML = html;
  } else $('progress').innerHTML = '<div class="muted">ยังไม่มีผลทดสอบ — ไปที่แท็บ AeT/AnT</div>';
  drawProgChart(th);

  // Polarized 7 วัน
  const wk = store.sessions.filter(s => Date.now() - new Date(s.date) < 7 * 864e5);
  const b = wk.reduce((a, s) => ({ easy: a.easy + s.band.easy, mid: a.mid + s.band.mid, hard: a.hard + s.band.hard }), { easy: 0, mid: 0, hard: 0 });
  const pa = A.polarizedAdvice(b);
  if (pa) $('polar').innerHTML = [['ต่ำกว่า AeT', pa.pe, 'var(--z2)', b.easy], ['AeT–AnT', pa.pm, 'var(--z4)', b.mid], ['เหนือ AnT', pa.ph, 'var(--z5)', b.hard]]
    .map(([n, p, c, s]) => `<div class="zt"><span>${n}</span><div class="bar"><i style="width:${p}%;background:${c}"></i></div><span>${p.toFixed(0)}%</span></div>`).join('')
    + `<p>${pa.msg}</p>${P.thr() ? '' : '<p>⚠ ยังไม่มี AeT/AnT — ใช้ค่าประมาณ 77%/88% HRmax</p>'}`;
  $('histTable').innerHTML = store.sessions.length ? '<tr><th>วันที่</th><th>เวลา</th><th>เฉลี่ย/สูงสุด</th><th>TRIMP</th><th>HRR</th></tr>' +
    store.sessions.slice(-20).reverse().map(s => `<tr><td>${s.date.slice(5, 10)}</td><td>${fmtT(s.dur)}</td><td>${s.avg}/${s.max}</td><td>${s.trimp}</td><td>${s.hrr ?? '—'}</td></tr>`).join('')
    : '<tr><td class="muted">ยังไม่มีการบันทึก</td></tr>';
}

function drawProgChart(th) {
  const c = $('progchart');
  c.style.display = th.length < 2 ? 'none' : '';
  if (th.length < 2 || !c.offsetParent) return;
  const { g, W, H } = prep(c);
  const vals = th.flatMap(h => [h.aet, h.ant]), lo = Math.min(...vals) - 8, hi = Math.max(...vals) + 8;
  const x = i => 30 + i / (th.length - 1) * (W - 40), y = v => H - 14 - (v - lo) / (hi - lo) * (H - 24);
  g.fillStyle = '#8a90a0'; [lo + 8, hi - 8].forEach(v => g.fillText(Math.round(v), 0, y(v) + 4));
  [['aet', '--z2'], ['ant', '--z5']].forEach(([k, col]) => {
    g.strokeStyle = g.fillStyle = cssVar(`var(${col})`); g.lineWidth = 2; g.beginPath();
    th.forEach((h, i) => i ? g.lineTo(x(i), y(h[k])) : g.moveTo(x(i), y(h[k]))); g.stroke();
    th.forEach((h, i) => { g.beginPath(); g.arc(x(i), y(h[k]), 3, 0, 7); g.fill(); });
    g.fillText(k === 'aet' ? 'AeT' : 'AnT', x(th.length - 1) - 24, y(th[th.length - 1][k]) - 6);
  });
}

function refreshAll() { renderLab(); drawLiveChart(); drawHrvChart(); if (lastHr) updateZoneUi(zoneOf(lastHr), lastHr); }

// ================= เริ่มต้น =================
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.id === 'tab-' + b.dataset.tab));
  refreshAll(); if (b.dataset.tab === 'test') drawA1Chart(test?.points || []);
});
$('btnConnect').onclick = () => strap ? disconnect() : connect();
$('btnDemo').onclick = startDemo;
$('btnStart').onclick = startSession;
$('btnStop').onclick = stopSession;
$('btnCsv').onclick = exportCsv;
$('btnTest').onclick = startTest;
$('btnTestStop').onclick = stopTest;
$('btnRr').onclick = () => saveFile(`rr-test-${today()}.txt`, lastTestRr.map(v => Math.round(v)).join('\n'), 'text/plain');
$('btnHrv').onclick = startHrv;
$('btnExport').onclick = () => saveFile(`hr-smart-backup-${today()}.json`, JSON.stringify(store, null, 1), 'application/json');
$('btnReset').onclick = () => { if (confirm('ลบข้อมูลทั้งหมด (ผลทดสอบ, HRV, ประวัติ)?')) { localStorage.removeItem(KEY); location.reload(); } };
addEventListener('resize', refreshAll);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && (strap || demoTimer) && keepAwake());
if (!bleSupported) $('noBle').style.display = 'block';
bindInputs(); refreshAll();
if (!isNative && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// สำหรับทดสอบอัตโนมัติ
window.__hr = { A, store, P, get test() { return test; } };
