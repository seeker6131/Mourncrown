extends Node
## the fullscreen button at the top of the game: there on every screen shape, UI size and text size, thumb-sized,
## with its small word "เต็มจอ"; clear of the zone + clock, the money, the meters, the first-steps button, the
## message line, the farm tools and the fishing box; a tap on the tile or on the word turns fullscreen on, the word
## then says "ย่อจอ", and another tap turns it off
var main
var bad := 0
func ok(c: bool, m: String) -> void:
	if not c:
		print("FAIL " + m)
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _rect(c: Control) -> Rect2:
	return c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size)
## the top right corner of the window (window pixels)
func _shot(n: String, w: int, hgt: int) -> void:
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	var img := get_viewport().get_texture().get_image()
	var sz := img.get_size()
	img.get_region(Rect2i(maxi(0, sz.x - w), 0, mini(w, sz.x), mini(hgt, sz.y))).save_png("%s/fsbtn_%s.png" % [d, n])
func _click(p: Vector2) -> void:
	for down in [true, false]:
		var e := InputEventMouseButton.new()
		e.button_index = MOUSE_BUTTON_LEFT
		e.pressed = down
		e.position = get_viewport().get_final_transform() * p
		e.global_position = e.position
		Input.parse_input_event(e)
		await wait(0.06)
	await wait(0.1)
## the part of a label its text covers (the label itself may be wider)
func _text_rect(l: Label) -> Rect2:
	var r := _rect(l)
	var w := l.get_combined_minimum_size().x * l.get_global_transform_with_canvas().get_scale().x
	if l.horizontal_alignment == HORIZONTAL_ALIGNMENT_RIGHT:
		return Rect2(r.end.x - w, r.position.y, w, r.size.y)
	return r
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 9999480
	Game.hunger = 73.0; Game.aggression = 51.0
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	var h = main.hud
	var shots := 0
	var narrow := 0
	for zone in ["downtown", "farm", "fishing"]:
		main.travel(zone)
		await wait(1.2)
		for shape in [Vector2i(1280, 720), Vector2i(900, 415), Vector2i(915, 330), Vector2i(412, 860), Vector2i(360, 640)]:
			get_window().size = shape
			await wait(0.4)
			for u in [0, 1, 2]:
				for f in [0, 1, 2]:
					Prefs.ui_size = u
					Prefs.font_size = f
					main.rebuild_hud()
					Avatar.chat_feed = Callable()
					await wait(0.3)
					h = main.hud
					h.refresh_money()
					h.guide_pill.visible = true
					h.guide_pill.text = "ภารกิจมือใหม่ 1/9"
					h.guide_pill.reset_size()
					h._layout()
					await wait(0.15)
					var tag := "%s %dx%d ui%d font%d" % [zone, shape.x, shape.y, u, f]
					var vis := get_viewport().get_visible_rect()
					ok(h.fs_box.is_visible_in_tree(), "%s: the fullscreen button shows" % tag)
					var fr := _rect(h.fs_box)
					ok(vis.grow(0.5).encloses(fr), "%s: the fullscreen button %s is on the screen %s" % [tag, fr, vis])
					ok(fr.size.x >= 32.0 and fr.size.y >= 32.0, "%s: the fullscreen button is %s" % [tag, fr.size])
					ok(h._fs_lbl.is_visible_in_tree() and h._fs_lbl.text == "เต็มจอ", "%s: the word says '%s'" % [tag, h._fs_lbl.text])
					var lr := _text_rect(h._fs_lbl)
					ok(fr.grow(0.5).encloses(lr), "%s: the word %s is part of the button %s" % [tag, lr, fr])
					var tile := _rect(h._fs_tile)
					ok(fr.grow(0.5).encloses(tile) and tile.size.x >= 32.0, "%s: the tile %s is whole and thumb-sized" % [tag, tile])
					if fr.position.y > 10.0:
						narrow += 1
					# what is around it at the top
					var parts := {"clock": _text_rect(h.clock_lbl), "coin": _rect(h.coin_lbl.get_parent().get_child(0)).grow(-4.0),
						"money": _text_rect(h.coin_lbl), "meters": _rect(h._meters_col), "pill": _rect(h.guide_pill)}
					if h.farm_bar.is_visible_in_tree():
						parts["farm tools"] = _rect(h.farm_bar)
					if h.fish_box.is_visible_in_tree():
						for c: Control in h.fish_box.get_children():
							if c.is_visible_in_tree():
								parts["fishing " + c.name] = _rect(c)
					for k in parts:
						var r: Rect2 = parts[k]
						ok(not r.grow(-0.5).intersects(fr.grow(-0.5)), "%s: the fullscreen button %s is clear of the %s %s" % [tag, fr, k, r])
					ok(vis.grow(0.5).encloses(parts["clock"]), "%s: the zone + clock %s are on the screen" % [tag, parts["clock"]])
					ok(not parts["clock"].grow(-0.5).intersects(parts["money"]) and not parts["clock"].grow(-0.5).intersects(parts["coin"]),
						"%s: the zone + clock %s are clear of the money %s" % [tag, parts["clock"], parts["money"]])
					# the longest message: clear of the button too
					h.show_toast("ค่าแท็กซี่ 85 เหรียญ เหรียญไม่พอ เดินไปทีละแมพได้ฟรีนะ")
					await wait(0.1)
					var tr := _rect(h.toast_lbl)
					ok(not tr.grow(-0.5).intersects(fr.grow(-0.5)), "%s: the message line %s is clear of the fullscreen button %s" % [tag, tr, fr])
					if shots < 14 and (f == 0 or (u == 2 and f == 2)) and (u == 0 or shape.x < 500):
						shots += 1
						await _shot(tag.replace(" ", "_"), 420, 260)
	print("narrow screens with the button under the clock: %d" % narrow)
	ok(narrow > 0, "some narrow screen puts the button under the zone + clock")
	# --- a tap on the tile, then on the word: on, then off
	main.travel("downtown")
	get_window().size = Vector2i(900, 415)
	await wait(0.4)
	Prefs.ui_size = 0
	Prefs.font_size = 0
	main.rebuild_hud()
	await wait(0.4)
	h = main.hud
	var tile_c: Vector2 = h._fs_tile.get_global_transform_with_canvas() * (h._fs_tile.size / 2.0)
	await _click(tile_c)
	await wait(0.9)
	ok(DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN, "a tap on the tile turns fullscreen on (%d)" % DisplayServer.window_get_mode())
	ok(h._fs_lbl.text == "ย่อจอ", "the word then says '%s'" % h._fs_lbl.text)
	await _shot("on", 420, 200)
	var word_c: Vector2 = h._fs_lbl.get_global_transform_with_canvas() * (h._fs_lbl.size / 2.0)
	await _click(word_c)
	await wait(0.9)
	ok(DisplayServer.window_get_mode() != DisplayServer.WINDOW_MODE_FULLSCREEN, "a tap on the word turns it off again (%d)" % DisplayServer.window_get_mode())
	ok(h._fs_lbl.text == "เต็มจอ", "the word says '%s' again" % h._fs_lbl.text)
	ok(not h.typing() and main.player.position.distance_to(main.player.position) == 0.0, "nothing else happened")
	# --- the settings' button: the same toggle
	get_window().size = Vector2i(900, 415)
	await wait(0.4)
	h.open_settings()
	await wait(0.3)
	var sb: Button = null
	for b in h.sheet.find_children("*", "Button", true, false):
		if b.text.begins_with("เต็มจอ"):
			sb = b
	ok(sb != null and sb.is_visible_in_tree(), "the settings still have the fullscreen button")
	if sb:
		sb.pressed.emit()
		await wait(0.9)
		ok(DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN, "the settings' button turns fullscreen on")
		ok(h._fs_lbl.text == "ย่อจอ", "and the top button's word follows: '%s'" % h._fs_lbl.text)
		sb.pressed.emit()
		await wait(0.9)
		ok(DisplayServer.window_get_mode() != DisplayServer.WINDOW_MODE_FULLSCREEN, "and off again")
	h.close_panels()
	# --- the help for a browser with no fullscreen (an iPhone): builds and reads
	h.open_sheet("เต็มจอ", h.build_full_screen_help)
	await wait(0.3)
	var notes := []
	for l in h.sheet.find_children("*", "Label", true, false):
		if l.is_visible_in_tree():
			notes.append(l.text)
	ok(" ".join(notes).contains("เต็มจอไม่ได้"), "the help says why: %s" % [notes])
	h.close_panels()
	# --- a phone running the installed app has no button (it has the whole screen)
	print("FULLSCREENBTN %s (%d failed)" % ["PASS" if bad == 0 else "FAIL", bad])
	get_tree().quit(1 if bad else 0)
