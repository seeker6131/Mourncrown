extends Node
## The bug report form against the local server (run with ADMIN=1 so account 1 can read the back office):
## the settings' button opens it; the kind of problem, the long text (clipped at 1000), a shot of the game taken
## from a bar at the top (the bar itself not in the picture; Esc or "ยกเลิก" brings the form back), at most three
## pictures, the words when something is missing, the send (the server stores the text, the kind, the pictures and
## what the game sent about itself), the player's own list with the team's status; the same form inside the start
## screen's panel (no shot there: the game is not behind it); every part on the screen at each shape and size.
##   CITYLIFE_SERVER=http://127.0.0.1:8799 CITYLIFE_TOKEN=cccc...   (Tester, account 1, a developer)
var main
var h
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _rect(c: Control) -> Rect2:
	return c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size)
func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/report_%s.png" % [d, n])
	print("shot ", n)
## the visible buttons under a node
func buttons(n: Node, out := []) -> Array:
	for c in n.get_children():
		if c is Button and c.is_visible_in_tree():
			out.append(c)
		buttons(c, out)
	return out
func button(n: Node, text: String) -> Button:
	for b in buttons(n):
		if b.text == text:
			return b
	return null
func press(n: Node, text: String) -> bool:
	var b := button(n, text)
	if b and not b.disabled:
		b.pressed.emit()
		return true
	return false
func labels(n: Node, out := []) -> Array:
	for c in n.get_children():
		if c is Label and c.is_visible_in_tree():
			out.append(c.text)
		labels(c, out)
	return out
func has_text(n: Node, part: String) -> bool:
	for t in labels(n):
		if part in t:
			return true
	return false
## the sheet scrolled to its end (the pictures, the send button, the player's list), then a shot
func shot_end(n: String) -> void:
	h._sheet_scroll.scroll_vertical = 100000
	await settle(0.15)
	await shot(n)
	h._sheet_scroll.scroll_vertical = 0
	await settle(0.1)
func admin(path: String) -> Dictionary:
	var r: Dictionary = await Net._request(path, HTTPClient.METHOD_GET)
	return r.data
func settle(s := 0.35) -> void:
	await wait(s)
	await RenderingServer.frame_post_draw

func _ready() -> void:
	if not Net.enabled:
		print("REPORTFORM SKIP (no CITYLIFE_SERVER)")
		get_tree().quit()
		return
	Net.token = OS.get_environment("CITYLIFE_TOKEN")
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	get_window().size = Vector2i(1280, 720)
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()

func _run() -> void:
	# ---- the start screen: settings → report, shown in the start screen's own panel
	await wait(1.0)
	for i in 60:
		if Net.ready_to_play:
			break
		await wait(0.1)
	ok(Net.ready_to_play, "signed in as Tester")
	await Net._request("/__state", HTTPClient.METHOD_POST, JSON.stringify({"onboarded": true, "coins": 4200}))
	Net.refresh()
	await Net.state_applied
	var ss = main.start_screen
	ss._gear_view = true
	ss.build()
	await settle()
	ok(press(ss._root, "แจ้งปัญหา / เจอบัค"), "the start screen's settings have the report button")
	await settle()
	ok(ss._report_view and has_text(ss._root, "แจ้งปัญหา / เจอบัค"), "the start screen shows the report form")
	ok(button(ss._root, "ถ่ายภาพหน้าจอเกม") == null, "no game shot on the start screen (the game is not behind it)")
	var st_ctx: Dictionary = main.hud.report_context()
	var st_trail := str(st_ctx.get("trail", []))
	ok("หน้าแรก (ยังไม่เข้าเกม)" in st_trail and not "โซน:" in st_trail,
		"before entering, the trail says the start screen, not the zone loading behind it: %s" % st_trail)
	ok(st_ctx.get("game", {}).get("started", true) == false, "the details say the game was not entered yet")
	ok(button(ss._root, "เงิน / ของหาย") != null, "the kinds of problem are there")
	var te: TextEdit = ss._root.find_child("ReportText", true, false)
	ok(te != null and te.is_visible_in_tree(), "the text box is there")
	for shape in [Vector2i(1280, 720), Vector2i(915, 330), Vector2i(412, 860), Vector2i(360, 640)]:
		get_window().size = shape
		await settle(0.5)
		ss.build()
		await settle()
		var vis := get_viewport().get_visible_rect()
		var sc: ScrollContainer = ss._rep_scroll
		ok(sc != null and vis.grow(0.5).encloses(_rect(sc)), "%s: the start screen's form %s fits the screen %s" % [shape, _rect(sc) if sc else Rect2(), vis])
		var back := button(ss._root, "กลับ")
		ok(back != null and vis.grow(0.5).encloses(_rect(back)), "%s: its back button is on the screen" % shape)
		await shot("start_%dx%d" % [shape.x, shape.y])
	# a choice keeps the place in the form
	get_window().size = Vector2i(915, 330)
	await settle(0.5)
	ss.build()
	await settle()
	ss._rep_scroll.scroll_vertical = 60
	await settle(0.1)
	var y0: int = ss._rep_scroll.scroll_vertical
	ok(press(ss._root, "ภาพ / ปุ่ม / ตัวหนังสือ"), "a kind picked on the start screen")
	await settle()
	ok(abs(ss._rep_scroll.scroll_vertical - y0) <= 1 and y0 > 0, "the form stays where it was after a choice (%d → %d)" % [y0, ss._rep_scroll.scroll_vertical])
	ok(button(ss._root, "ภาพ / ปุ่ม / ตัวหนังสือ").get_meta("picked", false), "the picked kind shows picked")
	press(ss._root, "ส่งให้ทีมงาน")
	await settle()
	ok(has_text(ss._root, "เล่าอีกนิด"), "sending without words says to write more (in the form: no toasts here)")
	press(ss._root, "กลับ")
	await settle()
	ok(not ss._report_view and ss._gear_view, "back goes to the settings")
	h = main.hud
	h._rep_cat = ""
	get_window().size = Vector2i(1280, 720)
	await settle(0.5)
	ss._gear_view = false
	ss.build()
	await settle()
	ss.enter()
	await wait(1.2)
	h = main.hud

	# ---- in the game: settings → report
	main.travel("farm")
	await wait(1.4)
	main.travel("downtown")
	await wait(1.4)
	h.open_bag()
	await settle(0.2)
	h.close_panels()
	h.open_settings()
	await settle()
	var first: Control = null
	for c in h._sheet_rows.get_children():
		if c is Control and c.visible:
			first = c
			break
	ok(first != null and first.name == "ReportOpen", "the report button is the settings' first item")
	var opened := press(h.sheet, "แจ้งปัญหา / เจอบัค (แนบรูปได้)")
	await settle()
	ok(opened and h.sheet.visible and h._sheet_title.text == "แจ้งปัญหา / เจอบัค", "the settings' button opens the form")
	ok(button(h.sheet, "ถ่ายภาพหน้าจอเกม") != null, "the form can take a shot of the game")
	for c in h.REPORT_CATS:
		var b := button(h.sheet, c[1])
		ok(b != null and not b.disabled and not b.get_meta("picked", false), "kind '%s' is there, not picked yet" % c[1])
	await shot("form_empty")
	# missing parts
	press(h.sheet, "ส่งให้ทีมงาน")
	await settle()
	ok(has_text(h.sheet, "เลือกก่อนว่าเป็นปัญหาแบบไหน"), "sending with no kind asks for one")
	press(h.sheet, "เงิน / ของหาย")
	await settle()
	ok(button(h.sheet, "เงิน / ของหาย").get_meta("picked", false) and h._rep_cat == "money", "the kind is picked")
	press(h.sheet, "ส่งให้ทีมงาน")
	await settle()
	ok(has_text(h.sheet, "เล่าอีกนิด"), "sending with no words asks for more")
	# typing (on the web the page's box fills it the same way: text, then text_changed)
	te = h.sheet.find_child("ReportText", true, false)
	te.text = "ยาว".repeat(400)
	te.text_changed.emit()
	await settle(0.1)
	ok(te.text.length() == h.REPORT_MAX and h._rep_text.length() == h.REPORT_MAX, "the text stops at %d letters (%d)" % [h.REPORT_MAX, te.text.length()])
	var msg := "กดซื้อเสื้อที่ห้างแล้วเงินหาย 500 เหรียญ\nแต่เสื้อไม่เข้ากระเป๋า เกิดตอนกดซื้อครั้งที่สอง"
	te.text = msg
	te.text_changed.emit()
	await settle(0.1)
	ok(has_text(h.sheet, "%d / %d" % [msg.length(), h.REPORT_MAX]), "the counter follows the text")
	h.refresh_sheet()
	await settle()
	te = h.sheet.find_child("ReportText", true, false)
	ok(te.text == msg, "the text stays when the form is built again")

	# ---- a shot of the game: cancel, Esc, then a real one
	press(h.sheet, "ถ่ายภาพหน้าจอเกม")
	await settle()
	ok(not h.sheet.visible and h.capturing_report(), "the form steps aside and the shot bar shows")
	var bar: Control = h._capture_bar
	ok(bar != null and get_viewport().get_visible_rect().encloses(_rect(bar)), "the shot bar is on the screen")
	ok(button(bar, "ถ่ายภาพนี้") != null and button(bar, "ยกเลิก") != null, "the bar has 'take' and 'cancel'")
	press(bar, "ยกเลิก")
	await settle()
	ok(h.sheet.visible and not h.capturing_report() and h._rep_imgs.is_empty(), "cancel brings the form back with no picture")
	press(h.sheet, "ถ่ายภาพหน้าจอเกม")
	await settle()
	var esc := InputEventKey.new()
	esc.physical_keycode = KEY_ESCAPE
	esc.keycode = KEY_ESCAPE
	esc.pressed = true
	Input.parse_input_event(esc)
	await settle()
	ok(h.sheet.visible and not h.capturing_report(), "Esc during the shot brings the form back")
	press(h.sheet, "ถ่ายภาพหน้าจอเกม")
	await settle()
	h.open_bag()          # the player can open the window that is wrong before the shot
	await settle()
	ok(h.capturing_report() and h.sheet.visible and h._sheet_title.text == "กระเป๋า / โกดัง", "a window can be opened for the shot")
	await shot("capture_bar")
	press(h._capture_bar, "ถ่ายภาพนี้")
	await wait(0.6)
	await settle()
	ok(not h.capturing_report() and h.sheet.visible and h._sheet_title.text == "แจ้งปัญหา / เจอบัค", "after the shot the form is back")
	var pics_head = null
	for l in h.sheet.find_children("*", "Label", true, false):
		if (l as Label).text.begins_with("3. รูปประกอบ"):
			pics_head = l
	var view := Rect2(h._sheet_scroll.global_position, h._sheet_scroll.size * h._sheet_scroll.get_global_transform().get_scale())
	ok(pics_head != null and h._sheet_scroll.scroll_vertical > 0 and view.has_point((pics_head as Label).global_position + Vector2(4, 4)),
		"the form comes back showing its pictures, not its top (scroll %d)" % h._sheet_scroll.scroll_vertical)
	ok(h._rep_imgs.size() == 1, "one picture in the report (%d)" % h._rep_imgs.size())
	if h._rep_imgs.size() == 1:
		var raw := Marshalls.base64_to_raw(h._rep_imgs[0])
		var img := Image.new()
		ok(img.load_jpg_from_buffer(raw) == OK, "the picture is a JPEG (%d bytes)" % raw.size())
		ok(maxi(img.get_width(), img.get_height()) <= h.REPORT_SIDE and raw.size() <= h.REPORT_JPG, "the picture is %dx%d, %d bytes" % [img.get_width(), img.get_height(), raw.size()])
		var win := DisplayServer.window_get_size()
		ok(absf(float(img.get_width()) / img.get_height() - float(win.x) / win.y) < 0.02, "the picture has the window's shape")
		# the bar is not in it: its place at the top centre looks like the game (the bag window is there instead)
		var cols := {}
		for y in range(0, img.get_height(), 7):
			for x in range(0, img.get_width(), 7):
				cols[img.get_pixel(x, y).to_html(false)] = true
		ok(cols.size() > 40, "the picture is the game, not one flat colour (%d colours)" % cols.size())
		img.save_png(OS.get_user_data_dir() + "/shots/report_taken.png")
	ok(buttons(h.sheet).filter(func(b): return b.text == "ลบรูปนี้").size() == 1, "the picture shows with a remove button")
	await shot_end("form_one_pic")
	# up to three
	for i in 3:
		var cap := button(h.sheet, "ถ่ายภาพหน้าจอเกม")
		if cap == null or cap.disabled:
			break
		cap.pressed.emit()
		await settle()
		press(h._capture_bar, "ถ่ายภาพนี้")
		await wait(0.6)
		await settle()
	ok(h._rep_imgs.size() == 3, "three pictures at most (%d)" % h._rep_imgs.size())
	ok(button(h.sheet, "ถ่ายภาพหน้าจอเกม").disabled and has_text(h.sheet, "ครบ 3 รูปแล้ว"), "the shot button rests at three")
	await shot_end("form_three_pics")
	press(h.sheet, "ลบรูปนี้")
	await settle()
	ok(h._rep_imgs.size() == 2 and h._rep_thumbs.size() == 2 and not button(h.sheet, "ถ่ายภาพหน้าจอเกม").disabled, "a picture removed, shots allowed again")

	# what the player went through (before the sizes below fill it with settings / form / settings...)
	var trail := str(h.report_context().get("trail", []))
	ok("โซน: farm" in trail and "หน้าต่าง: กระเป๋า / โกดัง" in trail and "หน้าต่าง: ตั้งค่า" in trail and not "แจ้งปัญหา" in trail,
		"the trail has the zones and windows, not the form itself: %s" % trail)

	# ---- every part of the form inside the window, at each screen shape, UI size and text size
	for shape in [Vector2i(1280, 720), Vector2i(915, 330), Vector2i(412, 860), Vector2i(360, 640)]:
		get_window().size = shape
		await settle(0.4)
		for f in [0, 2]:
			for u in [0, 2]:
				Prefs.ui_size = u
				Prefs.font_size = f
				main.rebuild_hud()
				Avatar.chat_feed = Callable()
				await settle(0.3)
				h = main.hud
				h.open_report()
				await settle()
				var tag := "%dx%d ui%d font%d" % [shape.x, shape.y, u, f]
				var pr := _rect(h.sheet)
				ok(get_viewport().get_visible_rect().grow(0.5).encloses(pr), "%s: the window is on the screen" % tag)
				var inside := true
				for b in buttons(h.sheet):
					var r := _rect(b)
					if r.position.x < pr.position.x - 0.5 or r.end.x > pr.end.x + 0.5:
						inside = false
						print("  out: '%s' %s of %s" % [b.text, r, pr])
					if b.text != "" and r.size.y < 22.0:
						inside = false
						print("  small: '%s' %s" % [b.text, r])
				ok(inside, "%s: every button inside the window and big enough" % tag)
				ok(h._rep_imgs.size() == 2 and h._rep_cat == "money" and h._rep_text == msg, "%s: the draft lives on (HUD built again)" % tag)
				if f == 2 and u == 0:
					await shot("form_%dx%d_font2" % [shape.x, shape.y])
	Prefs.ui_size = 0
	Prefs.font_size = 0
	get_window().size = Vector2i(1280, 720)
	main.rebuild_hud()
	Avatar.chat_feed = Callable()
	await settle(0.5)
	h = main.hud

	# ---- what goes along by itself
	var ctx: Dictionary = h.report_context()
	ok(ctx.get("game", {}).get("zone", "") == main.zone, "the context has the zone")
	ok(ctx.get("screen", {}).get("window", []).size() == 2 and ctx.get("ver", "") != "", "the context has the window and a version")
	ok(JSON.stringify(ctx).length() < 12000, "the context fits what the server keeps (%d)" % JSON.stringify(ctx).length())

	# ---- send
	h.open_report()
	await settle()
	press(h.sheet, "ส่งให้ทีมงาน")
	await get_tree().process_frame      # the form is built again at the end of that frame; the upload takes longer
	var sending := button(h.sheet, "กำลังส่ง...")
	ok(h._rep_sending and sending != null and sending.disabled, "the send button rests while sending")
	for i in 100:
		if not h._rep_sending:
			break
		await wait(0.1)
	await settle()
	var said := ""
	for t in labels(h.sheet):
		if "ส่งแล้ว เลขแจ้ง #" in t:
			said = t
	ok(said != "", "the form says it was sent, with its number: %s" % said)
	ok(h._rep_text == "" and h._rep_cat == "" and h._rep_imgs.is_empty(), "the draft is cleared")
	var id := int(said.get_slice("#", 1).get_slice(" ", 0)) if said != "" else 0
	await wait(1.0)
	await settle()
	ok(has_text(h.sheet, "ที่เคยแจ้งไว้") and has_text(h.sheet, "#%d  ทีมงานได้รับแล้ว" % id), "the player's own list shows it as received")
	await shot_end("form_sent")
	# what the team sees
	var d := await admin("/api/admin/report?id=%d" % id)
	var r: Dictionary = d.get("report", {})
	ok(r.get("msg", "") == msg and r.get("cat", "") == "money" and int(r.get("imgs", 0)) == 2, "the server has the text, the kind and 2 pictures")
	ok(d.get("pics", []).size() == 2 and str(d.pics[0].get("mime", "")) == "image/jpeg", "the pictures are stored as JPEG")
	var sctx = JSON.parse_string(str(r.get("ctx", "{}")))
	ok(sctx is Dictionary and sctx.get("game", {}).get("zone", "") == main.zone and sctx.has("ua") and sctx.has("trail"), "the server has the context")
	var list := await admin("/api/admin/reports")
	var found := false
	for x in list.get("reports", []):
		if int(x.id) == id:
			found = str(x.get("zone", "")) == main.zone and str(x.get("name", "")) == "Tester"
	ok(found, "the back office list has it with the zone and the player's name")
	# the team marks it fixed: the player's list follows
	await Net._request("/api/admin/report", HTTPClient.METHOD_POST, JSON.stringify({"id": id, "status": "done", "note": "แก้แล้วในเวอร์ชันถัดไป"}))
	h._rep_mine_at = -1
	h.open_report()
	await wait(1.0)
	await settle()
	ok(has_text(h.sheet, "#%d  แก้แล้ว" % id), "the player's list shows it fixed")
	print("REPORTFORM %s (%d failed)" % ["PASS" if bad == 0 else "FAIL", bad])
	get_tree().quit()
