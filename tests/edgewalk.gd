extends Node
## walking off the end of a street goes straight to the zone next door on that side, one at a time, with no list
## to choose from (picking any place is the taxi's job); the arrows at both ends name the zone that way; the ends of
## the city have no way on; the VIP gate stops you at the suburb's end; the bus runs one fixed line, free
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
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/edge_%s.png" % [d, n])
## the names on the arrows now on the street: side -> text
func _arrows() -> Dictionary:
	var out := {}
	for n in main.front.get_children():
		if n.has_meta("exit_arrow") and not n.is_queued_for_deletion():
			var lbls: Array = n.find_children("*", "Label", true, false)
			out[-1 if n.position.x < main.world_w / 2.0 else 1] = lbls.map(func(l): return l.text)
	return out
var arrive_x := 0.0            # where the player stood the moment the new zone was built
## walk into one end of the street with the stick held that way, until a new zone is built (or time runs out).
## Starts 70 px from the end, as far as a step back from it (a trip that could not go is tried again from there)
func _walk_off(side: int, secs := 3.0) -> String:
	var from: String = main.zone
	var gen: int = main.zone_gen
	main.player.position.x = main.world_w - 70.0 if side > 0 else 70.0
	main.hud.joystick.vector = Vector2(side, 0)
	var t := 0.0
	arrive_x = -1.0
	while t < secs and main.zone_gen == gen:
		await get_tree().process_frame
		t += get_process_delta_time()
	if main.zone_gen != gen:
		arrive_x = main.player.position.x
	await wait(0.5)                # the fade back in, still holding the stick: walking on into the new zone
	main.hud.joystick.vector = Vector2.ZERO
	await wait(0.2)
	return main.zone if main.zone != from or main.zone_gen != gen else from
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 50
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	get_window().size = Vector2i(1280, 720)
	await wait(0.5)
	var R: Array = main.route()
	ok(main.zone == "downtown", "the game starts downtown")
	var ar := _arrows()
	ok(ar.get(-1, []) == ["เขตตกปลา"] and ar.get(1, []) == ["ลานกลางเมือง"], "downtown's arrows: left %s, right %s" % [ar.get(-1), ar.get(1)])
	await _shot("downtown")
	# right, one zone at a time, to the far end: the VIP gate stops a player without the pass or the charm
	var at: String = main.zone
	var steps := 0
	while R.find(at) < R.size() - 1 and steps < 12:
		steps += 1
		var want: String = R[R.find(at) + 1]
		var got := await _walk_off(1)
		if want == "vip" and not Game.vip_pass:
			ok(got == at and main.hud.sheet.visible, "walking right from %s: the VIP gate, still in %s" % [at, got])
			main.hud.close_panels()
			# still pushing at the end: the gate does not open again and again
			main.hud.joystick.vector = Vector2(1, 0)
			await wait(1.0)
			ok(not main.hud.sheet.visible, "pushing on at the end does not open the gate again")
			main.hud.joystick.vector = Vector2.ZERO
			Game.vip_pass = true
			got = await _walk_off(1)
		ok(got == want, "walking right from %s comes to %s (got %s)" % [at, want, got])
		ok(not main.hud.map_panel.visible, "  no list of places opened")
		ok(absf(arrive_x - main.ARRIVE) < 8.0, "  in at the left end (x %.0f)" % arrive_x)
		ar = _arrows()
		var left_ok: bool = ar.get(-1, []) == [main.ZONES[at].name]
		var nxt: String = main.neighbour(got, 1)
		var right_ok: bool = (ar.get(1, []) == [main.ZONES[nxt].name]) if nxt != "" else not ar.has(1)
		ok(left_ok and right_ok, "  arrows: left %s, right %s" % [ar.get(-1), ar.get(1, "none")])
		if got == "plaza":
			await _shot("plaza_in_left")
		at = got
	# the right end of the city: no way on
	var got_end := await _walk_off(1, 1.5)
	ok(got_end == "vip" and not main.hud.map_panel.visible, "the VIP quarter is the end on the right: walking on stays (%s)" % got_end)
	# back left, all the way to the checkpoint
	steps = 0
	while R.find(at) > 0 and steps < 12:
		steps += 1
		var want: String = R[R.find(at) - 1]
		var got := await _walk_off(-1)
		ok(got == want, "walking left from %s comes to %s (got %s)" % [at, want, got])
		ok(absf(arrive_x - (main.world_w - main.ARRIVE)) < 8.0, "  in at the right end (x %.0f of %d)" % [arrive_x, main.world_w])
		at = got
	var got_start := await _walk_off(-1, 1.5)
	ok(got_start == R[0] and not _arrows().has(-1), "%s is the end on the left: no arrow, walking on stays" % R[0])
	ok(R[0] == ("mine" if Game.zone_open("mine") else "immigration"), "the left end: the mine from its opening day, the checkpoint before")
	if main.zone != "immigration":       # the mine is open: back one to the checkpoint
		await _walk_off(1)
	# a new player sent to the pier: the arrows on the way say so
	main.guide = "fishing"
	main._add_exit_arrows()
	ar = _arrows()
	ok(ar.get(1, []).has("ทางไปเขตตกปลา") and ar.get(1, []).has("ฟาร์ม"), "on the way to the pier: %s" % [ar.get(1)])
	await _shot("checkpoint_guide")
	var g1 := await _walk_off(1)
	ar = _arrows()
	ok(g1 == "farm" and ar.get(1, []) == ["เขตตกปลา"] and not ar.get(-1, []).has("ทางไปเขตตกปลา"), "the farm: the next arrow is the pier itself %s, the way back says nothing more %s" % [ar.get(1), ar.get(-1)])
	await _walk_off(1)
	ok(main.zone == "fishing" and main.guide == "", "at the pier the guide is done")
	# the bus: downtown -> suburb -> downtown, free, no list
	main.travel("downtown")
	await wait(1.0)
	var c0: int = Game.coins
	main.player.position.x = 548
	await wait(0.3)
	ok(main.spot.size() > 1 and main.spot[1] == "bus", "downtown's bus stop is at its shelter")
	main.hud.use_spot()
	await wait(1.0)
	ok(main.zone == "suburb" and Game.coins == c0 and not main.hud.map_panel.visible, "the bus downtown goes to the suburb, free, no list (%s)" % main.zone)
	main.player.position.x = 76
	await wait(0.3)
	main.hud.use_spot()
	await wait(1.0)
	ok(main.zone == "downtown" and Game.coins == c0, "the suburb's bus goes into town (%s)" % main.zone)
	# the taxi still picks any place, for a fare
	ok(main.hud.has_method("call_taxi") and not main.hud.has_method("open_zone_picker"), "the taxi is the only list of places")
	# portrait: one end of the street at a time, its arrow and name on the screen
	get_window().size = Vector2i(720, 1280)
	await wait(0.6)
	main.player.position.x = main.world_w - 60
	await wait(0.4)
	await _shot("portrait_right")
	main.player.position.x = 60
	await wait(0.4)
	await _shot("portrait_left")
	get_window().size = Vector2i(1280, 720)
	await wait(0.4)
	print("EDGEWALK %s (%d failed)" % ["PASS" if bad == 0 else "FAIL", bad])
	get_tree().quit(1 if bad else 0)
