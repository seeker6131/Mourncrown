# Mourncrown — ส่งต่องานให้บัญชีใหม่ (รอบ 4) — 3 ธ.ค. 2026

อ่าน `docs/START_HERE_AI3.md` ก่อน (กฎผู้กำกับ + ตั้งค่า environment + คำสั่งตรวจ/อัพ) แล้วอ่านไฟล์นี้ต่อ
Skill ที่ต้องอ่าน: `.claude/skills/mourncrown-knowledge/SKILL.md` · `.claude/skills/mourncrown-dev/SKILL.md` · `.claude/skills/pixellab-art/SKILL.md`
(อยู่ใน repo แล้ว และมีสำรองใน zip ที่ `skills/`)

## 1. เอาโค้ดเข้าเครื่อง (patch 0056–0060 ต่อจาก 0055)
```bash
git fetch origin ccr-094079ee-cvxqav
git checkout -B work origin/ccr-094079ee-cvxqav
git log --oneline | grep -m1 "Altar: back-office counter"     # ต้องเจอ (= patch 0055) ถ้าไม่เจอ ให้ git am 0001–0055 จากชุดก่อนก่อน
git am --3way /path/to/patches/00{56,57,58,59,60}-*.patch
git log --oneline -6        # บนสุด: "Skill effect art (in progress)" + "Handoff 4" (ถ้า patch 0061 มี)
npm ci
```
ถ้า `git am` ติด: `git am --abort` แล้วเช็คว่าอยู่บน 0055 จริง

## 2. สถานะงาน (ยังไม่อัพขึ้นเกมจริงเลย ทั้งหมดนี้ commit [skip ci] ไว้)
### ✅ เสร็จ + เทสต์ผ่าน (103 ไฟล์ 500 เทสต์)
- **แดนเทพ Lv95+** (patch 0057) 3 แมพ 510/520/530 + CH 1–3, บอสทุก 15 นาที (โล่ 50% / คลั่ง 25%), พลังเทพ DP, ดันเจี้ยนบันไดสู่สรวง 550 (20 ขั้น), เตาหลอมเทพ, วัตถุดิบใหม่ 4 อย่าง — ตัวเลขทั้งหมดใน `docs/DIVINE.md`, โค้ด `src/systems/divine.ts`, ข่าว changelog id 59
- **ภาพมอน/บอสเทพ** mo22–mo36, bs8–bs13 นำเข้าแล้ว (`src/assets/td/*.webp` + `chars.json`) ⚠️ อย่ารัน `tools/import_chars.py` ทั้งก้อนอีก — มันไปเขียนทับ foot/ไฟล์ของตัวเก่า 30 ไฟล์ ถ้าต้องนำเข้าใหม่ ให้รันแล้ว `git checkout` ไฟล์ที่ M ทิ้ง เหลือเฉพาะคีย์ใหม่ใน chars.json (indent=0)
- **มุมสกิลเป๊ะ**: เอฟเฟกต์แนวเส้น (`SKILL_ROT` ใน `src/world/skillAt.ts`: s4_execute a5_sky a4_leap a5_hunt m5_galaxy) หมุนตามมุมเล็งจริง ทั้งของเราและที่คนอื่นเห็น (`src/world/others.ts`) · `fxS()` ใน `tdCombat.ts` ใช้ rot/origin/follow ได้ทั้งมีสกิน/ไม่มีสกิน
- **สายใกล้ล้วงเท่าระยะยิง** (ผู้กำกับเลือก): `GAP_REACH = 240` ใน `tdCombat.ts` — dash พุ่งเข้าหาเป้าแล้วหยุดหน้ามอน 18px ไม่ทะลุกำแพง, leap ล็อกเป้า ≤240 · range ของ s3_charge t3_ram s4_judgment s5_heaven s3_pounce t4_titan t5_wrath = 220 (AUTO ใช้ล้วง) · ทดสอบ Playwright แล้ว: 80/150/220px ถึงหน้ามอน
- **เซิร์ฟ↔เว็บตรงกัน (บัค #1)**: งบดาเมจห้อง (`server/worker.ts` m.t==='dmg') เดิมใช้งบเดียวทุกตัว → สกิลวงตีฝูงหมดงบ เซิร์ฟทิ้งดาเมจ 30–40% (D1 flags 'dmgCap' 2 ธ.ค. แมพ 500) แก้แล้ว: `src/server/hitCap.ts` (`packK`/`budAfter`) งบโตตามจำนวนมอนที่ตีใน 1.5 วิ (สูงสุด 10) + มอนใหม่ในฝูงเติม 1 วิของ cap · เชื่อมต่อใหม่เริ่มด้วยงบเต็ม 4 วิ (เดิม 0 = ดาเมจแรกหลังหลุดหาย) · `heroDps` นับ 🏹 ยิงเบิ้ล แล้ว · เทสต์ `tests/hitCap.test.ts`

### ⏳ ค้าง (ทำต่อตามลำดับนี้)
1. **เอฟเฟกต์สกิลใหม่ 28 ตัว (PRO PixelLab)** — สคริปต์ `tools/gen_skill_fx3.py` (คำบรรยายทุกตัวอยู่ในไฟล์ ~$0.04/ตัว ผู้กำกับอนุมัติ "เจนได้เลย" แล้ว)
   - เสร็จแล้ว (ต้นฉบับอยู่ `art-source/pixellab/vfx2/`): s5_heaven s4_judgment s5_storm s5_wings s4_execute s5_blades a4_storm a5_sky (+ตัวที่ commit ล่าสุดมี — เช็ค `ls art-source/pixellab/vfx2/ | grep fx_sk_`)
   - s3_pounce ค้าง "job processing" ต้องเจนใหม่
   - เช็คว่าตัวไหนยังไม่มี แล้วเจนเฉพาะที่ขาด:
     ```bash
     python3 -I -c "import sys,os;sys.path.insert(0,'tools');import gen_skill_fx3 as G;print(' '.join(k for k,_ in G.JOBS if not os.path.exists('art-source/pixellab/vfx2/'+k+'.png')))"
     python3 -I tools/gen_skill_fx3.py <คีย์ที่ขาด...>        # รันเบื้องหลัง ~2 นาที/ตัว ทีละ 3
     ```
   - คัดลอกเข้าเกม (ถ้ายังไม่ได้ทำ): `python3 -I -c "import sys;sys.path.insert(0,'tools');import gen_vfx2 as V;V.copy_to_game()"` แล้ว **ลบ `src/assets/td/fx/fxs_cleave_*` ทิ้ง** (ไฟล์ทดลองเก่า copy_to_game ลากมาด้วย)
   - ดูทีละตัวว่าสวย/ไม่โดนตัด (ทำแถบเฟรมแบบที่ใช้กับ s5_heaven) · ตัวที่อยู่ใน `SKILL_ROT` ต้องวาดชี้ไปขวา ถ้าไม่ชี้ขวาให้เอาออกจาก SKILL_ROT
   - เมื่อมี fx_sk_ ของตัวเองแล้ว ฝั่งคนอื่นเห็นจะใช้ของตัวเองแทน SKILL_FX_LIKE อัตโนมัติ (`hasFx2`)
   - ⚠️ s4_judgment s5_heaven t4_titan t5_wrath a4_storm a5_star m4_meteor m5_comet มีเอฟเฟกต์ปิดท้าย (SKILL_ULT) อยู่แล้ว เอฟเฟกต์ใหม่จะซ้อน — ดูใน Playwright ว่าไม่รก ถ้ารกให้ลด scale หรือเลื่อน delay
2. **Playwright ดูของจริง**: แดนเทพ 3 แมพ, ดันเจี้ยน 550, เตาหลอม, ภาพมอน/บอสใหม่โหลดครบ, สกิลทุกตัวมุมถูก (เล็งขึ้น/ลง/ซ้าย/ขวา) — วิธีเข้าเกม: เปิด `npx vite --port 5199`, คลิก (457,337) "Play as guest", แล้ว `__game.scene.getScene('TopDown').scene.restart({ stage: 1 })` (localhost มี `window.__game`, `__dbg`)
3. **ข่าว**: เพิ่มบรรทัดใน changelog id 59 (หรือ id 60): เอฟเฟกต์สกิลใหม่ 28 ตัว, สกิลพุ่ง/กระโดดล้วงไกลเท่าระยะยิง, แก้ดาเมจตีฝูงไม่เข้า — ใส่คำแปลใน `src/core/i18n.ts` (ใช้ `addtr` แบบเดิม: แทรกก่อน `'ดินแดนไร้กฎ': 'Lawless Land'`) แล้ว `npx vitest run tests/i18n.test.ts`
4. ตรวจเต็ม (คำสั่งใน START_HERE §3) → รายงานผู้กำกับ (ไทยสั้น + ความเสี่ยง + ยอด PixelLab ตอนส่งต่อ ≈ $7.2) → **อัพเมื่อพิมพ์ "อัพ" เท่านั้น** (เซิร์ฟก่อน `deploy_server.py` แล้วเว็บ `deploy_web_cf.py dist`)

### ความเสี่ยงที่ต้องบอกผู้กำกับ
- งบดาเมจต่อฝูง: คนโกงที่กระจายตีหลายตัวได้ถึง ~10 เท่าของเพดานตัวเดียว (แลกกับคนเล่นจริงไม่โดนตัด)
- ล้วง 240px อาจพาเข้ากลางฝูงใหญ่
- แดนเทพเป็นระบบใหญ่ ยังไม่เคยขึ้นเกมจริง — ดูบอส/รางวัลหลังอัพ 1 ชม.แรก
- ปัญหาเลือดบอสสวรรค์เด้ง (เก่า) ยังไม่รู้สาเหตุแน่ชัด — งบใหม่อาจช่วย

## 3. Push
บัญชีเดิม push ไม่ได้ (403: repo ไม่อยู่ใน session) — บัญชีใหม่ถ้า push ได้ ให้ถามผู้กำกับว่า push branch ไหน (ล่าสุดคือ `ccr-094079ee-cvxqav`)
ถ้า push ไม่ได้ ส่งต่อด้วย `git format-patch <commit 0060>..HEAD --binary --start-number 61 -o handoff/`
