# Life City: กฎสำหรับ Claude ทุกบัญชีที่ทำงานใน repo นี้

อ่าน `docs/HANDOFF.md` ให้จบก่อนเริ่มงานแรกของ session (สถานะล่าสุด, คำสั่งทั้งหมด, งานที่ทำแล้ว/ค้าง)

## ก่อนแตะอะไร
- งานอยู่ใน branch `claude/pixellab-mcp-setup-kje729` (`main` ยังเป็น commit แรก ห้ามเริ่มจาก main)
  `git fetch origin claude/pixellab-mcp-setup-kje729` แล้วทำงานต่อจากหัวของ branch นั้น ดู `git log` ว่าทำอะไรไปแล้ว
- เทียบ `curl -s https://lifecityth.com/version.json` กับ `git log` ถ้า commit บนเว็บไม่อยู่ใน branch = มีงานที่ยังไม่ได้ merge
  (`tools/deploy_cbt.py` ไม่ยอม deploy ในกรณีนี้ อย่าใช้ `--force` เพื่อข้าม)
- เช็ก `assets/generation_log.md` ก่อนเจนภาพ อย่าเจนซ้ำ

## กฎของเจ้าของ (ห้ามละเมิด)
- ตอบเจ้าของเป็นภาษาไทยเสมอ ทำงานให้จบโดยไม่ต้องรออนุมัติ (ยกเว้นเรื่องความปลอดภัยข้างล่าง) "เสจแล้วอัพ" = commit, deploy, push
- ห้ามพูดถึง/ใช้ชื่อเกมเก่าของเจ้าของ (ชื่อ repo เป็นชื่อเกมเก่า) เรียกว่า "เกมเก่า" พอ
- ภาพต้องเจนด้วย PixelLab เท่านั้น ห้ามวาดด้วยโค้ด ห้ามใช้ชื่อ/ภาพของเกมอื่น ไม่มี emoji ในข้อความเกม
- ทุกการเปลี่ยนแปลงต้องใช้ได้บน iPhone, Android, PC/Windows (skill `citylife-all-platforms`) บอกเสมอว่าทดสอบจริงบนอะไร
- อะไรที่มีค่า เซิร์ฟเวอร์จัดการเองทั้งหมด (`server/econ.js`) ห้ามเชื่อค่าจากผู้เล่น
- อัปเดตเกมทุกครั้งต้องมีป๊อปอัปบอกผู้เล่นว่ามีอะไรใหม่: เพิ่มรายการบนสุดของ `LIST` ใน `scripts/updates.gd` ก่อน export
  (`tools/deploy_cbt.py` ไม่ยอม deploy ถ้าลืม)
- อย่าส่งงานที่มีปัญหาโดยไม่บอก

## ความปลอดภัย
- Cloudflare: แก้ได้แค่ worker `citylife`, D1 `citylife`, KV `citylife-web`, zone `lifecityth.com`
  ของอื่นทุกอย่างในบัญชี (ไม่ขึ้นต้นด้วย citylife, รวม `sfc-*`) ห้ามแก้ ห้ามลบ ห้าม deploy ทับ
- ห้ามมีอีเมลผู้ใช้ในโค้ด/บริการภายนอก (เก็บเป็น hash ตามที่ worker.js ทำ) repo นี้เป็น public ห้าม commit ความลับ
- ห้ามขอ API key ในแชท ห้ามอ่าน/แก้ `settings` k='thunder' บน D1 จริง
- ข้อมูลบน D1 จริง: แก้เมื่อเจ้าของสั่งเท่านั้น backup ก่อน + บันทึก ห้ามอนุมัติคนสมัคร CBT แทนเจ้าของ
- ห้ามปิดการตรวจ TLS ตรวจเว็บจริงด้วย curl ห้ามใส่ชื่อรุ่นโมเดลใน commit หรือโค้ด

## จบงานทุกครั้ง
เทส (`tools/testall.sh` ก่อน deploy) → อัปเดตเอกสาร (`docs/game_design.md`, `assets/generation_log.md`, `docs/HANDOFF.md`)
→ commit → `python3 tools/deploy_cbt.py build/cbt` (ถ้าแก้เกม/เซิร์ฟเวอร์) → push → curl เช็กเว็บจริง → รายงานเป็นภาษาไทย
