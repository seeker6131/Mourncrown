# Mourncrown — ส่งต่องานให้บัญชี AI ใหม่ (อ่านไฟล์นี้ก่อน)

อัปเดต 1 ธ.ค. 2026 19:15 (เวลาไทย) · ผู้ส่งต่อ: เซสชันเดิม (บัญชีที่ 1)
เกมจริง: https://mourncrown.com · หลังบ้าน: https://mourncrown.com/admin2/ · เซิร์ฟ: https://mourncrown.egowenit.workers.dev
Repo: `seeker6131/Mourncrown` · branch ทำงาน: **`ccr-dcfcac78-b3qj60`**

---

## 1. ทำก่อนอย่างอื่น: เอาโค้ดล่าสุดเข้าเครื่อง

✅ **อัปเดต 1 ธ.ค. 19:40: ขึ้น GitHub ครบแล้ว** ที่ branch **`ccr-094079ee-cvxqav`**
(รวมประวัติ 26–28 พ.ย. จาก branch เก่า + งานทั้งหมดที่ขึ้นเกมจริง + ไฟล์ต้นฉบับภาพ `art-source/`)
**ไม่ต้องใช้ไฟล์ .patch / .bundle แล้ว** (เก็บไว้เป็นสำรองเฉย ๆ)

```bash
git fetch origin ccr-094079ee-cvxqav
git checkout -B work origin/ccr-094079ee-cvxqav
git log --oneline -3      # บนสุดต้องเป็น "Restore the PixelLab art sources …" (9a9e44f) หรือใหม่กว่า
```
⚠️ **ห้ามเริ่มงานจาก branch `ccr-dcfcac78-b3qj60` บน GitHub** เพราะเป็นของเก่า (ค้างที่ 28 พ.ย.) ถ้าอัพจากตรงนั้น ของใหม่ในเกมจะหายหมด
ถามผู้กำกับก่อนว่าจะให้ push ไปที่ branch ไหน (เดิมใช้ `ccr-dcfcac78-b3qj60` แต่ตอนนี้ของล่าสุดอยู่ที่ `ccr-094079ee-cvxqav`)

## 1.5 ตั้งค่าเครื่อง (environment) ให้อัพได้ — ทำครั้งเดียว ต้องทำก่อนอัพครั้งแรก

บัญชีเดิมใช้ environment ส่วนตัวชื่อ "Mourncrown" ซึ่ง**ไม่ตามมาที่บัญชีใหม่** ต้องสร้างใหม่ (claude.ai → Claude Code → เมนู environment → New / Edit)
- **Repository:** `seeker6131/Mourncrown`
- **Network:** Limited + เปิด package managers + MCP servers · Allowed hosts:
  `mourncrown.egowenit.workers.dev`, `mourncrown.com`, `www.mourncrown.com`, `mourncrown.pages.dev`, `seeker6131.github.io`
- **Network secrets (ใส่ค่าในหน้าตั้งค่าเท่านั้น ห้ามวางในแชต):**
  1. host `api.cloudflare.com` · header `Authorization` · ค่า `Bearer <Cloudflare API token>`
     ใช้กับ deploy_server.py / deploy_web_cf.py / d1_read.py / cf_usage.py (สคริปต์ส่ง `Bearer proxy-injected` แล้ว proxy ใส่ token จริงให้)
     ถ้าต้องสร้าง token ใหม่ (Cloudflare → My Profile → API Tokens) ต้องมีสิทธิ์ของบัญชี `2a23c3f4cabf7dee140f122ac5876004`:
     Workers Scripts **Edit** · Workers KV Storage **Edit** · D1 **Edit** · Account Analytics **Read** · Zone `mourncrown.com`: Workers Routes **Edit** + Zone **Read**
  2. host `api.pixellab.ai` · header `Authorization` · ค่า `Bearer <PixelLab API key>` (ใช้เจนภาพ)
- AI ในเซสชันขอ secret เองได้ด้วยเครื่องมือ `request_credential` ซึ่งจะเด้งฟอร์มให้ผู้กำกับกรอก AI ไม่เห็นค่า
- **ทดสอบหลังตั้งค่า:** `python3 -I tools/d1_read.py "SELECT COUNT(*) AS n FROM saves"` ต้องได้ตัวเลข (ไม่ใช่ 401/403)

## 2. แล้วอ่านต่อ
1. `HANDOFF.md` หัวข้อ §0 (สถานะล่าสุด ใหม่สุดอยู่บนสุด)
2. `.claude/skills/mourncrown-knowledge/SKILL.md` — **เกมทั้งเกม**: ทุกระบบ ทุกไฟล์ แมพ อาชีพ ไอเทม เซิร์ฟ หลังบ้าน ฐานข้อมูล บทเรียนจากบัค
3. `.claude/skills/mourncrown-dev/SKILL.md` วิธีทำงาน แก้บัค และทดสอบในเกมจริงด้วย Playwright
4. `.claude/skills/pixellab-art/SKILL.md` ก่อนเจนภาพ PixelLab ทุกครั้ง

## 3. กฎของผู้กำกับ (ต้องทำตามทุกข้อ)
- ผู้กำกับพิมพ์ไทยสั้น ๆ → **ตอบไทยสั้น ๆ ทุกครั้งต้องบอกความเสี่ยง + ยอด PixelLab** (ตอนส่งต่อเหลือ $0.49) + ข้อความ Discord ใน code block แบบคุยชิล ๆ
- **ตรวจก่อนอัพทุกครั้ง** (ห้ามต่อ `| grep`):
  `npx tsc --noEmit -p . && npx tsc --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck --resolveJsonModule server/worker.ts && npm test && npm run build`
- **อัพเฉพาะเมื่อผู้กำกับพิมพ์ "อัพ" / "อัพเลย"** ไม่อย่างนั้นให้ commit `[skip ci]` ไว้
- คำสั่งอัพ: `python3 -I tools/deploy_server.py` (ถ้าแก้เซิร์ฟ อัพก่อน) แล้ว `python3 -I tools/deploy_web_cf.py dist` → เช็คว่า mourncrown.com ใช้ `assets/index-*.js` ตัวใหม่แล้ว
- **ก่อนอัพ เช็คว่าอีกเซสชันไม่ได้อัพหลังเรา** (มี 2 บัญชีที่อัพได้): ดู Cloudflare deployments ของ `mourncrown` และ `mourncrown-web` เทียบกับเวลา commit ล่าสุดของเรา ถ้ามีงานจากอีกเซสชัน เขาจะส่งเป็น patch มาให้ `git am`
- **เจอบัคแก้ทันที แต่ถ้าเป็นการออกแบบใหม่ ต้องรายงานก่อนทำ**
- **เจนภาพ PixelLab ต้องคุยก่อน และทำตัวอย่าง 1 ชิ้นก่อนเสมอ**
- **ห้ามแตะ worker `pixeldeck-pay`** · D1 อ่านอย่างเดียว (`tools/d1_read.py` ใช้ได้แค่ SELECT) · **ห้ามเปิดข้อมูลส่วนตัวผู้เล่น**
- ข้อความไทยใหม่ทุกอันต้องใส่คำแปลอังกฤษใน `src/core/i18n.ts` (ถ้าไม่ใส่ เทสต์จะไม่ผ่าน) · คีย์ห้ามซ้ำ · คำแปลห้ามมีอักษรไทย
- ของมีค่า: ให้เซิร์ฟเป็นคนตัดสิน · กันโกงต้องไม่กระทบคนเล่นปกติ
- ภาพใน UI ต้องเป็นภาพจริงในเกม ห้ามเอฟเฟกต์ตัดแปะ · UI ต้องไม่ใหญ่เกินจอมือถือแนวนอน 915×412
- มอนบุกปิดอยู่ (`RAID_ON=false`) จึงอัพได้ทุกเวลา
- อัพ popup ข่าวทุกครั้งที่มีของใหม่ (`src/core/changelog.ts` ใส่ id ใหม่ไว้บนสุด + คำแปล) ตอนส่งต่อใช้ถึง id 43 แล้ว

## 4. สิ่งที่อัพวันนี้ (1 ธ.ค.) — ขึ้นเกมจริงครบแล้ว
| เรื่อง | ไฟล์หลัก |
|---|---|
| 📣 อีเวนต์โพสต์ชวนเพื่อน: ผู้เล่นส่งรูปในเกม → หลังบ้านอนุมัติ → 10 กล่อง/โพสต์ · เรท เซ็ต L 8% / SL 3% / ทอง 31% (ไม่มีการันตี) | `src/systems/promoBox.ts`, `src/ui/promoDom.ts`, worker `/promo/*`, `/admin/promo*`, D1 `promo_posts` |
| 🗡 เปลี่ยนอาวุธข้ามอาชีพ (ระดับ / + / ออฟ / เซ็ต เดิม) | `src/systems/wpnConvert.ts`, โหมด `cv` ในโรงตีเหล็ก |
| 🔀 ย้าย + ตีบวก | `src/systems/upgMove.ts` |
| ⚔ ดันเจี้ยน "ลงอีกรอบ" + VIP AUTO ลงต่อเอง | `TopDownScene.dungeonAgain()` |
| 🛡 หลังบ้าน: ส่งชุด Set | `/admin/giveset` |
| 🛠 ออโต้: ล่าสัตว์ติดขอบ · Heaven ค้างจุดเดียว · บอส/อีลิทก่อนแต่ยิงตัวใกล้ | `tdCombat.ts`, `TopDownScene.ts` (`farmStep`, `swingOn`, `combat.prefer`) |
| 📶 การเชื่อมต่อ: ping 15 วิ, เงียบ 40 วิต่อใหม่, ต่อทันทีเมื่อเน็ตกลับ, รายงาน `net` | `src/net/netWatch.ts`, `play.ts`, `room.ts`, worker `autoPong` |

## 5. งานที่ค้าง / รอผู้กำกับ
- **ติดตามความเสถียร (ผู้กำกับสั่ง "ทำจนดี")**: หลังอัพไปสัก 2–3 ชม. ให้ดูรายงาน
  `python3 -I tools/d1_read.py "SELECT detail FROM probes WHERE kind='net' ORDER BY at DESC LIMIT 30"`
  ค่า backMs (เวลาต่อกลับ) ควรต่ำกว่า 3000 และ dead ควรต่ำ ถ้ายังสูงค่อยไล่ต่อ เช่นห้องแมพ ส่วนการอัพเซิร์ฟทุกครั้งเตะทุกคนหลุด 1 ครั้ง จึงควรรวมงานแล้วอัพทีเดียว
- อาการ "ตัวละครเต้น / กระตุก" ตอนออโต้ (BaNaNa): น่าจะหายไปส่วนหนึ่งกับการแก้เป้า แต่ยังไม่ได้ยืนยัน ขอคลิปเพิ่มจากผู้เล่น
- **อีเวนต์โพสต์ทำของเฟ้อ:** วันแรก 200 กล่อง ได้ SL ~12 ชิ้น เซ็ต L ~11 ชุด และมีคนเดียวได้ 7 โพสต์ ผมแนะนำให้จำกัด 1–2 โพสต์ต่อคนต่อวัน (รอผู้กำกับตัดสิน)
- ข้อเสนอที่ยังรอตัดสิน: เพิ่มทองตามเลเวล + แก้ `econ_snap` ที่หยุดบันทึกตั้งแต่ 26 พ.ย. · ปรับคริธนู · MATK บนหมวก/เครื่องประดับ · จัดอันดับดาเมจบอสแบบสด · แจกสกินซานต้าฟรี · เอฟเฟกต์ใหม่ทุกฮีโร่ (ต้องเติมเครดิต PixelLab)

## 6. เครื่องมือที่ใช้บ่อย
- อ่าน D1: `python3 -I tools/d1_read.py "SELECT …"`
- ไอคอน: วางไฟล์ `src/assets/icons/*.webp` แล้วรัน `python3 -I tools/pack_atlas.py`
- เทสต์ในเกมจริง: `npx vite --port 5173` แล้วใช้ Playwright โดยบล็อก `workers.dev` / `googleapis` (ดูตัวอย่างใน skill mourncrown-dev) · `window.__game.scene.start('TopDown', { stage: N })` · 0 = หมู่บ้าน, 100 = ป่าดงดิบ, 500 = Fallen Heaven
- สถิติเซิร์ฟ: `python3 -I tools/cf_usage.py <เริ่ม UTC> <จบ UTC>`
- token ของ Cloudflare ให้ proxy ของเซสชันใส่ให้เอง ห้ามเขียน token ลงไฟล์เด็ดขาด
