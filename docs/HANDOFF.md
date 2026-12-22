# ส่งต่องาน Life City (สำหรับ Claude บัญชีอื่นที่มาทำต่อ)

อ่านไฟล์นี้ให้จบก่อนแก้อะไร ทุกข้อในหัวข้อ "กฎ" มาจากเจ้าของเกมโดยตรง ต้องทำตามทุกครั้ง
ไฟล์นี้อัปเดตล่าสุด 21 ธ.ค. 2026 (ตรงกับ commit ที่เพิ่มไฟล์นี้) ถ้าทำงานต่อ ให้แก้ไฟล์นี้ให้ตรงกับของจริงด้วย

## 1. เกมนี้คืออะไร อยู่ที่ไหน

- **Life City** เกมโซเชียลออนไลน์ภาพพิกเซลมุมข้าง (โรลเพลย์ แฟชั่น แชท ฟาร์ม ตกปลา) Godot 4.3 / GDScript ส่งออกเป็นเว็บ
- เกมจริง: https://lifecityth.com (มีอีกที่ https://citylife.egowenit.workers.dev ซึ่งส่งต่อไปโดเมนหลัก)
- หลังบ้าน (ทีมงาน, ติดตั้งเป็นแอปได้): https://lifecityth.com/admin/
- เซิร์ฟเวอร์: Cloudflare Worker ชื่อ `citylife` + D1 `citylife` + KV `citylife-web` + Durable Object `Zone` (ห้องออนไลน์ของแต่ละโซน)
- กำหนดการ:
  - CBT (ทดสอบปิด, whitelist 100 คน): 25-30 ธ.ค. 2026 เปิด 25 ธ.ค. 00:00 เวลาไทย (`CBT_OPEN` ใน `server/worker.js`)
  - OBT (ทดสอบเปิด): 1 ม.ค. 2027 ร้านหวยเปิดวันนี้ (`Game.OPENS` ใน `scripts/game.gd` และ `opens` ใน `server/econ_data.js`)
  - หมู่บ้าน/บ้าน และระบบแต่งงาน: ปลาย ม.ค. 2027 (ยังไม่ได้ทำ)

## 2. ก่อนเริ่มทำงานทุกครั้ง (กันทับงานกัน กันทำซ้ำ)

1. งานทั้งหมดอยู่ใน branch **`claude/pixellab-mcp-setup-kje729`** ส่วน `main` ยังเป็น commit แรก ห้ามเริ่มจาก main
   ```
   git fetch origin claude/pixellab-mcp-setup-kje729
   git checkout -B claude/pixellab-mcp-setup-kje729 FETCH_HEAD   # หรือ merge เข้า branch ของ session ตัวเอง
   git log --oneline | head -20                                   # ดูว่าล่าสุดทำอะไรไปแล้ว
   ```
   ถ้า session ได้ branch ชื่ออื่นมา ให้สร้างจาก FETCH_HEAD ข้างบน ห้ามสร้างจาก main และบอกเจ้าของว่าใช้ branch ไหน
2. ดูว่าเกมบนเว็บตอนนี้ deploy จาก commit ไหน แล้วเทียบกับ branch:
   ```
   curl -s https://lifecityth.com/version.json          # {"v": "<commit>-<เวลา>"}
   git merge-base --is-ancestor <commit> HEAD && echo ok
   ```
   ถ้าไม่ ok แปลว่ามีคนอื่น deploy งานที่ branch นี้ไม่มี ให้หางานนั้นมา merge ก่อน `tools/deploy_cbt.py` เช็กข้อนี้เองด้วย
   และจะไม่ยอม deploy ถ้าไม่ผ่าน หรือมีไฟล์ใน server/ scripts/ scenes/ assets/ ที่ยังไม่ commit (`--force` ข้ามได้ ใช้เมื่อแน่ใจเท่านั้น)
3. อ่าน `assets/generation_log.md` ก่อนเจนภาพใหม่ทุกครั้ง ภาพที่ต้องการอาจมีอยู่แล้ว (ห้ามเจนซ้ำ เปลืองเครดิต)
4. ห้ามทำงานพร้อมกันสอง session บน branch เดียวกัน ถ้าเจ้าของเปิดหลายบัญชี ให้ถามก่อนว่าบัญชีไหนทำอะไร

## 3. กฎจากเจ้าของ (ทำตามทุกข้อ)

**การคุย**
- ตอบเจ้าของเป็น **ภาษาไทยเสมอ** รวมถึงข้อความสั้นๆ ระหว่างทำงาน
- ห้ามพูดถึงหรือใช้ชื่อเกมเก่าของเจ้าของ (ชื่อ repo และ Thunder app ของเจ้าของเป็นชื่อเกมเก่า: เรียกว่า "แอป/สาขาของเกมเก่า" พอ)
- เจ้าของสั่งไว้ว่าให้ทำจนจบโดยไม่ต้องรออนุมัติ ("ไม่ต้องรออนุมัติ ทำให้จบ", "ไล่บัคต่อ ทำให้จบไม่ต้องถาม")
  แต่ยกเว้นเรื่องในหัวข้อ "ความปลอดภัย" ด้านล่าง ที่ต้องรอเจ้าของสั่งเอง
- "เสจแล้วอัพ" = ทำเสร็จแล้ว commit, deploy, push
- อย่าส่งงานที่มีปัญหาโดยไม่บอก บอกเสมอว่าทดสอบบนอะไรจริง และอะไรทดสอบไม่ได้ (เช่น iPhone จริง แอปธนาคารจริง)

**ภาพ**
- ภาพในเกมต้อง **เจนด้วย PixelLab เท่านั้น ห้ามวาดด้วยโค้ด** ที่ทำได้: StyleBox ของ UI, NinePatch จากภาพที่เจนแล้ว, CSS จัดหน้า,
  ตัด/ย้อมสี/ซ้อนพิกเซลของภาพที่เจนแล้ว ภาพโปรโมท = ภาพหน้าจอเกมจริง + HTML จัดหน้า QR code ที่ใช้จ่ายเงินเป็นข้อมูล ไม่ใช่ภาพ
- ห้ามเลียนแบบหรือใช้ชื่อ/ภาพของเกมอื่น
- ไม่ต้องมีธงที่ด่าน ตม.
- ฉาก: 2D หน้าตรงแบน ฐาน 640x360, ตัวละคร chibi 48x64, filter แบบ nearest
- ดูภาพที่เจนมาทุกครั้งก่อนใช้ จด `assets/generation_log.md` และ `assets/manifest.json` ทุกชิ้น
- ห้ามใช้ emoji ในข้อความในเกม (ฟอนต์ไม่มี)

**ทุกแพลตฟอร์ม** (skill `citylife-all-platforms` ใน `.claude/skills/` อ่านก่อนแก้ UI/อินพุต/หน้าเว็บ)
- iPhone (Safari), Android (Chrome), PC (Windows ก่อน, Edge ที่สเกล 125%/150%)
- ScrollContainer ทุกตัว `scroll_deadzone = 14`, ไม่มีอะไรที่ต้อง hover, ปุ่มสูง 32 px ขึ้นไป, แนวตั้งและแนวนอน,
  จัดหน้าใหม่ตอน `size_changed` ด้วย `CONNECT_DEFERRED`, iPhone ไม่มี fullscreen API
- เช็ก Playwright: 412x860 แตะจริง, หมุนเป็น 860x412, 915x330, 1280x720, UA Edge ที่ 1.25 และ 1.5

**กันโกง**
- อะไรที่มีค่า (เงิน โกลด์ ของ ชุด เวลา ผลผลิต) **เซิร์ฟเวอร์ต้องจัดการเองทั้งหมด** ผู้เล่นส่งได้แค่ "อยากทำอะไร"
  (`server/econ.js` คือกติกาที่เซิร์ฟเวอร์ใช้ ตัวเกมคำนวณแค่ให้เห็นทันที แล้วเชื่อค่าที่เซิร์ฟเวอร์ส่งกลับ)
- เพิ่มระบบใหม่ที่มีค่า: ใส่ใน econ.js + ข้อมูลใน `econ_data.js` (สร้างจากเกมด้วย `tests/econexport.tscn` ห้ามแก้มือ) + เทสใน `tools/econtest.mjs`

## 4. ความปลอดภัย (ห้ามพลาด)

- **Cloudflare**: แตะได้แค่ของเกมนี้ = worker `citylife`, D1 `citylife` (id 64d39e08-4bf1-4b7c-b643-a4944dff9ed2),
  KV `citylife-web` (id 712a67d57a564cc8bd3519215830fcd2), zone `lifecityth.com` (account 2a23c3f4cabf7dee140f122ac5876004)
  **ทุกอย่างที่ไม่ได้ขึ้นต้นด้วย `citylife` ในบัญชีนี้เป็นของเกมอื่น ห้ามแก้ ห้ามลบ ห้าม deploy ทับ** (รวม worker/D1 ที่ขึ้นต้น `sfc-`)
  ห้ามลบเกมเก่า ถ้าเจ้าของสั่งลบอะไร ส่ง backup ให้ก่อน
- **อีเมลผู้ใช้เป็นข้อมูลส่วนตัว**: ห้ามมีอีเมลในโค้ด ห้ามส่งไปบริการภายนอก
  - อีเมล dev เก็บเป็น SHA-256 ของ `"citylife-dev:" + email` (`DEV_EMAIL_HASHES` ใน worker.js)
  - เชิญเข้า whitelist เก็บเป็น SHA-256 ของ `"citylife-wl:" + email`, คนสมัครเก็บแค่อีเมลแบบปิดบางส่วน
  - repo นี้เป็น **public** ทุกคนอ่านได้ ห้าม commit ความลับใดๆ
- **API key**: ห้ามขอ key ในแชท key ต้องใส่ใน network secret ของ environment (ดูหัวข้อ 5) หรือในหลังบ้าน
  - Thunder key (ตรวจสลิป) เจ้าของใส่เองในหลังบ้าน เซิร์ฟเวอร์ไม่ส่ง key กลับไปที่ browser (ส่งแค่ 4 ตัวท้าย)
  - ค่า `settings` k='thunder' ใน D1 จริงคือ key ของเจ้าของ **ห้ามอ่าน ห้ามแก้**
  - ห้ามพิมพ์ key ที่เห็นในภาพหน้าจอของเจ้าของซ้ำ ไม่ว่าที่ไหน
  - Google client secret ไม่ใช้และไม่เก็บ (client id เป็นค่าสาธารณะ อยู่ใน `tools/deploy_cbt.py`)
- **ข้อมูลบนเซิร์ฟเวอร์จริง** (D1 production): แก้เมื่อเจ้าของสั่งเท่านั้น backup ก่อนทุกครั้ง แก้แบบมีเงื่อนไข
  (UPDATE ... WHERE ค่าเดิมตรงกับ backup) และใส่บรรทัดบันทึกในข่าว/ล็อก อ่านเพื่อตรวจได้ (SELECT)
- **ห้ามอนุมัติคนสมัคร CBT บนเซิร์ฟเวอร์จริง** เป็นงานของเจ้าของ (มีปุ่ม "อนุมัติทั้งหมด" ในหลังบ้าน)
- ห้ามปิดการตรวจ TLS ตรวจเว็บจริงด้วย curl ไม่ใช่ Playwright WebSocket ผ่าน proxy ของ sandbox ไม่ได้: บอกเจ้าของ ไม่ต้องหาทางอ้อม
- ห้ามใส่ชื่อรุ่นโมเดลใน commit/โค้ด

## 5. เตรียมเครื่อง (environment ของบัญชีใหม่)

ให้เจ้าของตั้งใน environment ของ Claude Code (Settings ของ environment ไม่ใช่ในแชท):
1. **GitHub**: เชื่อม GitHub บัญชีที่มี repo นี้ และติดตั้ง Claude GitHub App ให้ repo นี้
2. **Network secret** (ใส่ใน environment ไม่ใช่แชท):
   - `api.cloudflare.com`: Cloudflare API token ที่มีสิทธิ์ Workers Scripts, D1, Workers KV Storage แบบ Edit ใน account ข้างบน
     (ถ้าสร้าง token ใหม่ ให้จำกัดสิทธิ์เท่าที่จำเป็น) ไม่ต้องตั้ง `CF_API_TOKEN` เพราะ proxy ใส่ header ให้
   - `api.pixellab.ai`: PixelLab API key (ใช้เจนภาพ)
3. **Network hosts** ที่ต้องเข้าได้: api.cloudflare.com, api.pixellab.ai, lifecityth.com, citylife.egowenit.workers.dev, github.com
   และ registry ของ npm (ปกติเปิดอยู่แล้ว)
4. ติดตั้งในเครื่อง (ทำในแต่ละ session ใหม่ หรือใส่ใน setup script ของ environment):
   ```
   # Godot 4.3-stable linux + export templates (จาก GitHub releases ของ godotengine)
   mkdir -p $HOME/godot && cd $HOME/godot
   curl -LO https://github.com/godotengine/godot/releases/download/4.3-stable/Godot_v4.3-stable_linux.x86_64.zip
   curl -LO https://github.com/godotengine/godot/releases/download/4.3-stable/Godot_v4.3-stable_export_templates.tpz
   unzip -o Godot_v4.3-stable_linux.x86_64.zip
   mkdir -p $HOME/.local/share/godot/export_templates/4.3.stable
   unzip -o Godot_v4.3-stable_export_templates.tpz -d /tmp/tpl && cp /tmp/tpl/templates/* $HOME/.local/share/godot/export_templates/4.3.stable/
   export G=$HOME/godot/Godot_v4.3-stable_linux.x86_64
   # node modules สำหรับเทส (นอก repo)
   mkdir -p $HOME/nodemods && cd $HOME/nodemods && npm install ws jsqr
   export WS_MODULE=$HOME/nodemods/node_modules/ws/wrapper.mjs
   ```
   ต้องมี `xvfb-run` (apt install xvfb ถ้าไม่มี) Playwright + Chromium มีมาให้แล้วในเครื่อง cloud ห้ามติดตั้งซ้ำ
   ครั้งแรกที่เปิดโปรเจกต์ ให้ import ก่อน: `$G --headless --path . --import` (สร้าง .godot/)
5. ทดสอบว่าเข้าได้: `curl -s https://lifecityth.com/api/health` ต้องได้ `{"ok":true,"game":"citylife",...}`
   (ถ้า proxy ตอบ 403 "Host not in allowlist" = environment นี้ยังไม่อนุญาต lifecityth.com ให้ขอเพิ่ม host ผ่านเครื่องมือ environment
   ระหว่างนั้นอ่านเวอร์ชันบนเว็บจาก KV แทนได้:
   `curl -s "https://api.cloudflare.com/client/v4/accounts/2a23c3f4cabf7dee140f122ac5876004/storage/kv/namespaces/712a67d57a564cc8bd3519215830fcd2/values/version.json" -H "Authorization: Bearer x"`)
   และอ่าน D1 ได้:
   ```
   curl -s -X POST "https://api.cloudflare.com/client/v4/accounts/2a23c3f4cabf7dee140f122ac5876004/d1/database/64d39e08-4bf1-4b7c-b643-a4944dff9ed2/query" \
     -H "Content-Type: application/json" -H "Authorization: Bearer x" --data '{"sql":"SELECT COUNT(*) AS n FROM accounts"}'
   ```
   (`Bearer x` เป็นค่าหลอก proxy ใส่ token จริงให้เอง)

## 6. คำสั่งที่ใช้ประจำ

```
# เทสเกมทีละอัน (offline)
timeout 300 xvfb-run -a -s "-screen 0 1280x1280x24" $G --path . --rendering-driver opengl3 res://tests/goldcheck.tscn

# เทสเซิร์ฟเวอร์ (เร็ว)
for t in econtest wltest socialtest statictest apptest reporttest thundertest topuptest obtwipetest gifttest; do node --no-warnings tools/$t.mjs || echo "FAIL $t"; done
# topuptest อ่าน QR กลับด้วย jsQR ถ้าตั้ง JSQR=$HOME/nodemods/node_modules/jsqr/dist/jsQR.js

# เทสทั้งหมด (~25 นาที, ก่อน deploy ทุกครั้งที่แก้เกมหรือเซิร์ฟเวอร์) ระหว่างรันห้ามแก้ไฟล์ใน repo
GODOT=$G WS_MODULE=$WS_MODULE OUT=/tmp/citylife-tests tools/testall.sh       # tools/testall.sh quick = ข้ามอันช้า
# ถ้าแก้ข้อมูลของ/ราคาในเกม ให้รัน tests/econexport.tscn เพื่อสร้าง server/econ_data.js ใหม่ (testall เช็กว่าตรงกัน)

# ส่งออกเว็บ (เครื่องใหม่ต้อง mkdir -p build/cbt ก่อน)
$G --headless --path . --export-release "Web" build/cbt/index.html

# เทสหน้าเว็บจริงใน Chromium (หลัง export)
WS_MODULE=$WS_MODULE tools/webtests.sh
# หน้าต่างเติมโกลด์ (QR, บันทึกรูป, ส่งสลิป) แบบมือถือแตะจริง / แนวนอน / PC / Edge 150%:
node tools/web/fakethunder.mjs &                                          # ตัวแทน Thunder (พอร์ต 8796)
env WS_MODULE=$WS_MODULE ADMIN=1 LINKED=1 STATIC=build/cbt THUNDER_BASE=http://127.0.0.1:8796/v2 node --no-warnings tools/localserver.mjs 8800 &
NODE_PATH=$(npm root -g):$HOME/nodemods/node_modules node tools/web/gamecheck.js tools/web/steps/topup_phone.json   # GAMECHECK PASS
#   เซิร์ฟเวอร์ใหม่ทุกครั้งต่อไฟล์ steps (topup_landscape / topup_desktop / topup_edge150)
# หลังบ้าน: เซิร์ฟเวอร์ใหม่ (ไม่ต้อง STATIC) แล้ว node tools/web/admincheck.js http://127.0.0.1:8790              # TUCHECK PASS

# เซิร์ฟเวอร์ในเครื่อง (SQLite ในหน่วยความจำ, บัญชี 1 "Tester" token = 'c' x 64)
env WS_MODULE=$WS_MODULE ADMIN=1 [LINKED=1] [STATIC=build/cbt] [GATE_OFF=1] node --no-warnings tools/localserver.mjs 8790
#   MAINT=<นาที> | MAINT=0 | MAINT=obt : เปิดมาแบบปิดเซิร์ฟ (ดูป้าย) นาน x นาที / จนกว่าจะกดเปิด / ถึง OBT (ใส่ ADMIN=1 แล้ว Tester ยังเข้าได้)

# deploy (commit ก่อนเสมอ: เวอร์ชันบนเว็บ = commit + เวลา)
git add -A && git commit -m "..."      # ต่อท้าย commit ด้วย Co-Authored-By ตามที่ session กำหนด
python3 tools/deploy_cbt.py build/cbt  # ทั้งเกม + เซิร์ฟเวอร์ + หลังบ้าน
python3 tools/deploy_cbt.py --worker-only   # แก้แค่ server/worker.js / econ.js
for i in 1 2 3 4; do git push -u origin claude/pixellab-mcp-setup-kje729 && break; sleep $((2**i)); done

# ตรวจเว็บจริงหลัง deploy (curl เท่านั้น)
curl -s https://lifecityth.com/version.json
curl -s -o /dev/null -w "%{http_code}\n" https://lifecityth.com/ https://lifecityth.com/admin/ https://lifecityth.com/api/clothes
```

ข้อควรรู้:
- `server/schema.sql` ถูกแยกด้วย `;` ตอน deploy: ห้ามมี `;` ในคอมเมนต์ ใช้ `CREATE TABLE IF NOT EXISTS` / ALTER ที่รันซ้ำได้
- บรรทัด ALSA `ERR_CANT_OPEN` ในล็อก Godot เป็นเรื่องปกติของเครื่องไม่มีการ์ดเสียง (testall ไม่นับ)
- deploy ใส่ `server/web_head.html` เข้าไปใน `<head>` ของ index.html (สคริปต์ล็อกอิน, บันทึกรูป, ติดตั้งแอป, OG)
- เกมที่เปิดค้างอยู่จะรู้เองว่ามีเวอร์ชันใหม่จาก `/version.json`
- โฟลเดอร์ `build/` ไม่ถูกแพ็กเข้า index.pck (`exclude_filter` ใน export_presets.cfg มี `build/*`, tests/loadall เช็ก)
  Godot ยังสร้างไฟล์ `.import` ใน build/cbt ได้ แต่ deploy ข้ามไฟล์พวกนี้

## 7. แผนผังโค้ด

| ไฟล์ | หน้าที่ |
|---|---|
| `scripts/game.gd` (autoload Game) | กติกาและข้อมูลทั้งหมดฝั่งเกม: ของ ราคา ฟาร์ม ปลา อาหาร หวย กรง `OPENS` (วันเปิดของระบบ) |
| `scripts/main.gd` | โซน NPC กล้อง การต่อย ตกปลา ฟาร์มในฉาก เดินข้ามแมพ |
| `scripts/hud.gd` | UI และหน้าต่างทั้งหมด (ร้าน กระเป๋า แผนที่ เพื่อน อีโมต แจ้งปัญหา เติมโกลด์ ฯลฯ) ไฟล์ใหญ่สุด |
| `scripts/net.gd` | คุยกับเซิร์ฟเวอร์ (HTTP + WebSocket ของโซน) |
| `scripts/web_input.gd` | ส่วนที่ใช้ JS ของหน้าเว็บ (ช่องพิมพ์, เลือกไฟล์, บันทึกรูป, เต็มจอ) |
| `scripts/avatar.gd`, `catalog.gd`, `sfx.gd` | ตัวละครซ้อนเลเยอร์, รายการชุดจาก `assets/manifest.json`, เสียง |
| `server/worker.js` | เซิร์ฟเวอร์: ล็อกอิน Google/guest, whitelist CBT, `/api/act` (ทุกการกระทำที่มีค่า), เพื่อน/แชท, แฟชั่น, แจ้งปัญหา, เติมโกลด์ (QR พร้อมเพย์ + ตรวจสลิป Thunder), หลังบ้าน `/api/admin/*`, ห้องโซน (Durable Object `Zone`) |
| `server/econ.js` | กติกาเศรษฐกิจที่เซิร์ฟเวอร์ใช้ (กันโกง) |
| `server/econ_data.js` | ข้อมูลของ/ราคา สร้างจากเกม (`tests/econexport.tscn`) ห้ามแก้มือ |
| `server/qrcode.js` | qrcode-generator 2.0.4 (MIT) สำหรับ QR พร้อมเพย์ |
| `server/schema.sql` | ตาราง D1 |
| `server/web_head.html`, `server/web/` | ส่วนหัวหน้าเว็บเกม, ภาพตอนโหลด, manifest, service worker, หน้า offline |
| `server/admin/` | หลังบ้าน (index.html, admin.js, admin.css) |
| `tools/deploy_cbt.py` | deploy (มีตัวกันทับงาน) |
| `tools/localserver.mjs` | worker เดียวกันรันในเครื่อง (SQLite) สำหรับเทส |
| `tools/testall.sh`, `tools/webtests.sh`, `tools/web/*` | ชุดเทส |
| `tests/*.tscn` | เทสแต่ละระบบในเกม (มีภาพหน้าจอ) |
| `docs/game_design.md` | กติกาทุกระบบ (อัปเดตเมื่อเพิ่ม/แก้ระบบ) |
| `assets/generation_log.md`, `assets/manifest.json` | บันทึกภาพที่เจนทุกชิ้น และรายการ asset |
| `promo/` , `tools/promo/`, `tools/og/` | ภาพโปรโมท (จากหน้าจอจริง), roadmap, แคปชั่น, ภาพแชร์ลิงก์ |

## 8. ที่ทำเสร็จแล้ว (อย่าทำซ้ำ)

- เกมหลัก: 9 โซนเดินข้ามขอบจอได้ แท็กซี่ รถเมล์ แผนที่บอกคนในโซน จอยสติ๊กลอย หน้าเริ่ม (เลือกแนวจอ ซูม ขนาด UI/ฟอนต์ เสียง) ปุ่มเต็มจอ
- ตัวละคร: แต่งตัว เปลี่ยนเพศ ชื่อ สีผม ร้านเสื้อผ้า ร้านทำผม บูติก VIP บัตรประชาชน (แตะตัวเอง)
- ชีวิต: ความหิว ความโมโห อาหาร โรงพยาบาล การต่อย กรง (บริการสังคม / ประกันตัว) อีโมต (หน้าต่างกลางจอ)
- กิจกรรม: ฟาร์มพืช/สัตว์ ตกปลา (เบ็ดใหม่) O-X ธนาคาร/ATM หวย (เปิด 1 ม.ค.)
- เหมืองแร่ (เปิด 1 ม.ค.): โซนใหม่ซ้ายสุดต่อจากด่าน ตม. ร้านอุปกรณ์เหมือง เซิร์ฟเวอร์สุ่มหิน/แร่และคุมจังหวะทุบ
  ปากอุโมงค์ 2 จุด (ลูกศร + ป้าย) เดินขึ้นไปแล้ววาปเข้า "ถ้ำเหมือง" (`mine_cave` โซนที่ใช้ร่วมกัน ไม่อยู่ในแผนที่) หิน 6 ก้อนบนพื้นถ้ำ
  เดิน/แตะไปทุบด้วยท่าเหวี่ยงอีเต้อ (`characters_base_<เพศ>_mine_west.png` + `<ชิ้น>_mine_west.png` จาก `tools/mine_pose.py`)
  ออกทางปลายซ้าย เทส: `tests/minecheck.tscn` (offline) และ `tests/obtonline.tscn` (ถ้ำบนเซิร์ฟเวอร์)
- ทุกท่า ทุกชุด (22 ธ.ค. เจ้าของสั่ง "ทุกท่า ทุกกิจกรรม ต้องเป๊ะ"): เสื้อผ้าทุกชิ้นมีเฟรมครบทุกท่า (ยืน เดิน โบกมือ นั่ง
  เหวี่ยงอีเต้อ, ชิ้นที่ใส่บนเกาะได้มีโต้คลื่น/ดื่ม) ตอนยกอีเต้อเหนือหัว แขนกับด้ามอยู่หน้าผม/หมวก/แว่น (`tools/pose_front.py`
  ลบพิกเซลผม/หมวกตรงที่แขนบัง ไม่วาดอะไรเพิ่ม รันใหม่ทุกครั้งหลัง `tools/mine_pose.py`)
  ชิ้นใหม่ทุกชิ้นต้องใส่ครบทุกท่าก่อนขาย เทส `tests/everypose.tscn` (ไม่ผ่านถ้าขาดท่า เฟรมไม่ครบ หรือผมบังแขน)
- ตลาดหุ้น (เปิด 1 ม.ค.): แท็บ "หุ้น" ในธนาคาร 6 บริษัท ราคากลางทั้งเมืองเก็บใน D1 `settings` k='stocks' ขยับทุก 5 นาที มีข่าว
  ซื้อขายเฉพาะราคาที่เห็น ค่าธรรมเนียม 1% อย่างน้อย 1 เหรียญ (ทีมงาน/dev เห็นและลองได้ก่อนวันเปิด ทั้งเหมืองและหุ้น)
  เทส: `tools/econtest.mjs` (กติกา + บอตเทรดต้องไม่รวย), `tests/minecheck.tscn`, `tests/obtonline.tscn` (ออนไลน์), `tests/roadmapcheck.tscn`
- ท่าเรือ + เกาะกลางทะเล (เปิด 1 ม.ค. ทีมงานลองได้ก่อน): ท่าเรือบนถนนระหว่างเขตตกปลากับใจกลางเมือง (แท็กซี่ 90)
  ร้านชุดว่ายน้ำ (ขายที่นี่ที่เดียว ชาย/หญิงละ 4 ชิ้น 2 สี) เรือไปเกาะ 60 เหรียญ ต้องใส่เสื้อ+ท่อนล่างชุดว่ายน้ำ (เซิร์ฟเวอร์เช็ก `swimOk`)
  เกาะ (`island` ไปได้ทางเรือเท่านั้น โซนรับเฉพาะ `s.island`): เท้าเปล่า ตู้เสื้อผ้าเปลี่ยนได้แค่ชุดว่ายน้ำ บาร์ชายหาด 2 ร้าน (5 เครื่องดื่ม)
  เตียงอาบแดด โต้คลื่น (ท่าใหม่ + กระดาน) ตกปลาทะเล (`fish_sea`) เรือกลับฟรี รีโหลดบนเกาะเปิดที่เกาะ กรงพาออกจากเกาะ
  ท่าใหม่: `<ชิ้น>_surf_west.png` / `_drink_south.png` จาก `tools/island_pose.py` ภาพ: `tools/build_island_art.py`
  เทส: `tests/islandcheck.tscn` (offline ครบทุกอย่าง), `tools/econtest.mjs` (กติกา), `tools/obtwipetest.mjs` (ประตูโซนเกาะ)
- สังคม: ออนไลน์หลายคนในโซน แชท เพื่อน (ขอ/ตอบรับ/วาป/แชทส่วนตัว) แฟชั่นรายสัปดาห์ (กดไลก์ ตำแหน่ง) คู่มือมือใหม่
- เซิร์ฟเวอร์คุมเศรษฐกิจทั้งหมด (กันโกง) ล้างตัวค้างจากการเชื่อมต่อที่หลุด บัญชีเดียวสองเครื่อง
- CBT: whitelist 100 คน, หน้าสมัคร, หลังบ้านอนุมัติทีละคน/ทั้งหมด, ระบบที่ยังไม่ถึงวันตาม roadmap ซ่อนไว้
- แจ้งปัญหาแนบรูปได้ หลังบ้านอ่านเต็ม
- ปิดเซิร์ฟ + ล้างข้อมูล CBT (หลังบ้านแท็บ "ปิดเซิร์ฟ / OBT", กติกาใน `docs/game_design.md` หัวข้อ "ปิดเซิร์ฟ และเริ่มใหม่ตอน OBT")
  ปิดเองอัตโนมัติ 31 ธ.ค. 00:00 ถึง 1 ม.ค. 00:00 เวลาไทย ป้าย + นับถอยหลังในหน้าแรกของเกม ทีมงานปิด/เปิดเองได้
  ปุ่มล้างข้อมูลทำได้เฉพาะตอนปิด เก็บโกลด์ บัตร VIP ชุดที่ซื้อด้วยโกลด์ (s.paid บันทึกตั้งแต่ 21 ธ.ค.) สำรองไว้ใน `gstate_cbt` / `bank_log_cbt`
  เทส: `tools/obtwipetest.mjs`
- ติดตั้งเป็นแอปได้ทั้งเกมและหลังบ้าน (Android/Windows มีกล่องติดตั้ง, iPhone บอกขั้นตอน)
- เติมโกลด์: 1 บาท = 1 โกลด์ QR พร้อมเพย์ที่มียอดในตัว (29-999 หรือยอดอื่นถึง 10,000) บันทึกรูป QR ส่งสลิป ตรวจกับ Thunder
  ไม่รีเซ็ตตอน OBT, ชุดเติมเงินขายในบูติกย่าน VIP, เข้าย่าน VIP ต้องมีบัตร VIP 99 โกลด์ตลอดชีพ
- หลังบ้าน: ภาพรวม ผู้เล่น ล็อก แชท ประกาศ whitelist แจ้งปัญหา ฟอร์ม Thunder ฟอร์มบัญชีรับเงิน+QR ตัวอย่าง
  ฟอร์มชุดและราคา (เทียร์ D-SSS / ร้าน / ราคา ต่อชิ้น) รายการเติมเงิน เติม/หักโกลด์ให้ผู้เล่น (ต้องใส่เหตุผล)
- โปรโมท: ภาพระบบ 10 ภาพ roadmap แคปชั่นพร้อมลิงก์สมัคร ภาพแชร์ลิงก์ โลโก้/ภาพโหลดใหม่
- ชุดหรู (21 ธ.ค.): เทียร์ใหม่ SSSS เหนือ SSS ชุดละ 4 ชิ้น (ผม หมวก เสื้อ ปีก) ชาย SSS อัศวินศักดิ์สิทธิ์ / SSSS จอมมาร
  หญิง SSS เทพธิดาจันทรา / SSSS ราชินีแวมไพร์ ขายในบูติก VIP 99-249 โกลด์ ออร่าแบบแสงบางตามขอบตัว (shader `aura_rim`)
  + ประกายเล็ก ปีกและผม/มงกุฎที่เคยขาดใช้กรอบใหญ่ขึ้น (manifest `frame_size`) เทส: `tests/luxurycheck.tscn`
  เครื่องมือนำชุดจาก PixelLab เข้าเกม: `tools/outfit_export.py`, `tools/outfit_install.py`, `tools/outfit_sheet.py`, `tools/outfit_rigid_walk.py`
- ชุด Secret คริสต์มาส (ชาย 3 ชิ้น หญิง 3 ชิ้น ไม่ขาย): เซิร์ฟเวอร์แจกครั้งเดียวให้บัญชีที่สมัคร CBT (applications/whitelist ก่อน OBT)
  ตอนเรียก /api/me /api/state /api/act ไม่หายตอนล้างข้อมูล CBT (`s.gift`) เทส: `tools/gifttest.mjs`
- เงาใต้ตัวละคร (21 ธ.ค.): วงรีจางไล่ระดับใต้เท้าทุกตัว (`Avatar._shadow`, `fx/fx_shadow.png`) ซ่อนตอนสลบ
- กลางวัน/กลางคืน (21 ธ.ค.): ภาพกลางคืนที่เจนทุกโซนนอกอาคาร ไฟ/แสงนวล/แอ่งแสง คนมืดน้อยกว่าถนน (ดู `docs/game_design.md`)
  ต่อภาพกลางคืนจากช่องที่เจน: `tools/night_stitch.py`, ตำแหน่งไฟ/สีพื้น: `tools/night_lights.py` → `assets/night_lights.json`
  เทส: `tests/nightcheck.tscn`

รายละเอียดแต่ละงานดูได้จาก `git log` (ข้อความ commit บอกว่าทำอะไร) และ `docs/game_design.md`

## 9. สถานะบนเซิร์ฟเวอร์จริง (21 ธ.ค. 2026)

- deploy ล่าสุด: ดู `curl -s https://lifecityth.com/version.json` เทียบกับ `git log` (บันทึกตอนเขียน: ทุกท่า ทุกชุด 22 ธ.ค.)
  ก่อนหน้า: `0d0ae987-1797901601` (ท่าเรือ + เกาะ), `29d9f11f-1797898965` (ถ้ำเหมือง), `5f30429b-1797871334` (กลางวัน/กลางคืน), `b658af82-1797868258` (สีผมชุดหรู + ภาพชุดในหลังบ้าน), `056a0ae2-1797866425` (ชุดหรู SSS/SSSS ออร่า ชุดคริสต์มาส เงา),
  `da05d5b3-1797855223` (ปิดเซิร์ฟ 31 ธ.ค. + ปุ่มล้างข้อมูล CBT), `6dd2e404-1797850551` (เหมืองแร่ + ตลาดหุ้น ซ่อนถึง 1 ม.ค.)
  network ของ environment นี้เข้า lifecityth.com ได้แล้ว (เจ้าของอนุมัติ 21 ธ.ค.) curl เช็กเว็บจริงได้ตรงๆ
- CBT gate เปิดอยู่ (ต้องอยู่ใน whitelist หรือเป็น dev) รับสมัครเปิดอยู่ มีคนสมัครรอ 66 คน whitelist ยัง 0 (อนุมัติเป็นงานของเจ้าของ)
  บัญชี 94 บัญชี, dev 3 บัญชี (นับ 21 ธ.ค. ช่วงบ่าย)
- เติมโกลด์: **เปิดแล้ว** (เจ้าของตั้งบัญชีรับเงิน + เปิดระบบเองในหลังบ้าน 21 ธ.ค. 13:46) ยังไม่มีรายการเติมเงินจริง (topups 0) Thunder key ใส่แล้ว
  โควต้าตรวจสลิปเหลือประมาณ 397/400 และใช้ร่วมกับแอปของเกมเก่า (บัญชีรับเงิน KBank ลงทะเบียนใน Thunder แล้ว
  พร้อมเพย์ที่ใส่ต้องผูกกับบัญชี KBank นั้น ไม่งั้นสลิปจะไม่ตรงบัญชี) ยังไม่มีรายการเติมเงินจริง
- ชุดและราคา: settings 'clothes' v=1797908612264 ปรับ 54 ชิ้น ตอนนี้ทุกเทียร์ราคาเข้ากันแล้ว:
  D-B ร้านเหรียญ 49-1,090, A ร้านเหรียญ 1,190-2,490, S บูติก VIP 39-69 โกลด์, SS 89 โกลด์, SSS 99 หรือ 149 โกลด์
  (ชุดฟรีหลายชิ้นเป็นเทียร์ D แต่ราคาแปลก เช่น 7,800 เหรียญ ไม่มีผล ทุกคนมีอยู่แล้ว)
  - 21 ธ.ค. รอบแรก (เจ้าของขอ): ฟองหัวใจ (bubble_heart) SSS 149 โกลด์ (เดิม 6), ชุดฟรี 15 ชิ้นที่ได้เทียร์สูง → D
    (ชุดฟรีทุกคนมีอยู่แล้ว ราคาไม่มีผล มีผลแค่คะแนนแฟชั่น) ค่าเดิม: `docs/backups/clothes_before_20261221.json`
  - 21 ธ.ค. รอบสอง (เจ้าของบอก "แก้ให้สมควร ไม่ได้ตั้งใจ"): ชุดราตรีแดง S 89 → S 69, ฟองราตรี / ฟองดาวทอง SS 49 → SS 89
    ค่าเดิม: `docs/backups/clothes_before_20261221b.json`
  - 21 ธ.ค. รอบสาม (เจ้าของสั่ง "แก้ราคาชุดให้เข้ากับเทียร์เลย") 13 ชิ้น ค่าเดิม: `docs/backups/clothes_before_20261221c.json`
    เทียร์ A ที่ขายเป็นโกลด์ กลับร้านเหรียญ: ผมเงินปิดตา 1,790, คาร์ดิแกนม่วง 1,490, เชิ้ตฮาวาย 2,490, สเวตเตอร์ม่วง 1,690, ฮู้ดครอปดำ 2,490
    ยีนส์ขาด (A) 790 → 1,490 เหรียญ, หมวกแก๊ปแดง (S) 2,290 เหรียญ → 59 โกลด์,
    SS ที่ยังเป็นค่าตั้งต้น 49-69 → 89 โกลด์: แว่นดาวปาร์ตี้ แว่นแคทอายขาว แจ็กเก็ตวาร์ซิตี้ ผ้าคลุมฮีโร่ เสื้อคลุมพ่อมด ปีกนางฟ้า (หญิง)
    ทั้ง 3 รอบ ตอนแก้มีแค่บัญชี dev ที่มีชิ้นพวกนี้ ไม่กระทบผู้เล่น
  - 22 ธ.ค. (เจ้าของสั่ง "ปีกเหมือนกัน ก็เอาเทียร์เดียวกัน ราคาเท่ากัน"): ปีกนางฟ้าหญิง (wings_angel_white_f) SS 89 → SSS 99 โกลด์
    เท่าปีกนางฟ้าชาย ตอนแก้มีแค่บัญชี dev 3 บัญชีที่มี ค่าเดิม: `docs/backups/clothes_before_20261222.json`
    ปีกคู่อื่นตอนนี้: นางฟ้า ชาย/หญิง SSS 99, ภูติ ฟ้า(ชาย)/ชมพู(หญิง) SSS 149, ปีศาจ ดำ(ชาย) SSS 99 แต่ ม่วง(หญิง) SSS 149
    (ปีศาจคนละสีกัน ถามเจ้าของแล้วว่าจะให้เท่ากันไหม)
- หวย เหมืองแร่ ตลาดหุ้น ท่าเรือ + เกาะ: ปิดถึง 1 ม.ค. 2027 00:00 เวลาไทย (เปิดเองตาม `OPENS` ไม่ต้อง deploy) บ้าน: รออัปเดตหมู่บ้าน
- ตลาดหุ้นสร้างแถว `settings` k='stocks' เองตอนมีคนเปิดดูครั้งแรก (ตอนนี้มีแค่ dev ที่เปิดได้)
- ปิดเซิร์ฟ: `settings` k='maint' ยังไม่มี = ตามเวลาที่ตั้ง (ปิด 31 ธ.ค. 00:00 เปิด 1 ม.ค. 00:00) ไม่ต้องทำอะไร
  ล้างข้อมูล CBT: ยังไม่ได้กด (`settings` k='cbt_wipe' ยังไม่มี) ห้าม session ไหนกดเองถ้าเจ้าของไม่ได้สั่ง

## 10. งานที่ค้าง / รอเจ้าของ

- เจ้าของ: สแกน QR ตัวอย่างด้วยแอปธนาคารดูว่าชื่อถูก, ลองเติม 29 บาทจริง (ระบบเปิดแล้ว)
- เจ้าของตอบแล้ว (21 ธ.ค.):
  1. CBT gate: เจ้าของปิดเองในหลังบ้านตอน OBT (ไม่ทำอัตโนมัติ)
  2. ล้างข้อมูล CBT ยกเว้นของที่เติมเงินจริง: ทำปุ่มแล้ว เจ้าของ (หรือ session ที่เจ้าของสั่ง) กดในหลังบ้านช่วง 31 ธ.ค. ตอนเซิร์ฟปิด
     หลังกดดูช่อง "ล้างแล้ว" ถ้ามีบัญชีค้าง (dev เล่นอยู่ตอนกด) กดอีกครั้ง
  3. หลัง CBT จบให้ปิดเซิร์ฟพร้อมป้าย: ทำแล้ว ปิดเอง 31 ธ.ค. 00:00 ถึง 1 ม.ค. 00:00
  4. ราคาชุดที่ไม่ได้ตั้งใจ: แก้แล้ว (ดูหัวข้อ 9)
  5. อนุมัติคนสมัคร CBT: เจ้าของทำเอง (ก่อน 25 ธ.ค.)
  6. เครดิต PixelLab: เจ้าของเติมแล้ว (21 ธ.ค.)
- สิ่งที่เห็นใน Chromium จำลอง (SwiftShader): หลังหมุนจอ/เปลี่ยนขนาดหลายรอบ ตัวหนังสือบางทีกลายเป็นขอบกลวงๆ เบลอๆ
  จนจอเปลี่ยนขนาดอีกครั้งก็หาย เป็นมาตั้งแต่ก่อนงานเหมือง/หุ้น (ลองกับ build ของ 0484cea แล้วเป็นเหมือนกัน)
  ยังไม่รู้ว่าเกิดบนมือถือจริงไหม ถามเจ้าของว่าเคยเห็นไหมก่อนไล่แก้
- ชุดหรู/ออร่า/เงา/ชุดคริสต์มาส: เทสแล้วแค่ Godot + Chromium จำลอง (มือถือแตะจอ แนวตั้ง/นอน/จอเตี้ย, PC, Edge 125%/150%)
  ยังไม่ได้ดูบน iPhone/Android จริง โดยเฉพาะ shader ออร่าบน iPhone (WebGL) และคน 100 คนพร้อมกัน
  ปีกนางฟ้า: เจ้าของตัดสินแล้ว ชาย/หญิง SSS 99 เท่ากัน (22 ธ.ค.) ปีกปีศาจ ดำ 99 / ม่วง 149 รอเจ้าของตอบ
- ยังไม่ได้ทดสอบบนเครื่องจริง: เหมืองแร่และหุ้น ป้ายปิดเซิร์ฟ (เทสแล้วแค่ Chromium จำลองมือถือ/PC/Edge), iPhone (ปุ่มบันทึกรูป QR ใช้ share sheet / กดค้างที่รูป), การสแกนด้วยแอปธนาคารจริง, สลิปจริงกับ Thunder
- กลางวัน/กลางคืน: เทสแล้วแค่ Godot + Chromium จำลอง ยังไม่ได้ดูบนมือถือจริง (shader ไฟหน้าต่าง/เสาไฟบน iPhone WebGL)
- ท่าเรือ + เกาะ: เสร็จแล้ว (22 ธ.ค.) เทสแล้วแค่ Godot + Chromium จำลอง ยังไม่ได้ลองบนมือถือจริง
  ที่อาจปรับต่อ: ชายใส่เสื้อชายหาดเปิดอก (ร่างตัวละครมีเสื้อกล้าม ถอดเสื้อไม่ได้), นอนอาบแดดบนเตียงได้แค่เตียงซ้ายสุด (เตียงกลาง
  หันหน้าเข้ากล้อง นอนบนทรายแทน), คนที่เพิ่งเข้าโซนจะไม่เห็นคนที่กำลังนอน/โต้คลื่นอยู่ก่อนเป็นท่านั้น (เห็นยืน)
- ท่าเหวี่ยงอีเต้อของเสื้อผ้าในร้านครบแล้ว (22 ธ.ค. ใช้เครดิต ไม่รอ 8 ม.ค. เพราะเจ้าของสั่งให้ทุกท่าเป๊ะ)
  เครดิต PixelLab เหลือ $0.93 (22 ธ.ค.) โควต้า gen รายเดือนหมด รีเซ็ต 8 ม.ค. 2027 งานเจนใหม่ต้องรอหรือให้เจ้าของเติม
  ชิ้นใหม่ที่จะทำ: ต้องใส่ walk/wave/sit + mine_swing (ชาย c1355119-90d3-45ca-ba3f-c99e8a4dfd6a หญิง d040b1ad-d9de-40b9-8771-11fbb84d6534)
  ถ้าใส่บนเกาะได้ ใส่ surf (ชาย 844f65a2 หญิง 19436b14) และ drink (ชาย 1cf903f6 หญิง 47cb3515) ด้วย ราว 6 gen ต่อท่าต่อชิ้น
- ถ้ำเหมือง: เทสแล้วแค่ Godot + Chromium จำลอง ยังไม่ได้ลองบนมือถือจริง (เดินขึ้นปากอุโมงค์ด้วยจอยบนมือถือ แตะก้อนหิน)
- ปลาย ม.ค. 2027: หมู่บ้าน/บ้าน (ตกแต่งบ้าน) และระบบแต่งงาน ยังไม่ได้เริ่ม ออกแบบก่อนแล้วถามเจ้าของ
- ช่วง CBT: ดูล็อกข้อผิดพลาด (หลังบ้าน > ล็อก) และแจ้งปัญหาจากผู้เล่น แล้วไล่แก้ ทุกบัคที่แก้ต้องมีเทสของมัน

## 11. ลำดับการทำงานที่ใช้มาตลอด

1. อ่านโค้ดส่วนที่เกี่ยว + `docs/game_design.md`
2. แก้ เพิ่มเทส (ทุกบัคมีเทสของมันเอง ใน `tests/` หรือ `tools/*test.mjs`)
3. เทสทีละอัน แล้ว `tools/testall.sh` ทั้งชุด, export, `tools/webtests.sh`, เช็ก Playwright ตามขนาดจอในหัวข้อ 3 และดูภาพหน้าจอเอง
4. อัปเดต `docs/game_design.md` / `README.md` / `assets/generation_log.md` / ไฟล์นี้
5. commit → deploy → push → curl เช็กเว็บจริง
6. รายงานเจ้าของเป็นภาษาไทย: ทำอะไร ทดสอบอะไรบนอะไร อะไรยังทดสอบไม่ได้ เจ้าของต้องทำอะไรต่อ
