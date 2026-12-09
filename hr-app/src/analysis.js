// ===== การวิเคราะห์เชิงลึกจาก RR interval =====
// อ้างอิง: Rogers et al. 2021 (DFA a1 กับ VT1), Rogers 2021/Gronwald (VT2 ที่ a1≈0.5),
// Plews et al. (lnRMSSD baseline), Uth et al. 2004 (VO2max), Keytel 2005 (kcal), Banister (TRIMP)

export const AET_A1 = 0.75; // ระดับ DFA-a1 ที่สอดคล้องกับ Aerobic threshold (VT1)
export const ANT_A1 = 0.5;
export const MAX_ARTIFACT = 3; // % artifact สูงสุดที่ยอมรับ (Rogers et al. 2021: >3% ทำให้ a1 เพี้ยน)  // ระดับ DFA-a1 ที่สอดคล้องกับ Anaerobic threshold (VT2)

const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

/** แก้ beat ผิดปกติ (ไฟฟ้าสถิต, สายหลวม, หัวใจเต้นผิดจังหวะ) โดยเทียบกับค่ามัธยฐานรอบข้าง
 *  คืน { rr: series ที่แก้แล้ว, artifactPct } */
export function correctArtifacts(rr, tol = 0.2) {
  const out = [], n = rr.length; let bad = 0;
  for (let i = 0; i < n; i++) {
    const w = rr.slice(Math.max(0, i - 5), Math.min(n, i + 6));
    const med = median(w);
    if (rr[i] < 250 || rr[i] > 2500 || Math.abs(rr[i] - med) > tol * med) { out.push(med); bad++; }
    else out.push(rr[i]);
  }
  return { rr: out, artifactPct: n ? (bad / n) * 100 : 0 };
}

/** ตัดแนวโน้มช้าแบบ Smoothness Priors (Tarvainen 2002, λ=500 เหมือน Kubios)
 *  แก้ (I + λ²D2ᵀD2) trend = rr ด้วย banded Cholesky (bandwidth 2) */
export function detrendSmoothnessPriors(rr, lambda = 500) {
  const n = rr.length; if (n < 5) return rr.slice();
  const L2 = lambda * lambda;
  // เมทริกซ์ห้าแถบ: d0 (ทแยง), d1, d2 (บนทแยง)
  const d0 = new Float64Array(n), d1 = new Float64Array(n), d2 = new Float64Array(n);
  for (let r = 0; r < n - 2; r++) {           // แต่ละแถวของ D2 = [1,-2,1] ที่คอลัมน์ r..r+2
    const c = [1, -2, 1];
    for (let a = 0; a < 3; a++) for (let b = a; b < 3; b++) {
      const v = L2 * c[a] * c[b], i = r + a, k = b - a;
      if (k === 0) d0[i] += v; else if (k === 1) d1[i] += v; else d2[i] += v;
    }
  }
  for (let i = 0; i < n; i++) d0[i] += 1;
  // Cholesky แบบแถบ: A = L Lᵀ, L มี l0 (ทแยง), l1, l2 (ใต้ทแยง)
  const l0 = new Float64Array(n), l1 = new Float64Array(n), l2 = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    if (i >= 2) l2[i] = d2[i - 2] / l0[i - 2];
    if (i >= 1) l1[i] = (d1[i - 1] - (i >= 2 ? l2[i] * l1[i - 1] : 0)) / l0[i - 1];
    l0[i] = Math.sqrt(d0[i] - l1[i] * l1[i] - l2[i] * l2[i]);
  }
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) y[i] = (rr[i] - (i >= 1 ? l1[i] * y[i - 1] : 0) - (i >= 2 ? l2[i] * y[i - 2] : 0)) / l0[i];
  const t = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) t[i] = (y[i] - (i + 1 < n ? l1[i + 1] * t[i + 1] : 0) - (i + 2 < n ? l2[i + 2] * t[i + 2] : 0)) / l0[i];
  const m = mean(rr);
  return rr.map((v, i) => v - t[i] + m);
}

/** Detrended Fluctuation Analysis ช่วงสั้น (box 4–16 beats) → alpha1 */
export function dfaAlpha1(rr, nMin = 4, nMax = 16) {
  if (rr.length < nMax * 4) return null;
  const m = mean(rr);
  const y = []; let c = 0;
  for (const v of rr) { c += v - m; y.push(c); }
  const lx = [], ly = [];
  for (let n = nMin; n <= nMax; n++) {
    const boxes = Math.floor(y.length / n); let sse = 0;
    // ทำทั้งจากต้นและจากท้าย series เพื่อใช้ข้อมูลให้ครบ
    for (const off of [0, y.length - boxes * n]) {
      for (let b = 0; b < boxes; b++) {
        const s = off + b * n;
        // linear fit ภายใน box (x = 0..n-1)
        let sx = 0, sy = 0, sxx = 0, sxy = 0;
        for (let k = 0; k < n; k++) { const v = y[s + k]; sx += k; sy += v; sxx += k * k; sxy += k * v; }
        const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx), icpt = (sy - slope * sx) / n;
        for (let k = 0; k < n; k++) { const r = y[s + k] - (icpt + slope * k); sse += r * r; }
      }
    }
    const F = Math.sqrt(sse / (2 * boxes * n));
    if (F > 0) { lx.push(Math.log10(n)); ly.push(Math.log10(F)); }
  }
  return linreg(lx, ly).slope;
}

export function rmssd(rr) {
  if (rr.length < 5) return null;
  let s = 0; for (let i = 1; i < rr.length; i++) s += (rr[i] - rr[i - 1]) ** 2;
  return Math.sqrt(s / (rr.length - 1));
}

export function linreg(x, y) {
  const n = x.length, mx = mean(x), my = mean(y);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r2: syy ? (sxy * sxy) / (sxx * syy) : 0 };
}

/** คำนวณ DFA-a1 แบบหน้าต่างเลื่อน 2 นาที จาก beats [{t(ms), rr(ms)}] */
export function windowAlpha1(beats, now, windowMs = 120000) {
  const w = beats.filter(b => now - b.t <= windowMs).map(b => b.rr);
  if (w.length < 80) return null;
  const { rr, artifactPct } = correctArtifacts(w);
  const a1 = dfaAlpha1(detrendSmoothnessPriors(rr));
  const hr = 60000 / mean(rr); // HR เฉลี่ยของหน้าต่างเดียวกับ a1 (ไม่ให้เกิดความหน่วงระหว่าง ramp)
  return a1 == null ? null : { a1, artifactPct, hr, beats: w.length };
}

/** หา HR ที่ AeT/AnT จากจุด {hr, a1} ระหว่าง ramp test (linear regression a1 ~ HR) */
export function detectThresholds(points) {
  const valid = points.filter(p => p.artifactPct <= MAX_ARTIFACT && p.a1 > 0.2 && p.a1 < 1.3);
  if (valid.length < 8) return { ok: false, reason: 'ข้อมูลน้อยเกินไป — ทำ ramp ให้นานขึ้น (≥ 15 นาที)' };
  const minA = Math.min(...valid.map(p => p.a1)), maxA = Math.max(...valid.map(p => p.a1));
  // ใช้ช่วงที่ a1 กำลังลดลง (ตัดช่วงวอร์มอัพที่ยังไม่ขึ้นความหนัก)
  const fit = linreg(valid.map(p => p.hr), valid.map(p => p.a1));
  if (fit.slope >= 0) return { ok: false, reason: 'a1 ไม่ลดลงตามความหนัก — อาจเพิ่มความหนักไม่พอหรือสัญญาณรบกวนมาก' };
  const hrAt = a => Math.round((a - fit.intercept) / fit.slope);
  const res = { ok: true, aet: hrAt(AET_A1), ant: hrAt(ANT_A1), r2: fit.r2, n: valid.length, slope: fit.slope, intercept: fit.intercept,
                aetReached: maxA >= AET_A1 && minA <= AET_A1, antReached: minA <= ANT_A1,
                hrMax: Math.max(...points.map(p => p.hr)) };
  res.confidence = fit.r2 > 0.7 && res.aetReached ? 'สูง' : fit.r2 > 0.45 ? 'ปานกลาง' : 'ต่ำ';
  return res;
}

/** ประเมิน readiness จาก lnRMSSD เช้าวันนี้เทียบ baseline ของตัวเอง */
export function readiness(history, today) {
  const ln = Math.log(today);
  const past = history.map(h => Math.log(h.rmssd));
  if (past.length < 5) return { level: 'baseline', ln, msg: `กำลังสร้าง baseline (${past.length}/5 วัน) — วัดทุกเช้าต่อเนื่อง` };
  const recent = past.slice(-7), m7 = mean(recent);
  const all = past.slice(-60), m = mean(all), sd = Math.sqrt(mean(all.map(v => (v - m) ** 2))) || 0.05;
  const lo = m - 0.5 * sd, hi = m + 0.5 * sd;
  const roll = mean([...past.slice(-6), ln]);
  let level, msg;
  if (roll < lo) { level = 'low'; msg = 'HRV ต่ำกว่าช่วงปกติ — ร่างกายยังฟื้นตัวไม่ครบ: วันนี้ซ้อมเบา (ต่ำกว่า AeT) หรือพัก'; }
  else if (ln < m - 1.5 * sd) { level = 'low'; msg = 'HRV เช้านี้ลดลงมากผิดปกติ (อาจป่วย/นอนน้อย/เครียด) — แนะนำพัก'; }
  else if (roll > hi * 1.0 && ln > hi) { level = 'high'; msg = 'HRV สูงกว่าปกติ — พร้อมมาก: เหมาะกับวันซ้อมหนัก (interval เหนือ AnT)'; }
  else { level = 'normal'; msg = 'HRV อยู่ในช่วงปกติ — ซ้อมตามแผนได้ รวมถึงวันหนัก'; }
  return { level, ln, m7, lo, hi, msg };
}

/** VO2max โดยประมาณ (Uth): 15.3 × HRmax / HRrest */
export const vo2maxUth = (hrMax, hrRest) => (hrMax && hrRest ? 15.3 * hrMax / hrRest : null);

/** แคลอรี่ต่อนาที (Keytel) */
export function kcalPerMin(hr, { age, weight, sex, vo2max }) {
  // ถ้ารู้ VO2max ใช้สมการแบบมี VO2max (แม่นกว่า: r=0.91 เทียบ r=0.86 แบบไม่มี)
  const kj = vo2max ? (sex === 'f' ? (-59.3954 + 0.45 * hr + 0.380 * vo2max + 0.103 * weight + 0.274 * age)
                                   : (-95.7735 + 0.634 * hr + 0.404 * vo2max + 0.394 * weight + 0.271 * age)) : sex === 'f' ? (-20.4022 + 0.4472 * hr - 0.1263 * weight + 0.074 * age)
                        : (-55.0969 + 0.6309 * hr + 0.1988 * weight + 0.2017 * age);
  return Math.max(0, kj / 4.184);
}

/** TRIMP (Banister) ต่อ dt วินาที */
export function trimp(hr, dt, { rest, max, sex }) {
  const r = Math.max(0, Math.min(1, (hr - rest) / (max - rest)));
  return (dt / 60) * r * 0.64 * Math.exp((sex === 'f' ? 1.67 : 1.92) * r);
}

/** สร้าง 5 โซนจาก threshold ส่วนตัว (ถ้ามี) หรือจาก %HRmax */
export function buildZones(p) {
  const N = ['โซน 1 · ฟื้นตัว', 'โซน 2 · ฐานแอโรบิก (ต่ำกว่า AeT)', 'โซน 3 · Tempo (AeT–AnT)', 'โซน 4 · Threshold (≈AnT)', 'โซน 5 · VO2max'];
  if (p.aet && p.ant) {
    const lo = [Math.round(p.aet * 0.85), p.aet - 8, p.aet, p.ant - 3, p.ant + 4];
    return N.map((name, i) => ({ name, lo: lo[i], basis: 'threshold' }));
  }
  return N.map((name, i) => ({ name, lo: Math.round(p.max * (0.5 + i * 0.1)), basis: '%HRmax' }));
}

/** สัดส่วนความหนักแบบ 3 โซน (Seiler) จากเวลา {easy, mid, hard} วินาที */
export function polarizedAdvice({ easy, mid, hard }) {
  const tot = easy + mid + hard;
  if (tot < 600) return null;
  const pe = easy / tot * 100, pm = mid / tot * 100, ph = hard / tot * 100;
  let msg;
  if (pe >= 75 && pm <= 10) msg = 'สัดส่วนดีมาก (Polarized ~80/20) — รูปแบบที่งานวิจัยพบว่าพัฒนาเร็วที่สุดในนักกีฬาความทนทาน';
  else if (pm > 25) msg = 'ซ้อมใน "โซนกลาง" (AeT–AnT) มากเกินไป — เหนื่อยแต่พัฒนาช้า: ให้ easy วันให้เบาจริง ๆ และ hard วันให้หนักจริง ๆ';
  else if (pe < 70) msg = 'ซ้อมหนักเกินสัดส่วน — เพิ่มเวลาซ้อมเบาต่ำกว่า AeT ให้ได้ ~80%';
  else msg = 'ใกล้เคียงเป้าหมาย 80/20 — คงไว้';
  return { pe, pm, ph, msg };
}
