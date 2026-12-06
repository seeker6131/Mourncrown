# Mourncrown — ส่งต่องานให้บัญชีใหม่ (รอบ 5) — 4 ธ.ค. 2026

อ่าน `docs/START_HERE_AI3.md` ก่อน (กฎผู้กำกับ + ตั้งค่า environment + คำสั่งตรวจ/อัพ) แล้วอ่านไฟล์นี้
Skill: `.claude/skills/mourncrown-knowledge/SKILL.md` · `mourncrown-dev` · `pixellab-art` (มีใน repo + ใน zip `skills/`)

## 1. เอาโค้ดเข้าเครื่อง (patch 0056–0093 ต่อจาก 0055)
```bash
git fetch origin ccr-094079ee-cvxqav          # ถ้า fetch ได้ = ไม่ต้องใช้ patch เลย: git checkout -B work origin/ccr-094079ee-cvxqav
# ถ้า fetch ไม่ได้:
git log --oneline | grep -m1 "Altar: back-office counter"   # ต้องเจอ (= 0055)
git am --3way patches/00*.patch                              # 0056 … 0093 (38 ไฟล์)
git log --oneline -1      # ต้องเป็น "GOD pieces: half the drop rates + at most 1 a character a week"
npm ci
```
ถ้า `git am` ติด: `git am --abort` แล้วเช็คว่าอยู่บน 0055 จริง

## 2. สถานะ: ทุกอย่างใน patch อัพขึ้นเกมจริงแล้ว (ล่าสุด 4 ธ.ค. ~00:30 น. ไทย)
ตรวจ: tsc ×2 + 508 เทสต์ + build ผ่าน • ก่อนอัพเช็ค deployments ของ `mourncrown` / `mourncrown-web` (ล่าสุดต้องเป็นของเรา)

| เรื่อง | ไฟล์หลัก |
|---|---|
| 🌑 แดนเทพ 510/520/530 + บันไดสู่สรวง 550, พลังเทพ DP, บอสทุก 15 นาที | `src/systems/divine.ts`, `docs/DIVINE.md` (บางตัวเลขเก่า — เชื่อโค้ด) |
| ✦ ปลุกเทพ L/SL 5 ขั้น +10%/ขั้น (Lv100) ขนนก+ทอง+เผาชิ้นแรร์เดียวกัน 1/1/2/2/3 + หิน 1500/3000/6000 ขั้น 3–5 | `divine.ts` `AWAKE_COST` `forgeBless`, `src/ui/divineDom.ts` |
| 🛡 GOD Set 8 ชิ้น (×1.5 ของ SL) ดรอปเฉพาะแดนเทพ bound เทรดไม่ได้ • เรท `GOD_DROP` (ลดครึ่ง 4 ธ.ค.) + **ตัวละครละ 1 ชิ้น/สัปดาห์** `godWeekTake` | `divine.ts`, `rewards.ts`, `server/handlers.ts` |
| ⚡ ตัวเลข ×10 (แสดงผลเท่านั้น) เฉพาะร่าง 5 **ในแดนเทพ** (`setGodMap`) แมพปกติเลขเดิม | `src/core/godScale.ts` |
| 🌳 ต้นไม้ดาว 300 ดาว 3 สาย (สายละ 200) แทนแต้มดาวเดิม รีเซ็ตแรกฟรี ต่อไป 💎300 ไม่มีผล PvP | `src/systems/paragon.ts` (`TREE`, `treeSpend`, `treeReset`, `treeBonus`), `src/ui/paraDom.ts` |
| 🏛 วิหารเทพ (หมู่บ้าน x410 y262) 4 ทาง + 📜 ศิลาจารึก (หน้าสอน Lv100 ครั้งเดียว/ตัว/เครื่อง) | `src/ui/templeDom.ts`, `TopDownScene.ts` (`TEMPLE`) |
| 🏘 อาคาร Lv6–10 (ต้อง Lv100, โกดังถึง Lv8) ไม้/หิน/อาหาร/ทอง + ขนนก • ครัว/โรงหลอม Lv6+ โตช้า | `src/data/buildings.ts` (`GOD_BLD_*`), `settlement.ts` |
| 🍖 แดนเทพกินเสบียง 8/5 นาที | `src/systems/supplies.ts` `stageFood` |
| ☰ เมนู dropdown + ไอค่อน `mi_*` 23 ตัว • แถบบน: เต็มจอ/แผนที่/PvP/จดหมาย/กระเป๋า/ตัวละคร/ร้าน/(🌳 Lv100)/☰ | `src/ui/menuDrop.ts`, `TdUIScene.ts` `dropRows` |
| 🗺 ชื่อแผนที่ไม่เป็นตัวเลข (ดินแดน + I–X) | `src/world/stages.ts` `mapName` |
| 📖 ปก CHAPTER 2 (โลโก้อยู่ในภาพ เกมเขียน "CHAPTER 2 • OPEN BETA") | `src/assets/title/cover_ch2.webp`, `TitleScene.ts`, `public/og.jpg` |
| ⚔ กิลด์วอร์: เพดานดาเมจต่อฮีโร่ (ร่างเทพ ×1.2) | `src/systems/war.ts` |
| ✨ เอฟเฟกต์สกิลใหม่ 28 ตัว โปร่งใส (`softFx`) | `src/world/fx2.ts`, `src/assets/td/fx/fx_sk_*` |

## 3. ค้าง (ทำต่อตามลำดับ)
1. แสดง "GOD สัปดาห์นี้ 0/1" ในเตาหลอม/แดนเทพ (ผู้กำกับยังไม่สั่ง — เสนอได้)
2. แถบโปรไฟล์ใหม่ (มีข้อมูลมากขึ้น ร่างเทพกรอบทอง DP ดาวปลุก) — **รออนุมัติแบบ**
3. ลูกศรทองชี้วิหาร + เควส "เส้นทางเทพ" 5 ขั้น
4. ตรวจความเสถียรเซิร์ฟทั้งเกม (เซฟ / นับคิล / ทอง / EXP ต้องไม่หาย)
5. Performance (ลื่นขึ้น ห้ามมีอะไรหาย)
6. อัปเดต `docs/DIVINE.md` ให้ตรงโค้ด

## 4. ข้อควรระวัง
- `import tools/deploy_server.py` จะ **รัน deploy ทันที** (โค้ดอยู่ระดับ module) — เช็ค deployments ด้วย urllib ตรงๆ เท่านั้น
- `addtr.py` (ใส่คำแปล) อาจสร้างคีย์ซ้ำ → tsc TS1117 → ลบบรรทัดซ้ำ
- Playwright: `npx vite --port 5199` (ตายเองได้ ต้องเปิดใหม่) คลิก (457,337) เข้าเกม
- ข้อมูลผู้เล่น: นับรวมได้ (COUNT) ห้ามดึงชื่อ/อีเมล
- PixelLab เหลือ ≈ $5.98 • ภาพวิหารสำรอง `art-source/pixellab/temple/temple_god_alt.png`
