extends Node
## 1. nothing of a zone stays behind on the next one (owner, 22 Dec: "มีแร่ไปโผล่แมพอื่นด้วย": the cave's rocks did):
##    from every zone to downtown, only the player is left standing in the street
## 2. a new player just done at the checkpoint always sees where to go: the sign on their way is on the screen
##    (also on a phone held upright, where the end of the street is not), the button says it in words until they
##    walk out, a tap on it walks there, and it all ends at the place they were sent to
## 3. the first-steps button is never over the farm tools
var main
var bad := 0

func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1

func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func _shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s/shots/way_%s.png" % [OS.get_user_data_dir(), n])

func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	Net._clock_off = float(Game.OPENS.mine) + 36000.0 - Time.get_unix_time_from_system()      # the open beta: every map is open
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()

func _left_over() -> Array:
	var out := []
	for c in main.world.get_children():
		if c != main.player and not c.is_queued_for_deletion():
			var t = c.texture.resource_path.get_file() if c is Sprite2D and c.texture else c.get_class()
			out.append(t)
	return out

func _sign_box() -> Rect2:
	return main._way_sign.get_global_transform_with_canvas() * (main._way_sign.get_meta("box") as Rect2) if is_instance_valid(main._way_sign) else Rect2()

func _run() -> void:
	await wait(0.5)
	main.start_screen.enter()
	await wait(0.3)
	# --- 1. nothing left behind
	main._build_zone("downtown")
	await wait(0.1)
	var base := _left_over()
	ok(base.is_empty(), "downtown: only the player in the street %s" % [base])
	for z in main.ZONES:
		main._build_zone(z)
		await wait(0.15)
		var there: int = main.world.get_child_count()
		if z == "mine_cave":
			ok(there == 1 + main.CAVE_ROCKS.size(), "the cave has its %d rocks" % main.CAVE_ROCKS.size())
		main._build_zone("downtown")
		await wait(0.1)
		var rest := _left_over()
		ok(rest.is_empty(), "%s -> downtown: nothing left behind %s" % [z, rest])
	main._build_zone("mine_cave")          # out of the cave the usual way, then on along the street
	await wait(0.2)
	main._build_zone("mine", -1)
	main._build_zone("immigration", 1)
	await wait(0.2)
	ok(_left_over().is_empty() and main._cave_rocks.is_empty(), "cave -> mine -> checkpoint: no rocks %s" % [_left_over()])
	main._cave_refresh()                   # the server's answer coming in late draws nothing here
	ok(_left_over().is_empty(), "a late answer about the rocks draws none")
	# --- 2. the way for a new player
	Net._clock_off = float(Game.OPENS.mine) - 86400.0 - Time.get_unix_time_from_system()      # the closed beta
	for sent in ["fishing", "farm"]:
		for shape in [Vector2i(412, 860), Vector2i(860, 412), Vector2i(915, 330), Vector2i(1366, 768)]:
			get_window().size = shape
			await wait(0.3)
			for u in [0, 2]:
				Prefs.ui_size = u
				main.rebuild_hud()
				main._build_zone("immigration")
				main.player.position = Vector2(200, 262)
				main.guide = sent
				main.onboarding_done()
				await wait(0.8)
				var h = main.hud
				var tag := "%s %dx%d ui%d" % [sent, shape.x, shape.y, u]
				var vis := get_viewport().get_visible_rect()
				ok(vis.grow(1.0).encloses(_sign_box()), "%s: the sign is on the screen %s of %s" % [tag, _sign_box(), vis.size])
				ok(h.guide_pill.visible and h.guide_pill.text == "เดินตามลูกศรไป" + main.ZONES[sent].name, "%s: the button says it (%s)" % [tag, h.guide_pill.text])
				var pr: Rect2 = h.guide_pill.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, h.guide_pill.size)
				ok(vis.encloses(pr) and not pr.intersects(_sign_box()), "%s: the button is on the screen, clear of the sign %s" % [tag, pr])
				var tr: Rect2 = h.toast_lbl.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, h.toast_lbl.size)
				h.show_toast("ได้เบ็ดตกปลาแล้ว! เดินตามลูกศรไปเขตตกปลา")
				await wait(0.1)
				tr = h.toast_lbl.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, h.toast_lbl.size)
				ok(not tr.intersects(pr), "%s: a message is not over the button" % tag)
				for i in 5:
					h.add_feed_line("ต้นกล้า", "บรรทัดแชทที่ %d ยาวพอให้เห็นว่ากล่องแชทอยู่ตรงไหน" % (i + 1))
				await wait(0.3)
				var fr: Rect2 = h.chat_feed.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, h.chat_feed.size)
				ok(not fr.intersects(_sign_box()) or h._feed_w <= h.FEED_MIN_W, "%s: the chat log %s is clear of the sign %s" % [tag, fr, _sign_box()])
				await _shot("%s_%dx%d_ui%d" % [sent, shape.x, shape.y, u])
	# --- 3. the first-steps button and the farm tools: a new player on a phone held upright had it over the first tools
	for shape in [Vector2i(412, 860), Vector2i(360, 640), Vector2i(860, 412), Vector2i(915, 330), Vector2i(1366, 768)]:
		get_window().size = shape
		await wait(0.3)
		for u in [0, 1, 2]:
			Prefs.ui_size = u
			main.rebuild_hud()
			main._build_zone("farm")
			main.hud.close_panels()
			await wait(0.2)
			var h = main.hud
			h._meter_t = -1000.0                 # (offline the game hides the button: up by hand and left alone)
			h.guide_pill.text = "ภารกิจมือใหม่ 1/8"
			h.guide_pill.visible = true
			h.guide_pill.reset_size()
			await get_tree().process_frame
			h._place_farm_bar()
			await wait(0.1)
			var tag := "farm %dx%d ui%d" % [shape.x, shape.y, u]
			var pr := Rect2(h.guide_pill.global_position, h.guide_pill.size * h.chrome.scale)
			var hit := []
			var off := []
			for t in h._farm_grid.get_children():
				var r := Rect2(t.global_position, t.size * h.chrome.scale)
				if r.intersects(pr):
					hit.append(t.get_index())
				if not get_viewport().get_visible_rect().grow(1.0).encloses(r):
					off.append(t.get_index())
			ok(h.farm_bar.visible and hit.is_empty() and off.is_empty(), "%s: every tool is on the screen and clear of the button (under it %s, off %s)" % [tag, hit, off])
			await _shot("tools_%dx%d_ui%d" % [shape.x, shape.y, u])
			h.guide_pill.visible = false
			h._place_farm_bar()
			ok(h.farm_bar.offset_top <= h.guide_pill.position.y or not main.is_portrait() or h.fs_box.visible, "%s: without the button the tools are back up" % tag)
	Prefs.ui_size = 0
	get_window().size = Vector2i(412, 860)
	main.rebuild_hud()
	main._build_zone("immigration")
	main.player.position = Vector2(200, 262)
	main.guide = "fishing"
	main.onboarding_done()
	await wait(4.0)
	ok(main.hud.guide_pill.visible and get_viewport().get_visible_rect().grow(1.0).encloses(_sign_box()), "it does not go away on its own")
	main.player.position.x = main.world_w - 60.0
	await wait(0.3)
	ok(absf(main._way_sign.position.x - (main.world_w - main.WAY_IN)) < 0.5, "near the end of the street the sign is at its own place (%.0f)" % main._way_sign.position.x)
	main.player.position.x = 440.0
	await wait(0.1)
	main.hud.guide_pill.pressed.emit()
	await wait(4.5)
	ok(main.zone == "farm", "a tap on the button walks out, on to the next zone (%s)" % main.zone)
	ok(not main.hud._way_shown() and main.hud.guide_pill.text.find("ลูกศร") < 0 or not main.hud.guide_pill.visible, "out of the checkpoint the words are gone")
	ok(get_viewport().get_visible_rect().grow(1.0).encloses(_sign_box()), "the farm: the sign to the pier is on the screen too")
	await _shot("farm")
	main.travel("fishing", 1)
	await wait(1.2)
	ok(main.guide == "" and not is_instance_valid(main._way_sign), "at the pier: arrived, the signs are the usual ones")
	main._build_zone("immigration")
	await wait(0.7)
	ok(not main.hud.guide_pill.visible and not is_instance_valid(main._way_sign), "back at the checkpoint later: nothing of it")
	get_window().size = Vector2i(1280, 720)
	await wait(0.2)
	print("WAYCHECK PASS" if bad == 0 else "WAYCHECK FAIL %d" % bad)
	get_tree().quit(1 if bad else 0)
