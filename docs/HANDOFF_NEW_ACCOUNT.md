# Mourncrown: คู่มือส่งต่อสำหรับบัญชี / คนทำงานใหม่ (29 พ.ย. 2026)

อ่านไฟล์นี้ก่อนเริ่มทำอะไร จากนั้นค่อยอ่าน `HANDOFF.md` ข้อ 0 (ประวัติงานละเอียดทั้งหมด)

---

## 1. สรุปสั้นที่สุด

- **เกม:** Mourncrown เป็นเกม RPG ออนไลน์บนเว็บ (Phaser 3 + TypeScript + Vite)
- **เซิร์ฟเวอร์:** Cloudflare Workers + Durable Objects + D1
- **ผู้เล่นเข้าเกมที่:** **https://mourncrown.com** (เว็บใหม่)
- **เว็บเก่า:** mourncrown.pages.dev ถูกแช่แข็งไว้ ใครเข้าเว็บเก่าจะเจอหน้าบอกให้ย้ายมาเว็บใหม่
- **เซิร์ฟเกม:** Worker ชื่อ `mourncrown` ที่ https://mourncrown.egowenit.workers.dev
- **ผู้ใช้คือ Game Director** ไม่เขียนโค้ด สั่งงานเป็นภาษาไทยสั้นๆ (ดูกฎในข้อ 7)

## 2. ⚠️ เรื่องใหญ่: เราย้ายการอัพทั้งหมดไปที่ Cloudflare แล้ว ไม่ใช้ GitHub

**ทำไม:** วันที่ 29 พ.ย. GitHub ล็อกบัญชี seeker6131 ทั้งบัญชี
- push / fetch ไม่ได้ (ขึ้น 403)
- เปิด ticket ไว้แล้ว เลข 5070799 ยังรอ GitHub ตอบ
- เว็บเก่า mourncrown.pages.dev อัพผ่าน GitHub Actions เลยอัพไม่ได้อีก

**ตอนนี้ทุกอย่างอัพตรงขึ้น Cloudflare ด้วย API ไม่ผ่าน GitHub เลย:**

| ส่วน | อยู่ที่ไหน | อัพด้วยคำสั่ง |
|---|---|---|
| หน้าเว็บเกม (mourncrown.com และ www) | Worker `mourncrown-web` อ่านไฟล์จาก KV namespace `mourncrown-web` | `npm run build && python3 -I tools/deploy_web_cf.py dist` |
| เซิร์ฟเกม (ห้อง ผู้เล่น ตลาด กิลด์ ฯลฯ) | Worker `mourncrown` + Durable Objects + D1 ชื่อ `mourncrown` | `python3 -I tools/deploy_server.py` |
| โดเมน mourncrown.com | ซื้อที่ Cloudflare Registrar ในบัญชีเดียวกัน ราคา $11.17/ปี ต่ออายุอัตโนมัติ | ไม่ต้องทำอะไร |

- `tools/deploy_web_cf.py` อัปโหลดเฉพาะไฟล์ที่เปลี่ยน (มีรายการ sha1 เก็บใน KV คีย์ `__manifest`) อัป Worker `tools/web_worker.js` แล้วตรวจว่าโดเมนชี้ถูก
  - ไฟล์ html / sw.js / version.json / move.js ส่งแบบไม่ cache ผู้เล่นได้ของใหม่ตอนรีเฟรช
- `tools/deploy_server.py` ทำสามอย่าง:
  - bundle `server/worker.ts`
  - รัน `server/schema.sql` บน D1 (เพิ่มตาราง / คอลัมน์ ไม่ลบข้อมูล)
  - อัป Worker โดยเก็บ secret เดิมไว้ (`keep_bindings`)
  - ค่าเพดานใช้ `server/cf.json` → `limits` (เพดานออนไลน์ 100 คน, ชั่วโมงเล่นรวมต่อวัน 700)
- **ห้ามแตะ Worker `pixeldeck-pay`** อยู่บัญชีเดียวกันแต่เป็นของงานอื่น
- **อัพ Pages ด้วย wrangler ไม่ได้** ในเครื่อง cloud ของ Claude (error 8000013) จึงต้องใช้วิธี KV + Worker ข้างบน

### ก่อนอัพทุกครั้ง
1. ตรวจคนออนไลน์: `curl -s https://mourncrown.egowenit.workers.dev/online`
2. ห้ามอัพช่วงบุกหมู่บ้าน คือ 12:00, 18:00, 21:00 เวลาไทย (ประมาณ ±30 นาที)
3. รันชุดตรวจให้ผ่าน:
   `npx tsc --noEmit -p . && npx tsc --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck --resolveJsonModule server/worker.ts && npm test && npm run build`
   - ระวัง: ถ้ารันแบบ pipe ผ่าน `| grep` แล้วต่อด้วย `&&` คำสั่งจะไม่หยุดตอนเทสล้ม เคยพลาดมาแล้ว
4. **การอัพเซิร์ฟจะรีสตาร์ทผู้เล่นทุกคน** ข้อมูลที่ยังไม่ได้เซฟ (สูงสุด 30 วินาที) อาจหาย ดูข้อ 6 เรื่องบัคตลาด อย่าอัพเซิร์ฟถี่โดยไม่จำเป็น

## 3. โค้ดล่าสุดอยู่ไหน (GitHub ยังล็อก)

- โค้ดบน GitHub ค้างอยู่ที่ commit `176da81` (branch `ccr-dcfcac78-b3qj60` ของ repo seeker6131/RPG-Newgame)
- งานหลังจากนั้น (30+ commit) อยู่ในไฟล์ **`mourncrown-new.bundle`** ที่ผู้กำกับมีอยู่
- วิธีเอามาใช้:
  ```
  git clone <repo> && cd <repo>
  git fetch /path/to/mourncrown-new.bundle ccr-dcfcac78-b3qj60:ccr-dcfcac78-b3qj60
  git checkout ccr-dcfcac78-b3qj60
  ```
- ถ้า clone repo เดิมไม่ได้เลย (ล็อกทั้ง repo) ให้ขอไฟล์ bundle แบบเต็มจากเซสชันเดิม หรือสร้าง repo ใหม่แล้ว push bundle เข้าไป ต้องมีโค้ดฐานที่ commit `176da81` ก่อน
- ⚠️ **ของที่อยู่บนเซิร์ฟตอนนี้ = โค้ดใน bundle ล่าสุด** ถ้าเอาโค้ดเก่าจาก GitHub ไปอัพ จะย้อนเกมกลับและทำของผู้เล่นพัง **ห้ามเด็ดขาด**

## 4. ✅ ต้องเพิ่มอะไรให้อีกบัญชี ถึงจะทำงานกับเกมได้

### 4.1 Cloudflare (จำเป็นที่สุด: ไม่มีตัวนี้ = อัพอะไรไม่ได้เลย)
เลือกได้ 1 ใน 2 ทาง:

**ทาง A (แนะนำ): เชิญเป็นสมาชิกบัญชี Cloudflare**
- เจ้าของบัญชีเข้า dash.cloudflare.com → Manage Account → Members → Invite → ใส่อีเมลอีกคน
- Role แนะนำ: **Administrator** หรือขั้นต่ำ **Workers Admin** + **Zone: mourncrown.com**
- คนใหม่สร้าง API Token ของตัวเองได้

**ทาง B: สร้าง API Token ให้**
- My Profile → API Tokens → Create Token → Custom
- สิทธิ์ที่ต้องมี:
  - Account → Workers Scripts: **Edit**
  - Account → Workers KV Storage: **Edit**
  - Account → D1: **Edit** (deploy_server รัน schema; อ่านข้อมูลผู้เล่นใช้ SELECT เท่านั้น)
  - Account → Account Settings: **Read**
  - Zone (mourncrown.com) → Workers Routes: **Edit**
  - Zone → Zone: **Read**
- Account Resources: บัญชีนี้ · Zone Resources: mourncrown.com

**ใส่ token ให้ Claude Code (cloud):**
- ตั้งเป็น network secret ของ environment: host `api.cloudflare.com`, header Authorization: Bearer
- สคริปต์ส่ง `Bearer proxy-injected` แล้ว proxy ใส่ของจริงให้
- **ห้ามวาง token ในแชตหรือในโค้ด**

### 4.2 PixelLab (ถ้าจะเจนภาพ)
- network secret: host `api.pixellab.ai` ใส่ API key ของ PixelLab
- เครดิตเหลือ $0.27 · เจนรายเดือนใช้ไป 0 จาก 2,000 (Tier 1)

### 4.3 GitHub (เมื่อปลดล็อกแล้ว)
- เจ้าของ repo เพิ่มคนใหม่ที่ Settings → Collaborators หรือโอน repo
- ผูก GitHub กับ Claude ที่ claude.ai → Settings → Connectors
- แล้ว push bundle ขึ้นไป ดูข้อ 8

### 4.4 Google Login (ส่วนใหญ่ไม่ต้องทำ)
- Google Cloud Console → Credentials → OAuth client (id อยู่ใน `server/cf.json` → googleClientId)
- origin ที่ใส่ไว้แล้ว: https://mourncrown.com, https://www.mourncrown.com (+ ของเก่า)
- ต้องแก้ตรงนี้เฉพาะถ้าเปลี่ยนโดเมน

### 4.5 แอดมินในเกม
- บัญชีแอดมินกำหนดใน `server/cf.json` → `admins` และ secret `ADMINS` ของ Worker
- ถ้าจะให้คนใหม่เป็นแอดมินในเกมด้วย ให้เพิ่ม id ผู้เล่นของเขา

## 5. โครงสร้างโค้ด (ไฟล์สำคัญ)

| เรื่อง | ไฟล์ |
|---|---|
| เกมหลัก (แผนที่, AUTO, สกิล) | `src/scenes/TopDownScene.ts` |
| การต่อสู้ (ดาเมจ, มอน, สกิลติดตัวทำงาน) | `src/world/tdCombat.ts` |
| ค่าพลัง / ดาเมจ / เลเวล / แต้มสกิล | `src/systems/stats.ts` |
| สกิลติดตัว (เดิม 16 + ประจำร่าง 16) | `src/systems/passives.ts` |
| หน้าต่าง UI ทั้งหมด | `src/ui/panels.ts` |
| กติกาที่เซิร์ฟตัดสิน (ของมีค่า) | `src/server/handlers.ts` |
| เซิร์ฟ Worker (ห้อง, ผู้เล่น, ตลาด, หลังบ้าน) | `server/worker.ts` |
| คำแปลอังกฤษ (ข้อความไทยใหม่ต้องเพิ่ม) | `src/core/i18n.ts` (ถ้าลืม `tests/i18n.test.ts` จะล้ม) |
| ข่าวในเกม (popup) | `src/core/changelog.ts` |
| ด่าน / ปรับความยากมอน | `src/world/stages.ts` (`scaleStats`) |
| ตีบวก / ไอเท็ม | `src/data/items.ts` |
| เซฟตัวละคร / ตัวละครสำรอง | `src/systems/chars.ts` (CHAR_KEYS) |

- ระบบ: มอนธรรมดาเล่นในเครื่องผู้เล่น (`SOLO_MONSTERS`) ห้อง Room DO ดูแลบอสเร่ร่อน / บุกหมู่บ้าน
- ตัวละครอยู่ที่ Player DO (เซิร์ฟเป็นเจ้าของข้อมูลจริง) ค่าที่เครื่องผู้เล่นแก้ได้มีแค่ `CLIENT_KEYS` ใน worker.ts

## 6. สถานะล่าสุด (29 พ.ย.) อัพแล้วทั้งหมด

- **สกิลติดตัวประจำร่าง 16 อัน** (4 สาย × ร่าง 2-5)
  - ปลดด้วยทอง 500 / 1,000 / 1,500 / 2,000 แล้วอัป 10 ขั้นด้วยแต้มสกิล (22 แต้ม/อัน)
  - มีคำเด้งบอกตอนทำงาน
  - ปุ่มปลด / อัปรอเซิร์ฟยืนยันก่อนขึ้นผล (แก้บัคที่ KXZ แจ้ง)
- **แต้มสกิล:** เลเวลละ 2 แต้ม (ให้ย้อนหลังแล้ว) + ถึง Lv100 ได้อีก 5 แต้ม พอให้อัปครบทุกอย่างตอน Lv100 · มีรีเซ็ตฟรี 1 ครั้ง
- **ค่าตัน:**
  - คริเกิน 75% กลายเป็นดาเมจคริ
  - ความเร็วโจมตีเกินเพดาน (3.33 ครั้ง/วิ) กลายเป็นความแรงตีธรรมดา
  - หน้าสถานะขึ้นคำว่า "ตัน"
- **ตีบวกถูกลง** อัตราเพิ่มราคาต่อขั้น 1.65 → 1.5
- **AUTO:**
  - เกาะบอสประจำแมพ
  - หลบวงแดงและถอยแบบเดินวนรอบบอส ไม่ถอยเข้าป่า
- **เอฟเฟกต์และเสียงสกิลคนอื่น** เห็นและได้ยินตอนมีบอสเร่ร่อนในแมพ
- **บัคเงินขายของในตลาดหาย (แก้แล้ว + ชดเชยแล้ว):**
  - สาเหตุ: เซิร์ฟติ๊ก "จ่ายแล้ว" ก่อนเซฟเงิน ถ้ารีสตาร์ทตรงกลาง เงินหาย
  - ชดเชยผ่านรายการ `COMP` ใน worker.ts (ส่งจดหมายครั้งเดียวตอนเข้าเกม จำใน `compGot`)
  - hyaii ได้ 2 ก้อน (1,357,401 + 647,343)
  - อีก 13 คนในกลุ่มที่แน่ใจ รวม 1,069,672
  - กลุ่มไม่แน่ใจ 12 คนยังไม่ได้ให้ รอเจ้าตัวแจ้ง
- **ความลับ (ห้ามบอกผู้เล่น ห้ามขึ้นข่าว):**
  - เซ็ตนำโชคทุก 3 วัน
  - อัตราดรอป / ตัวเลขลับ
  - การปรับสมดุลมอนทั้งเกม (ยังไม่ได้ทำ ต้องวิเคราะห์แล้วรายงานก่อน)

## 7. กฎของผู้กำกับ (ต้องทำตามทุกครั้ง)

- ตอบภาษาไทย สั้น ตรง คนไม่เขียนโค้ดอ่านเข้าใจ
- **บอกความเสี่ยงทุกครั้ง** และบอกยอด PixelLab ทุกคำตอบ
- ข้อความสำหรับ Discord ใส่ใน code block
- **อัพเฉพาะเมื่อผู้กำกับพิมพ์ "อัพ" / "อัพเลย" / "อัพทั้งหมด"** ถ้าไม่ได้สั่งให้ commit ไว้ก่อน (`[skip ci]`)
- เจอบัคแก้ทันที แต่ของใหม่หรือวิธีใหม่ต้องรายงานก่อนทำ
- คุยก่อนเจนภาพ PixelLab ทุกครั้ง: เจนตัวอย่าง 1 รูปก่อน (ดู `.claude/skills/pixellab-art`)
- ของมีค่าเซิร์ฟต้องเป็นคนตัดสิน · ระบบกันโกงห้ามกระทบผู้เล่นปกติ
- D1 ใช้อ่านอย่างเดียว (SELECT) ถ้าจะแก้ข้อมูลผู้เล่น ทำผ่านโค้ดเซิร์ฟ เช่นรายการ `COMP`
- ข้อความไทยใหม่ทุกข้อความต้องมีคำแปลใน `src/core/i18n.ts`
- ห้ามใส่ token หรือ key ในแชตหรือโค้ด · ห้ามเปิดเผยข้อมูลส่วนตัวผู้เล่นหรือผู้กำกับ
- ทำงานเสร็จ: สรุปไทยแบบเข้าใจง่าย + อัปเดต `HANDOFF.md` ข้อ 0

## 8. งานค้าง / สิ่งที่ต้องทำต่อ

1. **เมื่อ GitHub ปลดล็อก:**
   - push branch (bundle)
   - แก้ `public/move.js` ให้ pages.dev ส่งคนไป mourncrown.com
   - พิจารณาเอาฟังก์ชัน `oldSite` ใน worker.ts ออก
2. **ปรับสมดุลมอนทั้งเกม (ลับ):**
   - มีข้อมูลผู้เล่นจริงแล้ว เริ่มจากเทียบค่าพลังผู้เล่นกับมอนแต่ละแมพ
   - รายงานก่อนแก้
   - ผู้กำกับต้องการแบบ "ไม่ง่ายเกิน ไม่ยากเกิน เลเวลขึ้นไม่ไว"
3. **ตัดสินแล้วยังไม่ได้ทำ / รอผู้กำกับเลือก:**
   - แท็บ 🌟 ร่าง ให้โชว์เฉพาะที่ปลดได้ + อันถัดไป
   - หลบหลีกอาจเบาไป
   - เพดานชั้นหอคอยตามเลเวล
   - ระบบรายชื่อปาร์ตี้
4. **ปัญหาที่รู้แล้ว:** `passive` ไม่อยู่ใน CHAR_KEYS แปลว่าตัวละครสายเดียวกันในบัญชีเดียวกันใช้เลเวลสกิลติดตัวร่วมกัน
5. **ผู้เล่นกลุ่มไม่แน่ใจเรื่องเงินตลาด:** StormWizard, ability, Methee, lizumS ฯลฯ ถ้ามาแจ้ง ให้เช็คด้วยวิธี "ทองในเซฟ − ผลรวมตาราง econ ทุกวัน" (ดู HANDOFF ข้อ 0)
