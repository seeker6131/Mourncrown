// @ts-nocheck — (node:fs: this test runs in Node only)
// 🌐 the full English pass (player report 23 Nov: "Drops frommonsterseveryMap", "Onลุ้นปีก"): every Thai text the game
// shows must come out in English with no Thai left, and little words must never be glued into English.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tr, setLang } from '../src/core/i18n';

const ROOT = join(__dirname, '..');
const files = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
/** not shown as game text, or not to be translated: names of people / bots, the admin's wipe page, the chat word filter,
 *  the button that switches TO Thai, comments quoted in code */
const SKIP_FILES = ['bots.ts', 'obtWipe.ts', 'i18n.ts'];
const SKIP = new Set(['ควย', 'ชาติหมา', 'ระยำ', 'สัส', 'หี', 'เย็ด', 'เหี้ย', 'แตด', '🌐 ภาษาไทย', 'ไก่ทอด', 'Henทอด', '฿', 'น้องมิ้น', 'พี่ต้น', 'ฟ้าใส', 'มะปราง', 'ลุงหมี', 'ไข่เจียว', 'หมูกรอบ', 'โอ๊ต', 'ลูกพีช', 'ต้นกล้า', 'มีนา', 'ซีซั่นพาส ขอเป็นเงินจริง']);
const CODE = /\$\{|=>|\?\s|'\s*:|<\/?[a-z]|style=|\)\s*\.|\btr\(/;
const TH = /[฀-ูเ-๿]/;   // (฿ U+0E3F is a currency sign, fine in English)

function pieces() {
  const out = new Map<string, string>();
  for (const f of [...files(join(ROOT, 'src')), join(ROOT, 'server/worker.ts')]) {
    if (SKIP_FILES.some(s => f.endsWith(s))) continue;
    const t = readFileSync(f, 'utf8');
    for (const m of t.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
      const raw = m[1] ?? m[2] ?? m[3] ?? ''; if (!TH.test(raw)) continue;
      const s = raw.replace(/\\(["'`\\])/g, '$1');
      for (const part of s.split(/\$\{[^}]*\}|\\n/)) { const p = part.trim(); if (TH.test(p) && !CODE.test(p) && !SKIP.has(p)) out.set(p, f.replace(ROOT + '/', '')); }
    }
  }
  return out;
}

describe('🌐 English', () => {
  it('every Thai text the game shows has an English translation (no Thai left)', () => {
    setLang('en');
    const left = [...pieces()].filter(([p]) => TH.test(tr(p))).map(([p, f]) => `${f}: ${p} → ${tr(p)}`);
    setLang('th');
    expect(left).toEqual([]);
  });
  it('little words are never glued into English', () => {
    setLang('en');
    expect(tr('มี')).toBe('have');
    expect(tr('กล่องปริศนา ดรอปจากมอนทุกแผนที่ (เทวาล่มสลายบ่อยสุด) หรือซื้อ 💎10 • เปิดลุ้นปีก SL / Limited หรือของรางวัล • เก็บไว้เปิดพร้อมกันหลายใบได้ • ขายในตลาดได้')).not.toMatch(/[฀-๿]|[a-z][A-Z]/);
    expect(tr('💰 ขายร้าน 378 G ต่อชิ้น')).toBe('💰 Shop pays 378 G each');
    setLang('th');
  });
});
