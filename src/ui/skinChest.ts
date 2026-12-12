// 🎁 The skin treasure-chest event (director 25 Nov: "a 7-day event only — its own menu, a game-like moving button; a treasure
// chest with an aura; open 1 or 2-10 at a time; sound + the chest bursting open 'boom!', what you got, take it, done; the ticket
// exchange in here too; when the event ends the menu, the chest and the tickets are all gone" + "a catalogue tab to look at the
// skins, what they do and their effects"; then "the opening must look professional, no cut-and-pasted pictures").
// The rules are the server's (src/systems/skinGacha.ts: sgRoll / sgSpark, the event window SKIN_EV); this is only the window.
// Everything that moves is drawn in code on a canvas (glow, rays, sparks, coins, rings) around the one chest picture.
import { runtime, bus, EV } from '../core/events';
import { act, callServer, isOnline, refused } from '../net/client';
import { SKINS, SKIN_BY_ID, SKIN_PLATE, skinsOf, boxSkins, type SkinDef } from '../data/skins';
import { SG_RATE, SG_RATE_XMAS, sgRate, SG_SPARK, SG_TICKET_DUP, sgCost, sgView, ownsSkin, type SGPrize, type SkinEv } from '../systems/skinGacha';
import { SKILL_BY_ID } from '../data/skills';
import { itemDef } from '../data/items';
import { iconUrl } from '../core/gameRef';
import { fx2Sheet } from '../world/fx2';
import { saveGame } from '../core/save';
import { sfx } from '../audio/sfx';
import { tr } from '../core/i18n';
import type { ClassId } from '../data/classes';
import chestPlain from '../assets/event/chest.png?url';
import chestXmas from '../assets/event/chest_xmas.png?url';
import CH from '../assets/td/chars.json';

// ---------------------------------------------------------------- the event (asked from the server)
export const skinEvent: { ev: SkinEv | null; admin: boolean; skew: number } = { ev: null, admin: false, skew: 0 };
/** 🎄 the event's theme ('xmas') and its chest picture — the box's skins follow the theme (data/skins.ts boxSkins) */
export const evTheme = () => skinEvent.ev?.theme ?? null;
export const chestOf = () => (evTheme() === 'xmas' ? chestXmas : chestPlain);
export const boxOf = (cls: ClassId) => boxSkins(cls, evTheme());
const boxTitle = () => (evTheme() === 'xmas' ? `🎄 ${tr('กล่องสมบัติคริสต์มาส')}` : `🎁 ${tr('กล่องสมบัติสกิน')}`);
/** ask the server whether the event is on (on start and every few minutes); the HUD button and the menu follow it */
export async function refreshSkinEvent() {
  try {
    const r = (isOnline() ? await callServer('sgEvent', {}) : act('sgEvent', {})) as { ev: SkinEv | null; admin: boolean; now: number } | { refused: string };
    if (!r || refused(r)) return;
    const was = JSON.stringify([skinEvent.ev, skinEvent.admin]);
    skinEvent.ev = r.ev; skinEvent.admin = !!r.admin; skinEvent.skew = (r.now || Date.now()) - Date.now();
    if (JSON.stringify([skinEvent.ev, skinEvent.admin]) !== was) bus.emit('skinev');
  } catch { /* offline: try again later */ }
}
const now = () => Date.now() + skinEvent.skew;
export const skinEventOn = () => !!skinEvent.ev && now() < skinEvent.ev.to;
/** the event's button / menu are shown: during the event (the admin: always, to test) */
export const skinEventShown = () => skinEventOn() || skinEvent.admin;
/** time left as "6 วัน 23:10:05" / "23:10:05" */
export function skinEventLeft(short = false) {
  if (!skinEventOn()) return skinEvent.admin ? tr('ทดสอบ (ผู้เล่นยังไม่เห็น)') : '';
  const ms = Math.max(0, skinEvent.ev!.to - now()), d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1000) % 60;
  const hms = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}${short ? '' : ':' + String(s).padStart(2, '0')}`;
  return d ? `${d} ${tr('วัน')} ${hms}` : hms;
}

// ---------------------------------------------------------------- pictures
const URLS = import.meta.glob('../assets/td/sk_*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const sheetUrl = (id: string, a: 'idle' | 'walk' | 'attack') => URLS[`../assets/td/${id}_${a}.webp`];
type CharMeta = { idleFs: number; anims: Record<string, { fs: number; n: number }> };
const meta = (id: string) => (CH as unknown as Record<string, CharMeta>)[id];
const imgs = new Map<string, HTMLImageElement>();
const img = (u: string) => { let i = imgs.get(u); if (!i) { i = new Image(); i.src = u; imgs.set(u, i); } return i; };
const alive = (el: Element) => el.isConnected;
/** a hero sprite sheet on a canvas: idle (one frame per direction) / walk / attack (8 frames per direction row), looping */
function playChar(cv: HTMLCanvasElement, id: string, anim: () => 'idle' | 'walk' | 'attack', dir: () => number) {
  const c = cv.getContext('2d')!; c.imageSmoothingEnabled = false; let f = 0, last = 0;
  const step = (t: number) => {
    if (!alive(cv)) return; requestAnimationFrame(step);
    const a = anim(), m = meta(id), u = sheetUrl(id, a); if (!m || !u) return;
    const im = img(u); if (!im.complete || !im.naturalWidth) return;
    const fs = a === 'idle' ? m.idleFs : m.anims[a]?.fs ?? m.idleFs, n = a === 'idle' ? 1 : m.anims[a]?.n ?? 1;
    if (t - last > (a === 'attack' ? 95 : 110)) { last = t; f = (f + 1) % n; }
    const sx = a === 'idle' ? dir() * fs : (f % n) * fs, sy = a === 'idle' ? 0 : dir() * fs, k = Math.min(cv.width / fs, cv.height / fs) * 0.95;
    c.clearRect(0, 0, cv.width, cv.height); c.drawImage(im, sx, sy, fs, fs, (cv.width - fs * k) / 2, cv.height - fs * k, fs * k, fs * k);
  };
  requestAnimationFrame(step);
}
/** a skin's skill effect (PixelLab atlas) looping on a small canvas — the catalogue's effect gallery */
function playFx(cv: HTMLCanvasElement, key: string) {
  const sh = fx2Sheet(key); if (!sh) return; const c = cv.getContext('2d')!; c.imageSmoothingEnabled = false;
  const im = img(sh.url); let f = 0, last = 0, rest = 0;
  const step = (t: number) => {
    if (!alive(cv)) return; requestAnimationFrame(step);
    if (!im.complete || !im.naturalWidth) return;
    if (t - last > sh.ms) { last = t; if (f === sh.frames.length - 1 && t < rest) return; f = (f + 1) % sh.frames.length; if (f === sh.frames.length - 1) rest = t + 500; }
    const fr = sh.frames[f], k = Math.min(cv.width / fr.w, cv.height / fr.h);
    c.clearRect(0, 0, cv.width, cv.height); c.drawImage(im, fr.x, fr.y, fr.w, fr.h, (cv.width - fr.w * k) / 2, (cv.height - fr.h * k) / 2, fr.w * k, fr.h * k);
  };
  requestAnimationFrame(step);
}

// ---------------------------------------------------------------- the chest, drawn in code
type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; col: string; kind: 'spark' | 'coin' | 'star' | 'mote'; rot: number };
const TIER_COL = ['#ffffff', '#ffc24a', '#ff7af0'];
const rainbow = (t: number, a = 1) => `hsla(${(t / 6) % 360},100%,65%,${a})`;
/** the chest on its canvas: idle (floats, breathing glow, motes rising) → charge (shakes harder, light grows, rays turn) → boom
 *  (a white flash, two shock rings, sparks / coins / stars flung out) — the best prize's colour: white / gold / rainbow */
class ChestStage {
  c: CanvasRenderingContext2D; ps: P[] = []; t0 = performance.now(); mode: 'idle' | 'charge' | 'boom' = 'idle'; modeT = 0; tier = 0;
  white?: HTMLCanvasElement; chest = img(chestOf()); rings: { t: number; col: string }[] = []; onBoom?: () => void; onDone?: () => void; boomed = false; dpr = Math.min(2, window.devicePixelRatio || 1);
  constructor(public cv: HTMLCanvasElement, public scale = 2.6) {
    this.c = cv.getContext('2d')!; const r = cv.getBoundingClientRect(); cv.width = Math.round((r.width || 300) * this.dpr); cv.height = Math.round((r.height || 240) * this.dpr);
    requestAnimationFrame(this.frame);
  }
  /** the chest as a white shape (the light shining through it while it charges) */
  whiteChest() {
    if (this.white || !this.chest.complete || !this.chest.naturalWidth) return this.white;
    const w = document.createElement('canvas'); w.width = this.chest.naturalWidth; w.height = this.chest.naturalHeight;
    const q = w.getContext('2d')!; q.drawImage(this.chest, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, w.width, w.height);
    return (this.white = w);
  }
  open(tier: number) { this.mode = 'charge'; this.modeT = performance.now(); this.tier = tier; this.boomed = false; sfx.chestRumble(1.1); }
  col(t: number, a = 1) { return this.tier >= 2 ? rainbow(t, a) : this.tier === 1 ? `rgba(255,194,74,${a})` : `rgba(255,255,255,${a})`; }
  burst(cx: number, cy: number) {
    const d = this.dpr, n = this.tier >= 2 ? 120 : this.tier ? 90 : 60;
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (2 + Math.random() * 7) * d; this.ps.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2 * d, life: 0, max: 50 + Math.random() * 50, size: (1.5 + Math.random() * 2.5) * d, col: this.tier >= 2 ? rainbow(Math.random() * 2160) : this.tier ? (Math.random() < 0.5 ? '#ffd84a' : '#fff4c0') : (Math.random() < 0.5 ? '#ffffff' : '#c8e0ff'), kind: 'spark', rot: 0 }); }
    for (let i = 0; i < (this.tier ? 18 : 10); i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = (4 + Math.random() * 5) * d; this.ps.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 80, size: (3 + Math.random() * 2) * d, col: '#ffcf3a', kind: 'coin', rot: Math.random() * 6 }); }
    for (let i = 0; i < (this.tier >= 2 ? 26 : this.tier ? 16 : 8); i++) { const a = Math.random() * Math.PI * 2, v = (1 + Math.random() * 4) * d; this.ps.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5 * d, life: 0, max: 70 + Math.random() * 40, size: (4 + Math.random() * 4) * d, col: this.tier >= 2 ? rainbow(Math.random() * 2160) : TIER_COL[this.tier], kind: 'star', rot: Math.random() * 6 }); }
    this.rings.push({ t: performance.now(), col: '#ffffff' }, { t: performance.now() + 140, col: this.tier >= 2 ? 'rainbow' : TIER_COL[this.tier] });
  }
  star(x: number, y: number, r: number, rot: number) {
    const c = this.c; c.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill();
  }
  frame = (now: number) => {
    if (!alive(this.cv)) return; requestAnimationFrame(this.frame);
    const c = this.c, W = this.cv.width, H = this.cv.height, d = this.dpr, t = now - this.t0, cx = W / 2, cy = H * 0.56;
    c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false;
    const ch = this.mode === 'charge' ? Math.min(1, (now - this.modeT) / 1100) : 0;
    if (this.mode === 'charge' && ch >= 1 && !this.boomed) { this.boomed = true; this.mode = 'boom'; this.modeT = now; this.burst(cx, cy - 10 * d); sfx.chestBoom(this.tier); this.onBoom?.(); }
    const bt = this.mode === 'boom' ? (now - this.modeT) / 1000 : -1;
    if (bt > 1.1 && this.onDone) { const f = this.onDone; this.onDone = undefined; f(); }
    // glow behind (breathing; brighter while charging; a big bloom at the boom)
    c.globalCompositeOperation = 'lighter';
    const gR = (70 + 8 * Math.sin(t / 600) + ch * 70 + (bt >= 0 ? Math.max(0, 1 - bt) * 160 : 0)) * d;
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, gR); g.addColorStop(0, this.mode === 'idle' ? 'rgba(255,200,110,0.55)' : this.col(t, 0.75)); g.addColorStop(0.45, this.mode === 'idle' ? 'rgba(190,110,255,0.22)' : this.col(t + 400, 0.3)); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // light rays turning behind (charge + after the boom)
    const rayA = this.mode === 'charge' ? ch : bt >= 0 ? Math.max(0, 1 - bt * 0.8) : 0.12 + 0.05 * Math.sin(t / 500);
    if (rayA > 0) { c.save(); c.translate(cx, cy); c.rotate(t / 2600); for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); const L = (120 + ch * 80 + (bt >= 0 ? 120 : 0)) * d; const rg = c.createLinearGradient(0, 0, L, 0); rg.addColorStop(0, this.mode === 'idle' ? `rgba(255,220,140,${rayA})` : this.col(t + i * 60, rayA * 0.8)); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, -10 * d); c.lineTo(L, 10 * d); c.closePath(); c.fill(); } c.restore(); }
    c.globalCompositeOperation = 'source-over';
    // the chest: floating; shaking harder while charging; gone in the flash
    if (bt < 0.12 && this.chest.complete && this.chest.naturalWidth) {
      const s = H * 0.5 / this.chest.naturalHeight * (bt >= 0 ? 1 + bt * 3 : 1 + ch * 0.08), w = this.chest.naturalWidth * s, h = this.chest.naturalHeight * s;   // (half the stage's height)
      const sh = ch * ch * 7 * d, ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh + (this.mode === 'idle' ? Math.sin(t / 520) * 5 * d : 0);
      c.globalAlpha = bt >= 0 ? Math.max(0, 1 - bt / 0.12) : 1; c.drawImage(this.chest, cx - w / 2 + ox, cy - h / 2 + oy, w, h);
      const wc = this.whiteChest(); if (wc && ch > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = ch * 0.85; c.drawImage(wc, cx - w / 2 + ox, cy - h / 2 + oy, w, h); c.globalCompositeOperation = 'source-over'; }
      c.globalAlpha = 1;
    }
    // idle motes rising round the chest
    if (this.mode === 'idle' && Math.random() < 0.35) this.ps.push({ x: cx + (Math.random() - 0.5) * 120 * d, y: cy + 30 * d, vx: (Math.random() - 0.5) * 0.3 * d, vy: -(0.4 + Math.random() * 0.8) * d, life: 0, max: 90 + Math.random() * 60, size: (1 + Math.random() * 2) * d, col: Math.random() < 0.6 ? '#ffe7a0' : '#d8a8ff', kind: 'mote', rot: 0 });
    if (this.mode === 'charge' && Math.random() < 0.8) { const a = Math.random() * Math.PI * 2, r = 110 * d; this.ps.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: -Math.cos(a) * 3 * d, vy: -Math.sin(a) * 3 * d, life: 0, max: 34, size: 2 * d, col: this.tier >= 2 ? rainbow(t) : TIER_COL[this.tier], kind: 'mote', rot: 0 }); }   // (light pulled into the chest)
    // shock rings
    c.globalCompositeOperation = 'lighter';
    for (const r of this.rings) { const p = (now - r.t) / 600; if (p < 0 || p > 1) continue; c.strokeStyle = r.col === 'rainbow' ? rainbow(t, 1 - p) : r.col; c.globalAlpha = 1 - p; c.lineWidth = (6 * (1 - p) + 1) * d; c.beginPath(); c.ellipse(cx, cy, p * 170 * d, p * 110 * d, 0, 0, Math.PI * 2); c.stroke(); }
    c.globalAlpha = 1;
    // particles
    for (const p of this.ps) {
      p.life++; p.x += p.vx; p.y += p.vy; if (p.kind !== 'mote') { p.vy += (p.kind === 'coin' ? 0.22 : 0.08) * d; p.vx *= 0.985; } p.rot += 0.15;
      const a = Math.max(0, 1 - p.life / p.max); c.globalAlpha = a; c.fillStyle = p.col;
      if (p.kind === 'coin') { c.globalCompositeOperation = 'source-over'; const w = Math.abs(Math.cos(p.rot)) * p.size; c.fillStyle = '#ffcf3a'; c.beginPath(); c.ellipse(p.x, p.y, Math.max(0.6, w), p.size, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff4b0'; c.fillRect(p.x - w * 0.3, p.y - p.size * 0.5, Math.max(0.5, w * 0.3), p.size * 0.5); c.globalCompositeOperation = 'lighter'; }
      else if (p.kind === 'star') this.star(p.x, p.y, p.size * (0.6 + 0.4 * Math.sin(p.life / 4)), p.rot);
      else { c.beginPath(); c.arc(p.x, p.y, p.size, 0, Math.PI * 2); c.fill(); }
    }
    this.ps = this.ps.filter(p => p.life < p.max && p.y < H + 40);
    // the flash
    if (bt >= 0 && bt < 0.5) { c.globalAlpha = Math.max(0, 1 - bt / 0.5); c.fillStyle = this.tier >= 2 ? '#fff6ff' : this.tier ? '#fff4d0' : '#ffffff'; c.fillRect(0, 0, W, H); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
}

// ---------------------------------------------------------------- the window
const CLS: [ClassId, string][] = [['sword', '⚔ ดาบ'], ['archer', '🏹 ธนู'], ['mage', '🔮 เวท'], ['cleric', '🛡 แทงค์']];   // (🗡 no assassin: the box has no assassin skin yet)
const CLS_NAME: Record<string, string> = { sword: 'สายดาบ', archer: 'สายธนู', mage: 'สายเวท', cleric: 'สายแทงค์' };
const LOOK: Record<string, string> = {
  sk_s_sl2: 'อัศวินในเกราะมังกรแดงทอง เปลวไฟส้มทองลุกตามขอบตัว', sk_s_lt2: 'จอมมารเกราะดำ เขาโค้ง ไฟนรกสีแดงเลือดกับควันดำ',
  sk_a_sl2: 'พรานเอลฟ์ชุดเงินขาว ธนูจันทร์เสี้ยว แสงจันทร์สีฟ้าเงิน', sk_a_lt2: 'นักล่าหน้ากากกะโหลก ปีกค้างคาว ไฟวิญญาณสีม่วง',
  sk_m_sl2: 'จอมเวทมงกุฎน้ำแข็ง คทาคริสตัล หมอกเย็นและเกล็ดหิมะ', sk_m_lt2: 'ปีศาจเขาแพะ คทากะโหลกลุกไฟ ไฟนรกสีส้มกับควันดำ',
  sk_t_sl2: 'ผู้พิทักษ์เกราะหินสลักรูนทอง โล่และค้อนศิลายักษ์', sk_t_lt2: 'อสูรเกราะหินภูเขาไฟ ลาวาไหลตามรอยแตก โล่หน้าปีศาจ',
};
const SKILLS_OF: Record<string, string[]> = {
  sword: ['s2_cleave', 's2_whirl', 's2_guard', 's3_charge', 's3_crusade', 's3_valor', 's4_judgment', 's4_blades', 's4_aegis', 's5_heaven', 's5_storm', 's5_wings'],
  archer: ['a2_double', 'a2_fan', 'a2_focus', 'a3_pierce', 'a3_rain', 'a3_trap', 'a4_spirit', 'a4_storm', 'a4_wind', 'a5_sky', 'a5_star', 'a5_gale'],
  mage: ['m2_bolt', 'm2_fire', 'm2_heal', 'm3_chain', 'm3_arcane', 'm3_volley', 'm4_meteor', 'm4_void', 'm4_dread', 'm5_comet', 'm5_galaxy', 'm5_nova'],
  cleric: ['t2_slam', 't2_wall', 't2_recover', 't3_quake', 't3_ram', 't3_bulwark', 't4_titan', 't4_fortress', 't4_lion', 't5_wrath', 't5_sanct', 't5_judge'],
};
let tab: 'open' | 'ticket' | 'book' = 'open', cls: ClassId = 'sword', count = 1, busy = false, book: string | null = null, bookAnim: 'idle' | 'walk' | 'attack' = 'walk', bookDir = 0, showRates = false;
let timer = 0;
const RATES = () => evTheme() === 'xmas'   // (🎄 director 2 Dec: only the Christmas skin, sure within 30; its own other prizes)
  ? `<div class="rates">🎄 LIMITED ${(SG_RATE_XMAS.base * 100).toFixed(1)}% ${tr('ต่อกล่อง')} • ${tr('การันตีภายใน')} ${SG_RATE_XMAS.hard} ${tr('กล่อง')} (${tr('โอกาสเพิ่มขึ้นทุกกล่องหลังกล่องที่')} ${SG_RATE_XMAS.soft})<br>
        ${tr('รางวัลอื่น: ทอง 10,000 / ผลึกมานา x10 / แกนโบราณ x2 / ตั๋วดันเจี้ยน / ยาฟื้นพลังใหญ่ x5 / ยามานาใหญ่ x5 / ยาปัญญา x2 / ดาว ⭐ 10 / กล่องลับเทวา (หายาก)')}<br>${tr('ทุกกล่องได้ 🎟 1 ใบ • ตัวนับแยกตามสาย')}</div>`
  : `<div class="rates">🌈 LIMITED ${(SG_RATE.lt.base * 100).toFixed(1)}% ${tr('ต่อกล่อง')} • ${tr('การันตีภายใน')} ${SG_RATE.lt.hard} ${tr('กล่อง')} (${tr('โอกาสเพิ่มขึ้นทุกกล่องหลังกล่องที่')} ${SG_RATE.lt.soft})<br>
        🟧 SUPERLEGEND ${(SG_RATE.sl.base * 100).toFixed(1)}% ${tr('ต่อกล่อง')} • ${tr('การันตีภายใน')} ${SG_RATE.sl.hard} ${tr('กล่อง')} (${tr('โอกาสเพิ่มขึ้นทุกกล่องหลังกล่องที่')} ${SG_RATE.sl.soft})<br>
        ${tr('รางวัลอื่น: ดาว ⭐ 5-15 / ผลึกมานา x6 / ยาฟื้นพลังใหญ่ x5 / ทอง 5,000 / ยาปัญญา / ยาฟื้นแรง x2 / ม้วนกลับหมู่บ้าน x3 / กล่องลับเทวา (หายาก)')}<br>${tr('ทุกกล่องได้ 🎟 1 ใบ • สกินซ้ำได้ 🎟')} ${SG_TICKET_DUP.sl}/${SG_TICKET_DUP.lt} • ${tr('ตัวนับแยกตามสาย')}</div>`;
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

function css() {
  if (document.getElementById('mc-chest-css')) return;
  const st = document.createElement('style'); st.id = 'mc-chest-css';
  st.textContent = `
#mc-chest{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:radial-gradient(circle at 50% 30%,rgba(60,20,90,.88),rgba(6,3,12,.94));font-family:system-ui,sans-serif;color:#f3e6ff}
#mc-chest .box{width:min(700px,92vw);max-height:92vh;overflow:auto;padding:6px 10px 8px;background:linear-gradient(180deg,#24123a,#140a22);border:2px solid #d8a84a;border-radius:16px;box-shadow:0 0 0 2px #3a1f5a inset,0 0 50px rgba(216,168,74,.35);display:grid;gap:6px}
#mc-chest .hd{display:flex;align-items:center;gap:8px}
#mc-chest .ttl{flex:1;font:900 15px system-ui;background:linear-gradient(90deg,#ffe7a0,#ffb84a,#ff9cff);-webkit-background-clip:text;color:transparent;letter-spacing:.5px}
#mc-chest .cd{font:700 10.5px system-ui;color:#ffd8a0;background:rgba(0,0,0,.35);border:1px solid #6a4a2a;border-radius:999px;padding:3px 9px;white-space:nowrap}
#mc-chest .x{border:0;background:#3a2a4a;color:#fff;font:700 14px system-ui;width:28px;height:28px;border-radius:10px;cursor:pointer}
#mc-chest .tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#mc-chest .tb{border:0;border-radius:9px;padding:5px 4px;font:800 12px system-ui;background:#2a1d3a;color:#c8b8e0;cursor:pointer}
#mc-chest .tb.on{background:linear-gradient(180deg,#a0602a,#6a3a10);color:#fff;box-shadow:0 0 12px rgba(255,184,74,.5)}
#mc-chest .chips{display:flex;gap:6px}
#mc-chest .chip{flex:1;border:1px solid #4a3a5a;border-radius:8px;padding:4px 2px;font:700 11.5px system-ui;background:#1e1430;color:#e0d0f0;cursor:pointer}
#mc-chest .chip.on{border-color:#ff9cff;background:#4a2068;color:#fff}
#mc-chest .show{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#mc-chest .sk{position:relative;border-radius:10px;padding:4px 3px;text-align:center;background:rgba(0,0,0,.3);cursor:pointer;overflow:hidden}
#mc-chest .sk.sl{border:1.5px solid #ffb84a;box-shadow:0 0 14px rgba(255,184,74,.25) inset}
#mc-chest .sk.lt{border:1.5px solid #ff9cff;box-shadow:0 0 18px rgba(255,140,255,.35) inset}
#mc-chest .sk canvas{height:72px;width:auto;max-width:100%;margin:0 auto;image-rendering:pixelated;display:block}
#mc-chest .pl{font:900 8.5px system-ui;letter-spacing:1.5px}
#mc-chest .pl.sl{color:#ffc24a;text-shadow:0 0 6px #ff7a1a}
#mc-chest .pl.lt{background:linear-gradient(90deg,#ff6a6a,#ffd84a,#6aff9a,#6ab8ff,#c08aff,#ff6a6a);background-size:200%;-webkit-background-clip:text;color:transparent;animation:mcRb 2.4s linear infinite}
@keyframes mcRb{to{background-position:200% 0}}
#mc-chest .own{position:absolute;top:6px;right:6px;font:800 10px system-ui;background:#1a5a2a;color:#bfffcf;border-radius:6px;padding:1px 5px}
#mc-chest .stage{position:relative;height:150px;border-radius:14px;background:radial-gradient(ellipse at 50% 70%,rgba(255,190,90,.12),rgba(0,0,0,0) 60%),linear-gradient(180deg,#1a0e2a,#0e0818);overflow:hidden}
#mc-chest .stage canvas{position:absolute;inset:0;width:100%;height:100%}
#mc-chest .scd{position:absolute;top:6px;left:50%;transform:translateX(-50%);font:800 11px system-ui;color:#ffe7a0;background:rgba(20,8,30,.75);border:1px solid #8a6a2a;border-radius:999px;padding:2px 10px;white-space:nowrap;box-shadow:0 0 10px rgba(255,190,90,.35)}
#mc-chest .bars{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#mc-chest .bar{background:rgba(0,0,0,.35);border-radius:8px;padding:4px 7px;font:700 10.5px system-ui}
#mc-chest .bar i{display:block;height:7px;border-radius:5px;background:#2a2238;margin-top:4px;overflow:hidden}
#mc-chest .bar i b{display:block;height:100%;border-radius:5px}
#mc-chest .bar.hot{animation:mcHot .8s ease-in-out infinite alternate}
@keyframes mcHot{to{box-shadow:0 0 12px rgba(255,216,74,.8)}}
#mc-chest .cnt{display:flex;align-items:center;gap:6px;justify-content:center}
#mc-chest .cnt button{border:0;border-radius:8px;background:#2a1d3a;color:#fff;font:800 13px system-ui;min-width:32px;height:28px;cursor:pointer}
#mc-chest .cnt .q{border:1px solid #6a4a8a;background:#1e1430;font-size:12px;min-width:34px}
#mc-chest .cnt .q.on{background:#6a3a9a;border-color:#ff9cff}
#mc-chest .cnt .n{min-width:34px;text-align:center;font:900 18px system-ui;color:#ffe7a0}
#mc-chest .go{border:0;border-radius:11px;padding:9px;font:900 15px system-ui;color:#fff;cursor:pointer;background:linear-gradient(180deg,#ff9a3a,#c0451a);box-shadow:0 4px 0 #6a2008,0 0 22px rgba(255,140,60,.55);animation:mcGo 1.4s ease-in-out infinite}
#mc-chest .go:disabled{background:#3a3440;box-shadow:none;animation:none;color:#9a90a8}
@keyframes mcGo{50%{transform:scale(1.035)}}
#mc-chest .warn{font:700 10.5px system-ui;color:#ffb08a;text-align:center}
#mc-chest .dim{font-size:11px;color:#b8a8d0;text-align:center}
#mc-chest .rates{font-size:11px;line-height:1.6;color:#d8c8f0;background:rgba(0,0,0,.3);border-radius:9px;padding:8px}
#mc-chest .btn{border:0;border-radius:8px;padding:6px 9px;font:800 12px system-ui;color:#fff;cursor:pointer;background:#6a3a9a}
#mc-chest .btn:disabled{background:#3a3440;color:#8a8098}
#mc-chest .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
#mc-chest .grid .sk canvas{height:62px}
#mc-chest .fxg{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
#mc-chest .fxg div{background:#0e0818;border-radius:8px;padding:2px;text-align:center;font-size:10px;color:#c8b8e0}
#mc-chest .fxg canvas{width:100%;height:48px;display:block}
#mc-chest ul{margin:0;padding-left:16px;font-size:11.5px;line-height:1.6}
#mc-res{position:fixed;inset:0;z-index:62;display:grid;place-items:center;background:rgba(4,2,8,.86);font-family:system-ui,sans-serif;color:#fff}
#mc-res .cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;width:min(480px,90vw)}
#mc-res .card{perspective:600px;height:108px}
#mc-res .in{position:relative;width:100%;height:100%;transition:transform .45s cubic-bezier(.3,1.4,.5,1);transform-style:preserve-3d}
#mc-res .card.up .in{transform:rotateY(180deg)}
#mc-res .f,#mc-res .b{position:absolute;inset:0;border-radius:10px;backface-visibility:hidden;display:grid;place-items:center;text-align:center;padding:4px}
#mc-res .b{background:linear-gradient(180deg,#3a1f5a,#1a0e2a);border:2px solid #8a6ab0}
#mc-res .b.sl{border-color:#ffb84a;box-shadow:0 0 16px rgba(255,184,74,.7);animation:mcShake .3s infinite}
#mc-res .b.lt{border-color:#ff9cff;box-shadow:0 0 20px rgba(255,140,255,.9);animation:mcShake .22s infinite}
@keyframes mcShake{25%{transform:rotate(-2deg)}75%{transform:rotate(2deg)}}
#mc-res .f{transform:rotateY(180deg);background:#1e1430;border:2px solid #6a5a8a;font:700 10.5px system-ui}
#mc-res .f.sl{border-color:#ffb84a;background:radial-gradient(circle,#5a3a10,#1e1430);box-shadow:0 0 18px rgba(255,184,74,.8)}
#mc-res .f.lt{border-color:#ff9cff;background:radial-gradient(circle,#4a1060,#1e1430);box-shadow:0 0 24px rgba(255,140,255,.95)}
#mc-res .f img{width:28px;height:28px;image-rendering:pixelated}
#mc-res .f canvas{height:64px;width:auto;max-width:100%;image-rendering:pixelated}
#mc-res .row{display:flex;gap:8px;justify-content:center;margin-top:12px}
#mc-res .row button{border:0;border-radius:10px;padding:8px 20px;font:900 14px system-ui;color:#fff;cursor:pointer}
#mc-chest .og{display:grid;grid-template-columns:1fr 1.15fr;gap:10px;align-items:start}#mc-chest .og>div{display:grid;gap:8px}
#mc-chest .bk{display:grid;grid-template-columns:1fr 1.2fr;gap:10px;align-items:start}#mc-chest .bk>div{display:grid;gap:8px}
@media (max-width:640px){#mc-chest .og,#mc-chest .bk{grid-template-columns:1fr}}
@media (max-width:480px){#mc-res .cards{grid-template-columns:repeat(4,minmax(0,1fr))}#mc-chest .grid{grid-template-columns:repeat(2,1fr)}}`;
  document.head.append(st);
}

/** 📣 the event's popup — once per event on this device, when it is on (director 25 Nov: "an announcement + a pop-up") */
export function skinEventPopup() {
  if (!skinEventOn() || document.getElementById('mc-evpop')) return;
  const key = 'mc_evpop_' + skinEvent.ev!.id; try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { /* private window: show anyway */ }
  css();
  const w = document.createElement('div'); w.id = 'mc-evpop'; w.setAttribute('data-notr-skip', '');
  w.style.cssText = 'position:fixed;inset:0;z-index:63;display:grid;place-items:center;background:rgba(4,2,10,.8);font-family:system-ui,sans-serif;color:#fff';
  const pick = SKINS.filter(d => d.tier === 'lt' && (d.ev ?? null) === evTheme()).slice(0, 4);   // (🎄 the event's own Limited skins)
  const xm = evTheme() === 'xmas';   // (🎄 director 2 Dec: "a beautiful Christmas popup")
  const snow = xm ? `<div style="position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:16px">${Array.from({ length: 26 }, (_, i) => `<i style="position:absolute;top:-8px;left:${(i * 37) % 100}%;width:${2 + (i % 3)}px;height:${2 + (i % 3)}px;border-radius:50%;background:#fff;opacity:${0.5 + (i % 4) * 0.12};animation:mcsnow ${5 + (i % 5)}s linear ${-(i * 0.7)}s infinite"></i>`).join('')}</div><style>@keyframes mcsnow{to{transform:translate(14px,460px)}}</style>` : '';
  w.innerHTML = `<div style="position:relative;width:min(420px,90vw);padding:12px 14px;border-radius:16px;background:${xm ? 'linear-gradient(180deg,#8a1420 0%,#4a0a14 45%,#0e3a22 100%)' : 'linear-gradient(180deg,#2a1440,#140a22)'};border:2px solid ${xm ? '#ffd84a' : '#d8a84a'};box-shadow:0 0 40px ${xm ? 'rgba(255,90,90,.5)' : 'rgba(255,190,90,.45)'};display:grid;gap:${xm ? 5 : 8}px;text-align:center;max-height:96vh;overflow:auto">${snow}
    <div style="font:900 12px system-ui;letter-spacing:3px;color:${xm ? '#9affb0' : '#ffb84a'}">${xm ? '🎅 ' + tr('อีเวนต์คริสต์มาส!') + ' 🎁' : tr('อีเวนต์ใหม่!')}</div>
    <div style="font:900 20px system-ui;background:linear-gradient(90deg,#ffe7a0,#ffb84a,#ff9cff);-webkit-background-clip:text;color:transparent">${boxTitle()}</div>
    <div style="position:relative;height:${xm ? 64 : 110}px"><canvas class="cv" style="position:absolute;inset:0;width:100%;height:100%"></canvas></div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${pick.map(d => `<div style="background:rgba(0,0,0,.3);border:1px solid ${xm ? '#ffd84a' : '#ff9cff'};border-radius:8px;padding:2px"><canvas width="64" height="56" data-pv="${d.id}" style="height:48px;width:auto;max-width:100%;image-rendering:pixelated;display:block;margin:0 auto"></canvas></div>`).join('')}</div>
    ${xm ? `<div style="font-size:11.5px;line-height:1.45;color:#fff3d0">${tr('สกินคริสต์มาส 4 อาชีพ • เลือกอาชีพแล้วสุ่ม • การันตีภายใน 30 กล่อง')}<br>${tr('รางวัลอื่น: ทอง 10,000 • ตั๋วดันเจี้ยน • ยามานาใหญ่ • แกนโบราณ • กล่องลับเทวา')}<br><b style="color:#ffd84a">${tr('ถึง 25 ธ.ค. เท่านั้น!')}</b></div>` : `<div style="font-size:12px;line-height:1.6;color:#e8dcff">${tr('สกิน SUPERLEGEND / LIMITED อาชีพละ 2 ตัว • เอฟเฟกต์สกิลใหม่ทั้งชุด • ออร่า ไฟ รอยเท้าเรืองแสง • คนอื่นเห็น')}<br>SL ${tr('การันตีภายใน')} ${SG_RATE.sl.hard} ${tr('กล่อง')} / LIMITED ${tr('การันตีภายใน')} ${SG_RATE.lt.hard} ${tr('กล่อง')}</div>`}
    <div style="font:800 12px system-ui;color:#ffd8a0">⏳ ${tr('เหลือเวลา')} <span class="left">${skinEventLeft()}</span></div>
    <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:6px"><button class="later" style="border:0;border-radius:10px;padding:9px;font:800 13px system-ui;background:#3a2a4a;color:#fff">${tr('ไว้ทีหลัง')}</button>
      <button class="goev" style="border:0;border-radius:10px;padding:9px;font:900 14px system-ui;color:#fff;background:linear-gradient(180deg,#ff9a3a,#c0451a)">🎁 ${tr('ไปเปิดกล่อง')}</button></div></div>`;
  document.body.append(w);
  new ChestStage(w.querySelector<HTMLCanvasElement>('.cv')!);
  w.querySelectorAll<HTMLCanvasElement>('canvas[data-pv]').forEach(cv => playChar(cv, cv.dataset.pv!, () => 'walk', () => 0));
  const iv = window.setInterval(() => { if (!w.isConnected) { clearInterval(iv); return; } const l = w.querySelector('.left'); if (l) l.textContent = skinEventLeft(); }, 1000);
  w.querySelector<HTMLButtonElement>('.later')!.onclick = () => { w.remove(); };
  w.querySelector<HTMLButtonElement>('.goev')!.onclick = () => { w.remove(); openSkinChest(); };
  sfx.cardSkin(2);
}
/** open the event window (the HUD chest button / the menu) */
export function openSkinChest(c?: ClassId) {
  const s = runtime.state; if (!s) return;
  if (!skinEventShown()) { bus.emit(EV.TOAST, tr('อีเวนต์กล่องสมบัติสกินจบแล้ว'), '#ffb08a'); return; }
  css(); cls = c && CLS.some(([k]) => k === c) ? c : CLS.some(([k]) => k === s.cls) ? s.cls : 'sword'; tab = 'open'; book = null; render();   // (an assassin opens on the sword box: no assassin box yet)
  if (isOnline()) void callServer('sgView', { cls }).then(() => render());   // (a new event: the server starts this hero's counters from zero)
}

function render() {
  const s = runtime.state; if (!s) return;
  document.getElementById('mc-chest')?.remove(); clearInterval(timer);
  const v = sgView(s, cls), dia = (s as { diamonds?: number }).diamonds ?? 0, cost = sgCost(count);
  const w = document.createElement('div'); w.id = 'mc-chest'; w.setAttribute('data-notr-skip', '');
  const chips = `<div class="chips">${CLS.map(([c, n]) => `<button class="chip${c === cls ? ' on' : ''}" data-c="${c}">${tr(n)}${c === s.cls ? ' ★' : ''}</button>`).join('')}</div>`;
  const skCard = (d: SkinDef, small = false) => `<div class="sk ${d.tier}" data-sk="${d.id}">${ownsSkin(s, d.id) ? `<span class="own">✔ ${tr('มีแล้ว')}</span>` : ''}<canvas width="${small ? 96 : 128}" height="${small ? 84 : 110}" data-pv="${d.id}"></canvas>
    <div class="pl ${d.tier}">${SKIN_PLATE[d.tier]}</div><div style="font:800 11.5px system-ui" data-notr>${tr(d.name)}</div>${small ? `<div class="dim">${tr(CLS_NAME[d.cls])}</div>` : ''}</div>`;
  let body = '';
  if (tab === 'open') {
    const pct = (left: number, hard: number) => Math.round((1 - left / hard) * 100);
    body = `<div class="og"><div>${chips}<div class="show">${boxOf(cls).map(d => skCard(d)).join('')}</div>
      <div class="bars">
        ${evTheme() === 'xmas' ? '' : `<div class="bar${v.sl.left <= 8 ? ' hot' : ''}">🟧 SUPERLEGEND — ${tr('อีก')} <b style="color:#ffb84a">${v.sl.left}</b> ${tr('กล่อง ได้แน่นอน')}<i><b style="width:${pct(v.sl.left, SG_RATE.sl.hard)}%;background:linear-gradient(90deg,#c0601a,#ffd84a)"></b></i></div>`}
        <div class="bar${v.lt.left <= 10 ? ' hot' : ''}">${evTheme() === 'xmas' ? '🎄' : '🌈'} LIMITED — ${tr('อีก')} <b style="color:#ff9cff">${v.lt.left}</b> ${tr('กล่อง ได้แน่นอน')}<i><b style="width:${pct(v.lt.left, sgRate('lt').hard)}%;background:linear-gradient(90deg,#ff6a6a,#ffd84a,#6aff9a,#6ab8ff,#c08aff)"></b></i></div></div>
      <button class="btn rt" style="background:#2a1d3a">ℹ ${tr('โอกาสที่จะได้')}</button>
      ${showRates ? RATES() : ''}</div>
      <div><div class="stage"><canvas class="cv"></canvas><div class="scd">⏳ <span class="left">${skinEventLeft()}</span></div></div>
      <div class="cnt"><button class="mn">−</button><span class="n">${count}</span><button class="pl1">+</button>${[1, 5, 10].map(q => `<button class="q${count === q ? ' on' : ''}" data-q="${q}">${q}</button>`).join('')}</div>
      <div class="dim">💎 ${tr('มี')} ${dia.toLocaleString()} • 🎟 ${tr('ตั๋ว')} ${v.tickets}${count === 10 ? ` • <b style="color:#9fffb0">${tr('เปิด 10 กล่อง ลด 10%')}</b>` : ''}</div>
      <button class="go" ${busy || dia < cost ? 'disabled' : ''}>🎁 ${tr('เปิดกล่อง')} ×${count} • 💎${cost.toLocaleString()}</button>
      <div class="warn">⚠ ${tr('ตั๋วและตัวนับการันตีจะหายเมื่อจบอีเวนต์ — ใช้ให้หมดก่อนนะ')}</div>
</div></div>`;
  } else if (tab === 'ticket') {
    body = `${chips}<div style="text-align:center;font:900 30px system-ui;color:#ffe7a0">🎟 ${v.tickets}</div>
      <div class="dim">${tr('ทุกกล่องที่เปิดได้ตั๋ว 1 ใบ • ได้สกินซ้ำได้ตั๋วเพิ่ม')} (SL +${SG_TICKET_DUP.sl} • LIMITED +${SG_TICKET_DUP.lt})</div>
      <div class="show" style="max-width:420px;width:100%;justify-self:center">${boxOf(cls).map(d => `<div>${skCard(d)}<button class="btn sp" data-id="${d.id}" style="width:100%;margin-top:5px" ${ownsSkin(s, d.id) || v.tickets < SG_SPARK[d.tier] ? 'disabled' : ''}>${ownsSkin(s, d.id) ? '✔ ' + tr('มีแล้ว') : `🎟 ${SG_SPARK[d.tier]} ${tr('แลกเลย')}`}</button></div>`).join('')}</div>
      <div class="warn">⚠ ${tr('ตั๋วหายเมื่อจบอีเวนต์ (ไม่ทบไปรอบหน้า)')}</div>`;
  } else if (!book) {
    body = `<div class="dim">${tr('แตะสกินเพื่อดูท่าทาง เอฟเฟกต์ และคุณสมบัติ')}</div><div class="grid">${SKINS.filter(d => !d.ev || d.ev === evTheme() || ownsSkin(s, d.id) || skinEvent.admin).map(d => skCard(d, true)).join('')}</div>`;
  } else {
    const d = SKIN_BY_ID[book], mine = ownsSkin(s, d.id), worn = (s as { skinOn?: Partial<Record<ClassId, string>> }).skinOn?.[d.cls] === d.id;
    body = `<button class="btn back" style="justify-self:start;background:#2a1d3a">← ${tr('สารบัญ')}</button><div class="bk"><div>
      <div class="sk ${d.tier}" style="cursor:default"><canvas width="220" height="190" data-pv="${d.id}" data-big="1" style="height:140px"></canvas>
        <div class="pl ${d.tier}" style="font-size:11px">${SKIN_PLATE[d.tier]}</div><div style="font:900 15px system-ui" data-notr>${tr(d.name)}</div><div class="dim">${tr(CLS_NAME[d.cls])}</div></div>
      <div class="chips">${(['idle', 'walk', 'attack'] as const).map(a => `<button class="chip an${bookAnim === a ? ' on' : ''}" data-a="${a}">${tr(a === 'idle' ? 'ยืน' : a === 'walk' ? 'เดิน' : 'โจมตี')}</button>`).join('')}<button class="chip rot">⟳ ${tr('หมุน')}</button></div>
      ${mine && d.cls === s.cls ? `<button class="btn wear" data-id="${d.id}" style="background:${worn ? '#4a3a2a' : '#2a6a3a'}">${worn ? tr('ถอดสกิน') : tr('สวมสกินนี้')}</button>` : mine ? `<div class="dim">✔ ${tr('มีแล้ว')} — ${tr('สวมได้เมื่อเล่น')} ${tr(CLS_NAME[d.cls])}</div>` : `<button class="btn gotab" style="background:#a0602a">🎁 ${tr('ไปเปิดกล่องสาย')} ${tr(CLS_NAME[d.cls])}</button>`}</div><div>
      <div style="font:800 14px system-ui;color:#ffe7a0">✦ ${tr('คุณสมบัติ')}</div>
      <ul><li data-notr>${tr(LOOK[d.id] ?? '')}</li>
        <li>${tr('ออร่า ไฟ และควันรอบขอบตัว + ป้าย')} ${SKIN_PLATE[d.tier]} ${tr('ใต้เท้า')}</li>
        <li>${tr('รอยเท้าเรืองแสงตอนวิ่ง')}</li>
        <li>${tr('เอฟเฟกต์สกิลใหม่ทั้งชุด 13 แบบ (สกิล 12 + ตีธรรมดา) ตามสีสกิน')}${d.tier === 'lt' ? ' • ' + tr('LIMITED อลังการกว่า: วงคลื่นซ้อน + เสาแสง') : ''}</li>
        <li>${tr('คนอื่นในแมพเห็นทั้งชุดและเอฟเฟกต์')}</li>
        <li style="color:#9fffb0">${tr('ความสวยอย่างเดียว ไม่เพิ่มพลัง — ยุติธรรมกับทุกคน')}</li></ul>
      <div style="font:800 14px system-ui;color:#ffe7a0">✦ ${tr('เอฟเฟกต์สกิล')}</div>
      <div class="fxg">${['hit', ...SKILLS_OF[d.cls]].map(k => `<div><canvas width="96" height="72" data-fx="fxk_${d.id}_${k}"></canvas>${k === 'hit' ? tr('ตีธรรมดา') : tr(SKILL_BY_ID[k]?.name ?? k)}</div>`).join('')}</div>
      </div></div>`;
  }
  w.innerHTML = `<div class="box">
    <div class="hd"><span style="font-size:19px">${evTheme() === 'xmas' ? '🎄' : '🎁'}</span><span class="ttl">${tr(evTheme() === 'xmas' ? 'กล่องสมบัติคริสต์มาส' : 'กล่องสมบัติสกิน')}</span><span class="cd">⏳ <span class="left">${skinEventLeft()}</span></span><button class="x">✕</button></div>
    <div class="tabs">${([['open', '🎁 ' + tr('เปิดกล่อง')], ['ticket', '🎟 ' + tr('แลกตั๋ว')], ['book', '📖 ' + tr('สารบัญสกิน')]] as const).map(([k, n]) => `<button class="tb${tab === k ? ' on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>
    ${body}<span class="e warn" style="min-height:14px"></span></div>`;
  document.body.append(w);
  timer = window.setInterval(() => { if (!w.isConnected) { clearInterval(timer); return; } w.querySelectorAll('.left').forEach(l => { l.textContent = skinEventLeft(); }); if (!skinEventShown()) { w.remove(); clearInterval(timer); } }, 1000);
  const e = w.querySelector('.e') as HTMLElement, $ = <T extends Element>(q: string) => w.querySelector<T>(q), all = (q: string) => w.querySelectorAll<HTMLElement>(q);
  $<HTMLButtonElement>('.x')!.onclick = () => { w.remove(); clearInterval(timer); };
  all('.tb').forEach(b => b.onclick = () => { sfx.click(); tab = b.dataset.t as typeof tab; book = null; render(); });
  all('.chip[data-c]').forEach(b => b.onclick = () => { sfx.click(); cls = b.dataset.c as ClassId; render(); });
  all('canvas[data-pv]').forEach(cv => { const id = cv.dataset.pv!; playChar(cv as HTMLCanvasElement, id, () => (cv.dataset.big ? bookAnim : 'walk'), () => (cv.dataset.big ? bookDir : 0)); });
  all('canvas[data-fx]').forEach(cv => playFx(cv as HTMLCanvasElement, cv.dataset.fx!));
  all('.sk[data-sk]').forEach(b => { if (!b.closest('.show') && !b.closest('.grid')) return; b.onclick = () => { sfx.click(); tab = 'book'; book = b.dataset.sk!; bookAnim = 'walk'; bookDir = 0; render(); }; });
  $<HTMLButtonElement>('.back')?.addEventListener('click', () => { book = null; render(); });
  all('.an').forEach(b => b.onclick = () => { bookAnim = b.dataset.a as typeof bookAnim; all('.an').forEach(x => x.classList.toggle('on', x === b)); });
  $<HTMLButtonElement>('.rot')?.addEventListener('click', () => { bookDir = (bookDir + 1) % 8; });
  $<HTMLButtonElement>('.gotab')?.addEventListener('click', () => { cls = SKIN_BY_ID[book!].cls; tab = 'open'; book = null; render(); });
  $<HTMLButtonElement>('.rt')?.addEventListener('click', () => { showRates = !showRates; render(); });
  $<HTMLButtonElement>('.wear')?.addEventListener('click', () => {
    const d = SKIN_BY_ID[book!], worn = (s as { skinOn?: Partial<Record<ClassId, string>> }).skinOn?.[d.cls] === d.id;
    if (refused(act('skinWear', { cls: d.cls, id: worn ? null : d.id }))) { e.textContent = tr('สวมไม่ได้'); return; }
    sfx.equip(); saveGame(s); bus.emit(EV.STATE_CHANGED); render();
  });
  const setCount = (n: number) => { count = Math.max(1, Math.min(10, n)); sfx.click(); render(); };
  $<HTMLButtonElement>('.mn')?.addEventListener('click', () => setCount(count - 1));
  $<HTMLButtonElement>('.pl1')?.addEventListener('click', () => setCount(count + 1));
  all('.q').forEach(b => b.onclick = () => setCount(Number(b.dataset.q)));
  all('.sp').forEach(b => b.onclick = async () => {
    const id = b.dataset.id!, d = SKIN_BY_ID[id];
    if (!confirm(`${tr('แลก')} ${tr(d.name)} ${tr('ด้วยตั๋ว')} 🎟 ${SG_SPARK[d.tier]}?`)) return;
    const r = (isOnline() ? await callServer('sgSpark', { id }) : act('sgSpark', { id })) as { ok?: boolean } | { refused: string };
    if (refused(r)) { e.textContent = tr('แลกไม่สำเร็จ'); return; }
    saveGame(s); bus.emit(EV.STATE_CHANGED); reveal([{ skin: id, tier: d.tier }], d.tier === 'lt' ? 2 : 1);
  });
  const cv = $<HTMLCanvasElement>('.stage canvas');
  const stage = cv ? new ChestStage(cv) : null;
  $<HTMLButtonElement>('.go')?.addEventListener('click', async () => {
    if (busy || !stage) return; busy = true; e.textContent = '';
    ($<HTMLButtonElement>('.go')!).disabled = true;
    const r = (isOnline() ? await callServer('sgRoll', { cls, n: count }) : act('sgRoll', { cls, n: count })) as { prizes: SGPrize[] } | { refused: string };
    if (refused(r)) { busy = false; e.textContent = r.refused === 'diamonds' ? tr('เพชรไม่พอ') : r.refused === 'closed' ? tr('อีเวนต์จบแล้ว') : tr('เปิดไม่สำเร็จ ลองใหม่อีกครั้ง'); render(); return; }
    saveGame(s); bus.emit(EV.STATE_CHANGED);
    const best = r.prizes.some(p => p.tier === 'lt') ? 2 : r.prizes.some(p => p.tier === 'sl') ? 1 : 0;
    stage.onBoom = () => { const box = $<HTMLElement>('.box'); box?.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,4px)' }, { transform: 'translate(5px,-5px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'translate(0,0)' }], { duration: 380 }); };
    stage.onDone = () => { busy = false; reveal(r.prizes, best); };
    stage.open(best);
  });
}

/** the prizes as cards turning over one by one (skins last and slower, shaking before they turn); skip; take */
function reveal(prizes: SGPrize[], best: number) {
  document.getElementById('mc-res')?.remove();
  const order = [...prizes].sort((a, b) => (a.skin ? (a.tier === 'lt' ? 2 : 1) : 0) - (b.skin ? (b.tier === 'lt' ? 2 : 1) : 0));
  const w = document.createElement('div'); w.id = 'mc-res'; w.setAttribute('data-notr-skip', '');
  const face = (p: SGPrize) => {
    if (p.skin) { const d = SKIN_BY_ID[p.skin]; return `<div class="f ${d.tier}"><div style="width:100%"><canvas width="96" height="84" data-pv="${d.id}"></canvas><div class="pl ${d.tier}" style="font:900 9px system-ui;letter-spacing:1px;color:${d.tier === 'lt' ? '#ff9cff' : '#ffc24a'}">${SKIN_PLATE[d.tier]}</div><div style="font-size:11px" data-notr>${tr(d.name)}</div>${p.dup ? `<div style="font-size:10px;color:#c8b8d8">${tr('ซ้ำ')} → 🎟 ${p.dup}</div>` : ''}</div></div>`; }
    if (p.item) { const d = itemDef(p.item.id), u = iconUrl(d.icon); return `<div class="f">${u ? `<img src="${u}">` : '🎁'}<div>${tr(d.name)}<br><b>x${p.item.qty}</b></div></div>`; }
    if (p.gold) return `<div class="f"><div style="font-size:30px">💰</div><b>${p.gold.toLocaleString()}</b></div>`;
    return `<div class="f"><div style="font-size:30px">⭐</div><b>${tr('ดาว')} x${p.stars ?? 0}</b></div>`;
  };
  w.innerHTML = `<div style="display:grid;justify-items:center;gap:6px">
    <div style="font:900 22px system-ui;color:${best >= 2 ? '#ff9cff' : best ? '#ffc24a' : '#e8dcff'};text-shadow:0 0 12px ${best >= 2 ? '#ff6af0' : best ? '#ff9a3a' : '#8a6ab0'}">${best >= 2 ? '🌈 LIMITED!!' : best ? '🟧 SUPERLEGEND!' : '🎁 ' + tr('ได้รับ')}</div>
    <div class="cards">${order.map(p => `<div class="card"><div class="in"><div class="b ${p.skin ? (p.tier === 'lt' ? 'lt' : 'sl') : ''}"><span style="font-size:30px">🎁</span></div>${face(p)}</div></div>`).join('')}</div>
    <div class="row"><button class="skip" style="background:#3a2a4a">${tr('ข้าม')} ⏭</button><button class="ok" style="background:linear-gradient(180deg,#ff9a3a,#c0451a);display:none">${tr('รับ')} ✔</button></div></div>`;
  document.body.append(w);
  w.querySelectorAll<HTMLCanvasElement>('canvas[data-pv]').forEach(cv => playChar(cv, cv.dataset.pv!, () => 'walk', () => 0));
  const cards = [...w.querySelectorAll<HTMLElement>('.card')], ok = w.querySelector<HTMLButtonElement>('.ok')!, skip = w.querySelector<HTMLButtonElement>('.skip')!;
  let i = 0, tm = 0;
  const done = () => { skip.style.display = 'none'; ok.style.display = ''; };
  const next = () => {
    if (i >= cards.length) { done(); return; }
    const card = cards[i], p = order[i]; i++;
    card.classList.add('up'); if (p.skin) sfx.cardSkin(p.tier === 'lt' ? 2 : 1); else sfx.cardFlip();
    tm = window.setTimeout(next, p.skin ? 900 : order[i]?.skin ? 700 : 160);
  };
  tm = window.setTimeout(next, 250);
  skip.onclick = () => { clearTimeout(tm); cards.forEach(c => c.classList.add('up')); if (order.some(p => p.skin)) sfx.cardSkin(best); i = cards.length; done(); };
  ok.onclick = () => { w.remove(); render(); };
}
