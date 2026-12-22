class_name Updates
extends RefCounted
## What is new in the game, newest first (owner, 2026-12-22: every update of the game comes with a pop-up that says what
## changed). A player sees the ones since their last visit in the "มีอะไรใหม่" window when they come in (hud.gd
## offer_news), and any time from the settings.
##
## Every deploy of the game adds an entry on top: tools/deploy_cbt.py refuses to put the game up with the same newest
## id as the one that is live. Written for players: what they will notice, in plain Thai, short lines, no emoji.
## id: the date, with a letter from the second one that day on (2026-12-22, 2026-12-22b, ...)
const LIST := [
	{"id": "2026-12-22b", "date": "22 ธ.ค. 2026 (รอบดึก)", "lines": [
		"ชุดฟรีที่ด่าน ตม. ได้ 1 ชุด คือชุดที่เลือกไว้ (ผม เสื้อ ท่อนล่าง รองเท้า)",
		"ชิ้นอื่นหาซื้อได้ที่ร้านเสื้อผ้า ร้านทำผม และบูติก VIP",
		"ชุดคริสต์มาสของคนที่สมัคร CBT ยังอยู่ครบ",
	]},
	{"id": "2026-12-22", "date": "22 ธ.ค. 2026", "lines": [
		"ตกปลาง่ายขึ้น: ปุ่ม ดึง! สว่างตอนปลากินเบ็ด กดก่อนก็ไม่เสียเหยื่อแล้ว",
		"ระหว่างรอปลา ลากเดินออกไปได้เลย เกมเก็บเบ็ดให้",
		"ผู้เล่นใหม่มีสอนเดิน และปลาตัวแรกได้แน่นอน",
		"คนที่สมัคร CBT มีหน้าต่างชุดคริสต์มาส กดใส่ได้ทันที",
		"แก้แล้ว: ตัวหนังสือเบลอหลังหมุนจอมือถือ",
	]},
]
const SHOW_MAX := 3            # after a long time away: the newest few, the rest are in the settings' list

static func newest() -> String:
	return LIST[0].id

## what came after the update of this id; only the newest for someone who has never been shown any
static func since(id: String) -> Array:
	var out := []
	for u in LIST:
		if u.id == id:
			return out
		if out.size() < SHOW_MAX:
			out.append(u)
	return LIST.slice(0, 1)
