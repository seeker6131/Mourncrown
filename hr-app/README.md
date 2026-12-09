# HR Smart — อ่านค่าสายรัดอก Suunto ผ่าน Bluetooth (ไม่ต้องใช้นาฬิกา)

แอป Android (APK) + เว็บแอป เชื่อมสายรัดอกโดยตรงผ่าน Bluetooth Heart Rate Service มาตรฐาน (`0x180D`/`0x2A37`)

## ติดตั้ง APK
GitHub Actions สร้าง APK ให้อัตโนมัติทุกครั้งที่ push → ดูที่ **Releases** ของ repo → ดาวน์โหลด `HR-Smart.apk`
→ เปิดบนมือถือ → อนุญาต “ติดตั้งแอปที่ไม่รู้จัก” → ติดตั้ง → อนุญาต “อุปกรณ์ใกล้เคียง (Nearby devices)”

ก่อนเชื่อม: ปิด Bluetooth ของนาฬิกา Suunto (สายรัดต่อได้ทีละเครื่อง) และอย่าจับคู่สายรัดในหน้าตั้งค่า Bluetooth ของมือถือ

## ฟังก์ชัน
| แท็บ | ทำอะไร | วิธี / ความแม่น |
|---|---|---|
| สด | HR, โซน, DFA-a1 สด, RMSSD, แคลอรี่, TRIMP, HR recovery | HR/RR จาก ECG ของสายรัด |
| AeT/AnT | ramp test หาเกณฑ์แอโรบิก/ไร้ออกซิเจน | DFA-a1 = 0.75 / 0.50 (Rogers 2021) — เฉลี่ยต่างจากแล็บ 1–3 bpm, รายบุคคล ±5–10 |
| HRV เช้า | วัด 3 นาที → พร้อมซ้อมหนักหรือควรพัก | ln(RMSSD) เทียบ baseline ตัวเอง (Plews, Kiviniemi) |
| เทียบแล็บ | ใส่ VT1/VT2/VO2max จากแล็บ → เทียบ/ใช้แทน, สัดส่วน 80/20 รายสัปดาห์ | |

รายละเอียดอัลกอริทึม: `src/analysis.js` (artifact correction, smoothness-priors detrending λ=500, DFA box 4–16, ตัดหน้าต่างที่ artifact > 3%)
ส่งออก RR เป็นไฟล์ .txt เพื่อตรวจซ้ำใน Kubios HRV ได้

## พัฒนา
```bash
npm ci && npm run build          # สร้าง www/
npx serve www                     # ทดสอบบนเว็บ (Chrome, ต้อง https/localhost)
npx cap sync android && cd android && ./gradlew assembleRelease
```
ไม่ใช่เครื่องมือแพทย์
