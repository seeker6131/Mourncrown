# ส่งต่องาน 29 พ.ย. ~21:00 (บัญชีที่ทำงานนี้ → บัญชีถัดไป)

ไฟล์ที่ได้รับ:
1. `mourncrown-code-29nov-night.tar.gz` = โค้ดทั้งหมดล่าสุด (src tests tools public server docs .claude + ไฟล์ราก + art-source/pixellab/plaza, duel) — **ตรงกับที่อัพขึ้น mourncrown.com และ worker 'mourncrown' แล้วทุกอย่าง**
2. `mourncrown-29nov-patches.zip` = 23 commit (git format-patch) ต่อจาก snapshot 29 พ.ย. — ถ้า repo ยังเป็น snapshot นั้น ใช้ `git am *.patch` ได้; ไม่งั้นแตก tar ทับแทน
3. ไฟล์นี้

## วิธีเริ่ม (GitHub ยังล็อก 403)
- แตก tar ลง repo → `npm ci` → ตรวจ: `npx tsc --noEmit -p . && npx tsc --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck --resolveJsonModule server/worker.ts && npm test && npm run build` (ห้ามต่อ | grep)
- อัพ: `python3 -I tools/deploy_server.py` · `python3 -I tools/deploy_web_cf.py dist` (โทเค็น Cloudflare ผ่าน proxy ของ environment)
- **มอนบุกหมู่บ้านปิดอยู่ (`RAID_ON = false`) → อัพได้ทุกเวลา**

## งานที่ทำในรอบนี้ (อัพแล้วทั้งหมด)
- 👑 ลานบัลลังก์แฟชั่น Top 3 + ย้ายโพเดียมรายสัปดาห์มาข้างกัน (ภาพ PixelLab ทั้งหมด, `src/world/fashionPlaza.ts`, `/fashion`, `src/systems/fashion.ts`) · แก้บัคอันดับไม่ขึ้นหลังเปลี่ยนแมพ
- 👑 หน้าตั้งค่าเก็บของ VIP ใหม่ (เก็บ/ย่อย/ไม่เก็บ ต่อระดับ ไม่จำกัด) + ปุ่ม ♻ ย่อยในกระเป๋า (`disBag`, server-checked)
- ✨ สกิลคนอื่นตอนตีบอส: เอฟเฟกต์ PixelLab เดียวกับคนกด (`src/world/skillAt.ts`) · เสียงสกิล+เสียงตีของคนอื่นได้ยินเสมอ (เบากว่าของเรา) ใช้ทั้งวิหาร/บอสเร่ร่อน/บอสโลก/เรด
- 🗼 แก้หอคอย/ดันเจี้ยนนับมอนขาด 1 ตัว (StormWizard)
- ⚔ ปิดสมรภูมิทีม (`PVP_GATE.closed`) → แทนด้วย **อีเวนต์ PvP วิหารทองคำ** (แผนที่ 800):
  - เปิดจากหลังบ้าน admin2 → 🛠 → การ์ด 👑 · ใส่ทองรางวัล (0 = รอบทดสอบ) · เตรียม 5 นาที (ตีไม่ได้) → สู้ 5 นาที → สรุป/แจกตามอันดับรวมเท่ายอด/เด้งกลับบ้าน/ปิดเอง
  - ห้ามออโต้ · เกิดใหม่ 5 วิ (เกราะ 3 วิ) · เปิดแล้วประกาศแชทโลก+แบนเนอร์+ป๊อปอัพเข้าร่วม · สกิลเล็งฮีโร่ใกล้สุด
  - เซิร์ฟ: `server/worker.ts` arena* (ห้อง m800), กติกา `src/systems/arena.ts`, เทสต์ `tests/arenaRoom.test.ts`
- ลดภาระเครื่อง: ระลอกน้ำขยับเฉพาะใกล้กล้อง · `src/world/cull.ts` **ปิดไว้ `CULL_ON = false`** ยังเทียบภาพไม่ผ่าน
- patch จากอีกเซสชัน (ดันเจี้ยนบอกเหตุผล + คืนรอบ AdamHumto/Methee) ใส่และอัพแล้ว

## ค้าง / รอผู้กำกับ
- เจนเอฟเฟกต์สกิลใหม่ทุกตัว: lite ~$0.3–0.6 / PRO ~$2–3 (เครดิต PixelLab เหลือ $2.07)
- เปิด `CULL_ON` หลังตรวจภาพให้ผ่าน · baking กรอบ UI (ภาพเลื่อน ~2px ยังไม่ใส่)
- อีเวนต์วิหาร: ยังไม่เคยทดสอบคนจำนวนมากบนมือถือจริง · ทดสอบรอบแรก 6 คนผ่าน (แชมป์ kxkxkx)
